import { weights } from "./file-weights.js";
import { scoreAttack } from "./drop-score.js";

// Use surrounding phrases when a whole waveform is available. The structural
// detector has priority for ambiguous attacks and remains the fallback for
// short, sparse or low-resolution waveforms.
export function arenaDrops(low: number[], full: number[], duration: number, bpm = 120): number[] {
  const initial = structuralDrops(low, full, duration, bpm);
  if (duration < 20 || low.length / duration < 40 || low.length !== full.length) return initial;
  const candidates = phraseCandidates(low, full, duration, bpm);
  if (candidates.length < 5) return initial;
  const ranked: { at: number; strength: number }[] = [];
  for (const { at, features } of candidates) {
    const supported = initial.some((t) => Math.abs(t - at) < 0.15);
    features.push(Number(supported));
    const { mean, deviation } = scoreAttack(features, weights);
    if (supported ? mean + deviation >= 0.2 : mean - deviation >= 0.7)
      ranked.push({ at, strength: mean + (supported ? 0.7 : 0) });
  }
  const chosen: number[] = [];
  for (const { at } of ranked.sort((a, b) => b.strength - a.strength))
    if (chosen.every((t) => Math.abs(t - at) >= 5.5)) chosen.push(at);
  return chosen.sort((a, b) => a - b);
}

type Candidate = { at: number; features: number[] };
function phraseCandidates(low: number[], full: number[], duration: number, bpm: number): Candidate[] {
  const size = low.length;
  if (size < 256 || full.length !== size || !Number.isFinite(duration) || duration < 4) return [];
  const rate = size / duration,
    beat = (rate * 60) / Math.min(210, Math.max(65, bpm || 120));
  // Work at the original resolution. Prefix sums make all musical windows O(1).
  const sums = [low, full].map((source) => {
    const data = new Float64Array(size + 1);
    for (let j = 0; j < size; j++) data[j + 1] = data[j] + Math.max(0, source[j] || 0);
    return data;
  });
  const mean = (data: Float64Array, a: number, b: number) => {
    const i = Math.max(0, Math.round(a)),
      j = Math.min(size, Math.round(b));
    return j > i ? (data[j] - data[i]) / (j - i) : 0;
  };
  const [bass, power] = sums;
  for (const series of sums) {
    const levels = [];
    for (let i = 0; i + beat <= size; i += beat) levels.push(mean(series, i, i + beat));
    levels.sort((a, b) => a - b);
    const ref = Math.max(0.02, levels[Math.floor(levels.length * 0.9)]);
    for (let i = 0; i <= size; i++) series[i] /= ref;
  }
  const edge = new Float32Array(size);
  const attack = Math.max(1, Math.round(0.05 * rate)),
    guard = Math.max(1, Math.round(0.08 * rate));
  for (let i = guard; i + attack < size; i++) {
    const db = mean(bass, i, i + attack) - mean(bass, i - guard, i);
    const de = mean(power, i, i + attack) - mean(power, i - guard, i);
    edge[i] = 0.67 * db + 0.33 * de;
  }
  const result: Candidate[] = [];
  for (let i = Math.ceil(1.6 * rate); i + Math.ceil(1.2 * rate) < size; i++) {
    if (edge[i] < 0.18 || edge[i] < edge[i - 1] || edge[i] <= edge[i + 1]) continue;
    let peak = true;
    for (let j = i - guard; j <= i + guard; j++)
      if (edge[j] > edge[i]) {
        peak = false;
        break;
      }
    if (!peak) continue;
    const level = (a: number, b: number) =>
      0.65 * mean(bass, i + a * beat, i + b * beat) + 0.35 * mean(power, i + a * beat, i + b * beat);
    const after = level(0, 8),
      tail = level(1, 5),
      prior = level(-8, 0);
    if (after < 0.28 || tail < 0.25 || after - prior < -0.08 || level(0, 0.25) < 0.28) continue;
    const profile = [
      edge[i],
      after,
      tail,
      prior,
      after - prior,
      level(0, 16) - level(-16, 0),
      level(0, 32) - level(-32, 0),
    ];
    for (const data of sums) {
      const window = (a: number, b: number) => mean(data, i + a * beat, i + b * beat);
      const transient = mean(data, i, i + attack),
        floor = mean(data, i - guard, i);
      const early = window(0, 2),
        close = window(-2, 0),
        body = window(0, 8),
        late = window(8, 16);
      profile.push(
        transient,
        floor,
        transient - floor,
        early,
        close,
        early - close,
        body,
        late,
        late - close,
        body - window(-4, 0),
        body - window(-8, 0),
        window(0, 16) - window(-16, 0),
        window(0, 32) - window(-32, 0),
        window(16, 32),
        window(-16, -8),
        window(-8, -2),
        window(0, 0.5) - window(-0.5, 0),
        window(0, 4) - window(-4, 0),
      );
      let audible = 0,
        quiet = 0,
        change = 0,
        repeat = 0,
        rest = 0;
      for (let k = 0; k < 16; k++) {
        const before = window(k - 16, k - 15),
          next = window(k, k + 1);
        audible += Number(next > 0.55);
        quiet += Number(before < 0.35);
        change += Math.abs(next - before);
        rest += Number(next < 0.25);
        repeat += Math.abs(next - window(k - 32, k - 31));
      }
      profile.push(audible, quiet, change, repeat, rest);
    }
    // Compare a return with neighbouring sections. Fills recur every few
    // bars, while the strongest transitions usually start a longer phrase.
    const gap = level(0, 2) - level(-2, 0);
    const rise = level(0, 16) - level(-16, 0);
    const onset = level(0, 0.25) - level(-0.25, 0);
    const mass = 0.3 * (after - prior) + 0.24 * rise + 0.2 * gap + 0.16 * onset + 0.1 * level(8, 16);
    let near = 0,
      far = 0,
      offbeat = 0,
      onbeat = 0,
      similar = 0;
    for (let k = -32; k <= 32; k++) {
      if (k === 0 || i + k * beat < 0 || i + k * beat >= size) continue;
      const weight =
        0.3 * (level(k, k + 8) - level(k - 8, k)) +
        0.24 * (level(k, k + 16) - level(k - 16, k)) +
        0.2 * (level(k, k + 2) - level(k - 2, k)) +
        0.16 * (level(k, k + 0.25) - level(k - 0.25, k)) +
        0.1 * level(k + 8, k + 16);
      if (Math.abs(k) < 12) near = Math.max(near, weight);
      else far = Math.max(far, weight);
      if (k % 8 === 0) {
        onbeat += Math.max(0, weight);
        similar += Number(Math.abs(level(k, k + 8) - after) < 0.1 && Math.abs(level(k - 8, k) - prior) < 0.1);
      } else offbeat += Math.max(0, weight);
    }
    profile.push(
      mass,
      mass - near,
      mass - far,
      onbeat - offbeat / 7,
      similar,
      level(0, 16),
      level(0, 32),
      Math.min(after, level(8, 16)),
      level(0, 16) - level(-4, 0),
      level(0, 16) - level(-2, 0),
    );
    const threshold = mean(bass, i - guard, i) + 0.25 * (mean(bass, i, i + attack) - mean(bass, i - guard, i));
    let start = i;
    while (start < i + attack && bass[start + 1] - bass[start] < threshold) start++;
    result.push({ at: start / rate, features: profile });
  }
  return result;
}

/** Detect sustained phrase returns. The short window locates the attack, longer
 * windows decide whether it opens a new section or just punctuates a loop. */
function structuralDrops(low: number[], full: number[], duration: number, bpm = 120): number[] {
  if (!low.length || !full.length || !Number.isFinite(duration) || duration <= 0) return [];
  const beat = 60 / (Number.isFinite(bpm) && bpm > 0 ? bpm : 120);
  const count = low.length,
    step = duration / count;
  const bass = new Float64Array(count + 1),
    energy = new Float64Array(count + 1);
  for (let i = 0; i < count; i++) {
    const power = full[Math.floor((i * full.length) / count)];
    bass[i + 1] = bass[i] + (Number.isFinite(low[i]) ? Math.max(0, low[i]) : 0);
    energy[i + 1] = energy[i] + (Number.isFinite(power) ? Math.max(0, power) : 0);
  }
  const mean = (x: Float64Array, a: number, b: number) => {
    const i = Math.max(0, Math.round(a)),
      j = Math.min(count, Math.round(b));
    return j > i ? (x[j] - x[i]) / (j - i) : 0;
  };
  const bar = (4 * beat) / step;
  // Use a loud bar as the reference level. One clipped transient or an
  // unusually quiet master should not set the threshold for the whole song.
  function reference(x: Float64Array) {
    const levels = [];
    for (let i = 0; i < count; i += bar) levels.push(mean(x, i, i + bar));
    levels.sort((a, b) => a - b);
    return Math.max(0.025, levels[Math.floor(levels.length * 0.88)], levels.at(-1)! * 0.72);
  }
  const lowRef = reference(bass),
    fullRef = reference(energy);
  const candidates: { at: number; strength: number }[] = [];
  const width = Math.max(1, Math.round(0.055 / step));
  const attack = (i: number) => mean(bass, i, i + width) - mean(bass, i - width, i);
  for (let i = Math.ceil(1.5 / step); i + 1.2 / step < count; i++) {
    const edge = attack(i);
    if (edge < Math.max(0.018, lowRef * 0.18) || edge < attack(i - 1) || edge <= attack(i + 1)) continue;
    const peak = mean(bass, i, i + width);
    if (peak < lowRef * 0.56) continue;
    const level = (a: number, b: number) => {
      const left = i + a * bar,
        right = i + b * bar;
      return (0.66 * mean(bass, left, right)) / lowRef + (0.34 * mean(energy, left, right)) / fullRef;
    };
    const before = level(-2, 0),
      after = level(0, 2),
      sustain = level(2, 4);
    const lift = after - before,
      gap = after - level(-0.5, 0);
    const bassGain = (mean(bass, i, i + bar * 2) - mean(bass, i - bar * 2, i)) / lowRef;
    const longRise = level(0, 4) - level(-4, 0);
    const body = level(0, 4),
      approach = level(-1, 0);
    const contrast = level(0, 8) - level(-8, 0);
    // A full loop often contains the same short rest every bar. Require
    // longer development, or a deep rest followed by sustained new weight.
    const opening = level(-0.05, 0);
    if (after < 0.49 || level(0.25, 1.5) < 0.39 || bassGain < 0.1 || lift < 0.1) continue;
    if (body < 0.7 && (lift < 0.27 || level(4, 8) < 0.55 || (sustain < 0.51 && contrast < 0.32))) continue;
    const restart = gap > 0.57 && opening < 0.24 && sustain > 0.7 && contrast > -0.09;
    if (
      longRise < 0.18 &&
      contrast < 0.16 &&
      !restart &&
      !(approach < 0.33 && opening < 0.24 && lift > 0.36 && contrast > -0.09)
    )
      continue;
    if (contrast < -0.1 && (approach > 0.3 || sustain < 0.68)) continue;
    if (approach > 0.35 && after < 0.74 && sustain < 0.78) continue;
    if (approach > 0.4 && sustain < 0.8 && contrast < 0.12) continue;
    if (approach > 0.48 && longRise < 0.26 && lift < 0.42) continue;
    const strength =
      0.21 * lift +
      0.2 * longRise +
      0.14 * contrast +
      0.1 * (body - approach) +
      0.1 * Math.min(1, edge / lowRef) +
      0.11 * Math.min(1, sustain) +
      0.08 * gap +
      0.06 * (1 - opening);
    const sustained = Math.min(lift, longRise, contrast);
    let start = i;
    const floor = peak - edge * 0.78;
    while (start < i + width && bass[start + 1] - bass[start] < floor) start++;
    candidates.push({ at: start * step, strength: Math.max(strength, Math.min(0.4, sustained * 1.5)) });
  }
  const drops: number[] = [];
  candidates.sort((a, b) => b.strength - a.strength);
  const threshold = Math.max(0.36, (candidates[0]?.strength ?? 0) * 0.43);
  const spacing = Math.max(3, 15.5 * beat);
  for (const { at, strength } of candidates) {
    if (strength < threshold) break;
    // Avoid a second reveal on the fill leading in or out of a drop.
    if (drops.every((prev) => Math.abs(at - prev) >= spacing)) drops.push(at);
  }
  return drops.sort((a, b) => a - b);
}
function windowMean(values: number[], from: number, to: number) {
  const first = Math.floor(from * values.length);
  const last = Math.min(values.length, Math.max(first + 1, Math.floor(to * values.length)));
  let sum = 0;
  for (let index = first; index < last; index++) sum += values[index];
  return sum / Math.max(1, last - first);
}

/** Timestamp bass attacks independently of the beat grid. */
export function arenaAttacks(low: number[], full: number[], duration: number): number[] {
  if (!low.length || !full.length || !Number.isFinite(duration) || duration <= 0) return [];
  const step = 0.02;
  const attacks: number[] = [];
  let previousBass = 0;
  let previousEnergy = 0;
  let baseline = 0;
  let last = -0.15;
  for (let at = 0; at < duration; at += step) {
    const start = at / duration;
    const end = Math.min(1, (at + step) / duration);
    const bass = windowMean(low, start, end);
    const energy = windowMean(full, start, end);
    const rise = bass - previousBass;
    if (
      at - last >= 0.15 &&
      rise > Math.max(0.095, baseline * 0.46) &&
      bass > 0.27 &&
      energy - previousEnergy > 0.022
    ) {
      attacks.push(at);
      last = at;
    }
    baseline += (bass - baseline) * 0.15;
    previousBass = bass;
    previousEnergy = energy;
  }
  return attacks;
}
