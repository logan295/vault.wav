"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PlaybackSample } from "./local-playback-provider";

type CaptureMessage = { bands: number[] } | { error: string };
declare global {
  interface Window {
    wompSystemAudio?: {
      start(): Promise<void>;
      stop(): Promise<void>;
      subscribe(callback: (message: CaptureMessage) => void): () => void;
    };
  }
}

export type SystemShowFrame = {
  energy: number;
  bass: number;
  mids: number;
  highs: number;
  hit: number;
  impactAt: number | null;
  impacts: number;
};

export function useSystemShowAudio() {
  const [tempo,setTempo] = useState(140);
  const [enabled, setEnabled] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState("Connecting to Mac audio…");
  const latest = useRef<PlaybackSample>({ time: 0, sampledAt: 0, advancing: false });

  useEffect(() => {
    const capture = window.wompSystemAudio;
    if (!enabled || !capture) return;
    const start = Date.now();
    let lastSignal = 0;
    let lastKick = 0;
    let quietUntil = 0;
    let impacts = 0;
    let impactAt: number | null = null;
    let baseline = 0;
    let previousBass = 0;
    let hit = 0;
    let active = true;
    let audible = false;
    const fail = (error: string) => {
      if (!active) return;
      latest.current = { time: 0, sampledAt: Date.now(), advancing: false };
      setPlaying(false);
      setStatus(error);
    };
    const unsubscribe = capture.subscribe(message => {
      if (!active) return;
      if ("error" in message) return fail(message.error);
      const now = Date.now();
      const time = (now - start) / 1000;
      const [rawEnergy, rawBass, rawMids, rawHighs] = message.bands;
      const scale = (value: number, gain: number) => Math.min(1, Math.sqrt(Math.max(0, value * gain)));
      const energy = scale(rawEnergy, 2.7);
      const bass = scale(rawBass, 3.2);
      if (rawEnergy > .002) lastSignal = now;
      baseline += (bass - baseline) * .025;
      if (bass < .29) quietUntil = now + 1250;
      const kick = now - lastKick > 160 && bass > .32 && bass - previousBass > .075;
      if (kick) {
        lastKick = now;
        hit = 1;
        if (now < quietUntil && bass > .57 && bass > baseline + .16 &&
            (impactAt === null || time - impactAt >= 6)) {
          impactAt = time;
          impacts++;
          quietUntil = 0;
        }
      } else {
        hit *= .79;
      }
      previousBass = bass;
      const hasSignal = now - lastSignal < 1100;
      if (hasSignal !== audible || !latest.current.sampledAt) {
        audible = hasSignal;
        setPlaying(hasSignal);
        setStatus(hasSignal ? "Listening to Mac audio" : "Connected · waiting for sound");
      }
      latest.current = {
        time, sampledAt: now, advancing: hasSignal,
        systemAudio: { energy, bass, mids: scale(rawMids, 4), highs: scale(rawHighs, 6), hit, impactAt, impacts },
      };
    });
    latest.current = { time: 0, sampledAt: 0, advancing: false };
    void capture.start().catch(error => fail(String(error)));
    const watchdog = window.setInterval(() => {
      if (audible && Date.now() - latest.current.sampledAt > 1000) {
        audible = false;
        setPlaying(false);
        setStatus("Mac audio signal lost · reconnect input");
        latest.current = { time: 0, sampledAt: 0, advancing: false };
      }
    }, 500);
    return () => {
      active = false;
      unsubscribe();
      window.clearInterval(watchdog);
      void capture.stop().catch(() => {});
    };
  }, [enabled]);

  const samplePlayback = useCallback(() => latest.current, []);
  const select = useCallback((selected: boolean) => {
    setPlaying(false);
    setStatus("Connecting to Mac audio…");
    setEnabled(selected);
  }, []);
  return { enabled, playing, status, select, samplePlayback, tempo, setTempo };
}
