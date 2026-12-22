// These IDs are stored in show snapshots. Keep them independent of the OSC print range.
export const MIRAGE_AUTO=80;
export const MIRAGE_BEATS=128;
export const MIRAGE=[
 {title:"Black Sun", colors:["#ff5918","#ffae29","#fff3cf"], layers:9},
 {title:"Sea Angel", colors:["#125dff","#00ebde","#dda8ff"], layers:17},
 {title:"Velvet Bloom", colors:["#db0052","#ff8644","#fff1e4"], layers:21},
 {title:"Folded Space", colors:["#6d37ff","#fe49fc","#72fbff"], layers:15},
 {title:"Serpent Glass", colors:["#00ce86","#67ffa1","#ebb654"], layers:6},
 {title:"Prism Choir", colors:["#084aff","#58aeff","#ffdae9"], layers:24},
 {title:"Sugar Melt", colors:["#ff269c","#8a39ff","#ffdc70"], layers:13},
 {title:"Eventide", colors:["#f23b12","#7244ff","#ffcd88"], layers:18},
];
export function isMirage(id:number){
 return Number.isInteger(id)&&id>=MIRAGE_AUTO&&id<=MIRAGE_AUTO+MIRAGE.length;
}
export function mirageIndex(id:number,beat:number){
 return id===MIRAGE_AUTO?Math.floor(Math.max(0,beat)/MIRAGE_BEATS)%MIRAGE.length:id-MIRAGE_AUTO-1;
}

export const INFINITE_AUTO=79;
export const INFINITE_COUNT=MIRAGE.length*4;
export function infiniteAt(beat:number,offset=0){
 const chapter=(offset+Math.floor(Math.max(0,beat)/MIRAGE_BEATS))%INFINITE_COUNT;
 // Each sculpture leads into a new Neon Wilds scene, then two legacy prints.
 const group=Math.floor(chapter/4),part=chapter%4;
 return {chapter,mirage:part===0?group:-1,logo:part===0?-1:part===1?16+group:group*2+part-2};
}

// Safety cuts, blackout, and the flash pad are applied separately. Pull the
// wash back during a build, retaining a short attack on the actual downbeat.
export function houseGain(age:number|null,build:number,quiet:boolean){
 if(age===null)return quiet?.31:.56-.18*build;
 return .71+.26*Math.exp(-Math.max(0,age)*1.8);
}

// Only render both families for the two beats where they overlap. A drop on
// a boundary goes straight to the incoming image, including on the first frame.
export function mirageOpacity(beat:number,age:number|null,chapter:number) {
 const pos=Math.max(0,beat)%MIRAGE_BEATS;
 const x=beat<MIRAGE_BEATS || (age!==null&&age<=pos+.02)?1:Math.min(1,pos/2);
 const fade=x*x*(3-2*x);
 return chapter%4===0?fade:chapter%4===1?1-fade:0;
}
