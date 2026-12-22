type Signal = {
  beat:number; bpm:number; impacts:number; impactBeat:number; impactAt:number|null;
  nextDropAt:number|null; matched:boolean; cueOrdinal:number; build:number;
};

/** Predict only as far as the next known cue. The display can be a few
 * frames ahead of the capture packet, especially across a window boundary. */
export function liveStageAt(s: Signal, sampled:number, time:number, playing:boolean, bars:number) {
  const bps=s.bpm/60;
  const beat=Math.max(0,s.beat+(time-sampled)*bps);
  const next=s.matched && playing ? s.nextDropAt : null;
  const crossed=next!==null && time>=next;
  const held=s.impactAt!==null && time<s.impactAt;
  const at=crossed ? next : held ? null : s.impactAt;
  const future=held ? s.impactAt : crossed ? null : next;
  const age=at===null || !playing ? null :
    Math.max(0,crossed || s.matched ? (time-at)*bps : beat-s.impactBeat);
  const dropBeat=age!==null && age<bars*4 ? age : null;
  const chapter=Math.max(0,(s.matched?s.cueOrdinal:s.impacts)+Number(crossed)-Number(held));
  const drops:number[]=[];
  if(age!==null)drops.push(time-age/bps);
  if(future!==null && playing)drops.push(future);
  const build=!playing || dropBeat!==null ? 0 : future!==null
    ? Math.min(1,Math.max(0,1-(future-time)*bps/32)) : s.matched?0:s.build;
  return {beat,age,dropBeat,chapter,drops,build,at};
}
