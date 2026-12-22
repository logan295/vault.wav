"use client";
import { useEffect, useRef, useState } from "react";
import { Activity } from "lucide-react";
import type { useSystemShowAudio } from "./use-system-show-audio";

type SystemInput = ReturnType<typeof useSystemShowAudio>;

export function SystemAudioMonitor({ system }: { system: SystemInput }) {
  const bars = useRef<HTMLDivElement>(null);
  const impact = useRef<HTMLSpanElement>(null);
  const taps = useRef<number[]>([]);
  const [draft, setDraft] = useState<string | null>(null);
  const [tapCount, setTapCount] = useState(0);
  const updateTempo = (value: number) => {
    if (Number.isFinite(value) && value >= 40 && value <= 240) system.setTempo(Math.round(value));
    setDraft(null);
  };
  function tap() {
    const now = performance.now();
    const last = taps.current.at(-1);
    if (last && now - last < 240) return;
    if (last && now - last > 1500) taps.current = [];
    const times = (taps.current = [...taps.current.slice(-7), now]);
    setTapCount(times.length);
    if (times.length >= 2) updateTempo((60000 * (times.length - 1)) / (now - times[0]));
  }
  useEffect(() => {
    if (!tapCount) return;
    const reset = setTimeout(() => {
      setTapCount(0);
      taps.current = [];
    }, 1600);
    return () => clearTimeout(reset);
  }, [tapCount]);
  // Read the same spectrum as the stage without re-rendering its canvas on every sample.
  useEffect(() => {
    const id = window.setInterval(() => {
      const sample = system.samplePlayback();
      const s = sample.systemAudio;
      if (impact.current)
        impact.current.dataset.active = String(
          system.playing && s?.impactAt != null && sample.time - s.impactAt < 0.65,
        );
      const levels = system.playing && s ? [s.bass, s.mids, s.highs] : [0, 0, 0];
      bars.current?.querySelectorAll("i").forEach((bar, i) => {
        bar.style.transform = "scaleX(" + levels[i] + ")";
      });
    }, 50);
    return () => window.clearInterval(id);
  }, [system.samplePlayback, system.playing]);
  return (
    <div className="system-monitor">
      <span className="input-state" data-listening={system.playing} role="status">
        <Activity size={15} />
        {system.automatic && system.playing
          ? system.locked
            ? "Beat locked"
            : "Finding beat…"
          : system.status}
      </span>
      <div className="audio-bands" ref={bars} aria-label="Live input levels">
        {["Low", "Mid", "High"].map((band) => (
          <span key={band}>
            {band}
            <b>
              <i />
            </b>
          </span>
        ))}
      </div>
      <span ref={impact} className="audio-impact" title="Strong bass returning after a quieter passage">
        Drop
      </span>
      <div className="tempo-tools">
        <button
          type="button"
          aria-pressed={system.automatic}
          title="Follow the beat of Mac audio"
          onClick={() => {
            taps.current = [];
            setTapCount(0);
            system.setTempo(null);
          }}
        >
          Auto
        </button>
        <label title="Type a BPM to override automatic detection">
          <input
            type="number"
            aria-label="Mac audio tempo"
            min={40}
            max={240}
            step={1}
            placeholder="—"
            value={draft ?? (system.automatic && !system.locked ? "" : system.tempo)}
            onFocus={(e) => e.currentTarget.select()}
            onChange={(e) => setDraft(e.target.value)}
            onBlur={() => {
              if (draft !== null) updateTempo(Number(draft));
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") {
                e.stopPropagation();
                setDraft(null);
              }
            }}
          />{" "}
          BPM
        </label>
        <button type="button" onClick={tap} title="Tap along with the beat" aria-label="Tap tempo">
          {tapCount === 1 ? "Again" : "Tap"}
        </button>
      </div>
    </div>
  );
}
