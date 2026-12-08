# Everest: gameplay and cinematics

Gameplay design for Chomolungma, High Himalaya (city id `everest`, routes `everest-windhorse` and `everest-basecamp`).
It covers the career events, the flight line (three wing gates, three kickers and five rings), hazards, crowds, the
Sky Gate's cameras, photo-mode spots, AI concerns, the first 30 seconds and the performance plan.

It follows:
- `LAYOUT.md`: coordinates, names, `s` along the road;
- `LANDMARKS.md`: its changes L1–L9 are taken as accepted (the Rift Bridge, the ladder bridge at (−98, −1829), the
  gantry boards at 8.5 m, the `'himal'` gate dress, the five-colour rings);
- `ATMOSPHERE.md`: sun yaws, event recipes, quality costs;
- the Japan framework (`scratchpad/japan/DESIGN.md`): ids prefixed `everest-`, one championship, `firstEvent`,
  `setPieces`, `title`;
- the gameplay contract (`scratchpad/gameplay/GAMEPLAY.md`): `RampSite`, `RingSite`, `CrowdSite`, boost, flights, the
  placement rules of its section 11, and career rules B1–B11.

Where this file changes another, the change is listed in section 11.

**Measured, not guessed.** The numbers come from scratch scripts in
`docs/cities/everest/gp/`. Run them from `/home/user/driftwing-gp` with
`npx tsx <script>`. They run headless against the city's own `Track` copy and terrain (`../scripts/`). They read the
repo only and play no sound.

| Script | What it does |
|---|---|
| `contract/placements.ts`, `vramps3.ts` | The contract's own `validateRamps` and `validateRings` (copied from its `src/world/placements.ts`) on both routes: flight zones, heights, ring centres, the lip spots that pass, flight lengths per car and speed |
| `race.ts` | Headless 6-car races with today's `Race` and `AIDriver`: gates free (as the contract makes them), rivals at B3's top tier (eff 0.935, `style'`, `airWill` 1), the player as the test pilot. Proposals C1 and C2 switch on with `FIX` and `SPACED`/`FROM`/`SPACE`/`GAP`; `MINSPD` sets the gates' minimum speed |
| `check.ts`, `check2.ts` | Open-edge drops, overhead items, the gates' dive windows, the Sky Ledge's racing line |
| `profile.ts`, `holo.ts`, `frame.ts` | Gate timing (`tEnter`), the speed profile, the refused-gate holo barriers and kicker bands, where the summit sits in the chase frame during the Sky Gate glide |
| `cps.ts`, `side.ts`, `divecheck.ts` | Checkpoints against flights, which side of each route an item stands on (the kora rule), the contract's rival ramp-dive rule |
| `crowdpos.ts`, `spots.ts`, `spots2.ts`, `crevasse.ts` | World positions and ground heights for crowds, replay cameras and photo spots |

Today's code has no boost, ramps or rings yet (feat/gp-spectacle). So ramp flights come from the contract's formulas,
fed with the lip speeds today's AI really reaches. Every race result here must be re-run on the merged gameplay
branch (section 12).

---

## 0. Summary

- **Signature: the Sky Gate.**
  - A 5.9 s glide out of the Blue Cathedral's mouth, 199 m across the Sky Rift, through the Sky Ring with the summit
    in its top arc, landing on the arête 4.9 s before the line.
  - In the chase frame the summit sits 78–84 % up and 4° right of centre for the whole glide, boost or not, so live
    races need no cut (section 5).
- **The gates decide Everest's races.**
  - They save about 11.1 s (Crevasse), 12.0 s (Sky) and 9.2 s a lap (Tarn).
  - Without them even the test pilot finishes last: P6, 20.7 % behind on the sprint and 13.0 % on the circuit.
- **Flights per sprint (four):**
  - **the Double Kicker** at 35–40 s: the Moraine Kicker, then the Serac Kicker 78 m after landing, so two flights
    in 4.3 s;
  - the Crevasse Gate at 47 s;
  - the Sky Gate at 98.5 s.
- **Flights per circuit lap (two):** the Snout Kicker (new, lap 1 at 21 s) and the Tarn Gate (28 s).
- **Rings:** three on the sprint (Moraine, Crevasse, Sky) and two on the circuit (Snout, Tarn).
- **Career: the Roof of the World Cup**, five events:
  1. a dawn circuit (the opener);
  2. a snow drift event;
  3. the golden-hour sprint (the headline);
  4. a sunset run, where the sun sets into the cloud sea at 19.1 h;
  5. a night sprint under the Milky Way (the finale).
- **AI.**
  - With today's gate rules, rivals ahead of the player almost never fly. The pilot wins by 11–15 %.
  - With C1 and C2 (section 7), four or five of the five rivals fly the sprint gates. The pilot's margin is then
    0.3–1.6 % over four seeds, which matches B3's calibrated 1.3 %. A pilot driving at 0.97 pace finishes P3.
  - The Tarn Gate's `minSpeed` drops to 22 m/s.
- **Changes asked of other documents** (all in section 11):
  - the Serac Kicker moves from s 1,540 to 1,484;
  - the circuit's Moraine Kicker is replaced by the Snout Kicker at s 600 (both old spots fail the contract's
    "brake in the air" rule);
  - a snow wall at the Sky Ledge's first exit (s 3,698–3,760, where the drop is 219 m), and a visible right wall from
    3,846;
  - the Snout Hairpin's chorten moves (it stands on the sprint's left, against the kora rule);
  - LAYOUT's time attack becomes the time trial;
  - four framework points (F1–F4) and seven contract points (C1–C7).

---

## 1. The career: Roof of the World Cup (`everest-cup`)

One championship, as the framework requires: bonus 15,000, `firstEvent: 'everest-basecamp-dawn'`,
`routeOrder: ['everest-basecamp', 'everest-windhorse']`.

**Which rules apply.**
- Japan opens the tour, so every Everest race is career race 4 or later, whatever the order of the other cities.
- B3 therefore applies: eff = min(0.935, 0.91 + 0.005(n − 4)) × difficulty, `style'`, `airWill` 1, `fair`, and no
  band.
- The races were measured at 0.935, the top tier: the hardest case for the player.
- **To advance (B1):** a race needs P1, the sunset run needs the sun beaten, and the drift event needs Gold.

**The Pace column** is `def.pace`. B3 uses it only outside the career (`careerIndex = −1`), for a judge who picks an
Everest event directly. It is gentler for the city's opener.

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather (ATMOSPHERE §6) | sunYaw | Rivals | Pace | Reward |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `everest-basecamp-dawn` | Base Camp Dawn | circuit | everest-basecamp | 3 | 5.9 → 7.1 | `DAWN`: "Base Camp Dawn" (cloud 0.15, fog 0.06 → 0, wind 0.45 → 0.6, spindrift) | −0.35 | mags, celeste, dario, rook, pia | 0.95 | 3,000 |
| 2 | `everest-yak-drift` | Yak Bends Drift | drift | everest-basecamp | 2 | 14.8 → 15.6 | `YAK_SNOW`: "Yak Bends Drift" (snow 0.35 → 0.55 → 0.3, wet 0.15 → 0.3 → 0.25; grip 0.92 at worst; the summit at about 50 %) | 0 | none (solo) | – | 3,500 |
| 3 | `everest-ascent` | Windhorse Ascent | sprint | everest-windhorse | 1 | 17.3 → 18.6 | `GOLD`: "Windhorse Ascent" (cloud 0.2, wind 0.35 → 0.75 → 0.6) | **+0.31** (ATMOSPHERE's change) | nyx, mags, celeste, dario, rook | 0.97 | 4,500 |
| 4 | `everest-last-light` | Last Light on the Roof | sunset | everest-windhorse | 1 | 18.4 → 19.1 (= deadline) | `LAST_LIGHT`: "Last Light on the Roof" (cloud 0.2, wind 0.5) | 0 | none | – | 6,000 |
| 5 | `everest-starlight` | Starlight Ascent | sprint | everest-windhorse | 1 | 21.2 → 22.0 | `STARLIGHT`: "Starlight Ascent" (cloud 0.05, wind 0.25) | **−1.53** (ATMOSPHERE's change) | nyx, mags, dario, celeste, pia | 1.00 | 12,000 |

**Base clouds:** 0.15, 0.6, 0.2, 0.2 and 0.05, in event order. The constant names (`DAWN`, `YAK_SNOW`, …) are
suggestions for `cities/everest/events.ts`; the values are ATMOSPHERE's.

**Rewards and bonus** copy Japan's scale as placeholders, as Madrid's do. The tour's economy owner sets the real ones.

**Rivals.** Five in each race, chosen to fit it:
- Each rival races at least twice: Mags, Celeste and Dario three times; Nyx, Rook and Pia twice.
- The four voiced rivals are all in the finale, so their `flight_<rival>` lines can play there.

**Ids.** The headline event is `everest-ascent`, not `everest-windhorse`. That keeps event ids and route ids distinct,
and keeps radio scopes unambiguous (section 10).

### 1.1 Why each event is different

1. **Base Camp Dawn (circuit, 3 laps, the opener).**
   - It opens in blue pre-dawn light: 80 tents glowing, the summit's tip already pink 12° up over the spur.
   - The light line slides down the walls, but the sun never clears the east wall. So it races in blue shade under
     burning peaks (ATMOSPHERE's valley shade: 100 % of the race).
   - Every lap has a pack flight off the Snout Kicker at 21 s and the Tarn Gate at 28 s. The first 30 s are in
     section 8.
   - Rook and Pia make the Snout landing a scrum. Dario lives in the Snout Hairpin.
2. **Yak Bends Drift (drift, 2 laps, solo, falling snow).**
   - The only overcast event: soft bright light, flakes, the summit a ghost, the yaks steaming, grip down to 0.92.
   - Points come from the circuit's two drift zones: the Snout Hairpin, then the Mani Sweep and the Yak Bends.
   - **The real choice is the Tarn Gate.** Flying it scores about 1,300–1,800 (a landing and the Tarn Ring). Driving
     round the bay's head instead (R28, R42, R28) gives about 6–8 s of drifting outside a zone: 30° at 15–20 m/s is
     about 400–550 points a second, so 2,500–4,400. That is an estimate from the drift formula, not a run.
   - The best scores therefore drive round. The Snout Kicker skips no zone, so its flight is free points.
   - Targets come from the career's drift calibration, which this design doesn't set.
3. **Windhorse Ascent (sprint, golden hour, the headline).**
   - The whole climb, 4.2 km: out of the monastery, up the 480 m Pilgrims' Straight, base camp, the Double Kicker,
     the Crevasse, the Stairs, the cave.
   - The Sky Gate comes at 98.5 s. It flies out of the cave's shade into a low gold sun, 9° up on the left over a
     gold cloud sea, with the summit's south-west face lit (ATMOSPHERE, sunYaw +0.31).
   - Celeste, the airfield pilot, flies everything. Rook makes the Double Kicker's landings crowded.
4. **Last Light on the Roof (sunset, solo).**
   - The sun is the clock (section 1.2). The car runs in the shade line for 88 % of the run while the faces above
     turn rose (alpenglow 63 %).
   - The disc meets the cloud sea at bearing 270 as the clock runs out.
   - Beating the sun is easy. **Gold needs both gates.**
5. **Starlight Ascent (sprint, night, the finale).**
   - The Milky Way arches over a moonlit summit, with the moon behind the driver (sunYaw −1.53).
   - Lodges and tents burn amber, a chain of 14 headlamps crawls up the icefall, and the Blue Cathedral pours
     turquoise light out of the Sky Gate.
   - It is Nyx's race (she prefers the dark), against all four voiced rivals.

Across the cup the light runs dawn, afternoon snow, golden hour, sunset and night, on both routes and four event
types.

### 1.2 Last Light: the deadline is the cloud sea

In sunset events the sky's clock runs on time (`progress01 = time / bronze`), and `sweep.to` is the deadline.
- **The deadline holds as LAYOUT and ATMOSPHERE have it** (18.4 → 19.1, sunYaw 0). Seen from the Roof Col, the
  horizon at bearing 270 is 0.0°: the West Spire's ridge sinking into the cloud.
- ATMOSPHERE puts the sun at 0° at bearing 270 at 19.1 h. So the disc halves on the cloud sea exactly at the deadline.
  No change is needed, unlike Madrid.

**Targets** are [1.25, 1.125, 1.04, 0.97] × P, where P is the pilot's time on the final build with gates, ramps and
boost. Today P ≈ 109 s, so about 136 / 122.5 / 113.5 / 106 s.

The race-time sun, from those targets:

| Pace | Sky Gate lip | Sun at the lip | Finish | Sun at the finish |
|---|---|---|---|---|
| Bronze (1.25 P) | 19.03 h | 0.9° up | 19.1 h | 0° (the deadline) |
| Gold (1.04 P) | 18.93 h | 2.3° up | 18.98 h | 1.5° up |
| Zenith (0.97 P) | 18.92 h | 2.4° up | 18.94 h | 2.1° up |

**What skipping gates costs** (`race.ts`):
- one gate skipped: about 1.10 P, so Silver;
- both skipped: about 1.21 P (the pilot's 133.4 s against 109–110 s), so Bronze: still a win.

So the event is passable without flying, but Gold asks for both gates.

**Test:** at `sweep.to`, the sun's centre is within 0.3° of the terrain horizon at its bearing, seen from the finish
line (127.7, 300.0, −3281.4). Also check that `deadline === sweep.to`.

### 1.3 Time trials (contract B6)

`ttEvent(routeId)` copies the route's first non-sunset event, in the starter car (the albatross), with no rivals:

| Time trial | Copies | Laps | Look | Today's targets (est., pilot × [1.25, 1.125, 1.04, 0.97]) |
|---|---|---|---|---|
| `everest-basecamp-tt` | `everest-basecamp-dawn` | 2 | dawn | lap 1 62.5 s, then about 59 s, so 2 laps about 122 s: about 152 / 137 / 127 / 118 s |
| `everest-windhorse-tt` | `everest-ascent` | 1 | golden, by default; **proposed noon** | about 136 / 122.5 / 113.5 / 106 s |

`scripts/tt-targets.ts` regenerates the targets after the gameplay merge.

**Proposed F1:** an optional `RouteDef.ttSweep`, so `everest-windhorse-tt` uses LAYOUT's and ATMOSPHERE's
**"The Blue Cathedral"** look instead:
- 12.0 → 12.6 h, yaw 0, base cloud 0.1, wind 0.3;
- the hardest light of the city, with exposure jumping 0.92 → 1.12 at the portal and the mouth.

LAYOUT proposed it as a career time-attack event. The time trial already is the starter-car time attack. Venice asked
for the same field. Without F1, the trial simply wears the golden look.

---

## 2. The flight line: wing gates, ramps and rings

In the contract's form (`RampSite`, `RingSite`, `CrowdSite`):
- ramp defaults: `RAMP = { len 16, h 1.5, flight 70, wingSpeed 22 }`;
- ring defaults: `RING = { r 4.5 }`;
- flight length D = clamp(70 × wingLift × v / 35, 30, 90).

Ramp `style` is looks only. LANDMARKS dresses each kicker.

```ts
// everest-windhorse (sprint): start line s 36, finish s 4,280, race 4,244 m
ramps: [
  { s: 1316, kind: 'kicker', style: 'planks' },   // the Moraine Kicker: timber deck on a dry-stone base (LANDMARKS 7.3)
  { s: 1484, kind: 'kicker', style: 'earth' },    // the Serac Kicker: packed snow, blue-ice sides, timber lip (was s 1,540)
],
rings: [
  { ramp: 0, t: 0.5 },   // the Moraine Ring (LAYOUT's "Kicker Ring", now on the flight's line)
  { gate: 0, t: 0.5 },   // the Crevasse Ring (LAYOUT's optional fourth ring)
  { gate: 1, t: 0.5 },   // the Sky Ring
],
crowds: [{ s: 1124, side: 0, size: 0.8 }],        // section 4
openEdges: [{ from: 3760, to: 4042, side: 'left' }, { from: 4042, to: 4232, side: 'both' }],   // F2, section 3

// everest-basecamp (circuit, 2,117 m a lap)
ramps: [{ s: 600, kind: 'kicker', style: 'earth' }],   // the Snout Kicker (new): moraine gravel and packed snow, timber lip
rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }],      // the Snout Ring, the Tarn Ring
crowds: [{ s: 150, side: 0, size: 1 }],
openEdges: [{ from: 1170, to: 1300, side: 'right' }],   // the tarn shore
wingGates: [{ launch: [-60.3, -1030.8], land: [-60.3, -852.8], minSpeed: 22 }],   // the Tarn Gate (section 7.4)
```

`WingGateDef.minSpeed` already exists in today's `track.ts`. The sprint's two gates keep the default 24 m/s.

### 2.1 Validation (the contract's `validateRamps` and `validateRings`)

Both routes **pass** (`out-vramps3.txt`).

| Flight | Lip s (race m) | Lip (x, y, z), bearing | Lands (nominal / at 90 m) | Highest over the road | Lip spots that pass | After the landing | Result |
|---|---|---|---|---|---|---|---|
| Moraine | 1,316 (1,280) | (197.5, 131.0, −1152.9), 000; half-width 7.0 | 1,386 / 1,406 | 9.3 m at s 1,351 | 1,116–1,364 | the Serac lip 78 m on; the R230 left is gentle | pass |
| Serac | 1,484 (1,448) | (190.3, 138.4, −1320.2), 345; half-width 7.3 | 1,554 / 1,574 | 9.2 m at s 1,519 | 1,460–1,506 | the R180 right from about s 1,605: 220 → 172 km/h | pass |
| Snout | 600 (lap m 600) | (71.6, 130.7, −1209.9), 224; half-width 7.7 | 670 / 666 at its real 66 m | 9.3 m at s 635 | 588–628 | the R90 left: 163 → 106 km/h by s 760 | pass |

**Why the old spots moved.** Both fail the contract's rule "a car arriving at 55 m/s would have to brake in the air":
- LAYOUT's Serac at s 1,540: the R180 right follows within its flight and 110 m;
- the circuit's Moraine Kicker at s 192: the Snout Hairpin is 150 m past the lip.

**The other rules:**
- Kickers are more than 60 m from every gate. The Serac's flight ends 306 m before the Crevasse kicker.
- They are out of every drift zone. The Snout flight starts 74 m after the Snout Hairpin's zone ends.
- They are at least 150 race m after the start and 250 m before the finish.
- The sprint has 3 rings, the circuit 2, and no flight carries more than one.
- **City rule 11.5 (a kicker 150–600 m into the city's first race):** the Snout Kicker sits at lap m 600, the upper
  limit, and is reached at 21 s. Don't move it later.

**Overhead items and tall landmarks (contract 11.4), checked against LAYOUT §4 and LANDMARKS:**
- Nothing hangs over any ramp flight zone (sprint s 1,310–1,412 and 1,478–1,580; circuit 594–696). Base camp's flag
  lines never cross the road.
- The Moraine's banner poles are 6 m tall, at ±10.5 m.
- The nearest landmark over 10 m tall to a ramp flight:
  - the ice pinnacles, about 135 m from the Serac flight;
  - the snout's 22 m ice cliff, about 200 m north of the Snout flight.
- At the Sky Gate:
  - the arch's sign hangs at least 12 m over the road (LANDMARKS 12.2);
  - the Rift Bridge is 60–69 m right of the glide;
  - the balcony is a crowd platform beside the line, not over it.

**The Moraine Kicker exists only on the sprint.** Sprint s 1,316 is circuit s 192: the same road. Each race builds
only its own route's ramps. LANDMARKS puts the kicker's timber deck in the camp zone, which both routes build. So:
- the deck must come from the route's `RampSite` dress, or circuit cars would drive through a ramp that isn't there;
- the banner poles and cairns can stay in the zone.

### 2.2 What each flight shows

| Flight | The view | The skill in it |
|---|---|---|
| **Moraine Kicker** (s 1,316 → about 1,406; 35.3 s) | The end of the base-camp straight, between the crowd rails, at 232–235 km/h with the pack. Base camp's 80 tents and the puja mast's flag lines on the right, the helipad's windsock beyond. Dead ahead, the summit sits over the spur's saddle, 12° up with 228 m in view. The Moraine Ring, 9.3 m up, frames it. | Keep it straight for the ring. Land straight: the Serac's lip is 78 m (1.2 s) on, so the burst carries you onto it. |
| **Serac Kicker** (s 1,484 → about 1,574; 38.0 s) | A packed-snow wedge with blue-ice sides on the glacier's debris margin, at 205–213 km/h, bearing 345. The Pinnacle Slalom's ice blades are off to the left, the east wall's buttresses on the right. The summit is sinking toward the spur: at the Crevasse run-up only 3 m of it shows. | The burst lands into the R180 right. Brake through it (section 3, H5; C5). |
| **Crevasse Gate** (lip s 1,904 → land 2,278; 47.0 → 52.5 s) | 188 m north over the crevasse, 63 m above its floor. The Crevasse Ring is 70 m over the floor between blue walls. The ladder bridge (L5) is 264 m to the left, the icefall ahead-left. The summit disappears behind the spur, which starts the 50-second withholding. | The kicker band is on the **left** (lat −0.9 to −9.7 m). Commit at 121–122 km/h. |
| **Sky Gate** (lip s 3,656 → land 4,066; 98.5 → 104.4 s) | The signature (section 5). | The kicker band is on the left. Hold the dive until after the Sky Ring. |
| **Snout Kicker** (circuit s 600 → about 666; 21.1 s, every lap) | At the end of the S-bend's first right, heading 224: the whole valley opens. The turquoise tarn is ahead-right, the cloud sea fills the valley's mouth, and the Lantern's horn rises out of it on the southern horizon. The snout's ice cliff is behind you. The Snout Ring is at 9.3 m. | A 2.0 s flight at 117–121 km/h. Brake through the burst for the R90 left. |
| **Tarn Gate** (circuit lip s 834 → land 1,175; 27.9 → about 34 s, every lap) | 180 m south over the bay's open turquoise water, 14 m up at the Tarn Ring. The Lantern is dead ahead (bearing 172), and the half-frozen tarn spreads out on the right. You land on the open shore. | The kicker band is on the **right** (lat 0.9 to 9.7 m), in the S-bend's braking zone. Commit at about 108 km/h. |

**Flight lengths at the lip speeds today's AI reaches** (contract D, `out-vramps3.txt`):

| Flight | Lip speed | D: albatross / kittiwake / petrel / cormorant / skua / puffin / shearwater / gannet | Airtime (albatross) | Crowd "big flight" (air ≥ 1.8 s or ≥ 70 m) |
|---|---|---|---|---|
| Moraine | 232–235 km/h | 90 for every car (the cap) | 1.4 s | yes |
| Serac | 205–213 km/h | 90 for every car | 1.6 s | yes |
| Snout | 117–121 km/h | 66 / 82 / 56 / 53 / 79 / 63 / 73 / 69 m | 2.0 s | yes, except the petrel (1.7 s) and the cormorant (1.6 s) |
| Crevasse Gate | 121–122 km/h committed | 188 m glide | 5.5 s | gate cheer |
| Sky Gate | 120–121 km/h committed | 199 m glide | 5.9 s | gate cheer |
| Tarn Gate | about 108 km/h committed | 180 m glide | about 6 s | gate cheer |

**The Double Kicker** is the sprint's mid-race set piece:
- the pack leaves the Moraine lip at 35.3 s, lands at about 36.7 s, and leaves the Serac lip at 38.0 s;
- two flights, two landing bursts and a ring in 4.3 s;
- every car hits the 90 m cap on both, so the pack stays together.

### 2.3 Rings

| Ring | Route data | Centre (x, y, z) | Facing | Height | Taken by |
|---|---|---|---|---|---|
| Moraine Ring | `{ ramp: 0, t: 0.5 }` | (197.5, 141.6, −1187.9) | 000 | 9.3 m over the road | anyone flying the Moraine straight. It is on the rivals' line, and they take it. |
| Crevasse Ring | `{ gate: 0, t: 0.5 }` | (162.9, 167.9, −1821.6) | 002 | 70 m over the crevasse floor | every Crevasse flyer |
| Sky Ring | `{ gate: 1, t: 0.5 }` | (153.4, 299.2, −2971.2) | 351 | over the rift: 239 m above the cloud deck | every Sky Gate flyer |
| Snout Ring | `{ ramp: 0, t: 0.5 }` | (44.9, 138.7, −1187.3) | 230 | 9.3 m over the road | anyone flying the Snout straight |
| Tarn Ring | `{ gate: 0, t: 0.5 }` | (−63.1, 126.0, −941.8) | 178 | 14 m over the water | every Tarn flyer |

- These replace LAYOUT's hand-placed Kicker Ring at (197.5, 138.0, −1194.9).
- The Sky and Tarn rings resolve to exactly LAYOUT's positions.
- Each ring pays +3 m/s (cap 75), 300 points, a chime, and +0.25 s of landing burst.
- They are dressed as LANDMARKS 12.3: five flag-colour arcs, about 600 triangles, one draw per route.

### 2.4 Checkpoints (`cps.ts`)

| Route | Checkpoints today (s) | Problems |
|---|---|---|
| Sprint, 13 | 366, 696, 1,026, 1,356, 1,686, 2,292, 2,346, 2,676, 3,006, 3,336, 4,080, 4,080, 4,278 | 1,356 lies inside the Moraine flight (1,310–1,412). The gate shortcut 3,644–4,078 pushes two checkpoints onto s 4,080. |
| Circuit, 7 | 300, 600, 1,189, 1,201, 1,501, 1,801, 0 | 600 is the Snout Kicker's lip (flight 594–696). The Tarn shortcut 822–1,187 leaves a pair 12 m apart (1,189 and 1,201). |

- Both problems are harmless if the race counts road progress during ramp flights, which it should: flights stay over
  the road.
- LAYOUT's rule is no checkpoint between lip − 6 m and landing + 6 m. To follow it:
  - add ramp flight spans to `inShortcut` for checkpoint placement;
  - merge checkpoints that land within 20 m of each other.

  The sprint's 1,356 then moves to about 1,414, and the circuit's 600 to about 698.

---

## 3. Hazards

| # | Hazard | Where | Measured | Design response |
|---|---|---|---|---|
| H1 | **The Sky Ledge's first exit** | left, s 3,698–3,760: the exit of the first R32 right, out of the cave mouth | At s 3,720 the ground is level for 3 m past the edge, then drops **219 m** within 10 m and 511 m within 25 m. The route's widest excursions are here: in 17 of the 120 measured car-runs (20 races), the car's widest moment was 1.7–1.8 m past the edge at s 3,732–3,748. The outside of a right-hander out of the cave is where cars run wide. | Add a **`snow` wall** (snow-banked stone with marker poles) on the left from 3,698, where the Sky Gate's holo barrier ends, to 3,760. The open edge starts at 3,760. |
| H2 | **The Sky Ledge's rift side** | left, s 3,760–4,042 | 0 m at +3 m, 11–27 m at +10 m, about 510 m at +25 m. The AI's line on the R46–49 left head runs at lat −6.2 to −6.3, **2.1 m from the open edge**. No excursions were measured there. | Keep it open: it is the city's drama. Snow poles with glowing caps every 10 m along the edge (ATMOSPHERE's poles, one instanced draw) mark it at night and in snow. |
| H3 | **The ledge's outer side** | right, s 3,846–4,042 | Past the end of the rock wall: 0 m at +3 m, 11–19 m at +10 m, 40–54 m at +25 m. LAYOUT keeps the physical wall there, but barrier `none` hides it. | Make it a **visible `snow` wall**. An invisible wall over a visible drop reads as a bug. |
| H4 | **The arête** | both sides, s 4,042–4,232 | 0 m at +3 m (a flat shoulder), 7–17 m at +10 m, 36–56 m at +25 m. The Sky Gate lands here at 4,066 with its burst; 9 of the 120 measured car-runs went 0.8–2.0 m onto the shoulder at s 4,046–4,076, all within its 3 m. | Keep it open on both sides. The landing clamp keeps landers inside the corridor. The burst runs straight on: R200 right 14°, R220 left 10°, then the line. |
| H5 | **Landing bursts into braking** | Serac landing (about s 1,574) → R180 right from 1,605, 220 → 172 km/h by 1,654. Snout landing (about 666) → R90 left, 163 → 106 km/h by 760. | A 1.5–2.0 s burst at 60 m/s covers 90–120 m: the whole braking zone. | C5 (section 11): a burst gives no thrust while brake ≥ 0.5. Without it, check impacts above 3 m/s in s 1,574–1,700 and 666–800. If they average more than 1 a race, move the Serac to its earliest legal lip (s 1,460). |
| H6 | **The tarn shore** | circuit, right, s 1,170–1,300 | The water is 0–1 m below the road's edge, with no barrier. No measured car came within 3.7 m of it: the line hugs the left (−3.7 to −6.9 m). | F3 (section 11): with `seaLevel: null`, the tarn needs its own `water` surface at y 112. Splash and respawn as on any coast, and the gate safety net also rescues a diver who touches the bay. |
| H7 | **Refused gates** | Crevasse 1,886–1,946 (left), Sky 3,638–3,698 (left), Tarn 816–876 (right); landing gaps 2,214–2,286, 4,002–4,074, 1,113–1,183 | A refused car meets the solid holo barrier. At the Sky Gate it is also the wall between the kicker band and the drop. | The existing design. `gateAhead` plays 250 m out. The HUD shows "Too slow" or "Bad angle" (C4 fixes a false "Bad angle" at the Tarn). |
| H8 | **Snow** | Yak Bends Drift | grip 0.92 at worst, road dust (`uSnowDust` 0.6) | The AI scales speed by √grip. Solo event, so there are no rivals to slide into. |

**The fall rule (F2).** Today:
- the AI respawns on `stuck > 2.5 || |lat| > halfW + shoulder + 9 || splash || y < −2`;
- **the player has no auto-respawn.**

On Everest `y < −2` is 290 m below the ledge, and the rift's floor is at −220 m. So a player who drives off the ledge
falls for 8 s and is then stranded. For every car:
- **When it fires:** y < road − 12, or airborne with |lat| > halfW + shoulder + 6, for 0.75 s.
- **Then:** a **white** fade (into cloud, not black), and a respawn on the road 3 samples (6 m) behind the last
  on-road sample, at half speed, facing along the road.
- **The AI** uses the same test in place of its `y < −2`.
- It never respawns a car inside a glide shortcut. The ledge is a real road, so a fall there respawns on the ledge.

A fall costs about 4–5 s (estimate): enough to lose any race-4+ race, never enough to strand anyone.

---

## 4. Crowds

Sound spots in `CrowdSite` form. B10 adds automatic spots at the start and finish (size 1), every gate lip (0.8) and
every ramp (0.7), with proximity `smoothstep(220, 30, d) · size`.

```ts
// everest-windhorse: automatic start 36, Moraine 1316, Serac 1484, Crevasse lip 1904, Sky lip 3656, finish 4280
crowds: [{ s: 1124, side: 0, size: 0.8 }],   // the circuit's line stands and the camp wall (shared road, 192 m before the Moraine)
// everest-basecamp: automatic line 0, Snout 600, Tarn lip 834
crowds: [{ s: 150, side: 0, size: 1 }],      // base camp's rails (about 120 people), at circuit s 140–160
```

**The automatic spots already cover the gate crowds:**
- the Crevasse platform, 47 m from its lip;
- the Sky Gate balcony, 39 m;
- the Tarn stand, 29 m.

They also cover the Roof Col platforms (at the finish) and the start's monks and tea-house terrace.

**Two new visual groups** (LANDMARKS builds their stands; check each with `itemClearance`):

| Group | Where | Figures | Stand |
|---|---|---|---|
| Snout Kicker | (99.4, 132.5, −1216.1): 18 m left of circuit s 580, 20 m before the lip, ground 1 m above the road | about 30 | a timber rail 20 m long, banner poles; they watch the pack fly off toward the tarn |
| Serac Kicker | (220.1, 137.6, −1289.4): 24 m right of sprint s 1,450, on the moraine bank; 22.6 m from the circuit's Snout Hairpin entry | about 20 | rails on the moraine; the same group also sees the circuit's hairpin |

**Dress** is LANDMARKS 7.4's: down jackets and knitted hats, monks in maroon at the start. No logos or national flags.

**Cheers** use B10's levels:
- green light 0.8;
- gate launch 0.6;
- big flight 0.7: every Moraine and Serac flight, and every Snout flight except the petrel's and cormorant's;
- the player's clean landing 0.5;
- P1 1.0, and P2 or lower 0.6.

Base camp hears the Double Kicker as two cheers 2.7 s apart.

---

## 5. The signature moment: the Sky Gate

### 5.1 Live races: no cuts

The player steers and can dive in the air, so a live race never cuts away from the chase camera. The contract's glide
framing does the work: it widens the FOV by 9°, and by 4° more when diving.

`frame.ts` puts the summit, for the whole glide (t 0.05–0.75), on chase near and far, with and without boost:
- 78–84 % up the frame;
- 52–53 % across, 4° right of centre;
- 16.0–16.7° up.

So the reveal happens inside the frame the player is already looking at.

Timeline in Windhorse Ascent, at pilot pace:

| Time | s | What happens |
|---|---|---|
| about 92 s | 3,406 | Inside the Blue Cathedral: `gateAhead` ("Wing gate ahead. Fast and straight, and it's yours."). |
| about 92.8 s | 3,438 | The player commits and the gate latches. The kickers start to rise in the left lane of the exit passage, 200 m ahead. |
| 97.4 s | 3,610 | The exit passage: the arch grows to fill the frame. Exposure falls 1.12 → 0.92 over the 18 m fade (ATMOSPHERE). |
| 98.5 s | 3,656 | Launch, 4 m inside the arch. The gate cheer from the balcony (12 spectators, 38.8 m away). The wing unfolds. |
| 98.5–100 s | | The doorway becomes open air: the Cwm's cloud sea 230 m below on the left, the rift under the car, the Rift Bridge and flag lines 60–75 m to the right. Ahead, the summit (846 m of it in view) and the Sky Ring, 3° above the eye line. In golden hour the sun is 9° up on the left over a gold cloud sea. |
| about 101.5 s | | **The Sky Ring.** In the last half-second before it, the summit sits inside its top arc. Chime, +3 m/s, "Through the ring!". |
| 101.5–104.4 s | | **Now dive** for speed: +3 m/s² while diving, up to +8 m/s. Diving before the ring drops the car under it. |
| 104.4 s | 4,066 | Landing on the arête: the burst, with sheer drops either side. |
| 109.3 s | 4,280 | The line on the Roof Col, under prayer flags, the summit 2° right of the road and 18° up. |

**Rejected:** a slow-motion beat at the ring. It takes control away mid-flight, and replays do it better.

### 5.2 Replays (`setPieces`; each is used once per replay, when the leader passes `s`)

Positions are suggestions for the TV planner. `setPieces` itself carries only `s` and `kind`.

| Route | `s` | Kind | Camera | Frame |
|---|---|---|---|---|
| everest-windhorse | 1,290 | `crane` | High over base camp at about (250, 180, −1080), looking north-west along the straight | The pack hitting the Moraine Kicker, the Moraine Ring, and the Serac 1.2 s after landing: the Double Kicker. Tents in the foreground, the summit over the spur. |
| everest-windhorse | 1,886 | `low` | On the crevasse floor under the glide line at (165, 100, −1820), looking up and north | The car crossing a 50 m slot of sky 63–70 m overhead, through the Crevasse Ring, between blue ice walls. The floor is 98 m, flat from z −1,836 to −1,804 (`crevasse.ts`). |
| everest-windhorse | 3,620 | `tunnel` | In the exit passage, 20 m before the mouth, looking out through the arch | The car passes the lens and launches into the light. Inside, the camera is clamped to the shell. |
| everest-windhorse | 3,656 | `glide` | LAYOUT's far-rim spot (200, 296, −3013), looking back at the mouth (bearing 191) | The car bursting out of the glowing arch 140 m away and crossing the rift toward the lens through the Sky Ring. The balcony (194, 298, −2902) is the TV planner's second spot, looking along the glide. |
| everest-basecamp | 330 | `low` | Road level on the Snout Hairpin's inside, about (140, 139, −1320), looking north-west | Cars drifting round the apex, the snout's blue ice cliff behind them. |
| everest-basecamp | 560 | `crane` | Over the S-bend at about (110, 170, −1260), looking south-west | The pack in the air off the Snout Kicker, the tarn and the Lantern ahead. |
| everest-basecamp | 820 | `glide` | Water level in the bay at (−72, 112.6, −960), looking 005 and up | The car leaving the lip 72 m away with the summit above it, then passing overhead through the Tarn Ring. The bay's floor there is 107 m and its water 112 m (`spots2.ts`). |

- The arête and the Roof Col are left to the director's own trackside and glide shots.
- **TV planner blockers:** the Sky Ledge's rock wall (cut up to 44.7 m), the cave's shell, the balcony's deck and the
  crevasse walls.

### 5.3 Trailer shot list (Everest's segment, about 15 s)

| # | Length | Shot | Event and time of day |
|---|---|---|---|
| 1 | 2.0 s | A crane over base camp in blue pre-dawn: tents glowing, the summit's tip pink, the grid lights going green | Base Camp Dawn, 5.9 h |
| 2 | 2.0 s | The Double Kicker from the base-camp rail (218, 132.6, −1120): the pack over the Moraine Ring with the summit 13° to its right, cut to the Serac flight | Windhorse Ascent |
| 3 | 1.5 s | A Stairs hairpin by the chorten at (380, −2095): a car round the apex, the icefall's headlamp chain beyond | Starlight Ascent |
| 4 | 1.5 s | The Blue Cathedral, bumper camera, turquoise ice streaming past, the Cathedral S | the windhorse time trial at noon (F1), or any |
| 5 | 5.0 s | **The Sky Gate**: the `tunnel` camera (the car passes, the arch blazes) → cut on the launch to the far rim (bursting out of the mouth) → cut to the chase camera as the summit fills the Sky Ring | Windhorse Ascent, 18.4 h |
| 6 | 1.5 s | The arête, low from its flank: a car on the knife-edge against a rose sky | Last Light on the Roof |
| 7 | 1.5 s | The Sky Gate from the far rim at night: the mouth pouring turquoise light, the Milky Way over the summit | Starlight Ascent |

Capture with the replay's set pieces and photo-mode positions. No new camera code is needed.

---

## 6. Photo-mode spots

The photo place reads "Windhorse Ascent, Chomolungma" or "Base Camp Circuit, Chomolungma" (framework 1.8). Ground
heights and bearings are from `spots.ts` and `spots2.ts`; camera y is ground + 1.6 m unless given.

| # | Spot (x, y, z) | Look | Best event and moment | In frame |
|---|---|---|---|---|
| 1 | (−15, 106.5, −20), left of the road just past the start | 015 | Windhorse Ascent, the first seconds | The White Chorten's gilt spire on the right, the car, and the summit framed in the spur's saddle. |
| 2 | Behind the Chorten Corner chorten, about (40, 107, −492) | west | Windhorse Ascent | A car turning in under the flag lines, the Yak Bends' pasture beyond. |
| 3 | In the yak pasture, about (150, 110, −655) | toward the nearest bend | Yak Bends Drift | Yaks steaming in the falling snow, a drift through the bends behind them. |
| 4 | Among the tents, about (240, 128, −1000) | west | Base Camp Dawn, at GO | Tents glowing orange in blue light, the grid on the straight, the puja mast's flag lines. |
| 5 | (218, 132.6, −1120), on the base-camp crowd rail | 343, up 7° | Windhorse Ascent, about 35.5 s | The pack mid-flight through the Moraine Ring, 71 m away, and the summit 13° to its right and 12.5° up. |
| 6 | (40, 127.2, −1100), on the moraine below the Snout landing | 016 | Base Camp Dawn, about 21–22 s | A car flying toward the lens off the Snout Kicker, the snout's ice cliff behind on the left, the summit 17° left and 12° up. |
| 7 | (−72, 112.6, −960), at water level in the bay | 005, up 10–25° | Base Camp Dawn, lap 1, 28–31 s | The car leaving the Tarn lip under the summit, then overhead through the Tarn Ring. |
| 8 | (165, 100, −1820), on the crevasse floor | north, up 70° | Windhorse Ascent, about 50 s | A car crossing a slot of sky 63 m up, through the Crevasse Ring. |
| 9 | (−98, 177.6, −1829), on the ladder bridge (L5) | 092 | Windhorse Ascent | Along the crevasse to the car gliding across it 264 m away. |
| 10 | (380, 189.6, −2095), by hairpin 1's chorten | 262 | Starlight Ascent | A car rounding the apex 41 m away (bearing 237), the icefall's headlamp chain beyond (288). |
| 11 | About 40 m before the portal on the road's right | north | the noon time trial (F1), Starlight | The timber frame and butter lamps under the 33 m granite face. |
| 12 | (160, 280, −2700), inside the cave, 11 m left of s 3,480 | 170 | any | A drift through the Cathedral S toward the lens under the stalactites. |
| 13 | (200, 296, −3013), the far rim | 191 | Windhorse Ascent, 98.5 s | The car bursting out of the glowing arch across the rift. |
| 14 | (150, 286, −3140), on the arête's east flank, 8 m below the road | 279, up | Last Light on the Roof | A car on the knife-edge against the sky. |
| 15 | (120, 303.3, −3340), on the col behind the finish | 173 | any finish | The car crossing the line toward the lens, the arête and the cave mouth behind, and the Lantern 6.9 km beyond over the cloud sea (bearing 176). |

---

## 7. AI and difficulty concerns

All measured with `race.ts`: today's AI, rivals at eff 0.935 with `style'` and `airWill` 1, the gates free. Boost,
ramps, rings and `fairTraffic` aren't in today's code, so re-run these on the merged branch.

### 7.1 The gates decide the race

Without gates even the pilot finishes last:

| Run | Pilot | Best rival | Pilot's margin |
|---|---|---|---|
| Sprint, final rules, pilot without gates (`r-chk-wh-final-nog`) | 133.40 s, P6 | Nyx 110.48 s | −20.7 % |
| Circuit, final rules, pilot without gates (`r-chk-bc-min22-nog`) | 208.50 s, P6 | Mags 184.57 s | −13.0 % |

Each gate is worth more than B3's whole margin of about 1.3 %. That is the intended Everest test: fly or lose. But it
only works if rivals fly too.

### 7.2 Today, rivals ahead of the player don't fly

| Run | Who flies | Pilot's margin |
|---|---|---|
| Sprint, today's rules (`r-wh-base`) | the pilot both gates; Nyx the Crevasse only | +11.2 % |
| Circuit, today's rules (`r-bc-base`) | the pilot only | +14.7 % |

**The cause** is `playerBlocks`:
- No rival may raise a gate while the player is within `RIVAL_CLEAR` (320 m) of its lip without having latched it.
- Rivals line up only 80–170 m before the lip, one at a time, with `RIVAL_GATE_GAP` 8 s between them.
- A rival just behind a player who is gliding, or has just launched, still sees the gate as blocked.

**C1:** `playerBlocks` returns false while the player is gliding (`car.glideGate`) and once the player is at the lip
(ahead ≤ 2 m).
- Measured (`r-wh-fixonly`): Nyx flies both sprint gates, and the margin falls to 1.4 %.
- But only Nyx flies, and the circuit is unchanged (`r-bc-fix`: nobody flies the Tarn Gate).

**C2:** in `assignRivalGates`:
- rivals may line up from 25 m before the lip (today 80);
- more than one may queue, 15 m apart;
- the gate re-raises 1.5 s after the last launch. This made no measurable difference against 8 s, so it is optional.

Measured with C1 and C2 on the sprint:

| Seed | Pilot's margin | Rivals that fly |
|---|---|---|
| 7 (`r-lip-windhorse`) | 0.3 % (pilot 109.59 s, Nyx 109.89 s) | 4: Nyx, Celeste, Mags and Dario fly both gates; Rook neither |
| 3 (`r-chk-seeds`) | 1.6 % | all 5 |
| 5 | 1.2 % | 4 |
| 9 | 1.0 % | 4 |

That matches B3's 1.3 %. Madrid's per-gate `rivalClear` is the alternative; either works if rivals fly.

### 7.3 A good player is in the fight, a perfect one wins

The pilot driving at 0.97 pace (`r-chk-wh-p97-log`, with C1 and C2) finishes P3, 0.7 % behind:

| Driver | Time |
|---|---|
| Nyx | 109.73 s |
| Celeste | 110.16 s |
| the pilot at 0.97 | 110.48 s |

Clean flights, the rings and boost on the Pilgrims' Straight make up that gap.

**Nyx and Celeste's petrels are the strongest rivals here.** They gain 0.3 s on the player by T1 after the 480 m
straight (342 km/h profile top speed).

### 7.4 The Tarn Gate's minimum speed

- **The problem.** The lip (s 834) sits in the S-bend's braking zone. The profile there is about 90 km/h, just over
  the default `minSpeed` of 24 m/s (86 km/h). `rivalWants` asks for minSpeed + 2 = 93.6 km/h.
- **The fix.** `minSpeed: 22` (79 km/h) lets rivals commit. With C1 and C2 (`r-lip-basecamp`):

  | Racer | Tarn flights | Time |
  |---|---|---|
  | the pilot | all 3 laps | 181.04 s |
  | Mags | all 3 laps | 184.07 s |
  | Celeste, Rook, Dario | laps 2 and 3 | |
  | Nyx | lap 3 | |

  The margin is 1.6 % on seeds 7 and 3. At 24 m/s it is 1.9 %.

  Non-flyers reach the lip at 74–76 km/h and brake for the bay's head. Flyers reach it at 108 km/h.

### 7.5 More contract points

- **C3:** keep rivals' gates after the player finishes. `assignRivalGates` drops every gate when
  `state !== 'racing'`. In `r-lip-windhorse` Rook reached the Sky Gate 4 s after the player finished and drove the
  ledge: 137.3 s instead of about 125 s. The results order and the replay of the rest of the field suffer.
- **C4:** a per-gate judge distance (`WingGateDef.judge?`, default 70 m; the Tarn Gate 45 m). At s 766, 68 m before
  the Tarn lip, the car is still in the R90 left, so the HUD warns "Bad angle" for a car that will be straight at the
  lip.
- **C5:** a landing burst gives no thrust while brake ≥ 0.5 (H5). Madrid asked for the same.
- **C6:** fair contact on open edges. On `openEdges` spans:
  - contact gives the player no sideways push toward the edge (the contract already removes the yaw kick and
    triples the player's mass);
  - `fairTraffic` keeps 4 m alongside instead of 3.

  A rival must never knock the player off the mountain.
- **C7:** a rival's gate dive starts only after the last ring on its line (t of the ring + 0.05).
  - Rivals always speed-dive from t 0.35 and also "take rings on their line". On Everest every gate ring is at t 0.5.
  - A full dive can put a car up to 6 m under its line by then, past the ring's 4.5 m radius.
  - So today's two rules contradict each other here.

### 7.6 Other checks

- **Rivals never dive on Everest's kickers** (`divecheck.ts`). The contract's rule is to dive when the profile 40 m
  past the landing is more than 10 m/s under the rival's speed:

  | Kicker | Margin | Dives? |
  |---|---|---|
  | Moraine | 4.4 m/s | no |
  | Serac | 4.7 m/s | no |
  | Snout | −8.8 m/s (the road speeds up) | no |

  So the pack lands together, as the Double Kicker wants.
- **Falls.** None in any run: 0 respawns in the 20 sprint and 18 circuit races that logged them, 6 cars each. The
  widest excursions were 1.7–1.8 m past the ledge edge at s 3,732–3,748, now behind the snow wall (H1), and up to
  2.0 m onto the arête's 3 m shoulder.
  - Re-check with the fall rule and boost: fewer than 0.2 falls a race over 10 seeds.
- **Car classes.** In a puffin race with C1 only (`r-wh-fix-puffin`), Mags beats the pilot by 0.37 s.
  - With C2 more D-class rivals will fly, so Everest at the top tier may be unwinnable in D class.
  - The contract's calibration owner should run every class after the merge. B3 has no per-class term to tune.
- **Judges who skip the career** get B3 × `def.pace`: 0.95, 0.97 and 1.00. B5's "Watch a perfect run" after 3
  losses must be wired for all three Everest races and the sunset run.
- **Yak Bends Drift** has no AI. Check that its Gold assumes the bay's head driven, not flown (section 1.1).

---

## 8. The first 30 seconds

The city opens with Base Camp Dawn: in its first 30 s it shows a drift hairpin, a pack flight through a ring, and the
start of a wing glide over turquoise water. Times are from GO, for the A-class pilot (`r-lip-basecamp`).

**Title shot: `title: { side: -1, lookUp: 1.2 }`.** `rig.hero()` stands ahead of the car, here on the road's left
(west), looking back south-south-east. The frame holds:
- the car;
- base camp's tents glowing on the left of the frame, and the crowd wall;
- the Lantern's horn rising out of the cloud sea behind (bearing 170, 3.5 km).

The summit is behind the camera. The countdown then faces it, so the first race shows the city's two heroes in turn.
The look-up of 1.2 m (default 0.7) takes in more of the Lantern.

| Time | s | What happens |
|---|---|---|
| −3.2 to 0 | grid 6–26 m behind the line | The countdown on the base-camp straight. The gantry overhead, its board 8.5 m up (L8) so the summit's window stays open. Tents glowing on the right, the timber stand on the left. The summit's tip pink, 12° up over the spur, the last stars overhead. |
| 0–10.9 s | 0–342 | 342 m between the crowd rails (base camp's 120 people at s 150), 0 → 245 km/h, then hard braking. The Moraine Kicker is not built on this route, so the straight is clear. |
| 10.9 s | 342 | **The Snout Hairpin** at 84 km/h, the first drift zone, with the snout's blue ice cliff ahead-left. The boost bar fills. |
| 15–21 s | 500–600 | Out of the hairpin heading south. The S-bend's first right opens the valley: the tarn, the cloud sea in the valley's mouth, the Lantern on the horizon. |
| 21.1 s | 600 | **The Snout Kicker** at 121 km/h: the pack in the air, Rook and Pia beside you. The Snout Ring at about 22 s, with the new crowd group on the left. |
| about 23 s | 666–680 | Landing and burst. Brake for the R90 left. |
| 27.9 s | 834 | **The Tarn Gate:** off the right-lane kickers at 108 km/h, 180 m south over the bay, the Lantern dead ahead. The Tarn Ring at about 31 s, the landing on the open shore at about 34 s. |

**By 30 s the judge has seen** the summit, prayer flags, base camp, an ice-cliff drift, a pack flight through a ring
and a glide over water. They have also filled and spent boost.

The first flight comes at 21 s, within the contract's 40 s. LAYOUT's flight at 8 s used the circuit's Moraine Kicker,
which fails the "brake in the air" rule.

---

## 9. Performance plan by quality level

**Budgets (framework):**

| Preset | Draw calls | Triangles |
|---|---|---|
| Low | ≤ 160 | at most the baseline + 5 % |
| Medium | ≤ 200 (300–500 k triangles, the owner's target) | at most the baseline + 5 % |
| High | ≤ 240 | at most the baseline + 10 % |
| Ultra | ≤ 290 | at most the baseline + 10 % |

The draw counts include cars and effects.

**What gameplay adds on Medium** (contract A: at most 3 draws):
- one merged mesh for the route's kickers;
- one draw for the route's rings (LANDMARKS 12.3, about 600 triangles each);
- one for the boost flames.

That is under 4 k triangles. The crowd figures are one instanced draw (about 10 k triangles for about 120 figures in
view at base camp).

**Medium, worst views (estimates; measure them):**

| View | Common | Scatter (ATMOSPHERE, measured max) | Kits (LANDMARKS 3.4, without backdrop and plume) | Deck, backdrop, plume | Atmosphere extras | Gameplay + crowds | Draws | Triangles |
|---|---|---|---|---|---|---|---|---|
| Sprint grid, 6 cars, golden | ≈ 86 | ≤ 63 | 7 | 3 | 5 (mist, two spindrift, points, birds) | 3 + 1 | **≈ 168** | ≈ 300–340 k |
| Base Camp Dawn grid (tents, crowds) | ≈ 86 | ≤ 63 (the tent area is kept clear) | 11 | 3 | 6 (+ incense smoke) | 3 + 1 | **≈ 173** | ≈ 300–330 k |
| The Double Kicker (glacier), 6 cars | ≈ 86 | ≤ 50 | 7 | 3 | 5 | 3 + 1 | **≈ 155** | ≈ 290–320 k |
| The Sky Gate glide, the Sky Ring | ≈ 86 | ≤ 35 (rock and snow) | 5 | 3 | 5 | 3 + 1 | **≈ 138** | ≈ 260–300 k |
| Inside the Blue Cathedral | ≈ 70 (no shadow pass) | 0 with F4 | 6 | 0 with F4 | 1 (drips) | 2 | **≈ 80** | ≈ 100–150 k |
| Yak Bends Drift, peak snow, 1 car | ≈ 56 | ≤ 63 | 7 | 3 | 6 (+ snow) | 2 + 0 | **≈ 137** | ≈ 250–290 k |

- "Common" is the baseline's non-scenery part: about 86 draws. That is the Medium audit's 176 race draws on Corniche
  minus about 90 of its scenery. It covers terrain near and far, road and walls, gantries, six cars and their shadow
  pass, sky and HUD.
- Triangles on the grid:

  | Item | Triangles |
  |---|---|
  | terrain | 150 k |
  | cars | 60 k |
  | kits in view | 27–33 k |
  | scatter | ≤ 73 k |
  | backdrop (LANDMARKS' Medium massif) | 4.8 k |
  | particles | 4 k |
  | gameplay and crowds | ≈ 14 k |
  | **total** | **≈ 330 k** |

- Every view stays under 180 draws, leaving 20 or more for post-processing and the unexpected.

**F4: hide the outside inside the cave.** The GPU has no occlusion culling. So inside the Blue Cathedral, the terrain
chunks and scatter of the mountain above are still drawn, though the shell hides them. Proposed:
- `TunnelDef.hideOutside`: while the active camera is inside the shell and more than 100 m from the mouth, hide
  terrain, scatter, deck and backdrop;
- skip the shadow pass while the sun is off (ATMOSPHERE 7.4).

That makes the cave the cheapest view in the city, as LAYOUT expected. Replay and TV cameras outside the shell are
unaffected, because the test is the camera's position.

**Shadows** use the preset's map and extent:

| Preset | Map | Extent |
|---|---|---|
| Low | 1024 | 45 m |
| Medium | 2048 | 60 m |
| High | 2048 | 75 m |
| Ultra | 4096 | 90 m |

- **Casters:** the cars, one or two zones (LANDMARKS 3.2), the instanced kits marked "+ 1 shadow", and 1–3 scatter
  shadow sets.
- **Flying cars:** at golden hour (sun 9° up), a car 10 m up casts its shadow about 60 m away, at the extent's edge.
  At the noon time trial (54°) the shadow lands 7 m away: a free height cue over the Double Kicker.
- **Optional:** in Base Camp Dawn the whole race is in valley shade. While the shade factor at the car is at its
  floor (0.22), the shadow pass can drop to cars only.

| Preset | Draws (worst view) | What changes |
|---|---|---|
| **Low** (≤ 160) | ≈ 125–135 | **Dropped:** scatter density 0.45 to 380 m (23–37 draws); zones LOD0 to 250 m and hidden at 1.0 km; the Low massif (2.3 k); flags within 400 m of a route only, one string in two; prayer wheels static; yaks 12; pinnacles 20 and seracs 30; stalactites 250 and stalagmites 60; no cave light shafts; cloud deck 1 octave; plume 16 × 4; **no** mist, snow, spindrift, birds, smoke, yak breath, avalanche or snow glints; points are headlamps only. Gameplay: crowd figures halved, boost flames at the 0.4 particle scale, rings keep their emissive arcs without bloom, ramps unchanged. **Snow:** without its flakes Yak Bends Drift reads as snowy only through fog, the overcast sky and the road's snow dust, so ATMOSPHERE may keep 400 flakes (1 draw) on Low for that event only. |
| **Medium** (≤ 200) | ≈ 155–173 | As in the table above. |
| **High** (≤ 240) | ≈ 185–200 | SSAO; scatter 1.0 to 850 m (39–75 draws); zones LOD0 to 500 m; the High massif (9.5 k); prayer wheels turning; yaks 24 plus a caravan of 6; stalactites 900; snow 3,000; spindrift 18/60; points 720; birds 32; the distant avalanche on. |
| **Ultra** (≤ 290) | ≈ 205–225 | 4096 map, 90 m; scatter 1.25 to 1,100 m (41–88); zones LOD0 to 700 m; yaks 30 + 6; seracs 80; stalactites 1,200 and stalagmites 160; 6 light shafts; snow 4,500; spindrift 24/80; points 1,126; birds 50; particles × 1.3. |

**Size.** Gameplay adds no files: ramps, rings and flames are procedural, and the radio lines are text unless the voice
pass runs. With LANDMARKS' about 0 MB of assets (70–90 kB of code) and LAYOUT's about 70 kB, Everest keeps the first
frame far under 40 MB.

**Measuring.** Use the Medium audit harness: headless Playwright with `--mute-audio`, reading `renderer.info`. Freeze
the race at:
- the sprint grid;
- the Base Camp Dawn grid;
- the Double Kicker (35.5–38 s);
- the Sky Ring (about 101.5 s);
- the Roof Col finish;
- inside the Cathedral S (check that no shadow pass runs);
- Yak Bends Drift at half distance (peak snow);
- Starlight at the Stairs (headlamps).

---

## 10. Radio (optional text)

Lines offered for whoever writes `cities/everest/radio.ts`. They use B11's scoped groups (`${key}_${scope}`) and only
the voiced speakers.

| Key | Speaker | Line |
|---|---|---|
| `start_everest-basecamp-dawn` | tess | "Sun's still behind the wall. Drift the hairpin, then fly the tarn." |
| `start_everest-ascent` | tess | "Four kilometres of climbing. Save some boost for the ledge." |
| `gateAhead_everest-windhorse` | tess | "Gate ahead. Straight onto the kickers and let the wing take it." (plays for both sprint gates) |
| `glideClean_everest-windhorse` | tess | "Clean flight. Thin air suits you." |
| `glideClean_everest-basecamp` | tess | "Over the water and dry. Nice." |
| `respawn_everest` | tess | "Back on the road. Plenty of mountain left." |
| `win_everest` | tess | "Top of the world. Take a breath, the air's thin up here." |
| `passed_nyx_everest-starlight` | nyx | "Night's my time. Enjoy it while it lasts." |

The wording stays clear of the monastery, monks and anything religious. There are no lines for Rook or Pia
(contract).

---

## 11. Changes proposed to other documents and the contract

**To `LAYOUT.md`:**
1. **Ids:** routes `everest-windhorse` and `everest-basecamp`. Events as in section 1, including the headline's id
   `everest-ascent`.
2. **Ramps in the contract's form** (section 2):

   | Ramp | Change |
   |---|---|
   | Moraine Kicker | sprint s 1,316, unchanged; `style: 'planks'`. It is **dropped from the circuit**: s 192 fails the "brake in the air" rule. |
   | Serac Kicker | moves s 1,540 → **1,484**, at (190.3, 138.4, −1320.2), heading 345 (was 338). s 1,540 fails the same rule. Legal from 1,460 to 1,506. |
   | **Snout Kicker** (new, circuit) | s 600 at (71.6, 130.7, −1209.9), heading 224. |

   LAYOUT's per-ramp sizes and launch speeds go: the contract's defaults apply.
3. **Rings in the contract's form** (section 2.3):
   - the Kicker Ring becomes the **Moraine Ring**, `{ ramp: 0, t: 0.5 }`;
   - the Crevasse Ring is taken up;
   - the **Snout Ring** is added.
4. **Open edges:** the Sky Ledge's left from **3,760** (was 3,656); a **`snow` wall** on the left from 3,698 to 3,760
   (H1); the ledge's right from 3,846 to 4,042 becomes a **visible** `snow` wall (H3). The arête and the tarn shore
   stay open.
5. **Crowds:** the two new groups (section 4) and the two explicit sound spots.
6. **Events:** five instead of six. The Blue Cathedral time attack becomes the windhorse time trial's look (F1).
   Windhorse Ascent and Starlight Ascent take ATMOSPHERE's yaws, +0.31 and −1.53.
7. **The Snout Hairpin chorten** at (147.5, −1374) stands **21.6 m left of the sprint** at s 1,550 (`side.ts`),
   against LAYOUT's own kora rule. It is right of the circuit, 20.9 m at s 422. Two fixes:
   - move it to about (215, −1374), right of both routes: 41.0 m at sprint s 1,524 and 47.9 m at circuit s 384;
   - or replace it with a plain marker cairn without flags.
8. **Checkpoints** (section 2.4): ramp spans count as shortcuts for placement, and near-duplicates are merged.

**To `LANDMARKS.md`:**

9. The Serac Kicker's dress moves to s 1,484 (heading 345).
10. The new **Snout Kicker** dress: a moraine-gravel wedge with a packed-snow top, a timber lip board, snow poles, and
    two banner poles at ±10.5 m.
11. The **Moraine Kicker's deck** comes from the sprint's `RampSite` dress, not the camp zone (section 2.1).
12. Stands for the Snout and Serac crowd groups (section 4).

**To `ATMOSPHERE.md`:**

13. Recipe constants named `DAWN`, `YAK_SNOW`, `GOLD`, `LAST_LIGHT`, `STARLIGHT` and `CATHEDRAL_NOON`, with the
    windhorse time trial on `CATHEDRAL_NOON` (F1).
14. Optionally 400 snowflakes on Low for Yak Bends Drift.
15. Glowing caps on the snow poles along the open edges (H2).

**To the framework (DESIGN.md's owner):**
- **F1.** `RouteDef.ttSweep?`: the time trial's sweep and weather, when it shouldn't copy the first event. Venice
  wants it too.
- **F2.** `RouteDef.openEdges?: { from, to, side: 'left' | 'right' | 'both' }[]`, which removes the physical wall
  there. It comes with the **fall rule for every car** (section 3): y < road − 12 or airborne beyond the corridor
  + 6 m for 0.75 s → a white fade, then a respawn 6 m behind the last road sample. LAYOUT §6.4 asked for both. **P1:**
  without it a player who leaves the ledge is stranded.
- **F3.** With `seaLevel: null`, the tarn's decor water (y 112) still counts as `water` for splash, respawn and the
  gate safety net.
- **F4.** `TunnelDef.hideOutside`: hide terrain, scatter, deck and backdrop while the camera is deep inside the
  shell, and skip the shadow pass with the sun off.

**To the contract** (owner A unless noted):
- **C1.** `playerBlocks` is false while the player glides that gate or is at its lip (7.2).
- **C2.** Rivals line up from 25 m, queue 15 m apart, and the gate re-raises after 1.5 s (7.2). Madrid's
  `rivalClear` is the alternative.
- **C3.** Rivals keep their gates after the player finishes (7.5).
- **C4.** A per-gate `judge` distance (Tarn 45 m) (7.5).
- **C5.** A landing burst gives no thrust while brake ≥ 0.5 (H5, 7.5).
- **C6** (owner B, B4). On open edges the player gets no sideways push toward the edge, and `fairTraffic` keeps 4 m
  alongside (7.5).
- **C7.** Rivals start a gate dive only after the last ring on their line (7.5).

---

## 12. Tests to add (in `cities/everest` or the contract's suites)

**Placement:**
- `validateRamps` and `validateRings` pass for both routes with section 2's data.
- The ring centres match section 2.3 within 0.5 m.
- The kicker of the city's first race lies 150–600 m in (the Snout at 600).

**Career data:**
- `everest-last-light` has `deadline === sweep.to`.
- At `sweep.to` the sun's centre is within 0.3° of the terrain horizon at its bearing, seen from the finish
  (127.7, 300.0, −3281.4).
- Every event id starts with `everest-`, and the cup's `firstEvent` is `everest-basecamp-dawn`.
- Races have 5 rivals and solo events none. Every rival appears at least twice, and all four voiced rivals are in
  `everest-starlight`.

**Layout:**
- No checkpoint inside a ramp flight span, and no two checkpoints within 20 m (if 2.4 is adopted).
- **Kora:** every chorten, mani wall, prayer wheel and the gompa is on the right of every route that passes within
  60 m.

**Headless 6-car runs**, at Normal over 10 seeds on the merged branch:
- falls average fewer than 0.2 a race;
- at least 3 rivals fly each sprint gate (after C1 and C2), and at least 2 fly the Tarn Gate on lap 2;
- impacts above 3 m/s in s 1,574–1,700 (sprint) and 666–800 (circuit) average 1 or fewer;
- the pilot's margin is between 0 and 3 % in the A class;
- also report the D class.

**The browser check** (contract A10): headless, `--mute-audio`, `?test&quality=medium&autopilot=1&event=everest-basecamp-dawn`.
It must show a boost before 10 s and a launch before 40 s, and the Medium draw counts of section 9.
