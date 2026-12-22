import assert from 'node:assert/strict';
import {importedBeatGrid} from '../src/lib/perform/grid-source.ts';
import {gridTicks} from '../src/lib/perform/beat-grid.ts';
import {waveformAlignedStart} from '../src/lib/perform/draw-waveform.ts';
assert.deepEqual(importedBeatGrid({bpm:127.37,firstBeatMs:123.456}),{bpm:127.37,firstBeatSecs:.123456});
for(const value of [null,{bpm:NaN,firstBeatMs:0},{bpm:120,firstBeatMs:null},{bpm:120,firstBeatMs:-1}])assert.equal(importedBeatGrid(value),null);
for(const ratio of [1,2])for(const width of [388,760,1280])for(const start of [-1.234,0,1.234,210.123]){
 const span=16*60/127.37,aligned=waveformAlignedStart(start,span,width,ratio);
 assert(Math.abs(aligned-start)/span*width*ratio<=.500001,'no more than half a physical pixel snap');
 const pixelsPerSecond=width*ratio/span;
 for(const tick of gridTicks(.123456,60/127.37,aligned,span)){
  const grid=Math.round((tick.time-aligned)*pixelsPerSecond);
  const waveform=Math.round(tick.time*pixelsPerSecond)-Math.round(aligned*pixelsPerSecond);
  assert(Math.abs(grid-waveform)<=1,'beat and source raster agree to one physical pixel');
 }
}
assert.deepEqual(gridTicks(NaN,.5,0,8),[]);
console.log('PASS: imported decimal BPM/anchor preserved; ruler/source alignment across DPR1/2 and388/760/1280 widths within1 physical pixel.');
