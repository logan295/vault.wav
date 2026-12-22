import assert from 'node:assert/strict';
import {mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {registerHooks} from 'node:module';
registerHooks({resolve(s,c,next){if(s==='server-only')return {url:'data:text/javascript,export{}',shortCircuit:true};if(s==='./library'&&c.parentURL?.endsWith('/playlists.ts'))return {url:'data:text/javascript,export async function discoverVolumes(){return []}export async function readIndex(){return {tracks:[]}}',shortCircuit:true};return next(s,c)}});
const root=await mkdtemp(join(tmpdir(),'womp-playlist-test-'));process.env.VAULT_WAV_PLAYLIST_PATH=join(root,'playlists.json');
try{
 const {createPlaylist,updatePlaylist,readPlaylists}=await import('../src/lib/local-audio/playlists.ts');
 const playlist=await createPlaylist('Existing user playlist');
 await updatePlaylist(playlist.id,{trackIds:['original']});
 await Promise.all([updatePlaylist(playlist.id,{addTrackIds:['first']}),updatePlaylist(playlist.id,{addTrackIds:['second']}),updatePlaylist(playlist.id,{addTrackIds:['first']})]);
 const [saved]=await readPlaylists();assert.deepEqual(saved.trackIds,['original','first','second']);assert.equal(saved.name,'Existing user playlist');assert.ok(!('addTrackIds' in saved));
 console.log('PASS: simultaneous additions preserve existing order, retain all additions, skip duplicates and do not persist command fields.');
}finally{await rm(root,{recursive:true,force:true});}
