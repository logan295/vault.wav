import {useEffect,useMemo,useRef} from "react";
import {useFrame,useThree} from "@react-three/fiber";
import * as T from "three";
import {createWonkyGeometry} from "@/lib/vfx/wonky-geometry";
import {createSculpture} from "@/lib/vfx/rocks-sculpture";
import {follow} from "@/lib/vfx/stage-dynamics";
import {ROCKS_PRINT} from "@/lib/vfx/red-rocks";
import {showMotionAt} from "@/lib/local-audio/song-show";
import type {ArenaFrame} from "./circular-arena";

const vertex=`
varying vec2 v;
void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const fragment=`
varying vec2 v;
uniform sampler2D picture;
uniform float gain,saturation,mirror;
void main(){
 vec2 p=v;
 if(mirror>.5)p.x=abs(v.x-.5)*2.;
 vec3 col=texture2D(picture,p).rgb;
 // Soft local bloom confined to emissive details, leaving shadows intact.
 vec3 nearGlow=textureLod(picture,p,2.7).rgb;
 vec3 farGlow=textureLod(picture,p,5.1).rgb;
 col+=.28*nearGlow*nearGlow+.16*farGlow;
 col*=1.24-.22*min(1.,dot(col,vec3(.24,.64,.12)));
 float grey=dot(col,vec3(.2126,.7152,.0722));
 col=max(vec3(0.),mix(vec3(grey),col,saturation));
 gl_FragColor=vec4(col*gain,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

// Render into the physical LED wall rather than drawing on top of the rig.
// Multi-pass work is mounted only for an active Concert Red Rocks surface.
export function RocksWall({frame,power,speed,freeze,saturation,mirror,position,wonk=1,alternate=false,rotateLooks=false}:{
 frame:ArenaFrame;alternate?:boolean;rotateLooks?:boolean;wonk?:number;power:number;speed:number;freeze:boolean;saturation:number;mirror:boolean;
 position:[number,number,number];
}){
 const width=useThree(s=>{
  const pixels=s.size.width*s.viewport.dpr;
  return pixels<1050?960:pixels<1750?1536:pixels<2500?2048:pixels<3300?2560:3328;
 });
 const motion=useRef({time:-1,bass:0,hit:0,opening:0,build:0});
 const rig=useMemo(()=>{
  const base=createSculpture();
  const extra=createWonkyGeometry(base.scene);
  return {...base,extra};
 },[]);
 const target=useMemo(()=>new T.WebGLRenderTarget(width,Math.round(width*12.88/34),{
  generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,depthBuffer:true,
 }),[width]);
 const material=useRef<T.ShaderMaterial>(null);const initial=useMemo(()=>({picture:{value:target.texture},gain:{value:0},saturation:{value:1},mirror:{value:0}}),[target]);
 const rendered=useRef<T.WebGLRenderTarget|null>(null);
 useEffect(()=>()=>{rig.dispose();rig.extra.dispose();},[rig]);
 useEffect(()=>()=>target.dispose(),[target]);
 useFrame(({gl},delta)=>{
  if(!material.current)return;
  const f=frame.current,uniforms=material.current.uniforms;
  const quiet=f.cue?.section==="Quiet";
  uniforms.gain.value=power*(f.screenGain??1)*(f.cut?.32:quiet?.73:1.14);
  uniforms.mirror.value=Number(mirror);
  uniforms.saturation.value=saturation;
  if(!power || (freeze && rendered.current===target))return;
  const id=(f.direction?.print??ROCKS_PRINT)-ROCKS_PRINT;
  const phase=showMotionAt(f.cue,f.time,f.bpm);
  const index=id>=0&&id<6?id:0;
  const w=Math.max(0,Math.min(1,wonk));
  const t=(.15*f.beat+.51*(f.cue?phase:f.beat))*speed;
  const bass=f.bass??0,build=f.build??0,opening=f.concert?.opening??0,air=f.highs??0;
  const m=motion.current;
  const jump=Math.abs(f.time-m.time)>.32||f.time<m.time-.03;
  const dt=jump?0:delta;
  m.time=f.time;
  m.bass=follow(m.bass,bass,dt,.05,.155);
  m.hit=follow(m.hit,f.hit,dt,.025,.115);
  m.opening=follow(m.opening,opening,dt,.025,.18);
  m.build=follow(m.build,build,dt,.09,.23);
  const chapter=f.direction?.cue.ordinal??0;
  const variation=alternate ? 1 : rotateLooks && (chapter+Math.floor(chapter/6))%2 ? 1+Math.floor(chapter/6)%5 : 0;
  rig.update(index,t,m.bass,m.hit,m.build,m.opening,w,f.beat*speed,air,variation);
  rig.extra.update(index,t,f.beat*speed,m.bass,m.hit,air,m.build,m.opening,w,rig.uniforms.key.value,rig.uniforms.fill.value,variation!==0);
  const previous=gl.getRenderTarget();
  try{
   gl.setRenderTarget(target);
   gl.render(rig.scene,rig.camera);
   rendered.current=target;
  }finally{gl.setRenderTarget(previous);}
 });
 return <mesh position={position}>
  <planeGeometry args={[34,12.88]}/>
  <shaderMaterial ref={material} vertexShader={vertex} fragmentShader={fragment} uniforms={initial}/>
 </mesh>;
}
