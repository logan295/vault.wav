import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
registerHooks({resolve(s,c,next){if(['./clock','./key','./cue-analysis','./a9-fx'].includes(s)&&c.parentURL?.endsWith('/perform/engine.ts'))return next(s+'.ts',c);return next(s,c);}});
const {beatAt,changeTempo,nextBoundary}=await import('../src/lib/perform/clock.ts');
const clock={bpm:120,anchorBeat:0,anchorTime:0,owner:'header',locked:false};
assert.equal(beatAt(clock,3),6);
assert.equal(nextBoundary(clock,.1,1),.5);
assert.equal(nextBoundary(clock,.49,1),1);
const changed=changeTempo(clock,150,3.25);assert.equal(beatAt(changed,3.25),6.5);assert.equal(beatAt(changed,4.25),9);
assert.equal(changeTempo(clock,NaN,2),clock);
class Param{value=0;setValueAtTime(v){this.value=v;}setTargetAtTime(v){this.value=v;}linearRampToValueAtTime(v){this.value=v;}cancelScheduledValues(){}}
class Node{gain=new Param();delayTime=new Param();frequency=new Param();Q=new Param();threshold=new Param();knee=new Param();ratio=new Param();attack=new Param();release=new Param();playbackRate=new Param();connect(n){return n;}disconnect(){}start(time,offset){this.startTime=time;this.startOffset=offset;}stop(){}}
class Context{currentTime=0;destination=new Node();createGain(){return new Node();}createDelay(){return new Node();}createDynamicsCompressor(){return new Node();}createAnalyser(){return new Node();}createBiquadFilter(){return new Node();}createBufferSource(){return new Node();}async resume(){}async close(){}}
globalThis.AudioContext=Context;
const {PerformEngine}=await import('../src/lib/perform/engine.ts');
const e=new PerformEngine(()=>{});e.setTempo(120);
for(const d of e.decks){d.buffer={duration:120};d.track={bpm:120};}
e.context.currentTime=.1;await Promise.all([e.play(0),e.play(1)]);assert.equal(e.decks[0].startedAt,.5);assert.equal(e.decks[1].startedAt,.5);
e.context.currentTime=1;assert.equal(e.position(0),.5);
e.setTempo(150);assert.equal(e.position(0),.5);e.context.currentTime=2;assert.equal(e.position(0),1.75);
e.set(0,{loop:true,loopBars:1,cue:0,loopStart:0});assert.equal(e.decks[0].source.loopEnd,2);
e.set(0,{muted:true});assert.equal(e.channels[0].level.gain.value,0);
e.set(1,{solo:true});assert.equal(e.channels[2].level.gain.value,0);assert.equal(e.channels[1].level.gain.value,.75);
e.setOwner(0);e.setLocked(true);e.setOwner(1);assert.equal(e.clock.owner,'header');
e.setLocked(false);e.setOwner(0);e.setTempo(132);assert.equal(e.decks[0].rate,1.1);assert.ok(Math.abs(e.decks[0].settings.pitch-10)<1e-8);
e.decks[0].settings.cue=4;e.cue(0);assert.equal(e.decks[0].playing,false);assert.equal(e.position(0),4);
e.cueDown(0);e.cueUp(0);await Promise.resolve();assert.equal(e.decks[0].playing,false);assert.equal(e.position(0),4);
e.decks[0].hotCues[0]=null;e.hotCue(0,0);assert.equal(e.decks[0].hotCues[0],4);e.hotCue(0,0);await Promise.resolve();assert.equal(e.decks[0].playing,true);e.hotCue(0,0,true);assert.equal(e.decks[0].hotCues[0],null);
e.set(0,{muted:false,solo:false});e.set(1,{solo:false});e.setDjMode(true);e.setCrossfader(-1);assert.equal(e.channels[0].level.gain.value,.75);assert.equal(e.channels[1].level.gain.value,0);e.setCrossfader(1);assert.ok(e.channels[0].level.gain.value<1e-10);assert.equal(e.channels[1].level.gain.value,.75);
const {keyShift}=await import('../src/lib/perform/key.ts');assert.equal(keyShift('Dm','Em'),2);assert.equal(keyShift('8A','9A'),-5);assert.equal(keyShift('C major','Am'),null);
e.context.state='running';e.setDjMode(false);e.set(0,{muted:false,solo:false});e.setQuantum(8);await e.play(0);const shifter={playbackRate:new Param(),pitch:new Param(),pitchSemitones:new Param(),connect(n){return n;},disconnect(){},port:{close(){}}};e.decks[0].shifter=shifter;e.beginScrub(0);for(let i=0;i<60;i++){e.scrubTo(0,20+i*.1);assert.ok(e.decks[0].startedAt<=e.context.currentTime+.006);assert.equal(e.decks[0].shifter,shifter);}e.endScrub(0);assert.ok(e.decks[0].playing);e.cue(0);assert.equal(e.channels[0].level.gain.value,0);e.beginScrub(0);e.scrubTo(0,9);e.endScrub(0);assert.equal(e.position(0),9);assert.equal(e.decks[0].playing,false);e.decks[0].hotCues=Array(8).fill(null);e.decks[0].hotCues[0]=3;e.phraseCues(0);assert.equal(e.decks[0].hotCues[0],3);assert.ok(e.decks[0].hotCues.every(v=>v!==null&&v<120));
e.set(0,{level:0,muted:true,solo:false,headphoneCue:true});await e.play(0,0,false);e.setDjMode(true);e.setCrossfader(1);assert.equal(e.channels[0].level.gain.value,0);assert.equal(e.channels[0].cue.gain.value,1);e.setHeadphones({mix:0,level:.7});assert.equal(e.cueMix.gain.value,1);assert.equal(e.headphones.gain.value,.7);assert.equal(e.masterToPhones.gain.value,0);e.setHeadphones({mix:1,masterCue:true});assert.equal(e.cueMix.gain.value,0);assert.equal(e.masterToPhones.gain.value,1);e.cue(0);assert.equal(e.channels[0].cue.gain.value,0);
// Beat-aware controls preserve loop length and musical position, including manual loops.
e.stopAll();e.decks[0].track={bpm:120,performance:{firstBeatSecs:.1}};e.decks[0].offset=10.22;e.set(0,{quantize:true,loop:false});
assert.ok(Math.abs(e.snapPosition(0,10.22)-10.1)<1e-8);
e.autoLoop(0,4);assert.ok(Math.abs(e.decks[0].settings.loopStart-10.1)<1e-8);assert.ok(Math.abs(e.decks[0].settings.loopEnd-12.1)<1e-8);
e.resizeLoop(0,.5);assert.ok(Math.abs(e.decks[0].settings.loopEnd-11.1)<1e-8);
e.beatJump(0,8);assert.ok(Math.abs(e.decks[0].settings.loopStart-14.1)<1e-8);assert.ok(Math.abs(e.decks[0].settings.loopEnd-15.1)<1e-8);
e.set(0,{loop:false,quantize:false});e.seek(0,8.23);e.setCue(0);assert.equal(e.decks[0].settings.cue,8.23);
e.beatJump(0,-64);assert.equal(e.position(0),0);
e.autoLoop(0,.25);assert.equal(e.decks[0].settings.loopEnd-e.decks[0].settings.loopStart,.125);
console.log('PASS: quantized cues, fractional auto loops, manual loop resizing and beat-jump loop movement.');
e.stopAll();assert.ok(e.decks.every(d=>!d.playing));e.setMaster(-1);assert.equal(e.master.gain.value,0);await e.close();
console.log('PASS: cue return/preview cancellation, writable hot cues, master-deck BPM, crossfader, key parsing;  clock phase, quantized deck launches, continuous tempo changes, loop duration, mute/solo, owner lock, stop and output limits.');
const aligned=new PerformEngine(()=>{});aligned.context.state='running';aligned.clock.bpm=128;
aligned.decks[0].track={bpm:120,performance:{firstBeatSecs:.17}};aligned.decks[1].track={bpm:138,performance:{firstBeatSecs:.31}};
aligned.decks[0].buffer={duration:240};aligned.decks[1].buffer={duration:240};
await aligned.play(0,4.33,false);aligned.setOwner(0);await aligned.play(1,17.7,false);aligned.context.currentTime=1.11;
aligned.beatSync(1);await Promise.resolve();aligned.context.currentTime=aligned.decks[1].startedAt;
const phaseOf=i=>{const d=aligned.decks[i];return ((aligned.position(i)-d.track.performance.firstBeatSecs)/(60/d.track.bpm)%1+1)%1;};
assert.ok(Math.abs(phaseOf(0)-phaseOf(1))<1e-7,'sync must follow master track grid, not a free-running header clock');
aligned.setTempo(136);aligned.context.currentTime+=10;assert.ok(Math.abs(phaseOf(0)-phaseOf(1))<1e-7,'synced beat phase must survive tempo changes');await aligned.close();
console.log('PASS: mismatched native BPM and grid offsets align to the actual master deck; phase remains aligned after tempo changes.');

// Paused pointer scrubs only update source time; controls redraw once on release.
let scrubUpdates=0;const scrubEngine=new PerformEngine(()=>scrubUpdates++);scrubEngine.decks[0].buffer={duration:120};scrubUpdates=0;scrubEngine.beginScrub(0);for(let i=0;i<120;i++)scrubEngine.scrubTo(0,i*.1);assert.equal(scrubUpdates,0);assert.equal(scrubEngine.position(0),11.9);scrubEngine.endScrub(0);assert.equal(scrubUpdates,1);await scrubEngine.close();console.log("PASS: 120 paused scrub moves avoid control rerenders; release commits one update.");

const manual=new PerformEngine(()=>{});manual.context.state='running';
for(const d of manual.decks){d.buffer={duration:120};d.track={bpm:120,performance:{firstBeatSecs:.1}};}
manual.decks[0].offset=10.2;manual.decks[1].offset=20.39;manual.setOwner(0);
manual.alignPhase(1);assert.ok(Math.abs(manual.position(1)-20.2)<1e-8);assert.equal(manual.decks[1].playing,false);
manual.jog(1,.01);assert.ok(Math.abs(manual.position(1)-20.21)<1e-8);
manual.set(1,{sync:false,quantize:true});manual.setQuantum(8);await manual.play(1,20.39,false);
manual.alignPhase(1);await Promise.resolve();assert.ok(manual.decks[1].playing);assert.ok(manual.decks[1].startedAt<manual.context.currentTime+.01);assert.equal(manual.decks[1].settings.sync,false);
manual.jog(1,-1000);await Promise.resolve();assert.equal(manual.position(1),0);await manual.close();
console.log('PASS: manual phase matching follows master, preserves transport and tempo, bypasses launch quantization; 10ms nudges and bounds.');

const quick=new PerformEngine(()=>{});quick.context.state='running';quick.context.currentTime=.123;quick.setDjMode(true);quick.setQuantum(8);quick.decks[0].buffer={duration:120};quick.decks[0].track={bpm:120};quick.decks[0].hotCues[0]=12;
quick.hotCue(0,0);assert.equal(quick.decks[0].startedAt,.123,'hot cue must not wait for a launch boundary');quick.cue(0);quick.toggle(0);assert.equal(quick.decks[0].startedAt,.123,'DJ transport responds on current audio quantum');quick.cue(0);quick.cueDown(0);assert.equal(quick.decks[0].startedAt,.123,'cue preview has no fixed launch offset');quick.cueUp(0);assert.equal(quick.decks[0].playing,false);
const routing={playbackRate:new Param(),pitch:new Param(),pitchSemitones:new Param(),connect(n){return n;},disconnect(){},port:{close(){}}};quick.decks[0].shifter=routing;quick.decks[0].rate=1;quick.updatePitch(0);assert.equal(quick.pitchRoutes.has(0),false,'unity playback uses the existing direct graph');quick.decks[0].rate=1.1;quick.updatePitch(0);assert.equal(quick.pitchRoutes.get(0),true);quick.decks[0].rate=1;quick.updatePitch(0);assert.equal(quick.pitchRoutes.get(0),false);quick.set(0,{keyShift:2});assert.equal(quick.pitchRoutes.get(0),true);await quick.close();console.log('PASS: immediate DJ transport, hot cues and preview; direct unity path, key-lock and key-shift routing.');

const statusEngine=new PerformEngine(()=>{});statusEngine.context.state='running';statusEngine.decks[0].buffer={duration:120};statusEngine.decks[0].track={bpm:120};await statusEngine.play(0,0,false);assert.equal(statusEngine.decks[0].pending,false);assert.equal(statusEngine.decks[0].status,'Playing');statusEngine.cue(0);statusEngine.context.currentTime=.1;await statusEngine.play(0,0,true);assert.equal(statusEngine.decks[0].pending,true);statusEngine.context.currentTime=statusEngine.decks[0].startedAt;statusEngine.position(0);assert.equal(statusEngine.decks[0].pending,false);assert.equal(statusEngine.decks[0].status,'Playing');await statusEngine.close();console.log('PASS: cue feedback is Playing immediately; scheduled launches clear pending on the audio clock.');

// Full Mix uses all four real channel assignments while preserving pre-fader cue.
const fullMix=new PerformEngine(()=>{});fullMix.context.state='running';fullMix.setDjMode(false);fullMix.setFullMixMode(true);
for(let i=0;i<4;i++){fullMix.decks[i].buffer={duration:120};fullMix.decks[i].track={bpm:120};await fullMix.play(i,0,false);}
fullMix.setCrossfader(-1);assert.equal(fullMix.channels[2].level.gain.value,.75);assert.equal(fullMix.channels[3].level.gain.value,0);
fullMix.set(3,{crossfade:'thru',headphoneCue:true});assert.equal(fullMix.channels[3].level.gain.value,.75);
fullMix.set(3,{level:0});assert.equal(fullMix.channels[3].cue.gain.value,1);
fullMix.setColorFxAmount(2,2);assert.equal(fullMix.a9Fx.color.amounts[2],1);
fullMix.setA9Fx({beat:{type:'roll',target:2,depth:2}});assert.equal(fullMix.a9Fx.beat.depth,1);assert.equal(fullMix.a9Fx.beat.target,2);
await fullMix.close();console.log('PASS: Full Mix four-channel A/B/THRU routing, independent cue and bounded real FX state.');

const gridEngine=new PerformEngine(()=>{}),originalFetch=globalThis.fetch;gridEngine.loadBands=async()=>{};
gridEngine.decks[0].track={id:'grid-a',bpm:71,musicalKey:'G minor'};gridEngine.decks[0].hotCues[0]=7;
let request;
try{
 globalThis.fetch=async(url,options)=>{request={url,options};return {ok:true,json:async()=>({metadata:{bpm:142,firstBeatSecs:.1},gridSource:'rekordbox',usbSaved:true})};};
 await gridEngine.analyze(0,{gridOnly:true});assert.deepEqual(JSON.parse(request.options.body),{mode:'grid'});assert.equal(gridEngine.decks[0].track.bpm,142);assert.equal(gridEngine.decks[0].track.musicalKey,'G minor');assert.equal(gridEngine.decks[0].hotCues[0],7);assert.match(gridEngine.decks[0].status,/Rekordbox grid restored/);
 let finish;globalThis.fetch=()=>new Promise(resolve=>{finish=resolve;});const pending=gridEngine.analyze(0,{gridOnly:true});gridEngine.decks[0].track={id:'grid-b',bpm:150};gridEngine.decks[0].generation++;gridEngine.decks[0].status='New track';finish({ok:true,json:async()=>({metadata:{bpm:100,firstBeatSecs:0}})});await pending;assert.equal(gridEngine.decks[0].track.id,'grid-b');assert.equal(gridEngine.decks[0].status,'New track');
}finally{globalThis.fetch=originalFetch;await gridEngine.close();}
console.log('PASS: one-click grid-only request protects key/cues and discards stale analysis after switching songs.');
