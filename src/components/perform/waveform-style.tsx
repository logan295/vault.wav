'use client';
import {useSyncExternalStore} from 'react';
import type {WaveformStyle} from '@/lib/perform/draw-waveform';
const key='womp-waveform-style-v2',listeners=new Set<()=>void>();
function read():WaveformStyle{try{const v=localStorage.getItem(key);return v==='rgb'||v==='blue'||v==='rekordbox-rgb'?v:'three-band';}catch{return 'three-band';}}
function subscribe(listener:()=>void){listeners.add(listener);const storage=(e:StorageEvent)=>{if(e.key===key)listener();};window.addEventListener('storage',storage);return()=>{listeners.delete(listener);window.removeEventListener('storage',storage);};}
export function useWaveformStyle(){const style=useSyncExternalStore(subscribe,read,()=> 'three-band' as WaveformStyle);return [style,(value:WaveformStyle)=>{try{localStorage.setItem(key,value);}catch{return;}for(const listener of listeners)listener();}] as const;}
export function WaveformStyleSelect({label='Mixing waveform color style'}:{label?:string}){const[style,setStyle]=useWaveformStyle();return <select aria-label={label} value={style} onChange={e=>setStyle(e.target.value as WaveformStyle)}><option value="three-band">3Band · reference</option><option value="rgb">RGB · original</option><option value="rekordbox-rgb">RGB · spectral</option><option value="blue">Blue</option></select>;}
