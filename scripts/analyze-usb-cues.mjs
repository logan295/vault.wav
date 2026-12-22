import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
import {writeFile,mkdir,copyFile,realpath} from 'node:fs/promises';
import {dirname,join,sep,resolve} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {spawn} from 'node:child_process';
registerHooks({resolve(s,c,next){if(s==='server-only')return{url:'data:text/javascript,export{}',shortCircuit:true};try{return next(s,c)}catch(e){if(s.startsWith('.')&&c.parentURL?.startsWith('file:')){const p=new URL(s+'.ts',c.parentURL);if(existsSync(fileURLToPath(p)))return next(s+'.ts',c)}throw e}}});
const {discoverVolumes,listTracks}=await import('../src/lib/local-audio/library.ts');
const {waveformAnalysis}=await import('../src/lib/local-audio/waveform.ts');
const {savePerformanceMetadata,readPerformanceMetadata}=await import('../src/lib/local-audio/performance-metadata.ts');
const {barEnergy,suggestCues,defaultCueAnalysis}=await import('../src/lib/perform/cue-analysis.ts');
const {buildRekordboxXml}=await import('../src/lib/local-audio/rekordbox-export.ts');
const {readRekordboxLibrary}=await import('../src/lib/local-audio/rekordbox.ts');
const volumes=(await discoverVolumes()).filter(v=>v.selected),tracks=(await listTracks()).filter(t=>t.available);
if(!tracks.length)throw Error('No mounted selected USB tracks');
const stamp=new Date().toISOString().replace(/[:.]/g,'-');
const output=process.env.WOMP_CUE_REPORT||resolve('work/usb-cue-analysis-report.json');
const localFile=join(dirname(process.env.VAULT_WAV_INDEX_PATH),'performance-metadata.json');
for(const v of volumes){const backup=join(v.rootPath,'.womp','backups',stamp);await mkdir(backup,{recursive:true});for(const [src,name]of [[join(v.rootPath,'.womp/track-metadata.json'),'track-metadata.json'],[localFile,'mac-performance-metadata.json'],[join(v.rootPath,'PIONEER/rekordbox/export.pdb'),'export.pdb']])try{await copyFile(src,join(backup,name))}catch(e){if(e.code!=='ENOENT')throw e}}
const before=tracks.map(t=>({id:t.id,path:t.relativePath,performance:t.performance,rekordboxCues:t.rekordbox?.cues||[]}));
await writeFile(output.replace('.json','.before.json'),JSON.stringify(before,null,2));
const report={startedAt:new Date().toISOString(),total:tracks.length,completed:0,added:0,usbSaved:0,errors:[],tracks:[],backups:stamp};
const decode=path=>new Promise((res,rej)=>{const child=spawn('/opt/homebrew/bin/ffmpeg',['-v','error','-threads','1','-i',path,'-ac','1','-ar','4000','-f','f32le','pipe:1']);const chunks=[],errors=[];child.stdout.on('data',b=>chunks.push(b));child.stderr.on('data',b=>errors.push(b));child.on('error',rej);child.on('close',code=>{if(code)return rej(Error(Buffer.concat(errors).toString()));const b=Buffer.concat(chunks);res(Float32Array.from(new Float32Array(b.buffer,b.byteOffset,b.length/4)))})});
let cursor=0;
async function worker(){while(cursor<tracks.length){const track=tracks[cursor++];try{
 const volume=volumes.find(v=>v.id===track.volumeId);if(!volume)throw Error('USB missing');
 const path=await realpath(join(volume.rootPath,track.relativePath));if(!path.startsWith(volume.rootPath+sep))throw Error('Invalid source path');
 let bpm=track.bpm,anchor=track.performance?.firstBeatSecs??(track.rekordbox?.firstBeatMs!=null?track.rekordbox.firstBeatMs/1000:null),key=track.musicalKey;
 const extra={};
 if(!bpm||anchor===null){const a=await waveformAnalysis(track.id,path);if(!bpm&&a.bpm){bpm=a.bpm;extra.bpm=bpm}if(anchor===null){anchor=a.beatOffsetSecs||0;extra.firstBeatSecs=anchor}if(!key&&a.musicalKey){key=a.musicalKey;extra.musicalKey=key}}
 if(!bpm)throw Error('No reliable BPM; needs manual grid');
 const samples=await decode(path),duration=samples.length/4000;
 const energy=barEnergy(samples,4000,duration,bpm,anchor??0);
 const suggestions=suggestCues(energy,240/bpm,anchor??0,duration,defaultCueAnalysis);
 const result=await savePerformanceMetadata(track,volume.rootPath,{...extra,analyzedAt:new Date().toISOString()},{suggestions,limit:8,beatSecs:60/bpm});
 if(!result.usbSaved)throw Error('USB metadata write failed');
 report.added+=result.added;report.usbSaved++;report.tracks.push({id:track.id,title:track.title,added:result.added,suggested:suggestions.map(c=>c.label),cues:result.metadata.hotCues,labels:result.metadata.hotCueLabels});
 }catch(e){report.errors.push({id:track.id,title:track.title,error:e.message})}
 report.completed++;if(report.completed%20===0||report.completed===tracks.length){await writeFile(output,JSON.stringify(report,null,2));console.log(JSON.stringify({completed:report.completed,total:report.total,added:report.added,usbSaved:report.usbSaved,errors:report.errors.length}))}
}}
console.log(JSON.stringify({started:tracks.length,backups:stamp}));await Promise.all(Array.from({length:3},worker));
const restore=await readPerformanceMetadata(volumes);let preserved=0;
for(const track of tracks){const saved=restore(track);if(!saved)continue;const old=track.performance?.hotCues??Array.from({length:8},(_,i)=>{const c=track.rekordbox?.cues.find(c=>c.kind==='hot'&&c.slot===i+1);return c?c.timeMs/1000:null});for(let i=0;i<8;i++)if(old[i]!==null&&old[i]!==undefined){if(saved.hotCues?.[i]!==old[i])throw Error(`Cue preservation failed: ${track.id}/${i}`);const label=track.performance?.hotCueLabels?.[i]??track.rekordbox?.cues.find(c=>c.kind==='hot'&&c.slot===i+1)?.label;if(label&&saved.hotCueLabels?.[i]!==label)throw Error(`Label preservation failed ${track.id}/${i}`);preserved++}}
for(const volume of volumes){const updated=tracks.filter(t=>t.volumeId===volume.id).map(t=>({...t,performance:restore(t),location:pathToFileURL(join(volume.rootPath,t.relativePath)).href.replace(/^file:\/\//,'file://localhost')}));const library=await readRekordboxLibrary(volume.rootPath);const ids=new Map(updated.filter(t=>t.rekordbox).map(t=>[t.rekordbox.trackId,t.id]));const playlists=(library?.playlists||[]).map(p=>({id:String(p.id),name:p.name,trackIds:p.trackIds.flatMap(id=>ids.has(id)?[ids.get(id)]:[])}));const folder=join(volume.rootPath,'.womp/exports');await mkdir(folder,{recursive:true});await writeFile(join(folder,'womp-analyzed-cues.xml'),buildRekordboxXml(updated,playlists));}
report.finishedAt=new Date().toISOString();report.preservedExistingHotCues=preserved;await writeFile(output,JSON.stringify(report,null,2));console.log(JSON.stringify({finished:true,completed:report.completed,added:report.added,usbSaved:report.usbSaved,preserved,errors:report.errors}));
