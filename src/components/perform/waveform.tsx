"use client";
import { useEffect, useRef, useState } from "react";
import {useWaveformStyle,WaveformStyleSelect} from "./waveform-style";
import {DeckAlignment} from "./deck-alignment";
import { ConsoleDialog } from "./console-dialog";
import { useWaveScrub } from "./use-wave-scrub";
import "./beatgrid-controls.css";
import { gridTicks } from "@/lib/perform/beat-grid";
import { drawWaveform } from "@/lib/perform/draw-waveform";
import type { Deck, PerformEngine } from "@/lib/perform/engine";
export function DeckWaveform({
  deck,
  engine,
  index,
  compact = false,
  labelPrefix = "",
}: {
  deck: Deck;
  engine: PerformEngine;
  index: number;
  compact?: boolean;
  labelPrefix?: string;
}) {
  const [waveStyle]=useWaveformStyle();
  const canvas = useRef<HTMLCanvasElement>(null);
  const overlays=useRef<HTMLDivElement>(null),needle=useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1),
    [pan, setPan] = useState(0),
    [follow, setFollow] = useState(false);
  const duration = deck.buffer?.duration || 1,
    position = engine.position(index),
    span = duration / zoom;
  const start = Math.max(
    0,
    Math.min(duration - span, follow ? position - span * 0.3 : pan * duration),
  );
  const scrub = useWaveScrub(engine, index, span, start, compact ? 1 : -1);
  const anchor =
      deck.track?.performance?.firstBeatSecs ??
      (deck.track?.rekordbox?.firstBeatMs || 0) / 1000,
    beat = 60 / (deck.track?.bpm || 128);
  useEffect(() => {
    const element=canvas.current,c=element?.getContext('2d');
    if(!element||!c)return;
    let width=0,height=0,ratio=1,frame=0,lastStart=NaN,lastBands=deck.bands;
    const resize=()=>{
      const bounds=element.getBoundingClientRect();width=bounds.width;height=bounds.height;
      ratio=Math.min(2,window.devicePixelRatio||1);
      element.width=Math.max(1,Math.round(width*ratio));element.height=Math.max(1,Math.round(height*ratio));
      c.setTransform(ratio,0,0,ratio,0,0);lastStart=NaN;
    };
    const observer=new ResizeObserver(resize);observer.observe(element);resize();
    const paint=()=>{
      const position=engine.position(index);
      const frameStart=Math.max(0,Math.min(duration-span,follow?position-span*.3:pan*duration));
      if(width>0&&height>0){
        if(frameStart!==lastStart||lastBands!==deck.bands){
          c.clearRect(0,0,width,height);
          if(deck.buffer)drawWaveform(c,deck.buffer,deck.bands,frameStart,span,["#e0b952","#77b4ec","#ac8adf","#65c892"][index],width,height,ratio,waveStyle,deck.peaks,compact && zoom===1);
          lastStart=frameStart;lastBands=deck.bands;
        }
        if(overlays.current){
          const renderedStart=Number(overlays.current.dataset.start);
          overlays.current.style.transform=`translate3d(${(renderedStart-frameStart)/span*width}px,0,0)`;
        }
        if(needle.current){
          needle.current.style.left=`${(position-frameStart)/span*100}%`;
          needle.current.style.visibility=position>=frameStart&&position<=frameStart+span?'visible':'hidden';
        }
      }
      frame=requestAnimationFrame(paint);
    };
    frame=requestAnimationFrame(paint);
    return()=>{cancelAnimationFrame(frame);observer.disconnect();};
  }, [deck,engine,index,duration,span,follow,pan,compact,waveStyle]);
  const markers = [
    { time: deck.settings.cue, label: "CUE", main: true, color:"#f2bd45" },
    ...deck.hotCues.flatMap((time, i) =>
      time === null
        ? []
        : [{ time, label: String.fromCharCode(65 + i), main: false, color:["#ff6b72","#71c2ff","#7dde85","#ba91fa","#50d4c2","#ffac65","#7c9cff","#e8d16a"][i] }],
    ),
  ];
  const ticks = gridTicks(anchor,beat,start,span);
  return (
    <div className={`dj-waveform ${compact ? "dj-mini-overview" : ""}`}>
      <div className="dj-wave-tools">
        <b>
          GRID ·{" "}
          {deck.track?.performance?.firstBeatSecs !== undefined ||
          (deck.track?.rekordbox?.firstBeatMs !== null &&
            deck.track?.rekordbox?.firstBeatMs !== undefined)
            ? "Aligned"
            : "Check downbeat"}
        </b>
        <span>{zoom}×</span>
        <button
          aria-label={`${labelPrefix}Deck ${index + 1} zoom out`}
          disabled={zoom === 1}
          onClick={() => setZoom(Math.max(1, zoom / 2))}
        >
          −
        </button>
        <button
          aria-label={`${labelPrefix}Deck ${index + 1} zoom in`}
          disabled={zoom === 128}
          onClick={() => {
            setPan(Math.max(0, (position - span / 4) / duration));
            setZoom(Math.min(128, zoom * 2));
          }}
        >
          +
        </button>
        <button aria-pressed={follow} onClick={() => setFollow(!follow)}>
          Follow
        </button>
      </div>
      <div className="perform-wave dj-detailed-wave" {...scrub}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className="dj-wave-overlays" ref={overlays} data-start={start}>
        {ticks.map((t) => (
          <div
            key={t.n}
            className={`dj-beat-line ${t.n % 4 === 0 ? "bar" : ""}`}
            style={{ left: `${((t.time - start) / span) * 100}%` }}
          >
            {(t.bar || span / beat <= 16) && <small>{t.label}</small>}
          </div>
        ))}
        {deck.settings.loop && (
          <div
            className="dj-loop-region"
            style={{
              left: `${Math.max(0, ((deck.settings.loopStart - start) / span) * 100)}%`,
              width: `${Math.max(0, ((Math.min(start + span, deck.settings.loopEnd ?? deck.settings.loopStart + deck.settings.loopBars * 4 * beat) - Math.max(start, deck.settings.loopStart)) / span) * 100)}%`,
            }}
          />
        )}
        {markers
          .filter((m) => m.time >= start && m.time <= start + span)
          .map((m) => (
            <button
              key={m.label}
              className={`dj-cue-marker ${m.main ? "main" : ""}`}
              style={{ left: `${((m.time - start) / span) * 100}%`,"--marker-color":m.color } as React.CSSProperties}
              aria-label={`${labelPrefix}Deck ${index + 1} marker ${m.label} at ${m.time.toFixed(2)} seconds`}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                engine.seek(index, m.time);
              }}
            >
              {m.label}
            </button>
          ))}
        </div>
        <div ref={needle} className="perform-playhead" style={{left:`${(position-start)/span*100}%`}} />
        {!deck.buffer && (
          <span>
            {deck.track
              ? deck.status
              : "Load a track to prepare cues and beat grid"}
          </span>
        )}
      </div>
      <label className="dj-wave-pan">
        <span>{start.toFixed(1)}s</span>
        <input
          aria-label={`${labelPrefix}Deck ${index + 1} waveform pan`}
          type="range"
          min={0}
          max={Math.max(0, 1 - 1 / zoom)}
          step={0.0001}
          value={start / duration}
          disabled={zoom === 1}
          onChange={(e) => {
            setFollow(false);
            setPan(Number(e.target.value));
          }}
        />
        <span>{(start + span).toFixed(1)}s</span>
      </label>
      <input
        type="range"
        min={0}
        max={duration}
        step={0.01}
        value={position}
        disabled={!deck.buffer}
        onChange={(e) => engine.seek(index, Number(e.target.value))}
        aria-label={`${labelPrefix}Deck ${index + 1} position`}
        className="sr-only"
      />
    </div>
  );
}
export function TrackPreparation({engine,index}:{engine:PerformEngine;index:number}) {
  const d=engine.decks[index];
  const [open,setOpen]=useState(false),[saving,setSaving]=useState(false),[notice,setNotice]=useState(''),[step,setStep]=useState(.01);
  const pending=useRef(false);
  const busy=saving||d.status.startsWith("Analyzing"),disabled=!d.buffer||busy;
  async function save(patch:Parameters<PerformEngine['saveMetadata']>[1]){
    if(pending.current||!d.track)return;
    const id=d.track.id;pending.current=true;setSaving(true);setNotice('Saving grid…');
    try{await engine.saveMetadata(index,patch);if(engine.decks[index].track?.id===id)setNotice(engine.decks[index].status);}
    finally{pending.current=false;setSaving(false);}
  }
  async function autoGrid(){
    if(pending.current||!d.buffer)return;
    const id=d.track?.id;pending.current=true;setSaving(true);setNotice('Finding tempo and beat alignment…');
    try{await engine.analyze(index,{gridOnly:true});if(engine.decks[index].track?.id===id)setNotice(engine.decks[index].status);}
    finally{pending.current=false;setSaving(false);}
  }
  const anchor=d.track?.performance?.firstBeatSecs??(d.track?.rekordbox?.firstBeatMs||0)/1000;
  return <><div className="dj-grid-actions" aria-label={`Deck ${index+1} grid tools`}>
    <button type="button" disabled={disabled} onClick={()=>void autoGrid()} aria-label={`Auto beat grid deck ${index+1}`} title="Analyze BPM and grid; preserve cues and key">{saving?'Working…':'Auto grid'}</button>
    <button type="button" className="dj-preparation-open" aria-label={`Analyze or edit deck ${index+1} beat grid`} onClick={()=>{setNotice('');setOpen(true);}}>Grid / Analyze</button>
    <WaveformStyleSelect label={`Deck ${index+1} waveform color style`}/>
    {(busy||notice)&&<span role="status" title={notice||d.status}>{busy?(d.status.startsWith('Analyzing')?d.status:'Saving…'):notice}</span>}
  </div><ConsoleDialog open={open} onClose={()=>setOpen(false)} title={`Deck ${index+1} beat grid`} subtitle={d.track?.title||"Load a track"} footer={<><span role="status">{notice||d.status}</span><button type="button" onClick={()=>setOpen(false)}>Done</button></>}>
    <div className="dj-preparation-content">
      <DeckAlignment engine={engine} index={index}/>
      <DeckWaveform deck={d} engine={engine} index={index} labelPrefix="Preparation "/>
      <div className="dj-grid-primary"><button disabled={disabled} onClick={()=>void autoGrid()}>Auto grid · preserve cues</button><button disabled={disabled} onClick={()=>{setNotice('Analyzing BPM, key and cues…');void engine.analyze(index);}}>Analyze BPM + key + cues</button></div>
      <div><label>Native BPM<input aria-label={`Deck ${index+1} native BPM`} key={`${d.track?.id}-${d.track?.bpm}`} type="number" min={20} max={400} step={.01} defaultValue={d.track?.bpm||128} disabled={disabled} onBlur={e=>{const bpm=Number(e.target.value);if(bpm>=20&&bpm<=400&&bpm!==d.track?.bpm)void save({bpm});}}/></label>
      <button disabled={disabled||!d.track?.bpm||(d.track.bpm<40)} onClick={()=>void save({bpm:(d.track?.bpm||128)/2})}>½ BPM</button><button disabled={disabled||!d.track?.bpm||d.track.bpm>200} onClick={()=>void save({bpm:(d.track?.bpm||128)*2})}>2× BPM</button>
      <button disabled={disabled} onClick={()=>void save({firstBeatSecs:engine.position(index)})}>Set 1.1 here</button>
      <button disabled={disabled||!d.track?.rekordbox?.bpm||d.track.rekordbox.firstBeatMs==null} onClick={()=>void save({bpm:d.track!.rekordbox!.bpm!,firstBeatSecs:d.track!.rekordbox!.firstBeatMs!/1000})}>Use Rekordbox grid</button>
      <label>Key<input aria-label={`Deck ${index+1} source key`} key={`${d.track?.id}-${d.track?.musicalKey}`} defaultValue={d.track?.musicalKey||''} placeholder="e.g. F#m" disabled={disabled} onBlur={e=>{const musicalKey=e.target.value.trim();if(musicalKey!==d.track?.musicalKey)void save({musicalKey});}}/></label>
      </div><div className="dj-grid-nudge" role="group" aria-label={`Deck ${index+1} grid alignment`}><span>GRID ALIGN</span><button disabled={disabled} onClick={()=>void save({firstBeatSecs:Math.max(0,anchor-step)})}>−</button><select aria-label={`Deck ${index+1} grid shift amount`} value={step} onChange={e=>setStep(Number(e.target.value))}><option value={.001}>1 ms</option><option value={.01}>10 ms</option><option value={.05}>50 ms</option></select><button disabled={disabled} onClick={()=>void save({firstBeatSecs:anchor+step})}>+</button><output>1.1 at {anchor.toFixed(3)} s</output></div>
      <p>Auto grid estimates a constant tempo. Check the first downbeat and a later section by ear; use Set 1.1 here or shift the grid to correct alignment. Playback position and hot cues stay in place. Saved grid metadata is included in the Rekordbox XML export.</p>
    </div></ConsoleDialog></>;
}
