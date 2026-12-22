export type LaserShowCue={id:string;time:number;name:string;on:boolean;pattern:number|null;color:string;power:number;speed:number;pan:number;tilt:number;spread:number;fade:number};
export type LaserTimeline={enabled:boolean;cues:LaserShowCue[]};
export function laserCueAt(timeline:LaserTimeline|undefined,time:number):LaserShowCue|null{
 if(!timeline?.enabled||!Number.isFinite(time))return null;
 const cues=timeline.cues;let index=-1;
 for(let i=0;i<cues.length;i++){if(cues[i].time>time)break;index=i}
 if(index<0)return null;
 const cue=cues[index],previous=cues[index-1];
 const phase=cue.fade>0?Math.min(1,Math.max(0,(time-cue.time)/cue.fade)):1,t=phase*phase*(3-2*phase);
 const from=previous?.on?previous.power:0,to=cue.on?cue.power:0;
 const color=previous?'#'+[1,3,5].map(i=>Math.round(parseInt(previous.color.slice(i,i+2),16)+(parseInt(cue.color.slice(i,i+2),16)-parseInt(previous.color.slice(i,i+2),16))*t).toString(16).padStart(2,'0')).join(''):cue.color;
 return {...cue,color,speed:(previous?.speed??cue.speed)+(cue.speed-(previous?.speed??cue.speed))*t,spread:(previous?.spread??cue.spread)+(cue.spread-(previous?.spread??cue.spread))*t,power:from+(to-from)*t,pan:(previous?.pan??cue.pan)+((cue.pan)-(previous?.pan??cue.pan))*t,tilt:(previous?.tilt??cue.tilt)+((cue.tilt)-(previous?.tilt??cue.tilt))*t};
}
export function aimLaserTarget(origin:[number,number,number],target:[number,number,number],pan:number,tilt:number):[number,number,number]{
 const depth=Math.max(1,Math.abs(target[2]-origin[2]));
 return [target[0]+Math.tan(pan*Math.PI/180)*depth,target[1]+Math.tan(tilt*Math.PI/180)*depth,target[2]];
}
