import {readFileSync,writeFileSync} from 'node:fs';
const source=readFileSync('src/lib/vfx/stage-art.ts','utf8').split('\x60')[1];
if(!source.includes('vec3 lightField('))throw Error('Missing stage art');
const logo=readFileSync('src/lib/vfx/ketamind-logo-art.ts','utf8').split('\x60')[1];
if(!logo.includes('vec3 kmShow('))throw Error('Missing logo art');
const path='desktop/stage/portal.gdshader';
const [header,fragment]=readFileSync(path,'utf8').split(/\/\/ BEGIN SHARED[\s\S]*?\/\/ END SHARED/);
if(!fragment)throw Error('Missing stage art template');
writeFileSync(path,header+'// BEGIN SHARED'+source+logo+'// END SHARED'+fragment);
