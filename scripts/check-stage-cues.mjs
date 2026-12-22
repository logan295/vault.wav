import assert from 'node:assert/strict';
import {arenaDrops} from '../src/lib/local-audio/arena-drops.ts';
import {showDropSchedule} from '../src/lib/local-audio/show-drop-timing.ts';
import {performanceEnvelopeAt} from '../src/lib/local-audio/performance-envelope.ts';
import {ketamindAt} from '../src/lib/vfx/ketamind-show.ts';
import output from '../desktop/show-output.cjs';

const track=Array.from({length:12000},(_,i)=>i<4000?.06:i<4800?.36:i<5200?.05:.92);
const found=arenaDrops(track,track,60,120);
assert.equal(found.length,1);
assert(Math.abs(found[0]-26)<.015);
assert.deepEqual(showDropSchedule([10.044],[],120,0,90,.004),[10.044]);
assert.deepEqual(showDropSchedule([10.044],[11.012],120,0,90,.004),[11.012]);
assert.equal(performanceEnvelopeAt(13.97,120,0,[10,14],undefined).cut,true);
assert.equal(performanceEnvelopeAt(14,120,0,[10,14],undefined).cut,false);
const looks=new Set();
for(let song=0;song<10;song++){
 const time=12.421;
 const pose=ketamindAt({time,bpm:140,beat:time*140/60},[time],{songKey:song.toString(16).padStart(6,'0').padEnd(24,'0')});
 assert.equal(pose.impact,1);
 looks.add(pose.from);
 const data=Array(17).fill(1);
 const packet=output.encodeStage(data,[pose.from,pose.to,pose.mix]);
 assert.equal(packet.length,116);
 assert.equal(packet.readFloatBE(104),pose.from);
 assert.equal(output.encode(data).length,100);
 assert.equal(output.encodeStage(data,[Infinity,1,1]).length,100);
}
assert.equal(looks.size,10);
console.log('PASS: phrase ranking, off-grid attacks, manual precedence, overlapping drops, ten motifs and native OSC frames.');
// A slightly early bass return must have the same reveal as an exact downbeat.
for(const bpm of [85,139.92,140,145,174,175]){
 const at=(time,anchor=0,playing=true)=>performanceEnvelopeAt(time,bpm,anchor,[12],undefined,.5,.7,.75,playing);
 for(const ms of [0,1,8,16.7,17.1,19.9]){
  const off=at(12+ms/1000,12-29*60/bpm+.024);
  assert.equal(off.impact,1);assert.equal(off.pulse,1);
  assert.equal(off.lightGain,at(12).lightGain);
  assert.equal(off.screenGain,at(12).screenGain);
  assert.equal(off.laserGain,at(12).laserGain);
 }
 assert.equal(at(11.999).impact,0);
 assert.equal(at(12,0,false).impact,0);
 assert(at(12.05).impact<1);
}
console.log('PASS: peak through first 20 ms, no early trigger, no paused impact, source-clock decay.');

// Check the whole local stage packet, including the last venue and camera.
// Native controls must never change the public OSC frame size.
for(let venue=0;venue<13;venue++)for(let camera=0;camera<8;camera++){
 const frame=Array(17).fill(1);
 const controls=[venue,camera,.68,1,.55,1.1,1,1,1,0,1,-1,-1,-1,-1,-1,-1,-1,1,1];
 const native=output.encodeStage(frame,[9,8,.25,...controls]);
 assert.equal(native.length,216);
 assert.equal(native.readFloatBE(136),venue);
 assert.equal(native.readFloatBE(140),camera);
 assert.equal(native.readFloatBE(180),-1);
 assert.deepEqual(native.subarray(56,124),output.encode(frame).subarray(32));
 assert.equal(output.encodeStage(frame,[1,2,0,...controls.slice(0,19),NaN]).length,100);
}
console.log('PASS: all 13 venues, eight cameras and controls round-trip on the local stage packet.');

const {venueScore,VENUE_SCORES}=await import('../src/lib/vfx/venue-direction.ts');
assert.equal(VENUE_SCORES.length,13);
for(let venue=0;venue<VENUE_SCORES.length;venue++){
 for(const key of ['abc123','ketamind','']){
  const sequence=venueScore(key,venue,32);
  for(let n=1;n<sequence.length;n++){
   const cue=sequence[n];
   for(const bank of ['laser','light','variant','motif']){
    assert.notEqual(cue[bank],sequence[n-1][bank]);
    assert.equal(venueScore(key,venue,1,n-1)[1][bank],cue[bank]);
   }
   const controls=[venue,0,.68,1,.55,1.1,1,1,1,0,1,-1,-1,-1,-1,-1,-1,-1,1,1];
   const frame=Array(17).fill(1);
   const packet=output.encodeStage(frame,[cue.motif,cue.motif,0,...controls,cue.laser,cue.light,cue.variant,...cue.hues,1,n]);
   assert.equal(packet.length,256);
   assert.equal(packet.readFloatBE(224),cue.laser);
   assert.equal(packet.readFloatBE(228),cue.light);
   assert.equal(packet.readFloatBE(252),n);
   assert.deepEqual(packet.subarray(64,132),output.encode(frame).subarray(32));
  }
 }
}
console.log('PASS: distinct cue sequences, seek reconstruction, direction packets and preview cycling.');
for(const key of ['set-1','set-2','preview']){
 const reference=venueScore(key,0,32);
 for(let venue=0;venue<VENUE_SCORES.length;venue++){
  const cues=venueScore(key,venue,32);
  for(const [i,cue] of cues.entries()){
   assert.equal(cue.laser,reference[i].laser);
   assert.equal(cue.light,reference[i].light);
   if(i)assert.notEqual(cue.variant%4,cues[i-1].variant%4);
  }
 }
}
console.log('PASS: shared laser and moving-head patterns with rotating concert artwork.');
const {CONCERT_LOOKS}=await import('../src/lib/vfx/trippy-show.ts');
const count=CONCERT_LOOKS.length;
assert.equal(count,20);
assert.equal(new Set(CONCERT_LOOKS).size,count);
for (const id of ['preview','abc123','live',...Array.from({length:50},(_,i)=>String(i))]){
 const lists=VENUE_SCORES.map((_,v)=>venueScore(id,v,count*2));
 for(const [venue,list] of lists.entries()){
  for(const n of [1,3,7,count]){
   const group=list.slice(n,n+count);
   assert.equal(new Set(group.map(x=>x.artwork)).size,count);
   assert.deepEqual(venueScore(id,venue,1,n-1)[1],group[0]);
   for(const [j,x] of group.entries()){
    assert(CONCERT_LOOKS[x.artwork]);
    if(j)assert.notEqual(x.artwork%4,group[j-1].artwork%4);
   }
  }
 }
 for(let n=0;n<=count;n++)assert.equal(new Set(lists.map(list=>list[n].artwork)).size,13);
}
console.log('PASS: 20 unique subjects per rotation, 13 different stages per cue, deterministic seek.');
