import assert from "node:assert/strict";
import {statSync} from "node:fs";
import {INFINITE_AUTO,INFINITE_COUNT,MIRAGE_AUTO,MIRAGE_BEATS,MIRAGE,infiniteAt,mirageIndex,isMirage,mirageOpacity,houseGain} from "../src/lib/vfx/mirage.ts";
import {LOGO_BEATS,LOGO_LOOKS,logoPrint} from "../src/lib/vfx/ketamind-logos.ts";
import {isRocks} from "../src/lib/vfx/red-rocks.ts";
assert.equal(LOGO_BEATS,MIRAGE_BEATS);
assert.equal(INFINITE_COUNT,MIRAGE.length+LOGO_LOOKS.length);
assert.equal(new Set(MIRAGE.map(s=>s.title)).size,8);
for(let i=INFINITE_AUTO;i<=MIRAGE_AUTO+MIRAGE.length;i++){
  assert.equal(logoPrint(i),undefined);
  assert(!isRocks(i));
  assert(statSync("public/vfx/showcase/motif-"+i+".jpg").size>5000);
}
const logos=[],scenes=[];
for(let i=0;i<INFINITE_COUNT;i++){
 const beat=i*MIRAGE_BEATS;
 const slot=infiniteAt(beat);
 assert.deepEqual(infiniteAt(beat+MIRAGE_BEATS-.001),slot);
 assert.deepEqual(infiniteAt(beat+INFINITE_COUNT*MIRAGE_BEATS*50),slot);
 assert.deepEqual(infiniteAt(0,i),slot);
 if(slot.logo>=0)logos.push(slot.logo);else scenes.push(slot.mirage);
}
assert.deepEqual(logos.slice().sort((a,b)=>a-b),LOGO_LOOKS.map((_,i)=>i));
assert.deepEqual(scenes,MIRAGE.map((_,i)=>i));
for(let i=0;i<8;i++){
 const id=MIRAGE_AUTO+1+i;
 assert(isMirage(id));
 assert.equal(mirageIndex(id,14444),i);
 assert.equal(mirageIndex(MIRAGE_AUTO,i*MIRAGE_BEATS),i);
}
assert(!isMirage(INFINITE_AUTO)&&!isMirage(89)&&!isMirage(80.5));
assert.equal(mirageIndex(MIRAGE_AUTO,1024),0);
assert(houseGain(null,0,true)<houseGain(null,0,false));
assert(houseGain(null,1,false)<houseGain(null,0,false));
assert(houseGain(0,0,false)>houseGain(5,0,false));
console.log("PASS: 8 held scenes, 32 chapter handoffs, 50 cycles, dimmer dynamics, ID and poster checks.");
for(let n=1;n<=INFINITE_COUNT;n++){
 const start=n*MIRAGE_BEATS;
 const incoming=n%4===0?1:0;
 const outgoing=n%4===1?1:0;
 assert.equal(mirageOpacity(start,null,n),outgoing);
 assert.equal(mirageOpacity(start+1,null,n),(incoming+outgoing)/2);
 assert.equal(mirageOpacity(start+2,null,n),incoming);
 assert.equal(mirageOpacity(start+.08,.08,n),incoming);
}
