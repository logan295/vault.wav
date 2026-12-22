"use client";
import { useEffect, useRef } from "react";
export function ResizeHandle({
  label,
  value,
  min,
  max,
  axis,
  direction = 1,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  axis: "x" | "y";
  direction?: 1 | -1;
  onChange: (value: number) => void;
}) {
  const drag = useRef<{ position: number; value: number; min:number; max:number; direction:number } | null>(null);
  const frame=useRef(0),pending=useRef<number|null>(null);
  useEffect(()=>{const cancel=()=>{cancelAnimationFrame(frame.current);frame.current=0;pending.current=null;drag.current=null;};window.addEventListener("blur",cancel);return()=>{window.removeEventListener("blur",cancel);cancel();};},[]);
  const flush=()=>{cancelAnimationFrame(frame.current);frame.current=0;if(pending.current!==null){onChange(pending.current);pending.current=null;}};
  const change = (v: number) => onChange(Math.max(min, Math.min(max, v)));
  return (
    <div
      role="separator"
      tabIndex={0}
      aria-label={label}
      title={`${label}: drag to resize · double-click to maximize or restore · Home / End for limits`}
      aria-orientation={axis === "x" ? "vertical" : "horizontal"}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      className={`dj-resize dj-resize-${axis}`}
      onPointerDown={(e) => {
        e.preventDefault();
        e.currentTarget.setPointerCapture(e.pointerId);
        drag.current = {
          position: axis === "x" ? e.clientX : e.clientY,
          value, min,max,direction,
        };
      }}
      onPointerMove={(e) => {
        const active=drag.current;
        if(active){
          pending.current=Math.max(active.min,Math.min(active.max,active.value+active.direction*((axis==="x"?e.clientX:e.clientY)-active.position)));
          if(!frame.current)frame.current=requestAnimationFrame(flush);
        }
      }}
      onDoubleClick={()=>change(value<(min+max)/2?max:min)}
      onPointerUp={() => {
        flush();drag.current = null;
      }}
      onPointerCancel={() => {
        flush();drag.current = null;
      }}
      onLostPointerCapture={() => {
        flush();drag.current = null;
      }}
      onKeyDown={(e) => {
        if(e.key==="Home"||e.key==="End"){e.preventDefault();change(e.key==="Home"?min:max);return;}
        if (
          ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].includes(e.key)
        ) {
          e.preventDefault();
          change(
            value +
              direction * (["ArrowLeft", "ArrowUp"].includes(e.key) ? -(e.shiftKey?50:10) : (e.shiftKey?50:10)),
          );
        }
      }}
    >
      <i />
      {axis==="y"&&label==="Browser height"&&<span>Drag up for more music</span>}
    </div>
  );
}
