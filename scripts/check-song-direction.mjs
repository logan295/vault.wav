import assert from 'node:assert/strict';
import {arenaDrops} from '../src/lib/local-audio/arena-drops.ts';
import {arrangeRecording,scoreRecording,recordingAt,LiveShowKey} from '../src/lib/vfx/song-direction.ts';
import {venueScore,VENUE_SCORES} from '../src/lib/vfx/venue-direction.ts';

const duration=384, drops=Array.from({length:21},(_,n)=>16*(n+1));
const samples=fn=>Array.from({length:duration*100},(_,i)=>fn(i/100));
const bass=samples(t=>t%16<8?.82:.07);
const sound={low:bass,full:bass,mid:bass.map(x=>x*.5),high:samples(t=>.2+.17*Math.sin(t))};
const score=scoreRecording(sound,duration,120,drops);
assert.deepEqual(score,scoreRecording(structuredClone(sound),duration,120,drops));
assert.notEqual(score.key,scoreRecording({...sound,high:bass},duration,120,drops).key);
assert.equal(scoreRecording({...sound,full:[]},duration,120,drops),null);
assert.equal(scoreRecording(sound,duration,120,[]).chapters.length,1);
for(const [i,t] of drops.entries()){
 const start=recordingAt(score,t-4,i),near=recordingAt(score,t-.1,i);
 assert.ok(near.build>start.build && near.build>.9);
 assert.equal(recordingAt(score,t,i+1).build,0);
 assert.deepEqual(near,recordingAt(score,t-.1,i));
}
const rigs=VENUE_SCORES.map((_,venue)=>arrangeRecording(score,venueScore(score.key,venue,drops.length)));
for(const rig of rigs){
 assert.equal(new Set(rig.slice(1,21).map(c=>c.artwork)).size,20);
 for(const [i,c] of rig.entries()){
  assert.equal(c.laser,rigs[0][i].laser);
  assert.equal(c.light,rigs[0][i].light);
  if(i===0)continue;
  for(const key of ['light','laser','artwork'])assert.notEqual(c[key],rig[i-1][key]);
  const change=Math.abs(c.hues[0]-rig[i-1].hues[0]);
  assert.ok(Math.min(change,1-change)>.17);
 }
}
for(let i=1;i<=drops.length;i++)assert.equal(new Set(rigs.map(r=>r[i].artwork)).size,rigs.length);
for(const gain of [.1,.5,1]){
 const step=samples(t=>(t<64?.09:.74)*gain);
 assert.deepEqual(arenaDrops(step,step,duration,120),[64]);
}
const loop=samples(t=>t%2<.12?.88:.12);
assert.deepEqual(arenaDrops(loop,loop,duration,120),[]);
console.log("PASS song fingerprints, timed builds, seek, rotation, all stages, quiet masters and repeated kicks");
const input=new LiveShowKey();
const stream=(bass,treble)=>{
 input.push(false,0,0);
 let key;
 for(let n=0;n<200;n++)key=input.push(true,bass,treble);
 assert.ok(key);
 assert.equal(input.push(true,treble,bass),key);
 return key;
};
assert.notEqual(stream(.9,.1),stream(.1,.9));
const a={low:[5,6,4],high:[3,2,7]};
const first=input.push(true,1,1,a);
assert.equal(input.push(true,1,1),first);
assert.notEqual(input.push(true,1,1,{low:a.high,high:a.low}),first);
assert.equal(input.push(true,1,1,structuredClone(a)),first);
console.log("PASS Mac input song switches, stable fallback and reacquisition");
