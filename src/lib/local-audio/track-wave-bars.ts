/** Source-derived overview bars; no synthetic/random waveform while loading. */
export function trackWaveBars(peaks:readonly number[],count:number){
 if(!peaks.length)return [];
 const finite=peaks.map(value=>Number.isFinite(value)?Math.max(0,value):0);
 const sorted=[...finite].sort((a,b)=>a-b);const ceiling=Math.max(.005,sorted[Math.floor(sorted.length*.98)]||1);
 return Array.from({length:Math.max(1,Math.floor(count))},(_,index)=>{const from=Math.floor(index*finite.length/count),to=Math.min(finite.length,Math.max(from+1,Math.floor((index+1)*finite.length/count)));let peak=0;for(let i=from;i<to;i++)peak=Math.max(peak,finite[i]||0);return Math.max(.025,Math.min(1,peak/ceiling));});
}
export function trackTimeFromPointer(x:number,left:number,width:number,duration:number){return Math.max(0,Math.min(1,(x-left)/Math.max(1,width)))*Math.max(0,duration);}
