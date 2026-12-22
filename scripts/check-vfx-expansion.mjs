import assert from 'node:assert/strict';
import {readFile,stat,readdir} from 'node:fs/promises';
import {createReadStream} from 'node:fs';
import {createHash} from 'node:crypto';
import {join,resolve} from 'node:path';
const source=process.cwd();
const runtime=process.argv[2]?resolve(process.argv[2]):source;
const manifest=JSON.parse(await readFile(join(source,'public/vj-loops/bass-impact-manifest.json'),'utf8'));
assert.equal(manifest.clips.length,22,'18 additional loops and four previous additions');
assert.equal(new Set(manifest.clips.map(c=>c.id)).size,22,'distinct loop IDs');
async function hash(file){const h=createHash('sha256');for await(const chunk of createReadStream(file))h.update(chunk);return h.digest('hex');}
for(const clip of manifest.clips){
 for(const [asset,digest] of [[clip.src,clip.sha256],[clip.poster,clip.posterSha256]]){
  const path=join(runtime,'public',asset);assert((await stat(path)).size>0,asset);assert.equal(await hash(path),digest,`${clip.label}: ${asset} must match verified source`);
 }
}
if(runtime===source){
 const catalog=await readFile(join(source,'src/lib/vfx/builtins.ts'),'utf8');
 for(const clip of manifest.clips){assert(catalog.includes(`"id": "${clip.id}"`));assert(catalog.includes(clip.src));}
}
if(runtime!==source){
 const missing=new Set([...manifest.clips.map(c=>c.label),'Bass Impact / Mantissa','Bass reactor','Riddim crusher','Shockwave core','Razor vortex']);
 async function scan(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const path=join(dir,entry.name);if(entry.isDirectory())await scan(path);else if(entry.name.endsWith('.js')){const text=await readFile(path,'utf8');for(const label of missing)if(text.includes(label))missing.delete(label);}}}
 await scan(join(runtime,'.next/static'));
 assert.deepEqual([...missing],[],'compiled desktop UI must include every loop label, bank and reactive look');
}
console.log(`PASS: all 22 added videos and thumbnails match verified hashes in ${runtime}.`);
