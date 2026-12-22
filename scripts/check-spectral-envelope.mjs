import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,stat,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,next){if(s==='server-only')return{url:'data:text/javascript,export{}',shortCircuit:true};if(s==='./preview-peaks'||s==='./spectral-balance')return next(s+'.ts',c);return next(s,c);}});
const root=await mkdtemp(join(tmpdir(),'womp-spectral-'));process.env.VAULT_WAV_INDEX_PATH=join(root,'index.json');
try{
 const audio=join(root,'treble.wav');execFileSync('/opt/homebrew/bin/ffmpeg',['-v','error','-f','lavfi','-i','sine=frequency=8000:sample_rate=48000:duration=0.5',audio]);
 const source=await stat(audio);await mkdir(join(root,'waveforms-v7'));
 const original={sourceSize:source.size,sourceModifiedAt:source.mtimeMs,bpm:137,musicalKey:'F#m',beatOffsetSecs:.123,peaks:{full:Array(32).fill(.5),low:Array(32).fill(.2),mid:Array(32).fill(0),high:Array(32).fill(0)},stereo:{left:[],right:[],correlation:1}};
 await writeFile(join(root,'waveforms-v7/test.json'),JSON.stringify(original));
 const {waveformAnalysis}=await import('../src/lib/local-audio/waveform.ts');const result=await waveformAnalysis('test',audio);
 assert.ok(result.peaks.high.reduce((a,b)=>a+b,0)/32>.6,'8 kHz energy survives 800 Hz envelope resampling');assert.ok(result.peaks.low.reduce((a,b)=>a+b,0)/32<.2,'8 kHz tone is not labeled bass');assert.equal(result.bpm,137);assert.equal(result.musicalKey,'F#m');assert.equal(result.beatOffsetSecs,.123);assert.deepEqual(result.peaks.full,original.peaks.full);assert.equal(result.peaks.high.length,32);
 assert.equal(JSON.parse(await readFile(join(root,'waveforms-v7/test.json'),'utf8')).spectralVersion,3);
 console.log('PASS: high-frequency energy survives envelope sampling; source cache upgrade retains BPM, key, beat anchor and full waveform.');
}finally{await rm(root,{recursive:true,force:true});}
