import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,next){if(s==='server-only')return {url:'data:text/javascript,export{}',shortCircuit:true};if(s==='../perform/cue-analysis')return next(s+'.ts',c);return next(s,c)}});
const root=await mkdtemp(join(tmpdir(),'womp-cue-test-'));
process.env.VAULT_WAV_INDEX_PATH=join(root,'mac','index.json');
const {metadataPatch,savePerformanceMetadata,readPerformanceMetadata}=await import('../src/lib/local-audio/performance-metadata.ts');
try{
 const usb=join(root,'usb');await mkdir(usb);
 const track={id:'test',volumeId:'usb',relativePath:'song.wav'};
 const cues=[0,32,null,null,null,null,null,null],labels=['My intro','Drop 1',null,null,null,null,null,null];
 assert.ok(metadataPatch.safeParse({hotCues:cues,hotCueLabels:labels}).success);
 assert.ok(!metadataPatch.safeParse({hotCueLabels:['bad length']}).success);
 const result=await savePerformanceMetadata(track,usb,{hotCues:cues,hotCueLabels:labels});assert.equal(result.usbSaved,true);
 const restored=await readPerformanceMetadata([{id:'usb',rootPath:usb}]);assert.deepEqual(restored(track).hotCueLabels,labels);assert.deepEqual(restored(track).hotCues,cues);
 await savePerformanceMetadata(track,usb,{bpm:128});
 const value=JSON.parse(await readFile(join(usb,'.womp/track-metadata.json'),'utf8'));assert.deepEqual(value['song.wav'].hotCues,cues);assert.deepEqual(value['song.wav'].hotCueLabels,labels);
 const generated=await savePerformanceMetadata(track,usb,{}, {suggestions:[{time:0,label:'Overwrite intro'},{time:48,label:'Build 1'},{time:64,label:'Drop 1'},{time:112,label:'Outro'}],limit:8,beatSecs:.5});
 assert.equal(generated.metadata.hotCues[0],0);assert.equal(generated.metadata.hotCueLabels[0],'My intro');assert.equal(generated.metadata.hotCues[1],32);assert.equal(generated.metadata.hotCueLabels[1],'Drop 1');assert.equal(generated.added,3);assert.equal(generated.usbSaved,true);
 const laserShow={enabled:true,cues:[{id:'laser1',time:12,name:'Drop fan',on:true,pattern:2,color:'#00e5ff',power:.8,speed:.35,pan:20,tilt:10,spread:.7,fade:.5}]};
 assert.ok(metadataPatch.safeParse({laserShow}).success);await savePerformanceMetadata(track,usb,{laserShow});await savePerformanceMetadata(track,usb,{bpm:140});const after=JSON.parse(await readFile(join(usb,'.womp/track-metadata.json'),'utf8'));assert.deepEqual(after['song.wav'].laserShow,laserShow);
 console.log('PASS: cue positions and labels round-trip on Mac + USB; BPM updates preserve both; schema rejects malformed cue arrays.');
}finally{await rm(root,{recursive:true,force:true})}
