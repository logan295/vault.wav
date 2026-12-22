import {useEffect,useMemo,useRef} from "react";
import {useFrame,useThree} from "@react-three/fiber";
import * as T from "three";
import {createWonkyGeometry} from "@/lib/vfx/wonky-geometry";
import {createSculpture} from "@/lib/vfx/rocks-sculpture";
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
 col+=.18*textureLod(picture,p,3.).rgb+.105*textureLod(picture,p,5.).rgb;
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
 const width=useThree(s=>s.size.width<900?896:s.size.width<1500?1536:2048);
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
 useFrame(({gl})=>{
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
  const t=(.15*f.beat+.58*(f.cue?phase:f.beat))*speed;
  const bass=f.bass??0,build=f.build??0,opening=f.concert?.opening??0,air=f.highs??0;
  const chapter=f.direction?.cue.ordinal??0;
  const variation=alternate ? 1 : rotateLooks && (chapter+Math.floor(chapter/6))%2 ? 1+Math.floor(chapter/6)%5 : 0;
  rig.update(index,t,bass,f.hit,build,opening,w,f.beat*speed,air,variation);
  rig.extra.update(index,t,f.beat*speed,bass,f.hit,air,build,opening,w,rig.uniforms.key.value,rig.uniforms.fill.value);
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
