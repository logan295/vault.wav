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
  private energyPeak = 0;
  private history: { time: number; bass: number; energy: number }[] = [];
  private candidateDrop: number | null = null;
  private lastMatch: StageLocation | null = null;
  private lastCue = 0;
  private resumeDetectionAt = -Infinity;
  private build = 0;
  private start = 0;
  private hit = 0;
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
      this.surge =
        this.pending =
        this.correction =
        this.beat =
        this.flux =
        this.hit =
        this.bassPeak =
        this.energyPeak =
          0;
      this.audibleAt = -Infinity;
      this.coast = 140;
      this.lastEstimate = this.confirmed = -Infinity;
      this.lastMatch = null;
      this.resumeDetectionAt = -Infinity;
      this.build = this.lastCue = 0;
      this.history = [];
      this.candidateDrop = null;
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
      this.finishSurge();
      this.impactAt = null;
      this.candidateDrop = null;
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
      release = this.detectDrop(time, bass, energy, bpm, dt);
    }
    if (release !== null && (this.impactAt === null || release - this.impactAt > 0.25)) {
      this.finishSurge();
      this.impactAt = release;
      this.impactBeat = this.beat - ((time - release) * bpm) / 60;
      this.impacts++;
      this.hit = 1;
      this.build = 0;
    }
    this.history.push({ time, bass, energy });
    while (this.history.length && time - this.history[0].time > 4.5) this.history.shift();
    this.energyPeak = Math.max(energy, this.energyPeak * Math.exp(-dt / 5));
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

  // A roll can be louder than the release. Compare sustained low-end
  // energy across several beats and a short cut, not the maximum kick.
  private detectDrop(time: number, bass: number, energy: number, bpm: number, dt: number) {
    if (time - this.start < 2 || !this.history.length) return null;
    const interval = 60 / bpm;
    let sum = 0,
      level = 0,
      n = 0,
      recent = 0,
      edge = 0,
      short = 0,
      previous = 0,
      older = 0,
      peak = 0;
    for (let i = this.history.length - 1; i >= 0; i--) {
      const h = this.history[i],
        age = time - h.time;
      if (age > Math.max(1.25, 3 * interval)) {
        previous += h.bass;
        older++;
        continue;
      }
      if (age < 0.07) continue;
      peak = Math.max(peak, h.bass);
      sum += h.bass;
      level += h.energy;
      n++;
      if (age < 0.36) {
        recent += h.bass;
        edge += h.energy;
        short++;
      }
    }
    if (n < 80 || !short || !level) return null;
    const prior = sum / n,
      cut = recent / short,
      mean = level / n;
    const quiet = unit(1.25 - (prior / Math.max(0.01, this.bassPeak)) * 2);
    this.build += (quiet * unit(energy / mean - 0.4) - this.build) * (1 - Math.exp(-dt * 2));
    if (this.impactAt !== null && time - this.impactAt < Math.max(5.5, interval * 15.6)) return null;
    // A sparse but repeating kick pattern has low average bass too.
    // Require a real reduction over the previous phrase, or a sustained
    // breakdown with no comparable kick.
    const breakdown = peak < this.bassPeak * 0.45 && prior < mean * 0.24;
    const dip =
      older > 150 &&
      prior < (previous / older) * 0.66 &&
      cut < prior * 0.78 &&
      prior < mean * 0.55 &&
      edge / short > mean * 0.74;
    if (!breakdown && !dip) return null;
    const confirming = this.candidateDrop !== null && time - this.candidateDrop < 0.065;
    const lift =
      bass >
      Math.max(0.016, prior * 1.85, cut * 2.7, this.bassPeak * 0.62, mean * 0.94) * (confirming ? 0.81 : 1);
    const breath = cut < Math.max(0.01, this.bassPeak * 0.27) && (cut < prior * 0.76 || prior < mean * 0.37);
    const strong =
      energy > Math.max((edge / short) * 1.18, this.energyPeak * 0.7) * (confirming ? 0.8 : 1) &&
      bass > energy * 0.67;
    if (breath && lift && strong) {
      if (confirming && this.candidateDrop !== null) {
        const at = this.candidateDrop;
        this.candidateDrop = null;
        return at;
      }
      this.candidateDrop = time;
    }
    return null;
  }
}
