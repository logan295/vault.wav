/** RMS overview retains changes in sustained energy instead of flattening each
 * one-second column to its single loudest transient. */
export function previewPeaks(samples: ArrayLike<number>, columns=180): number[] {
  if (!samples.length) return [];
  const count=Math.min(columns,samples.length);
  return Array.from({length:count},(_,column)=>{
    const start=Math.floor(column*samples.length/count),end=Math.floor((column+1)*samples.length/count);
    let energy=0;
    for(let i=start;i<end;i++)energy+=(samples[i]||0)**2;
    return Number(Math.min(1,Math.sqrt(energy/Math.max(1,end-start))).toFixed(4));
  });
}
