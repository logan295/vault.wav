import {LOGO_ART} from './ketamind-logo-art';
import {STAGE_ART} from './stage-art';
export const TRIPPY_FRAGMENT=`
precision highp float;
varying vec2 vUv;
uniform sampler2D uLogo,uKeta;
uniform float uRise,uLogoReveal,uLogoPrevious;
uniform vec4 uVenue,uLogoMusic;
uniform vec3 uTints;
uniform vec4 uRig,uWindow,uPreviousA,uPreviousB,uPreviousC;
uniform float uHandover,uLogoProgress;
uniform float uFrom,uTo,uMix,uPhase,uHue,uWarp,uPulse,uLogoMix,uPower,uAspect,uFill,uMirror,uDiamond,uSaturation,uDrop,uVariant,uImpact,uConnected;
${STAGE_ART}
${LOGO_ART}
vec3 ink(float mode){
 if(mode<1.5)return vec3(.08,.72,1.);
 if(mode<2.5)return vec3(.95,.9,.78);
 if(mode<3.5)return vec3(.66,.2,1.);
 if(mode<4.5)return vec3(1.,.2,.32);
 if(mode<5.5)return vec3(.48,1.,.08);
 if(mode<6.5)return vec3(.12,.92,.82);
 if(mode<7.5)return vec3(1.,.43,.12);
 if(mode<8.5)return vec3(.08,.58,1.);
 return vec3(.95,.12,.85);
}
vec3 renderLook(vec2 p,float mode,float t,float hue,float drop){
 vec3 cold=ink(mode);
 vec3 hot=mix(cold.brg,vec3(1.,.15,.025),.26+.21*sin(hue));
 return venueField(p*2.,mode,t,cold,hot,uRig.w,uVenue,uTints,uRise);
}
vec3 renderScene(vec2 p,vec4 a,vec4 b,vec4 c){
 vec2 logoP=p;
 p.x*=1.777778;p*=1.-min(.044,b.z*.024+c.z*.02);
 float turn=sin(a.w*.7)*(.019+c.x*.015)*uConnected;
 p=mat2(cos(turn),-sin(turn),sin(turn),cos(turn))*p;
 p+=sin(p.yx*6.+vec2(a.w,-a.w))*b.y*.009;
 vec3 col=renderLook(p,a.x,a.w,b.x,c.x);
 // A held motif shades once; the second look is evaluated only during the one-beat morph.
 if(a.z>.001)col=mix(col,renderLook(p,a.y,a.w,b.x,c.x),a.z);
 if(b.w<=.001)return col;
 vec2 q=logoP;
 if(uConnected>.5){
  float progress=c.w;
  float peel=smoothstep(.22,1.,progress);
  // Stretch the lettering like rubber, then peel alternating strips off opposite edges.
  float squash=sin(progress*12.5664)*(.13+.11*peel);
  q*=vec2(1.+squash,1./(1.+squash));
  q.y+=sin(q.x*11.-progress*12.)*(.014+.12*peel);
  float strip=floor((q.y+.5)*11.);
  float direction=mod(strip,2.)*2.-1.;
  q.x+=sin(q.y*16.+progress*9.)*(.015+.13*peel)
      +direction*peel*peel*(1.12+.24*sin(strip*2.4));
 }else{
  q+=sin(q.yx*8.+a.w)*b.y*.18;
 }
 q+=.5;
 if(b.w>.001&&q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
  vec4 logo=texture2D(uLogo,q);float fill=smoothstep(.485,.515,logo.a);
  float rim=smoothstep(.455,.485,logo.a);col=mix(col,vec3(.005),rim*b.w);
  float glow=1.-smoothstep(.015,.06,abs(logo.a-.475));col+=glow*ink(a.x)*b.w*.18;
  float value=dot(logo.rgb,vec3(.2126,.7152,.0722));col=mix(col,mix(vec3(.07),vec3(1.),step(.4,value)),fill*b.w);
 }
 return col;
}
void main(){
 vec2 p=vUv*uWindow.zw+uWindow.xy-.5;
 if(uDiamond>.5)p=vec2(p.x-p.y,p.x+p.y)*.5;
 if(uVenue.z<=-10. && uVenue.z>=-33.){
  // Keep text legible on mirrored or panoramic walls.
  vec2 logoSpace=p*2.*vec2(uAspect,1.)*max(1.,1.777778/max(.01,uAspect));
  float id=-10.-uVenue.z;
  float push=uImpact+.45*uPulse;
  vec3 brand=kmShow(logoSpace,id,uPhase,push,uLogoMusic);
  if(uLogoReveal<.9999){
   // The lettering stays centred as the previous background peels outwards.
   float radius=clamp(length(logoSpace*vec2(.43,.82)),0.,1.);
   float mask=smoothstep(.58*radius,.58*radius+.42,uLogoReveal);
   brand=mix(kmShow(logoSpace,uLogoPrevious,uPhase,push,uLogoMusic),brand,mask);
  }
  brand=mix(vec3(dot(brand,vec3(.2126,.7152,.0722))),brand,uSaturation);
  gl_FragColor=vec4(max(vec3(0.),brand)*uPower,1.);
  #include <colorspace_fragment>
  return;
 }
 if(uMirror>.5)p.x=abs(p.x);
 float ratio=uAspect/1.777778;p*=mix(vec2(max(1.,ratio),max(1.,1./ratio)),vec2(min(1.,ratio),min(1.,1./ratio)),uFill);
 // A travelling pressure wave shares the moving heads’ arc and fan aperture.
 float radius=length(p);
 float crest=exp(-90.*pow(abs(radius-(1.-uRig.w)*.87),2.))*uRig.w;
 float spin=clamp(uRig.x*.025+uRig.y*.031*radius,-.034,.034);
 p=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*p;
 p*=1.-min(.032,.035*(uRig.z-1.)+.019*crest);
 vec3 col=renderScene(p,vec4(uFrom,uTo,uMix,uPhase),vec4(uHue,uWarp,uPulse,uLogoMix),vec4(uDrop,uVariant,uImpact,uLogoProgress));
 // Keep the exact outgoing partial morph during a bounded song/seek handover.
 if(uHandover<.9999)col=mix(renderScene(p,uPreviousA,uPreviousB,uPreviousC),col,uHandover);
 col*=1.+uImpact*.16+uPulse*.14+crest*.23;
 col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,uSaturation);
 gl_FragColor=vec4(max(vec3(0.),col)*uPower,1.);
 #include <colorspace_fragment>
}`;
