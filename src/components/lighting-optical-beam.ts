import * as THREE from 'three';
/** Eight optical rays merged into one draw call per fixture. */
export function lightBeamGeometry(radius:number,length:number){
 const parts=Array.from({length:8},(_,i)=>{const g=new THREE.CylinderGeometry(.14,radius,length,12,1,true).toNonIndexed();g.setAttribute('aRay',new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(i),1));return g;});
 const out=new THREE.BufferGeometry();
 for(const name of ['position','normal','uv','aRay']){const arrays=parts.map(g=>g.getAttribute(name));const data=new Float32Array(arrays.reduce((n,a)=>n+a.array.length,0));let at=0;for(const a of arrays){data.set(a.array,at);at+=a.array.length;}out.setAttribute(name,new THREE.BufferAttribute(data,arrays[0].itemSize));}
 for(const g of parts)g.dispose();return out;
}
export const OPTICAL_VERTEX=`
attribute float aRay;
uniform float optic,clock,zoom,beamRadius,beamLength;
varying vec2 vUv;varying vec3 vNormal,vView;varying float vEnabled,vCount;
void main(){
 vUv=uv;float count=1.;float radius=1.;vec2 offset=vec2(0.);float spin=clock*.18;
 if(optic<.5)radius=.045;
 else if(optic<1.5)radius=1.;
 else if(optic<6.5){count=7.;float lane=aRay/6.*2.-1.;radius=.075;
  if(optic<2.5)offset=vec2(lane*2.1,0.);
  else if(optic<3.5)offset=vec2(0.,lane*2.1);
  else if(optic<4.5)offset=vec2(sign(lane)*(.55+abs(lane)*1.4),lane*.35);
  else if(optic<5.5)offset=vec2(lane*1.8,lane*(mod(aRay,2.)*2.-1.)*.7);
  else {count=3.;float a=aRay*2.0944+spin;offset=vec2(cos(a),sin(a))*1.25;radius=.12;}
 }
 else {count=8.;radius=.095;float a=aRay*.785398+spin;float reach=1.45;
  if(optic<7.5)reach=1.65;
  else if(optic<8.5)reach=1.3+.5*cos(a*4.+spin);
  else if(optic<9.5)reach=.4+(.5+.5*sin(clock*.35))*1.6;
  else if(optic<10.5)reach=1.9;
  else if(optic<11.5){reach=mod(aRay,2.)>.5?1.8:.75;radius=.06;}
  else if(optic<12.5){reach=.6+mod(aRay*3.,7.)*.22;a=aRay*2.39996;radius=.07;}
  else if(optic<13.5){offset=vec2((aRay/7.*2.-1.)*1.8,0.);radius=.06;reach=0.;}
  else {reach=.5+aRay*.2;a+=clock*.3;}
  offset+=vec2(cos(a),sin(a))*reach;
 }
 vCount=count;vEnabled=1.-step(count-.5,aRay);
 vec3 p=position;float distanceAlong=1.-uv.y;
 float farRadius=optic<.5?beamLength*.016:optic<1.5?beamLength*.13:beamLength*.008*(radius/.095);
 p.xz=normalize(position.xz)*mix(farRadius*zoom,.1,uv.y)+offset*beamLength*.085*distanceAlong*zoom;
 if(optic>12.5&&optic<13.5)p.z*=.18;
 p=mix(vec3(0.,beamLength*.5,0.),p,vEnabled);
 vec4 viewPosition=modelViewMatrix*vec4(p,1.);vNormal=normalMatrix*normal;vView=-viewPosition.xyz;gl_Position=projectionMatrix*viewPosition;
}`;
export const OPTICAL_FRAGMENT=`
uniform vec3 tint;uniform float power,focus;varying vec2 vUv;varying vec3 vNormal,vView;varying float vEnabled,vCount;
void main(){if(vEnabled<.5||power<.001)discard;
 float edge=pow(abs(dot(normalize(vNormal),normalize(vView))),.6+focus*2.);
 float travel=(1.-smoothstep(.92,1.,1.-vUv.y))*(.35+.65*pow(vUv.y,.45));
 float distanceFade=exp(-length(vView)*.012);
 gl_FragColor=vec4(tint,power*edge*travel*distanceFade/pow(vCount,.4));
#include <colorspace_fragment>
}`;
/** Soft optical core with haze-dependent scattering. It never changes scanner targets. */
export const LASER_VERTEX=`
uniform float fixedWeight;
varying vec2 vUv;varying vec3 vTint,vNormal,vView,vWorld;
void main(){vUv=uv;vTint=vec3(1.);
#ifdef USE_INSTANCING_COLOR
vTint=instanceColor;
#endif
vec4 p=vec4(position,1.);vec3 n=normal;
#ifdef USE_INSTANCING
// Scale the two ends independently so projected core width stays constant
// as the scanner turns toward the camera. The CPU uses a 16-unit reference.
vec4 axis=modelViewMatrix*instanceMatrix*vec4(0.,p.y,0.,1.);
p.xz*=mix(mix(.8,1.22,uv.y),max(.01,-axis.z/16.),fixedWeight);
#endif
#ifdef USE_INSTANCING
mat3 im=mat3(instanceMatrix);n/=vec3(dot(im[0],im[0]),dot(im[1],im[1]),dot(im[2],im[2]))+vec3(.000001);n=im*n;p=instanceMatrix*p;
#endif
vWorld=(modelMatrix*p).xyz;vec4 view=modelViewMatrix*p;vView=-view.xyz;vNormal=normalMatrix*n;gl_Position=projectionMatrix*view;
}`;
export const LASER_FRAGMENT=`
uniform float haze,clock,halo;varying vec2 vUv;varying vec3 vTint,vNormal,vView,vWorld;
void main(){float edge=pow(abs(dot(normalize(vNormal),normalize(vView))),halo>.5?1.4:.7);
 float air=.92+.08*sin(vWorld.x*.53+clock*.1)*sin(vWorld.z*.31-clock*.08);
 float ends=smoothstep(0.,.012,vUv.y)*(1.-smoothstep(.94,1.,vUv.y));
 float falloff=exp(-length(vView)*.009)*(1.-vUv.y*.22);
 float scatter=halo>.5?(.035+.14*haze):(.66+.92*haze);
 float peak=max(vTint.r,max(vTint.g,vTint.b));
 vec3 color=halo>.5?vTint*.85:mix(vTint,vec3(peak),.09)*1.15;
 gl_FragColor=vec4(color,edge*air*ends*falloff*scatter);
#include <colorspace_fragment>
}`;
