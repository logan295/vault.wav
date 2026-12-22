import assert from "node:assert/strict";
import { mock } from "node:test";
import childProcess from "node:child_process";
import fs from "node:fs";
import { EventEmitter } from "node:events";
import { PassThrough } from "node:stream";

// Simulate the macOS reader on any host. Do not consult the user's player.
const stdout = new PassThrough();
const watcher = Object.assign(new EventEmitter(), { stdout, kill: () => stdout.end() });
mock.method(childProcess, "spawn", () => watcher);
const exists = fs.existsSync;
mock.method(fs, "existsSync", path => String(path).endsWith("/bin/media-control") || exists(path));
const { default: metadata } = await import("../desktop/now-playing.cjs");
mock.restoreAll();

const spotify = { playing: true, bundleIdentifier: "com.spotify.client", title: "Signal", artist: "A" };
const chrome = { ...spotify, bundleIdentifier: "com.google.Chrome", title: "Waves", artist: "B" };
assert.deepEqual(metadata.identify(spotify, []), { source: "Spotify", title: "Signal", artist: "A" });
assert.deepEqual(metadata.identify(chrome, ["Google Chrome Helper"]), {
  source: "Google Chrome", title: "Waves", artist: "B",
});
assert.equal(metadata.identify({ ...chrome, contentItemIdentifier: "https://soundcloud.com/a/b" },
  ["Google Chrome"]).source, "SoundCloud · Google Chrome");
assert.equal(metadata.identify({ ...spotify, playing: false }, []).title, "");
assert.equal(metadata.identify(spotify, ["Music"]).title, "");
assert.equal(metadata.identify(chrome, ["Spotify", "Google Chrome"]).title, "");
assert.equal(metadata.identify(null, ["VLC"]).source, "VLC");
assert.equal(metadata.identify(null, []).source, "");
mock.timers.enable({ apis: ["setTimeout"] });
const events = [];
const reader = metadata.observe("/test", ({ nowPlaying }) => events.push(nowPlaying));
const send = payload => stdout.write(JSON.stringify({ payload }) + "\n");
reader.sources('["Google Chrome Helper (Aperitif)"]');
send({ ...chrome, artist: "Previous artist" });
mock.timers.tick(150);
send(chrome);
mock.timers.tick(500);
assert.deepEqual(events.filter(e => e.title), [{ source: "Google Chrome", title: "Waves", artist: "B" }]);
send({ ...chrome, title: "New song" });
send({ ...chrome, playing: false });
assert.equal(events.at(-1).title, "");
mock.timers.tick(500);
assert.equal(events.at(-1).title, "", "pause cancels the pending title");
send(chrome);
reader.sources('["Spotify"]');
mock.timers.tick(500);
assert.deepEqual(events.at(-1), { source: "Spotify", title: "", artist: "" });
reader.stop();
mock.timers.reset();
console.log("PASS: player metadata, app handoff, browser source, silence and simultaneous players");
