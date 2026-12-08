# New York ("Rainlight"): layout

Driftwing GP world tour: the New York city. The layout designer's deliverable: concept, two routes,
terrain and water, the placement map, and the first 30 seconds of the first race.

**Status of the framework.** `japan/DESIGN.md` (the city framework doc) did not exist when this was
written (checked twice). Everything here is designed against **today's pipeline**: `RouteDef`,
`RoutePoint`, `WingGateDef`, `Track` (spline, banking, walls, gate kickers, speed profile), the existing
water plane, `quays.ts`, the event `sweep`, and the Japan prototype's convention of a per-city land module
whose `naturalHeight(x, z)` the track imports. Every number below was produced by running the game's
own `Track` builder (a scratch copy of `src/world/track.ts` with the New York land plugged in); nothing in
the repository was changed. What New York asks of the framework is listed in section 6, using the same
names Madrid and Greece already proposed where they overlap (`minApex`, `side: 'left' | 'right'`,
`ramps`, `rings`, `crowds`).

**Files** (all under `docs/cities/newyork/`):

| File | What it is |
|---|---|
| `LAYOUT.md` | this document |
| `scripts/nycLand.ts` | terrain, water, the Granite Bridge and El dimensions (pasted in section 3) |
| `scripts/nycRoutes.ts` | the two route builders (control points), ramp/ring/zone types (pasted in section 2) |
| `scripts/nycPlaces.ts` | the placement map as data: 59 places with footprints, heights and notes |
| `scripts/nyTrack.ts` | scratch copy of the game's `track.ts`, importing `nyNaturalHeight` instead of the coast |
| `scripts/verify.ts` | builds both routes with that `Track`, zones, gates, ramps, rings, clearances; same stats for the current routes |
| `scripts/stats.ts`, `timeline.ts`, `glidegain.ts`, `report2.ts`, `grid.ts` | stats, first-race timeline, what each gate is worth, placement and sightline tables, map grids |
| `tools/render_map.py` | the three maps (PIL only) |
| `out/verify-report.txt` | the full verification output (numbers quoted below) |
| `out/ny-geo.json` | machine-readable: RoutePoints, samples, gates, ramps, rings, zones, checkpoints, tags |
| `out/map-routes.png`, `out/map-city.png`, `out/map-world.png` | the race area, the city with sightlines, the world with its horizons |
| `out/places.md`, `out/sightlines.txt`, `out/timeline.txt`, `out/glide-gain.txt` | tables quoted below |

Run everything again with:

```bash
cd docs/cities/newyork
X="env TMPDIR=$PWD/.tmp node_modules/.bin/tsx"
$X scripts/verify.ts && $X scripts/timeline.ts > out/timeline.txt && $X scripts/glidegain.ts > out/glide-gain.txt \
  && $X scripts/report2.ts && $X scripts/grid.ts && python3 -I tools/render_map.py
```

**Frame.** +x east (towards Brooklyn), +z south (towards the harbour), y up, metres. Water level y = 0.
Origin: mid-span of the Granite Bridge on the race centreline. Headings are `atan2(dx, dz)` as in
`Track.pointAt()`: 0 = south, +90° = east, −90° = west, 180° = north. "Right" is right of the direction of
travel; a positive turn in the builder is a right turn.

---

## 1. Concept

**The fantasy.** You race across a city at night in the rain, on wet streets that mirror every neon sign,
from the brick wharves of Brooklyn over a granite suspension bridge into a square of glowing screens.
The roads stack on top of each other: you pass under the bridge you will cross a minute later, you fly
over a train on the elevated railway, and the river runs right beside the road with nothing in between.

**Identity in the tour.** New York is the tour's big-city night race in the rain (light rain, never a
storm) and its *vertical* city: road over road, a flight over a moving train, a forced jump off a lifting
bascule, two great bridges and an El. It is the only city here built on a river crossing; its danger
is horizontal (rail-less quays at street level), not a cliff. If another city also claims rain at
night, New York keeps it: wet asphalt under neon is the whole look.

**Original names** (nothing real is copied; real place names Manhattan, Brooklyn and the harbour are used
only as districts):

| Name | What it is |
|---|---|
| **Rainlight Run** | the sprint: Ropewalk Wharf (Brooklyn) to Lumen Square (Manhattan), 3.6 km |
| **Lumen Loop** | the circuit: Lumen Square, the El, the river and back over the Leap, 2.8 km |
| **The Granite Bridge** | the hero bridge: two granite towers with one tall central lancet arch each, two main cables, 430 m main span |
| **The Riveter Bridge** | the second big bridge, 1.65 km north: blue-grey riveted steel towers, a necklace of lights (not raced) |
| **The Northgate Arch** | a red-lit steel through-arch far up the river, 3.6 km north (horizon) |
| **The Lumen Leap** | the signature wing gate: off the end of the Manhattan approach viaduct, over the El, between two screen towers |
| **Lumen Square / the Lumen Gate** | the neon square of screens (fictional brands only) and its two 150 m screen towers |
| **The Aurelian Building** | the Art Deco hero tower, 380 m: limestone shaft, green-copper setbacks, a crown of four stacked amber lantern rings |
| **Vela Tower** | the glass hero tower, 420 m, faceted dark glass with a glowing crown |
| **The Iron Avenue Line (the El)** | the elevated railway on Iron Avenue, x = −640, with a silver four-car train |
| Ropewalk Street, Ropewalk Wharf | the brick warehouse canyon of the sprint start |
| Wharf Road, the Ferry Slip, the Terminal Loop | the river road, the ferry basin it jumps, the street block round its head |
| The Quay | the rail-less granite quay under the bridge |
| Dock Street, the Jog, the Belgian Block Bends | cobbled warehouse streets, the sprint's first drift zone |
| The Gowan Canal, the bascule | a 40 m canal and its single-leaf lifting bridge, a forced jump |
| Anchorage Road, the Anchorage Curve | the climb onto the bridge approach, the second drift zone |
| The Heights | brownstones on a 15 m bluff above Dock Street |
| Lantern Avenue, Clock Street, Cedar Lane, Iron Avenue, Pier Street, River Drive | the circuit's streets (theatres; cast-iron lofts; taxis; under the El; the steam works; the open river edge) |
| The Flyover, the Big Left | a riveted steel trestle climbing from River Drive onto the bridge approach, and its last corner |
| Cannon Street, Bridge Street, Lumen Lane | the street-level way round the Leap (exit ramp, under the El), the street under the flight, the way into the square |
| The Clockworks, the Courthouse, Lamplighter Park | a cast-iron clock tower, a granite colonnade, a small park inside the Big Left |
| Orbella Sugar, Nightjar Noodles, Glimmerwick, Lume Ferries | fictional brands on the neon signs (full list in section 8) |

**The signature moment: the Lumen Leap.** It ends every lap of the circuit and the sprint's last 30 s.
- **Where:** the Manhattan approach viaduct runs straight west off the Granite Bridge and simply stops at
  x = −520, 15 m above Bridge Street: the extension that was meant to cross the El into the square was
  never built, so the race put its wing kicker on the stub. Lip (−520.9, 21.8, 5.3), landing (−760, 5.7, 0)
  in Lumen Square, span 239 m, 3.4 s at the sprint's 253 km/h.
- **What the camera and the player see:** from the crown of the bridge, 690 m out, the west tower's
  26 m arch frames the gap between the two Lumen Gate screen towers (the arch spans ±3.46°; the towers'
  inner faces sit at ±1.99°, their outer faces at ±4.31°). Then the bridge falls away, the approach dives
  2%, and the viaduct ends: the wing unfolds, the car floats over Bridge Street, a silver El train runs
  underneath (3.2 m below the car with today's apex, 7.2 m with `minApex: 9`), the car threads the
  glowing **Lumen Ring** above the tracks, then passes between the two 150 m screen towers at 16.6 m with
  the screens' light on both doors, and lands in the square 120 m before the line, in front of the finish
  crowd, with the Aurelian's lantern crown 26° to the right.
- **Why it is unforgettable:** it is the one shot that holds the whole city: the bridge behind, a train
  below, screens either side, the square's crowd ahead, rain streaking through the headlights and every
  sign reflected on the wet square. It is framed from 700 m away for 10 s before it happens, so the player
  sees it coming; it ends the race on a landing, not a corner; and on the sunset event the sun sets
  exactly down this axis, inside the arch, between the screen towers (section 8).

---

## 2. Routes

Both routes use only today's physics: no grade over 8.9% (today's routes reach 13%), no radius under
17 m, widths 13–14 m (the spline widens them to 19–20 m in corners, as for every route), two wing gates
of the existing kind, and road heights given explicitly at every control point.

### 2.1 Verified stats, against the current routes

Produced by the same script (`scripts/stats.ts`) over the game's own `Track`: New York through the scratch
copy with the New York land, the current routes through the repository's `Track` unchanged.

| Route | Kind | Length | Width (corners) | Min radius (at) | Line radius | Corners < 60 / < 30 m | Max grade (at) | Climb | Ideal line, avg | Self-int. | Wing gates (span / apex) |
|---|---|---|---|---|---|---|---|---|---|---|---|
| **ny-rainlight** (Rainlight Run) | sprint | 3,626 m | 13–19 m | 17.2 m (786) | 11.4 m | 13 / 10 | 8.9% (3,228) | 25 m | 108.6 s, 120 km/h | 0 | 225 / 6.3; 239 / 5.0 |
| **ny-lumen** (Lumen Loop) | circuit | 2,795 m | 14–20 m | 19.9 m (2,289) | 16.6 m | 9 / 7 | 8.9% (2,427) | 17.2 m | 93.9 s, 107 km/h | 0 | 239 / 5.0 |
| corniche | sprint | 3,546 m | 13.5–19.5 m | 13.5 m (2,096) | 6.7 m | 10 / 6 | 13% (2,402) | 46.6 m | 106.4 s, 120 km/h | 0 | 194 / 7.7; 188 / 7.7 |
| gull | circuit | 2,244 m | 14–19.9 m | 15.8 m (334) | 10.3 m | 9 / 3 | 13% (1,993) | 25.1 m | 63.6 s, 127 km/h | 0 | 198 / 6.8 |
| porto | circuit | 1,168 m | 13.2–18.7 m | 12.3 m (792) | 10.7 m | 4 / 2 | 5.1% (958) | 4.1 m | 37.6 s, 112 km/h | 0 | 167 / 5.4 |
| greywater | sprint | 3,690 m | 12.5–18.4 m | 18.8 m (2,624) | 15.9 m | 5 / 4 | 12.2% (748) | 82.9 m | 94.2 s, 141 km/h | 0 | 224 / 5.0 |
| halvard | sprint | 2,604 m | 13–18.9 m | 22.5 m (2,342) | 15.9 m | 12 / 6 | 12.6% (512) | 175.6 m | 95 s, 99 km/h | 0 | 149 / 9.0 |

Corners are counted with hysteresis (a corner ends only once the radius is back over 1.6× the threshold for
10 m). "Line radius" is the tightest radius of the game's racing line (`Track.lineCurv`). Self-intersections
count road samples closer in plan than both corridors' widths with less than 6 m between their heights;
the sprint's one crossing (it passes under its own bridge at the Quay, 21 m apart vertically) is
grade-separated and not counted. Ideal-line times follow the road through the gate detours; with the glides
the sprint takes about 80 s and a circuit lap about 84 s from a standing start (2.7).

**What each wing gate is worth** (ideal-line time on the road the glide skips against the glide, both
from the speed profile; `scripts/glidegain.ts`):

```
ny-rainlight: launch 436 m, road 406 m in 20.7 s vs glide 225 m in 7.5 s at 109 km/h: the glide saves 13.3 s
ny-rainlight: launch 3078 m, road 398 m in 17.6 s vs glide 239 m in 8.0 s at 108 km/h: the glide saves 9.7 s
ny-lumen: launch 2277 m, road 398 m in 17.8 s vs glide 239 m in 8.0 s at 108 km/h: the glide saves 9.8 s
corniche: launch 696 m, road 368 m in 16.3 s vs glide 194 m in 6.5 s at 108 km/h: the glide saves 9.8 s
corniche: launch 2216 m, road 356 m in 16.1 s vs glide 188 m in 6.3 s at 108 km/h: the glide saves 9.8 s
gull: launch 318 m, road 314 m in 14.5 s vs glide 198 m in 6.6 s at 108 km/h: the glide saves 7.9 s
porto: launch 618 m, road 200 m in 10.1 s vs glide 167 m in 5.6 s at 108 km/h: the glide saves 4.5 s
greywater: launch 1516 m, road 426 m in 18.2 s vs glide 224 m in 7.5 s at 108 km/h: the glide saves 10.8 s
halvard: launch 1982 m, road 252 m in 13.5 s vs glide 149 m in 5.0 s at 108 km/h: the glide saves 8.6 s
```

The Lumen Leap is worth what the current gates are (9.7–9.8 s against 4.5–10.8 s). The Ferry Slip gate is
worth 13.3 s: the Terminal Loop round the slip head is four slow street corners. Missing it in the first
race costs the lead, so it is the easiest gate to hit in the tour: a 100 m straight run-up at
150–190 km/h, nothing to brake for, the kicker in the river-side lane (see 2.2).

### 2.2 Rainlight Run (sprint, `ny-rainlight`)

Ropewalk Wharf (Brooklyn) → Wharf Road and the Ferry Slip → the Quay under the Granite Bridge → Dock Street
and the canal bascule → Anchorage Road → over the Granite Bridge → the Lumen Leap → Lumen Square.
3,626 m of road; start line at 36 m, finish at 3,596 m (3,560 m start to finish); 13 m wide; concrete
barriers unless noted. `startWing: 1` (today a gate needs a full wing and the first gate comes 13 s in;
with the new free-gate rule the field is moot).

| Metres | Stretch | Barriers (left / right) | What happens |
|---|---|---|---|
| 0–36 | **Grid** on Ropewalk Street, heading west; rows at 2, 12, 22 m behind the line | concrete / concrete | brick warehouse canyon 37 m wide between facades; start crowd under umbrellas on the loading dock, left |
| 36–252 | Ropewalk Street straight (216 m) | concrete | flat out; the Aurelian's crown dead ahead above the end of the canyon |
| 252–334 | **Ferry Landing sweep**, r 52 left, onto Wharf Road | concrete | the canyon opens onto the river and the whole skyline at once |
| 334–436 | **Wharf Road** south, river on the right | concrete (gate gap on the right after the lip) | the Granite Bridge's east tower 5° right ahead; the Slip-gate crowd on the left; kicker in the right (river-side) lane |
| 436 | **Wing gate 1, Ferry Slip** lip (251.1, 6.1, −325.8) | | glide 225 m to (256, 5.5, −100.4), apex 6.3, top 12.1 m, 4.4 s at 186 km/h, through the **Slip Ring** over the ferry |
| 436–842 | *Detour if the gate is missed:* the **Terminal Loop** (406 m): east along the slip, south past the ferry terminal, west along the slip, back onto Wharf Road | concrete | four street corners, r 22, 30, 30, 22; ferry terminal shed 4.7 m off the corridor |
| 842–1056 | **The Quay**: 214 m along the river under the Granite Bridge's east side span (18.9 m headroom at ~950 m) | concrete / **none, 872–1066** | rail-less: a 7.5 m granite apron with bollards, then a 5 m drop into the river (splash, respawn). The east tower's foot stands in the river 25 m off; a fireboat's lit water arcs downstream |
| 1026–1354 | **Belgian Block Bends** (drift zone): Dock Street east (r 30 left), the Jog (r 28 right, r 28 left) | concrete | cobbles, manhole steam, NIGHTJAR NOODLES neon on the Jog's corner block |
| 1384–1436 | **Gowan Canal bascule**: forced ramp, full width, lip at 1,430 m | guardrail | the leaf (40 m, hinged on the west bank) is lifting: 2.6 m at its tip over the east bank. Red tug waiting in the canal |
| 1436–1610 | Dock Street east, 176 m straight after the lip | concrete | landing 1,475–1,576 m |
| 1610–1696 | Anchorage Road (r 28 left, north), climbing 3–4% | concrete | |
| 1676–1930 | **Anchorage Curve** (drift zone): r 130 left onto the bridge approach, 8 → 16 m | concrete, stone from 1,726 | long fast drift, up onto the stone arches |
| 1930–2158 | Brooklyn approach on granite arches, 16 → 24.5 m | stone | market stalls lit under the arches |
| 2158–2858 | **The Granite Bridge**: E anchorage 2,158, E tower arch 2,342, crown 2,558 (30 m), W tower arch 2,772, W anchorage 2,858 | steel railing with the hangers just outside | 234–272 km/h; the arches frame the Lumen Gate; Vela 42° left, the Aurelian 11° right |
| 2858–3078 | Manhattan approach on granite arches, −2% | stone | the Lumen Gate grows ahead |
| 3078 | **Wing gate 2, the Lumen Leap** lip (−520.9, 21.8, 5.3), `minSpeed: 22` | gate gap on the left | glide 239 m to (−759.9, 5.7, 0), over the El and through the **Lumen Ring** (section 1) |
| 3078–3476 | *Detour if missed:* exit ramp north off the viaduct (r 22 right, −8.9%), Cannon Street west under the El at street level, Lumen Lane south into the square (398 m) | stone, then concrete | |
| 3476–3596 | **Lumen Square**, finish at 3,596 m | concrete | finish crowds on both sides at the line |
| 3596–3626 + run-off | run-off west along Lumen Street West: 90 m flat, 200 m at 0.5%, then 220 m bending right at r 833; cars stop by 360 m | concrete | crosses Lantern Avenue (closed); the far cliffs at the end of the street |

**Danger stretches (deliberately no barrier):** the Quay, river side, 872–1,066 m. Elsewhere the river is
behind the walls. The Quay is straight and 13 m wide: you only go in if you take the Belgian Block Bends'
first corner too fast and too wide, or get punted.

### 2.3 Lumen Loop (circuit, `ny-lumen`)

Lumen Square → Lantern Avenue → Clock Street (tow-truck ramp) → Iron Avenue under the El → Pier Street (steam
plates) → River Drive along the open river → the Flyover → the Big Left onto the Granite approach → the
Lumen Leap → Lumen Square. 2,795 m a lap; 14 m wide; concrete barriers unless noted. Suggested 2 laps
(about 2:45 with the glides).

| Metres | Stretch | Barriers (left / right) | What happens |
|---|---|---|---|
| 0 | **Start/finish** in Lumen Square, heading west; grid rows 6, 16, 26 m behind the line | concrete | under the screens; finish crowds both sides |
| 0–136 | out of the square, r 28 left into Lantern Avenue | concrete | |
| 136–380 | **Lantern Avenue** south (244 m) | concrete | theatre marquees both sides; the Clockworks 8° right and Vela Tower 6° right ahead, 24° up |
| 350–802 | **Iron Corners** (drift zone): r 28 left into Clock Street, the tow ramp, r 28 right into Iron Avenue | concrete | |
| 490 | **Tow-truck flatbed** ramp, right lane, lip (−906, 7.4, 303.6) | | flies across the Cedar Lane crossing between two queues of cabs held at a red light; landing 530–650 m |
| 772–1066 | **Iron Avenue** south under the El (294 m) | concrete; El columns 5 m outside the corridor | train overhead, sparks, shop shutters; Vela 40° right |
| 1110–1440 | **Pier Street** east (r 28 left in), street works | concrete | |
| 1176 | **Steam-main plates** ramp, left lane, lip (−545.9, 7.0, 646.6) | | the **Steam Ring** 25 m on, in the steam column; landing 1,216–1,346 m |
| 1440–1675 | **River Drive** north (r 28 left in), river on the right | concrete / **none, 1,474–1,675** | rail-less: 5 m of quay, then the river. Three bridges stacked up the river ahead: the Granite (4° right), the Riveter (1–12° right), the Northgate Arch (4° right) |
| 1689–2199 | **The Flyover** (drift zone): an S of two r 95 bends lifting off the quay onto a riveted steel trestle, 5 → 19 m, then the **Big Left**, r 92 right onto the Granite approach at 22 m | concrete; stone from 2,189 | the long drift of the lap |
| 2189–2277 | the Manhattan approach | stone | |
| 2277 | **The Lumen Leap** lip (−520.9, 21.9, 5.6) | gate gap on the left | glide 239 m, 4.7 s at 181 km/h, through the **Lumen Ring** |
| 2277–2675 | *Detour if missed:* the same exit ramp, Cannon Street and Lumen Lane | stone, concrete | |
| 2675–2795 | Lumen Square to the line | concrete | |

**Danger stretch:** River Drive, river side, 1,474–1,675 m (201 m).

### 2.4 Wing gates, ramps, rings and crowds

All positions from `verify.ts` (the gates' apex is the game's own, from the terrain under the line).

| Gate | Route, metres | Lip (x, y, z) | Landing target | Span, apex, top of flight | Notes |
|---|---|---|---|---|---|
| **Ferry Slip** | sprint 436 → 842 | (251.1, 6.1, −325.8) | (256.0, 5.5, −100.4) | 225 m, 6.3 m, 12.1 m | bearing 1.2°, kicker in the right lane (river side); over 60 m of water at 12 m; the ferry's stern 16.5 m to the left of the line |
| **Lumen Leap** | sprint 3,078 → 3,476; circuit 2,277 → 2,675 | (−520.9, 21.8, 5.3) | (−759.9, 5.7, 0) | 239 m, 5.0 m (asks `minApex: 9`), 21.8 m (23.7 m with it) | bearing −91.3°, kicker in the left lane, `minSpeed: 22`. Over the El at y 18.8 (22.8): train roof 15.6. Between the Lumen Gate towers at y 16.6 (with `minApex: 9`), z 1.5; their inner faces are at z ±24 |

| Ramp (new) | Route, lip at | Lip (x, y, z), heading | Length / lip height / width / lateral | Lands on | Over |
|---|---|---|---|---|---|
| **Gowan Canal Bascule** (`bascule`) | sprint 1,430 m | (580.6, 8.1, 200.0), 90° | 40 / 2.6 / 17 (full width, forced) / 0 | 1,475–1,576 m, 176 m straight | the canal's east bank; the leaf rises 0 → 2.6 m from the west-bank hinge to its tip |
| **Tow-Truck Flatbed** (`tow-flatbed`) | circuit 490 m | (−906.0, 7.4, 303.6), 90° | 8.5 / 1.4 / 3.0 / +3.6 (right lane) | 530–650 m, 236 m straight | the Cedar Lane crossing; a tow truck at the kerb with its flatbed lowered |
| **Steam-Main Plates** (`plate-ramp`) | circuit 1,176 m | (−545.9, 7.0, 646.6), 90° | 10 / 1.6 / 4.5 / −3.4 (left lane) | 1,216–1,346 m, 262 m straight | steel road plates bent up over an open steam-main trench |

| Ring (new) | Centre (x, y, z) | Axis heading | Radius | Where |
|---|---|---|---|---|
| **Slip Ring** | (253.5, 12.1, −215) | 1.3° | 6 | sprint, on the Ferry Slip glide line over the slip, beside the ferry |
| **Lumen Ring** | (−640, 22.8, 2.6) sprint; (−640, 22.8, 2.8) circuit | −91.3° | 6 | both routes, on the Lumen Leap line right over the El (with `minApex: 9`; at y 18.8 without it) |
| **Steam Ring** | (−521.9, 9.4, 646.6) | 90° | 2.5 | circuit, 25 m past the Steam-Main Plates in the steam column; its bottom is 1.5 m above the road, so only a car in the air goes through (a ballistic hop is 2.7 m up there; the wing adds) |

Crowds (cheering groups, the existing crowd system): sprint start (520, −464), 40 × 4 m on the loading dock
left of the grid; Slip gate (300, −320), 30 × 12 m on the quay left of the lip; the ferry's top deck
(passengers waving); Lumen Leap (−560, 42), 40 × 14 m on a roof terrace at 22 m, level with the flight;
landing (−760, 35), 30 × 8 m under the south screen tower; finish (−880, ±17), 40 × 6 m stands both sides of
the line (also the circuit's start/finish).

### 2.5 Zones

As emitted to `out/ny-geo.json` (metres along the road). `barrierZones` is today's field (both sides);
`sideBarriers` is the per-side proposal (`side: 1` = right, −1 = left; Madrid and Greece write
`'right' | 'left'`). Until per-side barriers exist, the Quay and River Drive fall back to a guardrail on both
sides (safe, just less thrilling). `structures` is the proposal that replaces today's box pillars under
bridges (section 6).

```json
{
  "ny-rainlight": {
    "barrierZones": [
      {"from": 872, "to": 1066, "kind": "guardrail"},
      {"from": 1384, "to": 1436, "kind": "guardrail"},
      {"from": 1726, "to": 2158, "kind": "stone"},
      {"from": 2158, "to": 2858, "kind": "guardrail"},
      {"from": 2858, "to": 3244, "kind": "stone"}
    ],
    "sideBarriers": [
      {"from": 872, "to": 1066, "kind": "none", "side": 1, "note": "river side of the Quay: no rail, no wall, a 7.5 m granite apron then the drop"},
      {"from": 872, "to": 1066, "kind": "concrete", "side": -1, "note": "land side: Jersey barriers in front of the warehouses"}
    ],
    "driftZones": [
      {"from": 1026, "to": 1354, "name": "Belgian Block Bends"},
      {"from": 1676, "to": 1930, "name": "Anchorage Curve"}
    ],
    "structures": [
      {"from": 1390, "to": 1430, "kind": "bascule", "note": "single-leaf bascule over the canal, 40 m leaf hinged on the west bank"},
      {"from": 1696, "to": 2136, "kind": "stone-arches", "note": "Brooklyn approach on granite arches, 24 m bays"},
      {"from": 2136, "to": 2880, "kind": "suspended", "note": "the Granite Bridge: anchorage to anchorage, no pillars (the towers carry it)"},
      {"from": 2880, "to": 3078, "kind": "stone-arches", "note": "Manhattan approach on granite arches"},
      {"from": 3112, "to": 3234, "kind": "stone-arches", "note": "the exit ramp down to Iron Avenue"}
    ]
  },
  "ny-lumen": {
    "barrierZones": [
      {"from": 1474, "to": 1675, "kind": "guardrail"},
      {"from": 1675, "to": 2189, "kind": "concrete"},
      {"from": 2189, "to": 2443, "kind": "stone"}
    ],
    "sideBarriers": [
      {"from": 1474, "to": 1675, "kind": "none", "side": 1, "note": "river side of River Drive: no rail, 5 m of quay then the drop"}
    ],
    "driftZones": [
      {"from": 350, "to": 802, "name": "Iron Corners"},
      {"from": 1689, "to": 2199, "name": "The Flyover"}
    ],
    "structures": [
      {"from": 1709, "to": 2159, "kind": "steel-viaduct", "note": "the Flyover: riveted steel trestle off the quay, blue-grey, lamp standards every 30 m"},
      {"from": 2159, "to": 2277, "kind": "stone-arches", "note": "joins the Manhattan approach"},
      {"from": 2311, "to": 2433, "kind": "stone-arches", "note": "the exit ramp down to Iron Avenue"}
    ]
  }
}
```

### 2.6 Control points

The routes are generated by a small path builder: straight lines with intermediate points every ~45 m and
circular arcs with points every 14–16 m, heights given explicitly at every tagged point and linear in
between; then the game's own `Track` does its usual Catmull-Rom spline, smoothing, banking and speed profile.
The builder code is the definition (below); the expanded `RoutePoint` lists (118 and 99 points) are in
Appendix A and in `out/ny-geo.json`.

```ts
// New York (Driftwing GP world tour): the two race routes, the ramps and the rings.
// Same frame as nycLand.ts: +x east (Brooklyn), +z south (the harbour), y up, water at y = 0,
// origin at mid-span of the Granite Bridge on the race centreline. Headings are atan2(dx, dz)
// like Track.pointAt().heading: 0 = south, +pi/2 = east, -pi/2 = west, pi = north.

import type { RouteDef, RoutePoint, BarrierKind } from './nyTrack';
import { lerp, GRANITE, graniteDeckY } from './nycLand';

interface PathPt { x: number; z: number; y?: number; tag?: string }

class Path {
  pts: PathPt[] = [];
  constructor(x: number, z: number, y?: number, tag?: string) { this.pts.push({ x, z, y, tag }); }
  get last() { return this.pts[this.pts.length - 1]; }
  /** straight to (x, z), with intermediate points every `step` metres */
  line(x: number, z: number, y?: number, tag?: string, step = 45) {
    const a = this.last;
    const L = Math.hypot(x - a.x, z - a.z);
    const n = Math.max(1, Math.round(L / step));
    for (let k = 1; k < n; k++) this.pts.push({ x: lerp(a.x, x, k / n), z: lerp(a.z, z, k / n) });
    this.pts.push({ x, z, y, tag });
    return this;
  }
  /** circular arc round (cx, cz) to angle a1 (radians, x = cos, z = sin), points every ~step m */
  arc(cx: number, cz: number, a1: number, y?: number, tag?: string, step = 14) {
    const a = this.last;
    const r = Math.hypot(a.x - cx, a.z - cz);
    const a0 = Math.atan2(a.z - cz, a.x - cx);
    let da = a1 - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    const n = Math.max(2, Math.round((Math.abs(da) * r) / step));
    for (let k = 1; k < n; k++) this.pts.push({ x: cx + r * Math.cos(a0 + (da * k) / n), z: cz + r * Math.sin(a0 + (da * k) / n) });
    this.pts.push({ x: cx + r * Math.cos(a1), z: cz + r * Math.sin(a1), y, tag });
    return this;
  }
  /** fill missing heights: linear in distance between anchored points; `fn` overrides where given */
  heights(fn?: (p: PathPt) => number | undefined): RoutePoint[] {
    const s: number[] = [0];
    for (let i = 1; i < this.pts.length; i++) s.push(s[i - 1] + Math.hypot(this.pts[i].x - this.pts[i - 1].x, this.pts[i].z - this.pts[i - 1].z));
    const ys = this.pts.map((p) => fn?.(p) ?? p.y);
    const anchors = ys.map((y, i) => (y !== undefined ? i : -1)).filter((i) => i >= 0);
    return this.pts.map((p, i) => {
      let y = ys[i];
      if (y === undefined) {
        const a = [...anchors].reverse().find((k) => k < i) ?? anchors[0];
        const b = anchors.find((k) => k > i) ?? anchors[anchors.length - 1];
        y = a === b ? ys[a]! : lerp(ys[a]!, ys[b]!, (s[i] - s[a]) / (s[b] - s[a]));
      }
      return { x: +p.x.toFixed(1), z: +p.z.toFixed(1), y: +y.toFixed(2) };
    });
  }
}

const D = Math.PI / 180;
const W = -Math.PI / 2, S = 0, E = Math.PI / 2, N = Math.PI;

/** Turn from the path's last point, heading `heading`, by `turn` rad (+ = right) on radius r.
 *  Returns the new heading. Right of heading h is (-cos h, sin h) in this frame. */
export function turn(p: Path, heading: number, turnBy: number, r: number, y?: number, tag?: string, step = 14) {
  const a = p.last;
  const rx = -Math.cos(heading), rz = Math.sin(heading);
  const s = turnBy > 0 ? 1 : -1;
  const cx = a.x + rx * r * s, cz = a.z + rz * r * s;
  const a0 = Math.atan2(a.z - cz, a.x - cx);
  p.arc(cx, cz, a0 + turnBy, y, tag, step); // a right turn increases atan2(z, x) here
  return heading - turnBy;
}

/** The two detours under the wing glides (the road a car takes when it misses the kicker). Both
 *  are street blocks: off the axis with a right-angle turn of radius 22, round the block, and
 *  back onto the axis the same way, so the junctions are no tighter than the game's other routes. */
function slipDetour(p: Path) {
  // Terminal Loop: round the head of the Ferry Slip on the land side (east)
  let h = turn(p, S, -Math.PI / 2, 22, 5.0, 'Terminal Loop: east along the slip');
  p.line(338, -275, 5.0);
  h = turn(p, h, Math.PI / 2, 30, 5.0, 'Terminal Loop: south past the ferry terminal');
  p.line(368, -185, 5.0);
  h = turn(p, h, Math.PI / 2, 30, 5.0, 'Terminal Loop: west along the slip');
  p.line(278, -155, 5.0);
  turn(p, h, -Math.PI / 2, 22, 5.0, 'Terminal Loop rejoins Wharf Road');
}
function lumenDetour(p: Path) {
  // the Bridge Street exit ramp: north off the viaduct, west along Cannon Street under the El at
  // street level, south into Lumen Square
  let h = turn(p, W, Math.PI / 2, 22, 18.2, 'exit ramp: north off the viaduct');
  p.line(-542, -60, 15.0);
  h = turn(p, h, -Math.PI / 2, 50, 8.2, 'Cannon Street, west');
  p.line(-628, -110, 5.5, 'Cannon Street: under the El (street level)');
  p.line(-688, -110, 5.5);
  h = turn(p, h, -Math.PI / 2, 50, 5.5, 'Lumen Lane, south');
  p.line(-738, -22, 5.5);
  turn(p, h, Math.PI / 2, 22, 5.5, 'into Lumen Square');
}

export interface Built { def: RouteDef; path: Path }

// ---------------------------------------------------------------------------------------------
// ROUTE 1: RAINLIGHT RUN (sprint): Ropewalk Wharf (Brooklyn) -> Wharf Road and the Ferry Slip ->
// the Quay -> Dock Street and the canal bascule -> the Granite Bridge -> the Lumen Leap -> Lumen Square
// ---------------------------------------------------------------------------------------------
export function buildRainlight(): Built {
  const p = new Path(560, -480, 5.5, 'road start (Ropewalk Street)');
  p.line(308, -480, 5.0, 'Ropewalk Street ends: the Ferry Landing sweep', 45);
  let h = turn(p, W, -Math.PI / 2, 52, 5.0, 'Wharf Road, south (river on the right, the Granite tower ahead)');
  p.line(256, -297, 5.0, 'slip gate: past the lip');
  slipDetour(p);
  // the Quay is a raised granite quay, 0.3 m above the wharf: where the sprint passes under its own
  // bridge deck the terrain may be matched to the deck sample above (Track.terrainHeight ignores y)
  // and return the natural 5.0 m, which then stays under this road instead of poking through it
  p.line(256, -100, 5.3, 'Ferry Slip landing');
  h = S;
  p.line(256, 114, 5.3, 'end of the Quay', 45);
  h = turn(p, h, -Math.PI / 2, 30, 5.0, 'Dock Street, east');
  p.line(408, 144, 5.0, 'the Jog');
  h = turn(p, h, Math.PI / 2, 28, 5.0);
  h = turn(p, h, -Math.PI / 2, 28, 5.2, 'end of the Jog');
  p.line(540, 200, 5.5, 'canal bascule: leaf hinge');
  p.line(580, 200, 5.5, 'BASCULE: lip (east bank)');
  p.line(760, 200, 5.5, 'end of Dock Street', 45);
  h = turn(p, h, -Math.PI / 2, 28, 6.4, 'Anchorage Road, north');
  p.line(788, 130, 8.2, 'the Anchorage Curve');
  h = turn(p, h, -Math.PI / 2, 130, 16.0, 'Granite approach (stone arches), heading west', 16);
  p.line(GRANITE.anchorX[1], 0, GRANITE.deckAnchorE, 'E anchorage', 45);
  p.line(GRANITE.towerX[1], 0, GRANITE.deckAtTower, 'E tower arch', 45);
  for (let x = 170; x >= -170; x -= 85) p.pts.push({ x, z: 0, y: graniteDeckY(x), tag: x === 0 ? 'mid-span (crown, 30 m)' : undefined });
  p.line(GRANITE.towerX[0], 0, GRANITE.deckAtTower, 'W tower arch');
  p.line(GRANITE.anchorX[0], 0, GRANITE.deckAnchorW, 'W anchorage');
  p.line(-520, 0, 20.5, 'LUMEN LEAP: lip', 44);
  lumenDetour(p);
  p.line(-880, 0, 5.5, 'FINISH (Lumen Square)');
  p.line(-910, 0, 5.5, 'race road end');
  void h;
  const def: RouteDef = {
    id: 'ny-rainlight', name: 'Rainlight Run', area: 'New York: Ropewalk Wharf to Lumen Square', theme: 'city', closed: false,
    points: p.heights(), width: 13, shoulder: 2.0, barrier: 'concrete', minY: 0.5, bridgeAbove: 6, checkpointSpacing: 320,
    wingGates: [
      { launch: [256, -326], land: [256, -100] },
      { launch: [-520, 0], land: [-760, 0], minSpeed: 22 },
    ],
    // today a gate needs a full wing (Race.gateReason) and the Ferry Slip gate comes 13 s in, before
    // any drift: start charged. (With the new free-gate rule this field no longer matters.)
    startWing: 1,
    driftZones: [], barrierZones: [], // filled in from the tags by verify.ts
    runoff: {
      stopAt: 360, barrier: 'concrete', legs: [
        { len: 90, curv: 0, grade: 0 },
        { len: 200, curv: 0, grade: 0.005 },
        { len: 110, curv: 1.2, grade: 0.005 },
        { len: 110, curv: 1.2, grade: 0 },
      ],
    },
  };
  return { def, path: p };
}

// ---------------------------------------------------------------------------------------------
// ROUTE 2: LUMEN LOOP (circuit): Lumen Square -> Lantern Avenue -> Clock Street (tow ramp) ->
// Iron Avenue under the El -> Pier Street (plate ramp) -> River Drive -> the Flyover -> Lumen Leap
// ---------------------------------------------------------------------------------------------
export function buildLumen(): Built {
  const p = new Path(-880, 0, 5.5, 'START / FINISH (Lumen Square)');
  p.line(-972, 0, 5.5, 'turn-in: Lantern Avenue');
  let h = turn(p, W, -Math.PI / 2, 28, 5.5, 'Lantern Avenue, south');
  p.line(-1000, 272, 6.1, 'end of Lantern Avenue', 50);
  h = turn(p, h, -Math.PI / 2, 28, 6.1, 'Clock Street, east');
  p.line(-945, 300, 6.1, 'tow ramp: foot');
  p.line(-905, 300, 6.0, 'TOW RAMP: lip');
  p.line(-668, 300, 5.7, 'turn-in: Iron Avenue', 45);
  h = turn(p, h, Math.PI / 2, 28, 5.6, 'Iron Avenue, south (under the El)');
  p.line(-640, 622, 5.4, 'end of Iron Avenue', 49);
  h = turn(p, h, -Math.PI / 2, 28, 5.4, 'Pier Street, east');
  p.line(-585, 650, 5.4, 'plate ramp: foot');
  p.line(-545, 650, 5.4, 'PLATE RAMP: lip');
  p.line(-282, 650, 5.2, 'turn-in: River Drive', 50);
  h = turn(p, h, -Math.PI / 2, 28, 5.1, 'River Drive, north (river on the right, no rail)');
  p.line(-254, 452, 5.0, 'the Flyover leaves the quay', 45);
  const fa = Math.acos(1 - 86 / 190); // the Flyover S moves the road 86 m west
  h = turn(p, h, -fa, 95, 8.0, 'the Flyover S');
  h = turn(p, h, fa, 95, 11.0, 'Flyover S done');
  p.line(-340, 92, 19.0, 'the Big Left', 45);
  h = turn(p, h, -Math.PI / 2, 92, 22.3, 'on the Granite approach, heading west');
  p.line(-520, 0, 20.5, 'LUMEN LEAP: lip', 44);
  lumenDetour(p);
  p.line(-840, 0, 5.5, 'grid');
  void h; void N;
  const def: RouteDef = {
    id: 'ny-lumen', name: 'Lumen Loop', area: 'New York: Lumen Square and the river', theme: 'city', closed: true,
    points: p.heights(), width: 14, shoulder: 2.0, barrier: 'concrete', minY: 0.5, bridgeAbove: 6, checkpointSpacing: 300,
    wingGates: [{ launch: [-520, 0], land: [-760, 0], minSpeed: 22 }],
    driftZones: [], barrierZones: [],
  };
  return { def, path: p };
}

// ---------------------------------------------------------------------------------------------
// ---------------------------------------------------------------------------------------------
// NEW TYPES this layout asks the framework / gameplay team for (proposals)
// ---------------------------------------------------------------------------------------------

/** A physical launch ramp on the road (launches the wing for free). */
export interface RampDef {
  id: string;
  name: string;
  kind: 'bascule' | 'tow-flatbed' | 'plate-ramp';
  /** metres along the road of the lip (the ramp runs `length` metres before it) */
  at: number;
  /** lip centre, world */
  lip: [number, number, number];
  /** heading of travel at the lip, atan2(dx, dz) */
  heading: number;
  /** ramp length along the road, lip height above the road, width across (m) */
  length: number; height: number; width: number;
  /** lateral centre (m, + = right of the road centre) */
  lat: number;
  /** where a clean flight comes down: metres along the road (a range of straight road) */
  landFrom: number; landTo: number;
  over: string;
}

/** A glowing ring in the air. */
export interface RingDef {
  id: string;
  name: string;
  centre: [number, number, number];
  /** the ring's axis (the way through it), atan2(dx, dz) */
  heading: number;
  radius: number;
  on: string;
}

/** Per-side barrier zone (proposal: today's barrierZones apply to both sides and 'none' keeps the
 *  physics wall). side: +1 = right of travel, -1 = left, omitted = both. */
export interface SideBarrierZone { from: number; to: number; kind: BarrierKind; side?: 1 | -1; note?: string }

/** Structure under the road (proposal): today any sample > bridgeAbove gets box pillars every
 *  24 m, which would plant pillars in the river under a suspension span. */
export interface StructureZone { from: number; to: number; kind: 'stone-arches' | 'suspended' | 'steel-viaduct' | 'bascule' | 'quay'; note?: string }

export { Path, W, S, E, N };
export type { RoutePoint };
```

Tagged points, as built (metres along the road, from `verify.ts`):

```
## ny-rainlight: tagged points (metres along the road)
    0 m  (560, -480) y 5.5 nat 5.3 r str grade -0.1%  road start (Ropewalk Street)
  252 m  (308, -480) y 5.0 nat 5.0 r 139 grade -0.1%  Ropewalk Street ends: the Ferry Landing sweep
  334 m  (256, -428) y 5.0 nat 5.0 r 150 grade 0.0%  Wharf Road, south (river on the right, the Granite tower ahead)
  464 m  (256, -298) y 5.0 nat 5.0 r 66 grade 0.0%  slip gate: past the lip
  500 m  (278, -275) y 5.0 nat 5.0 r 76 grade 0.0%  Terminal Loop: east along the slip
  608 m  (368, -244) y 5.0 nat 5.0 r 138 grade 0.0%  Terminal Loop: south past the ferry terminal
  714 m  (339, -155) y 5.0 nat 5.0 r 86 grade 0.0%  Terminal Loop: west along the slip
  810 m  (256, -132) y 5.0 nat 5.0 r 55 grade 0.6%  Terminal Loop rejoins Wharf Road
  842 m  (256, -100) y 5.3 nat 5.0 r 571 grade 0.5%  Ferry Slip landing
 1056 m  (256, 114) y 5.3 nat 5.0 r 90 grade -0.3%  end of the Quay
 1104 m  (286, 144) y 5.0 nat 5.0 r 86 grade -0.3%  Dock Street, east
 1226 m  (408, 144) y 5.0 nat 5.1 r 70 grade 0.0%  the Jog
 1314 m  (465, 200) y 5.2 nat 5.0 r 79 grade 0.4%  end of the Jog
 1390 m  (541, 200) y 5.5 nat -9.0 r str grade 0.2%  canal bascule: leaf hinge
 1430 m  (581, 200) y 5.5 nat -3.4 r str grade -0.0%  BASCULE: lip (east bank)
 1610 m  (761, 200) y 5.6 nat 5.1 r 69 grade 1.1%  end of Dock Street
 1654 m  (788, 171) y 6.5 nat 5.1 r 84 grade 3.2%  Anchorage Road, north
 1696 m  (788, 129) y 8.2 nat 5.1 r 556 grade 4.1%  the Anchorage Curve
 1900 m  (658, 0) y 16.0 nat 5.1 r 435 grade 3.6%  Granite approach (stone arches), heading west
 2158 m  (400, 0) y 24.5 nat 5.1 r str grade 2.3%  E anchorage
 2342 m  (216, 0) y 27.0 nat -9.5 r str grade 2.0%  E tower arch
 2558 m  (-0, 0) y 30.0 nat -14.0 r str grade -0.0%  mid-span (crown, 30 m)
 2772 m  (-214, 0) y 27.0 nat -9.6 r str grade -2.5%  W tower arch
 2858 m  (-300, 0) y 25.0 nat 5.0 r str grade -2.2%  W anchorage
 3078 m  (-520, -0) y 20.4 nat 5.5 r 58 grade -4.3%  LUMEN LEAP: lip
 3112 m  (-542, -22) y 18.2 nat 5.5 r 53 grade -7.6%  exit ramp: north off the viaduct
 3228 m  (-591, -110) y 8.2 nat 5.7 r 108 grade -8.9%  Cannon Street, west
 3264 m  (-627, -110) y 5.7 nat 5.8 r str grade -3.6%  Cannon Street: under the El (street level)
 3404 m  (-738, -60) y 5.5 nat 6.1 r 110 grade 0.0%  Lumen Lane, south
 3476 m  (-760, 0) y 5.5 nat 6.1 r 57 grade 0.0%  into Lumen Square
 3596 m  (-880, 0) y 5.5 nat 6.4 r str grade 0.0%  FINISH (Lumen Square)
 3626 m  (-910, 0) y 5.5 nat 6.4 r str grade 0.0%  race road end

## ny-lumen: tagged points (metres along the road)
    0 m  (-880, 0) y 5.5 nat 6.4 r str grade 0.0%  START / FINISH (Lumen Square)
   92 m  (-972, 0) y 5.5 nat 6.5 r 78 grade 0.0%  turn-in: Lantern Avenue
  136 m  (-1000, 28) y 5.5 nat 6.5 r 80 grade 0.1%  Lantern Avenue, south
  380 m  (-1000, 272) y 6.1 nat 6.5 r 81 grade 0.1%  end of Lantern Avenue
  424 m  (-972, 300) y 6.1 nat 6.5 r 64 grade 0.0%  Clock Street, east
  450 m  (-946, 300) y 6.1 nat 6.5 r 692 grade -0.1%  tow ramp: foot
  490 m  (-906, 300) y 6.0 nat 6.4 r str grade -0.2%  TOW RAMP: lip
  728 m  (-668, 300) y 5.7 nat 5.9 r 79 grade -0.2%  turn-in: Iron Avenue
  772 m  (-640, 328) y 5.6 nat 5.8 r 81 grade -0.1%  Iron Avenue, south (under the El)
 1066 m  (-640, 622) y 5.4 nat 5.8 r 81 grade -0.0%  end of Iron Avenue
 1110 m  (-612, 650) y 5.4 nat 5.7 r 64 grade 0.0%  Pier Street, east
 1136 m  (-586, 650) y 5.4 nat 5.6 r 697 grade 0.0%  plate ramp: foot
 1176 m  (-546, 650) y 5.4 nat 5.5 r str grade -0.0%  PLATE RAMP: lip
 1440 m  (-282, 650) y 5.2 nat 5.0 r 83 grade -0.1%  turn-in: River Drive
 1484 m  (-254, 622) y 5.1 nat 5.0 r 76 grade -0.1%  River Drive, north (river on the right, no rail)
 1655 m  (-254, 452) y 5.1 nat 5.0 r 234 grade 1.6%  the Flyover leaves the quay
 1749 m  (-297, 373) y 8.0 nat 5.0 r str grade 3.2%  the Flyover S
 1843 m  (-340, 293) y 11.0 nat 5.1 r 244 grade 3.6%  Flyover S done
 2045 m  (-340, 91) y 19.0 nat 5.1 r 248 grade 3.1%  the Big Left
 2189 m  (-432, 0) y 22.2 nat 5.2 r 288 grade 0.0%  on the Granite approach, heading west
 2277 m  (-520, -0) y 20.4 nat 5.5 r 58 grade -4.3%  LUMEN LEAP: lip
 2311 m  (-542, -22) y 18.2 nat 5.5 r 53 grade -7.6%  exit ramp: north off the viaduct
 2427 m  (-591, -110) y 8.2 nat 5.7 r 108 grade -8.9%  Cannon Street, west
 2463 m  (-627, -110) y 5.7 nat 5.8 r str grade -3.6%  Cannon Street: under the El (street level)
 2603 m  (-738, -60) y 5.5 nat 6.1 r 111 grade 0.0%  Lumen Lane, south
 2675 m  (-760, 0) y 5.5 nat 6.1 r 57 grade 0.0%  into Lumen Square
 2755 m  (-840, 0) y 5.5 nat 6.3 r str grade 0.0%  grid
```

### 2.7 The first race in time (sprint, standing start, ideal line, taking both glides)

From `scripts/timeline.ts`: acceleration 7.5 (1 − v/92) m/s², capped by the game's speed profile; a car
committed to a gate doesn't brake for the detour corner after its lip; a glide flies its span at the lip
speed clamped to 30–70 m/s.

```
## ny-rainlight: standing start, ideal line, taking every glide
   8.7 s  127 km/h    252 m  Ropewalk Street ends: the Ferry Landing sweep
  10.8 s  158 km/h    334 m  Wharf Road, south (river on the right, the Granite tower ahead)
  12.9 s  186 km/h  GLIDE 225 m, 4.4 s
  23.4 s   80 km/h   1056 m  end of the Quay
  26.0 s   75 km/h   1104 m  Dock Street, east
  30.4 s   75 km/h   1226 m  the Jog
  34.9 s   72 km/h   1314 m  end of the Jog
  37.7 s  124 km/h   1390 m  canal bascule: leaf hinge
  38.7 s  142 km/h   1430 m  BASCULE: lip (east bank)
  43.5 s   74 km/h   1610 m  end of Dock Street
  46.1 s   72 km/h   1654 m  Anchorage Road, north
  47.8 s  106 km/h   1696 m  the Anchorage Curve
  53.5 s  140 km/h   1900 m  Granite approach (stone arches), heading west
  58.8 s  207 km/h   2158 m  E anchorage
  61.8 s  234 km/h   2342 m  E tower arch
  65.0 s  256 km/h   2558 m  mid-span (crown, 30 m)
  67.9 s  272 km/h   2772 m  W tower arch
  69.1 s  242 km/h   2858 m  W anchorage
  72.3 s  253 km/h   3078 m  LUMEN LEAP: lip
  72.3 s  253 km/h  GLIDE 239 m, 3.4 s
  79.8 s  141 km/h   3596 m  FINISH (Lumen Square)
  80.6 s  152 km/h   3626 m  race road end
finish/lap at 80.6 s

## ny-lumen: standing start, ideal line, taking every glide
   1.3 s   33 km/h      0 m  START / FINISH (Lumen Square)
   5.7 s   74 km/h     92 m  turn-in: Lantern Avenue
   8.3 s   70 km/h    136 m  Lantern Avenue, south
  15.8 s   74 km/h    380 m  end of Lantern Avenue
  18.4 s   73 km/h    424 m  Clock Street, east
  19.5 s   95 km/h    450 m  tow ramp: foot
  20.8 s  120 km/h    490 m  TOW RAMP: lip
  27.1 s   74 km/h    728 m  turn-in: Iron Avenue
  29.8 s   70 km/h    772 m  Iron Avenue, south (under the El)
  38.4 s   74 km/h   1066 m  end of Iron Avenue
  41.0 s   73 km/h   1110 m  Pier Street, east
  42.1 s   95 km/h   1136 m  plate ramp: foot
  43.4 s  120 km/h   1176 m  PLATE RAMP: lip
  50.3 s   73 km/h   1440 m  turn-in: River Drive
  52.9 s   71 km/h   1484 m  River Drive, north (river on the right, no rail)
  58.1 s  130 km/h   1655 m  the Flyover leaves the quay
  61.0 s  129 km/h   1749 m  the Flyover S
  64.0 s  118 km/h   1843 m  Flyover S done
  68.9 s  127 km/h   2045 m  the Big Left
  73.0 s  157 km/h   2189 m  on the Granite approach, heading west
  74.8 s  181 km/h   2277 m  LUMEN LEAP: lip
  74.8 s  181 km/h  GLIDE 239 m, 4.7 s
  82.6 s  123 km/h   2755 m  grid
  83.7 s  140 km/h      0 m  START / FINISH (Lumen Square)
  83.7 s  lap done (flying lap from the line: see the second lap)
finish/lap at 83.7 s
```

---

## 3. Terrain and water

**Shape.** A river 480 m wide (x −240 to +240) runs north–south through the map and opens at z ≈ +900 to
+1,470 into a harbour 3 km across; the far side of the harbour is low wooded hills (z > 4,300, 40–70 m).
Manhattan is the land west of the river; it rounds its southern tip at z ≈ 1,470 and is bounded by a
second, far river beyond x ≈ −2,860, with 75–95 m cliffs on its far side (x < −3,700). Brooklyn is the
land east of the river; its shore carries the Ferry Slip (60 × 100 m basin cut into the wharf) and the
Gowan Canal (40 m wide, from the harbour north to its head 80 m past Dock Street). Both banks are vertical
bulkheads: street level is 5 m above the water, the bed 9 m below at the wall and shelving to 14 m.
Manhattan rises 1.5 m in its first 760 m and 4 m in 2.6 km; Brooklyn is level along the wharf, then rises
5 m in 2.6 km; the Heights is a 15 m bluff of brownstones over Dock Street.

**Water.** One level, y = 0: river, slip, canal, harbour and far river are all connected, so the existing
sea plane (one quad at y = 0 drawn over the whole map) is the water; the terrain is above it on land and
9–14 m below it everywhere else. Rain-dimpled normal map and neon reflections as for the coast's sea at
night. Where a road runs within 30 m of a shore (Wharf Road, the Terminal Loop, the Quay, Dock Street at
the canal, River Drive) the bulkhead face is dressed with the `quays.ts` wall kit (granite courses, coping,
bollards, lamps) along the shore polyline; the terrain's 1.5 m bulkhead step stays hidden behind it.

**Bridges and structures** (no tunnels: New York's layering is all above ground; the one under-pass is the
sprint passing beneath its own bridge at the Quay):

| Structure | Where | Span and heights | Built as |
|---|---|---|---|
| **Granite Bridge**, towers | x ±215, z 0 | main span 430 m between towers; E side span 185 m (to x 400), W side span 85 m (to x −300). Towers 18 m along × 40 m across, top 90 m; one lancet arch 26 m clear, spring 48, apex 62. Feet in the river 16 m off each bulkhead | stone kit, one merged mesh per tower; four lanterns and red lights on top |
| Granite Bridge, deck and cables | sprint 2,158–2,858 m | road 24.5 (E anchorage) → 27.0 (towers) → 30.0 (crown, parabolic) → 25.0 (W anchorage). Deck 24 m wide: road corridor ±8.5, a promenade each side, hangers at ±11. Two main cables at z ±11: saddles 86 m, low point 34 m at mid-span. The deck's underside is 24–27 m over the water | steel girder deck + cables + hangers merged into one mesh; no pillars between the anchorages |
| Granite Bridge, anchorages | x 400 and −300 | 44 × 44 m granite blocks, tops 27 and 27.5 m (2 m above the deck) | stone kit |
| Brooklyn approach | sprint ~1,700–2,158 m (curve then x 658 → 400) | road 8 → 24.5 m on granite arches, 24 m bays, arches 9–16 m tall | stone-arch kit instanced per bay; lit market stalls under the arches |
| The Quay under the bridge | sprint ~950 m, x 256 | headroom 18.9 m under the deck girders | the sprint's one grade-separated crossing (21 m apart) |
| Manhattan approach | sprint 2,858–3,078; circuit 2,189–2,277 | road 25 → 20.4 m at the lip; 15 m above Bridge Street at its stub end | stone-arch kit; the stub ends in the Leap's kicker |
| Exit ramp (the Leap's detour) | sprint 3,078–3,264 (arches 3,112–3,234); circuit 2,277–2,463 | 20.4 → 5.5 m, max grade −8.9%, r 22 right then r 50 left | stone arches, then retaining walls |
| **The Flyover** | circuit 1,709–2,159 | a riveted steel trestle off the quay, 5 → 19 m, then 22 m | steel-viaduct kit (bents every 18 m, instanced); lamp standards every 30 m |
| **Gowan Canal bascule** | sprint 1,390–1,430, x 540–580 | 40 m single leaf over the 40 m canal, hinged on the west bank, tip raised 2.6 m | leaf + counterweight + operator hut; warning lights |
| **The El** (Iron Avenue Line) | x −640, z −1,700 → +1,150 (bending west into Downtown beyond) | street 5.5; girder underside 10.7; rails 11.8; train roof 15.6. Deck 10 m (two tracks); column rows at x −654 and −626 every 15 m: 370 kept, 12 dropped where a race road passes under (spans of 30–45 m there) | instanced 15 m span + instanced columns; one station (Cannon Street, z −270 to −210) |
| **Riveter Bridge** | z −1,650 | towers at x ±200, top 110; deck 40 m; 1,040 m long | horizon mesh, lights only at night |
| **Northgate Arch** | z −3,600 | 520 m steel through-arch, top 95 | horizon card |

The road heights on the Granite Bridge come from `graniteDeckY` (below) and are written into the control
points, so the spline, the walls and the gate apexes all see the real deck.

**The code.** A complete, dependency-free module. The Track imports `nyNaturalHeight` as its
`naturalHeight` (the Japan prototype's convention); `nyZoneAt` drives ground colour and the district kits;
the constants size the bridge and the El.

```ts
// New York (Driftwing GP world tour): layout data for the "Rainlight" city.
// Local frame for the whole city: +x east (Brooklyn), +z south (the harbour), y up, metres.
// Water level y = 0. Origin: mid-span of the Granite Bridge, on the race centreline.
// Pure TS, no three.js. The route defs use the game's RouteDef / RoutePoint / WingGateDef shapes.


// ---------------------------------------------------------------------------------------------
// small maths
// ---------------------------------------------------------------------------------------------
export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

// ---------------------------------------------------------------------------------------------
// TERRAIN AND WATER
// ---------------------------------------------------------------------------------------------

export const WATER_Y = 0;
/** street level next to the water, both banks (m above the water) */
export const STREET_Y = 5;

/** Manhattan's shore (the west bank of the river, south round the island's tip and north up the
 *  far river), listed with the land on the RIGHT of the walking direction. */
export const MANHATTAN_SHORE: [number, number][] = [
  [-262, -5200], [-250, -3000], [-242, -1500], [-240, -800], [-240, 900], [-262, 1060],
  [-330, 1210], [-450, 1330], [-640, 1420], [-900, 1470], [-1200, 1470], [-1550, 1420],
  [-1900, 1300], [-2250, 1080], [-2550, 760], [-2760, 300], [-2860, -400], [-2900, -1500],
  [-2950, -3000], [-3050, -5200],
];

/** Brooklyn's shore: the east bank, the Ferry Slip, the canal and the harbour shore, listed north to
 *  south then east, with the land on the LEFT of the walking direction. */
export const BROOKLYN_SHORE: [number, number][] = [
  [262, -5200], [250, -3000], [243, -1500], [240, -800],
  // the Ferry Slip: 60 m wide, cut 100 m into the wharf
  [240, -245], [340, -245], [340, -185], [240, -185],
  [240, 820], [300, 900], [420, 935], [540, 950],
  // the Gowan Canal: 40 m wide, from the harbour north to its head 80 m past Dock Street
  [540, 120], [580, 120], [580, 955],
  [900, 1000], [1300, 1060], [1800, 1180], [2400, 1260], [3200, 1240], [4200, 1150], [5600, 1100],
];

/** Signed distance from a polyline "shore" (positive on the land side), plus the nearest segment. */
function shoreDistance(pl: [number, number][], landOnRight: boolean, x: number, z: number): number {
  let best = Infinity, sign = 1;
  for (let i = 1; i < pl.length; i++) {
    const [ax, az] = pl[i - 1], [bx, bz] = pl[i];
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const px = ax + dx * t, pz = az + dz * t;
    const d = Math.hypot(x - px, z - pz);
    if (d < best) {
      best = d;
      // side of the segment: cross > 0 means the point is to the right of a->b in an x-east,
      // z-south frame (right of forward (dx, dz) is (-dz, dx))
      const cross = (x - ax) * -dz + (z - az) * dx;
      sign = (cross > 0) === landOnRight ? 1 : -1;
    }
  }
  return best * sign;
}

/** distance into Manhattan's land (negative in the water) */
export const manhattanLand = (x: number, z: number) => shoreDistance(MANHATTAN_SHORE, true, x, z);
/** distance into Brooklyn's land (negative in the water) */
export const brooklynLand = (x: number, z: number) => shoreDistance(BROOKLYN_SHORE, false, x, z);

/** Brooklyn Heights-style bluff: brownstones 15 m above Dock Street, over the harbour. */
export function bluff(x: number, z: number) {
  // a rounded rectangle from x 300..525, z 380..900, its north face a 20 m slope down to Dock Street
  const inX = smoothstep(285, 305, x) * (1 - smoothstep(520, 535, x));
  const inZ = smoothstep(345, 395, z) * (1 - smoothstep(905, 930, z));
  return 15 * inX * inZ;
}

/** The cliffs across the far (west) river, for the west horizon. */
export function palisades(x: number, z: number) {
  return 95 * smoothstep(-3500, -3900, x) * (0.85 + 0.15 * Math.sin(z * 0.0021));
}

/** The far side of the harbour (south horizon): low wooded hills with lights, 4.3 km out. */
export function farShore(x: number, z: number) {
  return 70 * smoothstep(4200, 4900, z) * (0.6 + 0.25 * Math.sin(x * 0.0013) + 0.15 * Math.sin(x * 0.0041 + 1.3));
}

/** Natural height of the city before any road is carved (m). */
export function nyNaturalHeight(x: number, z: number): number {
  const dm = manhattanLand(x, z);
  const db = brooklynLand(x, z);
  const d = Math.max(dm, db); // how far onto land (negative = water)
  if (d < 0) {
    // the river bed: a bulkhead drop of 9 m, then shelving to 14 m deep
    const bed = -9 - 5 * smoothstep(0, 120, -d);
    // the far shores (the west cliffs, the harbour's far side) rise out of the water again
    return Math.max(bed, palisades(x, z) - 20, farShore(x, z) - 20);
  }
  if (d < 1.5) return lerp(-9, STREET_Y, d / 1.5); // the bulkhead face (a stone/timber sea wall kit hides it)
  let h = STREET_Y;
  if (dm > 0) {
    // Manhattan rises gently inland: +1.5 m by Lantern Avenue, +4 m two kilometres in
    h += 1.5 * smoothstep(0, 760, dm) + 2.5 * smoothstep(760, 2600, dm);
  } else {
    // Brooklyn: level along the wharf, rising to +5 m two kilometres inland, plus the bluff
    h += 0.5 * smoothstep(0, 600, db) + 4.5 * smoothstep(600, 2600, db) + bluff(x, z);
  }
  return h + palisades(x, z);
}

export type NyZone = 'river' | 'wharf' | 'heights' | 'brooklyn' | 'civic' | 'lumen' | 'midtown' | 'downtown' | 'manhattan' | 'cliffs' | 'farshore';

/** What kind of city this is (drives the building kit, the ground colours and the props). */
export function nyZoneAt(x: number, z: number): NyZone {
  if (nyNaturalHeight(x, z) < 0.5) return 'river';
  if (x < -3300) return 'cliffs';
  if (z > 3000) return 'farshore';
  if (x > 0) {
    if (bluff(x, z) > 7) return 'heights';
    if (x < 1000 && z > -900 && z < 600) return 'wharf';
    return 'brooklyn';
  }
  if (x > -660 && z > -420 && z < 420) return 'civic';
  if (x > -1080 && x <= -660 && z > -70 && z < 70) return 'lumen';
  if (z < -1150) return 'midtown';
  if (z > 640) return 'downtown';
  return 'manhattan';
}

// ---------------------------------------------------------------------------------------------
// THE GRANITE BRIDGE (the hero bridge) and the approaches: road heights along the race centreline
// ---------------------------------------------------------------------------------------------

export const GRANITE = {
  /** race roadway centreline = bridge axis */
  z: 0,
  towerX: [-215, 215] as const,
  anchorX: [-300, 400] as const,
  deckAtTower: 27, deckCrown: 30, deckAnchorW: 25, deckAnchorE: 24.5,
  towerTop: 90, archClearWidth: 26, archSpring: 48, archApex: 62,
  /** two main cables at z +-11: the 24 m deck (road corridor +-8.5, a 2.5 m promenade each side
   *  with the hangers at its outer edge) passes through the 26 m arch with 1 m to spare */
  cableSaddle: 86, cableLow: 34, cablePlanes: [-11, 11] as const,
  /** tower footprint: 18 m along the bridge (x), 40 m across (z); the arch is the middle 26 m */
  towerFoot: { alongX: 18, acrossZ: 40 },
  /** anchorage blocks: 44 m along x, 44 m across, top 2 m above the deck */
  anchorage: { alongX: 44, acrossZ: 44 },
};

/** Road surface height on the bridge and its approaches, as a function of x on the axis (z = 0). */
export function graniteDeckY(x: number): number {
  const g = GRANITE;
  if (x >= g.towerX[0] && x <= g.towerX[1]) return g.deckCrown - (g.deckCrown - g.deckAtTower) * (x / g.towerX[1]) ** 2;
  if (x > g.towerX[1]) return lerp(g.deckAtTower, g.deckAnchorE, clamp((x - g.towerX[1]) / (g.anchorX[1] - g.towerX[1]), 0, 1));
  return lerp(g.deckAtTower, g.deckAnchorW, clamp((g.towerX[0] - x) / (g.towerX[0] - g.anchorX[0]), 0, 1));
}


// ---------------------------------------------------------------------------------------------
// THE EL (the elevated railway): Iron Avenue, x = -640, north-south across the whole map
// ---------------------------------------------------------------------------------------------
export const EL = {
  x: -640,
  /** from the north (Midtown) to the south (it bends west into Downtown past z = 1100) */
  z0: -1700, z1: 1150,
  /** street level under it, the girders' underside, the rails, a train's roof (m, absolute) */
  street: 5.5, underside: 10.7, rail: 11.8, trainRoof: 15.6,
  /** deck width (two tracks) and the two column rows along the kerbs */
  deckW: 10, colX: [-654, -626] as const, colStep: 15,
};
```

Check values (from `scripts/probe.ts`): mid-river −14.0; Lumen Square 6.4; Ropewalk 5.3; in the Ferry Slip
−9.8; in the canal −9.4; the canal's head 5.0; the Quay 5.0; River Drive 5.0, and 11 m east of it −9.0;
the harbour −14.0; the far river −14.0; the cliffs 48 m at x −3,800; the Heights 20.1; the far shore
21.8 m at z 4,700; Brooklyn 2 km inland 6.5; the Aurelian's foot 7.0.

Bridge-flag runs today (`y − ground > bridgeAbove 6`): sprint 1,390–1,432 m (the bascule) and
1,774–3,190 m; circuit 1,845–2,391 m. Today's pipeline would put box pillars every 24 m along those runs,
including 18 in the river under the suspended span and two in the canal; section 6 asks for that to follow
`structures` (or at least to skip pillars where the natural ground is under water).

---

## 4. Placement map

![The race area](out/map-routes.png)

*`out/map-routes.png`: both routes, the gates (dashed: lip dot to landing ring), ramps, rings, drift
zones, no-rail edges (red dashes), the El's column rows, spectator groups, hero landmarks. 0.75 px/m.*

![The city and its sightlines](out/map-city.png)

*`out/map-city.png`: the city around the race area with six sightline wedges (±30° or ±20°) from the
sprint grid, the crown, the Leap lip, Wharf Road, River Drive and Lantern Avenue. 0.28 px/m.*

![The world and its horizons](out/map-world.png)

*`out/map-world.png`: everything out to the horizons; the white box is the race area. 0.1 px/m.*

### 4.1 Every place, relative to the road

Generated from `scripts/nycPlaces.ts` (`out/places.md`): footprint centre and size, top height, and the
nearest race road (route, metres, side of travel, metres from the road's edge; decks passing over or
under a place don't count for it). `verify.ts` checks every footprint is at least 4 m beyond the corridor
(road + shoulder) of both routes and clear of both glide corridors: **59 places, 0 problems.** The El's
columns are checked the same way (12 dropped, listed in section 3).

| Place | Kind | Centre (x, z) | Footprint w x d, top | Nearest road (route, metre, side, metres from the road edge) | What it is |
|---|---|---|---|---|---|
| Granite Bridge, east tower | hero | 215, 0 | 18 x 40, 90 m | sprint 2334 m R, the race road runs through or over it | rain-dark granite, one central lancet arch 26 m wide, spring 48, apex 62; four lamp lanterns and red aviation lights on top; foot in the river 25 m off the Brooklyn bulkhead |
| Granite Bridge, west tower | hero | -215, 0 | 18 x 40, 90 m | sprint 2764 m R, the race road runs through or over it; circuit 2075 m R, 120 m | the same; seen from the crown it frames the two Lumen Gate towers 690 m beyond |
| East anchorage | bridge | 400, 0 | 44 x 44, 27 m | sprint 2136 m R, the race road runs through or over it | granite block, cable shoes on top, deck 24.5 runs over it |
| West anchorage | bridge | -300, 0 | 44 x 44, 27.5 m | sprint 2836 m R, the race road runs through or over it; circuit 2097 m R, 31 m | granite block, deck 25 runs over it; River Drive passes its east face |
| Brooklyn approach arches | bridge | 529, 0 | 258 x 26, 26 m | sprint 1900 m L, the race road runs through or over it | granite arch viaduct, 24 m bays, arches 9-16 m tall; lit market stalls under the arches |
| Manhattan approach arches | bridge | -410, 0 | 176 x 26, 27 m | sprint 2880 m R, the race road runs through or over it; circuit 2141 m L, the race road runs through or over it | granite arch viaduct ending in the Lumen Leap lip at x -520 |
| Riveter Bridge (steel suspension, not raced) | landmark | 0, -1650 | 1040 x 30, 110 m | sprint 240 m R, 1148 m | blue-grey riveted lattice towers at x +-200 (top 110), deck 40, necklace lights; the second big bridge, north |
| Northgate Arch (steel through-arch) | horizon | 0, -3600 | 520 x 24, 95 m | sprint 248 m R, 3102 m | far north silhouette, red-lit arch over the river |
| Lume ferry in the slip | prop | 303, -215 | 66 x 16, 17 m | sprint 630 m R, 26 m | LUME FERRIES livery, lit decks, passengers waving from the top deck (the slip-gate crowd); stern 16 m clear of the glide line |
| Fireboat | prop | 0, 260 | 30 x 8, 10 m | sprint 1070 m R, 267 m; circuit 1703 m R, 281 m | mid-river south of the bridge, three water arcs lit from below (seen from the Quay and the bridge) |
| Red tug in the canal | prop | 560, 228 | 10 x 24, 9 m | sprint 1406 m R, 10 m | waits under the raised bascule leaf |
| Gravel barges and a crane barge | prop | 40, -700 | 120 x 26, 30 m | sprint 288 m R, 272 m | moored mid-river north of the bridge, work lights |
| Ropewalk warehouses (north side) | district | 437, -514 | 246 x 30, 36 m | sprint 240 m R, 12 m | brick, 6-9 storeys, loading docks, iron shutters, water towers; facades 17 m from the start straight |
| Ropewalk warehouses (south side) | district | 452, -447 | 216 x 30, 32 m | sprint 0 m L, 12 m | brick, fire escapes, lit windows, the start crowd on the loading docks in front |
| ORBELLA SUGAR roof sign | landmark | 296, -580 | 52 x 40, 46 m | sprint 240 m R, 73 m | a 6-storey refinery warehouse with a 10 m red neon sign on a steel frame, facing west over the river; 24 deg right of the start grid |
| Start crowd | crowd | 520, -464 | 40 x 4, 7 m | sprint 20 m L, 8 m | umbrellas on the loading dock south of the grid |
| Slip-gate crowd | crowd | 300, -320 | 30 x 12, 7 m | sprint 436 m L, 23 m | on the quay between Wharf Road and the Terminal Loop |
| Ferry terminal | landmark | 348, -215 | 12 x 56, 22 m | sprint 666 m R, 7 m | iron-and-glass shed at the slip head with a clock turret (top 22) |
| Wharf Road sheds | district | 300, -380 | 56 x 70, 18 m | sprint 382 m L, 9 m | low brick sheds east of Wharf Road; the river side is open |
| Quay crates and a rail spur | prop | 285, 30 | 10 x 120, 9 m | sprint 914 m L, 18 m | land side of the Quay only, under the bridge deck; the river side is open granite with bollards |
| Dock Street warehouses (north) | district | 640, 160 | 200 x 44, 30 m | sprint 1390 m L, 12 m | brick and timber, cobbled loading yards |
| Dock Street warehouses (south) | district | 660, 245 | 160 x 50, 28 m | sprint 1590 m R, 13 m | between Dock Street and the Heights; steam from manholes at the Jog |
| The Jog block | district | 360, 190 | 70 x 50, 24 m | sprint 1144 m R, 14 m | the corner building the Jog wraps round; neon bar sign NIGHTJAR NOODLES |
| Bascule operator hut | prop | 526, 180 | 12 x 12, 12 m | sprint 1370 m L, 7 m | with warning lights, raised barrier arms |
| The Heights (brownstones on the bluff) | district | 412, 640 | 225 x 500, 32 m | sprint 2034 m L, 384 m | four-storey brownstones 15 m above Dock Street, a lit promenade on the river edge, trees |
| Downtown Brooklyn towers | horizon | 1300, -150 | 600 x 700, 220 m | sprint 1668 m R, 205 m | glass and brick towers 120-220 m: the east horizon from the bridge |
| Harbour container cranes | horizon | 2400, 1180 | 2200 x 120, 80 m | sprint 1622 m R, 1054 m | 8 cranes, red lights, a container ship |
| Courthouse (granite colonnade) | landmark | -440, 150 | 60 x 50, 38 m | circuit 1963 m L, 63 m; sprint 2968 m L, 119 m | south of the approach, inside the Flyover |
| Lamplighter Park | district | -415, 65 | 40 x 30, 12 m | circuit 1967 m L, 98 m; sprint 3140 m R, 140 m | trees and lamps inside the Big Left |
| Civic blocks north of the approach | district | -420, -140 | 200 x 120, 60 m | circuit 2363 m R, 16 m; sprint 3164 m R, 17 m | stone office blocks, lit cornices; the exit ramp runs along their east side |
| Cannon Street El station | rail | -640, -240 | 16 x 60, 18 m | sprint 3286 m R, 93 m; circuit 2485 m R, 93 m | iron canopy on the El, 240 m north of the glide |
| Lumen Gate tower (north) | hero | -690, -38 | 28 x 28, 150 m | circuit 2629 m L, 26 m; sprint 3430 m L, 27 m | screen tower: wrap-around LED skin, fictional brands; with its twin frames the Lumen Leap |
| Lumen Gate tower (south) | hero | -690, 38 | 28 x 28, 150 m | circuit 2655 m L, 41 m; sprint 3456 m L, 41 m | its twin |
| Lumen Square screens (NE) | district | -800, -100 | 60 x 40, 110 m | sprint 3392 m R, 27 m; circuit 2591 m R, 26 m | screen-clad block, ticker band |
| Lumen Square screens (N) | district | -910, -100 | 70 x 50, 140 m | circuit 66 m R, 68 m; sprint 3592 m R, 69 m | the biggest screen: the race feed |
| Lumen Square screens (NW) | district | -1040, -95 | 60 x 40, 120 m | circuit 102 m R, 72 m; sprint 3626 m R, 119 m | neon stack |
| Lumen Square screens (SE) | district | -790, 100 | 60 x 40, 100 m | sprint 3488 m L, 73 m; circuit 2687 m L, 72 m | theatre marquee and screens |
| Lumen Square screens (S) | district | -900, 100 | 70 x 50, 130 m | circuit 190 m L, 58 m; sprint 3582 m L, 69 m | screens and a giant animated koi in neon |
| Lumen Square screens (SW) | district | -1060, 95 | 50 x 40, 95 m | circuit 184 m R, 28 m; sprint 3626 m L, 139 m | corner of Lantern Avenue |
| Finish crowd (north) | crowd | -880, -17 | 40 x 6, 8 m | sprint 3578 m R, 8 m; circuit 0 m R, 7 m | stands behind the barriers at the line |
| Finish crowd (south) | crowd | -880, 17 | 40 x 6, 8 m | sprint 3578 m L, 8 m; circuit 0 m L, 7 m | stands behind the barriers at the line |
| Lumen Leap crowd | crowd | -560, 42 | 40 x 14, 22 m | circuit 2285 m L, 29 m; sprint 3086 m L, 29 m | on the roof terrace of a civic building beside the lip |
| Landing crowd | crowd | -760, 35 | 30 x 8, 8 m | sprint 3488 m L, 24 m; circuit 2687 m L, 23 m | south edge of the square under the Lumen Gate |
| The Aurelian Building (Art Deco hero tower) | hero | -1500, -300 | 70 x 70, 380 m | circuit 122 m R, 536 m | original: limestone shaft, green-copper setbacks, a crown of four stacked amber lantern rings and a slim beacon; 5 deg left of the start straight, 11 deg right of the road on the bridge |
| Vela Tower (glass hero tower) | hero | -1100, 1000 | 60 x 60, 420 m | circuit 1084 m R, 538 m | original: faceted dark glass, a glowing sail-shaped crown; the tallest thing in every southward and westward view |
| Clockworks Building | landmark | -1035, 335 | 24 x 24, 72 m | circuit 402 m R, 35 m; sprint 3626 m L, 336 m | cast-iron clock tower, four lit faces at 55 m; ahead-right all the way down Lantern Avenue |
| Lantern Avenue theatres (west) | district | -1040, 150 | 48 x 220, 70 m | circuit 150 m R, 9 m; sprint 3626 m L, 107 m | marquees with invented shows, canopies |
| Lantern Avenue theatres (east) | district | -960, 160 | 40 x 200, 60 m | circuit 190 m L, 13 m; sprint 3626 m L, 61 m | marquees, a parked taxi line at the kerb (13 m out) |
| Cedar Lane taxi queue (north) | prop | -840, 275 | 8 x 20, 2 m | circuit 552 m L, 8 m; sprint 3554 m L, 259 m | yellow cabs waiting at the red light under the tow-ramp flight |
| Cedar Lane taxi queue (south) | prop | -840, 325 | 8 x 20, 2 m | circuit 552 m R, 8 m; sprint 3554 m L, 309 m | the same, south side |
| Clock Street blocks (north) | district | -800, 255 | 230 x 50, 55 m | circuit 710 m L, 13 m; sprint 3488 m L, 223 m | cast-iron lofts |
| Clock Street blocks (south) | district | -800, 345 | 230 x 50, 50 m | circuit 482 m R, 13 m; sprint 3488 m L, 313 m | cast-iron lofts, a tow truck parked at the kerb beside its own lowered flatbed |
| Iron Avenue shops (west) | district | -680, 475 | 40 x 250, 35 m | circuit 1044 m R, 13 m; sprint 3474 m L, 347 m | shops with roll-down shutters behind the El columns |
| Iron Avenue shops (east) | district | -600, 475 | 40 x 250, 35 m | circuit 794 m L, 13 m; sprint 3082 m L, 346 m | the same |
| Pier Street blocks (north) | district | -450, 610 | 250 x 40, 70 m | circuit 1148 m L, 13 m | the street-works site in front: barrels at the kerb, a striped steam stack |
| Downtown towers | district | -800, 900 | 700 x 360, 300 m | circuit 1118 m R, 62 m | glass and stone towers 100-300 m south of Pier Street |
| River Drive embankment lamps | prop | -300, 540 | 10 x 150, 8 m | circuit 1416 m L, 28 m | land side of River Drive only; the river side is open |
| Midtown towers | horizon | -1500, -1900 | 1800 x 1400, 330 m | sprint 3308 m R, 1083 m | Art Deco and glass, 150-330 m: the north-west skyline |
| Harbour statue on its island fort | horizon | -900, 3200 | 120 x 120, 93 m | circuit 1110 m R, 2492 m | a real 1886 public monument (allowed); a distant 4k-triangle silhouette, torch lit |

### 4.2 Sightlines

From `out/sightlines.txt`: what is within ±60° of the direction of travel at key points (bearing, +
right / − left; distance; how high the top stands above the driver's eye). Hidden-by-buildings is not
modelled: the notes say what the street geometry leaves open.

```
sprint grid (pole, facing west down Ropewalk Street) [sprint 24 m, (536, -480), eye y 6.7, heading -90 deg]
   Granite tower E: -56 deg, 577 m, top 8.2 deg up
   Granite tower W: -33 deg, 891 m, top 5.3 deg up
   Aurelian (380): -5 deg, 2044 m, top 10.4 deg up
   Vela Tower (420): -42 deg, 2206 m, top 10.6 deg up
   Lumen Gate N (150): -20 deg, 1303 m, top 6.3 deg up
   Lumen Gate S (150): -23 deg, 1331 m, top 6.1 deg up
   Riveter Bridge tower W (110): +58 deg, 1382 m, top 4.3 deg up
   Clockworks (72): -27 deg, 1770 m, top 2.1 deg up
   ORBELLA SUGAR sign (46): +23 deg, 260 m, top 8.6 deg up
   Ferry terminal clock (22): -55 deg, 325 m, top 2.7 deg up
   Midtown (330): +35 deg, 2482 m, top 7.4 deg up
   Downtown towers (300): -46 deg, 1921 m, top 8.7 deg up
   West cliffs (95): -6 deg, 4263 m, top 1.2 deg up
Wharf Road (heading south, slip gate ahead) [sprint 340 m, (256, -422), eye y 6.2, heading -1 deg]
   Granite tower E: +5 deg, 424 m, top 11.2 deg up
   Granite tower W: +48 deg, 632 m, top 7.6 deg up
   Vela Tower (420): +43 deg, 1965 m, top 11.9 deg up
   Clockworks (72): +59 deg, 1496 m, top 2.5 deg up
   Ferry terminal clock (22): -25 deg, 226 m, top 4.0 deg up
   Harbour statue (93): +17 deg, 3802 m, top 1.3 deg up
   Downtown towers (300): +38 deg, 1692 m, top 9.9 deg up
slip gate lip [sprint 436 m, (256, -326), eye y 6.2, heading -1 deg]
   Granite tower E: +6 deg, 328 m, top 14.3 deg up
   Granite tower W: +54 deg, 572 m, top 8.3 deg up
   Vela Tower (420): +44 deg, 1896 m, top 12.3 deg up
   Ferry terminal clock (22): -41 deg, 144 m, top 6.3 deg up
   Harbour statue (93): +17 deg, 3710 m, top 1.3 deg up
   Downtown towers (300): +40 deg, 1618 m, top 10.3 deg up
the Quay, under the Granite deck [sprint 950 m, (256, 8), eye y 6.5, heading 0 deg]
   Vela Tower (420): +54 deg, 1680 m, top 13.8 deg up
   Harbour statue (93): +20 deg, 3395 m, top 1.5 deg up
   Downtown towers (300): +50 deg, 1383 m, top 12.0 deg up
canal bascule lip [sprint 1430 m, (581, 200), eye y 6.7, heading 90 deg]
   Downtown Brooklyn (220): -26 deg, 800 m, top 14.9 deg up
Anchorage Curve exit, on the stone arches [sprint 1930 m, (628, -0), eye y 18.2, heading -90 deg]
   Granite tower E: +0 deg, 413 m, top 9.9 deg up
   Granite tower W: +0 deg, 843 m, top 4.9 deg up
   Aurelian (380): +8 deg, 2149 m, top 9.6 deg up
   Vela Tower (420): -30 deg, 1996 m, top 11.4 deg up
   Lumen Gate N (150): +2 deg, 1318 m, top 5.7 deg up
   Lumen Gate S (150): -1 deg, 1318 m, top 5.7 deg up
   Clockworks (72): -11 deg, 1696 m, top 1.8 deg up
   Ferry terminal clock (22): +38 deg, 353 m, top 0.6 deg up
   Midtown (330): +42 deg, 2853 m, top 6.2 deg up
   Downtown towers (300): -32 deg, 1688 m, top 9.5 deg up
   West cliffs (95): +0 deg, 4328 m, top 1.0 deg up
E tower arch [sprint 2342 m, (216, 0), eye y 28.2, heading -90 deg]
   Granite tower E: +0 deg, 1 m, top 89.4 deg up
   Granite tower W: +0 deg, 431 m, top 8.2 deg up
   Aurelian (380): +10 deg, 1742 m, top 11.4 deg up
   Vela Tower (420): -37 deg, 1653 m, top 13.3 deg up
   Lumen Gate N (150): +2 deg, 906 m, top 7.7 deg up
   Lumen Gate S (150): -2 deg, 906 m, top 7.7 deg up
   Clockworks (72): -15 deg, 1295 m, top 1.9 deg up
   Midtown (330): +48 deg, 2560 m, top 6.7 deg up
   Downtown towers (300): -42 deg, 1357 m, top 11.3 deg up
   West cliffs (95): +0 deg, 3916 m, top 1.0 deg up
mid-span crown [sprint 2558 m, (-0, 0), eye y 31.2, heading -90 deg]
   Granite tower W: +0 deg, 215 m, top 15.3 deg up
   Aurelian (380): +11 deg, 1529 m, top 12.8 deg up
   Vela Tower (420): -42 deg, 1486 m, top 14.7 deg up
   Lumen Gate N (150): +3 deg, 691 m, top 9.8 deg up
   Lumen Gate S (150): -3 deg, 691 m, top 9.8 deg up
   Clockworks (72): -18 deg, 1088 m, top 2.1 deg up
   Midtown (330): +52 deg, 2421 m, top 7.0 deg up
   Downtown towers (300): -48 deg, 1204 m, top 12.6 deg up
   West cliffs (95): +0 deg, 3700 m, top 1.0 deg up
Lumen Leap lip [sprint 3078 m, (-520, -0), eye y 21.6, heading -97 deg]
   Aurelian (380): +10 deg, 1025 m, top 19.3 deg up
   Lumen Gate N (150): +6 deg, 174 m, top 36.5 deg up
   Lumen Gate S (150): -19 deg, 174 m, top 36.5 deg up
   Clockworks (72): -40 deg, 614 m, top 4.7 deg up
   Midtown (330): +56 deg, 2138 m, top 8.2 deg up
   West cliffs (95): -7 deg, 3180 m, top 1.3 deg up
finish line [sprint 3596 m, (-880, 0), eye y 6.7, heading -90 deg]
   Aurelian (380): +26 deg, 689 m, top 28.5 deg up
   West cliffs (95): +0 deg, 2820 m, top 1.8 deg up
circuit grid (Lumen Square, facing west) [circuit 0 m, (-880, 0), eye y 6.7, heading -90 deg]
   Aurelian (380): +26 deg, 689 m, top 28.5 deg up
   West cliffs (95): +0 deg, 2820 m, top 1.8 deg up
Lantern Avenue (heading south) [circuit 200 m, (-1000, 92), eye y 6.9, heading 0 deg]
   Vela Tower (420): +6 deg, 914 m, top 24.3 deg up
   Clockworks (72): +8 deg, 246 m, top 14.9 deg up
   Harbour statue (93): -2 deg, 3110 m, top 1.6 deg up
   Downtown towers (300): -14 deg, 832 m, top 19.4 deg up
Clock Street (heading east) [circuit 600 m, (-796, 300), eye y 7.1, heading 90 deg]
   Granite tower E: -17 deg, 1055 m, top 4.5 deg up
   Granite tower W: -27 deg, 654 m, top 7.2 deg up
   ORBELLA SUGAR sign (46): -39 deg, 1402 m, top 1.6 deg up
   Ferry terminal clock (22): -24 deg, 1255 m, top 0.7 deg up
   Downtown Brooklyn (220): -12 deg, 2144 m, top 5.7 deg up
Iron Avenue under the El (heading south) [circuit 900 m, (-640, 456), eye y 6.7, heading 0 deg]
   Vela Tower (420): +40 deg, 712 m, top 30.1 deg up
   Harbour statue (93): +5 deg, 2756 m, top 1.8 deg up
   Downtown towers (300): +20 deg, 472 m, top 31.9 deg up
Pier Street (heading east) [circuit 1300 m, (-422, 650), eye y 6.5, heading 90 deg]
   Granite tower E: -46 deg, 910 m, top 5.2 deg up
   ORBELLA SUGAR sign (46): -60 deg, 1424 m, top 1.6 deg up
   Ferry terminal clock (22): -48 deg, 1158 m, top 0.8 deg up
   Downtown Brooklyn (220): -25 deg, 1899 m, top 6.4 deg up
River Drive (heading north, river on the right) [circuit 1600 m, (-254, 506), eye y 6.2, heading 180 deg]
   Granite tower E: +43 deg, 690 m, top 6.9 deg up
   Granite tower W: +4 deg, 507 m, top 9.4 deg up
   Aurelian (380): -57 deg, 1484 m, top 14.1 deg up
   Lumen Gate N (150): -39 deg, 697 m, top 11.7 deg up
   Lumen Gate S (150): -43 deg, 640 m, top 12.7 deg up
   Riveter Bridge tower W (110): +1 deg, 2157 m, top 2.8 deg up
   Riveter Bridge tower E (110): +12 deg, 2203 m, top 2.7 deg up
   ORBELLA SUGAR sign (46): +27 deg, 1217 m, top 1.9 deg up
   Ferry terminal clock (22): +40 deg, 939 m, top 1.0 deg up
   Northgate Arch (95): +4 deg, 4114 m, top 1.2 deg up
   Midtown (330): -27 deg, 2709 m, top 6.8 deg up
top of the Flyover, the Big Left [circuit 2045 m, (-340, 91), eye y 20.2, heading -179 deg]
   Granite tower W: +55 deg, 155 m, top 24.3 deg up
   Riveter Bridge tower W (110): +6 deg, 1747 m, top 2.9 deg up
   Riveter Bridge tower E (110): +18 deg, 1823 m, top 2.8 deg up
   ORBELLA SUGAR sign (46): +45 deg, 925 m, top 1.6 deg up
   Northgate Arch (95): +6 deg, 3707 m, top 1.2 deg up
   Midtown (330): -29 deg, 2304 m, top 7.7 deg up
framing from the crown (0, 0): the W tower arch's 26 m opening spans +-3.46 deg; the Lumen Gate towers' inner faces sit at +-1.99 deg and their outer faces at +-4.31 deg, so the arch frames the gap and the inner half of each tower
ground check: nat height at the Lumen Gate towers 6.0 m
```

What the street geometry does with that:
- **Sprint grid.** Ropewalk Street is a canyon 37 m wide between facades; from the grid its far end opens
  only ±5°, so the Aurelian (−5°, 380 m tall, 10.4° up) is the one thing framed at the end of the street,
  its lantern crown above the warehouse roofs. The ORBELLA SUGAR sign (+23°) and the Lumen Gate (−20°) are
  hidden until the canyon opens at 252 m: that reveal is the first beat of the race.
- **Wharf Road and the slip lip.** The river side is open: the Granite Bridge's east tower stands 5° right
  of the road, 424 m off and 11° up, with the whole Manhattan skyline beyond it (Vela 43° right, Downtown
  38–50° right); the ferry terminal's clock 25–41° left.
- **The bridge.** From the Anchorage Curve exit, the two towers stack on the axis (0°), the Lumen Gate
  2° either side of it, the Aurelian 8° right, Vela 30° left. From the crown, the west arch frames the Lumen
  Gate's gap (see section 1).
- **Lantern Avenue** runs south straight at the Clockworks (8° right, 246 m, 15° up) with Vela Tower
  behind it (6° right, 24° up): a clock tower in front of a glass giant, framed by theatre marquees.
- **River Drive** looks straight up the river: the Granite Bridge 4° right, the Riveter Bridge's towers
  1–12° right, and the Northgate Arch 4° right at 4.1 km: three bridges in one view, with the river open on
  the right.
- **Iron Avenue** is a tunnel of El columns and girders; Vela Tower fills the gap to the right (40°, 30° up).

### 4.3 Horizon fill in every direction

| Direction | From the race area | What fills it | Built as |
|---|---|---|---|
| **North** (up the river) | river vista from River Drive, the Flyover, Wharf Road | the Riveter Bridge (1.65 km, towers 110 m, necklace lights); the Northgate Arch (3.6 km, 95 m, red-lit); Midtown's towers (150–330 m) west of the river from z −1,200 to −2,600; Uptown's mid-rise beyond; Brooklyn's low brick and water towers east | Riveter Bridge as a horizon mesh (≈6k tris); Midtown as merged tower blocks with a window-light atlas (LOD 1 beyond 1.2 km); the rest as skyline cards |
| **South** (down the river) | the Quay, Wharf Road, Iron Avenue, River Drive's start | the harbour opening wide; the harbour statue on its island fort (3.2 km, 93 m, torch lit); the far shore's hills with scattered lights (4.3 km+); container cranes with red lights on the Brooklyn side (2.4 km); Vela Tower and Downtown's towers (100–300 m) on the Manhattan side | far-shore terrain is the land function itself (coarse far ring); statue a 4k-triangle silhouette; cranes instanced |
| **East** | the bridge heading west looks away from it; seen from Clock Street and Pier Street | Downtown Brooklyn's towers (120–220 m, 1.3 km); brownstones of the Heights; the Brooklyn approach arches | merged tower blocks + skyline card |
| **West** | the start straight, the crown, the Leap, the finish | Lumen Square's screens; the Aurelian (380 m); Manhattan's grid of 30–80 m blocks thinning to the far river; the 75–95 m cliffs 2.8–4.3 km out (1–2° up), dark with a line of lights; the sunset on the sunset event | cliffs are the land function (`palisades`), far ring; blocks merged per 200 m tile |

At night the horizons are mostly lights: window-light atlases on every block, red aviation lights on the
tall towers and the bridges, the bridges' necklace lights, the cranes' lights, the cliffs' line of
lights. Fog 0.1–0.15 in rain softens everything past 2 km.

---

## 5. Start of the first race: the first 30 seconds

Career race 1 in New York is the Rainlight Run at dusk turning to night, in light rain (event table in
section 8). Times from the timeline above.

- **0 s, on the grid.** A brick canyon at dusk: Ropewalk Street's warehouses with lit windows, fire escapes
  and water towers, rain streaking through the headlights, the cobble-edged asphalt shining like a mirror.
  Steam from a manhole between the rows. The start crowd under umbrellas on the loading dock on the left.
  At the end of the street, 2 km away and right on the axis, the Aurelian's four amber lantern rings glow
  above the warehouse roofs.
- **0–8.7 s.** Flat out down the canyon to 127 km/h; the spray of the cars ahead; the street lamps' streaks
  slide down the wet road.
- **8.7 s, the reveal.** The canyon ends and the Ferry Landing sweep turns left onto the river: in one move
  the whole night skyline is there across the water: the Granite Bridge's tower 5° right of the road, its
  cables lit, the Lumen Gate's screens, the Aurelian, Vela Tower, the red ORBELLA SUGAR sign on the roof
  overhead to the right. River open on the right, no wall.
- **10.8–12.9 s.** Wharf Road, 158–186 km/h, straight at the bridge. The Slip-gate crowd waves on the left;
  the kicker glows in the river-side lane.
- **12.9 s, the first flight.** The wing unfolds and the car floats out over the Ferry Slip, through the
  Slip Ring 12 m up, past the lit ferry's top deck full of waving passengers, with the bridge's tower
  growing ahead (4.4 s in the air).
- **17.3 s.** Landing back on Wharf Road at speed, onto the Quay: granite and bollards, the river right
  there on the right with nothing between. About 20 s: **under the Granite Bridge**, the deck 19 m
  overhead, the tower's foot standing in the river 25 m off, the noise of the cars ahead echoing off the
  girders; a fireboat's lit water arcs downstream.
- **23.4–30 s.** Hard on the brakes at the end of the Quay into the Belgian Block Bends: Dock Street's
  cobbles, steam, the Nightjar Noodles neon, the first drift and the boost bar filling, the lifting bascule
  ahead at 38.7 s.

By 30 s the judge has seen the canyon, the skyline reveal, a flight over water, the river edge with no
wall, the bridge from below, and a drift in neon and steam; the bridge from above and the Lumen Leap are
still to come (65 s and 72 s).

---

## 6. What New York asks of the framework and gameplay

Named as in the Madrid and Greece docs where they overlap. 1–4 are needed; 5–9 make it right.

1. **Per-city `naturalHeight`.** The Track imports the city's land function (here `nyNaturalHeight`), as
   the Japan prototype does. Bounds: the map is ±5.6 km; the far ring should reach the cliffs (x −3,900)
   and the far shore (z 4,900).
2. **Per-side barriers with open edges.** `side: 'left' | 'right'` on barrier zones, and `kind: 'none'`
   must drop the *physics* wall as well as the mesh (today it removes only the mesh), so a car can go into
   the river: splash below y 0.6, then the usual respawn. Used on the Quay (194 m) and River Drive (201 m).
3. **`WingGateDef.minApex`** (Madrid asks for the same): the Lumen Leap asks for 9 m. The game's apex is
   computed from the terrain only and doesn't see the El: 5 m gives 3.2 m over a train's roof, 9 m gives
   7.2 m. Alternatively, an obstacle box for the El in the apex calculation.
4. **`structures` instead of box pillars** (`{ from, to, kind: 'stone-arches' | 'suspended' |
   'steel-viaduct' | 'bascule' | 'quay' }`): no pillars between the anchorages or in the canal. Minimum
   version: skip a pillar wherever the natural ground under it is below the water.
5. **`ramps`** (`RampDef`, section 2.4): a ramp pad in `Track.ground()` like the gate kicker (lip height,
   length, width, lateral offset), always raised; the wing opens for free off it. The bascule's pad is full
   width and its far edge a 2.6 m step down (the leaf's tip).
6. **`rings`** (`RingDef`): a glowing torus with a trigger disc, positions above.
7. **`crowds`**: the six groups in 2.4.
8. **The El train**: one four-car merged mesh running south on the El at 18 m/s. While the leading car
   is within 600 m of the Leap's lip, keep the train's middle car at 18 m/s × (the leader's time to reach
   x −640) north of z 0, so it passes under the flight line as the leader flies over; otherwise it runs
   its loop. Scenery, not a collider: it runs on the El, 3.2–7.2 m below any flight.
9. **Scenery clearance by height.** The existing 4 m scenery clearance must count only road samples
   within a place's height band, or the El station, the bridge towers and the Quay's crates (all under or
   over a deck) get refused. `verify.ts` already checks it that way.

Things the existing code already does right, checked in the repository (read-only):
- The car finds the road per wheel with `nearestLocal` from its own hint, and `nearestGlobal` with a
  height penalty when far off the road or gliding, so the Quay under the bridge (21 m apart) never snaps
  to the deck.
- Walls carry their own height, so the deck's walls 21 m above the Quay don't touch it.
- `Track.terrainHeight` keeps natural ground under bridge samples. At the crossing it may match a terrain
  vertex to the deck above (it ignores height) and return the natural 5.0 m; the Quay is therefore laid
  0.3 m above the wharf (5.3 m) so that patch stays under the road.
- Gate gaps in the walls, the speed profile through the detours, and checkpoints that skip the glide
  spans (sprint: 356, 856, 996, 1,316, 1,636, 1,956, 2,276, 2,596, 2,916, 3,596 m).

---

## 7. Performance budget (Medium: 60 fps on integrated graphics)

Today's Medium is about 190–200 draw calls and 300–500k triangles in view. New York replaces the coast's
scenery, so its new content gets about the same as that scenery had.

| Item | Draw calls | Triangles in view | How |
|---|---|---|---|
| District blocks (brick, brownstone, cast iron, limestone, glass) | 14–18 | 110–140k | merged per 200 m tile, one facade atlas with lit windows baked in; tiles beyond 1.2 km swap to a 1-draw skyline card ring |
| Hero towers (Aurelian, Vela, Lumen Gate ×2, Clockworks) | 3 | 18k | one merged mesh per material group |
| Lumen Square screens + neon signs | 2 | 4k | one animated canvas atlas (fictional ads, the leaderboard), one static neon atlas; updated at 15 fps |
| Granite Bridge (towers, anchorages, deck, cables, hangers) | 2 | 25k | stone mesh, steel+cable mesh |
| Approach arches, exit ramp, the Flyover | 2 | 18k | instanced bays and bents |
| The El (spans, columns, station) + train | 3 | 30k | two instanced meshes + station; train one merged mesh |
| Street props (lamps, bollards, hydrants, steam vents, cabs, barrels, barriers' dressing) | 7 | 20k | instanced per kind |
| Boats (ferry, fireboat, tug, barges) | 3 | 10k | merged per kind |
| Horizon (Riveter Bridge, Midtown, Downtown, Downtown Brooklyn, cranes, statue, Northgate Arch) | 3 | 20k | merged cards and low meshes, one atlas |
| Rain streaks + splashes, manhole steam | 2 | — | one instanced particle draw each |
| Wet-road neon and lamp reflections | 1 | 2k | stretched additive quads on the road under every lit sign and lamp, one batch (no extra lights) |
| **New York's own content** | **≈ 42–46** | **≈ 260–290k** | plus the existing terrain, road, walls, cars, crowds, sky and water |

**Low** drops the far tiles (cards only past 600 m), steam, rain splashes, half the crowds, the train's
interior lights and screen animation (static frame). **High** adds the second El train, more steam,
screen animation at 30 fps and a small render-target race feed on the big screen.

**Size.** No downloaded assets: every facade, window, sign, screen and texture is a canvas atlas drawn at
load (about 8 atlases of 1024² with mipmaps, ≈ 40 MB of GPU memory, nothing on disk). New York adds
roughly 60–90 kB of minified code (land, routes, kits). The first playable frame and the build stay far
under 40 MB and 150 MB.

---

## 8. Events, time of day, weather, brands

**Sun.** `sunYaw` 0 sets the sun due west, behind Manhattan, straight down the bridge axis (the sprint and
the Leap head west). The real-world "street-grid sunset" is the inspiration; in-game it is the **Arch
Sunset**: with `sunYaw: 0.07` the sun is due west at 18.8 h, when it is 4° up, inside the west tower's arch
(the arch frames ±3.46° and −1.1° to +8.2° from the crown) and between the Lumen Gate towers.

**Weather presets** (`WeatherKey[]`; rain is light, never a storm). Grip in the physics is
`lerp(1, 0.72, wet)`: wet 0.7 is grip 0.80, inside the range the coast's events already use (0.55–0.85).
If playtests find race 1 too slippery, use wet 0.55 (grip 0.85) and keep the reflections with a visual-only
wetness (a proposal).

```ts
/** New York: steady light rain on streets already wet. */
const RAINLIGHT: WeatherKey[] = [
  { t: 0, wet: 0.7, rain: 0.35, cloud: 0.8, fog: 0.12 },
  { t: 1, wet: 0.7, rain: 0.3, cloud: 0.75, fog: 0.1 },
];
/** The rain eases off during the race; the streets stay wet. */
const RAIN_EASING: WeatherKey[] = [
  { t: 0, wet: 0.75, rain: 0.35, cloud: 0.8, fog: 0.12 },
  { t: 0.6, wet: 0.7, rain: 0.15, cloud: 0.6, fog: 0.08 },
  { t: 1, wet: 0.6, rain: 0, cloud: 0.4, fog: 0.05 },
];
/** Arch Sunset: the shower has passed and the cloud breaks in the west. */
const CLEARING: WeatherKey[] = [
  { t: 0, wet: 0.55, rain: 0.1, cloud: 0.55, fog: 0.08 },
  { t: 0.5, wet: 0.45, rain: 0, cloud: 0.3, fog: 0.05 },
  { t: 1, wet: 0.4, rain: 0, cloud: 0.2, fog: 0.04 },
];
```

| Event | Type | Route | Sweep (hours) | Weather | Notes |
|---|---|---|---|---|---|
| **Rainlight Run** | sprint | `ny-rainlight` | 19.3 → 20.1 | RAINLIGHT | career race 1 in New York: dusk into night |
| **Lumen Nights** | circuit, 2 laps | `ny-lumen` | 21.0 → 22.4 | RAIN_EASING | full night, the Leap twice |
| **Belgian Blocks** | drift | `ny-lumen`, 1 lap | 22.4 → 22.9 | RAINLIGHT | Iron Corners and the Flyover; wet helps |
| **Night Mail** | time attack (starter car) | `ny-rainlight` | 20.4 → 20.9 | RAIN_EASING | |
| **Arch Sunset** | sunset | `ny-rainlight` | 18.3 → 19.0, `sunYaw: 0.07` | CLEARING | the sun sits in the west arch while the player crosses the bridge (58–69 s) |

**Brands, all fictional** (recommend a quick trademark search before shipping): SOLMARA FIZZ, LUME
FERRIES, TIDEGRIP, RADIO SOLMARA 98.4, GELATERIA LUME (existing in the game); NIGHTJAR NOODLES, ORBELLA
SUGAR, GLIMMERWICK, HALVARD OUTFITTERS, GREYWATER COFFEE, CORNICHE CRUISES, DRIFTWING GP (new). Theatre
marquees: THE TIN LIGHTHOUSE, MOONLIGHT ON PIER 9, SEVEN BELLS. Taxis: generic boxy yellow sedans (no real
make), a roof light that says TAXI, a fleet number on the door; no city logo, no chequered trade dress. El
signs: IRON AV LINE. The Granite Bridge is evocative of 19th-century stone suspension bridges but has its
own design (one lancet arch per tower, no diagonal stay web); the Aurelian and Vela are original towers,
not copies of any real building. The harbour statue is a real 1886 public monument shown only as a distant
silhouette; if the team prefers, swap it for a lighthouse on the same island.

**Open questions for the framework owner:** the per-side barrier syntax (numbers or strings); whether
`minApex` or an obstacle-aware apex; whether ramps open the wing above some speed only; whether the El train
should be a collider (here: no).

---

## Appendix A: RoutePoints (x, z, y), as built

Generated by the builders above (`out/ny-geo.json` → `points`), metres.

**ny-rainlight** (118 points):

```
[560, -480, 5.5], [518, -480, 5.42], [476, -480, 5.33], [434, -480, 5.25], [392, -480, 5.17], [350, -480, 5.08],
[308, -480, 5], [294.5, -478.2, 5], [282, -473, 5], [271.2, -464.8, 5], [263, -454, 5], [257.8, -441.5, 5],
[256, -428, 5], [256, -384.3, 5], [256, -340.7, 5], [256, -297, 5], [262.4, -281.4, 5], [278, -275, 5],
[338, -275, 5], [353, -271, 5], [364, -260, 5], [368, -245, 5], [368, -185, 5], [364, -170, 5],
[353, -159, 5], [338, -155, 5], [278, -155, 5], [262.4, -148.6, 5], [256, -133, 5], [256, -100, 5.3],
[256, -57.2, 5.3], [256, -14.4, 5.3], [256, 28.4, 5.3], [256, 71.2, 5.3], [256, 114, 5.3], [260, 129, 5.2],
[271, 140, 5.1], [286, 144, 5], [326.7, 144, 5], [367.3, 144, 5], [408, 144, 5], [422, 147.8, 5],
[432.2, 158, 5], [436, 172, 5], [439.8, 186, 5.07], [450, 196.2, 5.13], [464, 200, 5.2], [502, 200, 5.35],
[540, 200, 5.5], [580, 200, 5.5], [625, 200, 5.5], [670, 200, 5.5], [715, 200, 5.5], [760, 200, 5.5],
[774, 196.2, 5.8], [784.2, 186, 6.1], [788, 172, 6.4], [788, 130, 8.2], [787.1, 114.3, 8.8], [784.2, 98.9, 9.4],
[779.6, 83.9, 10], [773.1, 69.6, 10.6], [765, 56.2, 11.2], [755.3, 43.8, 11.8], [744.2, 32.7, 12.4], [731.8, 23, 13],
[718.4, 14.9, 13.6], [704.1, 8.4, 14.2], [689.1, 3.8, 14.8], [673.7, 0.9, 15.4], [658, 0, 16], [615, 0, 17.42],
[572, 0, 18.83], [529, 0, 20.25], [486, 0, 21.67], [443, 0, 23.08], [400, 0, 24.5], [353.8, 0, 25.13],
[307.5, 0, 25.75], [261.3, 0, 26.38], [215, 0, 27], [170, 0, 28.12], [85, 0, 29.53], [0, 0, 30],
[-85, 0, 29.53], [-170, 0, 28.12], [-215, 0, 27], [-257.5, 0, 26], [-300, 0, 25], [-344, 0, 24.1],
[-388, 0, 23.2], [-432, 0, 22.3], [-476, 0, 21.4], [-520, 0, 20.5], [-535.6, -6.4, 19.35], [-542, -22, 18.2],
[-542, -60, 15], [-543.7, -72.9, 13.87], [-548.7, -85, 12.73], [-556.6, -95.4, 11.6], [-567, -103.3, 10.47], [-579.1, -108.3, 9.33],
[-592, -110, 8.2], [-628, -110, 5.5], [-688, -110, 5.5], [-700.9, -108.3, 5.5], [-713, -103.3, 5.5], [-723.4, -95.4, 5.5],
[-731.3, -85, 5.5], [-736.3, -72.9, 5.5], [-738, -60, 5.5], [-738, -22, 5.5], [-744.4, -6.4, 5.5], [-760, 0, 5.5],
[-800, 0, 5.5], [-840, 0, 5.5], [-880, 0, 5.5], [-910, 0, 5.5],
```

**ny-lumen** (99 points):

```
[-880, 0, 5.5], [-926, 0, 5.5], [-972, 0, 5.5], [-986, 3.8, 5.5], [-996.2, 14, 5.5], [-1000, 28, 5.5],
[-1000, 76.8, 5.62], [-1000, 125.6, 5.74], [-1000, 174.4, 5.86], [-1000, 223.2, 5.98], [-1000, 272, 6.1], [-996.2, 286, 6.1],
[-986, 296.2, 6.1], [-972, 300, 6.1], [-945, 300, 6.1], [-905, 300, 6], [-857.6, 300, 5.94], [-810.2, 300, 5.88],
[-762.8, 300, 5.82], [-715.4, 300, 5.76], [-668, 300, 5.7], [-654, 303.8, 5.67], [-643.8, 314, 5.63], [-640, 328, 5.6],
[-640, 377, 5.57], [-640, 426, 5.53], [-640, 475, 5.5], [-640, 524, 5.47], [-640, 573, 5.43], [-640, 622, 5.4],
[-636.2, 636, 5.4], [-626, 646.2, 5.4], [-612, 650, 5.4], [-585, 650, 5.4], [-545, 650, 5.4], [-492.4, 650, 5.36],
[-439.8, 650, 5.32], [-387.2, 650, 5.28], [-334.6, 650, 5.24], [-282, 650, 5.2], [-268, 646.2, 5.17], [-257.8, 636, 5.13],
[-254, 622, 5.1], [-254, 579.5, 5.07], [-254, 537, 5.05], [-254, 494.5, 5.03], [-254, 452, 5], [-255, 438.6, 5.43],
[-257.8, 425.4, 5.86], [-262.4, 412.8, 6.29], [-268.8, 401, 6.71], [-276.8, 390.2, 7.14], [-286.3, 380.6, 7.57], [-297, 372.5, 8],
[-307.7, 364.4, 8.43], [-317.2, 354.8, 8.86], [-325.2, 344, 9.29], [-331.6, 332.2, 9.71], [-336.2, 319.5, 10.14], [-339, 306.4, 10.57],
[-340, 293, 11], [-340, 242.7, 13], [-340, 192.5, 15], [-340, 142.2, 17], [-340, 92, 19], [-341.1, 77.6, 19.33],
[-344.5, 63.6, 19.66], [-350, 50.2, 19.99], [-357.6, 37.9, 20.32], [-366.9, 26.9, 20.65], [-377.9, 17.6, 20.98], [-390.2, 10, 21.31],
[-403.6, 4.5, 21.64], [-417.6, 1.1, 21.97], [-432, 0, 22.3], [-476, 0, 21.4], [-520, 0, 20.5], [-535.6, -6.4, 19.35],
[-542, -22, 18.2], [-542, -60, 15], [-543.7, -72.9, 13.87], [-548.7, -85, 12.73], [-556.6, -95.4, 11.6], [-567, -103.3, 10.47],
[-579.1, -108.3, 9.33], [-592, -110, 8.2], [-628, -110, 5.5], [-688, -110, 5.5], [-700.9, -108.3, 5.5], [-713, -103.3, 5.5],
[-723.4, -95.4, 5.5], [-731.3, -85, 5.5], [-736.3, -72.9, 5.5], [-738, -60, 5.5], [-738, -22, 5.5], [-744.4, -6.4, 5.5],
[-760, 0, 5.5], [-800, 0, 5.5], [-840, 0, 5.5],
```

## Appendix B: the verification report

`out/verify-report.txt`, the parts not quoted above: the 100 m profiles (position, height, ground,
grade, radius, speed profile, zone) and the clearances.

```
## ny-rainlight: bridge-flag runs today (y - ground > bridgeAbove 6): 1390-1432 m, 1774-3190 m
    0: (560,-480) y5.5 nat5.3 g-0.1% r1000000 v269 wharf
  100: (460,-480) y5.3 nat5.2 g-0.2% r1000000 v218 wharf
  200: (360,-480) y5.1 nat5.1 g-0.2% r119517 v152 wharf
  300: (267,-459) y5.0 nat5.0 g0.0% r52 v79 wharf
  400: (256,-362) y5.0 nat5.0 g0.0% r1000000 v139 wharf
  500: (278,-275) y5.0 nat5.0 g0.0% r76 v56 wharf
  600: (367,-252) y5.0 nat5.0 g0.0% r28 v64 wharf
  700: (352,-158) y5.0 nat5.0 g0.0% r28 v61 wharf
  800: (258,-142) y5.0 nat5.0 g0.2% r25 v53 wharf
  900: (256,-42) y5.3 nat5.0 g-0.0% r1000000 v136 wharf
 1000: (256,58) y5.3 nat5.0 g0.0% r1000000 v142 wharf
 1100: (282,144) y5.0 nat5.0 g-0.4% r48 v71 wharf
 1200: (382,144) y5.0 nat5.1 g0.0% r15939 v110 wharf
 1300: (451,197) y5.1 nat5.0 g0.5% r27 v62 wharf
 1400: (551,200) y5.5 nat-9.1 g0.1% r1000000 v136 river
 1500: (651,200) y5.5 nat5.0 g0.0% r1000000 v181 wharf
 1600: (751,200) y5.5 nat5.1 g0.4% r299 v89 wharf
 1700: (788,125) y8.4 nat5.1 g4.0% r204 v111 wharf
 1800: (748,36) y12.2 nat5.1 g3.8% r129 v129 wharf
 1900: (658,-0) y16.0 nat5.1 g3.6% r435 v144 wharf
 2000: (558,0) y19.3 nat5.1 g3.3% r1000000 v191 wharf
 2100: (458,0) y22.6 nat5.1 g3.3% r1000000 v228 wharf
 2200: (358,0) y25.1 nat5.1 g1.2% r1000000 v260 wharf
 2300: (258,0) y26.4 nat5.0 g1.3% r1000000 v288 wharf
 2400: (158,0) y28.4 nat-12.8 g1.9% r1000000 v314 river
 2500: (58,0) y29.8 nat-14.0 g0.8% r1000000 v338 river
 2600: (-42,0) y29.9 nat-14.0 g-0.6% r1000000 v342 river
 2700: (-142,0) y28.6 nat-13.5 g-1.8% r1000000 v313 river
 2800: (-242,0) y26.4 nat5.0 g-2.3% r1000000 v270 civic
 2900: (-342,0) y24.1 nat5.1 g-2.0% r1000000 v220 civic
 3000: (-442,0) y22.1 nat5.3 g-2.0% r1000000 v154 civic
 3100: (-539,-10) y19.0 nat5.5 g-7.1% r21 v51 civic
 3200: (-565,-102) y10.7 nat5.6 g-8.7% r51 v77 civic
 3300: (-663,-110) y5.4 nat5.9 g0.5% r4104 v123 manhattan
 3400: (-738,-64) y5.5 nat6.1 g0.0% r65 v91 lumen
 3500: (-784,0) y5.5 nat6.2 g0.0% r2384 v88 lumen
 3600: (-884,0) y5.5 nat6.4 g0.0% r1000000 v153 lumen

## ny-lumen: bridge-flag runs today (y - ground > bridgeAbove 6): 1845-2391 m
    0: (-880,0) y5.5 nat6.4 g0.0% r1000000 v151 lumen
  100: (-980,1) y5.5 nat6.5 g-0.0% r26 v61 lumen
  200: (-1000,92) y5.7 nat6.5 g0.2% r1000000 v122 manhattan
  300: (-1000,192) y5.9 nat6.5 g0.2% r1000000 v159 manhattan
  400: (-993,290) y6.1 nat6.5 g-0.0% r31 v51 manhattan
  500: (-896,300) y6.0 nat6.4 g-0.2% r1000000 v131 manhattan
  600: (-796,300) y5.9 nat6.2 g-0.1% r1000000 v181 manhattan
  700: (-696,300) y5.7 nat6.0 g-0.1% r5528 v111 manhattan
  800: (-640,356) y5.6 nat5.8 g-0.1% r4430 v96 civic
  900: (-640,456) y5.5 nat5.8 g-0.1% r1000000 v157 manhattan
 1000: (-640,556) y5.4 nat5.8 g-0.1% r1000000 v147 manhattan
 1100: (-622,648) y5.4 nat5.8 g0.0% r28 v64 downtown
 1200: (-522,650) y5.4 nat5.5 g-0.1% r1000000 v139 downtown
 1300: (-422,650) y5.3 nat5.2 g-0.1% r1000000 v187 downtown
 1400: (-322,650) y5.2 nat5.0 g-0.1% r2979 v123 downtown
 1500: (-254,606) y5.1 nat5.0 g-0.1% r679 v87 manhattan
 1600: (-254,506) y5.0 nat5.0 g-0.1% r603597 v152 manhattan
 1700: (-265,408) y6.5 nat5.0 g3.2% r93 v109 civic
 1800: (-331,334) y9.7 nat5.1 g3.2% r89 v109 civic
 1900: (-340,235) y13.3 nat5.1 g4.0% r69014 v154 civic
 2000: (-340,135) y17.3 nat5.1 g4.0% r5058 v164 civic
 2100: (-357,39) y20.3 nat5.1 g2.3% r100 v105 civic
 2200: (-444,-0) y22.1 nat5.3 g-1.6% r1475 v127 civic
 2300: (-540,-12) y18.9 nat5.5 g-7.2% r22 v50 civic
 2400: (-566,-103) y10.5 nat5.6 g-8.7% r51 v76 civic
 2500: (-665,-110) y5.4 nat5.9 g0.5% r3481 v120 manhattan
 2600: (-738,-61) y5.5 nat6.1 g0.0% r85 v93 lumen
 2700: (-786,0) y5.5 nat6.2 g0.0% r22132 v90 lumen

## clearances (horizontal, from the corridor edge = halfW + shoulder; >= 4 m needed; only road samples within the y band count)
W anchorage block: sprint {"clear":43.8,"at":2932}, circuit {"clear":28.7,"at":2097}
E anchorage block: sprint {"clear":15.2,"at":2112}, circuit {"clear":711.2,"at":2053}
E tower foot (in the river): sprint {"clear":23.5,"at":924}, circuit {"clear":540.2,"at":2055}
W tower foot (in the river): sprint {"clear":293.1,"at":3086}, circuit {"clear":118.4,"at":2075}
E tower legs either side of the arch (deck level): sprint {"clear":4.5,"at":2334}, circuit {"clear":547.6,"at":2089}
W tower legs either side of the arch (deck level): sprint {"clear":4.5,"at":2764}, circuit {"clear":131.2,"at":2089}
Lumen Gate tower N (x -690, z -38): sprint {"clear":24.2,"at":3440}, circuit {"clear":23.7,"at":2639}
Lumen Gate tower S (x -690, z 38): sprint {"clear":39,"at":3456}, circuit {"clear":38.5,"at":2655}
El deck over Bridge Street (glide corridor, no road): sprint {"clear":83.2,"at":3446}, circuit {"clear":82.7,"at":2645}
Ferry terminal shed (slip head, x 342-354): sprint {"clear":4.7,"at":606}, circuit {"clear":721,"at":2077}
Ferry (in the slip, x 270-336): sprint {"clear":23.9,"at":646}, circuit {"clear":661.3,"at":2083}
placement map: 59 places, 0 clearance problems
El columns: 370 kept, 12 dropped for road crossings: -654/-110 -626/-110 -654/295 -654/310 -654/325 -626/325 -626/340 -654/610 -654/625 -626/625 -626/640 -626/655
the Quay under the Granite E side span: headroom under the deck girders 18.9 m
```
