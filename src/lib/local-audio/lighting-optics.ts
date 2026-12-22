export const LIGHT_OPTICS=['Music auto','Pencil beam','Soft frost wash','Flat fan','Vertical fan','Split fan','Cross fan','3-facet prism','8-facet prism','Flower prism','Iris bloom','Cone tunnel','Gobo spokes','Breakup dots','Bar shutter','Spiral gobo'] as const;
export type LightOptic=typeof LIGHT_OPTICS[number];
/** Optical families are separate from the fixture's pan/tilt movement. */
export function lightOpticAt(choice:LightOptic,beat:number,dropBeat:number|null,build:number){
 const manual=LIGHT_OPTICS.indexOf(choice);
 if(manual>0)return manual-1;
 if(dropBeat!==null)return [7,5,8,10][Math.floor(Math.max(0,dropBeat)/8)%4];
 return build>0?9:Math.floor(Math.max(0,beat)/32)%2?2:1;
}
/** Source-time CO2 burst: one short emission, then a dissipating cloud. */
export function smokeEnvelope(age:number){
 if(!Number.isFinite(age)||age<0||age>=5)return 0;
 return Math.min(1,age/.07)*Math.exp(-Math.max(0,age-.4)*.9);
}
export function smokeParticleAt(age:number,index:number,height:number):{x:number;y:number;z:number;size:number;opacity:number}{
 const hash=(n:number)=>{const v=Math.sin(n*127.1+41.7)*43758.5453;return v-Math.floor(v);};
 const delay=hash(index)*.3,t=age-delay;
 if(t<0||t>4.5)return {x:0,y:0,z:0,size:0,opacity:0};
 const spread=.12+t*.32,angle=hash(index+9)*Math.PI*2;
 return {x:Math.cos(angle)*spread+Math.sin(t*1.1+index)*t*.12,y:height*(1-Math.exp(-t*2.4))*(.6+hash(index+3)*.4),z:Math.sin(angle)*spread,
 size:.28+t*.7,opacity:smokeEnvelope(t)*(.4+hash(index+4)*.6)};
}
