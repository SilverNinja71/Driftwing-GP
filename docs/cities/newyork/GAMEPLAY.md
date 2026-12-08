# New York: gameplay and cinematics

Gameplay design for New York ("Rainlight"; city id `ny`, routes `ny-rainlight` and `ny-lumen`). It covers:
- the career events;
- the flight line: two wing gates, three kickers and three rings;
- hazards, crowds, and the signature moment's cameras;
- photo-mode spots, AI concerns and the first 30 seconds;
- the performance plan.

It follows these documents:
- `LAYOUT.md`: coordinates, names, and `s` (metres along the road);
- `LANDMARKS.md`: the Granite Bridge, the El, the Lumen Gate, the bascule;
- `ATMOSPHERE.md`: sky, rain, steam, the sun and sound;
- the Japan framework (`scratchpad/japan/DESIGN.md`): ids prefixed `ny-`, one championship, `setPieces`, `title`;
- the gameplay contract (`scratchpad/gameplay/GAMEPLAY.md`): `RampSite`, `RingSite`, `CrowdSite`, boost, flights, landing rewards, and the career rules B1–B6.

Where this file changes another document, the change is listed in section 11. Contract asks are C1–C6.

**Measured, not guessed.** The numbers come from scratch scripts in
`docs/cities/newyork/gp/`.
- They run headless against LAYOUT's own copy of the game's `Track` (`scripts/nyTrack.ts`, with the New York land).
- They read the repository only, write nothing to it, and play no sound.
- Today's code has no ramps, boost or rings yet, so flights are computed from the contract's formulas:
  - D = clamp(flight · wingLift · v / 35, 30, 90);
  - apex = clamp(0.12 D, 4, 10);
  - glideShape = 16u²(1 − u)²;
  - the dive is the line − 6 m, eased back toward a ring by up to 4 m.

| Script | What it does |
|---|---|
| `check2.ts` | Contract rules 1–9 for every ramp; D for each car at the lip speeds the line really reaches; the speed profile and racing line through each kicker; the gate lines, dives and rings over the El; landing vy; the ideal-line clock |
| `dawn.ts` | Steam at Sunrise: where the sun stands on each lap and each `sunYaw`, and whether it sits inside the Steam Ring from the chase camera |
| `landprof.ts` | The speed profile after each gate landing: the rivals' braking problem (7.3) |
| `edges.ts` | The racing line along both open river edges, overshoot paths, and the checkpoints |
| `check.ts` | Superseded: it uses an older flight formula. Kept for reference only |

Run any of them with:

```bash
cd docs/cities/newyork
TMPDIR=$PWD/.tmp node_modules/.bin/tsx gp/check2.ts
```

**Frame.** As in LAYOUT:
- +x is east (Brooklyn), +z south, y up; water at y 0, streets at about 5.5 m.
- Headings are `atan2(dx, dz)`: 0 is south, 90° east, ±180° north.
- "Right" is right of travel, and +lat is right.

---

## 0. Summary

- **Signature: the Lumen Leap.**
  - Off the Granite approach's left lane at about 250 km/h, the car flies 239 m.
  - It passes 24 m over the El as a timed train slides beneath, through the Lumen Ring, between the two 150 m screen
    towers, and down into Lumen Square, 120 m before the line.
  - It takes 3.4 s at 70 m/s. It saves about **14 s on the sprint** and **13 s a lap on the circuit**.
- **Flights per route.**
  - Rainlight Run (sprint):
    - the Ferry Slip gate at 12.9 s, over the ferry slip and through the Slip Ring;
    - the Gowan Canal bascule, a kicker, at 38.7 s;
    - the Lumen Leap at 72.3 s.
  - Lumen Loop (circuit), each lap:
    - the tow-truck flatbeds over Cedar Lane's waiting cabs;
    - the steam-main plates through the Steam Ring;
    - the Lumen Leap.
- **Career: the Rainlight Cup (`ny-cup`), five events.**
  1. A dusk-into-night rain sprint.
  2. A midnight drift event in the steam.
  3. A sunrise circuit where the sun climbs into the Steam Ring on lap 2.
  4. A sunset run with the sun inside the bridge's west arch at every medal pace.
  5. A 3-lap night finale as the rain eases.
- **Changes to LAYOUT** (section 11):
  - **The kickers:**
    - the bascule shrinks to 30 m and 2.5 m (LAYOUT's 40 m and 2.6 m break rule 9);
    - the tow ramp becomes 8 m wide on the racing line (LAYOUT's 3 m breaks rule 9);
    - the steam plates go full width (LAYOUT's lane misses the line).
  - **The Lumen Leap:** `minApex` goes from 9 to 10.5, to clear the El's railings by 10 m.
  - **Iron Corners** is split in two, because a drift zone can't contain the tow flight.
  - **Both open edges** start a little later.
  - **The events:**
    - Steam at Sunrise joins;
    - Belgian Blocks becomes Iron & Steam;
    - Night Mail goes;
    - Silver Noon becomes the time trials' look.
- **AI:** the gates are worth 4–16 times the race-8+ pilot margin, so the gates decide New York's races.
  - Today's rival gate rules let **one rival** fly the Slip; the other four lose about 16 s at 13 s into the race.
  - Three contract asks fix that, and the rivals' needless braking after each landing:
    - C2: rival flow at gates;
    - C5: carrying speed after a landing;
    - C3: the landing burst against the brakes.
- **Performance:**
  - Medium's worst view is about 156 draws;
  - New York's own content stays at or under 140k triangles;
  - gameplay adds at most 3 draws and under 3k triangles.

---

## 1. The career: the Rainlight Cup (`ny-cup`)

One championship per city, as the framework requires.

**The tier.** New York is the 5th city on the tour (Japan, Amazon, Rome, Everest, then New York).
- Japan's cup alone holds four races, so every New York race is career race 8 or later. "Race" means sprints and
  circuits (`careerRaces()`).
- That puts them under the contract's B3:
  - eff = min(0.935, 0.91 + 0.005 · (n − 4)) × {easy 0.97, normal 1, hard 1.02}. That is 0.930 at race 8 at the
    earliest, and 0.935 from race 9;
  - `style'` skill +0.05;
  - `airWill` 1, `fair`, no band.
- The pilot's margin over the best rival is about 1.3 %: about 1.0 s on the sprint and about 3.2 s over the 3-lap
  finale.

**Winning.**
- Only P1 opens the next race.
- A sunset event opens it with any medal.
- A drift event needs Gold.
- The perfect run (B5) is offered after 3 losses.
- Credits are hidden.

`FIRST_EVENT` within the cup is `ny-rainlight-run`.

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather | sunYaw | Rivals | Reward |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `ny-rainlight-run` | Rainlight Run | sprint | ny-rainlight | 1 | 19.3 → 20.1 | `RAINLIGHT` (LAYOUT 8) | 0 | nyx, celeste, mags, dario, pia | 3,000 |
| 2 | `ny-iron-steam` | Iron & Steam | drift | ny-lumen | 2 | 22.4 → 23.2 | `RAINLIGHT` | 0 | none (solo) | 3,500 |
| 3 | `ny-steam-sunrise` | Steam at Sunrise | circuit | ny-lumen | 2 | 6.0 → 6.9, `baseCloud` 0.3 | `MORNING_MIST` (ATMOSPHERE 6.2) | −0.05 | mags, celeste, rook, dario, pia | 4,500 |
| 4 | `ny-arch-sunset` | Arch Sunset | sunset | ny-rainlight | 1 | 18.3 → 19.0 (= deadline) | `CLEARING` (LAYOUT 8) | 0.07 | none | 6,000 |
| 5 | `ny-lumen-nights` | Lumen Nights | circuit | ny-lumen | 3 | 21.0 → 22.4 | `RAIN_EASING` (LAYOUT 8) | 0 | nyx, mags, celeste, dario, rook | 12,000 |

**Rewards and bonus.** These copy Japan's scale (cup bonus 15,000) as placeholders. The tour's economy owner sets the
real ones.

**Rivals.** Each race has exactly five (B1), chosen to fit the event:
- every rival races at least twice: nyx 2, mags 3, celeste 3, dario 3, rook 2, pia 2;
- the four voiced rivals (mags, nyx, dario, celeste) are all in the finale, so their lines can play;
- Rook and Pia have no voiced lines (contract).

**Targets.**
- Arch Sunset: section 1.3.
- Iron & Steam: points, from the career's drift calibration (7.10), which this design doesn't set.

### 1.1 Why each event is different

1. **Rainlight Run (sprint, dusk into night, light rain).** The city's introduction. Everything in one run:
   - the brick canyon;
   - the reveal of the skyline across the river;
   - the Slip flight past the ferry;
   - the Quay's open edge under the bridge;
   - the Belgian Block Bends in neon and steam;
   - the lifting bascule;
   - the long Anchorage Curve drift;
   - a boost across the Granite Bridge at 234–272 km/h;
   - the Lumen Leap into the square.

   The rival choices:
   - Nyx loves the night, which falls during this race.
   - Pia, the rally kid, makes sense on wet cobbles.
   - Dario turns the Bends into a show.
   - Celeste and Mags keep it clean.
2. **Iron & Steam (drift, 2 laps, solo, midnight rain).** A points event on the Lumen Loop.
   - **Four zones a lap:**
     - Clock Corner and Iron Corner: LAYOUT's Iron Corners, split round the tow flight;
     - the Flyover's long S and the Big Left;
     - **Cannon Street**: a new zone on the Leap's detour.
   - **The real choice:**
     - flying the Leap pays up to 1,800 points a lap (a perfect landing 1,500 and the ring 300);
     - but it skips Cannon Street's four corners (r 22 right, a long left, a left, a right; 375 m).

     Its targets must make Cannon Street worth more than 1,800 to a good drifter, so both lines score.
   - **The look:** steam from every vent, the El's sparks on Iron Avenue, and the rain at its steadiest. No other New
     York event has it.
3. **Steam at Sunrise (circuit, 2 laps, dawn mist).** The morning after the rain.
   - River mist burns off, and the steam is doubled (ATMOSPHERE 7.3, 7.4).
   - The cars race east down Pier Street into the sunrise twice (1.2):
     - on lap 1 the sun is still behind the Heights' roofline, as a rose glow;
     - on lap 2 it stands inside the Steam Ring as the car launches.
   - Rook's aggression on Iron Avenue's narrow column-lined straight makes it a brawl.
   - It's the only race with the city lit pastel, and its colours differ from every other New York event.
4. **Arch Sunset (sunset, solo).** The sun is the clock (1.3).
   - The shower has passed and the cloud breaks in the west.
   - At every medal pace the sun sits inside the west tower's arch while the player crosses the bridge.
   - It reaches the far cliffs as the clock runs out.
   - Without either gate the sun wins, so the event teaches the gates' value.
5. **Lumen Nights (circuit, 3 laps, the finale).** About 4:05 of racing, the longest event.
   - The Lumen Leap three times, with the timed train under it every lap.
   - The rain eases lap by lap until the moon comes out.
   - The screens show the race feed (High) or the leaderboard.
   - All four voiced rivals race.

**Dropped from LAYOUT 8:**
- **Night Mail** (time attack): the time trials cover it (1.4).
- **The name "Belgian Blocks"**: it named the sprint's Bends, but the event ran on the circuit.

### 1.2 Steam at Sunrise: two passes at the sunrise (`dawn.ts`)

The hour runs on race distance:
- the car reaches Pier Street at 20 % of the race on lap 1, and at 70 % on lap 2;
- with 6.0 → 6.9 h, that is 6.18 h and 6.63 h.

With `sunYaw` −0.05:

| Lap | Car at | Hour | Sun, seen from the chase camera | What the player sees |
|---|---|---|---|---|
| 1 | Pier Street, s 1,130 | 6.18 | −0.2°, about 3° left at the plates' lip | The sun is below the Heights' roofline (32 m tall, about 846 m away, so 1.7° up). A rose glow behind the brownstones; the steam column lit pink from below. |
| 2 | Pier Street, s 1,130–1,170 | 6.63 | 5.7° up, 4.1° right (3.3° right at the lip) | The sun stands about 4° above the roofline. **From s 1,130 to 1,170 it sits inside the Steam Ring** (r 3, 70–77 m ahead), with the column back-lit gold. |

**Why not one lap, as ATMOSPHERE 6.2 had it.** With one lap, the single pass comes at 6.36 h, with the sun 2.2° up: half
a degree over the roofline, and never framed. Two laps give a before and an after.

`sunYaw` −0.1 moves the sun to 1.3° right, but shortens the in-ring window to s 1,150–1,170. Keep −0.05.

### 1.3 Arch Sunset: the clock and the arch

For a sunset event the hour runs on time: `progress01 = time / (targets[0] / 1000)` (race.ts).
- So `targets[0]`, the Bronze time, is also the moment the hour reaches `sweep.to` = 19.0 and the sun "wins".
- `deadline === sweep.to` = 19.0.

**Targets.** Use the time-trial factors on the sprint's pilot time P (B6): [1.25, 1.125, 1.04, 0.97] × P, rounded to
0.5 s.
- LAYOUT's ideal line, which takes both gates without boost, gives P ≈ 80 s, so [100, 90, 83, 77.5] s.
- Re-run with `tt-targets.ts`'s pilot, which boosts and dives, after A merges.

**The arch holds at every medal pace.**
- The car crosses from the east tower's arch (s 2,342) to the west tower's (s 2,772) at 0.77–0.85 of its own finish
  time.
- So the hour at the bridge depends only on finish time ÷ `targets[0]`, not on P.
- Sun elevation is 0.95 · sin(π(h − 6.2)/12.9).

| Pace | Finish (P = 80 s) | Hour, east tower → west tower | Sun elevation | Sun in the west arch? |
|---|---|---|---|---|
| Zenith, 0.97 P | 77.5 s | 18.72 → 18.76 | 5.0° → 4.5° | yes |
| Gold, 1.04 P | 83 s | 18.75 → 18.79 | 4.6° → 4.1° | yes |
| Silver, 1.125 P | 90 s | 18.79 → 18.84 | 4.2° → 3.5° | yes |
| Bronze, 1.25 P: beating the sun | 100 s | 18.84 → 18.90 | 3.4° → 2.7° | yes |
| No gate taken | 108.6 s | — | the sun reaches the cliffs at 100 s, with the car still on the Leap's detour (Cannon Street) | — |

**Why it holds:**
- With `sunYaw` 0.07, the sun's azimuth stays within ±3.4° of the bridge axis from 18.52 to 19.0 h.
- The arch spans ±3.46° across and −1.1° to +8.2° up, seen from the crown, and grows as the car nears the tower.
- So the sun is in the arch from the crown to the west tower whatever the pace.

**At 19.0 h** the sun is 1.32° up. Seen from the finish, the far cliffs (x −3,900) stand 0.92°, so the disc's lower edge
touches them at about 19.01: the sun meets the cliffs as the clock runs out.
- Don't move the deadline to 18.975 unless the far ring gets 95 m crest cards: the sun would then end the race in open
  sky.
- ATMOSPHERE 5.3's 91 s is consistent but no longer needed: anything from 86 to 100 s keeps the arch, because the
  table depends on ratios.

**Gold needs both gates.**
- Either gate alone takes about 94–96 s: Bronze only.
- Without either, the sun wins.

### 1.4 Time trials

`ny-rainlight-tt` (1 lap) and `ny-lumen-tt` (2 laps) come from `ttEvent()`. They use the starter car (albatross), no
rivals, and targets from `tt-targets.ts`.
- Estimated targets: sprint [100, 90, 83, 77.5] s; circuit, with P ≈ 164 s, [205, 184.5, 170.5, 159] s.

**The look.** By the contract, a time trial copies its route's first non-sunset event:
- the sprint would get Rainlight Run's dusk rain;
- the circuit, Iron & Steam's midnight rain.

That works, but every New York view would then be dark or wet. **Proposed C6:** a per-route
`ttLook?: { sweep, weather, sunYaw?, baseCloud? }`, set on both routes to ATMOSPHERE's **Silver Noon**:
- 12.0 → 13.0 h, `SILVER`, `baseCloud` 0.45;
- the city by day under a silver overcast, damp streets, the far skyline clear;
- a 54° sun that puts each flying car's shadow on the deck as a height cue.

Without C6, the defaults above apply.

---

## 2. The flight line: wing gates, ramps and rings

In the contract's form: road metres, defaults `RAMP = { len 16, h 1.5, flight 70, wingSpeed 22 }` and `RING = { r 4.5 }`.

```ts
// ny-rainlight (sprint): start line s 36, finish s 3,596, race 3,560 m
wingGates: [
  /* 0 */ { /* the Ferry Slip: lip s 436 → land s 842, as LAYOUT */ rivalGap: 1.0, stream: true },          // C2
  /* 1 */ { /* the Lumen Leap: lip s 3,078 → land s 3,476, minSpeed 22 */ minApex: 10.5, rivalGap: 1.0, stream: true }, // C4, C2
],
ramps: [
  { s: 1430, kind: 'kicker', len: 30, h: 2.5, flight: 70, style: 'plate', profile: 'plane' }, // the Gowan Canal bascule (C1)
],
rings: [
  { gate: 0, t: 0.5 },   // the Slip Ring, over the slip beside the ferry
  { gate: 1, t: 0.5 },   // the Lumen Ring, over the El
],

// ny-lumen (circuit, 2,795 m a lap)
wingGates: [{ /* the Lumen Leap: lip s 2,277 → land s 2,675 */ minApex: 10.5, rivalGap: 1.0, stream: true }],
ramps: [
  { s: 490,  kind: 'kicker', len: 9,  h: 1.4, w: 8, lat: 0, flight: 70, style: 'plate' }, // the tow-truck flatbeds
  { s: 1176, kind: 'kicker', len: 10, h: 1.6,             flight: 70, style: 'plate' }, // the steam-main plates, full width
],
rings: [
  { gate: 0, t: 0.5 },          // the Lumen Ring
  { ramp: 1, t: 0.35, r: 3 },   // the Steam Ring, in steam column #13
],
driftZones: [                   // ny-lumen; Iron Corners split (rule 6), Cannon Street added
  { from: 350,  to: 460,  name: 'Clock Corner' },
  { from: 690,  to: 802,  name: 'Iron Corner' },
  { from: 1689, to: 2199, name: 'The Flyover' },
  { from: 2290, to: 2665, name: 'Cannon Street' },   // the Leap's detour: scores only for those who don't fly
],
```

`profile`, `minApex`, `rivalGap` and `stream` are contract asks (C1, C4, C2). Without them:
- the bascule is drawn bowed along the contract's curve;
- `minApex` must exist, because LAYOUT already depends on it;
- rivals follow today's rules (7.2).

### 2.1 Validation (`check2.ts`, the contract's `validateRamps` rules 1–10)

| Flight | Kicker (s) | Race m | Nominal flight (35 m/s) | Highest over the road | Lip speed (profile / ideal line) | Profile over the next 110 m | Next bend | Result |
|---|---|---|---|---|---|---|---|---|
| **Bascule**, sprint | 1,400–1,430 | 1,394 | D 70, apex 8.4 | 9.8 m at s 1,464 | 152 / 142 km/h | min 151 km/h | Anchorage Road's r 28 left at 1,610; first under 100 km/h at 1,594 | all pass. LAYOUT's len 40, h 2.6 fails rule 9 |
| **Tow flatbeds**, circuit | 481–490 | 490 | D 70, apex 8.4 | 9.3 m at s 524 | 125 / 120 km/h | ≥ v0 − 2 | Iron Avenue's r 28 right at 728; first under 100 km/h at 712 | all pass. LAYOUT's w 3, lat 3.6 fails rule 9 |
| **Steam plates**, circuit | 1,166–1,176 | 1,176 | D 70, apex 8.4 | 9.4 m at s 1,210 | 125 / 120 km/h | ≥ v0 − 2 | River Drive's r 28 left at 1,440; first under 100 km/h at 1,424 | all pass, also at LAYOUT's w 4.5 and w 6 |

**The other rules:**
- Rule 1, room: the bascule is 1,394 race m in, and both routes' kickers are at most race length − 250.
- Rule 2: the heading turns less than 0.25 rad over every flight: all three are on straights.
- Rule 3: half-width is 6.5–7.0 m everywhere from 30 to 110 m past each lip.
- Rule 5, gates: every ramp span keeps more than 60 m from both gates' run-ups, lips and landings.
  - The tow's span (475–595) is 595 m after the Leap's landing on the lap before.
- Rule 6, drift zones:
  - the sprint's Belgian Block Bends (1,026–1,354) and Anchorage Curve (1,676–1,930) are clear of the bascule
    (1,415–1,535);
  - the circuit's Iron Corners (350–802) **contains the tow flight**, hence the split.
- Rule 7: straight flights of 30–90 m stay within half-width − 2.6 m.
- Rule 8: the highest nominal point is 9.8 m, under the 12 m cap.
- Rule 9, kickers:

  | Kicker | Length | Lip height | 2h/len | Width |
  |---|---|---|---|---|
  | bascule | 30 m | 2.5 m | 0.17 | full |
  | tow | 9 m | 1.4 m | 0.31 | 8 m, fits the 14 m asphalt |
  | plates | 10 m | 1.6 m | 0.32 | full |

- At most 3 ramps a route, with no overlapping spans.

**Why the tow and the plates change.** Both were designed as lane kickers, but the racing line doesn't use their lane.

| Kicker | The racing line before it | The kicker (LAYOUT) | What happens |
|---|---|---|---|
| tow | −6.5 at s 421 → −0.8 at 481 | +2.1 … +5.1 | The line misses it entirely |
| plates | −6.5 at 1,106 → −0.4 at the lip | −5.65 … −1.15 | The line leaves it before the lip |

The contract wants every rival to fly every kicker on every pass (`rivalSpectacle`).
- **The tow** becomes 8 m centred, covering −4 … +4 over its whole slope.
- **The plates** become full width.

How each kicker is dressed:
- **The tow:** two tow trucks side by side, flatbeds lowered, with a steel plate bridging them.
- **The plates:** a full trench across Pier Street, plated over and bent up by the steam main.

**Flight length by car** (D = clamp(70 · wingLift · v / 35, 30, 90)):

| Lip speed | albatross 1.0 | kittiwake 1.25 | skua 1.2 | shearwater 1.1 | gannet 1.05 | puffin 0.95 | petrel 0.85 | cormorant 0.8 | Air |
|---|---|---|---|---|---|---|---|---|---|
| Bascule, 142 km/h | 79 m | 90 | 90 | 87 | 83 | 75 | 67 | 63 | 2.0 s |
| Bascule, 153 km/h | 85 m | 90 | 90 | 90 | 89 | 81 | 72 | 68 | 2.0 s |
| Tow and plates, 120 km/h | 67 m | 83 | 80 | 73 | 70 | 63 | 57 | 53 | 2.0 s |

Every kicker flight earns the crowd's "big flight" cheer (air ≥ 1.8 s).

**The gates** (LAYOUT's geometry, with the contract's flights):

| Gate | Lip → landing | Span | Apex | Mid-glide line | Full dive (−6 m) | With the ring's easing | Air at 70 / 50 m/s | Line vy at landing, 70 m/s |
|---|---|---|---|---|---|---|---|---|
| **Ferry Slip** (sprint gate 0, right lane) | 436 → 842 | 225.4 m | 6.3 m (terrain) | 12.1 m over the slip's water | 6.1 m | 10.1 m | 3.2 / 4.5 s | −2.9 at t .95, −0.2 at t 1.0 |
| **Lumen Leap** (sprint gate 1 and circuit gate 0, left lane) | 3,078 → 3,476; 2,277 → 2,675 | 239 m | **10.5 m** (`minApex`; terrain 5.0) | 24.3 m over the El at t 0.50 | 18.3 m | 22.3 m | 3.4 / 4.8 s | −4.7 at t 1.0 (−6.5 at t .98) |

**The Leap over the El, at each apex:**

| Apex | Line over the El | Girders (12.9 m) below | Railings (14.1 m) below | Train roof (15.6 m) below | Full dive over the roof | Dive with the ring's easing, over the roof |
|---|---|---|---|---|---|---|
| 5 (terrain only) | 18.8 | 5.9 | 4.7 | 3.2 | −2.8 (through it) | +1.2 |
| 9 (LAYOUT) | 22.8 | 9.9 | 8.7 | 7.2 | +1.2 | +5.2 |
| 10 | 23.8 | 10.9 | 9.7 | 8.2 | +2.2 | +6.2 |
| **10.5 (proposed)** | **24.3** | **11.4** | **10.2** | **8.7** | **+2.7** | **+6.7** |
| 12 | 25.8 | 12.9 | 11.7 | 10.2 | +4.2 | +8.2 |

**Why 10.5.**
- 10.5 is the smallest apex that keeps the railings 10 m under the line: the framework's check-world rule b, for
  things under a glide.
- The train is a moving, non-colliding prop (LAYOUT §6 #8), so its roof isn't held to rule b.
- The landing's vy doesn't depend on the apex: the apex term's slope is zero at t = 1. So 10.5 costs nothing at the
  landing. At t .98 it adds 0.1 m/s.

### 2.2 What each flight shows

| Flight | The view | The skill in it |
|---|---|---|
| **The Ferry Slip** (gate; sprint 436 → 842, 12.9–17.2 s) | Off Wharf Road's river-side lane, out over 60 m of black water at 12 m. The lit ferry's top deck is 16.5 m to the left, its passengers waving. The Slip Ring sits at mid-glide, and the Granite Bridge's east tower grows dead ahead with its necklace lights. The fireboat's water arcs downstream. ATMOSPHERE's ferry horn sounds at s 416, so it lands on the launch. | **The teaching gate.** The landing line is level (vy −0.2 at 70 m/s), so perfect landings come easily. Dive from t .35 for speed; the ring's easing holds a diver at 10.1 m through the ring. Then the Quay's open edge (H1) and the Dock Street braking zone (H3). |
| **The Gowan Canal bascule** (kicker; sprint 1,430, 38.7 s) | Up the lifting steel leaf: warning lights, the bell ringing (ATMOSPHERE), the operator's barrier arms raised. Off its tip 2.5 m above the east bank, over the red tug waiting in the canal. Ahead lie Dock Street's warehouses and Downtown Brooklyn's towers; the Heights' brownstones are on the bluff to the right. | A full-width ramp: everyone flies it, rivals too, in a pack of six. Land straight for the burst, then brake for Anchorage Road's r 28 left 80–115 m after the landing (H3, C3). |
| **The Lumen Leap** (gate; sprint 3,078 → 3,476, 72.3–75.7 s; circuit 2,277 → 2,675, each lap) | Off the stone viaduct's left lane at 250 km/h. 24 m over the El as a silver train passes beneath (timed, 5.3), through the Lumen Ring, between the two 150 m screen towers (22.5 m either side). Then down into Lumen Square: the six screen blocks, the neon koi, and the landing crowd under the south tower. | Hold the line or dive. A full dive passes 2.7 m over the train (6.7 m with the ring's easing). The landing is perfect-able only near the line (vy −4.7 at 70 m/s against −5). The burst carries the car over the line 120 m on. |
| **The tow flatbeds** (kicker; circuit 490, about 20.6 s each lap) | Up two lowered flatbeds and across the Cedar Lane crossing 8–9 m up. Two queues of yellow cabs below are held at a red light, honking (ATMOSPHERE: 25 m at closest). Cast-iron lofts line both sides, and the El's green girders cross the end of Clock Street ahead. | The flight lands at s 543–573, right over the crossing's far side. Then Iron Corner's r 28 right at 728. |
| **The steam plates** (kicker; circuit 1,176, about 43 s each lap) | Off steel road plates bent up over the steam-main trench, through steam column #13 and the **Steam Ring**: r 3, 8 m up, 24.5 m past the lip. Pier Street runs east to the river, and across it the Heights' roofline glows. At dawn the sun stands in the ring (1.2). | **The skill ring.** It's smaller than the default (r 3 against 4.5), but it is on the nominal line, so a straight flight takes it. Then River Drive's r 28 left at 1,440 and its open edge (H2). |

### 2.3 Rings

| Ring | Route data | Centre (x, y, z) | Height | r | Taken by |
|---|---|---|---|---|---|
| **Slip Ring** | sprint `{ gate: 0, t: 0.5 }` | (253.6, 12.1, −213.1) | 12.1 m over the slip's water; 49 m west of the ferry | 4.5 | every Slip flyer: it is on the rivals' line |
| **Lumen Ring** | sprint `{ gate: 1, t: 0.5 }`, circuit `{ gate: 0, t: 0.5 }` | (−640.4, 24.3, 2.6); circuit (−640.4, 24.3, 2.8) | 18.8 m over the street, 10.2 m over the El's railings | 4.5 | every Leap flyer |
| **Steam Ring** | circuit `{ ramp: 1, t: 0.35, r: 3 }` | (−521.9, 13.4, 650.0) | 8.0 m over Pier Street | 3 | a straight plates flight |

LAYOUT's hand-placed rings are replaced:
- the Slip Ring was r 6 at (253.5, 12.1, −215);
- the Lumen Ring was at y 22.8, with apex 9;
- the Steam Ring was r 2.5 at y 9.4, z 646.6, in the left lane.

The new centres sit on the contract's resolved lines, so `validateRings` passes:
- each is within lean + r − 0.5 of its line, and within ±4 m vertically;
- each route has 2 rings (4 allowed), and no flight has more than 1 (3 allowed).

Each ring pays +3 m/s, 300 points, a chime and +0.25 s of landing burst.

A third sprint ring over the canal at the bascule is possible (`{ ramp: 0, t: 0.5 }`). It's left out, to keep the
bascule a clean, full-pack flight.

### 2.4 Checkpoints (`edges.ts`)

**Sprint:** 356, 856, 996, 1,316, 1,636, 1,956, 2,276, 2,596, 2,916 and 3,596.
- They are clear of every flight.
- The bascule's span (1,415–1,535) falls between 1,316 and 1,636.
- 856 and 996 are on the Quay, after the Slip's landing.

**Circuit:** 300, 600, 900, 1,200, 1,500, 1,801, 2,101, 2,689 and 0.
- **1,200 lies inside the plates' flight** (lip 1,176, landing 1,229–1,259).
- That's harmless as long as the race keeps counting road progress during ramp flights, which it does: the car stays
  over the road, and `nearestLocal` follows it.
- If the build adopts LAYOUT's rule (no checkpoint within a ramp's [lip − 6, landing + 6]), skip ramp spans when
  placing checkpoints. That moves this one to about s 1,290.
- 600 is 21 m clear of the tow's latest landing (573) plus 6 m.

---

## 3. Hazards

Respawns stay the engine's own:
- off the road, or `surface === 'water'`, means back on the road behind the last road sample at half speed. That costs
  several seconds and loses any race-8+ race;
- a gate flight that touches water, or anything off the corridor before t 0.6, is rescued to the gate's landing.

| # | Hazard | Where | What happens | Design response |
|---|---|---|---|---|
| H1 | **The Quay's open edge** | sprint, right side, 872 (**proposed 900**) to 1,066 | 7.5 m of granite apron with bollards, then a 5 m drop into the river. The Slip lands at 842 at 180–250 km/h, with a 1.75–2.25 s burst. | **Start the open edge at 900.** A crooked landing then meets 58 m of guardrail first; the landing clamp already keeps landers within ±3.9 m of the centre. An overshoot at the end of the Quay crosses the road edge at s 1,075–1,083 whatever the braking point (1,000–1,050), past the open edge's end, so it hits concrete, not water. Keep the end at 1,066. 166 m of open edge remain. |
| H2 | **River Drive's open edge** | circuit, right side, 1,474 (**proposed 1,500**) to 1,675 | The r 28 left at 1,440–1,470 (apex 50 km/h, line at −7.3) exits wide to the right while accelerating to 159 km/h by 1,620. 5 m of quay, then the river. | **Start it at 1,500**, so the exit's widest early metres keep their rail. The line is back to −0.2 by 1,560 and never goes right of the centre. 175 m of open edge remain, the circuit's thrill. |
| H3 | **Landing bursts into braking zones** | the Slip's landing (842) → Dock Street (1,056, 80 km/h); the bascule's landing (about 1,510) → Anchorage Road (1,610, 74 km/h); the circuit Leap's landing (2,675) → Lantern Avenue's r 28 at s 92 next lap | The automatic burst covers 90–150 m and pushes against the brakes. From a 60–70 m/s landing at 842, braking to 22 m/s (80 km/h) needs 163–232 m dry, or 204–290 m wet (grip 0.80), against 214 m available. At the Leap on the circuit, 50 m/s down to 20.5 needs 109 m dry and 137 m wet, against 212 m less the burst's 88. | **C3: no burst thrust while brake ≥ 0.5** (the burst's seconds still run out). The Quay's end is concrete (H1), and Anchorage Road and Lantern Avenue have walls. Test: impacts over 3 m/s in s 842–1,090 and 1,500–1,640 average at most 1 a race. |
| H4 | **A refused Leap** | sprint 3,078 and circuit 2,277; the exit ramp's r 22 right 34 m after the lip | A car refused at 250 km/h meets the solid holographic barrier, then a corner it can't make. | With free gates only a bad angle (> 0.38 rad) or < 22 m/s refuses, and the kicker is on a straight, so only a spin does. Keep the HUD's "Bad angle" and the radio's refusal line. The stone wall takes the hit; nothing falls. |
| H5 | **A refused Slip** | 436; the Terminal Loop's r 22 left 28–64 m after the lip | The same, at 186 km/h | The same. The Slip crowd stands behind concrete. |
| H6 | **The El train under the Leap** | t 0.5 | — | Not a collider (LAYOUT §6 #8). A full dive passes 2.7 m over its roof, or 6.7 m with the ring's easing. |
| H7 | **Wet grip and cobbles** | `RAINLIGHT` wet 0.7 → grip 0.80; the Bends' cobbles | Braking distances grow about 25 %. | The AI scales its speeds by √grip. LAYOUT's fallback stays: wet 0.55 (grip 0.85) with visual-only wetness if playtests call race 1 slippery. New York's races are race 8 or later, so keep 0.7. |
| H8 | **The bascule's 2.5 m step** | the leaf's tip, 1,430 | A car under the wing speed (22 m/s) hops off it without the wing. | Only after a crash in the Bends. A 2.5 m drop onto Dock Street is survivable; there's no water there. Guardrails on both sides, 1,384–1,436. |
| H9 | **The viaducts' gate gap** | the Leap's left lane, 3,078 and 2,277 | Through the gap without the gate, a car would fall 15 m into the square. | The holographic barrier is solid for unlatched cars (today's code), and the safety net rescues a flyer touching anything before t 0.6. |

**Overhead items in the ramp flight zones.** `rampFlightZones` are s − 15 to s + 105, the whole road, up to 12 m. Items
inside them need an underside at least road + 16 m.
- **Tow (circuit 475–595):** Cedar Lane's two signals, at (−850, 290) and (−830, 310), stand at s ≈ 546 and 566, lat
  ∓10. Their mast arms must point along Cedar Lane, never over Clock Street. No banner or wire crosses Clock Street
  there.
- **Plates (1,161–1,281):** the street works' barrels and the striped steam stack stand off the asphalt. Steam emitter
  #13 is particles only.
- **Bascule (1,415–1,535):**
  - no overhead beam or portal over the leaf;
  - the operator hut (s ≈ 1,370) is outside the zone;
  - its barrier arms stay vertical while racing.
- **Glide lines:**
  - the ferry stands 16.5 m from the Slip's line (≥ 12.6 needed);
  - the Lumen Gate towers stand 22.5 m from the Leap's line (≥ 20 for landmarks);
  - the Terrace Building's roof is 27.6 m from it.

---

## 4. Crowds

Spots for sound and cheers, in `CrowdSite` form. The contract adds automatic spots:
- the start and the finish (1);
- gate lips (0.8);
- ramp lips (0.7).

Proximity is `smoothstep(220, 30, d) · size`.

```ts
// ny-rainlight: automatic at start 36, Slip lip 436, bascule 1430, Leap lip 3078, finish 3596; plus:
crowds: [
  { x: 303, z: -215, size: 0.6 },   // the ferry's top deck: passengers waving 49 m from the Slip Ring
  { x: 508, z: 0, size: 0.5 },      // the Brooklyn market under the approach arches (s ≈ 2,050); cars pass 15 m overhead
  { x: -760, z: 35, size: 1 },      // the Leap's landing crowd under the south screen tower, 35 m from the landing
],
// ny-lumen: automatic at the line 0, tow 490, plates 1176, Leap lip 2277; plus:
crowds: [
  { s: 250, side: -1, size: 0.6 },  // Lantern Avenue's theatre crowd under the east marquees
  { x: -760, z: 35, size: 1 },      // the landing crowd
],
```

**Already covered by the automatic spots:**
- the Leap's roof-terrace crowd at (−560, 42) is 53.6 m from the lip's spot;
- the Slip crowd at (300, −320) is 49 m from the Slip lip's spot.

**Visual crowds** (LAYOUT 2.4; umbrellas in the rain, ATMOSPHERE 8.5):

| Crowd | Where | Size |
|---|---|---|
| start | the loading dock, left of the grid | 40 × 4 |
| Slip | the quay, left of the lip | 30 × 12 |
| the ferry's top deck | — | — |
| the Leap | the roof terrace, level with the flight at 22 m | 40 × 14 |
| landing | under the south screen tower | 30 × 8 |
| finish | both sides of the line | 40 × 6 each |

**Cheers** use the contract's levels:
- green light 0.8;
- gate launch 0.6;
- big flight 0.7: every New York flight qualifies;
- the player's clean landing 0.5;
- P1 1.0.

**New York adds** (ATMOSPHERE's sounds, all already specified there):
- the ferry's horn at s 416, as the Slip launches;
- the cabs' horns under the tow flight;
- the bascule's bell;
- the pigeons taking off as each car passes the Lumen Ring.

---

## 5. The signature moment: the Lumen Leap

### 5.1 Live races: no cuts

The player steers and dives in the air, so a live race never cuts away from the chase camera. The contract's glide
framing pulls the camera back (×1.75 distance, +1.6 m height, FOV +9, and +4 more when diving). The moment is staged
inside that frame.

Times are the sprint's ideal line. The circuit is the same each lap, from 74.6 s on lap 1.

| When | Event | What happens |
|---|---|---|
| about 69.0 s (s 2,858, 220 m before the lip) | the player latches the gate | The kicker starts rising in the left lane as the car leaves the bridge's west anchorage. The Terrace crowd stands. The El train is placed to arrive under the line with the leader (5.3). |
| 72.3 s (lip, s 3,078) | launch | 'Wing out!', the gate cheer (0.6). The 150 m screen towers fill the frame ahead, both showing the race feed (High) or the leaderboard. |
| 74.0 s (t 0.5) | over the El | The Lumen Ring: chime, +3 m/s, 'Ring +300'. The train slides beneath, with third-rail flashes. Pigeons burst off the El's station roof. |
| 74.7 s (t 0.71) | between the towers | 22.5 m from each tower's inner face. The screens' light washes over the car. |
| 75.7 s (s 3,476) | landing in Lumen Square | Clean or perfect: the burst, the landing crowd's cheer (0.5), the square's bass. |
| 79.8 s | the line, 120 m on | The burst carries the car over the line. The finish stands both sides; P1 cheer 1.0. |

**Rejected:**
- a slow-motion beat at the ring: it would take control away mid-flight, and replays do it better;
- screens that show the player's own car live in the chase view: a render target costs a pass. That's High only, as
  LANDMARKS has it.

### 5.2 Replays (`setPieces`, each used once per replay when the leader passes `s`)

| Route | `s` | Kind | Camera | Frame |
|---|---|---|---|---|
| ny-rainlight | 436 | `glide` | The ferry's top deck at (303, 16, −215), following the leader | The cars cross the slip 49 m away at eye level, through the Slip Ring, the east tower behind them, passengers in the foreground. |
| ny-rainlight | 930 | `tunnel` | The Quay under the bridge's east side span at (250, 7, 15), looking north up the Quay | The pack comes out of the light under the deck 19 m overhead, spray off the wet granite, the river open on the left of frame. |
| ny-rainlight | 1,410 | `crane` | (585, 55, 250), high over the canal's south bank, looking north-west down at the leaf | The leaf lifting, the tug below, the pack launching off the tip in a line. |
| ny-rainlight | 3,070 | `low` | The El's other track bed at (−634, 12.5, 45), looking north and up | The train comes toward the lens on the next track; the cars cross 12 m overhead, right to left, through the Lumen Ring; the screen towers glow beyond. |
| ny-lumen | 470 | `crane` | (−835, 40, 340), over Cedar Lane south of the crossing, looking north | The tow flight across the crossing over both cab queues, roof lights below. |
| ny-lumen | 860 | `tunnel` | Iron Avenue under the El at (−649, 6.5, 520), at the kerb between two columns, 100 m ahead of the leader, looking north | A tunnel of green columns, sparks from a train above, the cars weaving between the column lines. |
| ny-lumen | 1,176 | `glide` | Beside the Steam Ring at (−522, 14, 662), following the leader | The cars punch through the steam column and the ring, the steam swirling round them. |
| ny-lumen | 2,270 | `low` | As the sprint's El camera | The Leap on lap 1. Later laps use the director's usual `glideSide` and `glideFront`. |

**TV planner bands** (LANDMARKS) keep the cameras out of:
- the El's girders (x −646 … −634, y 10.7–14.1), except the track bed;
- the ferry's superstructure;
- the bascule's counterweight pit.

**The circuit intro.** If the replay starts with an establishing shot, use the `crane` over Cedar Lane at s 0, or the
square from the Terrace roof.

### 5.3 The timed El train

LAYOUT §6 #8: one four-car merged mesh runs south on the El at 18 m/s.
- While the leader is within 600 m of the Leap's lip, the train's middle car is held at 18 m/s × (the leader's time to
  reach x −640) north of z 0, so it passes under the flight line as the leader flies over.
- Otherwise it runs its loop.

**Make it a function of the leader's recorded progress, not of wall time,** so that replays (which replay the leader)
show the same pass.

**By preset:**
- **Medium and up:** the train every lap.
- **Low:** LANDMARKS keeps one train, so the timing works there too.
- **High:** a second train runs north on the other track, on its own loop, never timed. The `low` camera's track bed is
  the timed train's other track, so the second train must not be scheduled through the camera at s 3,070 / 2,270.

### 5.4 Trailer shot list (New York's segment, about 15 s)

| # | Length | Shot | Event and time of day |
|---|---|---|---|
| 1 | 2.0 s | The title camera on Ropewalk's grid: rain through the street lamps, steam between the rows, umbrellas, the Aurelian's lanterns at the end of the canyon | Rainlight Run, 19.3 h |
| 2 | 1.5 s | The chase camera swinging onto Wharf Road: the skyline across the river, ORBELLA SUGAR's red sign overhead | Rainlight Run |
| 3 | 2.5 s | The ferry-deck `glide`: three cars through the Slip Ring, passengers waving, the tower beyond | Rainlight Run |
| 4 | 1.5 s | Bumper camera on the Quay under the bridge, spray, the river with no wall | Rainlight Run |
| 5 | 1.5 s | A drift at the Jog: NIGHTJAR NOODLES' neon on wet cobbles, steam | Rainlight Run |
| 6 | 2.0 s | The crown, looking west: the sun inside the arch, the deck turned gold, cables back-lit | Arch Sunset, 18.8 h |
| 7 | 3.0 s | The Leap: the El camera (the train toward the lens, cars overhead through the ring), then a cut on the ring to the Terrace roof for the landing in the square | Lumen Nights |
| 8 | 1.0 s | The finish: the stands, the screens' leaderboard, the P1 cheer | Lumen Nights |

Capture with the replay director's set pieces plus photo-mode positions. No new camera code is needed.

---

## 6. Photo-mode spots

The photo place reads "Rainlight Run, New York" or "Lumen Loop, New York" (framework 1.8).

| # | Spot (x, y, z) | Look | Best event and time | In frame |
|---|---|---|---|---|
| 1 | (575, 7, −482), behind the grid on Ropewalk Street | west | Rainlight Run, the grid (19.3 h) | Six cars' tail lights in the rain, steam between the rows, umbrellas on the loading dock, the Aurelian's four lantern rings on the axis 2 km away |
| 2 | (262, 12, −545), the refinery's quay under ORBELLA SUGAR | south | Rainlight Run, 8.7 s | A car out of the Ferry Landing sweep, the red sign's reflection on the wet road, the bridge and the skyline across the river |
| 3 | (303, 16, −215), the ferry's top deck | west | Rainlight Run, 13–15 s | Cars through the Slip Ring at eye level, waving passengers, the east tower behind |
| 4 | (246, 6.8, 18), the Quay's granite apron under the bridge | north | Rainlight Run, about 19 s | Cars under the deck 19 m overhead, spray, bollards and no wall, the tower's foot in the river |
| 5 | (420, 6.2, 168), inside the Jog's first corner | north-west | Rainlight Run, about 30 s | A drift on wet cobbles through manhole steam, the neon on the road |
| 6 | (560, 10.5, 226), the tug's wheelhouse roof | north-east | Rainlight Run or Arch Sunset, 38.7 s | The car leaving the leaf's tip above, the warning lights, the tug's deck |
| 7 | (0, 31.6, −3), on the deck at the crown | west | Arch Sunset, 18.75–18.85 h | The sun inside the west arch, the gold wet deck, back-lit cables, the Lumen Gate in the arch |
| 8 | (215, 93, 10), on the east tower's top | west, down | Lumen Nights or Rainlight Run | The pack crossing the crown 63 m below, the necklace lights, the river, the skyline |
| 9 | (−634, 12.5, 45), the El's other track bed | north and up | Lumen Nights, the Leap | Cars 12 m overhead through the Lumen Ring, the train coming at the lens, third-rail flashes |
| 10 | (−560, 23.5, 50), the Terrace roof among the crowd | west | Lumen Nights | Cars launching past the crowd at eye level, the screen towers ahead |
| 11 | (−905, 6.2, 12), just past the finish line | east | any finish | Cars landing 145 m away under the screen towers, the landing crowd, the stands |
| 12 | (−994, 6.5, 120), Lantern Avenue | south | Lumen Nights | Theatre marquees both sides (THE TIN LIGHTHOUSE, SEVEN BELLS), the Clockworks' lit faces, Vela's sail crown |
| 13 | (−838, 7.5, 345), Cedar Lane south of the crossing | north | Lumen Nights, about 20 s | A car flying the crossing 8 m up over the cab queues |
| 14 | (−638, 6.6, 610), Iron Avenue under the El | north | Iron & Steam | A tunnel of green columns, sparks, headlights on the wet road |
| 15 | (−580, 7.5, 652), Pier Street behind the plates | east | Steam at Sunrise, lap 2 (6.63 h) | The car's silhouette launching through the Steam Ring with the sun inside it, the steam lit gold |
| 16 | (−243, 6.2, 590), River Drive's open quay | north | Lumen Nights, or the Silver Noon time trial | The car on the open edge; the Granite, the Riveter and the Northgate Arch stacked up the river |

---

## 7. AI and difficulty concerns

All of today's gate logic was read in `race.ts` (read-only):
- **`assignRivalGates`** gives a rival a gate when its lip is 80–170 m ahead of the rival. That needs all of:
  - `RIVAL_GATE_GAP` = 8 s since the last rival launched there;
  - **one at a time**: no other rival lined up and not yet gliding;
  - the player not within `RIVAL_CLEAR` = 320 m of the lip unlatched.
- **`RIVAL_YIELD`:** a lined-up rival drops the gate if the player is within 140 m of the lip, unlatched.
- **The player** latches at 220 m under the contract's free gates (A2). From then on, rivals are not blocked by
  `RIVAL_CLEAR`.

Boost, ramps and the contract aren't in today's code, so re-run every check below on the merged gameplay branch.

**7.1 The gates are worth far more than any margin.**

| Gate | Air (ideal clock) | Detour by road | Saved |
|---|---|---|---|
| Slip | 4.3 s | 20.7 s (406 m) | about 16 s |
| Leap, sprint | 3.4 s | 17.6 s | about 14 s |
| Leap, circuit, each lap | 4.8 s | 17.8 s | about 13 s |

- LAYOUT's `glidegain` gives 13.3 s and 9.7 s at the old 30 m/s glide.
- The pilot's margin is about 1.3 %: 1.0 s on the sprint, 3.2 s over the finale. **A missed gate costs 4–16 times the
  margin.**
- Gates are free and the player always latches (A2), so the player flies every gate. Every rival denied a gate drops
  out of contention.
- So **who wins in New York depends on how many rivals today's gate rules let fly**, not on pace.

**7.2 The Slip lets one rival fly (contract ask C2).**
- The Slip comes 12.9 s after a standing start, with all six cars within about 2 s.
  1. The first rival in its 80–170 m window gets the gate; "one at a time" then blocks the rest.
  2. When it launches, `RIVAL_GATE_GAP` blocks any other rival for 8 s.
  3. By then the pack is past its windows.
- So **one rival flies the Slip, and four take the Terminal Loop and lose about 16 s at 13 s into the race**. That is
  the opposite of "five rivals using the wing fully".
- The Leap repeats it on every pass for any rivals within 8 s of each other.

**C2:** two optional fields on `WingGateDef`:
- `rivalGap?: number`: seconds between rival launches, default `RIVAL_GATE_GAP`;
- `stream?: boolean`: several rivals may be lined up at once, default false.

New York sets `{ rivalGap: 1.0, stream: true }` on both gates.
- The kicker stays up while any lined-up rival is on its last 90 m. `rivalWants` already loops over all rivals.
- `RIVAL_CLEAR` and `RIVAL_YIELD` stay. They protect a player who can't glide, which with free gates means a refused
  player.
- **Test:** at Normal over 10 seeds, at least 3 rivals fly the Slip and at least 3 the Leap in each race.

**7.3 Rivals brake after every gate landing (contract ask C5).** The speed profile at each landing is the detour's
corner-exit speed, because the profile is built along the road (`landprof.ts`).

| Landing | Profile at the landing | Profile 120 m later |
|---|---|---|
| Slip, s 842 | 97 km/h | 167 km/h |
| Sprint Leap, s 3,476 | 64 km/h | 151 km/h |
| Circuit Leap, s 2,675 | 63 km/h | 151 km/h |

- The forward (acceleration) pass at 6 m/s² sets those numbers. The road ahead is straight.
- A rival lands at 180–250 km/h. Its target is the minimum of the profile over its look-ahead, so it brakes to about
  100 km/h on a straight, while the player keeps the speed and the burst.
- That hands the player an estimated 1–2 s per rival per landing. It also makes rivals look broken on the most-watched
  frames.
- **C5, the carry rule:** for 150 m after a gate landing, the AI uses a brake-only profile: the backward pass alone, the
  speed it must be at for the corners ahead. `Track` keeps that second array.
- It applies in every city whose gate lands after a slow detour corner.
- **Test:** rivals' mean speed over the 120 m after each landing is at least 90 % of a player holding the line.

**7.4 Lane kickers (fixed in section 2).** LAYOUT's tow and plates sat off the racing line, so rivals would have missed
them. "Ramps throw everyone" only if everyone touches them. Both are now on the line.

**7.5 Diving over the El.** Rivals always dive at gates from t .35, and the Leap crosses the El at t .50.
- With `minApex` 10.5, a rival's dive with the ring's easing passes 6.7 m over the train's roof.
- A player diving off the ring's line passes 2.7 m over it. That's spectacular and harmless, since the train is not a
  collider.
- The dive's 3 m floor uses `track.ground`, which ignores the El. So **don't add the El to `ground()`**; if it's ever
  made solid, revisit this.

**7.6 The open edges.** The racing line keeps left, away from the river, on both edges (`edges.ts`):
- **The Quay:** −2.3 to 0 from 840 to 980, then −6.7 at the turn.
- **River Drive:** −7.3 at the apex, and −0.2 by 1,560.

So rivals go in only if punted. B4's fair contact means they can't punt the player in.

**Test:** water respawns average under 0.2 a race at Normal over 10 seeds.

**7.7 Judges who skip ahead.** With `unlockAll` (Settings), a judge can start New York cold, at the 0.930–0.935 tier,
where the pilot wins by about 1 s.
- The perfect run (B5) is offered after 3 losses, and it flies every gate.
- Make sure New York's events show it. If the jam build exposes a difficulty choice, Easy (0.97) is the judges' setting.

**7.8 Arch Sunset needs the gates.** Without them the sun wins (108.6 s against 100). With one, Bronze; Gold needs both
and a clean run (1.3).
- No refusals happen on the line: 186 km/h at the Slip and 253 km/h at the Leap, against a minimum of 22 m/s.

**7.9 The bascule's burst.** Everyone, rivals included, lands at about 1,510 with a burst, 100 m before Anchorage Road's
r 28 left.
- At the ideal line's 142–153 km/h, braking to 74 km/h takes 72 m dry.
- A 1.75–2.25 s burst covers 70–95 m first. So without C3, rivals overshoot into the wall at 1,610.
- C3 applies to every car.

**7.10 Iron & Steam's targets.** These come from the career's drift calibration.
- Run the calibration with the four zones of section 2. The detour zone exists only in the drift event's scoring; it
  is a road like any other in races.
- Check that the best score uses Cannon Street and a good second score flies the Leap, so the choice is real.

---

## 8. The first 30 seconds

From the title screen: the title camera is `rig.hero()` on the Drive event's grid.

**Proposed `title: { side: 1, lookUp: 1.4 }`:**
- The camera stands ahead of the car on the road's right (north), looking back east-south-east down Ropewalk Street.
- Behind the car: the start crowd's umbrellas on the loading dock, steam from the manhole between the rows, and the
  canyon's lit windows, fire escapes and water towers. They sweep across as the hero camera swings.
- The 1.4 m look-up takes in the water towers and the rain falling through the street lamps.

There is no intro flyover: Drive, then a 3.2 s countdown, then racing.

**How this race starts:**
- New York isn't career race 1, so the boost bar starts at 0 (A1).
- The tips (`boost1`, `ramp1`, `fly1`, `drift2`, `gate2`) were seen in Japan, so none plays.

Times are the ideal line in Rainlight Run, from the green light.

| Time | s | What happens |
|---|---|---|
| −3.2 to 0 | 36 | Countdown in the brick canyon at dusk: rain streaking through the headlights, the road shining like a mirror, steam between the rows, the crowd under umbrellas. The Aurelian's four amber lantern rings sit right on the axis above the end of the street. Radio `start_ny-rainlight`. |
| 0–8.7 s | 36–252 | Flat out down Ropewalk to 127 km/h. The spray of the cars ahead; lamp streaks sliding down the wet road. At about 7.7 s (s 216) the Slip's kicker starts to rise, out of sight round the corner. |
| 8.7 s | 252–334 | **The reveal.** The Ferry Landing sweep (r 52 left) turns onto the river: the whole skyline across the water, the bridge's tower 5° right, ORBELLA SUGAR red overhead. A drift here puts the first boost in the bar. |
| 10.8–12.9 s | 334–436 | Wharf Road at 158–186 km/h. The kicker glows in the river-side lane; the Slip crowd waves on the left. The ferry's horn sounds at s 416. |
| 12.9 s | 436 | **The Slip.** 'Wing out!' and the gate cheer. The pack flies together (with C2): six wings over the black water. |
| about 15.0 s | — | **The Slip Ring** at 12 m beside the ferry's waving top deck: chime, +3 m/s, 'Ring +300'. Dive for speed; the ring holds the diver at 10 m. |
| 17.2 s | 842 | **Landing** on Wharf Road: clean or perfect, the burst, the landing cheer. Then the Quay: granite, bollards, the river on the right with nothing between. |
| about 19–20 s | 932–954 | **Under the Granite Bridge**: the deck 19 m overhead, the tower's foot 25 m off in the river, the cars' noise echoing off the girders (ATMOSPHERE's echo), the fireboat's lit arcs downstream. |
| 23.3 s | 1,056 | Hard on the brakes at the end of the Quay (C3 stops the burst fighting them). Into Dock Street. |
| 23.4–30 s | 1,026–1,250 | **The Belgian Block Bends:** cobbles, manhole steam, NIGHTJAR NOODLES' neon on the Jog's corner. The first drift zone; the bar fills toward its first use on Dock Street's straight. |

**By 30 s the player has had:**
- the canyon, and the skyline reveal;
- a flight over water through a ring, past a ferry;
- the bridge from below, and a river edge with no wall;
- a drift in neon and steam, and a filling boost bar.

Still to come:
- the lifting bascule (38.7 s);
- the Anchorage Curve's long drift;
- a boost across the bridge at 270 km/h;
- the Lumen Leap (72.3 s) and the finish in the square (79.8 s).

---

## 9. Performance plan by quality level

**Budget** (framework): on Medium, B ≈ 200 draw calls and 300–500k triangles for the whole scene, cars and effects
included.
- Low ≤ 0.8 B, High ≤ 1.2 B, Ultra ≤ 1.45 B.
- Triangles at most the baseline + 5 % (Low, Medium) or + 10 % (High, Ultra).
- The coast's Medium race baseline is 176 draws and 595k triangles.

**New York's own content** (the other three documents):

| Source | Medium | Low |
|---|---|---|
| LANDMARKS 8, architecture | 15–25 draws + 6–8 shadow draws, 60–110k triangles. Textures about 31 MB, generated at load | about 15 draws, 25–50k triangles |
| ATMOSPHERE 11, on top | 5.9 draws on average, 13 at worst (14 at dawn, with the mist); 10–22k triangles | 2.9 / 10 draws |
| LAYOUT 7's reservation | 42–46 draws, 260–290k triangles | — |
| **Gameplay** (contract A7) | **3 draws, under 3k triangles:** one merged kicker mesh (1 on the sprint, 2 on the circuit, about 200 triangles each); one instanced ring draw (2 tori of about 512 triangles); one instanced draw for the boost flames | the same |

Architecture (≤ 110k), atmosphere (≤ 22k) and gameplay (< 3k) put New York's own content at about 135k triangles at
most: half of LAYOUT's reservation. LANDMARKS also frees 12–16 draws inside it.

**Medium, worst gameplay views (estimates):**

| View | Common | Architecture (main + shadow) | Atmosphere (rain, steam, streaks, beams, small life; trees) | Crowds | Gameplay | Shadow casters (cars + trees) | Draws | New York's triangles |
|---|---|---|---|---|---|---|---|---|
| The grid in the canyon, 6 cars, rain and steam | ≈ 93 | 22 + 7 | 5; trees 2 | 1 | 1 | 6 + 2 | **≈ 139** | ≈ 90k |
| The Slip: the whole skyline, the bridge, the ferry, the ring | ≈ 93 | 25 + 8 | 5; 2 | 2 | 3 | 6 + 2 | **≈ 146** | ≈ 120k |
| The crown looking west, 6 cars boosting (the widest view) | ≈ 93 | 25 + 8 | 5; 11 (max) | 0 | 3 | 6 + 5 | **≈ 156** | ≈ 130k |
| The Leap: 6 cars over the El, the train, the screens, three crowds | ≈ 93 | 25 + 8 | 5; 4 | 3 | 3 | 6 + 3 | **≈ 150** | ≈ 135k |
| Pier Street at dawn: mist, doubled steam, the Steam Ring | ≈ 93 | 22 + 7 | 6; 4 | 0 | 3 | 6 + 3 | **≈ 144** | ≈ 105k |

- **"Common"** is ≈ 93: terrain near and far ≈ 38, road, barriers and gantries ≈ 15, six cars ≈ 36, sky and horizon 3,
  water 1–3 (as Madrid uses).
- **The glow sprites** (one draw) are inside the architecture column, as LANDMARKS counts them.
- **Every view** stays under about 160 draws, leaving 40 for the HUD, post-processing and the unexpected.
- **Triangles:** New York's own 90–135k replaces the coast's scenery (about 260–290k), so the whole scene stays under
  the coast baseline. It comes nowhere near baseline + 5 %.

**Shadows** follow the preset's map and extent: Low 1024 / 45 m, Medium 2048 / 60 m, High 2048 / 75 m, Ultra
4096 / 90 m.
- **Casters:** the cars, the nearest trees (Low ≤ 15, otherwise ≤ 28), and LANDMARKS' district shadow proxies (its 6–8
  shadow draws). The El's columns and girders cast on High and up only. Detailed landmark meshes only receive.
- **Night and rain events** (four of the five): the key light is the low sun or the moon, so shadows are soft and faint.
  The visible shading comes from ATMOSPHERE's lamp pools and windows (shader terms, no draws).
- **Arch Sunset:** the sun at 3–5° throws shadows 300 m and more, outside every extent. Only the cars' contact shadows
  show.
- **The Silver Noon time trial** (C6): a 54° sun puts a flying car's shadow 15–20 m off on the deck, the slip or the
  square, as a free height cue.

**By preset:**

| Preset | Draws (worst view) | What changes |
|---|---|---|
| **Low** (≤ 160) | ≈ 115–125 | **Architecture** (LANDMARKS' Low list): L0 to 300 m, no frontage relief, prop L1 past 150 m, the backdrop without the far window pass. **LAYOUT:** cards only past 600 m; half the crowds; the train's interior lights off; the screens show a static frame; one El train, still timed (5.3). **ATMOSPHERE:** 1,000 raindrops; no splashes; steam is #13 only (the Steam Ring's column, which gameplay needs) plus the fireboat's arcs; reflection streaks 48 + 32; no beams, small life, mist, ripples or dynamic lights; trees 1.9 / 9. **Gameplay keeps all 3 draws:** kickers, rings and flames are the game. |
| **Medium** (≤ 200) | ≈ 139–156 | As in the table. |
| **High** (≤ 240) | ≈ 170–185 | L0 to 600 m (+4–8 draws); the second El train; the race-feed render target on the north screen; screens and neon animated at 30 fps; rain 4,000 plus 300 splash crowns; 13 steam vents; 300 leaves; trees 5.8 / 17; SSAO. |
| **Ultra** (≤ 290) | ≈ 185–205 | L0 to 800 m; 4096 shadow map, 90 m extent; rain 6,000 plus 500 crowns; 500 leaves; trees 7.7 / 24; lens drops. |

**If Medium misses 60 fps,** cut in ATMOSPHERE 11's order:
1. dynamic lights to High;
2. beams to High;
3. small life to High;
4. scenery distance −10 %;
5. rain 2,400 → 1,800.

Never cut the rings, the kickers, the timed train or steam emitter #13.

**Size.**
- Gameplay adds no files: ramps, rings and flames are procedural, and the radio lines are text unless the voice pass
  runs (about 20–40 kB each).
- New York's textures are canvas-drawn at load: about 31 MB of GPU memory, nothing on disk. Code is about 80–120 kB.
- The first playable frame stays well under 40 MB, and the build under 150 MB.

**Measuring.** Use the existing Medium performance-audit harness (headless Playwright with `--mute-audio`, reading
`renderer.info`) at the five views above. Freeze the race clock at:
- the grid;
- the Slip Ring (Rainlight Run, 15.0 s);
- the crown (64.9 s);
- the Lumen Ring (74.0 s);
- the plates on lap 2 of Steam at Sunrise.

---

## 10. Radio (optional text)

The framework looks radio lines up by event, then route, then city (`_ny`). These are offered for whoever writes
`cities/ny/radio.ts`. Speakers are the contract's: Tess (your crew chief) and the four voiced rivals. There are no lines for
Rook or Pia.

| Key | Speaker | Line |
|---|---|---|
| `start_ny-rainlight` | tess | "Streets are glass tonight. Fly the slip, then keep it off the river." |
| `start_ny-lumen` | tess | "The Leap comes round every lap. Don't leave it on the table." |
| `glideClean_ny-rainlight` | tess | "Down on the Quay. River's on your right and there's no wall. Stay left." |
| `glideClean_ny-lumen` | tess | "Over the El and through the ring. The whole square saw that." |
| `rampAhead_ny-rainlight` | tess | "Bridge is lifting. Stay flat, the leaf throws you." |
| `rampAhead_ny-lumen` | tess | "Flatbeds at Clock Street. Hit them straight, the cabs aren't moving." |
| `sunset_ny` | tess | "Sun's in the arch. Beat it to the square." |
| `flight_nyx_ny-lumen-nights` | nyx | "My city after dark. See you over the tracks." |
| `flight_dario_ny` | dario | "Tell me they put that on the big screen." |

---

## 11. Changes proposed to other documents and the contract

**To `LAYOUT.md`:**
1. **Ramps in the contract's form** (section 2):

   | Ramp | LAYOUT | Proposed | Why |
   |---|---|---|---|
   | Bascule (sprint) | len 40, h 2.6, full width | **len 30, h 2.5**, `profile: 'plane'` (C1). The leaf becomes 30 m, its hinge moves from s 1,390 to **1,400** (x 550.6), and the first 10 m become a fixed bascule pier over the counterweight pit. Lands at 1,493–1,520 depending on the car | rule 9: at most 30 m and 2.5 m |
   | Tow flatbeds (circuit) | w 3, lat +3.6 | **len 9, h 1.4, w 8, lat 0**: two flatbeds side by side, bridged by a plate | rule 9 (w ≥ 4); the racing line |
   | Steam plates (circuit) | w 4.5, lat −3.4 | **full width**, len 10, h 1.6 | the racing line leaves the lane before the lip |

   LAYOUT's per-ramp `minSpeed` goes: the contract's `RAMP.wingSpeed` (22 m/s) applies.
2. **Rings in the contract's form** (2.3):
   - the Slip Ring becomes r 4.5, on the line;
   - the Lumen Ring is at y 24.3;
   - the Steam Ring becomes r 3 at (−521.9, 13.4, 650.0).
3. **`minApex` for the Lumen Leap: 9 → 10.5**, so the El's railings are 10.2 m under the line (rule b) (2.1).
4. **Drift zones on `ny-lumen`:**
   - Iron Corners (350–802) splits into **Clock Corner (350–460)** and **Iron Corner (690–802)** (rule 6: the tow flight
     is 490 → about 560);
   - add **Cannon Street (2,290–2,665)** on the Leap's detour, for Iron & Steam's choice.
5. **Open edges:**
   - the Quay's river side from **900** (was 872) to 1,066;
   - River Drive's from **1,500** (was 1,474) to 1,675 (H1, H2).
6. **Overhead items** (section 3):
   - no mast arm over Clock Street in s 475–595; Cedar Lane's signals point their arms along Cedar Lane;
   - no beam over the bascule's leaf, and the barrier arms stay raised;
   - the street works' drums stay off the asphalt.
7. **Events** as in section 1:
   - Belgian Blocks becomes **Iron & Steam** (2 laps, 22.4 → 23.2);
   - **Steam at Sunrise** joins (2 laps);
   - **Lumen Nights** becomes the 3-lap finale;
   - **Night Mail** goes;
   - the time trials take **Silver Noon** (C6).
8. **`startWing: 1`** is no longer read (the bar starts at 0). Remove it.
9. **Crowds** in `CrowdSite` form (section 4).
10. **Checkpoint 1,200** is inside the plates' flight. It's harmless, or moves to about 1,290 if LAYOUT's no-checkpoint
    rule is adopted (2.4).

**To `LANDMARKS.md`:**

11. **The bascule:**
    - a 30 m leaf rotated atan(2.5/30) = 4.8°, hinged at x 550.6;
    - a 10 m fixed pier over the counterweight pit, west of the hinge;
    - the tug still waits under the leaf;
    - the leaf is set at its raised angle before the green light and stays still while racing: the kicker is static.
12. **The tow:** two tow trucks side by side with lowered flatbeds and a bridging plate, 8 m wide, centred on Clock
    Street. The cab queues are unchanged.
13. **The El train's schedule** is keyed to the leader's progress (5.3). On High, the second train never runs through
    the `low` camera's track bed while it is live.
14. **The El's railings** need no change with `minApex` 10.5. If the build keeps 10, stop the railings 20 m either side
    of the crossing.
15. **TV planner bands** for the set-piece cameras (5.2): the El's track bed, the ferry's deck, Cedar Lane.

**To `ATMOSPHERE.md`:**

16. **Steam emitter #13** moves to (−521.9, 5.4, 650.0) (was z 646.6), centring the column on the full-width plates'
    flight. Its alpha drop near the ring's centre moves to y 13.4 (was 9.4).
17. **Steam at Sunrise** runs **2 laps** (was 1), keeping `sunYaw` −0.05 and `baseCloud` 0.3 (1.2).
18. **Silver Noon** is the time trials' look (C6), not a career event.
19. **Arch Sunset's `targets[0]`** is the Bronze time from the time-trial factors: about 100 s, not 91. Its keys stay.
    The arch holds at every medal pace (1.3).
20. **Lumen Nights' 6.1 keys** were measured over 2 laps; over 3 they stretch, so the rain is gone and the moon is out
    by lap 3.

**To the contract** (owner A unless noted):

- **C1.** `RampSite.profile?: 'curve' | 'plane'` (default `'curve'`). `'plane'` makes `rampAt()` a straight slope h·u
  instead of the curve. Rule 9 then checks the slope h/len. The bascule's leaf is a flat steel plane: drawn on the
  curve, the wheels would float or sink up to 0.6 m on it. Without C1, draw the leaf bowed along the curve.
- **C2.** `WingGateDef.rivalGap?: number` (default `RIVAL_GATE_GAP`) and `stream?: boolean` (default false), as in
  7.2. New York uses `{ rivalGap: 1.0, stream: true }` on both gates. `RIVAL_CLEAR` and `RIVAL_YIELD` stay. Owners: A
  (race.ts) and B (the rivalSpectacle test).
- **C3.** A landing burst adds no thrust while brake ≥ 0.5; its seconds still count down (H3, 7.9).
- **C4.** `WingGateDef.minApex` (LAYOUT and Madrid ask the same). The Lumen Leap needs 10.5.
- **C5.** The carry rule: for 150 m after a gate landing, the AI's target speed uses `Track`'s brake-only profile
  (7.3). Owner: B.
- **C6.** A per-route `ttLook?: { sweep, weather, sunYaw?, baseCloud? }`, which `ttEvent()` uses instead of the first
  non-sunset event's look (1.4). Owner: B.

---

## 12. Tests to add (in `cities/ny` or the contract's suites)

**Geometry:**
- `validateRamps` and `validateRings` return no errors for both routes with section 2's data.
- The Leap's resolved line at the El crossing (x −640) is at least 10 m above the railings (14.1 m) and 8 m above the
  train's roof (15.6 m). The Lumen Ring's centre is at y 24.3 ± 0.2.
- The Steam Ring lies within ±4 m of the plates' nominal flight, and within steam emitter #13's column radius.
- No scenery item inside `rampFlightZones` has its underside below road + 16 m. Check Cedar Lane's signal arms and the
  bascule especially.
- No checkpoint lies inside a ramp's [lip − 6, landing + 6], if the build adopts that rule (2.4).

**Sun and sky:**
- `ny-arch-sunset`: `deadline === sweep.to` = 19.0. At the end, the sun's centre stands above the far cliffs (0.92°)
  seen from the finish.
- For finish times of 0.97, 1.04, 1.125 and 1.25 × P, the sun is within the west arch's angular opening at the crown
  and at the west tower.
- `ny-steam-sunrise`: on lap 2, with the car at s 1,150 on the racing line, the sun's direction from the chase camera
  is within the Steam Ring's angular radius.

**Events:**
- Races have 5 rivals; solo events 0.
- Every event id starts with `ny-`, and the cup's `FIRST_EVENT` is `ny-rainlight-run`.
- Every rival races at least twice, and the four voiced rivals are in `ny-lumen-nights`.
- `ny-rainlight-tt` (1 lap) and `ny-lumen-tt` (2 laps) exist, in the starter car. With C6, they use Silver Noon's
  sweep and weather.

**Headless 6-car runs** of each race at Normal over 10 seeds, on the merged gameplay branch:
- water respawns average under 0.2 a race;
- with C2, at least 3 rivals fly the Slip and at least 3 the Leap;
- every rival flies every kicker on every pass (`rivalSpectacle`);
- with C3, impacts over 3 m/s in s 842–1,090 and 1,500–1,640 average at most 1 a race;
- with C5, rivals' mean speed over the 120 m after each gate landing is at least 90 % of the player's line speed;
- no flight causes a respawn, and no diver touches the El.
