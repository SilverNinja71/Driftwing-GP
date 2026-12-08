# Amazon (Sumaúma Falls): gameplay and cinematics

Gameplay design for the Amazon city (city id `amazon`, routes `amazon-canopy`, the sprint, and `amazon-varzea`, the
circuit). It covers:
- the career events;
- the flight line (the Leap and Lily Lagoon wing gates, the ramps and the rings);
- hazards, which here are open edges and drops, not walls;
- crowds;
- the signature moment's cameras;
- photo-mode spots;
- AI concerns;
- the first 30 seconds;
- the performance plan.

It follows these documents:
- `LAYOUT.md`: coordinates, names, and `s` (metres along the road);
- `ATMOSPHERE.md`: sky, weather, sun and cost;
- `LANDMARKS.md`;
- the Japan framework (`scratchpad/japan/DESIGN.md`): ids prefixed `amazon-`, one championship, `setPieces`, `sunToward`;
- the gameplay contract (`scratchpad/gameplay/GAMEPLAY.md`): `RampSite`, `RingSite`, `CrowdSite`, boost, flights,
  and the career rules B3 to B6.

Where this file changes another document, the change is listed in section 11.

**Measured, not guessed.** The numbers come from scratch scripts in
`docs/cities/amazon/gameplay/`. The scripts:
- run headless against the layout's own sim copy (`../sim`: today's `main` code with `amazonHeight` and the layout's
  open-edge patch);
- read the repo only, and play no sound.

Run them from that folder:

```
node_modules/.bin/tsx <file>
```

Add `CAUTION=0.001 RESCUE=1 COURTESY=1` to turn on the AI fixes proposed in section 7.

| Script | What it does |
|---|---|
| `race.ts` | Headless 6-car races. Rivals run at the B3 fixed-tier pace (`eff / lerp(0.8, 0.975, skill)` with `style'`) and may glide (B3's `airWill 1`). It rebuilds walls so open edges are really open (section 7.1). It also holds the optional AI patches (open-edge caution, edge rescue, gate courtesy). |
| `batch5.ts`, `batch6.ts`, `solo.ts` | Command-line runs: sprint races, circuit races (`ROUTE`, `LAPS`), and the solo pilot (sunset and time-trial bases). The outputs are in `o*.txt`, `c_*.txt`, `r_*.txt`, `q_*.txt`, `k_*.txt`, `kc_*.txt` and `solo_*.txt`. |
| `check.ts`, `check2.ts`, `check3.ts` | The contract's `validateRamps` and `validateRings`, ramp candidates, resolved ring points and flight zones. `check3.ts` checks the final set. |
| `gateinfo.ts`, `gatewhy.ts`, `missgate.ts` | Gate lanes, lip speeds, and why a gate refused a car ("Too slow" in traffic) |
| `brink.ts`, `brink2.ts` | Brink Bridge's geometry, and a per-frame trace of a rival falling off it |
| `fallcost.ts`, `fallcost2.ts` | Time lost to a fall and a respawn at each open edge |
| `drift.ts`, `driftref.ts` | Drift-event calibration against Tarnside's targets |
| `glare.ts`, `sprintglare.ts`, `sunset.ts`, `heads.ts` | Sun-in-the-eyes share per event, the `sunToward` solve for the sunset event, and the heading and sun at each flight |
| `cps.ts` | Checkpoints compared with ramp spans and flights |

Today's code has no ramps, boost or rings yet; they land with the contract's package A. Ramp flights are computed with
the contract's own copy (`placements.ts`: `nominalFlight`, `resolveRings`, `rampFlightZones`). The race sims run with a
full boost meter for the gates.

---

## 0. Summary

- **Signature: the Leap.** A wing gate off the plateau's rim (sprint 1,962 → 2,234). It is a 6.8 s glide across
  Sumaúma Gorge, 47–50 m in front of the falls, through the Falls Ring.
  - At golden hour the low sun behind the car puts a rainbow in the spray, in 37 % of the glide's frames.
  - It saves about 6 s (solo pilot: 111.6 s → 105.6 s), so **the gate decides the races** (section 7).
- **Open edges are the danger.** 1,028 m of the sprint, and 172 m of each circuit lap, have no barrier.
  - Measured with the edges really open, today's AI falls 1.4 times a race on the sprint, mostly off Brink Bridge.
  - Three small AI fixes take that to 0.13 (section 7).
  - Two respawn traps cost 6–11 s, and the player has no fall respawn at all (section 3). Rules are proposed for both.
- **Flights.**
  - Sprint: the Turnstile Launch (new, 27 s in, flying at the Turnstile Tree), the Leap, then Temple Steps down
    Jaguar Causeway.
  - Circuit: the Root Hop, then the Lily Lagoon gate.
  - Rings: three on the sprint (Turnstile, Falls, Temple) and two on the circuit (Root, Lily).
  - The Beach Launch and the Beach Ring are dropped: the launch's lip is 140 m before the finish, and the contract's
    ramp rules refuse it.
- **Career: the Sumaúma Cup.** Five events, with the tour's shape (a drift event second, a sunset event fourth):
  1. **Golden Canopy:** a golden-hour sprint to a blue-hour beach.
  2. **Buttress Ballet:** a morning drift event in the steam.
  3. **Cloudburst:** a storm sprint. The rain bursts on the Canopy Stair and clears for the Leap.
  4. **Sun in the Crown:** a sunset run on the circuit. The deadline is the sun reaching the Mother Tree's crown, dead
     ahead on the start straight. This is new.
  5. **Firefly Night:** five laps from sunset into the night (the finale).
- **Changes asked of other documents** (section 11):
  - the ramps, rings and set pieces in the contract's forms;
  - ATMOSPHERE's dawn circuit leaves the career;
  - the layout's sprint sims need re-running with real open edges;
  - six contract or engine points: fall respawn, splash height, respawn inside gate shortcuts, AI edge manners, gate
    courtesy, and camera hints.

---

## 1. The career: the Sumaúma Cup (`amazon-cup`)

One championship per city, as the framework requires. The tour order is Japan, Amazon, Rome, … so this is the 2nd city.
Japan has four races (career races 1–4), so the Amazon's three races are career races 5, 6 and 7. B3's fixed tier
applies to all of them:
- eff = min(0.935, 0.91 + 0.005 (n − 4)) × {easy 0.97, normal 1, hard 1.02};
- that is 0.915, 0.92 and 0.925 at Normal;
- `style'`, `airWill 1`, `fair`, and no band.

Races need P1 to move on. The sunset event needs any medal, and the drift event needs Gold. `FIRST_EVENT` in the cup is
`amazon-golden-canopy`.

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather | sunYaw | baseCloud | Rivals | Targets | Reward |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `amazon-golden-canopy` | Golden Canopy | sprint | amazon-canopy | 1 | 17.0 → 20.0 | `HUMID_HAZE` (ATMOSPHERE 7) | −1.0 | 0.35 | mags, nyx, dario, celeste, rook | [0, 0, 0, 104500] | 4,000 |
| 2 | `amazon-buttress-ballet` | Buttress Ballet | drift | amazon-canopy | 1 | 8.0 → 9.2 | `MORNING_STEAM` (1.2) | 0 | 0.3 | none (solo) | [2000, 4000, 6000, 10000] | 4,500 |
| 3 | `amazon-cloudburst` | Cloudburst | sprint | amazon-canopy | 1 | 14.6 → 16.2 | `CLOUDBURST` (1.2) | 0.4 | 0.6 | nyx, dario, celeste, rook, pia | [0, 0, 0, 112500] | 6,000 |
| 4 | `amazon-sun-in-the-crown` | Sun in the Crown | sunset | amazon-varzea | 2 | 17.712 → **18.462** (= `deadline`) | `clear(0.2)` | **1.712** (solved, 1.3) | 0.2 | none | [140000, 126500, 116500, 108500] | 7,000 |
| 5 | `amazon-firefly-night` | Firefly Night | circuit | amazon-varzea | 5 | 18.6 → 21.4 | `FIREFLY_NIGHT` (1.2) | 0 | 0.25 | nyx, mags, celeste, dario, pia | [0, 0, 0, 266000] | 12,000 |

**Targets.**
- **Races** use `[0, 0, 0, par]`, as the repo's races do. Par is about 0.98 × the pilot's race time (106.3–107.1 s,
  114.4–115.3 s and 271.5 s).
- **Sunset:** the pilot's solo time over 2 laps is 108.7 s (108.6 and 108.8 s on two seeds). The targets use today's
  sunset ratios, 1.288 / 1.165 / 1.071 / 1.0 × that time, rounded to 0.5 s.
- **Drift:** Tarnside's targets, scaled by the drift pilot's median score (section 7.5).
- Re-time all of them with `scripts/time-events.ts` once ramps and boost land.

**Rewards and bonus.** These copy Japan's scale (cup bonus 15,000) as placeholders. Credits are hidden in the
contract's career, so they only order the events.

**Cars.** `carsEarned` hands out `UNLOCK_ORDER[k]` for career event k. Japan's five events unlock the first five cars,
so:
- Golden Canopy (the 6th career event, k = 5) unlocks the **Skua**;
- Buttress Ballet (the 7th, k = 6) unlocks the **Puffin**, the last car;
- the radio's `unlockCar` line plays after both.

**Rivals.** Five of the six in each race:
- Each rival races at least twice: Mags, Rook and Pia twice; Nyx, Dario and Celeste three times.
- The four voiced rivals are all in the opener and the finale, so their `flight_<rival>` lines can play.
- The Firefly Night sims ran with Rook in Pia's seat. Rook finished last in both, and Pia (skill 0.76) is the slowest
  rival, so the margins hold.

**Names.** The ids are ASCII. "Sumaúma" falls back to "Sumauma" if the UI font has no "ú".

**Blurbs** (player-facing):
1. **Golden Canopy:** "Golden hour at Sumaúma Falls. Slide through the buttress roots to fill your boost, climb the
   Canopy Stair, and leap the gorge beside the falls. Finish on the beach as the torches light."
2. **Buttress Ballet:** "No rivals, just the roots and the morning steam. Every slide in Buttress Alley, round the
   Turnstile Tree and under the Lianas counts double. Between them, the bridges have no rails."
3. **Cloudburst:** "An afternoon storm is coming over the escarpment. It breaks on the Canopy Stair, so mind the open
   edges, then clears as you leap the falls."
4. **Sun in the Crown:** "Two laps of the flooded forest. See the giant tree at the end of the start straight? Cross
   the line before the sun sinks into its crown."
5. **Firefly Night:** "Five laps from sunset into the night. Lanterns on the boardwalk, fireflies over the water, and
   eyes shining in the reeds."

### 1.1 Why each event is different

| # | The light | The road | The test | What it teaches |
|---|---|---|---|---|
| 1 Golden Canopy | Golden hour to blue hour. The falls are lit gold from the grid, the rainbow appears at the Leap, the sun sets at the causeway's fire bowls, and the beach torches light at the finish. | The whole sprint, with every landmark. | A race with five rivals. The first open edge comes 23 s in, and the first flight 27 s in. | Open edges, ramps, rings and the gate, all in the first minute. |
| 2 Buttress Ballet | Morning steam (fog 0.3 → 0.08), with light shafts through the canopy. The sun is 23–36° up, so there is no glare. | The sprint, with no clock. All three drift zones are railed (wood); the open bridges lie between them. | Score: slides count double in the zones. Gold is needed. | Drift fills boost. The open bridges still punish a lazy line. |
| 3 Cloudburst | Grey to a black cell to steam. The rain peaks on the Canopy Stair, then it clears over the gorge (1.2). | The same sprint, wet: grip falls just where the 435 m of open trestle and rope span is. | A race. Pia replaces Mags. | Wet grip next to a drop. The storm clears for the Leap, so the event's best moment stays dry. |
| 4 Sun in the Crown | Golden light from the north (a solved yaw, 1.3). The sun hangs over the Mother Tree on every crossing of the line. | The circuit, first time, alone: the boardwalk's open straights, the Root Hop and the lagoon gate. | Beat the sun into the crown, at 140 s. | The circuit, before the finale races it. |
| 5 Firefly Night | Lap 1 in the last light (the first lagoon glide comes at sunset, 19.0 h). Then lanterns, fireflies and caiman eyeshine, with mist rising to fog 0.4. | The circuit, five laps. | The longest race, with all four voiced rivals. | Racing at night beside open water. |

**What left the career.** ATMOSPHERE's dawn circuit (`RIVER_MIST`, 5.2 → 6.9 h) and the midday time attack.
- The tour's cups all have a sunset event fourth (Japan, Madrid, Greece and Venice), and three of them a drift event
  second or third. The Amazon follows that shape: Madrid's types exactly.
- Five slots then leave room for one more race. The storm sprint gives the sprint, the better route, its second race.
- The morning steam of the drift event keeps the city's mist.
- If the dawn circuit comes back, use sunYaw +0.5, not 0:
  - at 0, the sun is within 25° of the nose for 15 % of the race, and two of the four lagoon glides fly into it;
  - at +0.5, no glide does (`glare.ts`).

### 1.2 Weather keys

**`CLOUDBURST`.** This is ATMOSPHERE's `TROPICAL_DOWNPOUR`, timed for the sprint. The sky follows the leader's
distance, so race fraction = (road m − 36) / 3,804.

| t | wet | rain | cloud | fog | Where the leader is |
|---|---|---|---|---|---|
| 0 | 0.05 | 0 | 0.65 | 0.06 | the grid, under a darkening sky |
| 0.24 | 0.2 | 0.35 | 0.95 | 0.15 | after Caiman Crossing (0.19–0.21), into the Turnstile S-bend |
| 0.30 | 0.65 | 1 | 1 | 0.32 | the cell bursts at the Turnstile hairpin (0.264–0.29) |
| 0.46 | 1 | 1 | 1 | 0.35 | the top of the Canopy Stair (0.293–0.407) and the plateau run |
| 0.50 | 1 | 0.35 | 0.85 | 0.30 | the Leap's approach. The lip is at 0.506 (15.41 h), with rain 0.3. |
| 0.58 | 0.9 | 0 | 0.55 | 0.22 | the landing (0.578): clear over the gorge, with spray and dripping trees |
| 0.80 | 0.7 | 0 | 0.45 | 0.20 | Jaguar Causeway (0.674–0.794), steaming |
| 1 | 0.5 | 0 | 0.40 | 0.15 | the beach |

- Lightning skips ±2 s around the player's launches and landings, as Madrid asks.
- The sun is 35–48° up, so there is no glare.

**`MORNING_STEAM`** (drift):

| t | wet | rain | cloud | fog |
|---|---|---|---|---|
| 0 | 0.25 | 0 | 0.30 | 0.30 |
| 0.5 | 0.15 | 0 | 0.30 | 0.15 |
| 1 | 0.05 | 0 | 0.35 | 0.08 |

**`FIREFLY_NIGHT`** (finale):

| t | wet | rain | cloud | fog |
|---|---|---|---|---|
| 0 | 0 | 0 | 0.30 | 0.08 |
| 0.55 | 0.05 | 0 | 0.25 | 0.20 |
| 1 | 0.15 | 0 | 0.20 | 0.40 |

- On the sky clock, the lagoon glides come at 19.0 h (sunset), 19.56, 20.12, 20.68 and 21.24 h.
- ATMOSPHERE's fireflies, lanterns and eyeshine come on from about 19.4 h (lap 2).

### 1.3 Sun in the Crown: the deadline is the Mother Tree

This uses Japan's `sunToward`, as Diamond Takane does. In sunset events the sky's clock runs on time:
`progress01 = time / (targets[0] / 1000)`, so the bronze target, 140 s, is the sunset itself.

**The geometry** (`sunset.ts`), seen from the circuit's line at (92, 3.0, 470) with the eye 2.2 m up, heading north:
- The Mother Tree's crown top (78, 150, −508) is 978 m away, at bearing 359.2° and 8.42° up.
- Only its upper 20–26 m show above the rim forest (LAYOUT 4.3): from 7.0° up. Its half-width is 2.2°.
- The falls' lip is 3.5° to the right of it and 2.6° up.

**The solve.**
- The hour when the sun's elevation, 0.95 sin(π dayT), equals 8.42° is **18.462 h**.
- The yaw that puts the sun's azimuth on bearing 359.2° is **1.712 rad**.
- So `sweep: { from: 17.712, to: 18.462 }` and `deadline: 18.462`.

| Moment | Race time | Hour | Sun | Where it is against the crown top |
|---|---|---|---|---|
| Start | 0 s | 17.71 | bearing 349°, 18.1° up | 10.5° to the left and 9.6° above. Low over the trees, dead ahead from the grid. |
| Lap 2 begins (pilot) | about 56 s | 18.01 | 354°, 13.0° up | about 5° left and 4.6° above |
| Zenith | 108.5 s | 18.29 | 357°, 10.6° up | 2.3° left, 2.2° above |
| Gold | 116.5 s | 18.34 | 357°, 10.1° up | 1.8° left, 1.6° above: just over the crown's edge |
| Silver | 126.5 s | 18.39 | 358°, 9.4° up | 1.0° left, 0.9° above |
| Bronze = the deadline | 140 s | 18.462 | 359.2°, 8.4° up | touching the crown's top |

- **What the player sees.** The sun sinks diagonally down and to the right, toward the crown. Each lap the line comes
  just after the last corner, heading north, so every crossing shows the sun's progress over the tree.
- **The view itself.** The sun's disc is drawn in the sky, so the crown geometry in front of it occludes it naturally.
  - The crown is 978 m away, inside Low's 2,600 m far plane.
  - After the deadline the sun goes behind the crown and its rays show through the leaves.
  - This is the event's "you lost" image, and also the shot for the trailer (5.3).
- **Glare** (`sunset.ts`, with the sun 0–16° up and within 25° of the nose):
  - 9.6 s of 110 s (8.7 %), all on the start straight and in the last corner;
  - none on the open boardwalk, which heads east with the sun 90° to the left;
  - none in the lagoon glides.

  It is on purpose: the sun is the clock.
- Only this event turns the sun to set in the north, as in Japan; the world has no compass.

### 1.4 The sun in the other events

| Event | Glare (sun 0–16° up, within 25° of the nose) | Notes |
|---|---|---|
| Golden Canopy | **0 s** (`sprintglare.ts`) | The sun stays behind or beside the car. On the grid at 17.0 h it is due south, behind the cars, so the falls are front-lit. At the Leap (18.52 h) it is at 205° and 7.7° up, behind-right: the rainbow. At Temple Steps (19.09 h) it sets behind-right. |
| Buttress Ballet | 0 s | The sun is 23–36° up. |
| Cloudburst | 0 s | The sun is 35–48° up, behind cloud. |
| Sun in the Crown | 8.7 % | On purpose (1.3). |
| Firefly Night | 2.6 % (7.3 s of 276 s) | Lap 1 only, before sunset. None in the glides. |

### 1.5 Time trials (B6)

`ttEvent` spreads each route's first non-sunset event. Its targets are `[1.25, 1.125, 1.04, 0.97] × pilotMs`, rounded
to 0.5 s, in the starter Albatross.

| Time trial | Laps | Look | Pilot (solo, `solo.ts`) | Targets (expected; `scripts/tt-targets.ts` generates them) |
|---|---|---|---|---|
| `amazon-canopy-tt` | 1 | Golden Canopy (17 → 20 h) | 105.4 s | [131500, 118500, 109500, 102000] |
| `amazon-varzea-tt` | 2 | Firefly Night (18.6 → 21.4 h over 2 laps: sunset on lap 1, fireflies on lap 2) | 108.7 s | [136000, 122500, 113000, 105500] |

---

## 2. The flight line: wing gates, ramps and rings

### 2.1 Placements (route data, in the contract's forms)

```ts
// amazon-canopy
ramps: [
  { s: 886, kind: 'kicker', len: 14, h: 1.2, style: 'earth' },          // Turnstile Launch (new)
  { s: 2680, kind: 'kicker', len: 20, h: 1.6, w: 7, style: 'stone' },    // Temple Steps (LAYOUT's, styled)
],
rings: [
  { ramp: 0, t: 0.5 },              // Turnstile Ring  -> (-469.7, 14.7, 67.9)   yaw -2.442
  { gate: 0, t: 0.475, lat: -5 },   // Falls Ring      -> (149.3, 60.5, -427.4)  yaw 1.596
  { ramp: 1, t: 0.55 },             // Temple Ring     -> (591.5, 49.9, -165.6)  yaw 1.414
],
crowds: [{ x: 230, z: -398, size: 1.2 }, { s: 2575, side: 1, size: 0.6 }],   // section 4

// amazon-varzea
ramps: [{ s: 740, kind: 'kicker', len: 17, h: 1.2, w: 6, style: 'earth' }],  // Root Hop (LAYOUT's, styled)
rings: [
  { ramp: 0, t: 0.5 },                  // Root Ring  -> (-368.7, 13.5, 230.7)  yaw -0.489
  { gate: 0, t: 0.48, lat: 4, r: 4 },   // Lily Ring  -> (-235.1, 7.5, 549.9)   yaw 1.592
],
crowds: [{ x: -235, z: 518, size: 1 }],
```

**Why these forms.**
- LAYOUT's rings were `{ x, y, z, yaw: 0 }`, with `yaw: 0` meaning east in `walk()`'s convention. In the contract,
  `yaw` is `Vehicle.heading`, and east is +π/2.
- The gate and ramp forms avoid the confusion, and they move with the flight if a ramp or gate moves.
- LAYOUT's Falls Ring (150, 61, −435) sits 12.6 m off the real glide line, over the contract's 10 m limit. The new form
  puts it 5 m off, toward the falls.

**Kept, not placed.** The River Launch.
- It is a planks kicker at sprint 3,446, as the Lianas end (`{ s: 3446, kind: 'kicker', len: 14, h: 1.2 }`), with a
  River Ring at `{ ramp: 2, t: 0.5 }`.
- It validates, as a third sprint ramp.
- It would launch rivals who are still sideways from the drift zone, in the dark, 400 m from the line. Keep it as a
  fallback if playtests want a ramp in the last kilometre.

### 2.2 Validation (`check3.ts`, the contract's rules)

| Route | `validateRamps` | `validateRings` | Flight zones (nothing overhead below 12 m) |
|---|---|---|---|
| amazon-canopy | OK | OK | 871–991, 2,665–2,785 |
| amazon-varzea | OK | OK | 725–845 |

**The gates** (`gateinfo.ts`):

| Gate | Kicker side and band | Kicker from → lip → landing | halfW at lip | Line speed at the lip, and 20 m later |
|---|---|---|---|---|
| The Leap | right (+1), lat 0.77 → 9.03 | 1,944 → 1,962 → 2,234 | 6.43 m | 94 km/h → 63 km/h (the road round's r 25) |
| Lily Lagoon | right (+1), lat 0.76 → 8.97 | 1,283 → 1,301 → 1,569 | 6.37 m | 109 km/h → 83 km/h |

**The ramps:**
- **Turnstile Launch.** Its lip is where the r 60 right (834–886) opens onto the S-bend's 110 m straight, at 103 km/h
  on the line.
  - The contract's nominal flight is 70 m with an apex of 8.4 m, landing at about 956.
  - That leaves about 34 m before the line brakes, at about 990, for the r 60 left at 997. `validateRamps` passes.
  - Widths 6, 8 and 10 all pass. Keep the default.
- **Temple Steps.** The lip is at 171 km/h on the causeway's top step. The flight lands on the straight viaduct with
  more than 100 m to spare.
- **Root Hop.** 138 km/h on the straight creek road.

### 2.3 What each flight shows

Hours are Golden Canopy's sky (the leader's distance). Bearings are compass, from `heads.ts`.

| Flight | When | Heading | Light | In view |
|---|---|---|---|---|
| **Turnstile Launch** (sprint 886) | 0:27, 17.67 h | NW (316°) | The sun at 193° and 18.6° up, 123° behind-left: the tree is front-lit gold. | The Turnstile Tree dead ahead, 181 m away, framed by the Turnstile Ring. Then the S-bend straight and the hairpin round the tree. |
| **The Leap** (1,962) | 0:59, 18.52 h | E (91°) | The sun at 205° and 7.7° up, behind-right: a rainbow in the spray. | The falls 47–50 m to the left and the Falls Ring 5 m left of the line. Then the gorge pool 52 m below, the Mother Tree's crown over the falls, and the landing with the east-rim crowd ahead-right. |
| **Temple Steps** (2,680) | about 1:18, 19.09 h | ESE (99°) | The sun setting behind-right (0.2° up). The sky ahead is pink and violet, and the fire bowls are lit. | Down the open causeway, with the floodplain and the river beyond, through the Temple Ring 9 m over the stones. The jaguar statues fall behind. |
| **Root Hop** (circuit 740) | 0:23 into a lap | SSW (208°) | In Sun in the Crown the sun is behind, so long shadows run ahead. In Firefly Night, headlights. | Down the creek road towards Caiman Corner, through the Root Ring 9 m over the road. |
| **Lily Lagoon** (circuit 1,301 → 1,569) | 0:40 into a lap | E (90°) | Firefly Night's lap 1 at sunset; then lanterns and fireflies | The lily carpet below and the Lily Ring 4 m right of the line. The stilt platform's crowd is 25 m to the left, with the omega's lanterns behind it. |

### 2.4 Rings

Rings are non-solid and count only in the air. The contract allows at most 4 per route and 3 per flight.

| Ring | Form | Point | r | Why there |
|---|---|---|---|---|
| Turnstile Ring | `{ ramp: 0, t: 0.5 }` | (−469.7, 14.7, 67.9) | 4.5 | The first ring of the city, 28 s in. It frames the Turnstile Tree, so the radio's `ring` line teaches rings early. |
| Falls Ring | `{ gate: 0, t: 0.475, lat: −5 }` | (149.3, 60.5, −427.4) | 4.5 | Mid-glide, 5 m towards the spray: you steer at the falls to take it. |
| Temple Ring | `{ ramp: 1, t: 0.55 }` | (591.5, 49.9, −165.6) | 4.5 | It replaces the Beach Ring, at the top of the causeway in the sunset. |
| Root Ring | `{ ramp: 0, t: 0.5 }` | (−368.7, 13.5, 230.7) | 4.5 | It gives the circuit a ring on the ground route too. |
| Lily Ring | `{ gate: 0, t: 0.48, lat: 4, r: 4 }` | (−235.1, 7.5, 549.9) | 4 | Mid-lagoon, above the edge of the lily carpet (LAYOUT's point, in the contract's form). |

### 2.5 Checkpoints

The sprint's `checkpointSpacing` 330 puts a checkpoint at 2,676, on Temple Steps' kicker (2,660–2,680).
- It is harmless today.
- If the build adopts "no checkpoint within a ramp's [lip − len, landing + 6]", it moves to 2,786, past the flight
  zone.
- The circuit's checkpoints are clear of its flights (`cps.ts`).

---

## 3. Hazards: open edges

The owner asked for no barriers on bridges or canopy roads, with a respawn when you fall off. LAYOUT gives the sprint
four open stretches (1,028 m) and the circuit two (172 m a lap). Everywhere else has log rails (wood), and stone walls
round the Sun Terrace.

### 3.1 Where you can fall

| Open edge | Route, s | Length | Drop | Below | The line | What happens today on a fall |
|---|---|---|---|---|---|---|
| Caiman Crossing | sprint 765–840 | 75 m | 5 m to the water (7.5 m to the bed) | Caiman Creek. The caimans' sandbar is 4.5 m down and 14–23 m to the left. | Straight, 119–141 km/h | Water: rivals splash and respawn. The sandbar: rivals respawn (lateral limit or stuck). The player must press R for either: only `ai.ts` acts on `splash`. |
| Canopy Stair | sprint 1,150–1,585 | 435 m | Up to 34.6 m: the rope span is 31 m over the Caiman Steps pool (1,416) | Forest floor, the ravine and its pool (about 10 m up) | Climbs at up to 9.9 %. The r 120 left, then 165 km/h on the rope span. | No splash: the test is `y < 0.6`, absolute. Rivals respawn eventually; the player must press R. |
| Brink Bridge | sprint 2,064–2,124 | 60 m | 9.3 m to the bed, about 6 m to the water | The plateau river at about 47 m, 18 m upstream of the falls' lip | Line at +4.3 to +5.8 m with halfW 6.5–7.3. 65–103 km/h, out of the r 25 and r 40 of the road round. | Inside the Leap's shortcut: the respawn walks back to 1,948, before the lip (3.3). |
| Jaguar Causeway | sprint 2,600–3,058 | 458 m | Up to 9.5 m on the viaduct (2,732–2,944); the escarpment slope elsewhere | Floodplain and stone arches | Straight, falling 9.7 %, up to 252 km/h | Rivals respawn; the player must press R. |
| Boardwalk, west straight | circuit 1,195–1,318 | 123 m | 1.8 m to the water | Flooded forest, then the lagoon | 148 km/h down to the lip (109) | Rivals splash and respawn: +0.9 s plus about 1 s. The player must press R. |
| Boardwalk, after the landing | circuit 1,543–1,592 | 49 m | 1.8 m | The lagoon's east side | 104–131 km/h | Inside the lagoon gate's shortcut: the respawn walks back to 1,287 (3.3). |

### 3.2 What a fall costs today (`fallcost.ts`, `fallcost2.ts`; solo pilot)

- **An ordinary fall** costs +0.6 to +1.5 s for the reset, plus the fall or splash itself (1–2 s). For example:
  - the causeway foot (3,000) at 201 km/h: +0.8 s plus about 2 s;
  - the boardwalk's west straight (1,250): +0.9 s plus about 1 s.
- **Brink Bridge** costs **+5.6, +6.7 and +7.6 s** (three falls). The car comes back at 1,948, before the lip, and
  drives the road round again.
- **The circuit just after the lagoon landing:**
  - falls at 1,572 and 1,580 cost **+10.7 and +10.9 s**: back to 1,287, before the lip;
  - a fall at 1,590, outside the shortcut, costs +0.7 s.

### 3.3 Respawn traps, and the rules proposed

**The trap.** `Race.respawn` takes `idx(lastIndex − 3)`, then walks back while `inShortcut(i)`. A gate's shortcut
covers every road sample between its lip and its landing, so:
- a car that **drove** the road round (Brink Bridge is on it) is sent back before the lip;
- a car that **flew** the gate and fell just after landing is also sent back, because its last sample is at the landing
  edge.

**The rules proposed** (owner A; with Greece's R2, which this extends):
1. **A fall respawn for the player.** Today only rivals respawn by themselves (stuck, lateral limit, splash,
   `y < −2`), and the player has only the R key. Use Greece's R2:
   - respawn at least 25 m back, at min(15 m/s, 0.6 × the profile speed);
   - ghosted for 1.5 s;
   - about 3–4 s lost in all.

   The Amazon's trigger is **3 m below the road for 0.5 s, or water**. Greece's 6 m would miss Caiman Crossing's
   sandbar, which is 4.5 m down.
2. **Splash against the water's own surface.** Use `waterY(x, z)`, not `y < 0.6`. Otherwise the plateau river (about
   47 m) and the Caiman Steps pool (about 10 m) never count as water.
3. **Respawn points round gates.**
   - A car whose last road sample is on the road round respawns on the road round, where it fell, R2's 25 m back. It is
     not walked back out of the shortcut.
   - A car that flew the gate and falls after landing respawns at max(fall − 25 m, landing + 7 m).
   - Mid-glide splashes can't happen at gates under the contract: a gate dive keeps 3 m above the ground or water. If
     one ever does, respawn at the landing.

With rules 1–3, the measured traps fall from 6–11 s to R2's 3–4 s.

### 3.4 The gate refusing you

The gates refuse a car under 24 m/s (86 km/h) with "Too slow", and the HUD shows `gateReason`.
- **The Leap is tight.** The line reaches the lip at 94 km/h, after a 92 m straight. The road round brakes to 63 km/h
  just 20 m later. A player who brakes early for the road round, or is boxed in by rivals braking for it, is refused.
  - `missgate.ts` (seed 7, eff 0.935, fixes 1 and 2 without gate courtesy) shows it. From 1,896 to 1,956 the pilot
    fell from 149 to 86 km/h, boxed in: Celeste braking for the road round 6–12 m ahead in the kicker lane, Mags
    4–8 m ahead on its left, and Rook alongside on its right.
  - The gate refused "Too slow" at 59.8 s, 6 m before the lip. The pilot finished P2 (115.8 s).
  - With fixes 1 and 2 alone this happened in 2 of 12 runs with the gate (both seed 7 at 0.935). With gate courtesy
    too, it happened in 0 of 8 (7.2).
- **Lily Lagoon** has 23 km/h to spare.
- The `gateAhead` line, 250 m out, is scoped for the Leap: "Carry your speed to the lip" (section 10).

---

## 4. Crowds

The contract's automatic crowd-sound spots are:
- the start and the finish (size 1);
- every gate's lip (0.8);
- every ramp (0.7).

This city draws a small group at each spot that has people, so what you hear matches what you see. LAYOUT's groups are
scenery; the `crowds` entries make them heard.

| Group | Where | Size | Notes |
|---|---|---|---|
| Start, west | (70, 3, 478), beside the circuit's grid (LAYOUT) | about 14 | the automatic start spot |
| Start, east stilt stand | (108, 4.3, 540), beside the sprint's grid (LAYOUT) | about 12 | in the countdown shot (section 8) |
| Finish, beach and forest edge | (1,295, 0.6, 384) and (1,295, 3.5, 345) (LAYOUT) | about 16 + 10 | the automatic finish spot |
| **Turnstile Launch** | s 886, right side (+1, the inside of the r 60), behind the rail | about 8 | the automatic ramp spot. They watch the pack fly at the tree. |
| **The Leap's lip** | s 1,962, **right side (+1, south)** | about 6 | on the side away from the falls, so they never block the view on the left |
| The Leap, east rim | `{ x: 230, z: −398, size: 1.2 }` (LAYOUT's group) | about 10 | 27 m south of the glide line. They watch the launch across the gorge and the landing in front of them. |
| **Temple Steps** | `crowd: false` on the ramp; a group at `{ s: 2575, side: 1, size: 0.6 }` behind the Sun Terrace's ruin wall | about 6 | The lip's edges are open, so nobody can stand there. The wall is stone, 105 m before the lip. LAYOUT's `clear.ts` must confirm 4 m from the corridor. |
| **Root Hop** | circuit 740 (automatic) | about 6 | on the creek-side bank |
| Lily Lagoon platform | `{ x: −235, z: 518, size: 1 }` (LAYOUT's stilt platform) | about 10 | 25 m north of the glide line, `ground: 'water'` |

`RampSite.crowd?: boolean` (default true) is a new optional field, so a ramp on an open edge makes no crowd sound
(section 11, C6).

---

## 5. The signature moment: the Leap

### 5.1 Live races: no cuts

The player keeps control, and the chase camera's glide mode does the work (distance ×1.75, +1.6 m, fov +9°).

| Race time | Road | What happens |
|---|---|---|
| 0:55 | 1,870 | The plateau straight: the lip and the gorge open up ahead. `gateAhead` plays at 250 m out. |
| 0:59.0 | 1,962 | Off the lip at 94 km/h, with the wing out (`launch` the first time). |
| 0:59.7 → 1:02.7 | t 0.1 → 0.55 | **Proposed `look: { yaw: −0.22, from: 0.1, to: 0.55 }` on the gate.** The chase camera eases 12.6° left, towards the falls, and back. The falls fill the left third, with the rainbow in the spray. |
| about 1:02.2 | t 0.475 | The Falls Ring, 5 m left of the line: steer at the falls. |
| 1:05.8 | 2,234 | The landing on the east rim, the rim crowd ahead-right, and `landPerfect` for a clean one. |

### 5.2 Replays (`setPieces`, each used once per replay when the leader passes `s`)

**Sprint:**

| s | Kind | Shot |
|---|---|---|
| 692 | tunnel | Inside the Hollow, the trunk's rot-holes throwing shafts of light, the pack bursting out towards Caiman Crossing |
| 801 | low | Water level off Caiman Crossing's plank bridge, the caimans on the sandbar in the foreground |
| 1,416 | crane | From the Caiman Steps pool, looking up at the pack on the rope span 31 m overhead |
| 1,962 | glide, **`side: 1`** (proposed) | `glideSide` on the south side (10.5 m out, 2.2 m below, fov 44): the car crosses the frame with the falls and the rainbow behind it. Then `glideFront` from 45–95 m ahead, looking back west at the car, rim-lit by the low sun. |
| ~~3,830~~ | ~~low~~ | **Drop it.** Each kind is used once per replay, so this second `low` never fires. The beach finish gets the director's default cameras. |

**Circuit:**
- 600 tunnel, 1,110 low (Caiman Corner), and 1,301 glide, also with `side: 1`. The south side looks north at the car
  with the platform crowd and the omega's lanterns behind it.
- **The crane at 1,430 is inside the lagoon's shortcut (1,301–1,569).** A gliding leader may never "pass" it. Check it
  in the TV planner, or move it to 1,590, just after the landing, looking back over the lagoon.

### 5.3 Trailer shot list (the Amazon's segment, about 15 s)

| # | Length | Shot | Event and time |
|---|---|---|---|
| 1 | 2.0 s | The hero shot: the river side of the grid, looking north up the creek. Caimans on the sandbar, macaws, and the falls catching gold 1 km ahead under the Mother Tree. | Golden Canopy, 17.0 h |
| 2 | 1.5 s | Low in Buttress Alley: the pack sliding between the root fins, with tyre smoke | Golden Canopy, 17.2 h |
| 3 | 1.5 s | The tunnel camera in the Hollow, bursting onto Caiman Crossing | Golden Canopy |
| 4 | 2.0 s | The crane from the Caiman Steps pool: the rope span in the rain | Cloudburst, rain 1 |
| 5 | 3.0 s | **The Leap:** `glideSide`, the car crossing the gorge in front of the falls and the rainbow, through the Falls Ring | Golden Canopy, 18.5 h |
| 6 | 1.5 s | Temple Steps: a car off the stone step, down the causeway between lit fire bowls | Golden Canopy, 19.1 h |
| 7 | 2.0 s | Telephoto down the start straight: a car crossing the line as the sun sinks into the Mother Tree's crown | Sun in the Crown, 18.45 h |
| 8 | 1.5 s | Lily Lagoon at night: a glide over the lanterns and fireflies, the platform crowd cheering | Firefly Night, 20.1 h |

---

## 6. Photo-mode spots

| # | Spot | Where | Best in | Camera hint |
|---|---|---|---|---|
| 1 | The grid and the falls | pole (92, 3.9, 524), looking north | Golden Canopy's start | Low, past the car's flank. The falls 1 km ahead, with the Mother Tree's top above the rim. |
| 2 | Buttress Alley | sprint 300–600 | Buttress Ballet (steam, light shafts) | Mid-slide, beside a root fin 6 m tall |
| 3 | The Hollow's mouth | sprint 710, looking back in | any day event | The car framed in the trunk's mouth, with moss and bracket fungi |
| 4 | Caiman Crossing | sprint 800, from the sandbar side | Golden Canopy, 17.6 h | Caimans in the foreground, the car on the plank bridge |
| 5 | The rope span | sprint 1,416, from below | Cloudburst | Looking up 31 m, with rain streaks |
| 6 | The Leap mid-glide | sprint 1,962 → 2,234 | Golden Canopy, 18.5 h | Freeze at t 0.475 in the Falls Ring, with the falls and rainbow on the left |
| 7 | Brink Bridge | sprint 2,094, looking downstream | Golden Canopy | The river sliding to the lip 18 m away, with the gorge beyond |
| 8 | The causeway | sprint 2,600 (the jaguar statues) | Golden Canopy, 19.0–19.3 h | Down the viaduct, with fire bowls in a line and the last of the sun |
| 9 | The line at the deadline | circuit line (92, 470), looking north | Sun in the Crown | Telephoto: the sun in the crown, the falls below and right |
| 10 | Lily Lagoon | the glide's middle, at the Lily Ring (−235, 7.5, 550), seen from the platform | Firefly Night | Lanterns doubled in the water, fireflies, caiman eyeshine |

---

## 7. AI and difficulty

### 7.1 Open edges really open: today's AI falls

**The layout's sim had walls on every sprint open edge.** In the layout's open-edge patch, `computeWalls` skips samples
where `barrierAt(i) === 'none'`. But the constructor calls `computeWalls` before it sets `raceEnd`, and `barrierAt`
returns the run-off barrier for `i > raceEnd`, which is still 0 then.
- So on point-to-point routes every open edge kept its wall. Circuits are unaffected.
- `race.ts` calls `computeWalls()` again after construction.
- LAYOUT's sprint sims (`racesim`, `timeline`, `when`) are therefore invalid for falls. That includes its
  "0 rival respawns" and "AI caution is insurance only".
- When open edges are built for real (Greece's R1), set `raceEnd` before `computeWalls` (C1).

**With the edges open, today's AI** (Golden Canopy, 8 runs: eff 0.91 and 0.935, seeds 7, 11 and 13, with and without
the gate, `o*.txt`):
- **10 rival respawns and 1 pilot respawn.**
  - 9 are on Brink Bridge and its east end (2,106–2,130).
  - 2 are Dario's, on the trestle up the face (1,520).
- **Why** (`brink2.ts`):
  - The road round's r 25 and r 40 lead straight onto the bridge. The rival under-rotates out of the r 40 right with
    its steering saturated (`maxSteerAt`) and drifts to the open edge. The line there is +4.3 to +5.8 m, with halfW
    6.5–7.3.
  - Drifters (Dario 0.95, Pia 0.85) flick the handbrake into those corners.
- **A path margin alone doesn't fix it.** Keeping 1 m more from open edges (`c_*.txt`) still left 8 rival respawns and
  1 pilot respawn in 8 runs.

### 7.2 Three fixes (owner A or B: `src/game/ai.ts` and `race.ts`)

1. **No handbrake flicks** while an open edge is at the car or within 70 m ahead.
2. **Edge rescue.** On or within 30 m of an open edge:
   - predict the lateral position 0.7 s ahead: `lat − speed · sin(heading error) · 0.7`;
   - if it passes the asphalt edge − 0.3 m, and the car is heading outwards, cut the throttle and brake at
     clamp(0.3 + 0.3 × the overshoot, 0.3, 1).

   It costs nothing on wood or stone edges.
3. **Gate courtesy.** A rival that isn't flying a gate keeps 2 m to the non-kicker side of centre (`off = −2 · g.side`)
   from 160 m before the lip to 10 m past it, when:
   - the player has the gate latched;
   - both cars are within 200 m of the lip;
   - the two are within 45 m of each other.

   This is the AI half of Madrid's C2 (`clearLane`). It stops non-gating rivals braking for the road round in the
   player's kicker lane.

**Results** (all with the edges open):

| AI | Runs | Rival respawns | Pilot respawns | Pilot missed the Leap |
|---|---|---|---|---|
| Today's | 8 golden sprints (one without the gate) | 10 | 1 | 0 of 7 |
| + 1 m margin | 8 golden sprints (one without the gate) | 8 | 1 | 1 of 7 |
| + fixes 1 and 2 (margin 1 m or none) | 11 golden sprints, 3 Cloudbursts (two without the gate) | **0** | 0 | 2 of 12 (boxed in) |
| + fixes 1, 2 and 3 (the proposal) | 6 golden sprints, 2 Cloudbursts, 4 circuits (2 Várzea Dawn at 4 laps, 2 Firefly Night at 5) | **1** (Dario at 2,116) | 0 | **0 of 8** |

The drift-event calibration pilot keeps today's driving, so the drift targets measure the player's line, not caution
(7.5).

### 7.3 The gate decides the race

Under today's gate rules (`RIVAL_CLEAR` 320, `RIVAL_YIELD` 140, one rival at a time, 8 s apart, the player blocks),
usually **only one rival flies the Leap**. Margins with the three fixes (`k_*.txt`, `kc_*.txt`):

| Event | eff (B3 at Normal) | Pilot | Best rival | Margin |
|---|---|---|---|---|
| Golden Canopy | 0.91 (career race 5 is 0.915) | 106.3–106.4 s | 111.2–112.1 s | 4.6–5.5 % |
| Golden Canopy | 0.935 (harsher) | 106.4–107.1 s | 111.4–115.1 s | 4.1–8.1 % |
| Golden Canopy, free gates (any rival flies, 8 s apart) | 0.935 | 107.1 s | 108.4 s | **1.3 %** |
| Cloudburst | 0.92 (race 6) | 114.4–115.3 s | 121.0–126.9 s | 5.8–10.1 % |
| Várzea Dawn ×4 (dropped; the circuit's behaviour) | 0.92 | 221.6–221.7 s | 231.0–232.5 s | 4.2–4.9 % |
| Firefly Night ×5 | 0.935 (race 7 is 0.925) | 271.5 s | 280.5–284.9 s | 3.3–4.9 % |

**This is above B3's aim.** B3 aims for about 2.4 % at race 5, falling to about 1.9 % at race 7. The Amazon runs
2–8 points easier because:
- the gate is worth 6 s;
- only one rival flies it;
- a rival who falls loses 3–8 s.

**Recommendation.** Keep today's gate rules for city 2: a little slack while players learn open edges. If playtests
find the Amazon too easy, the lever is the free-gate spacing (C5). It closed Golden Canopy to 1.3 % at 0.935. Don't use
eff, which would also speed rivals into the edges.

### 7.4 Rivals and the open edges, by event

- **Cloudburst.** Wet grip on the Canopy Stair is the worst case, and it was clean with fixes 1 and 2 (0 respawns in 5
  runs). Rerun 10 seeds once the contract's rain grip lands.
- **Firefly Night.** The boardwalk's open straights are wide (halfW 6.3) and straight. The circuit had 0 respawns in
  4 runs, and the omega is railed (LAYOUT).
- **Rook** (aggression 0.9) bumps most. B4's `fairTraffic` should keep contact pushes away from open edges: no lateral
  push towards a `'none'` side (C3).

### 7.5 Drift calibration (`drift.ts`)

The drift pilot drives the Shearwater, with today's AI (no caution):
- median 14,919 points (seeds 5–7: 14,622–15,278);
- 127 s, 37–38 s of it drifting, 0 respawns.

Scaling Tarnside's [4000, 8000, 13000, 21000] by 14,919 / 31,148 gives **[2000, 4000, 6000, 10000]**. With the
caution fixes, the same pilot scores 12,205, which would give [1500, 3000, 5000, 8000]. Calibrate on the uncautious
pilot, as a player drifts.

---

## 8. The first 30 seconds (Golden Canopy)

Times are after the green light. The pilot starts last (P6, road 14 m), as in LAYOUT's `timeline.ts`, adjusted for the
Turnstile Launch.

| Time | Road m | Speed | What the player sees and does |
|---|---|---|---|
| −3.2 → 0 | grid | — | The countdown. A low shot past the rear wheels: the stilt stand's crowd to the right, the falls dead ahead under the Mother Tree. Radio `start`. |
| 0 → 7.5 | 14 → 186 | 0 → 169 km/h | The start straight up Falls Creek, the falls growing ahead. The pack spreads. |
| 7.5 → 20 | 186 → 604 | 93–124 km/h | **Buttress Alley** (drift zone 262–622): five bends between root fins. The boost bar fills, with `boostFull` near the end. |
| 20 → 22.5 | 604 → 706 | 121 → 172 km/h | Spend the boost into **the Hollow** (674–710): the trunk tunnel and its light shafts. |
| 22.5 → 25 | 706 → 816 | 172 → 119 km/h | Out onto **Caiman Crossing** (765–840), the first open edge. The plank bridge 5 m over the creek, caimans on the sandbar to the left. |
| 25 → 27.4 | 816 → 886 | 119 → 115 km/h | The r 60 right, then the **Turnstile Launch**, with `rampAhead` 150 m out. |
| 27.4 → 29.8 | 886 → about 956 | 115 km/h, in the air | **The first flight:** through the Turnstile Ring at the giant tree (about 28.6 s), then `launch`, `ring` and `landPerfect`. |
| 30 → 35 | 982 → 1,106 | 115 → 59 km/h | Brake for the r 60 left, then the r 30 hairpin round the Turnstile Tree (drift zone 1,040–1,140). |

In 30 seconds a judge has seen the falls, a drift filling the boost, a tunnel, an open bridge over caimans, a flight
through a ring at a giant tree, and a hairpin round it. The Leap comes at 0:59.

---

## 9. Performance plan by quality level

Base counts are from ATMOSPHERE 11 (measured) and LAYOUT 4.5. Gameplay's own items:
- one merged mesh for each route's kickers (`placementsView`, per style), 1 draw;
- the rings, 1 instanced draw (torus plus an emissive rim);
- the gates' dress, 1 draw (the Leap's root-bound stone platform and feather streamers; the lagoon jetty with lantern
  poles);
- the crowds, 2 draws (bodies plus banners), already in LAYOUT's list.

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Draw calls, worst place | about 142 | **about 180** (target 190–200) | about 216 | about 237 |
| Triangles, worst place | about 230 k | **about 480–500 k** (target 300–500 k) | about 680 k | about 730 k |
| Shadow map, extent | 1,024, 45 m | 2,048, 60 m | 2,048, 75 m | 4,096, 90 m |
| Shadow casters (ATMOSPHERE, measured) | 32 k | 60 k | 86 k | 96 k |
| SSAO | off | off | on | on |
| Scenery density, distance | 0.45, 380 m | 0.75, 650 m | 1, 850 m | 1.25, 1,100 m |
| Far plane | 2,600 | 3,600 | 4,200 | 5,200 |
| Kickers, rings and the gates' dress | all | all | all | all |
| Ring glow | emissive only | emissive + additive halo | same | same |
| Crowds | 50 % of the figures, no shadows | all, no shadows | all, with shadows | all, with shadows |
| Fireflies (night events) | 150 points | 1.1 k critter points | 1.4 k | 2.0 k |
| Caimans | static | vertex-animated jaws and tails | same | same |
| Mist, light shafts, debris, lens drops | off (ATMOSPHERE) | on | on | on |

**Medium's 180 draws, by source:**

| Source | Draws |
|---|---|
| The framework's base | 74 |
| Scenery (measured) | 83 |
| Atmosphere | 9 |
| Landmarks and spans | 4 |
| Glows | 1 |
| Caimans | 2 |
| Backdrop | 1 |
| River | 1 |
| Crowds | 2 |
| Gameplay | 3 |

That leaves 10–20 draws of headroom.

**Triangles.** About 400 k for scenery and atmosphere at Buttress Alley (ATMOSPHERE 11.2), plus landmarks, cars,
crowds and gameplay (kickers about 2 k each, rings about 1 k each).

**Measure the Leap separately.** The glide camera's +9° fov looks across the gorge and the floodplain, the widest view
in the city, with the falls' spray and the rainbow. Measure it in a Medium playtest. If it's over, use ATMOSPHERE 11.3's
cut order (canopy pokers, then understory reach, palm LOD and the shell grid), then scenery distance −10 %.

**What Low drops:** the critter points (except 150 fireflies on night events, which make the finale), caiman animation,
half the crowd figures, crowd shadows, ring halos, and ATMOSPHERE's list (mist, light shafts, debris, rain streaks, lens
drops).

**What Low keeps:** everything that is gameplay. Kickers, rings, gate dress and boost flames always draw, so a Low
player can read every flight.

**First frame and build.** Gameplay adds no files. The kicker patterns are tiny canvas textures or vertex colours, the
rings are geometry, and the crowd figures share the city's atlas. So nothing here moves the 40 MB first frame or the
150 MB build.

---

## 10. Radio (optional text)

The framework scopes lines as event, then route, then city (`_amazon`), then plain. These are offered for whoever writes
the city's radio. Speakers are tess, mags, nyx, dario and celeste only; Rook and Pia have no lines (contract B11).

| Key | id | Speaker | Line |
|---|---|---|---|
| `start_amazon-golden-canopy` | `tess_amz_canopy_start_1` | tess | "See the falls? That's the road. Slide the roots to fill your boost and save it for the plateau." |
| `start_amazon-cloudburst` | `tess_amz_storm_start_1` | tess | "Storm's coming over the escarpment. It'll be pouring on the Canopy Stair, and there's no rail up there." |
| `start_amazon-sun-in-the-crown` | `tess_amz_crown_start_1` | tess | "See the big tree at the end of the straight? Beat the sun into its crown." |
| `start_amazon-firefly-night` | `tess_amz_night_start_1` | tess | "Five laps into the dark. The lanterns mark the boardwalk. Past them it's water." |
| `gateAhead_amazon-canopy` | `tess_amz_gate_1` | tess | "The Leap's ahead. Carry your speed to the lip, or it won't let you fly." |
| `rampAhead_amazon` | `tess_amz_ramp_1` | tess | "Ramp ahead. Land it straight: half these roads have no edges." |
| `glideClean_amazon-canopy` | `tess_amz_glide_1` | tess | "Right past the falls. Tell me you saw that rainbow." |
| `glideClean_amazon-varzea` | `tess_amz_glide_2` | tess | "Over the lilies and down clean. The platform's on its feet." |
| `respawn_amazon` | `tess_amz_respawn_1` | tess | "No rails out here. Back on the road, go!" |
| `flight_nyx_amazon-canopy` | `nyx_amz_flight_1` | nyx | "Mind the edge. Oh, wait, there isn't one." |
| `flight_dario_amazon-canopy` | `dario_amz_flight_1` | dario | "Past the waterfall! Bellissimo!" |
| `win_sunset_amazon-sun-in-the-crown` | `tess_amz_crown_win_1` | tess | "You beat the sun to the crown. Look at that light." |
| `win_amazon-firefly-night` | `tess_amz_night_win_1` | tess | "Five laps in the dark and not one swim. The Sumaúma Cup is ours!" |

---

## 11. Changes proposed to other documents and the contract

**To `LAYOUT.md`:**
1. **Drop the Beach Launch (3,700) and the Beach Ring.** The lip is 140 m before the finish, and the contract's ramp
   rules refuse it.
2. **Add the Turnstile Launch:** `{ s: 886, kind: 'kicker', len: 14, h: 1.2, style: 'earth' }`. It is the first flight,
   27 s in, aimed at the Turnstile Tree. It lands on the S-bend straight about 34 m before the line brakes.
3. **Ramp styles:** Temple Steps `'stone'` (with `w: 7`, `len: 20`, `h: 1.6`), and the Root Hop `'earth'`.
4. **Rings in the contract's forms** (2.1).
   - The sprint has the Turnstile, Falls and Temple Rings; the circuit has the Root and Lily Rings.
   - LAYOUT's `yaw: 0` was east in `walk()` terms. In the contract `yaw` is `Vehicle.heading`, so the gate and ramp
     forms are used instead.
   - LAYOUT's Falls Ring point was 12.6 m off the real line.
5. **Set pieces.**
   - Drop the sprint's second `low` (3,830): it never fires.
   - Add `side: 1` to both glides.
   - Check the circuit's crane at 1,430, which is inside the lagoon shortcut, or move it to 1,590.
6. **Crowds:** the `crowds` entries in 2.1. Temple Steps gets `crowd: false`, and a ruin-wall group at s 2,575, right.
   `clear.ts` must confirm 4 m from the corridor.
7. **Re-run the sprint sims with real open edges.** LAYOUT's `racesim`, `timeline` and `when` built the sprint with
   walls on every open edge (7.1). Its "0 rival respawns" and "AI caution is insurance only" don't hold: open edges
   need the AI fixes in 7.2.
8. **Overhead clearance over the flight zones.** Nothing within 12 m of the road over 871–991 and 2,665–2,785 (sprint)
   and 725–845 (circuit), using `rampFlightZones`. This covers canopy, branches and lianas. The Turnstile and Root Hop
   zones are under forest.
9. **If the sprint's length cap is taken** (the walk starts at (92, 450) with `S(140)`), subtract 110 from every sprint
   `s` in this file. The race and the flights don't change otherwise.

**To `ATMOSPHERE.md`:**

10. **The events of section 1 replace section 12's suggestions:**
    - the golden sprint is unchanged;
    - the dawn circuit leaves the career. `RIVER_MIST` stays for later, and if the dawn circuit returns, use sunYaw
      +0.5, not 0 (1.1);
    - the afternoon storm becomes `CLOUDBURST`, timed for the sprint (1.2);
    - the night circuit runs 18.6 → 21.4 with `FIREFLY_NIGHT`, so lap 1 has the sunset;
    - the drift event gets `MORNING_STEAM`;
    - the sunset event is new (1.3);
    - the midday time attack is not used. Time trials take Golden Canopy's and Firefly Night's looks (B6).
11. **The sunset event's sky.** `clear(0.2)`, with no fog key above 0.08, so the Mother Tree stays sharp at 978 m. The
    crown must occlude the sun's disc; it does if the sun is drawn as sky behind depth-tested geometry.

**To `LANDMARKS.md`:**

12. **Dress the Turnstile Launch** as an earth kicker:
    - a root-bound bank of red earth;
    - two marker poles with macaw-feather streamers (pattern only);
    - the crowd of about 8 behind the rail on the right.
13. **The Mother Tree's crown** is now an event's finish line.
    - Its silhouette must read at 978 m against a bright sky: the umbrella's top 146–152 m, its edge, and gaps for rays.
    - Keep it inside Low's far plane, as it is today.

**To the contract and engine** (owner A unless noted):
- **C1. Open edges.** Set `raceEnd` before `computeWalls()` (or have `barrierAt` ignore `raceEnd` during
  construction), so a point-to-point route's `'none'` zones really have no walls.
- **C2. Falls.**
  - Use Greece's R2 fall respawn for the player, with an Amazon trigger: 3 m below the road for 0.5 s, or water.
  - Test the splash against the water's own surface (`waterY(x, z)`), not `y < 0.6`.
  - Respawn points round gates as in 3.3: the road round respawns where it fell; a car that flew respawns at the
    landing + 7 or later.
- **C3. AI edge manners** (`ai.ts`, owner A or B): no handbrake flicks within 70 m of an open edge, and the edge rescue
  (7.2). B4's `fairTraffic` makes no lateral push towards a `'none'` side.
- **C4. Gate courtesy** (7.2): the AI half of Madrid's `clearLane`.
- **C5. Optional free gates.** Any rival may fly, 8 s apart, if the tour wants B3's margins here (7.3). Not
  recommended for city 2.
- **C6. Camera and crowd hints.**
  - `WingGateDef.look?: { yaw, from, to }` turns the chase camera during a glide.
  - `SetPiece.side?: 1 | −1` sets the glide camera's side.
  - `RampSite.crowd?: boolean` (default true) means no crowd spot at a ramp on an open edge.
- **C7. `sunToward`** (Japan's) serves the Amazon's sunset event, with the target point and finish eye in 1.3.

---

## 12. Tests to add (in `cities/amazon` or the contract's suites)

- **Placements.**
  - `validateRamps` and `validateRings` pass for both routes with the data in 2.1.
  - `resolveRings` gives the points in 2.4, within 0.2 m.
  - `rampFlightZones` gives 871–991 and 2,665–2,785 (sprint), and 725–845 (circuit).
- **Open edges.** With C1, the sprint's `walls` have no segment with both ends inside 765–840, 1,150–1,585, 2,064–2,124
  or 2,600–3,058. The circuit's have none inside 1,195–1,318 or 1,543–1,592.
- **`amazon-sun-in-the-crown`.**
  - At `sweep.to` the sun's centre is within 0.3° of the crown top (78, 150, −508), seen from (92, 5.2, 470).
  - `deadline === sweep.to`, and `targets[0] === 140000`.
- **The fall respawn** (C2):
  - A car pushed off Brink Bridge respawns on the road round (2,040–2,124), not before 1,962.
  - A car falling at circuit 1,575 respawns at or after 1,576.
  - A player off Caiman Crossing onto the sandbar respawns within 1 s with no key pressed.
- **Headless 6-car runs of each race**, at Normal, over 10 seeds:
  - open-edge respawns average at most 0.2 a race on the sprint, and 0 on the circuit;
  - the pilot is never refused the Leap by "Too slow" in traffic.
- **Career data.**
  - Every event id starts with `amazon-`.
  - Races have 5 rivals; solo events have 0.
  - The cup's `FIRST_EVENT` is `amazon-golden-canopy`.
  - Time trials exist for both routes, with the looks in 1.5.
