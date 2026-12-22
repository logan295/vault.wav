import {useMemo,useRef} from 'react';
import {useFrame,useLoader} from '@react-three/fiber';
import * as THREE from 'three';
import {trippyAt} from '@/lib/vfx/trippy-show';
import {advanceKetamind,ketamindAt,ketamindBrandAt,type KetamindHandover,type KetamindIdentity} from '@/lib/vfx/ketamind-show';
import {MENAGERIE_VERTEX} from '@/lib/vfx/menagerie-shader';
import {INFINITE_AUTO,INFINITE_COUNT,infiniteAt} from '@/lib/vfx/mirage';
import {LOGO_AUTO,LOGO_BEATS,NEON_AUTO,logoPrint} from '@/lib/vfx/ketamind-logos';
import {logoTransition} from '@/lib/vfx/stage-dynamics';
import {TRIPPY_FRAGMENT} from '@/lib/vfx/trippy-shader';
import type {MorphClock} from '@/lib/vfx/adaptive-menagerie';
export function TrippyShowMaterial({clock,drops,motif=-1,brandEvery=1,speed=1,playing,frozen=false,power,aspect,diamond=false,fit='fill',contentWindow,saturation=1,mirror=false,connected=true,songKey='',songTitle='',songArtist='',duration=0,beatOffset=0,program}:KetamindIdentity&{clock:()=>MorphClock;drops:readonly number[];motif?:number;brandEvery?:number;speed?:number;playing:boolean;frozen?:boolean;power:number;aspect:number;diamond?:boolean;fit?:'fit'|'fill';contentWindow?:[number,number,number,number];saturation?:number;mirror?:boolean;connected?:boolean}){
 const material=useRef<THREE.ShaderMaterial>(null),handover=useRef<KetamindHandover|null>(null);
 const identity=useMemo(()=>({songKey,songTitle,songArtist,duration,beatOffset,program}),[songKey,songTitle,songArtist,duration,beatOffset,program]);
 const logo=useLoader(THREE.TextureLoader,process.env.NEXT_PUBLIC_KETAMIND_LOGO || '/vfx/adaptive-menagerie/logo-sdf.png');
 const field=useLoader(THREE.TextureLoader,"/vfx/ketamind-field.png");
 const uniforms=useMemo(()=>({uLogoPrevious:{value:0},uLogoReveal:{value:1},uLogoMusic:{value:new THREE.Vector4()},uKeta:{value:field},uRise:{value:0},uVenue:{value:new THREE.Vector4(-1,0,0,0)},uTints:{value:new THREE.Vector3()},uRig:{value:new THREE.Vector4(0,0,1,0)},uLogo:{value:logo},uWindow:{value:new THREE.Vector4(0,0,1,1)},uFrom:{value:0},uTo:{value:1},uMix:{value:0},uPhase:{value:0},uHue:{value:0},uWarp:{value:.1},uPulse:{value:0},uLogoMix:{value:0},uLogoProgress:{value:0},uPower:{value:0},uAspect:{value:16/9},uFill:{value:1},uMirror:{value:0},uDiamond:{value:0},uSaturation:{value:1},uDrop:{value:0},uVariant:{value:0},uImpact:{value:0},uConnected:{value:1},uFade:{value:1},uHandover:{value:1},uPreviousA:{value:new THREE.Vector4()},uPreviousB:{value:new THREE.Vector4()},uPreviousC:{value:new THREE.Vector4()}}),[logo,field]);
 const warmed=useRef<THREE.Material|null>(null);
 useFrame(({gl,camera,scene},delta)=>{
  const u=material.current?.uniforms;if(!u)return;
  const sample=clock();
  material.current!.visible=motif!==INFINITE_AUTO||sample.direction?.mirage===undefined||(sample.direction.opacity??1)<1;
  if(!material.current!.visible){
   // Start the logo shader link during the opening Mirage chapter. Leave
   // uniform updates and fragment shading off until the two-beat overlap.
   if(warmed.current!==material.current&&gl.extensions.has("KHR_parallel_shader_compile")){
    const geometry=new THREE.PlaneGeometry();
    gl.compile(new THREE.Mesh(geometry,material.current!),camera,scene);
    geometry.dispose();
    warmed.current=material.current;
   }
   return;
  }
  if(!frozen){
   const rig = sample.concert;
   const d=sample.direction;
   u.uRise.value=d?.auto?sample.build??0:0;
   u.uVenue.value.set(d?.cue.venue??-1,d?.cue.variant??0,d?.print??Number(d?.auto??false),sample.dropBeat??-1);
   if(d)u.uTints.value.set(...d.cue.hues);
   u.uRig.value.set(rig?.sweep??0,rig?.lift??0,rig?.aperture??1,rig?.opening??0);
   if(connected){
    const pose=ketamindAt(sample,drops,identity,motif,speed,playing);
    if(sample.stageLook && d?.auto){
     [pose.from,pose.to,pose.mix]=sample.stageLook;
    }
    const state=advanceKetamind(handover.current,pose,songKey,sample.time,delta,sample.bpm,playing,sample.transportRate);handover.current=state;
    const score=state.pose,blend=state.mix,previous=state.start;
    if(state.kind!=='steady'&&state.elapsed===0&&u.uHandover.value>.5){
     u.uPreviousA.value.set(u.uFrom.value,u.uTo.value,u.uMix.value,u.uPhase.value);
     u.uPreviousB.value.set(u.uHue.value,u.uWarp.value,u.uPulse.value,u.uLogoMix.value);
     u.uPreviousC.value.set(u.uDrop.value,u.uVariant.value,u.uImpact.value,u.uLogoProgress.value);
    }
    u.uHandover.value=blend;
    u.uFrom.value=score.from;u.uTo.value=score.to;u.uMix.value=score.mix;
    u.uPhase.value=score.phase;u.uHue.value=score.hue;u.uWarp.value=score.warp;u.uPulse.value=score.pulse;u.uLogoMix.value=ketamindBrandAt(score,brandEvery)*(motif>=10 || (d?.auto && sample.dropBeat!=null) ? 0 : d?.auto ? .18 : 1);u.uLogoProgress.value=score.logoProgress;u.uDrop.value=score.drop;u.uVariant.value=score.variant;u.uImpact.value=score.impact;u.uFade.value=THREE.MathUtils.lerp(previous.fade,score.fade,blend);
   }else{
    handover.current=null;u.uHandover.value=1;const score=trippyAt(sample,drops,motif,brandEvery,playing,speed);u.uFrom.value=score.from;u.uTo.value=score.to;u.uMix.value=score.mix;u.uPhase.value=score.phase;u.uHue.value=score.hue;u.uWarp.value=score.warp;u.uPulse.value=score.pulse;u.uLogoMix.value=score.logo;u.uLogoProgress.value=0;u.uDrop.value=score.drop;u.uVariant.value=score.variant;u.uImpact.value=score.impact;u.uFade.value=1;
   }
  }
  if(!frozen && motif>=LOGO_AUTO){
   // Automatic chapters use the deck grid even if the preceding song used a different speed.
   const beat=Math.max(0,sample.beat??sample.time*sample.bpm/60);
   const automatic=motif===LOGO_AUTO||motif===INFINITE_AUTO||motif===NEON_AUTO;
   u.uPhase.value=(beat*(automatic?1:speed)%LOGO_BEATS)*Math.PI/8;
   const reveal=automatic?logoTransition(beat,sample.dropBeat,LOGO_BEATS):1;
   u.uLogoReveal.value=1;
   if(reveal<1){
    const previous=motif===INFINITE_AUTO
     ?infiniteAt(0,((sample.direction?.reel??0)+INFINITE_COUNT-1)%INFINITE_COUNT).logo
     :-10-(logoPrint(motif,beat-LOGO_BEATS)??0);
    if(previous>=0){u.uLogoPrevious.value=previous;u.uLogoReveal.value=reveal;}
   }
   u.uLogoMusic.value.set(sample.bass??0,sample.build??0,sample.dropBeat??-1,sample.direction?.cue.variant??0);
  }
  u.uConnected.value=Number(connected);u.uPower.value=Math.max(0,power)*(sample.screenGain??1)*u.uFade.value;u.uAspect.value=aspect;u.uFill.value=Number(fit==='fill');u.uMirror.value=Number(mirror);u.uDiamond.value=Number(diamond);u.uSaturation.value=saturation;u.uWindow.value.fromArray(contentWindow??[0,0,1,1]);
 });
 return <shaderMaterial ref={material} uniforms={uniforms} vertexShader={MENAGERIE_VERTEX} fragmentShader={TRIPPY_FRAGMENT} toneMapped={false} side={THREE.DoubleSide}/>;
}
