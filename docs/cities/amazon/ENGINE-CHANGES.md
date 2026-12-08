# Sumaúma Falls: engine changes

Each engine change the city makes: the file, what was added, and why. A package edits only its own section.

## P1

None. P1 adds no engine change: the Amazon registers with one line in `src/cities/index.ts` and one in
`src/cities/art.ts` (each an import and the name added to the list). (P1 first spread an E3b `pillarGaps` field into
the sprint; it was dropped for the base's own `RouteDef.dressedSpans`, see P4.)


## P2

(nothing yet)


## P3

**E8, the gate `look`** (CITY.md 2.3, 6.3). Additive; no `look` means exactly the old camera.
- `src/world/track.ts`: a new `GateLook { yaw, from, to }` type; an optional `look?` on `WingGateDef`, copied into
  an optional `look?` on `WingGate` in `computeGates()` (only when the def has one).
- `src/game/camera.ts`: in `follow()`'s chase branch, when `car.glideGate?.look` is set, the chase target turns by
  `-look.yaw * w` (the rig's yaw grows to the left; `look.yaw` is + to the car's right). `w` comes from the new
  exported `gateLookWeight(gate, from, to, x, z)`: the car's progress `u` along start → target (a dot product over
  span², no allocation), a smoothstep in over the first 30 % of `from…to` and out over the last 30 %.
- Used by the sprint's `wingGates[0]` (the Leap: `{ yaw: -0.7, from: 0, to: 0.62 }`, tuned at M3 from `{ yaw: -0.45, from: 0.05, to: 0.6 }`, read from `PLANNED` in
  `routes.ts`). Japan's gates and Lily Lagoon have none. Tests in `tests/cities/amazon.test.ts` (P3's block) fly a fake
  car along the Leap: the offset is 0 before glide 0.05, −0.45 over 0.3–0.43 (full weight from 0.215 to 0.435), back
  to 0 after; with no look the camera is identical frame by frame; `follow()` holds no `new` or spread.


## P4

None. E3b (`pillarGaps`) was built and then withdrawn on the lead's decision: the base's own
`RouteDef.dressedSpans` already makes the road mesh skip pillars inside a span. The sprint's
`ROUTE_EXTRAS.canopy` carries `dressedSpans` for the rope span (1,385-1,450, `rope-span`) and Brink Bridge
(2,076-2,112, `brink`), so both hang free; the casings read the same field. Japan's pillar counts (2 and 4)
stay pinned in P4's test block.


## P5

None.


## P6

**E5, scenery LOD per kind** (CITY.md 2.3 and 10). Four optional `SceneryKit` fields in `src/cities/types.ts`, read
by `src/world/scenery.ts`. With none of them set (every other city), the scenery is built and switched exactly as
before.
- `lodAt?: Record<kind, m>`: a near cell's trees of that kind turn simple once its nearest tree is this far (given
  for Medium, scaled by the preset's scenery distance / 650), when that is nearer than the base's 0.6 × the scenery
  distance. The Amazon: kapok 120, canopy 160, palm 110, strangler 120, verge (`shrub`) 70, rock 50 m.
- `shadowLodBeyond?: m`: casters further than this from the shadow's focus cast with their simple mesh (a second
  shadow set per kind, `shadow-<kind>~1`). The Amazon: 60 m.
- `casters?: kind[]`: the kinds that cast, a subset of `kinds` (`shadowless` still wins). The Amazon: kapok,
  canopy, palm, strangler.
- `perTree?: boolean`, with a new file `src/world/sceneryTrees.ts`: the kit's scenery is drawn tree by tree instead
  of in 160 m cells. Each kind has one detailed and one simple instanced mesh (and one simple mesh for the far
  band), refilled every frame with just the trees inside the camera's frustum and distance, each tree at its own
  LOD (`lodAt`, 6 m hysteresis per tree), plus the shadow sets above. `buildScenery` returns it at once when the flag
  is set, so the cell code is untouched. Not in CITY.md's E5 row: added because with cells the forest measured 44–59
  draws and 450–565 k triangles on Medium (a 160 m cell keeps every tree of a kind detailed while its nearest tree is
  near, and larger cells to save draws cost even more triangles); tree by tree it is 7–34 draws and 50–205 k
  (DECISIONS.md ## P6). The cost: a loop over the route's trees per frame (about 6,400 on the sprint at Medium, six
  plane tests each) and an instance-buffer upload of the trees in view; no allocation per frame.
- Cheaper tree refill (`sceneryTrees.ts` only): trees stored in 64 m cells, only cells reaching the camera's range and frustum walked (distance first, planes second), refilled every 2nd frame with the view widened by 4 m and 3° (a cut, or a new lens or distance, refills at once).

**Proof that other cities are unchanged:** a scratch script built Lake Kagami's scenery on both its routes at
Low, Medium and High with the old and the new `scenery.ts` side by side and stepped a race camera and the sun
along each route (88 spots a route and preset, 264 in all): every mesh's name, visibility, instance count and
geometry, and every shadow set's matrices, were identical (0 differences). The base's own tests
(`tests/sceneryDraw.test.ts`, `tests/scenery.test.ts`, `tests/scenery-float.test.ts`) pass unchanged, and
`'P6 nature'` checks that Japan's kit sets none of the fields.


## P7

None. The plateau river uses the engine's own `Water` on a ribbon shape; the tepuis copy `render/backdrop.ts`'s far-plane trick in the city's own shader.


## P8

None of its own. The checked list of the Amazon's engine changes, all additive and opt-in (no field set, no change):
1. **E8, the gate `look`** (P3): `WingGateDef.look?` / `WingGate.look?` in `src/world/track.ts`, and the chase
   camera's turn plus `gateLookWeight()` in `src/game/camera.ts`. Used by the Leap.
2. **E5, scenery LOD per kind** (P6): `SceneryKit.lodAt?`, `shadowLodBeyond?`, `casters?` and the opt-in `perTree?`
   in `src/cities/types.ts`, read by `src/world/scenery.ts`, with the tree-by-tree drawer in the new file
   `src/world/sceneryTrees.ts`. Used by the Amazon's kit only.

Fields the Amazon uses that the lead's base already had (not the city's changes): `RouteDef.dressedSpans` (the rope
span and Brink Bridge hang free), `WingGateDef.minSpeed?` and `minApex?` (see DECISIONS.md ## P8 for the Leap).
Dropped: E3b `pillarGaps` (replaced by `dressedSpans`). Everything else in CITY.md 2.3 (E1, E2, E3, E4, E6, E7, E8's
`title?`, E10, E11) is the lead's and is not built; the city runs on their fallbacks.
