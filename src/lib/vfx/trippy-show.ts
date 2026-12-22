import type {MorphClock} from './adaptive-menagerie';
export const TRIPPY_LOOPS=[
 'Event Horizon','Prism Bloom','Gate Rush','Liquid Chrome','Sonic Wings',
 'Afterglow','Orbital','Split Diamond','Helix','Nova Garden',
] as const;
const unit=(v:number)=>Math.max(0,Math.min(1,Number.isFinite(v)?v:0));
const smooth=(v:number)=>{const n=unit(v);return n*n*(3-2*n);};
/** Ten live loops: no video decoder, timer drift or random frame-dependent jumps. */
export function trippyAt(clock:MorphClock,drops:readonly number[],motif=-1,brandEvery=2,playing=true,speed=1){
 const sourceTime=Math.max(0,Number.isFinite(clock.time)?clock.time:0);
 const bpm=Math.max(30,Number.isFinite(clock.bpm)?clock.bpm:120);
 const beat=Math.max(0,Number.isFinite(clock.beat)?clock.beat!:sourceTime*bpm/60);
 const pace=Math.max(.25,Math.min(2,Number.isFinite(speed)?speed:1));
 const phrase=Math.floor(beat*pace/32),position=beat*pace%32;
 const selected=Number.isFinite(motif)&&motif>=0?Math.min(9,Math.floor(motif)):null;
 let count=0,last:number|undefined;for(const drop of drops)if(Number.isFinite(drop)&&drop<=sourceTime){count++;last=drop;}
 const age=last===undefined?Infinity:Math.max(0,(sourceTime-last)*bpm/60);
 const interval=[0,1,2,4].includes(brandEvery)?brandEvery:2;
 const logo=interval>0&&count>0&&(count-1)%interval===0&&age<4?smooth(age/.25)*smooth((4-age)/.5):0;
 const punch=playing?Math.max(unit(clock.attack??0),age<1?Math.exp(-age*5):0):0;
 return {from:selected??phrase%10,to:selected??(phrase+1)%10,mix:selected===null?smooth(position-31):0,
  phase:beat*pace*Math.PI/16,hue:beat*Math.PI/64,warp:.06+unit(clock.bass??0)*.13+unit(clock.energy??0)*.06+punch*.07,
  impact:punch,variant:count%4,
  pulse:playing?Math.exp(-(beat%1)*9):0,logo,drop:age<16?1:0};
}

export const CONCERT_LOOKS=[
 "Undertow","Rewind","Prism eye","Chrome totem",
 "Glass garden","Double stack","Hypercube","Rattler",
 "Plasma globe","Vinyl","Neon valley","Firebird",
 "Ink bloom","Test card","Iris vault","Night moth",
 "Orbital koi","Sampler","Accretion","Leviathan",
] as const;
