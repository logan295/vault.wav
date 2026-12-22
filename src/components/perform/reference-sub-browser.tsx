'use client';
import {useDeferredValue,useMemo,useState} from 'react';
import {Search,Usb,Unplug,List,Rows3} from 'lucide-react';
import type {LocalPlaylist,LocalTrack} from '@/lib/local-audio/types';
import {VirtualTrackList} from '@/components/virtual-track-list';
import {TrackArtwork} from '@/components/track-artwork';
export function ReferenceSubBrowser({tracks,playlists,selected,load,playingTrackIds}:{tracks:LocalTrack[];playlists:LocalPlaylist[];selected:number;load:(index:number,id:string)=>void;playingTrackIds:string[]}){
 const [query,setQuery]=useState(''),[playlist,setPlaylist]=useState('all'),[index,setIndex]=useState(0),[compact,setCompact]=useState(false);
 const deferred=useDeferredValue(query);
 const results=useMemo(()=>{
  const ids=playlists.find(p=>p.id===playlist)?.trackIds,allowed=ids?new Set(ids):null;
  const terms=deferred.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
  return tracks.filter(t=>(!allowed||allowed.has(t.id))&&terms.every(term=>`${t.title} ${t.artist||''} ${t.album||''}`.toLocaleLowerCase().includes(term)));
 },[tracks,playlists,playlist,deferred]);
 const active=Math.min(index,Math.max(0,results.length-1));
 function navigate(event:React.KeyboardEvent){
  if(event.key==='Enter'){event.preventDefault();const target=results[active];if(target?.available)load(selected,target.id);}
  if(event.key==='ArrowDown'||event.key==='ArrowUp'){event.preventDefault();setIndex(Math.max(0,Math.min(results.length-1,active+(event.key==='ArrowDown'?1:-1))));}
  if(event.key==='Home'||event.key==='End'){event.preventDefault();setIndex(event.key==='Home'?0:Math.max(0,results.length-1));}
 }
 return <section className="rb-sub-browser" aria-label="Sub-browser" data-density={compact?'compact':'summary'}>
  <header><select aria-label="Sub-browser playlist" value={playlist} onChange={e=>{setPlaylist(e.target.value);setIndex(0);}}><option value="all">Collection</option>{playlists.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
   <div className="rb-sub-view" role="group" aria-label="Sub-browser row layout"><button type="button" aria-label="Summary rows" title="Summary rows" aria-pressed={!compact} onClick={()=>setCompact(false)}><Rows3 size={14}/></button><button type="button" aria-label="Compact rows" title="Compact rows" aria-pressed={compact} onClick={()=>setCompact(true)}><List size={14}/></button></div>
   <label><Search size={12}/><input aria-label="Search sub-browser" type="search" placeholder="Search" value={query} onChange={e=>{setQuery(e.target.value);setIndex(0);}}/></label>
  </header>
  <div className="rb-summary-heading"><span title="Source availability" aria-label="Source availability"/><span title="Cue points">CUE</span><span>#</span><span>Summary</span><span>Album</span></div>
  <VirtualTrackList count={results.length} rowHeight={compact?28:44} getItemKey={i=>results[i].id} activeIndex={active} renderRow={i=>{
   const t=results[i],cueCount=t.performance?.hotCues?t.performance.hotCues.filter(c=>c!==null).length:(t.rekordbox?.cues.filter(c=>c.kind==='hot').length||0);
   return <button type="button" className="rb-summary-row" data-selected={i===active} data-playing={playingTrackIds.includes(t.id)} data-offline={!t.available} aria-label={`Browse ${t.title} in sub-browser${!t.available?' · source offline':''}`} aria-current={i===active?'true':undefined} onClick={()=>setIndex(i)} onDoubleClick={()=>{if(t.available)load(selected,t.id);}} draggable={t.available} onDragStart={e=>{e.dataTransfer.setData('application/x-womp-track',t.id);e.dataTransfer.effectAllowed='copy';}} onKeyDown={navigate}>
    <span className="rb-summary-source" title={t.available?`Available · ${t.sourceName}`:`Reconnect ${t.sourceName}`} aria-label={t.available?'Source available':'Source offline'}>{t.available?<Usb size={12}/>:<Unplug size={12}/>}</span>
    <span className="rb-summary-cues" title={`${cueCount} hot cues`}>{cueCount?<><i/>{cueCount}</>:'—'}</span><small className="rb-summary-number">{i+1}</small>
    <span className="rb-summary-name"><TrackArtwork track={t} className="rb-summary-art"/><span><strong title={t.title}>{t.title}</strong><small title={`${t.artist||t.sourceName} · ${t.bpm||'—'} BPM · ${t.musicalKey||'—'}`}>{t.artist||t.sourceName} <b>{t.bpm||'—'}</b> {t.musicalKey||'—'}</small></span></span><span className="rb-summary-album" title={t.album||''}>{t.album||'—'}</span>
   </button>;
  }}/>
  {!results.length&&<p className="dj-empty">No matching tracks.</p>}
  <footer>{results.length.toLocaleString()} tracks · {results[active]?.available?'Enter or double-click to load':results.length?'Reconnect source to load':'Search your collection'} · Deck {selected+1}</footer>
 </section>;
}
