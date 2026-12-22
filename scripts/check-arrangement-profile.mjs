import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
registerHooks({resolve(specifier,context,next){return next(specifier==='../vfx/ketamind-show'?`${specifier}.ts`:specifier,context);}});
const {arrangementForTrack}=await import('../src/lib/local-audio/arrangement-profile.ts');
const {programSong,songCueAt}=await import('../src/lib/local-audio/song-show.ts');
const {showDropSchedule}=await import('../src/lib/local-audio/show-drop-timing.ts');
const {HOT_SHOT_ID,HOT_SHOT_DROPS}=await import('../src/lib/vfx/ketamind-show.ts');
const fallback=[{time:0,section:'Drop'},{time:92,section:'Build'}];
assert.strictEqual(arrangementForTrack({songKey:'other'},fallback),fallback);
const markers=arrangementForTrack({songKey:HOT_SHOT_ID},fallback);
const drops=showDropSchedule([104.495],markers.filter(c=>c.section==='Drop').map(c=>c.time),146,.025,185.142875);
assert.deepEqual(drops,[...HOT_SHOT_DROPS]);
const bands=Object.fromEntries(['full','low','mid','high'].map(key=>[key,Array(1024).fill(.5)]));
const program=programSong(bands,185.142875,146,.025,drops,HOT_SHOT_ID,markers);
for(const [time,section] of [[0,'Quiet'],[6.6,'Build'],[13.176,'Drop'],[26.3,'Groove'],[32.902,'Build'],[39.477,'Drop'],[90,'Groove'],[98.655,'Build'],[104.495,'Build'],[105.230,'Drop'],[120,'Groove'],[159.477,'Quiet'],[180,'Quiet']]){
 assert.equal(songCueAt(program,time)?.section,section,`shared Hot Shot section at ${time}s`);
}
assert.deepEqual(fallback,[{time:0,section:'Drop'},{time:92,section:'Build'}]);
console.log('PASS: verified Hot Shot sections drive the shared show; false early drops excluded and other tracks unchanged.');
