# Amazon: Sumaúma Falls (landmarks and architecture)

7 December 2026. This is a design only: nothing in the repository changed. It follows `LAYOUT.md` in this folder (its names, coordinates and section numbers) and the city framework in `docs/cities/FRAMEWORK.md` (rules 1.9, landmark format 2.8, budget 2.11, originality 2.12). Every number marked *measured* comes from the prototype in `lm/` (section 23): the builders were run in Node with three r187 and their triangles counted. Everything else is a recipe to build.

Coordinates are (x, y, z): x east, z south, y up, water at y 0. "Yaw" is three.js `rotation.y` in radians; a mesh's local +z turns to the bearing `90° − yaw` measured from +x toward +z. "Clear" means distance beyond the corridor (road plus the 2.6 m shoulder: 8.85 m from the centre line on a 12.5 m road; the wall line is at 9.25 m).

---

## 0. On one page

**What makes it read as the Amazon in one glance.** These are the eight images every landmark below serves:
1. A 100 m emergent kapok, the **Mother Tree**, holding an umbrella crown over a 47 m **waterfall** that drops off a sandstone plateau.
2. **Plank buttress roots** taller than the car, in pale grey bark.
3. **Rope-and-plank bridges and log trestles** with nothing above the deck, so the drop is the danger.
4. A **wide brown river** with a white two-deck riverboat, hammocks slung across its decks, stilt houses and dugout canoes.
5. **Caimans** basking open-mouthed on sandbars below the bridges.
6. An **overgrown stone causeway** with fire bowls and two seated jaguar guardians.
7. **Giant lily pads** with upturned rims, and **liana curtains** across the road.
8. **Tabletop mountains** (tepuis) on the horizon.

**Containers.** Everything in this document goes into three draws on Medium, one per material: solid, leaf and glow. Solid and leaf each have a shadow draw too, so that is 5 draws. They are three `BatchedMesh`es with per-object culling and level of detail (LOD). This matches the 5 that LAYOUT 4.5 gives landmarks, dressed spans and glows. The caimans, lilies and macaws keep their own instanced draws, as LAYOUT already budgets (4 draws); their models are in sections 14 and 15. A district-merge fallback for browsers without `WEBGL_multi_draw` is in 3.1.

**Triangles.**

| | Total, every LOD-0 model in the city | Worst single view on Medium | Typical view on Medium |
|---|---|---|---|
| Landmark triangles | about 80 k | about 19 k (the Canopy Stair climb and the Leap) | 8–12 k |
| Share of the 300–500 k in view | | 4–6 % | |

The scenery's own trees remain the city's triangle risk, not these models (LAYOUT 4.5).

**Measured LOD counts** (triangles at LOD 0 / 1 / 2):

| Hero | LOD 0 / 1 / 2 |
|---|---|
| Mother Tree | 7,671 / 1,775 / 312 |
| Turnstile Tree | 3,964 / 896 / 180 |
| Sun Terrace | 1,676 / 628 / 140, plus its fig 2,096 / 564 / 80 |
| The Hollow | 1,556 / 256 / 160 |
| A jaguar | 596 / 262 / 104 |
| The falls' water strips | 1,008 / 276 |
| A riverboat | 924 / 336 / 60 |

**Asks of the lead.** There are five, in section 22.2. The one that matters most: the **deck skin**, so that plank and stone spans don't show asphalt, white lines and curbs.

**Changes to LAYOUT.** There are nine, in section 22.1. None of them moves a road, a gate, a ring or a crowd. They set the Mother Tree's yaw and glade, change the jaguars' pose to seated (so they fit r 2.5), set the Sun Terrace's yaw, move the Canopy Stair's platform trunks to 16 m off the centre line, and add two riverboats and an optional riverside landing.

---

## 1. Framework fit

Every model is built from three primitives plus extrusions (`box`, `cylinder`, `lathe`) and a few helpers ported from `lm/geo.ts`:
- `tube`: a parallel-transport tube along a path;
- `blob`: a lumpy icosphere with a flattened underside;
- `fin`: a plank buttress with a 5-vertex cross-section;
- `cards`: crossed leaf cards;
- `sag`: a catenary-like curve;
- `prism`: an extruded polygon with batter.

Colours come from vertex colours times canvas-drawn atlas cells. Nothing is downloaded.

| Item | Framework hook | Data (kit.ts) | Geometry (art.ts and its helpers) |
|---|---|---|---|
| Mother Tree, Turnstile Tree, Sun Terrace and its fig, jaguars, falls frame, riverboats, palafitas, stands, petroglyph rocks | `props.fixed`: each has a footprint radius, so check-world sees it | position, yaw, radius, `ground`, `underGlide` | `trees.ts`, `ruins.ts`, `river.ts`, `stands.ts` |
| The Hollow (674–710), the Lianas (3,120–3,440) | `arches` styles `hollow` and `liana` | as LAYOUT 2.1 | `arches` builders |
| Bridges and trestles | `dressedSpans`: `rope-plank`, `trestle`, `tree-platforms`, `rope-span`, `stone-viaduct` (and `stilts` for the boardwalk) | as LAYOUT 2.1 | `spans.ts`: modules placed per road sample from the Track |
| Fire bowls, beach torches, boardwalk lanterns | the lamp model of each `lampZones` entry | as LAYOUT | `ruins.ts` and `river.ts` |
| Ramps' dress (Temple Steps, Beach Launch, Root Hop) | ramp dress by kind and size | `RampSite` `len`, `h`, `w` (LAYOUT ask 6) | `spans.ts` |
| Gates, gantry, closure, barriers, rings | `gate.dress`, `gantry.colours`, `roadEnd` (`closure.style 'timber'`), `barriers`, ring skin | section 17 | section 17 |
| Tepuis | `BackdropDef` `kind: 'mesa'` (LAYOUT ask 5) | LAYOUT 4.1 | section 18 |
| Caimans, lilies, macaws | their own InstancedMeshes (LAYOUT 4.5) | sandbars, lagoon, flocks | sections 14 and 15 |
| Small props (driftwood, canoes, net racks, ruin blocks, stelae, surface roots, boat lanterns) | `props.wants` (generated) and `props.sizes` | section 19 | section 19 |

**The batched geometry's attributes.** Every geometry carries the same attributes:
- `position` and `normal`;
- `color` (RGB, with the moss tint baked in);
- `uv` in metres;
- `aCell`: an atlas cell index;
- `aSway`: 0 for rigid parts, 0–1 for leaves, lianas and ropes;
- `aGlow`: 0 or the index of an emissive cell.

Per-instance tint uses `BatchedMesh.setColorAt`: hammock colours, painted boards, and ±8 % bark variation.

---

## 2. Palette, materials and atlases

### 2.1 Palette

| Name | Hex | Used for |
|---|---|---|
| kapok bark | `#bdb7a8` (dark `#8e897b`, lichen `#a9b08f`) | Mother Tree, buttress roots, platform trunks |
| fig bark | `#8c826c` (foot `#6a5f4a`) | Turnstile Tree, terrace fig, Liana posts `#6a5f4a` |
| log | `#5e4a36` (end grain `#b89468`) | trestles, stringers, stilts |
| plank | `#8a6a48` (old `#6e5a44`) | decks, stands, jetty |
| rope | `#b9a57a` (shadowed `#8d7a55`) | rope spans, hangers, net lines |
| thatch | `#a88a52` | stands, palafitas |
| laterite | `#9a5a3a` | Sun Terrace tiers 1 and 3, plinths |
| sandstone | `#a8906c` | Sun Terrace tiers 2 and 4, viaduct, stair |
| statue stone | `#8f8577` | jaguars, standing stones `#8d8676`, disc `#9b9282` |
| dark rock | `#6f6558` (gorge `#2e2b28`) | rubble footing, falls lip boulders |
| moss | `#55703a` (dark `#3f5a2a`) | every up-facing stone and bark face |
| crown | top `#6c9a3a`, mid `#4c7a2c`, under `#2e4a22` | kapok crowns |
| fig crown | `#2f5a26` (top `#4a7a30`, under `#1f3818`) | strangler figs: darker and glossier than kapok |
| hull white | `#e8e4da` with a stripe of `#2f6fb0`, waterline `#3a3a36` | riverboat |
| hammocks | `#d8402e`, `#e8b72e`, `#2e9a6a`, `#3a6ad0`, `#c84a9a` | riverboat, palafita verandas |
| caiman | back `#2f3326`, belly `#9a8f62`, eyeshine `#e05a20` | caimans |
| lily | top `#4f7a2a`, rim `#7a2a2a`; flower `#f4efe6` → `#e89ab0` | Lily Lagoon |
| driftwood | `#c8bba4` | the beach, the Beach Launch |
| ember | `#ff9a3a` (lantern glass `#ffcf7a`) | fire bowls, torches, lanterns |
| macaw | scarlet `#d8302a` / `#f2c230` / `#2a5ad0`; blue-and-yellow `#2a6ad8` / `#f0c030` | macaws, gate streamers (pattern only) |

### 2.2 Materials

| Material | Shader | Textures | Holds |
|---|---|---|---|
| `amz-solid` | `MeshStandardMaterial` (roughness 0.9, metalness 0) with vertex colours, an atlas cell lookup and night glow added in `onBeforeCompile` (the `roadEnd.ts` way: `uLights`, `uTime`, flicker by cell) | `amz-atlas`, 1024² RGBA, 8 × 8 cells of 128 px; `amz-emit`, 512², the same grid at half size | all stone, bark, logs, planks, rope, boats, stands, statues |
| `amz-leaf` | the scenery material (`createSceneryMaterial`: `aSway`, light through the leaves), with `alphaTest` 0.5 and `side: DoubleSide` | `amz-leafs`, 512², 4 × 4 cells of 128 px | crown pads, leaf cards, lianas, moss drapes, bromeliads, streamers |
| `amz-glow` | additive, depth-test on and depth-write off, camera-facing quads scaled by `uNight` | a 64² radial gradient | flame and lantern halos, glowing fungi, jaguar eye stones, palafita windows |

**Sharing:**
- The falls' water strips use the water/FX specialist's falls material (LAYOUT 3.2), not these.
- The tepuis use the backdrop's material.

**Two shader details for the batch:**
- If the scenery shader reads `instanceMatrix` for its sway phase, add the `USE_BATCHING` path (`batchingMatrix`).
- Enable layer 7 on the batched meshes if the shadow pass renders only the shadow layer, as `scenery.ts` does for its shadow copies.

### 2.3 `amz-atlas` cells (8 × 8, 128 px, drawn once on a canvas at load)

**UVs and wrapping:**
- UVs are in metres. The fragment shader wraps them inside the cell: `cellUV = cellOrigin + fract(uvM / tile) * cellSize`.
- Cells have 4 px gutters.
- Mipmaps are limited to level 4, so cells don't bleed.
- Tile size is 2 m unless stated.

| Row | c0 | c1 | c2 | c3 | c4 | c5 | c6 | c7 |
|---|---|---|---|---|---|---|---|---|
| 0 | kapok bark: vertical fissures, lichen dots (tile 3 m) | fig bark: braided ridges | log bark with knots and one lashing band | end grain rings | planks: 3 boards, 1 cm gaps, nail pairs | old planks, grey, split ends | rope twist | thatch fronds |
| 1 | laterite blocks: 0.6 m courses, dark joints | sandstone blocks | rubble | moss noise | sun frieze: an original band of circles and zig-zags | carved disc: 3 rings, 12 rays | statue stone, smooth with lichen | causeway pavers: irregular flags, moss in the joints |
| 2 | hull white, rust streaks | blue stripe band | hammock stripes (tinted per instance) | painted boards: faded teal, ochre and pink by tint | dark window and doorway | corrugated tin with rust | canvas awning | bleached driftwood |
| 3 | caiman scutes | caiman belly | lily veins (radial) | lily rim with spines | wet cliff rock, horizontal bedding | dark wet rock with sheen streaks | mud bank | bracket fungus |
| 4 | flame | lantern glass | eyeshine | glow fungus | window glow | jaguar eye stone | net floats (orange and white) | corner board: a white chevron on dark wood |
| 5 | petroglyph spiral | petroglyph concentric rings | streamer chevrons (red, yellow, blue) | streamer chevrons (blue, yellow, green) | stilt-post waterline (dark band, algae) | (spare) | (spare) | (spare) |

Rows 6–7 are spare.

**The emissive atlas (`amz-emit`)** is black except row 4. Night glow = emissive × `uNight` × flicker. The flame and lantern cells flicker with `sin(uTime·(7 + 3·hash(cell)))`, like the lamp cells in `roadEnd.ts`.

### 2.4 `amz-leafs` cells (4 × 4, 128 px, alpha cut-outs)

| Row | c0 | c1 | c2 | c3 |
|---|---|---|---|---|
| 0 | kapok leaf clump (palmate leaflets) | fig leaves (glossy ovals) | heart-leaf liana | fern frond |
| 1 | bromeliad rosette | moss drape (hanging strands) | crown fill (opaque clumped-leaf noise, for blob surfaces) | palm-frond fringe (for thatch eaves) |
| 2 | heliconia | lily flower | macaw-colour streamer strip | kapok floss tuft (for the Ultra FX) |
| 3 | (spare) | | | |

### 2.5 Moss, wet and wear (baked into vertex colours at build)

- **Up-facing faces** (normal y over 0.55; over 0.7 for statues) take moss. A 2-colour hash gives `#55703a` and `#3f5a2a`.
- **Bark below 3 m** goes dark. The trunk's foot alternates `#6d6a5e` and moss.
- **Stone:**
  - 15 % of faces take the darker rubble tone, at random by position;
  - faces within 1.2 m of the ground darken 20 % (splash line);
  - anything within 0.6 m of water gets the waterline cell's algae band.
- **Wood** near water (stilts, piles) gets the same waterline band.

### 2.6 Night

Everything that glows is listed here, so nothing else needs lights:

| Source | Count | How it glows | Also |
|---|---|---|---|
| Causeway fire bowls | 32 | the flame cell | a halo |
| Beach torches | 10 | the flame cell | a halo |
| Boardwalk lanterns | 40 | the lantern cell | a halo |
| Boat lanterns (closure, jetty, stands) | about 14 | the lantern cell | a halo |
| Riverboat | 1 | 6 deck lights | |
| Palafita windows | 8 | the window cell | |
| Hollow fungi | 12 | the glow-fungus cell | 6 halo clusters |
| Jaguar eye stones | 4 | the eye-stone cell | |
| Caiman eyeshine | | its own material (section 15) | |

The glow draw has about 120 halo quads (240 triangles).

The road's lamp pools on the causeway and the beach come from `lampZones`, through the road shader's `uLampSpacing`, so the stone deck carries pools of firelight at no extra draw.

---

## 3. LOD, batching and budget

### 3.1 Containers

**Primary: three `BatchedMesh`es**, one per material (three r187, checked in `node_modules/three/src/objects/BatchedMesh.js`):
- `perObjectFrustumCulled` and `sortObjects` are on by default.
- `onBeforeShadow` culls per object for the shadow pass.
- LOD swaps with `setGeometryIdAt(instance, lodGeometry)`.
- With `WEBGL_multi_draw` the renderer issues one `multiDrawArrays`/`Elements` per batch, which `renderer.info` counts as 1 call.

**Sizing:** about 70 unique geometries (every LOD of every model), about 900 instances, about 260 k vertices across all LODs. That is about 9 MB on the GPU with position, normal, colour, uv, `aCell`, `aSway` and `aGlow`.

**LOD update:** every 0.25 s, not every frame. Each instance's distance is compared with its class's thresholds (3.2), with 8 m of hysteresis as in `scenery.ts`.

**Fallback, when `renderer.extensions.has('WEBGL_multi_draw')` is false.** Without the extension, three's batch loops one draw per visible object, which would cost hundreds of calls. Build **district merges** instead:
- each district gets one merged mesh per material in each of two bands: near (LOD 0 for heroes and spans, LOD 1 for small props) and far (LOD 1 or 2);
- the near band shows within the district's radius plus 150 m.

The districts:

| District | Contents | Bounds (x, z) |
|---|---|---|
| River | start, finish, beach, riverboats, landing, stands, Beach Launch, torches | x 0…1,800, z 300…700 |
| Creek | Buttress Alley roots, the Hollow, Caiman Crossing, Turnstile Tree, Root Hop | x −650…0, z −150…450 |
| Stair | Canopy Stair spans, platform trunks, Caiman Steps rocks | x −480…−250, z −350…−50 |
| Plateau | Leap dress, Mother Tree, falls frame, Brink Bridge, east-rim stand, Sun Terrace, jaguars | x −20…560, z −620…−150 |
| Causeway | viaduct, embankment dress, fire bowls, the Lianas | x 450…1,300, z −250…360 |
| Lagoon (circuit) | boardwalk, lagoon platform, jetty gate dress | x −460…0, z 450…650 |

Two or three districts are in view, so the fallback costs about 9 draws (6 main, 2 shadow for the car's district, 1 glow) against 5. That is still inside LAYOUT 4.5's margin.

### 3.2 LOD distances per quality

Distances scale with each quality's scenery distance D: Low 380, Medium 650, High 850 and Ultra 1,100 m.

| Class | Members | LOD 0 within | LOD 1 within | Beyond | Medium in metres |
|---|---|---|---|---|---|
| Hero | Mother Tree, Turnstile, Sun Terrace and fig, falls frame, Hollow, viaduct | 0.45 D | 1.5 D | LOD 2 to the far plane | 293 / 975 |
| Large | span modules, stands, riverboats, jaguars, liana arches, platform trunks, Brink anchor trees, gate dress | 0.30 D | 1.0 D | LOD 1 kept (spans, riverboats, jaguars) or LOD 2 | 195 / 650 |
| Small | fire bowls, lanterns, torches, canoes, palafitas, driftwood, ruin blocks, net racks | 0.15 D | 0.6 D | culled (glow halos persist to 1.0 D at night) | 98 / 390 |

**Per-quality extras:**
- **Low:**
  - leaf fringe cards, bromeliads, moss cards, liana leaf cards, hammocks, surface roots and fungi are dropped;
  - the Mother Tree's near model is its LOD 0 trunk and fins with the LOD 1 crown;
  - caimans are static (no jaw or tail motion);
  - the boardwalk uses LOD 1 everywhere;
  - landmark shadows only within the 45 m shadow extent.
- **Medium:** everything above.
- **High:** lilies at LOD 0 to 0.3 D; 10 lily flowers open at dusk.
- **Ultra:** kapok floss drifting in sunbeams under the Mother Tree (300 points, an FX hook), and 4 extra hanging lianas per liana arch.

### 3.3 Budget

**Measured triangles** per model: `lm/out/report.txt`, from `run_world.ts`.

| Model | Count | LOD 0 | LOD 1 | LOD 2 | Material split at LOD 0 |
|---|---|---|---|---|---|
| Mother Tree | 1 | 7,671 | 1,775 | 312 | solid 2,751 / leaf 4,920 |
| Turnstile Tree | 1 | 3,964 | 896 | 180 | solid 2,764 / leaf 1,200 |
| Terrace fig | 1 | 2,096 | 564 | 80 | solid 1,296 / leaf 800 |
| Sun Terrace | 1 | 1,676 | 628 | 140 | solid 1,484 / leaf 192 |
| Jaguar | 2 | 596 | 262 | 104 | solid 572 / glow 24 |
| The Hollow | 1 | 1,556 | 256 | 160 | solid 1,124 / leaf 360 / glow 72 |
| Riverboat | 2 | 924 | 336 | 60 | solid |
| Falls water strips (water material) | 1 | 1,008 | 276 | – | 528 water / 480 lip boulders |
| Fire bowl | 32 | 160 | 96 | culled | solid 120 / glow 40 |
| Liana arch | 9 | 464 | 136 | 136 | solid 320 / leaf 144 |
| Stilt stand (30 m) | 1 | 320 | 152 | 152 | solid |
| Palafita | 4–6 | 122 | 104 | culled | solid |
| Canoe | about 12 | 60 | 60 | culled | solid |
| Tepui (96 / 48 segments) | 2 | 960 | 480 (Low) | | backdrop |
| Caiman | about 30 | 192 | 92 | culled | own InstancedMesh |
| Lily pad (recipe: 24 / 8; prototype 72 / 48) | about 300 | 24 | 8 | culled | own InstancedMesh |

**Spans** (measured):

| Span | Modules | LOD 0 | LOD 1 |
|---|---|---|---|
| Caiman Crossing, 780–822 m | 3 | 1,110 | 282 |
| Trestle, 1,178–1,290 m | 14 bents, up to 13.6 m | 3,836 | 1,220 |
| Tree platforms, 1,290–1,385 m | 12 bents up to 23.7 m, plus 3 trunks | 4,152 | 1,416 |
| Rope span, 1,385–1,450 m | 1 | 2,560 | 728 |
| Trestle, 1,450–1,560 m | 14 bents, up to 30.4 m | 5,480 | 1,936 |
| Brink Bridge, 2,076–2,112 m | 3 | 1,002 | 270 |
| Viaduct, 2,732–2,944 m | 13 modules up to 9.5 m | 1,020 | 708 |
| Boardwalk (recipe in 10.5; the prototype's 6-sided posts measured 7,812 / 3,348) | | about 3.7 k | about 0.9 k |
| **All spans (prototype)** | | **26,972** | **9,908** |

Most of the prototype's plank-row triangles (21 per 2 m) drop out once the deck skin is the road surface (ask 22.2-1).

**Worst views on Medium**, with LOD by distance:

| View | What's in it | Landmark triangles |
|---|---|---|
| Canopy Stair from 1,300 m, looking up | 26 bents at LOD 0, the rope span, 6 bents of the face trestle, 3 platform trunks, the Turnstile at LOD 0 (200 m) | about 19 k |
| The Leap, mid-glide | Mother Tree LOD 0, falls frame, Brink Bridge and its 2 anchor trees, the Sun Terrace and fig at LOD 0 (164 m), the rim stand, the gate dress, 4 caimans, the jaguars at LOD 1, the tepuis | about 18.5 k |
| Lily Lagoon (circuit) | boardwalk, 300 lilies, 40 lanterns, the lagoon platform, the jetty dress | about 10 k |
| Jaguar Causeway at night | viaduct, 32 bowls, jaguars, the Lianas at LOD 1, the Sun Terrace at LOD 1 | about 8.5 k |

**Draws** (Medium; main + shadow):

| | This design | LAYOUT 4.5 |
|---|---|---|
| Landmarks and dressed spans | solid 1 + 1, leaf 1 + 1 | landmarks 2 + dressed spans 2 |
| Fire bowls and lantern glows | glow 1 | 1 |
| Caimans, lilies, macaws | 2 + 1 + 1 (models here) | the same |
| Falls (curtains, spray, rainbow) | water/FX specialist | 3 |
| Backdrop | tepuis in the backdrop draw | 1 |
| Stands | in the solid batch (the crowd people stay the crowd system's 2) | crowds 2 |

The fallback is +4 (3.1).

### 3.4 Build time and memory

- **Atlases:** about 6 MB of GPU memory and about 60 ms of canvas drawing:
  - `amz-atlas` 1024² (4 MB);
  - `amz-emit` 512² (1 MB);
  - `amz-leafs` 512² (1 MB).
- **Geometry:** builds in about 150–250 ms on a laptop CPU. The prototype builds all three heroes at three LODs in under 1 s in Node with tubes and blobs. Build it while the loading screen shows, or per district on first approach.
- **Download size:** none. It is code only, about 40–60 kB of TypeScript, so the 40 MB first-frame and 150 MB build caps are untouched.

---

## 4. Sumaúma Falls' frame (hero)

LAYOUT: x 130–170, z −472, from y 47.5 to 0. The curtain is 40 × 47.5 m, with spray to about 25 m. The water specialist owns the curtains, spray, rainbow and pool water (3 draws, LAYOUT 3.2). This section gives **the shape of the water and the rock that frames it**. Shape is what makes a waterfall read; texture alone doesn't.

**Why it reads.** A plateau plunge breaks into a few chutes split by lip boulders. Its white strips bow out from the face and widen as they fall, against dark wet rock with horizontal bedding. The pool boils white at the foot. One clean shape at 1 km from the grid, then detail as you glide past at 47–50 m.

**The water strips** (`fallsCurtain`, measured 1,008 / 276 triangles):

| Strip | Centre x (local) | Width at lip | Rows × columns at LOD 0 |
|---|---|---|---|
| Chute A | −12 | 11 m | 12 × 6 |
| Chute B | +1 | 8.5 m | 12 × 6 |
| Chute C | +12 | 6.5 m | 12 × 6 |
| Threads | −19, −4.5, +6.5, +18 | 1.6, 1.2, 2.2, 1.4 m | 12 × 1 |

- **How each strip falls:** from y 47.5 to 0 it bows out `3.2·√t − 0.5·t` m and widens 15 %, where t runs from 0 at the lip to 1 at the pool.
- **The back curtain** is the same strips, 0.6 m behind, 10 % wider and darker. The water material scrolls v at about 6 m/s, faster near the foot.
- **Local frame:** the lip at y 47.5 is the local x axis; +z faces the gorge (south). Place it at (150, 0, −472), yaw 0.

**Rock frame** (solid batch):

| Part | Build | Size | Cell | Triangles |
|---|---|---|---|---|
| Lip boulders ×6 | `blob` detail 1, flat underside | r 1.5–2.6 m at x −17, −6.5, 4.8, 9.5, 15, 21; y 47.2 | dark wet rock `#2e2b28` | 480 (*measured*) |
| A drift log jammed on the lip | `tube`, 7 sides | 14 m long, r 0.7, from x −8 (on the lip) to x +4 (hanging 2 m over the edge), bleached | driftwood | 60 |
| Bedding ledges ×5 | thin `prism` strips, battered 0.8 | 60 m wide, 0.6 m deep, every 8–10 m down the face behind the water, slightly undulating | wet cliff rock | 5 × 40 |
| Ferns and moss on the ledges | leaf `cards` in the fern and moss-drape cells | 2 m cards, 12 per ledge, kept 4 m clear of the chutes | leaf atlas | 240 |
| Pool boulders ×8 | `blob` detail 1 | r 1.2–3.0 m round the pool's rim, 3 of them half-sunk in the foam | wet rock | 640 |

The ledges are the cheapest scale cue in the city: they show the plunge is 47 m, not 15.

**Detail per quality:**
- Low: the strips at LOD 1, ledges without ferns.
- Medium: everything.
- High and Ultra: add 2 more threads (x −8 and +15).

**Placement.**
- The lip boulders sit on the plateau river's bed at the lip, outside Brink Bridge's corridor: the bridge is 18 m upstream, and its corridor edge is 5.5 m from the curtain (LAYOUT 4.1).
- The pool boulders are `underGlide` (more than 40 m below the glide line, rule 1.9 b).
- Nothing is over 10 m tall within 20 m of the glide line (rule 1.9 e).

**IP.** A generic plateau waterfall. It isn't modelled on any named fall: Angel Falls' single ribbon and Iguaçu's horseshoe are both avoided.

---

## 5. The Mother Tree (hero)

LAYOUT: (78, 51.7, −508). Trunk r 6, buttresses to r 18, top at y 146–152, umbrella crown r 38 from y 108 to 152. It is a sumaúma (kapok, *Ceiba pentandra*), exaggerated to 100 m for spectacle. Real ones top out near 60–70 m.

**Why it reads**, as a botanist would draw it:
1. a **straight, pale, branchless column** for the first 55 m;
2. **thin sinuous plank buttresses** flaring at the foot;
3. **near-horizontal limbs** in two tiers, forming an **umbrella crown far wider than it is tall**, with daylight under it;
4. lianas falling from the limbs, and epiphytes riding them.

The prototype's renders (`lm/out/mother-elev*.png`, `mother-foot.png`) show this silhouette at every LOD.

**Recipe** (`lm/trees.ts` `motherTree`; local origin at the ground, y up; measured 7,671 / 1,775 / 312):

| Part | Build | Size and proportion | Cell / colour | LOD |
|---|---|---|---|---|
| Bole | `lathe`, 12 rings; 18 / 10 / 6 sides; fluted below 20 m (radius × (1 + 0.06·sin 7θ)) | radius by height: 7.4 at the ground, 6.6 at 3 m, 6.1 at 9, 5.7 at 16, 5.15 at 26, 4.6 at 36, 4.15 at 46, 3.85 at 54, 3.6 at the fork (y 60), 3.0 at 66, 2.4 at 74, 1.7 at the leader's top (82) | kapok bark; dark at the foot; moss on the windward side up to 9 m | 0, 1, 2 |
| Buttress fins ×7 | `fin`: a 5-vertex plank cross-section 0.5–0.9 m thick, sinuous in plan, the top edge falling concave from h at the trunk to 0 at the reach | `[azimuth rad, reach m, height m, meander m]`: `[0.2,18,16,2.2]`, `[1.05,14,12,−1.8]`, `[1.9,16.5,14,2.6]`, `[2.75,12.5,10,−1.5]`, `[3.6,17,15,1.9]`, `[4.45,13,11,−2.4]`, `[5.35,15,13,1.4]` | kapok bark; moss along the top edges | 0, 1 (fewer rings); 2: none |
| Surface roots ×7 | `tube`, 5 sides | continue each fin 6–10 m along the ground, r 0.6 → 0.2, half buried | kapok bark | 0 |
| Limbs ×6 in 2 tiers | `limbPath`: rises at 0.62 rad (36°) then levels to 0.04 rad, droop 0.04; 7 / 3 path steps; radius 2.2 → 0.5 | `[height of start m, azimuth rad, length m]`: tier 1 `[54,0.3,38]`, `[55,2.4,36]`, `[57,4.4,39]`; tier 2 `[62,1.35,33]`, `[63,3.45,35]`, `[65,5.5,32]` | kapok bark; moss on the top faces | 0, 1 (3 path steps) |
| Secondary limbs | 2 per limb, from 55 % of its length, ±0.5 rad, 40 % of its length | | | 0 |
| Leader | `tube` to y 82, with 3 short top branches | | | 0, 1 |
| Crown pads | `blob` detail 2 (1 at LOD 1), lumped 0.34, underside flattened to 0.4 | one per limb tip and secondary tip: rx 10.5–13.5 (14 at LOD 1, half as many pads), ry 3.6–5; plus fill pads r 26 × 7 at y 82 and r 15 × 6 at y 92 | crown-fill cell; tinted top / mid / under by facing | 0, 1 |
| Fringe cards | `cards`, 7 per pad | 7.5 m crossed cards round each pad; the crown's radius is 38 m to the pads and 44 m at most to the fringe | kapok leaf clump cell | 0 |
| LOD 2 crown | one `blob` | 38 × 13 × 37 m at y 84 | crown-fill | 2 |
| Lianas ×6 | `tube`, 3 sides | from the limb elbows to the ground, r 0.18 → 0.1, slightly sinuous | `#4a3f2c` low, `#3f4f2a` high | 0 |
| Liana loops ×6 | `sag` between neighbouring limbs | dip 6–9 m | | 0 |
| Bromeliads ×16 | `cards`, 3 per rosette | 1.8 m rosettes on the limbs' tops | `#b23a2a` (2 of 3 `#8a6a2a`) in the bromeliad cell | 0 |
| Nest hole | a dark ellipse in the bark cell | 1.2 × 1.6 m at y 40, facing the road | `#2a221a` | 0, 1 |

**Bounding box at LOD 0** (*measured*): x −46.8…49.4, y −0.8…98.4, z −51.6…45.3. The ±51 m reach includes the hanging lianas. The crown itself stays within r 44.

**Placement.**
- Ground y 51.7, so the top is at about 150.
- **Yaw −2.35** turns the longest limb (local azimuth 4.4 rad, 39 m) toward the falls (bearing 0.46 rad from the trunk). That limb reaches over the lip, 60 m up, and from the grid the tree seems to hold the falls.
- **Clearances:**
  - the buttresses stay 12.6 m beyond the head loop's corridor at 2,048 m (LAYOUT);
  - the crown's nearest edge, fringe included, is at least 37 m from the Leap's glide line (rule 1.9 e asks 20);
  - the crown overhangs the head loop at least 55 m above the road.
- **The glade:** add a clearing of r 34 round (78, −508) to `CLEARINGS`, with understory and rock only (change 22.1-2). Without it, the forest's own crowns (25–35 m) hide the buttresses and the bole from the road. With it, the 16 m fins read at 160 km/h.

**Night.** No lights. The crown's underside catches the gorge's mist glow, and fireflies drift in the glade (FX).

**Ultra.** Kapok floss: white tufts drifting down through sunbeams under the crown. It is the real tree's seed fibre, and it is the city's most beautiful cheap effect (an FX hook, section 19).

**Respect.** Many Amazonian peoples revere the sumaúma ("mother of the forest"). It is shown as a magnificent tree, with no shrine paraphernalia, offerings or invented rituals.

---

## 6. The Turnstile Tree (hero)

LAYOUT: (−565, 5.1, −42), at the r 30 hairpin's centre. Trunk r 7, about 45 m tall, buttresses r 12, 11.6 m clear. It is a giant **strangler fig** (*mata-pau*): a cage of fused roots around a host tree that has rotted away. It deliberately contrasts with the Mother Tree: dark, braided and glossy against pale, smooth and airy.

**Why it reads.**
- You can **see through the trunk**: a lattice of root strands, fused where they cross, round an empty core.
- Splayed **root feet** grip the ground.
- Thin **aerial roots** hang down.
- A **dense, dark, rounded crown** sits on top.

**Recipe** (`turnstileTree`, measured 3,964 / 896 / 180):

| Part | Build | Size | Colour | LOD |
|---|---|---|---|---|
| Root strands ×13 (7 at LOD 1) | `tube`, 5 sides | each starts buried at y −1.6, flares to r 12 at the ground and climbs round r 7, twisting about 0.6 rad over its height, to y 30; r 1.6 at the foot to 0.6 at the top | fig bark; moss on up-faces; foot `#6a5f4a`; 15 % lighter flecks `#7a7a62` | 0, 1 |
| Cross-links ×14 | short `tube`s | fused between neighbouring strands at 6–26 m, r 0.4–0.6 | fig bark | 0 |
| Stems ×5 | `tube` | from y 30, where the strands merge, out to the crown's limbs | fig bark | 0, 1 |
| Aerial roots ×10 | `tube`, 3 sides | from the limbs, 10–24 m long, r 0.12 → 0.08 | `#7a6a52` | 0 |
| Crown | 5 `blob` pads (9 × 6.5 × 9) at the limb tips plus a central dome (11 × 7 × 11) at y 39; 6 fig-leaf cards per pad at LOD 0 | the overall dome is r 20 from y 30 to 45 | fig crown: `#2f5a26`, top `#4a7a30`, under `#1f3818` | 0, 1; LOD 2 is one dome, 20 × 9 at y 37 |

**Placement.**
- Ground y 5.1. Yaw is free; 0.3 puts the widest gap in the lattice toward the hairpin's entry, so sunlight shows through the core.
- The trunk's footprint (r 12 at the feet) keeps its 11.6 m clearance.
- No other tree within 25 m of it. The hairpin's inside is understory only, so the whole tree is seen through the turn.

**Detail per quality.** On Low the near model is LOD 1, at 896 triangles. The lattice with 7 strands still reads as a cage.

**The terrace fig** (`terraceFig`, on the Sun Terrace, measured 2,096 / 564 / 80) is the same species, smaller. Its roots pour 12 m down the four tiers instead of standing free (section 7).

---

## 7. The Sun Terrace and its fig

LAYOUT: centre (290, 50.5, −345), inside the r 80 corner, 40 × 40 × 12 m, four steps, a clearing of r 70, 38.2 m clear. It is seen from the Leap's landing.

**Why it reads.**
- A **low, broad stepped platform** of alternating laterite and sandstone, its corners rounded by age.
- **Roots pouring down its tiers.**
- A **ring of standing stones** on top, around a carved disc.
- A strangler fig crowning it.

It is a ruin the forest is winning. It is not a pyramid: its height is under a third of its width, there's no temple house on top, and its corners are soft.

**Recipe** (`sunTerrace`, measured 1,676 / 628 / 140):

| Part | Build | Size | Cell | LOD |
|---|---|---|---|---|
| Rubble footing | `prism` of a rounded square (corner radius 4) | 43 × 43 m, 1 m deep, half buried | rubble, mossy | all |
| Tiers ×4 | `prism`, rounded squares (corner radius 3), batter 0.3 | 40, 32, 24 and 16 m square, 3 m each (tops at 3, 6, 9 and 12 m) | laterite blocks (tiers 1, 3) and sandstone blocks (tiers 2, 4); moss on every tread | all |
| Stair | 12 steps per tier (0.25 × 0.33 m) and 4 m wide, with 0.7 × 3.4 m cheek blocks; LOD 1 is one ramp `prism` per tier | up the local −z face | sandstone, mossy treads | 0, 1 |
| Sun frieze | a 0.6 m band of the frieze cell round the top course of tier 4 | | sun frieze | 0, 1 |
| Standing stones ×12 | `box` slabs, leaning ±5° | 0.9 × 2.2–4.0 × 0.45 m on a ring of r 6; 2 fallen flat (numbers 4 and 9) | statue stone `#8d8676` | 0, 1 |
| Carved disc | `cylinder`, 20 / 10 sides | r 2.4, 0.5 m thick, at the centre | carved disc `#9b9282` | 0, 1 |
| Fallen blocks ×24 | `box` | 1.2 × 0.6 × 0.8 m, scattered 21–26 m from the centre | laterite | 0 |
| Moss drapes ×48 | `cards` | 2.6 m, 3 per side per tier lip | moss drape | 0 |
| The fig | `terraceFig` | roots pour down the 4 tiers on the side away from the stair; crown at 14–17 m above the top (y 62.5 + 14), r about 10 | fig bark and crown | 0, 1, 2 |

**Placement.**
- **Yaw 0.42 rad** (24.2°) turns the stair (local −z) toward the Leap's landing at (254, −425) (change 22.1-4). It is the first thing a car sees after a clean glide.
- The fig's crown peaks at about y 79. That is 29 m above the ground, more than 60 m from the glide line (rule 1.9 e asks 20).
- The fallen blocks, at 26 m from the centre at most, stay about 32 m beyond the corridor.

**Real-world inspiration.** The standing-stone ring nods to the Amazon's real megalithic circle at Calçoene (Rego Grande, Amapá). It is a generic ring, not a copy of that site's layout, and is never named in the game. The stepped platform is an invented ruin.

**IP.** No Mesoamerican pyramid silhouettes (Chichén Itzá, Teotihuacan, Tikal), no Inca ashlar walls, no idols. Its height-to-width ratio and missing temple house keep it from reading as a "jungle temple" from other racing games.

---

## 8. Jaguar Causeway: embankments, viaduct, Temple Steps, jaguars and fire bowls

LAYOUT:
- the causeway runs from 2,600 to 3,058 m with open edges;
- the viaduct is 2,732–2,944 m, deck y 39.5 → 19, at most 9.5 m high;
- the Temple Steps lip is at 2,680 m, (554, 44.5, −172);
- the jaguars are at (476.8, 49.5, −199.8) and (471.2, 45.3, −168.2);
- fire bowls stand every 30 m.

The road heads 9–10° (east, slightly south) the whole way down. **Why it reads:** a straight stone way falling down the escarpment on round arches, lit by a dotted line of flames, with the floodplain below. It is the city's night postcard.

**The deck.** Stone pavers, through the deck-skin ask (22.2-1, `surface: 'stone'`):
- no white lines, no curbs;
- the asphalt's edge reads as a worn stone kerb in the pavers cell;
- the skirt is textured as laterite-and-sandstone courses, so the embankment sections (2,600–2,732 and 2,944–3,058) read as a battered stone causeway wall with no extra geometry.

**The viaduct** (`viaductModule`; 13 modules of 16 m, measured 1,020 / 708 in all):

| Part | Build | Size | Cell |
|---|---|---|---|
| Pier | `box` | 3 m along the road × the deck's width (17.7 m) × (h − 0.8) | sandstone blocks, moss on the top course |
| Arch and spandrels | a `Shape` with an arched opening, extruded across the deck's width | 13 m opening per 16 m module; rise `min(h − 1.2, 6.5)` (semicircular where the deck is high, segmental where it's low); 12 / 6 arch segments | sandstone blocks; the voussoir ring drawn in the cell |
| Cornice | `box` | 0.4 m proud of each deck edge, 0.5 m deep, 0.55 m below the deck surface | statue stone, mossy |

**Fire bowls** (`fireBowl`, the lamp model for `lampZones` 2,600–3,058, spacing 30, both sides; 32 bowls, measured 160 / 96 each):
- The bowl is a `lathe` of r 0.55 → 1.05, 1.3 m tall, with a flame disc (glow cell 4·0) and a halo.
- **They hang on stone corbels below the deck's edge.** The rim is 0.2 m below the deck surface, 9.6 m from the centre line (0.75 m outside the corridor), so the flames rise past the edge and nothing stands on the road.
- A car that leaves the edge passes over a flame, not through a bowl.
- Corbel: a 1.0 × 0.6 × 1.4 m `box` stepped out of the cornice or the embankment's top course.

**Temple Steps** (the ramp at 2,680 m: len 20, h 1.6, w 7):
- The kicker's surface takes the stone cell, with three tread lines painted across it.
- Two **step-cheek blocks** (2 × 1.2 × 4 m, sandstone) sit 4 m beyond the corridor on both sides, at the lip, so it reads as the top step of a ruined stair.
- The heave is the framework's kicker. No extra solid stands on the road.

**Jaguars ×2** (`jaguar`, measured 596 / 262 / 104). Seated guardians, upright on stepped plinths, 7 m to the ears:

| Part | Build | Size |
|---|---|---|
| Plinth | 2 stepped `box`es | **3.5 × 1.0 × 3.5 m and 2.9 × 0.8 × 2.9 m**: the half-diagonal is 2.47 m, so it fits LAYOUT's r 2.5. The prototype's 4.6 m plinth didn't, and is corrected here |
| Haunches ×2 | `blob` | 1.25 × 1.15 × 1.6 m at ±0.85, y 2.85 |
| Body (upright) and chest | `blob`s | 1.2 × 1.9 × 1.05 m at y 3.9; 1.0 × 1.05 × 0.95 m at y 4.7, forward 0.45 |
| Forelegs ×2 | `tube` | straight, from the paws (y 1.9) to the chest (4.4), r 0.36 → 0.3; paws 0.75 × 0.42 × 1.0 m |
| Head | icosahedron (detail 0), scaled 0.88 × 0.74 × 0.82 | at y 6.0, forward 0.8; a 0.95 × 0.55 × 0.7 m muzzle; cone ears 0.3 × 0.55 m reaching 7.0 m |
| Tail | `tube`, 11 points | wraps round the right haunch to the forepaws |
| Eye stones ×2 | inset boxes in the eye-stone cell | glow faintly amber at night |

- **Material:** statue stone with lichen; moss on the up-faces (over 0.7).
- **Seated, not crouching** (change 22.1-3). A crouch 7 m tall would be about 9 m long and break r 2.5; an upright sit keeps the silhouette tall and alert and readable from the chase camera.
- **Placement:** each faces the arriving car, turned 25° toward the road:
  - the north statue at yaw −1.31;
  - the south statue at yaw −2.18.

  From the chase camera both heads show three-quarter on, flanking the road like a gateway. Clearances are LAYOUT's 4.2 and 4.6 m (rule 1.9 a), with the plinth inside r 2.5.
- **IP:** a generic stylised big cat with plain geometric facets. It is not modelled on any museum piece or site: not the Chavín, Olmec or Teotihuacan styles, and not the red jade-spotted jaguar throne at Chichén Itzá.

---

## 9. The Hollow

LAYOUT 3.3: sprint 674–710 m (circuit 584–620) at (−241…−277, 5, 115). A fallen hollow kapok lies along the road: 36 m long, inner r 12, axis 3 m above the road, outer r 14. Its walls are 11.6 m from the centre at road level and its ceiling at least 12 m up (rule 1.9 c holds). **Why it reads:** a tunnel you can tell was a tree, from its splintered ends, its grey bark and saplings growing on its back.

**Recipe** (`hollow`, ArchRun style `hollow`, measured 1,556 / 256 / 160):

| Part | Build | Size | Cell |
|---|---|---|---|
| Outer shell | a curved grid, 8 × 28 segments (3 × 16 at LOD 1), with a ±3.5 % bark undulation | arc from −0.42 rad on each side, over the top; r 14 | kapok bark, grey `#8a8272`, moss on top |
| Inner shell | the same, facing in | r 12 | hollow wood: `#5a4632` above 2 m, `#3a2e22` below |
| Rot holes ×4 | gaps in both shells | 1 segment each, toward the middle | light shafts through them (glow batch: 4 additive cards; LAYOUT 4.1) |
| Broken ends ×2 | an annulus between r 12 and 14 with splinter teeth 1.5–4 m (every other segment) | | end grain |
| Bracket fungi ×24 | half-discs, r 0.6–1.1 | 12 inside, glowing faintly at night (glow-fungus cell, 6 halo clusters); 12 outside, orange | fungus |
| Ferns ×30, saplings ×3 | fern cards on the back; 6 m saplings with a crown blob | the saplings make it a nurse log | leaf |

- **Placement:** yaw 0 (the axis along x), centre (−259, road y, 115).
- **Light:** inside, the road shader's light falls toward green at both ends. The interior relies on the shafts and the fungi; no point lights.

---

## 10. Bridges, trestles and deck skins

The rule for every span, from the brief: **nothing above the deck.**
- No rails, hand-ropes, towers or stays above the road surface.
- Ropes hang **under** the deck (a stress ribbon). Anchors, stakes and trees stand outside the corridor, below deck level where they touch the span.
- Anything that looks drivable (a deck, a platform) stays within the road's edge or at least 1.8 m below it. A car that runs wide falls; it must never seem to fall through a visible board.

**Deck skin** (ask 22.2-1):
- The road mesh stays the collision surface.
- On `surface: 'planks'` it shows the plank cell, with boards across the road: no lines, no curbs, and a darker 0.25 m strip at each edge for the fascia.
- Its side skirts are replaced by a 0.3 m fascia log (the city's `box` stringers, 8 triangles per 16 m).

**Sway.** Ropes, hangers and cross-beam ends carry `aSway`. The rope span's vertex shader moves them ±0.25 m at 0.4 Hz (LAYOUT ask 4). The road and the planks never move.

### 10.1 Caiman Crossing (sprint 780–822 m; deck y 5)

Rope-and-plank on two log trestles, no rail (LAYOUT 3.3).
- Two bents stand at the banks (`trestleBent`, h 5–7 m: 4 log posts r 0.28–0.34, a cap log, X-braces).
- Four main ropes (r 0.16) hang under the deck between them with a 1.2 m dip, plus hangers every 4 m and cross-beams every 2 m.
- Measured 1,110 / 282.
- Rope ends run down to pairs of stakes on the banks, 4 m beyond the corridor.
- The caimans' sandbar runs under it (section 15).

### 10.2 Canopy Stair (sprint 1,178–1,560 m; deck y 9.5 → 45.5)

| Span | Dress | Recipe | Measured |
|---|---|---|---|
| 1,178–1,290 | `trestle` | a bent every 8 m (14 bents, up to 13.6 m) | 3,836 / 1,220 |
| 1,290–1,385 | `tree-platforms` | 12 bents (up to 23.7 m), plus 3 platform trunks | 4,152 / 1,416 |
| 1,385–1,450 | `rope-span` | a 65 m stress ribbon over the Caiman Steps ravine, 31 m above its pool | 2,560 / 728 |
| 1,450–1,560 | `trestle` | 14 bents up the face, up to 30.4 m | 5,480 / 1,936 |

**Trestle bents** (`trestleBent`):
- 4 log posts across the deck at ±(w/2 − 1.0) and ±w/6, from the ground to the deck's underside.
- A cap log 0.55 m under the deck.
- X-braces (r 0.16) in tiers of about 6 m, with a horizontal waler at each tier line.
- Rope lashings are drawn in the log cell.
- Posts stand on the ground, or on rock in the ravine; a bent never stands in the river.

**Platform trunks** (change 22.1-5: 16 m off the centre line, r 3):

| Road m | Side | Position (x, ground y, z) | Deck y |
|---|---|---|---|
| 1,306 | left | (−408.5, 6.0, −114.1) | 21.4 |
| 1,338 | right | (−371.9, 6.3, −87.5) | 24.3 |
| 1,370 | left | (−345.3, 6.0, −124.2) | 27.3 |

- **Clearance:** the trunk's edge is 13 m from the centre, 4.15 m beyond the corridor (rule 1.9 a). LAYOUT's 14.25 m would leave 2.4 m.
- **Each trunk:**
  - a kapok-bark `lathe`, r 3.0 → 2.2, 35–45 m tall, with 4 small buttress fins (r 7);
  - a **ring platform 1.8 m below the deck** (an octagon, r 5.5, planks on radial beams, about 60 triangles);
  - two raking log struts from the ring to the deck's cross-beams;
  - a canopy-tree crown above (a `blob` cluster, about 400 triangles at LOD 0).

  About 900 triangles each.
- **Why it reads:** the road is held up by the forest itself. The platforms show from the chase camera as rings round the trunks just below the road's edge.

**The rope span** (`ropeSpan`, 65 m):
- Four main ropes under the deck, dipping 4–5 m at mid-span, with hangers every 4 m up to cross-beams every 2 m.
- Anchors at each end: an A-frame of logs and 4 stakes beside the road, 4 m beyond the corridor and below deck level. The 1,385 m end ties into the last platform trunk's ring.
- The `crane` set piece (1,416 m) looks up at it from the ravine. Its silhouette is what sells it: the deck as a thin line with four sagging ropes and the drop beneath.

**Caiman Steps** (the ravine under the span: x −296…−300, z −330…−130): 6 `rock` blobs and two fern ledges at each of the 5 steps. These are scenery rocks placed by hand as `underGlide`-style fixed props, 31 m below the deck.

### 10.3 Brink Bridge (sprint 2,076–2,112 m, z −490; deck y 53.4)

Rope-and-plank between two big trees, 18 m upstream of the falls' lip.
- **Anchor trees,** 16 m off the centre line:
  - at 2,070 m, left: (123.4, 52.5, −505.0);
  - at 2,118 m, right: (171.1, 52.3, −473.6).

  Each is a canopy tree 30 m tall with an r 2.8 trunk, so its edge is 4.35 m beyond the corridor. It stands under the Mother Tree's crown, which begins at y 108.
- **Spanning:** a log collar round each trunk 1 m below deck level, where the four ropes tie on, with the cross-beams and planks between.
- Measured 1,002 / 270.
- **Why it reads:** from mid-glide it is a thin plank line over the river's last rapids, with the falls just past it.

### 10.4 Jaguar Causeway viaduct

See section 8.

### 10.5 Várzea Boardwalk (circuit 1,207–1,579 m; y 1.8 over the flooded forest)

Planks on stilts. The omega has a rope-and-post rail: that is the barrier, section 17.
- **Recipe** (about 3.7 k / 0.9 k triangles):
  - a row of 3 log stilts every 4 m (an 8-triangle open box each, 0.3 m square, waterline cell at the foot);
  - a cross-beam per row (12);
  - box fascia beams along both edges (8 per 16 m);
  - at LOD 1, 2 stilts every 8 m.
- **Lanterns** (the lamp model for the circuit's lantern posts, 1,195–1,592 m every 20 m, 40 in all): a 3 m pole outside the corridor (rule 1.9 a: 4 m beyond it, so on its own stilt pad), a hanging hurricane lantern and a halo. About 40 triangles each.

---

## 11. The Lianas (sprint 3,120–3,440 m; ArchRun `liana`, spacing 34)

LAYOUT: 9 curtains, a high branch over the road, lianas hanging to 4 m above it. The posts are trunks at least 2.5 m beyond the wall line, with the branch's underside at least 9 m up.

**Recipe** (`lianaArch`, measured 464 / 136 each):

| Part | Build | Size |
|---|---|---|
| Posts ×2 | fig-bark `cylinder`s, 9 / 6 sides | r 1.3 → 1.7, 30 m, 1 m into the ground. Measured post-to-post spans are 27.9–29.9 m, so their inner faces are at 12.6–13.3 m from the centre: past the wall line + 2.5 (11.75) and past the corridor + 4 (12.85) |
| Branch | `tube` along an upward-bowing `sag` | r 1.0, centre at clear + 4 = 14 m, so the underside is about 13 m |
| Lianas ×12 (6 at LOD 1; +4 on Ultra) | 3-point `tube`s, r 0.12 → 0.07 | tips at 4.5–7 m above the road over the lanes (LAYOUT's 4 m floor, plus 0.5 m so the chase camera stays under), down to the ground beyond the corridor |
| Leaves | 3 heart-leaf cards per liana | at 25, 55 and 85 % of each liana's length |
| Moss and bromeliads | on the branch's top | |

- **Motion:** vertex sway with `aSway` 0 at the top and 1 at the tip.
- **The tips part for the car:** the vertex shader pushes them up to 2 m sideways when the car comes within 6 m (a `uCar` uniform), which LAYOUT's "cars brush through" wants. There is no collision.
- **Spacing:** the curtains alternate between 2 seeds, so neighbours differ.
- **Butterflies and fireflies** (FX) stay inside this run.

---

## 12. Buttress Alley roots and the Root Hop

**Buttress Alley** (sprint 250–624, a drift zone):
- LAYOUT's "fins up to 6 m tall, at least 4 m behind the rail" come from the `kapok` scenery kind (2 per drift-zone edge, behind the rail).
- To fill the gaps between them, add `root-fin` props:
  - standalone sinuous plank roots, 8–16 m long and 2–6 m tall;
  - the same `fin` builder as the Mother Tree, with 3 rings;
  - about 70 triangles each, about 40 of them, parallel to the road, at least 4 m beyond the corridor (rule 1.9 a).
- They make the alley read as a corridor of roots rather than of trunks.

**Root Hop** (the circuit's ramp at 740 m, (−352.3, 4.5, 199.8), heading 118°; len 17, h 1.2, w 6):
- The kicker takes the kapok-bark cell, with bark ridges across its hump.
- A root `tube` (r 0.9) emerges from the ground 4 m beyond the corridor on both sides, in line with the kicker, so the eye joins them into one root arching across the road.
- The root never crosses the corridor above the road surface.

---

## 13. The river: riverboats, canoes, palafitas and the beach

**Riverboat ×2** (`riverboat`, measured 924 / 336 / 60). It is a *recreio*, the region's real two-deck passenger boat, given no name, lettering or company colours.

| Part | Build | Size |
|---|---|---|
| Hull | `prism` of a 7-point plan, 2 m deep (y −1.2 to 0.8), a pointed bow at +z | 24 m × 5.4 m |
| Main deck and upper deck | 0.12 m slabs on 0.14 m posts | 2.3 m between decks |
| Pilot house | `box` forward on the roof | 3 × 2 × 3 m, with a blue roof |
| Hammocks ×16 | sagging `tube`s slung across both decks | the 5 hammock colours |
| Stern rail panel | `box` | |
| Night | 6 deck lights in the window-glow cell | |

- **Colours:** white hull, a blue stripe at y 0.35–0.6, a dark band below the waterline.
- **Placement** (change 22.1-6). Both are `ground: 'water'`, with the hull at least 4 m beyond the corridor:
  1. moored nose-in at the finish beach, at about (1,360, 0, 412), yaw π (bow north), with a plank gangway to the sand;
  2. anchored broadside off the start, at about (60, 0, 650), yaw π/2, for the opening flyover and the replay.

**Canoes ×12** (`canoe`, 60 triangles): a 6.5 m dugout `lathe`. They are pulled up on the start beach (6), at the landing (4) and at the lagoon platform (2), in pairs and threes, at angles.

**Palafitas ×4–6** (`palafita`, measured 122 / 104): stilt houses.
- 9 log stilts (2.2 m), a 6.6 × 8.6 m plank floor, 5.4 × 2.6 × 6.4 m painted plank walls (teal, ochre or pink by tint), a dark doorway, and a steep gable roof 3.2 m high.
- Roofs are thatch on two of them and corrugated tin on the others, which is accurate for today's riverside houses.
- Night: one lit window each.

**The ribeirinho landing** (optional, change 22.1-7):
- 4 palafitas joined by plank walkways on stilts, a small dock, 4 canoes and a net rack.
- It sits on the river side of the sprint's run-off at x about 1,500–1,620. The bank is only 15–16 m from the road's edge there (*measured*), so the houses stand over the water (`ground: 'water'`) at z 392–420, their landward ends at least 4 m beyond the corridor.
- It gives the finish's run-off a lived-in river edge.
- It needs `clear.ts` re-run.

**The beach:**
- **Driftwood:** 20 bleached logs (`tube`, 7 sides, 4–12 m) along the finish beach and the start's river edge, 30–60 triangles each.
- **Petroglyph rocks:** 3 boulders (r 1.5–2.5) on the start beach, carved with spirals and concentric rings, the region's real river-rock art reduced to universal motifs.
- **The Beach Launch** (3,700 m, (1,156, 2.2, 365); len 14, h 1.2, w 6):
  - a beached driftwood trunk: the kicker takes the driftwood cell, with bark ridges;
  - a root plate (a `lathe` disc, r 3, 1.2 m thick, with 8 root stubs) stands 4 m beyond the corridor on the river side;
  - the trunk's thin end lies 4 m beyond on the other side;
  - a sand ridge (terrain) on either side of the kicker.
- **Beach torches** (lamp model for 3,640–3,870 m, every 25 m, left side, 10 in all): a 2.4 m pole with a fibre-wrapped head, a flame and a halo, at least 4 m beyond the corridor. About 30 triangles each.

---

## 14. Lily Lagoon and the flooded forest

**Giant lily pads** (LAYOUT: (−235, −2.2, 575), rx 62, rz 46; about 300 pads of 1.5–2.5 m, at least 8.6 m from the glide line). They are *Victoria*-style pads:
- **LOD 0, 24 triangles:**
  - a flat 8-segment disc;
  - an 8-quad upturned rim band, 0.12 m high, maroon outside;
  - **one V-notch** in the rim (the real pad's cleft).
- **LOD 1, 8 triangles:** the disc only, with the rim painted on.
- **Colours:** lily veins on top; the rim cell outside the rim.
- **Placement:** in the lagoon's own InstancedMesh (LAYOUT: 1 draw). They drift 0.1 m and turn slowly in the vertex shader.
- **Flowers** (High+): 10, white at dusk, pink at night, 12 triangles each, in the same mesh.

The prototype's lathe pad measured 72 / 48, and is cut to 24 / 8 here: 300 pads would otherwise be 21 k triangles.

**The flooded forest** (an ellipse at (−270, 548), rx 180, rz 66): its trees are scenery on hummocks (LAYOUT 4.2). This design adds only:
- **tide marks:** every trunk and stilt in the flooded zone gets the waterline cell's dark band 0.6–1.4 m above the water, the high-water line that says "this floods";
- **3 half-sunk dugouts** and **6 snags** (dead branching trunks standing in the water, 4–8 m, about 60 triangles), `ground: 'water'`, kept out of the boardwalk's and the glide's bands.

**The lagoon platform** is the crowd's stand; see section 16.

---

## 15. Creatures (their models; the instanced draws are LAYOUT's)

**Caimans** (`caiman`, measured 192 / 92; about 30 across the 6 sandbars in LAYOUT 4.1):
- **Body:** a `tube` with 10 profile points from tail tip to snout:
  - 3.4 m long, flattened 1.55× in width;
  - the belly clamped at y 0.12 so it lies flat;
  - back `#2f3326` with the scute cell, belly `#9a8f62`.
- **Mouth:** a separate lower-jaw strip, **open** (basking caimans gape to cool down, which is accurate and reads at once).
- **Legs:** 4 splayed leg boxes.
- **Eyes:** 2 eyeshine boxes, red-orange at night.
- **Animation** (vertex shader, own material, Medium+):
  - the jaw opens and closes over 20 s;
  - the tail sweeps ±0.3 m every 9–14 s, with the phase from the instance id;
  - eyeshine follows `uNight`.
- **Placement:** LAYOUT's rules (on sand, at least 4 m beyond the corridor; those in the falls pool are `underGlide`).
- **Scale and pose:** 2.4–3.8 m by scale. Each lies along the waterline, heads toward the water.

**Macaws** (about 24 triangles; LAYOUT's 3 flocks of 5–8):
- a diamond-prism body 0.9 m long (6 triangles);
- 2 wings, each two quads for a hinge (8 triangles), 1.1 m span each;
- a tail streamer, 0.7 m (2 triangles);
- a beak (2).
- **Species:** scarlet (red with yellow and blue wing bands) and blue-and-yellow, by instance tint.
- **Flight:** the vertex shader flaps at 3 Hz and glides 2 s in every 6.

They fly in pairs within each flock, which is how macaws really fly.

---

## 16. Stands (architecture; the people are the crowd system's)

All the stands are in the solid batch. Positions and sizes are LAYOUT 2.3's.

| Group | Build | Triangles |
|---|---|---|
| Start, west (70, 3, 478), 8 × 30 m | 3 terraced log benches, under a palm-thatch roof on 6 log posts (ridge 5.5 m), plus 2 boat lanterns | about 300 |
| Start, east stilt stand (108, 4.3, 540), 6 × 30 m | `stiltStand` (*measured* 320 / 152): log stilts every 3 m (2.5 m below the floor), a plank floor, 3 raked bench rows, a thatch ridge roof at 5.4 m | 320 |
| Finish, beach (1,295, 0.6, 384), 50 × 5 m | 5 canvas sunshades (10 × 4.5 m, the awning cell) on poles, log benches, 2 canoes pulled up beside it | about 250 |
| Finish, forest edge (1,295, 3.5, 345), 30 × 4 m | a plank deck raised 0.8 m, with a thatch lean-to roof and 3 hammocks at the ends | about 260 |
| The Leap, east rim (230, 51, −398), 16 × 6 m | a timber viewing deck on log piles at the rim, a thatch shade over half, and a rope rail on its gorge side (the stand's own rail, outside the corridor) | about 220 |
| Lily Lagoon (−235, −0.7, 518), 18 × 8 m, `ground: 'water'` | a stilt fishing platform: a plank deck on 12 stilts, a thatch shelter over 8 m, nets drying on a rack, net floats, 2 canoes tied up | about 350 |

All of them obey LAYOUT's clearances. No stand carries text, flags or logos.

---

## 17. Gameplay dress

**The Leap's gate** (lip at (55.6, 51.7, −425), heading east; LAYOUT: a timber kicker on a root-bound stone platform, with macaw-feather streamers as a pattern only):
- **The kicker** (the framework's, 18 m) takes the plank cell, with log ends at its sides.
- **The platform:**
  - a stone lip of laterite blocks (12 boxes, 1.2–2 m) along the rim on both sides of the road, beginning 4 m beyond the corridor;
  - kapok roots (`tube`s, r 0.5–0.9) gripping them and pouring over the edge, about 500 triangles.
- **Streamer poles ×2:**
  - 9 m tall, 13 m either side of the centre line at the lip: 8.6 m+ from the glide line (rule 1.9 c), 4 m+ beyond the corridor (1.9 a), and under 10 m, so rule 1.9 e doesn't apply;
  - 3 cloth streamers each, 6 m long, in the chevron cells (red, yellow and blue; blue, yellow and green), swaying.

  These are patterns of colour, not feathers or headdresses.

**Lily Lagoon's gate** (the circuit's lip at (−344.8, 1.8, 543.4), heading east):
- An old fishing jetty: log piles under the kicker's 18 m.
- The jetty's old boards continue either side of the road **1.8 m below its surface**, ending in broken planks.
- A string of net floats (the float cell, 0.3 m spheres at 4 triangles) along the boards.
- Two 6 m lantern poles, 13 m off the centre line.

**Rings** (Falls, Beach and Lily; the framework's rings keep their collision and glow):
- The city's skin is a woven liana hoop: a `tube` torus, 16 × 6 segments, with the rope cell and a twist.
- 4 tassels in the macaw colours.
- About 220 triangles.

**Gantry:** colours timber `#5a3d26` and gold `#e8c25a`. Optionally, a palm-thatch cap on the beam: 2 extruded prisms in the thatch cell.

**Closure** (`timber`, at each run-off's end): a driftwood-log barricade.
- 3 bleached logs (r 0.4–0.5, 14 m) stacked on two X-trestles.
- 2 boat lanterns on 3 m poles with halos.
- A row of corner boards (the chevron cell).
- About 300 triangles. No text.

**Barriers** (`CityKit.barriers`):

| Barrier | Look | Colours |
|---|---|---|
| `wood` | log rails on short posts | rail `#6a5038`, posts `#5a4430` |
| `stone` (2,236–2,600) | mossy ruin walls | `#8f8577`, tops `#55703a` |
| The circuit's omega | rope-and-post rail | posts `#6b4a30`, rope `#c8b48a` (ask 22.2-4) |

**Corner boards:** dark wooden boards with painted white chevrons, at the outside of the r 25–40 corners, at least 4 m beyond the corridor. About 8 triangles each, about 30 of them. No text.

---

## 18. Tepuis (backdrop, LAYOUT ask 5)

LAYOUT: east (520, −2,900), top 380, rx 560, rz 330, rot 0.25; west (−1,450, −2,650), top 260, rx 320, rz 220, rot −0.4.

**Recipe** (`tepui`, measured 960 triangles at 96 segments, 480 at 48 on Low): a `lathe` profile scaled to the ellipse.

| Fraction of radius | Height | Feature |
|---|---|---|
| 0 | top + 4 | the flat top's middle |
| 0.6 | top + 2 | |
| 0.93 | top | the cap rock's edge |
| 0.96 | 0.3 · top | the sheer wall's foot |
| 1.15 | 0.12 · top | the talus skirt |
| 1.5 | 0 | the forest floor |

**Why it reads.** Sheer, banded walls and a flat top:
- bands of `#8a6f5a` and `#7a604c`, 18 m apart;
- a green-black top (`#5a6a3a`);
- a forested skirt (`#3f5a2a`).

**Details:**
- **Waterfall:** one white thread down the east tepui's south wall, a 2-triangle strip of 6 × 300 m with a scrolling gradient. It echoes the falls in the foreground.
- **Haze:** the backdrop shader's distance haze fades both into the sky.

**IP.** Generic tepuis, not Roraima's or Auyán-tepui's real outlines.

---

## 19. Small props and effect hooks

**Props** (`props.sizes` gives each its radius; all in the solid batch):

| Prop | Build | Triangles | Where | Radius |
|---|---|---|---|---|
| `driftwood` | `tube`, 7 sides, 4–12 m | 30–60 | beaches, river banks | 1.5 |
| `canoe` | `lathe` dugout | 60 | beaches, the landing, the lagoon | 1.2 |
| `net-rack` | 3 poles and a net quad (rope cell) | 40 | the landing, the lagoon platform | 1.5 |
| `ruin-block` | `box` | 12 | round the Sun Terrace, the causeway head | 1.0 |
| `stele` | a leaning `box`, with the frieze cell on one face | 24 | the plateau east of the Sun Terrace, 4 | 1.0 |
| `root-fin` | `fin` | 70 | Buttress Alley (section 12) | 2.0 |
| `surface-root` | `tube`, half buried | 40 | road edges in the forest, 4 m beyond the corridor (LOD 0 only) | 1.0 |
| `snag` | dead branching trunk | 60 | the flooded forest | 1.5 |
| `boat-lantern` | pole and a hurricane lantern | 36 | the closure, stands, the jetty | 0.5 |
| `petroglyph-rock` | `blob` with the petroglyph cells | 120 | the start beach | 2.5 |

**Effect hooks for the FX/atmosphere specialist.** This design only names where they go:
- light shafts in the Hollow (4) and Buttress Alley;
- the falls' spray and rainbow (LAYOUT 3.2);
- mist in the gorge and over the river;
- fireflies in the Mother Tree's glade, the flooded forest, Buttress Alley and the Lianas;
- blue morphos in Buttress Alley and the Lianas;
- kapok floss on Ultra (under the Mother Tree, 300 points, drifting slowly downward in the sun);
- bats leaving the Hollow at dusk (Ultra, 20 points).

---

## 20. Placement rules (check-world, 1.9)

| Item | Rule | How it passes |
|---|---|---|
| Every fixed prop and stand | a: 4 m beyond the corridor | LAYOUT's clearances; the jaguars' plinth inside r 2.5; the platform trunks moved to 16 m; the Brink anchors at 16 m with r 2.8 |
| Lianas, the Hollow | c: arch posts and lintels | posts' inner faces at 12.6–13.3 m (wall line + 2.5 = 11.75); branch underside about 13 m (9 m asked); the Hollow's walls 11.6 m, ceiling 12 m+ |
| Fire bowls | lamp model | below deck level, on corbels outside the deck edge; nothing on the road |
| Span parts | under the road | everything below the deck surface; drivable-looking boards at the deck edge or 1.8 m below it |
| Gate dress | a, c, e | poles 13 m off centre, 9 m tall; stone lip 4 m beyond the corridor; jetty boards 1.8 m below the road |
| Landmarks over 10 m | e: 20 m from glide lines and ramp flights | the Mother Tree at least 37 m; the Sun Terrace and fig 60 m+; the Brink anchors 48 m+; the falls' rock at y ≤ 47.5, 47 m from the glide line |
| Riverboats, palafitas, lagoon platform, snags, lily pads | d: water only if `ground: 'water'` | all flagged |
| Falls pool boulders, caimans in the falls pool | b: `underGlide` only when 10 m+ below the glide line | 40–55 m below |

The ramps' dress (Temple Steps cheeks, the Beach Launch's root plate and tip, the Root Hop's root ends) stays 4 m beyond the corridor and out of the flight paths (`ramp.ts`): it is beside the kicker, never ahead of it.

---

## 21. IP safety and respect

**Real nature and places are fine**, and none are copied exactly:
- the kapok (sumaúma), strangler fig, Victoria lily pads, caimans, scarlet and blue-and-yellow macaws, blue morphos;
- tepuis, a plateau waterfall;
- *recreio* riverboats, palafitas, dugout canoes, river petroglyph motifs.

The names in the game are LAYOUT's invented ones: Sumaúma Falls, the Mother Tree, Turnstile Tree, Sun Terrace, Jaguar Causeway.

**The ruins are invented.** The Amazon's real archaeology is mostly earthworks, raised causeways and pottery. Its stone circles and river rock art are referenced only as generic forms: a ring of standing stones, spirals, concentric rings. The design avoids:
- Mesoamerican and Andean silhouettes (pyramids with temple houses, Inca ashlar, Olmec heads);
- named sites;
- copies of any museum piece, including the Marajoara ceramic designs;
- "golden idol" and treasure-temple tropes from films.

**Living peoples are not décor.** There are no tribal costumes, masks, headdresses, body-paint patterns or sacred objects on any prop. The crowd is the game's generic crowd. The Leap's streamers are coloured cloth patterns, not feathers.

**No brands:**
- no lettering, names or company colours on boats;
- no drink, fuel, telecom or football-club marks on stands or stalls;
- the region's name is never styled like a retail company's logo (no smile-arrow, no orange-on-black).

**Other games:**
- **Forza Horizon 5:** its jungle region's step pyramid isn't copied. The Sun Terrace is a low, wide, four-step platform with a stone ring, with no temple house.
- **Jungle Cruise:** the striped-canopy launches aren't copied. The riverboat is the real two-deck *recreio*.
- **Tomb Raider and Uncharted:** no "lost city" set pieces are copied from them.

---

## 22. Changes to LAYOUT, and asks of the lead

### 22.1 Proposed changes to LAYOUT (nothing here moves a road, gate, ring or crowd)

1. **The Mother Tree: yaw −2.35.** Its 39 m limb reaches toward the falls. The crown's pads keep r 38, and the fringe cards reach r 44 at most, so the crown's edge is at least 37 m from the glide line (LAYOUT says 45 with r 38; rule e asks 20). The trunk tapers from r 6.1 above the buttresses to 3.6 at the fork.
2. **The Mother Tree's glade.** Add a clearing (understory and rock only) of r 34 at (78, −508) to `CLEARINGS`, so its buttresses and bole read from the head loop. Re-run `sight.ts`. An optional extra: thin the plateau forest along the gorge's rim to a 25 m band of understory, which opens the falls from the head loop.
3. **The jaguars: seated, not crouching.** They are 7 m to the ears on 3.5 m plinths, inside r 2.5, at yaws −1.31 (north) and −2.18 (south), facing the arriving car and turned 25° toward the road.
4. **The Sun Terrace: yaw 0.42.** The stair faces the Leap's landing.
5. **The Canopy Stair's platform trunks** move from about 14.25 m to **16 m** off the centre line (r 3), at (−408.5, −114.1), (−371.9, −87.5) and (−345.3, −124.2). This meets rule 1.9 a; the old offset left 2.4 m.
6. **Add two riverboats:** one moored at the finish beach at about (1,360, 0, 412), one anchored off the start at about (60, 0, 650). Both are `ground: 'water'`.
7. **Optional riverside landing** (4 palafitas, a dock, canoes) at x 1,500–1,620 on the river side of the run-off. The bank is 15–16 m from the road's edge there, so the houses stand over the water. Needs `clear.ts`.
8. **The Lianas' tips** stay at least 4.5 m over the lanes (LAYOUT: 4 m), and part sideways when a car comes within 6 m (shader only).
9. **The fire bowls** hang on corbels below the deck's edge (rim 0.2 m under the surface) instead of standing on it, so nothing stands on the open-edged causeway.

### 22.2 Asks of the lead (optional fields with defaults, per framework rule 1.1-2)

1. **Deck skins.** This is the most visible gap. Add `surface?: 'asphalt' | 'planks' | 'stone' | 'laterite'` on `dressedSpans` (or `surfaceZones` on the route). The road mesh keeps its geometry and collision, and a per-vertex `aSurf` selects the city's surface cell:
   - **planks:** no lines or curbs, boards across;
   - **stone:** pavers;
   - **laterite:** a red dirt track (optional, for the plateau run).

   The side skirt is textured to match (stone courses on the causeway's embankments). It costs no new draws. Without it, the plank bridges show asphalt, white lines and red-and-white curbs, and their 1.3 m skirts.
2. **Batched landmarks.** A small city-side helper that builds the three `BatchedMesh`es (solid, leaf, glow) from `{geometry LODs, instances, LOD class}`, with the district-merge fallback when `WEBGL_multi_draw` is missing. It is useful to every city; Japan's merged landmarks could move to it.
3. **Lamp models per lamp zone.** `lampZones` entries choose the city's lamp model (`'bowl'`, `'torch'`, `'lantern'`) and its mounting (`'post'`, `'corbel'`).
4. **A rope rail barrier look** for the circuit's omega: a `barrierZones` kind `'rope'` (wood's collision, posts every 3 m and two sagging ropes). Or keep `'wood'` there; both are fine.
5. **A `uCar` uniform** for leaf-type materials (car position), so lianas and hanging leaves can part around the car. Japan's lantern strings and banners could use it too.

---

## 23. Prototype files and how to re-run

Everything is in `docs/cities/amazon/lm/`:

| File | What |
|---|---|
| `geo.ts` | the `Kit` (parts by material, triangle counts, dumps) and the primitives: `box`, `cyl`, `lathe`, `blob`, `tube`, `limbPath`, `fin`, `cards`, `sag`, `prism` |
| `trees.ts` | `motherTree`, `turnstileTree`, `terraceFig` at LOD 0 / 1 / 2 |
| `arch.ts` | `sunTerrace`, `jaguar`, `hollow`, `plankRow`, `trestleBent`, `ropeSpan`, `viaductModule`, `fireBowl`, `riverboat`, `caiman`, `lilyPad`, `fallsCurtain`, `tepui`, `stiltStand`, `palafita`, `canoe`, `lianaArch` |
| `run_trees.ts` | builds the trees, prints counts, writes `out/jobs-trees.json` |
| `run_world.ts` | counts every model, places the spans on the real sprint (`../sim`), and writes `out/report.txt` and `out/jobs-world.json` |
| `render.py` | a painter's-algorithm preview renderer (numpy and PIL) |
| `out/*.png` | previews: `mother-elev.png`, `mother-elev-lod1.png`, `mother-elev-lod2.png`, `mother-foot.png`, `mother-plan.png`, `turnstile-elev.png`, `turnstile-near.png`, `sheet-trees.png`, `leap-midglide.png`, `causeway-head.png`, `terrace-from-landing.png`, `stair.png`, `crossing.png` |
| `out/report.txt` | the measured triangle and span numbers used above |

**Re-run:**

```bash
cd docs/cities/amazon/lm
npx tsx run_trees.ts && python3 render.py out/jobs-trees.json
npx tsx run_world.ts && python3 render.py out/jobs-world.json
```

**Caveats:**
- The previews are flat-shaded silhouettes for checking proportion, not lookdev.
- The world scenes have sorting artefacts, and the replay aerial (`leap-aerial.png`) sits inside the canopy shell, so it shows nothing useful.
- The prototype's jaguar plinth (4.6 m) and lily pad (72 triangles) are corrected in sections 8 and 14 but not in `arch.ts`.
