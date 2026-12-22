import {useEffect,useMemo,useRef} from 'react';
import {useFrame} from '@react-three/fiber';
import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {ArenaFrame} from './circular-arena';

type Point = [number, number, number];

// One batch of swept surfaces frames the video wall. Its central opening stays clear.
function makeShell(style:number,festival:boolean) {
  const pieces: THREE.BufferGeometry[]=[];
  function stem(points:Point[],radius:number) {
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
    pieces.push(new THREE.TubeGeometry(curve,60,radius,12,false));
  }
  const curl=.06*Math.sin(style*1.7);
  for(const side of [-1,1]){
    for(let strand=0;strand<3;strand++){
      const points:Point[]=[];
      for(let i=0;i<=20;i++){
        const t=i/20,angle=t*Math.PI*(2.4+style%3*.45)+strand*Math.PI*2/3;
        points.push([side*(.92+.10*Math.sin(angle)+curl*Math.sin(t*6)),.06+t*.99,.10*Math.cos(angle)]);
      }
      stem(points,.054);
    }
    // A curled crest above each shoulder, with tapered negative spaces between lobes.
    stem([[side*1.04,.72,0],[side*1.15,1.01,-.03],[side*.94,1.24,.01],
      [side*.63,1.13,0],[side*.39,1.23,-.04],[side*.05,1.12,-.03]],.063);
    stem([[side*.94,.02,0],[side*.82,.16,.03],[side*.92,.42,.05],[side*1.04,.57,0]],.045);
    if(festival)stem([[side*.95,.81,-.02],[side*1.19,.97,-.14],[side*1.45,.89,-.15],
      [side*1.79,.94,-.18],[side*1.84,.65,-.15],[side*1.8,.04,-.13]],.047);
  }
  const merged=mergeGeometries(pieces);
  pieces.forEach(g=>g.dispose());
  return merged;
}
const vertex=`
 varying vec2 vUv; varying vec3 vNormal;
 uniform float beat,energy,style;
 void main(){
  vUv=uv; vNormal=normalize(normalMatrix*normal);
  float ridge=sin(uv.x*50.+style+beat*.6)*cos(uv.y*6.283);
  vec3 p=position+normal*(ridge*.009+energy*.009);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`;
const fragment=`
 varying vec2 vUv; varying vec3 vNormal;
 uniform vec3 primary,accent;uniform float beat,energy,power,style;
 void main(){
  float stripe=.5+.5*sin(vUv.x*30.+sin(vUv.y*6.283+beat*.3)*3.-beat*1.6+style);
  float rim=pow(1.-abs(normalize(vNormal).z),2.);
  float shine=pow(max(0.,dot(normalize(vNormal),normalize(vec3(-.45,.65,.65)))),14.);
  vec3 enamel=mix(primary*.22,accent*.72,smoothstep(.25,.94,stripe));
  vec3 col=enamel*(.32+.68*abs(normalize(vNormal).z))+accent*rim*.9+vec3(.8,.88,1.)*shine;
  gl_FragColor=vec4(col*power*(.65+energy*.5),1.);
  #include <colorspace_fragment>
 }`;
export function KetamindScenery({frame,power,style,scale,z,festival,colors}:{frame:ArenaFrame;power:number;style:number;scale:Point;z:number;festival:boolean;colors:string[]}){
  const material=useRef<THREE.ShaderMaterial>(null);
  const geometry=useMemo(()=>makeShell(style,festival),[style,festival]);
  const uniforms=useMemo(()=>({beat:{value:0},energy:{value:0},power:{value:0},style:{value:style},
    primary:{value:new THREE.Color()},accent:{value:new THREE.Color()}}),[style]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  useFrame(()=>{
    const live=material.current?.uniforms;
    if(!live)return;
    const f=frame.current,palette=f.autoLightColors??colors;
    live.primary.value.set(palette[0]);
    live.accent.value.set(palette[1]??palette[0]);
    live.beat.value=f.beat;
    live.energy.value=f.hit;
    live.power.value=power;
  });
  return <mesh geometry={geometry} scale={scale} position={[0,0,z]}>
    <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} toneMapped={false}/>
  </mesh>;
}
