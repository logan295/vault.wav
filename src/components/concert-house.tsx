import {useLayoutEffect,useMemo,useRef} from "react";
import {useFrame} from "@react-three/fiber";
import * as T from "three";
import type {ArenaFrame} from "./circular-arena";

// Cross-section of the ceiling for each venue in STAGE_CHOICES order.
// The bones, service rails and lamp positions all follow the same contour.
export function roofHeight(venue:number,x:number,depth:number){
 const a=Math.abs(x),u=a/18;
 switch(venue){
  case 0:return 14.1+1.5*Math.cos(7*u-depth*.45);
  case 1:return 16.6-4.4*u;
  case 2:return 13.3+.92*Math.floor((1-u)*3);
  case 3:return 13.45+2.6*Math.pow(Math.abs(Math.sin(10*u)),5);
  case 4:return 17.8-5.8*Math.pow(u,.68);
  case 5:return 12.6+4.3*Math.sqrt(Math.max(0,1-u*u));
  case 6:return 13.4+3.7*Math.abs(Math.sin(4.71*u));
  case 7:return 14.3+1.7*Math.cos(5*u+depth*.95);
  case 8:return 12.8+4.3*(1-Math.abs(Math.sin(6.28*u)));
  case 9:return 13.2+.26*Math.cos(12*u);
  case 10:return 12.65+3.6*(1-Math.abs(4*u%2-1));
  case 11:return 12.3+Math.floor(2*(1-u))*.47;
  default:return 14.6+1.82*Math.cos(5*u);
 }
}

const houseVertex=`
varying vec3 color,normalV;varying vec2 uv0;
void main(){
 color=instanceColor;uv0=uv;
 normalV=normalize(normalMatrix*mat3(instanceMatrix)*normal);
 gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
}`;
const houseFragment=`
varying vec3 color,normalV;varying vec2 uv0;
void main(){
 vec3 n=normalize(normalV);
 float rim=pow(1.-abs(n.z),3.);
 float shade=.45+.36*n.z+.23*n.y+.12*n.x;
 vec2 edge=min(uv0,1.-uv0);
 float trim=1.-smoothstep(.004,.024,min(edge.x,edge.y));
 gl_FragColor=vec4(color*(shade+trim*.28)+vec3(.011,.016,.025)*(rim+.18*trim),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;

type Part={matrix:T.Matrix4;lane:number};
function houseParts(venue:number){
 const parts:Part[]=[],pose=new T.Object3D();
 function box(x:number,y:number,z:number,w:number,h:number,d:number,angle=0,lane=-1,tilt=0){
  pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(tilt,0,angle);pose.updateMatrix();
  parts.push({matrix:pose.matrix.clone(),lane});
 }
 function strut(x:number,y:number,x1:number,y1:number,z:number,w:number,lane=-1){
  box((x+x1)*.5,(y+y1)*.5,z,Math.hypot(x1-x,y1-y)+.02,w,w,Math.atan2(y1-y,x1-x),lane);
 }
 for(let k=0;k<5;k++){
  const z=-5.4+k*3.4;
  for(let i=0;i<36;i++){
   const x=i-18,y=roofHeight(venue,x,k),next=roofHeight(venue,x+1,k);
   strut(x,y,x+1,next,z,.13);
   strut(x,y+.66,x+1,next+.66,z,.12);
   strut(x,y+(i%2?.66:0),x+1,next+(i%2?0:.66),z,.079);
   strut(x,y-.095,x+1,next-.095,z,.056,(Math.abs(i-17)+k*3)%12);
   if(i%2===0){
    box(x,y+.29,z,.092,.75,.24);
    box(x,y-.22,z,.37,.42,.42);
    box(x,y-.28,z+.215,.27,.15,.077,(x/18)*.25,(Math.abs(x)+k*2)%12);
   }
   if(i%4===0&&k<4)box(x,y+.34,z+1.7,.17,.14,3.56);
  }
 }
 for(const sign of [-1,1]){
  for(let k=0;k<8;k++){
   const z=-5+k*3.2,x=sign*17.72;
   box(x,7,z,.62,14.5,.68);
   box(x-sign*.34,7,z,.055,13.8,.085,0,k%12);
   for(let n=0;n<7;n++)box(x,1+n*2,z+1.6,.18,.14,3.75,0,-1,n%2?.55:-.55);
   for(const y of [3.8,8.25]){
    box(x-sign*.73,y,z,1.84,.36,3.2);
    box(x-sign*1.65,y,z,.09,.061,3.2,0,(k+5)%12);
    for(let n=-2;n<=2;n++)box(x-sign*1.58,y+.58,z+n*.64,.05,.91,.06);
    box(x-sign*1.58,y+.99,z,.06,.05,3.25);
   }
  }
  // Flown line arrays with a curved toe, driver grilles and lower subs.
  for(let i=0;i<11;i++){
   const x=sign*15.42,y=11.72-i*.54,z=-2.78+Math.pow(i/10,3)*1.17;
   const tilt=.06+Math.pow(i/10,2)*.5;
   box(x,y,z,1.27,.526,1.05,0,-2,tilt);
   for(let n=-1;n<=1;n++)box(x,y+n*.107-.54*Math.sin(tilt),z+.54,1.14,.045,.025,0,-1,tilt);
   box(x+sign*.605,y,z+.51,.03,.38,.05,0,i%12,tilt);
  }
  for(let i=0;i<6;i++){
   const x=sign*(5+i*1.92);
   box(x,.48,-1.4,1.87,.96,1.45,0,-2);
   for(let j=0;j<6;j++)box(x,.16+j*.126,-.65,1.71,.043,.09);
   box(x,.92,-.62,1.72,.032,.086,0,i%12);
  }
 }
 // Three stepped deck fascias and a ribbed booth.
 for(let n=0;n<3;n++){
  box(0,.13+n*.23,-.65-n*.59,8.6-n*.44,.23,1.85,0,-2);
  box(0,.22+n*.23,.29-n*.59,8.55-n*.44,.031,.061,0,n*4);
 }
 box(0,1.13,-1.82,5.32,1.09,1.52,0,-2);
 for(let j=-17;j<=17;j++)box(j*.147,1.15,-1,.066,.84,.075,0,Math.abs(j)%12);
 box(0,1.73,-1.8,5.65,.1,1.64);
 return parts;
}

const airVertex=`
varying vec2 p;
void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
const airFragment=`
uniform vec3 a,b;uniform float clock,power,venue;varying vec2 p;
float hash(vec2 v){return fract(sin(dot(v,vec2(41.36,71.27)))*13433.71);}
float noise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);
}
void main(){
 vec2 q=p*vec2(8.,5.)+vec2(clock*.051,venue*6.);
 float cloud=noise(q)+.51*noise(q*2.45+clock*.075)+.19*noise(q*6.7);
 vec3 rgb=mix(a,b,smoothstep(.3,1.38,cloud));
 float corona=exp(-abs(p.y-.52)*6.)*(.05+.29*cloud*cloud);
 float g=1.-smoothstep(.004,.04,abs(fract(q.x*3.)-.5));
 vec2 cell=p*vec2(380.,170.);
 float star=smoothstep(.987,1.,hash(floor(cell)))*(1.-smoothstep(.08,.27,length(fract(cell)-.5)));
 // Layered ridgelines with distant practical lights below the haze.
 float ridge=.42+.15*noise(vec2(p.x*16.,venue))+.028*noise(vec2(p.x*77.,venue));
 float nearRidge=.37+.12*noise(vec2(p.x*22.,venue+10.));
 vec3 sky=rgb*(corona+.028*g)+star*vec3(.8,.88,1.)*.52;
 sky=mix(rgb*.049,sky,smoothstep(ridge-.002,ridge+.002,p.y));
 sky=mix(rgb*.014+star*vec3(1.,.53,.22)*.48,sky,smoothstep(nearRidge-.002,nearRidge+.002,p.y));
 gl_FragColor=vec4(power*sky,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function ConcertHouse({venue,frame,power,colors,backgroundOnly=false}:{backgroundOnly?:boolean;venue:number;frame:ArenaFrame;power:number;colors:string[]}){
 const parts=useMemo(()=>backgroundOnly?[]:houseParts(venue),[venue,backgroundOnly]);
 const steel=useRef<T.InstancedMesh>(null),air=useRef<T.ShaderMaterial>(null);
 const lanes=useMemo(()=>Array.from({length:14},()=>new T.Color()),[]);
 const uniforms=useMemo(()=>({a:{value:new T.Color()},b:{value:new T.Color()},clock:{value:0},power:{value:0},venue:{value:venue}}),[venue]);
 useLayoutEffect(()=>{
  const m=steel.current;if(!m)return;
  parts.forEach(({matrix},i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,lanes[0]);});
  m.instanceMatrix.needsUpdate=true;
 },[parts,lanes]);
 useFrame(()=>{
  const m=steel.current;if(!air.current)return;
  const f=frame.current,inks=f.autoLightColors??colors,u=air.current.uniforms;
  const light=power*(f.lightGain??1),drive=f.concert?.opening??0;
  u.a.value.set(inks[0]);u.b.value.set(inks[1]??inks[0]);u.clock.value=f.time;u.power.value=light*.43;
  if(!m)return;
  for(let i=0;i<12;i++){
   const w=.5+.5*Math.sin(f.beat*.785+venue*.68-i*.524);
   lanes[i].copy(u.a.value).lerp(u.b.value,w).multiplyScalar(light*(.09+.57*w*w*w+.32*f.hit+.49*drive));
  }
  lanes[12].setRGB(.019,.026,.04).lerp(u.a.value,.092*light);
  lanes[13].setRGB(.005,.007,.011).lerp(u.b.value,.022*light);
  for(let j=0;j<parts.length;j++){
   const lane=parts[j].lane;
   m.setColorAt(j,lanes[lane<0?11-lane:lane]);
  }
  if(m.instanceColor)m.instanceColor.needsUpdate=true;
 });
 return <>
  <mesh position={[0,8,-15]}><planeGeometry args={[78,44]}/><shaderMaterial ref={air} vertexShader={airVertex} fragmentShader={airFragment} uniforms={uniforms}/></mesh>
  {!backgroundOnly && <instancedMesh key={venue} ref={steel} args={[undefined,undefined,parts.length]} frustumCulled={false}>
   <boxGeometry/><shaderMaterial vertexShader={houseVertex} fragmentShader={houseFragment}/>
  </instancedMesh>}
 </>;
}
