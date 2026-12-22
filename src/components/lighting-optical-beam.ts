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
varying vec2 vUv;varying vec3 vView,wPos;varying float vEnabled,vCount,vAcross;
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
 vec2 unit=normalize(position.xz);
 vec2 axisOffset=offset*beamLength*.085*zoom;
 vec2 slit=vec2(1.,optic>12.5&&optic<13.5?.18:1.);
 p.xz=(unit*mix(farRadius*zoom,.1,uv.y)+axisOffset*distanceAlong)*slit;
 p=mix(vec3(0.,beamLength*.5,0.),p,vEnabled);

 // Project perpendicular to each prism's own optical axis. A single normal
 // from the undeformed cone would darken tilted or split shafts unevenly.
 vec3 lens=(modelViewMatrix*vec4(0.,beamLength*.5,0.,1.)).xyz;
 vec3 axis=mat3(modelViewMatrix)*vec3(axisOffset.x,-beamLength,axisOffset.y*slit.y);
 vec3 lateral=cross(lens,axis);
 vec2 width=vec2(dot(lateral,modelViewMatrix[0].xyz),dot(lateral,modelViewMatrix[2].xyz))*slit;
 vAcross=dot(unit,width)*inversesqrt(max(1.e-10,dot(width,width)));
 wPos=(modelMatrix*vec4(p,1.)).xyz;
 vec4 viewPosition=modelViewMatrix*vec4(p,1.);
 vView=-viewPosition.xyz;
 gl_Position=projectionMatrix*viewPosition;
}`;
export const OPTICAL_FRAGMENT=`
uniform vec3 tint;uniform float power,focus,clock;
varying vec2 vUv;varying vec3 vView,wPos;varying float vEnabled,vCount,vAcross;
void main(){
 if(vEnabled<.5||power<.001)discard;
 float s=1.-vUv.y;
 float chord=max(0.,1.-vAcross*vAcross);
 float lensFocus=clamp(focus,0.,1.);
 float core=exp2(-vAcross*vAcross*(3.+8.*lensFocus));
 float frost=sqrt(chord)*mix(1.,chord,lensFocus);
 float scatter=.82+.12*sin(wPos.x*.53+wPos.z*.3+clock*.092)*cos(wPos.y+clock*.07)
                   +.06*sin(wPos.z*2.+wPos.x+sin(wPos.y*.7-clock*.17));
 float travel=(1.-smoothstep(.63,1.,s))*(.21+1.04/(1.+4.6*s));
 float range=length(vView);
 float distanceFade=exp(-range*.013)*smoothstep(.15,1.4,range);
 float nearGlass=exp(-31.*s);
 vec3 light=mix(tint,vec3(1.),.013+.39*nearGlass+.053*core);
 float energy=(.39*frost+1.23*core+nearGlass)*power*travel*scatter*distanceFade;
 // The transparent shaft contributes once at each surface. Roll off both
 // passes at the common lens, where all the split beams meet.
 float density=energy*inversesqrt(vCount);
 gl_FragColor=vec4(light,density/(1.+density*(1.3+nearGlass*.39*vCount)));
 #include <colorspace_fragment>
}`;
/** Signed distance across the projected tube, independent of scan direction. */
export const LASER_VERTEX=`
uniform float fixedWeight;
varying vec2 vUv;varying vec3 vTint,vView,vWorld;varying float vAcross;
void main(){
 vUv=uv;vTint=vec3(1.);
 #ifdef USE_INSTANCING_COLOR
 vTint=instanceColor;
 #endif
 vec4 p=vec4(position,1.);
 mat4 beam=modelViewMatrix;
 #ifdef USE_INSTANCING
 beam*=instanceMatrix;
 vec4 axis=beam*vec4(0.,p.y,0.,1.);
 p.xz*=mix(mix(.8,1.22,uv.y),max(.01,-axis.z/16.),fixedWeight);
 p=instanceMatrix*p;
 #endif
 // A viewer looking down the shaft should see the same hot core as a
 // side view. Measure against the plane through the camera and the ray.
 vec3 side=cross(beam[1].xyz,beam[3].xyz);
 vec2 width=vec2(dot(side,beam[0].xyz),dot(side,beam[2].xyz));
 vAcross=dot(position.xz,width)*inversesqrt(max(1.e-14,dot(width,width)));
 vWorld=(modelMatrix*p).xyz;
 vec4 view=modelViewMatrix*p;
 vView=-view.xyz;gl_Position=projectionMatrix*view;
}`;
export const LASER_FRAGMENT=`
uniform float haze,clock,halo;
varying vec2 vUv;varying vec3 vTint,vView,vWorld;varying float vAcross;
void main(){
 // Integrate a Gaussian spot over the pixel footprint. Using the gradient
 // length keeps horizontal and diagonal strokes at the same apparent weight.
 vec2 grad=vec2(dFdx(vAcross),dFdy(vAcross));
 float sigma=mix(.37,.33,halo);
 float variance=sigma*sigma+min(4.,dot(grad,grad))/12.;
 float spot=exp(-.5*vAcross*vAcross/variance)*sigma*inversesqrt(variance);
 float air=.9+.065*sin(vWorld.x*.53+clock*.1)*sin(vWorld.z*.31-clock*.08)
    +.035*sin(2.*vWorld.y+vWorld.z+.7*sin(vWorld.x+clock*.39));
 float ends=smoothstep(0.,.005,vUv.y)*(1.-smoothstep(.91,1.,vUv.y));
 float falloff=exp(-length(vView)*.008)*(1.-vUv.y*.18);
 float scatter=mix(.86+.48*haze,.015+.061*haze,halo);
 float peak=max(vTint.r,max(vTint.g,vTint.b));
 float flare=exp(-vUv.y*52.);
 vec3 hue=vTint/max(.0001,peak);
 vec3 color=mix(hue,vec3(1.),(.036*spot+.36*flare)*(1.-halo));
 float density=peak*scatter*air*ends*falloff*(1.+flare*1.25);
 float level=density/(.58+density*(.84+.45*halo));
 gl_FragColor=vec4(color,min(.96,level)*spot);
 #include <colorspace_fragment>
}`;

export type ScanMode="auto"|"fans"|"rays";

/** A swept scanner spans a triangle between two neighboring samples.
 * Store angle times range so the fragment can recover angular coordinates
 * along the whole fan, including foreshortened sheets and off-axis views. */
export function fanSurfaces(fixtures:number,rays:number){
 const capacity=fixtures*Math.max(1,rays-1)*3;
 const geometry=new THREE.BufferGeometry();
 const position=new THREE.BufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage);
 const tint=new THREE.BufferAttribute(new Float32Array(capacity*3),3).setUsage(THREE.DynamicDrawUsage);
 const scan=new THREE.BufferAttribute(new Float32Array(capacity*2),2).setUsage(THREE.DynamicDrawUsage);
 geometry.setAttribute("position",position);geometry.setAttribute("aTint",tint);geometry.setAttribute("aScan",scan);
 geometry.setDrawRange(0,0);
 let n=0;
 function add(origin:number[],xyz:Float32Array,from:number,to:number,u:number,v:number,color:THREE.Color,level:number){
  if(level<=0||n+3>capacity||from===to)return;
  position.setXYZ(n,origin[0],origin[1],origin[2]);
  position.setXYZ(n+1,xyz[from],xyz[from+1],xyz[from+2]);
  position.setXYZ(n+2,xyz[to],xyz[to+1],xyz[to+2]);
  scan.setXY(n,0,0);scan.setXY(n+1,u,1);scan.setXY(n+2,v,1);
  for(let j=0;j<3;j++)tint.setXYZ(n+j,color.r*level,color.g*level,color.b*level);
  n+=3;
 }
 function flush(){
  geometry.setDrawRange(0,n);
  if(n>0)position.needsUpdate=scan.needsUpdate=tint.needsUpdate=true;
  n=0;
 }
 return {geometry,add,flush};
}
export const FAN_VERTEX=`
attribute vec3 aTint;attribute vec2 aScan;
varying vec3 rgb,world;varying vec2 ray;
void main(){
 rgb=aTint;ray=aScan;world=(modelMatrix*vec4(position,1.)).xyz;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
export const FAN_FRAGMENT=`
uniform float haze,clock;varying vec3 rgb,world;varying vec2 ray;
void main(){
 float d=ray.y,u=ray.x/max(.0001,d);
 // The angular line spacing collapses close to the projector. Integrate
 // to a steady sheet there instead of letting the spokes strobe as they move.
 vec2 grad=vec2(dFdx(u),dFdy(u));
 float blur=clamp(length(grad),.0002,.22);
 float margin=min(u,1.-u);
 float edge=smoothstep(0.,blur,margin);
 float feather=pow(max(0.,1.-abs(2.*u-1.)),.27);
 float phase=u*113.09734+.72*sin(clock*2.3);
 float sweep=.5+.5*cos(phase);
 float grooves=mix(pow(sweep,9.),.18547,smoothstep(.006,.04,blur));
 float streak=pow(.5+.5*cos(u*6.2831853-clock*1.84),10.);
 vec3 p=world*vec3(.83,1.1,.72);
 float air=.8+.13*sin(p.x+.6*sin(p.z+clock*.31)+clock*.62)*cos(p.y*.81-clock*.31)
              +.07*sin(2.7*p.z+p.y+sin(2.3*p.x+clock));
 float range=distance(world,cameraPosition);
 float fade=(1.-smoothstep(.7,1.,d))*smoothstep(.24,2.3,range)*exp(-range*.008);
 float beam=(.105+.83*grooves+.105*feather+.13*streak)*edge*fade*air/(.37+2.28*d);
 float peak=max(rgb.r,max(rgb.g,rgb.b));
 vec3 hue=rgb/max(peak,.0001);
 float energy=beam*haze*peak;
 gl_FragColor=vec4(mix(hue,vec3(1.),.014*grooves),energy/(.84+1.82*energy));
 #include <colorspace_fragment>
}`;

// Local glow is confined to the aperture. The camera-facing quad is centred
// on the actual lens and remains depth-tested against other fixtures.
export const APERTURE_VERTEX=`
varying vec2 p;
void main(){
 p=uv*2.-1.;
 vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
 center.xy+=position.xy;
 gl_Position=projectionMatrix*center;
}`;
export const APERTURE_FRAGMENT=`
uniform vec3 color;uniform float power;varying vec2 p;
void main(){
 float r=length(p);
 float shape=exp(-r*6.)+.6*exp(-r*16.)+.09*exp(-abs(p.y)*60.-abs(p.x)*3.);
 gl_FragColor=vec4(mix(color,vec3(1.),.65*exp(-r*14.)),min(1.,power*shape)*(1.-smoothstep(.7,1.,r)));
 #include <colorspace_fragment>
}`;
export const POOL_VERTEX=`
varying vec2 p;
void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
export const POOL_FRAGMENT=`
uniform vec3 color;uniform float power,clock,optic;varying vec2 p;
void main(){
 float r=length(p);
 float a=atan(p.y,p.x)+clock*.18;
 float profile=exp(-4.*r*r);
 if(optic>1.5){
  float n=optic<6.5?3.:8.;
  vec2 sector=r*vec2(cos(mod(a+3.14159/n,6.28318/n)-3.14159/n),sin(mod(a+3.14159/n,6.28318/n)-3.14159/n));
  vec2 delta=sector-vec2(.49,0.);
  profile=.18*profile+exp(-dot(delta,delta)*46.);
 }
 gl_FragColor=vec4(mix(color,vec3(1.),.08),power*profile*(1.-smoothstep(.8,1.,r)));
 #include <colorspace_fragment>
}`;
