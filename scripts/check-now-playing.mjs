import assert from "node:assert/strict";
import metadata from "../desktop/now-playing.cjs";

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
console.log("PASS: player metadata, app handoff, browser source, silence and simultaneous players");
