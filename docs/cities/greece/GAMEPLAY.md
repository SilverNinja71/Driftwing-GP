# Greece: Helionisos (gameplay and cinematics)

The gameplay and cinematics plan for the Greece city of the world tour. It builds on `LAYOUT.md`
(routes, coordinates, names) and `LANDMARKS.md` (buildings), and on the gameplay contract
(`scratchpad/gameplay/contract.patch`, `src/world/placements.ts`) and design
(`scratchpad/gameplay/GAMEPLAY.md`). Coordinates, bearings and `s` follow LAYOUT: metres, +x east,
+z south, y up, bearing `atan2(dx, dz)` (0 south, 90 east, -90 west, 180 north).

**How it was checked** (scripts in `docs/cities/greece/gp/`,
run with `node_modules/.bin/tsx` from that folder; the game is imported
read-only):
- `proposed.ts`: this plan's ramps, rings and crowds in the contract's shapes, run through a copy
  of the contract's `validateRamps` / `validateRings` (`placements.ts`) on LAYOUT's tracks. **Both
  routes pass.**
- `check-gp.ts`: LAYOUT's own placements, converted, through the same checks (the Quay Steps fail,
  section 2.1), plus `rampSpots` (every valid kicker spot).
- `simglide.ts`: the game's own AI and car physics, with the wing gate raised and the glide
  started the way `race.ts` does it (LAYOUT's timings had no glides).
- `cams.ts`, `cams2.ts`: set-piece camera geometry against the proposed sunset sky.
- `solve-sun.ts`: the Parthenon sunset event's deadline and sun yaw (the framework's `sunToward`).
- `probe-gp.ts`: road profile dumps.

---

## 0. Proposed changes and requests (summary)

**Changes to LAYOUT** (each explained below):

| # | Change | Why |
|---|---|---|
| G1 | **Quay Steps kicker moves from s 572 to s 470** (same 14 m stone kicker, 1.4 m lip) | at s 572 the contract's `validateRamps` fails three rules: the road turns 0.56 rad under the flight, a car arriving at 50 m/s would brake in the air, and a 90 m flight leaves the road. s 470 passes (valid spots 406-476). |
| G2 | **Fish-market ring becomes the Quay ring** `{ ramp: 0, t: 0.5 }` at (-304.1, 20.2, 59.2) | it follows the ramp; move the fish-market stalls about 100 m south (to about x -322, z 60) or rename the ring |
| G3 | **New Lion ring** on the Akropolis Ring's gate, `{ gate: 0, t: 0.55 }` at (312.7, 50.7, -13.1), 16 m above the street | "a few glowing rings": the circuit gets a second ring, on the flight every lap |
| G4 | **All placements in the contract's shapes** (`{ s, kind, len, h, style }`, `{ ramp \| gate, t }`, `{ s, side, size }`) | LAYOUT uses the older `{ at, height }`; the contract's ring default is on the flight line (`up` 0), not 5 m up |
| G5 | **Balcony parapet**: split the left-side `'none'` so s 2296-2326 keeps a 1 m whitewashed stone parapet in front of the church and bell tower | LANDMARKS P8: props have no collision, so a car leaving the road there would drive through the church. The rest of the Balcony stays open. |
| G6 | **Crowd list** revised (section 4) | automatic spots already cover the start, finish, gate and ramp lips |
| G7 | **Five events** instead of LAYOUT's three (section 1) | each with different light, weather or rules |
| G8 | **Sun window camera at 50 m**, not LANDMARKS' 107 m | at 107 m the camera is 2-3 m under the cape's ground with this sky (sun 0.3-0.9° up) |

**Requests to the lead** (shared code; Greece only supplies data):

| # | Request | Needed for |
|---|---|---|
| R1 | Per-side barriers with a real `'none'` (no collision wall) | LAYOUT's request; without it the two danger stretches are ordinary walled road |
| R2 | An automatic **fall respawn** for every car, the player included (section 3) | today only the R key respawns the player |
| R3 | A **visual crowd** renderer driven by `CrowdSite` and the automatic spots (section 4) | no system draws spectators yet; LAYOUT and LANDMARKS assume one |
| R4 | Two set-piece camera variants: `glide` with a sun or landmark lock, and a `window` finish camera (section 5) | the signature shot |
| R5 | Far islands in the backdrop silhouette, so Low (far plane 2600 m) keeps them | the islands are 2.7-5.3 km out; Kameni is 2594 m from the grid |

---

## 1. Career events: the Caldera Cup (`greece-cup`)

Five events. Races have 5 rivals (from mags, nyx, dario, celeste, rook, pia); solo events have none.
All events allow all car classes. Sweeps use the atmosphere specialist's proposals
(`atmo/sun.ts`) except event 4, solved here.

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather | sunYaw | Rivals | Reward |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `greece-akropolis-ring` | Akropolis Ring | circuit | greece-akropolis | 2 | 10.0 → 10.9 | `AEGEAN_HAZE` | 0 | mags, nyx, dario, celeste, rook | 4,000 |
| 2 | `greece-skala-dawn` | Skala at Dawn | sprint | greece-helios | 1 | 5.55 → 6.75 | `CALDERA_MIST` | 0.25 | nyx, dario, celeste, pia, mags | 5,000 |
| 3 | `greece-noon-drift` | White Noon Drift | drift | greece-akropolis | 2 | 12.0 → 12.4 | `AEGEAN_HAZE` | 0 | none | 4,500 |
| 4 | `greece-parthenon-sunset` | Parthenon Sunset | sunset | greece-akropolis | 2 | 17.7 → 18.489 (= deadline) | `clear(0.15)` | 0.841 (solved) | none | 7,000 |
| 5 | `greece-helios-run` | Helios Run | sprint | greece-helios | 1 | 18.68 → 19.08 | `clear(0.15)` | -0.156 | celeste, mags, nyx, dario, rook | 12,000 |

`pace` follows the career rules (races 1-3 rubber band, race 4+ fixed tier); where the tour puts
Greece decides the tier, so no per-event pace is set here.

**Weather keys** (`cities/greece/events.ts`):

| Key | t | wet | rain | cloud | fog |
|---|---|---|---|---|---|
| `CALDERA_MIST` | 0 | 0.15 | 0 | 0.3 | 0.75 |
| | 0.6 | 0.05 | 0 | 0.2 | 0.3 |
| | 1 | 0 | 0 | 0.15 | 0.08 |
| `AEGEAN_HAZE` | 0 | 0 | 0 | 0.1 | 0.05 |
| | 1 | 0 | 0 | 0.1 | 0.05 |

`CALDERA_MIST` matches the atmosphere specialist's mist layer (`atmo/mist.ts`: fog 0.75 at the
start, 0.3 at t 0.6 on the rim). The sky follows the leader's distance in races, so the mist lies in
the bay at the start and the race climbs out of it up the Skala.

**Why each one is different:**
1. **Akropolis Ring** (morning, high sun, short shadows). The city's icons first: theatre, the
   Propylaia gateway, the Parthenon close up, and a wing-gate flight 26 s in. Two laps (4.5 km,
   about 1:47 for the Albatross with glides) on a readable, walled circuit: the introduction.
2. **Skala at Dawn** (the island at first light, mist). The sprint seen opposite to the finale:
   the sun rises behind the grid, the bay is full of mist, the race climbs out of it on the Skala
   (leg B heads straight into the sunrise glow), and the Icarus Leap flies towards a temple lit
   pink from the front with the sun at your back. The first time over the two open edges.
3. **White Noon Drift** (solo, points, the hardest light). Midday glare off the marble and
   whitewash; four drift zones a lap (Agora corner, Propylaia bends, Lion Arches, Lykeion sweep:
   740 m a lap). A pure boost-economy event: drifting fills the bar, the bar wins the points.
4. **Parthenon Sunset** (solo, beat the sun). The circuit's own sunset: at the deadline the sun
   sits on the Parthenon's cornice seen from the Dig Ramp's lip, so a run at bronze pace flies its
   last Dig Ramp straight at the sun going down behind the temple. The sun sets in the north-west
   here (bearing -118.7 → -129.7, 18.2° → 8.1° up), unlike the finale's west sunset over the sea.
5. **Helios Run** (the finale, rivals, red sunset). The whole island in one run, crowds at every
   set piece, the Icarus Leap at about 70 s with the sun 1° up 12° left of the glide and the
   temple's six columns on its glitter path; the leader crosses the line at 19.08 h as the sun
   touches the sea.

**Event 4 solve** (`solve-sun.ts`; tod.ts: `elev = 0.95 sin(π dayT)`, `az = π dayT + yaw`): eye 1 m
over the Dig Ramp lip (296.1, 32.2, 270.3); target the Parthenon's cornice at LANDMARKS P1's
terrace, (62, 75.3, 76): bearing -129.7, 8.06° up, 304 m → **deadline 18.489 h, sunYaw 0.841**.
Test, as Japan's Diamond Takane: the sun within 0.3° of that point at `sweep.to`. If P1 is not
taken (LAYOUT's terrace at (62, 57.5, 44)), the solve is 18.562 h and 0.899.

**Blurbs:**
1. "Two laps round the Akropolis in the morning sun: through the old gateway, past the Parthenon,
   and off the Lion Leap over the town."
2. "First light on Helionisos. The bay is full of mist; climb out of it up the Skala and fly to the
   temple before the sun is up."
3. "No rivals, no clock: noon on the Akropolis, four drift zones a lap and nothing to hide behind."
4. "Two laps before the sun drops behind the Parthenon. Fly the Dig Ramp on the last lap and see
   how close you cut it."
5. "The whole island at sunset: the theatre, the quay, the Skala, the white village, and one leap
   across Icarus Cove to the Temple of Helios."

**Medal targets.** Run the game's `scripts/time-events.ts` (with gates) once the routes and the
gameplay branches are in. Provisional, from `simglide.ts` (Albatross, gates on, no boost or ramps
yet): Helios Run 81.0 s (Puffin 93.8 s); Akropolis Ring 2 laps 106.7 s (Puffin 122.4 s). Event 4
with the time-trial ratios: [133400, 120000, 111000, 103500] ms. Event 3: [6500, 13000, 21000,
34000] points, scaled from Tarnside's for twice the zones; recalibrate with the drift pilot.

**Time trials** (package B, automatic): `tt-greece-helios` (1 lap) and `tt-greece-akropolis`
(2 laps), starter car. From the pilot times above: Helios about 101.3 / 91.1 / 84.2 / 78.6 s,
Akropolis about 133.4 / 120.0 / 111.0 / 103.5 s, before boost and ramps; `tt-targets.ts` replaces them.

**If Greece opens the whole tour** (career race 1 needs a ramp 250-600 m in): make event 1 the
Helios Run in the morning (the Quay Steps are 434 m in), and move the Akropolis Ring to second.

**Radio** (`cities/greece/radio.ts`, Tess only):

| Scope | id | Line |
|---|---|---|
| `start_greece-akropolis-ring` | `tess_gr_ring_start_1` | Two laps round the Rock. Drift the Agora corner, climb through the gate, then fly the Lion Leap. |
| `start_greece-skala-dawn` | `tess_gr_dawn_start_1` | The bay's full of mist. Climb out of it on the Skala and you'll have the sunrise to yourself. |
| `start_greece-parthenon-sunset` | `tess_gr_sunset_start_1` | The sun goes behind the Parthenon at the end of lap two. Be on the Dig Ramp before it does. |
| `start_greece-helios-run` | `tess_gr_helios_start_1` | See that speck on the cape? That's the finish. The quickest way there is through the air. |
| `danger_greece-helios` | `tess_gr_edge_1` | No wall on the left along the quay. Give the others room. |
| `glideClean_greece-helios` | `tess_gr_glide_helios_1` | Straight across the cove. The temple's right there, bring it home. |
| `glideClean_greece-akropolis` | `tess_gr_glide_ring_1` | Over the lions and down into the Lykeion. Lovely. |

(`danger_*` is a new scope: one line the first time the player enters a stretch with an open
edge. Optional.)

---

## 2. Ramps, rings and the wing gates

### 2.1 Helios Run

```ts
ramps: [
  { s: 470, kind: 'kicker', len: 14, h: 1.4, style: 'stone' },  // Quay Steps (G1)
  { s: 2410, kind: 'kicker', len: 16, h: 1.6, style: 'stone' }, // Stair Jump (LAYOUT)
],
rings: [
  { ramp: 0, t: 0.5 },  // Quay ring (G2): (-304.1, 20.2, 59.2), 9.3 m over the quay
  { gate: 0, t: 0.5 },  // Icarus ring (LAYOUT): (-1652.3, 93.6, -336.2), 93.6 m over the cove
],
```

| Flight | Where | Arrival (Albatross / Puffin) | What the flight shows |
|---|---|---|---|
| **Quay Steps** | s 470 (race 434 m), lip (-302.0, 13.4, 94.1), lands about s 540; heading -177 (north up the quay); profile 170 km/h | 12.1 s at 176 km/h / 14.3 s at 140 km/h | the first free flight of the race: the whole pack in the air over the waterfront, fishing boats on the left, the neoclassical fronts on the right, the ring over the quay, and ahead the caldera wall with the Skala's three legs cut across it |
| **Stair Jump** | s 2410, lip (-1287.0, 111.8, -335.0), lands about s 2480; heading -98 | 63.0 s at 224 km/h / 74.1 s at 162 km/h | the fastest flight in Greece, at the end of the Balcony: 110 m above the bay, the white village falling away on the right, the cape and its temple 680 m ahead |
| **Icarus Leap** (wing gate) | kicker s 2646-2664, lip (-1540.5, 96.0, -333.1) → (-1764.2, 74.1, -339.3), span 224 m, apex 8.6 m, bearing -91.6 | glide starts 68.5 s at 122 km/h / 80.4 s at 121 km/h; **7.6 s in the air** | the signature moment (section 5): 97 m over the turquoise slot, the ring at mid-span, the temple's six columns on the sun's glitter path |

**Why the Quay Steps moved.** LAYOUT's spot (s 572, the quay's crest) sits where the road starts
turning 0.56 rad onto the beach road and the speed profile falls from 199 to 146 km/h, so a flight
there would have to bend and brake in the air. At s 470 the waterfront is straight (heading -166 to
-178 over the 105 m checked) and the profile rises from 165 to 199 km/h and stays above 174 km/h
under the flight. The quay's
natural crest and its -13 % drop still come right after the landing (s 560-640), so cars still
plunge to the beach; the ramp just comes 100 m earlier. The first flight moves from 15 s to 12 s.

**The gate's value.** With the gate the Albatross runs 81.0 s against 89.7 s by road (-8.7 s); the
Puffin 93.8 s against 103.2 s (-9.4 s). The glide is about a tenth of the race (section 6).

Other valid kicker spots on Helios (`rampSpots`): 406-476, 672-748, 780-832, 1500-1600, 1874-1980,
2174-2274, 2322-2420. Not used: 672-832 is the old-port danger stretch (no flights into an open
edge), 1500-1600 follows the Skala's drift zone, and Mill Ridge (1874-1980) would make a third
ramp in 80 s; keep it in reserve.

### 2.2 Akropolis Ring

```ts
ramps: [{ s: 1982, kind: 'kicker', len: 14, h: 1.3, style: 'planks' }], // Dig Ramp (LAYOUT)
rings: [
  { ramp: 0, t: 0.5 },   // Agora ring: (261.1, 37.3, 270.1), 9.3 m over the straight (LAYOUT's s 2017)
  { gate: 0, t: 0.55 },  // Lion ring (G3): (312.7, 50.7, -13.1), 16 m over the street
],
```

| Flight | Where | Arrival (Albatross / Puffin, lap 1) | What the flight shows |
|---|---|---|---|
| **Lion Leap** (wing gate) | kicker s 928-946, lip (189, 58, -16), span 225 m, apex 5 m | glide 26.3 s at 120 km/h / 31.0 s at 117 km/h; **7.8 s in the air** | off the Rock's east end with the Parthenon behind you, over the kept-clear street and the Lion Arches viaduct below on the right, the ring, then the Lykeion and the bay ahead |
| **Dig Ramp** | s 1982, lip (296.1, 31.2, 270.3), heading -90, profile 237 km/h | 51.1 s at 230 km/h / 58.1 s at 172 km/h | planks over the excavation, the ring over the straight, the theatre and the Parthenon on the Rock filling the right of the frame; in event 4 the sun going down behind it |

The gate saves about 5.5 s a lap: two laps take the Albatross 106.7 s with it and 117.7 s without;
the Puffin 122.4 s and 135.5 s (6.6 s a lap).

**Dig Ramp margin:** the rule "at most race length - 250 m" puts the lip at s 1989 at most; s 1982
leaves 7 m. If the lap gets shorter, move the lip (and the dig's trench) back to s 1970.

Other valid spots: 330-350, 700-726, 1761-1989.

---

## 3. Hazards: open edges and the fall respawn

### 3.1 The two danger stretches (Helios Run only)

| Stretch | s | Open side | What is beyond | Speed | Risk |
|---|---|---|---|---|---|
| **Old port quay** | 700-880 | left (sea) | 10-13 m of quay with bollards, then 3-10 m down into the water | 175-236 km/h | the road bends gently left (heading -131 → -110), so the open side is the *inside*: a slide goes to the walled right. You fall only by cutting the apex too far or being pushed. Lap 1 comes 17-24 s in, with the pack close. |
| **Balcony of Asprochori** | 2272-2412 (open 2272-2296 and 2326-2412 with G5) | left (caldera) | 20-26 m of whitewashed terrace, then 110 m down to the bay | 189-224 km/h, accelerating, nearly straight (heading -87) | low by itself; contact is the danger. It ends at the Stair Jump's kicker, so a car sliding left there launches from the kicker's edge. |

The circuit has no open edge: it is the home loop and stays walled (the Rock's 25-30 m faces are
behind its stone walls).

Nowhere else can a car fall: Icarus Cove is crossed only in a glide (the gate's `diveFromGate`
waits for `max(0.55, tEnter)`, which on this gate is about t 0.87 (estimated), when the line is back over
the west rim), and ramp flights lean at most to `halfW - 2.6` m from the road's centre.

### 3.2 The fall respawn (request R2)

Today the player respawns only with the R key, and rivals respawn when stuck for 2.5 s, more than
`halfW + shoulder + 9` m (18.1 m here) off the centre, after a splash or below y -2. With R1 a
player could drive off the Balcony and fall for ever. Proposed rule, for every car, in `race.ts`:

- **Trigger** (not gliding or in a ramp flight): the car is more than 6 m below the road at its
  sample, or in the sea (y < 0.3 over ground below 0). No sideways limit, so the Balcony's terrace
  and the quay stay drivable; rivals keep their own `|lat|` rule as well.
- **Fall camera** (player): the chase camera stops at the edge and looks down at the car for 1.0 s
  (0.6 s for the quay), with a splash if it lands in water; then a 0.3 s fade.
- **Respawn**: on the last sample the car was on asphalt, at least 25 m before where it left the
  road; lateral `halfW / 2` towards the walled side; speed `min(15 m/s, 0.6 · profile)`; ghosted
  against other cars for 1.5 s. The boost bar is kept; the drift chain breaks.
- **Cost**: about 3-4 s. Rivals use the same rule on top of their own respawns.

### 3.3 Keeping it fair

- **Open-edge manners** (package B's `fairTraffic`, all races, not only race 4+): on a stretch with
  an open side, a rival never takes the open-side lane alongside the player and keeps at least 3 m
  of lateral gap from the player. Rook (aggression 0.9, line 0.72) and Nyx (0.85) are the risks.
  The route data already carries the spans (`sideBarriers` with `'none'`).
- **The church** (G5): the parapet in front of the church and bell tower means nobody drives
  through them. Alternative: box colliders for props over 5 m within 30 m of an open edge.

---

## 4. Crowds

### 4.1 Spots (`CrowdSite`)

Automatic spots (package B): start and finish lines (size 1), the gate lip (0.8), ramp lips (0.7).
The routes add:

```ts
// greece-helios
crowds: [
  { s: 52, side: 1, size: 3 },      // the theatre's lower rows (flat treads, LANDMARKS)
  { s: 30, side: -1, size: 1 },     // the stoa beside the grid
  { s: 330, side: -1, size: 0.8 },  // Agora corner, outside, on the market steps
  { s: 1150, side: -1, size: 0.7 }, // hairpin 1's bench, by its chapel
  { s: 1800, side: -1, size: 0.6 }, // the windmills
  { s: 2330, side: -1, size: 1 },   // the Balcony: church terrace, behind the parapet (G5)
  { s: 2668, side: 1, size: 1.2 },  // the Icarus lip, inside the right-hander
  { s: 3070, side: -1, size: 1 },   // the landing, west rim of the cove
  { s: 3246, side: -1, size: 1.5 }, // the temple: on the platform paving in front of the steps
],
// greece-akropolis
crowds: [
  { s: 22, side: 1, size: 3 },      // the theatre
  { s: 0, side: -1, size: 1 },      // the stoa
  { s: 672, side: 1, size: 0.8 },   // the Propylaia steps
  { s: 930, side: 1, size: 1 },     // Lion Leap run-up, the Parthenon behind them
  { s: 1290, side: 1, size: 1 },    // Lion Leap landing
  { s: 2000, side: 1, size: 0.8 },  // the dig's fence, beside the Dig Ramp flight
],
```

Changes from LAYOUT: `at` becomes `s`; `{ 3250, +1 }` is dropped (the automatic finish spot is
there); Agora corner, windmills, Balcony, Propylaia steps and the dig are new, so every flight and
the first drift corner of each route have people.

### 4.2 Drawing them (request R3)

No system draws spectators yet. One shared recipe, data-driven by the spots:
- `round(12 · size)` figures per spot (the theatre's 3 → 36), in a band 2-6 m past the road edge
  (or behind its wall) over 15-30 m, on the side(s) given, standing on the terrain or a site's flat
  floor, facing the road.
- A figure is about 40 triangles (box body, small octahedron head, two arm quads), coloured per
  instance from the city's palette (Greece: white, Aegean blue, straw, terracotta, olive).
- **One InstancedMesh and one material for the whole city: 1 draw call.** Greece's spots total
  about 190 figures (7.6k triangles); 30-80 are in view at a time (1.2-3.2k).
- Cheering: a vertex-shader bob and arm wave, raised per spot by the same race events as the crowd
  sound (green light, gate launch, big flight, the finish).
- Hidden beyond 250 m. Shadows: none on Low and Medium, cast on High and Ultra (1 more draw).

---

## 5. The signature moment: cameras

### 5.1 In the race (the player's view)

No cuts while the player drives. The chase camera's glide mode (1.75 × distance, +1.6 m, +9° FOV,
plus package A's dive and boost FOV) already frames the shot: along the glide (bearing -91.6) the
sun is 12° left and 1° up, and the temple is 0-24° left and 2-3° below the eye line, both inside the
frame from the lip to the landing. Optional, if cheap: a route-level `glideLook` that turns the glide
camera up to 6° towards the temple during this one glide, so sun and temple sit in the left third.

### 5.2 Replays (`setPieces`, request R4)

```ts
// greece-helios
setPieces: [
  { s: 470, kind: 'low' },     // Quay Steps: on the fishing quay at water level, the pack overhead
  { s: 1154, kind: 'crane' },  // hairpin 1: over the Skala's bench, the zigzag and the bay below
  { s: 2222, kind: 'tunnel' }, // the kamara (LANDMARKS P7, s 2210-2234): looking back through the vault
  { s: 2664, kind: 'glide' },  // the Icarus Leap (below)
],
// greece-akropolis
setPieces: [
  { s: 672, kind: 'tunnel' },  // the Propylaia gateway, looking back through it
  { s: 946, kind: 'glide' },   // the Lion Leap, the Parthenon behind the car
  { s: 1030, kind: 'low' },    // the foot of the Lion Arches, looking up at the arches and lions
  { s: 1982, kind: 'crane' },  // the Dig Ramp: over the dig, the ring and the Parthenon beyond
],
```

**The Icarus Leap sequence** (`cams.ts`; leader at the lip at 19.007 h, sun bearing -79.8, 1.2° up):

| Glide time | Cut | Camera | What it shows |
|---|---|---|---|
| 2 s before the lip | trackside | the lip crowd, s 2668 right | the car up the kicker past the cheering crowd |
| 0-2.3 s (t 0-0.3) | **far rim** | fixed at (-1790, 75, -318), 1.4 m over the ground beside the landing crowd, looking east (97°), pitch 7° | the car leaps off the far rim straight towards the camera (from 3° right to 7° left of centre, 251 → 85 m); Asprochori's white line 640 m behind, lit orange; the sun is behind the camera (177° off-axis), so the car's nose is lit |
| 2.3-4.2 s (t 0.3-0.55) | **slot floor** (`low`) | fixed on the water at (-1650, 2.5, -260), looking north and up, wide lens (60° vertical) | the car crosses the sky gap between the cliff walls 47-50° overhead at 120-127 m, through the ring; the east wall lit orange, the west wall dark |
| 4.2-7.2 s (t 0.55-0.95) | **sun lock** | tracking: 60 m back from the car along the sun's direction, dropped 2 m so the disc sits just above the wing; long lens (14° vertical) | the car's silhouette on the sun, the temple's six columns 3-8° below-left on the glitter path, drifting left as it nears (3.7° at t 0.5, 7.7° at t 0.85); the camera is 79-86 m over the sea |
| landing | trackside | the landing crowd, s 3070 left | touchdown, the clean-landing burst |

The sun lock only works once the car is over the slot: from t 0 to 0.3 its spot is 3-6 m inside
the rim behind the lip, so it never starts before t 0.35. **Fallback when the sun is not ahead**
(more than 40° off the glide's bearing, or higher than 15°: the dawn and noon events): lock on the
temple instead (60 m back along the line from the temple through the car), so the car frames the
temple, lit pink at dawn. The Lion Leap uses the same `glide` logic with the Parthenon as its lock
target looking back (camera ahead of the car, the Parthenon behind it).

**The finish** (Helios Run): the leader crosses the line (trackside on the temple platform at
(-1975, 67.6, -285), panning with the car past the crowd), then one more cut before the results:
the **sun window** (LANDMARKS 2.2, G8). Camera on the line from the sun through the centre of the
west front's central bay, **50 m from it** (just outside the east front, 5.1-5.6 m above the
platform, about 27.6 m east of the temple's centre on its axis), looking along the sun: the bay spans
-4.7° to +5.8° up and ±1.37° across, the sun (0.27-0.93° up, bearing -80.1 to -80.8) sits inside it,
and the east front's central bay frames it again in the foreground. Computed per frame from the sun,
so it stays right for any finish time. At 107 m (LANDMARKS' number) the camera would be 2.2-3.4 m
under the ground with this sky.

### 5.3 Trailer (Greece segment, 20 s, from replays of events 5 and 2)

| Time | Shot | Source |
|---|---|---|
| 0.0-2.5 | grid hero shot: from the stoa side looking north, the car, the theatre crowd on its feet, the Parthenon gold on its rock | event 5, pre-race |
| 2.5-4.0 | Quay Steps from the quay: the pack flies over the boats through the ring | `low` set piece |
| 4.0-6.0 | crane over hairpin 1: cars drift the bench, the bay and Kato Poli below | `crane` |
| 6.0-7.5 | the kamara: a car bursts through the whitewashed vault | `tunnel` |
| 7.5-9.0 | the Balcony from the church terrace: blue dome, bell tower, the car flat out along the open edge | trackside, s 2330 |
| 9.0-11.0 | Icarus Leap, far rim: the car leaps towards the camera | `glide`, cut 1 |
| 11.0-12.5 | slot floor: the car crosses the sky overhead through the ring | `glide`, cut 2 |
| 12.5-15.5 | **sun lock: the car on the sun, the temple below** (the key frame) | `glide`, cut 3 |
| 15.5-17.0 | landing in front of the crowd, burst, run to the line | trackside |
| 17.0-20.0 | sun window: the sun touches the sea inside the temple's bay; title card | finish cut |

Alternates: the Lion Leap with the Parthenon behind (event 1), and the Skala climbing out of the
dawn mist (event 2).

### 5.4 Photo mode spots

Photo mode keeps the camera within 40 m of the car (`PHOTO_REACH`), so these are places to stop:

| Spot | Where | Best event | Frame |
|---|---|---|---|
| Theatre grid | grid, both routes | 1, 5 | low from the stoa side: car, theatre crowd, Parthenon above |
| Propylaia | circuit s 672 | 1, 4 | the car in the gateway, the Parthenon in the gap |
| Sacred Way | circuit s 820 | 1 | the maidens' porch left, the Parthenon right |
| Lion Leap apex | pause mid-glide, circuit | 1, 4 | the car over the street, the Parthenon behind, the viaduct below |
| Skala hairpin 1 | s 1154 | 2 | the car on the bench, its chapel, the bay (in mist at dawn) below |
| Windmills | s 1712-1858 | 2, 5 | the car with the mill row 20-36 m left, the caldera behind |
| Kamara | s 2210-2234 | 5 | the car under the vault, blue doors |
| Balcony | s 2300 | 5 | from over the drop: car, church dome, bell tower, the bay 110 m down |
| **Icarus Leap apex** | pause at t 0.5 | 5, 2 | the car 93 m over the slot, the ring, the temple and sun ahead (the key frame) |
| Cape straight | s 3150-3250 | 5 | the car with the temple 60-80 m behind and the sun in the columns |

If a preset is wanted, "Sun temple" should jump to the sun-window pose only when the car is within
40 m of it (from the cape straight it is 63 m away, so it needs the run-off stop or a wider reach).

---

## 6. AI difficulty concerns

In order of risk:

1. **The gates decide the race.** The Icarus Leap saves 8.7-9.4 s (a tenth of the Helios Run) and
   the Lion Leap 5.5 s a lap. On Normal, rivals glide only when more than 250 m behind (`airWill`),
   so a gliding player beats non-gliding rivals easily, and on Hard rivals glide too. Package B
   should re-run `scripts/career-sim.ts` on Greece's races with flights on: the gate share is larger
   than on most routes, so the race-4+ margin may need its own check.
2. **The Skala hairpins** (s 1154 R16 right, s 1438 R18 left, 10-13 % grades, inside the drift
   zone): the pack arrives at 39-45 km/h. Expect lap-1 contact and spins from the keen drifters
   (Dario 0.95, Pia 0.85). The single pilot ran clean (0 respawns); test with 6 cars.
3. **The open edges** (section 3): rivals must not push the player off. Needs R1, R2 and the
   open-edge manners. The quay comes 17-24 s into lap 1, with the pack still close.
4. **Six cars on the Quay Steps at once**, 12-14 s in: they land together on a 13 m quay 30 m
   before the crest's drop. If ramp flights collide in the air, make airborne cars ghost each other
   on ramp flights (package A).
5. **The Stair Jump lands 166 m before the gate's kicker**: a cleared rival must line up for the
   left-lane kicker within about 2.8 s of landing (the AI commits at 170 m to the lip, so it starts
   in the air). Test once package A's ramp flights exist.
6. **The Propylaia bends** (s 560-700): LAYOUT measured two 3-4 m/s wall touches by the Albatross,
   and the 15 m gateway is a lap-1 bottleneck.
7. **Dawn visibility** (event 2): the low sun and mist on Skala leg B affect the player, not the AI.
   If testers struggle, lower that event's tier by one step.

---

## 7. The first 30 seconds

### 7.1 Event 1, Akropolis Ring, 10:00 (the player's first Greek race)

Times for the Albatross (Puffin in brackets), from `simglide.ts`:

- **Pre-race.** Hero shot from the stoa side looking north across the grid: the theatre's 36
  spectators on their feet, the Parthenon on its rock above. Then the chase camera.
- **0-7 s.** West down the Theatre Straight: the stoa's colonnade on the left, the bay ahead
  glittering, Kameni and the white rim village 1.3 km across the water.
- **7 s (9 s).** The Agora corner: the first drift zone, cheered from the market steps; the boost
  bar fills.
- **10-17 s (20 s).** The Propylaia climb at 13 %: spend the boost.
- **17-20 s (24 s).** The Propylaia bends (second drift zone) and through the gateway: the Parthenon
  framed in the gap.
- **20-26 s (31 s).** The Sacred Way along the summit, the Parthenon on the right, the whole bay
  opening on the left.
- **26 s (31 s).** The Lion Leap: the first wing flight, 7.8 s across the Rock's east flank, through
  the Lion ring, with the Lion Arches and the town below; landing at 34 s with the burst.

By 30 s: crowds, the theatre, the Parthenon close up, a drift corner, a climb, a gateway and a
wing-gate flight through a ring.

### 7.2 Helios Run (events 2 and 5)

As LAYOUT section 5, except the Quay Steps flight now comes at **12 s (14 s)** instead of 15 s:
theatre and grid (0 s), the Agora corner (8 s), the waterfront (10-12 s), the Quay Steps flight
through the Quay ring (12-13 s), the crest's drop to the beach (14 s), the old port's open edge
(17-20 s), the Skala's first hairpin and its crowd (28 s).

---

## 8. Performance plan per quality level

**The caps** (framework, measured with the `japan/s1` tool; baseline: title-medium 197 calls /
448k, race-medium 176 / 596k): Low ≤ 160 calls, Medium ≤ 200, High ≤ 240, Ultra ≤ 290; triangles
+5 % over the baseline on Low and Medium, +10 % on High and Ultra. The task's Medium target is 300-500k
triangles in view in total, cars and effects included.

**What this plan adds** (all presets unless noted):

| Item | Draws | Triangles | Shadows |
|---|---|---|---|
| Kickers (3 stone or plank slopes) | 0: merged into their site meshes (town, rim, east) | about 300 each | with the site |
| Rings (2 per route, emissive torus, additive) | 1 | under 1k | none |
| Boost flames (package A) | up to 2 | small | none |
| Crowds (R3) | 1 | 1.2-3.2k in view | High and Ultra only (+1) |
| Set-piece cameras | 0 | 0 | the sun lock and slot floor look far: they need R5 on Low |

So gameplay and cinematics cost **4 draws and about 5k triangles**.

**Greece's city content in the worst views** (LANDMARKS section 9 for buildings, `atmo/scatter-run.txt`
for scenery, min / median / max over the route):

| Preset | Scenery draws | Scenery tris | Buildings (+ shadow copies) | Buildings tris |
|---|---|---|---|---|
| Low | Helios 30/41/46, Akropolis 29/47/50 | 48-149k | LOD1 everywhere, about 6 (+0) | about 25k |
| Medium | Helios 51/65/74, Akropolis 42/86/90 | 131-326k | 8-11 (+3-5) | 35-65k |
| High | Helios 65/90/98, Akropolis 49/109/114 | 209-469k | about 12 (+6) | about 75k |
| Ultra | Helios 72/96/103, Akropolis 52/111/119 | 251-505k | about 12 (+6, LOD0 copies) | about 80k |

**The risk is the scenery on Medium.** The Akropolis Ring's worst scenery view (90 draws, 326k)
alone is near half the draw cap and most of the 500k target before terrain, roads, buildings and six
cars. LAYOUT allowed 8 draws and 60-90k for it. Proposed Medium fix, for the scenery owner: hold the
city's scenery to **60 draws and 220k triangles in the worst view**, by dropping Medium's density from
0.75 to about 0.55 for rocks and bushes (60 % of the instances, the least seen at speed) and merging
`agave` into the `bush` mesh (one less kind per chunk). The Helios Run is closer (74 / 286k) and needs
only the density change.

**Medium budget for the worst gameplay view** (Akropolis Sacred Way, 6 cars in view, a ring and the
Lion Leap crowd): terrain and road as today, scenery ≤ 60 / 220k, buildings 8 (+3) / 65k, this plan
4 / 5k, cars, effects and post as today. **Measure it** with the `japan/s1` tool at these views
before signing off: Helios grid (the whole bay), Helios s 2300 (Balcony), the Icarus Leap apex
looking at the cape, Akropolis s 820 (Sacred Way), Akropolis Lion Leap apex, the Dig Ramp flight.

**What Low drops:**
- Buildings (LANDMARKS section 8): LOD1 everywhere, no maiden temple, no dig, no chapels, the stoa
  without its upper storey, the kamara as a plain arch, half the houses, no house shadows, mill
  wheels still, no shadow copies, night windows only.
- Scenery: density 0.45 to 380 m (as the framework).
- Crowds: every second figure, no cheering animation, no shadows.
- Rings: the torus only (no glow sprite).
- Boost flames: one sprite per car.
- Far plane 2600 m: the far islands survive only through the backdrop (R5).
- Shadows: 1024 / 45 m, cars only.

What Low never drops: the rings, the kickers, the gate and its holographic barrier, the crowd at the
start and finish, and the open-edge walls' absence (the hazards are gameplay, not detail).

**Download and memory:** this plan adds no assets: rings, kickers and figures are primitives, and the
crowd palette is a few colours. Code only, a few kB.
