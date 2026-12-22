export type RayPoint=[number,number,number];
/** Clip the forward ray segment, never reverse it when a fixture sits beyond a room plane. */
export function clipProjectorRay(origin:RayPoint,target:RayPoint,bounds:{width:number;height:number}):RayPoint{
 if(![...origin,...target,bounds.width,bounds.height].every(Number.isFinite))return [...origin];
 const [x,y,z]=origin,[tx,ty,tz]=target;let fraction=1;
 if(tx>bounds.width&&tx!==x)fraction=Math.min(fraction,(bounds.width-x)/(tx-x));
 if(tx< -bounds.width&&tx!==x)fraction=Math.min(fraction,(-bounds.width-x)/(tx-x));
 if(ty>bounds.height&&ty!==y)fraction=Math.min(fraction,(bounds.height-y)/(ty-y));
 if(ty<.4&&ty!==y)fraction=Math.min(fraction,(.4-y)/(ty-y));
 fraction=Math.max(0,Math.min(1,fraction));
 return [x+(tx-x)*fraction,y+(ty-y)*fraction,z+(tz-z)*fraction];
}
