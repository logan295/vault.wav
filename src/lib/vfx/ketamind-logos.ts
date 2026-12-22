// Separate menu IDs and signed wall cues keep existing show files stable.
export const LOGO_BEATS=128;
export const LOGO_AUTO=59;
export const LOGO_FIRST=60;
export const NEON_AUTO=89;
export const NEON_OFFSET=16;
export const LOGO_LOOKS=[
 "Mercury Relay","Afterburn","Iris Vault","Signal Bloom",
 "Opal Tide","Carbon Copy","Solar Flare","Polar Current",
 "Velvet Circuit","Hyperprint","Porcelain","Singularity",
 "Jade Matrix","Ruby Cathedral","Sunset Drive","Frost Fracture",
 "Circuit Prince","Spore Rider","Scarab OS","Saucer Season",
 "Naga Code","Cactus Choir","Deep Oracle","Twin Caps"
] as const;
// 76–88 are reserved for other families. Never renumber saved shows.
export const logoId=(index:number)=>index<NEON_OFFSET?LOGO_FIRST+index:NEON_AUTO+1+index-NEON_OFFSET;
export function logoPrint(id:number,beat=0){
 if(!Number.isInteger(id)||!Number.isFinite(beat))return undefined;
 const chapter=Math.floor(Math.max(0,beat)/LOGO_BEATS);
 if(id===LOGO_AUTO)return -10-chapter%LOGO_LOOKS.length;
 if(id===NEON_AUTO)return -10-NEON_OFFSET-chapter%(LOGO_LOOKS.length-NEON_OFFSET);
 const i=id>NEON_AUTO?id-NEON_AUTO-1+NEON_OFFSET:id-LOGO_FIRST;
 return i>=0&&i<LOGO_LOOKS.length&&logoId(i)===id?-10-i:undefined;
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
 ["#19ff79","#13c9a6","#cdffbb"],["#f8570b","#e3ff16","#fff3a4"],
 ["#0fead8","#2abfff","#e1fffa"],["#00ddff","#ff168c","#eaff28"],
 ["#bbff08","#1bbc5a","#f8ffd0"],["#8436ff","#d6ff26","#ffc330"],
 ["#3854ff","#23efdb","#92d4ff"],["#ff2176","#33ffc8","#fff3ae"],
];
