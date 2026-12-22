import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {marks,markSvg} from './ketamind-marks.mjs';
import {LOGO_FIRST,LOGO_LOOKS,LOGO_BEATS} from '../src/lib/vfx/ketamind-logos.ts';

assert.equal(LOGO_BEATS,128);
assert.equal(marks.length,LOGO_LOOKS.length);
const texture=await readFile('public/vfx/ketamind-field.png');
assert(texture.equals(await readFile('desktop/stage/ketamind-field.png')));
const {data,info}=await sharp(texture).greyscale().raw().toBuffer({resolveWithObject:true});
assert.deepEqual([info.width,info.height],[8192,4608]);
const posters=new Set(),identities=new Set();
for(let i=0;i<marks.length;i++){
 const svg=markSvg(i);
 const mask=await sharp(Buffer.from(svg)).flatten().extractChannel('red').raw().toBuffer();
 const x=(i%4)*2048,y=Math.floor(i/4)*1152;
 let ink=0,errors=0;
 for(let j=0;j<1152;j+=3)for(let k=0;k<2048;k+=3){
  const v=mask[j*2048+k];
  if(v>128)ink++;
  if(Math.abs(v-128)>36 && (v>128)!==(data[(y+j)*8192+x+k]>128))errors++;
 }
 assert(ink>4000&&errors===0,LOGO_LOOKS[i]+' field mismatch');
 identities.add(createHash('sha256').update(mask).digest('hex'));
 const poster=await readFile('public/vfx/showcase/motif-'+(LOGO_FIRST+i)+'.jpg');
 posters.add(createHash('sha256').update(poster).digest('hex'));
}
assert.equal(posters.size,16);
assert.equal(identities.size,16);
const shared=(await readFile('src/lib/vfx/ketamind-logo-art.ts','utf8')).split('\x60')[1];
assert((await readFile('desktop/stage/portal.gdshader','utf8')).includes(shared));
console.log('PASS: sixteen unique vector masks match the atlas, unique posters and synchronized native art.');
