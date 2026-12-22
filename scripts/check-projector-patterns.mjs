import assert from 'node:assert/strict';
import {projectorPatternTarget} from '../src/lib/local-audio/projector-patterns.ts';
const signatures=[];
for(let pattern=29;pattern<=34;pattern++){
 const points=[];for(const t of [0,1,10,100])for(const x of [-5,5])for(const fan of [-1,0,1]){const p=projectorPatternTarget(pattern,x,false,fan,t,.65,.8);assert.ok(p.every(Number.isFinite));assert.equal(p[2],24);assert.ok(Math.abs(p[0])<30&&Math.abs(p[1])<30);points.push(p);}
 signatures.push(JSON.stringify(points));
 if(pattern!==31){const a=projectorPatternTarget(pattern,5,false,-1,10,.65,.8),b=projectorPatternTarget(pattern,5,false,0,10,.65,.8),c=projectorPatternTarget(pattern,5,false,1,10,.65,.8);assert.ok(Math.abs((a[0]+c[0])/2-b[0])<1e-8);assert.ok(Math.abs((a[1]+c[1])/2-b[1])<1e-8,'fan rays share a coordinated scan plane');}
 const a=projectorPatternTarget(pattern,5,false,.4,10,.65,.8),b=projectorPatternTarget(pattern,5,false,.4,10.000001,.65,.8);assert.ok(Math.hypot(...a.map((v,i)=>v-b[i]))<.001,'scanner paths are continuous');
}
assert.equal(new Set(signatures).size,6,'families must have distinct choreography');console.log('PASS: six distinct realistic scanner families, coherent planes, continuous motion and bounded straight-ray targets.');
for (const pattern of [39, 40, 41]) {
  const sample = (fan, time = 3) => projectorPatternTarget(pattern, 6, true, fan, time, .8, .9);
  const points = Array.from({length: 17}, (_, i) => sample(i / 8 - 1));
  assert(points.every(point => point.every(Number.isFinite) && point[2] === 24));
  const [origin, next] = points;
  const area = ([x, y]) => (x-origin[0])*(next[1]-origin[1]) - (y-origin[1])*(next[0]-origin[0]);
  assert(points.some(point => Math.abs(area(point)) > .5), 'wave must extend outside a flat fan');
  const seam = Math.hypot(points[16][0]-origin[0], points[16][1]-origin[1]);
  assert(pattern === 39 ? seam > 10 : seam < 1e-6, 'only closed scans return to the first point');
  assert.notDeepEqual(sample(.4), sample(.4, 5), 'the scanner moves with the transport');
}
console.log('PASS: travelling curtain, figure eight and clover scan geometry.');
