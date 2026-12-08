# Driftwing GP: the bay city (San Francisco), layout

**Role:** the layout every specialist builds on (land, routes, gates, ramps, rings, landmark sites, sight lines).
**Status:** final geometry (v8), checked by script on 2026-12-07.
**Framework:** follows `scratchpad/japan/DESIGN.md` §1 (CityDef, Land, RouteDef additions, check-world, the §1.11 recipe). The few places that need more are listed in §6.

Files:
- This document.
- `map-baycity.png`: the top-down map, north up, 5 m per pixel.
- `routes.json`: both routes, with every control point, every RouteDef field and the glide lines.
- `scripts/`: the land model (`bayRegion.ts`), the routes (`bayRoutes.ts`), the checks and their outputs (`out_*.txt`). Appendix C has the commands.

**World frame:** +x east, +z south, y up, sea level 0, metres. Headings in tables are the game's yaw (`atan2(dx, dz)`: 0 = south, +90° = east, −90° = west, 180° = north). "Left" and "right" are as the driver sees them.

## At a glance

| | Fogline Run (sprint) | Lantern Hill Circuit (circuit) |
|---|---|---|
| Id | `baycity-fogline` | `baycity-lantern` |
| The drive | Down the north headland, across the bridge above the fog, along the wooded bluff, down Fort Hill Steps to the waterfront, over the drawbridge to the finish | The waterfront, the marina, up past the Lagoon to the Heights, round the Old Reservoir, along Painted Row, down the crooked Hydrangea Bends and the Cable Drop back to the bay |
| Race length | 3,690 m (road 3,756 m, then a 300 m run-off) | 3,213 m a lap |
| Tightest corner | R 43.3 m | R 17.9 m (the three hairpins) |
| Steepest grade | 13.3 % (Fort Hill Steps) | 20.0 % (the Cable Drop); 13.0 % if the pipeline stays as it is |
| Height | 5–114 m | 5–88 m |
| Width | 12 m (12–15.1 m with corner widening) | 11.5 m (11.5–17.5 m) |
| Self-crossings | 0 | 0 |
| Wing gates | 2: Headland Gully (227 m), the Hollow (227 m) | 1: the Old Reservoir (225 m) |
| Ramps | 4: the Drawbridge Leap (kicker) and 3 crests on Fort Hill Steps | 3: the Drawbridge Leap (kicker) and 2 crests on the Cable Drop |
| Rings | 3 | 2 |
| Drift zones | Fogline Bend, Anchorage Corner | Lagoon Sweep, Hydrangea Bends |
| AI-profile time | 80.2 s (average 166 km/h) | 92.8 s (average 125 km/h) |
| Test pilot in the starter car (Puffin), 8 runs | 85.5 s every run, no wall hits | 98.8 s a lap (median; 98.3–99.5), one light hit in 8 runs |
| The moment | **Above the Fog**: through the bridge's north tower at 28 s | **The Cable Drop**: straight down at the island, jumping two crossings |

---

## 1. Concept

### The fantasy

You race a cool, fog-washed bay city in golden light. You dive off a grassy headland, cross a giant red suspension bridge high above a sea of fog, and plunge down streets so steep the car leaves the ground at every crossing.

### Identity: what only this city has

| City | Its look | How the bay city differs |
|---|---|---|
| Japan (Lake Kagami) | Still water, vermilion torii, cedar hills | The bay city is cold blue-grey and windy. Its red is a rust-red steel bridge, not lacquer. |
| Greece | Whitewash, Aegean blue, sun | Fog instead of glare. Pastel timber houses instead of white cubes. |
| Everest | Snow and altitude | The bay city's heights are man-made: a 152 m bridge and a 20 % street. |
| Amazon | Jungle and river | The bay city's water is the open sea and a strait with tides and fog. |
| Madrid | Boulevards, plazas, warm stone | The bay city's streets are thin and tilted; nothing is level except the waterfront. |
| New York | Flat glass canyons at night | The bay city's grid climbs hills: every crossing is a terrace and every block a ramp. Its skyline sits far off, behind the hills. |
| Rome | Ancient ruins | The bay city has Victorian timber and one brick fort. |
| Venice | Canals at water level | The bay city's water lies 50 m below the deck. |
| Wild West | Desert mesas | The bay city is green, wet and maritime. |

**Three things no other city has:**
- streets that jump: a grid laid over hills, with flat crossings and steep blocks between them;
- the largest structure in the tour: a 1,040 m suspension bridge with 152 m towers;
- a sea of fog to drive above.

**Palette:**
- fog white and grey-violet;
- rust-red steel (about `#b5402c`);
- pastel Victorians (lavender, mint, butter, rose, sky blue, cream, with white trim);
- eucalyptus and cypress blue-green;
- Pacific steel blue;
- warm gold light low in the west.

### Names

| Thing | Name |
|---|---|
| City | San Francisco (CityDef `id: 'baycity'`, `name: 'San Francisco'`) |
| Area (CityDef `place`) | **Lantern Hill & the Strait** |
| Tagline | "Above the fog. Down the hills." |
| Routes | Fogline Run (sprint), Lantern Hill Circuit |
| Places | Headland Gully, Fogline Bend, Anchorage Corner, the Hollow, Fort Hill Steps, the Drawbridge Leap, the Lagoon, Lagoon Rise, Lagoon Sweep, Ridge Street, the Old Reservoir, Painted Row, Lantern Hill, Hydrangea Bends, the Cable Drop, the plaza, the clock pier, Pelican Island, the Brick Fort, Tower Hill, Grand Hill, the Twin Summits |

**The bridge is never named**: not in the UI, the radio, photo names, credits or code identifiers. Code calls it `bridge`.

### The signature moment: "Above the Fog"

- **Where:** Fogline Run, s 1,027 m, the bridge's north tower portal.
- **When:** 28.4 s after the start, at 173 km/h (the test pilot in the starter car).

**The build-up:**
1. The race starts on a headland viewpoint 114 m above the strait. The north tower stands at the left edge of the frame, 670 m away.
2. Six seconds in, the wing opens over Headland Gully.
3. Fogline Bend swings the view left. At its exit (s 745) both towers line up dead ahead, the near one 17° up.
4. The road drops onto the deck at s 857.

**The moment:**
- The deck runs at 52–56 m. The fog sea fills the strait below at 30–42 m, so the railings frame nothing but white.
- The tower's legs pass 17 m either side, and its portal beam passes overhead.
- The low sun and the Pacific are on the right; the bay and Pelican Island are on the left.
- The main cable sweeps down from the tower top (98 m above the deck) to 12 m above the deck at mid-span (s 1,377), then climbs to the south tower.
- The car reaches 190–196 km/h on the main span.

**Data:**
- Replay director: `setPieces` `tunnel` at 1,027 and `crane` at 1,377.
- The light: golden hour with the sun in the west-south-west, so it rakes across the deck through the suspenders (see §5).

**The circuit's own moment: "the Cable Drop".** About 79 s into a lap the road turns onto x = 300 at the top of the terraces. It points straight at Pelican Island, 1.24 km ahead and level with the eye. Then it falls 47 m in 330 m at up to 20 %, jumping two flat crossings (38–68 m flights) with cable-car rails underfoot.

---

## 2. Routes

Both routes were built with a turtle: straights and exact circular arcs, so every radius is known. Every control point carries a designed height (`y`). The game's pipeline then rounds the heights:
- `computeHeights`: a triangular moving average along the road, then a grade limit;
- the Catmull-Rom curve at 2 m;
- `halfW = width/2 + clamp(|curv|·70, 0, 3)`, shoulder 2.6 m.

The recipe is Appendix B (`scripts/bayRoutes.ts`). The control points are Appendix A and `routes.json`.

**Pipeline knobs (§6, request 1).** The steep streets ask for two optional RouteDef fields: `maxGrade: 0.2` (today hard-coded 0.13) and `heightWindow: 9` (today 24 m). Every number below is given for both pipelines:
- **"proposed"**: with the knobs;
- **"current"**: the game's `Track` untouched.

Both routes drive on both. Without the knobs the Cable Drop is held at 13 % and its crests become bumps.

### 2.1 Fogline Run (sprint, `baycity-fogline`)

**North headland → bridge → bluff → Fort Hill Steps → waterfront.** It is mostly downhill: from 114 m to 5 m, with 5 m of climbing in 3.7 km. That makes it fast (166 km/h on average) and lets it stay the starter car's showcase.

| s (m) | Stretch | Plan | Grade | Barrier | Notes |
|---|---|---|---|---|---|
| 0–36 | Headland viewpoint | straight west (yaw −90°) | −2 → −7 % | **none** (0–60) | Grid at s 14–36. Start crowd on the viewpoint terrace (right). Open grass and the strait on the left. |
| 36–126 | Headland Road | straight west | −7 → −9 % | wood (from 60) | Timber posts and rail. Wing gate 1 kicker at s 94–112, left (south) half. |
| 126–420 | Gully Loop | R 45, 75° right; 29 m; R 45, 150° left round the gully head; 29 m; R 45, 75° right. Bulges 95 m north. | −4.6 → −7 % | wood | Through a saddle behind Headland Gully's head. WG1 glides straight across the gully and lands at 444. |
| 420–555 | Headland Road | straight west | −7.6 % | wood | |
| 555–728 | **Fogline Bend** | R 110, 90° left (west → south) | −7.6 → −9.6 % | stone (from 555) | Drift zone 545–745. The bridge swings into view. |
| 728–857 | North approach | straight south (yaw 0°) | −9 → −2.5 % | stone | Stone parapets. Both towers dead ahead. |
| 857–1,897 | **The bridge** | straight south on x = −1,640 | deck 52.4 → 56.0 → 52.1 m (±1.6 %) | guardrail (the bridge's own railing) | North tower portal 1,027; mid-span 1,377; south tower portal 1,727. The Brick Fort under the south side span at 1,807. |
| 1,897–1,947 | South abutment | straight south | −1 → −5 % | stone | Onto the bluff (6.8 m fill at the abutment). |
| 1,947–2,120 | **Anchorage Corner** | R 110, 90° left (south → east) | −5 → +1.8 % | stone | Drift zone 1,937–2,137. |
| 2,120–2,226 | Bluff road | straight east on z = −500 | ~0 % | stone | WG2 kicker at s 2,194–2,212, left (north) half. |
| 2,226–2,520 | Hollow Loop | the same bulge as the Gully Loop, 95 m south | ~−1 % | wood (split rail in the woods) | WG2 glides across the Hollow and lands at 2,544. |
| 2,520–2,559 | Bluff road | straight east | −2.3 % | wood | |
| 2,559–3,056 | **Fort Hill Steps** | R 300, 14.4° left; 440 m on the diagonal (yaw 104°); R 300, 14.4° right | three ramps of 12–13 % between two level crossings, 47 → 5 m | stone (retaining walls) | Crests at 2,580, 2,740 and 2,890. |
| 3,056–3,287 | Marina waterfront | straight east on z = −605 | 0 | stone (the seawall parapet) | Canal bridge at 3,306–3,322 (x −455). |
| 3,287–3,492 | The drawbridges | straight east | 0 | guardrail | **Drawbridge Leap:** kicker 3,457–3,468 (full width), lip 3,468, landing 3,618. |
| 3,492–3,726 | Finish promenade | straight east | 0 | **none** | Finish line at 3,726 (x −41.6). Finish crowd. |
| 3,726–3,756, then the run-off | Promenade on | straight east | 0 | none | Run-off: 300 m level. Cars stop within 220 m. Closure at x ≈ 288. |

**The three "no barrier" stretches** (deliberate; the collision walls stay, `none` hides only the mesh):
- the viewpoint (0–60): kerb stones, a low stone terrace wall at 17 m, the crowd;
- the finish promenade (3,492 to the end of the run-off): kerbs, bollards, palms, crowds;
- the run-off.

**Wing gates**

| | Wing gate 1: Headland Gully | Wing gate 2: the Hollow |
|---|---|---|
| Kicker | s 94–112, left (south) lane | s 2,194–2,212, left (north) lane |
| Lip | s 112, (−1,192.0, 107.8, −1,935.3) | s 2,212, (−1,438.4, 51.5, −504.7) |
| Landing | s 444, (−1,419.2, 88.7, −1,940.0) | s 2,544, (−1,211.1, 47.4, −500.0) |
| `wingGates` entry | `launch: [-1191.5, -1940], land: [-1418.4, -1940], minSpeed: 18` | `launch: [-1438.5, -500], land: [-1211.6, -500]` |
| Opens at | 65 km/h (`minSpeed: 18`, below) | 86 km/h (the default) |
| Span, apex, dy | 227 m, 10.4 m, −19.1 m | 227 m, 7.3 m, −4.1 m |
| Road round | 332 m (1.46 × span) | 332 m (1.46 × span) |
| Heading error, lip / landing | 1.2° / 1.2° | 1.2° / 1.2° |
| Glide yaw | −91.2° (west) | +88.8° (east) |
| Clearance at u 0.25 / 0.5 / 0.75 | 8.3 / 54.8 / 7.0 m | 4.5 / 43.9 / 4.0 m |
| Least clearance, u 0.05–0.3 | 3.6 m | 1.3 m |

*Why the gates are believable:*
- **Headland Gully** is a cleft in the headland's south face; its floor is 54 m below the glide at the crossing. The race has built a timber kicker on the gully's lip, on the outer (south) lane where the road starts to swing north round the head.
- **The Hollow** is a wooded ravine in the bluff, its floor 44 m below the line. Its kicker is a timber ramp on the bluff road's north lane.
- Both use the shared gate dress: the timber deck, the red and cyan open signal, and the holographic barrier.

**Clearance near the touchdown:**
- The glide line passes within 0.5 m of the natural ground at u 0.95. This is measured before the road carves it.
- The road itself runs in a 0.5–0.7 m cutting there, so the true clearance is positive, as on the coast gates.
- Nothing may stand in the glide band (4.6 + 4 m either side of the line), except items at least 10 m below the line.

**Gate 1 asks less speed (`minSpeed: 18`).** Its lip is 98 m from the back of the grid. A gate checks speed from 70 m before its lip, and a car from the back row reaches that point at about 71 km/h. With the default 24 m/s (86 km/h; 94 km/h to open afresh) the gate shut with "Too slow" 3.5 s into the race and opened again at 4.6 s, in every run (`gate1.ts`). That is a warning in the judge's first four seconds. At 18 m/s (65 km/h) it stays open from the green light. Halvard's gate already asks 20 m/s for a similar reason. The glide is unchanged: the wing flies at 28 m/s or more whatever the take-off speed (`physics.ts`), and the pilot still leaves the lip at 116 km/h and lands clean.

**Ramps** (`ramps` for feat/gp-spectacle; all launch the wing for free)

| Ramp | s | Position (x, y, z) | Yaw | What it is |
|---|---|---|---|---|
| Steps crest 1 | 2,580 | (−1,175.2, 46.5, −500.7) | 94° | The bluff's edge: 0 % → −11.5 %, vertical R 111 m. Take-off from 119 km/h. |
| Steps crest 2 | 2,740 | (−1,019.2, 32.1, −535.5) | 104° | The downhill edge of the first level crossing: −4 % → −12.5 %, R 175 m. Take-off from 149 km/h. |
| Steps crest 3 | 2,890 | (−873.9, 18.7, −572.9) | 104° | The second crossing: −1 % → −12 %, R 121 m. Take-off from 124 km/h. |
| **Drawbridge Leap** (kicker) | 3,468 | (−299.6, 5.0, −605.0); lip 6.2 m | 90° | The double-leaf bascule over the ferry slip (22 m), both leaves raised 9° for the race: tips 1.7 m up, 1 m apart. Full width, 11 m long. Lands at 3,618 (x −150), 110 m before the line. |

*Measured jumps* (test pilot, proposed pipeline):

| Crest | Puffin | Albatross |
|---|---|---|
| 2,580 | 20 m (0.6 s, 0.4 m high) | 30 m |
| 2,740 | 12 m (0.3 s) | 40 m |
| 2,890 | 44 m (0.9 s, 1.1 m high) | 82 m (1.4 s, 1.5 m high) |

Every landing is on the next straight ramp. On the current pipeline only the 2,890 crest leaves the ground (28 m).

**Rings** (`rings`, 3)

| Ring | (x, y, z) | Yaw | Radius | Where |
|---|---|---|---|---|
| Gully ring | (−1,305.6, 108.6, −1,937.7) | −91.2° (−1.592 rad) | 4 m | WG1 line at u 0.5, 55 m above the gully floor: the first ring of the city, 9.5 s into the race |
| Hollow ring | (−1,324.7, 56.8, −502.3) | 88.8° (1.550 rad) | 4 m | WG2 line at u 0.5, 44 m above the Hollow, just above the fog's top |
| Drawbridge ring | (−224.6, 11.2, −605.0) | 90.0° (1.571 rad) | 3.5 m | The middle of the Leap's flight. Its bottom (7.7 m) is 2.7 m above the road, clear of car roofs. |

**Start and finish**
- **Grid:** 6 slots, 2 abreast at lateral ±2.3 m, rows 10 m apart: x −1,114 / −1,104 / −1,094 on z −1,937.7 and −1,942.3, y 112.5–114.0. The grid stands on a 2–7 % fall; cars are frozen in the countdown, as everywhere.
- **Start line:** (−1,116, 112.4, −1,940), yaw −90° (west), s 36.
- **Finish line:** (−41.6, 5.0, −605), yaw +90° (east), s 3,726. The clock tower stands 170 m beyond it, 50 m to the left.
- **Road end and run-off:** the road ends at (−11.6, 5.0, −605). The run-off is `{ stopAt: 220, legs: [{ len: 300, curv: 0, grade: 0 }] }`: level and straight along the waterfront to x ≈ 288.
- **Closure:** `{ style: 'trestle', extras: ['blocks'] }`, in front of the plaza where the Cable Drop meets the waterfront.

**Key points** (proposed pipeline; the width includes corner widening; radius L or R is the way it turns):

| s (m) | x | z | y | width (m) | grade | radius | barrier | note |
|---:|---:|---:|---:|---:|---:|---:|---|---|
| 0 | -1080 | -1940 | 114.5 | 12.0 | -2.0 % |  | none | headland |
| 36 | -1116 | -1940 | 112.4 | 12.0 | -7.2 % |  | none | START |
| 100 | -1180 | -1940 | 107.7 | 12.0 | -8.9 % |  | wood |  |
| 126 | -1206 | -1940 | 105.8 | 13.6 | -4.6 % | 82 R | wood | gully |
| 200 | -1253 | -1988 | 102.9 | 12.1 | -5.3 % |  | wood |  |
| 300 | -1326 | -2026 | 98.1 | 15.1 | -6.8 % | 46 L | wood |  |
| 400 | -1376 | -1944 | 91.4 | 15.1 | -5.5 % | 45 R | wood |  |
| 500 | -1475 | -1940 | 84.2 | 12.0 | -7.9 % |  | wood |  |
| 554 | -1529 | -1940 | 79.7 | 12.6 | -7.6 % | 244 L | wood | bridgeBend |
| 600 | -1574 | -1931 | 75.8 | 13.4 | -9.6 % | 95 L | stone |  |
| 700 | -1637 | -1857 | 66.6 | 13.2 | -8.6 % | 119 L | stone |  |
| 800 | -1640 | -1758 | 56.4 | 12.0 | -9.0 % |  | stone |  |
| 858 | -1640 | -1700 | 52.4 | 12.0 | -2.5 % |  | guardrail | bridge |
| 900 | -1640 | -1658 | 52.6 | 12.0 | 1.6 % |  | guardrail | bridge |
| 1000 | -1640 | -1558 | 53.9 | 12.0 | 1.2 % |  | guardrail | bridge |
| 1100 | -1640 | -1458 | 54.8 | 12.0 | 0.9 % |  | guardrail | bridge |
| 1200 | -1640 | -1358 | 55.5 | 12.0 | 0.5 % |  | guardrail | bridge |
| 1300 | -1640 | -1258 | 55.9 | 12.0 | -0.1 % |  | guardrail | bridge |
| 1400 | -1640 | -1158 | 56.0 | 12.0 | 0.0 % |  | guardrail | bridge |
| 1500 | -1640 | -1058 | 55.8 | 12.0 | -0.5 % |  | guardrail | bridge |
| 1600 | -1640 | -958 | 55.3 | 12.0 | -0.9 % |  | guardrail | bridge |
| 1700 | -1640 | -858 | 54.5 | 12.0 | -1.0 % |  | guardrail | bridge |
| 1800 | -1640 | -758 | 53.4 | 12.0 | -1.4 % |  | guardrail | bridge |
| 1898 | -1640 | -660 | 52.1 | 12.0 | -1.0 % |  | stone | bridgeEnd |
| 1900 | -1640 | -658 | 52.1 | 12.0 | -1.0 % |  | stone |  |
| 1948 | -1640 | -610 | 50.4 | 12.7 | -5.1 % | 204 L | stone | anchorageCorner |
| 2000 | -1628 | -560 | 49.0 | 13.2 | -0.2 % | 118 L | stone |  |
| 2100 | -1550 | -502 | 49.7 | 13.3 | 1.8 % | 99 L | stone |  |
| 2200 | -1450 | -500 | 50.5 | 12.0 | -0.7 % |  | stone |  |
| 2226 | -1424 | -500 | 50.3 | 13.6 | -0.3 % | 87 R | wood | hollow |
| 2300 | -1377 | -452 | 50.0 | 12.1 | -0.6 % |  | wood |  |
| 2400 | -1304 | -413 | 49.3 | 15.1 | -1.1 % | 45 L | wood |  |
| 2500 | -1255 | -496 | 48.2 | 15.1 | -1.4 % | 45 R | wood |  |
| 2520 | -1235 | -500 | 47.8 | 13.5 | -2.3 % | 97 R | wood | landing2 |
| 2560 | -1195 | -500 | 46.9 | 12.3 | -2.6 % | 594 L | stone | steps |
| 2600 | -1155 | -503 | 44.3 | 12.5 | -12.6 % | 254 L | stone |  |
| 2700 | -1058 | -526 | 32.9 | 12.0 | -1.1 % |  | stone |  |
| 2800 | -961 | -550 | 24.6 | 12.1 | -13.0 % | 1187 L | stone |  |
| 2900 | -864 | -575 | 17.7 | 12.0 | -12.8 % |  | stone |  |
| 3000 | -767 | -600 | 5.2 | 12.5 | -5.5 % | 257 R | stone |  |
| 3056 | -712 | -605 | 5.0 | 12.3 | 0.0 % | 576 R | stone | waterfront |
| 3100 | -668 | -605 | 5.0 | 12.0 | 0.0 % |  | stone |  |
| 3200 | -568 | -605 | 5.0 | 12.0 | 0.0 % |  | stone |  |
| 3300 | -468 | -605 | 5.0 | 12.0 | 0.0 % |  | guardrail |  |
| 3400 | -368 | -605 | 5.0 | 12.0 | 0.0 % |  | guardrail |  |
| 3500 | -268 | -605 | 5.0 | 12.0 | 0.0 % |  | none |  |
| 3600 | -168 | -605 | 5.0 | 12.0 | 0.0 % |  | none |  |
| 3700 | -68 | -605 | 5.0 | 12.0 | 0.0 % |  | none |  |
| 3726 | -42 | -605 | 5.0 | 12.0 | 0.0 % |  | none | FINISH |
| 3756 | -12 | -605 | 5.0 | 12.0 | 0.0 % |  | none | road end |

**RouteDef** (the existing fields plus the §1.3 additions; numbers from `routes.json`):

```ts
export const fogline = (): RouteDef => ({
  id: 'baycity-fogline', name: 'Fogline Run', city: 'baycity', land: BAY_LAND,
  area: 'San Francisco: the headlands, the bridge, Fort Hill and the waterfront',
  theme: 'strait', closed: false,
  points: FOGLINE_POINTS,           // 361 {x, z, y}: Appendix A
  width: 12, barrier: 'concrete', checkpointSpacing: 330, minY: 4.5,
  maxGrade: 0.2, heightWindow: 9,   // §6 request 1; leave out to use the current pipeline
  startWing: 1,                     // only while gates still need a charge (gate 1 is 76 m after the line)
  wingGates: [
    { launch: [-1191.5, -1940], land: [-1418.4, -1940], minSpeed: 18 }, // Headland Gully: asks 65 km/h
    { launch: [-1438.5, -500], land: [-1211.6, -500] },   // the Hollow
  ],
  barrierZones: [
    { from: 0, to: 60, kind: 'none' },             // the viewpoint and the start crowd
    { from: 60, to: 554.7, kind: 'wood' },         // the headland road
    { from: 554.7, to: 857.4, kind: 'stone' },     // Fogline Bend and the north approach
    { from: 857.4, to: 1897.4, kind: 'guardrail' },// the bridge (its own railing, landmark kit)
    { from: 1897.4, to: 2225.7, kind: 'stone' },   // the bluff
    { from: 2225.7, to: 2559.2, kind: 'wood' },    // round the Hollow
    { from: 2559.2, to: 3056.4, kind: 'stone' },   // Fort Hill Steps' retaining walls
    { from: 3056.4, to: 3287.3, kind: 'stone' },   // the marina seawall
    { from: 3287.3, to: 3492.3, kind: 'guardrail' },// the canal bridge and the drawbridge
    { from: 3492.3, to: 4157.3, kind: 'none' },    // the finish promenade and the run-off
  ],
  driftZones: [
    { from: 544.7, to: 744.7, name: 'Fogline Bend' },
    { from: 1937.4, to: 2137.4, name: 'Anchorage Corner' },
  ],
  runoff: { stopAt: 220, legs: [{ len: 300, curv: 0, grade: 0 }] },
  ramps: [
    { s: 2580, kind: 'crest' }, { s: 2740, kind: 'crest' }, { s: 2890, kind: 'crest' },
    { s: 3468, kind: 'kicker' },   // the Drawbridge Leap: full width, 11 m, lip 1.7 m (9 deg)
  ],
  rings: [
    { x: -1305.6, y: 108.6, z: -1937.7, yaw: -1.592 }, // Gully ring
    { x: -1324.7, y: 56.8, z: -502.3, yaw: 1.550 },    // Hollow ring
    { x: -224.6, y: 11.2, z: -605.0, yaw: 1.571 },     // Drawbridge ring (r 3.5)
  ],
  setPieces: [
    { s: 112, kind: 'glide' }, { s: 1027, kind: 'tunnel' }, { s: 1377, kind: 'crane' },
    { s: 2212, kind: 'glide' }, { s: 3468, kind: 'low' },
  ],
  closure: { style: 'trestle', extras: ['blocks'] },
  lampZones: [
    { from: 857, to: 1897, spacing: 50, side: 0 },   // the bridge's deck lamps
    { from: 2559, to: 3056, spacing: 36, side: 0 },  // Fort Hill Steps
    { from: 3056, to: 3440, spacing: 30, side: 0 },  // the waterfront, stopping short of the Leap
    { from: 3640, to: 4056, spacing: 30, side: 0 },  // the finish promenade (no poles in the flight band)
  ],
  dressedSpans: [
    { from: 857, to: 1897, dress: 'suspension-bridge' },
    { from: 3305, to: 3321, dress: 'canal-bascule' },
    { from: 3457, to: 3479, dress: 'slip-bascule' },
  ],
});
```

### 2.2 Lantern Hill Circuit (circuit, `baycity-lantern`)

**Anticlockwise on a north-up map. Every main corner is a left.** The lap:
- west along the waterfront, over the Drawbridge Leap;
- south up past the Lagoon, then round the long Lagoon Sweep onto Ridge Street;
- east along the ridge, round the Old Reservoir (the wing gate glides straight across it) and past Painted Row to the top of Lantern Hill;
- down the crooked Hydrangea Bends and the 20 % Cable Drop to the bay;
- back along the waterfront.

The city's steepest, tightest and most "San Francisco" streets are here.

| s (m) | Stretch | Plan | Grade | Barrier | Notes |
|---|---|---|---|---|---|
| 0–300 | Waterfront (start and finish at x 40) | straight west on z = −605 (yaw −90°) | 0 | **none** | Grid at x 46–66 (the lap's last 26 m). Crowds on both sides. The clock pier behind on the right. |
| 300–520 | The drawbridges | straight west | 0 | guardrail | **Drawbridge Leap:** kicker 329–340 (full width), lip 340, landing 480. The canal bridge at 488–504. |
| 520–640 | Marina waterfront | straight west | 0 | stone (seawall) | The marina's masts on the right. |
| 640–766 | Marina Corner | R 80, 90° left (west → south) | 0 | stone | |
| 766–971 | Lagoon Rise | straight south on x = −680 | 1.5 → 9.3 % | stone, then wood (from 806) | The Lagoon and the Rotunda on the left, 75 m away. |
| 971–1,348 | **Lagoon Sweep** | R 240, 90° left (south → east) | 8.5 → 6 % | wood (the park's white rail fence) | Drift zone 971–1,348. |
| 1,348–1,498 | Ridge Street | straight east on z = −80 | 2–3 % | stone (the reservoir's brick parapet) | Wing gate kicker at s 1,466–1,484, right (south) half. |
| 1,498–1,791 | Reservoir Loop | R 45, 75° left; 29 m; R 45, 150° right round the basin; 29 m; R 45, 75° left. Bulges 95 m north. | −6.8 → +11.2 % | stone | The glide crosses the basin and lands at 1,815. |
| 1,791–2,192 | Ridge Street | straight east | 4.4 → 11.4 % | **none** | Kerbs, street trees and Painted Row on the left (s 1,873–1,950). Climbs to the top of Lantern Hill (88 m). |
| 2,192–2,590 | **Hydrangea Bends** | 28.5 m level, then hairpins left, right, left (each R 40 20° + R 18 140° + R 40 20°), 57 m legs, 38.7 m apart; then R 40 20° + R 20 70° right onto the Cable Drop | −8.6 % along the driven line | stone (low garden walls) | Drift zone 2,192–2,600. Flower beds between the legs. |
| 2,590–2,918 | **The Cable Drop** | straight north on x = 300 (yaw 180°) | −12.7 → −20 → −15 → −3 % | concrete (the race's striped blocks) | Crests at 2,681 and 2,791 (the crossings at z −300 and −410). Cable-car rails in the asphalt. Pelican Island dead ahead. |
| 2,918–3,012 | Plaza corner | R 60, 90° left (north → west) | −5.6 → −1.8 % | **none** | The cable-car turntable on the right. |
| 3,012–3,213 | Waterfront | straight west | 0 | none | Back to the line. |

**"No barrier" stretches:**
- the waterfront promenade (0–300 and 2,918–3,213): kerbs, bollards, palms and crowds;
- Ridge Street past Painted Row (1,791–2,192): kerbs, front steps, street trees and parked-car stand-ins set back at least 4 m beyond the corridor.

**Wing gate: the Old Reservoir**

| | Value |
|---|---|
| Kicker | s 1,466–1,484, right (south) lane. It starts 118 m after Lagoon Sweep ends, more than the AI's 110 m lane approach, so rivals don't move over mid-corner. |
| Lip | s 1,484, (−303.2, 55.5, −75.5) |
| Landing | s 1,815, (−77.9, 61.9, −80.0) |
| `wingGates` entry | `launch: [-304, -80], land: [-77.2, -80]` |
| Span, apex, dy | 225 m, 6.1 m, +6.4 m (it climbs slightly, with the ridge) |
| Road round | 330 m (1.46 × span) |
| Heading error, lip / landing | 1.2° / 1.2° |
| Glide yaw | +91.2° (east) |
| Clearance at u 0.25 / 0.5 / 0.75 | 4.6 / 33.8 / 4.1 m. At u 0.5 the line is 34 m above the pond (31 m) and 37 m above the basin floor. |
| Least clearance, u 0.05–0.3 | 1.4 m, over the park lawn before the rim |
| Ring | at u 0.5 |

*Why it's believable:* the Old Reservoir is a disused brick-lined basin on the ridge, now a park with a pond at the bottom. Ridge Street once ran straight across it on a causeway; the causeway is gone, and the street loops round the north rim. The race has built its kicker on the old street line where the loop leaves it. The glide flies the causeway's line across the basin.
- The rim's railing is broken for 18 m where the glide crosses (z −69 to −87, at x ≈ −241 and −151); a low brick coping, 0.5 m at most, closes the gap.
- No trees stand within 8.6 m of the glide's ground track.

**Ramps** (3)

| Ramp | s | Position (x, y, z) | Yaw | What it is |
|---|---|---|---|---|
| **Drawbridge Leap** (kicker) | 340 | (−300.1, 5.0, −605.0); lip 6.2 m | −90° | The same bascule as the sprint, crossed westbound. Lands at 480 (x −440), 8 m before the canal bridge. |
| Cable Drop crest 1 | 2,681 | (300.0, 43.7, −307.1) | 180° | The downhill edge of the crossing at z −300: −1 % → −19 %, vertical R 66 m. Take-off from 91 km/h. |
| Cable Drop crest 2 | 2,791 | (300.0, 24.8, −417.1) | 180° | The crossing at z −410: −1 % → −14 %, R 90 m. Take-off from 107 km/h. |

*Measured jumps* (test pilot, proposed pipeline):

| Crest | Puffin | Albatross |
|---|---|---|
| 2,681 | 38 m (1.1 s, 1.5 m high) | 56 m (1.5 s, 2.7 m high) |
| 2,791 | 50 m (1.3 s, 2.2 m high) | 68 m (1.6 s, 3.0 m high) |

Both land on the next straight block. No wall hits on the Cable Drop itself. On the current pipeline there are no jumps.

**Rings** (2)

| Ring | (x, y, z) | Yaw | Radius | Where |
|---|---|---|---|---|
| Reservoir ring | (−190.6, 64.8, −77.7) | 91.2° (1.592 rad) | 4 m | The gate line at u 0.5, over the middle of the pond |
| Drawbridge ring | (−370.1, 11.2, −605.0) | −90.0° (−1.571 rad) | 3.5 m | The Leap's flight at its middle; its bottom is 2.7 m above the road |

**Start and finish**
- **Grid:** 6 slots at x 46 / 56 / 66, z −602.8 and −607.2 (lateral ±2.2 m), y 5.0, facing west.
- **Start and finish line:** (40, 5.0, −605), yaw −90°.

The first spectacle comes 12 s after the start: the whole field over the drawbridge together. It is full width, so nobody has to change lanes for it.

**Key points** (proposed pipeline):

| s (m) | x | z | y | width (m) | grade | radius | barrier | note |
|---:|---:|---:|---:|---:|---:|---:|---|---|
| 0 | 40 | -605 | 5.0 | 11.5 | 0.0 % |  | none | waterfront |
| 100 | -60 | -605 | 5.0 | 11.5 | 0.0 % |  | none |  |
| 200 | -160 | -605 | 5.0 | 11.5 | 0.0 % |  | none |  |
| 300 | -260 | -605 | 5.0 | 11.5 | 0.0 % |  | guardrail |  |
| 400 | -360 | -605 | 5.0 | 11.5 | 0.0 % |  | guardrail |  |
| 500 | -460 | -605 | 5.0 | 11.5 | 0.0 % |  | guardrail | bridge |
| 600 | -560 | -605 | 5.0 | 11.5 | 0.0 % |  | stone |  |
| 640 | -600 | -605 | 5.0 | 12.4 | 0.0 % | 156 L | stone | marinaCorner |
| 700 | -655 | -583 | 5.0 | 13.2 | 0.0 % | 84 L | stone |  |
| 766 | -680 | -524 | 5.1 | 12.3 | 1.5 % | 181 L | stone | lagoonRise |
| 800 | -680 | -490 | 6.5 | 11.5 | 6.6 % |  | stone |  |
| 900 | -680 | -390 | 14.5 | 11.5 | 9.3 % |  | wood |  |
| 970 | -680 | -320 | 21.3 | 11.8 | 8.5 % | 641 L | wood | lagoonSweep |
| 1000 | -678 | -290 | 23.8 | 12.1 | 8.6 % | 237 L | wood |  |
| 1100 | -646 | -197 | 33.1 | 12.1 | 9.3 % | 244 L | wood |  |
| 1200 | -578 | -124 | 42.2 | 12.1 | 7.6 % | 225 L | wood |  |
| 1300 | -487 | -85 | 48.8 | 12.1 | 6.1 % | 276 L | wood |  |
| 1348 | -439 | -80 | 50.9 | 11.7 | 2.6 % | 679 L | stone | ridge |
| 1400 | -387 | -80 | 51.9 | 11.5 | 3.0 % |  | stone |  |
| 1498 | -289 | -80 | 54.7 | 13.2 | 2.0 % | 80 L | stone | reservoir |
| 1500 | -287 | -80 | 54.7 | 13.6 | 1.8 % | 63 L | stone |  |
| 1600 | -233 | -155 | 50.7 | 14.7 | -6.8 % | 42 R | stone |  |
| 1700 | -153 | -144 | 54.1 | 13.6 | 11.2 % | 63 R | stone |  |
| 1791 | -102 | -80 | 60.6 | 13.2 | 4.4 % | 80 L | stone | paintedRow |
| 1801 | -92 | -80 | 61.0 | 11.8 | 4.7 % |  | none |  |
| 1901 | 8 | -80 | 65.4 | 11.5 | 4.7 % |  | none |  |
| 2001 | 108 | -80 | 71.0 | 11.5 | 8.6 % |  | none |  |
| 2101 | 208 | -80 | 81.4 | 11.5 | 11.4 % |  | none |  |
| 2193 | 300 | -80 | 88.3 | 11.5 | 1.5 % |  | stone | hydrangea |
| 2201 | 308 | -80 | 88.3 | 11.5 | -0.1 % |  | stone |  |
| 2301 | 321 | -119 | 81.5 | 11.9 | -9.8 % | 1046 L | stone |  |
| 2401 | 252 | -151 | 72.9 | 17.4 | -8.6 % | 19 R | stone |  |
| 2501 | 349 | -164 | 64.3 | 17.4 | -8.8 % | 18 L | stone |  |
| 2591 | 300 | -217 | 56.4 | 15.0 | -12.7 % | 39 R | concrete | cableDrop |
| 2601 | 300 | -227 | 54.9 | 11.9 | -16.9 % |  | concrete |  |
| 2701 | 300 | -327 | 40.2 | 11.5 | -20.0 % |  | concrete |  |
| 2801 | 300 | -427 | 23.6 | 11.5 | -15.2 % |  | concrete |  |
| 2901 | 300 | -527 | 9.9 | 11.5 | -2.7 % |  | concrete |  |
| 2919 | 300 | -545 | 8.9 | 12.7 | -5.6 % | 113 L | none | plaza |
| 3001 | 252 | -604 | 5.2 | 13.7 | -1.8 % | 64 L | none |  |
| 3101 | 152 | -605 | 5.0 | 11.5 | 0.0 % |  | none |  |
| 3201 | 52 | -605 | 5.0 | 11.5 | 0.0 % |  | none |  |

**RouteDef:**

```ts
export const lantern = (): RouteDef => ({
  id: 'baycity-lantern', name: 'Lantern Hill Circuit', city: 'baycity', land: BAY_LAND,
  area: 'San Francisco: the waterfront, the Heights and Lantern Hill',
  theme: 'hills', closed: true,
  points: LANTERN_POINTS,           // 415 {x, z, y}: Appendix A
  width: 11.5, barrier: 'concrete', checkpointSpacing: 300, minY: 4.5,
  maxGrade: 0.2, heightWindow: 9,   // §6 request 1
  wingGates: [{ launch: [-304, -80], land: [-77.2, -80] }], // the Old Reservoir
  barrierZones: [
    { from: 0, to: 300, kind: 'none' },            // the promenade and the start crowd
    { from: 300, to: 520, kind: 'guardrail' },     // the drawbridge and the canal bridge
    { from: 520, to: 805.6, kind: 'stone' },       // the marina seawall
    { from: 805.6, to: 1347.6, kind: 'wood' },     // Lagoon Rise and Sweep: the park's rail fence
    { from: 1347.6, to: 1791.1, kind: 'stone' },   // round the Old Reservoir: its brick parapet
    { from: 1791.1, to: 2192.3, kind: 'none' },    // Ridge Street past Painted Row
    { from: 2192.3, to: 2590.4, kind: 'stone' },   // Hydrangea Bends' garden walls
    { from: 2590.4, to: 2918.2, kind: 'concrete' },// the Cable Drop: striped race blocks
    { from: 2918.2, to: 3222.4, kind: 'none' },    // the plaza and the promenade
  ],
  driftZones: [
    { from: 970.6, to: 1347.6, name: 'Lagoon Sweep' },
    { from: 2192.3, to: 2600.4, name: 'Hydrangea Bends' },
  ],
  ramps: [{ s: 340, kind: 'kicker' }, { s: 2681, kind: 'crest' }, { s: 2791, kind: 'crest' }],
  rings: [
    { x: -190.6, y: 64.8, z: -77.7, yaw: 1.592 },  // Reservoir ring
    { x: -370.1, y: 11.2, z: -605.0, yaw: -1.571 },// Drawbridge ring (r 3.5)
  ],
  setPieces: [
    { s: 340, kind: 'low' }, { s: 1484, kind: 'glide' }, { s: 2290, kind: 'crane' }, { s: 2681, kind: 'low' },
  ],
  lampZones: [
    { from: 0, to: 310, spacing: 30, side: 0 },     // promenade, stopping short of the Leap's flight
    { from: 500, to: 1460, spacing: 36, side: 0 },  // marina, Lagoon Rise and Sweep, Ridge Street
    { from: 1830, to: 2590, spacing: 25, side: 0 }, // Painted Row and Hydrangea Bends (ornamental)
    { from: 2590, to: 3213, spacing: 30, side: 0 }, // the Cable Drop, the plaza, the promenade
  ],
  dressedSpans: [
    { from: 329, to: 351, dress: 'slip-bascule' },
    { from: 487, to: 503, dress: 'canal-bascule' },
  ],
});
```

The reservoir loop (1,460–1,830) has no road lamps, because its first and last metres lie inside the glide band. At night it is a dark park between two lit streets.

### 2.3 Verification: these routes against the current ones

Every number comes from the scripts in Appendix C:
- `analyze.ts` (stats, geometry checks and race simulations), with the game's own `Track`, `Race`, `AIDriver` and car code, read-only;
- `current.ts` and `simcurrent.ts` for the five current routes;
- `simstats.ts` (each race 8 times) and `gate1.ts` (the first 15 s at gate 1).

**Route stats** (`trackstats.ts`; the same code for every row):

| Route | Type | Race (m) | Min radius (m) | Racing-line radius (m) | Max grade | Height (m) | Climb / fall (m) | Width (m) | Self-crossings | AI-profile time (s) | Avg (km/h) | Corners < 30 m |
|---|---|---:|---:|---:|---:|---|---|---|---:|---:|---:|---:|
| **baycity-fogline**, proposed | sprint | 3,690 | 43.3 | 38.2 | 13.3 % | 5–114 | 5 / 115 | 12.0–15.1 | 0 | 80.2 | 166 | 0 |
| **baycity-fogline**, current | sprint | 3,690 | 43.3 | 38.2 | 13.0 % | 5–114 | 5 / 115 | 12.0–15.1 | 0 | 80.2 | 166 | 0 |
| **baycity-lantern**, proposed | circuit | 3,213 | 17.9 | 11.1 | 20.0 % | 5–88 | 89 / 89 | 11.5–17.5 | 0 | 92.8 | 125 | 8 |
| **baycity-lantern**, current | circuit | 3,213 | 17.9 | 11.1 | 13.0 % | 5–88 | 89 / 89 | 11.5–17.5 | 0 | 92.8 | 125 | 8 |
| corniche (today) | sprint | 3,480 | 13.5 | 6.7 | 13.0 % | 35–81 | 35 / 66 | 13.5–19.5 | 0 | 105.0 | 119 | 6 |
| gull (today) | circuit | 2,244 | 15.8 | 10.3 | 13.0 % | 16–41 | 48 / 48 | 14.0–19.9 | 0 | 63.7 | 127 | 3 |
| porto (today) | circuit | 1,168 | 12.3 | 10.7 | 5.1 % | 3–7 | 5 / 5 | 13.2–18.7 | 0 | 37.7 | 112 | 4 |
| greywater (today) | sprint | 3,624 | 18.8 | 15.9 | 12.2 % | 90–173 | 123 / 137 | 12.5–18.4 | 0 | 93.5 | 140 | 10 |
| halvard (today) | sprint | 2,538 | 22.5 | 15.9 | 12.6 % | 242–417 | 199 / 32 | 13.0–18.9 | 0 | 93.5 | 98 | 20 |

**Tight corners on the circuit** (all in Hydrangea Bends): 2,249, 2,263, 2,375, 2,385, 2,393, 2,507 and 2,521 m at R 17.9–18.0, and 2,577 m at R 20.1. Three of today's routes go tighter: corniche (13.5), porto (12.3) and gull (15.8).

**Crests that can launch a car** (vertical radius under 400 m; take-off speed is √(gR)):

| Route | Crests |
|---|---|
| baycity-fogline, proposed | 8 m R 310 (198 km/h); 2,580 R 111 (119); 2,740 R 175 (149); 2,890 R 121 (124) |
| baycity-lantern, proposed | 1,564 R 236 (173); 1,725 R 233 (172); 2,193 R 366 (216); 2,223 R 263 (183); 2,293 R 389 (222); 2,591 R 162 (144); **2,681 R 66 (91)**; **2,791 R 90 (107)**; 2,903 R 182 (152) |
| baycity-lantern, current | 1,556 R 393; 2,219 R 392; 2,587 R 383 (none takes off below 221 km/h) |
| corniche | 858 R 344; 1,210 R 329; 2,340 R 132 (129 km/h) |
| greywater | 672 R 265; 1,514 R 329; 1,720 R 238; 2,432 R 285 |
| halvard | 484 R 135 (131 km/h); 692 R 138; 904 R 195; 1,796 R 244; 2,094 R 253; 2,444 R 194 |

**Steeper than 15 %** (proposed): only the Cable Drop, in stretches starting at 2,595, 2,687 and 2,801 m.

**Race simulations** (`simstats.ts`, 8 runs per route and car; the single runs of `analyze.ts` and `simcurrent.ts` fall within these ranges, give or take a second):
- Six cars. The game's `AIDriver` with the `PILOT` profile drives the player's car with a full wing; five rivals at skill 0.60–0.92.
- The AI has random elements (its line wobble, its drift flicks, the rivals' starting wing charge), so each route was run 8 times. The table gives the median and the range.
- "Hits" are wall impacts over 3 m/s, per run.
- The pilot won all 128 runs. The test pilot is far quicker than these rivals: in the `analyze.ts` runs of the bay routes they were 2.3–3.2 km in when it finished. The one exception was a rerun in which it missed the reservoir gate in traffic and finished third, 0.4 s behind (`out_v8_sim_rerun.txt`). Race pace is the gameplay branch's job.

| Route | Pipeline | Puffin (starter car) | Albatross (fastest car) |
|---|---|---|---|
| baycity-fogline | proposed | 85.5 s (85.5–85.5), 0 hits, both gates every run | 71.6 s (71.6–71.6), 0 hits, both gates |
| baycity-fogline | current | 84.5 s (84.5–84.6), 0 hits, both gates | 71.0 s (70.9–71.0), 0 hits, both gates |
| baycity-lantern | proposed | 98.8 s (98.3–99.5), one light hit in 1 run, the gate every run | 88.1 s (87.9–88.6), 4–5 hits a run, 1–2 of them over 8 m/s |
| baycity-lantern | current | 97.8 s (97.8–107.9): in 1 run it was baulked in traffic at the reservoir kicker and took the road | 87.4 s (86.7–88.1), 3 hits a run, 1–2 over 8 m/s |
| corniche (today) | current | 107.6 s (96.2–108.4), 0–1 hits; missed one of its 2 gates in 6 runs | 96.2 s (95.7–96.4), 3 hits, 1–3 over 8 m/s; missed a gate every run |
| halvard (today) | current | 93.7 s (93.1–94.4), 1 hit in 7 runs | 84.9 s (83.8–85.4), 1–2 hits, 0–2 over 8 m/s |
| greywater (today) | current | 98.1 s (97.2–98.8), 0 hits | 84.8 s (84.6–86.0), 1–3 hits, 0–1 over 8 m/s |
| gull (today) | current | 65.2 s (65.2–65.4), 0 hits | 56.8 s (56.7–56.9), 0–1 hits |

Top speeds (`analyze.ts`): 198 km/h (Puffin) and 287 km/h (Albatross) on the Fogline Run's bridge; 181 and 243 km/h on the circuit.

Where the Albatross hits on the circuit: hairpins 1 and 2 (12–13 m/s, lateral ±8.2 m), the turn onto the Cable Drop (6–8.5 m/s) and the plaza corner (6.8–8.4 m/s). They come from the AI speed profile, which reads only curvature and is blind to the 9 % fall into each hairpin; corniche shows the same. The starter car runs both routes clean. See §6, request 2.

**Gates and ramps in the race simulations:**
- **Wing gates.** In 63 of 64 bay-city runs (`simstats.ts`) the pilot glided every gate; the one miss is in the table above. Every glide in the `analyze.ts` runs landed clean (`glideEnd`: clean, not rescued).
- **Gate 1 from a standing start** (`gate1.ts`, `out_gate1.txt`): with the default 24 m/s the gate shut with "Too slow" 3.5 s into the race and reopened at 4.6 s, because a car from the back row is at 71 km/h when the speed check begins 70 m before the lip. Hence `minSpeed: 18` (§2.1).
- **The Drawbridge Leap.** The emulation stands it in as a wing gate (the real kicker needs the gameplay branch). Over two sets of eight runs (`out_v8_ramps.txt`, `out_v8_ramps_rerun.txt`), 14 glided off it clean. In one (Puffin, circuit, current pipeline) the pilot drove over it without gliding. In one (Albatross, circuit, current pipeline) the car took off at 204 km/h and was rescued: a 140 m flight is too short for the glide controller at that speed.
- In the same emulation the Albatross scraped the rail at 3,418–3,424 m (5.4–6.3 m/s) while moving to the stand-in's kicker lane. The real ramp is full width, so this goes away.

**§1.11 recipe checks**

| Check | Limit | Fogline Run | Lantern Hill | |
|---|---|---|---|---|
| Length | 2.2–3.7 km | 3.69 km | 3.21 km | ✓ |
| Gate spans | 120–230 m | 227, 227 | 225 | ✓ (greywater's 224 m is the precedent) |
| Road round | > 1.15 × span | 1.46, 1.46 | 1.46 | ✓ |
| Apex | ≤ 16 m | 10.4, 7.3 | 6.1 | ✓ |
| Descending glides | Road past the lip must fall at least as fast as the line | Gate 1 falls 19 m, but the gully drops away within 40 m of the lip (≥ 3.6 m clearance from u 0.05 to 0.3). Gate 2 falls 4 m over the Hollow. | Climbs 6 m | ✓ |
| Grades | ≤ 10 % | 13.3 % | 20.0 % (13.0 % on the current pipeline) | **Deviation**: see below |
| Unwanted bridges | none | Only the designed ones: 894–1,898, 3,306–3,322, 3,458–3,480 | Only 330–352 and 488–504 | ✓ |
| Landmark sight line | | The bridge is in sight for 3,470 of 3,726 m | The bridge is in sight for 2,750 of 3,211 m | ✓ |

**Corridor and terrain checks** (`analyze.ts`):
- No other stretch of the same route comes within the corridor's need plus 12 m.
- Road against the natural ground, off the bridges:
  - Fogline Run: at most 6.8 m of fill (the bridge's south abutment, s 1,898) and 6.7 m of cut (Fogline Bend into the headland, s 602).
  - Lantern Hill: at most 5.4 m of fill (the first hairpin, s 2,269) and 6.1 m of cut (Lagoon Sweep, s 1,026).
- Ravines:
  - The sprint's corridor (+4 m) touches only the shallow edge of Headland Gully's cut (weight 0.20, on the saddle at s 284), and the Hollow's at weight 0.00.
  - The circuit's corridor is clear of both.
- The Old Reservoir: the circuit's corridor (+4 m) stays outside the rim (the nearest point is at ellipse radius 1.07, s 1,745), and the centreline keeps at least 16.9 m from the rim.

**Deviations (justified)**
1. **Grades over 10 %.**
   - The brief asks for "thin, very steep streets with crests you can jump". The 10 % rule would make that city impossible.
   - Today's coast already runs 12.2–13.0 % on four routes. Fort Hill Steps (13.3 %) matches them.
   - The Cable Drop's 20 % is the city's identity. Real streets there reach about 30 %.
   - On the current pipeline the circuit still works: the Drop is held at 13 % and loses its jumps.
2. **Width 11.5 m on the circuit.** It is 1 m narrower than the narrowest road today (greywater, 12.5 m), because of "thin streets". It widens to 17.5 m in the hairpins. Fallback: `width: 12.5`. Nothing else changes, since every clearance was checked with the corridor's real width.
3. **Gate spans near the top of the range** (225–227 m). They are needed to clear the ravines' and the basin's full width.

---

## 3. Terrain and water

One pure function, `bayHeight(x, z)` in `scripts/bayRegion.ts` (pasted in full at the end of this section), gives the natural ground everywhere: before the roads carve it, finite and deterministic (a fixed-seed `Simplex` and knot tables). `bayBiome(x, z)` gives the biome.

### The shape of the land

**Two land masses and the water between them.**
- **The city** fills the south. Its shore runs:
  - along the north, at z −540 in the far west to −780 under the bridge, then a straight seawall at z −645 from x −880 to 1,200;
  - along the east, at x 1,200–1,320;
  - along the west: the ocean beach at x −2,800.
- **The north headlands** lie north of the strait. Their south shore runs from z −1,240 (x −3,000) to −1,600 (x −1,300) to −1,405 (x −430). Their east shore faces the bay, at x −430 to −180.
- **The water:** the strait between them (about 800 m across at the bridge) opens west to the Pacific. North of the city and east of the headlands lies the bay. The sea floor shelves from −6 m at the shore to −40 m.

**The city's hills** (absolute heights; the city floor is 4 m):

| Hill | Where | Height | Role |
|---|---|---|---|
| The Heights | a ridge along z ≈ −40, rising east from 26 m (x −1,150) to 88 m (x 330) | 26–88 m | Ridge Street runs along it at z −80: Lagoon Sweep climbs onto it, the reservoir sits in it, Painted Row lines it |
| Lantern Hill | summit (300, −20) | 88 m (the grid's top terrace; the smooth hill under it peaks at 92 m) | Hydrangea Bends wind down its north face. The Cable Drop's crossings step down it at 60, 44, 25 and 10 m. |
| Tower Hill | summit at (650, −330) | 70 m (the made ground of the piers flattens its east side) | The lookout tower, by the piers |
| Grand Hill | (380, 330) | about 93 m (stepped by the grid) | The hotels and the cable-car summit |
| The Twin Summits | (−360, 1,360) and (−120, 1,440) | about 259 m (at the mast) and 245 m | The southern skyline, with the mast |
| The bluff | x −1,900 to −950, north of the Heights | ~50 m | Sheer to the strait (the bridge lands on it). It falls east over 400 m to the marina flat at 5 m: that fall is Fort Hill, which the Steps run down. |
| Downtown and the waterfront | x > 700, and along the seawall | 6 m | Made ground |

**The north headlands** rise from the shore cliffs (30 m within 30 m of the water) to about 260 m, 1.4 km inland, in grassy folds with rocky knolls. The road shelf is kept free of knolls. A 14 m saddle behind Headland Gully's head carries the Gully Loop on the natural slope.

**The street grid: why the streets jump.**
- North–south streets run every 120 m (x = 300 + 120k; x = 300 is the Cable Drop). East–west streets run every 110 m (z = −80 + 110k; z = −80 is Ridge Street).
- Every crossing is a flat terrace 16 m across, at the hills' height there. Every block face between two terraces is a straight ramp. So downhill streets fall in steps, and each terrace's downhill edge is a crest.
- The grid applies in x −560 to 1,180, z −560 to 900, fading out over 60 m.
- Four holes keep their smooth slopes:
  - the crooked street's garden: x 236–364, z −192 to −72;
  - Reservoir Park: x −310 to −80, z −200 to −30;
  - Painted Row Park, whose lawn slopes south: x −60 to 150, z −60 to 40;
  - the top of Tower Hill: x 560–720, z −440 to −280.

**The ravines** (wing gates fly across them; the roads loop round their heads):

| Ravine | Line | Head | Mouth | Width |
|---|---|---|---|---|
| Headland Gully | x = −1,300 | z −2,000, floor 64 m | z −1,585 (the strait), −4 m | 48 m at the head to 144 m |
| The Hollow | x = −1,330 | z −455, floor 16 m | z −760 (the strait), −4 m | 48 to 150 m, wooded |

**The shores:**
- the waterfront's straight granite seawall: top 3.2 m, x −880 to 1,200;
- the marina's stone moles: top 3.2 m;
- the bluff's sheer face, stepping down under the bridge to the Brick Fort's terrace at 9.5 m (within 120 m of the bridge axis);
- the ocean beach and dunes, west of x −1,900;
- the headland cliffs.

### Water

| Water | Shape | Level | Notes |
|---|---|---|---|
| **The sea** (`seaLevel: 0`) | Everything below 0: the Pacific, the strait, the bay | 0 | The floor shelves −6 → −40 m. One sea plane, as on the coast. |
| Marina basin | x −910 to −430, z −805 to −645, inside two moles 14 m wide; the entrance at x −600 to −470 | 0 (floor −5) | Below the plane: no extra body |
| Canal | x −455 ± 8, z −645 to −548, into the Lagoon | 0 (floor −3.5) | Crossed by the canal bridge |
| Ferry slip | x −300 ± 11, z −645 to −578 | 0 (floor −3.5) | Crossed by the Drawbridge Leap |
| The Lagoon | ellipse (−470, −500), rx 82, rz 56 | 0 (floor −2.5) | The Rotunda stands on its west shore |
| **The Old Reservoir pond** | ellipse (−195.6, −80), rx 40, rz 31, at the bottom of a brick-lined basin (rim ellipse rx 45, rz 35; floor 28 m) | **31** | The only `WaterBody`: `{ id: 'reservoir', kind: 'pond', level: 31, ellipses: [{ x: -195.6, z: -80, rx: 40, rz: 31 }], colour: '#3e5c55', calm: 0.6 }`. The land is 28 m at its centre and above 31 m just outside it, so it passes the §1.10 test. |
| Pelican Island | ellipse (300, −1,460), rx 150, rz 92 | rises to 38 m | In the bay |

*Optional:* if the water shader can take a calm mask, the marina, canal, slip and Lagoon read better with the sea's waves at about 20 %.

### Bridges and tunnels

| Structure | Route s | Span | Deck | Under it | Dress |
|---|---|---|---|---|---|
| **The suspension bridge** | Fogline 857–1,897 | 1,040 m: side spans 170 m, main span 700 m between the towers at z −1,530 and −830 | 52.4 m at the anchorages, 56.0 m at mid-span (4 m camber). About 50 m of air over the strait. | The strait (−11 m at the towers, down to −40 m). The Brick Fort (top 23 m) under the south side span. | `suspension-bridge` (§4) |
| Slip drawbridge (the Leap) | Fogline 3,457–3,479; Lantern 329–351 | 22 m: two 11 m leaves, raised 9° for the race (tips 1.7 m up, 1 m apart) | 5.0 m | The slip (water) | `slip-bascule` |
| Canal bridge | Fogline 3,305–3,321; Lantern 487–503 | 16 m: one leaf, lowered | 5.0 m | The canal | `canal-bascule` |

**Tunnels: none.** The two tower portals are the route's tunnel moments (`setPieces` `tunnel` at 1,027; the south portal at 1,727 is the same shot):
- a 20 m passage between the legs;
- the portal beam's underside 22 m above the deck.

Keeping every road in the open keeps the city's look and saves the tunnel kit.

The pipeline flags bridges where the road stands more than 7 m above the ground. On these routes that happens only on the designed spans: 894–1,898 (the suspension bridge's first 37 m stand on the headland slope), 3,306–3,322 and 3,458–3,480 on the sprint, and 330–352 and 488–504 on the circuit. All are `dressedSpans`, so the pipeline draws no pillars there.

### `Land` (sketch)

```ts
// src/cities/baycity/land.ts
import { bayHeight, bayBiome, RESERVOIR, GRID_BOX, RAVINES, MARINA, CANAL, SLIP } from './region';
const POND = { x: RESERVOIR.x, z: RESERVOIR.z, rx: 40, rz: 31 };
const inPond = (x: number, z: number) => Math.hypot((x - POND.x) / POND.rx, (z - POND.z) / POND.rz) < 1;
const COVER: Record<string, number> = { water: 0, headland: 0.15, bluff: 0.85, beach: 0.05, park: 0.5, waterfront: 0.1, city: 0.12, downtown: 0.03, island: 0.1 };

export const BAY_LAND: Land = {
  height: bayHeight,
  biome: bayBiome,
  trees: (x, z) => COVER[bayBiome(x, z)] * (0.75 + 0.25 * sharedNoise(x * 0.01, z * 0.01)),
  noise: sharedNoise,
  seaLevel: 0,
  waters: [{ id: 'reservoir', kind: 'pond', level: 31, ellipses: [POND], colour: '#3e5c55', calm: 0.6 }],
  waterAt: (x, z) => (inPond(x, z) ? 31 : bayHeight(x, z) < 0 ? 0 : null),
  // the fine mesh where the ground has small, sharp shapes: the grid's 16 m terraces near the routes,
  // the reservoir's lining, the slip, canal and moles, the ravines' walls
  fine: (x0, z0, x1, z1) => overlapsGridNearRoutes(x0, z0, x1, z1) || overlapsAny(x0, z0, x1, z1, [RESERVOIR, MARINA, CANAL, SLIP, ...RAVINES]),
  // ground the biome table can't express: seawall and mole granite (#8c8f93), the reservoir's brick
  // lining (#8a4a3a, ellipse radius 0.86-1.0), beach sand (#d8c9a0, west of x -1900, below 6 m)
  paint: bayPaint,
};
```

### The height function (`scripts/bayRegion.ts`, complete)

Rename the absolute import paths to the repository's own when it moves into `src/cities/baycity/`.

```ts
// San Francisco (the bay city): one terrain function for the whole area.
// +x is east, +z is south, y is up, sea level y = 0 (the game's world convention).
// The bay is NORTH of the city (z smaller); the strait the bridge spans runs west to the Pacific.
// Pure TS (no three.js) so world checks and the layout scripts run in Node.

import { Simplex } from 'src/core/rng.ts';
import { clamp, lerp, smoothstep } from 'src/core/math.ts';

const noise = new Simplex(19370527); // the date the original bridge opened: any fixed seed will do

// ---------------------------------------------------------------- helpers

/** Monotone cubic (Fritsch-Carlson) through knots [x, y] (x ascending), clamped at both ends:
 *  smooth like a spline, never overshoots, so a profile table never grows bumps between knots. */
export function mono(k: readonly (readonly [number, number])[], x: number): number {
  const n = k.length;
  if (x <= k[0][0]) return k[0][1];
  if (x >= k[n - 1][0]) return k[n - 1][1];
  let i = 0;
  while (x > k[i + 1][0]) i++;
  const d = (j: number) => (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]);
  const tan = (j: number) => {
    if (j === 0) return d(0);
    if (j === n - 1) return d(n - 2);
    const a = d(j - 1), b = d(j);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b); // harmonic mean: monotone
  };
  const h = k[i + 1][0] - k[i][0], t = (x - k[i][0]) / h;
  const t2 = t * t, t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * k[i][1] + (t3 - 2 * t2 + t) * h * tan(i)
    + (-2 * t3 + 3 * t2) * k[i + 1][1] + (t3 - t2) * h * tan(i + 1);
}

/** Piecewise-linear lookup in a knot table (for shorelines). */
function plin(k: readonly (readonly [number, number])[], x: number): number {
  if (x <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (x <= k[i][0]) return lerp(k[i - 1][1], k[i][1], (x - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
}

/** Smooth maximum (polynomial, blend width k metres): hills merge without creases. */
function smax(a: number, b: number, k = 10) {
  const h = clamp(0.5 + (0.5 * (a - b)) / k, 0, 1);
  return lerp(b, a, h) + k * h * (1 - h) * 0.5;
}

// ---------------------------------------------------------------- water and shores

/** The city's north shore: z of the shoreline at x (the bay and the strait lie at smaller z).
 *  From the ocean beach in the west, round the bluff the bridge lands on, past the ravine mouth
 *  and the marina, then the straight seawall of the waterfront out to the north-east corner. */
export const CITY_SHORE: [number, number][] = [
  [-2800, -540], [-2300, -600], [-1960, -690], [-1760, -760], [-1680, -778], [-1600, -776],
  [-1480, -760], [-1330, -748], [-1200, -728], [-1060, -700], [-970, -672], [-920, -652],
  [-880, -645], [1200, -645],
];
/** The city's east shore: x of the shoreline at z (the east bay lies at larger x). */
export const CITY_EAST: [number, number][] = [[-645, 1200], [0, 1230], [800, 1270], [2400, 1320]];
/** The ocean beach: the city's west edge (the Pacific lies at smaller x). */
export const CITY_WEST_X = -2800;

/** The north headlands' south shore: z of the shoreline at x (the strait lies at larger z). */
export const HEAD_SHORE: [number, number][] = [
  [-3000, -1240], [-2500, -1330], [-2000, -1460], [-1760, -1546], [-1680, -1568], [-1600, -1580],
  [-1450, -1594], [-1300, -1602], [-1150, -1590], [-950, -1562], [-720, -1505], [-540, -1445], [-430, -1405],
];
/** The headlands' east shore: x of the shoreline at z (for z north of -1405, the bay lies east). */
export const HEAD_EAST: [number, number][] = [[-3000, -180], [-2200, -230], [-1800, -300], [-1405, -430]];

/** The wing-gate ravines: straight channels running north-south (along z) at x, from the head (the
 *  inland end, floor headY) to the mouth (at the shore, floor mouthY). Across, a flat floor and
 *  steep walls up to the rim at halfW (headHalfW at the head); the channel closes within 30 m
 *  behind its head. */
export interface Ravine { name: string; x: number; headZ: number; mouthZ: number; headY: number; mouthY: number; halfW: number; headHalfW: number }
export const RAVINES: Ravine[] = [
  // the Headland Gully: a fog-filled cleft down the headland's south face (WG1 glides across it)
  { name: 'Headland Gully', x: -1300, headZ: -2000, mouthZ: -1585, headY: 64, mouthY: -4, halfW: 72, headHalfW: 24 },
  // the Hollow: a wooded ravine in the bluff below the bridge (WG2 glides across it)
  { name: 'the Hollow', x: -1330, headZ: -455, mouthZ: -760, headY: 16, mouthY: -4, halfW: 75, headHalfW: 24 },
];

/** The island fortress in the bay, dead ahead from the top of the Cable Drop. */
export const ISLAND = { x: 300, z: -1460, rx: 150, rz: 92, top: 38 };

/** The marina: the bay inside two stone moles north of the waterfront (water, y < 0) and the canal
 *  that runs south from its east end under the waterfront's drawbridge into the Lagoon. */
export const MARINA = { x0: -910, x1: -430, z0: -805, z1: -645, entranceX0: -600, entranceX1: -470, moleW: 14, moleY: 3.2 };
export const CANAL = { x: -455, w: 16, z0: -645, z1: -548 };
export const LAGOON = { x: -470, z: -500, rx: 82, rz: 56 };
/** The ferry slip: a boat slip from the bay south under the waterfront at x = -300, spanned by the
 *  double-leaf drawbridge (the Drawbridge Leap, both routes). */
export const SLIP = { x: -300, w: 22, z0: -645, z1: -578 };
/** The Old Reservoir: a brick-lined basin on the ridge, now a park with a pond at the bottom. Ridge
 *  Street loops round its north side; the circuit's wing gate glides straight across it, along the
 *  street's old line (z = -80). Elliptical (long axis along the glide); the lined wall falls from
 *  the rim (e = 1) to the floor (e = 0.86). */
export const RESERVOIR = { x: -195.6, z: -80, rx: 45, rz: 35, floorY: 28, pondY: 31 };

/** Signed inland distance (m) for the city (positive on land). Axis-aligned distances to each shore,
 *  so it is exact on the straight seawalls and a fair approximation round the gentle curves. */
export function cityInland(x: number, z: number) {
  return Math.min(z - plin(CITY_SHORE, x), plin(CITY_EAST, z) - x, x - CITY_WEST_X);
}
/** Signed inland distance (m) for the north headlands. */
export function headInland(x: number, z: number) {
  const south = plin(HEAD_SHORE, x) - z;
  const east = z < -1405 ? plin(HEAD_EAST, z) - x : 1e9;
  return Math.min(south, east);
}

// ---------------------------------------------------------------- the city's hills

/** Lantern Hill: the crooked street's hill. Height above the city floor (4 m) by distance from its
 *  summit; the knots are the Cable Drop's intersections (r = 170, 280, 390, 500 m north). */
const LANTERN = { x: 300, z: -20, k: [[0, 88], [60, 84], [170, 56], [280, 40], [390, 21], [500, 6], [610, 0]] as [number, number][] };
/** Tower Hill: the lookout tower's hill by the piers. */
const TOWER_HILL = { x: 700, z: -330, k: [[0, 70], [50, 67], [130, 48], [200, 24], [260, 8], [320, 0]] as [number, number][] };
/** Grand Hill: the hotels and the cable-car summit, south of Lantern Hill. */
const GRAND_HILL = { x: 380, z: 330, k: [[0, 94], [100, 86], [250, 55], [400, 25], [560, 6], [700, 0]] as [number, number][] };
/** The Twin Summits on the southern skyline, with the radio mast. */
const SUMMITS = [
  { x: -360, z: 1360, k: [[0, 252], [140, 232], [420, 150], [800, 55], [1150, 0]] as [number, number][] },
  { x: -120, z: 1440, k: [[0, 238], [140, 220], [420, 140], [800, 50], [1150, 0]] as [number, number][] },
];
/** The Heights: the ridge Painted Row runs along, rising east from the bluff's woods to Lantern Hill.
 *  Absolute height along x on its crest line (z = -40), and the share of it kept at a distance from that line. */
const HEIGHTS_ALONG: [number, number][] = [[-1150, 26], [-950, 38], [-700, 46], [-420, 52], [-150, 60], [60, 69], [180, 79], [260, 86], [330, 88]];
const HEIGHTS_ACROSS: [number, number][] = [[0, 1], [60, 0.97], [150, 0.8], [300, 0.47], [450, 0.17], [600, 0]];
/** The bluff: the wooded plateau the bridge lands on (about 50 m), falling in the east to
 *  the marina flat over 400 m (Fort Hill, which the sprint's Steps run down). Absolute height by x
 *  measured from the plateau's east edge, on the bay side of the Heights (z < -80). */
const PLATEAU_SHAPE: [number, number][] = [[-900, 46], [-700, 50], [-500, 51], [-250, 50], [-80, 47], [0, 44], [80, 37], [180, 25], [300, 11], [380, 5], [420, 4]];
/** x of the plateau's east edge (where it starts to fall to the marina flat) at z: further east in
 *  the south, where the plateau meets the Heights. */
const plateauEdge = (z: number) => lerp(-1120, -800, smoothstep(-420, -250, z));
/** The Brick Fort: under the bridge's south side span the bluff steps down to an old brick fort on a
 *  terrace by the water. Height cap by inland distance from the shore (m), within 120 m of the
 *  bridge axis. */
export const BRIDGE_X = -1640;
const FORT_CAP: [number, number][] = [[0, 0], [5, 8], [45, 9.5], [70, 22], [112, 44], [140, 49]];

const hill = (h: { x: number; z: number; k: [number, number][] }, x: number, z: number) =>
  mono(h.k, Math.hypot(x - h.x, z - h.z));

/** Smooth max of two heights above the floor (both >= 0). The blend width shrinks with the lower
 *  of the two, so a hill's flat tail never lifts the floor (plain smax adds k/4 where two equal
 *  values meet). */
function smaxRel(a: number, b: number, k: number) {
  return smax(a, b, Math.min(k, 0.5 * Math.min(a, b)) + 1e-3);
}

/** The smooth hills before the street grid is laid over them: the city floor is 4 m. */
function cityHills(x: number, z: number) {
  const floor = 4;
  const heights = (mono(HEIGHTS_ALONG, x) - floor) * smoothstep(-1250, -1100, x) * (1 - smoothstep(330, 480, x));
  // the ridge narrows as it climbs onto Lantern Hill, so the hill's own north face (the Cable Drop's
  // terraces) stays Lantern Hill's
  let rel = Math.max(0, heights * mono(HEIGHTS_ACROSS, Math.abs(z + 40) * lerp(1, 1.6, smoothstep(0, 250, x))));
  rel = smaxRel(rel, hill(LANTERN, x, z), 14);
  rel = smaxRel(rel, hill(TOWER_HILL, x, z), 12);
  rel = smaxRel(rel, hill(GRAND_HILL, x, z), 16);
  for (const s of SUMMITS) rel = smaxRel(rel, hill(s, x, z), 30);
  // the bluff's plateau north of the Heights, highest by the bridge, sheer to the strait
  const plateau = Math.max(0, mono(PLATEAU_SHAPE, x - plateauEdge(z)) - floor) * (1 - smoothstep(-200, -80, z));
  rel = smaxRel(rel, plateau, 10);
  let h = floor + rel;
  // downtown and the waterfront are made ground: flat, a few metres above the bay
  const made = smoothstep(640, 820, x) * (1 - smoothstep(600, 900, z));
  h = lerp(h, 6 + 0.6 * noise.noise(x * 0.01, z * 0.01), made * 0.85);
  // rolling city to the south and west (keeps the far districts from reading as a table top)
  h += 6 * smoothstep(300, 900, z) * (noise.fbm(x * 0.0016, z * 0.0016, 3) * 0.5 + 0.5);
  return h;
}

// ---------------------------------------------------------------- the street grid

/** The street grid over the hills: north-south streets every 120 m in x (x = 300 is the Cable
 *  Drop), east-west streets every 110 m in z (z = -80 is Ridge Street, the top of the crooked
 *  street). Every intersection is a flat terrace at the hills' height there (16 m across); every
 *  block face between two terraces is a straight ramp. That is what makes the streets jump. */
export const GRID = { x0: 300, dx: 120, z0: -80, dz: 110, plateau: 16 };
/** Where the grid applies (it fades out over 60 m round this box): the old city east of the
 *  bluff, north of the Twin Summits. The crooked street's garden block and the parks keep their
 *  smooth slopes (GRID_HOLES). */
export const GRID_BOX = { x0: -560, x1: 1180, z0: -560, z1: 900 };
export const GRID_HOLES: { x0: number; x1: number; z0: number; z1: number }[] = [
  { x0: 236, x1: 364, z0: -192, z1: -72 }, // Hydrangea Bends: the crooked street's garden
  { x0: -310, x1: -80, z0: -200, z1: -30 }, // Reservoir Park: the Old Reservoir and the road's loop round it
  { x0: -60, x1: 150, z0: -60, z1: 40 }, // Painted Row Park (its lawn slopes to the south)
  { x0: 560, x1: 720, z0: -440, z1: -280 }, // the top of Tower Hill (the lookout's park)
];

function gridRamp(u: number, p: number) {
  // 0 on the first terrace, 1 on the next, a straight ramp between
  return clamp((u - p) / (1 - 2 * p), 0, 1);
}

/** Heights quantised to the street grid: bilinear between the four terraces round the block. */
function gridded(x: number, z: number) {
  const gx = (x - GRID.x0) / GRID.dx, gz = (z - GRID.z0) / GRID.dz;
  const ix = Math.floor(gx), iz = Math.floor(gz);
  const u = gridRamp(gx - ix, GRID.plateau / 2 / GRID.dx), v = gridRamp(gz - iz, GRID.plateau / 2 / GRID.dz);
  const node = (a: number, b: number) => cityHills(GRID.x0 + a * GRID.dx, GRID.z0 + b * GRID.dz);
  const h00 = node(ix, iz), h10 = node(ix + 1, iz), h01 = node(ix, iz + 1), h11 = node(ix + 1, iz + 1);
  return lerp(lerp(h00, h10, u), lerp(h01, h11, u), v);
}

function gridWeight(x: number, z: number) {
  const b = GRID_BOX;
  let w = smoothstep(b.x0 - 60, b.x0, x) * (1 - smoothstep(b.x1, b.x1 + 60, x)) * smoothstep(b.z0 - 60, b.z0, z) * (1 - smoothstep(b.z1, b.z1 + 60, z));
  for (const r of GRID_HOLES) {
    const inX = smoothstep(r.x0 - 12, r.x0, x) * (1 - smoothstep(r.x1, r.x1 + 12, x));
    const inZ = smoothstep(r.z0 - 12, r.z0, z) * (1 - smoothstep(r.z1, r.z1 + 12, z));
    w *= 1 - inX * inZ;
  }
  return w;
}

// ---------------------------------------------------------------- the headlands

/** Height of the north headlands by inland distance, west (by the bridge) and east (the start). */
const HEAD_WEST: [number, number][] = [[0, 0], [28, 30], [130, 51], [220, 58], [420, 98], [700, 178], [1000, 238], [1400, 262]];
const HEAD_EASTP: [number, number][] = [[0, 0], [30, 36], [150, 74], [372, 118], [600, 168], [900, 236], [1300, 268]];
const HEAD_TIP: [number, number][] = [[0, 0], [30, 26], [150, 58], [372, 96], [600, 136], [900, 186], [1300, 214]];

/** The saddle: depth (m), centred this far behind (north of) the gully head, flattened across the
 *  gully's line by squash, full depth within r0 m and gone by r1 m. */
export const SADDLE = { depth: 14, behind: 30, squash: 1.3, r0: 50, r1: 140 };
function headlands(x: number, z: number, d: number) {
  const a = mono(HEAD_WEST, d), b = mono(HEAD_EASTP, d), c = mono(HEAD_TIP, d);
  let h = lerp(a, b, smoothstep(-1640, -1000, x));
  h = lerp(h, c, smoothstep(-1000, -560, x));
  // grassy folds and rocky knolls, none of them near the road's shelf
  h += smoothstep(250, 700, d) * noise.ridge(x * 0.0022, z * 0.0022, 3) * 28;
  h += noise.fbm(x * 0.012, z * 0.012, 2) * 1.2;
  // a saddle behind the Headland Gully's head, where the road loops round it (the loop's legs stay on
  // the natural slope, so the road needs neither a deep cutting at the top nor a causeway on the legs)
  const g = RAVINES[0];
  const dg = Math.hypot(x - g.x, (z - (g.headZ - SADDLE.behind)) * SADDLE.squash);
  h -= SADDLE.depth * (1 - smoothstep(SADDLE.r0, SADDLE.r1, dg));
  return h;
}

// ---------------------------------------------------------------- the whole area

/** How much of the ravine cut applies at (x, z) (0..1), and the floor height there. */
export function ravineAt(r: Ravine, x: number, z: number) {
  const dir = Math.sign(r.mouthZ - r.headZ);
  const along = (z - r.headZ) * dir; // m from the head towards the mouth
  if (along < -30) return { w: 0, floor: 0 };
  const len = Math.abs(r.mouthZ - r.headZ);
  const t = clamp(along / len, 0, 1);
  const hw = lerp(r.headHalfW, r.halfW, smoothstep(0, 0.4, t));
  const across = Math.abs(x - r.x) / hw;
  if (across >= 1) return { w: 0, floor: 0 };
  // the channel closes 30 m behind its head and ends 40 m past its mouth (out in the water)
  const w = smoothstep(-30, 5, along) * (1 - smoothstep(len, len + 40, along)) * (1 - smoothstep(0.2, 1, across));
  return { w, floor: lerp(r.headY, r.mouthY, t) };
}

function ravineCut(h: number, x: number, z: number) {
  for (const r of RAVINES) {
    const { w, floor } = ravineAt(r, x, z);
    if (w > 0) h = lerp(h, Math.min(h, floor), w);
  }
  return h;
}

/** Natural terrain height at (x, z) (before road carving). */
export function bayHeight(x: number, z: number): number {
  const dC = cityInland(x, z);
  const dH = headInland(x, z);
  let h: number;
  if (dC > 0) {
    let land = cityHills(x, z);
    const w = gridWeight(x, z);
    if (w > 0) land = lerp(land, gridded(x, z), w);
    // shores: a stone seawall along the waterfront (east of the marina), the bluff's sheer face, beach
    // and dunes along the ocean in the west
    const seawall = smoothstep(-1000, -900, x);
    const bluff = smoothstep(-2200, -1900, x) * (1 - seawall);
    const wallEdge = smoothstep(0, 1.5, dC);
    const bluffEdge = 1 - Math.pow(1 - clamp(dC / 45, 0, 1), 2.4);
    const beach = smoothstep(0, 140, dC);
    const edge = seawall * wallEdge + bluff * bluffEdge + (1 - seawall - bluff) * beach;
    h = lerp(-3, land, edge);
    h = Math.max(h, seawall * wallEdge * 3.2 - (1 - wallEdge) * 6); // the wall's top stays at 3.2 m
    // the Brick Fort: the bluff steps down to the fort's terrace under the bridge's south side span
    const fort = 1 - smoothstep(70, 120, Math.abs(x - BRIDGE_X));
    if (fort > 0) h = lerp(h, Math.min(h, mono(FORT_CAP, dC)), fort);
  } else if (dH > 0) {
    h = headlands(x, z, dH);
  } else {
    h = -6 + Math.max(Math.max(dC, dH) * 0.12, -34); // the bay and the strait shelve to -40 m
  }
  h = ravineCut(h, x, z);
  // the marina: water inside its moles; the moles themselves; the canal; the lagoon
  const m = MARINA;
  if (x > m.x0 - 30 && x < m.x1 + 30 && z > m.z0 - 30 && z < m.z1 + 2) {
    const inBasin = x > m.x0 && x < m.x1 && z > m.z0 && z < m.z1;
    if (inBasin) h = Math.min(h, -5);
    const westMole = Math.abs(x - m.x0) < m.moleW / 2 && z > m.z0 - m.moleW / 2 && z < m.z1;
    const northMole = Math.abs(z - m.z0) < m.moleW / 2 && x > m.x0 - m.moleW / 2 && x < m.entranceX0;
    const eastMole = Math.abs(z - m.z0) < m.moleW / 2 && x > m.entranceX1 && x < m.x1 + m.moleW / 2;
    const eastSide = Math.abs(x - m.x1) < m.moleW / 2 && z > m.z0 && z < m.z1;
    if (westMole || northMole || eastMole || eastSide) h = m.moleY;
  }
  if (Math.abs(x - CANAL.x) < CANAL.w / 2 && z > CANAL.z0 - 2 && z < CANAL.z1) h = Math.min(h, -3.5);
  if (Math.abs(x - SLIP.x) < SLIP.w / 2 && z > SLIP.z0 - 2 && z < SLIP.z1) h = Math.min(h, -3.5);
  const re = Math.hypot((x - RESERVOIR.x) / RESERVOIR.rx, (z - RESERVOIR.z) / RESERVOIR.rz);
  if (re < 1) h = lerp(h, RESERVOIR.floorY, 1 - smoothstep(0.86, 1.0, re));
  const lg = Math.hypot((x - LAGOON.x) / LAGOON.rx, (z - LAGOON.z) / LAGOON.rz);
  if (lg < 1.15) h = lerp(h, -2.5, 1 - smoothstep(0.85, 1.0, lg));
  // the island fortress
  const ie = Math.hypot((x - ISLAND.x) / ISLAND.rx, (z - ISLAND.z) / ISLAND.rz);
  if (ie < 1.3) h = Math.max(h, lerp(-6, ISLAND.top, Math.pow(1 - smoothstep(0.2, 1.05, ie), 0.6)));
  return h;
}

/** Which kind of land this is: drives the ground colour and the scenery kits. */
export type BayBiome = 'water' | 'headland' | 'bluff' | 'beach' | 'waterfront' | 'city' | 'park' | 'downtown' | 'island';
export function bayBiome(x: number, z: number): BayBiome {
  if (bayHeight(x, z) < 0.3) return 'water';
  if (Math.hypot((x - ISLAND.x) / ISLAND.rx, (z - ISLAND.z) / ISLAND.rz) < 1.3) return 'island';
  if (headInland(x, z) > 0) return 'headland';
  const dC = cityInland(x, z);
  if (x < -1900) return dC < 160 ? 'beach' : 'park';
  if (x < -950 && z < -150) return 'bluff';
  if (dC < 45) return 'waterfront';
  if (x > 700 && z > -300) return 'downtown';
  for (const r of GRID_HOLES) if (x > r.x0 && x < r.x1 && z > r.z0 && z < r.z1) return 'park';
  return 'city';
}
```

---

## 4. Placement map

**Map:** `map-baycity.png`: north up, 5 m per pixel, 20 m contours.
- Red: the Fogline Run. Orange: the Lantern Hill Circuit.
- Dark grey: the bridge samples. Cyan: the glide lines.
- Labels at every landmark below.

The map covers x −1,800 to 1,500, z −2,150 to 1,500. The headlands, the strait, the bay and Pelican Island are in the top half; the city and the Twin Summits are in the bottom half.

### Landmarks

"s, side, distance" is the nearest point of a route: the side as the driver sees it, and the distance from the centreline to the landmark's centre (and to its near face).

**Checks:**
- Every entry passes check-world 1.9:
  - 4 m clear of the corridor;
  - 4.6 + 4 m from glide lines;
  - landmarks over 10 m tall at least 20 m from glide lines and ramp flights;
  - nothing in water except `ground: 'water'` items.
- The glide gap column is measured with `scripts/sites.ts`. For the fixed props, the gap is to the nearest glide line or ramp flight of either route.

| Landmark | Position (x, ground y, z) | Size | Relative to the road | Build | Checks |
|---|---|---|---|---|---|
| **Bridge: north tower** | (−1,640, −11, −1,530), on a pier in the strait, 44 m off the headland shore | Two tapering box legs, 6 × 5 m at the deck to 4 × 3.5 m at the top, centres 17 m either side of the axis, leaning in 1.2°. Tops at y 152 (98 m above the deck). A portal beam with a round-arched underside 22 m above the deck. Three diamond-lattice (X) panels between the legs above it. A circular "crown" ring joining the leg tops, with an aircraft lamp. Rust-red `#b5402c`, riveted panel lines. **An original design:** not the stepped Art Deco portals of the real bridge. | Fogline s 1,027: the road passes between the legs, their inner faces 14.5 m from the centreline | Merged landmarks; `ground: 'water'` pier | 446 m from the nearest glide |
| **Bridge: south tower** | (−1,640, −12, −830), 53 m off the city shore | As the north tower | Fogline s 1,727 | Merged | 363 m from glides |
| Anchorages | north (−1,640, 51, −1,700); south (−1,640, 45, −660) | Concrete housings 40 × 30 m, 14 m high, stepped, where the cables end. The deck passes over them. | Fogline s 857 and 1,897 | Merged | |
| Main cables and suspenders | Two cables at ±13.5 m: from the anchorages up to the tower tops, sagging to 12 m above the deck at mid-span. About 140 suspenders every 15 m on both sides. | Cable 0.9 m across; suspenders 0.25 m | Over the deck. The suspenders stand 0.9 m outside the corridor + 4 m line (12.6 m). | Cables in merged landmarks (tubes on a catenary, 128 × 8); suspenders one InstancedMesh | |
| Deck dress | Walkways from ±8.6 to ±15 m, an outer railing at ±15 m, lamp standards (`lampZones`) | 30 m deck | Fogline 857–1,897 | `dressedSpans` `suspension-bridge` | |
| **The Brick Fort** | (−1,640, 9, −750), on its terrace by the water | 80 × 50 m, 14 m: three tiers of brick casemates with arched openings, corner bastions, a flag mast. Under the south side span. | Fogline s 1,807, directly under the deck (top 23 m, 30 m below the road) | Merged | Under the road, not under a glide |
| **Pelican Island** | Lighthouse (240, 34, −1,460), 24 m (top 58); cellhouse (310, 38, −1,460), 90 × 25 m, 14 m; water tower (380, 26, −1,440), 30 m | A plain three-storey concrete block, a lighthouse, a water tower, ruins of a guardhouse, cypresses | 855 m or more from either route. Dead ahead down the Cable Drop. | Merged | |
| **The clock pier** | Clock tower (130, 3.2 pier deck, −655): 12 × 12 m, 62 m tall (top 65). Pier shed x 60–200, z −665 to −700, 12 m. Pier deck x 50–210, z −645 to −765. | A square brick tower with clock faces, an open belfry and a low pyramid cap. A long arched-window shed on a timber pier. | Lantern s 3,123: right, 50 m (behind the grid). Fogline: 172 m past the finish line, left, 50 m. | Merged; pier, shed and tower `ground: 'water'` | |
| Cable-car turntable | (300, 4, −632), between the waterfront road and the seawall | A 12 m timber turntable with a parked cable car (8.5 × 2.5 × 3.5 m, cream and maroon, open benches) | Lantern s 2,977: right, 46 m. The Cable Drop's rails run straight on to it across the plaza. | Merged; the car is a small separate mesh | |
| **Painted Row** | Seven Victorians, x −20 to 57 (11 m each), fronts at z −92.4, backs at z −112 | Three storeys, 13 m to the gable tips. Bay windows, steep gables, porch steps. Seven colourways: lavender, mint, butter, rose, sky, cream, sage, all with white trim. | Lantern s 1,873–1,950: left. Fronts 12.4 m from the centreline (the corridor + 4 m is 12.35 m). | Merged (one house mesh, seven tints) | 58 m from the reservoir glide's landing |
| Rotunda | (−605, 13, −470), on the Lagoon's west shore | An open colonnade ring 40 m across under a dome to 38 m, in warm sandstone | Lantern s 820: left, 75 m (Lagoon Rise) | Merged | 193 m from glides |
| **The Old Reservoir** | Rim ellipse (−195.6, −80), rx 45, rz 35. Brick wall down to a 28 m floor; pond at 31 m (rx 40, rz 31). Gatehouse (−195, 58.5, −40). | A brick lining (the terrain's `paint`) and a low coping. The gatehouse is 6 × 6 m, 8 m tall, brick with a slate roof. | Lantern 1,498–1,791 loops round the north rim (centreline at least 16.9 m from the rim). The gatehouse is on the right, 82 m from s 1,755. | Terrain, paint, merged | Gatehouse 34 m from the glide, under 10 m tall. Railing gap under the glide (§2.2). |
| Lantern Hill's lantern | (300, 88.4, −20), the hilltop garden | A 14 m cast-iron lantern column on a stone base: the hill's name | Lantern s 2,193: right, 60 m | Merged | |
| Tower Hill lookout | (650, 70.5, −330), the summit park | A round stone tower 12 m across, 48 m tall, with a lantern room. Generic, not a copy of any real tower. | Lantern: 377 m or more | Merged | |
| Grand Hill hotels | (380, 93, 330) | Two blocks, 40 × 25 m, 45 m and 60 m tall, mansard roofs | Lantern: 413 m or more | Merged | |
| Twin Summits mast | (−360, 259, 1,360) | One square lattice mast, 110 m, red and white bands, three aircraft lights. **Not** the three-legged form of the real one. | 1.4 km or more from both routes | Merged (low triangle count) | |
| Downtown | x 760–1,150, z −300 to 300 | About 30 towers, 40–180 m: boxes with set-backs and a window atlas. No pyramid or other famous silhouette. | 600 m or more from the circuit, behind Lantern Hill and Tower Hill | Merged; boxes far away | |
| **Drawbridge Leap** | The slip, x −311 to −289. Operator houses NE (−282, 5, −622) and SW (−318, 7, −588). | Two 11 m steel leaves raised 9°, with counterweight housings below the deck. The houses are 6 × 6 m, 7 m tall, brick. | Both routes. The houses stand 17 m from the centreline (faces 14 m). | Merged | 14 m from the flight line; under 10 m tall |
| Canal bridge | x −463 to −447 | A single 16 m leaf, lowered, with a small counterweight frame | Both routes | Merged | |
| Marina | Basin x −910 to −430, z −805 to −645 | Two stone moles. About 60 moored sailing boats (masts 9–14 m), `ground: 'water'`. A small yacht club on the west mole. | Right of the circuit at s 520–640; left of the sprint at 3,056–3,287. The nearest boats are 60 m from the road. | Boats: InstancedMesh, 2 hulls | |
| Headland viewpoint | (−1,100, 117.5, −1,957) | A stone terrace, 30 × 12 m, with a low wall and coin telescopes | Fogline s 0–60: right, 17 m | Merged | 87 m from the gate 1 line |

**Route-relative rows** (`kit.props.wants`, the existing `placeWant` solver):
- **Victorian rows**, 2 variants, the `rowhouse` look:
  - both sides of the Cable Drop (2,590–2,918), stepping down the terraces;
  - Fort Hill Steps (2,600–3,050);
  - Ridge Street east of Painted Row (1,960–2,190).

  They stand parallel to the road, at least 4 m beyond the corridor. Along the two Cable Drop crests (±60 m) they keep 16 m from the centreline, so a car that lands wide still lands on the street.
- **Lamp posts:** `lampZones`, colour `#ffc48a`.
- **Cable-car rails:** two rails and a slot inlaid in the asphalt of the Cable Drop (2,590–2,918), then across the plaza to the turntable. One thin strip mesh.
- **Bollards and kerbs** on every `none` stretch.
- **Flower beds** between the legs of Hydrangea Bends: `scrub` tinted hydrangea blue and pink.
- **Start and finish dress:** bunting, the shared gantry.

### Scenery kit (six kinds, as on the coast)

| Kind | Look | Where | Radius (m) |
|---|---|---|---|
| `cypress` | A wind-sculpted, flat-topped crown leaning east, dark blue-green, on a twisted trunk. In groups. | Headlands, the bluff's edge, Pelican Island, parks; as street trees at scale 0.6 | 3.2 |
| `eucalyptus` | Tall (25–35 m), narrow grey-green crown on a peeling pale trunk | The bluff woods, the Hollow, park edges | 2.6 |
| `rowhouse` | A Victorian rowhouse: 2–3 storeys, 7.5 × 18 m, a bay window, a gable or flat cornice. Per-instance pastel colour with white trim. A stone plinth that steps with the slope. | The `city` biome, both sides of streets, the front facing the street | 4.0 |
| `block` | A plain flat-roofed stucco or brick block, 2–6 storeys (stretch). Downtown: 10–40 storeys, with the window atlas. | The city away from roads; downtown | 6.0 |
| `scrub` | Low coastal scrub and grass tussocks. Per-instance tint: dry gold, sage, or flowering (hydrangea blue and pink in the garden) | Headlands, dunes, Pelican Island, Hydrangea Bends' beds, park borders | 1.4 |
| `palm` | A Canary-style palm: a thick trunk and a round crown of fronds | The waterfront promenade (two rows), the plaza, the Lagoon's edge | 2.4 |

**TV camera blockers:**

| Kind | Bands |
|---|---|
| `cypress` | `[[0.5, 0, 3], [3.2, 3, 10]]` |
| `eucalyptus` | `[[0.4, 0, 12], [2.6, 12, 32]]` |
| `rowhouse` | `[[4, 0, 13]]` |
| `block` | `[[6, 0, 15]]` |
| `palm` | `[[0.4, 0, 9], [2.4, 9, 12]]` |
| `scrub` | none |

**Rows face their streets.** The `city` grid is axis-aligned, so every `rowhouse` and `block` takes a yaw that is a multiple of 90°, facing the nearer of the grid lines x = 300 + 120k and z = −80 + 110k. This is framework request 5 (`pick` returns `yaw`). The fallback: the kind's art snaps the yaw itself from (x, z).

**Biomes** (`bayBiome`):

| Biome | Where | Ground (base / alt) | Plants |
|---|---|---|---|
| `headland` | North of the strait | dry grass `#a89a5c` / sage `#7d8a5a` | scrub 0.75, cypress 0.25 (groups on the folds). Nothing within 8.6 m of gate 1's ground track. |
| `bluff` | x −1,900 to −950, z < −150 | eucalyptus litter `#5e5a45` / moss `#4f5d3a` | eucalyptus 0.6, cypress 0.4, dense, including the Hollow's walls. Nothing within 8.6 m of gate 2's ground track. |
| `beach` | West of x −1,900, within 160 m of the sea | sand `#d8c9a0` / dune grass `#b8b27a` | scrub 1.0, sparse |
| `park` | The far west, and the four grid holes | lawn `#6f8f4a` / `#7f9c55` | cypress 0.35, eucalyptus 0.25, palm 0.1, scrub 0.3. Reservoir Park keeps its flight lane clear. |
| `waterfront` | Within 45 m of the shore | paving `#a8a29a` / `#bab3a8` | palm 0.8, scrub 0.2 |
| `city` | The grid | street grey `#8e8b86` / gardens `#6f7f52` | rowhouse 0.65, block 0.2, cypress 0.1, scrub 0.05 |
| `downtown` | x > 700, z > −300 | paving `#9a978f` / `#8a8780` | block 1.0, tall |
| `island` | Pelican Island | rock `#857d6e` / dry grass `#a3955e` | scrub 0.8, cypress 0.2 |

The rock is grey-brown sandstone, `#7d7466`.

### Crowds (start, finish and gates)

All crowds stand outside the corridor + 4 m and at least 8.6 m from glide lines.

| Where | Route s | Side and distance | About |
|---|---|---|---|
| Headland viewpoint (sprint start) | Fogline 0–60 | right 14–25 m on the terrace; left 13–18 m on the grass bank | 120 |
| Finish promenade (sprint finish); the same place is the circuit's start and finish (x −80 to 100) | Fogline 3,640–3,790; Lantern 3,150–3,213 and 0–80 | both sides, 13–20 m | 200 |
| Headland Gully (gate 1) | Fogline 80–120 | left, 20–30 m, on the grass bank by the kicker, looking west across the gully | 60 |
| The Hollow (gate 2) | Fogline 2,530–2,560 | right, 15–25 m, on the bank south of the road at the landing | 50 |
| The Old Reservoir (gate) | Lantern: the lawn beyond the south rim, x −230 to −160, z −38 to −28 | by the gatehouse, behind a railing, 39–49 m from the glide line | 80 |
| The Drawbridge Leap | both routes, the promenades either side of the slip | 15–25 m, behind the guardrail, both banks | 120 |

### Sight lines

**In sight from the driver's eye** (terrain-only ray tests, `features.ts`; metres of each route):

| Target | Fogline Run (3,726 m) | Lantern Hill Circuit (3,211 m) |
|---|---|---|
| Bridge, north tower top | 3,470 (0–2,610; 2,860–3,720) | 2,751 (0–740; 1,200–3,211) |
| Bridge, south tower top | 3,390 | 2,761 |
| Pelican Island lighthouse | 2,740 (800–2,600; 2,850–3,720) | 2,701 (0–720; 1,230–3,211) |
| Lantern Hill's lantern | 3,290 | 2,671 |
| Tower Hill lookout | 3,250 | 2,681 |
| Twin Summits mast | 3,540 | 2,511 |

**Framed views** (bearing from the road heading, + right; elevation; distance; `scripts/first30.ts`). With the chase camera's 60° vertical field at 16:9, the frame spans ±46°.

| Where | What the frame holds |
|---|---|
| Fogline grid (s 36) | North tower at −38° (the left edge), 3.3° up, 670 m. The Pacific horizon and the low sun ahead. The fog-filled strait on the left. |
| Fogline Bend exit (s 745) | **Both towers dead ahead** (0°): the north one 280 m away, 17° up; the south one 980 m away. |
| Onto the deck (s 857) | The north tower 0°, 30° up, 170 m away |
| Mid-span (s 1,377) | Both towers 350 m away, ahead and behind, 15° up. Pelican Island at −98°. The mast at −27°, on the city's skyline. |
| Lantern grid (s 0) | The south tower at +8° and the north tower at +29°, over the bluff, 1.7–1.9 km away. Pelican Island at +103°. The clock tower behind. |
| Ridge Street (s 1,348) | Lantern Hill's lantern at +4°, 740 m away. Downtown dead ahead, 1.4 km away. |
| Top of the Cable Drop (s 2,590) | **Pelican Island at 0°**, 1.24 km away, at eye level. The clock tower at −19°. The bridge towers at −53° and −70°. |

### The horizon in every direction

| Direction | What fills it |
|---|---|
| North | The bay, then the headlands (to 260 m, 1.4 km inland). Behind them, the backdrop: `{ kind: 'ridge', x: -2600, z: -9500, height: 780, radius: 6000, profile: 1.4, haze: [0.9, 0.45], segments: [48, 96] }`, a broad coastal mountain with no snow. From the headland start, the headland's own slopes fill the right of the frame. |
| West | The Pacific to a flat horizon, the fog bank rolling in through the strait, and the sun on golden and sunset events. The headlands' coast runs on west-north-west. |
| East | The bay, Pelican Island, downtown's towers (x 760–1,150), and the East Bay hills: a low blue-grey band in the sky's horizon (1.5–2.5° high, about 12 km away), drawn by the sky, not as geometry. |
| South | The city's hills stepping up: the Heights, Lantern Hill, Grand Hill's hotels, and the Twin Summits (259 m) with the mast |

### The fog (the city's one new effect)

- **The bank:** instanced soft horizontal sheets of noise, 300 × 120 m each, at y 30–42 m.
  - Mostly over the strait west of the bridge (x < −1,300). Thinning tongues pour under the deck into the bay, north of z −700, so they stay 60 m or more off the waterfront.
  - A few vertical billows stand at the bank's leading edge.
  - Wisps (2–3 small sheets) fill the Hollow and the mouth of Headland Gully.
- **Rolling in:** the sheets drift east at 1–3 m/s. Coverage grows through each event's time sweep, from about 40 % to 100 %.
- **The road never enters it.** The lowest road near it is the deck at 52 m. The waterfront at 5 m lies south of it, under open sky.
- **Cost:** sheets fade to zero within 80 m of the camera, so the car never fills the screen with them.
  - Low: off. Medium: 12 sheets. High: 24. Ultra: 32.
  - One draw call.

### Budget (Medium; draws counted main pass + shadow pass)

| Item | Build | Draws |
|---|---|---|
| Landmarks (bridge towers, anchorages, cables, deck dress, the fort, the island, the clock pier, the turntable, Painted Row, the Rotunda, the gatehouse, the lantern, the lookout, the hotels, the mast, the bascules, the viewpoint) | One merged mesh per material (painted steel, brick and stone, stucco) | 2 + 2 |
| Downtown towers | One merged mesh with a 512² window atlas | 1 + 1 |
| Suspenders (about 140) | InstancedMesh | 1 + 1 |
| Victorian rows (route wants, 2 variants) | InstancedMesh | 2 + 2 |
| Marina boats (about 60) | InstancedMesh, 2 hulls | 1 + 1 (off on Low) |
| Fog sheets | Instanced soft quads | 1 (off on Low) |
| Cable-car rails | One strip mesh | 1 |
| Scenery, six kinds | As the coast | Same as the coast |
| **The city's extras** | | **About 17**, against Japan's about 18 |

**Triangles in view:**

| Item | Triangles |
|---|---|
| The bridge | about 12 k |
| Victorian rows and Painted Row (two LODs: about 400 near, 60 far) | about 25–30 k |
| Downtown | about 3 k |
| Boats | about 6 k |
| **Total** | **about 50 k** |

These replace the coast's quays, billboards and town stand-ins, which the framework removes.

**Low preset:** no boats, no fog sheets, one rowhouse variant, and scenery at 0.45 density.

**Size:** everything is procedural. The canvas atlases (Victorian façades 1,024 × 512, downtown windows 512², bridge panels 256²) are drawn at load, after the first frame. Nothing is downloaded.

---

## 5. The first 30 s a judge sees in the first race

The city's first event is the Fogline Run at golden hour, so the first 30 s end on the bridge above the fog.

**The event** (the career fields belong to feat/gp-career):

```ts
{
  id: 'baycity-above-the-fog', name: 'Above the Fog', type: 'sprint', route: 'baycity-fogline', laps: 1,
  sweep: { from: 17.8, to: 18.9, weather: clear(0.2), sunYaw: 0, baseCloud: 0.2 },
  // classes, rivals, pace, targets, reward, blurb: the career's
}
```

**The sun** (`tod.ts` with `sunYaw: 0`; the sky follows the leader's distance):

| Moment | Hour | Sun (compass bearing, elevation) | Where the driver sees it |
|---|---|---|---|
| The grid | 17.8 | 252°, 17° | Ahead and 18° left of the road, in the frame: it backlights the north tower and the fog bank |
| 30 s, on the bridge | about 18.1 | 256°, 13° | 76° right, low across the deck: the car's right flank, the railings and the suspenders lit gold |
| The finish | 18.9 | 267°, 3° | Behind the car on the eastbound waterfront: the finish crowd and the clock tower lit face-on, long shadows ahead |

The sweep runs from just before the 17.9 h palette key (orange horizon) to the 18.9 h key (deep orange), so the whole race is golden hour.

**Before the lights.**
- **The title shot** (`rig.hero`, no city override needed). The player's car is in the back row on the right (north) lane, so the camera stands ahead of it on that side and looks back east-south-east (compass 70–124° as it swings). Over the car's roof: the bay, Pelican Island (1.4 km, just below the horizon line), downtown and Lantern Hill across the water. The low sun is behind the camera, so the car and the city are lit gold. The terrace crowd fills the left of the frame.
- **Drive.** The camera swings round the car's right side into the chase view (1.2 s); the countdown holds the cars for 3.2 s.
- **The grid in the chase view.**
  - Five rivals ahead in two lanes. The road drops west at 7 % toward the Pacific's flat horizon, with the sun 18° left of the road.
  - The north tower stands at the left edge of the frame: 37° left, 680 m away, its top 3° above the eye, rising out of the fog over the strait.
  - Crowds on both sides with no barrier: the viewpoint terrace on the right, the grass bank on the left.
  - Gate 1's timber kicker on the left lane, 80 m ahead, its signal lit.

**The first 30 s** (the test pilot in the starter car, proposed pipeline, `out_v8_timeline.txt`; time from the green light; bearings from `out_first30.txt`, + right):

| Time | Where (s, m) | Speed | What the judge sees |
|---|---|---|---|
| 0–5 s | 14–80, Headland Road | 0 → 101 km/h | Down the headland at 7–9 %, the field spreading over both lanes. The judge moves left into the kicker lane. |
| 6.1 s | 112, gate 1's lip | 116 km/h | The kicker lifts the car and the wing opens. The road swings away right round the gully head, and the rivals go with it (see below). |
| 6–13 s | the glide | 116 km/h | Straight west over Headland Gully: 55 m of air under the car. The gully's walls fall away on the left to the strait and its fog. The Pacific and the sun are ahead. |
| 9.5 s | mid-glide | | The Gully ring, the city's first. |
| 13.0 s | 444, touchdown | 116 km/h | A clean landing. Under the 7 Dec rules it pays a boost. The north tower is now 62° left, 8° up. |
| 16.2–22 s | 555–745, Fogline Bend | 126 → 111 km/h | R 110 left, the first drift zone. The view swings left across the strait and the bridge slides into the windscreen. At the exit (about 22 s) **both towers stand dead ahead**, the near one 280 m away and 17° up, the far one 980 m away. |
| 22–24.7 s | 745–857, the north approach | → 158 km/h | Straight south between stone parapets, falling 9 % toward the deck. The boost from the bend goes here. |
| 24.7 s | 857, onto the deck | 158 km/h | The deck is 52 m above the water and the fog sheets 10–20 m below the railings. The main cables climb either side to the tower top, 30° up. |
| 28.4 s | 1,027, the north tower | 173 km/h | **"Above the Fog."** Through the portal: the legs 17 m either side, the portal beam 22 m overhead. |
| 30 s | 1,106, the main span | 178 km/h | The south tower dead ahead, 620 m away, 9° up. Pelican Island 90° left over the fog tongues in the bay. The suspenders flick past on both sides, and the low sun on the right lights the car's flank. |

The same seconds in the replay: the `glide` camera follows the car across the gully (s 112), then the `tunnel` camera looks back through the north tower's portal as the leader comes through (s 1,027).

**What the rivals do at gate 1** (today's rules, `gate1.ts`):
- **On Normal,** a rival may only take a gate when it is 250 m or more behind the player. So all five take the road round the gully head: 332 m against the glide's 227 m. The judge starts last and lands in the lead. At 15 s the pilot was 186–204 m ahead of every rival.
- **On Hard,** one rival glides first, 1.1 s ahead of the judge, and lands ahead.
- The 7 Dec rules ("rivals use everything") change this, and the gameplay branch decides. For this gate the Hard behaviour is the better picture on every difficulty: a rival in the air ahead shows what a gate does before the judge reaches it, and the field stays in sight. See §6, request 11.

**If the pipeline knobs are refused,** these 30 s hardly change: the first 1,100 m never pass 9.6 %, and the whole run is 1 s quicker (84.5 s).

**On Low** the fog sheets are off, so the deck crosses open water. The haze and distance fog still soften the strait. See §6, risk 4.

---

## 6. Framework requests and risks

### Requests

Each has a fallback, so nothing here blocks the build.

| # | Request | Why | Fallback |
|---|---|---|---|
| 1 | **`maxGrade` and `heightWindow` on `RouteDef`** (defaults 0.13 and 24 m, so every existing route is unchanged). `Track.computeHeights` reads them: a two-line change (Appendix C). | The steep streets: the Cable Drop's 20 % and its crests. With a 24 m window the crossings melt into the ramps. | Leave them out. Both routes drive on today's pipeline (§2.3): the Drop is held at 13 % and loses its jumps. Fogline Run hardly changes. |
| 2 | **A grade-aware AI speed profile.** Today `Track` plans braking at a flat 9.5 m/s² from curvature alone. On a fall, plan with 9.5 − g × the fall (8.7 m/s² on the hairpin legs). | The fastest car hits the wall at 12–13 m/s in hairpins 1 and 2, each at the foot of a 57 m leg falling 8.6 %. Corniche shows the same. | The starter car runs clean already. Otherwise ease the hairpins to R 20 (they are 18 m) or widen the circuit to 12.5 m. |
| 3 | **Kicker ramps with their own geometry.** `RampSite` gains `lane: 'full' \| 'left' \| 'right'`, `len` (11 m), `lip` (1.7 m, so 9°) and `dress` (`'slip-bascule'`). The flight must land on level road at any take-off speed up to 290 km/h. | The Drawbridge Leap is both leaves of a raised bascule across the whole road. At 204 km/h the wing-gate stand-in was rescued: 140 m is too short for the glide controller at that speed. | Each Leap has at least 300 m of level road past its lip (588 m on the sprint, 300 m to Marina Corner on the circuit), so a longer ballistic flight is safe. Without the ramp kind, drop the Leap: both routes still have their gates and crests. |
| 4 | **Judge a landing against the road's grade,** not against level: pitch error = car pitch − road pitch. | The Cable Drop's crest jumps land on 15–20 % falls, and Fort Hill Steps' on 12.6–13.1 % (`landgrades.ts`). A level-ground rule would call every one of those landings bad. | `maxGrade: 0.16` (the Drop then falls at most 16 %), or no crest ramps on the circuit. |
| 5 | **`SceneryKit.pick` may return `yaw`.** | Victorian rows and downtown blocks must face their street. | The art snaps each house to the nearer of the grid's two axes (0° and 90°). Only Fort Hill's diagonal block (yaw 104°) looks a little off. |
| 6 | **A road tint per span** (`roadTint: [{ from, to, colour }]`). | Hydrangea Bends in brick red (about `#8e4a3c`), as crooked flower streets are. | Plain asphalt. The flower beds between the legs carry the look. |
| 7 | **`none` barriers stay visual only:** the collision wall stays, as today. | The viewpoint, Ridge Street past Painted Row, the plaza and the promenades have kerbs, bollards and crowds instead of rails. | None needed: that is how the game works now. |
| 8 | **`startWing` only while gates need a charge.** | Gate 1 is 76 m after the line, so the wing must be charged from the start. Under the 7 Dec rules (gates and ramps launch for free) the field can go. | Keep `startWing: 1`. |
| 9 | **Optional calm water:** a calm mask on the sea plane for the marina, the canal and the ferry slip. | Boats sit in flat water behind the breakwater. | The bay's chop everywhere. The Lagoon and the Old Reservoir are `pond` bodies, already calm. |
| 10 | **The East Bay hills as a band in the sky:** a low blue-grey silhouette in the east, 1.5–2.5° high (about 12 km away). | Looking east over the bay the horizon must not be empty sea. | Make `backdrop` a list and add a second `ridge` about 11 km east (x 11,000, z −1,500, height about 420 m, radius about 7,000 m): one more draw call. Or leave the east to open water and haze. |
| 11 | **One rival takes gate 1 ahead of the player on every difficulty.** Today a rival may only glide when 250 m behind the player on Normal; Hard already sends one through first. | The judge's first gate: a rival in the air 1 s ahead shows what a gate does, and the field stays in sight. On Normal today the judge lands in the lead, 190 m clear, 15 s into the race. | Leave it: the judge still gets the glide and the ring. |
| 12 | **Keep `WingGateDef.minSpeed` in the new gate and ramp rules.** | Gate 1 asks 65 km/h because its lip is 98 m from the back of the grid (§2.1). With the default it shuts with "Too slow" 3.5 s into the race. | Without it, gate 1 flashes "Too slow" from 3.5 to 4.6 s and then opens; the glide still happens at 6.1 s. |
| 13 | **A test that the bridge has no name.** It checks the city's routes, events, radio lines, UI strings and photo names for the real bridge's name, in any case and spacing. | The brief: the bridge stays unnamed. | A manual check before each release. |

### Risks

| # | Risk | What was measured | Fallback |
|---|---|---|---|
| 1 | **Hairpins and the AI.** Hydrangea Bends' R 18 hairpins at the foot of 9 % falls. | The fastest car hits the wall in 8 of 8 runs (1–2 hits over 8 m/s). The starter car is clean in 7 of 8, with one light hit. | Request 2; or R 20 hairpins; or `width: 12.5` (with Painted Row moved, risk 8). |
| 2 | **20 % with jumps.** The Drop's crests launch any car faster than 91 and 107 km/h; the starter car takes them at 111 and 136 km/h. | 38–68 m flights, 1.5–3.0 m high, landing on the next block, with no wall hits on the Drop. | `maxGrade: 0.16`, or today's pipeline (13 %, no jumps). |
| 3 | **The bridge's 1,040 m straight:** 20 s flat out (24.7 to 45 s). | 158 → 196 km/h; nothing to steer. | It is the set piece: the two portals, the cables sweeping down to 12 m above the deck and up again, the fog below, the sun through the suspenders, and the boost from Fogline Bend. The replay's `tunnel` and `crane` shots are placed on it. If playtests find it dull, give it the radio's big line and the best replay cameras. Don't add a curve: the straight is what lines the towers up. |
| 4 | **The fog.** Soft sheets are overdraw. On Low they are off, and "Above the Fog" crosses plain water. | Medium 12 sheets, one draw call. They fade within 80 m of the camera, so the car never fills the screen with them. | If Low has headroom, keep 6 large sheets west of the bridge: still one draw call. Otherwise the haze and distance fog carry the strait. |
| 5 | **Bunching at the two first spectacles.** Gate 1's lip is 98 m from the back of the grid. On the circuit all six cars reach the full-width Leap together at 12 s, land 140 m on, and cross the 16 m canal bridge 8 m later. | On Normal today only the player glides gate 1. The emulation checked only the player's car on the Leap. | Gate 1: one rival at a time (request 11). Leap: if landings collide in playtests, stagger the rivals' take-off speeds; the road beyond is level and straight for 300 m. |
| 6 | **Gate 1's head start.** On Normal today the judge goes from last to first in 13 s. | 186–204 m clear of every rival at 15 s. | Request 11, and the career's rubber-banding. |
| 7 | **The emulation.** The height knobs run in a copy of `Track` (`trackBay.ts`). The ramps were stood in as wing gates. The AI is random. | Single runs vary by up to 10 s when a gate is missed in traffic, so every race was run 8 times. | Re-run `analyze.ts`, `simstats.ts` and check-world on the real build. |
| 8 | **Painted Row's fronts are tight with a wider road.** At width 11.5 the fronts (z −92.4) clear the check-world line (12.35 m from the centreline) by 5 cm. | | With `width: 12.5`, move the fronts to z ≤ −92.9. |
| 9 | **Thin clearances under the glides near their ends.** | 1.3 m (the Hollow), 1.4 m (the reservoir lawn) and 3.6 m (Headland Gully) of least clearance between u 0.05 and 0.3. Near the touchdowns the natural ground is within 0.5–0.6 m of the line before the road carves it. | Nothing may stand there (check-world's glide band). If the art adds ground cover, lower the land by 1 m along the glide's ground track. |
| 10 | **The budget.** About 17 extra draw calls and 50 k triangles on Medium (§4), against Japan's about 18. | Not measured in the game. | Low drops the boats, the fog and one rowhouse variant. Downtown is one merged mesh and can go to its far LOD only. |

---

## Appendix A: control points

Generated from `routes.json`. The designed heights (`y`) go into the pipeline, which smooths them (§2). The Fogline Run's points end at the road end (s 3,756); the run-off is `runoff`. The circuit's last point joins its first.

```ts
// Fogline Run (baycity-fogline): 361 control points [x, z, y], metres. The same as routes.json.
const FOGLINE_XZY: [number, number, number][] = [
  [-1080, -1940, 114.6], [-1095.7, -1940, 113.9], [-1111.4, -1940, 112.7], [-1127.1, -1940, 111.6], [-1142.7, -1940, 110.5], [-1158.4, -1940, 109.4], [-1174.1, -1940, 108.2], [-1189.8, -1940, 106.8],
  [-1205.5, -1940, 105.8], [-1209.4, -1940.2, 105.7], [-1213.3, -1940.7, 105.5], [-1217.1, -1941.5, 105.4], [-1220.9, -1942.7, 105.3], [-1224.5, -1944.2, 105.2], [-1228, -1946, 105], [-1231.3, -1948.1, 104.9],
  [-1234.4, -1950.5, 104.7], [-1237.3, -1953.2, 104.6], [-1240, -1956.1, 104.4], [-1242.4, -1959.2, 104.3], [-1244.5, -1962.5, 104.1], [-1246.3, -1966, 104], [-1247.8, -1969.6, 103.9], [-1249, -1973.4, 103.7],
  [-1250.8, -1980.4, 103.4], [-1252.7, -1987.4, 103], [-1254.6, -1994.4, 102.6], [-1256.5, -2001.4, 102.3], [-1257.7, -2005.2, 102.1], [-1259.3, -2009, 102], [-1261.2, -2012.6, 101.8], [-1263.4, -2016, 101.7],
  [-1265.9, -2019.2, 101.6], [-1268.7, -2022.1, 101.4], [-1271.7, -2024.8, 101.3], [-1275, -2027.2, 101.1], [-1278.5, -2029.3, 100.9], [-1282.2, -2031.1, 100.7], [-1286, -2032.5, 100.6], [-1289.9, -2033.6, 100.4],
  [-1293.9, -2034.3, 100.2], [-1297.9, -2034.7, 100], [-1302, -2034.7, 99.8], [-1306, -2034.3, 99.5], [-1310, -2033.6, 99.3], [-1313.9, -2032.5, 99], [-1317.7, -2031.1, 98.8], [-1321.4, -2029.3, 98.5],
  [-1324.9, -2027.2, 98.2], [-1328.1, -2024.8, 97.9], [-1331.2, -2022.1, 97.7], [-1334, -2019.2, 97.4], [-1336.5, -2016, 97.2], [-1338.7, -2012.6, 96.9], [-1340.6, -2009, 96.7], [-1342.2, -2005.2, 96.5],
  [-1343.4, -2001.4, 96.2], [-1345.3, -1994.4, 95.6], [-1347.2, -1987.4, 95], [-1349, -1980.4, 94.4], [-1350.9, -1973.4, 93.8], [-1352.1, -1969.6, 93.6], [-1353.6, -1966, 93.3], [-1355.4, -1962.5, 93.1],
  [-1357.5, -1959.2, 92.9], [-1359.9, -1956.1, 92.6], [-1362.6, -1953.2, 92.4], [-1365.5, -1950.5, 92.1], [-1368.6, -1948.1, 91.9], [-1371.9, -1946, 91.6], [-1375.4, -1944.2, 91.4], [-1379, -1942.7, 91.2],
  [-1382.7, -1941.5, 91], [-1386.6, -1940.7, 90.8], [-1390.5, -1940.2, 90.6], [-1394.4, -1940, 90.5], [-1409.4, -1940, 89.4], [-1424.5, -1940, 88], [-1439.6, -1940, 86.9], [-1454.7, -1940, 85.7],
  [-1469.7, -1940, 84.6], [-1484.8, -1940, 83.4], [-1499.9, -1940, 82.3], [-1514.9, -1940, 80.9], [-1530, -1940, 79.6], [-1537.8, -1939.7, 79.1], [-1545.7, -1938.9, 78.4], [-1553.4, -1937.5, 77.8],
  [-1561, -1935.5, 77.1], [-1568.4, -1933.1, 76.4], [-1575.7, -1930.1, 75.6], [-1582.7, -1926.5, 74.9], [-1589.5, -1922.5, 74.2], [-1595.9, -1918.1, 73.5], [-1602, -1913.1, 72.7], [-1607.8, -1907.8, 72],
  [-1613.1, -1902, 71.3], [-1618.1, -1895.9, 70.5], [-1622.5, -1889.5, 69.8], [-1626.5, -1882.7, 69.1], [-1630.1, -1875.7, 68.4], [-1633.1, -1868.4, 67.6], [-1635.5, -1861, 66.9], [-1637.5, -1853.4, 66.2],
  [-1638.9, -1845.7, 65.6], [-1639.7, -1837.8, 64.9], [-1640, -1830, 64.2], [-1640, -1815.6, 62.6], [-1640, -1801.1, 60.9], [-1640, -1786.7, 59.3], [-1640, -1772.2, 57.8], [-1640, -1757.8, 56.4],
  [-1640, -1743.3, 55.2], [-1640, -1728.9, 54.1], [-1640, -1714.4, 53.1], [-1640, -1700, 52.4], [-1640, -1680, 52.3], [-1640, -1660, 52.6], [-1640, -1640, 52.9], [-1640, -1620, 53.1],
  [-1640, -1600, 53.4], [-1640, -1580, 53.6], [-1640, -1560, 53.9], [-1640, -1540, 54.1], [-1640, -1520, 54.3], [-1640, -1500, 54.5], [-1640, -1480, 54.7], [-1640, -1460, 54.8],
  [-1640, -1440, 55], [-1640, -1420, 55.1], [-1640, -1400, 55.3], [-1640, -1380, 55.4], [-1640, -1360, 55.5], [-1640, -1340, 55.6], [-1640, -1320, 55.7], [-1640, -1300, 55.8],
  [-1640, -1280, 55.9], [-1640, -1260, 55.9], [-1640, -1240, 55.9], [-1640, -1220, 56], [-1640, -1200, 56], [-1640, -1180, 56], [-1640, -1160, 56], [-1640, -1140, 56],
  [-1640, -1120, 55.9], [-1640, -1100, 55.9], [-1640, -1080, 55.9], [-1640, -1060, 55.8], [-1640, -1040, 55.7], [-1640, -1020, 55.6], [-1640, -1000, 55.5], [-1640, -980, 55.4],
  [-1640, -960, 55.3], [-1640, -940, 55.1], [-1640, -920, 55], [-1640, -900, 54.8], [-1640, -880, 54.7], [-1640, -860, 54.5], [-1640, -840, 54.3], [-1640, -820, 54.1],
  [-1640, -800, 53.9], [-1640, -780, 53.6], [-1640, -760, 53.4], [-1640, -740, 53.1], [-1640, -720, 52.9], [-1640, -700, 52.6], [-1640, -680, 52.3], [-1640, -660, 52.1],
  [-1640, -650, 52], [-1640, -640, 51.8], [-1640, -630, 51.4], [-1640, -620, 50.9], [-1640, -610, 50.4], [-1639.7, -602.2, 50], [-1638.9, -594.3, 49.6], [-1637.5, -586.6, 49.4],
  [-1635.5, -579, 49.2], [-1633.1, -571.6, 49.1], [-1630.1, -564.3, 49], [-1626.5, -557.3, 49], [-1622.5, -550.5, 49], [-1618.1, -544.1, 49], [-1613.1, -538, 49], [-1607.8, -532.2, 49],
  [-1602, -526.9, 49], [-1595.9, -521.9, 49], [-1589.5, -517.5, 49.1], [-1582.7, -513.5, 49.1], [-1575.7, -509.9, 49.2], [-1568.4, -506.9, 49.4], [-1561, -504.5, 49.5], [-1553.4, -502.5, 49.7],
  [-1545.7, -501.1, 49.8], [-1537.8, -500.3, 50], [-1530, -500, 50.2], [-1514.9, -500, 50.5], [-1499.9, -500, 50.6], [-1484.8, -500, 50.6], [-1469.7, -500, 50.6], [-1454.6, -500, 50.5],
  [-1439.6, -500, 50.4], [-1424.5, -500, 50.3], [-1420.6, -499.8, 50.3], [-1416.7, -499.3, 50.3], [-1412.9, -498.5, 50.3], [-1409.1, -497.3, 50.2], [-1405.5, -495.8, 50.2], [-1402, -494, 50.2],
  [-1398.7, -491.9, 50.2], [-1395.6, -489.5, 50.2], [-1392.7, -486.8, 50.2], [-1390, -483.9, 50.2], [-1387.6, -480.8, 50.1], [-1385.5, -477.5, 50.1], [-1383.7, -474, 50.1], [-1382.2, -470.4, 50.1],
  [-1381, -466.6, 50.1], [-1379.2, -459.6, 50.1], [-1377.3, -452.6, 50], [-1375.4, -445.6, 50], [-1373.5, -438.6, 50], [-1372.3, -434.8, 50], [-1370.7, -431, 50], [-1368.8, -427.4, 50],
  [-1366.6, -424, 49.9], [-1364.1, -420.8, 49.9], [-1361.3, -417.9, 49.9], [-1358.3, -415.2, 49.9], [-1355, -412.8, 49.9], [-1351.5, -410.7, 49.8], [-1347.8, -408.9, 49.8], [-1344, -407.5, 49.8],
  [-1340.1, -406.4, 49.7], [-1336.1, -405.7, 49.7], [-1332.1, -405.3, 49.6], [-1328, -405.3, 49.6], [-1324, -405.7, 49.5], [-1320, -406.4, 49.5], [-1316.1, -407.5, 49.4], [-1312.3, -408.9, 49.4],
  [-1308.6, -410.7, 49.3], [-1305.1, -412.8, 49.3], [-1301.9, -415.2, 49.2], [-1298.8, -417.9, 49.2], [-1296, -420.8, 49.2], [-1293.5, -424, 49.1], [-1291.3, -427.4, 49.1], [-1289.4, -431, 49],
  [-1287.8, -434.8, 49], [-1286.6, -438.6, 49], [-1284.7, -445.6, 48.9], [-1282.8, -452.6, 48.8], [-1281, -459.6, 48.8], [-1279.1, -466.6, 48.7], [-1277.9, -470.4, 48.6], [-1276.4, -474, 48.6],
  [-1274.6, -477.5, 48.6], [-1272.5, -480.8, 48.5], [-1270.1, -483.9, 48.5], [-1267.4, -486.8, 48.4], [-1264.5, -489.5, 48.4], [-1261.4, -491.9, 48.3], [-1258.1, -494, 48.2], [-1254.6, -495.8, 48.2],
  [-1251, -497.3, 48.1], [-1247.3, -498.5, 48.1], [-1243.4, -499.3, 48], [-1239.5, -499.8, 47.9], [-1235.6, -500, 47.8], [-1225.6, -500, 47.6], [-1215.6, -500, 47.3], [-1205.6, -500, 47.1],
  [-1195.6, -500, 46.9], [-1187.2, -500.1, 46.6], [-1178.9, -500.5, 46.9], [-1170.5, -501.1, 46.2], [-1162.2, -501.9, 45.2], [-1153.9, -502.9, 44.1], [-1145.6, -504.2, 43.1], [-1137.4, -505.7, 42],
  [-1129.2, -507.5, 40.9], [-1121, -509.4, 39.9], [-1106.4, -513.2, 37.9], [-1091.8, -516.9, 36], [-1077.2, -520.7, 34.1], [-1062.7, -524.4, 32.9], [-1048.1, -528.2, 32.9], [-1033.5, -531.9, 32.9],
  [-1018.9, -535.6, 32.2], [-1004.3, -539.4, 30.3], [-989.7, -543.1, 28.4], [-975.1, -546.9, 26.5], [-960.5, -550.6, 24.5], [-946, -554.4, 22.6], [-931.4, -558.1, 20.7], [-916.8, -561.9, 19],
  [-902.2, -565.6, 19], [-887.6, -569.4, 19], [-873, -573.1, 18.8], [-858.4, -576.8, 16.9], [-843.8, -580.6, 15], [-829.2, -584.3, 13], [-814.7, -588.1, 11.1], [-800.1, -591.8, 9.2],
  [-785.5, -595.6, 7.3], [-777.3, -597.5, 6.2], [-769.1, -599.3, 5.2], [-760.9, -600.8, 5], [-752.6, -602.1, 5], [-744.3, -603.1, 5], [-736, -603.9, 5], [-727.6, -604.5, 5],
  [-719.3, -604.9, 5], [-710.9, -605, 5], [-696, -605, 5], [-681.1, -605, 5], [-666.1, -605, 5], [-651.2, -605, 5], [-636.3, -605, 5], [-621.4, -605, 5],
  [-606.5, -605, 5], [-591.6, -605, 5], [-576.7, -605, 5], [-561.8, -605, 5], [-546.8, -605, 5], [-531.9, -605, 5], [-517, -605, 5], [-502.1, -605, 5],
  [-487.2, -605, 5], [-472.3, -605, 5], [-457.4, -605, 5], [-442.5, -605, 5], [-427.5, -605, 5], [-412.6, -605, 5], [-397.7, -605, 5], [-382.8, -605, 5],
  [-367.9, -605, 5], [-353, -605, 5], [-338.1, -605, 5], [-323.2, -605, 5], [-308.2, -605, 5], [-293.3, -605, 5], [-278.4, -605, 5], [-263.5, -605, 5],
  [-248.6, -605, 5], [-233.7, -605, 5], [-218.8, -605, 5], [-203.9, -605, 5], [-188.9, -605, 5], [-174, -605, 5], [-159.1, -605, 5], [-144.2, -605, 5],
  [-129.3, -605, 5], [-114.4, -605, 5], [-99.5, -605, 5], [-84.6, -605, 5], [-69.6, -605, 5], [-54.7, -605, 5], [-39.8, -605, 5], [-24.9, -605, 5],
  [-10, -605, 5],
];
export const FOGLINE_POINTS = FOGLINE_XZY.map(([x, z, y]) => ({ x, z, y }));

// Lantern Hill Circuit (baycity-lantern): 415 control points [x, z, y], metres. The same as routes.json.
const LANTERN_XZY: [number, number, number][] = [
  [40, -605, 5], [20, -605, 5], [0, -605, 5], [-20, -605, 5], [-40, -605, 5], [-60, -605, 5], [-80, -605, 5], [-100, -605, 5],
  [-120, -605, 5], [-140, -605, 5], [-160, -605, 5], [-180, -605, 5], [-200, -605, 5], [-220, -605, 5], [-240, -605, 5], [-260, -605, 5],
  [-280, -605, 5], [-300, -605, 5], [-320, -605, 5], [-340, -605, 5], [-360, -605, 5], [-380, -605, 5], [-400, -605, 5], [-420, -605, 5],
  [-440, -605, 5], [-460, -605, 5], [-480, -605, 5], [-500, -605, 5], [-520, -605, 5], [-540, -605, 5], [-560, -605, 5], [-580, -605, 5],
  [-600, -605, 5], [-606, -604.8, 5], [-611.9, -604.1, 5], [-617.8, -603, 5], [-623.6, -601.4, 5], [-629.2, -599.5, 5], [-634.7, -597.1, 5], [-640, -594.3, 5],
  [-645.1, -591.1, 5], [-649.9, -587.5, 5], [-654.4, -583.6, 5], [-658.6, -579.4, 5], [-662.5, -574.9, 5], [-666.1, -570.1, 5], [-669.3, -565, 5], [-672.1, -559.7, 5],
  [-674.5, -554.2, 5], [-676.4, -548.6, 5], [-678, -542.8, 5], [-679.1, -536.9, 5], [-679.8, -531, 5.1], [-680, -525, 5.1], [-680, -510.4, 5.5], [-680, -495.7, 6.2],
  [-680, -481.1, 7.2], [-680, -466.4, 8.3], [-680, -451.8, 9.5], [-680, -437.1, 10.6], [-680, -422.5, 11.8], [-680, -407.9, 13], [-680, -393.2, 14.2], [-680, -378.6, 15.6],
  [-680, -363.9, 16.9], [-680, -349.3, 18.4], [-680, -334.6, 20], [-680, -320, 21.4], [-679.9, -312, 22], [-679.5, -304, 22.7], [-678.8, -296, 23.3], [-677.9, -288, 24],
  [-676.7, -280.1, 24.7], [-675.2, -272.2, 25.5], [-673.5, -264.4, 26.2], [-671.5, -256.6, 27], [-669.2, -248.9, 27.7], [-666.7, -241.3, 28.5], [-664, -233.7, 29.2], [-661, -226.3, 30],
  [-657.7, -219, 30.7], [-654.2, -211.8, 31.5], [-650.5, -204.7, 32.2], [-646.5, -197.7, 33], [-642.3, -190.9, 33.7], [-637.9, -184.2, 34.5], [-633.2, -177.6, 35.2], [-628.4, -171.3, 36],
  [-623.3, -165, 36.7], [-618, -159, 37.5], [-612.5, -153.2, 38.2], [-606.8, -147.5, 39], [-601, -142, 39.7], [-595, -136.7, 40.4], [-588.7, -131.6, 41.1], [-582.4, -126.8, 41.8],
  [-575.8, -122.1, 42.4], [-569.1, -117.7, 43], [-562.3, -113.5, 43.5], [-555.3, -109.5, 44.1], [-548.2, -105.8, 44.6], [-541, -102.3, 45.1], [-533.7, -99, 45.6], [-526.3, -96, 46.2],
  [-518.7, -93.3, 46.7], [-511.1, -90.8, 47.2], [-503.4, -88.5, 47.7], [-495.6, -86.5, 48.2], [-487.8, -84.8, 48.8], [-479.9, -83.3, 49.2], [-472, -82.1, 49.7], [-464, -81.2, 50.1],
  [-456, -80.5, 50.3], [-448, -80.1, 50.6], [-440, -80, 50.9], [-427.5, -80, 51.1], [-415, -80, 51.2], [-402.5, -80, 51.5], [-390, -80, 51.8], [-377.5, -80, 52.2],
  [-365, -80, 52.6], [-352.5, -80, 53], [-340, -80, 53.4], [-327.5, -80, 53.7], [-315, -80, 54], [-302.5, -80, 54.4], [-290, -80, 54.7], [-286.1, -80.2, 54.8],
  [-282.2, -80.7, 54.8], [-278.4, -81.5, 54.9], [-274.7, -82.7, 55], [-271, -84.2, 55], [-267.5, -86, 55.1], [-264.2, -88.1, 55.1], [-261.1, -90.5, 55.1], [-258.2, -93.2, 55.1],
  [-255.6, -96.1, 55], [-253.2, -99.2, 55], [-251.1, -102.5, 54.9], [-249.3, -106, 54.8], [-247.8, -109.6, 54.7], [-246.6, -113.4, 54.5], [-244.7, -120.4, 54.1], [-242.8, -127.4, 53.4],
  [-240.9, -134.4, 52.6], [-239.1, -141.4, 51.9], [-237.8, -145.2, 51.6], [-236.3, -149, 51.2], [-234.4, -152.6, 50.9], [-232.2, -156, 50.6], [-229.6, -159.2, 50.4], [-226.8, -162.1, 50.1],
  [-223.8, -164.8, 49.9], [-220.5, -167.2, 49.7], [-217, -169.3, 49.5], [-213.4, -171.1, 49.4], [-209.6, -172.5, 49.3], [-205.7, -173.6, 49.3], [-201.7, -174.3, 49.3], [-197.6, -174.7, 49.4],
  [-193.6, -174.7, 49.5], [-189.5, -174.3, 49.7], [-185.5, -173.6, 49.9], [-181.6, -172.5, 50.1], [-177.8, -171.1, 50.4], [-174.2, -169.3, 50.7], [-170.7, -167.2, 51.1], [-167.4, -164.8, 51.4],
  [-164.4, -162.1, 51.9], [-161.6, -159.2, 52.3], [-159.1, -156, 52.7], [-156.8, -152.6, 53.1], [-154.9, -149, 53.5], [-153.4, -145.2, 54], [-152.1, -141.4, 54.4], [-150.3, -134.4, 55.3],
  [-148.4, -127.4, 56.3], [-146.5, -120.4, 57.2], [-144.6, -113.4, 57.8], [-143.5, -109.6, 58.1], [-142, -106, 58.3], [-140.1, -102.5, 58.5], [-138, -99.2, 58.8], [-135.6, -96.1, 58.9],
  [-133, -93.2, 59.2], [-130.1, -90.5, 59.4], [-127, -88.1, 59.6], [-123.7, -86, 59.7], [-120.2, -84.2, 59.9], [-116.6, -82.7, 60.1], [-112.8, -81.5, 60.2], [-109, -80.7, 60.3],
  [-105.1, -80.2, 60.4], [-101.2, -80, 60.6], [-86.3, -80, 61.3], [-71.5, -80, 62], [-56.6, -80, 62.4], [-41.7, -80, 62.9], [-26.9, -80, 63.6], [-12, -80, 64.4],
  [2.8, -80, 65.2], [17.7, -80, 65.9], [32.6, -80, 66.7], [47.4, -80, 67.4], [62.3, -80, 67.9], [77.1, -80, 68.6], [92, -80, 69.7], [106.8, -80, 70.9],
  [121.7, -80, 72.2], [136.6, -80, 73.4], [151.4, -80, 74.7], [166.3, -80, 76.4], [181.1, -80, 78.2], [196, -80, 80], [210.9, -80, 81.7], [225.7, -80, 83.4],
  [240.6, -80, 84.8], [255.4, -80, 85.9], [270.3, -80, 87], [285.1, -80, 87.8], [300, -80, 88.3], [309.5, -80, 88.3], [319, -80, 88.3], [328.5, -80, 88.1],
  [331.3, -80.1, 87.9], [334.1, -80.4, 87.8], [336.8, -80.9, 87.6], [339.5, -81.5, 87.4], [342.2, -82.4, 87.1], [344.8, -83.6, 86.9], [347.3, -85.3, 86.6], [349.4, -87.3, 86.4],
  [351.2, -89.6, 86.1], [352.6, -92.2, 85.9], [353.5, -95, 85.6], [354, -97.9, 85.4], [354, -100.8, 85.1], [353.5, -103.7, 84.8], [352.6, -106.5, 84.6], [351.2, -109, 84.3],
  [349.4, -111.4, 84.1], [347.3, -113.4, 83.8], [344.8, -115, 83.6], [342.2, -116.2, 83.3], [339.5, -117.1, 83.1], [336.8, -117.8, 82.9], [334.1, -118.3, 82.7], [331.3, -118.6, 82.5],
  [328.5, -118.7, 82.3], [319, -118.7, 81.3], [309.5, -118.7, 80.5], [300, -118.7, 79.7], [290.5, -118.7, 78.9], [281, -118.7, 78.1], [271.5, -118.7, 77.1], [268.7, -118.8, 76.9],
  [265.9, -119, 76.7], [263.2, -119.5, 76.5], [260.5, -120.2, 76.3], [257.8, -121.1, 76], [255.2, -122.3, 75.8], [252.7, -123.9, 75.5], [250.6, -125.9, 75.3], [248.8, -128.3, 75],
  [247.4, -130.9, 74.8], [246.5, -133.6, 74.5], [246, -136.5, 74.3], [246, -139.4, 74], [246.5, -142.3, 73.8], [247.4, -145.1, 73.5], [248.8, -147.7, 73.3], [250.6, -150, 73],
  [252.7, -152, 72.8], [255.2, -153.7, 72.5], [257.8, -154.9, 72.3], [260.5, -155.8, 72], [263.2, -156.4, 71.8], [265.9, -156.9, 71.6], [268.7, -157.2, 71.4], [271.5, -157.3, 71.2],
  [281, -157.3, 70.2], [290.5, -157.3, 69.4], [300, -157.3, 68.6], [309.5, -157.3, 67.8], [319, -157.3, 67], [328.5, -157.3, 66], [331.3, -157.4, 65.8], [334.1, -157.7, 65.6],
  [336.8, -158.2, 65.4], [339.5, -158.9, 65.2], [342.2, -159.7, 65], [344.8, -160.9, 64.7], [347.3, -162.6, 64.4], [349.4, -164.6, 64.2], [351.2, -166.9, 63.9], [352.6, -169.5, 63.7],
  [353.5, -172.3, 63.4], [354, -175.2, 63.2], [354, -178.1, 62.9], [353.5, -181, 62.7], [352.6, -183.8, 62.4], [351.2, -186.3, 62.2], [349.4, -188.7, 61.9], [347.3, -190.7, 61.7],
  [344.8, -192.3, 61.4], [342.2, -193.5, 61.2], [339.5, -194.4, 60.9], [336.8, -195.1, 60.7], [334.1, -195.6, 60.4], [331.3, -195.9, 60.2], [328.5, -196, 60], [324.1, -196.1, 59.6],
  [321.3, -196.3, 59.4], [318.5, -196.8, 59.1], [315.8, -197.5, 58.9], [313.2, -198.4, 58.6], [310.4, -199.6, 58.4], [307.8, -201.3, 58.1], [305.6, -203.3, 57.8], [303.6, -205.7, 57.6],
  [302.1, -208.3, 57.3], [300.9, -211.2, 57.1], [300.2, -214.1, 56.8], [300, -217.2, 56.5], [300, -222.1, 55.7], [300, -227.1, 54.9], [300, -232.1, 54], [300, -237, 53.2],
  [300, -242, 52.4], [300, -247, 51.5], [300, -251.9, 50.7], [300, -256.9, 49.9], [300, -261.9, 49], [300, -266.8, 48.2], [300, -271.8, 47.4], [300, -276.8, 46.5],
  [300, -281.7, 45.7], [300, -286.7, 44.9], [300, -291.7, 44.1], [300, -296.6, 44], [300, -301.6, 44], [300, -306.6, 44], [300, -311.5, 43.3], [300, -316.5, 42.3],
  [300, -321.5, 41.3], [300, -326.4, 40.3], [300, -331.4, 39.3], [300, -336.4, 38.3], [300, -341.3, 37.3], [300, -346.3, 36.3], [300, -351.3, 35.3], [300, -356.2, 34.2],
  [300, -361.2, 33.2], [300, -366.2, 32.2], [300, -371.1, 31.2], [300, -376.1, 30.2], [300, -381.1, 29.2], [300, -386.1, 28.2], [300, -391, 27.2], [300, -396, 26.2],
  [300, -401, 25.2], [300, -405.9, 25], [300, -410.9, 25], [300, -415.9, 25], [300, -420.8, 24.5], [300, -425.8, 23.8], [300, -430.8, 23], [300, -435.7, 22.2],
  [300, -440.7, 21.4], [300, -445.7, 20.6], [300, -450.6, 19.8], [300, -455.6, 19], [300, -460.6, 18.2], [300, -465.5, 17.4], [300, -470.5, 16.6], [300, -475.5, 15.8],
  [300, -480.4, 15], [300, -485.4, 14.2], [300, -490.4, 13.5], [300, -495.3, 12.7], [300, -500.3, 11.9], [300, -505.3, 11.1], [300, -510.2, 10.3], [300, -515.2, 10],
  [300, -520.2, 10], [300, -525.1, 10], [300, -530.1, 9.9], [300, -535.1, 9.5], [300, -540, 9.2], [300, -545, 8.9], [299.7, -550.9, 8.6], [298.8, -556.7, 8.2],
  [297.4, -562.4, 7.8], [295.4, -568, 7.4], [292.9, -573.3, 7.1], [289.9, -578.3, 6.7], [286.4, -583.1, 6.4], [282.4, -587.4, 6.1], [278.1, -591.4, 5.9], [273.3, -594.9, 5.7],
  [268.3, -597.9, 5.5], [263, -600.4, 5.4], [257.4, -602.4, 5.3], [251.7, -603.8, 5.2], [245.9, -604.7, 5.1], [240, -605, 5], [220, -605, 5], [200, -605, 5],
  [180, -605, 5], [160, -605, 5], [140, -605, 5], [120, -605, 5], [100, -605, 5], [80, -605, 5], [60, -605, 5],
];
export const LANTERN_POINTS = LANTERN_XZY.map(([x, z, y]) => ({ x, z, y }));

```

## Appendix B: the routes recipe (`scripts/bayRoutes.ts`)

The turtle, the bridge and hairpin constants, the ramp definitions and both route builders, exactly as the checks ran them. To use it in the game:
- the imports point at the read-only checkout (`src/...`) and at `./bayRegion.ts`; in `src/cities/baycity/` they become relative;
- today's `Track` takes only its fixed `Theme` list, so the recipe says `theme: 'city'` and uses the short ids `fogline` and `lantern`. The RouteDefs in §2 use the framework's names (`baycity-fogline`, `theme: 'strait'`).
- its `ramps` holds only the kicker, in the emulation's form (a wing gate with a kit and a lane); the crests come from the profile. §2 lists all of them as framework `ramps`.

```ts
// The bay city's two routes as RouteDefs, built with a turtle (straights and exact circular arcs, so
// every corner radius is known), plus the extra fields this layout asks the framework for.
// Every control point carries its height: the profile is designed, not left to the terrain.
// World: +x east, +z south, y up, sea level 0. Heading 0 = east, +90 deg = south; + turns right.

import type { RouteDef, RoutePoint, WingGateDef } from 'src/world/track.ts';
import { bayHeight, BRIDGE_X, SLIP, CANAL, RESERVOIR } from './bayRegion.ts';

type XZ = [number, number];
const r1 = (v: number) => Math.round(v * 10) / 10;
const D = Math.PI / 180;

/** A pen that draws straights and circular arcs, recording arc length and named places. */
export class Turtle {
  pts: XZ[] = [];
  s: number[] = [];
  marks: Record<string, number> = {};
  constructor(public x: number, public z: number, public h: number) { this.pts.push([x, z]); this.s.push(0); }
  get len() { return this.s[this.s.length - 1]; }
  private push(x: number, z: number) {
    const [px, pz] = this.pts[this.pts.length - 1];
    this.pts.push([x, z]);
    this.s.push(this.len + Math.hypot(x - px, z - pz));
    this.x = x; this.z = z;
  }
  fwd(len: number, step = 10) {
    const n = Math.max(1, Math.round(len / step));
    const x0 = this.x, z0 = this.z;
    for (let k = 1; k <= n; k++) this.push(x0 + Math.cos(this.h) * (len * k) / n, z0 + Math.sin(this.h) * (len * k) / n);
    return this;
  }
  /** Arc of radius r through `deg` degrees (+ right, - left). */
  turn(r: number, deg: number, step = 5) {
    const ang = deg * D, side = Math.sign(ang);
    const cx = this.x + r * Math.cos(this.h + (side * Math.PI) / 2), cz = this.z + r * Math.sin(this.h + (side * Math.PI) / 2);
    const a0 = Math.atan2(this.z - cz, this.x - cx);
    const n = Math.max(2, Math.round((Math.abs(ang) * r) / step));
    for (let k = 1; k <= n; k++) { const a = a0 + (ang * k) / n; this.push(cx + r * Math.cos(a), cz + r * Math.sin(a)); }
    this.h += ang;
    return this;
  }
  /** A bulge off the straight road line, round the head of a ravine that crosses it: a fillet of
   *  radius rf turning off by theta, a straight, an arc of radius rh turning back by 2 theta, a
   *  straight, a fillet back onto the line. side +1 bulges right of travel, -1 left. Returns the
   *  wing gate that glides straight along the line across the ravine (lip 14 m before the bulge,
   *  landing 24 m after it, as the coast's gates). */
  bulge(side: 1 | -1, rf: number, theta: number, straight: number, rh: number): WingGateDef {
    const ux = Math.cos(this.h), uz = Math.sin(this.h);
    const a: XZ = [this.x, this.z];
    this.turn(rf, side * theta, 4).fwd(straight, 8).turn(rh, -side * 2 * theta, 4).fwd(straight, 8).turn(rf, side * theta, 4);
    const b: XZ = [this.x, this.z];
    return { launch: [r1(a[0] - ux * 14), r1(a[1] - uz * 14)], land: [r1(b[0] + ux * 24), r1(b[1] + uz * 24)] };
  }
  mark(name: string) { this.marks[name] = this.len; return this; }
}

// ------------------------------------------------------------------ heights

/** Height of each turtle point from [s, y] knots (piecewise-linear in s from point i0). */
function knots(t: Turtle, i0: number, i1: number, k: [number, number][]) {
  const s0 = t.s[i0];
  const out: number[] = [];
  for (let i = i0; i <= i1; i++) {
    const s = t.s[i] - s0;
    let y = k[k.length - 1][1];
    for (let j = 1; j < k.length; j++) if (s <= k[j][0]) { y = k[j - 1][1] + ((k[j][1] - k[j - 1][1]) * (s - k[j - 1][0])) / (k[j][0] - k[j - 1][0]); break; }
    out.push(y);
  }
  return out;
}
/** Heights that follow the ground, smoothed along the road (+-window m, triangular) and held under
 *  maxGrade, pinned at the ends: the open-country stretches. */
function smoothedGround(t: Turtle, i0: number, i1: number, window: number, maxGrade: number, y0: number, y1: number) {
  const s = t.s.slice(i0, i1 + 1).map((v) => v - t.s[i0]);
  const total = s[s.length - 1], step = 2;
  const m = Math.round(total / step) + 1;
  const at = (d: number): XZ => {
    let i = 1;
    while (i < s.length - 1 && s[i] < d) i++;
    const f = (d - s[i - 1]) / Math.max(1e-6, s[i] - s[i - 1]);
    const p = t.pts[i0 + i - 1], q = t.pts[i0 + i];
    return [p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f];
  };
  const hs: number[] = [];
  for (let k = 0; k < m; k++) { const [x, z] = at((k * total) / (m - 1)); hs.push(bayHeight(x, z)); }
  const w = Math.round(window / step);
  const sm = hs.map((_, i) => {
    let sum = 0, cnt = 0;
    for (let k = -w; k <= w; k++) { const j = i + k; if (j < 0 || j >= m) continue; const wt = 1 - Math.abs(k) / (w + 1); sum += hs[j] * wt; cnt += wt; }
    return sum / cnt;
  });
  // pin the ends, blending each pin in over 80 m so the join has no kink
  const e0 = y0 - sm[0], e1 = y1 - sm[m - 1];
  for (let k = 0; k < m; k++) {
    const d0 = (k * total) / (m - 1), d1 = total - d0;
    const w0 = Math.max(0, 1 - d0 / 80), w1 = Math.max(0, 1 - d1 / 80);
    sm[k] += e0 * w0 * w0 * (3 - 2 * w0) + e1 * w1 * w1 * (3 - 2 * w1);
  }
  sm[0] = y0; sm[m - 1] = y1;
  const lim = maxGrade * (total / (m - 1));
  for (let pass = 0; pass < 4; pass++) {
    for (let i = 1; i < m; i++) sm[i] = Math.min(Math.max(sm[i], sm[i - 1] - lim), sm[i - 1] + lim);
    for (let i = m - 2; i >= 0; i--) sm[i] = Math.min(Math.max(sm[i], sm[i + 1] - lim), sm[i + 1] + lim);
  }
  return s.map((d) => sm[Math.round((d / total) * (m - 1))]);
}
/** Ridge Street's heights: the gridded ground up to x = 150, then an eased climb onto the flat top of
 *  Lantern Hill (no crest to jump right before the first hairpin). */
function ridgeHeights(t: Turtle, i0: number, i1: number) {
  const yTop = bayHeight(300, -80);
  const k: [number, number][] = [[150, bayHeight(150, -80)], [230, yTop - 4.3], [280, yTop - 0.5], [300, yTop]];
  return t.pts.slice(i0, i1 + 1).map(([x, z]) => {
    if (x <= 150) return bayHeight(x, z);
    for (let j = 1; j < k.length; j++) if (x <= k[j][0]) return k[j - 1][1] + ((k[j][1] - k[j - 1][1]) * (x - k[j - 1][0])) / (k[j][0] - k[j - 1][0]);
    return yTop;
  });
}
/** Hydrangea Bends' heights: level along the first leg, then an even fall to the Cable Drop's top
 *  terrace along the driven line. */
function hydrangeaHeights(t: Turtle, i0: number, i1: number) {
  const yTop = bayHeight(300, -80), yBot = bayHeight(t.pts[i1][0], t.pts[i1][1]);
  const hl = t.s[i1] - t.s[i0];
  return knots(t, i0, i1, [[0, yTop], [HAIRPIN_LEG / 2, yTop], [hl, yBot]]);
}
const ground = (t: Turtle, i0: number, i1: number) => t.pts.slice(i0, i1 + 1).map(([x, z]) => bayHeight(x, z));
const level = (i0: number, i1: number, y: number) => new Array(i1 - i0 + 1).fill(y);

// ------------------------------------------------------------------ the shared city streets

export const WATERFRONT_Z = -605;
export const WATERFRONT_Y = 5;
/** the bridge: north anchorage, towers, south anchorage (z), deck height at the anchorages */
export const BRIDGE = { x: BRIDGE_X, north: -1700, northTower: -1530, southTower: -830, south: -660, deckY: 52, camber: 4 };
export const bridgeDeckY = (z: number) => {
  const t = (z - (BRIDGE.north + BRIDGE.south) / 2) / ((BRIDGE.south - BRIDGE.north) / 2);
  return BRIDGE.deckY + BRIDGE.camber * (1 - t * t);
};

/** Ridge Street (east along z = -80 to x = 300), Hydrangea Bends (the crooked street: three hairpins
 *  round an 18 m core, legs 38.7 m apart, dropping north down Lantern Hill), the Cable Drop (north
 *  down x = 300 over the terraces) to the plaza. Returns the point indices where each part starts. */
export const HAIRPIN_R = 18, HAIRPIN_LEG = 57, HAIRPIN_SPIRAL = { r: 40, deg: 20 };
export const DROP_END_Z = -545; // where the plaza corner (R 60) begins at the foot of the Cable Drop
export const PLAZA_R = 60;
/** Fort Hill Steps' bends (deg, both R300) and the sprint's finish line on the waterfront (x) */
export const STEPS_DEG = 14.4, SPRINT_FINISH_X = -40;
/** the reservoir loop's bulge: fillets R45 x 75 deg, 29 m straights, R45 round the end (188.9 m along
 *  the line, 293.6 m of road, 94.7 m to the side) */
export const RES_BULGE = { rf: 45, theta: 75, straight: 29, rh: 45, along: 188.89 };
function cityFinale(t: Turtle) {
  const ridge = t.pts.length - 1;
  // Ridge Street: east along z = -80, looping north round the Old Reservoir (the circuit's wing gate
  // glides straight across it), then on to Lantern Hill
  t.mark('ridge').fwd(RESERVOIR.x - RES_BULGE.along / 2 - t.x, 12);
  t.mark('reservoir');
  const wg = t.bulge(-1, RES_BULGE.rf, RES_BULGE.theta, RES_BULGE.straight, RES_BULGE.rh);
  t.mark('paintedRow').fwd(300 - t.x, 15);
  const hydrangea = t.pts.length - 1;
  const R = HAIRPIN_R, L = HAIRPIN_LEG, S = HAIRPIN_SPIRAL;
  // each hairpin: an R40 x 20 deg lead-in, the R18 core (140 deg) and an R40 x 20 deg lead-out, so
  // the steering winds on and off (legs 38.7 m apart centre to centre, 57 m straight between bends)
  const hairpin = (side: 1 | -1) => t.turn(S.r, side * S.deg, 3).turn(R, side * (180 - 2 * S.deg), 3).turn(S.r, side * S.deg, 3);
  t.mark('hydrangea').fwd(L / 2, 9);
  hairpin(-1); t.fwd(L, 9); // hairpin 1, left
  hairpin(1); t.fwd(L, 9); // hairpin 2, right
  hairpin(-1); // hairpin 3, left
  // quarter turn right (R40 then R20) onto the Cable Drop, which runs down x = 300 exactly
  t.fwd(L / 2 - S.r * Math.sin(S.deg * D) - 20 * (1 - Math.sin(S.deg * D)), 3).turn(S.r, S.deg, 3).turn(20, 90 - S.deg, 3);
  const drop = t.pts.length - 1;
  t.mark('cableDrop').fwd(t.z - DROP_END_Z, 5);
  return { ridge, hydrangea, drop, wg };
}

/** A ramp (framework addition): a fixed kicker that launches the wing for free, then a glide to a
 *  landing further along the same road. Same geometry fields as a wing gate (lip and landing,
 *  world x z), plus the kicker's size, the band of road it covers and the landmark kit it is. */
export interface RampDef extends WingGateDef {
  name: string;
  kit: 'drawbridge-leaf' | 'roadworks-plate';
  /** which part of the road the kicker covers (as seen driving onto it) */
  lane: 'full' | 'left' | 'right';
  kickLen: number; // m
  kickH: number; // m at the lip
}
/** The Drawbridge Leap: the double-leaf bascule over the ferry slip, both leaves raised 9 degrees
 *  (tips 1.7 m up, a 1 m gap between them): a crest with a gap, the same both ways. Stood in as a
 *  wing gate for the race checks: lip at the slip's middle, landing short of the canal bridge
 *  (circuit, westbound) or 110 m before the finish line (sprint, eastbound). */
export const DRAWBRIDGE_WEST: RampDef = { name: 'Drawbridge Leap', kit: 'drawbridge-leaf', lane: 'full', kickLen: SLIP.w / 2, kickH: 1.7, launch: [SLIP.x, -605], land: [-440, -605] };
export const DRAWBRIDGE_EAST: RampDef = { ...DRAWBRIDGE_WEST, land: [-150, -605] };

export interface BayRoute extends RouteDef {
  /** fixed ramps that launch the wing for free (framework addition) */
  ramps?: RampDef[];
  /** grade limit (rise/run) for this route's height pipeline (current pipeline: 0.13 everywhere) */
  maxGrade?: number;
  /** half width (m) of the height moving average along the road (current pipeline: 24) */
  heightWindow?: number;
  marks: Record<string, number>;
  turtle: Turtle;
}

/** Rounds the designed profile into long vertical curves before the game's own short smoothing:
 *  each point in [from, to) (m along the route) becomes a triangular average of the raw heights within
 *  +-window m along the road. The Cable Drop is left out, so its terraces keep their sharp crests. */
function presmooth(t: Turtle, ys: number[], zones: { from: number; to: number; window: number }[]) {
  const raw = ys.slice();
  for (let i = 0; i < ys.length; i++) {
    const z = zones.find((q) => t.s[i] >= q.from && t.s[i] < q.to);
    if (!z || z.window <= 0) continue;
    let sum = 0, cnt = 0;
    for (let j = i; j >= 0 && t.s[i] - t.s[j] <= z.window; j--) { const w = 1 - (t.s[i] - t.s[j]) / (z.window + 1); sum += raw[j] * w; cnt += w; }
    for (let j = i + 1; j < ys.length && t.s[j] - t.s[i] <= z.window; j++) { const w = 1 - (t.s[j] - t.s[i]) / (z.window + 1); sum += raw[j] * w; cnt += w; }
    ys[i] = sum / cnt;
  }
}

function assemble(t: Turtle, ys: number[]): RoutePoint[] {
  if (ys.length !== t.pts.length) throw new Error(`heights ${ys.length} != points ${t.pts.length}`);
  const out: RoutePoint[] = [];
  t.pts.forEach(([x, z], i) => {
    const l = out[out.length - 1];
    if (l && Math.hypot(l.x - x, l.z - z) < 2.5) return;
    out.push({ x: r1(x), z: r1(z), y: r1(ys[i]) });
  });
  return out;
}
/** The plaza corner and the waterfront after it: the ground, eased down to the waterfront's level. */
const easeToWaterfront = (yp: number[]) => yp.map((y, i) => Math.max(WATERFRONT_Y, Math.min(y, WATERFRONT_Y + Math.max(0, 6 - i * 0.4))));

// ------------------------------------------------------------------ the circuit

export function lanternCircuit(): BayRoute {
  const t = new Turtle(40, WATERFRONT_Z, 180 * D); // the start/finish line, facing west down the waterfront
  const ys: number[] = [];
  t.mark('waterfront').fwd(640, 20); // past the canal's drawbridge (x = -455) to x = -600
  t.mark('marinaCorner').turn(80, -90, 6); // left, R 80: west to south
  const wEnd = t.pts.length - 1;
  ys.push(...level(0, wEnd, WATERFRONT_Y));
  // Lagoon Rise: south up the Heights' north face past the Lagoon, then a long left (R 240) onto Ridge Street
  t.mark('lagoonRise').fwd(205, 15).mark('lagoonSweep').turn(240, -90, 8);
  const ridgeY = bayHeight(t.x, t.z);
  ys.push(...knots(t, wEnd, t.pts.length - 1, [[0, WATERFRONT_Y], [30, 6], [130, 14], [430, 42], [560, ridgeY - 0.4], [582, ridgeY]]).slice(1));
  const f = cityFinale(t);
  ys.push(...ridgeHeights(t, f.ridge, f.hydrangea).slice(1));
  ys.push(...hydrangeaHeights(t, f.hydrangea, f.drop).slice(1));
  const dropEnd = t.pts.length - 1;
  ys.push(...ground(t, f.drop, dropEnd).slice(1));
  t.mark('plaza').turn(PLAZA_R, -90, 6); // left, R 60, at the foot of the Cable Drop
  t.fwd(t.x - 40 - 20, 20); // back along the waterfront to 20 m before the line (the loop closes)
  ys.push(...easeToWaterfront(ground(t, dropEnd, t.pts.length - 1)).slice(1));
  const m = t.marks;
  presmooth(t, ys, [
    { from: m.lagoonRise - 60, to: m.ridge, window: 40 },
    { from: m.ridge, to: m.hydrangea, window: 22 },
    { from: m.hydrangea, to: m.cableDrop - 4, window: 10 },
    { from: m.plaza, to: t.len + 1, window: 12 },
  ]);
  const pts = assemble(t, ys);
  return {
    id: 'lantern', name: 'Lantern Hill Circuit', area: 'San Francisco: the waterfront, the Heights and Lantern Hill', theme: 'city', closed: true,
    points: pts, width: 11.5, barrier: 'concrete', checkpointSpacing: 300, minY: 4.5,
    // s on the westbound waterfront from x (the line is at x = 40)
    barrierZones: [
      { from: 0, to: 40 - (SLIP.x + 40), kind: 'none' }, // the promenade: kerbs, bollards, the start crowd
      { from: 40 - (SLIP.x + 40), to: 40 - (CANAL.x - 25), kind: 'guardrail' }, // the slip and canal drawbridges' railings
      { from: 40 - (CANAL.x - 25), to: m.lagoonRise + 40, kind: 'stone' }, // the marina's granite seawall parapet
      { from: m.lagoonRise + 40, to: m.ridge, kind: 'wood' }, // Lagoon Rise and Sweep: the park's white rail fence
      { from: m.ridge, to: m.paintedRow, kind: 'stone' }, // round the Old Reservoir: its brick parapet
      { from: m.paintedRow, to: m.hydrangea, kind: 'none' }, // Ridge Street past Painted Row: kerbs and street trees
      { from: m.hydrangea, to: m.cableDrop, kind: 'stone' }, // Hydrangea Bends: low garden walls
      { from: m.cableDrop, to: m.plaza, kind: 'concrete' }, // the Cable Drop: the race's striped blocks
      { from: m.plaza, to: t.len + 30, kind: 'none' }, // the plaza and the promenade back to the line
    ],
    driftZones: [
      { from: m.lagoonSweep, to: m.ridge, name: 'Lagoon Sweep' },
      { from: m.hydrangea, to: m.cableDrop + 10, name: 'Hydrangea Bends' },
    ],
    wingGates: [f.wg],
    ramps: [DRAWBRIDGE_WEST],
    maxGrade: 0.2, heightWindow: 9, marks: m, turtle: t,
  };
}

// ------------------------------------------------------------------ the sprint

export function foglineSprint(): BayRoute {
  // H. the headland road: west along the headland's south face from the viewpoint, round the head of
  // the Headland Gully (wing gate 1 glides straight across it), then a long left onto the bridge
  const t = new Turtle(-1080, -1940, 180 * D);
  t.mark('headland').fwd(-1080 - (-1300 + 94.5), 15);
  t.mark('gully');
  const wg1 = t.bulge(1, 45, 75, 29, 45); // bulges north (right of westbound), round the gully head
  t.fwd(t.x - -1530, 15).mark('bridgeBend').turn(110, -90, 8); // left, R 110: west to south
  t.fwd(BRIDGE.north - t.z, 15);
  const iBridge0 = t.pts.length - 1;
  t.mark('bridge').fwd(BRIDGE.south - BRIDGE.north, 20);
  const iBridge1 = t.pts.length - 1;
  t.mark('bridgeEnd').fwd(50, 10).mark('anchorageCorner').turn(110, -90, 8); // left, R 110: south to east
  t.fwd(-1330 - 94.5 - t.x, 15).mark('hollow');
  const wg2 = t.bulge(1, 45, 75, 29, 45); // bulges south (right of eastbound), round the Hollow's head
  // Fort Hill Steps: off the plateau to the marina on a long diagonal (a left and a right of R300),
  // three 13.6 % ramps between two level crossings; the crossings' downhill edges are the crests
  t.mark('landing2').fwd(40, 10);
  const iSteps = t.pts.length - 1;
  const th = STEPS_DEG * D, diag = (WATERFRONT_Z - t.z === 0 ? 0 : (Math.abs(WATERFRONT_Z - t.z) - 2 * 300 * (1 - Math.cos(th))) / Math.sin(th));
  t.mark('steps').turn(300, -STEPS_DEG, 8).fwd(diag, 15).turn(300, STEPS_DEG, 8);
  const iJoin = t.pts.length - 1;
  // the waterfront east, over the drawbridge, to the finish line (the road runs on 30 m past it)
  const WF_X0 = t.x;
  t.mark('waterfront').fwd(SPRINT_FINISH_X + 30 - t.x, 15);
  const iEnd = t.pts.length - 1;

  const ys: number[] = [];
  const m0 = t.marks, bulgeEnd = m0.gully + 293.6, sB = t.s[iBridge0];
  // the headland road, designed: 7-8 % down to the gully's lip, an easy fall round the gully's head
  // (the glide drops 19 m), out of the cutting into the long left, and eased onto the deck
  ys.push(...knots(t, 0, iBridge0, [[0, 115], [m0.gully - 14, 107], [m0.gully, 106], [m0.gully + 147, 100], [bulgeEnd, 90],
    [bulgeEnd + 24, 88.5], [m0.bridgeBend, 80], [m0.bridgeBend + 172.8, 64], [sB - 60, 56.4], [sB, bridgeDeckY(BRIDGE.north)]]));
  ys.push(...t.pts.slice(iBridge0 + 1, iBridge1 + 1).map(([, z]) => bridgeDeckY(z)));
  const yTop = bayHeight(t.pts[iSteps][0], t.pts[iSteps][1]);
  ys.push(...smoothedGround(t, iBridge1, iSteps, 40, 0.09, bridgeDeckY(BRIDGE.south), yTop).slice(1));
  const L = t.s[iJoin] - t.s[iSteps], drop = (yTop - WATERFRONT_Y) / 3;
  ys.push(...knots(t, iSteps, iJoin, [[0, yTop], [20, yTop], [130, yTop - drop], [175, yTop - drop], [285, yTop - 2 * drop], [330, yTop - 2 * drop], [440, WATERFRONT_Y], [L, WATERFRONT_Y]]).slice(1));
  ys.push(...level(iJoin, iEnd, WATERFRONT_Y).slice(1));
  const m = t.marks;
  presmooth(t, ys, [
    { from: 0, to: m.bridge + 60, window: 30 },
    { from: m.bridgeEnd - 60, to: m.steps + 10, window: 40 },
    { from: m.waterfront - 30, to: t.len + 1, window: 12 },
  ]);
  const pts = assemble(t, ys);
  return {
    id: 'fogline', name: 'Fogline Run', area: 'San Francisco: the headlands, the bridge, Fort Hill and the waterfront', theme: 'city', closed: false,
    points: pts, width: 12, barrier: 'concrete', checkpointSpacing: 330, minY: 4.5,
    // gate 1 is 98 m from a standing start: it asks 65 km/h, so it never shuts with 'Too slow' on the
    // run-up (Halvard's gate asks 72 km/h for a similar reason); the glide still flies at 101 km/h or more
    wingGates: [{ ...wg1, minSpeed: 18 }, wg2],
    barrierZones: [
      { from: 0, to: 60, kind: 'none' }, // the viewpoint: the grid on the open headland, the start crowd
      { from: 60, to: m.bridgeBend, kind: 'wood' }, // the headland road: timber posts and rail
      { from: m.bridgeBend, to: m.bridge, kind: 'stone' }, // the north approach: stone parapets
      { from: m.bridge, to: m.bridgeEnd, kind: 'guardrail' }, // the bridge: its own railing (landmark kit)
      { from: m.bridgeEnd, to: m.hollow, kind: 'stone' }, // the fort's bluff
      { from: m.hollow, to: m.steps, kind: 'wood' }, // round the Hollow: split-rail fence in the woods
      { from: m.steps, to: m.waterfront, kind: 'stone' }, // Fort Hill Steps: retaining walls
      { from: m.waterfront, to: m.waterfront + (CANAL.x - 25) - WF_X0, kind: 'stone' }, // the marina's seawall
      { from: m.waterfront + (CANAL.x - 25) - WF_X0, to: m.waterfront + (SLIP.x + 25) - WF_X0, kind: 'guardrail' }, // the two drawbridges
      { from: m.waterfront + (SLIP.x + 25) - WF_X0, to: t.len + 400, kind: 'none' }, // the finish promenade and the run-off
    ],
    driftZones: [
      { from: m.bridgeBend - 10, to: m.bridgeBend + 190, name: 'Fogline Bend' },
      { from: m.anchorageCorner - 10, to: m.anchorageCorner + 190, name: 'Anchorage Corner' },
    ],
    // past the finish line the waterfront carries on east under the clock tower to the plaza
    runoff: { stopAt: 220, legs: [{ len: 300, curv: 0, grade: 0 }] },
    ramps: [DRAWBRIDGE_EAST],
    maxGrade: 0.2, heightWindow: 9, marks: m, turtle: t,
  };
}
```

## Appendix C: commands

Everything runs in Node with the game's own code, read-only. Nothing here opens a browser or plays a sound. Run from `scripts/`:

```bash
cd docs/cities/baycity/scripts
T="npx --prefix /home/user/driftwing-gp tsx"   # tsx and three from the game's node_modules
F="Deprec\|require(\|trace-dep"                # hides Node's deprecation noise

# §2: stats under both pipelines, gates, bridge samples, corridors, ravines, road against ground
$T analyze.ts 2>&1 | grep -v "$F" > out_v8.txt
# §2.3: one race per route, pipeline and car; then with the Drawbridge Leap stood in as a wing gate
$T analyze.ts sim 2>&1 | grep -v "$F" > out_v8_sim.txt
RAMPS=1 $T analyze.ts sim 2>&1 | grep -v "$F" > out_v8_ramps.txt
# §2.3: every race 8 times (one process takes about 3 min; four in parallel about 50 s)
$T simstats.ts 8 fogline lantern fogline-cur lantern-cur corniche halvard greywater gull 2>&1 | grep -v "$F" > out_simstats.txt
# §2.1 and §5: gate 1 from the back of the grid (add min=24 to see the default speed rule)
$T gate1.ts 2>&1 | grep -v "$F" > out_gate1.txt
# routes.json, the key-point tables, glide checks and ring sites
$T export.ts 2>&1 | grep -v "$F" > out_v8_export.txt
# sight lines; ramp, ring and landmark sites; the first-race timeline; landmark bearings; landing grades
RAMPS=1 $T features.ts 2>&1 | grep -v "$F" > out_v8_features.txt
$T sites.ts 2>&1 | grep -v "$F" > out_sites.txt
$T timeline.ts 2>&1 | grep -v "$F" > out_v8_timeline.txt
$T first30.ts 2>&1 | grep -v "$F" > out_first30.txt
$T landgrades.ts 2>&1 | grep -v "$F" > out_landgrades.txt
# the five current routes: stats and one race each
$T current.ts 2>&1 | grep -v "$F" > out_current.txt
$T simcurrent.ts 2>&1 | grep -v "$F" > out_current_sim.txt
# the map: a height grid and both routes, then the picture (Python 3 with Pillow)
$T mapdump.ts && python3 map.py map.json ../map-baycity.png
```

The AI is random, so race times move by a few tenths between runs, and by about 10 s when a gate is missed in traffic (`out_v8_sim_rerun.txt`, `out_v8_ramps_rerun.txt` and `out_v8_timeline_rerun.txt` are second runs of the same commands).

**The scripts:**

| File | What it is |
|---|---|
| `bayRegion.ts` | The land: `bayHeight`, `bayBiome`, the hills, ravines, the reservoir and the water (§3) |
| `bayRoutes.ts` | The routes recipe (Appendix B) |
| `trackBay.ts` | A copy of the game's `src/world/track.ts` with the bay city's land in place of `naturalHeight`, and the two knobs of §6 request 1 behind a switch (`TrackKnobs.on`). The diff is below. |
| `trackstats.ts` | Route statistics, the same code for every route |
| `analyze.ts`, `simstats.ts`, `gate1.ts`, `simcurrent.ts` | Geometry checks and headless races with the game's `Race`, `AIDriver` and car physics |
| `export.ts`, `features.ts`, `sites.ts`, `timeline.ts`, `first30.ts`, `landgrades.ts`, `current.ts`, `mapdump.ts`, `map.py` | The tables, sites and the map |
| `profile.ts`, `hp3.ts` | Small probes: the road profile between two distances; Tower Hill's summit |
| `old/` | Superseded drafts (v5–v7) and their outputs, kept for the record. They no longer run. |

**`trackBay.ts` against the game's `track.ts`** (the whole of request 1 is the last two changes):

```diff
-import { naturalHeight } from './region';
-import { clamp, lerp, smoothstep } from '../core/math';
+import { bayHeight as naturalHeight } from './bayRegion.ts';
+export const TrackKnobs = { on: false };
+import { clamp, lerp, smoothstep } from 'src/core/math.ts';
 ...
-    const w = Math.round(24 / this.ds);
+    const w = Math.round((TrackKnobs.on ? ((this.def as any).heightWindow ?? 24) : 24) / this.ds);
 ...
-    const maxStep = 0.13 * this.ds;
+    const maxStep = (TrackKnobs.on ? ((this.def as any).maxGrade ?? 0.13) : 0.13) * this.ds;
```

In the game the two lines become `this.def.heightWindow ?? 24` and `this.def.maxGrade ?? 0.13`.
