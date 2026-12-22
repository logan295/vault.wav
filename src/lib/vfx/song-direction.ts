import type { VenueCue } from "./venue-direction";

type Bands = { full:number[]; low:number[]; mid:number[]; high:number[] };
const unit=(x:number)=>Math.max(0,Math.min(1,x));
const smooth=(x:number)=>{const t=unit(x);return t*t*(3-2*t);};

// Compile once per waveform, outside the render loop. This score is independent
// of filename, drive, title and stage. Each entry spans one beat of source time.
export function scoreRecording(bands:Bands,duration:number,bpm:number,drops:readonly number[]) {
  if (!bands.full.length || !(duration>0 && bpm>0) || !Number.isFinite(duration*bpm)) return null;
  const beat=60/bpm, count=Math.ceil(duration/beat);
  const mean=(band:number[],i:number)=>{
    const size=band.length*beat/duration;
    const start=Math.floor(i*size), end=Math.min(band.length,Math.max(start+1,Math.floor((i+1)*size)));
    let sum=0;
    for(let j=start;j<end;j++)sum+=Number.isFinite(band[j])?band[j]:0;
    return sum/Math.max(1,end-start);
  };
  let hash=2166136261;
  const points=Array.from({length:count},(_,i)=>{
    const full=mean(bands.full,i),low=mean(bands.low,i),mid=mean(bands.mid,i),high=mean(bands.high,i);
    for(const x of [full,low,mid,high])hash=Math.imul(hash^Math.round(x*64),16777619);
    const color=(high-low)/Math.max(.05,high+mid+low);
    return {level:full*.63+low*.37,air:unit(.5+color),body:unit(low/Math.max(.08,full))};
  });
  const sorted=points.map(p=>p.level).sort((a,b)=>a-b);
  const quiet=sorted[Math.floor(count*.12)],loud=sorted[Math.floor(count*.9)];
  if(loud<.002)return null;
  for(const p of points)p.level=unit((p.level-quiet*.84)/Math.max(.08,loud-quiet*.84));
  const at=(i:number)=>points[Math.max(0,Math.min(count-1,i))];
  const key=(hash>>>0).toString(16).padStart(8,"0");
  const chapters=[0,...drops].map((time,n)=>{
    const i=Math.floor(time/beat);
    // Follow the last valley in the lead-in. A short stop gets a fast windup,
    // a long rising passage gets room to develop. Never reach behind a prior hit.
    const maxBeats=Math.max(0,Math.min(32,(time-(drops[n-2]??0))/beat*(n>1?.7:1)));
    let span=maxBeats, best=Infinity;
    for(let k=Math.floor(maxBeats);k>=6;k-=2){
      const valley=(at(i-k).level+at(i-k+1).level)*.5+.13*(1-k/32);
      if(valley<best){best=valley;span=k;}
    }
    const average=(field:"air"|"body"|"level")=>
      (at(i)[field]+at(i+1)[field]+at(i+2)[field]+at(i+3)[field])*.25;
    const air=average("air"), body=average("body");
    const weight=unit(.55*body+.45*(average("level")-at(i-2).level));
    return {time,span,air,body,weight};
  });
  return {beat,key,points,chapters};
}
type Score=NonNullable<ReturnType<typeof scoreRecording>>;

// Pick a new subject from the remaining gallery, with audio deciding the
// starting point. Keep the venue's own offset and the rig's shared transport.
export function arrangeRecording(score:Score,base:VenueCue[]) {
  let prior=-1,laser=-1,light=-1;
  const used=new Set<number>();
  const hueBase=(parseInt(score.key,16)%360+base[0].hues[0]*360)%360;
  return base.map((cue,n)=>{
    const part=score.chapters[n];
    if(!part)return cue;
    if(used.size===20)used.clear();
    let art=(cue.artwork+Math.round(part.air*9+part.weight*6))%20;
    const choose=(id:number)=>!used.has(id) && id%4!==prior%4;
    let candidate=art;
    for(let k=0;k<20;k++,candidate=(candidate+7)%20){
      if(choose(candidate) || (used.size===19 && !used.has(candidate))){art=candidate;break;}
    }
    if(used.has(art))while(used.has(art))art=(art+1)%20;
    // The opener has no print and does not consume a gallery slot.
    if(n>0)used.add(art);
    prior=art;
    const nextLaser=(cue.laser+Math.round(part.weight*5))%8;
    const nextLight=(cue.light+Math.round(part.air*5))%8;
    laser=nextLaser===laser?(laser+3)%8:nextLaser;
    light=nextLight===light?(light+5)%8:nextLight;
    const hue=(hueBase+n*137.508+part.air*42-part.body*24+360)%360;
    const hues=[hue/360,((hue+70+part.weight*111)%360)/360,((hue+214+part.air*75)%360)/360] as const;
    const colors=hues.map(value=>'hsl('+Math.round(value*360)+',96%,57%)');
    return {...cue,artwork:art,laser,light,hues,colors};
  });
}

export function recordingAt(score:Score,time:number,ordinal:number) {
  const pos=Math.max(0,time/score.beat),i=Math.floor(pos);
  const p=score.points[Math.min(score.points.length-1,i)],q=score.points[i+1]??p;
  const mix=smooth(pos-i);
  const level=p.level+(q.level-p.level)*mix,air=p.air+(q.air-p.air)*mix;
  const next=score.chapters[ordinal+1],current=score.chapters[ordinal];
  const left=next?(next.time-time)/score.beat:Infinity;
  const build=next && left>0 ? unit(1-left/Math.max(.01,next.span)) : 0;
  // Source-time waves accelerate continuously into a reveal. No frame deltas.
  const sweep=Math.sin(pos*Math.PI/8+build*build*Math.PI*2+(current?.air??0)*Math.PI);
  return {level,air,build,sweep,weight:current?.weight??.5};
}

// The Mac input has no file ID. Send just one stable visual key with each
// clock packet so the detached display never has to infer its own sequence.
export class LiveShowKey {
  private hash=2166136261;
  private windows=0;
  private key="";
  private readonly known=new WeakMap<object,string>();

  push(playing:boolean,low:number,high:number,reference?:{low:number[];high:number[]}) {
    if(!playing){
      this.windows=0;
      this.hash=2166136261;
      this.key="";
    }else if(reference){
      let key=this.known.get(reference);
      if(!key){
        let value=2166136261;
        const step=Math.max(1,Math.floor(reference.low.length/128));
        for(let i=0;i<reference.low.length;i+=step){
          value=Math.imul(value^(reference.low[i]*256+reference.high[i]),16777619);
        }
        key=(value>>>0).toString(16);
        this.known.set(reference,key);
      }
      this.key=key;
    }else if(!this.key){
      // Unknown music can be directed from the moment it becomes audible.
      // Lock after two seconds. Brief matcher dropouts keep the existing look.
      const balance=low/Math.max(.000001,low+high);
      this.hash=Math.imul(this.hash^Math.round(balance*63),16777619);
      if(++this.windows>=200)this.key=(this.hash>>>0).toString(16);
    }
    return this.key;
  }
}
