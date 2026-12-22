"use client";

import Link from "next/link";
import { LibraryPageShell } from "@/components/library-page-shell";
import { VirtualTrackList } from "@/components/virtual-track-list";
import { TrackArtwork } from "@/components/track-artwork";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Disc3, HardDrive, LoaderCircle, Pause, Play, RefreshCw, Search, Usb, Waves } from "lucide-react";
import type { LocalTrack, LocalVolume } from "@/lib/local-audio/types";
import { audioQuality } from "@/lib/local-audio/format";
import { useLocalPlayback } from "@/components/local-playback-provider";

type VolumeResponse = { volumes: LocalVolume[]; error?: string };
type TracksResponse = { tracks: LocalTrack[]; scannedAt: string | null; error?: string };

async function fetchSnapshot() {
  const [volumeResponse, trackResponse] = await Promise.all([
    fetch("/api/local/volumes", { cache: "no-store" }),
    fetch("/api/local/tracks", { cache: "no-store" }),
  ]);
  const volumeBody = await volumeResponse.json() as VolumeResponse;
  const trackBody = await trackResponse.json() as TracksResponse;
  if (!volumeResponse.ok) throw new Error(volumeBody.error || "Could not detect USB drives.");
  if (!trackResponse.ok) throw new Error(trackBody.error || "Could not load the local library.");
  return { volumeBody, trackBody };
}

function duration(seconds: number | null) {
  if (!seconds) return "—";
  const rounded = Math.round(seconds);
  return `${Math.floor(rounded / 60)}:${String(rounded % 60).padStart(2, "0")}`;
}

export function LocalLibraryWorkspace() {
  const [volumes, setVolumes] = useState<LocalVolume[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [tracks, setTracks] = useState<LocalTrack[]>([]);
  const [query, setQuery] = useState("");
  const [sourceFilter,setSourceFilter]=useState("all");
  const [sort,setSort]=useState("original");
  const [loading, setLoading] = useState(true);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const { currentTrack, playing, play, toggle } = useLocalPlayback();

  const choices = useRef(new Map<string, boolean>());
  const revision = useRef(0);
  const load = useCallback(async (background = false, notice: string | null = null) => {
    const request = ++revision.current;
    if (!background) setLoading(true);
    try {
      const { volumeBody, trackBody } = await fetchSnapshot();
      if (request !== revision.current) return;
      const mounted = new Set(volumeBody.volumes.map(v => v.id));
      for (const id of choices.current.keys()) if (!mounted.has(id)) choices.current.delete(id);
      setVolumes(volumeBody.volumes);
      setSelected(new Set(volumeBody.volumes.filter(v => choices.current.get(v.id) ?? v.selected).map(v => v.id)));
      setTracks(trackBody.tracks);
      setSourceFilter(filter => trackBody.tracks.some(t => t.sourceName === filter) ? filter : "all");
      setMessage(notice);
    } catch (error) {
      if (request === revision.current) setMessage(error instanceof Error ? error.message : "Local library is unavailable.");
    } finally {
      if (request === revision.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const refresh = (event: Event) => void load(true, (event as CustomEvent<string | null>).detail);
    void load(true);
    window.addEventListener("womp-usb-changed", refresh);
    return () => window.removeEventListener("womp-usb-changed", refresh);
  }, [load]);

  function choose(id: string, include: boolean) {
    choices.current.set(id, include);
    setSelected(current => {
      const next = new Set(current);
      if (include) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  async function scan() {
    setScanning(true);
    setMessage(selected.size ? "Reading tracks and Rekordbox data from the selected drives…" : "Clearing active drive selection…");
    try {
      const response = await fetch("/api/local/scan", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ volumeIds: [...selected], visibleIds: volumes.map(v => v.id) }),
      });
      const body = await response.json() as { indexed?: number; skipped?: number; error?: string };
      if (!response.ok) throw new Error(body.error || "Scan failed.");
      choices.current.clear();
      await load();
      setMessage(`${body.indexed || 0} track${body.indexed === 1 ? "" : "s"} indexed${body.skipped ? ` · ${body.skipped} unreadable file${body.skipped === 1 ? "" : "s"} skipped` : ""}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Scan failed.");
    } finally {
      setScanning(false);
    }
  }

  async function togglePlay(track: LocalTrack) {
    if (!track.available) {
      setMessage(`Reconnect ${track.sourceName} to play this track.`);
      return;
    }
    try {
      if (currentTrack?.id === track.id) await toggle();
      else await play(track);
      setMessage(`Playing directly from ${track.sourceName} · app DSP bypassed`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "The browser could not start playback. Check the USB connection and try again.");
    }
  }

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return tracks.filter(track=>(sourceFilter==='all'||track.sourceName===sourceFilter)&&(!needle||`${track.title} ${track.artist||''} ${track.album||''} ${track.sourceName}`.toLowerCase().includes(needle))).sort((a,b)=>sort==='title'?a.title.localeCompare(b.title):sort==='bpm'?(a.bpm||0)-(b.bpm||0):sort==='duration'?(a.durationSecs||0)-(b.durationSecs||0):0);
  }, [query, tracks,sourceFilter,sort]);

  return <LibraryPageShell active="usb">
    <header className="usb-page-hero"><div className="usb-hero-art"><Usb/></div><div><small>Your music, connected</small><h1>USB library</h1><p>Your Rekordbox collection, ready to play. Browse the tracks, cues and playlists on your connected drives.</p><div className="usb-hero-stats"><span>{tracks.length.toLocaleString()} tracks</span><span>{volumes.length} connected {volumes.length===1?'drive':'drives'}</span><span>{tracks.filter(t=>t.rekordbox).length.toLocaleString()} Rekordbox tracks</span></div></div></header>
    <div className="usb-page-body">
      <section aria-labelledby="drives-heading"><div className="usb-section-title"><div><h2 id="drives-heading">Your drives</h2><p>USB drives scan automatically. Uncheck a drive and save to exclude it.</p></div><div className="usb-actions"><button className="usb-pill" disabled={loading||scanning} onClick={()=>void load()}><RefreshCw size={14} className={loading?'animate-spin':''}/>Detect drives</button><button className="usb-pill usb-pill-primary" disabled={loading||scanning||!volumes.length} onClick={()=>void scan()}>{scanning?<LoaderCircle size={15} className="animate-spin"/>:<Waves size={15}/>} {scanning?'Scanning…':'Save & scan'}</button></div></div>
      {loading?<p className="usb-status">Looking for mounted USB drives…</p>:!volumes.length?<div className="usb-empty">Connect a USB drive. If it doesn’t appear, choose Detect drives. <Link href="/usb-guide">Read the USB guide</Link></div>:<div className="usb-volume-grid">{volumes.map(volume=><label className="usb-volume-card" key={volume.id}><input type="checkbox" aria-label={`Include ${volume.name} in library`} checked={selected.has(volume.id)} disabled={scanning} onChange={event=>choose(volume.id,event.target.checked)}/><HardDrive size={24}/><span><strong>{volume.name}</strong><small>{volume.rekordboxDetected?'Rekordbox library detected':'Audio files'} · {selected.has(volume.id)?'Included':'Not selected'}</small></span></label>)}</div>}
      </section>
      {message&&<p className="usb-status" role="status">{message}</p>}
      <section aria-labelledby="usb-tracks-heading"><div className="usb-track-tools"><h2 id="usb-tracks-heading">Tracks<small>{filtered.length.toLocaleString()}</small></h2><div className="usb-actions"><label className="usb-search"><Search size={15}/><input aria-label="Search USB tracks" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search your USB collection"/></label><select aria-label="Filter USB tracks by source" value={sourceFilter} onChange={e=>setSourceFilter(e.target.value)}><option value="all">All drives</option>{Array.from(new Set(tracks.map(t=>t.sourceName))).map(name=><option key={name}>{name}</option>)}</select><select aria-label="Sort USB tracks" value={sort} onChange={e=>setSort(e.target.value)}><option value="original">Library order</option><option value="title">Title</option><option value="bpm">BPM</option><option value="duration">Duration</option></select></div></div>
      {!tracks.length?<div className="usb-empty"><Disc3 size={28} className="mx-auto mb-3"/>Select a drive and scan it to start your collection.</div>:!filtered.length?<div className="usb-empty">No tracks match your search. Try another title, artist or drive.</div>:<div className="usb-track-table"><div className="usb-track-head"><span>#</span><span>Title</span><span className="usb-track-album">Album</span><span>BPM</span><span className="usb-track-key">Key</span><span className="usb-track-source">Drive</span><span className="usb-track-cues">Cues</span><span>Time</span></div><VirtualTrackList key={`${query}:${sourceFilter}:${sort}`} count={filtered.length} rowHeight={62} renderRow={index=>{const track=filtered[index],isPlaying=currentTrack?.id===track.id&&playing;return <div className="usb-track-row" data-playing={isPlaying} data-offline={!track.available}><button aria-label={`${isPlaying?'Pause':'Play'} ${track.title}`} disabled={!track.available} onClick={()=>void togglePlay(track)}><span>{index+1}</span>{isPlaying?<Pause fill="currentColor"/>:<Play fill="currentColor"/>}</button><div className="usb-track-title"><TrackArtwork track={track} className="size-10"/><div><strong title={track.title}>{track.title}</strong><small>{track.artist||'Unknown artist'}</small></div></div><span className="usb-track-album" title={track.album||''}>{track.album||'—'}</span><span>{track.bpm||'—'}</span><span className="usb-track-key">{track.musicalKey||'—'}</span><span className="usb-track-source" title={audioQuality(track)}>{track.sourceName}{!track.available?' · Offline':''}</span><span className="usb-track-cues">{track.rekordbox?.cues.length||'—'}</span><span>{duration(track.durationSecs)}</span></div>}}/></div>}
      </section>
    </div>
  </LibraryPageShell>;
}
