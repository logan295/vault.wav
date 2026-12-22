import {useRef,type ReactNode} from 'react';
import {useFrame} from '@react-three/fiber';
import type {Group} from 'three';
/** Generative fallback stays visible until a usable video texture exists. No React updates per frame. */
export function AutomaticVfxSurface({frame,video,freeze,children}:{frame:{current:{mediaActive?:boolean;mediaReady?:boolean}};video:boolean;freeze:boolean;children:ReactNode}){
 const group=useRef<Group>(null);
 useFrame(()=>{if(group.current&&!freeze)group.current.visible=Boolean(frame.current.mediaActive&&frame.current.mediaReady)===video;});
 return <group ref={group} name={video?'automatic-vfx-video':'automatic-vfx-generative'} visible={!video}>{children}</group>;
}
