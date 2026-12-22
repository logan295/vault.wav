/** Source-time lookup: no timers, missed events or drift after seek/reconnect. */
export const DROP_LOOK_ORDER = [2,20,21,22,23,4,7,8,11,15,6,12,16,10,19,5,9,14,17,18,0,13,3,1] as const;
export function visualLookAt(time:number,drops:readonly number[],bpm:number,fadeBeats=2){
  let low=0,high=drops.length;
  while(low<high){const mid=(low+high)>>>1;if(drops[mid]<=time)low=mid+1;else high=mid;}
  const to=DROP_LOOK_ORDER[low%DROP_LOOK_ORDER.length];
  const from=DROP_LOOK_ORDER[Math.max(0,low-1)%DROP_LOOK_ORDER.length];
  const duration=Math.max(.08,Math.min(4,fadeBeats*60/Math.max(30,bpm)));
  return {from,to,mix:low?Math.max(0,Math.min(1,(time-drops[low-1])/duration)):1,drop:drops[low-1]??null};
}
