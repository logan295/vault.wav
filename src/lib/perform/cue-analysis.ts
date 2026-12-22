export type CueAnalysisSettings={enabled:boolean;mode:'structure'|'interval';limit:number;bars:number;startAtOne:boolean;labels:boolean};
export const defaultCueAnalysis:CueAnalysisSettings={enabled:true,mode:'structure',limit:8,bars:16,startAtOne:true,labels:true};
export function readCueAnalysisSettings():CueAnalysisSettings{
  try{const v=JSON.parse(localStorage.getItem('womp-cue-analysis')||'null');return {...defaultCueAnalysis,...v,limit:Math.max(1,Math.min(8,Number(v?.limit)||8)),bars:[4,8,16,32].includes(v?.bars)?v.bars:16,mode:v?.mode==='interval'?'interval':'structure'}}catch{return {...defaultCueAnalysis}}
}
export type CueSuggestion={time:number;label:string};
/** Beat-grid-aligned energy transitions. Suggestions are estimates, not stem or
 * semantic recognition; no confident rise means no fabricated drop cue. */
export function suggestCues(energy:number[],barSecs:number,anchor:number,duration:number,options:CueAnalysisSettings):CueSuggestion[]{
  if(!energy.length||Math.max(...energy)<.005||!Number.isFinite(barSecs)||barSecs<=0||duration<=anchor)return [];
  const time=(bar:number)=>Math.max(0,anchor+bar*barSecs);
  const active=energy.findIndex(e=>e>Math.max(...energy)*.08);
  const intro=options.startAtOne?0:Math.max(0,active);
  if(options.mode==='interval')return Array.from({length:options.limit},(_,i)=>({time:time(intro+i*options.bars),label:i===0?'Intro':`Phrase ${i+1}`})).filter(c=>c.time<duration);
  const mean=(a:number,b:number)=>{const v=energy.slice(Math.max(0,a),Math.min(energy.length,b));return v.reduce((s,x)=>s+x,0)/Math.max(1,v.length)};
  const rises=[];
  for(let bar=4;bar<energy.length-4;bar++){
    const before=mean(bar-4,bar),after=mean(bar,bar+4),rise=after/Math.max(.015,before);
    if(rise>1.45&&after>.06)rises.push({bar,score:(after-before)*rise});
  }
  rises.sort((a,b)=>b.score-a.score);
  const drops:typeof rises=[];
  for(const rise of rises)if(drops.every(d=>Math.abs(d.bar-rise.bar)>=16)){drops.push(rise);if(drops.length===3)break}
  drops.sort((a,b)=>a.bar-b.bar);
  const outro=Math.max(intro+1,energy.length-Math.min(16,Math.max(4,Math.floor(energy.length*.15))));
  // Include the ending before secondary transitions when the pad limit is small.
  const priority:CueSuggestion[]=[{time:time(intro),label:'Intro'}];
  if(drops[0])priority.push({time:time(drops[0].bar),label:'Drop 1'});
  priority.push({time:time(outro),label:'Outro'});
  drops.forEach((d,i)=>{if(i)priority.push({time:time(d.bar),label:`Drop ${i+1}`});const build=Math.max(intro+1,d.bar-8);if(build<d.bar)priority.push({time:time(build),label:`Build ${i+1}`})});
  return priority.filter((c,i,a)=>c.time<duration&&a.findIndex(v=>Math.abs(v.time-c.time)<barSecs*.5)===i).slice(0,options.limit).sort((a,b)=>a.time-b.time);
}
export function mergeCueSuggestions(existing:(number|null)[],labels:(string|null)[],suggestions:CueSuggestion[],limit:number,beatSecs:number){
  const cues=Array.from({length:8},(_,i)=>existing[i]??null),names=Array.from({length:8},(_,i)=>labels[i]??null);
  let added=0;
  for(const suggestion of suggestions){
    if(cues.filter(v=>v!==null).length>=limit)break;
    if(cues.some(v=>v!==null&&Math.abs(v-suggestion.time)<beatSecs*.5))continue;
    const slot=cues.indexOf(null);if(slot<0)break;
    cues[slot]=suggestion.time;names[slot]=suggestion.label||null;added++;
  }
  return {cues,labels:names,added};
}
export function barEnergy(samples:ArrayLike<number>,sampleRate:number,duration:number,bpm:number,anchor:number){
  const bar=240/bpm,count=Math.max(0,Math.ceil((duration-anchor)/bar));
  return Array.from({length:Math.min(20000,count)},(_,i)=>{
    const start=Math.max(0,Math.floor((anchor+i*bar)*sampleRate)),end=Math.min(samples.length,Math.floor((anchor+(i+1)*bar)*sampleRate));
    let sum=0,n=0;for(let j=start;j<end;j+=Math.max(1,Math.floor(sampleRate/2000))){sum+=(samples[j]||0)**2;n++}return Math.sqrt(sum/Math.max(1,n));
  });
}
