import assert from "node:assert/strict";
import {followLevel, planHolds, holdAt, LiveHold} from "../src/lib/local-audio/drop-hold.ts";
import {dropShutterAt} from "../src/lib/local-audio/drop-choreography.ts";
import {activeDropAt} from "../src/lib/local-audio/scanner-motion.ts";
import {liveStageAt} from "../src/lib/live-sync/stage-clock.ts";

const drops=[4,44];
const wave=Array.from({length:6400},(_,i)=>{
  const t=i/100;
  if(t>=16 && t<18)return .03; // one bar of space
  return (t>=4 && t<36) || t>=44 ? .82 : .04;
});
const bands={full:wave,low:wave};
const plan=planHolds(drops,bands,64,120,[]);
assert.deepEqual(plan,[16,10]);
assert.deepEqual(planHolds(drops,bands,64,120,[{time:28,section:"Quiet"}]),[12,10]);
assert.equal(planHolds([4,16],bands,64,120,[])[0],5);
for(const t of [50,4,18,17,36,43.99,44,3.99,24]){
  const cue=activeDropAt(t,120,drops,holdAt(t,drops,plan));
  assert.equal(cue,t>=44?44:t>=4 && t<36?4:undefined);
}
for(const bpm of [88,120,145,174]){
  const gate=new LiveHold();
  const frame={impactAt:null,beat:0,bpm,impactBeat:0,impacts:0,matched:false,build:0,nextDropAt:null,cueOrdinal:0};
  for(let i=0;i<8800;i++){
    const beat=i/100,time=beat*60/bpm;
    frame.beat=beat;
    if(i===400 || i===8000){
      frame.impactAt=time; frame.impactBeat=beat; frame.impacts++;
    }
    const v=(beat>=4 && beat<68 && (beat<20 || beat>=24)) || beat>=80 || beat===2 ? .8:.01;
    gate.push(time,frame,v,v);
    const live=liveStageAt(frame,time,time,true,gate.bars);
    assert.equal(live.dropBeat!==null,beat>=4 && beat<74 || beat>=80);
    if(live.dropBeat!==null){
      const age=live.dropBeat;
      assert(followLevel(0,age,0,v,.6,false)>.75);
      assert([0,1,2].some(pair=>dropShutterAt(age,false,pair)||dropShutterAt(age,true,pair)));
    }
    assert.equal(liveStageAt(frame,time,time,false,gate.bars).dropBeat,null);
  }
}
for(const rise of [.875,.92,.99,1])assert.equal(followLevel(2,null,rise,1,.6,false),0);
assert.equal(followLevel(1,null,0,1,.6,true),0);
assert(followLevel(.2,0,1,1,.6,false)>1.4);
console.log("PASS: fake pickup, final wait, full attack, uninterrupted 64 beats, one-bar fill, breakdown, seeks and retrigger at 4 tempos.");
