import {ModernVenueDressing} from "./modern-venue-dressing";
import {FossilFestival} from './fossil-festival';
import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {ArenaMovingHead,type ArenaFrame,type CeilingPattern} from './circular-arena';
import {createCanopyGeometry,createPortalGeometry,type Point3} from '@/lib/vfx/festival-geometry';

export type FestivalDesign='mainstage'|'hangar'|'panorama'|'fossil';
export const FESTIVAL_BOUNDS={width:34,height:23};
export const FESTIVAL_LASERS:Point3[]=[
 ...[-12,-8,-4,0,4,8,12].map(x=>[x,17,-3.4] as Point3),
 ...[-1,1].flatMap(s=>[6,9,12,15].map(y=>[s*19,y,-5] as Point3)),
 ...[-12,-8,-4,0,4,8,12].map(x=>[x,1.65,-3.6] as Point3),
 ...[-1,1].flatMap(s=>[7,11,15].map(y=>[s*28.5,y,-7] as Point3))
];
export function FestivalCanopyGeometry(){const geometry=useMemo(createCanopyGeometry,[]);useEffect(()=>()=>geometry.dispose(),[geometry]);return <primitive object={geometry} attach="geometry"/>;}
export function FestivalPortalGeometry(){const geometry=useMemo(createPortalGeometry,[]);useEffect(()=>()=>geometry.dispose(),[geometry]);return <primitive object={geometry} attach="geometry"/>;}
export function festivalScreens(design:FestivalDesign){
 const rear=(design==='mainstage'||design==='fossil')?{shape:'canopy' as const,position:[0,0,0] as Point3,scale:(design==='fossil'?[1.85,.94,1]:[1,1,1]) as Point3,patternOffset:0}:{position:[0,8.4,-13] as Point3,scale:[5.8,4.9,1] as Point3,patternOffset:0};
 const sides=[-1,1].map(s=>({position:[s*25,8.4,-8.2] as Point3,rotation:[0,-s*.13,0] as Point3,scale:[1.45,4.6,1] as Point3,patternOffset:0}));
 const wings=design==='panorama'?[-1,1].map(s=>({position:[s*15.6,8.3,-10] as Point3,rotation:[0,-s*.3,0] as Point3,scale:[.85,4.6,1] as Point3,patternOffset:0})):[];
 const portals=design==='mainstage'?[{shape:'portal' as const,position:[0,0,-1.5] as Point3,scale:[1,1,1] as Point3,patternOffset:0},{shape:'portal' as const,position:[0,1.2,-5] as Point3,scale:[.86,.87,1] as Point3,patternOffset:0}]:[];
 return [rear,...portals,...sides,...wings,{position:[0,1.2,-3.75] as Point3,scale:[5.6,.56,1] as Point3,patternOffset:0}];
}
function SpeakerArray({side}:{side:number}){
 return <group position={[side*15.6,0,-2.8]}>
 {[0,1].map(i=><mesh key={i} position={[(i-.5)*.65,16.2,0]}><cylinderGeometry args={[.015,.015,3.2,5]}/><meshStandardMaterial color="#596167" metalness={.8}/></mesh>)}
 {Array.from({length:12},(_,i)=><group key={i} position={[0,14.4-i*.52,i*i*.009]} rotation={[i*.014,0,0]}><mesh castShadow><boxGeometry args={[1.3,.48,.9]}/><meshStandardMaterial color="#101419" roughness={.78}/></mesh><mesh position={[0,0,.456]}><planeGeometry args={[1.13,.36,12,4]}/><meshStandardMaterial color="#2a3238" wireframe roughness={.7}/></mesh><mesh position={[.6,0,.35]}><boxGeometry args={[.05,.34,.08]}/><meshStandardMaterial color="#505c61" metalness={.65}/></mesh></group>)}
 </group>;
}
function Crowd({frame}:{frame:ArenaFrame}){
 const shader=useRef<{uniforms:Record<string,{value:unknown}>}|null>(null);
 const geometry=useMemo(()=>new THREE.SphereGeometry(1,7,5),[]),material=useMemo(()=>{const m=new THREE.MeshStandardMaterial({color:'#263039',roughness:.95});m.onBeforeCompile=s=>{s.uniforms.uCrowdTime={value:0};s.vertexShader='uniform float uCrowdTime;\n'+s.vertexShader;s.vertexShader=s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\ntransformed.x+=sin(uCrowdTime*.55+instanceMatrix[3].x*2.+instanceMatrix[3].z)*.025*(position.y+1.);\n#endif');shader.current=s;};return m;},[]);
 const mesh=useMemo(()=>{const m=new THREE.InstancedMesh(geometry,material,1800),o=new THREE.Object3D();for(let i=0;i<900;i++){const row=Math.floor(i/45),col=i%45,x=(col-22)*.84+Math.sin(i*13.7)*.14,z=5+row*.98,h=1.5+Math.sin(i*3.4)*.14;o.position.set(x,h-.12,z);o.scale.set(.15,.2,.15);o.updateMatrix();m.setMatrixAt(i*2,o.matrix);o.position.y=h-.65;o.scale.set(.24,.43,.18);o.updateMatrix();m.setMatrixAt(i*2+1,o.matrix);const color=new THREE.Color().setHSL((i*.618)%1,.12,.055+(i%5)*.012);m.setColorAt(i*2,color);m.setColorAt(i*2+1,color);}m.computeBoundingSphere();return m;},[geometry,material]);
 useFrame(()=>{if(shader.current)shader.current.uniforms.uCrowdTime.value=frame.current.time;});
 useEffect(()=>()=>{mesh.dispose();geometry.dispose();material.dispose();},[mesh,geometry,material]);return <primitive object={mesh}/>;
}
function Deck(){return <group>
 <mesh receiveShadow position={[0,.6,-8.2]}><boxGeometry args={[35,1.2,11]}/><meshStandardMaterial color="#172129" roughness={.82} metalness={.2}/></mesh>
 {[-17.5,17.5].map(x=><mesh key={x} position={[x,1.23,-8.2]}><boxGeometry args={[.12,.09,11]}/><meshStandardMaterial color="#65757e" metalness={.8} roughness={.4}/></mesh>)}
 {Array.from({length:12},(_,i)=><mesh key={i} position={[(i-5.5)*2.8,1.207,-8]}><boxGeometry args={[.012,.015,10]}/><meshStandardMaterial color="#3a454c" metalness={.5} roughness={.55}/></mesh>)}
 {[-1,1].flatMap(s=>[0,1,2,3].map(i=><mesh key={`${s}:${i}`} position={[s*(10+i*1.8),1.7,-3.2]}><boxGeometry args={[1.65,1,1.3]}/><meshStandardMaterial color="#0d141b" roughness={.87}/></mesh>))}
 <mesh position={[0,1.7,-6.6]}><boxGeometry args={[5.1,1,1.6]}/><meshStandardMaterial color="#1d2933" metalness={.7} roughness={.33}/></mesh>
 {[-1.5,0,1.5].map(x=><group key={x} position={[x,2.26,-6.6]}><mesh><boxGeometry args={[1.25,.14,.7]}/><meshStandardMaterial color="#11191e" metalness={.6} roughness={.45}/></mesh><mesh position={[0,.09,.08]} rotation={[-Math.PI/2,0,0]}><cylinderGeometry args={[.21,.21,.025,24]}/><meshStandardMaterial color="#72838d" metalness={.8} roughness={.24}/></mesh><mesh position={[0,.12,-.17]} rotation={[-.35,0,0]}><boxGeometry args={[.4,.2,.025]}/><meshBasicMaterial color="#71c5cb" toneMapped={false}/></mesh></group>)}
 {[-1,1].map(s=><group key={s} position={[s*17.7,0,-5]}>{[0,1,2,3].map(i=><mesh key={i} position={[s*i*.5,.2+i*.25,i*.45]}><boxGeometry args={[1,.25,.6]}/><meshStandardMaterial color="#38434b" metalness={.6} roughness={.6}/></mesh>)}</group>)}
 </group>;}
function PortalPulse({frame,power,color}:{frame:ArenaFrame;power:number;color:string}){
 const materials=useRef<(THREE.MeshBasicMaterial|null)[]>([]);
 useFrame(()=>{for(const material of materials.current)if(material)material.opacity=power*(.18+frame.current.hit*.5+(frame.current.dropBeat!==null?.25:0));});
 return <group position={[0,17.1,-3.5]}>{[-1,1].map(s=><mesh key={s} position={[s*7.2,.8,0]} rotation={[0,0,-s*.12]}><boxGeometry args={[14.5,.06,.08]}/><meshBasicMaterial ref={node=>{materials.current[s===1?1:0]=node;}} color={color} transparent opacity={power*.4} toneMapped={false}/></mesh>)}</group>;
}
export function FestivalMainstage({design,frame,power,colors,pattern,speed,movement,haze,playing,ambient=.12,fossilLift=0,fossilDimmer=.45}:{fossilLift?:number;fossilDimmer?:number;ambient?:number;design:FestivalDesign;frame:ArenaFrame;power:number;colors:string[];pattern:CeilingPattern;speed:number;movement:number;haze:number;playing:boolean}){

 return <group>
 <mesh receiveShadow position={[0,-.15,4]}><boxGeometry args={[100,.25,110]}/><meshStandardMaterial color="#10181c" roughness={.94}/></mesh>
 <ModernVenueDressing kind={design}/>{design==='fossil'&&<FossilFestival ambient={ambient} power={power} fossilLift={fossilLift} fossilDimmer={fossilDimmer}/>} {[-1,1].map(side=><pointLight key={`wing-light-${side}`} position={[side*18,8,-3]} color="#a0cedd" intensity={ambient*36} distance={18} decay={1}/>)}<Deck/><SpeakerArray side={-1}/><SpeakerArray side={1}/>
 <PortalPulse frame={frame} power={power} color={colors[0]}/>
 <directionalLight position={[0,18,12]} intensity={power*.55} color="#bfd3df"/><hemisphereLight intensity={power*.32} color="#c5e6eb" groundColor="#080b11"/>
 {[-1,1].map(side=><group key={side}>{[4,7,10,13].map((y,row)=><group key={y}>{[0,1,2,3].map(slot=><ArenaMovingHead key={slot} position={[side*(15.3+slot*1.55),y,-6.5]} side={side} row={row} slot={slot} referenceRig beamRadius={.2} beamLength={32} color={colors[(row+slot)%colors.length]} power={power} haze={haze} movement={movement} speed={speed} pattern={pattern} playing={playing} frame={frame}/>)}</group>)}</group>)}
 {[-12,-8,-4,0,4,8,12].map((x,slot)=><ArenaMovingHead key={x} position={[x,17.5,-3]} side={x<0?-1:1} row={0} slot={slot} referenceRig beamRadius={.27} beamLength={36} color={colors[slot%colors.length]} power={power} haze={haze} movement={movement} speed={speed} pattern={pattern} playing={playing} frame={frame}/>)}
 {[-1,1].map(s=><group key={s} position={[s*25,0,-8.7]}>{[-1,1].map(q=><mesh key={q} position={[q*3.75,8,0]}><boxGeometry args={[.18,13.4,.4]}/><meshStandardMaterial color="#5c707b" metalness={.32} roughness={.55}/></mesh>)}</group>)}
 {design==='hangar'&&[-22,22].map(x=><mesh key={x} position={[x,8,6]}><boxGeometry args={[.35,16,44]}/><meshStandardMaterial color="#253039" roughness={.9}/></mesh>)}
 <Crowd frame={frame}/>
 </group>;
}
