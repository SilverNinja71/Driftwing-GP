# Greece: atmosphere and nature (Helionisos)

The atmosphere and nature specialist's design for Greece in Driftwing GP. Read `LAYOUT.md` first: every
place, coordinate and route position (`s`) here comes from it. Colours are sRGB hex; convert them with
`new THREE.Color(hex)` as `tod.ts` and `terrainMesh.ts` already do. Distances are metres, hours are game
hours, and bearings follow LAYOUT (`atan2(dx, dz)` in degrees: 0 = south, 90 = east, −90 = west, 180 = north).
"Rel" means degrees left (+) or right (−) of the car's heading. Every measured number comes from the
scratch scripts in `atmo/` (section 13) or the game's code on `main`; the rest are design values to tune
by eye.

## 0. What I assumed

- **The framework.** Everything maps onto the Japan framework (`scratchpad/japan/DESIGN.md`, section 1).
  Greece's data goes in `src/cities/greece/`:
  - `sky.ts`: the `CitySky` key tints and `lamp`;
  - `land.ts`: `biome`, `trees` and `paint`;
  - `kit.ts`: the `SceneryKit` (kinds, radii, TV bands, ground styles, `pick`);
  - `index.ts`: `water` and `audio`;
  - each route's `lampZones`;
  - `art.ts`: the Aleppo pine and agave shapes, birds, motes, fauna, mist banks, the sea ring and the
    night billboards.

  The engine underneath is `main`'s: `tod.ts`, `sky.ts`, the shared height fog in `shaderChunks.ts`,
  `scenery.ts`, `water.ts`, `terrainMesh.ts` and `audio.ts`. What Greece needs from the engine beyond the
  framework is in section 12.3, each item with a fallback. The hook names match Madrid's
  (`ring`, `rows`, `storm`, `flash`, `audio`).
- **The season is late June.**
  - The meltemi has started.
  - The grass is straw-gold and the threshing is done.
  - Thyme, oleander and bougainvillea are in flower; the olives are green and small.
  - Cicadas saw all day in the groves, swifts scream round the towers at dusk, and Eleonora's falcons
    are back on the cliffs.

  Fixing one season keeps the details consistent: no autumn colours, no winter green.
- **The wind is the meltemi, from the north** (blowing towards +z, out over the bay). By day it blows
  6–9 m/s on the rim and 3–5 m/s in the bay; at dawn and at night it drops to 1–2 m/s. It sets:
  - the tree sway and the olive leaves' silver flash;
  - the whitecaps;
  - the drift of petals, dust and smoke;
  - the speed of the windmill sails;
  - the wind bed in the sound.
- **The sky follows the leader** (`race.ts`). In races the clock runs on the leader's progress over the
  race length. Time attack and drift run on the player's progress, and the `sunset` type on time over
  bronze time. The Icarus alignment (5.2) depends on this.
- **Greece's look in one line:** a deep, clean blue noon over whitewash and ink-blue sea; honey-gold
  marble at golden hour; an orange-gold Aegean sunset with a mauve "away" sky; the violet dusk the poets
  called "violet-crowned"; and a deep-blue starry night with floodlit marble and no city glow.

## 1. The signatures

| Signature | Where and when | Section |
|---|---|---|
| **The sun over the Temple of Helios at the Icarus lip**, on its bearing, 3.9° above its roof, with the sun's glitter road running down the sea behind the columns | Helios Run (sunset), 19.0 h | 5.2 |
| The sun sinking into open sea between two islands as the leader crosses the line | Helios Run, 19.08 h | 5.2, 5.4 |
| **Banded caldera cliffs**: a dark lava foot, rust flows, ash and ochre tuff bands, and a cream pumice cap under the white village | the north wall, every route | 2.3 |
| A sea that runs to the true horizon from up to 112 m up, with islands beyond the far plane | everywhere, every preset | 5.4 |
| Meltemi day: whitecaps on an ink-blue sea, olive leaves flashing silver, bougainvillea petals in the lanes | day events | 7.1 |
| Whitewash turning peach at sunset and lilac at dusk | sunset and dusk | 6 |
| Swifts screaming round the Rock and Asprochori's bell tower | 17.5–20.5 h | 8.1 |
| Cicadas by day, goat bells on Mill Ridge, the Balcony's church bell at sunset, a scops owl at night | every route | 10 |
| The Skala climbing out of the caldera's sea mist into first light | Helios Dawn (proposed) | 7.3 |
| The floodlit Parthenon with the moon 16° above it | Akropolis by Night (proposed) | 9.6 |

## 2. Ground and terrain

### 2.1 Palette

| Name | Hex | Where |
|---|---|---|
| `streetDust` (limestone paving dust) | `#cbbfa8` | Kato Poli's ground (`town` base) |
| `streetDustDark` | `#b5a587` | `town` alt |
| `laneDust` (whitewashed lanes) | `#d6cfc0` | Asprochori (`village` base) |
| `laneDustDark` | `#bdb3a0` | `village` alt |
| `rockDust` (the Rock's limestone talus) | `#b9a98c` | `rock` base |
| `rockDustDark` | `#a8977a` | `rock` alt |
| `limestone` (the Rock's faces) | `#c4b393` | `rock` rock colour |
| `terraRossa` (red earth under the olives) | `#8f5a3c` | `olive` base |
| `stubble` (dry grass, late June) | `#b89c5a` | `olive` alt |
| `phrygana` (thyme heath) | `#b7a46a` | `scrub` base |
| `maquisFloor` | `#8c8a5a` | `scrub` alt |
| `pumiceField` (the rim plateau's light soil) | `#b9b1a0` | `plateau` base |
| `pumiceFieldDark` | `#a39886` | `plateau` alt |
| `rust` (oxidised lava) | `#7a3e2c` | caldera faces (2.3), `caldera` base |
| `ash` (grey tuff) | `#7b746c` | caldera bands |
| `darkLava` | `#4a2f27` | the foot of the caldera faces |
| `pumice` (the Minoan pumice cap) | `#d8ccb2` | the top of the caldera faces, above 80 m |
| `ochreTuff` | `#b08a52` | caldera bands |
| `volcanicRock` | `#5d4438` | `caldera` and `village` rock colour |
| `ashRock` | `#7d746b` | `plateau` rock colour |
| `sand` (Kato Poli's beach) | `#d9c9a3` | `beach`, and `town` below 2.2 m |
| `blackSand`, `wetBlackSand` | `#3b3633`, `#2a2624` | the caldera's foot from the old port west (2.3) |
| `terraceWall` (dry stone) | `#9c907c` | olive terraces (2.4) |
| `kouloura` (basket-trained vines) | `#5e6a32` | Mill Ridge's fields (2.4) |
| `flagstone`, `grout` | `#8d8478`, `#f2efe8` | Asprochori's lanes: grey stone with white-painted joints (2.4) |

### 2.2 Biomes and ground styles

LAYOUT's `biomeAt` gives six biomes: `beach`, `rock`, `town`, `caldera`, `scrub` and `olive`. Greece's
`land.biome` adds two more, so the rim village and the plateau get their own ground and plants:

```ts
biome(x, z) {
  const b = biomeAt(x, z);
  if (b === 'beach' || b === 'rock' || b === 'town') return b;
  const h = naturalHeight(x, z);
  if (x < -990 && x > -1470 && z < -265 && z > -450 && h > 55) return 'village';            // Asprochori
  if (b !== 'caldera' && z < -400 && x < plateauEdgeX(z) - 30 && x > -1900) return 'plateau'; // the rim plateau
  return b;
},
trees: (x, z) => ({ town: 0.12, village: 0.05, caldera: 0, olive: 0.6, scrub: 0.3, plateau: 0.15, beach: 0.04, rock: 0.15 })[greeceLand.biome(x, z)] ?? 0,
```

`kit.scenery.ground` (`GroundStyle`):

```ts
ground: {
  town:    { base: '#cbbfa8', alt: '#b5a587', mix: 0.35, veg: 0.25, rock: '#c2b49b', beach: { below: 2.2, colour: '#d9c9a3' } },
  village: { base: '#d6cfc0', alt: '#bdb3a0', mix: 0.3,  veg: 0.15, rock: '#5d4438' },
  rock:    { base: '#b9a98c', alt: '#a8977a', mix: 0.4,  veg: 0.35, rock: '#c4b393' },
  olive:   { base: '#8f5a3c', alt: '#b89c5a', mix: 0.55, veg: 0.8,  rock: '#b7a68a' },
  scrub:   { base: '#b7a46a', alt: '#8c8a5a', mix: 0.45, veg: 0.9,  rock: '#a69a84' },
  plateau: { base: '#b9b1a0', alt: '#a39886', mix: 0.4,  veg: 0.5,  rock: '#7d746b' },
  caldera: { base: '#7a3e2c', alt: '#5d4438', mix: 0.5,  veg: 0.1,  rock: '#5d4438' },
  beach:   { base: '#d9c9a3', alt: '#c9b48a', mix: 0.3,  veg: 0,    rock: '#9a8c78', beach: { below: 2.2, colour: '#d9c9a3' } },
},
```

`veg` drives the terrain shader's own grass patches (darker scrub, paler dry patches, bare earth). At 0.8–0.9
the olive valley and the scrub read as dappled heath, which carries the shrubs the scatter leaves out
beyond 150 m (3.2). Underwater colours: see 4.1 (`bed`).

### 2.3 The caldera faces and the old port (`land.paint`)

The caldera wall is the city's backdrop for 2.9 km of the 3.2 km sprint, so its colour matters as much as
any landmark. Santorini's wall reads in layers: dark lavas at the foot, rust-red flows, grey ash and ochre
tuff bands, and the thick cream pumice of the Bronze Age eruption on top, right under the white villages.
The bands follow height (with a little noise), not LAYOUT's repeating 30 m cycle, so the cream cap always
sits under Asprochori and the rust and black always meet the sea.

**LAYOUT's sketch writes linear values.** `paint` writes into the terrain's colour, which is a linear
`THREE.Color`. So LAYOUT's `[0.42, 0.24, 0.18]` would show as sRGB `#ad8676`, a pale pinkish brown instead
of rust. Use colour constants:

```ts
const lin = (hex: string) => new THREE.Color(hex); // sRGB hex -> linear, as terrainMesh's PAL does
const RUST = lin('#7a3e2c'), ASH = lin('#7b746c'), LAVA = lin('#4a2f27'), PUMICE = lin('#d8ccb2'), TUFF = lin('#b08a52');
const BLACK_SAND = lin('#3b3633'), WET_BLACK = lin('#2a2624');
const set = (o: { r: number; g: number; b: number }, c: THREE.Color) => { o.r = c.r; o.g = c.g; o.b = c.b; };
const tmp = new THREE.Color();
paint(x, z, h, ny, out) {
  // black sand along the caldera's foot, from the old port west: flat ground at the waterline only,
  // so the sea floor (h < -0.3) keeps its colour and Icarus Cove stays turquoise
  if (h >= -0.3 && h < 2.2 && ny > 0.6 && x < -470 && z < -150) { set(out, tmp.copy(WET_BLACK).lerp(BLACK_SAND, smoothstep(0.1, 1.6, h))); return true; }
  if (ny > 0.6 || h < 2) return false;                                   // only steep ground: caldera and cove walls
  const w = h + 5 * n.noise(x * 0.008, z * 0.008) + 2 * n.noise(x * 0.05, z * 0.05);
  if (w > 80) set(out, PUMICE);                                          // the cream cap
  else if (w > 62) {                                                     // banded ash, tuff and rust, about 6 m each
    const b = (w * 0.17 + n.noise(x * 0.02, z * 0.02) + 3) % 3;
    set(out, b < 1 ? ASH : b < 2 ? TUFF : RUST);
  } else if (w > 35) set(out, tmp.copy(RUST).lerp(ASH, 0.5 * smoothstep(0.3, 0.7, n.noise(x * 0.03, h * 0.2) * 0.5 + 0.5)));
  else set(out, tmp.copy(LAVA).lerp(RUST, 0.6 * smoothstep(0.4, 0.8, n.noise(x * 0.04, h * 0.15) * 0.5 + 0.5)));
  return 'rock';                                                         // hook G1: keep this colour on the rock faces
},
```

`smoothstep(a, b, v)` is `core/math`'s, edges first. Cliff tops lower than 80 m (the cove at 74 m, the
cape at 56 m) get no cream cap; that is right, because the cape reads darker.

**Hook G1 (`rockPaint`): painted rock keeps its colour.** On steep faces the terrain shader mixes its own
generic stone with only `vKind.y × 0.45` of the vertex colour (`terrainMesh.ts`, the line
`stone = mix(stone, diffuseColor.rgb, vKind.y * 0.45)`). That would dilute the bands by 55% into
grey-brown. Two changes fix it:
- `paint` may return `'rock'`, and the terrain then writes the vertex's tone as −1 (`aKind.z`).
- The shader keeps painted rock at 85%:

  ```glsl
  stone *= mix(vec3(1.0), vec3(0.44, 0.46, 0.5), max(vKind.z, 0.0));
  stone = mix(stone, diffuseColor.rgb, vKind.z < 0.0 ? 0.85 : vKind.y * 0.45);
  ```

The shader's own strata still add 15% texture. No other city changes, since the tone is ≥ 0 everywhere
else. **Fallback:** the bands at 45%, which reads as a muddy brown wall with faint stripes. Raising the
painted colours' saturation by 1.6× in `paint` recovers about half of the difference.

### 2.4 Ground patterns (hook G2, `patterns`; Medium and up)

Four procedural patterns in the terrain shader, picked per vertex by `paint` (`out.pattern`, a fourth
`aKind` component). They cost no draw calls and a few ALU operations per pixel. Each fades out with
distance so it never shimmers. Other cities can reuse them: terraces for Japan, flagstones for Rome.

| Pattern | Where | Rule (world metres) | Fades by |
|---|---|---|---|
| 1 terraces | `olive` where slope 0.08–0.4: the south arm, the olive valley | a dry-stone lip every 3.2 m of height: `k = smoothstep(0.88, 0.96, fract(h / 3.2 + 0.3 · n))`; colour `mix(c, #9c907c, 0.8k)`, with a 0.5 m darker band below each lip (`c × 0.8`) | 400 m |
| 2 kouloura rings | `plateau`, Mill Ridge's fields x −900..−650, z −620..−560 | ring vines on a 2.4 m jittered grid: ring radius 0.35–0.55 m, 0.12 m thick, colour `#5e6a32` | 120 m |
| 3 flagstones | `village`; the Rock's paths within 20 m of the Parthenon's terrace | Voronoi cells of about 0.8 m in `#8d8478` ± 8%, with 6 cm joints painted white (`#f2efe8`) | 80 m |
| 4 pumice flecks | `plateau`, `caldera` tops | `smoothstep(0.93, 0.97, noise(xz · 0.9))` flecks of `#e8e0cc` | 150 m |

**Fallback:** vertex colours only. LAYOUT's terrain has no steps, so the groves then read as loose stands
on red earth rather than LAYOUT's "terrace rows with dry-stone walls".

## 3. Vegetation and scatter

### 3.1 The six kinds

`SceneryKit.kinds = ['olive', 'cypress', 'pine', 'bush', 'rock', 'agave']`. That is the framework's
maximum of six. `kindGeometry` comes from the city art, so Greece reuses four of the game's shapes and
supplies two of its own. `pine` keeps its kind name but takes the Aleppo pine shape, the islands' pine.

| Kind | Shape | Tris LOD0 / LOD1 | Height | `radius` | Colours | Casts | TV `bands` |
|---|---|---|---|---|---|---|---|
| `olive` | the game's olive | 392 / 50 | about 5.5 m | 2.9 | foliage `#7f8c68` (the game's `#6f7d55`, greyed), trunk `#7a7266` | yes | `[[0.4, 0, 2], [2.6, 2, 5.5]]` |
| `cypress` | the game's cypress | 192 / 90 | 11 m | 0.95 | `#26391f` (the game's `#2c4325`, darker) | yes | `[[0.9, 0, 11]]` |
| `pine` | **Aleppo pine** (`atmo/kinds.ts` `aleppo`): a 7.5 m leaning trunk, 4 open crown blobs (LOD1: 1) | 356 / 50 | 9.7 m | 5.2 (crown reach) | crown `#56703a`, bark `#6e5a48` | yes | `[[0.4, 0, 6], [4.2, 6, 10]]` |
| `bush` | the game's bush (4 blobs; LOD1: 2) with flower blobs (3.3) | 80 / 40 | 1.3 m | 1.3 | by tint (3.3) | no | `[[1.2, 0, 1.3]]` |
| `rock` | the game's rock | 80 / 20 | 1.1 m | 1.6 | by biome (3.3) | yes | `[[1.4, 0, 1.1]]` |
| `agave` | **agave** (`atmo/kinds.ts` `agave`): a rosette of 14 flattened open cones (`ConeGeometry(0.13, 0.8–1.4, 4)`, z × 0.38), tilted 0.35 + 0.9 k/n rad, turned by the golden angle (LOD1: 7 leaves, 3 sides) | 56 / 21 | 1.2 m | 1.3 | `#7f9a8f` | no | `[[1.0, 0, 1.3]]` |

The `aleppo` and `agave` code in `atmo/kinds.ts` builds with copies of `scenery.ts`'s `blob`, `trunk` and
`assemble`, so the counts above are what the game would build. Sway (`aSway`): Aleppo crown 1, agave 0.15,
others as in the game.

### 3.2 Where they grow

**The pick.** Three noise fields:
- `grove`: `Simplex(9011)` at 0.0065, so groves are about 150 m across.
- `scrub`: `Simplex(7723)` at 0.021.
- `rocky`: `smoothstep(0.12, 0.35, slope)`, plus 0.35 where `Simplex(5531)` at 0.03 > 0.45.

Each biome allows at most three kinds, so a 160 m cell rarely holds more than three meshes. In the
weights below, `none` is the share of empty cells.

```ts
const nGrove = new Simplex(9011), nScrub = new Simplex(7723), nRocky = new Simplex(5531); // core/rng
pick(biome, x, z, slope, h, roadDist, rnd) {
  const grove = nGrove.noise(x * 0.0065, z * 0.0065) * 0.5 + 0.5;
  const scrub = nScrub.noise(x * 0.021, z * 0.021) * 0.5 + 0.5;
  const rocky = smoothstep(0.12, 0.35, slope) + (nRocky.noise(x * 0.03, z * 0.03) > 0.45 ? 0.35 : 0);
  let o = 0, c = 0, p = 0, b = 0, r = 0, a = 0, none = 1;
  switch (biome) {
    case 'olive':   o = 0.3 + 0.95 * smoothstep(0.35, 0.65, grove); b = 0.22 + 0.2 * scrub; r = 0.05 + 0.3 * rocky; none = 0.9; break;
    case 'scrub':   b = 0.8 + 0.4 * scrub; r = 0.15 + 0.5 * rocky; p = 0.55 * smoothstep(0.66, 0.85, grove); none = 1.0; break;
    case 'plateau': b = 0.45 + 0.3 * scrub; r = 0.2 + 0.4 * rocky; a = 0.1; none = 1.6; break;
    case 'caldera': b = 0.25; r = 0.2 + 0.3 * rocky; a = 0.2; none = 2.4; break;   // the cliff-top lip: capers, thyme, agaves
    case 'rock':    b = 0.25 + 0.2 * scrub; r = 0.35 + 0.4 * rocky; none = 2.2; break; // the Akropolis talus
    case 'town':    c = 0.22; b = 0.3; none = 3.2; break;                          // houses take most cells
    case 'village': b = 0.35; a = 0.12; none = 4.0; break;
    case 'beach':   r = 0.06; none = 3; break;
  }
  if (slope > 0.45) { o = c = p = 0; b *= 0.3; a *= 0.5; }       // steep: rock and the odd bush or agave
  if (h < 2.4) { o = c = p = b = a = 0; r *= 0.6; none += 1; }   // the shore
  if (roadDist < 12) { o *= 0.5; p *= 0.5; }                     // trees stand back; bushes and agaves line the verge
  let u = rnd * (o + c + p + b + r + a + none);
  const kind = (u -= o) < 0 ? 'olive' : (u -= c) < 0 ? 'cypress' : (u -= p) < 0 ? 'pine'
    : (u -= b) < 0 ? 'bush' : (u -= r) < 0 ? 'rock' : (u -= a) < 0 ? 'agave' : null;
  // the far band (150-720 m) keeps trees and rocks only: the ground's dapple carries the shrubs there
  if (!kind || (roadDist >= 150 && (kind === 'bush' || kind === 'agave'))) return null;
  const v = hash2(Math.floor(x * 1.7) + 5, Math.floor(z * 1.3) - 9);
  const scale = kind === 'bush' ? 0.65 + v * 0.8 : kind === 'rock' ? 0.45 + v * 1.4 : kind === 'agave' ? 0.7 + v * 0.6 : 0.78 + v * 0.5;
  const stretch = kind === 'cypress' ? 0.9 + v * 0.45 : 0.85 + (1 - v) * 0.35;
  return { kind, scale, stretch, tint: tintFor(kind, biome, roadDist, hash2(Math.floor(x * 3.1), Math.floor(z * 2.7))) };
},
```

**Fixed rows** (hook `rows`: `SceneryKit.rows?(track)`, Madrid's proposal). These are world positions in
`atmo/rows.json`, generated by `atmo/rows.ts`. Each route keeps the rows that clear its own corridor and
glide line by the scatter's rule: 4 m + radius + 0.5 m from the corridor, the same plus 4.6 m from a
glide line, and within 720 m. Rows thin only on Low (`hash > max(density, 0.75)`). All rows are `cypress`.

| Row | Trees | Where |
|---|---|---|
| Theatre Straight avenue | 37 | Every 18 m along the circuit's centre line from x 407 to −86 (s 1873 → 2239 → 126), plus the sprint's to x −137. Each tree stands 6 m beyond the corridor edge (`halfW + shoulder + 6`), scale 1.05. The trees follow the road: LAYOUT's fixed z 268 ± 15 lines would cross the circuit's Agora corner west of x −90 and come within 3 m of the corridor at the east end. Gaps: north side x −40..80 (the theatre's front), south side x 20..60 (the grid crowd), both sides x 205..340 (the Dig Ramp's flight, the Agora ring and the dig: LAYOUT's "nothing over 10 m within 20 m of a flight"). One tree within 4.5 m of either route's corridor is dropped, so both routes have the same avenue. |
| Lykeion garden | 18 | Two rows 12 m apart at x 499 and 511, z 60–188, every 16 m, scale 1.1 |
| Temple of Helios | 5 | On the platform's **south** edge: (−1941.9, −237.9), (−1949.8, −235.2), (−1958.1, −231.1), (−1966.3, −232.8), (−1975.1, −235.6), at y 66, scale 1.1. LAYOUT says "round the temple". On the west side they would stand between the Icarus lip and the sun; from the lip the south side shows 3° left of the columns. |
| Skala benches | 6 | Three cypresses 9 m behind each chapel, on the side away from the road, 5 m apart: (−794.1, 32.1, −357.2), (−794.0, 32.7, −362.2), (−793.9, 33.7, −367.2) and (−437.0, 64.3, −416.5), (−436.1, 63.3, −411.5), (−435.3, 62.4, −406.6). 37 m and 24 m from the corridor. |
| Asprochori cemetery | 12 | Two rows of 6: x −1380 + 5i, z −400 and −391, scale 1.1 |

The sprint keeps all 78 row trees. The circuit keeps 61; the temple and the cemetery are beyond its
720 m band.

**Zones (LAYOUT 4.2, made exact).**
- **Olive groves** come from the `olive` biome with the `grove` noise. Dense where `grove > 0.65`, with up
  to 1.25 olives for each 0.9 of empty cells.
- **Maquis and rock**: `scrub`, `rock` and `plateau`.
- **The plateau north of Mill Ridge** gets basket-trained vines (the kouloura pattern, 2.4), thyme, rock
  and agaves instead of LAYOUT's olive groves. Santorini's rim is vine country, and it keeps LAYOUT 4.4's
  "behind it only sky" clean. This is a proposed change (12.1).
- **The cliff lip**: `caldera` on flat ground. The faces (slope > 0.45) are almost bare, as LAYOUT wants.
- **Towns**: `town` and `village`. Cypress pairs at doors and potted olives are props (the kit's
  `PropKit`), not scenery.
- **Aleppo pines** stand only in the scrub's densest patches (`grove > 0.66`): the outer coast and the
  east hills, 85 on the sprint (Medium).

### 3.3 Colours: tints, flowers and rocks

The game turns `tint` (0..1) into a small colour jitter (`scenery.ts`: `0.86 + t · 0.26`, …). Greece needs
whole colours for its flowering bushes and three rock types. Two changes, each with a fallback:

- **`colour` hook: `SceneryKit.colour?(kind, tint, out)`.** It maps a kind and tint to the instance
  colour; without it, the shared jitter applies. Greece's `tintFor` puts each plant's tint in a range, and
  `colour` maps the ranges, with ±6% jitter from the tint's own fraction.

  | Kind | Tint range | Colour | Share |
  |---|---|---|---|
  | `bush` | 0–0.4 | maquis `#4b5d35` | town and village 30%; elsewhere 55% |
  | `bush` | 0.4–0.7 | thyme `#7c8360` | elsewhere 40% |
  | `bush` | 0.7–0.8 | oleander pink `#d97a9a` | town and village 15%; elsewhere 5%, only within 20 m of the road |
  | `bush` | 0.8–0.85 | oleander white `#efe7dc` | town and village 10% |
  | `bush` | 0.85–1 | bougainvillea `#c42a78` | town and village 45% |
  | `rock` | 0–0.33 | limestone `#c2b49b` | `rock`, `town`, `olive`, `beach` |
  | `rock` | 0.33–0.66 | volcanic `#5d4438` | `caldera`, `village` |
  | `rock` | 0.66–1 | ash `#7d746b` | `plateau`, `scrub` |
  | `olive`, `cypress`, `pine`, `agave` | any | the shared jitter | |

  `tintFor`, used by `pick` (3.2), puts each plant's tint in its range by those shares:

  ```ts
  function tintFor(kind: string, biome: string, roadDist: number, h: number): number {
    const j = (a: number, b: number) => a + (b - a) * ((h * 7.13) % 1); // somewhere inside the range
    if (kind === 'bush') {
      if (biome === 'town' || biome === 'village')
        return h < 0.45 ? j(0.85, 1) : h < 0.6 ? j(0.7, 0.8) : h < 0.7 ? j(0.8, 0.85) : j(0, 0.4);
      return h < 0.05 && roadDist < 20 ? j(0.7, 0.8) : h < 0.6 ? j(0, 0.4) : j(0.4, 0.7);
    }
    if (kind === 'rock') return biome === 'caldera' || biome === 'village' ? j(0.33, 0.66)
      : biome === 'plateau' || biome === 'scrub' ? j(0.66, 1) : j(0, 0.33);
    return h; // trees and agaves: the shared jitter
  }
  ```

- **Flower blobs (`bloom` hook).** On the bush, blobs 1 and 3 of 4 get a vertex attribute `aFlower = 1`
  (LOD1: blob 1 of 2). The scenery material takes the instance colour only on flower blobs, and gives
  leaf blobs their own green times the instance colour's brightness:

  ```glsl
  vColor.rgb = aFlower > 0.5 ? instanceColor : color.rgb * (0.85 + 0.3 * dot(instanceColor, vec3(0.3, 0.59, 0.11)));
  ```

  Maquis and thyme tints are green, so their "flower" blobs read as leaves. **Fallback:** the whole bush
  takes the colour. Bougainvillea then reads as a solid pink mound, which is acceptable.
- **The olive's silver flash (High and up, part of the `wind` hook).** Olive leaves are grey-green above
  and silver below, and in a gust the groves turn pale. On olive crowns (`aSway == 1` and a per-kind
  flag): `col = mix(col, #b9c2a8, 0.45 · gust)`, with `gust = smoothstep(0.55, 0.9, sin(uTime · 0.7 +
  ph · 0.2) · 0.5 + 0.5) · wind`. Cost: one mix.

### 3.4 Cost (measured)

`atmo/scatter.ts` runs the kit above (this pick, the rows, the far-band rule) on the real Helionisos land
and both real routes. It places and buckets exactly as `sceneryLayout.ts` and `scenery.ts` do:
- bands of 6.5 m cells to 150 m and 14 m cells to 720 m;
- `keep = hash ≤ density`;
- the 4 m + 0.5 m corridor clearance and the glide clearance;
- 160 m and 400 m cells, one `InstancedMesh` per kind per cell;
- LOD1 beyond 0.6 × the scenery distance;
- the distance limits and a frustum test.

It counts from the chase camera (6.5 m behind, 2.6 m up, 4° down, 60° vertical field of view, 16:9),
every 0.5 s along the game AI's own laps (`simlog-*.json`). The shadow pass counts casters within
1.25 × the shadow extent.

| Route | Preset | Items | Draw calls, median / p95 / max | Triangles, median / p95 / max | Shadow pass |
|---|---|---|---|---|---|
| Helios Run | Low | 3,884 | 30 / 41 / 46 | 48k / 112k / 136k | 3 calls, 8k at p95 |
| Helios Run | **Medium** | 6,465 | **51 / 65 / 74** | **131k / 270k / 286k** | 3 calls, 23k at p95 |
| Helios Run | High | 8,506 | 65 / 90 / 98 | 209k / 380k / 398k | 4 calls, 50k |
| Helios Run | Ultra | 8,506 | 72 / 96 / 103 | 251k / 406k / 420k | 4 calls, 67k |
| Akropolis Ring | Low | 2,577 | 29 / 47 / 50 | 50k / 121k / 149k | 4 calls, 8k |
| Akropolis Ring | **Medium** | 4,251 | **42 / 86 / 90** | **146k / 293k / 326k** | 4 calls, 23k |
| Akropolis Ring | High | 5,692 | 49 / 109 / 114 | 232k / 440k / 469k | 4 calls, 49k |
| Akropolis Ring | Ultra | 5,692 | 52 / 111 / 119 | 255k / 500k / 505k | 4 calls, 73k |

On Medium the Helios Run has 1,833 olives, 2,134 bushes, 1,937 rocks, 283 cypresses, 193 agaves and 85
pines. The Akropolis Ring has 1,477, 1,373, 873, 406, 0 and 122. High and Ultra place the same items
(`density ≥ 1` keeps every cell); Ultra only sees further.

**Against the shipped routes.** `atmo/calib.ts` measured the shipped coast routes the same way on Medium,
using the game's own `placeScenery`, read-only:

| Route | Draw calls | Triangles |
|---|---|---|
| Corniche | 81 / 98 / 116 | 229k / 300k / 356k |
| Gull | 80 / 106 / 117 | 262k / 380k / 423k |
| Porto | 64 / 89 / 96 | 196k / 313k / 337k |
| Greywater | 98 / 108 / 114 | 322k / 355k / 378k |
| Halvard | 51 / 84 / 89 | 165k / 248k / 265k |

At p95, Greece is 33 calls (Helios) and 12 calls (Akropolis) under the Corniche, with fewer triangles.
The game's own playtest report gives the coast's Medium frame as 191 calls and 414k triangles. So Greece's
scenery fits the frame the shipped routes already hold.

**LAYOUT's "vegetation 8 calls, 60–90k" cannot be reached.** The cell system draws one mesh per kind per
visible cell. See 12.1.

**Design steps that bought this:**
- At most three kinds per biome. The first plan (five or six kinds per biome, cypresses scattered
  through the towns) was over budget.
- Cypresses in rows instead of scattered through towns.
- No bushes or agaves in the far band. That saved 7–9 calls at p95 on Medium (Helios 72 → 65,
  Akropolis 95 → 86), and 2,271 items on the sprint.

**If a Medium frame still runs over**, cut in this order:
1. Far-band rocks (`roadDist ≥ 150`): −5 to −7 calls at p95 (measured: Helios 60, Akropolis 79).
2. Medium's scenery distance by 10% (650 → 585 m): −4 to −6 (measured: Helios 61, Akropolis 80); by 20%,
   −10 to −16.
3. Agaves within the near band on `plateau` only: −1 to −2 on the Helios Run (not measured; the circuit
   has none).

## 4. Water

### 4.1 The sea (`CityWater`) and the sea bed (`bed`)

```ts
water: { colour: '#0b4f7d', deep: '#06294f', wind: 0.42, calm: 0.16, roughness: 0.05 },
```

- The colour is Aegean blue: more saturated than the game's `#0e4b5c` and less green. `deep` is the ink
  blue of the caldera.
- `calm` is 0.16 (Japan's lake: 0.08). The Aegean is rarely a mirror, and a low sun needs ripples to draw
  a long glitter road down the sea. Tune it by eye at the Icarus lip.
- `wind` 0.42 is the meltemi's chop.
- The framework's rule moves the normal scale between `calm` and `wind` with `cloud + rain`. With the
  `wind` hook (7.1) it uses `clamp(cloud + rain + wind, 0, 1)`, so a clear meltemi day is choppy, not calm.

**The sea bed (`bed` hook: `CityWater.bed?: { shallow, deep, depth }`).** The terrain's underwater colour
is shared today: `#4fa3a0` shallow to `#1d4a5e` deep over 0.5–14 m. Greece wants
`{ shallow: '#62c6bd', deep: '#16456a', depth: 20 }`: turquoise over pale pumice sand, fading to blue over
20 m. Then the Icarus Cove's floor (about −10 m) reads turquoise-teal under the leap, as LAYOUT promises,
and the beaches glow. **Fallback:** the shared colours. The cove then reads blue-green.

### 4.2 Glitter and whitecaps

- **Glitter (`glitter` hook, Medium and up).** A sun-sparkle term in `water.ts`:

  ```glsl
  spec += sunColor * sunI * 6.0 * pow(max(dot(reflect(-V, N), L), 0.0), 900.0) * smoothstep(-0.01, 0.03, L.y);
  ```

  At night it uses `moonDir` and `#8fa6ff` at 0.15. The sea ring (5.4) carries the glitter beyond the far
  plane. **Fallback:** the material's own GGX highlight (roughness 0.05), a softer, shorter road.
- **Whitecaps (`whitecaps` hook, Medium and up).** Short-lived foam flecks on the meltemi chop, colour
  `#f4f7f8`:

  ```glsl
  foam = smoothstep(0.82, 0.95, noise(xz * 0.0125 + uTime * 0.03 * wind)) * smoothstep(0.35, 0.8, wind) * (1.0 - smoothstep(600.0, 1800.0, dist)) * 0.65;
  ```

  Tune the threshold by eye: scattered flecks, not foam fields. **Fallback:** none. The rough normals
  still say "windy".
- **Shore foam** is the terrain shader's existing `shoreK` band. Unchanged.

## 5. Sky and fog

### 5.1 Greece's time-of-day keys

`sky.keys` is a `KeyTint[]` on the shared `KEYS` in `tod.ts`; `cityKeys` merges it once. Every hour is an
existing key, so nothing is inserted. Compared with the shared table:
- the noon sky is a deeper blue over a paler heat-haze horizon;
- the fog is about 0.7× everywhere (clear meltemi air: the windmills 1.1 km away are 17% fogged, not 32%);
- golden hour is honey-gold and a touch more saturated;
- the sunset horizon is more orange, with a mauve away side;
- the dusk is violet;
- the night is a deeper blue with full stars and no town glow (Helionisos is small).

`fogScale` is 1, because the density is set per key. The comparison sheet is
`docs/cities/greece/atmo/palette.png` (shared on the left, Greece on the
right).

```ts
export const SKY: CitySky = {
  fogScale: 1,
  lamp: '#ffb35c', // warm amber: road pools (9.2) and lamp heads (9.1)
  keys: [
    { h: 0, zenith: '#03061a', horizon: '#1a2450', away: '#111a3e', ground: '#090c18', sunI: 0.2, env: 0.36, fog: '#0f1738', fogSun: '#16204a', fogD: 0.00062, cloudLit: '#2c3870', cloudShade: '#090d20', tint: '#c2ccff', sat: 1.1 },
    { h: 4.6, zenith: '#060b24', horizon: '#28336a', away: '#151d44', ground: '#0c0f1c', fog: '#151d46', fogSun: '#222b5c', fogD: 0.00062, cloudLit: '#3a4280', cloudShade: '#0c1026', tint: '#c6cfff', sat: 1.08 },
    { h: 5.6, zenith: '#2a3474', horizon: '#f0a088', away: '#7a6c9e', ground: '#2c2436', sun: '#ffa080', fog: '#6e6a98', fogSun: '#dc9c96', fogD: 0.0007, cloudLit: '#ffbca4', cloudShade: '#4c3e72', stars: 0.22, tint: '#ffe4e2', sat: 1.14, glow: 1.05 },
    { h: 6.4, zenith: '#4868b4', horizon: '#ffcc96', away: '#b2b8da', ground: '#3c322c', sun: '#ffc08a', sunI: 2.5, fog: '#b2b6d2', fogSun: '#f6c49e', fogD: 0.0005, cloudLit: '#ffe4c4', cloudShade: '#7a6e9e', lights: 0.2, tint: '#fff2e6', sat: 1.14, glow: 1.05 },
    { h: 8.5, zenith: '#2d72d4', horizon: '#e4eef6', away: '#bed8f0', ground: '#403c34', sun: '#fff2dc', sunI: 3.8, env: 0.88, fog: '#c0d6ec', fogSun: '#f0ebe0', fogD: 0.00032, cloudShade: '#9cacc4', bloom: 0.62, sat: 1.08, con: 1.09 },
    { h: 12.5, zenith: '#1d62cc', horizon: '#dbe9f6', away: '#b8d6f2', ground: '#454036', sun: '#fff8ee', sunI: 4.2, env: 0.92, fog: '#c2d8ee', fogSun: '#e2ecf6', fogD: 0.0003, exp: 0.98, cloudShade: '#a6b6cc', bloom: 0.62, tint: '#fffbf6', sat: 1.07, con: 1.1, glow: 0.42 },
    { h: 16.2, zenith: '#2866c6', horizon: '#f4e2c6', away: '#b4cdea', ground: '#423b30', sun: '#ffe6bc', sunI: 3.8, env: 0.86, fog: '#b6cae2', fogSun: '#efd8bc', fogD: 0.00034, cloudLit: '#fff2de', cloudShade: '#a69cb2', bloom: 0.66, con: 1.09, glow: 0.75 },
    { h: 17.9, zenith: '#2a5cb0', horizon: '#ffb862', away: '#a4b8d8', ground: '#33291f', sun: '#ffc476', sunI: 3.5, fog: '#a2b2ca', fogSun: '#f6b276', fogD: 0.0004, cloudLit: '#ffd6a0', cloudShade: '#7c78a2', lights: 0.05, bloom: 0.92, tint: '#fff2e0', sat: 1.2, glow: 1.4 },
    { h: 18.9, zenith: '#28397c', horizon: '#ff8640', away: '#c494be', ground: '#3a2828', sun: '#ff8e4c', sunI: 2.3, env: 0.66, fog: '#a47e9e', fogSun: '#ff9058', fogD: 0.00048, cloudLit: '#ffa06a', cloudShade: '#5a3b66', stars: 0.04, lights: 0.35, bloom: 1.12, tint: '#ffe8d8', sat: 1.2, glow: 1.6 },
    { h: 19.6, zenith: '#1a2056', horizon: '#dc5c78', away: '#5a4284', ground: '#281e32', sun: '#ff5c52', fog: '#423870', fogSun: '#b24e6a', fogD: 0.00058, cloudLit: '#d466a0', cloudShade: '#2e224e', tint: '#eed0ee', sat: 1.16, glow: 1.05 },
    { h: 20.6, zenith: '#060a22', horizon: '#22295c', away: '#121a3e', ground: '#0b0d1a', fog: '#121a3e', fogSun: '#1a224c', fogD: 0.00062, cloudLit: '#343e7c', cloudShade: '#0a0e24', stars: 0.95, tint: '#c6cfff', sat: 1.1 },
    { h: 24, zenith: '#03061a', horizon: '#1a2450', away: '#111a3e', ground: '#090c18', sunI: 0.2, env: 0.36, fog: '#0f1738', fogSun: '#16204a', fogD: 0.00062, cloudLit: '#2c3870', cloudShade: '#090d20', tint: '#c2ccff', sat: 1.1 },
  ],
};
```

The full values (every field of every key) are `GREECE` in `atmo/tints.ts`, which derives these tints by
dropping the fields equal to the shared keys. Two non-colour choices:
- `lights` is 0.05 at 17.9 and 0.35 at 18.9 (shared: 0.1 and 0.45). The villages stay dark until the sun
  is down; windows and lamps come up in the dusk.
- Noon exposure is 0.98, to keep detail in the whitewash.

**Whitewash albedo:** LAYOUT's `#F4F1EA` is right as a colour. In the house atlas, use about `#ebe7de`
(0.92×) so the walls keep their shading at noon (sun 4.2, bloom 0.62).

**Clouds.** The Aegean in June is nearly cloudless. Every event's `baseCloud` is 0.05–0.25 (6.1). At 0.15
the sky shader's clouds are sparse, and within 9° of the horizon they are at most a third opaque and
faded into the fog colour (`sky.ts`), so they never hide the setting sun.

### 5.2 Where the sun and moon stand

The sun follows `tod.ts`: `dayT = (hour − 6.2) / 12.9`, elevation `sin(dayT·π)·0.95` rad, `az = dayT·π +
sunYaw`, so bearing = 90° − az. The sun sets at 19.1 h whatever the yaw. The disc's radius is about 1.5°
(`uSunSize` 0.99965), so its lower edge touches the sea at 18.985 h.

**The Helios Run sunset: 18.68 → 19.08 h, `sunYaw` −0.156** (LAYOUT: a fixed 18:43 and −0.10). Below, the
leader is at the player's place; "lip +150" is the player at the lip with the leader 150 m ahead.

| Place | s | Hour | Sun bearing | Elevation | Rel |
|---|---|---|---|---|---|
| grid | 36 | 18.680 | −75.2° | 5.6° | +15.9 (left) |
| Agora corner | 330 | 18.717 | −75.7° | 5.1° | +60.9 |
| waterfront | 470 | 18.734 | −76.0° | 4.8° | +102.2 |
| old port | 790 | 18.774 | −76.5° | 4.3° | +41.2 |
| Skala leg A | 1000 | 18.800 | −76.9° | 4.0° | +49.7 |
| Skala leg B | 1300 | 18.837 | −77.4° | 3.5° | −168.2 (behind) |
| Skala leg C | 1600 | 18.875 | −77.9° | 3.0° | +48.8 |
| Mill Ridge | 1800 | 18.900 | −78.3° | 2.7° | −2.6 (dead ahead) |
| Asprochori | 2200 | 18.949 | −79.0° | 2.0° | +2.8 |
| Balcony | 2340 | 18.967 | −79.2° | 1.8° | +7.5 |
| **Icarus lip** | 2664 | 19.007 | **−79.8°** | **1.2°** | +11.7 (of the glide's line) |
| Icarus lip, leader 150 m ahead | 2664 | 19.026 | −80.0° | 1.0° | +11.5 |
| finish (progress 1) | 3250 | 19.080 | −80.8° | 0.27° | +10.2 |

At the lip, rel is measured from the glide's line (lip to landing, bearing −91.5°). The road itself
already bends right there (−113.5°) for cars that don't glide. The sun's lower edge touches the sea at
18.985 h, when the leader lands the Stair Jump (s ≈ 2487).

**The glide** (player leading; eye 1.5 m above the car; the temple from 67.5 m at its base to 78 m at its
roof):

| t | Sun bearing, elevation | Temple bearing | Temple base / roof elevation | Sun above the roof | Distance |
|---|---|---|---|---|---|
| 0 (lip) | −79.8°, 1.2° | −79.9° | −4.0° / −2.6° | 3.9° | 426 m |
| 0.25 | −79.9°, 1.1° | −78.1° | −4.7° / −3.1° | 4.2° | 371 m |
| 0.5 | −80.1°, 0.9° | −75.8° | −4.9° / −3.0° | 3.9° | 317 m |
| 0.75 | −80.3°, 0.8° | −72.5° | −4.2° / −2.0° | 2.7° | 264 m |
| 1 (touchdown) | −80.4°, 0.6° | −67.5° | −2.2° / +0.7° | −0.1° | 212 m |

What the player sees:
- **At take-off** the sun stands on the temple's bearing, 12° left of the glide's line and 3.9° above
  the roof, the bottom tenth of its disc already in the sea. Its glitter road runs down the open sea
  behind the columns.
- **At touchdown** the sun is level with the roofline, 13° to its right.
- **At the line** it is two-fifths sunk, in open sea between the north-western island (from −82.8°)
  and the small western one (to −71.3°).

The alignment holds whoever leads, because the sky follows the leader. With the leader 150 m ahead the sun
is only 0.2° further on.

**Why not "exactly behind the columns, 5° up" (LAYOUT 1 and 4.5).** From the lip the temple stands below
eye level against the sea: its columns span −4.0° to −2.6°. So the sun could only be behind them after it
had set. At LAYOUT's fixed 18:43 the sun is 5.1° up at −78.9°, 7.7° above the roof and nowhere near
setting. The sweep above gives the closest real thing: sun, temple and glitter road on one bearing, and the
sunset happening during the leap. The framework's `sunToward(dir)` (Japan DESIGN 3) solves the same
sum: a direction at bearing −80°, 1.0° up gives hour 19.025 and yaw −0.1562 (`atmo/sun.ts` `solve()`).

**The other events** (sweeps in 6.1):

| Event | Hour, yaw | Sun |
|---|---|---|
| Akropolis Ring | 10.0 → 10.9 over the 3 laps, 0 | bearing 37° → 24°, 44° → 50° up. Behind-left on the Theatre Straight (rel +128 at the start); on the Sacred Way 54–63° right and ahead (lap 1 to lap 3), so the Parthenon's colonnade is backlit and rimmed with light. |
| Akropolis Drift (LAYOUT) | 17:00 fixed, 0 | −60.7°, 26.6° up throughout |
| **Akropolis Drift (proposed)** | 17.55 → 18.15, −0.35 | −48.4°, 20.0° up → −56.7°, 12.5° up (figures for a one-lap event; more laps spread the same sweep). Golden hour (17.9) lands mid-event. On the Theatre Straight the sun is 43° left, in frame but out of the driver's eyes (yaw 0 would put it 22° off the road). At the Lion Leap the sun is behind-right in both (rel −141 against −150), but 9.6° lower (17.0° against 26.6°), so Kato Poli below takes longer, warmer shadows. |
| Time attack | 12.0 → 12.4, 0 | 9° → 4°, 54° up: hard, short shadows |
| Skala Sprint | 8.3 → 8.9, 0 | 61° → 54°, 27° → 32° up. Behind on legs A and C (rel ±175); 33° right on leg B, where the Rock ahead stands backlit in the morning veil. Asprochori's caldera faces are lit from the south-east. |
| Helios Dawn (proposed) | 5.55 → 6.75, 0.25 | Below the horizon until Mill Ridge: sunrise at s 1800, bearing 75.6°, behind the car (rel 151). It is 2.1° up at Asprochori and 4.4° at the lip. |

**The moon.** `tod.ts` parks the moon from 7.1 h to midnight at elevation 0.35 rad (20.1°) and azimuth
π + yaw + 0.4, so its bearing is −112.9° − yaw (degrees).
- **Akropolis by Night: yaw 0.131** puts it at −120.4°, 20.1° up. That is the Parthenon's bearing from the
  Theatre Straight's east half by the Lykeion (s 1900: −120.3°, 3.6° up, 450 m): the moon stands 16.5°
  above the floodlit temple, 30° right of the road.
- **Helios Dawn:** the moon hangs 20° up in the west (−105.6° at the start, 14.5° right of the grid's
  heading) over the bay. The sky draws it times `stars`, so it fades with the stars and is gone by about
  6.2 h, as the leader reaches Mill Ridge.

### 5.3 Fog and the far plane

The game's height fog (`shaderChunks.ts`): `f = 1 − exp(−D²d²·m)`, with `m = mix(0.3, 1.25,
exp(−max(y − 2, 0)·0.012))`. Weather multiplies `D` by `1 + fog·2.5 + rain·1.6`. Measured on Greece's
sightlines (`atmo/fog.ts`):

| Sightline | Shared keys | Greece |
|---|---|---|
| grid → Temple of Helios, 2.06 km (18.68 h) | 0.75 | **0.49** |
| grid → Asprochori, 1.36 km | 0.40 | 0.21 |
| grid → windmill row, 1.13 km | 0.32 | 0.17 |
| grid → Kameni, 2.59 km | 0.95 | 0.77 |
| Icarus lip → temple, 426 m (19.01 h) | 0.06 | 0.03 |
| Balcony → Kato Poli quay, 1.29 km | 0.61 | 0.36 |
| Balcony → the Rock, 1.30 km | 0.48 | 0.27 |
| grid → temple at 10.3 h | 0.43 | 0.25 |
| the straight's east half (s 1900) → Parthenon, 450 m (10.3 h) | 0.03 | 0.01 |
| night: s 1900 → floodlit Parthenon (21.5 h) | 0.12 | 0.06 |
| night: grid → temple (21.5 h) | 0.91 | 0.69 |
| far plane, sea level, Medium (3.6 km) at 18.68 h | 1.00 | 0.97 |
| far plane, sea level, Medium at noon | 0.93 | 0.77 |
| far plane, sea level, Low (2.6 km) at noon | 0.75 | 0.53 |
| far plane, a 60 m hill, Medium at noon | 0.80 | 0.60 |

So from the grid the finish temple is a readable pale speck (49% fogged), not a ghost (75%). The cost is
that the far plane no longer hides itself at noon: on Low the sea's far edge would be only 53% fogged.
That is why the clear air needs the sea ring (5.4). The game's fog doesn't scale per preset.

**Fallback without the ring:** a per-preset floor, `fogD = max(key.fogD, floor)`. To hide sea-level land to
90% at the far plane, the floor is 0.00052 on Low, 0.00038 on Medium, 0.00032 on High and 0.00026 on Ultra.
On Medium that is the shared haze back at noon.

### 5.4 The sea ring and the far islands

**Why.** Here the horizon is open sea in most directions, seen from up to 112 m up. Without the ring,
three things go wrong:
1. **A band of sky below the horizon.** The 9 km water plane ends at the far plane. From the rim (110 m)
   on Low that edge is 2.4° below the true horizon, and the sky shader fills the gap with its
   below-horizon haze.
2. **The sunset is wrong.** `sky.ts` draws the sun's disc below 0° too (only the sun's own height fades
   it), so the sun sinks into that haze band and sets late, never into the sea.
3. **The islands vanish.** LAYOUT's four far islands are terrain beyond the far plane from most places.
   The north-western one is 4.9 km from the grid; Medium's far plane is 3.6 km and Low's 2.6 km.

**What.** Madrid's low horizon ring (Madrid 5.4, hook `ring`), with three Greek additions:
- **Geometry.** One open ring of 360 quads (720 triangles), radius `0.94 · far`, centred on the camera's x
  and z each frame. `renderOrder` −8, after the sky; depth test on, depth write off, no scene fog. It is
  drawn before the terrain, so everything nearer draws over it. One call on every preset.
- **A live crest table.** 360 bearings, each with three values:
  - `crest`: the highest elevation angle of land between 0.94 · far and 6 km;
  - `base`: the angle where that land rises out of the sea;
  - `dist`: the land's distance.

  Read from a 128 m grid of `naturalHeight` covering everything within 6 km of the routes (about
  115 × 105 samples, 50 KB; about 55 ms at load at LAYOUT's 4.5 µs per call, or build it in the same
  pass as the far terrain). Recast from the camera every 0.5 s: 360 rays of about 20 steps, about 0.2 ms.
  Unlike Madrid's fixed table, it must be live: the camera crosses 2.7 km of island, so the islands'
  bearings shift by tens of degrees.
- **The sea band.** Each column runs from −3° up to `max(crest, 0°)`:
  - **Sea** below `base`: `mix(waterColour · envLight, fogColour(dir), fogFactor(0.94·far, 0))`, plus a
    glitter streak under the sun, `sunColor · sunI · 0.35 · exp(−(Δaz / 0.035)²) ·
    smoothstep(−0.02, 0.03, sunDir.y)` (about 2° wide; the moon at 0.05 at night).
  - **Land** from `base` to `crest`: an island silhouette, `mix(#3a3430 · light(sunSide), fogColour(dir),
    fogFactor(dist, crest height))`. It uses the scene's own fog uniforms, so islands are exactly as
    hazy as the terrain would make them.
  - **Sea again** from `crest` up to 0° where the land stays below eye level (a low island seen from
    the rim).
  - Its top edge is the true horizon, so the sun's disc sinks into it correctly.
- **The water plane fades into it.** In `water.ts`, `alpha *= 1 − smoothstep(0.85·far, 0.94·far, dist)`,
  so there is no seam where the drawn sea ends.

**Measured silhouettes:**
- From the Icarus lip: the north-western island (−4700, −900) at bearing −100.2°, its top 1.7° up,
  3.2 km (about 75% fogged at mid-height at 19.0 h); the small western island (−5200, 1200) at −67.3°,
  4.0 km, its 70 m top 0.4° below eye level; Kameni at −58.2°, 1.2 km (inside the far plane: real
  terrain).
- From the grid: Kameni dead ahead (−89.3°, 2.6 km), the temple 13.7° right, and the north-western island
  (4.9 km) right behind the temple. LAYOUT's "long western island under the sunset" is the small one,
  5.3 km out at −84° to −75°, with the sun at its south end at the start.
- **At sunset the far islands are faint.** With Greece's fog at 18.68 h, the north-western island's
  190 m top is 87% fogged from the grid and the western island is gone (over 99%). At noon the
  north-western island's base is 93% fogged and its top 58%; the western island is 84–91%. From the rim
  and the lip, 1–2 km nearer, they read as pale silhouettes. Exp-squared fog is harsh at 5 km; if the
  islands must show at sunset, it's the fog keys that would have to change, not the ring.

**Cost:** 1 call, 720 triangles, about 0.2 ms of CPU every 0.5 s, about 50 KB for the height grid
(32-bit floats). The env-map scene can take a copy on High and up, so the water reflects the islands.

**Fallback:** 5.3's fog floor. The far islands then stay invisible from most places, and the sun sets into
a haze band instead of the sea.

### 5.5 No backdrop, no skyglow

Greece has no `backdrop`. The horizon is sea and islands, which the ring draws better than a distant cone
would. There is no skyglow term either: the night horizon key (`#1a2450`) is already a shade bluer than the
shared one, and a lit town glow would fight the stars.

## 6. Palettes by time of day

| | Sky | Light and land | What is lit |
|---|---|---|---|
| **Night** (20.6–4.6) | zenith `#03061a`, horizon `#1a2450`, full stars | moon `#8fa6ff` at 0.2; whitewash pale blue-grey, the sea black with a moon road | lamps `#ffb35c`, windows `#ffc47a`, floodlit marble `#ffd9a0`, neon (9.4) |
| **Dawn** (5.6) | rose horizon `#f0a088`, lavender away `#7a6c9e` | sun `#ffa080` at 0.9; sea mist in the caldera (7.3) | lamps still on (`lights` 0.7) |
| **Sunrise** (6.4) | `#ffcc96` under `#4868b4` | sun `#ffc08a` at 2.5; Asprochori's east faces pink-gold | lamps fading (0.2) |
| **Morning** (8.5) | `#2d72d4` over `#e4eef6` | sun `#fff2dc` at 3.8; whitewash at full white; long cypress shadows | nothing |
| **Noon** (12.5) | deep `#1d62cc`, heat-haze horizon `#dbe9f6` | sun `#fff8ee` at 4.2, contrast 1.1: hard shadows, ink-blue sea, mirage on the road (7.4) | nothing |
| **Afternoon** (16.2) | `#2866c6` over `#f4e2c6` | sun `#ffe6bc` at 3.8; marble warming | nothing |
| **Golden hour** (17.9) | `#ffb862` under `#2a5cb0` | sun `#ffc476` at 3.5, saturation 1.2, glow 1.4: honey marble, the rust cliffs glowing, blue shadows in the lanes | a few windows (0.05) |
| **Sunset** (18.9) | `#ff8640` horizon, mauve away side `#c494be` | sun `#ff8e4c` at 2.3, glow 1.6; whitewash peach, the bay a sheet of gold, the caldera wall burnt orange | lamps and floodlights at 0.35 |
| **Dusk** (19.6) | violet: `#dc5c78` horizon, `#5a4284` away, `#1a2056` zenith | sun gone; whitewash lilac, domes nearly black | lamps, windows and floodlights at 0.85 |

### 6.1 Event recipes

`WeatherKey` gains an optional `wind` (the meltemi, 0..1; hook `wind`, 7.1). Without it, leave `wind` out
of these literals (TypeScript refuses an unknown field); nothing else changes.

```ts
// Helios Run (sunset), the headline. A race: the sky follows the leader. Clear west for the sunset.
{ from: 18.68, to: 19.08, sunYaw: -0.156, baseCloud: 0.15,
  weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.15, fog: 0, wind: 0.25 }] }
// Akropolis Ring (circuit, 3 laps): a meltemi morning
{ from: 10.0, to: 10.9, sunYaw: 0, baseCloud: 0.1,
  weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.1, fog: 0, wind: 0.8 }, { t: 1, wet: 0, rain: 0, cloud: 0.12, fog: 0, wind: 0.9 }] }
// Skala Sprint (Helios Run): the morning veil on the sea lifting, the sun behind
{ from: 8.3, to: 8.9, sunYaw: 0, baseCloud: 0.2,
  weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.2, fog: 0.18, wind: 0.2 }, { t: 1, wet: 0, rain: 0, cloud: 0.2, fog: 0.06, wind: 0.3 }] }
// Akropolis Drift: golden hour on the marble (LAYOUT: a fixed 17:00, yaw 0)
{ from: 17.55, to: 18.15, sunYaw: -0.35, baseCloud: 0.25,
  weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.25, fog: 0, wind: 0.3 }] }
// Time attack (Akropolis Ring): high sun, hard shadows, the mirage on the straights
{ from: 12.0, to: 12.4, sunYaw: 0, baseCloud: 0.05,
  weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.05, fog: 0, wind: 0.6 }] }

// proposed: Helios Dawn (Helios Run, sprint). Sea mist in the caldera that the Skala climbs out of.
{ from: 5.55, to: 6.75, sunYaw: 0.25, baseCloud: 0.25,
  weather: [{ t: 0, wet: 0.15, rain: 0, cloud: 0.3, fog: 0.75, wind: 0 }, { t: 0.6, wet: 0.08, rain: 0, cloud: 0.25, fog: 0.3, wind: 0.1 },
            { t: 1, wet: 0, rain: 0, cloud: 0.2, fog: 0.08, wind: 0.2 }] }
// proposed: Akropolis by Night (Akropolis Ring, 3 laps). The moon over the floodlit Parthenon.
{ from: 21.0, to: 22.5, sunYaw: 0.131, baseCloud: 0.1,
  weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.1, fog: 0, wind: 0.1 }] }
// proposed: Beat the Sun to the Temple (type 'sunset', Helios Run, solo): deadline 19.10, the sun on the sea
{ from: 18.78, to: 19.10, sunYaw: -0.156, baseCloud: 0.1,
  weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.1, fog: 0, wind: 0.2 }] }   // with deadline: 19.10
```

Notes:
- **Helios Dawn** keeps the Helios Run's own start. Its fog follows the existing `MIST` shape (0.75, then
  0.3 at 60%, then 0.08), a little drier and clearer; at `fog` 0.75 the fog-layer hook (7.3) lays the
  mist in the bay.
- **Beat the Sun.** `sunset` events run the clock on time over bronze time, so `to` is the moment of
  sunset (19.1 h). Taking the Albatross AI's run as bronze pace (89.1 s, at the lip at 69.5 s; it drives
  round the cove), the lip comes at 78% of bronze time, hour 19.03: sun at −80.1°, 0.9° up, the same
  picture as the race. The medal targets are gameplay's.

## 7. Weather

### 7.1 Meltemi (`wind`)

The proposed `WeatherKey.wind` (0..1, default 0) is interpolated by `sampleWeather` like the other fields
(hook `wind`). It drives:
- **Sway.** A `uWind` uniform scales `scenery.ts`'s sway (today a fixed `k = aSway · y² · 0.0016`):
  `uWind = mix(0.6, 1.0, dayness) · (1 + 0.8 · wind)`. That is 1.8× on a full meltemi day and 0.6× at dawn
  and night.
- **The sea:** the normal scale (4.1) and the whitecaps (4.2).
- **The olive silver flash** (3.3).
- **Motes:** petals and dust drift with the wind (8.2).
- **Props:** flags, the windmill sails (0.25 + 0.5 · wind turns a second) and the festoon lamps' sway.
- **Sound:** the wind bed's gain on the rim, × (1 + wind).

**Fallback:** the fields are ignored and the shared sway applies. Greece then simply looks like a calm day.

### 7.2 Morning veil (Skala Sprint)

No hook needed: `fog` 0.18 → 0.06 with the default height layer. At 8.3 h, Greek `fogD` (0.000325;
`tod.ts` blends keys with a smoothstep) becomes 0.00047, so Kameni (2.6 km from the grid) is 73–85%
veiled, top to foot, while the Skala's walls (under 400 m) stay under 4%. The sea reads pale
blue-silver, the rim crisp above it.

### 7.3 Sea mist at dawn (Helios Dawn)

**The fog layer (`fogLayer` hook).** The height fog's layer constants become uniforms: `dwFogLow` (default
1.25) and `dwFogFall` (default 0.012), so `m = mix(0.3, dwFogLow, exp(−max(y − 2, 0) · dwFogFall))`. Greece
sets them from the weather and the hour:

```ts
const k = smoothstep(0.2, 0.6, w.fog) * (1 - smoothstep(8.5, 9.5, hour));
uniforms.dwFogLow.value = lerp(1.25, 2.2, k);
uniforms.dwFogFall.value = lerp(0.012, 0.04, k);
```

At full mist the layer factor is 2.2 at sea level, 1.06 at 25 m, 0.58 at 50 m and 0.34 at 100 m (default:
1.25, 1.02, 0.83, 0.59). So the bay fills while the rim stays clear (`atmo/mist.ts`, Greek keys, MIST `fog`
0.75 at t = 0, then 0.3 at t = 0.6):

| Sightline | Default layer | Mist layer |
|---|---|---|
| the bay's surface at 150 m (5.6 h) | 0.11 | 0.18 |
| the bay at 300 m | 0.37 | 0.55 |
| the bay at 600 m | 0.84 | 0.96 |
| old port → hairpin 2's bench (60 m up), 400 m | 0.36 | **0.24** |
| old port → Asprochori (100 m up), 700 m | 0.65 | **0.45** |
| Mill Ridge → Kato Poli quay, 1.3 km (t 0.6) | 0.81 | 0.90 |
| Mill Ridge → the Rock's top (57 m), 1.3 km | 0.69 | 0.53 |
| Mill Ridge → Temple of Helios (72 m), 1.2 km | 0.59 | 0.40 |

The leg A climb goes from inside the mist (the old port, 4 m) to above it (hairpin 2, 60 m). The rim is
clear as the sun comes up behind, and Kato Poli lies under a white sheet with the Rock and Parthenon
standing out of it.

**Mist banks.** Japan's mist banks are laid over the bay (Madrid 7.3 uses the same helper): 6 soft quads
220 × 50 m, long side east–west, at y 8–22, in x −1,700..−350 and z −230..200. One instanced mesh: 1 call,
12 triangles, off on Low. Shader as in Madrid's 7.3 (Japan's banks): `alpha = 0.35 · fog · noise · edgeFade · smoothstep(25, 60,
camDist) · (1 − smoothstep(800, 1200, camDist))`. They show while `fog > 0.05` and before 9.0–9.5 h.

**Fallback without the layer hook:** the banks alone over the shared fog. The rim is then as hazy as the
bay (Asprochori 65% fogged), and the "climbing out of the mist" moment is softer.

### 7.4 Noon shimmer (time attack, `mirage` hook, High and up)

The inferior mirage on hot asphalt: the road far ahead looks wet and reflects the sky. In the road
material, where the view's elevation angle is under 1.2° and the distance is 70–260 m:
`col = mix(col, horizonColour, 0.35 · heat · fade)`, with `heat = smoothstep(3.6, 4.2, sunI) · (1 − wet)`.
Only around noon and only on High and up. Cost: shader terms. **Fallback:** none.

### 7.5 Storm (optional)

A late-summer thunderstorm crossing the caldera from the west. It is rare in June, so it is not in the
event list; it is here for a later "Meltemi Cup" finale.
- Madrid's `storm` hook supplies Greece's storm colours: zenith `#3a4658`, horizon `#8a8f96`, away
  `#5a6474`, fog `#6a7480`, cloud `#8e949c`, cloudShade `#2a3040`, tint `#d8e0ea`. The sea goes slate:
  `water.colour` lerps 50% to `#2c4656`.
- Madrid's `flash` hook supplies the lightning: `flash = exp(−t/0.07) + 0.6 · exp(−(t − 0.14)/0.06)`,
  strikes 9–16 s apart from a per-race seed, over the sea to the west only, with the same photosensitivity
  limits.
- The weather is the game's `SQUALL` shape.

**Fallback:** the shared storm, without lightning.

### 7.6 Not in Greece

No snow, and no calima: Madrid owns the dust sky, and two dust cities would blur together.

## 8. Particles and small life

All of this is drawn in code: instanced low-poly meshes and points with procedural sprites, no textures.

### 8.1 Birds (1 call: one `InstancedMesh`, 8 triangles each, flapping in the vertex shader)

| Bird | When | Where | Count (Low / Medium / High / Ultra) | Flight |
|---|---|---|---|---|
| Common swift | 17.5–20.5 h | flocks of 8–12 round the Rock's south face, the theatre, Asprochori's bell tower | 12 / 30 / 44 / 60 | 25–30 m/s screaming loops 10–40 m up; sickle wings, span 0.42 m, `#1f1c1a` |
| Yellow-legged gull | 6–20 h | over Kato Poli's quay and the old port; one pair at the cove | 6 / 12 / 18 / 24 | slow glides 15–60 m up; span 1.4 m, white `#f2f2ee` with grey backs `#9ea4a8` |
| Eleonora's falcon | 16–20.5 h | along the north cliffs from the Skala to the cape, hunting the dusk | 2 / 3 / 4 / 6 | fast passes along the cliff face, 40–110 m up; span 1.1 m, `#3a2e2a` |
| Rock dove | 6–19 h | Asprochori's domes and the theatre | 0 / 6 / 8 / 10 | short hops between roofs |
| Bat | 20.3–23 h | round the lamps in both towns | 0 / 6 / 8 / 10 | jittery loops 3–8 m up near lamp heads |

Medium is 51 or fewer at once (17.5–19 h: swifts, gulls, falcons and doves), 408 triangles. Birds never
cross the road below 6 m, so they never meet a car.

### 8.2 Motes (1 call: one `Points` with a per-particle type; off on Low)

| Type | When | Where | Count M / H / U | Look |
|---|---|---|---|---|
| Bougainvillea petals | wind > 0.2, by day | the lanes of Asprochori, Kato Poli's streets near pink bushes | 120 / 180 / 240 | 6 cm, `#c42a78`, tumbling downwind |
| Dust | wind > 0.4 | Mill Ridge and the plateau; 2 dust devils (spinning columns 2–3 m wide, 8–15 m tall, 60 particles each, counted in) | 150 / 240 / 320 | `#cbb896`, alpha 0.25 |
| Grill smoke | 11–15 h and 19–23 h | the tavernas on the quay (x −320, z 40), the old port (−560, −190) and a roof terrace in Asprochori (−1180, −360) | 90 / 120 / 150 | soft grey `#a8a29a` wisps, rising and bending downwind |
| Moths | 20.3–4.5 h | round the lamp heads (9.1) | 40 / 60 / 90 | 2 cm pale specks catching the lamp |
| Kameni steam | always | 3 fumaroles on Kameni's summit (−2560, 42, 300) | 3 × 6 large sprites | faint `#e8e4dc` plumes, alpha 0.12, leaning downwind: at 2.6 km a thin wisp |

Medium is about 400 points at once. Overdraw is small: every sprite is under 0.5% of the screen except
the steam.

### 8.3 Fauna (1 call: one `InstancedMesh` of a merged cat + donkey + goat geometry, each instance collapsing the unused parts; off on Low)

| Animal | Count | Where | Life |
|---|---|---|---|
| Cats | 10 | the quay wall and taverna steps (5), Asprochori's stairs (3), the old port (2) | asleep or sitting; a tail twitch every 5–12 s |
| Donkeys | 3 | hairpin 1's bench, beside the chapel and clear of its crowd (the Skala's donkey path) | standing; head and ears move |
| Goats | 8 | Mill Ridge's plateau, 40–120 m north of the road | grazing, slow walking; their bells are in the sound (10.2) |

About 300 triangles per instance (cat 60, donkey 120, goat 120): 6.3k triangles. Every animal is at least
4 m clear of the corridor, like props.

### 8.4 Small extras (no calls)

- **Windmill sails** turn with `wind` (7.1).
- **The lighthouse flash** (9.5).
- **Heat shimmer over the asphalt** (7.4).
- **Laundry on Asprochori's roofs** sways with the wind: part of the house kit, flagged for the landmark
  designer.

## 9. Night lighting

Night here is the dusk of the sunset events (`lights` 0.35 at 18.9 h, 0.85 at 19.6 h), the start of the
dawn event (0.7, falling to 0.2 by 6.4 h) and the proposed Akropolis by Night (1.0). The lamp, building and sign names below are
fictional type names made of plain Greek words; no real maker, venue or brand.

### 9.1 Lamps (fictional types)

| Type | What | Light | Where |
|---|---|---|---|
| **Fanari Limani** ("harbour lamp") | black cast-iron post, 4.2 m, a four-pane lantern | `#ffb35c` | Kato Poli's quay and streets, the old port (town side) |
| **Kandili Toichou** ("wall lamp") | a bracket lamp on whitewashed walls, 2.8 m up | `#ffc47a` | Asprochori's lanes, houses fronting the road |
| **Lychnos Skalas** ("Skala lamp") | a 1.1 m stone-pier lantern | `#ffb35c` | the Skala's retaining walls and hairpin benches |
| **Girlanda Tavernas** ("taverna garland") | festoon bulbs strung over terraces, 3.5 m up | `#ffd27a` | taverna terraces: the quay, the old port, Asprochori |
| **Provolea** ("floodlight") | ground floodlights | `#ffd9a0` | the monuments (9.6) |

Lamp heads, bulbs and floodlight glows are one billboard batch: 1 call at night, at most 350 quads. They
come on as `lights` exceeds each lamp's own hash threshold (0.2–0.35), so the towns light up lamp by lamp
through the dusk.

### 9.2 Lamp pools on the road (`lampZones`, at most 4 per route)

`side` 1 is the right, −1 the left, 0 both (the crowds' convention in LAYOUT).

```ts
// Helios Run
lampZones: [
  { from: 36,   to: 880,  spacing: 26, side: 0 },  // the Theatre Straight, Agora corner, waterfront, beach road, old port
  { from: 880,  to: 1690, spacing: 32, side: 0 },  // the Skala: Lychnos Skalas on the walls of each leg
  { from: 2100, to: 2412, spacing: 20, side: 1 },  // Asprochori and the Balcony (the caldera side stays open)
],                                                 // Mill Ridge, the rim descent and the cape stay dark: the sun owns them
// Akropolis Ring
lampZones: [
  { from: 0,    to: 560,  spacing: 26, side: 0 },  // Theatre Straight, Agora corner, the Agora climb
  { from: 560,  to: 930,  spacing: 22, side: 1 },  // the Propylaia ramp and the Sacred Way: low lamps on the Parthenon side
  { from: 946,  to: 1300, spacing: 24, side: 0 },  // the Lion Arches and the north-east flank
  { from: 1780, to: 2239, spacing: 26, side: 0 },  // back down the Theatre Straight
],                                                 // the Lykeion sweep is dark: cypress silhouettes against the floodlit Rock
```

The pool colour is `CitySky.lamp` `#ffb35c`.

### 9.3 Windows

In the house atlas's window cells (the landmark designer's 1024² atlas): emissive `#ffc47a × 1.6` where
`hash(window) < lights · 0.55`. That is 19% of windows at sunset, 47% at dusk and 55% at night. Shutters
stay dark. Church windows are `#ffe0a8` and all lit from 19.3 h. Shader term only.

### 9.4 Neon and signs (generic words, plus two fictional names)

A few small signs on the quay and in Asprochori. Emissive in the sign meshes, lit only when `lights > 0.3`.

| Text | Meaning | Colour |
|---|---|---|
| ΤΑΒΕΡΝΑ | taverna | warm red `#ff4a3a` |
| ΨΑΡΟΤΑΒΕΡΝΑ | fish taverna | cool blue `#3ab0ff` |
| ΚΑΦΕ | café | amber `#ffb347` |
| ΟΥΖΕΡΙ | ouzo bar | blue `#3ab0ff` |
| ΠΑΓΩΤΑ | ice creams | pink `#ff6fb0` |
| ΕΝΟΙΚΙΑΖΟΝΤΑΙ ΔΩΜΑΤΙΑ | rooms to let | white `#f4f1ea` |
| a green cross, blinking (0.8 s on, 0.4 s off) | the generic pharmacy sign | green `#3dff9a` |
| «Τα Κύματα» ("The Waves") and «Ηλιονήσι» (the island's name) | fictional taverna names | red and blue |

### 9.5 The lighthouse

The cape's existing `lighthouse` prop flashes white once every 5 s. That is a 0.4 s ramp of a glow
billboard (in 9.1's batch) to 3× bloom. Where the prop has a beam, it sweeps one turn per 5 s, as a light
cone 1.2° wide with alpha 0.08. From the lip it stands 6.3° right of the temple (LAYOUT says 5°) and
3.3° below eye level, 570 m away.

### 9.6 Monuments (Provolea floodlights)

An uplight gradient in each monument's material, driven by `lights` (each monument's own mesh, so no
calls):
`emissive = #ffd9a0 · strength · lights · (0.75 − 0.45 · smoothstep(0, H, yLocal))`, on faces turned
towards the floodlights (`max(dot(N, toLights), 0)`, with the lights in a ring 15 m out at ground level).

| Monument | H | Strength | Note |
|---|---|---|---|
| Parthenon | 14 m | 1.0 | the night skyline's centre; entablature at 0.35 |
| Propylaia | 14 m | 0.65 | |
| Maiden porch temple | 9 m | 0.7 | the six maidens lit from below |
| Theatre | seat rows | 0.3 | a soft `#ffcf8a` wash on the lower rows only |
| Temple of Helios | 9 m | 0.6 | lit in the dusk of the sunset events |
| Balcony church bell tower | 14 m | 0.5 | |

From the Theatre Straight's east half (s 1900) on the night circuit the Parthenon is 6% fogged and the
moon stands 16.5° above it (5.2).

## 10. Soundscape

Everything runs through the game's master bus and Settings volume. Nothing plays before the first user
gesture (the Web Audio autoplay rule), and the playtest runs Chromium with `--mute-audio`, so no test makes
a sound. No file is required: every voice below is synthesized. The optional baked streams are each a 6–10 s
mono loop of about 20–30 KB (Opus, 24 kbps).

### 10.1 Places and beds (`CityAudio`)

```ts
audio: {
  place: (routeId, s) => routeId === 'greece-helios'
    ? (s < 370 ? 'town' : s < 880 ? 'harbour' : s < 2100 ? 'rim' : s < 2412 ? 'town' : 'rim')
    : (s < 560 ? 'town' : s < 946 ? 'rim' : s < 1300 ? 'town' : s < 1780 ? 'grove' : 'town'),
  streams: ['amb_gr_town', 'amb_gr_harbour', 'amb_gr_rim', 'amb_gr_grove', 'amb_night', 'amb_rain', 'amb_crowd', 'amb_glide'],
  beds: { surf: 0.35, wind: 0.6 },
},
```

- `town`: Kato Poli, Asprochori and the Lion Arches.
- `harbour`: the quay, the beach and the old port.
- `rim`: the Skala, Mill Ridge, the rim descent and the cape, plus the Rock's top on the circuit.
- `grove`: the Lykeion garden.

Until the streams are baked, the synthesized `surf` (waves at the cliff foot and on the quays) and `wind`
(the meltemi) beds carry it.

### 10.2 Greek voices (hook `audio`: `CityAudio.extra?(ctx, bus)`, Madrid's proposal)

| Voice | Recipe | When and where | Gain |
|---|---|---|---|
| **Cicadas** | white noise → bandpass 5.2 kHz Q 6 → amplitude-modulated by a 42 Hz pulse train (duty 0.3) → a swell envelope with 8–14 s cycles; a second voice at 4.8 kHz / 38 Hz panned opposite for width | 9.0 h to sunset, `× (1 − smoothstep(18.8, 19.3, hour))`; `grove` 1, `rim` 0.6, `town` 0.3, `harbour` 0.15 | 0.05 |
| **Swifts** | sine 6.5–8 kHz, 60 Hz vibrato of 600 Hz depth, gliding down 400 Hz over 80 ms; bursts of 3–7 calls 40 ms apart, every 2–6 s, panned across | 17.5–20.5 h, `town` and `rim` | 0.04 |
| **Goat bells** | 3 partials (f, 2.76 f, 5.4 f) with f 1.15–1.9 kHz, decays 0.6 / 0.35 / 0.2 s; struck in clusters 0.3–1.2 s apart (a goat walking), 3–5 bells | Mill Ridge, Helios s 1690–2100, by day and dusk | 0.03 |
| **The Balcony's church bell** | 7 strokes 2.2 s apart; partials 0.5, 1, 1.19, 1.5, 2, 2.52, 3 × 392 Hz, decays 6, 4.5, 3, 2.5, 2, 1.5, 1 s; distance-attenuated from (−1240, 111, −306) | once per race in the sunset events, starting at s 2250, just before the Balcony (s 2272–2412); optional baked `sfx_gr_bell` | 0.08 |
| **Scops owl** | sine 1,250 Hz, 0.14 s (15 ms attack, 60 ms release), every 2.4–2.8 s for 20–60 s, then 30–90 s silence | 21.0–5.0 h, `grove` and the towns' edges | 0.025 |
| **Harbour** | water lapping (noise lowpass 600 Hz, bursts every 1.2–2.5 s); rigging tinks (2.2–3.4 kHz pings every 4–9 s); gull calls (1.2 → 0.8 kHz glide with 3 harmonics, 0.35 s, every 5–15 s, by day) | `harbour` | 0.03 |
| **Meltemi gusts** | the `wind` bed's gain × (1 + wind) with 8–15 s gusts of +40% | `rim` | the bed's |

Node graphs are built once at race start and gated per place. CPU stays on the audio thread.

### 10.3 By route

- **Helios Run (sunset):**
  - the theatre crowd (`amb_crowd`) and the town;
  - the quay's lapping and gulls;
  - cicadas fading on the Skala;
  - goat bells and the meltemi on Mill Ridge;
  - swifts round Asprochori;
  - the Balcony's bell as the player arrives;
  - the glide wind (`amb_glide`) over Icarus Cove;
  - the crowd on the temple steps.
- **Akropolis Ring (morning):** cicadas in the Lykeion, the town and the wind on the Rock.
- **Akropolis by Night:** `amb_night`, the scops owl in the Lykeion and the tavernas' murmur on the
  straight.

## 11. Cost by quality preset

Items this document owns. The trees are measured (3.4); the rest is counted from the specs above.

| Item | Calls | Low | Medium | High | Ultra |
|---|---|---|---|---|---|
| Scenery, p95 (max), Helios / Akropolis | per cell and kind | 41 (46) / 47 (50); 112k / 121k tris | 65 (74) / 86 (90); 270k / 293k | 90 (98) / 109 (114); 380k / 440k | 96 (103) / 111 (119); 406k / 500k |
| Scenery shadow casters | 3–4 (shadow pass) | 8k tris at p95 | 23k | 50k | 67–73k |
| Sea ring | 1 | 720 tris | 720 | 720 | 720 |
| Birds | 1 | 20 (160 tris) | 51 (408) | 74 (592) | 100 (800) |
| Motes | 1 | off | about 400 points | about 600 | about 800 |
| Fauna | 1 | off | 21 (6.3k tris) | 21 | 21 |
| Mist banks (dawn only) | 1 | off | 12 tris | 12 | 12 |
| Night billboards (lamps, bulbs, glows, lighthouse) | 1, night only | ≤ 350 quads | ≤ 350 | ≤ 350 | ≤ 350 |
| Glitter, whitecaps, ground patterns (G2) | 0 | off | on | on | on |
| Olive silver flash, mirage | 0 | off | off | on | on |
| Rock paint (G1), flower blobs, windows, floodlights, neon, the water fade | 0 | shader terms | | | |

**Against LAYOUT's Medium budget** (about 190–200 calls, 300–500k triangles in view):
- LAYOUT counts the city's own items at about 75–80 calls, of which "vegetation 8". Replace those 8 with
  the measured p95: the city becomes about 132–137 (Helios) and 153–158 (Akropolis) calls at the busiest
  5% of frames. The medians are 118–123 and 109–114.
- Add this document's 4 calls by day (ring, birds, motes, fauna), +1 at dawn, +1 at night.
- The cars, effects and UI come on top, as on the shipped routes. The coast's playtest frame on Medium is
  191 calls, and the shipped routes' scenery p95 is 84–108 calls, against Greece's 65 and 86.
- So a Greek Medium frame should land near the shipped coast's. Check it with the draw-call
  readout and the playtest's grid and mid-race frames (Japan DESIGN 2.11).
- Triangles: the scenery p95 is 270k and 293k (the Corniche: 300k). This document adds about 8k (fauna
  6.3k, ring 0.7k, birds 0.4k, billboards 0.7k at night).

If a frame goes over 200, cut in 3.4's order: far rocks (−5 to −7), then the scenery distance (−4 to −6),
then the motes (−1).

**Memory and download.** Everything is made at load in code:
- the crest grid: about 50 KB of CPU memory;
- 4 procedural sprites of 4 KB each and Japan's 128² mist noise: well under 1 MB of GPU memory.

Download: about 15 KB of code. The optional baked streams add about 25 KB each. First playable frame and
build size are unaffected.

## 12. Changes proposed to LAYOUT.md and the framework

### 12.1 To LAYOUT.md

1. **Scenery kinds (4.2).** "olive, cypress, bush, rock" becomes "olive, cypress, pine (Aleppo shape),
   bush, rock, agave". `land.biome` gains `village` (Asprochori) and `plateau` (the rim plateau) (2.2).
   The zones are made exact by 3.2's `pick`. One zone changes: the plateau north of Mill Ridge gets
   vines (kouloura), thyme, rock and agaves instead of olive groves (3.2).
2. **Vegetation cost (4.6).** "vegetation 8 calls, 60–90k" becomes the measured figures on Medium:
   - Helios Run: 51 / 65 / 74 calls and 131k / 270k / 286k triangles (median / p95 / max);
   - Akropolis Ring: 42 / 86 / 90 calls and 146k / 293k / 326k triangles.

   The shipped Corniche, measured the same way, is 81 / 98 / 116 calls. The city total on Medium becomes
   about 132–158 calls at p95 (11).
3. **The cypress rows (4.2).**
   - The Theatre Straight avenue follows the road at 6 m beyond the corridor (37 trees, `atmo/rows.json`),
     not fixed lines. It has gaps at the theatre's front, the grid crowd and the Dig Ramp's flight.
   - The temple's five cypresses go on its south edge, out of the lip's line to the sun.
   - The Skala benches get three cypresses behind each chapel.
4. **The Helios Run's sun (1, 4.5, 6).** "18:43, `sunYaw` −0.10, the sun 5° up exactly behind the columns"
   becomes "a sweep from 18.68 to 19.08 h, `sunYaw` −0.156". The sun is 1.2° up on the temple's bearing
   at the lip, 3.9° above its roof, with its glitter road behind the columns. Its lower edge touches the
   sea as the leader lands the Stair Jump, and it is two-fifths sunk at the line (5.2). From the lip the
   temple is below eye level, so the sun cannot be behind the columns unless it has set.
5. **Akropolis Drift (6):** 17.55 → 18.15 h, `sunYaw` −0.35, so golden hour falls mid-event (5.2).
6. **Three optional events (6):** Helios Dawn, Akropolis by Night and Beat the Sun to the Temple (6.1).
7. **`paint` (3.2).** The sketch writes linear values (`[0.42, 0.24, 0.18]` shows as `#ad8676`). Use 2.3's
   constants. The bands become height-structured: a dark foot, rust, banded ash and tuff, and a cream
   pumice cap above 80 m. The old port gets its black beach.
8. **The grid shot (5).** At the grid the theatre (bearing −165.5°) and the Parthenon (172.9°) are 74° and
   96° right of the heading (−91.1°). The chase camera's half-width is about 46°, so neither is in its
   view. They belong to the title shot (`TitleShot.side: 1`, looking right) and the replay director. The
   chase view at the grid frames Kameni dead ahead, the sun 16° left and the temple 14° right over the gold
   bay, which is just as good a first frame.
9. **The far islands (3, 4.4)** need the sea ring (5.4) to be seen. The north-western island is 4.9 km
   from the grid, beyond Medium's 3.6 km far plane.
10. **Lamps:** the routes' `lampZones` (9.2).

Not changed: every coordinate, route, ramp, ring, crowd, landmark and gate in LAYOUT.

### 12.2 Greece only, inside the framework

No engine change is needed for:
- `sky.ts` (the key tints, `lamp`, `fogScale` 1);
- `CityWater` (4.1, without `bed`);
- `land.biome`, `land.trees` and `land.paint` (returning `true` until G1 exists);
- `kit.scenery`: six kinds, radii, TV bands, ground styles and `pick`;
- the routes' `lampZones`;
- `city.audio`: places, streams and beds;
- the art extras: the Aleppo pine and agave shapes, birds, motes, fauna, the night billboards, the sea ring
  (if the lead doesn't share one), and the window, neon and floodlight terms in Greece's own materials.

### 12.3 Needs the lead (engine changes), each with a fallback

| Tag | Change | Used in | Without it |
|---|---|---|---|
| `ring` | Madrid's shared low horizon ring, plus a live crest table (crest, base, distance per bearing), a sea band with a glitter streak, and the water plane fading out at 0.85–0.94 · far | 5.4 | Greece's art draws its own ring (the same 1 call); the water fade still needs `water.ts`. With no ring at all: 5.3's fog floor, invisible islands, the sun setting into haze |
| `rows` | `SceneryKit.rows?(track)`, joining the same cells, LODs and checks (Madrid's) | 3.2 | `pick` returns `cypress` in a thin `roadDist` window along the straight: a loose line |
| `wind` | `WeatherKey.wind?` (default 0), interpolated; a `uWind` sway uniform; the water's normal-scale rule including it; the olive flash | 4.1, 7.1, 3.3 | the shared sway, a calm-looking sea |
| `fogLayer` | `dwFogLow` and `dwFogFall` uniforms in the height fog (defaults 1.25 and 0.012) | 7.3 | the mist banks alone; the rim as hazy as the bay |
| `rockPaint` | `paint` may return `'rock'` → tone −1 → the rock shader keeps 85% of the painted colour (G1) | 2.3 | the caldera bands at 45%, muddy |
| `patterns` | 4 ground patterns in the terrain shader, chosen per vertex (G2) | 2.4 | vertex colours only |
| `colour` | `SceneryKit.colour?(kind, tint, out)` in place of the shared jitter | 3.3 | the shared jitter: all bushes green, all rocks the one grey |
| `bloom` | an `aFlower` vertex attribute: flower blobs take the instance colour, leaves keep theirs | 3.3 | needs `colour`; without it whole bushes take the flower colour |
| `bed` | `CityWater.bed?: { shallow, deep, depth }` for the terrain's underwater colours | 4.1 | the shared bed; a blue-green cove |
| `glitter` | the sun-sparkle term in `water.ts` | 4.2 | the material's own highlight |
| `whitecaps` | the foam-fleck term in `water.ts`, keyed on `wind` | 4.2 | no whitecaps |
| `mirage` | the inferior-mirage term in the road material | 7.4 | none |
| `storm`, `flash` | Madrid's: city storm colours and lightning | 7.5 | the shared storm, no lightning |
| `audio` | `CityAudio.extra?(ctx, bus)` (Madrid's) | 10.2 | the surf and wind beds, plus baked streams if made |

None is needed for Greece to work. In order of value for the look: `ring`, `rockPaint`, `wind`, `rows`,
`fogLayer`, `colour` + `bloom`, `bed`; the rest is polish.

## 13. Scratch scripts

All in `docs/cities/greece/atmo/`. Run them from that folder with
`node_modules/.bin/tsx <file>`. They import the layout tools in `../tools/` and the
game's code read-only.

- `kinds-existing.ts`: triangle counts of the game's own kinds.
- `kinds.ts`: the `agave` and `aleppo` shapes, and their triangle counts and sizes. `reach.ts`: how far
  each reaches from its base (the radii in 3.1).
- `simlog.ts`: the game's AI driver on both routes. It writes `simlog-greece-{helios,akropolis}-
  {albatross,puffin}.json`: the car every 0.5 s. The Albatross does the sprint in 89.1 s and reaches the
  lip at 69.5 s.
- `sun.ts`: sun and moon bearings and elevations along both routes for every event, the glide table, and
  `solve()` for a wanted bearing and elevation (5.2).
- `straight.ts`: the Theatre Straight's samples on both routes. `rowcheck.ts`: the first row check, which
  found LAYOUT's fixed lines on the road. `rows.ts`: the final rows, written to `rows.json` with their
  clearances (3.2).
- `scatter.ts`: the kit (biomes, `pick`, rows, the far-band rule) placed and counted per preset from the
  race camera (3.4). Output in `scatter-out.json` and `scatter-run.txt`. Its `NOFAR` and `PRESETS`
  environment variables reproduce the cut measurements.
- `calib.ts`: the same counter on the shipped routes, using the game's own `placeScenery` (3.4).
- `tints.ts`: the full Greek keys (`GREECE`), the shared keys, the derived `KeyTint[]`, and `tod.ts`'s
  blend (5.1). It writes `keys.json`. `palette.py` turns that into `palette.png`, the shared and Greek
  palettes side by side.
- `fog.ts`: fog on the sightlines and the far plane, shared against Greek (5.3). `mist.ts`: the dawn mist
  with the proposed fog layer (7.3).
