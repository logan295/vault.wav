import assert from 'node:assert/strict';
import {previewPeaks} from '../src/lib/local-audio/preview-peaks.ts';
assert.deepEqual(previewPeaks([],180),[]);
assert.deepEqual(previewPeaks([0,0,1,1],2),[0,1]);
assert.equal(previewPeaks([1,0,0,0],1)[0],.5,'transients must not flatten the overview to peak amplitude');
assert.equal(previewPeaks(new Float32Array(48000).fill(.25)).length,180);
assert.deepEqual(previewPeaks([2,-2],2),[1,1]);
console.log('PASS: true energy overview, silence, transients, bounded amplitude and compact resolution.');
