import type {CameraPreset} from './stage-camera';
// World coordinates match the Godot stage. The audience cameras fit the
// entire 34 x 12.88 wall, including on tall laptop and portrait displays.
type Point=[number,number,number];
const positions:Record<CameraPreset,Point>={
 arena:[0,4.6,20],booth:[0,2.6,-.7],floor:[0,1.38,17],overhead:[0,19.5,15],
 'balcony-left':[-11,8,19],'balcony-right':[11,8,19],'rear-balcony':[0,9,26],'stage-wing':[14,4,7],
};
export function concertCamera(view:CameraPreset,aspect:number){
 const [x,y,z]=positions[view];
 const target:Point=view==='booth'?[0,2,12]:view==='overhead'?[0,5,-3]:[0,5.9,-4];
 if(view==='booth'||view==='stage-wing')return {position:positions[view],target,fov:view==='booth'?70:66};
 const a=Math.max(.15,aspect);
 // Move back instead of using a fisheye projection on narrow canvases.
 const fov=view==='floor'?47:view==='overhead'?54:45;
 const tangent=Math.tan(fov*Math.PI/360);
 const dz=Math.max(z,Math.max(7.96,(x?21:18.2)/a)/tangent-4.4);
 const position:Point=[x,y,dz];
 return {position,target,fov};
}
