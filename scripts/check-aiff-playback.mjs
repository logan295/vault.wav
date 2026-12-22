import ts from 'typescript';
import {readFile,writeFile,mkdtemp,stat,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const root=await mkdtemp(join(tmpdir(),'womp-aiff-'));
try {
 const compiled=ts.transpileModule(await readFile('src/lib/local-audio/playback-file.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
 await writeFile(join(root,'playback.mjs'),compiled);
 process.env.VAULT_WAV_INDEX_PATH=join(root,'library.json');
 const {playbackFile}=await import(join(root,'playback.mjs'));
 for(const bits of [16,24,32]){
  const input=join(root,`tone${bits}.AIFF`);
  execFileSync('/opt/homebrew/bin/ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=440:duration=0.25','-c:a',`pcm_s${bits}be`,input]);
  const before=await readFile(input);
  const [a,b]=await Promise.all([playbackFile(input),playbackFile(input)]);
  assert.equal(a.path,b.path);assert.equal(a.mime,'audio/wav');
  const wav=await readFile(a.path);assert.equal(wav.toString('ascii',0,4),'RIFF');
  const decoded=execFileSync('/opt/homebrew/bin/ffmpeg',['-v','error','-i',a.path,'-f','f32le','-']);
  const original=execFileSync('/opt/homebrew/bin/ffmpeg',['-v','error','-i',input,'-f','f32le','-']);
  assert.deepEqual(decoded,original);assert.deepEqual(await readFile(input),before);
  const mtime=(await stat(a.path)).mtimeMs;await playbackFile(input);assert.equal((await stat(a.path)).mtimeMs,mtime);
 }
 assert.equal((await playbackFile('/tmp/test.mp3')).mime,'audio/mpeg');
 const real=process.env.WOMP_TEST_AIFF;
 if(real)try{await stat(real);const result=await playbackFile(real);assert.ok((await stat(result.path)).size>1000000);console.log('Actual USB AIFF converted successfully');}catch(e){if(e.code!=='ENOENT')throw e;}
 console.log('AIFF 16/24/32-bit exact decoded PCM, concurrent requests, cache reuse, source preservation: PASS');
}finally{await rm(root,{recursive:true,force:true});}
