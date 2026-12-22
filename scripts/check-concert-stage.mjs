import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three';
import {concertCamera} from '../src/lib/vfx/concert-camera.ts';
import rig from '../src/lib/vfx/godot-rig.json' with {type:'json'};
import {VENUE_SCORES} from '../src/lib/vfx/venue-direction.ts';
assert.equal(rig.sets.length,VENUE_SCORES.length);
assert.equal(new Set(rig.sets.map(parts=>JSON.stringify(parts))).size,13);
assert.equal(rig.heads.length,27);
for(const view of ['arena','floor','rear-balcony','balcony-left','balcony-right','overhead']){
 for(const aspect of [.5,9/16,.8,1,4/3,1.6,16/9,21/9,3,4]){
  const {position,target,fov}=concertCamera(view,aspect);
  const cam=new PerspectiveCamera(fov,aspect,.08,450);
  cam.position.set(...position);cam.lookAt(...target);cam.updateMatrixWorld();
  for(const x of [-17,17])for(const y of [.08,12.96]){
   const p=new Vector3(x,y,-5).project(cam);
   assert(Math.max(Math.abs(p.x),Math.abs(p.y))<.97 && Math.abs(p.z)<1,view+' '+aspect);
  }
 }
}
console.log('PASS: 13 distinct Godot sets and 60 full-wall camera configurations.');
