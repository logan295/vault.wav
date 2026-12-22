import {useEffect,useMemo,useRef} from 'react';
import {useFrame,useLoader} from '@react-three/fiber';
import * as THREE from 'three';
import {MENAGERIE_TEXTURES,menagerieAt,advanceMenagerie,type MenagerieBlend,type MorphClock,type MenageriePalette} from '@/lib/vfx/adaptive-menagerie';
import {MENAGERIE_FRAGMENT,MENAGERIE_VERTEX} from '@/lib/vfx/menagerie-shader';
function configure(textures:THREE.Texture[]){for(const texture of textures){texture.colorSpace=THREE.SRGBColorSpace;texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;texture.needsUpdate=true;}}
/** Four shared static textures; all deformation and silhouette interpolation run on the GPU. */
export function AdaptiveMenagerieMaterial({clock,drops,songKey='',beatOffset,playing,frozen=false,wildness=1,palette='ink',speed=1,dropBars=4,power,aspect,diamond=false,fit='fill',contentWindow,saturation=1,mirror=false}:{clock:()=>MorphClock;drops:readonly number[];songKey?:string;beatOffset?:number;playing:boolean;frozen?:boolean;wildness?:number;palette?:MenageriePalette;speed?:number;dropBars?:number;power:number;aspect:number;diamond?:boolean;fit?:'fit'|'fill';contentWindow?:[number,number,number,number];saturation?:number;mirror?:boolean}){
 const textures=useLoader(THREE.TextureLoader,MENAGERIE_TEXTURES);
 const handover=useRef<MenagerieBlend|null>(null);
 const material=useRef<THREE.ShaderMaterial>(null);
 useEffect(()=>configure(textures),[textures]);
 const uniforms=useMemo(()=>({uFrom:{value:textures[0]},uTo:{value:textures[1]},uPreviousFrom:{value:textures[0]},uPreviousTo:{value:textures[1]},uBlend:{value:1},uPreviousPose:{value:new THREE.Vector4()},uPreviousBrightness:{value:1},uWindow:{value:new THREE.Vector4(0,0,1,1)},uMix:{value:0},uPhase:{value:0},uWarp:{value:.05},uZoom:{value:0},uBrightness:{value:1},uPower:{value:0},uPalette:{value:0},uMirror:{value:0},uDiamond:{value:0},uAspect:{value:16/9},uFill:{value:1},uSaturation:{value:1}}),[textures]);
 useFrame((_,delta)=>{
  const u=material.current?.uniforms;if(!u)return;
  if(!frozen){
   const sample=clock();
   const score=menagerieAt({...sample,beatOffset:beatOffset??sample.beatOffset},drops,wildness,speed,dropBars,playing);
   const transition=advanceMenagerie(handover.current,score,songKey,sample.time,delta,sample.transportRate);
   handover.current=transition;
   const old=transition.previous;
   u.uFrom.value=textures[score.from];u.uTo.value=textures[score.to];u.uMix.value=score.mix;u.uPhase.value=score.phase;u.uWarp.value=score.warp;u.uZoom.value=score.zoom;u.uBrightness.value=score.brightness;
   u.uPreviousFrom.value=textures[old.from];u.uPreviousTo.value=textures[old.to];u.uPreviousPose.value.set(old.mix,old.phase,old.warp,old.zoom);u.uPreviousBrightness.value=old.brightness;u.uBlend.value=transition.blend;
  }
  u.uPower.value=Math.max(0,power)*(clock().screenGain??1);u.uPalette.value=palette==='acid'?1:palette==='solar'?2:0;u.uMirror.value=Number(mirror);u.uDiamond.value=Number(diamond);u.uAspect.value=Math.max(.01,aspect);u.uFill.value=Number(fit==='fill');u.uSaturation.value=saturation;u.uWindow.value.fromArray(contentWindow??[0,0,1,1]);
 });
 return <shaderMaterial ref={material} uniforms={uniforms} vertexShader={MENAGERIE_VERTEX} fragmentShader={MENAGERIE_FRAGMENT} toneMapped={false} side={THREE.DoubleSide}/>;
}
