// Separate menu IDs and signed wall cues keep existing show files stable.
export const LOGO_AUTO=59;
export const LOGO_FIRST=60;
export const LOGO_LOOKS=[
 "Mercury Relay","Afterburn","Iris Vault","Signal Bloom",
 "Opal Tide","Carbon Copy","Solar Flare","Polar Current",
 "Velvet Circuit","Hyperprint","Porcelain","Singularity",
 "Jade Matrix","Ruby Cathedral","Sunset Drive","Frost Fracture"
] as const;
export function logoPrint(id:number,beat=0){
 if(id===LOGO_AUTO) id=LOGO_FIRST+Math.floor(Math.max(0,beat)/32)%LOGO_LOOKS.length;
 return Number.isInteger(id)&&id>=LOGO_FIRST&&id<LOGO_FIRST+LOGO_LOOKS.length?-10-(id-LOGO_FIRST):undefined;
}
