export const STUDIO_LOOKS = ["Chrome tunnel", "Monochrome architecture", "Aurora silk", "Particle eclipse", "Acid kaleidoscope", "Fractal bloom", "Hyperspace spiral", "Liquid rainbow", "Neon mandala", "Op art ripples", "Cosmic jellyfish", "Prism vortex", "Electric cells", "Infinity lattice", "Alien topography", "Rainbow wormhole", "Crystal petals", "Liquid mercury", "Moire dream", "Solar iris", "Bass reactor", "Riddim crusher", "Shockwave core", "Razor vortex"];

export const LED_VERTEX = `varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`;
export const LED_FRAGMENT = `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime, uEnergy, uBass, uMids, uHighs, uPattern, uPower, uImpact;
  uniform vec3 uA, uB, uC;
  uniform float uStudio, uPreviousStudio, uLookMix, uSaturation, uMirror;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.)),f.x),f.y);}
  float fbm(vec2 p){float v=0.,a=.5; for(int i=0;i<5;i++){v+=a*noise(p);p=p*2.03+17.1;a*=.48;}return v;}
  vec3 renderLook(float uStudio){
    vec2 uv=vUv-.5; if(uMirror>.5) uv.x=abs(uv.x); uv.x*=1.8;
    float t=uTime*(.09+uEnergy*.16); float a=atan(uv.y,uv.x); float r=length(uv);
    float petals=5.+mod(uPattern,5.);
    float warp=sin(a*petals+t*3.+sin(r*18.-t*4.))*(.06+.12*uMids);
    vec2 q=uv; q*=mat2(cos(t*.35),-sin(t*.35),sin(t*.35),cos(t*.35));
    float tunnel=sin(22.*(r+warp)-t*(2.2+uBass*3.));
    float lattice=sin(q.x*(13.+uPattern))+cos(q.y*(16.+uPattern*.7)+t*1.3);
    float mandala=cos((a+sin(r*7.-t)*.3)*(8.+mod(uPattern,6.)))*sin(r*(24.+uMids*15.)-t*2.);
    float fluid=sin((q.x+sin(q.y*5.+t)*.22)*9.)*cos((q.y+sin(q.x*4.-t*.8)*.18)*11.);
    float interference=sin(q.x*25.+sin(q.y*8.+t)*5.)+sin(q.y*22.-t*1.4);
    float checker=sin((q.x+sin(q.y*4.+t*.4)*.2)*18.)*sin((q.y+cos(q.x*5.-t*.3)*.2)*18.);
    float spiral=sin(r*38.-a*(5.+mod(uPattern,4.))-t*2.2);
    float cellular=sin(fbm(q*5.+t*.08)*18.+r*12.-t);
    float ribbons=sin((q.y+sin(q.x*5.+t)*(.18+uMids*.18))*32.);
    float stars=step(.965,hash(floor((q/(.12+r*.08)+t*.015)*34.)))*2.-.6;
    vec2 hex=abs(fract(q*vec2(9.,15.)+vec2(t*.04,0.))-.5); float honey=sin((max(hex.x*.866+hex.y*.5,hex.y))*35.);
    float fractal=sin((fbm(q*4.+vec2(t*.05,-t*.03))+r)*24.-t*1.5);
    vec2 eyeUv=uv; eyeUv.x+=sin(t*.7)*.08; float iris=sin(length(eyeUv)*52.-t*3.)+smoothstep(.2,.02,length(eyeUv));
    float wobble=sin((r+sin(a*7.+t*2.)*.12)*31.-t*4.)*cos(a*3.-t);
    float zipper=sin((abs(q.x)+sin(q.y*7.-t)*.16)*42.-t*5.)+cos(q.y*13.+t);
    float silly=sin((q.y+sin(q.x*4.+t)*(.28+uBass*.22))*23.)+cos(a*5.+t*2.)*.65;
    float mode=mod(floor(uPattern),16.); float form=tunnel;
    if(mode>0.5) form=lattice*.55; if(mode>1.5) form=mandala; if(mode>2.5) form=fluid;
    if(mode>3.5) form=interference*.5; if(mode>4.5) form=checker; if(mode>5.5) form=spiral;
    if(mode>6.5) form=cellular; if(mode>7.5) form=ribbons; if(mode>8.5) form=stars;
    if(mode>9.5) form=honey; if(mode>10.5) form=fractal; if(mode>11.5) form=wobble;
    if(mode>12.5) form=iris; if(mode>13.5) form=zipper*.55; if(mode>14.5) form=silly*.58;
    float pulse=smoothstep(.82,-.18,abs(form*.72+mandala*.18));
    float bloom=exp(-4.2*r)*(1.+uBass*1.8);
    float spokes=.5+.5*cos(a*(6.+mod(uPattern,7.))+t*2.5+r*10.);
    vec3 col=mix(uA,uB,.5+.5*sin(tunnel+a*2.)); col=mix(col,uC,spokes*(.2+.55*uHighs));
    float background=.08+.22*fbm(q*3.+vec2(t*.03,-t*.02))+.14*(.5+.5*cos(r*13.-t));
    col*=background+pulse*(.85+uEnergy*1.05)+bloom*.72+uImpact*.45;
    if(uStudio>-.5){
      if(uStudio<.5){float rings=pow(max(0.,cos(log(r+.035)*18.-t*3.)),20.);float metal=.15+.85*pow(abs(cos(a*6.+sin(t*.2))),12.);col=vec3(.55,.72,.82)*(rings*metal+exp(-r*7.)*.12);}
      else if(uStudio<1.5){vec2 q=uv*vec2(9.,6.);float bars=step(.91,fract(q.x+sin(t*.15)*2.))*step(.2,fract(q.y-t*.4));float frames=pow(max(0.,cos(max(abs(uv.x),abs(uv.y)*1.8)*35.-t*1.3)),28.);col=vec3(bars*.7+frames)*(.4+uImpact*.6);}
      else if(uStudio<2.5){float silk=sin(uv.y*14.+sin(uv.x*4.+t*.2)*4.+fbm(uv*3.+t*.06)*7.);float folds=pow(.5+.5*silk,5.);col=mix(vec3(.02,.12,.2),mix(uA,uB,.5+.5*sin(uv.x*2.+t*.1)),folds)*(.25+folds);}
      else if(uStudio<3.5){float halo=exp(-abs(r-(.24+sin(a*3.+t*.2)*.015))*160.);float dust=step(.995,hash(floor((uv+vec2(t*.006,0.))*280.)))*smoothstep(.22,.5,r);col=mix(uA,vec3(1.),.7)*(halo+dust*.6)*(1.+uImpact*.3);}
      else {
        float look=uStudio-4.;
        vec2 z=uv; float field=0.;
        float phase=t*.45; float angle=a+phase*.25;
        if(look<.5){float k=abs(mod(angle,1.0472)-.5236);field=sin(cos(k)*r*32.+sin(sin(k)*r*28.+phase)*3.-phase*2.);}
        else if(look<1.5){for(int i=0;i<5;i++){z=abs(z)/max(dot(z,z),.18)-vec2(1.15+sin(phase)*.08,.85);field+=exp(-length(z)*2.)*.35;}}
        else if(look<2.5){field=sin(log(r+.025)*22.-angle*7.+phase*5.);}
        else if(look<3.5){field=sin(z.x*12.+sin(z.y*8.+phase)*3.)+cos(z.y*13.+sin(z.x*7.-phase)*3.);}
        else if(look<4.5){field=cos(angle*12.+sin(r*20.-phase)*2.)*sin(r*40.-phase*2.);}
        else if(look<5.5){field=sin(length(z-vec2(sin(phase)*.22,0.))*70.)+sin(length(z+vec2(.25,cos(phase)*.2))*72.);}
        else if(look<6.5){field=sin(r*35.-phase*2.+cos(angle*8.)*sin(r*10.-phase)*4.);}
        else if(look<7.5){field=sin(angle*6.+1./(r+.08)+phase*2.)*cos(log(r+.06)*18.-phase);}
        else if(look<8.5){vec2 c=z*10.;field=sin(c.x+sin(c.y+phase)*2.)*sin(c.y+cos(c.x-phase)*2.);}
        else if(look<9.5){field=cos(z.x*28.+phase)*cos(z.y*28.-phase)+sin((z.x+z.y)*18.);}
        else if(look<10.5){field=sin(fbm(z*5.+vec2(phase*.15,0.))*32.-phase);}
        else if(look<11.5){field=cos(angle*4.+phase+log(r+.02)*12.)+sin(1./(r+.08)-phase*3.);}
        else if(look<12.5){field=cos(angle*16.)*sin(r*32.-phase)+cos(angle*8.+phase);}
        else if(look<13.5){field=sin(z.x*8.+fbm(z*4.+phase*.1)*10.)*cos(z.y*9.-phase);}
        else if(look<14.5){field=sin(z.x*90.+sin(phase)*z.y*20.)+cos(z.y*88.+cos(phase)*z.x*20.);}
        else{field=cos(angle*24.+sin(r*8.-phase))*exp(-abs(r-.3-sin(phase)*.06)*8.)+sin(r*70.-phase*3.)*.25;}
        float v=.5+.5*sin(field*2.5+phase);
        col=.5+.5*cos(vec3(0.,2.094,4.188)+field*2.+phase*.35+look*.6);
        col*=.12+pow(v,2.)*(.85+uBass*.2);
        if(look>12.5&&look<13.5)col=vec3(.65,.8,.95)*(.12+pow(v,6.)*1.4);
      }
    }
    // Original drop looks: source-time motion, bass displacement, and transient impacts.
    if(uStudio>19.5){
      float bass=clamp(uBass,0.,1.);
      float hit=clamp(uImpact,0.,1.);
      float mid=clamp(uMids,0.,1.);
      float treble=clamp(uHighs,0.,1.);
      float phase=uTime*1.4;
      vec2 p=uv/(1.+bass*.22+hit*.12);
      float radius=max(length(p),.025);
      float angle=atan(p.y,p.x);
      vec3 cold=vec3(.08,.65,1.);
      vec3 hot=vec3(1.,.12,.035);
      if(uStudio<20.5){
        float depth=-log(radius)+phase*.65;
        float rail=pow(max(0.,cos(angle*8.+sin(depth*2.)*(.2+mid*.6))),24.);
        float rings=pow(max(0.,cos(depth*14.-bass*3.)),22.);
        float metal=pow(.5+.5*sin(angle*8.+depth*3.),8.);
        col=mix(cold,hot,hit)*((rail*.75+rings*.55)*smoothstep(.025,.12,radius)+metal*bass*.3);
        col+=vec3(.7,.85,1.)*exp(-radius*15.)*(.3+hit*2.);
      }else if(uStudio<21.5){
        float row=floor(p.y*18.);
        float slice=(hash(vec2(row,floor(phase*5.)))-.5)*hit*.18;
        vec2 grid=vec2(abs(p.x+slice),p.y)*(12.+bass*4.);
        float teeth=abs(fract(grid.x+sin(grid.y*.7+phase)*(.3+mid))-.5);
        float bars=1.-smoothstep(.025,.075,teeth);
        float gate=.22+.78*step(.35,fract(grid.y-phase*.7));
        col=mix(vec3(.5,.06,1.),vec3(.5,1.,.12),bass)*bars*gate;
        col+=vec3(1.)*pow(max(0.,1.-abs(p.x)*2.),16.)*hit*.7;
      }else if(uStudio<22.5){
        float shell=.25+bass*.09+sin(angle*6.+phase)*mid*.018;
        float rim=exp(-abs(radius-shell)*110.);
        float shock=pow(max(0.,cos(radius*42.-phase*4.-hit*3.)),32.);
        float shards=pow(max(0.,cos(angle*28.+phase)),40.)*exp(-abs(radius-shell-.1)*12.);
        col=mix(cold,vec3(.9,.2,1.),mid)*(rim*(.8+bass)+shock*hit+shards*treble);
        col+=vec3(.85,.95,1.)*rim*hit;
      }else{
        float twist=angle*7.+1.5/(radius+.08)-phase*2.+bass*2.;
        float blade=pow(max(0.,cos(twist)),18.);
        float cuts=.25+.75*pow(max(0.,cos(log(radius+.03)*22.-phase*3.)),8.);
        col=mix(vec3(1.,.12,.025),vec3(.2,.65,1.),.5+.5*sin(twist*.15))*blade*cuts*(.7+bass);
        col+=vec3(.8,.9,1.)*pow(blade,3.)*hit*.8;
      }
      col*=.65+clamp(uEnergy,0.,1.)*.55;
    }
    col=mix(vec3(dot(col,vec3(.2126,.7152,.0722))),col,uSaturation);
    float scan=1.; float pixels=1.;
    float edge=smoothstep(.72,.28,length(vec2(uv.x*.58,uv.y)));
    return col*scan*pixels*(.86+.14*edge)*uPower;
  }
  void main(){vec3 current=renderLook(uStudio); if(uLookMix<.999)current=mix(renderLook(uPreviousStudio),current,uLookMix);gl_FragColor=vec4(current,1.);}
`;
