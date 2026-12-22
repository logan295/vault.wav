/* eslint-disable @typescript-eslint/no-require-imports */
const probe = require('./timing-probe.cjs');
const dgram = require('node:dgram');
const fields = 17;
function oscText(text) {
  const bytes = Buffer.alloc((text.length + 4) & ~3);
  bytes.write(text);
  return bytes;
}
const header = Buffer.concat([oscText('/womp/show'), oscText(',' + 'f'.repeat(fields))]);
function encode(values) {
  if (!Array.isArray(values) || values.length !== fields ||
      !values.every(x => Number.isFinite(x) && Math.abs(x)<1e7)) return null;
  const buffer = Buffer.alloc(header.length+4*fields);
  header.copy(buffer);
  values.forEach((x,i)=>buffer.writeFloatBE(x,header.length+4*i));
  return buffer;
}
// Preserve the 17-float public OSC contract. Only the bundled stage gets the motif pair and blend.
const stageHeader=Buffer.concat([oscText('/womp/stage'),oscText(','+'f'.repeat(20))]);
// The extended packet is local to the bundled stage. Keep external OSC unchanged.
const venueHeader=Buffer.concat([oscText('/womp/stage'),oscText(','+'f'.repeat(40))]);
const directionHeader=Buffer.concat([oscText('/womp/stage'),oscText(','+'f'.repeat(48))]);
function encodeStage(values,look) {
  const base=encode(values);
  if(!base||!Array.isArray(look)||![3,23,31].includes(look.length)||!look.every(Number.isFinite))return base;
  const packet=Buffer.concat([look.length===3?stageHeader:look.length===31?directionHeader:venueHeader,base.subarray(header.length),Buffer.alloc(4*look.length)]);
  look.forEach((v,i)=>packet.writeFloatBE(i<3?Math.min(i===2?1:9,Math.max(0,v)):Math.max(i===29&&Number.isInteger(v)&&v<=-10&&v>=-33?-33:-1,Math.min(100,v)),packet.length-4*look.length+4*i));
  return packet;
}
const {spawn} = require('node:child_process');
const {join} = require('node:path');
const {appendFileSync} = require('node:fs');
function registerOutput(ipcMain, getWindow, origin, root, log) {
  let socket, stage, osc=false;
  const trusted = event => {
    const main = getWindow()?.webContents;
    return !!main && main===event.sender && event.senderFrame===main.mainFrame &&
      main.getURL().startsWith(origin+'/');
  };
  function update() {
    if ((osc || stage) && !socket) {
      socket=dgram.createSocket('udp4');
      socket.on('error', error => appendFileSync(log,'Show: '+error.message+'\n'));
    } else if (!osc && !stage && socket) {
      socket.close();
      socket=undefined;
    }
    const win=getWindow();
    if(win&&!win.isDestroyed())win.webContents.send('womp:show-enabled',!!socket,!!stage);
  }
  function close(){ if(stage)stage.kill('SIGTERM'); }
  ipcMain.handle('womp:godot-toggle', event=>{
    if(!trusted(event))throw Error('Invalid window');
    if(stage)return close();
    const folder=join(root,'desktop','stage');
    const exe=join(root,'Godot.app','Contents','MacOS','Godot');
    const child=spawn(exe,['--main-pack',join(folder,'stage.pck'),'--max-fps','60'],{
      cwd:folder,stdio:['ignore','pipe','pipe']
    });
    stage=child;
    const report=msg=>appendFileSync(log,'Godot: '+msg+'\n');
    child.stderr.on('data',report);
    child.stdout.on('data',report);
    child.on('error',e=>report(e.message));
    child.once('close',()=>{if(stage===child){stage=undefined;update();}});
    update();
  });
  ipcMain.on('womp:show-frame',(event,values,look)=>{
    if(!socket||!trusted(event))return;
    const data=stage?encodeStage(values,look):encode(values);
    if (data) {
      socket.send(data,9010,'127.0.0.1');
      probe('frame', values);
    }
  });
  ipcMain.on('womp:show-ready',event=>{
    if(event.sender===getWindow()?.webContents) event.reply('womp:show-enabled',!!socket,!!stage);
  });
  return {close,setOsc(value){osc=value;update();}};
}
module.exports = {registerOutput,encode,encodeStage};
