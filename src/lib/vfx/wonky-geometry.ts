import * as T from "three";

// Parametric surfaces in the Concert wall's depth buffer. A limb is a closed
// cross-section swept along a moving spine. Every vertex uses the deck clock.
const common=`
uniform float t,beat,amount,bass,hit,air,build,slam,look;
uniform vec3 aColor,bColor,cColor;
varying vec3 P,N;
varying vec2 st;
varying float seed;
const float TAU=6.2831853;
vec2 polar(float a){return vec2(cos(a),sin(a));}
float wave(float a){return .5+.5*cos(a);}
`;
const spineVertex=common+`
attribute float arm;
uniform float count;
vec3 spine(float u,float a){
 float th=a+t*.32;
 float b=sin(a*3.+t*.86);
 float flare=amount*(.3+.7*slam+.38*bass);
 float f=u*TAU;
 vec2 xy;
 float z;
 if(look<.5){
  // Side-mounted subwoofer hoses with elastic, delayed bends.
  float side=sign(cos(a));
  z=-1.6+3.3*sin(3.8*u)+1.18*cos(8.*u+a*5.+t);
  xy=vec2(side*(2.25+6.3*u+.86*sin(f*1.45+t+a)),sin(a)*3.36+(.45+u)*sin(f*1.6+t*1.5+3.*a));
 }else if(look<1.5){
  // Rolling iris petals, curling back through the plane of the lids.
  float d=1.15+(3.14+flare)*sin(u*2.19)+.38*b;
  th+=.43*sin(f*.84+t+a*4.)+.54*u;
  xy=polar(th)*d*vec2(1.45,.96);
  z=-1.25+sin(u*5.4+a*4.+t)*1.03;
 }else if(look<2.5){
  // Traveling trefoil. Individual strands cross in front of and behind the knot.
  th=a+f*1.26+t*.53;
  float rope=3.1+.76*cos(f*3.+t+3.*a)+.36*flare;
  xy=polar(th)*rope*vec2(1.31,.84);
  z=-.68+sin(f*2.+a*2.+t)*2.25;
 }else if(look<3.5){
  // An expanding square helix, kicked out of alignment by the bass.
  th+=f*.54+.36*sin(f+beat*.38);
  vec2 s=polar(th);
  xy=(2.4+u*(3.2+flare))*s/pow(pow(abs(s.x),6.)+pow(abs(s.y),6.),1./6.);
  z=-5.+u*6.6+.56*sin(t*2.+4.*a);
 }else if(look<4.5){
  // Three swimming reels. Each bell trails its own bundle of tentacles.
  float id=mod(arm,3.)-1.;
  th+=sin(u*5.+t*.78);
  xy=vec2(id*4.38,.85+.6*cos(id*2.+t)-5.6*u);
  xy.x+=sin(th)*(1.42-.54*u)+sin(7.8*u-t*1.7+id*.82)*u*1.65;
  xy.y+=.55*sin(a*5.+u*4.+t);
  z=-.23-abs(id)+cos(th)*1.46+sin(f*1.5-t+a)*u;
 }else{
  // Six lobes of a glass sea anemone.
  th+=sin(3.*u+t*.8+a*6.)*.23;
  float r=1.06+u*(2.53+.94*cos(a*6.)+flare)+.32*sin(2.*f+t);
  xy=r*polar(th)*vec2(1.5,.87);
  z=.29+1.32*sin(u*5.+t+a*6.)+cos(a*3.+t)*1.05;
 }
 return vec3(xy,z);
}
void main(){
 st=uv; seed=arm;
 float a=TAU*arm/count;
 float u=uv.y;
 vec3 center=spine(u,a);
 vec3 axis=normalize(spine(u+.003,a)-spine(u-.003,a));
 vec3 right=normalize(cross(axis,vec3(.023,.015,1.)));
 vec3 up=cross(axis,right);
 float theta=TAU*uv.x+u*3.;
 vec3 normalDir=cos(theta)*right+sin(theta)*up;
 float rib=wave(u*95.-t*4.+a);
 float bulge=pow(wave(u*15.-beat*1.57+a*3.),4.);
 float width=look>3.5&&look<4.5?.183:look>2.5&&look<3.5?.112:.28;
 float r=width*(1.-u*.66)*(.88+rib*.22+bulge*(.78+bass))*(1.+.21*hit);
 if(look>4.5)r*=.81+.37*cos(theta*5.);
 r*=smoothstep(0.,.047,u)*(1.-smoothstep(.9,1.,u))*amount;
 vec3 point=center+normalDir*r;
 vec4 pos=modelViewMatrix*vec4(point,1.);
 P=pos.xyz; N=normalMatrix*normalize(normalDir+axis*(.18*sin(u*95.-t*4.+a)+.26*sin(u*15.-beat*1.57+a*3.)));
 gl_Position=projectionMatrix*pos;
}`;
const skin=common+`
void main(){
 vec3 n=normalize(N),v=normalize(-P),r=reflect(-v,n);
 float edge=pow(1.-abs(dot(n,v)),2.);
 float shell=wave(st.y*53.+seed*2.-t*3.);
 float bands=smoothstep(.42,.57,wave(6.283*st.x*3.+st.y*18.+seed+t*1.6));
 vec3 ink=mix(aColor,bColor,bands);
 ink=mix(ink,cColor,.74*pow(wave(st.y*9.-t*1.5+seed*2.),2.));
 float stripe=smoothstep(.69,.93,shell);
 float spec=pow(max(0.,dot(r,normalize(vec3(.4,.74,.7)))),20.)+exp(-abs(r.y-.28*r.x-.26)*30.);
 float ao=smoothstep(-20.,-9.,P.z);
 vec3 rgb=ink*(.12+.46*wave(n.y*3.-1.6)+stripe*.22+.28*hit);
 rgb+=edge*(.14+.65*ink)+spec*vec3(.7,.92,1.)+.37*stripe*pow(wave(st.y*18.-beat*1.57),5.);
 gl_FragColor=vec4(rgb*(.22+.78*ao),1.);
}`;

// Ellipsoidal eyes. Iris coordinates are in object space, so both the pupil
// and its corona follow a moving gaze under the corneal highlights.
const eyeVertex=common+`
varying vec3 local;
void main(){
 seed=0.;st=uv;local=position;
 mat3 m=mat3(instanceMatrix);
 vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
 N=normalMatrix*m*(normal/s);
 vec4 pos=modelViewMatrix*instanceMatrix*vec4(position,1.);
 P=pos.xyz;gl_Position=projectionMatrix*pos;
}`;
const eyeFragment=common+`
varying vec3 local;
void main(){
 vec3 n=normalize(N),v=normalize(-P);
 vec2 gaze=vec2(.2*sin(t*1.34)+.088*sin(t*2.63),.17*cos(t*1.17));
 vec2 q=local.xy-gaze;
 float radius=length(q),ang=atan(q.y,q.x);
 float iris=.59+.08*bass;
 float pupil=.25+.095*bass+.14*slam+.047*sin(t*2.);
 float fiber=wave(ang*77.+2.2*sin(ang*16.+radius*14.)+sin(radius*39.-t));
 float halo=exp(-abs(radius-iris+.062)*52.);
 vec3 white=mix(vec3(.92,.96,1.),bColor,smoothstep(.45,1.,length(local.xy))*.67);
 vec3 color=mix(aColor,cColor,.28+.49*wave(ang*7.+t+radius*6.));
 color=color*(.28+fiber*.88)+halo*bColor*1.75;
 color*=1.-smoothstep(iris-.045,iris,radius);
 color=mix(color,white,smoothstep(iris,iris+.02,radius));
 color=mix(vec3(.003,.001,.012),color,smoothstep(pupil,pupil+.012,radius));
 color+=bColor*.68*exp(-abs(radius-pupil)*120.);
 color*=.41+.59*max(dot(n,normalize(vec3(-.2,.4,.93))),0.);
 color+=vec3(1.7)*smoothstep(.89,1.,1.-distance(q,vec2(-.16,.23)));
 color+=vec3(1.)*smoothstep(.957,1.,1.-distance(q,vec2(-.032,.284)));
 color+=bColor*pow(1.-max(dot(v,n),0.),2.)*.85;
 gl_FragColor=vec4(color,1.);
}`;

// The backdrop is a continuous 3D funnel with a scalloped throat. UVs wind
// around its axis. Derivative filtering keeps distant tiles from aliasing.
const tunnelVertex=common+`
void main(){
 st=uv;seed=0.;
 float z=uv.y;
 float a=TAU*uv.x;
 float th=a+.26*sin(t*.63+z*6.)+z*.81;
 float radius=(9.-z*4.1)+amount*(1.05*sin(a*6.+t+z*8.)+.54*sin(a*11.-z*11.+t));
 vec2 p=polar(th)*radius*vec2(1.16,.84);
 p+=vec2(cos(z*10.+t*.5),sin(z*10.-t*.43))*1.5;
 vec4 pos=modelViewMatrix*vec4(p,5.-z*39.,1.);
 P=pos.xyz;N=vec3(0.,0.,1.);gl_Position=projectionMatrix*pos;
}`;
const tunnelFragment=common+`
void main(){
 float x=st.x*TAU;
 float y=st.y;
 float spin=sin(x*5.+y*11.+t*.69);
 float phase=x*12.+y*9.+t*.5;
 float roll=y*53.+t*2.35+spin*1.36;
 float check=sin(phase)*cos(roll);
 float limit=max(.02,fwidth(check)*.76);
 float tile=smoothstep(-limit,limit,check);
 vec3 hue=mix(aColor,cColor,wave(x*3.+y*7.-t*.82));
 float edge=exp(-13.*abs(check));
 float ripple=pow(wave(y*24.+beat*.785+spin*.68),6.);
 vec3 rgb=hue*(.012+tile*.083+edge*.14+ripple*.16)+bColor*edge*ripple*.38;
 gl_FragColor=vec4(rgb*(1.-smoothstep(.54,1.,y))*(.52+.58*bass+.14*air),1.);
}`;

const counts=[14,22,8,12,24,36];
const accents=["#ff32ad","#ffd900","#fc0c98","#cf1bff","#20ffe4","#dc30ff"];
export function createWonkyGeometry(scene:T.Scene){
 const uniforms={aColor:{value:new T.Color()},bColor:{value:new T.Color()},cColor:{value:new T.Color()},
  t:{value:0},beat:{value:0},bass:{value:0},air:{value:0},hit:{value:0},amount:{value:1},
  build:{value:0},slam:{value:0},look:{value:0},count:{value:1}};
 const material=(vertexShader:string,fragmentShader:string)=>new T.ShaderMaterial({vertexShader,fragmentShader,uniforms,side:T.DoubleSide});
 const source=new T.PlaneGeometry(1,1,12,86);
 const geometry=new T.InstancedBufferGeometry();
 geometry.setIndex(source.index);
 geometry.setAttribute("position",source.attributes.position);
 geometry.setAttribute("uv",source.attributes.uv);
 geometry.setAttribute("arm",new T.InstancedBufferAttribute(Float32Array.from({length:36},(_,i)=>i),1));
 const limbs=new T.Mesh(geometry,material(spineVertex,skin));
 const tunnel=new T.Mesh(new T.PlaneGeometry(1,1,120,60),material(tunnelVertex,tunnelFragment));
 const eyes=new T.InstancedMesh(new T.SphereGeometry(1,56,32),material(eyeVertex,eyeFragment),4);
 const objects=[limbs,tunnel,eyes];
 for(const obj of objects){obj.frustumCulled=false;scene.add(obj);}
 const pose=new T.Object3D();
 function update(id:number,t:number,beat:number,bass:number,hit:number,air:number,build:number,slam:number,amount:number,key:T.Color,fill:T.Color){
  const u=uniforms;
  u.t.value=t;u.beat.value=beat;u.bass.value=bass;u.hit.value=hit;u.air.value=air;
  u.build.value=build;u.slam.value=slam;u.look.value=id;u.amount.value=amount;
  u.aColor.value.copy(key);u.bColor.value.copy(fill);u.cColor.value.set(accents[id]);
  u.count.value=geometry.instanceCount=counts[id];
  limbs.visible=tunnel.visible=amount>.01;
  eyes.count=0;
  const blink=1-.94*Math.pow(Math.max(0,Math.cos(beat*Math.PI/8+.72)),150);
  function eye(x:number,y:number,z:number,size:number,tilt:number){
   pose.position.set(x,y,z);
   pose.scale.set(size,size*blink,size*.83).multiplyScalar(Math.max(.001,amount));
   pose.rotation.set(.13*Math.sin(t),.16*Math.cos(t*.74)-x*.057,tilt);
   pose.updateMatrix();eyes.setMatrixAt(eyes.count++,pose.matrix);
  }
  if(id===0)for(const side of [-1,1])eye(side*(1.88+.44*build),1.76+.4*build,1.42+.26*bass,1.08+.11*hit,.2*side);
  if(id===1)eye(0,0,1.1,1.83+.2*hit+.24*slam,.2*Math.sin(t));
  if(id===4)for(const k of [-1,0,1])eye(k*4.38,.85+.6*Math.cos(k*2+t),1.08-Math.abs(k),k===0?1.26:.91,k*.28);
  eyes.visible=amount>.01&&eyes.count>0;
  if(eyes.visible)eyes.instanceMatrix.needsUpdate=true;
 }
 function dispose(){
  eyes.dispose();
  for(const o of objects){scene.remove(o);o.geometry.dispose();o.material.dispose();}
 }
 return {update,dispose};
}
