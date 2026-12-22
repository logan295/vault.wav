'use client';
import {memo,useEffect,useRef,useState} from 'react';
import type {LocalTrack} from '@/lib/local-audio/types';
const cache=new Map<string,Promise<number[]>>();
const COLORS=['#f34b52','#4ab7ed','#52c94e','#aa65de','#22bda2','#ed9134','#576ee5','#d5c62c'];
export const TrackPreview=memo(function TrackPreview({track}:{track:LocalTrack}){
  const ref=useRef<HTMLDivElement>(null);
  const [peaks,setPeaks]=useState<number[]|null>(null);
  const [failed,setFailed]=useState(false);
  useEffect(()=>{
    let alive=true;
    const key=`v2:${track.id}:${track.modifiedAtMs}`;
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(e=>e.isIntersecting)||!track.available)return;
      observer.disconnect();
      let task=cache.get(key);
      if(!task){task=fetch(`/api/local/tracks/${encodeURIComponent(track.id)}/preview?format=2&v=${track.modifiedAtMs}`).then(async r=>{if(!r.ok)throw Error();return (await r.json()).peaks as number[]});cache.set(key,task);if(cache.size>300)cache.delete(cache.keys().next().value!);}
      task.then(value=>{if(alive)setPeaks(value)}).catch(()=>{cache.delete(key);if(alive)setFailed(true)});
    });
    if(ref.current)observer.observe(ref.current);
    return()=>{alive=false;observer.disconnect()};
  },[track.id,track.modifiedAtMs,track.available]);
  const bars=peaks?.map((p,i)=>`M${(i+.5)*180/peaks.length} 24v-${Math.min(1,p)*17}`).join(' ');
  const cues=track.performance?.hotCues?.flatMap((time,slot)=>time===null?[]:[{time,slot}])??track.rekordbox?.cues.filter(c=>c.kind==='hot'&&c.slot!==null).map(c=>({time:c.timeMs/1000,slot:Math.max(0,c.slot!-1)}))??[];
  return <div ref={ref} className="rb-track-preview" aria-label={`Waveform preview for ${track.title}`}>
    {bars?<svg viewBox="0 0 180 25" preserveAspectRatio="none" aria-hidden="true">
      <defs><linearGradient id={`peak-${track.id}`} x1="0" y1="1" x2="0" y2="0">
        <stop offset="0" stopColor="#235cc8"/><stop offset=".5" stopColor="#5397ef"/>
        <stop offset=".76" stopColor="#e3be72"/><stop offset="1" stopColor="#fff6dd"/>
      </linearGradient></defs>
      <path d={bars} stroke={`url(#peak-${track.id})`} strokeWidth={180/(peaks?.length||180)} />
      {cues.map(({time,slot})=>{const x=time/Math.max(1,track.durationSecs||1)*180;return <g key={slot}><line x1={x} x2={x} y1="7" y2="24" stroke={COLORS[slot%8]} strokeWidth=".7"/><rect x={Math.min(173,x)} y="0" width="7" height="7" fill={COLORS[slot%8]}/><text x={Math.min(173,x)+1.4} y="5.7" fontSize="6" fill="#050505">{String.fromCharCode(65+slot)}</text></g>})}
    </svg>:<span>{failed?'Unavailable':track.available?'Preparing preview…':'USB offline'}</span>}
  </div>;
});
