import "server-only";

import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, realpath, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { readPerformanceMetadata } from "./performance-metadata";
import { artworkKey, readUsbArtwork } from "./artwork-cache";
import { parseFile } from "music-metadata";
import type { LocalLibraryIndex, LocalTrack, LocalVolume } from "./types";
import { hasRekordboxLibrary, readRekordboxLibrary } from "./rekordbox";

const VOLUMES_ROOT = process.env.VAULT_WAV_VOLUMES_ROOT || "/Volumes";
const INDEX_PATH = process.env.VAULT_WAV_INDEX_PATH || join(/* turbopackIgnore: true */ process.cwd(), "var", "local-library.json");
const EMPTY_INDEX: LocalLibraryIndex = {
  version: 1,
  selectedVolumeIds: [],
  tracks: [],
  scannedAt: null,
};

function stableId(value: string) {
  return createHash("sha256").update(value).digest("hex").slice(0, 24);
}

export function assertLocalRequest(request: Request) {
  const url=new URL(request.url);
  const hostname=url.hostname;
  const headerHost=request.headers.get("host");
  const headerHostname=headerHost?new URL(`${url.protocol}//${headerHost}`).hostname:hostname;
  const local=["localhost","127.0.0.1","::1","[::1]"];
  if (!local.includes(hostname)||!local.includes(headerHostname)) {
    throw new Error("Local USB access is only available from this Mac.");
  }
}

export async function readIndex(): Promise<LocalLibraryIndex> {
  try {
    const parsed = JSON.parse(await readFile(INDEX_PATH, "utf8")) as LocalLibraryIndex;
    if (![1, 2, 3].includes(parsed.version) || !Array.isArray(parsed.tracks) || !Array.isArray(parsed.selectedVolumeIds)) {
      throw new Error("Invalid library index.");
    }
    return parsed;
  } catch (error) {
    // Never let an automatic scan replace an unreadable existing library.
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw new Error("Could not read the saved library. The index was left unchanged.");
    return { ...EMPTY_INDEX, selectedVolumeIds: [], tracks: [] };
  }
}

async function writeIndex(index: LocalLibraryIndex) {
  await mkdir(dirname(INDEX_PATH), { recursive: true });
  const temporaryPath = `${INDEX_PATH}.tmp`;
  await writeFile(temporaryPath, JSON.stringify(index, null, 2), "utf8");
  const { rename } = await import("node:fs/promises");
  await rename(temporaryPath, INDEX_PATH);
}

// Metadata writes and USB scans both replace the same index. Serialize them
// across Next route bundles, including an arrival during a manual rescan.
const shared = globalThis as typeof globalThis & { wompIndexWrite?: Promise<void> };
function updateIndex<T>(work: () => Promise<T>) {
  const result = (shared.wompIndexWrite ?? Promise.resolve()).then(work);
  shared.wompIndexWrite = result.then(() => {}, () => {});
  return result;
}

export function persistTrackAnalysis(trackId: string, analysis: { bpm: number | null; musicalKey: string | null }) {
  return updateIndex(async () => {
    const index = await readIndex();
    const track = index.tracks.find((candidate) => candidate.id === trackId);
    if (!track || (track.bpm === analysis.bpm && track.musicalKey === analysis.musicalKey)) return;
    await writeIndex({
      ...index,
      tracks: index.tracks.map((candidate) => candidate.id === trackId ? { ...candidate, bpm: analysis.bpm, musicalKey: analysis.musicalKey } : candidate),
    });
  });
}

type MountedVolume = LocalVolume & { rootPath: string };

export async function discoverVolumes(): Promise<MountedVolume[]> {
  const index = await readIndex();
  let entries;
  try {
    entries = await readdir(VOLUMES_ROOT, { withFileTypes: true });
  } catch {
    return [];
  }

  const volumes: MountedVolume[] = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.isSymbolicLink() || entry.name.startsWith(".")) continue;
    const rootPath = await realpath(join(VOLUMES_ROOT, entry.name)).catch(() => null);
    if (!rootPath || rootPath === "/") continue;
    const id = stableId(rootPath);
    volumes.push({ id, name: entry.name, rootPath, selected: index.selectedVolumeIds.includes(id), rekordboxDetected: await hasRekordboxLibrary(rootPath) });
  }
  return volumes.sort((a, b) => a.name.localeCompare(b.name));
}

const AUDIO_EXTENSIONS = new Set([".wav", ".mp3", ".aif", ".aiff", ".flac", ".m4a", ".aac"]);

async function collectAudioFiles(rootPath: string) {
  const files: string[] = [];
  const pending = [rootPath];
  while (pending.length) {
    const directory = pending.pop()!;
    let entries;
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch {
      if (directory === rootPath) throw new Error("Cannot read this drive. Check that it’s mounted and allow Womp access to removable volumes in System Settings.");
      continue;
    }
    for (const entry of entries) {
      if (entry.name.startsWith(".") || entry.isSymbolicLink()) continue;
      const path = join(directory, entry.name);
      if (entry.isDirectory()) pending.push(path);
      else if (entry.isFile() && AUDIO_EXTENSIONS.has(path.slice(path.lastIndexOf(".")).toLowerCase()) && !entry.name.startsWith("._")) files.push(path);
    }
  }
  return files;
}

async function mapWithConcurrency<T, R>(items: T[], concurrency: number, mapper: (item: T) => Promise<R>) {
  const results = new Array<R>(items.length);
  let cursor = 0;
  async function worker() {
    while (cursor < items.length) {
      const index = cursor++;
      results[index] = await mapper(items[index]);
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, items.length) }, () => worker()));
  return results;
}

export function scanVolumes(volumeIds: string[], automatic = false, visibleIds?: string[]) {
  return updateIndex(() => scanMounted(volumeIds, automatic, visibleIds));
}

async function scanMounted(volumeIds: string[], automatic: boolean, visibleIds?: string[]) {
  const mounted = await discoverVolumes();
  const previous = await readIndex();
  const excluded = new Set(previous.excludedVolumeIds);
  const requested = new Set(volumeIds);
  const selected = mounted.filter(v => requested.has(v.id) && !(automatic && excluded.has(v.id)));
  if (requested.size && !selected.length) {
    if (automatic) return { indexed: 0, skipped: 0, scannedAt: previous.scannedAt };
    throw new Error("The selected drive is disconnected. Reconnect it or choose another drive.");
  }
  if (!mounted.length) throw new Error("Connect a USB drive before scanning.");
  // A checkbox only expresses intent for drives actually shown to the user.
  // Never opt out a drive plugged in while the form was open.
  if (!automatic && visibleIds) {
    for (const { id } of mounted) {
      if (!visibleIds.includes(id)) continue;
      if (requested.has(id)) excluded.delete(id);
      else excluded.add(id);
    }
  }
  const previousByPath = new Map(previous.tracks.map((track) => [`${track.volumeId}:${track.relativePath}`, track]));
  const scannedTracks: LocalLibraryIndex["tracks"] = [];
  const failures: string[] = [];

  for (const volume of selected) {
    const device = (await stat(volume.rootPath)).dev;
    const rekordbox = await readRekordboxLibrary(volume.rootPath).catch(() => null);
    const paths = await collectAudioFiles(volume.rootPath);
    const tracks = await mapWithConcurrency(paths, 4, async (filePath) => {
      try {
        const fileStat = await stat(filePath);
        const relativePath = relative(volume.rootPath, filePath);
        const cacheKey = `${volume.id}:${relativePath}`;
        const cached = previousByPath.get(cacheKey);
        if (cached && "bitrateKbps" in cached && cached.fileSize === fileStat.size && cached.modifiedAtMs === fileStat.mtimeMs && ((cached.rekordbox === null && !rekordbox) || cached.rekordbox?.analysisVersion === 3)) return cached;

        const metadata = await parseFile(filePath, { duration: true });
        const rekordboxTrack = await rekordbox?.match(relativePath);
        const durationSecs = rekordboxTrack?.durationSecs ?? metadata.format.duration ?? null;
        const bitrate = metadata.format.bitrate
          ?? (metadata.format.sampleRate && metadata.format.bitsPerSample && metadata.format.numberOfChannels
            ? metadata.format.sampleRate * metadata.format.bitsPerSample * metadata.format.numberOfChannels
            : null)
          ?? (durationSecs ? fileStat.size * 8 / durationSecs : null);
        return {
          id: stableId(cacheKey),
          volumeId: volume.id,
          sourceName: volume.name,
          relativePath,
          title: rekordboxTrack?.title || metadata.common.title?.trim() || entryTitle(relativePath),
          artist: rekordboxTrack?.artist || metadata.common.artist?.trim() || null,
          album: rekordboxTrack?.album || metadata.common.album?.trim() || null,
          hasArtwork: !!metadata.common.picture?.length,
          durationSecs,
          sampleRate: metadata.format.sampleRate ?? null,
          bitDepth: metadata.format.bitsPerSample ?? null,
          bitrateKbps: bitrate ? Math.round(bitrate / 1000) : null,
          channels: metadata.format.numberOfChannels ?? null,
          codec: metadata.format.codec ?? null,
          bpm: rekordboxTrack?.metadata.bpm ?? metadata.common.bpm ?? null,
          musicalKey: rekordboxTrack?.metadata.musicalKey ?? metadata.common.key?.trim() ?? null,
          rekordbox: rekordboxTrack?.metadata ?? null,
          fileSize: fileStat.size,
          modifiedAtMs: fileStat.mtimeMs,
        };
      } catch {
        failures.push(relative(volume.rootPath, filePath));
        return null;
      }
    });
    if ((await stat(volume.rootPath).catch(() => null))?.dev !== device) {
      throw new Error(`${volume.name} disconnected during the scan. Reconnect it and try again.`);
    }
    if (paths.length && !tracks.some(Boolean)) throw new Error(`No readable audio files found on ${volume.name}. Check the files and drive permissions.`);
    if (automatic && !paths.length) return { indexed: 0, skipped: 0, scannedAt: previous.scannedAt };
    scannedTracks.push(...tracks.filter((track): track is LocalLibraryIndex["tracks"][number] => track !== null));
  }

  // Keep other connected sources active on arrival. Only replace tracks
  // for drives we actually scanned, retaining offline catalogs and cue IDs.
  const scannedIds = new Set(selected.map(v => v.id));
  const selectedVolumeIds = mounted.filter(v => scannedIds.has(v.id) ||
    (v.selected && (automatic || (visibleIds && !visibleIds.includes(v.id))))).map(v => v.id);
  const index: LocalLibraryIndex = {
    version: 3,
    selectedVolumeIds,
    excludedVolumeIds: [...excluded],
    tracks: [...previous.tracks.filter(track => !scannedIds.has(track.volumeId)), ...scannedTracks],
    scannedAt: new Date().toISOString(),
  };
  await writeIndex(index);
  return { indexed: scannedTracks.length, skipped: failures.length, scannedAt: index.scannedAt };
}

function entryTitle(relativePath: string) {
  const filename = relativePath.split(sep).at(-1) || relativePath;
  return filename.replace(/\.(wav|mp3|aiff?|flac|m4a|aac)$/i, "");
}

export async function listTracks(snapshot?: LocalLibraryIndex): Promise<LocalTrack[]> {
  const [index, mounted] = await Promise.all([snapshot ?? readIndex(), discoverVolumes()]);
  const mountedIds = new Set(mounted.map((volume) => volume.id));
  const selectedIds = new Set(index.selectedVolumeIds);
  const performance=await readPerformanceMetadata(mounted);
  const artwork = new Map(await Promise.all(mounted.map(async volume => [volume.id, await readUsbArtwork(volume.rootPath)] as const)));
  return index.tracks
    .filter((track) => selectedIds.has(track.volumeId))
    .map((track) => {
      const imported = artwork.get(track.volumeId)?.[artworkKey(track.relativePath)];
      const metadata=performance(track);
      return { ...track, ...(metadata?{performance:metadata,...(metadata.bpm?{bpm:metadata.bpm}:{}),...(metadata.musicalKey?{musicalKey:metadata.musicalKey}:{})}:{}), available: mountedIds.has(track.volumeId), ...(imported?.relativePath === track.relativePath ? { hasArtwork: true, artworkVersion: imported.verifiedAt, soundcloudUrl: imported.url, soundcloudArtist: imported.uploader } : {}) };
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}

export async function resolveTrackPath(trackId: string) {
  const [index, mounted] = await Promise.all([readIndex(), discoverVolumes()]);
  const track = index.tracks.find((candidate) => candidate.id === trackId && index.selectedVolumeIds.includes(candidate.volumeId));
  const volume = mounted.find((candidate) => candidate.id === track?.volumeId);
  if (!track || !volume) return null;

  const candidate = resolve(volume.rootPath, track.relativePath);
  const canonical = await realpath(candidate).catch(() => null);
  const canonicalRoot = await realpath(volume.rootPath);
  if (!canonical || (canonical !== canonicalRoot && !canonical.startsWith(`${canonicalRoot}${sep}`))) return null;
  return { path: canonical, track, volumeRoot: canonicalRoot };
}
