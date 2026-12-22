/** Shared audio-clock envelopes for every video, including user imports. */
export type VfxAudioClock = {time:number;bpm:number;beat?:number;dropBeat?:number|null;bass?:number;attack?:number;transportRate?:number;screenGain?:number};
const finite=(value:number|undefined,fallback=0)=>Number.isFinite(value)?value!:fallback;
const unit=(value:number|undefined)=>Math.max(0,Math.min(1,finite(value)));
export function videoReactionAt(clock:VfxAudioClock|undefined,hit:number,playing:boolean){
 if(!playing)return {beat:0,bass:0,impact:0,zoom:0,brightness:.8};
 const bpm=Math.max(30,finite(clock?.bpm,120));
 const beat=Math.max(0,finite(clock?.beat,finite(clock?.time)*bpm/60));
 const pulse=clock?Math.exp(-(beat%1)*10):0;
 const bass=unit(clock?.bass);
 const dropAge=clock?.dropBeat;
 const drop=dropAge!==null&&dropAge!==undefined&&Number.isFinite(dropAge)&&dropAge>=0?Math.exp(-dropAge*5):0;
 const impact=Math.max(unit(hit),unit(clock?.attack),drop);
 return {beat:pulse,bass,impact,zoom:Math.min(.12,pulse*.035+bass*.035+impact*.05),brightness:.8+pulse*.12+bass*.08+impact*.15};
}

/** Audio-time selection: a drop chooses once, seeking restores it, ordinary beats never advance it. */
export function dropMediaAt(time:number,drops:readonly number[],bpm:number,count:number,dropBars=4){
 const size=Math.max(1,Math.floor(finite(count,1)));
 let low=0,high=drops.length;
 while(low<high){const middle=(low+high)>>>1;if(drops[middle]<=time)low=middle+1;else high=middle;}
 const start=drops[low-1];
 const age=start===undefined?Infinity:Math.max(0,(time-start)*Math.max(30,finite(bpm,120))/60);
 const index=Math.max(0,low-1)%size;
 return {index,dropCount:low,next:(index+1)%size,active:start!==undefined&&age<Math.max(1,dropBars)*4,start:start??0,time:start===undefined?0:Math.max(0,time-start)};
}

/** Source-time integration already includes deck speed; multiply it only into the DOM decoder rate. */
export function videoPlaybackRates(visualRate:number,authoredBpm:number|null,bpm:number,transportRate=1){
 const bound=(v:number)=>Math.max(.1,Math.min(4,finite(v,1)));
 const sourceRate=bound(finite(visualRate,1)*(authoredBpm?Math.max(30,finite(bpm,120))/authoredBpm:1));
 return {sourceRate,playbackRate:bound(sourceRate*Math.max(.1,finite(transportRate,1)))};
}

/** Direct phase after a seek, gentle decoder trim for ordinary frame jitter. */
export function videoSyncAt(sourceTime:number,sourceRate:number,rate:number,duration:number,current:number,previous:number,playing:boolean,elapsedMs:number){
 const target=((sourceTime*sourceRate%duration)+duration)%duration;
 const drift=((target-current+duration*1.5)%duration)-duration*.5;
 const jumped=previous<0 || sourceTime<previous-.006 || sourceTime-previous>.22;
 const seek=Math.abs(drift)>(jumped||!playing?.02:.105) && (jumped||elapsedMs>240);
 const trim=playing&&!seek&&Math.abs(drift)>.016 ? Math.max(-.075,Math.min(.075,drift*.9)) : 0;
 return {target,seek,rate:Math.max(.1,Math.min(4,rate*(1+trim)))};
}
