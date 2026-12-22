"use client";
import { useState } from "react";
import type { PerformEngine } from "@/lib/perform/engine";

export function DeckAlignment({engine,index}:{engine:PerformEngine;index:number}) {
  const [step,setStep]=useState(.01);
  const deck=engine.decks[index];
  const label=`Deck ${index+1}`;
  const move=(direction:number)=>engine.jog(index,direction*(step===-1?60/(deck.track?.bpm||engine.clock.bpm):step));
  return <div className="dj-alignment" role="group" aria-label={`${label} track alignment`}>
    <span>POSITION</span>
    <button disabled={!deck.buffer} aria-label={`${label} nudge backward`} title="Move track earlier" onClick={()=>move(-1)}>−</button>
    <select aria-label={`${label} nudge amount`} value={step} onChange={event=>setStep(Number(event.target.value))}>
      <option value={.01}>10 ms</option><option value={.02}>20 ms</option><option value={.05}>50 ms</option><option value={-1}>1 beat</option>
    </select>
    <button disabled={!deck.buffer} aria-label={`${label} nudge forward`} title="Move track later" onClick={()=>move(1)}>+</button>
    <button className="dj-phase-match" disabled={!deck.buffer||engine.clock.owner===index} title="Align to the master’s nearest beat without changing tempo" onClick={()=>engine.alignPhase(index)}>Match phase</button>
    <output aria-label={`${label} precise position`}>{engine.position(index).toFixed(3)} s</output>
  </div>;
}
