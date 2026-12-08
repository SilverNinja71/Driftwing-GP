# Sundown Mesas (the Wild West city): layout

7 December 2026. Layout only: nothing in `/home/user/driftwing-gp` has changed.

**What this file covers.** Where everything is: the land and water, the two routes, wing gates, ramps, rings, landmark footprints, sightlines, the horizon and the first 30 seconds. The companion files cover the rest:
- `LANDMARKS.md`: what the buildings and set pieces look like;
- `ATMOSPHERE.md`: sky, light, weather and sound;
- `GAMEPLAY.md`: events, ramp physics and rivals;
- `CITY.md`: the city as a whole.

**The framework.** This follows the city framework in `scratchpad/japan/DESIGN.md`, which appeared while this design was in progress. Its rules are adopted:
- city id `wildwest`, with every route, event and championship id prefixed `wildwest-`;
- a `Land` with `seaLevel: null` (a dry city);
- the new `RouteDef` fields from its section 1.3: `city`, `land`, `theme`, `ramps`, `rings`, `setPieces`, `lampZones` and `dressedSpans`;
- its check-world rules (1.9) and its recipe for cities 2–10 (1.11).

Two edits were made to fit it:
- Sundown Run's steepest grade went from 10.9 % to 9.2 % (the profile's grade limit is now 0.088);
- the river now has a single level of 78 m, because `WaterBody` has one `level`.

Three things the framework doesn't have yet are requests through the lead (section 6): a road tunnel, a backdrop shaped as a ring all round the horizon, and a scripted train.

**The prototype.** Pure TypeScript run in Node; nothing imports three.js. Everything is in `scripts/` next to this file:

| File | What it does |
|---|---|
| `wwTerrain.ts` | The land (section 3.2). |
| `wwRoutes.ts` | The two routes in the game's `RouteDef` format (section 2.6). |
| `wwPlaces.ts` | Every landmark, zone, ramp and ring (tables in section 4). |
| `check-ww.ts` | Builds both routes with the game's own `Track`, then checks the gates, tunnel, bridges, clearances, sightlines, sun, ramps and rings (output in Appendix C). `--maps` draws the PNG maps. `track.ts` is copied from `src/world/`; the only changes are its land import and a `tunnels` field. |
| `framework-rules.ts` | The framework's rules 1.9 (a) and (e): glide lanes and tall landmarks (Appendix K). |
| `stats-current.ts`, `stats-lib.ts` | The same numbers for the five current routes (Appendix D). |
| `gate-ww.ts`, `gates-current.ts` | Time saved by each wing gate, new routes and current (Appendix E). |
| `timeline.ts` | The AI's race clock (Appendix F). |
| `rail-dist.ts` | Distances along the railway (Appendix G). |
| `river-width.ts` | The river and gorge by latitude (Appendix H). |
| `ember.ts`, `horizon.ts` | The far horizon: the Ember Range and the full ring (Appendices I and J). |
| `heights.ts` | Road heights at the section boundaries. |
| `sun-events.ts`, `horizon-scan.ts` | The suns for the suggested events, and the skyline west of town (Appendix L). |
| `build-time.ts` | How long `Track` takes to build each route (section 8). |
| `places-md.ts` | Writes the placement tables in section 4 from `wwPlaces.ts`. |

Run any of them with:

```
cd docs/cities/wildwest/scripts
node_modules/.bin/tsx check-ww.ts --maps
```

**The maps** are next to this file. North is up and the terrain is lit from the west.

| File | Area (x, z) | Scale |
|---|---|---|
| `map-region.png` | x −3500 to 600, z −1400 to 900 | 2.6 m per pixel |
| `map-gorge.png` | x −1950 to −1450, z −820 to −440 | 0.5 m per pixel |
| `map-town.png` | x −420 to 140, z −270 to 290 | 0.5 m per pixel |
| `map-mine.png` | x −1320 to −560, z −720 to −150 | 0.8 m per pixel |

The colours:

| Thing | Colour |
|---|---|
| Cliffs | red-brown |
| River | blue |
| Every 10 m contour | slightly darker |
| Sundown Run | dark grey |
| Goldspur Loop | blue |
| The tunnel | purple |
| The bridge | orange |
| Run-off | grey |
| Railway on grade, in the notch, on trestles | thin black, purple, brown |
| Glide lines | cyan |
| Checkpoints | yellow |
| Start, finish | green, red |
| Ramps and spectator areas | magenta |
| Structures over a road | orange boxes |
| Other places | white boxes |

**Conventions** (as in the game):
- +x is east, +z is south, y is up, all in metres.
- Compass bearing = atan2(dx, −dz): 0 is north, 90 is east.
- `s` is metres along the road from its first control point. On the sprint, race metres are s − 36.
- AI times come from the checker's speed model (the same one used for the current routes in Appendix D), not from a race.

---

## 0. In one page

| | Sundown Run (sprint, `wildwest-sundown`) | Goldspur Loop (circuit, `wildwest-goldspur`) |
|---|---|---|
| Length | 3,940 m race (s 36 to 3,976); 4,006 m of road; 4,626 m with the run-off | 1,635 m lap |
| Width | 13 m | 13 m |
| Tightest corner, centre / racing line | 13.6 m / 7.6 m | 25.6 m / 24.6 m |
| Steepest | 9.2 % | 2.8 % |
| Heights | 104–158.5 m | 117.3–120.1 m |
| Wing gate | the **Sundown Leap** over Sundown Gorge: 230 m span, apex 9.4 m, road round 404 m (1.76 × the span), saves about 14 s | across **Rattlesnake Gully**: 159 m span, apex 7.5 m, road round 298 m (1.88 ×), saves about 9 s |
| Ramps, rings | R1 Slickrock Ramp, R2 Culvert Jump, R4 Ore-cart Plank (optional); rings A and B | R3 Cattle Chute; ring C |
| Drift zone | Prospector's Bends, s 1,114–1,634 | Boot Hill Bends, s 1,247–1,457 |
| Set pieces | the Washout Trestle overhead, Last Chance Tunnel (208 m), Narrows Bridge (70 m), Sundown Arch | Main Street, the gully gate, Boot Hill, the stockyards |
| AI time | 93.6 s with the glide (108.7 s by road) | 58.9 s flying lap by road; about 49.5 s with the glide |

**Goldspur** is a gold-rush town on a bench under red mesas. Its **Main Street** is the grid for both routes. The **Sundown Run** races the Sundown Mail steam train west:
1. along the railway;
2. up a dry wash under the train's trestle;
3. through the Last Chance Mine and a tunnel bored through a sandstone reef;
4. off the canyon rim, over a 70 m slot gorge, and under a natural stone arch;
5. down to a dead-flat dry lake, where the sun sinks into a notch in the far range just before the line.

The **Goldspur Loop** circles the town past the stockyards, Rattlesnake Gully, the graveyard on Boot Hill and the church.

**The signature moment, the Sundown Leap:**
1. Burst out of the dark tunnel at 205 km/h, with the sun dead ahead, framed inside Sundown Arch 400 m away.
2. Fly off the rim, 86 m above a green river, level with the Sundown Mail's locomotive as it crosses its trestle 45 m to the left.
3. Fly through the Sundown Ring.
4. Land on the far rim and pass under the arch, with the sun still inside it.

---

## 1. Concept

**The fantasy.** You are the fastest thing in a gold-rush boomtown at sundown, racing the evening mail train out of Goldspur, through the Last Chance Mine and its tunnel, and off the rim of Sundown Gorge into the sun. The whole run is one long chase of a setting sun across red-rock desert, and you reach the dry lake's finish line just as the sun drops into a notch in the far range.

**The name.**
- City id `wildwest`, place line "Sundown Mesas", town Goldspur.
- Suggested tagline: "Race the sun from the gold town to the dry lake."
- Every name is invented (section 9).

**The visual identity.**
- **Horizontal land, cut by vertical lines.**
  - The horizontals: flat caprock mesa tops, level strata bands, the dead-level dry lake (playa) and the straight railway.
  - The vertical cuts: the slot gorge, the railway's rock cut and the tunnel.
  - The vertical silhouettes: 13–15 m candelabra cacti, the water tower, the mine's headframe, telegraph poles, the windmill, the train's smoke and dust devils.
- **Colour.**
  - Vermilion cliffs with cream caprock and violet shadows, under a sky that runs from gold to magenta.
  - Sage and cactus green are the only cool notes, apart from the river's green ribbon at the bottom of the gorge.
  - The town is weathered timber, barn red and cream paint.
  - The strata bands go by world height, so every cliff reads the same way (section 3.6).
- **Light.** The sun is low and dead ahead for most of the sprint:
  - dust and steam are lit from behind;
  - cacti have rim light;
  - shadows are long and point back at the camera;
  - the windscreen flares at Depot Corner, at the tunnel exit and on the Lake Road.
- **Motion.** The Sundown Mail, tumbleweeds, dust devils, steam, windmill blades, cattle in the stockyards and the ore buckets on the mine's tramway.

**The signature moment: the Sundown Leap.** Sundown Run, s 1,758–2,556, at 53–68 s of AI pace.

| AI time | s | What happens |
|---|---|---|
| 53.2 s | 1,758 | Into Last Chance Tunnel at 205 km/h. Timber sets and lanterns line it, with 30 m of rock overhead. |
| 56.7 s | 1,966 | Out of the west portal (7 m headroom, a timber frame). The sun is 3.4° up at a bearing of 271°: dead ahead, and inside the opening of Sundown Arch 400 m away. The opening spans −2.0° to 4.3° seen from the lip; the sun is at 3.2° there. A 15 m candelabra cactus stands black against the sky on the right; the east-rim crowd is on the left. |
| 59.8 s | 2,080 | **The lip.** The road turns hard right onto the Ledge; straight on is the wing gate. The wing opens over the corner's open outside. 42 m of bench go by underneath, then the rim, and the gorge drops 80 m to the river. |
| 60–65 s | glide | 230 m due west (268.6°), 86 m above the water at the gorge's centre, apex 9.4 m. **The Sundown Mail** is crossing the Sundown Trestle 45 m to the left: its locomotive's stack is 45 m from the glide line and 4.3 m below it, and its steam blows back east, away from the car. **The Sundown Ring** (ring A) hangs over the river. **Narrows Bridge**'s truss is 110 m to the right, where the road crosses. |
| 65.3 s | 2,484 | Touchdown on the west rim's landing straight, 15 s ahead of the road route. The train is now behind. |
| 67.5 s | 2,556 | Under **Sundown Arch** (34 m clear, 34 m span), with the sun still in its opening, 2.2° up. |
| 67–94 s | 2,556–3,976 | The Sundown Grade's esses swing the sun from one windscreen pillar to the other. Seen from the route, it sits in the **Sundown Gap** of the far Ember Range from s 2,166, and it sets into the gap at s 3,686, about 3.5 s before the line. |

**Why it's unforgettable:**
1. **One line.** Darkness, then sun, then the void, then the arch, all on bearings from 268.6° to 271.4°, so the target never leaves the windscreen. There is no cut.
2. **True scale shows.** The 70 m slot, the 75 m trestle, the 42 m arch and the car are in one frame. Scale is what makes desert canyons read as epic.
3. **A race against the train, won in the air.** The Sundown Mail has kept pace since the depot (section 4.6). The glide is where the player finally passes it.
4. **The sunset keeps time with the route.** The sky follows the leader's progress, so in this event the sun is always in the arch at the leap and always goes down at the line.

**The camera.** The chase camera holds the sun dead ahead from the portal to the arch; nothing new is needed for it. The replay's set pieces (section 4.8) add:
- a tunnel camera at the west portal, looking out at the sun;
- a glide camera;
- a river camera low on the water, looking up at the car crossing the sun.

---

## 2. Routes

The control points, widths, barrier zones, gates, drift zones and run-off are in `wwRoutes.ts` (section 2.6), in the game's `RouteDef` format. For the build:
- the ids become `wildwest-sundown` and `wildwest-goldspur`;
- `theme` becomes the city tag `'desert'` (the prototype says `'mountain'`, because `Theme` is still a closed list in today's `track.ts`);
- `city: 'wildwest'` and `land` are added (Japan's DESIGN.md 1.3).

Both routes are 13 m wide with 2.6 m shoulders, so the corridor is 9.1 m either side of the centre and the wall line 9.5 m. The default barrier is `wood`: a weathered post-and-rail fence. Collision walls follow both edges everywhere, as now, and open only at the wing-gate gaps. A `none` zone only hides the barrier mesh.

### 2.1 Sundown Run (sprint, `wildwest-sundown`)

| s | Section | Heading | Road height (m) | Barrier |
|---|---|---|---|---|
| 0–205 | **Main Street.** The grid is in front of the Gilded Spur saloon, between boardwalks, with false fronts from 17.2 m out. Then **Depot Corner**: left, with the water tower straight ahead before the turn. | N, then W | 120 | none (boardwalks and hitching rails) |
| 205–780 | **The Rail Run**, west. The railway is 61–73 m to the right and the stockyards are on the left. **Wash Turn** is right, in two parts. | W, then N | 120 → 117.3 | wood |
| 780–1,050 | **Long Wash**, up the arroyo's sandy floor between cutbanks. Under the **Washout Trestle** at s 870, then **R1 Slickrock Ramp** at s 960. | N/NNW | 117.3 → 113.7 (s 870) → 123.4 | none (the cutbanks are the edge) |
| 1,050–1,634 | **Prospector's Bends.** Out of the wash and up the fan in linked bends; the drift zone is s 1,114–1,634. The steepest grade, 9.2 %, is at s 1,186. | NW, then W | 123.4 → 156.4 | stone to s 1,640 (low red dry-stone walls) |
| 1,634–1,758 | **The Last Chance Mine yard.** Headframe on the right, stamp mill on the left, under the ore tramway (12 m headroom). | W | 156.4 → 158.5 | wood |
| 1,758–1,966 | **Last Chance Tunnel**, 208 m. | W | 158.5 → 155.3 | none (the lining) |
| 1,966–2,080 | **The east bench**, straight at the sun, to the gate's lip at s 2,080. | W | 155.3 → 158.0 | wood to s 2,062, then none |
| 2,080–2,484 | **The road round**, in this order: **the Ledge** north along the east rim; **Narrows Bridge** west over the slot (s 2,226–2,296); **the west rim road** south; then **the landing corner**. | N, W, S, W | 158.2 → 153.4 → 150.3 → 149.0 → 149.6 | none (invisible walls; the bridge's truss) |
| glide | **The Sundown Leap**, lip s 2,080 to landing s 2,484. | W (268.6°) | 159.4 → 149.8 | gate gaps |
| 2,484–2,700 | **The landing straight**, under **Sundown Arch** at s 2,556. | W | 149.6 → 146.7 | none |
| 2,700–3,700 | **Sundown Grade.** Sweeping esses down the west bench, with **R2 Culvert Jump** at s 3,034. | W (252–294) | 146.7 → 104.1 | wood |
| 3,700–3,976 | **The Lake Road**, dead straight across the Sundown Flats to the line. | W | 104 | none (marker posts only) |
| 3,976 to the end | The finish, then 620 m of run-off curving gently left across the playa. The car must stop within 480 m (the current sprints use 500, 530 and 180). | W, WSW | 104 | none |

**Settings** (section 2.6 has them all):
- `checkpointSpacing` 330, which gives 12 checkpoints;
- `minY` 100;
- `bridgeAbove` 9: only Narrows Bridge becomes a bridge;
- `startWing` 0.4;
- `runoff { stopAt: 480, barrier: 'none', legs: [140 m straight, 200 m at −0.5, 160 m at −1, 120 m at −0.3] }`.

**Drift zone.** Prospector's Bends, s 1,114–1,634 (520 m). These corners are listed as start s: smallest radius / turn / AI's slowest speed:
- 1,058: 86 m / −14° / 123 km/h;
- 1,094: 71 m / −63° / 105 km/h;
- 1,232: 115 m / −4° / 142 km/h;
- 1,262: 64 m / +83° / 105 km/h;
- 1,422: 99 m / −7° / 135 km/h;
- 1,460: 64 m / −60° / 100 km/h;
- 1,590: 144 m / −2° / 145 km/h.

These are linked medium-speed bends with the low red dry-stone walls that make a drift zone read well.

**Wing gate: the Sundown Leap.** In the route data:

```ts
wingGates: [{ launch: [-1554, -560], land: [-1785, -560] }]
```

| | Value |
|---|---|
| Lip | s 2,080, at (−1555.1, 159.4, −554.6) |
| Landing | s 2,484, at (−1785.1, 149.8, −560.0) |
| Bearing | 268.6° |
| Span | 230 m (the recipe's range is 120–230 m) |
| Apex | 9.4 m (limit 16 m) |
| Fall | 9.6 m |
| Road round | 404 m, 1.76 × the span (the recipe wants more than 1.15 ×) |
| Least clearance | 1.1 m, at 6 % of the span, where the line leaves the bench. Japan's garden gate has 0.6 m at its touchdown. |
| Over the gorge's centre | the glide is at 164.3 m, 86.3 m above the water |
| Wall gaps | s 2,062–2,108 and 2,406–2,492, both on the left |
| Time saved (AI) | about 14.3 s: 20.1 s by road against about 5.7 s of glide |

**Risk 5 in Japan's design ("a descending glide clips the platform")** doesn't apply here. Past the lip there are 42 m of level bench (the least clearance, 1.1 m, is 14 m out) and then the open gorge, so the ground falls away faster than the glide line does.

**Where the landing gap goes wrong.** The landing gap is on the outside of the west-rim corner (s 2,392, R 24 m, +87°), because the glide comes in over that corner's outer half:
- A car that runs wide on the ground route there has 12.6–17.7 m of flat bench before the rim.
- The AI takes the corner at about 51 km/h.
- If a car does go over the rim, it needs the gameplay branch's respawn for falls (Japan relies on the same). It should respawn on the landing straight.

**Last Chance Tunnel.** In the prototype route data:

```ts
tunnels: [{ from: 1758, to: 1966, name: 'Last Chance Tunnel' }]
```

`check-ww.ts` finds the portals from the rock cover: they are where there is at least 9 m of rock over the road.

| | Value |
|---|---|
| East portal | (−1233.0, −563.5), road 158.5 m |
| West portal | (−1441.0, −560.0), road 155.3 m |
| Length | 208 m, falling 1.5 % to the west |
| Rock over the road | 14.1 m (east portal) and 12.0 m (west portal); at least 30.1 m from 6 m inside each portal |

The portals stand at the foot of the Reef's caprock cliffs. The tunnel needs engine work (section 6.1), and there is a fallback if that work is refused.

**Narrows Bridge.** s 2,226–2,296 (70 m), along z −670 from x −1613.8 to −1681.8:
- the deck falls from 153.4 to 150.4 m;
- it is 72–75 m above the river (78 m), and 76.4 m above the lowest ground under it by the checker's measure;
- it is a timber-and-iron Howe through truss with 6.5 m clear inside.

In the route data:

```ts
dressedSpans: [{ from: 2226, to: 2296, dress: 'truss' }]
```

The pipeline draws the deck and the city's art draws the truss instead of pillars, as Japan does for its hump bridge.

**Lamp pools** (`lampZones`, at most 4):

| s | Place | Spacing | Side |
|---|---|---|---|
| 0–205 | Main Street; the lamps are on the boardwalk posts | 22 m | both |
| 1,634–1,758 | Mine yard lanterns | 30 m | right |
| 1,758–1,966 | Tunnel lanterns on the timber sets | 24 m | both |
| 3,880–4,006 | The finish and water stop | 30 m | left |

The lamp colour is a kerosene amber; `ATMOSPHERE.md` picks it.

**Grid, finish and run-off:**
- Grid rows at s 34, 24 and 14, 2.6 m either side of the centre line: six cars between the saloon and the hotel.
- The start line at (0, 40).
- The finish at s 3,976, (−3231.5, 104.0, −551.0), with `raceEnd` at s 4,006.
- The run-off ends at (−3877.7, −505.5). The road there is closed with hay bales, a timber sawhorse barricade and a wagon (the `closure` style, drawn by `LANDMARKS.md`).

**A street behind the grid.** Main Street must carry on south of the first control point, from z 76 to about z 110, as a dirt street. Then the hero shot, which looks back down the street, sees the town and not a road end. (The circuit's Church Corner comes in there anyway.)

### 2.2 Goldspur Loop (circuit, `wildwest-goldspur`)

| Lap s | Section | Heading | Barrier |
|---|---|---|---|
| 0–140 | **Main Street** north. The start line is at (0, 40), the same place as the sprint's. | N | none |
| 140–300 | **Depot Corner**, then the Rail Run west. This is the same road as the sprint. | N, then W | wood |
| 300–560 | **Stockyard Turn**, left (R 32 m), heading south between the pens. | W, then S | wood |
| 560–830 | **The Chute Straight**, with **R3 Cattle Chute** in the right lane at s 700. | S | wood |
| 830–954 | **Gully Corner**, left (R 26–28 m), heading east. The gully gate's lip is at s 954.5. | S, then E | stone from s 830 |
| 954–1,250 | **The road round Rattlesnake Gully**: it loops north round the gully's head and back. | E, N, E, S, E | stone to s 1,250 |
| glide | **The gully gate**, lip s 954.5 to landing s 1,252.7. | E (90.1°) | gate gaps |
| 1,247–1,457 | **Boot Hill Bends** (drift zone), past the graveyard on its knoll. They end with **Church Corner** at s 1,383: left (R 35 m), round the church. | E, then N | wood |
| 1,457–1,635 | Back into Main Street: a left kink (R 73 m), then a right (R 58 m) onto the street. | N | none from s 1,460 |

**Settings:**
- `checkpointSpacing` 280, which gives 6 checkpoints;
- `minY` 100;
- no bridges;
- grid rows at s 1,628.9, 1,618.9 and 1,608.8, on Main Street behind the line.

**Drift zone.** Boot Hill Bends, s 1,247–1,457. The corners (start s: smallest radius / turn / AI's slowest speed):
- 1,255: 51 m / +20° / 93 km/h;
- 1,329: 67 m / −22° / 113 km/h;
- 1,383: 35 m / −83° / 65 km/h;
- 1,453: 73 m / −36° / 95 km/h.

**Wing gate: the gully gate.** In the route data:

```ts
wingGates: [{ launch: [-262, 216], land: [-102, 216] }]
```

| | Value |
|---|---|
| Lip | s 954.5, at (−260.9, 120.5, 215.9) |
| Landing | s 1,252.7, at (−102.1, 120.3, 215.6) |
| Bearing | 90.1° |
| Span | 158.8 m |
| Apex | 7.5 m |
| Road round | 298.2 m, 1.88 × the span |
| Least clearance | 0.7 m at 94.5 %, the touchdown, as on the current gates |
| Wall gaps | s 936–969 and 1,207–1,261, both on the right |
| Time saved (AI) | about 9.4 s |

The gully is 12 m deep with cutbanks; the line crosses it 50 m below its head. A car that dives early lands on the gully's sandy floor and needs the respawn for falls.

**Lamp pools:**

| s | Place | Spacing | Side |
|---|---|---|---|
| 0–140 | Main Street | 22 m | both |
| 1,460–1,636 | Main Street | 22 m | both |
| 1,300–1,460 | Church Corner's lanterns | 30 m | left |

### 2.3 Ramps and rings

Ramps are kickers in one lane, or across the road, that launch the wing (the gameplay branch's physics). The road under every launch line is straight enough, and clear of tall things, for the distances given here. **Straight reach** is how far a straight hop from the lane's middle stays inside the wall lines. **Road vs launch line** compares the road with the launch grade carried on: negative means the road rises above that line.

| Ramp | Route, s | Position (x, z), road y | Lane | Heading | Road there | Landing zone | Straight reach | Road vs launch line at 30 / 60 / 90 m | Dress |
|---|---|---|---|---|---|---|---|---|---|
| **R1 Slickrock Ramp** | sprint, s 960 | (−609.7, −326.2), 117.0 m | left | 353.2° | R 507 m, +4.3 % | s 996–1,026 | 106 m | −0.3 / −1.3 / −2.4 m | A sandstone ledge across the wash's floor, 90 m past the Washout Trestle. The landing comes before the braking for the Bends (s 1,058). |
| **R2 Culvert Jump** | sprint, s 3,034 | (−2316.6, −576.0), 132.5 m | both | 245.8° | R 1,900 m, −5.8 % | s 3,070–3,100 | 102 m | −0.1 / −0.2 / −0.4 m | A low timber ramp over a flood culvert's stone headwall where a wash crosses under the road. |
| **R3 Cattle Chute** | circuit, s 700.4 | (−346.6, 30.9), 118.4 m | right | 182.9° | straight, −0.7 % | s 736–766 | 162 m | 0.0 / 0.0 / −0.1 m | A timber loading chute laid as a ramp beside the stockyards. |
| R4 Ore-cart Plank (optional) | sprint, s 1,652 | (−1128.4, −579.9), 156.5 m | right | 255.8° | R 428 m, +0.8 % | s 1,688–1,718 | 116 m | −0.3 / −1.1 / −1.3 m | Planks over an ore-cart track in the mine yard. |

**Route data:**
- sprint: `ramps: [{ s: 960, kind: 'kicker' }, { s: 3034, kind: 'kicker' }]`, plus `{ s: 1652, kind: 'kicker' }` if R4 is kept;
- circuit: `ramps: [{ s: 700, kind: 'kicker' }]`.

`RampSite` has no lane yet. Section 6 asks for an optional `lane: -1 | 0 | 1`.

**Speeds:**
- R1: about 148 km/h.
- R2: about 216 km/h. That makes R2 the big one: an 8° kick gives a flight of about 1.7 s and 100 m, right at its 102 m straight reach. The road curves only gently there (R 1,900 m), but the kick should stay at 8° or less unless the wing steers the car down the road.
- R4: about 170 km/h.

**R4 is off by default.** Its flight passes under the ore tramway 39 m on, with 12 m headroom over the road, and its straight line reaches the tunnel's east portal (7 m headroom) after 106 m. Keep it only if ramp flights land within about 1.5 s and never turn into a long glide.

**Rings:**

| Ring | Where | Centre (x, y, z) | Facing | Notes |
|---|---|---|---|---|
| **A, the Sundown Ring** | on the Sundown Leap's glide line, 41.3 % of the span, over the gorge's centre | (−1650.0, 164.3, −556.8) | 271.4° | The sun sits in it at the leap (3.2° up at 271.4°). |
| **B, the Culvert Ring** | 30 m past R2 | (−2344.2, 136.3, −564.2), 5.5 m above the road | 249.0° | |
| **C, the Chute Ring** | 28 m past R3 | (−348.0, 122.7, 58.8), 4.5 m above the road | 183.0° | |

In route data, `rings: [{ x, y, z, yaw }]`. Rings B and C must be moved onto the real ramp flights once the gameplay branch has its ramp physics: a ring on the arc's highest point, about 0.4 of the way along.

### 2.4 Checks: the new routes and the current ones

From `check-ww.ts` and `stats-current.ts`, using the game's own `Track` and the same speed model for all seven routes. The raw output is in Appendices C and D.

| Route | Kind | Length (m) | Width | Tightest radius, centre / line (m) | Steepest | Heights (m) | Climb (m) | Corners | AI average speed, time | Wing gates: span / apex / time saved | Crosses itself | Closest approach of non-adjacent road (m) |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **Sundown Run** | sprint | 4,006 | 13 | 13.6 / 7.6 | 9.2 % | 104–158.5 | 51 | 16 | 167 km/h, 86 s | 230 m / 9.4 m / 14.3 s | no | 113.8 |
| **Goldspur Loop** | circuit | 1,635 | 13 | 25.6 / 24.6 | 2.8 % | 117.3–120.1 | 4 | 13 | 113 km/h, 52 s | 159 m / 7.5 m / 9.4 s | no | 86.4 |
| Corniche Alta | sprint | 3,546 | 13.5 | 13.5 / 6.7 | 13 % | 34.5–81.1 | 35 | 31 | 140 km/h, 91 s | 194 and 188 m / 7.7 m / 11.4 s each | no | 109.1 |
| Gull Point | circuit | 2,244 | 14 | 15.8 / 10.3 | 13 % | 15.9–41 | 48 | 13 | 143 km/h, 56 s | 198 m / 6.8 m / 9.5 s | no | 118.6 |
| Porto Lume | circuit | 1,168 | 13 | 12.3 / 10.7 | 5.1 % | 3.2–7.3 | 5 | 12 | 124 km/h, 34 s | 167 m / 5.4 m / 5.9 s | no | 120.3 |
| Greywater Pines | sprint | 3,690 | 12.5 | 18.8 / 15.9 | 12.2 % | 90.4–173.3 | 123 | 17 | 169 km/h, 79 s | 224 m / 5.0 m / 12.6 s | no | 57.3 |
| Halvard Pass | sprint | 2,604 | 13 | 22.5 / 15.9 | 12.6 % | 241.8–417.4 | 199 | 28 | 108 km/h, 87 s | 149 m / 9.0 m / 9.8 s | no | 63.0 |

The AI time is the checker's estimate: the road's length divided by the average of the AI's target speeds, with no glide and no limits on acceleration or braking. It is computed the same way for all seven routes. The race clock in section 2.5 adds the launch from the grid and the braking limits: 93.6 s from a standing start to the finish with the glide, 108.7 s by road.

**Corners** on the new routes (start s: smallest centre radius / turn / AI's slowest speed):
- Sundown Run: 200: 28 m / −84° / 57 km/h; 790: 18 / +44 / 49; 818: 38 / +36 / 60; 1,058: 86 / −14 / 123; 1,094: 71 / −63 / 105; 1,232: 115 / −4 / 142; 1,262: 64 / +83 / 105; 1,422: 99 / −7 / 135; 1,460: 64 / −60 / 100; 1,590: 144 / −2 / 145; 2,082: 23 / +88 / 50; 2,186: 14 / −85 / 32; 2,294: 25 / −89 / 54; 2,392: 24 / +87 / 51; 2,838: 130 / −6 / 168; 3,424: 126 / −12 / 135.
- Goldspur Loop: 164: 28 / −83 / 57; 482: 32 / −82 / 62; 840: 28 / −84 / 64; 934: 26 / −71 / 61; 1,021: 79 / +11 / 102; 1,043: 26 / +137 / 57; 1,195: 36 / −67 / 65; 1,255: 51 / +20 / 93; 1,329: 67 / −22 / 113; 1,383: 35 / −83 / 65; 1,453: 73 / −36 / 95; 1,537: 112 / −5 / 130; 1,559: 58 / +43 / 89.

**Is it drivable with today's handling?**
- **Tightest corners.** The tightest is the left onto Narrows Bridge (centre 13.6 m, 32 km/h). That is like Corniche's 14–16 m hairpins and Porto's 12.3 m corners, so today's handling already copes with it.
- **Width** is 13 m, as on Porto and Halvard.
- **Grades.** The steepest, 9.2 %, is gentler than every current route except Porto.
- **Self-crossing.** Neither route crosses itself.
- **Closest approach.** The sprint's closest approach is the Ledge to the west rim road across the gorge (113.8 m). The circuit's is the loop round the gully's head (86.4 m).
- **Wing gates.** Both lie inside the current family: spans 149–224 m, apexes 5.0–9.0 m. The Sundown Leap's 9.4 m apex is just above Halvard's 9.0 m.

**Japan's recipe (1.11), checked:**

| Check | Result |
|---|---|
| Gate spans 120–230 m | 230 m and 159 m: pass |
| Road round more than 1.15 × the span | 1.76 × and 1.88 ×: pass |
| Apex 16 m or less | 9.4 m and 7.5 m: pass |
| Grades 10 % or less | 9.2 % and 2.8 %: pass |
| No unwanted bridges | the only bridge is Narrows Bridge: pass |
| Landmark sight line | section 4.4: pass |
| Glide lanes: nothing within 4.6 + 4 m of a glide line | nearest is the east-rim crowd at 17.4 m: pass |
| Landmarks over 10 m: 20 m from glide lines and ramp flights | nearest is the Sundown Trestle, 41.0 m from the leap's line; the stamp mill, 30.4 m from R4's flight: pass (Appendix K) |
| Clearance: 4 m from the corridor | every place passes; the closest are 4.4 m (Appendix C) |
| Lengths 2.2–3.7 km | **not met, on purpose** (below) |

**The length exceptions:**
- **Sundown Run** races 3,940 m, 6 % over 3.7 km. Its AI time with the glide (94 s) is in line with Corniche's 91 s and Halvard's 87 s. The extra length is the Lake Road finale, flat out into the setting sun.
  - *Fallback:* move the finish to s 3,740, at the foot of the Grade. The race becomes 3,704 m and about 90 s, and the sun then sets 54 m before the line instead of 290 m. Nothing else changes.
- **Goldspur Loop** is 1,635 m a lap, like Porto Lume's 1,168 m. Its events run 2–4 laps.

### 2.5 The race clock (AI pace, Sundown Run)

From `timeline.ts` (Appendix F), using the checker's speed model, including the launch from the grid and the braking limits.

| Mark | s | AI time | Speed |
|---|---|---|---|
| Crossing the start line | 36 | 2.2 s | 39 km/h |
| Braking for Depot Corner | 170 | 7.7 s | 115 km/h |
| Depot Corner apex | 215 | 9.6 s | 66 km/h |
| On the Rail Run | 300 | 13.6 s | 108 km/h |
| Wash Turn apex | 805 | 25.5 s | 54 km/h |
| Under the Washout Trestle | 870 | 28.7 s | 101 km/h |
| R1 Slickrock Ramp | 960 | 31.3 s | 148 km/h |
| Prospector's Bends | 1,114–1,634 | 35.2–50.7 s | 107 → 161 km/h |
| Under the ore tramway | 1,690 | 51.9 s | 182 km/h |
| Last Chance Tunnel | 1,758–1,966 | 53.2–56.7 s | 205 → 181 km/h |
| The lip | 2,080 | 59.8 s | 78 km/h on the road's corner speed; a launch through the gate carries more |
| Landing | 2,484 | 65.3 s (80.4 s by road) | 101 km/h |
| Sundown Arch | 2,556 | 67.5 s | 139 km/h |
| R2 Culvert Jump | 3,036 | 77.0 s | 216 km/h |
| Finish | 3,976 | 93.6 s (108.7 s by road) | 296 km/h |

On the Goldspur Loop, by road: a standing first lap of 62.8 s and flying laps of 58.9 s. The gully glide saves about 9.4 s a lap.

### 2.6 The route data (`wwRoutes.ts`, pasted)

The control points with their widths, barrier zones, gates, drift zones and run-off. `profiled()` is the game's own `profiled()` from `src/world/routes.ts`, run against this land, with one change: heights are interpolated only between two tunnel points, so the tunnel doesn't follow the hill above it. Japan's DESIGN.md moves `profiled` into `routeKit.ts`, and the build would use that copy. `T()` marks the tunnel's control points.

```ts
// The Sundown Mesas routes, written in the game's RouteDef format (src/world/track.ts).
// Sundown Run: the hero sprint, Goldspur to the Sundown Flats. Goldspur Loop: the town circuit.

import { naturalHeight } from './wwTerrain';
import type { RouteDef, RoutePoint } from './track';

/** Points on a circle round (cx, cz) of radius r, from angle a0 to a1 (rad, x = cos, z = sin),
 *  `steps` segments; the first point is left out when skipFirst (it joins the previous piece). */
export function arc(cx: number, cz: number, r: number, a0: number, a1: number, steps: number, skipFirst = false): RoutePoint[] {
  const out: RoutePoint[] = [];
  for (let k = skipFirst ? 1 : 0; k <= steps; k++) {
    const a = a0 + ((a1 - a0) * k) / steps;
    out.push({ x: +(cx + r * Math.cos(a)).toFixed(1), z: +(cz + r * Math.sin(a)).toFixed(1) });
  }
  return out;
}

/** The game's profiled() (routes.ts) against this region's ground: heights for the control points
 *  from the ground smoothed along the road (plus or minus `window` m), the grade held under maxGrade.
 *  Points that already have y keep it. */
export function profiled(points: RoutePoint[], window = 60, maxGrade = 0.09): RoutePoint[] {
  const step = 4;
  const hs: number[] = [];
  const at: number[] = [0];
  const fixed: (number | undefined)[] = [];
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i];
    const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / step));
    for (let k = 0; k < n; k++) {
      hs.push(naturalHeight(a.x + ((b.x - a.x) * k) / n, a.z + ((b.z - a.z) * k) / n));
      fixed.push(k === 0 ? a.y : undefined);
    }
    at.push(hs.length);
  }
  const last = points[points.length - 1];
  hs.push(naturalHeight(last.x, last.z));
  fixed.push(last.y);
  // fixed heights (tunnels, bridges) pull the profile: they replace the ground at their samples
  // and the samples between two fixed ones are interpolated, so a tunnel does not climb the hill
  const fIdx = fixed.map((f, i) => (f !== undefined ? i : -1)).filter((i) => i >= 0);
  for (let k = 1; k < fIdx.length; k++) {
    const a = fIdx[k - 1], b = fIdx[k];
    const pa = points[at.indexOf(a)], pb = points[at.indexOf(b)];
    if (pa?.y === undefined || pb?.y === undefined) continue;
    if ((pa as RoutePoint & { tunnel?: boolean }).tunnel && (pb as RoutePoint & { tunnel?: boolean }).tunnel) {
      for (let i = a; i <= b; i++) hs[i] = pa.y + ((pb.y - pa.y) * (i - a)) / (b - a);
    }
  }
  for (const i of fIdx) hs[i] = fixed[i]!;
  const w = Math.round(window / step);
  const sm = hs.map((_, i) => {
    if (fixed[i] !== undefined) return hs[i];
    let sum = 0, cnt = 0;
    for (let k = -w; k <= w; k++) {
      const j = i + k;
      if (j < 0 || j >= hs.length) continue;
      const wt = 1 - Math.abs(k) / (w + 1);
      sum += hs[j] * wt;
      cnt += wt;
    }
    return sum / cnt;
  });
  const lim = maxGrade * step;
  for (let pass = 0; pass < 3; pass++) {
    for (let i = 1; i < sm.length; i++) if (fixed[i] === undefined) sm[i] = Math.min(Math.max(sm[i], sm[i - 1] - lim), sm[i - 1] + lim);
    for (let i = sm.length - 2; i >= 0; i--) if (fixed[i] === undefined) sm[i] = Math.min(Math.max(sm[i], sm[i + 1] - lim), sm[i + 1] + lim);
  }
  return points.map((p, i) => ({ x: p.x, z: p.z, y: p.y ?? +sm[at[i]].toFixed(2) }));
}

const T = (p: RoutePoint): RoutePoint & { tunnel: boolean } => ({ ...p, tunnel: true });

// ---------------------------------------------------------------- Sundown Run (sprint)

export const LEAP_Z = -560; // the line the Sundown Leap flies along, due west
export const E_LEG = -1586; // the Ledge: the east rim road, heading north
export const W_LEG = -1716; // the west rim road, heading south
export const BRIDGE_Z = -670; // Narrows Bridge
const R_TURN = 28; // where the Ledge and the west rim road leave and rejoin the leap line
const R_BRIDGE = 26; // the corners onto and off Narrows Bridge
/** the Last Chance Tunnel's portals, east and west (the checker turns them into route distances) */
export const PORTALS: [number, number][] = [[-1242, -563], [-1466, -560]];
/** Prospector's Bends: the drift zone runs from the first bend to the mine yard's gate */
export const BENDS: [number, number][] = [[-660, -470], [-1112, -585]];

export function sundownRun(tunnel = { from: 0, to: 0 }, bends = { from: 0, to: 0 }): RouteDef {
  const pts: RoutePoint[] = [
    // Goldspur Main Street, heading north: the grid in front of the Gilded Spur saloon
    { x: 0, z: 76 }, { x: 0, z: 40 }, { x: 0, z: -20 }, { x: 0, z: -80 },
    // Depot Corner: left at the depot, the water tower straight ahead
    ...arc(-32, -125, 32, 0, -Math.PI / 2, 4),
    // the Rail Run: west, the railway on the right, the stockyards on the left
    { x: -85, z: -159 }, { x: -170, z: -162 }, { x: -260, z: -164 }, { x: -350, z: -166 }, { x: -440, z: -169 }, { x: -520, z: -172 },
    // Wash Turn: right, down into Long Wash
    ...arc(-560, -217, 45, Math.PI / 2, Math.PI, 4, true),
    // up the arroyo's floor, under the Washout Trestle (the railway overhead at z = -235)
    { x: -606, z: -265 }, { x: -608, z: -310 }, { x: -614, z: -355 },
    // the Slickrock Ramp: a sandstone ledge across the floor (left lane), heading NNW
    { x: -625, z: -400 }, { x: -640, z: -440 },
    // Prospector's Bends: out of the wash and up the fan in linked bends (drift zone)
    { x: -672, z: -476 }, { x: -720, z: -492 }, { x: -770, z: -485 }, { x: -820, z: -470 }, { x: -872, z: -478 },
    { x: -912, z: -508 }, { x: -936, z: -552 }, { x: -968, z: -590 }, { x: -1015, z: -606 }, { x: -1065, z: -600 },
    { x: -1110, z: -585 },
    // the Last Chance Mine yard: headframe right, stamp mill left, under the ore tramway
    { x: -1150, z: -575 }, { x: -1195, z: -568 },
    // Last Chance Tunnel through the Reef
    T({ x: -1240, z: -563, y: 158.5 }), T({ x: -1300, z: -561, y: 157.6 }), T({ x: -1360, z: -560, y: 156.7 }),
    T({ x: -1420, z: -560, y: 155.8 }), T({ x: -1470, z: -560, y: 155.0 }),
    // out onto the east bench, straight at the sun: the kicker is in the left lane
    { x: -1505, z: LEAP_Z }, { x: E_LEG + R_TURN, z: LEAP_Z },
    // the ground route: the Ledge, north along the rim (no rail on the drop)
    ...arc(E_LEG + R_TURN, LEAP_Z - R_TURN, R_TURN, Math.PI / 2, Math.PI, 3, true),
    { x: E_LEG, z: -616 },
    // Narrows Bridge: west across the slot
    ...arc(E_LEG - R_BRIDGE, BRIDGE_Z + R_BRIDGE, R_BRIDGE, 0, -Math.PI / 2, 3, true),
    { x: -1630, z: BRIDGE_Z, y: 152.2 }, { x: -1651, z: BRIDGE_Z, y: 151.8 }, { x: -1672, z: BRIDGE_Z, y: 151.4 },
    ...arc(W_LEG + R_BRIDGE, BRIDGE_Z + R_BRIDGE, R_BRIDGE, -Math.PI / 2, -Math.PI, 3),
    // the west rim road, south
    { x: W_LEG, z: -616 },
    ...arc(W_LEG - R_TURN, LEAP_Z - R_TURN, R_TURN, 0, Math.PI / 2, 3),
    // the landing straight, through Sundown Arch
    { x: -1790, z: LEAP_Z }, { x: -1860, z: LEAP_Z }, { x: -1930, z: -562 },
    // Sundown Grade: sweeping esses down the west bench, the sun swinging from one pillar of the
    // windscreen to the other
    { x: -2000, z: -572 }, { x: -2070, z: -600 }, { x: -2140, z: -622 }, { x: -2210, z: -618 }, { x: -2280, z: -592 },
    { x: -2350, z: -562 }, { x: -2420, z: -541 }, { x: -2490, z: -539 }, { x: -2560, z: -560 }, { x: -2630, z: -592 },
    { x: -2700, z: -610 }, { x: -2770, z: -600 }, { x: -2840, z: -574 }, { x: -2910, z: -557 },
    // the Lake Road: dead straight across the Sundown Flats to the line
    { x: -2990, z: -552 }, { x: -3070, z: -551 }, { x: -3150, z: -551 }, { x: -3230, z: -551 }, { x: -3262, z: -551 },
  ];
  return {
    id: 'sundown', name: 'Sundown Run', area: 'Goldspur to the Sundown Flats', theme: 'mountain', // the framework's desert theme when it exists
    closed: false,
    points: profiled(pts, 50, 0.088), width: 13, barrier: 'wood', // 'wood': post-and-rail, weathered timber
    barrierZones: [
      { from: 0, to: 205, kind: 'none' }, // Main Street and Depot Corner: boardwalks and hitching rails, no barrier
      { from: 780, to: 1050, kind: 'none' }, // the arroyo floor: its cutbanks are the edge
      { from: 1050, to: 1640, kind: 'stone' }, // Prospector's Bends: low red dry-stone walls (the drift zone reads well)
      { from: 1758, to: 1966, kind: 'none' }, // Last Chance Tunnel: its timbered lining is the edge
      { from: 2062, to: 2700, kind: 'none' }, // the leap, the Ledge, Narrows Bridge (its truss), the west rim, the arch
      { from: 3700, to: 4006, kind: 'none' }, // the Sundown Flats: marker posts only
    ],
    wingGates: [{ launch: [E_LEG + R_TURN + 4, LEAP_Z], land: [-1785, LEAP_Z] }],
    checkpointSpacing: 330, minY: 100, bridgeAbove: 9,
    tunnels: [{ from: tunnel.from, to: tunnel.to, name: 'Last Chance Tunnel' }],
    startWing: 0.4,
    driftZones: [{ from: bends.from, to: bends.to, name: "Prospector's Bends" }],
    runoff: { stopAt: 480, barrier: 'none', legs: [
      { len: 140, curv: 0, grade: 0 }, { len: 200, curv: -0.5, grade: 0 }, { len: 160, curv: -1, grade: 0 }, { len: 120, curv: -0.3, grade: 0 },
    ] },
  } as RouteDef;
}

// ---------------------------------------------------------------- Goldspur Loop (circuit)

export const BOOT_HILL: [number, number][] = [[-108, 214], [56, 200]];

export function goldspurLoop(bends = { from: 0, to: 0 }): RouteDef {
  const pts: RoutePoint[] = [
    // the line on Main Street, heading north (the same spot as Sundown Run's)
    { x: 0, z: 40 }, { x: 0, z: -20 }, { x: 0, z: -80 },
    ...arc(-32, -125, 32, 0, -Math.PI / 2, 4),
    { x: -85, z: -159 }, { x: -170, z: -162 }, { x: -260, z: -164 },
    // Stockyard Turn: left, south between the pens
    ...arc(-300, -126, 38, -Math.PI / 2, -Math.PI, 4),
    // the Chute Straight: the Cattle Chute ramp in the right lane
    { x: -342, z: -60 }, { x: -346, z: 20 }, { x: -350, z: 100 }, { x: -352, z: 160 },
    // Gully Corner: left, east along the south edge of town
    ...arc(-310, 172, 42, Math.PI, Math.PI / 2, 4, true),
    // Rattlesnake Gully: the road swings round its head while the gate flies straight across
    { x: -268, z: 212 }, { x: -250, z: 196 }, { x: -241, z: 170 }, { x: -233, z: 140 }, { x: -216, z: 112 },
    { x: -190, z: 103 }, { x: -166, z: 113 }, { x: -155, z: 140 }, { x: -148, z: 170 }, { x: -138, z: 198 }, { x: -118, z: 213 },
    // Boot Hill Bends: past the graveyard on its knoll (drift zone)
    { x: -88, z: 218 }, { x: -55, z: 234 }, { x: -18, z: 250 }, { x: 20, z: 252 },
    // Church Corner: left, back into Main Street
    ...arc(20, 212, 40, Math.PI / 2, 0, 4, true),
    { x: 60, z: 188 }, { x: 52, z: 158 }, { x: 32, z: 128 }, { x: 10, z: 103 }, { x: 0, z: 76 },
  ];
  return {
    id: 'goldspur', name: 'Goldspur Loop', area: 'Goldspur town', theme: 'mountain', // desert
    closed: true,
    points: profiled(pts, 40, 0.08), width: 13, barrier: 'wood',
    barrierZones: [
      { from: 0, to: 140, kind: 'none' }, // Main Street
      { from: 830, to: 1250, kind: 'stone' }, // round Rattlesnake Gully's head
      { from: 1460, to: 1636, kind: 'none' }, // Church Corner's green and Main Street
    ],
    wingGates: [{ launch: [-262, 216], land: [-102, 216] }],
    checkpointSpacing: 280, minY: 100,
    driftZones: [{ from: bends.from, to: bends.to, name: 'Boot Hill Bends' }],
  } as RouteDef;
}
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
// Sundown Mesas (the Wild West city): one height function for the whole region.
// +x is east, +z is south, y is up, metres (the game's convention). There is no sea: the lowest
// ground is the river at the bottom of Sundown Gorge (76-80 m), so the sea plane at y = 0 is
// always hidden (the city should switch it off anyway).
// Pure TS (no three.js) so the layout checks run in Node.

import { Simplex } from './core/rng';
import { clamp, lerp, smoothstep } from './core/math';

const nA = new Simplex(18490124); // broad swells
const nB = new Simplex(1869); // outlines, ledges, erosion
const nC = new Simplex(5150); // badlands rills

// ---------------------------------------------------------------- data the builders reuse

/** Goldspur: the town site is levelled to the street (120 m). Main Street runs north-south on x = 0. */
export const TOWN = { x: -15, z: 30, rx: 300, rz: 340, y: 120 };

/** A flat-topped mesa or butte: a superellipse cap with a sheer caprock cliff and a talus apron. */
export interface Mesa {
  name: string;
  x: number; z: number;
  /** half extents of the flat top (m) and its rotation (rad, about y) */
  rx: number; rz: number; rot: number;
  /** absolute height of the top (m) */
  top: number;
  /** height of the sheer caprock cliff below the rim (m); the rest is talus */
  cliff: number;
  /** horizontal reach of the talus apron beyond the cliff foot (m) */
  talus: number;
  /** superellipse exponent: 2 = ellipse, 4 = rounded box */
  p?: number;
}

export const MESAS: Mesa[] = [
  // the great mesa north of everything: fills the view up Main Street and up the gorge
  { name: 'Broken Bow Mesa', x: -700, z: -1650, rx: 820, rz: 330, rot: 0.08, top: 268, cliff: 90, talus: 260, p: 3 },
  // the Reef: the long rock wall the Last Chance Tunnel goes through; it joins Broken Bow Mesa
  { name: 'Last Chance Reef', x: -1352, z: -880, rx: 105, rz: 560, rot: 0.04, top: 214, cliff: 48, talus: 90, p: 3.2 },
  // south of town: the anvil-topped butte the circuit swings past
  { name: 'Anvil Butte', x: -230, z: 700, rx: 120, rz: 70, rot: -0.3, top: 196, cliff: 46, talus: 120, p: 2.6 },
  // west bench, north of the arch: a low mesa that frames the gorge's far side
  { name: 'Redhorse Mesa', x: -2050, z: -1150, rx: 260, rz: 190, rot: -0.2, top: 214, cliff: 44, talus: 150, p: 3 },
  // horizon: east and north-east of town
  { name: 'Saddleback Mesa', x: 1550, z: -1250, rx: 520, rz: 260, rot: 0.35, top: 232, cliff: 60, talus: 220, p: 3 },
  { name: 'Lone Chimney Butte', x: 1150, z: 200, rx: 70, rz: 60, rot: 0.6, top: 228, cliff: 70, talus: 110, p: 2.4 },
  { name: 'Teapot Butte', x: 2350, z: 950, rx: 160, rz: 120, rot: -0.2, top: 210, cliff: 50, talus: 160, p: 2.8 },
  // horizon: south and south-west, past the badlands
  { name: 'Coffer Mesa', x: -1200, z: 1900, rx: 700, rz: 300, rot: -0.15, top: 236, cliff: 70, talus: 240, p: 3.2 },
  { name: 'Sentinel Butte', x: 600, z: 1750, rx: 110, rz: 90, rot: 0.2, top: 250, cliff: 90, talus: 130, p: 2.6 },
  // horizon: far north and north-west (in the far terrain ring)
  { name: 'High Table', x: -300, z: -3400, rx: 1300, rz: 500, rot: 0.05, top: 330, cliff: 110, talus: 320, p: 3.4 },
  { name: 'Blackhat Mesa', x: -3300, z: -2300, rx: 520, rz: 380, rot: 0.3, top: 250, cliff: 80, talus: 260, p: 3 },
];

/** Sundown Gorge: a sheer slot cut by the river, north to south. Centre line from upstream, the
 *  half width at the rim at each point, and the water level (falls downstream). */
export const GORGE = {
  pts: [
    [-1600, -1800], [-1605, -1500], [-1615, -1250], [-1630, -1000], [-1642, -860], [-1646, -740],
    [-1649, -670], [-1650, -600], [-1650, -560], [-1652, -500], [-1668, -380], [-1710, -220],
    [-1780, -40], [-1850, 160], [-1900, 380], [-1925, 650], [-1930, 1000],
  ] as [number, number][],
  // the Narrows (36) carry the road bridge; the leap crosses where the slot opens out again (50)
  w: [62, 58, 54, 50, 46, 44, 36, 46, 50, 55, 60, 64, 68, 70, 74, 76, 78],
  waterTop: 78, waterBottom: 78, // one level: the river is a deep, slow ribbon (the framework's WaterBody has one level)
};

/** The Sundown Flats: a dead-level dry lake west of the gorge. */
export const PLAYA = { x: -4300, z: -520, rx: 1500, rz: 1200, y: 104 };

/** The railway's bed: x, z, rail-top height. Straight-ish lines, gentle curves, a grade of at
 *  most 3.5 % (a narrow-gauge mining line; heights from scripts/rail-heights.ts). `kind` per point says what carries the line from that point to the next. */
export type RailKind = 'grade' | 'notch' | 'trestle';
export const RAILWAY: { x: number; z: number; y: number; kind: RailKind }[] = [
  { x: 4200, z: -330, y: 118.1, kind: 'grade' },
  { x: 2400, z: -280, y: 118.7, kind: 'grade' },
  { x: 1000, z: -245, y: 119.1, kind: 'grade' },
  { x: 300, z: -233, y: 119.6, kind: 'grade' }, // Goldspur depot: the platform is x 40..140
  { x: -300, z: -232, y: 118.9, kind: 'grade' },
  { x: -555, z: -234, y: 125.6, kind: 'trestle' }, // the Washout Trestle: over Long Wash and the road
  { x: -665, z: -240, y: 126.0, kind: 'grade' },
  { x: -860, z: -262, y: 132.1, kind: 'grade' },
  { x: -1040, z: -330, y: 138.7, kind: 'grade' },
  { x: -1170, z: -415, y: 144.3, kind: 'grade' },
  { x: -1225, z: -468, y: 147.0, kind: 'notch' }, // the Cut through Last Chance Reef
  { x: -1300, z: -506, y: 147.6, kind: 'notch' },
  { x: -1475, z: -510, y: 150.5, kind: 'grade' },
  { x: -1572, z: -510, y: 150.5, kind: 'trestle' }, // Sundown Trestle across the gorge
  { x: -1742, z: -510, y: 150.5, kind: 'grade' },
  { x: -1880, z: -508, y: 149.5, kind: 'grade' },
  { x: -2120, z: -500, y: 143.4, kind: 'grade' },
  { x: -2420, z: -490, y: 132.9, kind: 'grade' },
  { x: -2760, z: -470, y: 121.0, kind: 'grade' },
  { x: -3150, z: -450, y: 107.3, kind: 'grade' },
  { x: -3600, z: -430, y: 103.8, kind: 'grade' },
  { x: -6200, z: -400, y: 103.5, kind: 'grade' },
];

/** Rattlesnake Gully: a steep-sided dry wash the circuit's wing gate flies across. Centre line from
 *  its head (north) to where it opens into the wider wash; half width at the rim; depth. */
export const GULLY = {
  pts: [[-202, 165], [-200, 215], [-192, 270], [-175, 340], [-140, 420], [-90, 520], [-40, 640]] as [number, number][],
  w: [16, 26, 36, 40, 46, 54, 60],
  depth: 12,
};

/** Long Wash: a sandy arroyo west of town, draining south. Sundown Run drives up its floor
 *  from Wash Turn to the Slickrock Ramp, under the Washout Trestle. Centre line from upstream
 *  (north-west); half width of the floor's shoulders and depth below the land, per point. */
export const WASH = {
  pts: [[-800, -700], [-700, -600], [-650, -450], [-618, -360], [-607, -260], [-600, -150], [-575, 40], [-520, 200], [-470, 380], [-330, 560], [-40, 640], [300, 820]] as [number, number][],
  w: [22, 26, 28, 30, 32, 34, 34, 32, 30, 30, 30, 30],
  depth: [3, 4, 6, 8.5, 10, 8, 5, 4, 3.2, 3.2, 3.2, 3.2],
};

/** Boot Hill's knoll (the graveyard), raised on the levelled town site. */
export const BOOT_HILL_KNOLL = { x: -40, z: 192, r: 34, h: 6 };

/** The painted badlands: low striped hills south of town (and south-west of the circuit). */
export const BADLANDS = { x: 150, z: 1050, rx: 1300, rz: 620 };

// ---------------------------------------------------------------- helpers

function polyDist(pts: [number, number][], x: number, z: number) {
  let best = Infinity, seg = 0, t = 0, along = 0, acc = 0, bestAlong = 0;
  for (let i = 1; i < pts.length; i++) {
    const ax = pts[i - 1][0], az = pts[i - 1][1], dx = pts[i][0] - ax, dz = pts[i][1] - az;
    const l2 = dx * dx + dz * dz, l = Math.sqrt(l2);
    const u = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const d = Math.hypot(x - ax - dx * u, z - az - dz * u);
    if (d < best) { best = d; seg = i - 1; t = u; bestAlong = acc + u * l; }
    acc += l;
  }
  void along;
  return { d: best, seg, t, along: bestAlong, total: acc };
}

const bbox = (pts: [number, number][], pad: number) => {
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]);
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, z0: Math.min(...zs) - pad, z1: Math.max(...zs) + pad };
};
const inBox = (b: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;
const GORGE_BOX = bbox(GORGE.pts, 120);
const GULLY_BOX = bbox(GULLY.pts, 90);
const WASH_BOX = bbox(WASH.pts, 80);
const RAIL_PTS = RAILWAY.map((p) => [p.x, p.z] as [number, number]);

/** Distance from the gorge's centre line, the half width there and the water level. */
export function gorgeAt(x: number, z: number) {
  if (!inBox(GORGE_BOX, x, z)) return null;
  const q = polyDist(GORGE.pts, x, z);
  const w0 = GORGE.w[q.seg], w1 = GORGE.w[q.seg + 1];
  // walls wander a little: buttresses and alcoves
  const wander = 1 + 0.07 * nB.noise(x * 0.013, z * 0.013) + 0.035 * nB.noise(x * 0.05, z * 0.05);
  const w = lerp(w0, w1, q.t) * wander;
  const water = lerp(GORGE.waterTop, GORGE.waterBottom, q.along / q.total);
  return { d: q.d, w, water, along: q.along };
}

/** The mesa's height at (x, z), or -Infinity well outside it. */
function mesaHeight(m: Mesa, x: number, z: number) {
  const dx = x - m.x, dz = z - m.z;
  const reach = Math.max(m.rx, m.rz) + m.talus + 40;
  if (Math.abs(dx) > reach || Math.abs(dz) > reach) return -Infinity;
  const c = Math.cos(m.rot), s = Math.sin(m.rot);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;
  const p = m.p ?? 3;
  const r = Math.pow(Math.pow(Math.abs(lx) / m.rx, p) + Math.pow(Math.abs(lz) / m.rz, p), 1 / p);
  // ragged outline: alcoves and buttresses tens of metres across
  const rag = 1 + 0.06 * nB.noise(x * 0.009 + m.x, z * 0.009) + 0.025 * nB.noise(x * 0.035, z * 0.035 + m.z);
  const out = (r * rag - 1) * Math.min(m.rx, m.rz); // metres beyond the rim (negative on top)
  if (out <= 0) return m.top - 1.5 * smoothstep(-40, 0, out) + 1.2 * nB.noise(x * 0.02, z * 0.02);
  const cliffW = 7 + m.cliff * 0.06; // a sheer face, a few metres of slope at the grid's scale
  const foot = m.top - m.cliff;
  if (out < cliffW) return lerp(m.top, foot, Math.pow(out / cliffW, 0.7));
  const t = clamp((out - cliffW) / m.talus, 0, 1);
  // concave talus: steep under the cliff, flattening out
  return foot - (foot - 100) * (1 - Math.pow(1 - t, 2.2)) - 4 * t;
}

// ---------------------------------------------------------------- the land

/** Rolling desert before the features: 118-160 m. The land rises towards the Reef and the mesa
 *  country north of town; west of the gorge it is the west bench falling to the flats. */
function baseLand(x: number, z: number) {
  // the east: town bench ~119 m, rising north-west to the Reef's feet (~156 m)
  const toReef = Math.hypot((x + 1352) / 1.6, (z + 700) / 1.25); // stretched distance to the Reef's middle
  let h = 119 + 39 * (1 - smoothstep(110, 720, toReef));
  // a gentle rise north of town towards Broken Bow Mesa
  h += 22 * smoothstep(-500, -1300, z) * (1 - smoothstep(-2600, -1200, x));
  // broad swells and small dunes
  h += 3.2 * nA.fbm(x * 0.0016, z * 0.0016, 3) + 0.9 * nB.fbm(x * 0.012, z * 0.012, 2);
  // west of the gorge: the west bench at ~149 m by the rim, falling to the playa (104 m)
  const g = polyDist(GORGE.pts, x, z);
  const westSide = x < -1500 ? smoothstep(-40, 40, (gorgeCentreX(z) - x)) : 0;
  if (westSide > 0) {
    const fromRim = Math.max(0, gorgeCentreX(z) - x - 60);
    const bench = 149 + 1.5 * nA.noise(x * 0.004, z * 0.004) - 45 * smoothstep(120, 1300, fromRim);
    h = lerp(h, bench, westSide);
  }
  void g;
  return h;
}

/** x of the gorge centre line at latitude z (the line runs north-south). */
export function gorgeCentreX(z: number) {
  const p = GORGE.pts;
  if (z <= p[0][1]) return p[0][0];
  for (let i = 1; i < p.length; i++) {
    if (z <= p[i][1]) return lerp(p[i - 1][0], p[i][0], (z - p[i - 1][1]) / (p[i][1] - p[i - 1][1]));
  }
  return p[p.length - 1][0];
}

/** Checks only: switch the railway's bed off to read the land under it. */
export const terrainDebug = { noRail: false };

/** Natural terrain height (before road carving). */
export function naturalHeight(x: number, z: number): number {
  let h = baseLand(x, z);
  // the painted badlands: rounded striped hills cut by rills
  const bl = Math.hypot((x - BADLANDS.x) / BADLANDS.rx, (z - BADLANDS.z) / BADLANDS.rz);
  if (bl < 1.2) {
    const k = 1 - smoothstep(0.75, 1.2, bl);
    const hills = Math.max(0, nC.fbm(x * 0.006, z * 0.006, 3) + 0.15) * 34;
    const rills = (1 - Math.abs(nC.noise(x * 0.045, z * 0.045))) * 5;
    h += k * (hills + rills * smoothstep(4, 14, hills));
  }
  // mesas and buttes stand on the land
  for (const m of MESAS) { const mh = mesaHeight(m, x, z); if (mh > h) h = mh; }
  // the Sundown Flats: dead level, with the faintest swell
  const pl = Math.hypot((x - PLAYA.x) / PLAYA.rx, (z - PLAYA.z) / PLAYA.rz);
  if (pl < 1.1) h = lerp(h, PLAYA.y + 0.25 * nA.noise(x * 0.002, z * 0.002), 1 - smoothstep(0.85, 1.1, pl));
  // Goldspur's town site, levelled to the street
  const tw = Math.hypot((x - TOWN.x) / TOWN.rx, (z - TOWN.z) / TOWN.rz);
  if (tw < 1.2) h = lerp(h, TOWN.y + 0.2 * nB.noise(x * 0.03, z * 0.03), 1 - smoothstep(0.7, 1.2, tw));
  // Boot Hill: the graveyard's knoll at the south edge of town
  const bh = Math.hypot(x - BOOT_HILL_KNOLL.x, z - BOOT_HILL_KNOLL.z);
  if (bh < BOOT_HILL_KNOLL.r) h += BOOT_HILL_KNOLL.h * (1 - smoothstep(BOOT_HILL_KNOLL.r * 0.25, BOOT_HILL_KNOLL.r, bh));
  // Long Wash: a sandy arroyo, deepest where the railway bridges it
  if (inBox(WASH_BOX, x, z)) {
    const q = polyDist(WASH.pts, x, z);
    const w = lerp(WASH.w[q.seg], WASH.w[q.seg + 1], q.t);
    const depth = lerp(WASH.depth[q.seg], WASH.depth[q.seg + 1], q.t);
    // a flat sandy floor, then cutbanks that steepen where the arroyo is deep
    if (q.d < w * 1.6) h -= depth * (1 - smoothstep(w * 0.5, w * (depth > 6 ? 1.15 : 1.6), q.d));
  }
  // Rattlesnake Gully: cutbanks 11 m deep, a sandy floor
  if (inBox(GULLY_BOX, x, z)) {
    const q = polyDist(GULLY.pts, x, z);
    const w = lerp(GULLY.w[q.seg], GULLY.w[q.seg + 1], q.t) * (1 + 0.08 * nB.noise(x * 0.04, z * 0.04));
    // the head is round: the depth eases in over the first 25 m of the centre line
    const depth = GULLY.depth * smoothstep(-12, 25, q.along) ;
    if (q.d < w * 1.05) {
      const u = clamp((q.d - w * 0.45) / (w * 0.6), 0, 1);
      h = lerp(h, h - depth, 1 - Math.pow(u, 2.2));
    }
  }
  // the railway bed: cuttings and embankments (not across the trestle: that's a bridge)
  if (!terrainDebug.noRail) h = railBed(x, z, h);
  // Sundown Gorge: sheer walls down to the river
  const gq = gorgeAt(x, z);
  if (gq && gq.d < gq.w * 1.05) {
    // a narrow river bed, then walls that are sheer at the top and lean out into talus at the foot
    const u = clamp((gq.d - gq.w * 0.15) / (gq.w * 0.87), 0, 1);
    h = lerp(h, gq.water - 2.5, 1 - Math.pow(u, 2.6));
  }
  return h;
}

/** The ground shaped round the railway: level under the ballast for 4 m either side of the
 *  centre, then a cutting (steep) or an embankment (1:1.5) back to the land. */
function railBed(x: number, z: number, h: number) {
  if (x > 4300 || x < -6300 || z < -620 || z > -170) return h;
  const q = polyDist(RAIL_PTS, x, z);
  if (q.d > 60) return h;
  const a = RAILWAY[q.seg], b = RAILWAY[q.seg + 1];
  if (a.kind === 'trestle') return h;
  const y = lerp(a.y, b.y, q.t) - 0.7; // formation under the ballast and sleepers
  const diff = Math.abs(h - y);
  const flat = 4.5;
  if (q.d <= flat) return y;
  // the Cut through the Reef has near-vertical walls; elsewhere cuttings lean back and banks fall at 1:1.5
  const fade = h > y ? (a.kind === 'notch' ? 2 + diff * 0.12 : 3 + diff * 0.9) : 2 + diff * 1.5;
  return lerp(y, h, smoothstep(flat, flat + fade, q.d));
}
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


**Goldspur (town)**

| Name | Centre x, z | Half size x × z (rot) | Height | Notes |
|---|---|---|---|---|
| Gilded Spur saloon | -28.5, 42 | 11 × 15 | 11 m | two storeys, false front, balcony over the boardwalk; the grid is outside its doors |
| Assay office | -25.5, 8 | 8 × 9 | 6 m |  |
| Goldspur Mercantile | -28.5, -28 | 11 × 13 | 10 m | general store: tall false front, porch of barrels and crates |
| Livery stable | -29.5, -66 | 12 × 14 | 9 m |  |
| Blacksmith | -25.5, -96 | 8 × 8 | 6 m | open forge: an orange glow after dusk |
| Goldspur Hotel | 29.5, 42 | 12 × 16 | 14 m | three storeys, balconies; spectators on them |
| Bank | 26.5, 8 | 9 × 10 | 9 m |  |
| Sheriff's office | 25.5, -22 | 8 × 9 | 6 m |  |
| Barber and bath house | 25.5, -52 | 8 × 9 | 6 m |  |
| Telegraph office | 25.5, -86 | 8 × 8 | 6 m | its poles follow the railway |
| Boardwalk west | -15.6, -24 | 1.5 × 80 | 0.6 m | x -14.1..-17.1, z -104..56; facades from 17.2 m |
| Boardwalk east | 15.6, -24 | 1.5 × 80 | 0.6 m |  |
| Back-lot sheds west | -70, -20 | 18 × 70 | 5 m | outhouses, wagons, corrals behind the west row |
| Back-lot sheds east | 72, -10 | 20 × 80 | 5 m |  |
| Water tower | 8, -221 | 5 × 5 | 20 m | painted GOLDSPUR; dead ahead up Main Street; spout swung over the track |
| Windmill pump | -120, 60 | 4 × 4 | 14 m | multi-blade windmill and a stock tank |

**The railway**

| Name | Centre x, z | Half size x × z (rot) | Height | Notes |
|---|---|---|---|---|
| Goldspur depot | 92, -212 | 18 × 6 | 8 m | station, platform x 40..140 on the south side of the track |
| Idling locomotive | 150, -241 | 9 × 2 | 5 m | static, on a siding north of the main line, steam drifting; the Sundown Mail is a second, scripted train |
| Washout Trestle | -610, -237 | 55 × 4 (0.055 rad) | 14 m | spans the road: 10.5 m headroom; timber trestle, deck at 125.6-126.0 m; bents clear of the corridor |
| The Cut | -1350, -508 | 125 × 6 | – | rail notch through the Reef, floor 147-150 m, walls 60 m |

**Last Chance Mine**

| Name | Centre x, z | Half size x × z (rot) | Height | Notes |
|---|---|---|---|---|
| Headframe | -1162, -618 | 6 × 6 | 22 m | timber headframe with sheave wheel |
| Hoist house | -1188, -628 | 9 × 6 | 7 m |  |
| Stamp mill | -1172, -522 | 14 × 12 | 16 m | tin roofs stepping down towards the railway; a loading chute over a siding |
| Ore tramway | -1166, -572 | 2 × 46 | 20 m | spans the road: 12 m headroom; cable buckets from the headframe to the mill; towers outside the road |
| Tailings heap | -1120, -650 | 40 × 25 | 9 m | pale yellow spoil fan |
| East portal (Last Chance Tunnel) | -1233, -563.5 | 3 × 12 | 12 m | spans the road: 7 m headroom; timbered portal in the Reef's cliff, lanterns |
| West portal (Last Chance Tunnel) | -1441, -560 | 3 × 12 | 12 m | spans the road: 7 m headroom; frames the arch and the sun |

**Sundown Gorge**

| Name | Centre x, z | Half size x × z (rot) | Height | Notes |
|---|---|---|---|---|
| Sundown Trestle | -1657, -510 | 85 × 4 | 75 m | tall timber trestle, deck 150.5 m, bents on the river bed at ~76 m |
| Narrows Bridge | -1648, -670 | 40 × 6 | 9 m | spans the road: 6.5 m headroom; timber-and-iron through truss, deck ~152 m, 77 m over the river |

**The west bench**

| Name | Centre x, z | Half size x × z (rot) | Height | Notes |
|---|---|---|---|---|
| Sundown Arch | -1862, -560 | 8 × 30 | 42 m | spans the road: 34 m headroom; natural sandstone arch: legs at z -590..-577 and -543..-530, 34 m clear span, 34 m clear height |

**The Sundown Flats**

| Name | Centre x, z | Half size x × z (rot) | Height | Notes |
|---|---|---|---|---|
| Finish water stop | -3240, -446 | 8 × 8 | 14 m | water tank on the railway, wagons and the finish crowd |
| Wagon train camp | -3000, -700 | 40 × 25 | 4 m | covered wagons in a circle, campfire glow after sunset |

**Goldspur Loop extras**

| Name | Centre x, z | Half size x × z (rot) | Height | Notes |
|---|---|---|---|---|
| Church | 12, 206 | 8 × 14 | 9 m | white clapboard, bell tower 18 m; inside Church Corner |
| Boot Hill | -40, 192 | 24 × 22 | 6 m | graveyard on a knoll (terrain bump), wooden crosses against the sky |
| Stockyards | -270, -48 | 44 × 58 | 3 m | timber pens, cattle (instanced), dust |

**Spectators**

| Name | Centre x, z | Half size x × z (rot) | Height | Notes |
|---|---|---|---|---|
| East-rim spectators | -1540, -532 | 10 × 6 | 2 m | south of the lip, behind a rope; the train passes below them |
| West-rim spectators | -1805, -590 | 12 × 6 | 2 m | north of the landing, by the arch's foot |
| Finish crowd | -3236, -530 | 14 × 5 | 2 m | wagons and horses south of the line |
| Gully spectators | -282, 244 | 12 × 6 | 2 m | south of the lip on the gully's west rim |
| Start crowd west | -15.8, 42 | 1.2 × 12 | 2 m | on the saloon boardwalk |
| Start crowd east | 15.8, 42 | 1.2 × 12 | 2 m | on the hotel boardwalk and balconies |

**Hero cacti and dust devils**

| Name | Centre x, z | Half size x × z (rot) | Height | Notes |
|---|---|---|---|---|
| Hero cactus: Rail Run north | -150, -195 | 2 × 2 | 13 m | between the road and the railway, against the sun from Depot Corner |
| Hero cactus: Rail Run south | -470, -130 | 2 × 2 | 14 m | on the left before Wash Turn |
| Hero cactus: east rim | -1525, -592 | 2 × 2 | 15 m | north of the lip: in frame right as the car leaves the tunnel |
| Hero cactus: west rim | -1835, -612 | 2 × 2 | 14 m | north of the landing straight, beside the arch |
| Hero cactus: Sundown Grade | -2600, -625 | 2 × 2 | 13 m | on a crest of the esses, against the setting sun |
| Dust devil: Sundown Flats | -2950, -720 | 60 × 60 | 80 m | north of the Lake Road (on the right); wanders inside this box, drifts ENE with the wind |
| Dust devil: Sundown Gap | -3700, -640 | 60 × 60 | 80 m | west of the finish, on the sun's bearing from the Lake Road: backlit against the Sundown Gap |
| Dust devil: badlands | 250, 620 | 60 × 60 | 70 m | south of town, seen from Church Corner and Boot Hill Bends |

**Mesas and buttes** (terrain; top = absolute height)

| Name | Centre x, z | Top half size x × z, rot | Top | Cliff | Talus reach | Shape p |
|---|---|---|---|---|---|---|
| Broken Bow Mesa | -700, -1650 | 820 × 330, 0.08 | 268 m | 90 m | 260 m | 3 |
| Last Chance Reef | -1352, -880 | 105 × 560, 0.04 | 214 m | 48 m | 90 m | 3.2 |
| Anvil Butte | -230, 700 | 120 × 70, -0.3 | 196 m | 46 m | 120 m | 2.6 |
| Redhorse Mesa | -2050, -1150 | 260 × 190, -0.2 | 214 m | 44 m | 150 m | 3 |
| Saddleback Mesa | 1550, -1250 | 520 × 260, 0.35 | 232 m | 60 m | 220 m | 3 |
| Lone Chimney Butte | 1150, 200 | 70 × 60, 0.6 | 228 m | 70 m | 110 m | 2.4 |
| Teapot Butte | 2350, 950 | 160 × 120, -0.2 | 210 m | 50 m | 160 m | 2.8 |
| Coffer Mesa | -1200, 1900 | 700 × 300, -0.15 | 236 m | 70 m | 240 m | 3.2 |
| Sentinel Butte | 600, 1750 | 110 × 90, 0.2 | 250 m | 90 m | 130 m | 2.6 |
| High Table | -300, -3400 | 1300 × 500, 0.05 | 330 m | 110 m | 320 m | 3.4 |
| Blackhat Mesa | -3300, -2300 | 520 × 380, 0.3 | 250 m | 80 m | 260 m | 3 |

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

---

## 5. The first 30 seconds

The first event is `wildwest-sundown-run` (section 7), at 18.55 h. Times are AI pace from section 2.5 (Appendix F). A first-time player is a little slower, so each beat lands a second or two later.

### 5.1 Before GO

**The title shot.** In the framework's `TitleShot`: `title: { side: -1, lookUp: 1.4 }`.
- **Where the camera is.** The hero camera stands ahead of the car and to its left (the west side), 7.8 m out. It swings 7–34° off the car's nose and looks back south-south-east down Main Street. `lookUp` aims 1.4 m above the car's root instead of 0.7 m, which tilts the frame up about 5° to take in the hotel's balconies.
- **The light.** The sun is 7.3° up at 267°, over the camera's right shoulder and behind the saloon row. At that height every false front on the west side throws its shadow right across the street; the saloon's is 86 m long. So the grid sits in warm shadow.
- **In frame:**
  - the car, in shadow, with the lit hotel reflected gold in its paint;
  - behind the car, the Goldspur Hotel. Its top storey and false front are gold above a shadow line about 6.6 m up, with spectators on its balconies in the sun;
  - the start crowd on the hotel's boardwalk, in shadow, and dust hanging in the air;
  - down the street, the church's white steeple in full sun, 175 m away;
  - beyond the town, the painted badlands and Sentinel Butte's 90 m tower (1.8 km, 4° up), lit from the side.
- **The grid in the light.** The back row (s 14) stands just south of the saloon's corner, so it is in the sun. The front rows are in the saloon's shadow.

**The countdown** (the chase camera behind the car, looking north up the street):
- **Dead ahead** is the water tower, about 270 m away and 4° up, with GOLDSPUR on its tank and its spout swung over the track. Behind it, Broken Bow Mesa's 90 m red cliff fills the end of the street about 1.5 km away, from about 2° to 6° up. The low sun lights it from the side, so its buttresses throw shadows.
- **Overhead**, bunting crosses the street every 25 m from s 60 to 180.
- **Four blades of low sun** cross the street through the alleys of the west row, and the bunting catches the light in them:

  | Alley (z) | s |
  |---|---|
  | 17 to 27 | 50–60 |
  | −15 to −1 | 77–91 |
  | −52 to −41 | 117–128 |
  | −88 to −80 | 156–164 |

  The street is in full sun from s 180, where the west row ends. `LANDMARKS.md` keeps those alley mouths open for 30 m behind the facades.
- **On the right**, steam from the Sundown Mail rises over the east row's roofs. The depot itself is hidden behind the east row.
- **At "3"**, a gust rolls a tumbleweed off the saloon's boardwalk. It crosses about 12 m in front of the pole car, is mid-street at GO and is gone a second later. This is the scripted crossing in 4.7.
- **At GO**, the Sundown Mail whistles and pulls out (4.6).

### 5.2 After GO

| AI time | s | Speed | What the judge sees |
|---|---|---|---|
| 0–2.2 s | 14–36 | 0 → 39 km/h | Six cars leave the line in their own dust (6.8), between the crowds at the saloon and the hotel. |
| 3–7 s | 50–164 | up to about 110 km/h | The four blades of sun flick light and shade over the car. It passes under the bunting and along the boardwalks. The water tower grows dead ahead, and the train's steam drifts across the top of the frame from the right. |
| 7.7 s | 170 | 115 km/h | Braking for Depot Corner, with the water tower 130 m ahead. The depot, the platform and the idling locomotive are on the right. |
| 9.6 s | 215 | 66 km/h | **Depot Corner** (left, R 28 m). The car swings to face due west, and the sun fills the windscreen, 7° up and 2–3° left of dead ahead: the first flare. The Sundown Mail's locomotive passes under the water tower's spout, about 80 m off to the right. The replay's crane camera is here (4.8). |
| 13.6 s | 300 | 108 km/h | **The Rail Run.** The Sundown Mail runs alongside on the right, 62–74 m off and keeping pace, its steam streaming back east, with telegraph poles ticking past beyond it. The stockyards are on the left: cattle, pens and dust. The first hero cactus (13 m) stands black against the gold sky, ahead and to the right, and Broken Bow Mesa's south face is on the right the whole way. The sun is 6.7° up and 2° left of dead ahead. |
| 15–24 s | 350–780 | flat out | Tumbleweeds bounce across the road with the wind (x −150 to −450). The second hero cactus (14 m) passes on the left, and the Washout Trestle shows ahead and to the right, across the wash. |
| 25.5 s | 805 | 54 km/h | **Wash Turn**, right in two parts, off the bench and down onto the sandy floor of Long Wash, between cutbanks. |
| 28.7 s | 870 | 101 km/h | **Under the Washout Trestle** (10.5 m headroom), with the Sundown Mail's coaches crossing overhead: the field races under the train. The replay's low camera is here. |
| 31.3 s | 960 | 148 km/h | **R1 Slickrock Ramp**, the first jump: a sandstone ledge across the wash. About a second and 40 m in the air, landing on the sand at s 996–1,026 in a puff of dust. |
| 35.2 s | 1,114 | 107 km/h | Into **Prospector's Bends**. The drift zone starts, the radio calls it, the boost bar starts to fill, and the Reef's red wall stands ahead. |

**Why it works.** In half a minute the judge sees:
- a whole gold-rush street with its crowds;
- a steam train that races the field and then crosses over it;
- the sun dead ahead over red rock;
- tumbleweeds;
- a jump.

A new beat arrives every 4–7 s. Then come the drift zone at 35 s, the tunnel at 53 s and the Sundown Leap at 60 s.

**On the Goldspur Loop**, the first 15 s are the same: Main Street, Depot Corner and the Rail Run. Then come the stockyards on both sides, R3 and its ring on the Chute Straight, and the gully gate at lap s 954.

---

## 6. Engine requests (through the lead)

Every request is additive: an optional field with a default, as the recipe asks (1.11, step 7).
- **The city needs:** 6.1, 6.2, 6.4, 6.7, 6.8 and 6.10.
- **Nice to have:** the rest.

Each request has a fallback, so a refusal changes the look and never the layout.

### 6.1 A road tunnel

The new field is `RouteDef.tunnels?: { from: number; to: number; name: string }[]`. Last Chance Tunnel is `{ from: 1758, to: 1966, name: 'Last Chance Tunnel' }`.

**Height and terrain**
- Inside the span, `Track.terrainHeight` returns the natural ground (the rock above the bore), not the carved road. The prototype's `track.ts` already does this; apart from the land import, that is its only change from the game's copy.
- The terrain is not carved inside the span. At each portal, the fine mesh (the boxes in 3.6) makes the cliff face. A portal mesh, a timber frame with a rock collar, hides the seam between the face and the road's cutting.

**The lining**
- The bore is 19 m wide and 7 m clear at the centre line, with its walls on the wall line.
- Timber sets stand every 4 m (instanced).
- Lanterns hang every 24 m, from `lampZones`.

**Light**
- A cover factor runs from 0 to 1 along s: 1 inside, ramping over 15 m at each portal.
- It dims the sun and sky light on the cars, the road and the camera's exposure, and turns off the sun's shadows inside. The shadow map is too coarse to darken a bore by itself.
- Leaving the west portal, the exposure overshoots for half a second: the burst into the sun.

**Cameras**
- Inside the span, the chase camera stays below the lining's ceiling (0.8 m under it) instead of above `terrainHeight`, which there is 30 m of rock.
- The TV planner never puts a camera inside, except the set piece at the west portal (4.8).

**Unchanged**
- Collision walls and the AI.
- No wing gate or ramp flight uses the bore; R4 stays off (2.3).

**check-world:** skip the "ground above the road" warning inside a tunnel. Scenery may stand on the rock above it.

**Fallback: the Last Chance Slot.** With no `tunnels` field, the road is carved through the Reef as an open slot:
- 208 m long and 30–45 m deep, with near-vertical walls in the fine mesh;
- timber cribbing on the walls;
- three timber portal frames over the road, as `arches` of a `portal` style at s 1,762, 1,862 and 1,962. Their lintels are 7 m over the road, set into the walls.

With the sun 3–4° up, the slot is in deep shadow, so the burst into the sun at its west end still works. From the mine yard it reads as a second notch, beside the railway's Cut.

### 6.2 Fixed props over a road

The new field is `PropFixed.overhead?: { clear: number; legs: [x: number, z: number, r: number][] }`.

These span the sprint:

| Structure | Headroom |
|---|---|
| Washout Trestle | 10.5 m |
| Ore tramway | 12 m |
| Each tunnel portal | 7 m |
| Sundown Arch | 34 m |

**What's asked:**
- check-world's arch rule (1.9 c) covers them:
  - legs at least 2.5 m beyond the wall line, and at least 8.6 m from any glide line;
  - the underside at least 6.5 m above the highest road point under it, and at least 4 m above any ramp flight.
- The TV planner's blockers take one band per leg, not the whole box.

Narrows Bridge's truss is a `dressedSpans` dress, not a prop. Its portal bracing clears the deck by 6.5 m.

**Fallback:** check-world lists them as named exceptions, as `check-ww.ts` does (Appendix C).

### 6.3 Ramp lanes

`RampSite.lane?: -1 | 0 | 1`:
- −1 is the left lane;
- 1 is the right lane;
- 0, the default, is the whole width.

| Ramp | Lane |
|---|---|
| R1 | left |
| R2 | both |
| R3 | right |
| R4 | right |

**Fallback:** every ramp across the whole width. Every straight reach in 2.3 still holds.

### 6.4 A ring backdrop

The new field is `BackdropDef.ring?: [x: number, z: number, y: number][]`, used with kind `'ridge'`. Here it holds `HORIZON_RIDGE` (Appendix J): a closed loop of 45 ridge points at 7–8.5 km.

**How it's drawn:**
- one strip mesh, from a base at 60 m (below the lowest far ground; the playa is at 104 m) up to each point's height;
- subdivided along the loop, with a little noise on the crest: 4 segments per span on Low, 8 on Medium and High, 12 on Ultra;
- drawn like Japan's backdrop: after the sky, at the far plane;
- hazed toward the fog colour, by 0.85 at the base and 0.6 at the top.

**Cost:** 1 draw and about 1.5–3k triangles.

**Fallback:** Japan's single `ridge` backdrop, covering only the western arc: the Ember Range, from 215° to 325°, which carries the sunset. In every other direction the view then ends at the far terrain's edge, in haze.

### 6.5 Set-piece camera spots

The new fields are `SetPiece.at?: [x, y, z]` and `look?: [x, y, z]`, for the spots in 4.8. Without them, the director chooses its own spot for each kind.

### 6.6 Mesa cliff skirts and fine cells

**Cliff skirts**
- The far terrain's 32 m cells round the mesas' 44–110 m cliffs into hills.
- So each mesa gets a skirt: its rim outline, extruded down from the cap to the cliff's foot. The outline is the same superellipse and noise as `mesaHeight`.
- The skirts are painted with the strata by world height (3.6).
- Each skirt sits 0.5 m proud of the heightfield's cliff, and hides it at every distance.
- All 11 mesas are one merged mesh: about 7k triangles, 1 draw and 1 shadow draw.

**Fine cells.** The framework already has `land.fine`. This city needs:
- 4 m cells in the boxes listed in 3.6. The gorge's box is then about 12k triangles.
- 2 m cells in the gorge from z −700 to −490, if its walls look soft at 4 m.

### 6.7 The scripted train

**The hook.** The world's art extras get `update(dt, ctx)`. `ctx` carries:
- the player's progress along the route, which every replay records;
- the race clock;
- the phase: title, countdown, race or finished.

**How the Sundown Mail moves**
- Its target along the line is a piecewise-linear function of the player's s: the table in 4.6.
- It follows the target within its caps: 36 m/s, accelerating at 2.2 m/s², braking at 1.5 m/s², and never below 3 m/s after GO.
- Its motion is integrated in fixed 1/60 s steps from GO.
- A replay rebuilds the train from the recorded progress, so the replay format doesn't change. A skip re-integrates from GO; 100 s is 6,000 steps, which is trivial.

**Other times**
- **Title and countdown:** at the platform, with steam up.
- **Photo mode and pause:** frozen.
- **The Goldspur Loop:** it stays at the platform with steam up, and whistles as the leader passes Depot Corner on the last lap.

It never comes within 39.5 m of a corridor, so it needs no collision.

**Fallback:** run it on time instead: it leaves at GO and runs at 25 m/s. The beats then land at AI pace only.

### 6.8 Desert effects and a dirt road

- **Tumbleweeds** (1 instanced draw):
  - They roll with the wind along the four lanes of 4.7, following `land.height` with small bounces.
  - They are seeded from the race clock, so replays match.
  - A car that hits one breaks it into a puff of twigs (particles), with no effect on the car.
  - There are 6 on Low, 12 on Medium, 24 on High and 32 on Ultra.
- **Dust devils** (1 draw for all three):
  - Each is a soft sprite column, 60–80 m tall, with a ground skirt of dust.
  - It wanders inside its box (4.7) and drifts with the wind.
  - They are off on Low.
- **Wheel dust.** The smoke in `tyreFx.ts` gets a city colour and a dust mode:
  - a light plume from every car on the packed-earth road above about 60 km/h;
  - heavier when sliding;
  - a puff on every landing after a jump or a glide.

  The new field is `kit.dust?: { colour: string; rate: number }`; here the colour is `#c9a477`.
- **A dirt road.** The new field is `kit.road?: { colour: string; centreLine: boolean; edgeLines: boolean; ruts?: string }`.
  - Here it is packed earth, `#a8835a`, with darker wheel ruts and no painted lines.
  - Grip and handling stay exactly as they are.
  - Narrows Bridge keeps its dressed span's deck of planks.

**Fallbacks:** asphalt tinted a warm tan with the lines off, and dust from the existing tyre smoke, tinted.

### 6.9 Dust in the weather

The new fields are `WeatherKey.dust?: number` and `CitySky.dust?: string`. Dust:
- mixes the fog colour toward the city's dust colour, `#b8875a`;
- adds fog density;
- dims the sun's disc to a red coin.

It is for the spare dust-storm event (section 7), and at 0.1 over the flats for a mirage haze.

**Fallback:** fog alone.

### 6.10 Respawn after a fall

**Where cars can fall.** The collision walls hold everywhere except at the gate gaps, so a car can only fall at a gap:

| Into | Gap | Side |
|---|---|---|
| Sundown Gorge, at the lip | s 2,062–2,108 | left |
| Sundown Gorge, at the landing | s 2,406–2,492 | left |
| Rattlesnake Gully's floor | s 936–969 and 1,207–1,261 | right |

Two things are needed from the gameplay branch.

**A fall trigger.**
- A car that is off the corridor and more than 6 m below the road for 1 s respawns.
- `minY` isn't such a trigger: it is the road's floor in `Track`.
- The gully's floor is only 12 m down, at 108 m.

**Where the car goes back.** Today's `respawn()` steps back out of a glide shortcut. Take a car that runs wide on the west-rim corner (s 2,392) and drops through the landing gap: it would go all the way back to the lip at s 2,080. The rule should depend on which gap the car fell through:
- **The landing gap.** The car has already driven the road round, so it goes to the end of the shortcut (the landing, s 2,492), facing on.
- **The lip's gap.** The car tried the glide, so it goes back to the lip, as now.

The gully works the same way: s 1,261 for its landing gap and s 954 for its lip.

### 6.11 The street behind the grid

Main Street carries on 34 m south of the first control point, from z 76 to 110, as a flat packed-earth apron with its boardwalks.
- The city art draws it. It has no collision and no AI.
- The hero shot looks back south, so it sees a street and the church, not a road end.
- The sprint has no closure at the start.

### 6.12 Barriers on one side (optional)

The new field is `barrierZones[].side?: 1 | -1`. It gives a timber guard rail on the rim side, with none on the cliff side, in two places:
- the Ledge, s 2,108–2,186, on the left;
- the west rim road, s 2,296–2,392, on the left.

**Fallback:** `none`, as now. The invisible walls hold.

---

## 7. Events (suggested)

`GAMEPLAY.md` and `CITY.md` own the events. These are the layout's suggestions, matched to the light and the routes. They follow the framework's rules (1.10):
- ids are prefixed `wildwest-`;
- races have 5 rivals;
- sunset events have `deadline === sweep.to`;
- one championship lists exactly these events;
- `firstEvent` is a race.

**The championship:** `wildwest-cup`, "Sundown Cup", with the bonus the lead sets for every city.

**The events:**

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather | sunYaw | Rivals |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `wildwest-sundown-run` | Sundown Run | sprint | `wildwest-sundown` | 1 | 18.55 → 19.15 | `clear(0.1)` | 0.0816 | 5 |
| 2 | `wildwest-first-light` | First Light | circuit | `wildwest-goldspur` | 3 | 5.6 → 6.67 | `DAWN_HAZE` | −0.0905 (solved) | 5 |
| 3 | `wildwest-prospectors-drift` | Prospector's Drift | drift | `wildwest-sundown` | 1 | 16.6 → 17.4 | `clear(0.15)` | 0.0816 | 0 |
| 4 | `wildwest-noonday` | Noonday Hot Lap | timeattack | `wildwest-goldspur` | 2 | 12.0 → 12.4 | `HEAT` | 0 | 0 |
| 5 | `wildwest-beat-the-sundown` | Beat the Sundown | sunset | `wildwest-goldspur` | 3 | 18.6 → 18.97 (= `deadline`) | `clear(0.15)` | 0.0816 | 0 |

`FIRST_EVENT` is `wildwest-sundown-run`.

**Why each one:**
1. **Sundown Run.** The sky follows the leader. The sun sits inside Sundown Arch at the leap and drops into the Sundown Gap at s 3,686, 3.5 s before the line (4.4).
2. **First Light.** The sky also follows the leader:
   - lap 1 runs in blue twilight;
   - the sun comes up during lap 2;
   - as the leader flies the gully gate on lap 3, the sun crowns Lone Chimney Butte, just right of the church's steeple.

   The yaw is solved from the gully lip: the butte's top is 1,411 m away, at a bearing of 89.4°, 4.3° up (Appendix L).
3. **Prospector's Drift.** The sun is 31° → 22° up in the west-south-west, so the Bends' red walls are in full light. Points count along the whole run, and double in Prospector's Bends. A clean landing after the leap keeps the chain going.
4. **Noonday Hot Lap.** The sun is 54° up in the south. Shadows are short, except under the boardwalk awnings.
5. **Beat the Sundown.** The sky runs on time. The sun starts 6.6° up and touches the hills west of town at the deadline, as seen from the Rail Run: 1.5–1.9° up at 273° (Appendix L). It is the same evening sun as event 1.

**If the cup keeps to races plus one sunset event**, as Japan's does, use the two spares below in place of events 3 and 4. The drift and time-attack events then become extras.

**Spares:**

| id | Name | Type | Route | Laps | Sweep (h) | Weather | sunYaw | Rivals |
|---|---|---|---|---|---|---|---|---|
| `wildwest-dust-devil-run` | Dust Devil Run | sprint | `wildwest-sundown` | 1 | 17.2 → 18.2 | `DUST` (needs 6.9) | 0.0816 | 5 |
| `wildwest-lantern-night` | Lantern Night | circuit | `wildwest-goldspur` | 4 | 20.8 → 21.6 | `clear(0.1)` | 0.0816 | 5 |

- **Dust Devil Run:** a dust storm rolls in off the flats. It is clear in town, thick on the Grade and the Lake Road, with the sun a red disc in the brown.
- **Lantern Night:** kerosene lamps on the boardwalks, the blacksmith's forge, lanterns at the church and the depot, stars over the mesas and the water tower black against the sky.

**An alternative sunset event.** The sunset event could run on the Sundown Run instead: reach the dry lake before the sun drops into the Sundown Gap. Seen from the finish line, the gap spans 272.9°–277.0°. It would use sweep 18.7 → 19.1 (the deadline), with sunYaw 0.0873, which puts the setting sun in the middle of the gap. The cup then runs the sprint three times, so this file prefers the loop.

**Weather keys** (in `cities/wildwest/events.ts`; rain and wet are 0 throughout):

| Key | t | cloud | fog | dust |
|---|---|---|---|---|
| `DAWN_HAZE` | 0 | 0.2 | 0.45 | |
| | 0.5 | 0.2 | 0.2 | |
| | 1 | 0.15 | 0.05 | |
| `HEAT` | 0 | 0.05 | 0.03 | |
| | 1 | 0.08 | 0.04 | |
| `DUST` (spare) | 0 | 0.25 | 0.04 | 0.1 |
| | 0.45 | 0.5 | 0.2 | 0.5 |
| | 0.75 | 0.6 | 0.35 | 0.9 |
| | 1 | 0.55 | 0.3 | 0.8 |

`HEAT` adds `ATMOSPHERE.md`'s heat shimmer.

**Blurbs** (player-facing):
1. Sundown Run: "Race the evening mail train out of Goldspur, through the Last Chance Mine and off the rim of Sundown Gorge. The sun sets on the dry lake: be there first."
2. First Light: "Three laps of Goldspur at dawn, with the haze still in the gully. Fly it on the last lap and watch the sun come up over Lone Chimney Butte."
3. Prospector's Drift: "No rivals and no clock. Chain slides up the wash and through Prospector's Bends, then land the leap clean to keep the chain going."
4. Noonday Hot Lap: "Two laps of town with the sun straight overhead. Nobody's out in this heat but you."
5. Beat the Sundown: "Three laps before the sun touches the hills west of town. It won't wait for you."

**Radio** (suggestions, in `cities/wildwest/radio.ts`):

| Scope | id | Line |
|---|---|---|
| `start_wildwest-sundown-run` | `tess_ww_sundown_start_1` | The mail train leaves at GO. Beat it to the gorge, then beat the sun to the lake. |
| `start_wildwest-first-light` | `tess_ww_dawn_start_1` | First light in Goldspur. Three laps, and keep your eyes east on the last one. |
| `start_wildwest-beat-the-sundown` | `tess_ww_sundown3_start_1` | Three laps before the sun touches the hills. It won't wait. |
| `driftZone_wildwest-sundown` | `tess_ww_zone_1` | Prospector's Bends! Every slide counts double up to the mine. |
| `wingFull_wildwest-sundown` | `tess_ww_wing_sundown_1` | Wing's full. Straight out of the tunnel and off the rim: aim for the arch. |
| `gateRefused_wildwest-sundown` | `tess_ww_refused_1` | The gate stayed shut. Ledge, bridge, rim road: brake early for the bridge. |
| `glideClean_wildwest-sundown` | `tess_ww_glide_sundown_1` | Over the gorge and under the arch. That train never stood a chance. |
| `wingFull_wildwest-goldspur` | `tess_ww_wing_goldspur_1` | Wing's full. Straight on at Gully Corner and fly the gully. |
| `glideClean_wildwest-goldspur` | `tess_ww_glide_goldspur_1` | Clean over the gully. The rattlesnakes didn't even wake up. |
| `respawn_wildwest` | `tess_ww_reset_1` | Reset. Dust yourself off and go. |
| `win_wildwest-beat-the-sundown` | `tess_ww_sundown3_win_1` | Home before the sun touched the hills. Look at that sky. |

**Medal targets.** Once the routes are built, run:

```
GATES=1 npx tsx scripts/time-events.ts wildwest-sundown-run wildwest-first-light wildwest-prospectors-drift wildwest-noonday wildwest-beat-the-sundown
```

Estimates from this prototype's speed model (sections 2.4 and 2.5):

| Event | With the glides | By road |
|---|---|---|
| Sundown Run | 93.6 s | 108.7 s |
| First Light (3 laps) | about 2:32 | 3:01 |
| Noonday Hot Lap (2 laps) | about 1:43 | 2:02 |
| Beat the Sundown (3 laps) | about 2:32 at AI pace | |

For Beat the Sundown, the bronze target (which sets the deadline) should be about 3:00. The drift targets scale from the drift pilot's runs, as Tarnside Drift's did.

---

## 8. Performance and size

**The budget** is the framework's (2.11): Medium at or under B, about 200 draw calls in total for the full field, cars and effects included, with triangles at most 5 % over the baseline.

What changes by preset (the scenery densities and distances are Japan's):

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Draw calls, full field | ≤ 0.8 B | **≤ B (about 200)** | ≤ 1.2 B | ≤ 1.45 B |
| Scenery density / distance | 0.45 / 380 m | 0.75 / 650 m | 1 / 850 m | 1.25 / 1,100 m |
| Town, landmarks, hero cacti | all | all | all | all |
| Sundown Trestle's bents in full detail | to 150 m | to 400 m | to 600 m | to 800 m |
| Cattle | 20 | 40 | 40 | 60 |
| Tumbleweeds | 6 | 12 | 24 | 32 |
| Dust devils | off | 3 | 3 | 3 |
| Wheel dust | light | on | on | on |
| Steam particles | half | full | full | full |
| Telegraph wires | off | on | on | on |
| Wagon camp | off | on | on | on |
| Horizon ring, segments per span | 4 | 8 | 8 | 12 |
| Shadows from the town, landmarks and train | on | on | on | on |

**The city's own draws on Medium** (estimates; the playtest gives the real numbers):

| Item | Draws (shadow pass) | Triangles in view |
|---|---|---|
| Town kit, merged on one atlas: 10 buildings, boardwalks, awnings, water tower, windmill, depot, church, Boot Hill's crosses, the stockyards' pens, back lots, idling locomotive. Opaque, cut-outs and night windows. | 3 (1) | 55–70k, at the grid |
| Landmarks, merged: headframe, hoist house, stamp mill, tramway, portals, Washout Trestle, Narrows truss, Sundown Arch, water stop, wagon camp, hero cacti | 2 (1) | 30–45k in any one area |
| Sundown Trestle's bents (instanced, 2 LODs) | 1 (1) | 8–20k |
| The Sundown Mail | 2 (1) | 12–16k |
| Steam and smoke (both engines, the forge, chimneys) | 1 | sprites |
| Telegraph poles (instanced) and wires | 2 | about 4k |
| Cattle (instanced) | 1 | about 8k |
| Tumbleweeds | 1 | about 4k |
| Dust devils | 1 | sprites |
| Cliff skirts | 1 (1) | 6–8k |
| Horizon ring | 1 | 2–3k |
| River | 1 | about 2k |
| Lantern sprites | 1 | |
| **Total** | **about 18 (5)** | **70–100k in the busiest view** (the grid; the mine yard and the leap are 60–80k) |

The terrain, road, barriers, gantry, scenery cells, crowds, cars and effects are the engine's, and cost what they cost on today's routes.

**How Medium stays inside B:**
- **No coast extras.** There are no billboards, quays or coast stand-ins; Japan counts about 14 draws freed by that.
- **A sparse desert.** Trees grow only on the river banks. Scrub, cacti and boulders are small instanced shapes (six kinds, as on the coast). The scenery costs fewer triangles than the coast's pine forests, which pays for the town.
- **Merged kits.** The town and the landmarks are 2–3 draws each, instead of about 40.
- **Instanced repeats:** the trestle's bents, telegraph poles, cattle, tumbleweeds, Boot Hill's crosses and the tunnel's timber sets.
- **If still over,** in this order:
  1. fold the lantern sprites into the lantern material's emissive (−1);
  2. drop the telegraph wires on Medium (−1);
  3. switch the trestle to its far LOD from 250 m;
  4. as a last resort, scale this city's scenery distance down by 10 %.

**Integrated graphics.** The new overdraw is:
- the dust devils and the steam: soft sprites, few and small on screen;
- wheel dust;
- the horizon ring: one cheap pass.

No full-screen effects are added.

**Drive within 15 s.**
- `Track` builds in Node (`build-time.ts`): 50 ms warm and 77 ms cold for the Sundown Run; 12–16 ms warm and 41 ms cold for the Goldspur Loop. Japan's figure is 58–73 ms.
- The canvas atlases take about 30–60 ms.
- These are built after the first frame: the train, the tumbleweeds, the dust devils, the steam and the trestle's far LOD.

**Size.** The city is code only:
- data (routes, land, places, events): about 15–25 kB minified;
- art: about 40–70 kB;
- canvas atlases drawn at load: one 1024² facade atlas and one 512² timber-and-rock atlas;
- no downloaded or baked files.

The first frame stays well under 40 MB and the whole build under 150 MB.

---

## 9. Names and originality

**Names used:**

| Name | What it is | Notes |
|---|---|---|
| Sundown Mesas; Goldspur | the place; the town | invented |
| Gilded Spur, Goldspur Mercantile, Goldspur Hotel | buildings | invented, from the town's name |
| Last Chance (the mine, tunnel and reef) | | a generic mining-camp name |
| The Cut, Long Wash, Rattlesnake Gully, Boot Hill | | generic terms. Boot Hill is the usual name for a frontier graveyard. |
| Sundown Gorge, Trestle, Arch, Grade, Flats, Gap and Ring | | invented |
| Washout Trestle, Narrows Bridge, Lake Road, Depot Corner, Wash Turn, Prospector's Bends, Stockyard Turn, Chute Straight, Gully Corner, Church Corner | | descriptive |
| The Sundown Mail | the train | invented. No real railroad's name, number scheme or herald. |
| Ember Range, Far Tables, Copper Hills, Painted Hills | the far skyline | invented or generic |
| Broken Bow, Redhorse, Saddleback, Lone Chimney, Teapot, Coffer, Sentinel, Anvil, High Table, Blackhat | mesas and buttes | generic descriptive names. Broken Bow and Sentinel Butte are also real place names, which the brief allows. None is modelled on its namesake. |
| Sundown Run, First Light, Prospector's Drift, Noonday Hot Lap, Beat the Sundown, Dust Devil Run, Lantern Night | events | plain phrases |

**Avoided on purpose:**

| Kind | Names |
|---|---|
| Car models and film or game titles | Red Dead, Bonanza, Silverado, Eldorado, Mustang, Bronco, Sundance, Durango, Tahoe, Sierra, Ranchero, Laramie, Cimarron |
| Theme-park lands and rides | Big Thunder, Thunder Mesa, Rainbow Ridge, Frontierland, Calico |
| Brands | Lucky Strike; Aermotor (the windmill is a generic multi-blade pump with nothing on its vane) |
| Named real formations whose shapes aren't copied | Redwall, Cathedral Rock, Three Sisters, Vermilion Cliffs |
| Others | real train names (the evening train was "Sunset Limited" in an early draft and is now the Sundown Mail); OutRun |

Two names were renamed:
- **High Noon** is a film title and a skin line in another game, so the time attack is the Noonday Hot Lap.
- **Big Dry Wash** is a real battle site, so the wash is Long Wash.

**Shapes**
- The mesas and buttes are superellipses with noise, not modelled on Monument Valley or any photograph.
- Sundown Arch spans a road between two rims; it copies no real arch.
- The gorge is a generic slot canyon.
- The buildings are generic false fronts, not copies of any surviving building.
- The train is a generic narrow-gauge engine.

**Text**
- The only lettering is GOLDSPUR on the water tower: the town's name, not a brand.
- Trade signs are pictograms:

  | Building | Sign |
  |---|---|
  | Livery stable | a horseshoe |
  | Blacksmith | an anvil |
  | Assay office | a pick and pan |
  | Saloon | a pair of swinging doors |
  | Hotel | a bed |
  | Bank | a key |

- There are no adverts or brand signs, and the train and the depot carry no name.

**Respect**
- No Native American imagery is used as decoration: no rock art, sacred sites or costumes. The land is shown as land.
- There are no gunfights, gallows or weapons in the dressing; the sheriff's office is just a building. Boot Hill's crosses are plain, with no names.
- Nothing breaks except tumbleweeds. The cattle stay in their pens, outside the corridor and 38.7 m from the nearest ramp flight (Appendix K).
- The radio never jokes about the graveyard or the church.

---

## Appendix C. `check-ww.ts` output

Both routes built with the game's `Track`, with the gate, the tunnel, the bridges, the railway, every place's clearance, the sun, the sightlines, the ramps and rings, and the grid.

```text
portals found at (-1233.0, -563.5) road 158.5 m and (-1441.0, -560.0) road 155.3 m
tunnel span s 1758..1966 (208 m); Prospector's Bends s 1114..1634; Boot Hill Bends s 1247..1457
{"id":"sundown","name":"Sundown Run","closed":false,"lengthM":4006,"width":13,"minRadiusCentre":13.6,"minRadiusAtM":2202,"minRadiusLine":7.6,"maxGradePct":9.2,"maxGradeAtM":1186,"elevMin":104,"elevMax":158.5,"climbM":51,"bridgeM":70,"radiusUnder20m":14,"radius20to35m":154,"radius35to60m":80,"radius60to120m":376,"corners":16,"aiAvgKmh":167,"aiLapSecEst":86,"gates":[{"span":230,"apex":9.4,"dy":-9.6}],"crossings":[],"closestApproachM":113.8,"closestAt":[2128,2278]}
  corners (start m: min radius m / turn deg / AI min km/h): 200:28/-84/57 790:18/44/49 818:38/36/60 1058:86/-14/123 1094:71/-63/105 1232:115/-4/142 1262:64/83/105 1422:99/-7/135 1460:64/-60/100 1590:144/-2/145 2082:23/88/50 2186:14/-85/32 2294:25/-89/54 2392:24/87/51 2838:130/-6/168 3424:126/-12/135
  start s 36.0 finish s 3976.0 checkpoints 12 walls 4626 raceEnd s 4006.0 total with run-off 4626.0
{"id":"goldspur","name":"Goldspur Loop","closed":true,"lengthM":1635,"width":13,"minRadiusCentre":25.6,"minRadiusAtM":1121,"minRadiusLine":24.6,"maxGradePct":2.8,"maxGradeAtM":930,"elevMin":117.3,"elevMax":120.1,"climbM":4,"bridgeM":0,"radiusUnder20m":0,"radius20to35m":102,"radius35to60m":274,"radius60to120m":222,"corners":13,"aiAvgKmh":113,"aiLapSecEst":52,"gates":[{"span":159,"apex":7.5,"dy":-0.3}],"crossings":[],"closestApproachM":86.4,"closestAt":[1017,1167]}
  corners (start m: min radius m / turn deg / AI min km/h): 164:28/-83/57 482:32/-82/62 840:28/-84/64 934:26/-71/61 1021:79/11/102 1043:26/137/57 1195:36/-67/65 1255:51/20/93 1329:67/-22/113 1383:35/-83/65 1453:73/-36/95 1537:112/-5/130 1559:58/43/89
  start s 0.0 finish s 0.0 checkpoints 6 walls 1634 raceEnd s 1632.9 total with run-off 1632.9

wing gates
  gate on sundown: lip s 2080.0 land s 2484.0 side -1 inSide -1 span 230.0 m apex 9.4 m lip (-1555.1, 159.4, -554.6) target (-1785.1, 149.8, -560.0) bearing(atan2 dx,dz) 268.6 deg; road detour 404.0 m, saves 174.0 m; least clearance over the ground 1.1 m at 6.0 %; gaps [{"from":2062,"to":2108,"side":-1},{"from":2406,"to":2492,"side":-1}]
  gate on goldspur: lip s 954.5 land s 1252.7 side 1 inSide 1 span 158.8 m apex 7.5 m lip (-260.9, 120.5, 215.9) target (-102.1, 120.3, 215.6) bearing(atan2 dx,dz) 90.1 deg; road detour 298.2 m, saves 139.3 m; least clearance over the ground 0.7 m at 94.5 %; gaps [{"from":936,"to":969,"side":1},{"from":1207,"to":1261,"side":1}]
  Sundown Trestle: nearest the glide comes to a locomotive's stack top (150.5 + 4.6 m) is 45.2 m, at 7.5 % (glide height 159.4 m, 4.3 m above the stack)
  gorge at the leap: centre x -1650.0, rim half width 53.3 m, river 78.0 m; the glide over the centre is at 164.3 m (Sundown Ring centre there), 86.3 m over the water

structures
  Last Chance Tunnel: 208 m, road 158.5 -> 155.3 m; least rock over the road 30.1 m at s 1960; ground over the portals 14.1 m (east) and 12.0 m (west)
  bridge on sundown: s 2226.0..2296.0 (70.0 m) at (-1613.8, -670.1)..(-1681.8, -670.2), deck 153.4..150.4 m, 76.4 m over the lowest ground
  sundown meets the railway at (-605.6, -236.3) s 870.0: rail 125.8 m (trestle), road 113.7 m, headroom under a 1.6 m deck 10.5 m
  railway centre to sundown's corridor edge: at least 39.5 m (at -1567.0, -510.0)
  railway centre to goldspur's corridor edge: at least 58.2 m (at -304.0, -232.0)
  gorge rim from the corridor edge: east side 3.8 m at s 2208.0 (-1596.6, -665.4); west side 4.7 m at s 2312.0 (-1699.6, -668.0)

placement clearances (from the corridor: asphalt + shoulder; 4 m needed)
  Gilded Spur saloon                 sundown 8.4 m (s 20, road 119.9 m); goldspur 7.6 m (s 1617, road 120.0 m)
  Assay office                       sundown 8.4 m (s 60, road 120.0 m); goldspur 8.4 m (s 24, road 120.0 m)
  Goldspur Mercantile                sundown 8.4 m (s 92, road 120.0 m); goldspur 8.4 m (s 56, road 120.1 m)
  Livery stable                      sundown 8.4 m (s 156, road 120.0 m); goldspur 8.4 m (s 120, road 120.0 m)
  Blacksmith                         sundown 8.4 m (s 164, road 120.0 m); goldspur 8.4 m (s 128, road 120.0 m)
  Goldspur Hotel                     sundown 8.4 m (s 18, road 119.9 m); goldspur 8.3 m (s 1633, road 120.0 m)
  Bank                               sundown 8.4 m (s 58, road 120.0 m); goldspur 8.4 m (s 22, road 120.0 m)
  Sheriff's office                   sundown 8.4 m (s 90, road 120.0 m); goldspur 8.4 m (s 54, road 120.1 m)
  Barber and bath house              sundown 8.4 m (s 136, road 120.0 m); goldspur 8.4 m (s 100, road 120.0 m)
  Telegraph office                   sundown 8.3 m (s 170, road 120.0 m); goldspur 8.3 m (s 134, road 120.0 m)
  Boardwalk west                     sundown 5.0 m (s 158, road 120.0 m); goldspur 4.4 m (s 1617, road 120.0 m)
  Boardwalk east                     sundown 4.8 m (s 180, road 120.0 m); goldspur 4.8 m (s 144, road 119.9 m)
  Back-lot sheds west                sundown 42.9 m (s 158, road 120.0 m); goldspur 42.5 m (s 1623, road 120.0 m)
  Back-lot sheds east                sundown 42.8 m (s 166, road 120.0 m); goldspur 42.1 m (s 1593, road 120.0 m)
  Water tower                        sundown 54.2 m (s 240, road 120.0 m); goldspur 54.2 m (s 204, road 120.0 m)
  Goldspur depot                     sundown 90.3 m (s 222, road 120.0 m); goldspur 90.3 m (s 186, road 120.0 m)
  Idling locomotive                  sundown 164.1 m (s 220, road 120.0 m); goldspur 164.1 m (s 184, road 120.0 m)
  Church                             sundown 107.0 m (s 0, road 119.9 m); goldspur 21.6 m (s 1391, road 120.0 m)
  Boot Hill                          sundown 86.3 m (s 0, road 119.9 m); goldspur 4.4 m (s 1287, road 120.1 m)
  Stockyards                         sundown 48.2 m (s 444, road 119.3 m); goldspur 16.2 m (s 562, road 119.0 m)
  Windmill pump                      sundown 106.9 m (s 12, road 119.9 m); goldspur 53.0 m (s 1119, road 120.0 m)
  Washout Trestle                    sundown -9.2 m (s 868, road 113.7 m); goldspur 226.7 m (s 530, road 118.9 m)  [overhead: Sundown Run in Long Wash, headroom 10.5 m]
  The Cut                            sundown 36.8 m (s 1902, road 156.4 m); goldspur 949.5 m (s 530, road 118.9 m)
  Sundown Trestle                    sundown 35.4 m (s 2438, road 149.5 m); goldspur 1278.5 m (s 532, road 118.9 m)
  Headframe                          sundown 28.2 m (s 1672, road 156.8 m); goldspur 935.5 m (s 524, road 118.8 m)
  Hoist house                        sundown 42.1 m (s 1696, road 157.5 m); goldspur 960.5 m (s 524, road 118.8 m)
  Stamp mill                         sundown 25.8 m (s 1716, road 158.2 m); goldspur 891.1 m (s 528, road 118.9 m)
  Ore tramway                        sundown -9.2 m (s 1690, road 157.3 m); goldspur 903.2 m (s 528, road 118.9 m)  [overhead: Sundown Run in the mine yard, headroom 12 m]
  Tailings heap                      sundown 18.5 m (s 1592, road 155.9 m); goldspur 877.2 m (s 520, road 118.8 m)
  East portal (Last Chance Tunnel)   sundown -9.3 m (s 1758, road 158.5 m); goldspur 973.8 m (s 528, road 118.9 m)  [overhead: Sundown Run, headroom 7 m]
  West portal (Last Chance Tunnel)   sundown -9.1 m (s 1964, road 155.4 m); goldspur 1164.7 m (s 530, road 118.9 m)  [overhead: Sundown Run, headroom 7 m]
  Narrows Bridge                     sundown -10.6 m (s 2220, road 153.9 m); goldspur 1365.3 m (s 530, road 118.9 m)  [overhead: Sundown Run (through truss), headroom 6.5 m]
  Sundown Arch                       sundown -9.1 m (s 2554, road 149.7 m); goldspur 1556.6 m (s 532, road 118.9 m)  [overhead: Sundown Run, headroom 34 m]
  East-rim spectators                sundown 12.4 m (s 2076, road 158.0 m); goldspur 1244.4 m (s 532, road 118.9 m)
  West-rim spectators                sundown 14.9 m (s 2492, road 149.6 m); goldspur 1512.6 m (s 532, road 118.9 m)
  Finish water stop                  sundown 87.9 m (s 3978, road 104.0 m); goldspur 2900.0 m (s 534, road 118.9 m)
  Finish crowd                       sundown 6.9 m (s 3968, road 104.0 m); goldspur 2900.5 m (s 534, road 118.9 m)
  Wagon train camp                   sundown 112.7 m (s 3698, road 104.1 m); goldspur 2667.2 m (s 532, road 118.9 m)
  Gully spectators                   sundown 305.8 m (s 0, road 119.9 m); goldspur 14.4 m (s 938, road 118.5 m)
  Start crowd west                   sundown 5.5 m (s 22, road 119.9 m); goldspur 5.0 m (s 1621, road 120.0 m)
  Start crowd east                   sundown 5.5 m (s 22, road 119.9 m); goldspur 5.4 m (s 1633, road 120.0 m)
  Hero cactus: Rail Run north        sundown 22.4 m (s 372, road 120.0 m); goldspur 22.4 m (s 336, road 120.0 m)
  Hero cactus: Rail Run south        sundown 28.9 m (s 686, road 118.8 m); goldspur 120.1 m (s 536, road 118.9 m)
  Hero cactus: east rim              sundown 21.0 m (s 2048, road 158.2 m); goldspur 1259.0 m (s 530, road 118.9 m)
  Hero cactus: west rim              sundown 41.0 m (s 2536, road 149.7 m); goldspur 1558.6 m (s 532, road 118.9 m)
  Hero cactus: Sundown Grade         sundown 29.9 m (s 3352, road 116.2 m); goldspur 2302.2 m (s 532, road 118.9 m)
  Dust devil: Sundown Flats          sundown 87.4 m (s 3608, road 104.6 m); goldspur 2595.6 m (s 532, road 118.9 m)
  Dust devil: Sundown Gap            sundown 25.4 m (s 4382, road 104.0 m); goldspur 3322.1 m (s 534, road 118.9 m)
  Dust devil: badlands               sundown 510.9 m (s 0, road 119.9 m); goldspur 336.5 m (s 1399, road 120.0 m)

sun and sightlines
  hero event sweep 18.55 -> 19.15 h on Sundown Run; the lip is at progress 51.9 % -> 18.862 h; sunYaw 0.0816 rad puts the sun on the glide's bearing
  start         p   0.0 %  18.55 h  sun elevation 7.3 deg, compass 267.0 deg
  Depot Corner  p   3.7 %  18.57 h  sun elevation 7.0 deg, compass 267.3 deg
  east bench    p  49.9 %  18.85 h  sun elevation 3.3 deg, compass 271.2 deg
  the lip       p  51.9 %  18.86 h  sun elevation 3.2 deg, compass 271.4 deg
  landing       p  62.0 %  18.92 h  sun elevation 2.4 deg, compass 272.2 deg
  finish        p 100.0 %  19.15 h  sun elevation -0.7 deg, compass 275.4 deg
  sun down the west bench: s 2556 2.2 deg @ 272.3, s 2700 1.9 deg @ 272.6, s 2876 1.6 deg @ 273.0, s 3036 1.3 deg @ 273.3, s 3200 0.9 deg @ 273.7, s 3365 0.6 deg @ 274.0, s 3500 0.3 deg @ 274.3, s 3665 0.0 deg @ 274.7, s 3800 -0.3 deg @ 274.9, s 3976 -0.6 deg @ 275.3
  lip -> sun (4.2 km): clear over 4200.0 m
  arch opening seen from the lip spans elevation -2.0..4.3 deg; mid-glide -4.3..5.9 deg; the sun is at 3.2 deg
  west portal -> Sundown Arch top: clear over 393.5 m
  west portal -> sun: clear over 4200.0 m
  grid -> water tower top: clear over 273.7 m
  grid -> Broken Bow Mesa south face: clear over 1508.6 m
  Rail Run -> Broken Bow Mesa south face: clear over 1221.6 m
  Bends -> Last Chance Reef east face: clear over 403.8 m
  lip -> Redhorse Mesa east face: reaches the face itself (9.8 m short of the aim point)
  mine yard -> headframe top: clear over 49.7 m
  lip -> Sundown Trestle middle: clear over 111.5 m
  landing -> flats horizon (due west): clear over 4200.0 m
  finish -> horizon (due west): clear over 4000.0 m
  gully lip -> landing: clear over 161.7 m

ramps and rings
  R1 Slickrock Ramp (sundown, left lane): s 960.0 at (-609.7, -326.2) road 117.0 m, heading 353.2 deg (compass), road radius 506.9 m, grade 4.3 %; landing zone s 996.0..1026.0
     a straight hop from the lane's middle stays over the road for 106 m; the road below the launch line's grade (m): 30 m: -0.3, 60 m: -1.3, 90 m: -2.4
  R2 Culvert Jump (sundown, both lane): s 3034.0 at (-2316.6, -576.0) road 132.5 m, heading 245.8 deg (compass), road radius 1900.5 m, grade -5.8 %; landing zone s 3070.0..3100.0
     a straight hop from the lane's middle stays over the road for 102 m; the road below the launch line's grade (m): 30 m: -0.1, 60 m: -0.2, 90 m: -0.4
  R3 Cattle Chute (goldspur, right lane): s 700.4 at (-346.6, 30.9) road 118.4 m, heading 182.9 deg (compass), road radius straight, grade -0.7 %; landing zone s 736.4..766.4
     a straight hop from the lane's middle stays over the road for 162 m; the road below the launch line's grade (m): 30 m: 0.0, 60 m: 0.0, 90 m: -0.1, 120 m: -0.3, 150 m: -0.1
  R4 Ore-cart Plank (sundown, right lane): s 1652.0 at (-1128.4, -579.9) road 156.5 m, heading 255.8 deg (compass), road radius 427.7 m, grade 0.8 %; landing zone s 1688.0..1718.0
     a straight hop from the lane's middle stays over the road for 116 m; the road below the launch line's grade (m): 30 m: -0.3, 60 m: -1.1, 90 m: -1.3
  Ring A Sundown Ring: on the glide line at 41.3 % of the span, (-1650.0, 164.3, -556.8), facing compass 271.4 deg
  Ring B Culvert Ring: 30 m past R2, (-2344.2, 136.3, -564.2), 5.5 m over the road, facing compass 249.0 deg
  Ring C Chute Ring: 28 m past R3, (-348.0, 122.7, 58.8), 4.5 m over the road, facing compass 183.0 deg
  grid: sprint rows at s 34.0, 24.0, 14.0 (lateral +-2.6 m); line at (0.0, 40.0); finish at (-3231.5, 104.0, -551.0); run-off end (-3877.7, -505.5)
  circuit grid rows at idx -3, -8, -13 (s 1628.9, 1618.9, 1608.8); gully gate lip (-260.9, 215.9)

0 check(s) failed
map docs/cities/wildwest/map-region.png 1577x885
map docs/cities/wildwest/map-gorge.png 1000x760
map docs/cities/wildwest/map-town.png 1120x1120
map docs/cities/wildwest/map-mine.png 950x713
```

## Appendix D. The current routes (`stats-current.ts`)

The same numbers for the five current routes, from the same speed model.

```text
{"id":"corniche","name":"Corniche Alta","closed":false,"lengthM":3546,"width":13.5,"minRadiusCentre":13.5,"minRadiusAtM":2096,"minRadiusLine":6.7,"maxGradePct":13,"maxGradeAtM":2402,"elevMin":34.5,"elevMax":81.1,"climbM":35,"bridgeM":0,"radiusUnder20m":62,"radius20to35m":88,"radius35to60m":202,"radius60to120m":674,"corners":31,"aiAvgKmh":140,"aiLapSecEst":91,"gates":[{"span":194,"apex":7.7,"dy":2},{"span":188,"apex":7.7,"dy":-4.8}],"crossings":[],"closestApproachM":109.1,"closestAt":[2316,2466]}
  corners (start m, min radius m, turn deg, AI min km/h): 122:144/-3/197 236:129/9/185 358:144/-2/207 566:100/20/122 660:124/3/110 686:16/-91/38 756:63/15/91 804:43/123/70 974:64/15/110 1016:16/-91/38 1084:121/4/90 1160:30/37/110 1194:30/-51/74 1296:70/29/106 1404:54/-50/92 1814:101/32/118 1938:110/11/132 2032:40/34/92 2076:14/-101/30 2168:94/10/109 2206:16/-92/37 2276:61/14/90 2320:40/124/68 2484:61/15/108 2524:16/-92/37 2594:81/13/92 2638:82/-35/103 2798:83/28/110 2896:86/-27/112 3032:72/38/102 3164:103/-13/159
{"id":"gull","name":"Gull Point","closed":true,"lengthM":2244,"width":14,"minRadiusCentre":15.8,"minRadiusAtM":334,"minRadiusLine":10.3,"maxGradePct":13,"maxGradeAtM":1993,"elevMin":15.9,"elevMax":41,"climbM":48,"bridgeM":0,"radiusUnder20m":20,"radius20to35m":42,"radius35to60m":138,"radius60to120m":412,"corners":13,"aiAvgKmh":143,"aiLapSecEst":56,"gates":[{"span":198,"apex":6.8,"dy":-2.6}],"crossings":[],"closestApproachM":118.6,"closestAt":[937,1087]}
  corners (start m, min radius m, turn deg, AI min km/h): 0:49/-28/88 136:73/-23/165 182:64/19/178 310:16/-87/37 366:44/164/79 586:16/-87/37 875:98/-15/168 973:29/-83/67 1433:96/-16/125 1575:97/25/118 1701:103/-15/163 2071:49/-58/86 2202:52/-27/89
{"id":"porto","name":"Porto Lume","closed":true,"lengthM":1168,"width":13,"minRadiusCentre":12.3,"minRadiusAtM":792,"minRadiusLine":10.7,"maxGradePct":5.1,"maxGradeAtM":958,"elevMin":3.2,"elevMax":7.3,"climbM":5,"bridgeM":170,"radiusUnder20m":24,"radius20to35m":26,"radius35to60m":62,"radius60to120m":386,"corners":12,"aiAvgKmh":124,"aiLapSecEst":34,"gates":[{"span":167,"apex":5.4,"dy":-0.3}],"crossings":[],"closestApproachM":120.3,"closestAt":[640,790]}
  corners (start m, min radius m, turn deg, AI min km/h): 266:121/-20/127 380:54/-89/88 560:75/-17/121 596:81/8/93 620:12/-68/38 646:28/130/52 784:12/-68/38 820:74/9/78 842:45/-26/94 882:51/-48/89 974:91/-27/118 1074:89/-38/111
{"id":"greywater","name":"Greywater Pines","closed":false,"lengthM":3690,"width":12.5,"minRadiusCentre":18.8,"minRadiusAtM":2624,"minRadiusLine":15.9,"maxGradePct":12.2,"maxGradeAtM":748,"elevMin":90.4,"elevMax":173.3,"climbM":123,"bridgeM":0,"radiusUnder20m":16,"radius20to35m":166,"radius35to60m":112,"radius60to120m":212,"corners":17,"aiAvgKmh":169,"aiLapSecEst":79,"gates":[{"span":224,"apex":5,"dy":2.3}],"crossings":[],"closestApproachM":57.3,"closestAt":[2900,3050]}
  corners (start m, min radius m, turn deg, AI min km/h): 344:129/-5/208 454:122/9/137 534:135/6/143 666:98/11/192 720:126/-4/164 764:96/-18/123 854:141/-6/142 920:142/-4/150 1082:117/11/136 1160:95/15/126 1522:27/-90/55 1620:52/177/84 1862:25/-87/55 2118:135/-4/193 2228:140/3/192 2614:19/157/46 2938:19/-160/46
{"id":"halvard","name":"Halvard Pass","closed":false,"lengthM":2604,"width":13,"minRadiusCentre":22.5,"minRadiusAtM":2342,"minRadiusLine":15.9,"maxGradePct":12.6,"maxGradeAtM":512,"elevMin":241.8,"elevMax":417.4,"climbM":199,"bridgeM":0,"radiusUnder20m":0,"radius20to35m":294,"radius35to60m":442,"radius60to120m":740,"corners":28,"aiAvgKmh":108,"aiLapSecEst":87,"gates":[{"span":149,"apex":9,"dy":21.5}],"crossings":[],"closestApproachM":63,"closestAt":[2028,2178]}
  corners (start m, min radius m, turn deg, AI min km/h): 98:113/-6/137 128:80/-28/111 186:85/-10/129 222:81/13/149 288:53/87/83 398:55/-59/83 482:56/53/83 562:73/-38/96 644:66/-119/98 868:29/36/105 900:48/-18/112 996:55/54/95 1276:68/26/107 1338:86/8/122 1364:34/-42/83 1416:100/5/109 1448:65/52/102 1534:45/30/104 1578:48/-21/127 1630:116/4/133 1662:51/61/80 1782:45/-125/75 1990:24/-90/54 2050:28/181/55 2164:24/-91/54 2252:38/88/66 2326:22/-177/46 2412:29/179/55
```

## Appendix E. Wing gates, new and current (`gate-ww.ts`, `gates-current.ts`)

```text
sundown: span 230 m, road detour 404 m, ground time at AI target speeds 20.1 s vs glide ~5.7 s -> saves ~14.3 s
goldspur: span 159 m, road detour 298 m, ground time at AI target speeds 13.4 s vs glide ~4.0 s -> saves ~9.4 s
corniche: span 194 m, road detour 368 m, ground time at AI target speeds 16.3 s vs glide ~4.9 s -> saves ~11.4 s
corniche: span 188 m, road detour 356 m, ground time at AI target speeds 16.1 s vs glide ~4.7 s -> saves ~11.4 s
gull: span 198 m, road detour 314 m, ground time at AI target speeds 14.5 s vs glide ~4.9 s -> saves ~9.5 s
porto: span 167 m, road detour 200 m, ground time at AI target speeds 10.1 s vs glide ~4.2 s -> saves ~5.9 s
greywater: span 224 m, road detour 426 m, ground time at AI target speeds 18.2 s vs glide ~5.6 s -> saves ~12.6 s
halvard: span 149 m, road detour 252 m, ground time at AI target speeds 13.5 s vs glide ~3.7 s -> saves ~9.8 s
```

## Appendix F. The race clock (`timeline.ts`)

```text
grid row 2                   s    24  t   0.0 s (ground route 0.0 s)  0 km/h
line                         s    36  t   2.2 s (ground route 2.2 s)  39 km/h
Depot Corner braking         s   170  t   7.7 s (ground route 7.7 s)  115 km/h
Depot Corner apex            s   215  t   9.6 s (ground route 9.6 s)  66 km/h
Rail Run                     s   300  t  13.6 s (ground route 13.6 s)  108 km/h
Wash Turn apex               s   805  t  25.5 s (ground route 25.5 s)  54 km/h
Washout Trestle overhead     s   870  t  28.7 s (ground route 28.7 s)  101 km/h
Slickrock Ramp lip           s   960  t  31.3 s (ground route 31.3 s)  148 km/h
Prospector's Bends in        s  1114  t  35.2 s (ground route 35.2 s)  107 km/h
Bends out / mine yard        s  1634  t  50.7 s (ground route 50.7 s)  161 km/h
tramway overhead             s  1690  t  51.9 s (ground route 51.9 s)  182 km/h
tunnel in                    s  1758  t  53.2 s (ground route 53.2 s)  205 km/h
tunnel out                   s  1966  t  56.7 s (ground route 56.7 s)  181 km/h
the lip                      s  2080  t  59.8 s (ground route 59.8 s)  78 km/h
landing (glide ~5.5 s)       s  2484  t  65.3 s (ground route 80.4 s)  101 km/h
Sundown Arch                 s  2556  t  67.5 s (ground route 82.6 s)  139 km/h
Culvert Jump                 s  3036  t  77.0 s (ground route 92.1 s)  216 km/h
finish                       s  3976  t  93.6 s (ground route 108.7 s)  296 km/h
Goldspur Loop: standing lap 62.8 s, flying lap 58.9 s on the ground route (the gully glide saves ~9.4 s: see gate-ww.ts)
```

## Appendix G. Distances along the railway (`rail-dist.ts`)

Measured from x = +100 at the depot.

```text
depot platform west end        x     40     60 m
Washout Trestle east end       x   -555    655 m
road crossing                  x -605.6    706 m
Washout Trestle west end       x   -665    765 m
Cut east mouth                 x  -1225   1386 m
Cut west mouth                 x  -1475   1645 m
Sundown Trestle east end       x  -1572   1742 m
P* (loco at the lip moment)    x  -1600   1770 m
gorge centre                   x  -1650   1820 m
Sundown Trestle west end       x  -1742   1912 m
finish water stop              x  -3240   3411 m
```

## Appendix H. The river by latitude (`river-width.ts`)

```text
z -1500: water 78.0 m, river 44.8 m wide (x -1628..-1583), bed 75.5 m; rim to rim 160 m, rims 149 / 266 m, depth 71 m
z -1000: water 78.0 m, river 39.8 m wide (x -1650..-1611), bed 75.5 m; rim to rim 99 m, rims 149 / 154 m, depth 71 m
z  -800: water 78.0 m, river 34.5 m wide (x -1661..-1626), bed 75.5 m; rim to rim 96 m, rims 150 / 158 m, depth 72 m
z  -670: water 78.0 m, river 28.0 m wide (x -1663..-1635), bed 75.5 m; rim to rim 74 m, rims 148 / 159 m, depth 70 m
z  -600: water 78.0 m, river 34.3 m wide (x -1667..-1633), bed 75.5 m; rim to rim 92 m, rims 149 / 159 m, depth 71 m
z  -560: water 78.0 m, river 39.5 m wide (x -1670..-1631), bed 75.5 m; rim to rim 101 m, rims 150 / 158 m, depth 72 m
z  -510: water 78.0 m, river 41.0 m wide (x -1672..-1631), bed 75.5 m; rim to rim 112 m, rims 150 / 150 m, depth 72 m
z  -380: water 78.0 m, river 46.3 m wide (x -1692..-1646), bed 75.5 m; rim to rim 131 m, rims 149 / 149 m, depth 71 m
z   -40: water 78.0 m, river 58.8 m wide (x -1806..-1748), bed 75.5 m; rim to rim 143 m, rims 150 / 123 m, depth 45 m
z   380: water 78.0 m, river 61.0 m wide (x -1929..-1868), bed 75.5 m; rim to rim 150 m, rims 149 / 118 m, depth 40 m
z  1000: water 78.0 m, river 63.3 m wide (x -1960..-1897), bed 75.5 m; rim to rim 154 m, rims 149 / 119 m, depth 41 m
```

## Appendix I. The Ember Range and the sunset (`ember.ts`)

```text
Ember Range ridge, world points (x, z, y):
  [-5570, 5179, 185], [-6239, 4647, 222], [-6917, 3945, 295], [-7491, 3155, 356], [-7950, 2293, 307], [-8249, 1492, 381], [-8449, 661, 417], [-8538, -66, 393], [-8555, -616, 344], [-8552, -750, 197], [-8550, -823, 104], [-8525, -1201, 104], [-8517, -1286, 209], [-8503, -1408, 344], [-8426, -1890, 430], [-8249, -2601, 368], [-7950, -3402, 405], [-7491, -4264, 319], [-6917, -5054, 271], [-6239, -5757, 222], [-5570, -6289, 185]
s 1966: sun 3.39 deg @ 271.1, ridge there 0.79 deg -> above
s 2166: sun 2.99 deg @ 271.5, ridge there -0.34 deg -> above
s 2366: sun 2.59 deg @ 271.9, ridge there -0.38 deg -> above
s 2566: sun 2.20 deg @ 272.4, ridge there -0.40 deg -> above
s 2766: sun 1.80 deg @ 272.8, ridge there -0.36 deg -> above
s 2966: sun 1.40 deg @ 273.2, ridge there -0.30 deg -> above
s 3166: sun 1.00 deg @ 273.6, ridge there -0.21 deg -> above
s 3366: sun 0.61 deg @ 274.0, ridge there -0.12 deg -> above
s 3566: sun 0.21 deg @ 274.5, ridge there -0.02 deg -> above
s 3686: sun -0.03 deg @ 274.7, ridge there -0.01 deg -> BELOW (set behind the range)
s 3766: sun -0.19 deg @ 274.9, ridge there -0.01 deg -> BELOW (set behind the range)
s 3966: sun -0.58 deg @ 275.3, ridge there -0.01 deg -> BELOW (set behind the range)
```

## Appendix J. The horizon ring (`horizon.ts`)

```text
export const HORIZON_RIDGE: [number, number, number][] = [ // x, z, ridge height (m); closed loop, clockwise from north-north-west
  [-3750, -6495, 226], [-2810, -6954, 291], [-1941, -7244, 291], [-1559, -7336, 213], [-523, -7482, 239], [654, -7471, 305],
  [1814, -7277, 305], [2318, -7133, 226], [3750, -6495, 200], [5018, -5574, 239], [6144, -4302, 200], [6954, -2810, 252],
  [7386, -1302, 213], [7495, 262, 187], [7277, 1814, 226], [6622, 3521, 200], [5745, 4821, 239], [4617, 5910, 200],
  [3521, 6622, 187], [2318, 7133, 213], [784, 7459, 187], [-784, 7459, 226], [-2318, 7133, 200], [-3405, 6683, 174],
  [-5570, 5179, 185], [-6239, 4647, 222], [-6917, 3945, 295], [-7491, 3155, 356], [-7950, 2293, 307], [-8249, 1492, 381],
  [-8449, 661, 417], [-8538, -66, 393], [-8555, -616, 344], [-8552, -750, 197], [-8550, -823, 104], [-8525, -1201, 104],
  [-8517, -1286, 209], [-8503, -1408, 344], [-8426, -1890, 430], [-8249, -2601, 368], [-7950, -3402, 405], [-7491, -4264, 319],
  [-6917, -5054, 271], [-6239, -5757, 222], [-5570, -6289, 185],
];
```

## Appendix K. The framework's glide-lane and landmark rules (`framework-rules.ts`)

```text
  note: R4 flight passes under East portal (Last Chance Tunnel) (headroom 7 m over the road)
Sundown Leap glide: nearest landmark over 10 m Sundown Trestle 41.0 m; nearest anything East-rim spectators 17.4 m
Rattlesnake Gully glide: nearest landmark over 10 m Windmill pump 151.6 m; nearest anything Gully spectators 23.9 m
R1 flight: nearest landmark over 10 m Hero cactus: Rail Run south 238.1 m; nearest anything Hero cactus: Rail Run south 238.1 m
R2 flight: nearest landmark over 10 m Hero cactus: Sundown Grade 208.3 m; nearest anything Hero cactus: Sundown Grade 208.3 m
R3 flight: nearest landmark over 10 m Hero cactus: Rail Run south 200.0 m; nearest anything Stockyards 38.7 m
R4 flight: nearest landmark over 10 m Stamp mill 30.4 m; nearest anything Stamp mill 30.4 m
0 framework rule failure(s)
```

## Appendix L. The suns for the suggested events (`sun-events.ts`, `horizon-scan.ts`)

```text
dawn, gully lip: butte top 1411 m away, bearing 89.35, 4.31 deg up (terrain in front at most 0.32 deg) -> sun on the top at 6.525 h with sunYaw -0.0905 (-5.19 deg)
dawn, gully landing: butte top 1252 m away, bearing 89.29, 4.86 deg up (terrain in front at most 0.87 deg) -> sun on the top at 6.567 h with sunYaw -0.1019 (-5.84 deg)
dawn race: lap-3 lip at t 0.861; for the sun to crown the butte there, sweep 5.6 -> 6.67
  t 0.000  5.600 h  sun -7.93 deg at 76.44
  t 0.250  5.869 h  sun -4.39 deg at 80.18
  t 0.500  6.137 h  sun -0.83 deg at 83.93
  t 0.811  6.472 h  sun 3.60 deg at 88.60
  t 0.861  6.525 h  sun 4.31 deg at 89.35
  t 1.000  6.675 h  sun 6.28 deg at 91.43
sunset, Rail Run s 300 (-81, -159): terrain skyline (deg) 268: 0.93, 269: 0.94, 270: 0.91, 271: 0.90, 272: 1.65, 273: 1.52, 274: 1.68, 275: 1.87, 276: 3.01, 277: 4.17, 278: 4.21
  sunYaw 0.0816: the sun meets the skyline at 18.990 h, 1.46 deg at 273.14
sunset, Rail Run (-300, -165): terrain skyline (deg) 268: 1.07, 269: 1.06, 270: 1.04, 271: 1.05, 272: 1.91, 273: 1.96, 274: 2.06, 275: 2.24, 276: 2.42, 277: 3.77, 278: 5.05
  sunYaw 0.0816: the sun meets the skyline at 18.955 h, 1.92 deg at 272.65
```

The skyline west of town, and the evening sun by yaw:

```text
Main Street (0, 0): skyline elevation by bearing (deg): 245: 1.5, 250: 1.5, 255: 1.4, 260: 1.8, 265: 2.0, 270: 1.8, 275: 0.9, 280: 1.6, 285: 3.9, 290: 3.9
Chute Straight (-346, 30): skyline elevation by bearing (deg): 245: 1.7, 250: 1.5, 255: 1.5, 260: 1.9, 265: 2.1, 270: 1.9, 275: 1.2, 280: 1.6, 285: 2.3, 290: 5.2
Boot Hill Bends (-20, 250): skyline elevation by bearing (deg): 245: 1.5, 250: 1.6, 255: 1.3, 260: 1.7, 265: 1.9, 270: 1.9, 275: 1.6, 280: 0.9, 285: 2.0, 290: 1.7
sunYaw 0.0816: 18.6h 6.6deg@267.7, 18.7h 5.3deg@269.1, 18.8h 4.0deg@270.5, 18.9h 2.7deg@271.9, 19h 1.3deg@273.3, 19.1h -0.0deg@274.7, 19.15h -0.7deg@275.4
sunYaw 0: 18.6h 6.6deg@263.0, 18.7h 5.3deg@264.4, 18.8h 4.0deg@265.8, 18.9h 2.7deg@267.2, 19h 1.3deg@268.6, 19.1h -0.0deg@270.0, 19.15h -0.7deg@270.7
sunYaw -0.05: 18.6h 6.6deg@260.2, 18.7h 5.3deg@261.6, 18.8h 4.0deg@262.9, 18.9h 2.7deg@264.3, 19h 1.3deg@265.7, 19.1h -0.0deg@267.1, 19.15h -0.7deg@267.8
sunYaw -0.1: 18.6h 6.6deg@257.3, 18.7h 5.3deg@258.7, 18.8h 4.0deg@260.1, 18.9h 2.7deg@261.5, 19h 1.3deg@262.9, 19.1h -0.0deg@264.3, 19.15h -0.7deg@265.0
```
