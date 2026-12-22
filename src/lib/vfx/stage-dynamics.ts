// Smooth control-rate envelopes only. The cue clock itself remains sample based.
export function follow(previous:number,target:number,seconds:number,rise:number,fall:number) {
  if(seconds<=0 || seconds>.25)return target;
  return previous+(target-previous)*-Math.expm1(-seconds/(target>previous?rise:fall));
}

// Headroom for bright highlights. Preserve the exact blackout and pre-drop cut.
export function wallLevel(gain:number, cut:boolean){
  if(cut||gain<=0)return gain;
  return gain*(1.09+.29*Math.max(0,1-gain));
}

// Short radial reveal at the start of each phrase. Skip the outgoing look
// completely on a drop so the new downbeat lands on the first rendered frame.
export function logoTransition(beat:number,age:number|null|undefined,period:number){
  const position=Math.max(0,beat)%period;
  if(beat<period||position>=.85||(age!=null&&age<=position+.025))return 1;
  const x=position/.85;
  return x*x*(3-2*x);
}
