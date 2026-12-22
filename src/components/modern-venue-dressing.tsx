import {useEffect,useMemo} from 'react';
import * as THREE from 'three';
import {createVenueArchitecture,type ArchitectureFinish,type VenueArchitectureKind} from '@/lib/vfx/venue-architecture';
const FINISHES:Record<ArchitectureFinish,{color:string;metalness:number;roughness:number}>={
 steel:{color:'#59656b',metalness:.72,roughness:.48},paint:{color:'#171e24',metalness:.28,roughness:.76},grille:{color:'#343f44',metalness:.48,roughness:.68},concrete:{color:'#4b4d4c',metalness:.04,roughness:.93},brass:{color:'#8b7960',metalness:.55,roughness:.5},trim:{color:'#9aabaf',metalness:.62,roughness:.38},
};
function surfaceGrain(concrete=false){
 const size=128,data=new Uint8Array(size*size*4);let seed=concrete?619:137;
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){seed=(seed*1664525+1013904223)>>>0;const value=concrete?165+(seed%90):170+(seed%40)+Math.round(Math.sin(y*.65)*12);const offset=(y*size+x)*4;data[offset]=data[offset+1]=data[offset+2]=value;data[offset+3]=255;}
 const map=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(concrete?3:5,concrete?3:5);map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearFilter;map.needsUpdate=true;return map;
}
/** Six static material batches maximum; no additional lights, decoders or animation work. */
export function ModernVenueDressing({kind}:{kind:VenueArchitectureKind}){
 const assets=useMemo(()=>{const geometry=createVenueArchitecture(kind),metal=surfaceGrain(),stone=surfaceGrain(true);const materials=Object.fromEntries(Object.entries(FINISHES).map(([key,props])=>{const map=key==='concrete'?stone:metal;return [key,new THREE.MeshStandardMaterial({...props,roughnessMap:map,bumpMap:map,bumpScale:key==='concrete'?.02:.006})];})) as Record<ArchitectureFinish,THREE.MeshStandardMaterial>;return {geometry,materials,metal,stone};},[kind]);
 useEffect(()=>()=>{Object.values(assets.geometry).forEach(g=>g?.dispose());Object.values(assets.materials).forEach(m=>m.dispose());assets.metal.dispose();assets.stone.dispose();},[assets]);
 return <group name={`venue-realism-${kind}`}>{Object.entries(assets.geometry).map(([finish,geometry])=><mesh key={finish} geometry={geometry} material={assets.materials[finish as ArchitectureFinish]} receiveShadow/>)}</group>;
}
