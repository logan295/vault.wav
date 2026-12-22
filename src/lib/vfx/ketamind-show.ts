import type {MorphClock} from './adaptive-menagerie';
export type KetamindSectionCue={time:number;end?:number;section:string};
export type KetamindIdentity={songKey?:string;songTitle?:string;songArtist?:string;duration?:number;beatOffset?:number;program?:readonly KetamindSectionCue[]};
export type KetamindSection='Intro'|'Build'|'Drop'|'Break'|'Groove'|'Outro';
const finite=(v:number|undefined,fallback=0)=>Number.isFinite(v)?v!:fallback;
const unit=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{const n=unit(v);return n*n*(3-2*n)};
export const HOT_SHOT_ID='c94d356baa6275f226731657';
// Imported 146 BPM grid, independently checked against low-passed PCM bass returns.
export const HOT_SHOT_DROPS=[13.176,39.477,105.230] as const;
export const HOT_SHOT_PROGRAM:readonly KetamindSectionCue[]=[
 {time:0,section:'Intro'},{time:6.600,section:'Build'},{time:13.176,section:'Drop'},
 {time:19.751,section:'Groove'},{time:32.902,section:'Build'},{time:39.477,section:'Drop'},
 {time:46.052,section:'Groove'},{time:98.655,section:'Build'},{time:105.230,section:'Drop'},
 {time:111.806,section:'Groove'},{time:159.477,section:'Outro'},
];
export function isHotShot(identity:KetamindIdentity){if(identity.songKey===HOT_SHOT_ID)return true;
 const title=(identity.songTitle||'').trim();const artist=identity.songArtist||'';const duration=finite(identity.duration);
 return /^hot\s*shot(?:\s*\(\s*original\s+mix\s*\))?$/i.test(title)&&/liquid\s+stranger/i.test(artist)&&/\bahee\b/i.test(artist)&&(!duration||Math.abs(duration-185.142875)<=2);}
/** Authored visual palettes/subjects, not an assertion about unverified audio boundaries. */
const HOT_SHOT_LOOKS={Intro:[6,3],Build:[8,9],Drop:[1,2],Break:[3,6],Groove:[4,0],Outro:[6,3]} as const;
const LOOKS={Intro:[6,3],Build:[8,9],Drop:[1,2,9,7],Break:[3,6],Groove:[4,0,7],Outro:[6,3]} as const;
function category(label:string):KetamindSection{if(/outro/i.test(label))return 'Outro';if(/drop|impact/i.test(label))return 'Drop';if(/build|lift|riser/i.test(label))return 'Build';if(/quiet|break|ambient/i.test(label))return 'Break';if(/intro/i.test(label))return 'Intro';return 'Groove';}
const EMPTY_PROGRAM:readonly KetamindSectionCue[]=[];
const programCache=new WeakMap<readonly KetamindSectionCue[],readonly KetamindSectionCue[]>();
/** Collapse analysis bar slices into sustained sections, once per immutable song program. */
export function normalizeKetamindProgram(input:readonly KetamindSectionCue[]){
 const cached=programCache.get(input);if(cached)return cached;
 const result:KetamindSectionCue[]=[];
 for(const cue of input.filter(c=>Number.isFinite(c.time)&&c.time>=0).slice().sort((a,b)=>a.time-b.time)){
  const section=category(cue.section),last=result[result.length-1];
  if(last?.section===section){last.end=cue.end??last.end;continue;}
  result.push({time:cue.time,end:cue.end,section});
 }
 programCache.set(input,result);return result;
}
/** Source-time score: changes follow held musical sections, never random wall-clock timers. */
export function ketamindAt(clock:MorphClock,drops:readonly number[],identity:KetamindIdentity={},motif=-1,speed=1,playing=true){
 const time=Math.max(0,finite(clock.time)),bpm=Math.max(30,finite(clock.bpm,120));
 const beat=Math.max(0,finite(clock.beat,(time-finite(identity.beatOffset))*bpm/60));
 const duration=Math.max(0,finite(identity.duration)),pace=Math.max(.25,Math.min(2,finite(speed,1)));
 const authored=isHotShot(identity),program=authored?HOT_SHOT_PROGRAM:normalizeKetamindProgram(identity.program||EMPTY_PROGRAM);
 let current:KetamindSectionCue|undefined,next:KetamindSectionCue|undefined;
 for(const cue of program){if(!Number.isFinite(cue.time)||cue.time<0)continue;if(cue.time<=time&&(!current||cue.time>current.time))current=cue;else if(cue.time>time&&(!next||cue.time<next.time))next=cue;}
 let dropCount=0,lastDrop=-Infinity,nextDrop=Infinity;
 for(const at of authored?HOT_SHOT_DROPS:drops){if(!Number.isFinite(at)||at<0)continue;if(at<=time){dropCount++;lastDrop=Math.max(lastDrop,at)}else nextDrop=Math.min(nextDrop,at);}
 const age=(time-lastDrop)*bpm/60,until=(nextDrop-time)*bpm/60;
 let section:KetamindSection=current?category(current.section):age<32?'Drop':until<32?'Build':beat<16?'Intro':duration>0&&time>duration-16*60/bpm?'Outro':finite(clock.energy)<.25?'Break':'Groove';
 // A detected bass return wins over a coarse groove/quiet cue; explicit builds remain authored.
 if(!authored&&age<16&&(section!=='Build'||age<4))section='Drop';
 const sectionStart=section==='Drop'&&Number.isFinite(lastDrop)?Math.max(lastDrop,current?.time??0):current?.time??(section==='Build'?nextDrop-32*60/bpm:0);
 const sectionBeat=Math.max(0,(time-Math.max(0,finite(sectionStart),finite(identity.beatOffset)))*bpm/60);
 const hold=section==='Drop'?32:64; // 8-bar drop chapters; 16-bar connected ambient chapters.
 const chapter=Math.floor(sectionBeat/hold),position=sectionBeat%hold;
 const options=(isHotShot(identity)?HOT_SHOT_LOOKS:LOOKS)[section];
 const manual=Number.isFinite(motif)&&motif>=0?Math.min(9,Math.floor(motif)):null;
 const direction=chapter+(section==='Drop'?Math.max(0,dropCount-1):0);
 // Different songs open with different scenes. A seek restores the same scene.
 const seed=identity.songKey?.match(/^[0-9a-f]{24}$/i)?parseInt(identity.songKey.slice(0,6),16)%10:0;
 const scene=(n:number)=>authored?options[n%options.length]:section==='Drop'?(seed+3*n+1)%10:(options[n%options.length]+seed)%10;
 const from=manual??scene(direction),to=manual??scene(direction+1);
 const mix=manual===null?ease((position-(hold-4))/4):0;
 const nextBoundary=Math.min(next?.time??Infinity,nextDrop,duration||Infinity);
 const build=section==='Build'?ease(1-Math.max(0,(nextBoundary-time)*bpm/60)/32):0;
 const hit=playing?Math.max(unit(finite(clock.attack)),age>=0&&age<1?Math.exp(-age*5):0):0;
 const bass=unit(finite(clock.bass));
 // Each accent lasts one bar; its exit follows the deck when seeking or changing tempo.
 const logoProgress=unit(age / 4);
 const logoStrength=authored && dropCount===1 ? .78 : .96;
 const logo=section==='Drop' && dropCount>0
  ? logoStrength*(1-ease((logoProgress-.64)/.36))
  : 0;
 const kick=playing?Math.exp(-(beat%1)*5):0;
 return {from,to,mix,phase:beat*pace*Math.PI/8,hue:beat*Math.PI/16,
  warp:.085+bass*.13+build*.22+hit*.12,
  pulse:kick*(section==='Drop'?.8:section==='Build'?.2+build*.32:.23),
  logo,logoProgress,drop:section==='Drop'?1:0,
  fade:authored&&time>159.477?.12+.88*(1-ease((time-159.477)/(170.984-159.477))):1,
  variant:section==='Drop'?dropCount%4:0,impact:hit,dropOrdinal:dropCount,
  section,chapter,profile:isHotShot(identity)?'Hot Shot · authored visual direction':'KETAMIND · connected musical sections'};
}
export type KetamindPose=ReturnType<typeof ketamindAt>;
/** Reveal only on the selected drop cadence. */
export function ketamindBrandAt(pose:KetamindPose,every=1){
 if(every===0)return 0;
 const cadence=[1,2,4].includes(every)?every:1;
 return pose.dropOrdinal%cadence===0 ? pose.logo : 0;
}
export type KetamindHandover={pose:KetamindPose;songKey:string;sourceTime:number;offset:number;elapsed:number;start:KetamindPose;mix:number;kind:'steady'|'song'|'section'};
/** Phase is calibrated once on song/seek handover; steady playback stays on the source clock. */
export function advanceKetamind(previous:KetamindHandover|null,pose:KetamindPose,songKey:string,time:number,delta:number,bpm:number,playing:boolean,rate=1):KetamindHandover{
 const dt=Math.max(0,Math.min(.1,finite(delta))),sourceTime=Math.max(0,finite(time));
 if(!previous)return {pose,songKey,sourceTime,offset:0,elapsed:99,start:pose,mix:1,kind:'steady'};
 const songChanged=previous.songKey!==songKey;
 const sought=Math.abs(sourceTime-previous.sourceTime)>Math.max(.5,dt*Math.max(.1,finite(rate,1))*4);
 if(!songChanged && (sought || (pose.section==='Drop' && previous.pose.section!=='Drop')))return {pose,songKey,sourceTime,offset:0,elapsed:99,start:pose,mix:1,kind:'steady'};
 const changed=songChanged||sought;
 const sectionChanged=previous.pose.section!==pose.section;
 const visiblePhase=previous.start.phase*(1-previous.mix)+previous.pose.phase*previous.mix;
 const dominant=previous.mix<.5?previous.start:previous.pose;
 const start=changed||sectionChanged?{...dominant,phase:visiblePhase}:previous.start;
 const offset=changed?visiblePhase-pose.phase:previous.offset;
 const elapsed=changed||sectionChanged?0:previous.elapsed+(playing?Math.max(0,sourceTime-previous.sourceTime):0);
 const transitionBeats=pose.section==='Drop'?.25:changed||previous.kind==='song'?4:1;
 const transition=transitionBeats*60/Math.max(30,finite(bpm,120));
 const current={...pose,phase:pose.phase+offset};
 return {pose:current,songKey,sourceTime,offset,elapsed,start,mix:ease(elapsed/transition),kind:changed?'song':sectionChanged?'section':elapsed<transition?previous.kind:'steady'};
}
