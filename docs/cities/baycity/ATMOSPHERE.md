# The bay city: atmosphere and nature

The atmosphere and nature specialist's design for the bay city (`baycity`, "Lantern Hill & the Strait") in
Driftwing GP. Read `LAYOUT.md` first: every place, coordinate and route position (`s`) here is taken from it.
All colours are sRGB hex (convert them with `new THREE.Color(hex)`, as `tod.ts` and `terrainMesh.ts` already
do); distances are metres; hours are game hours; bearings are degrees from north (−z) through east (+x).
Every measured number comes from the scratch scripts in `atmo/` (listed in section 13) or from the game's
code on `main`; the rest are design values, given exactly so a builder can type them in. The bridge is never named: code calls it `bridge`, and so does this document.

## 0. What I assumed

- **The framework.** The Japan framework (`scratchpad/japan/DESIGN.md`, section 1). The bay city's data goes
  in `src/cities/baycity/`:
  - `sky.ts` (`CitySky`: key tints, `lamp`);
  - `land.ts` (`biome`, `paint`, `waters`);
  - `kit.ts` (`SceneryKit`: kinds, radii, TV bands, ground styles, `pick`);
  - `index.ts` (`water`, `backdrop`, `audio`), and the routes' `lampZones`;
  - `art.ts`: the city fabric (3.3), birds, sea lions, leaves, spray and steam, rain, the neon signs, the
    night billboards, the lighthouse beam, the look of LAYOUT's fog sheets.

  The engine underneath is `main`'s: `tod.ts`, `sky.ts`, the shared height fog, `scenery.ts` and
  `sceneryLayout.ts` (one item per 6.5 m cell to 150 m from the road and per 14 m cell to 720 m; instanced
  kinds in 160 m near cells and 400 m far cells; two LODs), `post.ts` and `audio.ts`. What the bay city needs
  beyond the framework is in section 12, split into "bay city only" and "needs the lead", each with a
  fallback. Where another city already asked for the same hook, this document uses its tag (Madrid's `rows`,
  `road`, `ring`, `glow`, `audio`, `streaks`, `stagger`; Greece's `wind`, `colour`, `bloom`, `whitecaps`,
  `glitter`).
- **The season is late July**, the height of the marine-layer season. The fog pours through the strait every
  evening and burns back offshore by late morning; the headland grass is summer gold; the hydrangeas on
  Lantern Hill are in full bloom; brown pelicans fly in lines along the waterfront; the sea lions are on the
  marina float. One season keeps every detail consistent: no autumn leaves, no snow.
- **Wind.** The sea breeze comes **from 285 degrees (west-north-west)** and blows toward 105 degrees:
  the unit vector `(x, z) = (0.97, 0.26)`. 7 m/s in the strait at golden hour, 4 m/s in the streets by day,
  2 m/s at night and dawn. It sets the tree sway, flags, the fog's drift, the leaves, rain slant and spray, and
  the strait's whitecaps.
- **The look in one line:** a cool blue-grey city under a pale marine sky, a white sea of fog in the strait
  with a rust-red bridge standing out of it, pastel timber houses stepping up steep hills, gold light low in
  the west, and amber lamps and foghorns at night.
- **Events.** LAYOUT fixes the first one (`baycity-above-the-fog`, Fogline Run, 17.8 → 18.9, golden hour).
  Section 6.1 proposes five more sweeps so every time of day has a race (dawn, noon, dusk, night and an
  optional squall). The career's list of events belongs to feat/gp-career; only the sweeps are proposed here.
- **Measurements.** The scatter numbers (3.4) come from an emulation of `main`'s scheme on both routes built
  with LAYOUT's own pipeline copy (`scripts/trackBay.ts`, `bayRoutes.ts`, `bayRegion.ts`): the bands and
  cells above, the keep test against the preset's density, the near cells' switch to LOD1 past 0.6 × the
  scenery distance, and a race camera 7 m behind the car with a 91.5 degree horizontal field, sampled every
  25 m of each route. The sun and moon positions (5.2) use `tod.ts`'s own formulas.

## 1. The signatures

| Signature | Where and when | Section |
|---|---|---|
| **A white sea of fog under the bridge deck**, its top gold at sunset, rolling east as the race goes on | the strait, every evening and night event | 5.3 |
| The rust-red towers standing out of the fog, uplit at night, aircraft lamps blinking | the bridge, every event | 9.5 |
| Two-tone foghorns from the towers, answered by the island's horn | whenever the fog is in | 10.2 |
| A grid of pastel houses stepping up the hills, roofs grey from above, windows lit at dusk | the whole city | 3.3, 9.3 |
| Wind-sculpted cypresses leaning east on gold headland grass; blue-grey eucalyptus woods shedding bark | the headland, the bluff | 3.1, 8.3 |
| Blue and pink hydrangeas between the hairpins of the brick-red crooked street | Hydrangea Bends | 2.3, 3.2 |
| Gulls circling the towers; pelicans in a line over the bay; sea lions barking on the marina float | the bridge, the waterfront | 8.1, 8.2 |
| The moon beside the north tower at dusk; the moon over the Pacific above the fog at night | Lamplighter, Foghorn Run | 5.2 |
| A squall on the deck, then a rainbow over Pelican Island | the optional squall | 7.2, 7.3 |
| Cable-slot hum and the turntable's bell down the Cable Drop | Lantern Hill Circuit | 10.2 |

## 2. Ground and terrain

### 2.1 Palette

| Name | Hex | Where |
|---|---|---|
| `goldGrass` (summer-dry grass) | `#a89a5c` | headland (LAYOUT's) |
| `sage` (coastal sage scrub floor) | `#7d8a5a` | headland alt (LAYOUT's) |
| `chert` (red chert outcrops) | `#7e4a3e` | headland rock, slopes over 0.6 |
| `greywacke` (grey sandstone) | `#6f6a60` | streaks in the headland's rock (2.2) |
| `icePlant` (succulent mat on sea cliffs) | `#6f8a3e` | headland and beach cliffs below 25 m |
| `icePlantFlower` | `#c8407e` | dots in the ice plant |
| `gumLitter` (eucalyptus litter) | `#5e5a45` | bluff floor (LAYOUT's) |
| `moss` | `#4f5d3a` | bluff alt (LAYOUT's) |
| `barkLitter` (shed bark strips) | `#9c8a6a` | under the biggest gums (2.2) |
| `sandstone` (LAYOUT's rock) | `#7d7466` | bluff, park, city and downtown rock |
| `wetCliff` | `#5a5248` | cliff faces below 8 m |
| `sand` | `#d8c9a0` | beach (LAYOUT's) |
| `duneGrass` | `#b8b27a` | beach alt (LAYOUT's) |
| `wetSand` | `#a89a7c` | beach below 1.2 m |
| `foam` | `#e8ecea` | the swash line on the beach (2.2) |
| `lawn` (irrigated) | `#6f8f4a` / `#7f9c55` | parks (LAYOUT's) |
| `mulch` (flower-bed soil) | `#4a3a2e` | the hydrangea beds |
| `gravelPath` (decomposed granite) | `#c9bfa8` | park paths |
| `stucco` (the city seen from afar) | `#b9b1a6` | city base (changed from LAYOUT's `#8e8b86`, see 2.2) |
| `streetAsphalt` | `#5a5c5e` | the grid's streets away from the route |
| `sidewalk` | `#a9a49c` | 2.5 m either side of every grid street |
| `backyard` | `#6c7a50` | the middle of every block |
| `paving` | `#a8a29a` / `#bab3a8` | waterfront (LAYOUT's) |
| `downtownPaving` | `#9a978f` / `#8a8780` | downtown (LAYOUT's) |
| `seawallGranite` | `#8c8f93` | seawall and moles (LAYOUT's `paint`) |
| `reservoirBrick` | `#8a4a3a` | the Old Reservoir's lining (LAYOUT's `paint`) |
| `islandRock` | `#857d6e` | Pelican Island (LAYOUT's) |
| `islandGrass` | `#a3955e` | Pelican Island alt (LAYOUT's) |
| `guano` | `#cfcabc` | Pelican Island's north cliffs |
| `silt` (sea floor) | `#5c6458` / `#4c564e` | under the sea (`water` biome) |

### 2.2 Biomes, ground styles and `paint`

The framework colours the ground per vertex from `land.paint` first, then
`kit.scenery.ground[land.biome(x, z)]` (`GroundStyle`: `base`, `alt`, `mix`, `veg`, `rock`, `beach`). The
biomes are LAYOUT's (`bayBiome`, tested in its order); `n` is the land's noise and `f` the same at 4× the
frequency. `gx = x − 300 − 120·round((x − 300) / 120)` and `gz = z + 80 − 110·round((z + 80) / 110)` are the
offsets from the nearest grid street lines.

| Biome | `base` / `alt` (`mix`) | `rock` | `veg` | `beach` | `paint` (what the table can't express) |
|---|---|---|---|---|---|
| `water` | `silt` / `#4c564e` (0.5) | `#5a5248` | 0 | | none |
| `headland` | `goldGrass` / `sage` (0.35) | `chert` | 1 | below 1.2: `wetSand` | `greywacke` where the rock shows and `n > 0.3`; `icePlant` where h < 25 and slope > 0.35, with `icePlantFlower` where `f > 0.9` |
| `bluff` | `gumLitter` / `moss` (0.4) | `sandstone` | 1 | below 1.2: `wetSand` | `barkLitter` where `f > 0.6`; `wetCliff` on faces below 8 m (slope > 0.6) |
| `beach` | `sand` / `duneGrass` (0.3) | `sandstone` | 0.5 | below 1.2: `wetSand` | `foam` where `abs(h − 0.35 − 0.12·n) < 0.1` (the swash line) |
| `waterfront` | `paving` (0.3) | `seawallGranite` | 0.2 | | LAYOUT's seawall and mole granite |
| `city` | `stucco` / `backyard` (0.3) | `sandstone` | 0.4 | | `streetAsphalt` where `min(abs(gx), abs(gz)) < 6`; `sidewalk` from 6 to 8.5; `backyard` where `min(abs(gx), abs(gz)) > 30` |
| `park` | `lawn` (0.3) | `sandstone` | 1 | | `gravelPath` where `abs(sin(x·0.021 + n·2.4)) < 0.05`; `mulch` in the hydrangea beds (x 236 to 364, z −192 to −72) where `f > −0.2`; LAYOUT's `reservoirBrick` |
| `downtown` | `downtownPaving` (0.3) | `sandstone` | 0 | | `streetAsphalt` and `sidewalk` as in `city` |
| `island` | `islandRock` / `islandGrass` (0.5) | `islandRock` | 0.3 | | `guano` mixed 50 % where slope > 0.5 and z < −1,480 |

**Why the city's base changed.** LAYOUT's `#8e8b86` (street grey) / `#6f7f52` (gardens) would paint the whole
grid one mid grey. With the fabric (3.3) standing on every lot, the ground that shows is streets, sidewalks
and backyards, so `paint` draws exactly those, and the base under the houses becomes `stucco`. Past the
fabric's last house the base is what reads, and pale stucco is how a dense city of painted houses looks from
the bridge and the headland: a white city on its hills.

**Why the headland's rock changed.** LAYOUT's grey-brown sandstone `#7d7466` stays for the city's side of the
strait. The headland gets red chert, so its road cuts and sea cliffs read warm red-brown against the gold
grass, and the two shores of the strait look like two different places.

### 2.3 The road (`road` hook; LAYOUT request 6)

- **Asphalt** `#3e4043`: a cool grey, a shade lighter than `main`'s road, so it reads against wet fog.
- **Hydrangea Bends** (Lantern 2,192.3–2,590.4) in brick `#8e4a3c`, with mortar lines `#6e3a30` every
  0.22 m across and 0.45 m along (LAYOUT request 6).
- **The Cable Drop's crossings** (the two flat crossings LAYOUT's crests jump, ±12 m round each) in pale
  concrete `#9a968e`, so the lip of each jump reads from 100 m away; LAYOUT's cable-car rails stay inlaid.
- **Wet:** the shared road shader's puddles and lamp streaks follow `uWet`. The fog drip makes the dawn and
  night events damp (`wet` 0.2–0.25, 6.1), so the lamp pools stretch into streaks on the hills.
- **Without the hook:** `main`'s road everywhere; the flower beds still carry the Bends.

## 3. Vegetation and scatter

### 3.1 The kinds

The `SceneryKit` has **four kinds**: `cypress`, `eucalyptus`, `scrub` and `palm`. LAYOUT's `rowhouse` and
`block` leave the kit and become the city fabric (3.3): as scenery kinds they made every city cell draw two
more kinds, and the first plan measured 59 calls at p95 on Medium (3.4).

The shapes use the same helpers as `scenery.ts` (`blob(detail, [rx, ry, rz], [x, y, z], lump)` an icosahedron;
`trunk(h, r0, r1, sides, [leanX, leanZ], bend, segs = 3)`; `limb(len, r0, r1, tilt, yaw, [x, y, z], sides = 4)`;
`twoSided(geometry)`; `assemble(parts, canopyCentre)` with vertex colours and radial canopy normals). Each
part is `{ geo, colour, sway, shade: [bottom, top] }`; `flower: 1` marks the blobs that take the instance
colour (Greece's `bloom`). Triangles are measured (`atmo/trees.ts`).

| Kind | LOD0 / LOD1 tris | Height at scale 1 | Footprint | Radius (LAYOUT) | TV bands |
|---|---|---|---|---|---|
| `cypress` (Monterey cypress) | 192 / 64 | 8.3 m | 3.27 m | **3.3** (3.2) | `[[0.5, 0, 3], [3.2, 3, 10]]` (LAYOUT's) |
| `eucalyptus` (blue gum) | 132 / 44 | 27.6 m | 2.66 m | **3.0** (2.6) | `[[0.4, 0, 13], [2.6, 13, 33]]` |
| `scrub` (coastal scrub, flower beds) | 80 / 40 | 1.1 m | 1.48 m | **1.5** (1.4) | none |
| `palm` (Canary date palm) | 292 / 92 | 10.9 m | 3.44 m (fronds, above 9 m) | **3.0** (2.4) | `[[0.45, 0, 9], [3.0, 9, 12]]` |

```ts
// cypress: a short leaning trunk, two limbs, layered flat "tables"; the windward (west, -x) side clipped short
const BARK = '#5a4d43', CROWN = '#2e4535';
trunk(4.2, 0.46, 0.3, lod ? 4 : 6, [0.08, 0.02], 0.45)                     // BARK, sway 0, shade [0.7, 1]
if (!lod) for (const [tilt, yaw] of [[0.7, 0.15], [0.6, 2.9]])
  limb(2.6, 0.22, 0.12, tilt, yaw, [0.35, 3.9, 0]);                         // BARK, shade [0.8, 1]
const tables = lod // [x, y, z, rx, ry, rz, detail]; lump 0.34; CROWN, sway 0.55, shade [0.42, 1.08]
  ? [[0.4, 6.6, 0, 2.9, 1.3, 2.4, 0], [0.8, 8.0, -0.2, 2.0, 0.7, 1.7, 0]]
  : [[0.3, 6.4, 0.1, 2.6, 1.0, 2.3, 1], [-1.5, 5.8, 0.5, 1.5, 0.8, 1.5, 0], [1.7, 6.0, -0.6, 1.4, 0.8, 1.4, 0], [0.5, 7.7, -0.2, 2.1, 0.65, 1.8, 0]];
assemble(parts, new THREE.Vector3(0.4, 6.6, 0));

// eucalyptus: a tall pale trunk with a slight bend, peeling bark, a loose narrow crown of four lobes
const bark = (x, y, z) => { const h = posHash(Math.round(x * 4), Math.round(y * 1.5), Math.round(z * 4));
  return h < 0.5 ? '#d8d0bc' : h < 0.8 ? '#a39d90' : '#b4936c'; };          // cream, grey, tan strips
trunk(lod ? 17 : 19, 0.46, 0.14, lod ? 4 : 6, [0.015, -0.01], 0.6)          // bark, shade [0.65, 1.05]
if (!lod) for (const [tilt, yaw, h] of [[0.4, 0.4, 13], [0.45, 3.3, 15.5]]) limb(3.0, 0.16, 0.06, tilt, yaw, [0.2, h, 0]);
const crowns = lod // [x, y, z, rx, ry, rz, colour]; all detail 0, lump 0.42, sway 1.1, shade [0.5, 1.08]
  ? [[0.5, 20.5, 0, 2.5, 6.8, 2.2, '#71856a']]
  : [[0.4, 15.5, 0.3, 2.1, 2.6, 1.9, '#6a7d62'], [0.6, 19.5, -0.4, 2.1, 3.0, 2.0, '#71856a'],
     [-0.6, 23.0, 0.2, 2.0, 2.6, 1.8, '#7d8f72'], [0.6, 26.0, -0.1, 1.4, 1.6, 1.3, '#71856a']];
assemble(parts, new THREE.Vector3(0.5, 21, 0));

// scrub: low mounds; the flower: 1 mounds take the instance colour (3.2), the rest stay '#56643a'
const mounds = lod // [x, y, z, r, flower]; blob(0, [r, 0.62 r, r], ..., 0.3), sway 0.3, shade [0.5, 1.05]
  ? [[0, 0.45, 0, 1.25, 1], [0.5, 0.35, 0.4, 0.8, 0]]
  : [[0, 0.5, 0, 0.95, 1], [0.8, 0.4, 0.35, 0.75, 0], [-0.7, 0.42, 0.45, 0.8, 1], [0.1, 0.36, -0.8, 0.7, 0]];
assemble(parts, new THREE.Vector3(0, 0.2, 0));

// palm: a thick ringed trunk, a knob, a round crown of drooping two-sided fronds in two tiers
const H = 9.5;
trunk(H, 0.62, 0.5, lod ? 4 : 6, [0.02, 0.01], 0.25, lod ? 2 : 4)            // rings: floor(y * 2.2) odd ? '#7a6a55' : '#6a5c4a'
blob(0, [0.95, 1.1, 0.95], [0.25, H + 0.4, 0.1], 0.25)                       // knob '#8a7a50', shade [0.7, 1]
// fronds: n = lod ? 7 : 14, segs = lod ? 2 : 4, length 3.5; frond k: yaw k/n * 2 pi + (k % 2) * 0.2,
// start angle (k % 2 ? 0.55 : 0.2), falling 1.25 rad along it; half-width 0.32 (1 - 0.85 t); a strip of quads,
// twoSided, translated to (0.25, H + 0.6, 0.1); colour k % 3 ? '#5d7a3a' : '#6b8445'; sway 1.2, shade [0.6, 1.05]
assemble(parts, new THREE.Vector3(0.25, H + 0.4, 0.1));
```

**Sway.** The scenery material's `aSway` moves along the wind (0.97, 0.26). The gums move most (1.1, tall and
loose) and the palms' fronds next (1.2 on short arms); cypress tables only rock (0.55).

### 3.2 Where they grow (`pick`)

`pick` is called once per scatter cell that survives the preset's keep test (one item per cell at most). The
cell is 6.5 m (42.25 m²) within 150 m of the road and 14 m (196 m²) beyond, so a rule of "one item per N m²"
places with probability `area / N`. The rules for one biome take disjoint slices of `rnd`, so they never
compete. Nothing is placed on ground under 1 m, in water, in the reservoir's basin, or where props stand
(`propBlocks`); the engine's clearance tests then keep everything 4 m (+ the margin and the item's radius)
clear of the corridor and 8.6 m clear of glide lines, as LAYOUT requires.

```ts
const fract = (v: number) => v - Math.floor(v);
// the cypress groups on the headland's folds (a cheap fixed field, no texture)
const folds = (x: number, z: number) => Math.sin(x * 0.011 + Math.sin(z * 0.007) * 2.1) * Math.cos(z * 0.013 - x * 0.004);
const inBeds = (x: number, z: number) => x > 236 && x < 364 && z > -192 && z < -72;     // Hydrangea Bends' beds
const inBasin = (x: number, z: number) => Math.hypot((x + 195.6) / 45, (z + 80) / 35) < 1.15; // the Old Reservoir
// [kind, m2 per item within 150 m of the road, m2 per item beyond (Infinity: none), condition]
type Rule = [string, number, number, ((x: number, z: number, road: number) => boolean)?];
const FILL: Record<string, Rule[]> = {
  headland: [['scrub', 300, Infinity, (x, z, road) => road < 60], ['cypress', 1400, 3500, (x, z) => folds(x, z) > 0.25]],
  bluff: [['eucalyptus', 450, 900]],
  beach: [['scrub', 500, Infinity]],
  park: [['scrub', 90, Infinity, (x, z) => inBeds(x, z)], ['cypress', 700, 2000, (x, z) => !inBasin(x, z)]],
  // waterfront, city, downtown, island: nothing scattered (palm rows below, the fabric in 3.3, the island's
  // few trees are part of its landmark mesh)
};
// scrub tints: pick encodes the place in `tint` (headland 0-0.3, beach 0.35-0.65, beds 0.7-1); colour() reads it
const TINT_BASE: Record<string, number> = { headland: 0, beach: 0.35, park: 0.7 };

pick(biome, x, z, slope, h, roadDist, rnd) {
  const area = roadDist < 150 ? 42.25 : 196;
  let lo = 0;
  for (const [kind, near, far, when] of FILL[biome] ?? []) {
    const p = area / (roadDist < 150 ? near : far);
    if (when && !when(x, z, roadDist)) continue;
    if (rnd >= lo && rnd < lo + p) {
      const v = fract(rnd * 7.31), w = fract(rnd * 13.7);
      if (kind === 'cypress') return { kind, scale: 0.8 + v * 0.5, stretch: 0.9 + w * 0.25, yaw: (v - 0.5) * 0.7 };
      if (kind === 'eucalyptus') return { kind, scale: 0.9 + v * 0.35, stretch: 1 };
      return { kind, scale: (0.7 + v * 0.8) * (roadDist < 150 ? 1 : 1.3), stretch: 1, tint: TINT_BASE[biome] + w * 0.3 };
    }
    lo += p;
  }
  return null;
}
```

- **`yaw`** is LAYOUT request 5: the cypresses keep their eastward lean, so every grove leans the same way,
  downwind. Without it the engine's random rotation spins the lean; drop the 0.7 rad and accept it.
- **Scale:** cypresses 6.6–10.8 m tall; gums 24.8–34.5 m (LAYOUT asks 25–35); scrub 0.7–1.5, chunkier in the
  far band as `main` does.
- **No street trees in the grid.** LAYOUT's "cypress as street trees at scale 0.6" is dropped: one more kind
  per city cell costs a call per cell, and the hill streets of a city like this are mostly bare pavement
  between house fronts. The green comes from the parks, the hydrangea beds and the backyards.

**Scrub colours** (Greece's `colour` + `bloom`): `colour(kind, tint, out)` gives the instance colour of a
`scrub`; the `flower: 1` mounds take it, the others keep `#56643a` times the engine's brightness jitter.

| Place (`tint`) | Share of the place's scrub, by `u = fract((tint − base) / 0.3)` |
|---|---|
| headland (0–0.3) | coyote brush `#56643a` (u < 0.45), sage `#8a9068` (< 0.75), dry gold `#b9a464` |
| beach (0.35–0.65) | sage `#8a9068` (u < 0.4), dry gold `#b9a464` (< 0.7), ice plant in flower `#c8407e` (< 0.9), nasturtium `#e8873a` |
| hydrangea beds (0.7–1) | hydrangea blue `#7d9be0` (u < 0.5), hydrangea pink `#e08cb4` (< 0.85), white `#e6e6e0` |

Without the hooks, scrub keeps its green and grey; the beds' colour then comes from the ground: `paint`
dots the `mulch` with `#7d9be0` where `f > 0.75` and `#e08cb4` where `f < −0.75`.

**Palm rows** (Madrid's `rows` hook, plus a `keep` field on each row item: 0 = every preset, 0.99 = Medium
and up). Exact places, joining the same cells, LODs and clearance checks:
- both sides of the road, 23 m from the centreline (behind LAYOUT's crowds at 13–20 m), every 14 m, the
  right side staggered 7 m;
- Fogline 3,056–3,440 and 3,640–3,790 (the marina waterfront and the finish promenade); Lantern 0–310 and
  2,950–3,213 (the promenade and the plaza);
- alternate palms take `keep` 0 and 0.99, so Low keeps every other one;
- a palm whose spot a prop or a crowd stand already holds is skipped (`propBlocks`): this drops the few
  nearest the Drawbridge Leap's crowds;
- scale `0.95 + hash · 0.15`, random yaw.

Without `rows`: `pick` returns `palm` for the `waterfront` biome where `21 < roadDist < 25` with p 0.5:
loose lines, no stagger.

### 3.3 The city fabric (houses on every lot)

The grid is the city: LAYOUT's `city` biome is rows of houses on every street, and the hills only read as
a city if they are covered. The fabric is drawn by `art.ts`, outside the `SceneryKit`, as instanced meshes on
exact lots.

**Lots.**
- Along every grid street line, `x = 300 + 120k` (north–south) and `z = −80 + 110k` (east–west), k −8 to 8.
- House centres 15.5 m from the street line on both sides, 8.2 m apart along it, none within 16 m of a
  crossing.
- Only inside `GRID_BOX`, outside `GRID_HOLES`, in the `city` or `downtown` biome, within 720 m of either
  route, on ground of 1 m or more.
- Clearance: at least 4 m + 1 m margin + the house's radius from the corridor, and 8.6 m + 1 m + the radius
  from any glide line. Lots where a landmark, a route-want row (LAYOUT's Victorian rows, Painted Row) or a
  crowd stand already stands are skipped.
- `city` lots take a `rowhouse`; `downtown` lots a `block`, on every other lot (`(round(x / 8.2) +
  round(z / 8.2))` even), since blocks are 12 m wide.
- **Keep:** lots within 150 m of a route stay on every preset; farther ones stay when a per-lot hash is under
  the preset's density.
- Result: **4,836 houses** (4,459 rowhouses, 377 blocks) on both routes' lots.

**Placement.** The front faces the street (yaw a multiple of 90 degrees: no request needed, the fabric
knows its streets). `y` is the ground at the house's centre minus 0.25 m; the plinth reaches 3 m below that,
so on the steepest 20 % blocks the downhill side never floats. Vertical stretch: rowhouses `0.9 + 0.35 ·
hash` (2–3 storeys, 10–14 m); blocks `1 + 1.6 · hash · smoothstep(700, 1000, x)` (15 m at downtown's edge, to
39 m in its middle, under LAYOUT's 40–180 m towers).

**Shapes** (`box(w, h, d, [x, y, z])` is a box with no bottom face, 10 triangles; the front is −z):

```ts
// rowhouse, 7.5 x 14 m (LAYOUT: 7.5 x 18; 14 m deep fits 15.5 m lot centres: the front stands 8.5 m from the
// street line, behind the sidewalk). LOD0 60 tris, LOD1 10 tris.
const W = 7.5, D = 14;
LOD0: box(W, 4.4, D, [0, -3.0, 0])               // plinth '#8c8478' (steps with the slope)
      box(W, 9.1, D - 0.6, [0, 1.4, 0.3])        // body: the instance colour (flower 1); its top face is roof '#77726c'
      box(3.2, 6.2, 1.1, [-1.4, 2.0, -D / 2])    // bay window: the instance colour
      box(W + 0.5, 0.7, 1.0, [0, 10.5, -D / 2 + 0.2]) // cornice, white trim '#f4f1ea'
      box(1.6, 1.4, 1.6, [2.2, 0, -D / 2 + 0.8]) // stoop '#d9d3c6'
      panes (5 quads, lit: 1) '#3a4048': [x, y, w, h] = [-1.4, 3.0, 2.6, 1.8], [-1.4, 6.4, 2.6, 1.8],
            [2.2, 3.1, 1.1, 1.8], [2.2, 6.5, 1.1, 1.8], [2.2, 1.6, 1.1, 1.4]; on the bay's face (x < 0: z = -D/2 - 1.12)
            or the front (z = -D/2 - 0.02)
LOD1: box(W, 10.5, D, [0, 0, 0])                 // the instance colour, roof-coloured top: flat roof with no gable
// block, 12 x 12 m. LOD0 52 tris, LOD1 10.
LOD0: box(12, 14, 12, [0, 0, 0])                 // instance colour, roof top '#6e6a66'
      box(12.4, 0.8, 12.4, [0, 14, 0])           // parapet '#c9c1b4'
      window bands (lit: 1) '#3a4048': two 1.6 m bands at y 4.2 and 9.0 on all four faces, 10.4 m long, twoSided
LOD1: box(12, 14.8, 12, [0, 0, 0])
```

The fabric is flat-roofed (cornices, the city's commonest Victorian front). Gables stay where LAYOUT puts
them: Painted Row and the route-want rows, which the landmark designer builds.

**Colours** (per instance, `setColorAt`; the `flower: 1` parts take it, the rest keep their vertex colour):

| Rowhouse body | Share | | Block body | Share |
|---|---|---|---|---|
| stucco white `#e8e2d8` | 22 % | | stucco `#e0d8cc` | 40 % |
| sand `#d8c8a8` | 14 % | | concrete `#b8b4ac` | 25 % |
| grey-blue `#9aa6b0` | 10 % | | brick `#9a5a48` | 15 % |
| pale green `#c2cba8` | 8 % | | cream `#e8dcc0` | 12 % |
| salmon `#d9a690` | 6 % | | terracotta `#c08060` | 8 % |
| slate `#8e96a0` | 6 % | | | |
| ochre `#c9a86a` | 4 % | | | |
| pastels, 30 % in all: lavender `#b8a6cc`, mint `#a8cfb4`, butter `#ecd68c`, rose `#e0a4a8`, sky `#a4c4dc`, cream `#efe4cc`, sage `#a9b48e` | 4.3 % each | | | |

The seven pastels are also Painted Row's seven colourways (LAYOUT names them; these are their hexes), so the
landmark and the fabric match.

**Drawing.**
- **Near:** one `InstancedMesh` per 320 m tile (aligned to multiples of 320) and house kind, at LOD0, drawn
  when a house of the tile is within 200 m of the camera; its vertex shader collapses instances farther than
  200 m (`gl_Position = vec4(0.0)`), so only the near houses rasterize.
- **Far:** one `InstancedMesh` holding every kept house at LOD1, drawn to the far plane, whose vertex shader
  collapses the instances within 200 m instead. One call shows the whole city from the bridge and the
  headland, where cells cut at the scenery distance would leave the hills bare.
- **Shadows:** the near houses only, as one shadow set per kind rebuilt like the scenery's (copies of the
  houses in reach of the shadow box, layer 7): at most 2 calls in the shadow pass.
- **Material:** `MeshStandardMaterial` with vertex colours, roughness 0.85; the windows' night terms are in
  9.3. The atlas LAYOUT lists for Victorian façades (1,024 × 512) belongs to Painted Row and the route-want
  rows; the fabric needs no texture.

### 3.4 Cost (measured)

`atmo/scatter.ts` with `FAR=1` (the plan above): the scenery's four kinds in their cells, the fabric's near
tiles and its far mesh, seen by the race camera every 25 m of both routes. Calls are per pass (the main
pass); triangles are what `renderer.info` counts, which includes the far mesh's collapsed instances.

| Preset | Calls median / p95 / max | Triangles median / p95 / max | Items kept (Fogline / Lantern) |
|---|---|---|---|
| Low | 6 / 14 / 16 | 40.5k / 48.5k / 51.7k | 861 / 330 |
| **Medium** | **9 / 22 / 26** | **61.8k / 81.1k / 88.5k** | 1,384 / 554 |
| High | 11 / 27 / 31 | 79.8k / 115.0k / 123.8k | 1,785 / 673 |
| Ultra | 14 / 31 / 34 | 85.8k / 122.2k / 134.0k | 1,785 / 673 |

- **By route on Medium:** Fogline median 11, p95 23, max 26 calls (61.5k / 86.3k triangles); Lantern median
  8, p95 17, max 19 (62.0k / 77.2k).
- **Medium's worst views:** the Fogline grid (s 36), 26 calls: 11 cypress and 14 scrub cells of the headland
  plus the far city, 66k triangles; Headland Road (s 62–114), 23–25; the bridge's south half (s 1,674–1,700),
  24: the bluff's gum cells ahead (19) plus 4 cypress, 80–82k triangles.
- **Placed at density 1:** headland cypress 232 and scrub 325; park cypress 170 and scrub 25; bluff gums 879;
  promenade palms 154 (1,785 items); the fabric's 4,836 houses in 27 tiles. Zone areas within 720 m of a
  route: headland 2.05 km², city 2.42, bluff 0.55, park 0.28, downtown 0.24, waterfront 0.09, beach 0.07.
- Ultra places no more items than High (the keep test is already passed by every cell at density 1); its
  extra cost is the longer scenery distance.
- **Shadow pass:** one set per caster kind (cypress, eucalyptus, palm; scrub casts none, as `bush` on
  `main`) and per house kind (rowhouse, block): at most 5 calls, only where the preset casts shadows.

**How the plan got here** (Medium, both routes; `atmo/scatter1.ts` and `scatter.ts` with its knobs):

| Plan | Calls median / p95 / max | Triangles p95 |
|---|---|---|
| LAYOUT's kit: six kinds, houses and blocks as scenery, scrub everywhere | p95 59 | 154k |
| One kind per zone; houses as 320 m tiles, LOD1 past 200 m, cut at the scenery distance | 12 / 22 / 25 | 65.4k |
| Tiles of 400 / 240 / 200 m instead | p95 22 / 28 / 32 | 80k / 52k / 47k |
| Houses only within 480 m of a route | 12 / 22 / 25 | 63.7k |
| **This plan:** near tiles at LOD0 within 200 m, the far mesh for everything else | **9 / 22 / 26** | **81.1k** |

The last plan costs 16k more triangles at p95 than tiles cut at the scenery distance, for the same p95 calls
(and 5 fewer on the circuit), and it shows the whole city from the bridge and the headland instead of bare
hills past 650 m.

## 4. Water

### 4.1 The sea (`CityWater`)

```ts
water: { colour: '#1f4b57', deep: '#0c2733', wind: 0.5, calm: 0.2, roughness: 0.08 },
```

- **Colour:** Pacific steel blue-green, greyer than the game's `#0e4b5c` (more red, less blue): the cold
  upwelling sea under a pale sky. `deep` is the strait's slate.
- **`calm` 0.2:** the bay is never a mirror; the sea breeze blows every afternoon.
- **`wind` 0.5:** the strait's chop. The framework moves the normal scale between `calm` and `wind` with
  `cloud + rain`; with Greece's `wind` hook it uses `clamp(cloud + rain + wind, 0, 1)` and the events' wind
  (6.1), so a clear golden hour in the strait is choppy, not calm.
- **`roughness` 0.08:** a soft sheen under the marine sky; the low sun still draws its road.
- **Whitecaps** (Greece's `whitecaps`): coverage `0.08 · smoothstep(0.45, 0.9, wind)`, times 1 west of x
  −1,100 (the strait), 0.4 in the bay, and 0 in the calm zones. Golden hour (wind 0.6) gets about 2 % of the
  strait white; the squall (0.9) 8 %.
- **Glitter** (Greece's `glitter`): the sun's road on the Pacific at golden hour, to the right of the deck;
  the fog bank covers it near the bridge, so it shows out west.

**Calm zones** (the `calm` tag: LAYOUT request 9; the fraction of the open sea's wave normals):

| Zone | Shape | Calm |
|---|---|---|
| Marina basin | box x −910 to −430, z −805 to −645 | 0.2 |
| Canal | box x −463 to −447, z −645 to −548 | 0.15 |
| Ferry slip (the Leap) | box x −311 to −289, z −645 to −578 | 0.2 |
| The Lagoon | ellipse (−470, −500), rx 82, rz 56 | 0.1 |

Edges blend over 12 m. Without the tag: the bay's chop everywhere, as LAYOUT's fallback says.

### 4.2 The Old Reservoir and the Lagoon

- **The Old Reservoir pond** is LAYOUT's one `WaterBody`, unchanged: `{ id: 'reservoir', kind: 'pond', level:
  31, ellipses: [{ x: -195.6, z: -80, rx: 40, rz: 31 }], colour: '#3e5c55', calm: 0.6 }`. Its brick lining is
  `paint` (`reservoirBrick` from radius 0.86 to 1.0). At night it holds the gatehouse lamp and the loop's
  Hillcrest Lanterns (9.1) as streaks (Madrid's `streaks`; without it, the env map's sky).
- **The Lagoon** is open to the canal and the marina, so it is the sea plane at level 0, made calm by its
  zone above. LAYOUT's request 9 calls it a pond body, but its `waters` list holds only the reservoir; a body
  5 cm above the plane would fight it for depth. The Rotunda (−605, 13, −470) reflects in it.

### 4.3 Shores

- The beach's swash line is ground paint (`foam`, 2.2).
- Waves slap the moles' heads and the seawall: spray bursts (8.4).
- In the evening the fog bank (5.3) covers the strait's shores and the sea under the bridge.

## 5. Sky and fog

### 5.1 The bay city's time-of-day keys

`sky.keys` is a `KeyTint[]` on the shared `KEYS` in `tod.ts` (the framework's `cityKeys` merges it once per
city; a field left out keeps the shared value). Every hour is an existing key, so nothing is inserted.
Compared with the shared table:
- **Day** is paler and cooler: a marine haze, a lighter zenith, a misty horizon, a little more fog and a
  little less saturation.
- **Golden hour** keeps the shared gold and orange, but the side away from the sun turns grey-violet (the fog
  bank's colour) and the fog thickens toward sunset.
- **Dusk** is rose and violet. **Dawn** is soft rose over grey-violet, through the marine layer.
- **Night** has a warm purple horizon (the city's sodium light on the underside of the fog), clouds lit from
  below, and fewer stars.

```ts
export const SKY: CitySky = {
  fogScale: 1,            // the fog density is set per key
  lamp: '#ffc48a',        // LAYOUT's lamp colour: road pools (9.2) and lamp heads (9.1); the bridge's own in 9.2
  keys: [
    { h: 0, zenith: '#060a1c', horizon: '#35283e', away: '#1a1c36', fog: '#1c1a30', fogSun: '#24203a', fogD: 0.00095, cloudLit: '#4a3c58', stars: 0.55, tint: '#d2d0ee' },
    { h: 4.6, horizon: '#2c2a46', away: '#1c1e3c', fog: '#1e1c38', fogSun: '#2a2646', fogD: 0.00095, cloudLit: '#463e60', stars: 0.5, tint: '#d0d0f4' },
    { h: 5.6, zenith: '#2a3266', horizon: '#d8a0a0', away: '#646288', sun: '#ffa888', fog: '#6c6a8c', fogSun: '#c8999e', fogD: 0.001, cloudLit: '#f0b8a8', cloudShade: '#4c4670', stars: 0.2, tint: '#f6e2e6', sat: 1.08, glow: 0.9 },
    { h: 6.4, zenith: '#4a64a8', horizon: '#f2c4a0', sun: '#ffc898', sunI: 2.2, fog: '#b0b4c8', fogSun: '#f0c4a4', fogD: 0.0008, cloudShade: '#7a7494', lights: 0.3, sat: 1.08, glow: 0.9 },
    { h: 8.5, zenith: '#3270c8', horizon: '#d6e0ea', away: '#b4c8e0', fog: '#bccad8', fogSun: '#e8e4dc', fogD: 0.0005, cloudShade: '#98a6bc', tint: '#f8f8f8', sat: 1.04, con: 1.07 },
    { h: 12.5, zenith: '#2d6cc8', horizon: '#d4e0ea', away: '#b8cfe4', sun: '#fff4e4', sunI: 3.9, fog: '#bfcdd8', fogSun: '#e2e6ea', fogD: 0.00045, cloudShade: '#9aa6b4', tint: '#f6f8fa', sat: 1.02, con: 1.07 },
    { h: 16.2, horizon: '#e6dcc8', away: '#aac0dc', fog: '#b4c2d4', fogSun: '#e8d6bc', fogD: 0.0005, cloudShade: '#9c9cb0', sat: 1.1 },
    { h: 17.9, away: '#9fb2cc', fog: '#a6b2c6', fogD: 0.0006 },
    { h: 18.9, away: '#b99ab8', fogD: 0.00075, cloudShade: '#583c66' },
    { h: 19.6, horizon: '#c85a78', away: '#4a4472', fogSun: '#9c4c6c', fogD: 0.00085, cloudLit: '#c96690', stars: 0.25 },
    { h: 20.6, horizon: '#33283f', away: '#181b36', fog: '#1c1a32', fogSun: '#24203c', fogD: 0.00095, cloudLit: '#463a56', stars: 0.5, tint: '#d2d0ee' },
    { h: 24, zenith: '#060a1c', horizon: '#35283e', away: '#1a1c36', fog: '#1c1a30', fogSun: '#24203a', fogD: 0.00095, cloudLit: '#4a3c58', stars: 0.55, tint: '#d2d0ee' },
  ],
};
```

For reading, the same keys with every field (`atmo/tints.ts` derives the tints above from this table by
dropping the fields equal to the shared ones):

```ts
const BAY_KEYS = [ // full values; the tints above are these minus the shared fields
  { h: 0, zenith: '#060a1c', horizon: '#35283e', away: '#1a1c36', ground: '#0a0c16', sun: '#8fa6ff', sunI: 0.18, env: 0.35, fog: '#1c1a30', fogSun: '#24203a', fogD: 0.00095, exp: 1.25, cloudLit: '#4a3c58', cloudShade: '#0a0d1e', stars: 0.55, lights: 1, bloom: 1.1, tint: '#d2d0ee', sat: 1.08, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 4.6, zenith: '#060a1f', horizon: '#2c2a46', away: '#1c1e3c', ground: '#0d0f1b', sun: '#8fa6ff', sunI: 0.2, env: 0.4, fog: '#1e1c38', fogSun: '#2a2646', fogD: 0.00095, exp: 1.2, cloudLit: '#463e60', cloudShade: '#0d1024', stars: 0.5, lights: 1, bloom: 1.05, tint: '#d0d0f4', sat: 1.06, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 5.6, zenith: '#2a3266', horizon: '#d8a0a0', away: '#646288', ground: '#2b2234', sun: '#ffa888', sunI: 0.9, env: 0.55, fog: '#6c6a8c', fogSun: '#c8999e', fogD: 0.001, exp: 1.15, cloudLit: '#f0b8a8', cloudShade: '#4c4670', stars: 0.2, lights: 0.7, bloom: 0.95, tint: '#f6e2e6', sat: 1.08, con: 1.06, lift: 0.012, glow: 0.9 },
  { h: 6.4, zenith: '#4a64a8', horizon: '#f2c4a0', away: '#a9b0d2', ground: '#3a302c', sun: '#ffc898', sunI: 2.2, env: 0.75, fog: '#b0b4c8', fogSun: '#f0c4a4', fogD: 0.0008, exp: 1.05, cloudLit: '#ffe0c0', cloudShade: '#7a7494', stars: 0, lights: 0.3, bloom: 0.8, tint: '#fff0e6', sat: 1.08, con: 1.07, lift: 0.006, glow: 0.9 },
  { h: 8.5, zenith: '#3270c8', horizon: '#d6e0ea', away: '#b4c8e0', ground: '#3a3a36', sun: '#fff0d8', sunI: 3.6, env: 0.85, fog: '#bccad8', fogSun: '#e8e4dc', fogD: 0.0005, exp: 1, cloudLit: '#ffffff', cloudShade: '#98a6bc', stars: 0, lights: 0, bloom: 0.6, tint: '#f8f8f8', sat: 1.04, con: 1.07, lift: 0, glow: 0.5 },
  { h: 12.5, zenith: '#2d6cc8', horizon: '#d4e0ea', away: '#b8cfe4', ground: '#3d3d3a', sun: '#fff4e4', sunI: 3.9, env: 0.9, fog: '#bfcdd8', fogSun: '#e2e6ea', fogD: 0.00045, exp: 1, cloudLit: '#ffffff', cloudShade: '#9aa6b4', stars: 0, lights: 0, bloom: 0.55, tint: '#f6f8fa', sat: 1.02, con: 1.07, lift: 0, glow: 0.4 },
  { h: 16.2, zenith: '#3068c0', horizon: '#e6dcc8', away: '#aac0dc', ground: '#3d3830', sun: '#ffe4b8', sunI: 3.7, env: 0.85, fog: '#b4c2d4', fogSun: '#e8d6bc', fogD: 0.0005, exp: 1, cloudLit: '#fff2dc', cloudShade: '#9c9cb0', stars: 0, lights: 0, bloom: 0.65, tint: '#fff8ee', sat: 1.1, con: 1.08, lift: 0, glow: 0.7 },
  { h: 17.9, zenith: '#2f5fae', horizon: '#ffb468', away: '#9fb2cc', ground: '#2e2a26', sun: '#ffc27a', sunI: 3.4, env: 0.8, fog: '#a6b2c6', fogSun: '#f4b07a', fogD: 0.0006, exp: 1, cloudLit: '#ffd2a0', cloudShade: '#7d7aa0', stars: 0, lights: 0.1, bloom: 0.9, tint: '#fff2e2', sat: 1.16, con: 1.09, lift: 0, glow: 1.3 },
  { h: 18.9, zenith: '#25397a', horizon: '#ff7d4a', away: '#b99ab8', ground: '#36272a', sun: '#ff8c50', sunI: 2.2, env: 0.65, fog: '#a07c9a', fogSun: '#ff8a5a', fogD: 0.00075, exp: 1.08, cloudLit: '#ff9a6a', cloudShade: '#583c66', stars: 0.05, lights: 0.45, bloom: 1.1, tint: '#ffe6d8', sat: 1.16, con: 1.08, lift: 0.008, glow: 1.5 },
  { h: 19.6, zenith: '#1a2152', horizon: '#c85a78', away: '#4a4472', ground: '#271e2e', sun: '#ff5a50', sunI: 0.6, env: 0.5, fog: '#3e3866', fogSun: '#9c4c6c', fogD: 0.00085, exp: 1.18, cloudLit: '#c96690', cloudShade: '#2e2148', stars: 0.25, lights: 0.85, bloom: 1.15, tint: '#f0d0ec', sat: 1.14, con: 1.07, lift: 0.01, glow: 1 },
  { h: 20.6, zenith: '#070a1f', horizon: '#33283f', away: '#181b36', ground: '#0c0e19', sun: '#8fa6ff', sunI: 0.2, env: 0.38, fog: '#1c1a32', fogSun: '#24203c', fogD: 0.00095, exp: 1.25, cloudLit: '#463a56', cloudShade: '#0b0e22', stars: 0.5, lights: 1, bloom: 1.1, tint: '#d2d0ee', sat: 1.08, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 24, zenith: '#060a1c', horizon: '#35283e', away: '#1a1c36', ground: '#0a0c16', sun: '#8fa6ff', sunI: 0.18, env: 0.35, fog: '#1c1a30', fogSun: '#24203a', fogD: 0.00095, exp: 1.25, cloudLit: '#4a3c58', cloudShade: '#0a0d1e', stars: 0.55, lights: 1, bloom: 1.1, tint: '#d2d0ee', sat: 1.08, con: 1.06, lift: 0.01, glow: 0.2 },
];
```

**Clouds:** `baseCloud` 0.2 unless an event sets it: the marine layer is the fog bank (5.3), not cloud, and
the sky above it is clear.

### 5.2 Where the sun and moon stand

From `tod.ts`'s own formulas (`atmo/sun.ts`; "relative" is the bearing from the road's heading, + right).
The moon is the shared one: at every evening and night hour it sits 20 degrees up at bearing `293 +
sunYaw·57.3`.

| Event | Place | Hour | Sun (or moon) | Relative |
|---|---|---|---|---|
| Above the Fog (yaw 0) | the grid, s 36, heading west | 17.80 | sun 16.9° up at 252° | −18 |
| | Fogline Bend's exit to mid-span, heading south | 18.01–18.20 | sun 14.3° → 11.8° at 255–257° | +75 to +77: across the deck, through the suspenders |
| | Anchorage exit to the finish, heading east | 18.42–18.90 | sun 9.0° → 2.7° at 261–267° | behind (+170 to +177) |
| Marine Layer (dawn, yaw −0.35) | Ridge Street, Painted Row, top of the Bends, heading east | lap 1 6.13–6.21; lap 3 6.73–6.81 | sun −0.9° → 0.1°; lap 3 7.0° → 8.0°, at 69–78° | −21 to −12: ahead-left, off the road's vanishing point |
| | the Cable Drop, heading north | 6.24–6.86 | sun 0.6° → 8.7° at 71–79° | +71 to +79 |
| Noon time attack (yaw 0) | everywhere | 12.4–12.9 | sun 54.4° up at 177–182° | +90 on Ridge Street, behind on the Drop |
| Lamplighter (dusk, yaw 0) | the start line and the marina, heading west | lap 1 19.10; lap 3 19.57 | sun 0° → −6.8° at 270–277°, dead ahead; moon 20° up at 293° | sun 0 to +8; moon +23, beside the north tower (+29°) |
| Foghorn Run (night, yaw −0.8) | the grid | 21.2 | moon 20° up at 247° | −23 |
| | the bridge, heading south | 21.33–21.47 | moon at 247° | +67: over the Pacific, above the fog |
| | the waterfront and the finish | 21.71–21.80 | moon at 247° | +157, behind |
| Squall (yaw 0) | the bridge | 15.98–16.17 | sun 37.5° → 35.7° at 226–229° | +46 to +49 |
| | the waterfront and the finish | 16.48–16.60 | sun 32.5° → 31.1° at 233–235° | behind-right; the rainbow ahead-left (7.3) |

- **Why `sunYaw` −0.35 at dawn:** with yaw 0 the rising sun sits on the road's vanishing point (relative −1
  to +8) all along Ridge Street and into the top of the Bends, the tightest hairpins of the tour. At −0.35 it
  hangs 12–21 degrees left, in the frame but off the line.
- **Why −0.8 at night:** with yaw 0 the moon sits behind the right shoulder on the bridge (+113); at −0.8 it
  rides over the Pacific on the right of the deck, above the fog, and lights the fog's top.
- **The sun sets at 19.1** on the sea horizon at 270 degrees, out through the strait: the golden-hour sprint
  ends 2.7 degrees above it.

### 5.3 The marine layer (the fog bank)

LAYOUT's fog is a set of instanced sheets (Medium 12, High 24, Ultra 32; off on Low). This adds the fog
**sea** itself to the shared height fog (`fogbank` hook), at no draw call: everything below the bank's top
inside its outline turns to fog, on every preset, Low included (LAYOUT's risk 4). The sheets ride on top of
it and give it texture.

**Coverage by hour** (`cover`, 0 to 1; smoothstep between these keys), times `1 − rain`:

| Hour | 0 | 9.5 | 12.0 | 16.0 | 17.8 | 18.9 | 24 |
|---|---|---|---|---|---|---|---|
| `cover` | 1 | 1 | 0.15 | 0.15 | 0.4 | 1 | 1 |

So the bank burns back offshore by noon, waits out west through the afternoon, and rolls in through the
golden hour: Above the Fog starts at 0.4 and ends at 1, as LAYOUT asks; dusk, night and dawn are full.

**Shape** (all on the CPU each frame from `cover`):
- the east edge `edge = −1900 + 800·cover`: x −1,580 at 0.4 (just past the bridge), −1,100 at 1 (a tongue
  540 m into the bay); soft over ±200 m;
- the strait band z −1,800 to −760, soft over 60 m at both sides, so it stays 155 m or more off the
  waterfront road (z −605) and clear of the Brick Fort (z −750);
- the top `top = 32 + 10·cover`: 36 m at 0.4, 42 m at 1, rippled ±3 m by noise. Inside the outline at full
  cover the Fogline's road stays at least 10.3 m above it (at s 872, where the deck begins), and the circuit
  never enters it (`atmo/fogcheck.ts`). 37 % of the outline is land: the cliffs and the headland's foot dip
  into the fog.

**The shader** (in the shared fog chunk, after the height fog; `wp` is the world position, `d` the view
distance):

```glsl
uniform vec4 dwBank;        // x: edge (m), y: top (m), z: cover, w: 1 when on
uniform vec3 dwBankLit, dwBankShade, dwBankGlow;   // glow already times night (section 9)
uniform vec2 dwBankDrift;   // the noise's offset, summed on the CPU: += (0.97, 0.26) x (1 + 2 wind) m/s x dt
float bm = (1.0 - smoothstep(dwBank.x - 200.0, dwBank.x + 200.0, wp.x))
         * smoothstep(-1860.0, -1800.0, wp.z) * (1.0 - smoothstep(-820.0, -760.0, wp.z));
if (bm * dwBank.w > 0.0) {
  float n = vnoise2(wp.xz * 0.0045 - dwBankDrift * 0.0045) * 0.65 + vnoise2(wp.xz * 0.013) * 0.35; // 0..1
  float top = dwBank.y + (n - 0.5) * 6.0;
  float bank = bm * smoothstep(0.0, 0.2, dwBank.z) * (1.0 - smoothstep(top - 10.0, top + 2.0, wp.y))
             * (1.0 - exp(-d * 0.03));
  vec3 col = mix(dwBankShade, dwBankLit, smoothstep(top - 14.0, top, wp.y));
  col += dwBankGlow * exp(-abs(wp.x + 1640.0) / 60.0) * smoothstep(top - 8.0, top, wp.y);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, col, bank * 0.97);
}
```

- `vnoise2` is a plain 2D value noise in the chunk (four hashes): not every material that includes the fog
  chunk binds `uNoise`.
- **Colours:** `dwBankLit = mix(fogColor, cloudLit, 0.6)`, `dwBankShade = mix(fogColor, cloudShade, 0.55)`
  from the atmosphere each frame (`THREE.Color.lerp`, in the linear working space). With 5.1's keys
  (`atmo/tints.ts`):

  | Hour | 12.5 | 17.9 | 18.9 | 19.6 | 0 | 5.6 | 6.4 |
  |---|---|---|---|---|---|---|---|
  | top (lit) | `#e8edf0` | `#e1c6b0` | `#df8f80` | `#a45781` | `#3c314b` | `#c99f9e` | `#e4d0c3` |
  | depths (shade) | `#acb9c5` | `#9197b2` | `#7f5f81` | `#362d57` | `#141427` | `#5c587e` | `#9595ae` |

- **At night** the fog glows under the bridge: `dwBankGlow = #ffa54a × 0.35 × night`, falling off over 60 m
  either side of the deck's line (x −1,640), on the bank's top 8 m: the sodium deck lamps lighting the fog
  from above.
- **From the deck** the sea 55 m below is 78 % fog (`1 − exp(−55 · 0.03)`), and fully white past 100 m; the
  sheets complete it on Medium and up. **From the waterfront** the towers rise out of a white wall whose top
  is the bank's.
- **Cost:** 0 calls; about 40 ALU per fragment inside the outline only.

**LAYOUT's sheets** take the same `cover`, `edge` and colours: `round(count · cover)` sheets are shown, all
west of `edge + 150`, between `top − 6` and `top + 2`; their tops `dwBankLit`, their undersides
`dwBankShade`, and at night the same glow term near the deck. Alpha is discarded under 0.02 to save
overdraw.

**Without `fogbank`:** LAYOUT's sheets alone on Medium and up; on Low, LAYOUT's own fallback (six large sheets
west of the bridge if the frame time allows, else none). Greece's `fogLayer` is no substitute: it has no
outline, so it would fog the waterfront and the Leap, which LAYOUT keeps under open sky.

### 5.4 The horizon

- **North:** LAYOUT's backdrop, `{ kind: 'ridge', x: -2600, z: -9500, height: 780, radius: 6000, profile:
  1.4, haze: [0.9, 0.45], segments: [48, 96] }`, a broad coastal mountain with no snow; the framework hazes it
  with the hour.
- **West:** the Pacific to a flat horizon; the sun sets there at 270 degrees.
- **East: the East Bay hills** (LAYOUT request 10) as Madrid's low horizon ring (`ring`): one camera-centred
  band at 12 km, 256 triangles, 1 call. Crest table for bearings `b` from 20 to 165 degrees:
  `crest(b) = (1.9 + 0.45·sin((b − 20)·0.061) + 0.2·sin((b − 20)·0.173 + 1.3)) · smoothstep(20, 30, b) ·
  (1 − smoothstep(155, 165, b))` degrees above the horizon (1.3 to 2.5). Colour `mix(fogColor, '#5a6478',
  0.45)` by day and `mix(fogColor, '#141526', 0.6)` at night, when its foot carries the far shore's lights:
  `night · step(0.62, hash(floor(b · 25))) · (1 − smoothstep(0, 0.25, elev − foot))` in `#ffb870`, each dot
  twinkling `0.7 + 0.3·sin(time · 3 + hash · 6.28)`. Without `ring`: LAYOUT's second ridge (x 11,000, z
  −1,500, height 420, radius 7,000), 1 call.
- **South:** the city's own hills and the Twin Summits' mast.

### 5.5 Skyglow

Madrid's `glow` hook (`CitySky.skyglow`): `{ colour: '#ff9466', strength: 0.08 + 0.06·cover }`, times
`night` (section 9): the city's light on the underside of the marine air is strongest when the fog is in.
Without it the night keys' warm horizon (`#35283e`) carries it.

## 6. Palettes by time of day

| Period | Hours (event) | Sky | Sun and light | The fog bank | Sea | Lights |
|---|---|---|---|---|---|---|
| **Night** | 20.6–4.6 (Foghorn Run) | zenith `#060a1c`; a warm purple horizon `#35283e` (the city under the fog); stars 0.5–0.55 | the moon 20° up, `#8fa6ff` at 0.18–0.2 | full; top `#3c314b`, depths `#141427`; sodium glow under the deck | black teal; lamp streaks in the marina | 1: windows 55 % lit, 30 % after 1.0 |
| **Dawn** | 5.6–6.9 (Marine Layer) | rose horizon `#d8a0a0` turning peach `#f2c4a0`; grey-violet away `#646288` | sun `#ffa888` → `#ffc898`, low and hazy (`sunI` 2.2 at 6.4) | full; top `#c99f9e` → `#e4d0c3`, depths `#5c587e` → `#9595ae` | grey | 0.7 → 0.3 (the Marine Layer: 0.5 → 0.26): lamps still on, windows waking (45 %) |
| **Day** | 8.5–16.2 (noon time attack) | zenith `#2d6cc8`, a misty horizon `#d4e0ea` | sun `#fff4e4` at 3.9 | offshore (cover 0.15), top `#e8edf0`: a white band out west | steel blue, a few whitecaps in the strait (1 %) | `night` 0 |
| **Golden hour** | 17.9–18.9 (Above the Fog) | horizon `#ffb468` → `#ff7d4a`; the away side grey-violet `#9fb2cc` → `#b99ab8` | sun `#ffc27a` at 3.4 → `#ff8c50` at 2.2, raking across the deck | rolling in, 0.4 → 1; top gold `#e1c6b0` → coral `#df8f80`; depths violet `#9197b2` → `#7f5f81` | a gold road out west | 0.12 → 0.45 (`night` 0 → 0.4): the deck lamps come on as the sprint ends |
| **Dusk** | 19.1–19.8 (Lamplighter) | horizon rose `#c85a78`, away violet `#4a4472`; stars 0.25 | the sun setting dead ahead on lap 1, `#ff8c50` → `#ff5a50` (`sunI` 1.9 → 0.56); the moon by the north tower | full; top lilac `#a45781`, depths `#362d57` | violet | 0.53 → 0.87 over the three laps (`night` 0.56 → 1) |

### 6.1 Event recipes

The `sweep` is this document's proposal; `id`, `type`, `route` and `laps` follow `EventDef` on `main`
(`type` is one of `'sprint' | 'circuit' | 'drift' | 'timeattack' | 'sunset'`), and the career fields are
feat/gp-career's. `clear(c)` is `events.ts`'s helper (`[{ t: 0, wet: 0, rain: 0, cloud: c, fog: 0 }]`).
The wind in each comment is Greece's `WeatherKey.wind`: add it to every key once that hook exists (a literal
with it fails to compile before).

```ts
// 1. LAYOUT's first event, unchanged: Fogline Run at golden hour.
{ id: 'baycity-above-the-fog', type: 'sprint', route: 'baycity-fogline', laps: 1,
  sweep: { from: 17.8, to: 18.9, weather: clear(0.2), sunYaw: 0, baseCloud: 0.2 } },          // wind 0.6
// 2. Marine Layer: Lantern Hill Circuit, 3 laps at dawn; a fog race in lap 1 that clears by lap 3; damp.
{ id: 'baycity-marine-layer', type: 'circuit', route: 'baycity-lantern', laps: 3,
  sweep: { from: 6.0, to: 6.9, sunYaw: -0.35, baseCloud: 0.35, weather: [
    { t: 0, wet: 0.25, rain: 0, cloud: 0.5, fog: 0.45 },
    { t: 0.55, wet: 0.15, rain: 0, cloud: 0.3, fog: 0.25 },
    { t: 1, wet: 0.05, rain: 0, cloud: 0.15, fog: 0.1 }] } },                                  // wind 0.15
// 3. Noon time attack on the circuit: crisp light, the fog offshore, a few whitecaps in the strait.
{ id: 'baycity-noon', type: 'timeattack', route: 'baycity-lantern', laps: 1,
  sweep: { from: 12.4, to: 12.9, weather: clear(0.15), sunYaw: 0, baseCloud: 0.15 } },        // wind 0.55
// 4. Lamplighter: the circuit at dusk, 3 laps; the city lights up lap by lap, the moon by the north tower.
{ id: 'baycity-lamplighter', type: 'circuit', route: 'baycity-lantern', laps: 3,
  sweep: { from: 19.1, to: 19.8, weather: clear(0.25), sunYaw: 0, baseCloud: 0.25 } },        // wind 0.35
// 5. Foghorn Run: the sprint at night over a full fog bank, damp roads, the moon over the Pacific.
{ id: 'baycity-foghorn', type: 'sprint', route: 'baycity-fogline', laps: 1,
  sweep: { from: 21.2, to: 21.8, sunYaw: -0.8, baseCloud: 0.3,
    weather: [{ t: 0, wet: 0.2, rain: 0, cloud: 0.3, fog: 0.2 }] } },                         // wind 0.2
// 6. Squall Line (optional): the sprint in a Pacific squall that clears to a rainbow over the bay.
{ id: 'baycity-squall', type: 'sprint', route: 'baycity-fogline', laps: 1,
  sweep: { from: 15.8, to: 16.6, sunYaw: 0, baseCloud: 0.3, weather: [
    { t: 0, wet: 0.1, rain: 0.1, cloud: 0.55, fog: 0.1 },
    { t: 0.18, wet: 0.6, rain: 0.6, cloud: 0.85, fog: 0.2 },
    { t: 0.5, wet: 0.7, rain: 0.45, cloud: 0.75, fog: 0.15 },
    { t: 0.72, wet: 0.55, rain: 0.08, cloud: 0.45, fog: 0.05 },
    { t: 1, wet: 0.4, rain: 0.03, cloud: 0.3, fog: 0 }] } },                                   // wind 0.9 -> 0.5
// name, classes, rivals, pace, targets, reward and blurb: the career's (feat/gp-career)
```

- **Marine Layer:** `fog` 0.45 multiplies the 6.0 h density (0.0009) by 2.1, so in lap 1 the city fades out by
  about 700 m and the downtown towers ahead of Ridge Street are shapes; by lap 3 (fog 0.1, × 1.25) the view
  is open and the sun is up 7–9 degrees. `cloud` 0.5 greys the sky about 30 % toward the shared storm colours
  and takes 40 % off the sun: the overcast of the marine layer. Grip at `wet` 0.25 is 0.93.
- **Lamplighter:** `lights` runs 0.53 → 0.87 across the race (`night`, section 9: 0.56 → 1), so each lap passes
  more windows lit and brighter signs; the lamp heads and pools follow `lights` itself.
- **Foghorn Run:** `fog` 0.2 (× 1.5) puts the north tower, 670 m from the grid, half into the haze (34 % at
  its top, 52 % at the deck): it shows as its uplit portal and red beacon until Fogline Bend lines it up.
- **Squall:** the rain falls on the bridge (t 0.18–0.5 is s 700–1,880), eases over the bluff and stops on
  Fort Hill Steps; grip falls to 0.80 at `wet` 0.7 and is back to 0.89 at the finish.

## 7. Weather

### 7.1 The marine layer and the fog drip

The fog bank is 5.3. On top of it, the events' `fog` field thickens the shared distance fog for the dawn and
night events (6.1), and `wet` 0.2–0.25 makes the roads damp (the fog drips off the trees and wires): the
road shader's puddles and lamp streaks follow. No drizzle particles: the drops are too fine to see; the drip
is heard (10.2).

### 7.2 The squall

- **Sky:** the shared `STORM` colours (`#3a4350` zenith, `#6d7880` horizon, `#5a6670` fog): a cool slate that
  suits a Pacific squall, so no city storm colours are needed.
- **Rain:** `rain` 0.6 at its height; streaks (8.5); the fog bank lifts (`cover · (1 − rain)`), since a squall
  line sweeps the marine layer away.
- **Wind** 0.9: the strait 8 % whitecaps, the gums thrashing (sway × 1.5), rain slanting toward 105 degrees.
- **The lamps come on:** `evaluate` raises `lights` to `0.6 · cloud`, so under the squall's darkest sky
  (`cloud` 0.85) `lights` is 0.51 at four in the afternoon: the lamp heads and pools glow, and the windows and
  signs reach `night` 0.52 (section 9), then fade as it clears (`lights` 0.18 at the finish).
- **No lightning:** summer squalls on this coast rarely thunder.

### 7.3 The rainbow (`rainbow` hook, new)

A term in the sky shader, centred on the antisolar point: `a` is the angle in degrees between the view
direction and `−sunDir`. `cloudCover` is the atmosphere's (`baseCloud + cloud · (1 − baseCloud)`).

```glsl
vec3 bowColour(float k) {            // k 0 = violet .. 1 = red; 0 outside the band
  return clamp(vec3(k * 1.6 - 0.3, 1.0 - abs(k - 0.45) * 2.6, (1.0 - k) * 1.6 - 0.4), 0.0, 1.0)
       * step(0.0, k) * step(k, 1.0);
}
float bowAmt = 0.35 * smoothstep(0.0, 0.04, rain) * (1.0 - smoothstep(0.15, 0.3, rain))
             * (1.0 - smoothstep(0.5, 0.72, cloudCover)) * smoothstep(0.035, 0.07, sunDir.y);
float a = degrees(acos(clamp(dot(viewDir, -sunDir), -1.0, 1.0)));
vec3 bow = bowColour((a - 40.6) / 1.8)              // primary: violet inside (40.6), red outside (42.4)
         + 0.3 * bowColour((53.5 - a) / 3.5);       // secondary: red inside (50), violet outside (53.5)
sky *= 1.0 - 0.08 * step(42.4, a) * step(a, 50.0) * bowAmt / 0.35;   // Alexander's dark band
sky += bow * bowAmt;
```

In the squall the bow fades in from t 0.65 (s 2,435, the end of the bluff) and is strongest over the
waterfront and the finish (`bowAmt` 0.27 at t 0.85, 0.29 at the finish): its top 7.9–10.9 degrees up at
bearing 51–55 degrees, ahead-left of the eastbound road and over Pelican Island (46 degrees from the
waterfront). The sun above 42 degrees puts the whole bow under the horizon by itself, so no other test is
needed. Without the hook: no rainbow.

### 7.4 Wind

| Event | Wind (Greece's `wind`) | Sway multiplier `0.6 + wind` | Fog drift `1 + 2·wind` m/s | Whitecaps in the strait |
|---|---|---|---|---|
| Above the Fog | 0.6 | 1.2 | 2.2 | 2 % |
| Marine Layer | 0.15 | 0.75 | 1.3 | 0 |
| Noon | 0.55 | 1.15 | 2.1 | 1 % |
| Lamplighter | 0.35 | 0.95 | 1.7 | 0 |
| Foghorn Run | 0.2 | 0.8 | 1.4 | 0 |
| Squall | 0.9 → 0.5 | 1.5 → 1.1 | 2.8 → 2.0 | 8 % → 0.3 % |

Always toward 105 degrees, `(0.97, 0.26)`. Whitecaps are 4.1's `0.08 · smoothstep(0.45, 0.9, wind)`. Without
the hook, wind is 0.4 everywhere: sway × 1, the fog drifting 1.8 m/s, no whitecaps.

### 7.5 Not here

No snow and no dust: a maritime city in July has neither. The haze is sea air, already in the keys.

## 8. Particles and small life

### 8.1 Birds (gulls and pelicans): one `InstancedMesh`, 1 call

- **Shape:** a body quad (0.55 × 0.12 m) and two wing quads (0.65 m each, hinged at the body): 6 triangles.
  The vertex shader sets the wing angle to `0.5·sin(phase + 6.283·f·time)` rad, with `f` 4 Hz for flapping
  and 0.05 Hz (a slow tilt) for gliding; perched birds hold −1.3 rad (folded). Each instance carries a centre,
  radius, height, speed, phase and type, and the shader moves it round its loop: no CPU work per frame.
- **Gull:** body `#f4f4f0`, wing tops `#8e979e`, the outer quarter of each wing `#22262a`, span 1.3 m.
  **Pelican:** body `#6b5e52`, wings `#4a4038`, head `#e8e0c8`, the same quads scaled to a 2.0 m span.

| Flock | Centre (x, z) | Height | Path | Low | Medium | High | Ultra |
|---|---|---|---|---|---|---|---|
| North tower | (−1,640, −1,530) | 90–150 m | circling 25–60 m round the tower top, gliding in its updraft | 6 | 8 | 10 | 12 |
| South tower | (−1,640, −830) | 80–140 m | circling 25–50 m | 0 | 4 | 6 | 8 |
| Marina and waterfront | (−600, −620) | 12–40 m | circling 30–90 m, some flapping | 6 | 10 | 14 | 16 |
| Clock pier and plaza | (130, −660) | 15–50 m | circling 20–70 m | 4 | 6 | 10 | 12 |
| Headland cliffs | (−1,300, −1,620), over Headland Gully's mouth | 40–90 m | gliding along the cliff top, 60–100 m loops | 0 | 4 | 8 | 10 |
| Perched on the seawall | the promenade, Lantern 20–300, on the water side of the crowds | +0.2 m on its top | still, wings folded | 0 | 4 | 8 | 10 |
| Pelican lines (5.6–8.0 and 17.0–20.5 only) | line A along z −850 (just off the marina's moles) from x −1,000 to 300, eastbound; line B along z −1,050 from x 300 to −1,000, westbound | 1.5–3 m over the water | 7 birds 4 m apart, 9 m/s, a few wingbeats every 6 s, looping | 0 | 4 | 8 | 12 |
| **Total** | | | | **16** | **40** | **64** | **80** |

Triangles: 96 / 240 / 384 / 480. At golden hour both lines meet the fog's eastern fringe at their west ends
(x −1,000), so the pelicans fly in and out of the bank.

### 8.2 Sea lions: one `InstancedMesh`, 1 call (Medium and up)

- A float 40 × 6 × 0.6 m, weathered timber `#7a6a58`, at (−680, 0.3, −672) along x, inside the marina basin
  65 m from the waterfront road; it joins the marina's merged landmark mesh (12.1, item 11), so it costs no
  call.
- Ten sea lions on it (14 on High and Ultra): a body blob 2.2 m long, a head blob and two flipper quads,
  about 40 triangles; `#5a4636` dry, `#3e2e22` wet (a third); one raises its head every 4–9 s (a vertex
  rotation of the head blob). 0.4k–0.6k triangles.

### 8.3 Eucalyptus leaves and bark: `Points`, 1 call (Medium and up)

- Active while the camera is in the bluff (Fogline 1,897–2,559). Emitted in a 60 m box round the camera.
- Falling 0.8–1.4 m/s, drifting with the wind at 1.5 m/s, spinning 1–3 rad/s, living 8 s.
- Leaves `#8a9a78` (50 %, 0.12 m), dry leaves `#b8a878` (30 %), bark strips `#c8b89a` (20 %, 0.3 m long).
- Particles within 4 m of the player's car take 0.3 of its velocity (a wake through the drift at Anchorage
  Corner).
- Medium 120, High 220, Ultra 300; off on Low.

### 8.4 Spray and steam: `Points`, 1 call (Medium and up)

- **Spray:** bursts at the marina entrance's mole heads (−600, −805) and (−470, −805) and along the seawall at
  (−380, −648), (−150, −648) and (−20, −648). Each fires every 4–9 s (by hash) while wind ≥ 0.3: 40
  particles thrown up 3–6 m at 4–7 m/s, falling under gravity, drifting with the wind; `#eef2f2`, alpha 0.5
  fading to 0 over 1.6 s.
- **Steam** from street grates while `night > 0.2` (dusk, night, dawn, the squall's darkest minutes): Lantern
  s 2,930, 2,955 and 2,980, 7 m left of the centreline (the plaza), and 6 m right of the two Cable Drop
  crossings. 30 particles each, rising 0.8–1.2 m/s and growing from 0.4 to 2.5 m over 4 s,
  `mix(fogColor, lamp, 0.3)` at alpha 0.22.
- Medium 160 (spray 100, steam 60), High 240, Ultra 320; off on Low.

### 8.5 Rain: one call, the squall only

`tyreFx.ts`'s `Particles` pattern: a 60 × 30 × 60 m box following the camera, each streak a camera-facing
quad 0.02 × 0.9 m falling 9 m/s and slanting with the wind at 6 m/s, `#c8d0d8` at alpha 0.22. Low 400,
Medium 1,200, High 2,000, Ultra 2,600; the draw range scales with `rain`. Splashes are the road shader's.

### 8.6 Small extras (no calls of their own)

- Flags (the yacht club, the Brick Fort's mast, the start and finish bunting) stream toward 105 degrees.
- The strait's whitecaps (4.1) and the gold road on the sea at golden hour.
- No kites, butterflies or crowds of other birds: things the camera never looks at cost calls for nothing.

## 9. Night lighting

`lights` (a key field) is 0 by day, 0.1 at 17.9, 0.45 at 18.9, 0.85 at 19.6, 1 from 20.6 to 4.6, 0.7 at 5.6
and 0.3 at 6.4, eased between keys; `evaluate` then raises it to `0.6 · cloud`, so even a clear noon
(`clear(0.15)`) has 0.09. The lamp heads and the road's pools use `lights` as `main` does (`0.15 + lights ·
gain`), so they match the shared lamps. Every other night term in this document uses

```glsl
float night = smoothstep(0.15, 0.85, lights); // 0 at a clear noon, 0.4 as Above the Fog ends, 1 from 19.6 to 5.1
```

as `base + night · gain`, so no window, sign, beacon or halo shows by day. Pass it as one uniform (or compute
it from `lights` in the chunk).

### 9.1 Street lamps (fictional type names)

| Type | Where (by the biome at the post) | Post | Head | Light |
|---|---|---|---|---|
| **Hillcrest Lantern** | `city` and `park`: Ridge Street, Lagoon Rise, Hydrangea Bends, the Cable Drop, Fort Hill Steps | 4.2 m fluted cast iron `#2c3a36`, a 0.5 m square base | a four-pane lantern 0.9 m tall, glass `#ffe2b8`, a pyramid cap; emissive `0.15 + lights·2.6` | `#ffc48a` from 4.0 m |
| **Seawall Standard** | `waterfront`: the promenade, the marina seawall, the plaza, the finish | 6 m tapered post `#1f2a33`, a 1.6 m cross-arm | two 0.45 m globes `#fff0d8`; emissive `0.15 + lights·2.6` | `#ffc48a` from 5.8 m |
| **Deck Lamp** | the bridge (Fogline 857–1,897) | an 8.5 m tapered pole in the bridge's rust red `#b5402c`, a 1.4 m arm over the road | a shoebox head 0.9 × 0.35 m, lens `#ffb060`; emissive `0.15 + lights·2.8` | sodium `#ffa54a` from 8.2 m |

- The posts are LAYOUT's lamp props (`kit.props`, from `lampZones`); this sets their look by the biome under
  each post. Deck Lamps stand at ±12.9 m on the walkway: 0.6 m inside the
  suspenders' line (13.5 m) and 2.1 m inside the railing (15 m).
- **Halos** (in the night billboards, 9.8): Hillcrest 1.6 m, Seawall 1.2 m per globe, Deck Lamp 2.2 m;
  within 300 m of the bank's outline they grow by `1 + 0.8·cover` (the fog's halo).

### 9.2 Lamp pools on the road (`lampZones`, LAYOUT's, all `side: 0`)

| Route | Zone | Spacing | Colour |
|---|---|---|---|
| Fogline | 857–1,897 (the bridge) | 50 m | sodium `#ffa54a` (`lampColour`) |
| | 2,559–3,056 (Fort Hill Steps) | 36 m | `#ffc48a` |
| | 3,056–3,440 (the marina waterfront and the drawbridges) | 30 m | `#ffc48a` |
| | 3,640–4,056 (the finish and the run-off) | 30 m | `#ffc48a` |
| Lantern | 0–310 (the promenade) | 30 m | `#ffc48a` |
| | 500–1,460 (marina, Lagoon Rise and Sweep, Ridge Street) | 36 m | `#ffc48a` |
| | 1,830–2,590 (Painted Row, Hydrangea Bends) | 25 m | `#ffc48a` |
| | 2,590–3,213 (the Cable Drop, the plaza, the promenade) | 30 m | `#ffc48a` |

- The pools are `main`'s road term (`0.15 + lights·2.6` at the heads), in each zone's colour. The bridge's
  sodium needs a colour per zone (`lampColour`, new: `{ from, to, spacing, side, colour? }`); without it,
  LAYOUT's `#ffc48a` everywhere.
- The two sides are staggered half a spacing (Madrid's `stagger`).
- The loop round the Old Reservoir (Lantern 1,460–1,830) stays dark, as LAYOUT has it: the gatehouse's lamp
  and the pond's reflection mark the gate.

### 9.3 Windows

- **The fabric:** the panes and window bands carry `aLit`. A floor is lit when `hash(instanceId,
  floor(wp.y / 3.4)) < litFrac(hour)`; emissive `lit · night · 1.4` in warm `#ffc77d` (80 %) or cool
  `#d6e4ff` (20 %, by a second hash). By day the panes stay `#3a4048`.
- `litFrac(h)`: 0.55 from 19.0 to 23.0, down to 0.3 by 1.0, 0.3 until 5.0, up to 0.45 by 6.0, 0 after 8.0.
- **Painted Row and the route-want rows** (LAYOUT's art): the same rule at `litFrac + 0.15`, and a porch lamp
  `#ffd6a0` each (a 0.8 m halo).
- **Downtown's towers** (LAYOUT's window atlas): lit 0.6 all night; crown uplights `#e8f0ff` on three of them.

### 9.4 Neon (fictional names and plain words only)

One merged mesh of sign quads with a 1,024 × 512 single-channel canvas atlas of the words, drawn at load in a
condensed bold sans; each sign takes its colour from its vertices. 1 call, about 60 signs, 0.3k triangles.

| Sign | Where | Colour | Size |
|---|---|---|---|
| HALYARD HOTEL | the roof of Grand Hill's taller hotel (380, 93, 330), top at y 153, facing north-west toward Ridge Street | red `#ff4a3a` | letters 3 m |
| FOGLINE FISH CO. | the clock pier's shed, its south face (z −665), x 150–190, at y 12 | sky blue `#5ab4ff` | 1.6 m |
| STRAIT YACHT CLUB | the yacht club on the marina's west mole (x −910), facing the basin | mint `#7cf0c0` | 1.2 m |
| CABLE CAR, TICKETS | the turntable's kiosk (300, 4, −632) | yellow `#ffd24a` | 0.8 m |
| GULLWING DINER | a blade sign on the fabric house nearest Lantern s 2,950 on the left (the plaza); its D flickers | cyan `#4ad8ff` | blade |
| LANTERN HILL INN | a blade sign on the corner house of Ridge Street's crossing at x 180, north side | warm white `#ffe8c0` | blade |
| OPEN, COCKTAILS, CHOWDER, CRAB, OYSTERS | blade signs on 1 in 12 fabric houses within 40 m of Ridge Street (Lantern 1,791–2,192), Fort Hill Steps (Fogline 2,559–3,056) and the waterfront's blocks, chosen by hash | `#ff3a5c`, `#ff5ad0`, `#ffb020`, `#ff6a3a`, `#c8a0ff` | blade |

- A blade is a double-sided 0.6 × 2.4 m panel 4 m up at the house's front corner, perpendicular to the front.
- Emissive `0.08 + night·2.4` times the colour; by day the glass reads as the colour at 35 %.
- GULLWING DINER's D drops out for 0.08 s, three times in a row, every 7 s (a hash of the time).

### 9.5 The bridge at night

- **Uplights** on the towers (in the landmark's material): `emissive += #ff9a6a · night · 0.5 · (0.35 +
  0.65·exp(−max(y − 56, 0) / 40))`. The portals glow brightest just above the deck, the tops at about a
  third; the legs below the deck sink into the lit fog.
- **The deck lamps** (9.1): two lines of sodium dots converging on the far tower.
- **Aircraft lamps:** one on each tower's top ring (LAYOUT) and the Twin Summits mast's three (y 296, 332 and
  369): red `#ff2a1a`, 1 s on and 1 s off, all in step, halos 3 m (5 m on the mast), while `night > 0.1`.
- **The fog under the deck** glows sodium (5.3). The cables stay unlit: their lines against the glowing fog
  are enough.

### 9.6 The lighthouse and the harbour

- **Pelican Island's lighthouse** (240, 34, −1,460), lamp room at y 55: two opposite beams 3.5 degrees wide
  and 800 m long, turning once every 10 s; `#fff4d6`; opacity `0.07 · smoothstep(0.15, 0.7, lights) · (1 +
  0.6·cover)` (`main`'s lighthouse rule, brighter in fog); 2 cones, 48 triangles, 1 call on Medium and up.
  The flash, on every preset, is a 7 m halo at the lamp room: `(0.15 + 4·pow(max(dot(beam, toCamera), 0),
  60)) · night`.
- **Harbour lights** on the moles' heads at the marina entrance: red `#ff3a2a` on the west head (−600, −805),
  green `#3cff6e` on the east (−470, −805), red to the right coming in from the bay. Red flashes 0.5 s every 4 s,
  green 0.5 s every 6 s; 1.5 m halos, times `night`.
- **Anchor lights:** 40 % of the 60 moored boats show a 0.6 m white halo `#fff6e0` at the masthead, times `night`.

### 9.7 Landmarks (LAYOUT's art; their night terms)

| Landmark | Term |
|---|---|
| The clock pier | four faces `#fff1d8`, emissive `0.15 + night·1.8`; the belfry uplit `#ffd9a8 · night · 0.5` |
| Lantern Hill's lantern | glass `#ffd08a`, `0.2 + night·3.0`; a 6 m halo |
| Tower Hill lookout | lantern room `#ffe0b0 · night · 2.0`; the shaft uplit `#ffe6c8 · night · 0.4 · exp(−(y − 70.5) / 20)` |
| The Rotunda | uplit `#ffcf9a · night · 0.6 · exp(−(y − 13) / 14)`; it doubles in the calm Lagoon |
| The Old Reservoir's gatehouse | one lamp over the door, `#ffc48a`, a 1.2 m halo |
| The Brick Fort | six wall lanterns `#ffc48a` on its terrace (1 m halos); dark otherwise, under the glowing deck |
| Pelican Island's cellhouse | two dim windows `#ffc77d · night · 0.6`; the island is otherwise dark |
| Grand Hill's hotels | windows lit 0.65 by their atlas; the sign (9.4) |
| The turntable's cable car | windows `#ffe2b0 · night · 1.2`, two headlamps `#fff4dc` |

### 9.8 The night billboards

One `InstancedMesh` of camera-facing quads with a soft radial sprite, additive, depth-tested but not
depth-written, fogged: every halo above. On the circuit (the busier route) that is about 240 lamp halos, the
beacons (5 on the towers and mast, 6 downtown), 2 harbour lights, 24 anchor lights, the porch lamps, the
fort's 6, the gatehouse, the lantern and the lighthouse: about 300 quads, 600 triangles, 1 call, drawn while
`night > 0.01`, each halo times `night`.

## 10. Soundscape

No sound plays in any test: everything here hangs off the game's audio bus, which tests never start, and any
browser run uses Playwright with `--mute-audio`. Nothing is downloaded: the sounds are synthesized, and the
baked streams are optional files made offline.

### 10.1 Places and beds

`city.audio.place(routeId, s)`:

| Place | Fogline s | Lantern s | Stream (if baked) | Surf / wind beds |
|---|---|---|---|---|
| `headland` | 0–857 | | `amb_bay_coast` | 0.18 / 0.6 |
| `bridge` | 857–1,897 | | `amb_bay_bridge` | 0.06 / 0.75 |
| `bluff` | 1,897–2,559 | | `amb_bay_coast` | 0.1 / 0.45 |
| `steps` | 2,559–3,056 | | `amb_bay_city` | 0.04 / 0.3 |
| `waterfront` | 3,056 to the end | 0–805.6 and 2,918.2–3,213 | `amb_bay_coast` | 0.14 / 0.4 |
| `park` | | 805.6–1,347.6 | `amb_bay_city` | 0.05 / 0.35 |
| `heights` | | 1,347.6–2,590.4 | `amb_bay_city` | 0.02 / 0.4 |
| `cabledrop` | | 2,590.4–2,918.2 | `amb_bay_city` | 0.05 / 0.35 |

- `city.audio.beds` is `{ surf: 0.12, wind: 0.45 }`; the per-place values scale it through the `audio` hook
  (Madrid's `CityAudio.extra?(ctx, bus)`). Without the hook the two averages play everywhere.
- `city.audio.streams`: `['amb_bay_coast', 'amb_bay_city', 'amb_bay_bridge']` (surf on rocks and gulls;
  distant traffic, a far bell and wind in wires; the deck's wind roar and hum), plus the shared `amb_night`,
  `amb_rain`, `amb_crowd` and `amb_glide`. Until they are baked, the beds and the sounds below carry it.

### 10.2 Procedural sounds (`audio` hook)

| Sound | Synthesis | When and where |
|---|---|---|
| **Foghorns** (the towers) | a sawtooth at 170 Hz for 1.6 s, then 140 Hz for 1.2 s, through a 600 Hz low-pass (Q 4); attack 0.15 s, release 0.4 s | every 20 s from the north tower and 10 s later from the south, while `cover > 0.6`; heard everywhere, inverse-distance gain from a 400 m reference, delayed by distance / 340 m/s |
| **The island's horn** | a 220 Hz square through a 900 Hz low-pass, 2.2 s | every 30 s from the lighthouse, while `cover > 0.6` |
| **Expansion joints** | two thumps 45 ms apart (the axles): 60 Hz bursts of 80 ms and a 2 kHz click | the player's car crossing Fogline s 857, 1,027, 1,727 and 1,897 |
| **Cable whistle** | noise through a 900 Hz band-pass (Q 12), gain `0.06·wind`, wobbling at 0.3 Hz | on the bridge |
| **Cable-slot hum** | 72 Hz and 144 Hz sines at 0.05, and pulley ticks at `speed / 12` Hz (8 ms clicks at 3 kHz) | the Cable Drop and the plaza (Lantern 2,590–3,000) |
| **The cable car's bell** | two strikes 0.25 s apart: partials 1,450, 4,000 and 7,830 Hz decaying in 0.9, 0.4 and 0.2 s | from the turntable every 8–14 s, within 400 m |
| **The clock** | an original phrase, D5 A4 B4 F♯4 A4, 0.6 s apart; bell partials at 0.5, 1, 1.2, 1.5 and 2 × the note, 3 s decay | from the clock tower (130, 65, −655) at every quarter hour of game time; inverse-distance from 300 m |
| **Halyards** | sine partials at 2.3, 4.1 and 6.7 kHz, 0.4 s decay, pitch ±10 % | the marina, 0.5–3 a second scaled by `wind`, within 300 m |
| **Sea lions** | sawtooth bursts of 0.15 s at 300–500 Hz through a 1.2 kHz band-pass, 3–6 in a row | the float, every 6–15 s, within 300 m |
| **Gulls** | a glide from 2.2 to 1.4 kHz over 0.35 s with 2nd and 3rd harmonics, 3–5 calls in a laughing rhythm | each flock (8.1), every 4–10 s, within 250 m |
| **Eucalyptus hiss** | noise high-passed at 4 kHz, gain `0.05·(0.5 + wind)` | the bluff |
| **Fog drip** | single 30 ms pings at 1.5–3 kHz, 2–6 a second | the bluff and the headland while `wet > 0.15` |

They share one sub-bus at gain 0.7, under the cars and the radio. The clock phrase is written for this game
(it is not any real tower's chime), and the foghorns are generic two-tone diaphones, not a recording.

- **The first horn in Above the Fog:** `cover` passes 0.6 at about 18.23 h, when the leader is just past
  mid-span (s ≈ 1,480), so the first horns sound while the field is on the deck.
- **The clock** strikes on game-time quarter hours, but at most once every 45 s of real time: a sweep crosses
  a quarter hour every 20 s in the golden-hour sprint.

## 11. Cost by quality preset

Items this document owns. The scenery and fabric are measured (3.4); the rest are counted from the specs.

| Item | Calls | Low | Medium | High | Ultra |
|---|---|---|---|---|---|
| Scenery and the city fabric, p95 (max) | per cell and kind, per near tile, the far mesh 1 | 14 (16) calls, 48.5k (51.7k) tris | 22 (26), 81.1k (88.5k) | 27 (31), 115.0k (123.8k) | 31 (34), 122.2k (134.0k) |
| Their shadow casters | ≤ 5 in the shadow pass | where the preset casts shadows | | | |
| The marine layer (5.3) | 0 | on | on | on | on |
| LAYOUT's fog sheets (look and cover from 5.3) | 1 | off, or 6 (LAYOUT's fallback) | 12 | 24 | 32 |
| The East Bay ring | 1 | 256 tris | 256 | 256 | 256 |
| Birds | 1 | 16 (96 tris) | 40 (240) | 64 (384) | 80 (480) |
| Sea lions | 1, near the marina | off | 10 (0.4k tris) | 14 (0.6k) | 14 (0.6k) |
| Leaves and bark | 1, the bluff only | off | 120 points | 220 | 300 |
| Spray and steam | 1 | off | 160 points | 240 | 320 |
| Rain (the squall) | 1 | 400 quads | 1,200 | 2,000 | 2,600 |
| Neon signs | 1 | ~60 signs, 0.3k tris | same | same | same |
| Night billboards | 1, at night and under the squall | ~300 quads, 0.6k tris | same | same | same |
| The lighthouse beam | 1, at night and under the squall | off (the flash only) | 2 cones, 48 tris | same | same |
| The bank, windows, uplights, the fog's glow, skyglow, the rainbow | 0 | shader terms | | | |

**Against the scene budget** (Medium, about 190–200 calls and 300–500k triangles in view in all): this
document's layer is the scenery and fabric (p95 22, max 26) plus the ring, birds, spray and steam and neon (4),
the sea lions and leaves where they are (1 each), at night the billboards and the beam (2), and in the squall
the rain (1): **about 28 calls at p95 by day, 30 at night**, and about 83k triangles at p95. LAYOUT's art adds
about 17 calls and 50k triangles; the scenery line LAYOUT left "as the coast" is replaced by the 22 above. The
shared base (terrain, road, cars, sky, sea, post) is not measured here: on `main`, the coast's race frame
measured 176 calls and 595k triangles on Medium with its own scenery, quays, billboards and town stand-ins,
which the framework removes. Check the total with the draw-call readout (Settings → Graphics) on the build.
If a frame goes over 200, cut in this order: the leaves (−1), spray and steam (−1), the sea lions (−1), then
Medium's scenery distance by 10 % (about −3 at the headland grid, where the worst view is).

**Memory and download:** everything is made in code after the first frame. GPU memory: the neon atlas
(1,024 × 512, one channel: 0.5 MB), four 64² sprites, and the fabric's instance buffers (4,836 houses, near
and far: about 0.7 MB): under 2 MB in all. Download: about 25 KB of code; the optional baked streams would
add under 160 KB each.

## 12. Changes proposed to LAYOUT.md and the framework

### 12.1 To LAYOUT.md

1. **The scenery kit has four kinds** (`cypress`, `eucalyptus`, `scrub`, `palm`); `rowhouse` and `block` become
   the city fabric (3.3), drawn by `art.ts` on exact lots. The budget line "Scenery, six kinds: same as the
   coast" becomes "scenery (4 kinds) and the city fabric: Medium 9 calls median, 22 at p95, 26 at most (the
   Fogline grid); 62k / 81k / 89k triangles". As scenery kinds the houses measured 59 calls at p95.
2. **Radii and TV bands** (3.1): cypress 3.3 (LAYOUT 3.2); eucalyptus 3.0 (2.6) with `[[0.4, 0, 13], [2.6,
   13, 33]]`; scrub 1.5 (1.4); palm 3.0 (2.4) with `[[0.45, 0, 9], [3.0, 9, 12]]` (its fronds reach 3.4 m).
3. **The rowhouse** is 7.5 × 14 m (LAYOUT 7.5 × 18), flat-roofed with a cornice, so it fits lots 15.5 m from
   the street line behind a sidewalk. Gables stay on Painted Row and the route-want rows. Painted Row's seven
   colourways get 3.3's hexes.
4. **Biome plants** (3.2): headland scrub only within 60 m of the sprint, with cypress groups on the folds;
   the bluff is gums only (LAYOUT: gums 0.6, cypress 0.4); the park is cypress and the hydrangea beds (no gums
   or palms); no street trees in the city (LAYOUT: cypress at 0.6); the waterfront's palms are the rows of
   3.2; Pelican Island's cypresses and scrub belong to its merged landmark mesh.
5. **Ground** (2.2): the city's base is `#b9b1a6` with painted streets, sidewalks and backyards (LAYOUT:
   `#8e8b86` / `#6f7f52`); the headland's rock is red chert `#7e4a3e` (LAYOUT: sandstone everywhere).
6. **The fog** (5.3): the marine layer in the height fog (`fogbank`), on every preset, which answers risk 4;
   coverage follows the hour, not the event; the sheets take its edge, top and colours.
7. **The Lagoon** stays in the sea plane with a calm zone (4.2); request 9's list gains it.
8. **The bridge's lamps are sodium** `#ffa54a` (9.2); the city's stay `#ffc48a`.
9. **Five more event sweeps** (6.1), with `sunYaw` −0.35 at dawn and −0.8 at night (5.2).
10. **Lots and rows give way:** the fabric skips lots where LAYOUT's landmarks, rows or crowds stand, and
    the palm rows skip the crowd stands at the Leap.
11. **The sea lions' float** (8.2): a 40 × 6 × 0.6 m timber box at (−680, 0.3, −672), long side along x,
    added to the marina's merged mesh (12 triangles); the moored boats keep 8 m clear of it.

Not changed: every coordinate, route, landmark, crowd, camera, lamp zone and the first event.

### 12.2 Bay city only, inside the framework

No engine change: `sky.ts` (5.1's tints, `lamp`, `fogScale` 1); `CityWater` and `land.waters` (4); `land.biome`
(LAYOUT's), `land.paint` and the ground styles (2.2); `kit.scenery` (four kinds, radii, TV bands, `pick`,
3.1–3.2); the routes' `lampZones` (LAYOUT's) and the lamp looks (9.1); `city.audio` (places, streams, beds);
and the art in `art.ts`: the four tree shapes, the city fabric, the birds, sea lions, leaves, spray and steam,
rain, neon, the night billboards, the lighthouse beam, the window and uplight terms, and the fog sheets' look.
The art's materials share one `night` uniform (section 9), set each frame from the atmosphere's `lights` the
way the koi get the time.

### 12.3 Needs the lead (engine changes), each with a fallback

| Tag | Change | Used in | Without it |
|---|---|---|---|
| `fogbank` (new) | the marine layer in the shared fog chunk: `dwBank`, `dwBankLit`, `dwBankShade`, `dwBankGlow`, `dwBankDrift`, set each frame from `cover(hour)` | 5.3, 9.5 | LAYOUT's sheets on Medium and up; on Low six sheets or none |
| `rows` (Madrid's) + `keep` | `SceneryKit.rows?(track): { x, z, kind, scale, keep? }[]` in the same cells, LODs and checks; `keep` 0 = every preset | the palm rows (3.2) | `pick`'s thin band: loose lines |
| `colour` + `bloom` (Greece's) | `SceneryKit.colour?(kind, tint, out)` and the `aFlower` attribute | scrub and hydrangeas (3.2) | green scrub; the beds' colour as ground dots |
| request 5 | `pick` returns `yaw` | the cypresses' lean (3.2) | random yaw |
| `road` (Madrid's) and request 6 | the road tint and a tint per span | 2.3 | `main`'s road |
| `calm` (request 9) | calm zones on the sea plane | 4.1 | the chop everywhere |
| `wind` (Greece's) | `WeatherKey.wind?` | 4.1, 6.1, 7.4 | the sea moves with cloud and rain only; wind 0.4 everywhere (7.4) |
| `whitecaps`, `glitter` (Greece's) | the sea's whitecaps and sun road | 4.1 | a plainer sea |
| `ring` (Madrid's) | a low horizon ring fed by a crest table | 5.4 | LAYOUT's second ridge (1 call) |
| `glow` (Madrid's) | `CitySky.skyglow?` | 5.5 | the night keys' horizon |
| `lampColour` (new) | a `colour?` on each lamp zone | 9.2 | `#ffc48a` on the bridge too |
| `stagger` (Madrid's) | pools staggered on `side: 0` | 9.2 | unstaggered pools |
| `streaks` (Madrid's) | lamp streaks on the water | 4.2, 9 | the env map's sky |
| `rainbow` (new) | the sky term of 7.3 | the squall | no rainbow |
| `audio` (Madrid's) | `CityAudio.extra?(ctx, bus)` | 10 | the beds and any baked streams |

None is needed for the city to work. In order of value for the look: `fogbank`, `audio`, `rows`, `ring`,
`colour` + `bloom`, `wind`, `lampColour`; the rest are polish.

## 13. Scratch scripts

All in `docs/cities/baycity/atmo/` (run `./node_modules/.bin/tsx <file>`
from that folder; `node_modules` links to the game's; the scripts import LAYOUT's `../scripts/trackBay.ts`,
`bayRoutes.ts` and `bayRegion.ts`):

- `sun.ts` → `out_sun.txt`: sun and moon elevation and bearing at named places on both routes for each event.
- `trees.ts` → `out_trees.txt`: the six shapes of 3.1 and 3.3 with their triangle counts and footprints.
- `scatter1.ts`: the first plan (LAYOUT's six kinds as scenery).
- `scatter.ts`: this plan; knobs `FAR=1` (the far mesh, 3.3), `TILE`, `LODNEAR`, `RH1`, `SCRUBW`, `FOLD`,
  `CYP`, `EUC`, `CYPFAR`, `SCRUBN`, `EUCN`, `EUCF`, `HOUSEMAX`, `BLUFFCYP=1`, `PARKEUC=1`, `WORST=1`. Outputs:
  `out_scatter_far.txt` (this plan, the numbers in 3.4 and 11), `out_scatter.txt` (tiles cut at the scenery
  distance), `out_scatter_h480.txt` (houses within 480 m).
- `fogcheck.ts` → `out_fogcheck.txt`: the roads against the fog bank's outline and top, and the squall's sun
  and rainbow.
- `keys.ts` → `out_keys.txt`: 5.1's tints and the full table built from them.
- `tints.ts` → `out_tints.txt`: derives the tints back from this document's `BAY_KEYS`, drops the fields equal
  to `tod.ts`'s shared keys and checks the rest against `SKY.keys` (round trip OK); prints 5.3's fog bank
  colours (mixed in the linear working space, as `THREE.Color.lerp` does) and the `lights` and `night` values
  of sections 6 and 9.
