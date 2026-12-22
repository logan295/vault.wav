import { readFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { assertLocalRequest, readIndex } from "@/lib/local-audio/library";
import { arenaAttacks, arenaDrops } from "@/lib/local-audio/arena-drops";
import { fitShowGrid } from "@/lib/local-audio/show-motion";
import { showDropSchedule } from "@/lib/local-audio/show-drop-timing";
import { compactBand, type ShowReference } from "@/lib/live-sync/stage-match";

export const runtime = "nodejs";

async function rehearsed(root: string, name: string, size: number, mtime: number, duration: number) {
  try {
    const cue = JSON.parse(await readFile(join(root, "stage-cues-v1", name), "utf8"));
    const { anchor, bpm, drops } = cue;
    if (
      cue.size !== size ||
      cue.mtime !== mtime ||
      !Number.isFinite(bpm) ||
      bpm < 40 ||
      bpm > 260 ||
      !Number.isFinite(anchor) ||
      anchor < 0 ||
      anchor >= 60 / bpm ||
      !Array.isArray(drops) ||
      !drops.length ||
      !drops.every((n, i) => Number.isFinite(n) && n >= 0 && n < duration && (!i || n > drops[i - 1]))
    )
      return null;
    return { anchor, bpm, drops };
  } catch {
    return null;
  }
}

// Assemble references from existing local envelopes only. No live samples
// leave the renderer, and the computed schedules aren't saved as user cues.
export async function GET(request: Request) {
  try {
    assertLocalRequest(request);
    const root = dirname(
      process.env.VAULT_WAV_INDEX_PATH ||
        join(/* turbopackIgnore: true */ process.cwd(), "var/local-library.json"),
    );
    const [index, cueFiles, waveFiles] = await Promise.all([
      readIndex(),
      readdir(join(root, "stage-cues-v1")).catch(() => []),
      readdir(join(root, "waveforms-v7")).catch(() => []),
    ]);
    const cues = new Set(cueFiles),
      waves = new Set(waveFiles);
    const selected = new Set(index.selectedVolumeIds);
    const refs: ShowReference[] = [];
    let remaining = 320000;
    // Preserve prepared shows first. Fill spare matcher capacity with the
    // selected drives, keeping startup work bounded even on large libraries.
    const queue = index.tracks.filter(
      (t) => waves.has(t.id + ".json") && (cues.has(t.id + ".json") || selected.has(t.volumeId)),
    );
    queue.sort((a, b) => Number(cues.has(b.id + ".json")) - Number(cues.has(a.id + ".json")));
    for (const t of queue) {
      if (request.signal.aborted || remaining < 100) break;
      const name = t.id + ".json",
        duration = t.durationSecs;
      if (!/^[a-f0-9]{24}$/i.test(t.id) || !duration || duration < 4 || duration > 3600) continue;
      const bins = Math.floor(duration * 25);
      if (bins > remaining) continue;
      try {
        const cache = JSON.parse(await readFile(join(root, "waveforms-v7", name), "utf8"));
        if (cache.sourceSize !== t.fileSize || cache.sourceModifiedAt !== t.modifiedAtMs) continue;
        const { low, high, full } = cache.peaks;
        if (
          !Array.isArray(low) ||
          !Array.isArray(high) ||
          low.length !== high.length ||
          low.length < duration * 25
        )
          continue;
        let schedule = cues.has(name)
          ? await rehearsed(root, name, t.fileSize, t.modifiedAtMs, duration)
          : null;
        if (!schedule) {
          if (!selected.has(t.volumeId) || !Array.isArray(full) || full.length !== low.length) continue;
          const tempo = Number.isFinite(cache.bpm) && cache.bpm >= 40 && cache.bpm <= 260 ? cache.bpm : 120;
          const offset = Number.isFinite(cache.beatOffsetSecs) ? cache.beatOffsetSecs : 0;
          const { bpm, anchor } = fitShowGrid(arenaAttacks(low, full, duration), tempo, offset);
          const drops = showDropSchedule(
            arenaDrops(low, full, duration, bpm),
            [],
            bpm,
            anchor,
            duration,
            Math.min(0.012, duration / low.length),
          );
          if (!drops.length) continue;
          schedule = { bpm, anchor, drops };
        }
        refs.push({
          title: t.title,
          artist: t.artist || t.soundcloudArtist,
          ...schedule,
          low: compactBand(low, duration),
          high: compactBand(high, duration),
        });
        remaining -= bins;
      } catch {
        // A partial or invalid cache must not discard references already read.
        continue;
      }
    }
    return Response.json(refs, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json([], { status: 403 });
  }
}
