import type {SongMarker} from './song-show';
export function markerSection(label:string):SongMarker['section']|undefined{
 if(/^drop\b/i.test(label))return 'Drop';
 if(/^(build|riser|buildup)\b/i.test(label))return 'Build';
 if(/^(intro|outro|break|breakdown|quiet)\b/i.test(label))return 'Quiet';
 if(/^(verse|chorus|groove)\b/i.test(label))return 'Groove';
}
/** Saved musical labels win over imported cues at the same position. */
export function songMarkers(hotCues:readonly (number|null)[]=[],labels:readonly (string|null)[]=[],imported:readonly {timeMs:number;label?:string|null}[]=[]):SongMarker[]{
 const markers=new Map<number,SongMarker>();
 const add=(time:number,label:string)=>{const section=markerSection(label);if(section&&Number.isFinite(time)&&time>=0)markers.set(Math.round(time*100),{time,section});};
 for(const cue of imported)add(cue.timeMs/1000,cue.label??'');
 hotCues.forEach((time,index)=>{if(time!==null)add(time,labels[index]??'');});
 return [...markers.values()].sort((a,b)=>a.time-b.time);
}
