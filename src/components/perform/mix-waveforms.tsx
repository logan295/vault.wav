"use client";
import {useWaveformStyle,WaveformStyleSelect} from "./waveform-style";
import { Play, Pause } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useWaveScrub } from "./use-wave-scrub";
import { drawBeatGrid } from "@/lib/perform/beat-grid";
import { drawWaveform, waveformAlignedStart, type WaveformStyle } from "@/lib/perform/draw-waveform";
import type { PerformEngine } from "@/lib/perform/engine";
const COLORS = ["#dfbd5f", "#6fb7eb"];
function MixingLane({
  engine,
  index,
  beats,
  style,
  select,
  load,
}: {
  engine: PerformEngine;
  index: number;
  beats: number;
  style: WaveformStyle;
  select: () => void;
  load: (index:number,id:string)=>void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    d = engine.decks[index],
    position = engine.position(index);
  // A common musical time scale keeps synced decks' beat spacing identical.
  const span = ((beats * 60) / engine.clock.bpm) * engine.desiredRate(index);
  const scrub = useWaveScrub(engine, index, span, ()=>engine.position(index)-span*.5);
  useEffect(() => {
    const element=canvas.current;
    const c=element?.getContext("2d");
    if(!element||!c)return;
    let width=0,height=0,ratio=1,frame=0;

    let previous="";
    const resize=()=>{
      previous="";
      const bounds=element.getBoundingClientRect();
      ratio=Math.min(2,window.devicePixelRatio||1);
      width=bounds.width;height=bounds.height;
      element.width=Math.max(1,Math.round(width*ratio));
      element.height=Math.max(1,Math.round(height*ratio));
      c.setTransform(ratio,0,0,ratio,0,0);

    };
    const observer=new ResizeObserver(resize);observer.observe(element);resize();
    const paint=()=>{
      const deck=engine.decks[index];
      const position=engine.position(index);
      const span=beats*60/engine.clock.bpm*engine.desiredRate(index);
      // Skip identical paused frames, including empty decks. Scrubs still update at display rate.
      if(!deck.playing){
        const key=[deck.generation,!!deck.buffer,!!deck.bands,position,span,deck.track?.bpm,
          deck.track?.performance?.firstBeatSecs,deck.settings.loop,deck.settings.loopStart,
          deck.settings.loopEnd,deck.settings.loopBars,deck.settings.cue,...deck.hotCues].join("|");
        if(key===previous){frame=requestAnimationFrame(paint);return}
        previous=key;
      } else previous="";
      const start=waveformAlignedStart(position-span*.5,span,width,ratio);
      // Use the audio clock at the display refresh rate, independent of React's UI timer.
      if(width>0&&height>0){
        if(deck.buffer){
          drawWaveform(c,deck.buffer,deck.bands,start,span,COLORS[index],width,height,ratio,style,deck.peaks);
          c.globalCompositeOperation='destination-over';c.fillStyle='#000000';c.fillRect(0,0,width,height);c.globalCompositeOperation='source-over';
        } else {c.fillStyle='#000000';c.fillRect(0,0,width,height);}
        const anchor=deck.track?.performance?.firstBeatSecs??(deck.track?.rekordbox?.firstBeatMs||0)/1000;
        const beat=60/(deck.track?.bpm||engine.clock.bpm);
        drawBeatGrid(c,anchor,beat,start,span,width,height,ratio);
        if(deck.settings.loop){const a=(deck.settings.loopStart-start)/span*width,b=((deck.settings.loopEnd??deck.settings.loopStart+deck.settings.loopBars*4*beat)-start)/span*width;c.fillStyle='#e6ae3926';c.fillRect(a,18,b-a,height-18);c.strokeStyle='#e6ae39';c.strokeRect(a,19,b-a,height-20);c.fillStyle='#f2cc79';c.font='600 9px system-ui';c.fillText('LOOP',Math.max(4,a+5),30);}
        const colors=["#ff6874","#70c7ff","#82de76","#c895ff","#50d4c2","#ffac65","#7c9cff","#e8d16a"];
        for(let slot=-1;slot<deck.hotCues.length;slot++){
          const time=slot<0?deck.settings.cue:deck.hotCues[slot];
          if(time===null||!deck.buffer)continue;
          const x=Math.round((time-start)/span*width*ratio)/ratio;
          if(x<0||x>width)continue;
          const label=slot<0?"CUE":String.fromCharCode(65+slot);
          const y=slot<0?height-13:1;
          c.fillStyle=slot<0?COLORS[index]:colors[slot%8];
          c.fillRect(x,0,1,height);
          c.fillRect(x,y,slot<0?24:12,12);
          c.font='700 9px system-ui';c.fillStyle='#090e15';c.fillText(label,x+2,y+9);
        }

      }
      frame=requestAnimationFrame(paint);
    };
    // A single animation loop owns waveform, grid and cue movement so they stay locked.
    frame=requestAnimationFrame(paint);
    return()=>{cancelAnimationFrame(frame);observer.disconnect();};
  }, [engine,index,beats,d,style]);
  return (
    <div
      onDragOver={event=>{if(event.dataTransfer.types.includes("application/x-womp-track"))event.preventDefault();}}
      onDrop={event=>{event.preventDefault();const id=event.dataTransfer.getData("application/x-womp-track");if(id)load(index,id);}}
      className="dj-mix-lane"
      style={{ "--lane-color": COLORS[index] } as React.CSSProperties}
    >
      <button
        className="dj-mix-track"
        onClick={select}
        title={`Select deck ${index + 1}`}
      >
        <b>{index + 1}</b>
        <div>
          <strong>{d.track?.title || `Load Deck ${index + 1}`}</strong>
          <small>
            {d.track?.artist || d.track?.sourceName || "Choose a track below"} ·{" "}
            {(
              (d.track?.bpm || engine.clock.bpm) * engine.desiredRate(index)
            ).toFixed(2)}{" "}
            BPM · {d.bands ? ({rgb:"RGB", "three-band":"3-band",blue:"Blue","rekordbox-rgb":"Rekordbox RGB"}[style]) : "Preparing waveform…"}
          </small>
        </div>
        <output>
          {Math.floor(position / 60)}:
          {(position % 60).toFixed(1).padStart(4, "0")}
        </output>
      </button>
      <div
        className="dj-mix-wave"
        role="slider"
        tabIndex={d.buffer ? 0 : -1}
        aria-label={`Deck ${index + 1} scrolling mixing waveform`}
        aria-valuemin={0}
        aria-valuemax={d.buffer?.duration || 0}
        aria-valuenow={Math.round(position * 100) / 100}
        {...scrub}
        onKeyDown={(e) => {
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            engine.beatJump(index, (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 4 : 1));
          }
        }}
      >
        <canvas ref={canvas} aria-hidden="true" />
        <div className="dj-mix-needle" />
        <div className="dj-mix-lane-controls" onPointerDown={event=>event.stopPropagation()}>
          <button aria-label={`${d.playing?'Pause':'Play'} mixing deck ${index+1}`} disabled={!d.buffer} onClick={()=>engine.toggle(index)}>{d.playing?<Pause size={12}/>:<Play size={12}/>}</button>
          <button aria-label={`Beat sync mixing deck ${index+1}`} aria-pressed={d.settings.sync} disabled={!d.buffer||engine.clock.owner===index} onClick={()=>d.settings.sync?engine.set(index,{sync:false}):engine.beatSync(index)}>SYNC</button>
        </div>
        {!d.buffer && (
          <p>
            {d.track ? d.status : `Drop track on Deck ${index+1}`}
          </p>
        )}
      </div>
    </div>
  );
}
export function MixingWaveforms({
  engine,
  select,
  load,
}: {
  engine: PerformEngine;
  select: (index: number) => void;
  load: (index:number,id:string)=>void;
}) {
  const [beats, setBeats] = useState(32);
  const [style]=useWaveformStyle();
  return (
    <section
      className="dj-mixing-waveforms"
      aria-label="Stacked mixing waveforms"
    >
      <header>
        <b>WAVEFORM</b>
        <WaveformStyleSelect/>
        <span className="dj-rgb-legend" style={(style==='rgb'||style==='rekordbox-rgb')?undefined:{visibility:'hidden'}}>
          <i /> LOW <i /> MID <i /> HIGH
        </span>
        <span>{beats / 4} {beats===4?"bar":"bars"}</span>
        <button
          aria-label="Mixing waveforms zoom out"
          disabled={beats === 64}
          onClick={() => setBeats(Math.min(64, beats * 2))}
        >
          −
        </button>
        <button
          aria-label="Mixing waveforms zoom in"
          disabled={beats === 4}
          onClick={() => setBeats(Math.max(4, beats / 2))}
        >
          +
        </button>
      </header>
      {[0, 1].map((index) => (
        <MixingLane
          key={index}
          engine={engine}
          index={index}
          beats={beats}
          style={style}
          select={() => select(index)}
          load={load}
        />
      ))}
    </section>
  );
}
