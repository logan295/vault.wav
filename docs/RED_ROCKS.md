# Red Rocks • .womp 0.1.28

Open **Visuals & lighting**, then use the **Visuals** menu above the stage.
Choose **Red Rocks · Auto** or hold one of the six **RR** looks. To audition
the rig without playing music, pause playback and click **Preview drop**.
For the wide front view, select **Bass / Panorama Mainstage** and the arena camera.

Use **Lasers → Follow song** for the build and drop sequence, or **Drops only**
to hold the beams until the drop. **Off** mutes lasers. **Blackout** cuts
the full output. Previously programmed laser cues and manual pattern or color
choices take priority. Use **Open stage window** to send the picture to a
second display.

Auto starts at a repeatable point for each song and advances at each detected
drop. Without drop markers it advances every 64 beats. A held look keeps its
wall art and colors while its lights and lasers change on each of four bars.
Seeking restores the cue for that point on the deck clock.

| Look | Screen | Lights and laser movement |
| --- | --- | --- |
| Blue Stack | Four blue drivers and a five-column meter | Crossed white fans, tiered sheets and wide washes |
| Split Signal | Red and cyan radial shutters | Flat planes, opposing sweeps and prism chases |
| Hot Coils | Orange filaments and rising sparks | Wide amber washes and climbing red fans |
| Acid Grid | Green hexagonal tunnel and equalizer | Mirrored heads and rotating lime fans |
| Violet Reels | Counter-rotating purple tape reels | Curved scans and orbital sweeps |
| Ice Lattice | Cyan and white woven lines | Crossing diagonals and symmetric arches |

The [reference performance](https://www.youtube.com/watch?v=zNk3348-NkQ)
informed the movement and colors. See the blue crossing beams around
[1:20](https://www.youtube.com/watch?v=zNk3348-NkQ&t=80s), the split wash at
[52:40](https://www.youtube.com/watch?v=zNk3348-NkQ&t=3160s) and the speaker
stack at [1:18:50](https://www.youtube.com/watch?v=zNk3348-NkQ&t=4730s).
All six designs are procedural. No footage or audio from the concert is included.
These are on-screen effects. The app sends no commands to physical fixtures.

## Standalone loops

The [release](https://github.com/logan295/vault.wav/releases/tag/v0.1.28)
includes six silent H.264 MP4s, each 1920 × 1080, 30 fps, eight seconds.
Unzip and use **Import MP4 loops** in the live console for clip playback.
Set a VJ deck to 16 beats per loop at 120 BPM. The built-in menu adds live
lighting and laser cues and follows the track tempo without importing files.

## Development

The score lives in `src/lib/vfx/red-rocks.ts`. The shared shader is in
`src/lib/vfx/stage-art.ts`. Run `node scripts/sync-stage-art.mjs` after
shader edits, then `node scripts/check-red-rocks.mjs`. Desktop packaging
regenerates the native stage pack with Godot 4.8. Menu IDs 40–46 select the
show and its six looks. Native frame field 46 carries print IDs 22–27.
