"use client";
import {Pause,Play,SkipBack,SkipForward,RotateCcw,RotateCw,ListMusic} from 'lucide-react';
import {useLocalPlayback,useLocalPlaybackControls} from './local-playback-provider';
import {TrackArtwork} from './track-artwork';
const clock=(time:number)=>`${Math.floor(Math.max(0,time)/60)}:${String(Math.floor(Math.max(0,time)%60)).padStart(2,'0')}`;
export function StagePlaybackBar({external=false}:{external?:boolean}){
 const player=useLocalPlayback();
 const ready=!!player.currentTrack&&!external;
 return <div className="stage-playback-bar" role="region" aria-label="Stage music controls">
  <div className="stage-now-playing">{player.currentTrack&&!external&&<TrackArtwork track={player.currentTrack} className="size-9 shrink-0"/>}<div><strong>{external?'Rekordbox live input':player.currentTrack?.title||'No track selected'}</strong><small>{external?'Control playback on your DJ software':player.currentTrack?.artist||player.currentTrack?.sourceName||'Choose a track from your library'}</small></div></div>
  <div className="stage-transport-buttons">
   <button aria-label="Stage previous track" disabled={!ready||!player.canGoPrevious} onClick={()=>void player.previous()}><SkipBack size={16}/></button>
   <button aria-label="Stage seek back 10 seconds" disabled={!ready} onClick={()=>player.seek(Math.max(0,player.currentTime-10))}><RotateCcw size={16}/><small>10</small></button>
   <button className="stage-play-toggle" aria-label={player.playing?'Pause stage music':'Play stage music'} disabled={!ready} onClick={()=>void player.toggle()}>{player.playing?<Pause size={17} fill="currentColor"/>:<Play size={17} fill="currentColor"/>}</button>
   <button aria-label="Stage seek forward 10 seconds" disabled={!ready} onClick={()=>player.seek(Math.min(player.duration,player.currentTime+10))}><RotateCw size={16}/><small>10</small></button>
   <button aria-label="Stage next track" disabled={!ready||!player.queue.length} onClick={()=>void player.next()}><SkipForward size={16}/></button>
  </div>
  <label className="stage-seek"><span>{external?'—':clock(player.currentTime)}</span><input aria-label="Seek stage music" type="range" min={0} max={player.duration||1} step={.1} disabled={!ready} value={Math.min(player.duration||1,player.currentTime)} onChange={event=>player.seek(Number(event.target.value))}/><span>{external?'—':clock(player.duration)}</span></label>
  <StageQueueButton/>
 </div>;
}

export function StageQueueButton(){
 const player=useLocalPlaybackControls();
 return <button className="stage-queue-button" aria-label="Manage stage music queue" aria-expanded={player.queueOpen} onClick={()=>player.toggleQueue('top')}><ListMusic size={17}/><span>Queue</span><b>{player.queue.length}</b></button>;
}
