### 2.6 The route data (`wwRoutes.ts`, pasted)

The control points with their widths, barrier zones, gates, drift zones and run-off. `profiled()` is the game's own `profiled()` from `src/world/routes.ts`, run against this land, with one change: heights are interpolated only between two tunnel points, so the tunnel doesn't follow the hill above it. Japan's DESIGN.md moves `profiled` into `routeKit.ts`, and the build would use that copy. `T()` marks the tunnel's control points.

```ts
@@FILE:wwRoutes.ts@@
```

---

## 3. Terrain and water

### 3.1 The land

There is no sea (`seaLevel: null`). The lowest ground is the river at the bottom of Sundown Gorge (bed 75.5 m, water 78 m), so the old sea plane at y = 0 is never seen and should be switched off.

```
                                   NORTH (-z)        (not to scale: see map-region.png)
   Blackhat Mesa (250 m)              High Table (330 m, 3.4 km N, far ring)
       Redhorse Mesa (214 m)     |     Broken Bow Mesa (268 m top, 90 m cliffs; z -1320 to -1980)
                                 |  Last Chance Reef (214 m): a rock wall, north to south, x -1460 to -1245
 z -670              Narrows Bridge ==|== (the Ledge, ground route)                      Saddleback Mesa (232 m) ->
 z -560  FINISH <= Lake Road <= Sundown Grade <= ARCH <= landing ~~glide~~ lip <= TUNNEL <= mine yard <= Prospector's
 z -510   water stop ....... railway ......... Sundown Trestle ====== The Cut ......... (rail climbs 3.5 %)    Bends  \
                                           Sundown                                                    R1 Slickrock |
 z -235                                    Gorge                     railway ===== Washout Trestle ===== depot, water tower
 z -165                                    (slot,                                   Wash Turn <== Rail Run <== Depot Corner
 z    0                                    river 78 m)                  stockyards   Chute Straight (R3)      Main Street ^
 z +215                                                                               Gully Corner ~gully gate~> Boot Hill, church
 z +700                                                      Coffer Mesa (S, 236 m)       Anvil Butte    painted badlands
   x:  -3900   -3230     -2300     -1860 -1785 -1650 -1555 -1440   -1233  -1150   -860   -610   -300    0      Lone Chimney Butte (E)
```

| Feature | Where | Shape |
|---|---|---|
| **The east bench** (town country) | east of the Reef | About 119 m at Goldspur, rising north-west to the Reef's feet (about 156 m), with a gentle rise north towards Broken Bow Mesa. Broad swells of ±3 m and small dunes. |
| **Goldspur** | ellipse round (−15, 30), radii 300 × 340 | Levelled to the street at 120 m. Main Street runs north to south on x = 0. |
| **Boot Hill** | (−40, 192), radius 34 m | A 6 m knoll for the graveyard. |
| **Long Wash** | from (−800, −700) south to (300, 820), through (−607, −260) | A sandy arroyo 22–34 m wide. It is 10 m deep where the railway bridges it, with cutbanks that steepen as it deepens. Sundown Run drives up its floor from Wash Turn to the Slickrock Ramp. |
| **Rattlesnake Gully** | head at (−202, 165), running south-east to (−40, 640) | 12 m deep, 16–60 m wide at the rim. Its head is round. The circuit's gate flies across it 50 m below the head. |
| **Mesas and buttes** (11) | section 4.2 | Superellipse caps with ragged outlines. Each has a sheer caprock cliff of 44–110 m, then a concave talus apron 90–320 m wide. |
| **Last Chance Reef** | (−1352, −880), 210 × 1,120 m top, 214 m high | A long rock wall that joins Broken Bow Mesa. The road tunnels through it at z −560, and the railway cuts through it in The Cut. |
| **Sundown Gorge** | centre line from (−1600, −1800) south to (−1930, 1000); x about −1650 at the crossings | A sheer slot 70–72 m deep, 36–78 m half-width at the rim. It is narrowest at the Narrows (z −670, 74 m rim to rim) and opens to 101 m at the leap (z −560). The walls wander ±7 % (buttresses and alcoves). A narrow river bed with walls that lean out into talus at the foot. |
| **The west bench** | west of the gorge | 149 m at the rim, falling 45 m over 1.3 km to the flats. |
| **The Sundown Flats** | ellipse round (−4300, −520), radii 1,500 × 1,200 | A dead-level dry lake (playa) at 104 m. |
| **The painted badlands** | ellipse round (150, 1050), radii 1,300 × 620 | Rounded striped hills up to 34 m, cut by rills. |
| **The railway's bed** | section 3.5 | Level ballast 4.5 m each side of the track. Cuttings lean back, banks fall at 1 in 1.5, and The Cut has near-vertical walls. |

### 3.2 The height function (`wwTerrain.ts`, pasted)

`naturalHeight(x, z)` applies these in order:
1. the base land;
2. the badlands;
3. the mesas, taking the higher of land and mesa;
4. the playa;
5. the town site;
6. Boot Hill;
7. the wash;
8. the gully;
9. the railway's bed;
10. the gorge.

The road is carved by `Track` as usual. The only addition is that inside a `tunnels` span, `terrainHeight` returns the natural ground (the rock above), so the hill isn't cut away (section 6.1).

The noise is the game's own `Simplex` (`src/core/rng.ts`), with fixed seeds. `naturalHeight` is pure and deterministic, which the framework's `cities.test.ts` checks.

```ts
@@FILE:wwTerrain.ts@@
```

### 3.3 Water

**The Sundown River** is the city's only water: one `WaterBody` in `land.waters`.

```ts
{ id: 'sundown-river', kind: 'river', level: 78, line: GORGE.pts, half: 86,
  colour: '#2f7c78', calm: 0.55 }
// half: the widest rim (78 m) × 1.1, as river.ts does today; the walls hide whatever reaches past
// the waterline, so one half-width serves the whole river
```

- `land.waterAt(x, z)` returns 78 where `gorgeAt(x, z)` is non-null and `naturalHeight(x, z) < 78`, and null everywhere else.
- **One level.** The river is a deep, slow, jade-green ribbon at 78 m along its whole 2.8 km, with the bed 2.5 m below it. A level river in a slot canyon is believable (deep, slow water), and it mirrors the lit walls at dusk.
  - The old design let the level fall 6 m along the river. The framework's `WaterBody` has one `level`, so the land now matches it.
  - The shader's ripples drift downstream, as on today's gorge rivers.
- **Its ends** are rounded slot ends: at the north end, under Broken Bow Mesa's talus, and at the south end, 1.5 km south of every road. Neither can be seen from a route. An optional thin waterfall at the north end is the only dressing; `LANDMARKS.md` decides.

**Width at the waterline** (`river-width.ts`, Appendix H):

| Latitude z | River width | Rim to rim | Depth below the rims | Seen from |
|---|---|---|---|---|
| −1,000 | 39.8 m | 99 m | 71 m | up the slot from the bridge |
| −670 (the Narrows) | 28.0 m | 74 m | 70 m | Narrows Bridge, 72–75 m above the water |
| −560 (the leap) | 39.5 m | 101 m | 72 m | the glide, 86 m above the water |
| −510 (the trestle) | 41.0 m | 112 m | 72 m | the glide; the trestle's bents stand on the bed |
| +380 | 61.0 m | 150 m | 40 m | nowhere on a route |

The river is the only cool, green note in the city.
- **Cottonwoods and willows** line its banks (the `riparian` biome, section 4.9), except in an 8.6 m lane under the glide's ground track. The framework's rule 1.9 (b) gives trees no exemption under a glide line, so even trees 80 m below the glide stay out of that lane.
- **Other water** is all in props: the windmill's stock tank, the water tower and the finish water stop.
- The Sundown Flats are dry. Their mirage shimmer is a haze effect for `ATMOSPHERE.md`.

### 3.4 Tunnels, bridges and everything over a road

| Structure | Where | Span | Heights | Notes |
|---|---|---|---|---|
| **Last Chance Tunnel** (road) | Sundown Run s 1,758–1,966. East portal (−1233.0, −563.5), west portal (−1441.0, −560.0). | 208 m | Road 158.5 → 155.3 m. 7 m clear at the portals. Rock overhead: 14.1 m (east portal) and 12.0 m (west portal); at least 30.1 m from 6 m inside. | Timber-lined bore, 19 m wide. Lanterns every 24 m. Engine work in section 6.1. |
| **Narrows Bridge** (road) | Sundown Run s 2,226–2,296, along z −670, x −1613.8 to −1681.8 | 70 m | Deck 153.4 → 150.4 m, 72–75 m above the river. 6.5 m clear inside the truss. | Timber-and-iron Howe through truss, 9 m tall. A `dressedSpans` entry, so the road has no pillars. |
| **Washout Trestle** (railway over road) | over Sundown Run at (−605.6, −236.3), s 870; the trestle runs x −555 to −665 | 110 m | Rail top 125.8 m; road 113.7 m. 10.5 m headroom under a 1.6 m deck. | Timber trestle over Long Wash. Its bents stand clear of the road's corridor. |
| **Sundown Trestle** (railway over the gorge) | x −1572 to −1742, along z −510 | 170 m | Deck 150.5 m. Bents on the river bed at 75.5 m, so they are 75 m tall. | The train crosses it during the leap. The closest it comes to the glide line is 41 m. |
| **The ore tramway** (cableway over road) | across Sundown Run at x −1166, s 1,690 | 92 m, from the headframe to the mill | 12 m headroom | Towers stand outside the corridor; buckets run on the cable. |
| **Sundown Arch** (natural, over road) | (−1862, −560), Sundown Run s 2,554 | 34 m clear between its legs | Opening 34 m high over the road (149.7 m), so the top of the opening is at 183.7 m. The arch is 42 m tall. | Its legs are at z −590 to −577 and −543 to −530, behind the walls. |
| **The Cut** (railway notch) | x −1225 to −1475 through the Reef | 250 m | Floor 147–150 m, walls up to 60 m. | No road. Seen from the mine yard and the lip. |
| **The culvert** (R2) | under Sundown Run at s 3,034 | a 3 m box culvert | the road on a low fill | A flood wash crosses under the road; R2's ramp sits on its headwall. |

**Main Street's bunting.** Strings of plain pennants (no lettering) cross Main Street every 25 m, from s 60 to 180, 7 m up.
- They hang from tall timber poles at the boardwalks' outer edges (x ±17), 7.5 m beyond the wall line, so the framework's arch rule holds: posts at least 2.5 m beyond the wall line, and at least 6.5 m clear over the road.
- In route data: `arches: [{ from: 60, to: 180, style: 'bunting' }]`, the way Japan's lantern strings run over Lantern Street.
- Keep them 15 m clear of the start gantry.

### 3.5 The railway

There is one line, the Goldspur and Sundown narrow-gauge mining railway, running east to west across the whole map (`RAILWAY` in `wwTerrain.ts`). Its grades are at most 3.5 %. Heights come from `rail-heights.ts`.

**Along the line**, measured from x = +100 at the depot (`rail-dist.ts`, Appendix G):

| Point | Distance |
|---|---|
| The platform's west end | 60 m |
| The Washout Trestle | 655–765 m (the road passes under at 706 m) |
| The Cut | 1,386–1,645 m |
| The Sundown Trestle | 1,742–1,912 m (the gorge's centre at 1,820 m) |
| The finish water stop | 3,411 m |

**The bed.** The ground is level 4.5 m each side of the track's centre. Cuttings lean back, banks fall at 1 in 1.5, and The Cut is near-vertical. Over the trestles the line is a bridge, and the ground stays natural.

**How close the roads come.** The railway's centre stays at least 39.5 m from Sundown Run's corridor (at (−1567, −510), by the lip) and 58.2 m from the Goldspur Loop's. The road and the railway cross only at the Washout Trestle, where the road goes under.

**Along the track:**
- telegraph poles every 50 m on the side away from the road (instanced);
- the depot, with its platform at x 40–140 on the south side of the track;
- a siding north of the main line, where the idling locomotive stands at (150, −241);
- the mine's loading siding under the stamp mill;
- the water stop on the flats.

### 3.6 The framework's `Land` for this city

| Field | Value |
|---|---|
| `height` | `naturalHeight` (above). |
| `seaLevel` | `null`. |
| `waters` | the Sundown River (3.3). |
| `noise` | the game's `Simplex` with the seeds in `wwTerrain.ts`. |
| `trees` | 0 everywhere except the riparian banks (0.6) and round the windmill's stock tank (0.3). The desert is open by design. |
| `fine` | true for chunks overlapping any of the boxes below. |
| `paint` | the strata and the badlands' stripes (below). |
| `biome` | the biomes in 4.9. |

**`fine` boxes**, where the fine mesh is needed because these shapes are only 10–40 m across:

| Box | x | z |
|---|---|---|
| The gorge | −1,720 to −1,570 | −1,000 to −380 |
| Long Wash | −680 to −540 | −480 to −180 |
| Rattlesnake Gully | −300 to −80 | 120 to 320 |
| Both portals' cliff faces | −1,270 to −1,205 and −1,470 to −1,415 | −610 to −515 |
| The arch's site | −1,890 to −1,830 | −610 to −510 |
| Boot Hill | −80 to 0 | 150 to 235 |

**Mesa cliffs in the far terrain.** The far ring's 32 m cells round the mesas' 12 m cliffs into hills. Each mesa within view therefore gets a merged "cliff skirt": an extruded copy of its superellipse rim, from the cap down to the cliff's foot, using the same outline function. That is one mesh for all of them, plus its shadow (section 6.6). The heightfield keeps the talus.

**Strata** (`land.paint` on steep ground, keyed by world height, so every wall in the city tells the same story):

| World height | Colour | What it is |
|---|---|---|
| below 100 m | `#7d3b2a` | the inner gorge, dark red-brown |
| 100–150 m | `#a8482c` | the lower red slopes |
| 150–170 m | `#e9c89a` | a cream band; the gorge's rim, the tunnel's portals |
| 170–200 m | `#c4552d` | vermilion cliffs; the Reef, the arch |
| 200–215 m | `#de8c63` | salmon |
| above 215 m | `#ecd9b0` | cream caprock on the mesas |

Each band edge wanders ±1.5 m with noise, and ledges darken the band's top by 10 %. **The badlands** are stripes of 3–5 m in grey-violet `#8f8096`, rose `#c98a7a` and cream `#e6d3b3`. `ATMOSPHERE.md` may retune any of these colours; the heights are the layout's.

---

## 4. Placement map

Everything here is in `wwPlaces.ts` and drawn on the PNG maps.
- `check-ww.ts` checks every place against both routes' corridors: 4 m from the asphalt plus the shoulder, unless the place spans the road with a stated headroom.
- `framework-rules.ts` checks the framework's glide lane and tall-landmark rules.

Footprints are boxes: centre, half sizes and rotation. Heights are above the place's own ground unless the note says otherwise. Spectator areas are group `gameplay`, for the gameplay branch's crowds.

### 4.1 Every landmark and zone

@@FILE:places-md-output.txt@@

**The ramps and rings** are in section 2.3.

**Main Street** runs between the boardwalks (x ±14.1 to ±17.1, z −104 to 56), with the facades from 17.2 m out:
- West side, from the grid north: the Gilded Spur saloon, the assay office, the Goldspur Mercantile (the general store), the livery stable, the blacksmith.
- East side: the Goldspur Hotel, the bank, the sheriff's office, the barber and bath house, the telegraph office.
- The water tower (8, −221) ends the street's view to the north. `GOLDSPUR` is painted on its tank, as the town's name and not a brand.
- **Clearances.** Every building is at least 7.6 m beyond the corridor. The boardwalks are 4.4–5.0 m beyond it, and the start crowds 5.0–5.5 m (Appendix C).

### 4.2 Clearance results

All 49 places pass on both routes (0 failures in Appendix C; full list there).

**The closest to a corridor:**

| Place | Clearance | From |
|---|---|---|
| Boardwalk west | 4.4 m | the circuit |
| Boot Hill | 4.4 m | the circuit's Boot Hill Bends |
| Boardwalk east | 4.8 m | both routes |
| Start crowds | 5.0–5.5 m | both routes |
| Finish crowd | 6.9 m | the sprint |

**Spanning a road**, each with its headroom:

| Structure | Headroom |
|---|---|
| Washout Trestle | 10.5 m |
| The ore tramway | 12 m |
| Both tunnel portals | 7 m |
| Narrows Bridge's truss | 6.5 m |
| Sundown Arch | 34 m |

**Glide lanes and flights** (Appendix K):
- Nothing stands within 8.6 m of either glide line. The nearest are the east-rim crowd (17.4 m from the leap's line) and the gully crowd (23.9 m from the gully's).
- Every landmark over 10 m tall is at least 20 m from glide lines and ramp flights. The nearest are the Sundown Trestle (41.0 m from the leap's line) and the stamp mill (30.4 m from R4's flight).

**Hero cacti** stand 21–41 m off the corridor. The dust devils' boxes are 25 m or more from it (the Sundown Gap's, from the run-off).

### 4.3 What each route sees, in order

Sundown Run:
1. Main Street, with the water tower dead ahead.
2. Depot Corner into the sun.
3. The Rail Run, with the train on the right and the stockyards on the left. Broken Bow Mesa's south face is ahead and right the whole way: the sight line from the Rail Run is clear for 1.2 km.
4. The wash under the trestle.
5. Prospector's Bends, with the Reef's east face ahead: the sight line is clear for 404 m.
6. The mine yard: headframe, mill, tailings, the tramway overhead.
7. The tunnel.
8. The sun and the arch from the west portal.
9. The leap.
10. The Grade, with the Ember Range and the Sundown Gap ahead.
11. The flats. On the right: Blackhat Mesa, the wagon camp and a dust devil. On the left: the railway, the water stop and the finish crowd. A second dust devil stands ahead in the sun.

Goldspur Loop:
1. Main Street north to the water tower.
2. The Rail Run.
3. The stockyards on both sides.
4. The Chute Straight south, with Anvil Butte ahead.
5. The gully gate east, with Lone Chimney Butte ahead.
6. Boot Hill and the church.
7. Main Street.

### 4.4 Sightlines

These are ray tests on the built terrain, from a driver's eye 1.2 m above the road (Appendix C, "sun and sightlines"). Every one is clear.

| From | To | Result |
|---|---|---|
| The grid | the water tower's top | clear over 274 m |
| The grid | Broken Bow Mesa's south face | clear over 1,509 m |
| The Rail Run | Broken Bow Mesa's south face | clear over 1,222 m |
| Prospector's Bends | the Reef's east face | clear over 404 m |
| The mine yard | the headframe's top | clear over 50 m |
| The west portal | Sundown Arch's top | clear over 394 m |
| The west portal | the sun | clear to 4.2 km |
| The lip | the sun | clear to 4.2 km |
| The lip | the Sundown Trestle's middle | clear over 112 m |
| The lip | Redhorse Mesa's east face | reaches the face |
| The lip | the arch's opening | spans −2.0° to 4.3° in elevation; the sun is at 3.2° |
| Mid-glide | the arch's opening | spans −4.3° to 5.9° |
| The landing | the horizon due west | clear to 4.2 km |
| The finish | the horizon due west | clear to 4.0 km |
| The gully gate's lip | its landing | clear over 162 m |

**The sun in the hero event** (sweep 18.55 → 19.15 h, `sunYaw` 0.0816; the lip is at 51.9 % of the race, 18.862 h):

| Point | Sun elevation | Compass |
|---|---|---|
| Start | 7.3° | 267.0° |
| Depot Corner | 7.0° | 267.3° |
| Mine yard (s 1,700) | 3.9° | 270.5° |
| The east bench (s 2,000) | 3.3° | 271.2° |
| The lip | 3.2° | 271.4° (the glide's bearing is 268.6°) |
| Landing | 2.4° | 272.2° |
| s 2,876 | 1.6° | 273.0° |
| s 3,365 | 0.6° | 274.0° |
| s 3,665 | 0.0° | 274.7° |
| Finish | −0.7° | 275.4° |

The sun sits in the Sundown Gap from about s 2,166 and drops behind the gap's floor at s 3,686.

`sunYaw` 0.0816 is the value that puts the sun on the glide's bearing at the lip moment. The framework's `sunToward()` can solve it exactly in the build.

### 4.5 The horizon in every direction

The desert's horizon is far and clear, so nothing may end in a blank: every bearing has a near landmark, a middle distance and a far skyline.
- **Up to 4.2 km**, the far skyline is the terrain itself: mesas and buttes in `MESAS`.
- **Beyond that**, it is a **horizon ring**: a closed loop of 45 ridge points at 7–8.5 km (`HORIZON_RIDGE`, Appendix J).
  - It is drawn like Japan's backdrop: after the sky, with `gl_Position.z = gl_Position.w`, so it sits at the far plane and terrain in front hides its foot with real depth.
  - Its haze mixes it toward the fog colour by about 0.85 at its base and about 0.6 at its top.

| Bearing (from Goldspur) | Near (under 1 km) | Middle (1–4 km, terrain) | Far (the ring, 7–8.5 km) |
|---|---|---|---|
| N (330°–30°) | the water tower, the depot, the railway | **Broken Bow Mesa**: 1.3–2 km, 268 m top, 90 m cliffs; it fills the view up Main Street. **High Table** behind it: 3.4 km, 330 m. | the **Far Tables**, 0.6–1.4° high |
| NE (30°–80°) | the railway east, telegraph poles | **Saddleback Mesa**: about 2 km, 232 m | the Far Tables, then the **Copper Hills** |
| E (80°–120°) | the depot and the idling locomotive | **Lone Chimney Butte**: 1.15 km, 228 m, bearing 97°; the dawn sun rises behind it. The railway runs straight to the horizon. | the Copper Hills, 0.5–1.0° |
| SE (120°–160°) | the church, the windmill | the painted badlands, about 1 km; **Teapot Butte**, 2.5 km, bearing 112° | the Copper Hills, then the **Painted Hills** |
| S (160°–210°) | Boot Hill, Anvil Butte (0.7 km, 196 m, bearing 198°) | **Sentinel Butte**: 1.85 km, 250 m, bearing 161°; the badlands | the Painted Hills, 0.4–0.8° |
| SW (210°–260°) | the stockyards, Rattlesnake Gully | **Coffer Mesa**: 2.2 km, 236 m, bearing 212° | the Painted Hills, then the **Ember Range**'s south end |
| W (260°–300°) | the wash, the Washout Trestle | **Last Chance Reef**: 1.4 km, 214 m; it hides everything behind it from town | the Ember Range (hidden from town by the Reef) |
| NW (300°–330°) | the mine (from the Bends) | the Reef joining Broken Bow; **Blackhat Mesa**, 4 km | the Ember Range's north end, then the Far Tables |

**The Ember Range** (Appendix I) is the west's skyline, and the sunset's stage.
- It sits 7 km from the lip, from bearing 215° to 325°.
- Seen from the lip, it rises 0.2–2.2°.
- The **Sundown Gap** is a notch 3.1° wide (272.2°–275.3°) that drops to −0.46°, down to the flats' level. The ridge's points there are at 104 m.
- The hero event's sun travels from 271.1° to 275.3° during the race, so it enters the gap at s 2,166 and sets into its floor at s 3,686.
- The gap's two shoulders rise to 1.5–2.2°, so the sun sinks between them like a coin into a slot.

**The flats** (from the finish):
- **West:** the dead-level playa to the fogged edge of the terrain, then the Ember Range and the gap.
- **North:** Blackhat Mesa's south face, about 1.4 km off, 146 m high, about 6° up; in front of it, the wagon camp and the Sundown Flats dust devil.
- **South:** the railway with the water stop and the finish crowd, then the playa and the Painted Hills.
- **Looking back east:** the west bench, the rim of Sundown Gorge, Redhorse Mesa and the Reef, lit by the last sun.

### 4.6 The Sundown Mail (a scripted train)

The train is:
- a locomotive, a tender, two coaches and a caboose, about 60 m long, in timber and iron;
- on the main line from the depot to the water stop;
- driven by the player's progress, so the beats land in every race;
- capped at 36 m/s (130 km/h), accelerating at 2.2 m/s² and braking at 1.5 m/s²;
- never stalled: after GO it keeps at least 3 m/s.

Because its position is a function of the player's recorded progress, a replay rebuilds it from the recording; the replay format doesn't change.

| Player s | Locomotive along the line (from x +100) | Where | The beat |
|---|---|---|---|
| 0 (GO) | 0 | at the depot platform | Pulls out at GO, whistle and steam. It is on the right of the grid's view up the street. |
| 300 | about 170 | x about −70 | Alongside the Rail Run, 62–74 m to the right, racing the field. |
| 870 | 720 | x about −620, on the Washout Trestle | The player passes under its coaches at 28.7 s. |
| 2,080 | 1,770 | x −1,600, on the Sundown Trestle | At the lip: 45 m ahead and 45–50 m to the left. Level with the glide. |
| 2,484 | 1,950 | x about −1,780 | Level with the landing car; the player passes it here. |
| 3,976 | 2,800 | x about −2,630 | Well behind at the finish, its headlamp in the dusk. |
| after the finish | 3,411 | the water stop | It stops 20–25 s after the player finishes, while the results show. |

**The idling locomotive** on the siding at (150, −241) is a second, static engine with steam drifting. It keeps the depot alive whatever the Sundown Mail is doing.

### 4.7 Wind, tumbleweeds, dust devils and steam

**The wind** comes from 250° (west-south-west, off the flats) at about 5 m/s. Everything loose drifts toward 70°, so dust and steam blow back past the car while it chases the sun.

**Tumbleweeds** (instanced, 1 draw, 12 on Medium, 24 on High) roll with the wind in four lanes:
- **Main Street.** One is scripted to cross in front of the grid during the countdown, from the saloon side to the hotel side, west to east.
- **The Rail Run**, x −150 to −450.
- **The Lake Road and the run-off.**
- **The Chute Straight** (on the circuit).

A car hitting one breaks it into a puff of twigs, with no effect on handling.

**Dust devils** (soft spiral particles, 60–80 m tall) wander inside three 120 × 120 m boxes and drift east-north-east:
- the **Sundown Flats**, north of the Lake Road, on the right;
- the **Sundown Gap**, west of the finish on the sun's bearing, so it stands backlit in the gap as the leader comes down the Lake Road;
- the **badlands**, seen from Church Corner and Boot Hill Bends.

Each box is at least 25 m from a corridor. Low turns them off.

**Steam and smoke** from the Sundown Mail trail east behind it. During the leap the train is south of the glide line and its steam blows east, so the glide line is never fogged.

**Road dust.** Wheel dust on the packed-earth road, and a landing puff after jumps and glides. These are particle effects, listed in section 6.

### 4.8 Set pieces and hero cameras

`setPieces` are hints for the replay director, used once per replay as the leader passes each `s`. The explicit camera spots are an optional `at`, asked for in section 6; without it, the director's default for each kind applies.

| Route | s | Kind | Camera spot (x, y, z) | Shot |
|---|---|---|---|---|
| Sundown Run | 215 | `crane` | (8, 141, −221), beside the water tower | Over Depot Corner: the field turning into the sun, the train pulling out below. |
| Sundown Run | 870 | `low` | (−600, 115, −290) | In the wash, looking back south under the trestle: the field passes under the train. |
| Sundown Run | 1,966 | `tunnel` | (−1452, 156.5, −570), just inside the west portal | Looking out: the car bursts into the sun, the arch in frame. |
| Sundown Run | 2,080 | `glide` | the director's glide camera | Follows the leader across the gorge, the train below and to the side. |
| Sundown Run | 2,080 (alternative) | `low` | (−1628, 80.5, −580), on the river | Looking up at the car crossing the sun, the trestle in frame. |
| Sundown Run | 2,556 | `low` | (−1905, 151.5, −548), west of the arch, looking east | The car comes through the arch, with the rims and the gorge behind it. |
| Goldspur Loop | 954 | `glide` | the director's glide camera | Across Rattlesnake Gully. |
| Goldspur Loop | 700 | `low` | at the Cattle Chute | The ramp hop past the pens. |
| Goldspur Loop | 1,383 | `crane` | over Boot Hill | The field drifting past the graveyard and the church. |

There is also a trestle camera at (−1650, 152, −506), on the Sundown Trestle's deck, looking north across the leap. It is for photo mode and the trailer.

### 4.9 Vegetation, rocks and biomes

There are six scenery kinds, as the framework allows (at most 6, each costing draws per cell):

| Kind | Look | Radius |
|---|---|---|
| `scrub` | Sagebrush and creosote: grey-green and olive mounds 0.6–1.5 m. | 0.9 m |
| `cactus` | Candelabra cactus, 4–9 m. The hero cacti, 13–15 m, are fixed props. | 1.2 m |
| `pear` | Prickly-pear clumps, 0.8–1.6 m, some with red fruit. | 1.0 m |
| `yucca` | A spiky rosette on a short trunk, 1.5–3 m. | 0.8 m |
| `boulder` | Talus blocks in the strata's colours, 0.6–3 m. | 1.5 m |
| `cottonwood` | Round, bright-green crown on a pale trunk, 8–14 m (with willows, by tint). | 3.0 m |

TV bands follow the shapes, for example `cactus [[0.5, 0, 9]]` and `cottonwood [[0.5, 0, 4], [3.0, 4, 14]]`.

**Biomes** (`land.biome`) and what grows where. The densities are on Medium, before the preset's scale.

| Biome | Where | Ground, base / alt | Plants |
|---|---|---|---|
| `town` | the levelled town site | packed earth `#b08a5e` / `#9e7a52` | none in the street or the building rows; scrub at the edges |
| `desert` | the east bench, the fans, the land round town | tan `#d2a26a` / sage-tan `#b9a275` | scrub 60 per hectare within 150 m of the road, fading to none by 600 m; prickly pear 10/ha; cactus 2–4/ha; boulders 10/ha on slopes |
| `bench` | the west bench | `#c98f5e` / `#b98256` | as `desert`, plus yucca 3/ha |
| `wash` | the floors of Long Wash and Rattlesnake Gully | pale sand `#e3c99a` / `#d8b884` | the floors are clear; scrub on the banks |
| `slickrock` | cliffs, the Reef, the gorge's walls, talus aprons | the strata (`paint`) | boulders 20/ha on talus, scrub 10/ha; cactus on ledges |
| `riparian` | the river's banks in the gorge | damp sand `#8a7a5a` | cottonwood 0.7, scrub 0.3. Nothing in the glide's 8.6 m lane. |
| `mine` | the mine yard and the tailings | yellow spoil `#d8c37a` / `#c9b06a` | none |
| `playa` | the Sundown Flats | cracked clay `#e8d8bc` / `#dccaa8` | none |
| `badlands` | the painted hills | the stripes (`paint`) | none |

**Other rules:**
- **The hero cacti** (section 4.1) are placed for silhouettes against the sun. Each is at least 21 m off the corridor and outside every glide lane.
- **The glide lanes.** No cactus or cottonwood stands within 8.6 m of either glide's ground track, even in the gorge or the gully.
- **Low** halves the cacti and the scrub (section 8).
