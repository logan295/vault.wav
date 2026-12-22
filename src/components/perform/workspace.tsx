"use client";
import "./rekordbox.css";
import "./perform-polish.css";
import "./track-browser.css";
import "./console.css";
import {FullMixSurface} from "./full-mix";
import {A9FxPanel} from "./a9-fx-panel";
import { DeckAlignment } from "./deck-alignment";
import { WompBrand } from "../womp-brand";
import { TrackArtwork } from "@/components/track-artwork";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Headphones,
  LockKeyhole,
  Music2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Square,
  Volume2,
  X,
} from "lucide-react";
import { PerformEngine, type DeckSettings } from "@/lib/perform/engine";
import type { LocalTrack } from "@/lib/local-audio/types";
import { useLocalPlaybackControls } from "@/components/local-playback-provider";
import { HardwarePanel } from "./hardware-panel";
import { MixingWaveforms } from "./mix-waveforms";
import { PerformanceBrowser } from "./track-browser";
import { ResizeHandle } from "./resize-handle";

import { CueAnalysisPanel } from "./cue-analysis-settings";
import {PhraseStrip} from "./phrase-strip";
import { DeckWaveform, TrackPreparation } from "./waveform";
import { CueButton, HotPads, Jog, DjExtras } from "./dj-controls";
const COLORS = ["#f3c65e", "#81bbf4", "#bc9cf0", "#71d9a5"];
const time = (value: number) =>
  `${Math.floor(value / 60)}:${String(Math.floor(value % 60)).padStart(2, "0")}`;
const deckTime=(v:number)=>time(v)+"."+Math.floor(v*10)%10;
function Knob({
  label,
  value,
  min,
  max,
  step = 0.1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
}) {
  const gesture=useRef<{x:number;y:number;value:number}|null>(null);
  const percent = (value - min) / (max - min);
  return (
    <label className="perform-knob">
      <span
        className="perform-knob-face"
        title={`${label}: drag up/right to increase, down/left to decrease · Shift for fine adjustment · double-click to reset`}
        onPointerDown={event=>{if(event.button!==0)return;event.preventDefault();gesture.current={x:event.clientX,y:event.clientY,value};event.currentTarget.setPointerCapture(event.pointerId);}}
        onPointerMove={event=>{const g=gesture.current;if(!g)return;const delta=(event.clientX-g.x+g.y-event.clientY)*(event.shiftKey?.2:1);const next=Math.round((g.value+delta*(max-min)/180)/step)*step;onChange(Math.max(min,Math.min(max,next)));}}
        onPointerUp={()=>{gesture.current=null;}}
        onPointerCancel={()=>{gesture.current=null;}}
        onLostPointerCapture={()=>{gesture.current=null;}}
        onDoubleClick={()=>onChange(Math.max(min,Math.min(max,0)))}
        style={{
          "--knob-sweep": `${percent * 270}deg`,
          background: `conic-gradient(from 225deg,#378bd3 ${percent * 270}deg,#4c5054 0deg, #4c5054 270deg,transparent 270deg)`,
        } as React.CSSProperties}
      >
        <i style={{ transform: `rotate(${-135 + percent * 270}deg)` }} />
        <input
          aria-label={label}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </span>
      <span>{label}</span>
      <output>{Math.round(value * 10) / 10}</output>
    </label>
  );
}
function ChannelMeter({
  engine,
  index,
}: {
  engine: PerformEngine;
  index: number;
}) {
  const ref=useRef<HTMLMeterElement>(null);
  useEffect(()=>{
    const samples=new Float32Array(256);let frame=0,last=0,lastLabel=0;
    const paint=(now:number)=>{if(now-last>=30&&ref.current){last=now;engine.channels[index].meter.getFloatTimeDomainData(samples);let peak=0;for(const sample of samples)peak=Math.max(peak,Math.abs(sample));const db=Math.max(-60,20*Math.log10(Math.max(.0001,peak)));ref.current.value=db;if(now-lastLabel>300){lastLabel=now;ref.current.title=`${db.toFixed(1)} dBFS`;}}frame=requestAnimationFrame(paint);};
    frame=requestAnimationFrame(paint);return()=>cancelAnimationFrame(frame);
  },[engine,index]);
  return <meter ref={ref} className="dj-vu" aria-label={`Channel ${index+1} output meter`} min={-60} max={0} low={-30} high={-6} optimum={-12}/>;
}

function Mixer({ index, engine }: { index: number; engine: PerformEngine }) {
  const deck = engine.decks[index],
    s = deck.settings;
  const set = (changes: Partial<DeckSettings>) => engine.set(index, changes);
  return (
    <section
      className="perform-mixer"
      aria-label={`Channel ${index + 1} mixer`}
    >
      <h3>Channel {index + 1}</h3>
      <div className="dj-channel-fader">
        <label>
          LEVEL
          <input
            aria-label={`Channel ${index + 1} level`}
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={s.level}
            onChange={(e) => set({ level: Number(e.target.value) })}
          />
          <output>{Math.round(s.level * 100)}%</output>
        </label>
        <ChannelMeter engine={engine} index={index} />
      </div>
      <div className="perform-knob-row">
        <Knob
          label={`Trim ${index + 1}`}
          value={s.trim}
          min={-12}
          max={6}
          onChange={(trim) => set({ trim })}
        />
        <Knob
          label={`Filter ${index + 1}`}
          value={s.filter}
          min={-1}
          max={1}
          step={0.01}
          onChange={(filter) => set({ filter })}
        />
      </div>
      <div className="perform-knob-row">
        {(["low", "mid", "high"] as const).map((band) => (
          <Knob
            key={band}
            label={`${band.toUpperCase()} ${index + 1}`}
            value={s[band]}
            min={-24}
            max={6}
            onChange={(value) => set({ [band]: value })}
          />
        ))}
      </div>
      <div className="perform-buttons">
        <button aria-label={`Headphone cue channel ${index + 1}`} aria-pressed={s.headphoneCue} onClick={() => set({headphoneCue:!s.headphoneCue})}><Headphones size={14}/> CUE</button>
        <button aria-pressed={s.muted} onClick={() => set({ muted: !s.muted })}>
          Mute
        </button>
        <button aria-pressed={s.solo} onClick={() => set({ solo: !s.solo })}>
          Solo
        </button>
      </div>
      <div className="dj-echo">
        <label>
          Echo
          <input
            aria-label={`Channel ${index + 1} echo amount`}
            type="range"
            min={0}
            max={0.7}
            step={0.01}
            value={s.echo}
            onChange={(e) => set({ echo: Number(e.target.value) })}
          />
        </label>
        <select
          aria-label={`Channel ${index + 1} echo beat length`}
          value={s.echoBeats}
          onChange={(e) => set({ echoBeats: Number(e.target.value) })}
        >
          {[0.25, 0.5, 1].map((n) => (
            <option key={n} value={n}>
              {n} beat
            </option>
          ))}
        </select>
      </div>
      <p className="perform-routing">
        <Volume2 size={12} /> Master stereo
      </p>
    </section>
  );
}
function ReferenceMixer({index,engine}:{index:number;engine:PerformEngine}){
 const s=engine.decks[index].settings;
 return <section className="rb-channel" aria-label={`Channel ${index+1} mixer`}>
  <h3>{index+1}</h3>
  {(['trim','high','mid','low'] as const).map(band=><Knob key={band} label={`${band.toUpperCase()} ${index+1}`} value={s[band]} min={band==='trim'?-12:-24} max={6} onChange={value=>engine.set(index,{[band]:value})}/>)}
  <ChannelMeter engine={engine} index={index}/>
  <button className="rb-channel-cue" aria-label={`Headphone cue channel ${index+1}`} aria-pressed={s.headphoneCue} onClick={()=>engine.set(index,{headphoneCue:!s.headphoneCue})}>CUE</button>
  <input className="rb-level" aria-label={`Channel ${index+1} level`} type="range" min={0} max={1} step={.01} value={s.level} onChange={e=>engine.set(index,{level:Number(e.target.value)})}/>
 </section>;
}
function ReferenceEffects({engine}:{engine:PerformEngine}){
 return <section className="rb-effects" aria-label="Deck effects and color filters">{[0,1].map(i=>{const s=engine.decks[i].settings;return <div key={i}><b>FX {i+1}</b><button aria-pressed={s.echo>0} onClick={()=>engine.set(i,{echo:s.echo?0:.3})}>ECHO</button><input aria-label={`Deck ${i+1} echo amount`} type="range" min={0} max={.7} step={.01} value={s.echo} onChange={e=>engine.set(i,{echo:Number(e.target.value)})}/><select aria-label={`Deck ${i+1} echo time`} value={s.echoBeats} onChange={e=>engine.set(i,{echoBeats:Number(e.target.value)})}>{[.25,.5,1].map(n=><option value={n} key={n}>{n} beat</option>)}</select><span>CFX</span><Knob label={`Filter ${i+1}`} value={s.filter} min={-1} max={1} step={.01} onChange={filter=>engine.set(i,{filter})}/><button aria-label={`Reset deck ${i+1} filter`} onClick={()=>engine.set(i,{filter:0})}>FILTER</button></div>;})}</section>;
}
function ReferenceDeck({index,engine,selected,onSelect,load}:{index:number;engine:PerformEngine;selected:boolean;onSelect:()=>void;load:(index:number,id:string)=>void}){
 const d=engine.decks[index],s=d.settings;
 return <section className={`perform-deck rb-deck ${selected?'selected':''}`} aria-label={`Deck ${index+1}`} onPointerDown={onSelect} onDragOver={e=>{if(e.dataTransfer.types.includes('application/x-womp-track'))e.preventDefault();}} onDrop={e=>{e.preventDefault();const id=e.dataTransfer.getData('application/x-womp-track');if(id)load(index,id);}}>
  <header className="rb-deck-header"><b>{index+1}</b>{d.track?<TrackArtwork track={d.track} className="rb-artwork"/>:<div className="rb-artwork rb-artwork-empty"/>}<div className="rb-track-meta"><strong>{d.track?.title||`Load Deck ${index+1}`}</strong><small>{d.track?.artist||d.track?.sourceName||'Choose a track below'} <span>{d.track?.bpm||'—'} {d.track?.musicalKey||''}</span></small></div><button className="double-track" disabled={!engine.decks[1-index].buffer||engine.decks[1-index].pending||(engine.loadLock&&d.playing)} title="Instant Doubles · copy the other deck at its current position" onClick={()=>engine.instantDouble(index)}>Double {2-index} → {index+1}</button><div className="rb-times"><b>−{deckTime(Math.max(0,(d.buffer?.duration||0)-engine.position(index)))}</b><small>{deckTime(engine.position(index))}</small></div><div className="rb-sync"><button disabled={!d.buffer} onClick={()=>engine.keySync(index)}>KEY SYNC</button><button aria-pressed={s.sync} disabled={!d.track?.bpm||engine.clock.owner===index} onClick={()=>s.sync?engine.set(index,{sync:false}):engine.beatSync(index)}>BEAT SYNC</button><button aria-pressed={engine.clock.owner===index} disabled={!d.buffer||engine.clock.locked} onClick={()=>engine.setOwner(index)}>MASTER</button></div></header>
  <div className="phrase-overview"><DeckWaveform compact deck={d} engine={engine} index={index}/><PhraseStrip engine={engine} index={index}/></div>
  <DeckAlignment engine={engine} index={index}/>
  <div className="rb-deck-body"><HotPads engine={engine} index={index}/><div className="rb-deck-transport"><CueButton engine={engine} index={index}/><button className="rb-play" disabled={!d.buffer} aria-label={`${d.playing?'Pause':'Play'} deck ${index+1}`} onClick={()=>engine.toggle(index)}>{d.playing?<Pause size={15}/>:<Play size={15}/>}</button><button aria-pressed={s.keyLock} onClick={()=>engine.set(index,{keyLock:!s.keyLock})}>MT</button></div><Jog engine={engine} index={index}/></div>
  <div className="rb-deck-footer"><DjExtras engine={engine} index={index}/><TrackPreparation engine={engine} index={index}/></div>
 </section>;
}
function DeckPanel({
  index,
  engine,
  selected,
  onSelect,
  load,
  dj = false,
}: {
  index: number;
  engine: PerformEngine;
  selected: boolean;
  onSelect: () => void;
  load: (index: number, id: string) => void;
  dj?: boolean;
}) {
  if(dj)return <ReferenceDeck index={index} engine={engine} selected={selected} onSelect={onSelect} load={load}/>;
  const d = engine.decks[index],
    now = engine.context.currentTime,
    playing = d.playing && now >= d.startedAt,
    remaining = (d.buffer?.duration || 0) - engine.position(index);

  return (
    <section
      className={`perform-deck ${selected ? "selected" : ""}`}
      style={{ "--deck-color": COLORS[index] } as React.CSSProperties}
      onPointerDown={onSelect}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("application/x-womp-track"))
          e.preventDefault();
      }}
      onDrop={(e) => {
        e.preventDefault();
        const id = e.dataTransfer.getData("application/x-womp-track");
        if (id) load(index, id);
      }}
      aria-label={`Deck ${index + 1}`}
    >
      <header>
        <b className="perform-deck-number">{index + 1}</b>
        <div className="perform-deck-title">
          <strong>{d.track?.title || `Deck ${index + 1}`}</strong>
          <span>
            {d.track?.artist || d.track?.sourceName || "No track loaded"}
          </span>
        </div>
        <span className="perform-time">{time(Math.max(0, remaining))}</span>
        <button
          onClick={() => engine.eject(index)}
          disabled={!d.track}
          aria-label={`Eject deck ${index + 1}`}
        >
          <X size={15} />
        </button>
      </header>
      <div className="perform-deck-meta">
        <button
          aria-pressed={d.settings.sync}
          disabled={engine.clock.owner === index || !d.track?.bpm}
          onClick={() => engine.beatSync(index)}
        >
          Beat sync
        </button>
        {d.settings.sync && (
          <button
            aria-label={`Deck ${index + 1} unlink tempo`}
            onClick={() => engine.set(index, { sync: false })}
          >
            Unlink
          </button>
        )}
        <button
          aria-pressed={engine.clock.owner === index}
          disabled={engine.clock.locked || !d.buffer}
          onClick={() =>
            engine.setOwner(engine.clock.owner === index ? "header" : index)
          }
        >
          Master
        </button>
        <span>
          {d.track?.bpm || "—"} →{" "}
          <b>
            {(
              (d.track?.bpm || engine.clock.bpm) * engine.desiredRate(index)
            ).toFixed(1)}
          </b>{" "}
          BPM
        </span>
        <span>
          {d.track?.musicalKey || "—"}
          {d.settings.keyShift !== 0
            ? ` (${d.settings.keyShift > 0 ? "+" : ""}${d.settings.keyShift})`
            : ""}
        </span>
        <button
          aria-pressed={d.settings.keyLock}
          onClick={() => engine.set(index, { keyLock: !d.settings.keyLock })}
        >
          MT
        </button>
        <button disabled={!d.buffer} onClick={() => engine.keySync(index)}>
          Key sync
        </button>
        <span className="ml-auto">
          {d.playing && d.status === "Queued"
            ? playing
              ? "Playing"
              : "Launch pending"
            : d.status}
        </span>
      </div>
      <DeckWaveform compact={dj} deck={d} engine={engine} index={index} />
      <TrackPreparation engine={engine} index={index} />
      <div className={dj ? "dj-deck-surface" : ""}>
        {dj && <Jog engine={engine} index={index} />}
        <HotPads engine={engine} index={index} />
      </div>
      <div className="perform-transport">
        <button
          className="perform-go"
          disabled={!d.buffer}
          aria-label={`${d.playing ? "Pause" : "Play"} deck ${index + 1}`}
          onClick={() => engine.toggle(index)}
        >
          {d.playing ? (
            <Pause size={17} fill="currentColor" />
          ) : (
            <Play size={17} fill="currentColor" />
          )}
        </button>
        <CueButton engine={engine} index={index} />
        <button
          aria-label={`Analyze deck ${index + 1}`}
          disabled={!d.buffer || d.status.startsWith("Analyzing")}
          onClick={() => void engine.analyze(index)}
        >
          Analyze
        </button>
        <button disabled={!d.buffer} onClick={() => engine.setCue(index)}>
          Set cue
        </button>
        {!dj && <>
        <button
          disabled={!d.buffer}
          aria-pressed={d.settings.loop}
          onClick={() => engine.set(index, { loop: !d.settings.loop })}
        >
          <RotateCcw size={13} /> Loop
        </button>
        <select
          aria-label={`Deck ${index + 1} loop bars`}
          value={d.settings.loopBars}
          onChange={(e) =>
            engine.set(index, { loopBars: Number(e.target.value) })
          }
        >
          {[1, 2, 4, 8, 16, 32, 64].map((n) => (
            <option key={n} value={n}>
              {n} bars
            </option>
          ))}
        </select>
        </>}
        <label className="perform-pitch">
          Pitch
          <input
            aria-label={`Deck ${index + 1} pitch`}
            disabled={d.settings.sync}
            type="range"
            min={-16}
            max={16}
            step={0.01}
            value={d.settings.pitch}
            onChange={(e) =>
              engine.set(index, { pitch: Number(e.target.value) })
            }
          />
        </label>
      </div>
      {dj && <DjExtras engine={engine} index={index} />}
    </section>
  );
}
export function PerformWorkspace() {
  const { pause } = useLocalPlaybackControls();
  const [engine, setEngine] = useState<PerformEngine | null>(null),
    [, render] = useState(0);
  const [focus,setFocus]=useState(false);
  const [effects,setEffects]=useState(false);
  const [align,setAlign]=useState(false);
  const [tracks, setTracks] = useState<LocalTrack[]>([]),
    [selected, setSelected] = useState(0),
    [mode, setMode] = useState("dj"),
    [master, setMaster] = useState(0.6),
    [message, setMessage] = useState(""),
    [saved, setSaved] = useState(false),
    [mixerWidth, setMixerWidth] = useState(132);
  const engineRef = useRef<PerformEngine | null>(null);
  const redraw = useCallback(() => render((n) => n + 1), []);
  useEffect(() => {
    pause();
    let revision = 0;
    const refreshTracks = async () => {
      const request = ++revision;
      try {
        const response = await fetch("/api/local/tracks", { cache: "no-store" });
        if (!response.ok) throw new Error();
        const body = await response.json();
        if (request === revision) setTracks(body.tracks);
      } catch {
        if (request === revision) setMessage("Could not load the USB library.");
      }
    };
    void refreshTracks();
    window.addEventListener("womp-usb-changed", refreshTracks);
    return () => {
      revision++;
      window.removeEventListener("womp-usb-changed", refreshTracks);
      const e = engineRef.current;
      engineRef.current = null;
      if (e) void e.close();
    };
  }, [pause]);
  useEffect(() => {
    if (!engine) return;
    let frame = 0,
      last = 0;
    const tick = (now: number) => {
      if (now - last > (engine.decks.some(d=>d.playing) ? 65 : 240)) {
        last = now;
        redraw();
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [engine, redraw]);
  async function start() {
    if (engineRef.current) return;
    try {
      const e = new PerformEngine(redraw);
      engineRef.current = e;
      await e.context.resume();
      await e.initialize();
      setEngine(e);
      e.setDjMode(mode === "dj");
      e.setFullMixMode(mode === "fullmix");
      const width = Number(localStorage.getItem("womp-dj-mixer-width"));
      if (width) setMixerWidth(Math.max(120, Math.min(210, width)));
    } catch {
      const failed = engineRef.current;
      engineRef.current = null;
      if (failed) await failed.close();
      setMessage(
        "Could not initialize pitch processing. Reload Perform and try again.",
      );
    }
  }
  const load = useCallback((index: number, id: string) => {
    if(engine?.loadLock && engine.decks[index].playing){setMessage(`Deck ${index+1} locked · pause before loading`);return;}
    const track = tracks.find((t) => t.id === id);
    if (track && engine) {setMessage("");void engine.load(index, track);}
  }, [tracks,engine]);
  const saveState = useCallback(() => {
    if (!engine) return;
    try {
      localStorage.setItem(
        "womp-perform-state-v1",
        JSON.stringify({
          version: 1,
          bpm: engine.clock.bpm,
          locked: engine.clock.locked,
          quantum: engine.quantum,
          master,
          a9Fx:engine.a9Fx,
          decks: engine.decks.map((d) => ({
            trackId: d.track?.id,
            offset: engine.position(engine.decks.indexOf(d)),
            settings: d.settings,
          })),
        }),
      );
      setSaved(true);
      setMessage("Performance State saved on this Mac.");
    } catch {
      setMessage("Could not save this State.");
    }
  }, [engine,master]);
  const restoreState = useCallback(async () => {
    if (!engine) return;
    try {
      const value = JSON.parse(
        localStorage.getItem("womp-perform-state-v1") || "null",
      );
      if (value?.version !== 1 || !Array.isArray(value.decks)) {
        setMessage("No saved State on this Mac.");
        return;
      }
      engine.stopAll();
      for (let i = 0; i < 4; i++) {
        const state = value.decks[i];
        if (!state) continue;
        const track = tracks.find((t) => t.id === state.trackId);
        if (track) {
          await engine.load(i, track);
          engine.seek(i, Number(state.offset) || 0);
        } else engine.eject(i);
        if (state.settings) engine.set(i, state.settings);
      }
      engine.setOwner("header");
      engine.setLocked(!!value.locked);
      engine.setTempo(Number(value.bpm) || 128);
      engine.setQuantum(Number(value.quantum) || 0);
      const restoredMaster = Number.isFinite(value.master)
        ? Math.min(1, Math.max(0, value.master))
        : 0.6;
      setMaster(restoredMaster);
      engine.setMaster(restoredMaster);
      if(value.a9Fx?.color&&value.a9Fx?.beat)engine.setA9Fx({color:value.a9Fx.color,beat:{...value.a9Fx.beat,enabled:false,padHeld:false}});
      setMessage("State restored. Press play deliberately to resume.");
    } catch {
      setMessage("Could not restore that State.");
    }
  }, [engine,tracks]);
  useEffect(() => {
    if (!engine || mode!=="dj") return;
    const held = new Set<number>();
    const down=(e:KeyboardEvent)=>{
      if((e.ctrlKey||e.metaKey)&&e.code==="KeyF")setFocus(false);
      if(e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.repeat ||
        document.querySelector("dialog[open]") || (e.target as HTMLElement)?.closest?.("input,textarea,select,[contenteditable=true]")) return;
      if(e.code==="KeyF"){e.preventDefault();setFocus(value=>!value);return}
      const i=["KeyW","KeyS","KeyX"].includes(e.code)?1:0;
      if(!["KeyQ","KeyW","KeyA","KeyS","KeyZ","KeyX"].includes(e.code)||!engine.decks[i].buffer)return;
      e.preventDefault();
      setSelected(i);
      if(["KeyQ","KeyW"].includes(e.code)) engine.toggle(i);
      else if(["KeyA","KeyS"].includes(e.code)){held.add(i);engine.cueDown(i)}
      else if(engine.decks[i].settings.loop)engine.set(i,{loop:false});
      else engine.autoLoop(i,4);
    };
    const up=(e:KeyboardEvent)=>{
      const i=e.code==="KeyA"?0:e.code==="KeyS"?1:-1;
      if(held.delete(i))engine.cueUp(i);
    };
    const releaseKeys=()=>{held.forEach(i=>engine.cueUp(i));held.clear()};
    window.addEventListener("keydown",down);
    window.addEventListener("keyup",up);
    window.addEventListener("blur",releaseKeys);
    return ()=>{releaseKeys();window.removeEventListener("keydown",down);window.removeEventListener("keyup",up);window.removeEventListener("blur",releaseKeys)};
  },[engine,mode]);
  useEffect(() => {
    if (!engine) return;
    const release = () => engine.releaseCues();
    window.addEventListener("blur", release);
    return () => window.removeEventListener("blur", release);
  }, [engine]);
  const beat = engine?.beat() || 0;
  return (
    <main data-focus={focus} data-align={align}
      className={`perform-workspace ${mode === "controller" ? "perform-controller" : mode === "fullmix" ? "perform-fullmix" : mode === "dj" ? "perform-dj" : ""}`}
    >
      <header className="perform-header">
        <Link href="/" className="perform-brand">
          <ArrowLeft size={17} />
          <WompBrand compact/>
          <span>Perform</span>
        </Link>
        <select
          aria-label="Performance view"
          value={mode}
          onChange={(e) => {
            const next = e.target.value;
            setMode(next);
            if (next === "dj" && selected > 1) setSelected(0);
            engine?.releaseCues();
            engine?.setDjMode(next === "dj");
            engine?.setFullMixMode(next === "fullmix");
            if (engine && next === "loop")
              engine.decks.forEach((_, i) => engine.set(i, { loop: true }));
          }}
        >
          <option value="dj">2 decks</option>
          <option value="fullmix">Full Mix · CDJ + 4-channel mixer</option>
          <option value="perform">Perform · 4 decks</option>
          <option value="loop">Perform Loop</option>
          <option value="controller">Controller view</option>
        </select>
        {mode==="dj" && engine && <>
          <button aria-pressed={effects} onClick={()=>setEffects(!effects)} title="Show echo and filter controls">FX{engine.decks.slice(0,2).some(d=>d.settings.echo||d.settings.filter)?" •":""}</button>
          <button aria-pressed={align} onClick={()=>setAlign(!align)} title="Nudge and match phase">Align</button>
          <button aria-pressed={focus} onClick={()=>setFocus(!focus)} title="Toggle a larger mixing surface (F)">{focus?"Library":"Focus"}</button>
        </>}
        <CueAnalysisPanel engine={engine} index={selected}/>
        <div className="perform-clock-role" title="Local clock · Link / NET disconnected">
          <Radio size={14} />
          <b>
            {engine?.clock.owner === "header"
              ? "MASTER"
              : engine
                ? `DECK ${Number(engine.clock.owner) + 1} MASTER`
                : "CLOCK OFF"}
          </b>
        </div>
        <button
          aria-label="Use header as clock master"
          title="Use header as clock master"
          aria-pressed={engine?.clock.owner === "header"}
          disabled={!engine}
          onClick={() => engine?.setOwner("header")}
        >
          M
        </button>
        <button
          aria-label="Lock clock to header"
          aria-pressed={engine?.clock.locked}
          disabled={!engine}
          onClick={() => engine?.setLocked(!engine.clock.locked)}
        >
          <LockKeyhole size={16} />
        </button>
        <label className="perform-bpm">
          <input
            aria-label="Master BPM"
            type="number"
            min={20}
            max={999}
            step={0.01}
            disabled={!engine}
            value={engine?.clock.bpm || 128}
            onChange={(e) => engine?.setTempo(Number(e.target.value))}
          />
          <span>BPM</span>
        </label>
        <label className="perform-quantize">
          Q
          <select
            aria-label="Global launch quantize"
            disabled={!engine}
            value={engine?.quantum ?? 1}
            onChange={(e) => {
              if (engine) {
                engine.setQuantum(Number(e.target.value));
                redraw();
              }
            }}
          >
            {[
              [0, "Off"],
              [0.25, "1/16 bar"],
              [0.5, "1/8 bar"],
              [1, "1/4 bar"],
              [2, "1/2 bar"],
              [4, "1 bar"],
              [8, "2 bars"],
            ].map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div
          className="perform-beats"
          aria-label={`Beat ${(Math.floor(beat) % 4) + 1}`}
        >
          {[0, 1, 2, 3].map((i) => (
            <i key={i} className={Math.floor(beat) % 4 === i ? "lit" : ""} />
          ))}
        </div>
        <label className="perform-master">
          <Volume2 size={15} />
          <input
            aria-label="Master output level"
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={engine?.master.gain.value ?? master}
            onChange={(e) => {
              const value = Number(e.target.value);
              setMaster(value);
              engine?.setMaster(value);
            }}
          />
        </label>
        <button
          onClick={() => engine?.stopAll()}
          disabled={!engine}
          className="perform-stop"
        >
          <Square size={13} /> Stop all
        </button>
      </header>
      {engine && mode==="dj" && effects && <ReferenceEffects engine={engine}/>}
      {engine && <HardwarePanel engine={engine} onSelect={index=>{setSelected(index);if(index>1){setMode("perform");engine.setDjMode(false);}}}/>}
      <div className="perform-split-layout">
        {!engine ? (
          <section className="perform-start">
            <div>
              <Music2 size={40} />
              <h1>Ready to mix?</h1>
              <p>
                Enable audio to open the decks and your music library.
              </p>
              <button onClick={() => void start()} className="perform-enable-audio">
                <Play size={17} fill="currentColor" /> Enable audio engine
              </button>
              <small>
                Use Controller & audio to set up headphones or connect an FLX10.
              </small>
            </div>
          </section>
        ) : (
          <>
            <div className="perform-top">
              {mode==="fullmix"?<FullMixSurface engine={engine} tracks={tracks} selected={selected} onSelect={setSelected} load={load} colorEffects={<A9FxPanel engine={engine} section="color"/>} effects={<A9FxPanel engine={engine} section="beat"/>}/>:<>
              {mode === "dj" && (
                <MixingWaveforms engine={engine} select={setSelected} load={load} />
              )}
              <div
                className="perform-grid"
                style={
                  { "--mixer-width": `${mixerWidth}px` } as React.CSSProperties
                }
              >
                <DeckPanel
                  dj={mode === "dj"}
                  index={0}
                  engine={engine}
                  selected={selected === 0}
                  onSelect={() => setSelected(0)}
                  load={load}
                />
                <div className="perform-mixer-pair">
                  <ResizeHandle
                    axis="x"
                    label="Mixer width"
                    value={mixerWidth}
                    min={120}
                    max={210}
                    onChange={(value) => {
                      setMixerWidth(value);
                      localStorage.setItem(
                        "womp-dj-mixer-width",
                        String(value),
                      );
                    }}
                  />
                  {mode==="dj"?<ReferenceMixer index={0} engine={engine}/>:<Mixer index={0} engine={engine}/>}
                  {mode==="dj"?<ReferenceMixer index={1} engine={engine}/>:<Mixer index={1} engine={engine}/>}
                </div>
                <DeckPanel
                  dj={mode === "dj"}
                  index={1}
                  engine={engine}
                  selected={selected === 1}
                  onSelect={() => setSelected(1)}
                  load={load}
                />
                {mode !== "dj" && (
                  <>
                    <DeckPanel
                      index={2}
                      engine={engine}
                      selected={selected === 2}
                      onSelect={() => setSelected(2)}
                      load={load}
                    />
                    <div className="perform-mixer-pair">
                      <Mixer index={2} engine={engine} />
                      <Mixer index={3} engine={engine} />
                    </div>
                    <DeckPanel
                      index={3}
                      engine={engine}
                      selected={selected === 3}
                      onSelect={() => setSelected(3)}
                      load={load}
                    />
                  </>
                )}
              </div>
              {mode === "dj" && (
                <section className="dj-crossfader">
                  <span>A · DECK 1</span>
                  <label>
                    Crossfader
                    <input
                      aria-label="DJ crossfader"
                      type="range"
                      min={-1}
                      max={1}
                      step={0.01}
                      value={engine.crossfader}
                      onChange={(e) =>
                        engine.setCrossfader(Number(e.target.value))
                      }
                    />
                  </label>
                  <span>DECK 2 · B</span>
                  <button onClick={() => engine.setCrossfader(0)}>
                    Center
                  </button>
                  <small>
                    Master Tempo preserves key · Jog is seek, not scratch ·
                    FLX10 MIDI setup in Controller & audio
                  </small>
                </section>
              )}
            </>}
            </div>
            <PerformanceBrowser
              loaded={[engine.decks[0].track?.id,engine.decks[1].track?.id]}
              targetBpm={Math.round(engine.clock.bpm)}
              referenceLayout={mode==="dj"}
              playingTrackIds={engine.decks.flatMap(deck=>deck.playing&&deck.track?[deck.track.id]:[])}
              tracks={tracks}
              selected={selected}
              load={load}
              save={saveState}
              recall={restoreState}
              saved={saved}
            />
          </>
        )}
      </div>
      <footer className="perform-footer">
        <span role="status">
          {message || "Q/W  Play    ·    A/S  Cue    ·    Z/X  Loop    ·    F  Focus    ·    ⌘F  Search"}
        </span>
        <span>
          <Headphones size={12} /> {engine?.nativeOutput ? "Separate master + headphone outputs" : engine?.defaultOutputConnected ? "Default stereo · cue output inactive" : "Output stopped · choose audio device"}
        </span>
        {engine && <button aria-pressed={engine.loadLock} onClick={()=>{engine.loadLock=!engine.loadLock;setMessage("");redraw()}}>Load lock {engine.loadLock?"ON":"OFF"}</button>}
      </footer>
    </main>
  );
}
