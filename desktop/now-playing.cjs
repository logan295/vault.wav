/* eslint-disable @typescript-eslint/no-require-imports */
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const { join } = require('node:path');
const { createInterface } = require('node:readline');

function clean(text) {
  return typeof text === 'string' ? text.replace(/\s+/g, ' ').trim().slice(0, 180) : '';
}
function appName(raw) {
  const name = clean(raw).replace(/ Helper( \(.+\))?$/, '');
  return ({
    'com.spotify.client': 'Spotify', 'com.apple.Music': 'Apple Music',
    'Music': 'Apple Music', 'com.google.Chrome': 'Google Chrome',
    'com.apple.Safari': 'Safari', 'org.mozilla.firefox': 'Firefox',
    'com.microsoft.edgemac': 'Microsoft Edge', 'com.brave.Browser': 'Brave Browser',
    'com.apple.QuickTimePlayerX': 'QuickTime Player', 'org.videolan.vlc': 'VLC',
    'com.logan.womp': 'Womp'
  })[name] || name;
}

// Keep metadata separate from the timing signal. Browser players sometimes
// publish the song but no website identity. Do not guess from a tab title.
function identify(player, processes) {
  const names = [...new Set(processes.map(appName).filter(name => typeof name === 'string' && name))];
  const active = player?.playing === true;
  const bundle = active ? appName(player.parentApplicationBundleIdentifier || player.bundleIdentifier) : '';
  const app = bundle && !bundle.includes('.') ? bundle : '';
  const candidates = names.length ? names : app ? [app] : [];
  const source = candidates.join(' + ');
  const single = active && candidates.length === 1 && (!app || app === candidates[0]);
  if (!single) return {source, title: '', artist: ''};
  const id = clean(player.contentItemIdentifier);
  const service = /^(spotify:|https:\/\/open\.spotify\.com\/)/i.test(id) ? 'Spotify'
    : /^https:\/\/(www\.)?soundcloud\.com\//i.test(id) ? 'SoundCloud' : '';
  return {
    source: service && service !== source ? service + ' · ' + source : source,
    title: clean(player.title), artist: clean(player.artist)
  };
}

function observe(root, publish) {
  let processes = [], player = null, last = '', watcher, pending;
  function update() {
    const info = identify(player, processes);
    const key = JSON.stringify(info);
    if (last === key) return;
    last = key;
    // Chrome can deliver the next title with the previous artist first.
    // Coalesce only song updates. Pauses and source loss clear immediately.
    clearTimeout(pending);
    if (info.title) pending = setTimeout(() => publish({nowPlaying: info}), 350);
    else publish({nowPlaying: info});
  }
  const executable = [join(root, 'desktop/media-control/bin/media-control'),
    '/opt/homebrew/bin/media-control', '/usr/local/bin/media-control'].find(existsSync);
  if (executable) {
    watcher = spawn(executable, ['stream', '--no-diff', '--no-artwork', '--allow-missing-title'],
      {stdio:['ignore','pipe','ignore']});
    createInterface({input:watcher.stdout}).on('line', line => {
      try { player = JSON.parse(line).payload; } catch { player = null; }
      update();
    });
    const reset = () => { player = null; update(); };
    watcher.on('error', reset);
    watcher.on('close', reset);
  }
  return {
    sources(line) {
      try {
        const next = JSON.parse(line);
        processes = Array.isArray(next) ? next.slice(0, 8) : [];
      } catch { processes = []; }
      update();
    },
    stop() { clearTimeout(pending); watcher?.kill('SIGTERM'); }
  };
}
module.exports = { observe, identify };
