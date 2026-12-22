import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
type V=[number,number,number];
/** Tapered, curved bone with rings that follow a stable Frenet frame. */
function bone(points:V[],radius:number,tip=.015){
 const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p))),n=40,rings=12,frames=curve.computeFrenetFrames(n,false),p:number[]=[],uv:number[]=[],idx:number[]=[];
 for(let i=0;i<=n;i++){const t=i/n,c=curve.getPointAt(t),r=tip+(radius-tip)*Math.pow(1-t,.65);for(let j=0;j<=rings;j++){const a=j/rings*Math.PI*2,ridge=1+.055*Math.cos(a*5+t*17),v=c.clone().addScaledVector(frames.normals[i],Math.cos(a)*r*ridge).addScaledVector(frames.binormals[i],Math.sin(a)*r*ridge*.8);p.push(...v.toArray());uv.push(j/rings,t);if(i&&j){const k=i*(rings+1)+j;idx.push(k,k-1,k-rings-1,k-1,k-rings-2,k-rings-1);}}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
export function createFossilArch(){
 const parts:THREE.BufferGeometry[]=[];
 for(const s of [-1,1]){
  for(let i=0;i<12;i++){const x=2.6+i*2.25,y=18.5-Math.pow(x/29,1.8)*11.4;
   parts.push(bone([[s*x,y,-4.6],[s*(x+1.1),y-.25,-4.1],[s*(x+2.8),y-1.2,-4.8]],1.95,1.25));
   const h=2.7+(1-i/12)*4.6+(i%3===0?1.3:0);
   parts.push(bone([[s*x,y+.5,-4],[s*(x-.35),y+h*.5,-3.7],[s*(x-1.2),y+h,-4.8]],1.15));
   parts.push(bone([[s*(x+.5),y-.4,-3.9],[s*(x+.4),y-2,-3.2],[s*(x-.7),y-2.7,-3.6]],.7));
  }
  parts.push(bone([[s*20.5,1.1,-2.8],[s*20.6,5.5,-2.7],[s*18.1,12.8,-3.8]],2.25));
  parts.push(bone([[s*28.8,1,-5],[s*30.7,5.6,-4],[s*30.1,11.4,-5]],1.8));
 }
 const g=mergeGeometries(parts,false)!;parts.forEach(p=>p.dispose());g.computeBoundingSphere();return g;
}
function hole(points:[number,number][]){const p=new THREE.Path();points.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p;}
export function createFossilSkull(){
 const shape=new THREE.Shape();const outline:[number,number][]=[[-2.35,3.1],[-1.1,3.7],[0,3.4],[1.1,3.7],[2.35,3.1],[2.2,.7],[1.5,-.2],[1.05,-1.8],[.5,-2.2],[-.5,-2.2],[-1.05,-1.8],[-1.5,-.2],[-2.2,.7]];
 outline.forEach(([x,y],i)=>i?shape.lineTo(x,y):shape.moveTo(x,y));shape.closePath();
 shape.holes.push(hole([[-1.9,2.65],[-.4,2],[-.7,.6],[-1.7,.9]]),hole([[1.9,2.65],[1.7,.9],[.7,.6],[.4,2]]),hole([[-.1,1.5],[-.55,.15],[-.15,-.2]]));
 shape.holes.push(hole([[.1,1.5],[.15,-.2],[.55,.15]]),hole([[-.72,-.85],[.72,-.85],[.3,-1.85],[-.3,-1.85]]));
 const g=new THREE.ExtrudeGeometry(shape,{depth:1.35,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.2,bevelThickness:.28,curveSegments:12});g.computeVertexNormals();return g;
}
/** Deterministic limestone pores and branching mineral cracks, generated once. */
export function fossilTexture(){
 const n=256,data=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const u=x/n,v=y/n,grain=((Math.sin(x*127.1+y*311.7)*43758.5453)%1+1)%1,vein=Math.abs(Math.sin(u*24+Math.sin(v*19)*1.8+Math.sin(u*45+v*30)*.4)),crack=vein<.055?.25:vein<.1?.55:1,m=(.72+grain*.18+Math.sin(v*55+u*6)*.07)*crack,i=(y*n+x)*4;data[i]=Math.min(255,232*m);data[i+1]=Math.min(255,205*m);data[i+2]=Math.min(255,170*m);data[i+3]=255;}
 const t=new THREE.DataTexture(data,n,n);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t;
}
