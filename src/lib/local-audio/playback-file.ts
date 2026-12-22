import { spawn } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, rename, stat, unlink } from "node:fs/promises";
import { dirname, extname, join } from "node:path";

const pending = new Map<string, Promise<string>>();
const mimeTypes: Record<string, string> = {
  ".wav": "audio/wav", ".mp3": "audio/mpeg", ".flac": "audio/flac",
  ".m4a": "audio/mp4", ".aac": "audio/aac",
};

/** Chromium cannot decode AIFF consistently. Cache a browser-compatible PCM copy,
 * keyed by source identity; never modify or replace the original USB file. */
export async function playbackFile(source: string): Promise<{ path: string; mime: string }> {
  const extension = extname(source).toLowerCase();
  if (![".aif", ".aiff", ".aifc"].includes(extension)) {
    return { path: source, mime: mimeTypes[extension] || "application/octet-stream" };
  }
  const info = await stat(source);
  const key = createHash("sha256").update(JSON.stringify([source, info.size, info.mtimeMs, "float32-v1"])).digest("hex");
  const root = dirname(process.env.VAULT_WAV_INDEX_PATH || join(process.cwd(), "var", "local-library.json"));
  const target = join(root, "playback-pcm", `${key}.wav`);
  if (await stat(target).then(file => file.size > 44, () => false)) return { path: target, mime: "audio/wav" };
  let task = pending.get(key);
  if (!task) {
    task = (async () => {
      await mkdir(dirname(target), { recursive: true });
      const temporary = `${target}.${randomUUID()}.wav`;
      try {
        await new Promise<void>((resolve, reject) => {
          // Core Audio ships with macOS; no Homebrew dependency in the desktop app.
          const mac = process.platform === "darwin";
          const child = spawn(mac ? "/usr/bin/afconvert" : "ffmpeg", mac
            ? ["-f", "WAVE", "-d", "LEF32", source, temporary]
            : ["-v", "error", "-nostdin", "-i", source, "-map", "0:a:0", "-c:a", "pcm_f32le", temporary]);
          let diagnostic = "";
          child.stderr.on("data", chunk => { diagnostic = (diagnostic + chunk).slice(-2000); });
          child.on("error", reject);
          child.on("close", code => code === 0 ? resolve() : reject(new Error(`AIFF playback conversion failed: ${diagnostic}`)));
        });
        if ((await stat(temporary)).size <= 44) throw new Error("AIFF conversion produced no audio.");
        await rename(temporary, target);
        return target;
      } finally { await unlink(temporary).catch(() => {}); }
    })();
    pending.set(key, task);
    void task.finally(() => { pending.delete(key); }).catch(() => {});
  }
  return { path: await task, mime: "audio/wav" };
}
