/** An authored drop schedule is authoritative; detection is a fallback, never extra surprise drops. */
export function showDropSchedule(detected:readonly number[],explicit:readonly number[],bpm:number,anchor:number,duration:number,edgeResolution=.085){
 const valid=(at:number)=>Number.isFinite(at)&&at>=0&&at<duration;
 const beat=60/Math.max(30,bpm||120);
 const marked=[...explicit].filter(valid).sort((a,b)=>a-b).filter((at,i,all)=>!i||at-all[i-1]>.03);
 if(marked.length)return marked;
 const automatic=detected.filter(valid).map(at=>{const grid=anchor+Math.round((at-anchor)/beat)*beat;return Math.abs(grid-at)<=Math.min(.085,edgeResolution)&&valid(grid)?grid:at;}).filter(at=>!marked.some(cue=>Math.abs(cue-at)<Math.min(1,beat*1.5)));
 return [...marked,...automatic].sort((a,b)=>a-b).filter((at,i,all)=>!i||at-all[i-1]>.03);
}
