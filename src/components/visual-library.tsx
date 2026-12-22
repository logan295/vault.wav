"use client";

import {useEffect,useMemo,useRef,useState} from "react";
import {Check,LayoutGrid,Search,X} from "lucide-react";
import {ROCKS_ALT,ROCKS_AUTO,ROCKS_LOOKS,ROCKS_SCULPTURES} from "@/lib/vfx/red-rocks";
import {LOGO_BEATS,LOGO_AUTO,logoId,NEON_AUTO,NEON_OFFSET,LOGO_LOOKS} from "@/lib/vfx/ketamind-logos";
import {INFINITE_AUTO,INFINITE_COUNT,MIRAGE_AUTO,MIRAGE,MIRAGE_BEATS} from "@/lib/vfx/mirage";
import {STUDIO_LOOKS} from "@/lib/vfx/studio-shader";
import {CONCERT_LOOKS,TRIPPY_LOOPS} from "@/lib/vfx/trippy-show";
import type {VfxClip} from "@/lib/vfx/types";
import "./visual-library.css";

export type VisualChoice =
  | {kind:"motif"|"studio"; index:number}
  | {kind:"clip"; clip:VfxClip; archive:boolean}
  | {kind:"mix"};
type Tile={id:string; title:string; category:string; group:string; poster:string; choice:VisualChoice};
const motif=(index:number,title:string,category:string,group:string):Tile=>({
  id:"motif:"+index,title,category,group,poster:"/vfx/showcase/motif-"+index+".jpg",choice:{kind:"motif",index}
});
const builtins:Tile[]=[
  motif(-1,"Song sync","Auto","Song direction"),
  motif(INFINITE_AUTO,"Infinite Auto","Auto","Red Rocks · 4K · "+INFINITE_COUNT+" looks"),
  motif(MIRAGE_AUTO,"Mirage · Auto","Auto",MIRAGE.length+" scenes · "+MIRAGE_BEATS+" beats each"),
  motif(NEON_AUTO,"Neon Wilds · Auto","Auto","8 creatures · 128 beats each"),
  motif(LOGO_AUTO,"Ketamind · Auto","Auto",LOGO_LOOKS.length+" looks · "+LOGO_BEATS+" beats each"),
  motif(ROCKS_AUTO,"Red Rocks · Auto","Auto","12 rotating sculptures"),
  {id:"auto",title:"Curated mix",category:"Auto",group:"Video on drops",poster:"/vj-loops/thumbs/mantissa-064.jpg",choice:{kind:"mix"}},
  ...MIRAGE.map(({title},i)=>motif(MIRAGE_AUTO+1+i,title,"Mirage","Kinetic sculpture")),
  ...LOGO_LOOKS.map((name,i)=>motif(logoId(i),name,"Ketamind",i>=NEON_OFFSET?"Neon Wilds / Ketamind":"KETAMIND / Live logo")),
  ...ROCKS_LOOKS.map(({name},i)=>motif(ROCKS_AUTO+1+i,name,"Red Rocks","3D sculpture")),
  ...ROCKS_SCULPTURES.map((name,i)=>motif(ROCKS_ALT+i,name,"Red Rocks","3D sculpture")),
  ...CONCERT_LOOKS.map((name,i)=>motif(TRIPPY_LOOPS.length+i,name,"Concert","Concert artwork")),
  ...TRIPPY_LOOPS.map((name,i)=>motif(i,name,"Originals","Live shader")),
  ...STUDIO_LOOKS.map((title,index):Tile=>({id:"studio:"+index,title,category:"Studio",group:"Studio shader",
    poster:"/vfx/showcase/studio-"+index+".jpg",choice:{kind:"studio",index}}))
];
// Interleave the live families. Do not auto-play imported or archived clips.
const groups=["Ketamind","Mirage","Red Rocks","Concert","Studio","Originals"].map(category=>builtins.filter(t=>t.category===category));
export const tourLooks=Array.from({length:Math.max(...groups.map(g=>g.length))},(_,i)=>groups.flatMap(g=>g[i]?[g[i]]:[])).flat();
const video=(clip:VfxClip,archive:boolean):Tile=>({
  id:clip.src,title:clip.label,category:archive?"Archive":clip.src.startsWith("/api/")?"Imports":"Videos",
  group:clip.group,poster:clip.poster,choice:{kind:"clip",clip,archive}
});
const names=new Map(builtins.map(t=>[t.id,t.title]));
export function visualName(id:string,clips:VfxClip[],archived:VfxClip|null){
  if(id==="motif:-1") return "";
  return names.get(id)??(archived?.src===id?archived.label:clips.find(c=>c.src===id)?.label);
}

export function VisualLibrary({clips,active,onChoose,onStage,onTour}:{
  clips:VfxClip[];active:string;onChoose:(choice:VisualChoice)=>void;onStage:boolean;onTour? :()=>void
}){
  const dialog=useRef<HTMLDialogElement>(null);
  const grid=useRef<HTMLDivElement>(null);
  const [open,setOpen]=useState(false);
  const [query,setQuery]=useState("");
  const [category,setCategory]=useState("All");
  const [archive,setArchive]=useState<VfxClip[]>([]);
  const [error,setError]=useState(false);
  useEffect(()=>{
    if(!open)return;
    const abort=new AbortController();
    fetch("/api/local/vfx?archive=1",{signal:abort.signal,cache:"no-store"})
      .then(r=>r.ok?r.json():Promise.reject())
      .then(data=>{if(!abort.signal.aborted){setArchive(data.clips);setError(false);}})
      .catch(()=>{if(!abort.signal.aborted)setError(true);});
    return ()=>abort.abort();
  },[open]);
  const items=useMemo(()=>open?[...builtins,...clips.map(c=>video(c,false)),...archive.map(c=>video(c,true))]:[],[open,clips,archive]);
  const counts=new Map<string,number>();
  for(const t of items)counts.set(t.category,(counts.get(t.category)??0)+1);
  const visible=items.filter(t=>(category==="All"?t.category!=="Archive":category===t.category)
    &&(t.title+" "+t.group+" "+t.category).toLowerCase().includes(query.trim().toLowerCase()));
  return <>
    <button type="button" className="visual-launch" aria-label="Visual library" aria-haspopup="dialog"
      onClick={()=>{setOpen(true);dialog.current?.showModal();}}>
      <LayoutGrid size={16}/><span>Visual library</span>
    </button>
    <dialog className="visual-shelf" ref={dialog} aria-labelledby="visual-title" onClose={()=>setOpen(false)}
      onClick={e=>{if(e.target===dialog.current)dialog.current.close();}} onKeyDown={e=>e.stopPropagation()}>
      {open&&<div className="shelf-body">
        <header>
          <div><h2 id="visual-title">Visual library</h2>
            <p>{onStage?"Selecting a visual changes the stage immediately.":"Select a visual to try it on the stage."}</p>
          </div>
          {onTour&&<button type="button" className="shelf-tour" title={`Silent tour through all 13 venues and ${tourLooks.length} live visuals`} onClick={()=>{onTour();dialog.current?.close();}}>Tour stages</button>}
          <label><Search size={16}/><input type="search" autoFocus placeholder="Search visuals" aria-label="Search visuals" value={query}
            onChange={e=>{setQuery(e.target.value);grid.current?.scrollTo(0,0);}}/></label>
          <button type="button" className="shelf-close" aria-label="Close visual library" onClick={()=>dialog.current?.close()}><X size={18}/></button>
        </header>
        <nav aria-label="Visual categories">
          {["All","Auto","Ketamind","Mirage","Red Rocks","Concert","Originals","Studio","Videos","Imports","Archive"].map(c=>{
            const count=c==="All"?items.length-archive.length:counts.get(c)??0;
            if(!count&&!(c==="Archive"&&error))return null;
            return <button type="button" key={c} aria-pressed={category===c}
              onClick={()=>{setCategory(c);setQuery("");grid.current?.scrollTo(0,0);}}>{c}<small>{count}</small></button>;
          })}
        </nav>
        {category==="Archive"&&<p className="shelf-note">{error?"Could not read the local archive.":"On this Mac only · These clips play only when selected."}</p>}
        <div className="shelf-grid" ref={grid}>
          {visible.map(t=><button key={t.id} type="button" className="shelf-tile" data-choice={t.id} title={t.title}
            aria-pressed={active===t.id} onClick={()=>{onChoose(t.choice);dialog.current?.close();}}>
            {/* Local posters only. Video decoders and live shaders mount on selection. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={t.poster} loading="lazy" decoding="async" alt=""/>
            {active===t.id&&<i><Check size={15}/></i>}
            <strong>{t.title}</strong><small>{t.group}</small>
          </button>)}
          {!visible.length&&<p role="status">No matches in {category}. Try a different name or category.</p>}
        </div>
      </div>}
    </dialog>
  </>;
}
