# Sundown Mesas: atmosphere and nature

**What this covers:** the ground, the scatter, the water, the sky and fog, the palettes by time of day, the weather, particles and small life, night lighting and the soundscape for Sundown Mesas (city id `wildwest`, town Goldspur).

**Conventions** (as in LAYOUT.md and Japan's DESIGN.md):
- x points east, z south and y up, in metres.
- Bearings run clockwise from north (−z).
- Every colour is sRGB hex, as the `tod.ts` keys use. A `vec3` in GLSL is linear, as the shaders use it.
- Ids start with `wildwest-`.
- Fields not listed keep the shared values.
- Every number marked *measured* comes from the scripts in `atmo/` (section 13). They run against LAYOUT's own terrain and routes (`scripts/wwTerrain.ts`, `scripts/wwRoutes.ts`, `scripts/wwPlaces.ts`) and copy the game's code, which they only read.

**LAYOUT is the source of truth for every coordinate and name used here.** Section 12 lists everything this file proposes to change in LAYOUT or in the framework. Every engine change is an optional field whose default leaves the other cities unchanged, and each has a fallback.

---

## 0. What I assumed

- **Season: late May.**
  - The cottonwoods in the gorge are in full leaf and shedding their cotton.
  - Prickly pears still carry last season's red fruit.
  - Days are hot and dry, and nights are cool and clear.
  - The afternoon wind raises dust. The summer rains are still two months off, so there is no rain or snow anywhere.
- **Altitude:**

  | Place | Game y |
  |---|---|
  | The flats | 104 |
  | Goldspur | 120 |
  | The leap's road | about 150 |
  | The mesa tops | 215–268 |

  It is a high desert, so the air is dry and clear. That gives a deep blue zenith, long views, hard shadows, and a strong warm bounce from the red ground.
- **Wind:**
  - It comes from 250° at about 5 m/s (LAYOUT 4.7).
  - Everything loose drifts toward 70°, which is the vector (x, z) = (0.94, −0.34).
  - The gusts follow the engine's own curve, `g(t) = 0.5 + 0.5·sin(0.31t)·sin(0.13t + 2)`.
- **The 1880s:**
  - There is no electric light and no neon.
  - Light comes from kerosene, candles, the forge, campfires and the locomotives' headlamps.
  - The brief's "neon" does not apply. The lamp types get fictional names instead (9.1), and the only lettering is LAYOUT's GOLDSPUR on the water tower.
- **Sound** is muted in every test.
- **The look in one line:** a low sun dead ahead and vermilion walls with violet shade; backlit dust, steam and cactus spines; a jade river at the bottom of a red gorge; and a kerosene town under the Milky Way.

## 1. Signatures

| # | Signature | Where and when | What makes it |
|---|---|---|---|
| 1 | **Racing the sun** | Sundown Run, Beat the Sundown | The sun sits 7° to −1° up, dead ahead on the westward legs (bearings 267–275°). The road is a gold ribbon, and the cars are silhouettes with rims of light (5.1, 5.2). |
| 2 | **Burning walls** | every cliff from about 16:00 | The strata lit by an orange sun, over violet shadow. This needs the rock to keep its own colour (W1, 2.4). |
| 3 | **Backlit dust and steam** | wheel dust, the train's steam, dust devils, cottonwood cotton | They glow gold when they're between the camera and a low sun (W12, section 8). |
| 4 | **Haloed cacti** | the cactus stands and the five hero cacti at golden hour | The scenery shader's backlight term rims the spines (3.2). |
| 5 | **The jade river** | the leap over the gorge | A green-blue ribbon between red walls, turning copper where it reflects the west (4.1). |
| 6 | **The dry lake that looks like water** | the Lake Road and the finish | A mirage plane over the flats, and the road mirage (4.3, W4). |
| 7 | **Wind made visible** | Main Street, the Rail Run, the flats and the badlands | Tumbleweeds, dust devils, swaying cottonwoods and drifting cotton (section 8). |
| 8 | **The kerosene town** | Lantern Night, and the starts of the sunset events | Amber pools on Main Street, the forge, the church's lanterns, bats around the lamps, and the Milky Way over the badlands (sections 9 and 5.5). |
| 9 | **First light on Lone Chimney Butte** | First Light, lap 3 | Twilight mist in the gully burns off as the sun crowns the butte (6, 7.3). |

## 2. Ground and terrain

### 2.1 Palette

| Group | Name | Colour | Used for |
|---|---|---|---|
| Ground (LAYOUT, kept) | packed earth | `#b08a5e` / `#9e7a52` | `town` |
| | desert tan / sage-tan | `#d2a26a` / `#b9a275` | `desert` |
| | bench | `#c98f5e` / `#b98256` | `bench` |
| | wash sand | `#e3c99a` / `#d8b884` | `wash` |
| | damp sand | `#8a7a5a` (alt `#6f6a48`, new) | `riparian` |
| | wet sand at the waterline | `#5e5040` (new) | `riparian` `beach` |
| | yellow spoil | `#d8c37a` / `#c9b06a` | `mine` |
| | playa clay | `#e8d8bc` / `#dccaa8` | `playa` |
| Ground (new) | town rim | `#c49a66` / `#b08a5e` | `townrim` (2.2) |
| | wash bank | `#d8b47e` / `#b9a275` | `bank` (2.2) |
| | playa cracks | `#b8a688` | W3 (2.4) |
| | bare caliche | `#e8d3ac` | the shader's bare patches (W2) |
| Strata (LAYOUT, kept) | below 100 m | `#7d3b2a` | the inner gorge |
| | 100–150 m | `#a8482c` | the lower slopes |
| | 150–170 m | `#e9c89a` | the cream band |
| | 170–200 m | `#c4552d` | the vermilion cliffs |
| | 200–215 m | `#de8c63` | salmon |
| | above 215 m | `#ecd9b0` | the caprock |
| Strata (new) | desert varnish | `#4a2e24` | streaks under the cream band and the caprock (2.3) |
| | bleach line | `#f4e6c8` | the top 0.8 m of the cream band (2.3) |
| Badlands (LAYOUT plus two) | grey-violet, rose, cream | `#8f8096`, `#c98a7a`, `#e6d3b3` | stripes of 3–5 m |
| | rust-rose, lilac grey (new) | `#b07868`, `#a89aa6` | the same stripes. Five colours keep the bands from repeating every three. |
| Road (LAYOUT 6.8) | packed earth | `#a8835a` | `kit.road.colour` |
| | ruts | `#8a6a46` | `kit.road.ruts` |
| | verge (new) | `#b89668` | W10 (2.5) |
| Dust (LAYOUT) | wheel dust | `#c9a477` | `kit.dust`, dust devils |
| | sky dust | `#b8875a` | `CitySky.dust`, the dust storm (7.1) |

The plant colours are in 3.2, the water's in 4.1, the sky's in 5.1 and the lights' in 9.1.

### 2.2 Biomes and ground styles

`land.biome(x, z)` returns LAYOUT's nine biomes plus two new ones:
- `townrim`, the outer ring of the town ellipse, where the town blends into the desert;
- `bank`, the 14 m beside each wash floor, where scrub grows.

`slickrock` is everything steeper than a slope of 0.3. `pick` splits it into talus and cliff at 0.75 (3.3).

```ts
// cities/wildwest/land.ts (the same test atmo/scatter.ts measures with)
const ell = (e: { x: number; z: number; rx: number; rz: number }, x: number, z: number) =>
  ((x - e.x) / e.rx) ** 2 + ((z - e.z) / e.rz) ** 2;
export function biome(x: number, z: number): string {
  const t = ell(TOWN, x, z);
  if (t < 0.72) return 'town';
  if (ell(PLAYA, x, z) < 1) return 'playa';
  if (ell(BADLANDS, x, z) < 1) return 'badlands';
  if (x > -1230 && x < -1070 && z > -690 && z < -480) return 'mine';   // headframe, mill, tailings
  const h = naturalHeight(x, z);
  const g = gorgeAt(x, z);
  if (g && h < 86) return 'riparian';                                   // the river is at 78
  const e = 1.6, slope = Math.hypot(naturalHeight(x + e, z) - h, naturalHeight(x, z + e) - h) / e;
  if (slope > 0.3) return 'slickrock';
  for (const W of [WASH, GULLY]) {                                       // the floor is 0.55 × the wash's half-width
    const q = polyDist(W.pts, x, z), w = lerp(W.w[q.seg], W.w[q.seg + 1], q.t) * 0.55;
    if (q.d < w) return 'wash';
    if (q.d < w + 14) return 'bank';
  }
  if (t < 1) return 'townrim';
  return x < -1700 ? 'bench' : 'desert';
}
```

**Ground styles** (`kit.scenery.ground`; `mix` is the base-to-alt blend, `veg` the shader's patch strength):

| Biome | `base` | `alt` | `mix` | `veg` | `rock` | Also |
|---|---|---|---|---|---|---|
| `town` | `#b08a5e` | `#9e7a52` | 0.5 | 0.15 | `#a8482c` | |
| `townrim` | `#c49a66` | `#b08a5e` | 0.6 | 0.45 | `#a8482c` | |
| `desert` | `#d2a26a` | `#b9a275` | 0.6 | 0.75 | `#b5532f` | |
| `bench` | `#c98f5e` | `#b98256` | 0.6 | 0.7 | `#b5532f` | |
| `bank` | `#d8b47e` | `#b9a275` | 0.5 | 0.6 | `#c98a5e` | |
| `wash` | `#e3c99a` | `#d8b884` | 0.5 | 0.15 | `#c98a5e` | |
| `slickrock` | `#c4552d` | `#a8482c` | 0.4 | 0.1 | `#c4552d` | `paint` draws the strata (2.3) |
| `riparian` | `#8a7a5a` | `#6f6a48` | 0.5 | 1.0 | `#7d3b2a` | `beach: { below: 79.5, colour: '#5e5040' }`, a wet band 1.5 m above the river |
| `mine` | `#d8c37a` | `#c9b06a` | 0.4 | 0 | `#a89060` | |
| `playa` | `#e8d8bc` | `#dccaa8` | 0.35 | 0 | `#d8c4a0` | the cracks (W3, 2.4) |
| `badlands` | `#c98a7a` | `#8f8096` | 0.5 | 0.05 | `#8f8096` | `paint` draws the stripes (2.3) |

**What `veg` does here.** The shared shader turns `veg` into three kinds of patch:
- darker patches (×(0.5, 0.66, 0.46)), which on the desert tan read as olive sage, `#9a8649`;
- paler, yellower dry patches;
- "bare" patches (see W2 in 2.4).

At 0.75 on the desert they give the ground a sage-and-sand mottle that does the work of the scrub beyond 75 m, where `pick` plants none (3.3).

### 2.3 `land.paint`: strata, varnish, the bleach line and the badlands

`paint` handles two things: steep ground (the strata) and the badlands (stripes on every slope). Everywhere else it returns `false`, and the ground table applies.

```ts
const STRATA: [top: number, colour: string][] = [
  [100, '#7d3b2a'], [150, '#a8482c'], [170, '#e9c89a'], [200, '#c4552d'], [215, '#de8c63'], [1e9, '#ecd9b0'] ];
const STRIPES = ['#8f8096', '#c98a7a', '#e6d3b3', '#b07868', '#a89aa6'];
// badlands bands from y 90 to 300, 3-5 m thick, never the same colour twice running
const BANDS: [top: number, colour: string][] = (() => { const b: [number, string][] = []; let y = 90, last = -1;
  for (let i = 0; y < 300; i++) { y += 3 + 2 * hash2(i, 77); let k = Math.floor(hash2(i, 91) * 5); if (k === last) k = (k + 2) % 5; last = k; b.push([y, STRIPES[k]]); } return b; })();

paint(x, z, h, ny, out) {
  const badlands = ell(BADLANDS, x, z) < 1;
  const s = smoothstep(0.22, 0.42, 1 - ny);                    // the same slope ramp colorFor uses for rock
  if (!badlands && s <= 0) return false;
  const hw = h + 1.5 * land.noise(x * 0.02, z * 0.02);         // band edges wander ±1.5 m
  const table = badlands ? BANDS : STRATA;
  let i = 0; while (i < table.length - 1 && hw > table[i][0]) i++;
  const col = tmp.set(table[i][1]);
  const top = table[i][0], base = i > 0 ? table[i - 1][0] : 0;
  if (top - hw < 1.2) col.multiplyScalar(0.9);                  // ledges: each band's top 1.2 m is 10 % darker
  if (!badlands) {
    // desert varnish: dark streaks hanging below the cream band (top 170) and the caprock (base 215).
    // The noise reads x and z only, so the streaks run straight down the wall.
    for (const edge of [170, 215]) {
      const below = edge - hw;
      if (below > 0 && below < 18) {
        const v = smoothstep(0.55, 0.8, 0.5 + 0.5 * land.noise(x * 0.35 + 913, z * 0.35));
        col.lerp(VARNISH, 0.33 * v * (1 - below / 18));          // VARNISH = #4a2e24
      }
    }
    if (i === 2 && top - hw < 0.8) col.lerp(BLEACH, 0.5);        // BLEACH = #f4e6c8, the cream band's lip
  }
  const g = this.groundStyle(x, z);                             // the biome's base colour, from the table above
  out.r = lerp(g.r, col.r, badlands ? 1 : s); out.g = lerp(g.g, col.g, badlands ? 1 : s); out.b = lerp(g.b, col.b, badlands ? 1 : s);
  return true;                                                  // colorFor still sets kind.rock from the slope, as today
}
```

**Cost:** about 15 noise reads per steep vertex at build time, on fine chunks only. That is well under 1 ms per chunk. The cliff skirts (LAYOUT 6.6) use the same `paint` by world height.

### 2.4 The terrain shader: what the city needs

`terrainMesh.ts` was written for green coasts. Four of its fixed terms fight a red desert.

**W1. Rock keeps 45 % of its own colour** (line 147: `stone = mix(stone, diffuseColor.rgb, vKind.y * 0.45)`).
- On a steep face, 55 % of the colour is the shared grey stone.
- The vermilion `#c4552d` comes out as **`#be9385`, a dusty rose**. Every stratum loses its colour the same way. Computed in linear space with the stone's middle grey, (0.49, 0.455, 0.405).
- **Ask:** `rockMix` 0.9 for this city.
  - It is Amazon's A7. Greece's `rockPaint` does the same through `paint`; either works.
  - With 0.9, `#c4552d` comes out as `#c36448`. The shader's own strata noise still varies the remaining 10 %, which gives the walls a layered grain.
- **This is the most valuable ask in this file:** signature 2 depends on it.
- **Fallback:** the dusty-rose walls. LAYOUT's cliff skirts (6.6) are city art, so they keep their true colours either way.

**W2. "Bare" patches mix toward a fixed grey-brown** (line 132: `vec3(0.3, 0.235, 0.16)`, which is `#95856f`).
- That colour is darker and greyer than every desert ground here.
- With `veg` 0.75 it paints grey blotches at up to 41 % strength.
- **Ask:** a per-city `bare` colour (Amazon's A7), here `#e8d3ac`: pale caliche and blown sand.
- **Fallback:** `veg` 0.5 on `desert` and `bench`, which halves the blotches but also the sage mottle.

**W3. Playa cracks** (new): a polygonal mud-crack net on the dry lake, faded out with distance.
- **The field:** `cracks?: { x, z, rx, rz, colour }` on the city's ground. Here it is `{ x: -4300, z: -520, rx: 1500, rz: 1200, colour: '#b8a688' }`.
- **The term** (after the bare patches; about 6 ALU and 2 texture reads, only inside the ellipse):

  ```glsl
  float e = length((vWPos.xz - uCrack.xy) / uCrack.zw);
  if (e < 1.0) {
    vec2 q = vWPos.xz * 0.21;                                     // cells about 3-6 m across
    float a = texture2D(uNoise, q).r, b = texture2D(uNoise, q * 1.7 + 0.37).g;
    float crack = 1.0 - smoothstep(0.012, 0.045, abs(a - b));     // thin lines where two noises cross
    crack *= (1.0 - smoothstep(0.9, 1.0, e)) * (1.0 - smoothstep(60.0, 220.0, distance(vWPos, cameraPosition)));
    c = mix(c, uCrackColour, crack * 0.6);
  }
  ```
- Tune the 0.21 on screen: the cracks should look like plates a car-length across.
- **Fallback:** a plain playa, mottled only by its base and alt colours.

**W10. Verges stain grey-brown** (`colorFor`).
- Within 12 m of the road the ground lerps by up to 55 % toward `PAL.dirt`, `#7d6a52`.
- On a tan desert that is a grey stain along every road.
- **Ask:** `kit.road.verge?` (an addition to LAYOUT 6.8's `kit.road`), here `#b89668`, a dusted tan.
- **Fallback:** the grey-brown verges. They read as tyre-worn dirt, so this is polish.

### 2.5 The road

These are LAYOUT 6.8's fields:
- `kit.road = { colour: '#a8835a', centreLine: false, edgeLines: false, ruts: '#8a6a46', verge: '#b89668' }`. `verge` is W10.
- Wheel ruts: two darker bands, each 0.6 m wide, 0.9 m either side of the centre of each lane. Their colour is `ruts`, at 0.5 strength, broken up by the road's own noise.
- Never wet. The road mirage is W4 (7.2).
- Narrows Bridge keeps its plank deck (LANDMARKS).

---

## 3. Vegetation and scatter

### 3.1 The look

The desert is open, and the ground carries the colour. Plants are accents, placed where the camera looks:
- a belt of sage and creosote within about 60 m of the road;
- cactus stands (some with prickly pear or yucca under them) where the route turns toward the sun, so they stand in silhouette;
- boulders on talus and slopes;
- cottonwoods only on the river's banks in the gorge.

Beyond 150 m only three things grow: the stand cacti, talus boulders and the gorge's trees. At that distance the mesas, the strata and the ground's sage mottle (2.2) do the work.

### 3.2 The six kinds (*measured*, `atmo/kinds.ts`)

They are built with the game's own helpers (`blob`, `tube`, `assemble`, which move to `treeShapes.ts`): vertex colours, an `aSway` attribute and per-part shade ramps.

| Kind | LOD0 | LOD1 | Triangles (LOD0 / LOD1) | Size at scale 1 | Radius | TV bands (m at scale 1) | `aSway` | Casts shadows |
|---|---|---|---|---|---|---|---|---|
| `scrub` (sagebrush with creosote) | Two detail-0 blobs, lump 0.5, shade [0.6, 1.1]: sage `#8e9a7b` [0.78, 0.52, 0.72] at (0, 0.42, 0), and creosote `#6c7442` [0.5, 0.42, 0.52] at (0.42, 0.55, 0.22) | One blob [0.85, 0.55, 0.8], lump 0.45 | 40 / 20 | 0.97 m tall, 1.68 × 1.43 m | 0.9 | none | 0.5 | no |
| `cactus` (saguaro) | LANDMARKS 2.5's `saguaro()` at 8 sides with 2-segment elbows, so the stands have the hero cacti's J-curved arms. Trunk 7 m, r 0.44 → 0.38, 3 segments, rib stripes `#5d7344` / `#465a33` (LANDMARKS' R17), crowns `#7d9a5c` (R18). Three arms, r 0.27, 6 sides, as [height, yaw, reach, rise]: [2.6, 0.3, 1.1, 2.6], [3.4, 2.4, 0.9, 2.2], [2.2, 4.3, 0.8, 1.6]. Shade [0.7, 1.05] | 5 sides, the first two arms, no crowns | 198 / 57 measured with straight elbows; about 200 / 60 with `saguaro()` (LANDMARKS 2.5) | 7.38 m, 2.19 × 1.88 m | 1.2 | `[[0.5, 0, 7.4]]` | 0.12 | yes |
| `pear` (prickly pear) | Six flattened detail-0 pads [0.32, 0.4, 0.09], lump 0.2, `#5f8a4a`, with the low outer pads `#8a9a5a`. Four tetrahedron fruits, r 0.09, `#b8324a`, on the top pads. Shade [0.75, 1.05] | The three lower pads | 136 / 60 | 1.52 m, 1.52 × 1.02 m | 1.0 | none | 0 | no |
| `yucca` | Trunk 1.0 m, r 0.16 → 0.13, 5 sides, `#7d6a50`. An inverted open cone of dead leaves, r 0.42 and 0.7 m, `#b39a6c`. Sixteen open 3-sided spikes, r 0.06 and 0.95 m, at golden-angle yaws and tilts of 0.25–1.09 rad, `#6f8a5a`, shade [0.8, 1.15] | The trunk and one spiky blob (lump 0.9) | 64 / 28 | 1.97 m, 0.96 × 1.64 m | 0.8 | `[[0.4, 0, 2.0]]` | 0.6 | yes |
| `boulder` (talus block) | A detail-1 icosahedron [1.0, 0.72, 0.9] at y 0.45, lump 0.38. Mottled per vertex: `#a8482c` 42 %, `#c4552d` 30 %, `#e2c19a` 18 %, `#8a3e2c` 10 %. Shade [0.72, 1.06] | Detail 0 | 80 / 20 | 1.15 m, 2.17 × 1.87 m | 1.5 | `[[1.0, 0, 1.15]]` | 0 | yes |
| `cottonwood` (with willows by tint) | Pale bark `#cdc4ad`: a trunk 5 m, r 0.38 → 0.24, 6 sides, 2 segments, and two limbs 2.8 m, r 0.18 → 0.1. Crown `#6f9a3a`: three detail-1 blobs (r 3.2, 2.5 and 2.6) and one detail-0 blob (r 2.1), lump 0.34, shade [0.55, 1.05], with the engine's soft cluster normals | A 4-sided trunk and two detail-0 blobs | 304 / 48 | 11.92 m, 9.05 × 6.95 m | **4.5** (LAYOUT: 3.0) | `[[0.4, 0, 5.0], [4.5, 5.0, 12.0]]` | crown 0.9, limbs 0.2, trunk 0.05 | yes |

**Sway and glow.** The engine's law is `k = aSway·y²·0.0016`.
- Only the cottonwoods visibly move: the crown sways about ±0.27 m at 13.7 m.
- Cacti, yuccas and scrub stay still, as they should.
- Each instance sways along its own local x and z today, so the trees sway in random directions. W7 (optional, 12.3) would sway them along the wind, toward 70°, with a slight downwind lean.

`aSway` also scales the backlight term: `diffuse·sunGlow·back³·(0.4 + 0.6·shaded)·4·aSway`. That gives:

| Kind | Backlight strength | What it looks like |
|---|---|---|
| `cactus` | 0.48 | a faint halo round the spines against the low sun (signature 4) |
| `scrub` | 2.0 | silvery sage |
| `yucca` | 2.4 | glowing spikes |
| `cottonwood` | 3.6 | bright yellow-green leaves |

**Sizes** (from `pick`; `v` and `w` are two hashes of the position):

| Kind | `scale` | `stretch` (y only) | Range |
|---|---|---|---|
| `scrub` | 0.6 + 0.9 v | 1 | 0.6–1.5 m tall |
| `cactus` | 0.6 + 0.65 v | 0.92 + 0.16 w | 4.1–10 m |
| `pear` | 0.6 + 0.55 v | 1 | 0.9–1.75 m |
| `yucca` | 0.8 + 0.7 v | 1 | 1.6–3.0 m |
| `boulder` | 0.4 + 1.25 v | 0.8 + 0.4 w | 0.9–3.6 m across |
| `boulder` as a hoodoo (3.3) | 0.7 + 0.5 w | 2.5 + 1.5 v | 2.0–5.5 m tall, 1.5–2.6 m across |
| `cottonwood` | 0.7 + 0.45 v | 1 | 8.3–13.7 m |

The engine scales the radius by `scale`, so a cottonwood at 1.15 clears 5.2 m. If it doesn't also scale the TV bands by `stretch`, give `boulder` the band `[[1.0, 0, 4.6]]`, so the TV planner keeps clear of the hoodoos' tops. That costs nothing.

**Instance colour:** the shared jitter on `tint = w`. The optional W9 (Greece's `colour` hook) would give:
- **`boulder`:** the colour of the stratum 10–40 m above the block, the band it fell from. So cream blocks lie under the cream band, and vermilion under the Reef. A hoodoo takes the colour of the stripe or stratum at its own height, so it reads as a pillar of the hill it stands on. Without W9, hoodoos keep the boulder's red mottle.
- **`pear`:** 30 % of instances get a yellow flower `#e8c34a` on the fruit's vertices in place of the red.

### 3.3 Where they grow (`pick`)

**Densities.** They are given per hectare at density 1. `pick` turns them into a chance per candidate: `n × cell area / 10⁴`, where the cell is 42.25 m² in the near band (6.5 m cells, 0–150 m from the road) and 196 m² in the far band (14 m cells, 150–720 m).

`fade(a, b)` is 1 within a m of the road and 0 beyond b. "In stands" means inside one of the ellipses below.

| Biome | Near band (0–150 m) | Far band (150–720 m) |
|---|---|---|
| `desert` | scrub 55 · fade(55, 75); pear 25 in stands · fade(40, 50); cactus 12 in stands; boulder 10 where slope > 0.25 | cactus 4 in stands |
| `bench` | scrub 55 · fade(55, 75); yucca 8 in stands · fade(90, 110); cactus 12 in stands; boulder 10 where slope > 0.25 | cactus 4 in stands |
| `bank` | as `desert`, without the pear | cactus 4 in stands |
| `townrim` | scrub 30 · fade(55, 75); boulder 10 where slope > 0.25 | cactus 4 in stands |
| `slickrock`, slope 0.3–0.75 (talus) | boulder 22 (1 in 5 a hoodoo); scrub 14 · fade(55, 75); cactus 1.5 in stands | boulder 8 (1 in 5 a hoodoo) |
| `slickrock`, slope > 0.75 (cliffs) | boulder 4 | none |
| `riparian` | cottonwood 80; scrub 30 | cottonwood 30 |
| `badlands`, slope > 0.2 | boulder 6, all hoodoos | boulder 2, all hoodoos |
| `town`, `wash`, `mine`, `playa`, flat `badlands` | none | none |

**Hoodoos** (LANDMARKS 8's request): tall, narrow boulders (sized in 3.2) on the badlands' slopes and on talus. They are seen across the badlands from Church Corner and Boot Hill Bends, and cost nothing measurable (3.4).

**The stands** (`STANDS`, ellipses [x, z, rx, rz]). They are placed where the route turns toward the sun or runs beside it, so the cacti stand against the sky.

| # | Centre | Radii | Where |
|---|---|---|---|
| 1 | (−335, −201) | 185 × 21 | the Rail Run, between the road and the railway (north side) |
| 2 | (−400, −110) | 200 × 45 | the Rail Run, south side |
| 3 | (−900, −400) | 140 × 40 | Prospector's Bends, north |
| 4 | (−1000, −660) | 110 × 45 | the Bends, south, below the mine |
| 5 | (−2140, −680) | 160 × 45 | the Sundown Grade |
| 6 | (−2420, −490) | 170 × 40 | the Grade |
| 7 | (−2600, −670) | 150 × 40 | the Grade, round the hero cactus at (−2600, −625) |
| 8 | (−2800, −520) | 130 × 35 | the foot of the Grade |
| 9 | (−430, 40) | 45 × 150 | west of the Chute Straight (Goldspur Loop) |
| 10 | (−250, 330) | 80 × 60 | south of Rattlesnake Gully's lip (Goldspur Loop) |

**The code:**

```ts
// cities/wildwest/scenery.ts
const inStand = (x: number, z: number) =>
  STANDS.some(([cx, cz, rx, rz]) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1);
const fade = (d: number, a: number, b: number) => Math.min(1, Math.max(0, (b - d) / (b - a)));

function perHa(biome: string, far: boolean, rd: number, slope: number, st: boolean): [string, number][] {
  switch (biome) {
    case 'desert': case 'bench': case 'bank': case 'townrim':
      if (far) return [['cactus', st ? 4 : 0]];
      return [
        ['scrub', (biome === 'townrim' ? 30 : 55) * fade(rd, 55, 75)],
        ['pear', biome === 'desert' && st ? 25 * fade(rd, 40, 50) : 0],
        ['yucca', biome === 'bench' && st ? 8 * fade(rd, 90, 110) : 0],
        ['cactus', biome !== 'townrim' && st ? 12 : 0],
        ['boulder', slope > 0.25 ? 10 : 0],
      ];
    case 'slickrock':
      if (slope > 0.75) return far ? [] : [['boulder', 4]];
      return far ? [['boulder', 8]] : [['boulder', 22], ['scrub', 14 * fade(rd, 55, 75)], ['cactus', st ? 1.5 : 0]];
    case 'riparian':
      return far ? [['cottonwood', 30]] : [['cottonwood', 80], ['scrub', 30]];
    case 'badlands':                                  // hoodoos (LANDMARKS 8)
      return slope > 0.2 ? [['boulder', far ? 2 : 6]] : [];
    default:
      return [];
  }
}

export const pick: SceneryKit['pick'] = (biome, x, z, slope, _h, roadDist, rnd) => {
  if (railDist(x, z) < 8) return null;               // the railway's bed stays clear (LAYOUT 3.5's line)
  const far = roadDist >= 150, cellHa = far ? 196e-4 : 42.25e-4;
  let acc = 0;
  for (const [kind, n] of perHa(biome, far, roadDist, slope, inStand(x, z))) {
    acc += n * cellHa;
    if (rnd < acc) {
      const v = hash2(Math.floor(x * 7.3), Math.floor(z * 5.1)), w = hash2(Math.floor(z * 3.7), Math.floor(x * 9.1));
      const hoodoo = kind === 'boulder' && (biome === 'badlands' || (biome === 'slickrock' && slope < 0.75 && hash2(Math.floor(x), Math.floor(z)) < 0.2));
      return hoodoo ? { kind, scale: 0.7 + 0.5 * w, stretch: 2.5 + 1.5 * v } : size(kind, v, w);
    }
  }
  return null;
};
```

`size(kind, v, w)` returns the scales in 3.2.

**The engine's own checks still apply:**
- the corridor clearance (`SCENERY_CLEARANCE` 4 m + 0.5 m);
- both glide lanes, 4.6 m plus the radius;
- LAYOUT's places;
- the river (nothing below the water + 0.6 m).

LAYOUT 4.9's 8.6 m glide rule holds: the glide check plus the cottonwood's 4.5 m radius leaves at least 9.1 m.

The measurement in 3.4 includes the rail rule, the cottonwood's 4.5 m radius and the hoodoos.

### 3.4 Cost (*measured*, `atmo/scatter.ts`)

**How it was measured:**
- The game's placement grid and checks were run on LAYOUT's two routes.
- The race camera sits 7 m behind the car with a 91.5° view, sampled every 25 m.
- One call is counted per kind per cell (160 m near cells, 400 m far cells), with LOD1 past 0.6 × the scenery distance.
- The shadow figures count caster instances within ±70 m of the car.

**Items placed at density 1:**

| Route | This plan | LAYOUT 4.9 as written |
|---|---|---|
| Sundown Run | **1,810**: scrub 1,328, cactus 155, boulder 138 (34 of them hoodoos), cottonwood 95, pear 54, yucca 40 | 19,226 |
| Goldspur Loop | **495**: scrub 269, boulder 115 (73 hoodoos), cactus 89, pear 22 | 6,565 |

**Scenery draws and triangles in view** (median / p95 / max over both routes):

| Preset (density / distance) | This plan: calls | This plan: triangles | Shadow casters, p95 / max | LAYOUT 4.9 as written: calls | LAYOUT 4.9 as written: triangles |
|---|---|---|---|---|---|
| Low (0.45 / 380 m) | 10 / 19 / 21 | 4.9k / 9.7k / 12.2k | 5 / 9 | 28 / 46 / 52 | 34k / 49k / 55k |
| **Medium (0.75 / 650 m)** | **17 / 33 / 36** | **12.1k / 22.1k / 24.7k** | 8 / 15 | 53 / 86 / 97 | 91k / 129k / 135k |
| High (1 / 850 m) | 21 / 39 / 43 | 19.6k / 34.1k / 37.8k | 12 / 17 | 63 / 115 / 128 | 145k / 217k / 228k |
| Ultra (1 / 1,100 m) | 23 / 47 / 52 | 22.2k / 40.6k / 43.6k | 12 / 17 | 68 / 150 / 158 | 156k / 270k / 288k |

**Medium's calls per view, on average, by kind:**

| Band | scrub | cactus | boulder | yucca | pear | cottonwood |
|---|---|---|---|---|---|---|
| Near | 6.2 | 3.3 | 1.9 | 1.3 | 1.2 | 0.5 |
| Far | | 0.4 | 1.0 | | | 0.3 |

**The worst views on Medium** (33–36 calls) are on the Sundown Grade (s 2,675–2,950), where four stands, talus and the gorge's far trees meet. The Rail Run (s 475–500) comes next, at 32. LAYOUT's plan peaked in the mine yard and the tunnel (s 1,775–1,950). There the engine draws cells hidden behind the Reef.

**Against the current routes.** Everest's and Amazon's counters, which work the same way, measured the existing routes on Medium:

| Route | Calls | Triangles |
|---|---|---|
| Corniche | 78–103 | 177–258k |
| Greywater | 85–112 | 223–387k |

This desert costs about a third of those calls and a tenth of the triangles. The headroom pays for the town and landmark kits, the train and the effects in section 11. LAYOUT 4.9 as written costs about what the coast's forests do, spread over 19,000 mostly knee-high plants.

**Two engine options, measured:**
- **W6 `cells` (bigger cells, near 240 m and far 640 m).** Medium then measures **12 / 19 / 21** calls, but 13.4k / 25.1k / 27.5k triangles, because bigger cells cull less finely. Low measures 6 / 13 / 15, High 14 / 24 / 28 and Ultra 15 / 32 / 36. This is worth having if the playtest is tight.
- **Skipping cells the terrain hides.** The median drops from 17 to 14, but p95 and the maximum don't change. Not worth asking for.

**The hoodoos** cost nothing measurable: p95 and the maximum are the same with and without them on every preset, and the median rises by 1 on High and Ultra.

**Low:** LAYOUT says Low halves the cacti and the scrub. The preset's density of 0.45 already does that, and Low measures 19 calls at p95, so no extra cut is needed.

### 3.5 The hero cacti (LANDMARKS 2.5)

LANDMARKS 2.5 owns the five hero saguaros of LAYOUT 4.1. It builds them with `saguaro()`, at about 1,600 / 600 / 240 triangles each in production, merges them into its zone meshes and counts them in its section 14. They replace this file's stand-in (`heroCactus` in `atmo/kinds.ts`: 724 triangles, straight arms). The `cactus` kind uses the same builder (3.2), so the stands match the heroes.

What the atmosphere needs from them:
- **The halo** (signature 4): the scenery material's backlight term at `aSway` 0.12, as for the kind, so the spines rim against the low sun. If the zone material can't take the chunk, they go without it.
- **Their yaw:** each is turned so that its widest pair of arms lies across the line from the approaching car to the sun. Then the candelabra reads in silhouette.

---

## 4. Water

### 4.1 The Sundown River

`city.water` (`CityWater`): `{ colour: '#2f7c78', deep: '#0f3b3c', wind: 0.25, calm: 0.55, roughness: 0.12 }`.

The `WaterBody` stays as LAYOUT has it: level 78, colour `#2f7c78`, calm 0.55.

**How it reads:**
- **Jade with fine silt.** From the leap, 70–80 m above it, it is a green-blue ribbon between dark red walls. The `deep` colour shows where the bed drops to 75.5 m in the middle.
- **Copper at sunset.** It reflects the sky through the env map. At the leap's hour (about 18.86) the western sky is `#ff7a3e`, so the reaches that face west turn copper.
- **Calm water.** `calm` 0.55 against `wind` 0.25 leaves a slow ripple. There is no foam: the riffles are too small to read from the rim.
- **The banks.** The `riparian` beach band (`#5e5040`, up to 79.5 m) gives a wet edge. The cottonwoods (3.3) give a green fringe, which is the only green in the city apart from the cacti.

### 4.2 Standing water

| Place | What | Colour | Cost |
|---|---|---|---|
| The windmill's stock tank (−120, 60) | a 16-triangle disc, 0.2 m under the tank's rim, in the town kit's opaque material at roughness 0.08 | `#3d6a5a` | 0 calls (part of the town kit) |
| Horse troughs on Main Street | discs of 4 triangles, the same material | `#4a6a5a` | 0 calls |
| The water tower (8, −221) | drips from the spout, 4 at a time (8.6), and a dark wet patch under it in the town kit | drips `#cfe0e0`, patch `#8a6a4a` | motes only |

### 4.3 The dry lake's mirage (art extra `wildwest-mirage`, 1 call)

The Sundown Flats look like water from a distance: this is what the Lake Road is named for. A transparent plane on the playa shows the sky's colour at grazing angles, fading in with distance.

**The mesh:**
- an ellipse over LAYOUT's `PLAYA`: centre (−4300, −520), radii 1500 × 1200, as a 48-segment fan (48 triangles);
- at the playa's height plus 0.03 m, with `polygonOffset` (factor −2, units −4) so it doesn't fight the ground.

**The material:** unlit, transparent, `depthWrite: false`, fogged like everything else.

```glsl
// d: distance from the camera; dep: the view ray's angle below the horizon, in degrees
float toward = pow(max(dot(normalize(vDir.xz), normalize(uSunDir.xz)), 0.0), 2.0);
vec3 col = mix(uAway, uHorizon, toward);                          // the sky behind the shimmer
float a = uStrength
        * smoothstep(250.0, 700.0, d) * (1.0 - smoothstep(2600.0, 3400.0, d))
        * (1.0 - smoothstep(0.3, 1.5, dep))                       // only at grazing angles
        * (1.0 - smoothstep(0.85, 1.0, uEll))                     // soft edge at the playa's rim
        * (0.85 + 0.15 * sin(uTime * 2.7 + d * 0.03));            // the shimmer
```

**Strength:** `uStrength = (0.1 + 0.2·smoothstep(2.4, 3.8, sunI)) · smoothstep(0.6, 1.2, sunI) · (1 − dust)`, ×1.6 when the event's weather is `HEAT` (the art reads the current event).

| Time (sunI) | Strength | What shows |
|---|---|---|
| Noon (4.2) | 0.3; 0.48 in `HEAT` | a bright band of sky on the flats |
| 16.2 (3.8) | 0.3 | |
| 17.9 (3.5) | 0.28 | |
| 18.55 (2.9) | 0.16 | |
| 18.9 and 19.15 (2.2, 1.2) | 0.1 | a faint orange sheen: the dry lake catches the sunset as the leader crosses it |
| 19.6 and after | 0 | |

**Where it shows:**
- Lake Road and the finish: by day the "lake" floats ahead across the last 500 m; at sunset only a sheen of the orange horizon is left.
- From the Goldspur Loop's Rail Run, looking west, it is a pale band on the horizon 2.5–3.4 km away (Noonday Hot Lap).

**Presets:** off on Low, on from Medium.

**Fallback:** none is needed; this is city art.

---

## 5. Sky and fog

### 5.1 Keys (`city.sky.keys`)

These tints merge with `cityKeys()`.

**Three new hours are inserted, because the shared keys pass straight through the moments this city is built on:**

| New key | Sun | Why it's needed |
|---|---|---|
| **6.0**, first light | −2.6° | |
| **18.55**, the low sun | 7.3° | The Sundown Run's start. Between the shared 17.9 and 18.9 keys, the smoothstep blend is already 72 % of the way to sunset at 18.55, which would turn the town red with the sun still 7° up. |
| **19.15**, afterglow | −0.7° | The finish. The shared blend would be only 29 % of the way to dusk. |

**Night values,** shared by 0, 20.6 and 24:
- zenith `#050816`, horizon `#1e2450`, away `#111733`, ground `#0b0c14`;
- fog `#11163a`, fogSun `#1a1f46`, fogD 0.0007;
- stars 1, lights 1, tint `#c8cfff`;
- everything else shared.

The desert sky is darker and clearer than the coast's: stars are at 1 already at 20.6.

**Colours by key** (blank cells keep the shared value):

| Key | Mood | zenith | horizon | away | ground | sun | fog / fogSun | cloudLit / cloudShade | tint |
|---|---|---|---|---|---|---|---|---|---|
| 0 / 20.6 / 24 night | black mesas under dense stars | night values | | | | | | | |
| 4.6 pre-dawn | | | | | | | | | |
| 5.6 twilight | rose band, violet mesas, lamps still lit | `#26306a` | `#e6928a` | `#5a5788` | | | `#625c8a` / `#d0909a` | | `#ffe2e6` |
| **6.0 first light** (new) | salmon horizon behind Lone Chimney Butte | `#34407c` | `#f8a684` | `#8c88ae` | `#30282e` | `#ff9a6a` | `#8e88aa` / `#eaa490` | `#ffc8a8` / `#5a4a78` | `#ffe6e0` |
| 6.4 sunrise | gold on the east faces, blue shade | `#4462a8` | `#ffc488` | `#aeb2d2` | | `#ffb880` | `#b0b0c8` / `#f6c098` | `#ffe0bc` / | |
| 8.5 morning | blue sky over tan | `#3576cc` | `#e6e4dc` | `#bcd2ea` | `#4e3e2e` | | `#c2cfdc` / `#efe2cc` | | |
| 12.5 noon | deep blue, white sun, short shadows | `#2468d0` | `#dce6ee` | `#b6d0ec` | `#5a4834` | `#fff6e6` | `#c6d2dc` / `#e8e8e2` | | `#fff6ec` |
| 16.2 afternoon | warming walls | `#2f64b8` | `#f0d6b4` | `#b0c6e2` | `#56402e` | `#ffe2b0` | `#b4c2d6` / `#ecd0b0` | | |
| 17.9 golden | gold walls, blue shade | `#2d5ca8` | `#ffb060` | `#9fb4d4` | `#4a3426` | `#ffc078` | `#a7aec4` / `#f2b070` | `#ffd6a0` / `#7c7698` | `#fff0dc` |
| **18.55 low sun** (new) | amber light, violet shade, the town glowing | `#2a4a92` | `#ff9848` | `#b4a6c0` | `#3e2a22` | `#ffa45a` | `#a89aae` / `#ffa060` | `#ffb070` / `#6a4c70` | `#ffead8` |
| 18.9 sunset | the sun on the Ember Range, the Belt of Venus in the east | `#243a7c` | `#ff7a3e` | `#c493b0` | `#34242a` | `#ff8446` | `#9e7896` / `#ff8450` | `#ff9060` / `#553664` | `#ffe4d4` |
| **19.15 afterglow** (new) | the sun just gone, the sky still burning, the walls ember-dark | `#1f2c68` | `#f0603e` | `#7e5c8e` | `#2c2028` | `#ff6a44` | `#6e5682` / `#e8684e` | `#f07a62` / `#3e2852` | `#f8dcdc` |
| 19.6 dusk | magenta band, first stars, lamps up | `#18204e` | `#cc4e6a` | `#463a70` | | | `#3a3464` / `#a2445e` | `#c85a88` / `#2a1f44` | |

**Numbers by key** (blank cells keep the shared value):

| Key | sunI | env | fogD | exp | stars | lights | bloom | sat | con | lift | glow |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 0 / 20.6 / 24 | | | 0.0007 | | 1 | 1 | | | | | |
| 4.6 | | | 0.0007 | | 1 | | | | | | |
| 5.6 | | | 0.0008 | | 0.3 | 0.6 | | | | | |
| **6.0** | 1.4 | 0.6 | 0.00075 | 1.1 | 0.08 | 0.45 | 0.9 | 1.14 | 1.07 | 0.01 | 1.1 |
| 6.4 | | | 0.00065 | | | 0.2 | | | | | 1.15 |
| 8.5 | 3.8 | | 0.0004 | 0.98 | | | 0.5 | | 1.1 | | 0.45 |
| 12.5 | 4.2 | | 0.00036 | 0.96 | | | 0.5 | 1.06 | 1.12 | | 0.35 |
| 16.2 | 3.8 | | 0.0004 | | | | | 1.15 | 1.1 | | 0.8 |
| 17.9 | 3.5 | | 0.00046 | | | | 0.9 | 1.18 | 1.1 | | 1.35 |
| **18.55** | 2.9 | 0.72 | 0.00052 | 1.03 | 0 | 0.25 | 1.0 | 1.2 | 1.1 | 0.004 | 1.55 |
| 18.9 | | 0.62 | 0.00058 | | | 0.5 | 1.12 | 1.18 | 1.09 | | 1.6 |
| **19.15** | 1.2 | 0.55 | 0.0006 | 1.12 | 0.12 | 0.7 | 1.15 | 1.16 | 1.08 | 0.008 | 1.3 |
| 19.6 | | | 0.00066 | | 0.45 | 0.9 | | | | | |

**Notes:**
- **`ground`** is the env map's lower half. By day it is a warm tan-brown (`#5a4834` at noon, against the shared `#3d3d3a`). That is the red desert's bounce: it warms every car's underside and the shaded side of every wall, which is half of what makes desert light look like desert light.
- **`fogD`** is 10–20 % under the shared keys, because the air is dry (5.3).
- **Noon** runs exposure 0.96 and contrast 1.12, because the ground here is far brighter than the coast's greens. Without that, Noonday Hot Lap blows out.
- **Other fields:** `fogScale` stays 1. `lamp` is `'#ffa64d'` (9.2). `alpenglow` is `'#ff7a4a'` (5.4).
- **Checking the merge:** nothing here is measured on screen yet. A `palette.png` like Everest's would check the merge, and is worth making before the build.

### 5.2 Sun and moon by event (*measured*, `atmo/sun.ts`)

The engine's own formulas (`tod.ts`):
- the sun at `dayT = (h − 6.2) / 12.9`, elevation `0.95·sin(dayT·π)`, bearing `90° + 180°·dayT + sunYaw`;
- the moon at `max(0.35 rad, …)`.

| Event | Hours | sunYaw | Sun (elevation at bearing): start → middle → end | Where it sits |
|---|---|---|---|---|
| Sundown Run | 18.55 → 19.15 | 0.0816 | 7.3° at 267.0 → 3.3° at 271.2 → −0.7° at 275.4 | Dead ahead on the Rail Run (heading 271–272°), out of the tunnel (270°), through the arch (271°) and on the flats (254–270°). It drops into the Sundown Gap at s 3,686, at about 19.1 (LAYOUT 4.4). |
| First Light | 5.6 → 6.67 | −0.0905 | −7.9° at 76.4 → −0.9° at 83.9 → 6.2° at 91.4 | Rises at 6.2 (84.8°). At 6.525 it stands at 4.3°, bearing 89.4°: the top of Lone Chimney Butte from the gully lip. |
| Prospector's Drift | 16.6 → 17.4 | 0.0816 | 31.1° at 239.8 → 26.6° at 245.4 → 21.9° at 251.0 | West-south-west: the Bends' walls in full light. |
| Noonday Hot Lap | 12.0 → 12.4 | 0 | 53.8° at 170.9 → 54.3° at 176.5 | South, high. |
| Beat the Sundown | 18.6 → 18.97 | 0.0816 | 6.6° at 267.7 → 4.2° at 270.3 → 1.7° at 272.9 | As LAYOUT Appendix L. |
| Dust Devil Run | 17.2 → 18.2 | 0.0816 | 24.3° at 248.2 → 18.2° at 255.1 → 11.8° at 262.1 | A copper coin in the dust from about halfway (7.1). |
| Lantern Night | 20.8 → 21.6 | 0.0816 | sun −21.9° → −31.1° | Full night. |

**Sun elevation by hour:**

| Hour | Elevation | Hour | Elevation |
|---|---|---|---|
| 5.6 | −7.9° | 17.4 | 21.9° |
| 5.9 | −4.0° | 17.9 | 15.7° |
| 6.2 | 0° | 18.2 | 11.8° |
| 6.4 | 2.7° | 18.55 | 7.3° |
| 6.67 | 6.2° | 18.75 | 4.6° |
| 8.5 | 28.9° | 18.9 | 2.7° |
| 12.5 | 54.4° | 19.0 | 1.3° |
| 16.2 | 35.3° | 19.15 | −0.7° |
| 16.6 | 31.1° | 19.6 | −6.6° |

**The moon.**
- **In the evening and at night** the engine parks it at 20.1° up, bearing 297.6°, for every event with yaw 0.0816: 30° to the right of the setting sun.
- **At dawn** it sits at 266.8–281.7°, low in the west behind the First Light grid.
- **How it looks:** with W8 (5.5) it is drawn as a waxing crescent lit from the sun's side, which suits a moon that close to the sun. It stays hidden while `stars` is under 0.1, so it first shows at the Sundown Run's finish.

### 5.3 Fog

The shared fog (`shaderChunks.ts`) is `1 − exp(−(fogD·d)²·m)`, where `m = mix(0.3, 1.25, exp(−max(y − 2, 0)·0.012))`.

At this city's altitude the height term thins the fog:

| y | 80 | 104 (playa) | 120 (town) | 150 (the leap) | 268 (a mesa top) |
|---|---|---|---|---|---|
| m | 0.67 | 0.58 | 0.53 | 0.46 | 0.34 |

So a given `fogD` fogs about half as much here as on the coast. The keys above are written for that.

**Share of the scene fogged at y 120** (*measured*):

| Key | fogD | 500 m | 1 km | 2 km | 2.6 km (Low's far) | 3.4 km | 4.2 km |
|---|---|---|---|---|---|---|---|
| Noon | 0.00036 | 2 % | 7 % | 24 % | 37 % | 55 % | 70 % |
| 16.2 | 0.0004 | 2 % | 8 % | 29 % | 44 % | 63 % | 78 % |
| 17.9 | 0.00046 | 3 % | 11 % | 36 % | 53 % | 73 % | 86 % |
| 18.55 | 0.00052 | 4 % | 13 % | 44 % | 62 % | 81 % | 92 % |
| 18.9 | 0.00058 | 4 % | 16 % | 51 % | 70 % | 87 % | 96 % |
| 19.6 | 0.00066 | 6 % | 21 % | 60 % | 79 % | 93 % | 98 % |
| Night | 0.0007 | 6 % | 23 % | 65 % | 83 % | 95 % | 99 % |

On the playa, add about 3 points at 3.4 km. On a mesa top, subtract about 15.

**What this gives:**
- **By day:** the long views of a desert, with the far mesas still red at 3 km.
- **At sunset:** the low sun's haze (`fogSun`) colours the western half of the scene.
- **Edges:** LAYOUT's horizon ring (6.4) closes every direction behind the far terrain's edge. So low noon fog never shows a hole: the edge meets the ring's haze, as a far range seen across a plain.

Everest's `fogBase` ask isn't needed: the keys already allow for the height term.

### 5.4 The horizon ring and alpenglow

LAYOUT 6.4's ring (`HORIZON_RIDGE`, 7–8.5 km, haze 0.85 at the base and 0.6 at the top) takes these colours:
- **Rock:** crest `#c86a44`, base `#8a4a34`, lit by Lambert on the ring's outward normal and the sun's colour.
- **Alpenglow** (`CitySky.alpenglow`, `#ff7a4a`): the sun-facing side of the ring blushes. The term is `k = smoothstep(6°, 1°, elev) · smoothstep(−3°, 0°, elev)`, and the colour is `mix(colour, alpenglow·1.4, 0.6·k·lambert)`.
  - At sunset that is the eastern ring, the badlands' far mesas behind the drivers. The TV cameras and replays catch it, and so does the camera in First Light's last lap.
  - At dawn it is the western ring.
- **The Ember Range** (215°–325°) is backlit at sunset, so it reads as a violet-grey cut-out under the brightest sky. The haze carries it.

### 5.5 Stars, the Milky Way and the moon (W8, Everest's `CitySky.night`)

```ts
night: {
  stars: 1.6,                                   // × the shared star count: a dark desert sky
  milkyWay: { through: [20, 200], peak: [110, 30], core: [160, 19], brightness: 0.55, colour: '#c8c0d8' },
  moon: { phase: 0.15 },                         // a waxing crescent, lit from the sun's side
}
```

- **The band** is a great circle meeting the horizon at bearings 20° and 200°, peaking 30° up at bearing 110°.
  - Its bright core is at bearing 160°, 19° up: over the badlands seen from town.
  - From the Boot Hill Bends on the Goldspur Loop the band crosses just above the church's steeple, which is at bearing 107° from there.
- It fades in with `stars` over 0.6–1.0.
- There is no skyglow: Goldspur is the only light for a day's ride.

**Fallback:** the shared stars.

### 5.6 Clouds

`clear(x)` in `events.ts` is a weather key whose `cloud` drives `tod.ts`'s **storm** blend: grey-blue sky colours at `cloud·(0.35 + 0.55·dayness)` and the sun at `×(1 − 0.8·cloud)`. The cloud dome's cover is set by the sweep's `baseCloud`.

So clear events keep `cloud` at 0.15 or less, and set the amount of cloud with `baseCloud`:

| Event | `baseCloud` | Why |
|---|---|---|
| Sundown Run | 0.2 | a scatter of lit altocumulus that catches `cloudLit` `#ff9060` |
| First Light | 0.25 | pink undersides before sunrise |
| Prospector's Drift | 0.15 | |
| Noonday Hot Lap | 0.05 | a burning, empty sky |
| Beat the Sundown | 0.2 | |
| Dust Devil Run | 0.35 | |
| Lantern Night | 0.1 | stars |

---

## 6. Palettes and event recipes

**Sundown Run** (18.55 → 19.15, the sky follows the leader, `clear(0.1)`, `baseCloud` 0.2):

| Progress | Place | Hour | What the frame shows |
|---|---|---|---|
| Start | Main Street | 18.55 | Amber light down the street; the sun 7° up at the far end; long shadows from the boardwalk posts; lamps on at 0.25; steam from the Sundown Mail backlit gold. |
| 0.1–0.2 | the Rail Run | | The sun dead ahead over the train. Stands 1 and 2 are cactus silhouettes. Wheel dust glows (W12). |
| 0.45 | the tunnel | | Dark, with the lanterns lit (9.2). Then the burst into a 3° sun at the west portal. |
| 0.52 | the leap | 18.86 | The sun inside Sundown Arch; the jade river turning copper below; cottonwood cotton drifting in the light. |
| 0.65–0.9 | the Sundown Grade | | The sun at 1–2°; cactus shadows 100 m long across the road; the haloed stands. |
| 0.92 | the flats | 19.1 | The sun drops into the Sundown Gap (LAYOUT 4.4). The dry lake keeps a sheen of orange. |
| Finish | the water stop | 19.15 | Afterglow, the first star (`stars` 0.12), the water stop's lamps at 0.7. |

**First Light** (5.6 → 6.67, the sky follows the leader, `DAWN_HAZE`, `baseCloud` 0.25):

| Lap | Hours | What happens |
|---|---|---|
| 1 | 5.6–5.95 | Blue twilight. The lamps are lit (0.6), and mist lies in the gully and among Boot Hill's crosses (7.3). |
| 2 | 5.95–6.31 | Sunrise behind Lone Chimney Butte. The mist burns off. |
| 3 | 6.31–6.67 | At 6.525, as the leader flies the gully gate, the sun stands on the butte's top. The 6.4 key's gold is on every east face, and the western ring blushes. |

**Prospector's Drift** (16.6 → 17.4, `clear(0.15)`, `baseCloud` 0.15):
- The walls glow in a sun 31° to 22° up in the WSW.
- The sliding dust is backlit on the westward legs.
- The mirage still shows over the flats from the Grade (strength 0.3).

**Noonday Hot Lap** (12.0 → 12.4, `HEAT`, `baseCloud` 0.05):
- The deepest blue zenith, hard short shadows, and the deep shade under the awnings.
- The road mirage on the Rail Run (W4, 7.2) and a pale band of "water" over the flats on the horizon.
- Exposure 0.96, contrast 1.12. Cicadas (10).

**Beat the Sundown** (18.6 → 18.97, on time, `clear(0.15)`, `baseCloud` 0.2): the Sundown Run's first two thirds, on the loop. The low sun dead ahead on the Rail Run each lap; amber Main Street.

**Dust Devil Run** (17.2 → 18.2, `DUST`):
- Clear in town, with the haboob a brown wall on the western horizon.
- Dust devils in the flats and the gap until halfway.
- The gorge hazy but readable.
- The Grade and the Lake Road in brown gloom, with the sun a red coin (7.1).

**Lantern Night** (20.8 → 21.6, `clear(0.1)`, `baseCloud` 0.1):
- The night keys; amber pools on Main Street; the forge.
- The church's lanterns and candlelit windows; bats round the lamps.
- The water tower black against the Milky Way, and the crescent moon low in the WNW.

---

## 7. Weather

### 7.1 Dust (`DUST`; W5, LAYOUT 6.9's `WeatherKey.dust` and `CitySky.dust`)

**The blend.** It is applied in `evaluate()` after the storm blend. Here `d = w.dust`, `day` is the engine's `dayness` (`sunI / 3.5`, clamped), and `D(c) = c·(0.3 + 0.7·day)`:

```
fogD      *= 1 + 2.4·d
fog        = mix(fog,      D(#b8875a), 0.85·d)       // CitySky.dust
fogSun     = mix(fogSun,   D(#e0a060), 0.7·d)
zenith     = mix(zenith,   D(#8a6a52), 0.75·d)
horizon    = mix(horizon,  D(#c8986a), 0.75·d)
away       = mix(away,     D(#a88466), 0.75·d)
cloudLit   = mix(cloudLit, #d49a68, 0.6·d);   cloudShade = mix(cloudShade, #6a4a3a, 0.6·d)
sun        = mix(sun,      #ff6a3a, 0.8·d);   sunI *= 1 − 0.55·d     // the red coin
glow      *= 1 − 0.5·d;    env *= 1 − 0.3·d;  sat *= 1 − 0.2·d
tint       = mix(tint,     #ffe2c0, 0.5·d)
```

The density factor was tried at 3.2 first, and that blinded the Grade. 2.4 keeps the gorge readable.

**Fog along the Dust Devil Run** (*computed*: LAYOUT's `DUST` fog values, this blend and the height term):

| Progress | Place | Hour | fog / dust | fogD | 200 m | 500 m | 1 km | 2 km |
|---|---|---|---|---|---|---|---|---|
| 0 | town | 17.2 | 0.04 / 0.1 | 0.0006 | 1 % | 5 % | 17 % | 53 % |
| 0.52 | the leap | 17.72 | 0.24 / 0.59 | 0.0018 | 6 % | 30 % | 76 % | 100 % |
| 0.75 | the Grade | 17.95 | 0.35 / 0.9 | 0.0027 | 14 % | 60 % | 98 % | 100 % |
| 1 | the finish | 18.2 | 0.3 / 0.8 | 0.0025 | 13 % | 59 % | 97 % | 100 % |

**What it looks like:**
- Clear in town.
- The gorge's far rim (100–200 m away) stays sharp.
- On the Grade the road is readable to about 300 m. If playtests find it too blind, cap `dust` at 0.7.

**The haboob** (art extra `wildwest-haboob`, 1 call, only in events with `dust`): a wall of dust rolling in from the west.

*The mesh:*
- an arc of a cylinder round the camera, from bearing 200° to 300°, 40 segments by 3 rows (240 triangles);
- radius `lerp(6000, 900, smoothstep(0.1, 0.6, dust))`;
- base at y 60. The crest is 700 m up × (0.8 + 0.2 × noise along the arc, drifting), so it billows.

*How it's drawn:* like Japan's backdrop (`gl_Position.z = w`, after the sky and LAYOUT's ring), transparent, with no depth write.

*The colour:*
- The body is `#8a6446`.
- The top third is lit by the sun behind it: `mix(body, #ffb070·sunColour, pow(1 − v, 3)·back)`.
- The foot fades to the fog colour.

*Alpha:* `0.9 · smoothstep(0.05, 0.25, dust) · (1 − smoothstep(0.6, 0.85, dust))`, fading over the arc's first and last 15°. The wall approaches while the dust rises, then dissolves into the fog as the field drives into it.

**What else changes in a dust storm:**
- **Storm motes:** up to 450 (8.6).
- **Wheel dust:** puffs 1.5× bigger.
- **Dust devils:** they fade out from progress 0.6.
- **Sound:** the wind ×1.8, a sand hiss ×3, the haboob's roar (10).

**Fallback** (no W5): LAYOUT's fog values alone, with the haboob still drawn. The air goes grey, not brown.

### 7.2 Heat (`HEAT`)

**W4, the road mirage** (Greece's `mirage`).
- **Where:** in the road material, where the view's elevation is under 1.2° and the distance is 70–260 m.
- **The term:** `col = mix(col, horizonColour, k·heat·fade)`, with `heat = smoothstep(3.0, 4.0, sunI)`.
- **Strength:** `k` is 0.25 on this packed earth by day and 0.45 in `HEAT`. The Rail Run and the Chute Straight shimmer at noon.
- **Presets and cost:** Medium and up; shader terms only.
- **Fallback:** the playa plane alone (4.3).

**The rest of the heat look:**
- **The playa mirage:** ×1.6 in `HEAT` (4.3).
- **The noon key is the heat grade:** exposure 0.96, contrast 1.12, a pale horizon. Only Noonday Hot Lap runs at noon.
- **Haze:** `HEAT`'s own fog of 0.03–0.04 adds a faint haze.
- **No full-screen distortion,** as LAYOUT 8 requires.

### 7.3 Dawn haze (`DAWN_HAZE`)

**The shared fog does the general haze.** `fog` runs 0.45 → 0.2 → 0.05, so the share fogged at 1 km is 78 % at the start of lap 1, 47 % at half distance and 24 % at the finish.

**Mist banks** (art extra `wildwest-mist`, 1 call; Japan's mist banks reused):
- **The sheets:** 6 horizontal sheets, each a quad with a soft radial alpha from a 64² canvas.
  - Four lie along Rattlesnake Gully's floor (inside x −300 to −80, z 120 to 320), each 50 × 22 m, lengthwise along the gully, 3 m above the ground at its centre. The leader flies over them on lap 1.
  - Two lie over Boot Hill (around (−40, 190)), each 40 × 30 m and 1.5 m up. The crosses stand out of the mist.
- **Colour:** `mix(fog, #d8c8d8, 0.5)`, brightened toward the sun by `fogSun`·back².
- **Opacity:** `0.35 · (1 − smoothstep(0.2, 0.55, progress))`, so the mist is gone by the middle of lap 2. It drifts toward 70° at 0.3 m/s.
- **Other mornings:** the same sheets show on any morning (hour under 7.5) with `fog` over 0.1.
- **Low:** 3 sheets.

### 7.4 Not in Sundown Mesas

- No rain, no snow and no wet road. It is late May, two months before the summer rains.
- No lightning. If a later event wants a dry thunderstorm over the mesas, Madrid's `storm` and `flash` asks would serve it.

---

## 8. Particles and small life

### 8.1 Tumbleweeds (LAYOUT 6.8; art extra `wildwest-tumbleweeds`, 1 call)

**The shape** (*measured*, `kinds.ts`): 160 triangles, 0.96 m across at scale 1, with each instance scaled 0.7–1.3.
- a detail-1 shell [0.55, 0.5, 0.55], lump 0.25, `#b89a6e`;
- a detail-1 core [0.36, 0.32, 0.36], lump 0.4, `#8a6f4c`.

**The texture:** a 64² canvas with 60 one-pixel twig strokes in white on transparent, plus a solid 6 × 6 block in one corner.
- The shell's UVs are spherical.
- The core's UVs all point at the solid block.
- So one material (`alphaTest` 0.4) serves both.

**Motion:**
- **Speed:** 5 m/s × (0.6 + 0.4 × a hash).
- **Direction:** along the lane where the lane runs within 45° of the wind, otherwise with the wind (toward 70°).
- **Hops:** a parabola every 0.6–1.1 s, 0.3–1.2 m high.
- **Spin:** v / r, about the horizontal axis across the motion.
- **Height:** `land.height` (the road's, on the road) + r + the hop.

**Lanes:** LAYOUT 4.7's four lanes and its scripted Main Street crossing at "3". Each tumbleweed is recycled from the downwind end of its lane to the upwind end, seeded from the race clock so replays match.

**A hit:** within 1.2 m of a car's bounding sphere, the instance hides for 4 s. It sheds 18 twig bits (8.6) and one dust puff (`#c9a477`, 1.5 → 4 m over 1.4 s, in the wheel-dust look). The car feels nothing.

**Counts:** 6 / 12 / 24 / 32, which is 1.0k / 1.9k / 3.8k / 5.1k triangles. LAYOUT's budget assumed about 4k on Medium.

**Shadows:** High and up (+1 shadow call). Rolling shadows on Main Street at the start are worth it there.

### 8.2 Dust devils (art extra `wildwest-devils`, 1 call for all three; off on Low)

LAYOUT 4.7's three boxes (120 × 120 m): the Sundown Flats (−2950, −720), the Sundown Gap (−3700, −640) and the badlands (250, 620). Each devil is H = 60–80 m tall.

**Sprites:** 44 soft sprites per devil (28 in the column and 16 in the skirt), so 132 in one instanced draw of camera-facing quads.

**The column** (sprite i of 28):

| Property | Value |
|---|---|
| Height | `y = H·(i/27)^1.3` |
| Radius | `r = 4 + 12·(y/H)^1.6` m |
| Angle | `θ = ω(y)·t + 0.9i`, with `ω(y) = 2.2 − 1.3·y/H` rad/s (fastest at the foot) |
| Rise | the phase climbs 3 m/s and wraps, so dust seems to lift |
| Size | `3 + 0.35r` m |
| Alpha | `0.22·(1 − y/H)^0.7 + 0.05` |
| Lean | the top sits `0.15H` downwind |

**The skirt:** 16 puffs on radii of 6–14 m, 6–10 m across, alpha 0.18, spinning at 1.5 rad/s and rising 0–6 m.

**Light:** `#c9a477`, lit as `mix(colour·ambient, colour·sun, 0.5 + 0.5·lambert)` and multiplied by `1 + 2·back⁴`. The Sundown Gap's devil, between the Lake Road and the sun, glows.

**Wander:**
- The base drifts at 1.5 m/s toward 70°, plus a noise wander (2 m/s, 20 s period).
- At the box's downwind edge the devil fades out over 8 s and re-forms upwind.
- In `DUST` they fade out from progress 0.6.

### 8.3 Wheel dust and landing puffs (LAYOUT 6.8, `kit.dust = { colour: '#c9a477', rate: 1 }`)

These use `tyreFx.ts`'s smoke look (max 1,200, normal blending) in dust mode.

| | Rate or count | Size | Life | Opacity |
|---|---|---|---|---|
| Driving | one puff per wheel every 0.12 s at 60 km/h, down to 0.06 s at 200 km/h | 1.2 → 6 m | 2.2 s | 0.35 → 0 |
| Sliding | 3× the rate | | | 0.5 |
| Landing after a jump or a glide | 24 puffs in a ring | 2 → 8 m | 1.8 s | |

The puffs rise at 0.4 m/s and drift at 0.6 × the wind. Low ("light", LAYOUT) uses half the rate.

**W12 `scatter`**, a backlight for particle looks:
- **The term:** in the particle shader, `colour × (1 + 2.5·back⁴·sunUp)`, where `back = max(0, dot(viewDir, sunDir))` and `sunUp = smoothstep(−2°, 2°, sun elevation)`.
- **The look:** dust and steam between the camera and a low sun glow gold. This is signature 3; the westward chase makes it constant in the sunset events.
- **Fallback:** plain lit dust.

### 8.4 Steam and smoke (LAYOUT's 1 call: a city particle look, W13)

The look's maximum is 250 / 500 / 600 / 800 (Low / Medium / High / Ultra), with normal blending and W12's backlight.

| Source | Colour | Opacity | Size | Life | Rate |
|---|---|---|---|---|---|
| The Sundown Mail's stack | `#4a4440` → `#8a827a` | 0.6 → 0 | 1.5 → 9 m | 4 s | one puff per chuff (4 per driving-wheel turn); rises 4 m/s, then drifts toward 70° |
| Its cylinder cocks | steam `#f2ece4` | 0.5 | 0.8 → 4 m | 1.5 s | bursts at the platform and at GO |
| The idling engine at the depot | `#f2ece4` | 0.35 | 1 → 5 m | 3 s | 1 per s |
| The forge's chimney (−25.5, −96) | `#8a827a` | 0.3 | 0.8 → 4 m | 3 s | 1 per 1.5 s |
| Chimneys (five of the town's stovepipes, LANDMARKS 3.1: the hotel's, the saloon's and three others; before 8.5 and after 19.0) | `#b8b0a8` | 0.2 | 0.6 → 3 m | 4 s | 1 per 3 s each |
| The wagon camp's fire (−3000, −700) | `#9a928a` | 0.35 | 0.6 → 5 m | 4 s | 1 per s |
| The stamp mill (−1172, −522) | `#f2ece4` | 0.3 | 1 → 4 m | 2 s | 1 per 2 s |

The Mail's steam never crosses the glide line (LAYOUT 4.7).

### 8.5 Birds and bats (art extra `wildwest-birds`, 1 call, no shadows)

All birds are one `InstancedMesh` of an 8-triangle bird: a body diamond and two two-triangle wings, flapped in the vertex shader by a per-instance phase, rate and type.

| Type | Low / Medium / High / Ultra | Span | Colour | Where and how |
|---|---|---|---|---|
| Vultures | 6 / 10 / 14 / 18 | 1.8 m | `#2a2220` | Three thermals: over the Rail Run (−420, −300), the gorge (−1640, −700) and the Sundown Grade (−2500, −760). They circle at 0.24 rad/s on radii of 40–70 m, 60–140 m above the ground, gliding with a slow rocking dihedral and two flaps every 20–40 s. When `sunI` > 1.5. |
| Ravens | 2 / 2 / 2 / 2 | 1.0 m | `#141214` | A pair crossing Main Street from the saloon's roofline in the countdown, then circling the water tower 15–25 m up. Flapping at 4 Hz. |
| Cliff swallows | 0 / 40 / 60 / 80 | 0.32 m | `#3a3240` | Four flocks in the gorge, round the Sundown Trestle and the Narrows walls, y 85–140. Darting loops of 6–18 m at 10–14 m/s, flapping at 12 Hz. From 6.0 to 19.3. |
| Bats | 12 / 20 / 30 / 40 | 0.3 m | `#1a1418` | Out of the church's belfry (12, 206) once `stars` passes 0.1, then hunting round the nearest lit lamps on Main Street and at Church Corner in erratic loops of 3–8 m. Flapping at 14 Hz. |

At most 140 birds, about 1.1k triangles.

### 8.6 Cotton, motes, moths and embers (art extra `wildwest-motes`, 1 call)

One premultiplied `Points` draw with a per-particle type (Amazon's A9 "critter points"). Premultiplied alpha lets additive types (embers, moths) and normal types (cotton, dust) share it.

| Type | Low / Medium / High / Ultra | Look | Where and when |
|---|---|---|---|
| Cottonwood cotton | 40 / 120 / 180 / 240 | a 0.04 m core with a 0.12 m halo, `#f4f0e6`, alpha 0.7 | Within 200 m of the camera in the gorge. It drifts at 0.6 × the wind, plus a 0.3 m/s updraft and a slow tumble. Backlight ×(1 + 4·back⁴): seeds glowing in the low sun over the leap (signature 3). |
| Sun motes | 20 / 40 / 60 / 80 | 0.03 m, `#fff0d8`, alpha 0.6 | Near the camera when the sun is under 20° and ahead (back > 0.6). |
| Storm motes | 150 / 250 / 350 / 450, × smoothstep(0.15, 0.6, dust) | 0.06–0.15 m, `#d8b88a`, alpha 0.5 | Within 40 m, flying with the wind at 8–14 m/s (7.1). |
| Moths | 30 / 60 / 90 / 120 | 0.04 m, `#e8dcc0`, additive 0.4 near a flame | Six at each of the nearest lit lamps, jittering 0.3–0.8 m round the flame at 2–4 Hz, when `lights` > 0.5. |
| Embers | 20 / 40 / 60 / 80 | 0.05 m, `#ff8a3a` → `#ff4a1a`, additive | From the forge (−25.5, −96) and the wagon camp's fire (−3000, −700), rising 1.5–3 m/s for 1.5–3 s. |
| Drips | 4 | 0.03 m, `#cfe0e0` | From the water tower's spout. |
| Twig bits | 18 per tumbleweed hit | 0.25 m stretched sprites, `#9c7f58`, 1.2 s, with gravity | 8.1. |

The buffers are 300 / 550 / 800 / 1,000 points, with the storm motes included.

### 8.7 Other small life

- **The windmill** (LANDMARKS): its wheel faces the wind (250°) and turns at 0.9 rad/s × (0.6 + 0.4·gust). The tail vane trails downwind.
- **Cattle:** LAYOUT's, 20 / 40 / 40 / 60.
- **No fireflies:** the wrong country. Nights belong to moths, bats and crickets.
- **Not drawn:** lizards, snakes and jackrabbits. Each would cost a model for a blink of screen time. Rattlesnake Gully keeps only its name.

---

## 9. Night lighting

### 9.1 Lamps (fictional types; all kerosene)

| Type | Where (LANDMARKS 3.10, 4.4, 5.5) | Glass (`aGlow`) | Halo sprite | Mounted at | Flicker (halo only) |
|---|---|---|---|---|---|
| **"Brightwick No. 2" post lamp** | LANDMARKS' kerosene post lamp: Main Street's porch-post line, the mine yard and Church Corner; on wagon poles at the finish | `#ffa64d` | `#ff9e4a`, 1.4 m | 3.9 m, on a 4.2 m post | 0.85–1.0, noise at 7–11 Hz, a phase per lamp |
| **"Tinhood" hanging lantern** | the tunnel's sets, the portals' hooks and the depot platform | `#ffa64d` | `#ff9e4a`, 1.1 m | 5.2 m on the sets, 4.85 m at the portals | as above |
| **"Railbeam" headlamp** | the Sundown Mail and the idling engine (LANDMARKS 2.3) | `#fff0c8` | `#ffe2a8`, 1.8 m | the box headlamp | none |
| Church candles | the church's eight lancet windows | `#ffc27a` | `#ffc27a`, 0.6 m | | 0.9–1.0 at 3 Hz |

**The halo sprites** are the city's one additive glow draw (LAYOUT 8's lantern sprites; LANDMARKS 14).
- **Colour:** halo × `lights` × flicker.
- **Size:** × (1 + 0.5 × the fog factor at the lamp), so lamps halo more in dawn haze and dust.
- **The flicker rides on the halos only.** The glass's `aGlow` stays steady, so LANDMARKS' `ww.arch` material needs no new term.
- **Low** folds the halos into the emissive (LANDMARKS 13), so Low's lamps don't flicker.

**`lights` by key:**

| Hour | 5.6 | 6.0 | 6.4 | 18.55 | 18.9 | 19.15 | 19.6 | Night |
|---|---|---|---|---|---|---|---|---|
| `lights` | 0.6 | 0.45 | 0.2 | 0.25 | 0.5 | 0.7 | 0.9 | 1 |

### 9.2 Lamp pools on the road (`lampZones`)

- **The zones:** LAYOUT 2's, unchanged.
  - The Sundown Run: Main Street (22 m, both sides), the mine yard (30 m, right), the tunnel (24 m, both) and the finish (30 m, left).
  - The Goldspur Loop: Main Street (both spans) and Church Corner (30 m, left).
- **The colour:** `CitySky.lamp` is `'#ffa64d'`: the amber of LANDMARKS 3.10's lamp glass, a little deeper than Japan's paper-lantern `#ffb066`. It replaces the road shader's fixed pool colour, `vec3(1.0, 0.62, 0.3)`, which shows on screen as a pale `#ffce95`.
- **W11 `tunnelLamps`:**
  - **The term:** inside a `tunnels` span (LAYOUT 6.1), the road's pools and the lanterns' emissive use `max(lights, cover)`, so the bore is lit at any hour.
  - **Why:** the Sundown Run's leader passes through at about 18.82, with `lights` just under 0.5.
  - **Fallback:** city art keeps the tunnel lanterns' glass and halos lit at all hours by itself. The road between them stays dark.

### 9.3 Windows (LANDMARKS 3.10 and 11: each window glass's `aGlow`)

- **Colour:** `#ffb060`, or `#ff9850` behind the sash windows' lace curtains (F15). The church's lancets are `#ffc27a`.
- **Which are lit:** LANDMARKS' shares, picked by a hash when the zone is built: 40 % of the windows, and 70 % of the saloon's and the hotel's.
  - This file asks for one addition: **the church at 100 %**, with the candles' halos (9.1). It is the brightest building on Lantern Night.
- **Brightness:** × `uLights`, so the town lights up with the lamps (9.1's `lights` table).

### 9.4 Fires

**The forge** (−25.5, −96; LANDMARKS 3.3):
- Its mouth is `aGlow` `#ff7a2a`, LANDMARKS' colour.
- Its halo sprite (2 m, `#ff7a2a`) pulses 0.7–1.0 at 0.4 Hz, with the bellows.
- Smoke and embers (8.4, 8.6).

**The wagon camp's campfire** (−3000, −700; LANDMARKS 7):
- A halo sprite, `#ff7a2a`, 2.4 m, flickering 0.75–1.0 at 5–9 Hz.
- Smoke and embers (8.4, 8.6).

### 9.5 The railway

- **The "Railbeam" headlamps:** LANDMARKS' lit lens and a 1.8 m halo (9.1). There is no beam cone: a kerosene headlamp's beam barely shows, and a cone would need a draw of its own.
- **The depot's semaphore lamp** (LANDMARKS 3.6): glass red `#ff3a2a` or green `#3aff7a`, with a 0.5 m halo.
- **The finish:** its lamps hang from wagon poles (9.1), with pools from `lampZones` (9.2).

### 9.6 Moonlight and the night ground

- **The moon's light:** the night keys keep the shared moon colour `#8fa6ff` at 0.18–0.2. From 20° up in the WNW it throws long blue shadows east across Main Street.
- **The ground:** pale sand reads blue-grey.
- **The mesas:** black cut-outs against the stars and the Milky Way (5.5).

---

## 10. Soundscape (procedural; nothing plays in tests)

Sound stays muted in every test: headless runs use `--mute-audio`, and nothing starts before the first click. All layers are synthesized with WebAudio. Nothing is fetched at run time.

**Beds** (`city.audio.beds`): `{ surf: 0, wind: 0.8 }`. There is no sea, and the wind is the desert's voice.

### 10.1 Places (`city.audio.place(routeId, s)`)

| Place | Sundown Run s | Goldspur Loop s | Layers (until baked) |
|---|---|---|---|
| `town` | 0–205 | 0–205; 1,460 to the end | wind 0.04; the forge's anvil by day; the windmill's creak; crickets, a great horned owl and far coyotes at night |
| `railrun` | 205–800 | 205–500 | wind 0.06; cicadas by day; the train (10.3) |
| `stockyards` | | 500–880 | wind 0.05; cattle lowing |
| `gully` | | 880–1,060 | wind 0.05; mourning doves at dawn |
| `boothill` | | 1,060–1,300 | wind 0.07 with the canyon whistle; the owl at night |
| `church` | | 1,300–1,460 | wind 0.05; the bell (10.3) |
| `wash` | 800–1,114 | | wind 0.04 (sheltered); a hawk's cry once per pass |
| `bends` | 1,114–1,634 | | wind 0.08 with the canyon whistle; the canyon echo |
| `mine` | 1,634–1,758 | | the stamp mill; a steam hiss |
| `tunnel` | 1,758–1,966 | | no wind; drips; timber creaks; the engine's reverb send × 2 |
| `gorge` | 1,966–2,556 | | wind 0.1; the river; swallows; the hawk; the canyon echo |
| `grade` | 2,556–3,600 | | wind 0.07; cicadas by day; crickets and coyotes after 19.3 |
| `flats` | 3,600 to the end | | wind 0.1, open; a dry sand hiss on the gusts |

### 10.2 The layers (W14, Madrid's `CityAudio.extra?(ctx, bus)`)

| Layer | Recipe | Level |
|---|---|---|
| Wind | the shared `NoiseBed`, lowpass 500 Hz, × (0.6 + 0.4·g(t)) | as the place, × `beds.wind` |
| Canyon whistle | noise, bandpass 1,400 Hz, Q 8, × gust² | 0.02 |
| Sand hiss | noise, bandpass 3,000 Hz, Q 0.8, × gust | 0.025 (×3 in `DUST`) |
| Cicadas (sun above 8°) | noise, bandpass 4,800 Hz, Q 12, amplitude-modulated at 38 Hz, in phrases 2.2 s on and 1.4 s off; two voices panned apart | 0.02 (×1.5 in `HEAT`) |
| Crickets (`lights` > 0.6) | sine 4,200 Hz chirps of 3 pulses (20 ms at 30 Hz), one every 0.45–0.7 s; three voices with drifting rates | 0.012 |
| Coyotes (night) | every 40–90 s, far: three sine voices gliding 500 → 1,100 → 700 Hz over 2.5 s with a 6 Hz vibrato, then 8 yips (900–1,400 Hz glides), through lowpass 2,500 Hz and a 0.6 s reverb | 0.015 |
| Great horned owl (night) | "hoo, h-hoo, hoo, hoo" at 310 Hz, soft sine notes, every 20–40 s | 0.01 |
| Mourning doves (dawn) | "coo-OO-oo, oo, oo" in sine glides at 480–600 Hz, 0.4 s notes, every 12–25 s | 0.012 |
| Anvil (by day, by distance from (−25.5, −96)) | two strikes every 1.4 s; partials 1 : 2.9 : 5.1 at 1,250 Hz, 0.3 s decay | 0.02 at 30 m |
| Windmill creak (by distance from (−120, 60)) | a 0.4 s noise squeal bandpassed 650 → 900 Hz, once per wheel turn (7 s) | 0.01 × gust |
| Cattle | sawtooth 110 → 95 Hz over 1.4 s, lowpass 700 Hz, formants at 400 and 900 Hz, every 4–9 s | 0.015 |
| Hawk (by day, once per pass) | noise with Q 6, gliding 3,200 → 2,200 Hz over 1.6 s, a raspy 60 Hz AM, from above | 0.02 |
| Swallows (6.0–19.3) | FM chirps at 3–6 kHz, 40 ms, in clusters of 3–7 | 0.008 |
| River | a `NoiseBed` with lowpass 380 Hz, × smoothstep(70, 20, carY − 78) | 0.12 |
| Tunnel drips | sine pings at 1.6–2.8 kHz, 25 ms decay, every 0.5–2 s, into a 1.8 s feedback reverb; a timber creak (noise at 300 Hz, 0.5 s) every 6–12 s | 0.01 |
| Canyon echo (`bends`, `gorge`) | the engine bus into a 0.42 s delay, feedback 0.25, lowpass 2,000 Hz | wet 0.18 |
| Stamp mill (by distance from (−1172, −522)) | five stamps, each a 60 Hz sine thump with a 15 ms noise click (lowpass 1,200 Hz), 120 ms decay, one every 0.5 s in the order 1-3-5-2-4 | 0.05 at 40 m |

**Fallback** (no W14): the wind bed alone, plus the shared `amb_crowd` and `amb_glide`.

**Cost:** at most about 40 audio nodes at once (one place's layers plus the one-offs), all created after the first click.

### 10.3 One-off sounds

| Sound | When | How |
|---|---|---|
| Train whistle | the Sundown Mail at GO and at Depot Corner; the Goldspur Loop's last lap (LAYOUT 6.7) | A three-chime chord (sawtooth 350, 440 and 525 Hz) through lowpass 1,800 Hz and a breathy noise layer; 1.6 s with a 0.2 s attack and a 3 % pitch sag; Doppler from the train's speed. Level 0.08 at 100 m. |
| Chuffs | while the Mail runs | lowpass noise bursts at 300 Hz, 60 ms, 4 per driving-wheel turn; 0.04 by distance |
| Church bell | the Goldspur Loop's last lap at Church Corner; Lantern Night at 21.0 | partials 1 : 2.4 : 3.9 : 5.4 at 220 Hz, 4 s decay, 3 strokes; 0.05 |
| Haboob | while the wall approaches (7.1) | lowpass noise at 120 Hz, swelling with `dust`; 0.06 × dust |
| Tumbleweed hit | 8.1 | a 120 ms crackle: noise bandpassed at 2.5 kHz with 30 Hz AM; 0.03 |
| Dust devil | within 150 m | a whoosh: noise bandpassed at 400 Hz, Q 1, modulated at the spin; 0.02 × closeness |

### 10.4 Baked streams (optional)

If baked, they are made offline from these layers: about 200 kB each, as 32–48 kbps mono Opus, shipped in the build and never fetched.
- `amb_ww_town`;
- `amb_ww_desert`;
- `amb_ww_canyon`;
- `amb_ww_night`.

`city.audio.streams` lists them with the shared `amb_crowd` and `amb_glide`. Until they're baked, the synth plays.

---

## 11. Cost by quality preset

LAYOUT 8 sets the budget: Medium at or under B, about 200 draw calls for the full field, with triangles at most 5 % over the baseline. This section lists what this file puts in the frame. Shadow-pass draws are in brackets.

| Item | Low | Medium | High | Ultra | Section |
|---|---|---|---|---|---|
| Scenery cells (the engine's), calls at p95 | 19 | **33** | 39 | 47 | 3.4 (*measured*) |
| ... with W6's bigger cells | 13 | **19** | 24 | 32 | 3.4 (*measured*) |
| Scenery triangles at p95 | 9.7k | 22.1k | 34.1k | 40.6k | 3.4 (*measured*) |
| Scenery shadow casters at p95 (instances within 70 m) | 5 | 8 | 12 | 12 | 3.4 (*measured*) |
| Tumbleweeds (LAYOUT's 1 call) | 6, 1.0k tris | 12, 1.9k | 24, 3.8k (+1) | 32, 5.1k (+1) | 8.1 |
| Dust devils (LAYOUT's 1 call) | off | 132 sprites | 132 | 132 | 8.2 |
| Wheel dust (the engine's tyre-smoke draw) | half rate | on | on | on | 8.3 |
| Steam and smoke (LAYOUT's 1 call), particles at most | 250 | 500 | 600 | 800 | 8.4 |
| Lamp halos (LAYOUT's 1 call) | 0: folded into the emissive | 1 | 1 | 1 | 9.1 |
| **New:** the mirage | off | 1 (48 tris) | 1 | 1 | 4.3 |
| **New:** birds and bats | 1 (20 birds) | 1 (72) | 1 (106) | 1 (140) | 8.5 |
| **New:** cotton, motes, moths and embers | 1 (300 points) | 1 (550) | 1 (800) | 1 (1,000) | 8.6 |
| **New, First Light only:** mist | 1 (3 sheets) | 1 (6) | 1 (6) | 1 (6) | 7.3 |
| **New, Dust Devil Run only:** the haboob | 1 (240 tris) | 1 | 1 | 1 | 7.1 |
| Shader terms (W1–W4, W10–W12) | 0 | 0 | 0 | 0 | 2.4, 7.2, 8.3, 9.2 |
| Sound | 0 | 0 | 0 | 0 | 10 |

**What Medium adds up to:**
- **This file's new draws:** +3 on LAYOUT 8's estimate (the mirage, the birds and the motes). Add +1 for the mist in First Light, and +1 for the haboob in the Dust Devil Run.
- **The city's own draws:** LANDMARKS 14 puts them at 12–17 (+2–4 shadow), with LAYOUT's six non-architecture items. With this file's three, that is **15–20 (+2–4)**, or up to 21 in the dawn and dust events.
- **The scenery:** 33 calls at p95, or 19 with W6. The current routes' scenery costs 78–112 calls on Medium (3.4), so the sparse desert frees 45–79 calls. That more than pays for the city's 15–21.
- **Triangles,** adding up each source's worst view on Medium (they are in different places, so this overstates any one view):

  | Source | Triangles |
  |---|---|
  | Scenery | 22k |
  | LANDMARKS' worst view (Depot Corner) | about 49k |
  | LAYOUT's other items | about 25k |
  | This file's extras | under 1k |
  | **Total** | **about 97k** |

  The current routes' scenery alone is 177–387k.

**Overdraw on integrated graphics:**
- **The mirage** covers only a thin band near the horizon.
- **The mist** is six small sheets, at dawn only.
- **The haboob** is the largest transparent layer: in the dust event it can cover about 40 % of the screen, as a single layer. It fades out as the fog thickens (7.1).
- **The dust devils** are soft sprites, small on screen except up close.
- **The motes** are points.
- **Wheel dust** is the engine's existing tyre smoke.
- **No full-screen pass** is added.

**CPU:** everything here animates in the vertex shader from the race clock and per-instance seeds, so nothing is uploaded per frame. The exceptions are the tumbleweeds (32 matrices a frame at most) and the twig bits from a hit.

**Memory, size and load time:**

| What | Size |
|---|---|
| Textures: the tumbleweed's 64² twigs and the mist's 64² soft disc (the motes are drawn in the shader, and the cracks reuse the engine's noise) | under 40 kB of GPU memory |
| Geometry: the six kinds at both LODs, the tumbleweed, the bird, the mirage fan, the haboob arc and the mist | about 1.5k triangles |
| Downloads | none |

- **Load time:** under 5 ms at load.
- **The optional baked sound** (10.4) would add about 0.8 MB to the build, still far under the 150 MB limit.

**If Medium is still over budget,** cut in this order:
1. **W6, the bigger scenery cells:** −14 calls at p95. This one is engine-side.
2. **The mirage off on Medium:** −1.
3. **The birds as points in the motes draw:** −1. Beyond 60 m they are dots anyway.
4. **No near pear or yucca on Medium:** −2.5 calls on average.
5. **LAYOUT 8's own list:** fold the lamp halos into the emissive, drop the telegraph wires, the trestle's far LOD from 250 m, and the scenery distance −10 %.

---

## 12. Changes proposed

### 12.1 To LAYOUT.md (each needs the layout owner's OK)

| # | LAYOUT says | This file proposes | Why |
|---|---|---|---|
| A1 | 4.9: scrub at 60/ha out to 600 m, pear at 10/ha and cacti at 2–4/ha everywhere | **The zoned plan (3.3):** plants near the road and in ten stands; cacti alone beyond 150 m; hoodoos in the badlands | It measures 33 calls and 22k triangles at p95 on Medium, against 86 and 129k as written (3.4). |
| A2 | 4.9: cottonwood radius 3.0 m; bands `cactus [[0.5, 0, 9]]` and `cottonwood [[0.5, 0, 4], [3.0, 4, 14]]` | **Radius 4.5 m, and the bands as built (3.2):** `cactus [[0.5, 0, 7.4]]`, `yucca [[0.4, 0, 2.0]]`, `boulder [[1.0, 0, 1.15]]` (or to 4.6 for the hoodoos) and `cottonwood [[0.4, 0, 5.0], [4.5, 5.0, 12.0]]` | The crown is 9 m across. At 3.0 it would overhang the corridor and the glide lanes. |
| A3 | 4.9 and 8: Low halves the cacti and the scrub | **Drop it.** Low's density of 0.45 already does it. | Low measures 19 calls at p95 (3.4). |
| A4 | 4.9: nine biomes | **Add `townrim` and `bank`.** `slickrock` means a slope over 0.3, `mine` is the yard's box, and `riparian` stops at 86 m (2.2). | The ground blends into the town and the washes instead of meeting them at a hard edge. |
| A5 | 3.6: the badlands' stripes are grey-violet, rose and cream ("`ATMOSPHERE.md` may retune any of these colours") | **Add rust-rose `#b07868` and lilac grey `#a89aa6`**, plus desert varnish `#4a2e24` and a bleach line `#f4e6c8` on the strata (2.1, 2.3). The heights stay LAYOUT's. | With five colours, the stripes don't repeat every three bands. |
| A6 | 3.3: the river's banks | **A wet `beach` band** to 79.5 m on `riparian` (2.2, 4.1). | It gives the jade river a dark wet edge. |
| A7 | 6.8: `kit.road` | **Add `verge?: '#b89668'`** (W10, 2.5). | Without it, every road has grey verges. |
| A8 | 6.9: dust at 0.1 over the flats for a mirage haze | **The mirage plane (4.3)** instead. | Weather dust is global, so it would brown the whole sky. |
| A9 | 7: `DUST`'s cloud is 0.25 / 0.5 / 0.6 / 0.55 | **0.15 / 0.25 / 0.3 / 0.3.** If the Grade is too blind in playtests, cap `dust` at 0.7. | `cloud` drives the storm blend toward grey-blue, which fights the brown (7.1). |
| A10 | 7: `clear(0.1)` and `clear(0.15)` | **Keep `cloud` at 0.15 or less, and set `baseCloud` per event (5.6).** | Cloud cover comes from the sweep's `baseCloud`, not from `clear()`. |
| A11 | 8: tumbleweeds about 4k triangles on Medium | **160 triangles each:** 1.9k on Medium (8.1). | |
| A12 | 8: steam at "half" on Low | **250 particles on Low** and 500 on Medium (8.4). | It is the same rule, made exact. |
| A13 | 8: the city's own draws, about 18 (5) | **+3 on Medium:** the mirage, the birds and the motes. Add +1 for the mist (First Light) and +1 for the haboob (Dust Devil Run) (11). | |
| A14 | 8: no downloaded or baked files | **Optional:** four baked ambience loops of about 200 kB each (10.4). The synth is the default, so nothing changes unless someone bakes them. | |

**Picked for LAYOUT** (no change needed):
- **The lamp colour** (LAYOUT 2.1): `#ffa64d` (9.2).
- **The dust colour:** LAYOUT's `#b8875a`, with the blend in 7.1.

### 12.2 With LANDMARKS.md

**Accepted from LANDMARKS 8:**
- the `cactus` kind is built with `saguaro()` (3.2);
- hoodoos in the badlands and on talus (3.3).

**Taken from LANDMARKS 3.10, 11, 13 and 14:**
- the lamp glass `#ffa64d`;
- the lamps' heights;
- the window shares (40 %, and 70 % for the saloon and the hotel);
- the forge's `#ff7a2a`;
- the halos as the city's one glow draw, folded into the emissive on Low.

**Asked of LANDMARKS:**
- the church's windows all lit (9.3);
- the hero cacti turned so their widest arms cross the line to the sun, with the backlight term if the zone material can take it (3.5);
- halo sprites in the glow draw:

  | Light | Halo | Flicker |
  |---|---|---|
  | The forge | 2 m | the bellows' pulse |
  | The campfire | 2.4 m | |
  | The church's candles | 0.6 m | |
  | The semaphore | 0.5 m | |
  | Every lamp | as in 9.1 | a phase per lamp |

### 12.3 Engine asks (W1–W14)

Every ask is an optional field or hook. Its default leaves every other city exactly as it is today, and each has a fallback.

| Ask | What | Default | Here | Fallback | Section |
|---|---|---|---|---|---|
| **W1** `rockMix` | how much of its own colour a steep face keeps in the terrain shader (Amazon's A7; Greece's `rockPaint` does the same) | 0.45 | 0.9 | dusty-rose walls; the cliff skirts keep their true colours | 2.4 |
| **W2** `bare` | the colour of the terrain's bare patches (Amazon's A7) | `#95856f` | `#e8d3ac` | `veg` 0.5 on `desert` and `bench` | 2.4 |
| **W3** `cracks` | a mud-crack net in an ellipse, faded by distance | none | `{ x: -4300, z: -520, rx: 1500, rz: 1200, colour: '#b8a688' }` | a plain playa | 2.4 |
| **W4** `mirage` | the road's heat shimmer at grazing angles (Greece's) | off | `k` 0.25, or 0.45 in `HEAT` | the playa's mirage plane alone | 7.2 |
| **W5** `dust` | LAYOUT 6.9's `WeatherKey.dust` and `CitySky.dust`, with this file's blend | none | `#b8875a` | fog alone | 7.1 |
| **W6** `cells` | the scenery's render cells, near and far | 160 / 400 m | 240 / 640 m | 33 calls at p95 on Medium instead of 19 | 3.4 |
| **W7** `uWindDir` | sway along a wind direction, with a slight lean | each instance's local axes | (0.94, −0.34) | trees sway in random directions | 3.2 |
| **W8** `CitySky.night` | a star multiplier, a Milky Way and the moon's phase (Everest's) | the shared stars | 5.5's block | the shared stars | 5.5 |
| **W9** `colour` | an instance colour returned by `pick` (Greece's) | the tint jitter | boulders and hoodoos in their stratum's colour; flowering pears | the jitter | 3.2 |
| **W10** `kit.road.verge` | the verge's colour | `PAL.dirt` `#7d6a52` | `#b89668` | grey-brown verges | 2.4, 2.5 |
| **W11** `tunnelLamps` | `max(lights, cover)` for the pools and lanterns inside `tunnels` | `lights` | on | the lanterns' halos lit at all hours by city art; the road dark between them | 9.2 |
| **W12** `scatter` | a backlight term in the particle looks: × (1 + 2.5·back⁴·sunUp) | none | on | plain lit dust and steam | 8.3 |
| **W13** export `Particles` | lets a city make its own particle look from `tyreFx.ts` | not exported | the steam and smoke look | the steam as the dust devils' instanced sprites | 8.4 |
| **W14** `CityAudio.extra?(ctx, bus)` | the city's own synth layers (Madrid's) | none | 10.2's layers | the wind bed and the shared streams | 10.2 |

**In order of value:** W1, W5, W4, W6, W12, W8, W10, W2, W11, W14, W3, W9, W7, W13.
- **W1** carries signature 2.
- **W5** makes the dust event.
- **W4** and the mirage plane make the heat.
- **W6** is the only one that saves draws.

**Considered and not asked:**
- **Skipping scenery cells the land hides:** the median falls, but not p95 (3.4).
- **Everest's `fogBase`:** the keys already allow for the height term (5.3).
- **A full-screen heat distortion:** LAYOUT 8 rules it out.

### 12.4 City-only (no change anywhere else)

- the sky keys, palettes, `lamp`, `alpenglow` and the ring's colours (5);
- the ground styles, `biome` and `paint` (2.2, 2.3);
- the scenery kit: the six kinds, `pick` and the stands (3);
- `city.water` (4.1);
- the events' `baseCloud` and weather (5.6, 6);
- the art extras:
  - `wildwest-mirage`, `wildwest-haboob`, `wildwest-mist`;
  - `wildwest-tumbleweeds`, `wildwest-devils`;
  - `wildwest-birds`, `wildwest-motes`;
- the lamp halos' flicker (9.1);
- the audio places and beds (10.1).

---

## 13. Scratch scripts (`atmo/`)

**How to run them:** from `cities/wildwest/atmo/`, as `./node_modules/.bin/tsx <file>`.
- The `node_modules` link points at the game's own packages, and the scripts only read them.
- They import LAYOUT's prototype from `../scripts/`: `wwTerrain.ts`, `wwRoutes.ts`, `wwPlaces.ts` and `track.ts`.

| Script | What it does | Output |
|---|---|---|
| `kinds.ts` | Builds the six kinds, the tumbleweed and the hero-cactus stand-in with the game's own helpers, and prints their triangles, sizes and bands. | 3.2 |
| `scatter.ts [zoned \| layout] [--diag] [--worst] [--occlude] [--lowcut]` | Places the scenery with the game's placement grid and checks on both routes. Then it counts the calls, triangles and shadow casters the race camera sees every 25 m, per preset. | `out-final.txt` (this plan, `--diag --worst`); `out-final-cells.txt` (W6: `NEAR=240 FAR=640`); `out-final-occ.txt` (`--occlude`); `out-layout.txt` (LAYOUT 4.9 as written) |
| `sun.ts` | The sun and moon for each event and hour, and the height fog's share at the city's heights. | 5.2, 5.3 |
| `stands.ts` | Which stretches of each route pass a stand. | 3.3 |
| `routes.ts` | Both routes every 100 m: s, position, height and heading. | used in 5.2, 8 and 10 |

**`scatter.ts`'s switches:**

| Switch | What it does |
|---|---|
| `NOISE=1` | Adds noise-driven stands on top of the ten ellipses. Not part of the plan. |
| `HOODOO=0` | Drops the hoodoos. |
| `CWR=<m>` | The cottonwood's radius: 4.5 here, 3.0 for `layout`. |
| `NEAR`, `FAR` | The render cells. |
| `SA`, `SB` | The scrub's fade, 55 and 75 m. |
| `CD`, `FCD` | The near and far cactus densities in the stands, 12 and 4 per hectare. |
| `--lowcut` | Applies LAYOUT's "Low halves the cacti and the scrub", for comparison. |
