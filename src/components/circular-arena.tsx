import {lightOpticAt,type LightOptic} from "@/lib/local-audio/lighting-optics";
import {APERTURE_VERTEX,APERTURE_FRAGMENT,POOL_VERTEX,POOL_FRAGMENT,fanSurfaces,FAN_VERTEX,FAN_FRAGMENT,type ScanMode,lightBeamGeometry,OPTICAL_VERTEX as WASH_VERTEX,OPTICAL_FRAGMENT as WASH_FRAGMENT,LASER_VERTEX,LASER_FRAGMENT} from "./lighting-optical-beam";
import {clipProjectorRay} from "@/lib/local-audio/projector-bounds";
import {projectorPatternTarget} from "@/lib/local-audio/projector-patterns";
import {aimLaserTarget,type LaserShowCue} from "@/lib/local-audio/laser-timeline";
import { performanceCue, type ShowStyle, type showScoreAt } from "@/lib/local-audio/show-director";
import { projectorTarget, transitionBlend } from "@/lib/local-audio/scanner-motion";
import {ROCKS_PRINT,rocksFan,rocksPairGain} from "@/lib/vfx/red-rocks";
import {LIGHT_MOVES,type CueDirection} from "@/lib/vfx/venue-direction";
import { dropLookAt, dropShutterAt, eyeDropTarget } from "@/lib/local-audio/drop-choreography";
import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { showMotionAt, type SongCue } from "@/lib/local-audio/song-show";
import type { ArenaCue } from "./arena-cue-controls";

const rigRows = [-4, 3, 10, 17];

export const CEILING_PATTERNS = ["Music sync", "Row chase", "Mirror sweep", "Beat pulse", "Steady", "Off", "Clockwise", "Counterclockwise", "Fan", "Cross sweep", "Wave", "Alternating", "Vertical columns", "Parallel rake", "Horizontal plane", "Mirrored fans", "Crossfire", "Build ladder", "Spiral bloom", "Orbit sweep", "Audience sweep", "Drop punches", "Symmetric arch", "Low ceiling", "Stage silhouettes", "Prism chase", "Wide wash", "House slow sweep", "House wave chase", "House warm pulse"] as const;
export type CeilingPattern = (typeof CEILING_PATTERNS)[number];
export type ArenaFrame = RefObject<{direction?:CueDirection;stageLook?:number[];cut?:boolean;concert?:import("@/lib/local-audio/show-motion").ConcertMotion;ketamindLook?:number;lightGain?:number;fanGain?:number;screenGain?:number;lightOptic?:LightOptic;beamZoom?:number;beamFocus?:number;opticSpeed?:number;haze?:number;smokeDensity?:number;score?:ReturnType<typeof showScoreAt>;bass?:number;energy?:number;mids?:number;highs?:number;mediaIndex?:number;mediaTime?:number;mediaActive?:boolean;mediaDropCount?:number;mediaReady?:boolean;transportRate?:number;autoLaserColors?:readonly string[];autoLightColors?:readonly string[];laserCue?:LaserShowCue|null; scannerPhase?:number; scannerSway?:number; realisticLasers?:boolean; time: number; beat: number; hit: number; attack: number; dropBeat: number | null; build?: number; showStyle?:ShowStyle; lightDepth?:number; lightContrast?:number; cue?: SongCue; attackIndex: number; bpm: number; laserLevel: number; laserManual: boolean }>;

export function RigRod({ from, to, radius = .035 }: { from: [number, number, number]; to: [number, number, number]; radius?: number }) {
  const { position, quaternion, length } = useMemo(() => {
    const start = new THREE.Vector3(...from); const end = new THREE.Vector3(...to);
    const direction = end.clone().sub(start);
    return { position: start.add(end).multiplyScalar(.5), length: direction.length(), quaternion: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0), direction.normalize()) };
  }, [from, to]);
  return <mesh position={position} quaternion={quaternion}><cylinderGeometry args={[radius,radius,length,6]} /><meshStandardMaterial color="#727b83" metalness={.82} roughness={.36} /></mesh>;
}

function CeilingSquare({ x, row, color, pattern, power, playing, frame, speed }: {
  speed: number; x: number; row: number; color: string; pattern: CeilingPattern; power: number; playing: boolean; frame: ArenaFrame;
}) {
  const strips = useRef<THREE.MeshBasicMaterial[]>([]);
  useFrame(() => {
    const { beat, hit, dropBeat, cue } = frame.current;
    const step = Math.floor(beat * 2 * speed);
    const mode = pattern === "Music sync" ? CEILING_PATTERNS[1 + (cue?.top ?? Math.floor(beat / 8)) % 3] : pattern;
    for (let edge = 0; edge < 4; edge++) {
      const material = strips.current[edge];
      if (!material) continue;
      let level = 1;
      if (mode === "Off") level = 0;
      else if (playing && mode !== "Steady") {
        if (dropBeat !== null && dropBeat < .48) level = 1.55;
        else if (mode === "Row chase") level = step % rigRows.length === row ? 1 : .1;
        else if (mode === "Mirror sweep") level = (step + row) % 4 === (edge + (x === 0 ? 0 : 2)) % 4 ? 1 : .12;
        else if (mode === "Clockwise" || mode === "Counterclockwise") level = ((mode === "Clockwise" ? step : -step) + edge + row + 1000) % 4 === 0 ? 1 : .1;
        else if (mode === "Alternating") level = (step + row) % 2 === 0 ? 1 : .05;
        else if (mode === "Wave" || mode === "Fan" || mode === "Cross sweep") level = .3 + .7 * Math.max(0, Math.sin(beat * speed + edge + row));
        else level = .17 + hit * .95;
      }
      material.opacity = Math.min(1, level * power);
    }
  });
  return <group position={[x, 0, 0]} rotation={[Math.PI / 2, 0, Math.PI / 4]}>
    {[0,1,2,3].map((edge) => {
      const angle = edge * Math.PI / 2; const next = angle + Math.PI / 2;
      const a: [number,number,number] = [Math.cos(angle)*2.38,Math.sin(angle)*2.38,0];
      const b: [number,number,number] = [Math.cos(next)*2.38,Math.sin(next)*2.38,0];
      return <group key={`truss-${edge}`}>
        {[0,-.34].map((z) => <RigRod key={z} from={[a[0],a[1],z]} to={[b[0],b[1],z]} radius={.052} />)}
        {[0,1,2,3,4,5].map((segment) => {
          const f = segment/6; const t=(segment+1)/6;
          return <RigRod key={segment} from={[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f,segment%2 ? -.34 : 0]} to={[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,segment%2 ? 0 : -.34]} radius={.022} />;
        })}
      </group>;
    })}
    {[0, 1, 2, 3].map((corner) => {
      const angle = corner * Math.PI / 2;
      return <mesh key={corner} position={[Math.cos(angle) * 2.38, Math.sin(angle) * 2.38, -.17]}>
        <boxGeometry args={[.09, .09, .34]} /><meshStandardMaterial color="#69717d" metalness={.55} roughness={.55} />
      </mesh>;
    })}
    {[0, 1, 2, 3].map((edge) => {
      const angle = (edge + .5) * Math.PI / 2;
      return <mesh key={edge} position={[Math.cos(angle) * 1.68, Math.sin(angle) * 1.68, .13]} rotation={[0, 0, angle + Math.PI / 2]}>
        <boxGeometry args={[3.33, .065, .09]} />
        <meshBasicMaterial ref={(material) => { if (material) strips.current[edge] = material; }} color={color} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>;
    })}
  </group>;
}

export function ArenaMovingHead({ position, side, row, color, power, haze, movement, playing, frame, speed = 1, pattern = "Music sync", slot = 0,  beamRadius = 1.22, beamLength = 7.1 }: {
  slot?: number; referenceRig?: boolean; beamRadius?: number; beamLength?: number; speed?: number; pattern?: CeilingPattern; position: [number, number, number]; side: number; row: number; color: string;
  power: number; haze: number; movement: number; playing: boolean; frame: ArenaFrame;
}) {
  const pan = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const lens = useRef<THREE.MeshBasicMaterial>(null);
  const washMaterial = useRef<THREE.ShaderMaterial>(null);
  const pool=useRef<THREE.Mesh<THREE.PlaneGeometry,THREE.ShaderMaterial>>(null);
  const glow=useRef<THREE.ShaderMaterial>(null);
  const emitter=useMemo(()=>({color:{value:new THREE.Color()},power:{value:0},clock:{value:0},optic:{value:0}}),[]);
  const wash = useMemo(() => ({ tint: { value: new THREE.Color() }, power: { value: 0 },optic:{value:0},clock:{value:0},zoom:{value:1},focus:{value:.65},beamRadius:{value:beamRadius},beamLength:{value:beamLength} }), [beamRadius,beamLength]);
  const opticalGeometry=useMemo(()=>lightBeamGeometry(beamRadius,beamLength),[beamRadius,beamLength]);
  useEffect(()=>()=>opticalGeometry.dispose(),[opticalGeometry]);

  useFrame((_, delta) => {
    if (!pan.current || !head.current || !lens.current) return;
    const { beat, hit, cue, time, bpm, build = 0, dropBeat } = frame.current;
    const activePlaying=playing||build>0||dropBeat!==null;
    const score=performanceCue(beat,dropBeat,build,frame.current.showStyle??"club");
    const direction=frame.current.direction;
    const mode=pattern==="Music sync"?(direction && (dropBeat!==null || (direction.print??0)>=ROCKS_PRINT)?LIGHT_MOVES[direction.light]:score.lightLook):pattern;
    const phase = showMotionAt(cue,time,bpm) * Math.PI / 4 * speed;
    let yaw = side * (.25 + Math.sin(phase - row * .74) * .85 * movement);
    let tilt = -.35 - Math.cos(phase * .7 - row * .4) * .42 * movement;
    if (mode === "Clockwise" || mode === "Counterclockwise") { const rotation = phase * (mode === "Clockwise" ? 1 : -1) + row * .4; yaw = Math.sin(rotation) * .95 * movement; tilt = -.4 + Math.cos(rotation) * .5 * movement; }
    if (mode === "Fan") { yaw = side * (.2 + row * .18) * movement; tilt = -.3 + Math.sin(phase) * .5 * movement; }
    if (mode === "Cross sweep") { yaw = -side * (.3 + Math.sin(phase) * .7) * movement; tilt = -.55 + Math.cos(phase) * .3 * movement; }
    if (mode === "Wave") { yaw = side * Math.sin(phase - row * .85) * movement; tilt = -.4 + Math.sin(phase - row * .85) * .5 * movement; }
    if (mode === "Steady" || mode === "Off") { yaw = side * .25; tilt = -.45; }
    if (mode === "Vertical columns") { yaw=0; tilt=0; }
    if (mode === "Parallel rake") { yaw=0; tilt=-.68; }
    if (mode === "Horizontal plane") { yaw=side*.2; tilt=-Math.PI/2; }
    if (mode === "Mirrored fans") { yaw=side*(.12+(slot%3)*.2)*movement; tilt=-.42+(slot%3-1)*.22+Math.sin(phase)*.12*movement; }
    if (mode === "Crossfire") { yaw=-side*(.35+(slot%3)*.15); tilt=-.7+Math.sin(phase)*.24*movement; }
    if(mode==="Build ladder"){yaw=side*(.5-build*.4);tilt=-.25-build*.9+Math.sin(beat*Math.PI*2)*.08;}
    if(mode==="Spiral bloom"){yaw=Math.sin(phase+row*.8)*movement;tilt=-.65+Math.cos(phase+row*.8)*.65*movement;}
    if(mode==="Orbit sweep"){yaw=Math.sin(phase*.7+side*Math.PI)*1.2*movement;tilt=-.5+Math.cos(phase*.7+row*.6)*.3;}
    if(mode==="Audience sweep"){yaw=side*(.6+Math.sin(phase)*.55)*movement;tilt=-1.1+Math.sin(phase*.5)*.15;}
    if(mode==="Drop punches"){yaw=-side*(.45+row*.12);tilt=-.85+Math.sin(beat*Math.PI)*.2;}
    if(mode==="House slow sweep"){yaw=side*(.3+Math.sin(phase*.22)*.55)*movement;tilt=-.65+Math.cos(phase*.22)*.2;}
    if(mode==="House wave chase"){yaw=side*.45*movement;tilt=-.7+Math.sin(phase*.4-slot*.45)*.3;}
    if(mode==="House warm pulse"){yaw=side*(.2+slot*.045);tilt=-.6;}
    const depth=frame.current.lightDepth??1;
    if(mode==="Symmetric arch"){yaw=-side*(.25+Math.sin(score.age*Math.PI/8*speed)*.35)*movement;tilt=-.5-(row%3)*.16*depth;}
    if(mode==="Low ceiling"){yaw=side*(.25+Math.sin(score.age*Math.PI/16*speed)*.3);tilt=-1.25+(row%3)*.1*depth;}
    if(mode==="Stage silhouettes"){yaw=side*.18;tilt=-.25-(row%3)*.15*depth;}
    if(mode==="Prism chase"){yaw=-side*(.25+(row%3)*.18)*movement;tilt=-.65+Math.sin(score.age*Math.PI/8*speed)*.15*depth;}
    if(mode==="Wide wash"){yaw=side*(.4+(row%3)*.15)*movement;tilt=-.75+(row%3)*.15*depth;}
    const motion = pattern==="Music sync" ? frame.current.concert : undefined;
    if (motion) {
      const stagger = Math.cos((row%4)*Math.PI/3);
      yaw = yaw * motion.aperture + side * motion.sweep * .28 * movement;
      tilt -= (.32 * motion.lift + .09 * stagger * motion.sweep) * movement;
    }
    // Fly the outer heads in, hold the centre, then peel back out in rows.
    // A pickup moves the lights without opening any laser shutters.
    let chase=1;
    if(pattern==="Music sync" && activePlaying && mode!=="Off"){
      if(dropBeat!==null){
        const swing=dropBeat*Math.PI/4*speed-row*.54;
        const lift=dropBeat*Math.PI/8*speed+row*.42;
        const open=Math.exp(-dropBeat*2.8);
        yaw=yaw*.72+side*movement*(.49*Math.sin(swing)+.27*Math.sin(lift)+open*.48);
        tilt=tilt*.76-.19+movement*(.33*Math.cos(swing)-.18*Math.sin(lift)-open*.32);
        chase=1+.37*Math.cos(swing*2)+.35*open;
      }else if(build>0){
        const approach=beat*Math.PI*.5*speed-row*.65;
        yaw=yaw*(1-.82*build)+side*movement*build*(.18+.28*Math.sin(approach));
        tilt=tilt*(1-build)+build*(-.94+.24*Math.cos(approach)*movement);
        chase=1+build*.42*Math.cos(approach*2);
      }
    }
    const ease = motion?.opening && motion.opening>.7 ? 1 : 1 - Math.exp(-delta * 18);
    pan.current.rotation.y = THREE.MathUtils.lerp(pan.current.rotation.y, yaw, ease);
    head.current.rotation.x = THREE.MathUtils.lerp(head.current.rotation.x, tilt, ease);
    const step = Math.floor(beat * 2 * speed);
    let active = !activePlaying ? .55 : .25 + hit * .65;
    if (mode === "Steady" || ["Vertical columns", "Parallel rake", "Horizontal plane", "Mirrored fans", "Crossfire"].includes(mode)) active = activePlaying ? .62+hit*.38 : .85;
    if (activePlaying && mode === "Row chase") active = step % 4 === row % 4 ? 1 : 0;
    if (activePlaying && mode === "Alternating") active = (step + row + (side < 0 ? 1 : 0)) % 2 === 0 ? 1 : 0;
    if (activePlaying && mode === "Beat pulse") active = Math.max(0, 1 - (beat % 1) * 4);
    if(mode==="Build ladder")active=(.18+build*.82)*(Math.floor(beat*(build>.75?4:2))%4===row%4?1:.25);
    if(mode==="Drop punches")active=dropBeat!==null&&dropBeat<.18?1:Math.exp(-(beat%1)*10);
    if(mode==="Symmetric arch"||mode==="Low ceiling"||mode==="Wide wash")active=.6+hit*.3;
    if(mode==="Stage silhouettes")active=.25+hit*.12;
    if(mode==="Prism chase")active=Math.floor(beat)%3===row%3?.9:.12;
    if(pattern==="Music sync")active*=1-(frame.current.lightContrast??.6)*(dropBeat!==null?.3:build>0?.1:.65);
    if(mode==="House slow sweep")active=.65+hit*.18;
    if(mode==="House wave chase")active=.25+.65*Math.pow(.5+.5*Math.sin(beat*Math.PI/2-slot*.6),2);
    if(mode==="House warm pulse")active=.3+.55*Math.exp(-(beat%1)*3);
    if (mode === "Off") active = 0;
    if(pattern==="Music sync")active*=chase;
    if(pattern==="Music sync")active*=frame.current.showStyle==="peak"?1.15:frame.current.showStyle==="cinematic"?.8:1;
    if(pattern==="Music sync" && dropBeat!==null && dropBeat<.125)active=Math.max(active,.95);
    active*=frame.current.lightGain??1;
    lens.current.opacity = Math.min(1, active * power);
    lens.current.color.set(frame.current.autoLightColors?.[row%3]??color);
    const angle=head.current.rotation.x,heading=pan.current.rotation.y;
    const facing=Math.max(0,-Math.sin(angle)*Math.cos(heading));
    if(glow.current){
      glow.current.uniforms.color.value.copy(lens.current.color);
      glow.current.uniforms.power.value=power*active*(.55+2.2*facing**4);
    }
    // Intersect the actual panned / tilted shaft with the deck. Grazing
    // angles stretch the footprint, and short throws lose the pool entirely.
    if(pool.current){
      const plane=pool.current,height=position[1]-.37;
      const cosine=Math.cos(angle),reach=height/Math.max(.01,cosine);
      const horizontal=-Math.sin(angle)*reach;
      const z=position[2]+horizontal*Math.cos(heading);
      const x=position[0]+horizontal*Math.sin(heading);
      plane.visible=power*active>.002 && cosine>.15 && reach<beamLength && Math.abs(x)<18 && z>-4.5 && z<18;
      if(plane.visible){
        const u=plane.material.uniforms;
        const optic=lightOpticAt(frame.current.lightOptic??"Music auto",beat,dropBeat,build);
        const size=(.28+reach*(optic<.5?.045:optic<1.5?.18:.16))*(frame.current.beamZoom??1);
        plane.position.set(x,-.012,z);
        plane.rotation.set(-Math.PI/2,heading,0,"YXZ");
        plane.scale.set(size,size/Math.max(.32,cosine),1);
        u.color.value.copy(lens.current.color);u.optic.value=optic;
        u.clock.value=beat*(frame.current.opticSpeed??.6);
        u.power.value=active*power*1.7*(1-reach/beamLength)**.6;
      }
    }
    if (washMaterial.current) {
      washMaterial.current.uniforms.tint.value.set(frame.current.autoLightColors?.[row%3]??color);
      washMaterial.current.uniforms.power.value = active * power * (.20+haze*.80) * 1.15 * (frame.current.fanGain??1);
      washMaterial.current.uniforms.optic.value=lightOpticAt(frame.current.lightOptic??"Music auto",beat,dropBeat,build);
      washMaterial.current.uniforms.clock.value=beat*(frame.current.opticSpeed??.6);washMaterial.current.uniforms.zoom.value=frame.current.beamZoom??1;washMaterial.current.uniforms.focus.value=frame.current.beamFocus??.65;
    }
  });

  return <>
    <mesh ref={pool} visible={false}><planeGeometry args={[2,2]}/>
      <shaderMaterial uniforms={emitter} vertexShader={POOL_VERTEX} fragmentShader={POOL_FRAGMENT} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/>
    </mesh>
    <group position={position}>
    <mesh position={[0,.14,0]}><boxGeometry args={[.15,.15,.12]} /><meshStandardMaterial color="#6d7782" metalness={.8} roughness={.32} /></mesh>
    {[-.14, -.07, 0, .07, .14].map((x) => <mesh key={x} position={[x,.015,.217]}><boxGeometry args={[.025,.11,.012]} /><meshStandardMaterial color="#070a0d" /></mesh>)}
    <mesh><boxGeometry args={[.48, .19, .42]} /><meshStandardMaterial color="#272d36" roughness={.63} /></mesh>
    <group ref={pan} position={[0, -.23, 0]}>
      {[-.2, .2].map((x) => <mesh key={x} position={[x, -.1, 0]}><boxGeometry args={[.08, .39, .19]} /><meshStandardMaterial color="#353e4b" roughness={.5} /></mesh>)}
      <group ref={head} position={[0, -.14, 0]}>
        <mesh><cylinderGeometry args={[.16, .21, .31, 16]} /><meshStandardMaterial color="#252d39" metalness={.52} roughness={.42} /></mesh>
        <mesh position={[0,-.16,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.157,.022,8,24]} /><meshStandardMaterial color="#59616b" metalness={.85} roughness={.2} /></mesh>
        <mesh position={[0, -.162, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[.145, 20]} /><meshBasicMaterial ref={lens} color={color} transparent opacity={0} toneMapped={false} /></mesh>
        <mesh position={[0,-.23,0]}><planeGeometry args={[2.75,2.75]}/>
          <shaderMaterial ref={glow} uniforms={emitter} vertexShader={APERTURE_VERTEX} fragmentShader={APERTURE_FRAGMENT} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false}/>
        </mesh>
        <mesh position={[0, -.18-beamLength/2, 0]}>
          <primitive object={opticalGeometry} attach="geometry" />
          <shaderMaterial ref={washMaterial} uniforms={wash} vertexShader={WASH_VERTEX} fragmentShader={WASH_FRAGMENT} transparent depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>

      </group>
    </group>
  </group></>;
}

export function CircularArena({ ambient = .12, power, color, colors, speed, pattern, playing, frame, haze, movement }: { ambient?: number; colors: string[]; speed: number; power: number; color: string; pattern: CeilingPattern; haze: number; movement: number; playing: boolean; frame: ArenaFrame }) {
  const sculpture = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(0, 2.1);
    shape.lineTo(3.25, 0);
    shape.lineTo(0, -2.1);
    shape.lineTo(-3.25, 0);
    shape.closePath();
    const hole = new THREE.Path();
    hole.moveTo(0, 1.8);
    hole.lineTo(-2.82, 0);
    hole.lineTo(0, -1.8);
    hole.lineTo(2.82, 0);
    hole.closePath();
    shape.holes.push(hole);
    return shape;
  }, []);

  return <group>
    <hemisphereLight args={["#748da3", "#17151b", ambient * .8]} />
    <pointLight position={[0,5,-6]} color="#c4d5e4" intensity={ambient * 24} distance={17} decay={2} />
    {[-1,1].map((side) => <group key={`aisle-${side}`}>
      <pointLight position={[side*12,2.5,2]} color="#ffc585" intensity={ambient * 12} distance={9} decay={2} />
      {[0,1,2,3,4].map((step) => <mesh key={step} position={[side*6.3,-.05+step*.14,-5.2]}><boxGeometry args={[.7,.13,3.5-step*.22]} /><meshStandardMaterial color="#28303b" roughness={.87} metalness={.25} /></mesh>)}
    </group>)}
    {[-1, 1].map((side) => <group key={`venue-wall-${side}`} position={[side * 17.7, 4.2, 4]}>
      <mesh><boxGeometry args={[.25, 8.8, 44]} /><meshStandardMaterial color="#1c2027" roughness={.96} /></mesh>
      {Array.from({ length: 9 }, (_, bay) => <mesh key={bay} position={[-side * .19, 0, (bay - 4) * 4.8]}>
        <boxGeometry args={[.18, 8.6, .22]} /><meshStandardMaterial color="#414955" metalness={.38} roughness={.65} />
      </mesh>)}
    </group>)}
    {Array.from({ length: 10 }, (_, panel) => <mesh key={`roof-${panel}`} position={[0, 9.2, (panel - 4.5) * 4]}>
      <boxGeometry args={[36, .12, 3.91]} /><meshStandardMaterial color="#20252c" metalness={.3} roughness={.72} />
    </mesh>)}
    <mesh receiveShadow position={[0, -.27, 5]}><boxGeometry args={[36, .5, 45]} /><meshStandardMaterial color="#10151e" roughness={.63} /></mesh>
    <mesh castShadow receiveShadow position={[0, .4, -5]}><cylinderGeometry args={[5.8, 6.35, .8, 96, 1, true]} /><meshStandardMaterial color="#151923" metalness={.65} roughness={.3} /></mesh>
    <mesh position={[0, .81, -5]} rotation={[-Math.PI / 2, 0, 0]}><ringGeometry args={[1.85, 5.8, 96]} /><meshStandardMaterial color="#171d28" metalness={.58} roughness={.35} /></mesh>
    <mesh position={[0, .78, -5]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[5.79, .035, 6, 96]} /><meshBasicMaterial color="#d9edff" toneMapped={false} transparent opacity={power} /></mesh>
    <mesh position={[0, .47, -5]}><cylinderGeometry args={[1.85, 1.85, .68, 64, 1, true]} /><meshStandardMaterial color="#1b2330" side={THREE.DoubleSide} /></mesh>
    <mesh position={[0, .27, -5]}><cylinderGeometry args={[1.85, 1.85, .08, 64]} /><meshStandardMaterial color="#252b35" /></mesh>
    <mesh castShadow receiveShadow position={[0, .56, -5.7]}><boxGeometry args={[2.8, 1.12, .72]} /><meshStandardMaterial color="#202734" /></mesh>
    {[-.91, .91].map((x) => <group key={x} position={[x, 1.16, -5.7]}>
      <mesh><boxGeometry args={[.69, .09, .46]} /><meshStandardMaterial color="#2e333d" roughness={.68} /></mesh>
      <mesh position={[0, .058, .035]}><cylinderGeometry args={[.145, .145, .019, 24]} /><meshStandardMaterial color="#536174" metalness={.48} roughness={.4} /></mesh>
      <mesh position={[0, .058, -.147]}><boxGeometry args={[.18, .015, .055]} /><meshBasicMaterial color="#c6e7ff" transparent opacity={power * .7} /></mesh>
    </group>)}
    <mesh position={[0, 1.165, -5.7]}><boxGeometry args={[.59, .09, .49]} /><meshStandardMaterial color="#353c48" roughness={.58} /></mesh>
    {[-.19, 0, .19].map((x) => <mesh key={x} position={[x, 1.22, -5.66]}><boxGeometry args={[.024, .02, .19]} /><meshBasicMaterial color={color} transparent opacity={power * .65} /></mesh>)}
    {[-2.1, 2.1].map((x) => <mesh key={x} position={[x, 7.11, -5]}><cylinderGeometry args={[.017, .017, 2.7, 6]} /><meshStandardMaterial color="#77828d" roughness={.6} /></mesh>)}
    <group position={[0, 5.4, -5]}>
      <mesh><extrudeGeometry args={[sculpture, { depth: .42, bevelEnabled: true, bevelSize: .015, bevelThickness: .015, bevelSegments: 1, curveSegments: 24 }]} /><meshStandardMaterial color="#1c2330" metalness={.7} roughness={.33} /></mesh>
      <mesh position={[0, 0, .45]}><shapeGeometry args={[sculpture, 32]} /><meshBasicMaterial color={color} transparent opacity={power * .76} toneMapped={false} /></mesh>

    </group>
    {[0, 1, 2].map((tier) => <group key={tier} position={[0, .09 + tier * .14, -5]} rotation={[Math.PI / 2, 0, 0]}>
      <mesh><torusGeometry args={[6.65 - tier * .26, .095, 6, 96]} /><meshStandardMaterial color="#293347" metalness={.58} roughness={.36} /></mesh>
      <mesh position={[0, 0, -.045]}><torusGeometry args={[6.62 - tier * .26, .021, 5, 96]} /><meshBasicMaterial color={color} transparent opacity={power * .45} toneMapped={false} /></mesh>
    </group>)}
    <mesh position={[0, 3.95, -12.28]}><boxGeometry args={[13.5, 5.4, .5]} /><meshStandardMaterial color="#242d3c" metalness={.35} roughness={.53} /></mesh>
    {[1.23, 6.67].map((y) => <mesh key={y} position={[0, y, -11.92]}><boxGeometry args={[13.35, .045, .035]} /><meshBasicMaterial color={color} transparent opacity={power * .65} toneMapped={false} /></mesh>)}
    {[-1, 1].map((side) => <group key={side} position={[side * 10.2, 0, -10.8]}>
      {[0, 1, 2].map((panel) => <group key={panel} position={[side * panel * .96, 3.2 - panel * .34, panel * .42]} rotation={[0, -side * .29, -side * .19]}>
        <mesh><boxGeometry args={[.56, 6.05 - panel * .72, .85]} /><meshStandardMaterial color="#344052" metalness={.42} roughness={.4} /></mesh>
        <mesh position={[-side * .13, 0, .44]}><boxGeometry args={[.058, 5.9 - panel * .72, .04]} /><meshBasicMaterial color={color} transparent opacity={power * .58} toneMapped={false} /></mesh>
      </group>)}
    </group>)}
    {rigRows.map((z, row) => <group key={z} position={[0, 8.1, z]}>
      <mesh position={[0, .38, 0]}><boxGeometry args={[30, .22, .4]} /><meshStandardMaterial color="#414c5d" /></mesh>
      {[-13.4, 13.4].map((x) => <mesh key={x} position={[x, -3.88, 0]}><boxGeometry args={[.36, 8.4, .44]} /><meshStandardMaterial color="#303a4b" roughness={.55} /></mesh>)}
      <mesh position={[0, .91, 0]}><boxGeometry args={[30, .1, .2]} /><meshStandardMaterial color="#3c4551" roughness={.55} /></mesh>
      {Array.from({ length: 16 }, (_, brace) => <mesh key={brace} position={[(brace - 7.5) * 1.85, .65, 0]} rotation={[0, 0, (brace % 2 ? -1 : 1) * 1.27]}>
        <boxGeometry args={[.065, 1.96, .09]} /><meshStandardMaterial color="#364250" roughness={.61} />
      </mesh>)}
      {[-8, 0, 8].map((x) => <CeilingSquare key={x} x={x} row={row} color={color} pattern={pattern} power={power} speed={speed} playing={playing} frame={frame} />)}
    </group>)}
    {rigRows.flatMap((z, row) => [-8, 0, 8].flatMap((center) => [-1, 1].map((side) =>
      <ArenaMovingHead key={`square-${row}-${center}-${side}`} position={[center + side * 1.6, 7.95, z]}
        side={side} row={row} color={colors[(row + (center === 0 ? 0 : 1)) % colors.length] ?? color} speed={speed} pattern={pattern} power={power * .9} haze={haze} movement={movement} playing={playing} frame={frame} />,
    )))}
    {emitters.map(([x, y, z]) => <mesh key={`${x}:${y}:${z}`} position={[x, y + .09, z]}>
      <boxGeometry args={[.25, .2, .31]} /><meshStandardMaterial color="#202630" metalness={.5} />
    </mesh>)}
    {[-1, 1].map((side) => <group key={`speaker-${side}`} position={[side * 7.25, 5.6, -8.6]}>
      {Array.from({ length: 5 }, (_, cabinet) => <group key={cabinet} position={[0, -cabinet * .48, cabinet * .055]} rotation={[cabinet * .035, 0, 0]}>
        <mesh><boxGeometry args={[.9, .43, .62]} /><meshStandardMaterial color="#15191e" roughness={.85} /></mesh>
        <mesh position={[0, 0, .32]}><boxGeometry args={[.79, .32, .025]} /><meshStandardMaterial color="#353d45" roughness={.94} wireframe /></mesh>
      </group>)}
      <mesh position={[0, 1, 0]}><cylinderGeometry args={[.015, .015, 2, 6]} /><meshStandardMaterial color="#73808d" /></mesh>
    </group>)}
    {Array.from({ length: 12 }, (_, panel) => <mesh key={`deck-seam-${panel}`} position={[(panel - 5.5) * .9, .818, -5]}>
      <boxGeometry args={[.013, .006, 5.5]} /><meshStandardMaterial color="#030507" roughness={.95} />
    </mesh>)}
    {[-1, 1].map((side) => <group key={`rail-${side}`} position={[side * 5.3, 1.13, -6.5]}>
      {[0, 1, 2, 3].map((post) => <mesh key={post} position={[0, 0, post * .8]}><cylinderGeometry args={[.022, .022, .64, 8]} /><meshStandardMaterial color="#58616c" metalness={.6} roughness={.5} /></mesh>)}
      <mesh position={[0, .32, 1.2]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[.025, .025, 2.45, 8]} /><meshStandardMaterial color="#58616c" metalness={.6} roughness={.5} /></mesh>
    </group>)}
    {[-14, 14].map((x) => <mesh key={x} position={[x, 8.6, 5]}><boxGeometry args={[.3, .4, 39]} /><meshStandardMaterial color="#343c4a" /></mesh>)}
  </group>;
}

export const CENTER_FIXTURES: [number, number, number][] = [
  [-2.85, 5.4, -4.48], [-1.45, 6.4, -4.48],
  [-1.45, 4.4, -4.48], [1.45, 4.4, -4.48],
  [1.45, 6.4, -4.48], [2.85, 5.4, -4.48],
];

const emitters = rigRows.flatMap((z) =>
  [-9.7, -6.3, -1.7, 1.7, 6.3, 9.7].map((x) => [x, 7.98, z]),
).concat(Array.from({ length: 12 }, (_, index) => [(index - 5.5) * .94, .85, -4.1]), CENTER_FIXTURES);

export { ARENA_PATTERNS } from "@/lib/local-audio/projector-patterns";
type ArenaBank = "top" | "bottom";

const choreography = [
  { top: 10, bottom: 11, gate: "answer" },
  { top: 4, bottom: 2, gate: "ripple" },
  { top: 3, bottom: 0, gate: "mirror" },
  { top: 6, bottom: 1, gate: "punctuate" },
  { top: 2, bottom: 5, gate: "answer" },
  { top: 7, bottom: 4, gate: "ripple" },
  { top: 1, bottom: 3, gate: "mirror" },
  { top: 0, bottom: 6, gate: "punctuate" },
  { top: 8, bottom: 9, gate: "ripple" },
  { top: 9, bottom: 8, gate: "mirror" },
  { top: 5, bottom: 7, gate: "answer" },
  { top: 11, bottom: 10, gate: "punctuate" },
  { top: 12, bottom: 13, gate: "mirror" },
  { top: 14, bottom: 15, gate: "ripple" },
  { top: 13, bottom: 12, gate: "answer" },
  { top: 15, bottom: 14, gate: "punctuate" },
  { top: 16, bottom: 17, gate: "answer" },
  { top: 18, bottom: 19, gate: "ripple" },
  { top: 19, bottom: 16, gate: "mirror" },
  { top: 17, bottom: 18, gate: "punctuate" },
] as const;

function shutter(gate: (typeof choreography)[number]["gate"], beat: number, bank: ArenaBank, lane: number, row: number) {
  const count = Math.floor(beat);
  const fraction = beat % 1;
  const bottom = bank === "bottom";
  const pair = Math.min(lane, 5 - lane);
  switch (gate) {
    case "answer":
      return (count % 2 === 1) === bottom && fraction >= pair * .12 && fraction < .72;
    case "ripple": {
      const step = Math.floor(beat * 4);
      const head = (step + (bottom ? 1 : 0)) % 3;
      return (pair + row) % 3 === head;
    }
    case "mirror":
      return (pair === 1) === ((count + Number(bottom)) % 2 === 0) && fraction < .58;
    case "punctuate":
      return count % 4 === (bottom ? 2 : 0) && fraction < .36;
  }
}

/** Fixed projector housings put each scan origin exactly on the front glass. */
function LaserProjectorRigs({fixtures,eyeCount,frame,color}:{fixtures:number[][];eyeCount:number;frame:ArenaFrame;color:string}){
 const bodies=useRef<THREE.InstancedMesh>(null),lenses=useRef<THREE.InstancedMesh>(null),rings=useRef<THREE.InstancedMesh>(null),glass=useRef<THREE.MeshBasicMaterial>(null);
 const count=Math.max(0,fixtures.length-eyeCount);
 useEffect(()=>{if(!bodies.current||!lenses.current||!rings.current)return;const t=new THREE.Object3D();
  fixtures.slice(eyeCount).forEach(([x,y,z],i)=>{
   t.position.set(x,y,z-.2);t.scale.set(.42,.25,.4);t.updateMatrix();bodies.current!.setMatrixAt(i*2,t.matrix);
   t.position.set(x,y-.2,z-.2);t.scale.set(.26,.14,.28);t.updateMatrix();bodies.current!.setMatrixAt(i*2+1,t.matrix);
   t.position.set(x,y,z+.001);t.scale.set(1,1,1);t.updateMatrix();lenses.current!.setMatrixAt(i,t.matrix);rings.current!.setMatrixAt(i,t.matrix);
  });for(const m of [bodies.current,lenses.current,rings.current])m.instanceMatrix.needsUpdate=true;
 },[fixtures,eyeCount]);
 useFrame(()=>{if(glass.current){glass.current.color.set(frame.current.laserCue?.color??frame.current.autoLaserColors?.[0]??color);glass.current.opacity=.04+Math.min(1,frame.current.laserLevel)*.8;}});
 return <group><instancedMesh ref={bodies} args={[undefined,undefined,count*2]} frustumCulled={false}><boxGeometry args={[1,1,1]}/><meshStandardMaterial color="#10161b" metalness={.75} roughness={.32}/></instancedMesh><instancedMesh ref={rings} args={[undefined,undefined,count]} frustumCulled={false}><torusGeometry args={[.045,.009,8,16]}/><meshStandardMaterial color="#505d68" metalness={.9} roughness={.25}/></instancedMesh><instancedMesh ref={lenses} args={[undefined,undefined,count]} frustumCulled={false}><circleGeometry args={[.035,16]}/><meshBasicMaterial ref={glass} color={color} transparent opacity={.1} toneMapped={false}/></instancedMesh></group>;
}

export function ArenaLasers({ scanMode="auto", concertRig=false, flash, frame, playing, pattern, banks, cues, intensity, spread:baseSpread, density, motion, speed, colors, width, fixtures = emitters, rays = 5, eyeCount = 0, eyesOnly = false, bounds }: { scanMode?:ScanMode; concertRig?:boolean; bounds?:{width:number;height:number}; eyeCount?: number; eyesOnly?: boolean;
  fixtures?: number[][]; rays?: number; flash: boolean; frame: ArenaFrame; playing: boolean;
  pattern: number | null; banks: Record<ArenaBank, number | null>; cues: ArenaCue[];
  intensity: number; spread: number; density: number; motion: number; speed: number; colors: string[]; width: number;
}) {
  const targets=useMemo(()=>new Float32Array(fixtures.length*rays*3),[fixtures,rays]);
  const fans=useMemo(()=>fanSurfaces(fixtures.length,rays),[fixtures,rays]);
  useEffect(()=>()=>fans.geometry.dispose(),[fans]);
  const sheet=useRef<THREE.ShaderMaterial>(null);
  const fanUniforms=useMemo(()=>({clock:{value:0},haze:{value:.55}}),[]);
  const lastAudioTime=useRef(-1);
  const lastDrop=useRef<number|null>(null);
  const targetGeneration=useRef(targets);
  const scannerClock = useRef({ beat: 0, phase: 0 });
  const laserMaterial=useRef<THREE.ShaderMaterial>(null),haloMaterial=useRef<THREE.ShaderMaterial>(null);
  const laserUniforms=useMemo(()=>({fixedWeight:{value:0},haze:{value:.55},clock:{value:0},halo:{value:0}}),[]);
  const haloUniforms=useMemo(()=>({fixedWeight:{value:0},haze:{value:.55},clock:{value:0},halo:{value:1}}),[]);
  const beams = useRef<THREE.InstancedMesh>(null);
  const halos = useRef<THREE.InstancedMesh>(null);
  const transform = useMemo(() => new THREE.Object3D(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const observer=useMemo(()=>new THREE.Vector3(),[]);
  const up = useMemo(() => new THREE.Vector3(0, 1, 0), []);
  const tint = useMemo(() => new THREE.Color(), []);
  const palette = useMemo(() => colors.map((color) => new THREE.Color(color)), [colors]);
  const white = useMemo(() => new THREE.Color("#e9f3ff"), []);
  const blue = useMemo(() => new THREE.Color("#3888ff"), []);

  useFrame((_,delta) => {
    const mesh = beams.current;
    if (!mesh) return;
    _.camera.getWorldPosition(observer);
    mesh.worldToLocal(observer);
    const air=Math.min(1.5,(frame.current.haze??.55)+(frame.current.smokeDensity??0)*.6);
    for(const material of [laserMaterial.current,haloMaterial.current,sheet.current])if(material){material.uniforms.haze.value=air;material.uniforms.clock.value=frame.current.time;}
    const concertRocks=concertRig && ((frame.current.direction?.print??0)>=ROCKS_PRINT ||
      (!!frame.current.direction && frame.current.dropBeat!==null && !frame.current.laserManual));
    for(const material of [laserMaterial.current,haloMaterial.current]){
      if(material)material.uniforms.fixedWeight.value=Number(concertRig);
    }
    const spread=frame.current.laserCue?.spread??baseSpread;
    const { time, bpm, cue: programmed, attackIndex, beat: currentBeat, hit: beatHit, attack, dropBeat } = frame.current;
    const dropStarted=dropBeat!==null&&(lastDrop.current===null||dropBeat<lastDrop.current);
    lastDrop.current=dropBeat;
    const resetPose=dropStarted||targetGeneration.current!==targets||lastAudioTime.current<0||time<lastAudioTime.current||Math.abs(time-lastAudioTime.current)>.25;
    targetGeneration.current=targets;
    lastAudioTime.current=time;
    const blend=transitionBlend(delta,dropBeat!==null,frame.current.build??0);
    const clock = scannerClock.current;
    const beatDelta = currentBeat - clock.beat;
    if (Math.abs(beatDelta) > .5) clock.phase = showMotionAt(programmed, time, bpm) * speed;
    else if (playing && beatDelta > 0) clock.phase += beatDelta * speed * (programmed?.rate ?? 1);
    clock.beat = currentBeat;
    const scannerBeat = frame.current.scannerPhase ?? clock.phase;
    const drop = dropBeat !== null;
    const barBeat = currentBeat % 4;
    const scene = programmed ?? choreography[Math.floor(currentBeat / 4) % choreography.length];
    const phraseRest = Math.floor(currentBeat / 4) % 4 === 3 && barBeat >= 3.5;
    let cue: ArenaCue | undefined;
    for (const entry of cues) {
      if (entry.beat > currentBeat) break;
      cue = entry;
    }
    const master = frame.current.laserCue?.pattern ?? (pattern !== null ? pattern : cue ? Number(cue.look === "lattice") : null);

    fixtures.forEach(([x, y, z], index) => {
      const eye = index < eyeCount;
      const floor = eye ? index % 2 === 1 : y < (fixtures === emitters ? 2 : 5.5);
      const center = fixtures === emitters && index >= 36;
      const bank = floor ? "bottom" : "top";
      const baseLook = center && programmed ? programmed.center : drop && !programmed ? (floor ? 3 : 1) : scene[bank];
      const auto = fixtures === emitters || eyeCount>0 ? baseLook : [24,27,25,26,28,20,22][baseLook % 7];
      const dropLook = dropLookAt(dropBeat,auto);
      const look = frame.current.laserCue ? (frame.current.laserCue.pattern??auto) : (flash ? 1 : (center ? master : banks[bank] ?? master) ?? (frame.current.ketamindLook ?? (drop ? dropLook : auto)));
      const rocks=frame.current.direction;
      const useRocks=rocks && (concertRocks || (rocks.print??0)>=ROCKS_PRINT) && !eye && !flash &&
        master===null && banks[bank]===null && !frame.current.laserCue;
      const fanOverride=(scanMode==="fans" || (scanMode==="auto" && concertRocks && dropBeat!==null && (Math.floor(dropBeat/4)%4===1 || Math.floor(dropBeat/4)%4===3))) && !frame.current.laserCue && !flash && master===null && banks[bank]===null && !eye;
      const planar=fanOverride || (useRocks ? ![2,5].includes(rocks.laser) :
        [0,1,5,10,11,16,17,20,21,22,23,25,26,28,29,30,32,33,34,35,36,38].includes(look));
      const filled=scanMode!=="rays" && planar && !eye;
      const motionBeat = scannerBeat;
      const attackStep = (attackIndex % 4) * Math.PI / 2;
      const phase = motionBeat * Math.PI + (floor ? Math.PI / 2 : 0) + attackStep * .08;
      const lane = index % 6;
      const pair = Math.min(lane, 5 - lane);
      const side = Math.sign(x);
      const row = Math.floor(index / 6);
      const gate = scene.gate;
      const dropGate = dropShutterAt(dropBeat,floor,pair);
      const accent = attack > .42 && (pair + row) % 3 === 1;
      const preview = !programmed && time === 0;
      const open = (dropBeat!==null && dropBeat<.125) || frame.current.laserManual || flash || (preview ? pair === 1 && row % 2 === 0 : (drop
        ? dropGate
        : !phraseRest && (accent || shutter(gate, currentBeat, bank, lane, row))));
      const programEnabled = frame.current.ketamindLook!==undefined || frame.current.laserManual || preview || flash || !programmed || drop || programmed.lasers === "all"
        || programmed.lasers === (center ? "center" : bank);
      const paired=concertRocks && useRocks;
      const pairGain=paired && !frame.current.laserManual
        ? rocksPairGain(lane,floor,currentBeat,dropBeat,frame.current.build??0) : 1;
      // Separate the bright fans spatially. A bank of 24 overlapping sheets
      // loses the shape of each projector, particularly in a front view.
      const sheetBank=fanOverride && concertRig;
      const flow=dropBeat??0;
      const flight=flow*Math.PI/4+(floor?Math.PI:0);
      const lead=.5+.5*Math.cos(flight-lane*Math.PI/3);
      const fanPower=drop && !frame.current.laserManual
        ? .046+.954*lead**5 : (lane===(floor?1:2) || lane===(floor?5:4))?1:.032;
      // Offset the upper and lower planes by half a cycle. They trade centre
      // every two bars, with a slower sweep across the width of the stage.
      const travel=paired && drop ? motion*(1-Math.exp(-flow*3)) : 0;
      const cross=travel*(3.7*Math.sin(flight-lane*.33)+2.1*Math.sin(flight*.25));
      const bankLift=travel*(1.65*Math.cos(flight-lane*.36)+.58*Math.sin(flight*2+lane*.24));
      const bankRoll=travel*Math.sin(flight*.5+lane*.28)*(floor?1:-1);
      const rawLevel = sheetBank ? (pair<Math.ceil(density*3)?intensity*frame.current.laserLevel*fanPower:0)
        : paired ? (pair<Math.ceil(density*3)?intensity*frame.current.laserLevel*pairGain:0)
        : (!eyesOnly || eye) && programEnabled && open && Math.min(lane, 5 - lane) < Math.ceil(density * 3) ? intensity * frame.current.laserLevel * (.72 + beatHit * .28) : 0;
      // Preserve all projectors on the attack, then alternate emphasis
      // between pairs. Crossed planes otherwise add up over the LED subject.
      const autoConcert=concertRig && frame.current.direction?.auto && dropBeat!==null
        && !fanOverride && !flash && master===null && banks[bank]===null && !frame.current.laserManual;
      const response=autoConcert ? .5+.5*Math.cos(dropBeat*Math.PI/2-pair*2.094+(floor?Math.PI:0)) : 1;
      const balance=autoConcert && !paired ? .48+.52*Math.max(response,frame.current.concert?.opening??0) : 1;
      const level=rawLevel*balance;
      const autoColors = programmed?.section === "Drop" ? ["#ffffff", "#00e5ff", "#9a70ff"] : programmed?.section === "Build" ? ["#ff3d98", "#ff9100", "#9a70ff"] : ["#00e5ff", "#2a8cff", "#45ffe2"];
      const colorSlot=(pair+(paired?Number(floor):row))%3;
      const autoColor=frame.current.autoLaserColors?.[colorSlot];
      const color = frame.current.laserCue?.color ? blue.set(frame.current.laserCue.color) : flash || (dropBeat!==null&&dropBeat<.125&&!frame.current.direction) ? white : autoColor ? blue.set(autoColor) : palette[colorSlot % palette.length] ?? (programmed ? blue.set(autoColors[(pair + row) % 3]) : drop || look === 1 ? white : blue);
      let previousRay=-1;
      let previousFade=0;
      for (let ray = 0; ray < rays; ray++) {
        const fanIndex = (ray / (rays - 1) - .5) * 4;
        const fan = side * fanIndex * (.4 + spread * 2.1);
        const rayOffset = look === 5 ? fan * .18 : look === 6 ? fan * 2.2 : fan;
        const wave = Math.sin(phase + (look === 2 || look === 4 ? pair * .72 + ray * .33 : 0));
        const scissor = Math.cos(phase);
        const horizontal = look === 1 ? -x * 1.25
          : look === 3 ? x * scissor
          : look === 6 ? -x * .24
          : look === 7 ? x * 1.95
          : look === 8 ? side * (floor ? 3.2 : 6.4)
          : look === 9 ? side * (2.2 + pair * 2.1)
          : look === 10 ? x * 1.32
          : look === 11 ? x * 1.48 : x;
        const rotation = motionBeat * Math.PI * .5 * motion;
        const roll = look === 16 ? side * Math.sin(rotation) * 1.15
          : look === 17 ? side * (Math.PI / 3 + Math.sin(rotation * .5) * .32)
          : rotation * (look === 12 ? -1 : look === 14 || look === 18 ? side : 1);
        const orbit = look === 15 || look === 18 || look === 19;
        const angle = orbit ? roll + ray * Math.PI * .4 + pair * .35 : roll;
        const orbitRadius = (look === 19 ? 1.6 + pair * .75 : 1.2) + spread * 2.6;
        const rotatedX = orbit ? Math.cos(angle) * orbitRadius : Math.cos(angle) * rayOffset;
        const rotatedY = orbit ? Math.sin(angle) * orbitRadius * (look === 18 ? .44 : 1) : Math.sin(angle) * rayOffset;
        const rotating = look >= 12;
        let endX = horizontal + (rotating ? rotatedX : rayOffset) + side * Math.sin(phase * .5 + pair * .36) * motion;
        const lift = (look === 3 ? scissor : wave) * (floor ? 2.1 : 2.6) * motion;
        const kick = beatHit * (floor ? 1.15 : -1.35) * motion;
        const elevation = look === 5 ? (floor ? 1.7 : 7.2)
          : look === 9 ? 6.4 - pair * 1.8
          : look === 10 ? 7.7 - pair * 1.2
          : look === 11 ? 1.1 : floor ? 3.15 : 5.25;
        let endY = Math.max(.4, elevation + (rotating ? rotatedY : fanIndex * (look === 5 || look === 11 ? .07 : .48)) + lift * (look === 11 ? .25 : 1) + kick);
        if (look >= 20) {
          const fanPosition = ray / (rays - 1) * 2 - 1;
          const fanWidth = 7 + spread * 12;
          endX = look === 22 ? x + Math.sin(phase * .3) * motion : x + fanPosition * fanWidth;
          endY = look === 22 ? 7 + fanPosition * 6 : look === 21 ? 12 + Math.sin(phase * .25) * .6 : (floor ? 6.8 : 4.1) + (look === 23 ? 0 : Math.sin(phase * .25) * 2 * motion);
        }
        let endZ = fixtures === emitters ? 21.8 : 24;
        let rayEnabled = true;
        const fanUnit = ray / (rays - 1) * 2 - 1;
        if (look === 24) { // One clean up/down column from each projector.
          endX=x;endZ=z;endY=ray===0 ? .4 : 14.4;rayEnabled=ray<2;
        }
        if (look === 25) { // Paired fans meet above the center aisle.
          endX=side*(1+Math.abs(fanUnit)*12);endY=10.4+fanUnit*2.2;endZ=24;
        }
        if (look === 26) { // Lower balcony projectors weave a flat plane.
          endX=-x+fanUnit*7;endY=floor ? 4.5 : 8.1;endZ=24;
        }
        if (look === 27) { endX=x;endY=floor ? 6.5 : 2.2;rayEnabled=ray===0; }
        if (look === 28) { endX=-x+fanUnit*8;endY=floor ? 10.2 : 4.2;endZ=24; }
        if (look === 29) { endX=x+fanUnit*(7+spread*8); endY=7+Math.sin(phase*.24+fanUnit*2+row*.5)*2*motion; }
        if (look === 30) { const a=phase*.22+fanUnit*Math.PI*2; endX=x+Math.cos(a)*(3+spread*5); endY=7+Math.sin(a+side*Math.PI)*3*motion; }
        if (look === 31) { const a=ray/rays*Math.PI*2; const r=2+spread*4+(1+Math.sin(phase*.18))*2*motion; endX=Math.cos(a)*r; endY=7+Math.sin(a)*r*.55; }
        if (look === 32) { endX=fanUnit*12; endY=6+Math.sin(fanUnit*3+phase*.28+row*.8)*3*motion; }
        if (look === 33) { const a=ray/rays*Math.PI*2; const r=4+Math.sin(a*5+phase*.2)*2*motion; endX=Math.cos(a)*r*(.5+spread); endY=7+Math.sin(a)*r*.6; }
        if (look === 34) { endX=x+Math.sin(phase*.12+side*.5)*8*motion+fanUnit*spread*5; endY=8+Math.cos(phase*.12)*2*motion; }
        // Keep the original drop progression and the dedicated eye choreography.
        // A generic score previously replaced both with the same four fan poses.
        const eyeAim=eye && drop && dropBeat !== null && master === null && banks[bank] === null;
        if(eyeAim){
          const choreography=frame.current.direction?.laser??0;
          [endX,endY,endZ]=eyeDropTarget(dropBeat!,side,index%2,fanUnit,phase+choreography*.76);
          endY+=Math.sin(choreography*.87)*1.4;
          endX*=.9+.3*Math.cos(choreography*1.3);
        }
        if (!eyeAim && look >= 39 && look <= 41) {
          const sample = look === 39 ? fanUnit : 2 * ray / rays - 1;
          [endX,endY,endZ] = projectorPatternTarget(look,x,floor,sample,phase,spread,motion,row);
        }
        if(useRocks){
          // Do not inherit the previous generic pattern's depth or disabled rays.
          [endX,endY]=rocksFan(rocks.laser,paired?Math.abs(x):x,floor,fanUnit,lane,scannerBeat,spread,motion);
          if(paired){
            endX=side*(endX+cross);
            endZ=17;
            rayEnabled=ray%2===0;
            endY=5.7+(endY-7)*.62+bankLift+fanUnit*bankRoll*1.75;
          }
        }
        if(fanOverride){
          // Shared endpoints on one scanner plane. Alternate the cant of the
          // ceiling and floor in a slow counter-rotation about the lens.
          const angle=(floor?1:-1)*(.71+.47*Math.sin(scannerBeat*.83+lane*.17)*motion)+bankRoll*.65;
          const fanSpan=(2.3+spread*4.7)*fanUnit;
          endX=side*(Math.abs(x)*.28+cross+fanSpan*Math.cos(angle));
          endY=(floor?4.32:6.42)+fanSpan*Math.sin(angle)+bankLift+Math.cos(scannerBeat*.54+lane*.25)*motion*.72;
          endZ=z+14.5;
          rayEnabled=true;
        }
        if(frame.current.realisticLasers!==false){
          // A projector sweeps a straight fan; suppress independent per-ray warp.
          if(!fanOverride&&!useRocks&&!eyeAim&&look>=29&&look<=38){[endX,endY,endZ]=projectorPatternTarget(look,x,floor,fanUnit,phase,spread,motion,row);}
          if(!fanOverride&&!useRocks&&look===24)endZ=z+20;
          const sway=eyeAim?0:frame.current.scannerSway??0;
          endX+=Math.sin((paired?scannerBeat*Math.PI:phase)*.35)*sway*(paired?side*1.6:4);
          endY+=Math.cos((paired?scannerBeat*Math.PI:phase)*.27)*sway*(paired?.65:1.5);
          const move=frame.current.concert;
          if(move && !eyeAim && master===null && banks[bank]===null && !frame.current.laserManual && !flash){
            const hand = floor ? -1 : 1;
            endX = x + (endX-x)*(1+(move.aperture-1)*.65) + hand*move.sweep*(paired?side*1.4:2.7)*motion;
            endY += (move.lift*(paired?1:2.2) + move.sweep*fanUnit*hand*(paired?.55:.85))*motion;
          }
          [endX,endY,endZ]=projectorTarget(x,y,z,endX,endY,endZ);
        }
        if(frame.current.laserCue)[endX,endY,endZ]=aimLaserTarget([x,y,z],[endX,endY,endZ],frame.current.laserCue.pan,frame.current.laserCue.tilt);
        if (fixtures !== emitters) {
          [endX,endY,endZ]=clipProjectorRay([x,y,z],[endX,endY,endZ],bounds??{width:eyeCount>0?17.6:14.6,height:eyeCount>0?10.4:14.5});
        }
        const targetIndex=(index*rays+ray)*3;
        if(!resetPose&&frame.current.realisticLasers!==false){
          endX=targets[targetIndex]+(endX-targets[targetIndex])*blend;
          endY=targets[targetIndex+1]+(endY-targets[targetIndex+1])*blend;
          endZ=targets[targetIndex+2]+(endZ-targets[targetIndex+2])*blend;
        }
        targets[targetIndex]=endX;targets[targetIndex+1]=endY;targets[targetIndex+2]=endZ;
        // Smooth aim only: shutters and drop hits remain on the exact audio boundary.
        direction.set(endX - x, endY - y, endZ - z);
        // Fade sub-pixel beam cores near the observer instead of clipping a
        // cylinder through the camera into a giant, unrealistic triangle.
        const lengthSquared=direction.lengthSq();
        const along=lengthSquared?Math.max(0,Math.min(1,((observer.x-x)*direction.x+(observer.y-y)*direction.y+(observer.z-z)*direction.z)/lengthSquared)):0;
        const distance=Math.hypot(observer.x-x-direction.x*along,observer.y-y-direction.y*along,observer.z-z-direction.z*along);
        const near=Math.max(0,Math.min(1,(distance-.35)/.9));const observerFade=near*near*(3-2*near);
        if(filled && level>0 && rayEnabled){
          if(previousRay>=0){
            const gain=(fanOverride?2.48:paired?1.25:autoConcert?.36:.75)*Math.min(previousFade,observerFade);
            fans.add(fixtures[index],targets,(index*rays+previousRay)*3,targetIndex,previousRay/(rays-1),ray/(rays-1),color,level*gain);
          }
          previousRay=ray;previousFade=observerFade;
        }
        transform.position.set((x + endX) / 2, (y + endY) / 2, (z + endZ) / 2);
        transform.scale.setScalar(0);
        if (level > 0 && rayEnabled) {
          const viewDistance=observer.distanceTo(transform.position);
          const fov=(_.camera as THREE.PerspectiveCamera).fov??45;
          const pixel=2*viewDistance*Math.tan(fov*Math.PI/360)/Math.max(1,_.size.height);
          const radius=concertRig
            ? 2*16*Math.tan(fov*Math.PI/360)*1.83*width*observerFade/Math.max(1,_.size.height)
            : Math.max(.008,pixel*.96)*width*observerFade;
          transform.scale.set(radius,direction.length(),radius);
        }
        transform.quaternion.setFromUnitVectors(up, direction.normalize());
        transform.updateMatrix();
        const beamIndex = index * rays + ray;
        mesh.setMatrixAt(beamIndex, transform.matrix);
        // Scanner energy is shared across the fan. Keep bright edges,
        // with lower interior cores so the LED artwork remains legible.
        const coreGain=filled?(ray===0||ray===rays-1?.84:fanOverride?.31:.39):1;
        mesh.setColorAt(beamIndex, tint.copy(color).multiplyScalar(level * coreGain * (paired ? 1.94 : eye && drop ? 2.35 : drop ? 1.65 : 1.25)));
        if(halos.current){const halo=concertRig?4.1:5.5;transform.scale.x*=halo;transform.scale.z*=halo;transform.updateMatrix();halos.current.setMatrixAt(beamIndex,transform.matrix);halos.current.setColorAt(beamIndex,tint);}
      }
    });
    fans.flush();
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    if(halos.current){halos.current.instanceMatrix.needsUpdate=true;if(halos.current.instanceColor)halos.current.instanceColor.needsUpdate=true;}
  });

  return <><instancedMesh ref={halos} args={[undefined,undefined,fixtures.length*rays]} frustumCulled={false}><cylinderGeometry args={[1,1,1,8,1,true]}/><shaderMaterial ref={haloMaterial} uniforms={haloUniforms} vertexShader={LASER_VERTEX} fragmentShader={LASER_FRAGMENT} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false}/></instancedMesh><instancedMesh ref={beams} args={[undefined, undefined, fixtures.length * rays]} frustumCulled={false}>
    <cylinderGeometry args={[1, 1, 1, 8, 1, true]} />
    <shaderMaterial ref={laserMaterial} uniforms={laserUniforms} vertexShader={LASER_VERTEX} fragmentShader={LASER_FRAGMENT} transparent blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
  </instancedMesh>
  <mesh geometry={fans.geometry} frustumCulled={false}>
   <shaderMaterial ref={sheet} uniforms={fanUniforms} vertexShader={FAN_VERTEX} fragmentShader={FAN_FRAGMENT} transparent depthWrite={false} side={THREE.DoubleSide} forceSinglePass blending={THREE.AdditiveBlending} toneMapped={false}/>
  </mesh><LaserProjectorRigs fixtures={fixtures} eyeCount={eyeCount} frame={frame} color={colors[0]??"#b8f4ff"}/></>;
}
