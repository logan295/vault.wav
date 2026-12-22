// Build a 4x6 distance atlas. Each mark gets its own padded field; no
// neighbouring print can leak into the animated bevel or shadow.
import sharp from 'sharp';
import {copyFile} from 'node:fs/promises';
import {marks,markSvg} from './ketamind-marks.mjs';
const w=2048,h=1152,count=w*h;
if(marks.length!==24)throw Error('Expected 24 vector masters');
const atlas=Buffer.alloc(count*marks.length);
for(let tile=0;tile<marks.length;tile++){
const mask=await sharp(Buffer.from(markSvg(tile,w))).flatten().extractChannel('red').raw().toBuffer();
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
 const v=d[i]/2;
 const code=v<8?v*8:64+(v-8)*.875;
 values[i]=128+(inside[i]?1:-1)*Math.min(127,Math.round(code));
}
for(let y=0;y<h;y++){
 const offset=(Math.floor(tile/4)*h+y)*4*w+(tile%4)*w;
 values.copy(atlas,offset,y*w,(y+1)*w);
}
}
const out='public/vfx/ketamind-field.png';
await sharp(atlas,{raw:{width:w*4,height:h*6,channels:1}}).toColourspace('b-w').png().toFile(out);
await copyFile(out,'desktop/stage/ketamind-field.png');
