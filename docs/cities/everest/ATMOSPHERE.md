# Everest: atmosphere and nature

**What this covers:** the ground, the scatter, the water, the sky and fog, the palettes by time of day, the weather, particles and small life, night lighting and the soundscape for Mount Everest (city id `everest`).

**Conventions** (as in LAYOUT.md and Japan's DESIGN.md):
- x points east, z south and y up, in metres.
- Bearings run clockwise from north (−z).
- Every colour is sRGB hex, as the `tod.ts` keys use.
- Ids start with `everest-`; radio scopes end in `_everest`.
- Fields not listed keep the shared values.
- Every number marked *measured* comes from the scripts in `atmo/` (section 13), run against LAYOUT's terrain and routes.

**LAYOUT is the source of truth for every coordinate and name used here.** Section 12 lists everything this file proposes to change in LAYOUT or in the framework. Every engine change is an optional field whose default leaves the other cities unchanged.

---

## 0. What I assumed

- **Season: late May**, the pre-monsoon climbing season. Base camp is full.
  - The alpine grass is still gold-brown from winter.
  - Dwarf rhododendron is in flower below base camp.
  - Old snow lingers in patches on shaded ground above y 140.
  - The jet stream still tears a plume off the summit.
  - Mornings are clear; cloud builds in the afternoon; nights are cold and clear.
- **Altitude, compressed for play:**

  | Place | Game y | Real-world equivalent |
  |---|---|---|
  | The grid | 100 | about 4,300 m |
  | Base camp | 124 | about 5,300 m |
  | The Roof Col | 300 | |
  | The summit | 1,200 | 8,848 m |

  The air is thin and dry. That means:
  - a deep cobalt zenith and very little haze;
  - hard sunlight, blue shadows and a strong bounce from the snow;
  - a black sky with dense stars at night.
- **Wind:**
  - Aloft (y > 260) it comes from the WSW (from 250°, blowing toward 070), so the summit plume streams east, as LAYOUT has it.
  - In the valley it blows up-valley by day (toward 350) and down-valley at night and dawn (toward 170).
  - The Sky Ledge and the Roof Col get a gale.
- **The look in one line:** a cobalt sky, white fire on the peaks and blue shade in the valley; five-colour flags snapping in the gale and spindrift snaking across the road; a turquoise cathedral of ice inside the mountain; a sea of cloud below everything.

## 1. Signatures

| # | Signature | Where and when | What makes it |
|---|---|---|---|
| 1 | **The summit plume** | always, on the summit 5–6 km north | a scrolling ribbon from the summit toward bearing 100, 2.2 km long (5.6) |
| 2 | **The island in the sky** | every horizon; the cave mouth and the Roof Col drop straight into it | the cloud deck at y 60 replaces the sea (4.4) |
| 3 | **First light** | Base Camp Dawn | the peaks turn pink, then gold, while the valley stays in blue shade, and the light line slides down the west wall (5.5, 12 P2-g) |
| 4 | **The Blue Cathedral** | sprint s 3324–3610 | turquoise ambient, fog and emissive ice; ice crystals hanging in the air (4.6, 8) |
| 5 | **Out of the cave into the sun** | Windhorse Ascent, Sky Gate, hour 18.4 | the climb runs in shade; the flight leaves the mouth into a low gold sun over the cloud sea (6, sunYaw +0.31) |
| 6 | **Racing the shadow line** | Last Light on the Roof | the car climbs out of a dark valley to catch the last sun on the Roof Col |
| 7 | **The Milky Way over Chomolungma** | Starlight Ascent | a star band arching 30° over the summit, moonlit snow, a chain of headlamps on the icefall, the cave's glow (5.7, 9) |
| 8 | **Wind made visible** | everywhere, strongest on the ledge and the col | flags flapping, spindrift banners off the ridges, snow snakes across the road, tussock swaying (7.2, 8) |
| 9 | **80 glowing tents** | base camp at dawn and night | emissive tent fabric, flicker, lamp pools (9) |

## 2. Ground and terrain

### 2.1 Palette

| Name | Hex | Used for |
|---|---|---|
| snow | `#dfe6ec` | settled snow. Slightly grey on purpose: day snow must stay under the bloom threshold (5.8). |
| wind crust | `#c8d4de` | scoured and shaded snow (the `alt` of the snow biomes) |
| blue ice | `#9cc8da` | glacier ice, icefall |
| deep ice | `#5fa9c6` | crevasse and icefall walls |
| abyss ice | `#2f7f9e` | the deepest crevasse walls |
| black granite | `#3f3d3c` | steep rock above the snow line |
| granite | `#575350` | rock below the snow line |
| pale granite | `#6e6862` | lighter rock, crags |
| pale band | `#b8a77c` | a band of pale limestone across the summit pyramid (backdrop only) |
| rubble | `#7b746a` | moraine |
| pale rubble | `#8f877a` | moraine crests |
| camp gravel | `#8d8477` | trampled base-camp ground |
| alpine gold | `#8a7a4e` | winter-cured grass |
| alpine olive | `#6b6a3e` | the first green in the grass |
| juniper | `#3e5446` → `#5b7058` | dwarf juniper mats |
| rhododendron leaf | `#3f4f34` → `#56663f` | dwarf rhododendron |
| rhododendron flower | `#e08aa8` | flower clusters |
| lichen | `#b8742e` | orange lichen on boulders |
| silt | `#a39a86` | the tarn's shore ring |
| shore gravel | `#7d7564` | the tarn biome |
| rift rock | `#46423f` | the Sky Rift |
| verge dirt | `#6f6252` | 12 m road verge below y 240 |
| packed-snow verge | `#cfd8e0` | road verge above y 240 |

### 2.2 Biomes and ground styles

`kit.scenery.ground` (`GroundStyle { base, alt, mix?, veg?, rock, beach? }`), one entry per LAYOUT biome:

| Biome | base | alt | mix | veg | rock | beach | Note |
|---|---|---|---|---|---|---|---|
| `pasture` | `#8a7a4e` | `#6b6a3e` | 0.45 | 0.55 | `#6e6862` | | gold grass with olive patches; scrub patches from `veg` |
| `moraine` | `#7b746a` | `#8f877a` | 0.5 | 0.12 | `#575350` | | grey-brown rubble |
| `tarn` | `#7d7564` | `#8a7a4e` | 0.4 | 0.3 | `#6e6862` | `{ below: 114.5, colour: '#a39a86' }` | the silt ring above the 112 m water |
| `glacier` | `#dfe6ec` | `#9cc8da` | 0.35 | 0 | `#4e4b49` | | snow over ice; paint adds moraine stripes |
| `icefall` | `#cfe2ec` | `#9cc8da` | 0.5 | 0 | `#4a4846` | | |
| `crevasse` | `#bcd8e4` | `#5fa9c6` | 0.6 | 0 | `#4a4846` | | paint turns the walls blue |
| `icecap` | `#e6ecf1` | `#c9d9e4` | 0.3 | 0 | `#4e4b4a` | | the spur's ice cap |
| `snow` | `#dfe6ec` | `#c8d4de` | 0.4 | 0 | `#3f3d3c` | | above 420 m: black rock where it is steep |
| `rock` | `#575350` | `#6e6862` | 0.45 | 0.05 | `#3c3a39` | | paint adds snow on ledges above about 300 m |
| `rift` | `#46423f` | `#5c5753` | 0.4 | 0 | `#2e2c2b` | | dark wet rock |

**Everest's `paint()` replaces the shared snow line** (the `colorFor` term at 430–520 m). Its rules, in order; the first that paints returns `true`. Here `n = noise(x, z, 0.02)` and `n2 = noise(x + 400, z − 900, 0.035)`, both in −1..1.

| # | Rule | Formula | Colour |
|---|---|---|---|
| 1 | **Snow on ledges.** Snow lies on flatter ground above a wavy line. Steep faces stay black: the wind scours them. | in `rock`, `moraine`, `pasture`: `s = smoothstep(line − 30, line + 40, h) · smoothstep(0.62, 0.82, ny)`, with `line = 300 + 45·n` | mix toward snow by `s` |
| 2 | **Lingering patches** (May) | above 140 m, where `n2 > 0.55` and `ny > 0.85`: `s = 0.85 · smoothstep(0.55, 0.7, n2) · smoothstep(140, 180, h)` | mix toward snow by `s` |
| 3 | **Medial moraine** | in `glacier`: `m = smoothstep(0.86, 0.95, abs(sin(x·0.045 + 1.7·noise(x, z, 0.004))))` | mix toward `#4e4b49` by 0.75·m |
| 4 | **Blue walls** | in `crevasse` and `icefall`, where `ny < 0.55` | `mix('#5fa9c6', '#2f7f9e', 0.6·smoothstep(0.35, 0, ny))` |
| 5 | **Tarn ring** | `d = h − 112`; if `0.3 < d < 2.5` | mix toward `#a39a86` by `1 − smoothstep(1.2, 2.5, d)` |
| 6 | **Base camp ground** | inside x 215–330, z −1150 to −820, faded over 12 m at the edges | mix toward `#8d8477` by 0.7, then rule 2's patches at half strength |
| 7 | **The snow biomes** | in `snow`, `icecap`: `s = smoothstep(0.5, 0.7, ny)` | snow where `s` is 1; the biome's rock colour on faces steeper than 0.5 |

### 2.3 Terrain shader (`terrainMesh.ts`): what the city needs

**Without the shader changes** (proposal 12 P2-h), the vertex colours above carry the whole look. With them:

| Effect | How | Numbers | Presets |
|---|---|---|---|
| **Snow sheen** | `whiteness = smoothstep(0.72, 0.82, min(r, g, b))` of the vertex colour; `roughness = mix(0.95, 0.6, whiteness)`, and `0.3` where the colour is bluer than it is red by 0.08 (ice). No new attribute. | snow 0.6, ice 0.3 | all |
| **Snow glints** ("diamond dust" on the ground) | On a world grid of 0.17 m: `g = step(0.9965, hash(cell)) · pow(max(dot(reflect(−V, N + 0.35·hashDir(cell)), sunDir), 0), 40)`. Emissive `g · 6.0 · sunI/4 · sunVisible · smoothstep(80, 15, dist) · whiteness`. | radiance up to 6: passes bloom as pin-pricks | Medium and up |
| **Cloud skirt** | Below y 76 the terrain fades into the cloud deck's colour. Cliffs dissolve into the sea of cloud, with no hard line. | `mix(col, mix(cloudShade, cloudLit, 0.55), smoothstep(76, 60, worldY))` | all |
| **Alpenglow** | `k = max(0, 1 − abs(elevDeg − 1.5)/4.5)`, from 0 at −3° and +6° to 1 at +1.5°. Add emissive `alpenglow · 0.35 · k · smoothstep(500, 800, worldY) · max(0, dot(N, normalize(vec3(sunDir.x, 0.25, sunDir.z))))`. | colour `#ff8a7a` | all |
| **Valley shade** | The shared lights chunk (12 P2-g). | | all |

### 2.4 Road surface, verges and barriers

- **Asphalt:** unchanged (`vec3(0.078, 0.078, 0.082)`), on both routes.
- **Verges:**
  - Below y 240 they keep the shared dirt verge, coloured `#6f6252`.
  - Above y 240 (the Stairs' top, the Sky Ledge, the arête and the col) the verge is packed snow, `#cfd8e0`.
  - It needs the road distance passed to `paint()`, or a `GroundStyle.verge?: { colour, above }` (12 P3-p). *Fallback:* the shared verge everywhere.
- **Snow dusting on the road** (12 P3-p, optional): a road uniform `uSnowDust` (0–1).
  - It draws streaks along the wind: `streak = smoothstep(0.55, 0.8, noise(worldPos.xz · vec2(0.08, 0.6) rotated to the wind))`.
  - It mixes the road toward `#d9e1e8` by `streak · uSnowDust · 0.55`.
  - `uSnowDust` is 0.25 above y 240 on dry events and 0.6 in snow events.
- **Barriers** (`kit.barriers`, the new kinds LAYOUT asks for):

  | Kind | colour | cap | Notes |
  |---|---|---|---|
  | `stone` | `#7a756e` | | |
  | `snow` | `#6e6a64` | `#e2e8ee` | `kit.snowPoles: true`: marker poles banded `#e0622a` and `#1c1c1c` every 0.5 m |
  | `ice` (tunnel) | `#a8d8e6` | `#e8f6fa` | emissive `#1a6a80` × 0.25 inside the cathedral |
  | `wood` (gantries, stands) | `#7a5a3a` | | |

## 3. Vegetation and scatter

### 3.1 The six kinds

These are the `kit.scenery.kinds`, each built from three.js primitives with vertex colours. A kind's detailed and simple meshes share one material, the shared scenery material.

| Kind | What it is | Detailed mesh (LOD 0) | Simple mesh (LOD 1) | Triangles, *measured* | Radius at scale 1 | Colours | Sway | Casts shadow |
|---|---|---|---|---|---|---|---|---|
| `juniper` | dwarf juniper mat, 0.35–0.8 m tall | `IcosahedronGeometry(1, 1)` scaled (1, 0.38, 0.85), plus `Icosahedron(0.6, 0)` at (0.6, 0.15, 0.2) scaled (1, 0.45, 1); vertices jittered 8 % | `Icosahedron(1, 0)` scaled (1, 0.4, 0.85) | 100 / 20 | 1.4 | bottom `#3e5446` to top `#5b7058` | 0.15 | no |
| `rhodo` | dwarf rhododendron in flower | `Icosahedron(0.6, 1)` (leaves), plus two `Icosahedron(0.4, 0)` flower clusters on top | `Icosahedron(0.7, 0)` | 120 / 20 | 1.0 | leaves `#3f4f34` to `#56663f`; clusters `#e08aa8` | 0.2 | no |
| `tussock` | bunch grass | 9 open `ConeGeometry(0.05, 0.7, 3)` blades leaning out 10–30°, plus a base `Cone(0.35, 0.3, 6)` | `Cone(0.45, 0.6, 5)` | 33 / 5 | 0.5 | base `#6b5f3e`, blades `#8a7a4e` to tips `#c8b27a` | 1.0 | no |
| `boulder` | granite boulder | `Icosahedron(1, 1)` scaled (1, 0.7, 0.9), jittered 18 %, sunk 28 % | `Icosahedron(1, 0)` | 80 / 20 | 1.6 | `#5f5c59`; underside `#3f3d3c`; lichen `#b8742e` on every 13th vertex | 0 | yes |
| `serac` | ice block (the 40 hero pinnacles in LANDMARKS' Pinnacle Slalom reuse it) | `CylinderGeometry(0.9, 1.15, 3, 5, 2)`, top ring tilted 20° and jittered, plus a `Box(1, 1.2, 0.9)` slab leaning on it | `Cylinder(0.9, 1.15, 3, 5, 1, open)` | 42 / 10 | 1.6 | base `#5fa9c6`, body `#a9d6e6`, top `#e8f4f8`; gloss 0.8 (12 P2-i) | 0 | yes |
| `snowrock` | outcrop half buried in snow | `Icosahedron(1, 1)` scaled (1.3, 0.55, 1.1), jittered 15 % | `Icosahedron(1, 0)` | 80 / 20 | 2.0 | rock `#4e4b4a`; vertices with `ny > 0.45` take `#e2e8ee` | 0 | yes |

**Scales** (`pick` returns `{ kind, scale, stretch, tint }`):

| Kind | Scale | Stretch | Far band |
|---|---|---|---|
| `juniper` | 0.7–1.5 | 0.8–1.1 | |
| `rhodo` | 0.6–1.3 | 0.9–1.3 | |
| `tussock` | 0.6–1.4 | 0.85–1.3 | |
| `boulder` | 0.45–1.85 | 0.85–1.2 | 1.2–2.6 |
| `serac` | 0.8–2.6 | 0.9–1.6 | blocks 2.4–12 m tall |
| `snowrock` | 0.6–2.2 | 0.8–1.1 | 1.2–3.0 |

**Instance tint:** the shared per-instance variation. `serac` uses only its blue channel term, so ice never turns green.

**TV bands** (`[r, y0, y1]`, multiplied by scale), as blockers for the TV camera:

| Kind | Bands |
|---|---|
| `boulder` | `[[1.3, 0, 1.4]]` |
| `serac` | `[[1.2, 0, 3.2]]` |
| `snowrock` | `[[1.6, 0, 1.2]]` |
| the three small kinds | none |

### 3.2 Where they grow (`pick`)

**The weights are in `atmo/scatter.ts`'s `pick()`, ready to paste.** Every biome holds two or three kinds at most, so a cell rarely carries more than three InstancedMeshes.

Two inputs feed the weights:
- `patch = noise(x, z, 0.012)` and `clump = noise(x + 517, z − 233, 0.02)`, both mapped to 0..1;
- `rocky = smoothstep(0.25, 0.6, slope)`, plus 0.35 on rocky noise patches.

| Biome | Weights (the rest of the total is `none`) |
|---|---|
| `pasture` | tussock 0.7; juniper `0.3·smoothstep(0.35, 0.7, patch) + 0.05`; rhodo `0.6·smoothstep(0.7, 0.88, clump)` (in clumps); boulder `0.08 + 0.25·rocky`; none 1.2 |
| `moraine` | boulder `0.2 + 0.3·rocky`; tussock `0.14·patch` south of z −1150; none 1.6 |
| `tarn` | tussock 0.4; boulder 0.2; none 1.0. Nothing below water + 0.6. |
| `glacier` | serac `0.15 + 0.3·smoothstep(0.6, 0.85, patch)`; snowrock 0.1; none 1.6 |
| `icefall` | serac 1.2; none 0.6 (dense) |
| `crevasse` | serac 0.45; none 1.0 |
| `icecap` | serac 0.15; snowrock 0.12; none 1.6 |
| `snow` | snowrock `0.22 + 0.25·rocky`; none 1.6 |
| `rock` | boulder `0.2 + 0.25·rocky`; none 1.6 |
| `rift` | snowrock 0.25; serac 0.08; none 1.4 |

**Rules applied after the weights:**
- **Above y 260–330** (`smoothstep`), boulders turn into snowrocks, and the small kinds fade out.
- **On slopes over 0.8,** there are no small kinds, and seracs are cut to 40 %.
- **Far band** (`roadDist > 150`): no small kinds, boulders and snowrocks × 0.6, and none + 0.4. They are invisible past 150 m, and dropping them keeps far cells to one or two kinds.
- **Clearance** is the shared one: 4 m from the corridor plus 0.5 m, and 4.6 m from glide lines.
- **Nothing inside LANDMARKS' kit footprints** (`propBlocks`).
- **Base camp's tent rectangle** (x 215–330, z −1150 to −820) keeps only boulders at a third of the weight.

### 3.3 Cost (*measured*, `atmo/scatter.ts`)

**Items placed**, near + far band:

| Route, preset | Items | juniper | rhodo | tussock | boulder | serac | snowrock |
|---|---|---|---|---|---|---|---|
| windhorse, Low | 3,815 | 185 | 60 | 698 | 1,124 + 537 | 279 + 70 | 234 + 628 |
| windhorse, Medium | 6,441 | 342 | 103 | 1,230 | 1,806 + 922 | 462 + 124 | 412 + 1,040 |
| windhorse, High and Ultra | 8,630 | 454 | 142 | 1,623 | 2,404 + 1,274 | 619 + 167 | 562 + 1,385 |
| basecamp, Medium | 2,516 | 75 | 26 | 528 | 801 + 385 | 25 + 88 | 10 + 578 |
| basecamp, High and Ultra | 3,392 | | | | | | |

**InstancedMeshes in the race camera's view** (one per kind per cell, a 91.5° frustum) and **triangles by LOD**:

| View | Low | Medium | High | Ultra |
|---|---|---|---|---|
| windhorse grid | 37 / 26k | **63 / 73k** | 75 / 121k | 88 / 149k |
| windhorse, base camp straight | 23 / 9k | 43 / 28k | 56 / 52k | 78 / 68k |
| windhorse, glacier run | 27 / 10k | 54 / 33k | 69 / 59k | 86 / 81k |
| windhorse, Sky Gate lip | 25 / 13k | 34 / 44k | 39 / 73k | 41 / 81k |
| basecamp start line | 24 / 12k | 44 / 33k | 49 / 57k | 56 / 61k |
| basecamp Tarn Gate | 24 / 9k | 57 / 35k | 63 / 66k | 69 / 98k |
| basecamp Mani Sweep | 28 / 18k | 46 / 44k | 59 / 75k | 69 / 87k |

Shadow caster sets add 1–3 more.

**Calibration** (`atmo/calib.ts`): the same counter run on the game's own routes on Medium gives:
- Corniche 78–103 InstancedMeshes and 177–258k triangles;
- Greywater 85–97 and 223–268k;
- Halvard 52–83 and 117–203k.

The counter overestimates the real playtest, since frustum culling is tighter. Relative to the routes that already hold 190–200 draw calls, **Everest's scenery costs about 35 % fewer instanced draws and about 70 % fewer triangles**. That headroom goes to LANDMARKS' kits, the cave shell and the flags.

*If the grid is still over budget:* drop `rhodo` from the far half of the pasture (−3 draws), then merge `juniper` into `tussock` cells north of the gompa (−4).

## 4. Water

### 4.1 The tarn (`land.waters`)

```ts
{ id: 'everest-tarn', kind: 'tarn', level: 112,
  ellipses: [ { x: -200, z: -1000, rx: 120, rz: 170 },     // LAYOUT's bowl
              { x: -95, z: -950, rx: 108, rz: 32 } ],      // the bay, east to x ≈ 13 under the circuit
  colour: '#2fa3b0', calm: 0.75 }
```

- **Colour:** glacial milk-turquoise `#2fa3b0`, deep `#0f5a6a`.
- **`CityWater`:** `{ colour: '#2fa3b0', deep: '#0f5a6a', wind: 0.25, calm: 0.7, roughness: 0.08 }`. The city has no sea, so this style serves the tarn.
- **Reflections** come from the env map. The env copy of the backdrop (5.3) puts the Lantern upside down in the bay on the Tarn Gate glide.
- **Calm by event:**
  - dawn 0.9: a mirror;
  - afternoon and drift 0.55: wind ripples;
  - night 0.95: stars and the moon in it.

  The `calm` key isn't time-based today. Set it per event in the art extra, or leave it at 0.75.

### 4.2 The ice sheet (art extra `everest-ice`)

- **Where:** the west half of the tarn, frozen. A flat mesh at y 112.04 inside the bowl ellipse, where `x < −200 + 18·sin(z·0.02) + 10·noise(x, z, 0.03)`. That gives a ragged edge, with open water east of it and in the bay.
- **Material:**
  - base `#cfe6ee`, roughness 0.22, metalness 0;
  - a canvas-drawn crack atlas, 512², with dark turquoise cracks `#3f9fb8` and white pressure ridges `#f2f8fb`;
  - a 2.5 m rim of white rime `#e8f1f5` along the open-water edge.
- **Cost:** 1 draw, about 600 triangles (the edge strip plus a fan).
- **Night:** the cracks catch the moon, with specular only.

### 4.3 Meltwater

LAYOUT calls for "a decal and particles only".
- **The stream:** add it to the tarn's water mesh as a river line, so it costs no extra draw: `line: [[-55, -1395], [-80, -1300], [-120, -1220], [-150, -1160]]`, `half: 2.2`, colour `#6cc0c8`, calm 0.15 (fast). It needs a 0.6–1 m channel in LAYOUT's terrain (12, LAYOUT-4). *Fallback:* a flat decal strip with scrolling normals 0.05 m above the ground.
- **The ice portal:** 6 drip particles from the snout's portal and a small mist puff, in the points system (8).

### 4.4 The cloud deck: the "sea" (art extra `everest-cloud-deck`, `land.seaLevel: null`)

**Mesh:** one quad, 24 × 24 km, centred at (150, −1500), at y 60 (`CLOUD_Y`). It is opaque and writes depth, so it hides everything below 60 m. Draw it after the terrain.

**Shader** (custom, or `MeshBasicMaterial` with `onBeforeCompile`):
- **Clouds:** `n = fbm(p.xz)` from the shared noise texture (`uNoise`). Its octaves have frequencies 0.0012, 0.0031 and 0.0079 per metre, with amplitudes 0.6, 0.28 and 0.12. The tops drift with the wind aloft, toward 070, at 6 m/s.
- **Octaves by preset:** Low 1, Medium 2, High and Ultra 3.
- **Fake relief:** `N = normalize(vec3(−∂n/∂x·120, 1, −∂n/∂z·120))`. Low uses a flat normal.
- **Colour:**
  - `lit = clamp(dot(N, sunDir)·0.6 + 0.4, 0, 1)`
  - `c = mix(cloudShade, cloudLit, lit) · (0.55 + 0.45·sunVisible) · 0.85`
  - The 0.85 keeps day tops under the bloom threshold.
- **Gaps** where `n < 0.18`: darken by 0.6, to suggest depth.
- **Forward scatter:** `+ fogSun · pow(max(dot(V, sunDir), 0), 8) · 0.35`, so the sea glows gold toward a low sun.
- **Far fade:** `mix(c, horizonColour, smoothstep(2500, 11000, dist))`, where `horizonColour` is the sky's horizon and `fogSun` mixed by sun side. It meets the dome's below-horizon band (`sky.ts` line 38) with no seam.
- **Fog** applies as usual.

**Colours by time** come from the `cloudLit` / `cloudShade` keys, so it needs no extra field:

| Time | cloudLit | cloudShade |
|---|---|---|
| noon | `#ffffff` | `#98aaca` |
| golden | `#ffd6a4` | `#7a78a2` |
| sunset | `#ffa070` | `#573a62` |
| dusk | `#c45e8c` | `#221a3e` |
| night | `#34407a` | `#070a1a` |

**Rules:**
- The game's "below 0 is water" rules (splash, respawn) are off for this city. That's LAYOUT §3; LAYOUT §6 has the auto-respawn.
- The backdrop's foot sinks below the deck, and the deck's real depth hides it.

### 4.5 Glacier ice on kits (shared with LANDMARKS)

One ice material for the snout's 22 m cliff, the ice portal and the pinnacles:
- **Colour:** vertex gradient from `#3f9fc0` at the base to `#bfe4ef`, and `#f2f8fb` on top faces.
- **Surface:** roughness 0.22, metalness 0.
- **Fake subsurface:** emissive `#0c3a48` × 0.35, plus `#2aa8c8` × 0.25 · `pow(1 − abs(dot(N, V)), 3)` at grazing angles.

### 4.6 The Blue Cathedral's ice (the light comes from the ice; LANDMARKS builds the shell)

- **Emissive strata atlas:** 1024 × 256 canvas, tiled every 24 m along the cave.
  - The base ice is `#7fd8e8` at radiance 0.45–0.6 (linear, before exposure).
  - Bright seams are `#c8f6ff` at 1.3, over the bloom threshold of 1.10, so they glow softly.
  - Deep cracks are `#0f5a7a`.
  - Trapped air bubbles are dots at 0.9.
- **The bore** (s 3254–3324) is rock, `#2a2826` with wet sheen at roughness 0.4. Light comes from two expedition rope lights along the walls at 1 m height: emissive strips `#9fe8ff` at 2.2 radiance, continuous, merged into the shell (0 extra draws).

## 5. Sky and fog

### 5.1 Keys (`city.sky.keys`)

These tints merge with `cityKeys()`. **Two new hours are inserted:** 6.05 (first light, sun at −2°) and 19.25 (afterglow, sun at −2°). These are the alpenglow moments, and the shared keys pass straight through them.

`atmo/palette.ts` merges them exactly as DESIGN.md describes `cityKeys`, and `atmo/palette.png` shows every row, with swatches and the sky gradient toward and away from the sun.

**Night values, shared by hours 0, 20.6 and 24:**
- zenith `#01030b`, horizon `#121a3e` (20.6: `#141c42`), away `#0b1230`, ground `#111830`;
- env 0.42, fog `#0d1434`, fogSun `#141c44`, fogD 0.00022, exp 1.3;
- cloudLit `#34407a`, cloudShade `#070a1a`;
- bloom 1.0, tint `#c2ceff`, sat 1.04, con 1.08, lift 0.012, glow 0.15;
- stars: 1 at 0 and 24, 0.95 at 20.6.

**Colours by key** (blank cells keep the shared value):

| Key | Mood | zenith | horizon | away | ground | sun | fog / fogSun | cloudLit / cloudShade | tint |
|---|---|---|---|---|---|---|---|---|---|
| 0 / 24 night | black sky, dense stars, moonlit snow | night values | | | | | | | |
| 4.6 pre-dawn | navy; the east starts to pale | `#040820` | `#26305e` | `#121a3c` | `#141a30` | | `#121a40` / `#1e2650` | `#3a4278` / `#0a0e22` | |
| 5.6 twilight | salmon band, violet Earth's shadow | `#1b2560` | `#ef8f86` | `#4c4a86` | `#2a2a44` | `#ff9f8a` | `#575a8a` / `#d98e98` | `#ffb0a4` / `#3e3666` | `#ffe2e6` |
| **6.05 first light** (new) | peaks pink, valley blue | `#26357a` | `#ffa070` | `#8a6aa0` | `#34304a` | `#ff8f6e` | `#7e74a2` / `#f2a08a` | `#ffc0a0` / `#5a4a78` | `#ffe8e2` |
| 6.4 sunrise | gold on the faces | `#3557a8` | `#ffbe86` | `#a7a8d4` | `#4a4658` | `#ffb47e` | `#a6abcc` / `#f6b994` | `#ffdcbc` / `#6e6898` | |
| 8.5 morning | cobalt and white | `#1d5ac6` | `#d9e8f5` | `#a6c4ea` | `#5c6474` | `#fff3e0` | `#b3c9e4` / `#eee8de` | / `#93a5c4` | `#fafbff` |
| 12.5 noon | deepest cobalt, hard light | `#1149c4` | `#cde2f5` | `#9fc0ea` | `#626b7a` | `#fff9f0` | `#b0c8e6` / `#d9e7f4` | / `#98aaca` | `#f6f9ff` |
| 16.2 afternoon | warming | `#1752be` | `#e6dccb` | `#a3bee4` | `#5e626e` | `#ffe8c6` | `#acc2de` / `#ecdcc6` | `#fff4e4` / `#9698b6` | `#fffaf2` |
| 17.9 golden | gold plume, blue shade | `#1d4ca6` | `#ffbb74` | `#9db2d8` | `#4e4c58` | `#ffc47e` | `#9aaed0` / `#f7b57e` | `#ffd6a4` / `#7a78a2` | `#fff0de` |
| 18.9 sunset | orange sea, Belt of Venus | `#1c2c70` | `#ff7c46` | `#b68fb8` | `#3e3040` | `#ff8a4e` | `#977aa0` / `#ff8e5c` | `#ffa070` / `#573a62` | `#ffe4d6` |
| **19.25 afterglow** (new) | rose peaks over a violet sea | `#18225e` | `#f06a62` | `#7a5a92` | `#2e2638` | `#ff6c5a` | `#5e4c7e` / `#d0607a` | `#e87a8e` / `#3a2852` | `#f6dae6` |
| 19.6 dusk | magenta, first stars, lamps on | `#121a4a` | `#c25270` | `#3c3a72` | `#1c1a30` | `#ff6a5a` | `#30325e` / `#974866` | `#c45e8c` / `#221a3e` | `#ead2ee` |
| 20.6 night | as 0 | night values | | | | | | | |

**Numbers by key** (blank cells keep the shared value):

| Key | sunI | env | fogD | exp | stars | lights | bloom | sat | con | lift | glow |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 4.6 | | 0.42 | 0.00022 | 1.25 | 0.95 | | 1.0 | | | | |
| 5.6 | 0.7 | 0.5 | 0.0002 | 1.15 | 0.3 | 0.75 | 0.9 | 1.14 | 1.08 | 0.012 | 1.0 |
| 6.05 | 1.1 | 0.55 | 0.0002 | 1.1 | 0.08 | 0.55 | 0.8 | 1.16 | 1.08 | 0.01 | 1.3 |
| 6.4 | 2.2 | 0.6 | 0.00018 | 1.02 | | 0.3 | 0.6 | 1.12 | 1.08 | 0.004 | 1.1 |
| 8.5 | 3.8 | 0.7 | 0.00015 | 0.95 | | | 0.42 | 1.08 | 1.1 | | 0.45 |
| 12.5 | | 0.7 | 0.00013 | 0.92 | | | 0.38 | 1.07 | 1.12 | | 0.3 |
| 16.2 | | 0.68 | 0.00015 | 0.95 | | | 0.45 | 1.1 | 1.1 | | 0.6 |
| 17.9 | | 0.62 | 0.00018 | 0.98 | | 0.15 | 0.7 | | 1.1 | | |
| 18.9 | 2.3 | 0.55 | 0.00022 | 1.06 | | 0.5 | 0.95 | 1.18 | | 0.006 | 1.6 |
| 19.25 | 1.0 | 0.5 | 0.00024 | 1.12 | 0.15 | 0.75 | 1.0 | 1.16 | 1.08 | 0.008 | 1.3 |
| 19.6 | 0.5 | 0.45 | 0.00025 | 1.2 | 0.45 | 0.9 | 1.05 | 1.12 | 1.08 | | 0.9 |

Notes:
- `fogScale` stays 1: the fog densities are written into the keys.
- `lamp` is `'#ffb24a'`, butter-lamp amber (9).
- **`ground`** is lighter than the shared keys by day (`#626b7a` against `#3d3d3a`). It is the env map's lower half, so it gives every car and kit the bounce from snow and cloud that makes alpine light. It also matches the cloud sea under the horizon.
- **`env`** is lower by day (0.7 against 0.9). The thin air's sky is darker, so shadows are deeper and bluer.

### 5.2 Sun and moon by event (*measured*, `atmo/sun.ts`, `out-sun.txt`)

| Event | Hours | sunYaw | Sun or moon (elevation, bearing) | Car in valley shade | Sun at −3° to +6° (alpenglow) |
|---|---|---|---|---|---|
| Base Camp Dawn | 5.9 → 7.1 | −0.35 (keep) | sun −4.0° at 066 → +11.8° at 083; never clears the 31–36° east wall | 100 % | 56 % (laps 1–2) |
| Windhorse Ascent | 17.3 → 18.6 | **+0.31** (LAYOUT: 0) | 23.1° at 263 → 6.6° at 281; Sky Gate 9.2° at **278** | 85 %; **sunlit from the Sky Gate flight to the finish** | 0 % (golden) |
| (LAYOUT's yaw 0, for comparison) | | 0 | Sky Gate 9.2° at 260: behind a ridge 22–30° high along the whole ledge | 93 %; the sun never reaches the car | |
| The Blue Cathedral | 12.0 → 12.6 | 0 | 53.8° at 171 → 54.4° at 179 | 12 % (the cave) | 0 |
| Yak Bends Drift | 14.8 → 15.6 | 0 | 47.1° at 210 → 41.0° at 221 | 0 % | 0 |
| Last Light on the Roof | 18.4 → 19.1 | 0 (keep) | 9.2° at 260 → 0° at 270, over the open cloud sea from the col (horizon 0°) | 88 % | 63 % |
| Starlight Ascent | 21.2 → 22.0 | **−1.53** (LAYOUT: 0) | moon fixed at 20.1°, bearing **205**, behind the driver; lights the summit's SW face (0.31–0.43) | night | |
| (LAYOUT's yaw 0) | | 0 | moon at 293, behind the grid's 38.6° west wall; it lights the north face only (0.08) | | |

**Why the two yaw changes:**
- **Windhorse Ascent:** the Sky Ledge sees west only through a window at bearings 270–285, where the horizon is 0–3° (`out-window.txt`).
  - At yaw 0, the sun at the Sky Gate (bearing 260) is behind rock 22–30° high.
  - At +0.31 it sits in the window, 9° up, on the left over the cloud sea. That is exactly LAYOUT's picture.
  - The car flies out of the cave's shade into the sun.
- **Starlight Ascent:** at −1.53 the moon lights the faces the driver looks at, from behind-left. The north stays dark for the Milky Way.

**Moonlight:** the shared night light follows the moon with colour (0.55, 0.65, 1.0) at intensity `0.35 + 0.15·stars`. Everest asks for `CitySky.moon = { colour: '#a3bbff', intensity: 0.65 }` (12 P1-e), because moonlit snow is the night look.

### 5.3 Fog, the far plane and the backdrop

**Fog:** the shared FogExp2 with its height term, using the key densities above (*measured*, `out-palette.txt`).

| Where | Hour | 1 km | 3 km | 6 km |
|---|---|---|---|---|
| Valley floor (y 120) | noon | 1 % | 8 % | 28 % |
| Valley floor (y 120) | golden | 2 % | 14 % | 46 % |
| Valley floor (y 120) | night | 3 % | 21 % | 60 % |
| Summit (y 1,200) | noon | | | 17 % |
| Summit (y 1,200) | golden | | | 30 % |
| Summit (y 1,200) | night | | | 41 % |
| Shared keys, valley floor | noon | 8 % | 53 % | 95 % |

The shared keys would fog the summit out completely.

**The massif and the Lantern are a backdrop**, answering LAYOUT §6 item 6. Medium's far plane is 3,600 m, and the summit is 6.0 km from the grid, so on Medium it is not drawn at all today. I propose a backdrop kind **`'massif'`** (12 P1-b):

```ts
backdrop: { kind: 'massif',
  footprints: [ { x0: -2700, z0: -7600, x1: 3300, z1: -3900, step: 40 },   // summit, the Wall, the West Spire
                { x0: -400,  z0: 2600,  x1: 1600, z1: 4400,  step: 30 } ], // the Lantern
  snowline: 420, alpenglow: '#ff8a7a', haze: 'fog' }
```

- **Mesh:** a grid of `Land.height` over each footprint, merged into one mesh. On Medium and High that is about 35k triangles.
  - Low doubles the step (about 9k triangles); Ultra uses 0.7 × the step (about 70k).
  - Vertices below y 58 are clamped to 58; the cloud deck covers them.
- **Drawn like Japan's backdrop:** `gl_Position.z = w`, `renderOrder −9`, never clipped. A copy goes in the env scene, so the tarn reflects it.
- **The far terrain ring skips its chunks** whose centres fall inside a footprint, so the massif isn't drawn twice. The nearest footprint edge, z −3900, is 620 m north of the Roof Col. Only the cloud deck lies between.
- **Colour:**
  - snow `#dfe6ec` where `y > 420 + 60·noise` and `ny > 0.55`;
  - black granite `#3f3d3c` on steep faces;
  - the pale band `#b8a77c` across the summit pyramid at y 980–1030;
  - granite `#575350` below 420, with snow in the gullies.
- **Light:** Lambert plus a rim from the sun.
  - Alpenglow `#ff8a7a` uses the same k curve as the terrain (2.3).
  - At night it is moonlit by the engine's moon direction.
- **Haze:** `haze: 'fog'` means the scene's own fog formula by true distance and height, not Japan's base/top mix, so the far ring's edge (where it still exists) meets it without a seam.
  - Visibility is `1 − smoothstep(0.5, 0.95, cloudCover)`, as Japan's. Yak Bends Drift's snow cloud (0.6–0.75) leaves the summit ghostly at about 50 %.
- *Fallback,* if the lead doesn't take the new kind: a per-city far plane (`CityDef.far = 7500`) on every preset. The far ring draws the massif, coarsely: 32–64 m facets on the summit's ridges at 5–6 km.

### 5.4 The horizon

- **Every horizon is the cloud deck** (4.4).
- Below the true horizon, the dome mixes haze and fog colour, then `ground` (`sky.ts` line 38). Everest's `ground` keys are cloud-sea colours, so the band between the deck's far edge (−1.5° from the Roof Col) and the horizon reads as more cloud.
- **Optional Belt of Venus** (12 P3-l): a `CitySky.belt = { colour: '#d9a0b8', low: 0.03, high: 0.16 }` band on the side away from the sun, at sun elevations from −4° to +3°. It sits over a darker Earth's-shadow band (`away` × 0.7 below `low`). *Without it,* the pink `away` keys at 18.9 and 6.05 carry the effect.

### 5.5 Alpenglow

One colour, `'#ff8a7a'` (`CitySky.alpenglow`), on three things: the backdrop, the terrain above y 500 (2.3), and the plume.

| Event | When it shows |
|---|---|
| Base Camp Dawn | 56 % of the race: hours 5.97–6.65, laps 1 and 2 |
| Last Light on the Roof | its last 63 % |
| Windhorse Ascent | never (the sun is still 6.6° up at its end); the golden `sun` colour carries it |

### 5.6 The summit plume (art extra `everest-plume`)

- **Geometry:** two crossed ribbons, one vertical and one tilted 35°.
  - They start at the summit (−80, 1185, −6000) and run toward bearing 100 for 2,200 m.
  - The width grows from 60 m to 620 m, the ribbon sags 160 m along its length, and it twists 15°.
- **Segments:** Low 16 × 4, Medium and High 24 × 6, Ultra 32 × 8.
- **Shader:**
  - alpha = `fbm(uv · (6, 1.6) − (t·0.09, 0)) · sin(π·v) · pow(1 − u, 0.7) · smoothstep(0, 0.03, u)`, so the jet-stream texture races along it;
  - colour = `mix(cloudShade, cloudLit, 0.5 + 0.5·dot(sunDir, side))`, plus forward scatter `fogSun · pow(dot(V, sunDir), 6) · 0.5`, plus alpenglow;
  - the backdrop's haze.
- **Drawing:** transparent, `depthWrite: false`, at far depth like the backdrop, `renderOrder −8`.
- **Visibility:** it fades out as cloud cover passes 0.6.
- **Cost:** 1 draw, under 1k triangles.

### 5.7 Stars, Milky Way and moon (`CitySky.night`, 12 P2-j)

- **Star density:** `step(0.955, hash)` instead of 0.965, about 30 % more stars. Twinkle is halved: thin, dry air.
- **Milky Way:** a great circle with pole `(0.087, 0.866, 0.492)`.
  - It rises from the horizon at bearing 080, peaks 30° up at bearing **350, straight over the summit** (seen at 352° from the grid), and sets at 260.
  - `band = exp(−dot(dir, pole)² · 40)`.
  - It adds `band · 0.035 · vec3(0.75, 0.8, 1.0) · stars · (0.6 + 0.4·noise(dir·8))`, with dark dust lanes where the noise is under 0.35.
  - Star density rises in the band: `step(0.965 − 0.025·band, hash)`.
- **Moon:** the shared disc. With yaw −1.53 it is behind the driver and seen in the TV and replay cameras.
- *Fallback:* the shared stars, which are already good at stars 1.

### 5.8 Bloom and exposure

**The problem** (*measured*, `out-palette.txt`): bloom's luminance threshold, 0.82, reads the linear scene before exposure.
- At noon, flat snow is about 1.10 and sun-facing snow about 1.28.
- So with the shared threshold, every snowfield blooms into milk.

**The fix** (12 P1-c): `CitySky.bloomThreshold = 1.10` (the shared value is 0.82).
- Snow then stays below it, and sun-facing faces bloom softly.
- The sun disc, glints, the cave's seams, lamps and tents glow.

**Belt and braces,** included in the keys above:
- day `bloom` keys 0.38–0.45 (shared: 0.55–0.65);
- day `exp` 0.92–0.95, which keeps snow at about 235/255 after ACES (sun-facing at about 240);
- snow albedo `#dfe6ec`, not the shared `#e9eef2`.

*Fallback without the threshold:* the same keys. Noon snow still blooms a little.

## 6. Palettes and event recipes

The weather keys use the proposed `snow` and `wind` fields (7.1). Omitted fields are 0.

**Base Camp Dawn** (opener):
- **Settings:**
  - circuit, 3 laps, 5.9 → 7.1, sunYaw −0.35, `baseCloud` 0.15;
  - weather `[{ t: 0, wet: 0, rain: 0, cloud: 0.15, fog: 0.06, wind: 0.45 }, { t: 0.6, …, fog: 0.02, wind: 0.55 }, { t: 1, …, fog: 0, wind: 0.6 }]`;
  - wind toward 170 (the down-valley morning breeze), with spindrift on.
- **At GO (twilight):**
  - violet Earth's shadow over salmon; the last stars (0.25);
  - 80 tents glowing, lamp pools on the straight;
  - the summit's tip already pink: it is in the sun 6 km north, though the valley isn't.
- **25 % (6.2, sunrise):** the summit and the Wall turn gold and pink. The light line slides down the walls, from about 790 m to 460–615 m by the flag (`out-sun.txt`). The sun never clears the east wall, so the circuit races in blue shade under burning peaks.
- **Extras:**
  - mist banks in the valley mouth (south) that lift during the race;
  - incense smoke at the puja altar;
  - a dawn horn at 6.2.

**Windhorse Ascent** (headline):
- **Settings:**
  - sprint, 17.3 → 18.6, **sunYaw +0.31**, `baseCloud` 0.2;
  - weather `[{ t: 0, cloud: 0.2, wind: 0.35 }, { t: 0.8, cloud: 0.2, wind: 0.75 }, { t: 1, cloud: 0.2, wind: 0.6 }]`.
- **The start:** the grid sits in the shade of the 38° west wall; the summit and plume burn gold dead ahead.
- **The climb:** cool shade, gold on the upper walls and flags.
- **The cave:** turquoise.
- **The Sky Gate (hour 18.4):** the car flies from the shaded mouth into a low gold sun on the left, over a gold cloud sea, with the summit's SW face lit at 0.59.
- **The finish:** in the sun.

**The Blue Cathedral:**
- **Settings:** time trial, 12.0 → 12.6, yaw 0, `baseCloud` 0.1; weather `[{ t: 0, cloud: 0.1, wind: 0.3 }]`.
- **The look:** the hardest light of the city. Exposure goes from 0.92 outside to 1.12 inside over each 18 m fade (4.6, 7.4). The contrast at the portal and the mouth is the event.

**Yak Bends Drift:**
- **Settings:** circuit, 2 laps, 14.8 → 15.6, yaw 0, `baseCloud` 0.6.
- **Weather:**
  - `{ t: 0, wet: 0.15, cloud: 0.65, fog: 0.12, snow: 0.35, wind: 0.4 }`
  - `{ t: 0.5, wet: 0.3, cloud: 0.75, fog: 0.18, snow: 0.55, wind: 0.5 }`
  - `{ t: 1, wet: 0.25, cloud: 0.6, fog: 0.1, snow: 0.3, wind: 0.45 }`
- **The look:** soft, bright overcast with falling flakes. Grip falls to 0.92 at its worst. The summit fades to a ghost (backdrop visibility about 50 %). Snow streaks drift on the road (`uSnowDust` 0.6). The yaks steam.

**Last Light on the Roof:**
- **Settings:** sunset, 18.4 → 19.1, yaw 0, `baseCloud` 0.2; weather `[{ t: 0, cloud: 0.2, wind: 0.5 }]`.
- **The look:** a race against the shadow line. The car is in shade for 88 % of the run while the faces above turn rose (alpenglow 63 %). The sun meets the cloud sea at bearing 270 as the clock runs out. The finish catches the last light: the col's horizon at 270 is 0°.

**Starlight Ascent:**
- **Settings:** sprint, 21.2 → 22.0, **sunYaw −1.53**, `baseCloud` 0.05; weather `[{ t: 0, cloud: 0.05, wind: 0.25 }]`.
- **The look:**
  - the Milky Way arches over the summit, and the moonlit SW face glows silver;
  - lodges, the gompa's butter lamps and the tents burn amber;
  - a chain of 14 headlamps crawls up the icefall;
  - the Blue Cathedral pours turquoise light out of the mouth;
  - frost glints on the road at the lamp pools.

## 7. Weather

### 7.1 Snow

There is no rain particle system in the game today; rain only changes wetness, fog, cloud, audio and the career label. So LAYOUT's "the rain system with slow flakes" becomes a **new snow volume**, and an optional **`WeatherKey.snow?: number`** (0–1, default 0; 12 P1-d).

**What `snow` does:**

| Effect | Formula |
|---|---|
| fog | × (1 + 1.2·snow) |
| sun intensity | × (1 − 0.35·snow) |
| cloud cover | adds 0.5·snow |
| road dust | `uSnowDust` up to 0.6 |
| career label | ≥ 0.4 "Snow"; ≥ 0.1 "Light snow" |
| audio | the rain bed is never used; the wind bed takes the hush |

**The snow volume:** one draw of camera-attached points (or instanced quads).

| Setting | Value |
|---|---|
| Box | 60 × 30 × 60 m, wrapped round the camera |
| Count | Low 0; Medium 1,800; High 3,000; Ultra 4,500; all × snow |
| Fall speed | 0.9–1.4 m/s, plus the wind vector × 0.6 |
| Flutter | ±0.3 m/s at 0.7 Hz |
| Size | 3–6 cm, drawn as soft discs of 2–4 px |
| Colour | `#f4f8ff` at alpha 0.85, lit by `0.6·sunColor·sunI/4 + env·0.4` |
| Streaking | along the camera-relative velocity: over 120 km/h, flakes stretch up to 8 × into streaks |
| Inside the tunnel | off; the volume fades over 20 m at each end |

### 7.2 Wind and spindrift

`WeatherKey.wind?: number` (0–1, default 0; 12 P1-d). One shared wind for flags, spindrift, snow, the plume, grass sway and audio:

| Quantity | Formula |
|---|---|
| Direction (toward) | `mix(valleyDir, aloftDir, smoothstep(220, 300, camera y))`. `aloftDir` is bearing 070. `valleyDir` is 350 by day and 170 before 7 h and after 19.5 h. |
| Speed, m/s | `4 + 8·wind + 6·smoothstep(240, 300, camera y)`: the gale on the ledge and the col |
| Gust | `g(t) = 0.55 + 0.45·sin(t·0.37)·sin(t·0.13 + 1.9)` (0.1–1.0); flags, spindrift and audio all follow it |
| Flag flap | `sin(t·(6 + 6·g) + x·0.8 + phase) · (0.35 + 0.65·g)` (LANDMARKS' flag strings read it) |

**Spindrift** (Low: off, per LAYOUT):

| Effect | What it is | Count (Medium / High / Ultra) | Draws |
|---|---|---|---|
| **Ridge banners** | translucent ribbons 40–120 m long and 6–15 m tall, anchored on crests within 1.5 km of the route: the spur's saddle, the Stairs' rib, the arête and the east wall's rim. A scrolling noise alpha streams downwind at the wind speed; alpha × gust × wind. | 12 / 18 / 24 | 1 (merged strip mesh) |
| **Snow snakes** | ground streamers 8 × 1.2 m, lying 0.2 m above the ground, streaming across the road at 6 m/s in gust zones: base camp straight (sprint s 1016–1316), the glacier run (1426–1918), the arête (4042–4232) and the Roof Col | 40 / 60 / 80 | 1 (instanced) |

### 7.3 Mist and valley cloud

Japan's mist banks, reused at new places: low-resolution soft quads, built after the first frame. Medium, High and Ultra use 6 (one merged draw); Low none.

| Where | How many | Behaviour |
|---|---|---|
| The Sky Rift | 3 | rising slowly, 0.5 m/s (an updraft from the cloud sea); opacity 0.35 by day, 0.55 at dusk |
| The crevasse | 1 | low, opacity 0.3 |
| The valley mouth, south of the start | 2 | dawn only: opacity follows the event's `fog` key × 4, clamped to 0.6 |

### 7.4 The cave's own weather (`TunnelDef.light`, LAYOUT §6 item 3)

```ts
light: { sun: 0, env: 0.3, ambient: '#5fd0e0', ambientI: 0.6, fog: '#0f5866', fogD: 0.0055,
         exp: 1.12, bloom: 1.25, tint: '#d6f8ff', sat: 1.15, fade: 18 }
```

- `fade` is in metres, cross-faded at each end.
- **In the bore** (s 3254–3324), the fog colour is `#10181c` and `ambientI` 0.25. Only the rope lights and the glow ahead light it.
- **Ice crystals:** 300 points on Medium, drifting at 0.2 m/s and lit turquoise, glinting as the headlights pass (8).
- **Drips:** 40 streaks and drip sounds (10).

## 8. Particles and small life

Everything here is built after the first frame. The cost is for Medium; Low drops what LAYOUT says.

| Effect | Where | Behaviour | Low / Medium / High / Ultra | Draws |
|---|---|---|---|---|
| Snow | camera volume | 7.1 | 0 / 1,800 / 3,000 / 4,500 | 1 when snowing |
| Ridge banners and snow snakes | 7.2 | | off / 12 + 40 / 18 + 60 / 24 + 80 | 2 |
| **Points system** | ice crystals in the cathedral; climbers' headlamps on the icefall (night); glints on seracs and the ice portal; drips at the snout's portal | one points draw, built from static and animated sets | crystals 0 / 300 / 500 / 800; headlamps 8 / 14 / 14 / 20; glints 0 / 120 / 200 / 300; drips 0 / 6 / 6 / 6 | 1 |
| Choughs (yellow-billed alpine crows) | flocks wheeling over the gompa and base camp | instanced "V" birds, 4 triangles each, wing flap from an instance phase; flocks circle 30–80 m up on 60 m loops; 6–12 birds each | 0 / 18 / 30 / 48 | 1 (shared with the lammergeier) |
| Lammergeier (bearded vulture), 2.8 m wingspan | soaring over the Stairs and the icefall | 120–200 m above the road, circling 300 m loops, banking with the wind | 0 / 1 / 2 / 2 | (shared) |
| Incense smoke (juniper sang) | the gompa's courtyard burner (64, 20) and the puja altar at the mast (232, −1075) | the game's smoke system: colour `#d8d4cc`, rising 1.2 m/s, leaning downwind | 0 / 2 × 16 / 2 × 24 / 3 × 32 | (smoke system) |
| Yaks' breath | the yak pasture (150, −655) | one puff every 3–5 s per yak, while `lights > 0.3` (cold hours) or `snow > 0` | off / off / 24 yaks / 24 yaks | (smoke system) |
| Distant avalanche | the Wall's face, 4–6 km off | a soft billow sprite grows 0 → 400 m over 12 s, then fades; every 40–90 s by day; never near the road | off / off / on / on | 1 while active |
| Meltwater drips and mist | the snout's ice portal (−55, −1410) | part of the points system | | 0 |

**Small life not added:** no tumbleweeds, fireflies or leaves. At this altitude there is nothing to drop leaves; the rhododendron flowers stay on the bush.

## 9. Night lighting

`lights` goes from 0 by day to 1 at night (keys), and drives every light here. There is **no neon**. Signs are painted, never lit. Tea-house boards carry fictional names only: "Snow Lion Lodge", "Windhorse Tea House", "Juniper Lodge", "Blue Poppy Rest".

| Light | Where | Colour | Radiance × lights | Flicker |
|---|---|---|---|---|
| Butter lamps (flame quads plus glow sprites, 0.4 m) | the gompa's courtyard (2 rows of 40), the colonnade's bays, the mani wall's top every 6 m, the portal's shrine | `#ffb24a` | 2.4 | `0.85 + 0.1·sin(t·9.1 + ph) + 0.05·sin(t·23.7 + ph·3.1)` |
| Tea-house windows | 14 lodges | `#ffc27a` | 1.3 | none |
| Gompa windows and door | | `#ffb24a` | 1.6 | slow, 0.95–1.0 |
| Tents (emissive fabric) | base camp's 80 tents | orange `#ff8a2e` × 0.9, yellow `#ffcf4a` × 0.9; the lower 20 % of each panel darker | | `0.95 + 0.05·sin(t·1.3 + ph)` (a swaying lantern) |
| Mess dome | base camp | `#ffc070` | 1.2, plus 6 strings of 20 warm bulbs `#ffd9a0` at 2.0 | none |
| Climbers' headlamps | a chain on the icefall at (−40, −2230), r 160 | `#e8f2ff` | 3.0: they bloom as stars | each climbs 0.15 m/s and blinks off for 0.4 s at random as it turns |
| The cave's glow | an additive light cone out of the Sky Gate arch (30 × 23 m, facing 350), plus a soft spill on the snow outside | `#3fd0e6` | 0.6 by day, 1.6 at night | slow shimmer, 0.9–1.0 |
| Finish gantry floods | the Roof Col (LANDMARKS' gantry) | `#fff1d6` | 2.0 | none |
| Moonlight | | `#a3bbff` | intensity 0.65 (5.2) | |
| Road lamp pools (`lamp: '#ffb24a'`) | the zones below | the shared road-shader pools | | |

**`lampZones`** (at most 4 per route; `side` is 1 for right, −1 for left, 0 for both):

| Route | Zone | Spacing | Side | What stands there |
|---|---|---|---|---|
| `windhorse` | s 0–200 | 18 m | 0 | tea-house porch lanterns on poles: the village and the gompa |
| `windhorse` | s 1016–1316 | 24 m | 1 | the camp's lantern posts |
| `windhorse` | s 4180–4300 | 16 m | 0 | the finish |
| `basecamp` | s 1950–2117 and 0–200 | 24 m | 1 | the camp side of the start straight (approximate; check against the built `Track`) |

## 10. Soundscape

Sound stays muted in every test: headless runs use `--mute-audio`, and nothing starts before the first click.

**Beds** (`city.audio.beds`): `{ surf: 0, wind: 1.0 }`. There is no sea, and the wind is the voice of the city.

**Places** (`city.audio.place(routeId, s)`):

| Place | windhorse s | basecamp s (approximate; check against the built `Track`) | Synth layers (until baked) |
|---|---|---|---|
| `gompa` | 0–260 | | wind 0.06; flag flutter; prayer-wheel creak and bells every 2–6 s |
| `pasture` | 260–1000 | 1320–1950 | wind 0.07; yak bells (procedural FM, partials 1 : 2.76 : 5.4, 30 ms attack, 1.2 s decay) every 3–8 s near the pasture |
| `camp` | 1000–1420 | 1950–2117 and 0–330 | wind 0.08; tent fabric flapping (AM noise, bandpass 900 Hz at 6–10 Hz) × gust; flag flutter |
| `glacier` | 1420–2300 | 330–620 | wind 0.09; ice groans (noise sweeping 90–220 Hz over 1.5 s) every 8–20 s; rare sharp cracks (2.5 kHz noise burst, 40 ms) |
| `tarn` | | 620–1320 | wind 0.07; lapping (the surf bed at 0.06, lowpass 420) on the open half only |
| `icefall` | 2300–3254 | | wind 0.1; groans and cracks twice as often |
| `cave` | 3254–3660 | | wind 0.01; drips (sine pings 1.8–3.2 kHz, 25 ms decay, into a 1.8 s feedback reverb); a hum (48 Hz + 72 Hz sines at 0.015); the engine's reverb send × 2 |
| `ledge` | 3660–4042 | | wind 0.16 (gale) with gust swells; spindrift hiss |
| `col` | 4042 to the end | | wind 0.14; spindrift hiss; flag flutter at the gantry |

**Layer details:**
- **Wind:** the shared `NoiseBed`, lowpass 380 Hz. Its level is `0.06 + 0.10·smoothstep(150, 300, carY)`, times `(0.6 + 0.4·g(t))`.
- **Spindrift hiss:** bandpass 5,200 Hz, Q 0.7, at `0.03 · spindrift · gust`.
- **Flag flutter:** bandpass 1,400 Hz noise, amplitude-modulated at 9–14 Hz by gust, at 0.03 near flag zones.
- **Night:** the wind × 0.6, plus faint frost ticks (2–4 kHz pings at 0.01). No `amb_night`: crickets would be wrong at 5,000 m.
- **Snow:** no rain bed. The wind bed is lowpassed further, to 300 Hz: snow hushes.

**One-off events:**

| Sound | When | How |
|---|---|---|
| Dawn horn | Base Camp Dawn, once at hour 6.2, from the puja altar | two low brass voices, sawtooth 55 + 82.5 Hz through lowpass 600 Hz, a 6 s swell, level 0.05 |
| Avalanche rumble | with each distant avalanche (8) | lowpass noise at 120 Hz, a 10 s swell, level 0.08 |
| Bell stroke | the gompa, when the car passes the gate at s 0–40 | a procedural bell, partials 1 : 2.4 : 3.9 : 5.4, 4 s decay |

**Baked streams** (optional, made offline, about 300 kB each as 48 kbps mono Opus):
- `amb_ev_wind`: a high-altitude gale;
- `amb_ev_gompa`: bells, prayer wheels and flags, with no voices;
- `amb_ev_camp`: tent fabric and flags;
- `amb_ev_cave`: drips and hum.

Plus the shared `amb_crowd` and `amb_glide`. `city.audio.streams` lists them. Until they're baked, the synth layers above play.

## 11. Cost by quality preset

| Item | Low | Medium | High | Ultra | Draws (Medium) |
|---|---|---|---|---|---|
| Scenery density / distance (shared presets) | 0.45 / 380 m | 0.75 / 650 m | 1 / 850 m | 1.25 / 1,100 m | |
| Scenery InstancedMeshes in view (*measured*) | 23–37 | 34–63 | 39–75 | 41–88 | 34–63, plus 1–3 shadow sets |
| Scenery triangles in view (*measured*) | 9–26k | 28–73k | 52–121k | 61–149k | |
| Cloud deck | 1 octave, flat normal | 2 octaves | 3 | 3 | 1 |
| Backdrop (massif plus Lantern) | about 9k triangles | about 35k | 35k | about 70k | 1, plus 1 per env bake face |
| Plume | 16 × 4 | 24 × 6 | 24 × 6 | 32 × 8 | 1 |
| Tarn water plus meltwater; ice sheet | yes | yes | yes | yes | 2, when in view |
| Mist banks | off | 6 | 6 | 6 | 1 |
| Snow, when snowing | off | 1,800 | 3,000 | 4,500 | 1 |
| Spindrift banners / snakes | off | 12 / 40 | 18 / 60 | 24 / 80 | 2 |
| Points (crystals, headlamps, glints, drips) | headlamps only | 440 | 720 | 1,126 | 1 |
| Birds | off | 19 | 32 | 50 | 1 |
| Incense smoke and yak breath | off | 32 puffs | 48 + yaks | 96 + yaks | the smoke system's draw |
| Distant avalanche | off | off | on | on | 1 while active |
| Terrain: snow sheen, cloud skirt, alpenglow | on | on | on | on | 0 (shader) |
| Terrain: snow glints | off | on | on | on | 0 (shader) |
| Valley-shade march (CPU) | every 0.5 s | 0.25 s | 0.25 s | 0.15 s | 0 |
| Milky Way and stars | on | on | on | on | 0 (sky shader) |

**Medium, busiest view (the grid, clear):** the scenery's 63 instanced draws, plus 3 (deck, backdrop, plume), plus 5 (mist, two spindrift, points, birds), about 71.
- On the counter's scale, that is less than the scenery of Corniche (78–103) or Greywater (85–97) alone.
- LAYOUT's budget of 160–190 already counted the deck, backdrop and plume.

**Triangles:** scenery 73k, plus backdrop 35k, plus particles about 4k, about 112k of LAYOUT's 300–450k.

**CPU:** one valley-shade march is about 90 height samples (`d += max(15, 0.05·d)` out to 9 km). *Measured* at 2.76 µs per `naturalHeight` call, about 0.25 ms. On Medium that runs every 0.25 s.

**Download size:** 0 MB of new assets, since every texture is drawn on a canvas at load. The optional baked sounds are about 1.2 MB.

## 12. Changes proposed

### To the framework

Each item is an optional field whose default leaves the other cities unchanged. Priorities:
- **P1:** the city doesn't read right without it.
- **P2:** a strong upgrade to the look.
- **P3:** nice to have.

| # | Change | Prio | Fallback without it |
|---|---|---|---|
| P1-a | `seaLevel: null` honoured everywhere: no sea plane, no "below 0 is water" splash or respawn. Plus the cloud deck art extra (4.4). | P1 | none: LAYOUT needs it |
| P1-b | Backdrop kind `'massif'`: a heightfield from `Land.height` over footprints, haze `'fog'`, and the far terrain ring skipping chunks inside the footprints (5.3) | P1 | `CityDef.far = 7500` on every preset; coarse far-ring massif |
| P1-c | `CitySky.bloomThreshold?: number`, read in `post.ts` (5.8) | P1 | low day `bloom` keys; noon snow still blooms a little |
| P1-d | `WeatherKey.snow?` and `wind?` in `tod.ts` (`Atmosphere` gains `snow`, `wind`); fog, sun and cloud terms; career labels (7.1, 7.2) | P1 | snow particles keyed on the event id; a constant wind |
| P1-e | `CitySky.moon?: { colour, intensity }` (5.2) | P1 | the shared moonlight (0.5, bluer) |
| P1-f | `TunnelDef.light` with the values in 7.4 (LAYOUT asks for the TunnelDef itself) | P1 | the sun stays on in the cave: no cathedral mood |
| P2-g | **Valley shade.** A CPU march from the car toward the sun gives the shade line: the height above which (x, z) sees the sun (`out-sun.txt` has the method). A shared lights chunk multiplies the directional light by `max(0.22, smoothstep(line − 40, line + 40, worldY))` in every material. The far peaks stay lit, the valley floor goes blue, and the line slides down the walls as the sun rises. The `uShadeLine` uniform eases over 0.6 s. It also shades the cave from the sun for free. `CitySky.valleyShade?: boolean`, and `sweep.shade?: boolean` per event: on for Base Camp Dawn, Windhorse Ascent and Last Light. | P2 | the whole valley is sunlit by a low sun (pretty, but flat); signatures 3, 5 and 6 lose their drama |
| P2-h | Terrain shader: snow sheen, glints, cloud skirt, alpenglow (2.3) | P2 | vertex colours only; matte snow |
| P2-i | A scenery `aGloss` vertex attribute: `roughness = mix(0.88, 0.3, aGloss)`, for seracs (0.8) and snowrock snow (0.3) | P2 | matte, pale blue ice |
| P2-j | `CitySky.night?: { starDensity, milkyWay: { pole, strength } }` (5.7) | P2 | the shared stars |
| P3-k | `CitySky.fogBase?: number` (60 instead of the hard-coded 2 m in the height fog), so the valley holds a little more haze than the peaks. The floor at 3 km goes from 8 % to 11 % at noon. | P3 | the shared base |
| P3-l | Belt of Venus band (5.4) | P3 | the pink `away` keys |
| P3-m | Wind-directed sway (`uWindDir` added to the scenery sway) | P3 | the shared sway |
| P3-n | `CityAudio` synth layers: bells, horn, drips, creaks, rumble (10) | P3 | wind bed only |
| P3-p | `GroundStyle.verge?: { colour, above }` and the road's `uSnowDust` (2.4) | P3 | shared dirt verge, clean road |

### To LAYOUT

| # | Change | Why |
|---|---|---|
| LAYOUT-1 | Windhorse Ascent `sunYaw` from 0 to **+0.31** | At 0 the Sky Gate's sun (bearing 260) is behind rock 22–30° high along the whole ledge (`out-window.txt`). At +0.31 it is at 278, 9.2° up, in the ledge's only western window (horizon 0–3°). That is LAYOUT's picture, made true. |
| LAYOUT-2 | Starlight Ascent `sunYaw` from 0 to **−1.53** | The moon moves from 293 (behind the grid's 38.6° west wall) to 205, behind the driver, lighting the faces ahead and leaving the north dark for the Milky Way. |
| LAYOUT-3 | §6 item 9's "snow: the rain system with slow white flakes" becomes a new snow volume plus `WeatherKey.snow`. | No rain particle system exists. |
| LAYOUT-4 | A 0.6–1 m meltwater channel from the ice portal (−55, −1395) to the tarn's north shore (−150, −1160), if the stream is to be water rather than a decal | 4.3 |
| LAYOUT-5 | §6 item 6: choose the backdrop, which is P1-b. | The far-plane option is the fallback. |
| LAYOUT-6 | The base-camp tent rectangle (x 215–330, z −1150 to −820) is kept almost clear of scatter. | So LANDMARKS' 80 tents own it. |

## 13. Scratch scripts in `atmo/`

Run each from `/home/user/driftwing-gp`: `npx tsx docs/cities/everest/atmo/<script>.ts`. They read LAYOUT's terrain and routes without changing them.

| Script | What it does | Output |
|---|---|---|
| `sun.ts` | the sun and moon per event (the `tod.ts` formula); the shade line and the share of each race in valley shade; the alpenglow window; the summit's lit faces; key moments; moon bearings by yaw | `out-sun.txt` |
| `window.ts` | the western horizon (230–320°) along the Sky Ledge and the col: the window for the Sky Gate's sun | `out-window.txt` |
| `palette.ts` | Everest's tints merged with the shared keys (`cityKeys`); fog at 1, 3 and 6 km; snow radiance against bloom | `out-palette.txt`, `palette.png` |
| `scatter.ts` | `pick()` (paste-ready), the kinds' triangle counts, placement as `sceneryLayout.ts` does it, and draws and triangles in view per preset | `out-scatter.txt` |
| `calib.ts` | the game's own routes through the same counter | console |
| `basetris.ts` | the game's scenery kinds' triangle counts | console |
| `cost.ts` | the cost of `naturalHeight`, which sizes the valley-shade march | console |
