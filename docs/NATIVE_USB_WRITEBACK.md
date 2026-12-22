# Native USB cue writeback

The current KETAMIND operation staged DAT/EXT changes before replacing files. Two independent parsers checked every changed file and every generated comment. Memory cues, original hot-cue records, waveform/grid sections and unknown sections were preserved as raw bytes. The legacy `export.pdb` and `exportExt.pdb` were not changed. Backups and a transaction journal remain in the USB's `.womp/backups/native-cues-*` folder.

The newer OneLibrary database originally had no playlists. Its staged replacement mirrors the legacy playlists and order through pyrekordbox's playlist API. All other SQL tables were checked unchanged and SQLCipher integrity checking passed before and after replacement.

This covers the 870 tracks already registered in the legacy native library. The other 96 filesystem tracks have .womp cue data but require a native Rekordbox export to register them; these scripts do not invent database track records or analysis files. There is no Rekordbox installation or connected Pioneer player here, so device/software acceptance has not been tested. Cue counts and label display depend on player capabilities. A later official Rekordbox export can replace analysis-file edits.

These are local, device-specific utilities, not a general native exporter. `native-cue-writeback.py` stages only; `check-native-cue-stage.mjs` independently reads the stage or an explicitly supplied USB root. `commit-native-cues.py` hashes live originals, backs them up, replaces verified files, reads hashes back and restores replaced originals if the operation fails. `mirror-native-playlists.py` is deliberately restricted to an empty OneLibrary playlist table. Do not run these utilities against another device without rechecking its schemas and paths.

# Song laser cues

Use **Lasers → Cues**. Preview a look, adjust its pan/tilt, color, formation, fan width, movement and brightness, then capture it at the live playhead. Beat snapping is optional. Use the prepared audio cue buttons to jump to builds/drops/outros. Each captured look holds until the next; off cues and configurable fades are supported. Preview overrides the schedule only while enabled and is cleared on leaving the editor. Blackout remains authoritative.

Lighting cues are separate from audio hot cues. They are stored in `laserShow` inside the existing Mac/USB performance metadata and travel with the USB. They drive the simulated stage and its detached display through the same source-audio clock. This does not implement physical laser hardware output.
