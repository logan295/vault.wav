type NamedVfx=Partial<{id:string;label:string;group:string;src:string;poster:string}>;
/** Retired mixed-character packs stay on disk for compatibility, never in live selection. */
export function isRetiredVfx(clip:NamedVfx){
 // The public installer ships the Mantissa bank and accepts local imports.
 if(process.env.NEXT_PUBLIC_WOMP_PUBLIC==='1' && clip.src?.startsWith('/vj-loops/') &&
    !/^\/vj-loops\/mantissa-\d+\.mp4$/.test(clip.src))return true;
 const value=[clip.id,clip.label,clip.group,clip.src,clip.poster].filter(Boolean).join(' ');
 return /(?:horse|tinder|menagerie|stampede|rodeo|carousel)/i.test(value)||/(?:^|[\W_])rats?(?=$|[\W_])/i.test(value)||/\/vj-loops\/ketamind\//i.test(value)||clip.group==='KETAMIND / Custom';
}
export function cleanVfxSource(source:string){return !isRetiredVfx({src:source});}
