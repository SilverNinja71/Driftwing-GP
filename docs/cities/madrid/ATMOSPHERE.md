# Madrid: atmosphere and nature

The atmosphere and nature specialist's design for Madrid in Driftwing GP. Read `LAYOUT.md` first: every
place, coordinate and route position (`s`) here is taken from it. All colours are sRGB hex (convert them
with `new THREE.Color(hex)` as `tod.ts` and `terrainMesh.ts` already do); distances are metres; hours are
game hours. Every number was either measured with the scratch scripts in `atmo/` (listed in section 13) or
copied from the game's code on `main`.

## 0. What I assumed

- **The framework.** The Japan framework (`scratchpad/japan/DESIGN.md`, section 1) appeared while this
  was being written; everything here is mapped onto it. Madrid's data goes in `src/cities/madrid/`:
  `sky.ts` (`CitySky`: key tints, `lamp`, `alpenglow`), `land.ts` (`biome`, `paint`, `waters`), `kit.ts`
  (`SceneryKit`: kinds, radii, TV bands, ground styles, `pick`), `index.ts` (`backdrop`, `audio`), the
  routes' `lampZones`, and `art.ts` (tree shapes, birds, fluff, spray, the horizon ring, mist banks). The
  engine underneath is `main`'s: `tod.ts`, `sky.ts`, the shared height fog, `scenery.ts` (instanced kinds
  in 160 m near cells and 400 m far cells, two LODs), `post.ts` and `audio.ts`. What Madrid would need
  from the engine beyond the framework is listed in section 12, split into "Madrid only" and "needs the
  lead", each with a fallback.
- **The season is late May.** Swifts are back and scream over the plazas at golden hour, the poplars along
  the river shed their fluff, the wheat on the meseta is turning gold with poppies in it, and the last snow
  sits on the highest crests of the Sierra. Fixing one season keeps every detail consistent: no autumn
  leaves.
- **Wind.** The evening breeze comes off the Sierra, **from the north-west (315 degrees)**, at 3–5 m/s by
  day and 2 m/s at night. It sets the tree sway, the flags, the drift of the fluff, dust and mist, and the
  direction of fountain spray.
- **Madrid's look in one line:** a cobalt sky over an ochre and terracotta city, clean dry light, sunsets
  of orange and pink with lilac dusks (the skies Velázquez painted), and warm sodium-amber nights on
  freshly hosed streets.

## 1. The signatures

| Signature | Where and when | Section |
|---|---|---|
| Cobalt noon sky, crisp shadows | time attack | 5 |
| The sun dead ahead down the Cuesta, the Palacio del Ocaso and the Basílica lit gold | opener sprint and sunset event | 5, 6 |
| **Calima**: a Saharan-dust afternoon, the sky ochre, the sun a pale disc | drift event | 7.1 |
| Swifts screaming round the towers at golden hour | 17.0–20.5, every route | 8.1 |
| Poplar fluff drifting through low sun along the river | canal, terrace, gardens, avenues | 8.2 |
| A rainbow in the beach jets, placed by real optics | promenade, sun low and behind | 4.3 |
| Hosed-down night streets (`baldeo`) mirroring the neon of the Gran Vía | night circuit | 7.4, 9 |
| The floodlit bowl of La Caldera glowing over the roofs | night | 9.6 |
| Snow-capped Sierra behind the towers, pink at sunset | north views, every event | 5.4 |

## 2. Ground and terrain

### 2.1 Palette

| Name | Hex | Where |
|---|---|---|
| `paving` (granite setts, plazas) | `#8a7c68` | tower plazas, Plaza de la Diosa, Plaza de España, Plaza del Cine |
| `pavingLight` (granite slabs) | `#a39a8c` | pavements beside the avenues, the column's lid, the promenade |
| `kerb` (granite) | `#a9a398` | road kerbs where the road kit draws them |
| `lawn` (irrigated) | `#5d7a34` | Alameda, Jardines de la Cuesta, the river terrace, Plaza de España's garden |
| `lawnDry` (edges, wear) | `#9a9058` | lawn edges and path borders (noise) |
| `albero` (park sand paths) | `#c9b48c` | park and garden paths, the Glorieta island's walks |
| `sand` (the beach) | `#e2cfa4` | Playa de los Surtidores |
| `wetSand` | `#a89470` | 3 m round each jet field and under the jet curtain |
| `dehesa` (dry grass) | `#b8a56a` | Casa de Campo floor |
| `canopy` (holm oak shade) | `#3b4728` | dappled over `dehesa` (2.2) |
| `scrub` (thyme, broom) | `#6b6a40` | escarpment slopes outside the gardens |
| `arkose` (Madrid's granite sand) | `#b89a7a` | bare escarpment, cuttings, path edges |
| `escarp` (sandstone and clay) | `#b88f6a` | the escarpment's steepest faces |
| `wheat` (ripening) | `#b9a85c` | meseta fields |
| `barley` (still green) | `#8f9a52` | meseta fields |
| `ploughed` (red clay) | `#b08a52` | meseta fields |
| `fallow` (straw) | `#c9b37a` | meseta fields |
| `poppy` | `#c8463a` | dots in wheat fields |
| `oliveRow` | `#6b6a40` on `arkose` | a few olive-grove fields on the south-east hills |
| `hillsEast` (dry pasture) | `#a8955e` | the eastern hills |
| `granite` (Sierra) | `#7a7670` | Sierra slopes steeper than 0.6 |
| `pinewood` (Scots pine forest) | `#33452a` | Sierra below 380 m |
| `alpine` (meadow) | `#7c8048` | Sierra 380–440 m |
| `snow` | `#eef2f6` | Sierra crests (2.2) |
| flowerbeds | `#c84a5a` (geraniums), `#e8c040` (marigolds), `#7a5cc8` (salvia) | the Glorieta island, Plaza de España, the Cuesta's terraces |
| canal walls: masonry | `#8e8a82` | both walls, x −1,494 and −1,446 |
| canal walls: coping | `#b0aa9e` | the top 0.5 m of each wall |
| canal walls: waterline stain | `#4a4a42` | 0 to 0.6 m above the water, fading up to 1.2 m |
| canal walls: moss streaks | `#4f5a3a` | vertical noise streaks, 15% of the wall, lower 2 m |

### 2.2 Biomes, ground styles and `paint`

The framework colours the ground per vertex from `land.paint` first, then
`kit.scenery.ground[land.biome(x, z)]` (`GroundStyle`: `base`, `alt`, `mix`, `veg`, `rock`, `beach`). Madrid's
`land.biome` tests these zones in order; `n` is the land's noise, `f` the same at 4x the frequency.

| Biome | Zone | `base` / `alt` | `rock` | `veg` | `paint` (the part the table can't express) |
|---|---|---|---|---|---|
| `canal` | x −1,494 to −1,446 | bed `#3d3a30` / same | `#8e8a82` | 0 | none (the water covers it) |
| `beach` | x −1,419 to −1,325, z 450 to 860 | `sand` / `sand` | `arkose` | 0 | `wetSand` within 3 m of a jet field or the curtain |
| `terrace` | h < 12 and x > −1,446, outside the beach | `lawn` / `lawnDry` (mix 0.3) | `arkose` | 1 | `albero` paths where `abs(sin(z * 0.035 + n * 2)) < 0.06` (winding along the river) |
| `garden` | Jardines de la Cuesta, x −1,300 to −920, z −130 to 250 | `lawn` / `lawnDry` (mix 0.25) | `arkose` | 1 | `albero` walks where `fract((h + n) / 4) < 0.18` (one per 4 m terrace); flowerbeds (the three colours) where `f > 0.93` |
| `escarpment` | slope > 0.35, or 10 < h < 40 west of x −1,000 | `scrub` / `arkose` (mix 0.4) | `escarp` | 0.6 | none |
| `dehesa` | Casa de Campo, x < −1,494 | `dehesa` / `#a8955e` | `granite` | 1 | the canopy dapple `mix(dehesa, canopy, smoothstep(0.55, 0.7, fbm(x / 9, z / 9)))`; on far chunks it averages to a forest olive, so with the groves (section 3) the hills read as woodland |
| `park` | Parque de la Alameda, x 140 to 1,100, z −420 to 250; Plaza de España's garden, x −850 to −750, z −55 to 35 | `lawn` / `lawnDry` (mix 0.2) | `arkose` | 1 | `albero` paths on a 60 m grid, `min(fract(x / 60), fract(z / 60)) < 0.05` |
| `avenue` | 30 m either side of the avenue stretches in 3.2 | `pavingLight` / `paving` (mix 0.3) | `granite` | 0.3 | none |
| `plaza` (the plateau city) | h ≥ 40, x −1,000 to 1,600, z −2,000 to 900 | `paving` / `pavingLight` (mix 0.3) | `granite` | 0.3 | none (most of it sits under blocks) |
| `sierra` | z < −2,500, or h > 120 | `pinewood` / `#3f5230` (mix 0.4) | `granite` (slope > 0.6) | 1 | `alpine` from 380 to 440 m; snow patches `snow · smoothstep(400, 460, h + n · 50)` (late May: only the top crests at 480 m) |
| `meseta` | everything else | `wheat` / `fallow` | `arkose` | 0.8 | the field patchwork: cells on a jittered 180 m grid (`floor((x + 37 sin(z / 90)) / 180)`, `floor(z / 180)`), each picking by hash `wheat` 40%, `barley` 20%, `fallow` 20%, `ploughed` 15%, olive grove 5% (`oliveRow` dots every 8 m on `arkose`); poppies where `f > 0.97` inside wheat cells; east of x 1,600 mix `hillsEast` 50% in |

The road keeps its shared material. Optional: Madrid's asphalt tinted to `#3a3734` (warm) and its shoulder
gravel to `arkose`, if the framework gives the road a city tint.

## 3. Vegetation and scatter

### 3.1 The kinds

Five kinds (the framework allows six; the sixth slot stays free, because every kind costs calls per cell).
The three new ones were built with copies of `scenery.ts`'s own `blob`/`trunk`/`assemble` helpers
(`atmo/trees2.ts`), so their triangle counts are real. The stone pine and the cypress are the coast's
shapes: the coast's art is deleted in the framework's step 7, so Madrid's `art.ts` keeps its own copies.

| Kind | LOD0 / LOD1 tris | Height, radius (`kit.scenery.radius`) | TV bands `[r, y0, y1]` | Colours | Sway (`aSway`) |
|---|---|---|---|---|---|
| `plane` (London plane, pollarded) | 340 / 64 | 9.4 m, 4.0 | `[[0.4, 0, 4.2], [4.0, 4.2, 9.4]]` | foliage `#577a31`; bark mottled `#a59c84` 45%, `#d4cbb0` 35%, `#7f7a62` 20% | 0.9 |
| `poplar` (white poplar) | 296 / 44 | 18.0 m, 3.1 | `[[0.35, 0, 6], [3.1, 6, 18]]` | foliage `#7c9066`; trunk `#d2d2c6` with `#4a4a44` lenticels (18%) | 1.25 |
| `grove` (five crowns of holm oak and stone pine as one instance) | 320 / 40 | 7.1 m, 10.8 | `[[10.8, 0.5, 7.1]]` | crowns `#3f4c2f`, `#33452a`, `#3a4a2c`; trunks `#4e463c` | 0.5 (LOD1 0.3) |
| `pine` (stone pine, the coast's) | 472 / 50 | as built, 4.6 | `[[0.45, 0, 9.6], [4.3, 8.7, 11.7]]` | as built | as built |
| `cypress` (the coast's) | 192 / 90 | as built, 0.95 | `[[0.95, 0, 11.1]]` | as built | as built |

Geometry recipes (the builder can paste `atmo/trees2.ts`):
- **plane:** trunk 3.8 m, radius 0.32 to 0.24, 6 sides (LOD1: 4); three limbs 2.6 m long, radius 0.17 to
  0.10, tilted 0.5–0.6 rad, at yaws 0.3, 2.4 and 4.3 (none on LOD1); crown: three icosahedron-detail-1 blobs
  (radii 2.4, 2.0, 2.0) and two detail-0 blobs (1.8, 1.8) round (0, 6.7, 0), lump 0.32; LOD1: two detail-0
  blobs (3.3 and 2.4).
- **poplar:** trunk 7.5 m (LOD1 6 m), radius 0.30 to 0.16, 6 sides (LOD1 4); crown: three detail-1 blobs
  stacked at 7.6, 10.8 and 14.0 m (radii 2.4, 2.5, 2.0, stretched 1.25x upright) and a detail-0 tip at 16.4
  m; LOD1: one detail-0 blob at 11 m, radius 2.6, stretched 2.7x.
- **grove:** five trunks (1.9 m, 4 sides) at (0, 0), (7.5, 2.5), (−6.5, 3.5), (2.5, −7), (−4, −5.5), each
  under two detail-0 blobs (crown radius 2.8–3.6 m, lump 0.4); LOD1: two flattened detail-0 blobs, 8.5 x 3.2 x
  7.5 and 4.5 x 2.6 x 4.0. `assemble()` points the normals outward from the crown centre, which hides the
  coarse facets of detail-0 blobs.

Not used: single holm oaks (the grove replaces them at a fifth of the calls), palms (not Madrid's river),
and a Judas tree (430 / 50 tris, blossom `#c4528f`): it would be a sixth kind in the Cuesta's cells, where
the calls peak. It is the first thing to add if a later budget allows.

### 3.2 Where they grow

The framework's scatter (`placeScenery`) visits a jittered grid in two bands round the active route: 6.5 m
cells (42.25 m² each) up to 150 m from its centre line, then 14 m cells (196 m²) up to 720 m, and asks
`kit.scenery.pick(biome, x, z, slope, h, roadDist, rnd)` for a kind. Madrid's `pick` returns the zone's
kind with probability `p = cellArea / N`, where N is the zone's area per tree below, and `null` otherwise.
The game's own checks (4 m from the corridor edge plus `PLACE_MARGIN`, the glide lane) still apply.

| Zone (biome) | Area | Kind | N (m² per tree) | p near / far | Count (both routes, density 1) |
|---|---|---|---|---|---|
| **Avenue rows** (`avenue`) | Paseo s 560–690 and s 1,150–1,840 (the Gran Paseo either side of La Caldera, past the underpass, to the Diosa); Anillo s 0–650 (Acacias north), s 1,390–1,540 (its Gran Paseo leg) and s 2,030–2,494 (Calle del Coso, Acacias south) | plane | a row each side, trunk 18.5 m from the centre line, every 10 m, the sides staggered 5 m | rows (below) | 347 |
| Alameda belts (`park`) | west belt x 140–170, z −420 to 250; north belt x 170–1,100, z −420 to −390 | plane | 200 | 0.21 / 0.98 | 241 |
| Alameda interior (`park`, more than 30 m inside) | x 170–1,100, z −390 to 250, minus the lake (x 420–620, z −110 to −50) | grove | 4,000 | 0.011 / 0.049 | 146 |
| Plaza de España's garden (`park`) | x −850 to −750, z −55 to 35 | plane | 200, clear of the monument and its pool | 0.21 / – | 45 |
| Jardines de la Cuesta (`garden`) | x −1,300 to −920, z −130 to 250 | cypress 65%, pine 35% | 700 | 0.06 / 0.28 | 188 |
| Canal west bank (`dehesa`, x −1,520 to −1,496) | x −1,508, z −1,000 to 1,300 | poplar | a row every 11 m | rows | 210 |
| Canal east bank (`terrace`) | x −1,452, z −994 to 300 (north of the River Bend; the promenade's river edge is open) | poplar | a row every 11 m | rows | 119 |
| Back of the beach (`beach`) | x −1,330, z 450 to 860 | pine | a row every 12 m | rows | 35 |
| River terrace, "the pine walk" (`terrace`) | x −1,420 to −1,300, z −600 to 450 | pine | 900 | 0.047 / 0.22 | 133 |
| Casa de Campo (`dehesa`, west of x −1,545) | x −2,400 to −1,545, z −1,000 to 1,600 | grove (about 5 trees each) | 2,000 | 0.021 / 0.098 | 1,112 |
| | | | | **total** | **2,576** |

**Rows** need exact places, which a random grid can't give. Madrid asks the lead for an optional
`SceneryKit.rows?(track): { x, z, kind, scale }[]` whose items join the same cells, LODs and checks (12.3 `rows`).
Rows set `keep = 0` on even items and `0.99` on odd ones and are kept whole from Medium up: Low keeps every
other tree (20 m apart), Medium and up keep all. **Fallback** without `rows`: `pick` returns `plane` with
p 0.8 where 17.5 m < `roadDist` < 19.5 m in `avenue` (and `poplar` within 5 m of x −1,508 and x −1,452):
loose, slightly irregular lines.

**Both routes share one world.** Each route scatters only round itself, so `pick` must refuse points within
14 m of the *other* route's centre line (a polyline of both routes' control points kept in the kit);
otherwise a tree placed for the sprint could stand on the circuit's Acacias.

**No trees** on the Gran Vía (facades at 14.5 m), in the tower district's plazas (planters only, as props),
on La Caldera's plazas, on the Glorieta's island (flowerbeds only, 2.2), round the Plaza de la Diosa (the
road wraps 83 degrees round it), within 45 m of the circuit's start and its crowds (−280, −1,000), or on
the rail bridges (z −1,500 to −1,440 at x 0 and −280). The escarpment outside the gardens is scrub
ground, not instances. The Sierra and the meseta are terrain colour only: they lie beyond every preset's
scenery distance.

### 3.3 Cost (measured)

`atmo/scatter6.ts` places the zones above, keeps for each route only what its own scatter would (within
720 m of its centre line, far beyond 150 m), buckets them as `buildScenery` does (160 m near cells, 400 m
far cells, one instanced mesh per kind per cell, LOD1 when a near cell's nearest tree is past 0.6 x the
scenery distance), and counts what the race camera (7 m behind the car, 91.5 degrees wide on 16:9) draws
every 25 m along both routes:

| Preset | Trees kept (Paseo / Anillo) | Calls: median / p95 / max | Triangles: median / p95 / max | Shadow casters in the box (max) |
|---|---|---|---|---|
| Low (density 0.45, 380 m) | 724 / 157 | 3 / 14 / 20 | 6.4k / 18.6k / 20.6k | 15 trees |
| Medium (0.75, 650 m) | 1,330 / 305 | 8 / 26 / 34 | 24.0k / 51.2k / 57.4k | 28 trees |
| High (1.0, 850 m) | 1,610 / 345 | 11 / 34 / 43 | 31.6k / 79.0k / 89.5k | 28 trees |
| Ultra (1.25, 1,100 m) | 1,610 / 345 | 14 / 43 / 51 | 38.7k / 97.5k / 109.6k | 28 trees |

(Ultra keeps no more trees than High: `keep` is below 1, so any density of 1 or more keeps everything;
Ultra only draws further.)

The busiest views are the Plaza de España corner and the Cuesta (Paseo s 2,750–2,950), looking over the
gardens, both banks and Casa de Campo. The towers, the Gran Vía and La Caldera are behind the camera
there, so the frame as a whole stays inside the budget. The circuit is an urban lap and carries few trees
(on Medium at most 10 calls and 40k triangles; the sprint's median is 14 calls and 29k). Shadow casters add at most 5 calls (one set per caster kind) and about 10k
triangles on Medium.

The first naive plan (double avenue rows, the full-detail plane at 568 tris, single holm oaks and pines at
1 per 450 m² across Casa de Campo, scrub bushes on the escarpment) measured 47 calls and 177k triangles at
p95 on Medium; the groves, slim kinds, single rows and per-route scatter bring it to 26 and 51k.

## 4. Water

### 4.1 Waters in the land

Madrid has no sea plane (`land.seaLevel = null`). Its waters are `land.waters` (drawn by the framework's
`waters.ts`) plus flat pools inside landmark kits:

```ts
waters: [
  // the Manzanares in its channel (LAYOUT 3.2): one straight ribbon, flowing gently south
  { id: 'canal', kind: 'river', level: 0, line: [[-1470, -4200], [-1470, 4200]], half: 24, colour: '#24443c', calm: 0.6 },
  // the Fuente de la Diosa's round basin (LAYOUT says y 43.5; 43.3 keeps it under the plaza round it)
  { id: 'diosa', kind: 'pond', level: 43.3, ellipses: [{ x: -48, z: 0, rx: 18, rz: 18 }], colour: '#3e6f78', calm: 0.45 },
  // the Alameda's lake, 200 x 60 at (520, -80), as three lobes
  { id: 'alameda', kind: 'pond', level: 44.9, ellipses: [{ x: 455, z: -80, rx: 40, rz: 28 }, { x: 520, z: -80, rx: 45, rz: 30 }, { x: 585, z: -80, rx: 40, rz: 28 }], colour: '#2c4a3a', calm: 0.7 },
],
```

**The framework's water rule** (a body's level is above the land at its centre and at or below the land
just outside it) holds for the canal as LAYOUT's land stands (bed −3.5, banks 7.0). It fails for both ponds,
because the land has no hollow under them (`atmo/ponds.ts`, sampling LAYOUT's `madridHeight`):

| Pond | Land just outside (min / max) | Land inside | Level | Hollow the land needs (12.1) |
|---|---|---|---|---|
| Diosa basin | 43.34 / 43.81 | 43.44–43.66 | 43.3 | a dish to 42.4 inside r 17, back to the plaza by r 18; the basin's 0.6 m stone rim is the Diosa's kit |
| Alameda lake | 44.97 / 45.53 | 45.13–45.43 | 44.9 | a bowl 1.6 m below the land inside the lobes, easing back over their outer 4 m |

`CityWater` (the style `water.ts` takes): colour `#24443c`, deep `#14302a`, wind 0.22, calm 0.08, roughness
0.09.

**Rectangular pools** are flat quads in their landmark's merged mesh, sharing the landmarks' glossy
material (no extra call): the Templo de Poniente's reflecting pool (120 x 40 at (−950, −220), y 46.4,
`#1e3438`, roughness 0.03: it mirrors the sunset through the env map), Plaza de España's pool (`#3a6266`) and
the beach's wet film round the jet fields (`#5fb3b0`, roughness 0.04). The land under the temple's pool falls
from 46.39 to 45.54 m towards its west end, so the pool sits in the temple kit's stone terrace (a note for
the landmark designer, not a land change).

At night, if the water material has a light-streak term (as the harbour had), feed it the nine globes of
the Puente de las Nueve Lunas (9.7) and the promenade's lamps (12.3 `streaks`); otherwise the env map's
night sky is enough. **Cost:** `waters.ts` makes one mesh per body (Japan counts its pond as 1 call), culled
off screen: the canal, the basin and the lake are 3 calls at most, usually 1–2 in one frame. With the jets
that is LAYOUT's "water and jets 3", 4 at the very most.

### 4.2 Fountains

| Fountain | Where | Jets |
|---|---|---|
| Fuente de la Diosa | the basin at (−48, 0) | 8 arcing jets 3 m high from the rim towards the goddess, one 4 m central plume; uplit gold at night (9.8) |
| Beach jet fields | three fields of 7 x 4 nozzles on the beach | 1.5–3 m, pulsing in rows |
| Jet curtain beside R3 | 120 m along the promenade's left | 8–14 m; height `11 + 3 sin(0.35 i − 2.2 t)` per jet `i`: a wave that runs south with the cars |
| Plaza de España | in its pool | 6 low jets, 1.5 m |

**Jets** are thin tapered tubes (6 sides, 4 rings, 48 tris), merged per site into one geometry with a jet
index attribute; the vertex shader sets each jet's height and the fragment shader scrolls a noise for the
falling water (unlit, `#eaf6ff`, alpha 0.55, additive 30%). All jets in the city: about 125, 6k triangles,
**1 call**. Low freezes them (static heights, no scroll).

### 4.3 Spray and the rainbow

Spray is one `Points` system (1 call) at whichever site is within 150 m of the camera: 400 points on
Medium, 800 on High, 1,000 on Ultra, none on Low; `#f4fbff`, alpha 0.35, 0.15–0.4 m, ballistic in the
vertex shader from the nozzle positions, pushed 0.6 m/s down-wind.

**The rainbow costs nothing extra**: the spray and jet fragment shaders add it where real optics put it.
With `A = -sunDir` (the antisolar direction) and `v` the unit vector from the camera to the fragment:

```glsl
float th = degrees(acos(clamp(dot(v, A), -1.0, 1.0)));
float bow = smoothstep(39.5, 40.5, th) * (1.0 - smoothstep(42.5, 43.5, th));
vec3 band = spectrum(clamp((th - 40.5) / 2.0, 0.0, 1.0)); // violet at 40.5 deg to red at 42.5 deg
float sunUp = smoothstep(0.0, 3.0, sunElevDeg) * (1.0 - smoothstep(38.0, 42.0, sunElevDeg)) * clamp(sunI / 2.0, 0.0, 1.0);
col += band * bow * 0.6 * sunUp;
```

On the opener at R3 (about 18.6 h, sun 6 degrees up in the west-south-west), the antisolar point is low in
the east-north-east, so the bow shows in the curtain when looking back north-east: in the mirror, replays,
the cinematic camera and photo mode. It never appears where physics says it can't.

## 5. Sky and fog

### 5.1 Madrid's time-of-day keys

`sky.keys` is a `KeyTint[]` on the shared `KEYS` in `tod.ts` (the framework's `cityKeys` merges it once per
city; a field left out keeps the shared value). Every hour is an existing key, so nothing is inserted.
Compared with the shared table: the noon sky is a deeper cobalt (dry plateau air), the ground bounce is
ochre, the afternoon and golden hour are a touch more saturated, sunset is more orange with a pinker away
side, dusk is lilac, and the night horizon is a warm purple (the city's glow) with fewer stars. The fog
density is set per key, so `fogScale` is 1.

```ts
export const SKY: CitySky = {
  fogScale: 1,
  lamp: '#ffc070',        // sodium amber: road pools (9.2) and lamp heads (9.1)
  alpenglow: '#ffb4a0',   // the backdrop's snow while the sun is within 6 deg of the horizon (5.4)
  keys: [
    { h: 0, zenith: '#050816', horizon: '#2e2542', away: '#251f3a', ground: '#0c0b14', sun: '#9aacff', sunI: 0.2, env: 0.38, fog: '#1b1830', fogSun: '#231d38', fogD: 0.0008, exp: 1.22, cloudLit: '#4e3e56', cloudShade: '#120f20', stars: 0.75, bloom: 1.12, tint: '#d0caf2', lift: 0.012, glow: 0.25 },
    { h: 4.6, zenith: '#070b22', horizon: '#33294a', away: '#1e1d3e', ground: '#0e0d18', sun: '#9aacff', sunI: 0.22, env: 0.42, fog: '#1f1d3c', fogSun: '#2c2648', fogD: 0.0008, cloudLit: '#544466', cloudShade: '#131226', stars: 0.7, bloom: 1.08, tint: '#d0cef6', lift: 0.012, glow: 0.25 },
    { h: 5.6, zenith: '#2a3270', horizon: '#e89a8a', away: '#6a6492', ground: '#2e2430', sun: '#ffa27e', fog: '#6c6690', fogSun: '#d6a0a0', fogD: 0.00085, cloudLit: '#ffbaa2', cloudShade: '#4e3f72', stars: 0.2, tint: '#ffe2e2' },
    { h: 6.4, zenith: '#4766b0', horizon: '#ffc48c', away: '#b0b4d6', ground: '#3e3228', sun: '#ffbe86', sunI: 2.5, fog: '#b6b4cc', fogSun: '#f6c09a', fogD: 0.0006, cloudLit: '#ffe2c0', cloudShade: '#7e6e9a', tint: '#fff0e4' },
    { h: 8.5, zenith: '#2f6fd0', horizon: '#dfe6ee', away: '#b4cdea', ground: '#403a32', sun: '#fff0d6', sunI: 3.7, fog: '#b6c8e0', fogSun: '#ece2d4', fogD: 0.0004, cloudShade: '#98a6c0', tint: '#fffaf2', sat: 1.07, con: 1.09 },
    { h: 12.5, zenith: '#1f5fca', horizon: '#cfe0f2', away: '#a9c8ea', ground: '#433d34', sun: '#fff6e6', sunI: 4.1, fog: '#b0c8e4', fogSun: '#d8e4f0', fogD: 0.00038, cloudShade: '#a0b0c8', tint: '#fffaf4', sat: 1.07, con: 1.09 },
    { h: 16.2, zenith: '#2a62c0', horizon: '#f0d8b8', away: '#aac4e4', ground: '#433a2e', sun: '#ffe2b2', sunI: 3.8, fog: '#b0c2dc', fogSun: '#ecd2b2', fogD: 0.00042, cloudLit: '#fff0d6', cloudShade: '#a296ae', tint: '#fff6ea', con: 1.09 },
    { h: 17.9, zenith: '#2c5aac', horizon: '#ffae5c', away: '#a6b4d2', ground: '#34291f', sun: '#ffbe70', sunI: 3.5, fog: '#a6b0c8', fogSun: '#f6aa70', fogD: 0.0005, cloudLit: '#ffcc96', cloudShade: '#7c76a0', tint: '#fff0dc', sat: 1.18, glow: 1.35 },
    { h: 18.9, zenith: '#283a7e', horizon: '#ff7444', away: '#cc96b8', ground: '#3a2726', sun: '#ff8648', fog: '#a87a96', fogSun: '#ff8656', fogD: 0.00065, cloudLit: '#ff9466', cloudShade: '#5c3a66', stars: 0.04, tint: '#ffe4d4', sat: 1.18, glow: 1.55 },
    { h: 19.6, zenith: '#1b2256', horizon: '#e0567a', away: '#544478', ground: '#2a1f30', sun: '#ff5a52', fog: '#46396a', fogSun: '#b84c6c', fogD: 0.00075, cloudLit: '#d66094', cloudShade: '#30224a', stars: 0.3, tint: '#f2d0e8', sat: 1.15 },
    { h: 20.6, zenith: '#080b20', horizon: '#30264a', away: '#1e1c3c', ground: '#0e0c18', sun: '#9aacff', env: 0.4, fog: '#1d1a36', fogSun: '#28204a', fogD: 0.0008, exp: 1.22, cloudLit: '#544262', cloudShade: '#140f24', stars: 0.7, bloom: 1.12, tint: '#d0caf2', lift: 0.012, glow: 0.25 },
    { h: 24, zenith: '#050816', horizon: '#2e2542', away: '#251f3a', ground: '#0c0b14', sun: '#9aacff', sunI: 0.2, env: 0.38, fog: '#1b1830', fogSun: '#231d38', fogD: 0.0008, exp: 1.22, cloudLit: '#4e3e56', cloudShade: '#120f20', stars: 0.75, bloom: 1.12, tint: '#d0caf2', lift: 0.012, glow: 0.25 },
  ],
};
```

For reading, the same keys with every field (`atmo/tints.ts` derives the tints from this table by dropping
the fields equal to the shared ones):

```ts
const MADRID_KEYS = [ // full values; the tints above are these minus the shared fields
  { h: 0,    zenith: '#050816', horizon: '#2e2542', away: '#251f3a', ground: '#0c0b14', sun: '#9aacff', sunI: 0.2,  env: 0.38, fog: '#1b1830', fogSun: '#231d38', fogD: 0.0008,  exp: 1.22, cloudLit: '#4e3e56', cloudShade: '#120f20', stars: 0.75, lights: 1,    bloom: 1.12, tint: '#d0caf2', sat: 1.08, con: 1.06, lift: 0.012, glow: 0.25 },
  { h: 4.6,  zenith: '#070b22', horizon: '#33294a', away: '#1e1d3e', ground: '#0e0d18', sun: '#9aacff', sunI: 0.22, env: 0.42, fog: '#1f1d3c', fogSun: '#2c2648', fogD: 0.0008,  exp: 1.2,  cloudLit: '#544466', cloudShade: '#131226', stars: 0.7,  lights: 1,    bloom: 1.08, tint: '#d0cef6', sat: 1.06, con: 1.06, lift: 0.012, glow: 0.25 },
  { h: 5.6,  zenith: '#2a3270', horizon: '#e89a8a', away: '#6a6492', ground: '#2e2430', sun: '#ffa27e', sunI: 0.9,  env: 0.55, fog: '#6c6690', fogSun: '#d6a0a0', fogD: 0.00085, exp: 1.15, cloudLit: '#ffbaa2', cloudShade: '#4e3f72', stars: 0.2,  lights: 0.7,  bloom: 0.95, tint: '#ffe2e2', sat: 1.12, con: 1.06, lift: 0.012, glow: 1.0 },
  { h: 6.4,  zenith: '#4766b0', horizon: '#ffc48c', away: '#b0b4d6', ground: '#3e3228', sun: '#ffbe86', sunI: 2.5,  env: 0.75, fog: '#b6b4cc', fogSun: '#f6c09a', fogD: 0.0006,  exp: 1.05, cloudLit: '#ffe2c0', cloudShade: '#7e6e9a', stars: 0,    lights: 0.25, bloom: 0.8,  tint: '#fff0e4', sat: 1.12, con: 1.07, lift: 0.006, glow: 1.0 },
  { h: 8.5,  zenith: '#2f6fd0', horizon: '#dfe6ee', away: '#b4cdea', ground: '#403a32', sun: '#fff0d6', sunI: 3.7,  env: 0.85, fog: '#b6c8e0', fogSun: '#ece2d4', fogD: 0.0004,  exp: 1.0,  cloudLit: '#ffffff', cloudShade: '#98a6c0', stars: 0,    lights: 0,    bloom: 0.6,  tint: '#fffaf2', sat: 1.07, con: 1.09, lift: 0,     glow: 0.5 },
  { h: 12.5, zenith: '#1f5fca', horizon: '#cfe0f2', away: '#a9c8ea', ground: '#433d34', sun: '#fff6e6', sunI: 4.1,  env: 0.9,  fog: '#b0c8e4', fogSun: '#d8e4f0', fogD: 0.00038, exp: 1.0,  cloudLit: '#ffffff', cloudShade: '#a0b0c8', stars: 0,    lights: 0,    bloom: 0.55, tint: '#fffaf4', sat: 1.07, con: 1.09, lift: 0,     glow: 0.4 },
  { h: 16.2, zenith: '#2a62c0', horizon: '#f0d8b8', away: '#aac4e4', ground: '#433a2e', sun: '#ffe2b2', sunI: 3.8,  env: 0.85, fog: '#b0c2dc', fogSun: '#ecd2b2', fogD: 0.00042, exp: 1.0,  cloudLit: '#fff0d6', cloudShade: '#a296ae', stars: 0,    lights: 0,    bloom: 0.65, tint: '#fff6ea', sat: 1.14, con: 1.09, lift: 0,     glow: 0.7 },
  { h: 17.9, zenith: '#2c5aac', horizon: '#ffae5c', away: '#a6b4d2', ground: '#34291f', sun: '#ffbe70', sunI: 3.5,  env: 0.8,  fog: '#a6b0c8', fogSun: '#f6aa70', fogD: 0.0005,  exp: 1.0,  cloudLit: '#ffcc96', cloudShade: '#7c76a0', stars: 0,    lights: 0.1,  bloom: 0.9,  tint: '#fff0dc', sat: 1.18, con: 1.09, lift: 0,     glow: 1.35 },
  { h: 18.9, zenith: '#283a7e', horizon: '#ff7444', away: '#cc96b8', ground: '#3a2726', sun: '#ff8648', sunI: 2.2,  env: 0.65, fog: '#a87a96', fogSun: '#ff8656', fogD: 0.00065, exp: 1.08, cloudLit: '#ff9466', cloudShade: '#5c3a66', stars: 0.04, lights: 0.45, bloom: 1.1,  tint: '#ffe4d4', sat: 1.18, con: 1.08, lift: 0.008, glow: 1.55 },
  { h: 19.6, zenith: '#1b2256', horizon: '#e0567a', away: '#544478', ground: '#2a1f30', sun: '#ff5a52', sunI: 0.6,  env: 0.5,  fog: '#46396a', fogSun: '#b84c6c', fogD: 0.00075, exp: 1.18, cloudLit: '#d66094', cloudShade: '#30224a', stars: 0.3,  lights: 0.85, bloom: 1.15, tint: '#f2d0e8', sat: 1.15, con: 1.07, lift: 0.01,  glow: 1.0 },
  { h: 20.6, zenith: '#080b20', horizon: '#30264a', away: '#1e1c3c', ground: '#0e0c18', sun: '#9aacff', sunI: 0.2,  env: 0.4,  fog: '#1d1a36', fogSun: '#28204a', fogD: 0.0008,  exp: 1.22, cloudLit: '#544262', cloudShade: '#140f24', stars: 0.7,  lights: 1,    bloom: 1.12, tint: '#d0caf2', sat: 1.08, con: 1.06, lift: 0.012, glow: 0.25 },
  { h: 24,   zenith: '#050816', horizon: '#2e2542', away: '#251f3a', ground: '#0c0b14', sun: '#9aacff', sunI: 0.2,  env: 0.38, fog: '#1b1830', fogSun: '#231d38', fogD: 0.0008,  exp: 1.22, cloudLit: '#4e3e56', cloudShade: '#120f20', stars: 0.75, lights: 1,    bloom: 1.12, tint: '#d0caf2', sat: 1.08, con: 1.06, lift: 0.012, glow: 0.25 },
];
```

**Clouds:** Madrid's base cover is low (`baseCloud` 0.2 unless an event sets it); late-May cumulus over the
Sierra.

### 5.2 Where the sun and moon stand

`sunYaw −0.60` (LAYOUT) for every daytime event; sun positions from `atmo/sun.ts` and `atmo/sun2.ts`
using `tod.ts`'s formula (`dayT = (hour − 6.2) / 12.9`, elevation `sin(dayT π) · 0.95` rad):

| Event | Where | Sun |
|---|---|---|
| Opener, 17.9 → 18.7 | the grid | 15.7 deg up, bearing 219, 39 deg right of the road (south) |
| | La Caldera's gate (18.04 h) | 13.9 deg, bearing 221 |
| | Plaza de la Diosa | 10.8 deg |
| | Gran Vía | 9.7 deg, bearing 225, 51 deg left |
| | Plaza de España | 8.5 deg, 15 deg left |
| | R2, the Cuesta's brow (18.47 h) | 8.3 deg, bearing 227 against the road's 234: dead ahead |
| | the Cuesta's foot | 7.0 deg |
| | promenade to the finish | 6.2 → 5.3 deg, about 50 deg right |
| Sunset event, 18.6 → 19.4 | sun on the horizon at 19.1 h | at R2 at bronze pace it is 1 deg below; a faster driver sees the disc on the horizon down the Cuesta |
| Time attack, 12.5 → 13.0 | everywhere | 54.4 deg, bearing 144–149 (south-east) |
| Drift, 16.6 → 17.4 | everywhere | 31 → 23 deg, bearing 201–210 |
| Dawn (optional), 6.0 → 6.9 | everywhere | −2.7 → 9.2 deg, rising in the north-east (53–65), behind the car on the Gran Vía and the Cuesta |

Elevation by hour: 17.0 26.6 deg, 17.5 20.7, 17.9 15.7, 18.3 10.5, 18.7 5.3, 19.0 1.3, 19.1 0, 19.4 −4.0,
19.6 −6.6, 20.0 −11.8, 20.6 −19.4. The sun is 10 deg up at 6.96 h and 18.34 h.

**Night events use `sunYaw −1.80`.** After dark `tod.ts` holds the moon at 20 deg; its bearing is 293
with yaw 0, 259 with −0.60 and **190 with −1.80**: low in the south, just right of La Caldera as the
circuit comes down the Gran Paseo (its east leg runs due south from the towers to the stadium).

### 5.3 Fog and the far plane

Height fog (`shaderChunks.ts`): `fog = 1 − exp(−D² d² · mix(0.3, 1.25, exp(−max(y − 2, 0) · 0.012)))`. On
the plateau (y ≈ 50, factor 0.834), geometry at the far plane is 90% fogged only when `D ≥ 1.66 / far`:
0.00064 on Low (2,600 m), 0.00046 on Medium (3,600), 0.00040 on High (4,200), 0.00032 on Ultra (5,200). The
noon key (0.00038) leaves 21% of the colour at Medium's far plane, so the terrain's edge would show: the
Sierra backdrop (north) and the low horizon ring (the rest of the compass, 5.4) stand behind it and cover
it. Do not raise the noon fog to hide it; the clear distance is part of Madrid's look (at 2.5 km and 240 m
up the land's own Sierra is only 27% fogged at noon).

### 5.4 The Sierra and the horizon

**The Sierra is the city's backdrop** (`CityDef.backdrop`, drawn by the framework's `backdrop.ts` like
Japan's Mount Takane: after the sky at the far plane, its own haze, a copy in the env scene):

```ts
backdrop: { kind: 'ridge', x: -3000, z: -12500, height: 2000, radius: 14000, profile: 1.5, snowline: 0.74,
  haze: [0.9, 0.35], segments: [48, 96] },
```

Japan only uses `'volcano'`, so what `'ridge'` means is Madrid's proposal (12.3 `ridge`): a straight range
whose crest line passes through (x, z) at right angles to the bearing from the origin; `radius` is its
half-length; the crest is `height · (0.35 + 0.65 · (1 − |a / radius|^4)) · (0.72 + 0.28 · peaks(a))`, with
`peaks` a smooth noise giving six or seven summits along it; the cross-section falls as `(1 − |u| / w)^profile`
over a half-depth `w = 2.5 · height`; snow lies above `snowline` of the local crest and runs lower in gullies,
as on Takane. Haze, lighting, cloud hiding and alpenglow (`CitySky.alpenglow` `#ffb4a0`, the sun within 6
degrees of the horizon) are Takane's rules unchanged. Mesh: 96 x 24 segments (about 4.6k triangles), 48 x 16
on Low, 128 x 32 on Ultra.

From the city centre it spans bearings 299 to 34 (north-west to north-north-east), 12.9 km away at its middle
and 19 km at its ends. `atmo/backdrop.ts` follows the chase camera along both routes and counts where part
of it is within 40 degrees of the heading:

| Route | Ahead at s | Share of the route | Highest crest, mean | Land in front (Medium's far plane) |
|---|---|---|---|---|
| Paseo Dorado | 1,900–2,200 and 2,300–2,700 (out of the Diosa, the Gran Vía) | 20% | 6.0 deg | 0.6 deg: all of it shows |
| Anillo de La Caldera | 0–650 and 2,000–2,450 (both northbound Acacias stretches) | 48% | 8.5 deg | 4.8 deg: the snowy top 3–4 degrees show above the land's own Sierra |

So from the Anillo the land's Sierra (LAYOUT's 290–520 m range 3–5 km out, mostly past Medium's far plane)
reads as the near, darker foothills and the backdrop as the snowy high range behind: two layers of aerial
perspective. Japan's backdrop check (1.9 f, a warning only) will flag the Anillo, where the upper half
clears the land in 21% of those views (92% on Low, whose far plane cuts the land's Sierra sooner); that is
intended. The title shot (the opener's grid, the camera in front of the car looking back north) puts the
range behind the four towers.

**The low horizon ring** (Madrid's art extra) covers the far plane's edge where the land is flat: one open
ring of 128 quads (256 triangles), radius `0.94 · far`, centred on the camera's x and z each frame, drawn
after the sky and the backdrop and before the terrain (`renderOrder` −8 against the backdrop's −9; depth
test on, depth write off, no scene fog). Each top vertex takes a
crest angle from a 360-entry table built at load (no texture), so the vertex height is `camY + R ·
tan(angle)`; below the crest the ring runs down to −3 degrees, where the terrain hides it.

| Bearing (from north, clockwise) | Crest angle | What |
|---|---|---|
| 34 → 150 | 1.2 → 2.2 deg | the eastern hills |
| 150 → 240 | 0.4 → 1.0 deg, a 1.6 deg hill at 200 | the meseta |
| 240 → 299 | 1.5 deg rising to 3 deg | the Casa de Campo's hills into the Sierra's foothills |
| 299 → 34 | 2.5 deg | under the backdrop, only to close the ring |

Colour (the ring mixes its own colour with the fog colour seen in that direction, so it always sits in the
air): `mix(fogDir, #8a8070, 0.25)` by day, `mix(fogDir, #4a3e5e, 0.35)` at dusk, `mix(fogDir, #141428, 0.35)` at
night. Cost: 1 call on every preset, no GPU memory to speak of. If the framework takes up the idea (12.3
`ring`), every flat city can feed it its own crest table.

### 5.5 Skyglow

At night the sky shader adds the city's sodium glow round the whole horizon (needs the lead, 12.3 `glow`):
`col += vec3(1.0, 0.32, 0.10) * 0.12 * pow(1.0 - max(dir.y, 0.0), 6.0) * lights` (`#ff9a5a`, written as
linear, at 0.12). No cost beyond one term. Fallback: nothing; the night keys' warm purple horizon
(`#2e2542`) carries most of it.

## 6. Palettes by time of day

| | Sky | Light and city | What is lit |
|---|---|---|---|
| **Night** (20.6–4.6) | zenith `#050816`, horizon skyglow `#2e2542`, few stars (0.75) | moon `#9aacff` at 0.2; sodium `#ffc070`; neon magenta `#ff3ea5`, cyan `#2de2e6`, amber `#ffb347` | everything in section 9; wet streets in the night event |
| **Dawn** (5.6–6.4) | rose horizon `#e89a8a`, lavender away `#6a6492` | sun `#ffa27e`; long blue shadows; river mist (7.3) | lamps fading out (`lights` 0.7 → 0.25) |
| **Day** (8.5–16.2) | cobalt `#1f5fca`, pale haze `#cfe0f2` | sun `#fff6e6` at 4.1; ochre facades, terracotta roofs, green planes | nothing |
| **Golden hour** (17.9) | `#ffae5c` horizon under a deep blue | sun `#ffbe70`, rim light on paint; facades glow ochre-gold | Torre Lumbre's crown starts glowing (lights 0.1) |
| **Sunset** (18.9) | `#ff7444` horizon, pink away side `#cc96b8` | sun `#ff8648`; the Sierra pink | windows on (12%), neon on, lamps at 0.45 |
| **Dusk** (19.6) | lilac: `#e0567a` horizon, `#544478` away | sun gone; monuments uplit | almost everything |

### 6.1 Event recipes

`WeatherKey` gains an optional `dust` (needs the lead, 12.3 `dust`). Without it, leave `dust` out of these
literals (TypeScript refuses an unknown field) and give the drift event `fog 0.3` instead (7.1).

```ts
// opener sprint (Paseo Dorado): golden hour, a breath of dust for the glow
{ from: 17.9, to: 18.7, sunYaw: -0.60, baseCloud: 0.25,
  weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.25, fog: 0, dust: 0.10 }, { t: 1, wet: 0, rain: 0, cloud: 0.3, fog: 0.05, dust: 0.12 }] }
// sunset (Paseo Dorado): high cirrus to catch the pink, more dust for a red disc
{ from: 18.6, to: 19.4, sunYaw: -0.60, baseCloud: 0.35,
  weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.35, fog: 0, dust: 0.2 }, { t: 1, wet: 0, rain: 0, cloud: 0.4, fog: 0.1, dust: 0.2 }] }
// night circuit (Anillo de La Caldera): streets just hosed down (baldeo), moon over La Caldera
{ from: 20.8, to: 21.8, sunYaw: -1.80, baseCloud: 0.2,
  weather: [{ t: 0, wet: 0.3, rain: 0, cloud: 0.2, fog: 0.05, dust: 0 }, { t: 1, wet: 0.25, rain: 0, cloud: 0.2, fog: 0.1, dust: 0 }] }
// time attack (Anillo): high sun, clean air
{ from: 12.5, to: 13.0, sunYaw: -0.60, baseCloud: 0.12,
  weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.12, fog: 0, dust: 0 }] }
// drift (Anillo): calima
{ from: 16.6, to: 17.4, sunYaw: -0.60, baseCloud: 0.15,
  weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.15, fog: 0, dust: 0.6 }, { t: 1, wet: 0, rain: 0, cloud: 0.2, fog: 0.05, dust: 0.8 }] }
// optional dawn sprint (Paseo Dorado): river mist that burns off
{ from: 6.0, to: 6.9, sunYaw: -0.60, baseCloud: 0.2,
  weather: [{ t: 0, wet: 0.15, rain: 0, cloud: 0.2, fog: 0.55, dust: 0 }, { t: 0.7, wet: 0.1, rain: 0, cloud: 0.2, fog: 0.25, dust: 0 }, { t: 1, wet: 0.05, rain: 0, cloud: 0.2, fog: 0.1, dust: 0 }] }
// optional summer storm (Anillo): builds over the Sierra, breaks, clears
{ from: 16.2, to: 17.2, sunYaw: -0.60, baseCloud: 0.35,
  weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.35, fog: 0, dust: 0 }, { t: 0.35, wet: 0, rain: 0, cloud: 0.85, fog: 0.05, dust: 0 },
            { t: 0.55, wet: 0.45, rain: 0.7, cloud: 0.9, fog: 0.15, dust: 0 }, { t: 0.8, wet: 0.6, rain: 0.25, cloud: 0.7, fog: 0.1, dust: 0 },
            { t: 1, wet: 0.5, rain: 0, cloud: 0.45, fog: 0.05, dust: 0 }] }
```

The night circuit's `wet 0.3` gives grip 0.92 (`lerp(1, 0.72, wetness)`), and the reflections the neon
needs. If gameplay wants the night race fully dry, use `wet 0.15` (grip 0.96): the streaks halve.

## 7. Weather

### 7.1 Calima (Saharan dust)

A dust channel in `evaluate()`, after the storm blend (needs the lead, 12.3 `dust`), using the same night
dimming:

```ts
const CALIMA = { zenith: lin('#b99a74'), horizon: lin('#e0a868'), away: lin('#c8a07a'), fog: lin('#c8a074'),
  fogSun: lin('#f0b070'), cloud: lin('#f4c48c'), tint: lin('#ffe2bc'), sun: lin('#ffb27a') };
const d = w.dust ?? 0;
if (d > 0) {
  const lit = 0.25 + 0.75 * dayness;
  out.zenith.lerp(tmpA.copy(CALIMA.zenith).multiplyScalar(lit), d * 0.45);
  out.horizon.lerp(tmpA.copy(CALIMA.horizon).multiplyScalar(lit), d * 0.7);
  out.away.lerp(tmpA.copy(CALIMA.away).multiplyScalar(lit), d * 0.6);
  out.fogColor.lerp(tmpA.copy(CALIMA.fog).multiplyScalar(lit), d * 0.8);
  out.fogSun.lerp(tmpA.copy(CALIMA.fogSun).multiplyScalar(lit), d * 0.8);
  out.cloudLit.lerp(tmpA.copy(CALIMA.cloud).multiplyScalar(lit), d * 0.6);
  out.sunColor.lerp(CALIMA.sun, d * 0.5);
  out.grade.tint.lerp(CALIMA.tint, d * 0.5);
  out.sunIntensity *= 1 - 0.45 * d;
  out.envIntensity *= 1 - 0.15 * d;
  out.fogDensity *= 1 + 2.2 * d;
  out.glow *= 1 + 0.5 * d;
  out.grade.saturation *= 1 - 0.12 * d;
  out.stars *= 1 - d;
}
```

Dust does not change grip. In the drift event (dust 0.6 → 0.8) the sun drops from about 3.7 to about 2.5,
and the fog density climbs from 0.0010 to 0.0015: on the plateau a tower 400 m away is 12–26% fogged, one
1 km away 57–85%, a corner 200 m ahead under 7%. Calima motes (8.4) and the sky's wider sun glow sell it.

**Fallback without `dust`:** the drift event runs with `fog 0.3` and no dust. The fog density becomes
0.00074–0.00088 (towers 400 m away 7–10% fogged, 1 km away 37–48%): a hazy blue-grey afternoon rather than an
ochre one, and the motes stay off (they key on `dust`).

### 7.2 Tormenta (summer storm)

Madrid's storm colours replace the global `STORM` (needs the lead, 12.3 `storm`; fallback: the shared one):
zenith `#3c4452`, horizon `#7a7a78`, away `#5e6670`, fog `#646a70`, cloud `#8c9096`, cloudShade `#2c3038`,
tint `#d6dce4` (a warmer horizon than now: the west stays sunlit under the anvil).

**Lightning** (new; needs the lead, 12.3 `flash`; fallback: the storm without it), only while `rain > 0.3`
and `cloud > 0.6`:
- strikes every 9–16 s, from a seed fixed per race so replays repeat them;
- `flash(t) = exp(−t / 0.07) + 0.6 · exp(−(t − 0.14) / 0.06)` for `t ≥ 0.14` (two flickers, then nothing);
- applied as exposure `× (1 + 0.6 · flash)`, sky zenith and horizon `+ #c8d4ff × 0.9 · flash`, env `+ 0.8 ·
  flash`; no change to the sun or its shadows;
- thunder follows 2–6 s later (10.2);
- photosensitivity: never closer than 8 s, never more than two flickers, and none at all if the game gets
  a "reduce flashing" setting.

Rain itself: the game has no rain particles today (rain is sky, wet road, grip and sound). If the
framework adds rain streaks for New York, Madrid's storm uses them unchanged.

### 7.3 Niebla (river mist at dawn, and in the storm)

Japan's **mist banks**, laid over the canal and the river terrace: 6 soft horizontal quads on Medium, High
and Ultra (off on Low), each 160 x 40 m with its long side within 6 degrees of north-south, at y 3–12, in x
−1,600 to −1,300 and z −600 to 1,000. One instanced mesh: **1 call**, 12 triangles. If the lead hoists
Japan's mist banks into a shared helper, Madrid only feeds it this box; otherwise Madrid's art keeps a copy.
Shader: unlit, transparent, no depth write; `colour = mix(fogColor, fogSun, sunFacing) · 1.05`;
`alpha = 0.35 · weather.fog · noise(uv · (3, 1) + t · (0.02, 0.006)) · edgeFade(uv) · smoothstep(25, 60, camDist) · (1 − smoothstep(800, 1200, camDist))`.
They show only while `fog > 0.05`, times `max(1 − smoothstep(9.0, 9.5, hour), smoothstep(0.1, 0.3, rain))`:
the dawn event, and the storm while it rains, as Japan's do on its lake. The Cuesta then dives into the mist lying in the valley. Overdraw: alpha never passes 0.35 and
banks within 25 m vanish, about 0.5 ms on an integrated GPU at 1080p with all six on screen.

### 7.4 Baldeo (hosed streets at night)

Not weather but a Madrid habit: city crews hose the streets after dark. It is simply `wet 0.25–0.3` with
`rain 0` (6.1); the road shader's puddles and lamp streaks do the rest. Optional prop: one street-cleaning
truck parked in a side street off the Acacias, its amber beacon blinking (one of 9.1's billboards).

### 7.5 Snow (after the jam)

A snowbound Madrid (like the great snowfall of January 2021) would be a superb event but needs snow on
every material. Not for this jam.

## 8. Particles and small life

### 8.1 Birds

Two instanced meshes (2 calls), animated on the CPU (matrices) with the wing flap in the vertex shader
(wing vertices carry `aWing` −1 / 0 / +1 and rotate about the body axis by `amp · sin(2π · hz · t + phase)`).

| Bird | Mesh | Size | Colour | When and where | Behaviour | Low / Med / High / Ultra |
|---|---|---|---|---|---|---|
| **Swifts** | A, 4 tris (two swept scythe wings) | wingspan 0.42 m, drawn 1.6x (0.67 m) so they read at 40 m | `#2a2826` | 17.0–20.5 h; flocks of 12–24 at 25–70 m over the tower plazas, Plaza de la Diosa, the Gran Vía, Plaza de España and the Cuesta | each flock loops a Lissajous path (radius 40–80 m, period 14–22 s) round its anchor with per-bird phase offsets; flap 10 Hz in bursts of 0.6 s, then glide | 24 / 48 / 72 / 96 |
| **Bats** | A | 0.3 m, drawn 1.5x | `#1b1a1e` | 19.4–21.0 h, over the canal and the Alameda lake | erratic: a base loop plus 3 Hz noise | 0 / 8 / 16 / 24 |
| **Pigeons** | B, 12 tris (body, two wings) | body 0.35 m, span 0.65 m | `#8a8f99`, neck `#5d6a74` | daytime, flocks of 20–30 on the tower plazas, Plaza de la Diosa, Plaza de España, Plaza del Cine | peck (two-frame bob); when a car passes within 25 m above 30 km/h the flock takes off at 4–7 m/s, climbs 10–20 m, circles 6–10 s and lands again | 40 / 80 / 120 / 150 |
| **White storks** | B | span 2.0 m | `#f4f2ee`, wing tips `#1c1c1c` | all day; 2 soaring on thermals at 140 m over Casa de Campo, circling (−1,900, 200) at r 60 m, period 40 s; two nests on church towers in the old city (props) | flap 1.2 Hz rarely, mostly glide | 0 / 2 / 4 / 4 |

Triangles: Low 576, Medium 1,208, High 1,840, Ultra 2,328.

### 8.2 Poplar fluff and plane-tree seed hair

One `Points` system (1 call) in a 120 x 30 x 120 m box round the camera, wrapped (modulo) as the camera
moves, active where the camera is within 80 m of the canal, the terrace, the gardens, the Alameda or an
avenue row (weight fades over 40 m). Points drift with the wind (0.6 m/s from the north-west plus
turbulence) and fall at 0.05 m/s; a 32 x 32 soft radial sprite made at load; 0.04 m in the world, at least 2
px on screen; `#fff8ec`, alpha `0.55 · (1 + 1.5 · max(0, dot(viewDir, sunDir)))`, so backlit fluff blooms in
the golden hour. Counts: off / 150 / 300 / 400.

### 8.3 Spray

See 4.3. Off / 400 / 800 / 1,000.

### 8.4 Calima motes

Only while `dust > 0.3`: a camera-local `Points` box like 8.2, `#e8c48c`, alpha 0.25, 0.02 m, drifting
slowly. Off / 150 / 250 / 350.

### 8.5 La Caldera

- **Flares**: two plumes on the sunken north and south ends' stands while the gate is live, teal `#2fd6c8`
  and amber `#ffb020` (emissive 2.0 at the source, greying to `#9aa0a8` as it rises), 3–4 s life. Off /
  120 / 120 / 160 particles.
- **Confetti** when the leader passes the gate's apex: copper `#c87533`, teal `#22d3c5`, cream `#f4f1ea`,
  terracotta `#c4623a`; quads tumbling down at 2 m/s² with flutter. Off / 150 / 300 / 400.
- **Phone flashes** at night: in the crowd impostors' shader, each impostor flashes white for one frame
  about every 4 s per 100 people (hashed): no extra cost.
- Flares and confetti share one `Points`/quad system: 1 call while active.

### 8.6 Small extras

- **Churros steam** (High and Ultra, night): 20 particles rising from a kiosk prop on the Plaza del Cine,
  `#e8e4dc` at alpha 0.2. In the confetti system's call.
- **Flags** on the tower plazas' flagpoles: the GP's own pennants (amber `#ffb020`, ink `#0e1116`, wing cyan
  `#33e1ff`) and plain terracotta `#c4623a` banners; no national, civic or club flags. They stream to the
  south-east with the wind.
- **Heat shimmer** (High and Ultra, optional, off by default): a full-screen UV distortion of 0.0015 in the
  lower third of the frame at noon (time attack). One extra pass, about 0.3 ms. Cut first if anything is
  tight.
- **No falling leaves**: it is late May.

## 9. Night lighting

No real-time point lights: everything is emissive geometry, bloom (threshold 0.82), the road shader's lamp
pools, and the sky's skyglow. Every emissive value below is multiplied by the atmosphere's `lights` (0 by
day, 0.1 at 17.9, 0.45 at 18.9, 0.85 at 19.6, 1 at night).

### 9.1 Street lamps (fictional type names)

| Type | Where | Form | Light | Emissive |
|---|---|---|---|---|
| **Farol Villa** (three-arm cast-iron lantern) | plazas: 8 on the Diosa's island at r 28 from (−48, 0), 10 on its outer pavement at r 64; the tower plazas every 24 m on their edges; Plaza de España's garden walks; the Glorieta's island (6 at r 20 round the globe); the promenade's beach side every 20 m, 14 m from the centreline, from the River Bend to the end of the run-off (s 3,420–4,302) | 5.5 m post, three lanterns 0.9 m tall, black `#1c1c1c` | `#ffc070` | 4.0 |
| **Báculo Paseo** (avenue pole) | the avenue stretches of 3.2 and the Ronda, every 30 m each side, staggered 15 m, pole at 14.2 m from the centreline, a 0.6 m decorative bracket (the head stays 13.6 m out, clear of the 4 m rule) | 9 m, dark green `#2e3b33` | `#ffc070` | 4.0 |
| **Aplique Gran Vía** (wall bracket) | on the Gran Vía's facades (14.5 m from the centre), 7 m up, every 25 m each side, staggered | ornate bracket and glass lantern, part of the facade kit | `#ffc890` | 3.5 |
| **Baliza Río** (bollard) | between the promenade's lanterns (every 20 m, 10 m out of step with them), 13 m from the centreline; no road pool | 0.9 m granite bollard with a glowing cap | `#f2f4ff` | 2.2 |
| **LED rail** | flush in the canal's granite coping along the promenade's open edge (x −1,446), s 3,515 to the finish and the run-off | a 5 cm strip | `#f2f4ff` | 2.2 |

The lamp heads, bollard caps and the beacons below are one instanced billboard mesh with a soft radial
glow sprite (about 550 quads, 1,100 triangles, **1 call**, hidden by day). The LED rail is a ribbon of 2
triangles per 5 m (about 380 triangles), merged into the quay or promenade kit.

### 9.2 Lamp pools on the road (`lampZones`)

The framework turns `roadMesh.ts`'s pool term into zones (`RouteDef.lampZones`, at most 4 per route, `side`
1 = right, −1 = left, 0 = both) lit in `CitySky.lamp` (`#ffc070`). Each zone matches the lamps of 9.1 beside
it:

| Route | from → to (s) | Spacing | Side | Lamps |
|---|---|---|---|---|
| Paseo Dorado | 0 → 1,146 | 30 | 0 | the tower plazas' lanterns, the Glorieta, the Gran Paseo past La Caldera to the underpass |
| | 1,422 → 1,965 | 30 | 0 | the Gran Paseo south and the Plaza de la Diosa (the underpass between has its own wall strips) |
| | 1,965 → 3,420 | 25 | 0 | the Gran Vía's wall brackets, Plaza de España, the Cuesta's garden lanterns |
| | 3,420 → 4,302 | 20 | −1 | the promenade's beach-side lanterns (the canal side has only the LED rail) |
| Anillo de La Caldera | 0 → 700 | 30 | 0 | the Acacias north and the Esquina del Norte |
| | 700 → 950 | 24 | 0 | the Avenida de las Torres between the towers |
| | 950 → 2,494 | 30 | 0 | the Gran Paseo, the Glorieta, La Caldera, the Coso, the Acacias south |

```ts
// routes.ts (Paseo Dorado)
lampZones: [{ from: 0, to: 1146, spacing: 30, side: 0 }, { from: 1422, to: 1965, spacing: 30, side: 0 },
  { from: 1965, to: 3420, spacing: 25, side: 0 }, { from: 3420, to: 4302, spacing: 20, side: -1 }],
// routes.ts (Anillo de La Caldera)
lampZones: [{ from: 0, to: 700, spacing: 30, side: 0 }, { from: 700, to: 950, spacing: 24, side: 0 },
  { from: 950, to: 2494, spacing: 30, side: 0 }],
```

On `side: 0` the two sides are best staggered half a spacing, as the poles are (12.3 `stagger`, optional;
unstaggered pools look fine). Cost: none (the term is already compiled in; the zones are a short uniform
array).

### 9.3 Windows

In the facade atlas's shader (no extra calls): each window cell hashes to a random id; it is lit when the
hash is below the hour's fraction; colour by a second hash.

| Hour | 7 | 8–18.5 | 19 | 20 | 21 | 22 | 23 | 0 | 2 | 5 | 6 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Homes and hotels | 0.05 | 0 | 0.12 | 0.45 | 0.60 | 0.55 | 0.40 | 0.25 | 0.12 | 0.08 | 0.15 |
| Tower offices | 0.10 | 0 | 0.70 | 0.55 | 0.35 | 0.20 | 0.12 | 0.08 | 0.06 | 0.06 | 0.10 |

Colours: homes warm `#ffc77d` 70%, cool `#d8e4ff` 20%, television blue `#8fb0ff` 10% (flickering ±15% at 2
Hz); offices cool white `#e8f0ff` 80%, warm 20%. Emissive 1.5. Interpolate the fractions linearly; at 18.5 h
they start from 0.

### 9.4 Neon (generic words and fictional names only)

Signs on the Gran Vía and the Plaza del Cine, from LAYOUT's list plus Madrid-flavoured generic words:
`CINE OCASO`, `TEATRO DE LA LUNA`, `HOTEL MERIDIANO`, `CAFÉ DEL GLOBO`, `SALA FÉNIX`, `BAILE`, `TAPAS`,
`CHURROS`, `LUCES`, `HOSTAL`, `ABIERTO 24 H`, a pharmacy's green cross (no words) and, on the
domed corner building at the Gran Vía's turn, a tall stacked `DRIFTWING GP` in the spirit of the
street's famous rooftop signs (but none of their brands: no drinks, sherry or cinema chain names).

| Colour | Hex | Use |
|---|---|---|
| magenta | `#ff3ea5` | CINE, BAILE |
| cyan | `#2de2e6` | HOTEL, SALA |
| amber | `#ffb347` | TAPAS, CHURROS, CAFÉ |
| warm white | `#fff1d8` | TEATRO's bulb border, LUCES |
| red | `#ff4a3a` | ABIERTO 24 H, HOSTAL |
| green | `#3dff8a` | the pharmacy cross |
| violet | `#a46bff` | SALA FÉNIX's outline |

Tubes emissive 3.2; backplates dark `#141418`. Animation in the shader by time: bulb chasers on TEATRO (4
Hz), a 3-step reveal on DRIFTWING GP (every 6 s), a rare flicker on one tube in twenty. Low: static, all
on. Cost: LAYOUT's 2 calls.

### 9.5 Towers

- **Aviation lights** on every tower's top (Las Gemelas, Torre Lumbre, Abanico, Celosía, Gnomon, Torre de
  la Plaza, Edificio Mirador): red `#ff2a1a`, emissive 6.0, flashing 40 times a minute (0.67 Hz, 30% duty),
  each group in sync; a steady red at half height on those over 150 m. In 9.1's billboard mesh.
- **Torre Lumbre**: the copper lantern crown glows `#ffb35a`, emissive 2.4, from the golden hour on.
- **Las Gemelas**: the sky-bridge's underside carries a line of wing cyan `#33e1ff`, emissive 3.0 (Ring A
  sits beyond it: the cyan frames the first flight).
- **Torre Celosía**: its white lattice edges lit cool `#e8eeff`, 1.2; **Torre del Gnomon**: the sundial
  blade's edge warm white `#fff1d8`, 2.0; **Torre Abanico**: its glass fins graded from amber `#ffb347` at
  the bottom to rose `#ff7a8a` at the top, 1.0.

### 9.6 La Caldera

- Floodlights in the east and west roofs: `#eef4ff`, emissive 5.0; the pitch and seats lit from above.
- The teal LED ribbon round the roof rim: `#22d3c5`, emissive 3.0, a brighter pulse travelling round it
  every 6 s (static on Low).
- **The light dome**: one additive quad above the bowl, 300 x 120 m, `#c8d8ff` at opacity `0.12 · lights`,
  facing the camera about its vertical axis: the glow seen over the roofs from across the city. 1 call, 2
  triangles, night only.

### 9.7 Bridges, river and beach

- Puente de las Nueve Lunas: nine globes `#e6ecff` (emissive 3.0) on the parapet, one over each arch; its
  arches uplit `#ffcf96`, 0.8.
- Pasarela de la Cinta: a white line `#f2f4ff` along its ribbon, 1.5.
- Beach jets: lit teal `#2fd6c8` from the nozzles, emissive 2.0 at night (the jets' shader).
- The teleférico: cabin windows `#ffd8a0`, 1.2; a red light on each pylon (in 9.1's sprites).
- The train: windows `#fff0d0`, 1.8; a red tail lamp.

### 9.8 Monuments (uplight gradients)

Vertex-colour gradients baked into each landmark (brightest at the base, fading over 60% of its height),
emissive `peak · lights`:

| Monument | Colour | Peak |
|---|---|---|
| Fuente de la Diosa (and its jets) | `#ffd59e` | 1.2 |
| Glorieta del Globo's armillary globe | `#ffd59e` | 1.0 |
| Plaza de la Columna's column | `#ffe2b0` | 0.9 |
| Palacio del Telégrafo (the clock faces back-lit `#fff3d6`, 2.0) | `#ffd08a` | 0.8 |
| Puerta del Poniente | `#ffcf96` | 1.0 |
| Edificio Fénix's phoenix | `#ffe2b0` | 1.5 |
| Basílica de San Telmo's dome | `#ffe2b0` | 1.0 |
| Palacio del Ocaso | `#ffbf7a` | 0.8 |
| Templo de Poniente (and its pool's reflection) | `#ffc98a` | 1.0 |
| Plaza de España's monument | `#ffd59e` | 0.9 |

## 10. Soundscape

Audio starts only after the first click, and the tests run with `--mute-audio` and the game's own mute, so
no test makes a sound. Gains are relative to the ambience bus, as the existing beds use them.

**What the framework gives** (`city.audio`, `CityAudio`):

```ts
audio: {
  place: (routeId, s) => routeId === 'madrid-paseo'
    ? (s < 540 ? 'avenue' : s < 1100 ? 'stadium' : s < 1965 ? 'avenue' : s < 2790 ? 'granvia' : s < 3420 ? 'gardens' : 'river')
    : (s < 1565 ? 'avenue' : s < 1910 ? 'stadium' : 'avenue'),
  streams: ['amb_md_city', 'amb_md_river', 'amb_md_stadium', 'amb_night', 'amb_rain', 'amb_crowd', 'amb_glide'],
  beds: { surf: 0.05, wind: 0.3 },
},
```

- **Places:** `avenue` (towers, the Glorieta, the Gran Paseo, the Diosa, the circuit's streets), `stadium`
  (La Caldera's ronda), `granvia` (the Gran Vía and Plaza de España), `gardens` (the Cuesta), `river` (the
  River Bend, the promenade and the run-off).
- **Baked streams** (optional, made offline with the sponsor pipeline, each about 25 s of Opus at 48 kbps,
  under 160 KB): `amb_md_city` (distant traffic, footsteps, a café terrace) for `avenue` and `granvia`,
  `amb_md_river` (water against stone, garden birds, the poplars' rustle) for `river` and `gardens`,
  `amb_md_stadium` (a crowd in a bowl) for `stadium`; plus the shared `amb_night`, `amb_rain`, `amb_crowd`
  and `amb_glide`. Optional `sfx_md_bells`: church bells from the old city at 19, 20 and 21 h.
- **Until baked:** the two synthesized beds, `surf` 0.05 (the river lapping, low in the mix) and the wind at
  0.3 (gusts between the towers, the Cuesta's pines). That is the floor Madrid ships with if nothing else
  lands.

**What Madrid adds on top** (needs the lead, 12.3 `audio`: a hook such as `CityAudio.extra?(ctx, bus)` that
lets a city's art module run its own procedural beds and one-shots; fallback: the floor above). Everything
below is procedural Web Audio in the existing `NoiseBed` pattern: no files.

### 10.1 Beds

| Bed | Recipe | Gain |
|---|---|---|
| City hum | brown noise, low-pass 180 Hz | 0.12 day, 0.08 night |
| Traffic | pink noise, band-pass 400–1,200 Hz, amplitude wobbling at 0.07 Hz (±30%) | 0.06 |
| Stadium crowd | the existing `amb_crowd` / crowd bed, by distance to (0, −900): full within 150 m, gone at 450 m | 0–1 |
| Fountain | white noise, high-pass 1.5 kHz, low-pass 8 kHz | 0.15 within 20 m, gone at 70 m, from the Diosa, the beach jets and Plaza de España |
| Wind in the pines | the existing `pines` bed | 0.5 in the Cuesta's gardens |
| River lapping | the `surf` bed, low-pass 600 Hz | 0.05 on the promenade |
| Rain | the existing rain bed | storm event only |

### 10.2 Events

| Sound | Recipe | When |
|---|---|---|
| **Swifts** | sine sweeps 5.2 → 4.1 kHz in 60 ms with 30 Hz amplitude modulation (the scream), in bursts of 3–7 calls | every 2–6 s while a flock is within 120 m, 17.0–20.5 h |
| Church bells | additive partials at 1, 2.0, 2.76, 5.4 and 8.9 x 220 Hz, 4 s decay; strike count = hour mod 12 | from the old city (south-east), on the hour at 19, 20 and 21 h, and once as the sunset event starts |
| Pigeons | cooing at 300–500 Hz by day; a burst of wing claps (noise, 8–12 bursts in 0.8 s) when a flock takes off | plazas |
| Train | 40–90 Hz rumble plus rail clacks every 0.9 s | within 200 m of the cutting (z −1,470) |
| Thunder | 30–120 Hz noise, slow attack 0.4 s, 6 s decay | 2–6 s after each lightning flash |
| Neon buzz | 100 Hz hum plus harmonics | at night within 20 m of a sign, gain 0.015 |
| **Busker** (optional) | Karplus–Strong guitar strumming the A minor, G, F, E cadence (a traditional progression) every 1.2 s | at dusk and night within 60 m of the Plaza del Cine, gain 0.05 |
| Garden birds | short chirps 2–5 kHz | by day in the Cuesta's gardens and the Alameda |

### 10.3 By route

| Paseo s | Stretch | `place` | Madrid's own beds (with the hook) |
|---|---|---|---|
| 0–340 | tower plazas | `avenue` | city hum, traffic, start crowd, pigeons |
| 340–540 | Glorieta del Globo | `avenue` | traffic |
| 540–1,100 | La Caldera | `stadium` | stadium crowd rising to full at the gate (708–1,046) |
| 1,146–1,422 | the underpass | `avenue` | city hum low-passed to 300 Hz at half gain; the engine's own tunnel reverb if it has one |
| 1,850–1,965 | Plaza de la Diosa | `avenue` | fountain |
| 1,965–2,690 | Gran Vía | `granvia` | traffic 0.08, city hum, neon buzz and the busker at night |
| 2,690–2,790 | Plaza de España | `granvia` | pigeons, a small fountain |
| 2,790–3,420 | the Cuesta's gardens | `gardens` | wind in the pines, garden birds, swifts at golden hour |
| 3,420–4,302 | promenade, beach, run-off | `river` | jets, river lapping, crowds at R3 and the finish |

The circuit (`avenue` but for La Caldera's ronda, s 1,565–1,910, which is `stadium`): the Acacias (traffic,
the start crowd), the Avenida de las Torres (gusts between the towers: the wind bed at 0.3), the Gran Paseo
and the Glorieta (traffic), La Caldera (the crowd), the Calle del Coso (city hum).

## 11. Cost by quality preset

Items this document owns. Trees from 3.3 (measured); the rest counted from the specs above.

| Item | Calls | Low | Medium | High | Ultra |
|---|---|---|---|---|---|
| Trees, p95 (max) | per cell and kind | 14 (20) calls, 18.6k (20.6k) tris | 26 (34), 51.2k (57.4k) | 34 (43), 79.0k (89.5k) | 43 (51), 97.5k (109.6k) |
| Tree shadow casters | ≤ 5 (shadow pass) | ≤ 15 trees | ≤ 28 | ≤ 28 | ≤ 28 |
| Waters (canal, basin, lake) | 1–3, culled off screen | a few hundred tris | same | same | same |
| Fountain jets (merged) | 1 | 6k tris, frozen | 6k, animated | 6k | 6k |
| Sierra backdrop | 1 (+1 per env bake face) | 48 x 16 (1.5k tris) | 96 x 24 (4.6k) | 96 x 24 (4.6k) | 128 x 32 (8.2k) |
| Low horizon ring | 1 | 256 tris | 256 | 256 | 256 |
| Birds A (swifts, bats) | 1 | 24 (96 tris) | 56 (224) | 88 (352) | 120 (480) |
| Birds B (pigeons, storks) | 1 | 40 (480) | 82 (984) | 124 (1,488) | 154 (1,848) |
| Spray (and the rainbow in its shader) | 1 | off | 400 points | 800 | 1,000 |
| Fluff and seed hair | 1 | off | 150 points | 300 | 400 |
| Calima motes (drift event, with `dust`) | 1 | off | 150 | 250 | 350 |
| Stadium flares and confetti (while the gate is live) | 1 | off | 120 + 150 | 120 + 300 | 160 + 400 |
| Mist banks (dawn and rain) | 1 | off | 6 | 6 | 6 |
| Night billboards (lamp heads, beacons, globes) | 1, night only | 550 quads | 550 | 550 | 550 |
| La Caldera's light dome | 1, night only | 2 tris | 2 | 2 | 2 |
| LED rail | 0 (in the quay kit) | 380 tris | 380 | 380 | 380 |
| Heat shimmer pass | 1 pass | off | off | optional | optional |
| Windows, neon animation, lamp pools, skyglow, lightning, phone flashes | 0 | shader terms | | | |

**Against LAYOUT's Medium budget** (about 150 calls and 380k triangles, which already counts "trees 3
instanced meshes (≈ 60 k)", "water and jets 3" and "the horizon band 1"): the trees add 23 calls at p95 (31
at the Cuesta's peak, where the towers, the Gran Vía and La Caldera are behind the camera and culled), but
stay inside the 60k triangles (51.2k at p95, 57.4k at most). On top of LAYOUT come birds 2, spray 1, fluff 1,
and the backdrop and ring 2 in place of the band's 1: **+28 calls by day, about 178 in all**; the gate's
flares or the drift's motes add 1, the dawn's mist banks 1; at night the billboards and the dome add 2 and
the fluff goes. Tree shadows add at most 5 calls in the shadow pass. Triangles: about +8k (birds 1.2k,
backdrop 4.6k, billboards 1.1k at night, ring 0.3k). If a frame goes over 200, cut in this order: fluff (−1),
the low ring (−1, the fog then has to hide the far edge: raise `fogD` at noon to 0.00046), Medium's
scenery distance by 10% (about −3), the spray (−1).

**Memory and download:** everything is made at load in code. GPU memory: sprites of 4 KB each and a 128 x
128 noise for the mist, well under 1 MB. Download: about 15 KB of code; the optional baked streams add
under 160 KB each.

## 12. Changes proposed to LAYOUT.md and the framework

### 12.1 To LAYOUT.md

1. **Trees.** The budget line "trees 3 instanced meshes with two LODs (≈ 60 k)" should read "trees on
   Medium: 8 calls median, 26 at p95, 34 at most (the Cuesta); 24k / 51k / 57k triangles". The scenery cells
   draw one mesh per kind per visible cell, so 3 calls was never reachable. The scene total on Medium becomes
   about 178 calls by day (section 11); the peak falls where the towers, the Gran Vía and La Caldera are
   behind the camera. Check it with the draw-call readout on the build.
2. **"The horizon band 1"** becomes "the Sierra backdrop 1 and the low horizon ring 1" (5.4).
3. **Scenery zones, made exact** (3.2): the park terrace's "poplars along the canal" are rows on both banks
   (the east row stops at z 300, north of the River Bend; the promenade's river edge stays open); the
   terrace also gets the pine walk; the west bank and Casa de Campo are groves; the escarpment outside the
   gardens is scrub ground, not trees.
4. **Hollows for the ponds** (4.1), so the framework's water rule holds: `land.height` dips to 42.4 inside r
   17 of the Diosa's basin (back to the plaza by r 18), and 1.6 m below the land inside the Alameda lake's
   lobes (easing back over their outer 4 m). The basin's level becomes 43.3 (LAYOUT: 43.5); the lake's is
   44.9 (LAYOUT gives none).
5. **The Sierra in two layers** (5.4): the land's range 3–5 km out stays as it is and reads as the
   foothills; the snow belongs to the backdrop 12.9–19 km out. LAYOUT's "a snow-capped range to the north and
   north-west, 3–5 km out" becomes "the Sierra's foothills 3–5 km out, the snowy high range beyond (the
   backdrop)". The `sierra` biome keeps snow patches only on its top crests (2.2).
6. **Lamps** (9.1, 9.2): the routes' `lampZones`, and Farol Villa lanterns every 20 m on the promenade's beach
   side, with the bollards between them.
7. **The night circuit's `sunYaw`** is −1.80, not −0.60, to hang the moon over La Caldera (5.2); the other
   events keep −0.60.
8. **Two optional events**: the dawn sprint with river mist, and the summer storm on the circuit (6.1).
9. **For the landmark designer:** the temple's reflecting pool sits in the temple kit's stone terrace,
   because the land under it falls 0.85 m to the west (4.1).

Not changed: every coordinate, route, landmark, crowd and camera in LAYOUT.

### 12.2 Madrid only, inside the framework

No engine change: `sky.ts` (the key tints, `lamp`, `alpenglow`, `fogScale` 1); `CityWater` and
`land.waters`; `land.biome`, `land.paint` and `kit.scenery` (five kinds, radii, TV bands, ground styles,
`pick`); `backdrop` (once `'ridge'` exists); the routes' `lampZones`; `city.audio` (places, streams, beds);
and the art extras: the tree shapes (plane, poplar, grove, and copies of the coast's pine and cypress), the
birds, fluff, spray and rainbow, flares and confetti, mist banks, the low ring, the night billboards, the
light dome, the LED rail, and the neon, window and uplight terms in Madrid's own materials.

### 12.3 Needs the lead (engine changes), each with a fallback

| Tag | Change | Used in | Without it |
|---|---|---|---|
| `ridge` | `BackdropDef.kind: 'ridge'` drawn as 5.4 defines it | the Sierra | Madrid's art puts the Sierra into its low ring: crest 5.5–9 deg from bearing 299 to 34 with snow on its top quarter (1 call, no env copy, so the small waters miss its reflection) |
| `rows` | `SceneryKit.rows?(track): { x, z, kind, scale }[]`, joining the same cells, LODs and checks | avenue and riverbank rows (3.2) | `pick` returns the row's kind in a thin `roadDist` window: loose lines |
| `dust` | `WeatherKey.dust?` (default 0), the calima blend in `evaluate()`, interpolated by `sampleWeather` | 6.1, 7.1, 8.4 | the drift event with `fog 0.3`: a blue-grey haze, no motes |
| `storm` | `CitySky.storm?` colours in place of the global `STORM` | 7.2 | the shared storm colours |
| `flash` | a lightning `flash` in the atmosphere, its schedule seeded per race, and a thunder event in audio | 7.2, 10.2 | the storm without lightning |
| `glow` | `CitySky.skyglow?: { colour, strength }`, one term in the sky shader | 5.5 | nothing; the night keys carry it |
| `audio` | `CityAudio.extra?(ctx, bus)`: a city's own procedural beds and one-shots | 10.1–10.3 | the surf and wind beds, plus baked streams if made |
| `ring` | a shared low horizon ring fed by a crest table | 5.4 | Madrid's art draws its own (the same 1 call) |
| `streaks` | the water material's light-streak term fed with a city's lamps | 4.1, 9.7 | the env map's night sky |
| `stagger` | pools on `side: 0` staggered half a spacing | 9.2 | unstaggered pools |
| `road` | a city tint for the road: asphalt `#3a3734`, shoulders `arkose` | 2.2 | the shared road |

None is needed for Madrid to work. In order of value for the look: `ridge`, `dust`, `rows`, `audio`,
`glow`; the rest are polish.

## 13. Scratch scripts

All in `docs/cities/madrid/atmo/` (run with
`./node_modules/.bin/tsx <file>` from that folder; they import the Madrid sim in `../sim`):

- `sun.ts`, `sun2.ts`: sun and moon elevation and bearing along both routes for each event.
- `trees.ts`: first prototypes of the new kinds (plane, holm oak, poplar, palm, Judas tree, hedge) and the
  existing kinds' triangle counts.
- `trees2.ts`: the slim `plane`, `poplar` and `grove` used here, with their triangle counts.
- `scatter.ts` (the naive plan) to `scatter5.ts`: earlier placement plans and their per-preset draw cost.
- `scatter6.ts`: this plan (per-route scatter, the zones of 3.2): the numbers in 3.3 and 11;
  `scatter6b.ts`: the same, broken down by route.
- `ponds.ts`: the land round each water body against the framework's water rule (4.1).
- `backdrop.ts`: where the Sierra backdrop shows along both routes and how much clears the land (5.4);
  arguments `x z height radius far`.
- `tints.ts`: derives 5.1's tints from the full key table and `tod.ts`'s shared keys.
- `routes.ts`: both routes printed every 100 m.
