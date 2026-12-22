"use client";
import {useReducedMotion} from "framer-motion";
import {useRef,useState} from "react";
import {Canvas,useFrame,useThree} from "@react-three/fiber";
import {ArenaLasers,type ArenaFrame} from "./circular-arena";
import {scannerMotionAt} from "@/lib/local-audio/scanner-motion";
const FIXTURES=[[-5,6,-4],[5,6,-4]];
const BANKS={top:null,bottom:null};
function PreviewRig({pattern}:{pattern:number}){
 const frame=useRef({time:0,beat:0,hit:0,attack:0,dropBeat:null,bpm:128,attackIndex:0,laserLevel:1,laserManual:true}) as ArenaFrame;
 const {camera}=useThree();
 useFrame(({clock})=>{const time=clock.elapsedTime;camera.position.set(0,12,38);camera.lookAt(0,6,8);Object.assign(frame.current,{time,beat:time*128/60,scannerPhase:scannerMotionAt(time,128,[],.35,"fixed",0).phase,realisticLasers:true,laserLevel:1});},-1);
 return <><color attach="background" args={["#010504"]}/><ArenaLasers flash={false} frame={frame} playing pattern={pattern} banks={BANKS} cues={[]} intensity={.8} spread={.65} density={1} motion={.6} speed={.35} colors={["#00e5ff","#9a70ff"]} width={3} fixtures={FIXTURES} rays={9}/></>;
}
export function LaserPatternPreview({names,selected,onApply,compact=false}:{names:readonly string[];selected:number|null|undefined;onApply:(look:number|null)=>void;compact?:boolean}){
 const reduced=useReducedMotion();
 const [preview,setPreview]=useState(selected??0);
 const [page,setPage]=useState(Math.floor((selected??0)/12));const pages=Math.ceil(names.length/12),offset=compact?page*12:0;
 return <div className="laser-audition"><div className="laser-audition-stage"><div className="laser-audition-canvas"><Canvas frameloop={reduced?"demand":"always"} dpr={1.25} gl={{antialias:true,alpha:false,powerPreference:"low-power"}} camera={{fov:45,near:.1,far:120}}><PreviewRig pattern={preview}/></Canvas></div><strong>{names[preview]}</strong><p>Click a pattern to switch live · hover never changes it</p><button className="desk-pad" aria-pressed={selected==null} onClick={()=>onApply(null)}>Follow song automatically</button></div><div className="laser-audition-patterns" role="group" aria-label="Live laser patterns">{(compact?names.slice(offset,offset+12):names).map((name,localIndex)=>{const index=offset+localIndex;return <button className="desk-pad" key={name} aria-pressed={preview===index} onClick={()=>{setPreview(index);onApply(index);}}>{name}</button>;})}</div>{compact&&<div className="desk-page-switch"><button className="desk-pad" aria-label="Previous laser audition patterns" disabled={!page} onClick={()=>setPage(page-1)}>‹</button><span>Patterns · {page+1}/{pages}</span><button className="desk-pad" aria-label="Next laser audition patterns" disabled={page+1>=pages} onClick={()=>setPage(page+1)}>›</button></div>}</div>;
}
