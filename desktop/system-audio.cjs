/* eslint-disable @typescript-eslint/no-require-imports */
const probe = require('./timing-probe.cjs');
const { spawn } = require('node:child_process');
const { createInterface } = require('node:readline');
const { join } = require('node:path');

module.exports = function registerSystemAudio(ipcMain, root, origin, getWindow) {
  let capture;
  function stop() {
    if (!capture) return;
    const current = capture;
    capture = undefined;
    clearTimeout(current.timeout);
    current.sender.off('did-start-navigation', current.onNavigate);
    current.sender.off('destroyed', stop);
    current.metadata.stop();
    current.child.stdin.end();
    current.child.kill('SIGTERM');
  }
  function authorize(event) {
    const url = new URL(event.senderFrame?.url || 'about:blank');
    if (event.sender !== getWindow()?.webContents || event.senderFrame !== event.sender.mainFrame ||
        url.origin !== origin || url.pathname !== '/') throw new Error('Open Visuals & lighting to capture Mac audio.');
  }
  ipcMain.handle('womp:system-audio:stop', event => {
    authorize(event);
    stop();
  });
  ipcMain.handle('womp:system-audio:start', event => {
    authorize(event);
    stop();
    if (process.platform !== 'darwin') throw new Error('Mac System Audio is available in the macOS app.');
    const sender = event.sender;
    const child = spawn(join(root, 'desktop/audio/womp-system-input'), [], { stdio: ['pipe','pipe','pipe'] });
    const publish = value => {
      if (capture?.child === child && !sender.isDestroyed()) sender.send('womp:system-audio:frame', value);
    };
    const fail = message => {
      publish({ error: message });
      if (capture?.child === child) stop();
    };
    const onNavigate = details => {
      if (details.isMainFrame && !details.isSameDocument) stop();
    };
    const metadata = require('./now-playing.cjs').observe(root, publish);
    // Core Audio can be idle indefinitely before the first song. The
    // native helper reports sources only after AudioDeviceStart succeeds.
    const watchdog = () => setTimeout(() =>
      fail('No audio arrived. Allow .womp in macOS System Audio Recording, then try again.'), 45000);
    capture = { child, metadata, sender, onNavigate, timeout: watchdog() };
    let receivedWindows = false;
    sender.on('did-start-navigation', onNavigate);
    sender.once('destroyed', stop);
    let stderr = '';
    child.stderr.on('data', data => { stderr = (stderr + data.toString()).slice(-500); });
    child.stdin.on('error', () => {});
    child.on('error', error => fail(error.message));
    child.on('close', () => fail(stderr.trim() || 'Mac audio input stopped. Try connecting again.'));
    createInterface({ input: child.stdout }).on('line', line => {
      if (capture?.child !== child) return;
      if (line.startsWith('sources ')) {
        const sources = line.slice(8);
        if (!receivedWindows) {
          if (sources === '[]') {
            clearTimeout(capture.timeout);
            capture.timeout = null;
          } else if (!capture.timeout) {
            capture.timeout = watchdog();
          }
        }
        return metadata.sources(sources);
      }
      const windows = line.trim().split(' ').map(Number);
      if (!windows.length || windows.length > 160 || windows.length % 5 || !windows.every(Number.isFinite)) return;
      if (!receivedWindows) {
        receivedWindows = true;
        clearTimeout(capture.timeout);
      }
      publish({ windows });
      probe('bands', windows);
    });
  });
  return stop;
};
