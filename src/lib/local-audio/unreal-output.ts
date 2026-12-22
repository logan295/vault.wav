import type { ArenaFrame } from "@/components/circular-arena";

declare global {
  interface Window {
    wompStage?: { enabled(): boolean; running(): boolean; toggle(): Promise<void>; send(values: number[],look?:number[]): void };
  }
}

/** One complete frame per OSC message. No library identifiers or audio leave Womp. */
export function sendUnrealFrame(f: ArenaFrame["current"], blackout:boolean, playing:boolean, layer:string,
  laser:number, light:number, screen:number, lightsOff:boolean, frozen:boolean, controls?:number[]) {
  const motion=f.concert;
  const active=(name:string)=>!blackout && (layer==="all" || layer===name);
  const d=f.direction;
  const extra=d?[d.laser,d.light,d.cue.variant,...d.cue.hues,d.print??Number(d.auto),d.cue.ordinal]:[];
  window.wompStage?.send([
    f.time,f.bpm,f.beat,f.dropBeat??-1,f.build??0,f.hit,f.bass??0,
    motion?.sweep??0,motion?.lift??0,motion?.aperture??1,
    active("lasers")?laser*f.laserLevel:0,active("lights")&&!lightsOff?light*(f.lightGain??1):0,
    active("screens")?screen*(f.screenGain??1):0,
    f.scannerPhase??f.beat,Number(playing),Number(frozen),f.mediaDropCount??0,
  ],controls?[...(f.stageLook??[0,0,0]),...controls,...extra]:f.stageLook);
}
