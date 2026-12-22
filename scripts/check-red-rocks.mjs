import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {venueScore} from '../src/lib/vfx/venue-direction.ts';
import {ROCKS_AUTO, ROCKS_LOOKS, ROCKS_PRINT, isRocks, rocksAt, rocksFan, rocksOffset} from '../src/lib/vfx/red-rocks.ts';

const cues=venueScore('test',2,8);
const auto=(n,beat,age,hasDrops=true)=>rocksAt(ROCKS_AUTO,cues[n],beat,age,hasDrops,0,.8,.6);
assert.equal(ROCKS_PRINT,22);
assert.equal(ROCKS_LOOKS.length,6);
for(const other of [-2,-1,0,9,10,29,39,47,Infinity,NaN])assert(!isRocks(other));
assert.equal(new Set(Array.from('abcdef',rocksOffset)).size,6);
for(let n=0;n<6;n++){
 const cue=auto(n,n*80,0);
 assert.equal(cue.direction.print,22+n);
 assert.equal(auto(0,n*64,null,false).direction.print,22+n);
 assert.equal(auto(0,n*64,null).direction.print,22);
 const steps=[];
 for(const age of [0,4,8,12]){
  const look=rocksAt(41+n,cues[3],200,age,true,0,.3,.6,4);
  assert.equal(look.direction.print,22+n);
  assert(look.direction.light>=0&&look.direction.light<8);
  steps.push(look.direction.laser);
  for(const side of [-1,1])for(const floor of [true,false])for(const u of [-1,0,1]){
   const ray=rocksFan(look.direction.laser,side*10,floor,u,4,age,.68,1);
   assert(ray.every(Number.isFinite));
  }
 }
 assert(new Set(steps).size>=3);
 assert.deepEqual(auto(n,n*80,0),cue);
}
assert.equal(auto(6,500,0).direction.print,22);
const shared=readFileSync("src/lib/vfx/stage-art.ts","utf8").split('`')[1];
assert(readFileSync("desktop/stage/portal.gdshader","utf8").includes(shared));
console.log("PASS: Red Rocks auto, six held looks, 24 bars, seek, no-drop fallback, shader parity");

const {createSculpture}=await import('../src/lib/vfx/rocks-sculpture.ts');
const rig=createSculpture();
function projection(id,time){
 rig.update(id,time,.6,.75,.3,.2);
 const signature=[];
 for(const batch of rig.scene.children){
  assert(batch.count<=batch.instanceMatrix.count);
  if(!batch.visible)continue;
  const data=batch.instanceMatrix.array.slice(0,batch.count*16);
  assert(data.every(Number.isFinite));
  assert(batch.instanceColor.array.slice(0,batch.count*3).every(Number.isFinite));
  signature.push(batch.count,data[12],data[13],data[14]);
 }
 assert(signature.length>=12);
 return signature;
}
const signatures=new Set();
for(let id=0;id<6;id++){
 const pose=projection(id,1.25);
 signatures.add(JSON.stringify(pose));
 assert.notDeepEqual(projection(id,3.5),pose);
 assert.deepEqual(projection(id,1.25),pose);
}
assert.equal(signatures.size,6);
rig.dispose();
console.log('PASS: six animated 3D scenes, finite transforms, instancing limits and deterministic seeks.');

import {Scene,Color} from 'three';
import {createWonkyGeometry} from '../src/lib/vfx/wonky-geometry.ts';
const space=new Scene(),extra=createWonkyGeometry(space);
for(let n=0;n<6;n++){
 for(const amount of [1,.5,0]){
  extra.update(n,1.25,4,.4,.7,.6,.3,.9,amount,new Color('blue'),new Color('red'));
  assert.equal(space.children.some(obj=>obj.visible),amount>0);
  for(const obj of space.children.filter(x=>x.isInstancedMesh)){
   assert(obj.count<=obj.instanceMatrix.count);
   assert(obj.instanceMatrix.array.every(Number.isFinite));
  }
 }
}
extra.dispose();
assert.equal(space.children.length,0);
console.log('PASS: Wonk visibility, instance transforms and disposal across all six scenes.');
