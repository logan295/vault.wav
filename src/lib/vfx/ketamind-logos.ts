// Separate menu IDs and signed wall cues keep existing show files stable.
export const LOGO_BEATS=128;
export const LOGO_AUTO=59;
export const LOGO_FIRST=60;
export const LOGO_LOOKS=[
 "Mercury Relay","Afterburn","Iris Vault","Signal Bloom",
 "Opal Tide","Carbon Copy","Solar Flare","Polar Current",
 "Velvet Circuit","Hyperprint","Porcelain","Singularity",
 "Jade Matrix","Ruby Cathedral","Sunset Drive","Frost Fracture"
] as const;
export function logoPrint(id:number,beat=0){
 if(id===LOGO_AUTO) id=LOGO_FIRST+Math.floor(Math.max(0,beat)/LOGO_BEATS)%LOGO_LOOKS.length;
 return Number.isInteger(id)&&id>=LOGO_FIRST&&id<LOGO_FIRST+LOGO_LOOKS.length?-10-(id-LOGO_FIRST):undefined;
}

// Key, bounce and rim follow the material of the active print. Explicit
// console palettes still take priority over these automatic colours.
export const LOGO_LIGHTS = [
 ["#426aff","#27dfff","#e1faff"], ["#ff3814","#ff8e20","#ffe0b0"],
 ["#9151ff","#30eacb","#dccaff"], ["#ffde8a","#9380fa","#fff8e2"],
 ["#38b6ff","#ff79dd","#acfff2"], ["#ff4540","#ffbf85","#fff0de"],
 ["#ff9123","#ff5027","#ffeb8c"], ["#22d3ff","#526dff","#ccfaff"],
 ["#ff428c","#ad44ff","#ffc8ea"], ["#bb68ff","#ffd53e","#fff9da"],
 ["#597ded","#6ad8ff","#f8fcff"], ["#23dbff","#ff489c","#fff7c6"],
 ["#00e89b","#0fbacc","#b2ffcd"], ["#ff2448","#ff761c","#ffcc78"],
 ["#ff6143","#bd42ed","#ffcc52"], ["#77d4ff","#787dff","#ebfbff"],
];
