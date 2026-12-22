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

  push(time: number, energy: number, bass: number, mid: number, high: number, manual: number | null = null) {
    const dt = time - this.last > 0.5 ? 0 : Math.max(0, time - this.last);
    if (time - this.last > 0.5 || (time - this.audibleAt > 0.95 && this.audibleAt !== -Infinity)) {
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
    const bpm = manual ?? this.coast;
    const automatic = manual === null;
    if (automatic !== this.automatic) {
      this.automatic = automatic;
      this.correction = 0;
    }
    const shift = automatic ? this.correction * (1 - Math.exp(-dt * 9)) : 0;
    if (playing) this.beat += Math.max((dt * bpm) / 120, (dt * bpm) / 60 + shift);
    this.correction -= Math.max((-dt * bpm) / 120, shift);
    // A drop needs a sustained bass break, then a strong return. Do not
    // re-trigger between ordinary kicks or on the first sound after silence.
    this.history.push({ time, bass, energy });
    while (this.history.length && time - this.history[0].time > Math.max(1.8, 240 / bpm))
      this.history.shift();
    if (
      playing &&
      time - this.start > 1.6 &&
      bass > 0.018 &&
      bass > energy * 0.55 &&
      (this.impactAt === null || time - this.impactAt > Math.max(6, 960 / bpm))
    ) {
      let peak = 0,
        sumBass = 0,
        sumEnergy = 0,
        loud = 0,
        count = 0;
      for (const h of this.history) {
        if (time - h.time < 0.13) break;
        peak = Math.max(peak, h.bass);
        sumBass += h.bass;
        sumEnergy += h.energy;
        loud = Math.max(loud, h.energy);
        count++;
      }
      // Verify the bass persists across windows, allowing a short kick to
      // decay after the initial edge even if the preceding build was loud.
      const confirming = this.candidateDrop !== null && time - this.candidateDrop < 0.06;
      const threshold = Math.max((sumBass / count) * 2.55, peak * 1.35, loud * 0.63, this.bassPeak * 0.56);
      const release =
        count > 70 &&
        sumBass < sumEnergy * 0.46 &&
        bass > threshold * (confirming ? 0.78 : 1) &&
        energy > this.energyPeak * (confirming ? 0.55 : 0.73);
      if (release) {
        if (confirming && this.candidateDrop !== null) {
          this.finishSurge();
          this.impactAt = this.candidateDrop;
          this.impactBeat = this.beat - ((time - this.impactAt) * bpm) / 60;
          this.impacts++;
          this.hit = 1;
          this.candidateDrop = null;
        } else this.candidateDrop = time;
      }
    }
    this.energyPeak = Math.max(energy, this.energyPeak * Math.exp(-dt / 5));
    this.bassPeak = Math.max(bass, this.bassPeak * Math.exp(-dt / 5));
    return {
      playing,
      bpm,
      surge: this.surge,
      locked: !!this.grid,
      beat: this.beat,
      hit: this.hit,
      impactBeat: this.impactBeat,
      impactAt: this.impactAt,
      impacts: this.impacts,
    };
  }
}
