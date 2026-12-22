import assert from 'node:assert/strict';import {readFile,readdir} from 'node:fs/promises';import {createHash} from 'node:crypto';import {resolve,join} from 'node:path';
import {TRIPPY_LOOPS} from '../src/lib/vfx/trippy-show.ts';
const runtime=process.argv[2]?resolve(process.argv[2]):process.cwd();
const asset='public/audio/a9-fx-processor.js';assert.equal(createHash('sha256').update(await readFile(join(runtime,asset))).digest('hex'),createHash('sha256').update(await readFile(asset)).digest('hex'));
if(runtime!==process.cwd()){
 const missing=new Set([...TRIPPY_LOOPS,'Full Mix','SOUND COLOR FX','BEAT FX','rekordbox-rgb','Trippy loop motif','KETAMIND drop accents','vault-a9-fx']);
 async function scan(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const path=join(dir,entry.name);if(entry.isDirectory())await scan(path);else if(path.endsWith('.js')){const raw=await readFile(path,'utf8');const value=raw.replace(/\\x([\da-f]{2})|\\u([\da-f]{4})/gi,(_,hex,unicode)=>String.fromCharCode(parseInt(hex??unicode,16)));for(const marker of missing)if(value.includes(marker))missing.delete(marker);}}}
 await scan(join(runtime,'.next/static'));assert.deepEqual([...missing],[],'Full Mix/FX/RGB/ten-loop bank must all be compiled');
}
console.log('PASS: real FX worklet asset matches source'+(runtime!==process.cwd()?' and Full Mix/RGB/ten trippy loops are compiled.':'.'));
