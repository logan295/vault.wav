import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {createFossilArch,createFossilSkull,fossilTexture} from '@/lib/vfx/fossil-geometry';
export function FossilFestival({ambient,power,fossilLift=0,fossilDimmer=.45}:{ambient:number;power:number;fossilLift?:number;fossilDimmer?:number}){
 const scenery=useRef<THREE.Group>(null);
 const lift=Number.isFinite(fossilLift)?THREE.MathUtils.clamp(fossilLift,-3,2):0;
 const dimmer=Number.isFinite(fossilDimmer)?THREE.MathUtils.clamp(fossilDimmer,0,1):.45;
 const assets=useMemo(()=>{const texture=fossilTexture();return {arch:createFossilArch(),skull:createFossilSkull(),texture,material:new THREE.MeshStandardMaterial({map:texture,bumpMap:texture,bumpScale:.12,roughness:.91,color:'#d9c1a6'})};},[]);
 // Tint only the owned sculpture material; venue, screens and rig keep their own output.
 useEffect(()=>{assets.material.color.set('#d9c1a6').multiplyScalar(dimmer);},[assets,dimmer]);
 useFrame((_,delta)=>{if(scenery.current)scenery.current.position.y=THREE.MathUtils.damp(scenery.current.position.y,lift,5,Math.min(delta,.1));});
 useEffect(()=>()=>{assets.arch.dispose();assets.skull.dispose();assets.texture.dispose();assets.material.dispose();},[assets]);
 return <group>
 <mesh position={[0,.48,-8]} receiveShadow><boxGeometry args={[64,.95,13]}/><meshStandardMaterial color="#171a1d" roughness={.9}/></mesh>
 <group ref={scenery} name="fossil-scenery">
 <mesh geometry={assets.arch} material={assets.material} castShadow receiveShadow/>
 <group position={[0,17.9,-3.25]}>
  <mesh geometry={assets.skull} material={assets.material} castShadow receiveShadow/>

  <mesh position={[0,-2.1,.75]} rotation={[0,0,Math.PI]}><torusGeometry args={[.9,.2,8,24,Math.PI]}/><primitive object={assets.material} attach="material"/></mesh>
  {[-1,1].flatMap(s=>[0,1,2,3,4].map(i=><mesh key={`${s}:${i}`} position={[s*(.35+i*.31),-.65-i*.12,1.55]} rotation={[0,0,Math.PI+s*.18]}><coneGeometry args={[.13,.72-i*.055,7]}/><primitive object={assets.material} attach="material"/></mesh>))}
  {[-1,1].map(s=><pointLight key={s} position={[s*1.15,1.55,1.6]} color="#ff320b" intensity={power*3*dimmer} distance={3} decay={2}/>)}
 </group>
 {[-1,1].flatMap(s=>[0,1,2,3,4].map(i=><pointLight key={`${s}:${i}`} position={[s*(4+i*5.4),15.5-i*2.1,-1.8]} color={i%2?'#ff6e27':'#ffc88b'} intensity={(ambient*45+power*3)*dimmer} distance={9} decay={2}/>))}
 <directionalLight position={[0,24,18]} color="#ffe4c3" intensity={(ambient*2+.22*power)*dimmer}/>
 </group>
 {[-1,1].map(s=><group key={s} position={[s*23,0,-.5]}>
  <mesh position={[0,6.1,0]}><boxGeometry args={[.4,12.2,.6]}/><meshStandardMaterial color="#262b2c" metalness={.8} roughness={.38}/></mesh>
  <mesh position={[0,10.2,0]}><boxGeometry args={[7,.4,.7]}/><meshStandardMaterial color="#36413b" metalness={.6}/></mesh>
  {[-3,-2,-1,0,1,2,3].map(x=><mesh key={x} position={[x,10.6,.1]}><boxGeometry args={[.42,.5,.5]}/><meshStandardMaterial color="#121518" roughness={.5}/></mesh>)}
 </group>)}
 </group>;
}
