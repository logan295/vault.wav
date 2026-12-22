import assert from "node:assert/strict";
import { SystemRhythm } from "../src/lib/live-sync/system-rhythm.ts";

import { StageMatcher, compactBand } from "../src/lib/live-sync/stage-match.ts";

function session() {
  const tracker = new SystemRhythm();
  let tick = 0;
  return (seconds, bpm, { offset = 0, gain = 1, manual = null, breakdown = false } = {}) => {
    let frame;
    for (let n = 0; n < seconds * 100; n++) {
      const phase = (((n / 100 + offset) * bpm) / 60) % 1;
      const kick = breakdown ? 0 : Math.exp(-18 * phase);
      const hat = 0.04 * Math.exp(-30 * ((phase + 0.5) % 1));
      const v = gain;
      frame = tracker.push(
        ++tick / 100,
        (0.04 + kick * 0.32 + hat) * v,
        (0.005 + kick * 0.3) * v,
        (0.02 + kick * 0.12) * v,
        (0.01 + kick * 0.08 + hat) * v,
        manual,
      );
    }
    return frame;
  };
}
function check(frame, bpm, seconds, offset = 0) {
  assert(frame.playing && frame.locked, "expected a beat lock at " + bpm);
  assert(Math.abs(frame.bpm - bpm) < 0.6, "expected " + bpm + " BPM, got " + frame.bpm);
  const error = frame.beat - ((seconds - 0.01 + offset) * bpm) / 60;
  const ms = (Math.abs(error - Math.round(error)) * 60000) / bpm;
  assert(ms < 30, "beat error " + ms + " ms at " + bpm);
}
for (const bpm of [75, 99, 120, 123.5, 128, 140, 150, 174, 185]) {
  const frame = session()(10, bpm, { gain: 0.22 });
  check(frame, bpm, 10);
  assert.equal(frame.impacts, 0, "steady kicks are not drops");
}
const play = session();
check(play(12, 128), 128, 12);
check(play(6, 174, { offset: 0.15 }), 174, 6, 0.15);
check(play(7, 174, { offset: 0.025 }), 174, 7, 0.025);
const silence = play(1.25, 100, { gain: 0 });
assert(!silence.locked && !silence.playing && silence.impactAt === null);
check(play(7, 110), 110, 7);
assert.equal(play(3, 150, { manual: 116 }).bpm, 116);
check(play(9, 150), 150, 9);

const show = session();
show(8, 120);
show(4, 120, { breakdown: true });
const drop = show(0.06, 120);
assert.equal(drop.impacts, 1);
assert(Math.abs(drop.impactAt - 12) < 0.03);
assert.equal(show(10, 120).impacts, 1);
show(4, 120, { breakdown: true });
assert.equal(show(0.06, 120).impacts, 2);
assert.equal(show(1.25, 120, { gain: 0 }).impactAt, null);
// A brief kick or a bass-only swell after a quiet passage shouldn't consume
// the cooldown before the full-band release. Check the original attack time.
for (const gain of [1, 0.1]) {
  const tracker = new SystemRhythm();
  let tick = 0;
  function windows(count, energy, bass, mid) {
    let frame;
    for (let i = 0; i < count; i++) {
      frame = tracker.push(++tick / 100, energy * gain, bass * gain, mid * gain, 0.02 * gain);
    }
    return frame;
  }
  windows(400, 0.15, 0.02, 0.12);
  assert.equal(windows(2, 0.7, 0.61, 0.35).impacts, 0);
  assert.equal(windows(180, 0.15, 0.02, 0.12).impacts, 0);
  assert.equal(windows(10, 0.65, 0.61, 0.08).impacts, 0);
  windows(180, 0.15, 0.02, 0.12);
  const onset = (tick + 1) / 100;
  const frame = windows(4, 0.7, 0.61, 0.35);
  assert.equal(frame.impacts, 1);
  assert.equal(frame.impactAt, onset);
}

// A sub-heavy release can be darker than the preceding groove. A deep
// stop and an attack above the bass distinguish it from an isolated sub.
for (const attack of [false, true]) {
  const tracker = new SystemRhythm();
  let frame;
  for (let tick = 1; tick <= 1204; tick++) {
    const bands = tick <= 1050 ? [0.8, 0.44, 0.36, 0.16]
      : tick <= 1165 ? [0.3, 0.16, 0.17, 0.06]
      : tick <= 1200 ? [0.08, 0.01, 0.06, 0.02]
      : [0.66, 0.6, 0.21, attack ? 0.07 : 0.01];
    frame = tracker.push(tick / 100, ...bands, 120);
  }
  assert.equal(frame.impacts, Number(attack));
  if (attack) assert.equal(frame.impactAt, 12.01);
}

// A continuing riser can mask the high frequencies of a new bass line.
// Compare with the same attack after a fading fill, and with an intro kick.
for (const gain of [1, 0.22]) {
  for (const [kind, expected] of [["rising", 1], ["fading", 0], ["intro", 0], ["early", 1]]) {
    const detector = new SystemRhythm();
    const start = kind === "intro" || kind === "early" ? 1100 : 2200;
    let result;
    for (let tick = 1; tick <= start + 4; tick++) {
      const left = start - tick;
      const bands = left >= 155 ? [0.44, 0.21, 0.17, 0.08]
        : left >= 30 ? [0.16, left === 80 ? 0.20 : 0.05, 0.11, 0.04]
        : left >= 0 ? (kind === "fading" ? [0.07, 0.025, 0.05, 0.01] : [0.19, 0.08, 0.12, 0.04])
        : kind === "intro" ? [0.7, 0.6, 0.25, 0.12]
        : [0.7, 0.6, 0.31, kind === "early" ? 0.12 : 0.025];
      result = detector.push(tick / 100, ...bands.map(v => v * gain), 135);
    }
    assert.equal(result.impacts, expected, kind + " at gain " + gain);
    if (expected) assert.equal(result.impactAt, (start + 1) / 100);
  }
}

const flat = new SystemRhythm();
for (let n = 0; n < 1600; n++) {
  const result = flat.push(n / 100, 0.15, 0.045, 0.08, 0.03);
  assert(!result.locked && result.impactAt === null);
}
console.log(
  "PASS: live BPM, beat phase, gapless switches, silence, manual override, drops, steady kicks and unmetered audio.",
);

// Distinct non-periodic envelopes exercise identification independently of
// estimated tempo. Join two streams mid-song, at different playback levels.
let seed = 23;
function reference(bpm, drops) {
  const band = () =>
    compactBand(
      Array.from({ length: 40 * 100 }, () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
      }),
      40,
    );
  return { bpm, anchor: 0.07, drops, low: band(), high: band() };
}
const a = reference(128, [3, 16.255, 25.25]);
const b = reference(174, [5, 10.333]);
const matcher = new StageMatcher();
matcher.load([a, b]);
const live = new SystemRhythm();
let now = 10000;
function stream(ref, offset, duration, gain, manual = null) {
  let frame;
  for (let i = 0; i < duration * 100; i++) {
    const index = Math.floor((offset * 100 + i) / 4);
    const bass = (gain * ref.low[index]) / 255;
    const high = (gain * ref.high[index]) / 255;
    const time = ++now / 100;
    const loc = matcher.push(time, bass, high);
    frame = live.push(time, (bass + high) / 2, bass, 0, high, manual, loc);
  }
  return frame;
}
const first = stream(a, 8, 6, 0.22);
assert(first.matched && first.locked && first.bpm === 128);
assert.equal(first.cueOrdinal, 1);
assert.equal(first.impacts, 0, "no catch-up flash for a cue passed before lock");
assert(Math.abs(first.trackTime - 14) < 0.01);
assert(Math.abs(first.nextDropAt - 108.255) < 0.01);
assert(Math.abs(first.build - (1 - (2.255 * 128) / 1920)) < 0.002);
const passed = stream(a, 14, 3, 0.22);
assert.equal(passed.impacts, 1);
assert.equal(passed.cueOrdinal, 2);
assert.equal(passed.impactAt, first.nextDropAt);
assert.equal(stream(a, 17, 1, 0.22, 111).bpm, 111);
const switching = stream(b, 4, 2, 0.8);
assert.equal(switching.nextDropAt, null, "release previous track's pending cue");
assert.equal(switching.impactAt, null);
const second = stream(b, 6, 5, 0.8);
assert(second.matched && second.bpm === 174);
assert.equal(second.impacts, 2);
assert(Math.abs(second.impactAt - 116.333) < 0.01);
assert.equal(second.nextDropAt, null);
const paused = stream(b, 11, 1.2, 0);
assert(!paused.playing && !paused.matched && !paused.locked);
assert.equal(paused.impactAt, null);
assert.equal(matcher.push(0.01, 0.1, 0.1), null, "capture clock restarted");
matcher.load([a, { ...a }]);
assert(!stream(a, 0, 9, 0.5).matched, "ambiguous recordings must use live analysis");
console.log("PASS: prepared cues, eight-bar ramp, mid-track start, gapless handoff and ambiguous matches.");

// Lost native samples must not shift the envelope timeline. A larger
// interruption must cancel the show instead of coasting across the gap.
const packets = new StageMatcher();
packets.load([a]);
for (let tick = 1; tick <= 1300; tick++) {
  if (tick % 97 === 0 || (tick >= 810 && tick < 820)) continue;
  const index = Math.floor((tick - 1) / 4);
  const loc = packets.push(tick / 100, a.low[index] / 255, a.high[index] / 255);
  if (tick > 600) assert(loc && Math.abs(loc.start) < 0.01);
}
// A watchdog reset can occur even when the next packet's native clock
// is contiguous. It must release stale cues and preserve the loaded index.
packets.resetCapture();
for (let tick = 1; tick <= 700; tick++) {
  const index = Math.floor((tick - 1) / 4);
  const loc = packets.push(13 + tick / 100, a.low[index] / 255, a.high[index] / 255);
  if (tick <= 380) assert.equal(loc, null, "wait for a fresh fingerprint");
  if (tick > 600) assert(loc?.ref === a && Math.abs(loc.start - 13) < 0.01);
}
console.log("PASS: capture reset releases stale cues and reacquires without a second fetch.");
assert.equal(packets.push(21, 0.4, 0.5), null);
console.log("PASS: missing capture ticks keep position, long gaps release the song.");

// A coincidental match can survive the normal loss timeout. Verify the
// final 40 ms bin before a scheduled release independently of that timeout.
function verifyRelease(switchAway) {
  let state = 9;
  const noise = () => ((state = Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  const low = Array.from({ length: 800 }, noise);
  const high = Array.from({ length: 800 }, noise);
  const follower = new StageMatcher();
  follower.load([{ low, high, bpm: 120, anchor: 0, drops: [8.015] }]);
  let location;
  for (let bin = 0; bin < 200; bin++) {
    const changed = switchAway && bin >= 154;
    const bass = changed ? noise() : low[bin];
    const treble = changed ? noise() : high[bin];
    for (let i = 1; i <= 4; i++) location = follower.push((bin * 4 + i) / 100, bass, treble);
    if (bin === 125 || bin === 198) assert(location, "expected lock before the final check");
  }
  return location;
}
assert(verifyRelease(false), "keep a corroborated release");
assert.equal(verifyRelease(true), null, "discard the release when the current audio no longer agrees");
console.log("PASS: verify live audio before firing an indexed release.");

// A bright pickup can precede the sub by a few frames. A lone kick with
// the same transient must not consume the next drop's cooldown.
for (const gain of [1, 0.2]) {
  const detector = new SystemRhythm();
  let tick = 0;
  function feed(count, ...bands) {
    let result;
    for (let i = 0; i < count; i++) result = detector.push(++tick / 100, ...bands.map(v => v * gain), 180);
    return result;
  }
  feed(2000, 0.36, 0.19, 0.23, 0.13);
  for (const bright of [false, true]) {
    feed(150, 0.36, 0.19, 0.23, 0.13);
    feed(50, 0.31, 0.08, 0.2, 0.16);
    const onset = (tick + 1) / 100;
    feed(1, 0.71, 0.25, 0.53, 0.28);
    feed(1, 0.72, 0.45, 0.48, 0.17);
    feed(2, 0.75, 0.6, 0.36, 0.13);
    const result = feed(4, 0.75, 0.68, 0.26, bright ? 0.15 : 0.07);
    assert.equal(result.impacts, Number(bright));
    if (bright) assert.equal(result.impactAt, onset);
  }
}

// A short shared drum passage after unrelated music must not take over
// the show. The same noisy passage after a matching intro is valid.
function sharedGroove(sameIntro) {
  let seed = 993;
  const sample = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
  const low = Array.from({ length: 500 }, sample);
  const high = Array.from({ length: 500 }, sample);
  const follower = new StageMatcher();
  follower.load([{ low, high, bpm: 125, anchor: 0, drops: [] }]);
  let locked = false;
  for (let bin = 0; bin < 225; bin++) {
    const gain = sameIntro || bin >= 100 ? 0.58 : 0;
    const bass = low[bin] * gain + (1 - gain) * sample();
    const treble = high[bin] * gain + (1 - gain) * sample();
    for (let i = 1; i <= 4; i++) {
      if (follower.push((4 * bin + i) / 100, bass, treble)) locked = true;
    }
  }
  return locked;
}
assert.equal(sharedGroove(true), true);
assert.equal(sharedGroove(false), false);

// Silence and a common fade-in must not determine the next show's
// identity. Resume normal matching when the gap clears the window.
{
  let seed = 531;
  function band() {
    return Array.from({ length: 360 }, (_, i) => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return i < 70 ? 0.0002 : (0.01 + seed / 4294967296) * Math.min(1, (i - 69) / 40);
    });
  }
  const ref = { low: band(), high: band(), bpm: 145, anchor: 0, drops: [] };
  const detector = new StageMatcher();
  detector.load([ref]);
  let lock;
  for (let i = 0; i < 200; i++) {
    for (let k = 1; k <= 4; k++) lock = detector.push((4 * i + k) / 100, ref.low[i], ref.high[i]);
    if (i < 140) assert.equal(lock, null, "wait for a fingerprint with enough music");
  }
  assert.equal(lock?.ref, ref);
}

// A quiet vocal pickup can precede the release by four bars. An
// off-phrase kick in the same build should leave the stage alone.
for (const gain of [1, 0.22]) {
  for (const beats of [14, 16, 32]) {
    const detector = new SystemRhythm();
    let tick = 0;
    function feed(count, ...bands) {
      const [energy, bass, mid, high] = bands.map((value) => value * gain);
      let result;
      for (let i = 0; i < count; i++) result = detector.push(++tick / 100, energy, bass, mid, high, 120);
      return result;
    }
    feed(2100, 0.22, 0.055, 0.16, 0.08);
    const pickup = feed(4, 0.68, 0.56, 0.31, 0.06);
    assert.equal(pickup.impacts, 0, "an isolated intro kick should not fire the show");
    feed(beats * 50 - 390, 0.3, 0.18, 0.2, 0.07);
    feed(10, 0.68, 0.6, 0.3, 0.1);
    feed(341, 0.28, 0.19, 0.16, 0.05);
    feed(35, 0.15, 0.07, 0.09, 0.04);
    const release = feed(4, 0.68, 0.57, 0.3, 0.08);
    assert.equal(release.impacts, beats === 14 ? 0 : 1);
    assert.equal(release.impactAt, beats === 14 ? null : (2101 + beats * 50) / 100);
  }
}

// Repeating a short loop gives a kick the same attack and lead-in on
// each bar. A new layer on the downbeat must still be allowed through.
for (const gain of [1, 0.25]) {
  for (const changed of [false, true]) {
    const detector = new SystemRhythm();
    let frame;
    for (let tick = 1; tick <= 412; tick++) {
      const kick = (tick > 200 && tick <= 212) || tick > 400;
      const bands = !kick ? [0.15, 0.02, 0.12, 0.02]
        : changed && tick > 400 ? [0.81, 0.61, 0.46, 0.33]
        : [0.7, 0.61, 0.35, 0.08];
      frame = detector.push(tick / 100, ...bands.map((v) => v * gain), 120);
    }
    assert.equal(frame.impacts, Number(changed), "only a changed attack should fire on the second bar");
    if (changed) assert.equal(frame.impactAt, 4.01);
  }
}

// A spoken tag can fill in the last fraction of a beat after a full
// stop. Without the stop this same hit belongs to an ongoing groove.
for (const stop of [false, true]) {
  for (const gain of [1, 0.25]) {
    const detector = new SystemRhythm();
    let frame;
    for (let tick = 1; tick <= 804; tick++) {
      const bands = tick <= 640 ? [0.66, 0.57, 0.27, 0.1]
        : stop && tick > 735 && tick <= 752 ? [0.004, 0.001, 0.002, 0.001]
        : tick <= 790 ? [0.16, 0.05, 0.13, 0.04]
        : tick <= 800 ? [0.34, 0.23, 0.22, 0.05]
        : [0.69, 0.58, 0.3, 0.1];
      frame = detector.push(tick / 100, ...bands.map((v) => v * gain), 140);
    }
    assert.equal(frame.impacts, Number(stop), "a vocal tag needs a preceding stop");
    if (stop) assert.equal(frame.impactAt, 8.01);
  }
}
