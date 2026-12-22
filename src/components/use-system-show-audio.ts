"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LiveShowKey } from "@/lib/vfx/song-direction";
import { StageMatcher, type ShowReference } from "@/lib/live-sync/stage-match";
import { LiveHold } from "@/lib/local-audio/drop-hold";
import { SystemRhythm } from "@/lib/live-sync/system-rhythm";
import type { PlaybackSample } from "./local-playback-provider";

type NowPlaying = { source: string; title: string; artist: string };
type CaptureMessage = { windows: number[] } | { error: string } | { nowPlaying: NowPlaying };
declare global {
  interface Window {
    wompSystemAudio?: {
      start(): Promise<void>;
      stop(): Promise<void>;
      subscribe(callback: (message: CaptureMessage) => void): () => void;
    };
  }
}

export type SystemShowFrame = ReturnType<SystemRhythm["push"]> & {
  energy: number;
  bass: number;
  mids: number;
  highs: number;
  automatic: boolean;
  scanLift: number;
  holdBars?: number;
  showKey?: string;
};

export function useSystemShowAudio() {
  const [detected, setDetected] = useState<number | null>(null);
  const [override, setOverride] = useState<number | null>(null);
  const manual = useRef<number | null>(null);
  const setTempo = useCallback((tempo: number | null) => {
    manual.current = tempo;
    setOverride(tempo);
  }, []);
  const [enabled, setEnabled] = useState(false);
  const [media, setMedia] = useState<NowPlaying | null>(null);
  const [recognized, setRecognized] = useState<ShowReference | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [status, setStatus] = useState("Connecting to Mac audio…");
  const latest = useRef<PlaybackSample>({ time: 0, sampledAt: 0, advancing: false });

  useEffect(() => {
    const capture = window.wompSystemAudio;
    if (!enabled || !capture) return;
    let hold = new LiveHold();
    let rhythm = new SystemRhythm();
    const matcher = new StageMatcher();
    const abort = new AbortController();
    // Only the active Mac input needs the local rehearsal index. A missing
    // cache or offline USB must never block the real-time audio path.
    void fetch("/api/local/stage-references", { signal: abort.signal, cache: "no-store" })
      .then(response => response.ok ? response.json() : [])
      .then(refs => { if (!abort.signal.aborted && Array.isArray(refs)) matcher.load(refs); })
      .catch(() => {});
    let identity = new LiveShowKey();
    let scanLift = 0;
    let lastTime = 0;
    const levels = [0, 0, 0, 0];
    const gains = [2.7, 3.2, 4, 6];
    let active = true;
    let audible = false;
    let lastRef: ShowReference | null = null;
    let mediaSince = 0;
    let retried = false;
    let lastPacket = performance.now();
    let published: number | null = null;
    let epoch = Infinity;
    const fail = (error: string) => {
      if (!active) return;
      latest.current = { time: 0, sampledAt: 0, advancing: false };
      audible = false;
      epoch = Infinity;
      hold = new LiveHold();
      rhythm = new SystemRhythm();
      matcher.resetCapture();
      lastRef = null;
      setRecognized(null);
      identity = new LiveShowKey();
      scanLift = 0;
      published = null;
      setDetected(null);
      setPlaying(false);
      setStatus(error);
    };
    const unsubscribe = capture.subscribe((message) => {
      if (!active) return;
      if ("error" in message) {
        mediaSince = 0;
        setMedia(null);
        return fail(message.error);
      }
      if ("nowPlaying" in message) {
        const info = message.nowPlaying;
        mediaSince = info.title ? mediaSince || performance.now() : 0;
        setMedia(info);
        return;
      }
      lastPacket = performance.now();
      const { windows } = message;
      let frame;
      let reference: ShowReference | null = null;
      let showKey = "";
      let time = 0;
      for (let i = 0; i < windows.length; i += 5) {
        time = windows[i] / 100;
        const location = matcher.push(time, windows[i + 2], windows[i + 4]);
        reference = location?.ref ?? null;
        frame = rhythm.push(
          time,
          windows[i + 1],
          windows[i + 2],
          windows[i + 3],
          windows[i + 4],
          manual.current,
          location,
        );
        hold.push(time, frame, windows[i+1], windows[i+2]);
        showKey = identity.push(frame.playing,windows[i + 2],windows[i + 4],location?.ref);
        // Integrate the final two bars once per audio window. Keeping the
        // integral after the release avoids a scanner phase jump on the hit.
        const ramp = Math.min(1, Math.max(0, frame.build * 4 - 3));
        if (!frame.playing || time - lastTime > 0.5 || time <= lastTime) scanLift = 0;
        else scanLift += ramp * ramp * (3 - 2 * ramp) * (time - lastTime) * frame.bpm / 60;
        lastTime = time;
        for (let j = 0; j < 4; j++) {
          const level = Math.sqrt(Math.max(0, windows[i + j + 1] * gains[j]));
          levels[j] = Math.min(1, Math.max(level, levels[j] * 0.9));
        }
      }
      if (!frame) return;
      if (!frame.playing) reference = null;
      if (lastRef !== reference) {
        lastRef = reference;
        setRecognized(reference);
      }
      const now = performance.timeOrigin + performance.now();
      // Map native ticks to the display clock using the least delayed packets,
      // allowing for slow clock drift without following individual IPC stalls.
      const arrival = now - time * 1000;
      epoch = arrival - epoch > 500 ? arrival : Math.min(arrival, epoch + 0.02);
      const bpm = frame.locked ? Math.round(frame.bpm) : null;
      if (bpm !== published) {
        published = bpm;
        setDetected(bpm);
      }
      if (frame.playing !== audible || !latest.current.sampledAt) {
        audible = frame.playing;
        setPlaying(audible);
        setStatus(audible ? "Listening to Mac audio" : "Connected · waiting for sound");
      }
      latest.current = {
        time,
        sampledAt: epoch + time * 1000,
        advancing: audible,
        systemAudio: {
          ...frame,
          showKey,
          scanLift,
          holdBars: hold.bars,
          automatic: manual.current === null,
          energy: levels[0],
          bass: levels[1],
          mids: levels[2],
          highs: levels[3],
        },
      };
    });
    latest.current = { time: 0, sampledAt: 0, advancing: false };
    void capture.start().catch((error) => fail(String(error)));
    const watchdog = window.setInterval(() => {
      // A device change can leave the tap alive with no callbacks. Retry
      // once when a player is active. Never infer a beat from metadata.
      if (!retried && mediaSince && performance.now() - Math.max(mediaSince, lastPacket) > 5000) {
        retried = true;
        fail("Reconnecting to Mac audio…");
        void capture.start().catch(error => fail(String(error)));
        return;
      }
      if (audible && Date.now() - latest.current.sampledAt > 1000) {
        fail("Mac audio signal lost · reconnect input");
      }
    }, 500);
    return () => {
      active = false;
      abort.abort();
      unsubscribe();
      window.clearInterval(watchdog);
      void capture.stop().catch(() => {});
    };
  }, [enabled, attempt]);

  const samplePlayback = useCallback(() => latest.current, []);
  const select = useCallback(
    (selected: boolean) => {
      setPlaying(false);
      setDetected(null);
      setMedia(null);
      setRecognized(null);
      setTempo(null);
      setStatus("Connecting to Mac audio…");
      setEnabled(selected);
    },
    [setTempo],
  );
  return {
    enabled,
    playing,
    status,
    source: media?.source || "",
    song: media?.title || recognized?.title || "",
    artist: media?.title ? media.artist : recognized?.artist || "",
    reconnect: () => {
      setMedia(null);
      setRecognized(null);
      setPlaying(false);
      setDetected(null);
      setStatus("Connecting to Mac audio…");
      setAttempt(value => value + 1);
    },
    select,
    samplePlayback,
    tempo: override ?? detected ?? 140,
    automatic: override === null,
    locked: detected !== null,
    setTempo,
  };
}
