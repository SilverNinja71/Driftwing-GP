# The bay city (San Francisco): gameplay and cinematics

Gameplay design for the bay city: city id `baycity`, with two routes, `baycity-fogline` (Fogline Run, the sprint) and `baycity-lantern` (Lantern Hill Circuit). It covers:
- the career events;
- the flight line: two wing gates and the Drawbridge Leap on the sprint, the Old Reservoir gate and the Leap on the circuit, one crest on each route, and the rings;
- hazards. Here they are walls, wet grip and fog. There are no open edges;
- crowds;
- the signature moment's cameras: live, replay and trailer;
- photo-mode spots;
- AI and difficulty concerns on this layout;
- the first 30 seconds;
- a performance plan for each quality level.

It follows these documents:
- `LAYOUT.md`: coordinates, names, and `s`, the metres along the road;
- `ATMOSPHERE.md`: sky, weather, sun, the fog bank and cost;
- `LANDMARKS.md`: the bridge, the Victorians and the landmarks;
- the Japan framework (`scratchpad/japan/DESIGN.md`): ids prefixed `baycity-`, one championship, `setPieces` and `sunToward`;
- the gameplay contract (`docs/GAMEPLAY.md` in the repo): boost, flights, `RampSite`, `RingSite`, `CrowdSite`, and the career rules B3 to B6. Its code, `src/world/placements.ts`, is checked at `f6b6ab9`;
- the city build brief (`docs/cities/BUILD-BRIEF.md`).

**The bridge is never named.** That holds here and everywhere this file leads: radio, blurbs, photo names and code. This file calls it "the bridge", and its towers "the north tower" and "the south tower".

Section 11 lists every change this file asks of another document.

**Measured, not guessed.** The numbers come from scratch scripts in `docs/cities/baycity/gp/`. The scripts:
- run on LAYOUT's copy of `Track` (`../scripts/trackBay.ts`), which is today's code plus the two knobs of LAYOUT's request 1, switched by `TrackKnobs`;
- use the contract's own placement code (`placements.contract.ts` matches the repo's `src/world/placements.ts` exactly, checked with `diff`);
- read the repo only, open no browser and play no sound.

Run them from that folder:

```
npx --prefix /home/user/driftwing-gp tsx <file>
```

| Script | Output | What it does |
|---|---|---|
| `check.ts` | `out_check.txt` | LAYOUT's ramps and rings, and each crest on its own, checked with the contract's `validateRamps` and `validateRings` on today's pipeline |
| `placements.knee.ts`, `knee.ts` | `out_knee.txt` | The contract with amendment G-1 (section 2.2), on request 1's pipeline. Also prints the AI speed profile over Fort Hill Steps and the Cable Drop. |
| `placements.knee2.ts`, `knee2.ts` | `out_knee2.txt` | G-1 and G-2: the final set, its resolved ring points, its nominal flights and its flight zones |
| `sun.ts` | `out_sun.txt` | Through the Eye's solve (the hour and `sunYaw` that put the sun in the south tower's oculus), and the sun at every key point of each event |
| `glideroom.ts` | `out_glideroom.txt` | The least clearance under each glide line, across the lean the contract allows |
| `gullyland.ts` | `out_gullyland.txt` | Each gate's touchdown across the landing lane |
| `photo.ts` | `out_photo.txt` | Photo spots: bearings, elevations and distances to landmarks and to the sun |
| `deckprofile.ts` | `out_deckprofile.txt` | The AI speed profile on the north approach, the deck and the Lantern waterfront, and where rule A6 lets rivals boost over both whole routes, with the gates' glides left out |

LAYOUT's own outputs, used as they are:
- `../scripts/out_v8_timeline_rerun.txt`: the test pilot's race timelines;
- `out_simstats.txt`: 8 runs per route and car;
- `out_first30.txt`;
- `out_gate1.txt`;
- `out_landgrades.txt`.

Today's code has no boost, ramp flights or rings; they arrive with the contract's package A. Ramp flights here come from the contract's own `nominalFlight`, `resolveRings` and `rampFlightZones`. LAYOUT's race times were run with no boost, so every target below needs re-timing with `scripts/time-events.ts` once A lands.

---

## 0. Summary

- **Two signatures.**
  - **Above the Fog** is LAYOUT's. It is the north tower's portal, 28.4 s into the sprint: the car runs 52 m above a sea of fog at 173 km/h. Wing gate 1 throws the judge off the headland 6.1 s after the green light, so the first 30 s hold a glide, a ring, a drift that fills the boost bar, and the bridge.
  - **Through the Eye** is new. It is the sunset event, and its deadline is the sun sinking into the south tower's oculus, the round "eye" in its crown. The player watches it from the circuit's start line, 1.7 km away across the marina.
    - The solve puts the sun there at hour **18.750** with `sunYaw` **0.218**.
    - The sky clock follows race time, so bronze, 216 s, is the moment the eye fills with sun.
- **The flight line.**
  - **Fogline Run** has four flights, each with one ring:
    - Headland Gully (gate 1, 6 s in);
    - the Hollow (gate 2);
    - Fort Hill Steps' second crossing (a crest at 2,890);
    - the Drawbridge Leap (a kicker at 3,468).
  - **Lantern Hill Circuit** has three flights, each with one ring:
    - the Drawbridge Leap (a kicker at 340, 12 s into lap 1);
    - the Old Reservoir gate;
    - the Cable Drop's first crossing (a crest at 2,681).
  - **LAYOUT's seven ramps become four.**
    - Crest 2,580 breaks four rules.
    - Crest 2,740 overlaps 2,890.
    - Crest 2,791 makes cars brake in the air: the plaza corner follows it.

    These three stay as bumps the physics still throws cars off. They pay nothing.
  - **The two crests need three changes:** LAYOUT's request 1 (the steeper pipeline) and two small contract amendments, both strictly looser than today's rules.
    - **G-1:** a crest may be a "knee", standing 0.3 m above the chord rather than above both sides.
    - **G-2:** a crest's braking check starts at the crest.
  - **The fallback passes today:** the Leap alone on each route, with rings on the gates and on the Leap.
- **Hazards are walls, not edges.** No edge is open anywhere (LAYOUT's request 7), so a car can only leave the road in the air, and the contract's safety net catches it. Races are lost:
  - in the hairpins at the foot of 9 % legs;
  - at the plaza corner after the Drop;
  - on the wet deck in the squall (grip 0.80);
  - in the dawn fog.
- **The career is the Strait Cup.** It has five events in the tour's shape, with a drift event 2nd and the sunset event 4th:
  1. **Above the Fog:** the golden-hour sprint (LAYOUT's event, unchanged).
  2. **Marine Layer:** a dawn drift event, 2 laps, while the fog lifts.
  3. **Squall Line:** the sprint in a Pacific squall that clears to a rainbow.
  4. **Through the Eye:** the sunset event.
  5. **Lamplighter:** 3 laps from sunset into the lit city, the finale.
- **The AI** (section 7).
  - **Gate 1 decides the sprint.** Under the 8 s gate queue one rival flies it, and the other four lose about 6 s.
  - **The fastest car hits the hairpin walls** in every run unless request 2 lands.
  - **Rivals land in the plaza's braking zone** after the Drop's second crossing. G-3 proposes a fix.
  - **The deck is a boost drag race.** A6 lets rivals boost from s 706 to 1,296, and again down Fort Hill and along the waterfront with what Anchorage Corner put back. On Lantern they boost across the line on laps 2 and 3, into the Leap.
- **Performance** (section 9).
  - **Draw calls on Medium.** The city adds 41 by day (45 at its worst view), 44–48 at dusk and night, and 45–49 in the squall. ATMOSPHERE and LANDMARKS both list the city fabric, and it must be counted once. That comes to about 115–123 in all, against 200.
  - **Triangles.** The city layer adds about 110–125 k at its worst views.
  - **Low drops** the boats, the fog sheets, the sea lions, the leaves, the spray, the parked cars, the ring halos and half the crowds.
- **Deviations from the brief, for the lead to decide.**
  - **The first race's kicker.** Fogline's first legal kicker spot is 710 m into the race, but gate 1 flies at 6.1 s.
  - **The steepest grade.** It is 13.3 % on the sprint and 20 % on the circuit, against the brief's 10 %.

---

## 1. The career: the Strait Cup (`baycity-cup`)

One championship per city, as the framework requires. The bay city is the tour's 6th city.

Japan has four races and the Amazon three. If every city in between also keeps three, the bay city's three races are career races 17, 18 and 19. B3's fixed tier reaches its cap at race 9, so all three run at the cap:
- eff = min(0.935, 0.91 + 0.005 (n − 4)) × {easy 0.97, normal 1, hard 1.02}, which is **0.935 on Normal, 0.907 on Easy and 0.954 on Hard**;
- `airWill 1` on every difficulty, `boostWill 1`, `fair`, and no hold.

Races need P1 to move on. The sunset event needs any medal, and the drift event needs Gold. The cup's first event is `baycity-above-the-fog`; the game's `FIRST_EVENT` stays Japan's.

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather | sunYaw | baseCloud | Rivals | Targets | Reward |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `baycity-above-the-fog` | Above the Fog | sprint | baycity-fogline | 1 | 17.8 → 18.9 | `clear(0.2)` | 0 | 0.2 | mags, nyx, dario, celeste, rook | [0, 0, 0, 70000] | 3,000 |
| 2 | `baycity-marine-layer` | Marine Layer | drift | baycity-lantern | 2 | 6.0 → 6.9 | `MARINE_LAYER` (1.2) | −0.35 | 0.35 | none (solo) | [6000, 12000, 19500, 31500] (placeholder) | 3,500 |
| 3 | `baycity-squall` | Squall Line | sprint | baycity-fogline | 1 | 15.8 → 16.6 | `SQUALL` (1.2) | 0 | 0.3 | dario, celeste, rook, pia, nyx | [0, 0, 0, 73500] (placeholder) | 4,500 |
| 4 | `baycity-through-the-eye` | Through the Eye | sunset | baycity-lantern | 2 | 18.0 → **18.750** (= `deadline`) | `clear(0.15)` | **0.218** (solved, 1.3) | 0.15 | none | [216000, 194500, 180000, 168000] | 6,000 |
| 5 | `baycity-lamplighter` | Lamplighter | circuit | baycity-lantern | 3 | 19.1 → 19.8 | `clear(0.25)` | 0 | 0.25 | nyx, mags, celeste, dario, pia | [0, 0, 0, 253000] | 12,000 |

**Targets.**
- **Races** use `[0, 0, 0, par]`, as the repo's races do. Par is 0.98 × the pilot's time in the Albatross:
  - Above the Fog: 71.6 s;
  - Squall Line: about 75 s. This is a guess: the wet run hasn't been simulated;
  - Lamplighter: about 258 s over 3 laps (88.1 s laps, with a standing start).
- **Sunset.** The repo's `scripts/time-events.ts` times sunset events like time attacks: 1.25, 1.125, 1.04 and 0.97 × the pilot, rounded to 0.5 s.
  - The pilot's 2 laps take 172.95 s, which gives the targets in the table.
  - `deadline === sweep.to` = 18.750, whatever the targets are. `progress01 = time / (targets[0] / 1000)`, so the sky reaches 18.750 exactly at bronze, and `sunsetHit` ends a slower run with no medal.
- **Drift.** These are Tarnside's targets, ×1.5 for two laps of two long zones: a placeholder. Re-time them with a drift pilot, as the Amazon did (`drift.ts`).
- **Re-time every target** with `scripts/time-events.ts` once boost, ramps and the new flight rules land. LAYOUT's sims had none of them.

**Rewards and bonus.** These copy Japan's scale, with a cup bonus of 15,000, as placeholders.

**Cars.** Every car is unlocked by the Amazon's 2nd event (`UNLOCK_ORDER` has seven cars). So the bay city unlocks none, and `unlockCar` never plays here.

**Rivals.** Five of the six in each race:
- Mags, Rook and Pia race twice; Nyx, Dario and Celeste three times.
- The four voiced rivals (Mags, Nyx, Dario and Celeste) are all in the opener and the finale, so their `flight_<rival>` lines can play.
- The squall runs without Mags and keeps Pia, who is the slowest rival (skill 0.76). Wet grip narrows the field's spread, so the race stays close.

**Names.** The ids are ASCII. No event, blurb, radio line or photo name mentions the bridge by any name.

**Blurbs** (player-facing):
1. **Above the Fog:** "Golden hour on the north headland. Jump the gully, slide Fogline Bend to fill your boost, and cross the strait high above the fog. Then down Fort Hill and over the drawbridge to the waterfront."
2. **Marine Layer:** "Dawn, and the fog is still in. No rivals and no clock: every slide through Lagoon Sweep and down the three hairpins of Hydrangea Bends counts double. The fog lifts as you go."
3. **Squall Line:** "A Pacific squall is coming through the strait. It hits on the deck, eases on the bluff and clears for the waterfront. Watch for a rainbow over the bay."
4. **Through the Eye:** "See the south tower out past the marina, and the round eye in its crown? The sun is sinking into it. Finish two laps before it does."
5. **Lamplighter:** "Three laps as the city lights up. The sun sets dead ahead on the waterfront, the lamps come on lap by lap, and the Cable Drop throws you at the bay in the dark."

### 1.1 Why each event is different

1. **Above the Fog** is the showcase. It is golden hour, and the whole race keeps the sun behind or to the right:
   - the glide over Headland Gully;
   - Fogline Bend to fill the bar, then the boost onto the deck;
   - the two portals;
   - Fort Hill's crest and the Leap.

   Five rivals use all of it (section 7). It teaches the city in 72–86 s.
2. **Marine Layer** is technical, solo and slow. It strings together the circuit's two drift zones: Lagoon Sweep's long arc and Hydrangea Bends' three hairpins.
   - The fog lifts with the player's distance. In lap 1 the city fades out at about 700 m; by the end of lap 2 the view is open and the sun is 7–9° up.
   - `wet` 0.25 sets grip to 0.93, so slides come easier.
   - The Leap and the Drop still fly, but here they are scenery between zones.
3. **Squall Line** is Above the Fog's road made into a different race:
   - The rain peaks on the deck (t 0.18–0.5, s 700–1,880), with grip 0.80 and spray.
   - Anchorage Corner becomes a braking test.
   - The lamps come on at four in the afternoon (`lights` 0.51 under `cloud` 0.85).
   - The fog bank lifts. The rain stops on Fort Hill.
   - A rainbow stands over Pelican Island at the finish (ATMOSPHERE 7.3).
4. **Through the Eye** is a race against a landmark. A clock is not shown: the sun sinks toward the south tower's crown, and the player sees its progress at every lap's line (1.3).
5. **Lamplighter** is pack racing over the longest distance.
   - Lap 1: the sun sets dead ahead on the waterfront.
   - Lap 2: dusk.
   - Lap 3: lamplight, the Old Reservoir glide over dark water, and the Cable Drop thrown at the lighthouse's beam.

### 1.2 Weather keys

Both are ATMOSPHERE 6.1's keys, unchanged. Each comment gives the wind to add once Greece's `WeatherKey.wind` hook exists.

```ts
// Marine Layer: now a drift event over 2 laps. The keys run on the player's distance, so the fog lifts by the
// end of lap 2 (ATMOSPHERE wrote "by lap 3" for its 3-lap circuit).
const MARINE_LAYER: WeatherKey[] = [
  { t: 0, wet: 0.25, rain: 0, cloud: 0.5, fog: 0.45 },
  { t: 0.55, wet: 0.15, rain: 0, cloud: 0.3, fog: 0.25 },
  { t: 1, wet: 0.05, rain: 0, cloud: 0.15, fog: 0.1 },
];                                                                   // wind 0.15
// Squall Line: the squall hits on the deck (t 0.18-0.5 is s 700-1,880), eases over the bluff, stops on Fort Hill.
const SQUALL: WeatherKey[] = [
  { t: 0, wet: 0.1, rain: 0.1, cloud: 0.55, fog: 0.1 },
  { t: 0.18, wet: 0.6, rain: 0.6, cloud: 0.85, fog: 0.2 },
  { t: 0.5, wet: 0.7, rain: 0.45, cloud: 0.75, fog: 0.15 },
  { t: 0.72, wet: 0.55, rain: 0.08, cloud: 0.45, fog: 0.05 },
  { t: 1, wet: 0.4, rain: 0.03, cloud: 0.3, fog: 0 },
];                                                                   // wind 0.9 -> 0.5
```

### 1.3 Through the Eye: the deadline is the south tower's oculus

This uses Japan's `sunToward`, as Diamond Takane and the Amazon's Sun in the Crown do. In sunset events the sky's clock runs on race time, so the bronze target, 216 s, is the moment the sun fills the eye.

**The geometry** (`sun.ts`):
- **The target:** the oculus is an 8.6 m ring pierced through the south tower's crown beam (LANDMARKS 3.2: radius 4.3 m, centred 91.4 m up the tower). Its centre is at (−1640, 145.6, −830).
- **The eye:** the chase camera on the circuit's start line, 7 m behind the car and 2.6 m up, at (47, 7.6, −605). The road there heads west (bearing 270°).
- **The line of sight:** the oculus is 1,702 m away, at bearing 277.6° and 4.635° up, so 7.6° right of the road. It subtends 0.29°.
  - The tower's top is about 0.2° above the oculus centre. The crown beam is about 1.04° wide and 0.46° tall from here.
  - The north tower stands 21° further right, 4.1° up.
- **Clearances:** the terrain clears the sight line by at least 3.4 m, 9 m from the eye. Over x −1,300 the ray is about 117 m up, above the fog bank's 42 m top. The marina's masts, the Leap's operator houses and the canal bridge's counterweight are all far below it.
- **From the driver's eye** (40, 6.2, −605) the solve is 18.745 h and 0.220 rad, within 0.3 min and 0.1° of the chase solve. The chase camera is used, because that is what the player sees.

**The solve:**
- The sun's elevation is 0.95 sin(π dayT), where dayT = (h − 6.2)/12.9. It equals 4.635° at **18.750 h**.
- The yaw that turns its azimuth onto 277.6° is **0.218 rad**.
- So `sweep: { from: 18.0, to: 18.750 }`, `deadline: 18.750`, `sunYaw: 0.218`.
- Add a constant `THE_EYE = { hour: 18.750, yaw: 0.218 }` and a test that `sunToward` reproduces it (section 12).

| Moment | Race time | Hour | Sun | Against the oculus |
|---|---|---|---|---|
| Start | 0 s | 18.00 | 267°, 14.4° up | 10.6° left and 9.8° above; 3° left of the road, so dead ahead from the grid |
| Lap 2 begins (pilot) | about 85 s | 18.30 | 271°, 10.6° up | 6.6° left, 6.0° above |
| The pilot finishes | 173 s | 18.60 | 275.5°, 6.6° up | 2.1° left, 2.0° above |
| Gold | 180 s | 18.625 | 275.9°, 6.3° up | 1.7° left, 1.7° above, so about 1.4° clear of the tower's top |
| Silver | 194.5 s | 18.675 | 276.6°, 5.6° up | 1.0° left, 1.0° above. The disc (3° across) now overlaps the crown: the crown's top starts cutting into its lower right. |
| Bronze = the deadline | 216 s | 18.750 | 277.6°, 4.6° up | Centred. The crown beam and the tops of the legs stand black across the disc, with the oculus a pinhole of sun at its centre. |

**What the player sees.**
- The sun sinks diagonally down and to the right, onto the tower.
- Each lap ends on the waterfront heading west, so every crossing of the line shows its progress over the tower.
- Lap 2 also flies the Leap straight at it: the tower is 10° right of the nose at the lip.

**The view itself.**
- **The sun's disc.** It is drawn in the sky (`sky.ts`, `uSunSize` 0.99965: radius 1.52°, **3.0° across**), so the tower in front of it occludes it with no extra code. The disc is ten times the oculus.
- **The finish image.** At bronze the sun's centre sits in the eye: a ring of black steel inside a gold disc, the crown and leg tops silhouetted. The sky moves about 0.067° a second of race clock here.
  - The disc slides over the crown for about 45 s.
  - Its centre crosses the 0.29° oculus in about 4 s.
- **Two things LANDMARKS must keep:**
  - **The oculus open at L1.** L1 drops the oculus's ring, and the hole must stay. At 1.7 km the tower is at L1 on every preset.
  - **A crown that reads at 1.7 km** against a bright sky.
- **The tower is inside every far plane.** It is 1.7 km from the line, inside Low's 2,600 m.

**The finish.** A winner crosses the line 20–40 s before the sun reaches the eye, so the best image comes after the flag.
- **G-4 proposes a finish hold.** The finish camera holds a telephoto on the tower, at fov about 15° from the line's chase eye, while the sky clock eases to `deadline` over about 4 s. Then the results appear.
- **Without G-4**, the image belongs to photo mode (P1 in section 6: the hour slider at 18.75, fov 15) and to the trailer (5.3).

**Glare** (`sun.ts`: the sun 0–16° up and within 25° of the nose). On purpose: the sun is the clock.
- **Lap 1:**
  - the line (3° left of the nose), the Leap (2° left) and the marina (1° left), 14° up;
  - hairpin 1 (1° left), leg 2 (16° left) and hairpin 3 (9° left), 11–12° up;
  - the promenade (1° right), 10.6° up.
- **Lap 2:** the same places, 6.7–10° up.
- **About 25 s of the 85 s lap** has the sun ahead. Nowhere else does the city put the sun in the nose for this long, and only this event does it.

### 1.4 The sun in the other events

| Event | Where the sun is | Glare |
|---|---|---|
| Above the Fog (`sunYaw` 0) | **The grid:** 252°, 17° up, 18° left of the road, backlighting the north tower and the fog. **Gate 1's glide** flies west at it: 18° left of the nose, 16.6° up. **On the deck:** 76° right, raking through the suspenders. **The finish:** behind the car, 3° up, on the eastbound waterfront. | Only at the grid and in the Gully glide, at 16–17° up: on the edge of the glare band |
| Marine Layer (−0.35) | Rises from −2.6° to 9.2°. It is 12–20° off the nose on Ridge Street, Painted Row, hairpin 2 and leg 3 eastbound, 0–8° up. `cloud` 0.5 takes 40 % off it, and the fog more. | Low, soft |
| Squall Line | 31–39° up, behind the squall | None |
| Through the Eye | On purpose (1.3) | About 30 % |
| Lamplighter | Sets dead ahead at the line on lap 1, on the horizon in the haze. On lap 3 it is 6–9° below the horizon (dusk). | Lap 1's waterfront only |

### 1.5 Time trials (B6)

`ttEvent` copies each route's first non-sunset event, with 2 laps on circuits, in the starter Albatross. Its targets are `[1.25, 1.125, 1.04, 0.97] × pilotMs`, rounded to 0.5 s.

| Time trial | Laps | Look | Pilot | Targets (expected; `scripts/tt-targets.ts` generates them) |
|---|---|---|---|---|
| `baycity-fogline-tt` | 1 | Above the Fog (17.8 → 18.9 h) | 71.6 s | [89500, 80500, 74500, 69500] |
| `baycity-lantern-tt` | 2 | **Proposed: Noon** (12.4 → 12.9 h, `clear(0.15)`) through a per-route `ttSweep`. Without it, Marine Layer's foggy dawn on damp roads. | about 173 s (dry) | [216000, 194500, 180000, 168000] (dry) |

- **Why `ttSweep`.** B6's rule would hand the circuit's trial Marine Layer's look: `wet` 0.25 and fog that hides the city.
  - A trial wants clear, neutral light: ATMOSPHERE's Noon, with crisp light, the fog offshore and whitecaps in the strait.
  - Everest (F1) and New York (C6, as `ttLook`) asked for the same field. The lead should pick one name.
- **If it is refused,** time the Lantern trial in Marine Layer's weather. Grip 0.93 slows the pilot, so the dry targets above would be too hard.

---

## 2. The flight line: wing gates, ramps and rings

### 2.1 Placements (route data, in the contract's forms)

The gates are LAYOUT's, unchanged.

**Fogline Run:**
- Gate 1, **Headland Gully:** lip 112, landing 444, span 227 m, apex 10.4 m, `minSpeed: 18`.
- Gate 2, **the Hollow:** lip 2,212, landing 2,544, span 227 m, apex 7.3 m.

**Lantern Hill Circuit:** **the Old Reservoir** gate: lip 1,484, landing 1,815, span 225 m, apex 6.1 m.

**The final set.** It needs request 1, G-1, and on the circuit G-2 too:

```ts
// Fogline Run (race s 36 -> 3,726)
ramps: [
  { s: 2890, kind: 'crest' },                                    // Fort Hill Steps' second crossing: knee crest, 12-13 % fall after
  { s: 3468, kind: 'kicker', len: 11, h: 1.7, style: 'plate' },  // the Drawbridge Leap: both bascule leaves, full width
],
rings: [
  { gate: 0, t: 0.5 },   // Gully ring    (-1305.6, 108.6, -1937.7), yaw -91 deg: 55 m above the gully floor
  { gate: 1, t: 0.5 },   // Hollow ring   (-1324.7,  56.8,  -502.3), yaw  89 deg: just above the fog's 42 m top
  { ramp: 0, t: 0.5 },   // Fort Hill ring (-840.0,  22.9,  -581.6), yaw 104 deg
  { ramp: 1, t: 0.5 },   // Leap ring      (-264.6,  14.4,  -605.0), yaw  90 deg
],

// Lantern Hill Circuit (lap 3,213 m)
ramps: [
  { s: 340, kind: 'kicker', len: 11, h: 1.7, style: 'plate' },   // the Drawbridge Leap, westbound
  { s: 2681, kind: 'crest' },                                    // the Cable Drop's first crossing
],
rings: [
  { gate: 0, t: 0.5 },   // Reservoir ring (-190.6, 64.8, -77.7), yaw 91 deg
  { ramp: 0, t: 0.5 },   // Leap ring      (-335.1, 14.3, -605.0), yaw -90 deg
  { ramp: 1, t: 0.5 },   // Drop ring      (300.0, 45.5, -342.1), yaw 180 deg: Pelican Island dead ahead
],
```

**Nominal flights and flight zones** (`nominalFlight` and `rampFlightZones`: 70 m at 35 m/s, apex 8.4 m):

| Route | Ramp | Take-off → touchdown | Flight zone (s, top 12 m) |
|---|---|---|---|
| Fogline | crest 2,890 | (−873.9, 18.7, −572.9) → (−806.1, 10.3, −590.3) | 2,850–3,015 |
| Fogline | the Leap, 3,468 | (−299.6, 6.5, −605.0) → (−229.6, 5.3, −605.0) | 3,453–3,573 |
| Lantern | the Leap, 340 | (−300.1, 6.5, −605.0) → (−370.1, 5.3, −605.0) | 325–445 |
| Lantern | crest 2,681 | (300.0, 43.7, −307.1) → (300.0, 30.5, −377.1) | 2,641–2,806 |

**The fallback.** It passes today's contract on today's pipeline (`out_check.txt`: "the Leap alone: ramps ok, rings ok"):

```ts
// Fogline Run
ramps: [{ s: 3468, kind: 'kicker', len: 11, h: 1.7, style: 'plate' }],
rings: [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }],
// Lantern Hill Circuit
ramps: [{ s: 340, kind: 'kicker', len: 11, h: 1.7, style: 'plate' }],
rings: [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }],
```

**What changes from LAYOUT:**
- **Ramps.** Seven become four. The dropped crests stay in the road: physics still throws cars off them. They aren't listed, so they pay no landing boost, get no ring and play no `rampAhead`.
- **The Leap** is written in the contract's form. The kicker has no `w`, so it spans the asphalt, as both bascule leaves do. It uses `len: 11` and `h: 1.7`; rule 9's 2h/len is 0.31, within the 0.35 limit. `style: 'plate'` is the brief's style for the bay city.
- **Rings:**
  - **The gates' rings** are LAYOUT's points exactly. Its `{x, y, z}` resolve the same as `{gate, t: 0.5}`.
  - **The Leap's rings** move to the middle of the contract's flight. LAYOUT's points sit at its ends:
    - Fogline's (x −224.6, 11.2) is 5 m past the nominal touchdown and 6 m above the road;
    - Lantern's (x −370.1, 11.2) is right over it.

    Only an unusually long flight would reach either.
  - **The radius** is the default 4.5 m (LAYOUT used 4 and 3.5). Every ring's bottom stays at least 3.9 m above the road beneath it.
- **Counts:** 2 ramps per route, as the brief asks, with one kicker on each. Rings: 4 on the sprint and 3 on the circuit, one per flight.

### 2.2 Validation (the contract's rules)

| Case | Today's contract and pipeline | With request 1 + G-1 | + G-2 |
|---|---|---|---|
| LAYOUT's set (sprint: 3 crests and the Leap) | **fails:** crests 2,740 and 2,890 "throw cars only above 50 / 47 m/s (needs 45)" and are "not the top of a hump"; 2,740 and 2,890 overlap | fails (they overlap) | fails |
| LAYOUT's set (circuit: the Leap and 2 crests) | **fails:** both crests are flat at 13 % ("throws only above 8,866 m/s"), and "would have to brake in the air"; 2,681 and 2,791 overlap | fails | fails (2,791) |
| The Leap alone, either route | **ok** | ok | ok |
| Sprint: crest 2,890 and the Leap | fails | **ok** | ok |
| Sprint: crest 2,740 and the Leap | fails | ok (the alternative) | ok |
| Circuit: the Leap and crest 2,681 | fails | fails: "a car arriving at 37 m/s would have to brake in the air" | **ok** |
| Circuit: the Leap and crest 2,791 | fails | fails | **fails:** "52 m/s … brake in the air" (true: the plaza) |
| Sprint: crest 2,580 | fails four rules: it turns 0.25 rad under the flight, it is within 60 m of gate 2's landing, it is too round (throws only above 33 m/s on request 1's pipeline; needs 29), and it fails the old hump rule | still fails three | still fails three |

**Why the crests need G-1.** Fort Hill Steps' crossings and the Drop's are "knees": a flat cross street followed by a 12–20 % fall. Rule 10b asks a crest to stand 0.3 m above the road 20 m *before* it, which a knee can't do, since the road before it is level or rising. G-1 asks instead for 0.3 m above the chord between the road 20 m before and 20 m after:

```ts
// placements.ts, rule 10b, today:
if (track.y[at(r.s)] < Math.max(track.y[at(r.s - 20)], track.y[at(r.s + 20)]) + 0.3) out.push('not the top of a hump (0.3 m above the road 20 m either side)');
// G-1:
if (track.y[at(r.s)] < (track.y[at(r.s - 20)] + track.y[at(r.s + 20)]) / 2 + 0.3) out.push('not the top of a hump (0.3 m above the chord 20 m either side)');
```

- **It is strictly looser,** because the mean of two numbers is at most their maximum. Every route that passes today still passes.
- **Rule 10a still demands a sharp top:** lift-off speed ≤ min(45, v0 − 8). A plain slope still fails.
- **The message keeps "not the top of a hump"**, so `tests/contract.test.ts`'s regex (a point 300 m past its hump) still matches.

**Why the Drop's crest needs G-2.** Rule 4 checks speed from `launchSpan.from` onward, which is 25 m *before* a crest. There, the Drop's profile is still rising out of the turn: 30 m/s at 2,656 against 37 m/s at the crest. So rule 4 reads acceleration as braking. G-2 starts a crest's check at the crest, as a kicker's already starts at its lip:

```ts
// placements.ts, rule 4, today:
if (each(l.from, l.to + 110, (i) => track.speed[i] < v0 - 2)) out.push(...);
// G-2:
if (each(r.kind === 'crest' ? r.s : l.from, l.to + 110, (i) => track.speed[i] < v0 - 2)) out.push(...);
```

G-2 is also strictly looser. Crest 2,791 still fails it, correctly: the profile falls from 190 km/h at 2,820 to 107 km/h at 2,920, and cars are in the air until 2,841–2,859 (section 7.4).

**Where a kicker fits** (`rampSpots`):
- Fogline: lips at 746–1,770, 2,620–2,962 and 2,980–3,476;
- Lantern: lips at 150–440, 746–880, 1,891–1,989 and 2,601–2,751.

Only the Leap's two sites carry a believable kicker. The others are the bridge deck, Lagoon Rise, Painted Row's head and the Drop itself, where a built ramp would be a prop, not a place.

### 2.3 What each flight shows

Race times are the test pilot in the Puffin (LAYOUT's timeline). The Albatross is about 16 % quicker over a whole race.

| Flight | When | What the player sees | Ring |
|---|---|---|---|
| **Headland Gully** (gate 1, Fogline 112 → 444) | 6.1–13.1 s, 116 km/h | West across the gully with 55 m of air under the car. Ahead are the Pacific and the low sun (16.6° up, 18° left). The north tower rises out of the fog 45–60° to the left; it is in frame with the proposed camera `look` (5.1). The strait's fog bank lies below and to the left. Touchdown is on the headland road, with the tower 62° left and 8° up. | The Gully ring, 9.5 s in: the city's first |
| **The Hollow** (gate 2, 2,212 → 2,544) | 54.3–61.0 s, 121 km/h | East across a wooded ravine 44 m deep, just over the fog's top, with wisps in the ravine. The bridge is behind. Ahead is the city: Fort Hill's rows and the waterfront. Touchdown is on the bluff road at Fort Hill Steps' head. | The Hollow ring, 56.8 m up: the fog's top is 42 m |
| **Fort Hill's crest** (2,890) | 69.4 s, 178 km/h | Off the second crossing, heading east-south-east down the 12–13 % fall. Lantern Hill's lantern is 11° right (1.3 km), the clock pier's campanile 19° left (1.0 km), and Pelican Island's lighthouse 53° left over the bay. LAYOUT measured 44 m flights in the Puffin and 82 m in the Albatross. | The Fort Hill ring |
| **The Drawbridge Leap** (Fogline 3,468) | 80.7 s, 191 km/h | Up the raised leaves over the ferry slip, eastbound. The campanile is dead ahead, 410 m away and 8° up. The finish promenade and its crowd are beyond, and the slip's water flashes under the car. The road beyond is level and straight to the line. | The Leap ring |
| **The Drawbridge Leap** (Lantern 340, westbound) | 11.9 s, 161 km/h | The same leaves, the other way. The marina, the strait, and the bridge's south tower are 10° right and 5.7° up. In Through the Eye the sun is in the nose. All six cars come together on lap 1 (7.5). | The Leap ring |
| **The Old Reservoir** (gate, 1,484 → 1,815) | 41.1–47.8 s, 121–126 km/h | East over the reservoir's still water and its brick parapet, with the lawn crowd by the gatehouse. Touchdown is at the head of Painted Row. In Lamplighter's lap 3 it is a glide over dark water toward lit windows. | The Reservoir ring |
| **The Cable Drop** (crest 2,681) | 82.1 s, 111 km/h | North down x = 300, off the first crossing, with cable-car rails underfoot. Pelican Island's lighthouse is dead ahead (3° left), 1.2 km away and level with the eye. The campanile is 26° left, and the north tower far off to the left. At night the lighthouse beam sweeps across the windscreen. | The Drop ring |

### 2.4 Overhead things, and rule (e)

The contract's 11.4 keeps overhead things out of flight zones, or 16 m above the road in them. Landmarks over 10 m tall keep 20 m from glide lines and flight zones.

- **The bridge's portals and cables** are outside every flight zone. The deck has no ramp.
- **The canal bridge's counterweight** (8.1 m) and the anchorages' gates are outside every flight zone.
- **Trolley wires** (Ultra only) hang over non-race streets only (LANDMARKS 6.3).
- **Lamp zones.** Two of LAYOUT's lamp zones cross the new flight zones:
  - Fogline's 2,559–3,056 crosses 2,850–3,015;
  - Lantern's 2,590–3,213 crosses 2,641–2,806.

  LANDMARKS already puts every post outside the corridor + 4 m. The only ask: **no lamp arm reaches over the road in those spans**. Use the wall-mounted "street" head, or turn the arm away. The Drop needs its lamps for Lamplighter, so splitting the zones would be the wrong fix.
- **Rule (e) and the houses.** Fort Hill's rows and the Drop's lots stand 16 m from the centreline within 60 m of each crest (LANDMARKS 4.3 and 4.4), and 12.35–15.2 m elsewhere. So houses taller than 10 m stand within 20 m of the ramp flights over Fogline 2,890–2,980 and Lantern 2,681–2,771. Two fixes:
  - **Proposed for the contract:** for ramps, the flight zone is the road corridor + 4 m.
    - The contract's ramp corridor (|lat| ≤ max(1.5, halfW − 2.6)) keeps the car's wingtips over the asphalt.
    - Check-world's corridor + 4 m clearance already keeps 4 m from them.
    - The 20 m rule exists for gate glides, where a 6 m lean puts a wingtip 8.6 m from the line.
  - **Fallback:** LANDMARKS sets houses taller than 10 m back to 20 m over each flight zone's span, or keeps them under 10 m there.

### 2.5 Checkpoints and respawns near the flights

- Gate landings respawn as the contract says: a car rescued from a glide goes to the gate's landing.
- Nothing in this city respawns inside a gate shortcut. Each gate's road round (332 m) is walled and continuous.

---

## 3. Hazards

### 3.1 No open edges

Every barrier zone keeps its collision wall, including LAYOUT's `none` zones:
- the sprint's finish promenade and run-off, 3,492–4,157;
- the circuit's Ridge Street past Painted Row, 1,791–2,192;
- the circuit's plaza and promenade, 2,918–3,222.

These have kerbs, bollards and crowds instead of rails, but the wall stays (LAYOUT's request 7, which is how the game already works). The deck has its railing. The Drop has striped concrete race blocks. The Leap's slip is a dressed span over a continuous road surface: a car that misses the kicker drives across it.

**So nobody falls off this city.** The Amazon's open-edge fixes (its C1 to C3) aren't needed here.

### 3.2 Leaving the road in the air

**Gates.** The contract lets a gliding car lean 6 m off the line, narrowing from t 0.8 to the landing lane. Dives start at t ≥ 0.35 with a 3 m floor.

Least clearance under the line, within that lean (`glideroom.ts`):

| Gate | t 0.15–0.35 | t 0.35–0.6 | t 0.6–0.8 | t 0.8–0.98 |
|---|---|---|---|---|
| Headland Gully | 1.6 m (6 m left, grass) | 20 m | 3.8 m | 0.2–0.4 m over asphalt |
| The Hollow | 2.0 m | 14 m | 3.0 m | 0.2–0.4 m over asphalt |
| The Old Reservoir | 2.5 m | 3.7 m | 2.2 m | 0.2–0.4 m over asphalt |

- **The net.** Water at any time, or off-road ground before t 0.6, rescues the car to the gate's landing. The Old Reservoir is a `pond`, so a car that touches it is rescued, not drowned.
- **The touchdowns** (`gullyland.ts`) all fall on asphalt across the landing lane from t 0.9 on, with the line 1.2° off the road's heading.
- **The thin spots** are at the edges of t 0.15–0.35, where dives aren't yet allowed, so the risk is low. Endorse LAYOUT's risk 9 fallback: if the art adds ground cover there, lower the land by 1 m along the ground track. Add a test (section 12).

**Ramps.** The ramp corridor keeps a flying car over the asphalt, and every flight lands on its own road. The unlisted crests (2,580, 2,740 and 2,791) throw cars 12–68 m. All of them land on the next block of the same straight, between walls (LAYOUT's risk 2: no wall hits on the Drop).

### 3.3 Where races are lost

| Where | Why | Section |
|---|---|---|
| Hydrangea Bends' three hairpins (R 17.9 m, Lantern 2,295, 2,425, 2,545) | Each sits at the foot of a 57 m leg falling 8.6 %. The fastest car arrives too fast; the player in a quick car can too. | 7.3 |
| The plaza corner (Lantern 2,918) | Crest 2,791 throws cars to 2,841–2,859, but braking starts about 2,820 | 7.4 |
| Anchorage Corner and the deck in the squall | Grip 0.80, spray, the lamps lit at four in the afternoon | 7.6 |
| Marine Layer's lap 1 | The fog closes the view to about 700 m, and the hairpins come out of it | 1.1 |
| Lamplighter's reservoir loop | No lamp zone from 1,460 to 1,830, so the gate's run-up is dark on lap 3. It is the only dark stretch. | — |
| The Leap on lap 1 | Six cars at 161 km/h onto one kicker | 7.5 |

### 3.4 The gate refusing you

Gate 1's lip is 98 m from the back of the grid. With the default 24 m/s it shut with "Too slow" from 3.5 to 4.6 s in every run (LAYOUT's `gate1.ts`). LAYOUT's `minSpeed: 18` keeps it open from the green light. **Endorse LAYOUT's request 12: the new launch rules must keep `minSpeed`.** Without it, the judge's first message would be a refusal.

---

## 4. Crowds

**Automatic:** the start, the finish, every gate lip and every ramp (the contract's spots).

**Added** (`crowds`, outside the corridor + 4 m and at least 8.6 m from glide lines; positions from LAYOUT's site table):

```ts
// Fogline Run
crowds: [
  { s: 2040, side: 1 },               // Anchorage Corner: the outside of the drift corner, under the south anchorage
  { s: 2545, side: 1, size: 0.8 },    // the Hollow's landing: LAYOUT's bank group
  { s: 2700, side: -1 },              // Fort Hill Steps: the first crossing, on the steps by the rows
  { s: 3180, side: -1, size: 0.8 },   // the marina seawall
  // optional: { s: 790, side: 1 },   // the north vista: Fogline Bend's exit, both towers ahead
],
// Lantern Hill Circuit
crowds: [
  { s: 1160, side: 1, size: 1.2 },    // Lagoon Sweep: the park's lawn on the outside of the arc
  { s: 1910, side: 1, size: 1.5 },    // Painted Row Park (the park is on the right; Painted Row is on the left)
  { s: 2200, side: 1, size: 1.5 },    // the lantern garden at the top of Hydrangea Bends
  { s: 2791, side: 0 },               // the Drop's second crossing, both corners
  { s: 2960, side: 1, size: 2 },      // the plaza by the turntable
  { x: -195, z: -33, size: 2 },       // the Old Reservoir's lawn, by the gatehouse
  // optional: { s: 820, side: -1 }, the Rotunda's steps; { s: 2480, side: -1 }, the stairs beside the Bends
],
```

- **Why these.** Each stands where the camera already points, and where a real crowd would gather: the drift corners, a landing, the crooked street's top, the cable-car turntable and the plaza.
- **LAYOUT's visible groups.** Each is a group of drawn figures:

  | Group | Figures |
  |---|---|
  | The viewpoint | 120 |
  | The finish promenade | 200 |
  | Headland Gully | 60 |
  | The Hollow | 50 |
  | The Old Reservoir | 80 |
  | The Leap | 120 |

  The entries above add about 15–40 figures per `size` unit.
- **The renderer.** The groups need the drawn crowd, Greece's R3 (the contract's crowd spots are sound and data):
  - one `InstancedMesh` of about 40 triangles a figure, in the bay palette (coats, scarves and hats in muted colours, no lettering);
  - 1 draw, plus 1 shadow draw on High and Ultra.
- **The sound.** The crowd's loudness never passes 1 (`CrowdSite`), so the promenade's 200 and the plaza's size 2 can't stack.

---

## 5. The signature moment: Above the Fog

### 5.1 Live races: no cuts

The player keeps control. The chase camera's glide mode does the work: distance ×1.75, +1.6 m, fov +9°.

| Race time | Road | What happens |
|---|---|---|
| 0–6.1 s | 14 → 112 | Down the headland at 7–9 %. The start line names the gate (section 10): `gateAhead` would fire at the green light, and the busy radio swallows it. |
| 6.1 s | 112 | Off gate 1's lip at 116 km/h, with the `launch` line the first time. |
| 6.8 → 10.4 s | t 0.1 → 0.6 | **Proposed `look: { yaw: −0.26, from: 0.1, to: 0.6 }` on gate 1** (the Amazon's C6; negative means left). The camera eases 15° left and back. The north tower, 45–60° left of the nose during the glide, comes to 30–45° left: inside the ±46° frame, with the sun high in the middle of it. |
| 9.5 s | t 0.5 | The Gully ring. |
| 13.1 s | 444 | Touchdown: `landPerfect` or `glideClean`, and the burst. |
| 16.2–22 s | 545–745 | Fogline Bend fills the bar. `boostFull_baycity-fogline` plays if it fills: "Save it for the deck." |
| 22 s | 745 | Both towers dead ahead. |
| 24.7 s | 857 | Onto the deck at 158 km/h: the boost. |
| **28.4 s** | **1,027** | **Through the north portal**: the legs 17 m either side, the portal beam 22 m overhead, the fog below the railings. |
| 35.3 s | 1,377 | Mid-span: the main cable comes down to 12 m above the deck. |
| 41.8 s | 1,727 | The south portal. |

### 5.2 Replays (`setPieces`, each used once per replay when the leader passes `s`)

**Fogline Run** (LAYOUT's, with sides):

| s | Kind | Shot |
|---|---|---|
| 112 | glide, **`side: 1`** (proposed C6) | `glideSide` from the gully's north side, looking south. The car crosses the frame with the north tower and the fog behind it, backlit gold. Then `glideFront`, looking back at the car with the headland's crowd behind. |
| 1,027 | tunnel | Looking back through the north portal as the leader bursts through it, with the fog below and the cables sweeping up. |
| 1,377 | crane | Over mid-span: the cable's low point, the suspenders flicking past, and the fog and Pelican Island below. |
| 2,212 | glide, **`side: 1`** | Across the Hollow from its south side, looking north: the car over the ravine's wisps, with the bridge's south tower behind it. |
| 3,468 | low | Water level in the ferry slip, the leaves overhead: the car leaps over the camera. |
| 2,890 (optional) | low | Only if set pieces fire per entry, not per kind. Otherwise this second `low` never fires; see the test in section 12. |

**Lantern Hill Circuit:**

| s | Kind | Shot |
|---|---|---|
| 340 | low | The slip at water level, westbound: the pack leaps at the camera with the south tower beyond. |
| 1,484 | glide, `side: 1` | Over the reservoir from its south rim: the car with Painted Row's roofs behind it. |
| 2,290 | crane | High over Hydrangea Bends: the three hairpins, the flower beds, and the car sliding down. |
| **2,681** | **`tunnel` (changed from `low`)** | A camera on the Drop below the crossing, looking back up: the car comes over the crest at it, Lantern Hill's lantern behind. |

- **Why change 2,681 to `tunnel`.** LAYOUT's `low` at 2,681 would be the circuit's second `low`. The Amazon read "each one once" as once per kind, so it would never fire. `tunnel` is the circuit's unused kind, and Japan's `tunnel` is the same idea: a fixed camera ahead, looking back down the road.
- **The framework's wording**, "uses each one once per replay", can mean per entry or per kind. Pin it with a test (section 12).

### 5.3 Trailer shot list (the bay city's segment, about 16 s)

| # | Length | Shot | Event and time |
|---|---|---|---|
| 1 | 2.0 s | A helicopter shot: the two towers rising out of the fog bank, the sun low behind the north tower | Above the Fog, 17.9 h |
| 2 | 1.5 s | `glideSide` over Headland Gully: the car crossing the frame through the Gully ring | Above the Fog |
| 3 | 2.0 s | The tunnel camera through the north portal as the pack bursts through | Above the Fog |
| 4 | 1.5 s | The crane at mid-span: the cable sweeping down to the deck | Above the Fog |
| 5 | 1.5 s | Fort Hill's crest in the squall: a car off the crossing through the ring, spray off its tyres | Squall Line, 16.4 h |
| 6 | 1.5 s | The low camera in the slip: the Leap overhead | Above the Fog, 18.85 h |
| 7 | 2.0 s | A bumper camera at the top of the Cable Drop: the street falls away, Pelican Island's lighthouse dead ahead, the beam sweeping | Lamplighter, lap 3 |
| 8 | 1.5 s | The crane over Hydrangea Bends at dusk, globe lamps lit | Lamplighter, lap 2 |
| 9 | 2.0 s | A telephoto from the circuit's line: the sun sinking into the south tower's eye | Through the Eye, 18.70 → 18.75 h |
| 10 | 1.0 s | The rainbow over Pelican Island as the squall clears at the finish | Squall Line, 16.6 h |

---

## 6. Photo-mode spots

The camera stays within 40 m of the car. Fov is 15–100°, with the hour slider. Photo names use the place, "Lantern Hill & the Strait", never the bridge. Bearings are compass bearings; "rel" is relative to the camera's facing, positive to the right (`photo.ts`).

| # | Spot | Camera (x, y, z) | Facing | What it holds | Best |
|---|---|---|---|---|---|
| P1 | **The Eye**, the circuit's line | (47, 7.6, −605), the car on the line | 277.6° | The oculus at rel 0, 4.6° up, 1.7 km away; the north tower at rel +21; at 18.75 h the sun is in the oculus. Fov 15. | Through the Eye, 18.75 h |
| P2 | The headland viewpoint terrace | (−1100, 119.8, −1959), 20 m from the grid | 235° | The north tower at rel −3 (690 m); the south tower at rel −29; the Brick Fort below; the sun 17° up at rel +17 | Above the Fog, 17.8 h |
| P3 | Paused at the Gully ring | (−1281, 104, −1963), 35 m from the car | 220° | The car 4° right; the north tower at rel 0, 4.9° up, rising from the fog; the sun at rel +33 | Above the Fog, 17.85 h |
| P4 | The north portal, on the deck | (−1646, 55.3, −1560) | 180° | The car entering the portal; the south tower framed in it (rel 0, 7.6° up, 730 m); the portal beam overhead; the sun at rel +76 | Above the Fog, 18.1 h |
| P5 | Mid-span, under the cable | (−1652, 57.4, −1200) | 160° | The cable's low point 23 m away, at rel −11 and 24° up; the south tower at rel +18, 14° up; the sun behind and to the right | Above the Fog, 18.1 h |
| P6 | Anchorage Corner, looking back | (−1600, 50.7, −590), 37 m from the road | 330° | The south tower at rel +21, 22.6° up; the north tower at rel +28; the Brick Fort below; the drifting car | Above the Fog, 18.3 h |
| P7 | Fort Hill's bottom crossing | (−845, 14.1, −590) | 300° | A car off the crest toward the camera; the south tower over the hill at rel −13, 9.4° up; the sun 6.6° up at rel −37 | Above the Fog, 18.6 h |
| P8 | The Leap, from the operator house | (−282, 8, −622), 17 m from the road | 150° | The car over the slip with the city behind it; the campanile at rel −65 | Above the Fog, 18.85 h (the sun behind) |
| P9 | Painted Row, from over the park (the postcard) | (30, 88, −52) | 0° | The lighthouse at rel +8, over roofs 8.6–12° below; the towers at 295° and 312°, left of the frame (turn 30° left to hold them) | The noon trial, or Through the Eye's lap 1 |
| P10 | Hydrangea Bends, from the lantern garden | (300, 94.3, −60) | 0° | The lighthouse at rel −2; the campanile at rel −16; the Tower Hill lookout at rel +52; the dawn sun at rel +76 | Marine Layer, 6.6 h |
| P11 | The Cable Drop's first crossing | (306, 44.6, −298) | 0° | The lighthouse at rel −3, 0.7° up; the campanile at rel −26; the north tower at rel −58 | Lamplighter |
| P12 | By the turntable, looking up the Drop | (285, 6.5, −615) | 178° | Lantern Hill's lantern at rel +1, 9.2° up; the Twin Summits mast at rel +20 | Lamplighter, 19.6 h |
| P13 | The Rotunda at dawn | (−666, 15, −455) | 76° | The dome at rel 0, 30° up; the sun at rel −3, 2.7° up: a silhouette | Marine Layer, 6.4 h |
| P14 | Under the deck at the Brick Fort | about (−1622, 22, −748), 37.5 m below and beside the car at s 1,800 | 320° | The south tower 57° up overhead, the fort's walls beside it | Fog-free light: the squall's clearing or the noon trial. The fog sits at 30–42 m, and this camera is under it. |

---

## 7. AI and difficulty

### 7.1 What "rivals use everything" means here

- **Drift.** Every rival drifts (A6), so all five fill their bars in Fogline Bend and Anchorage Corner, and in Lagoon Sweep and the Bends.
- **Boost.** A6 lets a rival boost on the ground, off a gate's run-up, where the speed profile rises by 4 m/s or more over the next 120 m and never dips below the current speed. `deckprofile.ts` scans both whole routes and leaves out the gates' glides:
  - **Fogline, 1,240 m of 3,570:**
    - **706–1,296:** the north approach and the first 440 m of the deck, where the profile climbs from 116 to 326 km/h. Bars are full from Fogline Bend, so the deck becomes a boost drag race, and the player's edge is a better drift in the bend.
    - **2,546–2,866:** Fort Hill, from gate 2's landing to 24 m before crest 2,890. Only what Anchorage Corner's drift put back is there to spend (a boost needs 0.25 of the bar, 1.25 s of full drift), and the unlisted crests at 2,580 and 2,740 lift cars off the road, which stops a boost.
    - **3,016–3,296:** the waterfront, ending 172 m before the Leap's lip. Whatever is left goes into the Leap.
    - Two 10 m windows, at 446 and 2,006, don't matter.
  - **Lantern, 970 m of 3,213:**
    - **3,000 → the line → 230,** about 440 m of waterfront. Bars start at 0 (0.6 only in career race 1), so nobody has anything to spend here on lap 1. On laps 2 and 3 of Lamplighter, the only Lantern event with rivals, they boost across the line, and the window ends 110 m before the Leap's lip (7.5).
    - **740–890:** Lagoon Rise, with only Marina Corner's drift in the bar; Lagoon Sweep fills it after.
    - **1,820–1,960:** Painted Row, from the reservoir gate's landing, with Lagoon Sweep's bar.
    - **2,580–2,681:** the Drop, from its top to the first crossing's lip, with the Bends' bar (7.4).
    - Windows of 10–20 m at 670, 1,230, 1,260, 2,520 and 2,970 don't matter.
- **Ramps.** Ramps throw everyone (physics): the Leap, the listed crests and the unlisted ones.
- **Gates** follow `airWill 1` and the gate queue (7.2).

### 7.2 The gates decide Fogline Run

- **The cost of the road.** Each gate saves about 6 s: the road round is 332 m against a 227 m glide. At 15 s the pilot who glided was 186–204 m clear of rivals who didn't (`gate1.ts`).
- **The queue lets one rival fly.** The queue (today's `race.ts`) assigns one rival at a time, 80–170 m before the lip, and the next only 8 s later (`RIVAL_GATE_GAP`). Gate 1's lip is 76–98 m from the grid, so:
  - the front row starts inside 80 m and is never assigned;
  - one rival from row 2 or 3 flies gate 1, about 1.1 s ahead of the judge;
  - the other four take the road round.

  That is exactly LAYOUT's request 11, the right first picture, and B3's `airWill 1` gives it on every difficulty.
- **The cost:** the race becomes a duel. The four rivals on the road lose about 6 s, and the Hollow gate repeats the queue. There is no rubber band, because B3 has no hold.
- **Proposal: an optional per-gate `rivalGap`** of about 3 s for gate 1, so two or three rivals fly it while the queue still spaces them in the air. Decide after measuring with B3 and A in: 10 seeds, counting the rivals within 3 s of P1 at the finish.

### 7.3 Hydrangea Bends' hairpins

- **The problem.** The fastest car hits the wall at 12–13 m/s in hairpins 1 and 2 in 8 of 8 runs (LAYOUT's risk 1). `Track` plans braking at a flat 9.5 m/s², and each hairpin sits at the foot of a leg falling 8.6 %.
- **The fix: endorse request 2**, grade-aware braking at 9.5 − g × fall, which is 8.7 m/s² on those legs.
- **The fallback:** R 20 hairpins, or `width: 12.5` (moving Painted Row's fronts, LAYOUT's risk 8).
- **The test:** Lamplighter on Normal over 10 seeds, with no wall hit over 8 m/s in the Bends.

### 7.4 The plaza after the Drop (G-3)

Crest 2,791 throws a car arriving at 136 km/h (the Puffin) to about 2,841, and the Albatross to about 2,859. But the profile brakes from about 2,820 (190 → 107 km/h by 2,920) for the plaza corner at 2,918. So every car lands 20–40 m into its braking zone, at speed.

- **G-3, crest-aware AI braking** (owner A, `track.ts`'s profile): in the backward braking pass, a span where the forward profile would be airborne is not available for braking. The profile then plans a slower arrival at the crest, a shorter flight, and braking on the ground.
- **Boost makes it worse.** A6 lets rivals boost down the Drop as far as the first crossing's lip (7.1), so they reach the first crossing faster than the profile plans. G-3's profile must still bring them to the second crossing at its planned speed, braking on the ground between the two.
- **For the player:** Lamplighter's start line warns, "Brake before the second crossing on the Drop." `rampAhead` doesn't play there, because 2,791 isn't listed.
- **The test:** with G-3 and request 2, Lamplighter over 10 seeds has no wall hit over 8 m/s at the plaza.

### 7.5 The Leap on Lantern's lap 1

- **The crowd at the lip.** All six cars reach the full-width Leap together at about 12 s, at 161 km/h. The ramp corridor is ±3.15 m (half-width 5.75 − 2.6). The canal bridge (16 m) is 8 m past the landing.
- **Laps 2 and 3.** Rivals arrive flying and boosted from the waterfront window (7.1), so they fly further, up to the contract's 90 m, but no longer all together.
- **The test:** 10 seeds of Lamplighter, all three laps, with no respawn and no wall hit over 8 m/s within 160 m of the lip.
- **If landings collide** (LAYOUT's risk 5), stagger the rivals' arrival with B4's fair-contact spacing. The level, straight road beyond leaves room.

### 7.6 The squall

- **The AI's scaling.** The AI scales its target speed by √gripScale (`ai.ts:202`). At grip 0.80, that is 0.894.
- **On the straight deck** it changes nothing: the target (95 m/s) is far above any car.
- **At Anchorage Corner** rivals brake about 10 % earlier, as the player must.
- **Check that they make the corner**, and that the queue still sends one rival through the Hollow, in the wet: 10 seeds.

### 7.7 Landings judged on slopes

Fort Hill's flights land on 12.6–13.1 % falls, and the Drop's on 15.3–20 % (`landgrades.ts`). Judged against level road, almost every one would be "rough", so the city's best flights would never pay.

**Endorse request 4** (pitch error = car pitch − road pitch), and add one thing: judge `vy` against the road too, as vy − horizontal speed × grade. A car leaving a flat crossing at 35 m/s lands on a 20 % fall at about −14 m/s: rough. Against the road it is −7 m/s: clean.

### 7.8 Difficulty

- **Normal (eff 0.935):** the pilot's margin over B3's tier is about 1.3 % from race 9 on. The player needs gate 1, a full bar from Fogline Bend, and the boost on the deck.
- **Easy (0.907):** a clean run without the Hollow gate still wins.
- **Hard (0.954):** the player must fly every gate, fill both drift zones and land both ramps clean.
- **Rival boosts are capped by A6's spans** (7.1). On Fogline the deck takes the full bar, and the second half has only what Anchorage Corner put back, spent down Fort Hill and along the waterfront. So the second half is decided mostly by the Hollow gate and the flights.

---

## 8. The first 30 seconds (Above the Fog)

The test pilot in the Puffin, from LAYOUT's timeline, under the contract's rules. The bar starts at 0; it starts at 0.6 only in career race 1.

| Time | Where (s) | Speed | What the judge sees and does |
|---|---|---|---|
| −4.4 → −3.2 s | the grid | — | The title shot looks east-south-east over the cars' roofs: the bay, Pelican Island, downtown and Lantern Hill, lit gold by the low sun behind the camera. The terrace crowd fills the left. |
| −3.2 → 0 s | the grid | — | The chase view. Five rivals ahead, the road dropping west toward the Pacific, the north tower at the left edge of the frame rising out of the fog, and gate 1's timber kicker in the left lane, 80 m ahead, its signal lit. The start line: "Gate on the left lane, right off the line…" |
| 0–5 s | 14 → 80 | 0 → 101 km/h | Down the headland. The judge moves left into the kicker lane. |
| 6.1 s | 112 | 116 km/h | Launch, with the `launch` line. One rival from row 2 or 3 is already in the air ahead (7.2). |
| 6–13 s | the glide | | 55 m of air over Headland Gully, with the camera easing left to the north tower (5.1). The sun is high in the frame. |
| 9.5 s | mid-glide | | The Gully ring: +3 m/s and 300 points. |
| 13.1 s | 444 | | A clean landing, with a 1.75 s burst (1.5 + 0.25 per ring). The tower is now 62° left, 8° up. |
| 16.2–22 s | 545–745 | 126 → 111 km/h | Fogline Bend, the first drift zone. The bar fills from 0, and the bridge slides into the windscreen. |
| 22 s | 745 | | Both towers dead ahead: the near one 280 m away and 17° up, the far one 980 m away. |
| 22–24.7 s | 745–857 | → 158 km/h | The north approach, falling 9 %: the boost. |
| 24.7 s | 857 | 158 km/h | Onto the deck, 52 m above the water, the fog 10–20 m below the railings. |
| 28.4 s | 1,027 | 173 km/h | **Above the Fog:** through the north portal. |
| 30 s | 1,106 | 178 km/h | The south tower dead ahead, 620 m away and 9° up. Pelican Island is 90° left over the fog in the bay, and the low sun on the right lights the car's flank. |

- **The Albatross** runs about 16 % quicker over the whole race. The glide's speed is about the same in any car, because the wing flies at 28 m/s or more.
- **On Low** the fog sheets are off, so the deck crosses open water under haze, unless Low keeps LAYOUT's 6 sheets (9.4).

---

## 9. Performance plan by quality level

**Presets** (`src/render/quality.ts`):

| | Shadows | SSAO | Scenery density | Scenery distance | Particles | Far plane |
|---|---|---|---|---|---|---|
| Low | 1,024 px to 45 m | off | 0.45 | 380 m | 0.4 | 2,600 m |
| Medium | 2,048 px to 60 m | off | 0.75 | 650 m | 0.7 | 3,600 m |
| High | 2,048 px to 75 m | on | 1 | 850 m | 1 | 4,200 m |
| Ultra | 4,096 px to 90 m | on | 1.25 | 1,100 m | 1.3 | 5,200 m |

**Count the city fabric once.** ATMOSPHERE 3.3 (houses on every lot) and LANDMARKS 4.3 (the lot fill) describe the same houses. One generator draws them, and the numbers below count them once: ATMOSPHERE's measured line for draws, and LANDMARKS' batches for the architecture.

### 9.1 Draw calls the city adds

| Item | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Scenery and city fabric, p95 (max), measured | 14 (16) | 22 (26) | 27 (31) | 31 (34) |
| Their shadow casters | ≤ 3 | ≤ 5 | ≤ 6 | ≤ 7 |
| Architecture: the `bay-solid` and `bay-cut` batches, main + shadow | 2 + 2 | 2 + 2 | 2 + 2 | 2 + 2 |
| Fog sheets | 0 (or 1: LAYOUT's 6-sheet fallback) | 1 (12 sheets) | 1 (24) | 1 (32) |
| East Bay ring, birds, neon | 3 | 3 | 3 | 3 |
| Spray and steam, sea lions, leaves | 0 | 3 | 3 | 3 |
| Kickers (no shadows), rings, crowds | 3 | 3 | 3 | 3 |
| Crowd shadows | 0 | 0 | 1 | 1 |
| **By day** | **27 (29)** | **41 (45)** | **48 (52)** | **53 (56)** |
| At dusk and night: `bay-glow`, billboards, the lighthouse beam | +2 (the beam is a flash) | +3 | +3 | +3 |
| In the squall: the rain, plus billboards, glow and beam (`lights` 0.51) | +3 | +4 | +4 | +4 |

- **The lighthouse beam** is one call. ATMOSPHERE and LANDMARKS each list it; count it once.
- **The base:** the framework's terrain, road, cars, sky, sea and post are about 74 calls on Medium (the Amazon's count). So the Medium frame is about **115–123 calls** (123 in the squall at its worst view), against the brief's 200 and the target of 190–200. Low and High scale from the coast's base: the coast's Low title was 173 and its High 308, with its own scenery.

### 9.2 Triangles in view

| Item | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Scenery and fabric, p95 (max), measured | 48.5 k (51.7 k) | 81.1 k (88.5 k) | 115 k (123.8 k) | 122.2 k (134 k) |
| Architecture beyond the fill: Painted Row, landmarks at L0, the bridge | about 12–18 k (the bridge at L0 only within 190 m) | 16–25 k (the bridge 4.1 k at L1, 12.7 k at L0) | 18–27 k (rivet relief) | 18–27 k |
| Crowds (about 40 per figure; at most about 300 in view) | about 6 k | about 12 k | about 12 k | about 12 k |
| Rings (with halo from Medium), kickers, birds, sea lions, neon, East Bay | about 3 k | about 5 k | about 6 k | about 6 k |
| **The city layer at its worst views** | **about 70–80 k** | **about 115–130 k** | **about 150–170 k** | **about 160–180 k** |
| Shadow pass | about 10 k (45 m) | about 20–25 k | about 25–30 k | about 35 k |

- **LANDMARKS' worst views** on Medium are 86 k (Lantern s 1,224) and 60 k (Fogline, on the bridge). Building both documents' fabric would push the city layer to about 170 k on Medium; that is the double count to avoid.
- **Against the cap.** The brief's cap is the coast's mid-race frame plus 5 %, about 625 k. That frame, 595 k, included the coast's own scenery, which the framework removes. The base isn't measured alone.
- **If a measured frame passes 625 k,** cut in this order:
  1. ATMOSPHERE's own items: the leaves, the spray and the sea lions;
  2. Medium's fill D1 from 650 to 500 m (Lantern's worst view drops from 86 k to 71 k);
  3. Medium's scenery distance by 10 %.

### 9.3 Shadows

| Preset | What casts |
|---|---|
| Low | Scenery within 45 m (≤ 3 calls); the two architecture batches within 45 m. No crowd, ring or kicker shadows. |
| Medium | Scenery within 60 m (≤ 5); the two batches. Crowds, rings (emissive) and kickers cast none. |
| High | As Medium to 75 m, plus the crowd's shadow call, and SSAO |
| Ultra | As High to 90 m at 4,096 px |

- **The bridge.** Its deck and cables are in `bay-cut` and `bay-solid`, so the suspenders' shadows rake across the deck in Above the Fog. That is the sun at 76° right doing what LAYOUT designed it for.
- **The towers** are far outside every shadow extent from anywhere but the deck.

### 9.4 What Low drops

- **LANDMARKS:**
  - the marina boats;
  - the deck lamp standards (the pools stay);
  - the clock hands and the parked cars;
  - the bridge at L0, kept only within 190 m;
  - landmark shadows beyond 45 m.
- **ATMOSPHERE:**
  - the fog sheets. Keep LAYOUT's 6 large sheets west of the bridge, at 1 call, if Low has room, because otherwise "Above the Fog" crosses plain water;
  - the sea lions, the leaves and the spray;
  - birds, down from 40 to 16;
  - rain, down to 400 quads;
  - the lighthouse beam, down to its flash.
- **This document's items:**
  - the rings' halo, keeping the emissive torus;
  - half the crowd figures, with none drawn beyond about 150 m;
  - crowd shadows.

  Kickers cast no shadow on any preset.
- **The far plane.** Low's 2,600 m clips downtown (2.77 km) and the Twin Summits mast (3.39 km) from the sprint's grid. Accept it: the haze carries the east. Every landmark that matters to gameplay is inside 2.6 km:
  - the eye, 1.7 km from the circuit's line;
  - the towers from the grid, 0.7 and 1.3 km;
  - the lighthouse from the Drop, 1.2 km.

### 9.5 Memory and download

- **Geometry:** about 25–31 MB on Lantern and 20 MB on Fogline, plus the 22 MB atlas. ATMOSPHERE's own items add under 2 MB.
- **When it's built:** all of it is made in code after the first frame, so none of it counts toward the 40 MB first-playable limit.
- **The download** is code only: LANDMARKS' generators are about 1,400 lines, ATMOSPHERE's about 25 KB.
- **This document adds** data only: the placements, events and radio text, a few KB.

### 9.6 Where to measure (`scripts/measure.mjs`, muted headless Chromium)

| Frame | Why |
|---|---|
| Fogline, the grid, Medium | The worst view by draws: the headland looks across the whole city and both towers. |
| Fogline, the north portal (s 1,027) | The bridge at L0, the fog sheets, and the suspenders' shadows |
| Fogline, mid-glide over the Gully (t 0.5) | The widest view in the air |
| Lantern s 1,224 | LANDMARKS' worst view by triangles (86 k) |
| Lantern, the top of the Drop (s 2,600) | The fill down the hill, the lighthouse, crowds |
| Lamplighter, lap 3 on the Drop | Night: glow, billboards, beam, windows |
| Squall Line on the deck | The rain, spray, billboards, beam |
| Low, on the deck | Low's fog fallback, the far plane |

---

## 10. Radio (optional text)

- **How lines are found.** The radio tries `${group}_${event id}`, then the route id, then the city id (`_baycity`), then the plain group. At a win between 17.5 and 20.5 h, main.ts appends `sunset` after those, so an event's own `win_` line comes first.
- **Speakers** are tess, mags, nyx, dario and celeste only; Rook and Pia have no lines (B11).
- **No line names the bridge.**

| Key | id | Speaker | Line |
|---|---|---|---|
| `start_baycity-above-the-fog` | `tess_bay_fog_start_1` | tess | "Gate on the left lane, right off the line. Then slide Fogline Bend to fill your boost and spend it on the deck." |
| `start_baycity-marine-layer` | `tess_bay_dawn_start_1` | tess | "No rivals, no clock, just the fog. Every slide in Lagoon Sweep and down the three hairpins counts double." |
| `start_baycity-squall` | `tess_bay_squall_start_1` | tess | "Squall's coming through the strait. Wet on the deck, slick at Anchorage Corner, clear by the waterfront." |
| `start_baycity-through-the-eye` | `tess_bay_eye_start_1` | tess | "See the round eye in the south tower, out past the marina? The sun's sinking into it. Two laps, and beat it there." |
| `start_baycity-lamplighter` | `tess_bay_lamp_start_1` | tess | "Three laps into the night. Sun's dead ahead, then the lamps come on. Brake before the second crossing on the Drop." |
| `boostFull_baycity-fogline` | `tess_bay_boost_1` | tess | "Full boost. Save it for the deck: it's a long way across." |
| `gateAhead_baycity-fogline` | `tess_bay_gate_1` | tess | "Wing gate on the left lane. Line up straight and it's yours." |
| `rampAhead_baycity` | `tess_bay_ramp_1` | tess | "Jump ahead. The street drops away after it, so land it straight." |
| `glideClean_baycity-fogline` | `tess_bay_glide_1` | tess | "Clean. Did you see the fog pouring in under the towers?" |
| `glideClean_baycity-lantern` | `tess_bay_glide_2` | tess | "Straight over the old reservoir. The lawn crowd loved that." |
| `driftZone_baycity-lantern` | `tess_bay_zone_1` | tess | "Drift zone. Link every slide down the hill." |
| `lead_baycity` | `tess_bay_lead_1` | tess | "You're in front. Keep it off the walls on the way down." |
| `respawn_baycity` | `tess_bay_reset_1` | tess | "Back on the road. These hills bite. Go!" |
| `finalLap_baycity-lamplighter` | `tess_bay_lamp_last_1` | tess | "Last lap, and every lamp's on. Easy into the plaza." |
| `flight_dario_baycity-fogline` | `dario_bay_flight_1` | dario | "Flying over the fog! Fantastico!" |
| `flight_nyx_baycity-lantern` | `nyx_bay_flight_1` | nyx | "Steepest street in town, and I'm not even touching it." |
| `passed_celeste_baycity` | `celeste_bay_pass_1` | celeste | "Steep hills, soft hands. Smooth is fast." |
| `win_baycity-through-the-eye` | `tess_bay_eye_win_1` | tess | "You beat the sun to the eye. Keep watching, here it goes." |
| `win_baycity-lamplighter` | `tess_bay_lamp_win_1` | tess | "First through the lamplight! The Strait Cup is ours!" |

`gateAhead` plays 250 m before a gate. For gate 1 that is the green light, when the start line is still playing, so it is swallowed; the start line names the gate instead. For gate 2 it plays at 1,962, in Anchorage Corner.

---

## 11. Changes proposed to other documents and the contract

**To `LAYOUT.md`:**
1. **Ramps.** Use 2.1's sets: crest 2,890 and the Leap on the sprint, the Leap and crest 2,681 on the circuit.
   - Drop 2,580, 2,740 and 2,791 from `ramps`; they stay as physical bumps.
   - Until G-1, G-2 and request 1 land, ship the fallback: the Leap only.
2. **Rings in the contract's forms.**
   - `{gate, t: 0.5}` for the gates: the same points as LAYOUT's.
   - `{ramp, t: 0.5}` for the Leap: LAYOUT's world points sit at the flights' ends.
   - Add the Fort Hill and Drop rings.
   - Leave `r` at its 4.5 m default.
3. **Crowds:** section 4's `crowds` entries.
4. **Set pieces:**
   - `side: 1` on the glides at Fogline 112 and 2,212 and Lantern 1,484;
   - Lantern 2,681 becomes `tunnel`;
   - Fogline's optional `low` at 2,890 only if set pieces fire per entry.
5. **Gate 1's camera:** `look: { yaw: −0.26, from: 0.1, to: 0.6 }`, once C6 exists.
6. **Lamp arms** stay off the road over Fogline 2,850–3,015 and Lantern 2,641–2,806 (2.4).
7. **Risk 9:** keep the fallback (lower the land 1 m under the glides if the art adds ground cover), with the test in section 12.
8. **The steepest grade in the city test:** Fogline ≤ 13.5 %. Lantern ≤ 20.5 % with request 1, or ≤ 13.5 % without.

**To `ATMOSPHERE.md`:**

9. **The events in section 1 replace 6.1's list:**
   - Above the Fog: unchanged.
   - Marine Layer: becomes a 2-lap drift event (solo), with its keys unchanged.
   - Squall Line: joins the career as event 3.
   - Through the Eye: new, with `clear(0.15)`, `sunYaw` 0.218, 18.0 → 18.750, and no `fog` key.
   - Lamplighter: unchanged, as the finale.
   - Noon leaves the career and becomes the Lantern trial's look through `ttSweep`.
   - Foghorn Run is dropped; keep it for later.
10. **The eye's sight line.** At 18.75 h the distance haze over 1.7 km must leave the crown and the oculus sharp, so keep the fog term's density at its clear-sky value for this event. The fog bank's top, 42 m, is far below the ray, which is 117 m up at x −1,300.
11. **Count the lighthouse beam once** (ATMOSPHERE 11 and LANDMARKS 8 both list it), **and the city fabric once** (3.3 against LANDMARKS 4.3). Pick one generator.

**To `LANDMARKS.md`:**

12. **The oculus stays open at L1.** L1 may drop the ring, never the hole. The tower is at L1 from the circuit's line on every preset.
13. **The crown's silhouette must read at 1.7 km** against a bright sky: the beam (about 1.04° × 0.46° from the line), the eye, and the tops of the legs.
14. **The Leap's leaves follow the kicker's profile** (G-5). The contract's kicker is a curve (h·t²) that ends at a 17.7° lip, while the bascule art is two straight leaves at 9°. Either the leaves bend to the curve, or the contract gains a `shape: 'wedge'` (G-5).
15. **Rule (e)** over the ramp flights (2.4): houses taller than 10 m set back to 20 m over Fogline 2,850–3,015 and Lantern 2,641–2,806, unless the contract adopts the corridor rule for ramps.
16. **Lamp arms** stay off the road in those spans (2.4).

**To the contract and engine** (owner A unless noted; each has a fallback):
- **G-1. The knee crest** (rule 10b, 0.3 m above the chord). Keep the "not the top of a hump" message. Fallback: no crests listed.
- **G-2. A crest's braking window starts at the crest** (rule 4). Fallback: no crest on the circuit.
- **G-3. Crest-aware AI braking** (`track.ts`'s profile): airborne spans aren't available for braking. Fallback: none needed for listed ramps, since they all pass rule 4. Without G-3, the plaza after the unlisted 2,791 keeps its hits.
- **G-4. A sunset finish hold.** After a sunset event's flag, the finish camera holds and the sky eases to `deadline` over about 4 s. Fallback: photo mode and the trailer.
- **G-5. `RampSite.shape?: 'curve' | 'wedge'`** (default `'curve'`), so a straight-leaf kicker can fly as it looks. Fallback: LANDMARKS bends the leaves.
- **`ttSweep`** (the same as Everest's F1 and New York's C6 `ttLook`): a route's trial look. Fallback: B6's copy of the first non-sunset event, timed in its weather.
- **R3** (Greece's drawn crowd), for section 4's groups. Fallback: no drawn crowds, and the crowds stay sound only.
- **C6** (the Amazon's): `WingGateDef.look` and `SetPiece.side`.
- **An optional per-gate `rivalGap`** (7.2), measured before it is used.
- **Request 4, plus `vy` judged against the road** (7.7).
- **LAYOUT's requests 1, 2, 11, 12 and 13**, endorsed: the pipeline knobs, grade-aware braking, one rival through gate 1, keeping `minSpeed`, and the no-bridge-name test.
- **Set-piece semantics:** per entry or per kind (5.2), pinned by a test.

**To the lead** (deviations from the brief):
- **The first race's kicker.** The brief asks for a kicker 150–600 m after the start of each city's first race. Fogline can't hold one in that window:
  - the first legal lip is at race m 710;
  - gate 1 and its landing, the 60 m gate rule and Fogline Bend fill everything before it.

  Gate 1 launches the wing for free 76 m in, at 6.1 s, so the judge flies sooner than any kicker would allow. **Ask for an exception.** If it is refused, open the cup with Lamplighter (the Leap at race m 340, 12 s in) and close it with Above the Fog.
- **The steepest grade:** 13.3 % and 20 % against the brief's 10 % (11, item 8). LAYOUT's whole city is built on its hills.

---

## 12. Tests to add (in `tests/cities/baycity.test.ts`, or the contract's suites)

- **Placements:**
  - `validateRamps` and `validateRings` pass for both routes with 2.1's final set (with G-1 and G-2 in the contract), and with the fallback today.
  - `resolveRings` gives 2.1's points within 0.2 m.
  - `rampFlightZones` gives 2,850–3,015 and 3,453–3,573 (sprint), and 325–445 and 2,641–2,806 (circuit).
- **G-1 and G-2** (`tests/contract.test.ts`):
  - a plain slope still fails as "not the top of a hump";
  - a 0 % → −13 % knee with a sharp enough top passes;
  - the Drop's crest 2,791 still fails rule 4 (the plaza);
  - every existing route's result is unchanged.
- **`baycity-through-the-eye`:**
  - `sunToward` from the chase eye (47, 7.6, −605) to the oculus centre (−1640, 145.6, −830) gives 18.750 h and 0.218 rad (`THE_EYE`), within 0.1°;
  - `deadline === sweep.to`, and `targets[0] === 216000`;
  - the sight line clears the terrain and every landmark by at least 2 m.
- **Glide clearance:** at least 1 m under each gate's line across the lean for t 0.15–0.35. This is LAYOUT's risk 9: ground cover must not close it.
- **No bridge name** (request 13): the city's routes, events, radio lines, UI strings and photo names, in any case and spacing.
- **Career data:**
  - every id starts with `baycity-`, and city-scoped radio keys end in `_baycity`;
  - races have 5 rivals and allow every class; solo events have none;
  - the cup's first event is `baycity-above-the-fog`;
  - time trials exist for both routes.
- **Headless 6-car runs** (muted, 10 seeds each, at Normal):
  - Above the Fog: no "Too slow" at gate 1, and exactly one rival glides it before the player;
  - Lamplighter: with request 2 and G-3, no wall hit over 8 m/s at the hairpins or the plaza;
  - the Lantern Leap on lap 1: no respawn and no wall hit over 8 m/s within 160 m of the lip;
  - Squall Line: no rival respawns at Anchorage Corner.
- **Replays:** every set piece fires once in a full replay of each route, or the test documents that kinds fire once.
- **Overhead:** no lamp head, wire or arch over the road inside a `rampFlightZones` span below road + 16 m.
