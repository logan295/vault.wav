/* eslint-disable @typescript-eslint/no-require-imports */
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('wompHardware',{
 listAudio:()=>ipcRenderer.invoke('womp:audio:list'),
 startAudio:config=>ipcRenderer.invoke('womp:audio:start',config),
 stopAudio:()=>ipcRenderer.invoke('womp:audio:stop'),
 audioStatus:()=>ipcRenderer.invoke('womp:audio:status'),
 writeAudio:buffer=>ipcRenderer.send('womp:audio:pcm',new Uint8Array(buffer))
});

ipcRenderer.on('womp:usb-changed', (_event, error) => {
  window.dispatchEvent(new CustomEvent('womp-usb-changed', { detail: error || null }));
});

let stageEnabled = false, stageRunning = false;
ipcRenderer.on('womp:show-enabled', (_event, value, running) => {
  stageEnabled = !!value;
  stageRunning = !!running;
  window.dispatchEvent(new Event('womp-output-change'));
});
contextBridge.exposeInMainWorld('wompStage', {
  enabled: () => stageEnabled,
  running: () => stageRunning,
  toggle: () => ipcRenderer.invoke('womp:godot-toggle'),
  send: (values,look) => { if (stageEnabled) ipcRenderer.send('womp:show-frame', values,look); }
});
ipcRenderer.send('womp:show-ready');

contextBridge.exposeInMainWorld('wompSystemAudio', {
  start: () => ipcRenderer.invoke('womp:system-audio:start'),
  stop: () => ipcRenderer.invoke('womp:system-audio:stop'),
  subscribe: callback => {
    const listener = (_event, frame) => callback(frame);
    ipcRenderer.on('womp:system-audio:frame', listener);
    return () => ipcRenderer.removeListener('womp:system-audio:frame', listener);
  }
});

ipcRenderer.on('womp:mode', (_event,mode)=>{
  window.dispatchEvent(new CustomEvent('womp-mode',{detail:mode}));
});
// Preserve normal browser navigation in the web edition. In the desktop
// app, keep the decks and controller alive when moving between the two.
window.addEventListener('click',event=>{
  if (event.button!==0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link=event.target.closest?.('a[href]');
  if(!link || link.origin!==location.origin) return;
  const toDecks=location.pathname==='/' && link.pathname==='/perform';
  const fromDecks=location.pathname==='/perform' && link.classList.contains('perform-brand');
  if(!toDecks && !fromDecks) return;
  event.preventDefault();
  ipcRenderer.send('womp:workspace',toDecks?'perform':'return');
},true);
