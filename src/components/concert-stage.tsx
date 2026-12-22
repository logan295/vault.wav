import {ConcertHouse} from "./concert-house";
import {useLayoutEffect,useMemo,useRef} from 'react';
import {useFrame,useThree} from '@react-three/fiber';
import {PerspectiveCamera} from '@react-three/drei';
import * as THREE from 'three';
import rig from '@/lib/vfx/godot-rig.json';
import {concertCamera} from '@/lib/vfx/concert-camera';
import type {CameraPreset} from '@/lib/vfx/stage-camera';
import type {ArenaFrame} from './circular-arena';
import {MENAGERIE_VERTEX} from '@/lib/vfx/menagerie-shader';

export function ConcertCamera({view}:{view:CameraPreset}){
 const {width,height}=useThree(s=>s.size);
 const camera=useRef<THREE.PerspectiveCamera>(null);
 const pose=useMemo(()=>concertCamera(view,width/Math.max(height,1)),[width,height,view]);
 useLayoutEffect(()=>{
  const cam=camera.current;
  if(cam){cam.position.set(...pose.position);cam.lookAt(...pose.target);cam.updateProjectionMatrix();}
 },[pose]);
 return <PerspectiveCamera ref={camera} makeDefault position={pose.position} fov={pose.fov} near={.08} far={450}/>;
}

// Original Womp optical fixtures. All sets share the same mount order,
// paired left/right so a chase doesn't start over when a venue changes.
export const CONCERT_HEADS=rig.heads.map(([x,y,z],i)=>({
 position:[x,y+.39,z+.13] as [number,number,number],side:x<0?-1:1,
 row:i<16?i%8:Math.abs(i-21),slot:i,
}));
export const CONCERT_LASERS=[10.55, .72].flatMap((y,bank)=>
 [-1,1].flatMap(s=>[3.9,5.95,8,10.1,12.2,14.2].map((x,i)=>[s*x,y+(bank===0?.48*Math.cos(i*1.2):0),bank===0?-2.15:1.6])));
export const CONCERT_WALL={position:[0,6.52,-5] as [number,number,number],scale:[34/4.82,12.88/2.42,1] as [number,number,number],patternOffset:0};

type StageBus={frame:ArenaFrame;power:number;colors:string[]};
function Rails({parts,frame,power,colors}:{parts:number[][]}&StageBus){
 const mesh=useRef<THREE.InstancedMesh>(null);
 const buses=useMemo(()=>Array.from({length:12},()=>new THREE.Color()),[]);
 const [a,b,iron]=useMemo(()=>[new THREE.Color(),new THREE.Color(),new THREE.Color(.012,.016,.029)],[]);
 useLayoutEffect(()=>{
  if(!mesh.current)return;
  const t=new THREE.Object3D();
  parts.forEach(([x,y,z,w,h,depth,angle],i)=>{
    t.position.set(x,y,z);t.scale.set(w,h,depth);t.rotation.z=angle;t.updateMatrix();
    mesh.current!.setMatrixAt(i,t.matrix);mesh.current!.setColorAt(i,iron);
  });
  mesh.current.instanceMatrix.needsUpdate=true;
 },[parts,iron]);
 useFrame(()=>{
  const m=mesh.current;if(!m)return;
  const f=frame.current,inks=f.autoLightColors??colors;
  a.set(inks[0]??'#29ccff');b.set(inks[1]??inks[0]??'#f56590');
  const variant=f.direction?.cue.variant??0,clock=f.dropBeat??f.beat;
  for(let i=0;i<12;i++){
   const lane=variant%2?11-i:i;
   const wave=Math.pow(.5+.5*Math.cos(clock*Math.PI*.5-lane*Math.PI/6),3);
   const glow=(.19+.66*wave+.22*f.hit+.56*(f.concert?.opening??0))*power*(f.lightGain??1);
   buses[i].copy(a).lerp(b,.5+.5*Math.cos(i*.57+f.beat*.28)).multiplyScalar(glow);
  }
  for(let i=0;i<parts.length;i++)m.setColorAt(i,buses[parts[i][7]]??iron);
  if(m.instanceColor)m.instanceColor.needsUpdate=true;
 });
 return <instancedMesh ref={mesh} args={[undefined,undefined,parts.length]} frustumCulled={false}>
   <boxGeometry/><meshBasicMaterial fog={false}/>
 </instancedMesh>;
}

function Crown({venue,bus,j}:{venue:number;bus:StageBus;j:number}){
 const group=useRef<THREE.Group>(null);
 useFrame(()=>{
  const g=group.current;if(!g)return;
  const f=bus.frame.current,p=f.concert?.opening??0;
  g.position.set(0,venue===12?9.7+j*.96:6.2,venue===12?1.5+j*.49:-3.8+j*.24);
  g.rotation.set(venue===12?1.23:venue===7?(j-1)*.84:0,(j-1)*(.27*Math.sin(f.beat*.3927)+p*.35),f.beat*(j===1?-.065:.031)+(f.concert?.sweep??0)*.14,'YXZ');
  g.scale.set(venue===5?1.65:1,venue===5?.8:1,1).multiplyScalar(1+p*(.045+.032*j)+.012*f.hit);
 });
 return <group ref={group}><Rails parts={rig.rings[j]} {...bus}/></group>;
}

const floorShader=`
varying vec2 vUv;uniform vec3 ink,fire;uniform float beat,power,punch,sweep,form;
void main(){
 vec2 p=(vUv-.5)*vec2(38.,-25.);
 // Uneven brushed panels break up the pools of reflected light.
 float grain=fract(sin(dot(floor(p*vec2(13.,83.)),vec2(15.74,37.19)))*12723.1);
 float sheen=.49+.17*sin(p.y*116.+sin(p.x*3.)*3.)+.34*grain;
 float ripple=.055*sin(p.y*21.+p.x)+.09*(grain-.5);
 p.x+=ripple;
 float beams=0.;
 for(int i=0;i<5;i++){
  float x=abs(p.x)-(float(i)*2.9+.65+sin(beat*.26+float(i))*.46+sweep);
  beams+=exp(-abs(x)*2.4);
 }
 vec3 col=mix(ink,fire,.5+.5*sin(p.x*1.25+beat*.36));
 float g=min(abs(fract(p.x*.45)-.5),abs(fract(p.y*.45)-.5));
 vec2 uv=vec2(p.x*.68,p.y+8.);
 float r=length(uv);
 if(form>.5)r=abs(uv.y)+abs(uv.x)*.7;
 if(form>1.5)r=max(abs(uv.y),abs(uv.x));
 if(form>2.5)r=abs(uv.y)+1.65*sin(abs(uv.x)*1.42+beat*.785);
 float front=abs(r-18.*(1.-punch));
 float shock=punch*(.7*exp(-front*5.)+.21*exp(-abs(front-.65)*7.));
 float roughness=.48+.34*grain;
 float falloff=1.-smoothstep(.04,.54,abs(vUv.y-.5));
 float pool=exp(-abs(p.y+4.)*.19)*exp(-abs(p.x)*.071);
 float reflected=(.016+.43*beams*sheen+(.012+.048*beams)*exp(-g*120.)+pool*roughness*.26)*falloff;
 gl_FragColor=vec4(col*power*(shock+reflected),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function ConcertSet({venue,floorPower,kinetic,...bus}:{kinetic?:boolean;venue:number;floorPower:number}&StageBus){
 const parts=useMemo(()=>kinetic?rig.house:rig.house.concat(rig.sets[venue]??[]),[venue,kinetic]);
 const floor=useRef<THREE.ShaderMaterial>(null);
 const initial=useMemo(()=>({ink:{value:new THREE.Color()},fire:{value:new THREE.Color()},beat:{value:0},power:{value:0},punch:{value:0},sweep:{value:0},form:{value:0}}),[]);
 useFrame(()=>{
  if(!floor.current)return;
  const uniforms=floor.current.uniforms;
  const f=bus.frame.current,c=f.autoLightColors??bus.colors;
  uniforms.ink.value.set(c[0]);uniforms.fire.value.set(c[1]??c[0]);
  uniforms.beat.value=f.beat;uniforms.form.value=(f.direction?.cue.variant??0)%4;
  uniforms.sweep.value=f.concert?.sweep??0;uniforms.punch.value=f.concert?.opening??0;
  uniforms.power.value=floorPower*(.7*(f.lightGain??1)+.3*(f.screenGain??1));
 });
 return <group>
  <ConcertHouse venue={venue} {...bus}/>
  <Rails key={venue} parts={parts} {...bus}/>
  {kinetic && <PanoramaWings {...bus}/>}
  {[0,5,7,12].includes(venue)&&rig.rings.map((_,j)=><Crown key={j} venue={venue} bus={bus} j={j}/>)}
  <mesh position={[0,-.04,7]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[38,25]}/><shaderMaterial vertexShader={MENAGERIE_VERTEX} fragmentShader={floorShader} ref={floor} uniforms={initial}/></mesh>
 </group>;
}

// Kinetic side wings for Panorama. Each housing pivots as one solid with
// its recessed emitter and ribs. Keep the middle of the wall unobstructed.
function PanoramaWings({frame,power,colors}:StageBus){
 const parts=useRef<THREE.InstancedMesh>(null);
 const [body,local,world,ink,trim,steel]=useMemo(()=>[new THREE.Object3D(),new THREE.Object3D(),new THREE.Matrix4(),new THREE.Color(),new THREE.Color(),new THREE.Color("#111825")] as const,[]);
 useFrame(()=>{
  const m=parts.current;if(!m)return;
  const f=frame.current,c=f.autoLightColors??colors;
  const sweep=f.concert?.sweep??0,open=f.concert?.opening??0;
  const level=power*(f.lightGain??1);
  let index=0;
  function part(x:number,y:number,z:number,w:number,h:number,d:number,color:THREE.Color){
   local.position.set(x,y,z);local.scale.set(w,h,d);local.updateMatrix();
   world.multiplyMatrices(body.matrix,local.matrix);
   m!.setMatrixAt(index,world);m!.setColorAt(index++,color);
  }
  for(const side of [-1,1])for(let i=0;i<6;i++)for(const half of [-1,1]){
   const phi=f.beat*Math.PI/8+i*.74;
   const wave=.5+.5*Math.sin(phi);
   const lift=.5+.5*Math.cos(phi*2+half*.48);
   const h=2.07+wave*1.74+.6*(f.build??0);
   body.position.set(side*(9.32+1.23*i+.55*open),6.2+half*(1.2+h*.46+lift*.65),-3.66+lift*.92);
   body.rotation.set(half*(.24+.35*wave),-side*(.32+.3*lift),side*half*(.36+.24*sweep+.18*open),"ZXY");
   body.updateMatrix();
   ink.set(c[i%3]??c[0]).multiplyScalar(level*(.027+.14*wave+.25*open));
   trim.set(c[(i+1)%3]??c[0]).multiplyScalar(level*(.1+lift*.9));
   part(0,0,0,1.24,h,.63,steel);
   part(0,0,.33,.74,h-.28,.07,ink);
   part(-side*.55,0,.34,.052,h-.11,.11,trim);
   for(let j=0;j<7;j++)part(0,(j-3)*h/8,.4,1.14,.039,.105,steel);
   part(0,half*(h*.5-.2),.41,.91,.11,.09,trim);
  }
  m.instanceMatrix.needsUpdate=true;
  if(m.instanceColor)m.instanceColor.needsUpdate=true;
 });
 return <instancedMesh ref={parts} args={[undefined,undefined,24*11]} frustumCulled={false}>
  <boxGeometry/><meshBasicMaterial fog={false}/>
 </instancedMesh>;
}
