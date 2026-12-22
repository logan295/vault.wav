import { readFile, readdir } from "node:fs/promises";
import { dirname, join } from "node:path";
import { assertLocalRequest, readIndex } from "@/lib/local-audio/library";
import { compactBand, type ShowReference } from "@/lib/live-sync/stage-match";

export const runtime = "nodejs";

// Read existing analyses only. Return display metadata with each local fingerprint.
// No live audio is sent to this endpoint. Missing analyses fall back to live detection.
export async function GET(request: Request) {
  try {
    assertLocalRequest(request);
    const root = dirname(
      process.env.VAULT_WAV_INDEX_PATH ||
        join(/* turbopackIgnore: true */ process.cwd(), "var/local-library.json"),
    );
    const files = new Set(await readdir(join(root, "stage-cues-v1")).catch(() => []));
    const refs: ShowReference[] = [];
    if (files.size) {
      const index = await readIndex();
      let bins = 0;
      for (const t of index.tracks) {
        if (request.signal.aborted || bins >= 320000) break;
        const name = t.id + ".json",
          duration = t.durationSecs;
        if (!files.has(name) || !/^[a-f0-9]{24}$/i.test(t.id) || !duration || duration < 4 || duration > 3600)
          continue;
        try {
          const cue = JSON.parse(await readFile(join(root, "stage-cues-v1", name), "utf8"));
          const { anchor, bpm, drops } = cue;
          if (
            cue.size !== t.fileSize ||
            cue.mtime !== t.modifiedAtMs ||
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
            continue;
          const cache = JSON.parse(await readFile(join(root, "waveforms-v7", name), "utf8"));
          if (cache.sourceSize !== cue.size || cache.sourceModifiedAt !== cue.mtime) continue;
          const { low, high } = cache.peaks;
          if (
            !Array.isArray(low) ||
            !Array.isArray(high) ||
            low.length !== high.length ||
            low.length < duration * 25
          )
            continue;
          refs.push({
            title: t.title,
            artist: t.artist || t.soundcloudArtist,
            anchor,
            bpm,
            drops,
            low: compactBand(low, duration),
            high: compactBand(high, duration),
          });
          bins += Math.floor(duration * 25);
        } catch {
          continue;
        }
      }
    }
    return Response.json(refs, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json([], { status: 403 });
  }
}
