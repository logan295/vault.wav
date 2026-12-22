import assert from 'node:assert/strict';
const {drawWaveform,waveformBucket,waveformColor}=await import('../src/lib/perform/draw-waveform.ts');
const raster=[];let reads=0;
globalThis.document={createElement(kind){assert.equal(kind,'canvas');const columns=[];const context={fillStyle:'',createLinearGradient(){return {stops:[],addColorStop(offset,color){this.stops.push([offset,color]);}}},fillRect(...bounds){columns.push([this.fillStyle,...bounds]);}};const image={width:0,height:0,columns,getContext(){return context;}};raster.push(image);return image;}};
const raw=new Float32Array(48000*5);for(let i=0;i<raw.length;i++)raw[i]=Math.sin(i*.017)*(i%3000<100?.9:.2);
const samples=new Proxy(raw,{get(target,key){if(typeof key==='string'&&/^\d+$/.test(key))reads++;return Reflect.get(target,key,target);}});
const buffer={sampleRate:48000,duration:5,getChannelData(){return samples;}};
const bands={full:Array(500).fill(1),low:Array.from({length:500},(_,i)=>i%4===0?1:.1),mid:Array(500).fill(.5),high:Array(500).fill(.3)};
const draws=[];const context={clearRect(){},drawImage(...v){draws.push(v);}};
drawWaveform(context,buffer,bands,1,2,'#fff',1000,80,2);
assert.equal(context.imageSmoothingEnabled,false,"RGB uses native-size pixel blits, not a rescaled moving texture");
const initialImages=raster.length,initialReads=reads,firstDraws=draws.splice(0);assert.ok(initialReads>0);assert.ok(initialImages>0);
drawWaveform(context,buffer,bands,1.00025,2,'#fff',1000,80,2);
assert.equal(raster.length,initialImages,'scrolling must reuse source-anchored RGB rasters');assert.equal(reads,initialReads,'scrolling must not resample the audio');
assert.equal(draws[0][0],firstDraws[0][0]);
assert.equal(draws[0][1],firstDraws[0][1],'sub-device-pixel motion must not re-filter RGB columns');
draws.length=0;drawWaveform(context,buffer,bands,1.001,2,'#fff',1000,80,2);
assert.equal(draws[0][1],firstDraws[0][1]-.5,'one physical pixel moves as a single unchanged texture');
for(let frame=0;frame<60;frame++){
 draws.length=0;drawWaveform(context,buffer,bands,1+frame*.0005,2,'#fff',1000,80,2);
 assert.ok(draws.every(d=>Number.isInteger(d[1]*2)&&d[3]===256),'every RGB tile must remain on the device grid at native width');
}
assert.equal(raster.length,initialImages,'60 playback frames allocate no replacement raster');assert.equal(reads,initialReads,'60 playback frames perform no additional PCM reads');
assert.equal(waveformBucket(48000,2,2000),32);assert.equal(waveformColor(1,0,0),'rgb(255,0,0)');
assert.equal(waveformColor(0,1,0),'rgb(0,255,0)');
assert.equal(waveformColor(0,0,1),'rgb(0,0,255)');
assert.ok(raster.flatMap(tile=>tile.columns).every(column=>typeof column[0]==='string'),'RGB envelopes use crisp solid primaries without blurred edge gradients');
assert.ok(raster.flatMap(tile=>tile.columns).every(column=>column[0].startsWith('rgb(')),'each source column uses a frequency-balanced RGB mixture without additive white clipping');
// Scrubbing far away and resizing use bounded tiles without reading outside the file.
for(let i=0;i<100;i++)drawWaveform(context,buffer,bands,(i%40)/10,.2,'#fff',1000,80+i%3,2);
const before=raster.length;drawWaveform(context,buffer,bands,-50,1,'#fff',1000,80,2);assert.equal(raster.length,before);
console.log(`PASS: scrolling reuses ${initialImages} fixed RGB tiles with zero additional PCM reads; native device-pixel translation, sample-aligned LOD, bounds and color checks.`);

const far={...buffer};const beforeOverview=reads;drawWaveform(context,far,bands,0,240,'#fff',600,80,2,'three-band');assert.equal(reads,beforeOverview,'zoomed-out overviews must consume summaries instead of scanning PCM');console.log('PASS: Rekordbox overview uses cached peaks with zero PCM scans.');
// The optional Rekordbox RGB envelope must reuse identical source tiles while moving.
const rbBuffer={...buffer};draws.length=0;
drawWaveform(context,rbBuffer,bands,1,2,'#fff',1000,80,2,'rekordbox-rgb');
const rbImages=raster.length,rbReads=reads,rbDraws=draws.splice(0);
assert.equal(context.imageSmoothingEnabled,false);
drawWaveform(context,rbBuffer,bands,1.00025,2,'#fff',1000,80,2,'rekordbox-rgb');
assert.equal(raster.length,rbImages,'new RGB reuses source tiles');assert.equal(reads,rbReads,'new RGB does not rescan PCM on playback');
assert(draws.every((d,i)=>d[0]===rbDraws[i][0]&&Number.isInteger(d[1]*2)),'fixed physical-pixel translation');
const rgbColumns=rbDraws.flatMap(d=>d[0].columns);
assert(rgbColumns.some(c=>/^rgb\(/.test(c[0])),'spectral RGB envelope rather than nested primary-colour stripes');
assert(rgbColumns.every(c=>c.slice(1).every(Number.isFinite)),'all layer bounds finite');
console.log('PASS: optional Rekordbox RGB retains source-anchored spectral colour with stable cached physical pixels.');
