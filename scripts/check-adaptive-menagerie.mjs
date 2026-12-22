import assert from 'node:assert/strict';
import {menagerieAt,advanceMenagerie} from '../src/lib/vfx/adaptive-menagerie.ts';
const at=(beat,drops=[],extra={},speed=1)=>menagerieAt({time:beat/2,bpm:120,beat,...extra},drops,1,speed);
for(const beat of [0,.1,1,10,1000]){const s=at(beat);assert(Object.values(s).every(Number.isFinite));assert(s.mix>=0&&s.mix<=1);assert(s.from>=0&&s.from<4);}
for(let beat=0;beat<15;beat+=.125)assert.equal(at(beat).mix,0,'first15beats hold readable logo');
assert(at(15.5).mix>.4&&at(15.5).mix<.6);
assert.equal(at(16).from,1);assert.equal(at(16).mix,0);
assert.equal(new Set([0,16,32,48].map(beat=>at(beat).from)).size,4);
let morphFrames=0;for(let beat=0;beat<64;beat+=1/60){const s=at(beat);if(s.mix>0&&s.mix<1)morphFrames++;}
assert(morphFrames/(64*60)<.065,'normal morph occupancy stays below6.5%');
for(const edge of [16,20,24,28,32]){
 const left=at(edge-1e-6,[8]),right=at(edge+1e-6,[8]);
 const weights=s=>{const v=[0,0,0,0];v[s.from]=1-s.mix;v[s.to]+=s.mix;return v;};
 const a=weights(left),b=weights(right);assert(a.every((x,i)=>Math.abs(x-b[i])<1e-5),'continuous silhouette at every boundary');
}
assert.notEqual(at(21,[8]).from,at(21).from,'drop sequence advances every bar');
assert.equal(at(18,[8]).mix,0,'drop retains readable characters between short morph windows');
assert(at(21,[8]).warp>at(21).warp,'heavy drop sustains stronger deformation');
assert(at(12,[],{bass:1,energy:1}).warp>at(12,[],{bass:0,energy:0}).warp);
assert.deepEqual(at(25,[8,8,10]),at(25,[10,8,8]),'overlapping or unsorted cues do not duplicate boundaries');
assert.deepEqual(at(12,[8]),at(12,[8]),'seek is deterministic');
assert.deepEqual(at(12,[],{transportRate:1}),at(12,[],{transportRate:1.25}),'pitch never doubles the beat rate');
const offsetScore=menagerieAt({time:10.25,bpm:120,beat:20,beatOffset:.25},[8.25]);assert.equal(offsetScore.from,at(20,[8]).from,'nonzero beatgrid offset aligns drops');
for(const speed of [.25,1,2])for(const beat of [0,4,16,256])assert(Object.values(at(beat,[8],{},speed)).every(Number.isFinite));
assert(Object.values(menagerieAt({time:NaN,bpm:NaN,bass:Infinity},[],NaN,NaN)).every(Number.isFinite));
assert(at(20,[8],{dropBeat:4},1).punch<.000001);
const quiet=menagerieAt({time:10,bpm:120,beat:20,attack:1,dropBeat:0},[8],1,1,4,false);assert.equal(quiet.punch,0);assert.equal(quiet.zoom,0);
const a=at(0),b=at(20,[8]);let state=advanceMenagerie(null,a,'track-a',0,.016);
state=advanceMenagerie(state,b,'track-b',10,.016);assert.equal(state.blend,0);assert.deepEqual(state.previous,a);
for(let i=0;i<20;i++)state=advanceMenagerie(state,b,'track-b',10+(i+1)/60,1/60);
assert.equal(state.blend,1,'song handover completes within250ms');
state=advanceMenagerie(state,a,'track-b',0,.016);assert.equal(state.blend,0,'seek also crossfades');
state=advanceMenagerie(state,b,'track-c',10,.016);assert(Object.values(state.current).every(Number.isFinite),'rapid changes stay valid');
let slow=advanceMenagerie(null,a,'slow',0,.016);slow=advanceMenagerie(slow,b,'slow',1,1);assert.equal(slow.blend,1,'a slow render frame never masquerades as a seek');
console.log('PASS: readable phrase holds, beatgrid/drop boundaries, sustained drops, all subjects, seek/pitch/pause, finite bounds and bounded song handovers.');

const dense=[1.2,2.7,4.1,5.6,7.9];let denseMorph=0;for(let beat=0;beat<64;beat+=1/60){const s=at(beat,dense);if(s.mix>0&&s.mix<1)denseMorph++;}assert(denseMorph/(64*60)<.16,'overlapping off-grid detection cannot cause constant morphing');
