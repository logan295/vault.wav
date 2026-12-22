import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createRequire} from 'node:module';
import ts from 'typescript';
const require=createRequire(import.meta.url),THREE=require('three');
let frames=[];
const hooks={useMemo:fn=>fn(),useRef:current=>({current})};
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
