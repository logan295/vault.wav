import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export type VenueArchitectureKind='mainstage'|'hangar'|'panorama'|'fossil'|'festival'|'fingerclub'|'shrine'|'portal'|'cathedral'|'warehouse'|'prism'|'bunker'|'halo'|'circular';
export type ArchitectureFinish='steel'|'paint'|'grille'|'concrete'|'brass'|'trim';
type V3=[number,number,number];
export const VENUE_ARCHITECTURE_KINDS:VenueArchitectureKind[]=['mainstage','hangar','panorama','fossil','fingerclub','shrine','portal','cathedral','warehouse','prism','bunker','halo','circular'];
const largeKinds:VenueArchitectureKind[]=['mainstage','hangar','panorama','fossil'];
/** Static, batched architectural dressing. Coordinates deliberately stay outside the show surfaces. */
export function createVenueArchitecture(kind:VenueArchitectureKind){
 kind=kind==='festival'?'fossil':kind;
 const parts:Record<ArchitectureFinish,THREE.BufferGeometry[]>={steel:[],paint:[],grille:[],concrete:[],brass:[],trim:[]};
 const add=(finish:ArchitectureFinish,g:THREE.BufferGeometry,p:V3,r?:V3)=>{if(r)g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r)));g.translate(...p);parts[finish].push(g);};
 const box=(f:ArchitectureFinish,p:V3,size:V3,r?:V3)=>add(f,new THREE.BoxGeometry(...size),p,r);
 const rod=(f:ArchitectureFinish,a:V3,b:V3,r=.035)=>{const from=new THREE.Vector3(...a),to=new THREE.Vector3(...b),delta=to.clone().sub(from);const g=new THREE.CylinderGeometry(r,r,delta.length(),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...from.add(to).multiplyScalar(.5).toArray());parts[f].push(g);};
 const ring=(f:ArchitectureFinish,p:V3,radius:number,tube:number,r:V3=[Math.PI/2,0,0])=>add(f,new THREE.TorusGeometry(radius,tube,5,48),p,r);
 const grille=(p:V3,w:number,h:number)=>{box('paint',p,[w,h,.12]);for(let i=0;i<Math.ceil(w/.12);i++)box('grille',[p[0]-w/2+.06+i*.12,p[1],p[2]+.072],[.026,h*.86,.018]);};
 const flightcase=(x:number,z:number,scale=1)=>{box('paint',[x,.58*scale,z],[1.25*scale,1.05*scale,.8*scale]);for(const side of [-1,1])for(const y of [.12,1.07])box('steel',[x,y*scale,z+side*.41*scale],[1.3*scale,.04*scale,.035]);for(const sx of [-1,1])for(const sz of [-1,1]){box('steel',[x+sx*.6*scale,.58*scale,z+sz*.4*scale],[.04*scale,1.04*scale,.04*scale]);add('paint',new THREE.CylinderGeometry(.075*scale,.075*scale,.05,8),[x+sx*.45*scale,.045,z+sz*.25*scale],[Math.PI/2,0,0]);}box('steel',[x,.6*scale,z+.417*scale],[.25*scale,.07*scale,.045]);};
 const barrier=(x:number,z:number,w:number)=>{for(const side of [-1,1]){rod('steel',[x+side*w/2,.1,z],[x+side*w/2,1.05,z],.035);box('steel',[x+side*w/2,.045,z],[.5,.07,.5]);}rod('steel',[x-w/2,1.04,z],[x+w/2,1.04,z],.04);for(let i=1;i<Math.ceil(w/.22);i++)rod('grille',[x-w/2+i*.22,.16,z],[x-w/2+i*.22,.94,z],.016);};
 const suspension=(x:number,y:number,z:number,length:number)=>{box('paint',[x,y-.16,z],[.3,.36,.32]);rod('steel',[x,y-.34,z],[x,y-length,z],.016);ring('steel',[x,y-length,z],.085,.018,[0,0,0]);box('brass',[x-.08,y+.02,z+.18],[.06,.11,.025]);};
 const door=(x:number,z:number,w:number,h:number)=>{box('paint',[x,h/2,z],[w,h,.13]);for(const side of [-1,1])box('steel',[x+side*(w/2+.035),h/2,z+.08],[.07,h+.1,.07]);box('steel',[x,h+.035,z+.08],[w+.14,.07,.07]);box('steel',[x+w*.33,h*.49,z+.1],[.04,.29,.04]);box('trim',[x,h+.2,z+.085],[w*.48,.1,.025]);};
 const big=largeKinds.includes(kind);
 if(big){
  // Stage production hardware, catwalks and side-stage infrastructure.
  for(const side of [-1,1]){
   for(const z of [-12,-5]){box('steel',[side*16,.08,z],[1,.16,1]);for(const dx of [-.34,.34])for(const dz of [-.34,.34])add('steel',new THREE.CylinderGeometry(.035,.035,.07,6),[side*16+dx,.18,z+dz]);}
   for(const z of [-11,-7,-3])suspension(side*15.6,17.8,z,1.8);
   rod('paint',[side*16.35,16.7,-12],[side*16.35,1.3,-12],.055);
   for(let i=0;i<3;i++)flightcase(side*(18.4+i*1.45),-11.8,1.1);
   for(let i=0;i<4;i++)box('grille',[side*(9.5+i*1.9),.75,-2.43],[1.5,.54,.025]);
   box('steel',[side*17.9,1.1,-7.8],[.08,.1,8]);
   for(const z of [-11,-9,-7,-5]){rod('steel',[side*18,1.15,z],[side*18,2.25,z],.028);}
   rod('steel',[side*18,2.25,-11],[side*18,2.25,-5],.035);
   for(let i=0;i<4;i++){box('paint',[side*19.1,.12+i*.24,-4.1-i*.45],[1.9,.24,.5]);box('trim',[side*19.1,.25+i*.24,-3.85-i*.45],[1.85,.025,.025]);}
   for(let i=0;i<3;i++)ring('paint',[side*(17.1+i*.46),1.24,-8],.3+i*.018,.025);
  }
  for(let i=0;i<8;i++)barrier((i-3.5)*3.9,3.2,3.5);
  // LED rear service spine and support hardware stay behind the existing LED coordinates.
  for(const x of [-26,-20,-14,-7,0,7,14,20,26]){box('paint',[x,8.3,-14.1],[.22,14.5,.3]);box('steel',[x,15.6,-14.1],[.75,.22,.65]);}
  for(const y of [3,8,13])rod('steel',[-29,y,-14],[29,y,-14],.045);
  if(kind==='hangar'){
   for(const z of [-14,-2,10,22])for(const side of [-1,1]){
    box('steel',[side*30.7,10.1,z],[.55,20.2,.6]);rod('steel',[side*30.7,19.8,z],[0,23.2,z],.14);
    rod('steel',[side*30.7,16.7,z],[side*25,20.5,z],.065);
    for(let i=0;i<6;i++)box('paint',[side*30.85,2+i*3,z+5.5],[.22,2.7,10.8]);
   }
   for(const side of [-1,1]){box('paint',[side*30.4,5,6],[.3,10,1.25]);for(let i=0;i<7;i++)box('grille',[side*30.35,2+i*.66,6],[.35,.12,1]);}
  }else if(kind==='panorama'){
   for(const side of [-1,1])for(const x of [30.5,33]){box('steel',[side*x,7.3,-10.5],[.22,14.6,.3]);box('concrete',[side*x,.3,-10.5],[2,.6,2]);rod('steel',[side*x,14.4,-10.5],[side*(x-2),1,-12],.045);}
   for(const side of [-1,1])for(let i=0;i<8;i++)grille([side*29.3,12.5-i*.52,-4.7+i*i*.005],1.25,.45);
  }else if(kind==='fossil'){
   for(const side of [-1,1])for(const z of [-10,-6]){box('steel',[side*31,8,z],[.26,16,.35]);rod('steel',[side*31,14,z],[side*28,1,z-1.4],.05);box('concrete',[side*31,.22,z],[1.5,.44,1.5]);}
  }else{
   for(const side of [-1,1])for(let i=0;i<3;i++){box('paint',[side*(19.2+i*2),9,-10.9],[.3,15.3,.8]);box('steel',[side*(19.2+i*2),1.6,-10.9],[1.4,.24,1.8]);}
  }
 }else if(kind==='fingerclub'){
  // A modular deck, nosing and suspension hardware give the LED installation scale.
  for(let step=0;step<3;step++) box('trim',[0,.208+step*.2,-.575-step*.5],[7.96,.022,.044]);
  for(let bay=-7;bay<=7;bay++){
   const x=bay*2;
   box('paint',[x,.34,-1.965],[1.96,.59,.05]);
   box('trim',[x,.68,-1.966],[1.96,.027,.045]);
  }
  for(const x of [-12,-6,0,6,12]){
   const z=-11.32+Math.max(0,Math.abs(x)-6)*Math.tan(.29);
   const bottom=Math.abs(x)>10?8.1:9.15;
   rod('steel',[x,bottom,z],[x,10.89,z],.018);
   box('steel',[x,10.82,z],[.22,.14,.24]);
  }
  for(const side of [-1,1])for(let speaker=0;speaker<5;speaker++){
   const z=-7.535+speaker*.05;
   for(let slat=0;slat<7;slat++)box('grille',[side*16,5.8-speaker*.6+slat*.061,z],[.94,.021,.025]);
  }
  for(const side of [-1,1]){
   for(const z of [-9,-3,3,9,15,21]){
    box('steel',[side*17.5,5.1,z],[.26,10.2,.3]);box('steel',[side*17.5,.15,z],[.75,.3,.8]);
    box('paint',[side*17.22,8.9,z],[.45,.6,2.2]);for(let i=0;i<9;i++)box('grille',[side*16.98,8.9,z-.85+i*.21],[.025,.4,.04]);
   }
   for(const z of [-7,1,9,17,25]){rod('paint',[side*17.2,10.1,z],[side*17.2,10.1,z+3.5],.075);rod('steel',[side*17.2,10.3,z],[side*16.5,10.3,z],.03);}
   for(let i=0;i<3;i++)flightcase(side*(12.5+i*1.45),-10.6,.8);
   for(let i=0;i<6;i++)box('paint',[side*17.55,2.65,-1+i*5.8],[.25,4.5,.8]);
   for(const z of [-6,2,10,18])suspension(side*12,10.65,z,1.3);
   for(let i=0;i<3;i++)ring('paint',[side*(11.2+i*.42),.73,-5.9],.25,.023);
   door(side*12.8,31.6,1.9,2.65);
  }
  for(let i=0;i<8;i++)barrier((i-3.5)*3.4,1.5,3.05);
 }else if(kind==='shrine'){
  for(const side of [-1,1]){
   for(const z of [-11,-3,5,13,21,28]){
    box('brass',[side*14.65,5.35,z],[.12,.08,.2]);rod('brass',[side*14.65,5.4,z],[side*13.25,6.3,z],.025);
    box('paint',[side*14.9,8.35,z],[.18,2.5,.65]);
   }
   for(const z of [-10,0,10,20])suspension(side*5.6,13,z,1.5);
   for(let i=0;i<3;i++)flightcase(side*(10.1+i*1.12),-14.5,.72);
   door(side*9,30.3,1.8,3.2);
   box('concrete',[side*12.3,7.1,30.5],[5.6,14.2,.4]);
   for(let i=0;i<10;i++)box('brass',[side*13.7,6.63,-12+i*4.5],[.1,.055,4.25]);
  }
  box('concrete',[0,10.6,30.5],[19,7.2,.4]);
  for(let i=0;i<4;i++)grille([(i-1.5)*3.7,.67,-8.91],3.3,.65);
 }else if(kind!=='circular'){
  const width=7.2;
  for(const side of [-1,1]){
   for(const z of [-5,-1,3,7]){box('steel',[side*width,2.8,z],[.2,5.6,.24]);box('steel',[side*width,.08,z],[.55,.16,.55]);rod('steel',[side*width,4.5,z],[side*(width-1.2),5.5,z],.045);}
   for(let i=0;i<12;i++)box('paint',[side*7.12,2.7,-.6+i*.7],[.12,3.3,.33]);
   rod('paint',[side*6.95,4.95,-5],[side*6.95,4.95,8],.055);
   for(const z of [-4.5,1.5,6.5])suspension(side*5.3,5.45,z,.65);
   for(let i=0;i<2;i++)flightcase(side*(5.75+i*.67),-5.1,.5);
   for(let i=0;i<2;i++)ring('paint',[side*(5.3+i*.35),.64,-4.7],.22,.019);
   door(side*5.3,8.9,1.3,2.5);
   for(let i=0;i<4;i++)grille([side*6.25,4.25-i*.37,-3.65+i*i*.018],.65,.32);
  }
  for(let i=0;i<3;i++){rod('steel',[-7.1,5.5,-2+i*4],[7.1,5.5,-2+i*4],.075);box('paint',[0,5.35,-2+i*4],[.9,.12,.28]);}
  if(kind==='cathedral'){
   for(const z of [-4.6,-.2,4.3])for(const side of [-1,1]){rod('concrete',[side*6.85,1,z],[side*6.85,3.8,z],.16);rod('concrete',[side*6.85,3.8,z],[0,6.2,z],.14);rod('brass',[side*6.72,3.8,z+.05],[0,6.04,z+.05],.025);}
  }else if(kind==='warehouse'){
   for(const side of [-1,1])for(const z of [-3,2,7]){box('concrete',[side*7.38,2.45,z],[.35,4.9,1]);box('steel',[side*7.16,1.2,z],[.08,2.4,.9]);}
  }else if(kind==='bunker'){
   for(const z of [-4.8,-1,3,7]){box('concrete',[0,5.3,z],[14.7,.55,.65]);for(const side of [-1,1])box('concrete',[side*7,2.6,z],[.5,5.2,.65]);}
   for(const side of [-1,1])for(const z of [-3,2,7]){box('paint',[side*6.85,4,z],[.3,.8,1.8]);for(let i=0;i<8;i++)box('grille',[side*6.65,3.7+i*.085,z],[.02,.025,1.6]);}
  }else if(kind==='halo'){
   ring('steel',[0,4.72,1.1],5.15,.075);ring('paint',[0,4.73,1.1],4.95,.12);
   for(let i=0;i<8;i++){const a=i*Math.PI/4;rod('steel',[Math.cos(a)*5.15,4.75,1.1+Math.sin(a)*5.15],[Math.cos(a)*5.15,5.55,1.1+Math.sin(a)*5.15],.018);}
  }else if(kind==='prism'){
   for(const side of [-1,1])for(let i=0;i<4;i++){box('paint',[side*6.75,2.7,-3.6+i*2.5],[.28,4.5,1.8],[0,side*.18,side*.08]);rod('steel',[side*6.45,.5,-3.5+i*2.5],[side*6.95,4.8,-3.5+i*2.5],.045);}
  }else if(kind==='portal'){
   for(const side of [-1,1])for(const z of [-3.8,2.6]){ring('steel',[side*6.1,2.8,z],.65,.075,[0,Math.PI/2,0]);box('paint',[side*6.1,.5,z],[.9,1,1.5]);rod('steel',[side*6.1,1,z],[side*6.1,4.8,z],.05);}
  }
 }
 const result={} as Partial<Record<ArchitectureFinish,THREE.BufferGeometry>>;
 for(const finish of Object.keys(parts) as ArchitectureFinish[]){if(!parts[finish].length)continue;const geometry=mergeGeometries(parts[finish],false)!;for(const part of parts[finish])part.dispose();geometry.computeBoundingBox();geometry.computeBoundingSphere();result[finish]=geometry;}
 return result;
}
