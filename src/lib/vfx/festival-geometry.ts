import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export type Point3=[number,number,number];
export const PORTAL_WIDTH=28;
/** One continuous surface: rear wall, a radius-four bend, then an overhead LED roof. */
export function canopyProfile():[number,number][] {
 const points:[number,number][]=[];
 for(let i=0;i<=12;i++)points.push([2+10*i/12,-13]);
 for(let i=1;i<=24;i++){const a=i/24*Math.PI/2;points.push([12+4*Math.sin(a),-9-4*Math.cos(a)]);}
 for(let i=1;i<=6;i++)points.push([16,-9+5*i/6]);
 return points;
}
export function createCanopyGeometry(){
 const profile=canopyProfile(),lengths=[0];
 for(let i=1;i<profile.length;i++)lengths.push(lengths[i-1]+Math.hypot(profile[i][0]-profile[i-1][0],profile[i][1]-profile[i-1][1]));
 const positions:number[]=[],uv:number[]=[],indices:number[]=[];
 profile.forEach(([y,z],i)=>{positions.push(-PORTAL_WIDTH/2,y,z,PORTAL_WIDTH/2,y,z);uv.push(0,lengths[i]/lengths.at(-1)!,1,lengths[i]/lengths.at(-1)!);if(i){const a=(i-1)*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function rodGeometry(from:Point3,to:Point3,radius=.04){
 const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),delta=b.clone().sub(a);
 const g=new THREE.CylinderGeometry(radius,radius,delta.length(),6);g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...a.add(b).multiplyScalar(.5).toArray());return g;
}
export function mergeOwned(parts:THREE.BufferGeometry[]){const combined=mergeGeometries(parts,false)!;for(const p of parts)p.dispose();combined.computeBoundingSphere();return combined;}
export function trussGeometry(from:Point3,to:Point3){
 const a=new THREE.Vector3(...from),b=new THREE.Vector3(...to),axis=b.clone().sub(a).normalize(),helper=Math.abs(axis.z)>.9?new THREE.Vector3(1,0,0):new THREE.Vector3(0,0,1);
 const u=new THREE.Vector3().crossVectors(axis,helper).normalize().multiplyScalar(.23),v=new THREE.Vector3().crossVectors(axis,u).normalize().multiplyScalar(.23);
 const at=(t:number,s:number,q:number)=>a.clone().lerp(b,t).addScaledVector(u,s).addScaledVector(v,q).toArray() as Point3;
 const rods:THREE.BufferGeometry[]=[];for(const s of [-1,1])for(const q of [-1,1])rods.push(rodGeometry(at(0,s,q),at(1,s,q),.047));
 const count=Math.ceil(a.distanceTo(b)/1.2);for(let i=0;i<count;i++)for(const side of [-1,1]){rods.push(rodGeometry(at(i/count,side,-1),at((i+1)/count,side,1),.022));rods.push(rodGeometry(at(i/count,-1,side),at((i+1)/count,1,side),.022));}
 return mergeOwned(rods);
}
export function createFestivalSteel(){
 const parts:THREE.BufferGeometry[]=[];
 const truss=(a:Point3,b:Point3)=>parts.push(trussGeometry(a,b));
 for(const side of [-1,1]){
  for(const z of [-3,-13])truss([side*16,0,z],[side*16,18,z]);
  truss([side*16,18,-3],[side*16,18,-13]);
  truss([side*16,17.6,-4],[side*2,19.3,-9]);
  truss([side*16,17.6,-4],[side*22,12,-2]);
  truss([side*29,0,-8],[side*29,15.8,-8]);truss([side*21,15.8,-8],[side*29,15.8,-8]);
  for(const x of [18,20.7])truss([side*x,0,-7],[side*x,12,-7]);
  for(const y of [4,7,10,13])truss([side*14.8,y,-7],[side*20.8,y,-7]);
  for(const x of [16,25])parts.push(rodGeometry([side*x,15.8,-5],[side*x,7.2,-5],.014));
 }
 for(const z of [-3,-8,-13])truss([-16,18,z],[16,18,z]);
 return mergeOwned(parts);
}
export function createWingGeometry(){
 const s=new THREE.Shape();s.moveTo(0,1);s.lineTo(1.3,.4);s.lineTo(7.7,11.2);s.lineTo(5.4,17.3);s.lineTo(3.5,15);s.lineTo(.4,4);s.closePath();
 const g=new THREE.ExtrudeGeometry(s,{depth:.32,bevelEnabled:true,bevelSegments:1,steps:1,bevelSize:.07,bevelThickness:.06});g.computeVertexNormals();return g;
}

/** Open-bottom, arched LED portal with real depth between successive layers. */
export function createPortalGeometry(){
 const path:[number,number][]=[[-15,2.2],[-15,7.2]];
 for(let i=1;i<=64;i++){const a=Math.PI-i/64*Math.PI;path.push([Math.cos(a)*15,7.2+Math.sin(a)*10.5]);}
 path.push([15,2.2]);const positions:number[]=[],uv:number[]=[],indices:number[]=[];
 for(let i=0;i<path.length;i++){
  const previous=path[Math.max(0,i-1)],next=path[Math.min(path.length-1,i+1)],dx=next[0]-previous[0],dy=next[1]-previous[1],length=Math.hypot(dx,dy),nx=-dy/length*.24,ny=dx/length*.24;
  for(const side of [-1,1]){const x=path[i][0]+nx*side,y=path[i][1]+ny*side;positions.push(x,y,0);uv.push((x+15.25)/30.5,(y-1.95)/16);}
  if(i){const a=(i-1)*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
 }
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingSphere();return g;
}
