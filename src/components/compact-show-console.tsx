"use client";

import "./show-console-polish.css";
import { LaserPatternPreview } from "./laser-pattern-preview";
import { StageTrackSearch } from "./stage-track-search";
import { StageQueueButton } from "./stage-playback-bar";
import Image from "next/image";
import { Children, Fragment, isValidElement, useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";

const COLORS = [["White", "#ffffff"], ["Cyan", "#00e5ff"], ["Blue", "#2a8cff"], ["Purple", "#9a70ff"], ["Pink", "#ff3d98"], ["Red", "#ff1744"], ["Amber", "#ff9100"], ["Lime", "#78ff4d"]] as const;
const pad = "desk-pad";
function ClipPreview({src,poster}:{src:string;poster:string}){
 const [active,setActive]=useState(false);
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 const stop=()=>{if(timer.current)clearTimeout(timer.current);timer.current=null;setActive(false);};
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 return <span onMouseEnter={()=>{if(!window.matchMedia("(prefers-reduced-motion: reduce)").matches)timer.current=setTimeout(()=>setActive(true),180);}} onMouseLeave={stop} className="clip-motion-preview"><Image unoptimized loading="lazy" decoding="async" src={poster} alt="" fill sizes="100px"/>{active&&<video src={src} muted autoPlay loop playsInline preload="none" aria-hidden="true" style={{position:"absolute",inset:0,width:"100%",height:"100%",objectFit:"cover"}}/>}</span>;
}

export function DeskFader({ label, value, onChange, min = 0, max = 1, step = .01, unit }: { unit?:string; label: string; value: number; onChange: (value: number) => void; min?: number; max?: number; step?: number }) {
  return <label className="desk-fader"><span><span className="desk-fader-label" title={label}>{label}</span><output>{unit ? `${value.toFixed(1)} ${unit}` : /timing/i.test(label) ? `${Math.round(value*1000)} ms` : /speed|scale|width|exposure/i.test(label) ? `${value.toFixed(2)}×` : label === "Air depth" ? `${Math.round((value-min)/(max-min)*100)}%` : `${Math.round(value * 100)}%`}</output></span><input style={{"--level":`${Math.max(0,Math.min(100,(value-min)/(max-min)*100))}%`} as CSSProperties} aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={(event) => onChange(Number(event.target.value))} /></label>;
}
function Palette({ name, value, onChange }: { name: string; value: string[]; onChange: (value: string[]) => void }) {
  const [mix, setMix] = useState(false);
  return <fieldset className="desk-palette"><legend>{name}</legend><div className="desk-color-row">{COLORS.map(([label, color]) => <button key={color} className={pad} aria-label={`${name}: ${label}`} aria-pressed={value.includes(color)} title={label} onClick={() => onChange(mix ? value.includes(color) ? value.filter((item) => item !== color) : [...value, color] : [color])}><i style={{ background: color }} /></button>)}</div><div className="desk-inline"><button className={pad} aria-pressed={!value.length} onClick={() => onChange([])}>Auto color</button><button className={pad} aria-pressed={mix} onClick={() => setMix(!mix)}>Mix colors</button><label className="desk-custom">Custom<input type="color" aria-label={`${name}: custom color`} value={value[0] ?? "#00e5ff"} onChange={(event) => onChange([event.target.value])} /></label></div></fieldset>;
}
function PatternGlyph({name,index}:{name:string;index:number}){
 const fan=/fan|bloom|prism|burst|arch|crown/i.test(name),cross=/cross|mirror|split|alternat|scissor/i.test(name),wave=/wave|sweep|orbit|clock|silk|curtain/i.test(name);
 const rays=Array.from({length:7},(_,i)=>{const start=fan?[40,29]:cross?[i%2?12:68,29]:[10+i*10,29];const end=fan?[5+i*11,3]:cross?[i%2?68-i*6:12+i*6,3]:[10+i*10+Math.sin(i*.8+index)*8,3];return <path key={i} d={wave?`M ${start[0]} ${start[1]} Q ${40+Math.sin(index+i)*22} 15 ${end[0]} ${end[1]}`:`M ${start[0]} ${start[1]} L ${end[0]} ${end[1]}`}/>;});
 return <svg viewBox="0 0 80 32" aria-hidden="true" className="desk-pattern-glyph"><g fill="none" stroke="currentColor" strokeWidth=".8" opacity=".8">{rays}</g><path d="M 4 30 H 76" stroke="currentColor" opacity=".2"/></svg>;
}
function PatternPads({ names, selected, onChange, label }: { names: readonly string[]; selected: number | null | undefined; onChange: (value: number | null) => void; label: string }) {
 const [page,setPage]=useState(0);const count=Math.max(1,Math.ceil(names.length/12));const current=Math.min(page,count-1);
 return <div className="desk-pattern-picker desk-all-patterns" role="group" aria-label={label}><div className="desk-section-title"><span>{label}</span><button className={pad} aria-pressed={selected == null} onClick={() => onChange(null)}>Music auto</button></div><div className="desk-patterns">{names.slice(current*12,current*12+12).map((name,offset)=>{const index=current*12+offset;return <button key={name} className={`${pad} desk-pattern-card`} aria-pressed={selected===index} onClick={()=>onChange(index)} title={name}><PatternGlyph name={name} index={index}/><span>{({"Counter-rotating wings":"Counter wings","Counterclockwise fan":"Reverse fan","Mirrored ceiling fans":"Mirror ceiling","Crossfire canopy":"Crossfire"} as Record<string,string>)[name]||name}</span></button>;})}</div><div className="desk-page-switch"><button className={pad} disabled={!current} aria-label={`Previous ${label}`} onClick={()=>setPage(current-1)}>‹</button><span>{current+1} / {count} · {selected==null?'Auto':names[selected]}</span><button className={pad} disabled={current+1>=count} aria-label={`Next ${label}`} onClick={()=>setPage(current+1)}>›</button></div></div>;
}
function units(node:ReactNode):ReactNode[]{
 return Children.toArray(node).flatMap(child=>isValidElement<{children?:ReactNode;className?:string}>(child)&&(child.type===Fragment||(child.type==="div"&&child.props.className?.split(" ").includes("desk-show-actions")))?units(child.props.children):[child]);
}
function PagedControls({children,label}:{children:ReactNode;label:string}){
 const [page,setPage]=useState(0);const items=units(children),count=Math.max(1,Math.ceil(items.length/3)),current=Math.min(page,count-1);
 return <div className="desk-paged-controls"><div className="desk-page-switch"><button className={pad} aria-label={`Previous ${label} controls`} disabled={!current} onClick={()=>setPage(current-1)}>‹</button><span>{label} · {current+1}/{count}</span><button className={pad} aria-label={`Next ${label} controls`} disabled={current+1>=count} onClick={()=>setPage(current+1)}>›</button></div>{items.slice(current*3,current*3+3).map((item,index)=><div className="desk-control-unit" key={`${label}:${current*3+index}`}>{item}</div>)}</div>;
}
function ControlBank({bank,name}:{bank:ConsoleBank;name:'Lasers'|'Lighting'}){
 const [tab,setTab]=useState('Perform');
 return <section className={`desk-bank ${name==='Lasers'?'desk-lasers':'desk-lights'}`} aria-label={`${name} bank`}><header className="desk-bank-heading"><h2>{name}</h2><div role="group" aria-label={`${name} control pages`}>{['Perform',...(bank.optics?['Optics']:[]),...(name==='Lasers'?['Patterns']:[]),'Motion',...(bank.timeline?['Cues']:[]),'Setup'].map(page=><button key={page} className={pad} aria-pressed={tab===page} onClick={()=>setTab(page)}>{page}</button>)}</div></header>
 <div className="desk-bank-page">{tab==='Perform'?<><PatternPads names={bank.names} selected={bank.selected} onChange={bank.onPattern} label={`${name} patterns`}/>{bank.quick}<Palette name={`${name} colors`} value={bank.colors} onChange={bank.onColors}/></>:tab==='Optics'?bank.optics:tab==='Patterns'?<LaserPatternPreview compact names={bank.names} selected={bank.selected} onApply={bank.onPattern}/>:tab==='Cues'?bank.timeline:tab==='Motion'?<>{bank.motion||<PagedControls label={`${name} motion`}>{bank.controls}</PagedControls>}</>:<PagedControls label={`${name} setup`}>{bank.controls}</PagedControls>}</div></section>;
}
export type ConsoleBank = {
  names: readonly string[]; selected: number | null | undefined; onPattern: (value: number | null) => void;
  colors: string[]; onColors: (value: string[]) => void; controls: ReactNode; optics?:ReactNode; quick?:ReactNode; motion?:ReactNode; timeline?:ReactNode;
};
export function CompactShowConsole({ title, status, playing, onToggle, canPlay, previous, next, canPrevious, canNext, blackout, onBlackout, flash, onFlash, onAuto, onDropPreview, dropPreviewing = false, onFocus, onReturn, time, duration, onSeek, lasers, lights, visuals, visual, visualLabel, onVisual, fit, onFit, faders, setup, venue, source, connection, visualControls, visualLooks, preview, monitorControls, outputNotice, onRestoreOutput, external = false }: {
  title: string; status: string; playing: boolean; onToggle: () => void; canPlay: boolean;
  previous: () => void; next: () => void; canPrevious: boolean; canNext: boolean;
  blackout: boolean; onBlackout: () => void; flash: boolean; onFlash: (value: boolean) => void; onAuto: () => void; onDropPreview?: () => void; dropPreviewing?: boolean; onFocus: () => void; onReturn: () => void;
  time: number; duration: number; onSeek: (value: number) => void;
  lasers: ConsoleBank; lights: ConsoleBank;
  visuals: { src: string; label: string; poster: string; group: string }[];
  visual: string; visualLabel?: string; onVisual: (value: string) => void; fit: string; onFit: (value: "fit" | "fill") => void;
  outputNotice?:string;onRestoreOutput?:()=>void;preview?: ReactNode; monitorControls?: ReactNode; visualControls?: ReactNode; visualLooks?: ReactNode; faders: ReactNode; setup: ReactNode; venue: ReactNode; source?: ReactNode; connection?: string; external?: boolean;
}) {
  useEffect(() => {
    const release = () => onFlash(false);
    window.addEventListener("blur", release);
    const visibility = () => { if (document.hidden) release(); };
    document.addEventListener("visibilitychange", visibility);
    return () => { window.removeEventListener("blur", release); document.removeEventListener("visibilitychange", visibility); };
  }, [onFlash]);
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, []);
  const [monitor,setMonitor] = useState(true);
  const [view, setView] = useState("Lasers");
  const [visualPage,setVisualPage]=useState("Looks");
  const [pack, setPack] = useState("All packs");
  const [videoPage, setVideoPage] = useState(0);
  const [clipSearch,setClipSearch]=useState("");
  const clips = visuals.filter((item) => (pack === "All packs" || item.group === pack) && item.label.toLowerCase().includes(clipSearch.trim().toLowerCase()));
  const pageCount = Math.max(1, Math.ceil(clips.length / 12));
  return <aside className="vault-compact-desk desk-console-v2" aria-label="Live show console">
    <header className="desk-header"><div className="desk-title"><span>.womp / live</span><strong>{title}</strong><small role="status">{connection && <span className="mr-2 text-[#1db954]">{connection} ·</span>}{status}</small></div><div className="desk-inline desk-header-actions">{venue}{monitorControls}<button className={pad} onClick={onFocus}>Pop out ↗</button><button className={pad} onClick={onReturn}>Back to Show</button></div></header>
    <details className="desk-input-drawer"><summary>Input / connection settings</summary>{source}</details>
    <div className="desk-transport"><button className={pad} disabled={!canPrevious} onClick={previous}>Previous</button><button className={`${pad} desk-go`} disabled={!canPlay || external} onClick={onToggle}>{external ? (playing ? "Playing in rekordbox" : "Control in rekordbox") : playing ? "Pause show" : "Play show"}</button><button className={pad} disabled={!canNext} onClick={next}>Next</button><StageQueueButton/><StageTrackSearch external={external}/><button className={pad} onClick={onAuto}>Auto show</button>{onDropPreview&&<button className={pad} aria-pressed={dropPreviewing} onClick={onDropPreview}>{dropPreviewing?"Stop preview":"Preview drop"}</button>}<button className={pad} aria-pressed={flash} onPointerDown={(event) => { event.currentTarget.setPointerCapture(event.pointerId); onFlash(true); }} onPointerUp={() => onFlash(false)} onPointerCancel={() => onFlash(false)} onLostPointerCapture={() => onFlash(false)} onKeyDown={(event) => { if (event.key === " " || event.key === "Enter") { event.preventDefault(); onFlash(true); } }} onKeyUp={(event) => { if (event.key === " " || event.key === "Enter") onFlash(false); }} onBlur={() => onFlash(false)}>Hold flash</button><button className={`${pad} desk-blackout`} aria-pressed={blackout} onClick={onBlackout}>{blackout ? "Restore rig" : "Blackout"}</button><label className="desk-seek">{Math.floor(time / 60)}:{String(Math.floor(time % 60)).padStart(2,"0")}<input aria-label="Show playhead" disabled={external} type="range" min={0} max={duration || 1} step={.01} value={duration ? time : 0} onChange={(event) => onSeek(Number(event.target.value))} /><span>{duration ? `${Math.floor(duration / 60)}:${String(Math.floor(duration % 60)).padStart(2,"0")}` : "—"}</span></label></div>
    <nav aria-label="Console pages" className="desk-tabs"><button className={`${pad} desk-monitor-toggle`} aria-pressed={monitor} onClick={()=>setMonitor(!monitor)}>Stage monitor {monitor?"on":"off"}</button>{["Lasers", "Lighting", "Visuals", "Stage"].map((name) => <button key={name} className={pad} aria-pressed={view === name} onClick={() => setView(name)}>{name}</button>)}</nav>
    <div className="desk-body"><div className={`desk-workspace desk-view-${view.toLowerCase()}`}>
      {(view === "Lasers") && <ControlBank bank={lasers} name="Lasers"/>}
      {(view === "Lighting") && <ControlBank bank={lights} name="Lighting"/>}
      {(view === "Visuals") && <section className="desk-bank desk-visuals" aria-label="Visual bank"><header className="desk-bank-heading"><h2>Visuals</h2><div role="group" aria-label="Visual control pages">{["Clips","Looks","Controls"].map(page=><button key={page} className={pad} aria-pressed={visualPage===page} onClick={()=>setVisualPage(page)}>{page}</button>)}</div></header>{visualPage==="Looks"?<div className="desk-bank-page">{visualLooks}</div>:visualPage==="Controls"?<PagedControls label="Visual controls">{visualControls}</PagedControls>:<div className="desk-clip-browser"><input className="desk-clip-search" type="search" aria-label="Search VFX clips" placeholder="Search clips…" value={clipSearch} onChange={event=>{setClipSearch(event.target.value);setVideoPage(0);}}/><label className="desk-select">Collection<select aria-label="VFX collection" value={pack} onChange={(event) => { setPack(event.target.value); setVideoPage(0); }}><option>All packs</option>{[...new Set(visuals.map((item) => item.group))].map((group) => <option key={group}>{group}</option>)}</select></label><div className="desk-inline"><button className={pad} aria-pressed={visual === "auto"} onClick={() => onVisual("auto")}>Music auto</button><button className={pad} aria-pressed={visual === "trippy"} onClick={() => onVisual("trippy")}>KETAMIND show</button><button className={pad} aria-pressed={visual === "generative"} onClick={() => onVisual("generative")}>Generative</button><button className={pad} aria-pressed={visual === "vj-pack"} onClick={() => onVisual("vj-pack")}>Video auto</button></div><div className="desk-clips">{!clips.length&&<p className="desk-hint">No clips match. Try another collection or search.</p>}{clips.slice(videoPage * 12, videoPage * 12 + 12).map((clip) => <button key={clip.src} className={pad} aria-label={`Play VFX ${clip.label}`} aria-pressed={visual === clip.src} onClick={() => onVisual(clip.src)}><ClipPreview src={clip.src} poster={clip.poster}/><small>{clip.label}</small></button>)}</div><div className="desk-inline"><button className={pad} disabled={videoPage === 0} onClick={() => setVideoPage(videoPage - 1)}>‹ Clips</button><span>{videoPage + 1}/{pageCount}</span><button className={pad} disabled={videoPage + 1 >= pageCount} onClick={() => setVideoPage(videoPage + 1)}>Clips ›</button><button className={pad} aria-pressed={fit === "fit"} onClick={() => onFit("fit")}>Fit</button><button className={pad} aria-pressed={fit === "fill"} onClick={() => onFit("fill")}>Fill</button></div></div>}</section>}
      {view === "Stage" && <section className="desk-bank desk-setup" aria-label="Stage setup"><h2>STAGE & ATMOSPHERE</h2><PagedControls label="Stage setup">{setup}</PagedControls></section>}
    </div>
    <section className="desk-stage-monitor" aria-label="Live stage monitor"><div className="desk-monitor-title"><span>LIVE STAGE</span><small>{playing?"LIVE":"READY"} · {view}</small></div><div className="desk-monitor-canvas">{monitor?preview:<div className="desk-stage-message" role="status"><p>Stage preview is paused</p><button className={pad} onClick={()=>setMonitor(true)}>Resume stage preview</button></div>}{monitor&&outputNotice&&<div className="desk-output-notice" role="status"><span>{outputNotice}</span><button className={pad} onClick={onRestoreOutput}>Restore stage</button></div>}</div><button className={pad} onClick={onFocus}>Open / focus full stage ↗</button><output className="desk-monitor-caption">{visualLabel || visuals.find(clip=>clip.src===visual)?.label || (visual==='auto'?'Music-directed show':visual==='generative'?'Generative visuals':visual==='adaptive'||visual==='trippy'?'KETAMIND continuous show':'Video auto')}</output></section>
    {view==='Lasers'?<div className="desk-sidecar"><ControlBank bank={lights} name="Lighting"/></div>:view==='Lighting'?<div className="desk-sidecar"><ControlBank bank={lasers} name="Lasers"/></div>:view==='Visuals'?<section className="desk-bank desk-sidecar desk-visual-adjustments" aria-label="Live visual adjustments"><header className="desk-bank-heading"><h2>Live adjustments</h2></header><PagedControls label="Visual controls">{visualControls}</PagedControls></section>:view==='Stage'?<section className="desk-bank desk-sidecar" aria-label="Quick rig controls"><header className="desk-bank-heading"><h2>Quick rig controls</h2></header>{lasers.quick}<Palette name="Laser colors" value={lasers.colors} onChange={lasers.onColors}/>{lights.quick}<Palette name="Lighting colors" value={lights.colors} onChange={lights.onColors}/></section>:null}</div>
    <footer className="desk-masters" aria-label="Output faders">{faders}</footer>
  </aside>;
}
