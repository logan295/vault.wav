import {assertLocalRequest,discoverVolumes,readIndex} from '@/lib/local-audio/library';
import {readRekordboxLibrary} from '@/lib/local-audio/rekordbox';
export const runtime='nodejs';
export async function GET(request:Request){
  try{
    assertLocalRequest(request);
    const [volumes,index]=await Promise.all([discoverVolumes(),readIndex()]);
    const playlists=[];
    const sources=[];
    for(const volume of volumes.filter(v=>v.rekordboxDetected)){
      const library=await readRekordboxLibrary(volume.rootPath);if(!library)continue;
      const tracks=index.tracks.filter(t=>t.volumeId===volume.id);
      const ids=new Map(tracks.flatMap(t=>t.rekordbox?[[t.rekordbox.trackId,t.id] as const]:[]));
      const paths=new Map(tracks.map(t=>[t.relativePath.replace(/^[/\\]+/,'').replaceAll('\\','/').normalize('NFC').toLowerCase(),t.id]));
      for(const playlist of library.playlists){
        const trackIds=playlist.trackIds.flatMap(id=>{const match=ids.get(id)||paths.get(library.trackPaths.get(id)||'');return match?[match]:[]});
        playlists.push({id:`rekordbox:${volume.id}:${playlist.id}`,name:playlist.name,folderPath:playlist.folderPath,sourceName:volume.name,trackIds,totalTracks:playlist.trackIds.length,missingTracks:playlist.trackIds.length-trackIds.length,readOnly:true,createdAt:'',updatedAt:''});
      }
      sources.push({name:volume.name,playlists:library.playlistCount,tracks:library.trackCount});
    }
    return Response.json({playlists,sources},{headers:{'cache-control':'no-store'}});
  }catch{return Response.json({error:'Could not read Rekordbox USB playlists.'},{status:500})}
}
