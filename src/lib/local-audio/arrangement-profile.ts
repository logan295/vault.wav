import {HOT_SHOT_PROGRAM,isHotShot,type KetamindIdentity} from '../vfx/ketamind-show';
import type {SongMarker} from './song-show';

const HOT_SHOT_ARRANGEMENT:readonly SongMarker[]=HOT_SHOT_PROGRAM.map(cue=>({
 time:cue.time,
 section:cue.section==='Build'?'Build':cue.section==='Drop'?'Drop':cue.section==='Groove'?'Groove':'Quiet',
}));

/** One verified section program for visuals, lighting and the song-show header. */
export function arrangementForTrack(identity:KetamindIdentity,fallback:readonly SongMarker[]):readonly SongMarker[]{
 return isHotShot(identity)?HOT_SHOT_ARRANGEMENT:fallback;
}
