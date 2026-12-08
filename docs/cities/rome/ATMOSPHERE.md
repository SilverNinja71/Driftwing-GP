# Rome: atmosphere and nature

Rome's ground, trees, water, sky, light, weather, small life, night lights and sound, for both routes in `LAYOUT.md` (`rome-anello`, `rome-trionfi`) and its five events. Everything is built in code: primitives, instancing, canvas atlases and Web Audio. Nothing is downloaded, and no audio file is needed.

Every number marked *measured* comes from a script in `atmo/`, run on LAYOUT's own land, routes and landmarks (`scripts/romeRegion.ts`, `romeRoutes.ts`, `romeTrack.ts`, `romeLandmarks.ts`) and the game's formulas at commit `b5a4449`. Run any of them with `cd /home/user/driftwing-gp && npx tsx <path>`.

## 0. Assumptions

- **Framework:** `japan/DESIGN.md`.
  - The city supplies `CitySky` (tints merged by `cityKeys`), `Land` (`biome`, `trees`, `paint`), `SceneryKit` (six kinds, `pick`), `kindGeometry` from its art (built with the shared `treeShapes.ts` helpers), `WaterBody` and `CityWater`, `CityAudio`, `lampZones` and art extras (built after the first frame, as Japan's koi, petals and mist are).
  - Tags for engine asks reuse the names in the sibling cities' ATMOSPHERE.md files: `rows`, `road`, `glow`, `streaks`, `stagger`, `paving`, `audio` and `dust` (Madrid's list; Venice and New York ask for several of the same), and Amazon's `A6` (water opacity and foam) and `A8` (lamp colour and spacing per zone).
- **Season:** the *ottobrata*, Rome's warm first week of October.
  - The light is honey-gold and the air is dry with a little haze.
  - The grass is straw in patches, the oleanders still flower and the plane trees turn their first gold.
  - It is too late in the year for fireflies and far too warm for snow.
- **Coordinates** are LAYOUT's: +x east, +z south, origin at the Piazza Venezia fountain, compass 0° = north (−z).
- **Sun maths** are the game's `tod.ts`:
  - `dayT = (h − 6.2)/12.9`, `elev = 0.95·sin(π·dayT)` (radians), `az = π·dayT + sunYaw` (x = cos, z = sin), so the compass bearing is `az + 90°`;
  - sunrise is at 6.2 h and the sun reaches the horizon at 19.1 h;
  - from 19.1 h to midnight the moon is held at elevation 20.1° and bearing `292.9° + sunYaw`;
  - the drawn sun disc has a radius of 1.52° (`uSunSize` 0.99965).
- **Weather `cloud` is storm, not cover:**
  - any `cloud` above 0 pulls the sky toward the shared `STORM` colours by `cloud·(0.35 + 0.55·dayness)`, and multiplies `sunI` by `1 − 0.8·cloud`;
  - Rome's clear events therefore use a small `cloud` and put their visible cloud in `baseCloud`.

## 1. Signatures

1. **Honey light on travertine.** A low sun from the north-west lights the Colosseum's arcades during the wing flight, then sets over St Peter's dome.
2. **Umbrella pines.** Flat, dark parasols on tall bare trunks crown every hill: the outline of the city.
3. **The green Tiber.** An opaque, milky green river between pale embankment walls, lined with plane trees.
4. **Starlings at dusk.** A murmuration of hundreds of birds breathes over the Circus Maximus and the Tiber.
5. **Floodlit stone at night.** The Colosseum glows from inside its arches, the Vittoriano stands white, and warm lanterns line the Fori.

## 2. Ground and terrain

### 2.1 Ground styles per biome (`kit.scenery.ground`)

The biome zones are LAYOUT 3.2's, unchanged. The colours are LAYOUT's except where marked **(changed)**.

| Biome | `base` | `alt` | `mix` | `veg` | `rock` (steep faces) | Notes |
|---|---|---|---|---|---|---|
| `piazza` | `#4a4a4e` (sampietrini basalt) | `#5a5752` | 0.35 | 0 | `#a88b6a` (tuff) | `paint` returns true within 12 m of the road (2.2) |
| `fora` | `#b89a6a` (ochre earth) | `#9c9a5c` (dry grass) | 0.5 | 0.35 | `#a88b6a` | marble chips (2.2) |
| `hill` | `#6f7f45` | `#7f8a4e` | 0.45 | 0.6 | `#a88b6a` | tuff shows on any slope over 0.6 |
| `circus` **(changed)** | `#8f9654` | `#b3a865` (straw) | 0.45 | 0.5 | `#a88b6a` | LAYOUT's `#8a9a55`/`#9ea662` is a June green. October's Circus is half straw: the chariot track reads as a worn oval |
| `lungotevere` | `#c9bca0` | `#b5a88c` | 0.3 | 0 | `#d8ccb0` | |
| `quay` | `#d8ccb0` | `#c4b79a` | 0.3 | 0 | `#cfc2a4` | waterline stain (2.2) |
| `isola` | `#d8ccb0` | `#7d8a4e` (lawn) | 0.35 | 0.3 | `#cfc2a4` | |
| `quarter` | `#c79a5c` | `#b86a3c` | 0.5 | 0.1 | `#a88b6a` | beyond 900 m from the road: the roofscape (2.2) |
| `campagna` | `#a49a5e` | `#8e8a4e` | 0.5 | 0.4 | `#a88b6a` | |

The engine's shader layers (noise at about 430, 50, 9 and 1.6 m, scrub and dry patches, rock on steep faces) stay as they are. Rome's `rock` is warm tuff, not limestone grey.

### 2.2 `land.paint` (special ground the table can't express)

Each rule returns `true` and writes `out` in linear colour:

1. **Waterline stain:** on the quay walls and embankment walls below y 4, `#6b6a55`. Between y 4 and 5.5, blend to the wall's travertine `#d8ccb0`.
2. **Embankment walls** (`waterDist` 26–29, y 4–15): travertine `#d2c6aa`. Every 4.2 m of height, a course line darker by 12 %: `fract(y / 4.2) < 0.06`.
3. **Paved verges:** within 12 m of the road in `piazza`, `lungotevere`, `quay` and `quarter`, use the biome's `base`. This stops the engine's dirt verge (`#7d6a52`) showing on stone. It is Venice's rule.
4. **Far roofscape:** in `quarter` more than 900 m from the road:
   - `mix('#c8743c', '#d9a441', n)` with `n = noise(x·0.02, z·0.02)·0.5 + 0.5`;
   - dark street lines `#5a4a3e` where `fract(x/38) < 0.08` or `fract((x·0.31 + z)/42) < 0.07`;
   - so the far terrain ring reads as terracotta and ochre roofs.
5. **Marble chips in the fora:** `#e8e2d4` where `hash(floor(x/1.3), floor(z/1.3)) > 0.96` (about 4 % of the ground), so the excavations read as strewn with fragments.

### 2.3 The road

- **Asphalt tint** (Madrid's `road` ask): Rome's asphalt is `#3b3a38`, a warm dark grey. *Fallback:* the shared asphalt.
- **Sampietrini** (LAYOUT 4.2's road-surface zones, plus Venice's `paving` ask): circuit s 0–414, 2020–2230 and 2850–3156; the sprint's matching spans. A canvas tile 512 × 512 px covers 3 × 3 m:
  - setts 12 × 12 cm in a fan (*coda di pavone*): 25 arcs of radius 0.6–3 m, offset per row;
  - each sett is a rounded square with tone `#4d4b4a` ± 8 % (hash), joints 1.5 cm in `#2a2826`;
  - roughness 0.55 dry, falling to 0.14 at `wet` 1 (the shared wet darkening ×(1 − 0.32·wet) applies on top);
  - the physics keeps asphalt grip;
  - *fallback without `paving`:* the road's detail noise, with the asphalt tinted `#4d4b4a` in those zones.
- **Puddles:** the shared wet-road puddles; on sampietrini, puddles collect in the joints. Add 0.25 to the puddle mask in sampietrini zones.
- **Kerbs:** the race kerbs stay red and white, for readability.

### 2.4 Barriers and the tunnel (colours only)

These are LAYOUT's colours, kept: stone `#e8dcc4` with cap `#d2c4a6`; wood `#9a6b3f`; concrete `#bdb6a8` with a travertine cap.

Inside the Traforo, the vault is pale concrete `#c9c4b8`, and a 1.2 m travertine dado `#d8ccb0` runs along the bottom of the walls. Its night look is in 9.3.

## 3. Vegetation and scatter

### 3.1 The six kinds (`kindGeometry` in Rome's art; measured with `atmo/kinds.ts`)

All six are built with the shared helpers (`blob`, `trunk`, `assemble`, a lathe), with the same primitive settings as the coast's trees, so a cell costs the same.

| Kind | Recipe (scale 1) | Triangles LOD0 / LOD1 *(measured)* | Reach max / 95th pct *(measured)* | **Radius** | **TV bands** `[r, y0, y1]` | Colours |
|---|---|---|---|---|---|---|
| `pine` (*pino domestico*) | Trunk 11.5 m (r 0.36→0.22, 7 sides; LOD1 5), lean 0.07, bend 0.6. LOD0 adds three limbs 3.6 m long forking at 9.3 m (tilt 0.95). Crown: 6 blobs (detail 1, flattened ×0.36, lump 0.3) at H + 0.4–1.1 m, radii 3.5, 2.4, 2.5, 2.2, 2.2, 1.9. LOD1: one blob (detail 0, r 4.9, flattened ×0.30) | 552 / 50 | 6.10 / 5.08 m | **5.1** | `[[0.5, 0, 11.2], [5.1, 10.8, 14.0]]` | crown `#3e5a2f` (HSL jitter ±0.015 hue, ±0.03 light), shade [0.42, 1.05]; bark `#7a5a46` |
| `cypress` | Lathe of 10 profile points (LOD1 6) × 9 segments (LOD1 6), height 0.6–14.2 m, peak radius 0.86 m; LOD0 adds a 1.2 m trunk | 192 / 60 | 0.86 m | **0.9** | `[[0.9, 0, 14.2]]` | `#26402a`, shade [0.5, 1.05]; trunk `#5b4a3a` |
| `plane` (London plane) | Trunk 5.2 m (r 0.42→0.30); LOD0 adds three limbs 4.2 m long. Crown: 5 blobs (detail 1, ×0.86 tall, lump 0.32), radii 3.4, 2.9, 3.0, 2.7, 2.7, centres at 9.6–11.4 m. LOD1: one blob r 4.4 | 472 / 50 | 5.66 / 4.87 m | **4.9** | `[[0.5, 0, 7.0], [4.9, 7.0, 14.2]]` | crown `#6f8a3c`, lerped toward `#a8963c` by `tint·0.35` (the first gold); bark `#b8ac90` mottled `#8a8a6a` (`posHash > 0.55`) |
| `oak` (holm oak, *leccio*) | Trunk 2.6 m and one limb; crown: 4 blobs (detail 1, ×0.82, lump 0.34), radii 2.6, 2.0, 2.1, 1.9, centres at 4.4–5.6 m. LOD1: one blob r 3.3 | 372 / 50 | 4.06 / 3.42 m | **3.4** | `[[0.4, 0, 2.7], [3.4, 2.7, 7.6]]` | `#34482a` (dark and glossy), shade [0.45, 1.0]; bark `#4a3e34` |
| `shrub` (oleander, box, laurel) | The coast bush: 4 blobs (detail 0; LOD1 2), radius 0.8–1.1 m | 80 / 40 | 1.60 / 1.49 m | **1.5** | `[[1.4, 0, 1.4]]` | leaf `#4a6a3a`. Flowers by vertex (`posHash > 0.62`), chosen per instance by `tint`: pink `#e07a9a` 45 %, white `#f0e8dc` 25 %, deep pink `#c8506a` 10 %, none (box `#3e5a30`) 20 % |
| `ruin` | A broken shaft (r 0.42–0.46, 2.6 m, 12 sides closed; LOD1 6) on a 1.3 × 0.3 m base; a fallen drum (r 0.45, 1.1 m; LOD0 only); a 1.2 × 0.7 × 0.8 m block. `stretch` 0.6–1.5 varies the shaft | 120 / 48 | 1.89 / 1.81 m | **1.8** | `[[1.6, 0, 2.9]]` | per instance by `tint`: marble `#e8e2d4` 50 %, travertine `#d8ccb0` 35 %, tuff `#a88b6a` 15 %; shade [0.7, 1.05]; lichen `#9a9a7a` (`posHash > 0.8`) |

- **Sway weights:** pine 0.6 (umbrella pines are stiff), plane 1, oak 0.6, cypress 0.6, shrub 0.35, ruin 0.
- **Casting shadows:** every kind except `shrub`.

### 3.2 `pick` (`atmo/scatter.ts`, pasted in spirit)

`grove = noise(x·0.0065)` and `clump = noise(x·0.021)`, both mapped to 0..1. `ss` is smoothstep. `none` sets the density.

| Biome | Weights (near band) | `none` |
|---|---|---|
| `hill` | pine 0.45 + 0.5·ss(0.5, 0.8, grove); oak 0.25 + 0.3·ss(0.55, 0.85, 1 − grove); cypress 0.15; shrub 0.15 + 0.3·clump | 0.9 |
| `fora` | ruin 0.45 + 0.4·clump; cypress 0.2; pine 0.2; shrub 0.15 | 2.2 |
| `circus` | floor (slope ≤ 0.12): nothing. Slopes: pine 0.5, cypress 0.15, shrub 0.2 | 1.6 |
| `isola` | plane 0.6, pine 0.4 | 1.2 |
| `quarter` | pine 0.05 + 0.3·ss(0.45, 0.75, grove); plane 0.15; shrub 0.3 (courtyards; palazzi are placed first and block most) | 6 |
| `campagna` | pine 0.1 + 0.6·ss(0.35, 0.7, grove); cypress 0.2·ss(0.6, 0.85, clump); oak 0.2 | 1.6 |
| `lungotevere` | shrub 0.1 (the planes come as rows, 3.3) | 3 |
| `piazza` | pine 0.12 beyond 40 m from the road (the edges) | 4 |
| `quay` | nothing | – |

- **Slope over 0.6:** pine ×0.3; no plane, oak or ruin.
- **The far band (150–720 m)** keeps at most two kinds per biome, so a far cell costs one or two draws: pine and oak on the hills, pine and cypress in the Campagna, and only pine elsewhere. Add 0.5 to `none`.
- **Scale and stretch** (`pick` returns them):

  | Kind | Scale | Stretch |
  |---|---|---|
  | pine | 0.9–1.3 | 1.0–1.25 (trunks 11–18 m) |
  | cypress | 0.85–1.25 | 1.0–1.35 |
  | plane | 0.85–1.2 | 0.9–1.15 |
  | oak | 0.75–1.15 | 0.9–1.15 |
  | shrub | 0.6–1.3 | 0.9–1.15 |
  | ruin | 0.6–1.4 | 0.6–1.5 |

- **Both routes share one world:** refuse any point within 14 m of the *other* route's centre line. Without it, the sprint's scatter could plant a pine on the circuit's Porta Capena turn, or the circuit's on the sprint's run-off.
- **Landmarks:** refuse within `radius + 1` m of any landmark footprint (`romeLandmarks.ts`).
- **The glide:** the shared rule keeps the Volo del Colosseo's 4.6 m corridor plus 4.5 m clear.

### 3.3 Lungotevere plane rows

A row runs along each embankment top, 4 m in from the parapet (33 m from the water's edge, `waterDist` 30–37), every 12 m.

- **Count:** 719 along the whole Tiber line; *measured* 219 within the routes' 720 m band.
- **Low:** keeps every other tree (`keep` alternates 0 and 0.6). Medium and up keep all.
- **With Madrid's `rows` ask:** `SceneryKit.rows?(track)` returns these as `{ x, z, kind: 'plane', scale: 0.95–1.15 }`, joining the same cells, LODs and checks.
- **Fallback:** `pick` returns `plane` with p 0.85 where `waterDist` is 31.5–34.5 m in `lungotevere`. The result is loose, slightly broken lines.

### 3.4 Cost (*measured*, `atmo/out-scatter.txt`)

- **Method:** the counter is Everest's, so the numbers compare with its calibration. It counts one draw per kind per 160 m near cell or 400 m far cell, in a 92° view, out to the scenery distance. LOD1 applies beyond 0.6 × the scenery distance and in the far band.
- **Upper bound:** no props are placed first, so the `quarter` counts are an upper bound; palazzi will remove many quarter items near the road.
- **Coast baseline** (Everest's calibration): Greywater 85–97 draws and 223–268 k triangles on Medium; Corniche 78–103 draws.

| Preset (density, distance) | Items, circuit / sprint | Circuit draws: worst (view) / mean of 8 | Circuit triangles: worst / mean | Sprint draws / triangles, worst | Shadow sets |
|---|---|---|---|---|---|
| Low (0.45, 380 m) | 1,713 / 1,655 | 56 (San Gregorio) / 37 | 70.5 k / 37 k | 55 / 50 k | ≤ 3 (≤ 2.2 k tris) |
| **Medium (0.75, 650 m)** | **2,896 / 2,807** | **101 (grid) / 60** | **171 k / 105 k** | **101 / 181 k** | **≤ 4 (≤ 6.8 k tris)** |
| High (1, 850 m) | 3,764 / 3,718 | 139 (grid) / 73 | 255 k / 180 k | 113 / 297 k | ≤ 4 (≤ 17.6 k) |
| Ultra (1.25, 1,100 m) | 3,764 / 3,718 | 146 (grid) / 77 | 419 k / 226 k | 128 / 372 k | ≤ 4 (≤ 25 k) |

**Medium per view** (circuit):

| View | Draws | Triangles |
|---|---|---|
| grid | 101 | 110 k |
| gate lip | 55 | 135 k |
| carousel | 72 | 113 k |
| San Gregorio | 63 | 171 k |
| Chariot Straight | 73 | 147 k |
| quay | 56 | 85 k |
| tunnel exit | 35 | 49 k |
| hairpin | 26 | 32 k |

**Against the coast:**
- Rome's worst Medium view matches the coast's worst draws (101 against 103) with about two thirds of its triangles.
- **If the city's Medium grid frame is over budget, cut in this order:**
  1. the far band pine only (*measured*: grid 101 → 96, carousel 72 → 66, mean 60 → 56);
  2. no `shrub` in `quarter` (palazzi hide them anyway);
  3. DESIGN's last resort: scenery distance −10 %.
- Before (1), the earlier draft's four far kinds cost the grid 112 draws on Medium. That is why the far band keeps at most two kinds.

## 4. Water: the Tiber

### 4.1 The river (`land.waters`, LAYOUT 3.3; drawn by the framework's water, `src/render/water.ts`)

| Field | LAYOUT | **This file** | Why |
|---|---|---|---|
| `colour` | `#5D7A5A` | **`#4f6e52`** | A shade deeper, so under 40–50 % golden fog the river still reads as water, not lawn. |
| deep (`CityWater.deep`) | `#2F4A3A` | `#2a4536` | |
| `WaterBody.calm` (1 = mirror) | 0.25 | **0.35** | The Tiber is slow in October: it should mirror the gold bank opposite at sunset. |
| `CityWater.wind` / `calm` (normal scales) | 0.2 / 0.25 | **0.30 / 0.10** | LAYOUT's pair is inverted, as Venice noted for its own: calm water would ripple more than wind. Japan uses 0.35 / 0.08. |
| `roughness` | 0.6 | **0.12** | 0.6 kills the sun's glitter. 0.12 spreads it into a soft gold path, as Amazon does for silty water; the river ribbon's own is 0.07. |
| `opacity` (A6) | – | **[0.94, 0.99]** | Silty, opaque green. Nobody should see the bed at −4 m. |
| `foam` (A6) | – | **strength 0** | The quay walls are vertical stone: no surf line. |

- **Flow:** downstream (south) at 0.7 m/s, its normals scrolled along the flow as `src/world/river.ts` already does with `aFlow`.
- **The pool round the island:** a `pond` with the same colour and calm 0.45 (stiller in the lee of the island).
- **Without A6:**
  - the terrain shader paints a white shore-foam band at y −1.4…1.4 on the quay walls;
  - Rome's `paint` colours the wall foot `#6b6a55` (2.2), so the band reads as a pale wet line, not surf;
  - opacity stays the shared 0.72 → 0.97, which shows a dark bed near the walls; it is acceptable.

### 4.2 Water life and details

- **Floating plane leaves and twigs:** 40 on Medium (8.1), drifting downstream at 0.7 m/s.
- **Gulls** resting on the water by the island, 6 of them (8.1 shares their draw).
- **Splash:** a car in the Tiber (LAYOUT 2.4's `events.splash`) throws a 6 m plume from the shared soft-particle system (8.1): 40 quads in `#dfe6e0`, rising at 6 m/s and falling under gravity.
- **Night:** the embankment lamps as vertical streaks (Madrid's `streaks` ask, 9.5).

## 5. Sky and fog

### 5.1 `CitySky`

```ts
sky: { keys: ROME_TINTS /* 6.1 */, fogScale: 0.85, lamp: '#ffc27a' }
```

**Fog scale 0.85 (LAYOUT: 0.9).** The tints in 6.1 also lower `fogD` at golden hour. The reason is the dome, the sunset event's hero, 2.4 km away (*measured*, `atmo/out-palette.txt`; clear weather):

| Key | % fogged at road height (y 15): 0.6 / 1.3 / 2.4 km | % fogged at y 150: 0.6 / 1.3 / 2.4 km |
|---|---|---|
| 12.5 (day) | 5 / 21 / 56 | 2 / 9 / 29 |
| 17.9 (golden) | 8 / 31 / 71 | 3 / 14 / 40 |
| 18.4 (honey, new) | 8 / 34 / 75 | 4 / 16 / 44 |
| 18.9 (sunset) | 11 / 43 / 85 | 5 / 21 / 54 |
| 0 (night) | 15 / 53 / 93 | 7 / 27 / 66 |

- The dome's lantern stands at y 150–173, so it reads as a dark rust silhouette against the sun's disc: about 48 % fogged at 18.7 h from the Chariot Straight (y 160, 2.36 km; `fogD` 0.000604 between the 18.4 and 18.9 keys).
- The Vittoriano (about 0.7 km from the Colosseum) keeps its whiteness.
- The Janiculum's pines (1.3 km) turn lilac.
- With the shared `fogD` (0.00067 at 18.7 h) and LAYOUT's 0.9, the dome would be about 60 % fogged at that moment, a ghost.

### 5.2 Clouds

- Rome's October sky: high cirrus streaks catching the gold, and a few fair-weather cumulus over the Alban Hills.
- The engine has one cloud layer, so cover comes from `baseCloud` per event (6.2). The weather's `cloud` (storm) stays at 0.05 or less, except after the rain.

### 5.3 Backdrop and horizon

- **The Alban Hills:** LAYOUT's ridge (`haze: [0.9, 0.45]`), lilac `#9c8ab0` at golden hour through the fog colour.
- **Far domes** (LAYOUT 4.4): their material takes the same fog. At night their lanterns get a 3 × 3 m additive sprite `#ffd9a0` driven by `lights` (in the lamp-glow draw, 9.1).
- **Stars:** night `stars` 0.55. Rome's light pollution leaves only the bright ones.
- **Skyglow** (Madrid's `glow` ask): `CitySky.skyglow = { colour: '#ff9a50', strength: 0.35 }` round the whole horizon, below 8°, scaled by `lights`. Rome is all city in every direction.
  - *Fallback:* the night keys' warm horizon `#2a2644` carries it.

## 6. Palettes and event recipes

### 6.1 Rome's tints (`cityKeys`)

Fields not listed keep the shared key's values. A tint at a new hour copies the key before it, then overrides the fields listed.

| h | What | Fields |
|---|---|---|
| **0** (night) | warm city night | `zenith '#05081a'`, `horizon '#2a2644'`, `away '#141a36'`, `ground '#0e0d15'`, `fog '#1a1a34'`, `fogSun '#262240'`, `fogD 0.00075`, `cloudLit '#3a3456'` (cloud bellies lit by the city), `cloudShade '#0c0c1c'`, `stars 0.55`, `tint '#d4d0f2'`, `exp 1.22` |
| 4.6 | | `horizon '#2c2a52'`, `stars 0.5` |
| **5.6** (dawn) | peach and rose | `zenith '#2c3470'`, `horizon '#e8988a'`, `away '#6a6290'`, `fog '#6e6688'`, `fogSun '#d49a90'`, `cloudLit '#ffb8a0'` |
| 6.4 | sunrise | `horizon '#ffc896'`, `sun '#ffc08a'`, `fog '#b4b2c8'`, `fogSun '#f6c4a0'`, `fogD 0.0008` (the river's morning mist) |
| **7.4** (new key) | Rome's washed morning (`rome-sampietrini`) | `zenith '#4a7cc4'`, `horizon '#f0e2cc'`, `away '#b8c6dc'`, `ground '#3a3632'`, `sun '#ffe2b8'`, `sunI 3.0`, `env 0.82`, `fog '#c4ccd8'`, `fogSun '#f2dcc0'`, `fogD 0.00062`, `exp 1.02`, `cloudLit '#fff4e4'`, `cloudShade '#8e98b0'`, `stars 0`, `lights 0.05`, `bloom 0.7`, `tint '#fff6ec'`, `sat 1.08`, `con 1.07`, `lift 0.004`, `glow 0.8` |
| 8.5 | | `horizon '#ece6dc'`, `fog '#c6d2e0'`, `fogSun '#f0e4d2'`, `fogD 0.0005` |
| **12.5** (day) | a warm, slightly milky summer blue | `zenith '#3270c4'`, `horizon '#e4e4dc'`, `away '#c4d4e6'`, `sun '#fff4e0'`, `fog '#c8d2dc'`, `fogSun '#ece6d8'`, `fogD 0.00042`, `tint '#fff8f0'`, `sat 1.07` |
| 16.2 | | `horizon '#f4d8b4'`, `sun '#ffe0b0'`, `fog '#c4c6cc'`, `fogSun '#eed4b4'`, `fogD 0.00048` |
| **17.9** (golden, LAYOUT's key) | | `zenith '#3e6fb0'`, `horizon '#f2a66b'`, `away '#b4b8cc'`, `sun '#ffb35c'`, `sunI 3.5`, `fog '#a8aec4'`, `fogSun '#f0b884'`, `fogD 0.00052`, `cloudLit '#ffcf94'`, `cloudShade '#8a7c9c'`, `tint '#fff0dc'`, `sat 1.18`, `glow 1.4` |
| **18.4** (new key: honey) | travertine at its most golden | `zenith '#35609e'`, `horizon '#f8a060'`, `away '#b8a8c0'`, `ground '#33292a'`, `sun '#ffa850'`, `sunI 3.0`, `env 0.74`, `fog '#a898ac'`, `fogSun '#f8a874'`, `fogD 0.00055`, `exp 1.03`, `cloudLit '#ffb880'`, `cloudShade '#6e5a84'`, `stars 0`, `lights 0.2`, `bloom 1.0`, `tint '#ffead6'`, `sat 1.18`, `con 1.09`, `lift 0.004`, `glow 1.5` |
| 18.9 (sunset) | | `zenith '#2a3676'`, `away '#c494b0'`, `sun '#ff8448'`, `fog '#9c7896'`, `fogSun '#ff8656'`, `fogD 0.00064`, `lights 0.5` |
| **19.6** (dusk, LAYOUT's rose over indigo) | | `zenith '#2a2f66'`, `horizon '#d9708a'`, `away '#4e4478'`, `fog '#423c6c'`, `fogSun '#b45a72'`, `cloudLit '#d87098'`, `fogD 0.00078`, `lights 0.9` |
| 20.6 | | `zenith '#070a1f'`, `horizon '#2e2848'`, `fog '#1a1a34'`, `fogSun '#262240'`, `fogD 0.00075`, `cloudLit '#3a3456'`, `stars 0.5`, `tint '#d4d0f2'` |
| 24 | | the same fields as h 0 |

### 6.2 The five events (sun *measured*, `atmo/out-sun.txt`)

| Event | `sweep` (this file) | Change from LAYOUT |
|---|---|---|
| `rome-oro` | `{ from: 18.2, to: 19.3, weather: clear(0.05), sunYaw: 0.907, baseCloud: 0.2 }` | LAYOUT: 18.7 → 19.5 with the sun at 300°, `clear(0.2)` |
| `rome-trionfo` | `{ from: 9.5, to: 10.3, weather: clear(0.05), baseCloud: 0.15 }` (`sunYaw` 0) | LAYOUT: `clear(0.1)` |
| `rome-sampietrini` | `{ from: 7.2, to: 8.0, weather: AFTER_RAIN, sunYaw: 0.30, baseCloud: 0.5 }` | adds the yaw and the fog channel |
| `rome-carosello` | `{ from: 21.0, to: 22.0, weather: clear(0.05), sunYaw: -2.896, baseCloud: 0.12 }` | LAYOUT: `clear(0.2)`, no yaw; the yaw places the moon |
| `rome-cupolone` | `{ from: 17.77, to: 19.10, weather: clear(0.05), sunYaw: 0.681, baseCloud: 0.15 }`, `deadline: 19.10` | LAYOUT: 19.0 → the solved deadline, which can't work; `clear(0.15)` |

`AFTER_RAIN = [{ t: 0, wet: 0.6, rain: 0, cloud: 0.7, fog: 0.35 }, { t: 0.55, wet: 0.42, rain: 0, cloud: 0.45, fog: 0.15 }, { t: 1, wet: 0.3, rain: 0, cloud: 0.3, fog: 0.05 }]`

#### `rome-oro` (the judge's first race)

**LAYOUT's sweep (18.7 → 19.5 at 300°)** puts the sun 3.0–3.9° up during the glide, almost along the wall (normal 25°). The Vittoriano, the Basilica of Maxentius and the Temple of Venus and Rome stand in that direction.
- *Measured:* only **35 %** of the glide-side face (s 470–680, at three heights) is in sun, with a mean N·L of 0.50.
- The sun has set (elevation 0) by Porta Capena, so the Chariot Straight, the Tiber and the tunnel come after sunset.

**The proposal (18.2 → 19.3, `sunYaw` 0.907):**
- The sun is at bearing 309° at the grid and turns to 325° by the line: always behind the start, so the title shot holds.
- During the flight it is 9–10° up at 311–313°. **55 %** of the face is in sun with N·L 0.63; only the Temple of Venus and Rome shades the low west tip.
- Along the lap:
  - the car is in sun from the grid to the landing;
  - in the Colosseum's shadow round the carousel;
  - the Chariot Straight has the sun low ahead, 20° right of the nose and 3.5° up, just behind the Theatre of Marcellus (skyline 4.0°), so the car is in shade under a gold sky;
  - **the R3 flight over the Tiber gets the last direct sun** (1.5° up over a 0.4° skyline);
  - the quay is in the Janiculum's shade (2.7°);
  - the sun touches the horizon (19.1 h) as the car reaches the tunnel;
  - the hairpin and the line are dusk, with the lamps at about 0.7.

**The face against sun bearing and elevation** (*measured*, % of the face in sun / mean N·L; s 470–680, 25 points round the glide side × 3 heights):

| Bearing | 3° | 4° | 6° | 8° | 10° | 12° |
|---|---|---|---|---|---|---|
| 290° | 0 / – | 0 / – | 5 / 0.18 | 23 / 0.47 | 36 / 0.52 | 37 / 0.51 |
| 296° | 8 / 0.18 | 8 / 0.18 | 13 / 0.30 | 28 / 0.53 | 39 / 0.58 | 39 / 0.58 |
| 300° (LAYOUT) | 31 / 0.44 | 31 / 0.44 | 32 / 0.45 | 40 / 0.55 | 44 / 0.58 | 44 / 0.58 |
| 305° | 43 / 0.55 | 43 / 0.55 | 43 / 0.55 | 49 / 0.60 | 49 / 0.60 | 49 / 0.59 |
| 310° | 49 / 0.58 | 49 / 0.58 | 49 / 0.58 | 55 / 0.61 | 55 / 0.61 | 55 / 0.61 |
| 315° | 51 / 0.65 | 51 / 0.65 | 51 / 0.64 | 55 / 0.67 | 55 / 0.66 | 55 / 0.66 |
| 320° | 56 / 0.66 | 56 / 0.66 | 56 / 0.66 | 59 / 0.67 | 59 / 0.67 | 59 / 0.66 |
| 330° | 67 / 0.68 | 67 / 0.68 | 67 / 0.68 | 67 / 0.67 | 67 / 0.67 | 67 / 0.66 |

- The face's normals run from 295° at the west tip through 25° in the middle to 115° at the east tip, so its east third can't be lit by a north-west sun at all.
- 312° at the glide keeps the sun within 14° of dead astern at the grid (the road heads 115°), which is LAYOUT 5's title shot.
- **An option for the lead:** about 330° (`sunYaw` ≈ 1.22) lights 67 % of the face. The cost: the sun sits about 30° off the grid's back, and 19° left of the nose at the R3 lip (not re-measured for the rest of the lap).

#### `rome-cupolone` (the sun on St Peter's dome)

- **The dome:** lantern top at y 173.1 (ground 37.1 + 136). From the Chariot Straight it is 2,231–2,480 m away at bearing 303.4–304.0°, the lantern 3.7–4.1° up.
- **Why LAYOUT's sweep can't work:** the sun is that low only near 18.71 h, so a sweep starting at 19.0 never reaches the dome.
- **The aim:** the disc's centre 1.2° above the lantern. The disc's radius is 1.52°, so the lantern pokes into its lower edge: "sitting on" the dome. `sunToward` gives **18.713 h, `sunYaw` 0.681** (from s 1825).
- **Pace matters:** a sunset event's clock is `time / targets[0]`, so where the sun stands depends on the player's pace.
  - Targets assumed: Gull's ratios on 2 × 95.9 s, `[232.5, 209.5, 193.5, 180.5]` s.
  - The AI reaches the straight's middle on lap 2 at 153.1 s (standing lap 102.6 s + 50.5 s).
  - The sweep is solved for the **silver** pace, with the deadline at **19.10 h** (the sun's elevation reaches 0 at the deadline: "beat the sunset" is literal).

| Pace | Hour on the straight, lap 2 | Sun centre vs the lantern |
|---|---|---|
| bronze | 18.817 | on it (−0.17°), 1.45° right: the lantern inside the disc |
| **silver** | 18.713 | **1.20° above, centred: the disc sits on the dome** |
| gold | 18.641 | 2.15° above, 1.0° left |
| platinum | 18.582 | 2.92° above, 1.8° left |

- **On lap 1's straight** (about 18.1 h at silver pace) the sun is about 13° up and 8° left of the dome: it sinks toward the dome as the race goes on.
- **If the targets change,** recompute: `from = (18.713 − f·19.10)/(1 − f)` with `f = (t₁/194.3)·153.1/t₀`, where t₀ and t₁ are the bronze and silver targets in seconds.

#### `rome-carosello` (night drift)

- From 19.1 h on, the moon is fixed at elevation 20.1°, bearing `292.9° + sunYaw`.
- `sunYaw` −2.896 puts it at **127°**: right over the Colosseum seen down the Fori (the amphitheatre is at 126.7°, 517 m, its rim 6.4° up). The moon stands 13.7° above the rim, at the top of the chase camera's frame, every lap.
- Its light (`sun '#8fa6ff'`, `sunI` 0.18) comes from behind the Colosseum, so the face the player sees is lit by the floodlights only (9.2).

#### `rome-sampietrini` (time attack, after rain)

- With `sunYaw` 0.30 the sun is at 121–132°, 13–23° up.
- At the start in the Circus (heading 298°) it is dead behind the car.
- On the Fori (p 0.51–0.60, 7.61–7.68 h) it stands **over the Colosseum, 18–19° up and 12–13° right of the nose**. Its reflection runs down the wet sampietrini toward the camera, with the amphitheatre backlit.
- With LAYOUT's default yaw (0) the sun is 17° left of the Colosseum at the same height, a weaker frame.
- The storm channel (0.7 → 0.3) greys the sky at the start and clears it. The fog channel (0.35 → 0.05) burns the river mist off: 32 % fogged at 600 m at the start, 13 % at the end (*measured*).
- Steam rises from sunlit wet stone (8.1).

#### `rome-trionfo` (sprint, morning)

- The default `sunYaw` is right: the sun is at 136–147°, 39–46° up, behind the car at the start.
- On the Fori the sun is 26–28° right of the nose and high: a crisp, shadowed postcard Rome.

## 7. Weather

| Weather | Used by | Recipe |
|---|---|---|
| Clear golden air | `rome-oro`, `rome-cupolone` | `clear(0.05)` + `baseCloud` 0.2 and 0.15 (cirrus that catch the gold) |
| Clear morning | `rome-trionfo` | `clear(0.05)`, `baseCloud` 0.15 |
| **After rain** | `rome-sampietrini` | `AFTER_RAIN` (6.2): wet 0.6 → 0.3 (grip 0.83 → 0.92), storm 0.7 → 0.3, fog 0.35 → 0.05. Mist banks on the Tiber and the Circus floor; steam; drips |
| Clear night | `rome-carosello` | `clear(0.05)`, `baseCloud` 0.12 |

- **Not used:**
  - **Rain falling:** the engine draws wetness, puddles and fog, not drops. If the lead adds a storm, the shared `STORM` presets work, and the travertine looks superb wet.
  - **Snow:** wrong for Rome.
  - **Scirocco** (Madrid's `dust` ask): an ochre haze `#d8b888` at `dust` 0.4 for a future event. No Rome event needs it.
  - **Heat shimmer:** a post pass for a midday event Rome doesn't have.
- **Mist banks** (Japan's, reused) in `rome-sampietrini`, Medium and up:
  - 6 soft quads. Four on the Tiber at (−230, 380), (−225, 470), (−235, 560) and (−250, 650), each 90 × 14 m along the flow at y 1–4 (all four checked in the water with `inRiver`; the second is in the channel east of the island). Two on the Circus floor at (124, 727) and (248, 793), 70 m either side of the centre on its long axis (bearing 118°), 120 × 30 m at y 10.5–13 (the floor is y 10);
  - colour `#dfe3e8`;
  - opacity `0.55·fog / 0.35`, so they fade as the `fog` channel falls.

## 8. Particles and small life

### 8.1 What lives in Rome

All of these are art extras, built after the first frame.

| Effect | When and where | Look and behaviour | Low / Medium / High / Ultra | Draws | Triangles (Medium) |
|---|---|---|---|---|---|
| **Starling murmuration** (*storni*) | 18.2–19.7 h (`rome-oro`, `rome-cupolone`): one flock over the Circus (centre (186, 760), y 60–110), one over the Tiber at the island (−240, 450), y 50–90 | Birds 0.35 m across, `#1a1612` silhouettes. One InstancedMesh of 2-triangle "v" shapes animated in the vertex shader (no CPU). Each bird sits at its own phase on an ellipsoid (120 × 40 × 80 m) whose centre drifts on a slow Lissajous path (periods 47 s and 61 s, amplitude 90 m). A fold wave squeezes one axis by 0.4–1.0 travelling across the flock in 9 s, so it "breathes". Wings flap at 9 Hz. Fades in over 18.2–18.5 h and out over 19.4–19.7 h | 0 / 600 / 1,200 / 2,000 | 1 | 1.2 k |
| **Day birds**: gulls, swifts, pigeons, parakeets | Gulls (`#f2f0ea`, wings `#9aa0a8`, 1.2 m) circle the Tiber and the Vittoriano by day and at golden hour. Swifts (`#24201c`, 0.4 m) shriek in fast arcs over the fora and the Palatine at 17.5–19.6 h. Pigeons (`#8a8e96`) burst up from Piazza Venezia when a car passes within 12 m. Monk parakeets (`#5fae3c`) flit between the pines by day | One InstancedMesh: 6 triangles each (body and two wings), the type per instance. CPU: circles and arcs, plus the pigeons' flee rule | 12 / 40 / 70 / 100 | 1 | 0.24 k |
| **Plane leaves** | The Lungotevere and the quay (s 2233–2585), the isola, and the Tiber (floating, 4.2) | Quads 12 cm, `#c8a040` / `#a8782c` / `#8c9a3c`. They fall at 0.6 m/s with flutter. Cars throw them: a passing car adds 30 % of its velocity within 6 m. Simulated on the CPU like `tyreFx` | 0 / 150 / 300 / 500 | 1 | 0.3 k |
| **Soft particles**: fountain spray, *nasoni*, steam, splash | Piazza Venezia's fountain (r 13 at (0, 0)): 3 jets to 4 m, mist `#f4f8fa` at 0.35 alpha. Steam (`rome-sampietrini` only) where wet > 0.3 and the road is sunlit: wisps 1–2 m tall, `#f2f2f0` at 0.18, drifting up at 0.3 m/s within 40 m of the car. The splash (4.2) | `tyreFx`'s soft-quad mode | 0 (a static spray mesh in the landmark) / 160 / 280 / 400 | 1 | 0.3 k |
| **Rose petals** | `rome-trionfo` only: thrown by the spectator groups near the sprint's finish (LAYOUT 4.2) as the leader passes | Japan's petal Points, recoloured: `#c83a4a` 50 %, `#e88aa0` 30 %, `#f0e6d8` 20 % | 0 / 0 / 300 / 500 | 1 | – |
| **Mist banks** | `rome-sampietrini` (7) | Japan's | 0 / 6 / 6 / 6 | 1 | – |
| **Dust motes** in sunbeams | 17.5–19.0 h, the Colosseum's arcades, the fora, the Basilica's vaults | Points `#ffe2b0`, 3 px, slow Brownian drift, lit only in sun (N·L to the camera) | 0 / 0 / 200 / 300 | 1 | – |
| **Moths at the lamps** | Night, within 3 m of lamp heads | Shares the motes' Points | 0 / 0 / 0 / 60 | (in the above) | – |

- **No fireflies** (wrong season, wrong place) and **no tumbleweeds** (wrong country).
- **Cats in the ruins** are props, not particles (12.2): 6 sleeping cats on fora ruins, one InstancedMesh of 140 triangles each, Medium and up (1 draw).

### 8.2 The festival banners (LAYOUT's `vexilla`)

LAYOUT 2.4 has them: plain crimson-and-gold cloth (its `#7a1f1f` and `#d9a441`), no lettering, no emblems. The only addition is motion: Rome's art can sway the cloth in its vertex shader (0.3 m at 0.8 Hz, growing toward the hem), at no extra draw.

## 9. Night lighting

### 9.1 Street lamps (`lampZones`; colours with the A8 ask)

| Route, zone | s | Spacing / side | Style | Colour (A8) | Heads |
|---|---|---|---|---|---|
| anello Z1 **(changed: 0–414 → 0–1250)** | 0–1250: the Fori, the gate stretch, **round the Colosseum** and the Arch | 30 m, both, staggered (`stagger`) | Roman lantern on a cast-iron candelabra, 6 m (`#2a2826`) | `#ffc27a` | 84 |
| anello Z2 | 2233–2585 (the Lungotevere ramp and quay) | 25 m, right (side 1) | embankment globe lamp, 4.5 m | `#ffd08a` | 15 |
| anello Z3 | 2585–2765 (the Traforo) | 12 m, both | wall lamps at the springing line, 4.5 m | **sodium `#ffae52`**: the classic Italian tunnel glow | 30 |
| anello Z4 | 2850–3156 (Piazza Venezia) | 30 m, both | candelabra | `#ffc27a` | 22 |
| trionfi | 630–982 (25, 1), 982–1162 (12, 0), **1247–2803 (30, 0) (changed: was 1247–1967)** | | the same three styles | | 149 |

- **Why Z1 grows:** the `rome-carosello` drift zone (690–1070) had no lamp zone. At night it would be lit only by headlights, under a floodlit Colosseum that lights no road. The routes are held to 4 zones, so Z1 grows rather than a fifth being added. The Circus (1630–2020) stays dark on purpose: a black valley under the floodlit Palatine and obelisk.
- **Lamp posts:** LAYOUT 4.2's `lamppost` prop (cast iron, `#2a2826`), placed along the zones in the styles above.
- **Glows:** an instanced additive sprite per head, 1.4 m, the zone's colour × `lights` (1 draw on every preset). The far domes' lanterns share it.
- **Without A8:** the road shader uses one colour (`CitySky.lamp`, `#ffc27a`) and one spacing for every pool, so LAYOUT's per-zone spacings (30, 25 and 12 m) need A8 too. The tunnel loses its sodium cast on the road; its vault can still carry a `#ffae52` lamp band (9.3).

### 9.2 Floodlit monuments

These are emissive terms in the landmark materials, driven by `atmo.lights`. They cost no draws.

| Landmark | Floodlight (emissive = colour × strength × `lights`) |
|---|---|
| **Colosseum** | the arch voids' inner faces (all bays, lower three tiers) `#ffb862` × 1.6, the travertine "lit from inside"; the outer face `#ffd9a0` × 0.55 × (1 − y/48)^0.8 (uplit from the piazza) |
| **Vittoriano** | the marble `#f4efe6` × 0.45; the colonnade band 1.5 × that; the two quadrigae `#fff2dc` × 0.6 |
| Fora columns and the Basilica's vaults | `#ffcc88` × 0.5 × (1 − y/h)^1.2 (ground uplights) |
| Arch of Constantine, Arcus Neroniani | `#ffd59a` × 0.5 from below |
| Theatre of Marcellus, Ponte Fabricio | `#ffc888` × 0.45 inside the arches |
| St Peter's dome (far LOD), Castel Sant'Angelo | `#ffe8c4` × 0.6 |
| Trajan's Column, the Circus obelisk | `#ffe2b0` × 0.55 |

### 9.3 Windows, tunnel, signs

- **Palazzo windows:** in the palazzo atlas,
  - 45 % of windows lit `#ffcf8a` × 0.9 × `lights` (per instance and window hash);
  - 30 % show closed *persiane* (louvred shutters) with three thin light slits;
  - the rest are dark.
- **The Traforo:** the vault's material carries a 12 m-period lamp band (a 0.6 m bright stripe `#ffae52` × 1.2 at the springing line, falling off over 2 m). At any hour it reads as a lit tube, with no extra draw.
- **Shop and café signs:** fictional names and generic words only, no brands. One InstancedMesh of 24 quads from a 1024 × 256 canvas strip of 8 signs, emissive × `lights`. 1 draw, Medium and up.

| Sign | Colour |
|---|---|
| "Caffè Tiberino" (script) | `#fff0d8` |
| "Osteria del Pino Storto" | red `#ff4a3a` |
| "Gelateria Tiberina" | pink `#ff7ab8` |
| "Forno del Foro" | amber `#ffb040` |
| "Trattoria Ai Sette Colli" | green `#4aff9a` |
| "BAR" | white `#f4f4ff` |
| "Tabacchi" (a white T on navy, the generic Italian sign) | |
| a pharmacy's green cross (the generic symbol) | `#3cff6a` |

- **Where the signs go:** on palazzi along Via del Teatro di Marcello (s 2459–2585), the Forum Boarium (2020–2230) and the west side of Piazza Venezia. None on monuments or churches.

### 9.4 Moon and sky

- In `rome-carosello`, the moon is over the Colosseum (6.2).
- Night `tint` `#d4d0f2` is warmer than the shared `#c4ccff`: Rome's nights are amber, not blue.

### 9.5 The Tiber at night (Madrid's `streaks` ask)

- With the ask, the Z2 lamps and the embankment's own lamps (both banks every 25 m, no road pools) appear as vertical streaks on the river, `#ffd08a`, about 0.6 m wide, broken by the ripples.
- *Fallback:* the env map's night sky only. The river goes nearly black, with the moon's reflection.

## 10. Soundscape

Nothing here plays in tests: the playtest runs headless Playwright with `--mute-audio`, and Web Audio starts only after a user gesture.

### 10.1 `CityAudio` (works with no engine change)

```ts
audio: {
  place: (routeId, s) => {
    const c = routeId === 'rome-trionfi' ? (s + 1603) % 3156 : s;   // the sprint's s on the circuit (LAYOUT 2.3)
    return c >= 414 && c < 2020
      ? 'forest'    // ruins: Colosseum, San Gregorio, Porta Capena, the Circus (cicadas, swifts, birds)
      : 'harbour';  // piazza and river: the Fori, Forum Boarium, the quay, the tunnel, Piazza Venezia
  },
  streams: ['amb_harbour', 'amb_forest', 'amb_night', 'amb_crowd', 'amb_glide'], // no surf, so no 'amb_coast'
  beds: { surf: 0.25, wind: 0.3 },
}
```

- The sprint's first 60 m (before `C(170)`) aren't on the circuit's road; the formula maps them to circuit s 1603–1663, in the Circus, which is where they are.
- LAYOUT 6's three places map onto the engine's two city places: `piazza` and `river` → `'harbour'`, `ruins` → `'forest'`.
- The surf bed (lowpass 420 Hz noise) at 0.25 reads as the Tiber lapping by the river and as the city's low rumble elsewhere. With the `audio` ask, scale it by the distance to the water: full within 40 m, 0.4 beyond 200 m.
- Inside the tunnel (circuit s 2585–2765) the engine bus gets the reverb in 10.2 and the beds duck by 12 dB. *Fallback without the reverb:* ducking only.

### 10.2 Rome's own procedural sounds (Madrid's `audio` ask: `CityAudio.extra?(ctx, bus)`)

| Sound | When, where | Recipe (Web Audio, no files) | Level |
|---|---|---|---|
| Fountains | within 60 m of the Piazza Venezia fountain and the *nasoni* | white noise → bandpass 1.8 kHz (Q 0.7) + lowpass 600 Hz, amplitude-modulated at 3 Hz (depth 0.3), with 1/d falloff | −18 dB at 10 m |
| Cicadas | 10–19 h, near pines (hill, Circus slopes, Palatine) | noise → bandpass 5.5 kHz (Q 4), gated at 40 Hz with a 2 s swell; off at night | −26 dB |
| Crickets | 19.6 h onwards, grass | 4.5 kHz sine chirps, 3 per second in groups of 3 | −30 dB |
| Swifts | 17.5–19.6 h, over the fora and the Palatine | an FM sweep 8 → 5 kHz in 80 ms, bursts of 3–8 every 2–6 s | −24 dB |
| Starlings | near the murmuration (8.1) | a cloud of 3–6 kHz chirps whose density follows the flock's distance | −22 dB at 100 m |
| Gulls | the river and the Vittoriano, by day | a glide 1.6 → 0.9 kHz over 250 ms with harmonics, every 6–15 s | −24 dB |
| Church bells | `rome-oro`: the evening Angelus on the start lights. `rome-sampietrini`: morning bells at 7.5 h. `rome-cupolone`: one deep strike as the sun meets the dome | partials 1, 2.0, 2.4, 3.0, 4.2 × f₀ (220 Hz; 110 Hz for the dome's bell), exponential decay 4 s, sent to a 2.5 s reverb | −20 dB |
| Scooters | piazza places, every 8–20 s, far | sawtooth 90–140 Hz through a 1.2 kHz formant, with a Doppler pass over 3 s | −24 dB |
| City hum | night | brown noise lowpassed at 200 Hz | −30 dB |
| Drips | `rome-sampietrini`, wet > 0.4 | random 2–4 kHz sine plinks, 6 per second within 30 m | −28 dB |
| Tunnel reverb | s 2585–2765 | a 1.8 s synthetic impulse (exponentially decaying noise, lowpassed at 4 kHz) on the engine bus, wet 0.35, ramped over 15 m at each portal | |

*Fallback without `audio`:* the beds and streams of 10.1 only.

## 11. Cost per preset

Medium is the budget; the numbers are *measured* or counted from the tables above.

| | Low | **Medium** | High | Ultra |
|---|---|---|---|---|
| Scenery: worst draws / triangles (3.4) | 56 / 70 k | **101 / 181 k** | 139 / 297 k | 146 / 419 k |
| Scenery: mean draws / triangles, circuit | 37 / 37 k | 60 / 105 k | 73 / 180 k | 77 / 226 k |
| Shadow sets (scenery) | ≤ 3 | ≤ 4 | ≤ 4 | ≤ 4 |
| Shadow-pass triangles (scenery) | ≤ 2.2 k | ≤ 6.8 k | ≤ 17.6 k | ≤ 25.1 k |
| Lamp-head glows (9.1) | 1 | 1 | 1 | 1 |
| Birds (8.1) | 1 | 1 | 1 | 1 |
| Murmuration (golden events) or mist (the morning event); never both | 0 | 1 | 1 | 1 |
| Leaves; soft particles | 0; 0 | 1; 1 | 1; 1 | 1; 1 |
| Signs (9.3); cats (8.1) | 0; 0 | 1; 1 | 1; 1 | 1; 1 |
| Petals (`rome-trionfo`); motes and moths | 0; 0 | 0; 0 | 1; 1 | 1; 1 |
| **Rome's extras, worst event** | **2** | **7** | **8** | **8** |
| Their triangles (birds, leaves, quads, cats; petals and motes are points) | about 0.4 k | about 3 k | about 5 k | about 8 k |
| CPU per frame (estimated) | under 0.05 ms (12 birds) | under 0.15 ms (40 birds, 150 leaves, 160 soft particles; the murmuration runs in the vertex shader) | about 0.3 ms | about 0.4 ms |
| Textures | – | the signs strip, 1024 × 256 RGBA: 1 MB (the sampietrini tile is LAYOUT 4.5's own canvas, inside its 2 MB) | same | same |

- The lamp posts are LAYOUT's `lamppost` prop, counted with LAYOUT's props, not here.
- Floodlights, windows and the tunnel band are material terms: no extra draws.
- The sky tints, fog and weather cost nothing.
- Sound costs no draws: about 12 Web Audio nodes always running, plus short one-shots.
- **Medium, worst frame** (the circuit's grid at golden hour): scenery 101 draws + 4 shadow sets, plus Rome's 7 extras. The coast's playtest frame (190–200 draws) carries 78–103 draws of scenery, so Rome's grid frame sits at the top of the budget, and above it if LAYOUT 4.5's city draws exceed what they replace. The sprint's view down the Fori (circuit s 144) costs the same 101; every other measured view has 28–75 fewer scenery draws (3.4). If the integrated playtest shows the grid over, cut in 3.4's order: the first cut alone saves 5 draws there.
- **Size:** everything is code. Nothing here adds to the first-frame download beyond a few kB of TypeScript.

## 12. Changes

### 12.1 Changes to LAYOUT.md (explicit proposals)

1. **Kind radii and bands** (4.2), from the measured shapes:

   | Kind | Radius: LAYOUT → this file | Bands (scale 1) |
   |---|---|---|
   | pine | 4.0 → **5.1** (LAYOUT's crown band was already 6.5 m wide) | `[[0.5, 0, 11.2], [5.1, 10.8, 14.0]]` |
   | cypress | 1.4 → **0.9** | `[[0.9, 0, 14.2]]` |
   | plane | 4.5 → **4.9** | `[[0.5, 0, 7.0], [4.9, 7.0, 14.2]]` |
   | oak | 3.5 → **3.4** | `[[0.4, 0, 2.7], [3.4, 2.7, 7.6]]` |
   | shrub | 1.2 → **1.5** | `[[1.4, 0, 1.4]]` |
   | ruin | 1.3 → **1.8** | `[[1.6, 0, 2.9]]` |

2. **Planting** (4.2): `pick` as in 3.2, including the far band's two-kind limit and the other-route rule. The shares in LAYOUT's table stay the near band's mix.
3. **`circus` ground:** `#8f9654` / `#b3a865` (2.1).
4. **`rome-oro`:** 18.2 → 19.3, `sunYaw` 0.907, `clear(0.05)`, `baseCloud` 0.2. The face of the glide in sun goes from 35 % to 55 % (6.2).
5. **`rome-cupolone`:** 17.77 → 19.10, `deadline` 19.10, `sunYaw` 0.681, `clear(0.05)`, `baseCloud` 0.15, with the targets assumed in 6.2 (or re-solved by its formula).
6. **`rome-carosello`:** `sunYaw` −2.896 (the moon over the Colosseum), `clear(0.05)`, `baseCloud` 0.12.
7. **`rome-sampietrini`:** `sunYaw` 0.30, and the weather `AFTER_RAIN` with its fog channel.
8. **Weather `cloud`:** every clear Rome event uses `clear(≤ 0.05)` and moves its cover to `baseCloud` (0).
9. **Water** (3.3): `colour '#4f6e52'`, deep `#2a4536`, river `calm` 0.35, pool 0.45; `CityWater` wind 0.30, calm 0.10, roughness 0.12.
10. **Sky** (6): `fogScale` 0.9 → 0.85, and the tints of 6.1. LAYOUT's golden colours go to the 17.9 key and a new 18.4 key; its dusk colours to 19.6.
11. **Lamp zones** (2.4): the circuit's first zone 0–414 → **0–1250**; the sprint's last zone 1247–1967 → **1247–2803**. Per-zone colours with A8.
12. **Audio places** (6): LAYOUT's `piazza`, `ruins` and `river` map onto the engine's places as in 10.1 (`'harbour'`, `'forest'`, `'harbour'`); the tunnel is reverb and ducking.

### 12.2 City-only (Rome's own modules, no engine change)

- `land.ts`: `biome` (LAYOUT's zones), `trees`, and `paint` (2.2).
- `kit.ts`: ground styles, the six kinds' radii and bands, `pick`, the rows fallback, and the lamppost, cat and sign props in `wants`.
- `art.ts`:
  - `kindGeometry` for the six kinds (3.1);
  - the landmark floodlight terms (9.2), palazzo windows, the tunnel band and signs (9.3);
  - art extras: murmuration, birds, leaves, soft particles, petals, motes and mist (8.1).
- `sky.ts`: `ROME_TINTS`, `fogScale`, `lamp`.
- `events.ts`: the five sweeps and `AFTER_RAIN` (6.2).
- `index.ts`: `CityAudio` (10.1), `CityWater` and `WaterBody` values (4.1).

### 12.3 Asks for the lead (each has a fallback; none is needed for Rome to work)

| Tag | What | Rome uses it for | Fallback |
|---|---|---|---|
| A6 | `CityWater.opacity?`, `foam?` (Amazon) | an opaque Tiber, no surf on the quay walls | the wall foot's `paint` turns the foam band into a wet line |
| A8 | `lampZones[].colour?`, and each zone's spacing honoured in the road shader (Amazon) | sodium tunnel, warm Fori, pale Lungotevere; LAYOUT's 30, 25 and 12 m spacings | one colour `#ffc27a` and one spacing for every pool |
| `rows` | `SceneryKit.rows?(track)` (Madrid) | the Lungotevere planes every 12 m | `pick` in a 3 m window: loose lines |
| `paving` | a canvas joint tile for the road (Madrid, Venice) | sampietrini on the Fori, Forum Boarium and Venezia | asphalt tinted `#4d4b4a` |
| `road` | a city asphalt tint (Madrid) | `#3b3a38` | shared asphalt |
| `glow` | `CitySky.skyglow?` (Madrid) | the amber city glow at night | the night keys' horizon |
| `streaks` | lamp streaks on water (Madrid) | the Tiber at night | env map only |
| `stagger` | `side: 0` pools staggered half a spacing (Madrid) | the Fori's alternating candelabra | unstaggered |
| `audio` | `CityAudio.extra?(ctx, bus)` (Madrid) | fountains, cicadas, swifts, bells, scooters, tunnel reverb | beds and streams only |

**In order of value for Rome's look:** A8 and `paving` (the night and the cobbles), then `audio`, `rows` and `glow`. The rest are polish.

## 13. Scripts and outputs (`atmo/`)

| Script | Output | What it measures |
|---|---|---|
| `sun.ts` | `out-sun.txt` | sun and moon per event and route position; the skyline toward the sun (LAYOUT's landmark footprints and the terrain); the lit share of the Colosseum's glide-side face by bearing and elevation; the cupolone solve per medal pace |
| `kinds.ts` | `out-kinds.txt` | the six kinds built with three.js as the coast builds its trees: triangles per LOD, canopy reach, heights |
| `scatter.ts` | `out-scatter.txt` (`CUT=1`: `out-scatter-cut.txt`) | `pick`, the rows and the placement on both routes; items per kind; draws, shadow sets and triangles in view from 8 + 3 viewpoints per preset |
| `palette.ts` | `out-palette.txt` | Rome's `fogD` merged onto the shared keys; fog at 0.6, 1.3 and 2.4 km at two heights |

- `scatter.ts` labels the sprint's third view "Palatine hill side"; it is really circuit s 144, looking down the Fori (sprint s 1697).
- `atmo/node_modules` is a symlink to the game's `node_modules`, so three.js loads. All scripts only read the game's code.
