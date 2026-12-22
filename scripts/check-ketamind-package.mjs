import assert from 'node:assert/strict';
import {readFile,readdir,stat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {join,resolve,basename} from 'node:path';
const source=process.cwd(),runtime=process.argv[2]?resolve(process.argv[2]):source;
const manifest=JSON.parse(await readFile(join(source,'public/vj-loops/ketamind/manifest.json'),'utf8'));
assert.equal(manifest.clips.length,15,'all fifteen custom KETAMIND loops must ship');
const sha=async path=>createHash('sha256').update(await readFile(path)).digest('hex');
for(const clip of manifest.clips){
 const video=join(runtime,'public',clip.src);
 const expected=manifest.verification.find(item=>item.file===basename(clip.src));assert(expected,clip.id);
 assert.equal(await sha(video),expected.sha256,`${clip.id}: verified video bytes`);
 const poster=join(runtime,'public',clip.poster);assert((await stat(poster)).size>0);
 assert.equal(await sha(poster),await sha(join(source,'public',clip.poster)),`${clip.id}: matching poster`);
}
const {activeVfxCatalog}=await import('./vfx-catalog-gate.mjs');
const {isRetiredVfx}=await import('../src/lib/vfx/vfx-policy.ts');
const active=await activeVfxCatalog(source);
assert(manifest.clips.every(clip=>isRetiredVfx(clip)),'legacy mixed-character pack explicitly retired');
assert(active.every(clip=>!isRetiredVfx(clip)),'retired characters cannot enter the active catalog');
console.log('PASS: retired archive video/poster hashes preserved; active catalog excludes retired character packs.');
