export const MENAGERIE_VERTEX=`varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const MENAGERIE_FRAGMENT=`
precision highp float;
varying vec2 vUv;
uniform sampler2D uFrom,uTo,uPreviousFrom,uPreviousTo;
uniform float uBlend;
uniform vec4 uPreviousPose;
uniform float uPreviousBrightness;
uniform vec4 uWindow;
uniform float uMix,uPhase,uWarp,uZoom,uPower,uBrightness,uPalette,uMirror,uDiamond,uAspect,uFill,uSaturation;
vec4 subject(sampler2D tex,vec2 p){vec2 q=p+.5;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.)return vec4(0.);return texture2D(tex,q);}
vec3 paint(sampler2D fromTex,sampler2D toTex,float morph,float phase,float warp,float zoom,float brightness){
 vec2 p=vUv*uWindow.zw+uWindow.xy-.5;
 if(uDiamond>.5)p=vec2(p.x-p.y,p.x+p.y)*.5;
 if(uMirror>.5)p.x=abs(p.x);
 float ratio=uAspect/1.777778;
 p*=mix(vec2(max(1.,ratio),max(1.,1./ratio)),vec2(min(1.,ratio),min(1.,1./ratio)),uFill);
 vec2 bg=p;bg.x*=1.777778;
 float angle=atan(bg.y,bg.x),radius=length(bg);
 float rings=.5+.5*cos(radius*29.-phase*1.4+sin(angle*5.+phase*.4)*.8);
 float stripe=smoothstep(.35,.65,rings);
 vec3 low=vec3(.015,.019,.025),hi=vec3(.13,.15,.18);
 vec3 tintA=vec3(.9),tintB=vec3(.98);
 if(uPalette>.5&&uPalette<1.5){low=vec3(.025,.008,.06);hi=vec3(.19,.025,.28);tintA=vec3(.65,1.,.08);tintB=vec3(1.,.13,.65);}
 if(uPalette>1.5){low=vec3(.005,.025,.08);hi=vec3(.02,.12,.25);tintA=vec3(1.,.45,.04);tintB=vec3(.12,.85,1.);}
 vec3 background=mix(low,hi,stripe);
 p*=1.+warp*.9-zoom;
 float rotation=sin(phase*.41)*warp*.7;
 p=mat2(cos(rotation),-sin(rotation),sin(rotation),cos(rotation))*p;
 p.x+=sin(p.y*9.+phase)*warp;
 p.y+=sin(p.x*8.-phase*.71)*warp*.65;
 float bridge=sin(morph*3.14159265);
 vec2 flow=vec2(sin(p.y*6.+phase),cos(p.x*7.-phase))*.035*bridge;
 vec4 a=subject(fromTex,p+flow),b=subject(toTex,p-flow);
 float field=mix(a.a,b.a,morph)-.5+.035*bridge;
 float fill=smoothstep(-.009,.009,field),border=smoothstep(-.035,-.02,field);
 float wa=(1.-morph)*smoothstep(.46,.52,a.a),wb=morph*smoothstep(.46,.52,b.a);
 vec3 rgb=(a.rgb*wa+b.rgb*wb)/max(.0001,wa+wb);
 float luma=dot(rgb,vec3(.2126,.7152,.0722));
 float poster=floor(luma*4.+.5)/4.;
 vec3 foreground=vec3(poster);
 if(uPalette>.5)foreground=mix(tintA,tintB,.5+.5*sin(p.x*4.+phase*.27))*(.1+poster*.9);
 foreground=mix(vec3(dot(foreground,vec3(.2126,.7152,.0722))),foreground,uSaturation);
 vec3 col=mix(background,vec3(.005),border);col=mix(col,foreground,fill);
 return col*brightness;
}
void main(){
 vec3 col=paint(uFrom,uTo,uMix,uPhase,uWarp,uZoom,uBrightness);
 if(uBlend<.9999)col=mix(paint(uPreviousFrom,uPreviousTo,uPreviousPose.x,uPreviousPose.y,uPreviousPose.z,uPreviousPose.w,uPreviousBrightness),col,uBlend);
 gl_FragColor=vec4(col*uPower,1.);
 #include <colorspace_fragment>
}`;
