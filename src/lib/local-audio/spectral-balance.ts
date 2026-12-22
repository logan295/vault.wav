/** One shared ceiling retains relative spectral energy; independent normalization turns broadband audio white. */
export function balanceSpectralPeaks(bands:readonly number[][]):number[][]{
 const gains=[1,1.8,3.2];
 const weighted=bands.map((values,band)=>values.map(value=>Math.max(0,value)*gains[band]));
 const ceilingSamples=Array.from({length:weighted[0]?.length??0},(_,i)=>Math.max(...weighted.map(values=>values[i]||0))).sort((a,b)=>a-b);
 const ceiling=Math.max(.0001,ceilingSamples[Math.floor(ceilingSamples.length*.985)]||1);
 return weighted.map(values=>values.map(value=>Number(Math.min(1,value/ceiling).toFixed(4))));
}
