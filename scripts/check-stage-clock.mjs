import assert from 'node:assert/strict';
import {liveStageAt} from '../src/lib/live-sync/stage-clock.ts';
import {dropPreviewAt} from '../src/lib/local-audio/drop-preview.ts';
import {createSculpture} from '../src/lib/vfx/rocks-sculpture.ts';
import {performanceEnvelopeAt} from '../src/lib/local-audio/performance-envelope.ts';
const signal={beat:79.96,bpm:120,impacts:0,impactAt:null,impactBeat:0,nextDropAt:40,matched:true,cueOrdinal:0,build:1};
for (const [t,build] of [[20,0],[24,0],[32,.5],[39,.9375],[39.99,.999375],[40,0],[40.01,0]]) {
  const frame=liveStageAt(signal,39.98,t,true,4);
  assert(Math.abs(frame.build-build)<1e-5);
  assert.equal(frame.chapter,Number(t>=40));
  assert.equal(frame.dropBeat,t>=40?(t-40)*2:null);
  const env=performanceEnvelopeAt(t,120,0,frame.drops,undefined);
  assert.equal(env.cut,t===39.99);
  if(t>=40)assert.equal(env.impact,1);
}
const after={...signal,impactAt:40,impactBeat:80,beat:80.04,nextDropAt:88,cueOrdinal:1,impacts:1};
assert.deepEqual(liveStageAt(after,40.02,40.01,true,4).chapter,1);
assert.equal(liveStageAt(after,40.02,39.98,true,4).chapter,0);
assert.equal(liveStageAt(after,40.02,40.03,false,4).dropBeat,null);
assert.equal(liveStageAt({...signal,matched:false},39.98,40.01,true,4).dropBeat,null);
console.log("PASS cue prediction, no double count across packets, build, cut, hit and pause");
const rig=createSculpture();
const looks=new Set();
for(let i=0;i<8*3600;i++){
  const reel=dropPreviewAt(0,i*1000,120,true);
  assert.equal(reel.beat,i*2);
  assert(reel.schedule.length<=2);
  if(reel.dropBeat!==0)continue;
  const c=reel.chapter, id=c%6,variant=(c+Math.floor(c/6))%2;
  looks.add(id+':'+variant);
  rig.update(id,reel.time,.75,.91,reel.build,1,1,reel.beat,.88,variant);
  for(const m of rig.scene.children){
    assert(m.count<=m.instanceMatrix.count);
    assert(m.instanceMatrix.array.subarray(0,m.count*16).every(Number.isFinite));
  }
}
assert.equal(looks.size,12);
rig.dispose();
console.log("PASS eight simulated hours, twelve 3D combinations, bounded geometry and cue list");
