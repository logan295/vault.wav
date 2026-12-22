import "server-only";
import { ARENA_PATTERNS } from "./projector-patterns";
import { readFile, writeFile, mkdir, rename, lstat } from "node:fs/promises";
import { dirname, join } from "node:path";
import { z } from "zod";
import { mergeCueSuggestions, type CueSuggestion } from "../perform/cue-analysis";
import type { LocalTrack } from "./types";
export const metadataPatch = z
  .object({
    laserShow: z.object({enabled:z.boolean(),cues:z.array(z.object({id:z.string().max(80),time:z.number().min(0).max(86400),name:z.string().max(80),on:z.boolean(),pattern:z.number().int().min(0).max(ARENA_PATTERNS.length - 1).nullable(),color:z.string().regex(/^#[0-9a-fA-F]{6}$/),power:z.number().min(0).max(1),speed:z.number().min(0).max(2),pan:z.number().min(-45).max(45),tilt:z.number().min(-30).max(30),spread:z.number().min(0).max(1),fade:z.number().min(0).max(8)})).max(256)}).optional(),
    bpm: z.number().min(20).max(400).optional(),
    musicalKey: z.string().max(24).optional(),
    firstBeatSecs: z.number().min(0).max(86400).optional(),
    cue: z.number().min(0).max(86400).optional(),
    hotCues: z
      .array(z.number().min(0).max(86400).nullable())
      .length(8)
      .optional(),
    hotCueLabels: z.array(z.string().max(64).nullable()).length(8).optional(),
    analyzedAt: z.string().max(64).optional(),
  })
  .strict();
export type PerformanceMetadata = z.infer<typeof metadataPatch> & {
  updatedAt?: string;
};
const localPath = join(
  dirname(
    process.env.VAULT_WAV_INDEX_PATH ||
      join(/* turbopackIgnore: true */ process.cwd(), "var/local-library.json"),
  ),
  "performance-metadata.json",
);
type Store = Record<string, PerformanceMetadata>;
async function read(path: string): Promise<Store> {
  try {
    const value = JSON.parse(await readFile(path, "utf8"));
    if (!value || typeof value !== "object") return {};
    const result: Store = {};
    for (const [key, v] of Object.entries(value)) {
      const parsed = metadataPatch
        .extend({ updatedAt: z.string().optional() })
        .safeParse(v);
      if (parsed.success) result[key] = parsed.data;
    }
    return result;
  } catch {
    return {};
  }
}
async function usbPath(root: string, create = false) {
  const folder = join(root, ".womp");
  try {
    const s = await lstat(folder);
    if (!s.isDirectory() || s.isSymbolicLink())
      throw Error("Unsafe USB metadata folder.");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
    if (create) await mkdir(folder);
    else throw e;
  }
  const path = join(folder, "track-metadata.json");
  try {
    if ((await lstat(path)).isSymbolicLink())
      throw Error("Unsafe USB metadata file.");
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== "ENOENT") throw e;
  }
  return path;
}
async function write(path: string, value: Store) {
  await mkdir(dirname(path), { recursive: true });
  const temporary = `${path}.${crypto.randomUUID()}.tmp`;
  await writeFile(temporary, JSON.stringify(value, null, 2));
  await rename(temporary, path);
}
export async function readPerformanceMetadata(
  volumes: { id: string; rootPath: string }[],
) {
  const local = await read(localPath),
    usb = new Map<string, Store>();
  await Promise.all(
    volumes.map(async (v) => {
      try {
        usb.set(v.id, await read(await usbPath(v.rootPath)));
      } catch {}
    }),
  );
  return (track: Omit<LocalTrack, "available">) => {
    const a = local[track.id],
      b = usb.get(track.volumeId)?.[track.relativePath];
    return b && (!a || (b.updatedAt || "") > (a.updatedAt || "")) ? b : a;
  };
}
let pending: Promise<unknown> = Promise.resolve();
export function savePerformanceMetadata(
  track: Omit<LocalTrack, "available">,
  root: string,
  patch: PerformanceMetadata,
  generated?: {suggestions:CueSuggestion[];limit:number;beatSecs:number},
) {
  const operation = pending
    .catch(() => {})
    .then(async () => {
      const local = await read(localPath);
      let path: string | null = null,
        portable: Store = {};
      try {
        path = await usbPath(root, true);
        portable = await read(path);
      } catch {}
      const previous =
        [local[track.id], portable[track.relativePath]]
          .filter(Boolean)
          .sort((a, b) =>
            (b.updatedAt || "").localeCompare(a.updatedAt || ""),
          )[0] || {};
      let added=0;
      if(generated){
        const imported=Array<number|null>(8).fill(null),labels=Array<string|null>(8).fill(null);
        for(const cue of track.rekordbox?.cues||[])if(cue.kind==='hot'&&cue.slot&&cue.slot<=8){imported[cue.slot-1]=cue.timeMs/1000;labels[cue.slot-1]=cue.label;}
        const merged=mergeCueSuggestions(previous.hotCues??track.performance?.hotCues??imported,previous.hotCueLabels??track.performance?.hotCueLabels??labels,generated.suggestions,generated.limit,generated.beatSecs);
        patch={...patch,hotCues:merged.cues,hotCueLabels:merged.labels};added=merged.added;
      }
      const metadata = {
        ...previous,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      local[track.id] = metadata;
      await write(localPath, local);
      let usbSaved = false;
      if (path) {
        portable[track.relativePath] = metadata;
        try {
          await write(path, portable);
          usbSaved = true;
        } catch {}
      }
      return { metadata, usbSaved, added };
    });
  pending = operation;
  return operation;
}
