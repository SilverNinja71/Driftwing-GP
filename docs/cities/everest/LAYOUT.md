# Chomolungma, High Himalaya: layout of the Everest city

Designed on 2026-12-07 against `/home/user/driftwing-gp` as it is now; the game was only read, never changed.

**No framework file existed.** `docs/cities/FRAMEWORK.md` was not there (that folder holds only `design/`). So this city is built for the current pipeline:
- one `naturalHeight(x, z)` for the area, as the coast's `region.ts` does;
- `RouteDef` turned into a `Track`;
- the game's own gates, walls and scenery clearance.

Everything the city needs beyond that is listed in **§6**, so the framework author can map it onto whatever DESIGN.md ends up saying.

Conventions:
- x is east, z is south (north is −z), y is up, all in metres.
- **s** is metres along the built road (the `Track`'s own s; it agrees with the plan within 2 m).
- Bearings are compass bearings: 000 is north, 090 is east.

Everything below was measured with the game's own `Track`, `Race`, `AIDriver` and `itemClearance`, run on this city's terrain. To reproduce any number:

```bash
cd /home/user/driftwing-gp
npx tsx docs/cities/everest/scripts/<script>.ts
```

| Script | What it gives |
|---|---|
| `build.ts` | route stats |
| `stats.ts` | the same stats for the current routes |
| `checks.ts` | cuts and fills, glides, tunnel cover, summit sightlines |
| `place.ts` | the placement table and clearances |
| `horizon.ts` | the horizon in each direction |
| `racesplits.ts <route> <car>` | a full race with split times |
| `sim.ts` | the AI driving alone |
| `map.ts` | the two maps |
| `dump.ts` | writes `routes.json` and `points.txt` |
| `runoffcheck.ts` | the run-off's cuts and fills |

Files, all under `docs/cities/everest/`:

| File | What it is |
|---|---|
| `LAYOUT.md` | this document |
| `routes.json` | both `RouteDef`s, ready to paste |
| `points.txt` | the RoutePoint lists (also in Appendix A) |
| `map-everest-routes.png` | route map, 2 m/px, x −420..520, z −3440..140 (key below) |
| `map-everest-area.png` | area map, 12 m/px, x −3200..3600, z −7600..3600: hillshade, biome colours, cloud below y 60 |
| `out-build.txt`, `out-current-routes.txt`, `out-checks.txt`, `out-place.txt`, `out-horizon.txt` | raw script output |
| `sims.txt`, `split-<route>-<car>.txt` | AI drives and full races |
| `scripts/` | the city's code and every check |

The route map's colours:
- the sprint in red and the circuit in yellow;
- glides in cyan; rings as cyan dots;
- crowds in orange; ramps in green;
- landmarks in magenta, with zones and large items as outlines.

`scripts/track.ts` is a copy of the game's `track.ts`, changed only so that it reads `naturalHeight` from `everestTerrain.ts`.

---

## 1. Concept

### The fantasy

Race up the roof of the world: out of a monastery under snapping prayer flags, through a base camp of eighty glowing tents, across a glacier and up a staircase of hairpins straight into the mountain. A blue-lit ice cathedral throws you out onto a ledge above a sea of cloud, and you fly the last chasm with the summit filling the sky.

### Visual identity against the other nine cities

**The only white world in the tour.** The palette is:
- snow, black granite and a deep cobalt sky, darker overhead than any other city because the air is thin;
- glowing turquoise ice inside the glacier and the cave;
- **five-colour prayer flags** (blue, white, red, green, yellow) as the main saturated colour, then the orange and yellow expedition tents.

**No street, river or sea.** The other cities are green, warm stone, desert, canals or neon streets. This one has no building bigger than a monastery.

**The only city above the clouds.** A cloud deck at y 60 fills every horizon.
- It replaces the sea plane.
- The edge of the world sinks into it, so the terrain never just stops.
- Looking down off the Sky Ledge, there are 230 m of air between you and the cloud tops.

**One hero shape on every horizon.** The summit pyramid (1,200 m) carries a plume streaming east.
- From the grid it is framed in the saddle of the ice spur ahead.
- It is hidden for about 50 s of the race.
- It comes back with five times as much of it in view: 15° of mountain instead of 3°.

**Weather is wind, not rain.** Spindrift streams off the ridges, snow falls lightly, and the summit plume moves.

**At night the sky is the star.** The clearest stars in the game and a Milky Way over the summit, with moonlit snow, glowing tents, a chain of climbers' headlamps on the icefall, and the cave mouth glowing turquoise from inside.

**Animals:** yaks, not crowds of people, fill the lower valley.

### Names

| | Name |
|---|---|
| Area | **Chomolungma, High Himalaya** (the mountain's Tibetan name; real places are allowed) |
| Sprint | **Windhorse Ascent** (the windhorse is the emblem printed on prayer flags; a generic motif) |
| Circuit | **Base Camp Circuit** |

Places, in race order:
- **Windhorse Gompa** (the start monastery), the Pilgrims' Straight, the White Chorten, Chorten Corner (T1), the Yak Bends.
- Base camp, the Moraine Kicker, the Serac Kicker and the Pinnacle Slalom, the Crevasse Gate.
- The Stairs, the icefall, the portal, the Blue Cathedral and the Cathedral S.
- **the Sky Gate** (the cave mouth), the Sky Ledge, the Sky Rift, the arête, and **the Roof Col** (the finish).
- On the circuit: the Snout Hairpin, the Tarn Gate and the Mani Sweep.
- Far off: the Cwm and the East Cwm (cloud-filled basins), the Wall, the West Spire and the Lantern.

The gompa is a generic Sherpa monastery, not a copy of any real one. Tents carry no expedition-company names, and no national flags appear.

### Signature cinematic moment: the Sky Gate

**Where.** The sprint, from s 3610 to about 4030:
- The Blue Cathedral's exit passage (s 3610–3660) narrows to the cave-mouth arch: 30 m wide, 23 m tall, centred at (172.6, 291.7, −2878.2) and facing 350°.
- The Sky Gate's kickers fill the last 18 m inside the cave. Its lip is 4 m inside the arch (launch point [173.3, −2874.3]).
- The glide flies 199 m on bearing 351° across the Sky Rift and lands at [139.0, −3069.2], where the road leaves the far rim for the arête.
- In the measured race, the car left the lip at 98.5 s (A class, 120 km/h) or 114.4 s (the D-class starter, 117 km/h). The glide lasts 5.9 s.

**What comes before.** For about 50 s the summit has been withheld:
- At the crevasse run-up, 3 m of it is still visible.
- Up the Stairs it is hidden behind the spur, with the foreground horizon at 43°.
- Then come the dark rock bore (70 m) and the Blue Cathedral (286 m of turquoise ice, stalactites and the Cathedral S drift).
- The world has shrunk to a blue tube.

**What the camera and player see.**
1. The bright arch grows and rushes overhead. The kickers bump the car up and the wing unfolds. The field of view widens 9°, as it does for every glide.
2. The frame goes from a doorway to open air from the far left round to dead ahead, while the spur's ice cliff falls away on the right:
   - **lower left:** the Cwm's cloud sea, 230 m below;
   - **directly under the car:** the Sky Rift, 50–60 m wide, with walls that drop out of sight into cloud (its floor is at −220 m, 512 m below the lip);
   - **right:** three prayer-flag lines across the rift, 50–75 m away;
   - **ahead:** the **Sky Ring**, 99 m out at the glide's apex, about 3° above the eye line;
   - **above it:** the **summit**, 3.13 km away and 16.2° up, with 846 m of rock and snow in view (the foreground horizon is only 1.1°). Its plume streams to the right, between the West Spire (left) and the Wall (right).
3. In the last half-second before the ring, the summit sits inside the ring's top arc.
4. The car lands where the road leaves the far rim, runs about 210 m along the arête with sheer drops on both sides (no barrier), and crosses the finish on the Roof Col under prayer flags. There the summit is 2° right of the road and 18° up.

**Why it is unforgettable:**
- **Contrast:** enclosed, blue and echoing becomes open, white and bottomless.
- **The withheld reveal:** the mountain seen from the grid as a 3° tip above the spur comes back as 15° of rock and snow, 16° up.
- **Timing:** the player is flying when it happens, with a ring to aim through and a boost to win on landing.

In the headline event (§5) it happens at golden hour: the sun is 9° up in the WSW, the summit's south-west face glows gold, its south-east face is blue, and the plume is lit.

**Replay director, two fixed spots:**
- on the far rim's lip at (200, 296, −3013), looking back south at the mouth 140 m away, to catch the car bursting out of the glowing arch;
- the crowd balcony at (194, 298, −2902), looking along the glide.

---

## 2. Routes

**Both routes are built and checked.** The RoutePoint lists are in Appendix A and in `routes.json`; the plan that generates them is `scripts/plan.ts` (Appendix B).

Common to both:
- width 14 m (14–19.9 m with the curvature widening);
- default barrier `stone`, drawn as dry-stone walls with snow poles;
- theme `mountain` (Halvard's) until the framework has a `himalaya` theme.

### 2.1 Windhorse Ascent: sprint, 4,244 m race distance

The route is 4,308 m from the route start to `raceEnd`, then 300 m of run-off. The race runs from s 36 to s 4280.

| s (m) | Stretch | Geometry | Grade | Barrier |
|---|---|---|---|---|
| 0–36 | grid: 3 rows at s 34, 24, 14 (z 26, 36, 46) | straight, heading 000 | +1.2 % | stone |
| **36** | **start line** at (0, 100.4, 24); timber start gantry hung with prayer flags | | | |
| 36–516 | **the Pilgrims' Straight**: prayer-wheel colonnade and gompa (right), tea-house village (left), White Chorten (right, s 156), mani wall (right, s 210–460) | straight 480 m | +1.2 % | stone |
| 516–592 | **Chorten Corner (T1)** | R80 right 55° | 2 % | stone |
| 652–936 | **the Yak Bends** (drift zone) | R55 left 75°, R50 right 95°, R60 left 75°, 25 m between each | 3 % | stone |
| 936–1016 | | straight, heading 000 | 4 % | stone |
| 1016–1316 | **base camp straight**: 80 tents (right), crowds at s 1263–1283 | straight 300 m | 4 % | **wood** (1016–1430) |
| **1316** | **the Moraine Kicker** (ramp) | | | |
| 1316–1426 | landing straight | straight 110 m | 3.6 % | wood |
| 1426–1918 | **the glacier run**, on the glacier's debris margin with the east wall to the right and ice pinnacles to the left; the **Serac Kicker** (ramp) at s 1540 | R230 left 22°, R180 right 34°, R220 left 12° | 2–5 % | stone |
| **1904 → 2278** | **the Crevasse Gate**: the glide flies 188 m north across the crevasse. The road around the crevasse's head detours east (R30, 50 m rim, R45 head, 50 m rim, R30): 374 m. | | flat | stone, with the gate's holo barrier |
| 2314–3214 | **the Stairs** (drift zone 2480–3060): three hairpins up a granite rib, the icefall to the left | 160–170 m legs at 12 %; R24 hairpins at s 2542 (left), 2766 (right), 2990 (left) at 6.5 % | max 12.1 % | stone |
| **3254** | **the portal**: the rock bore's timber frame and butter lamps, under a 33 m granite face | | | |
| 3254–3324 | the rock bore | straight 70 m, 22 m wide, 10 m tall | 8.5 % | concrete (proposed `ice`) |
| 3324–3610 | **the Blue Cathedral** (drift zone "the Cathedral S") | R120 left 28°, R110 right 40°, R160 left 22° | 8.5 % | concrete (proposed `ice`) |
| 3610–3660 | exit passage to **the Sky Gate** arch | straight 50 m | 8.5 % | concrete |
| **3656 → 4066** | **the Sky Gate**: the glide flies 199 m across the Sky Rift. The road around the rift's head is **the Sky Ledge** (R32, 60 m rim, R48 head, 60 m rim, R32): 410 m, cut into the spur's rock wall. | | eases down 292 → 288.5 | **none** (3656–4042) |
| 4042–4232 | **the arête**: sheer drops on both sides | R200 right 14°, R220 left 10° | +5.4 % | **none** (4042–4232) |
| 4232–4280 | **the Roof Col**: a 40 m shelf with crowd platforms on both sides | | 5 % | stone |
| **4280** | **finish line** at (127.7, 300.0, −3281.4), heading 354; timber finish gantry hung with prayer flags | | | |
| 4280–4310 | to `raceEnd` | | | stone |
| 4310–4610 | **run-off** along the arête: level 60 m, then −1 %, bending left at R1000; finishers stop 180 m past the line (`stopAt 180`) | | | stone, road-closed barrier |

Other settings:
- `checkpointSpacing 330` gives 13 checkpoints.
- `minY 6`, `bridgeAbove 9`; the run-off has its own `bridgeAbove 14`.
- Before the Stairs (s < 2313), road heights follow the valley floor (`floorY`). From the Stairs on they follow the designed profile in `everestProfile.ts`.

### 2.2 Base Camp Circuit: 2,117 m a lap, anticlockwise

| s (m) | Stretch | Geometry | Grade | Barrier |
|---|---|---|---|---|
| **0** | **start/finish line** at (197.5, 124.0, −960), heading 000 (the sprint's base-camp straight); grid 6, 16 and 26 m behind | | | wood |
| 0–192 | base camp straight | straight | 4 % | **wood** (0–330) |
| **192** | **the Moraine Kicker** (the same ramp as the sprint's) | | | |
| 192–342 | landing straight | straight 150 m | 3.6 % | wood, then stone |
| 342–500 | **the Snout Hairpin** (drift zone 342–520), at the foot of the glacier's 22 m ice cliff | R50 left 180° | 6.2 % max | stone |
| 500–810 | the west road: S-bend down the moraine, with the tarn and, far off, the Lantern ahead | R90 right 50°, 121 m diagonal on bearing 230, R90 left 50° | −2 % | stone |
| **836 → 1175** | **the Tarn Gate**: the glide flies 180 m south over the turquoise tarn's bay. The road around the bay's head detours east (R28, 40 m rim, R42 head, 40 m rim, R28): 340 m. | | −2 % | stone, with the gate's holo barrier |
| 1151–1457 | the west road, south along the tarn; **the tarn shore** (1170–1300) is open to the water on the right | straight | −2 % | stone; **none** at 1170–1300 |
| 1457–1587 | **the Mani Sweep** (drift zone "Mani Sweep and the Yak Bends", 1457–1931), mani walls on its outside | R60 left 125° | | stone |
| 1647–1931 | **the Yak Bends** (the sprint's road exactly) | as in the sprint | | stone |
| 1931–2117 | back to the line | straight | 4 % | **wood** (1880–2117) |

Other settings:
- `checkpointSpacing 300` gives 7 checkpoints; `minY 6`.
- Heights follow `floorY`.
- **Shared road with the sprint:** sprint s 592–1426 is circuit s 1587–2117 plus 0–302. The points there are identical.
- Each race builds only its own route, as now.

### 2.3 Gameplay objects

**Wing gates.** These are the game's existing gates: `wingGates: [{launch, land}]`.

| Gate | Route | launch → land | Lip (x, y, z) | Target (x, y, z) | Heading | Span | Apex | Road around | Crowd |
|---|---|---|---|---|---|---|---|---|---|
| Crevasse Gate | sprint | [165.6, −1726.9] → [165.6, −1914.9] | (160.2, 160.9, −1727.4) | (165.6, 161.5, −1915.7) | 002 | 188 m | 6.7 m | 374 m | timber platform (196, −1697), right of the run-up |
| Sky Gate | sprint | [173.3, −2874.3] → [139.0, −3069.2] | (168.2, 292.4, −2873.0) | (138.7, 289.4, −3069.5) | 351 | 199 m | 8.3 m | 410 m | rock balcony (193.9, −2902.1), 6 m above the road, inside the ledge's first bend |
| Tarn Gate | circuit | [−60.3, −1030.8] → [−60.3, −852.8] | (−65.8, 122.7, −1031.8) | (−60.4, 115.2, −851.9) | 178 | 180 m | 7.1 m | 340 m | timber stand (−40, −1045), left of the run-up |

Ground under the glides:
- **Crevasse:** the floor at 98 m (63 m below the lip); minimum clearance 0.5 m at the ends.
- **Sky Rift:** the floor at −220 m and the cloud deck at 60 m; minimum clearance 0.6 m.
- **Tarn bay:** the floor at 107 m and the water at 112 m; minimum clearance 0.5 m.

**Ramps** (2). These need a `RampDef` from the gameplay work. Per the brief, ramps launch the fold-out wing for free, so the landing roads are open and steerable.

| Ramp | Lip position | Heading | What it is | Launch speed measured | After the lip |
|---|---|---|---|---|---|
| **Moraine Kicker** (sprint s 1316, circuit s 192) | (197.5, 131.0, −1152.9) | 000 | 14 m wide × 10 m long; timber deck on a dry-stone base; lip 1.6 m at 12°; flag poles both sides | 142 km/h (starter, circuit), 165 (starter, sprint), 190 (A, circuit), 235 (A, sprint) | straight 110 m (sprint) or 150 m (circuit), then the R230 left sweeper (sprint) or the Snout Hairpin's braking zone (circuit) |
| **Serac Kicker** (sprint s 1540) | (171.3, 141.0, −1372.9) | 338 | 14 × 9 m of packed snow and blue ice with a timber lip; lip 1.4 m at 11° | 174 km/h (starter), 223 (A) | 64 m of straight, then the R180 right sweeper: a glide you have to steer |

Ballistically, the Moraine Kicker throws a car 90 m at 162 km/h and 150 m at 210 km/h. On the circuit the Snout Hairpin is 150 m past the lip, so whoever tunes ramps should cap the wing glide's carry, or let the player dive (the brief's "dive" input) before the hairpin.

**Rings** (3). These need a `RingDef`. Each is a 9 m glowing hoop, facing along the flight.

| Ring | Route | Centre (x, y, z) | Facing | Where |
|---|---|---|---|---|
| Kicker Ring | both | (197.5, 138.0, −1194.9) | 000 | 42 m past the Moraine Kicker's lip, 5.5 m above the road: the top of a 160 km/h arc |
| Sky Ring | sprint | (153.4, 299.2, −2971.2) | 351 | the Sky Gate glide's apex, over the middle of the rift |
| Tarn Ring | circuit | (−63.1, 126.0, −941.8) | 178 | the Tarn Gate glide's apex, over the bay |

An optional fourth, if the sprint wants a third ring: the Crevasse Ring at (162.9, 167.9, −1821.6), facing 002.

**Drift zones:**

| Route | s | Name |
|---|---|---|
| sprint | 652–936 | The Yak Bends |
| sprint | 2480–3060 | The Stairs |
| sprint | 3324–3610 | The Cathedral S |
| circuit | 342–520 | The Snout Hairpin |
| circuit | 1457–1931 | Mani Sweep and the Yak Bends |

**Crowds** (cheering, instanced). The brief's minimum is the start, the finish and the gates.

| Where | Crowds |
|---|---|
| Sprint start | (18, 19.5) monks and pilgrims at the gompa gate, right; (−20, 22) tea-house terrace, left |
| Base camp | (218, −1120) and (177, −1100), both sides, 35–55 m before the Moraine Kicker |
| Circuit start/finish | (222, −958) on the base-camp wall; (173, −962) timber stand |
| Gates | (196, −1697) Crevasse Gate; (193.9, −2902.1) Sky Gate balcony; (−40, −1045) Tarn Gate |
| Sprint finish | (100, −3290) and (156, −3276): platforms on the Roof Col's 40 m shelf |

**Barrier summary.**
- `stone` everywhere by default, except:
  - `wood` at base camp: timber crowd rails and expedition banners;
  - `concrete` in the bore and the cathedral (proposed `ice`: blue ice kerbs);
  - `none` on the Sky Ledge, the arête and the tarn shore.
- Today `none` only hides the wall mesh; the physical walls stay. §6 asks for real open edges with auto-respawn on the ledge and the arête. The Sky Ledge's inside is a 45 m rock wall, and its outside is the rift's lip and then the East Cwm.

**Cultural rules** (keep them when building):
- Chortens, mani walls, prayer wheels and the gompa stand on the driver's **right**, the clockwise kora. Every one in the sprint does, and so do the circuit's (its chortens and mani walls stand on the outside of its left-hand bends, which is the right).
- The kani gate spans the old foot path beside the road, not the road.
- No religious structure is breakable, on the racing line, or used as a ramp.
- Prayer flags never hang over the road, except on the start and finish gantries.

### 2.4 Verification

**Route stats.** The game's `Track` on this terrain; the same script measured the current routes (`out-build.txt`, `out-current-routes.txt`).

| Route | Closed | Length | Min radius (line) | Hairpins / bends under 80 m | Max grade | Climb / drop | y range | Width | Bridges | Crossings | Min separation | Gates (span / apex / road around) | Checkpoints | Profile top speed |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **windhorse** | no | 4,308 m | 22.9 (16.1) m | 7 / 15 | 12.1 % (s 2412) | 204 / 3 m | 100–301 | 14–19.9 | 0 | 0 | 47.6 m | 188 / 6.7 / 374; 199 / 8.3 / 410 | 13 | 342 km/h |
| **basecamp** | yes | 2,117 m | 26.1 (19.9) m | 3 / 8 | 6.2 % | 33 / 33 m | 107–140 | 14–18.9 | 0 | 0 | 51.1 m | 180 / 7.1 / 340 | 7 | 246 km/h |
| corniche | no | 3,546 m | 13.5 (6.7) m | 8 / 17 | 13.0 % | 35 / 66 m | 35–81 | 13.5–19.5 | 0 | 0 | 48.3 m | 194 / 7.7 / 368; 188 / 7.7 / 356 | 11 | 260 km/h |
| gull | yes | 2,244 m | 15.8 (10.3) m | 3 / 11 | 13.0 % | 48 / 48 m | 16–41 | 14–19.9 | 0 | 0 | 48.8 m | 198 / 6.8 / 314 | 7 | 234 km/h |
| porto | yes | 1,168 m | 12.3 (10.7) m | 4 / 8 | 5.1 % | 5 / 5 m | 3–7 | 13.2–18.7 | 170 m | 0 | 52.6 m | 167 / 5.4 / 200 | 4 | 212 km/h |
| greywater | no | 3,690 m | 18.8 (15.9) m | 4 / 5 | 12.2 % | 123 / 137 m | 90–173 | 12.5–18.4 | 0 | 0 | 45.5 m | 224 / 5.0 / 426 | 11 | 329 km/h |
| halvard | no | 2,604 m | 22.5 (15.9) m | 8 / 23 | 12.6 % | 199 / 32 m | 242–417 | 13–18.9 | 0 | 0 | 46.1 m | 149 / 9.0 / 252 | 8 | 214 km/h |

**Drivable with the current handling.** Every figure sits inside the range the current routes already use:
- the tightest radius, 22.9 m, is gentler than every current route;
- the steepest grade, 12.1 %, is below the corniche's and gull's 13 %;
- the climb, 204 m, matches Halvard's 199 m;
- the width matches gull.

The sprint is the longest route (4.3 km), but at 109–126 s with gates it races like greywater.

**The AI driving alone** (`sims.txt`): `sim.ts`, the test pilot with no race logic, so no glides. 0 impacts and 0 respawns in every run.

| Run | Time | Average | Top | Splits |
|---|---|---|---|---|
| windhorse, A class (albatross) | 128.6 s | 119 km/h | 243 km/h | T1 12.0, base camp 28.6, kicker 34.0, crevasse 46.6, Stairs 62.3, portal 97.1, mouth 107.6, finish 128.4 s |
| windhorse, D-class starter (puffin) | 148.3 s | 103 km/h | 175 km/h | T1 15.0, base camp 33.6, kicker 41.0, crevasse 55.7, Stairs 72.8, portal 112.2, mouth 124.6, finish 148.1 s |
| basecamp | about 65 s a lap | | | |

The basecamp sim's lap count is off in that test harness (it ran two laps). The full races below time the laps properly.

**Full races** (`split-*.txt`): `racesplits.ts`, the game's `Race` with 5 rivals and the autopilot taking every gate. Times are from GO; the countdown adds 3.2 s before.

| Route, car | Splits | Glides | Result |
|---|---|---|---|
| windhorse, A | White Chorten 6.5 s · T1 13.5 · Yak Bends 17.7 · base camp 30.9 · Moraine Kicker 36.2 (235 km/h) · Serac Kicker 39.7 · Crevasse launch 47.0 · Stairs 54.0 · portal 88.9 · Sky Gate 98.5 · finish 109.3 | 47.2–52.8 s and 98.5–104.4 s, both clean | P1, 0 respawns |
| windhorse, starter | White Chorten 7.9 s · T1 16.8 · Yak Bends 21.6 · base camp 35.9 · kicker 43.3 (165 km/h) · Serac 48.1 · Crevasse 56.4 · Stairs 63.5 · portal 103.0 · Sky Gate 114.4 · finish 126.3 | both clean | P1 |
| basecamp, A, 3 laps | lap 1: kicker 8.0 s (190 km/h) · Snout Hairpin 11.7 · diagonal 22.7 · Tarn Gate 29.2 · Mani Sweep 42.3 · Yak Bends 48.9 · line 64.1 | 29.4, 88.7 and 147.8 s, all clean | 182.4 s, P1, 0 respawns |
| basecamp, starter, 3 laps | lap 1: kicker 10.4 s (142 km/h) · Snout Hairpin 14.5 · diagonal 26.1 · Tarn Gate 33.2 · Mani Sweep 47.1 · Yak Bends 54.4 · line 71.4 | all clean | 202.0 s, P1 |

In these runs the rivals don't take the gates: they drive round every detour and finish far behind. Rivals that use wings are the gameplay work's job.

**Terrain checks** (`out-checks.txt`):

| Check | windhorse | basecamp |
|---|---|---|
| Max cut beside the road | 44.7 m (s 3786) | 2.0 m |
| Max fill under the centre line | 2.8 m | 1.8 m |
| Cuts over 8 m | s 3664–3674 (29.2 m) and 3706–3846 (44.7 m): both the Sky Ledge's rock wall, on purpose (§3) | none |

- **The run-off:** fill 0.0 m and cut 0.9 m (the terrain's arête follows it exactly).
- **Placement:** 0 items closer than 4 m to either road or either glide corridor (the game's `itemClearance`; §4).

---

## 3. Terrain and water

### How the land is built

The whole area is one height function, `naturalHeight(x, z)`, in `scripts/everestTerrain.ts` (pasted in full below). It takes its road-shaped parts from the route plan (`everestShape.ts`), so the road and the land always agree.

**South of the spur (z > −2700): the valley.**
- **The floor** (`floorY`) rises from 100 m at the start to 162 m at the Stairs. North of the Yak Bends it tilts 2 % to the west, so meltwater runs to the tarn.
- **The walls** (`wallRise`) start at the floor's edges (`EDGE_W`/`EDGE_E`, x −260..−420 and 230..440). They rise 380–740 m within 620 m, with buttresses and crags, then fall away into the cloud sea. South of the monastery the walls also sink into the cloud, so the island has an end.
- **The glacier** (`glacierAt`) runs from its snout (a 22 m ice cliff at z −1400) to the icefall.
  - Its convex tongue keeps to x < 140.
  - East of that, a flat debris margin carries the sprint's glacier run and the crevasse's head.
  - Hummocks are calmed north of z −1500, where both glides cross.
- **The icefall** (`icefall`) is chaotic ice steps west of the Stairs.
- **The Stairs' rib** (`stairsRib`) is interpolated from the road itself, so the hairpins sit on the land with rock steps between the legs. In the game, bake it into a 4 m grid once at load (75 × 143 samples; about 10 ms, estimated).
- **The tarn** (`tarnBowl`): a 240 × 340 m bowl at 107 m, plus its bay running east under the circuit.
- **The crevasse** (`slotCut(CREVASSE)`): sheer walls, the floor at 98 m. Its head is inside the detour's head bend, and it pinches out 360 m west in the glacier.
- **The spur** (`crestY`, `spurSouth`): an ice-capped ridge across the valley's head.
  - Its saddle is at 400 m over x 205, framing the summit from the grid.
  - It rises east and west into the walls.
  - Its south face is a 36 % ice cap, then a 130 % ice face.
  - Around the portal, a granite buttress stands 33 m over the bore.

**North of the spur (z < −2700).**
- **The road spine** (`spine`): ground level with the road for 14 m either side (40 m on the Roof Col), then cliffs at about 1.6–3.2 to 1 with buttresses. It covers the Sky Ledge, the arête, the col and the run-off.
- **The spur's north cliff** (`spurNorth`, `NORTH_CLIFF`): a 30 % face, then sheer. It curls round the cave mouth's east jamb, runs along the ledge's right side 13 m from the road's centre, and goes round the rift's head.
- **The Sky Rift** (`slotCut(SKY_RIFT)`): its head inside the ledge's head bend. It runs west under the glide and opens to 120 m half-width into the Cwm, with its floor at −220 m.
- **The Cwm and the East Cwm** (`basins`): at −260 m, under the cloud.

**The massif** (`massif`, far scenery inside the far-terrain ring):

| Peak | Where | Height | Shape |
|---|---|---|---|
| The summit | (−80, −6000) | 1,200 m | three faces (SE, SW, N), its south ridge pointing down the valley |
| The Wall | from (230, −5830) to (2900, −4620) | 640–960 m | a serrated ridge |
| The West Spire | (−1650, −4300) | 880 m | |
| The Lantern | (600, 3500) | 780 m | a fluted spire rising out of the cloud due south of the start; seen behind the car in the grid and hero shots and ahead on the circuit's west road |

**Biomes** (`biomeAt`) drive the terrain colours and the scatter: pasture (z > −560), moraine, glacier, icefall, ice cap, snow (above 420 m), rock, tarn, crevasse and rift.

### Water

| Water | Level and shape | How it's built |
|---|---|---|
| **No sea** | The city has no sea plane. The far ground (−40 to −260 m) lies under a **cloud deck: an animated cloud-top plane at y 60** (`CLOUD_Y`) that fills every horizon. | The game's "below 0 is water" rule (splash, AI respawn below y −2) **must not apply here**; ledge falls use the auto-respawn in §6. |
| **The tarn** | Decor water plane at **y 112**: an ellipse 240 × 340 m centred at (−200, −1000), plus its bay east to x ≈ 10 at z −947 (25–40 m half-width). The bowl floor is at 107. Half frozen: an ice sheet with canvas-drawn cracks on the west half; open turquoise water on the east half and in the bay, which the Tarn Gate crosses. | The road walls keep cars out. |
| **Meltwater** | A thin stream from the snout's ice portal to the tarn. | A decal and particles only, no physics. |

### Tunnels and bridges

**Tunnel:** sprint s 3254–3660, 406 m through the spur. It needs a `TunnelDef` (§6).

| Section | s | Size | Grade |
|---|---|---|---|
| The rock bore | 3254–3324 (70 m) | 22 m wide, 10 m tall | 8.5 % |
| The Blue Cathedral | 3324–3610 (286 m) | 35–45 m half-width, 30–45 m tall | 8.5 % |
| Exit passage | 3610–3660 (50 m) | narrows to the mouth arch, 30 × 23 m, facing 350 | 8.5 % |

- Rock and ice cover above the road is 33 m at the portal and up to 130 m in the cathedral.
- The Sky Gate's kickers sit in the last 18 m.
- The bore and cathedral are carved out of the spur: the terrain itself is solid there, so the tunnel must carve its slot and add a shell mesh.

**Bridges:** none. Both chasms (the crevasse, 50–60 m wide and 63 m deep; the Sky Rift, about 60 m wide at the glide and 512 m deep) are crossed by flying, and the road goes round their heads. `bridges: 0` on both routes.

**Decor bridge:** an aluminium ladder bridge with ropes and prayer flags across the crevasse at (50, −1820), seen from the Crevasse glide.

**Deliberate cuts.** The Sky Ledge runs along a vertical rock wall: cuts up to 44.7 m at s 3706–3846 and 29.2 m at 3664–3674. Today's carve leans every cut back over up to 45 m (`cutFade`), which would smooth that wall into a slope, so §6 asks for a `cutFade` override there. Elsewhere, cuts stay under 8 m.

### The code (paste-ready; pure TypeScript, no three.js)

`everestTerrain.ts`: the height function, the cloud deck and the biomes.

```ts
// Chomolungma, High Himalaya: the Everest city's land. One height function for the whole area,
// like the coast's region.ts. +x is east, +z is south (north is -z), y is up, metres.
// Pure TS (no three.js) so world checks run in Node.
//
// The world is an island of mountains in a sea of cloud: everything away from the valley sinks
// under the cloud deck (CLOUD_Y), which hides the far terrain ring's edge (no sea plane here).
//
//   south of the spur  the valley: the monastery (start), the yak pastures, base camp, the tarn,
//                      the glacier with its snout and the crevasse, the icefall, the Stairs' rib
//   the spur           an ice-capped ridge across the head of the valley; the rock bore and the
//                      Blue Cathedral run through it (a tunnel span: carved by the framework)
//   north of the spur  the Sky Ledge, the Sky Rift, the Roof Col arete, two basins full of cloud
//                      (the Cwm west of the arete, the East Cwm), and far off the massif: the
//                      summit pyramid, the Wall, the West Spire; the Lantern spire behind the start

import { Simplex } from 'src/core/rng';
import { clamp, lerp, smoothstep } from 'src/core/math';
import { ROAD_SPINE, STAIRS, CREVASSE, SKY_RIFT, TARN_BAY, type Slot } from './everestShape';

const nA = new Simplex(8848);
const nB = new Simplex(29029);

/** Top of the sea of cloud (m): a cloud-top shader on a plane replaces the sea. */
export const CLOUD_Y = 60;

/** piecewise linear through [t, v] knots (t ascending); held flat beyond the ends */
function knots(k: [number, number][], t: number) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) {
    const [t0, v0] = k[i - 1], [t1, v1] = k[i];
    return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0);
  }
  return k[k.length - 1][1];
}

// ------------------------------------------------------------------ the valley

/** Valley floor by z on its east side, where the sprint runs (the road follows it to the Stairs).
 *  South of the monastery it falls into the cloud sea. */
const FLOOR_Z: [number, number][] = [
  [-2700, 296], [-2484, 257], [-2444, 254], [-1951, 162], [-1940, 162], [-1700, 160], [-1500, 149],
  [-1263, 135], [-1153, 131], [-853, 120], [-773, 117], [-521, 107.5], [-456, 106], [60, 100],
  [300, 93], [800, 70], [1500, 20], [3000, -40],
];
/** The floor, tilting down 2 % to the west north of the Yak Bends (meltwater runs to the tarn). */
export function floorY(x: number, z: number) {
  return knots(FLOOR_Z, z) - 0.02 * Math.max(0, 190 - x) * smoothstep(-500, -700, z);
}

/** West and east edges of the valley floor by z: where the walls start rising. */
const EDGE_W: [number, number][] = [[-2700, -260], [-2450, -260], [-2000, -280], [-1700, -300], [-1300, -380], [-900, -360], [-500, -300], [0, -280], [600, -420], [1500, -700], [3000, -900]];
const EDGE_E: [number, number][] = [[-2700, 440], [-2450, 440], [-2000, 420], [-1700, 345], [-1300, 340], [-900, 340], [-500, 290], [0, 230], [600, 330], [1500, 500], [3000, 700]];

function outside(x: number, z: number) {
  const w = knots(EDGE_W, z), e = knots(EDGE_E, z);
  if (x < w) return w - x;
  if (x > e) return x - e;
  return 0;
}

/** The valley walls: granite and snow rising 380-740 m in about 600 m, buttresses and gullies,
 *  then falling away on their far sides into the cloud sea. Height relative to the floor. */
function wallRise(x: number, z: number, floor: number) {
  const d = outside(x, z);
  if (d <= 0) return 0;
  const H = 380 + 360 * nA.ridge(x * 0.0011 + 7, z * 0.0011, 4);
  const rise = H * (1 - Math.pow(1 - clamp(d / 620, 0, 1), 1.7));
  const fall = (H + floor + 140) * smoothstep(900, 2300 + 300 * nB.noise(x * 0.0007, z * 0.0007), d);
  const crags = 26 * nB.ridge(x * 0.006, z * 0.006, 3) * smoothstep(20, 120, d);
  // south of the monastery the walls sink into the cloud sea too, so the island has an end
  const south = smoothstep(700, 2100 + 400 * nA.noise(x * 0.0009, 5.5), z);
  return (rise - fall + crags) * (1 - south) - (floor + 160) * south;
}

// ------------------------------------------------------------------ the glacier and the icefall

/** The glacier fills the floor west of the road from its snout (an ice cliff at z -1400, north of
 *  the circuit's Snout Hairpin) to the icefall; between z -1700 and -1960 it spreads east to the
 *  wall, so the sprint crosses its debris-covered margin there and rounds the crevasse's head. */
const GLACIER = { snoutZ: -1400, topZ: -2470, west: -250 };
const GLACIER_EAST: [number, number][] = [[-2470, 140], [-1995, 140], [-1960, 330], [-1700, 330], [-1590, 150], [-1400, 140]];

export function glacierAt(x: number, z: number) {
  if (z > GLACIER.snoutZ + 20 || z < GLACIER.topZ - 60) return 0;
  const e = knots(GLACIER_EAST, z) + 14 * nA.noise(z * 0.006, 1.7), w = GLACIER.west + 30 * nA.noise(z * 0.004, 9.1);
  if (x < w || x > e) return 0;
  // the bulge keeps to the main tongue (x -250..140); the eastern lobe is a flat debris margin
  const u = Math.min(x - w, 140 - x) / ((140 - w) / 2); // 0 at the margins, 1 on the centre line
  const body = 22 * smoothstep(0.42, 0.85, u); // convex ice; the debris-covered margins stay low
  const snout = smoothstep(GLACIER.snoutZ + 10, GLACIER.snoutZ - 25, z); // the snout's ice cliff
  const top = smoothstep(GLACIER.topZ - 60, GLACIER.topZ, z); // hands over to the icefall
  return body * snout * top + 0.8 * snout * top;
}

/** The icefall: chaotic steps of ice between the glacier and the spur, west of the Stairs. The
 *  seracs and the climbers' ladders are scenery; this is the ground under them. */
function icefall(x: number, z: number) {
  if (z > -1900 || z < -2560 || x < -260 || x > 150) return 0;
  const wob = 30 * nA.noise(x * 0.005, z * 0.005);
  const k = smoothstep(-1900, -1990, z + wob) * smoothstep(-2560, -2470, z) * smoothstep(-260, -210, x - wob) * (1 - smoothstep(105, 145, x));
  return k * (6 + 9 * nB.ridge(x * 0.03, z * 0.03, 3) + 4 * nA.noise(x * 0.08, z * 0.08));
}

// ------------------------------------------------------------------ the Stairs' rib

/** The rib the Stairs zig-zag up: its ground is interpolated from the road itself, so the
 *  hairpins sit on the land (no cuts or fills), with rock steps between the legs. In the game,
 *  bake this into a 4 m grid once at load. */
function stairsRib(x: number, z: number) {
  let sw = 0, sy = 0, dmin = Infinity;
  for (const p of STAIRS.pts) {
    const d2 = (x - p[0]) ** 2 + (z - p[1]) ** 2;
    if (d2 < dmin) dmin = d2;
    const w = 1 / (d2 + 16) ** 2;
    sw += w; sy += w * p[2];
  }
  return sy / sw + 2.2 * nB.ridge(x * 0.02, z * 0.02, 2) * smoothstep(14, 40, Math.sqrt(dmin));
}
const RIB = { x0: 115, x1: 415, z0: -2495, z1: -1925, soft: 35 };
function ribMask(x: number, z: number) {
  const dx = Math.max(RIB.x0 - x, 0, x - RIB.x1), dz = Math.max(RIB.z0 - z, 0, z - RIB.z1);
  return 1 - smoothstep(0, RIB.soft, Math.hypot(dx, dz));
}

// ------------------------------------------------------------------ slots (crevasse, rift, bay)

/** Where (x, z) is relative to a slot: r = distance from its axis (rounded past the head),
 *  w = its half width there. Null when well past either end. */
function slotFrame(s: Slot, x: number, z: number) {
  const ax = s.from[0], az = s.from[1], dx = s.to[0] - ax, dz = s.to[1] - az;
  const L = Math.hypot(dx, dz);
  const t = ((x - ax) * dx + (z - az) * dz) / (L * L);
  if (t < -0.3 || t > 1.15) return null;
  const across = Math.abs((x - ax) * dz - (z - az) * dx) / L;
  const past = t < 0 ? -t * L : 0;
  return { r: Math.hypot(across, past), w: knots(s.width, clamp(t, 0, 1)), t };
}
/** Cut a slot: sheer walls (a slightly convex lip), its floor far below. */
function slotCut(s: Slot, x: number, z: number, h: number) {
  const f = slotFrame(s, x, z);
  if (!f) return h;
  const w = f.w * (1 + 0.08 * nB.noise(x * 0.05, z * 0.05));
  if (f.r >= w) return h;
  const u = clamp((f.r - w * 0.6) / (w * 0.4), 0, 1);
  return Math.min(h, lerp(s.floor, h, u * u * u));
}

// ------------------------------------------------------------------ the tarn

/** The turquoise tarn below the glacier's snout, west of the road; half frozen. Its bay runs east
 *  under the circuit's west road, where the Tarn Gate glides across it. Decor water (a plane at
 *  TARN.water): walls keep every road's cars out of it. */
export const TARN = { x: -200, z: -1000, rx: 120, rz: 170, water: 112 };
function tarnBowl(x: number, z: number, h: number) {
  const r = Math.hypot((x - TARN.x) / TARN.rx, (z - TARN.z) / TARN.rz);
  let k = 1 - smoothstep(0.85, 1.15, r);
  const b = slotFrame(TARN_BAY, x, z);
  if (b) k = Math.max(k, 1 - smoothstep(b.w * 0.75, b.w * 1.1, b.r));
  if (k <= 0) return h;
  return lerp(h, TARN.water - 5, k);
}

// ------------------------------------------------------------------ the spur

/** The spur closes the valley: an ice-capped ridge whose saddle (400 m) sits over the Blue
 *  Cathedral and frames the summit from the start; it rises east and west into the valley walls. */
export const CREST_Z = -2700;
const SADDLE_X = 205;
function crestY(x: number) {
  const a = Math.abs(x - SADDLE_X);
  const line = 400 + 190 * smoothstep(110, 520, a) + 18 * nA.noise(x * 0.004, 3.1) - 1000 * smoothstep(1500, 2600, a);
  const fl = knots(FLOOR_Z, CREST_Z);
  return Math.max(line, fl + wallRise(x, CREST_Z, fl)); // the walls meet the spur: never a step
}
/** South of the crest: the ice cap (36 %) for 150 m, then a steep ice face (130 %) down to the
 *  valley; round the portal a granite buttress whose face stands 33 m over the bore (z -2482). */
function spurSouth(x: number, z: number, crest: number) {
  const dz = z - CREST_Z;
  const cap = crest - 0.36 * dz;
  const face = crest - 0.36 * Math.min(dz, 150) - 1.3 * Math.max(0, dz - 150); // the ice cap, then a steep ice face
  // the granite buttress the portal is cut into: 180 m wide, its face 33 m tall at z -2482
  const k = 1 - smoothstep(70, 110, Math.abs(x - 220));
  if (k <= 0) return face;
  const band = knots([[-2530, 337], [-2496, 293], [-2482, 290], [-2476, 0]], z);
  return Math.min(cap, Math.max(face, lerp(face, band, k)));
}

/** The spur's north edge, walked with the spur on the right: its north cliff from the west,
 *  curling round the inside of the Sky Ledge's first bend (the mouth's east jamb), along the right
 *  of the ledge 13 m from the road's centre line, round the outside of the rift's head, then east,
 *  leaving the far rim and the arete open to the East Cwm. */
const NORTH_CLIFF: [number, number][] = [
  [-1500, -2820], [-900, -2834], [-300, -2856], [100, -2870], [150, -2874], [187, -2881], [190, -2896],
  [199, -2911], [258, -2923], [294, -2944], [309, -2983], [335, -2996], [500, -3004], [900, -3020], [1600, -3000],
];
/** signed distance to the cliff line: + inside the spur (right of the walk), - outside */
function cliffSide(x: number, z: number) {
  let best = Infinity, sign = 1;
  for (let i = 1; i < NORTH_CLIFF.length; i++) {
    const [ax, az] = NORTH_CLIFF[i - 1], [bx, bz] = NORTH_CLIFF[i];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best - 1e-6) {
      best = d;
      sign = dx * (z - pz) - dz * (x - px) >= 0 ? 1 : -1; // right of the walk (+z is right of +x)
    }
  }
  return best * sign;
}
/** North of the crest: the spur's north face (30 %) down to its cliff line, then sheer to the basins. */
function spurNorth(x: number, z: number, crest: number) {
  const face = crest - 0.3 * (CREST_Z - z);
  const s = cliffSide(x, z);
  if (s >= 6) return face;
  if (s >= 0) return face - (6 - s) * 3;
  return face - 30 + s * 12; // sheer: the ice cliff over the cave mouth, the ledge's rock wall
}

// ------------------------------------------------------------------ north of the spur

/** The Cwm and the East Cwm: basins far under the cloud deck either side of the arete. */
function basins(x: number, z: number) {
  return -260 + 30 * nA.fbm(x * 0.002, z * 0.002, 3);
}

/** The ground the road spine holds up north of the spur: level with the road for 14 m either side
 *  of its centre line (40 m on the Roof Col), then cliffs falling 2.4:1 with buttresses. */
function spine(x: number, z: number) {
  const S = ROAD_SPINE;
  if (x < S.minx - 300 || x > S.maxx + 300 || z < S.minz - 300 || z > S.maxz + 300) return -1e9;
  let best = Infinity, y = 0;
  for (let i = 1; i < S.pts.length; i++) {
    const a = S.pts[i - 1], b = S.pts[i];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1);
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best) { best = d; y = lerp(a[2], b[2], t); }
  }
  const shelf = 14 + 26 * S.wideAt(x, z);
  if (best <= shelf) return y;
  const cliff = 2.4 + 0.8 * nB.noise(x * 0.02, z * 0.02);
  return y - (best - shelf) * cliff + 6 * nA.ridge(x * 0.03, z * 0.03, 2) * smoothstep(0, 10, best - shelf);
}

// ------------------------------------------------------------------ the massif

/** A pyramid with sharp ridges: height falls with the largest distance along its face normals
 *  (bearings in degrees: 0 north, 90 east), with flutes and rock bands lower down. */
function pyramid(x: number, z: number, ax: number, az: number, ay: number, slope: number, faces: number[], rough: number) {
  let d = -Infinity;
  for (const b of faces) {
    const r = (b * Math.PI) / 180;
    d = Math.max(d, (x - ax) * Math.sin(r) - (z - az) * Math.cos(r));
  }
  const n = rough * (nA.ridge(x * 0.004, z * 0.004, 4) - 0.35) * smoothstep(0, 400, d);
  return ay - Math.max(0, d) * slope + n;
}

/** The summit: three faces (SE, SW, N), its south ridge pointing down the valley, so a low sun
 *  splits it into a lit west face and a shadowed east face. 1200 m up, 6 km from the start,
 *  2.7 km past the finish; its plume streams east. */
export const SUMMIT = { x: -80, z: -6000, y: 1200 };
/** the Wall: a long serrated ridge east of the summit, joined to it by a col */
const WALL: [number, number, number][] = [[230, -5830, 700], [700, -5560, 960], [1150, -5370, 900], [1700, -5160, 940], [2300, -4900, 820], [2900, -4620, 640]];
function ridgeLine(x: number, z: number, pts: [number, number, number][], slope: number, jag: number) {
  let best = Infinity, y = -1e9;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const dx = b[0] - a[0], dz = b[1] - a[1], l2 = dx * dx + dz * dz;
    const t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / l2, 0, 1);
    const d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t);
    if (d < best) { best = d; y = lerp(a[2], b[2], t); }
  }
  return y + jag * (nB.ridge(x * 0.006, z * 0.006, 3) - 0.4) - best * slope;
}
/** the Lantern: a fluted spire rising out of the cloud sea due south of the start (bearing 170 from
 *  the grid, 3.5 km), behind the car in the grid and hero shots and ahead on the circuit's west road */
export const LANTERN = { x: 600, z: 3500, y: 780 };
function massif(x: number, z: number) {
  let h = pyramid(x, z, SUMMIT.x, SUMMIT.z, SUMMIT.y, 0.78, [135, 235, 0], 50);
  h = Math.max(h, ridgeLine(x, z, WALL, 0.95, 60));
  h = Math.max(h, pyramid(x, z, -1650, -4300, 880, 1.05, [20, 140, 260], 40)); // the West Spire
  h = Math.max(h, pyramid(x, z, LANTERN.x, LANTERN.z, LANTERN.y, 1.35, [60, 180, 300], 30)); // the Lantern
  return h;
}

// ------------------------------------------------------------------ everything

/** Natural terrain height (before road carving). */
export function naturalHeight(x: number, z: number): number {
  let h: number;
  if (z > CREST_Z) {
    const floor = floorY(x, z);
    // moraine hummocks; calmer on the glacier's margin, where both glides cross the ground
    const amp = lerp(0.6, 2.2, smoothstep(-1650, -1500, z));
    h = floor + amp * nB.fbm(x * 0.013, z * 0.013, 3) + wallRise(x, z, floor);
    const g = glacierAt(x, z);
    if (g > 0) h = Math.max(h, floor + g);
    h += icefall(x, z);
    const m = ribMask(x, z);
    if (m > 0) h = lerp(h, stairsRib(x, z), m);
    h = tarnBowl(x, z, h);
    h = slotCut(CREVASSE, x, z, h);
    if (z < -2200) h = Math.max(h, spurSouth(x, z, crestY(x)));
  } else {
    h = Math.max(basins(x, z), spine(x, z), spurNorth(x, z, crestY(x)));
    h = slotCut(SKY_RIFT, x, z, h);
  }
  return Math.max(h, massif(x, z));
}

/** What the ground is, for the terrain colours and the scenery scatter. */
export type EverestBiome = 'pasture' | 'moraine' | 'snow' | 'rock' | 'glacier' | 'icefall' | 'icecap' | 'tarn' | 'crevasse' | 'rift';
export function biomeAt(x: number, z: number, h = naturalHeight(x, z)): EverestBiome {
  if (Math.hypot((x - TARN.x) / TARN.rx, (z - TARN.z) / TARN.rz) < 0.92) return 'tarn';
  const c = slotFrame(CREVASSE, x, z);
  if (c && c.r < c.w && z > CREST_Z) return 'crevasse';
  const r = slotFrame(SKY_RIFT, x, z);
  if (r && r.r < r.w && z < CREST_Z) return 'rift';
  if (z > CREST_Z && glacierAt(x, z) > 0.5) return 'glacier';
  if (z > CREST_Z && icefall(x, z) > 2) return 'icefall';
  if (z < -2500 && z > -2880 && Math.abs(x - SADDLE_X) < 360 && h > 300) return 'icecap';
  if (h > 420) return 'snow';
  if (z < CREST_Z || z > 900 || outside(x, z) > 40) return 'rock'; // z > 900: the Lantern's flanks
  return z > -560 ? 'pasture' : 'moraine';
}
```

`everestShape.ts`: the road-shaped parts of the land (spine, rib, crevasse, rift, bay). In the game these should come from the built `Track`.

```ts
// Shapes the Everest terrain takes from the roads: the road spine on the north side (ledges, the
// arete, the col), the Stairs' rib, the crevasse, the Sky Rift and the tarn's bay. Computed from the
// route plan, so road and land always agree. In the game these come from the route's points.
import { sprintTurtle, circuitTurtle } from './plan';
import { sprintY, STAIRS_FROM, RUNOFF_LEGS } from './everestProfile';

const sp = sprintTurtle();
const ci = circuitTurtle();
const D = sp.t.dense;

function sub(from: number, to: number, every: number) {
  const out: [number, number, number][] = [];
  for (let s = from; s <= to; s += every) {
    const p = D[Math.min(D.length - 1, Math.round(s))];
    out.push([p.x, p.z, sprintY(p.s)]);
  }
  return out;
}

/** The north side's road, from just inside the cave mouth to past the run-off's end (x, z, y). */
const spinePts = sub(3640, 4308, 6);
{
  // the run-off, integrated as the Track builds it: curvature (1/km) and grade ramp linearly over
  // each leg from where the last one left them (at the road's end: the road's own, ~0 and 1/30)
  const last = D[D.length - 1];
  let a = last.a, x = last.x, z = last.z, y = sprintY(4308);
  let c = 0, g = (sprintY(4308) - sprintY(4278)) / 30, s = 0;
  for (const leg of RUNOFF_LEGS) {
    const c0 = c, g0 = g;
    for (let k = 1; k <= leg.len; k++) {
      const u = k / leg.len;
      a += (c0 + (leg.curv - c0) * u) / 1000; x += Math.cos(a); z += Math.sin(a); y += g0 + (leg.grade - g0) * u;
      if (++s % 6 === 0) spinePts.push([x, z, y]);
    }
    c = leg.curv; g = leg.grade;
  }
}
const FINISH = sp.t.marks.find((m) => m.name.startsWith('finish line'))!;
export const ROAD_SPINE = {
  pts: spinePts,
  minx: Math.min(...spinePts.map((p) => p[0])), maxx: Math.max(...spinePts.map((p) => p[0])),
  minz: Math.min(...spinePts.map((p) => p[1])), maxz: Math.max(...spinePts.map((p) => p[1])),
  /** 1 on the Roof Col (40 m shelves for the crowd and the gantry), 0 elsewhere */
  wideAt(x: number, z: number) {
    const d = Math.hypot(x - (FINISH.x - 2), z - (FINISH.z - 10));
    return 1 - Math.min(1, Math.max(0, (d - 35) / 40));
  },
};

/** The Stairs' road (x, z, y) every 6 m: the rib's ground is interpolated from it. */
export const STAIRS = { pts: sub(STAIRS_FROM - 30, 3262, 6) };

export interface Slot {
  /** the closed, rounded head */
  from: [number, number];
  /** the far end (open into a basin, or pinched out) */
  to: [number, number];
  /** half width (m) along the slot, t = 0 at the head, 1 at the far end */
  width: [number, number][];
  /** height of the slot's floor */
  floor: number;
}

const cv = sp.crevasse, sk = sp.sky;
/** The crevasse across the glacier: its head inside the detour's head bend, running west across the
 *  glide line into the glacier, where it pinches out. */
export const CREVASSE: Slot = {
  from: [cv.headCentre[0] + 4, cv.headCentre[1]],
  to: [cv.headCentre[0] - 360, cv.headCentre[1] - 14],
  width: [[0, 27], [0.25, 29], [0.6, 22], [1, 3]],
  floor: 98,
};
/** The Sky Rift: its head inside the Sky Ledge's head bend, running west under the glide and out
 *  into the Cwm, where it opens wide. Its floor is far under the cloud deck. */
const rdx = sk.lineCross[0] - sk.headCentre[0], rdz = sk.lineCross[1] - sk.headCentre[1];
const rl = Math.hypot(rdx, rdz);
export const SKY_RIFT: Slot = {
  from: [sk.headCentre[0] + 2 * rdx / rl, sk.headCentre[1] + 2 * rdz / rl],
  to: [sk.headCentre[0] + 420 * rdx / rl, sk.headCentre[1] + 420 * rdz / rl],
  width: [[0, 27], [0.3, 29], [0.55, 40], [1, 120]],
  floor: -220,
};
const tn = ci.tarn;
/** The tarn's bay: from the lake east under the Tarn Gate's glide to its head inside the detour. */
export const TARN_BAY: Slot = {
  from: [tn.headCentre[0] + 2, tn.headCentre[1]],
  to: [tn.headCentre[0] - 150, tn.headCentre[1]],
  width: [[0, 25], [0.5, 27], [1, 40]],
  floor: 0, // unused: the bay is shaped by the tarn's bowl
};
export const PLAN = { sprint: sp, circuit: ci };
```

`everestProfile.ts`: the sprint's designed height profile and the run-off legs.

```ts
// Road heights for the sprint (s along the turtle's road, y in metres). Before the Stairs the road
// follows the valley floor (floorY); from the Stairs on it has an explicit, designed profile.
// The Stairs: legs at 12 %, hairpins at 6.5 %; the rock bore and the Blue Cathedral at 8.5 %;
// the Sky Ledge eases down round the rift; the arete climbs 5.4 % to the Roof Col.
export const STAIRS_FROM = 2313;
export const SPRINT_PROFILE: [number, number][] = [
  [2313, 162], [2381, 166.8], [2541, 186], [2596, 189.5], [2766, 209.9], [2821, 213.4], [2990, 233.7],
  [3045, 237.2], [3145, 249.2], [3213, 254], [3253, 257.2], [3323, 263.2], [3609, 287.5], [3659, 291.7],
  [3669, 292], [3800, 290.2], [4041, 288.5], [4065, 288.6], [4278, 300], [4308, 301],
];
export function sprintY(s: number) {
  const k = SPRINT_PROFILE;
  if (s <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (s <= k[i][0]) {
    const [s0, y0] = k[i - 1], [s1, y1] = k[i];
    return y0 + ((y1 - y0) * (s - s0)) / (s1 - s0);
  }
  return k[k.length - 1][1];
}

/** The sprint's run-off past the finish: it carries on along the arete, bending gently left and
 *  easing down. Shared by the RouteDef and the terrain's road spine, so the shelf follows the road. */
export const RUNOFF_LEGS = [
  { len: 60, curv: -1.0, grade: 0 },
  { len: 120, curv: -1.0, grade: -0.01 },
  { len: 120, curv: -1.0, grade: -0.01 },
];
```

`everestRoutes.ts`: the two `RouteDef`s.

```ts
// The Everest routes as RouteDefs (the game's format). Points come from the turtle plan; heights
// follow the valley floor up to the Stairs, then the designed profile (everestProfile.ts).
import type { RouteDef, RoutePoint } from './track';
import { sprintTurtle, circuitTurtle } from './plan';
import { sprintY, STAIRS_FROM, RUNOFF_LEGS } from './everestProfile';
import { floorY } from './everestTerrain';

const r1 = (v: number) => Math.round(v * 10) / 10;

export function windhorseAscent(): RouteDef {
  const { t, crevasse, sky } = sprintTurtle();
  const points: RoutePoint[] = t.pts.map((p) => ({
    x: r1(p.x), z: r1(p.z), y: r1(p.s < STAIRS_FROM ? floorY(p.x, p.z) : sprintY(p.s)),
  }));
  return {
    id: 'windhorse', name: 'Windhorse Ascent', area: 'Chomolungma, High Himalaya', theme: 'mountain',
    closed: false, points, width: 14, barrier: 'stone',
    wingGates: [
      { launch: [r1(crevasse.launch[0]), r1(crevasse.launch[1])], land: [r1(crevasse.land[0]), r1(crevasse.land[1])] },
      { launch: [r1(sky.launch[0]), r1(sky.launch[1])], land: [r1(sky.land[0]), r1(sky.land[1])] },
    ],
    checkpointSpacing: 330, minY: 6, bridgeAbove: 9,
    // metres along the road (s from the turtle; the Track's own s differs by under 1 %)
    barrierZones: [
      { from: 1016, to: 1430, kind: 'wood' },      // base camp: timber crowd rails and expedition banners
      { from: 3254, to: 3656, kind: 'concrete' },  // the rock bore and the Blue Cathedral (proposed 'ice')
      { from: 3656, to: 4042, kind: 'none' },      // the Sky Ledge: rock wall on the right, the rift on the left
      { from: 4042, to: 4232, kind: 'none' },      // the Roof Col arete: drops on both sides
    ],
    driftZones: [
      { from: 652, to: 936, name: 'The Yak Bends' },
      { from: 2480, to: 3060, name: 'The Stairs' },
      { from: 3324, to: 3610, name: 'The Cathedral S' },
    ],
    runoff: { stopAt: 180, bridgeAbove: 14, legs: RUNOFF_LEGS }, // along the arete; the terrain's spine follows it
  };
}

export function baseCampCircuit(): RouteDef {
  const { t, tarn } = circuitTurtle();
  const pts = t.pts.slice(0, -1); // the lap's last point is the first one again
  const points: RoutePoint[] = pts.map((p) => ({ x: r1(p.x), z: r1(p.z), y: r1(floorY(p.x, p.z)) }));
  return {
    id: 'basecamp', name: 'Base Camp Circuit', area: 'Chomolungma, High Himalaya', theme: 'mountain',
    closed: true, points, width: 14, barrier: 'stone',
    wingGates: [{ launch: [r1(tarn.launch[0]), r1(tarn.launch[1])], land: [r1(tarn.land[0]), r1(tarn.land[1])] }],
    checkpointSpacing: 300, minY: 6,
    barrierZones: [
      { from: 0, to: 330, kind: 'wood' },           // base camp (the line, the kicker)
      { from: 1170, to: 1300, kind: 'none' },       // the tarn shore after the gate: open to the water on the right
      { from: 1880, to: 2117, kind: 'wood' },       // base camp, back to the line
    ],
    driftZones: [
      { from: 342, to: 520, name: 'The Snout Hairpin' },
      { from: 1457, to: 1931, name: 'Mani Sweep and the Yak Bends' },
    ],
  };
}

export const EVEREST_ROUTES: Record<string, () => RouteDef> = { windhorse: windhorseAscent, basecamp: baseCampCircuit };
```

---

## 4. Placement map

See `map-everest-routes.png` and `map-everest-area.png`.

**Clearance** is the game's `itemClearance` against both roads and both routes' glide corridors: SCENERY_CLEARANCE 4 m from the corridor, and 4.6 + 4 m from a glide line. The lowest value is listed. **0 items are closer than 4 m.**

**Sides** are as driven on the sprint (heading 000 north of the start), unless marked "circuit".

| Item | Centre (x, z) | Size | Side and distance | Clearance |
|---|---|---|---|---|
| **The start** | | | | |
| Windhorse Gompa: assembly hall, courtyard and golden roofs; its steps face the road | (64, 36) | 48 × 40 m, 24 m tall (r 30) | right of the grid, 64 m | 20.5 m |
| Prayer-wheel colonnade: 7 roofed bays along the gompa wall, with a gap at the gate (z 14–25) | x 18, z 80…−8 | r 2.4, 3 m tall | right, 18 m | 6.0 m |
| Start crowd, east: monks and pilgrims at the gompa gate | (18, 19.5) | r 3 | right, at the line | 5.4 m |
| Start crowd, west: tea-house terrace | (−20, 22) | r 4 | left, at the line | 6.4 m |
| Tea-house village: 14 stone lodges with painted window frames and tin roofs, on terraces | (−62, 30) | r 40, 9 m tall | left, 22–100 m | (zone) |
| Kani gate, over the old foot path | (−26, −40) | r 5, 11 m tall | left, 26 m | 11.4 m |
| **The White Chorten**: stupa with a gilt spire | (27, −96) | 14 m base, 19 m tall | right, s 156 | 8.4 m |
| Mani wall: carved mantra stones, small chortens at each end | x 19.5, z −150…−400 | 250 m long, 2 m tall | right | 7.9 m |
| Chorten Corner: a chorten at T1's apex, flag lines to a pole further inside | (32.5, −485.7) | r 4.5, 9 m tall | right (inside of T1) | 9.0 m |
| **The Yak Bends and base camp** | | | | |
| Yak pasture: 24 yaks, a black yak-hair tent | (150, −655) | r 45 | inside the Yak Bends | (zone; yaks 6 m from the walls) |
| Stone corral | (250, −700) | r 12 | right | 48.7 m |
| **Base camp**: 80 expedition tents (orange and yellow), a mess dome and stone walls | (270, −985) | x 215–330, z −820..−1150 | right of the base-camp straight, 18 m and on | (zone) |
| Puja altar and prayer-flag mast; flag lines radiate over the tents, never over the road | (232, −1075) | 14 m tall | right, 35 m | 20.9 m |
| Base-camp crowds: timber rails, about 120 people | (218, −1120) and (177, −1100) | r 6 each | both sides, 35 m before the kicker | 4.9 m |
| Circuit start/finish crowds | (222, −958) and (173, −962) | r 6 each | both sides of the circuit's line | 8.9 m |
| **Moraine Kicker** (ramp) | (197.5, −1152.9) | 14 × 10 m | on the road, heading 000 | (on the road) |
| Kicker Ring | (197.5, y 138, −1194.9) | 9 m across | over the road | (on the road) |
| Helipad: stone pad, painted H, windsock | (295, −1215) | r 12 | right, 97 m | 72.0 m |
| **The glacier** | | | | |
| The snout: a 22 m ice cliff with a meltwater ice portal | (−55, −1410) | x −250..140 | left; 50 m north of the circuit's Snout Hairpin | 106 m |
| Chorten on the outside of the Snout Hairpin | (147.5, −1374) | r 4, 8 m tall | circuit, right (outside) | 6.0 m |
| **Serac Kicker** (ramp) | (171.3, −1372.9) | 14 × 9 m | on the road, heading 338 | (on the road) |
| Ice pinnacles and seracs (the Pinnacle Slalom): 40 instanced, 6–15 m tall | (85, −1580) | r 55, x 20..150 | left of the glacier run | (zone; keep each ≥ 4 m) |
| Crevasse Gate crowd: timber platform on the moraine | (196, −1697) | r 7 | right of the run-up | 13.7 m |
| Ladder bridge across the crevasse | (50, −1820) | r 3 | 115 m west of the glide line | 105 m |
| **The Stairs and the spur** | | | | |
| The icefall: seracs, ladders, fixed ropes, climbers' headlamps at night | (−40, −2230) | r 160; x −250..140, z −1960..−2520 | left of the Stairs | (zone) |
| Chortens on the outside of hairpins 1 and 3 | (380, −2095) and (380, −2326) | r 4, 8 m tall | right (outside of left hairpins) | 4.5 and 4.4 m |
| **The portal**: rock bore with a timber frame and butter lamps | (219.9, −2484.3) | bore 22 × 10 m; face 33 m above | on the road, heading 000 | |
| **The Blue Cathedral**: ice cave with stalactites, stalagmites and frozen falls | centre (171.0, −2688.1) | 286 m of road; 70–90 m wide, 30–45 m tall | around the road, heading 351 | (keep stalagmites ≥ 4 m from the corridor) |
| **The Sky Gate**: the cave-mouth arch | (172.7, −2877.9) | 30 m wide, 23 m tall | on the road, facing 350 | |
| Sky Gate crowd: rock balcony cut into the spur | (193.9, −2902.1) | r 3, 6 m above the road | right (inside the ledge's first bend) | 5.1 m |
| Prayer-flag lines across the Sky Rift: 3 lines, near rim to far rim | (215, −2977) | x 205–230 | right of the glide, 50–75 m | 32.4 m |
| Chorten at the rift's head | (315.3, −2958.2) | r 4 | right (outside of the head bend) | 9.0 m |
| **The Roof Col** | | | | |
| Finish gantry: timber, hung with prayer flags | (127.6, −3282.4) | across the road | heading 354 | |
| Roof Col crowd platforms | (100, −3290) and (156, −3276) | r 9 each, on the 40 m shelf | both sides at the line | 8.1 and 9.0 m |
| Darchor: a 16 m prayer-flag mast; lines run east and south, never over the road | (166, −3300) | r 3 | right, past the line | 23.5 m |
| **The circuit's west side** | | | | |
| Tarn Gate crowd | (−40, −1045) | r 5 | circuit, left of the run-up | 5.8 m |
| **The turquoise tarn**, half frozen | (−200, −1000) | 240 × 340 m, water at 112 | circuit, right | (water) |
| Prayer-flag cairns on the tarn's south shore | (−205, −820) | r 3 | circuit, right | 128.6 m |
| Mani walls round the Mani Sweep | arc R81 about (−0.3, −570.7) | 4 sections | circuit, outside (right) | 8.2–8.8 m |
| **Far scenery** | | | | |
| The summit pyramid, with its plume streaming east 1.5–3 km | (−80, −6000) | 1,200 m | 6.0 km from the start, 2.7 km past the finish | |
| The Wall | (1150, −5370) | 640–960 m | north-east | |
| The West Spire | (−1650, −4300) | 880 m | north-west | |
| The Lantern | (600, 3500) | 780 m | due south, behind the start | |

### Sightlines (`out-checks.txt`, `out-horizon.txt`)

"In view" is how much of the massif shows above the foreground.

| From | Summit distance | Elevation | Off the road | Foreground horizon | In view |
|---|---|---|---|---|---|
| Grid (front row) | 6.02 km | 10.3° | 1° left | 7.3° | top 329 m, framed in the spur's saddle |
| T1 braking | 5.56 km | 11.1° | 1° left | 8.6° | 253 m |
| Base camp | 5.07 km | 12.0° | 3° left | 8.9° | 281 m |
| Moraine Kicker | 4.86 km | 12.4° | 3° left | 9.8° | 228 m |
| Crevasse run-up | 4.30 km | 13.6° | 3° left | 13.5° | 3 m: it sinks behind the spur |
| Top of the Stairs | 3.57 km | 14.8° | 4° left | 43.2° | **hidden** |
| Portal | 3.53 km | 14.9° | 5° left | 80.0° | **hidden** |
| **Cave mouth (Sky Gate)** | 3.13 km | **16.2°** | 6° right | 1.1° | **846 m** |
| Sky Gate glide apex | 3.04 km | 16.5° | 6° right | 0.3° | 886 m |
| Far rim | 2.99 km | 16.9° | 80° right | 2.1° | 799 m |
| Roof Col finish | 2.74 km | 18.2° | 2° right | 0.8° | 859 m |

The chase camera's frame top sits about 21–30° up, so the summit is in frame wherever it is in view.

**The Lantern:**

| From | Bearing | Distance | Top at | In view |
|---|---|---|---|---|
| Grid | 170 | 3.52 km | 10.9° | 497 m (behind the car) |
| Circuit west road | 172 | 4.55 km | 8.3° | 284 m |
| Mani Sweep | 171 | 4.15 km | 9.2° | 497 m |

### Horizon in every direction

The highest elevation along each bearing, out to 9 km.

**From the grid (sprint start, y 102.5):**

| Bearing | Horizon | What fills it |
|---|---|---|
| 000 | 10.0° | the summit pyramid, 6.1 km, above the spur's saddle |
| 045 | 22.2° | |
| 090 | 36.0° | the east wall: granite buttresses and snow gullies at 0.56 km |
| 135 | 23.7° | |
| 180 | 3° | the valley falling away to the cloud sea, with the Lantern rising out of it at 170 |
| 225 | 19.0° | |
| 270 | 38.6° | the west wall at 0.88 km |
| 315 | 25.7° | |

So the start feels like a deep canyon with one window north (the summit) and one south (the cloud sea and the Lantern).

**From base camp (circuit line, y 125.5):**

| Bearing | Horizon | What fills it |
|---|---|---|
| 000 | 10.7° | the summit (5.1 km) over the spur |
| 045–135 | 31–36° | walls |
| 180 | −0.4° | cloud sea |
| 225–315 | 22–24° | walls |

**From the cave mouth (y 293):**

| Bearing | Horizon | What fills it |
|---|---|---|
| 000 | 14.3° | the summit's flank |
| 045–225 | 54–73° | the spur's ice cliff, right beside the mouth: the east jamb and the ledge's rock wall |
| 270 | −1.5° | the Cwm's cloud sea |
| 315 | 10.6° | the West Spire's flank |

**From the Roof Col finish (y 301.5):**

| Bearing | Horizon | What fills it |
|---|---|---|
| 000 | 16.5° | the summit |
| 045 | 13.0° | the Wall |
| 090 | −1.5° | the East Cwm's cloud sea |
| 135 | 24.3° | the spur rising into the east wall, behind |
| 180 | 9.8° | the spur's crest, 0.58 km behind |
| 225 | 21.5° | the spur rising into the west wall |
| 270 | 0.0° | the West Spire's long ridge sinking into the cloud |
| 315 | 8.0° | the West Spire, about 16° at its top |

### Notes for the scenery builder

**Scatter density:**
- the start: flags, the village and the gompa;
- the Yak Bends: yaks, corrals and cairns;
- base camp: tents, flags, crowds and barrels;
- the glacier: pinnacles, ladders and flag poles;
- the Stairs: chortens, cairns and snow-pole lines;
- the cave: stalactites, stalagmites and frozen falls;
- the col: crowds and flags.

**Prayer flags** are long instanced strings of small quads with a 5-colour canvas atlas, swaying in the wind. They are the city's colour, so use many: about 1,500 flags on Medium, 600 on Low.

**Spindrift**: ground-hugging particle ribbons off the ridges and on the ledge, plus a long scrolling ribbon for the summit plume.

---

## 5. Start of the first race: what a judge sees in the first 30 seconds

**The city opens with Base Camp Circuit, not the sprint.** In its first 30 s the circuit shows every new mechanic: a ramp jump, a drift hairpin and a wing glide. The sprint's first flight comes at 36–43 s. The sprint follows as the city's headline event, with the Sky Gate reveal.

**Event: "Base Camp Dawn".** Circuit, 3 laps.
- Sweep from 5.9 to 7.1 h, `sunYaw −0.35`, so the sun rises in the ENE, on the driver's right on the base-camp straight.
- Weather: clear (cloud 0.15), with spindrift.
- Sunrise (hour 6.2) falls at 25 % progress: that is the Mani Sweep's exit on lap 1, where the road turns you to face the sunrise (heading 055).

Times below are from GO, for the D-class starter, with A class in brackets (`split-basecamp-*.txt`).

**−3.2 to 0 s, the countdown.** The grid sits on the base-camp straight, heading north, 6–26 m behind the start/finish gantry.
- **Overhead:** the gantry, timber hung with prayer flags.
- **Right:** cheering crowds on the base-camp wall, then 80 tents glowing orange from inside in the blue pre-dawn light, and the puja mast's flag lines over them.
- **Left:** the timber stand.
- **Ahead:** the Moraine Kicker's timber ramp, about 200 m away, with flag poles, and the Kicker Ring glowing beyond it. Further on, left, the glacier's blue ice cliff.
- **Ahead and above:** the spur's ice-capped saddle on the horizon at about 9°, and above it **the summit**, 5.1 km away and 12° up, its top catching the first pink light (§6, alpenglow), with its plume streaming right.
- **Both sides:** the valley walls rise 36° into a cobalt sky with the last stars.

**0–10 s (0–8).** GO: the pack accelerates up the straight between the crowd rails at the kicker.

**10.4 s (8.0): the Moraine Kicker.** The car leaves the lip at 142 km/h (190) and the wing unfolds.
- It aims through the Kicker Ring 42 m on, about 2 s in the air.
- The helipad's windsock passes on the right.
- It lands with the landing boost on the flat.
- The rivals launch around you: "the whole pack in the air under the summit" is the shot.

**14.5 s (11.7): the Snout Hairpin.** A 180° left at R50 at the foot of the glacier's 22 m blue ice cliff, with a chorten on the outside. It is the first drift zone, and the boost bar fills.

**15–26 s (12–23): down the west side.** The S-bend carries you across to the west side of the valley.
- The valley opens down its whole length: the turquoise, half-frozen tarn ahead.
- Beyond it, the cloud sea fills the valley's mouth, with the Lantern's fluted spire rising out of it on the southern horizon.
- Prayer-flag cairns stand on the shore.

**26–33 s (23–29).** The left bend onto the west road. The Tarn Gate's crowd cheers from its stand on the left, and the gate's kickers rise.

**33.2 s (29.2): the Tarn Gate.** The car launches south at about 100 km/h and glides 180 m (6 s) over the tarn's open turquoise bay, through the Tarn Ring, with the Lantern ahead. It lands on the open shore, where there is no barrier.

So within 30 s the judge has seen the summit, prayer flags, base camp, a ramp jump with the pack airborne, an ice-cliff drift hairpin and the start of a wing glide over turquoise water. In an A-class car the glide starts at 29.4 s.

**If the sprint opens the city instead:**

| Time from GO (starter / A) | What happens |
|---|---|
| countdown | the gompa, the colonnade's monks, butter lamps and the summit framed dead ahead at 10° |
| 0–17 s / 0–13.5 | the 480 m Pilgrims' Straight past the White Chorten and the mani wall: a boost straight |
| 16.8 s / 13.5 | Chorten Corner |
| 21.6 s / 17.7 | the Yak Bends drift, among yaks |
| 35.9 s / 30.9 | base camp |
| 43.3 s / 36.2 | the first flight, at the Moraine Kicker |

It is beautiful, but the flight comes after 30 s.

**Proposed events for the city.** Each event's hours sweep during the race, as now.

| Event | Type | Route | Sweep | sunYaw | Weather | Note |
|---|---|---|---|---|---|---|
| Base Camp Dawn | circuit, 3 laps | basecamp | 5.9 → 7.1 | −0.35 | clear 0.15, spindrift | the opener (above) |
| **Windhorse Ascent** | sprint | windhorse | 17.3 → 18.6 | 0 | clear 0.2, spindrift | the headline. At the Sky Gate (85 % progress, hour 18.4) the sun is 9° up at bearing 260, on the left over the Cwm's gold cloud sea, and the summit's south-west face glows. |
| The Blue Cathedral | timeattack, balanced starter car | windhorse | 12.0 → 12.6 | 0 | clear 0.1 | noon: the cave at its most turquoise against white light outside |
| Yak Bends Drift | drift, 2 laps | basecamp | 14.8 → 15.6 | 0 | light snow | |
| Last Light on the Roof | sunset | windhorse | 18.4 → 19.1 | 0 | clear 0.2 | finish before the sun touches the cloud sea |
| Starlight Ascent | sprint | windhorse | 21.2 → 22.0 | 0 | clear 0.05 | the Milky Way over the summit, moonlit snow, headlamps on the icefall, the cave's glow pouring out of the mouth |

---

## 6. What the city needs from the framework, and its budget

1. **Per-city terrain.** The city supplies `naturalHeight` and `biomeAt` (`everestTerrain.ts`). Bake the Stairs' rib into a 4 m grid at load. `everestShape.ts`'s inputs should come from the built `Track` (route points, gates), not from the plan.
2. **No sea; a cloud deck instead.**
   - Turn off the sea plane, and the "below 0 is water" splash and respawn rules, for this city.
   - Add an animated cloud-top plane at y 60 that fades into the sky's horizon colour; it is the "sea".
   - The tarn needs a decor water plane (y 112, ellipse plus bay; turquoise, with a half-frozen ice sheet).
3. **`TunnelDef`** for sprint s 3254–3660 (sections in §3). It:
   - carves the slot through the spur;
   - builds an inner shell (rock in the bore; translucent-looking emissive turquoise ice in the cathedral, from a canvas-drawn strata atlas) with an outer cap;
   - adds the portal and mouth-arch kits;
   - clamps the camera inside;
   - switches the lighting inside: the sun off, a cool turquoise ambient and fog.
   - Its stalactites and stalagmites are instanced: 600 on Medium, 250 on Low. Stalagmites stay 4 m clear of the corridor.
4. **Real open edges.** Barrier `none` should optionally also remove the physical wall (a `none` with `open: true`, per side). That applies on the Sky Ledge (left side only) and the arête (both sides). The rule then needs an **auto-respawn**: more than 12 m below the road, or |lateral| > corridor + 15 m, for about 1 s, then a fade and a respawn on the road (the player has none today). Without this, `none` stays as it is now: invisible walls, still safe.
5. **`cutFade` zones**, so the Sky Ledge's rock wall stays vertical (s 3656–3850, the right side). Today's carve leans every cut back over up to 45 m.
6. **The far plane and fog.**
   - The summit is 6.0 km from the grid, but Medium's far plane is 3,600 m and FogExp2 0.0004 fogs out everything past about 3 km.
   - Either raise the far plane to about 7 km for this city on every preset, with FogExp2 about 0.0001 by day (70 % visible at 6 km), or draw the massif and the Lantern as a **backdrop**: one merged mesh of about 6k triangles, drawn right after the sky with its own far plane, fogged by distance.
   - The far terrain ring (512 m chunks within 4.2 km of the route's box) already covers the massif.
7. **New barrier kinds:** `snow` (snow-banked stone with marker poles; Low can use stone) and `ice` (blue ice kerbs, for the tunnel).
8. **Gameplay objects:**
   - **`RampDef`** `{ s or x/z, heading, width, length, lipHeight, lipAngle, kit }`; ramps launch the wing.
   - **`RingDef`** `{ x, y, z, heading, diameter }`.
   - Positions are in §2.3.
9. **Weather and sky:**
   - **snow:** the rain system with slow white flakes;
   - **spindrift:** wind ribbons;
   - **the summit plume:** a scrolling ribbon, 1.5–3 km long, streaming east;
   - **alpenglow:** a warm sun-coloured term in the terrain shader above y 600, strongest when the sun is between −3° and +6°, so the summit and the Wall glow first at dawn and last at dusk;
   - **a deeper cobalt zenith** for this city's sky.
10. **Scenery kits**, all procedural from primitives and canvas atlases:
    - religious: the gompa, prayer-wheel colonnade, chorten (3 sizes), mani wall, kani gate, darchor;
    - lodges and camp: tea-house lodge, expedition tent (dome and A-frame), mess dome;
    - glacier and ice: ice pinnacle and serac, stalactite and stalagmite, ladder bridge;
    - the rest: yak, flag strings, start and finish gantries (timber, flags), crowd stands.

**Budget** (estimates for the build sessions to check on Medium).

**Draw calls:**
- **The grid view**, about 160–190:
  - terrain: about 35 (near chunks plus the far ring);
  - road and walls: about 5;
  - gompa, colonnade and village (merged per material): about 8;
  - flags, crowds, chortens and mani wall (instanced): about 8;
  - sky, cloud deck, backdrop and plume: 4;
  - 6 cars: about 36;
  - shadows: about 40;
  - post-processing and effects: about 10.
- **Base camp:** 80 tents and about 1,500 flags, instanced into 4 draws.
- **Inside the cave:** the cheapest view, since nothing outside is visible except the arch.
- **Triangles in view:** about 300–450k:
  - terrain: 150k;
  - cars: 60k;
  - kits: 80k;
  - cave shell: about 35k;
  - stalactites: 600 × 40 = 24k.

**Low quality drops:** half the flags and crowds, 20 pinnacles, 250 stalactites, no snow or spindrift particles, and backdrop-only far scenery.

**Download size:** about 0 MB of assets. Everything is code and canvas atlases built at load. The city adds about 70 kB of TypeScript, so it doesn't affect the 40 MB first frame or the 150 MB total.

---

## Appendix A: RoutePoints (x, z, y)

These are the same points as in `routes.json`, where the full `RouteDef`s are. Heights come from `floorY` before the Stairs and from `everestProfile.ts` after them. The circuit's lap closes back to its first point.

```text
windhorse: 221 points (x, z, y)
[0, 60, 100], [0, 24, 100.4], [0, -16, 100.9], [0, -56, 101.3], [0, -96, 101.8], [0, -136, 102.3],
[0, -176, 102.7], [0, -216, 103.2], [0, -256, 103.7], [0, -296, 104.1], [0, -336, 104.6], [0, -376, 105.1],
[0, -416, 105.5], [0, -456, 106], [1, -468.7, 106.3], [4.1, -481.2, 106.6], [9, -492.9, 106.9], [15.8, -503.8, 107.1],
[24.3, -513.4, 107.3], [34.1, -521.5, 107.4], [58.7, -538.7, 107.9], [83.3, -555.9, 108.4], [92.3, -563.8, 108.6], [99.3, -573.5, 108.9],
[104.2, -584.5, 109.2], [106.5, -596.2, 109.5], [106.2, -608.2, 109.8], [103.4, -619.8, 110.1], [94.8, -643.3, 110.6], [92.1, -654.8, 110.8],
[92.2, -666.6, 111.2], [95.1, -678.1, 111.6], [100.5, -688.6, 112], [108.3, -697.5, 112.5], [117.9, -704.3, 113], [128.9, -708.7, 113.4],
[153, -715.2, 114.1], [163.5, -719.1, 114.4], [173.1, -724.9, 114.8], [181.5, -732.3, 115.3], [188.3, -741.2, 115.8], [193.4, -751.2, 116.2],
[196.5, -762, 116.6], [197.5, -773.1, 117], [197.5, -813.1, 118.5], [197.5, -853.1, 120], [197.5, -890.6, 121.4], [197.5, -928.1, 122.8],
[197.5, -965.6, 124.1], [197.5, -1003.1, 125.5], [197.5, -1040.6, 126.9], [197.5, -1078.1, 128.3], [197.5, -1115.6, 129.6], [197.5, -1153.1, 131],
[197.5, -1189.8, 132.3], [197.5, -1226.5, 133.7], [197.5, -1263.1, 135], [197.2, -1275.7, 135.8], [196.1, -1288.3, 136.5], [194.4, -1300.8, 137.2],
[192, -1313.2, 138], [188.9, -1325.4, 138.7], [185.2, -1337.5, 139.3], [180.8, -1349.3, 139.9], [163.9, -1391, 142], [147.1, -1432.7, 144.2],
[143, -1443.9, 144.7], [139.6, -1455.3, 145.4], [137.1, -1466.8, 146], [135.2, -1478.6, 146.6], [134.2, -1490.4, 147.3], [134, -1502.3, 148],
[134.5, -1514.1, 148.7], [135.8, -1525.9, 149.3], [137.9, -1537.6, 150], [145.5, -1573.5, 152.2], [153.1, -1609.3, 154.3], [160.7, -1645.2, 156.4],
[162.8, -1656.5, 157.1], [164.3, -1667.9, 157.7], [165.3, -1679.4, 158.4], [165.6, -1690.9, 159], [165.6, -1740.9, 159.9], [167.8, -1752.4, 160],
[174.3, -1762.1, 160.2], [184.1, -1768.6, 160.5], [195.6, -1770.9, 160.6], [220.6, -1770.9, 160.6], [245.6, -1770.9, 160.6], [255.6, -1772.1, 160.6],
[265.1, -1775.4, 160.6], [273.6, -1780.7, 160.7], [280.7, -1787.9, 160.7], [286.1, -1796.4, 160.8], [289.4, -1805.9, 160.9], [290.6, -1815.9, 161],
[289.4, -1825.9, 161], [286.1, -1835.5, 161.1], [280.7, -1844, 161.2], [273.6, -1851.1, 161.3], [265.1, -1856.5, 161.3], [255.6, -1859.8, 161.3],
[245.6, -1860.9, 161.3], [220.6, -1860.9, 161.3], [195.6, -1860.9, 161.3], [184.1, -1863.2, 161.2], [174.3, -1869.7, 161.1], [167.8, -1879.4, 161.1],
[165.6, -1890.9, 161.1], [165.6, -1920.9, 161.4], [165.6, -1950.9, 162], [166.6, -1962.2, 162.8], [169.8, -1973.1, 163.6], [175, -1983.2, 164.4],
[181.9, -1992.1, 165.2], [190.4, -1999.6, 166], [200.2, -2005.3, 166.8], [236.5, -2022.2, 171.6], [272.7, -2039.1, 176.4], [309, -2056, 181.2],
[345.2, -2072.9, 186], [351.6, -2077.3, 186.5], [356.3, -2083.5, 187], [358.8, -2090.8, 187.5], [358.8, -2098.6, 188], [356.3, -2105.9, 188.5],
[351.6, -2112.1, 189], [345.2, -2116.4, 189.5], [306.7, -2134.4, 194.5], [268.2, -2152.4, 199.6], [229.7, -2170.3, 204.7], [191.1, -2188.3, 209.8],
[184.7, -2192.6, 210.4], [180.1, -2198.8, 210.9], [177.6, -2206.2, 211.4], [177.6, -2213.9, 211.9], [180.1, -2221.2, 212.3], [184.7, -2227.4, 212.8],
[191.1, -2231.8, 213.3], [229.7, -2249.7, 218.4], [268.2, -2267.7, 223.5], [306.7, -2285.7, 228.6], [345.2, -2303.6, 233.7], [351.6, -2308, 234.2],
[356.3, -2314.2, 234.7], [358.8, -2321.5, 235.2], [358.8, -2329.3, 235.7], [356.3, -2336.6, 236.2], [351.6, -2342.8, 236.7], [345.2, -2347.1, 237.2],
[315, -2361.2, 241.1], [284.8, -2375.3, 245.1], [254.6, -2389.4, 249.1], [244.8, -2395.1, 250], [236.3, -2402.6, 250.8], [229.3, -2411.5, 251.6],
[224.2, -2421.6, 252.4], [221, -2432.5, 253.2], [219.9, -2443.8, 254], [219.9, -2483.8, 257.2], [219.9, -2518.8, 260.2], [219.9, -2553.8, 263.2],
[219.4, -2565.5, 264.2], [217.6, -2577.1, 265.2], [214.8, -2588.5, 266.2], [210.9, -2599.5, 267.1], [205.9, -2610.1, 268.1], [182.4, -2654.3, 272.4],
[177.1, -2665.9, 273.5], [173.1, -2678.1, 274.6], [170.6, -2690.6, 275.7], [169.6, -2703.3, 276.7], [170, -2716.1, 277.8], [171.9, -2728.8, 278.9],
[180.3, -2767.9, 282.3], [182.3, -2780, 283.4], [183.5, -2792.2, 284.4], [183.7, -2804.5, 285.4], [183, -2816.8, 286.5], [181.3, -2828.9, 287.5],
[172.6, -2878.2, 291.7], [170.9, -2888, 292], [171.2, -2900.5, 291.8], [176.2, -2912, 291.6], [185.2, -2920.6, 291.5], [196.9, -2925.1, 291.3],
[226.4, -2930.3, 290.9], [256, -2935.5, 290.5], [265.6, -2938.3, 290.3], [274.5, -2943, 290.2], [282.1, -2949.5, 290.1], [288.3, -2957.4, 290.1],
[292.7, -2966.4, 290], [295.1, -2976.1, 289.9], [295.5, -2986.1, 289.8], [293.8, -2996, 289.8], [290, -3005.3, 289.7], [284.4, -3013.7, 289.6],
[277.2, -3020.6, 289.6], [268.7, -3025.9, 289.5], [259.2, -3029.4, 289.4], [249.3, -3030.8, 289.4], [239.3, -3030.1, 289.3], [209.7, -3024.9, 289.1],
[180.2, -3019.7, 288.9], [167.7, -3019.9, 288.8], [156.3, -3025, 288.7], [147.6, -3034, 288.6], [143.1, -3045.6, 288.5], [134.4, -3094.9, 290],
[132.7, -3106.9, 290.6], [131.7, -3119.1, 291.3], [131.4, -3131.3, 291.9], [131.9, -3143.5, 292.6], [134.7, -3183.4, 294.7], [135.2, -3196.2, 295.4],
[135, -3209, 296.1], [134, -3221.8, 296.8], [130.9, -3251.6, 298.4], [127.7, -3281.4, 300], [124.6, -3311.3, 301]

basecamp: 121 points (x, z, y)
[197.5, -960, 123.9], [197.5, -998.6, 125.3], [197.5, -1037.3, 126.8], [197.5, -1075.9, 128.2], [197.5, -1114.5, 129.6], [197.5, -1153.1, 131],
[197.5, -1189.8, 132.3], [197.5, -1226.5, 133.7], [197.5, -1263.1, 135], [197.5, -1303.1, 137.4], [196.9, -1311, 137.8], [195.1, -1318.6, 138.3],
[192.1, -1325.8, 138.7], [188, -1332.5, 139.1], [182.9, -1338.5, 139.3], [176.9, -1343.6, 139.5], [170.2, -1347.7, 139.6], [163, -1350.7, 139.6],
[155.3, -1352.5, 139.6], [147.5, -1353.1, 139.5], [139.7, -1352.5, 139.3], [132.1, -1350.7, 139], [124.8, -1347.7, 138.7], [118.1, -1343.6, 138.3],
[112.2, -1338.5, 137.9], [107.1, -1332.5, 137.4], [103, -1325.8, 137], [100, -1318.6, 136.5], [98.1, -1311, 136], [97.5, -1303.1, 135.5],
[97.5, -1273.1, 133.7], [96.8, -1261.9, 133.1], [94.7, -1250.9, 132.7], [91.3, -1240.2, 132.2], [86.6, -1230.1, 131.7], [80.6, -1220.6, 131.3],
[73.5, -1211.9, 130.8], [65.4, -1204.2, 130.4], [34.2, -1178, 128.8], [3, -1151.9, 127.2], [-28.2, -1125.7, 125.6], [-36.3, -1118, 125.2],
[-43.4, -1109.3, 124.7], [-49.3, -1099.8, 124.3], [-54.1, -1089.7, 123.8], [-57.5, -1079, 123.3], [-59.6, -1068, 122.9], [-60.3, -1056.8, 122.5],
[-60.3, -1016.8, 121], [-58.2, -1006.1, 120.6], [-52.1, -997, 120.4], [-43, -990.9, 120.4], [-32.3, -988.8, 120.5], [7.7, -988.8, 121.3],
[17.8, -987.6, 121.5], [27.2, -984, 121.5], [35.6, -978.2, 121.5], [42.3, -970.6, 121.4], [47, -961.7, 121.1], [49.4, -951.8, 120.8],
[49.4, -941.7, 120.4], [47, -931.9, 120], [42.3, -922.9, 119.6], [35.6, -915.3, 119.2], [27.2, -909.6, 118.8], [17.8, -906, 118.5],
[7.7, -904.8, 118.3], [-32.3, -904.8, 117.5], [-43, -902.6, 117.2], [-52.1, -896.6, 116.8], [-58.2, -887.5, 116.3], [-60.3, -876.8, 115.9],
[-60.3, -838.5, 114.5], [-60.3, -800.2, 113], [-60.3, -762, 111.6], [-60.3, -723.7, 110.1], [-60.3, -685.5, 108.8], [-60.3, -647.2, 108.1],
[-60.3, -608.9, 108], [-60.3, -570.7, 107.9], [-59.5, -560.7, 107.9], [-57, -550.9, 107.8], [-52.9, -541.7, 107.7], [-47.3, -533.4, 107.6],
[-40.4, -526, 107.5], [-32.4, -520, 107.4], [-23.4, -515.3, 107.3], [-13.9, -512.2, 107.3], [-3.9, -510.8, 107.2], [6.1, -511, 107.2],
[16, -512.9, 107.3], [25.4, -516.5, 107.3], [34.1, -521.5, 107.4], [58.7, -538.7, 107.9], [83.3, -555.9, 108.4], [92.3, -563.8, 108.6],
[99.3, -573.5, 108.9], [104.2, -584.5, 109.2], [106.5, -596.2, 109.5], [106.2, -608.2, 109.8], [103.4, -619.8, 110.1], [94.9, -643.3, 110.6],
[92.1, -654.8, 110.8], [92.2, -666.6, 111.2], [95.1, -678.1, 111.6], [100.5, -688.6, 112], [108.3, -697.5, 112.5], [117.9, -704.3, 113],
[128.9, -708.7, 113.4], [153, -715.2, 114.1], [163.5, -719.1, 114.4], [173.1, -724.9, 114.8], [181.5, -732.3, 115.3], [188.3, -741.2, 115.8],
[193.4, -751.2, 116.2], [196.5, -762, 116.6], [197.5, -773.1, 117], [197.5, -810.5, 118.4], [197.5, -847.9, 119.8], [197.5, -885.3, 121.2],
[197.5, -922.6, 122.6]
```

## Appendix B: the route plan (turtle program)

The plan generates the points above, the gates and every named mark; `scripts/turtle.ts` holds the turtle itself.

```ts
// Plan-view layout of the Everest routes, built with the turtle. Exports the turtles so the
// terrain can be shaped around them, plus the named marks.
import { Turtle } from './turtle';

/** Detour round the head of a slot (crevasse / rift / bay) that crosses the line of travel, as the
 *  coast's gorgeDetour: off the line with a quarter turn, along the near rim, round the head, back
 *  along the far rim, and a quarter turn back onto the same line. side +1 = detour to the right. */
export function slotDetour(t: Turtle, side: 1 | -1, turn: number, rim: number, head: number, name: string) {
  const before = t.here();
  t.mark(`${name} detour from`);
  t.T(90 * side, turn).S(rim, 30).T(-180 * side, head, 10).S(rim, 30).T(90 * side, turn);
  t.mark(`${name} detour to`);
  const after = t.here();
  const ux = Math.cos(before.a), uz = Math.sin(before.a);
  const rx = -uz * side, rz = ux * side; // unit vector towards the detour side
  const off = turn + rim, along = turn + head;
  return {
    // the glide: straight along the line, launching 14 m before the detour and landing 24 m after it
    launch: [before.x - ux * 14, before.z - uz * 14] as [number, number],
    land: [after.x + ux * 24, after.z + uz * 24] as [number, number],
    /** centre of the head bend: the slot's closed end lies inside it */
    headCentre: [before.x + rx * off + ux * along, before.z + rz * off + uz * along] as [number, number],
    /** where the slot's axis crosses the line of travel */
    lineCross: [before.x + ux * along, before.z + uz * along] as [number, number],
    /** unit vector from the line towards the head */
    toHead: [rx, rz] as [number, number],
    lineFrom: [before.x, before.z] as [number, number],
    lineTo: [after.x, after.z] as [number, number],
    heading: before.a,
    headR: head,
  };
}

export type Detour = ReturnType<typeof slotDetour>;

/** The sprint: Windhorse Ascent. Monastery -> base camp -> glacier -> the Stairs -> the Blue
 *  Cathedral -> Sky Gate -> Roof Col. */
export function sprintTurtle() {
  const t = new Turtle(0, 60, -90);
  t.mark('route start');
  t.S(36, 36).mark('grid front row');
  t.S(120).mark('white stupa abeam (right)');
  t.S(360).mark('T1 braking board');
  t.T(55, 80).mark('T1 exit');
  t.S(60).mark('Yak Bends from');
  t.T(-75, 55).S(25).T(95, 50).S(25).T(-75, 60);
  t.mark('Yak Bends to');
  t.S(80).mark('base camp from');
  t.S(300).mark('Moraine Kicker lip');
  t.S(110).mark('kicker landing');
  // glacier run on the east margin of the glacier: sweepers between the valley wall and the ice pinnacles
  t.T(-22, 230).S(90).T(34, 180).S(110).T(-12, 220);
  t.S(50).mark('Crevasse Gate run-up');
  const crevasse = slotDetour(t, 1, 30, 50, 45, 'Crevasse');
  t.S(60).mark('the Stairs from');
  // the Stairs: a zig-zag up the rib east of the icefall, legs 25 degrees off the contours
  t.T(65, 60).S(160).mark('hairpin 1 (left)');
  t.T(-130, 24, 8).S(170).mark('hairpin 2 (right)');
  t.T(130, 24, 8).S(170).mark('hairpin 3 (left)');
  t.T(-130, 24, 8).S(100).T(65, 60);
  t.mark('the Stairs to');
  t.S(40).mark('portal');
  t.S(70).mark('the Blue Cathedral from');
  t.T(-28, 120).S(50).T(40, 110).S(40).T(-22, 160);
  t.mark('the Blue Cathedral to');
  t.S(50).mark('cave mouth arch');
  t.S(10).mark('Sky Gate lip region');
  const sky = slotDetour(t, 1, 32, 60, 48, 'Sky');
  t.S(50).T(14, 200).S(40).T(-10, 220);
  t.S(60).mark('finish line (Roof Col)');
  t.S(30).mark('route end (raceEnd)');
  return { t, crevasse, sky };
}

/** The circuit: Base Camp Circuit. Anticlockwise round the base-camp basin: the base-camp straight
 *  and the Moraine Kicker, the Snout Hairpin under the glacier's ice cliff, down the west side past
 *  the turquoise tarn (the Tarn Gate glides across its bay), the Mani Sweep, the Yak Bends. */
export function circuitTurtle() {
  // the circuit shares the sprint's base-camp straight (x 197.5), the Moraine Kicker and the Yak Bends;
  // the Mani Sweep ends exactly on the sprint's T1 exit, heading -35 degrees
  const sprint = sprintTurtle().t;
  const join = sprint.marks.find((m) => m.name === 'T1 exit')!;
  const kick = sprint.marks.find((m) => m.name === 'Moraine Kicker lip')!;
  const t = new Turtle(kick.x, -960, -90);
  t.mark('start/finish line');
  t.S(-960 - kick.z).mark('Moraine Kicker lip');
  t.S(110).mark('kicker landing');
  t.S(40).mark('Snout Hairpin from');
  t.T(-180, 50, 8).mark('Snout Hairpin to');
  // across to the west side: a right-left S
  const R1 = 90;
  const sweepR = 60;
  const lx = Math.sin(join.a), lz = -Math.cos(join.a); // left of the join heading
  const cx = join.x + sweepR * lx, cz = join.z + sweepR * lz; // the sweep's centre
  const xLine = cx - sweepR; // heading south, the centre is due east of the sweep's start
  const shift = t.x - xLine;
  const L = (shift - 2 * R1 * (1 - Math.cos((50 * Math.PI) / 180))) / Math.sin((50 * Math.PI) / 180);
  t.S(30).T(50, R1).S(L).T(-50, R1).mark('west road');
  t.S(40).mark('Tarn Gate run-up');
  const tarn = slotDetour(t, -1, 28, 40, 42, 'Tarn');
  t.S(cz - t.z, 40).mark('Mani Sweep from');
  t.T(-125, sweepR, 10).mark('Mani Sweep to (sprint T1 exit)');
  // now the sprint's road exactly
  t.S(60).mark('Yak Bends from');
  t.T(-75, 55).S(25).T(95, 50).S(25).T(-75, 60);
  t.mark('Yak Bends to');
  t.S(t.z - -960, 40);
  t.mark('lap end');
  return { t, tarn, check: { cx, cz, xLine } };
}
```
