"use client";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Search, Save, Upload, ListMusic, Library, Usb, Users, Disc3, Clock3, Folder, Columns2 } from "lucide-react";
import {readLocalJson} from "@/lib/local-audio/client-json";
import type { LocalTrack, LocalPlaylist } from "@/lib/local-audio/types";
import { TrackArtwork } from "@/components/track-artwork";
import { VirtualTrackList } from "@/components/virtual-track-list";
import { TrackPreview } from "./track-preview";
import { ResizeHandle } from "./resize-handle";
import {ReferenceSubBrowser} from "./reference-sub-browser";
function initial(key: string, fallback: number, min: number, max: number) {
  try {
    const v = Number(localStorage.getItem(key));
    return v ? Math.min(max, Math.max(min, v)) : fallback;
  } catch {
    return fallback;
  }
}
export function PerformanceBrowser({
  tracks,
  selected,
  load,
  save,
  recall,
  saved,
  referenceLayout=false,
  playingTrackIds=[],
}: {
  referenceLayout?:boolean;
  playingTrackIds?:string[];
  tracks: LocalTrack[];
  selected: number;
  load: (index: number, id: string) => void;
  save: () => void;
  recall: () => void;
  saved: boolean;
}) {
  const [railView,setRailView]=useState('all');
  const [columnView,setColumnView]=useState(true),[folder,setFolder]=useState(''),[subBrowser,setSubBrowser]=useState(false);
  const [rekordboxPlaylists,setRekordboxPlaylists]=useState<(LocalPlaylist&{folderPath:string;sourceName:string;missingTracks:number;totalTracks:number})[]>([]);
  const [librarySource,setLibrarySource]=useState<'collection'|'rekordbox'>('collection');
  const [rekordboxError,setRekordboxError]=useState('');
  useEffect(()=>{
    let alive=true;
    let inFlight=false;
    const refresh=()=>{if(inFlight||document.hidden)return;inFlight=true;void fetch('/api/local/rekordbox-playlists').then(async r=>{if(!r.ok)throw Error();return r.json()}).then(v=>{if(alive){setRekordboxPlaylists(v.playlists||[]);setRekordboxError('')}}).catch(()=>{if(alive)setRekordboxError('Rekordbox USB unavailable')}).finally(()=>{inFlight=false;});};
    refresh();const timer=setInterval(refresh,10000);document.addEventListener('visibilitychange',refresh);return()=>{alive=false;clearInterval(timer);document.removeEventListener('visibilitychange',refresh)};
  },[]);
  const [query, setQuery] = useState(""),
    [playlists, setPlaylists] = useState<LocalPlaylist[]>([]),
    [playlist, setPlaylist] = useState("all");
  const [navigationQuery,setNavigationQuery]=useState("");
  const [width, setWidth] = useState(() =>
      initial("womp-dj-sidebar", 240, 200, 420),
    ),
    [height, setHeight] = useState(() =>
      initial("womp-dj-browser-height-v2", 150, 150, 1600),
    );
  const [browseIndex,setBrowseIndex]=useState(0);
  const [previews,setPreviews]=useState(()=>{try{return localStorage.getItem('womp-browser-previews')!=='false'}catch{return true}});
  const [facet,setFacet]=useState<'all'|'artist'|'album'|'date'>('all');
  const [facetValue,setFacetValue]=useState('');
  const [sort,setSort]=useState<'title'|'artist'|'bpm'|'key'|'time'|null>(null);
  const [descending,setDescending]=useState(false);
  const changeSort=(next:typeof sort)=>{setDescending(sort===next?!descending:false);setSort(next)};
  const groups=useMemo(()=>facet==='artist'||facet==='album'?Array.from(new Set(tracks.map(t=>(facet==='artist'?t.artist:t.album)||'Unknown'))).sort((a,b)=>a.localeCompare(b)):[],[tracks,facet]);
  const deferredQuery=useDeferredValue(query);
  const tracksById=useMemo(()=>new Map(tracks.map(t=>[t.id,t])),[tracks]);
  const browserRef = useRef<HTMLElement>(null);
  const navigationScrollRef=useRef<HTMLElement>(null);
  useEffect(()=>{if(navigationScrollRef.current)navigationScrollRef.current.scrollTop=0;},[navigationQuery,librarySource]);
  const [availableHeight,setAvailableHeight]=useState(800);
  useEffect(() => {
    const parent=browserRef.current?.parentElement;
    if(!parent)return;
    const observer=new ResizeObserver(()=>setAvailableHeight(parent.clientHeight));
    observer.observe(parent);return()=>observer.disconnect();
  },[]);
  const controlReserve=414;
  const maxHeight=Math.max(150,availableHeight-224);
  const effectiveHeight=referenceLayout?Math.min(maxHeight,Math.max(150,height)):availableHeight<564?maxHeight:Math.min(maxHeight,Math.max(height,availableHeight-controlReserve));
  const libraryFocus=referenceLayout?height>=maxHeight-2&&height>150:availableHeight-effectiveHeight<controlReserve-5;
  const resizeBrowser=(value:number)=>{setHeight(value);localStorage.setItem("womp-dj-browser-height-v2",String(value));};
  const navigationEntries=[...playlists.map(p=>({id:p.id,name:p.name,count:p.trackIds.length,detail:"Saved playlist",kind:"collection"})),...rekordboxPlaylists.map(p=>({id:p.id,name:p.name,count:p.trackIds.length,detail:[p.sourceName,p.folderPath].filter(Boolean).join(" / "),kind:"rekordbox"}))].filter(p=>navigationQuery?`${p.name} ${p.detail}`.toLowerCase().includes(navigationQuery.toLowerCase()):p.kind===librarySource);
  const folders=useMemo(()=>Array.from(new Set(rekordboxPlaylists.flatMap(p=>{const parts=[p.sourceName,...p.folderPath.split(/[\\/]/)].filter(Boolean);return parts.map((_,i)=>parts.slice(0,i+1).join('/'));}))).sort((a,b)=>a.localeCompare(b)),[rekordboxPlaylists]);
  const columnEntries=navigationEntries.filter(p=>!folder||folder.startsWith('__')||p.kind==='collection'||(()=>{const entry=rekordboxPlaylists.find(r=>r.id===p.id);const path=entry?[entry.sourceName,entry.folderPath.replaceAll('\\','/')].filter(Boolean).join('/'):'';return path===folder||path?.startsWith(folder+'/')})());
  const choosePlaylist=(id:string)=>{setRailView(librarySource==='rekordbox'?'usb':'saved');setPlaylist(id);setFacet('all');setFacetValue('');setBrowseIndex(0);};
  const chooseFacet=(value:'all'|'artist'|'album'|'date')=>{setRailView(value);setPlaylist('all');setFacet(value);setFacetValue('');setBrowseIndex(0);};
  useEffect(() => {
    void readLocalJson<{playlists:LocalPlaylist[]}>("/api/local/playlists")
      .then((v) => setPlaylists(v.playlists || []))
      .catch(() => {});
  }, []);
  const active = [...playlists,...rekordboxPlaylists].find((p) => p.id === playlist);
  const source = useMemo(()=>active
    ? active.trackIds
        .map((id) => tracksById.get(id))
        .filter((t): t is LocalTrack => !!t)
    : tracks,[active,tracks,tracksById]);
  const filtered = useMemo(()=>source.filter(t=>`${t.title} ${t.artist||''}`.toLowerCase().includes(deferredQuery.toLowerCase())&&(!facetValue||(facet==='artist'?t.artist||'Unknown':t.album||'Unknown')===facetValue)).sort((a,b)=>{
    const order=sort==='title'?a.title.localeCompare(b.title):sort==='artist'?(a.artist||a.sourceName).localeCompare(b.artist||b.sourceName):sort==='bpm'?(a.bpm||0)-(b.bpm||0):sort==='time'?(a.durationSecs||0)-(b.durationSecs||0):sort==='key'?(a.musicalKey||'').localeCompare(b.musicalKey||''):facet==='date'?b.modifiedAtMs-a.modifiedAtMs:0;
    return descending?-order:order;
  }),[source,deferredQuery,facetValue,facet,sort,descending]);
  const selectedBrowseIndex=Math.min(browseIndex,Math.max(0,filtered.length-1));
  const controllerRef=useRef({filtered,load,browseIndex});
  useEffect(()=>{controllerRef.current={filtered,load,browseIndex:selectedBrowseIndex};},[filtered,load,selectedBrowseIndex]);
  useEffect(()=>{
    const handle=(event:Event)=>{
      const {delta,deck}=(event as CustomEvent<{delta:number;deck?:number}>).detail;
      const current=controllerRef.current;
      if(!current.filtered.length)return;
      const index=Math.max(0,Math.min(current.filtered.length-1,current.browseIndex+delta));
      controllerRef.current.browseIndex=index;setBrowseIndex(index);
      if(deck!==undefined&&current.filtered[index])current.load(deck,current.filtered[index].id);
    };
    window.addEventListener('womp-controller-browser',handle);
    return()=>window.removeEventListener('womp-controller-browser',handle);
  },[]);
  return (
    <section
      ref={browserRef}
      className="perform-browser dj-browser"
      data-library-focus={libraryFocus}
      data-previews={previews}
      data-reference={referenceLayout}
      data-sub-browser={referenceLayout&&subBrowser}
      aria-label="Performance music browser"
      style={{ height: effectiveHeight }}
    >
      <ResizeHandle
        axis="y"
        label="Browser height"
        direction={-1}
        value={effectiveHeight}
        min={150}
        max={maxHeight}
        onChange={resizeBrowser}
      />
      <header>
        {referenceLayout&&<button aria-label="Toggle sub-browser" aria-pressed={subBrowser} onClick={()=>setSubBrowser(!subBrowser)}><Columns2 size={13}/> Sub-browser</button>}
        <button className="dj-library-expand" aria-label={libraryFocus?"Show full deck controls":"Expand music library"} aria-pressed={libraryFocus} onClick={()=>resizeBrowser(libraryFocus?150:maxHeight)}>{libraryFocus?"↓ Show decks":"↑ Expand library"}</button>
        <div>
          <h2>{active?.name || facetValue || "Collection"}</h2>
          <span>
            {filtered.length} tracks · Load into Deck {selected + 1}
          </span>
        </div>
        <label>
          <Search size={14} />
          <input
            aria-label="Search performance library"
            value={query}
            onChange={(e) => {setQuery(e.target.value);setBrowseIndex(0);}}
            placeholder="Search tracks or artists"
          />
        </label>
        <button aria-label="Show waveform previews" aria-pressed={previews} onClick={()=>{setPreviews(!previews);localStorage.setItem('womp-browser-previews',String(!previews))}}>Preview</button>
        <button onClick={save}>
          <Save size={14} />
          {saved ? "Save State again" : "Save State"}
        </button>
        <button onClick={recall}>
          <Upload size={14} /> Recall State
        </button>
      </header>
      <div className="dj-browser-body">
        {referenceLayout&&<nav className="rb-source-rail" aria-label="Browser source rail">
        <button title="All tracks" aria-label="Browse all tracks" aria-pressed={railView==='all'} onClick={()=>chooseFacet('all')}><Library size={17}/></button>
        <button title="Saved playlists" aria-label="Browse saved playlists" aria-pressed={railView==='saved'} onClick={()=>{setLibrarySource('collection');setRailView('saved');setNavigationQuery('');setFolder('');}}><ListMusic size={17}/></button>
        <button title="Rekordbox USB playlists" aria-label="Browse Rekordbox USB playlists" aria-pressed={railView==='usb'} onClick={()=>{setLibrarySource('rekordbox');setRailView('usb');setNavigationQuery('');setFolder('');}}><Usb size={17}/></button>
        <button title="Artists" aria-label="Browse artists" aria-pressed={railView==='artist'} onClick={()=>chooseFacet('artist')}><Users size={17}/></button>
        <button title="Albums" aria-label="Browse albums" aria-pressed={railView==='album'} onClick={()=>chooseFacet('album')}><Disc3 size={17}/></button>
        <button title="Recent tracks" aria-label="Browse recent tracks" aria-pressed={railView==='date'} onClick={()=>chooseFacet('date')}><Clock3 size={17}/></button>
        </nav>}
        <aside className="dj-library-sidebar" style={{width:referenceLayout&&columnView?Math.max(280,width):width}} data-view={referenceLayout&&columnView?"columns":"tree"} aria-label="Library and playlist navigation">
          <label className="dj-navigation-search"><Search size={14}/><input aria-label="Search playlists and folders" placeholder="Find playlist or folder…" value={navigationQuery} onChange={event=>setNavigationQuery(event.target.value)}/>{navigationQuery&&<button aria-label="Clear playlist search" onClick={()=>setNavigationQuery("")}>×</button>}</label>
          <div className="rb-library-sources" role="group" aria-label="Playlist source">
            <button aria-pressed={librarySource==='collection'} onClick={()=>{setLibrarySource('collection');setRailView('saved');setNavigationQuery('')}}>Saved · {playlists.length}</button>
            <button aria-pressed={librarySource==='rekordbox'} onClick={()=>{setLibrarySource('rekordbox');setRailView('usb');setNavigationQuery('')}}>USB · {rekordboxPlaylists.length}</button>
          </div>
          {referenceLayout&&<div className="rb-navigation-view" role="group" aria-label="Playlist navigation layout"><button aria-pressed={!columnView} onClick={()=>setColumnView(false)}>Tree View</button><button aria-pressed={columnView} onClick={()=>setColumnView(true)}>Column View</button></div>}
          {referenceLayout&&columnView&&facet==='all'?<div className="rb-navigation-columns"><nav aria-label="Playlist folders"><button className={!folder?'active':''} onClick={()=>{setFolder('');chooseFacet('all');}}><Library size={12}/><span>All tracks</span></button><button className={folder==='__saved'?'active':''} onClick={()=>{setLibrarySource('collection');setRailView('saved');setFolder('__saved');}}><Folder size={12}/><span>Saved playlists</span></button><button className={folder==='__usb'?'active':''} onClick={()=>{setLibrarySource('rekordbox');setRailView('usb');setFolder('__usb');}}><Usb size={12}/><span>USB playlists</span></button>{librarySource==='rekordbox'&&folders.map(path=><button key={path} title={path} className={folder===path?'active':''} onClick={()=>setFolder(path)}><Folder size={12}/><span>{path.split('/').at(-1)}</span></button>)}</nav><nav ref={navigationScrollRef} aria-label="Playlists in selected folder">{columnEntries.map(p=><button key={p.id} className={playlist===p.id?'active':''} title={`${p.name} · ${p.count} tracks`} aria-current={playlist===p.id?'page':undefined} onClick={()=>choosePlaylist(p.id)}><ListMusic size={12}/><span>{p.name}</span><small>{p.count}</small></button>)}{!columnEntries.length&&<p className="dj-sidebar-empty">No playlists in this folder.</p>}</nav></div>:<nav ref={navigationScrollRef} className="dj-sidebar-scroll" aria-label="Browse your music">
            {!navigationQuery&&<><div className="dj-sidebar-heading">COLLECTION</div>
            <button aria-current={playlist==='all'&&facet==='all'?'page':undefined} className={playlist==='all'&&facet==='all'?'active':''} onClick={()=>{setPlaylist('all');setFacet('all');setFacetValue('');setBrowseIndex(0)}}><ListMusic size={15}/><span>All tracks</span><small>{tracks.length}</small></button>
            <div className="dj-sidebar-shortcuts">{(['artist','album','date'] as const).map(value=><button key={value} className={playlist==='all'&&facet===value?'active':''} aria-pressed={playlist==='all'&&facet===value} onClick={()=>{setPlaylist('all');setFacet(value);setFacetValue('');setBrowseIndex(0)}}>{value==='artist'?'Artists':value==='album'?'Albums':'Recent'}</button>)}</div></>}
            <div className="dj-sidebar-heading">{navigationQuery?'SEARCH RESULTS':librarySource==='collection'?'SAVED PLAYLISTS':'REKORDBOX PLAYLISTS'}<small>{navigationEntries.length}</small></div>
            {navigationEntries.map(p=><button key={p.id} className={`dj-sidebar-playlist ${playlist===p.id?'active':''}`} aria-current={playlist===p.id?'page':undefined} title={`${p.name} · ${p.detail} · ${p.count} tracks`} onClick={()=>{setPlaylist(p.id);setFacet('all');setFacetValue('');setBrowseIndex(0)}}><ListMusic size={14}/><span><b>{p.name}</b><small>{p.detail}</small></span><small>{p.count}</small></button>)}
            {!navigationEntries.length&&<p className="dj-sidebar-empty">{navigationQuery?'No matching playlists or folders.':librarySource==='rekordbox'?'Connect a Rekordbox USB to browse its playlists.':'Your saved playlists appear here.'}</p>}
            {rekordboxError&&librarySource==='rekordbox'&&<p className="dj-sidebar-empty">{rekordboxError}</p>}
            {groups.length>0&&<><div className="dj-sidebar-heading">{facet==='artist'?'ARTISTS':'ALBUMS'}</div>{groups.filter(group=>!navigationQuery||group.toLowerCase().includes(navigationQuery.toLowerCase())).map(group=><button key={group} title={group} className={facetValue===group?'active':''} aria-current={facetValue===group?'page':undefined} onClick={()=>{setFacetValue(group);setBrowseIndex(0)}}><span>{group}</span></button>)}</>}
          </nav>}
        </aside>
        <ResizeHandle
          axis="x"
          label="Playlist sidebar width"
          value={width}
          min={200}
          max={420}
          onChange={(value) => {
            setWidth(value);
            localStorage.setItem("womp-dj-sidebar", String(value));
          }}
        />
        <div className="dj-track-table rb-primary-table" tabIndex={-1} onKeyDown={event=>{
          const target = event.target as HTMLElement;
          if (target.closest("button, input, select") || !filtered.length) return;
          if (event.key === "ArrowDown" || event.key === "ArrowUp") {
            event.preventDefault();
            const direction = event.key === "ArrowDown" ? 1 : -1;
            setBrowseIndex(index=>Math.max(0,Math.min(index + direction,filtered.length - 1)));
            event.currentTarget.focus({preventScroll:true});
          }
          if (event.key === "Enter") {
            const track = filtered[selectedBrowseIndex];
            if (track?.available) {
              event.preventDefault();
              load(event.shiftKey ? 1 - selected : selected,track.id);
            }
          }
        }}>
          <div className="dj-track-head">
            <span>#</span>
            {previews&&<span>Preview</span>}
            <button onClick={()=>changeSort('title')}>Title {sort==='title'?(descending?'↓':'↑'):''}</button>
            <button className="rb-row-artist" onClick={()=>changeSort("artist")}>Artist {sort==="artist"?(descending?"↓":"↑"):""}</button>
            <button onClick={()=>changeSort("bpm")}>BPM {sort==="bpm"?(descending?"↓":"↑"):""}</button>
            <button onClick={()=>changeSort("key")}>Key {sort==="key"?(descending?"↓":"↑"):""}</button>
            <button onClick={()=>changeSort("time")}>Time {sort==="time"?(descending?"↓":"↑"):""}</button>
            <span title="Load into a deck">Deck</span>
          </div>
          <VirtualTrackList
            count={filtered.length}
            getItemKey={index=>filtered[index].id}
            rowHeight={referenceLayout ? 28 : 38}
            activeIndex={selectedBrowseIndex}
            renderRow={(index) => {
              const track = filtered[index];
              return (
                <div
                  className={`perform-library-row ${index===selectedBrowseIndex ? "controller-selected" : ""}`}
                  data-playing={playingTrackIds.includes(track.id)}
                  tabIndex={index===selectedBrowseIndex?0:-1}
                  onFocus={event=>{if(event.target===event.currentTarget)setBrowseIndex(index);}}
                  data-alternate={index%2===1}
                  aria-label={`${track.title}, ${track.artist||track.sourceName}`}
                  onClick={()=>setBrowseIndex(index)}
                  draggable={track.available}
                  onDragStart={(e) => {
                    e.dataTransfer.setData(
                      "application/x-womp-track",
                      track.id,
                    );
                    e.dataTransfer.effectAllowed = "copy";
                  }}
                  onDoubleClick={() => { if (track.available) load(selected, track.id); }}
                >
                  <span className="dj-row-number">{index + 1}</span>
                  {previews&&<TrackPreview key={track.id} track={track}/>}
                  <div className="dj-track-name" title={track.title}>
                    <TrackArtwork track={track} className="size-5" />
                    <b>{track.title}</b>
                  </div>
                  <span className="rb-row-artist" title={track.artist || track.sourceName}>{track.artist || track.sourceName}</span>
                  <span>{track.bpm || "—"}</span>
                  <span>{track.musicalKey || "—"}</span>
                  <span>
                    {Math.floor((track.durationSecs || 0) / 60)}:
                    {String(
                      Math.floor((track.durationSecs || 0) % 60),
                    ).padStart(2, "0")}
                  </span>
                  <div className="dj-row-load" onDoubleClick={event=>event.stopPropagation()}>
                    {[0,1].map(deck=><button key={deck} title={`Load into Deck ${deck+1}`} aria-label={`Load ${track.title} into deck ${deck+1}`} data-target={selected===deck} disabled={!track.available} onClick={event=>{event.stopPropagation();setBrowseIndex(index);load(deck,track.id);}}>{deck+1}</button>)}
                  </div>
                </div>
              );
            }}
          />
          {!filtered.length && (
            <p className="dj-empty">
              {active
                ? "No tracks in this playlist. Add tracks from the main library."
                : "No matching tracks."}
            </p>
          )}
        </div>
        {referenceLayout&&subBrowser&&<ReferenceSubBrowser tracks={tracks} playlists={[...playlists,...rekordboxPlaylists]} selected={selected} load={load} playingTrackIds={playingTrackIds}/>}
      </div>
    </section>
  );
}
