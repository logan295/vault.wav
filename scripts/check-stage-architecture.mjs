import assert from 'node:assert/strict';
const {createCanopyGeometry,createPortalGeometry,createFestivalSteel,createWingGeometry,canopyProfile}=await import('../src/lib/vfx/festival-geometry.ts');
const {clipProjectorRay}=await import('../src/lib/local-audio/projector-bounds.ts');
const led=createCanopyGeometry(),portal=createPortalGeometry(),steel=createFestivalSteel(),wing=createWingGeometry();
for(const g of [led,portal,steel,wing]){assert(g.attributes.position.count>0);for(const values of Object.values(g.attributes))assert(Array.from(values.array).every(Number.isFinite));g.computeBoundingBox();assert(g.boundingBox.min.x<g.boundingBox.max.x);}
const uv=led.attributes.uv;for(let i=2;i<uv.count;i+=2)assert(uv.getY(i)>uv.getY(i-2),'LED profile must progress continuously without repeating video strips');
assert.equal(uv.getY(0),0);assert.equal(uv.getY(uv.count-1),1);assert.equal(led.boundingBox.min.x,-14);assert.equal(led.boundingBox.max.x,14);
const profile=canopyProfile();assert.deepEqual(profile[0],[2,-13]);assert.deepEqual(profile.at(-1),[16,-4]);
for(const x of [-28.5,-19,0,19,28.5])for(const y of [1.65,7,15,17])for(const tx of [-50,-12,12,50]){
 const from=[x,y,-5],to=[tx,9,25],end=clipProjectorRay(from,to,{width:34,height:23});
 assert(end.every(Number.isFinite));assert(end[2]>=from[2]&&end[2]<=to[2]);assert(Math.abs(end[0])<=34+1e-8);
 const fraction=(end[2]-from[2])/(to[2]-from[2]);assert(Math.abs(end[0]-(x+(tx-x)*fraction))<1e-7,'clipping preserves straight projector rays');
}
assert.deepEqual(clipProjectorRay([23,9,-5],[30,9,25],{width:14.6,height:14.5}),[23,9,-5],'out-of-room fixtures cannot produce reversed beams');
console.log(`PASS: continuous curved LED UVs, finite merged architecture (${steel.attributes.position.count} vertices), sculptural wing, and forward-only festival rays.`);
for(const g of [led,portal,steel,wing])g.dispose();
