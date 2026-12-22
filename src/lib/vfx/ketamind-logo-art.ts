// Shared WebGL / Godot shader. Linear RGB out. One phase cycle = 16 beats.
// Texture is numerical distance data, not an sRGB image.
export const LOGO_ART=`
float kmField(vec2 p){
 vec2 v=(p-vec2(0.,-.035))*vec2(.28125,.5)+.5;
 return (texture(uKeta,clamp(v,vec2(.001),vec2(.999))).r*255.-128.)/1.6;
}
float kmHash(vec2 p){return fract(sin(dot(p,vec2(12.83,78.71)))*43758.5453);}
float kmLine(float x,float k){return exp(-abs(x)*k);}
vec3 kmSpectrum(float x){return .54+.46*cos(x+vec3(.0,2.1,4.2));}
vec2 kmRot(vec2 p,float a){return vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a));}
float kmDashes(float x,float k){return kmLine(fract(x)-.5,k);}
vec3 kmShow(vec2 p,float id,float t,float amp){
 float h=clamp(amp,0.,1.);
 float r=length(p),a=atan(p.y,p.x+.00001);
 vec2 q=p*(1.05-.044*h+.022*cos(t*2.));
 float x=p.x,y=p.y;
 vec3 bg=vec3(.006,.009,.018),face=vec3(.96),rim=vec3(.2,.7,1.);

 if(id<.5){
  q.y+=.041*sin(q.x*3.+t*2.);
 }else if(id<1.5){
  q=kmRot(q,.11+.035*sin(t));q.y+=.018*sin(x*6.-2.*t);
 }else if(id<2.5){
  q*=1.07+.04*cos(t*2.);
 }else if(id<3.5){
  q.x+=.06*sin(13.*y+t*3.)*(.35+h);q.y+=.046*sin(x*4.-t*2.);
 }else if(id<4.5){
  q+=vec2(.032*cos(7.*y+t),.068*sin(4.*x+t));
 }else if(id<5.5){
  q=kmRot(q,.14);q.x+=step(.84,kmHash(vec2(floor(q.y*32.),mod(floor(t*6.36619772),40.))))*.11*h;
 }else if(id<6.5){
  q*=1.06+.08*sin(t);
 }else if(id<7.5){
  q.y+=.025*sin(5.*x+2.*t)+.009*cos(18.*x-t);
 }else if(id<8.5){
  q.y+=.055*cos(2.*t-x*3.);
 }else if(id<9.5){
  q=kmRot(q,-.105+.04*cos(t));q*=1.06;
 }else if(id<10.5){
  q+=vec2(.028*sin(t),.04*cos(t*2.));
 }else{
  q=kmRot(q,.085*cos(t));q*=1.09-.08*h;
 }
 float d=kmField(q);
 float aa=clamp(fwidth(d)*.56,.75,3.5);
 float mask=smoothstep(-aa,aa,d);
 float line=1.-smoothstep(aa,aa+1.3,abs(d));
 vec2 grad=vec2(kmField(q+vec2(.009,0.))-kmField(q-vec2(.009,0.)),kmField(q+vec2(0.,.009))-kmField(q-vec2(0.,.009)))*.19;
 vec3 n=normalize(vec3(-grad*exp(-.046*max(0.,d)),.38+.02*max(d,0.)));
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
  float rail=log(r+.05)*8.-2.*t+.43*sin(6.*a+t);
  bg+=vec3(.025,.24,.94)*(.11+.58*kmDashes(rail,28.)+.16*kmDashes(rail,5.))*(.25+.75*pow(abs(cos(4.*a+t)),4.));
  bg+=vec3(.5,.78,1.)*(dust+.42*kmLine(r-1.21+.08*cos(a*6.+t),90.));
  rim=vec3(.63,.86,1.);
 }else if(id<1.5){
  // Slanted, receding red enamel laminations.
  vec2 z=kmRot(p,.11);
  float speed=z.x*2.-t*3.+kmHash(vec2(floor(z.y*80.),1.))*8.;
  bg+=vec3(1.,.105,.014)*(.2*kmDashes(speed,13.)+.55*kmLine(z.y-.69,140.)+.55*kmLine(z.y+.69,140.));
  for(int i=8;i>=1;i--){
   float j=float(i);
   float v=kmField(q+vec2(.033,-.041)*j*(.82+.16*sin(t*2.)));
   bg=mix(bg,vec3(1.,.024,.008)*(.17+.72*kmLine(v,1.)),smoothstep(-1.,1.,v));
  }
  face=mix(vec3(1.,.085,.01),vec3(1.,.94,.69),smoothstep(-.45,.34,y+.09*stripe+.22*n.y));
  rim=vec3(1.,.35,.045);
 }else if(id<2.5){
  // Mechanical iris with counter-rotating polished vanes.
  float u=a*12.+t*2.+r*4.,s=sin(u);
  float ring=1.12+.09*sin(6.*a-2.*t);
  float fin=pow(.5+.5*cos(2.*u),5.)*smoothstep(.48,1.25,r);
  bg+=vec3(.55,.19,1.)*(.22+.74*fin)*(.46+.54*s);
  bg+=vec3(.15,1.,.88)*(.85*kmLine(r-ring,40.)+.47*kmLine(r-ring+.16,60.)+.58*kmDashes(r*6.+t,20.)*fin);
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
  float ghost=kmField(v*1.14);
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
  bg+=vec3(1.,.36,.034)*(.55+.37*ray)*kmDashes(log(.05+r)*4.-t,21.)*smoothstep(.64,1.,r);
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
  bg*=1.-.72*kmLine(kmField(q+vec2(-.046,.07)),.07);
  face=vec3(.035,.12,.57)*(.5+.45*light)+vec3(.28,.62,1.)*pow(max(0.,spec),5.);
  rim=vec3(.03,.08,.24);
 }else if(id<11.5){
  float v=log(.085+r)*5.-t*3.+.45*sin(5.*a+t);
  float bars=pow(max(0.,cos(18.*a+v*.83)),15.);
  bg+=kmSpectrum(r*3.-t+a*2.)*(.35*kmDashes(v,18.)+bars*.56)*smoothstep(.17,1.,r);
  bg+=vec3(.35,.59,.94)*dust;
  float z=.5+.5*cos(d*.53-4.*t);
  face=kmSpectrum(x*3.+n.x*2.+t)*(.12+.84*pow(z,3.))+.09;
  rim=kmSpectrum(x*3.+t)+.35;
 }else if(id<12.5){
  vec2 cell=vec2(x*34.,y*24.);
  cell.y+=t*6.+kmHash(vec2(floor(cell.x),1.))*21.;
  float rain=kmHash(floor(cell))*smoothstep(.45,.48,fract(cell.y))*kmDashes(cell.x,6.);
  rim=vec3(.19,1.,.57);
  bg+=rim*(rain*.58+.52*kmLine(d+12.+7.*sin(t),.36));
  face=rim*(.4+.5*light)+vec3(.6,1.,.84)*kmLine(fract(y*2.-t)-.5,9.);
 }else if(id<13.5){
  float arch=abs(cos(a*6.+t))*.24+r;
  float pane=kmDashes(arch*3.-t,14.)+kmDashes(a*6.3662,13.);
  bg+=vec3(.75,.012,.11)*(.13+pane*.58+.16*cos(arch*23.-t*3.));
  face=vec3(1.,.22,.18)*(.5+.48*light)+vec3(1.,.81,.48)*pow(max(spec,0.),4.);
  rim=vec3(1.,.74,.37);
 }else if(id<14.5){
  float road=max(.04,-y+.03);
  float grid=kmDashes(x/road*1.6,20.)+kmDashes(1.4/road-2.*t,18.);
  bg=mix(vec3(.85,.08,.47),vec3(.08,.015,.23),abs(y));
  bg+=vec3(.92,.55,.12)*(1.-smoothstep(.69,.71,r))*step(.22,fract(y*14.-t));
  bg=mix(bg,vec3(.07,.02,.18)+vec3(.16,.53,1.)*grid,smoothstep(.04,.08,road));
  face=mix(vec3(1.,.41,.06),vec3(1.,.99,.8),smoothstep(-.3,.25,y));
  rim=vec3(.15,.01,.23);
 }else{
  vec2 shard=kmRot(p,t*.25)*5.;
  shard.x+=.7*sin(shard.y+t);
  float cut=fract(shard.x+abs(shard.y));
  float ice=pow(cut,6.)+kmDashes(shard.x-abs(shard.y),23.);
  bg+=vec3(.23,.56,.92)*ice*(.25+.55*r);
  face=vec3(.47,.92,1.)*(.58+.4*light)+vec3(.7)*ice;
  rim=vec3(.83,1.,1.);
 }
 vec3 c=mix(bg,face,mask);
 c=mix(c,rim,line*.84)+rim*glow*(.16+.28*h);
 c*=.88+.12*cos(.75*r)+.08*h;
 return max(vec3(0.),c*c);
}
`;
