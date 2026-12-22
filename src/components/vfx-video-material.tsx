import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { type SongCue } from "@/lib/local-audio/song-show";
import * as THREE from "three";
import {ketamindIterationAt} from "@/lib/vfx/ketamind-iterations";
import {videoPlaybackRates,videoSyncAt,videoReactionAt,type VfxAudioClock} from "@/lib/vfx/audio-reactivity";

export type VideoFit = "fit" | "fill";

const vertex = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragment = `
uniform sampler2D videoMap;
uniform float sourceAspect;
uniform float screenAspect;
uniform float fillScreen;
uniform float diamond;
uniform float brightness;
uniform float saturation;
uniform float mirror;
uniform float iterationMode,iterationStrength,iterationPhase,iterationMono;
uniform float beatZoom;
uniform float impact;
uniform vec4 contentWindow;
varying vec2 vUv;
void main() {
  vec2 uv = vUv * contentWindow.zw + contentWindow.xy - 0.5;
  // Diamond geometry is rotated 45 degrees. Sample in screen space to keep the video upright.
  if (diamond > 0.5) uv = vec2(uv.x - uv.y, uv.x + uv.y) * 0.5;
  if (mirror > 0.5) uv.x = abs(uv.x);
  if(fillScreen>.5) uv /= 1.0 + beatZoom;
  if(iterationStrength>.001){
    if(iterationMode<.5){uv=fract((uv+.5)*2.)-.5;uv=abs(uv)*2.-.5;}
    else if(iterationMode<1.5){float r=length(uv);float a=atan(uv.y,uv.x)+sin(log(r+.08)*9.-iterationPhase)*.55;uv=vec2(cos(a),sin(a))*r;}
    else if(iterationMode<2.5){float r=length(uv);float a=abs(mod(atan(uv.y,uv.x)+iterationPhase*.08,1.0472)-.5236);uv=vec2(cos(a),sin(a))*r;}
    else {float row=floor(uv.y*14.);uv.x+=sin(row*9.13+floor(iterationPhase*2.))*.12;uv.y=floor(uv.y*90.)/90.;}
  }
  float ratio = screenAspect / max(0.001, sourceAspect);
  vec2 fitScale = vec2(max(1.0, ratio), max(1.0, 1.0 / ratio));
  vec2 fillScale = vec2(min(1.0, ratio), min(1.0, 1.0 / ratio));
  uv = uv * mix(fitScale, fillScale, fillScreen) + 0.5;
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) {
    gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0);
  } else {
    vec3 color = sRGBTransferEOTF(texture2D(videoMap, uv)).rgb;
    if (impact > 0.001) {
      vec2 offset = vec2(impact * 0.003, 0.0);
      color.r = sRGBTransferEOTF(texture2D(videoMap, clamp(uv + offset, 0.0, 1.0))).r;
      color.b = sRGBTransferEOTF(texture2D(videoMap, clamp(uv - offset, 0.0, 1.0))).b;
    }
    color=mix(vec3(dot(color,vec3(.2126,.7152,.0722))),color,saturation);
    if(iterationMono>.5)color=vec3(dot(color,vec3(.2126,.7152,.0722)));
    gl_FragColor = vec4(color * brightness, 1.0);
  }
  #include <colorspace_fragment>
}
`;

// A wall repeated across screens needs one decoder, not one per mesh.
const videoPool=new Map<string,{video:HTMLVideoElement;texture:THREE.VideoTexture;users:number}>();
function acquireVideo(src:string){
  const existing=videoPool.get(src);if(existing){existing.users++;return existing;}
  const video=document.createElement("video");video.muted=true;video.loop=true;video.playsInline=true;video.preload="auto";video.src=src;
  const texture=new THREE.VideoTexture(video);texture.colorSpace=THREE.SRGBColorSpace;
  const entry={video,texture,users:1};videoPool.set(src,entry);video.load();return entry;
}
function releaseVideo(src:string){
  const entry=videoPool.get(src);if(!entry||--entry.users>0)return;
  entry.video.pause();entry.video.removeAttribute("src");entry.video.load();entry.texture.dispose();videoPool.delete(src);
}

export function VfxVideoMaterial({ onReady, autoOnlyDrops=true, frozen=false, autoSources, contentWindow, src, playing, aspect, diamond, fit, power, hit, speed, depthTest, clock, rate = 1, saturation = 1, mirror = false }: { onReady?:(ready:boolean)=>void;autoOnlyDrops?:boolean;frozen?:boolean; autoSources?:readonly string[]; contentWindow?:[number,number,number,number]; rate?: number; saturation?: number; mirror?: boolean;
  src: string; playing: boolean; aspect: number; diamond: boolean; fit: VideoFit;
  clock?: () => VfxAudioClock & {cue?:SongCue;mediaIndex?:number;mediaTime?:number;mediaActive?:boolean;mediaDropCount?:number}; power: number; hit: () => number; speed: number; depthTest: boolean;
}) {
  const material = useRef<THREE.ShaderMaterial>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const transportClock=useRef({time:-1,lastSeek:0});
  const retained=useRef(new Map<string,ReturnType<typeof acquireVideo>>());
  const activeSrc=useRef("");
  const heldIndex=useRef(0);
  const heldBrightness=useRef(.8);
  const uniforms = useMemo(() => ({
    contentWindow:{value:new THREE.Vector4(0,0,1,1)},
    iterationMode:{value:0},iterationStrength:{value:0},iterationPhase:{value:0},iterationMono:{value:0},
    beatZoom: {value:0}, impact:{value:0},
    videoMap: { value: null as THREE.VideoTexture | null },
    sourceAspect: { value: 16 / 9 }, screenAspect: { value: 1 },
    fillScreen: { value: 0 }, diamond: { value: 0 }, brightness: { value: 1 }, saturation:{value:1}, mirror:{value:0},
  }), []);
  useEffect(()=>{const entries=retained.current;return()=>{
    for(const key of entries.keys())releaseVideo(key);
    entries.clear();videoRef.current=null;activeSrc.current="";
  };},[src,autoSources]);
  useFrame(() => {
    const surface = material.current;
    if (!surface) return;
    surface.uniforms.contentWindow.value.fromArray(contentWindow??[0,0,1,1]);
    surface.uniforms.screenAspect.value = Math.max(.001, aspect);
    surface.uniforms.fillScreen.value = Number(fit === "fill");
    surface.uniforms.diamond.value = Number(diamond);
    const transport = clock?.();
    if(!frozen)heldIndex.current=transport?.mediaIndex??0;
    const activePlaying=!frozen&&playing&&(!autoSources||!autoOnlyDrops||transport?.mediaActive===true);
    const index=autoSources?.length ? (heldIndex.current%autoSources.length+autoSources.length)%autoSources.length : 0;
    const desired=autoSources?.[index]??src;
    const next=autoSources?.[(index+1)%autoSources.length];
    const retain=(key:string)=>{let entry=retained.current.get(key);if(!entry){entry=acquireVideo(key);retained.current.set(key,entry);}return entry;};
    const entry=retain(desired);
    if(next)retain(next);
    // A warmed decoder is shared by all shaped walls; retain the old image until the new one is decoded.
    if(entry.video.readyState>=2 && activeSrc.current!==desired){
      videoRef.current?.pause();videoRef.current=entry.video;activeSrc.current=desired;
      transportClock.current={time:-1,lastSeek:0};
      surface.uniforms.videoMap.value=entry.texture;
      surface.uniforms.sourceAspect.value=entry.video.videoWidth/Math.max(1,entry.video.videoHeight);
    }
    for(const key of retained.current.keys())if(key!==desired&&key!==next&&key!==activeSrc.current){releaseVideo(key);retained.current.delete(key);}
    onReady?.(Boolean(videoRef.current?.readyState&&videoRef.current.readyState>=2));
    const reaction=videoReactionAt(transport,hit(),activePlaying);
    const iteration=ketamindIterationAt((transport?.mediaDropCount??0)-1);
    if(!frozen){
      surface.uniforms.iterationMode.value=iteration.mode;
      surface.uniforms.iterationStrength.value=activeSrc.current.includes("/ketamind/")&&transport?.mediaActive&&activePlaying?iteration.strength:0;
      surface.uniforms.iterationPhase.value=transport?.beat??0;
    }
    surface.uniforms.iterationMono.value=Number(activeSrc.current.includes("mono-funk"));
    if(!frozen){surface.uniforms.beatZoom.value = reaction.zoom;surface.uniforms.impact.value = reaction.impact;}
    if(!frozen)heldBrightness.current=reaction.brightness;
    surface.uniforms.brightness.value = Math.max(0,power) * heldBrightness.current * (transport?.screenGain??1);
    surface.uniforms.saturation.value=saturation;surface.uniforms.mirror.value=Number(mirror);
    const video=videoRef.current;
    if (!video) return;
    if(activePlaying&&video.paused)void video.play().catch(()=>undefined);
    else if(!activePlaying&&!video.paused)video.pause();
    if (clock && Number.isFinite(video.duration) && video.duration>0) {
      const transport=clock();
      const sourceTime=autoSources&&autoOnlyDrops?(transport.mediaTime??transport.time):transport.time;
      const authoredBpm=activeSrc.current.includes("eyeinfection") ? 150 : (activeSrc.current.includes("/ig-")||activeSrc.current.includes("/ketamind/")) ? 120 : null;
      const {sourceRate,playbackRate}=videoPlaybackRates(rate,authoredBpm,transport.bpm,transport.transportRate);
      const sync=transportClock.current;
      if (frozen || (autoSources && autoOnlyDrops && !transport.mediaActive)) return;
      const now=performance.now();
      const correction=videoSyncAt(sourceTime,sourceRate,playbackRate,video.duration,video.currentTime,sync.time,activePlaying,now-sync.lastSeek);
      if (!video.seeking && video.readyState>=2 && correction.seek) {
        video.currentTime=correction.target;
        sync.lastSeek=now;
      }
      sync.time=sourceTime;
      if (Math.abs(video.playbackRate-correction.rate)>.003) video.playbackRate=correction.rate;
    } else video.playbackRate = THREE.MathUtils.clamp(rate*(.65 + speed * 1.5), .1, 4);
  });
  return <shaderMaterial ref={material} uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment} toneMapped={false} depthTest={depthTest} side={THREE.DoubleSide} />;
}
