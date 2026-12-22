import 'server-only';
import {readFile,stat} from 'node:fs/promises';
import {dirname,join} from 'node:path';

/** Optional rehearsed show timing. Never change the DJ grid or write to the USB. */
export async function readStageCues(id:string,audioPath:string) {
  if(!/^[a-f0-9]{24}$/i.test(id))return null;
  const root=dirname(process.env.VAULT_WAV_INDEX_PATH || join(process.cwd(),'var/local-library.json'));
  try {
    const data=JSON.parse(await readFile(join(root,'stage-cues-v1',id+'.json'),'utf8'));
    const source=await stat(audioPath);
    const {drops,bpm,anchor}=data;
    if(source.size!==data.size||source.mtimeMs!==data.mtime)return null;
    if(!Number.isFinite(bpm)||bpm<40||bpm>260||!Number.isFinite(anchor)||anchor<0||anchor>=60/bpm)return null;
    if(!Array.isArray(drops)||!drops.length||!drops.every((v,i)=>Number.isFinite(v)&&v>=0&&(!i||v>drops[i-1])))return null;
    return {drops:drops as number[],bpm:bpm as number,anchor:anchor as number};
  } catch {return null;}
}
