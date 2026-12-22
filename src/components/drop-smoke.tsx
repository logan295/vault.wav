import {useFrame} from '@react-three/fiber';
import {useMemo,useRef} from 'react';
import * as THREE from 'three';
import type {ArenaFrame} from './circular-arena';
import {smokeEnvelope,smokeParticleAt} from '@/lib/local-audio/lighting-optics';
export type SmokeMode='off'|'drops'|'manual';
const vertex=`varying vec2 vUv;varying float vDepth;void main(){vUv=uv;vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);vDepth=-p.z;gl_Position=projectionMatrix*p;}`;
const fragment=`uniform float power,clock;uniform vec3 tint;varying vec2 vUv;varying float vDepth;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
void main(){vec2 p=(vUv-.5)*2.;float edge=exp(-dot(p,p)*3.)*(1.-smoothstep(.6,1.,length(p)));float billow=.55+.3*noise(vUv*5.+vec2(clock*.13,-clock*.25))+.15*noise(vUv*12.-clock*.1);float alpha=edge*billow*power*exp(-vDepth*.012);if(alpha<.002)discard;gl_FragColor=vec4(tint,alpha);
#include <colorspace_fragment>
}`;
/** Deterministic rising smoke billboards: fixed pool, zero React updates per frame. */
export function DropSmoke({frame,mode,power,height,manualAt,large,blackout,playing}:{frame:ArenaFrame;mode:SmokeMode;power:number;height:number;manualAt:number|null;large:boolean;blackout:boolean;playing:boolean}){
 const mesh=useRef<THREE.InstancedMesh>(null),material=useRef<THREE.ShaderMaterial>(null);
 const lastBurst=useRef(-Infinity),lastTime=useRef(-Infinity);
 const neutral=useMemo(()=>new THREE.Color("#b9c7ce"),[]);
 const transform=useMemo(()=>new THREE.Object3D(),[]);
 const uniforms=useMemo(()=>({power:{value:0},clock:{value:0},tint:{value:new THREE.Color('#b6c9d3')}}),[]);
 useFrame(({camera})=>{
  if(!mesh.current||!material.current)return;
  const manualAge=manualAt===null?Infinity:(Date.now()-manualAt)/1000;
  if(frame.current.time<lastTime.current-.1)lastBurst.current=-Infinity;
  lastTime.current=frame.current.time;
  if(playing&&frame.current.dropBeat!==null)lastBurst.current=frame.current.time-frame.current.dropBeat*60/Math.max(30,frame.current.bpm);
  const autoAge=mode==='drops'?frame.current.time-lastBurst.current:Infinity;
  const age=mode==='off'?Infinity:Math.min(manualAge,autoAge);
  const level=blackout?0:smokeEnvelope(age)*power;
  Object.assign(frame.current,{smokeDensity:level});
  mesh.current.visible=level>.002;
  if(!mesh.current.visible)return;
  material.current.uniforms.power.value=level*.32;material.current.uniforms.clock.value=manualAge<autoAge?manualAge:frame.current.time;
  const color=frame.current.autoLightColors?.[0]??'#b6c9d3';material.current.uniforms.tint.value.set(color).lerp(neutral,.75);
  for(let i=0;i<256;i++){
   const jet=Math.floor(i/32),p=smokeParticleAt(age,i%32,height),x=(jet<4?jet-4:jet-3)*(large?2.8:1.7);
   transform.position.set(x+p.x,(large?1.65:.45)+p.y,(large?-5.2:-4.6)+p.z);transform.quaternion.copy(camera.quaternion);
   const size=p.size*Math.sqrt(p.opacity);transform.scale.set(size,size*1.5,1);transform.updateMatrix();mesh.current.setMatrixAt(i,transform.matrix);
  }
  mesh.current.instanceMatrix.needsUpdate=true;
 });
 return <group><instancedMesh ref={mesh} args={[undefined,undefined,256]} frustumCulled={false} renderOrder={1}><planeGeometry args={[1,1]}/><shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} transparent depthWrite={false} toneMapped={false} side={THREE.DoubleSide}/></instancedMesh>{[-4,-3,-2,-1,1,2,3,4].map((x,i)=><mesh key={i} position={[x*(large?2.8:1.7),large?1.38:.18,large?-5.2:-4.6]}><cylinderGeometry args={[.09,.13,.28,12]}/><meshStandardMaterial color="#12181c" roughness={.35} metalness={.85}/></mesh>)}</group>;
}
