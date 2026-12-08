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
| `wwTerrain.ts` | The land (Appendix B). |
| `wwRoutes.ts` | The two routes in the game's `RouteDef` format (Appendix A). |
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

The control points, widths, barrier zones, gates, drift zones and run-off are in `wwRoutes.ts` (Appendix A), in the game's `RouteDef` format. For the build:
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

**Settings** (Appendix A has them all):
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
