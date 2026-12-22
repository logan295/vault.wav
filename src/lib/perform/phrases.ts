import type { FrequencyPeaks } from "./draw-waveform";

export const phraseColors = {
  INTRO:"#ee6965", UP:"#b677f1", DOWN:"#c59874", CHORUS:"#60d692",
  BRIDGE:"#e8ca50", VERSE:"#a3aaf5", OUTRO:"#589ef2",
};
export type Phrase = {start:number; end:number; kind:keyof typeof phraseColors};

// Compare neighboring bar windows across the cached spectral envelopes.
// Avoid inventing regular 8/16-bar cuts on unchanging material.
export function analyzePhrases(peaks:FrequencyPeaks, duration:number, bpm:number, anchor=0):Phrase[] {
  const n=peaks.full.length, bar=240/bpm;
  if(!Number.isFinite(duration+bar+anchor)||bar<.4||bar>10||duration<bar*4||n<16)return [];
  const first=((anchor%bar)+bar)%bar;
  const count=Math.min(4096,Math.floor((duration-first)/bar));
  if(count<4)return [];
  const channels=[peaks.full,peaks.low,peaks.mid,peaks.high];
  const bars=Array.from({length:count},(_,i)=>{
    const a=Math.floor((first+i*bar)*n/duration),b=Math.min(n,Math.floor((first+(i+1)*bar)*n/duration));
    return channels.map(values=>{
      let ss=0;
      for(let k=a;k<b;k++){const v=values[k]||0;ss+=v*v}
      return Math.sqrt(ss/Math.max(1,b-a));
    });
  });
  const max=channels.map((_,i)=>Math.max(...bars.map(row=>row[i])));
  if(Math.max(...max)<.001)return [];
  for(const row of bars)row.forEach((v,i)=>row[i]=v/Math.max(.02,max[i]));
  const mean=(a:number,b:number)=>channels.map((_,k)=>{
    let sum=0;
    for(let i=a;i<b;i++)sum+=bars[i][k];
    return sum/Math.max(1,b-a);
  });
  const energy=(r:number[])=>.35*r[0]+.35*r[1]+.15*r[2]+.15*r[3];
  const changes=[];
  for(let i=2;i<=count-2;i++){
    const left=mean(Math.max(0,i-3),i),right=mean(i,Math.min(count,i+3));
    const distance=left.reduce((s,v,k)=>s+(v-right[k])**2,0);
    const score=Math.sqrt(distance/4)*(i%4===0?1.12:1);
    if(score>.155)changes.push({i,score});
  }
  const cuts=[0,count];
  for(const {i} of changes.sort((a,b)=>b.score-a.score)){
    if(cuts.every(c=>Math.abs(c-i)>=(count<20?2:4)))cuts.push(i);
  }
  cuts.sort((a,b)=>a-b);
  const sections=cuts.slice(1).map((end,i)=>{
    const start=cuts[i],v=mean(start,end),edge=Math.min(2,Math.floor((end-start)/2));
    return {start,end,v,e:energy(v),rise:energy(mean(end-edge,end))-energy(mean(start,start+edge))};
  });
  const top=Math.max(...sections.map(s=>s.e)),result:Phrase[]=[];
  sections.forEach(({start,end,v,e,rise},i)=>{
    const prev=sections[i-1],next=sections[i+1];
    const recurring=sections.some((s,j)=>Math.abs(i-j)>1 && s.v.every((x,k)=>Math.abs(x-v[k])<.15));
    let kind:Phrase["kind"]="VERSE";
    if(!prev&&next&&e<top*.85)kind="INTRO";
    else if(!next&&prev&&e<top*.8)kind="OUTRO";
    else if(next&&rise>.14&&next.e>e)kind="UP";
    else if(prev&&next&&e<top*.58)kind="DOWN";
    else if(sections.length>1&&e>=top*.86&&v[1]>.5&&(recurring||e>(prev?.e??0)+.15))kind="CHORUS";
    else if(prev&&next&&!recurring&&end-start<=8&&e<top*.8)kind="BRIDGE";
    const until=next?first+end*bar:duration;
    const last=result[result.length-1];
    if(last?.kind===kind)last.end=until;
    else result.push({start:i?first+start*bar:0,end:until,kind});
  });
  return result;
}
