"use client";
import {useEffect,useRef,useState,type ReactNode} from 'react';
/** Keep a lost GPU context visible and recoverable without touching show or transport state. */
export function StageGraphicsSurface({children}:{children:(revision:number)=>ReactNode}){
 const root=useRef<HTMLDivElement>(null),[revision,setRevision]=useState(0),[lost,setLost]=useState(false);
 useEffect(()=>{const host=root.current;if(!host)return;
  const onLost=(event:Event)=>{if(!(event.target instanceof HTMLCanvasElement))return;event.preventDefault();setLost(true);};
  const onRestored=()=>setLost(false);
  host.addEventListener('webglcontextlost',onLost,true);host.addEventListener('webglcontextrestored',onRestored,true);
  return()=>{host.removeEventListener('webglcontextlost',onLost,true);host.removeEventListener('webglcontextrestored',onRestored,true);};
 },[]);
 return <div ref={root} className="stage-render-surface">{children(revision)}{lost&&<div className="stage-graphics-notice" role="alert"><span>Stage graphics were interrupted.</span><button type="button" className="desk-pad" onClick={()=>{setLost(false);setRevision(value=>value+1);}}>Reload stage view</button><small>Music and show settings stay in place.</small></div>}</div>;
}
