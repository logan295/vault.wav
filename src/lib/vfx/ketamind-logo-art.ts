// Shared WebGL / Godot shader. Linear RGB out. 128 beats = 16 pi radians.
// Texture is numerical distance data, not an sRGB image.
export const LOGO_ART=`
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
`;
