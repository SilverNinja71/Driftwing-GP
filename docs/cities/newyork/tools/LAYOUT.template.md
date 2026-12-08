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

{{STATS_TABLE}}

Corners are counted with hysteresis (a corner ends only once the radius is back over 1.6× the threshold for
10 m). "Line radius" is the tightest radius of the game's racing line (`Track.lineCurv`). Self-intersections
count road samples closer in plan than both corridors' widths with less than 6 m between their heights;
the sprint's one crossing (it passes under its own bridge at the Quay, 21 m apart vertically) is
grade-separated and not counted. Ideal-line times follow the road through the gate detours; with the glides
the sprint takes about 80 s and a circuit lap about 84 s from a standing start (2.7).

**What each wing gate is worth** (ideal-line time on the road the glide skips against the glide, both
from the speed profile; `scripts/glidegain.ts`):

```
{{GLIDE_GAIN}}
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
{{ZONES_JSON}}
```

### 2.6 Control points

The routes are generated by a small path builder: straight lines with intermediate points every ~45 m and
circular arcs with points every 14–16 m, heights given explicitly at every tagged point and linear in
between; then the game's own `Track` does its usual Catmull-Rom spline, smoothing, banking and speed profile.
The builder code is the definition (below); the expanded `RoutePoint` lists (118 and 99 points) are in
Appendix A and in `out/ny-geo.json`.

```ts
{{ROUTES_TS}}
```

Tagged points, as built (metres along the road, from `verify.ts`):

```
{{TAGS}}
```

### 2.7 The first race in time (sprint, standing start, ideal line, taking both glides)

From `scripts/timeline.ts`: acceleration 7.5 (1 − v/92) m/s², capped by the game's speed profile; a car
committed to a gate doesn't brake for the detour corner after its lip; a glide flies its span at the lip
speed clamped to 30–70 m/s.

```
{{TIMELINE}}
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
{{LAND_TS}}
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

{{PLACES_MD}}

### 4.2 Sightlines

From `out/sightlines.txt`: what is within ±60° of the direction of travel at key points (bearing, +
right / − left; distance; how high the top stands above the driver's eye). Hidden-by-buildings is not
modelled: the notes say what the street geometry leaves open.

{{SIGHTLINES}}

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

**ny-rainlight** ({{N_SPRINT}} points):

```
{{POINTS_SPRINT}}
```

**ny-lumen** ({{N_CIRCUIT}} points):

```
{{POINTS_CIRCUIT}}
```

## Appendix B: the verification report

`out/verify-report.txt`, the parts not quoted above: the 100 m profiles (position, height, ground,
grade, radius, speed profile, zone) and the clearances.

```
{{VERIFY_REST}}
```
