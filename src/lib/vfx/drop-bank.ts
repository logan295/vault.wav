import {STUDIO_CLIPS} from './builtins';
export type DropVfxBank='mix'|'ketamind'|'adaptive'|'trippy';
export const KETAMIND_DROP_SOURCES=STUDIO_CLIPS.filter(clip=>clip.group==='KETAMIND / Custom').map(clip=>clip.src);
const bass=STUDIO_CLIPS.filter(clip=>['Bass Impact / Mantissa','Dubstep / heavy drops'].includes(clip.group)).map(clip=>clip.src);
// Introduce brand looks immediately, then alternate them with sections of the bass bank.
export const CURATED_DROP_SOURCES:string[]=[];
const stride=Math.ceil(bass.length/Math.max(1,KETAMIND_DROP_SOURCES.length));
for(let i=0;i<Math.max(1,KETAMIND_DROP_SOURCES.length);i++){
 if(KETAMIND_DROP_SOURCES[i])CURATED_DROP_SOURCES.push(KETAMIND_DROP_SOURCES[i]);
 CURATED_DROP_SOURCES.push(...bass.slice(i*stride,(i+1)*stride));
}
export function dropSourcesFor(bank:DropVfxBank){return bank==='ketamind'&&KETAMIND_DROP_SOURCES.length?KETAMIND_DROP_SOURCES:CURATED_DROP_SOURCES;}
