/** Find sustained returns of bass after a quieter passage, timed at the leading edge. */
export function arenaDrops(low: number[], full: number[], duration: number, bpm = 120): number[] {
  if (!low.length || !full.length || !Number.isFinite(duration) || duration <= 0) return [];

  const bassPeak=low.reduce((peak,value)=>Math.max(peak,Number.isFinite(value)?value:0),0);
  const energyPeak=full.reduce((peak,value)=>Math.max(peak,Number.isFinite(value)?value:0),0);
  const tempo=Number.isFinite(bpm)&&bpm>0?bpm:120;
  const interval=Math.max(.005,Math.min(.02,duration/low.length));
  const count=Math.ceil(duration/interval);
  const bass=new Float64Array(count+1),energy=new Float64Array(count+1);
  for(let bin=0;bin<count;bin++){
    bass[bin+1]=bass[bin]+windowMean(low,bin*interval/duration,Math.min(1,(bin+1)*interval/duration));
    energy[bin+1]=energy[bin]+windowMean(full,bin*interval/duration,Math.min(1,(bin+1)*interval/duration));
  }
  const mean=(values:Float64Array,a:number,b:number)=>{const first=Math.max(0,Math.floor(a)),last=Math.min(count,Math.ceil(b));return last>first?(values[last]-values[first])/(last-first):0;};
  const bins=(seconds:number)=>seconds/interval;
  const candidates:{at:number;strength:number}[]=[];
  for(let bin=Math.ceil(bins(1.6));bin+bins(1.2)<count;bin++){
    const prior=mean(bass,bin-bins(1.5),bin-bins(.08));
    const recent=mean(bass,bin-bins(.06),bin);
    const onset=mean(bass,bin,bin+bins(.045));
    const after=mean(bass,bin,bin+bins(1.2));
    const tail=mean(bass,bin+bins(.25),bin+bins(1.2));
    const rise=mean(energy,bin,bin+bins(.35))-mean(energy,bin-bins(.8),bin);
    const phrasePrior=mean(bass,bin-bins(480/tempo),bin-bins(.08));
    const phraseAfter=mean(bass,bin+bins(.08),bin+bins(480/tempo));
    const phraseRise=mean(energy,bin,bin+bins(480/tempo))-mean(energy,bin-bins(480/tempo),bin-bins(.08));
    const structural=phraseAfter>phrasePrior*1.3&&phraseAfter-phrasePrior>Math.max(.045,bassPeak*.16,phrasePrior*.3)&&phraseRise>Math.max(.035,energyPeak*.12);
    // Relative thresholds retain quieter mastered tracks; sustained contrast rejects single kicks.
    if(structural&&tail>prior+Math.max(.035,prior*.1)&&onset>Math.max(.16,prior*1.3)&&onset-recent>Math.max(.065,prior*.24)&&after-prior>Math.max(.065,prior*.17)&&after>prior*1.2&&(rise>.025||(onset>prior*2.2&&after>prior*1.8))){
      // Resolve the first transient in the candidate window instead of using its averaged timestamp.
      let edge=bin;const threshold=recent+(onset-recent)*.25;
      while(edge<bin+Math.ceil(bins(.045))&&bass[edge+1]-bass[edge]<threshold)edge++;
      const at=edge*interval;
      // Rank complete phrase returns before suppressing nearby less prominent fills.
      const longPrior=mean(bass,bin-bins(960/tempo),bin);
      const longAfter=mean(bass,bin,bin+bins(960/tempo));
      const strength=(phraseAfter-phrasePrior)*.38+phraseRise*.25+
        (longAfter-longPrior)*.17+(onset-recent)*.1+phraseAfter*.1;
      candidates.push({at,strength});
      bin=Math.max(bin,edge-1);
    }
  }
  const drops:number[]=[];
  candidates.sort((a,b)=>b.strength-a.strength);
  const best=candidates[0]?.strength??0;
  const spacing=Math.max(3,15.5*60/tempo);
  for(const {at,strength} of candidates){
    if(strength<best*.57)break;
    if(drops.every(prev=>Math.abs(at-prev)>=spacing))drops.push(at);
  }
  return drops.sort((a,b)=>a-b);
}

function windowMean(values: number[], from: number, to: number) {
  const first = Math.floor(from * values.length);
  const last = Math.min(values.length, Math.max(first + 1, Math.floor(to * values.length)));
  let sum = 0;
  for (let index = first; index < last; index++) sum += values[index];
  return sum / Math.max(1, last - first);
}

/** Timestamp bass attacks independently of the beat grid. */
export function arenaAttacks(low: number[], full: number[], duration: number): number[] {
  if (!low.length || !full.length || !Number.isFinite(duration) || duration <= 0) return [];
  const step = .02;
  const attacks: number[] = [];
  let previousBass = 0;
  let previousEnergy = 0;
  let baseline = 0;
  let last = -.15;
  for (let at = 0; at < duration; at += step) {
    const start = at / duration;
    const end = Math.min(1, (at + step) / duration);
    const bass = windowMean(low, start, end);
    const energy = windowMean(full, start, end);
    const rise = bass - previousBass;
    if (at - last >= .15 && rise > Math.max(.095, baseline * .46) && bass > .27 && energy - previousEnergy > .022) {
      attacks.push(at);
      last = at;
    }
    baseline += (bass - baseline) * .15;
    previousBass = bass;
    previousEnergy = energy;
  }
  return attacks;
}
