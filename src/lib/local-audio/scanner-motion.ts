export type ScannerProfile='fixed'|'build'|'surge';
/** Analytic phase integration: the same audio time always produces the same pose. */
export function scannerMotionAt(time:number,bpm:number,drops:readonly number[],speed:number,profile:ScannerProfile,sway:number){
 const beat=time*Math.max(1,bpm)/60;
 const base=profile==='fixed'?1:.45;
 const gain=profile==='surge'?2.5:1.6;
 let extra=0,envelope=0;
 for(const drop of drops){
  const distance=(time-drop)*bpm/60;
  if(distance < -8)continue;
  const u=Math.min(1,Math.max(0,(distance+8)/8));
  // Integral of smoothstep during the eight-beat approach, continuous at the drop.
  extra+=gain*8*(u*u*u-.5*u*u*u*u);
  if(distance>=0){extra+=gain*12*(1-Math.exp(-distance/12));const attack=Math.min(1,distance/.5);envelope=Math.max(envelope,attack*attack*(3-2*attack)*Math.exp(-distance/12));}
 }
 return {phase:Math.max(0,speed)*(base*beat+(profile==='fixed'?0:extra)),sway:Math.max(0,sway)*envelope};
}
/** Projector-style forward scan cone, retaining straight rays and common origins. */
export function projectorTarget(x:number,y:number,z:number,endX:number,endY:number,endZ:number):[number,number,number]{
 const depth=Math.max(2,endZ-z);
 const limitX=depth*Math.tan(50*Math.PI/180),limitY=depth*Math.tan(35*Math.PI/180);
 return [x+limitX*Math.tanh((endX-x)/limitX),y+limitY*Math.tanh((endY-y)/limitY),z+depth];
}
export function playbackTimeAt(sample:{time:number;sampledAt:number;advancing:boolean;rate?:number}|null|undefined,fallback:number,now:number,playing:boolean,duration:number,trim:number){
 const elapsed=sample?.advancing&&playing?Math.min(1.5,Math.max(0,(now-sample.sampledAt)/1000)):0;
 return Math.max(0,Math.min(duration||Infinity,(sample?.time??fallback)+elapsed*(sample?.rate??1)-trim));
}
/** Latest active drop wins when long holds overlap a later drop. */
export function activeDropAt(time:number,bpm:number,drops:readonly number[],bars:number){
 let low=0,high=drops.length;
 while(low<high){const mid=(low+high)>>>1;if(drops[mid]<=time)low=mid+1;else high=mid;}
 const at=drops[low-1];
 return at!==undefined&&time<at+Math.max(1,bars)*240/Math.max(1,bpm)?at:undefined;
}
export function transitionBlend(delta:number,drop:boolean,build:number){
 const seconds=drop ? .075 : .16+Math.max(0,Math.min(1,build))*.1;
 return 1-Math.exp(-Math.max(0,Math.min(.1,delta))/seconds);
}
