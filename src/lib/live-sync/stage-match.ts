// 25 Hz amplitude envelopes, never audio samples. A prepared show is only
// eligible while successive windows agree on both recording and position.
export type ShowReference = {
  title?: string;
  artist?: string | null;
  bpm: number;
  anchor: number;
  drops: number[];
  low: number[];
  high: number[];
};
export function compactBand(peaks: number[], duration: number) {
  const result: number[] = [];
  const bins = peaks.length / duration / 25;
  for (let j = 0; j < Math.floor(duration * 25); j++) {
    let sum = 0;
    const from = Math.round(j * bins),
      to = Math.round((j + 1) * bins);
    for (let i = from; i < to; i++) sum += peaks[i];
    result.push(Math.round((255 * sum) / (to - from)));
  }
  return result;
}
const span = 96;
function correlation(a: ArrayLike<number>, b: ArrayLike<number>, end: number, count: number) {
  let x = 0,
    y = 0,
    xx = 0,
    yy = 0,
    xy = 0;
  for (let i = 0; i < count; i++) {
    const u = a[a.length - i - 1],
      v = b[end - i - 1];
    x += u;
    y += v;
    xx += u * u;
    yy += v * v;
    xy += u * v;
  }
  const variance = (count * xx - x * x) * (count * yy - y * y);
  return variance > 1e-6 ? (count * xy - x * y) / Math.sqrt(variance) : 0;
}
function signature(a: ArrayLike<number>, end: number) {
  let bits = 0;
  for (let i = end - 32; i < end; i++) bits = (bits << 1) | Number(a[i] > a[i - 3]);
  return bits;
}
function distance(a: number, b: number) {
  let x = a ^ b;
  x -= (x >>> 1) & 0x55555555;
  x = (x & 0x33333333) + ((x >>> 2) & 0x33333333);
  return (((x + (x >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}
export type StageLocation = { ref: ShowReference; start: number };
export class StageMatcher {
  private index: { ref: ShowReference; low: Int32Array; high: Int32Array }[] = [];
  private low: number[] = [];
  private high: number[] = [];
  private last = -Infinity;
  private sumLow = 0;
  private sumHigh = 0;
  private count = 0;
  private candidate: StageLocation | null = null;
  private match: StageLocation | null = null;
  private nextScan = 0;
  private misses = 0;
  private silent = 0;
  // Forget the old clock and partial fingerprint, keeping the prepared
  // references available when Core Audio resumes after a signal loss.
  resetCapture() {
    this.match = this.candidate = null;
    this.low = [];
    this.high = [];
    this.sumLow = this.sumHigh = this.count = this.misses = this.silent = 0;
    this.last = -Infinity;
    this.nextScan = -Infinity;
  }
  load(refs: ShowReference[]) {
    this.resetCapture();
    this.index = refs.map((ref) => {
      const low = new Int32Array(ref.low.length),
        high = new Int32Array(ref.high.length);
      for (let i = span; i < low.length; i++) {
        low[i] = signature(ref.low, i);
        high[i] = signature(ref.high, i);
      }
      return { ref, low, high };
    });
  }
  private score(ref: ShowReference, end: number, count = span) {
    return (
      0.6 * correlation(this.low, ref.low, end, count) + 0.4 * correlation(this.high, ref.high, end, count)
    );
  }
  private search(time: number) {
    // A second of near-silence followed by a fade can give unrelated
    // recordings high correlation. Wait for music to fill this fingerprint
    // before handing control to an indexed show. Keep the live detector on.
    let quiet = 0;
    for (let i = this.low.length - span; i < this.low.length; i++) {
      quiet = this.low[i] < 0.0005 && this.high[i] < 0.0005 ? quiet + 1 : 0;
      if (quiet >= 25) return null;
    }
    const l = signature(this.low, this.low.length),
      h = signature(this.high, this.high.length);
    let best = 0,
      runner = 0,
      found: StageLocation | null = null;
    for (const { ref, low, high } of this.index) {
      for (let i = span; i < low.length; i++) {
        if (distance(l, low[i]) + distance(h, high[i]) > 21) continue;
        const score = this.score(ref, i);
        if (score > best) {
          if (found && (ref !== found.ref || Math.abs(time - i / 25 - found.start) > 0.12)) runner = best;
          found = { ref, start: time - i / 25 };
          best = score;
        } else if (
          score > runner &&
          found &&
          (ref !== found.ref || Math.abs(time - i / 25 - found.start) > 0.12)
        )
          runner = score;
      }
    }
    if (!found || best < 0.69 || best - runner < 0.045) return null;
    const i = Math.round((time - found.start) * 25);
    // Adjacent scans overlap almost completely. Shared drum loops can win
    // both scans on unrelated tracks, suppressing live drops. Check a
    // disjoint earlier passage when a match is less than decisive.
    const past = Math.min(span, Math.min(this.low.length, i) - span);
    if (past >= span / 2 && best < 0.88) {
      const bass = correlation(this.low.slice(0, -span), found.ref.low, i - span, past);
      const highs = correlation(this.high.slice(0, -span), found.ref.high, i - span, past);
      const agreement = (bass + highs) / 2;
      if (agreement < (best < 0.78 ? 0.5 : 0.24)) return null;
    }
    // Longer shared loops may even agree across two windows. When a
    // third is available, check that both bands followed the same music.
    if (best < 0.85 && this.low.length >= span * 3 && i >= span * 3) {
      const earlier = i - span * 2;
      const bass = correlation(this.low.slice(0, span), found.ref.low, earlier, span);
      const highs = correlation(this.high.slice(0, span), found.ref.high, earlier, span);
      if (Math.min(bass, highs) < (best < 0.78 ? 0.5 : 0.22)) return null;
    }
    if (i > span) {
      const left = this.score(found.ref, i - 1),
        right = this.score(found.ref, i + 1);
      const d = 2 * best - left - right;
      if (d > 0.01) found.start -= Math.min(0.5, Math.max(-0.5, (right - left) / (2 * d))) / 25;
    }
    return found;
  }
  push(time: number, bass: number, high: number) {
    // Core Audio may omit an occasional 10 ms tick. Keep every following
    // bin aligned with the capture clock even when a packet was skipped.
    const missing = Math.round((time - this.last) * 100) - 1;
    if (missing > 0 && missing <= 14) {
      for (let i = missing; i > 0; i--) this.push(time - i / 100, bass, high);
    }
    if (missing > 14 || time <= this.last) {
      this.resetCapture();
    }
    this.last = time;
    this.silent = bass < 0.0001 && high < 0.0001 ? this.silent + 1 : 0;
    this.sumLow += bass;
    this.sumHigh += high;
    if (++this.count < 4) return this.match;
    this.low.push(this.sumLow / 4);
    this.high.push(this.sumHigh / 4);
    this.sumLow = this.sumHigh = this.count = 0;
    if (this.low.length > span * 3) {
      this.low.shift();
      this.high.shift();
    }
    if (this.low.length < span) return null;
    if (this.match) {
      const { ref, start } = this.match;
      const end = Math.round((time - start) * 25);
      // Quantizing to a 40 ms bin can land either side of a transient.
      // Check the adjacent bin for the known sub-bin offset as well.
      const adjacent = end + Math.sign((time - start) * 25 - end);
      const aligned = (pos: number) =>
        pos >= span && pos <= ref.low.length &&
        this.score(ref, pos, 32) > 0.2 && this.score(ref, pos, 96) > 0.52;
      const short = this.score(ref, end, 16);
      const agrees =
        short >= 0.28 ||
        this.score(ref, end, 32) >= 0.24 ||
        (this.score(ref, end, 48) > 0.22 && this.score(ref, end, 96) > 0.5) ||
        (adjacent !== end && this.score(ref, adjacent, 32) > 0.47) ||
        aligned(end) || aligned(end - 1) || aligned(end + 1);
      if (end > ref.low.length || !agrees) this.misses++;
      else this.misses = 0;
      // A repetitive groove can briefly match a different recording. Before
      // sending its next release, verify the full fingerprint or a strong
      // recent match. Allow one bin of phase error on either side.
      const imminent = ref.drops.some((at) => at + start >= time && at + start < time + 1 / 25);
      const lostRelease = imminent && ![end, end - 1, end + 1].some((pos) =>
        pos >= span && pos <= ref.low.length && (
          this.score(ref, pos) >= 0.58 ||
          this.score(ref, pos, 32) >= 0.5 ||
          this.score(ref, pos, 16) >= 0.6
        ),
      );
      if (lostRelease || this.misses >= 12 || end > ref.low.length || this.silent >= 24) {
        this.match = this.candidate = null;
        this.misses = 0;
        this.nextScan = time + 1.2;
      }
    }
    if (!this.match && time >= this.nextScan) {
      const found = this.search(time);
      this.nextScan = time + 0.32;
      if (found && this.candidate?.ref === found.ref && Math.abs(this.candidate.start - found.start) < 0.06) {
        found.start = (found.start + this.candidate.start) / 2;
        this.match = found;
      }
      this.candidate = found;
    }
    return this.match;
  }
}
