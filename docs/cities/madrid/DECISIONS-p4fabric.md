# Decisions: P4 fabric (buildings and churches)

- **Churches are drawn by the fabric** (`art/blocks.ts`, one merged `M_CITY` mesh with the corner turrets), not by
  `buildProps`: CITY.md 8.1 says "drawn by `buildProps`", but the sites come out of the block layout (a church takes a
  plaza where a block would be). `fabricLayout().churches` (pure, `art/blocks/layout.ts`) gives the 14 sites so
  `furniture.ts` can emit the check-only `church` fixed props (r 10 does not cover the 24 x 40 m footprint: use r 22,
  h 48.6) and `buildProps` must draw nothing for kind `church`.
- **Placement margins over the tested rules:** 8 m from either corridor edge (rule 4), 29.6 m from either gate line
  (rule 28.6), 21 m from the flight zones (rule 20); a church's plaza keeps 8 m clear round it.
- **Open ground round the landmarks** (their plazas): towers 24 m, Gemelas 18, Diosa 40, Puerta 26, Basílica 18,
  others 4-14 m; no fabric within 46 m of the Avenida's centre line (D5's frontages), nor 20 m of the rail cutting's
  centre line, nor off the `plaza` biome (so the Gran Paseo keeps its 30 m tree avenue and the Alameda its park).
- **Instancing:** the materials' instanced twin scales nothing, so the fabric uses its own `M_FABRIC` (M_CITY_I's
  shader plus a vertex patch): vertices carry a metre offset and a fraction of (w, h, d), so the ground floor stays
  4.6 m and the roofs their own size; the façade, ground-floor cell and wall class are per instance.
- **Far LOD:** a 10-triangle shell instance per building on the same tile (shared instance buffers), not block shells
  merged per 2 km sector: the same effect (one draw per tile in view), no overlap with near tiles. Near within
  0.6 x the scenery distance of the tile's box (390 m on Medium), 10 % hysteresis.
- **Corner turrets:** 10 % of the Ensanche's block-corner buildings try one; it is dropped where it would break a rule
  (about 30 survive). They sit in the churches' merged mesh, not the instanced template, so the template stays 50 tris.
- **The 26 m cap** counts the roof and any turret; a building within 120 m of a landmark loses storeys until it fits,
  so the tower district's offices near the towers stay low and the towers keep the skyline.
- **Draws:** 13 tiles (one instanced mesh each, near or far) + 1 merged churches/turrets mesh; shadow shells on layer 7.
  Load about 0.4 s in Node (layout 0.2 s + the other route's Track).
