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
   const glow=(.069+.46*wave+.16*f.hit+.56*(f.concert?.opening??0))*power*(f.lightGain??1);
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
uniform sampler2D wallImage;
uniform float wallGain,mirror,saturation;
float grit(vec2 uv){
 vec3 k=fract(uv.xyx*vec3(.1031,.103,.0973));
 k+=dot(k,k.yzx+33.33);
 return fract((k.x+k.y)*k.z);
}
void main(){
 vec2 p=(vUv-.5)*vec2(38.,-25.);
 vec2 panel=p*vec2(.48,.68);
 vec2 offset=abs(fract(panel)-.5);
 vec2 clearance=offset/max(fwidth(panel),vec2(.00001));
 float seam=1.-smoothstep(.0,1.2,min(clearance.x,clearance.y));
 float polish=grit(floor(panel+.5));
 float grain=grit(floor(p*vec2(8.,58.)));
 float grooves=sin(p.y*104.+sin(p.x*2.)*2.);
 float brushed=mix(.58,.92,grain)+.078*grooves;
 float ripple=.035*grooves+.094*(grain-.5);
 vec3 reflection=vec3(0.);
 // Intersect the reflected camera ray with the real LED plane. Reuse
 // the wall's mip chain as the roughness filter, with no second camera.
 vec2 world=p+vec2(0.,7.);
 float dz=cameraPosition.z-world.y;
 if(wallGain>0. && dz>.01 && world.y>-5.){
   float t=(world.y+5.)/dz;
   vec2 hit=vec2(world.x+(world.x-cameraPosition.x)*t,-.04+(cameraPosition.y+.04)*t);
   vec2 coord=(hit-vec2(0.,6.52))/vec2(34.,12.88)+.5;
   vec2 gate=smoothstep(vec2(0.),vec2(.055),min(coord,1.-coord));
   coord+=vec2(.12*ripple,ripple*(.23+.48*polish));
   if(mirror>.5)coord.x=abs(coord.x-.5)*2.;
   float level=2.9+polish*1.18+.73*min(1.,t);
   vec3 image=textureLod(wallImage,coord,level).rgb;
   vec3 blur=textureLod(wallImage,coord,level+2.).rgb;
   image=mix(image,blur,.43);
   float grey=dot(image,vec3(.2126,.7152,.0722));
   float grazing=1.-clamp((cameraPosition.y+.04)/dz,0.,1.);
   reflection=max(vec3(0.),mix(vec3(grey),image,saturation))*wallGain*gate.x*gate.y
             *(.25+.46*grazing*grazing)*brushed;
 }
 // The moving pools remain available to video and direct shader visuals.
 float beams=0.;
 for(int i=0;i<5;i++){
  float x=abs(p.x+ripple)-(float(i)*2.9+.65+sin(beat*.26+float(i))*.46+sweep);
  beams+=exp(-abs(x)*2.4);
 }
 vec3 col=mix(ink,fire,.5+.5*sin(p.x*1.25+beat*.36));
 vec2 uv=vec2(p.x*.68,p.y+8.);
 float r=length(uv);
 if(form>.5)r=abs(uv.y)+abs(uv.x)*.7;
 if(form>1.5)r=max(abs(uv.y),abs(uv.x));
 if(form>2.5)r=abs(uv.y)+1.65*sin(abs(uv.x)*1.42+beat*.785);
 float front=abs(r-18.*(1.-punch));
 float shock=punch*(.7*exp(-front*5.)+.21*exp(-abs(front-.65)*7.));
 float falloff=1.-smoothstep(.17,.51,abs(vUv.y-.5));
 float pool=exp(-abs(p.y+4.)*.19)*exp(-abs(p.x)*.071);
 float reflected=.006+(.23*beams+.11*pool)*brushed*(.72+.36*polish);
 vec3 sheen=col*power*(shock+reflected)+reflection;
 gl_FragColor=vec4(sheen*falloff*(1.-.59*seam),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function ConcertSet({venue,floorPower,kinetic,...bus}:{kinetic?:boolean;venue:number;floorPower:number}&StageBus){
 const parts=useMemo(()=>kinetic?rig.house:rig.house.concat(rig.sets[venue]??[]),[venue,kinetic]);
 const floor=useRef<THREE.ShaderMaterial>(null);
 const deck=useRef<THREE.Group>(null);
 const initial=useMemo(()=>({ink:{value:new THREE.Color()},fire:{value:new THREE.Color()},beat:{value:0},power:{value:0},punch:{value:0},sweep:{value:0},form:{value:0},
  wallImage:{value:null},wallGain:{value:0},mirror:{value:0},saturation:{value:1}}),[]);
 useFrame(()=>{
  if(!floor.current)return;
  const uniforms=floor.current.uniforms;
  const f=bus.frame.current,c=f.autoLightColors??bus.colors;
  uniforms.ink.value.set(c[0]);uniforms.fire.value.set(c[1]??c[0]);
  uniforms.beat.value=f.beat;uniforms.form.value=(f.direction?.cue.variant??0)%4;
  uniforms.sweep.value=f.concert?.sweep??0;uniforms.punch.value=f.concert?.opening??0;
  uniforms.power.value=floorPower*(.7*(f.lightGain??1)+.3*(f.screenGain??1));
 });
 // The screen group is a sibling of the set. Inspect its first child
 // after offscreen renders, so resolution changes and unmounts take
 // effect in the same frame. Never retain an old render target.
 function bindWall(){
  if(!floor.current)return;
  const u=floor.current.uniforms;
  u.wallGain.value=0;
  u.wallImage.value=null;
  const stage=deck.current?.parent;
  if(!stage||!floorPower)return;
  for(const group of stage.children){
   const wall=group.children[0];
   if(!wall?.userData.concertImage || !(wall instanceof THREE.Mesh))continue;
   const source=wall.material.uniforms;
   u.wallImage.value=wall.userData.concertImage;
   u.wallGain.value=floorPower*(source.gain?.value??1)*(source.opacity?.value??1);
   u.mirror.value=source.mirror?.value??0;
   u.saturation.value=source.saturation?.value??1;
   break;
  }
 }
 return <group ref={deck}>
  <ConcertHouse venue={venue} {...bus}/>
  <Rails key={venue} parts={parts} {...bus}/>
  {kinetic && <PanoramaWings {...bus}/>}
  {[0,5,7,12].includes(venue)&&rig.rings.map((_,j)=><Crown key={j} venue={venue} bus={bus} j={j}/>)}
  <mesh onBeforeRender={bindWall} position={[0,-.04,7]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[38,25]}/><shaderMaterial vertexShader={MENAGERIE_VERTEX} fragmentShader={floorShader} ref={floor} uniforms={initial}/></mesh>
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
  for(const side of [-1,1])for(let i=0;i<4;i++)for(const half of [-1,1]){
   const phi=f.beat*Math.PI/8+i*.74;
   const wave=.5+.5*Math.sin(phi);
   const lift=.5+.5*Math.cos(phi*2+half*.48);
   const h=1.05+wave*.76+.42*(f.build??0);
   body.position.set(side*(10.38+1.05*i+.36*open),6.42+half*(4.75-h*.31+lift*.45),-3.88+lift*.44);
   body.rotation.set(half*(.18+.28*wave),-side*(.3+.23*lift),side*half*(.49+.18*sweep+.24*open),"ZXY");
   body.updateMatrix();
   ink.set(c[i%3]??c[0]).multiplyScalar(level*(.016+.064*wave+.2*open));
   trim.set(c[(i+1)%3]??c[0]).multiplyScalar(level*(.056+lift*.44+.36*open));
   part(0,0,0,.55,h,.36,steel);
   part(0,0,.185,.34,h-.18,.042,ink);
   part(-side*.225,0,.19,.032,h-.084,.064,trim);
   for(let j=0;j<4;j++)part(0,(j-1.5)*h/5,.217,.5,.027,.069,steel);
   part(0,half*(h*.5-.12),.19,.37,.056,.052,trim);
  }
  m.instanceMatrix.needsUpdate=true;
  if(m.instanceColor)m.instanceColor.needsUpdate=true;
 });
 return <instancedMesh ref={parts} args={[undefined,undefined,16*8]} frustumCulled={false}>
  <boxGeometry/><meshBasicMaterial fog={false}/>
 </instancedMesh>;
}
