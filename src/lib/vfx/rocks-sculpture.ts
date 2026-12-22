import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

// One instanced batch per solid. The wall has its own perspective camera and
// depth buffer, independent of the audience camera or the aspect of the deck.
const vertex = `
varying vec3 n,p,finish;
void main(){
  mat3 m=mat3(instanceMatrix);
  vec3 s=vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2]));
  n=normalize(normalMatrix*m*(normal/s));
  vec4 v=modelViewMatrix*instanceMatrix*vec4(position,1.);
  p=v.xyz;
  finish=instanceColor;
  gl_Position=projectionMatrix*v;
}`;
const fragment = `
uniform vec3 key,fill;
uniform float clock,wonk;
uniform vec3 accent;
varying vec3 n,p,finish;
void main(){
  vec3 N=normalize(n),V=normalize(-p),R=reflect(-V,N);
  float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
  float polish=clamp(finish.z,0.,1.);
  // Soft reflected edges and a secondary, wavelength-dependent clear coat.
  float clear=abs(dot(R,normalize(vec3(.81,.43,.38)))-.35);
  vec3 spectral=.5+.5*cos(vec3(.15,2.24,4.33)+edge*11.+4.*R.y+1.9*R.x+clock*.35);
  vec3 ink=mix(key,fill,finish.x);
  float wrap=.5+.5*dot(N,normalize(vec3(-.5,.9,.4)));
  // Moving soft boxes and narrow strip reflections in brushed black chrome.
  float strip=abs(R.y+.33*R.x+.19*sin(clock*.27));
  float rim=abs(abs(R.x)-.76);
  float glint=pow(max(0.,dot(R,normalize(vec3(.45,.76,.53)))),36.);
  vec3 spec=vec3(.87,.95,1.)*(.82*exp(-strip*42.)+1.6*glint)
           +fill*exp(-rim*32.)+key*.53*exp(-abs(R.y+.68)*19.);
  float film=.5+.5*cos(8.*R.z+R.x*4.+p.y*.67+clock*.88);
  spec+=wonk*(.72*accent*pow(film,3.)*(.12+.88*edge)+.41*ink*exp(-abs(R.z-.4)*16.));
  // Broad coloured bounce and moving studio strips read on curved surfaces.
  float bounce=pow(max(0.,dot(N,normalize(vec3(.78,-.24,.59)))),3.);
  float sky=smoothstep(.04,.86,R.y);
  vec3 reflection=mix(accent,fill,sky)*(.044+.115*sky+.17*bounce);
  vec3 steel=ink*(.035+.18*wrap*wrap+.39*edge)+(spec+reflection)*(.14+finish.z*.86)+edge*.09;
  vec3 glaze=(.21*spectral*edge+exp(-clear*46.)*(vec3(.38)+.36*spectral))*polish;
  vec3 color=steel*(.105+.83*polish)+glaze+finish.y*(ink*(.58+.32*wrap)+.14*edge);
  float depth=max(0.,-p.z-9.4);
  gl_FragColor=vec4(color*exp(-.105*depth)+key*.014*(1.-exp(-.11*depth)),1.);
}`;

const tau=Math.PI*2;
const paints=[
 ["#164fff","#21edff"],["#ff0729","#00ffdb"],["#ff2905","#ffb219"],
 ["#6aff0d","#00ffac"],["#8225ff","#ff3ca9"],["#2282ef","#9affff"],
];

export function createSculpture(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(44,34/12.88,.1,80);
 const uniforms={key:{value:new T.Color()},fill:{value:new T.Color()},clock:{value:0},wonk:{value:0},accent:{value:new T.Color()}};
 const material=new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms});
 const pose=new T.Object3D(),pigment=new T.Color(),root=new T.Object3D(),matrix=new T.Matrix4();
 const batches:T.InstancedMesh[]=[];
 function batch(geometry:T.BufferGeometry,capacity:number){
  const mesh=new T.InstancedMesh(geometry,material,capacity);
  mesh.frustumCulled=false;
  mesh.setColorAt(0,pigment);
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
  scene.add(mesh);
  batches.push(mesh);
  return mesh;
 }
 const panel=batch(new RoundedBoxGeometry(1,1,1,1,.105),460);
 const bar=batch(new T.BoxGeometry(),800);
 const rim=batch(new T.TorusGeometry(1,.044,8,80),56);
 const hoop=batch(new T.TorusGeometry(1,.012,6,88),64);
 const crystal=batch(new T.OctahedronGeometry(1),100);
 const core=batch(new T.IcosahedronGeometry(1,2),64);
 const helix=batch(new T.TorusKnotGeometry(1,.17,224,12,2,3),6);
 const braid=batch(new T.TorusKnotGeometry(1,.096,288,10,3,5),4);
 const profile=[[.012,-.2],[.22,-.18],[.42,-.4],[.76,-.08],[.83,.07],[.93,.08],[1,0],[1,-.48],[.01,-.48]];
 const speaker=batch(new T.LatheGeometry(profile.map(([x,y])=>new T.Vector2(x,y)),72).rotateX(Math.PI/2),8);
 function place(mesh:T.InstancedMesh,x:number,y:number,z:number,w:number,h:number,d:number,rx:number,ry:number,rz:number,tone:number,emission=0,polish=1){
  pose.position.set(x,y,z);pose.rotation.set(rx,ry,rz,"ZXY");pose.scale.set(w,h,d);pose.updateMatrix();
  matrix.multiplyMatrices(root.matrix,pose.matrix);
  mesh.setMatrixAt(mesh.count,matrix);
  mesh.setColorAt(mesh.count++,pigment.setRGB(tone,emission,polish));
 }
 function group(x:number,y:number,z:number,rx:number,ry:number,rz:number,k=1){
  root.position.set(x,y,z);root.rotation.set(rx,ry,rz,"ZXY");root.scale.setScalar(k);root.updateMatrix();
 }
 function ring(mesh:T.InstancedMesh,r:number,z:number,tint:number,glow:number,rx=0,ry=0){
  place(mesh,0,0,z,r,r,r,rx,ry,0,tint,glow);
 }
 function tickRing(count:number,r:number,z:number,phase:number,len:number,tint:number){
  for(let j=0;j<count;j++){
   const a=j*tau/count+phase;
   place(bar,r*Math.cos(a),r*Math.sin(a),z,j%4===0?len:len*.42,.039,.06,0,0,a,tint,j%4===0?2:.34);
  }
 }
 function update(id:number,time:number,bass:number,pulse:number,build:number,opening:number,wonk=0,beat=time,high=0,variation=0){
  for(const mesh of batches)mesh.count=0;
  const t=time,drive=.6*bass+.4*pulse;
  const w=wonk,step=beat*Math.PI/4,roll=Math.sin(step*.5),snap=Math.sin(step);
  const shake=w*(.021+.04*drive+.064*opening);
  uniforms.wonk.value=w;
  uniforms.accent.value.set(["#ff148d","#ffe72f","#ff32ae","#bf00ff","#2afaff","#ec3eff"][id]);
  uniforms.key.value.set(paints[id][0]);uniforms.fill.value.set(paints[id][1]);uniforms.clock.value=t;
  // New colour washes develop over phrases without reallocating materials.
  if(variation){
   const shift=.032*Math.sin(beat*.013)+.095;
   uniforms.key.value.offsetHSL(shift,0,0);
   uniforms.fill.value.offsetHSL(shift,0,0);
   uniforms.accent.value.offsetHSL(shift,0,0);
  }
  const yaw=.24*Math.sin(t*.23)+shake*roll,pitch=.14*Math.sin(t*.36)+shake*.44*snap;
  camera.position.set(1.18*Math.sin(t*.19)+w*.74*roll,.65*Math.sin(t*.32)+w*.3*Math.sin(step*.64),12.65+build*1.83-.4*opening+.56*Math.cos(t*.37)+w*(.85-.52*snap-.52*drive));
  camera.lookAt(0,0,0);
  camera.rotateZ(.05*Math.sin(t*.27)+w*(.032*snap+.036*roll));
  // Recessed radial fins are anchored to a travelling outer cage. The
  // screen centre is left clear, even on the closest camera approach.
  group(0,0,0,0,0,0);
  const blades=9+id%3*3;
  for(let j=0;j<blades;j++){
   const q=(j+t*.37%blades+blades)%blades;
   const a=q*.52+t*.32+id*.86;
   const fade=Math.min(1,q,blades-q);
   const z=2.5-q*2.25;
   for(const sign of [-1,1]){
    const x=sign*(8.64+.91*Math.cos(a)+.64*w*Math.sin(a+step*.24));
    const trim=.25+.75*Math.pow(.5+.5*Math.cos(a-step*.25),4);
    const tint=id===1?Number(sign>0):.48+.46*Math.sin(a);
    const tilt=sign*(.37*Math.sin(a)+.17*roll);
    const y=(id%2===0?1.15:2.14)*Math.sin(a*1.28);
    const height=3.18+3.21*trim+1.16*opening;
    place(panel,x,y,z,1.46*Math.max(.001,fade),height,1.35,.22*snap,-sign*.68,tilt,tint,.001,.12);
    place(bar,x-sign*.39,y,z+.83,.07,height*.93,.09,.22*snap,-sign*.68,tilt,tint,fade*trim*(.3+drive+.65*opening));
   }
   if(id===2||id===5||variation)ring(hoop,4.75+.72*Math.cos(a),z-8,.5,.12*fade,.11*Math.sin(a),.63*Math.cos(a));
  }
  // Suspended satellites describe different orbits for each sculpture.
  // Reuse the room's existing batches and keep the foreground in focus.
  for(const side of [-1,1]){
   const ph=t*.34+side*.93+id;
   group(side*(6.3+.94*Math.sin(ph)),1.44*Math.cos(ph),-3.6+1.23*Math.cos(ph),pitch,-side*.49,side*t*.18,.8);
   if(id%3===0){
    for(let j=0;j<7;j++){
     const a=t*.6+j*.29,r=1.18+.13*j;
     ring(j%3?hoop:rim,r,-j*.22,j%2,.19+.15*drive,a,a*.32);
    }
   }else if(id%3===1){
    for(let j=0;j<14;j++){
     const a=j*tau/14,r=1.9+.36*Math.sin(ph+3*a);
     place(crystal,r*Math.cos(a),r*Math.sin(a),.8*Math.sin(3*a+t),.22,.28,.81,a,ph,a,j%2,.094);
    }
   }else{
    for(let j=0;j<12;j++){
     const a=j*tau/12,twist=t*.54+a;
     place(panel,Math.cos(a)*1.92,Math.sin(a)*1.92,Math.sin(twist*3.),1.54,.21,.29,twist,.27,a+.43,j%2,.14);
    }
   }
  }
  group(0,0,0,pitch,yaw,0,1+.12*opening+.028*drive);
  if(w>.01){
   // Small glints on independent corkscrew paths through the chambers.
   for(let i=0;i<64;i++){
    const q=(i*.618034+t*.095)%1;
    const a=i*2.4+q*2.3+t*.23;
    const r=3.5+2.4*Math.sin(a*3.4+i)*.5+1.2*q;
    const size=w*(.018+.066*high+.032*drive)*Math.sin(q*Math.PI);
    const k=Math.max(.0001,size);
    place(crystal,r*1.68*Math.cos(a),r*Math.sin(a),q*15-11,k,k*(1+opening*6),k,a,t,a,i%2,1.73);
   }
  }
  if(variation && id===0){
   // Corrugated bass turbine. Vanes follow a helix around each driver.
   for(const hand of [-1,1]){
    group(hand*3.28,.6*Math.sin(t*.5+hand),0,pitch,-hand*.54+yaw,hand*t*.3);
    place(speaker,0,0,.45,2.21,2.21,2.1,0,0,0,.25,.05);
    for(let j=0;j<36;j++){
     const a=j*tau/36,r=2.4+.38*Math.cos(a*6+step)+opening;
     place(panel,r*Math.cos(a),r*Math.sin(a),Math.sin(a*3+t),1.4,.29,.57,step*.31,a,a+.4,j%2,.18+drive*.45);
    }
    ring(hoop,1.98,.82,1,2);
   }
  }else if(variation && id===1){
   // An aperture of curved, overlapping articulated scales.
   group(0,0,-.7,yaw*.67,pitch,t*.27);
   for(let k=0;k<7;k++)for(let j=0;j<23;j++){
    const a=(j+k*.36)*tau/23,r=1.9+.44*k+.42*Math.cos(step-k*.57+3*a);
    const z=1.15*Math.sin(a*5+t-k*.48)-k*.41;
    place(panel,r*Math.cos(a),r*Math.sin(a),z,.98,.44+k*.11,.38,.55+drive,.34,a+.67,k%2,.08+.36*Math.pow(.5+.5*Math.cos(k-step),4));
   }
  }else if(variation && id===2){
   // Three counter-rotating flywheels with suspended chrome bearings.
   group(0,0,0,t*.34,t*.27,.37);
   for(let k=0;k<3;k++){
    const angle=k*tau/3+t*.33;
    const r=2.7+k*.52+opening*.35;
    ring(rim,r,0,k%2,.37,angle,0);
    for(let j=0;j<12;j++){
     const a=tau*j/12+t*(k===1?-.67:.53),y=r*Math.sin(a),q=.23+.15*drive;
     place(core,r*Math.cos(a),y*Math.cos(angle),y*Math.sin(angle),q,q,q,0,a,0,j%2,.09);
    }
   }
   place(core,0,0,0,1.12,1.12,1.12,t,t*.54,0,1,.19);
  }else if(variation && id===3){
   // A folded stack of independently rotating square frames.
   group(0,0,-1.25,.2+yaw,.36*Math.sin(t*.29),.35);
   for(let i=-9;i<=9;i++)for(let j=0;j<4;j++){
    const a=j*tau/4+.35*Math.sin(i*.42+t)+i*.11;
    const r=2.72+.36*Math.sin(i*.57+step)+opening*.46;
    const x=r*Math.cos(a),y=r*Math.sin(a),z=i*(.33+.1*build);
    place(panel,x,y,z,.47,r*2,.26,0,0,a,j%2,.04);
    place(bar,x*1.095,y*1.095,z,.05,r*2,.12,0,0,a,j%2,.25+1.4*Math.pow(.5+.5*Math.cos(i*.5+step),5));
   }
  }else if(variation && id===4){
   // Optical carousel with a planetary train of polished knots.
   group(0,0,0,pitch,yaw,t*.32);
   for(let j=0;j<6;j++){
    const a=j*tau/6,r=3.18+.43*Math.sin(step+a*2);
    place(helix,r*Math.cos(a),r*Math.sin(a),1.35*Math.cos(a*3+t),1,1,1,a+t*.6,a,t*.23,j%2,.41+drive);
   }
   ring(rim,2.07,0,1,.23);
  }else if(variation && id===5){
   // Double helix unfurls into faceted wings on each accent.
   group(0,0,0,pitch,yaw,roll*.2);
   for(let j=0;j<32;j++){
    const x=(j-15.5)*.49,a=x*Math.PI*.4+Math.PI*4+t*1.2,r=1.84+.45*bass+.5*opening;
    place(bar,x,0,0,.1,2*r,.1,a,0,0,.5,.56);
    for(const sign of [-1,1]){
     place(panel,x,sign*r*Math.cos(a),sign*r*Math.sin(a),.37,1.3+.6*Math.sin(x+step),.53,a,0,sign*.32,Number(sign>0),.3+.37*drive);
    }
   }
  }else if(id===0){
   // Four independent lathed drivers, floating dust caps and moving surrounds.
   for(const side of [-1,1]) for(const row of [-1,1]){
    const pump=drive*(row>0?.25:.48)+w*drive*.25;
    group(side*(1.88+.44*build),row*(1.76+.4*build),.41*Math.sin(t*1.9+row+side),pitch-row*.13,yaw-side*(.22+.37*build),.07*Math.sin(t),1+.065*opening);
    place(panel,0,0,-.81,3.59,3.46,1.36,0,0,0,0,.05);
    place(speaker,0,0,.18+pump,1.52,1.52,1.48,0,0,0,0,.13);
    place(core,0,0,.17+pump,.63,.63,.47,0,t,0,1,.17+drive*.34);
    for(let k=0;k<4;k++)ring(k===0?rim:hoop,[1.57,1.32,.72,.93][k],.42+pump-k*.08,k%2,.46+.86*drive);
    // A travelling crown of chrome fins floats clear of each cone.
    for(let j=0;j<24;j++){
     const a=j*tau/24+t*.23*row;
     const flex=.5+.5*Math.cos(4*a-step+side*.84);
     place(panel,1.56*Math.cos(a),1.56*Math.sin(a),.44+pump+.15*flex,
       .21+.16*flex,.102,.19+.32*flex,.24*side,.47*flex,a+.31,flex,.08+flex*.32);
    }
    tickRing(44,1.62,.59+pump,t*.12*row,.14,1);
   }
   // A sprung smile. The lower jaw opens independently of the drivers.
   if(w>.01){
    group(0,-.33,1.53,.07,yaw*.38,.06*roll,Math.min(1,w*1.35));
    const gap=.42+drive*.73+.18*snap;
    place(core,0,-.5*gap,0,2.13,.27+gap,.46,0,0,0,0,0,.12);
    for(let j=-6;j<=6;j++){
     const x=j*.29,y=.64*x*x*.32;
     for(const jaw of [-1,1]){
      const h=.39+.19*Math.cos(j)+.14*Number(j%3===0);
      place(panel,x,y+(jaw>0?.13:-gap),.56-.073*x*x,.232,h,.24,.1*jaw,.13*x,.35*x,1,.47+.35*Math.cos(step*.5+x));
     }
    }
   }
  }else if(id===1){
   // Interlocking two-colour iris. Alternate vanes tilt around their long axis.
   group(0,0,0,pitch*2,yaw*2,t*.24+w*.22*snap);
   for(let tier=0;tier<2;tier++){
    const r=2.03+tier*1.33+.24*drive+.36*w;
    for(let j=0;j<24;j++){
     const a=j*tau/24+(tier?-t*.62:0),tint=.5+.5*Math.tanh(5*Math.cos(a+t*.24));
     const x=r*Math.cos(a),y=r*Math.sin(a),z=(.36+w*.77)*Math.sin(a*4+t)-tier*1.72;
     const tilt=.57+.42*Math.sin(a*3+t*.7)+.3*build;
     place(panel,x,y,z,2.47,.68,.52,tilt+w*.52*snap,.23,a+.46,tint,.22);
     place(bar,x,y,z+.41,2.26,.09,.09,tilt,.23,a+.46,tint,1.24+drive);
    }
   }
   place(core,0,0,.3,1.16,1.16,1.16,t*.42,t*.31,0,0,.02);
   ring(hoop,1.35,.65,1,1.6,.43,t*.72);
  }else if(id===2){
   // Braided molten cables, carried through a sequence of gimbal bearings.
   group(0,0,0,.57*Math.sin(t*.29)+w*.36*snap,t*.32+w*roll,t*.18,1+.09*opening);
   if(w>.01)for(let j=0;j<24;j++){
    const a=tau*j/24,r=2.6+.41*Math.sin(4*a+step);
    const k=w*(.16+.14*Math.sin(3*a+t));
    place(core,r*Math.cos(a),r*Math.sin(a),1.3*Math.sin(3*a+t),k,k,k,0,t,a,1,.9+drive);
   }
   place(helix,0,0,0,2.12,2.12,2.12,0,0,0,0,.52+drive*.36);
   place(braid,0,0,0,1.52+shake,1.52-shake,1.52,0,t*.35,0,1,.96+drive);
   for(let k=0;k<6;k++)ring(k%2?hoop:rim,3.04+k*.14,0,k%2,k%2?1.12:.095,k*.5,t*.26+k*.8);
   // Separate pearls run down the braid, diving behind the hot core.
   for(let j=0;j<32;j++){
    const a=t*.59+tau*j/32,rad=2.42+.82*Math.sin(3*a+t*.35);
    const size=.1+.12*(.5+.5*Math.cos(a*4-step));
    place(core,rad*Math.cos(a),rad*Math.sin(a),1.95*Math.cos(3*a+t*.35),size,size,size,0,t,a,j%2,.29);
   }
   place(core,0,0,0,.87,.87,.87,t,0,0,1,.89);
  }else if(id===3){
   // Cube made of floating, individually extruded cells. Reveal the inner die.
   group(0,0,0,.52+.21*Math.sin(t*.5),t*.38,.22*Math.cos(t*.45),.9+.06*opening);
   for(let x=-3;x<=3;x++)for(let y=-3;y<=3;y++)for(let z=-3;z<=3;z++){
    if(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))!==3)continue;
    const wave=Math.pow(.5+.5*Math.cos(t*2.1+(x+y+z)*.86),4);
    const q=.73+wave*.13+.15*drive+.15*opening;
    const bend=w*(.35*y*(roll+.32*drive)+.62*wave*snap);
    const k=q+w*(.26*wave+.28*opening);
    const u=k*(x*Math.cos(bend)-z*Math.sin(bend)),v=k*(z*Math.cos(bend)+x*Math.sin(bend));
    const h=y*q+w*.41*Math.sin(step+x*.8+z*.45);
    const side=.61-w*.22*wave;
    place(panel,u,h,v,side,side,side,.41*w*wave,-bend,.22*w*snap,wave,.014+.22*wave);
    place(bar,u,h,v,side*.72,side*.72,side+.05,.41*w*wave,-bend,.22*w*snap,1,.025+1.24*wave);
   }
   place(crystal,0,0,0,2.35,2.35,2.35,t,0,t,1,1.4);
  }else if(id===4){
   for(let j=0;j<3;j++){
    group((j-1)*(3.27+w*1.11),.51*(1-w)*Math.sin(j+t*.46)+w*(.85+.6*Math.cos(j-1+t)),-Math.abs(j-1)*1.38,t*.16+j,yaw*2+j,t*.21,j===1?1-w*.08:.69);
    place(braid,0,0,0,2.36,2.36,2.36,0,0,0,j%2,.46+drive*.5);
    ring(rim,2.83,0,1,.12);
    tickRing(48,2.59,.12,t*.6,.35,0);
    place(core,0,0,0,1.17,1.17,1.17,t*.5,t*.2,0,.7,.19);
   }
  }else{
   // A rotating crystal cluster enclosed by three independently precessing orbits.
   group(0,0,0,.31+t*.14,.18+t*.24,t*.08);
   for(let j=0;j<32;j++){
    const a=tau*j*.618034,b=Math.acos(1-2*(j+.5)/32);
    const r=2.16+.51*build+.56*Math.sin(t*.82+j*4.2)+drive*.28;
    place(crystal,r*Math.sin(b)*Math.cos(a),r*Math.sin(b)*Math.sin(a),r*Math.cos(b),.64,.62,1.19+.39*drive+.86*build+w*(.49+.44*Math.sin(a*4+step)),b,0,a+Math.PI/2,j%2,.086);
   }
   for(let j=0;j<3;j++){
    ring(rim,3.14+j*.32,0,0,.14,t*.26+j,2*j);
    ring(hoop,3.26+j*.32,0,1,1.31,t*.26+j,2*j);
   }
   place(core,0,0,0,1.26,1.26,1.26,0,t,0,1,1.75);
  }
  for(const mesh of batches){
   mesh.visible=mesh.count>0;
   if(mesh.visible){mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor!.needsUpdate=true;}
  }
 }
 function dispose(){
  for(const mesh of batches){mesh.geometry.dispose();mesh.dispose();}
  material.dispose();
 }
 return {scene,camera,update,dispose,uniforms};
}
