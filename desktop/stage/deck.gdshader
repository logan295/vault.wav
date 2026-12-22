shader_type spatial;
render_mode unshaded, fog_disabled;
uniform vec3 ink;
uniform vec3 fire;
uniform float power;
uniform float punch;
uniform float form;
uniform float beat;
uniform float sweep;
void fragment(){
 vec2 p=(UV-.5)*vec2(38.,25.);
 float sheen=.54+.32*sin(p.y*116.+sin(p.x*3.)*3.)+.14*sin(p.y*250.);
 float f=0.;
 for (int i=0;i<5;i++){
   float x=abs(p.x)-(float(i)*2.9+.65+sin(beat*.26+float(i))*.46+sweep);
   f+=exp(-abs(x)*2.4);
 }
 vec3 color=mix(ink,fire,.5+.5*sin(p.x*1.25+beat*.36));
 float g=min(abs(fract(p.x*.45)-.5),abs(fract(p.y*.45)-.5));
 vec2 uv=vec2(p.x*.68,p.y+8.);
 float radial=length(uv);
 if(form>.5)radial=abs(uv.y)+abs(uv.x)*.7;
 if(form>1.5)radial=max(abs(uv.y),abs(uv.x));
 if(form>2.5)radial=abs(uv.y)+1.65*sin(abs(uv.x)*1.42+beat*.785);
 float front=abs(radial-18.*(1.-punch));
 float shock=punch*(.7*exp(-front*5.)+.21*exp(-abs(front-.65)*7.));
 ALBEDO=color*power*(shock+.012+.18*f*sheen+(.026+.10*f)*exp(-g*120.))*(1.-smoothstep(.04,.54,abs(UV.y-.5)));
}
