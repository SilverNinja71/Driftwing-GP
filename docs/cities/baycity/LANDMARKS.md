# San Francisco (`baycity`): landmarks and architecture

This file lists every landmark, building type and street prop the bay city needs to read at once as itself:
- a rust-red suspension bridge standing out of a fog bank;
- pastel Victorians with bay windows stepping down very steep streets;
- the bay at the bottom of every street, with an island prison-lighthouse in it;
- a crooked flower street, cable-car rails and a turntable;
- a clock tower on the ferry pier and a cluster of towers downtown.

Each entry gives:
- a recipe from primitives, in metres;
- its colours and atlas cells;
- its detail levels per quality preset;
- how it is merged or instanced, and what it costs;
- where it goes, and which check-world 1.9 rules it meets;
- how it stays original.

**Read with:**
- `LAYOUT.md`, for coordinates, names, routes and the budget;
- the framework in `japan/DESIGN.md` §1;
- the atmosphere scratch (`atmo/`), which owns the fog bank, the sky, the trees and the light pools. The lamp posts and fixed lights here sit where its light list expects them (§7).

**Every triangle count here is measured.** The recipes are real code in `lm/`, built with three.js r187 in Node:
- `bridge.ts`: the hero;
- `houses.ts`: the Victorian at three detail levels, and Painted Row;
- `city.ts`: the lot fill and Fort Hill's rows;
- `landmarks.ts`: everything else.

The scripts count the triangles. `count_city.ts` walks both routes with the chase camera and counts what each quality preset draws. `render.py` (a flat-shaded painter, no textures) draws the previews in `lm/out/`.

The recipes are the minimum silhouette. The build may add relief up to the budgets in §8, which have plenty of room.

**Assumptions:**
- The city id is `baycity`, as in LAYOUT. Static architecture goes in `src/cities/baycity/art.ts` (meshes, the atlas canvas), and sizes and the fixed-prop list go in `kit.ts`.
- The bridge is called `bridge` in code and has no name anywhere on screen (LAYOUT request 13).
- Coordinates are LAYOUT's world frame: +x east, +z south, y up, metres.

---

## 0. In one page

**The hero: the bridge** (§3). It is an original design, not a copy of any real tower:
- two rust-red towers, each with:
  - a pair of chamfered legs, leaning 2° in and tapering;
  - a low elliptical portal over the road;
  - three X-braced panels that get shorter going up (21, 19, 17 m), which makes the tower look taller;
  - a deep crown beam pierced by a round, ringed **oculus**: the bridge's signature;
- the main cables sag 1 : 8.2 across the 700 m main span, down to 12 m above the deck;
- 128 hangers;
- a 5.5 m Warren-truss deck;
- the road passes *through* two concrete anchorage gates, where the cables dive into dark arched mouths.

From the driver's seat the two portals line up down a 1,040 m straight, framed by the hanger harp (`out/deck-portal.png`).

Its cost:

| | Triangles | Split |
|---|---|---|
| L0 | 12,696 | solid 6,864, cut 5,160, glow 672 |
| L1 | 4,068 | |

**The fabric** (§4). One Victorian recipe, at three detail levels, fills every street of LAYOUT's grid:
- a raised garage storey on a plinth that steps with the slope;
- two storeys above it with a canted or square bay;
- a shingled front gable or a flat Italianate cornice;
- stairs up from the sidewalk;
- white trim, in 12 pastels.

A deterministic lot generator places them:
- 6,092 lots in 177 blocks, every one facing its street;
- each one clear of the corridor + 4 m with its front stairs, of the parks, and of the glide lines.

Painted Row is seven hero versions of the same house, with porches, friezes, gable sunbursts and a corner turret.

**Twenty smaller landmarks** (§5), each a few hundred triangles:
- Pelican Island;
- the clock pier and its campanile;
- the Brick Fort under the bridge;
- the Rotunda;
- the Old Reservoir's gatehouse;
- Lantern Hill's lantern;
- the Tower Hill lookout;
- the Grand Hill hotels;
- the Twin Summits mast;
- 39 downtown towers;
- the Drawbridge Leap and the canal bridge;
- the turntable and its parked car;
- five finger piers;
- 60 boats;
- the headland viewpoint.

**How it is drawn** (§2). Everything static is one `BatchedMesh` in one patched city material (`bay-solid`), plus one alpha-tested `BatchedMesh` (`bay-cut`) for every see-through or wire-thin part:
- one 2048² canvas atlas;
- lit windows, wet, floodlighting and blinking lamps in the shader.

| | Main pass | Shadow pass |
|---|---|---|
| By day | 2 | 2 |
| At night (adds `bay-glow` and the lighthouse beam) | 4 | 2 |

LAYOUT budgets about 16 draws for the same items.

**Triangles in view on Medium, at the worst point of each route:**

| | Worst view | Mean |
|---|---|---|
| Lantern | 70 k for the city fill + at most 16 k of landmarks = **86 k** | 32 k for the fill |
| Fogline | 36 k + 12.7 k (the bridge) + 12 k = **about 60 k** | |

That leaves room in a 300–500 k frame.

**Proposals to LAYOUT** (§11), the main ones:
- the legs lean 2.0°, not 1.2°;
- the deck edge is at ±13.9 m, not ±15;
- the anchorages are gates the road passes through;
- the bridge's lamp zone runs every 45 m from s 882;
- Painted Row's facade line moves back 1.3 m;
- the city fill replaces the `rowhouse` and `block` scenery kinds inside the grid;
- the cable car is cream and bottle green, not cream and maroon.

**Previews** (`lm/out/`): the bridge from the road, above the fog, in elevation and from 1.7 km; the top of the Cable Drop; Painted Row from its park; the city from mid-span; the waterfront; the Rotunda; a sheet of house types.

---

## 1. Framework fit and conventions

| Hook (`japan/DESIGN.md` §1) | Used for |
|---|---|
| `CityKit.art.extras(track, ctx)` | Builds the three batches: `bay-solid`, `bay-cut` and `bay-glow`. Also builds the lighthouse beam, and returns their update (LOD, night, bobbing boats, clock hands). |
| `CityKit.props.fixed` (FixedProp) | The collision and check-world footprints of every landmark in §5, the bridge's towers and piers, and the two anchorage gates as `arch: { half: 12.6, clear: 7.0, post: 7.4 }`. Boats, piers, the clock pier and the tower piers are `ground: 'water'`. |
| `CityKit.props.wants` | Not used for houses. The lot fill (§4.3) and Fort Hill's rows (§4.4) are deterministic generators, because rows must face their street and step with the slope. `wants` keeps the scenery kinds: trees, scrub and palms (the atmosphere agent's). |
| `RouteDef.dressedSpans` | `suspension-bridge` (Fogline 857–1,897): the deck dress in §3.6. Pillars are skipped. `slip-bascule` and `canal-bascule` (both routes): the drawbridge and canal-bridge dress in §5. |
| `RouteDef.lampZones` | Light pools on the road. The posts are drawn here, at the same s values (§6.3). |
| `art.sceneryColour` | Unchanged; the biome colours are LAYOUT's. |
| `BackdropDef` | None for the city. There is no skyline slab: the real downtown, hills and mast are inside Medium's far plane from every route, and a depth-pushed slab would poke through the hills. LAYOUT's East Bay `ridge` (request 10) stays. |

**Local frames in the recipes:**
- A house is built with its front face at z = 0 facing +z (the street), its back at z = −d, and y = 0 at the sidewalk in front of its middle. It is placed with `makeRotationY(yaw)` at the lot's front-middle point. Yaw π faces north, 0 south, ±π/2 west or east.
- Landmarks are built in world coordinates at LAYOUT's sites.

**Units:** metres; colours sRGB hex. The previews' colours are the vertex tints the build bakes into `color`.

---

## 2. The rendering plan

### 2.1 Materials

The bay city uses the same shared city material as New York's §2.1. It is one `MeshStandardMaterial` patched with `onBeforeCompile`. If the lead builds it once for every city (ask A, §11), this city only supplies its atlas and palette.

| Material | Mode | Holds | Draws (main + shadow) |
|---|---|---|---|
| `bay-solid` | opaque, `flatShading` (normals from derivatives, so no normal attribute) | every building, the bridge's steel and concrete, decks, boats, the cable car, the rails | 1 + 1 |
| `bay-cut` | `alphaTest 0.5`, double-sided, wire widening | the deck's Warren web, railings and lateral bracing; the fort's crenels; fences; the mast's lattice; the water tower's trestle; boat masts; the main cables and the 128 hangers | 1 + 1 |
| `bay-glow` | additive instanced quads, no depth write, dusk and night only | lamp heads, aircraft lamps (blinking), the gate lanterns, the lighthouse lamp, porch lamps, the lantern's head | 1 + 0 |
| lighthouse beam | additive, the coast's two-cone beam from `src/world/props.ts`, merged into one mesh | Pelican Island's sweep, dusk and night only | 1 + 0 |

**Vertex attributes,** about 24 bytes a vertex:

| Attribute | Holds |
|---|---|
| `position` | float ×3 |
| `uv` | half-float ×2: metres along the face (u across, v up), so cells tile by size |
| `aCell` | 1 byte: the atlas cell (0–63); the shader turns it into a rectangle |
| `color` | RGBA bytes: RGB is the tint (pastel, red, brick), and A is the flood channel (1 at a floodlight's foot, falling to 0 over the lit height) |
| `aSurf` | 2 bytes. Bits for: roughness class, metal, and the emissive class (0 none, 1 windows, 2 lamp head, 3 clock face, 4 aircraft lamp, with a blink phase in the second byte). Also a thin-part flag for wire widening. |

**In the fragment shader** (New York's §2.1, unchanged; summarised here):
- **Tiling:** `cell + fract(uv / tile)`, using `textureGrad` with 2-texel gutters.
- **Glass:** atlas alpha is the glass mask on solid cells. Glass gets roughness 0.08 and reflects the environment bake.
- **Lit windows:** `uLights` lights panes by a hash of the window bay and the lot's seed.

  | Time | Share of panes lit |
  |---|---|
  | Day | 0 |
  | Dusk | 0.35 |
  | Night | 0.55 |
  | Downtown after 22 h | 0.3 |

  Lit panes are warm `#ffcf8a` (70 %) or cool `#cfe0ff` (30 %), with a fake 0.3 m reveal.
- **Wet** (`uWet`, for Squall E6): porous cells darken by 25 %. Up-facing faces (roofs, decks, sills) go to roughness 0.12, and facades get vertical streaks.
- **Floodlighting:** `albedo × A × uLights × floodColour`. That is how the bridge towers rise lit out of the fog at night (§7), with no lights.

**Wire widening** (`bay-cut` only). No preset has MSAA (Low uses FXAA; Medium, High and Ultra use SMAA), so alpha-to-coverage is not available. Instead:
- The vertex shader pushes flagged parts (cables, hangers, boat masts, the mast's legs, railing cards seen edge-on) out along their normals to at least 0.75 px wide at their distance.
- The fragment colour mixes toward the fog/sky colour by `1 − trueWidth / drawnWidth`. Cables and hangers are seen against sky or fog almost everywhere, so the "ink" stays constant.

At 500 m a Medium pixel is about 0.5 m, so without this a 0.34 m hanger would flicker in and out. Widened, the 128 hangers read as a soft harp from anywhere in the city. Shadow passes widen from the main camera's position, so shadows don't get thinner than their casters.

### 2.2 The atlas: `bay-atlas`

One RGBA 2048² canvas: 8 × 8 cells of 256 px. It is drawn at load, after the first frame, with mipmaps: about 22 MB on the GPU. It replaces LAYOUT's three textures (Victorian facades 1,024 × 512, downtown windows 512², bridge panels 256²), so one material serves everything.

Each cell is drawn with rectangles, arcs, gradients and noise; there are no images.

- **Solid cells:** alpha is the glass mask.
- **Cut cells** (row 2, cells 17–21): alpha is coverage.

| Row | Cells (tile size in metres) |
|---|---|
| 0: Victorian | 0 canted-bay storey (3 sashes, panels, 3.4 × 3.5) · 1 Italianate storey (two tall windows, pediment hoods, 3.5 × 3.5) · 2 gable front (window, fish-scale shingles, sunburst field) · 3 entry (panelled door, transom, hood) · 4 garage storey (garage door or basement window, rusticated) · 5 fish-scale shingle (tinted) · 6 clapboard (side walls, tinted) · 7 cornice and brackets strip |
| 1: masonry | 8 slate and asphalt shingle · 9 running-bond brick · 10 brick casemate tier (arched dark openings: the fort) · 11 ashlar sandstone (the Rotunda, the clock stage) · 12 board-formed concrete with streaks (tower piers, gates) · 13 concrete with tall barred windows (the cellhouse) · 14 plain stucco · 15 timber planks |
| 2: steel | 16 painted plate with rivet lines (tinted red) · 17 Warren web (cut) · 18 railing balusters (cut) · 19 X bracing (cut) · 20 lattice panel (cut: the mast, the trestle) · 21 crenels (cut) · 22 plain metal · 23 the deck truss painted on a solid band (L1) |
| 3: downtown and the waterfront | 24 curtain-wall grid (3.6 m floors) · 25 punched office windows · 26 hotel windows and dormers · 27 pier shed: tall arched windows and clerestory · 28 pier bulkhead: one great arch between pilasters, **no numbers** · 29 clock face: cream, bar hour marks, no numerals · 30 belfry arcade · 31 lantern-room glazing |
| 4: props | 32 boat hull with a boot stripe · 33 canvas covers · 34 tram body: cream panels, bottle-green trim, windows, **no lettering or numbers** · 35 benches · 36 red and white boom stripes · 37 lighthouse render, door and windows · 38 tank steel · 39 iron |
| 5: street | 40 rails and cable slot · 41 granite kerb · 42 stone steps · 43 rubble retaining wall · 44 clipped hedge · 45 iron fence (cut) · 46 park path · 47 brick paving (Hydrangea Bends' walls and landings) |
| 6–7 | Reserved: two more variants of cells 0–4, so neighbouring houses don't repeat, and room for the build's relief cells |

### 2.3 Containers: two `BatchedMesh`es

The containers are three r187's `BatchedMesh` (`addGeometry` with reserved space, `setGeometryAt`, `setGeometryIdAt`, per-object frustum culling, and `onBeforeShadow` per-object shadow culling). With `WEBGL_multi_draw`, each batch is one draw, as Amazon's §3.1 found.

**Instances** (about 300):

| Instance | Geometries (LODs) | Count |
|---|---|---|
| Lot-fill block tile: all the houses of one grid block, merged | L0 (built only near the chosen route), L1, L2 | 177 |
| Fort Hill's rows | L0, L1, L2 | 2 |
| The bridge: north and south tower (each with its pier), north and south gate with its side span, main span | L0, L1 | 5 |
| Landmarks in §5 | L0, L1 | about 25 |
| Downtown: one per downtown block | L0, L1 | 6 |
| Boats (moved each frame: bob and roll, as the coast's `fishing_boat`) | 2 hulls | 60 |
| The parked tram, the clock hands (High and Ultra) | 1 each | 9 |

**LOD update:** every 0.25 s, with 8 m of hysteresis, as `scenery.ts` does. A block's distance is to its nearest lot.

**Building the geometry:**
- Production code emits houses straight into typed arrays as quads and triangles. It doesn't allocate three.js geometries per part as the prototype does.
- **Before the first frame:**
  - the bridge;
  - the landmarks' L1;
  - every block's L2 strip (30 k triangles in all).
- **In 4 ms idle slices after it:**
  - L1 for every lot (200 k);
  - then L0 for the blocks within D0 + 60 m of the chosen route, nearest first.

  That is about 0.5 s of work in all.

**Memory.** Most geometry is indexed quads, so about 2 vertices per triangle. On Lantern (the worse route):

| Geometry | Triangles |
|---|---|
| L1 + L2 for all lots | 230 k |
| L0 for the 67 blocks within 160 m of the circuit | 266 k |
| Landmarks and the bridge, both LODs | 30 k |

That is about 1.05 M vertices: about 25 MB, plus 6 MB of indices. Fogline needs about 20 MB.

If that is too much on integrated graphics, stream L0 instead:
- keep an LRU of 24 reserved slots, each sized for the largest block (43 lots);
- refill slots with `setGeometryAt` as the car moves.

That caps L0 at about 128 k triangles.

**Fallback without `WEBGL_multi_draw`.** three would loop one draw per visible instance (hundreds). Build district merges instead:
- the districts are the bridge (with the fort and the viewpoint), the waterfront (the piers, the drawbridge, the canal, the marina and the island) and the grid's 3 × 3 sectors;
- each has one mesh per material in a near band (L0 or L1) and a far band (L2 or L1).

With 2–3 districts in view, that is about 9 draws.

### 2.4 Palette

| Group | Colours |
|---|---|
| Bridge | rust red `#b5402c` (legs, portal, chords) · dark red `#9c3424` (struts, collars, crown cap, soffit) · cable `#a53a29` · pier and gate concrete `#b8b0a2`, tide line and band courses `#7f786c` · cable mouths `#2a2420` · walkway `#a19a8e` · lamp `#ffd9a0` · aircraft `#ff3020` |
| Victorians | lavender `#b9a9d6` · mint `#a8d8c0` · butter `#f0dc8c` · rose `#e8a9a9` · sky `#a9c8e8` · cream `#f2e6c8` · sage `#b5c4a0` · coral `#e08a6a` · teal `#5e9c9a` · plum `#8c6a8c` · ochre `#d7a64e` · slate `#7f93a8`. Trim `#f7f4ee`, roof `#55514f`, shingle `#c9b8a0`, steps `#a39d94`, glass `#3b4352`, doors `#6b3b2e`, plinth `#9e978c`. |
| Masonry | brick `#9a5040` / `#7a3d31` · stone `#cdbfa6` · sandstone `#d9bd94` · slate `#59606a` · copper verdigris `#6f9c8a` · dome `#c98f5d` · concrete `#c4bcae` · white `#efece4` · timber `#7b6650` · iron `#2f3438` · lantern glass `#9fb8c4` |
| Downtown | `#b9b6ae` `#a9b1b8` `#c7bba7` `#8f9aa3` `#d2c9b8` `#9fa7a6` `#b3a58f` |
| Tram | cream `#efe3c2` · bottle green `#2f5d46` (proposed in place of LAYOUT's maroon, §10) |

---

## 3. The hero: the bridge

**Where:** on x = −1,640, carrying Fogline Run from s 857 to 1,897 (z −1,700 → −660).
- Towers at z −1,530 (s 1,027) and −830 (s 1,727).
- Gates centred on z −1,700 and −660.
- The deck at 52.1–56.0 m, measured from Fogline's own samples.
- The road's half-width is 6.00 m all the way, so the corridor + 4 m reaches ±12.6 m.

### 3.1 What makes it read

The bridge must read the same from three distances: at 100 km/h through the portals, from the city at 1–3 km, and as a red line over the fog at golden hour. The proportions that do that:

| Proportion | Value | Why |
|---|---|---|
| Tower height above the deck : main span | 97.8 : 700 = 1 : 7.2 | Tall, slender towers |
| Cable sag : main span | 85.8 : 700 = **1 : 8.2** | The classic deep, graceful sweep. The cable falls from the saddles (153.8) to 68.0 at mid-span, 12 m above the deck. |
| Side span : main span | 170 : 700 = 0.24 | Short side spans make the towers the event |
| Truss depth : main span | 5.5 : 700 = 1 : 127 | A thin red line from afar, a real truss up close |
| Leg taper | 5 × 6 m at the deck to 3.5 × 4 m at the top (across × along), leaning in 2° | The legs converge and the cables sit right on their tops |
| Panels above the portal | 21, 19, 17 m | They diminish, so the eye reads more height |

**The tower's signature is original:**
- an elliptical portal springing at 14 m, its crown at 22 m;
- X-braced (diamond) panels;
- a deep crown beam with an 8.6 m round oculus ringed in dark red.

It has none of the real bridge's stepped Art Deco portals or fluted vertical recesses. Its silhouette is closer to a generic steel bridge drawing, and its X bracing is ordinary engineering vocabulary.

### 3.2 Towers (`tower()` in `bridge.ts`)

Heights are "h", metres above the deck at the tower (y 54.2).

1. **Pier.**
   - A concrete stadium 54 × 18 m from y −8 to 6, dark `#7f786c` below the tide line at y 2.5.
   - A stepped cap 50 × 15 m from y 6 to 8.
   - LAYOUT's water depth there is −11 m, so the pier's foot is never seen.
2. **Legs.** Chamfered octagonal prisms (`taper`, 0.7 m chamfers) from the cap (y 8) to y 152:
   - centres at x ±(17 − h·tan 2°): ±17 at the deck, ±13.58 at the top, right under the cables at ±13.5;
   - across 5 → 3.5 m, along 6 → 4 m;
   - the inner faces are 14.5 m from the axis at the deck, 1.9 m outside the corridor + 4 m.

   L0 adds dark collars (0.7 m) at h −7, 27, 48, 67 and 84, where the struts meet the legs.
3. **Saddles.** On each leg top:
   - a dark housing 4.3 × 4.9 × 1.0 m;
   - a half-drum r 1.7 m along the bridge, that the cable rides over;
   - a red aircraft lamp on top.
4. **Portal**, 3.0 m deep along the bridge, a plate with an elliptical underside:
   - it springs at h 14 between the legs;
   - its crown is at h 22, half-width 14.3 m;
   - its top beam is at h 27.

   The road has at least 14 m clear everywhere under it.
5. **Struts and panels.**
   - Dark struts (2 m tall, 3.4 m along the bridge) at h 27, 48, 67 and 84.
   - Between each pair, two crossed beams (1.5 × 2.4 m) from leg to leg.
   - L0 adds a diamond plate at each crossing (4.4 m across).
6. **Crown**, h 84 to 97.8:
   - a deep beam with a round oculus (r 4.3, centred at h 91.4);
   - L0 adds a dark torus ring round it (r 4.75, tube 0.5);
   - a dark cap beam 1.2 m deep across both leg tops;
   - a centre aircraft lamp.

   From the deck the oculus is the bright "eye" of each tower against the sky. From the city it is a pinhole of light at sunset.
7. **Below the deck.**
   - A strut at h −6.5 carries the truss.
   - One big X runs from the strut down to the pier cap.
   - A foot strut sits at the cap.

   The tower reads the same whether the fog is in or out.

**Cost of one tower with its pier:** L0 1,152 triangles (glow 36); L1 528.
- L1 drops the collars, the crossing diamonds and the oculus ring.
- L1 cuts the arcs to 8 segments, and the pier ends to 4.

### 3.3 Anchorage gates (`gate()`)

LAYOUT has "concrete housings, where the cables end; the deck passes over them". The road is only 1.5 m above the ground at the north anchorage, so it can't pass over anything. The road passes **through** them instead: each anchorage is a gate, the first and last thing a driver sees on the bridge. This is a change to LAYOUT (§11).

| Part | Size |
|---|---|
| Body | 40 m across (x ±20) × 30 m along (z ±15) |
| Opening | x ±12.6, lintel 7.0 m above the road (road y 52.44 at the north gate, 52.10 at the south) |
| Back block (the landward 20 m) | rises to +14 |
| Front step (the 10 m facing the tower) | +11, so the gate steps down toward the span |
| Footing | starts 3 m below LAYOUT's ground (50.9 north, 45.2 south) |

- **Detail (L0):**
  - a dark band course at +3.6 to +4.2;
  - a cap line on the step.
- **Cable mouths:**
  - dark arched recesses (2.4 m wide, 3.2 m tall) in the front face at x ±13.5, from 7.4 to 10.6 m up;
  - each cable dives into one, just above the opening's corners. The cable reaches the gate face at y 61.3 (north) and 61.2 (south).
- **Lanterns:** on the back corners, dark posts with warm lamp heads (glow).

**Checks:** the gates are `arch` FixedProps, `{ half: 12.6, clear: 7.0, post: 7.4 }`. Check-world 1.9 needs:
- posts at least 2.5 m beyond the wall line (6.0 + 3.0 + 2.5 = 11.5): they stand at 12.6;
- the lintel at least 6.5 m up: it is at 7.0.

**Cost of one gate:** L0 272 triangles; L1 224.

### 3.4 Cables and hangers (`spanParts()`)

**Main cables** at x ±13.5, 0.9 m across (tubes, `bay-cut` with wire widening, tinted `#a53a29`):
- **Main span:** a parabola through the saddles at 153.8 (towers) and 68.0 at mid-span (z −1,180).
- **Side spans:** from each saddle to its gate mouth, with a sag of `1.714e-4 × L²`, the same horizontal tension and load as the main span. That gives the gentle belly real side spans have.
- **Measured heights:**

  | z | −1,685 | −1,600 | −1,530 | −1,400 | −1,180 | −960 | −830 | −760 | −675 |
  |---|---|---|---|---|---|---|---|---|---|
  | Cable y | 61.3 | 107.9 | 153.8 | 101.9 | 68.0 | 101.9 | 153.8 | 107.9 | 61.2 |
- **Segments:** 8 sides, with 18 / 72 / 18 segments for side, main and side span (L0); 5 sides with 10 / 40 / 10 (L1).

**Hangers:** 128.
- 46 a plane in the main span, at 15 m centres symmetric about mid-span (z −1,180 ± 7.5 + 15k), with 12.5 m end bays.
- 9 a plane in each side span, every 15 m out from the tower.

Each is an open 4-sided prism, 0.34 m across, from the top chord to 0.4 m under the cable. They are flagged for wire widening.

The hangers' inner faces are 13.33 m from the axis: 0.73 m outside the corridor + 4 m. They go in `bay-cut`, not in their own InstancedMesh (LAYOUT), which saves 1 + 1 draws.

### 3.5 Deck (`suspension-bridge` dress, Fogline 857–1,897)

The deck is swept along the road's own profile (stations every 15 m at L0, 30 m at L1), so camber and grade match the road exactly. Offsets are from the axis, heights from the road surface.

| Part | L0 | L1 |
|---|---|---|
| Walkways | 8.6 to 13.9, top +0.15, 0.7 m slab, `#a19a8e` | tops only |
| Top chord | 0.7 × 0.8 m at ±13.5, centred −0.95 | — |
| Bottom chord | 0.7 × 1.0 m at ±13.5, centred −5.0 | — |
| Warren web | a cut card from −4.5 to −1.35 at ±13.5 (cell 17) | painted on the band (cell 23) |
| Outer railing | a cut card at ±13.9, +0.15 to +1.3 (cell 18) | — |
| Soffit | under the road at −1.0, ±13.9, dark red | — |
| Lateral bracing | a cut card at −5.4, ±13.5 (cell 19) | — |
| Closed band | — | ±13.9 from +0.15 to −5.5, red |

**Fit with the engine:**
- On bridge spans the road mesh drops its outer columns 1.3 m (a skirt at ±(hw + 2.6) = ±8.6), and the walkway's inner edge sits on that line, at +0.15: it is the kerb.
- The collision wall stays at hw + 3.0 = 9.0 (LAYOUT request 7: the barrier stays visual).
- The railing is 4.9 m beyond the wall, outside the corridor + 4 m.
- Pillars are skipped on dressed spans, so nothing comes down through the Brick Fort.

**Cost of the span** (cables, hangers, deck, lamps): L0 9,848 triangles (cut 5,160, solid 4,136, glow 552); L1 2,564.

### 3.6 Lamp standards

46 dark-red standards: 23 positions × 2 sides.
- Each is a 7.4 m pole on the walkway's outer edge at ±13.2 (inner face 13.05, outside the 12.6 line), with a 1.8 m arm reaching in to a lamp head at ±11.6, 7.2 m up.
- They stand every 45 m from mid-span: z = −1,180 + 45k, k = −11 … 11.

That spacing puts them:
- at hanger midpoints in the main span;
- at least 5 m from any hanger in the side spans;
- at least 10 m from the towers and the gates.

The road's light pools must fall at the same places. That is a change to the bridge's lamp zone, from `{ from: 857, to: 1897, spacing: 50 }` to `{ from: 882, to: 1872, spacing: 45 }` (§11).

### 3.7 Detail levels and cost

| Instance | L0 within (Medium) | L0 triangles | L1 triangles |
|---|---|---|---|
| Each tower with its pier | 0.9 D (585 m) | 1,152 | 528 |
| Each gate with its side span (cables, hangers, deck, lamps) | 0.9 D | about 1,900 | about 650 |
| Main span | 0.9 D | about 6,600 | about 1,700 |
| **Whole bridge** | | **12,696** | **4,068** |

- **Low:** L0 within 0.5 D (190 m); no lamp standards.
- **High and Ultra:** add rivet-line relief and the walkway's lamp-post bases.

**Shadows:** while the car is on the bridge, the span instance and one tower are inside the shadow extent. The hanger harp's shadows striping the road at golden hour (E1) are the shot.

**Previews** (`lm/out/`): `deck-portal.png` (the driver at s 1,000), `bridge-golden.png` (above the fog), `bridge-elevation.png`, `tower-front.png` and `tower-front-lod1.png`, `bridge-far.png` (L1 from 1.7 km), `city-from-span.png`.

### 3.8 Placement and IP

- **Placement:** check-world 1.9 is met. The legs are 14.5 m from the axis, the hangers 13.33 m, the lamps 13.05 m and the railing 13.9 m (the line is 12.6 m). The gates meet the arch rule (§3.3). The piers are water props, 446 and 363 m from the nearest glide (LAYOUT).
- **IP:**
  - It has no name: in code it is `bridge` (LAYOUT request 13 tests this).
  - The towers are an original design: elliptical portal, diminishing X panels and an oculus crown. They have no stepped Art Deco portals and no fluting.
  - The colour is a deep oxide red (`#b5402c`), not an aviation-orange match. A red suspension bridge alone is generic; Lisbon's and many others are red.
  - At night the cables carry **no** LED light art: the light art on another bay bridge is a copyrighted artwork (§7).

---

## 4. Victorians: the city's fabric

### 4.1 The house (`victorian()` in `houses.ts`)

**Inputs:** width w (6.5–9 m; Painted Row 11), depth d (18 m), plinth p, floors (2 or 3), crown (`gable` or `flat`), bay (`canted` or `square`) and bay side, stairs (`front` or `recessed`), body tint.

**The plinth** steps with the slope: p = clamp(2.4 + (ground at the front − ground at the back) × 0.5, 1.2, 4.5). On a 20 % street the downhill houses stand on 3–4.5 m garage storeys and the uphill ones on 1.2 m. That stepping is what makes the street read as steep even at L2.

**L0** (168 triangles gabled, 140 flat):
1. **Body.**
   - The garage storey: box w × p × d, on cell 4, plinth grey.
   - The upper storeys: box w × 3.5 m × (floors − 1) × d, tinted.
2. **Bay,** through the upper storeys on one side of the front: bw = min(3.4, 0.45w), its centre 0.5 m in from the side.
   - Canted: a 4-sided prism 0.95 m deep, with 0.6 m returns.
   - Square: a box 0.95 m deep.
   - Either way it has a trim cap (0.35 m) on top.
3. **Crown.**
   - **Gable:** a front gable gh = min(4.2, w/2) on shingle cell 5, with two roof boards (0.18 m) falling from the ridge to 0.35 m eaves, a back gable, and a trim cornice (0.45 × 0.5 m) under the front gable.
   - **Flat:** a 1.4 m false front with a deep cornice (0.8 m tall, 0.9 m out) on cell 7.
4. **Entry,** on the other side from the bay: a door recess 1.4 × 2.6 m and a hood.
   - Front stairs are a wedge running out max(1.2, 1.1p) m, 1.6 m wide.
   - Recessed stairs are a landing inside the porch.
5. **Trim:** corner boards 0.25 m and a cap on the plinth. These white lines read at 100 m.
6. **Windows** are atlas cells (0, 1, 2, 4), never geometry. (The previews draw dark patches in their place.)

**L1** (30 triangles gabled, 36 flat; `lean()`) has no hidden faces:
- one body box;
- the bay as a box;
- for a gable: one front triangle, one back triangle and two roof planes;
- for a flat front: the cornice.

**L2** (5 triangles; `rowStrip()`): a front quad, plus a gable triangle and one roof plane, or a flat roof. Strips run down a block face.

**Hero extras** (Painted Row, 308 triangles a house):
- porch posts and a porch roof;
- an accent frieze between storeys;
- a finial;
- a half-torus sunburst in the gable.

**Previews:** `out/house-sheet.png` shows L0 gable, L0 flat, L0 2-storey, L1 gable, L1 flat and a hero.

### 4.2 Painted Row (hero)

Seven heroes on Ridge Street's north side, x −20 to 57 (11 m each), facing south across the street to Painted Row Park.

- **Footprint:**
  - The **facade line is at z −93.7**, and bays, porches and cornices end at −92.4. LAYOUT puts the fronts at −92.4, but the corridor + 4 m is 12.35 m from the centreline (z −80), so every bay would have stuck out 1.3 m into it (§11).
  - 18.3 m deep, to −112.
  - The sidewalk is at the road's 65.9 m; plinth 2.0 m; three storeys; 13.2 m to the gable tips.
- **Colourways** (body / accent), west to east, all with white trim:

  | House | Body | Accent | Crown |
  |---|---|---|---|
  | 1 | lavender | `#6a4a7a` | gable |
  | 2 | mint | `#3f6f55` | gable |
  | 3 | butter | `#b8862e` | flat |
  | 4 | rose | `#8a3a48` | gable |
  | 5 | sky | `#3a5378` | gable |
  | 6 | cream | `#3f7f7f` | flat |
  | 7 | sage | `#5b6e3e` | gable |

  Bays alternate sides, and every third house has a square bay. Two flat fronts break the rhythm of gables, as real rows do.
- **The turret:** the east house carries a round corner turret on its east corner, bulging onto the open garden side (centre x 57.2, z −95.1):
  - r 2.0, 11.5 m tall, from the plinth;
  - a trim ring;
  - a witch's-hat cone r 2.5 × 5.2 m, its tip at y 84.6.

  It gives the row an end and a skyline.
- **The view.** From the park, the row is seen in front of the bay. Pelican Island and the bridge's towers sit over the roofs to the north and north-west, so the photo camera and a replay shot sit at about (30, 71, −36), looking north (`out/painted-row.png`).
- **Cost:** 2,008 triangles at L0 (one instance; L1 is seven `lean()` houses plus the turret: about 300).
- **Placement:**
  - It is 0.2 m outside the corridor + 4 m at its nearest point (the west house's cornice).
  - It is 59 m from the reservoir glide's landing.
  - KEEP_OUT keeps the lot fill off x −26 to 63, z −116 to −88.
- **IP:** generic Victorian types (Italianate flat fronts, Stick-style gables, one Queen Anne turret) in our own colourways. It is not a copy of any real row's facades, colours or order.

### 4.3 The lot fill (`lots()` in `city.ts`)

The fill covers every street of LAYOUT's grid inside `GRID_BOX`:
- north–south streets at x = 300 + 120k;
- east–west streets at z = −80 + 110k.

**Lots, per block** (120 × 110 m):
- The north and south faces run the whole 104 m side.
- The east and west faces fill the 58 m between them.
- The front is 9 m from the street centreline, and the lot is 18 m deep.
- Widths are drawn from 6.5–9 m (mean 7.94).
- The last lot on a face takes up the remainder.

**A lot is kept only if:**
1. its whole footprint (stairs to back wall) is in the `city` biome;
2. its whole footprint is at least 4 m from the four parks (`GRID_HOLES`). Checking only the front point put houses in Painted Row Park, so the whole footprint is checked;
3. every corner, including 2.6 m of stairs in front, is outside the corridor + 4 m (hw + 6.6), and 16 m from the centreline within 60 m of the Cable Drop's crests (Lantern 2,681 and 2,791);
4. failing that, it is pushed back up to 7 m and given recessed stairs (71 "race-street" lots), or else dropped;
5. its centre is at least 20 m + half its depth from every glide line (all are taller than 10 m);
6. it is not in a KEEP_OUT box: Painted Row, the lantern, the gatehouse, the turntable.

**Each lot's draw** (seed 1906): 72 % three storeys, 55 % gabled, 60 % canted bays, and a colour from the 12 pastels (the first seven twice as likely).

**Totals:** 6,092 lots in 177 blocks:

| Sector (3 × 3 over the grid box, west to east, north to south) | 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
|---|---|---|---|---|---|---|---|---|---|
| Lots | 1,062 | 902 | 451 | 969 | 803 | 57 | 982 | 809 | 57 |

**What this replaces.** The `rowhouse` and `block` scenery kinds come out of the `city` biome inside the grid box. The biome's scenery mix becomes cypress street trees and scrub only. Downtown's `block` kind is replaced by §5.10. Outside the grid, the `rowhouse` kind isn't needed at all.

**Previews:** `out/cable-drop.png` (Pelican Island dead ahead down the Drop: L0 within 160 m, L1 within 650 m, L2 beyond) and `out/city-from-span.png`.

### 4.4 Fort Hill's rows (`fortHillRows()`)

Fort Hill Steps (Fogline 2,600–3,050, heading about 104°) is off the grid, so its rows are route-relative:
- lots 6.5–9 m wide on both sides, fronts parallel to the road;
- the front line is at hw + 9.2 m (16 + 2.6 m within 60 m of the crests at 2,580, 2,740 and 2,890);
- 16 m deep;
- the same plinth rule and Lot records as the grid fill.

**Only 17 lots qualify:**
- s 2,600–2,820 is the `bluff` biome (eucalyptus woods);
- the south side below 2,960 is `waterfront`.

**Proposal (§11):** make a 40 m `city` strip on both sides from s 2,650. That gives 36 lots, and the Steps become a Victorian street falling to the bay, as LAYOUT's §4 intends.

### 4.5 Cost of the fabric

The table counts block-level tiles within ±50° of the chase camera's heading. L0 is counted at 0.8 × measured, because production drops hidden bottoms and party walls. Per lot: L0 124, L1 33, L2 5 triangles.

| Preset (D0 / D1, m) | Fogline mean / worst | Lantern mean / worst |
|---|---|---|
| Low (90 / 380) | 12.8 k / 30.5 k | 18.2 k / 40.9 k |
| **Medium (160 / 650)** | **18.5 k / 35.6 k** | **32.1 k / 69.7 k** (s 1,224: 152 lots at L0 in 6 blocks, 1,044 at L1, 3,326 at L2) |
| Medium with D1 500 m | 16.4 k / 30.5 k | 26.2 k / 54.6 k |
| High (240 / 850) | 23.2 k / 48.4 k | 45.8 k / 95.7 k |
| Ultra (320 / 1,100) | 30.7 k / 71.0 k | 62.2 k / 140.9 k |

Measured by `count_city.ts` (`out/city_cost.txt`). If Medium's frame is tight on Lantern, D1 500 m saves 15 k at the worst point with no visible change (L1 and L2 differ by a few pixels at 500 m).

---

## 5. Landmarks

Triangles are measured. Every landmark has two LODs:
- **Hero class** (the clock pier, the Rotunda, Pelican Island): L0 within 0.9 D (585 m on Medium).
- **Large class** (everything else): L0 within 0.45 D (293 m).

Glow parts are `bay-glow`; "cut" parts are `bay-cut`.

### 5.1 Pelican Island

**Sites:**
- the lighthouse at (240, 34.2, −1,460);
- the cellhouse at (310, 38, −1,460);
- the water tower at (380, 25.9, −1,440);
- the dock shed at (445, 3, −1,418).

It is dead ahead down the Cable Drop.

**Recipe:**
- **Cellhouse:** a plain concrete block 90 × 14 × 25 m.
  - Cell 13 gives rows of tall barred windows.
  - A 1.2 m parapet.
  - Seven roof vents (3 × 2.2 × 3 m).
  - A low admin wing toward the lighthouse (24 × 9 × 14) and a rear wing (22 × 6 × 16).
- **Lighthouse:** an octagonal white tower tapering 5.2 → 3.6 m over 17.5 m, then:
  - an iron gallery (r 2.9);
  - a glazed lantern room (r 1.6 × 3 m);
  - a ribbed iron cap.

  Its top is at y 58.5 (LAYOUT: 58).
- **Water tower:** a tank r 4.5 × 8 m with a conical roof, on a battered four-leg steel trestle 21 m tall. It has braces at 7 and 14 m (cut, wire-widened). Its top is 30 m above the ground.
- **Dock shed:** 36 × 7 × 12 m with a hipped slate roof.
- **Guardhouse ruin:** three broken wall stubs.

**Night:** the lighthouse lamp (glow) and the sweeping beam: the coast's two-cone beam, 130 m, pivoted in the lantern room and merged into one mesh (1 draw, dusk and night).

**Cost:** L0 662 triangles; L1 318. At 0.85–2 km it is a white block and a white tower on a tawny rock: that is enough.

**IP:** a real historic island is fine to evoke. This one is generic, unnamed, and has no lettering ("no lettering anywhere").

### 5.2 The clock pier and its campanile

**Sites:**
- the tower at (130, 3.2, −655);
- the shed from x 60 to 200, z −665 to −700;
- the timber pier deck from x 50 to 210, z −645 to −765, on piles every 19 m.

**Recipe:**
- **Pier deck:** 160 × 120 m at y 3.2, timber cell 15.
- **Shed:** a stone body 140 × 9 × 35 m on cell 27, with:
  - a shallow slate gable (3.6 m);
  - L0: a white cornice, a clerestory 120 × 2.4 × 6 m and its own small gable.
- **Campanile**, top at y 65.2 (LAYOUT: 62 m tall, top 65):
  1. a stone plinth 14.5 m square, 4 m tall;
  2. a brick shaft 12 m square and 40 m tall, with corner pilasters (1.4 m) and three stone bands (L0);
  3. a stone clock stage 13.2 m square, 7.5 m tall, with four cream clock faces r 2.7 (cell 29: bar marks, no numerals) in iron rings;
  4. an open belfry, 7 m: corner piers and, on each face, an arcade plate with two round-arched openings;
  5. a white cornice;
  6. a low copper pyramid cap (3.6 m);
  7. a red lamp.

**Moving hands:** on High and Ultra, the clock hands are two thin boxes per face, set to the game's time of day. On Low and Medium they are painted in the cell.

**Night:** the clock faces glow (emissive class 3), and the belfry is floodlit from the cornice (the A channel).

**Cost:** L0 1,820 triangles; L1 308.
- It is seen from the grid at the start and finish of the circuit (Lantern s 3,123, 50 m right), and from Fogline after the line.
- Preview: `out/waterfront.png`.

**IP:** a generic Italianate campanile with an open belfry and a low pyramid cap. It is not the real ferry building's tower (which is modelled on a Spanish cathedral tower) and has no lettering.

### 5.3 The Brick Fort

**Site:** (−1,640, 8.8, −750), under the bridge's south side span. Its top (23 m) is 30 m below the road, and its mast top (36.8) is 10.7 m below the truss.

**Recipe:**
- **Walls:** a ring of casemate walls 50 (x) × 80 (z) m, 6 m thick and 14 m tall, in brick. Cell 10 gives three tiers of arched casemate openings.
- **Bastions:** four corner bastions, 11 × 15.5 × 11 m, dark brick.
- **L0 detail:**
  - two stone tier lines at 4.6 and 9.2 m;
  - a crenel card round the parapet (cut);
  - a 14 m white flag mast with a plain red pennant: no emblem.

It sits 25 m clear of the south tower's pier.

**Cost:** L0 140 triangles; L1 96.

**IP:** a generic 19th-century brick coastal fort, unnamed. Historic forts are fine to evoke.

### 5.4 The Rotunda

**Site:** (−605, 13, −470), on the Lagoon's west shore. Lantern s 820, 75 m to the left.

**Recipe:**
- a stone stylobate r 21–21.5, 2.2 m;
- 20 plain Doric columns (12 at L1), r 0.75–0.9 and 11 m tall, on a 19 m radius;
- an open entablature ring r 20.2, 2.6 m deep, with its roof ring;
- a sandstone drum r 12.5, rising 7.8 m above the ring;
- a stone cornice r 13.2;
- a terracotta dome r 12.6 rising 11.6 m;
- a small lantern (r 1.6 × 1.6 m) with a cap.

The top is **38 m above the ground** (y 51), as LAYOUT gives. The prototype first stopped at 29.6 m; it is fixed.

**Cost:** L0 1,104 triangles; L1 492.
- Preview: `out/rotunda.png`.
- 41 m outside the corridor + 4 m, and 192 m from the nearest glide.

**IP:** a generic Doric rotunda and dome. It has none of the real exhibition palace's Corinthian order, its colonnade wings, or its sculpted figures and planters.

### 5.5 The Old Reservoir

**Recipe:**
- **The gatehouse** at (−195, 58.5, −40): brick, 6 × 5.6 × 6 m, with a hipped slate roof (2.4 m). It stands 8 m tall, 34 m from the glide.
- **The rim's coping:** a 1 m brick band in 48 segments on the rim ellipse (rx 45.6, rz 35.6), following the ground.
  - It is **cut where the glide crosses the rim:** no segment comes within 8.6 m of the glide line. LAYOUT's §2.2 calls this the railing gap; the nearest segment is now 10.4 m from it.
- **The brick lining** is the terrain's paint (LAYOUT).

**Cost:** L0 96 triangles; L1 20.

### 5.6 Lantern Hill's lantern

**Site:** (300, 88.4, −20), the hilltop garden; Lantern s 2,193, 60 m to the right.

**Recipe:**
- a stone base, two steps (3.2 m and 2.2 m square);
- a 9.2 m tapered cast-iron column;
- a capital;
- L0: four arm lanterns (glow);
- a big glazed head, 1.1 → 1.5 m square and 1.3 m tall (glow);
- an iron hipped cap.

The whole thing is 14.5 m tall: the hill's name, lit at night.

**Cost:** L0 198 triangles (glow 70); L1 98.

### 5.7 Tower Hill lookout

**Site:** (650, 70.5, −330), the summit park.

LAYOUT's table puts it at (650, −330). `scripts/sites.ts` used (700, −330), where the ground is 58.9. This file uses the table; the lead should confirm (§11).

**Recipe:**
- a stone base r 7.5–8;
- a plain round shaft r 6.0 → 5.6, 38 m tall, pale stone `#d8cdb8`;
- a corbel ring (2.2 m) out to r 7;
- a gallery floor and parapet;
- a glazed lantern room r 4.4 × 4.2 m;
- a copper dome;
- a lamp.

The top is at y 120.5: 50 m with the finial; LAYOUT gives 48 m to the room.

**Cost:** L0 364 triangles; L1 232.

**IP:** plain, not fluted, with a glazed room. It is deliberately *not* the real hill's fluted concrete column with its arcaded top.

### 5.8 Grand Hill hotels

**Sites:** two bodies on Grand Hill's crest (ground about 93 m): one at (352, 338), 45 m tall; one at (408, 318), 60 m tall and turned 7°.

**Recipe:**
- warm stone bodies 40 × 25 m;
- a white cornice;
- a steep slate mansard (a 7 m hip with an 18 m ridge);
- L0: 14 dormers each.

**Cost:** L0 400 triangles; L1 64.

**IP:** generic Second Empire hotels with no names, signs or flags.

### 5.9 The Twin Summits mast

**Site:** (−360, 259.1, 1,360).

**Recipe:**
- a square lattice mast tapering from 8 m to 2 m across over 110 m, in 11 alternating red `#d0352a` and white bands;
- four leg beams per band, and lattice faces on cell 20 (all `bay-cut`, wire-widened);
- grey platforms at 40 and 80 m;
- three blinking aircraft lamps.

The top is at y 371.7: the city's highest light, seen from both routes.

**Cost:** 676 triangles at both LODs.

**IP:** one square lattice mast. It is **not** the real three-legged tower with its cross-arms.

### 5.10 Downtown

**Where:** x 760–1,150, z −300 to 300, 600 m or more from the circuit.

**Recipe:**
- Four sites in each of the 18 downtown blocks.
- 62 % of sites are towers; the rest are 4–10 storey blocks (44 × 40 m).
- Tower height is 40 + 115 × (how central it is) + up to 30, capped at 180.
- Each tower is a shaft (20–32 × 18–30 m) to 55–75 % of its height, then a set-back upper part at 78 %. Over 110 m it gets a crown box. L0 adds a plant room.
- Tones are the seven greys and sandstones in §2.4, on cells 24–25.

**Result:** 39 towers (LAYOUT: "about 30") from 40 to 180 m. They are tallest at (960, 20) and fall away to the edges, so the cluster reads as a hill of towers behind Lantern Hill and Tower Hill.

**Cost:** L0 1,788 triangles; L1 1,320.

**IP:**
- **no pyramid**;
- no tall rounded obelisk;
- no lit crown;
- no recognisable tower;
- no signs or logos;
- flat roofs and set-backs only.

### 5.11 The Drawbridge Leap (`slip-bascule` dress)

**Site:** the slip from x −311 to −289, on the waterfront road at z −605 (road at 5.0 m, half-width 5.75; the wall line is at 8.75).

**Recipe:**
- **The leaves:** the ramp (LAYOUT request 3) is the two 11 m leaves, raised 9° to a 1.7 m lip. Each carries side girders (0.6 × 1.5 m, steel blue-grey `#6a7f8a`) on its edges at ±9.3, rising with it. They are the span's railing.
- **The heel pits:** concrete, 4 × 4.5 × 22 m, below the deck.
- **L0 additions:**
  - traffic booms, **raised** (5.5 m vertical arms, striped, cell 36), on posts at ±12.9, outside the corridor + 4 m (12.35);
  - red lamps on the far posts.
- **The operator houses:** NE (−282, 5, −622) and SW (−318, 7, −588).
  - Brick, 6 × 5.4 × 6 m.
  - L0: a white window band.
  - A hipped slate roof; the top 9.0 m above the ground.
  - Their faces are 14 m from the centreline.

**Checks:** everything over the slip is under 10 m tall and at least 9.0 m from the flight line (≥ 8.6).

**Cost:** L0 208 triangles; L1 112.

### 5.12 The canal bridge (`canal-bascule` dress)

**Site:** x −463 to −447.

**Recipe:**
- one lowered 16 m leaf with side girders at ±9.3;
- an overhead counterweight frame: two A-posts each side at **±11.8**, and a 4 × 3 × 24.6 m concrete counterweight across the road, its underside 8.1 m up.

**Checks:** as an `arch` FixedProp, `{ half: 11.55, clear: 8.1, post: 0.5 }`:
- the posts' inner faces are at 11.55, beyond the arch rule's 8.75 + 2.5 = 11.25. LAYOUT's first sketch at ±10.2 failed it;
- the lintel at 8.1 m clears 6.5.

**Cost:** 84 triangles.

### 5.13 The turntable and its tram

**Site:** (300, 4, −632), between the waterfront road and the seawall; the Cable Drop's rails run on to it (§6.2).

**Recipe:**
- a timber disc r 6, 0.35 m tall;
- L0: an iron rim ring.
- The **tram**, 8.5 × 2.5 × 3.5 m, parked along the line (north–south):
  - a green underframe and skirt;
  - a cream closed saloon in the middle (2.2 × 2.0 × 4.0 m);
  - L0: open ends with outward-facing benches and four posts each, and four wheel sets;
  - a green roof with a cream clerestory.

**Cost:** L0 408 triangles; L1 84. It is 10.7 m outside the corridor + 4 m.

**IP:**
- a generic heritage cable tram (the combination form is common to many cable and horse tramways);
- **no numbers, route boards, lettering or emblems**;
- **livery cream and bottle green** `#2f5d46`, not cream and maroon (§10). The tram never moves: the Drop is a race road.

### 5.14 Finger piers

Five finger piers east of the clock pier, at x 420, 540, 660, 780 and 900. x = 300 stays open, so the Cable Drop's view to Pelican Island is clear.

**Recipe** for each:
- a timber deck 30 × 150 m (z −797 to −647) at 2.8 m;
- a shed 24 × 9 × 140 m with a shallow slate gable;
- a bulkhead front on the seawall: 26 m wide, 14.5 m tall, with stepped shoulders, and one great arch between pilasters (cell 28). **No pier numbers.**

At night a pair of lamps hangs at each arch (glow).

**Cost:** 52 triangles each (260 for five). They are water props.

### 5.15 Marina boats

60 boats in the marina basin (x −880 to −462, z −770 to −690), in three rows of 20 at 22 m spacing.
- 60 % are 10 m sloops (masts 9–11 m); the rest are 14 m ketches (13–14 m).
- Hulls are white with a boot stripe (cell 32), and covers in five colours.
- Masts are `bay-cut`, wire-widened.

They bob and roll like the coast's fishing boats: instance matrices are updated each frame.

**Cost:** 1,920 triangles for 60 (32 each). They are off on Low (LAYOUT). They are water props, 80 m from the Drawbridge Leap's flight.

LAYOUT's yacht club on the west mole: an 18 × 6 × 10 m white clubhouse with a hipped roof, a flagless mast and a veranda (about 60 triangles). It isn't in the prototype.

### 5.16 Headland viewpoint

**Site:** (−1,100, 117.5, **−1,959**), on the sprint's start straight. It moves 2 m north of LAYOUT's −1,957, so the terrace spans 13–25 m from the centreline (the corridor + 4 m is 12.6).

**Recipe:**
- a stone terrace 30 × 12 m;
- a low wall on its far edge;
- L0: three coin telescopes (iron, pedestal and head), turned south-west toward the bridge.

**Cost:** L0 90 triangles; L1 24. Its margin to the corridor + 4 m is 0.4 m.

---

## 6. Streets

### 6.1 Hydrangea Bends (the crooked street, Lantern 2,192–2,600)

The street itself is the route. Its dress makes it read as the flower switchback:
- **Paving:** brick red `#8e4a3c`, through LAYOUT request 6 (a road tint per span). Without that, plain asphalt, and the beds carry the look.
- **Flower beds** between the legs: `scrub` tinted hydrangea blue `#6d8fd0`, pink `#d98cb3` and leaf green (the atmosphere agent's scenery).
  - They are edged with clipped hedges: boxes 0.9 m wide × 1.1 m tall, on cell 44.
  - They sit on brick-capped retaining walls (cells 43 and 47) 0.6–1.4 m tall, which follow the ground on the inside of each bend.
  - Hedges and walls keep the corridor + 4 m (12.35 m): beds fill only what is left between legs.
- **Pedestrian steps** run straight down both sides of the switchback block, as on real crooked streets:
  - a stepped prism 2.4 m wide on cell 42, with a hedge on the street side;
  - about 30 triangles per 10 m of fall.
- **Lamps:** ornamental globe posts every 25 m (the lamp zone), both sides (§6.3).
- **Houses** at the top and bottom come from the lot fill. The garden block is a grid hole, so nothing is built in the beds.

**Cost:** about 1.5 k triangles for walls, hedges and steps (`bay-solid`, block-tiled with the fill).

### 6.2 The Cable Drop's rails

The rails run on Lantern 2,590–2,918, then across the plaza to the turntable.
- **Two tracks** at ±2.3 m from the centreline (gauge 1.07 m). Each track has two steel rails (0.07 m) and a cable slot (0.03 m) between them, in the shape of cell 40.
- They are laid as strips lifted 3 cm off the road surface, in `bay-solid`: about 2 k triangles, 0 extra draws (LAYOUT budgets 1).
- They are visual only; physics never sees them. On the Drop's crests they follow the road exactly, so a car landing on them lands on the road.

### 6.3 Lamp posts and small props

Lamp posts are placed at the lamp zones' pool positions, both sides (`side: 0`), outside the corridor + 4 m. Their heads are `bay-glow` at night.

| Lamp type | Recipe | Where |
|---|---|---|
| **Globe** | a fluted iron post 4.2 m, one opal globe (`#ffc48a` at night) | Painted Row and Hydrangea Bends (25 m) |
| **Harbour double** | an iron post 6 m with two lanterns on a cross-arm | the promenade, the plaza, the waterfront (30 m) |
| **Street** | a plain post 7 m with a short arm | Ridge Street, the marina and the Drop (30–36 m) |
| **Bridge** | §3.6 | |

Each type is 40–70 triangles.

Other props:
- **Kerbs and bollards** on every `none` stretch (LAYOUT request 7): granite kerbs on cell 41, and cast-iron bollards every 6 m (12 triangles each).
- **Parked cars** on the steep streets: generic two-box stand-ins, 4.3 × 1.8 × 1.5 m, 24 triangles, in muted colours.
  - They park **at 90° to the kerb**, wheels turned, on streets steeper than 12 %; elsewhere parallel.
  - They stand only outside the corridor + 4 m, and never within 60 m of a crest.
  - No makes, badges or plates.
- **Fences and gates:** iron fences round Painted Row Park and the Reservoir's lawn (cut, cell 45).
- **Benches** in the parks, and steps from the sidewalks.
- **Trolley wires** (High and Ultra, optional), on non-race streets only, so nothing hangs over a race road: wire-widened lines at 7 m in `bay-cut`.

---

## 7. Night and fog

The atmosphere agent owns the fog bank (sheets at 30–42 m), the sky and the light pools. The architecture's part:

- **The bridge rises out of the fog.**
  - The tower legs carry the flood channel A, baked from 1 at the pier cap to 0 at h 40. At dusk and night the lower towers glow warm `#ffd8a8` as if floodlit from the piers. With the bank at 30–42 m, the legs emerge lit from the fog.
  - The crowns stay dark except for their lamps, and the oculus is a dark eye against the night sky.
- **Lamps.**
  - The 46 deck lamps are warm glow quads over the road's pools.
  - The gate lanterns.
  - The aircraft lamps blink at 1 Hz in pairs, with phases offset per tower: the saddles, the crowns, the mast's three, the campanile, and the tallest downtown roofs.
- **No cable necklace.** The cables stay unlit. This keeps the bridge apart from New York's (which strings its cables with lights) and away from the copyrighted LED artwork on a real bay bridge.
- **Windows:**

  | | Share of panes lit |
  |---|---|
  | The fabric | 0.35 at dusk, 0.55 at night |
  | Downtown | 0.3 after 22 h |
  | Painted Row | porch lamps always lit at night |
- **The clock faces glow.** Pelican Island's lighthouse sweeps its two beams over the bay (E5 Foghorn Run).
- **Light list for the atmosphere agent** (positions in §3.6 and §5):
  - deck lamps at x −1,640 ± 11.6, y deck + 7.2, z −1,180 + 45k;
  - gate lanterns on the gates' landward corners, at (−1,640 ± 18.5, road + 16.6, −1,713.5) and (−1,640 ± 18.5, road + 16.6, −646.5);
  - the lighthouse at (240, 53.8, −1,460);
  - the lantern head at (300, 101.3, −20);
  - the clock faces at y 51.

**Wet** (E6 Squall): roofs, decks and sills go glossy, and the bridge's red darkens 25 % × 0.3 (painted metal).

---

## 8. Detail levels per quality, and the budget

**LOD distances** scale with each quality's scenery distance D (Low 380, Medium 650, High 850, Ultra 1,100 m):

| Class | L0 within | L1 within | Beyond | Medium (m) |
|---|---|---|---|---|
| Lot-fill blocks | D0: 90 / 160 / 240 / 320 | D1: 380 / 650 / 850 / 1,100 | L2 to the far plane | 160 / 650 |
| Bridge parts | 0.9 D (Low 0.5 D) | always | — | 585 |
| Hero landmarks (Pelican Island, clock pier, Rotunda, Painted Row) | 0.9 D | always | — | 585 |
| Large landmarks (everything else in §5) | 0.45 D | always | — | 293 |
| Street props (lamps, bollards, cars, hedges) | in L0 block tiles | culled beyond D0 | — | 160 |

**Per-quality extras:**

| Preset | Changes |
|---|---|
| **Low** | No boats, no deck lamp standards (pools only), no clock hands, no parked cars. Bridge L0 within 190 m. Landmark shadows only within the 45 m shadow extent. |
| **Medium** | Everything above, at the table's distances. |
| **High** | Clock hands; the bridge's rivet relief; parked cars at L1 too. |
| **Ultra** | Trolley wires; the window-reveal parallax on every lit pane. |

**Budget (Medium, worst view), against LAYOUT §5's budget:**

**Draws:**

| Item | Main | Shadow |
|---|---|---|
| `bay-solid` batch (the bridge, every building, piers, decks, boats, rails, the tram, clock hands) | 1 | 1 |
| `bay-cut` batch (cables, hangers, truss web, railings, bracing, crenels, fences, lattices, masts) | 1 | 1 |
| `bay-glow` (dusk and night) | 1 | — |
| Lighthouse beam (dusk and night) | 1 | — |
| **The city's architecture** | **2 by day, 4 at night** | **2** |
| LAYOUT's table for the same items (landmarks 2 + 2, downtown 1 + 1, suspenders 1 + 1, rows 2 + 2, boats 1 + 1, rails 1) | 10 | 6 |

That leaves LAYOUT's fog sheets (1) and the scenery kinds unchanged.

**Triangles in view:**

| | Lantern, worst (s 1,224) | Fogline, worst (on the bridge) |
|---|---|---|
| Fill | 69.7 k | 35.6 k |
| Painted Row | 2.0 k | 2.0 k (if in view) |
| Landmarks, all at L0 (upper bound) | 10.2 k | 10.2 k |
| Bridge | 4.1 k (L1) | 12.7 k (L0) |
| **Total** | **86 k** | **60 k** |
| Shadow pass | about 20 k | about 25 k |

LAYOUT estimated about 50 k. The difference is the fill: LAYOUT's two rowhouse variants covered the routes' edges only, and this fills the whole grid. The far city is what reads from the bridge and from the hills. On Medium, D1 500 m brings Lantern's worst view down to 71 k.

**Memory** (§2.3): about 25–31 MB of geometry on Lantern, 20 MB on Fogline, plus the 22 MB atlas.

**Download:** nothing. Everything is procedural code (the generators are about 1,400 lines in the prototype).

---

## 9. Placement (check-world 1.9)

The rules:
- 4 m clear of the corridor (hw + 2.6 + 4);
- 8.6 m from glide lines;
- anything taller than 10 m at least 20 m from glides and ramp flights;
- arch posts at least 2.5 m beyond the wall line (hw + 3.0), lintels at least 6.5 m up;
- nothing in the water except water props.

These are measured by `probe8.ts` over every vertex at L0. "Margin" is the distance beyond the corridor + 4 m.

| Item | Margin to the corridor + 4 m | Glide gap | Note |
|---|---|---|---|
| Bridge legs / hangers / lamp posts / railing | 1.9 / 0.73 / 0.45 / 1.3 m | 363–446 m | |
| Anchorage gates | arch: posts 12.6 ≥ 11.5, lintel 7.0 ≥ 6.5 | | `arch` FixedProp |
| Brick Fort | under the deck, 30 m below the road | 263 m | LAYOUT: under the road, not under a glide |
| Every lot (grid and Fort Hill) | ≥ 0 by construction, stairs included; 16 m at the crests | ≥ 20 + d/2 | §4.3 |
| Painted Row | 0.2 m | 59 m | facade line moved (§11) |
| Clock pier | 27.4 m | 204 m | water prop |
| Rotunda | 41.2 m | 192 m | |
| Turntable | 10.7 m | 445 m | |
| Lantern | 45.8 m | 381 m | |
| Reservoir gatehouse and coping | 2.2 m | coping 10.4 m (gap under the glide); gatehouse 34 m, under 10 m tall | |
| Viewpoint | 0.4 m | 79 m | moved 2 m north (§11) |
| Drawbridge | girders at ±9.3 are the span's railing (beyond the 8.75 wall); booms 0.3 m; houses 1.65 m | 9.0 m, under 10 m tall | dress |
| Canal bridge | arch: posts 11.55 ≥ 11.25, lintel 8.1 | 11.4 m, under 10 m tall | posts moved (§11) |
| Island, lookout, hotels, mast, downtown, piers, boats | over 120 m | 80–1,430 m | boats and piers are water props |

---

## 10. IP safety, summarised

- **The bridge:**
  - no name, in code or on screen (LAYOUT request 13 tests this);
  - original towers: elliptical portal, diminishing X panels, oculus crown, and smooth tapered legs. It has no stepped Art Deco portals and no fluting;
  - oxide red, not an aviation-orange match;
  - no cable light art.
- **No lettering, numbers or emblems anywhere:** not on the island, the piers' bulkheads, the tram, the fort's pennant, the clock faces (bar marks, no numerals), the hotels or downtown.
- **The tram:** a generic combination cable tram in **cream and bottle green**, with no route boards or numbers. The real city's cable-car image is a registered mark of its transit agency, so the car must not look like a copy, and LAYOUT's cream-and-maroon livery moves away from it (§11).
- **Downtown:** no pyramid, no tall rounded obelisk with a lit crown, no recognisable tower.
- **The mast** is square, not three-legged with cross-arms.
- **The lookout** is plain and glazed, not a fluted column with an arcaded top.
- **The Rotunda** is generic Doric: no Corinthian order, no colonnade wings, no sculpture.
- **The campanile** is a generic Italianate tower.
- **The fort and the island** are generic, unnamed historic types. Real places and historic monuments are fine to evoke.
- **The Victorians** are generic Italianate, Stick and Queen Anne types in our own 12 colourways and in no real row's order.
- **Hydrangea Bends** is a generic switchback garden street.
- **Cars:** stand-ins with no makes, badges or plates.

---

## 11. Changes to LAYOUT, and asks of the lead

### 11.1 Proposed changes to LAYOUT (explicit)

None of these moves a road, gate, ring, ramp or crowd.

| # | Change | Why |
|---|---|---|
| 1 | Tower legs lean **2.0°**, not 1.2° (centres ±17 at the deck, ±13.58 at the top) | The leg tops sit under the cables at ±13.5, so the cables land on the saddles. At 1.2° they would miss by 1.5 m. |
| 2 | Deck edge **±13.9 m**, not ±15 (walkways 8.6–13.9, railing at 13.9, truss and hanger plane ±13.5) | At ±15 the deck would hit the legs, whose inner faces are at 14.5. |
| 3 | The **anchorages are gates the road passes through**: 40 × 30 m, 14 m (11 m front step), opening ±12.6 × 7.0 m. They are `arch` FixedProps. | The road is 1.5 m above the ground at the north anchorage, so it can't pass over a 14 m housing. |
| 4 | Panel struts at **27, 48, 67 and 84 m** (portal crown at 22) | Diminishing panels: the tower reads taller. |
| 5 | **128 hangers** at 15 m symmetric centres, in the `bay-cut` batch, not an InstancedMesh | The same look, with 1 + 1 fewer draws. |
| 6 | The bridge's lamp zone becomes `{ from: 882, to: 1872, spacing: 45 }` (was 857 / 1,897 / 50); posts at ±13.2 | The posts stand at hanger midpoints and clear of the hangers. Check the road shader's pool phase (the pools must fall at from + 45k). |
| 7 | **Painted Row's facade line at z −93.7** (bays, porches and cornices end at −92.4), 18.3 m deep; the turret on the east corner, bulging east | At −92.4 every bay and porch stood up to 1.3 m inside the corridor + 4 m (12.35). |
| 8 | The **viewpoint terrace 2 m north**, centred z −1,959 | It spans 13–25 m from the centreline; the corridor + 4 m is 12.6. |
| 9 | The **canal bridge's frame posts at ±11.8 m** | The arch rule needs ≥ 11.25 m. |
| 10 | The Rotunda's dome reaches **38 m above its ground** (top y 51) | That is LAYOUT's figure; the first prototype stopped at 29.6 m. |
| 11 | The **lot fill** replaces the `rowhouse` and `block` scenery kinds inside the grid box. The `city` biome's mix becomes cypress street trees 0.7 and scrub 0.3. Downtown's `block` kind gives way to §5.10. | Rows face their streets and step with the slope. The `pick`-yaw request (LAYOUT 5) is then no longer needed for houses. |
| 12 | **Fort Hill Steps:** a 40 m `city` strip each side from s 2,650, or the rows start at 2,820 | Rows on woods' land would collide with trees. With the strip: 36 lots; without it: 17. |
| 13 | New places: **five finger piers** (x 420–900); the canal bridge's frame; Painted Row's turret | The waterfront's rhythm, and the row's end. |
| 14 | **The tram's livery: cream and bottle green** `#2f5d46` (was cream and maroon) | IP, §10. |
| 15 | **Downtown: 39 towers**, not "about 30" | 4 sites per block reads as a cluster, not a scatter. |
| 16 | The **rails go in `bay-solid`** (no strip draw) | One fewer draw. |
| 17 | **Confirm the lookout's site:** (650, −330), ground 70.5 (LAYOUT's table), or (700, −330), ground 58.9 (`sites.ts`) | They disagree; this file uses the table. |

### 11.2 Asks of the lead

| # | Ask | Fallback |
|---|---|---|
| A | **One shared city material** (New York's §2.1): atlas cells, tint and flood channel, emissive classes with blink phase, `uLights`, `uWet`, and wire widening for the cut variant | Each city patches its own copy. |
| B | **A batched-landmarks helper:** `BatchedMesh` containers with geometry LODs, per-instance LOD updates every 0.25 s, reserved slots for streamed geometry, and the district-merge fallback when `WEBGL_multi_draw` is missing. The same as Amazon's ask 2. | Per-sector merged meshes (§2.3): about 9 draws. |
| C | **Idle-slice building after the first frame** (a 4 ms budget per frame) for procedural geometry and atlas canvases | Build everything at load: about 0.5 s more. |
| D | The **`slip-bascule` and `canal-bascule` dress hooks** with LAYOUT request 3. The art is §5.11–5.12. | Without the ramp kind, the Leap's dress is the canal bridge's (lowered leaves). |
| E | LAYOUT request 6 (road tint) for Hydrangea Bends | Plain asphalt; the beds carry the look. |
| F | LAYOUT request 9 (calm water) for the marina boats | Boats bob in the bay's chop. |
| G | LAYOUT request 13 (the bridge has no name) | A manual check. |

---

## 12. Files and re-running

All of these are in `docs/cities/baycity/lm/`. They read LAYOUT's `scripts/` (read-only), and `node_modules` links to the game's.

| File | What it is |
|---|---|
| `geo.ts` | Primitive helpers (box, taper, beam, plate with holes, arcs, lathe, tube, sweep, hip roof) and the `Kit` (parts by material, triangle counts, dumps for the painter) |
| `tracks.ts` | Both routes built with LAYOUT's pipeline (`TrackKnobs.on`), and the bridge's deck profile from Fogline's samples |
| `bridge.ts` | §3 |
| `houses.ts` | §4.1–4.2 |
| `city.ts` | §4.3–4.4: `lots()`, `fortHillRows()`, `routeMargin()`, `glideGap()` |
| `landmarks.ts` | §5 |
| `world.ts` | Terrain, water, roads and a fog-deck stand-in, for previews |
| `count_city.ts` | Writes `out/city_cost.txt` (§4.5) |
| `probe2.ts` / `probe3.ts` / `probe6.ts` / `probe13.ts` | The bridge's, a house's, every landmark's and Painted Row's triangle counts |
| `probe4.ts` / `probe11.ts` | Lot counts; Fort Hill's rows |
| `probe8.ts` | The clearances in §9 |
| `run_bridge.ts`, `run_city.ts`, `run_lm.ts`, `run_houses.ts` | Dump the scenes and write the render jobs |
| `render.py` | The painter, for previews |

**Re-run** (from `lm/`):

```bash
npx --prefix /home/user/driftwing-gp tsx probe2.ts      # bridge triangles and cable heights
npx --prefix /home/user/driftwing-gp tsx count_city.ts  # the fabric's cost per preset
npx --prefix /home/user/driftwing-gp tsx probe8.ts      # clearances
npx --prefix /home/user/driftwing-gp tsx run_bridge.ts && python3 render.py out/jobs_bridge.json
npx --prefix /home/user/driftwing-gp tsx run_city.ts && python3 render.py out/jobs_city.json
npx --prefix /home/user/driftwing-gp tsx run_lm.ts && python3 render.py out/jobs_lm.json
npx --prefix /home/user/driftwing-gp tsx run_houses.ts && python3 render.py out/jobs_houses.json
```

The previews have no textures, so windows show as dark patches, and they use painter's sorting, so a few small faces sort wrongly. They show silhouette, proportion and placement, which is what they are for.
