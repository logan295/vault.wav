import * as T from "three";
import {MIRAGE,MIRAGE_AUTO,MIRAGE_BEATS,mirageIndex} from "./mirage";

// All eight scores share a single depth-tested surface batch. Integer winding
// numbers keep seams closed and the phase continuous across a 128-beat cycle.
const shared=`
uniform float t,look,drive,lift,burst,treble,drift,layers,entrance;
uniform vec3 key,fill,ice;
const float PI=3.14159265, TAU=6.28318531;
vec2 cs(float a){return vec2(cos(a),sin(a));}
mat2 rot(float a){vec2 v=cs(a);return mat2(v.x,v.y,-v.y,v.x);}
float wave(float x){return .5+.5*cos(x);}
`;
const vertex=shared+`
varying vec3 N,V;
varying vec2 st;
varying float index;
vec3 form(vec2 uv,float j){
 float u=uv.x,v=uv.y,h=u*TAU,g=v*TAU,k=j/layers,a=k*TAU;
 float sway=sin(3.*t),breath=sin(5.*t),roll=t*2.;
 float pulse=drive*.18+burst*.45-lift*.2;
 vec3 p;
 if(look<.5){
  // Gravity lens surrounded by inclined, rippling accretion disks.
  if(j<.5){
   p=vec3(cs(h)*sin(PI*v),cos(PI*v))*(2.12+pulse);
  }else{
   float r=2.25+.41*j+.18*sin(h*3.+a+6.*t)+pulse;
   float b=g+3.*h+t*9.;
   p=vec3(cs(h)*(r+(.18+.07*sway)*cos(b)),.08*sin(b)+.23*cos(h*2.+a+roll));
   p.yz=rot(.37+.2*j+.36*sway+.21*burst)*p.yz;
   p.xy=rot(.21*breath+.4*sin(roll)+.15*j)*p.xy;
   p.x*=1.57;p.y*=.72;
  }
 }else if(look<1.5){
  // An umbrella bell and trailing siphons with delayed travelling waves.
  float q=t*8.-v*6.;
  if(j<.5){
   float w=v*1.97;
   float r=(2.82+.39*sin(q)+pulse+.14*cos(h*14.+t*5.)*v)*sin(w);
   p=vec3(cs(h)*r,2.4*cos(w)+1.39+.25*v*sin(7.*h+q)).xzy;
  }else{
   float spread=1.6+.57*sin(j*12.31)+pulse;
   float b=a+v*1.85+.49*sin(3.*t+4.*v)+.24*sin(q+a*3.);
   float r=spread*(1.-.7*v)+v*(1.6+sin(q*2.+a))+.22*sin(q+a)+(.025+.128*(1.-v))*cos(h);
   p=vec3(cs(b)*r,.94-v*(4.45+1.36*sin(j*5.))+.088*sin(h)).xzy;
   p.x+=v*v*2.3*sin(roll-v*4.);
  }
  p.xy=rot(.28*sway)*p.xy;p.y*=.87;
  p.x*=1.42;
 }else if(look<2.5){
  // Nested, furled petals. The inner whorl opens after the guard petals.
  float l=mod(j,3.),w=sin(PI*v);
  float b=a+.7*v+.55*sin(roll+v+l)+t;
  float r=.38+v*(4.1-.71*l+pulse)+w*(.48+.43*sin(5.*t+l))+.17*cos(h)*w;
  p=vec3(r,(1.1-.17*l)*w*sin(h),(.85+.72*sway)*sin(4.*v+l*.6)+.33*l+.47*w*cos(h)+.49*sin(h)*w);
  p.xy=rot(b)*p.xy;
  p.x*=1.23;
  p.yz=rot(.33*breath)*p.yz;
 }else if(look<3.5){
  // A tunnel of rounded, torsioned squares travelling towards the lens.
  float s=fract(k-t*2.),b=4.*h+3.*t;
  vec2 d=cs(h);
  float r=(3.6+.78*sin(7.*s+t*3.)+pulse+.19*cos(g+b))/pow(dot(pow(abs(d),vec2(6.)),vec2(1.)),1./6.);
  p=vec3(d*r,5.-s*29.+.42*sin(g)+.53*sin(b));
  p.xy=rot(s*5.+roll+.65*sin(s*9.+3.*t))*p.xy;
  p.xy+=s*vec2(4.*sway,3.*breath);
  p.xy*=vec2(1.49,1.)*smoothstep(0.,.085,s)*(1.-smoothstep(.87,1.,s));
 }else if(look<4.5){
  // Counter-wound tubular creatures braid before diving below one another.
  float b=h*3.+t*5.+a;
  float f=h*2.+a+t;
  float r=2.43+(.82+.36*sway)*cos(b)+(.23+.12*cos(h*8.+t*9.)+pulse*.29)*cos(g);
  p=vec3(cs(f)*r,1.56*sin(b)+.31*sin(g)+.21*cos(5.*f+roll));
  p.yz=rot(.57+.78*sin(2.*t))*p.yz;
  p.xz=rot(.42*cos(4.*t))*p.xz;
  p.x*=1.61;
 }else if(look<5.5){
  // A double bank of tapered organ pipes twisting apart from the middle.
  float s=mod(j,2.)*2.-1.,f=floor(j*.5)/11.;
  float w=.31*pow(max(0.,sin(v*PI)),.34);
  float b=8.*t+f*8.;
  p=vec3(s*(.48+6.48*f)+cos(h)*w,(v-.5)*(3.8+3.7*wave(b)+pulse),sin(h)*w+1.78*cos(f*7.+roll));
  p.yz=rot(s*.86*sin(b*.5+v*1.1))*p.yz;
  p.x+=s*.72*sin(v*6.+b);
  p.y+=1.7*cos(f*5.+roll);
  p.xy=rot(.26*sway)*p.xy;
 }else if(look<6.5){
  // Suspended liquid satellites orbit a rolling, fluted central droplet.
  vec3 d=vec3(cs(h)*sin(PI*v),cos(PI*v));
  float b=sin(4.*d.x+3.*t)*sin(6.*d.y+5.*t)*cos(4.*d.z+roll);
  float r=j<.5 ? 2.93+pulse+.65*b : .32+.55*wave(7.*a+roll)+.16*b;
  p=d*r;
  if(j>.5)p+=vec3(cs(a+roll)*vec2(5.18,3.05),2.64*sin(3.*a+5.*t));
  p.x+=.42*cos(1.8*p.y+roll);
  p.z+=.35*sin(1.8*p.x+roll);p.y*=.87;
 }else{
  // A pair of hinged, pleated wings fan out on the downbeat.
  float s=mod(j,2.)*2.-1.,f=floor(j*.5)/8.;
  float b=5.*t-3.*v+f*2.;
  float w=sin(v*PI);
  float r=.27+v*(6.6-2.7*abs(f-.5)+pulse);
  p=vec3(s*r,w*(.36+.27*f)*cos(h),w*.14*sin(h)+.67*sin(2.*b)+f*.81);
  p.xy=rot(s*((f-.5)*1.72+.38*sin(b)+.26*burst))*p.xy;
  p.xz=rot(.33*s*sin(roll+f))*p.xz;p.y*=.77;
 }
 p.xy=rot(drift*.13*sin(roll+p.z*.7)+.035*burst)*p.xy;
 p.z+=drift*.24*sin(p.x*1.8+roll+p.y);
 return p*(.92+.07*drive+.09*burst+.04*cos(t*7.))*entrance;
}
void main(){
 float j=float(gl_InstanceID);
 vec3 p=form(uv,j);
 vec3 du=form(uv+vec2(.0004,0.),j)-p,dv=form(uv+vec2(0.,.0004),j)-p;
 vec3 n=cross(du,dv);
 N=normalMatrix*(n*inversesqrt(max(1e-20,dot(n,n))));
 vec4 v=modelViewMatrix*vec4(p,1.);
 V=v.xyz;st=uv;index=j;
 gl_Position=projectionMatrix*v;
}`;
const fragment=shared+`
varying vec3 N,V;
varying vec2 st;
varying float index;
void main(){
 vec3 n=normalize(N),eye=normalize(-V);
 if(dot(n,eye)<0.)n=-n;
 vec3 r=reflect(-eye,n);
 float f=max(0.,1.-dot(n,eye)),edge=f*f*f;
 float u=st.x*TAU,v=st.y*TAU;
 float rib=cos(u*12.+2.*sin(v*3.+4.*t)+index);
 float tint=wave(r.z*4.+3.*r.y+u*2.+t*3.+index*.62);
 vec3 coat=mix(key,fill,tint);
 vec3 film=.5+.5*cos(vec3(0.,2.1,4.2)+3.7*r.z+9.*f+2.*rib+t*4.);
 vec3 lamp=normalize(vec3(.55*cos(t*4.),.81,.4));
 float soft=pow(max(0.,dot(r,lamp)),14.);
 float strip=abs(r.y+.24*r.x+.12*sin(3.*t));
 float line=exp(-32.*strip);
 float bar=exp(-55.*abs(abs(r.x)-.76));
 float base=wave(2.7*r.y+1.1*r.x);
 float thread=wave(v*18.+2.*sin(u*6.+t*4.)+t*12.);
 float etch=pow(thread,10.)*(1.-smoothstep(.025,.09,fwidth(st.y)));
 float fresnel=.16+.84*edge;
 float depth=exp(-.106*max(0.,-V.z-10.));
 vec3 col=coat*(.038+.41*base*base+.12*etch+.16*max(0.,n.y));
 col+=ice*(.8*line+1.21*soft+.14*bar)+fill*(.55*bar+.68*edge);
 col+=film*fresnel*(.24+.18*treble)+coat*(.06+drive*.19+burst*.25);
 float current=pow(wave(u*3.+v*2.-t*23.+index),16.);
 col+=mix(ice,key,.5)*current*(.22+drive*.38+lift*.35);
 if(look<.5&&index<.5)col=vec3(.001)+key*pow(f,4.)*.83;
 if(abs(look-1.)<.5)col+=ice*pow(wave(14.*u+t*5.),16.)*.39+fill*.23*edge;
 if(abs(look-5.)<.5)col+=ice*pow(wave(6.*u),18.)*.46;
 gl_FragColor=vec4(col*depth,1.);
}`;
const sky=shared+`
varying vec2 st;
float hash(vec2 p){
 vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
 q+=dot(q,q.yzx+19.19);
 return fract((q.x+q.y)*q.z);
}
void main(){
 vec2 p=(st-.5)*vec2(5.2795,2.);
 float d=length(p);
 float r=length(p*vec2(.58,1.));
 float a=atan(p.y,p.x+.000001);
 float plume=sin(4.*a+3.*t-3.*d)+.46*sin(9.*a-4.*t+6.*d);
 vec3 ink=mix(key,fill,.5+.42*sin(a*3.+t*2.+plume));
 vec3 col=vec3(.001,.001,.004)+ink*.28*exp(-2.6*r)*(.8+.29*plume);
 float lens=abs(d-.59-.028*plume-.14*burst);
 col+=ink*(.15*exp(-lens*7.)+.42*exp(-lens*96.));
 float band=abs(p.y+.21*sin(1.4*p.x+2.*t)+.08*plume);
 col+=mix(key,ice,.29)*(.17*exp(-band*10.)+.31*exp(-band*148.))*exp(-d*.88);
 // Fine star field with sparse diffracted highlights on the brightest stars.
 vec2 pos=(p+.14*cs(t))*36.;
 vec2 cell=floor(pos),z=fract(pos)-.5;
 float rnd=hash(cell),l=length(z);
 float glow=max(.041,fwidth(l));
 float spark=1.-smoothstep(.014,.036+glow,l);
 vec2 crossGlow=exp(-abs(z)*85.);
 float diffraction=(crossGlow.x+crossGlow.y)*exp(-l*8.);
 col+=ice*(spark+.7*diffraction)*smoothstep(.92,1.,rnd)*(.4+.6*wave(rnd*300.+t*7.));
 col+=fill*burst*.29*exp(-abs(r-1.9*(1.-burst))*17.);
 gl_FragColor=vec4(col*(1.-.75*smoothstep(1.,2.,r)),1.);
}`;

export function createMirage(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,34/12.88,.1,80);
 const u={
  t:{value:0},look:{value:0},drive:{value:0},lift:{value:0},burst:{value:0},
  treble:{value:0},drift:{value:0},layers:{value:0},entrance:{value:1},
  key:{value:new T.Color()},fill:{value:new T.Color()},ice:{value:new T.Color()}
 };
 const surface=new T.ShaderMaterial({uniforms:u,vertexShader:vertex,fragmentShader:fragment,side:T.DoubleSide});
 const background=new T.ShaderMaterial({uniforms:u,vertexShader:
  'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:sky,depthWrite:false});
 const plane=new T.PlaneGeometry(2,2);
 const backdrop=new T.Mesh(plane,background);
 backdrop.frustumCulled=false;backdrop.renderOrder=1;
 const grid=new T.PlaneGeometry(1,1,144,48);
 const solid=new T.InstancedMesh(grid,surface,Math.max(...MIRAGE.map(x=>x.layers)));
 solid.frustumCulled=false;
 scene.add(backdrop,solid);
 function update(id:number,beat:number,speed:number,bass:number,hit:number,build:number,opening:number,high:number,wonk:number,age:number|null){
  const index=mirageIndex(id,beat);
  const {layers,colors}=MIRAGE[index];
  const pos=beat%MIRAGE_BEATS;
  const t=(beat*speed%MIRAGE_BEATS)/MIRAGE_BEATS*2*Math.PI;
  const impact=Math.max(opening,age==null?0:Math.exp(-Math.max(0,age)*2.3));
  const cycle=id===MIRAGE_AUTO&&beat>=MIRAGE_BEATS&&pos<2;
  const reveal=cycle&&(age==null||age>pos+.01)?T.MathUtils.smoothstep(pos,0,2):1;
  solid.count=layers;
  u.key.value.set(colors[0]);u.fill.value.set(colors[1]);u.ice.value.set(colors[2]);
  u.layers.value=layers;u.t.value=t;u.look.value=index;
  u.entrance.value=.18+.82*reveal;u.treble.value=high;
  u.drive.value=bass*.59+hit*.41;u.burst.value=impact;u.lift.value=build;u.drift.value=wonk;
  camera.position.set(Math.sin(3*t)*1.78,.96*Math.cos(2*t),12.03+.7*Math.sin(4*t)+1.67*build-.67*impact);
  camera.lookAt(0,0,0);
  camera.rotateZ(.084*Math.sin(5*t));
 }
 function dispose(){
  grid.dispose();plane.dispose();surface.dispose();background.dispose();solid.dispose();
 }
 return {scene,camera,update,dispose};
}
