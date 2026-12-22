# .womp desktop — build context and handoff

## December 21, 2026 · 0.1.28

The [Red Rocks show](RED_ROCKS.md) adds six synchronized wall looks, moving heads and laser sequences to the concert preview, detached stage and classic Godot output. The desktop app includes USB monitoring, deck and cue updates, 13 venue choices, the shared concert renderer and a silent drop preview. See [project media skills](../.agents/skills/README.md) for offline review tools.

The public Apple Silicon build starts with an empty library and includes the Mantissa bank and procedural visuals. Local imports, saved cues and playlists stay in the user's application data. For a public build, set `NEXT_PUBLIC_WOMP_PUBLIC=1` for **both** the Next build and desktop packaging. Use Node 24, macOS developer tools and `WOMP_GODOT_APP` pointing at Godot 4.8.

```sh
npm ci
export NEXT_PUBLIC_WOMP_PUBLIC=1
export WOMP_GODOT_APP=/Applications/Godot.app
npm run build -- --webpack
npm run desktop:package
```

## Earlier build notes

November 14, 2026. Release 0.1.5 adds beat-reactive video and all four KETAMIND loops while retaining the corrected 0.1.4 laser choreography. The product direction is Spotify-style library browsing combined with a compact, Rekordbox-inspired performance desk and a music-driven virtual stage.

## 0.1.5 beat-reactive VFX and KETAMIND

All videos respond to the shared beat, bass, attacks and drop clock. Automatic visuals retain generative builds, switch to prewarmed videos on drops, and keep a fallback visible while media loads. Curated Mix includes twenty-two Mantissa additions interleaved with the four KETAMIND clips; Visuals → Controls → Auto Drop Bank → KETAMIND Only runs the branded rotation. Acid Rat, Logo Orbit, Hypnotic Swallow and Mono Funk Swallow are included, with four distinct heavy-drop treatments. Manual clips remain held; freeze, pause, blackout and pitched playback retain clock-correct behavior. See `BEAT_REACTIVE_VFX.md` for implementation details. Package checks validate all four custom videos/posters and compiled catalog labels. The actual ArenaLasers function is byte-identical to 0.1.4, with its renderer regression tests still passing. New HorseTinder artwork is isolated for a future update and is outside this release.

## 0.1.4 laser behavior correction

The automatic drop path had replaced the existing drop patterns and dedicated eye-projector choreography with four generic fan poses. Additional rig-family gating abruptly hid projector groups. The correction restores the original drop reveal/crossfire/ribbon/helix progression and independent eye sequence, removes that extra family suppression, and resets spatial interpolation on drop onset so the first pose is immediate. Shared audio-clock timing, prepared grids, saved drop cues, bounded rays, camera-near beam handling, manual patterns and VFX controls remain in place. `scripts/check-laser-renderer.mjs` exercises the actual instanced renderer to check final eye targets, roof-bank visibility, immediate drop poses and finite matrices. The two previously imported KETAMIND custom loops are included; the third isolated tunnel loop is reserved for a future update.

## Coordinated 0.1.3 release

All participating chats work in this repository. The Perform chat owns final integration, packaging and installation; the VJ/stage chat hands off source changes and does not install a competing build. The canonical installer is `Womp-Latest-arm64.dmg` in the November 13 `wor/outputs` directory; its adjacent `Womp-Latest.json` records the build ID, artifact checksum and verification. Root and desktop package versions are both derived from `package.json`.

- RGB raster tiles use native device pixels and integer translation, with stable source-anchored spectral envelopes. Playback does not repeatedly stretch or recolor the texture. Rekordbox three-band is the default style.
- Direct DJ play, hot cues and held cue bypass launch quantization. Normal-speed playback bypasses pitch DSP; pitched cue/seek discontinuities rebuild the DSP pipeline to discard prior audio. Scheduled performance launches still follow the musical clock. Output-device buffering remains hardware dependent.
- The music browser has a keyboard-accessible draggable divider, compact live decks, searchable playlist navigation, stable virtual rows and coalesced background requests. Deck grid columns shrink correctly at the minimum 760 × 600 window size; both track-load buttons remain accessible.
- Analyze uses a native top-layer dialog with a persistent close button, Escape handling and a separately bounded body.
- Library and USB pages share navigation, modern dark surfaces and responsive detail panels. Hidden previews stop rendering; unchanged library requests use conditional caching.
- The festival stage redesign and shared song-clock choreography ship together. See `FESTIVAL_VFX.md` for stage geometry and VFX context.
- Original venues remain selectable alongside the new designs. Choosing a venue preserves show output settings. Every Auto Show entry point performs the same complete reset, including clearing temporary laser cue previews.
- Automatic visuals use a section-aware generative score evaluated on the audio clock, replacing fixed-time video/generative alternation. Builds introduce the palette, drops reveal the laser rig and visual impact, and eight-beat motifs hold between transitions. Manual VFX and color controls remain available.
- Prepared Perform BPM and first-beat corrections take priority over imported metadata. Saved Drop-labeled cues and manual drop markers define the authoritative release schedule; automatic detection is used when no authored drop cues exist. Unprepared tracks still need analysis/grid verification for precise musical alignment.
- Preview Drop is directly beside Auto Show and Run Song Show, available without a loaded track.
- The Bass Impact / Mantissa bank includes eighteen additional CC0 loops, plus four previous Mantissa additions. The twenty-two video files and twenty-two posters are recorded in `public/vj-loops/bass-impact-manifest.json`; `scripts/check-vfx-expansion.mjs` verifies packaged hashes and the compiled catalog. Future bespoke KETAMIND artwork is a separate additive update, outside this frozen 0.1.3 package.

## Desktop delivery

- Electron 45 desktop shell, Next.js 16 / React 19 application, Three.js / React Three Fiber stage renderer.
- macOS arm64 (Apple Silicon) is the packaged and locally checked target. Intel, Windows and Linux installers have not been produced for this release.
- The app includes its runtime; installed users do not need Node or a development server. Open the DMG and drag Womp into Applications.
- Local web UI binds to `127.0.0.1:3147`; live timing bridge uses port 3148. Close a separately running development server before launching the desktop app.
- User indexes, playlists and VFX imports live outside the app bundle. File → Open app data folder locates the desktop data directory. Updating the app preserves that directory.
- The public DMG starts without the developer's library index or playlists. Music must be added/scanned on the destination Mac. Existing local data is not replaced.
- This is a development desktop build, not a notarized commercial installer. Do not describe it as Apple-notarized or universally compatible.

## Local music library

USB/source scanning, original-location audio playback, search, artwork, playlists, playlist covers, virtualized track lists, metadata preparation, waveform caching and analysis are implemented. Mounted macOS drives are discovered under `/Volumes`. Missing/disconnected sources remain dependent on their original files becoming available again. Rekordbox USB/XML metadata supports cues, BPM, first-beat anchors and export workflows; see the README and USB guide for supported paths. Optional cloud upload code is separate from the local-first workflow.

## DJ / Perform workspace

`/perform` has a two-deck DJ view, four-deck performance view, loop view and controller view.

- Two full-width scrolling RGB waveforms share a centered playhead and musical time scale. Zoom controls change the visible beat span. Upper waveforms support click-to-seek and pointer scrubbing; the compact track overview supports direct position seeking. Tracks can be dragged from the browser onto a deck or its mixing lane.
- Clicking a mixing waveform focuses it for keyboard navigation: Left/Right jump one beat; Shift + Left/Right jump four beats.
- A compact center mixer provides channel level, trim, three-band EQ, filter, cue routing, mute/solo, echo, output meters and crossfader. The library height and mixer/sidebar widths can be adjusted. Smaller screens reserve space for the operating controls.
- Play/pause, master-deck selection, beat sync, tempo, master tempo/key lock, key shift and key sync are present. The clock can be owned by a deck or the header. This is a local musical clock, not Ableton Link.
- CUE returns/stops a playing deck; while paused it sets the cue at the current position and previews while held, returning on release. Pressing Play during held cue latches playback. Eight colored hot cues have set/play/clear modes; Shift-click also clears. Empty pads set a cue, saved pads launch it. Phrase fill populates empty slots without replacing existing cues.
- Per-deck Q snaps newly set cues and loop endpoints to the track's beat grid. Its accuracy depends on BPM and first-beat preparation. Analyze/edit beat grid remains available.
- Auto loops support 1/4, 1/2, 1, 2, 4, 8, 16 and 32 beats; IN/OUT sets a manual loop, AUTO/EXIT engages/exits, and halve/double changes loop length. Active loop ranges are drawn on the waveforms.
- Beat jump supports 1/2 through 64 beats. With a loop active it moves the loop and playhead together while retaining loop duration. Ordinary jumps retain the selected musical interval and clamp to track boundaries.
- Cue/metadata persistence and Save/Recall State exist. A saved state is distinct from the audio files themselves.

Waveform and jog interaction currently seeks/scrubs the playback position; full vinyl scratch audio emulation is not implemented. Do not claim feature parity with Rekordbox.

## Audio and FLX10

Web Audio playback includes the bundled SoundTouch worklet for key-preserving tempo changes and independent pitch shifting. The desktop native audio helper and output worklet support device/channel routing for separate master and headphone outputs. The default stereo route does not imply a separate physical headphone output. Device selection is under Controller & audio.

An FLX10 MIDI mapping handles supported transport, mixer, browsing, cue and jog messages. Hardware support is MIDI-oriented: FLX10 HID displays, full controller firmware integration, system audio capture and a standalone installed audio driver are not included. Automated message/routing checks are not proof of testing every physical controller function. The File menu's optional FLAC conversion depends on a local ffmpeg installation; it does not download or bypass protected Spotify audio.

## Stage and laser show

The show can follow .womp library playback or external Rekordbox timing. The external route uses the local timing bridge and the separate Rekordbox/TimecodeLink setup described in `docs/rekordbox-live-sync.md`. It follows timing/track data; it does not carry DJ audio.

The compact live booth includes a live stage monitor, camera selection, laser/lighting/visual/stage banks, output faders, blackout and held flash. Detached stage output shares show state and timing through BroadcastChannel. The booth preview uses a lower-resolution 48 FPS rendering path to leave resources for the show.

Venues include Finger Club / Eye Rig, The Shrine, Circular Arena, Festival Mainstage, Orbital Portal, Laser Cathedral, Warehouse Floor, Prism Temple, Bass Bunker and Halo Arena. These are code-built virtual environments.

Finger Club follows the supplied concert references: two peach finger characters with raised bent arms and fists, expressive faces and eye lenses; a central diamond LED, flanking cutout chevron wings and separate diagonal LED blades; four eye origins plus eighteen additional laser projectors; a mirror ball, trusses, stage, speakers and rear control desk. It is a stylized reconstruction, not a photogrammetry scan or an exact venue replica.

Lasers default to Drops only. Other release modes include arrangement, manual always-on and off. Scanner speed, pattern, fan, beam width, density, banks, color, drop hold/punch and eye-only rig control are exposed. Slow integrated motion avoids jumping scanner phase when speed changes. The pattern bank includes lattice, fans, iris, helix, curtains, wave ribbons, prism and slow pendulum looks.

Drop detection looks for sustained bass/energy returns and suppresses ordinary repeating kicks and isolated hits. Choreography progresses from an opening reveal through a short cut, alternating banks and longer musical phrases. Eye projectors have separate reveal/crossfire/wave/rotating fan targets and brighter drop output. Detection is heuristic; different tracks and beat-grid preparation can affect timing.

**Preview drop — no song needed** runs a silent four-beat buildup and four-bar drop, animates the actual stage rig, then stops automatically. It does not seek or play the music transport. A stop button is available during the preview; blackout still wins. It can be triggered from laser controls or beside projection mapping controls.

## VFX and projection mapping

The visual library includes existing VJ packs plus sixteen curated ImmerGround CC0 clips. Attribution/source URLs are in `public/vj-loops/SOURCES.md`; that list is authoritative for individual asset provenance. Do not assume unrelated imported/user clips have the same license.

Local H.264 MP4 import supports clips up to 150 MB and generated thumbnails. Video textures are pooled by source to reduce duplicate decoders. Fit/fill, speed, saturation, mirror, freeze, linked auto walls and musical auto-change intervals are exposed. Additional generative studio looks are available without video files.

Procedural mapping paints the finger bodies and venue wall surfaces. Eight modes include ripple contours, liquid interference, kaleidoscope, woven ribbons, hyperspace spiral, chromatic cells, fractal inversion and prismatic mandala. Brightness, scale and speed are adjustable. Trip preset selects a stronger fractal treatment; drop onset adds a brief mapping brightness accent.

All laser, lighting and projector mapping output described here is virtual rendering. There is no ILDA, DMX, Art-Net, physical laser calibration or real projector mapping output in this release.

## Main implementation locations

| Area | Paths |
| --- | --- |
| Desktop shell / native output | `desktop/main.cjs`, `desktop/preload.cjs`, `desktop/audio/` |
| Desktop packaging | `scripts/package-desktop.mjs`, `scripts/build-native-audio.mjs` |
| DJ layout / browser | `src/components/perform/` |
| DJ transport / clock / routing | `src/lib/perform/engine.ts`, `clock.ts`, `hardware.ts`, `flx10.ts` |
| Waveform drawing | `src/lib/perform/draw-waveform.ts`, `src/components/perform/mix-waveforms.tsx`, `waveform.tsx`, `use-wave-scrub.ts` |
| Show / booth | `src/components/laser-show-renderer.tsx`, `compact-show-console.tsx` |
| Venue models / atmosphere | `finger-club-venue.tsx`, `circular-arena.tsx`, `shrine-venue.tsx`, `venue-atmosphere.tsx` in `src/components/` |
| Musical show policy | `src/lib/local-audio/{arena-drops,laser-policy,drop-choreography,drop-preview,song-show}.ts` |
| VFX | `src/lib/vfx/`, `src/components/vfx-video-material.tsx`, `vfx-import.tsx`, `src/app/api/local/vfx/` |

## Build and validation

Use Node 24 and the committed npm lockfile. Next.js 16 has breaking changes: read the relevant bundled documentation before changing framework code, per `AGENTS.md`.

```sh
npm ci
npm run build
npm run desktop:package
```

Packaging defaults to an empty starter library. For a private development bundle only, `WOMP_INCLUDE_SEED=1` opts into copying local library/playlist seed data. `WOMP_DESKTOP_OUTPUT` selects the package output directory. The native helper is built by the packaging script; building it requires the macOS compiler/toolchain. Package on the intended architecture rather than assuming a universal binary.

The distributable DMG contains `Womp.app` and an Applications shortcut. Verify it using `hdiutil verify`. Attach read-only to check that the app's embedded `.next/BUILD_ID` matches the production build. Keep installers as GitHub release assets rather than Git blobs.

Relevant checks include:

```sh
node scripts/check-perform.mjs
node scripts/check-perform-audio.mjs
node scripts/check-flx10.mjs
node scripts/check-laser-show.mjs
```

Other focused checks cover native/output worklets, artwork/waveform caching, metadata, playlist portability, Rekordbox export and VFX import/range streaming. Some require an isolated local index/server or compiled native helper; inspect each script before running it against user data.

For the latest changes, production builds and targeted lint/type checks passed; engine tests cover cue behavior, quantized/fractional loops, loop resizing and moving loops with beat jump. Laser tests cover release boundaries, sustained-drop detection, drop progression, bounded eye targets and silent preview timing. Local UI checks exercised laptop-sized deck/booth layouts, loaded waveforms, loop regions, beat jump, keyboard focus/navigation, the installed app and silent drop rendering. The native automation surface could not complete a pointer-drag verification, so do not describe that gesture as separately end-to-end certified. No full physical FLX10 or touring-show certification is implied.

## Next useful work

Validate physical FLX10 mappings and separate headphone/master routing on the target hardware; continue improving waveform spectral presentation, scratch behavior and cue ergonomics; refine venue geometry and drop timing across more music; add signed/notarized installers and repeatable release automation. Keep DJ engine/hardware work coordinated with venue/UI changes, and avoid treating built app bundles, local user indexes or generated `work/` folders as source files.

## Expanded Finger Stage and timing follow-up

The newer local desktop build expands Finger Club to a 36-unit-wide room, a 30-unit-wide stage with stairs/risers, larger fingers, eleven shaped video surfaces, twenty-two laser projectors, eighteen moving heads and twenty-four audio-driven accent fixtures. Side diamonds, chevrons and circular panels sit at different depths. New lighting choices include Build ladder, Spiral bloom, Orbit sweep, Audience sweep and Drop punches, with direct automatic build/drop presets.

Drop analysis now uses 5–20 ms bins at the available envelope resolution, relative loudness thresholds, sustained-tail rejection and transient-edge refinement. Synthetic off-grid quiet-edge fixtures passed a 21 ms onset tolerance; this is not a measured guarantee for arbitrary music or the complete audio/display pipeline. Local rendering samples the current playback clock each frame. Detached timing updates run at roughly 30 Hz, with stable empty cue arrays to avoid unnecessarily resending full waveform state. Drop scanners have an added continuous fast phase, shorter beat subdivisions, a shorter reveal cut and a white onset accent. Automatic lighting builds toward the next known drop and then hands off to the laser reveal.

Earlier/later calibration buttons adjust the visual offset in 20 ms steps. Mark drop at playhead stores per-track onset corrections in local browser/app storage and takes precedence over nearby automatic detections. Pause/seek to the desired transient before marking for precise correction. Clear marked drops restores automatic detection for that track.

## Coordinated performance score

`src/lib/local-audio/show-director.ts` now owns automatic drop choreography. Music auto uses one eight-beat motif across the rig with a one-beat transition between motifs. Eyes lead; ceiling fans hold; floor banks answer on alternating bars. Finger Club trades complete mirrored projector families and reserves the full rig for the opening hit. Manual pattern/bank selection remains an override, and flash retains full-rig priority. Automatic colors hold a restrained style palette rather than following short-term feature fluctuations. Buildups pre-position the laser fans while output stays closed.

Lighting → Motion exposes Cinematic, Club and Peak performance styles, Lighting depth and Show contrast. Added lighting looks include Symmetric arch, Low ceiling, Stage silhouettes, Prism chase and Wide wash. Auto show / Run song show restore drops-only release so buildups remain lighting-led. Choosing a performance style clears manual pattern overrides and restores automatic lighting. `scripts/check-show-director.mjs` checks shared timing, straight fan geometry, continuous phrase boundaries, predictable bank/family cues and speed controls.

## Perform positioning and console polish · 2026-11-14

The two-deck surface retains the stacked and overview waveform snapshots. Each deck now has an always-visible Position strip: ±10/20/50 ms or one source beat, a millisecond readout, and Match phase. Match phase moves to the nearest actual master-deck beat phase immediately, without changing BPM, grid metadata, sync state, or paused/playing state. Use Beat Sync separately for tempo following; use Analyze / edit beat grid for permanent grid corrections. Waveform scrubbing and jog seeking remain available.

The browser uses consistent 44px virtual rows, artwork, title/artist/album hierarchy, retained waveform previews, and explicit 1/2 deck-load buttons. Enter loads the selected track into the active deck, Shift+Enter into the other deck; arrow keys move library selection. Loop and beat-jump controls have separate rows; hot cues use four columns/two rows. The scoped skin lives in `src/components/perform/perform-polish.css`.

Validation: `scripts/check-perform.mjs` includes manual phase matching against the master, transport/tempo preservation, non-quantized correction, fine nudge precision and bounds. Production build and browser workflow checks cover both deck loads, 10ms nudges and phase matching. Desktop session was playing during delivery, so it was preserved; install the Perform Polish DMG after stopping playback.

## Expandable Perform library and shared branding · 2026-11-14

Removed the library height cap that reserved the full deck surface. Browser height now reaches the workspace height minus a compact 240px show surface; dragging upward changes to compact deck headers, overview waveforms, position controls, transport in the mixing lanes, channel levels/cue and crossfader. Show decks restores full controls; Expand library, double-clicking the separator and Home/End provide alternatives to dragging. The divider has a 23px hit target and a visible drag hint. Layout height remains saved locally.

The sidebar has a separate search across saved playlists and USB playlist names/folders, saved/USB tabs, clear counts, readable playlist names and source paths, collection/artist/album/recent shortcuts and a separately scrolling navigation area. Search clears the collection shortcuts to prioritize results, resets navigation scroll, and retains playlist selection. Existing track search remains scoped to the chosen playlist.

Shared `WompBrand` and `public/womp-mark.svg` give the app corners a white framed green disc, lowercase wordmark, consistent sizing and focus treatment. The existing desktop icon was kept unchanged. UI checks: max-height keyboard expansion, full/compact buttons, cross-source search and selecting the Waakan USB playlist (53 tracks). Production build and focused ESLint checks passed.

## USB pages and responsive player · 2026-11-14

USB library and guide now share `LibraryPageShell`, the framed WompBrand, sidebar navigation, green hero panels, pill actions and consistent typography. USB tracks use virtual 62px rows with aligned columns; search, source filtering and title/BPM/duration sorting preserve the existing detect/scan/play behavior. The guide has section links, setup steps, format cards and expandable questions.

Docked track details no longer cap or internally scroll/crop playlist sections. The playlist picker uses responsive tiles, metadata uses compact columns and the waveform/art scale at smaller heights. Verified at 1024×640 with the playback bar visible: panel bottom 528.6px, playlist bottom 478.7px, detail scrollHeight=clientHeight=343px. The desktop bundle contains build KANd_NoFyl5Szn8XTWrtU; previous app preserved under work/browser-resize.

## Perform hardening · 2026-11-14

The two-deck transport and saved hot cues now launch immediately instead of waiting for Global launch quantize. Four-deck/explicit quantized engine launches and Beat Sync remain clock-scheduled. Manual launches no longer add a 5ms source offset; click-suppression attack/crossfade and bus ramps are shorter. Cue audio is triggered before cue metadata persistence. Unity/no-key-shift playback bypasses SoundTouch; key-lock at changed speeds and key shift still engage it. This removes avoidable software waits; end-to-end device/DSP latency is not a measured zero-latency guarantee.

Rekordbox 3-band is the default via a versioned display preference. RGB remains optional with a source-anchored five-column envelope filter and smoother spectral coloring. Large overviews draw from existing summaries rather than scanning millions of PCM samples on the UI thread. Tile height is stabilized and scrolling reuses cached source rasters. `check-waveform-render.mjs` verifies no PCM reads for summary overviews and no resampling/raster rebuild on fractional scrolling.

Full controls reserve 414px, allowing the browser to consume the remaining space. Search focuses expand browsing automatically; short windows switch to compact decks. Mixer dials have functional value rings/readouts and independently refreshed meters. Cue/pad feedback begins on press. Both analysis preferences and the deck beat-grid editor now use `ConsoleDialog`, with a persistent close header, native modal focus, Escape and backdrop dismissal, and a separately scrolling body.

Validation: engine regression checks cover immediate transport/hot cue/preview timing and conditional pitch routing; focused ESLint and production build pass. UI checks cover both dialog close buttons and Escape, a real hot cue, 1440×900 full controls with no clipped buttons/inputs, and 1024×640 with scrollWidth=clientWidth and scrollHeight=clientHeight. Final desktop build: id_LH6EgaFZNs9qvFZfoC. Built with the documented Next --webpack fallback because Turbopack failed while tracing an unrelated VFX virtualenv symlink under work/. No other agent’s virtualenv was changed.

Desktop startup verification found Webpack standalone tracing omitted `next/dist/lib/framework/boundary-constants`. The packager now includes complete Next/React core runtime packages in addition to the traced runtime. The packaged standalone server successfully served health, tracks, Rekordbox playlists and Perform on a clean port, then the installed desktop reported build id_LH6EgaFZNs9qvFZfoC on port 3147. User library data was preserved.

## Unified optics, smoke and fossil festival · 0.1.6 · 2026-11-14

One coordinated release includes the restored show/Perform work, fifteen new optical beam families, cleaner laser core/halo rendering, projector hardware, source-clock drop smoke and all eight KETAMIND loops (30 curated drop clips total). Festival mainstage is now Fossil / Festival Mainstage with a wide sculptural bone arch, horns, cutout skull, tusks, limestone materials, expanded LED canopy and warm uplights. The other venues remain selectable. See [LIGHTING_UPGRADE.md](LIGHTING_UPGRADE.md) for implementation, controls and validation.

Installed build `2gPDuS8rS7VD4TIchbfZg`; canonical DMG SHA-256 `039d170f9ac9c1f08d2820a1253453deca9cf65febbcb2a172a08b9c0b13806a`. Native launch, matching health ID and independent installed eight-loop / 22-added-media checks passed. DMG integrity VALID.

## Horse Tinder and KETAMIND morph · 0.1.7 · 2026-11-14

Media-only follow-up preserves the 0.1.6 stage, renderer, lighting, smoke and scanner files byte for byte. Added four Horse Tinder clips (Neigh Storm, Horse Tinder Swiper, Stable Match, Neigh DMs) and the 16-second KETAMIND horse morph. KETAMIND now has nine clips; its automatic curated mix has 31 entries. Existing media ordering remains unchanged.

Route: Visuals & lighting → Live console → Visuals → Clips → Collection: Horse Tinder / Meme. Click Play VFX Horse Tinder Swiper for the phone-card sequence. For the new morph, choose KETAMIND / Custom and the second clips page. Source, packaged and installed verification scripts compare all videos/posters and compiled labels. The four-cycle morph also passed encoded seam/internal-cycle, full-decode and bounded-motion checks in the media chat.

Delivered build `vCKR29HtTJab9PEgfe_OH`; DMG SHA-256 `06ca482995a5f4e4425097c34d439617bd015cefc7f43caeaa3eb46b39ef5d71`. Installed Horse Tinder collection and Swiper stage output verified, new morph selected on page 2/2, no browser errors. Native title v0.1.7 and967-track/3-playlist library verified. Library/playlists JSON unchanged across installation.

## Unified console, adaptive visuals and venues · 0.1.8 · 2026-11-14

The console keeps a larger stage monitor centered between control banks on wide windows and beside the selected bank on compact windows. All existing options remain: paged motion cards show small schematics, the Optics bank distinguishes fan/prism/iris/gobo/frost families, and Focus & smoke has its own compact page. Shared faders/selects/palette buttons use a consistent dark/green visual language. VFX clips have search and twelve smaller cards per page. Laser audition paging preserves original pattern indices. Output faders stay pinned. At760×600 the console scrollWidth/clientWidth=760 and scrollHeight/clientHeight=600; main Lighting Perform controls295/295px and clip grid163/163px; Fire smoke remains inside the bank.

Adaptive trip explicitly selects the live GPU logo/rat/two-horse morph, with depth and palette controls. Source-time sequencing accelerates continuously through real and synthetic preview drops; live audio changes deformation without extra video decoders. Fifteen KETAMIND masters/posters and four Horse Tinder clips are packaged, with37 curated brand/bass drop sources. See ADAPTIVE_MENAGERIE.md.

Twelve non-circular venue profiles receive static batched architectural dressing: structure, suspension, equipment, grilles, rails and surfaces. Existing character sculptures, screens, fixture positions and laser targets remain. Circular arena is preserved as the baseline. Actual CUA selection and screenshots cover all twelve profiles at40% ambient in arena camera. Geometry, shader/source-clock, laser-renderer and audio regressions pass.

Delivered installed build `TM_BFcufXOJr3dNCHxvn2`; canonical Latest DMG SHA-256 `c19bedf790137e58b1fa9e3e3d1806ea4f954ecab2d959653b26086962718fee`. Native launch and live health match;15/4/22/4 packaged media checks and independent audit passed. Fresh production console has no browser errors. Library/playlists JSON unchanged. DMG integrity VALID.

## Black-stage recovery and visible cameras · 0.1.9 · 2026-11-14

The festival Booth view previously aimed above the audience at the dark sky. All eight camera poses are now derived from a tested pure helper; Booth looks toward crowd eye height while clearing the DJ desk, Stage wing looks across the stage, and view changes apply atomically. Arena framing is preserved. Arena/Booth quick buttons and a labeled View selector remain visible in the console header and inline/full stage. The <=540px legacy monitor-hiding rule is overridden; the paused monitor shows a Resume action.

Output notices explain Blackout, Master zero and restricted layers. Restore stage clears blackout/muted master/restricted layer and returns to Arena without resetting music position or the selected VFX. StageGraphicsSurface reports a lost WebGL context and offers Reload stage view without resetting show/transport state. Canvas graphics and DPR config have stable identities. Context-handler recovery was exercised with a synthetic nonbubbling context-loss event; physical GPU device loss was not induced.

CUA verified1280/760/388px preview/camera access, all eight views, ten Visuals/Lasers tab cycles, monitor pause/resume, and Blackout/Master-zero restore retaining Chrome tunnel selection. Camera all8×5-family checks, focused lint and TypeScript pass.

Adaptive visuals also receive readable phrase holds (normal15 beats with a one-beat morph; heavy windows use shared bar boundaries and half-beat morphs), stronger sustained drop deformation and a250ms song/seek handover. A real150BPM Griztronics analysis replay checked12600 frames and85.5% held poses. Real desktop playback is checked on the unified candidate before final publication. All15 KETAMIND clips,4 Horse Tinder clips,22 added Mantissa clips and4 SDF assets remain intact. Protected laser renderer/scanner/drop/song timing, optics, smoke and media manifests remain byte-identical to0.1.8.

Delivered installed build `hHJQE7YuhAq49R-LtVDtk`; canonical Latest DMG SHA-256 `afa8eb0a60132fb63812be8dd5d059b70749d546bdfe0fbe5e13d17dab30c0dc`. Native v0.1.9/health/library verified. Fresh packaged camera/restore/388px checks and installed-media hashes pass. Real Griztronics/Run It Back playback, first-drop crossing, subject holds, pause/seek and song switch passed in an independent client against installed3147 runtime; native window was left alone during user activity. DMG integrity VALID.


## Unified desktop 0.1.10 — 2026-11-15
Installed build `hp8h7GhXPsbnfRM689vBj`. Unified show envelope/drop corrections, Fossil scenery height/dimmer, brightness gains, retained Follow song shape selection, console music search and library layout polish. All15KETAMIND/4HorseTinder/22Mantissa/4SDF media gates passed; renderer/scanner/camera/director/audio/waveform tests passed. DMG verified. Library/playlists/performance metadata preserved. Installed production camera shortcuts/music search verified via independent browser. Native launch title verified; native stage automation timed out. Next Perform/FX/FullMix/trippy work is not included.


### Next source changes: Perform grid + RGB (not in installed0.1.10)
Root owns waveform.tsx/mix-waveforms.tsx/draw-waveform.ts, new waveform-style.tsx/beatgrid-controls.css, metadataPOSTmode and explicitgrid XMLexport. Auto grid is oneclick from deck/FullMix and preserveskey/hotcues; fullanalysis remains available. Pendinggridchanges serialized; 1/10/50ms nudges and importedRekordboxgridrestore. Shared persisted selector retains originalRGB/threeband/blue and adds layeredRekordboxRGB with fixedcachedphysicalpixels. XML includes TEMPO onlywithknownfiniteanchor using official spec https://cdn.rekordbox.com/files/20200410160904/xml_format_list.pdf . Renderer quickTrippyshowbuttonadded incompactconsole. ParentFXchat ownsengine integration and sharedworkspace; mediachat owns FullMixfiles. No concurrentengineedits. FocusedTS/lint, waveformcache and XMLexportregressionspassed. Installed0.1.10 remains unchanged until unified0.1.11freeze.


### Rekordbox compatibility dependency review — 2026-11-15
Reviewed https://github.com/dylanljones/pyrekordbox (README, MIT LICENSE, pyproject.toml). Useful optional XML/ANLZ/OneLibrary interoperability and fixture validation; existing scripts/mirror-native-playlists.py already imports OneLibrary for device-specific offline work. Current master requires Python>=3.11, numpy, SQLAlchemy, sqlcipher3-wheels and supporting libraries. No new Python runtime/dependency is added to0.1.11 or audio/render paths. New feature development points to https://github.com/dylanljones/rbox with JS bindings; current repository is GPL-3.0 and explicitly early-stage, so not adopted in this release. This review does not claim native Rekordbox playback/analysis equivalence or universal device writeback.


## Unified desktop0.1.11 — 2026-11-15
Installed and native-launched build `guPrZvmgF21TqkfN17RMz`; Full Mix selected in actual desktop. Includes shared4deck mixer,6Color/14BeatFX,10TrippyGPUmotifs/dropbranding, referenceDJ3Band/thinpixelgrid, all4waveformstyles, importedgridpriority/decimalfallback, compactTree/Column/source rail/subbrowser. Production1280/760x600 checked: no horizontal overflow; crossfader visible; default upper pane cannot focus-scroll toolbar; grid popup close works, compact inlinealignment moves into grid dialog. Official XML TEMPO export checked independently. All show/audio/media/package gates passed and independently audited. DMG VALID, SHA256 57a08a709953185d1abe82d753b7c01074f5b9662ef8ceb92605ae913af5e71d. Library/performance bytes unchanged; playlist content/order exact, USB connected true→false is only playlist byte change. Final drive offline: reconnectKETAMIND to test its tracks; earlier actualtracktests passed before unplugged. Canonical outputs/Womp-Latest-arm64.dmg and Womp-Latest.json updated. pyrekordbox optional review kept out of playback runtime; no GitHub publish claimed.

## Desktop 0.1.12 — connected KETAMIND and Perform polish

Final installed build: `gygMCqmHAXWOPA7JkLbmv`. Canonical DMG and manifest live in `Womp-Latest-arm64.dmg` and `Womp-Latest.json`. Native launch confirmed version 0.1.12, matching health build, 967 tracks and three playlists. Previous app and complete library JSON backups are under `work/release-0.1.12`.

KETAMIND now defaults to a continuous geometric show with 8/16-bar chapters, four-beat blends, cross-song phase continuity, preserved partial morphs and tempo-aware handovers. Horse/rat/mixed character selections are retired from catalog, auto and manual playback; physical archive files remain for compatibility. Ten live motifs remain. Other tracks follow detected sections; this is not a claim of universal perfect song analysis.

Hot Shot (Original Mix), Liquid Stranger/Ahee, track `c94d356baa6275f226731657`, has a strict identity-matched authored arrangement. USB beat anchor 0.025 seconds, BPM146, decoded duration185.142875 seconds. PCM low-frequency energy confirms drops13.176/39.477/105.230; imported generic early104.495 is deliberately not used. Shared arrangement profile coordinates visuals, global section status and lighting, with quiet intro/outro. Root production playback verified the third drop with clean wordmark visuals and beams. Proof: `outputs/ketamind-hot-shot-final.png` in the canonical output directory.

Perform sub-browser now has dense Summary/Album cells, real source/cue status, 44/28px modes, independent search and keyboard selection. Fixed short-height deck grid collapse and footer overflow so loop and beat-jump controls remain visible at760x600. Verified1280x720 and1600x1000 as well. Existing waveform modes and Full Mix remain available.

Validation: production build, full typecheck, focused lint, connected VFX/arrangement/waveform/grid/Perform/audio/show/director/scanner/actual laser renderer regressions passed. Five final runtime package gates and independent package audit passed. DMG checksum verified VALID. GPU tests confirmed exact first-frame drop impulses, partial handover continuity, pause and tempo behavior without shader errors. Core laser/scanner/envelope/director files retain0.1.11 bytes; renderer changes integrate VFX and authored arrangement rather than replacing laser algorithms. Installed app is left open for user testing. No GitHub upload was performed in this release step.

## Desktop 0.1.13 — AIFF playback hotfix

AIFF/AIF tracks were streamed as original bytes with a hardcoded WAV content type. Chromium does not reliably decode AIFF, affecting both library media playback and Perform decodeAudioData. The shared stream route now prepares a cached float32 PCM WAV through macOS Core Audio (`/usr/bin/afconvert`), requiring no external desktop dependency. Cache identity includes path, size, modification time and conversion version; concurrent conversions coalesce and publish atomically. Originals remain untouched. Existing MP3/FLAC/AAC/M4A streams now receive their proper content type. Byte and suffix ranges operate on the playback copy for correct seeking.

Validation: generated16/24/32-bit AIFF decoded PCM matches original exactly; concurrent requests/cache reuse/source preservation passed. Actual USB `bonkers x orbiix - alien funk.aif` converted and production endpoint returned valid171.6-second stereo44.1kHz float32 WAV. Explicit byte and suffix range requests returned correct206 responses. Typecheck, focused lint, production webpack build, Perform audio, KETAMIND and actual laser renderer regressions passed. Final package media/adaptive/Full Mix gates passed. VFX and laser source untouched by this hotfix.

The running user process was an old `work/dmg-latest/Womp.app` version0.1.0, not the current installed app. Computer-control service timed out twice, so automatic launch could not be verified; user should reopen the updated app at the canonical installed path. First AIFF load prepares its playback copy; subsequent loads reuse it.
