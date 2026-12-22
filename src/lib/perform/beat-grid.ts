/** Rekordbox-style 4/4 ruler: red downbeat, three white beat markers. */
export function gridTicks(anchor:number,beat:number,start:number,span:number) {
  if(!Number.isFinite(anchor)||!Number.isFinite(start)||!Number.isFinite(beat)||beat<=0||!Number.isFinite(span)||span<=0)return [];
  const step=span/beat>96?4*Math.ceil(span/beat/384):1;
  const first=Math.ceil((start-anchor)/beat/step)*step;
  const ticks=[];
  for(let n=first;anchor+n*beat<=start+span&&ticks.length<400;n+=step){
    const time=anchor+n*beat;

    ticks.push({n,time,bar:n%4===0,phrase:n%32===0,label:n<0?"":`${Math.floor(n/4)+1}.${n%4+1}`});
  }
  return ticks;
}
export function drawBeatGrid(c:CanvasRenderingContext2D,anchor:number,beat:number,start:number,span:number,width:number,height:number,ratio:number){
  const ticks=gridTicks(anchor,beat,start,span);
  for(const tick of ticks){
    const line=1/ratio;
    const center=Math.round((tick.time-start)/span*width*ratio)/ratio;
    const x=center;
    c.fillStyle=tick.bar?'#ffffffb0':'#ffffff65';
    c.fillRect(x,7,line,height-14);
    c.fillStyle=tick.bar?'#ff2028':'#ffffff90';
    const cap=tick.bar?3:1.5;
    c.beginPath();c.moveTo(center-cap,0);c.lineTo(center+cap,0);c.lineTo(center,5);c.closePath();c.fill();
    c.beginPath();c.moveTo(center-cap,height);c.lineTo(center+cap,height);c.lineTo(center,height-5);c.closePath();c.fill();
  }
  // Keep the current musical position beside the fixed center playhead.
  const currentBeat=Math.floor((start+span*.5-anchor)/beat);
  if(Number.isFinite(currentBeat)&&currentBeat>=0){
    c.font='600 12px Arial, Helvetica, sans-serif';
    const label=`${Math.floor(currentBeat/4)+1}.${currentBeat%4+1}Bars`;
    const textWidth=c.measureText(label).width;
    const x=Math.max(2,width*.5-textWidth-6);
    c.fillStyle='#000000cc';c.fillRect(x-2,0,textWidth+4,15);
    c.fillStyle='#168ee8';c.fillText(label,x,12);
  }
}
