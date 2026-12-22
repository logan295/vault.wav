/** A silent four-beat build followed by four bars of the real drop rig. */
export function dropPreviewAt(startedAt:number|null,now:number,bpm:number,loop=false){
 if(startedAt===null)return null;
 const elapsed=Math.max(0,(now-startedAt)/1000)*Math.max(60,bpm)/60;
 if(!loop && elapsed>=20)return null;
 const beat=loop ? elapsed%80 : elapsed;
 const phraseBeat=beat%20;
 return {time:beat*60/Math.max(60,bpm),beat,dropBeat:phraseBeat<4?null:phraseBeat-4,hit:Math.exp(-(beat%1)*12)*.8,build:Math.min(1,phraseBeat/4)};
}
