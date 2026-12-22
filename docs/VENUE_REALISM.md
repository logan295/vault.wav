# Venue architecture pass · coordinated desktop update

The architecture pass preserves the existing LED surfaces, UVs, projector coordinates, characters, fossil sculpture, scanner targets and musical behavior. The circular arena is retained as the reference venue. Twelve other venue profiles gain physically scaled production and architectural dressing.

Festival designs add stage service structure, rear LED spines, touring hoists, flight cases, cable coils, deck grilles, stair nosings, guarded catwalks and audience barriers. Hangar adds roof portals and industrial cladding; Panorama adds outriggers and secondary speaker arrays; Fossil adds rear structural bracing without changing the skull or arch. Finger Club gains acoustic wall treatment, services, truss suspension and FOH barriers. Shrine gains brass balcony details, rear entry architecture, rigging hardware and stage ventilation.

The six compact venues gain shared production infrastructure plus individual features: cathedral pointed structural arches, warehouse steel and concrete, bunker ribs and ducts, prism facets, suspended Halo roof rings, and Portal mechanism supports. The original stage layouts stay in place.

`createVenueArchitecture` merges static parts by material finish. Each profile adds at most six material batches and approximately 8,000–15,000 triangles. Two shared procedural 128px textures provide metal/concrete roughness and micro-bump detail. This component introduces no dynamic lights, video decoders, animation updates, network assets, or analysis. Geometry, textures and materials are disposed when the venue changes.

Run `node scripts/check-venue-realism.mjs` on Node 24+ for finite geometry, physical bounds, triangle/draw-batch budgets and preservation of existing venue code. `scripts/check-stage-architecture.mjs` continues checking LED UV continuity and existing festival geometry. Visual verification should inspect the venues at a useful ambient-light setting, then confirm dark show presentation and shaped-screen visibility.
