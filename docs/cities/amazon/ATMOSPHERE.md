# Sumaúma Falls: atmosphere and nature

This is the atmosphere and nature design for the Amazon city: ground, plants, water, sky, fog, time-of-day palettes, weather, small life, night lights and sound. It follows `LAYOUT.md` (its names, coordinates and routes `amazon-canopy` and `amazon-varzea`) and the framework in `japan/DESIGN.md`.

Everything is built in code: procedural geometry, canvas atlases and WebAudio. Nothing is downloaded, and nothing calls the network or an AI at run time. There are no brands, logos or lettering anywhere.

**Every number marked *measured*** comes from the scripts in `atmo/` (section 13). They place the scenery with the engine's own band grid and clearance rules on both routes, then cost each frame the way `scenery.ts` draws it. That means:
- cells of 160 m near and 400 m far, one instanced mesh per kind per cell;
- culling by distance and by frustum;
- the switch to simple trees (LOD1);
- the sun's shadow box, sampled every 50 m along each route.

The coast's numbers come from the same estimator, run on the repo's own `placeScenery` and `kindGeometry`.

---

## 0. Summary, and changes to `LAYOUT.md`

**The headline.**
- **Kit as `LAYOUT.md` wrote it:** a 0.75 / 650 m scatter with `LAYOUT.md`'s biome mix and full-detail trees measured **1.04 M scenery triangles per frame on average (1.63 M at worst) and up to 156 draws**. That is 3.3× the coast.
- **Kit in this file, with the four engine asks in 1.2 (A1, A2, A3, A5):** Medium measures **226 k on average, 364 k at worst, and at most 83 draws** on the sprint. The coast (Greywater) measures 315 k, 387 k and 112. Every preset comes in under the coast; see section 11.

**Changes I propose to `LAYOUT.md`** (the layout designer and lead decide):

1. **Placement weights instead of the "biome mix" shares** (3.3). `LAYOUT.md`'s shares (canopy 0.55 and so on) and its "about 1 kapok per 4,000 m²" don't agree, and at 0.75 density they cost 3× the coast. This file gives:
   - per-candidate weights that thin out from 50 m to 150 m from the road;
   - understory only within 45 m of the road;
   - **patches** for the sparse kinds (kapok, strangler, scree rock);
   - **kapok groves** round the drift zones, so Buttress Alley keeps its buttresses.
2. **Lighter trees** (3.2). The kapok is 610 triangles, not 2.4 k. The canopy tree is 308, the palm clump 376, the understory clump 164 and the strangler fig 344. Each LOD1 is 20–80 % of its LOD0's cost.
3. **The canopy shell starts 140 m from either route, not "beyond the scenery distance"** (3.5). It is a static mesh, so it can't follow the camera.
   - From 110 to 140 m a skirt drops it to the ground, hidden behind the near trees.
   - It casts no shadow: 1 draw, not 2.
   - The far band then carries only what stands above the shell: emergent kapoks, a few tall crowns, and the palms of the open wetland.
4. **The flooded forest needs `minGround` 0.5** (ask A4). The other way is to raise the hummocks from 0.9 m to 1.2 m. Today's `h < 1.0` skip leaves the flooded forest without a tree.
5. **Butterflies on Medium.** There are 120, in the shared critter draw (section 8). `LAYOUT.md` §5 has "butterflies scatter from the understory" at 10–20 s, and `LAYOUT.md` §4 only turns them on from High.
6. **The golden sprint's `sunYaw` is −1.0** (6.3). It keeps `LAYOUT.md`'s "falls catching gold light 1 km ahead" and adds two things:
   - a rainbow in the falls' spray during **37 %** of the Leap;
   - no glare: the sun is never within 25° of the nose below 16° elevation.
7. **The falls are 2 draws, not 3.** The rainbow is computed in the spray's own shader (4.3).

---

## 1. Fit with the framework

### 1.1 Where things live (`src/cities/amazon/`)

| File | What this design puts there |
|---|---|
| `land.ts` | `GroundStyle` per biome (section 2) and `paint()` |
| `kit.ts` | the 6 kinds, `radius`, TV `bands` (as `LAYOUT.md`), `ground`, `pick()` with the weights, patches and groves (3.3), and `lodAt` (A2) |
| `art.ts` | kind geometry (3.2, built as `atmo/kinds.ts`); canvas atlases for crowns, the falls, flames and drops; the shell; lily pads; fungi |
| `sky.ts` | `CitySky { keys, fogScale: 1.35, lamp: '#ff8a3a', fogFalloff: 0.022 }` (sections 5 and 6) |
| `index.ts` | `CityWater` (section 4), mist banks, critters, macaws, rain, lens droplets, events' sweeps (6.3, section 12) |
| `audio` (`CityAudio`) | places, beds and synth layers (section 10) |

### 1.2 Asks of the lead

Each ask is an optional field with a default, so other cities don't change.

| # | Ask | Default (today) | Amazon | Why |
|---|---|---|---|---|
| A1 | **Sway bend**: `aSway·y·min(y, 10.0)·0.0016`, and translucency `min(vSway, 1.0)·4.0` | `aSway·y²·0.0016` | (the new law for all; the coast's trees are under 12 m, so they barely change) | The y² law sways a 45 m kapok crown by ±2.75 m, and a 29 m canopy tree by ±1.3 m. |
| A2 | `SceneryKit.lodAt?: Record<kind, m>`: per-kind LOD1 distance, given for Medium and scaled by `sceneryDistance / 650` | `0.6 × sceneryDistance` | kapok 120, canopy 160, palm 110, strangler 120, understory 70, rock 50 | `LAYOUT.md` already asks "kapok LOD 1 past 120 m". Without A2, Medium measures 536 k at worst against 364 k with it. |
| A3 | `SceneryKit.shadowLodBeyond?: m`: casters farther than this from the shadow focus use LOD1 geometry in the shadow pass | always LOD0 | 60 m | A low sun brings a strip of trees about 600 m long into the shadow box. Golden-hour shadow cost at worst is 167 k without A3 and 60 k with it (Medium). |
| A3b | `SceneryKit.casters?: kind[]` | all but `bush` | kapok, canopy, palm, strangler | Understory and rock shadows are invisible under the canopy. |
| A4 | `SceneryKit.minGround?: m`: lowest ground a plant may stand on | 1.0 | 0.5 | The flooded forest's hummocks are at 0.9 m. |
| A5 | `CitySky.fogFalloff?`: the height-fog falloff in `dwHeight = exp(−max(y−2,0)·k)` | 0.012 | 0.022 | Valley mist with a clearer plateau. At 52 m, m = 0.616 instead of 0.82. |
| A6 | `CityWater.opacity?: [near, far]`, `foam?: {colour, strength}` | `[0.72, 0.97]`, white at 0.75 | `[0.93, 0.99]`, `#c9b48a` at 0.35 | A silty river isn't clear. White foam reads as surf. |
| A7 | `GroundStyle.rockMix?` and `GroundStyle.bare?` | 0.45; `vec3(0.3, 0.235, 0.16)` | face 0.7; bare `#5a3a24` (laterite earth) | The laterite face needs its own rock tint and red earth. |
| A8 | `lampZones[].colour?` and `lampZones[].spacing` honoured per zone in the road shader | one global `uLampSpacing` and colour | fire bowls `#ff8a3a` at 30 m; torches `#ff9a48` at 25 m; lanterns `#ffc070` at 20 m | Three kinds of light. |
| A9 | Shared helpers: mist banks (Japan has them), a rain-streak volume, a lens-droplet pass, and a premultiplied "critter points" draw | none | as sections 5, 7 and 8 | Other cities can use them too. |
| A10 | Optional: `roadTint?` for dust on the road edges and tyre smoke | none | `#8e4a2b` at 0.12; smoke `#b08a6a` | Laterite dust. Skip it if the road stays plain. |

**If A2 and A3 are refused,** the measured Medium cost is 316 k mean, 536 k worst and 167 k shadow. The fallback is DESIGN.md's last resort: scenery distance −10 %, and the far band's canopy weight to 0.

---

## 2. Ground and terrain

### 2.1 `GroundStyle` per biome

Colours are sRGB. *Base* is the bare-ground colour, *alt* the second tone mixed in by noise at *mix*, *veg* the plant tint and *rock* the rock tint.

| Biome | base | alt | mix | veg | rock | beach / notes |
|---|---|---|---|---|---|---|
| `beach` | `#c9ae7c` | `#8d7650` (wet sand) | 0.5 | — | `#8b7b63` | beach `#c9ae7c`; the wet band in 2.2 |
| `varzea` | `#3d3322` (alluvium under litter) | `#5a4630` | 0.35 | `#3a5226` | `#6f6558` | — |
| `flooded` | `#4a3a28` | `#2a2218` (tide mark) | 0.4 | `#3a4a22` | `#6f6558` | — |
| `face` | `#9a4a2c` (laterite) | `#7a3a22` (strata) | 0.3 | `#4a6a2a` (vine curtains) | `#6f6558` with `rockMix` 0.7 (A7) | bare `#5a3a24` |
| `terra` | `#4a3c26` | `#3f5a2a` (moss) | 0.4 | `#3f5a2a` | `#6f6558` | — |
| `gorge` | `#2e2b28` | `#2f4a2a` (algae) | 0.3 | `#2f4a2a` | `#3a3632` | always wet (2.2) |
| `clearing` | `#6b8a3a` (grass) | `#7d9a46` | 0.5 | `#7d9a46` | `#8e4a2b` (laterite paths) | — |
| `tepui` | `#8a6f5a` (sandstone) | `#5a4a3e` (streaks) | 0.35 | `#5d6e3a` (summit scrub) | `#a08872` | — |

### 2.2 `paint(x, z, h, biome)` rules

These are per-vertex colours on the terrain mesh, in this order.

1. **Riverbed** (h < 0): `lerp(#3a2a1a, #22170d, clamp(−h / 4, 0, 1))`. The silty water hides it beyond 1 m anyway (A6).
2. **Shore** (0 ≤ h ≤ 0.8 on beach, varzea and flooded ground): `lerp(base, #8d7650, 1 − h/0.8)`. Where `wet > 0.3`, the band reaches 1.4 m.
3. **Tide mark** (flooded, 0.6 ≤ h ≤ 1.4): mix in `#2a2218` at 0.6. That is the high-water line on the hummocks.
4. **The face's strata:** every 3.2 m of height, a 0.6 m band of `#7a3a22`. Vine curtains add vertical strips of `#4a6a2a` where `noise(x·0.08, z·0.08) > 0.4`, about 30 % of the face.
5. **The gorge:** algae streaks `#2f4a2a` where `noise(0.35·(x+z), 0.04·h) > 0.55`. They are 1.25× denser within 60 m of the falls' foot (150, −468).
   - **Ask:** a per-vertex wet floor (0.7 in the gorge and at the falls' foot, 0.5 on the beach's wet band), carried in the colour's alpha. It costs one channel. Without it the gorge only looks wet in rain.
6. **Litter** (varzea and terra): per 0.6 m hash cell,
   - 25 % alt `#5a4630`;
   - 8 % dry leaves `#7a5a2a`;
   - 10 % moss `#3f5a2a`.

   Vertex colours only show this at the terrain's own resolution. The rest comes from the shared detail texture.
7. **Clearings** (the Sun Terrace, the Leap's east rim): grass `#6b8a3a`, with laterite paths `#8e4a2b` along `noise > 0.62` strips 1.5 m wide.

**Cost:** nothing at run time. `paint` runs once at load, inside the terrain build that already happens.

---

## 3. Vegetation

### 3.1 The look

The road runs through a **wall of forest**: pale kapok trunks with fins taller than the car, dark crowns at 25–35 m, açaí clumps by the water, heliconia and elephant ears at the verge, and strangler figs in the terra firme. Beyond 140 m the canopy shell gives the unbroken green sea, with emergent kapoks standing out of it. The Mother Tree (a landmark, not scenery) towers over all of it at the falls.

### 3.2 The six kinds (*measured*)

Each kind is three.js primitives merged into one non-indexed geometry per LOD, with vertex colours and an `aSway` weight, built like `scenery.ts`'s kinds. The prototype is `atmo/kinds.ts`.

| Kind | LOD0 tris | LOD1 tris | Height | Half-spread | Sphere r | Radius (`LAYOUT.md`) |
|---|---|---|---|---|---|---|
| `kapok` | 610 | 176 | 49.4 m | 14.6 m | 27.0 | 5.0 |
| `canopy` | 308 | 84 | 28.9 m | 8.3 m | 15.1 | 3.5 |
| `palm` (açaí clump) | 376 | 78 | 16.3 m | 5.2 m | 8.6 | 2.0 |
| `understory` | 164 | 40 | 2.6 m | 2.1 m | 2.5 | 1.6 |
| `strangler` | 344 | 80 | 19.9 m | 5.3 m | 10.4 | 2.4 |
| `rock` | 80 | 20 | 1.0 m | 1.5 m | 1.5 | 1.3 |

The coast's kinds, for comparison: pine 472/50, cypress 192/90, olive 392/50, conifer 62/42, bush 80/40, rock 80/20.

**How each kind is built.** Blobs are lumpy icosahedra (detail 1 has 80 triangles, detail 0 has 20), dodecahedra (36) or octahedra (8). Ribbons are double-sided, because the scenery material is single-sided.

- **Kapok**
  - Trunk: H 38 m, r 1.05 → 0.7, 8 sides × 3 segments, and a slight lean.
  - **5 buttress fins** reaching 4.6 m and 6 m tall, with concave edges.
  - 5 limbs to an umbrella crown of 7 flattened blobs (×0.48 in y): 3 at detail 1, 4 dodecahedra.
  - 4 bromeliads on the limbs (octahedra, every third one red) and 3 lianas, 10–16 m long.
  - LOD1: a 6-sided trunk, 3 fins and 3 crown blobs (1 at detail 1, 2 dodecahedra).
- **Canopy tree**
  - Trunk: H 20 m, 6 × 2, gently bent. 3 small fins and 3 limbs.
  - Crown: one detail-1 centre and 4 dodecahedra. 3 vines.
  - LOD1: a 4-sided trunk, a dodecahedron and 2 detail-0 blobs.
- **Palm (açaí clump)**
  - 3 stems, 15, 12.5 and 10 m tall, each 4 sides × 2 segments, with a green crownshaft.
  - Each stem has 6 arching fronds, V-folded, in 2 segments.
  - Purple berry bunches (octahedra) on the two tall stems.
  - LOD1: 3-sided stems and 5 flat one-segment fronds.
- **Understory**
  - A litter blob, 4 heliconia paddles, 2 bracts (red and yellow octahedra), 3 elephant ears and 5 ferns.
  - LOD1: 2 blobs.
- **Strangler fig**
  - A pale dead host trunk, H 14 m, wrapped by 4 helical root tubes (6 × 3).
  - Crown: a dark glossy detail-1 blob and 2 dodecahedra. 3 aerial roots.
  - LOD1: 2 tubes and a dodecahedron.
- **Rock:** a laterite icosahedron (detail 1, or detail 0 for LOD1), flattened, with moss lerped in above 0.55 of its height.

**Hiding the LOD switch.** LOD1 keeps LOD0's crown footprint: the same blob centres and radii, at lower detail. The switch at 110–160 m (A2) then reads as a change in faceting, not a change in shape.

**Palette** (vertex colours, sRGB; `PAL` in `atmo/kinds.ts`):

| Part | Colours |
|---|---|
| Bark | kapok `#a39c8c` (fins `#7d7668`), canopy `#6e6455`, palm stem `#8a7f6a`, dead host `#8c877c`, fig roots `#7a6f5c` |
| Crowns | `#2f5226`, `#3d6a2c`, `#4f7a34`, sunlit `#6a8f3a`; fig `#24421f` |
| Palm | frond `#4a6e2c`, crownshaft `#6f8a3c`, açaí `#3a1f3c` |
| Epiphytes and lianas | bromeliad red `#a8432a`, bromeliad green `#6d8a30`, epiphyte `#5e7a2c`, liana `#4b5a2e` |
| Understory | heliconia leaf `#3f6e2a`, bract `#d8361f`, bract tip `#f2b705`, elephant ear `#356a26`, fern `#55822e`, litter `#2c4320` |
| Rock | laterite `#8e4a2b`, sandstone `#8b7b63`, moss `#4a5e2a` |

The shade ramp per part is 0.42 → 1.08 from bottom to top for crowns and 0.6 → 1.05 for trunks, with ±10 % jitter per vertex. The instance tint is `tint ∈ [−0.08, 0.08]` from `pick`.

**Sway weights** (`aSway`, assuming A1):

| Part | Weight |
|---|---|
| Kapok crown | 0.3 |
| Kapok vine | 0.6 |
| Canopy crown | 0.5 |
| Canopy vine | 0.8 |
| Palm fronds | 0.9 |
| Understory | 1.0 |
| Fig crown | 0.4 |
| Fig roots | 0.8 |
| Trunks | 0 |

Under A1, a kapok crown at 45 m moves about ±0.45 m and a palm frond tip about ±0.2 m, in the shared wind.

### 3.3 Placement (`pick`): weights per candidate (*measured*)

The engine's bands are unchanged: a 6.5 m cell from 0 to 150 m, and a 14 m cell from 150 to 720 m. Each candidate draws one kind with these weights; whatever is left of 1 means "nothing here". `rd` is the distance from the road's centre line.

**The near band (0–150 m).** `fall = 1` up to 50 m, then falls linearly to 0.4 at 150 m. `under` is 0.3 within 45 m of the road, and 0 beyond.

| Biome | canopy | kapok | palm | understory | strangler | rock |
|---|---|---|---|---|---|---|
| `varzea` | 0.30·fall | 0.03 in a grove | (h < 4.5: 0.16; h < 7: 0.06; else 0)·fall | under | — | — |
| `terra` | 0.32·fall | 0.03 in a grove | — | under | 0.08 in a fig patch | — |
| `flooded` | 0.18 (stretch ×0.75) | — | 0.26 | 0.04 within 45 m | — | — |
| `face`, slope > 0.8 | — | — | — | — | — | 0.25 in a scree patch |
| `face`, slope ≤ 0.8 | 0.10 if slope < 0.45 | — | 0.06 | under × 0.85 | — | 0.12 in a scree patch |
| `beach`, h > 1.6 | — | — | 0.07 | — | — | 0.03 |
| `clearing` | — | — | — | 0.10 | — | 0.05 |
| `gorge`, `river`, `tepui` | nothing | | | | | |

**The far band (150–720 m)** holds only what shows above the shell:

| Biome | Weights |
|---|---|
| `varzea`, `terra` | canopy 0.06 (stretch ×1.12, so crowns poke through the shell); kapok 0.04 |
| `flooded` | canopy 0.12, palm 0.22 |
| `beach` (h > 1.6) | palm 0.08 |

**Patches** keep the sparse kinds in a few draw cells. They are 320 m squares, aligned to the 160 m cell grid:
```ts
patch(x, z, salt, share) = hash2(floor(x/320)*7 + salt, floor(z/320)*13 − salt*3) < share
```

| Patch | salt | share |
|---|---|---|
| kapok grove | 1 | 0.30 |
| fig patch | 2 | 0.40 |
| scree patch | 3 | 0.50 |

**Kapok groves** also stand within 90 m of the drift zones' centre lines. These points are every 60 m along each zone (`atmo/grove.ts`):

| Zone | Points |
|---|---|
| Buttress Alley (both routes) | (92, 298), (71, 244), (19, 215), (−32, 184), (−75, 146), (−134, 135), (−189, 115) |
| Turnstile Tree | (−555, −11), (−595, −45) |
| the Lianas | (988, −103), (1032, −66), (1044, −8), (1072, 43), (1059, 101), (1078, 157) |
| Caiman Corner | (−507, 467), (−525, 519) |

**Scale and stretch** (uniform random):

| Kind | Scale | Stretch |
|---|---|---|
| kapok | 0.85–1.2 | 0.95–1.1 |
| canopy | 0.8–1.25 | 0.85–1.2 |
| palm | 0.8–1.25 | 0.9–1.4 |
| understory | 0.7–1.4 | 0.85–1.25 |
| strangler | 0.8–1.2 | 0.9–1.15 |
| rock | 0.5–1.9 | 0.7–1.1 |

Rocks sink 0.28 × scale into the ground, and everything else 0.25 m.

**Clearance** is the engine's: 4 m from the corridor, and 4.6 + 4 m from a glide line. The sim used 4.5 m, for margin. Nothing stands in the plateau river (`plateauWaterAt`), and nothing below `minGround` 0.5 (A4).

**What that places** (*measured*, sprint, Medium 0.75 / 650 m):

| Band | Placed |
|---|---|
| Near | canopy 3,419; kapok 112; palm 942; understory 1,050; strangler 71; rock 76 |
| Far | canopy 716, kapok 465, palm 16 |
| **Total** | **6,867** (Greywater: 24,866 lighter items) |

The circuit places 2,530.

**How dense it looks.** Within 50 m of the road, canopy crowns cover about 115 % of the ground on Medium (53 trees per hectare × 216 m²), so the forest closes over. At 150 m they cover about 45 %, and the shell's skirt fills the gaps. There are about 1.5 emergent kapoks per hectare in the far band, roughly 1 per 6,500 m².

### 3.4 Cost per preset (*measured*, scenery only, every 50 m along the route)

| Preset | Sprint: mean / worst tris | Draws mean / worst | Shadow worst, golden (and midday) | Coast Greywater: tris mean / worst, draws worst, shadow worst |
|---|---|---|---|---|
| Low 0.45 / 380 m | 93 k / 150 k | 33 / 49 | 32 k (22 k) | 121 k / 146 k, 69, 51 k |
| **Medium 0.75 / 650 m** | **226 k / 364 k** | **56 / 83** | **60 k (39 k)** | **315 k / 387 k, 112, 110 k** |
| High 1 / 850 m | 358 k / 552 k | 71 / 119 | 86 k (59 k) | 528 k / 637 k, 144, 168 k |
| Ultra (density 1; `world.ts` caps it) / 1,100 m | 398 k / 588 k | 77 / 138 | 96 k (67 k) | 623 k / 745 k, 164, 197 k |

The circuit on Medium measures 187 k mean, 265 k worst and 72 draws at worst. Its Low worst is 132 k.

**Hot spots on Medium** (golden sun):

| Place | Draws | Main tris | Shadow tris |
|---|---|---|---|
| Buttress Alley (sprint 420–465 m) | 83 | 364–383 k | 49 k |
| the Canopy Stair | — | 297 k | — |
| the Lianas | — | 256 k | — |
| the finish | — | 133 k | — |

Low's worst (150 k at sprint 590 m) is within DESIGN.md's "baseline Low + 5 %", which is 153 k.

### 3.5 The canopy shell (1 draw, no shadow draw)

- **Mesh:** a heightfield on a 36 m grid over x −1,700…2,100 and z −3,200…1,100. That is about 22 k triangles after the holes; Low uses a 72 m grid, about 5.5 k.
- **Height:**
  - `y = canopyTop(x, z) − 1.5` where the distance to the nearer route's centre line is d ≥ 140 m;
  - from 110 to 140 m, `y = lerp(ground + 3, canopyTop − 1.5, smoothstep(110, 140, d))` (the skirt, hidden behind the near trees);
  - holes where d < 110 m or `canopyTop == 0` (river, beach, gorge). Edge vertices drop to ground + 3, so no gap shows.
- **Material:** the scenery material, with vertex colour × a crown atlas, roughness 0.85. It receives shadows but casts none.
- **Crown atlas:** a 512² canvas tiling every 60 m (UV = xz / 60). Mip-mapped, anisotropy 4 on Medium and up.
  - 70 crown discs per tile, each a radial gradient from `#4f7a34` at the centre to `#24421f` at the rim.
  - Gaps `#16260f`, and sunlit tops `#6a8f3a` on the side toward +y.
  - 2–3 flowering crowns per tile: yellow `#f2c12e` and pink `#c0508a`. From afar these read as specks.
- **Colour per vertex:**
  - varzea ×1.0;
  - terra ×0.92 (darker, older forest);
  - flooded ×1.06 and `#4a6a30` (lighter, wetter);
  - tepui slopes: the shell stops where `canopyTop − ground < 10`.
- **Far silhouette:** the shell's far edge meets the terrain's far colour. Beyond 4 km, `paint` gives forest ground `#2c4320` at a distance, so the horizon line stays green.

---

## 4. Water

### 4.1 The river (`CityWater`)

`{ colour: '#6b4a2a', deep: '#3b2614', wind: 0.25, calm: 0.15, roughness: 0.12, opacity: [0.93, 0.99], foam: { colour: '#c9b48a', strength: 0.35 } }`.

That is `LAYOUT.md`'s colours plus A6. The roughness of 0.12 widens the sun's glitter into a soft amber path at golden hour, as it should on silty water; the sea's 0.06 would make it a mirror.

### 4.2 The other water bodies (`Land.waters`)

| Body | Level | Colour / deep | calm | Notes |
|---|---|---|---|---|
| Plateau river (`LAYOUT.md`) | 47.5 | `#7a5a36` / `#4a3420` | 0.25 | Normals scroll toward the brink at 1.8 m/s. The last 12 m before the lip are white water `#e8dcc4`, with foam 0.6. |
| Lily Lagoon (−235, 575), rx 62, rz 46 | as `LAYOUT.md` | `#3a2a18` / `#160e08` (black water) | 0.05 | A near mirror at dawn and at night. |
| Caiman Creek (sprint 765–840, x ≈ −347…−389) | as `LAYOUT.md` | `#5e4428` / `#33241a` | 0.10 | Ripples behind the caimans' sandbar. |
| Flooded forest | the river's | the river's | 0.08 near trunks | Calm between the hummocks. |
| Caiman Steps (ravine x −296…−300, z −330…−130) | per step | the creek's | 0.3 | A foam bar `#e8dcc4`, 1.5 m wide, at the foot of each step. |

### 4.3 Sumaúma Falls (2 draws)

**Curtains** (1 draw). Three ribbons across x 130–170 at z −472, from y 47.5 to 0:
- the front one 40 m wide; two behind it, 1.5 m back and 6 m narrower;
- a 1.2 m curved lip mesh `#b89a6a`, translucent at 0.7, where the plateau river bends over.

Texture: a 64 × 512 canvas of vertical streaks, `#f2ece0` on transparent, alpha 0.55–0.95. Colour runs from `#d9cdb2` (tea-stained) at the top to `#f4f0e6` (aerated) at the foot.

**Free-fall streaks.** Each vertex stores its fall time `tf = (sqrt(2·9.81·drop + 1.5²) − 1.5) / 9.81`, and `uv.y = 4·tf − 4·time`. The streaks then accelerate on their own, from 1.5 m/s at the lip to 30.5 m/s at the foot.

**Spray** (1 draw). Soft billboards with depth fade 0.8 m:
- **The foot cloud:** 22 quads, r 6–14 m, from the emitter (150, 3, −460), rising at 2.5 m/s to about 25 m. Each lives 6 s. Colour `#eef0ea`, alpha 0.35.
- **The updraft veil:** 6 quads of 25 m, rising past the brink to y 70 at alpha 0.08–0.15, drifting south over the Leap's line at 1.2 m/s.
- **Forward scattering:** colour × (ambient + sun colour × 0.6 × (0.5 + 0.5·dot(view, sunDir))), so it glows when looking toward the sun.
- **Low:** 10 foot quads and no veil.

**The rainbow** is computed per pixel in the spray's shader, so it needs no extra draw:
```glsl
// at global scope:
vec3 spec(float t) { return clamp(vec3(1.5 - abs(4.0*t - 3.8), 1.5 - abs(4.0*t - 2.4), 1.5 - abs(4.0*t - 1.0)), 0.0, 1.0); } // 0 violet .. 1 red
// in main():
vec3 v = normalize(vWorld - cameraPosition);
float a = degrees(acos(clamp(dot(v, -uSunDir), -1.0, 1.0)));   // angle from the antisolar point
float t1 = (a - 40.6) / 1.7;                      // primary: violet inside (40.6 deg), red outside (42.3 deg)
float t2 = (53.2 - a) / 3.2;                      // secondary: reversed, 50.0 - 53.2 deg
vec3 bow = spec(t1) * smoothstep(0.0, 0.15, t1) * smoothstep(1.0, 0.85, t1) * 0.55
         + spec(t2) * smoothstep(0.0, 0.15, t2) * smoothstep(1.0, 0.85, t2) * 0.2;
float inside = a < 40.6 ? 0.08 : (a < 50.0 ? -0.12 : 0.0);  // brighter inside the bow; Alexander's dark band
float vis = smoothstep(0.0, 0.02, uSunDir.y) * (1.0 - 0.8 * uCloud) * (1.0 - 0.5 * uRain);
col.rgb = col.rgb * (1.0 + inside * vis) + bow * vis * sprayAlpha;
```

**Lens droplets** (Medium and up; one extra full-screen pass for 3 s, A9):
- **Trigger:** the camera passes through the veil, inside the box x 120–180, y 45–72, z −470…−420. During the Leap that lasts about 0.9 s.
- **What appears:** 18 drops over 0.5 s, from a 128² canvas normal atlas. They slide down and fade over 2.5 s. Refraction offset 0.012 UV.
- **How:** its own EffectPass, because sampling the input at offsets needs `EffectAttribute.CONVOLUTION`. That costs about 0.25 ms at 1080p on integrated graphics, only while it shows.

### 4.4 Life on the water

- **Lily pads:** `LAYOUT.md`'s ~300 pads, 1 InstancedMesh.
  - Geometry: a 7-sided pad with a notch and an upturned rim, 14 triangles, so about 4.2 k in all. Diameter 0.8–2.4 m.
  - Colour: pad top `#3f6b2a`, rim underside `#7a3a2a`.
  - 1 in 12 pads carries a flower (a 6-petal star, part of the same geometry variant): white `#f6efe6`, or pink `#e58aa8` on its second day.
  - Pads bob with `calm`.
  - Low: 150 pads.
- **Rain rings,** in the water shader with no particles. When `rain > 0.3`, expanding rings in 0.7 m hash cells: 6 per m² per second at rain 1, growing at 0.35 m/s, each living 0.8 s. They add to the normal.
- **Drift debris** (Medium and up, 1 draw): 40 instanced leaves, branch bits and foam clumps on the river, drifting downstream at 0.6 m/s and wrapping round. About 1.6 k triangles. Colours `#5a4630`, `#7a6a4a` and foam `#c9b48a`.
- **River dolphins** (High and up, optional, 1 draw): 2 pink dolphins, `#e8a0a8` with a grey back `#9a8a8e`, surfacing every 8–14 s near the river island (1200, 485). About 600 triangles.

---

## 5. Sky, fog and light

**Fog.**
- `fogScale` 1.35, which makes the day density ρ = 0.00054. At ground level that gives fog of:
  - 0.31 at 1 km;
  - 0.77 at 2 km;
  - 0.96 at 3 km.
- The falls seen from the grid (1 km away, at about y 25) get 0.26, or 0.22 with A5.
- The tepuis at 3 km show as soft blue-grey shapes above the haze. Their tops (380 m and 260 m) clear the height fog.
- Height falloff 0.022 (A5). Weather adds to it as `tod.ts` does: `×(1 + fog·2.5 + rain·1.6)`.

**Clouds:**
- `baseCloud` 0.35–0.45 by default (humid).
- Afternoon events add towering cumulus. `cloudShade` keys carry violet-grey anvils (section 6).
- The storm weather drives cloud to 1.

**Mist banks** (Medium and up: 6 soft quads, 1 draw, low-resolution overdraw; A9 reuses Japan's helper).

| Bank | Centre | Size (w × h) | Notes |
|---|---|---|---|
| Falls foot | (150, 8, −445) | 140 × 18 m | always at least 0.35 (spray) |
| Gorge, downstream | (150, 10, −380) | 120 × 16 m | follows the gorge |
| Flooded forest | (−300, 2.5, 540) | 320 × 6 m | low, between the trunks |
| Lily Lagoon | (−235, 1.5, 575) | 140 × 5 m | |
| Caiman Creek | (−368, 3.5, 135) | 120 × 6 m | under the plank bridge |
| River by the island | (1200, 1.5, 450) | 400 × 8 m | seen from the beach and the finish |

- **Opacity:** `base(hour) × (0.35 + 0.65·weather.fog)`, where `base(hour)` is:
  - 0.55 from 4.6 to 7.0 h;
  - 0.2 by day;
  - 0.35 from 18.9 h through the night.

  Rain multiplies it by 1.5.
- **Colour:** the fog colour, lit by `0.5 + 0.5·sunI/4`. The banks drift at 0.3 m/s along the water.

**Light shafts** (Medium and up: 1 additive draw of 8 long quads, crossed pairs):
- **Where:** canopy gaps in Buttress Alley (sprint 300–600), on the Canopy Stair (1,150–1,585) and in the Lianas (3,120–3,440). They are placed beside the road at canopy height.
- **Shape:** each runs 30 m along −sunDir from `canopyTop` down to the road and is 3–6 m wide.
- **Colour:** sun colour × 0.08 × (1 − fog) × sunVis.
- **When:** only while the sun is 4–40° up and `cloud < 0.6`. They fade within 8 m of the camera, so the camera never meets the quads.

`LAYOUT.md` §5 asks for them at 7.5–10 s, which is 17.0–17.1 h at a sun elevation of 26°.

---

## 6. Palettes per time of day

### 6.1 The mood

Humid air: a hazy, faintly green-white day, a deep amber golden hour, a red-orange sunset under violet anvils, and a teal-violet dusk. Night is dark teal-green rather than the coast's indigo, so the forest stays readable in fireflies and lamp light.

### 6.2 `KeyTint`s on the shared keys

Fields not listed keep `tod.ts`'s values. Hex is sRGB.

| Key | Mood | zenith | horizon | away | ground | fog / fogSun | cloudLit / cloudShade | sun, sunI | Other |
|---|---|---|---|---|---|---|---|---|---|
| 0 / 24 night | Teal-black, fireflies, a hazy moon | `#02060c` | `#14262e` | `#0c1820` | `#060a08` | `#0e1c20` / `#16262c` | `#25343c` / `#070c10` | `#9fb8d8`, 0.16 | stars 0.85, tint `#c4d8e0` |
| 4.6 before dawn | Blue-grey; the frogs' hour | `#060c1c` | `#26364a` | `#141e30` | `#0a0e0c` | `#1a2634` / `#2a3442` | `#34405a` / `#0c1220` | — | stars 0.7 |
| 5.6 dawn | Peach over grey river mist; howlers | `#2a3a68` | `#e8a07a` | `#6a7088` | `#22261e` | `#7a8084` / `#d8a088` | `#ffc0a0` / `#4a4a6a` | `#ff9a74`, 0.9 | tint `#ffe8e0` |
| 6.4 sunrise | Pale gold through the steam | `#4a6aa8` | `#ffc890` | `#b0bcc8` | `#2e3024` | `#b8bcb4` / `#f2c69a` | `#ffe2c0` / `#7e7a90` | `#ffc488`, 2.3 | glow 1.1 |
| 8.5 morning | Fresh and humid | `#4080c4` | `#e4ecdc` | `#c4d4dc` | `#2e3426` | `#c4d0c4` / `#ecead4` | `#ffffff` / `#9caab0` | `#fff2d8`, 3.5 | sat 1.08 |
| 12.5 day | Hazy green-white, hard shade under the canopy | `#2c74c8` | `#dce8dc` | `#bcd2e0` | `#2f3526` | `#c2d0c6` / `#e2e8d8` | `#ffffff` / `#94a4b4` | `#fff6e4`, 3.8 | sat 1.1, glow 0.45 |
| 16.2 afternoon | Warm, with towering cumulus | `#2e66b4` | `#eadcbc` | `#acc0d4` | `#2f3024` | `#b6c2bc` / `#e6d6b4` | `#fff0d6` / `#8e8aa4` | `#ffe2b0`, 3.6 | sat 1.14 |
| 17.9 golden | Deep amber, blue-green shade, gold fins | `#2c58a4` | `#ffa850` | `#9cb0c8` | `#2a261e` | `#98a8b8` / `#f0a462` | `#ffc488` / `#706c94` | `#ffb866`, 3.5 | glow 1.45, sat 1.2, tint `#fff0dc` |
| 18.9 sunset | Red-orange under violet anvils | `#22346e` | `#ff6a32` | `#b8849e` | `#2a1e1c` | `#94708a` / `#ff7a44` | `#ff8450` / `#4e3058` | `#ff7c3c`, 2.2 | glow 1.6, sat 1.2, lights 0.5 |
| 19.6 dusk | Teal-violet; fire bowls and torches | `#141e48` | `#c8505a` | `#3a3c66` | `#1c1a22` | `#323a5a` / `#a04456` | `#c05a78` / `#261c3c` | — | lights 0.9, stars 0.25 |
| 20.6 night | Teal-black | `#04080f` | `#1a2c34` | `#0e1a22` | `#070b09` | `#0f1d22` / `#182830` | `#2a3a44` / `#080d12` | — | stars 0.8 |

**Exposure and grading:** keep the shared `exp`, `bloom`, `con` and `lift`. The forest is darker than the coast, so `lift` rises by 0.004 at the 12.5, 16.2 and 17.9 h keys. That keeps the canopy's shade out of crushed black.

### 6.3 The sun for each event (`sunYaw`)

The game's sun path is `dayT = (h − 6.2)/12.9` and `az = dayT·π + sunYaw`, with x east and z south. `sunYaw` 0 means sunrise due east.

**The golden sprint** (`amazon-canopy`, sweep 17 → 20 h over the race): **`sunYaw` −1.0** (*measured*, `atmo/sun.ts`).

| Road | Hour | Sun | Bearing | What it does |
|---|---|---|---|---|
| Grid, 36 m | 17.00 | 26.6° up | 183° (due south) | Directly behind the grid camera, which looks north: the falls' south face is lit from the front. That is `LAYOUT.md`'s "falls catching gold light 1 km ahead". |
| Buttress Alley, 300–600 m | 17.2–17.5 | 21–24° | | Light shafts. |
| The Leap lip, 1,962 m | 18.52 | 7.7° | 205° | Antisolar point at 25° (NNE), 7.7° down. The spray, ahead-left and below, sits on the 41.5° circle: **the bow shows in 37 % of the Leap's frames from the chase camera**. Yaws −0.89 to −1.09 give 32–39 %. |
| The causeway, about 2,700 m | 19.1 | 0° | | Sunset. Fire bowls light up as `lights` passes 0.5. |
| The Lianas, the beach and the finish | 19.6–20.0 | −6.6° to −11.8° | | Blue hour. Torches on the beach; the afterglow to the south-west. |

There is no glare: the sun is never within 25° of the nose below 16° elevation, anywhere in the race. Pick yaw 0.26–0.36 instead and the bow still shows in 32 % of the Leap, but the falls are back-lit from the grid (sun z 0.14–0.22). Keep −1.0.

---

## 7. Weather

**`WeatherKey` arrays for `events.ts`:**

```ts
const RIVER_MIST: WeatherKey[] = [          // dawn: mist on the river and in the flooded forest, lifting
  { t: 0, wet: 0.3, rain: 0, cloud: 0.5, fog: 0.8 },
  { t: 0.55, wet: 0.2, rain: 0, cloud: 0.4, fog: 0.35 },
  { t: 1, wet: 0.1, rain: 0, cloud: 0.3, fog: 0.1 },
];
const HUMID_HAZE: WeatherKey[] = [          // the golden sprint: light haze, evening mist rising at the end
  { t: 0, wet: 0, rain: 0, cloud: 0.35, fog: 0.12 },
  { t: 0.7, wet: 0, rain: 0, cloud: 0.4, fog: 0.18 },
  { t: 1, wet: 0.05, rain: 0, cloud: 0.45, fog: 0.3 },
];
const TROPICAL_DOWNPOUR: WeatherKey[] = [   // an afternoon cell: in fast, very hard, out into steam
  { t: 0, wet: 0.1, rain: 0, cloud: 0.6, fog: 0.05 },
  { t: 0.2, wet: 0.5, rain: 1, cloud: 1, fog: 0.3 },
  { t: 0.55, wet: 1, rain: 0.9, cloud: 1, fog: 0.35 },
  { t: 0.8, wet: 0.8, rain: 0.2, cloud: 0.7, fog: 0.2 },
  { t: 1, wet: 0.6, rain: 0, cloud: 0.45, fog: 0.25 },
];
const NIGHT_SHOWER: WeatherKey[] = [
  { t: 0, wet: 0.3, rain: 0.4, cloud: 0.8, fog: 0.15 },
  { t: 0.5, wet: 0.7, rain: 0.7, cloud: 0.9, fog: 0.2 },
  { t: 1, wet: 0.6, rain: 0.1, cloud: 0.6, fog: 0.25 },
];
```

**Visibility in the downpour.** At its peak, fog density is ×3.3 (ρ = 0.00178), so fog is 15 % at 200 m, 30 % at 300 m and 83 % at 600 m. The road ahead stays readable.

**Rain streaks** (A9; 1 draw while `rain > 0`):
- **The volume:** one geometry of N streak quads, wrapped in a 60 × 40 × 60 m box round the camera in the vertex shader.
- **Motion:** falling at 9 m/s and slanted by wind. Streak length is the relative speed × 1/60 s × 1.5, so they stretch at speed.
- **Colour:** `#c8d4d8` at alpha 0.22 by day. At night, 0.12 added from lamp pools within 12 m.
- **Counts:**

  | Low | Medium | High | Ultra |
  |---|---|---|---|
  | 0 (wet road, fog and sound only) | 1,800 (3.6 k tris) | 3,500 | 5,000 |

- **Under the canopy:** rain becomes drips. One third of the streaks, 3× the size, falling at 6 m/s.
  - "Under the canopy" means `canopyTop − ground > 15` and not on the road's open corridor. It is read from a 256² R8 canvas mask baked at load (64 KB).
  - The drips hit the screen as lens droplets only in the downpour (Medium and up, the same pass as 4.3, 1.5 s per event, at most one event every 6 s).

**Steam after rain** (Medium and up): while `wet > 0.5`, `rain < 0.1` and the sun is above 10°, 30 low soft quads ride the road ahead at alpha 0.12, through the mist helper.

**Thunder and lightning** (TROPICAL_DOWNPOUR, while cloud > 0.9):
- Thunder every 25–60 s (section 10).
- The sky flashes: exposure +0.6 for 120 ms, **at most once every 20 s**. That stays well under the photosensitivity limit of 3 flashes a second.

---

## 8. Particles and small life

**One "critter points" draw** (A9): premultiplied alpha (`ONE, ONE_MINUS_SRC_ALPHA`), so glowing and solid sprites share it. The sprites come from a 256² canvas atlas.

| Critter | When | Where | Colour, motion | Low | Medium | High | Ultra |
|---|---|---|---|---|---|---|---|
| Fireflies | 19.4–5.2 h | flooded forest, the Hollow, the boardwalk, the lagoon, verges | `#c8ff6a`, on 0.4 s every 2–5 s, glowing | 0 | 600 | 600 | 900 |
| Morpho butterflies | 7.0–18.4 h | Buttress Alley, the Sun Terrace, the beach, river verges | top `#2a7fff`, flashing to `#7fd0ff` with view angle; underside `#6b4a2e` with eye spots `#e8d8a0`; flap 4 Hz, drift 1.2 m/s, scatter from the car within 12 m | 0 | 120 | 200 | 400 |
| Falling leaves | day | near band | `#8a6a2a` and `#5e7a2c`, falling 1.0 m/s with flutter | 0 | 80 | 120 | 160 |
| Motes in shafts | sun 3–35° | light shafts only | `#fff2c8`, alpha 0.25 | 0 | 150 | 200 | 300 |
| Bats | 19.0–19.8 h, then sparse at night | streaming out of the Hollow (sprint 674–710, circuit 584–620) | `#1a1418` silhouettes, flap 8 Hz | 0 | 30 | 40 | 60 |
| Foxfire fungi (static) | night | roots and fallen logs, 6–25 m from the road in the drift zones and the Hollow | `#7dffb0`, intensity 1.2 into bloom | 0 | 140 | 140 | 200 |
| Caiman eyeshine (static) | night | 2 per caiman (`LAYOUT.md`'s caimans) | `#ffb040` glints | 0 | on | on | on |

Medium's total is about 1,100 sprites (2.2 k triangles) in 1 draw.

**Macaws** (their own InstancedMesh, 1 draw):
- `LAYOUT.md`'s 3 flocks of 5–8, 24 birds at most.
- Each bird is 26 triangles (body plus two wing pairs), about 0.6 k in all.
- **Colours:** scarlet macaws red `#d42a1e`, yellow `#f2c12e` and blue `#1f5fbf`; one flock of blue-and-yellow `#1d6fd1` / `#f5c518`.
- **Flight:** wingbeat 3.8 Hz at 14 m/s, flying at `canopyTop` + 8–20 m between the Mother Tree (78, −508), the Sun Terrace (290, −345) and the river.
- **Scripted crossing:** the first flock crosses the start straight at road 120 m, 4–6 s after the green light, once per race. That is `LAYOUT.md`'s 0–7.5 s beat.
- **Low:** 1 flock.

---

## 9. Night lighting

There are no neon signs and no lettering. All of these lights are lamp zones with A8's colours.

| Light | Where (`LAYOUT.md` lamp zones) | Colour | Shape | Flicker and pool |
|---|---|---|---|---|
| Fire bowls | Jaguar Causeway, sprint 2,600–3,058, every 30 m, side 0 | `#ff8a3a` | Stone bowl (part of the landmark mesh) and a crossed-quad flame. The flame atlas is a 64 × 128 canvas, 4 frames, `#fff2b0` → `#ff9a3c` → `#d2401c` → transparent. | intensity × (0.85 + 0.15·noise(7t + i)); pool r 9 m |
| Beach torches | sprint 3,640–3,870, every 25 m, side −1 | `#ff9a48` | Bamboo pole `#8a6a3a` and the same flames | the same; pool r 7 m |
| Boardwalk lanterns | circuit 1,195–1,592, every 20 m, side 0 | `#ffc070` | Woven lantern `#c89a5a` | steady; pool r 7 m |
| Lantern reflections | under each boardwalk lantern | `#ffb060`, alpha 0.25 | a vertical additive streak quad at the water | — |
| Jaguar statues' eyes | (476.8, 49.5, −199.8), (471.2, 45.3, −168.2) | `#ffb050` emissive 0.4 at night | inlaid amber stones | — |
| Moon | the night `sun` keys | `#9fb8d8`, sunI 0.16 | — | — |

**Draws:**
- The flames and glows of all three zones share one additive draw, `LAYOUT.md`'s "fire bowls and lantern glows: 1". The lantern reflections join it.
- Fungi and eyeshine ride the critter draw.

---

## 10. Soundscape (procedural; nothing plays in tests)

**Rules:**
- The `AudioContext` is created only on a user click, as today.
- Tests and Playwright run with `--mute-audio`.
- No layer starts before the race scene asks for it.
- `CityAudio.beds = { surf: 0.35, wind: 0.4 }`. The river is calm, so `surf` lowpasses at 420 Hz as today, at 0.35.

**`place(routeId, s)`** returns one of these bed ids:

| Route | Road (m) | Place |
|---|---|---|
| `amazon-canopy` | 0–250 | `river` |
| | 250–1,150 | `forest` (Buttress Alley, the Hollow, Caiman Crossing with a creek layer at 765–840) |
| | 1,150–1,585 | `canopy` (the Stair) |
| | 1,585–1,900 | `forest` |
| | 1,900–2,300 | `falls` |
| | 2,300–2,600 | `canopy` |
| | 2,600–3,060 | `ruins` |
| | 3,060–3,440 | `forest` |
| | 3,440–3,900 | `river` |
| `amazon-varzea` | 0–170 | `river` |
| | 170–1,050 | `forest` |
| | 1,050–1,195 | `flooded` (Caiman Corner) |
| | 1,195–1,592 | `flooded` (the boardwalk) |
| | 1,592–1,829 | `river` |

**Synth layers** (WebAudio). Levels are relative to the ambience bus.

| Layer | Places and hours | Recipe |
|---|---|---|
| Insects, day | forest, canopy, ruins; 7–19 h | Three band-pass noises at 4.2, 6.8 and 9.5 kHz (Q 8–12), pulsed at 28–60 Hz, with swells at 0.05–0.2 Hz. **Cicada chorus peaks at 17.5–19 h.** |
| Insects, night | everywhere but `falls`; 19–5.5 h | Katydid ticks (6.2 kHz pulses at 3–5 Hz) and crickets (4.5 kHz, 12 Hz pulses). |
| Frogs | flooded, river; 18.5–6.5 h | "Tink" (sine 2.2–3.1 kHz, 25 ms decay, 1–4 a second); "boing" tree frog (sine sweep 600 → 420 Hz, 120 ms); a low frog (110 Hz plus harmonics, 300 ms). Each voice in random stereo positions. |
| Howlers | all; 5.2–6.8 h and 17.5–18.5 h | Distant roar: noise through a 300–600 Hz band (Q 3), a 0.6 s swell and 30 Hz grit. Lowpass 900 Hz, −24 dB. Every 40–90 s. |
| Macaws | where a flock passes within 120 m | FM squawk: carrier 1.8 kHz, modulator 340 Hz, index 6, 180–300 ms, plus harsh noise. Positional. |
| Whistler bird | forest; 8–16 h | The signature call: sine 2.6 → 3.4 kHz over 0.35 s, a 0.15 s pause, then 3.6 → 2.4 kHz over 0.45 s. Every 12–30 s at −20 dB. (Fictional, after the screaming piha.) |
| Falls roar | within 600 m of (150, 20, −468) | Brown noise, lowpass 320 Hz, plus a band at 80 Hz. 0 dB within 60 m, −12 dB at 300 m (1/r). A spray hiss (highpass 3 kHz, 0.3) within 80 m. |
| Wind in crowns | canopy (0.5), elsewhere (0.15) | The existing pines bed (bandpass 750 Hz). |
| Rain on leaves | when `rain > 0` | The existing rain bed (lowpass 5.2 kHz), plus leaf patter (highpass 2 kHz with dense clicks). Under the canopy, drips (sine pops 900–1,800 Hz, 1–8 a second). |
| Thunder | TROPICAL_DOWNPOUR, cloud > 0.9 | Brown noise, lowpass 120 Hz, 4–7 s decay. Every 25–60 s, 0.3–2 s after a flash. |
| Fire crackle | lamp zones, while `lights > 0.4` | Noise bursts, highpass 1.5 kHz, 3–9 pops a second, −18 dB, positional to the nearest bowl or torch. |

**If the lead prefers baked loops** (the coast has `amb_*` streams), render them offline from the same synth with a script, mono Opus at 32 kbps. Nothing is downloaded.

| Loop | Length | Size |
|---|---|---|
| `amb_az_day` | 12 s | 48 KB |
| `amb_az_night` | 12 s | 48 KB |
| `amb_az_falls` | 8 s | 32 KB |
| `amb_az_rain` | 8 s | 32 KB |

That is 160 KB in all, loaded after the first frame.

---

## 11. Cost per quality preset

### 11.1 Atmosphere features

| Feature | Low | Medium | High | Ultra | Draws |
|---|---|---|---|---|---|
| Scenery, *measured* sprint worst | 150 k, 49 draws | 364 k, 83 | 552 k, 119 | 588 k, 138 | — |
| Shadow casters, *measured* golden worst | 32 k | 60 k | 86 k | 96 k | — |
| Canopy shell | 5.5 k | 22 k | 22 k | 22 k | 1 |
| Falls: curtains and spray (rainbow inside) | 1.2 k | 2 k | 2 k | 2 k | 2 |
| Lily pads | 2.1 k | 4.2 k | 4.2 k | 4.2 k | 1 |
| Mist banks | off | 6 quads | 6 | 6 | 1 |
| Light shafts | off | 8 | 8 | 8 | 1 |
| Critter points | off (macaws only) | 1.1 k sprites | 1.4 k | 2.0 k | 1 |
| Macaws | 1 flock | 3 flocks | 3 | 3 | 1 |
| Drift debris | off | 1.6 k | 1.6 k | 1.6 k | 1 |
| River dolphins | off | off | 0.6 k | 0.6 k | 1 |
| Flames and glows | on | on | on | on | 1 |
| Rain streaks (rain events only) | 0 | 1,800 | 3,500 | 5,000 | 1 |
| Lens droplets (pass, 3 s) | off | on | on | on | +1 pass |

### 11.2 Medium at the worst place (sprint, Buttress Alley)

- **Triangles:** scenery 364 k + shell 22 k + the rest about 12 k = **about 400 k**. The coast's scenery alone is 387 k, before its quays and billboards.
- **Draws:** scenery 83 + atmosphere 9 (11 in rain) = **about 92**. The coast's scenery alone is 112.
- That frees about 20 draws for `LAYOUT.md`'s landmarks, spans and crowds. `LAYOUT.md`'s own list is about 19, and this file's share of it is 9.

### 11.3 If a playtest runs over

Cut in this order:
1. The far band's canopy pokers → 0 (about −15 k triangles in view).
2. Understory reach 45 → 35 m.
3. Palm `lodAt` 110 → 80 m.
4. Shell grid 36 → 48 m (−9 k).
5. Last resort (DESIGN.md): this city's scenery distance −10 %.

Low already drops mist, shafts, critters (except one macaw flock), debris, rain streaks and lens droplets.

---

## 12. Events: atmosphere suggestions

| Event | Sweep | Weather | `sunYaw` | baseCloud | What it shows |
|---|---|---|---|---|---|
| Golden sprint `amazon-canopy` (first event) | 17 → 20 h | HUMID_HAZE | −1.0 | 0.35 | 6.3: falls lit from the grid, the rainbow at the Leap, sunset at the causeway's fire bowls, blue hour on the beach |
| Dawn circuit `amazon-varzea` | 5.2 → 6.9 h | RIVER_MIST | 0 (sunrise due east, along the river) | 0.4 | Lanterns still lit on the boardwalk (`lights` 0.7 at 5.6 h), mist lifting off the lagoon, howlers, frogs giving way to birds |
| Afternoon storm (either route) | 14.6 → 16.2 h | TROPICAL_DOWNPOUR | 0.4 | 0.6 | The cell rolls in, drips under the canopy, steam as it clears |
| Night circuit `amazon-varzea` | 21 → 23.5 h | clear(0.3), or NIGHT_SHOWER | — | 0.3 | Fireflies over the flooded forest, lantern reflections, foxfire in the Hollow, caiman eyeshine |
| Midday sprint (time attack) | 11.4 → 12.6 h | HUMID_HAZE at fog 0.25 | −1.0 | 0.45 | A high sun: no bow (the sun is above 42°), hard shade, white spray |

---

## 13. Scripts (`atmo/`)

All read-only on the repo and the layout designer's `sim/`. Run them with `npx tsx <file>` from `atmo/`.

| Script | What it does |
|---|---|
| `kinds.ts` | builds the six kinds (three.js) and prints triangles, height and spread; `json` dumps them |
| `coastkinds.ts` | the coast's kinds from the repo's `kindGeometry`, for comparison |
| `view.ts` | the per-frame scenery cost model: cells, frustum, LOD (with A2's `lodAt`) and the shadow set (with A3) |
| `scatter.ts [sprint\|circuit]` | `pick()`'s weights, patches and groves on the engine's band grid; per-preset counts and costs; named spots on Medium. `NOASK=1` turns A2 and A3 off. |
| `worst.ts [sprint\|circuit]` | where draws and triangles peak, by kind |
| `coastview.ts <route>` | the coast baseline with the repo's `placeScenery` |
| `sun.ts [yaw]` | the golden sprint's sun: rainbow share during the Leap, falls lighting and glare; with a yaw, the sun along the race |
| `grove.ts`, `where.ts` | world points of drift zones and named stretches |
