import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
const {createVenueArchitecture,VENUE_ARCHITECTURE_KINDS}=await import('../src/lib/vfx/venue-architecture.ts');
const stats=[];
for(const kind of VENUE_ARCHITECTURE_KINDS){
 const result=createVenueArchitecture(kind),geometries=Object.values(result);
 assert(geometries.length<=6,'dressing is batched by finish, not hundreds of mesh draw calls');
 if(kind==='circular'){assert.equal(geometries.length,0,'preserve the strongest existing circular venue');continue;}
 assert(geometries.length>=3,kind+' has production/material detail');
 let triangles=0;
 for(const geometry of geometries){
  assert(geometry.attributes.position.count>0);for(const attribute of Object.values(geometry.attributes))assert(Array.from(attribute.array).every(Number.isFinite),kind+' finite attributes');
  geometry.computeBoundingBox();const b=geometry.boundingBox;assert(b.min.x<b.max.x&&b.min.y<b.max.y&&b.min.z<b.max.z);
  assert(b.min.y>=-.1&&b.max.y<=24,kind+' plausible vertical bounds');assert(b.min.x>=-36&&b.max.x<=36,kind+' plausible lateral bounds');
  triangles+=(geometry.index?.count??geometry.attributes.position.count)/3;geometry.dispose();
 }
 assert(triangles<100000,kind+' static architectural triangle budget');
 stats.push({kind,batches:geometries.length,triangles});
}
// Source integration must only append dressing, preserving original venue content and show anchors.
for(const [file,expected] of [["festival-mainstage.tsx", "8233b641c2e5b97f9dda4a66f8a3c2b82d3dfb244fb73d235a09b4208ffcd744"], ["finger-club-venue.tsx", "20a35f797cb9c626961e41bfe8d528e8ba47563e0aaf641cfeaf474f2d0569f5"], ["shrine-venue.tsx", "145b968b7de7eb71247aeea7e267aee13804cd48690e80c7ac10113da66e2e30"]]) {
 const after=readFileSync("src/components/"+file,"utf8");
 const clean=after.replace('import {ModernVenueDressing} from "./modern-venue-dressing";\n','').replace('<ModernVenueDressing kind={design}/>','').replace('  <ModernVenueDressing kind="fingerclub"/>\n','').replace('    <ModernVenueDressing kind="shrine"/>\n','');
 assert.equal(createHash('sha256').update(clean).digest('hex'),expected,file+' preserves all prior character, screen, fixture and animation code');
}
console.log('PASS: finite physical geometry for all twelve upgraded environments, ≤6 material batches each, triangle budget, protected screens/fixtures/characters unchanged.',stats);
