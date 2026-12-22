import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
import ts from 'typescript';
const require=createRequire(import.meta.url),THREE=require('three');
let frames=[];
const hooks={useEffect:()=>{},useMemo:fn=>fn(),useRef:current=>({current})};
const jsx=(type,props)=>{if(type==='instancedMesh'&&props.ref)props.ref.current=new THREE.InstancedMesh(new THREE.CylinderGeometry(1,1,1,5),new THREE.MeshBasicMaterial(),props.args[2]);return {type,props};};
const modules=new Map();
function load(file){file=resolve(file);if(modules.has(file))return modules.get(file).exports;const m={exports:{}};modules.set(file,m);const code=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;new Function('require','module','exports',code)(name=>name==='react'?hooks:name==='react/jsx-runtime'?{jsx,jsxs:jsx}:name==='@react-three/fiber'?{useFrame:fn=>frames.push(fn)}:name.startsWith('@/')?load(`src/${name.slice(2)}.ts`):name.startsWith('.')?load(resolve(dirname(file),name+'.ts')):require(name),m,m.exports);return m.exports;}
const {ArenaLasers}=load('src/components/circular-arena.tsx');
const {eyeDropTarget}=load('src/lib/local-audio/drop-choreography.ts');
const {projectorTarget}=load('src/lib/local-audio/scanner-motion.ts');
const fixtures=[[-6,6,-5],[-5,6,-5],[5,6,-5],[6,6,-5],[-8,9,-5],[8,9,-5],[-4,1,-5],[4,1,-5]];
function rig(){frames=[];const frame={current:{time:10,beat:20,bpm:120,dropBeat:2,hit:.5,attack:0,attackIndex:0,laserLevel:1,laserManual:false,scannerPhase:1,scannerSway:0,realisticLasers:true,cue:{top:1,bottom:1,center:1,lasers:'all',gate:'mirror',rate:1,phase:0}}};const tree=ArenaLasers({frame,playing:true,flash:false,pattern:null,banks:{top:null,bottom:null},cues:[],intensity:1,spread:.7,density:1,motion:1,speed:.35,colors:['#00e5ff'],width:1,fixtures,rays:5,eyeCount:4,bounds:{width:100,height:100}});const mesh=tree.props.children[1].props.ref.current;const camera=new THREE.PerspectiveCamera();camera.position.set(100,100,100);return {frame,mesh,tick:()=>frames.forEach(fn=>fn({camera,size:{width:1280,height:720}},1/60))};}
function endpoint(mesh,index){const matrix=new THREE.Matrix4();mesh.getMatrixAt(index,matrix);const pos=new THREE.Vector3(),scale=new THREE.Vector3(),q=new THREE.Quaternion();matrix.decompose(pos,q,scale);return {scale,end:pos.add(new THREE.Vector3(0,1,0).applyQuaternion(q).multiplyScalar(scale.y/2)).toArray()};}
const a=rig();a.tick();
const expected=projectorTarget(-6,6,-5,...eyeDropTarget(2,-1,0,-1,Math.PI));
const actual=endpoint(a.mesh,0).end;assert(actual.every((v,i)=>Math.abs(v-expected[i])<1e-4),'dedicated eye choreography must survive the entire rendering pipeline');
for(const fixture of [4,5])assert(endpoint(a.mesh,fixture*5).scale.y>1,'roof projectors must not disappear because of unrelated rig-family gating');
const b=rig();b.frame.current.dropBeat=null;b.frame.current.laserLevel=0;b.tick();b.frame.current.time+=.01;b.frame.current.dropBeat=2;b.frame.current.laserLevel=1;b.tick();assert(endpoint(b.mesh,0).end.every((v,i)=>Math.abs(v-expected[i])<1e-4),'drop onset must take its exact pose immediately, without smoothing through the preceding hidden pose');
for(let i=0;i<a.mesh.count;i++){const matrix=new THREE.Matrix4();a.mesh.getMatrixAt(i,matrix);assert(matrix.elements.every(Number.isFinite));}
console.log('PASS: actual instanced laser renderer preserves eye choreography, complete roof banks, immediate drop poses and finite matrices.');

// Concert has two banks of 6 mirrored pairs. Exercise the actual matrices,
// instance colours and projector weights, including shape changes and seeks.
const {rocksPairGain,rocksLevel}=load("src/lib/vfx/red-rocks.ts");
const mounts=[10.55,.72].flatMap(y=>[-1,1].flatMap(s=>[3.9,5.95,8,10.1,12.2,14.2].map(x=>[x*s,y,y<1?1.6:-2.15])));
function concert(width,scanMode="auto"){
 frames=[];
 const frame={current:{...a.frame.current,scannerSway:.7,direction:{print:22,laser:1},ketamindLook:28}};
 const tree=ArenaLasers({frame,playing:true,flash:false,pattern:null,banks:{top:null,bottom:null},cues:[],intensity:.42,spread:.68,density:1,motion:1,speed:.35,colors:['#fff','#aaa','#eee'],width,scanMode,fixtures:mounts,rays:7,concertRig:true,bounds:{width:20,height:15}});
 const mesh=tree.props.children[1].props.ref.current;
 const camera=new THREE.PerspectiveCamera(45,16/9);camera.position.set(0,4.6,20);
 mesh.userData.sheet=tree.props.children[2].props.geometry;
 const tick=frames[0];
 return (age,pattern,level,print=22)=>{
  Object.assign(frame.current,{time:age/2+30,beat:age+60,dropBeat:age,direction:{print,laser:pattern},laserLevel:level});
  tick({camera,size:{width:1280,height:720}},1/60);
  return mesh;
 };
}
const small=concert(.59),wide=concert(1.18);
for(let i=0;i<64;i++){
 const age=i/4,pattern=Math.floor(age/2),level=rocksLevel(age,'Drop',0,.8,.6);
 assert(level>0&&level<=1.55);
 const narrow=small(age,pattern,level),thick=wide(age,pattern,level);
 for(const start of [0,12])for(let lane=0;lane<6;lane++)for(let r=0;r<7;r+=2){
  const j=(start+lane)*7+r;
  const left=endpoint(narrow,j),right=endpoint(narrow,j+42);
  assert(left.scale.y>0&&right.scale.y>0);
  assert(Math.abs(left.end[0]+right.end[0])<1e-4&&Math.abs(left.end[1]-right.end[1])<1e-4);
  assert(Math.abs(2*left.scale.x-endpoint(thick,j).scale.x)<1e-5);
  const tint=new THREE.Color(),other=new THREE.Color();
  narrow.getColorAt(j,tint);narrow.getColorAt(j+42,other);
  assert(tint.equals(other));
 }
}
assert.equal(rocksLevel(null,"Quiet",0,.1,.6),0);
assert(rocksLevel(null,"Build",.99,.2,.6)>rocksLevel(null,"Build",.1,.2,.6));
assert(rocksPairGain(2,true,4,0,0)===1);
const dark=small(0,1,0);
for(let i=0;i<dark.count;i++)assert.equal(new THREE.Matrix4().fromArray(dark.instanceMatrix.array,i*16).elements[0],0);
console.log("PASS: Red Rocks mirrored rays, colour, release, width ratio and dark output.");
const sheetRig=concert(.59,"fans");
const sheet=sheetRig(1,2,1).userData.sheet;
const vertices=sheet.drawRange.count;
assert(vertices>0 && vertices%3===0);
for(const attr of Object.values(sheet.attributes)){
 assert(attr.array.slice(0,vertices*attr.itemSize).every(Number.isFinite));
}
for(let k=0;k<vertices;k+=3){
 const origin=new THREE.Vector3().fromBufferAttribute(sheet.attributes.position,k);
 assert(mounts.some(m=>origin.distanceTo(new THREE.Vector3(...m))<1e-4));
 const edge1=new THREE.Vector3().fromBufferAttribute(sheet.attributes.position,k+1).sub(origin);
 const edge2=new THREE.Vector3().fromBufferAttribute(sheet.attributes.position,k+2).sub(origin);
 assert(edge1.cross(edge2).lengthSq()>1e-6);
}
assert.equal(sheetRig(2,1,0).userData.sheet.drawRange.count,0);
assert.equal(concert(.59,"rays")(5,1,1).userData.sheet.drawRange.count,0);
assert(small(5,2,1).userData.sheet.drawRange.count>0);
console.log('PASS: finite fan geometry, projector origins, release, automatic and rays-only modes.');

// Exercise the moving banks across a logo, a Neon Wilds chapter and a rock wall.
const rotating=concert(.59);
for(let i=0;i<1024;i++){
 const age=i/16,print=[-10,-30,22][Math.floor(age/8)%3];
 const mesh=rotating(age,Math.floor(age/4)%8,1,print);
 let peak=0;
 for(let j=0;j<mesh.count;j+=7){
  const tint=new THREE.Color();
  mesh.getColorAt(j,tint);
  peak=Math.max(peak,tint.r,tint.g,tint.b);
  const left=endpoint(mesh,j);
  assert(left.end.every(Number.isFinite));
  if(j%84<42){
   const right=endpoint(mesh,j+42);
   assert(Math.abs(left.end[0]+right.end[0])<1e-4 && Math.abs(left.end[1]-right.end[1])<1e-4);
  }
 }
 assert(peak>.08,'no missing bank at '+age);
}
console.log("PASS: 1,024 concert frames across logo, Neon Wilds and rock chapters.");
