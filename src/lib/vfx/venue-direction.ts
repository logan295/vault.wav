// In STAGE_CHOICES order. Hues are in degrees. Each venue has a home hue,
// split interval, and palette offset. Motion follows the track across stage changes.
export const VENUE_SCORES = [
  ["Aurora ribbons", 177, 96, 0],
  ["Velocity tunnel", 26, 171, 4],
  ["Signal peaks", 204, 139, 3],
  ["Iris", 329, 87, 2],
  ["Solar gates", 8, 40, 7],
  ["Polar spectrum", 153, 72, 5],
  ["Spinal wave", 81, 203, 1],
  ["Gravity well", 262, 134, 6],
  ["Rose window", 282, 55, 7],
  ["Flux grid", 44, 158, 4],
  ["Crystal lattice", 188, 132, 1],
  ["Reactor core", 356, 188, 3],
  ["Eclipse", 226, 170, 2],
] as const;
export const LASER_MOVES=[25,28,31,32,26,18,40,39] as const;
export const LIGHT_MOVES=["Spiral bloom","Cross sweep","Mirrored fans","Wave","Symmetric arch","Orbit sweep","Prism chase","Wide wash"] as const;
const stride=[1,3,5,7] as const;
// These increments are coprime to 20. One complete pass visits every
// subject, with a different family (organic, audio, geometry, creature)
// on adjacent drops. Relative phase varies across venues and songs.
const artStep=[3,7,9,11,13,17,19,1] as const;
const tint=[-115,104,-38,54,168,-72,25,128] as const;
// Direction is a pure function of the song, venue and ordinal. No playback
// history is needed to reconstruct a cue after a seek or on a second display.
export function venueScore(key:string,venue:number,count:number,offset=0) {
  let song=17;
  for(let i=0;i<key.length;i++)song=(song*31+key.charCodeAt(i))>>>0;
  const seed=Math.imul(song^(song>>>16)^1433,0x45d9f3b)>>>0;
  const [,home,split,rig]=VENUE_SCORES[venue]??VENUE_SCORES[0];
  return Array.from({length:count+1},(_,i)=>{
    const n=offset+i;
    const variant=((song>>>7)+venue*5+n*stride[(song+venue)%4])%8;
    const hue=(home+(song%31)-15+(n===0?0:tint[(variant+rig)%8])+360)%360;
    const secondary=(hue+split+(n%3-1)*16+360)%360;
    const third=(hue+193+n*23)%360;
    const hues=[hue/360,secondary/360,third/360] as const;
    const colors=[hue,secondary,third].map(value=>`hsl(${value},96%,57%)`);
    return {
      venue,variant,colors,hues,ordinal:n,
      artwork:((seed>>>8)+venue*7+n*artStep[seed%8])%20,
      motif:((song>>>4)+venue*7+n*([3,7][(venue+song)%2]))%10,
      laser:((song>>>11)+n*stride[(song>>>5)%4])%8,
      light:((song>>>13)+n*stride[(song>>>8)%4])%8,
    };
  });
}
export type CueDirection={cue:VenueCue;laser:number;light:number;auto:boolean;print?:number;reel?:number;mirage?:number;opacity?:number};
export type VenueCue=ReturnType<typeof venueScore>[number];
