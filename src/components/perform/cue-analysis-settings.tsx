'use client';
import {useState} from 'react';
import {ConsoleDialog} from './console-dialog';
import {defaultCueAnalysis,readCueAnalysisSettings,type CueAnalysisSettings} from '@/lib/perform/cue-analysis';
import type {PerformEngine} from '@/lib/perform/engine';
export function CueAnalysisPanel({engine,index}:{engine:PerformEngine|null;index:number}){
  const [open,setOpen]=useState(false),[options,setOptions]=useState<CueAnalysisSettings>(readCueAnalysisSettings),[notice,setNotice]=useState('');
  const change=(patch:Partial<CueAnalysisSettings>)=>{const next={...options,...patch};setOptions(next);localStorage.setItem('womp-cue-analysis',JSON.stringify(next))};
  const deck=engine?.decks[index];
  return <><button className="cue-analysis-open" onClick={()=>setOpen(true)}>Cue analysis</button>
    <ConsoleDialog open={open} onClose={()=>setOpen(false)} title="Cue analysis" subtitle="PREFERENCES / ANALYSIS">
      <div className="cue-analysis-layout"><section>
        <label><input type="checkbox" checked={options.enabled} onChange={e=>change({enabled:e.target.checked})}/> Set hot cues during BPM / key analysis</label>
        <fieldset><legend>Creation mode</legend><label><input type="radio" name="cue-mode" checked={options.mode==='structure'} onChange={()=>change({mode:'structure'})}/> Auto · Intro / Build / Drop / Outro</label><label><input type="radio" name="cue-mode" checked={options.mode==='interval'} onChange={()=>change({mode:'interval'})}/> Regular phrase intervals</label></fieldset>
        <fieldset><legend>Hot cue settings</legend><label>Upper limit <select aria-label="Automatic hot cue upper limit" value={options.limit} onChange={e=>change({limit:Number(e.target.value)})}>{Array.from({length:8},(_,i)=><option key={i} value={i+1}>{i+1}</option>)}</select></label><small>The limit includes your existing pads. Only empty pads are filled.</small><label><input type="checkbox" checked={options.startAtOne} onChange={e=>change({startAtOne:e.target.checked})}/> Set Intro at 1.1 Bars</label><label>Phrase interval <select aria-label="Automatic cue phrase interval" disabled={options.mode!=='interval'} value={options.bars} onChange={e=>change({bars:Number(e.target.value)})}>{[4,8,16,32].map(n=><option key={n} value={n}>{n} bars</option>)}</select></label></fieldset>
        <fieldset><legend>Protection and labels</legend><label><input type="checkbox" checked disabled/> Prohibit overwriting existing cues</label><small>Existing cue positions and labels are always preserved.</small><label><input type="checkbox" checked={options.labels} onChange={e=>change({labels:e.target.checked})}/> Add section labels to generated cues</label></fieldset>
        <p>Auto mode estimates section boundaries from changes in audio energy and snaps to your beat grid. Review by ear; an uncertain drop is left unmarked.</p>
      </section><section className="cue-analysis-pads"><h3>Deck {index+1} · {deck?.track?.title||'Load a track'}</h3>{deck?.hotCues.map((cue,slot)=><label key={`${deck.track?.id}-${slot}-${cue}`}><b>{String.fromCharCode(65+slot)}</b><span>{cue===null?'Empty':`${cue.toFixed(2)}s`}</span><input aria-label={`Hot cue ${String.fromCharCode(65+slot)} label`} disabled={cue===null} maxLength={64} defaultValue={deck.hotCueLabels[slot]||''} placeholder="Cue label" onBlur={e=>engine?.renameHotCue(index,slot,e.target.value)}/></label>)}<small>Positions and labels save on this Mac and the connected USB.</small></section></div>
      <footer><button onClick={()=>change(defaultCueAnalysis)}>Reset settings</button><button disabled={!deck?.buffer} onClick={()=>{const added=engine?.analyzeCues(index,options);setNotice(`${added||0} new cues added. Existing cues preserved.`)}}>Analyze cues · Deck {index+1}</button><button disabled={!deck?.buffer||deck.status.startsWith('Analyzing')} onClick={()=>{setNotice('Analyzing track…');void engine?.analyze(index).then(()=>setNotice(engine.decks[index].status))}}>Analyze BPM + key + cues</button></footer><output role="status">{notice}</output>
    </ConsoleDialog></>;
}
