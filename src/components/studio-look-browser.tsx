"use client";
import {useEffect,useRef,useState} from "react";
import * as THREE from "three";
import {LED_FRAGMENT,STUDIO_LOOKS} from "@/lib/vfx/studio-shader";

/** One shared, low-resolution WebGL surface, rather than separate WebGL contexts. */
export function StudioLookBrowser({selected,auto,fadeBeats,onSelect,onAuto,onFade}:{selected:number;auto:boolean;fadeBeats:number;onSelect:(look:number)=>void;onAuto:()=>void;onFade:(beats:number)=>void}){
 const root=useRef<HTMLDivElement>(null),canvas=useRef<HTMLCanvasElement>(null);
 const [unavailable,setUnavailable]=useState(false);
 useEffect(()=>{
  const host=root.current,surface=canvas.current;if(!host||!surface)return;
  let renderer:THREE.WebGLRenderer;
  try{renderer=new THREE.WebGLRenderer({canvas:surface,alpha:true,antialias:false,powerPreference:"low-power"});}catch{queueMicrotask(()=>setUnavailable(true));return;}
  const uniforms={uStudio:{value:0},uPreviousStudio:{value:0},uLookMix:{value:1},uTime:{value:0},uSaturation:{value:1},uMirror:{value:0},uEnergy:{value:.6},uBass:{value:.45},uMids:{value:.5},uHighs:{value:.4},uImpact:{value:0},uPattern:{value:0},uPower:{value:1},uA:{value:new THREE.Color("#45ffe2")},uB:{value:new THREE.Color("#2a8cff")},uC:{value:new THREE.Color("#f5fbff")}};
  const material=new THREE.ShaderMaterial({uniforms,vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}",fragmentShader:LED_FRAGMENT,depthTest:false,toneMapped:false});
  const geometry=new THREE.PlaneGeometry(2,2),scene=new THREE.Scene(),camera=new THREE.Camera();scene.add(new THREE.Mesh(geometry,material));
  let boxes:{x:number;y:number;w:number;h:number;look:number}[]=[],visible=true,last=-Infinity,raf=0;
  const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
  const resize=()=>{const bounds=host.getBoundingClientRect();const scale=.65;renderer.setSize(Math.max(1,Math.round(bounds.width*scale)),Math.max(1,Math.round(bounds.height*scale)),false);boxes=Array.from(host.querySelectorAll<HTMLElement>("[data-look-preview]")).map(el=>{const b=el.getBoundingClientRect();return{x:(b.left-bounds.left)*scale,y:(bounds.bottom-b.bottom)*scale,w:b.width*scale,h:b.height*scale,look:Number(el.dataset.lookPreview)};});last=-Infinity;};
  const observer=new ResizeObserver(resize);observer.observe(host);resize();
  const intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;last=-Infinity;});intersection.observe(host);
  const draw=(now:number)=>{raf=requestAnimationFrame(draw);if(!visible||document.hidden||now-last<(reduced.matches?Infinity:80)&&last!==-Infinity)return;last=now;renderer.setScissorTest(false);renderer.setClearColor(0x000000,0);renderer.clear();renderer.setScissorTest(true);uniforms.uTime.value=reduced.matches?15:now/1000+15;const pulse=reduced.matches?.4:Math.pow(Math.max(0,Math.cos(now/1000*Math.PI*4.6667)),8);uniforms.uBass.value=.2+pulse*.7;uniforms.uImpact.value=pulse;for(const box of boxes){renderer.setViewport(box.x,box.y,box.w,box.h);renderer.setScissor(box.x,box.y,box.w,box.h);uniforms.uStudio.value=box.look;renderer.render(scene,camera);}};
  raf=requestAnimationFrame(draw);const redraw=()=>{last=-Infinity;};reduced.addEventListener("change",redraw);
  return()=>{cancelAnimationFrame(raf);observer.disconnect();intersection.disconnect();reduced.removeEventListener("change",redraw);geometry.dispose();material.dispose();renderer.dispose();renderer.forceContextLoss();};
 },[]);
 return <div className="studio-preview-browser"><div className="studio-preview-toolbar"><button className="desk-pad" aria-pressed={auto} onClick={onAuto}>{auto?"✓ Change on drops":"Change on drops"}</button><label>Crossfade<select aria-label="Visual crossfade length" value={fadeBeats} onChange={e=>onFade(Number(e.target.value))}><option value={1}>1 beat</option><option value={2}>2 beats</option><option value={4}>4 beats</option></select></label><span>{auto?"Follows detected drops":"Select a look to hold it"}</span></div><div ref={root} className="studio-preview-grid"><canvas ref={canvas} aria-hidden="true"/>{STUDIO_LOOKS.map((name,index)=><button key={name} className="studio-preview-tile" aria-label={`Select ${name}`} aria-pressed={!auto&&selected===index} onClick={()=>onSelect(index)}><span data-look-preview={index} className="studio-preview-image">{unavailable&&<span>Preview unavailable</span>}</span><span className="studio-preview-name">{name}</span></button>)}</div><p className="studio-preview-caption">Live shader previews · silent · selecting a look holds it until you enable changes on drops.</p></div>;
}
