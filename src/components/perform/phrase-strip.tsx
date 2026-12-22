"use client";
import {useMemo} from "react";
import {analyzePhrases,phraseColors} from "@/lib/perform/phrases";
import type {PerformEngine} from "@/lib/perform/engine";

export function PhraseStrip({engine,index}:{engine:PerformEngine;index:number}){
  const d=engine.decks[index],duration=d.buffer?.duration||0,bands=d.bands;
  const bpm=d.track?.bpm||d.analysisGrid?.bpm||0;
  const anchor=d.track?.performance?.firstBeatSecs??(d.track?.rekordbox?.firstBeatMs!=null?d.track.rekordbox.firstBeatMs/1000:d.analysisGrid?.anchor||0);
  const phrases=useMemo(()=>bands?analyzePhrases(bands,duration,bpm,anchor):[],[bands,duration,bpm,anchor]);
  const position=engine.position(index);
  return <div className="phrase-strip" aria-label={`Deck ${index+1} estimated phrases`}>
    {!phrases.length && <span>{!d.buffer?"":!bands?d.analysisGrid===null?"Analyzing phrases…":"Analysis unavailable":!bpm?"Set BPM to analyze phrases":"No phrase data"}</span>}
    {phrases.map(p=>{
      const text=`${p.kind} · ${p.start.toFixed(1)} s · ${Math.round((p.end-p.start)*bpm/240)} bars`;
      return <button key={p.start} style={{width:(p.end-p.start)/duration*100+"%",backgroundColor:phraseColors[p.kind]}}
        title={text} aria-label={text} aria-current={position>=p.start&&position<p.end}
        onClick={()=>engine.seek(index,p.start)}>{p.kind}</button>
    })}
  </div>
}
