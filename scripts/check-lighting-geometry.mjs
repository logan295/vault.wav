import assert from 'node:assert/strict';
import {lightBeamGeometry} from '../src/components/lighting-optical-beam.ts';
for(const [radius,length] of [[.2,32],[.27,36],[1.22,7.1]]){
 const g=lightBeamGeometry(radius,length);assert.equal(g.index,null);const slots=new Set(g.attributes.aRay.array);assert.equal(slots.size,8);
 for(const a of Object.values(g.attributes))assert(Array.from(a.array).every(Number.isFinite));
 assert.equal(g.attributes.position.count,g.attributes.normal.count);assert.equal(g.attributes.position.count,g.attributes.aRay.count);g.dispose();
}
console.log('PASS: merged eight-ray optics are finite, attributed and bounded across indoor/festival fixtures.');
