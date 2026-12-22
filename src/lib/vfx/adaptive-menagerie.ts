export type MenageriePalette='ink'|'acid'|'solar';
export const MENAGERIE_TEXTURES=['logo','logo','logo','logo'].map(id=>`/vfx/adaptive-menagerie/${id}-sdf.png`);
export type MorphClock={build?:number;direction?:import("./venue-direction").CueDirection;stageLook?:number[];concert?:import("../local-audio/show-motion").ConcertMotion;time:number;bpm:number;beat?:number;beatOffset?:number;energy?:number;bass?:number;attack?:number;dropBeat?:number|null;mediaDropCount?:number;transportRate?:number;screenGain?:number};
const finite=(v:number|undefined,fallback=0)=>Number.isFinite(v)?v!:fallback;
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const x=clamp(v);return x*x*(3-2*x);};
/** Readable phrase holds; the final beat morph lands exactly on the next musical boundary. */
export function menagerieAt(clock:MorphClock,drops:readonly number[],wildness=1,speed=1,dropBars=4,playing=true){
 const bpm=Math.max(30,finite(clock.bpm,120)),time=Math.max(0,finite(clock.time));
 const offset=finite(clock.beatOffset,time-finite(clock.beat,time*bpm/60)*60/bpm);
 const beat=Math.max(0,finite(clock.beat,(time-offset)*bpm/60));
 const pace=Math.max(.25,Math.min(2,finite(speed,1)));
 const period=Math.max(8,Math.round(16/pace/4)*4),dropPeriod=Math.max(4,Math.round(4/pace/4)*4);
 const hold=Math.max(4,Math.min(64,finite(dropBars,4)*4));
 let count=Math.floor(beat/period),next=(count+1)*period,nextIsDrop=false,heavy=false;
 // Extra boundaries only inside drop windows. Set removes overlaps and ordinary phrase boundaries.
 const events=new Set<number>();
 const windows=drops.filter(at=>Number.isFinite(at)&&at>=0).map(at=>{
  if(time>=at&&time<at+hold*60/bpm)heavy=true;
  const start=Math.max(0,Math.ceil(Math.round((at-offset)*bpm/60)/4)*4);return {start,end:start+hold};
 }).sort((a,b)=>a.start-b.start);
 const merged:{start:number;end:number}[]=[];
 for(const window of windows){const last=merged[merged.length-1];if(last&&window.start<=last.end)last.end=Math.max(last.end,window.end);else merged.push({...window});}
 for(const window of merged){
  for(let edge=window.start;edge<window.end;edge+=dropPeriod){if(edge>0&&edge%period!==0)events.add(edge);}
 }
 for(const edge of events){if(edge<=beat){count++;}else if(edge<=next){next=edge;nextIsDrop=true;}}
 const width=nextIsDrop ? .5 : 1;
 const mix=smooth((beat-(next-width))/width);
 const amount=Math.max(0,Math.min(1.5,finite(wildness,1)));
 const energy=clamp(finite(clock.energy)),bass=clamp(finite(clock.bass));
 const dropAge=clock.dropBeat;
 heavy=heavy||(dropAge!==null&&dropAge!==undefined&&Number.isFinite(dropAge)&&dropAge>=0&&dropAge<hold);
 const punch=playing?Math.max(clamp(finite(clock.attack)),dropAge!==null&&dropAge!==undefined&&dropAge>=0?Math.exp(-dropAge*4):0):0;
 const beatPulse=playing?Math.exp(-(beat%1)*10):0;
 const drive=playing&&heavy?1:0;
 return {from:count%4,to:(count+1)%4,mix,phase:beat*Math.PI/4,
  warp:Math.min(.2,.025+amount*(.025+energy*.018+bass*.022+punch*.025+drive*(.035+beatPulse*.025))),
  punch,zoom:beatPulse*(.012+drive*.018)+punch*.025,brightness:.8+energy*.12+punch*.06+drive*.04};
}
export type MenageriePose=ReturnType<typeof menagerieAt>;
export type MenagerieBlend={current:MenageriePose;previous:MenageriePose;blend:number;songKey:string;time:number;elapsed:number};
/** Song/seek handover is brief and bounded; steady playback stays entirely on the source beat clock. */
export function advanceMenagerie(previous:MenagerieBlend|null,pose:MenageriePose,songKey:string,time:number,delta:number,rate=1):MenagerieBlend{
 const dt=Math.max(0,Math.min(.1,finite(delta))),sourceTime=Math.max(0,finite(time));
 const discontinuity=previous&&(previous.songKey!==songKey||Math.abs(sourceTime-previous.time)>Math.max(.35,Math.max(0,finite(delta))*Math.max(.1,finite(rate,1))*3));
 if(!previous)return {current:pose,previous:pose,blend:1,songKey,time:sourceTime,elapsed:.25};
 const elapsed=discontinuity?0:Math.min(.25,previous.elapsed+dt);
 return {current:pose,previous:discontinuity?(previous.blend<.5?previous.previous:previous.current):previous.previous,blend:smooth(elapsed/.25),songKey,time:sourceTime,elapsed};
}
