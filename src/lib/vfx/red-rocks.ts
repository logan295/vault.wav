import type {VenueCue} from "./venue-direction";

// Menu values and OSC field 46 have different namespaces. Keep print IDs 2–21 intact.
export const ROCKS_AUTO = 40;
export const ROCKS_ALT = 50;
export const ROCKS_SCULPTURES = ["Bass turbines", "Iris scales", "Flywheels", "Square spiral", "Planetary knots", "Double helix"];
export const ROCKS_PRINT = 22;
export const ROCKS_ALT_LIGHTS = [
 ["#bc4bff","#ff4199","#e1c4ff"], ["#ffcc33","#4dc4ff","#fff0c2"],
 ["#ff8619","#ffee40","#fffbc5"], ["#25bedf","#7c55ff","#cffdff"],
 ["#ff4e95","#ff9a61","#ffd0fa"], ["#5b55ff","#e878ff","#f2e6ff"],
];
export const ROCKS_LOOKS = [
  {name:"Blue Stack",   hues:[220,194,237], lasers:[1,4,7,0], heads:[1,2,6,7], beams:["#edfaff","#87ddff","#f7ffff"]},
  {name:"Split Signal", hues:[171,354,184], lasers:[4,1,6,4], heads:[6,1,5,2], beams:["#00ffbf","#ff2348","#26edff"]},
  {name:"Hot Coils",    hues:[  7, 32,355], lasers:[0,7,1,2], heads:[7,3,1,0], beams:["#ff2400","#ffb233","#ff4632"]},
  {name:"Acid Grid",    hues:[129, 76,183], lasers:[7,6,0,4], heads:[2,6,4,1], beams:["#bfff2e","#12ff69","#29ffd9"]},
  {name:"Violet Reels",       hues:[280,319, 43], lasers:[5,2,4,6], heads:[5,0,3,2], beams:["#ff83ef","#a171ff","#ffde70"]},
  {name:"Ice Lattice",  hues:[194,224,175], lasers:[6,0,4,1], heads:[4,1,6,7], beams:["#f7ffff","#a7fff9","#d6edff"]},
].map(look=>({
  ...look, hues:look.hues.map(n=>n/360) as [number,number,number],
  colors:look.hues.map(n=>'hsl('+n+',98%,57%)'),
}));

export function isRocks(id:number) {
  return Number.isInteger(id) && ((id>=ROCKS_AUTO && id<=ROCKS_AUTO+ROCKS_LOOKS.length) || (id>=ROCKS_ALT && id<ROCKS_ALT+ROCKS_SCULPTURES.length));
}

// Reconstruct the chapter from the deck clock. No timers or mutable playlist cursor.
export function rocksOffset(key:string) {
  let seed=0;
  for (let i=0;i<key.length;i++) seed=(Math.imul(seed,31)+key.charCodeAt(i))>>>0;
  return seed%ROCKS_LOOKS.length;
}

export function rocksAt(id:number, cue:VenueCue, beat:number, age:number|null,
                        hasDrops:boolean, build:number, hit:number, bass:number, offset=0) {
  const count=ROCKS_LOOKS.length;
  const chapter=offset+cue.ordinal+(hasDrops?0:Math.floor(beat/64));
  const index=id===ROCKS_AUTO ? (chapter%count) : id>=ROCKS_ALT ? id-ROCKS_ALT : id-ROCKS_AUTO-1;
  const look=ROCKS_LOOKS[index];
  const bar=Math.floor((age??beat)/4)%4;
  const impact=age===null?0:Math.exp(-age*2.6);
  const attack=Math.max(impact,hit*.75,bass*.42);
  const rising=age===null && build>.04;
  const laser=age!==null ? look.lasers[bar] : rising?(build<.5?6:7):look.lasers[(bar>>1)+1];
  const light=age!==null ? look.heads[bar] : rising?6:look.heads[bar>>1];
  return {
    direction:{cue:{...cue,variant:index,hues:look.hues,colors:look.colors},print:ROCKS_PRINT+index,laser,light,auto:false},
    beams:look.beams,
    lights:age===null ? .62+.45*build+.34*attack : 1.04+.54*attack,
    wall:age===null ? .84+.15*attack : .86+.29*attack,
  };
}

// Move complete fans as units. The renderer applies venue clipping afterwards.
export function rocksFan(bank:number,x:number,floor:boolean,u:number,lane:number,beat:number,spread:number,motion:number) {
  const side=Math.sign(x),hand=floor?-1:1;
  const phase=beat*Math.PI/4;
  const wave=Math.sin(phase+lane*.22)*motion;
  const w=u*(4+8*spread);
  switch(bank){
    case 0: return [x*1.35+w,7+hand*(3+wave)+u*2];
    case 1: return [-x*.91+w*.42,7+side*u*5+hand*(3+wave)];
    case 2: return [side*3+Math.cos(u*Math.PI+phase*hand)*9,7+Math.sin(u*Math.PI+phase*hand)*5];
    case 3: return [x*.55+w,6+hand*wave*3+u*wave*2];
    case 4: return [-x*.33+w,7+hand*(2.1+wave*1.5)+lane*.22];
    case 5: return [side*(6+wave*2)+Math.cos(u*Math.PI+side*phase)*6,7+Math.sin(u*Math.PI+side*phase)*4];
    case 6: return [x*.36+w*Math.cos(phase*hand),7+hand*1.7+u*Math.sin(phase*hand)*5];
    default:return [side*(1.5+lane*1.8)+w*.4,7+hand*(4.8-Math.abs(u)*3.3+wave)];
  }
}

// Concert fixtures are ordered from centre out on BOTH sides. Return a gain,
// not a boolean shutter. Crossfade adjacent matched pairs on the source clock.
export function rocksPairGain(lane:number,floor:boolean,beat:number,age:number|null,build:number){
 const clock=age??beat;
 const phase=(clock+(floor?2:0))*Math.PI/2;
 const sweep=.5+.5*Math.cos(phase-lane*Math.PI/3);
 if(age!==null){
  const hit=Math.exp(-age*3);
  const answer=.5+.5*Math.cos(clock*Math.PI/4+(floor?Math.PI:0));
  return hit+(1-hit)*(.16+.84*answer)*(.22+.78*sweep*sweep);
 }
 const pair=lane%3;
 const strength=build>0?.32+.68*build:.56;
 return (.18+.82*sweep*sweep)*strength*(pair===0?1:pair===1?.68:.44);
}

// The arrangement already has a release curve. Do not multiply that curve
// by another build attenuation or by the generic drop punch.
export function rocksLevel(age:number|null,section:string|undefined,build:number,bass:number,punch:number){
 if(age!==null)return .81+.19*bass+Math.min(.55,punch*.7)*Math.exp(-age*3);
 if(section==="Quiet")return 0;
 return section==="Build"?.23+.53*build*build:.36+.14*bass;
}
