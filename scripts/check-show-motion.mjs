import assert from 'node:assert/strict';
import { concertMotion, fitShowGrid } from '../src/lib/local-audio/show-motion.ts';
import { videoSyncAt } from '../src/lib/vfx/audio-reactivity.ts';
import output from '../desktop/show-output.cjs';

const attacks=Array.from({length:320},(_,n)=>.13+n*60/139.81+.004*Math.sin(n*7));
const fitted=fitShowGrid(attacks,140,0);
assert.ok(Math.abs(fitted.bpm-139.81)<.012 && Math.abs(fitted.anchor-.13)<.01);
assert.deepEqual(fitShowGrid([0,1,3,4],140,.3),{ bpm:140,anchor:.3 });
for (const fps of [24,30,48,60,120]) {
  const frames=Array.from({length:fps*3},(_,i)=>concertMotion(i/fps*2,i<fps?null:(i-fps)*2/fps,i<fps?i/fps:0,.8,.6));
  assert(frames[fps].aperture>frames[fps-1].aperture);
  assert.deepEqual(frames[fps+fps/2], concertMotion(3,1,0,.8,.6));
  assert(frames.every(frame=>Object.values(frame).every(Number.isFinite)));
}
const sync=(time,video,previous,playing=true)=>videoSyncAt(time,1,1,10,video,previous,playing,300);
assert.equal(sync(9.995,.005,9.98).seek,false);
assert.equal(sync(2,1.95,1.99).seek,false);
assert(sync(2,1.95,1.99).rate>1);
assert(sync(2,2.05,1.99).rate<1);
assert(sync(2,2.12,1.99).seek);
assert(sync(2,2.09,2.09,false).seek);
assert.equal(sync(22,2.1,8,false).target,2);
assert.equal(output.encode([1]),null);
assert.equal(output.encode(Array(17).fill(Infinity)),null);
assert.equal(output.encode(Array(17).fill(1)).length,100);
console.log('PASS: onset fit and fallback, 24–120 fps motion, loop wrap, decoder trim, seek recovery and OSC validation');
