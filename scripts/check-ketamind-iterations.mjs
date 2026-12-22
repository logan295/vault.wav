import assert from 'node:assert/strict';
import {ketamindIterationAt} from '../src/lib/vfx/ketamind-iterations.ts';
for(const ordinal of [-1,-.01,NaN,Infinity,-Infinity])assert.deepEqual(ketamindIterationAt(ordinal),{mode:0,strength:0},'no heavy look before a valid drop');
const pairs=new Set();
for(let ordinal=0;ordinal<16;ordinal++){
 const look=ketamindIterationAt(ordinal);
 assert.equal(look.strength,1,'heavy look stays at full strength during caller hold');
 assert(Number.isInteger(look.mode)&&look.mode>=0&&look.mode<4);
 pairs.add(`${ordinal%4}/${look.mode}`);
 assert.deepEqual(ketamindIterationAt(ordinal+.93),look,'ordinary beat progress cannot change an iteration');
 assert.notEqual(look.mode,ketamindIterationAt(ordinal+1).mode,'each successive drop has a different look');
}
assert.equal(pairs.size,16,'four clips each receive all four distinctly different heavy iterations');
for(const n of [1e12,Number.MAX_SAFE_INTEGER,Number.MAX_VALUE]){const look=ketamindIterationAt(n);assert(Number.isFinite(look.mode)&&look.mode>=0&&look.mode<=3);}
const history=[0,1,7,15,3,0,7].map(ketamindIterationAt);assert.deepEqual(history[2],history[6],'seeking back restores the same look');
assert.deepEqual(ketamindIterationAt(16),ketamindIterationAt(0),'sixteen-drop combination cycle is repeatable');
console.log('PASS: no pre-drop effect; deterministic heavy looks; 16 clip/iteration combinations; distinct adjacent drops; seek recovery; finite long clocks.');
