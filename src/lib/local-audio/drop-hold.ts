/** Work in half-bars so a syncopated phrase can have empty beats.
 * Library analysis can look ahead. Live audio must confirm the break first.
 * Neither path is allowed to create an impact. */
const limit = 32;
function faded(full:number, low:number, body:number, bass:number) {
  return full < body * .45 || (low < bass * .33 && full < body * .87);
}
function mean(values:readonly number[], from:number, to:number, duration:number) {
  const start=Math.floor(from*values.length/duration);
  const end=Math.min(values.length,Math.max(start+1,Math.round(to*values.length/duration)));
  let sum=0;
  for(let i=start;i<end;i++)sum+=values[i];
  return sum/Math.max(1,end-start);
}
export function planHolds(drops:readonly number[], bands:{low:number[]; full:number[]}, duration:number, bpm:number,
  markers:readonly {time:number;section:string}[]) {
  const bar=240/Math.max(1,bpm);
  return drops.map((at,i)=>{
    const next=drops[i+1]??Infinity;
    // Give a closely following release its own breath, even on brickwalled audio.
    let end=Math.min(at+bar*limit,next-(next-at>=bar*3?bar:0),duration||Infinity);
    for(const m of markers)if(m.time>at && m.section!=="Drop")end=Math.min(end,m.time);
    const span=Math.max(1,(end-at)/bar);
    if(!bands.full.length || duration<=0)return Math.min(8,span);
    const first=Math.min(end,at+bar*2);
    const body=mean(bands.full,at,first,duration), bass=mean(bands.low,at,first,duration);
    if(!body)return Math.min(4,span);
    let quiet=0;
    for(let step=2;step<span*2;step++){
      const start=at+step*bar/2, stop=Math.min(end,start+bar/2);
      if(faded(mean(bands.full,start,stop,duration),mean(bands.low,start,stop,duration),body,bass))quiet++;
      else quiet=0;
      if(quiet===3)return (step-2)/2;
    }
    return span;
  });
}
export function holdAt(time:number,drops:readonly number[],holds:readonly number[]){
  let i=drops.length;
  while(i>0 && drops[i-1]>time)i--;
  return holds[i-1]??8;
}

/** Run once per capture window, upstream of the controller and stage displays. */
export class LiveHold {
  private at:number|null=null;
  private body=0;
  private bass=0;
  private full=0;
  private low=0;
  private count=0;
  private step=0;
  private quiet=0;
  bars=limit;
  push(time:number,frame:{impactAt:number|null;bpm:number;nextDropAt:number|null;beat:number;impactBeat:number;matched:boolean},full:number,low:number) {
    const at=frame.impactAt;
    if(this.at!==at) {
      this.at=at;
      this.body=this.bass=this.full=this.low=this.count=this.step=this.quiet=0;
      this.bars=limit;
    }
    if(at===null)return;
    if(frame.matched && frame.nextDropAt!==null){
      const gap=(frame.nextDropAt-at)*frame.bpm/240;
      if(gap>=3)this.bars=Math.min(this.bars,gap-1);
    }
    const age=frame.matched?(time-at)*frame.bpm/60:frame.beat-frame.impactBeat;
    if(age<0 || age>=this.bars*4)return;
    const step=Math.floor(age/2);
    if(step>this.step && this.count){
      const energy=this.full/this.count,bass=this.low/this.count;
      if(this.step<4){
        const weight=1/(this.step+1);
        this.body+=(energy-this.body)*weight;
        this.bass+=(bass-this.bass)*weight;
      }
      this.quiet=this.step>=2 && faded(energy,bass,this.body,this.bass)?this.quiet+1:0;
      if(this.quiet>=3)this.bars=step/2;
      this.step=step;
      this.count=this.full=this.low=0;
    }
    this.full+=full;
    this.low+=low;
    this.count++;
  }
}

/** Leave the last four beats to the heads. Only a confirmed release opens the rig. */
export function followLevel(level:number,age:number|null,build:number,bass:number,punch:number,quiet:boolean){
  if(age!==null){
    const down=Math.exp(-(age%4)*3);
    const opening=Math.exp(-Math.max(0,age-.04)*3);
    return Math.min(1.55,.78+.18*Math.min(1,bass)+.12*down+.74*punch*opening);
  }
  if(quiet || build>=.875)return 0;
  const ceiling=build>0 ? .10+.13*Math.sin(build*Math.PI/.875) : .14;
  return Math.min(level,ceiling)*Math.min(1,(.875-build)*12);
}
