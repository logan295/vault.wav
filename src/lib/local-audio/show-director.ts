export type ShowStyle = 'cinematic' | 'club' | 'peak';
export type ShowBank = 'eyes' | 'roof' | 'floor';
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};

/** One phrase score shared by every projector; no onset-count or track-hash randomization. */
export function performanceCue(beat:number,dropBeat:number|null,build:number,style:ShowStyle='club'){
 const age=Math.max(0,dropBeat??beat);
 const phrase=Math.floor(age/8);
 return {age,phrase,motif:phrase%4,transition:smooth(age%8),build:clamp(build),
   pace:style==='cinematic'?.65:style==='peak'?1.25:1,
   lightLook:dropBeat!==null?['Symmetric arch','Prism chase','Low ceiling','Wide wash'][phrase%4]:build>0?'Build ladder':'Stage silhouettes'};
}
export function performanceGate(age:number,bank:ShowBank,style:ShowStyle='club'){
 if(age<1)return true;
 // Hold the main shape. Accents answer by bar, rather than all banks strobing independently.
 if(bank==='eyes')return age%1<(style==='peak'?.92:.8);
 if(bank==='roof')return style==='cinematic'||age%4<3.6;
 return Math.floor(age/4)%2===1 && age%1<(style==='peak'?.8:.65);
}
function pose(motif:number,age:number,x:number,fan:number,bank:ShowBank,pace:number,spread:number,strength:number):[number,number,number]{
 const side=x<0?-1:1,phase=age*Math.PI/8*pace;
 const width=5+spread*8;
 const eye=bank==='eyes',floor=bank==='floor';
 if(motif===0)return [x*.3+fan*width, (eye?6.8:floor?7.8:8.4)+Math.sin(phase)*fan*2*strength,25];
 if(motif===1)return [-x*.55+fan*width*.72, (floor?8.6:6.2)+side*fan*1.6+Math.sin(phase)*.6*strength,25];
 if(motif===2){const tilt=Math.sin(phase)*.65*strength;return [side*4+fan*width*Math.cos(tilt),(eye?7:8)+fan*3*Math.sin(tilt),25];}
 return [x*.4+fan*width,8.6+Math.sin(phase)*.9*strength+fan*.25,25];
}
export function performanceTarget(age:number,x:number,fan:number,bank:ShowBank,style:ShowStyle,spread:number,motionSpeed=1,strength=1):[number,number,number]{
 const cue=performanceCue(age,age,0,style),next=pose(cue.motif,age,x,fan,bank,cue.pace*Math.max(0,motionSpeed),spread,Math.max(0,strength));
 if(cue.phrase===0)return next;
 const previous=pose((cue.motif+3)%4,age,x,fan,bank,cue.pace*Math.max(0,motionSpeed),spread,Math.max(0,strength));
 return next.map((value,i)=>previous[i]+(value-previous[i])*cue.transition) as [number,number,number];
}

/** A restrained palette holds across sections instead of chasing every analysis fluctuation. */
export function performanceColors(style:ShowStyle){
 return style==='cinematic'?['#69cfff','#b6a4ff','#dceeff']:style==='peak'?['#f06fff','#56e2ff','#e5d9ff']:['#58d9ff','#8676ff','#afadff'];
}

/** Trade complete mirrored projector families, reserving the entire rig for the first hit. */
export function performanceRigGroup(age:number,bank:ShowBank,family:number){
 if(age<1||bank==='eyes')return true;
 return family===Math.floor(age/8)%(bank==='floor'?2:3);
}

const SHOW_PALETTES = [
 ['#53dcff','#8c64ff','#e4f5ff'],
 ['#ff337a','#be70ff','#fff0e7'],
 ['#48ffcf','#3294ff','#e4fff8'],
 ['#ffb44e','#ff486d','#fff1dc'],
] as const;
const SECTION_LOOKS = {Quiet:[13,0],Build:[6,10],Groove:[1,9,14],Drop:[2,4,7,11,15]} as const;
export type DirectedSection = keyof typeof SECTION_LOOKS;
/** One seek-safe score for color, projection and fixtures, evaluated on the audio clock. */
export function showScoreAt(time:number,bpm:number,offset:number,drops:readonly number[],section:DirectedSection='Groove',dropBars=4){
 const beat=60/Math.max(30,bpm),songBeat=Math.max(0,(time-offset)/beat);
 let next=0;while(next<drops.length&&drops[next]<=time)next++;
 const last=drops[next-1],until=(drops[next]??Infinity)-time;
 const age=last===undefined?Infinity:(time-last)/beat;
 const drop=age<dropBars*4;
 const build=!drop&&until<=beat*8;
 const phase:DirectedSection=drop?'Drop':build?'Build':section==='Drop'||section==='Build'?'Groove':section;
 const phrase=Math.floor((drop?age:songBeat)/8);
 const looks=SECTION_LOOKS[phase];
 const index=(Math.max(0,next-1)+phrase)%looks.length;
 const look=looks[index],previous=looks[(index+looks.length-1)%looks.length];
 const position=(drop?age:songBeat)%8;
 return {section:phase,palette:SHOW_PALETTES[Math.max(0,next-1)%SHOW_PALETTES.length],look,
   previous:drop&&phrase===0?look:previous,mix:drop&&phrase===0?1:smooth(position),
   build:build?clamp(1-until/(beat*8)):0,dropBeat:drop?age:null,
   brightness:phase==='Quiet'?.28:phase==='Build'?.4+clamp(1-until/(beat*8))*.4:phase==='Drop'?1:.62};
}
