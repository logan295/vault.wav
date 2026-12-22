/** A heavy-drop iteration is selected by source-time drop ordinal, never frame count.
 * The extra step on each four-drop cycle makes every brand clip see every look.
 * The caller owns the musical hold/release window and respects freeze/blackout.
 */
export function ketamindIterationAt(dropOrdinal:number):{mode:0|1|2|3;strength:number}{
 if(!Number.isFinite(dropOrdinal)||dropOrdinal<0)return {mode:0,strength:0};
 const ordinal=Math.min(Number.MAX_SAFE_INTEGER,Math.floor(dropOrdinal));
 // Modulo before addition avoids precision loss for long or malformed clocks.
 const mode=((ordinal%4)+(Math.floor(ordinal/4)%4))%4 as 0|1|2|3;
 return {mode,strength:1};
}
