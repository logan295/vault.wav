import assert from 'node:assert/strict';
import {performanceEnvelopeAt} from '../src/lib/local-audio/performance-envelope.ts';
import {songMarkers} from '../src/lib/local-audio/song-markers.ts';
import {laserReleaseAt} from '../src/lib/local-audio/laser-policy.ts';
const at=(t,cue,playing=true)=>performanceEnvelopeAt(t,120,.03,[32.03,80.03],cue,.5,.8,.8,playing);
assert(at(30).build>at(20).build,'eight-bar tension ramps with the source clock');
assert.equal(at(32).cut,true);assert.equal(at(32).laserGain,0);assert(at(32).lightGain<.1);
const hit=at(32.03);assert.equal(hit.cut,false);assert.equal(hit.dropBeat,0);assert(hit.lightGain>at(20).lightGain);assert(hit.laserGain>1);
assert(at(34).screenGain<at(28).screenGain,'screens make space for beams on sustained drop');
assert.equal(at(32,undefined,false).cut,false);assert.equal(at(32,undefined,false).lightGain,1);
assert.equal(laserReleaseAt('off',32.03,120,[32.03],'Drop'),0);
assert.equal(laserReleaseAt('open',20,120,[32.03],'Quiet'),1);
assert.equal(laserReleaseAt('arrangement',0,120,[32.03],'Quiet'),0);
assert(laserReleaseAt('arrangement',20,120,[32.03],'Build')<laserReleaseAt('arrangement',32.03,120,[32.03],'Drop'));
assert.equal(laserReleaseAt('drops',32.02,120,[32.03],'Build'),0);
assert.equal(laserReleaseAt('drops',32.03,120,[32.03],'Drop'),1);
assert.equal(at(25,{section:'Quiet',authored:true}).build,0,'authored intro is not overwritten by automatic build anticipation');
const marked=songMarkers([16,32,null],['Build 1','Drop 1',null],[{timeMs:0,label:'Intro'},{timeMs:32000,label:'Quiet'}]);
assert.deepEqual(marked.map(m=>m.section),['Quiet','Build','Drop']);
for(const t of [0,20,31.99,32.03,40,80.03,100])assert.deepEqual(at(t),at(t),'seek reconstruction remains deterministic');
assert(Object.values(performanceEnvelopeAt(NaN,NaN,NaN,[],undefined)).every(v=>typeof v!=='number'||Number.isFinite(v)));
console.log('PASS: authored marker priority, eight-bar builds, pre-drop breath, exact reveal, beam/screen balance, release modes and seek/pause.');
const adjacent=[134.268,140.982];
for(const bpm of [143,168,175]){
 const d=10+16*60/bpm;
 for(const ms of [120,119,90,60,30,1]){
  const f=performanceEnvelopeAt(d-ms*.001,bpm,0,[10,d],undefined);
  assert(f.cut && f.laserGain===0);
 }
}
assert.equal(performanceEnvelopeAt(140.862,143,0,adjacent,undefined).cut,true);
assert.equal(performanceEnvelopeAt(140.982,143,0,adjacent,undefined).impact,1);
assert.equal(performanceEnvelopeAt(10,143,0,[10,10.08],undefined).cut,false);
console.log('PASS: consecutive holds leave a clean gap before the following drop.');
