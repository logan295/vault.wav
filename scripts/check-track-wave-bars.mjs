import assert from 'node:assert/strict';
import {trackWaveBars,trackTimeFromPointer} from '../src/lib/local-audio/track-wave-bars.ts';
assert.deepEqual(trackWaveBars([],100),[]);
const bars=trackWaveBars([0,.1,.2,.5,1],5);assert.equal(bars.length,5);assert.equal(bars[0],.025);assert.equal(bars[4],1);assert.ok(bars.every((v,i)=>!i||v>=bars[i-1]));
assert.ok(trackWaveBars([NaN,Infinity,-1,0],100).every(Number.isFinite));
assert.equal(trackTimeFromPointer(150,100,100,200),100);assert.equal(trackTimeFromPointer(-20,100,100,200),0);assert.equal(trackTimeFromPointer(500,100,100,200),200);assert.equal(trackTimeFromPointer(100,100,0,200),0);assert.equal(trackTimeFromPointer(200,100,100,0),0);
console.log('PASS: real-source bars, bounded amplitudes, invalid/silent data handling and precise clamped click/drag timing.');
