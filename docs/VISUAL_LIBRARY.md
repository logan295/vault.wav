# Visual library

In **Visuals & lighting**, choose **Visual library** in the top bar. On a small screen, look for the four squares. Search by name, category or collection. A selection goes straight to the controller and any open stage display. When the music is paused it starts a silent preview.

- **Infinite Auto** opens the Red Rocks concert stage with the arena camera, native output up to 4K and song-driven lighting. Each of the eight Mirage scenes leads into a Neon Wilds creature and two classic Ketamind looks. At 120 BPM, the full 32-look rotation lasts 34 minutes 8 seconds. It repeats for as long as the score runs. With no music playing it starts a silent reel. It leaves the audio queue and repeat mode alone.
- **Mirage** lets you hold any of eight 3D scenes or select **Auto → Mirage · Auto** for a 1,024-beat rotation. The geometric surfaces open with the drop and respond to bass, hits and high frequencies. The concert floor reflects the moving wall.
- **Auto** follows the song, rotates Ketamind logos or Red Rocks sculptures, or mixes clips on drops.
- **Ketamind** lets you hold one of 24 beat-reactive looks. For the full sequence choose **Auto → Ketamind · Auto**. It switches every 128 beats and wraps after 3,072 beats. At 120 BPM the cycle lasts 25 minutes 36 seconds.
- **Neon Wilds · Auto** cycles through eight illustrated creatures over 1,024 beats. To hold a single scene, search for Neon Wilds in the Ketamind tab.
- **Red Rocks** holds any of twelve 3D sculptures on the concert wall. The six rendered video loops are under **Videos**.
- **Concert**, **Originals** and **Studio** contain live artwork. Selecting a thumbnail switches the artwork while keeping the current venue.
- **Videos** contains bundled MP4s. **Imports** appears when local imports are available.
- **Archive** reads clips from the local December 21 archive on this Mac. It is separate from All and excluded from automatic selection. A clip selected by hand stays selected when the music starts. Select Song sync to return to automatic visuals.

With playback stopped, choose **Tour stages** in the library to cycle through 13 venues and 98 real-time looks. Each chapter lasts 64 beats. **Stop tour** or starting the music restores the previous visual settings. For a continuous Red Rocks rotation, use **Long reel** on the main controller.

Use **Open stage** to send the clean stage view to a separate window. The native Godot output has its own materials and does not reproduce the full browser video and 3D library.

For a 4K display, select **Mix & camera → Render quality → Stage only / native up to 4K**. Move the separate stage window to that display and enter fullscreen. This mode uses the window’s physical pixels up to 3840 × 2160, keeps the controller preview lightweight and skips bloom and shadow passes. A smaller window renders at its own size. Use **Balanced** if the frame rate drops.

## Timing lasers to the music

**Infinite Auto** starts with **Follow song** and **Laser hold → Auto · phrase**. The moving heads narrow during the build. For a mapped drop the lasers wait through the last four beats, then the ceiling and floor banks open together. The two banks trade emphasis during the drop.

**Auto · phrase** checks bass and overall energy every half-bar. It bridges a one-bar fill and looks for three quiet half-bars in a row. The library can see the whole waveform and release at the start of that break. Mac System Audio waits for those three half-bars to pass. Holds last up to 32 bars. The silent long reel uses an eight-bar drop.

Choose **Drops only** for dark lasers outside releases. For a fixed duration, set **Laser hold** to 1, 2, 4, 8 or 16 bars. A new drop retriggers immediately. Use **Blackout** to darken the stage.

## Ketamind on the Red Rocks rig

Choose **Red Rocks 3D** first to load the panorama, arena camera and Follow song lighting. Then open **Visual library → Auto → Ketamind · Auto**. The controller shows the current look number and name. The clean stage has no overlay.

Each look starts with its own illustrated mark, unfolds into its own sculpture, then passes through mirrored facets, tunnel depth and flowing contours before returning. The cycle follows song position, so seeking back revisits the same part of the sequence. Bass flexes the surface and builds draw it inward. A drop immediately changes the geometry, even during the opening, and skips any soft transition. The underlying phrase keeps running through the hit.

To see the twelve standalone sculptures instead, select **Red Rocks** in the library. Choose **Auto → Red Rocks · Auto** for song-driven sculpture changes. These settings control the live artwork. The bundled video clips remain separate.
