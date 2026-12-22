shader_type spatial;
render_mode unshaded, blend_add, cull_disabled, depth_draw_never, fog_disabled;
uniform vec3 tint;
uniform float power;
uniform bool laser;
uniform float haze_phase;
void fragment(){
 float axial=UV.y;
 float x=abs(UV.x*2.-1.);
 float width=laser?.37+.58*axial:.075+.925*axial;
 float p=x/width;
 float core=exp(-p*p*(laser?91.:5.4));
 float scatter=exp(-p*p*(laser?5.:2.6));
 float endfade=1.-smoothstep(.68,1.,axial);
 float air=.82+.09*sin(axial*37.+haze_phase)+.09*sin(axial*72.-haze_phase*1.7);
 float value=(core*(laser?2.8:.225)+scatter*(laser?.10:.088))*air*endfade;
 ALBEDO=tint*value*power;
 ALPHA=1.;
}
