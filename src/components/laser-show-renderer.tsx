"use client";
import { FestivalMainstage, festivalScreens, FestivalCanopyGeometry, FestivalPortalGeometry, FESTIVAL_LASERS, FESTIVAL_BOUNDS, type FestivalDesign } from "./festival-mainstage";
import "./stage-layout.css";
import type {ScanMode} from "./lighting-optical-beam";
import {INFINITE_AUTO,INFINITE_COUNT,MIRAGE,MIRAGE_AUTO,MIRAGE_BEATS,infiniteAt,isMirage,mirageIndex,mirageOpacity,houseGain} from "@/lib/vfx/mirage";
import {RocksWall} from "./rocks-wall";
import {ConcertCamera,ConcertSet,CONCERT_HEADS,CONCERT_LASERS,CONCERT_WALL} from "./concert-stage";
import {follow,wallLevel} from "@/lib/vfx/stage-dynamics";
import {ROCKS_ALT_LIGHTS} from "@/lib/vfx/red-rocks";
import {nativeStageDpr} from "@/lib/vfx/stage-resolution";
import {StageGraphicsSurface} from "./stage-graphics-surface";
import {STAGE_CAMERAS,stageCameraPose,type CameraPreset} from "@/lib/vfx/stage-camera";
import { StudioLookBrowser } from "./studio-look-browser";
import { LED_VERTEX,LED_FRAGMENT } from "@/lib/vfx/studio-shader";
import { visualLookAt } from "@/lib/vfx/drop-visuals";
import { LaserCueEditor } from "./laser-cue-editor";
import {laserCueAt,type LaserTimeline,type LaserShowCue} from "@/lib/local-audio/laser-timeline";
import { StagePlaybackBar } from "./stage-playback-bar";
import {songMarkers} from "@/lib/local-audio/song-markers";
import {arrangementForTrack} from "@/lib/local-audio/arrangement-profile";
import {TrippyShowMaterial} from "./trippy-show-material";
import {logoPrint,LOGO_AUTO,logoId,NEON_AUTO,NEON_OFFSET,LOGO_LOOKS,LOGO_LIGHTS} from "@/lib/vfx/ketamind-logos";
import {VisualLibrary, tourLooks, visualName, type VisualChoice} from "./visual-library";
import {ROCKS_ALT,ROCKS_SCULPTURES,ROCKS_AUTO,ROCKS_LOOKS,isRocks,rocksAt,rocksLevel,rocksOffset} from "@/lib/vfx/red-rocks";
import {arrangeRecording,recordingAt,scoreRecording} from "@/lib/vfx/song-direction";
import {venueScore,LASER_MOVES,VENUE_SCORES} from "@/lib/vfx/venue-direction";
import {CONCERT_LOOKS,TRIPPY_LOOPS} from "@/lib/vfx/trippy-show";
import {isRetiredVfx} from "@/lib/vfx/vfx-policy";
import {KetamindScenery} from "./ketamind-scenery";
import {HOT_SHOT_DROPS,ketamindAt,isHotShot} from "@/lib/vfx/ketamind-show";
import { concertMotion, fitShowGrid } from "@/lib/local-audio/show-motion";
import { sendUnrealFrame } from "@/lib/local-audio/unreal-output";
import {planHolds,holdAt,followLevel} from "@/lib/local-audio/drop-hold";
import {performanceEnvelopeAt} from "@/lib/local-audio/performance-envelope";
import {showDropSchedule} from "@/lib/local-audio/show-drop-timing";
import { activeDropAt, scannerMotionAt, playbackTimeAt, type ScannerProfile } from "@/lib/local-audio/scanner-motion";
import { performanceColors, showScoreAt, type ShowStyle } from "@/lib/local-audio/show-director";
import { liveStageAt } from "@/lib/live-sync/stage-clock";
import { dropPreviewAt } from "@/lib/local-audio/drop-preview";

import { VfxImport } from "./vfx-import";
import {LightingOpticsPanel} from "./lighting-optics-panel";
import {DropSmoke,type SmokeMode} from "./drop-smoke";
import {LIGHT_OPTICS,type LightOptic} from "@/lib/local-audio/lighting-optics";
import { ConcertHouse } from "./concert-house";
import { VenueAtmosphere, FloorSpill } from "./venue-atmosphere";
import { STUDIO_CLIPS } from "@/lib/vfx/builtins";
import type { VfxClip } from "@/lib/vfx/types";
import { FINGER_WALL_ASPECT } from "@/lib/vfx/finger-led-wall";
import { FingerClubVenue, FingerWallGeometry, FingerWingGeometry, FINGER_FIXTURES, FINGER_SCREENS, MappedVenueWalls } from "./finger-club-venue";
import Image from "next/image";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { AdaptiveDpr, PerspectiveCamera, Sparkles } from "@react-three/drei";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { useReducedMotion } from "framer-motion";
import { AudioLines, Mountain, SlidersHorizontal, Maximize2, Minimize2, Power, Music2, PanelsTopLeft, Orbit, Zap, Radio, Camera, ExternalLink, Gauge, Lightbulb, Monitor, ScanLine, Sparkles as SparklesIcon } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ComponentProps, type CSSProperties, Suspense } from "react";
import * as THREE from "three";
import { useLiveShow } from "./use-live-show";
import { useSystemShowAudio } from "./use-system-show-audio";
import { LiveInputControls } from "./live-input-controls";
import { useLocalPlayback, type PlaybackSample } from "./local-playback-provider";
import {dropSourcesFor,type DropVfxBank} from "@/lib/vfx/drop-bank";
import {dropMediaAt} from "@/lib/vfx/audio-reactivity";
import {ModernVenueDressing} from "./modern-venue-dressing";
import {AdaptiveMenagerieMaterial} from "./adaptive-menagerie-material";
import {type MenageriePalette} from "@/lib/vfx/adaptive-menagerie";
import {AutomaticVfxSurface} from "./automatic-vfx-surface";
import { VfxVideoMaterial, type VideoFit } from "./vfx-video-material";
import { ShrineVenue, SHRINE_LASERS } from "./shrine-venue";
import { CompactShowConsole, DeskFader } from "./compact-show-console";
import { LiveLaserControls, type LaserTarget } from "./live-laser-controls";
import { SHOW_LOOKS, ShowDesk, type ShowLook } from "./show-desk";
import { ArenaCueControls, type ArenaCue } from "./arena-cue-controls";
import { programSong, songCueAt, showMotionAt, type SongCue } from "@/lib/local-audio/song-show";
import { arenaAttacks, arenaDrops } from "@/lib/local-audio/arena-drops";
import { ARENA_PATTERNS, CEILING_PATTERNS, ArenaLasers, ArenaMovingHead, CENTER_FIXTURES, CircularArena, type ArenaFrame, type CeilingPattern } from "./circular-arena";

import { laserReleaseAt, type LaserRelease } from "@/lib/local-audio/laser-policy";

type Bands = { full: number[]; low: number[]; mid: number[]; high: number[] };

type RigLayout = "truss" | "ring" | "wings" | "floor";
type RigChoice = "auto" | RigLayout;
type ScreenLayout = "cinema" | "totems" | "mosaic" | "diamonds" | "orbit";
type ScreenChoice = "auto" | ScreenLayout;
type ScreenContent = "auto" | "generative" | "vj-pack";
type ShowLayer = "all" | "lasers" | "lights" | "screens";
type StagePreset = "mainstage" | "hangar" | "panorama" | "fingerclub" | "shrine" | "circular" | "festival" | "portal" | "cathedral" | "warehouse" | "prism" | "bunker" | "halo";
type RhythmStyle = "auto" | "banks" | "chase" | "strobe" | "open";
type BeamShape = "straight" | "sine" | "helix" | "zigzag";
type FloorPattern = "grid" | "rings" | "chevrons" | "circuit";
type RenderQuality = "balanced" | "crisp" | "ultra" | "native";
type LaserZone = "left" | "right" | "floor";
type ScreenShape = "club-wall" | "portal" | "canopy" | "rect" | "circle" | "diamond" | "chevron";
type ScreenSpec = { contentWindow?:[number,number,number,number]; position: [number, number, number]; rotation?: [number, number, number]; scale: [number, number, number]; shape?: ScreenShape; patternOffset: number };
type MusicFeatures = { energy: number; bass: number; mids: number; highs: number; transient: number; drop: number };
const EMPTY_CUES: ArenaCue[] = [];
const EMPTY_LASER_TIMELINE:LaserTimeline={enabled:false,cues:[]};
const EMPTY: Bands = { full: [], low: [], mid: [], high: [] };
const PATTERN_NAMES = ["Prism fan", "Crossfire X", "Laser tunnel", "Kinetic burst", "Cross lattice", "Horizon sweep", "Helix bloom", "Split-cross chase", "Diamond cut", "Star forge", "Cross crown", "Orbital cage", "Wobble web", "Alien iris", "Bass zipper", "Chaos braid", "Subwoofer sway", "Cathedral vault", "Shockwave fan", "Mirror vortex", "Serpent sweep", "Portal collapse"];
const CROSS_PATTERNS = [1, 4, 7, 10, 14];
const LASER_COLOR_OPTIONS = ["#45ffe2", "#2a8cff", "#ff3d98", "#9a70ff", "#ff5b3d", "#ffd84a", "#78ff4d", "#ffffff", "#ff1744", "#00e5ff", "#ff9100", "#b6ff00"];
const NEW_STAGES:StagePreset[]=["mainstage","hangar","panorama","festival"];
const isFestival=(stage:StagePreset)=>NEW_STAGES.includes(stage);
const STAGE_PRESETS: Record<StagePreset, { label: string; rig: RigLayout; screens: ScreenLayout; camera: CameraPreset }> = {
  mainstage:{label:"Aurora / Sky Portal",rig:"truss",screens:"cinema",camera:"arena"},
  hangar:{label:"House / Warehouse Hangar",rig:"truss",screens:"cinema",camera:"arena"},
  panorama:{label:"Bass / Panorama Mainstage",rig:"truss",screens:"cinema",camera:"arena"},
  fingerclub: { label: "Finger Club / Eye Rig", rig: "truss", screens: "diamonds", camera: "arena" },
  shrine: { label: "The Shrine", rig: "truss", screens: "cinema", camera: "arena" },
  circular: { label: "Circular arena", rig: "truss", screens: "cinema", camera: "arena" },
  festival: { label: "Fossil / Festival Mainstage", rig: "truss", screens: "cinema", camera: "arena" },
  portal: { label: "Orbital portal", rig: "ring", screens: "orbit", camera: "booth" },
  cathedral: { label: "Laser cathedral", rig: "wings", screens: "diamonds", camera: "arena" },
  warehouse: { label: "Warehouse floor", rig: "floor", screens: "mosaic", camera: "booth" },
  prism: { label: "Prism temple", rig: "wings", screens: "diamonds", camera: "overhead" },
  bunker: { label: "Bass bunker", rig: "floor", screens: "totems", camera: "arena" },
  halo: { label: "Halo arena", rig: "ring", screens: "orbit", camera: "arena" },
};
const STAGE_CHOICES=Object.keys(STAGE_PRESETS) as StagePreset[];
const VJ_LOOPS = [...STUDIO_CLIPS, ...ROCKS_LOOKS.map(({name},i)=>({
  id:"rocks-loop-"+i,label:name+" · loop",group:"Red Rocks loops",
  src:"/vfx/showcase/loop-"+i+".mp4",poster:"/vfx/showcase/loop-"+i+".jpg"
})), ...[
  ["glitch-bw","Monochrome glitch"],["dark-driving-tunnel","Dark driving tunnel"],
  ["full-kaledia","Full kaleidoscope"],["strange-kaleidoscope","Strange kaleidoscope"],
  ["night-highway-drive","Night highway drive"],["varied-compositions","Varied compositions"],
  ["mono-compositions","Mono compositions"],
  ["eyeinfection-spiders", "Eyeinfection Spiders", "EYEINFECTION"],
  ["eyeinfection-rotate", "Eyeinfection Rotate", "EYEINFECTION"],
  ["eyeinfection-crawl", "Eyeinfection Crawl", "EYEINFECTION"],
  ["glitch-gaf-01", "Glitch GAF 01", "Glitch pack"],
  ["glitch-gaf-02", "Glitch GAF 02", "Glitch pack"],
  ["glitch-gaf-03", "Glitch GAF 03", "Glitch pack"],
  ["glitch-gaf-04", "Glitch GAF 04", "Glitch pack"],
  ["glitch-showcase", "Glitch Showcase", "Glitch pack"],
  ["shrek-blast", "Shrek Blast", "Shrek Rave"],
  ["shrek-building", "Shrek Building", "Shrek Rave"],
  ["shrek-dualwield", "Shrek Dualwield", "Shrek Rave"],
  ["shrek-dumpy-walk", "Shrek Dumpy Walk", "Shrek Rave"],
  ["shrek-fire", "Shrek Fire", "Shrek Rave"],
  ["shrek-floss", "Shrek Floss", "Shrek Rave"],
  ["shrek-matrix", "Shrek Matrix", "Shrek Rave"],
  ["shrek-nuketown", "Shrek Nuketown", "Shrek Rave"],
  ["shrek-posing", "Shrek Posing", "Shrek Rave"],
  ["shrek-thrust", "Shrek Thrust", "Shrek Rave"],
  ["buseyvisual2", "Busey Visual 2", "User clips"],
  ["halogram", "Halogram", "User clips"],
  ["castlegram", "Castlegram", "User clips"],
  ["apex", "Apex", "User clips"],
  ["amber-reactor", "Amber Reactor"], ["neon-horizon", "Neon Horizon"], ["violet-vortex", "Violet Vortex"],
  ["blue-turbine", "Blue Turbine"], ["silver-spiral", "Silver Spiral"], ["acid-circles", "Acid Circles"],
  ["chromatic-rotor", "Chromatic Rotor"], ["star-corridor", "Star Corridor"], ["neon-geometry", "Neon Geometry"],
  ["dirty-heads", "Dirty Heads"], ["escape-velocity", "Escape Velocity"], ["trash-circle", "Particle Ring"], ["hd-tunnel", "Monochrome Tunnel"], ["vhs-dimension", "VHS Dimension"], ["stoners-odyssey", "Stoner’s Odyssey"],
  ["bw-kaledia", "B/W Kaledia"], ["glitch-color", "Chromatic Glitch"], ["liquid-grid", "Liquid Grid"], ["neon-hexagons", "Neon Hexagons"], ["square-kaledia", "Square Kaledia"], ["sunset-kaledia", "Sunset Kaledia"],
  ["kaleidoscope-lights", "Kaleidoscope Lights"], ["abstract-figures", "Abstract Figures"], ["kaleidoscope-texture", "Prismatic Texture"], ["blue-triangle-tunnel", "Blue Triangle Tunnel"], ["red-line-tunnels", "Red Line Tunnels"], ["triangle-vj-loop", "Triangle Flight"], ["neon-shapes", "Neon Shapes"], ["red-neon-tunnel", "Red Neon Tunnel"], ["violet-rhombus", "Violet Rhombus"], ["mirror-shapes", "Mirror Shapes"], ["abstract-sequence", "Abstract Sequence"],
  ["alien-lab", "Alien Laboratory"], ["psychedelic-ink", "Psychedelic Ink"], ["wormhole", "Deep Space Wormhole"], ["space-nebula", "Bass Nebula"], ["orange-liquid", "Orange Hypnosis"], ["blue-liquid", "Blue Hypnosis"], ["motion-kaleidoscope", "Motion Kaleidoscope"], ["pink-light-tunnel", "Pink Light Tunnel"],
  ["exploring-cosmos", "Exploring the Cosmos"], ["fractal-space-tunnel", "Fractal Space Tunnel"], ["fluorescent-nebula", "Fluorescent Nebula"], ["liquid-galaxy", "Liquid Galaxy"], ["intergalactic-journey", "Intergalactic Journey"], ["night-city-drive", "Night City Drive"], ["surreal-dancer", "Surreal Dancer"], ["starry-sky-travel", "Starry Sky Travel"], ["moonlight-alien", "Moonlight Alien"],
].map(([id, label, group]) => ({ id, label, group: group || "Library", src: `/vj-loops/${id}.mp4`, poster: `/vj-loops/thumbs/${id}.jpg` }))];
const LASER_BODY = new THREE.CylinderGeometry(.13, .17, .3, 12);
const LASER_LENS = new THREE.CircleGeometry(.075, 16);
const LASER_VOLUME = new THREE.ConeGeometry(.105, 8.1, 16, 1, true);
const LASER_LINE = new THREE.CylinderGeometry(.008, .008, 8.6, 8);
const LASER_CORE = new THREE.CylinderGeometry(.0028, .0028, 8.64, 6);


function screensFor(layout: ScreenLayout): ScreenSpec[] {
  if (layout === "totems") return [-4.8, -2.4, 0, 2.4, 4.8].map((x, index) => ({ position: [x, 2.45 + (index % 2) * .2, -5.18], scale: [.34, 1.25, 1], patternOffset: index * 2 }));
  if (layout === "mosaic") return Array.from({ length: 8 }, (_, index) => ({ position: [((index % 4) - 1.5) * 2.65, 1.45 + Math.floor(index / 4) * 2.05, -5.18], scale: [.48, .64, 1], patternOffset: index }));
  if (layout === "diamonds") return [{ position: [0, 2.55, -5.2], scale: [.92, .92, 1], shape: "diamond" as const, patternOffset: 0 }, ...[-4.6, -2.3, 2.3, 4.6].map((x, index) => ({ position: [x, 2.3 + index % 2 * .5, -5.12] as [number, number, number], scale: [.48, .48, 1] as [number, number, number], shape: "diamond" as const, patternOffset: index + 3 }))];
  if (layout === "orbit") return [{ position: [0, 2.55, -5.2], scale: [1.05, 1.05, 1], shape: "circle" as const, patternOffset: 0 }, ...Array.from({ length: 6 }, (_, index) => { const angle = index / 6 * Math.PI * 2; return { position: [Math.cos(angle) * 4.7, 2.55 + Math.sin(angle) * 1.65, -5.08] as [number, number, number], scale: [.42, .42, 1] as [number, number, number], shape: "circle" as const, patternOffset: index + 2 }; })];
  return [{ position: [0, 2.55, -5.31], scale: [1.55, 1.48, 1], patternOffset: 0 }, { position: [-5.35, 2.15, -4.92], rotation: [0, .34, 0], scale: [.52, .9, 1], patternOffset: 4 }, { position: [5.35, 2.15, -4.92], rotation: [0, -.34, 0], scale: [.52, .9, 1], patternOffset: 8 }];
}

function average(values: number[], start: number, end: number) {
  if (!values.length) return 0; const first = Math.max(0, Math.floor(start)); const last = Math.min(values.length, Math.ceil(end)); let total = 0;
  for (let index = first; index < last; index++) total += values[index]; return total / Math.max(1, last - first);
}

function featuresAt(bands: Bands, progress: number, duration: number): MusicFeatures {
  const length = bands.full.length; if (!length) return { energy: 0, bass: 0, mids: 0, highs: 0, transient: 0, drop: 0 };
  // Causal windows in seconds: a kick cannot drive the wall before it sounds.
  const index = Math.min(length, Math.floor(progress * length) + 1);
  const hz = length / Math.max(1, duration);
  const fast = Math.max(2, Math.round(hz * .045)), pre = Math.max(fast+1, Math.round(hz * .55)), bed = Math.max(pre+1, Math.round(hz * 3));
  const energy = average(bands.full, index - fast, index); const bass = average(bands.low, index - fast, index); const mids = average(bands.mid, index - fast, index); const highs = average(bands.high, index - fast, index);
  const previousEnergy = average(bands.full, index - pre, index - fast); const previousBass = average(bands.low, index - pre, index - fast); const previousHighs = average(bands.high, index - pre, index - fast); const energyBed = average(bands.full, index - bed, index - pre);
  const transient = THREE.MathUtils.clamp(Math.max(0, energy - previousEnergy) * 2.2 + Math.max(0, highs - previousHighs) * 1.2, 0, 1);
  const drop = THREE.MathUtils.clamp(Math.max(0, bass - previousBass) * 3.4 + Math.max(0, energy - previousEnergy) * 2.1 + transient * .45 + Math.max(0, energy - energyBed - .28) * .35, 0, 1);
  return { energy, bass, mids, highs, transient, drop };
}

function isSubDrop({ bass, mids, energy, drop }: MusicFeatures) {
  return drop > .46 && bass > .61 && energy > .38 && bass > mids * 1.16;
}

function cueFor(progress: number, duration: number, bpm: number, energy: number, bass: number, mids: number, highs: number, drop = 0, beatOffset = 0) {
  const beat = Math.max(0, progress * duration - beatOffset) * bpm / 60; const scene = Math.floor(beat / 32); let pattern = [1, 12, 4, 7, 13, 10, 14, 3, 4, 1, 7, 15, 10, 5, 14, 0][scene % 16]; let speed = .08; let section = "Intro";
  if (progress > .92) { pattern = 0; speed = .045 + energy * .08; section = "Outro"; }
  else if (drop > .52) { speed = .3 + energy * .2; section = "Impact"; }
  else if (energy > .64 || bass > .68) { speed = .22 + energy * .24 + highs * .08; section = progress < .58 ? "Drop I" : "Final drop"; }
  else if (energy < .26) { speed = .035 + energy * .09 + mids * .025; section = progress < .12 ? "Intro" : "Breakdown"; }
  else if (energy < .48) { speed = .09 + energy * .13; section = "Build"; }
  else { speed = .15 + energy * .17 + highs * .045; section = "Lift"; }
  return { pattern, speed, section, label: PATTERN_NAMES[pattern] };
}

function fixtureGate(showBeat: number, index: number, count: number, pattern: number, lights = false, style: RhythmStyle = "auto") {
  if (style === "open") return 1;
  const division = style === "strobe" ? 8 : lights ? 2 : 4; const step = Math.floor(showBeat * division); const beat = Math.floor(showBeat); const automatic = (pattern + Math.floor(showBeat / 8) + (lights ? 2 : 0)) % 6; const scene = style === "banks" ? 0 : style === "chase" ? 2 : style === "strobe" ? 5 : automatic; const mirror = Math.min(index, count - 1 - index);
  if (scene === 0) return (index < count / 2) === (step % 2 === 0) ? 1 : 0;
  if (scene === 1) return mirror % 4 === step % 4 ? 1 : 0;
  if (scene === 2) return index % 4 === step % 4 || (beat % 4 === 0 && index % 4 === (step + 2) % 4) ? 1 : 0;
  if (scene === 3) return (index + step) % 3 !== 0 && step % 4 !== 3 ? 1 : 0;
  if (scene === 4) return index % 2 === step % 2 || mirror === step % Math.max(1, Math.ceil(count / 2)) ? 1 : 0;
  return step % 8 < 5 ? 1 : 0;
}

function fixtureDensityGate(index: number, count: number, density: number) {
  const distance = Math.abs(index - (count - 1) / 2); return distance <= Math.max(.5, count * density * .5) ? 1 : 0;
}

function fixtureOrigin(index: number, count: number, layout: RigLayout, wash = false): [number, number, number] {
  const lane = index - (count - 1) / 2; const unit = index / count * Math.PI * 2;
  if (layout === "ring") return [Math.cos(unit) * (wash ? 3.2 : 3.8), 2.5 + Math.sin(unit) * (wash ? 1.15 : 1.55), -4.35 + Math.sin(unit) * .45];
  if (layout === "wings") { const side = index < count / 2 ? -1 : 1; const row = index % Math.ceil(count / 2); return [side * (4.15 + row * .2), 1.05 + row * .58, -2.8 - row * .48]; }
  if (layout === "floor") return [lane * (wash ? 1.05 : .72), .28 + (index % 2) * .16, -1.2 - (index % 3) * .72];
  const center = Math.max(0, 1 - Math.abs(lane) / Math.max(1, count * .24)); const depthBand = index % 3;
  return [lane * (wash ? 1.14 : .72), wash ? 4.42 : 4.08 + center * .7 + depthBand * .08, wash ? -4.48 : -2.38 - center * .82 - depthBand * .18];
}

function CameraRig({ preset, circular, shrine, club = false, festival = false }: { preset: CameraPreset; circular: boolean; shrine: boolean; club?: boolean; festival?:boolean }) {
 const size=useThree(state=>state.size),invalidate=useThree(state=>state.invalidate);
 const camera=useRef<THREE.PerspectiveCamera>(null);
 const pose=useMemo(()=>stageCameraPose(preset,{circular,shrine,club,festival}),[preset,circular,shrine,club,festival]);
 const aspect=size.width&&size.height?size.width/size.height:1;
 const fov=Math.min(festival?90:108,THREE.MathUtils.radToDeg(2*Math.atan(Math.tan(THREE.MathUtils.degToRad(pose.fov/2))/Math.min(1,aspect))));
 useLayoutEffect(()=>{const view=camera.current;if(!view)return;view.position.set(...pose.position);view.lookAt(...pose.target);view.updateProjectionMatrix();invalidate();},[pose,invalidate,fov]);
 return <PerspectiveCamera ref={camera} makeDefault fov={fov} position={pose.position}/>;
}

function paletteFor(pattern: number) {
  const palettes = [
    ["#45ffe2", "#2a8cff", "#f5fbff"],
    ["#ff3d98", "#7458ff", "#44e9ff"],
    ["#ff5b3d", "#ffd84a", "#ff3b8d"],
    ["#55ffd0", "#ff4dc4", "#9a70ff"],
  ];
  return palettes[Math.floor(pattern / 3) % palettes.length];
}

function laserPathGeometry(shape: BeamShape, core = false) {
  if (shape === "straight") return core ? LASER_CORE : LASER_LINE;
  const points = Array.from({ length: 33 }, (_, index) => {
    const progress = index / 32; const distance = progress * 8.64; const fadeIn = Math.min(1, progress * 5); let x = 0; let z = 0;
    if (shape === "sine") x = Math.sin(progress * Math.PI * 5) * .19 * fadeIn;
    else if (shape === "helix") { const angle = progress * Math.PI * 8; x = Math.sin(angle) * .15 * fadeIn; z = Math.cos(angle) * .15 * fadeIn; }
    else { const phase = (progress * 8) % 2; x = ((phase < 1 ? phase : 2 - phase) * .38 - .19) * fadeIn; }
    return new THREE.Vector3(x, -distance, z);
  });
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 64, core ? .0028 : .008, core ? 5 : 7, false);
}

function LedWall({ position, rotation = [0, 0, 0], scale = [1, 1, 1], shape = "rect", energy, bass, mids, highs, impact, pattern, time, power, arenaFrame, visualSpeed = 1, visualFreeze = false, visualSaturation = 1, visualMirror = false, studioLook = -1, visualDropAuto = false, visualFadeBeats = 2, visualDrops = [] }: { visualDropAuto?:boolean;visualFadeBeats?:number;visualDrops?:readonly number[]; visualSpeed?: number; visualFreeze?: boolean; visualSaturation?: number; visualMirror?: boolean; studioLook?: number; arenaFrame?: ArenaFrame; position: [number, number, number]; rotation?: [number, number, number]; scale?: [number, number, number]; shape?: ScreenShape; energy: number; bass: number; mids: number; highs: number; impact: number; pattern: number; time: number; power: number }) {
  const lookTransition=useRef({from:studioLook,to:studioLook,at:0});
  const material = useRef<THREE.ShaderMaterial>(null);
  const palette = useMemo(()=>paletteFor(pattern).map(color=>new THREE.Color(color)),[pattern]);
  const uniforms = useMemo(() => ({
    uPreviousStudio:{value:-1},uLookMix:{value:1},uStudio: {value:-1}, uSaturation: {value:1}, uMirror: {value:0}, uTime: { value: 0 }, uEnergy: { value: 0 }, uBass: { value: 0 }, uMids: { value: 0 }, uHighs: { value: 0 }, uPattern: { value: 0 }, uPower: { value: 0 }, uImpact: { value: 0 },
    uA: { value: new THREE.Color("#45ffe2") }, uB: { value: new THREE.Color("#2a8cff") }, uC: { value: new THREE.Color("#f5fbff") },
  }), []);
  useFrame((_, delta) => {
    if (!material.current) return;
    const u = material.current.uniforms; const ease = 1 - Math.exp(-delta * 4.2);
    const clock=arenaFrame?.current;
    const audioTime=clock?.time??time;
    const score=clock?.score;
    const chosen=score?{from:score.previous,to:score.look,mix:score.mix}:visualDropAuto?visualLookAt(audioTime,visualDrops,clock?.bpm??120,visualFadeBeats):null;
    const transition=lookTransition.current;
    if(!chosen&&transition.to!==studioLook){transition.from=transition.to;transition.to=studioLook;transition.at=performance.now();}
    const mix=chosen?.mix??Math.min(1,(performance.now()-transition.at)/650);
    if(!visualFreeze){u.uPreviousStudio.value=chosen?.from??transition.from;u.uLookMix.value=mix*mix*(3-2*mix);u.uStudio.value=chosen?.to??studioLook;}u.uSaturation.value=visualSaturation;u.uMirror.value=Number(visualMirror);
    if (!visualFreeze) u.uTime.value = arenaFrame ? showMotionAt(arenaFrame.current.cue,arenaFrame.current.time,arenaFrame.current.bpm)*60/arenaFrame.current.bpm : THREE.MathUtils.lerp(u.uTime.value, time, ease * .42);
    if (!visualFreeze) u.uTime.value *= visualSpeed;
    u.uEnergy.value = THREE.MathUtils.lerp(u.uEnergy.value, clock?.energy??energy, ease);
    u.uBass.value = THREE.MathUtils.lerp(u.uBass.value, clock?.bass??bass, ease);
    u.uMids.value = THREE.MathUtils.lerp(u.uMids.value, clock?.mids??mids, ease);
    u.uHighs.value = THREE.MathUtils.lerp(u.uHighs.value, clock?.highs??highs, ease);
    u.uImpact.value = arenaFrame ? arenaFrame.current.hit : THREE.MathUtils.lerp(u.uImpact.value, impact, 1 - Math.exp(-delta * 12));
    u.uPattern.value = arenaFrame ? (arenaFrame.current.dropBeat !== null ? 4 : (arenaFrame.current.cue?.top ?? Math.floor(arenaFrame.current.beat / 4)) % 16) : THREE.MathUtils.lerp(u.uPattern.value, pattern, ease * .25);
    const targetPower = power*(score?.brightness??1)*(clock?.screenGain??1);
    u.uPower.value = power===0 || clock?.concert || (clock?.dropBeat!=null && clock.dropBeat<.125)
      ? targetPower : THREE.MathUtils.lerp(u.uPower.value, targetPower, ease);
    if(score){u.uA.value.set(score.palette[0]);u.uB.value.set(score.palette[1]);u.uC.value.set(score.palette[2]);}
    else {u.uA.value.lerp(palette[0], ease * .35); u.uB.value.lerp(palette[1], ease * .35); u.uC.value.lerp(palette[2], ease * .35);}
  });
  return <group position={position} rotation={rotation} scale={scale}>
    <group rotation={shape === "diamond" ? [0, 0, Math.PI / 4] : undefined}>
      {shape === "club-wall" ? <mesh renderOrder={3}><FingerWallGeometry/><shaderMaterial ref={material} uniforms={uniforms} vertexShader={LED_VERTEX} fragmentShader={LED_FRAGMENT} toneMapped={false}/></mesh> : shape === "portal" ? <mesh renderOrder={3}><FestivalPortalGeometry/><shaderMaterial ref={material} uniforms={uniforms} vertexShader={LED_VERTEX} fragmentShader={LED_FRAGMENT} toneMapped={false} side={THREE.DoubleSide}/></mesh> : shape === "canopy" ? <mesh renderOrder={3}><FestivalCanopyGeometry/><shaderMaterial ref={material} uniforms={uniforms} vertexShader={LED_VERTEX} fragmentShader={LED_FRAGMENT} toneMapped={false} side={THREE.DoubleSide}/></mesh> : shape === "chevron" ? <><mesh position={[0,0,-.03]} scale={[1.035,1.025,1]}><FingerWingGeometry/><meshStandardMaterial color="#090a0d" side={THREE.DoubleSide}/></mesh><mesh position={[0,0,.025]} renderOrder={3}><FingerWingGeometry/><shaderMaterial ref={material} uniforms={uniforms} vertexShader={LED_VERTEX} fragmentShader={LED_FRAGMENT} toneMapped={false} side={THREE.DoubleSide}/></mesh></> : shape === "circle" ? <><mesh position={[0, 0, -.08]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[1.36, 1.36, .18, 48]} /><meshStandardMaterial color="#111719" metalness={.78} roughness={.24} /></mesh><mesh renderOrder={3} position={[0, 0, .025]}><circleGeometry args={[1.23, 64]} /><shaderMaterial ref={material} uniforms={uniforms} vertexShader={LED_VERTEX} fragmentShader={LED_FRAGMENT} toneMapped={false} depthTest={!!arenaFrame} /></mesh></> : <><mesh position={[0, 0, -.08]}><boxGeometry args={shape === "diamond" ? [3.96, 3.96, .18] : [5.08, 2.68, .18]} /><meshStandardMaterial color="#111719" metalness={.78} roughness={.24} /></mesh><mesh renderOrder={3} position={[0, 0, .025]}><planeGeometry args={shape === "diamond" ? [3.7, 3.7, 1, 1] : [4.82, 2.42, 1, 1]} /><shaderMaterial ref={material} uniforms={uniforms} vertexShader={LED_VERTEX} fragmentShader={LED_FRAGMENT} toneMapped={false} depthTest={!!arenaFrame} /></mesh>{shape !== "diamond" && <mesh position={[0, -1.4, -.02]}><boxGeometry args={[5.18, .08, .22]} /><meshStandardMaterial color="#252e30" metalness={.92} roughness={.18} /></mesh>}</>}
    </group>
  </group>;
}

function VjWall({ trippy,adaptive, onReady, autoSources, src, contentWindow, position, rotation = [0, 0, 0], scale = [1, 1, 1], shape = "rect", playing, speed, impact, power, arenaFrame, fit, visualSpeed = 1, visualFreeze = false, visualSaturation = 1, visualMirror = false }: { trippy?:{drops:readonly number[];motif:number;brandEvery:number;connected?:boolean;songKey?:string;songTitle?:string;songArtist?:string;duration?:number;beatOffset?:number;program?:readonly {time:number;end?:number;section:string}[]};adaptive?:{drops:readonly number[];dropBars:number;wildness:number;palette:MenageriePalette;songKey?:string;beatOffset?:number};onReady?:(ready:boolean)=>void;autoSources?:readonly string[]; visualSpeed?: number; visualFreeze?: boolean; visualSaturation?: number; visualMirror?: boolean;
  contentWindow?:[number,number,number,number]; arenaFrame?: ArenaFrame; src: string; position: [number, number, number]; rotation?: [number, number, number];
  scale?: [number, number, number]; shape?: ScreenShape; playing: boolean; speed: number; impact: number; power: number; fit: VideoFit;
}) {
  const aspect = shape==="club-wall" ? FINGER_WALL_ASPECT : shape==="portal" ? 30.5/16 : shape==="canopy" ? 28/(10+Math.PI*2+5) : (shape === "rect" ? 4.82 / 2.42 : 1) * Math.abs(scale[0] / scale[1]);
  const video = trippy&&arenaFrame ? <TrippyShowMaterial clock={()=>arenaFrame.current} drops={trippy.drops} motif={trippy.motif} brandEvery={trippy.brandEvery} connected={trippy.connected} songKey={trippy.songKey} songTitle={trippy.songTitle} songArtist={trippy.songArtist} duration={trippy.duration} beatOffset={trippy.beatOffset} program={trippy.program} speed={visualSpeed} playing={playing} frozen={visualFreeze} power={power} aspect={contentWindow?1.65:aspect} contentWindow={contentWindow} diamond={shape==="diamond"} fit={fit} saturation={visualSaturation} mirror={visualMirror}/> : adaptive&&arenaFrame ? <AdaptiveMenagerieMaterial clock={()=>arenaFrame.current} songKey={adaptive.songKey} beatOffset={adaptive.beatOffset} drops={adaptive.drops} dropBars={adaptive.dropBars} wildness={adaptive.wildness} palette={adaptive.palette} playing={playing} frozen={visualFreeze} power={power} speed={visualSpeed} aspect={contentWindow?1.65:aspect} contentWindow={contentWindow} diamond={shape==="diamond"} fit={fit} saturation={visualSaturation} mirror={visualMirror}/> : <VfxVideoMaterial onReady={onReady} frozen={visualFreeze} autoSources={autoSources} contentWindow={contentWindow} rate={visualSpeed} saturation={visualSaturation} mirror={visualMirror} src={src} playing={playing && !visualFreeze} aspect={contentWindow?1.65:aspect} diamond={shape === "diamond"} fit={fit}
    clock={arenaFrame ? () => arenaFrame.current : undefined} power={power} hit={() => arenaFrame?.current.hit ?? impact} speed={speed} depthTest={!!arenaFrame} />;
  return <group position={position} rotation={rotation} scale={scale}>
    <group rotation={shape === "diamond" ? [0, 0, Math.PI / 4] : undefined}>
      {shape === "club-wall" ? <mesh renderOrder={3}><FingerWallGeometry/>{video}</mesh> : shape === "portal" ? <mesh renderOrder={3}><FestivalPortalGeometry/>{video}</mesh> : shape === "canopy" ? <mesh renderOrder={3}><FestivalCanopyGeometry/>{video}</mesh> : shape === "chevron" ? <><mesh position={[0,0,-.03]} scale={[1.035,1.025,1]}><FingerWingGeometry/><meshStandardMaterial color="#090a0d" side={THREE.DoubleSide}/></mesh><mesh position={[0,0,.025]} renderOrder={3}><FingerWingGeometry/>{video}</mesh></> : shape === "circle" ? <>
        <mesh position={[0, 0, -.08]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[1.36, 1.36, .18, 48]} /><meshStandardMaterial color="#111719" metalness={.78} roughness={.24} /></mesh>
        <mesh position={[0, 0, .025]} renderOrder={3}><circleGeometry args={[1.23, 64]} />{video}</mesh>
      </> : <>
        <mesh position={[0, 0, -.08]}><boxGeometry args={shape === "diamond" ? [3.96, 3.96, .18] : [5.08, 2.68, .18]} /><meshStandardMaterial color="#111719" metalness={.78} roughness={.24} /></mesh>
        <mesh position={[0, 0, .025]} renderOrder={3}><planeGeometry args={shape === "diamond" ? [3.7, 3.7] : [4.82, 2.42]} />{video}</mesh>
      </>}
    </group>
  </group>;
}

function ScreenPracticalLights({ screen, color, energy, impact, power }: { screen: ScreenSpec; color: string; energy: number; impact: number; power: number }) {
  const intensity = Math.min(1, (.24 + energy * .62 + impact * .45) * power);
  const points = useMemo(() => {
    if (screen.shape === "circle") return Array.from({ length: 18 }, (_, index) => { const angle = index / 18 * Math.PI * 2; return [Math.cos(angle) * 1.48, Math.sin(angle) * 1.48, .13] as [number, number, number]; });
    const topBottom = Array.from({ length: 10 }, (_, index) => -2.28 + index * .507).flatMap((x) => [[x, 1.34, .13], [x, -1.34, .13]] as [number, number, number][]);
    const sides = [-.72, 0, .72].flatMap((y) => [[-2.48, y, .13], [2.48, y, .13]] as [number, number, number][]);
    return [...topBottom, ...sides];
  }, [screen.shape]);
  return <group position={screen.position} rotation={screen.rotation} scale={screen.scale}><group rotation={screen.shape === "diamond" ? [0, 0, Math.PI / 4] : undefined}>
    {screen.shape === "circle" ? <><mesh position={[0, 0, .035]}><torusGeometry args={[1.48, .026, 8, 64]} /><meshStandardMaterial color="#242b2d" metalness={.92} roughness={.18} /></mesh><mesh position={[0, 0, .055]}><torusGeometry args={[1.48, .008, 6, 64]} /><meshBasicMaterial color={color} transparent opacity={.25 + intensity * .38} toneMapped={false} /></mesh></> : <><mesh position={[0, 1.34, .035]}><boxGeometry args={[5.02, .065, .09]} /><meshStandardMaterial color="#242b2d" metalness={.92} roughness={.18} /></mesh><mesh position={[0, -1.34, .035]}><boxGeometry args={[5.02, .065, .09]} /><meshStandardMaterial color="#242b2d" metalness={.92} roughness={.18} /></mesh><mesh position={[-2.48, 0, .035]}><boxGeometry args={[.065, 2.62, .09]} /><meshStandardMaterial color="#242b2d" metalness={.92} roughness={.18} /></mesh><mesh position={[2.48, 0, .035]}><boxGeometry args={[.065, 2.62, .09]} /><meshStandardMaterial color="#242b2d" metalness={.92} roughness={.18} /></mesh></>}
    {points.map((point, index) => <group key={index} position={point}><mesh position={[0, 0, -.025]}><cylinderGeometry args={[.062, .072, .055, 10]} /><meshStandardMaterial color="#0a0d0e" metalness={.9} roughness={.2} /></mesh><mesh position={[0, 0, .018]}><sphereGeometry args={[.038, 10, 8]} /><meshBasicMaterial color={index % 3 === 0 ? "#ffffff" : color} transparent opacity={.38 + intensity * .62} toneMapped={false} /></mesh></group>)}
    <pointLight position={[0, 0, .7]} color={color} intensity={intensity * .42} distance={4.2} decay={2.25} />
  </group></group>;
}

function LaserCone({ frame, color, index, origin, energy, bass, mids, highs, impact, spread:baseSpread, intensity, motion, time, songTime, pattern:basePattern, speed, gate, beamWidth, beamShape, upward = false }: { frame?: ArenaFrame; color: string; index: number; origin: [number, number, number]; energy: number; bass: number; mids: number; highs: number; impact: number; spread: number; intensity: number; motion: number; time: number; songTime: number; pattern: number; speed: number; gate: number; beamWidth: number; beamShape: BeamShape; upward?: boolean }) {
  const group = useRef<THREE.Group>(null); const beamPath = useRef<THREE.Group>(null); const beam = useRef<THREE.Mesh>(null); const line = useRef<THREE.Mesh>(null); const core = useRef<THREE.Mesh>(null);
  const lineGeometry = useMemo(() => laserPathGeometry(beamShape), [beamShape]); const coreGeometry = useMemo(() => laserPathGeometry(beamShape, true), [beamShape]);
  useEffect(() => () => { if (beamShape !== "straight") { lineGeometry.dispose(); coreGeometry.dispose(); } }, [beamShape, lineGeometry, coreGeometry]);
  const smooth = useRef({ energy: 0, bass: 0, mids: 0, highs: 0 });
  const phase = useRef(time); const easedSpeed = useRef(0); const easedGate = useRef(gate); const previousTime = useRef(time);
  useFrame((_, delta) => {
    if (!group.current || !beam.current || !line.current || !core.current) return;
    const audioEase = 1 - Math.exp(-delta * 6); smooth.current.energy = THREE.MathUtils.lerp(smooth.current.energy, energy, audioEase); smooth.current.bass = THREE.MathUtils.lerp(smooth.current.bass, bass, audioEase); smooth.current.mids = THREE.MathUtils.lerp(smooth.current.mids, mids, audioEase); smooth.current.highs = THREE.MathUtils.lerp(smooth.current.highs, highs, audioEase); const se = smooth.current.energy; const sb = smooth.current.bass; const sm = smooth.current.mids; const sh = smooth.current.highs;
    if (Math.abs(time - previousTime.current) > 1.2) phase.current = time; previousTime.current = time;
    easedSpeed.current = THREE.MathUtils.lerp(easedSpeed.current, frame?.current.laserCue?.speed??speed, 1 - Math.exp(-delta * 12)); phase.current += Math.min(delta, .05) * easedSpeed.current;
    if (frame && Math.abs(frame.current.time - songTime) > 1.2) phase.current = showMotionAt(frame.current.cue, frame.current.time, frame.current.bpm) * speed;
    const pattern=frame?.current.laserCue?.pattern??basePattern;
    const spread=frame?.current.laserCue?.spread??baseSpread;
    const motionPhase = frame?.current.scannerPhase ?? phase.current; const side = index % 2 ? 1 : -1; const lane = (index - 5.5) / 5.5; let tx = -.25; let ty = 0; let tz = 0;
    if (beamPath.current) beamPath.current.rotation.y = beamShape === "straight" ? 0 : motionPhase * (beamShape === "helix" ? .72 : .34) + index * .22;
    const layoutEase = 1 - Math.exp(-delta * 2.4); group.current.position.x = THREE.MathUtils.lerp(group.current.position.x, origin[0], layoutEase); group.current.position.y = THREE.MathUtils.lerp(group.current.position.y, origin[1], layoutEase); group.current.position.z = THREE.MathUtils.lerp(group.current.position.z, origin[2], layoutEase);
    if (pattern === 0) { tz = lane * spread * .7; tx = -.16 - Math.abs(lane) * .18; ty = Math.sin(motionPhase * .28) * .08; }
    else if (pattern === 1) { tz = -lane * spread * .84 + Math.sin(motionPhase * .62 + index * .3) * .07; tx = -.32 + side * .1; ty = lane * .2; }
    else if (pattern === 2) { tz = side * (.38 + Math.sin(motionPhase * .34) * .23); tx = -.2 + Math.cos(motionPhase * .44 + index) * .12; ty = lane * .36; }
    else if (pattern === 3) { tz = side * (.16 + Math.sin(motionPhase * (1.1 + sh) + index * .72) * (.15 + spread * .3)); tx = -.28 + Math.cos(motionPhase * (.66 + sm) + index * .43) * (.1 + spread * .17); ty = lane * .18 + Math.sin(motionPhase * .4 + index) * spread * .14; }
    else if (pattern === 4) { const bank = index % 4; tz = -lane * (.48 + spread * .32) + (bank < 2 ? -1 : 1) * Math.sin(motionPhase * .25 + Math.floor(index / 2)) * .1; tx = -.12 - Math.abs(lane) * .12; ty = (bank % 2 ? 1 : -1) * (.08 + Math.abs(lane) * .16); }
    else if (pattern === 5) { tz = Math.sin(motionPhase * .32) * .5 + lane * .12; tx = -.34 + Math.cos(motionPhase * .21 + index * .08) * .06; ty = side * .12; }
    else if (pattern === 6) { tz = Math.sin(motionPhase * .36 + index * .52) * .46; tx = -.26 + Math.cos(motionPhase * .36 + index * .52) * .17; ty = lane * .28 + Math.sin(motionPhase * .2) * .08; }
    else if (pattern === 7) { const chase = Math.sin(motionPhase * .58 + Math.floor(index / 2) * .92); tz = -lane * (.36 + spread * .42) + side * chase * .17; tx = -.27 + Math.cos(motionPhase * .34 + index * .9) * .09; ty = side * (.12 + chase * .16); }
    else if (pattern === 8) { tz = (index < 6 ? -1 : 1) * (Math.abs(lane) * .32 + .08); tx = -.18 - (1 - Math.abs(lane)) * .28; ty = side * .18; }
    else if (pattern === 9) { const spoke = index / 12 * Math.PI * 2; tz = Math.sin(spoke) * .62; tx = -.24 + Math.cos(spoke * 2 + motionPhase * .12) * .22; ty = Math.cos(spoke) * .48; }
    else if (pattern === 10) { const crown = .68 - Math.abs(lane) * .2; tz = -lane * crown + Math.sin(motionPhase * .22 + index * .48) * .07; tx = -.08 - (1 - Math.abs(lane)) * .42 + Math.sin(motionPhase * .2 + index) * .04; ty = side * (Math.abs(lane) * .22 + .06); }
    else if (pattern === 11) { const orbit = motionPhase * .18 + index / 12 * Math.PI * 2; tz = Math.sin(orbit) * .58; tx = -.25 + Math.cos(orbit) * .18; ty = Math.cos(orbit) * .58; }
    else if (pattern === 12) { const weave = Math.sin(motionPhase * .34 + index * .86); tz = -lane * .34 + weave * (.2 + spread * .18); tx = -.24 + Math.cos(motionPhase * .27 + index * .41) * .14; ty = Math.sin(motionPhase * .19 + index * 1.3) * .34; }
    else if (pattern === 13) { const iris = motionPhase * .2 + index / 12 * Math.PI * 2; tz = Math.sin(iris) * (.28 + spread * .38); tx = -.22 + Math.cos(iris * 2) * .2; ty = Math.cos(iris) * (.24 + spread * .28); }
    else if (pattern === 14) { const step = Math.sin(motionPhase * .52 + Math.floor(index / 2) * 1.15); tz = -lane * .52 + side * step * .2; tx = -.18 - Math.abs(step) * .2; ty = side * step * .28; }
    else if (pattern === 15) { const braid = motionPhase * .29 + index * .78; tz = Math.sin(braid) * .55 - lane * .2; tx = -.26 + Math.cos(braid * 1.37) * .2; ty = Math.sin(braid * .63 + side) * .42; }
    else if (pattern === 16) { const sway = Math.sin(songTime * (.62 + sb * .5)) * (.58 + spread * .28); tz = sway; tx = -.2 - sb * .13 + Math.cos(songTime * .24) * .035; ty = Math.sin(songTime * .31) * .045; }
    else if (pattern === 17) { const arch = Math.sin(index / 11 * Math.PI); tz = lane * .76; tx = -.08 - arch * .52; ty = side * arch * .24; }
    else if (pattern === 18) { const hit = Math.sin(motionPhase * .62 - Math.abs(lane) * 2.2); tz = lane * (.28 + spread * .58); tx = -.2 - hit * .24; ty = side * hit * .4; }
    else if (pattern === 19) { const vortex = motionPhase * .32 + Math.abs(lane) * 3.4; tz = Math.sin(vortex) * (.25 + Math.abs(lane) * .42); tx = -.26 + Math.cos(vortex) * .22; ty = side * Math.cos(vortex * .7) * .38; }
    else if (pattern === 20) { const snake = Math.sin(motionPhase * .48 + index * .72); tz = lane * .28 + snake * .48; tx = -.2 + Math.cos(motionPhase * .31 + index * .5) * .24; ty = Math.sin(motionPhase * .22 + index) * .5; }
    else { const collapse = Math.max(0, Math.sin(motionPhase * .26)); tz = lane * (.72 - collapse * .58); tx = -.08 - collapse * .54; ty = side * (1 - collapse) * .42; }
    tx = -.25 + (tx + .25) * motion; ty *= motion; tz *= motion;
    const identity = index * 1.618; const detail = pattern === 16 ? 0 : (.018 + sm * .028 + sh * .018) * motion;
    tx += Math.sin(motionPhase * (.17 + index % 3 * .027) + identity) * detail;
    ty += Math.cos(motionPhase * (.13 + index % 4 * .021) + identity * .7) * detail * 1.55;
    tz += Math.sin(motionPhase * (.1 + index % 5 * .019) + identity * 1.3) * detail * 1.8;
    const subFocus = THREE.MathUtils.clamp((sb - sm * .48 - sh * .18) * 2.35, 0, 1); const sharedSway = Math.sin(songTime * (.38 + sb * .42)) * subFocus * (.22 + spread * .34) * motion;
    tz += sharedSway; if (pattern !== 16) ty += Math.cos(motionPhase * .17) * subFocus * .055; tx -= Math.abs(sharedSway) * subFocus * .06;
    tx-=(frame?.current.laserCue?.tilt??0)*Math.PI/180;ty+=(frame?.current.laserCue?.pan??0)*Math.PI/180;
    const easing = 1 - Math.exp(-delta * (12 + easedSpeed.current * 8)); group.current.rotation.x = THREE.MathUtils.lerp(group.current.rotation.x, tx, easing); group.current.rotation.y = THREE.MathUtils.lerp(group.current.rotation.y, ty, easing); group.current.rotation.z = THREE.MathUtils.lerp(group.current.rotation.z, tz, easing);
    easedGate.current = THREE.MathUtils.lerp(easedGate.current, impact > .58 ? 1 : gate, 1 - Math.exp(-delta * (gate ? 65 : 45))); const live = (frame?.current.laserManual || (frame?.current.dropBeat ?? 1)<.125 ? 1 : easedGate.current) * (frame?.current.laserLevel ?? 1);
    const material = beam.current.material as THREE.MeshBasicMaterial; material.opacity = Math.min(.19, (.018 + se * .07 + (index % 3 === 0 ? sb * .028 : sh * .024) + impact * .055) * intensity) * live;
    for(const mesh of [beam.current,line.current,core.current])(mesh.material as THREE.MeshBasicMaterial).color.set(frame?.current.laserCue?.color??color);
    beam.current.scale.x = beam.current.scale.z = (.34 + se * .14 + impact * .05) * beamWidth;
    line.current.scale.x = line.current.scale.z = beamWidth; core.current.scale.x = core.current.scale.z = .8 + beamWidth * .2;
    (line.current.material as THREE.MeshBasicMaterial).opacity = Math.min(1, (.72 + se * .38 + sh * .18 + impact * .28) * intensity) * live;
    (core.current.material as THREE.MeshBasicMaterial).opacity = Math.min(1, (.9 + se * .3 + impact * .2) * intensity) * live;
  });
  return <group ref={group} position={origin}>
    <mesh position={[0, upward ? -.12 : .12, 0]}><cylinderGeometry args={[.19, .21, .12, 16]} /><meshStandardMaterial color="#080b0c" metalness={.88} roughness={.24} /></mesh>
    <mesh position={[-.16, 0, 0]}><boxGeometry args={[.035, .28, .08]} /><meshStandardMaterial color="#252b2c" metalness={.9} roughness={.2} /></mesh><mesh position={[.16, 0, 0]}><boxGeometry args={[.035, .28, .08]} /><meshStandardMaterial color="#252b2c" metalness={.9} roughness={.2} /></mesh>
    <mesh geometry={LASER_BODY} rotation={[upward ? 0 : Math.PI, 0, 0]}><meshStandardMaterial color="#111719" metalness={.9} roughness={.18} /></mesh>
    <group rotation={upward ? [0, 0, Math.PI] : [0, 0, 0]}>
      <mesh geometry={LASER_LENS} position={[0, -.17, 0]} rotation={[Math.PI / 2, 0, 0]}><meshBasicMaterial color={color} toneMapped={false} /></mesh>
      <mesh geometry={LASER_VOLUME} ref={beam} position={[0, -4.08, 0]}><meshBasicMaterial color={color} transparent opacity={.08} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} /></mesh>
      <group ref={beamPath}>
        <mesh geometry={lineGeometry} ref={line} position={beamShape === "straight" ? [0, -4.48, 0] : undefined} renderOrder={4}><meshBasicMaterial color={color} transparent opacity={.96} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} /></mesh>
        <mesh geometry={coreGeometry} ref={core} position={beamShape === "straight" ? [0, -4.48, 0] : undefined} renderOrder={5}><meshBasicMaterial color="#ffffff" transparent opacity={1} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} /></mesh>
      </group>
    </group>
  </group>;
}

function SpeakerStack({ x }: { x: number }) {
  return <group position={[x, 2.25, -4.5]} rotation={[0, x < 0 ? -.13 : .13, x < 0 ? -.035 : .035]}>
    {Array.from({ length: 5 }, (_, i) => <mesh key={i} position={[0, -i * .48, i * .045]}><boxGeometry args={[.62, .42, .52]} /><meshStandardMaterial color="#080b0c" metalness={.18} roughness={.82} /><mesh position={[0, 0, .27]}><circleGeometry args={[.14, 18]} /><meshStandardMaterial color="#151b1c" roughness={.9} /></mesh></mesh>)}
  </group>;
}

function DimensionalFloor({ pattern, color, energy, bass, power, depth }: { pattern: FloorPattern; color: string; energy: number; bass: number; power: number; depth: number }) {
  const lines = Array.from({ length: 17 }, (_, index) => index - 8); const rings = Array.from({ length: 7 }, (_, index) => .8 + index * .82);
  return <group position={[0, -.025, -.6]}>
    <mesh position={[0, -.16 - depth * .14, 0]}><boxGeometry args={[15.8, .3 + depth * .32, 13.6]} /><meshStandardMaterial color="#05090a" roughness={.42} metalness={.58} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[15.7, 13.5, 24, 24]} /><meshPhysicalMaterial color="#071011" roughness={.28} metalness={.68} clearcoat={.7} clearcoatRoughness={.2} /></mesh>
    {pattern === "grid" && <>{lines.map((line) => <mesh key={`gx-${line}`} position={[line * .88, .012 + Math.abs(line % 2) * depth * .025, 0]}><boxGeometry args={[.018 + energy * .025, .018, 13.2]} /><meshBasicMaterial color={color} transparent opacity={(.08 + energy * .28) * power} toneMapped={false} /></mesh>)}{lines.map((line) => <mesh key={`gz-${line}`} position={[0, .014 + Math.abs(line % 3) * depth * .02, line * .72]}><boxGeometry args={[15.4, .018, .018 + bass * .035]} /><meshBasicMaterial color={color} transparent opacity={(.06 + bass * .3) * power} toneMapped={false} /></mesh>)}</>}
    {pattern === "rings" && rings.map((radius, index) => <mesh key={radius} rotation={[-Math.PI / 2, 0, 0]} position={[0, .02 + index * depth * .014, 0]}><ringGeometry args={[radius, radius + .025 + bass * .04, 96]} /><meshBasicMaterial color={index % 2 ? "#ffffff" : color} transparent opacity={(.08 + energy * .32) * power} toneMapped={false} /></mesh>)}
    {pattern === "chevrons" && Array.from({ length: 11 }, (_, index) => <group key={index} position={[0, .02 + index * depth * .012, -5.8 + index * 1.08]}><mesh position={[-2.7, 0, 0]} rotation={[0, .48, 0]}><boxGeometry args={[6.2, .022, .035 + bass * .05]} /><meshBasicMaterial color={color} transparent opacity={(.09 + energy * .34) * power} toneMapped={false} /></mesh><mesh position={[2.7, 0, 0]} rotation={[0, -.48, 0]}><boxGeometry args={[6.2, .022, .035 + bass * .05]} /><meshBasicMaterial color={color} transparent opacity={(.09 + energy * .34) * power} toneMapped={false} /></mesh></group>)}
    {pattern === "circuit" && lines.map((line, index) => <group key={line} position={[line * .84, .025 + index % 4 * depth * .018, 0]}><mesh><boxGeometry args={[.025, .024, 10.8 - index % 5 * .6]} /><meshBasicMaterial color={color} transparent opacity={(.1 + energy * .3) * power} toneMapped={false} /></mesh>{[-1, 1].map((side) => <mesh key={side} position={[side * .24, 0, (index % 5 - 2) * 1.15]}><boxGeometry args={[.48, .022, .025]} /><meshBasicMaterial color="#ffffff" transparent opacity={(.08 + bass * .36) * power} toneMapped={false} /></mesh>)}</group>)}
    {Array.from({ length: 5 }, (_, index) => <mesh key={index} position={[0, .05 + index * depth * .055, -4.2 + index * 1.7]}><boxGeometry args={[3.4 + index * .72, .08 + depth * .08, .85]} /><meshStandardMaterial color="#0a1112" roughness={.35} metalness={.64} emissive={color} emissiveIntensity={power * energy * .08} /></mesh>)}
  </group>;
}

function StageArchitecture({ preset }: { preset: StagePreset }) {
  return <group>
    <ModernVenueDressing kind={preset}/>
    <mesh position={[0, -.2, -1.2]}><boxGeometry args={[16, .28, 14]} /><meshStandardMaterial color="#050708" roughness={.84} metalness={.18} /></mesh>
    <mesh position={[0, .28, -4.25]}><boxGeometry args={[13.2, .64, 3.45]} /><meshStandardMaterial color="#090c0d" roughness={.58} metalness={.42} /></mesh>
    {[-1, 1].map((side) => <group key={`depth-wing-${side}`} position={[side * 5.25, 2.1, -4.35]} rotation={[0, side * -.18, 0]}><mesh><boxGeometry args={[1.25, 4.1, 1.45]} /><meshStandardMaterial color="#0a0f10" roughness={.46} metalness={.58} /></mesh><mesh position={[side * -.66, .2, .48]} rotation={[0, side * .34, 0]}><boxGeometry args={[.16, 3.35, 2.25]} /><meshStandardMaterial color="#222c2e" roughness={.24} metalness={.86} /></mesh></group>)}
    {[0, 1, 2].map((level) => <mesh key={`center-riser-${level}`} position={[0, .58 + level * .34, -3.65 - level * .5]}><boxGeometry args={[4.4 - level * .68, .24, 1.15]} /><meshStandardMaterial color={level === 2 ? "#141d1f" : "#0b1112"} roughness={.38} metalness={.62} /></mesh>)}
    {[2.1, 2.72, 3.34].map((radius, index) => <mesh key={`center-depth-ring-${radius}`} position={[0, 2.85, -5.1 - index * .2]} rotation={[0, 0, index % 2 ? .14 : -.14]}><torusGeometry args={[radius, .038 + index * .012, 10, 72]} /><meshStandardMaterial color="#3d4a4c" metalness={.94} roughness={.14} /></mesh>)}
    <mesh position={[0, .24, -1.3]}><boxGeometry args={[3.25, .46, 5.2]} /><meshStandardMaterial color="#0b0f10" roughness={.5} metalness={.48} /></mesh>
    <mesh position={[0, .5, -3.45]}><boxGeometry args={[2.45, .82, 1.35]} /><meshStandardMaterial color="#111617" roughness={.34} metalness={.62} /></mesh>
    <mesh position={[0, 5.12, -3.65]}><boxGeometry args={[13.8, .3, 4.2]} /><meshStandardMaterial color="#090c0d" roughness={.62} metalness={.48} /></mesh>
    <mesh position={[-6.72, 2.58, -4.3]}><boxGeometry args={[.48, 5.05, 2.65]} /><meshStandardMaterial color="#07090a" roughness={.7} metalness={.36} /></mesh><mesh position={[6.72, 2.58, -4.3]}><boxGeometry args={[.48, 5.05, 2.65]} /><meshStandardMaterial color="#07090a" roughness={.7} metalness={.36} /></mesh>
    <mesh position={[0, 2.55, -5.68]}><boxGeometry args={[13.25, 4.75, .22]} /><meshStandardMaterial color="#020304" roughness={.86} /></mesh>
    {[-1.1, -.55, 0, .55, 1.1].map((z, index) => <mesh key={z} position={[0, .06 + index * .045, 1.15 + z * .42]}><boxGeometry args={[3.25 - index * .16, .12, .48]} /><meshStandardMaterial color="#121718" roughness={.48} metalness={.5} /></mesh>)}
    {preset === "prism" && <>{[-1, 1].map((side) => <group key={side} position={[side * 4.9, 2.25, -3.9]} rotation={[0, 0, side * -.22]}>{Array.from({ length: 3 }, (_, index) => <mesh key={index} position={[side * index * .34, index * .7, 0]} rotation={[0, 0, side * -.48]}><boxGeometry args={[.16, 4.8 - index * .55, .3]} /><meshStandardMaterial color="#263234" metalness={.9} roughness={.16} /></mesh>)}</group>)}</>}
    {preset === "bunker" && <>{[-5.5, -3.7, 3.7, 5.5].map((x) => <mesh key={x} position={[x, 1.45, -4.65]} rotation={[0, 0, x < 0 ? -.1 : .1]}><boxGeometry args={[1.15, 2.9, 1.45]} /><meshStandardMaterial color="#11191a" metalness={.52} roughness={.58} /></mesh>)}</>}
    {preset === "halo" && <>{[2.2, 3.35, 4.5].map((radius) => <mesh key={radius} position={[0, 2.8, -4.82]}><torusGeometry args={[radius, .065, 12, 96]} /><meshStandardMaterial color="#344244" metalness={.94} roughness={.12} /></mesh>)}</>}
    <mesh position={[0, .15, 2.65]}><boxGeometry args={[14.2, .08, .08]} /><meshStandardMaterial color="#656d6f" metalness={.95} roughness={.18} /></mesh>
    {Array.from({ length: 12 }, (_, index) => <mesh key={index} position={[(index - 5.5) * 1.15, .5, 2.65]}><cylinderGeometry args={[.025, .025, .7, 8]} /><meshStandardMaterial color="#4b5355" metalness={.94} roughness={.2} /></mesh>)}
  </group>;
}

function Audience() {
  return <group>{Array.from({ length: 42 }, (_, index) => { const row = Math.floor(index / 14); const column = index % 14; const x = (column - 6.5) * .86 + (row % 2) * .28; const z = 3.4 + row * 1.02 + Math.sin(index * 2.17) * .18; const height = .7 + (index % 5) * .055; return <group key={index} position={[x, height * .44, z]}><mesh position={[0, height * .42, 0]}><sphereGeometry args={[.13 + index % 3 * .012, 10, 8]} /><meshStandardMaterial color="#030405" roughness={.96} /></mesh><mesh><cylinderGeometry args={[.16, .22, height, 8]} /><meshStandardMaterial color={index % 7 === 0 ? "#0d1213" : "#050708"} roughness={.92} /></mesh></group>; })}</group>;
}

function BeatDeck({ beat, downbeat, color }: { beat: number; downbeat: number; color: string }) {
  return <group position={[0, .035, -1.15]} rotation={[-Math.PI / 2, 0, 0]}>
    {[1.7, 3.1, 4.7].map((radius, index) => <mesh key={radius} scale={[1 + beat * (.08 + index * .035), 1 + beat * (.08 + index * .035), 1]}><ringGeometry args={[radius - .018, radius + .018, 64]} /><meshBasicMaterial color={index === 1 ? "#ffffff" : color} transparent opacity={(beat * .34 + downbeat * .28) * (1 - index * .18)} toneMapped={false} blending={THREE.AdditiveBlending} depthWrite={false} /></mesh>)}
    <pointLight position={[0, 0, 1.2]} color={color} intensity={downbeat * .9} distance={8} decay={2.4} />
  </group>;
}

type StageProps = {scanMode?:ScanMode;originalLayout?:boolean;previewIndex?:number;showLoop?:boolean;trippyMotif?:number;brandEvery?:number;fossilLift?:number;fossilDimmer?:number;fanGain?:number;songKey?:string;songTitle?:string;songArtist?:string;adaptiveWildness?:number;adaptivePalette?:MenageriePalette;lightOptic?:LightOptic;beamZoom?:number;beamFocus?:number;opticSpeed?:number;smokeMode?:SmokeMode;smokePower?:number;smokeHeight?:number;smokeManualAt?:number|null;dropVfxBank?:DropVfxBank;directedVisuals?:boolean;laserTimeline?:LaserTimeline;laserPreview?:LaserShowCue|null; showStyle?:ShowStyle;lightDepth?:number;lightContrast?:number; scannerProfile?:ScannerProfile; dropSway?:number; realisticLasers?:boolean; dropPreviewStartedAt?: number | null; mapping?: number; mappingMode?: number; mappingScale?: number; mappingSpeed?: number; eyesOnly?: boolean; linkScreens?: boolean; visualBars?: number; dropBars?: number; holdPlan?: number[]; dropPunch?: number; exposure?: number; fogDensity?: number; floorSpill?: number; bloom?: number; visualSpeed?: number; visualFreeze?: boolean; visualSaturation?: number; visualMirror?: boolean; studioLook?: number; visualDropAuto?:boolean;visualFadeBeats?:number; ambient?: number; laserRelease?: LaserRelease; bands: Bands; progress: number; duration: number; timelineTime?: number; playing: boolean; bpm: number; beatOffset: number; spread: number; intensity: number; lighting: number; haze: number; ledPower: number; motion: number; density: number; rhythmStyle: RhythmStyle; patternOverride: number | null; blackout: boolean; layout: RigLayout; screenLayout: ScreenLayout; screenContent: Exclude<ScreenContent, "auto">; selectedVj: string | null; layer: ShowLayer; laserColors: string[]; lightColors: string[]; beamWidth: number; beamShape: BeamShape; stagePreset: StagePreset; floorPattern: FloorPattern; floorPower: number; floorDepth: number; lightMovement: number; lightSpeed: number; zonePatterns: Record<LaserZone, number | null>; arenaCues: ArenaCue[]; arenaDropTimes: number[]; arenaAttackTimes: number[]; ceilingColor: string; ceilingPattern: CeilingPattern; playbackSample: PlaybackSample | null; timingTrim: number; deskFlash: boolean; laserSpeed: number; songProgram: SongCue[]; videoFit: VideoFit; inlineSample?: React.RefObject<PlaybackSample | null>; getPlayback?: ()=>PlaybackSample };

function useStageClock(props: StageProps) {
  const { showLoop=false,trippyMotif=-1,brandEvery=1,fossilLift=0,fossilDimmer=.45,fanGain=1.5,songKey="",songTitle="",songArtist="",dropVfxBank="mix", laserTimeline,laserPreview,bands, progress, duration, timelineTime, playing, bpm, beatOffset, spread, intensity, lighting, haze, ledPower, motion, density, rhythmStyle, patternOverride, blackout, layout, screenLayout, screenContent, selectedVj, layer, laserColors, lightColors, beamWidth, beamShape, stagePreset, floorPattern, floorPower, floorDepth, lightMovement, lightSpeed, zonePatterns, arenaCues, arenaDropTimes, arenaAttackTimes, ceilingColor, ceilingPattern, playbackSample, timingTrim, inlineSample, getPlayback, deskFlash, laserSpeed, songProgram, videoFit, ambient = .12, laserRelease = "drops", exposure = 1, fogDensity = .018, floorSpill = .4, visualSpeed = 1, visualFreeze = false, visualSaturation = 1, visualMirror = false, studioLook = -1, visualDropAuto = false, visualFadeBeats = 2, dropBars: fixedBars = 4, dropPunch = .5, linkScreens = true, visualBars = 8, mapping = 0, mappingMode = 0, mappingScale = 1, mappingSpeed = .5, eyesOnly = false, scannerProfile = "build", dropSway = .8, realisticLasers = true, dropPreviewStartedAt = null, lightOptic="Music auto",beamZoom=1,beamFocus=.65,opticSpeed=.6,smokeMode="drops",smokePower=.65,smokeHeight=6.5,smokeManualAt=null,showStyle = "club", directedVisuals = false, lightDepth = 1, lightContrast = .6 }=props;
  const AUTO_DROP_SOURCES=dropSourcesFor(dropVfxBank);
  const songTime = timelineTime ?? progress * duration;
  const visualDropSchedule=useMemo(()=>dropPreviewStartedAt===null ? arenaDropTimes :
    (showLoop?[4,24,44,64]:[4]).map(beat=>beat*60/Math.max(60,bpm)),[showLoop,dropPreviewStartedAt,arenaDropTimes,bpm]);
  const previewProgram=useMemo(()=>dropPreviewStartedAt===null?undefined:visualDropSchedule.flatMap(time=>[
    {time:Math.max(0,time-240/Math.max(60,bpm)),section:"Build"},{time,section:"Drop"}
  ]),[dropPreviewStartedAt,visualDropSchedule,bpm]);
  const venue=Math.max(0,STAGE_CHOICES.indexOf(stagePreset));
  const offset=dropPreviewStartedAt===null ? 0 : props.previewIndex??0;
  const useRecording=directedVisuals && dropPreviewStartedAt===null && dropVfxBank==="trippy"
    && (trippyMotif<0 || trippyMotif===ROCKS_AUTO) && !isHotShot({songKey,songTitle,songArtist,duration});
  const recording=useMemo(()=>useRecording?scoreRecording(bands,duration,bpm,arenaDropTimes):null,
    [useRecording,bands,duration,bpm,arenaDropTimes]);
  const showKey=recording?.key??songKey;
  const rocksSeed=useMemo(()=>rocksOffset(showKey),[showKey]);
  const choreography=useMemo(()=>{
    const base=venueScore(showKey,venue,visualDropSchedule.length,offset);
    return recording?arrangeRecording(recording,base):base;
  },[recording,showKey,venue,visualDropSchedule.length,offset]);
  const arenaFrame: ArenaFrame = useRef({ time: 0, beat: 0, hit: 0, attack: 0, dropBeat: null, cue: undefined, attackIndex: -1, bpm, laserLevel: 0, laserManual: false });
  const lastEvent=useRef("");
  let event="";
  let openingPulse=0;
  let liveChapter: number | null = null;
  let liveKey=showKey;
  const liveIdentity=useRef("");
  const reel=useRef({key:"",offset:0,last:-1});
  const liveCue = useRef<(typeof choreography)[number] | null>(null);
  function sample() {
    event="";
    openingPulse=0;
    liveChapter=null;
    liveKey=showKey;
    const demo=dropPreviewAt(dropPreviewStartedAt,Date.now(),bpm,showLoop);
    if(demo){
      const dropBars=fixedBars || (showLoop?8:4);
      const schedule=demo.schedule??visualDropSchedule;
      if(showLoop)liveChapter=demo.chapter;
      const demoEnvelope=performanceEnvelopeAt(demo.time,bpm,0,schedule,undefined,.6,demo.hit,lightContrast,true,dropBars);
      const release=laserReleaseAt(laserRelease,demo.time,bpm,schedule,demoEnvelope.section,dropBars);
      const age=demoEnvelope.dropBeat;
      const level=blackout ? 0 : laserRelease==="open" ? 1 : release*demoEnvelope.laserGain*(1+(age===null?0:Math.exp(-Math.max(0,age-.020*bpm/60)*2)*dropPunch));
      openingPulse=demoEnvelope.impact*.8;
      const scanner=scannerMotionAt(demo.time,bpm,schedule,laserSpeed,scannerProfile,dropSway);
      if(showLoop && demo.chapter>1 && scannerProfile!=="fixed"){
        // Carry the integral of the preceding chapters as the two-cue window rolls.
        scanner.phase+=(demo.chapter-1)*laserSpeed*(scannerProfile==="surge"?2.5:1.6)*(4+12*(1-Math.exp(-64/12)));
      }
      const score=showScoreAt(demo.time,bpm,0,schedule,"Groove",dropBars);
      const media=dropMediaAt(demo.time,schedule,bpm,AUTO_DROP_SOURCES.length,dropBars);
      Object.assign(arenaFrame.current,{lightOptic,beamZoom,beamFocus,opticSpeed,haze,cut:demoEnvelope.cut&&laserRelease!=="open",lightGain:demoEnvelope.lightGain,fanGain,screenGain:demoEnvelope.screenGain,transportRate:1,bass:demo.hit,energy:.6,mids:.5,highs:.4,mediaIndex:media.index,mediaDropCount:media.dropCount,mediaTime:media.time,mediaActive:media.active,score:directedVisuals?score:undefined,autoLaserColors:laserColors.length?undefined:score.palette,autoLightColors:lightColors.length?undefined:score.palette,showStyle,lightDepth,lightContrast,scannerPhase:scanner.phase,scannerSway:scanner.sway,realisticLasers,time:demo.time,beat:demo.beat,dropBeat:age,bpm,laserCue:null,cue:undefined,attackIndex:Math.floor(demo.beat),attack:demo.hit,hit:demo.hit,laserLevel:level,laserManual:laserRelease==="open",build:age===null?demo.build:0});
      return;
    }
    const sample = getPlayback?.() ?? inlineSample?.current ?? playbackSample;
    const time = playbackTimeAt(sample,songTime,performance.timeOrigin+performance.now(),playing,duration,timingTrim);
    const signal = sample?.systemAudio;
    const rate = signal?.bpm ?? bpm;
    // A detached window may have crossed the next cue before its capture
    // packet arrives. Never borrow the previous release's shortened hold.
    const crossed=signal?.matched && signal.nextDropAt!=null && time>=signal.nextDropAt;
    const dropBars=fixedBars || (signal ? (crossed?32:signal.holdBars??32) : holdAt(time,arenaDropTimes,props.holdPlan??[]));
    const live = signal && sample ? liveStageAt(signal,sample.time,time,playing,dropBars) : null;
    const beat = live?.beat ?? Math.max(0,time-beatOffset)*rate/60;
    liveChapter = live?.chapter ?? null;
    if(signal?.showKey && useRecording)liveKey=signal.showKey;
    const impactTime = live?.at;
    const liveAge = live?.age ?? null;
    const drop = signal ? undefined : activeDropAt(time,rate,arenaDropTimes,dropBars);
    const dropBeat = live ? live.dropBeat : drop === undefined ? null : (time-drop)*rate/60;
    const origin = signal ? time-beat*60/rate : beatOffset;
    const drops = live?.drops ?? arenaDropTimes;
    let low = 0;
    let high = arenaAttackTimes.length;
    while (low < high) {
      const middle = Math.floor((low + high) / 2);
      if (arenaAttackTimes[middle] <= time) low = middle + 1;
      else high = middle;
    }
    const sinceAttack = time - (arenaAttackTimes[low - 1] ?? -Infinity);
    const onset = playing ? signal?.hit ?? Math.exp(-sinceAttack * 13) : 0;
    const manual = arenaCues.some((cue) => beat >= cue.beat && beat - cue.beat < .15) ? .9 : 0;
    const pulse = (signal ? signal.automatic && !signal.locked : time < beatOffset) ? 0 : Math.exp(-(beat % 1) * 12) * .65;
    const attackAge=dropBeat===null?Infinity:Math.max(0,dropBeat-.020*rate/60);
    const attack = Math.exp(-attackAge * 4);
    const currentCue = songCueAt(songProgram, time);
    const manualLook=laserPreview?{...laserPreview,power:laserPreview.on?laserPreview.power:0}:(patternOverride!==null||Object.values(zonePatterns).some(value=>value!==null))?null:laserCueAt(laserTimeline,time);
    const releaseLevel = blackout ? 0 : deskFlash ? 1 : signal && laserRelease !== "off"
      ? !playing ? 0 : laserRelease === "open" ? 1 : dropBeat !== null ? .68 + .32 * signal.bass : laserRelease === "arrangement" ? Math.max(signal.bass * .55,live?.build??0) : 0
      : laserReleaseAt(laserRelease, time, bpm, arenaDropTimes, currentCue?.section, dropBars);
    const laserLevel = (manualLook?(blackout||laserRelease==="off"?0:manualLook.power):releaseLevel) * (1 + Math.exp(-attackAge * 2) * dropPunch);
    const speed=manualLook?.speed??laserSpeed;
    const scanner=scannerMotionAt(time,rate,drops,speed,scannerProfile,dropSway);
    scanner.phase -= origin*rate/60*speed*(scannerProfile==="fixed"?1:.45);
    if(signal && scannerProfile!=="fixed") {
      // Native windows integrate the approach. Continue the release between IPC ticks.
      scanner.phase=speed*(.45*beat+(scannerProfile==="surge"?2.5:1.6)*
        (signal.scanLift+signal.surge+(liveAge===null?0:12*(1-Math.exp(-liveAge/12)))));
    }
    const score=showScoreAt(time,rate,origin,drops,currentCue?.section,dropBars);
    const liveFeatures=signal ?? featuresAt(bands,duration>0?time/duration:0,duration);
    const showEnvelope=performanceEnvelopeAt(time,rate,origin,drops,currentCue,liveFeatures.energy,liveFeatures.bass,lightContrast,playing,dropBars);
    if (live) {
      showEnvelope.build=live.build;
      if (!signal?.matched && live.build>0) {
        showEnvelope.lightGain=Math.max(showEnvelope.lightGain,.35+.55*live.build);
        showEnvelope.screenGain=Math.max(showEnvelope.screenGain,.64+.24*live.build);
      }
      if (playing && signal) {
        const phase=showEnvelope.cut?"cut":dropBeat!==null?"drop":live.build>.75?"rise":live.build>.12?"build":"";
        if (phase) event=phase+" "+live.chapter+" "+Number(signal.matched)+" "+
          (signal.trackTime==null?-1:Math.round(1000*(signal.trackTime+time-sample!.time)))+" "+Math.round(rate);
      }
    }
    const following=!deskFlash;
    const followLasers=following && !manualLook && laserRelease!=="open";
    if(following && !blackout)openingPulse=showEnvelope.impact*.8;

    const media=live && live.chapter > 0 && AUTO_DROP_SOURCES.length > 0
      ? { index: (live.chapter - 1) % AUTO_DROP_SOURCES.length, dropCount: live.chapter, time: time - (impactTime ?? time), active: dropBeat !== null }
      : dropMediaAt(time,arenaDropTimes,bpm,AUTO_DROP_SOURCES.length,dropBars);
    Object.assign(arenaFrame.current, {lightOptic,beamZoom,beamFocus,opticSpeed,haze,lightGain:following?showEnvelope.lightGain:1,fanGain,screenGain:following?showEnvelope.screenGain:1,transportRate:sample?.rate??1,bass:liveFeatures.bass,energy:liveFeatures.energy,mids:liveFeatures.mids,highs:liveFeatures.highs,mediaIndex:media.index,mediaDropCount:media.dropCount,mediaTime:media.time,mediaActive:media.active, score:directedVisuals?score:undefined,autoLaserColors:laserColors.length?undefined:score.palette,autoLightColors:lightColors.length?undefined:score.palette,showStyle,lightDepth,lightContrast,scannerPhase:scanner.phase,scannerSway:scanner.sway,realisticLasers, cut:(!signal||signal.matched)&&followLasers&&showEnvelope.cut,build:showEnvelope.build, laserLevel:followLasers&&!signal?laserLevel*showEnvelope.laserGain:laserLevel,laserCue:manualLook, laserManual: !!manualLook || laserRelease === "open" || deskFlash, time, beat, dropBeat, bpm:rate, cue: songCueAt(songProgram, time), attackIndex: low - 1, attack: onset, hit: deskFlash ? 1 : playing ? Math.max(onset, pulse, attack, manual) : 0 });
  }
  const songIdentity=useMemo(()=>({songKey,songTitle,songArtist,duration,beatOffset,program:songProgram}),[songKey,songTitle,songArtist,duration,beatOffset,songProgram]);
  function direct() {
    const f=arenaFrame.current;
    f.ketamindLook=undefined;
    f.stageLook=undefined;
    f.direction=undefined;
    const music=recording && liveChapter===null ? recordingAt(recording,f.time,f.mediaDropCount??0) : null;
    if(music && !f.cue?.authored && f.dropBeat===null)f.build=Math.max(f.build??0,music.build);
    f.concert = playing && directedVisuals && !blackout && f.time >= (dropPreviewStartedAt===null?beatOffset:0)
      ? concertMotion(f.beat,f.dropBeat,f.build??0,f.hit,f.bass??0,f.bpm) : undefined;
    if (f.concert) {
      if(music && !deskFlash){
        const tension=f.build??0,opening=f.concert.opening;
        // Draw in the room, then release every fixture on the same sample.
        const drive=music.level*.75+music.air*.25;
        const travel=.52+.48*drive+.17*tension;
        f.concert.sweep=f.concert.sweep*travel+music.sweep*(.12+.18*tension);
        f.concert.aperture*=1-.19*tension+.12*music.weight*opening;
        f.concert.lift+=music.air*.18+music.weight*opening*.23;
        if(f.dropBeat===null){
          f.lightGain=(f.lightGain??1)*(.5+.42*drive+.36*tension);
          f.screenGain=(f.screenGain??1)*(.74+.28*drive+.15*tension);
        }
      }
      const {aperture,accent,opening} = f.concert;
      f.beamZoom=beamZoom*aperture;
      f.lightGain=(f.lightGain??1)*(.94+accent*.16+opening*.28);
      f.screenGain=(f.screenGain??1)*(.96+accent*.08+opening*.22);
    }
    if (!directedVisuals || dropVfxBank==="mix") return;
    const pose=ketamindAt(f,visualDropSchedule,dropPreviewStartedAt===null?songIdentity:{program:previewProgram},trippyMotif,visualSpeed,playing);
    if (liveChapter!==null && (liveCue.current?.ordinal!==liveChapter || liveCue.current.venue!==venue || liveIdentity.current!==liveKey)) {
      liveIdentity.current=liveKey;
      liveCue.current=venueScore(liveKey,venue,0,liveChapter)[0];
    }
    const cue=liveChapter!==null && liveCue.current ? liveCue.current : choreography[pose.dropOrdinal]??choreography[0];
    const sequence=reel.current;
    if(trippyMotif!==INFINITE_AUTO){
      sequence.key="";sequence.offset=0;sequence.last=-1;
    }else if(sequence.key!==liveKey){
      if(sequence.last>=0){
        const local=Math.floor(Math.max(0,f.beat)/MIRAGE_BEATS)%INFINITE_COUNT;
        sequence.offset=(sequence.last+1+INFINITE_COUNT-local)%INFINITE_COUNT;
      }
      sequence.key=liveKey;
    }
    const slot=trippyMotif===INFINITE_AUTO?infiniteAt(f.beat,sequence.offset):null;
    if(slot)sequence.last=slot.chapter;
    const opacity=slot?mirageOpacity(f.beat,f.dropBeat,slot.chapter):1;
    const mirage=slot?.mirage??(isMirage(trippyMotif)?mirageIndex(trippyMotif,f.beat):-1);
    if(mirage>=0){
      const show=rocksAt(ROCKS_AUTO+1+mirage%ROCKS_LOOKS.length,cue,f.beat,f.dropBeat,true,f.build??0,f.hit,f.bass??0);
      const colors=MIRAGE[mirage].colors;
      const turn=(cue.ordinal+mirage)%8;
      const laser=(show.direction.laser+turn)%8;
      const previousLogo=infiniteAt(0,(mirage*4+INFINITE_COUNT-1)%INFINITE_COUNT).logo;
      const print=opacity<1?logoPrint(logoId(previousLogo)):show.direction.print;
      f.direction={...show.direction,laser,print,light:(show.direction.light+turn)%8,mirage,reel:slot?.chapter,opacity};
      f.direction.cue.colors=colors;
      if(!laserColors.length)f.autoLaserColors=colors;
      if(!lightColors.length)f.autoLightColors=colors;
      f.ketamindLook=LASER_MOVES[laser];
      if(playing&&!deskFlash){
        f.fanGain=fanGain*.63;
        f.lightGain=(f.lightGain??1)*show.lights;
        if(!f.laserManual&&!f.laserCue&&f.laserLevel>0)
          f.laserLevel=rocksLevel(f.dropBeat,(f.build??0)>0?"Build":f.cue?.section,f.build??0,f.bass??0,dropPunch);
      }
      return;
    }
    if (isRocks(trippyMotif)) {
      const show=rocksAt(trippyMotif,cue,f.beat,f.dropBeat,liveChapter!==null || visualDropSchedule.length>0,f.build??0,f.hit,f.bass??0,liveKey===showKey?rocksSeed:rocksOffset(liveKey));
      f.direction=show.direction;
      f.stageLook=[0,0,0];
      const alt=trippyMotif>=ROCKS_ALT||trippyMotif===ROCKS_AUTO&&(cue.ordinal+Math.floor(cue.ordinal/6))%2!==0;
      if(alt){
        const colors=ROCKS_ALT_LIGHTS[show.direction.cue.variant];
        if(colors){
          show.direction.cue.colors=colors;
          show.beams=colors;
        }
      }
      if(!laserColors.length) f.autoLaserColors=show.beams;
      if(!lightColors.length) f.autoLightColors=show.direction.cue.colors;
      f.ketamindLook=LASER_MOVES[show.direction.laser];
      if(playing && !deskFlash){
        f.lightGain=Math.min(1.37,(f.lightGain??1)*show.lights);
        f.fanGain=fanGain*.68;
        f.screenGain=(f.screenGain??1)*show.wall;
        if(!f.laserManual && !f.laserCue && f.laserLevel>0){
          f.laserLevel=rocksLevel(f.dropBeat,(f.build??0)>0?"Build":f.cue?.section,f.build??0,f.bass??0,dropPunch);
        }
      }
      return;
    }
    const auto=trippyMotif<0&&!isHotShot(songIdentity);
    const drop=f.dropBeat;
    const bar=drop===null?0:Math.floor(drop/4);
    // Beam paths follow the song and bar across all concert venues.
    const part=music?recording?.chapters[cue.ordinal]:undefined;
    const laser=(cue.laser+bar*(part && part.weight>.58?5:3))%8;
    const light=(cue.light+bar*(part && part.air>.36?7:5))%8;
    const art=auto && drop!==null ? cue.motif : pose.from;
    if(music && auto && drop===null){
      // Stay in one visual world for a phrase, even on songs with no drops.
      const chapter=Math.floor(f.beat/32), position=f.beat%32;
      const from=(cue.motif+chapter*3)%10;
      const blend=Math.max(0,(position-28)/4);
      f.stageLook=[from,(from+3)%10,blend*blend*(3-2*blend)];
    }else f.stageLook=auto && drop!==null?[art,art,0]:[pose.from,pose.to,pose.mix];
    // Wall selector 0 = song motif, 1 = automatic, 2 onward = concert prints.
    const manualArt=trippyMotif-TRIPPY_LOOPS.length;
    const print=logoPrint(slot?logoId(slot.logo):trippyMotif,f.beat)??(manualArt>=0 && manualArt<CONCERT_LOOKS.length ? 2+manualArt
      : auto && drop!==null ? 2+cue.artwork : undefined);
    f.direction={cue,laser,light,auto,print,reel:slot?.chapter};
    if(slot&&opacity>0){
      f.direction.mirage=Math.floor(slot.chapter/4);
      f.direction.opacity=opacity;
    }
    const palette=print!==undefined && print<=-10 ? LOGO_LIGHTS[-10-print]??cue.colors : cue.colors;
    if (!laserColors.length) f.autoLaserColors=palette;
    if (!lightColors.length) f.autoLightColors=palette;
    if (playing) {
      const age=f.dropBeat;
      f.ketamindLook=age===null ? (pose.section==="Build"?39:34) : LASER_MOVES[laser];
      const pulse=Math.max(pose.pulse,openingPulse);
      f.lightGain=(f.lightGain??1)*(1.25+pulse*.85);
      if(!f.cut && (laserRelease==="arrangement" || (laserRelease==="drops" && f.dropBeat!==null)) && !f.laserManual && !blackout && !f.laserCue && (f.dropBeat!==null || (f.lightGain??1)>.12)){
        const base=pose.section==="Break"?.18:pose.section==="Build"?.65:pose.drop?1.55:.62;
        f.laserLevel=Math.max(f.laserLevel,base)*(1+pulse*.48);
      }
    }
  }

  const envelope=useRef({time:-1,screen:0,light:0});
  function advance() {
    arenaFrame.current.cut=false;
    sample();
    direct();
    const state=arenaFrame.current,e=envelope.current;
    // Directing a wall look can raise its own laser level. Apply the musical
    // release once, after every director, including the Infinite Auto rotation.
    if(!state.laserManual && !state.laserCue && (laserRelease==="arrangement" || laserRelease==="drops")){
      const rising=state.build??0;
      const quiet=state.cue?.section==="Quiet" || (liveChapter!==null && dropPreviewStartedAt===null && rising===0);
      state.laserLevel=playing ? followLevel(state.laserLevel,state.dropBeat,rising,state.bass??0,dropPunch,quiet) : 0;
      if(state.dropBeat===null && rising>.875)state.lightGain=(state.lightGain??1)*(1-.82*((rising-.875)*8)**2);
    }
    const dt=state.time-e.time;
    // Keep impact and blackout edges exact. Only damp the sustain and release.
    const instant=state.cut||blackout||deskFlash||(state.dropBeat!==null&&state.dropBeat<.125);
    const wall=wallLevel(state.screenGain??1,!!state.cut);
    const light=(state.lightGain??1)*(deskFlash?1.12:houseGain(state.dropBeat,state.build??0,state.cue?.section==="Quiet"));
    state.screenGain=e.screen=instant||dt===0?wall:follow(e.screen,wall,dt,.024,.135);
    state.lightGain=e.light=instant||dt===0?light:follow(e.light,light,dt,.018,.109);
    e.time=state.time;
    if(arenaFrame.current.cut)Object.assign(arenaFrame.current,{laserLevel:0,lightGain:.025,screenGain:.065});
    // One final interlock for every projection path, including authored patterns.
    const frame=arenaFrame.current;
    if(blackout || laserRelease==="off" || (laserRelease==="drops" && !laserPreview && !deskFlash &&
       (!playing || (frame.dropBeat===null && (arenaDropTimes.length>0 || frame.cue?.section!=="Drop"))))) frame.laserLevel=0;
    // Sample transitions only. No audio, track names or per-frame history.
    const key=event ? event.split(" ",2).join(" ") : "";
    if(event && lastEvent.current!==key) {
      console.info("[stage-timing] "+event+" "+Math.round(frame.laserLevel*100)+" "+
        Math.round((frame.screenGain??0)*100)+" "+(frame.direction?.print??-1));
    }
    lastEvent.current=key;
    return frame;
  }
  return {advance,arenaFrame,visualDropSchedule,previewProgram,AUTO_DROP_SOURCES,songTime};
}

// Use the same sample function as the WebGL preview, without requiring a GPU
// canvas to stay mounted while the DJ browses the library.
function NativeStageFeed({scene,camera}:{scene:StageProps;camera:CameraPreset}) {
  const {advance}=useStageClock(scene);
  const tick=useRef<()=>void>(()=>{});
  useLayoutEffect(()=>{
    const rgb=(color?:string)=>color?new THREE.Color(color).toArray():[-1,-1,-1];
    const controls=[STAGE_CHOICES.indexOf(scene.stagePreset),STAGE_CAMERAS.findIndex(view=>view.value===camera),
      scene.spread,scene.beamWidth,scene.haze,scene.lightMovement,scene.lightSpeed,scene.visualSpeed??1,
      scene.visualSaturation??1,Number(scene.visualMirror??false),scene.beamZoom??1,scene.patternOverride??-1,
      ...rgb(scene.laserColors[0]),...rgb(scene.lightColors[0]),scene.density,scene.motion];
    tick.current=()=>{
      if (!window.wompStage?.enabled()) return;
      sendUnrealFrame(advance(),scene.blackout,scene.playing,scene.layer,scene.intensity,scene.lighting,scene.ledPower,scene.ceilingPattern==="Off",!!scene.visualFreeze,controls);
    };
  });
  useEffect(()=>{
    let handle=0;
    const frame=()=>{ tick.current(); handle=requestAnimationFrame(frame); };
    const refresh=()=>{cancelAnimationFrame(handle); if(window.wompStage?.enabled())frame();};
    refresh();
    window.addEventListener("womp-output-change",refresh);
    return ()=>{cancelAnimationFrame(handle);window.removeEventListener("womp-output-change",refresh);};
  },[]);
  return null;
}

function LaserStage(props:StageProps & {onLook?: (index:number)=>void}) {
  const { showLoop=false,trippyMotif=-1,brandEvery=1,fossilLift=0,fossilDimmer=.45,fanGain=1.5,songKey="",songTitle="",songArtist="",dropVfxBank="mix", laserTimeline,laserPreview,bands, progress, duration, timelineTime, playing, bpm, beatOffset, spread, intensity, lighting, haze, ledPower, motion, density, rhythmStyle, patternOverride, blackout, layout, screenLayout, screenContent, selectedVj, layer, laserColors, lightColors, beamWidth, beamShape, stagePreset, floorPattern, floorPower, floorDepth, lightMovement, lightSpeed, zonePatterns, arenaCues, arenaDropTimes, arenaAttackTimes, ceilingColor, ceilingPattern, playbackSample, timingTrim, inlineSample, getPlayback, deskFlash, laserSpeed, songProgram, videoFit, ambient = .12, laserRelease = "drops", exposure = 1, fogDensity = .018, floorSpill = .4, visualSpeed = 1, visualFreeze = false, visualSaturation = 1, visualMirror = false, studioLook = -1, visualDropAuto = false, visualFadeBeats = 2, dropBars = 4, dropPunch = .5, linkScreens = true, visualBars = 8, mapping = 0, mappingMode = 0, mappingScale = 1, mappingSpeed = .5, eyesOnly = false, scannerProfile = "build", dropSway = .8, realisticLasers = true, dropPreviewStartedAt = null, lightOptic="Music auto",beamZoom=1,beamFocus=.65,opticSpeed=.6,smokeMode="drops",smokePower=.65,smokeHeight=6.5,smokeManualAt=null,showStyle = "club", directedVisuals = false, lightDepth = 1, lightContrast = .6 }=props;
  const {advance,arenaFrame,visualDropSchedule,previewProgram,AUTO_DROP_SOURCES,songTime}=useStageClock(props);
  useFrame(()=>{
    advance();
    const print=arenaFrame.current.direction?.print;
    const dir=arenaFrame.current.direction;
    if(dir?.reel!==undefined)props.onLook?.(dir.reel);
    else if(dir?.mirage!==undefined)props.onLook?.(dir.mirage);
    else if(print!==undefined && print<=-10)props.onLook?.(-10-print);
  },-1);
  const features = featuresAt(bands, progress, duration); const { energy, bass, mids, highs, transient, drop } = features; const impact = Math.max(drop, transient * .72); const cue = cueFor(songTime, 1, bpm, energy, bass, mids, highs, drop, beatOffset); const pattern = patternOverride ?? (isSubDrop(features) ? 16 : cue.pattern);
  const showBeat = Math.max(0, songTime - beatOffset) * bpm / 60; const phraseRamp = (showBeat % 32) / 32; const phraseCurve = phraseRamp * phraseRamp * (3 - 2 * phraseRamp); const beatPhase = showBeat % 1; const beatHit = playing ? Math.pow(1 - beatPhase, 9) : 0; const downbeatHit = Math.floor(showBeat) % 4 === 0 ? beatHit : 0; const rhythmicImpact = Math.max(impact, beatHit * .34, downbeatHit * .72);
  const sectionMotion = cue.section === "Impact" ? 1.82 : cue.section.includes("drop") || cue.section === "Drop I" ? 1.36 : cue.section === "Build" ? .48 + phraseCurve * 1.42 : cue.section === "Lift" ? .98 : cue.section === "Breakdown" ? .34 : cue.section === "Outro" ? .28 : .42;
  const colors = laserColors.length ? laserColors : performanceColors(showStyle); const lightPalette = lightColors.length ? lightColors : performanceColors(showStyle); const circular = (isFestival(stagePreset) || stagePreset === "circular" || stagePreset === "shrine" || stagePreset === "fingerclub"); const shrine = stagePreset === "shrine"; const fingerclub = stagePreset === "fingerclub"; const backScreens = isFestival(stagePreset) ? festivalScreens(stagePreset==='festival'?'fossil':stagePreset as FestivalDesign) : fingerclub ? FINGER_SCREENS : shrine ? [{ position: [0, 7.1, -15.5], scale: [1.7, 4.7, 1], patternOffset: 0 }] as ScreenSpec[] : circular && screenLayout === "cinema" ? [{ position: [0, 3.9, -11.7], scale: [2.55, 1.75, 1], patternOffset: 0 }, { position: [-8.1, 3.1, -10.7], rotation: [0, .24, 0], scale: [.64, 1.24, 1], patternOffset: 0 }, { position: [8.1, 3.1, -10.7], rotation: [0, -.24, 0], scale: [.64, 1.24, 1], patternOffset: 0 }] as ScreenSpec[] : circular ? screensFor(screenLayout).map((screen): ScreenSpec => ({ ...screen, position: [screen.position[0] * 1.85, screen.position[1] + .65, -11.7], scale: [screen.scale[0] * 1.65, screen.scale[1] * 1.4, 1] })) : screensFor(screenLayout); const screens: ScreenSpec[] = !props.originalLayout ? [CONCERT_WALL] : circular && !isFestival(stagePreset) && !shrine && !fingerclub ? [...backScreens, { position: [0, 5.4, -4.49], scale: [1.05, .68, 1], shape: "diamond", patternOffset: 0 }] : backScreens; const mediaScene = Math.floor(showBeat / (visualBars * 4)); const showLasers = layer === "all" || layer === "lasers"; const showLights = (layer === "all" || layer === "lights") && ceilingPattern !== "Off"; const showScreens = layer === "all" || layer === "screens"; const zonePattern = (zone: LaserZone, fallback: number) => zonePatterns[zone] ?? fallback;
  const compactFixtures=useMemo(()=>Array.from({length:28},(_,i)=>{
    const point=i<16?fixtureOrigin(i,16,layout):[(i-21.5)*.95,.32,-1.75];
    return point.map(value=>value/.46);
  }),[layout]);
  const shapedBeams=!circular && beamShape!=="straight";
  const centerLasers = Array.from({ length: 12 }, (_, index) => { const column = index % 4; const row = Math.floor(index / 4); const lane = column - 1.5; const active = zonePattern(index < 6 ? "left" : "right", (pattern + 17 + row * 2) % PATTERN_NAMES.length); const arch = 1 - Math.abs(lane) / 1.5; return <LaserCone frame={arenaFrame} key={`center-crown-${index}`} index={index} beamWidth={beamWidth * (1.05 + row * .12)} beamShape={beamShape} origin={[lane * (.72 + row * .18), 3.05 + row * .62 + arch * .42, -3.28 - row * .72 - arch * .28]} color={colors[(index + 2) % colors.length]} energy={energy} bass={bass} mids={mids} highs={highs} impact={blackout ? 0 : rhythmicImpact} spread={spread * (.7 + row * .12)} intensity={intensity * (1.08 - row * .08)} motion={motion} time={songTime * .14 + index * .17} songTime={songTime} pattern={active} speed={playing ? cue.speed * sectionMotion * laserSpeed * (.9 + row * .18) : 0} gate={blackout ? 0 : (playing ? fixtureGate(showBeat, index, 12, active, false, rhythmStyle) : 1) * fixtureDensityGate(index, 12, density)} upward={row === 0} />; });
  return <group visible={!blackout}>
    {!props.originalLayout ? <>
      <VenueAtmosphere exposure={exposure} fogDensity={fogDensity*.48}/>
      <ambientLight intensity={ambient*1.8}/>
      <ConcertSet kinetic={stagePreset==="panorama" && directedVisuals && dropVfxBank==="trippy" && (isRocks(trippyMotif)||trippyMotif>=LOGO_AUTO)} venue={STAGE_CHOICES.indexOf(stagePreset)} frame={arenaFrame} colors={lightPalette}
        power={showLights?lighting:0} floorPower={floorSpill*((showLights?lighting:0)*1.5+(showScreens?ledPower:0))}/>
      {showLights && CONCERT_HEADS.map(({position,side,row,slot})=>
        <ArenaMovingHead key={slot} slot={slot} position={position} side={side} row={row} color={lightPalette[row%lightPalette.length]}
          frame={arenaFrame} playing={playing} speed={lightSpeed} movement={lightMovement} pattern={ceilingPattern}
          beamLength={16.5} beamRadius={1.7} haze={haze} power={lighting*.76}/>)}
      {showLasers && <ArenaLasers scanMode={props.scanMode} concertRig frame={arenaFrame} fixtures={CONCERT_LASERS} rays={7} bounds={{width:20,height:15}}
          flash={deskFlash} speed={laserSpeed} playing={playing} width={beamWidth*.59} pattern={patternOverride}
          banks={{top:zonePatterns.left,bottom:zonePatterns.floor}} cues={arenaCues}
          intensity={intensity*.31} spread={spread} density={density} motion={motion} colors={colors}/>}
      <group position={[0,-.48,5.6]}><DropSmoke frame={arenaFrame} mode={smokeMode} power={smokePower} height={smokeHeight} manualAt={smokeManualAt} large blackout={blackout} playing={playing}/></group>
    </> : <>
    <group position={[0,0,-17]} scale={2}><ConcertHouse backgroundOnly venue={STAGE_CHOICES.indexOf(stagePreset)} frame={arenaFrame} colors={lightPalette} power={showLights?lighting:0}/></group>
    <VenueAtmosphere exposure={exposure} fogDensity={fogDensity} /><DropSmoke frame={arenaFrame} mode={smokeMode} power={smokePower} height={smokeHeight} manualAt={smokeManualAt} large={!fingerclub&&circular} blackout={blackout} playing={playing}/><FloorSpill frame={arenaFrame} power={blackout ? 0 : floorSpill * ledPower} color={lightPalette[0]} large={circular} shrine={shrine} /><ambientLight intensity={blackout ? 0 : ambient * (isFestival(stagePreset)?2:.5)} /><directionalLight castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-20} shadow-camera-right={20} shadow-camera-top={20} shadow-camera-bottom={-20} shadow-camera-far={70} shadow-bias={-.0005} position={[0, 8, 3]} intensity={blackout ? 0 : ambient * (isFestival(stagePreset)?4:.7)} color="#bce8e3" />
    {showLights && <><spotLight position={[-4.6, 5.4, .5]} color={lightPalette[0]} intensity={(.7 + energy * 2.1) * lighting * (blackout ? 0 : 1) * fixtureGate(showBeat, 0, 3, pattern, true, rhythmStyle)} angle={.3} penumbra={.82} distance={15} /><spotLight position={[4.6, 5.4, .5]} color={lightPalette[1 % lightPalette.length]} intensity={(.65 + mids * 1.9) * lighting * (blackout ? 0 : 1) * fixtureGate(showBeat, 1, 3, pattern, true, rhythmStyle)} angle={.3} penumbra={.82} distance={15} /><spotLight position={[0, 5.2, -4.6]} color={lightPalette[2 % lightPalette.length]} intensity={(.4 + bass * 1.5) * lighting * (blackout ? 0 : 1) * fixtureGate(showBeat, 2, 3, pattern, true, rhythmStyle)} angle={.42} penumbra={.9} distance={12} /></>}
    {isFestival(stagePreset) ? <FestivalMainstage fossilLift={fossilLift} fossilDimmer={fossilDimmer} ambient={blackout?0:ambient} design={stagePreset==='festival'?'fossil':stagePreset as FestivalDesign} frame={arenaFrame} power={blackout || !showLights ? 0 : lighting} colors={lightPalette} pattern={ceilingPattern} speed={lightSpeed} movement={lightMovement} haze={haze} playing={playing}/> : fingerclub ? <FingerClubVenue screenPower={blackout || !showScreens ? 0 : ledPower} frame={arenaFrame} ambient={blackout ? 0 : ambient} power={blackout || !showLights ? 0 : lighting} haze={haze} colors={lightPalette} pattern={ceilingPattern} speed={lightSpeed} movement={lightMovement} mapping={blackout ? 0 : mapping} mappingMode={mappingMode} mappingScale={mappingScale} mappingSpeed={mappingSpeed}/> : shrine ? <ShrineVenue ambient={blackout ? 0 : ambient} power={blackout || !showLights ? 0 : lighting} colors={lightPalette} pattern={ceilingPattern} speed={lightSpeed} movement={lightMovement} haze={haze} playing={playing} frame={arenaFrame} /> : circular ? <CircularArena ambient={blackout ? 0 : ambient} power={blackout || !showLights ? 0 : lighting} color={ceilingColor} pattern={ceilingPattern} colors={lightPalette} speed={lightSpeed} haze={haze} movement={lightMovement} playing={playing} frame={arenaFrame} /> : <><StageArchitecture preset={stagePreset} /><DimensionalFloor pattern={floorPattern} color={colors[0]} energy={energy} bass={bass} power={blackout ? 0 : floorPower} depth={floorDepth} /></>}{shrine || isFestival(stagePreset) ? null : circular ? <><group position={[-7, 0, 5]}><Audience /></group><group position={[7, 0, 5]}><Audience /></group><group position={[0, 0, 12]}><Audience /></group></> : <Audience />}
    {circular && !isFestival(stagePreset) && !shrine && !fingerclub && showLights && [0, 1, 2, 3].flatMap((row) => [-1, 1].map((side) =>
      <ArenaMovingHead key={`${row}:${side}`} position={[side * 4, 7.87, -4 + row * 7]} side={side} row={row}
        color={lightPalette[row % lightPalette.length]} power={blackout ? 0 : lighting} haze={haze}
        movement={lightMovement} speed={lightSpeed} pattern={ceilingPattern} playing={playing} frame={arenaFrame} />,
    ))}
    {circular && !isFestival(stagePreset) && !shrine && !fingerclub && showLights && CENTER_FIXTURES.filter((_, index) => index < 4).map((origin, index) =>
      <ArenaMovingHead key={`center-head-${index}`} position={[origin[0], origin[1], origin[2] - .22]}
        side={Math.sign(origin[0])} row={index % 2} color={lightPalette[index % lightPalette.length]}
        power={blackout ? 0 : lighting} haze={haze} movement={lightMovement} speed={lightSpeed} pattern={ceilingPattern} playing={playing} frame={arenaFrame} />,
    )}
    {!fingerclub && !isFestival(stagePreset) && mapping > 0 && !blackout && <MappedVenueWalls frame={arenaFrame} power={mapping} mode={mappingMode} scale={mappingScale} speed={mappingSpeed} large={circular} shrine={shrine}/>}
    {!circular && !blackout && (showLasers || showLights) && <BeatDeck beat={beatHit} downbeat={downbeatHit} color={colors[pattern % colors.length]} />}
    </>}
    {!blackout && showScreens && screens.map((screen, index) => <group key={`${screenLayout}-screen-${index}`}>
      {!props.originalLayout && directedVisuals && dropVfxBank==="trippy" && trippyMotif===INFINITE_AUTO &&
        <RocksWall mirage={trippyMotif} wonk={props.adaptiveWildness} frame={arenaFrame} power={ledPower} speed={visualSpeed} freeze={visualFreeze} saturation={visualSaturation} mirror={visualMirror} position={[0,6.52,-4.88]}/>}
      {!props.originalLayout && directedVisuals && dropVfxBank==="trippy" && (isRocks(trippyMotif)||isMirage(trippyMotif)) ?
        <RocksWall mirage={isMirage(trippyMotif)?trippyMotif:undefined} alternate={trippyMotif>=ROCKS_ALT} rotateLooks={trippyMotif===ROCKS_AUTO} wonk={props.adaptiveWildness} frame={arenaFrame} power={ledPower} speed={visualSpeed} freeze={visualFreeze} saturation={visualSaturation} mirror={visualMirror} position={CONCERT_WALL.position}/> :
        directedVisuals && (dropVfxBank==="adaptive"||dropVfxBank==="ketamind"||dropVfxBank==="trippy") ? <Suspense fallback={<LedWall visualSpeed={visualSpeed} visualFreeze={visualFreeze} visualSaturation={visualSaturation} visualMirror={visualMirror} studioLook={studioLook} visualDropAuto={visualDropAuto} visualFadeBeats={visualFadeBeats} visualDrops={arenaDropTimes} arenaFrame={arenaFrame} position={screen.position} rotation={screen.rotation} scale={screen.scale} shape={screen.shape} energy={energy} bass={bass} mids={mids} highs={highs} impact={rhythmicImpact} pattern={(pattern + screen.patternOffset) % 16} time={songTime + index * .65} power={ledPower * (index ? .9 : 1)} />}><VjWall contentWindow={screen.contentWindow} visualSpeed={visualSpeed} visualFreeze={visualFreeze} visualSaturation={visualSaturation} visualMirror={visualMirror} fit={videoFit} arenaFrame={arenaFrame} src="adaptive" trippy={{drops:visualDropSchedule,motif:trippyMotif,brandEvery,connected:true,songKey:dropPreviewStartedAt===null?songKey:"preview",songTitle:dropPreviewStartedAt===null?songTitle:"",songArtist:dropPreviewStartedAt===null?songArtist:"",duration:dropPreviewStartedAt===null?duration:0,beatOffset:dropPreviewStartedAt===null?beatOffset:0,program:dropPreviewStartedAt===null?songProgram:previewProgram}} position={screen.position} rotation={screen.rotation} scale={screen.scale} shape={screen.shape} playing={playing} speed={cue.speed * sectionMotion} impact={rhythmicImpact} power={ledPower} /></Suspense> : directedVisuals ? <><AutomaticVfxSurface frame={arenaFrame} video={true} freeze={visualFreeze}><VjWall onReady={ready=>{arenaFrame.current.mediaReady=ready;}} autoSources={AUTO_DROP_SOURCES} contentWindow={screen.contentWindow} visualSpeed={visualSpeed} visualFreeze={visualFreeze} visualSaturation={visualSaturation} visualMirror={visualMirror} fit={videoFit} arenaFrame={arenaFrame} src={AUTO_DROP_SOURCES[0]} position={screen.position} rotation={screen.rotation} scale={screen.scale} shape={screen.shape} playing={playing} speed={cue.speed * sectionMotion} impact={rhythmicImpact} power={ledPower} /></AutomaticVfxSurface><AutomaticVfxSurface frame={arenaFrame} video={false} freeze={visualFreeze}><LedWall visualSpeed={visualSpeed} visualFreeze={visualFreeze} visualSaturation={visualSaturation} visualMirror={visualMirror} studioLook={studioLook} visualDropAuto={visualDropAuto} visualFadeBeats={visualFadeBeats} visualDrops={arenaDropTimes} arenaFrame={arenaFrame} position={screen.position} rotation={screen.rotation} scale={screen.scale} shape={screen.shape} energy={energy} bass={bass} mids={mids} highs={highs} impact={rhythmicImpact} pattern={(pattern + screen.patternOffset) % 16} time={songTime + index * .65} power={ledPower * (index ? .9 : 1)} /></AutomaticVfxSurface></> : screenContent === "vj-pack" ? <VjWall contentWindow={screen.contentWindow} visualSpeed={visualSpeed} visualFreeze={visualFreeze} visualSaturation={visualSaturation} visualMirror={visualMirror} fit={videoFit} arenaFrame={arenaFrame} src={selectedVj && !isRetiredVfx({src:selectedVj}) ? selectedVj : STUDIO_CLIPS[(mediaScene + (linkScreens ? 0 : index * 3)) % STUDIO_CLIPS.length].src} position={screen.position} rotation={screen.rotation} scale={screen.scale} shape={screen.shape} playing={playing} speed={cue.speed * sectionMotion} impact={rhythmicImpact} power={ledPower} /> : <LedWall visualSpeed={visualSpeed} visualFreeze={visualFreeze} visualSaturation={visualSaturation} visualMirror={visualMirror} studioLook={studioLook} visualDropAuto={visualDropAuto} visualFadeBeats={visualFadeBeats} visualDrops={arenaDropTimes} arenaFrame={arenaFrame} position={screen.position} rotation={screen.rotation} scale={screen.scale} shape={screen.shape} energy={energy} bass={bass} mids={mids} highs={highs} impact={rhythmicImpact} pattern={(pattern + screen.patternOffset) % 16} time={songTime + index * .65} power={ledPower * (index ? .9 : 1)} />}
      {props.originalLayout && !(screen.shape==="club-wall" || screen.shape==="canopy" || screen.shape==="portal" || circular && (screen.shape === "diamond" || screen.shape === "chevron")) && <ScreenPracticalLights screen={screen} color={lightPalette[(index + pattern) % lightPalette.length]} energy={energy} impact={rhythmicImpact} power={(blackout ? 0 : ledPower) * fixtureGate(showBeat, index, screens.length, pattern, true, rhythmStyle)} />}
    </group>)}
    {props.originalLayout && <>
    <KetamindScenery frame={arenaFrame} style={STAGE_CHOICES.indexOf(stagePreset)} colors={lightPalette}
      festival={isFestival(stagePreset)} power={blackout || !showLights ? 0 : lighting}
      scale={isFestival(stagePreset)?[16,17.8,6]:shrine?[12,12,4]:fingerclub?[8,8,4]:circular?[9,8,4]:[6.3,4.8,2]}
      z={isFestival(stagePreset)?-4.3:shrine?-14:fingerclub?-9.4:circular?-10.7:-4.5}/>
    {!circular && <><SpeakerStack x={-6.05}/><SpeakerStack x={6.05}/></>}
    {showLasers && !shapedBeams && !blackout && <group scale={circular?1:.46}><ArenaLasers scanMode={props.scanMode} bounds={isFestival(stagePreset)?FESTIVAL_BOUNDS:undefined} key={stagePreset} eyeCount={fingerclub ? 4 : 0} eyesOnly={fingerclub && eyesOnly} fixtures={isFestival(stagePreset) ? FESTIVAL_LASERS : fingerclub ? FINGER_FIXTURES : shrine ? SHRINE_LASERS : circular ? undefined : compactFixtures} rays={isFestival(stagePreset)?13:fingerclub ? 15 : shrine ? 17 : 13} speed={laserSpeed} flash={deskFlash} frame={arenaFrame} playing={playing} width={beamWidth} pattern={patternOverride} banks={{ top: zonePatterns.left, bottom: zonePatterns.floor }} cues={arenaCues} intensity={intensity} spread={spread} density={density} motion={motion} colors={colors} /></group>}
    {showLasers && shapedBeams && centerLasers}
    {showLasers && shapedBeams && <>{Array.from({ length: 16 }, (_, index) => { const side: LaserZone = index < 8 ? "left" : "right"; const fallback = pattern === 16 ? 16 : CROSS_PATTERNS.includes(pattern) ? CROSS_PATTERNS[Math.floor(index / 4) % CROSS_PATTERNS.length] : (pattern + Math.floor(index / 4) * 3) % 16; const active = zonePattern(side, fallback); return <LaserCone frame={arenaFrame} key={`air-${index}`} index={index % 12} beamWidth={beamWidth} beamShape={beamShape} origin={fixtureOrigin(index, 16, layout)} color={colors[index % colors.length]} energy={energy} bass={bass} mids={mids} highs={highs} impact={blackout ? 0 : rhythmicImpact} spread={spread} intensity={intensity} motion={motion} time={songTime * .12 + index * .09} songTime={songTime} pattern={active} speed={playing ? cue.speed * sectionMotion * laserSpeed * (.78 + index % 4 * .18) : 0} gate={blackout ? 0 : active === 16 ? 1 : (playing ? fixtureGate(showBeat, index, 16, active, false, rhythmStyle) : 1) * fixtureDensityGate(index, 16, density)} />; })}{Array.from({ length: 12 }, (_, index) => { const active = zonePattern("floor", pattern === 16 ? 16 : (pattern + 5 + Math.floor(index / 3)) % 16); return <LaserCone frame={arenaFrame} key={`floor-air-${index}`} index={index} beamWidth={beamWidth} beamShape={beamShape} origin={[(index - 5.5) * .95, .32, -1.75 - index % 3 * .58]} color={colors[(index + 1) % colors.length]} energy={energy} bass={bass} mids={mids} highs={highs} impact={blackout ? 0 : rhythmicImpact} spread={spread * .9} intensity={intensity * .92} motion={motion} time={songTime * .1 + index * .13} songTime={songTime} pattern={active} speed={playing ? cue.speed * sectionMotion * laserSpeed * (.56 + index % 3 * .18) : 0} gate={blackout ? 0 : active === 16 ? 1 : (playing ? fixtureGate(showBeat, index, 12, active + 2, false, rhythmStyle) : 1) * fixtureDensityGate(index, 12, density)} upward />; })}</>}
    {showLights && !circular && <>{Array.from({ length: 12 }, (_, index) => <ArenaMovingHead key={`wash-${index}`} position={fixtureOrigin(index, 12, layout, true)} side={index % 2 ? 1 : -1} row={Math.floor(index / 2) % 4} color={lightPalette[(index + 1) % lightPalette.length]} power={blackout ? 0 : lighting * fixtureDensityGate(index, 12, density)} haze={haze} movement={lightMovement} speed={lightSpeed} pattern={ceilingPattern} playing={playing} frame={arenaFrame} />)}{Array.from({ length: 13 }, (_, index) => <mesh key={`bar-${index}`} position={[(index - 6) * .84, 2.15 + Math.sin(index * 1.8) * .38, -5.08]}><boxGeometry args={[.58, .055 + mids * .18, .05]} /><meshBasicMaterial color={lightPalette[(index + pattern) % lightPalette.length]} transparent opacity={Math.min(.72, (.08 + energy * .42 + (pattern === 3 ? highs * .2 : 0)) * lighting) * (blackout ? 0 : 1) * fixtureDensityGate(index, 13, density) * fixtureGate(showBeat, index, 13, pattern + 1, true, rhythmStyle)} blending={THREE.AdditiveBlending} /></mesh>)}<Sparkles count={Math.round(18 + haze * 58)} scale={[12, 5.5, 9]} position={[0, 2.4, -2]} size={.45 + highs * .8} speed={playing ? .08 + mids * .16 : 0} opacity={blackout ? 0 : .04 + haze * .1} color="#d5fff9" /></>}
    </>}
  </group>;
}

type StageDisplay = {
  preset: CameraPreset;
  renderQuality: RenderQuality;
  scene: ComponentProps<typeof LaserStage>;
};

function PreviewRefresh({enabled}:{enabled:boolean}) {
  const invalidate=useThree(state=>state.invalidate);
  useEffect(()=>{if(!enabled)return;const timer=window.setInterval(invalidate,1000/30);return()=>window.clearInterval(timer);},[enabled,invalidate]);
  return null;
}

function useOutputScale(enabled: boolean) {
  const [ratio, setRatio] = useState(1);
  useLayoutEffect(() => {
    if (!enabled) return;
    let density: MediaQueryList | undefined;
    function measure() {
      const scale = window.devicePixelRatio;
      setRatio(nativeStageDpr(window.innerWidth, window.innerHeight, scale));
      // Moving between monitors can change pixel density without a CSS resize.
      density?.removeEventListener("change", measure);
      density = window.matchMedia("(resolution: " + scale + "dppx)");
      density.addEventListener("change", measure);
    }
    measure();
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      density?.removeEventListener("change", measure);
    };
  }, [enabled]);
  return ratio;
}

function StageCanvas({ preset, renderQuality, scene, onLook, inlineSample, getPlayback, preview = false, detached = false }: StageDisplay & { onLook?: (index:number)=>void; detached?: boolean; preview?: boolean; getPlayback?: ()=>PlaybackSample; inlineSample?: React.RefObject<PlaybackSample | null> }) {
  const circular = isFestival(scene.stagePreset) || scene.stagePreset === "circular" || scene.stagePreset === "shrine" || scene.stagePreset === "fingerclub";
  const nativeOutput = detached && renderQuality === "native";
  const outputScale = useOutputScale(nativeOutput);
  // Avoid stacking high-resolution shadow maps and bloom buffers on a UHD output.
  const effects = !preview && (renderQuality === "crisp" || renderQuality === "ultra");
  const qualityDpr=useMemo<[number,number]>(()=>preview?[.6,.8]:renderQuality==="ultra"?[1.5,3]:renderQuality==="crisp"?[1.15,2.25]:[.85,1.5],[preview,renderQuality]);
  const graphics=useMemo(()=>({antialias:true,alpha:false,powerPreference:"high-performance" as const,toneMapping:THREE.ACESFilmicToneMapping,outputColorSpace:THREE.SRGBColorSpace}),[]);
  return <StageGraphicsSurface>{revision=><Canvas key={revision} frameloop={preview ? "demand" : "always"} dpr={nativeOutput ? outputScale : qualityDpr} shadows={effects} gl={graphics}><PreviewRefresh enabled={preview}/><color attach="background" args={["#010203"]} /><fogExp2 attach="fog" args={["#030508", scene.fogDensity ?? .018]} />{!scene.originalLayout?<ConcertCamera view={preset}/>:<CameraRig preset={preset} circular={circular} shrine={scene.stagePreset === "shrine"} club={scene.stagePreset === "fingerclub"} festival={isFestival(scene.stagePreset)} />}{!nativeOutput && !effects && <AdaptiveDpr />}<LaserStage {...scene} onLook={onLook} inlineSample={inlineSample} getPlayback={getPlayback} />{effects && <EffectComposer multisampling={renderQuality === "ultra" ? 8 : 4}><Bloom intensity={scene.bloom ?? .35} luminanceThreshold={.65} luminanceSmoothing={.42} mipmapBlur /><Vignette eskil={false} offset={.14} darkness={.62} /></EffectComposer>}</Canvas>}</StageGraphicsSurface>;
}

export function DetachedLaserStage() {
  const [display, setDisplay] = useState<StageDisplay | null>(null);
  const [connectionLost, setConnectionLost] = useState(false);
  // The audio clock cannot wait for React to reconcile a whole Three.js
  // scene. The canvas reads this packet directly on every animation frame.
  const outputSample=useRef<PlaybackSample|null>(null);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("session");
    if (!id || typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(`vault-stage-${id}`);
    let lastUpdate = 0;
    channel.onmessage = ({ data }: MessageEvent) => {
      if (data?.type === "tick") {
        lastUpdate=Date.now();
        outputSample.current=data.scene.playbackSample;
        setConnectionLost(false);
        setDisplay(previous => {
          if(!previous) return null;
          if(data.scene.playbackSample?.systemAudio && data.scene.playing===previous.scene.playing) return previous;
          return {...previous,scene:{...previous.scene,...data.scene}};
        });
        channel.postMessage({type:"stage-alive"});
        return;
      }
      // Other viewers announce readiness on this channel too.
      if (data === "ready" || data?.type === "stage-alive" || (data !== null && (typeof data !== "object" || !data.scene))) return;
      lastUpdate = Date.now();
      outputSample.current=data?.scene?.playbackSample??null;
      setDisplay(data); setConnectionLost(false);
      channel.postMessage({ type: "stage-alive" });
    };
    channel.postMessage("ready");
    const watchdog = window.setInterval(() => {
      if (Date.now() - lastUpdate > 3500) {
        setConnectionLost(true);
        channel.postMessage("ready");
      }
    }, 1000);
    return () => { window.clearInterval(watchdog); channel.close(); };
  }, []);

  return <main className="fixed inset-0 bg-[#010203]" aria-label=".womp stage display">
    {connectionLost && <div role="status" className="absolute inset-x-0 top-0 z-10 bg-black/75 p-3 text-center text-xs text-amber-200">Controller connection interrupted. Return to the control window to reconnect.</div>}
    {display ? <StageCanvas {...display} detached inlineSample={outputSample} /> : <div className="grid h-full place-items-center px-6 text-center text-sm text-white/75" role="status">Waiting for the .womp laser show. Open the Laser Show in the control tab.</div>}
  </main>;
}

export function LaserShowRenderer({ onBrowse, trackId: localTrackId, progress: localProgress, duration: localDuration, playing: localPlaying, bpm: localBpm, onToggle, visible }: { onBrowse?:()=>void; visible: boolean; trackId: string | null; progress: number; duration: number; playing: boolean; bpm: number | null; onToggle: () => void }) {
  const localPlayer = useLocalPlayback();
  const live=useLiveShow();
  const system=useSystemShowAudio();
  const external=live.enabled||system.enabled;
  const {playing: localIsPlaying,pause: pauseLocal}=localPlayer;
  useEffect(()=>{if(external&&localIsPlaying)pauseLocal();},[external,localIsPlaying,pauseLocal]);
  const player={...localPlayer,currentTrack:system.enabled?null:external?live.track:localPlayer.currentTrack,queue:external?[]:localPlayer.queue,canGoPrevious:external?false:localPlayer.canGoPrevious,samplePlayback:system.enabled?system.samplePlayback:external?live.samplePlayback:localPlayer.samplePlayback};
  const trackId=system.enabled?null:external?live.track?.id??null:localTrackId;
  const duration=system.enabled?0:external?live.duration:localDuration;
  const progress=external?(duration?Math.min(1,Math.max(0,live.time/duration)):0):localProgress;
  const playing=system.enabled?system.playing:external?live.playing:localPlaying;
  const bpm=system.enabled?system.tempo:external?live.originalBpm:localBpm;
  const [laserCueSheet,setLaserCueSheet]=useState<{trackId:string;data:LaserTimeline}|null>(null);
  const [laserPreview,setLaserPreview]=useState<LaserShowCue|null>(null);
  const [laserSaveStatus,setLaserSaveStatus]=useState('');
  const laserLoad=useRef<AbortController|null>(null);
  const laserTimeline=laserCueSheet?.trackId===trackId?laserCueSheet.data:EMPTY_LASER_TIMELINE;
  useEffect(()=>{
    if(!trackId)return;
    const controller=new AbortController();laserLoad.current=controller;
    const frame=requestAnimationFrame(()=>setLaserPreview(null));
    void fetch(`/api/local/tracks/${trackId}/metadata`,{signal:controller.signal}).then(r=>r.json()).then(v=>{
      if(controller.signal.aborted)return;
      let data=v.metadata?.laserShow;
      if(!data){try{data=JSON.parse(localStorage.getItem(`womp-laser-timeline:${trackId}`)||'null')}catch{}}
      setLaserCueSheet({trackId,data:data||{enabled:false,cues:[]}});
    }).catch(()=>{});
    return()=>{controller.abort();cancelAnimationFrame(frame)};
  },[trackId]);
  const saveLaserTimeline=(data:LaserTimeline)=>{
    if(!trackId)return;laserLoad.current?.abort();
    setLaserCueSheet({trackId,data});localStorage.setItem(`womp-laser-timeline:${trackId}`,JSON.stringify(data));setLaserSaveStatus('Saving…');
    void fetch(`/api/local/tracks/${trackId}/metadata`,{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({laserShow:data})}).then(async r=>{const value=await r.json();if(!r.ok)throw Error(value.error);setLaserSaveStatus(value.usbSaved?'Saved on Mac + USB':'Saved on Mac · USB unavailable')}).catch(()=>setLaserSaveStatus('Active in this browser · reconnect USB to save'));
  };
  const [consoleOpen, setConsoleOpen] = useState(false);
  const [vfxPack, setVfxPack] = useState("All packs");
  const [videoFit, setVideoFit] = useState<VideoFit>("fit");
  const [originalLayout,setOriginalLayout]=useState(false);
  const [laserSpeed, setLaserSpeed] = useState(.35);
  const [scannerProfile,setScannerProfile]=useState<ScannerProfile>("build"),[dropSway,setDropSway]=useState(.8),[realisticLasers,setRealisticLasers]=useState(true);
  const [scanMode,setScanMode]=useState<ScanMode>("auto");
  const [laserRelease, setLaserRelease] = useState<LaserRelease>("drops");
  const [ambient, setAmbient] = useState(.12);
  const [mapping,setMapping] = useState(0);
  const [mappingMode,setMappingMode] = useState(0);
  const [mappingScale,setMappingScale] = useState(1);
  const [mappingSpeed,setMappingSpeed] = useState(.5);
  const [eyesOnly,setEyesOnly] = useState(false);
  const [dropBars,setDropBars] = useState(0);
  const [dropPunch,setDropPunch] = useState(.6);
  const [markedDrops,setMarkedDrops]=useState<Record<string,number[]>>(()=>{try{const stored=JSON.parse(localStorage.getItem("womp-drop-marks-v1")||"{}");if(stored&&typeof stored==="object"&&!Array.isArray(stored))return Object.fromEntries(Object.entries(stored).filter(([,value])=>Array.isArray(value)).map(([key,value])=>[key,(value as unknown[]).filter((at):at is number=>typeof at==="number"&&Number.isFinite(at)&&at>=0)]));}catch{}return {};});
  const saveDropMarks=(marks:Record<string,number[]>)=>{setMarkedDrops(marks);localStorage.setItem("womp-drop-marks-v1",JSON.stringify(marks));};
  const [showLoop,setShowLoop]=useState(false);
  const [previewIndex,setPreviewIndex]=useState(-1);
  const [previewStart,setPreviewStart]=useState<number|null>(null);
  const dropPreviewStartedAt=playing?null:previewStart;
  const [tourStep,setTourStep]=useState<number|null>(null);
  const setDropPreviewStartedAt=useCallback((at:number|null,loop=false)=>{
    setTourStep(null);
    setShowLoop(loop && at!==null);
    if(at!==null)setPreviewIndex(n=>n+1);
    setPreviewStart(at);
  },[]);
  const [exposure,setExposure] = useState(1);
  const [fogDensity,setFogDensity] = useState(.009);
  const [floorSpill,setFloorSpill] = useState(.4);
  const [bloom,setBloom] = useState(.35);
  const [linkScreens,setLinkScreens] = useState(true);
  const [visualBars,setVisualBars] = useState(8);
  const [visualSpeed,setVisualSpeed] = useState(1);
  const [visualFreeze,setVisualFreeze] = useState(false);
  const [visualSaturation,setVisualSaturation] = useState(1);
  const [visualMirror,setVisualMirror] = useState(false);
  const [visualDropAuto,setVisualDropAuto]=useState(true);
  const [dropVfxBank,setDropVfxBank]=useState<DropVfxBank>("trippy");
  const [adaptiveWildness,setAdaptiveWildness]=useState(1);
  const [trippyMotif,setTrippyMotif]=useState(-1);
  const [brandEvery,setBrandEvery]=useState(1);
  const [adaptivePalette,setAdaptivePalette]=useState<MenageriePalette>("ink");
  const [visualFadeBeats,setVisualFadeBeats]=useState(2);
  const [studioLook,setStudioLook] = useState(-1);
  const [importedVfx,setImportedVfx] = useState<VfxClip[]>([]);
  const availableVfx = useMemo(()=>[...importedVfx,...VJ_LOOPS].filter(clip=>!isRetiredVfx(clip)),[importedVfx]);
  useEffect(()=>{let active=true;void fetch("/api/local/vfx").then(response=>response.json()).then(body=>{if(active&&Array.isArray(body.clips))setImportedVfx(body.clips);}).catch(()=>undefined);return()=>{active=false;};},[]);
  const [shapeTarget, setShapeTarget] = useState<LaserTarget>("both");
  const [master, setMaster] = useState(1);
  const [fossilLift,setFossilLift]=useState(0);
  const [fossilDimmer,setFossilDimmer]=useState(.45);
  const [laserGain,setLaserGain]=useState(1.65);
  const [fanGain,setFanGain]=useState(1.5);
  const [deskFlash, setDeskFlash] = useState(false);
  const holdFlash = useCallback((active: boolean) => setDeskFlash(active), []);
  const [timingTrim, setTimingTrim] = useState(0);
  const consoleToggle = useRef<HTMLButtonElement>(null);
  const reducedMotion = useReducedMotion(); const [analysis, setAnalysis] = useState<{ trackId: string; bands: Bands; bpm: number; beatOffset: number; stageCues?:{bpm:number;anchor:number;drops:number[]}|null } | null>(null); const bands = analysis?.trackId === trackId ? analysis.bands : EMPTY; const importedBeat = player.currentTrack?.id === trackId ? player.currentTrack.rekordbox?.firstBeatMs : null; const preparedBeat = player.currentTrack?.id === trackId ? player.currentTrack.performance?.firstBeatSecs : undefined; const rawOffset = system.enabled ? 0 : preparedBeat !== undefined ? preparedBeat : importedBeat !== null && importedBeat !== undefined ? importedBeat / 1000 : analysis?.trackId === trackId ? analysis.beatOffset : external ? live.liveBeatOffset : 0; const [preset, setPreset] = useState<CameraPreset>("arena"); const [rigChoice, setRigChoice] = useState<RigChoice>("auto"); const [screenChoice, setScreenChoice] = useState<ScreenChoice>("auto"); const [screenContent, setScreenContent] = useState<ScreenContent>("auto"); const [selectedVj, setSelectedVj] = useState<string | null>(null); const [laserColors, setLaserColors] = useState<string[]>([]); const [lightColors, setLightColors] = useState<string[]>([]); const [stagePreset, setStagePreset] = useState<StagePreset>("mainstage"); const [rhythmStyle, setRhythmStyle] = useState<RhythmStyle>("auto"); const [patternOverride, setPatternOverride] = useState<number | null>(null); const [blackout, setBlackout] = useState(false); const [motionAmount, setMotionAmount] = useState(1); const [fixtureDensity, setFixtureDensity] = useState(1); const [layer, setLayer] = useState<ShowLayer>("all"); const [expanded, setExpanded] = useState(false); const [intensity, setIntensity] = useState(.82); const [lighting, setLighting] = useState(.76); const [spread, setSpread] = useState(.68); const [haze, setHaze] = useState(.55); const [ledPower, setLedPower] = useState(.86); const [error, setError] = useState("");
  const [beamWidth, setBeamWidth] = useState(1); const [beamShape, setBeamShape] = useState<BeamShape>("straight");
  const [floorPattern, setFloorPattern] = useState<FloorPattern>("grid"); const [floorPower, setFloorPower] = useState(.72); const [floorDepth, setFloorDepth] = useState(.65); const [lightMovement, setLightMovement] = useState(1.1); const [renderQuality, setRenderQuality] = useState<RenderQuality>("balanced"); const [zonePatterns, setZonePatterns] = useState<Record<LaserZone, number | null>>({ left: null, right: null, floor: null });
  useEffect(() => { if (!trackId) return; let active = true; void fetch(`/api/local/tracks/${trackId}/waveform`, { cache: "no-store" }).then(async (response) => { const body = await response.json(); if (!response.ok) throw new Error(body.error); if (active) { setError(""); setAnalysis({ trackId, stageCues:body.stageCues, bpm: Number(body.bpm) || 0, beatOffset: Number(body.beatOffsetSecs) || 0, bands: Array.isArray(body.peaks) ? { full: body.peaks, low: body.peaks, mid: body.peaks, high: body.peaks } : body.peaks }); } }).catch((reason: Error) => { if (active) setError(reason.message); }); return () => { active = false; }; }, [trackId]);
  useEffect(() => { if (!expanded) return; const previous = document.body.style.overflow; document.body.style.overflow = "hidden"; const close = (event: KeyboardEvent) => { if (event.key === "Escape" && !document.querySelector("dialog[open]")) setExpanded(false); }; window.addEventListener("keydown", close); return () => { document.body.style.overflow = previous; window.removeEventListener("keydown", close); }; }, [expanded]);
  const importedTempo = player.currentTrack?.id === trackId ? player.currentTrack.rekordbox?.bpm : null; const rawTempo = (player.currentTrack?.id === trackId ? player.currentTrack.performance?.bpm : null) || importedTempo || bpm || (analysis?.trackId === trackId ? analysis.bpm : 0) || 120; const arenaAttackTimes = useMemo(() => arenaAttacks(bands.low, bands.full, duration), [bands, duration]); const savedPerformance=player.currentTrack?.id===trackId?player.currentTrack.performance:undefined;
  const stageCues=analysis?.trackId===trackId ? analysis?.stageCues : null;
  const {bpm:tempo, anchor:beatOffset} = useMemo(() => {
    if (external || preparedBeat != null || savedPerformance?.bpm || importedBeat != null || importedTempo) {
      return { bpm:rawTempo, anchor:rawOffset };
    }
    return stageCues ?? fitShowGrid(arenaAttackTimes, rawTempo, rawOffset);
  }, [external,preparedBeat,savedPerformance?.bpm,importedBeat,importedTempo,arenaAttackTimes,rawTempo,rawOffset,stageCues]);
  const importedCues=player.currentTrack?.id===trackId?player.currentTrack.rekordbox?.cues:undefined;
  const arrangementMarkers=useMemo(()=>arrangementForTrack({songKey:trackId??undefined,songTitle:player.currentTrack?.title,songArtist:player.currentTrack?.artist??undefined,duration},songMarkers(savedPerformance?.hotCues,savedPerformance?.hotCueLabels,importedCues)),[trackId,player.currentTrack?.title,player.currentTrack?.artist,duration,savedPerformance,importedCues]);
  const arenaDropTimes = useMemo(() => {
    if (isHotShot({songKey:trackId??"",songTitle:player.currentTrack?.title,songArtist:player.currentTrack?.artist??"",duration})) return [...HOT_SHOT_DROPS];
    const manual=markedDrops[trackId??""]??[];
    const saved=arrangementMarkers.filter(marker=>marker.section==="Drop").map(marker=>marker.time);
    const explicit=[...manual,...saved];
    if(!explicit.length&&stageCues)explicit.push(...stageCues.drops);
    const inferred=explicit.length?[]:arenaDrops(bands.low,bands.full,duration,tempo);
    return showDropSchedule(inferred,explicit,tempo,beatOffset,duration,Math.min(.012,duration/Math.max(1,bands.low.length)));
  },[bands,duration,tempo,beatOffset,markedDrops,trackId,stageCues,arrangementMarkers,player.currentTrack?.title,player.currentTrack?.artist]);
  const holdPlan=useMemo(()=>planHolds(arenaDropTimes,bands,duration,tempo,arrangementMarkers),
    [arenaDropTimes,bands,duration,tempo,arrangementMarkers]);
  const songProgram=useMemo(()=>programSong(bands,duration,tempo,beatOffset,arenaDropTimes,trackId??"",arrangementMarkers),[bands,duration,tempo,beatOffset,arenaDropTimes,trackId,arrangementMarkers]);
  const currentFeatures = featuresAt(bands, progress, duration); const showBeat = Math.max(0, (external ? live.time : progress * duration) - beatOffset) * tempo / 60; const resolvedLayout: RigLayout = rigChoice === "auto" ? "truss" : rigChoice; const resolvedScreenLayout: ScreenLayout = screenChoice === "auto" ? "cinema" : screenChoice; const resolvedScreenContent: Exclude<ScreenContent, "auto"> = screenContent === "auto" ? "generative" : screenContent;
  useEffect(()=>{if(dropPreviewStartedAt===null || showLoop)return;const timeout=window.setTimeout(()=>setDropPreviewStartedAt(null),20000*60/Math.max(60,tempo));return()=>window.clearTimeout(timeout);},[dropPreviewStartedAt,showLoop,tempo,setDropPreviewStartedAt]);
  const [lightSpeed, setLightSpeed] = useState(1);
  const [showStyle,setShowStyle]=useState<ShowStyle>("club");
  const [lightDepth,setLightDepth]=useState(1);
  const [lightContrast,setLightContrast]=useState(.6);
  const [lightOptic,setLightOptic]=useState<LightOptic>("Music auto"),[beamZoom,setBeamZoom]=useState(1),[beamFocus,setBeamFocus]=useState(.65),[opticSpeed,setOpticSpeed]=useState(.6);
  const [smokeMode,setSmokeMode]=useState<SmokeMode>("drops"),[smokePower,setSmokePower]=useState(.65),[smokeHeight,setSmokeHeight]=useState(6.5),[smokeManualAt,setSmokeManualAt]=useState<number|null>(null);
  const [ceilingColor, setCeilingColor] = useState("#588dff");
  const [ceilingPattern, setCeilingPattern] = useState<CeilingPattern>("Music sync");
  const [automaticShow, setAutomaticShow] = useState(true);
  const [cueSheet, setCueSheet] = useState<{ trackId: string; cues: ArenaCue[] } | null>(null);
  const cueStorageKey = `vault-arena-cues:${trackId}`;
  const arenaCues = cueSheet?.trackId === trackId ? cueSheet.cues : EMPTY_CUES;
  useEffect(() => {
    if (!trackId) return;
    let cues: ArenaCue[] = [];
    try {
      const stored: unknown = JSON.parse(localStorage.getItem(cueStorageKey) ?? "[]");
      if (Array.isArray(stored)) cues = stored.filter((cue): cue is ArenaCue =>
        cue && Number.isFinite(cue.beat) && cue.beat >= 0 && (cue.look === "fan" || cue.look === "lattice"),
      ).sort((a, b) => a.beat - b.beat);
    } catch { /* Playback can continue when storage is unavailable. */ }
    const frame = requestAnimationFrame(() => setCueSheet({ trackId, cues }));
    return () => cancelAnimationFrame(frame);
  }, [cueStorageKey, trackId]);

  const [cueError, setCueError] = useState("");
  function saveArenaCues(cues: ArenaCue[]) {
    if (!trackId) return;
    setAutomaticShow(false);
    setCueSheet({ trackId, cues });
    try {
      localStorage.setItem(cueStorageKey, JSON.stringify(cues));
      setCueError("");
    } catch {
      setCueError("Cues are active but could not be saved in this browser.");
    }
  }

  const [displaySession, setDisplaySession] = useState<string | null>(null);
  const [displayError, setDisplayError] = useState("");
  const [nativeStage,setNativeStage]=useState<boolean|null>(null);
  useEffect(()=>{
    const update=()=>setNativeStage(window.wompStage?.running()??null);
    update();window.addEventListener("womp-output-change",update);
    return ()=>window.removeEventListener("womp-output-change",update);
  },[]);
  async function toggleNative() {
    try {
      setDisplayError("");
      await window.wompStage?.toggle();
    } catch { setDisplayError("Could not start the Godot stage. See Womp’s runtime log."); }
  }
  function selectDesign(original:boolean) {
    if(!original && nativeStage) void toggleNative();
    setOriginalLayout(original);
  }
  const [stageConnected, setStageConnected] = useState(false);
  const lastStageAck = useRef(0);
  const displayWindow = useRef<Window | null>(null);
  const stageCanvasRef = useRef<HTMLDivElement>(null);
  const displayChannel = useRef<BroadcastChannel | null>(null);
  const activeLook = patternOverride === null && zonePatterns.right === null
    ? SHOW_LOOKS.find((look) => look.top === zonePatterns.left && look.bottom === zonePatterns.floor)
    : undefined;
  function takeLook(look: ShowLook) {
    setLayer("all");
    setPatternOverride(null);
    setZonePatterns({ left: look.top, right: null, floor: look.bottom });
  }
  const flashLive = deskFlash && !blackout && master > 0;
  useEffect(() => {
    if(!playing || previewStart===null)return;
    const clear=window.setTimeout(()=>setDropPreviewStartedAt(null),0);
    return ()=>window.clearTimeout(clear);
  },[playing,previewStart,setDropPreviewStartedAt]);
  const touring=tourStep!==null && dropPreviewStartedAt!==null;
  useEffect(()=>{
    if(!touring || dropPreviewStartedAt===null)return;
    const length=64*60000/Math.max(60,tempo);
    const update=()=>setTourStep(Math.max(0,Math.floor((Date.now()-dropPreviewStartedAt)/length)));
    const timer=window.setInterval(update,160);
    return ()=>window.clearInterval(timer);
  },[touring,dropPreviewStartedAt,tempo]);
  const tour=touring?tourLooks[tourStep%tourLooks.length]:null;
  const display: StageDisplay = { preset, renderQuality, scene: { scanMode,originalLayout,previewIndex,showLoop,trippyMotif,brandEvery,fossilLift,fossilDimmer,fanGain,songKey:trackId??(external?"external":"preview"),songTitle:player.currentTrack?.title??"",songArtist:player.currentTrack?.artist??"",adaptiveWildness,adaptivePalette,lightOptic,beamZoom,beamFocus,opticSpeed,smokeMode,smokePower:smokePower*master,smokeHeight,smokeManualAt,dropVfxBank,directedVisuals: screenContent === "auto",laserTimeline,laserPreview,showStyle,lightDepth,lightContrast, scannerProfile,dropSway,realisticLasers, bands, progress, duration, timelineTime: external ? live.time : progress * duration, playing: (playing || dropPreviewStartedAt!==null) && !reducedMotion, dropPreviewStartedAt, bpm: tempo, beatOffset, spread, intensity: intensity * master * laserGain, lighting: lighting * master, haze, ledPower: ledPower * master, motion: motionAmount, density: fixtureDensity, rhythmStyle, patternOverride, blackout: blackout || master === 0, layout: resolvedLayout, screenLayout: resolvedScreenLayout, screenContent: resolvedScreenContent, selectedVj, layer, laserColors, lightColors, beamWidth, beamShape, stagePreset, floorPattern, floorPower, floorDepth, lightMovement, lightSpeed, zonePatterns, arenaCues: automaticShow ? EMPTY_CUES : arenaCues, arenaDropTimes, arenaAttackTimes, ceilingColor, ceilingPattern, playbackSample: null, timingTrim, deskFlash: flashLive, laserSpeed, songProgram, videoFit, ambient: ambient * master, laserRelease, exposure, fogDensity, floorSpill, bloom, visualSpeed, visualFreeze, visualSaturation, visualMirror, studioLook, visualDropAuto,visualFadeBeats,dropBars, holdPlan, dropPunch, linkScreens, visualBars, mapping: mapping * master, mappingMode, mappingScale, mappingSpeed, eyesOnly } };
  // Override the preview only. Stopping the tour or starting music restores the desk.
  if(tour && tourStep!==null){
    const look=tour.choice;
    const studio=look.kind==="studio";
    Object.assign(display.scene,{
      stagePreset:STAGE_CHOICES[(tourStep+2)%STAGE_CHOICES.length],originalLayout:false,
      screenContent:"generative",directedVisuals:!studio,dropVfxBank:"trippy",
      trippyMotif:look.kind==="motif"?look.index:-1,studioLook:studio?look.index:-1,
      visualDropAuto:false,visualFreeze:false,layer:"all",laserRelease:laserRelease==="off"?"off":"arrangement",
    });
  }
  const latestDisplay = useRef(display);
  const { samplePlayback } = player;
  const inlineSample = useRef<PlaybackSample | null>(null);

  useEffect(() => {
    const playbackSample = samplePlayback();
    inlineSample.current = playbackSample;
    latestDisplay.current = display;

  });

  useEffect(() => {
    if (!displaySession) return;
    const channel = new BroadcastChannel(`vault-stage-${displaySession}`);
    displayChannel.current = channel;
    let previous: StageDisplay | null = null;
    const publish = (force = false) => {
      const current = latestDisplay.current;
      const sample = samplePlayback();
      const dynamic = new Set(["progress", "timelineTime", "playing", "playbackSample"]);
      const changed = force || !previous || previous.preset !== current.preset || previous.renderQuality !== current.renderQuality || Object.keys(current.scene).some(key => !dynamic.has(key) && (current.scene as unknown as Record<string, unknown>)[key] !== (previous!.scene as unknown as Record<string, unknown>)[key]);
      channel.postMessage(changed ? { ...current, scene: { ...current.scene, playbackSample: sample } } : { type: "tick", scene: { progress: current.scene.progress, timelineTime: current.scene.timelineTime, playing: current.scene.playing, playbackSample: sample } });
      previous = current;
    };
    channel.onmessage = ({ data }) => { if (data === "ready") { lastStageAck.current = Date.now(); publish(true); } else if (data?.type === "stage-alive") lastStageAck.current = Date.now(); };
    publish();
    const heartbeat = window.setInterval(() => {
      if (displayWindow.current?.closed) setDisplaySession(null);
      else { setStageConnected(Date.now() - lastStageAck.current < 3000); publish(); }
    }, 33);
    return () => {
      window.clearInterval(heartbeat);
      channel.postMessage(null);
      channel.close();
      displayChannel.current = null;
    };
  }, [displaySession, samplePlayback]);

  function openStageDisplay() {
    if (displayWindow.current && !displayWindow.current.closed) {
      displayWindow.current.focus();
      return;
    }
    if (typeof BroadcastChannel === "undefined") {
      setDisplayError("This browser does not support a separate stage display.");
      return;
    }
    const id = crypto.randomUUID();
    const tab = window.open(`/stage-display?session=${id}`, "_blank");
    if (!tab) {
      setDisplayError("Allow pop-ups for .womp to open the stage display.");
      return;
    }

    displayWindow.current = tab;
    setDisplayError("");
    lastStageAck.current = 0; setStageConnected(false); setDisplaySession(id);
  }

  const livePatterns = ARENA_PATTERNS;
  const liveShape = shapeTarget !== "both" ? zonePatterns[shapeTarget]
    : zonePatterns.left === null && zonePatterns.floor === null ? patternOverride
    : (zonePatterns.left ?? patternOverride) === (zonePatterns.floor ?? patternOverride) ? zonePatterns.left ?? patternOverride : undefined;
  function changeLaserStyle(pattern: number | null) {
    setLaserPreview(null);
    if (shapeTarget !== "both") setZonePatterns((current) => ({ ...current, [shapeTarget]: pattern }));
    else { setPatternOverride(pattern); setZonePatterns({ left: null, right: null, floor: null }); }
  }
  const liveVisual = screenContent==="auto"&&["trippy","adaptive","ketamind"].includes(dropVfxBank)?"trippy":screenContent === "vj-pack" && selectedVj ? selectedVj : screenContent;
  function changeVisual(value: string) {
    setVisualDropAuto(false);
    if (value === "adaptive" || value === "ketamind" || value === "trippy" || isRetiredVfx({src:value})) {
      setDropVfxBank("trippy");
      setScreenContent("auto");
      setSelectedVj(null);
      setVisualFreeze(false);
      if (!playing) setDropPreviewStartedAt(Date.now(),true);
      return;
    }
    setDropPreviewStartedAt(null);
    if (value === "auto") setDropVfxBank("mix");
    const loop = availableVfx.find((item) => item.src === value);
    setSelectedVj(loop?.src ?? null);
    setScreenContent(loop ? "vj-pack" : value as ScreenContent);
  }
  function stepVisual(direction: number) {
    const index = availableVfx.findIndex((loop) => loop.src === liveVisual);
    changeVisual(availableVfx[(index < 0 ? (direction > 0 ? 0 : availableVfx.length - 1) : index + direction + availableVfx.length) % availableVfx.length].src);
  }
  const mappingControls = <fieldset className="desk-show-actions desk-mapping"><legend>PROJECTION MAPPING</legend>
    <div className="desk-inline"><button className="desk-pad" aria-pressed={mapping>0} onClick={()=>setMapping(mapping>0?0:.55)}>{mapping>0?"Mapping on":"Mapping off"}</button><button className="desk-pad" onClick={()=>{setMapping(.55);setMappingMode(6);setMappingScale(.8);setMappingSpeed(.7);setAmbient(.07);}}>Trip preset</button><button className="desk-pad" aria-pressed={dropPreviewStartedAt!==null} disabled={playing} onClick={()=>setDropPreviewStartedAt(dropPreviewStartedAt===null?Date.now():null)}>{dropPreviewStartedAt===null?"Preview drop":"Stop preview"}</button></div>
    <label className="desk-select">Surface pattern<select aria-label="Projection pattern" value={mappingMode} onChange={event=>setMappingMode(Number(event.target.value))}>{["Ripple contours","Liquid interference","Kaleidoscope","Woven ribbons","Hyperspace spiral","Chromatic cells","Fractal inversion","Prismatic mandala"].map((name,index)=><option key={name} value={index}>{name}</option>)}</select></label>
    <div className="desk-inline"><DeskFader label="Mapping brightness" value={mapping} onChange={setMapping}/><DeskFader label="Mapping speed" value={mappingSpeed} min={0} max={2} onChange={setMappingSpeed}/><DeskFader label="Mapping scale" value={mappingScale} min={.2} max={3} onChange={setMappingScale}/></div>
    <small className="desk-hint">Animated projection on venue walls. Finger Club also maps both characters.</small>
  </fieldset>;
  const visualLooks = <StudioLookBrowser selected={studioLook} auto={visualDropAuto} fadeBeats={visualFadeBeats} onFade={setVisualFadeBeats} onAuto={()=>{setVisualDropAuto(!visualDropAuto);setScreenContent("generative");}} onSelect={look=>{setVisualDropAuto(false);setStudioLook(look);setScreenContent("generative");}}/>;
  const previewing=dropPreviewStartedAt!==null;
  const applyStagePreset = (choice: StagePreset) => {
    setTourStep(null);
    const stage=STAGE_PRESETS[choice];
    setStagePreset(choice);setRigChoice(stage.rig);setScreenChoice(stage.screens);setEyesOnly(false);
  };
  function runAutomaticShow(rocks=false) {
    if(rocks){
      applyStagePreset("panorama");setPreset("arena");setAdaptiveWildness(1);
      setSpread(.68);setMotionAmount(1);setHaze(.42);setAmbient(.045);setFloorSpill(.31);setShowStyle("club");
    }
    setDropBars(0);selectDesign(false);setVideoFit("fit");setLightOptic("Music auto");setSmokeMode("drops");setBeamShape("straight");
    setAutomaticShow(true);setLaserPreview(null);setPatternOverride(null);setZonePatterns({left:null,right:null,floor:null});
    setDropVfxBank("trippy");setLaserColors([]);setLightColors([]);setScreenContent("auto");setSelectedVj(null);setStudioLook(-1);setVisualDropAuto(false);
    setVisualFreeze(false);setVisualSpeed(1);setVisualMirror(false);setVisualSaturation(1);setCeilingPattern("Music sync");
    setLaserSpeed(.35);setScannerProfile("build");setDropSway(.8);setDropPunch(.6);setLightMovement(1.1);
    setMaster(1);setLaserGain(1.65);setFanGain(1.5);setIntensity(.82);setLighting(rocks?.62:.76);setLedPower(rocks?.94:.86);setFixtureDensity(1);setRealisticLasers(true);
    setLaserRelease(rocks?"arrangement":"drops");setLightSpeed(1);setLayer("all");setEyesOnly(false);setTrippyMotif(rocks?ROCKS_AUTO:-1);setDropPreviewStartedAt(null);
    if (!displaySession && !consoleOpen) stageCanvasRef.current?.scrollIntoView({block:"nearest"});
  }
  function startInfinite(){
    runAutomaticShow(true);
    setRenderQuality("native");
    setTrippyMotif(INFINITE_AUTO);
    if(!playing)setDropPreviewStartedAt(Date.now(),true);
    if(!displaySession)openStageDisplay();
  }
  function chooseMotif(id:number) {
    if(id===INFINITE_AUTO){startInfinite();return;}
    if(isMirage(id)||isRocks(id))selectDesign(false);
    setTourStep(null);
    setTrippyMotif(id);setScreenContent("auto");setDropVfxBank("trippy");setSelectedVj(null);setVisualFreeze(false);
  }
  const [archiveClip,setArchiveClip]=useState<VfxClip|null>(null);
  const activeVisual=liveVisual==="trippy"?"motif:"+trippyMotif:screenContent==="generative"&&!visualDropAuto?"studio:"+studioLook:liveVisual;
  const visualLabel=visualName(activeVisual,availableVfx,archiveClip);
  function chooseVisual(item:VisualChoice){
    setTourStep(null);
    setVisualFreeze(false);
    if(item.kind==="motif"){
      if(item.index===INFINITE_AUTO){startInfinite();return;}
      chooseMotif(item.index);
    }else if(item.kind==="studio"){
      setVisualDropAuto(false);setStudioLook(item.index);setScreenContent("generative");setSelectedVj(null);
    }else if(item.kind==="clip"){
      setArchiveClip(item.archive?item.clip:null);
      setSelectedVj(item.clip.src);setScreenContent("vj-pack");setVisualDropAuto(false);
    }else{
      setDropVfxBank("mix");setScreenContent("auto");setSelectedVj(null);setVisualDropAuto(true);
    }
    if(!playing && !previewing)setDropPreviewStartedAt(Date.now(),true);
  }
  const rocksOptions=<><optgroup label="Mirage">
    <option value={INFINITE_AUTO}>Infinite Auto</option>
    <option value={MIRAGE_AUTO}>Mirage · Auto</option>
    {MIRAGE.map(({title},i)=><option key={title} value={MIRAGE_AUTO+1+i}>{title}</option>)}
  </optgroup><optgroup label="Red Rocks">
    <option value={ROCKS_AUTO}>Red Rocks · Auto</option>
    {ROCKS_LOOKS.map(({name},i)=><option key={name} value={ROCKS_AUTO+1+i}>RR · {name}</option>)}
    {ROCKS_SCULPTURES.map((name,i)=><option key={name} value={ROCKS_ALT+i}>RR · {name}</option>)}
  </optgroup></>;
  const visualControls = <div className="desk-show-actions">
    <button className="desk-pad" aria-pressed={screenContent==="auto"} onClick={()=>{setScreenContent(screenContent==="auto"?"generative":"auto");setSelectedVj(null);}}>Follow song visuals</button><label className="desk-select">Show bank<select aria-label="Auto drop bank" value={dropVfxBank} onChange={event=>{setDropVfxBank(event.target.value as DropVfxBank);setScreenContent("auto");setSelectedVj(null);}}><option value="mix">Curated mix</option><option value="trippy">KETAMIND continuous show</option></select></label>{dropVfxBank==="trippy"&&<><label className="desk-select">Trippy loop<select aria-label="Trippy loop motif" value={trippyMotif} onChange={event=>chooseMotif(Number(event.target.value))}><option value={-1}>Follow musical sections</option>{rocksOptions}{[...TRIPPY_LOOPS,...CONCERT_LOOKS].map((name,index)=><option key={name} value={index}>{name}</option>)}</select></label><label className="desk-select">KETAMIND reveal<select aria-label="KETAMIND drop accents" value={brandEvery} onChange={event=>setBrandEvery(Number(event.target.value))}><option value={0}>No logo accents</option><option value={1}>Every drop</option><option value={2}>Every second drop</option><option value={4}>Every fourth drop</option></select></label></>}{dropVfxBank==="adaptive"&&<><DeskFader label="Wonky depth" value={adaptiveWildness} min={.2} max={1.5} onChange={setAdaptiveWildness}/><label className="desk-select">Trip palette<select aria-label="Trip palette" value={adaptivePalette} onChange={event=>setAdaptivePalette(event.target.value as MenageriePalette)}><option value="ink">Hypnotic ink</option><option value="acid">Acid lime / pink</option><option value="solar">Solar orange / cyan</option></select></label><small className="desk-hint">Clean KETAMIND forms · bass shapes the movement · sections guide the show.</small></>}<small className="desk-hint">Connected show follows musical sections and carries its motion across songs. Trippy loops and held clips remain selectable.</small>
    <div className="desk-inline"><DeskFader label="VFX speed" value={visualSpeed} min={.25} max={2} onChange={setVisualSpeed}/><DeskFader label="Saturation" value={visualSaturation} max={2} onChange={setVisualSaturation}/></div>
    <div className="desk-inline"><button className="desk-pad" aria-pressed={visualFreeze} onClick={()=>setVisualFreeze(!visualFreeze)}>Freeze VFX</button><button className="desk-pad" aria-pressed={visualMirror} onClick={()=>setVisualMirror(!visualMirror)}>Mirror VFX</button>{originalLayout && <button className="desk-pad" aria-pressed={linkScreens} onClick={()=>setLinkScreens(!linkScreens)}>Link auto walls</button>}</div><label className="desk-select">Auto clip change<select aria-label="Auto clip change bars" value={visualBars} onChange={event=>setVisualBars(Number(event.target.value))}>{[4,8,16].map(bars=><option key={bars} value={bars}>{bars} bars</option>)}</select></label>

    {originalLayout && mappingControls}
    <VfxImport onImport={clip=>{if(isRetiredVfx(clip))return;setImportedVfx(current=>[clip,...current.filter(item=>item.id!==clip.id)]);setSelectedVj(clip.src);setScreenContent("vj-pack");}}/>
  </div>;
  const fossilControls=originalLayout&&stagePreset==="festival"?<fieldset className="desk-show-actions"><legend>Fossil scenery</legend><DeskFader label="Fossil height" unit="m" value={fossilLift} min={-3} max={2} step={.05} onChange={setFossilLift}/><DeskFader label="Fossil dimmer" value={fossilDimmer} onChange={setFossilDimmer}/><button className="desk-pad" onClick={()=>{setFossilLift(0);setFossilDimmer(.45);}}>Reset scenery</button></fieldset>:null;
  const beamControls=<div className="desk-inline">{(isRocks(trippyMotif)||isMirage(trippyMotif)) && !originalLayout && <DeskFader label="Wonk" value={adaptiveWildness} min={0} max={1} onChange={setAdaptiveWildness}/>}<DeskFader label="Laser brilliance" unit="×" value={laserGain} min={.5} max={3} onChange={setLaserGain}/><DeskFader label="Fan beam brilliance" unit="×" value={fanGain} min={.5} max={3} onChange={setFanGain}/></div>;
  const qualityControl = <label className="desk-select">Render quality<select aria-label="Render quality" value={renderQuality} onChange={event=>setRenderQuality(event.target.value as RenderQuality)}><option value="balanced">Balanced / fastest</option><option value="crisp">Crisp / bloom</option><option value="ultra">Ultra / high resolution</option><option value="native">Stage only / native up to 4K</option></select></label>;
  const atmosphereControls = <div className="desk-show-actions">{fossilControls}{beamControls}
    {qualityControl}
    <DeskFader label="Exposure" value={exposure} min={.4} max={1.8} onChange={setExposure}/><DeskFader label="Air depth" value={fogDensity} min={.003} max={.04} step={.001} onChange={setFogDensity}/><DeskFader label="Floor bounce" value={floorSpill} onChange={setFloorSpill}/><DeskFader label="Bloom" value={bloom} max={1.2} onChange={setBloom}/>
    <div className="desk-inline"><button className="desk-pad" onClick={()=>{setExposure(.85);setAmbient(.06);setFogDensity(.016);setFloorSpill(.3);setBloom(.25);}}>Club realism</button><button className="desk-pad" onClick={()=>{setExposure(1.1);setAmbient(.12);setFogDensity(.009);setFloorSpill(.5);setBloom(.5);}}>Arena clarity</button></div>
    <small className="desk-hint">Bloom appears in Crisp and Ultra. Air depth controls distance haze; Haze controls fixture beams.</small>
  </div>;
  const performanceControls=<><label className="desk-select">Performance style<select aria-label="Performance style" value={showStyle} onChange={event=>{setShowStyle(event.target.value as ShowStyle);setPatternOverride(null);setZonePatterns({left:null,right:null,floor:null});setCeilingPattern("Music sync");}}><option value="cinematic">Cinematic · long holds</option><option value="club">Club · phrase choreography</option><option value="peak">Peak · stronger accents</option></select></label><div className="desk-inline"><DeskFader label="Lighting depth" value={lightDepth} min={.2} max={1.8} onChange={setLightDepth}/><DeskFader label="Show contrast" value={lightContrast} onChange={setLightContrast}/></div><small className="desk-hint">In Concert, changing venues keeps the same beam paths. Music sync changes the movement every bar during a drop.</small></>;
  const releaseControls = <div className="desk-show-actions">
    {originalLayout && stagePreset === "fingerclub" && <button className="desk-pad" aria-pressed={eyesOnly} onClick={()=>setEyesOnly(!eyesOnly)}>{eyesOnly?"Eye lasers only":"Full 22-projector rig"}</button>}
    <div className="desk-inline"><button className="desk-pad" onClick={()=>setTimingTrim(value=>Math.max(-.5,value-.02))}>Hit earlier · 20 ms</button><button className="desk-pad" onClick={()=>setTimingTrim(value=>Math.min(.5,value+.02))}>Hit later · 20 ms</button><button className="desk-pad" onClick={()=>setTimingTrim(0)}>Reset sync</button></div><small className="desk-hint">Timing: {Math.round(timingTrim*1000)} ms · negative leads / positive delays</small>
    {trackId&&<div className="desk-inline"><button className="desk-pad" onClick={()=>{const at=player.samplePlayback().time;saveDropMarks({...markedDrops,[trackId]:[...(markedDrops[trackId]??[]).filter(mark=>Math.abs(mark-at)>.6),at].sort((a,b)=>a-b)});}}>Mark drop at playhead</button><button className="desk-pad" disabled={!markedDrops[trackId]?.length} onClick={()=>saveDropMarks({...markedDrops,[trackId]:[]})}>Clear marked drops</button></div>}
    <label className="desk-select">Laser release<select aria-label="Laser release" value={laserRelease} onChange={event => setLaserRelease(event.target.value as LaserRelease)}><option value="drops">Drops only</option><option value="arrangement">Follow song</option><option value="open">Always on / manual</option><option value="off">Lasers off</option></select></label>
    <div className="desk-inline"><label className="desk-select">Drop hold<select aria-label="Laser drop hold bars" value={dropBars} onChange={event=>setDropBars(Number(event.target.value))}><option value={0}>Auto · phrase</option>{[1,2,4,8,16].map(bars=><option key={bars} value={bars}>{bars} bars</option>)}</select></label><DeskFader label="Drop punch" value={dropPunch} max={1} onChange={setDropPunch}/></div><div className="desk-inline" aria-label="Scanner speed presets">{([[.15,"Slow"],[.35,"Flow"],[.65,"Drive"],[1,"Peak"]] as const).map(([value,label]) => <button key={label} className="desk-pad" aria-pressed={laserSpeed === value} onClick={() => setLaserSpeed(value)}>{label}</button>)}</div>
    <div className="desk-inline"><DeskFader label="Ambient room" value={ambient} onChange={setAmbient} /><DeskFader label="Rig density" value={fixtureDensity} min={.15} onChange={setFixtureDensity} /></div>
    <div className="desk-inline"><button className="desk-pad" onClick={() => { setAmbient(.04); setLighting(.45); setHaze(.4); }}>Dark room</button><button className="desk-pad" aria-pressed={dropPreviewStartedAt!==null} disabled={playing} onClick={()=>setDropPreviewStartedAt(dropPreviewStartedAt===null?Date.now():null)}>{dropPreviewStartedAt===null?"Preview drop · no song needed":"Stop drop preview"}</button><button className="desk-pad" disabled={external || !arenaDropTimes.some(at => at > progress * duration + .25)} onClick={() => { const at = arenaDropTimes.find(at => at > progress * duration + .25); if (at !== undefined) player.seek(Math.max(0, at - 4)); }}>Preview next drop</button></div>
    <small className="desk-hint">Auto follows the bass through short fills and releases on a breakdown. Choose a bar count for a fixed hold.</small><small className="desk-hint">{dropPreviewStartedAt!==null ? "Silent preview · 4-beat build → 4-bar drop. Music transport stays in place." : laserRelease === "drops" ? arenaDropTimes.length ? "Armed · lasers release on the drop. Builds stay lighting only." : "Waiting for analyzed drops · use Always on for manual operation." : laserRelease === "off" ? "Laser output muted. Hold flash overrides release; blackout always wins." : laserRelease === "arrangement" ? "Following song · arranged builds, phrase holds and drop reveals. Shape selection keeps this mode." : "Manual release · pattern and speed remain under your control."}</small>
  </div>;
  const [logoIndex,setLogoIndex]=useState(0);
  const onLook=useCallback((index:number)=>{
    if(index!==logoIndex)setLogoIndex(index);
  },[logoIndex]);
  const chapter=infiniteAt(logoIndex*MIRAGE_BEATS);
  const [mixOpen,setMixOpen]=useState(false);
  useEffect(()=>{
    if(!consoleOpen)return;
    const close=(e:KeyboardEvent)=>{if(e.key==="Escape"){setConsoleOpen(false);requestAnimationFrame(()=>consoleToggle.current?.focus());}};
    window.addEventListener("keydown",close);
    return ()=>window.removeEventListener("keydown",close);
  },[consoleOpen,displaySession]);
  const elapsed=external ? live.time : progress*duration;
  const nextHit=arenaDropTimes.find(t=>t>elapsed+.05);
  const dropping=activeDropAt(elapsed,tempo,arenaDropTimes,dropBars||holdAt(elapsed,arenaDropTimes,holdPlan))!==undefined;

  const status=blackout?"Blackout":master===0?"Output muted":tour?"Stage tour":previewing?showLoop?"Long reel":"Silent preview":system.enabled?(playing?(system.automatic?(system.locked?"Beat locked":"Finding beat…"):"Manual tempo"):"No signal"):live.enabled?(playing?"Live deck":"Waiting for deck"):dropping?(playing?"Drop active":"Paused on drop"):
    nextHit!==undefined?`Next drop in ${Math.ceil(nextHit-elapsed)}s`:arenaDropTimes.length?"Last drop passed":trackId?"No drops mapped":"Select a track";
  const previewDrop=()=>{if(!playing || previewing)setDropPreviewStartedAt(previewing?null:Date.now());};
  const quickFaders=[
    ["Lasers",intensity,setIntensity,1.25],["Lights",lighting,setLighting,1],["Wall",ledPower,setLedPower,1],
    ["Haze",haze,setHaze,1],["Spread",spread,setSpread,1],["Drop punch",dropPunch,setDropPunch,1]
  ] as const;
  return <section data-source={system.enabled?"mac":live.enabled?"deck":"library"} className={`stage-desk ${expanded ? "stage-expanded fixed inset-0 z-[100] flex flex-col overflow-hidden rounded-none" : "stage-inline overflow-clip rounded-xl"} border border-white/10 bg-[#020405] shadow-[0_30px_100px_rgba(0,0,0,.5)]`}>
    <NativeStageFeed scene={{...display.scene,getPlayback:samplePlayback}} camera={preset}/>
    {!external && (expanded||consoleOpen) && <div className="stage-sticky-transport"><StagePlaybackBar/></div>}
    {!consoleOpen && <div className="stage-head">
      <div className="stage-titlebar">
        <h1><AudioLines size={20}/>Visuals &amp; lighting</h1>
        <span className="stage-connection" data-on={!!displaySession && stageConnected && !blackout} role="status">
          {blackout?"Blackout":master===0?"Muted":displaySession?(stageConnected?"On stage":"Connecting…"):"Preview"}
        </span>
        <div className="stage-actions">
          <VisualLibrary clips={availableVfx} active={tour?.id??activeVisual} onChoose={chooseVisual} onStage={!!displaySession}
            onTour={!playing&&!nativeStage?()=>{setDropPreviewStartedAt(Date.now()-24*60000/Math.max(60,tempo),true);setTourStep(0);}:undefined}/>
          <button className="show-native" aria-label={displaySession?"Close stage window":"Open stage window"} aria-pressed={!!displaySession} onClick={()=>{
          if(displaySession){displayWindow.current?.close();displayWindow.current=null;setDisplaySession(null);}
          else openStageDisplay();
        }}><Monitor size={16}/>{displaySession?"Close output":"Open stage"}</button>
          <button className="show-black" aria-pressed={blackout} onClick={()=>setBlackout(!blackout)}><Power size={15}/>{blackout?"Restore output":"Blackout"}</button>
          <button aria-label={expanded?"Collapse":"Expand"} title={expanded?"Collapse":"Expand"} onClick={()=>setExpanded(!expanded)}>{expanded?<Minimize2 size={16}/>:<Maximize2 size={16}/>}</button>
        </div>
      </div>
      <div className="stage-source">
        <LiveInputControls live={live} system={system}/>
        {!external && <>
          <div className="source-summary">{player.currentTrack?<><strong>{player.currentTrack.title}</strong><span>{player.currentTrack.artist}</span></>:"Choose a track or preview a drop"}</div>
          {onBrowse && <button onClick={()=>{setExpanded(false);onBrowse()}}><Music2 size={15}/>Browse tracks</button>}
        </>}
      </div>
      {displayError && <p role="alert">{displayError}</p>}
    </div>}
    <div ref={stageCanvasRef} className={`stage-canvas relative flex-1 min-h-0 bg-[radial-gradient(circle_at_50%_15%,rgba(23,57,52,.18),transparent_45%),#010203]`}>
      {visible && !consoleOpen && <StageCanvas {...display} onLook={onLook} preview={!!displaySession && stageConnected} inlineSample={inlineSample} getPlayback={samplePlayback} />}
      <div className="stage-readout">
        <ScanLine size={14} className="text-emerald-300"/>{tour?.title || visualLabel || VENUE_SCORES[STAGE_CHOICES.indexOf(stagePreset)][0]}{!tour&&activeVisual==="motif:"+INFINITE_AUTO&&<span>{chapter.chapter+1}/{INFINITE_COUNT} · {chapter.mirage>=0?MIRAGE[chapter.mirage].title:LOGO_LOOKS[chapter.logo]}</span>}{!tour&&activeVisual==="motif:"+MIRAGE_AUTO&&<span>{logoIndex%MIRAGE.length+1}/{MIRAGE.length} · {MIRAGE[logoIndex%MIRAGE.length].title}</span>}{!tour&&activeVisual==="motif:"+NEON_AUTO&&logoIndex>=NEON_OFFSET&&<span>{logoIndex-NEON_OFFSET+1}/{LOGO_LOOKS.length-NEON_OFFSET} · {LOGO_LOOKS[logoIndex]}</span>}{!tour&&activeVisual==="motif:"+LOGO_AUTO&&<span>{logoIndex+1}/{LOGO_LOOKS.length} · {LOGO_LOOKS[logoIndex]}</span>}<span>{status}</span>{(trackId||external||previewing)&&!(system.enabled&&system.automatic&&!system.locked)&&<span>{Math.round(tempo)} BPM</span>}
      </div>
    </div>
    {!consoleOpen && <div className="show-strip">
      <div className="show-line show-scenes">
        <label><span><PanelsTopLeft size={14}/>Venue</span><select aria-label="Preview venue" value={display.scene.stagePreset} onChange={e=>applyStagePreset(e.target.value as StagePreset)}>
          {STAGE_CHOICES.map(key=><option key={key} value={key}>{STAGE_PRESETS[key].label}</option>)}
        </select></label>
        <label><span><Radio size={14}/>Lasers</span><select aria-label="Lasers" value={laserRelease} onChange={e=>setLaserRelease(e.target.value as LaserRelease)}>
          <option value="drops">Drops only</option><option value="arrangement">Follow song</option><option value="open">Always on</option><option value="off">Off</option>
        </select></label>
        <label><span><Zap size={14}/>Laser shape</span><select aria-label="Laser shape" value={scanMode} onChange={e=>setScanMode(e.target.value as ScanMode)}>
          <option value="auto">Music sync</option><option value="fans">Fan sheets</option><option value="rays">Rays only</option>
        </select></label>
        <label><span><Orbit size={14}/>Visuals</span><select aria-label="Visuals" value={tour?(tour.choice.kind==="motif"?tour.choice.index:-2):screenContent==="auto" && dropVfxBank==="trippy"?trippyMotif:-2} onChange={e=>{
          chooseMotif(Number(e.target.value));
        }}>
          <option value={-2} disabled>{tour?.title || visualLabel || "Custom mix"}</option><option value={-1}>Auto · song sync</option>
          {rocksOptions}
          <optgroup label="Ketamind · Live logos"><option value={LOGO_AUTO}>Ketamind · Auto</option><option value={NEON_AUTO}>Neon Wilds · Auto</option>{LOGO_LOOKS.map((name,i)=><option key={name} value={logoId(i)}>{name}</option>)}</optgroup>
          <optgroup label="Concert artwork">{CONCERT_LOOKS.map((name,i)=><option key={name} value={i+TRIPPY_LOOPS.length}>{name}</option>)}</optgroup>
          <optgroup label="Original loops">{TRIPPY_LOOPS.map((name,i)=><option key={name} value={i}>{name}</option>)}</optgroup>
        </select></label>
        <label><span><Camera size={14}/>Camera</span><select aria-label="Camera view" value={preset} onChange={e=>setPreset(e.target.value as CameraPreset)}>{STAGE_CAMERAS.map(view=><option key={view.value} value={view.value}>{view.label}</option>)}</select></label>
      </div>
      <div className="show-line show-tools">
        <button className="infinite-trigger" aria-pressed={activeVisual==="motif:"+INFINITE_AUTO} title="Red Rocks · 24 Ketamind identities + 8 Mirage sculptures · native up to 4K" onClick={startInfinite}><Orbit size={16}/>Infinite Auto</button>
        <button className="rocks-trigger" data-active={liveVisual==="trippy" && isRocks(trippyMotif) && !originalLayout} title="Panorama · 3D wall · Follow song" onClick={()=>runAutomaticShow(true)}><Mountain size={16}/>Red Rocks 3D</button>
        <label>Master<input aria-label="Quick master output" type="range" min={0} max={1} step={.01} value={master} onChange={e=>setMaster(+e.target.value)}/><output>{Math.round(master*100)}%</output></label>
        {liveVisual==="trippy" && (isRocks(trippyMotif)||isMirage(trippyMotif)) && !originalLayout &&
          <label>Wonk<input aria-label="Wonk" type="range" min={0} max={1} step={.01} value={adaptiveWildness} onChange={e=>setAdaptiveWildness(+e.target.value)}/><output>{Math.round(adaptiveWildness*100)}%</output></label>}
        {!playing && !previewing && <button title="Continuous silent Red Rocks show. Music takes over when it starts." onClick={()=>{runAutomaticShow(true);setDropPreviewStartedAt(Date.now(),true);}}>Long reel</button>}
        {(!playing || previewing) && <button onClick={previewDrop} disabled={playing&&!previewing} title="Pause playback to preview a silent build and drop" aria-pressed={previewing}>{tour?"Stop tour":previewing?showLoop?"Stop reel":"Stop preview":"Preview drop"}</button>}
        {!external && trackId && arenaDropTimes.length>0 && <label className="cue-jump"><select aria-label="Jump to" disabled={previewing} value="" onChange={e=>{if(e.target.value)player.seek(Number(e.target.value))}}>
          <option value="" disabled>Jump to…</option><option value="0">Intro</option>
          {arenaDropTimes.map((time,i)=><optgroup key={i} label={"Drop "+(i+1)}>
            <option value={Math.max(0,time-1920/tempo)}>8 bars before {i+1}</option>
            <option value={time}>Drop {i+1}</option>
          </optgroup>)}
        </select></label>}
        {!external && nextHit!==undefined && <button disabled={nextHit===undefined||previewing} title="Seek to four beats before the next drop" onClick={()=>nextHit!==undefined && player.seek(Math.max(0,nextHit-240/tempo))}>Next drop</button>}
        <button className="mix-toggle" aria-expanded={mixOpen} onClick={()=>setMixOpen(!mixOpen)}><SlidersHorizontal size={15}/>{mixOpen?"Hide mix":"Mix & camera"}</button>
      </div>
      {mixOpen && <div className="show-mix">
        <div className="show-levels">{quickFaders.map(([name,value,setValue,max])=><label key={name}>{name}<input type="range" min="0" step=".01" max={max} value={value} onChange={e=>setValue(+e.target.value)}/><output>{Math.round(value*100)}%</output></label>)}</div>
        <div className="show-line">
          <label>Beam weight · {beamWidth.toFixed(2)}×<input aria-label="Beam weight" type="range" min=".3" step=".05" max="4" value={beamWidth} onChange={e=>setBeamWidth(+e.target.value)}/></label><label>Laser hold<select value={dropBars} onChange={e=>setDropBars(+e.target.value)}><option value={0}>Auto · phrase</option>{[1,2,4,8,16].map(n=><option key={n} value={n}>{n} {n===1?"bar":"bars"}</option>)}</select></label>
          <button onClick={()=>runAutomaticShow()}>Auto show</button>
          <button ref={consoleToggle} onClick={()=>setConsoleOpen(true)}>Advanced</button>
          {qualityControl}
          <label>Stage design<select aria-label="Stage design" value={originalLayout?"original":"concert"} onChange={e=>selectDesign(e.target.value==="original")}>
            <option value="concert">Concert · Godot set</option><option value="original">Original layout</option>
          </select></label>
        </div>
        {displaySession && <button onClick={openStageDisplay}><ExternalLink size={14}/>{stageConnected?"Focus stage window":"Connecting…"}</button>}
        {(originalLayout||nativeStage)&&nativeStage!==null&&<button aria-pressed={nativeStage} onClick={()=>void toggleNative()}>{nativeStage?"Close classic Godot":"Classic Godot output"}</button>}
      </div>}
    </div>}
    {consoleOpen && <CompactShowConsole preview={visible?<StageCanvas {...display} inlineSample={inlineSample} getPlayback={samplePlayback} preview/>:undefined} monitorControls={<div className="desk-camera-controls"><label className="desk-select desk-camera-select">View<select aria-label="Camera view" value={preset} onChange={event=>setPreset(event.target.value as CameraPreset)}>{STAGE_CAMERAS.map(view=><option key={view.value} value={view.value}>{view.label}</option>)}</select></label></div>} outputNotice={blackout?"Blackout is on":master===0?"Master output is muted":layer!=="all"?`Showing only ${layer}${layer==="lasers"&&laserRelease==="drops"?" · lasers wait for a drop":""}`:undefined} onRestoreOutput={()=>{setBlackout(false);if(master===0)setMaster(1);setLayer("all");setPreset("arena");}} connection={displaySession ? stageConnected ? "Stage connected" : "Reconnecting stage…" : "Local stage"} source={<LiveInputControls live={live} system={system} />} external={external}
      venue={<label className="desk-select desk-venue">Venue<select aria-label="Venue" value={stagePreset} onChange={(event) => applyStagePreset(event.target.value as StagePreset)}>{STAGE_CHOICES.map((key) => <option key={key} value={key}>{STAGE_PRESETS[key].label}</option>)}</select></label>}
      title={system.enabled ? "Mac System Audio" : external ? live.deck?.title||"Waiting for rekordbox" : player.currentTrack?.title ?? "Stage preview"} status={system.enabled ? system.status : external && !live.track ? `${live.deck?.bpm.toFixed(1) ?? "—"} BPM · Live timing only` : `${tempo} BPM · ${songCueAt(songProgram, progress * duration)?.section ?? "Ready"} · ${automaticShow ? "Song show" : "Manual cues"}`}
      playing={playing} canPlay={!!trackId} onToggle={onToggle} previous={() => void player.previous()} next={() => void player.next()} canPrevious={player.canGoPrevious} canNext={!!player.queue.length}
      blackout={blackout} flash={flashLive} onFlash={holdFlash} onBlackout={() => setBlackout(!blackout)} onFocus={openStageDisplay}
      onReturn={() => setConsoleOpen(false)}
      onAuto={()=>runAutomaticShow()} onDropPreview={playing?undefined:previewDrop} dropPreviewing={dropPreviewStartedAt!==null}
      time={external ? live.time : progress * duration} duration={duration} onSeek={player.seek}
      lasers={{
        timeline:<LaserCueEditor key={trackId||'preview'} timeline={laserTimeline} time={samplePlayback().time} duration={duration} patterns={livePatterns} onChange={saveLaserTimeline} onSeek={value=>player.seek(value)} onPreview={setLaserPreview} status={laserSaveStatus} available={!!trackId} getTime={()=>samplePlayback().time} bpm={tempo} anchor={beatOffset} markers={(player.currentTrack?.performance?.hotCues||[]).flatMap((at,i)=>at===null?[]:[{time:at,label:player.currentTrack?.performance?.hotCueLabels?.[i]||String.fromCharCode(65+i)}])} look={{pattern:typeof liveShape==="number"?liveShape:null,color:laserColors[0]||"#00e5ff",power:1,speed:laserSpeed,spread}}/>,
        quick:<div className="desk-inline"><DeskFader label="Laser speed" value={laserSpeed} min={0} max={2} onChange={setLaserSpeed}/><DeskFader label="Drop sway" value={dropSway} max={2} onChange={setDropSway}/></div>,
        motion:<><label className="desk-select">Release<select aria-label="Motion laser release" value={laserRelease} onChange={e=>setLaserRelease(e.target.value as LaserRelease)}><option value="arrangement">Follow song</option><option value="drops">Drops only</option><option value="open">Always on</option><option value="off">Off</option></select></label><label className="desk-select">Motion profile<select aria-label="Laser motion profile" value={scannerProfile} onChange={e=>setScannerProfile(e.target.value as ScannerProfile)}><option value="fixed">Fixed speed</option><option value="build">Slow → drop</option><option value="surge">Build → peak surge</option></select></label><div className="desk-inline"><DeskFader label="Cruise speed" value={laserSpeed} min={0} max={2} onChange={setLaserSpeed}/><DeskFader label="Drop sway" value={dropSway} max={2} onChange={setDropSway}/></div><div className="desk-inline">{([[.15,'Slow'],[.35,'Flow'],[.65,'Drive']] as const).map(([value,label])=><button key={label} className="desk-pad" onClick={()=>setLaserSpeed(value)}>{label}</button>)}</div><button className="desk-pad" aria-pressed={realisticLasers} onClick={()=>setRealisticLasers(!realisticLasers)}>{realisticLasers?'Projector realism on':'Creative scan geometry'}</button><small className="desk-hint">Continuous fans · eight-beat build ramp · stronger movement on drops. All motion follows the audio clock.</small><div className="desk-sync-trim"><span>Sync trim <b>{Math.round(timingTrim*1000)} ms</b></span><div><button className="desk-pad" aria-label="Lasers 10 milliseconds earlier" onClick={()=>setTimingTrim(t=>Math.max(-.5,t-.01))}>−10 ms</button><button className="desk-pad" aria-label="Lasers 10 milliseconds later" onClick={()=>setTimingTrim(t=>Math.min(.5,t+.01))}>+10 ms</button><button className="desk-pad" onClick={()=>setTimingTrim(0)}>Reset</button></div></div></>,
        names: livePatterns, selected: liveShape, onPattern: changeLaserStyle, colors: laserColors, onColors: setLaserColors,
        controls: <>{beamControls}{releaseControls}<label className="desk-select">Bank<select aria-label="Laser target bank" value={shapeTarget} onChange={(event) => setShapeTarget(event.target.value as LaserTarget)}><option value="both">Top + bottom</option><option value="left">Top rig</option><option value="floor">Floor rig</option></select></label><div className="desk-inline"><DeskFader label="Laser speed" value={laserSpeed} min={0} max={2} onChange={setLaserSpeed} /><DeskFader label="Beam width" value={beamWidth} min={.3} max={4} onChange={setBeamWidth} /></div><label className="desk-select">Fan<select aria-label="Quick laser fan" value={liveShape !== undefined && liveShape !== null && liveShape >= 20 ? liveShape : -1} onChange={(event) => changeLaserStyle(Number(event.target.value) < 0 ? null : Number(event.target.value))}><option value={-1}>Song / pattern bank</option>{ARENA_PATTERNS.slice(20).map((name,index) => <option key={name} value={index+20}>{name}</option>)}</select></label></> }}
      lights={{
        optics:<LightingOpticsPanel patterns={<fieldset className="desk-show-actions"><legend>BEAM OPTICS</legend><div className="grid grid-cols-4 gap-1">{LIGHT_OPTICS.map(name=><button key={name} className="desk-pad" aria-pressed={lightOptic===name} onClick={()=>setLightOptic(name)}>{name}</button>)}</div></fieldset>}><div className="desk-inline"><DeskFader label="Beam size" value={beamZoom} min={.3} max={1.8} onChange={setBeamZoom}/><DeskFader label="Focus" value={beamFocus} onChange={setBeamFocus}/><DeskFader label="Optic rotation" unit="×" value={opticSpeed} min={0} max={2} onChange={setOpticSpeed}/></div><div className="desk-inline"><label className="desk-select">Smoke jets<select aria-label="Smoke jet mode" value={smokeMode} onChange={event=>setSmokeMode(event.target.value as SmokeMode)}><option value="off">Off</option><option value="drops">On drops</option><option value="manual">Manual</option></select></label><button className="desk-pad" disabled={smokeMode==="off"} onClick={()=>setSmokeManualAt(Date.now())}>Fire smoke</button><DeskFader label="Smoke density" value={smokePower} onChange={setSmokePower}/><DeskFader label="Jet height" unit="m" value={smokeHeight} min={3} max={10} onChange={setSmokeHeight}/></div></LightingOpticsPanel>,
        quick:<div className="desk-inline"><DeskFader label="Light speed" value={lightSpeed} min={.1} max={3} onChange={setLightSpeed}/><DeskFader label="Movement range" value={lightMovement} max={1.5} onChange={setLightMovement}/></div>,
        motion:<>{performanceControls}<div className="desk-inline"><DeskFader label="Light speed" value={lightSpeed} min={.1} max={3} onChange={setLightSpeed}/><DeskFader label="Movement range" value={lightMovement} max={1.5} onChange={setLightMovement}/></div><button className="desk-pad" onClick={()=>{setCeilingPattern("Music sync");setLightSpeed(1);setLightMovement(1.1);}}>Build → drop auto</button><button className="desk-pad" onClick={()=>{setCeilingPattern("Audience sweep");setLightSpeed(.5);}}>Slow audience sweep</button><small className="desk-hint">Musical movement uses the same clock as the laser banks.</small></>,
        names: CEILING_PATTERNS.slice(1), selected: ceilingPattern === "Music sync" ? null : CEILING_PATTERNS.slice(1).indexOf(ceilingPattern), onPattern: (value) => { setCeilingPattern(value === null ? "Music sync" : CEILING_PATTERNS[value + 1]); setLayer("all"); }, colors: lightColors, onColors: (value) => { setLightColors(value); if (value[0]) setCeilingColor(value[0]); },
        controls: <>{performanceControls}<div className="desk-inline"><button className="desk-pad" onClick={()=>{setCeilingPattern("Music sync");setLightSpeed(1.3);setLightMovement(1.1);}}>Build → drop auto</button><button className="desk-pad" onClick={()=>{setCeilingPattern("Spiral bloom");setLightSpeed(.7);setLightMovement(1.2);}}>Layered spiral</button><button className="desk-pad" onClick={()=>{setCeilingPattern("Audience sweep");setLightSpeed(.8);setLightMovement(1);}}>Audience sweep</button></div><label className="desk-select">Ceiling trim<input aria-label="Ceiling strip color" type="color" value={ceilingColor} onChange={(event) => setCeilingColor(event.target.value)} /></label><div className="desk-inline"><DeskFader label="Light speed" value={lightSpeed} min={.1} max={3} onChange={setLightSpeed} /><DeskFader label="Light movement range" value={lightMovement} max={1.5} onChange={setLightMovement} /></div></> }}
      visuals={availableVfx} visualLooks={visualLooks} visualControls={visualControls} visual={liveVisual} visualLabel={liveVisual==="trippy"&&isHotShot({songKey:trackId??undefined,songTitle:player.currentTrack?.title,songArtist:player.currentTrack?.artist??undefined})?"Hot Shot · authored show":undefined} onVisual={changeVisual} fit={videoFit} onFit={setVideoFit}
      faders={<><DeskFader label="Master" value={master} onChange={setMaster} /><DeskFader label="Lasers" value={intensity} max={1.25} onChange={setIntensity} /><DeskFader label="Lights" value={lighting} onChange={setLighting} /><DeskFader label="Screens" value={ledPower} onChange={setLedPower} /><DeskFader label="Haze" value={haze} onChange={setHaze} /><DeskFader label="Ambient" value={ambient} onChange={setAmbient} /></>}
      setup={<>{atmosphereControls}{trackId && <details className="desk-manual-cues"><summary>Program manual song cues</summary><ArenaCueControls key={trackId} cues={arenaCues} beat={showBeat} onChange={saveArenaCues}/>{cueError && <small role="status">{cueError}</small>}</details>}<label className="desk-select">Layers<select value={layer} onChange={(event) => setLayer(event.target.value as ShowLayer)}>{["all", "lasers", "lights", "screens"].map((key) => <option key={key}>{key}</option>)}</select></label><label className="desk-select">Screen layout<select value={originalLayout?screenChoice:"concert"} onChange={(event) => {const value=event.target.value;selectDesign(value!=="concert");if(value!=="concert")setScreenChoice(value as ScreenChoice);}}><option value="concert">Concert · Godot set</option>{["auto", "cinema", "totems", "mosaic", "diamonds", "orbit"].map((key) => <option key={key} value={key}>Original · {key}</option>)}</select></label><DeskFader label="Visual timing" value={timingTrim} min={-.5} max={.5} onChange={setTimingTrim} /><DeskFader label="Scanner spread" value={spread} onChange={setSpread} /></>}
    />}
  </section>;
}
