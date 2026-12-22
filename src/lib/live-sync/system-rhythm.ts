import type { StageLocation } from "./stage-match";
// Times are seconds on the Core Audio sample clock, independent of IPC batching.
type Onset = { time: number; weight: number };
type Grid = { bpm: number; at: number; strength: number };
const wrap = (n: number) => n - Math.round(n);
const unit = (n: number) => Math.max(0, Math.min(n, 1));

/** Fold recent attacks onto candidate grids. A good grid has both a strong
 * concentration of attacks and regular coverage (reject empty double beats). */
function estimate(events: Onset[], now: number, prior: number | null): Grid | null {
  if (events.length < 5 || now - events.at(-1)!.time > 1.1) return null;
  const span = now - events[0].time;
  if (span < 1.65) return null;
  const bins = new Float64Array(32);
  const total = events.reduce((sum, e) => sum + e.weight, 0);
  let best = 0,
    bpm = 0,
    phase = 0;
  for (let rate = 68; rate <= 196; rate++) {
    bins.fill(0);
    for (const e of events) {
      const pos = (((now - e.time) * rate) / 60) * 32;
      const i = Math.floor(pos);
      const f = pos - i;
      bins[i & 31] += e.weight * (1 - f);
      bins[(i + 1) & 31] += e.weight * f;
    }
    const favor = prior && Math.abs(rate - prior) <= 2 ? 1.13 : 1;
    const bias = favor * (rate < 98 ? 0.88 : 1) * (130 / rate) ** 0.23;
    for (let i = 0; i < 32; i++) {
      const center =
        bins[i] +
        0.86 * (bins[(i + 1) & 31] + bins[(i - 1) & 31]) +
        0.56 * (bins[(i + 2) & 31] + bins[(i - 2) & 31]) +
        0.24 * (bins[(i + 3) & 31] + bins[(i - 3) & 31]);
      const off = bins[(i + 16) & 31] + 0.7 * (bins[(i + 15) & 31] + bins[(i + 17) & 31]);
      const score = (center + 0.18 * off) * bias;
      if (score > best) {
        best = score;
        bpm = rate;
        phase = i / 32;
      }
    }
  }
  // A quiet offbeat hi-hat between much stronger kicks should not double
  // the tempo. Compare alternating grid positions before fitting the period.
  if (bpm >= 136) {
    const halves = [0, 0];
    for (const e of events) {
      const k = ((now - e.time) * bpm) / 60 - phase;
      if (Math.abs(wrap(k)) < 0.12) halves[Math.round(k) & 1] += e.weight;
    }
    if (Math.min(...halves) < 0.24 * Math.max(...halves)) {
      phase = (phase + Number(halves[1] > halves[0])) / 2;
      bpm /= 2;
    }
  }
  // Refit the period and origin to the individual onsets for sub-BPM precision.
  const origin = now - (phase * 60) / bpm;
  let n = 0,
    x = 0,
    y = 0,
    xx = 0,
    xy = 0,
    count = 0,
    prev = -Infinity;
  for (const e of events) {
    const pos = ((e.time - origin) * bpm) / 60;
    const k = Math.round(pos);
    if (Math.abs(pos - k) > 0.12) continue;
    const w = e.weight * (1 - ((pos - k) / 0.14) ** 2);
    if (k !== prev) count++;
    prev = k;
    n += w;
    x += w * k;
    y += w * e.time;
    xx += w * k * k;
    xy += w * k * e.time;
  }
  const coverage = count / (1 + (span * bpm) / 60);
  if (count < 5 || coverage < 0.39 || n < total * 0.255) return null;
  const period = (n * xy - x * y) / (n * xx - x * x);
  if (!(period > 0) || Math.abs(60 / period - bpm) > 2) return null;
  return { bpm: 60 / period, at: (y - period * x) / n, strength: (n / total) * Math.sqrt(coverage) };
}

export class SystemRhythm {
  private events: Onset[] = [];
  private last = -Infinity;
  private audibleAt = -Infinity;
  private lastEstimate = -Infinity;
  private confirmed = -Infinity;
  private candidate: Grid | null = null;
  private coast = 140;
  private grid: Grid | null = null;
  private previous = [0, 0, 0, 0];
  private flux = 0;
  private bassPeak = 0;
  private history: { time: number; bass: number; energy: number; mid: number; high: number }[] = [];
  private lastMatch: StageLocation | null = null;
  private lastCue = 0;
  private resumeDetectionAt = -Infinity;
  private build = 0;
  private start = 0;
  private hit = 0;
  private pickupAt = -Infinity;
  private impactAt: number | null = null;
  private impacts = 0;
  private beat = 0;
  private correction = 0;
  private pending = 0;
  private automatic = true;
  private impactBeat = 0;
  private surge = 0;

  private finishSurge() {
    if (this.impactAt !== null) this.surge += 12 * (1 - Math.exp(-(this.beat - this.impactBeat) / 12));
  }

  private follow(time: number) {
    if (time - this.lastEstimate < 0.25) return;
    this.lastEstimate = time;
    this.events = this.events.filter((e) => time - e.time <= 10);
    const prior = this.grid?.bpm ?? null;
    const short = estimate(
      this.events.filter((e) => time - e.time <= 3.7),
      time,
      prior,
    );
    const long = estimate(this.events, time, prior);
    // Switch quickly on a new coherent rhythm, but resist fills and half-time breaks.

    const next =
      short && prior && short.strength > 0.46 && short.strength > (long?.strength ?? 0) * 1.16
        ? short
        : (long ?? short);
    if (next && next.strength > (prior ? 0.215 : 0.26)) {
      const stable = prior && Math.abs(next.bpm - prior) < 2.5;
      if (!stable && (!this.candidate || Math.abs(this.candidate.bpm - next.bpm) > 2)) this.pending = 0;
      this.candidate = next;
      this.pending++;
      if (stable || this.pending >= (prior ? 4 : 2)) {
        if (stable && next === short && short !== long && short.strength > 0.6) {
          this.events = this.events.filter((e) => time - e.time <= 3.7);
        }
        if (!stable && prior) {
          this.events = this.events.filter((e) => time - e.time <= 3.7);
          if (this.impactAt !== null && time - this.impactAt > 3.7) {
            this.finishSurge();
            this.impactAt = null;
          }
        }
        const bpm =
          stable && prior ? prior + (next.bpm - prior) * (next.strength > 0.58 ? 0.45 : 0.22) : next.bpm;
        const error = wrap(((time - next.at) * bpm) / 60 - this.beat);
        // A large phase change at constant tempo can be a song switch too.
        this.correction = stable && Math.abs(error) < 0.12 ? error * 0.55 : error;
        this.coast = bpm;
        this.grid = { ...next, bpm };
        this.confirmed = time;
        this.pending = 0;
      }
    } else this.pending = 0;
    if (time - this.confirmed > 3) {
      this.grid = null;
      this.correction = 0;
    }
  }

  push(
    time: number,
    energy: number,
    bass: number,
    mid: number,
    high: number,
    manual: number | null = null,
    match: StageLocation | null = null,
  ) {
    const dt = time - this.last > 0.5 ? 0 : Math.max(0, time - this.last);
    if (
      time <= this.last ||
      time - this.last > 0.5 ||
      (time - this.audibleAt > 0.95 && this.audibleAt !== -Infinity)
    ) {
      this.grid = this.candidate = null;
      this.surge = this.pending = this.correction = this.beat = this.flux = this.hit = this.bassPeak = 0;
      this.audibleAt = -Infinity;
      this.coast = 140;
      this.lastEstimate = this.confirmed = -Infinity;
      this.lastMatch = null;
      this.pickupAt = -Infinity;
      this.resumeDetectionAt = -Infinity;
      this.build = this.lastCue = 0;
      this.history = [];
      this.impactAt = null;
      this.events = [];
      this.previous.fill(0);
    }
    this.last = time;
    if (energy > 0.002) {
      if (this.audibleAt === -Infinity) this.start = time;
      this.audibleAt = time;
    }
    const playing = this.audibleAt !== -Infinity;
    const bands = [energy, bass, mid, high];
    // Positive changes in compressed energy across different frequency bands.
    let attack = 0;
    for (let i = 0; i < 4; i++) {
      const level = Math.sqrt(bands[i]);
      attack += Math.max(0, level - this.previous[i]) * [1, 1.45, 1, 0.85][i];
      this.previous[i] = level;
    }
    this.hit *= Math.exp(-dt * 15);
    if (energy > 0.002 && attack > Math.max(0.034, this.flux * 2.35)) {
      const weight = attack ** 0.8;
      const last = this.events.at(-1);
      if (!last || time - last.time > 0.085) {
        this.events.push({ time, weight });
        this.hit = unit(attack * 2.8);
      } else if (weight > last.weight) {
        last.weight = weight;
        last.time = time;
        this.hit = unit(attack * 2.8);
      }
    }
    this.flux += (attack - this.flux) * (1 - Math.exp(-dt * 5));
    if (playing) this.follow(time);
    const bpm = manual ?? match?.ref.bpm ?? this.coast;
    const trackTime = match ? time - match.start : null;
    const changed =
      match && (this.lastMatch?.ref !== match.ref || Math.abs(this.lastMatch.start - match.start) > 0.15);
    if (changed || (this.lastMatch && !match)) {
      this.pickupAt = -Infinity;
      this.finishSurge();
      this.impactAt = null;
      this.lastCue = this.build = 0;
    }
    // On a switch, discard pending cues immediately. Give identification
    // one fresh window before letting a repetitive fill fire a raw impact.
    if (match) this.resumeDetectionAt = time + 4.4;
    this.lastMatch = match;
    let nextDropAt: number | null = null;
    let cueOrdinal = 0;
    if (match && trackTime !== null) {
      for (const at of match.ref.drops) {
        if (at > trackTime) {
          nextDropAt = at + match.start;
          break;
        }
        cueOrdinal++;
      }
      if (manual === null)
        this.correction = wrap(((trackTime - match.ref.anchor) * bpm) / 60 - this.beat - (dt * bpm) / 60);
    }
    const automatic = manual === null;
    if (automatic !== this.automatic) {
      this.automatic = automatic;
      this.correction = 0;
    }
    const shift = automatic ? this.correction * (1 - Math.exp(-dt * 9)) : 0;
    if (playing) this.beat += Math.max((dt * bpm) / 120, (dt * bpm) / 60 + shift);
    this.correction -= Math.max((-dt * bpm) / 120, shift);
    let release: number | null = null;
    if (match && trackTime !== null) {
      if (cueOrdinal > this.lastCue) {
        const at = match.start + match.ref.drops[cueOrdinal - 1];
        if (time - at < 0.08) release = at;
      }
      this.lastCue = cueOrdinal;
      this.build = nextDropAt === null ? 0 : unit(1 - ((nextDropAt - time) * bpm) / 1920);
    } else if (playing && time >= this.resumeDetectionAt) {
      release = this.detectDrop(time, bass, energy, mid, high, bpm, dt);
    }
    if (release !== null && (this.impactAt === null || release - this.impactAt > 0.25)) {
      this.finishSurge();
      this.pickupAt = -Infinity;
      this.impactAt = release;
      this.impactBeat = this.beat - ((time - release) * bpm) / 60;
      this.impacts++;
      this.hit = 1;
      this.build = 0;
    }
    this.history.push({ time, bass, energy, mid, high });
    while (this.history.length && time - this.history[0].time > 4.5) this.history.shift();
    this.bassPeak = Math.max(bass, this.bassPeak * Math.exp(-dt / 5));
    return {
      playing,
      bpm,
      surge: this.surge,
      locked: !!match || !!this.grid,
      matched: !!match,
      trackTime,
      cueOrdinal,
      nextDropAt,
      build: this.build,
      beat: this.beat,
      hit: this.hit,
      impactBeat: this.impactBeat,
      impactAt: this.impactAt,
      impacts: this.impacts,
    };
  }

  // A looped drum hit can follow a short rest on every bar. Compare
  // the attack and 410 ms leading into it with the last few beats.
  // Only run this on candidate releases. No lookahead or extra latency.
  private repeatsGroove(time: number, energy: number, bass: number, mid: number, high: number) {
    const frames = this.history;
    const n = frames.length;
    if (n < 70 || time - frames[n - 44].time > 0.46) return false;
    const level = (energy + frames[n - 1].energy + frames[n - 2].energy + frames[n - 3].energy) / 4;
    const limit = 45 * 4 * (0.07 * level) ** 2;
    const attackLimit = 16 * (0.12 * level) ** 2;
    const current = { time, energy, bass, mid, high };
    candidate: for (let lag = 26; lag <= n - 44; lag++) {
      let delta = 0;
      for (let i = n; i > n - 45; i--) {
        const a = i === n ? current : frames[i];
        const b = frames[i - lag];
        delta += (a.energy - b.energy) ** 2 + (a.bass - b.bass) ** 2 +
          (a.mid - b.mid) ** 2 + (a.high - b.high) ** 2;
        if (delta >= limit || (i === n - 3 && delta >= attackLimit)) continue candidate;
      }
      return true;
    }
    return false;
  }

  private detectDrop(time: number, bass: number, energy: number, mid: number, high: number, bpm: number, dt: number) {
    if (time - this.start < 3 || this.history.length < 100) return null;
    const interval = 60 / bpm;
    let prior = 0,
      mean = 0,
      cut = 0,
      recent = 0,
      count = 0,
      short = 0,
      peak = 0,
      maxEnergy = 0,
      maxBass = 0,
      older = 0,
      olderCount = 0;
    // Confirm that a release has body across four consecutive 10 ms
    // windows, then timestamp its onset rather than the confirmation.
    let body = bass,
      loud = energy,
      samples = 1,
      middle = mid,
      treble = high,
      edge = 0,
      edgeCount = 0;
    const lookback = Math.max(1.25, interval * 3);
    const onset = this.history[this.history.length - 3];
    for (let i = this.history.length - 1; i >= 0; i--) {
      const h = this.history[i],
        age = onset.time - h.time;
      if (age <= 0) {
        body += h.bass;
        loud += h.energy;
        middle += h.mid;
        treble += h.high;
        samples++;
        continue;
      }
      if (age <= 0.08) {
        edge += h.bass;
        edgeCount++;
      }
      if (age < 0.04) continue;
      maxEnergy = Math.max(maxEnergy, h.energy);
      maxBass = Math.max(maxBass, h.bass);
      if (age > lookback) {
        older += h.bass;
        olderCount++;
        continue;
      }
      peak = Math.max(peak, h.bass);
      prior += h.bass;
      mean += h.energy;
      count++;
      if (age < 0.33) {
        cut += h.bass;
        recent += h.energy;
        short++;
      }
    }
    if (!count || !short || !mean || !olderCount || !edgeCount || time - onset.time > 0.045) return null;
    prior /= count;
    mean /= count;
    cut /= short;
    recent /= short;
    body /= samples;
    loud /= samples;
    const quiet = unit(1.25 - (prior / Math.max(0.01, this.bassPeak)) * 2);
    this.build += (quiet * unit(energy / mean - 0.4) - this.build) * (1 - Math.exp(-dt * 2));
    if (this.impactAt !== null && onset.time - this.impactAt < 5.5) return null;
    // Some drops start with a bright impact and ramp up to full bass over
    // the following beat subdivision. Keep the fast path for instant hits.
    if (bass > energy * 0.78 && bass > 0.016 && time - this.start > 18) {
      const start = this.history.length - 7;
      const transient = this.history[start];
      if (time - transient.time <= 0.075 && transient.mid > transient.energy * 0.55 &&
          transient.high > transient.energy * 0.24 && transient.bass < bass * 0.65 &&
          this.history[start - 1].energy < transient.energy * 0.72 &&
          transient.energy > loud * 0.85 && loud > maxEnergy * 0.85 &&
          treble > loud * samples * 0.17 && body > loud * 0.8 && cut < body * 0.24 &&
          recent > loud * 0.25 && recent < loud * 0.55 &&
          prior < body * 0.32 && older / olderCount < body * 0.4) {
        let floor = 0;
        for (let i = start - 50; i < start; i++) floor += this.history[i].bass;
        if (floor < body * 0.18 * 50 && (this.impactAt === null || transient.time - this.impactAt >= 5.5)) return transient.time;
      }
    }
    // A sharp stop can lead into a predominantly sub-bass release. A
    // treble transient and a strong return across the full band distinguish
    // it from the next kick of an ongoing groove.
    const subRelease =
      cut < body * 0.09 && recent < loud * 0.28 && mean < loud * 0.48 &&
      prior > body * 0.14 && prior < body * 0.27 && older / olderCount > body * 0.48 &&
      treble / samples > loud * 0.08 && middle / samples < loud * 0.37 &&
      middle / samples > loud * 0.29 && edge / edgeCount < body * 0.18;
    // Allow a release under a vocal or riser. Require a sharper bass edge
    // and stronger contrast over several beats to reject ordinary fills.
    if (
      body < Math.max(0.016, loud * 0.65, cut * 2.45, prior * 2.85, maxBass * 0.62) ||
      loud < Math.max(mean * 1.53, recent * 1.4, maxEnergy / (subRelease ? 1.3 : 1.16)) ||
      onset.bass < body * 0.74 ||
      bass < body * 0.5
    )
      return null;
    // A bass line under the build can mask a release. Require a break
    // and a fresh attack, either on a phrase boundary after a pickup
    // or after a sharper stop in a bass-heavy mix.
    const beatsSincePickup = (onset.time - this.pickupAt) / interval;
    const phraseReturn = Math.abs(beatsSincePickup - 16) < 0.25 || Math.abs(beatsSincePickup - 32) < 0.32;
    const bassReturn =
      prior > body * 0.22 && edge / edgeCount < body * 0.17 &&
      recent < loud * 0.24 && treble / samples < loud * 0.1;
    if (
      (phraseReturn || bassReturn) && maxBass > body * 0.8 && peak < body * 0.8 &&
      recent < loud * 0.28 && mean < loud * 0.48 && cut < body * 0.2 &&
      edge / edgeCount < body * 0.22 && middle / samples > loud * 0.37 && treble / samples > loud * 0.045
    ) return onset.time;

    // Sparse kicks have low average bass. Reject repeated peaks unless
    // there was a substantial cut or a bass-light breakdown.
    if (peak > body * 1.17 || (!subRelease && peak > body * 0.8 && (prior > mean * 0.47 || cut > body * 0.23))) return null;
    if (prior > mean * 0.31 && prior > (older / olderCount) * 0.72) return null;
    if (maxBass > body * 1.34 && cut > body * 0.215) return null;
    // Require a clear attack in the mids as well as sub-bass. After a
    // deep breakdown even a sparse kick can carry the release.
    const minMidRatio = mean > loud * 0.28 ? 0.37 : 0.31;
    if (!subRelease && middle / samples < loud * minMidRatio) return null;
    // A short vocal tag after a stop can fill the last 80 ms with bass.
    // Require a real gap, a fresh attack, and a stronger low end than
    // anything in the tag before allowing a less abrupt bass edge.
    if (edge / edgeCount > body * 0.31) {
      if (edge / edgeCount > body * 0.5 || mean > loud * 0.35 || prior > body * 0.2 ||
          recent > loud * 0.45 || peak > body * 0.7 || maxBass < body * 0.8 ||
          middle / samples < loud * 0.4 || treble / samples < loud * 0.1 ||
          this.history[this.history.length - 5].energy > loud * 0.65) return null;
      let silence = 0;
      for (let i = this.history.length - 4; i >= 0; i--) {
        const frame = this.history[i];
        if (onset.time - frame.time > 2 * interval) break;
        silence = frame.energy < loud * 0.04 ? silence + 1 : 0;
        if (silence >= 10) break;
      }
      if (silence < 10) return null;
    }
    // A bass-heavy mix can hide the treble attack. Accept a mid-rich
    // return over a continuing riser if the bass more than doubles.
    // A fading tail followed by a lone sub note still needs a clear attack.
    const risingReturn =
      recent >= mean * 0.8 && mean <= loud * 0.52 && recent <= loud * 0.46 &&
      peak > body * 0.2 && peak < body * 0.5 && middle / samples >= loud * 0.38;
    if (!risingReturn && prior > body * 0.04 && treble / samples < loud * 0.08 &&
        (middle + treble) / samples < body * 0.9) return null;

    // A lone kick over a rising, nearly bass-free intro can dwarf every
    // previous bass peak. Keep a clean stop or a full-band attack.
    if (maxBass < body * 0.23 && prior < body * 0.04 && recent > loud * 0.18 &&
        recent > mean && treble / samples < loud * 0.13) return null;

    // A lone kick under vocals can dominate a quiet intro. Remember the
    // pickup for phrase timing, but wait for the bass line to arrive.
    if (cut <= prior * 1.1 && maxBass < body * 0.7 && recent < loud * 0.34 &&
        ((middle / samples > loud * 0.5 && treble / samples < loud * 0.17 && peak > body * 0.35) ||
         treble / samples < loud * 0.1)) {
      this.pickupAt = onset.time;
      return null;
    }

    // During startup, a first kick or the next part of a drum intro can
    // dominate the short history. Keep clear breaks and strong early builds.
    if (!subRelease && time - this.start < 18 && peak > body * 0.09 && mean > loud * 0.09) {
      if (peak >= body * 0.45 || mean >= loud * 0.4 ||
          recent >= loud * 0.38 || middle / samples <= loud * 0.4) return null;
    }
    let heavy = 0;
    let active = 0;
    for (let i = this.history.length - 4; i >= 0; i--) {
      const h = this.history[i];
      const age = onset.time - h.time;
      if (age > 4) break;
      if (age < 0.04) continue;
      active++;
      if (h.bass > body * 0.35) heavy++;
    }
    if (heavy > active * 0.73) return null;
    return this.repeatsGroove(time, energy, bass, mid, high) ? null : onset.time;
  }
}
