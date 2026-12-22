// Build a scalar distance lookup for GPU bevels, in logo texels. The alpha of
// the old decal includes its backing plate. Isolate the actual ink instead.
import sharp from 'sharp';
import {copyFile} from 'node:fs/promises';
const {data,info:{width:w,height:h}}=await sharp('public/vfx/adaptive-menagerie/logo-sdf.png').ensureAlpha().raw().toBuffer({resolveWithObject:true});
const count=w*h;
const inside=Uint8Array.from({length:count},(_,i)=>Number(data[i*4]>130&&data[i*4+3]>110));
const d=new Float32Array(count).fill(10000);
for(let i=w;i<count-w;i++)if(inside[i]!==inside[i-1]||inside[i]!==inside[i+1]||inside[i]!==inside[i-w]||inside[i]!==inside[i+w])d[i]=.5;
for(const sign of [1,-1]){
 for(let k=w+1;k<count-w-1;k++){
  const i=sign>0?k:count-1-k;
  if(i%w===0||i%w===w-1)continue;
  d[i]=Math.min(d[i],d[i-sign]+1,d[i-sign*w]+1,d[i-sign*w-1]+Math.SQRT2,d[i-sign*w+1]+Math.SQRT2);
 }
}
const values=Buffer.from(d.map((v,i)=>Math.max(0,Math.min(255,Math.round(128+(inside[i]?1:-1)*v*1.6)))));
const out='public/vfx/ketamind-field.png';
await sharp(values,{raw:{width:w,height:h,channels:1}}).toColourspace('b-w').png().toFile(out);
await copyFile(out,'desktop/stage/ketamind-field.png');
