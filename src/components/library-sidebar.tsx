'use client';
import {useMemo,useState} from 'react';
import Link from 'next/link';
import {BookOpen,Home,Library,ListPlus,Play,Plus,Search,Usb,Users,Waves,X,Zap} from 'lucide-react';
import {WompBrand} from './womp-brand';
import {PlaylistArtwork} from './playlist-artwork';
import type {LocalPlaylist} from '@/lib/local-audio/types';
import './library-sidebar.css';

type Surface='home'|'tracks'|'artists'|'analysis'|'laser'|'playlists';
export function LibrarySidebar({surface,activePlaylistId,artistSelected,playlists,trackCount,onNavigate,onTracks,onArtists,onPlaylist,onCreate,onSearch}:{surface:Surface;activePlaylistId:string|null;artistSelected:boolean;playlists:LocalPlaylist[];trackCount:number;onNavigate:(surface:Surface)=>void;onTracks:()=>void;onArtists:()=>void;onPlaylist:(playlist:LocalPlaylist)=>void;onCreate:()=>void;onSearch:()=>void}){
 const [query,setQuery]=useState('');
 const filtered=useMemo(()=>{const q=query.trim().toLocaleLowerCase();return q?playlists.filter(p=>`${p.name} ${p.usbVolumeName||''}`.toLocaleLowerCase().includes(q)):playlists;},[playlists,query]);
 const item=(key:Surface,label:string,icon:React.ReactNode,onClick=()=>onNavigate(key),active=surface===key,count?:number)=><button type="button" className={`sidebar-link w-full ${active?'active':''}`} aria-current={active?'page':undefined} onClick={onClick}>{icon}<span>{label}</span>{count!==undefined&&<small className="ml-auto tabular-nums">{count}</small>}</button>;
 return <aside className="womp-sidebar" aria-label="Workspace sidebar">
 <Link href="/" aria-label=".womp home" className="womp-home-brand"><WompBrand/></Link>
 <nav className="womp-primary-nav" aria-label="Workspace navigation">
 <span className="womp-nav-heading">LIVE</span>
 <Link href="/perform" className="sidebar-link"><Play size={18}/><span>Perform</span></Link>
 {item('laser','Visuals & lighting',<Zap size={18}/>)}
 <span className="womp-nav-heading">COLLECTION</span>
 {item('home','Home',<Home size={18}/>)}
 {item('tracks','Music',<Library size={18}/>,onTracks,surface==='tracks'&&!activePlaylistId&&!artistSelected,trackCount)}
 {item('artists','Artists',<Users size={18}/>,onArtists,surface==='artists'||artistSelected)}
 {item('playlists','Playlists',<ListPlus size={18}/>,undefined,surface==='playlists',playlists.length)}
 <button type="button" className="sidebar-link womp-library-search" onClick={onSearch}><Search size={17}/><span>Search music</span><kbd>⌘K</kbd></button>
 </nav>
 <section className="womp-playlist-section" aria-label="Your playlists"><header><span className="womp-nav-heading">YOUR PLAYLISTS</span><button type="button" aria-label="Create playlist" onClick={onCreate}><Plus size={18}/></button></header>
 <label className="womp-playlist-search"><Search size={14}/><input aria-label="Search sidebar playlists" type="search" placeholder="Find a playlist or USB…" value={query} onChange={e=>setQuery(e.target.value)}/>{query&&<button type="button" aria-label="Clear playlist search" onClick={()=>setQuery('')}><X size={13}/></button>}</label>
 <div className="womp-playlist-scroll">{filtered.map(p=><button type="button" key={p.id} className={`playlist-link ${activePlaylistId===p.id?'active':''}`} aria-current={activePlaylistId===p.id?'page':undefined} title={p.name} onClick={()=>onPlaylist(p)}><PlaylistArtwork playlist={p} className="size-9"/><span className="min-w-0 flex-1 truncate text-left">{p.name}<small className="block truncate">{p.usbVolumeName?`USB · ${p.usbVolumeName}${p.usbConnected===false?' · Offline':''}`:'On this Mac'}</small></span><small className="tabular-nums">{p.trackIds.length}</small></button>)}{!filtered.length&&<p className="womp-sidebar-empty">{query?'No matching playlists.':'Create a playlist to organize your set.'}</p>}</div></section>
 <nav className="womp-tools-nav" aria-label="Library tools"><Link href="/local-library" className="sidebar-link"><Usb size={17}/><span>USB drives</span></Link><details><summary>Tools & help</summary>{item('analysis','Audio analysis',<Waves size={17}/>)}<Link href="/usb-guide" className="sidebar-link"><BookOpen size={17}/><span>USB guide</span></Link></details></nav>
 </aside>;
}
