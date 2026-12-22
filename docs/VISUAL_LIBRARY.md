# Visual library

In **Visuals & lighting**, choose **Visual library** in the top bar. On a small screen, look for the four squares. Search by name, category or collection. A selection goes straight to the controller and any open stage display. When the music is paused it starts a silent preview.

- **Auto** follows the song, rotates Ketamind logos or Red Rocks sculptures, or mixes clips on drops.
- **Ketamind** lets you hold one of 16 beat-reactive looks. For the full sequence choose **Auto → Ketamind · Auto**. It switches every 32 beats and wraps after 512 beats. At 120 BPM the cycle lasts 4 minutes 16 seconds.
- **Red Rocks** holds any of twelve 3D sculptures on the concert wall. The six rendered video loops are under **Videos**.
- **Concert**, **Originals** and **Studio** contain live artwork. Selecting a thumbnail switches the artwork while keeping the current venue.
- **Videos** contains bundled MP4s. **Imports** appears when local imports are available.
- **Archive** reads clips from the local December 21 archive on this Mac. It is separate from All and excluded from automatic selection. A clip selected by hand stays selected when the music starts. Select Song sync to return to automatic visuals.

With playback stopped, choose **Tour stages** in the library to cycle through 13 venues and 82 real-time looks. Each chapter lasts 64 beats. **Stop tour** or starting the music restores the previous visual settings. For a continuous Red Rocks rotation, use **Long reel** on the main controller.

Use **Open stage** to send the clean stage view to a separate window. The native Godot output has its own materials and does not reproduce the full browser video and 3D library.

For a 4K display, select **Mix & camera → Render quality → Stage only / native up to 4K**. Move the separate stage window to that display and enter fullscreen. This mode uses the window’s physical pixels up to 3840 × 2160, keeps the controller preview lightweight and skips bloom and shadow passes. A smaller window renders at its own size. Use **Balanced** if the frame rate drops.

## Ketamind on the Red Rocks rig

Choose **Red Rocks 3D** first to load the panorama, arena camera and Follow song lighting. Then open **Visual library → Auto → Ketamind · Auto**. The controller shows the current look number and name. The clean stage has no overlay.

Each 32-beat phrase holds the wordmark for four beats, morphs into a pattern over eight, stays in that shape for twelve, and returns over eight. The full rotation takes 512 beats, about 3 minutes 39 seconds at 140 BPM. A drop on a scene change skips the soft transition so the new look hits immediately. Manual laser and light palettes override the automatic colors.

To see the twelve standalone sculptures instead, select **Red Rocks** in the library. Choose **Auto → Red Rocks · Auto** for song-driven sculpture changes. These settings control the live artwork. The bundled video clips remain separate.
