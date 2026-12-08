# Decisions, P2 look core

- The Kit's shape helpers take `(shape args…, paint, at?)`; `add` keeps the frozen positional `(mat, geo, cls, cell, m?)`
  and takes an optional `Partial<Paint>` sixth argument. Added `quad` (crowd cards, halos, signs).
- Normals: the Kit keeps the geometry's own normals (smooth on lathes and tori) instead of forcing flat ones; boxes and
  prisms are flat anyway.
- `aCell` holds the UV rectangle as 4 × unorm16 as LANDMARKS §2.2 says; atlases C and D use named rectangles that can
  span several grid cells (`RECTS_C`, `RECTS_D`), so `cell` is an index into those tables for glow and crowd.
- `aTile` is 2 × float32 (not float16): simpler, about 4 bytes a vertex more.
- Added `aVar` (uint8, variant id) for the instanced twins' collapse; instances carry `iKind`.
- Per-class env intensity is dropped (MeshStandardMaterial has one per material); glass reads the env map through
  its metalness and roughness.
- Uplights are per class (stone 0.22 over 14 m, bronze 0.15 over 6 m), measured from each piece's base (`uv.y`).
- Hysteresis: a coarser LOD switches in at edge × 1.1, a finer one back at the edge (a 10 % band).
- The district's bounding box is the union of all its built LODs.
- `MADRID_U` adds `uFloodFloor`, `uLedDay`, `uBounce` and the three atlas samplers; `uLights` is the engine's
  `worldUniforms.uLights` object itself.
- Atlas C's neon words are void (no lettering): the neon cells are shapes (sun, wing, wave, star, chevrons, film reel,
  cup, fan). The `BOOST` screen is chevrons.
- Glow modes `SCREEN` and `NEON` added to the LED/flood/chase set.
- Atlases are cached per size for the whole session (painted once, shared by both routes); materials and textures
  are never disposed by an extra.
- Atlas cells are painted on a small scratch canvas and stamped 3 x 3 times (clipped) into the atlas so the gutters
  wrap; copying inside the big atlas snapshotted the whole canvas per copy (1.2 s → 77 ms for A at 2048² in headless
  software rendering; A 1024² 22 ms, C 10 ms, D 12 ms). Speckle is one pre-made dot field per colour set.
- The atlas is read with v flipped (v runs up the wall, the canvas down), and tiles start at each face's own edge.
