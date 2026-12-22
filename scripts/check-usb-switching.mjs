// Run against a built standalone runtime, never against the user's library.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, rename, rm, writeFile, readFile } from 'node:fs/promises';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import monitor from '../desktop/usb-monitor.cjs';

const scratch = await mkdtemp(join(tmpdir(), 'womp-usb-'));
const root = join(scratch, 'Volumes');
const indexPath = join(scratch, 'index.json');
await mkdir(root);
const socket = createServer().listen(0, '127.0.0.1');
await once(socket, 'listening');
const port = socket.address().port;
await new Promise(done => socket.close(done));
const origin = 'http://127.0.0.1:' + port;
const server = spawn(process.execPath, [resolve(process.argv[2] || '.next/standalone/server.js')], {
  env: { ...process.env, PORT: String(port), HOSTNAME: '127.0.0.1', VAULT_WAV_INDEX_PATH: indexPath,
    VAULT_WAV_VOLUMES_ROOT: root, VAULT_WAV_PLAYLIST_PATH: join(scratch, 'playlists.json') },
  stdio: 'inherit',
});
const api = async (path, body) => {
  const res = await fetch(origin + '/api/local/' + path, body && {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  const result = await res.json();
  if (!res.ok) throw Error(result.error);
  return result;
};
const index = async () => JSON.parse(await readFile(indexPath, 'utf8'));
const poll = async check => {
  for (let i = 0; i < 100; i++) {
    if (await check()) return;
    await wait(100);
  }
  throw Error('Timed out waiting for USB update');
};
async function mount(name) {
  const dir = join(root, name, 'Jungle v1 ');
  await mkdir(dir, { recursive: true });
  const wav = Buffer.alloc(16044);
  wav.write('RIFF'); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(8000, 24); wav.writeUInt32LE(16000, 28);
  wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
  wav.write('data', 36); wav.writeUInt32LE(wav.length - 44, 40);
  await writeFile(join(dir, 'song.WAV'), wav);
  await writeFile(join(dir, '._song.WAV'), wav);
  return (await api('volumes')).volumes.find(v => v.name === name).id;
}
let stop;
try {
  await poll(() => api('desktop-health').catch(() => false));
  const first = await mount('Old');
  await api('scan', { volumeIds: [first] });
  const original = (await index()).tracks[0];
  await rename(join(root, 'Old'), join(scratch, 'Old'));
  assert.deepEqual((await api('volumes')).selectedVolumeIds, []);
  await assert.rejects(api('scan', { volumeIds: [first] }), /disconnected/);
  assert.deepEqual((await index()).tracks, [original]);
  const second = await mount('New V2');
  assert.equal((await api('scan', { volumeIds: [first, second, second] })).indexed, 1);
  assert.deepEqual((await index()).selectedVolumeIds, [second]);
  assert.deepEqual((await index()).tracks[0], original);
  const errors = [];
  let updates = 0;
  stop = monitor.monitorUsb(origin, error => { if (error) errors.push(error); updates++; },
    { root, eligible: async path => !path.endsWith('Image') });
  await poll(() => updates >= 2);
  await rename(join(scratch, 'Old'), join(root, 'Old'));
  await mount('Image');
  await poll(async () => (await index()).selectedVolumeIds.length === 2);
  assert.deepEqual(new Set((await index()).selectedVolumeIds), new Set([first, second]));
  assert.equal((await api('tracks')).tracks.filter(t => t.available).length, 2);
  await api('scan', { volumeIds: [first], visibleIds: [first, second] });
  await api('scan', { volumeIds: [second], automatic: true });
  assert.deepEqual((await index()).selectedVolumeIds, [first]);
  await api('scan', { volumeIds: [second], visibleIds: [first, second] });
  assert.deepEqual((await index()).selectedVolumeIds, [second]);
  assert.deepEqual((await index()).excludedVolumeIds, [first]);
  assert.deepEqual(errors, []);
  console.log('PASS: stale selection, unplug, nested files, two drives, automatic arrival, manual exclusion, cached tracks and re-selection.');
} finally {
  stop?.();
  if (server.exitCode === null) { server.kill(); await once(server, 'exit'); }
  await rm(scratch, { recursive: true, force: true });
}
