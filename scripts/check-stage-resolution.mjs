import assert from 'node:assert/strict';
import {nativeStageDpr} from '../src/lib/vfx/stage-resolution.ts';

for (const [w, h, scale, expected] of [
  [3840, 2160, 1, 1], [1920, 1080, 2, 2], [2560, 1440, 1.5, 1.5],
  [2560, 1440, 2, 1.5], [1080, 1920, 2, 2], [5120, 2160, 1, .75],
  [1920, 1080, 1, 1], [1470, 900, 2, 2], [0, 0, 2, 1]
]) assert.equal(nativeStageDpr(w, h, scale), expected);
console.log('PASS: native stage pixel ratio on UHD, Retina, portrait and ultrawide displays');
