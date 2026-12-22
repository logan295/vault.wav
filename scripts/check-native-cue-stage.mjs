import assert from 'node:assert/strict';import{readFile}from'node:fs/promises';import{parseAnlz}from'rekordbox-parser';
const root=process.argv[2]||'work/native-cue-stage';
const manifest=JSON.parse(await readFile('work/native-cue-stage/manifest.json','utf8'));let parsed=0,labels=0;
const expected=new Map(manifest.tracks.map(t=>[t.analysisPath.replace(/^\//,''),t]));
for(const f of manifest.files){const b=await readFile(root+'/'+f.path),a=parseAnlz(b);const t=expected.get(f.path.replace(/\.EXT$/,'.DAT'));const cues=a.sections.flatMap(s=>s.body?.cues||[]);for(const [slot,time,label]of t.cues){assert.ok(cues.some(c=>c.hotCue===slot&&c.time===time),`${f.path} ${slot} position`);if(f.path.endsWith('.EXT')){assert.ok(cues.some(c=>c.hotCue===slot&&typeof c.comment==='string'&&c.comment.replace(/\0+$/,'')===label),`${f.path} ${slot} label`);labels++}}parsed++}
console.log(JSON.stringify({independentKaitaiParsedFiles:parsed,verifiedNewNativeLabels:labels}));
