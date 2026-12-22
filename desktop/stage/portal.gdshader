shader_type spatial;
render_mode unshaded, cull_disabled, fog_disabled;
uniform sampler2D uKeta : filter_linear, repeat_disable;
uniform float saturation=1.;
uniform bool mirror_x=false;
uniform float song_rise;
uniform vec4 direction=vec4(-1.,0.,0.,-1.);
uniform vec3 cue_hues;
uniform vec3 ink;
uniform vec3 fire;
uniform float clock;
uniform float hit;
uniform float power;
uniform float bloom;
uniform float spin;
uniform float motif;
uniform float next_art;
uniform float blend_art;
uniform float lift;
uniform float bass;
// BEGIN SHARED
float edgeGlow(float v,float w){
 float d=abs(v);
 return .75*(1.-smoothstep(w,w+max(.001,fwidth(v)),d))+.35*exp(-d*36.);
}
vec2 turn2(vec2 q,float r){return vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r));}
float boxArc(vec2 q){return max(abs(q.x),abs(q.y));}
vec3 lightField(vec2 p,float mode,float t,vec3 cold,vec3 hot,float kick){
 float r=max(.0001,length(p)),a=atan(p.y,p.x+.00001);
 float l=log(.018+r);
 float h=.5+.5*sin(t*.45+3.*a+3.*r);
 vec3 tint=mix(cold,hot,h);
 vec3 frost=mix(cold,vec3(1.),.63);
 vec3 col=cold*.012;
 vec2 dustId=floor(p*vec2(73.,63.));
 float rnd=fract(sin(dot(dustId,vec2(17.13,43.71)))*1163.67);
 float dust=length(fract(p*vec2(73.,63.))-.5);
 float stars=step(.965,rnd)*exp(-dust*10.)*(.64+.36*cos(60.*rnd+t*1.7));
 if(mode<.5){
  // Accretion disk with a lensed upper arc, granular eddies and a black core.
  vec2 q=turn2(p,.22*sin(t*.37)+.2);
  float e=.43+.027*sin(t)+.035*kick;
  float orbit=length(vec2(q.x,q.y*4.2));
  float arc=abs(r-e);
  float trail=sin(orbit*48.+sin(a*9.+t*2.)*2.-t*4.)*.24+.74;
  float disc=abs(q.y-.07*sin(q.x*4.+t*.5)*exp(-abs(q.x)));
  float lens=abs(length(q*vec2(1.,1.18))-e*1.38);
  float rim=edgeGlow(arc,.008)+.34*exp(-arc*11.);
  col+=hot*rim*1.7+frost*edgeGlow(r-e-.012,.003);
  col+=tint*(.2+edgeGlow(lens,.009))*exp(-lens*5.)*smoothstep(-.08,.12,q.y);
  col+=mix(hot,cold,smoothstep(-.8,.6,q.x))*(exp(-disc*8.)*.82+edgeGlow(disc,.012))*trail*smoothstep(e*.83,e*1.09,r)*1.6;
  col+=frost*exp(-disc*60.)*smoothstep(e,e+.15,abs(q.x));
  col+=tint*exp(-arc*6.)*(.12+.085*sin(a*35.+l*19.-t*3.));
  col*=smoothstep(e-.03,e,r);
 }else if(mode<1.5){
  // Radially folded, bevelled glass feathers.
  float v=a+t*.13+.31*sin(r*4.-t*.7);
  float fold=abs(fract(v*1.90986+.5)-.5);
  float gem=fold*1.7+abs(r-.54)*1.35;
  float facet=fract(gem*2.4+.25*sin(t+r*5.));
  vec3 g=mix(hot,cold,step(.52,r));
  col+=(g*(.09+.58*pow(facet,5.))+frost*.55*edgeGlow(facet-.88,.012))*smoothstep(.1,.34,r)*exp(-abs(r-.54)*2.8);
  col+=hot*edgeGlow(gem-.56,.006)+tint*edgeGlow(gem-.25,.004);
  col+=frost*.58*edgeGlow(r-.145-.02*sin(v*12.),.006);
 }else if(mode<2.5){
  // A receding stack of rotating square gates.
  for(int i=0;i<7;i++){
   float z=fract((float(i)+t*.86)/7.);
   float size=.11+z*z*1.86;
   vec2 q=turn2(p,1.42*z+.44*sin(t*.6+z*3.));
   float d=boxArc(q)-size;
   vec3 rails=mix(cold,hot,.5+.5*sin(z*8.+t));
   float end=sin(z*3.141593);
   col+=rails*end*(edgeGlow(d,.004+.006*z)+.13*exp(-abs(d)*12.));
   col+=frost*end*edgeGlow(d+.025,.002)*smoothstep(.56,.91,min(abs(q.x),abs(q.y))/size);
  }
 }else if(mode<3.5){
  // Contours of a liquid metallic surface.
  vec2 q=p;
  for(int i=1;i<=4;i++)q+=.26*sin(q.yx*float(i)*2.4+vec2(t,-t)*.59+float(i)) /float(i);
  float f=sin(q.x*4.+t)+cos(q.y*6.-t)+.42*sin(q.x*7.+q.y*3.);
  float v=.5+.5*cos(f*3.+t*.45);
  col+=mix(hot,cold,v)*(.035+.45*pow(v,5.))+.6*frost*pow(v,43.);
  col+=tint*edgeGlow(sin(f*8.+t),.022)*.47;
 }else if(mode<4.5){
  // Paired wings made of swept filaments.
  vec2 q=vec2(abs(p.x),p.y);
  for(int i=0;i<9;i++){
   float k=float(i)/8.;
   float feather=q.y-(.18+.62*k)*sin(q.x*2.45-.36+t*.18+k*.54)+.29*k+.16*sin(t+q.x*4.+k*2.);
   float taper=smoothstep(.0,.4,q.x)*(1.-smoothstep(1.,2.35,q.x+.63*k));
   col+=mix(cold,hot,k)*taper*(edgeGlow(feather,.003+.002*k)+.042*exp(-abs(feather)*7.));
  }
  float d=abs(q.x)+abs(q.y)*.53-.18;
  col+=frost*edgeGlow(d,.007)+hot*edgeGlow(d-.065,.004);
 }else if(mode<5.5){
  // A slatted sun and perspective grid rolling beneath it.
  vec2 q=p-vec2(0.,.18);
  float s=length(q)-.49;
  col+=hot*.36*exp(-abs(s)*5.);
  float bars=smoothstep(.1,.17,fract(q.y*16.+t*.37)+q.y*.49);
  col+=mix(cold,hot,smoothstep(-.4,.39,q.y))*(1.-smoothstep(-.006,.002,s))*(.15+bars);
  float horizon=p.y+.29-.33*abs(sin(p.x*3.+sin(p.x*6.+t*.2)))*smoothstep(.32,1.42,abs(p.x));
  col*=smoothstep(-.012,0.,horizon);
  col+=cold*edgeGlow(horizon,.005);
  float z=1./max(.18,.016-horizon+.16);
  vec2 road=vec2(p.x*z*1.6,z*3.2+t);
  vec2 grid=abs(fract(road)-.5)/max(fwidth(road),vec2(.001));
  col+=cold*.54*(1.-smoothstep(.1,1.5,min(grid.x,grid.y)))*smoothstep(.01,.28,-horizon);
 }else if(mode<6.5){
  // Three precessing electron paths around a shaded sphere.
  float sphere=sqrt(max(.0,.13-r*r));
  vec3 n=normalize(vec3(p,sphere+.0001));
  col+=(cold*pow(1.-n.z,2.)+hot*.31*max(0.,dot(n,normalize(vec3(-.5,.8,.25)))))*(1.-smoothstep(.354,.36,r));
  for(int i=0;i<3;i++){
   float k=float(i);
   vec2 q=turn2(p,k*1.0472+t*.29);
   q.y/=.25+.13*sin(k+t*.51);
   float path=length(q)-.88;
   vec2 head=vec2(cos(t*1.5+k*2.1),sin(t*1.5+k*2.1))*.88;
   vec3 ring=mix(hot,cold,k*.5);
   col+=(ring*edgeGlow(path,.008)+frost*exp(-length(q-head)*11.)*3.)*smoothstep(.30,.37,r+.7*max(0.,q.y));
  }
 }else if(mode<7.5){
  // An angular mirrored monolith, with travelling breaks in the outlines.
  vec2 q=vec2(abs(p.x),p.y);
  q.y+=.06*cos(t);
  float shape=q.x*.866+abs(q.y)*.52;
  float d=shape-.35;
  float v=fract(d*9.-.31*t);
  col+=tint*edgeGlow(d,.014)*1.7;
  col+=mix(hot,cold,smoothstep(-.7,.7,q.y))*pow(v,5.)*smoothstep(.16,.38,shape)*(.5+.45*cos(q.y*8.+t));
  float ray=abs(q.x-.71-.19*sin(q.y*5.+t));
  col+=cold*edgeGlow(ray,.004)*.85+frost*edgeGlow(d+.13,.004);
  col+=hot*.7*edgeGlow(q.x-.014,.004)*exp(-abs(q.y)*3.);
 }else if(mode<8.5){
  // Twisting ribbons with highlights that move along a knot.
  for(int i=0;i<3;i++){
   float v=a*3.+t+float(i)*2.0944;
   float d=r-.54-.21*cos(v);
   float z=sin(v)*.5+.5;
   float thickness=.035+.062*z;
   float k=clamp(d/thickness,-1.,1.);
   float cover=1.-smoothstep(thickness-.006,thickness,abs(d));
   vec3 strand=mix(hot,cold,z)*(.28+.58*z+.19*k)+frost*pow(max(0.,1.-abs(k-.42)),6.);
   col=mix(col,strand,cover)+tint*exp(-abs(d)*16.)*.2;
  }
 }else{
  // Luminous pollen, petals and a rotating starburst.
  float v=a*8.+t*.63+sin(2.*a-t)*.6;
  float d=r-.47-.21*cos(v);
  float vein=abs(sin(v*3.+r*8.-t));
  col+=tint*(edgeGlow(d,.007)+edgeGlow(d+.085,.002)+.3*exp(-abs(d)*9.));
  col+=cold*pow(1.-vein,3.)*smoothstep(.07,.45,r)*exp(-r*.9);
  col+=hot*(edgeGlow(r-.13,.004)+.48*exp(-r*6.));
  col+=frost*edgeGlow(r-.83,.004)*pow(abs(cos(v*2.)),14.);
 }
 // Each family throws a different silhouette from the exact same opening.
 // The travel parameter is analytic so seeks never leave a particle trail.
 if(kick>.001){
  float travel=1.-kick;
  float family=mod(floor(mode+.5),3.);
  if(family<.5){
   // A lens breaks into staggered, tapered radial streaks.
   float slice=floor(a*18.);
   float seed=fract(sin(slice*43.71)*1683.6);
   float ray=abs(fract(a*18.)-.5);
   float front=.26+travel*(1.28+seed)+seed*.4;
   float tail=smoothstep(front-.44,front,r)*(1.-smoothstep(front,front+.03,r));
   col+=mix(tint,frost,seed)*tail*exp(-ray*20.)*kick*1.9;
  }else if(family<1.5){
   // Three nested prisms open into the wings with opposite rotation.
   vec2 v=turn2(p,travel*.42);
   float d=abs(v.x)*.67+abs(v.y)-.24-travel*1.5;
   col+=kick*(frost*edgeGlow(d,.009)+hot*edgeGlow(d-.088,.003)+cold*edgeGlow(d+.088,.004));
  }else{
   // Polar ribbons split into two swept wings.
   float x=abs(p.x);
   float y=abs(p.y)-.28-.13*sin(x*8.-travel*7.)-travel*.38;
   col+=kick*smoothstep(.15,.73,x)*(frost*edgeGlow(y,.008)+tint*edgeGlow(y-.066,.004)+hot*.38*exp(-abs(y)*8.));
  }
 }
 float wake=abs(r-.12-1.85*(1.-kick));
 col+=kick*mix(frost,tint,.45)*(edgeGlow(wake,.011)+.18*exp(-wake*9.));
 col+=stars*(frost+.25*hot);
 return col*(1.-smoothstep(1.88,2.72,abs(p.x)));
}
// hue, radial motion and the drop clock are supplied to both renderers.
vec3 stageHue(float hue){
 vec3 rgb=clamp(abs(fract(hue+vec3(0.,.666667,.333333))*6.-3.)-1.,0.,1.);
 return .025+.975*rgb*rgb;
}
float haloEdge(float d,float w){
 return exp(-abs(d)*w);
}
// Parts are shaded in wall-height units. Keep silhouettes inside the safe
// centre and let the surrounding projection run out to the scenic wings.
float lineLit(float d,float w){
 return 1.-smoothstep(w,w+.004,abs(d));
}
// Shared SDF primitives. The y extent of the subjects stays inside the wall.
float traceLine(float d,float w){
 float width=max(.002,min(.019,fwidth(d)*.65));
 return 1.-smoothstep(w,w+width,abs(d));
}
float neonLine(float d,float w){
 return traceLine(d,w)+.34*exp(-abs(d)*34.);
}
float cable(vec2 p,vec2 a,vec2 b){
 vec2 v=b-a;
 return length(p-a-v*clamp(dot(p-a,v)/max(dot(v,v),.00001),0.,1.));
}
float housing(vec2 p,vec2 sizeXY,float bevel){
 vec2 g=abs(p)-sizeXY+bevel;
 return length(max(g,vec2(0.)))+min(max(g.x,g.y),0.)-bevel;
}
vec3 bassGallery(vec2 p,float k,float t,float punch,vec3 c,vec3 h,vec3 e){
 float x=abs(p.x);
 float y=p.y;
 vec2 m=vec2(x,y);
 float r=length(p);
 float a=atan(p.y,p.x+.00001);
 vec3 ice=mix(vec3(1.),c,.2);
 vec3 col=vec3(0.);
 if(k<4.5){
  // Glass garden. Gills radiate out from each stem, like a fibre-optic lamp.
  for(int j=0;j<3;j++){
   float lane=float(j)-1.;
   float z=1.+.48*abs(lane);
   vec2 u=(p-vec2(lane*.81,-.59))*z;
   float bend=.12*sin(t+lane*3.+u.y*3.)*u.y;
   u.x-=bend;
   float high=.75+.11*sin(t*2.+lane)+.12*punch;
   float stalk=abs(u.x)-.058-.12*exp(-max(u.y,0.)*8.);
   float capY=u.y-high;
   float bell=length(vec2(u.x,max(0.,capY)*1.45))-.483;
   float gill=capY+.12-.41*u.x*u.x+.024*cos(47.*u.x+t);
   float cap=max(bell,-gill);
   float ray=atan(u.x,capY+.18);
   float ridges=.5+.5*cos(ray*32.+2.*t);
   col+=mix(e,ice,ridges)*neonLine(stalk,.006)*smoothstep(-.03,.04,u.y)*(1.-smoothstep(-.12,.01,capY));
   col+=mix(c,h,ridges)*(.19+.59*pow(ridges,4.)+.18*cos(42.*bell-t*3.))*(1.-smoothstep(-.008,0.,cap));
   col+=ice*neonLine(cap,.005)+h*.35*exp(-abs(gill)*20.)*(1.-smoothstep(.36,.49,abs(u.x)));
  }
  vec2 dust=fract(p*vec2(11.,7.)+vec2(.36*sin(7.*y+t),-t*.33))-.5;
  col+=e*exp(-length(dust)*20.)*(.5+.5*cos(9.*p.x+3.*y-t));
 }else if(k<5.5){
  // Double stack. Rolled surrounds, domed dust caps and a bouncing LED ladder.
  float box=housing(p,vec2(1.26,.66),.087);
  col+=ice*neonLine(box,.006)+e*traceLine(box+.043,.004);
  vec2 u=m-vec2(.777,-.075);
  float rad=length(u);
  float theta=atan(u.y,u.x+.00001);
  float cone=rad*(1.-.12*punch-.032*sin(5.*t));
  float spec=.5+.5*cos(theta*2.+sin(2.*t)+rad*4.);
  col+=(1.-smoothstep(.393,.4,rad))*(mix(c,h,spec)*(.07+.3*spec*spec)+e*.11*sin(93.*cone));
  col+=ice*(neonLine(rad-.415,.005)+traceLine(rad-.358,.012)+neonLine(cone-.124,.009));
  col+=h*.8*exp(-abs(cone-.16)*22.)+c*traceLine(length(u-vec2(.29,.514))-.082,.012);
  float dial=housing(p-vec2(0.,.39),vec2(.81,.08),.02);
  col+=c*(traceLine(dial,.01)+step(.68,fract(31.*x))*(1.-smoothstep(-.025,0.,dial))*.55);
  col+=h*neonLine(p.x-.77*sin(t*.6),.016)*(1.-smoothstep(-.03,0.,dial));
  float level=.13+.13*sin(t*5.+floor(x*17.)*1.7)+punch*.18;
  vec2 cell=fract(vec2(x*17.,y*23.))-.5;
  col+=mix(h,c,y+.5)*(1.-smoothstep(.28,.3,x))*step(-.45,y)*step(y,min(.206,level-.08))*(1.-smoothstep(.3,.44,boxArc(cell)));
 }else if(k<6.5){
  // Four-dimensional cage. Independent XW and YZ rotation, two perspective divides.
  vec2 vertices[16];
  for(int j=0;j<4;j++){
   float z=float(j);
   vec2 face=vec2(mod(z,2.)*2.-1.,floor(z*.5)*2.-1.);

   for(int l=0;l<4;l++){
    vec2 v=vec2((l==1||l==2)?1.:-1.,l>=2?1.:-1.);
    vec2 xw=turn2(vec2(v.x,face.y),t*.75);
    vec2 yz=turn2(vec2(v.y,face.x),t*.47);
    float depth=3.92-.82*xw.y-.62*yz.y;
    vertices[j*4+l]=turn2(vec2(xw.x,yz.x),t*.21)*(1.25+.16*punch)/depth;
   }
  }
  for(int j=0;j<16;j++){
   int faceStart=j-j%4;
   float d=cable(p,vertices[j],vertices[faceStart+(j+1)%4]);
   col+=mix(c,h,float(j)/15.)*neonLine(d,.005);
   col+=ice*.85*exp(-length(p-vertices[j])*63.);
   if((j/4)%2==0)col+=e*.56*neonLine(cable(p,vertices[j],vertices[j+4]),.003);
   if(j<8)col+=h*.47*neonLine(cable(p,vertices[j],vertices[j+8]),.003);
  }
  float grid=max(x,abs(y)*1.62);
  col+=e*.53*traceLine(fract(log(.02+grid)*2.3-t*.65)-.5,.021)*smoothstep(.53,1.1,r);
 }else if(k<7.5){
  // Rattler. Cobra hood, articulated scales, bifurcating tongue.
  float hood=length((m-vec2(.285,.225))*vec2(1.06,1.38))-.51;
  float jaw=max(x-.22-.42*(y+.314),abs(y-.08)-.49);
  float contour=min(hood,jaw);
  vec2 tile=m*vec2(17.,11.);
  tile.x+=.5*mod(floor(tile.y),2.);
  float scales=length(fract(tile)-vec2(.5,.9));
  float glint=pow(.5+.5*cos(6.*x-4.*y-t*2.),3.);
  col+=mix(c,e,glint)*(.065+.26*traceLine(scales-.46,.054)+.12*glint)*(1.-smoothstep(-.03,.0,contour));
  col+=h*neonLine(contour,.008)+c*neonLine(jaw,.006);
  vec2 eye=turn2(m-vec2(.224,.159),-.58);
  float jewel=length(eye*vec2(.82,1.85));
  col+=ice*(1.-smoothstep(.08,.113,jewel))*smoothstep(.006,.017,abs(eye.x));
  float tooth=abs(x-.153-.098*(y+.163))-.047*clamp((y+.344)*5.,0.,1.);
  col+=ice*(1.-smoothstep(.001,.006,tooth))*step(-.344,y)*step(y,-.17);
  float fork=abs(p.x+.034*sin(t*7.+y*14.))-max(0.,-y-.614)*.54;
  col+=h*neonLine(fork,.009)*smoothstep(-.84,-.76,y)*(1.-smoothstep(-.46,-.4,y));
 }else if(k<8.5){
  // Plasma globe. A dark solar disk surrounded by braided magnetic field lines.
  float sun=.293+.065*punch;
  float angle=a+sin(a*5.+t)*.29+.23*sin(8.*r-t);
  for(int j=0;j<6;j++){
   float f=float(j);
   float arc=r-sun-.16-.103*sin(angle*6.+f*.76+t)-.136*cos(3.*angle-t+f*.62);
   float gate=.42+.4*sin(angle*9.+t*2.+f);
   col+=mix(c,h,f*.2)*gate*neonLine(arc,.005);
  }
  col*=smoothstep(sun-.002,sun+.009,r);
  col+=ice*neonLine(r-sun,.009)+e*exp(-abs(r-sun)*11.)*.6;
  col+=c*pow(.5+.5*cos(48.*angle+26.*r-4.*t),9.)*smoothstep(.36,.65,r)*exp(-r*1.8);
 }else if(k<9.5){
  // Vinyl. Spinning lead-in groove, moving specular wedges and an offset pivot.
  vec2 u=p+vec2(.159,0.);
  float rad=length(u);
  float az=atan(u.y,u.x+.00001);
  float spec=pow(.5+.5*cos(az*2.-t*1.6+sin(rad*7.)*.32),6.);
  float rings=.5+.5*cos(251.*rad+az-t*3.);
  col+=mix(c,ice,spec)*(.065+.56*spec)*(.26+.74*rings)*(1.-smoothstep(.705,.71,rad));
  col+=h*neonLine(rad-.709,.006)+c*traceLine(rad-.65,.004);
  col+=mix(h,e,.5+.5*sin(az*3.-t*3.))*smoothstep(.027,.03,rad)*(1.-smoothstep(.21,.22,rad));
  col+=ice*traceLine(rad-.031,.006);
  vec2 pivot=vec2(.819,.54);
  vec2 needle=pivot+turn2(vec2(-.55,-.668),.114*sin(t*1.35)-.06*punch);
  col+=ice*neonLine(cable(p,pivot,needle),.013)+h*neonLine(length(p-pivot)-.082,.017);
  col+=e*(1.-smoothstep(.028,.046,length(p-needle)))+h*traceLine(length(p-needle)-.18*punch,.006)*punch;
 }else if(k<10.5){
  // Horizon. Flight through a mirrored valley of quantised light.
  float z=1./(.10+abs(y));
  float u=p.x*z;
  float scroll=z+t*2.;
  float rise=.3+.256*sin(floor(u*1.7)+floor(scroll)*.7+t)+.13*punch;
  float grid=min(abs(fract(u*1.7)-.5),abs(fract(scroll)-.5));
  col+=mix(c,h,step(0.,y))*traceLine(grid,.012)*smoothstep(.09,.64,abs(y));
  float ridge=abs(y)-rise*.83*min(1.,x);
  col+=e*neonLine(ridge,.006)*smoothstep(.2,.8,x);
  float disc=length(p)-.35;
  col*=smoothstep(0.,.01,disc);
  col+=mix(h,e,smoothstep(-.35,.35,y))*(1.-smoothstep(.0,.008,disc))*smoothstep(.36+y*.75,.47+y*.75,fract(13.*y-t*.56));
  col+=ice*neonLine(disc,.006);
 }else if(k<11.5){
  // Firebird. Mirrored vanes close on the downbeat and fan out during sustain.
  vec2 u=turn2(m,-.15*sin(t*2.)-.19*punch);
  for(int j=0;j<11;j++){
   float f=float(j)/10.;
   vec2 root=vec2(.063,-.27+.36*f);
   vec2 tip=vec2(.5+.82*f,-.62+1.31*f+.093*sin(6.*f+t*3.));
   float along=clamp((u.x-root.x)/(tip.x-root.x),0.,1.);
   float vane=cable(u-vec2(0.,.18*sin(along*3.14159)),root,tip);
   col+=mix(c,h,f)*(.19*exp(-vane*16.)+neonLine(vane,.004));
  }
  col+=ice*neonLine(x-.09+.16*abs(y+.18),.01)*step(-.73,y)*step(y,.33);
  col+=e*neonLine(length(p-vec2(0.,.394))-.094,.01);
 }else if(k<12.5){
  // Ink bloom. Uneven interference fringes in a breathing glass membrane.
  float petals=.31+.08*cos(7.*a+t)+.055*sin(5.*a-2.*t)+.05*punch;
  float s=r+.06*sin(8.*p.x+t*1.8)*cos(y*9.-t);
  float shell=s-petals;
  float silk=.5+.5*cos(57.*shell+4.*sin(16.*s+4.*a-t)+t*4.);
  float edge=.29+.074*cos(3.*a-t);
  col+=mix(h,c,silk)*(.073+.71*pow(silk,3.))*smoothstep(-.25,-.065,shell)*(1.-smoothstep(.18,edge,shell));
  col+=ice*(neonLine(shell,.004)+.66*traceLine(shell-edge,.005));
  col+=e*.31*exp(-abs(shell+.11)*13.);
 }else if(k<13.5){
  // Test card. Curved phosphor CRT, horizontal tearing and a rolling vectorscope.
  float glass=housing(p,vec2(1.04,.688),.166);
  col+=c*neonLine(glass,.009)+e*traceLine(glass+.047,.007);
  vec2 u=p*(1.+.15*r*r);
  u.x+=.081*pow(.5+.5*cos(y*8.-t*4.),15.)*sin(y*317.+t*5.);
  float lineA=u.y-.31*sin(u.x*9.+t*6.)*sin(u.x*3.-t);
  float osc=length(u*vec2(.87,1.27))-.45-.12*cos(3.*atan(u.y,u.x+.00001)+t*3.)-.05*punch;
  float scan=.81+.19*cos(320.*y+t);
  vec3 crt=vec3(neonLine(lineA+.016,.006),neonLine(lineA,.008),neonLine(lineA-.016,.006));
  float tile=min(abs(fract(u.x*6.)-.5),abs(fract(u.y*6.)-.5));
  col+=scan*(crt+h*neonLine(osc,.008)+c*.14*traceLine(tile,.013)+e*.23*exp(-abs(fract(y*.6-t*.31)-.5)*16.))*(1.-smoothstep(-.11,-.078,glass));
  col+=ice*traceLine(length(vec2(x-1.19,abs(y)-.14))-.082,.01);
 }else if(k<14.5){
  // Iris vault. A mechanical spiral aperture receding into a black centre.
  float depth=log(r+.045);
  float twist=a+depth*.72+.21*sin(t+depth*3.)+t*.42;
  float blade=fract(twist*1.90986);
  float slot=abs(fract(depth*2.58-t*.72+.47*blade)-.5);
  float opening=.13+.09*(1.-punch)+.035*sin(t*2.);
  float mask=smoothstep(opening,opening+.009,r)*(1.-smoothstep(.68,1.43,r));
  col+=mask*mix(c,h,blade)*(.12+.35*blade*blade+traceLine(slot,.023)+.53*traceLine(blade-.04,.015));
  col+=ice*neonLine(r-opening,.008)+e*.4*exp(-abs(r-opening)*16.);
 }else if(k<15.5){
  // Night moth. Wing lobes with branching veins and moving eyespots.
  vec2 u=m;u.x*=1.06+.16*sin(2.8*t)-.15*punch;
  float aa=atan(u.y+.074,u.x+.00001);
  float rr=length(u+vec2(0.,.074));
  float span=.72+.34*cos(5.*aa-2.)+.11*cos(9.*aa-3.);
  float shape=max(rr-span,.042-u.x);
  float vein=abs(sin(15.*aa+.54*sin(11.*rr+t)));
  float spot=length(turn2(u-vec2(.623,.247),-.4)*vec2(.87,1.28));
  col+=mix(h,c,smoothstep(.14,.91,rr))*(.117+.48*traceLine(vein,.054)+.13*cos(39.*rr-3.*t))*(1.-smoothstep(-.006,.0,shape));
  col+=e*neonLine(shape,.005)*smoothstep(.02,.08,u.x);
  col+=ice*neonLine(spot-.113-.014*sin(t*3.),.005)+h*exp(-spot*22.);
  col+=c*neonLine(length(p*vec2(6.,.91))-.377,.01);
  col+=ice*traceLine(cable(m,vec2(0.,.32),vec2(.227,.629)),.006);
 }else if(k<16.5){
  // Orbital koi. Two comma-shaped bodies chase each other around the current.
  vec2 v=turn2(p,t*.78);
  for(int j=0;j<2;j++){
   v=-v;
   vec3 dye=j==0?c:h;
   vec2 u=v-vec2(0.,.443);
   float along=clamp((u.x+.55)/.86,0.,1.);
   u.y+=.32*u.x*u.x+.104*sin(u.x*8.-4.*t)*(1.-along);
   float body=abs(u.y)-.144*sqrt(max(0.,sin(3.14159*along)))*(.33+along);
   body=max(body,max(u.x-.31,-.55-u.x));
   float tail=cable(vec2(u.x,abs(u.y)),vec2(-.535,0.),vec2(-.736,.138+punch*.069));
   float pattern=.5+.5*sin(26.*u.x+8.*sin(u.y*9.+u.x*6.)+t);
   col+=mix(dye,ice,pattern)*(.18+.46*pattern)*(1.-smoothstep(-.01,.001,body));
   col+=dye*(neonLine(body,.006)+neonLine(tail,.008));
   col*=smoothstep(.015,.031,length(u-vec2(.184,.029)));
  }
  col+=e*traceLine(fract(8.*r-.69*t)-.5,.012)*(.21+.12*sin(a*4.+t));
 }else if(k<17.5){
  // Sampler. Pads chase a 16-step sequence while patch leads bounce above it.
  vec2 q=p*vec2(4.,4.)+vec2(4.,2.4);
  vec2 cell=floor(q);
  float address=cell.x+cell.y*8.;
  float tick=mod(floor(t*11.5749),32.);
  float beatPad=exp(-mod(tick-address+32.,32.)*.56);
  float within=step(0.,min(cell.x,cell.y))*step(cell.x,7.)*step(cell.y,3.);
  float pad=housing(fract(q)-.5,vec2(.397),.127);
  col+=within*mix(c,h,fract(address*.618))*(.15+.76*beatPad+.26*punch)*(traceLine(pad,.029)+.62*(1.-smoothstep(-.054,.0,pad)));
  for(int j=0;j<3;j++){
   float f=float(j);
   float cord=y-.46-.086*f-.096*sin(x*7.+t*2.+f);
   col+=mix(h,e,.5*f)*neonLine(cord,.004)*(1.-smoothstep(.91,1.,x));
  }
  col+=ice*neonLine(housing(p,vec2(1.084,.724),.08),.005);
 }else if(k<18.5){
  // Accretion. A lensing star bends the far side of its disk over the horizon.
  vec2 u=turn2(p,.19+.12*sin(t*.66));
  float mass=.29+.055*punch;
  float mag=length(u);
  float warp=.36*exp(-u.x*u.x*8.);
  float seam=abs(u.y+.012)-warp;
  float bands=seam+.012*sin(18.*u.x+7.*t);
  float threads=.5+.5*cos(bands*157.+7.*sin(u.x*4.-t)+3.*t);
  float gate=smoothstep(mass,mass+.016,mag);
  col+=mix(c,h,.5+.5*sin(7.*u.x-t*4.))*(.56+.78*threads)*exp(-abs(bands)*15.)*gate;
  col+=ice*neonLine(mag-mass,.006)+e*.56*exp(-abs(mag-mass)*10.)*gate;
  col+=mix(e,ice,threads)*neonLine(u.y+.086+.058*cos(5.*u.x-t),.004)*exp(-abs(u.x)*.79);
  vec2 starcell=fract(vec2(17.*a,log(mag+.1)*9.-t))-.5;
  col+=c*exp(-length(starcell)*36.)*smoothstep(.43,.84,mag);
 }else{
  // Leviathan. A central luminous skull with undulating paired tentacles.
  float skull=length(vec2(p.x,(y-.264)*.89))-.373;
  float jaw=max(skull,-y+.05);
  float brow=length(turn2(m-vec2(.169,.178),-.4)*vec2(.77,1.46));
  col+=mix(c,h,.5+.5*cos(38.*skull-t*3.))*.43*(1.-smoothstep(-.026,0.,jaw));
  col+=e*neonLine(jaw,.006)+ice*neonLine(brow-.078,.01);
  col*=smoothstep(.044,.063,brow);
  for(int j=0;j<5;j++){
   float f=float(j);
   float s=clamp((x-.103-.046*f)/(.39+.173*f),0.,1.);
   float tentacle=.043-.104*f*s-.32*sin(3.14159*s)+s*.21*sin(8.*s+t*2.+f);
   float d=abs(y-tentacle)-(.032+.017*punch)*(1.-s);
   float edge=smoothstep(.0,.035,s)*(1.-smoothstep(.86,1.,s));
   col+=mix(h,c,f*.25)*edge*(neonLine(d,.003)+.28*exp(-abs(d)*21.));
   col+=ice*edge*traceLine(d,.004)*pow(.5+.5*cos(72.*s-t*5.),8.);
  }
 }
 return col;
}
vec3 concertPrint(vec2 p,float kind,float t,float thump,vec3 c,vec3 h,vec3 e){
 vec3 milk=mix(h,vec3(1.),.84);
 vec3 col=vec3(0.);
 float x=abs(p.x);
 if(kind<.5){
  // Undertow. A translucent bell contracting above a comb of drifting silk.
  float breath=sin(t*1.6);
  vec2 u=p-vec2(.075*sin(t),.20+.044*breath);
  u.x*=1.+.09*breath-.09*thump;
  float theta=atan(u.x,max(.001,u.y+.11));
  float ribs=cos(theta*17.+sin(t*2.+u.y*9.));
  float rim=length(vec2(u.x,u.y*1.26))-.515-.013*ribs;
  float skirt=u.y+.072+.039*cos(u.x*38.+t*2.);
  float cap=max(rim,-skirt);
  float body=1.-smoothstep(-.01,.006,cap);
  float pulse=.5+.5*cos(43.*rim+3.*t);
  col+=body*mix(h,c,smoothstep(-.46,0.,rim))*(.08+.24*pulse+.42*pow(.5+.5*ribs,4.));
  col+=milk*lineLit(cap,.007)+c*.72*exp(-abs(cap)*17.);
  float depth=clamp(-skirt,0.,1.1);
  for(int j=0;j<9;j++){
   float strand=float(j)-4.;
   float trail=(.09+.053*depth)*strand+.105*sin(depth*6.+t+strand*.68)*depth;
   float d=abs(u.x-trail-.028*cos(depth*15.+t*2.+strand));
   float along=depth*30.+t*5.+strand*3.;
   float veil=(1.-smoothstep(.62+.11*cos(strand),1.07,depth))*(1.-smoothstep(-.09,.065,skirt));
   col+=mix(c,h,.5+.5*sin(along*.13))*veil*(.16*exp(-d*26.)+lineLit(d,.003+.008*pow(.5+.5*sin(along),6.)));
  }
  vec2 w=vec2(x,p.y)+vec2(.06*sin(t+p.y*7.),-t*.1);
  float bubble=length(fract(w*vec2(6.,4.))-.5);
  col+=e*lineLit(bubble-.05,.009)*smoothstep(.54,.98,x)*(.35+.28*sin(x*6.+p.y*4.+t));
 }else if(kind<1.5){
  // Rewind. Counter-rotating machined hubs with a dancing magnetic ribbon.
  vec2 u=vec2(x-.72,p.y-.07);
  float a=atan(u.y,u.x+.00001)-t*2.;
  float r=length(u);
  float spool=.347+.046*sign(p.x)*sin(t*.53);
  float metal=pow(.5+.5*cos(a*2.+r*7.),4.);
  float reel=1.-smoothstep(.444,.45,r);
  float slot=length(vec2(r-.285,.14*sin(a*3.)));
  col+=c*(.032+.13*metal)*reel;
  col+=mix(c,e,metal)*(.23+.7*metal)*lineLit(r-.414,.023);
  col+=h*(.21+.66*metal)*lineLit(r-spool,.007);
  col+=milk*(lineLit(r-.449,.003)+lineLit(r-.165,.007)+lineLit(r-.096-.013*smoothstep(-.1,.1,sin(6.*a)),.009));
  col+=mix(h,milk,metal)*lineLit(slot-.064,.009);
  col+=h*.34*exp(-abs(r-.45)*18.);
  float wire=p.y+.535-.077*sin(x*8.-t*3.)*sin(x*4.6);
  float guide=max(x-1.15,abs(p.y+.536)-.13);
  col+=mix(e,milk,.4)*lineLit(guide,.004)+h*lineLit(wire,.006)*(1.-smoothstep(1.,1.22,x));
  vec2 bars=vec2(x-.023,p.y-.07);
  float meter=abs(bars.y)-.062-(.09+.083*sin(floor(bars.x*25.)*2.+t*6.))*(1.+thump);
  col+=mix(h,c,x*4.)*(1.-smoothstep(.2,.21,x))*(1.-smoothstep(-.01,.01,meter))*smoothstep(.16,.28,abs(fract(bars.x*25.)-.5));
  float shell=max(x-1.32,abs(p.y)-.746);
  col+=c*(lineLit(shell,.006)+.38*lineLit(shell+.04,.004));
  col*=.88+.12*sin(p.y*340.+t*3.);
 }else if(kind<2.5){
  // Parallax triangular gates, with a liquid iris suspended at the focus.
  vec2 u=p+vec2(0.,.13);
  float tri=max(-u.y,.866025*x+.5*u.y);
  for(int i=0;i<5;i++){
   float slide=fract((float(i)+t*.52)/5.);
   float d=tri-.29-.87*slide*slide;
   col+=mix(c,h,slide)*(lineLit(d,.006+.008*slide)+.24*exp(-abs(d)*38.))*sin(slide*3.141593);
  }
  float r=length(u);
  float a=atan(u.y,u.x+.00001);
  float iris=.5+.5*cos(59.*a+3.*sin(5.*a+t*2.)+r*17.);
  float pupil=.105-.043*thump+.009*sin(t*3.);
  float eye=length(u*vec2(.87,1.+x*2.))-.295;
  col+=mix(e,milk,iris)*(.32+.55*iris)*smoothstep(pupil,pupil+.009,r)*(1.-smoothstep(.20,.21,r));
  col+=h*exp(-abs(r-pupil)*46.)+milk*lineLit(eye,.009)+c*.36*exp(-abs(eye)*22.);
  col+=milk*.89*(1.-smoothstep(.016,.03,length(u-vec2(.069,.084))));
 }else{
  // Totem. Mirrored metallic horns, rippling cheek plates and slanted eyes.
  vec2 u=vec2(x,p.y);
  float s=.056*sin(t*2.+u.y*8.);
  float cheek=length((u-vec2(.13+s,.145))*vec2(1.17,.77))+.22*cos(5.*x-3.*u.y+t*.55);
  float band=sin(cheek*47.-t*3.);
  float jaw=max(x-.38-.32*u.y,-u.y-.77+.63*x);
  float shell=max(min(jaw,cheek-.42),u.y-.48+.12*cos(8.*x));
  col+=mix(c,h,band*.5+.5)*(.07+.53*pow(.5+.5*band,4.))*(1.-smoothstep(-.03,0.,shell));
  col+=e*lineLit(shell,.007);
  float spike=u.y-.048-.36*sqrt(abs(x-.35))-.22*sin(4.*x-1.8+t*.29);
  col+=mix(c,milk,.5)*lineLit(spike,.01)*smoothstep(.3,.6,x)*(1.-smoothstep(1.18,1.55,x));
  vec2 eye=turn2(u-vec2(.255,.042),-.42);
  float slit=abs(eye.y)+eye.x*eye.x*2.1-.083-.025*thump;
  col=mix(col,milk,1.-smoothstep(-.012,.003,slit));
  col+=h*.67*exp(-abs(slit)*18.);
  col*=smoothstep(.025,.039,length(eye*vec2(1.8,.48)));
  col+=milk*lineLit(x-.065-.16*(p.y+.6),.006)*(1.-smoothstep(.15,.23,abs(p.y+.42)));
 }
 return col;
}
// Red Rocks. A four-driver stack, split radial shutters, hot coils, a
// stepped equalizer, tape transport and crossing ice beams. One cycle = 16 beats.
vec3 rrDriver(vec2 p,float t,float thump,vec3 c,vec3 h){
 float r=length(p),a=atan(p.y,p.x+.0001);
 float sectors=.5+.5*cos(12.*a-4.*t);
 float metal=pow(.5+.5*cos(2.*a+t+.9*r),5.);
 float groove=.5+.5*cos(r*123.);
 float cone=r*(1.-.072*thump);
 vec3 rim=mix(c,h,step(.55,sectors));
 vec3 col=c*(.025+.16*metal+.045*groove)*(1.-smoothstep(.74,.89,r));
 col+=mix(c,vec3(1.),.52)*(.15+.85*metal)*neonLine(cone-.34,.021);
 col+=c*(.14+.57*thump)*neonLine(cone-.61,.012);
 col+=c*(.47+.51*groove)*traceLine(r-.763,.059);
 col+=rim*(.38+sectors)*neonLine(r-.93,.038)*step(.09,fract(a*5.72958));
 col+=vec3(.84,.92,1.)*traceLine(r-1.,.007)*step(.84,metal);
 col+=h*(.2+.54*metal)*smoothstep(.82,.88,r)*(1.-smoothstep(.94,.98,r))*step(.83,sectors);
 col+=c*(.039+.72*metal)*smoothstep(.17,.28,r)*(1.-smoothstep(.29,.31,r));
 return col;
}
vec3 rocksWall(vec2 p,float id,float t,float kick,vec3 hues){
 vec3 c=stageHue(hues.x),h=stageHue(hues.y),e=stageHue(hues.z);
 vec3 ice=vec3(.82,.96,1.);
 float x=abs(p.x),y=abs(p.y),r=length(p),a=atan(p.y,p.x+.0001);
 float bassHit=max(kick,pow(.5+.5*cos(t*16.),6.));
 vec3 col=c*.003;
 if(id<.5){
  vec2 q=vec2(x-.851,p.y);
  col+=rrDriver((q+vec2(0.,.295))/.49,t,bassHit,c,h);
  col+=rrDriver((q-vec2(0.,.548))/.304,-t,bassHit,h,c);
  float lane=floor((p.x+.33)/.132);
  float meter=.52+.15*sin(lane*2.7+6.*t)+.14*cos(4.*t-lane)+.16*bassHit;
  vec2 led=fract(vec2((p.x+.33)/.132,p.y*17.))-.5;
  float cell=1.-smoothstep(.31,.41,boxArc(led));
  col+=mix(h,ice,.53*y)*cell*(.06+step(y,meter))*step(x,.326);
  col+=h*neonLine(y-.88,.008)*step(x,.48);
  col+=c*neonLine(abs(y-.38)-.27,.006)*smoothstep(1.29,1.58,x);
 }else if(id<1.5){
  float stripe=sin(22.*a+2.*t+.5*sin(5.*r-4.*t));
  float shutter=fract(r*1.85-t*.95492966);
  col+=mix(c,h,step(0.,stripe))*smoothstep(.17,.55,abs(stripe))*(.045+.61*pow(shutter,5.))*smoothstep(.2,.8,r);
  vec2 q=vec2(x-.68,p.y);
  float ring=length(q);
  col*=smoothstep(.47,.52,ring);
  col+=rrDriver(q/.49,t,bassHit,h,c);
  float rails=abs(x-.067)-.046;
  col+=ice*neonLine(rails,.008)*step(y,.648);
  col+=mix(c,h,step(0.,p.x))*(1.-smoothstep(.03,.045,abs(x-.067)))*step(y,.64)*(.52+.4*cos(p.y*36.-t*12.));
  col+=ice*traceLine(abs(r-.81)-.21,.006)*step(.89,abs(stripe));
 }else if(id<2.5){
  vec2 q=vec2(x-.78,p.y);
  float radial=length(q),theta=atan(q.y,q.x+.0001);
  float coil=radial+.047*sin(theta*8.+t*6.+radial*9.)+.035*sin(theta*13.-4.*t);
  float band=fract(coil*5.-t*.95492966);
  col+=mix(c,h,pow(band,5.))*(.15+.85*band)*smoothstep(.16,.42,radial)*(1.-smoothstep(.49,.81,radial));
  col+=h*neonLine(coil-.49-.055*bassHit,.009);
  col+=c*neonLine(radial-.193-.023*bassHit,.025);
  vec2 spark=vec2(p.x*93.,p.y*6.-t*1.9098593);
  float seed=fract(sin(floor(spark.x)*73.)*597.34);
  float emb=length((fract(spark+seed)-.5)*vec2(1.,.55));
  col+=h*step(.7,seed)*(1.-smoothstep(.02,.135,emb))*smoothstep(.4,1.,radial);
  col+=c*neonLine(abs(x-.085)-.045,.015)*step(y,.81);
  col+=e*exp(-y*8.)*(.19+bassHit*.44);
 }else if(id<3.5){
  vec2 q=abs(turn2(p,.18*sin(t)));
  float d=max(q.x*.81+q.y*.56,q.y*1.24);
  float depth=log(.1+d)*3.-t*1.27323954;
  float ring=fract(depth);
  float tooth=fract(18.*a/3.141593);
  col+=mix(c,h,.5+.5*cos(floor(depth)*1.570796))*pow(ring,5.)*step(.13,tooth)*smoothstep(.15,.54,d);
  col+=e*traceLine(ring-.26,.012)*step(.68,tooth)*smoothstep(.3,.5,d);
  float level=.17+.075*sin(floor(x*22.)*2.+t*6.)+.11*bassHit;
  vec2 square=fract(p*vec2(22.,26.))-.5;
  col+=mix(h,ice,y*1.7)*step(y,level)*step(x,.56)*(1.-smoothstep(.29,.43,boxArc(square)));
  col+=c*neonLine(d-.63,.009);
 }else if(id<4.5){
  vec2 q=vec2(x-.574,p.y-.06);
  float rim=length(q);
  float drum=.35+.053*sin(t)*sign(p.x);
  col+=c*(.06+.29*pow(.5+.5*cos(132.*rim),4.))*step(rim,drum);
  col+=h*neonLine(rim-drum,.018);
  col+=c*neonLine(rim-.491,.008);
  float gear=cos(6.*atan(q.y,q.x+.0001)+sign(p.x)*12.*t);
  col+=mix(h,e,.45)*step(.57,gear)*step(.103,rim)*step(rim,.23);
  col+=ice*neonLine(rim-.092,.011);
  col+=e*neonLine(p.y+.475-.022*cos(p.x*22.)*bassHit,.005)*step(x,.97);
  vec2 cut=abs(p-vec2(0.,.012))-vec2(1.24,.52);
  float frame=length(max(cut,vec2(0.)))+min(max(cut.x,cut.y),0.)-.114;
  col+=h*neonLine(frame,.011)+c*traceLine(frame-.055,.012)*step(.4,fract(13.*x+2.*t/3.141593));
  col+=e*step(x,.25)*step(y,.115)*step(.54,fract(18.*x+t*.63661977))*.65;
  col+=mix(h,c,.5+.5*sin(7.*x+t))*exp(-abs(frame)*4.)*.12;
 }else{
  float slope=.54+.26*sin(2.*t);
  for(int j=0;j<2;j++){
   float hand=float(j)*2.-1.;
   float grid=p.y+hand*p.x*slope+.18*sin(2.*t);
   float d=abs(fract(grid*3.5+.5)-.5)/3.5;
   float chase=pow(.5+.5*cos(floor(grid*3.5+.5)*1.3-4.*t),3.);
   col+=mix(c,ice,chase)*neonLine(d,.005+.004*bassHit)*(.22+.94*chase)*exp(-.65*x);
  }
  col+=h*exp(-r*2.)*(.23+.42*bassHit);
  col+=ice*neonLine(abs(x-.79)-.62,.009)*step(y,.83)*(.27+.49*bassHit);
 }
 float chase=.5+.5*cos(floor(x*20.)*.64-6.*t);
 col+=mix(c,h,chase)*neonLine(y-.934,.008)*step(.23,fract(x*20.))*(.18+.72*chase);
 col+=ice*neonLine(r-.19-1.4*(1.-kick),.012)*kick*.55;
 return col*(.93+.07*cos(322.*p.y))*(1.-smoothstep(2.18,2.65,x));
}
// A rising phrase closes around the subject. The four families share the
// same aperture but move in different directions as the arrangement develops.
vec3 gatherLight(vec2 p,float clockPhase,float variant,float amount,vec3 c,vec3 h){
 float r=max(.001,length(p));
 float angle=atan(p.y,p.x+.0001);
 float family=mod(variant,4.);
 float windup=clockPhase*.74+amount*amount*6.283185;
 float focus=1.13-.98*amount;
 float rim=r-focus;
 float depth=r;
 float line=0.;
 float detail=0.;
 float tint=.5;
 if(family<.5){
  // Elastic membrane with braided harmonics.
  float lobe=sin(6.*angle+windup+sin(3.*angle-windup)*1.4);
  depth+=lobe*.09;
  line=rim+.13*lobe*(1.-amount*.8);
  detail=sin(11.*angle-4.*r+windup*2.);
  tint=.5+.5*lobe;
 }else if(family<1.5){
  // Two opposed banks of graphite shutters and a moving waveform.
  float strip=floor(p.x*23.);
  float teeth=sin(strip*.68+windup*2.)*.11+.047*cos(strip*1.8-windup);
  depth=abs(p.y)+.23*abs(p.x);
  line=depth-.65*focus-teeth;
  detail=sin(p.x*144.5);
  tint=.5+.5*cos(strip*.3-windup);
 }else if(family<2.5){
  // Nested cut crystal, with a counter-rotating inner facet.
  vec2 facet=abs(turn2(p,windup*.22-.4*log(.12+r)));
  depth=max(facet.x,facet.y)+.23*min(facet.x,facet.y);
  line=depth-focus;
  detail=sin(8.*angle+windup-r*7.);
  tint=smoothstep(-.08,.08,facet.x-facet.y);
 }else{
  // A double helix pulling the edges into a central vortex.
  float coil=angle*2.+4.5*log(.04+r)+windup;
  depth=r+.13*cos(coil);
  line=rim+.18*cos(coil);
  detail=cos(coil*4.-windup);
  tint=.5+.5*sin(coil);
 }
 float ribs=abs(fract(depth*3.+windup*.37)-.5);
 float threads=exp(-ribs*21.)*smoothstep(-.09,.24,line);
 float dust=pow(.5+.5*detail,4.)*exp(-abs(line)*3.);
 vec3 pigment=mix(c,h,tint);
 return pigment*(threads*.52+dust*.54+exp(-abs(line)*14.)*.6)
       +mix(pigment,vec3(1.),.6)*edgeGlow(line,.008);
}
vec3 venueField(vec2 p,float mode,float t,vec3 cold,vec3 hot,float kick,vec4 cue,vec3 hues,float tension){
 if(cue.z>=22. && cue.z<28.)return rocksWall(p,cue.z-22.,t,kick,hues);
 if(cue.x<0. || cue.z<.5)return lightField(p,mode,t,cold,hot,kick);
 float id=cue.x;
 float v=cue.y;
 float sense=mod(v,2.)<.5?1.:-1.;
 float speed=1.+mod(v,4.)*.16;
 float a=atan(p.y,p.x+.00001);
 float r=max(.001,length(p));
 float x=abs(p.x);
 float y=abs(p.y);
 float age=max(0.,cue.w);
 float activeDrop=step(0.,cue.w);
 float rush=activeDrop*(1.-exp(-age*1.8));
 float beatWave=activeDrop*pow(.5+.5*cos(age*3.141593),5.);
 float phase=t*speed*sense+v*1.54;
 vec3 c=stageHue(hues.x);
 vec3 h=stageHue(hues.y);
 vec3 e=stageHue(hues.z);
 vec3 ice=mix(c,vec3(1.),.7);
 vec3 art=vec3(0.);
 vec2 q=p;
 float coverage=.6;
 // Motion shapes are continuous even as the projection changes on a downbeat.
 if(id<.5){
  // Aurora. Layered pleated curtains with a bright leading edge.
  for(int j=0;j<3;j++){
   float k=float(j);
   float z=p.y-.32*sin(p.x*2.6+phase+k*.48)-.14*cos(p.x*5.-phase*.7)-k*.14+.32;
   float ribbon=pow(.5+.5*sin(p.x*112.+12.*sin(p.x*6.+phase)+z*2.),3.);
   art+=mix(c,h,k*.47)*(haloEdge(z,48.)*.63+haloEdge(z,4.)*(.12+ribbon*.42)*smoothstep(-.07,.1,z));
  }
  q.y+=.09*sin(phase+p.x*2.);
 }else if(id<1.5){
  // Hangar. Runway gates in perspective with paired speed lines.
  vec2 u=turn2(p,.13*sin(phase*.39));
  float s=max(.02,boxArc(u*vec2(.59,1.)));
  float lane=abs(fract(log(s)*1.8-phase*.7-rush)-.5);
  float rail=abs(abs(u.y)-abs(u.x)*.59);
  art+=mix(c,h,smoothstep(.28,1.,s))*(edgeGlow(lane,.022)+.7*edgeGlow(rail,.008))*smoothstep(.1,.37,s);
  art+=e*edgeGlow(abs(u.y)-.24*abs(u.x),.003);
  q=turn2(p,.13*sin(phase*.39));
 }else if(id<2.5){
  // Panorama. A receding mountain range of spectral scans.
  for(int j=0;j<5;j++){
   float k=float(j);
   float z=x*4.+sin(k+phase*.4);
   float ridge=.23*sin(z+phase*.43)+.13*cos(2.1*z-phase)+.035*sin(9.*z+k+phase);
   float d=p.y-ridge*(1.+kick*.75)+.135*k-.15;
   art+=mix(c,h,k*.24)*(.52*edgeGlow(d,.005)+.09*haloEdge(d,7.))*smoothstep(.2,.92,x);
  }
  art+=ice*edgeGlow(p.y+.48,.004)*smoothstep(.58,1.25,x);
 }else if(id<3.5){
  // Finger Club. Living iris with fine radial fibres under an almond aperture.
  float lid=.76*(1.-pow(min(x*.66,1.),1.55));
  float iris=.48+.05*sin(phase)+.14*kick;
  float fibre=pow(.5+.5*cos(a*(48.+v*2.)+sin(a*17.+phase)*2.+r*7.),4.);
  float shape=1.-smoothstep(lid-.045,lid+.005,y);
  art+=shape*mix(c,h,.5+.5*sin(a*7.+phase))*(.21+fibre)*haloEdge(r-iris,6.);
  float pupil=length(p*vec2(1.+mod(v,3.)*.83,1.))-.47*iris;
  art+=ice*edgeGlow(pupil,.009)+h*edgeGlow(r-iris,.006);
  art+=e*edgeGlow(r-iris*(.8+.09*cos(a*(v+4.)+phase)),.002);
  art+=mix(h,c,x*.55)*edgeGlow(y-lid,.012)*(1.-smoothstep(1.35,1.55,x));
  coverage=.08+.56*smoothstep(.05,.7,r);
 }else if(id<4.5){
  // Shrine. Sun disc, eclipsing steps and flared temple eaves.
  float disc=length(p-vec2(0.,.13));
  float lines=abs(fract((p.y+.03*sin(phase))*12.)-.5);
  art+=mix(h,c,smoothstep(-.6,.6,p.y))*(1.-smoothstep(.54,.57,disc))*(.13+.65*edgeGlow(lines,.09));
  art+=ice*edgeGlow(disc-.59,.006);
  float tier=abs(fract((p.y-.19*pow(x,1.6)+.045*sin(phase))*4.)-.5);
  art+=e*edgeGlow(tier,.018)*smoothstep(.58,.94,x);
 }else if(id<5.5){
  // Circular arena. A segmented radial equalizer chasing around a sunburst.
  float spoke=floor(a*15.28);
  float radius=.57+.12*sin(spoke*.41+phase*2.)+.26*beatWave;
  float mask=step(.16,fract(a*15.28));
  art+=mix(c,h,.5+.5*sin(spoke*.39+phase))*mask*(.45*haloEdge(r-radius,7.)+edgeGlow(r-radius,.019));
  art+=ice*edgeGlow(r-.87-.04*sin(a*12.+phase*3.),.003);
  q=turn2(p,phase*.14);
 }else if(id<6.5){
  // Fossil. Interlocking ribs sweep up a curved spine.
  float spine=p.y-.15*sin(x*3.-phase);
  float bone=x+.38*spine*spine+.09*sin(spine*4.-phase);
  float segments=abs(fract(bone*4.-phase*.23)-.5);
  art+=mix(c,h,smoothstep(0.,.85,abs(spine)))*edgeGlow(segments,.045)*smoothstep(.29,.78,x)*(1.-smoothstep(.65,1.,abs(spine)));
  art+=ice*.64*edgeGlow(spine,.012)*smoothstep(.21,.5,x);
  q.y+=.08*sin(x*3.-phase);
 }else if(id<7.5){
  // Portal. Gravitational lens with a corkscrew star tunnel.
  float twist=a-log(.12+r)*2.7+phase;
  float streak=abs(fract(twist*3.82)-.5);
  float lane=fract(log(.012+r)*1.85-phase*.85);
  art+=mix(c,h,lane)*edgeGlow(streak,.014)*(.22+.78*lane)*smoothstep(.22,.45,r);
  art+=ice*edgeGlow(r-.34-.15*kick,.008);
  q=turn2(p,sense*.44/(.42+r)+phase*.22);
 }else if(id<8.5){
  // Cathedral. Stained glass, lobed arches and a rotating rosette.
  float petals=6.+mod(v,4.)*2.;
  float facet=cos(a*petals+phase*.51);
  float d=r-.63-.17*facet;
  art+=mix(c,h,.5+.5*facet)*(edgeGlow(d,.012)+.34*haloEdge(d,8.));
  art+=ice*edgeGlow(r-.59+.16*facet,.004);
  art+=e*edgeGlow(x-.92+.59*pow(max(0.,p.y+.03),1.65),.013);
  q=turn2(p,phase*.09);
 }else if(id<9.5){
  // Warehouse. Parallax rail lattice, running molten seams.
  vec2 uv=vec2(x*.71,p.y+.07*sin(phase+x*4.));
  uv.x+=abs(uv.y)*.44;
  vec2 cell=abs(fract(uv*vec2(5.,4.)+vec2(phase*.24,0.))-.5);
  float grid=min(cell.x,cell.y);
  float trace=pow(.5+.5*cos(x*8.+p.y*5.-phase*3.),4.);
  art+=mix(h,c,trace)*edgeGlow(grid,.016)*(.19+trace)*smoothstep(.3,.81,x);
  art+=ice*edgeGlow(y-.72+.08*sin(x*6.+phase),.002);
 }else if(id<10.5){
  // Prism. Refracted triangular light folded into a crystal.
  vec2 u=turn2(p,.27*sin(phase));
  float tri=max(-u.y,.866*abs(u.x)+.5*u.y);
  float planes=abs(fract(tri*4.6-phase*.39)-.5);
  art+=mix(c,h,.5+.5*sin(a*3.+phase))*edgeGlow(planes,.025)*smoothstep(.12,.38,tri);
  art+=ice*edgeGlow(tri-.45-.09*kick,.008);
  q.x=abs(q.x);
 }else if(id<11.5){
  // Bunker. A bank of rotating octagonal blast doors.
  vec2 u=abs(turn2(p,phase*.21));
  float bolt=max(max(u.x,u.y),.7071*(u.x+u.y));
  float band=abs(fract(bolt*4.-phase*.34)-.5);
  float tooth=smoothstep(-.4,-.17,sin(a*16.+phase*2.));
  art+=mix(h,c,tooth)*edgeGlow(band,.052)*(.19+.81*tooth)*smoothstep(.22,.43,r);
  art+=ice*edgeGlow(bolt-.69,.01);
 }else{
  // Halo. A solar corona combed by the magnetic field.
  float flare=sin(19.*a+sin(7.*a+phase)*4.+phase);
  float surface=.66+.04*flare+.055*cos(a*8.-phase)+.08*beatWave;
  art+=mix(c,h,.5+.5*flare)*(edgeGlow(r-surface,.009)+.69*haloEdge(r-surface,10.));
  art+=ice*edgeGlow(r-.56,.007);
  art+=e*haloEdge(r-surface-.13,5.)*pow(.5+.5*sin(42.*a+phase*2.+r*9.),6.)*.47;
 }
 // Project the song motif through the venue. The drop's first beat radiates
 // from the centre, then the light breaks up into moving constellations.
 float drift=activeDrop*.06*sin(age*1.570796);
 q=turn2(q,drift*sense);
 vec3 base=lightField(q,mode,t,c,h,kick);
 if(activeDrop>.5 || cue.z>1.5){
  float printId=cue.z>1.5?cue.z-2.:mod(v,4.);
  // Both the subject and its secondary animation follow deck time.
  float stamp=t*.88+sense*.18+id*.251;
  // Drive the side panels with a second, slower rhythm. Keep the subject
  // clear in the centre even on a narrow camera and at maximum intensity.
  float family=mod(printId,4.);
  float chapter=sin(age*.785398+id);
  float travel=stamp+activeDrop*(.13*chapter+.22*sin(age*1.5708));
  vec3 surround=vec3(0.);
  if(family<.5){
   vec2 uv=vec2(x,y);
   for(int j=0;j<3;j++){
    uv+=.154*sin(uv.yx*(3.+float(j))+vec2(travel,-travel)+printId);
    float caustic=abs(sin(9.*uv.x+sin(8.*uv.y)+travel));
    surround+=mix(c,e,float(j)*.5)*exp(-caustic*6.)*.58;
   }
  }else if(family<1.5){
   float strip=floor(x*26.);
   float vu=.24+.24*sin(strip*.38-travel*3.)+.21*cos(strip*1.35+travel*2.);
   float cells=boxArc(fract(p*vec2(26.,17.))-.5);
   surround=mix(h,c,abs(y))*(1.-smoothstep(.28,.41,cells))*(1.-smoothstep(vu,vu+.06,abs(y)-.21*kick));
   surround+=e*neonLine(y-.12*sin(24.*x+travel)*cos(x*9.-travel),.003);
  }else if(family<2.5){
   vec2 folded=abs(turn2(vec2(x,y),.23*sin(travel)));
   float rail=fract((folded.x+.76*folded.y)*4.5-travel*1.73);
   surround=mix(c,h,rail)*traceLine(rail-.5,.027)+e*pow(rail,6.)*.53;
  }else{
   float spine=abs(y)-.38*sin(6.*x-travel);
   float pinion=fract(6.*x-1.23*spine*spine+travel);
   surround=mix(e,c,smoothstep(-.5,.5,spine))*(traceLine(pinion-.43,.025)+.35*pow(pinion,6.));
  }
  float push=min(1.,kick+.32*beatWave);
  vec3 plate;
  if(printId<3.5)plate=concertPrint(p,printId,stamp,push,c,h,e);
  else plate=bassGallery(p,printId,stamp,push,c,h,e);
  float wings=smoothstep(1.15,1.91,x);
  float sideFade=smoothstep(1.03,1.55,x);
  // The reveal travels away from the attack. Change the wavefront as
  // well as the subject and the colour on each new drop.
  float front=r;
  if(family<.5)front+=.085*sin(a*7.-age*4.);
  else if(family<1.5)front=abs(p.y)*1.6+abs(p.x)*.24;
  else if(family<2.5)front=boxArc(turn2(p,age*.27))+.23*min(x,y);
  else front+=.18*sin(3.*a+age*3.);
  float shock=front-.16-2.32*rush;
  float ripple=(exp(-abs(shock)*20.)+.45*exp(-abs(shock+.16)*32.))*activeDrop*exp(-age*1.35);
  return plate*(1.+.19*beatWave)+base*(.021+.12*wings)+art*(.047+.36*wings)
     +surround*sideFade*(.44+.28*beatWave)+ice*.88*ripple;
 }
 float spoke=abs(fract(a*(9.+v)+phase*.11)-.5);
 float streaks=haloEdge(spoke,25.)*smoothstep(.35,1.,r)*haloEdge(r-.48-rush*1.5,2.7);
 vec3 space=base*coverage+art*(.61+.21*activeDrop+.16*beatWave)+ice*streaks*activeDrop;
 if(tension>.001){
  float pull=smoothstep(0.,1.,tension);
  float iris=1.-smoothstep(.21,1.4,r+pull*.54);
  space*=mix(1.,.22+.66*iris,pull);
  space+=gatherLight(p,phase,v,pull,c,h)*pull;
 }
 return space;
}

float kmField(float id,vec2 p){
 // Four by six signed distance atlas. Both renderers flip the PNG vertically.
 vec2 tile=vec2(mod(id,4.),5.-floor(id*.25));
 vec2 v=p*vec2(.28125,.5)+.5;
 float code=texture(uKeta,vec2(.25,1./6.)*(tile+clamp(v,vec2(.002),vec2(.998)))).r*255.-128.;
 return sign(code)*(min(abs(code),64.)*.125+max(abs(code)-64.,0.)/.875);
}
float kmHash(vec2 p){return fract(sin(dot(p,vec2(12.83,78.71)))*43758.5453);}
float kmLine(float x,float k){return exp(-abs(x)*k);}
vec3 kmSpectrum(float x){return .54+.46*cos(x+vec3(.0,2.1,4.2));}
vec2 kmRot(vec2 p,float a){return vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));}
float kmDashes(float x,float k){return kmLine(fract(x)-.5,k);}
// Positive-inside fields. Keep scene coordinates in units of half the wall height.
// Eight independent kinetic silhouettes, phase-locked to the main 128-beat score.
float kmNeonForm(vec2 z,float id,float t,float h){
 float r=length(z),a=atan(z.y,z.x+.00001),x=z.x,y=z.y;
 float f=0.;
 if(id<16.5){
  vec2 tile=z*4.3;
  float hop=sin(length(floor(tile)+.5)*1.62-t*3.);
  vec2 uv=abs(fract(tile)-.5);
  float square=max(uv.x,uv.y);
  f=.23*(.105+.06*h-abs(square-.24-.135*hop));
 }else if(id<17.5){
  float coil=r*12.-3.*a+2.*t+.73*sin(a*4.+t);
  f=.085*(sin(coil)-.18+.33*cos(7.*a+2.*t));
  f=max(f,.092-r);
 }else if(id<18.5){
  vec2 wing=vec2(abs(x)-.11,y);
  float v=wing.y+.23*cos(wing.x*3.+t);
  float vane=abs(sin(14.*v+wing.x*6.+t*2.));
  f=min(.11*(.69-vane),.55-length(vec2((wing.x-.56)*.67,v)));
  f=max(f,.05-abs(length(z*vec2(1.6,.85))-.31));
 }else if(id<19.5){
  vec2 ship=kmRot(z,.23*sin(t));
  float wave=ship.y+.09*sin(ship.x*4.+t);
  float bubble=length(vec2(ship.x,wave*2.3));
  f=max(.067-abs(bubble-.77),.12-abs(bubble-.42));
  f=max(f,.047-abs(mod(wave*.91+.13*sin(t),.26)-.13)-.28*max(0.,abs(ship.x)-.55));
 }else if(id<20.5){
  float scale=.42+.16*sin(3.*a+t);
  f=.061-abs(r-scale-.18*cos(2.*a-2.*t));
  f=max(f,.084-abs(r-.83-.14*cos(4.*a-t)));
  f+=.035*sin(a*32.+r*9.+t*2.);
 }else if(id<21.5){
  vec2 u=z*vec2(2.72,1.8);
  u.y+=sin(floor(u.x)*1.24+t)*.55;
  vec2 cell=fract(u)-.5;
  float iris=length(cell*vec2(.84,1.36));
  f=.47*max(.072-abs(iris-.29),.119-length(cell+.08*vec2(cos(t),sin(t))));
 }else if(id<22.5){
  float tentacle=sin(4.*a+2.4*sin(r*4.-t)+t);
  f=.091-abs(tentacle)*r*.51;
  f=max(f,.13-r);
  f+=.017*cos(r*32.-t*4.);
 }else{
  vec2 u=z*vec2(1.8,1.66);
  u+=.16*sin(u.yx*3.+vec2(t,-t));
  vec2 v=fract(u)-.5;
  float cap=max(length(vec2(v.x,(v.y+.036)*1.31))-.41,-v.y-.04);
  f=.52*max(-cap,min(.12+.046*cos(v.y*12.+t)-abs(v.x),v.y+.36));
 }
 return clamp(f*216.,-74.,74.);
}
float kmSculpt(vec2 p,float id,float t,float h){
 vec2 z=kmRot(p,.09*sin(t+id))*(1.-.048*h);
 float r=length(z),a=atan(z.y,z.x+.000001),x=z.x,y=z.y;
 float f=0.;
 if(id>15.5)return kmNeonForm(z,id,t,h);
 if(id<.5){
  // Gallium: droplets merge into a continuous ribbon.
  float pool=0.;
  for(int i=0;i<7;i++){
   float j=float(i)-3.;
   vec2 b=z-vec2(j*.409+.08*sin(t+j),.39*sin(j*1.19+t));
   pool+=(.061+.021*cos(2.*j-t))/(.014+dot(b,b));
  }
  f=.19*(pool-1.68);
 }else if(id<1.5){
  // Interleaved hot turbine fins.
  float blade=cos(11.*a+6.*r-2.*t);
  f=max(.065-abs(r-.31),min(.36-abs(r-.74),.12*(blade-.04)));
  f=max(f,.026-abs(r-1.23-.06*sin(a*11.-2.*t)));
 }else if(id<2.5){
  // Counter-rotating iris and suspended pupil.
  float iris=.42+.08*sin(t*2.);
  float vane=abs(sin(7.*a+2.*r+t));
  f=max(iris*.57-r,min(.282-abs(r-iris-.32),.13*(vane-.22)));
  f=max(f,.024-abs(r-iris));
 }else if(id<3.5){
  vec2 u=z*1.85+.25*sin(z.yx*4.+t);
  float petal=cos(u.x*3.+t)*cos(u.y*3.-t)+.31*sin(4.*a+5.*r+t);
  f=.17*(petal-.03);
 }else if(id<4.5){
  // Swollen glass bubbles drifting in a staggered lattice.
  vec2 v=z*vec2(1.72,1.9)+.23*sin(z.yx*3.+vec2(t,-t));
  v.x+=.5*floor(v.y);
  vec2 cell=floor(v);
  f=(.39+.087*sin(2.*cell.x+cell.y+t)-length(fract(v)-.5))*.52;
 }else if(id<5.5){
  vec2 v=kmRot(z,.37*sin(t));
  float edge=max(abs(v.x)*.71,abs(v.y))+.046*sin(5.*v.x+4.*v.y+t);
  f=.046-abs(mod(edge+.17*sin(t),.184)-.092);
 }else if(id<6.5){
  // Solar prominences surrounding an eclipsed core.
  float sun=.53+.045*cos(7.*a-t)+.02*cos(19.*a+3.*t);
  f=max(.103-abs(r-sun),.04-abs(r-sun-.27-.14*cos(9.*a+2.*t)));
  f=max(f,.013-abs(r-sun-.52-.03*sin(23.*a-t)));
 }else if(id<7.5){
  // Twisted fibre bundle, with variable strand radii.
  f=-3.;
  for(int i=0;i<7;i++){
   float j=float(i)*.897598;
   float w=x*2.7+t+j;
   f=max(f,.048+.024*cos(w)-abs(y-.57*sin(w)-.12*cos(x*5.-t)));
  }
 }else if(id<8.5){
  // Velvet torus knot.
  f=-3.;
  for(int i=0;i<3;i++){
   float j=float(i)*2.094395;
   f=max(f,.091+.043*cos(2.*a+j+t)-abs(r-.61-.275*sin(3.*a+j+t)));
  }
 }else if(id<9.5){
  vec2 u=kmRot(z,.36)*3.1;
  vec2 cell=floor(u);
  vec2 v=kmRot(fract(u)-.5,.785398*(1.+sin(t+cell.x*.9-cell.y)));
  f=.32*(.31+.12*sin(cell.x+cell.y+t*2.)-max(abs(v.x),abs(v.y)));
 }else if(id<10.5){
  float flute=.61+.19*cos(8.*a+t)+.09*sin(4.*a-t);
  f=max(.113-abs(r-flute),.061-abs(r-.29-.036*sin(8.*a-t)));
  f=max(f,.026-abs(r-flute-.28));
 }else if(id<11.5){
  float well=log(.09+r)*2.3+sin(4.*a+t)*.24;
  f=min(r-.115,.22*r*(cos(6.*a+well*4.-2.*t)-.17));
 }else if(id<12.5){
  // Segmented floating columns.
  float lane=floor(x*5.5);
  float v=y+.41*cos(lane*.81+t);
  vec2 tile=vec2(fract(x*5.5)-.5,fract(v*3.)-.5);
  f=min(.18*(.39-max(abs(tile.x),abs(tile.y))),.69-abs(v));
 }else if(id<13.5){
  // Faceted rose window.
  float fold=mod(a+t*.25+.261799,.523598)-.261799;
  vec2 v=vec2(cos(fold),sin(fold))*r;
  f=.125-abs(v.y)-abs(v.x-.66-.08*sin(2.*t))*.28;
  f=max(f,.055-abs(r-.255));
 }else if(id<14.5){
  float disc=.78-length(z-vec2(0.,.09));
  float slat=.06-abs(mod(y+.038*sin(6.*x+t)+.17*sin(t),.17)-.085);
  f=min(disc,max(slat,y-.19));
 }else{
  // Split prisms in a triangular lattice.
  vec2 u=kmRot(z,.26*sin(t))*2.64;
  u.x+=u.y*.5+.15*sin(3.*z.y+t);
  vec2 v=fract(u);
  f=.32*(min(min(v.x,1.-v.x),min(min(v.y,1.-v.y),abs(v.x-v.y)*.707))-.035-.022*cos(t*2.+floor(u.x)));
 }
 return clamp(f*216.,-74.,74.);
}
vec3 kmShow(vec2 p,float id,float t,float amp,vec4 music){
 float h=clamp(amp,0.,1.);
 float r=length(p),a=atan(p.y,p.x+.00001);
 vec2 q=p*(1.05-.044*h+.022*cos(t*2.));
 float x=p.x,y=p.y;
 vec3 bg=vec3(.006,.009,.018),face=vec3(.96),rim=vec3(.2,.7,1.);

 // Inverse deformations follow the beat clock. One closed orbit per 16 beats.
 float kick=.48+.52*h;
 float sway=sin(t*2.);
 float snap=pow(.5+.5*cos(4.*t),4.);
 float wave=sin(x*4.+t*2.+.6*sin(t));
 if(id<.5){
  // Viscous chrome folds.
  q.y+=.145*wave+.04*cos(7.*x-t*3.);
  q.x+=.061*sin(6.*q.y+t*3.)*kick;
 }else if(id<1.5){
  q=kmRot(q,.15*sin(t*2.));q.x+=.21*snap*(y+.4);
  q.y+=.118*sin(x*3.-t*3.)*(.7+.3*cos(t));
 }else if(id<2.5){
  q=kmRot(q,.32*sin(t*2.+r*3.)*kick);
  q*=1.08+.13*cos(5.*r-t*4.)*kick;
 }else if(id<3.5){
  q.x+=.1*sin(8.*y+t*3.)*kick;q.y+=.15*sin(x*4.-t*2.+sin(5.*y+t)*.33);
 }else if(id<4.5){
  q+=vec2(.083*cos(5.*y+t*2.),.18*sin(3.*x+t)+.06*sin(7.*x-3.*t));
  q.y*=1.+.22*cos(5.*x+t*3.);
 }else if(id<5.5){
  q=kmRot(q,.18*sway);
  q.x+=sin(15.*q.y+t*4.)*.14*kick+step(.84,kmHash(vec2(floor(q.y*32.),mod(floor(t*6.36619772),40.))))*.11*h;
  q.y+=.1*cos(3.*x-t*4.);
 }else if(id<6.5){
  q*=1.06+.11*sin(t)+.16*sin(6.*r-4.*t)*kick;
  q.y+=.13*sin(2.*t)*cos(3.*x);
 }else if(id<7.5){
  q.y+=.23*sin(2.3*x+t)+.056*cos(5.*x-t*2.);
  q.x+=.047*cos(q.y*9.-3.*t);
 }else if(id<8.5){
  q=kmRot(q,.23*cos(t*2.+2.*x));q.y+=.078*sin(6.*x+t*3.);
  q.y*=1.+.26*cos(t*2.-x*4.);
 }else if(id<9.5){
  q=kmRot(q,-.105+.13*cos(t));q*=1.06;
  q.y+=.15*sin(floor(x*4.)*.8+t*4.)*(.38+.62*snap);
  q.x+=.13*sin(9.*y-t*3.)*snap;
 }else if(id<10.5){
  q.y+=.22*cos(t*2.)*(x*x-.72)+.07*sin(4.*x+t*2.);
  q.x*=1.+.13*sin(q.y*4.+t*2.);
 }else if(id<11.5){
  q=kmRot(q,.42*sin(t+r*2.5)*kick);q*=1.1+.22*cos(t*2.+r*2.);
 }else if(id<12.5){
  float column=floor((x+1.4)*2.85);
  q.y+=.26*sin(column*.84-t*3.)*(.42+.58*snap)+.05*cos(x*5.+t);
  q.y*=1.+.26*sin(x*3.-t*2.);
 }else if(id<13.5){
  q.y+=.32*(abs(x)-.63)*cos(t*2.)+.07*cos(abs(x)*6.-t*3.);
  q.x*=1.+.14*cos(t*2.+3.*q.y);
 }else if(id<14.5){
  q.y+=.19*sin(x*2.4-2.*t)+.066*sin(x*5.+t);
  q.x*=1.06+.19*q.y+.085*sin(2.*t);
 }else if(id>15.5){
  float bob=.062*sin(2.*t+id);
  q.y+=bob+.063*sin(3.*x+t*2.);
  q=kmRot(q,.084*sin(t+id));
  q.x*=1.+.048*cos(4.*y+t*2.);
  q.y*=1.-.074*h+.037*sway;
 }else{
  q=kmRot(q,.12*sway);
  float slice=floor(x*6.+y*4.);
  q+=vec2(.08,-.12)*cos(slice*3.+t*2.)*(.12+.88*snap);
  q.y+=.11*sin(3.*x-t*2.);
 }
 // One song-position clock drives the whole sequence. Drops interrupt
 // the current form without resetting the phrase or the material motion.
 float barBeat=mod(t*2.54647908947,128.);
 float sub=clamp(music.x,0.,1.),rise=clamp(music.y,0.,1.);
 float age=max(0.,music.z);
 float releaseMix=step(0.,music.z)*(1.-smoothstep(6.,16.,age));
 float crest=releaseMix*exp(-age*1.45);
 float morph=max(releaseMix,smoothstep(8.,20.,barBeat)*(1.-smoothstep(116.,128.,barBeat)));
 float bridge=4.*morph*(1.-morph);
 // Leave the opening and closing lettering clean, including glitch prints.
 float roll=smoothstep(0.,7.,min(barBeat,128.-barBeat));
 q=mix(p*1.045,q,.42*roll);
 // Keep the emblem legible while the stage first breathes in.
 q*=1.+roll*(.028*rise-.035*sub+.024*sin(t*.625+id));
 vec2 flow=vec2(sin(4.*y+t+id),cos(3.*x-t+id))*.16*bridge;
 float inkDistance=kmField(id,q+flow);
 float form=inkDistance;
 float facets=smoothstep(24.,36.,barBeat)*(1.-smoothstep(52.,66.,barBeat));
 float tunnel=smoothstep(52.,66.,barBeat)*(1.-smoothstep(84.,98.,barBeat));
 float lace=smoothstep(84.,98.,barBeat)*(1.-smoothstep(110.,122.,barBeat));
 float style=mod(floor(music.w+.5)+id,4.);
 // Distinct downbeats: an iris, a spiral plunge, a liquid split, a lens inversion.
 vec4 mode=1.-step(vec4(.5),abs(vec4(0.,1.,2.,3.)-style));
 vec3 shape=mix(vec3(facets,tunnel,lace),mode.xyz,releaseMix);
 float lens=releaseMix*mode.w;
 float drift=t*.125+id*1.713;
 float rib=4.+mod(id*3.,7.);
 float portal=log(1.+r*3.)*3.2-t*.75;
 if(morph>.00001){
  vec2 z=p-flow;
  float bend=.21*sin(3.*r-drift*3.)+.095*cos(rib*a+2.*drift);
  float pull=1.+.17*rise-.084*sub-.21*crest;
  z*=pull;
  // Rotate each reflected sector around a moving off-centre pivot.
  float sector=6.2831853/rib;
  float fold=abs(mod(a+drift+.5*sector,sector)-.5*sector);
  float ray=fold*2.6+drift*1.5+bend;
  vec2 mirrorCell=vec2(cos(ray),sin(ray))*r*pull*1.48-vec2(.64*cos(drift),.57*sin(2.*drift));
  z=mix(z,mirrorCell,shape.x);
  // Cylindrical depth wraps the original sculpture around a receding throat.
  float helix=a+1.28*portal+.38*sin(rib*a+drift)+.2*sub;
  float shell=.76+.36*cos(2.7*portal+.8*sin(3.*a+drift));
  vec2 funnel=shell*vec2(cos(helix),sin(helix))*smoothstep(.0,.22,r);
  z=mix(z,funnel,shape.y);
  // A folded stream of material filaments, then a return to open space.
  vec2 current=vec2(sin(4.*y+t*.75+sin(3.*x-drift)),cos(3.*x-t*.5+cos(5.*y+drift)));
  vec2 tide=kmRot(z+current*(.29+.09*sub),bend*1.9);
  z=mix(z,tide,shape.z);
  z=mix(z,kmRot(z,.7*sin(4.*r-age*.57)+drift)*1.35/(.37+dot(z,z)),lens);
  // Give each family its own long orbit. The 128-beat carrier sweeps
  // through every 16-beat gesture without ever rewinding its fast motion.
  float carrier=drift+.34*sin(drift*2.+id);
  float arc=sin(carrier+2.2*r);
  vec2 orbit=vec2(cos(carrier),sin(2.*carrier));
  float family=mod(id,4.);
  if(family<.5){
   z=kmRot(z,.46*arc+.17*sub)+.135*orbit;
  }else if(family<1.5){
   z*=1.+.19*cos(3.*a+carrier*2.)+.11*arc;
   z.y+=.14*sin(3.*z.x+carrier);
  }else if(family<2.5){
   z+=.145*vec2(sin(z.y*3.+carrier),cos(z.x*3.-carrier));
   z=kmRot(z,.26*arc-.11*rise);
  }else{
   z=kmRot(z,.38*sin(carrier*2.+r));
   z*=1.+.16*arc+.08*sin(carrier*3.+a*2.);
  }
  // The drop launches a travelling pressure front, followed by a second
  // deformation on the next bar. Bass controls excursion, not playback speed.
  if(releaseMix>0.){
   float shock=kmLine(r-age*.91,4.)+.55*kmLine(r-(age-4.)*.86,5.);
   float torque=(.27+.44*sub+.23*h)*releaseMix;
   float twist=sin(4.*r-age*1.5707963+carrier);
   vec2 recoil=vec2(cos(rib*a+age*.785398),sin(rib*a-age*.785398));
   z=kmRot(z,torque*(twist+.54*shock)*(1.-2.*mod(id,2.)));
   z*=1.+torque*(.27*cos(5.*a+age*1.5707963)-.28*shock);
   z+=torque*(.15+.13*shock)*recoil*smoothstep(.0,.35,r);
  }
  form=kmSculpt(z,id,t+.46*sin(drift)+.18*rise,h);
  float trace=sin(2.3*portal+rib*a+sin(4.*a-drift))*.5+.5;
  form+=shape.z*(5.*sin(form*.22+t)+7.*(trace-.5));
 }
 // Negative-space echo of the original mark passes through the object
 // once in the third phrase. Keep drop geometry free of type overlays.
 float stamp=smoothstep(68.,78.,barBeat)*(1.-smoothstep(80.,90.,barBeat))*(1.-releaseMix);
 form=mix(form,min(form,-inkDistance-1.8),stamp);
 float d=mix(inkDistance,form,morph)+bridge*(7.+4.*sin(x*7.+t)*cos(5.*y-t));
 float aa=clamp(fwidth(d)*.56,.16,3.5);
 float mask=smoothstep(-aa,aa,d);
 float line=1.-smoothstep(aa,aa+.87,abs(d));
 vec2 grad=vec2(kmField(id,q+vec2(.009,0.))-kmField(id,q-vec2(.009,0.)),kmField(id,q+vec2(0.,.009))-kmField(id,q-vec2(0.,.009)))*.19;
 vec3 n=normalize(vec3(-grad*exp(-.046*max(0.,d)),.38+.02*max(d,0.)));
 // Surface normals from the moving relief. Account for flipped stage UVs.
 vec2 slope=vec2(dFdx(d)*sign(dFdx(p.x)),dFdy(d)*sign(dFdy(p.y)));
 vec2 axis=slope*inversesqrt(.00001+dot(slope,slope));
 float depth=clamp(d*.052,0.,1.);
 vec3 relief=normalize(vec3(-axis*(1.-.84*depth),.19+sqrt(depth)));
 n=normalize(mix(n,relief,morph*.98));
 float spec=dot(n,normalize(vec3(cos(t),sin(t),.7)));
 float stripe=sin(3.*x+t*2.+sin(4.*y-t));
 float glow=exp(-abs(d)*.12);
 float bevel=exp(-.14*max(d,0.));
 float light=.5+.5*sin(5.*n.y+2.*n.x+stripe*2.+t);
 float star=kmHash(floor(p*160.));
 float dust=step(.986,star)*kmLine(length(fract(p*160.)-.5),6.);
 if(id<.5){
  // Polished liquid metal and deep blue, revolving reflection cards.
  float u=sin(4.*y+stripe+1.5*n.y-.8*n.x+t);
  face=mix(vec3(.025,.042,.082),vec3(.78,.89,1.),smoothstep(-.35,.6,u));
  face+=kmLine(u+.46,12.)+vec3(.08,.38,1.)*kmLine(u+.78,8.)+.6*pow(max(0.,spec),12.);
  float rail=log(r+.05)*8.-1.9098593*t+.43*sin(6.*a+t);
  bg+=vec3(.025,.24,.94)*(.11+.58*kmDashes(rail,28.)+.16*kmDashes(rail,5.))*(.25+.75*pow(abs(cos(4.*a+t)),4.));
  bg+=vec3(.5,.78,1.)*(dust+.42*kmLine(r-1.21+.08*cos(a*6.+t),90.));
  rim=vec3(.63,.86,1.);
 }else if(id<1.5){
  // Slanted, receding red enamel laminations.
  vec2 z=kmRot(p,.11);
  float speed=z.x*2.-t*3.0239439+kmHash(vec2(floor(z.y*80.),1.))*8.;
  bg+=vec3(1.,.105,.014)*(.2*kmDashes(speed,13.)+.55*kmLine(z.y-.69,140.)+.55*kmLine(z.y+.69,140.));
  for(int i=8;i>=1;i--){
   float j=float(i);
   float v=kmField(id,q+vec2(.033,-.041)*j*(.82+.16*sin(t*2.)));
   bg=mix(bg,vec3(1.,.024,.008)*(.17+.72*kmLine(v,1.)),(1.-morph)*smoothstep(-1.,1.,v));
  }
  face=mix(vec3(1.,.085,.01),vec3(1.,.94,.69),smoothstep(-.45,.34,y+.09*stripe+.22*n.y));
  rim=vec3(1.,.35,.045);
 }else if(id<2.5){
  // Mechanical iris with counter-rotating polished vanes.
  float u=a*12.+t*2.+r*4.,s=sin(u);
  float ring=1.12+.09*sin(6.*a-2.*t);
  float fin=pow(.5+.5*cos(2.*u),5.)*smoothstep(.48,1.25,r);
  bg+=vec3(.55,.19,1.)*(.22+.74*fin)*(.46+.54*s);
  bg+=vec3(.15,1.,.88)*(.85*kmLine(r-ring,40.)+.47*kmLine(r-ring+.16,60.)+.58*kmDashes(r*6.+t*.95492966,20.)*fin);
  bg+=vec3(.83,.76,1.)*kmLine(s,10.)*smoothstep(.58,1.42,r);
  face=mix(vec3(.08,.015,.27),vec3(.65,.41,1.),light)+vec3(.36,1.,.88)*pow(max(0.,spec),5.);
  rim=vec3(.4,1.,.9);
 }else if(id<3.5){
  // Acid screen print, with a liquid interference pattern.
  vec2 z=p;
  for(int i=1;i<5;i++){float j=float(i);z+=.15/j*sin(z.yx*5.*j+vec2(t,-t)+j);}
  float f=sin(z.x*7.+cos(z.y*9.+t)+t)+sin(z.y*11.-t);
  bg=mix(vec3(.015,.016,.036),vec3(.65,.96,.0),smoothstep(-.06,.04,f));
  bg=mix(bg,vec3(.95,.12,.61),smoothstep(.89,.98,f));
  bg*=.68+.32*step(.16,length(fract(p*105.)-.5));
  bg*=1.-smoothstep(-18.,-11.,d);
  rim=vec3(.03,.02,.02);face=vec3(.98,1.,.76);
 }else if(id<4.5){
  // Refractive oil and floating glass contours.
  float w=cos(3.*y+2.*t+stripe)+sin(4.*x-t)+.5*sin(9.*y+2.*x+t);
  bg+=kmSpectrum(2.*w+t)*(.22+.76*kmDashes(w*1.65,14.)+.27*kmDashes(w*5.,32.));
  bg+=vec3(.41,.83,1.)*kmLine(w,9.);
  face=mix(vec3(.18,.1,.36),.55+.56*kmSpectrum(w*2.+t+3.*n.x+3.*n.y),.52+.42*light);
  face+=.63*pow(abs(spec),9.);rim=vec3(.86,.96,1.);
 }else if(id<5.5){
  // High-contrast photocopier. Repeating outlined prints move in opposite lanes.
  vec2 z=kmRot(p,.14);
  float row=floor(z.y*1.32+.5);
  vec2 v=vec2((fract(z.x/2.94+.5+row*t/6.283185)-.5)*2.94,z.y-row/1.32);
  float ghost=mix(kmField(id,v*1.14),form-7.,morph);
  bg=vec3(.028+.24*kmLine(ghost,.55)+.1*kmLine(ghost-6.,.95));
  float reg=kmDashes(z.x*2.5,66.)*kmDashes(z.y*2.5,8.);
  bg+=vec3(.78)*reg;
  bg+=vec3(1.,.09,.03)*kmLine(z.y-.47*sin(t*2.),130.);
  face=vec3(.99,.975,.91)*(.82+.18*step(.17,length(fract(p*130.)-.5)));
  rim=vec3(1.,.065,.016);
 }else if(id<6.5){
  float solar=.71+.035*sin(9.*a+t)+.018*cos(23.*a-3.*t);
  float ray=pow(abs(sin(56.*a+5.*sin(8.*a-t)+3.*r)),6.);
  bg+=vec3(1.,.24,.014)*kmLine(r-solar,5.)*(.67+ray*.7);
  bg+=vec3(1.,.85,.38)*(kmLine(r-solar,75.)+dust*1.9);
  bg+=vec3(1.,.36,.034)*(.55+.37*ray)*kmDashes(log(.05+r)*4.-t*.95492966,21.)*smoothstep(.64,1.,r);
  face=mix(vec3(.06,.012,.0),vec3(1.,.46,.015),bevel)+vec3(1.,.86,.52)*pow(max(0.,spec),7.);
  rim=vec3(1.,.83,.39);
 }else if(id<7.5){
  // Swept fibre bundles resolve into a cool white core.
  for(int i=0;i<5;i++){
   float j=float(i);
   float s=y-.39*sin(2.3*x+t+j*.61)-.13*cos(4.*x-t*2.+j*.6);
   bg+=mix(vec3(.025,.17,1.),vec3(.07,.94,.96),j*.25)*kmLine(s,7.)*(.3+.88*pow(abs(sin(85.*s)),9.));
  }
  bg+=vec3(.6,.95,1.)*dust;
  face=mix(vec3(.25,.65,1.),vec3(.91,1.,1.),.5+.5*cos(8.*x+t*2.+2.*n.x));
  rim=vec3(.17,1.,1.);
 }else if(id<8.5){
  float v=sin(6.*x+t+sin(5.*y-t)*2.)+sin(4.*y+2.*t);
  bg+=vec3(.63,.007,.18)*(.38+.34*cos(4.*v+2.*t)+.28*cos(13.*v-2.*t));
  bg+=vec3(1.,.24,.54)*kmLine(v-.35,19.);
  face=mix(vec3(.19,.0,.05),vec3(1.,.24,.5),light)+vec3(1.,.81,.74)*pow(max(0.,spec),6.);
  rim=vec3(1.,.63,.73);
 }else if(id<9.5){
  vec2 z=kmRot(p,-.105);
  float m=floor((z.y+.14*sin(z.x*4.+t))*6.);
  float cell=fract(z.x*1.3+sin(m)*sin(t)+kmHash(vec2(m,3.)));
  bg=mix(vec3(.035,.04,.09),vec3(.13,.22,1.),step(.65,cell));
  bg=mix(bg,vec3(1.,.31,.035),step(.86,cell));
  bg+=vec3(.34)*kmDashes(z.y*42.,10.)*step(.62,cell);
  bg*=1.-smoothstep(-12.,-6.,d);
  face=mix(vec3(.92,.98,1.),vec3(.76,1.,.13),smoothstep(-.15,.2,y+.13*sin(7.*x+t)));
  rim=vec3(.08,.12,.76);
 }else if(id<10.5){
  // Bone-white bas-relief with cobalt cut edges.
  float s=sin(4.*x+sin(y*6.+t)+t)+cos(5.*y+stripe);
  bg=vec3(.87,.855,.79)*(.76+.2*cos(9.*s)+.045*cos(38.*s));
  bg*=1.-.72*(1.-morph)*kmLine(kmField(id,q+vec2(-.046,.07)),.07);
  face=vec3(.035,.12,.57)*(.5+.45*light)+vec3(.28,.62,1.)*pow(max(0.,spec),5.);
  rim=vec3(.03,.08,.24);
 }else if(id<11.5){
  float v=log(.085+r)*5.-t*3.+.45*sin(5.*a+t);
  float bars=pow(max(0.,cos(18.*a+v)),15.);
  bg+=kmSpectrum(r*3.-t+a*2.)*(.35*kmDashes(v*.95492966,18.)+bars*.56)*smoothstep(.17,1.,r);
  bg+=vec3(.35,.59,.94)*dust;
  float z=.5+.5*cos(d*.53-4.*t);
  face=kmSpectrum(x*3.+n.x*2.+t)*(.12+.84*pow(z,3.))+.09;
  rim=kmSpectrum(x*3.+t)+.35;
 }else if(id<12.5){
  vec2 cell=vec2(x*34.,y*24.);
  cell.y+=t*6.0478878+kmHash(vec2(floor(cell.x),1.))*21.;
  float rain=kmHash(mod(floor(cell),vec2(128.,38.)))*smoothstep(.45,.48,fract(cell.y))*kmDashes(cell.x,6.);
  rim=vec3(.19,1.,.57);
  bg+=rim*(rain*.58+.52*kmLine(d+12.+7.*sin(t),.36));
  face=rim*(.4+.5*light)+vec3(.6,1.,.84)*kmLine(fract(y*2.-t*.95492966)-.5,9.);
 }else if(id<13.5){
  float arch=abs(cos(a*6.+t))*.24+r;
  float pane=kmDashes(arch*3.-t*.95492966,14.)+kmDashes(a*6.3662,13.);
  bg+=vec3(.75,.012,.11)*(.13+pane*.58+.16*cos(arch*23.-t*3.));
  face=vec3(1.,.22,.18)*(.5+.48*light)+vec3(1.,.81,.48)*pow(max(spec,0.),4.);
  rim=vec3(1.,.74,.37);
 }else if(id<14.5){
  float road=max(.04,-y+.03);
  float grid=kmDashes(x/road*1.6,20.)+kmDashes(1.4/road-1.9098593*t,18.);
  bg=mix(vec3(.85,.08,.47),vec3(.08,.015,.23),abs(y));
  bg+=vec3(.92,.55,.12)*(1.-smoothstep(.69,.71,r))*step(.22,fract(y*14.-.95492966*t));
  bg=mix(bg,vec3(.07,.02,.18)+vec3(.16,.53,1.)*grid,smoothstep(.04,.08,road));
  face=mix(vec3(1.,.41,.06),vec3(1.,.99,.8),smoothstep(-.3,.25,y));
  rim=vec3(.15,.01,.23);
 }else if(id<15.5){
  vec2 shard=kmRot(p,.54*sin(t))*5.;
  shard.x+=.7*sin(shard.y+t);
  float cut=fract(shard.x+abs(shard.y));
  float ice=pow(cut,6.)+kmDashes(shard.x-abs(shard.y),23.);
  bg+=vec3(.23,.56,.92)*ice*(.25+.55*r);
  face=vec3(.47,.92,1.)*(.58+.4*light)+vec3(.7)*ice;
  rim=vec3(.83,1.,1.);
 }else if(mod(id,2.)<.5){
  // Phosphor, etched traces and fragments of binary rain in four different spaces.
  vec2 board=p;
  vec3 jewel=vec3(.025,1.,.42);
  if(id<16.5){
   board.y+=.19*sin(3.*x+t);board*=vec2(15.,9.);
  }else if(id<18.5){
   board=vec2(a*6.36619772,log(.13+r)*8.-t*1.9098593);
   jewel=vec3(.04,.93,.94);
  }else if(id<20.5){
   board=vec2(x+.17*cos(6.*y+t),y+.18*sin(4.*x-t))*11.;
   jewel=vec3(.76,1.,.025);
  }else{
   board=vec2(a*8.9126768+2.*sin(6.*r-t),r*12.-t*1.9098593);
   jewel=vec3(.26,.46,1.);
  }
  float seed=kmHash(vec2(floor(board.x),3.));
  board.y+=seed*9.+t*3.8197186;
  vec2 cell=fract(board)-.5;
  float code=kmHash(mod(floor(board),vec2(96.,24.)));
  float pixels=step(.59,code)*smoothstep(.13,.17,.5-max(abs(cell.x),abs(cell.y)));
  float trace=kmLine(abs(cell.x)-.34,34.)*smoothstep(.41,.62,seed);
  float sweep=.5+.5*cos(5.*r-t*2.+seed*3.);
  bg=vec3(.003,.014,.018)+jewel*(.045+.55*sweep)*(pixels+trace*.55);
  bg+=jewel*(.37+.26*h)*kmLine(d+16.+5.*sin(t+4.*a),.48);
  bg+=jewel.zxy*.38*kmLine(d+27.+6.*cos(3.*a-t),.6);
  float reflected=.5+.5*cos(7.*y+2.*n.x+4.*n.y+t+stripe);
  face=jewel*(.47+.47*reflected)+vec3(.63,1.,.88)*(.17+.44*pow(max(0.,spec),6.));
  rim=mix(jewel,vec3(.93,1.,.85),.64);
 }else{
  // Four screen prints: snail candy, saucer rays, living cactus dunes and twin spores.
  float liquid=0.;
  vec3 lime=vec3(.79,1.,.04),berry=vec3(.95,.05,.58),milk=vec3(1.,.96,.64);
  if(id<17.5){
   liquid=sin(14.*r-4.*a+t*2.+.98*cos(5.*x+t))+.37*cos(9.*y-t);
   berry=vec3(1.,.21,.03);
  }else if(id<19.5){
   liquid=sin(11.*a+t+sin(10.*r-t))+.56*cos(11.*r+2.*t);
   lime=vec3(.025,.91,1.);milk=vec3(.83,1.,.11);
  }else if(id<21.5){
   liquid=cos(y*13.+sin(x*4.+t)*2.8-t)+.47*sin(x*10.+y*3.+t);
   berry=vec3(.54,.055,1.);milk=vec3(1.,.72,.16);
  }else{
   vec2 foldP=vec2(abs(x),y);
   for(int k=1;k<5;k++){float j=float(k);foldP+=.21*sin(foldP.yx*4.*j+t+j)/j;}
   liquid=sin(9.*foldP.x+t)+cos(8.*foldP.y-t);
   lime=vec3(.34,1.,.69);berry=vec3(1.,.085,.55);milk=vec3(1.,.975,.79);
  }
  bg=mix(vec3(.018,.009,.046),berry,smoothstep(-.52,-.41,liquid));
  bg=mix(bg,lime,smoothstep(.24,.31,liquid));
  bg+=.3*kmLine(liquid-.89,22.);
  bg*=.69+.31*smoothstep(.12,.23,length(fract(p*104.)-.5));
  bg*=1.-smoothstep(-14.,-9.,d);
  face=mix(milk,mix(berry,milk,.42),.42*smoothstep(.4,.72,stripe)*morph);
  rim=vec3(.03,.008,.04);
 }
 // Traveling secondary contours and a tight highlight on the moving silhouette.
 float echo=fract(d*.043+.318309886*t+.12*sin(5.*x+2.*t));
 float wake=kmLine(echo-.5,32.)*smoothstep(-74.,-16.,d)*(1.-smoothstep(-12.,-3.,d));
 bg+=rim*wake*(.16+.43*h);
 face+=rim*(.14+.21*h)*kmLine(d-2.4,1.2);
 // Sweeping softbox, edge reflection and contact shadow on the expanded material.
 vec3 reflected=reflect(vec3(0.,0.,-1.),n);
 float softbox=kmLine(reflected.y-.32*sin(t+reflected.x*3.),12.);
 float fresnel=pow(1.-clamp(n.z,0.,1.),3.);
 float keyLight=max(0.,dot(n,normalize(vec3(.72*cos(t),.86,.6))));
 float polish=(abs(id-3.)<.1||abs(id-5.)<.1||abs(id-9.)<.1||abs(id-14.)<.1)?.22:1.;
 vec3 coat=face*(.51+.44*keyLight+.2*n.z)+polish*(vec3(.93,.97,1.)*(.56*softbox+.83*pow(max(spec,0.),24.))+rim*.57*fresnel);
 face=mix(face,coat,morph);
 bg*=1.-morph*(.42+.34*kmLine(d,.08));
 // Contour reflections travel with the evolving surface, in the look's
 // own palette. Reserve the bright edge for the first instant of the hit.
 float iridescence=.5+.5*sin(.29*d+3.*portal+rib*a-drift);
 vec3 pearl=mix(rim,rim.zxy,.38*iridescence);
 float veins=kmLine(sin(.21*d+sin(3.*a+drift)+t),9.);
 float etched=shape.z+.45*shape.x+.67*lens;
 face+=pearl*(.32*etched*veins+.24*shape.y*iridescence)*morph;
 bg+=pearl*(.22*shape.y*kmLine(sin(portal*3.+sin(rib*a+drift)),7.)+.12*etched*veins)*morph;
 face+=pearl*crest*.26;
 // Reflections travel around the object once over the full chapter.
 float sweep=kmLine(sin(2.*a+drift+1.8*r),3.);
 bg+=pearl*(.12+.15*sub)*sweep*roll*kmLine(d,.033);
 face+=pearl*(.095+.14*rise)*sweep*roll;
 if(releaseMix>0.){
  float shellEdge=kmLine(abs(d)-9.-6.*sin(4.*a-age*1.57),.56);
  bg+=mix(pearl,pearl.yzx,.35)*releaseMix*(.23+.48*sub)*shellEdge;
  face=mix(face,face.zxy,.28*releaseMix*(.5+.5*sin(portal+age*.7854)));
 }
 // Keep isolated lettering and fine antennae distinct from the larger set.
 float border=(1.-morph)*(1.-smoothstep(5.,15.,abs(d)));
 vec3 inkShadow=id>9.5&&id<10.5?vec3(.94,.92,.82):vec3(.014,.012,.036);
 bg=mix(bg,inkShadow,.83*border);
 if(id>9.5&&id<10.5)face*=.84+.16*morph;
 vec3 c=mix(bg,face,mask);
 c=mix(c,rim,line*.84)+rim*glow*(.16+.28*h);
 c*=.88+.12*cos(.75*r)+.08*h;
 return max(vec3(0.),c*c);
}
// END SHARED
void fragment(){
 vec2 q=(UV-.5)*vec2(2.64,-1.)*2.;
 float t=clock*.392699;
 if(direction.z<=-10. && direction.z>=-33.){
  vec3 logoCol=kmShow(q,-10.-direction.z,t,hit+.45*bloom,vec4(bass,song_rise,direction.w,direction.y));
  ALBEDO=max(vec3(0.),mix(vec3(dot(logoCol,vec3(.213,.715,.072))),logoCol,saturation))*power;
 }else{
 if(mirror_x) q.x=abs(q.x);
 q.y-=.018*lift;
 q=turn2(q,clamp(-spin*.042,-.06,.06));
 q/=1.+min(.076,.028*hit+.034*bloom+.014*bass);
 vec3 col=venueField(q,motif,t,ink,fire,bloom,direction,cue_hues,song_rise);
 if(blend_art>.001)col=mix(col,venueField(q,next_art,t,ink,fire,bloom,direction,cue_hues,song_rise),blend_art);
 float wings=abs(q.x);
 float side=abs(q.y+.16*sin(wings*6.-t*1.34)+.16*cos(wings*2.+t));
 float comb=sin((side+.05*sin(wings*5.+t))*19.+t);
 if(direction.z<22.) col+=(ink*edgeGlow(comb,.018)*.19+fire*edgeGlow(side,.005)*.58)*smoothstep(.68,1.13,wings);
 col=mix(vec3(dot(col,vec3(.213,.715,.072))),col,saturation);
 ALBEDO=max(vec3(0.),col)*power*(1.04+.24*hit+.32*bloom);
 }
}
