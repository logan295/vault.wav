// Supply the original transparent 2172 x 724 Ketamind.png, not the old stage decal.
// Preserve the silhouette and remove the tiny halftone holes in the ink.
import sharp from 'sharp';
import {copyFile} from 'node:fs/promises';
if(!process.argv[2])throw Error('Usage: node scripts/ketamind-distance.mjs /path/to/Ketamind.png');
const w=4096,h=2304,count=w*h;
const mask=await sharp(process.argv[2]).flatten({background:'#000'}).extractChannel('red').median(5)
 .resize(3472,1158,{fit:'fill'}).extend({left:301,right:323,top:570,bottom:576,background:{r:0,g:0,b:0,alpha:0}})
 .raw().toBuffer();
if(mask.length!==count)throw Error('Expected a single-channel ink mask');
const inside=Uint8Array.from(mask,x=>Number(x>=128));
const d=new Float32Array(count).fill(10000);
for(let i=w;i<count-w;i++)if(inside[i]!==inside[i-1]||inside[i]!==inside[i+1]||inside[i]!==inside[i-w]||inside[i]!==inside[i+w])d[i]=Math.max(.03,Math.abs(mask[i]/255-.5));
for(const sign of [1,-1]){
 for(let k=w+1;k<count-w-1;k++){
  const i=sign>0?k:count-1-k;
  if(i%w===0||i%w===w-1)continue;
  d[i]=Math.min(d[i],d[i-sign]+1,d[i-sign*w]+1,d[i-sign*w-1]+Math.SQRT2,d[i-sign*w+1]+Math.SQRT2);
 }
}
// Keep subpixel edge precision, compress distant glow samples.
const values=Buffer.alloc(count);
for(let i=0;i<count;i++){
 const v=d[i]/4;
 const code=v<8?v*8:64+(v-8)*.875;
 values[i]=128+(inside[i]?1:-1)*Math.min(127,Math.round(code));
}
const out='public/vfx/ketamind-field.png';
await sharp(values,{raw:{width:w,height:h,channels:1}}).toColourspace('b-w').png().toFile(out);
await copyFile(out,'desktop/stage/ketamind-field.png');
