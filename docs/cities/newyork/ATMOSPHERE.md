# New York: atmosphere and nature

This is the atmosphere and nature design for New York ("Rainlight") in Driftwing GP.

- **Read `LAYOUT.md` first.** Every place, coordinate and route position here comes from it. A route position is written `s`, in metres along the road.
- **Names agree with `LANDMARKS.md`.** So do the sign positions, which come from `atmo/lights.ts` and which `LANDMARKS.md` already uses.
- **Units.** Colours are sRGB hex: convert them with `new THREE.Color(hex)`, as `tod.ts` and `terrainMesh.ts` already do. Distances are in metres and hours are game hours.
- **Sources.** Every number was either measured with the scratch scripts in `atmo/` (listed in section 13) or copied from the game's code on `main`, which was only read, never changed.

## 0. What I assumed

- **The framework.** Japan's `DESIGN.md`, section 1. New York's data goes in `src/cities/newyork/`:
  - `sky.ts`: `CitySky`, with the key tints, `lamp` and `fogScale` 1;
  - `land.ts`: `biome` (LAYOUT's `nyZoneAt`), `paint` and `waters`;
  - `kit.ts`: `SceneryKit`, with six kinds, their radii, TV bands, ground styles and `pick`;
  - `index.ts`: the water style, `audio` and the events;
  - the routes' `lampZones`;
  - `art.ts`: the tree shapes, the rain and steam fields, the reflection streaks, glow sprites, beams, small life and mist banks.

  The engine underneath is `main`'s:
  - `tod.ts` and `sky.ts`, and the shared height fog;
  - `water.ts`, `roadMesh.ts` and `terrainMesh.ts`;
  - `scenery.ts`: instanced kinds in 160 m near cells and 400 m far cells, with two LODs;
  - `tyreFx.ts` and `audio.ts`.

  Section 12 lists what New York needs from the engine beyond the framework. Each item has a fallback.
- **Late October.** The street trees are turning:
  - the honey locusts are gold;
  - the maples are red;
  - the London planes are still green-brown.

  Wet leaves lie along the kerbs, and the air is cool enough for manhole steam to billow. No snow (see 7.5).
- **Light rain, never a storm.** The brief asks for rain "but not too heavy". So:
  - `rain` never passes LAYOUT's 0.35;
  - there is no thunder or lightning;
  - the wind is gentle.

  The city should look rinsed, not battered.
- **Wind from the south-south-east (compass 160°)**, off the harbour.
  - **Speed:** 3 m/s at dusk and 2 m/s at night, gusting ±1 m/s over about 10 s.
  - **Vector:** it blows towards the north-north-west. In world axes `W = (−1.03, 0, −2.82)` m/s at 3 m/s, and `(−0.68, 0, −1.88)` at 2 m/s.
  - **What it moves:** it leans the rain and the steam, carries the spray, the leaves and the mist, and sways the trees and flags.
- **The look in one line:** a blue-violet rainy dusk over brick and granite. The streets are black mirrors full of amber lamps, red tail lights and coloured neon, steam is lit from below, and the bridges' necklaces of lights are doubled in the river.
- **The frame** (LAYOUT section 3):
  - +x is east (Brooklyn), +z is south (the harbour) and y is up. The water is at y 0, and the origin is the Granite Bridge's mid-span.
  - Bearings are compass bearings: 0 is north, 90 east and 270 west.
  - "Rel" angles are measured from the direction of travel, positive to the right.
  - LAYOUT's `+lat` and `side: 1` are to the right of travel. On Wharf Road, the Quay and River Drive the river is on the right (side 1) and the land on the left (side −1).

## 1. The signatures

| Signature | Where and when | Section |
|---|---|---|
| **Black-mirror streets.** Every lamp, sign and tail light lies as a long streak in the wet asphalt, sharp in the puddles. | Everywhere, at every night event | 2.3, 9.9 |
| **Steam from manholes,** lit amber by the lamps and red by the tail lights; the cars burst through it. | 14 emitters: the grid, Ropewalk, the Jog, Lantern Avenue, Iron Avenue, Lumen Square, the striped stack and the Steam Ring's column | 7.4 |
| **Rain that shows only where it is lit.** Drops sparkle in lamp cones, headlights and neon, and stop dead under the El. | Both routes | 7.1 |
| **The bridges' necklaces** doubled and broken up in the rippling river. | Wharf Road, the Quay, the bridge, River Drive | 4.3, 9.5 |
| **Glowing in the cloud base:** the Aurelian's amber lantern crown and Vela's sail. | Every night view west and south | 5.4, 9.5 |
| **Searchlights** from Lumen Square sweeping the low cloud. | The circuit, and the sprint's last kilometre | 9.8 |
| **Neon with only fictional names,** haloed by the rain. | Lumen Square, Lantern Avenue, the Jog, the river | 9.4 |
| **Red mist behind the cars:** tyre spray lit by the tail lights. | Any wet, fast moment | 8.1 |
| **Autumn street trees:** gold honey locusts on Clock Street, red maples in the Heights, lit from below by the lamps at night. | Every event | 3 |
| **The city in your ears:** the rain dropping away under the El, the bascule's bell and singing steel deck, the ferry's horn as you launch over the slip, the Flyover's joints going da-dum through the drift, and the cabs honking as you fly over them. | Both routes | 10 |
| **The Arch Sunset:** the sun inside the west tower's arch as the cloud breaks. | Arch Sunset, 58.8–69 s | 5.3 |
| **Optional: Steam at Sunrise.** Mist on the river, and the sun rising through the Steam Ring at the end of Pier Street. | The proposed dawn event | 6.2, 7.3 |

## 2. Ground and terrain

### 2.1 Palette

| Name | Hex | Where |
|---|---|---|
| `asphalt` | `#4d4c4a` | streets off the race road, parking lots |
| `pavement` | `#7d7a73` | concrete sidewalks |
| `bluestone` | `#6f6b63` | the Heights' flagstone sidewalks, the park's path |
| `granite` | `#8a8780` | kerbs, the civic plazas, the quay aprons |
| `slate` | `#3c3c40` | Lumen Square's dark paving |
| `setts` | `#5c5650` | Belgian block (granite setts) |
| `joints` | `#3a3632` | the joints between setts |
| `lot` | `#5b5852` | wharf yards: gravel and broken concrete |
| `patch` | `#46454a` | patched asphalt, steel road plates |
| `lawn` | `#4a5a32` | Lamplighter Park and the back gardens (late-season green) |
| `leafLitter` | `#8a6a2a` (gold) / `#a04a2a` (red) / `#7a5a32` (plane brown) | the litter discs under trees (3.1) |
| `brick` | `#6e5a4c` | Brooklyn's steep faces (cuts and retaining walls) |
| `brownstone` | `#6a5546` | the Heights' bluff face |
| `riverBed` | `#2b2d2a` | the river bed, seen through the shallows at the edges |
| `diabase` | `#3e3a36` | the far west cliffs (dark columnar rock) |
| `autumnWoods` | `#5a4a30` / `#6e5a36` | the woods on the cliffs and the far shore |
| `oakRust` | `#6a5030` | the oaks on the cliffs |
| `shoreMud` | `#6e6658` | the far shore's tide line |
| quay stain | `#2a2c28` | the waterline stain on quay walls and the towers' feet: solid from 0 to 0.8 m above the water, fading out by 1.5 m (the bridge and landmark kits' stone material) |

These are the dry colours. When wet, the terrain shader already darkens them (`diffuse ×= 1 − 0.32·uWet`) and sets roughness to `mix(r, 0.4, uWet·0.65)`.

### 2.2 Biomes, ground styles and `paint`

`land.biome(x, z)` is LAYOUT's `nyZoneAt`. Its biomes are river, wharf, heights, brooklyn, civic, lumen, midtown, downtown, manhattan, cliffs and farshore.

Today's shared `cityGround` is `#6b6862` with `veg` 0.3, which would show grass in every gap between buildings. New York's `veg` is close to 0 in every built zone:

```ts
// kit.ts: scenery.ground. veg drives terrainMesh's grassland noise (scrub, dry patches, clumps).
export const GROUND: Record<string, GroundStyle> = {
  river:     { base: '#2b2d2a', alt: '#34332e', mix: 0.5,  rock: '#3d3b36', veg: 0 },
  wharf:     { base: '#5b5852', alt: '#46454a', mix: 0.45, rock: '#8a8780', veg: 0.2 },  // lot / patch, weeds
  heights:   { base: '#4d4c4a', alt: '#6f6b63', mix: 0.35, rock: '#6a5546', veg: 0.15 }, // asphalt / bluestone
  brooklyn:  { base: '#4d4c4a', alt: '#7d7a73', mix: 0.35, rock: '#6e5a4c', veg: 0.05 }, // asphalt / pavement, brick cuts
  civic:     { base: '#8a8780', alt: '#4d4c4a', mix: 0.5,  rock: '#86827a', veg: 0.05 },
  lumen:     { base: '#3c3c40', alt: '#2f2f33', mix: 0.4,  rock: '#55545a', veg: 0 },
  manhattan: { base: '#4d4c4a', alt: '#7d7a73', mix: 0.35, rock: '#8a8780', veg: 0.03 },
  midtown:   { base: '#4a4a4a', alt: '#6c6a66', mix: 0.3,  rock: '#7a7872', veg: 0 },
  downtown:  { base: '#4b4a47', alt: '#68645c', mix: 0.35, rock: '#75716a', veg: 0 },
  cliffs:    { base: '#5a4a30', alt: '#6a5030', mix: 0.5,  rock: '#3e3a36', veg: 0.85, beach: { below: 2,   colour: '#4a463e' } },
  farshore:  { base: '#5a4a30', alt: '#6e5a36', mix: 0.5,  rock: '#4e4a42', veg: 0.9,  beach: { below: 2.5, colour: '#6e6658' } },
};
```

The terrain's rock term (steep faces, `smoothstep(0.3, 0.46, steep)`, only above y 1.2) gives:
- brownstone on the Heights' 15 m bluff above Dock Street;
- dark diabase on the west cliffs.

At 2.8–4.3 km, `veg` 0.85–0.9 on the cliffs reads as autumn woods over dark rock.

**`paint`** (land.ts), two overrides; everything else is the biome's style:

```ts
paint(x, z) {
  // Lamplighter Park (-415, 65), 40 x 30: lawn, with a 2-3 m bluestone path on the tree ring (3.2)
  if (Math.abs(x + 415) < 20 && Math.abs(z - 65) < 15) {
    const ring = Math.hypot((x + 415) / 15, (z - 65) / 10.5);
    return Math.abs(ring - 1) < 0.1
      ? { base: '#6f6b63', alt: '#6f6b63', veg: 0 }
      : { base: '#4a5a32', alt: '#3f4f2a', mix: 0.4, veg: 1 };
  }
  // the Heights' back gardens: the middles of the blocks between the tree streets (z 430, 520, ... 880)
  if (x > 330 && x < 520 && z > 430 && z < 880) {
    const f = ((z - 430) / 90) % 1;
    if (f > 0.3 && f < 0.7) return { base: '#4a5a32', alt: '#5a4a30', mix: 0.3, veg: 0.8 };
  }
  return null;
}
```

Leaf litter is not painted, because `paint` doesn't know where the trees are. Each tree carries its own litter disc instead (3.1).

### 2.3 The road

The road shader (`roadMesh.ts`) is shared. Today it gives:

- **Colours.** Asphalt `vec3(0.078, 0.078, 0.082)` in linear (about `#4f4f51`), gravel shoulders `vec3(0.30, 0.27, 0.23)`, red and white kerbs (`vec3(0.72, 0.07, 0.05)` and `vec3(0.86, 0.86, 0.84)`, striped every 3.2 m) and white dashes `vec3(0.86, 0.85, 0.8)`.
- **Puddles.** `smoothstep(0.58, 0.7, noise.b(xz·0.032) + (1 − uWet)·0.6)·uWet·(1 − sh)`. That covers about 50–60 % of the road at wet 0.7 (LAYOUT's race weather).
- **Darkening.** The road darkens by `1 − 0.42·wet`, and puddles darken it a further ×0.55.
- **Roughness.** It falls from 0.86 dry to 0.468 at wet 0.7 (`0.86 − 0.56·wet`), and is 0.03 in the puddles.

That already reads as a wet city street. Lamp pools are covered in 9.2. New York asks for three changes (tags in 12.3):

1. **`road`: New York's blacktop and kerbs.**
   - Asphalt `vec3(0.070, 0.071, 0.078)`: slightly darker and bluer, like patched city blacktop.
   - The gravel shoulder becomes a granite kerb, `vec3(0.25, 0.24, 0.22)`, for the first 0.3 m. Beyond it is a gutter, `vec3(0.16, 0.155, 0.15)`, which stays wet longest: its puddle term gets +0.25.
   - On the streets at grade the centre line is a double yellow, `vec3(0.80, 0.58, 0.10)`: two 0.12 m lines, 0.12 m apart. These streets are sprint 0–1,930 (except on the setts) and circuit 136–1,440.
   - The bridge, the approaches, the Flyover, River Drive, the Leap detours and Lumen Square keep the white dashes.
   - The red and white kerbs stay at the racing corners: they are the game's language.
2. **`cobbles`: Belgian block.** On sprint 1,026–1,354 (the Belgian Block Bends: Dock Street east and the Jog), and on Ropewalk's gutters (the 1.2 m next to each kerb, s 0–252).
   - **The tile.** A 256² canvas tile covering 2 × 2 m. Setts are 0.24 × 0.12 m in stretcher bond, running across the road, with ±12 % brightness per sett. Joints are 0.015 m wide, in `#3a3632`. Each sett gets a domed normal.
   - **When wet.** Water fills the joints first: joint wetness is 0.8·wet, at roughness 0.05. The sett tops go to roughness 0.22, not the asphalt's 0.468, so wet setts glint in a grid of small highlights.
   - **Puddles and paint.** Puddles still form in the hollows. There is no centre line on setts.
   - It is visual only: grip is the road's.
3. **`ripples`: rain rings** in the puddles and the river (4.2), on Medium and above.

## 3. Vegetation and scatter

New York's nature is its street trees: rows on the avenues, a small park, a few planters, and weedy trees-of-heaven on the wharf lots and canal banks. There are no forests inside the city. The far woods are ground colour (2.2).

### 3.1 The kinds

Six kinds, the framework's maximum. Each is one instanced mesh per cell, with two LODs.

| Kind | Tree | Shape (at scale 1) | Foliage | Bark | Triangles detailed / simple | Radius | Scale |
|---|---|---|---|---|---|---|---|
| `plane` | London plane | trunk r 0.35, clear to 5.5 m; three blob crowns; top 13 m | `#6f7a3a`, 30 % `#a08a52` | `#6e6a58` with cream `#c8c0a8` patches (the camouflage bark) | 340 / 64 | 4.2 | 0.9–1.15 |
| `locust` | honey locust | trunk r 0.22; an open crown of four small blobs; top 11 m | `#d9b43a`, 40 % `#b89a30` (October gold) | `#3e3630` | 300 / 48 | 3.6 | 0.85–1.1 |
| `maple` | red maple | two blobs; top 10 m | `#b0442a`, 45 % `#d87a2a` | `#4a4038` | 320 / 56 | 3.4 | 0.85–1.1 |
| `pear` | callery pear | teardrop crown, `stretch` 1.4; top 8 m | `#7a2a32` / `#a04a2a` (wine red) | `#4a4040` | 220 / 40 | 2.2 | 0.9–1.05 |
| `ailanthus` | tree-of-heaven, the wharf weed tree | 2–3 leaning stems; top 7 m | `#5a6a32`, 35 % `#8a8a3a` | `#5a5a50` | 260 / 44 | 2.8 | 0.7–1.0 |
| `planter` | granite planter box | box 1.6 × 1.6 × 0.7 m | boxwood `#3a4a2a` (60 % of boxes) or chrysanthemums `#b0562a` / `#d4a020` (40 %) | granite `#8a8780` | 96 / 28 | 1.1 | 1 |

- **Two foliage tones per tree** are vertex colours, mixed by blob. `tint` varies each tree's foliage by ±8 %.
- **Litter disc.** Each tree (not the planters) carries a flat 12-sided disc as part of its mesh: radius 1.3 × the crown, edge jittered ±20 %, 0.03 m above the ground, with `polygonOffset`. It is coloured `leafLitter`: gold under locusts, red under maples and pears, brown under planes and ailanthus. That is +12 triangles per tree, and no extra draw.
- **TV bands** `(r, y0, y1)`, the TV camera's blockers:

  | Kind | r | y0 | y1 |
  |---|---|---|---|
  | `plane` | 4.2 | 5.5 | 13 |
  | `locust` | 3.6 | 4.5 | 11 |
  | `maple` | 3.4 | 3 | 10 |
  | `pear` | 2.2 | 2.5 | 8 |
  | `ailanthus` | 2.8 | 2 | 7 |
  | `planter` | 1.1 | 0 | 1.4 |

  Trunks are thin enough to ignore.
- **Sway.** 0.08 m at the crown's edge, at 0.6 Hz, with a phase from the position. It leans along `W`, times `1 + 0.5·gust`, in the vertex shader.
- **Wet.** Foliage ×0.85 with roughness 0.35, so wet leaves catch the lamps. Bark ×0.7.
- **Lamp-lit canopies (night).** Each tree gets a per-instance colour at load: `aLamp = Σ lampColour·0.12·exp(−d²/40)` over the lamps (9.1) within 12 m of its trunk. It is added to the lower half of the crown, times `uLights`. Street trees glow amber from underneath, the classic New York night tree, and it costs no extra draw.

### 3.2 Where they grow

All positions were placed by `atmo/trees.ts` against both corridors, both glide lines and every footprint in `scripts/nycPlaces.ts`. It placed 340 trees and rejected 16: 6 near a corridor and 10 on footprints.

| Zone | Where, exactly | Kinds and count |
|---|---|---|
| River Drive | circuit 1,484–1,675 m, lat −14 (land side), every 10 m | `plane` 16 |
| Clock Street | circuit 450–728 m, lat +13.5 and −13.5, every 10 m, the two sides staggered 5 m (the Cedar Lane crossing stays clear) | `locust` 54 |
| Pier Street | circuit 1,300–1,430 m, lat −13.5 (north side, outside the works), every 11 m | `pear` 12 |
| Lamplighter Park | a ring of 9 round (−415, 65), radii 15 × 10.5 m (every third a plane); 6 planters in the beds | `plane` 3, `maple` 6, `planter` 6 |
| The Courthouse plaza | (−464, 119), (−452, 119), (−428, 119), (−416, 119), in granite tree pits | `plane` 4 |
| The Heights | 6 east–west streets at z 430, 520, … 880; trees every 9 m from x 318 to 520, alternately 6 m north and south of each street's line, ±1 m jitter. 45 % `locust`, 33 % `plane`, 22 % `maple`. Plus the bluff promenade at x 306, z 390–900, every 12 m, half `maple` and half `locust` | `locust` 82, `maple` 59, `plane` 40 |
| Wharf lots | x 340 ± 1.5, z −440 to −330, every 7 m (along the fence behind the sheds) | `ailanthus` 16 |
| The canal banks | x 532 and 588 (±1), z 110–175 and 232–330, every 8 m (the bascule's approaches stay clear) | `ailanthus` 34 |
| Lumen Square | planters at x −820, −860, −900, −940 and z ±26 (no trees in the square) | `planter` 8 |

That makes `plane` 63, `locust` 136, `pear` 12, `maple` 65, `planter` 14 and `ailanthus` 50.

**How they are placed.**
- Rows use the `rows` proposal (12.3), as in Madrid: one entry per tree, joining the same cells, LODs and checks. Without `rows`, `pick` returns the row's kind only where `roadDist` (the distance to the corridor's edge) is within ±0.8 m of the row's own, about 4.5 m on the circuit's 14 m streets. That gives looser lines.
- The park, the plaza, the square and the planters are fixed positions. The Heights, the wharf and the canal go through `pick`, with the probabilities above.

**Street clearance.** The street rows need LAYOUT section 6 #9 (scenery clearance by height):
- below 3.5 m only the trunk counts, and it keeps 4 m + 0.35 m from the corridor edge (half-width + 2 m);
- the crown, from 3.5 m up, keeps 0.5 m + its radius from that edge.

Crowns may then overhang the sidewalk but never the shoulder. Groves and the park keep the full 4 m + radius, and every tree keeps 8.6 m + radius from a glide line. With the old rule (4 m + crown radius) all three street rows would be refused.

**Thinning by preset.** Each tree has a random `keep` value. A preset keeps a tree when `keep ≤ density`; the square's planters and the Courthouse's four planes are always kept. In rows, thin evenly (Low keeps every second tree, Medium three in four), which keeps the same count without ragged gaps.

### 3.3 Cost (measured)

`atmo/trees.ts` uses the scenery scheme: 160 m near cells and 400 m far cells, one call per kind per visible cell, the simple LOD past 0.6 × the scenery distance, and a 91.5° horizontal view. It was sampled every 50 m along both routes.

| Preset | Density / distance | Trees kept | Calls: mean / max (where) | Triangles: mean / max |
|---|---|---|---|---|
| Low | 0.45 / 380 m | 169 | 1.9 / 9 (sprint s 1,250, the Jog) | 1.0k / 7.2k |
| **Medium** | 0.75 / 650 m | 265 | **3.9 / 11** (sprint s 1,900, Anchorage Curve with the Heights in view) | **2.6k / 14.3k** |
| High | 1 / 850 m | 340 | 5.8 / 17 (circuit s 1,350, Pier Street) | 4.5k / 18.7k |
| Ultra | 1.25 / 1,100 m | 340 | 7.7 / 24 (sprint s 800, the Terminal Loop) | 5.8k / 18.7k |

- **Merging kinds saves nothing.** Pear and maple never share a cell, and nor do ailanthus and locust (`atmo/trees4.ts`, the same calls). So the six kinds stay.
- **Shadows.** Trees cast shadows by the scenery system's existing rule. I measured the main pass only.

## 4. Water

### 4.1 The river, the slip and the canal

```ts
// index.ts: the river, the Ferry Slip, the harbour and the far river (one plane at y 0)
water: { colour: '#1e3236', deep: '#0a1619', wind: 0.42, calm: 0.04, roughness: 0.08 },
```

- **Colour.** `water.ts` today is a tropical teal, `#0e4b5c`, at roughness 0.06 and normal scale 0.35. New York's river is a dark green-grey tidal strait: slate green under a grey sky by day, nearly black at night. At night the lights do the work (4.3).
- **`wind` 0.42** is choppier than Japan's lake (0.35): the tide, the wakes and the rain.
- **`calm` 0.04.** A tidal river is almost never mirror-calm; what calm there is lies in the lee of the quays and in the slip.
- **Roughness** 0.08, plus 0.04·rain from the rain rings (4.2).
- **The env map** gives the river the sky's warm purple horizon at night (5.5): a faint plum sheen under the necklaces.

**The canal** (x 540–580, the Gowan Canal), if the framework's `waters` take a style per body (Japan's pond does):

```ts
canal: { colour: '#27382a', deep: '#0c1610', wind: 0.18, calm: 0.35, roughness: 0.05 },
```

It is murkier, greener and stiller than the river, so the raised bascule leaf and the red tug are mirrored in it. Without styles per body, it takes the river's style.

**The quay edge.**
- Every quay wall, the slip's piles and the bridge towers' feet carry the waterline stain (2.1).
- The water's existing near transparency, `mix(0.72, 0.97, smoothstep(10, 220, dist))`, shows the dark `riverBed` at the foot of the walls.

### 4.2 Rain on puddles and the river (`ripples`)

One small chunk, shared by the road (in its puddles) and the water:

```glsl
// rain rings as a normal perturbation (xz). p: world xz in metres; t: seconds; rain: 0..1
vec2 dwRipple(vec2 p, float t, float rain) {
  vec2 n = vec2(0.0);
  for (int l = 0; l < 2; l++) {
    float sc = l == 0 ? 1.7 : 2.9;                                  // two layers of cells (m)
    vec2 q = p / sc, c = floor(q), f = fract(q) - 0.5;
    float h = fract(sin(dot(c, vec2(127.1, 311.7)) + float(l) * 17.0) * 43758.5453);
    vec2 o = (vec2(fract(h * 7.31), fract(h * 3.17)) - 0.5) * 0.5;  // the drop's spot in its cell
    float age = fract(t * 1.1 + h);                                 // one ring per cell every 0.91 s
    float r = age * 0.45;                                           // ring radius, in cells
    vec2 d = f - o; float dl = max(length(d), 1e-3);
    float ring = sin(clamp((dl - r) * 40.0, -3.14159, 3.14159)) * (1.0 - age) * step(h, rain * 1.6);
    n += d / dl * ring;
  }
  return n * 0.35;
}
```

**Weights.**
- **Road:** `uWet·(0.3 + 0.7·puddle)·smoothstep(25, 8, dist)`. That gives clear rings in the puddles and faint ones on the wet asphalt, only within 25 m of the camera, past which they are smaller than a pixel.
- **Water:** `smoothstep(60, 20, dist)`, and roughness +0.04·rain.

At rain 0.35, 56 % of the cells are active (`step(h, rain·1.6)`). The rings stop when the rain does, while the puddles stay.

**Presets.** Medium and up; Low has none. It costs about 30 ALU per pixel on the near road and water, and no draws. On Medium it is LAYOUT's "splashes": the crowns are geometry on High and Ultra only (7.1).

### 4.3 Lights on the river

Every bright source over the water lies on the river as a long, broken column of light. These columns are the water half of the reflection-streak batch (9.9), with its own settings:

- **Shape.** Lobe α 0.08 (a rippled surface). Columns are capped at 500 m and fade out by 900 m.
- **Wobble.** The column sways sideways by `0.35·sin(0.9u + 2.1t)·(u/L)` m, where u is the distance along it from its near end and L its length: still near the shore, swinging farther out.
- **Dashes.** It breaks up by `smoothstep(0.35, 0.6, noise(0.15u + 0.4t))`.

The sources, 147 in all (`atmo/lights.ts` measured the first 144):

| Source | Where | Colour |
|---|---|---|
| The Granite Bridge's necklace (one column per 4 bulbs) | every 24 m along both deck edges (z ±11), x −300 to 400, at 40 m | `#fff1c8` |
| The Riveter Bridge's necklace (one per 3 bulbs) | every 30 m along z −1,665 and −1,635, x −420 to 420, at 50 m | `#cfe0ff` |
| ORBELLA SUGAR | its sign, (296, 40, −580), seen on the water at z −560 | `#ff3b30` |
| The Lume ferry | (303, 8, −215) | `#ffe2b0` |
| The barges' work lights | (10, 12, −700) and (70, 12, −700) | `#ffc27a` |
| The fireboat's floodlights | (0, 6, 260) | `#e8f0ff` |
| Skyline clusters | 24 of them, picked at load: the brightest lit-window faces of the district tiles nearest each bank, one per tile face | the windows' mix: `#ffd9a0` (2 in 3) or `#cfe0ff` |

**How many are in view.** From the routes, the river sources within 900 m and ±75° of the view number: median 19 (sprint) and 24 (circuit), p95 61, and at most 62. That sizes the batch's water instances: 64 on Medium (9.9).

**The fireboat** (0, 0, 260) throws three lit water arcs. They are drawn as puffs in the steam field (7.4), and the floods light the spray from below.

## 5. Sky and fog

### 5.1 New York's time-of-day keys

`sky.keys` is a `KeyTint[]` on the shared `KEYS` in `tod.ts`. Every hour is an existing key, so nothing is inserted. Compared with the shared table:

- **Night:**
  - a low, warm-purple horizon (the city's light on the cloud);
  - few stars, 0.3;
  - more bloom and saturation for the neon (bloom 1.18, sat 1.12);
  - a slight black lift.
- **Dusk:** violet, not magenta.
- **Day:** a washed, pale autumn blue, less saturated than Madrid's cobalt.
- **Fog:** about half the shared density. The rain multiplies it by up to 1.86 (`1 + 2.5·fog + 1.6·rain` in `evaluate`), and the skyline must still show from the grid (5.4). `fogScale` is 1.

```ts
export const SKY: CitySky = {
  fogScale: 1,
  lamp: '#ffb866',   // the default road-pool colour when a lamp zone gives none (9.2)
  keys: [
    { h: 0, zenith: '#0a0a16', horizon: '#3e2d3e', away: '#251f33', ground: '#0c0b12', env: 0.4, fog: '#262230', fogSun: '#2c2636', fogD: 0.0004, cloudLit: '#5a4558', cloudShade: '#18141f', stars: 0.3, bloom: 1.18, tint: '#d6d0ee', sat: 1.12, con: 1.08, lift: 0.012 },
    { h: 4.6, zenith: '#0c0e22', horizon: '#3a3050', away: '#22203c', ground: '#0d0d17', env: 0.42, fog: '#25233a', fogSun: '#2e2a44', fogD: 0.00042, cloudLit: '#4e4460', cloudShade: '#151424', stars: 0.3, bloom: 1.12, tint: '#d2d0f2', sat: 1.08, con: 1.07, lift: 0.012 },
    { h: 5.6, zenith: '#2b3166', horizon: '#d98c8a', away: '#5e5c86', ground: '#2a2532', sun: '#ff9e7e', fog: '#6a6488', fogSun: '#c99098', fogD: 0.0008, cloudLit: '#f0aaa0', cloudShade: '#4c4270', stars: 0.15, lights: 0.75, bloom: 1, tint: '#ffe2e6', sat: 1.08, lift: 0.014 },
    { h: 6.4, zenith: '#4a64a6', horizon: '#f6c29a', away: '#a8aecc', ground: '#3a322e', sun: '#ffc090', sunI: 2.3, fog: '#aeb0c8', fogSun: '#f0c0a0', fogD: 0.0006, cloudLit: '#ffdcc0', cloudShade: '#76699a', lights: 0.35, bloom: 0.85, tint: '#fff0e8', sat: 1.08 },
    { h: 8.5, zenith: '#4a7cc4', horizon: '#e2e6ea', away: '#c0cfe0', ground: '#3a3a38', sun: '#fff2de', sunI: 3.4, env: 0.88, fog: '#c2cdd8', fogSun: '#eae4da', fogD: 0.0004, cloudShade: '#98a2b4', tint: '#fff9f4', sat: 1.03 },
    { h: 12.5, zenith: '#3a72c6', horizon: '#d8e2ec', away: '#b8cce2', ground: '#3c3c3a', sun: '#fff7ec', sunI: 3.8, env: 0.92, fog: '#bccadb', fogSun: '#dde6ee', fogD: 0.00038, cloudShade: '#a0abbd', tint: '#fdfaf7', sat: 1.04, con: 1.09 },
    { h: 16.2, zenith: '#3a68b8', horizon: '#ecd8c0', away: '#b0c2da', ground: '#3c3730', sun: '#ffe2b6', sunI: 3.5, env: 0.86, fog: '#b0bfd2', fogSun: '#e8d2b8', fogD: 0.0004, cloudLit: '#fff0da', cloudShade: '#a198ae', lights: 0.05, bloom: 0.68, tint: '#fff7ee', sat: 1.1, glow: 0.75 },
    { h: 17.9, zenith: '#30589e', horizon: '#ffae62', away: '#a4b0cc', ground: '#2c2824', sun: '#ffbe74', sunI: 3.3, fog: '#9aa6c0', fogSun: '#f2a870', fogD: 0.0004, cloudLit: '#ffcc98', cloudShade: '#76729a', lights: 0.35, bloom: 0.95, tint: '#fff0de', glow: 1.4 },
    { h: 18.9, zenith: '#27397a', horizon: '#ff7c48', away: '#b88cae', ground: '#33262a', sun: '#ff8a4c', env: 0.66, fog: '#93748f', fogSun: '#ff8656', fogD: 0.00042, cloudLit: '#ff9a68', cloudShade: '#523a62', stars: 0.03, lights: 0.7, bloom: 1.12, tint: '#ffe4d6', glow: 1.55 },
    { h: 19.6, zenith: '#161d4a', horizon: '#9a5a78', away: '#2e3266', ground: '#201c2c', env: 0.52, fog: '#363660', fogSun: '#8a4c6c', fogD: 0.0004, exp: 1.2, cloudLit: '#8a5c84', cloudShade: '#252448', stars: 0.15, lights: 1, bloom: 1.18, tint: '#e4dcf4', con: 1.08, glow: 0.9 },
    { h: 20.6, zenith: '#0a0a18', horizon: '#3c2c40', away: '#242034', ground: '#0c0b13', env: 0.42, fog: '#272333', fogSun: '#2e2838', fogD: 0.0004, cloudLit: '#5c4659', cloudShade: '#1a1521', stars: 0.3, bloom: 1.18, tint: '#d6d0ee', sat: 1.12, con: 1.08, lift: 0.012 },
    { h: 24, zenith: '#0a0a16', horizon: '#3e2d3e', away: '#251f33', ground: '#0c0b12', env: 0.4, fog: '#262230', fogSun: '#2c2636', fogD: 0.0004, cloudLit: '#5a4558', cloudShade: '#18141f', stars: 0.3, bloom: 1.18, tint: '#d6d0ee', sat: 1.12, con: 1.08, lift: 0.012 },
  ],
};
```

For reading, here are the same keys with every field. `atmo/tints.ts` derives the tints above from this table by dropping the fields that equal the shared ones.

```ts
const NY_KEYS = [ // full values
  { h: 0,    zenith: '#0a0a16', horizon: '#3e2d3e', away: '#251f33', ground: '#0c0b12', sun: '#8fa6ff', sunI: 0.18, env: 0.4,  fog: '#262230', fogSun: '#2c2636', fogD: 0.0004,  exp: 1.25, cloudLit: '#5a4558', cloudShade: '#18141f', stars: 0.3,  lights: 1,    bloom: 1.18, tint: '#d6d0ee', sat: 1.12, con: 1.08, lift: 0.012, glow: 0.2 },
  { h: 4.6,  zenith: '#0c0e22', horizon: '#3a3050', away: '#22203c', ground: '#0d0d17', sun: '#8fa6ff', sunI: 0.2,  env: 0.42, fog: '#25233a', fogSun: '#2e2a44', fogD: 0.00042, exp: 1.2,  cloudLit: '#4e4460', cloudShade: '#151424', stars: 0.3,  lights: 1,    bloom: 1.12, tint: '#d2d0f2', sat: 1.08, con: 1.07, lift: 0.012, glow: 0.2 },
  { h: 5.6,  zenith: '#2b3166', horizon: '#d98c8a', away: '#5e5c86', ground: '#2a2532', sun: '#ff9e7e', sunI: 0.9,  env: 0.55, fog: '#6a6488', fogSun: '#c99098', fogD: 0.0008,  exp: 1.15, cloudLit: '#f0aaa0', cloudShade: '#4c4270', stars: 0.15, lights: 0.75, bloom: 1.0,  tint: '#ffe2e6', sat: 1.08, con: 1.06, lift: 0.014, glow: 1.0 },
  { h: 6.4,  zenith: '#4a64a6', horizon: '#f6c29a', away: '#a8aecc', ground: '#3a322e', sun: '#ffc090', sunI: 2.3,  env: 0.75, fog: '#aeb0c8', fogSun: '#f0c0a0', fogD: 0.0006,  exp: 1.05, cloudLit: '#ffdcc0', cloudShade: '#76699a', stars: 0,    lights: 0.35, bloom: 0.85, tint: '#fff0e8', sat: 1.08, con: 1.07, lift: 0.006, glow: 1.0 },
  { h: 8.5,  zenith: '#4a7cc4', horizon: '#e2e6ea', away: '#c0cfe0', ground: '#3a3a38', sun: '#fff2de', sunI: 3.4,  env: 0.88, fog: '#c2cdd8', fogSun: '#eae4da', fogD: 0.0004,  exp: 1.0,  cloudLit: '#ffffff', cloudShade: '#98a2b4', stars: 0,    lights: 0,    bloom: 0.6,  tint: '#fff9f4', sat: 1.03, con: 1.08, lift: 0,     glow: 0.5 },
  { h: 12.5, zenith: '#3a72c6', horizon: '#d8e2ec', away: '#b8cce2', ground: '#3c3c3a', sun: '#fff7ec', sunI: 3.8,  env: 0.92, fog: '#bccadb', fogSun: '#dde6ee', fogD: 0.00038, exp: 1.0,  cloudLit: '#ffffff', cloudShade: '#a0abbd', stars: 0,    lights: 0,    bloom: 0.55, tint: '#fdfaf7', sat: 1.04, con: 1.09, lift: 0,     glow: 0.4 },
  { h: 16.2, zenith: '#3a68b8', horizon: '#ecd8c0', away: '#b0c2da', ground: '#3c3730', sun: '#ffe2b6', sunI: 3.5,  env: 0.86, fog: '#b0bfd2', fogSun: '#e8d2b8', fogD: 0.0004,  exp: 1.0,  cloudLit: '#fff0da', cloudShade: '#a198ae', stars: 0,    lights: 0.05, bloom: 0.68, tint: '#fff7ee', sat: 1.1,  con: 1.08, lift: 0,     glow: 0.75 },
  { h: 17.9, zenith: '#30589e', horizon: '#ffae62', away: '#a4b0cc', ground: '#2c2824', sun: '#ffbe74', sunI: 3.3,  env: 0.8,  fog: '#9aa6c0', fogSun: '#f2a870', fogD: 0.0004,  exp: 1.0,  cloudLit: '#ffcc98', cloudShade: '#76729a', stars: 0,    lights: 0.35, bloom: 0.95, tint: '#fff0de', sat: 1.16, con: 1.09, lift: 0,     glow: 1.4 },
  { h: 18.9, zenith: '#27397a', horizon: '#ff7c48', away: '#b88cae', ground: '#33262a', sun: '#ff8a4c', sunI: 2.2,  env: 0.66, fog: '#93748f', fogSun: '#ff8656', fogD: 0.00042, exp: 1.08, cloudLit: '#ff9a68', cloudShade: '#523a62', stars: 0.03, lights: 0.7,  bloom: 1.12, tint: '#ffe4d6', sat: 1.16, con: 1.08, lift: 0.008, glow: 1.55 },
  { h: 19.6, zenith: '#161d4a', horizon: '#9a5a78', away: '#2e3266', ground: '#201c2c', sun: '#ff5a50', sunI: 0.6,  env: 0.52, fog: '#363660', fogSun: '#8a4c6c', fogD: 0.0004,  exp: 1.2,  cloudLit: '#8a5c84', cloudShade: '#252448', stars: 0.15, lights: 1,    bloom: 1.18, tint: '#e4dcf4', sat: 1.14, con: 1.08, lift: 0.01,  glow: 0.9 },
  { h: 20.6, zenith: '#0a0a18', horizon: '#3c2c40', away: '#242034', ground: '#0c0b13', sun: '#8fa6ff', sunI: 0.2,  env: 0.42, fog: '#272333', fogSun: '#2e2838', fogD: 0.0004,  exp: 1.25, cloudLit: '#5c4659', cloudShade: '#1a1521', stars: 0.3,  lights: 1,    bloom: 1.18, tint: '#d6d0ee', sat: 1.12, con: 1.08, lift: 0.012, glow: 0.2 },
  { h: 24,   zenith: '#0a0a16', horizon: '#3e2d3e', away: '#251f33', ground: '#0c0b12', sun: '#8fa6ff', sunI: 0.18, env: 0.4,  fog: '#262230', fogSun: '#2c2636', fogD: 0.0004,  exp: 1.25, cloudLit: '#5a4558', cloudShade: '#18141f', stars: 0.3,  lights: 1,    bloom: 1.18, tint: '#d6d0ee', sat: 1.12, con: 1.08, lift: 0.012, glow: 0.2 },
];
```

**Clouds.**
- Every LAYOUT event sets the cloud through its weather.
- A late-October evening sky is low stratocumulus. With `baseCloud` 0.3 and LAYOUT's cloud 0.75–0.8, the cover is 0.83–0.86, broken in the west for the Arch Sunset.
- The storm palette is in 12.3 (`storm`). The colours in 6.1 use the shared storm palette, which is what the engine does today.

### 5.2 Where the sun and moon stand

Positions come from `atmo/sun.ts`, which uses `tod.ts`'s formula:
- `dayT = (hour − 6.2) / 12.9`, elevation `sin(dayT·π)·0.95` rad, azimuth `dayT·π + sunYaw`;
- the moon is held at 20° or more, with azimuth `mt·π + sunYaw + 0.4`.

The hour runs with route progress, except at the Arch Sunset, which runs on time (5.3).

**Rainlight Run** (19.3 → 20.1, `sunYaw` 0). The race starts just after sunset (the sun sets at 19.1 h), with the afterglow dead ahead down Ropewalk Street. The Aurelian's lanterns are on the axis 2 km away, against the last light.

| Spot | Hour | Sun | Rel | Road heading |
|---|---|---|---|---|
| the grid | 19.30 | −2.7° | +3 | 270 |
| Ropewalk Street | 19.33 | −3.0° | +3 | 270 |
| Ferry Landing sweep | 19.36 | −3.4° | +46 | |
| Wharf Road | 19.38 | −3.7° | +94 | 180 |
| the Quay | 19.51 | −5.4° | +96 | |
| the Jog | 19.57 | −6.2° | +154 | |
| the bascule | 19.61 | −6.8° | −173 | |
| Anchorage Curve | 19.70 | −7.9° | −35 | |
| E anchorage | 19.78 | −8.9° | +9 | |
| E tower | 19.82 | −9.5° | +10 | |
| the crown | 19.87 | −10.1° | +11 | |
| W tower | 19.91 | −10.7° | +11 | |
| the Leap's lip | 19.98 | −11.6° | +5 | |
| the finish | 20.10 | −13.1° | +14 | |

The afterglow is ahead at the start and again across the whole bridge, where the sky's last light sits between the Lumen Gate towers. The moon stands 20° up, about 23° right of the westbound road (bearing about 293°), mostly behind the cloud.

**Night Mail** (20.4 → 20.9): the sun is −16.9° to −23.1°: full night. As the rain eases, the cloud thins to 0.40 at the finish and the moon shows in the gaps.

**Lumen Nights** (21.0 → 22.4) and **Belgian Blocks** (22.4 → 22.9). The moon is 20° up at bearing about 293° throughout:

| Spot | Moon rel |
|---|---|
| the line, heading west | +23 |
| Lantern Avenue | +113 |
| Clock Street | −157 |
| Iron Avenue | +113 |
| Pier Street | −157 |
| River Drive | −67 |
| the Flyover | −42 |
| the Big Left | −31 |
| the Leap's lip | +16 |

On lap 2 the cloud is down to 0.51 on River Drive, and the moon shows in the gaps, 67° to the left over Manhattan, while the three bridges stack up the river ahead.

**Steam at Sunrise** (optional circuit event, 6.0 → 6.9, `sunYaw` −0.05; 6.2):

| Spot | Hour | Sun | Rel |
|---|---|---|---|
| the line | 6.00 | −2.7° | +174 |
| Lantern Avenue | 6.08 | −1.6° | −95 |
| Clock Street | 6.14 | −0.7° | −3 |
| Iron Avenue | 6.29 | +1.2° | −92 |
| Pier Street | 6.40 | +2.7° | 0 |
| River Drive | 6.50 | +4.0° | +91 |
| the Flyover | 6.58 | +5.0° | +117 |
| the Big Left | 6.68 | +6.3° | +130 |
| the Leap's lip | 6.73 | +7.0° | +178 |

The yaw is chosen for one shot. Driving east down Pier Street at 6.40 h, the sun is 2.7° up and dead ahead. It rises over Brooklyn, through the steam column and the Steam Ring, at the end of the street.

### 5.3 The Arch Sunset

For a `sunset` event the hour runs on time: `progress = time / (targets[0] / 1000)` (`race.ts`). LAYOUT gives 18.3 → 19.0 with `sunYaw` 0.07, and wants the sun inside the west tower's arch while the player crosses the bridge.

Measured with the chase camera (7 m back, 2.6 m up) along LAYOUT's first-race timing:

| `targets[0]` | Sun outside the arch | Sun in the arch | Samples in both the arch and the Lumen Gate's gap |
|---|---|---|---|
| 88 s | until 61.2 s | 61.8–67.8 s | 11 of 18 |
| **91 s** | 58.8–61.8 s, behind the tower's top stonework | **62.4–67.8 s** | 10 of 18 |
| 94 s | until 62.4 s | 63.0–67.8 s | 9 of 18 |

**Recommended: `targets[0]` = 91,000.** Anything from 86 to 94 s works.

With 91 s:
- the hour is 18.752 at 58.8 s and 18.803 at 65.4 s;
- the sun is 4.24° up as it enters the arch and 3.69° as it leaves, crossing from 0.45° south of west to 0.13° north of west;
- it sits between the Lumen Gate towers for the whole of 58.8–69 s: in the gate's frame it moves from z 16.1 to −1.8 and from y 115 to 53.

So LAYOUT's "58–69 s" holds. The sun first shows behind the tower's top stonework, then drops into the arch for 5.4 s.

**The light.** CLEARING drops the cloud from 0.55 to 0.2. At 18.80 h the sky is dry with cloud 0.26 (6.1).

With the sun 4° up and dead ahead, three things carry the shot:
- the wet deck turns into a gold road, through the reflection lobe of the sun itself, which the road shader already does through the env map and specular;
- the cables and hangers are back-lit;
- glow 1.55 at 18.9 h blooms round the disc in the arch.

### 5.4 Fog, the far plane and the cloud base

**The height fog** (`shaderChunks.ts`): `1 − exp(−ρ²·d²·mix(0.3, 1.25, exp(−max(y − 2, 0)·0.012)))`, where ρ is the key's `fogD` times the weather factor `1 + 2.5·fog + 1.6·rain`. For RAINLIGHT's start that factor is ×1.86, so the grid's ρ is 0.00076. The shared keys would give 0.00141 there, and the skyline would vanish.

**Street level** (factor 1.25):

| ρ | 50 % fogged at | 90 % at | Where |
|---|---|---|---|
| 0.00045 | 1,655 m | 3,016 m | the dry night after Night Mail and Lumen Nights |
| 0.0005 | 1,489 m | 2,714 m | |
| 0.00056 | 1,330 m | 2,424 m | |
| 0.00065 | 1,146 m | 2,088 m | |
| 0.00084 | 886 m | 1,616 m | |
| 0.0009 | 827 m | 1,508 m | |
| 0.00167 | 446 m | 813 m | |

**What the grid sees** (Rainlight Run, 19.3 h, ρ 0.00076, cloud 0.8), with the shared keys for comparison:

| Landmark | Distance | Fogged (New York) | Fogged (shared keys) |
|---|---|---|---|
| ORBELLA SUGAR | 255 m | 3 % | |
| Granite Bridge, east tower top | 570 m | 11 % | 34 % |
| west tower top | 885 m | 25 % | 63 % |
| Riveter Bridge | 1,290 m | 46 % | 88 % |
| the Lumen Gate | 1,310 m | 37 % | 80 % |
| the Clockworks | 1,760 m | 72 % | |
| Downtown | 1,900 m | 50 % | 91 % |
| the Aurelian's lantern drums | 2,040 m | 54 % | 93 % |
| the Aurelian's spire (380 m) | 2,040 m | 70 %, 37 points of it from the cloud base | 93 % |
| Vela's crown (420 m) | 2,200 m | 94 %, mostly the cloud base | |
| Midtown | 2,480 m | 68 % | 98 % |
| the harbour cranes | 2,500 m | 91 % | |
| Northgate, the statue, the cliffs | 3.2–4 km | 97–100 % | |

**Other views:**
- **From the crown at 19.87 h** (ρ 0.00071): the Lumen Gate 10 %, the Aurelian 41 %, its drums 31 %, Vela 79 %.
- **From Lumen Square** at Lumen Nights' start: the Aurelian 40 %, its drums 9 %, Vela 87 %, ORBELLA 54 %, the cliffs 95 %.
- **From the dawn river at 6.0 h** (Steam at Sunrise): the Aurelian 74 %, Vela 44 %.
- **From the crown at Silver Noon:** the Aurelian 12 %, the statue 71 %, the cliffs 80 %.

**The far plane.** The ρ at which geometry at the far plane is 90 % fogged:

| Far plane | Ground (y ≤ 2) | A 95 m cliff top |
|---|---|---|
| 2,600 m (Low) | 0.000522 | 0.000747 |
| 3,600 m (Medium) | 0.000377 | 0.000539 |
| 4,200 m (High) | 0.000323 | 0.000462 |
| 5,200 m (Ultra) | 0.000261 | 0.000373 |

- **Every rain event clears the Medium floor.**
- **Silver Noon (0.00043) and Arch Sunset (0.00047)** leave the far edge of the water and the cliffs at 10–25 % colour on Low. LANDMARKS' skyline backdrop covers the built skyline (5.7). The water's far edge on Low is the one seam left: see `fogfloor` (12.3).

**The cloud base** (`cloudbase`, 12.3). At night the towers go up into the cloud: the Aurelian's crown and Vela's sail glow inside it, and that is New York in the rain. One fog term, after the height fog:

```ts
// CPU, per frame: from the weather's cloud
const base = 250 + 450 * (1 - cloud);           // m
const k = 0.9 * smoothstep(0.3, 0.8, cloud);
```

```glsl
// fog chunk, after the height fog: uCloudBase = (base, 90 /* depth */, k)
float cf = uCloudBase.z * smoothstep(uCloudBase.x, uCloudBase.x + uCloudBase.y, vWorldPos.y)
         * (1.0 - exp(-fogDepth / 300.0));
fogFactor = 1.0 - (1.0 - fogFactor) * (1.0 - cf);
// the cloud's colour: the fog colour plus the city's light on the cloud (5.5), linear
vec3 cloudCol = fogColor + uSkyglow * 0.10 * uLights * uCloudCover;
```

| Cloud | Base | k | When |
|---|---|---|---|
| 0.80 | 340 m | 0.90 | Rainlight Run's start, Lumen Nights' start |
| 0.75 | 362 m | 0.87 | Rainlight Run's end |
| 0.66 | 402 m | 0.74 | Lumen Nights, lap 1 at the Leap |
| 0.55 | 455 m | 0.44 | Night Mail at the crown; Arch Sunset's start |
| 0.51 | 471 m | 0.34 | Lumen Nights, lap 2 on River Drive |
| 0.40 | 520 m | 0.09 | the rain has passed |
| 0.30 or less | — | 0 | |

At cloud 0.8:
- the Aurelian's top two drums (about 347–364 m) are in the cloud, and the spire and beacon (to 380 m) are lost;
- Vela's top 80 m are in the cloud.

The glow sprites (9.7) on those lights get the CPU's version of `cf`, so they don't vanish: alpha × (1 − 0.6·cf) and size × (1 + 1.5·cf). Each becomes a big soft amber blur in the cloud.

### 5.5 Skyglow (`glow`)

The light of a city in the rain comes back down off the cloud. These are two terms in the sky shader, with `C = #ff8052` (in linear):

```glsl
col += C * 0.16 * pow(1.0 - max(dir.y, 0.0), 6.0) * uLights * (0.5 + 0.5 * uCloudCover); // a warm band round the horizon
col += C * 0.22 * cloudMask * pow(1.0 - max(dir.y, 0.0), 2.0) * uLights * uCloudCover;   // the cloud's lit underside
```

The night keys' plum horizon (`#3e2d3e`) is the fallback.

### 5.6 The night light (`night`)

`sky.ts` today moves the night's directional light onto the moon, with colour (0.55, 0.65, 1.0) and intensity `0.35 + 0.15·stars`, not dimmed by cloud. Under New York's low cloud that is too bright and too blue: a moon shadow on a rainy night looks wrong.

Proposed: `CitySky.night = { colour: '#8ca0e0', intensity: 0.32, cloudDim: 0.75 }`, with intensity × (1 − cloudDim·cloud):
- 0.128 at cloud 0.8 (the rain), so the shadows nearly disappear and the lamps and neon carry the light;
- 0.224 at cloud 0.4, as the night clears.

Without it the shared 0.395 stays, which is acceptable.

### 5.7 The far skyline

`LANDMARKS.md` 2.4 builds the far city as the framework's `skyline` backdrop: one merged mesh with real geometry, its depth pushed into a slab just inside the far plane, holding:
- the far lots;
- Midtown and Downtown Brooklyn;
- the Riveter Bridge and the Northgate Arch;
- the statue, and the cranes and their ship;
- the cliffs' lights.

That replaces LAYOUT's horizon cards. The atmosphere's part:

1. **Fog it at its true distance.** Keep the shared fog chunk (and the cloud base) on its material. The depth push changes only `gl_Position.z`, so the fog still sees the real distance. Do not use the framework's fixed `haze` pair here: a fixed haze can't follow New York's range from rain to a clear noon. The statue is 71 % fogged at Silver Noon and gone in the rain.
2. **Add the west cliffs' and the far shore's crest lines.**
   - The cliffs: 12 segments along x −3,700 to −4,300, at heights 75–95 m.
   - The far shore: 10 segments along z 4,000–4,900.
   - They are about 60 triangles in `diabase` and `autumnWoods`, fogged the same way.

   On Medium and up the terrain's far ring hides them by depth. Where the far plane cuts the terrain (the cliffs are 2.8–4.3 km out), the crest is still there, so the west horizon never ends in a hard line. The cliffs' line of lights sits on these crests.
3. **Its lights** (aviation, necklaces, crane tips, the statue's torch) are glow sprites with their own fog (9.7).

## 6. Palettes by time of day

| Time | Key values | Mood |
|---|---|---|
| **Night** (20.6–4.6) | zenith `#0a0a16`, horizon `#3e2d3e`, fog `#262230`, ground `#0c0b12`; stars 0.3, lights 1, bloom 1.18, sat 1.12 | A low warm-purple sky over near-black brick. All the colour is in the lights: amber lamps, white cobra heads, coloured neon, red tail lights. |
| **Dawn** (5.6–6.4) | horizon `#d98c8a` → `#f6c29a`, zenith `#2b3166` → `#4a64a6`, fog `#6a6488` → `#aeb0c8`; lights 0.75 → 0.35 | Rose and pewter. River mist and steam catch the first light; windows are still lit and the lamps are paling. |
| **Day** (8.5–16.2) | zenith `#4a7cc4` / `#3a72c6`, horizon `#e2e6ea` / `#d8e2ec`, fog `#c2cdd8` / `#bccadb`; sat 1.03–1.04 | A washed, pale autumn blue. Granite, brick and damp asphalt read clean and cool. |
| **Golden hour** (16.2–17.9) | horizon `#ecd8c0` → `#ffae62`, sun `#ffe2b6` → `#ffbe74`; glow 0.75 → 1.4, sat 1.1–1.16 | Low light raking the cross streets. Copper setbacks and water towers are lit gold, and the river is bright. |
| **Dusk** (18.9–19.6) | horizon `#ff7c48` → `#9a5a78`, zenith `#27397a` → `#161d4a`; lights 0.7 → 1 | Orange to violet. The blue hour, when the lit city and the sky balance: the hour of the first race. |

### 6.1 Event recipes

These are the colours each event really shows: New York's keys blended with the event's weather by `evaluate`, with the shared storm palette (the engine as it is). Use them for reference renders and for checking the build. ρ is the fog density after the weather factor.

| Event, moment | Hour | Weather, fog and cloud base | Colours |
|---|---|---|---|
| Rainlight Run, the grid | 19.30 | rain 0.35, cloud 0.8, storm blend k 0.43; ρ 0.00076 (the shared keys: 0.00141); base 340 m (k 0.90) | zenith `#242d53`, horizon `#a46365`, away `#6b5c77`, fog `#595068`, fogSun `#9c5c5d`, cloudLit `#a47578`, cloudShade `#312945`, tint `#e6dee8` |
| Rainlight Run, the bascule | 19.61 | ρ 0.00072 | zenith `#1c2243`, horizon `#85566d`, away `#363b5f`, fog `#363958`, fogSun `#754861`, cloudLit `#7c5e7b`, cloudShade `#21223e`, tint `#dfdcf1` |
| Rainlight Run, the crown | 19.87 | ρ 0.00071; base 356 m | zenith `#1a203f`, horizon `#7d5268`, away `#34395a`, fog `#353754`, fogSun `#6e445c`, cloudLit `#785c77`, cloudShade `#20203a`, tint `#dddaf0` |
| Rainlight Run, the finish | 20.10 | ρ 0.00069; base 363 m | zenith `#171c35`, horizon `#6a495c`, away `#313450`, fog `#31324a`, fogSun `#5c3d51`, cloudLit `#6e566d` |
| Night Mail, the grid | 20.40 | ρ 0.00074 | zenith `#141726`, horizon `#4a3b4a`, away `#2d2f40`, fog `#2c2c3b`, fogSun `#3c313f` |
| Night Mail, the crown | 20.75 | rain 0.11, cloud 0.55; base 455 m | horizon `#3d3343` |
| Night Mail, the finish | 20.90 | dry; cloud 0.40, base 520 m (k 0.09); ρ 0.00045 | horizon `#3d3142`, fog `#292735` |
| Lumen Nights, the start | 21.00 | ρ 0.00074 | zenith `#131620`, horizon `#3d3644`, away `#2c2d3b`, fog `#2a2a36`, fogSun `#2f2d3a`, cloudLit `#594c5b`, cloudShade `#191620`, tint `#d5d3ec` |
| Lumen Nights, lap 1 at the Leap | 21.57 | rain 0.21, cloud 0.66; base 402 m | (between the start and the finish) |
| Lumen Nights, lap 2 on River Drive | 22.09 | rain 0.08, cloud 0.51; base 471 m | |
| Lumen Nights, the finish | 22.40 | cloud 0.4; ρ 0.00045 | horizon `#3e3241` |
| Belgian Blocks | 22.4 → 22.9 | ρ 0.00074 → 0.00069 | horizon `#3e3643`, fog `#2a2a35` |
| Arch Sunset, the start | 18.30 | storm blend k 0.44; ρ 0.00055; base 453 m (k 0.45) | zenith `#314879`, horizon `#ce8d69`, away `#908ea5`, fog `#7f8296`, fogSun `#c48668`, cloudLit `#d4a98e`, cloudShade `#55506e`, tint `#f1e7df` |
| Arch Sunset, in the arch | 18.80 | dry; cloud 0.26, no base; ρ 0.00047 | zenith `#293a74`, horizon `#ec7a52`, away `#ab87a5`, fog `#8a718a`, fogSun `#eb8059`, cloudLit `#ee9770`, cloudShade `#4d395d`, tint `#fae3d8` |
| Arch Sunset, the finish | 18.91 | ρ 0.00046 | horizon `#ef7950`, fog `#8b7089` |
| Steam at Sunrise, the start | 6.00 | ρ 0.0014; lights 0.55; sunI 1.15 | zenith `#3a4b7f`, horizon `#d49e8a`, away `#8084a1`, fog `#86869f`, fogSun `#c99c91`, cloudLit `#e3b8a8`, cloudShade `#5a507b`, tint `#f9e7e7` |
| Steam at Sunrise, Pier Street | 6.41 | ρ 0.0010 | zenith `#465d97`, horizon `#e0b392`, away `#9ba1bc`, fog `#9fa2b7`, fogSun `#d9b095`, cloudLit `#eaccb6` |
| Steam at Sunrise, the end | 6.90 | ρ 0.00074 | zenith `#46619e`, horizon `#e1bba0`, fog `#a4a8bd`, fogSun `#ddb8a0` |
| Silver Noon | 12.0 | `baseCloud` 0.45; ρ 0.00043; lights 0.15 | zenith `#3b6ab4`, horizon `#c7d0da`, away `#aabcd0`, fog `#acbac9`, fogSun `#c9d2d9`, cloudLit `#ebeced`, cloudShade `#8f99aa`, tint `#f7f6f4` |

**How the night events change.**
- **Rainlight Run's grid** has the dusk afterglow in the west: a rose horizon and a violet zenith.
- **By the finish,** the city is lit by its own lamps.
- **The rain-easing events** (Night Mail, Lumen Nights) end clearer:
  - the fog density falls to 0.00045;
  - the cloud base rises to 520 m and fades;
  - the moon comes out.

### 6.2 Two optional events

LAYOUT's five events are all at dusk or at night. These two add a New York morning and a New York day with no new content. They are a proposal (12.1).

```ts
/** Steam at Sunrise: the morning after the rain; river mist burning off, steam everywhere. */
const MORNING_MIST: WeatherKey[] = [
  { t: 0,   wet: 0.5,  rain: 0, cloud: 0.35, fog: 0.4 },
  { t: 0.6, wet: 0.45, rain: 0, cloud: 0.3,  fog: 0.22 },
  { t: 1,   wet: 0.4,  rain: 0, cloud: 0.25, fog: 0.12 },
];
/** Silver Noon: a damp, bright overcast day. */
const SILVER: WeatherKey[] = [{ t: 0, wet: 0.35, rain: 0, cloud: 0.25, fog: 0.05 }];
```

| Event | Type | Route | Sweep | Weather | Notes |
|---|---|---|---|---|---|
| **Steam at Sunrise** | circuit, 1 lap | `ny-lumen` | 6.0 → 6.9, `sunYaw` −0.05, `baseCloud` 0.3 | MORNING_MIST | The sun rises dead ahead down Pier Street, through the Steam Ring (5.2). Mist banks on the river (7.3), steam doubled (7.4). |
| **Silver Noon** | time attack | `ny-rainlight` | 12.0 → 13.0, `baseCloud` 0.45 | SILVER | The city by day under a silver overcast: damp streets, autumn trees, the far skyline clear (the statue is 71 % fogged from the crown). |

## 7. Weather

### 7.1 Rain

**The rain field** is one instanced draw of thin streak quads, two triangles each.

- **The box.** 60 × 36 × 60 m, centred 15 m ahead of the camera, from 6 m below it to 30 m above. Drops wrap round it with `mod`, so the field never runs out.
- **Motion.** Drops fall at 7.5 m/s ±15 % each, plus `W`.
- **Shape.** Each drop is a quad stretched along its velocity relative to the camera. Its length is |v_rel| / 45, clamped to 0.25–1.6 m (a 1/45 s exposure, so at speed they streak towards you). Its width is 0.02 m, but at least 1.2 px.
- **Fade.** Drops fade in over 0.5–2 m from the camera, so there are no streaks across the lens, and fade out over 25–35 m.
- **Count.** N × clamp(rain / 0.35, 0, 1), with N per preset below.
- **Unlit drops:** alpha 0.08, in the fog colour × 1.6, so they show faintly against dark facades.
- **Lit drops** (`uRainLights[16]`, 8 on Low), up to alpha 0.35 in the light's colour. The lights are re-chosen every 0.25 s from the light list:
  - the nearest street lamps, radius 9 m;
  - neon and screens, radius 14 m;
  - the cars' headlight cones, 35 m long, ×1.6.

  Each light brightens the drops within its radius by `colour·(1 − d/r)²`, times a forward-scatter boost `1 + 2·max(0, dot(viewDir, toLight))^8`. So the rain glitters most between you and a light, which is why it shows only where it is lit.
- **How many lights are needed.** Within 60 m of the camera there are at most 19 lights (p95: 16 on the sprint, 18 on the circuit). 16 slots, nearest first, are enough.
- **Shelters** (`uRainShelter[4]`, boxes). No drops fall below a box's top inside it:

  | # | Shelter | x | z | Top |
  |---|---|---|---|---|
  | 1 | the El | −657 to −623 | −1,700 to 1,150 | 10.7 |
  | 2 | the Granite deck over the Quay | 215 to 400 | −12 to 12 | 24 |
  | 3 | the Manhattan approach | −520 to −300 | −12 to 12 | 20 |
  | 4 | the El station | −648 to −632 | −270 to −210 | 18 |

  Iron Avenue under the El is a dry band with rain on both sides: the strongest rain image in the city.
- **Drips** (Medium and up). Near a shelter's edge, 1 drop in 8 becomes a drip: a short, fat streak falling at 4 m/s from the edge line. Drips go on for 20 s after the rain stops, so the end of Night Mail and of Lumen Nights still drips under the El and the bridge.
- **Splash crowns** (High 300, Ultra 500), in the same draw: a 0.15 m crown quad living 0.12 s where a drop lands within 20 m. Medium uses the ripple rings instead (4.2).

Measured by `atmo/rain.ts` at 1,920 × 1,080 with a 60° vertical field of view:

| Preset | Drops (triangles) | On screen | Share of the frame drawn at 0 / 30 / 70 m/s |
|---|---|---|---|
| Low | 1,000 (2k) | about 160 | 0.1 / 0.3 / 0.6 % |
| Medium | 2,400 (4.8k) | 360–410 | 0.3 / 0.6 / 1.4 % |
| High | 4,000 (8k), plus 300 crowns | 620–680 | 0.5 / 1.4 / 3.1 % |
| Ultra | 6,000 (12k), plus 500 crowns | 950–1,000 | 0.6 / 1.8 / 3.8 % |

### 7.2 Clearing, and after the rain

RAIN_EASING and CLEARING take the rain to 0:
- the field's count falls with it;
- drips go on for 20 s;
- the rain rings stop;
- the puddles stay, since `wet` stays at 0.4–0.6.

As the cloud falls below 0.55:
- the cloud base rises and fades (5.4);
- the moon comes out (Night Mail's end, Lumen Nights' lap 2);
- the night light rises from 0.128 to 0.224 (5.6);
- below cloud 0.4 the searchlights go out (9.8).

Steam follows the wetness, not the rain (7.4).

### 7.3 Mist

**River mist at dawn** (Steam at Sunrise only): 6 soft horizontal quads in 1 draw, Medium and up.
- **Placement:**
  - five over the river, 400 × 120 m along its axis at z −800, −450, −100, 250 and 600 (x −120 to 120, clear of the piers);
  - one over the canal, 40 × 160 m, at x 560, z 170–330.
- **Height:** 4–10 m above the water.
- **Look:**
  - a 128² tiling noise scrolled along `W`;
  - alpha `0.35·(1 − sunElevation/8°)`, gone by 8°;
  - the colour moves from the fog colour (away from the sun) to `fogSun` (towards it);
  - edges fade against anything that rises out of the water (alpha × `smoothstep(0, 3, y − ground)`).
- **Cost:** about 12 triangles in all, at low overdraw (one layer, seen at a grazing angle).

On Low, the event's fog (0.4 at the start, ρ 0.0014) carries the mist alone.

### 7.4 Steam

**The steam field** is one instanced draw of camera-facing soft quads.

- **Puffs per emitter:** Low 1 × 16, Medium 12 × 12, High 14 × 16, Ultra 14 × 20.
- **A puff:**
  - rises at 1.2 m/s, leaning with `W`;
  - grows from 0.8 to 4.5 m over a 3.5 s life;
  - has alpha `0.35·(1 − age)`;
  - uses a 64² soft noise sprite that turns slowly.
- **Light:** `#e8ecef` × (the fog colour × 0.6 + the night light), plus:
  - the nearest light within 30 m of the vent, from the light list at load (a lamp, a sign or a signal), × `(1 − d/30)²`;
  - red from a car's tail lights within 8 m, × 0.6·lights, on the CPU per frame;
  - a white-gold flare where a headlight cone points into it (the cone term, 9.8).
- **Weather:** strength × (1 + 0.5·wet), size × (1 + 0.3·fog). Steam at Sunrise doubles it: alpha 0.5, life 5 s.
- **Soft edges.** Puffs fade out within 0.6–3.5 m of the camera, and fade in over their first 0.6 m above the vent, so they meet the road softly without a depth texture.
- **Cars push it.** Puffs within 3 m of a car's path take 0.4 of its velocity for 0.5 s (CPU, at most 280 puffs).

**Emitters:**

| # | Where | Route position | Vent (x, y, z) |
|---|---|---|---|
| 1 | the grid, in the gap between rows 1 and 2 | sprint s 29, lat −2.5 | (530.0, 5.4, −477.5) |
| 2 | Ropewalk, past the line | sprint s 70, lat +3 | (490.0, 5.4, −483.0) |
| 3 | Ropewalk | sprint s 190, lat −3 | (370.0, 5.1, −477.0) |
| 4 | Dock Street | sprint s 1,150, lat +2.5 | (332.4, 5.0, 146.5) |
| 5 | the Jog | sprint s 1,250, lat −2.5 | (431.2, 5.0, 152.4) |
| 6 | the end of the Jog | sprint s 1,330, lat +3 | (480.7, 5.3, 203.2) |
| 7 | Lantern Avenue | circuit s 260, lat +3 | (−1003.0, 5.8, 152.0) |
| 8 | Clock Street, by Cedar Lane | circuit s 610, lat −3 | (−785.9, 5.8, 297.0) |
| 9 | Iron Avenue | circuit s 860, lat +2.5 | (−642.5, 5.5, 416.0) |
| 10 | Iron Avenue | circuit s 990, lat −2.5 | (−637.5, 5.5, 546.0) |
| 11 | Lumen Square | circuit s 2,740, lat +4 | (−826.0, 5.5, −4.0) |
| 12 | Lumen Square, the finish side | circuit s 30, lat −4 | (−910.0, 5.5, 4.0) |
| 13 | **the Steam Ring's column**, from the Steam-Main Plates' trench | circuit s 1,201 | (−521.9, 5.4, 646.6) |
| 14 | the striped steam stack at the street works | its top, wherever the props kit puts it | |

**Notes on the emitters.**
- **#1** sits in the gap between grid rows 1 and 2 (s 34 and 24). `atmo/lights.ts` prints s 31, which is under the back of row 1's cars.
- **#13 is always on, on every preset.** The Steam Ring sits in it, so it is gameplay:
  - it rises at 2.0 m/s with 24 puffs (16 on Low);
  - its alpha drops to 0.18 within 3 m of the ring's centre (−521.9, 9.4, 646.6), so the ring (r 2.5) stays readable;
  - the ring draws after the steam.
- **Medium** drops emitters 3 and 10. **Low** keeps only #13. LAYOUT drops steam on Low; this is the one exception.

**The fireboat's arcs**, in the same draw: three nozzles at (−6, 10, 260), (0, 10, 260) and (6, 10, 260).
- They aim at bearings 300°, 0° and 60°, 55° up, at 18 m/s, and fall under gravity (about 31 m of reach).
- 60 puffs per arc (30 on Low), 0.6 → 3 m over 2.6 s, `#e8f0ff`, lit from below by the floodlights.

**Worst overdraw** (`atmo/rain.ts`), driving through a plume 2.5 m off the lane at 20 m/s:

| Preset | Frame-areas of alpha |
|---|---|
| Low | 1.91 |
| Medium | 1.43 |
| High | 1.91 |
| Ultra | 2.39 |

It lasts a fraction of a second per plume.

### 7.5 Snow and dust

- **Snow:** not for the jam. A "First Snow" event could follow it:
  - the rain field with snow's settings: fall 1.2 m/s, 0.03 m flakes, sway ±0.3 m at 0.5 Hz, no streaking, 1.5 × the count;
  - roofs and the `veg` ground whitened;
  - steam doubled.
- **Dust:** doesn't fit New York in the rain.

## 8. Particles and small life

### 8.1 Tyre spray (`spray`)

Wet tyre spray goes in `tyreFx.ts`'s smoke pool, so it costs no draw.

- **When:** wet > 0.3 and speed > 8 m/s.
- **Rate:** each rear wheel emits `speed / 2.5` puffs per second × the preset's particle density × wet. At 50 m/s and wet 0.7 that is 14 per second per wheel.
- **A puff:**
  - velocity: the car's × 0.55, plus (0, 1.2, 0), ±0.8 m/s;
  - drag 1.6 /s, rise 0.3 m/s;
  - size 0.6 → 3.5 m over a 0.7 s life, alpha 0.12·wet.
- **Colour:** `(0.62, 0.64, 0.68) × max(0.18, sunI/3.5) + 0.06·lamp·lights`.
  - 30 % of the puffs born within 0.5 m of the tail lamps take the tail-light colour × 0.6·lights. That is the red mist behind every car at night.
- **Droplets** (Medium and up): 2 per puff in the sparks pool, alpha 0.25, life 0.4 s.
- **Cap:** at most 400 of the pool's 1,200 particles; the oldest spray goes first. Rivals spray by the same rule, and the cap holds the cost.

The existing spray sound (a 3,500 Hz bandpass bed in `audio.ts`) already matches it.

### 8.2 A car in the river

When a car drops into the river below y 0.6 (LAYOUT section 6 #2):
- 40 spray puffs, `#dfe6ea`, 1 → 5 m over 1.4 s at alpha 0.35, thrown up at 6–9 m/s;
- 80 droplets;
- a foam ring on the water: one quad, radius 2 → 8 m over 3 s, alpha 0.5 → 0;
- the sound in 10.3.

It uses the existing pools, at no extra draw.

### 8.3 Leaves

- **Count:** Low 0, Medium 120, High 300, Ultra 500. They are 0.08 m quads in the litter colours (gold, red, brown).
- **Where:** a 60 m box round the camera, only near trees: Clock Street, River Drive, Pier Street, the Heights' edge and the park.
- **Motion:** they tumble down at 0.6–1.2 m/s and drift with `W`. The airborne count is × (1 − 0.6·wet): wet leaves stick.
- **Cars kick them up.** Above 15 m/s, leaves within 4 m of a car's path jump at 1–3 m/s and swirl in its wake for 1.5 s.

### 8.4 Birds

- **Pigeons, 24.** They roost on Lumen Square's ledges.
  - They take off together at the circuit's start and whenever a car flies the Lumen Ring.
  - They circle the square twice (radius 40 m, 12–25 m up) and land 20 s later.
  - Colour: grey `#6a6e76` with lighter wings `#9aa0a8`. 8 triangles each, flapping at 6 Hz.
- **Gulls, 12.** They fly over the river from 5.6 to 18.5 h, and not in rain over 0.2.
  - They wheel at radius 60–120 m round the ferry and the barges, 15–40 m up, gliding with slow flaps.
  - Colour: white `#e8eaec` with grey backs `#9aa2aa`.

### 8.5 The small-life draw, and umbrellas

- **One draw for leaves and birds:** one instanced mesh of 0.08 m quads and 8-triangle birds, Medium and up. Low has none.
- **Umbrellas, asked of the crowd system** for the start, slip and finish crowds:
  - black `#1a1a1e` (50 %), navy `#1e2a44`, red `#8a1e1e` and yellow `#c8a020`;
  - a few clear plastic ones, `#d8dde2` at alpha 0.5;
  - one in ten tilts or twirls.

## 9. Night lighting

Everything here is driven by `uLights`, the key's `lights` raised by the storm blend: `max(lights, storm·0.6)`, so lamps also burn under a dark noon sky. It is 1 for every LAYOUT event.

The geometry of lamps, signs and towers belongs to the props and landmark kits (`LANDMARKS.md` 6–7). This section sets:
- their light: colours, intensities and animation;
- what that light does to the road, the rain, the steam and the river.

### 9.1 Street lamps (fictional type names)

| Type | Look | Head height | Colour | Where |
|---|---|---|---|---|
| **Crookneck** | a fluted cast-iron post curving over into a teardrop lantern (the generic bishop's-crook shape) | 7.5 m | `#ffab4f`; Clock Street `#ffc27a` | Ropewalk Street, the Terminal Loop, Dock Street and the Jog, Dock Street east, Anchorage Road and Curve, Clock Street |
| **Harbour post** | a short iron post with a frosted globe | 4.2 m | `#ffd29a` | the land side of the Ferry Landing sweep and Wharf Road, the Quay and River Drive; the river side stays dark |
| **Twin-globe** | a cast-iron standard with two globes on a crossbar | 5.5 m | `#ffc98a` | the Brooklyn and Manhattan approaches, the Granite Bridge's deck |
| **Cobra** | a modern cobra-head on a grey steel davit | 9 m | `#e6ebff` | Lantern Avenue, Pier Street, the Leap's detour (the exit ramp, Cannon Street, Lumen Lane) |
| **El bracket** | a lamp on a bracket bolted to the El's columns (x −654 and −626) | 9.5 m | `#ffa64a` | Iron Avenue |
| **Trestle standard** | a lamp on a post on the Flyover's parapet | 7 m above the deck | `#ffa64a` | the Flyover and the Big Left |

- **Placement.** Posts stand at the kerb, lat ±(halfW + 0.6); for the El bracket the column is the post. The lit pool on the road is centred at halfW − 1.5, under the head's overhang.
- **Heads** are emissive class 2 in the props kit, and each has a glow sprite (9.7).
- **Lantern Avenue's** cool cobra pools are warmed by the three marquee washes (9.4).

### 9.2 Lamp pools on the road (`lampZones`)

| Route | Metres | Spacing | Side | Type | Lamps (measured) |
|---|---|---|---|---|---|
| `ny-rainlight` | 0–252 | 32 | both | crookneck | 15 |
| | 252–436 | 30 | −1 (land) | harbour post | 6 |
| | 436–842 | 30 | both | crookneck | 27 |
| | 842–1,056 | 24 | −1 (land) | harbour post | 9 |
| | 1,056–1,384 | 30 | both | crookneck | 21 |
| | 1,436–1,930 | 32 | both | crookneck | 30 |
| | 1,930–3,078 | 28 | both | twin-globe | 81 |
| | 3,078–3,476 | 30 | both | cobra | 26 |
| `ny-lumen` | 136–380 | 36 | both | cobra | 13 |
| | 380–728 | 30 | both | crookneck (`#ffc27a`) | 23 |
| | 728–1,066 | 30 | both | El bracket | 22 |
| | 1,110–1,440 | 34 | −1 (north) | cobra | 10 |
| | 1,440–1,675 | 25 | −1 (land) | harbour post | 9 |
| | 1,689–2,189 | 30 | both | trestle | 33 |
| | 2,189–2,277 | 28 | both | twin-globe | 6 |
| | 2,277–2,675 | 30 | both | cobra | 26 |

- **Totals:** 215 lamps on the sprint and 142 on the circuit.
- **Staggering.** On `both`, the two sides are staggered by half a spacing (Madrid's `stagger`). `atmo/lights.ts` placed them that way.
- **The gaps are deliberate:**
  - the bascule, 1,384–1,436, has its own amber warning lights;
  - Lumen Square, circuit 0–136 and 2,675–2,795, is lit by its screens (9.4, 9.9);
  - the corners at 1,066–1,110 and 1,675–1,689.

**The road shader today** has one lamp term: one-sided, colour (1, 0.62, 0.3), with a global `uLampSpacing` that nothing sets. The framework plans at most 4 zones per route in a uniform array. The sprint needs 8 zones in four colours, so New York proposes **`lampattr`** (12.3): the zones become road vertex attributes, written when the road mesh is built, with no zone limit:
- `aLamp = (spacing, side, offset, streakWeight)`;
- `aLampCol`.

New York sets `streakWeight` to 0, because the reflection batch (9.9) replaces the static streak.

```glsl
// road fragment; vRoad = (lateral, halfW, -, s); vLamp = aLamp; vLampCol = aLampCol
if (vLamp.x > 0.0) {
  float latS = vLamp.y == 0.0 ? abs(vRoad.x) : vRoad.x * vLamp.y;          // towards the lamps' side
  float sideSign = vLamp.y != 0.0 ? vLamp.y : (vRoad.x >= 0.0 ? 1.0 : -1.0);
  float ph = vRoad.w - vLamp.z + (vLamp.y == 0.0 && sideSign < 0.0 ? vLamp.x * 0.5 : 0.0); // stagger
  float lp = mod(ph, vLamp.x) - vLamp.x * 0.5;                              // along the road from the lamp
  float d = latS - (vRoad.y - 1.5);                                         // across, from the pool's centre
  float pool = exp(-lp * lp / 50.0) * exp(-d * d / 22.0);
  float streak = exp(-lp * lp / 300.0) * exp(-d * d / 0.7) * uWet;
  totalEmissiveRadiance += vLampCol * (pool * 0.11 + streak * vLamp.w) * uLights;
}
```

**Fallback: the framework's 4 zones per route.**

| Route | Zone | Spacing | Side | Colour |
|---|---|---|---|---|
| Sprint | 0–1,930 | 30 | both | `#ffab4f` |
| | 1,930–3,078 | 28 | both | `#ffc98a` |
| | 3,078–3,476 | 30 | both | `#e6ebff` |
| Circuit | 136–1,066 | 30 | both | `#ffab4f` |
| | 1,110–1,675 | 30 | −1 | `#ffd29a` |
| | 1,689–2,277 | 30 | both | `#ffa64a` |
| | 2,277–2,675 | 30 | both | `#e6ebff` |

If the zones have no colour field, every pool takes `SKY.lamp` (`#ffb866`).

### 9.3 Windows

`LANDMARKS.md` 2.1 lights the city material's hashed panes at 35 % at dusk and 55 % at night, with offices at 30 % after 22 h. This refines those shares by hour and building class:

| Hour | 18 | 19 | 20 | 21 | 22 | 23 | 0 | 5 | 6 |
|---|---|---|---|---|---|---|---|---|---|
| Offices and towers | 0.75 | 0.70 | 0.55 | 0.45 | 0.35 | 0.30 | 0.25 | 0.15 | 0.20 |
| Homes (brownstones, lofts, the Heights) | 0.35 | 0.55 | 0.65 | 0.65 | 0.55 | 0.40 | 0.25 | 0.08 | 0.15 |

- **Interpolation.** The shares are linear between those hours. By day they are 0.05 for homes and 0.10 for offices. A uniform `uLitFrac` (offices, homes) is set from the hour every frame.
- **Switching.** A pane is lit when its random threshold, from the facade atlas's random channel, is under the share. As the hour moves, windows switch on and off one at a time and never flicker together.
- **Offices:** `#cfe0ff` (60 %) or `#ffd9a0` (40 %), emissive 1.6.
- **Homes:**
  - `#ffc884` (70 %);
  - `#ffe6c0` (22 %);
  - television blue `#8fb4ff` (8 %), whose brightness wobbles ±15 % at 2–5 Hz per window.

  Emissive 1.2.
- All × `uLights`.

### 9.4 Neon and screens

All brand names are fictional (LAYOUT section 8). LANDMARKS draws the sign faces, lettering and screens; the atmosphere sets their light. These are the 23 fixed sources in `atmo/lights.ts`:

| Source | (x, y, z) | Colour |
|---|---|---|
| ORBELLA SUGAR, the roof sign facing west over the river | (296, 40, −580) | `#ff3b30` |
| NIGHTJAR NOODLES, the Jog's corner | (360, 12, 166) | `#39f5e0` |
| LUME FERRIES, the terminal | (340, 14, −215) | `#9fd4ff` |
| CORNICHE CRUISES, Wharf Road | (285, 9, −395) | `#4aa8ff` |
| GREYWATER COFFEE, Clock Street | (−760, 6, 278) | `#ffb347` |
| HALVARD OUTFITTERS, Iron Avenue | (−618, 6, 520) | `#5bff8a` |
| GELATERIA LUME, Lantern Avenue | (−985, 6, 220) | `#ff9ad5` |
| GLIMMERWICK, Lantern Avenue | (−1018, 9, 300) | `#ffcf5a` |
| RADIO SOLMARA 98.4, roof | (−1040, 58, 160) | `#ff6a3a` |
| Marquee: THE TIN LIGHTHOUSE | (−1016, 6, 180) | `#ffe2a0` |
| Marquee: MOONLIGHT ON PIER 9 | (−982, 6, 250) | `#ffe2a0` |
| Marquee: SEVEN BELLS | (−1016, 6, 330) | `#ffe2a0` |
| Screen: SOLMARA FIZZ, Lumen Square north | (−910, 40, −76) | `#b6ff3a` |
| Screen: TIDEGRIP, Lumen Square south | (−900, 40, 76) | `#ffd23a` |
| Screen: DRIFTWING GP, the north Lumen Gate tower | (−690, 60, −24) | `#33e1ff` |
| Screen: the leaderboard, the south Lumen Gate tower | (−690, 60, 24) | `#ffffff` |
| Screen: Lumen Square north-east | (−800, 35, −80) | `#ff5fa8` |
| Screen: Lumen Square south-east | (−790, 35, 80) | `#7a8cff` |
| IRON AV LINE, the El station | (−640, 13, −240) | `#ffd05a` |
| The Courthouse's floodlights | (−440, 4, 125) | `#ffe6c0` |
| The Clockworks' four faces | (−1035, 55, 335) | `#fff4d6` |
| The bascule's warning lights | (536, 4, 200) | `#ffb020` |
| The steam works' lamps | (−505, 6, 660) | `#ffb020` |

A screen's colour is the light it throws on the rain, the steam and the road. The ad itself is the screen texture.

- **Emissive.**
  - Neon tubes: 3.0 × `uLights`. In Lumen Square it is `max(uLights, 0.35)`, as LANDMARKS 7 says, so the square glows even in the day's rain.
  - Marquee bulbs: 2.4.
  - Screens: 1.6, always on.
- **Animation**, in the neon shader, from `uTime` and a per-vertex `aSign` = (sign id, letter index). No draws.
  - Steady by default: real neon rarely blinks.
  - One sign in ten flickers. NIGHTJAR's J drops out for 60–120 ms every 2–9 s (seeded).
  - The marquees' bulbs chase in 3 phases at 6 Hz.
  - ORBELLA runs a 12 s cycle: all on for 8 s, off for 0.5 s, then the letters come on one by one over 3.5 s.
  - The koi flips its 6 frames at 4 fps. The screens run at 15 fps (30 on High, a still frame on Low), as LANDMARKS has them.
- **Rain spreads neon.** Each sign's halo sprite (9.7) is scaled by (1 + 0.6·fog + 0.8·rain). New York's bloom strength is × (1 + 0.25·rain).
- **Generic words** for the facade atlas's small shop signs, with no brands: OPEN, HOTEL, DINER, BAR, PIZZA, DELI, LAUNDRY, PARKING, ROOMS, 24 HRS, BOOKS, JAZZ, CAFE, NOODLES.

### 9.5 Towers, bridges and aviation lights

- **The Aurelian** (LANDMARKS 3.2): emissive lantern drums from 320 to 364 m, floodlit setbacks, a beacon at 380 m. The atmosphere adds:
  - a glow sprite per drum, amber `#ffb35a`, 18 m across at the lowest drum and 9 m at the top;
  - a 6 m `#fff4e0` sprite on the beacon.

  They take the cloud-base factor instead of the fog (5.4), so in the rain the crown is a soft amber glow in the cloud.
- **Vela:** the sail and seams are emissive (LANDMARKS 3.3). No sprites: it is a surface, and the cloud base fogs it.
- **The Granite Bridge:**
  - **The necklace:** a bulb every 6 m along both main cables, about 246 bulbs (every 12 m on Low). Warm `#fff1c8`, as 0.9 m glow sprites.
  - **The towers:** their lanterns (LANDMARKS 3.1) and floodlights on the river faces.
- **The Riveter Bridge:** a necklace every 10 m, in cool `#cfe0ff`.
- **The Northgate Arch:** its red-lit ribs (LANDMARKS).
- **Aviation lights,** red `#ff2a1a`:
  - **flashing** at 0.5 Hz (30 a minute, 0.5 s on, the real rate for medium-intensity red lights), with a phase per tower: the Aurelian's spire, Vela, the Lumen Gate towers and the Riveter's towers;
  - **steady** on the lower structures: the Granite towers and the harbour cranes' jib tips;
  - **40 random blinkers** (20 on Low) on Midtown's and Downtown's roofs in the skyline backdrop, 0.5 Hz with random phases.

  LANDMARKS 7 blinks all of them at 1 Hz; 12.1 proposes this split.
- **The harbour statue's torch:** a gold glow `#ffd27a`, a 2 m core and a 14 m halo. It shows only when the fog allows: 71 % fogged at Silver Noon, gone in the rain.

### 9.6 Signals, cabs and the El

- **Traffic signals** at (−850, 290), (−830, 310), (−668, 290), (−612, 640), (−960, 140), (−1000, 285), (−282, 640), (312, −470), (420, 150) and (560, 190), 5.5 m up.
  - Colours: green `#32e68c`, amber `#ffb020`, red `#ff3326`.
  - The cycle is 20 s green, 3 s amber and 23 s red, phased so that cross streets are opposite.
  - **Cedar Lane always shows red to the cabs:** they are the tow-truck ramp's audience (LAYOUT 2.4).
- **The cabs,** at x −840, z 268–283 and 318–333:
  - tail lights `#ff2a1a`, doubled as brake lights while they wait at the red;
  - the TAXI roof light `#fff3b0`;
  - headlights `#fff4e0`.

  These are glow sprites, and streaks on the wet road (9.9).
- **The El train** (LAYOUT section 6 #8):
  - lit windows `#fff0d0` at 1.4 (off on Low), headlights `#fff8e8`, tail lights `#ff2a1a`;
  - **third-rail flashes:** a blue-white `#b8d8ff` flash under the train for 80 ms, every 3–8 s (seeded). Each is a 6 m glow sprite, 20 sparks in the sparks pool and a crackle (10.3), plus a brief point light on High (9.10).

### 9.7 Glow sprites

The glow sprites are one instanced additive draw of 64² radial sprites. It is the same draw that `LANDMARKS.md` 2.3 counts: lamp halos, lanterns, aviation lights, necklace bulbs and window sparkle.

- **Count:** about 920 sprites, and about 650 on Low (half the necklace bulbs, half the blinkers).
- **Per instance:** position, colour, size, HDR intensity 2–4, blink frequency and phase, and a no-fog flag.
- **Size.** A lamp head's sprite is 0.9 m, clamped to at least 2 px and at most 60 px on screen. Far lamps stay points of light, and near ones never fill the screen.
- **Fog.** By default a sprite is fogged at its true distance, like geometry, and grows by (1 + 0.6·fog + 0.8·rain): rain spreads the halos. Sprites high on the towers take the no-fog flag and the cloud factor (5.4) instead.
- **Shape.** Sign halos are ellipses stretched to the sign's shape.
- **Also here:** the searchlights' 25 m spots on the cloud base (9.8).
- **Off** when `uLights` < 0.05.

### 9.8 Headlights and searchlights (the beams draw)

This is one additive draw, on Medium and up, of about 260 triangles.

- **The searchlights.** Two, in Lumen Square at (−900, 6, −60) and (−900, 6, 60).
  - They sweep figure-eights of 14 s and 17 s, up to 35° from vertical.
  - Each is a cone from 0.6 m across at the lamp to 9 m at the cloud base, fading with height.
  - Colour: `#dfe8ff` × 0.05 × (0.3 + 1.5·rain + 2·fog). A beam shows only in moist air.
  - They burn only when the cloud is 0.4 or more.
  - Where a beam meets the cloud base, a 25 m soft spot (a glow sprite) slides over the cloud.
- **Headlight cones.** The 8 nearest cars, 2 cones each: 28 m long, half-angle 14°, `#fff4e0` × (0.15·rain + 0.25·fog + 0.03). These are visible shafts in the rain, updated every frame.

The `headlights` proposal (12.3) adds the matching pools of light on the road.

### 9.9 Reflection streaks on the wet road and the river

This is one additive draw, and it makes the black-mirror look. For each bright source, a quad lies on the wet surface along the line from the viewer to the light. Its fragment shader evaluates the true specular lobe, so the quad only has to be big enough.

**Per instance:** the light's position P, its colour, a gain S for its kind, a surface point g with its normal, and the source's width s.

**The quad.** It runs along the surface from the viewer's foot towards the light's foot. Take the viewer at height he above the surface, the light at hl, and D the horizontal distance between them:
- θm = atan((he + hl)/D) is the mirror angle, and θc = θm + 2·atan(2α) (the lobe is cut at tan δ = 2α, 1.8 % of its peak);
- if θc ≥ 90°, the span is the whole of 0 … D;
- otherwise it runs from x_near = he / tan θc to x_far = D − hl / tan θc;
- the quad is a trapezoid, with half-width 2α·he + s/2 at the near end and 2α·hl + s/2 at the far end.

`atmo/streaks.ts` checks this bound against brute force in 3,024 cases. It is never short (the worst miss is 0.000 m). On average the quad is 7.2 times as long as the lit part, mostly in cases where the lit part is short. The 60 m cap bounds that waste.

Example: α 0.12, he 2.6, hl 7, D 60.
- The lit part runs from 3.8 to 47.9 m, with the mirror point at 16.3 m.
- The half-widths are 0.70 m at the near end, 0.91 m at the mirror point and 1.44 m at the far end.

**Fragment:** the true lobe `exp(−tan²δ/α²)`, from the half vector of the eye and P at that fragment.

**On the road:** `colour·S·wet·[(1 − p)·0.30·lobe(α 0.12) + p·1.4·lobe(α 0.025)]`, where p is the road's own puddle mask (the same noise).
- That gives wide, soft streaks on wet asphalt and sharp mirror lines in the puddles.
- They fade over 220 m.

**On the water:** α 0.08, with the wobble and the dashes (4.3). They fade over 900 m.

**Placement.** Quads are lifted 0.04–0.06 m along the normal, with `polygonOffset`. Their length is capped at 60 m on the road and 500 m on the water.

**Selection.** Every 0.25 s, the batch takes the strongest sources by S·luminance / distance²:
- within 220 m (road) or 900 m (water);
- within ±75° of the view.

Car lights are instances updated every frame: each car's tail pair and headlight pair.

**Gains S:**

| Source | S |
|---|---|
| street lamps | 1 |
| neon | 1.6 |
| screens (with their width as s) | 1.2 |
| signals | 1.2 |
| tail lights | 0.9 (brake 1.8) |
| headlights | 2.5 |
| taxi roof lights | 0.6 |

**Instances (road + water):**

| Preset | Instances | Triangles |
|---|---|---|
| Low | 48 + 32 | 608 |
| Medium | 96 + 64 | 1,216 |
| High | 128 + 96 | 1,792 |
| Ultra | 160 + 128 | 2,368 |

A road quad is 2 triangles; a water strip is 16, so it can bend with the wobble. On the road, the sources in reach are a median of 18 (sprint) and 16 (circuit), p95 39–40, and at most 52. Medium's 96 covers p95, plus 8 cars × 4 lights.

### 9.10 Dynamic lights (`dynlights`, a proposal)

Two real point lights, without shadows, go each frame to the two strongest emitters within 40 m of the camera: a big neon sign, a Lumen Square screen, a third-rail flash. Cars and puddles then pick up their colour.

- Radius 25 m, decay 2, intensity from the source.
- The count is constant (2), so shaders compile once.
- They are off on Low.

Without them, the cars take their light from the env map and the lamp pools.

## 10. Soundscape

Everything here is synthesized live in `audio.ts`, from the parts it already has:
- `NoiseBed`: the shared 2 s pink-noise buffer through one filter and one gain;
- oscillators;
- five tiny buffers rendered in code when the audio starts (a plink, a clack, a thump, a crackle and a wing clap, under 30 kB together).

Baked files are optional (10.4). Levels are linear gains in `audio.ts`'s own units. For scale, the car's speed wind peaks at 0.22, the shared rain bed is `0.16·rain`, and the coast's surf runs 0.03–0.07.

Every new node feeds `ambGain` (beds) or `sfxGain` (one-shots), so the master volume, the mute switch and pause cover it. Random timings come from a generator seeded with the event id and the race clock, not `Math.random`, so a replay hears the same city (10.5).

### 10.1 Places

`city.audio.place(routeId, s)` returns one of five places. Synthesized beds move to their new levels with a 0.5 s time constant, the same as the baked streams' `fade()`, so a boundary never clicks.

| Route | s (m) | Place | What it is |
|---|---|---|---|
| Sprint | 0–252 | `street` | Ropewalk's brick canyon and the grid |
| | 252–1,026 | `river` | the Ferry Landing sweep, Wharf Road, the slip (glide or Terminal Loop), the Quay |
| | 1,026–1,930 | `street` | the Belgian Block Bends, the canal, Dock Street, Anchorage Road and Curve |
| | 1,930–3,078 | `bridge` | the arches, the Granite Bridge, the Manhattan approach |
| | 3,078–3,476 | `street` | the Leap's detour (the glide over it plays `amb_glide`, as today) |
| | 3,476–end | `square` | Lumen Square, the finish and the run-off |
| Circuit | 0–136 | `square` | |
| | 136–740 | `street` | Lantern Avenue, Clock Street, the Cedar Lane flight |
| | 740–1,098 | `el` | Iron Avenue under the El's deck (measured) |
| | 1,098–1,440 | `street` | Pier Street and the steam works |
| | 1,440–1,689 | `river` | River Drive |
| | 1,689–2,277 | `bridge` | the Flyover's steel trestle, the Big Left, the Manhattan approach |
| | 2,277–2,675 | `street` | the Leap's detour |
| | 2,675–end | `square` | |

Three passes under a deck are too short to switch beds, so they get the echo instead (10.3):
- under the El on Cannon Street: sprint 3,260–3,292 and circuit 2,459–2,491;
- the Quay under the Granite deck: sprint 932–954.

`atmo/sound.ts` measured every window in this section.

### 10.2 The beds by place

Linear gains, into `ambGain`:

| Layer | Made from | `street` | `square` | `el` | `river` | `bridge` |
|---|---|---|---|---|---|---|
| Rain | the shared bed, lowpass 5,200 Hz, `0.16·rain` | ×1 | ×1 | ×0.35 under the deck | ×1 | ×1, lowpass 7,000 Hz |
| City hum | NoiseBed, lowpass 120 Hz, Q 0.5 | 0.05 | 0.05 | 0.06 | 0.03 | 0.03 |
| Wet traffic hiss | NoiseBed, bandpass 2,200 Hz, Q 0.6 | 0.025·wet | 0.025·wet | 0.02·wet | 0.012·wet | 0.012·wet |
| Lapping | the `surf` bed: `weight·(0.05 + 0.07·swell)`, lowpass 300–600 Hz | 0 | 0 | 0 | 0.35 | 0.1 |
| Wind in the cables | the `pines` bed: `weight·(0.02 + 0.05·gust)`, bandpass 600–1,100 Hz | 0 | 0 | 0 | 0.3 | 0.6 |
| Horns, sirens, drips (10.3) | | all three | all three | all three | sirens | sirens |
| Echo (10.3) | | 90 ms | 90 ms | 35 ms | off | off |

- **Rain under a shelter.** Inside any of the four shelter boxes (7.1), the rain bed drops to ×0.35 (−9 dB) and its lowpass to 2,500 Hz, over 0.3 s. The rain is outside now.
- **Rain on the bridge** opens its lowpass to 7,000 Hz: rain on steel in the open air.
- **Wet traffic hiss** is the whole city's tyres on wet streets, a block away.
  - It swells by `0.6 + 0.4·sin(2π·0.21t)·sin(2π·0.13t + 1)`, like cars passing out of sight.
  - It follows `wet`, not `rain`, so it stays after the rain stops.
- **The car's own speed wind** (the `wind` bed) is unchanged. The cable wind is quiet under it, and shows at lower speeds and on the Flyover's drifts.
- **Crowds.** The shared `amb_crowd` stays at the start and finish crowds (`crowd`). In rain over 0.1, a NoiseBed (bandpass 1,800 Hz, Q 1.2) at `0.02·crowd·rain/0.35` adds rain drumming on their umbrellas.

### 10.3 One-shots and spots

**Positioning.** Every positioned sound gets:
- a `StereoPannerNode` from its bearing, as the rivals' pan does in `audio.ts`;
- a gain of `1/(1 + d/r0)` times its level;
- a lowpass falling with distance, `20,000·exp(−d/400)` Hz but never below 1,200 Hz;
- a start delayed by d/343 s.

| Sound | Made from | Level | Where and when |
|---|---|---|---|
| **Car horns** | two square waves, 400 + 500 Hz, through bandpass 900 Hz (Q 0.7). 0.25–0.9 s, or a double tap of 2 × 0.15 s | 0.03, r0 60 m, from 60–250 m away | `street`, `square`, `el`: every 6–20 s, or 15–40 s after 22 h. Not in the race's first 5 s |
| **The Cedar Lane cabs** | the same horns, 0.2–0.6 s, from 2 or 3 cabs, 0.1–0.6 s apart | 0.07, r0 25 m | circuit, each lap at s 530–580: the tow-ramp flight over their queues at (−840, 275) and (−840, 325). Their closest pass is 25 m at s 556 |
| **Sirens** | a triangle wave through lowpass 1,800 Hz. Wail: `650·2^(0.5 − 0.5·cos(2πt/4))` Hz, so 650 ↔ 1,300 Hz in 4 s. Yelp: the same with a 0.3 s period. 6–10 s long, in over 1.5 s and out over 2 s | 0.025 | everywhere, every 40–90 s, from a random bearing 300–800 m away. Never in the race's first 20 s |
| **Drips** | the 40 ms plink: a 2,400 Hz sine with a 1.3× pitch blip over 8 ms and a 30 ms decay, played at rate 0.7–1.4 | 0.008–0.02, random pan ±0.7 | `street`, `square`, `el`: `rain·10` a second. 8 a second within 3 m of a shelter's edge. Half rate for 20 s after the rain stops, like the drips of 7.1 |
| **Steam hiss** | one NoiseBed, bandpass 4,500 Hz (Q 0.7), wobbling ±20 % at 0.2 Hz, following the nearest vent | `0.05·(1 − d/25)²`. For #13, the Steam Ring's column: 0.09, plus a NoiseBed lowpass 250 Hz at 0.04 for its roar | within 25 m of a vent (7.4) that the preset draws, so Low hears only #13. Sprint 6–94 (the grid's vent, then #2), 166–214, 1,126–1,354 (the Bends), 3,518–3,566 and 3,602–3,650. Circuit 6–54, 236–284, 586–634, 836–884, 966–1,014, 1,176–1,224 (the Steam Ring) and 2,717–2,765 |
| **Expansion joints** | a 60 ms thump (noise, lowpass 300 Hz) at `0.25·smoothstep(5, 30, speed)`, plus a 900 Hz ring decaying over 120 ms at 0.04. Front axle, then the rear 2.7/speed s later | as made | the Granite Bridge's four joints: sprint 2,158, 2,344, 2,774 and 2,858 (x 400, 215, −215 and −300). The Flyover's bents every 18 m, circuit 1,709–2,159 (26 joints), at half level: a steady da-dum through the drift |
| **The bascule's bell** | strikes at 1.5 a second, each three sines, 1,250, 2,600 and 3,700 Hz (1 : 0.5 : 0.25), decaying over 0.5 s | 0.06, r0 15 m | within 120 m of (536, 4, 200): sprint 1,246–1,504 |
| **The bascule's deck** | the steel leaf singing under the tyres: a NoiseBed, bandpass `160 + 3.5·speed` Hz, Q 5 | `0.1·smoothstep(5, 25, speed)` | on the leaf, sprint 1,388–1,430 |
| **The ferry's horn** | sawtooth 98 + 147 + 196 Hz (1 : 0.6 : 0.3) through lowpass 700 Hz. 2.4 s: attack 0.08 s, release 0.6 s | 0.08, r0 40 m | sprint, once a race: the first time the player comes within 140 m of the ferry (303, 8, −215). That happens at s 416, 20 m before the slip lip, so the horn arrives as the car launches over the slip |
| **Gulls** | a sine falling 1,800 → 1,100 Hz over 0.35 s, with a 6 Hz vibrato of ±40 Hz. Calls come in twos to fours, 0.25 s apart | 0.015 | `river` and `bridge`, every 4–12 s, only while the gulls fly (8.4: 5.6–18.5 h, rain under 0.2) |
| **Pigeons taking off** | 24 wing claps (12 ms noise bursts, bandpass 1,500 Hz) spread over 1.2 s | 0.03, r0 20 m from the roost | with the pigeons (8.4): the circuit's start, and each car through the Lumen Ring |
| **Lumen Square's bass** | a kick every 0.5 s (120 bpm): a sine falling 110 → 50 Hz over 60 ms, with a 0.25 s decay, through lowpass 150 Hz. No melody | `0.02·(1 − d/120)²·(0.4 + 0.6·lights)` from the screens' centre (−850, 6, 0) | sprint 3,422–end; circuit 0–88 and 2,621–end |
| **Neon buzz** | a 120 Hz sawtooth through bandpass 360 Hz, Q 2 | `0.012·(1 − d/15)²·lights`, from the nearest of the 23 sources (9.4) | within 15 m of a sign. NIGHTJAR's J gates it with the shader's own seeded dropout |
| **The El train** | rumble: a NoiseBed, lowpass `180 + 400·(1 − d/300)` Hz. Clacks: as each truck of each car crosses the rail joint nearest the listener (every 15 m), two 15 ms bursts of noise, bandpass 2,200 Hz (Q 1.5), 0.12 s apart | rumble `0.18/(1 + d/25)`; clacks `0.06/(1 + d/20)` | the train within 300 m (rumble) or 80 m (clacks), wherever the player is: under it on Iron Avenue, or above it on the Leap's flight |
| **Third-rail flashes** | 80 ms of noise, highpass 3,000 Hz, chopped on and off every 1–3 ms | `0.05·(1 − d/80)²` | each flash (9.6) |
| **A car in the river** | a 0.15 s plunge (noise, lowpass 800 Hz) at 0.35. Then 1.2 s of droplets (the plink at rate 1.5–2.5, 30 a second, dying away) at 0.12 | as made | 8.2 |
| **Echo** | one `DelayNode` on a send from the player's engine voice and the `tyre` and `spray` beds, with a lowpass 3,000 Hz in its loop | see below | the wet level moves over 0.25 s |

**Echo settings** (delay, feedback, wet):

| Where | Delay | Feedback | Wet |
|---|---|---|---|
| `street`: the facades on both sides | 90 ms | 0.15 | 0.08 |
| `square` | 90 ms | 0.15 | 0.06 |
| `el`, and the Cannon Street passes | 35 ms | 0.45 | 0.28 |
| under the Granite deck at the Quay (sprint 932–954) | 110 ms | 0.3 | 0.2 |
| `river` and `bridge` | off | | |

The fireboat (0, 0, 260) stays silent: it is 262 m from the road at its closest (the bridge's crown) and 303 m on the circuit.

### 10.4 Baked files (optional)

These would be made offline with `scripts/gen-sfx.ts` and its `Sound` format. Nothing is fetched or generated at run time.

```ts
{ id: 'amb_ny_street', seconds: 20, loop: true, use: 'New York streets, the El and Lumen Square',
  prompt: 'Rainy city street at dusk between tall brick and stone buildings: light rain, water running in the gutters and dripping from fire escapes, tyres hissing on wet asphalt a block away, a distant car horn, the low hum of a big city echoing between the facades. No music, no voices, no thunder.' },
{ id: 'amb_ny_river', seconds: 20, loop: true, use: 'New York riverside and bridges',
  prompt: 'A wide city river at dusk in light rain: water lapping against a stone quay and wooden pilings, rain on the water, a soft breeze, distant traffic humming across a big suspension bridge, a tugboat idling far away. No music, no voices, no thunder.' },
{ id: 'amb_ny_night', seconds: 20, loop: true, use: 'New York after dark (in place of amb_night)',
  prompt: 'A big city late at night after rain: a far-off elevated train rumbling, faint distant traffic, a siren fading far away, water dripping from ledges, the quiet hum of the city. Calm and spacious. No music, no voices, no crickets, no thunder.' },
{ id: 'amb_ny_rain', seconds: 20, loop: true, use: 'New York rain (in place of amb_rain)',
  prompt: 'Light steady rain on a city street at night: drops on wet asphalt and parked car roofs, gutters trickling, rain tapping on metal awnings and umbrellas. No thunder, no music, no voices.' },
{ id: 'sfx_ny_el_pass', seconds: 9, use: 'the El train passing overhead',
  prompt: 'An elevated train passing directly overhead on a riveted steel viaduct: a rising rumble, rhythmic wheel clacks over rail joints, a short metallic squeal, then fading away. No horn, no voices.' },
```

- **Why New York has its own.** The shared `amb_night` is crickets and surf, and the shared `amb_rain` has thunder. Neither fits a city in light rain.
- **Size.** At gen-sfx's 128 kbps, 4 × 320 kB + 144 kB is about 1.4 MB. They stream through media elements after the first frame, as `loadBaked` does today, so they cost nothing of the 40 MB first-frame budget.
- **Mixing.** When a baked bed plays, the synthesized layers it covers drop to a quarter, by the existing `baked ? 0.25 : 1` rule:
  - `amb_ny_street` covers the hum and the wet hiss;
  - `amb_ny_river` covers the lapping and the cable wind;
  - `amb_ny_rain` drops the rain bed to 0.05, as `amb_rain` does today.
- **The El.** `sfx_ny_el_pass` replaces the synthesized rumble and clacks for a pass within 40 m. It starts 4.5 s before the train's closest approach, so its peak lands there.
- **Music** is the shared race music. Nothing here changes it.

### 10.5 Silent in tests

- **Nothing plays before `AudioEngine.unlock()`,** which runs from the Drive click. Every new node hangs off `ambGain` or `sfxGain`, so the master gain, `muted` and pause silence it.
- **No `<audio>` elements and no second `AudioContext`.** The optional streams go through the existing loader and its gains.
- **The playtest is unchanged.** It already launches Chromium with `--mute-audio` and `--autoplay-policy=user-gesture-required` (`scripts/playtest.mjs`). A test that needs the graph can count its nodes with the master gain at 0.
- **Deterministic.** Horns, sirens, drips, gull calls and the bell use the seeded generator, so a replay or a test run hears the same city.

**Cost.**
- 7 more NoiseBeds: the hum, the wet hiss, the umbrellas, the steam hiss and roar, the bascule's deck and the El's rumble.
- 2 long-lived oscillators: the siren and the neon buzz.
- Short-lived oscillators for horns, bells, kicks and calls: at most about 12 at once.
- The five code-made buffers (under 30 kB) and one delay.

That is well under 1 % of a laptop core, with no files needed.

## 11. Cost by quality preset

| Item | Low | Medium | High | Ultra |
|---|---|---|---|---|
| **Trees** (3.3): calls mean / max; triangles mean / max | 1.9 / 9; 1.0k / 7.2k | 3.9 / 11; 2.6k / 14.3k | 5.8 / 17; 4.5k / 18.7k | 7.7 / 24; 5.8k / 18.7k |
| **Rain** (7.1), 1 draw | 1,000 drops (2k triangles) | 2,400 (4.8k) | 4,000 + 300 crowns (8.6k) | 6,000 + 500 crowns (13k) |
| **Steam** (7.4), 1 draw: puffs (triangles) | 106: #13 only (16), the fireboat's arcs 3 × 30 (0.2k) | 336: 12 vents (#13 at 24, the rest 12), arcs 180 (0.7k) | 412: 13 vents at 16 and #13 at 24, arcs 180 (0.8k) | 464: 13 vents at 20 and #13 at 24, arcs 180 (0.9k) |
| **Reflection streaks** (9.9, 4.3), 1 draw: road + water | 48 + 32 (608 triangles) | 96 + 64 (1,216) | 128 + 96 (1,792) | 160 + 128 (2,368) |
| **Glow sprites** (9.7), 1 draw counted by LANDMARKS | about 650 | about 920 | about 920 | about 920 |
| **Beams** (9.8), 1 draw, 260 triangles | off | on | on | on |
| **Small life** (8.3–8.4), 1 draw | off | 24 pigeons, 12 gulls, 120 leaves (0.5k triangles) | 300 leaves (0.9k) | 500 leaves (1.3k) |
| **Mist** (7.3), 1 draw, 12 triangles, Steam at Sunrise only | off | on | on | on |
| **Spray** (8.1), in `tyreFx`'s pool | at most 400 particles, × the preset's density | | | |
| **Ripples** (4.2), in the road and water shaders | off | on | on | on |
| **Dynamic lights** (9.10) | 0 | 2 | 2 | 2 |
| **Lens drops** (12.3, optional) | off | off | on | on |
| **Shader terms with no draws:** lamp pools (9.2), windows (9.3), neon animation (9.4), the lamp-lit canopy (3.1), skyglow (5.5), the cloud base (5.4) | on | on | on | on |
| **Sound** (10) | on | on | on | on |

**Draw calls added to LAYOUT's 42–46.** LAYOUT already counts rain, steam and the streaks (3 draws), and LANDMARKS counts the glow sprites.

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Trees, mean / max | 1.9 / 9 | 3.9 / 11 | 5.8 / 17 | 7.7 / 24 |
| Beams and small life | 0 | 2 | 2 | 2 |
| Steam kept on Low (LAYOUT drops it there) | 1 | 0 | 0 | 0 |
| **Total, mean / max** | **2.9 / 10** | **5.9 / 13** | **7.8 / 19** | **9.7 / 26** |
| At dawn, with the mist | same | 6.9 / 14 | 8.8 / 20 | 10.7 / 27 |

**Triangles,** the atmosphere's own, mean / max (LAYOUT's 2k for the reflections is part of these):

| Low | Medium | High | Ultra |
|---|---|---|---|
| 3.8k / 10.0k | 10.1k / 21.8k | 16.9k / 31.1k | 23.6k / 36.5k |

**Against the budget.**
- LANDMARKS frees about 12–16 draws on Medium (its section 8). This section adds 5.9 on average and 13 at the worst (14 at dawn), so Medium still fits.
- The triangles add 10k on average and 22k at the worst: 2–4 % of LAYOUT's 300–500k.

**Fill (overdraw).**
- Rain draws 0.3–1.4 % of the frame on Medium, and 3.8 % at the worst on Ultra at 70 m/s.
- Steam's worst is 1.43 frame-areas on Medium (2.39 on Ultra), for a fraction of a second per plume.
- The mist is one layer seen at a grazing angle, and the beams are thin additive cones.
- The heaviest per-pixel cost is the two dynamic lights, on every lit fragment.

**Memory.**
- GPU textures: two 64² sprites (steam noise and glow), the 128² mist noise and the 256² cobble tile with mips. Under 0.5 MB.
- Instance buffers: under 0.3 MB (6,000 drops × 16 B is 96 kB).
- Code: about 20–30 kB minified, for the art extras and shader chunks.
- Optional audio: 1.4 MB, streamed after the first frame. Nothing on disk is needed.

**CPU.**
- Steam puffs and leaves animate on the GPU from their seeds.
- Each frame, the CPU touches at most 280 puffs (cars pushing the steam) and the streak batch's car lights (at most 32 instances).
- The streak sources are re-picked every 0.25 s.

**If Medium misses 60 fps,** cut in this order, cheapest loss to the look first:
1. **Dynamic lights to High only.** This is the largest per-pixel saving. The env map and the lamp pools still light the cars.
2. **Beams to High only:** −1 draw.
3. **Small life to High only:** −1 draw.
4. **Medium's scenery distance −10 %** (650 → 585 m). Measured on the trees alone, it saves 0.4 calls on average (none at the worst view) and 0.3k triangles; the props save more.
5. **Medium's rain 2,400 → 1,800 drops:** −1.2k triangles and a quarter of the rain's fill.

## 12. Proposals

### 12.1 Changes to LAYOUT.md, and notes for LANDMARKS.md

**To LAYOUT.md:**
1. **Trees.** Its budget (section 7) has no line for them. Add: 340 trees in six kinds (street rows, Lamplighter Park, the Heights, the wharf lots, the canal bank), costing 3.9 calls on average and 11 at the worst, with 2.6k / 14.3k triangles, on Medium (3.3). Their placement (3.2) needs LAYOUT's section 6 #9 (scenery clearance by height), as the El station and the Quay already do.
2. **The Arch Sunset:** `targets[0]` = 91,000 (5.3). LAYOUT's 58–69 s holds, and the sun sits in the arch for 62.4–67.8 s.
3. **Steam vents.** LAYOUT's street props get the 14 emitters of 7.4. The grid's vent goes at sprint s 29, in the gap between rows 1 and 2, not at s 31 under row 1.
4. **Wind:** from the south-south-east (160°), 3 m/s at dusk and 2 m/s at night (section 0). Flags, steam and rain lean with it.
5. **Lamps:** the four lamp types (9.1) and the routes' `lampZones` (9.2), with posts at lat ±(halfW + 0.6).
6. **Rain shelters:** the four boxes of 7.1: the El, the Granite deck over the Quay, the Manhattan approach and the El station.
7. **Two optional events** for its section 8: Steam at Sunrise and Silver Noon (6.2).
8. **The reflection batch.** Section 7's line for it says 1 draw and 2k triangles. On Medium it is 96 road and 64 water instances, 1.2k triangles, and it also carries the river's columns of light (4.3, 9.9).
9. **Steam on Low, splashes on Medium.**
   - Low keeps the Steam Ring's column (#13), because it is gameplay. LAYOUT drops all steam on Low.
   - Splash crowns are for High and up. On Medium, the rain hits the puddles as ripple rings (4.2).
10. **The horizon cards** (section 7's horizon line) are replaced by LANDMARKS' skyline backdrop. It is fogged at its true distance, and the atmosphere adds the cliff and far-shore crests (5.7).

**For the landmark designer (LANDMARKS.md):**
- **Aviation lights** (9.5), in place of 1 Hz for all of them:
  - flashing at 0.5 Hz on the tallest towers;
  - steady red on the Granite towers and the cranes' jibs;
  - 40 random blinkers in the skyline.
- **Windows:** the shares by hour and building class (9.3), in place of 35 % and 55 %.
- **The backdrop's fog:** at its true distance, not a fixed haze, plus the cliff and far-shore crest strips (5.7).
- **Neon vertices carry `aSign`** (sign id, letter index), for the animation (9.4).
- **Lumen Square's neon** at `max(uLights, 0.35)`, as LANDMARKS 7 already says (9.4).
- **The bascule leaf's road surface as a steel grid:** a dark grid tint over sprint 1,390–1,430, to match the singing deck (10.3). Without it, the deck's hum plays at half level.

### 12.2 New York only, inside the framework

These need no engine change. They are New York's own data and art:
- `sky.ts`: the key tints (5.1), `lamp` `#ffb866` and `fogScale` 1.
- `index.ts`:
  - the river's `CityWater` (4.1);
  - `audio`: the five places (10.1), the stream list (10.4) and `beds` (with the fallback values in 12.3).
- `land.ts`: the eleven biomes' `GroundStyle`s and `paint` (2.2).
- `kit.ts`: the six tree kinds, their radii and TV bands, and `pick` (3).
- The routes' `lampZones` (9.2), in the 4-zone form until `lampattr` arrives.
- `events.ts`: the weather keys and recipes (6.1), and the optional events (6.2).
- **The `art.ts` extras,** which `world.ts` applies and updates each frame, as it does Japan's koi, petals and mist:
  - the tree shapes;
  - the rain field with its shelters;
  - the steam field and the fireboat's arcs;
  - the reflection streaks;
  - the beams;
  - small life;
  - the mist banks;
  - the glow sprites, shared with LANDMARKS.

### 12.3 Needs the lead

These are engine changes, ranked by what they add to New York. Each has a fallback, so New York builds without any of them.

| Rank | Tag | What it adds | Sections | Fallback | Cost |
|---|---|---|---|---|---|
| 1 | `spray` | tyre spray in `tyreFx`'s smoke pool: the red mist behind every car at night | 8.1 | sound only | 0 draws |
| 2 | `glow` | skyglow: a warm horizon band and the cloud's lit underside | 5.5 | the night keys' plum horizon | 0 draws |
| 3 | `ripples` | rain rings in the puddles and the river | 2.3, 4.2 | High's splash crowns only | 0 draws, Medium and up |
| 4 | `lampattr` | lamp zones as road vertex attributes: any number of zones, each with its colour | 9.2 | 4 zones in one colour (`SKY.lamp`) | 0 draws |
| 5 | `cloudbase` | the towers' tops in the cloud | 5.4 | none (the glow sprites keep their CPU cloud factor) | 0 draws |
| 6 | `road` | New York's blacktop, granite kerbs, gutters and double yellow | 2.3 | the shared road | 0 draws |
| 7 | `headlights` | pools of headlight on the road | 9.8 | cones in the air only | 0 draws |
| 8 | `night` | a dimmer night light that the cloud dims further | 5.6 | the shared 0.395 | none |
| 9 | `cobbles` | Belgian block on the Bends and Ropewalk's gutters | 2.3 | a `patch` tint on the asphalt | one 256² tile |
| 10 | `audio` | per-place bed levels, New York's layers and one-shots, and stream mapping | 10 | see below | CPU only |
| 11 | `dynlights` | 2 point lights at the strongest emitters | 9.10 | none | per pixel |
| 12 | `rows` | street-tree rows as single entries | 3.2 | `pick` within ±0.8 m | none |
| 13 | `storm` | `NY_STORM`, a city storm palette | 5.1 | the shared palette | none |
| 14 | `fogfloor` | `ρ = max(ρ, 1.36/far)` | 5.4 | a faint edge on Low | none |
| 15 | `lens` (optional) | drops on the lens for the hood and bumper cameras, High and up | below | none | one texture fetch |

**`headlights`.** In the road shader, up to 8 cars × 2 lamps: `uHead[16]` holds each lamp's xz position and xz direction. Each lamp lights the road with:
- the colour `#fff4e0`;
- reach 30 m, falling as `(1 − d/30)²`;
- a cone of `smoothstep(cos 18°, cos 12°, dot)`;
- intensity `0.6·lights`, added to the diffuse.

The wet specular comes from the reflection streaks, where headlights already have gain 2.5 (9.9).

**`audio`.** `CityAudio` gains three optional fields:

```ts
interface CityAudio {
  place(routeId: string, s: number): string;
  streams: string[];
  beds: { surf: number; wind: number };
  levels?(place: string): { surf: number; wind: number };   // per-place bed weights (10.2)
  streamFor?: Record<string, string>;                        // place -> baked bed: street, el, square -> amb_ny_street; river, bridge -> amb_ny_river
  extra?(ctx: AudioContext, out: { amb: AudioNode; sfx: AudioNode }): {   // New York's layers and one-shots (10.2-10.3)
    update(dt: number, st: { x: number; y: number; z: number; heading: number; speed: number; place: string;
      routeId: string; s: number; raceTime: number; rain: number; wet: number; lights: number; hour: number; crowd: number }): void;
    dispose(): void;
  };
}
```

Plus one rule: a city's stream list replaces the shared `amb_night` and `amb_rain` (New York's are `amb_ny_night` and `amb_ny_rain`).

**Without `audio`:**
- `place` folds `el` and `square` into `street`, and `bridge` into `river`, so the framework's `amb_ny_<place>` naming finds both baked beds;
- `beds` is `{ surf: 0.12, wind: 0.2 }`: faint low lapping and gusts everywhere, which read as a distant city;
- New York's stream list leaves out `amb_night` and `amb_rain` (crickets, surf and thunder);
- the synthesized rain bed carries the rain.

**`lens`.** Fold it into the speed-blur effect in `post.ts`, which already reads the scene at shifted UVs (a convolution effect). So it adds no pass:
- **The drop map:** a 256² canvas, with drops 3–14 px across, their normals in RG and their alpha in B. It tiles 3× across the screen.
- **The scene is read at** `uv + normal·0.012·a`, where `a = alpha·smoothstep(0.05, 0.2, rain)`.
- **Movement:**
  - at rest the map slides down at 0.02 screens a second;
  - above 20 m/s it slides sideways and up at `speed/600` screens a second, so drops streak off the glass.
- **Only** for the hood and bumper cameras, on High and Ultra.

## 13. The scratch scripts

All are in `atmo/`. They import LAYOUT's scratch copies of the track and routes (`../scripts/nyTrack`, `../scripts/nycRoutes`) and three.js through `atmo/node_modules`, a link to the game's own `node_modules`. They read the game's code and change nothing.

Run any of them like this:

```bash
cd docs/cities/newyork
TMPDIR=$PWD/.tmp atmo/node_modules/.bin/tsx atmo/<script>.ts
```

| Script | What it prints | Used in |
|---|---|---|
| `nyKeys.ts` | (a module) New York's sky keys, the shared keys, `NY_STORM`, the weather presets, and a copy of `tod.ts`'s `evaluate()` that takes keys and a storm palette | 5.1, 5.4, 6 |
| `tints.ts` | the keys as framework tints: only the fields that differ from the shared keys | 5.1 |
| `sun.ts` | the sun and moon at each event's places, and the Arch Sunset check from the chase camera | 5.2, 5.3 |
| `fog.ts` | each event moment's colours, fog density, and fog on each landmark from LAYOUT's viewpoints | 5.4, 6.1 |
| `trees.ts` | the planting mask, checked against both corridors, glide lines and footprints, and its calls and triangles per preset | 3.2, 3.3 |
| `trees4.ts` | the same with four kinds, which shows that merging kinds saves nothing | 3.3 |
| `lights.ts` | the lamp zones and counts, the fixed light list, the steam vents' positions, and how many sources are in reach (sizes the rain's light list and the streak batch) | 4.3, 7.1, 7.4, 9 |
| `rain.ts` | rain, splash and steam instance counts, their share of the frame, and the worst steam overdraw | 7.1, 7.4 |
| `streaks.ts` | where a light's reflection lands on a wet surface: the quads' bounds | 9.9 |
| `sound.ts` | where the sound changes: under the decks, the bridge joints, the bell, the vents, the ferry, the cabs and the square | 10 |
