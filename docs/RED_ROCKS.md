# Red Rocks • .womp

## Live Mac audio

Choose **Visuals & lighting → Input → Mac System Audio**, then **Red Rocks 3D**.
Play music from another app or open **Perform** in the desktop app. The internal
library deck pauses while the external input is active. The Low, Mid and High
meters show what the controller receives. The Drop light marks a strong bass
return. Switch back to **.womp library** to stop listening to Mac audio.

The Mac input monitor shows the app sending audio and the song and artist
reported by macOS. Browser playback may show the browser name alone above
the song. If several apps are playing, pause the others to isolate one source.
When the player supplies no title, Womp can still name a recognized recording
from your prepared library. The meters and beat detector use the audio signal
independently of this text. Use **Reconnect Mac audio** if the meters stay
idle while music is playing.

**Auto** listens for a repeating beat when you select Mac System Audio.
**Finding beat** changes to **Beat locked** once a rhythm is clear. Allow a few
seconds after changing songs. Sparse intros, overlapping songs and half-time
drums can take longer or produce a half-speed or double-speed reading.
Enter a BPM or use **Tap** to hold a manual tempo. Press **Auto** to follow
the music again. Drop detection continues in both modes.

**Cues** and a running track time mean the local waveform matcher has recognized
a prepared recording. The show starts building up to 32 beats before each saved
cue and briefly darkens the rig before the reveal. The counter shows the beats
remaining, then the most recent drop number and time. A different edit, a
tempo change or a layered mix can interrupt the match. Without a match, the
live detector estimates the buildup and responds to bass returning after a
quieter passage. It can miss a drop or trigger on a strong transition.
Use **Follow song** for continuous movement or **Drops only** for detected impacts.
**Open stage** sends the picture to a separate window. The status changes from
Preview to On stage when the second window acknowledges the connection.

## Long reel

Pause the music and choose **Long reel** in Visuals & lighting to run a silent
Red Rocks show. Each 64-beat chapter has an eight-bar rise, four-bar release
and four bars of space. Auto rotates through the original six sculptures and
six alternate 3D arrangements with varying colour and motion. The six named
looks keep their original geometry. Choose **Stop reel** to end the loop.
Starting playback on the selected input returns control to the music.
Use **Open stage** for a clean output window. Keep the Mac awake during a set.

## Library playback

Open **Visuals & lighting** and press **Red Rocks 3D**. This sets Concert,
Panorama, the arena camera, a four-bar drop hold and Follow song. Start the
deck separately. If the track is already playing, it keeps its current time.
Use **Mix & camera → Beam weight** to adjust width independently of brilliance.
The preset preserves your beam weight. Use the **Visuals** menu above the stage
to change the sculpture without resetting the other controls.
Choose **Red Rocks · Auto** or hold one of the six **RR** looks. To audition
the rig without playing music, pause playback and click **Preview drop**.
For the wide front view, select **Bass / Panorama Mainstage** and the arena camera.

Use **Wonk** to dial in the moving irises, tentacles and tunnel distortion.
The six sculptures run in the main app on all 13 Concert stages. Each has its
own roof profile, truss lighting and atmospheric backdrop. **Laser shape**
switches between Music sync, Fan sheets and Rays only. Music sync opens fans
on alternating bars of the Red Rocks drop. Fan sheets follow the laser release
setting, so quiet sections can still go dark. **Jump to** lets you rehearse
eight bars leading into each mapped drop or go straight to the hit.

Use **Lasers → Follow song** for the build and drop sequence, or **Drops only**
to hold the beams until the drop. **Off** mutes lasers. **Blackout** cuts
the full output. Previously programmed laser cues and manual pattern or color
choices take priority. Use **Open stage** to send the picture to a
second display.

Auto starts at a repeatable point for each song and advances at each detected
drop. Without drop markers it advances every 64 beats. A held look keeps its
wall art and colors while its lights and lasers change on each of four bars.
Seeking restores the cue for that point on the deck clock.

| Look | Screen | Lights and laser movement |
| --- | --- | --- |
| Blue Stack | Four moving blue speaker cones | Crossed white fans, tiered sheets and wide washes |
| Split Signal | Interlocking red and cyan iris blades | Flat planes, opposing sweeps and prism chases |
| Hot Coils | Braided orange coils inside rotating gimbals | Wide amber washes and climbing red fans |
| Acid Grid | Rotating green cube with 218 moving surface cells | Mirrored heads and rotating lime fans |
| Violet Reels | Three orbiting violet braids | Curved scans and orbital sweeps |
| Ice Lattice | Faceted crystal cluster and three tilted orbits | Crossing diagonals and symmetric arches |

The Concert wall renders the six models with a perspective camera and a depth
buffer. Panorama adds 24 moving side panels. Original layout, native Godot
output and the 0.1.28 loop files keep their previous shader artwork.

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

To bundle the optional macOS Now Playing reader, set
`WOMP_MEDIA_CONTROL_ROOT` to the extracted Homebrew media-control 0.9.1
prefix containing `bin`, `lib` and `Frameworks` before desktop packaging.
Keep its license in `desktop/media-control-LICENSE.txt`. Without the bundled
reader, the desktop app checks the usual Homebrew paths, then falls back
to Core Audio process names and local waveform matches. Run
`node scripts/check-now-playing.mjs` and `node scripts/check-system-rhythm.mjs`
to test song changes and timing.

The Concert meshes live in `src/lib/vfx/rocks-sculpture.ts` and render through
`src/components/rocks-wall.tsx`. Test the geometry and scanner paths with
`node scripts/check-red-rocks.mjs` and `node scripts/check-laser-renderer.mjs`.

The score lives in `src/lib/vfx/red-rocks.ts`. The shared shader is in
`src/lib/vfx/stage-art.ts`. Run `node scripts/sync-stage-art.mjs` after
shader edits, then `node scripts/check-red-rocks.mjs`. Desktop packaging
regenerates the native stage pack with Godot 4.8. Menu IDs 40–46 select the
show and its six looks. Native frame field 46 carries print IDs 22–27.
