/** An isolated 4-beat preview or a continuous silent score. Only adjacent
 * cues are needed, so memory and work stay constant as the reel runs. */
export function dropPreviewAt(startedAt:number|null,now:number,bpm:number,loop=false){
 if(startedAt===null)return null;
 const rate=Math.max(60,bpm)/60;
 const beat=Math.max(0,(now-startedAt)/1000)*rate;
 if(!loop && beat>=20)return null;
 const chapter=loop?Math.floor((beat+32)/64):Number(beat>=4);
 const next=loop?32+64*chapter:4;
 const age=loop?beat-next+64:beat-4;
 const dropBeat=age>=0 && age<16?age:null;
 const build=loop?Math.max(0,1-(next-beat)/32):Math.min(1,beat/4);
 const schedule=loop?(chapter?[(next-64)/rate,next/rate]:[next/rate]):null;
 const hit=Math.exp(-(beat%1)*12)*(.8-(loop && dropBeat===null?.48*(1-build):0));
 return {time:beat/rate,beat,dropBeat,hit,build,schedule,chapter};
}
