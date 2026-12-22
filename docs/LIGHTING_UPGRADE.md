# Lighting optics and atmosphere · desktop 0.1.6

Lighting → Optics adds fifteen manual optical families plus Music auto: pencil, frost wash, flat/vertical/split/cross fans, three/eight-facet prism, flower prism, iris bloom, cone tunnel, spokes, breakup dots, bar shutter and spiral gobo. These change beam geometry independently of fixture pan/tilt. Beam size, focus and optic rotation remain directly adjustable. Short windows separate Beam patterns from Focus & smoke so controls stay accessible.

Automatic optics use source-time phrase boundaries: an iris contracts during builds and larger prism/fan/tunnel families change on eight-beat drop phrases. Manual optical selection takes priority. Existing scanner target generators, eye-laser choreography, complete roof banks and immediate drop poses remain intact; the actual instanced-renderer test protects them.

Lasers use a narrow core and softer halo, distance attenuation, stable low-frequency haze scattering and source/endpoint falloff. Camera-distance antialiasing keeps fine beams legible without making them thick animated rods. Projectors now have instanced metal shells, mounts, aperture bezels and lens glass aligned to beam origins. Moving heads use one merged eight-ray geometry per fixture, with a small source pupil and increasing divergence.

Smoke supports Off, On drops and Manual, with Fire smoke, density and jet-height controls. Eight stage jets share a fixed 256-particle billboard pool. Source-time drop envelopes produce a fast attack followed by a rising, expanding cloud and five-second decay. Manual bursts work while music is paused. Blackout suppresses smoke and seeking resets stale bursts. No React state updates run per animation frame.

The simulated optical vocabulary is inspired by professional prism, gobo, iris and frost systems documented by [Robe MegaPointe](https://www.robe.cz/megapointe) and [Claypaky Sharpy X Frame](https://www.claypaky.it/products/sharpy-xframe/). It is a real-time raster simulation; it does not reproduce a physical fixture optical bench or path-traced volumetric transport.

Validation: production TypeScript build; focused ESLint; lighting optics/geometry, actual laser renderer, scanner motion, laser-show timing, beat-reactive VFX, KETAMIND iterations, Perform/audio/waveform and stage-architecture regressions. Browser QA covered a silent drop, clean shader logs and the 760×600 compact optics layout. Eight KETAMIND videos and 22 additional Mantissa videos are checked against packaged bytes and compiled labels.

Canonical distribution: `Womp-Latest-arm64.dmg`. The four additional KETAMIND mutations are included in this unified release. One canonical installer remains owned by the release chat.

## Fossil festival stage

The former Festival mainstage preset is now Fossil / Festival Mainstage, inspired by the supplied bone-arch reference. A merged 40,508-vertex fossil arch contains 24 curved segments, 48 horns and two pairs of large tusks. The extruded skull has separate eye, nasal and mouth openings, individual teeth, limestone grain/bump, mineral cracks and warm uplighting. A wider curved LED canopy, side screens, speaker arrays, lighting towers and 64m platform carry the existing synchronized show. Aurora, House, Panorama, Finger Club and Shrine remain selectable.
