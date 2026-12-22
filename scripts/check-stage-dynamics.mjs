import assert from 'node:assert/strict';
import {follow,wallLevel,logoTransition} from '../src/lib/vfx/stage-dynamics.ts';
import {LOGO_BEATS,logoPrint} from '../src/lib/vfx/ketamind-logos.ts';
for (const hz of [24,30,60,120]) {
 let x=0;
 for(let i=0;i<hz;i++)x=follow(x,1,1/hz,.23,.12);
 assert(Math.abs(x-(1-Math.exp(-1/.23)))<1e-8);
}
assert.equal(wallLevel(0,false),0);
assert.equal(wallLevel(.065,true),.065);
assert(wallLevel(.75,false)>.75);
assert.equal(LOGO_BEATS,128);
for (const beat of [0,32,64,96,127.99]){
  assert.equal(logoTransition(beat,null,LOGO_BEATS),1);
  assert.equal(logoPrint(59,beat),-10);
}
for(let i=1;i<=16;i++){
 const beat=i*LOGO_BEATS;
 assert.equal(logoPrint(59,beat),-10-i%16);
 assert.equal(logoTransition(beat,null,LOGO_BEATS),0);
 assert.equal(logoTransition(beat,0,LOGO_BEATS),1);
 assert.equal(logoTransition(beat+.27,.27,LOGO_BEATS),1);
 assert.equal(logoTransition(beat+.85,null,LOGO_BEATS),1);
}
console.log('PASS: frame-rate independent decay, blackout, cut and 16 phrase changes.');

import {LOGO_LIGHTS,LOGO_LOOKS} from '../src/lib/vfx/ketamind-logos.ts';
import {createSculpture} from '../src/lib/vfx/rocks-sculpture.ts';
import {createWonkyGeometry} from '../src/lib/vfx/wonky-geometry.ts';
assert.equal(LOGO_LIGHTS.length,LOGO_LOOKS.length);
for(const set of LOGO_LIGHTS) assert(set.length===3&&set.every(c=>/^#[0-9a-f]{6}$/i.test(c)));
const rig=createSculpture(),extra=createWonkyGeometry(rig.scene);
for(const alternate of [false,true])for(let i=0;i<6;i++)for(const beat of [0,16.5,128,123456.7]){
 rig.update(i,beat*.66,.85,1,1,.8,1,beat,1,Number(alternate));
 extra.update(i,beat*.66,beat,.85,1,1,1,.8,1,rig.uniforms.key.value,rig.uniforms.fill.value,alternate);
 for(const obj of rig.scene.children.filter(o=>o.visible)){
  if(obj.isInstancedMesh){
   assert(obj.count<=obj.instanceMatrix.count);
   assert(obj.instanceMatrix.array.every(Number.isFinite));
  }
  if(obj.geometry.isInstancedBufferGeometry)assert(obj.geometry.instanceCount<=obj.geometry.attributes.arm.count);
 }
}
extra.dispose();rig.dispose();
console.log('PASS: 12 depth scenes, long-session transforms and 16 lighting palettes.');
