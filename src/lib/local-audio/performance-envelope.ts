import type {SongCue} from './song-show';
const unit=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
/** A common source-clock envelope: build tension, a short breath, then a full-rig reveal. */
export function performanceEnvelopeAt(time:number,bpm:number,offset:number,drops:readonly number[],cue:SongCue|undefined,energy=0,bass=0,contrast=.75,playing=true,dropBars=4){
 time=Math.max(0,Number.isFinite(time)?time:0);offset=Number.isFinite(offset)?offset:0;
 const beatSecs=60/Math.max(30,Number.isFinite(bpm)?bpm:120),beat=Math.max(0,(time-offset)/beatSecs);
 const next=drops.find(at=>at>time),until=next===undefined?Infinity:(next-time)/beatSecs;
 let drop:number|undefined;for(const at of drops)if(at<=time&&time-at<Math.max(1,dropBars)*4*beatSecs)drop=at;
 const age=drop===undefined?null:(time-drop)/beatSecs;
 const build=age===null&&until<=32&&!(cue?.authored&&cue.section!=='Build')?unit((time-(cue?.buildStart??time-(32-until)*beatSecs))/Math.max(beatSecs,(next??time)-(cue?.buildStart??time-(32-until)*beatSecs))):0;
 const section=age!==null?'Drop':build>0?'Build':cue?.section??'Quiet';
 // Separate consecutive releases even when the previous hold reaches
 // the next attack. Preserve the attack itself for tightly spaced cues.
 const breath=drop!==undefined && next!==undefined
  ? Math.min((next-drop)*.5,Math.max(.125,beatSecs*.25))
  : beatSecs*.25;
 const cut=playing&&next!==undefined&&next>time&&next-time<=breath;
 // The real bass transient may lead the grid. Give it a full frame at the
 // peak, then decay on the source clock. Seeking and pausing need no timer.
 const decay=playing&&age!==null?Math.max(0,age-.020/beatSecs):Infinity;
 const impact=Math.exp(-decay*5);
 const pulse=playing?Math.max(Math.exp(-(beat%1)*8),Math.exp(-decay*8)):0;
 const depth=unit(contrast);
 const lightBase=section==='Quiet'?.18+unit(energy)*.22:section==='Build'?.3+build*.55:section==='Drop'?.85+unit(bass)*.2+pulse*.3+impact*.35:.55+unit(energy)*.3+pulse*.12;
 return {section,build,dropBeat:age,cut,
  lightGain:!playing?1:cut?.035:1+(lightBase-1)*depth,
  screenGain:!playing?1:cut?.12:section==='Drop'?.68+impact*.2:section==='Build'?.72+build*.15:section==='Quiet'?.58:.8,
  laserGain:cut?0:section==='Drop'?1+impact*.35:section==='Build'?.22+build*.38:section==='Quiet'?0:.65,
  pulse,impact};
}
