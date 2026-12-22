// Infer phase from actual bass onsets, only for tracks with no prepared grid.
// Search close to the reported tempo. Reject weak or short evidence.
export function fitShowGrid(attacks: readonly number[], bpm: number, anchor: number) {
  const original = { bpm, anchor };
  if (attacks.length < 24 || bpm < 50 || bpm > 240 || !Number.isFinite(bpm)) return original;
  if (attacks[attacks.length - 1] - attacks[0] < 28) return original;
  let best = 0, tempo = bpm, phase = 0;
  for (let i = -55; i <= 55; i++) {
    const candidate = bpm + i / 100;
    const scale = candidate * Math.PI / 30;
    let x = 0, y = 0;
    for (const t of attacks) {
      x += Math.cos(t * scale);
      y += Math.sin(t * scale);
    }
    const strength = Math.hypot(x, y) / attacks.length;
    if (strength > best) {
      best = strength;
      tempo = candidate;
      phase = Math.atan2(y, x) / scale;
    }
  }
  if (best < .36) return original;
  const beat = 60 / tempo;
  // Keep the original bar number, then refine with inliers close to a kick.
  phase += Math.round((anchor - phase) / beat) * beat;
  const residuals = attacks.map(t => t - phase - Math.round((t - phase) / beat) * beat)
    .filter(error => Math.abs(error) < .055).sort((a, b) => a - b);
  if (residuals.length < Math.max(12, attacks.length * .32)) return original;
  phase += residuals[Math.floor(residuals.length / 2)];
  const count = (period: number, origin: number) => attacks.reduce((n,t) =>
    n + Number(Math.abs(t-origin-Math.round((t-origin)/period)*period) < .05), 0);
  phase = Math.max(0, phase);
  if (count(beat, phase) < count(60/bpm, anchor) + Math.max(4, attacks.length*.04)) return original;
  return { bpm: Math.round(tempo * 100) / 100, anchor: phase };
}

const sat = (x: number) => Math.max(0, Math.min(1, x));
const ease = (x: number) => { const t = sat(x); return t*t*(3 - 2*t); };

// One continuous, audio-position based movement for the rig and the wall.
// Last half beat pulls inward, then the impact fans out and rebounds.
export function concertMotion(beat: number, dropBeat: number | null, build: number, hit: number, bass: number, bpm = 0) {
  const age = dropBeat ?? beat;
  const step = age % 1;
  const accent = Math.max(sat(hit), Math.exp(-step * 9) * (.36 + sat(bass) * .42));
  const opening = dropBeat === null ? 0 : Math.exp(-Math.max(0,dropBeat-.020*bpm/60) * 2.3);
  const arc = dropBeat === null ? 0 : Math.sin(Math.PI * ease(dropBeat / 2));
  const tension = ease(build);
  const sweep = Math.sin(age * Math.PI / 4) * (dropBeat === null ? .25 + tension * .5 : .92);
  const lift = .3 * Math.sin(age * Math.PI / 2) + arc * .7 + opening * .65 - tension * .38;
  const aperture = 1 - tension * .34 + opening * .55 + arc * .22 + accent * .08;
  return { sweep, lift, aperture, accent, opening, tension };
}
export type ConcertMotion = ReturnType<typeof concertMotion>;
