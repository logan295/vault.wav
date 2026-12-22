import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
const nativeRequire=createRequire(import.meta.url);
function load(path,fetch){const js=ts.transpile(readFileSync(path,'utf8'),{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022});const module={exports:{}};new Function('require','module','exports','fetch',js)(name=>name==='server-only'?{}:nativeRequire(name),module,module.exports,fetch);return module.exports;}
const {conditionalJson}=load('src/lib/local-audio/conditional-json.ts',globalThis.fetch);
const url='http://localhost/api/local/tracks';const initial=conditionalJson(new Request(url),{tracks:[{id:'one'}]});const tag=initial.headers.get('etag');assert.equal(initial.status,200);
assert.equal(conditionalJson(new Request(url,{headers:{'If-None-Match':`W/${tag}`}}),{tracks:[{id:'one'}]}).status,304);
const changed=conditionalJson(new Request(url,{headers:{'If-None-Match':tag}}),{tracks:[{id:'two'}]});assert.equal(changed.status,200);assert.notEqual(changed.headers.get('etag'),tag);
let calls=0,mode='initial';
const {readLocalJson}=load('src/lib/local-audio/client-json.ts',async(_,options)=>{calls++;await new Promise(resolve=>setTimeout(resolve,5));if(mode==='fail')throw new Error('Offline');if(mode==='unchanged'){assert.equal(options.headers['If-None-Match'],'"v1"');return new Response(null,{status:304});}return new Response(JSON.stringify({tracks:[{id:mode}]}),{status:200,headers:{etag:mode==='initial'?'"v1"':'"v2"'}});});
const [a,b]=await Promise.all([readLocalJson(url),readLocalJson(url)]);assert.equal(calls,1);assert.strictEqual(a,b);
mode='unchanged';assert.strictEqual(await readLocalJson(url),a);
mode='changed';assert.notStrictEqual(await readLocalJson(url),a);
mode='fail';await assert.rejects(readLocalJson(url),/Offline/);
mode='recovered';assert.equal((await readLocalJson(url)).tracks[0].id,'recovered');
console.log('PASS: unchanged/changed HTTP validators, weak tags, concurrent-request coalescing, identity reuse, and recovery after network failure.');
