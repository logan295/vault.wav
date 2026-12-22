"use client";
import "./track-detail-responsive.css";

import { useEffect, useRef, useState } from "react";
import { Pause, Play, ListPlus, X, Music2,Maximize2,Minimize2,Info } from "lucide-react";
import {TrackWaveformPlayer} from "./track-waveform-player";
import {TrackPlaylistPicker} from "./track-playlist-picker";
import { TrackArtwork } from "@/components/track-artwork";
import type { LocalTrack } from "@/lib/local-audio/types";
import { audioQuality } from "@/lib/local-audio/format";

export function TrackDetailPanel({track,onClose,onPlay,playing,onQueue,docked=false}:{docked?:boolean;track:LocalTrack;onClose:()=>void;onPlay:()=>void;playing:boolean;onQueue:()=>void}) {
  const close=useRef<HTMLButtonElement>(null);
  const [queued,setQueued]=useState(false);
  const [expanded,setExpanded]=useState(true);
  const [infoOpen,setInfoOpen]=useState(false);
  useEffect(()=>{const prior=document.activeElement;if(!docked)close.current?.focus();const escape=(e:KeyboardEvent)=>{if(e.key==="Escape"&&!e.defaultPrevented&&!document.querySelector('[role="dialog"],dialog[open],[data-slot="dropdown-menu-content"][data-open],[data-slot="track-playlist-popup"][data-open]'))onClose();};window.addEventListener("keydown",escape);return()=>{window.removeEventListener("keydown",escape);if(prior instanceof HTMLElement&&prior.isConnected)prior.focus();};},[onClose,docked]);
  const seconds=Math.round(track.durationSecs||0);
  return <aside data-docked={docked} data-info-open={infoOpen} data-expanded={expanded} className="track-detail-panel fixed right-2 top-2 bottom-[96px] z-[150] flex w-[min(370px,calc(100vw-16px))] flex-col overflow-hidden rounded-xl border border-white/10 bg-[#121212] text-white shadow-2xl" aria-label="Track details">
    <header className="flex shrink-0 items-center justify-between px-5 py-4"><span className="text-sm font-semibold text-white/70">Your music</span><div className="ml-auto mr-2"><TrackPlaylistPicker track={track} compact/></div>{docked?<button aria-label={infoOpen?"Hide track information":"Show track information"} aria-expanded={infoOpen} onClick={()=>setInfoOpen(!infoOpen)} className="grid size-9 place-items-center rounded-full hover:bg-white/10"><Info size={18}/></button>:<button onClick={()=>setExpanded(!expanded)} aria-label={expanded?"Compact track player":"Expand track player"} aria-pressed={expanded} className="grid size-9 place-items-center rounded-full hover:bg-white/10">{expanded?<Minimize2 size={18}/>:<Maximize2 size={18}/>}</button>}<button ref={close} onClick={onClose} aria-label="Close track details" className="grid size-9 place-items-center rounded-full hover:bg-white/10"><X size={20}/></button></header>
    <div className="track-detail-scroll overflow-y-auto px-5 pb-6"><div className="track-showcase"><div className="track-showcase-art"><TrackArtwork track={track} className="aspect-square w-full rounded-lg shadow-xl"/></div><div className="track-showcase-main"><h2 className="mt-5 text-2xl leading-tight font-bold tracking-tight">{track.title}</h2><p className="mt-2 text-base text-white/60">{track.artist||"Unknown artist"}</p>
      <div className="my-5 flex items-center gap-3"><button onClick={onPlay} disabled={!track.available} aria-label={playing?"Pause track":"Play track"} className="grid size-14 place-items-center rounded-full bg-[#1db954] text-black transition-transform hover:scale-105 active:scale-95 disabled:opacity-40">{playing?<Pause fill="currentColor" size={24}/>:<Play fill="currentColor" size={24}/>}</button><button onClick={()=>{onQueue();setQueued(true);}} className="inline-flex min-h-11 items-center gap-2 rounded-full border border-white/25 px-4 text-sm font-semibold hover:border-white"><ListPlus size={18}/>Add to queue</button></div><p role="status" className="text-sm text-[#1db954]">{queued?"Added to your queue":""}</p>
      <TrackWaveformPlayer key={track.id} track={track}/></div></div><div hidden={docked&&!infoOpen} className="track-detail-extras">{(!docked||infoOpen)&&<TrackPlaylistPicker track={track} inline/>}
      <section className="mt-4 rounded-lg bg-white/5 p-4"><h3 className="mb-4 flex items-center gap-2 font-semibold"><Music2 size={18}/>About this track</h3><dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-3 text-sm">{[["Album",track.album||"—"],["Duration",`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`],["BPM",track.bpm||"Not analyzed"],["Key",track.musicalKey||"Not analyzed"],["Audio",audioQuality(track)],["Source",track.sourceName],["Status",track.available?"Connected":"Drive offline"]].map(([label,value])=><div className="contents" key={label}><dt className="text-white/50">{label}</dt><dd className="min-w-0 break-words">{value}</dd></div>)}</dl></section>
      <p className="mt-5 break-words text-xs leading-relaxed text-white/40">{track.relativePath}</p>{track.soundcloudUrl&&<a className="mt-3 inline-block text-sm text-[#1db954] hover:underline" href={track.soundcloudUrl} target="_blank" rel="noopener noreferrer">View on SoundCloud ↗</a>}
    </div></div>
  </aside>;
}
