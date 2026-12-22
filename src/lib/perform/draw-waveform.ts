export type WaveformStyle = "rgb" | "three-band" | "blue" | "rekordbox-rgb";
export type FrequencyPeaks = {
  full: number[];
  low: number[];
  mid: number[];
  high: number[];
};
const TILE_WIDTH = 512;
const MAX_TILES = 32;
type TileCache = { bands: FrequencyPeaks | null; tiles: Map<string, HTMLCanvasElement> };
const cache = new WeakMap<AudioBuffer, TileCache>();
/** A source-aligned power-of-two bucket never changes as the viewport scrolls. */
export function waveformBucket(sampleRate: number, span: number, pixels: number) {
  return 2 ** Math.max(0, Math.floor(Math.log2(Math.max(1, sampleRate * span / pixels))));
}
export function waveformColor(low: number, mid: number, high: number) {
  const total = Math.max(0.01, low, mid, high);
  return `rgb(${Math.min(255, Math.round(255 * (low / total) ** 2))},${Math.min(255, Math.round(255 * (mid / total) ** 2))},${Math.min(255, Math.round(255 * (high / total) ** 2))})`;
}
/** Cache audio-anchored raster tiles. Playback only translates existing pixels. */
export function drawWaveform(
  c: CanvasRenderingContext2D,
  buffer: AudioBuffer,
  bands: FrequencyPeaks | null,
  start: number,
  span: number,
  color: string,
  width: number,
  height: number,
  pixelRatio = 1,
  style: WaveformStyle = "rgb",
  overviewPeaks: number[] | null = null,
  overview = false,
) {
  c.clearRect(0, 0, width, height);
  if (width <= 0 || height <= 0 || span <= 0) return;
  let entry = cache.get(buffer);
  if (!entry || entry.bands !== bands) {
    entry = { bands, tiles: new Map() };
    cache.set(buffer, entry);
  }
  const samples = buffer.getChannelData(0);
  // RGB is rasterized at exactly one source texel per physical display pixel.
  // Subpixel texture scaling was changing every fine column on every frame.
  const pixelLocked = true;
  const bucket = pixelLocked
    ? Math.max(.000001, buffer.sampleRate * span / (width * pixelRatio))
    : waveformBucket(buffer.sampleRate, span, width * pixelRatio);
  const tileSeconds = TILE_WIDTH * bucket / buffer.sampleRate;
  const rasterHeight = Math.max(4,Math.round(height * pixelRatio / 4)*4);
  const firstTile = Math.max(0, Math.floor(start / tileSeconds));
  const lastTile = Math.min(Math.ceil(samples.length / (bucket * TILE_WIDTH)) - 1, Math.floor((start + span) / tileSeconds));
  // Native-size RGB blits move whole device pixels. The waveform texture itself
  // stays identical while playing; smoothing remains available for other scales.
  c.imageSmoothingEnabled = !pixelLocked;
  c.imageSmoothingQuality = 'high';
  for (let tile = firstTile; tile <= lastTile; tile++) {
    const key = `${overview}:${style}:${bucket}:${rasterHeight}:${color}:${tile}`;
    let image = entry.tiles.get(key);
    if (!image) {
      image = document.createElement('canvas');
      image.width = TILE_WIDTH;
      image.height = rasterHeight;
      const context = image.getContext('2d');
      if (!context) continue;
      // Use native audio for the scrolling lanes. The small whole-track
      // envelope cannot resolve transients at performance zoom levels.
      const detail = !overview && bucket <= 2048;
      const local = !bands && detail && style!=="blue";
      const spectrum = local ? new Float32Array(TILE_WIDTH*3) : null;
      const a=1-Math.exp(-2*Math.PI*220/buffer.sampleRate);
      const b=1-Math.exp(-2*Math.PI*4200/buffer.sampleRate);
      let bass=0, body=0;
      // Warm both filters before a tile so the edge doesn't flash.
      const origin=Math.max(0,Math.floor((tile*TILE_WIDTH-2)*bucket));
      if(local) for(let i=Math.max(0,origin-512);i<origin;i++){
        bass+=a*(samples[i]-bass);body+=b*(samples[i]-body);
      }
      const amplitudes=new Float32Array(TILE_WIDTH+4);
      for (let x = -2; x < TILE_WIDTH + 2; x++) {
        const offset = (tile * TILE_WIDTH + x) * bucket;
        if (offset < 0 || offset >= samples.length) continue;
        let peak = 0, square = 0, countSamples = 0;
        const summary = bands?.full || overviewPeaks;
        if (!detail && summary?.length) {
          // Overview/zoomed-out frames consume cached peaks, never millions of PCM reads on the UI thread.
          const first=Math.min(summary.length-1,Math.floor(offset/samples.length*summary.length));
          const last=Math.min(summary.length-1,Math.ceil((offset+bucket)/samples.length*summary.length)-1);
          for(let bin=first;bin<=last;bin++){const v=summary[bin]||0;peak=Math.max(peak,v);square+=v*v;countSamples++;}
        } else {
          let l=0,m=0,h=0;
          const begin=Math.floor(offset),end=Math.min(samples.length,Math.max(begin+1,Math.floor(offset+bucket)));
          for(let sample=begin;sample<end;sample++){
            const v=samples[sample];
            peak=Math.max(peak,Math.abs(v));square+=v*v;countSamples++;
            if(local){
              bass+=a*(v-bass); body+=b*(v-body);
              l+=Math.abs(bass);m+=Math.abs(body-bass);h+=Math.abs(v-body);
            }
          }
          if(spectrum && x>=0 && x<TILE_WIDTH){
            spectrum[x*3]=l;spectrum[x*3+1]=m*1.5;spectrum[x*3+2]=h*2;
          }
        }
        // Preserve transient edges without the old 4 ms peak dilation or glow.
        const amplitude=peak*.62+Math.sqrt(square/Math.max(1,countSamples))*.52;
        amplitudes[x+2]=amplitude;
      }
      for(let x=0;x<TILE_WIDTH;x++){
        const offset=(tile*TILE_WIDTH+x)*bucket;
        if(offset>=samples.length)break;
        // A centered, source-anchored low-pass removes one-column RGB flicker.
        // The overlap is calculated beyond tile edges so there are no seams or temporal trails.
        const amplitude=overview
          ? (amplitudes[x]+4*amplitudes[x+1]+6*amplitudes[x+2]+4*amplitudes[x+3]+amplitudes[x+4])/16
          : amplitudes[x+2];
        const h=Math.max(1,Math.min(.98,amplitude**.83)*rasterHeight*.97);
        context.fillStyle = color;
        if(spectrum)context.fillStyle=waveformColor(spectrum[3*x],spectrum[3*x+1],spectrum[3*x+2]);
        if ((style==='rgb'||style==='rekordbox-rgb') && bands) {
          const bin = Math.min(bands.full.length - 1, Math.floor((offset + bucket / 2) / samples.length * bands.full.length));
          // Smooth spectral energy over a fixed 100 ms of source audio, never
          // relative to the moving viewport. Fast single-bin color noise is
          // removed while kicks, builds and section colors remain anchored.
          const radius=Math.max(1,Math.round(.05*bands.full.length/buffer.duration));
          const from=Math.max(0,bin-radius),to=Math.min(bands.full.length-1,bin+radius);
          const energy=[0,0,0];
          for(let b=from;b<=to;b++){energy[0]+=bands.low[b]||0;energy[1]+=bands.mid[b]||0;energy[2]+=bands.high[b]||0;}
          const count=to-from+1;for(let b=0;b<3;b++)energy[b]/=count;
          // A single opaque RGB mixture per source column preserves spectral hue.
          // Stacking three additive envelopes made their entire shared core white.
          // RGB describes spectral colour across a single envelope, rather than
          // painting three red/green/blue nested stripes through every transient.
          const total=Math.max(.01,energy[0]+energy[1]+energy[2]);
          context.fillStyle=style==='rekordbox-rgb'
            ? `rgb(${Math.round(255*Math.sqrt(energy[0]/total))},${Math.round(255*Math.sqrt(energy[1]/total))},${Math.round(255*Math.sqrt(energy[2]/total))})`
            : waveformColor(energy[0],energy[1],energy[2]);
          context.fillRect(x,(rasterHeight-h)/2,1,Math.max(1,h));

        } else if (style === 'three-band') {
          // Peak-hold each band over the pixel footprint. A single midpoint
          // loses hats and kicks on the full-track view and at wide zoom.
          let low=0,mid=0,high=0;
          if(bands){
            const scale=bands.full.length/samples.length;
            const end=Math.min(bands.full.length,Math.ceil((offset+bucket)*scale));
            for(let bin=Math.floor(offset*scale);bin<end;bin++){
              low=Math.max(low,bands.low[bin]);mid=Math.max(mid,bands.mid[bin]);high=Math.max(high,bands.high[bin]);
            }
          }else if(spectrum){
            low=spectrum[3*x];mid=spectrum[3*x+1];high=spectrum[3*x+2];
          }
          const total=Math.max(.0001,low+mid+high);
          const baseline=overview?rasterHeight-1:rasterHeight*.68;
          const size=h*(overview?.94:.68);
          const column=(level:number,paint:string)=>{
            if(level<=0)return;
            context.fillStyle=paint;
            context.fillRect(x,baseline-level,1,level+.5);
          };
          column(size,'#2065ef');
          column(size*Math.min(1,1.18*(mid+high)/total),'#ffab19');
          column(size*Math.min(1,1.52*high/total),'#fffcef');
          if(!overview){
            context.fillStyle='#2450c6';
            context.fillRect(x,baseline,1,h*(.11+.18*low/total));
            context.fillStyle='#a2d6ff';
            context.fillRect(x,baseline,1,1);
          }
        } else {
          if(style==='blue')context.fillStyle='#479ae7';
          context.fillRect(x, Math.floor((rasterHeight - h) / 2), 1, Math.ceil(h));
        }
      }
      entry.tiles.set(key, image);
      if (entry.tiles.size > MAX_TILES) entry.tiles.delete(entry.tiles.keys().next().value!);
    } else {
      // LRU eviction keeps nearby frames/zoom levels warm with a bounded allocation.
      entry.tiles.delete(key);
      entry.tiles.set(key, image);
    }
    const left = pixelLocked
      ? (tile * TILE_WIDTH - Math.round(start * buffer.sampleRate / bucket)) / pixelRatio
      : (tile * tileSeconds - start) / span * width;
    const tileWidth = pixelLocked ? TILE_WIDTH / pixelRatio : tileSeconds / span * width;
    c.drawImage(image, left, 0, tileWidth, height);
  }
}

/** The ruler and waveform translate by the same physical pixel on every frame. */
export function waveformAlignedStart(start:number,span:number,width:number,ratio:number){
  const pixels=width*ratio;return pixels>0&&span>0?Math.round(start/span*pixels)/pixels*span:start;
}
