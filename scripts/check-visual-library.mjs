import assert from "node:assert/strict";
import {LOGO_BEATS,logoId,LOGO_LOOKS,logoPrint} from "../src/lib/vfx/ketamind-logos.ts";
import {readFileSync,statSync} from "node:fs";
import {ROCKS_ALT,ROCKS_AUTO,ROCKS_LOOKS,ROCKS_SCULPTURES,ROCKS_PRINT,isRocks,rocksAt} from "../src/lib/vfx/red-rocks.ts";
import {TRIPPY_LOOPS,CONCERT_LOOKS} from "../src/lib/vfx/trippy-show.ts";
import {STUDIO_LOOKS} from "../src/lib/vfx/studio-shader.ts";
import {venueScore} from "../src/lib/vfx/venue-direction.ts";

const asset=name=>assert(statSync("public/vfx/showcase/"+name).size>1000,name);
assert.equal(new Set(LOGO_LOOKS).size,24);
assert.equal(LOGO_LOOKS.length,24);
assert.deepEqual(readFileSync("public/vfx/ketamind-field.png"),readFileSync("desktop/stage/ketamind-field.png"));
for(let i=0;i<LOGO_LOOKS.length;i++){
  asset("motif-"+logoId(i)+".jpg");
  assert.equal(logoPrint(logoId(i)),-10-i);
}
for(let i=0;i<=24;i++){
  assert.equal(logoPrint(59,i*LOGO_BEATS),-10-i%24);
  assert.equal(logoPrint(59,(i+1)*LOGO_BEATS-.01),-10-i%24);
}
for(let i=76;i<=88;i++)assert.equal(logoPrint(i),undefined);
asset("motif-89.jpg");
for(let i=0;i<=16;i++){
 assert.equal(logoPrint(89,i*128),-26-i%8);
 assert.equal(logoPrint(90+i%8),-26-i%8);
}
assert.equal(logoPrint(98),undefined);
const cues=venueScore("visual-picker",2,8);
assert.equal(ROCKS_LOOKS.length,ROCKS_SCULPTURES.length);
assert(!isRocks(ROCKS_ALT-1)&&!isRocks(ROCKS_ALT+ROCKS_SCULPTURES.length));
for(let i=0;i<ROCKS_LOOKS.length;i++){
  asset("loop-"+i+".mp4");
  asset("loop-"+i+".jpg");
  for(const id of [ROCKS_AUTO+1+i,ROCKS_ALT+i]){
    assert(isRocks(id));
    asset("motif-"+id+".jpg");
    for(const cue of cues){
      const pose=rocksAt(id,cue,88,4,true,.3,.2,.7,6);
      assert.equal(pose.direction.print,ROCKS_PRINT+i,"held scene must survive the next drop");
      assert.equal(pose.direction.auto,false);
    }
  }
}
for(let i=0;i<STUDIO_LOOKS.length;i++)asset("studio-"+i+".jpg");
for(let i=-1;i<TRIPPY_LOOPS.length+CONCERT_LOOKS.length;i++)asset("motif-"+i+".jpg");
asset("motif-"+ROCKS_AUTO+".jpg");
console.log("PASS: 12 held sculptures, 6 loop videos and the full live visual poster set.");
