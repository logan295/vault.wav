/* eslint-disable @typescript-eslint/no-require-imports */
const { execFile } = require('node:child_process');
const { readdir, stat } = require('node:fs/promises');
const { watch } = require('node:fs');
const { join } = require('node:path');
const { promisify } = require('node:util');

async function isUsb(path) {
  const { stdout } = await promisify(execFile)('/usr/sbin/diskutil', ['info', '-plist', path], { timeout: 5000 });
  // Use the nonlocalized plist fields. Exclude internal disks, disk images
  // and network mounts even if they also appear in /Volumes.
  return /<key>BusProtocol<\/key>\s*<string>USB<\/string>/.test(stdout)
    && /<key>Internal<\/key>\s*<false\/>/.test(stdout);
}

function monitorUsb(origin, notify, { root = '/Volumes', eligible = isUsb } = {}) {
  let previous = new Map();
  let stopped = false, running = false, again = false, timer, watcher;
  async function check() {
    if (stopped) return;
    if (running) { again = true; return; }
    running = true;
    try {
      const current = new Map();
      for (const entry of await readdir(root, { withFileTypes: true })) {
        if (!entry.isDirectory() || entry.name.startsWith('.')) continue;
        const info = await stat(join(root, entry.name)).catch(() => null);
        if (info) current.set(entry.name, info.dev);
      }
      const added = [...current.keys()].filter(name => previous.get(name) !== current.get(name));
      if (!added.length && current.size === previous.size) return;
      previous = current;
      notify();
      if (!added.length) return;
      const response = await fetch(origin + '/api/local/volumes');
      if (!response.ok) throw new Error('Unable to detect USB drives.');
      const { volumes } = await response.json();
      for (const name of added) {
        if (stopped) return;
        const volume = volumes.find(v => v.name === name);
        if (!volume) { previous.delete(name); continue; }
        try {
          if (!await eligible(join(root, name))) continue;
          const result = await fetch(origin + '/api/local/scan', {
            method: 'POST', headers: { 'content-type': 'application/json' },
            body: JSON.stringify({ volumeIds: [volume.id], automatic: true }),
          });
          if (!result.ok) throw new Error((await result.json()).error || 'USB scan failed.');
          if (!stopped) notify();
        } catch (error) {
          if (!stopped) notify(error.message);
        }
      }
    } catch (error) {
      previous.clear();
      if (!stopped) notify(error.message);
    } finally {
      running = false;
      if (again) { again = false; schedule(); }
    }
  }
  function schedule() {
    clearTimeout(timer);
    if (!stopped) timer = setTimeout(check, 650);
  }
  // Coalesce mount notifications. The fallback also covers wake from sleep
  // and missed events without repeatedly opening the library or scanning files.
  try {
    watcher = watch(root, schedule);
    watcher.on('error', () => watcher.close());
  } catch { /* Periodic detection remains available. */ }
  const interval = setInterval(check, 12000);
  schedule();
  return () => { stopped = true; clearTimeout(timer); clearInterval(interval); watcher?.close(); };
}
module.exports = { monitorUsb, isUsb };
