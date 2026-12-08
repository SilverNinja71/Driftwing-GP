# Madrid: layout (the anchor for every Madrid specialist)

Area **Madrid**. Sprint **Paseo Dorado** (3,972 m). Circuit **Anillo de La Caldera** (2,494 m a lap).
Hero landmark **La Caldera**, an original football stadium with no club, crest or club colours.

Everything here was measured on tracks built by the game's own `Track` class (a scratch copy of `src/`, with
Madrid's height function swapped in). Nothing in `/home/user/driftwing-gp` was changed.

| File (all under `docs/cities/madrid/`) | What it is |
|---|---|
| `LAYOUT.md` | this document |
| `map.png` | the placement map: both routes, terrain shading, the canal, every landmark, ramp, ring and crowd |
| `landmarks.json` | the landmark boxes drawn on the map (centre x, z; size w along x, d along z) |
| `sim/madridTerrain.ts` | the height functions (pasted in section 3) |
| `sim/madridRoutes.ts` | both RouteDefs, generated from a few constants (`paseoDorado()`, `anilloCaldera()`) |
| `points.txt` | the resolved control points of both routes (pasted in section 2) |
| `sim/stats.ts`, `sim/circ.ts`, `sim/run.ts` | the geometry check (length, radii, grades, self-intersections, gates, checkpoints) |
| `sim/layout.ts` → `ramps.txt` | exact ramp lips, landings, glide profiles and ring positions |
| `sim/drive.ts`, `sim/drive2.ts` → `drive.txt` | the game's AI pilot driving each route headless (copied from `scripts/sim.ts`) |
| `sim/current.ts` → `sim/current-routes.txt` | the same stats for the five current routes |
| `tools/map.py` | draws `map.png` from `map.json` (dumped by `sim/dump.ts`) and `landmarks.json` |

Run any check from `sim/`: `./node_modules/.bin/tsx circ.ts`, `./node_modules/.bin/tsx run.ts paseoDorado 50`,
`./node_modules/.bin/tsx layout.ts`, `./node_modules/.bin/tsx drive.ts paseo albatross 1`.

## 0. Framework: what I assumed

`docs/cities/FRAMEWORK.md` did not exist while this was written (only
`japan/design/` with map images of the current routes). So Madrid is designed against the current pipeline
(`RouteDef` in `track.ts`, terrain chunks, `roadMesh` gantries, the 4 m scenery clearance in
`sceneryLayout.ts`), plus these additions. If the Japan framework names them differently, map the names; the
geometry stands.

1. **Per-city frame and ground.** The city module supplies `naturalHeight(x, z)` (here `madridHeight`) to
   `Track`, the terrain mesh and the scenery layout, exactly as the scratch copy does through a one-line
   hook. Theme `'city'` (already in `Theme`).
2. **Ramps** (`RampDef`): `{ at: [x, z] (lip), land: [x, z], minSpeed?, minApex? }`. A ramp is a wing gate
   whose kicker is always up and spans the full road (22 m long, 1.4 m lip), so every car, AI included,
   launches. The flight is the existing glide (lip to landing, apex from terrain clearance or `minApex`),
   which opens the wing for free. A ramp's glide counts as a shortcut for checkpoint placement (no
   checkpoint between lip − 6 m and landing + 6 m), like a gate's.
3. **Rings** (`RingDef`): `{ at: [x, y, z], yaw, radius: 5.5 }` at a glide's midpoint, facing along the
   glide. Fly through for a reward. Rings sit inside glide tubes, so they never break the clearance rules.
4. **`WingGateDef.minApex`**: La Caldera's gate asks for 12 m (the terrain alone gives 8.3).
5. **Per-side barriers and open edges.** `barrierZones` entries may carry `side: 'left' | 'right'`, and
   `openEdges: [{ from, to, side }]` removes the collision wall on that side. A car over the edge falls into
   water (`surface: 'water'`, the existing `splash` event) and respawns.
6. **Overhead spans** tied to the road (the underpass lid, Las Gemelas' sky-bridge, the old bridge's land
   arch over the run-off) are checked for vertical clearance (at least 5.5 m over the road, 4 m over a
   glide tube) instead of the horizontal 4 m rule.
7. **Water as a straight ribbon** (like `river.ts`), not the 9 km sea plane: the canal is the only water.
8. **A horizon band**: a 360° canvas-painted silhouette strip beyond the far plane, for the Sierra's snow
   crests and the far city skyline (Medium's far plane is 3,600 m; the Sierra's crest is 3.6–5 km out).
9. **Crowd spots** as data: `{ at: [x, z], yaw, count }`, instanced.
10. **A fixed cinematic camera per gate** for the race intro and replays (the stadium's is in section 4).

## 1. Concept

**The fantasy.** You blast out of a cluster of copper-and-glass towers, fly a railway cutting, and wing straight through the roaring bowl of a 60-metre-deep football cauldron before diving under a plaza, sliding
round a goddess's fountain and tearing down a canyon of belle-époque neon. Where the Gran Vía ends the
city's edge falls away: you launch off the brow of the Cuesta into the setting sun, glide over the palace
gardens and finish on a river beach where fountains leap beside the road.

**Visual identity among the ten cities.** Madrid is the **golden plateau city**: warm terracotta, ochre and
cream stone, slate-blue domes, gilded statues, copper, with teal as the only cool accent (the stadium's LED
ribbon, the fountains, the canal). It is the only city that is a mid-rise ornate capital on a cliff edge:
New York is a glass canyon at sea level, Rome is ancient ruins, Greece is whitewash and sea, Venice is
lagoon, the bay city is fog and hills, Japan is neon and shrines. Its three signatures no other city has:
a stadium you fly through, a 37 m drop from the old city to a river beach on one straight, and a snowy
sierra on the northern horizon above a hot sunset to the south-west.

**Names (all original).** Districts in race order: **Las Torres del Norte** (the tower district, start),
**Las Gemelas** (twin towers joined by a sky-bridge), **the Glorieta del Globo** (a bronze armillary globe
on an island), **La Caldera** (the stadium) and its ring road **the Ronda de La Caldera**, **the Plaza de la
Columna** (the underpass), **the Gran Paseo**, **the Plaza de la Diosa** (the goddess fountain), **the Gran
Vía**, **the Plaza de España**, **the Cuesta** (the long descent), **the River Bend**, **the Playa de los
Surtidores** (the river beach with its jets) and **the Puente de las Nueve Lunas** (the old bridge).

**Signature cinematic moment: the flight through La Caldera.** About 21 s into the sprint (s = 708 m;
s = 1,564 m on each circuit lap) the road on the stadium's north plaza peels left onto the Ronda. Held
straight at 120–160 km/h, the car hits the gate's kicker at (4, 53.0, −1,012) heading due south and leaves
over the stadium's low, sunken north end. For about 5 s (224 m) the camera looks down into a floodlit
bowl: the pitch 27 m below, the east and west grandstands towering on both sides (48 m above the plaza, 62 m above the pitch, 35 m above the car), packed with fans in a terracotta, ochre and teal mosaic, flares in the GP's
colours, the teal LED ribbon round the roof rim racing the car, the east stand's copper louvres burning
in the low south-western sun. Ring B hangs over the centre spot at (4.6, 65.0, −900). Ahead, past the
south stand, the Gran Paseo runs dead straight to the column on the Plaza de la Columna and, a kilometre
on, the triumphal Puerta del Poniente. It is unforgettable because no other race in the game puts you
inside a building, between its stands, with thousands of fans below and on both sides, and because it is a choice:
the rivals who brake for the Ronda reappear beside you on the south plaza as you land.

## 2. Routes

Width 14 m on both routes (the game widens curves itself: `halfW = 7 + clamp(|k|·70, 0, 3)`), shoulder
2.6 m (default), `minY: 2`, default barrier `'concrete'`. Heights follow the ground except where a control
point gives `y` (the two rail humps and the Cuesta's brow). Both routes reuse the same stretch from the
towers to the stadium (`towersToCaldera()` in `madridRoutes.ts`), so their scenery is shared.

### 2.1 Paseo Dorado (sprint, 3,972 m, 73 control points)

| s (m) | Stretch | What the player does | Barrier |
|---|---|---|---|
| 0–36 | Las Torres del Norte | grid, heading due south between four towers | concrete |
| 36 | **start line** (0, 58.3, −1,664) | | |
| 170–290 | **R1, Salto del Ferrocarril** | the whole pack flies the rail cutting under Las Gemelas' sky-bridge, through **Ring A** | stone 180–270 (bridge parapets) |
| 340–540 | **Glorieta del Globo** | right, left round the globe's island, right (R42–58) | stone · **drift zone** |
| 540–708 | the Gran Paseo north | flat out at the stadium | concrete |
| 708 → 1,046 | **wing gate over La Caldera** (or the Ronda below) | the signature flight, **Ring B** | |
| 715–1,060 | **Ronda de La Caldera** | R18 left, 114° right sweep (R83), R16 left | concrete (crowd fences behind) · **drift zone** |
| 1,146–1,422 | **Plaza de la Columna underpass** | down 8 m at 12%, 100 m under the plaza, up | concrete (retaining walls) |
| 1,422–1,850 | the Gran Paseo south | the fastest stretch, 250+ km/h | concrete |
| 1,850–1,965 | **Plaza de la Diosa** | 83° right round the fountain (R29) | stone · **drift zone** |
| 1,965–2,690 | **the Gran Vía** | neon canyon; a left-right kink at the Plaza del Cine (R100–119) | concrete |
| 2,690–2,790 | **Plaza de España** | 52° left (R43) into the Cuesta | stone |
| 2,830–2,990 | **R2, Balcón de la Cuesta** | launch off the brow into the sunset | |
| 2,790–3,420 | **the Cuesta** | 630 m straight, down 37 m (up to −11.3%), aimed at the setting sun | guardrail |
| 3,420–3,515 | **the River Bend** | 54° left (R36–51) onto the promenade | stone |
| 3,515–3,972 | **the promenade (danger)** | the canal drops 7 m on the right with no wall | left concrete, **right open** |
| 3,690–3,810 | **R3, Salto de las Fuentes** | over the beach jets, through **Ring C** | |
| 3,942 | **finish line** (−1,433, 7.0, 813) | | |
| 3,972–4,302 | run-off | on along the promenade through the old bridge's land arch; the first finisher stops 250 m past the line (z ≈ 1,063) | stone |

**Control points** (`[x, z]` or `[x, z, y]`, metres; generated by `sim/madridRoutes.ts`, rounded to 0.1 m):

```text
@@POINTS@@
```

**RouteDef extras** (in `paseoDorado()`):

```ts
{ id: 'madrid-paseo', name: 'Paseo Dorado', area: 'Madrid', theme: 'city', closed: false,
  width: 14, barrier: 'concrete', minY: 2, checkpointSpacing: 360, startWing: 0.5,
  wingGates: [{ launch: [0, -1010], land: [0, -788], minApex: 12 /* new */ }],
  barrierZones: [
    { from: 180, to: 270, kind: 'stone' },      // the rail bridge's parapets
    { from: 340, to: 540, kind: 'stone' },      // the Glorieta del Globo
    { from: 1850, to: 1965, kind: 'stone' },    // the Plaza de la Diosa
    { from: 2690, to: 2790, kind: 'stone' },    // the Plaza de España
    { from: 2790, to: 3420, kind: 'guardrail' },// the Cuesta, through the gardens
    { from: 3420, to: 3515, kind: 'stone' },    // the River Bend's parapet
    { from: 3515, to: 3972, kind: 'concrete', side: 'left' /* new */ }, // the beach side
    { from: 3515, to: 3972, kind: 'none', side: 'right' },              // the canal side
  ],
  openEdges: [{ from: 3530, to: 3942, side: 'right' }],                 // new: no wall above the canal
  driftZones: [
    { from: 340, to: 540, name: 'Glorieta del Globo' },
    { from: 715, to: 1060, name: 'Ronda de La Caldera' },
    { from: 1850, to: 1965, name: 'Plaza de la Diosa' },
  ],
  runoff: { stopAt: 250, barrier: 'stone', legs: [
    { len: 120, curv: 0, grade: 0 }, { len: 120, curv: 0, grade: 0 }, { len: 90, curv: -0.8, grade: 0 } ] },
  ramps: [ /* new: see 2.3 */ ], rings: [ /* new: see 2.3 */ ] }
```

`checkpointSpacing` is 360 because 330 put two checkpoints on the same sample right after the gate's
shortcut (the game moves any checkpoint inside a shortcut to its end). With 360 the checkpoints are at
s = 396, 1,060, 1,116, 1,476, 1,836, 2,196, 2,556, 2,916 (2,997 once R2's glide counts as a shortcut),
3,276, 3,636 and the finish, 3,942.

**The danger stretch.** On the promenade the canal's east wall is at x = −1,446 for its whole length (the
river runs dead straight in its stone canal), the road's centre at x = −1,433, so past the right shoulder
there are 3.4 m of granite and a 7 m drop to the water. No barrier mesh, no collision wall (`openEdges`)
from s = 3,530 to the finish. On the left, sand-coloured concrete blocks and crowd fences at the beach.
R3 sits in the middle of it: land crooked and you are in the river.

**Start grid.** Line at s = 36 m, (0, 58.3, −1,664), heading due south (yaw +π/2, compass 180°). Six cars in
three rows reach back to s ≈ 12 (z ≈ −1,688), on the dead-straight, level Gran Paseo (grade −0.2%).
**Finish** at s = 3,942, (−1,433, 7.0, 813), heading south; the gantry spans the promenade with the beach
crowd on the left and the old bridge 87 m beyond.

### 2.2 Anillo de La Caldera (circuit, 2,494 m a lap, 52 control points, clockwise)

| s (m) | Stretch | Barrier |
|---|---|---|
| 0 | **start/finish line** (−280, 52.3, −1,000), heading due north on the Paseo de las Acacias | concrete |
| 0–640 | the Acacias north, over the rail cutting (bridge, s ≈ 445–495) | stone 430–510 |
| 640–700 | **Esquina del Norte**: 84° right (R23) | concrete |
| 700–905 | the Avenida de las Torres, east between the towers | concrete |
| 905–950 | **Puerta del Norte**: 84° right (R23) onto the Gran Paseo | concrete |
| 1,026–1,146 | **R1** and **Ring A** over the rail cutting (bridge 1,050–1,110) | stone 1,010–1,110 |
| 1,195–1,390 | **Glorieta del Globo** | stone · **drift zone** |
| 1,564 → 1,902 | **wing gate over La Caldera**, **Ring B** | |
| 1,565–1,910 | **Ronda de La Caldera** | concrete · **drift zone** |
| 1,945–2,265 | **Las Esquinas del Coso**: 84° right (R20) just short of the underpass, the short Calle del Coso west, 84° right (R20) | concrete · **drift zone** |
| 2,265–2,494 | the Acacias north to the line | concrete |

The lap is flat (51.4–59.0 m, 2.1% at most) and all right-handers bar the left flicks in the Glorieta and
at the stadium's poles. Grid: from the line back to z ≈ −970 on the straight Acacias (245 m of straight
behind the line).

```ts
{ id: 'madrid-anillo', name: 'Anillo de La Caldera', area: 'Madrid', theme: 'city', closed: true,
  width: 14, barrier: 'concrete', minY: 2, checkpointSpacing: 300, startWing: 0.5,
  wingGates: [{ launch: [0, -1010], land: [0, -788], minApex: 12 }],
  barrierZones: [
    { from: 430, to: 510, kind: 'stone' }, { from: 1010, to: 1110, kind: 'stone' }, { from: 1195, to: 1390, kind: 'stone' } ],
  driftZones: [
    { from: 1195, to: 1390, name: 'Glorieta del Globo' }, { from: 1565, to: 1910, name: 'Ronda de La Caldera' },
    { from: 1945, to: 2265, name: 'Las Esquinas del Coso' } ],
  ramps: [ /* R1 */ ], rings: [ /* A, B */ ] }
```

Checkpoints (spacing 300, no duplicates): s = 300, 600, 900, 1,200, 1,500, 1,916, 2,100 and the line.

### 2.3 Wing gate, ramps and rings

All measured from the built tracks by `sim/layout.ts` (output in `ramps.txt`). Lip and landing heights
are road heights; the glide leaves 1.4 m above the lip (1.15 m on the gate's kicker). Yaw is the game's
heading angle (from +x towards +z); compass 180° is due south.

| | Lip (x, y, z) at s | Landing (x, y, z) at s | Span | Apex | Heading | Kit |
|---|---|---|---|---|---|---|
| **Gate: La Caldera** | (4.0, 53.0, −1,011.8), s 708 (circuit 1,564) | (5.2, 51.7, −787.6), s 1,046 (circuit 1,902) | 224 m | 8.3 computed → **12** (`minApex`) | 180°, yaw 1.566 | the existing kicker, in the right lane (the road turns left) |
| **R1 Salto del Ferrocarril** | (0, 58.4, −1,530), s 170 (circuit 1,026) | (0.2, 57.4, −1,410), s 290 (circuit 1,146) | 120 m | 5.9 → **7** | 180°, yaw 1.569 | the rail bridge's raised granite crown, 22 m, teal chevrons; `minSpeed: 20` so the whole starting pack flies |
| **R2 Balcón de la Cuesta** | (−914.0, 43.8, −39.2), s 2,830 | (−1,043.6, 35.7, 54.6), s 2,990 | 160 m | 6.2 → **9** | 234°, yaw 2.515 | a timber-and-steel mirador deck on the brow, 22 m, `minSpeed: 22` |
| **R3 Salto de las Fuentes** | (−1,433.0, 7.0, 561.1), s 3,690 | (−1,433.0, 7.2, 681.1), s 3,810 | 120 m | 5.5 → **6** | 180°, yaw 1.571 | a sand-coloured concrete beach kicker between fountain jets, 22 m |

| Ring | Centre (x, y, z) | Height | Facing | Framed by |
|---|---|---|---|---|
| **A** | (0.1, 65.6, −1,470.0) | 7.6 m over the road, 17.3 m over the tracks in the cutting | south (yaw 1.569) | Las Gemelas' sky-bridge 57 m behind it and 42 m above the road; a train passing beneath |
| **B** | (4.6, 65.0, −899.7) | 27.2 m over the pitch's centre spot | south (yaw 1.566) | the two grandstands, the floodlit crown |
| **C** | (−1,433.0, 13.8, 621.1) | 6.8 m over the road | south (yaw 1.571) | a curtain of 8–14 m jets on the beach side, the canal on the other |

R2 has no ring on purpose: three rings is the brief's maximum, and the Cuesta's moment is the view.

Height over the road (or ground) along each glide, every eighth of the span:

```text
@@RAMPS@@
```

**What must stay clear.** Each glide tube is 4.6 m either side of its lip-to-landing line; scenery keeps
another 4 m (`GLIDE_HALF_WIDTH` + clearance). La Caldera is the exception the framework must allow: the
glide crosses the building. Its north and south ends are **sunken** (the terrain bowl is their rake: from
plaza level at the façade down 14 m to the pitch), so the glide is 3.5 m over the ground 28 m in, 7.7 m at
56 m, 13.5 m at the centre. No roof, mast, flag or screen within 8.6 m of x = 4.6 (the glide line) at any
height below the glide profile + 4 m; the east and west stands' roofs stop at |x| ≥ 40.

### 2.4 Verification

Measured on the built `Track` (2 m samples, the game's smoothing, grade limiter and speed profile):
length, control points, minimum radius on the centre line (and on the racing line), steepest grade (and
over 50 m), climb and descent, height range, metres on bridges, checkpoints, speed profile, the gate's
geometry, and a self-intersection test (any two samples at least 80 m apart along the road whose corridors
overlap). Then the game's AI pilot (`AIDriver`, car `albatross`, skill 1, glides off) drove every route
headless.

```text
@@STATS@@
```

The five current routes, same script:

```text
@@CURRENT@@
```

| Route | Length | Min R (line) | Max grade (50 m) | Climb / descent | Bridges | AI run (albatross) |
|---|---|---|---|---|---|---|
| **Madrid Paseo Dorado** (sprint) | 3,972 m | 16.1 (21.2) | 12.4% (11.0%) | 10 / 61 m | 26 m | **93.5 s**, 0 impacts, 0 respawns, top 255 km/h |
| **Madrid Anillo de La Caldera** (circuit) | 2,494 m | 15.5 (17.5) | 2.1% (1.9%) | 9 / 9 m | 54 m | **≈72 s a lap** (two laps in 144.5 s), 0 impacts, 0 respawns |
| Corniche (sprint) | 3,546 m | 13.5 (6.7) | 13.0% (13.0%) | 35 / 66 m | 0 | 101.9 s, 2 impacts |
| Gull Point (circuit) | 2,244 m | 15.8 (10.3) | 13.0% (13.0%) | 48 / 48 m | 0 | ≈62 s a lap (two in 123.6 s) |
| Porto (circuit) | 1,168 m | 12.3 (10.7) | 5.1% (4.7%) | 5 / 5 m | 170 m | not run |
| Greywater Pines (sprint) | 3,690 m | 18.8 (15.9) | 12.2% (12.0%) | 123 / 137 m | 0 | 92.7 s, 0 impacts |
| Halvard Pass (sprint) | 2,604 m | 22.5 (15.9) | 12.6% (12.1%) | 199 / 32 m | 0 | not run |

Reading it: Madrid's tightest corners (R16–18 at the stadium's poles) sit between the Corniche's hairpins
(R13.5) and Greywater's (R18.8); its steepest grade (the underpass ramps, 12.4%; the Cuesta reaches 11.3%)
is under the current routes' 13%; no self-intersections; the sprint takes the AI as long as Greywater. The
gate's road-around is 338 m against a 224 m span (1.51×, the test wants more than 1.15×), and the span is
inside the tests' 120–230 m. The road's speed profile reads 69 km/h at the lip only because the Ronda's R18 corner starts 20 m later; a player going for the gate arrives at 120–160 km/h, as at the Corniche's gates.

## 3. Terrain and water

### 3.1 The height function

The old city stands on a plateau at 44 m (the goddess fountain), rising 0.9% to the north (the towers stand
at 58 m) and falling 0.4% to the south. Its western edge is an escarpment, 250 m wide and 37 m high
(15–17%), that widens to 415 m (9–10%) in the Cuesta's valley at z = −60. At its foot lies the river park, a
flat terrace at 7 m, then the canal (water at 0, bed at −3.5, vertical walls at x = −1,446 and −1,494), then
the west bank's terrace and the wooded Casa de Campo hills. The stadium's bowl, the rail cutting and the
underpass slot are carved into the plateau. Pure TypeScript like `region.ts`; `Simplex`, `clamp`, `lerp`
and `smoothstep` are the game's own (`src/core`).

```ts
@@TERRAIN@@
```

Sampled heights (m):

| Where | (x, z) | y |
|---|---|---|
| start grid | (0, −1,664) | 58.2 |
| rail cutting floor / its banks | (0, −1,470) / (0, −1,490) | 48.2 / 57.4 |
| stadium north plaza / pitch / south plaza | (0, −1,040) / (0, −900) / (0, −770) | 53.3 / 37.8 / 51.5 |
| underpass floor / the plaza beside it | (0, −550) / (20, −550) | 41.8 / 49.9 |
| goddess fountain / Plaza de España | (−48, 0) / (−800, −10) | 43.5 / 43.8 |
| temple / palace / basilica on the plateau's edge | (−950, −220) / (−980, 450) / (−1,000, 610) | 46.4 / 42.9 / 41.2 |
| promenade, beach, west terrace / canal bed | (−1,433, 600) … (−1,550, 600) / (−1,470, 600) | 7.0 / −3.5 |
| Casa de Campo | (−2,000, 0) / (−2,600, −500) | 23.4 / 78.7 |
| the Sierra | (0, −3,600) / (−800, −4,200) / (0, −4,800) | 241 / 314 / 479 |
| eastern hills / the meseta to the south | (3,000, −800) / (0, 3,000) | 79 / 24 |

The lowest ground anywhere off the canal (a 25 m scan of ±4 km) is 6.5 m, so the canal is the only water.

### 3.2 Water

- **The canal (the Manzanares).** One straight ribbon, x −1,494 to −1,446, water at y = 0, from z = −4,200
  to +4,200 (it leaves the far terrain ring at both ends), flowing gently south. Stone walls 7 m high on
  both sides (the terrain's 1.5 m slope cells hide behind them). No sea plane.
- **Fountains** (all small water meshes plus particle jets, dropped or frozen on Low): the Fuente de la
  Diosa's round basin (radius 18 m, y 43.5); the beach jets (three fields of 7×4 nozzles and a 120 m curtain
  of 8–14 m jets beside R3); the temple's reflecting pool (120 × 40 m, y 46.4); the Alameda park's lake
  (200 × 60 m at (520, −80)).

### 3.3 Tunnels and bridges

| Structure | Where | Span and heights |
|---|---|---|
| **Plaza de la Columna underpass** (sprint only) | x = 0, slot z −688 to −412 (12.5 m half-width, 2 m retaining-wall margin), floor z −600 to −500 | road 8 m below the plaza; lid z −600 to −500 (100 m), slab 1.2 m, **6.9 m clearance**; ramps 100 m at 12.4% |
| **Gran Paseo rail bridge** | x = 0, z ≈ −1,483 to −1,457 | 26 m span over a 9 m cutting; deck 9–10 m over the tracks; road humped 0.8 m (`RAIL_HUMP`) |
| **Acacias rail bridge** (circuit) | x = −280, z ≈ −1,483 to −1,457 | the same |
| **The rail cutting** | z = −1,470, from x = −1,250 to the far terrain east | 26 m wide, 9 m deep, vertical retaining walls; a 4-car train (100 m) runs it on a loop |
| **Puente de las Nueve Lunas** (historic-style granite, original) | z = 900, x −1,265 (escarpment foot) to −1,545 (west bank) | 280 m, nine segmental arches, deck at y ≈ 17; its land arch over the run-off at x = −1,433 spans 28 m (piers at ≥ 14 m from the centre), crown 8 m over the road, 4.9 m at the corridor's edges |
| **Pasarela de la Cinta** (footbridge) | z = 200, x −1,455 to −1,505 | one 60 m steel ribbon span over the canal, deck y 10; off the road |
| **Teleférico** | from the plateau's edge (−1,050, −430) to the Casa de Campo (−2,150, −660) | cabins 40–80 m over the valley, 380 m from the nearest road |

## 4. Placement map

![placement map](map.png)

`map.png` (north up; orange = sprint, teal = circuit; red triangles = ramps and the gate's kicker, magenta
circles = rings, red dots = crowds). Sizes are footprints: w along x (east–west) by d along z
(north–south); the clearance column is the gap to the nearest road corridor edge of either route
(halfW + shoulder), checked by script; the rule is at least 4 m.

| Landmark | Centre (x, z) | Footprint, height | Clearance | Notes |
|---|---|---|---|---|
| **Las Gemelas** (twin towers + sky-bridge) | (±52, −1,527) | 36 × 36 each, 150 m; glass sky-bridge between them at 42 m over the road (z −1,527) | 24.4 m | R1's lip sits right under the sky-bridge; Ring A beyond |
| Torre Lumbre | (110, −1,640) | 44 × 44, 230 m, chamfered with a copper lantern crown that glows at dusk | 76.9 m | the tallest; seen from everywhere north of the fountain |
| Torre Abanico | (−115, −1,600) | 50 × 38, 205 m, fan plan with stepped glass fins | 21.4 m | the circuit's north leg passes its foot |
| Torre Celosía | (125, −1,760) | 40 × 40, 180 m, a twisting white lattice | 102.8 m | |
| Torre del Gnomon | (−120, −1,780) | 42 × 42, 190 m, a sundial blade on top | 99.4 m | |
| Glorieta del Globo | (16, −1,272) | island 50 × 90 (ellipse), bronze armillary globe 24 m | 14.8 m | the road swings round its west side |
| **La Caldera** | (0, −900) | façade ellipse 168 × 152; east and west stands 48 m above the plaza (top y ≈ 100); north and south ends sunken; pitch 105 × 68 along z at y 37.8 | 7.5 m (to the Ronda) | copper and bronze louvres, terracotta and teal seats, a teal LED ribbon round the roof rim; floodlights built into the east and west roofs (no corner masts: they would stand on the Ronda); no name, crest, white or red-and-white anywhere |
| Plaza de la Columna | (0, −550) | lid 34 × 100 over the underpass; a 40 m granite column with a bronze figure on the lid's centre | overhead span | the road dives under it |
| Parque de la Alameda | (620, −85) | 960 × 670: plane trees, a lake, a glass pavilion (40 × 20) | > 130 m | the eastern horizon's green |
| **Fuente de la Diosa** | (−48, 0) | basin r 18; a marble goddess with a wheat sheaf on a shell chariot drawn by two bronze bulls, 9 m | 18.8 m | the road wraps 83° round it |
| Palacio del Telégrafo | (80, 80) | 80 × 100, 40 m, white stone, clock tower 70 m | 33.5 m | straight ahead as you come down the Gran Paseo |
| Puerta del Poniente | (0, 230) | 40 × 10, 20 m, five granite arches | 167 m | closes the Gran Paseo's axis beyond the fountain |
| Edificio Fénix | (−115, 88) | 50 × 45 wedge, a slate dome topped by a gilded phoenix at 45 m | 7.6 m | first building on the Gran Vía's left |
| Gran Vía canyon | x −130 to −790 along the road | facades 30–55 m tall, set 14.5 m from the centre (a 29 m canyon), domes and statues on the corners | ≥ 4 m | neon in generic words only (CINE, TEATRO, HOTEL, CAFÉ, BAILE, TAPAS, LUCES, DRIFTWING GP) |
| Plaza del Cine | (−450, 18) | a small plaza in the kink, three LED screens (abstract light shows, the GP's own graphics) | ≥ 4 m | |
| Plaza de España | (−800, −10) | garden 100 × 90 on the inside of the corner; a stepped stone monument with bronze riders and a pool | 15.2 m | |
| Torre de la Plaza / Edificio Mirador | (−760, −175) / (−880, −165) | 40 × 30, 140 m / 60 × 40, 115 m; brick-and-stone 1950s style, generic | 53.2 / 41.6 m | they end the Gran Vía's view |
| Templo de Poniente | (−950, −220) | 45 × 20 sandstone temple with two pylon gates, in a 120 × 40 pool, 32 m in from the plateau's edge | 135.9 m | ancient Egyptian style; silhouetted against the sunset from the end of the Gran Vía |
| Jardines de la Cuesta | (−1,110, 60) | 380 × 380 on the escarpment: terraces, cypress, umbrella pines, stone stairs, small fountains | ≥ 4 m | both sides of the Cuesta |
| **Palacio del Ocaso** | (−980, 450) | 140 × 140, 32 m (corner pavilions 40 m), baroque granite and cream stone | 250 m | crowns the escarpment over the beach |
| **Basílica de San Telmo** | (−1,000, 610) | 70 × 110, dome lantern at 72 m | 388 m | the dome is the promenade's landmark |
| Playa de los Surtidores | (−1,372, 655) | 94 × 410 between the promenade and the escarpment's foot: sand, three jet fields, parasols, lawns | ≥ 4 m | the "beach" |
| Puente de las Nueve Lunas | z 900, x −1,265 to −1,545 | see 3.3 | overhead span | the run-off passes under it |
| Casa de Campo | west of x −1,500 | wooded hills, 23 m at 0.5 km, 80–130 m at 1.1–1.4 km | — | holm oak and pine instances, the teleférico |

**Scenery zones** (instanced kits, all keeping the 4 m rule): city blocks (6–9 storeys, 22–30 m, terracotta
and ochre facades from one canvas atlas) fill every block between the routes; plane-tree rows line the Gran
Paseo and the Acacias; the tower district has plazas with paving, planters and flagpoles; the escarpment is
gardens; the park terrace is lawns, cycle paths and poplars along the canal; the west bank is woods.

**Crowds** (small cheering groups): start, both sides of the grid on the tower plazas (±24, −1,676), 40 each;
R1, on Las Gemelas' podium steps (−26, −1,545), 30; the gate, on the north plaza west of the kicker
(−29, −1,025), 50, and on the south plaza at the landing (−29, −778), 50; R3, at the beach jets
(−1,405, 600), 30; finish, on the beach (−1,405, 815), 60, and along the old bridge's parapet
(−1,433 ± 20, 17, 900), 30; circuit start/finish on both pavements (−262 and −298, −990), 40 each. The
stadium's stands are their own crowd (instanced impostor rows).

**Cinematic camera for the gate**: on the west stand's roof, (−60, 105, −900), looking east and down along
the glide; for the race intro and replays.

**Sightlines.**
- La Caldera: from the grid it closes the end of the dead-straight Gran Paseo (760 m, the road falls 5 m to it, so the bowl's rim and both tall stands sit in the windscreen's middle); from R1's glide over the
  Glorieta's globe (570 m); from the Glorieta's exit with the kicker and its fans in front (170 m); on the
  circuit, its stands (48 m above the street) show over the 22–30 m blocks down every cross street off the Acacias.
- The towers: behind the start and over the right shoulder all through the Glorieta; from the promenade
  they stand on the north-north-eastern skyline 2.6 km away, lit by the sunset.
- The Palacio del Ocaso and the Basílica: front-left from the Cuesta's brow and through R2's flight
  (500–650 m, bearing ~188° against the road's 234°); then on the left for the whole promenade, 35 m up
  above the gardens, lit gold.
- The sun: with `sunYaw = −0.60` it sets at compass ≈ 236°, **dead ahead down the Cuesta** (the road's
  heading is 234°), so a golden-hour or sunset event puts the sun in the windscreen for R2.
- The Sierra: north, behind the towers, in the start and intro cameras and in the mirror on the Gran Paseo.

**Horizon fill in every direction.**
- **North:** the four towers and Las Gemelas in front of the Sierra (terrain rising to 240 m at z = −3,600 and 480 m at z = −4,800, 1.9–3.1 km beyond the grid; the horizon band adds the snow crests beyond the far plane).
- **North-east and east:** residential slabs and the eastern hills (55–90 m at 1.4–3.6 km), the Alameda's
  trees in front.
- **South-east and south:** the old city's roofs, domes and church towers, the Puerta del Poniente; beyond,
  the flat meseta (24–28 m) and the band's low hills under the warm half of the sky.
- **South-west:** the canal valley running south, poplars, the Puente de las Nueve Lunas, the sunset.
- **West:** the Casa de Campo's wooded hills across the canal, the teleférico's cabins.
- **North-west:** the Casa de Campo rising into the Sierra's foothills.

**Budget on Medium** (whole scene, cars and effects included; target ≤ 200 draw calls, 300–500 k triangles):
terrain near and far ≈ 38 calls; road, barriers, gantries ≈ 15; six cars ≈ 36; city blocks 6–8 instanced
meshes from two atlases; the six towers merged into 2 calls (≈ 40 k tris); La Caldera 4 calls (structure,
seats, roof and LED, crowd impostors; ≈ 100 k tris with the crowd); the other landmarks merged into 2 calls
(≈ 70 k); trees 3 instanced meshes with two LODs (≈ 60 k); water and jets 3; bridges 2; rings and ramp kits
2; crowds 2; neon and screens 2; the train 1; the teleférico 2; the horizon band 1. Estimated: about 150 calls and 380 k triangles before shadows; shadows only for near casters. All built in code (canvas atlases at load,
no files), so the build grows by kilobytes. **Low** drops the jets' particles, the train, the teleférico's
cabins, half the crowd impostors, the neon animation and the far tree LOD.

## 5. The first 30 seconds of the first race

The career's first Madrid race is the sprint, **Paseo Dorado**, at golden hour (suggested sweep 17.9 → 18.7,
`sunYaw = −0.60`).

- **Before the lights:** the intro camera drops past Torre Lumbre's glowing copper crown to the grid, the
  Sierra pink behind it, crowds on both tower plazas, Las Gemelas' sky-bridge 137 m ahead across the avenue, and at the far end of the Gran Paseo the copper rim of La Caldera.
- **0–7 s:** six cars launch due south down the level Gran Paseo between the four towers.
- **7–10 s:** R1. The pack hits the rail bridge's crown at about 130 km/h under the sky-bridge; every wing
  snaps open at once; the cars fly 120 m over the cutting, a train sliding beneath, the leader through
  Ring A. First boost for a clean landing.
- **10–17 s:** right-left-right round the bronze globe on the Glorieta: the first drift zone, the boost bar
  filling.
- **17–21 s:** flat out down the avenue; La Caldera grows to fill the windscreen, its teal ribbon pulsing,
  fans with flares beside the kicker on the north plaza.
- **21–27 s:** the signature flight through the stadium and Ring B (or the Ronda's sweeping drift round its
  copper flank).
- **27–30 s:** landing on the south plaza with the rivals who took the Ronda alongside, the granite column
  dead ahead, and the road dropping into the underpass beneath it.

A judge has seen two flights, two rings, a train, a drift and a packed stadium from the inside
before the first half-minute is up; the neon Gran Vía, the sunset launch and the beach finish are still to
come.

## 6. Suggested events

| Type | Route | Sweep (hour) | Why |
|---|---|---|---|
| sprint (career opener) | Paseo Dorado | 17.9 → 18.7, `sunYaw −0.60` | golden hour; the sun 10° up dead ahead down the Cuesta |
| sunset | Paseo Dorado | 18.6 → 19.4, deadline 19.4 | the sun touches the horizon (19.1) as you crest the Cuesta at about 70% |
| circuit, 3 laps | Anillo de La Caldera | 20.8 → 21.8 | floodlit stadium, lit towers |
| time attack | Anillo de La Caldera | 12.5 → 13.0 | high sun, short shadows, pure lines |
| drift, 2 laps | Anillo de La Caldera | 16.6 → 17.4 | three drift zones a lap: the Glorieta, the Ronda, the Esquinas del Coso |

## 7. Original-IP notes

No club name, crest, mascot or club colours at La Caldera (no white-dominant scheme, no red-and-white
stripes, no blue-and-white); its colours are copper, bronze, terracotta and teal. The towers are original
(nothing leans, no copies of any real tower group). The Plaza de España's towers are generic 1950s brick.
Historic monuments are evoked, not copied: the goddess has bulls and a wheat sheaf, the gate has five
arches of our own proportion, the domed corner building carries a phoenix, the palace and the basilica are
our own massing. The temple is ancient-Egyptian in style (fine). Neon uses generic words only. No car makes,
no brands, nothing from another game.
