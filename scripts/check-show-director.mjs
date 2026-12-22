import assert from 'node:assert/strict';
import { performanceCue,performanceGate,performanceTarget,performanceRigGroup,showScoreAt } from '../src/lib/local-audio/show-director.ts';
for(const age of [0,1,3,7.99,8,8.5,12,16,24,32]){
 for(const style of ['cinematic','club','peak'])for(const bank of ['eyes','roof','floor']){
  const left=performanceTarget(age,-8,-1,bank,style,.7),middle=performanceTarget(age,-8,0,bank,style,.7),right=performanceTarget(age,-8,1,bank,style,.7);
  assert.ok([...left,...middle,...right].every(Number.isFinite));
  for(let i=0;i<3;i++)assert.ok(Math.abs(middle[i]-(left[i]+right[i])/2)<1e-8,'each projector keeps one straight fan');
 }
}
for(const boundary of [8,16,24,32]){
 const a=performanceTarget(boundary-1e-6,8,.4,'eyes','club',.7),b=performanceTarget(boundary+1e-6,8,.4,'eyes','club',.7);
 assert.ok(a.every((v,i)=>Math.abs(v-b[i])<.001),'phrase transitions have no pose jump');
}
assert.equal(performanceCue(40,3,0).motif,performanceCue(100,3,0).motif,'drop score is anchored to the drop, not song start');
assert.equal(performanceCue(30,null,.8).lightLook,'Build ladder');
assert.equal(performanceGate(0,'eyes'),true);assert.equal(performanceGate(0,'roof'),true);assert.equal(performanceGate(0,'floor'),true);
for(const t of [1,1.25,1.5,2,2.5,3])assert.equal(performanceGate(t,'roof'),true,'ceiling holds its shape instead of flickering every subdivision');
assert.equal(performanceGate(2,'floor'),false);assert.equal(performanceGate(4.2,'floor'),true);
console.log('PASS: shared drop score, coplanar fans, continuous eight-beat transitions, buildup lighting and bank call/response.');

assert.deepEqual(performanceTarget(1,8,.5,'eyes','club',.7,0),performanceTarget(3,8,.5,'eyes','club',.7,0),'zero speed holds the fan within its motif');
assert.notDeepEqual(performanceTarget(2,8,.5,'eyes','club',.7,.5),performanceTarget(2,8,.5,'eyes','club',.7,1),'speed control changes coordinated motion');

assert.equal(performanceRigGroup(.2,'roof',2),true,'full rig is reserved for the opening hit');
assert.equal(performanceRigGroup(2,'roof',0),true);assert.equal(performanceRigGroup(2,'roof',1),false);
assert.equal(performanceRigGroup(9,'roof',1),true);assert.equal(performanceRigGroup(9,'roof',0),false);

assert.equal(performanceCue(40,2,.8).lightLook,'Symmetric arch','a held drop phrase takes precedence over an overlapping future build');

const drops=[32,80];
assert.equal(showScoreAt(31.999,120,0,drops).section,'Build');
assert.equal(showScoreAt(31.999,120,0,drops).dropBeat,null);
const hit=showScoreAt(32,120,0,drops);
assert.equal(hit.section,'Drop');assert.equal(hit.dropBeat,0);assert.equal(hit.mix,1);
assert.equal(showScoreAt(32.25,120,0,drops).look,hit.look,'hold the authored look between phrase boundaries');
assert.equal(showScoreAt(40.01,120,0,drops).section,'Groove','release after the configured drop hold');
assert.notDeepEqual(showScoreAt(80,120,0,drops).palette,hit.palette,'change palette on a new drop, not every onset');
assert.deepEqual(showScoreAt(35,120,0,drops),showScoreAt(35,120,0,drops),'seeking reconstructs the same complete score');
assert.equal(showScoreAt(4,120,0,[],'Quiet').brightness,.28);
assert.equal(showScoreAt(31,120,0,drops).palette,showScoreAt(32,120,0,drops).palette,'lighting introduces the same palette before the laser reveal');
console.log('PASS: audio-clock section score, exact drop edge, held VFX, authored palettes and seek determinism.');

for(const t of [32,32.0625,32.25,33,35.999]){const s=showScoreAt(t,120,0,drops);assert.equal(s.previous,s.look,'opening impact look must hold without reverting during its first phrase');assert.equal(s.mix,1);}
