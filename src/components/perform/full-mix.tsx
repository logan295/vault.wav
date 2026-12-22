"use client";
import './full-mix.css';
import {useDeferredValue,useEffect,useMemo,useRef,useState,type CSSProperties,type ReactNode} from 'react';
import {Headphones,Pause,Play,Search} from 'lucide-react';
import type {PerformEngine} from '@/lib/perform/engine';
import type {LocalTrack} from '@/lib/local-audio/types';
import {TrackArtwork} from '@/components/track-artwork';
import {VirtualTrackList} from '@/components/virtual-track-list';
import {CueButton,HotPads,DjExtras} from './dj-controls';
import {DeckWaveform,TrackPreparation} from './waveform';
import {DeckAlignment} from './deck-alignment';
import {ConsoleDialog} from './console-dialog';

export type FullMixSurfaceProps={engine:PerformEngine;tracks:LocalTrack[];selected:number;onSelect:(index:number)=>void;load:(index:number,id:string)=>void;effects?:ReactNode;colorEffects?:ReactNode};
const clock=(value:number)=>{const seconds=Math.max(0,Math.floor(value));return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;};
function Dial({label,value,min,max,step=.1,onChange}:{label:string;value:number;min:number;max:number;step?:number;onChange:(value:number)=>void}){
 const gesture=useRef<{x:number;y:number;value:number}|null>(null);
 const fraction=Math.max(0,Math.min(1,(value-min)/(max-min)));
 return <label className="fm-dial"><span className="fm-dial-label">{label}</span><span className="fm-dial-face" style={{'--dial-angle':`${-135+fraction*270}deg`,'--dial-fill':`${fraction*270}deg`} as CSSProperties}
 onPointerDown={event=>{if(event.button!==0)return;event.preventDefault();gesture.current={x:event.clientX,y:event.clientY,value};event.currentTarget.setPointerCapture(event.pointerId);}}
 onPointerMove={event=>{const start=gesture.current;if(!start)return;const distance=(event.clientX-start.x+start.y-event.clientY)*(event.shiftKey?.2:1);onChange(Math.max(min,Math.min(max,Math.round((start.value+distance*(max-min)/180)/step)*step)));}}
 onPointerUp={()=>{gesture.current=null;}} onPointerCancel={()=>{gesture.current=null;}} onLostPointerCapture={()=>{gesture.current=null;}}
 onDoubleClick={()=>onChange(Math.max(min,Math.min(max,0)))} title="Drag up or right to increase · Shift for fine control · Double-click to reset"><i/><input aria-label={label} type="range" min={min} max={max} step={step} value={value} onChange={event=>onChange(Number(event.target.value))}/></span><output>{value.toFixed(step<.1?2:1)}</output></label>;
}
function Meter({engine,index}:{engine:PerformEngine;index?:number}){
 const element=useRef<HTMLMeterElement>(null);
 useEffect(()=>{const analyser=index===undefined?engine.meter:engine.channels[index].meter,samples=new Float32Array(analyser.fftSize);let frame=0,last=0;
  const paint=(now:number)=>{if(now-last>33&&element.current){last=now;analyser.getFloatTimeDomainData(samples);let peak=0;for(const sample of samples)peak=Math.max(peak,Math.abs(sample));element.current.value=Math.max(-60,20*Math.log10(Math.max(.0001,peak)));}frame=requestAnimationFrame(paint);};
  frame=requestAnimationFrame(paint);return()=>cancelAnimationFrame(frame);
 },[engine,index]);
 return <meter ref={element} className="fm-meter" aria-label={index===undefined?'Full mix master meter':`Full mix channel ${index+1} meter`} min={-60} max={0} low={-24} high={-6} optimum={-12}/>;
}
function TrackSearch({open,index,tracks,load,onClose}:{open:boolean;index:number;tracks:LocalTrack[];load:(index:number,id:string)=>void;onClose:()=>void}){
 const [query,setQuery]=useState('');const deferred=useDeferredValue(query);
 const results=useMemo(()=>{const words=deferred.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);return tracks.filter(track=>words.every(word=>`${track.title} ${track.artist||''} ${track.album||''}`.toLocaleLowerCase().includes(word)));},[tracks,deferred]);
 return <ConsoleDialog open={open} onClose={onClose} title={`Load deck ${index+1}`} subtitle="Full Mix · local collection"><div className="fm-search"><label><Search size={17}/><input aria-label={`Search tracks for deck ${index+1}`} type="search" value={query} onChange={event=>setQuery(event.target.value)} placeholder="Track, artist or album"/></label><p role="status">{results.length.toLocaleString()} tracks</p>{results.length?<VirtualTrackList count={results.length} rowHeight={58} getItemKey={row=>results[row].id} renderRow={row=>{const track=results[row];return <button type="button" className="fm-search-result" disabled={!track.available} aria-label={`Load ${track.title} to deck ${index+1}`} onClick={()=>{load(index,track.id);onClose();}}><TrackArtwork track={track} className="size-10"/><span><strong>{track.title}</strong><small>{track.artist||track.sourceName}{!track.available?' · Reconnect drive':''}</small></span><small>{track.bpm||'—'} BPM</small><b>LOAD</b></button>;}}/>:<p className="fm-search-empty">No tracks match. Try another title or artist.</p>}</div></ConsoleDialog>;
}
function CompactJog({engine,index}:{engine:PerformEngine;index:number}){
 const pointer=useRef<{x:number;y:number}|null>(null),deck=engine.decks[index],position=engine.position(index);
 return <div className="fm-jog" role="slider" tabIndex={deck.buffer?0:-1} aria-label={`Full mix deck ${index+1} jog seek`} aria-disabled={!deck.buffer} aria-valuemin={0} aria-valuemax={deck.buffer?.duration||0} aria-valuenow={Number(position.toFixed(2))} aria-valuetext={clock(position)} title="Drag to seek or use arrow keys. Shift gives fine movement."
 onPointerDown={event=>{if(!deck.buffer||event.button!==0)return;event.preventDefault();event.currentTarget.setPointerCapture(event.pointerId);pointer.current={x:event.clientX,y:event.clientY};}}
 onPointerMove={event=>{const previous=pointer.current;if(!previous)return;engine.jog(index,(event.clientX-previous.x+previous.y-event.clientY)*(event.shiftKey?.0015:.015));pointer.current={x:event.clientX,y:event.clientY};}}
 onPointerUp={()=>{pointer.current=null;}} onPointerCancel={()=>{pointer.current=null;}} onLostPointerCapture={()=>{pointer.current=null;}}
 onKeyDown={event=>{if(!deck.buffer||!['ArrowLeft','ArrowRight'].includes(event.key))return;event.preventDefault();engine.jog(index,(event.key==='ArrowRight'?1:-1)*(event.shiftKey?.01:.1));}}><i style={{transform:`rotate(${position*180}deg)`}}/><span><b>{index+1}</b><small>JOG / SEEK</small></span></div>;
}
function CompactDeck({index,engine,tracks,selected,onSelect,load}:{index:number;engine:PerformEngine;tracks:LocalTrack[];selected:boolean;onSelect:()=>void;load:(index:number,id:string)=>void}){
 const deck=engine.decks[index],settings=deck.settings;const [search,setSearch]=useState(false);
 return <section className="fm-deck" data-selected={selected} aria-label={`Full mix deck ${index+1}`} onPointerDown={onSelect} onDragOver={event=>{if(event.dataTransfer.types.includes('application/x-womp-track'))event.preventDefault();}} onDrop={event=>{event.preventDefault();const id=event.dataTransfer.getData('application/x-womp-track');if(id)load(index,id);}}>
  <header><b className="fm-deck-number">{index+1}</b>{deck.track?<TrackArtwork track={deck.track} className="size-10"/>:<div className="fm-empty-art"/>}<div className="fm-track-name"><strong>{deck.track?.title||`Load deck ${index+1}`}</strong><small>{deck.track?.artist||deck.track?.sourceName||'Browse your local collection'}</small></div><button className="fm-browse" onClick={()=>setSearch(true)} aria-label={`Browse tracks for deck ${index+1}`}><Search size={14}/> Browse</button></header>
  <div className="fm-deck-display"><div><small>TIME</small><strong>{clock(engine.position(index))}</strong><span>−{clock((deck.buffer?.duration||0)-engine.position(index))}</span></div><div><small>BPM</small><strong>{deck.track?.bpm?((deck.track.bpm)*engine.desiredRate(index)).toFixed(2):'—'}</strong><span>{deck.track?.musicalKey||'—'}</span></div><div className="fm-sync"><button disabled={!deck.buffer} aria-pressed={engine.clock.owner===index} onClick={()=>engine.setOwner(index)}>MASTER</button><button disabled={!deck.track?.bpm||engine.clock.owner===index} aria-pressed={settings.sync} onClick={()=>settings.sync?engine.set(index,{sync:false}):engine.beatSync(index)}>BEAT SYNC</button><button disabled={!deck.buffer} aria-pressed={settings.keyLock} onClick={()=>engine.set(index,{keyLock:!settings.keyLock})}>MASTER TEMPO</button></div></div>
  <DeckWaveform compact deck={deck} engine={engine} index={index}/>
  <div className="fm-quick-transport"><div className="fm-transport"><CueButton engine={engine} index={index}/><button disabled={!deck.buffer} className="fm-play" aria-label={`${deck.playing?'Pause':'Play'} deck ${index+1}`} onClick={()=>engine.toggle(index)}>{deck.playing?<Pause size={19} fill="currentColor"/>:<Play size={19} fill="currentColor"/>}</button></div><span>CH {index+1} · {settings.sync?'SYNC':'FREE TEMPO'}</span></div>
  <details className="fm-deck-advanced"><summary>Deck controls · hot cues, jog, tempo &amp; loops</summary>
  <DeckAlignment engine={engine} index={index}/>
  <div className="fm-deck-controls"><HotPads engine={engine} index={index}/><CompactJog engine={engine} index={index}/><label className="fm-tempo">TEMPO<input aria-label={`Full mix deck ${index+1} tempo`} type="range" min={-16} max={16} step={.01} value={settings.pitch} disabled={!deck.buffer||settings.sync} onChange={event=>engine.set(index,{pitch:Number(event.target.value)})}/><output>{settings.pitch>=0?'+':''}{settings.pitch.toFixed(2)}%</output><button disabled={!deck.buffer} onClick={()=>engine.set(index,{sync:false,pitch:0})}>RESET</button></label></div>
  <footer><DjExtras engine={engine} index={index}/><TrackPreparation engine={engine} index={index}/></footer>
  </details>
  <p className="fm-deck-status" role="status">{deck.status||'Ready'}</p>
  <TrackSearch open={search} index={index} tracks={tracks} load={load} onClose={()=>setSearch(false)}/>
 </section>;
}
function MixerChannel({engine,index,selected,onSelect}:{engine:PerformEngine;index:number;selected:boolean;onSelect:()=>void}){
 const settings=engine.decks[index].settings;
 return <section className="fm-channel" data-selected={selected} aria-label={`Full mix channel ${index+1}`}><button className="fm-channel-number" aria-label={`Select full mix channel ${index+1}`} aria-pressed={selected} onClick={onSelect}>CH {index+1}</button><small className="fm-channel-source">{engine.decks[index].track?.title||'No track loaded'}</small>
  {(['trim','high','mid','low'] as const).map(band=><Dial key={band} label={`${band.toUpperCase()} ${index+1}`} value={settings[band]} min={band==='trim'?-12:-24} max={6} onChange={value=>engine.set(index,{[band]:value})}/>)}
  <Dial label={`COLOR ${index+1}`} value={engine.a9Fx.color.amounts[index]} min={-1} max={1} step={.01} onChange={value=>engine.setColorFxAmount(index,value)}/>
  <button className="fm-cue" aria-label={`Full mix headphone cue channel ${index+1}`} aria-pressed={settings.headphoneCue} onClick={()=>engine.set(index,{headphoneCue:!settings.headphoneCue})}><Headphones size={13}/> CUE</button>
  <div className="fm-level"><input aria-label={`Full mix channel ${index+1} level`} type="range" min={0} max={1} step={.01} value={settings.level} onChange={event=>engine.set(index,{level:Number(event.target.value)})}/><Meter engine={engine} index={index}/></div>
  <output>{Math.round(settings.level*100)}%</output><label className="fm-route">CROSSFADER<select aria-label={`Full mix channel ${index+1} crossfader assignment`} value={settings.crossfade} onChange={event=>engine.set(index,{crossfade:event.target.value as 'A'|'B'|'thru'})}><option value="A">A</option><option value="thru">THRU</option><option value="B">B</option></select></label>
 </section>;
}
/** A second control surface over the existing engine. Changing layout never restarts transport. */
export function FullMixSurface({engine,tracks,selected,onSelect,load,effects,colorEffects}:FullMixSurfaceProps){
 const [banks,setBanks]=useState<[number,number]>([0,1]);
 useEffect(()=>()=>engine.releaseCues(),[engine]);
 const visible=banks.map((bank,side)=>selected%2===side?selected:bank);
 const select=(index:number)=>{const previous=visible[index%2];if(previous!==index&&engine.decks[previous].cueHeld)engine.cueUp(previous);setBanks(current=>current[index%2]===index?current:index%2===0?[index,current[1]]:[current[0],index]);onSelect(index);};
 return <div className="full-mix-surface"><div className="fm-decks">{[0,1].map(side=><div className="fm-deck-bank" key={side}><nav aria-label={`${side===0?'Left':'Right'} full mix deck bank`}>{[side,side+2].map(index=><button key={index} aria-pressed={visible[side]===index} onClick={()=>select(index)}>DECK {index+1}<span>{engine.decks[index].playing?'PLAYING':engine.decks[index].track?'LOADED':'EMPTY'}</span></button>)}</nav><CompactDeck key={visible[side]} index={visible[side]} engine={engine} tracks={tracks} selected={selected===visible[side]} onSelect={()=>select(visible[side])} load={load}/></div>)}</div>
  <div className="fm-mixer"><aside className="fm-monitor">{colorEffects&&<div className="fm-color-effects">{colorEffects}</div>}<header><Headphones size={16}/><h2>MONITOR</h2></header><Dial label="Headphone mix" value={engine.phonesMix} min={0} max={1} step={.01} onChange={mix=>engine.setHeadphones({mix})}/><small>CUE / MASTER</small><Dial label="Headphone level" value={engine.phonesLevel} min={0} max={1} step={.01} onChange={level=>engine.setHeadphones({level})}/><button aria-pressed={engine.masterCue} onClick={()=>engine.setHeadphones({masterCue:!engine.masterCue})}>MASTER CUE</button><p>{engine.nativeOutput?'Separate headphone output active':'Select separate cue outputs in Controller & audio.'}</p></aside>
   <div className="fm-channels">{[0,1,2,3].map(index=><MixerChannel key={index} engine={engine} index={index} selected={selected===index} onSelect={()=>select(index)}/>)}</div>
   <aside className="fm-master"><header><h2>MASTER</h2><span>4 CHANNEL MIX</span></header><Dial label="Full mix master level" value={engine.master.gain.value} min={0} max={1} step={.01} onChange={level=>engine.setMaster(level)}/><Meter engine={engine}/>{effects?<div className="fm-effects">{effects}</div>:<p>Select Color FX and Beat FX in the effects panel.</p>}</aside>
   <div className="fm-crossfader"><b>A</b><label>CROSSFADER<input aria-label="Full mix crossfader" type="range" min={-1} max={1} step={.01} value={engine.crossfader} onChange={event=>engine.setCrossfader(Number(event.target.value))}/></label><b>B</b><button onClick={()=>engine.setCrossfader(0)}>CENTER</button></div>
  </div>
 </div>;
}
