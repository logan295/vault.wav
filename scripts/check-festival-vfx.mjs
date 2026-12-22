import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import ts from 'typescript';
const source=readFileSync('src/lib/local-audio/projector-patterns.ts','utf8');
const js=ts.transpile(source,{module:ts.ModuleKind.CommonJS});const mod={exports:{}};new Function('exports','module',js)(mod.exports,mod);
for(let pattern=35;pattern<=38;pattern++)for(const x of [-23,0,23])for(const phase of [0,1,100,10000])for(const fan of [-1,0,1]){
 const target=mod.exports.projectorPatternTarget(pattern,x,false,fan,phase,.7,1);
 assert(target.every(Number.isFinite));assert.equal(target[2]>=24,true);
}
const renderer=readFileSync('src/components/laser-show-renderer.tsx','utf8');assert(renderer.includes('const NEW_STAGES:StagePreset[]=["mainstage","hangar","panorama"]'));assert(renderer.includes('const STAGE_CHOICES=Object.keys(STAGE_PRESETS) as StagePreset[];'));
for(let i=120;i<=127;i++){
 const file=`public/vj-loops/mantissa-${i}.mp4`;assert(existsSync(file));assert(existsSync(`public/vj-loops/thumbs/mantissa-${i}.jpg`));
 const meta=JSON.parse(execFileSync('ffprobe',['-v','error','-show_entries','stream=codec_name,width,height','-of','json',file]));const video=meta.streams.find(s=>s.codec_name==='h264');assert(video&&Math.max(video.width,video.height)>=2048);
}
console.log('Festival picker, finite house formations, and eight 2K H.264 assets verified.');
