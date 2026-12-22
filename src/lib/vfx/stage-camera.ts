export const STAGE_CAMERAS = [
 {value:'arena',label:'Arena / audience'}, {value:'booth',label:'DJ booth'},
 {value:'floor',label:'Floor center'}, {value:'overhead',label:'Overhead'},
 {value:'balcony-left',label:'Left balcony'}, {value:'balcony-right',label:'Right balcony'},
 {value:'rear-balcony',label:'Rear balcony'}, {value:'stage-wing',label:'Stage wing'},
] as const;
export type CameraPreset=(typeof STAGE_CAMERAS)[number]['value'];
type Point=[number,number,number];
export function stageCameraPose(preset:CameraPreset,{festival=false,shrine=false,club=false,circular=false}:{festival?:boolean;shrine?:boolean;club?:boolean;circular?:boolean}){
 let position:Point=festival?[0,10.5,42]:club?[0,4.8,20]:shrine?[0,6.3,27]:circular?[0,3.4,24]:[0,3.25,9.2];
 let target:Point=[0,festival?10.5:shrine?5.4:club?4.2:2.05,circular||festival?-10:-3.05];
 let fov=festival?40:50;
 const views:Partial<Record<CameraPreset,Point>>=festival?{floor:[0,2,35],'balcony-left':[-27,12,35],'balcony-right':[27,12,35],'rear-balcony':[0,16,60],'stage-wing':[24,6,-1]}:shrine?{floor:[0,1.75,16],'balcony-left':[-11.3,6.9,13],'balcony-right':[11.3,6.9,13],'rear-balcony':[0,7.1,28],'stage-wing':[9,2.7,-10]}:{floor:[0,1.7,9],'balcony-left':[-8,5,8],'balcony-right':[8,5,8],'rear-balcony':[0,6,14],'stage-wing':[6,2,-3]};
 if(views[preset])position=views[preset]!;
 if(preset==='booth'){
  position=festival?[0,3.3,-8.5]:shrine?[0,3.2,-10]:circular||club?[0,2.8,-6.8]:[0,2.2,7.2];
  // A booth camera faces people at eye height, not the festival screen's elevated aim.
  target=festival||shrine||circular||club?[0,1.5,14]:[0,2,-3.05];fov=70;
 }else if(preset==='overhead'){
  position=festival?[0,35,30]:circular||shrine||club?[0,19,19]:[0,10.5,1.2];target=[0,.2,festival||circular||shrine||club?-6:-3.05];
 }else if(preset==='stage-wing'){
  target=[0,festival?5:shrine?3.2:club?3:2.05,festival?-8:shrine?-10:-5];fov=65;
 }
 return {position,target,fov};
}
