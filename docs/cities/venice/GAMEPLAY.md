# Venice: gameplay and cinematics

Gameplay design for Venice (city id `venice`, routes `venice-laguna` and `venice-ponte`), the tenth and last city of
the tour. It covers the career events, the flight line (Il Volo della Dogana, three ramps and five rings), hazards,
crowds, the signature moment's cameras, photo-mode spots, AI concerns, the first 30 seconds and the performance plan.

It follows `LAYOUT.md` (coordinates, names, `s` along the road) and `ATMOSPHERE.md` (sky recipes A–H and N, sun
positions, costs). It also follows the Japan framework (`scratchpad/japan/DESIGN.md`: ids prefixed `venice-`, one
championship, `setPieces` as director hints) and the gameplay contract as revised about 22:45 UTC on 7 December
(`scratchpad/gameplay/GAMEPLAY.md`: `RampSite`, `RingSite`, `CrowdSite`, the ten ramp rules, `FLIGHT`, the gate
corridor, boost and the career rules). Every change this file asks of another document is in section 11.

**Measured, not guessed.** The numbers come from scratch scripts in
`docs/cities/venice/gp/`. They run headless with `tsx` from the repo's folder
(read-only) and play no sound. Placements are checked with **the contract's own `placements.ts`** (its code copy in
`scratchpad/gameplay/cc`), run on Venice's sim tracks.

| Script | What it does | Output |
|---|---|---|
| `final-check.ts` | The proposed placements (2.2, 2.3) through the contract's `validateRamps`, `validateRings`, `resolveRings`, `nominalFlight` and `rampFlightZones` | `final-check.txt` |
| `contract-check.ts`, `contract-check2.ts` | `rampSpots` for both routes; R1–R3 at LAYOUT's positions; R3 with the hump moved 4–10 m; the causeway kicker at six spots; gate-ring positions | `contract-check.txt`, `contract-check2.txt` |
| `check2.ts` | The crest rules recomputed by hand, with the speed profiles under R1 and R3 | `check2.txt` |
| `check.ts` | Gate lip and landing heading errors for Venice and today's six gates (the ramp part uses the old rules: superseded) | `check.txt` |
| `voloView.ts`, `lineGround.ts`, `spots.ts` | What the Volo's line passes (landmarks, heights, bearings to the Campanile); what lies under it; land or water under camera spots | console |
| `flight2.ts` | The Volo flown by the test pilot under steer schedules, with the contract's gate corridor (6 m, narrowing from t 0.8), engine flare 0, 0.7 and 1 | `flight2.txt` |
| `flight3.ts` | Two ways to keep early leans on asphalt that don't work (a tighter end corridor, a pull-back past the edge) | `flight3.txt` |
| `flight4.ts` | The same matrix with the line's target moved 3 m north of the Molo's centre (`LANDLAT=-3`) | `flight4.txt` |
| `flight.ts` | Older runs (corridor 10 m) and lip speeds 33.6–50 m/s | `flight.txt`, `flight-speed.txt` |
| `race.ts` | Headless races with today's race and AI code: gates free (A2), rivals at the race-4-on pace (eff 0.935 with `style'`), the flight steering, landing grades, rival gate decisions (`WHY=1`). Switches: `LANDLAT`, `FLARE`, `CORR=contract`, `GAP`, `PB=fly`/`off`, `MINA`, `GATES=0`, `LAPS`, `WET`, `BZ`/`DR` (detour) | `solo-*`, `c1-*` to `c5-*`, `c2off-*`, `why-*`, `wet.txt`, `sprint-marks.txt` |

`gp/src` is a copy of the repo's `src` with LAYOUT's sim `track.ts` (humps) and `vroutes.ts`, plus scratch-only
patches: the contract's flight steering, gate corridor and an optional landing flare (`car/physics.ts`), an optional
landing offset (`world/track.ts`), and the rival-gate switches and logs (`game/race.ts`). Today's code has no ramp
flights, boost, rings or dives, so ramp flights use the contract's formulas with the lip speeds the AI really reaches,
and the sims' Volos have no dive (about 0.4 s slower for every car, 2.1).

---

## 0. Summary

- **Signature: Il Volo della Dogana.** A 208 m, 6.1 s flight off the Zattere, under the Dogana's golden globe, over
  the mouth of the Grand Canal and the Bacino, through two rings (one of which frames the Campanile d'Oro), onto the
  Molo in front of the landing crowd. It is worth **11.9 s a lap** on both routes (measured), twice Madrid's gate
  (5.4–5.7 s).
- **The Volo lands 21° off the Molo's heading.** With the contract as written, nobody can land it perfectly and every
  rival lands rough. Proposed (C1, measured): a landing flare plus the line's target 3 m north of the Molo's centre.
  Then a passive landing is clean, a right lean as the quay edge passes under the nose is perfect, and every landing
  in the test matrix stays on asphalt.
- **Rivals can't share the Volo** under today's gate rules, so a pilot who flies it wins by 10–13 s. Proposed (C2,
  measured): rivals may follow a flying player, and Venice's gate is a "shared" gate. Then P2 flies with the player
  every lap and finishes 0.6 s (sprint) to 4.4 s (3 laps) behind: close to the contract's 1.3 % margin.
- **Ramps** (all pass the contract's checks): a new timber kicker on the causeway, **La Passerella**, 394 m into the
  first Venice race (the contract asks each city's first race for a kicker 150–600 m in); **R2 Ponte Grande** (a crest)
  on the circuit; **R3 Ponte delle Sfide** (a crest) on the sprint, with its hump moved 8 m. **R1 Ponte dei Fanali
  can't be a ramp** (it is 111 m from the line and a braking zone follows): it stays a bridge that hops cars.
- **Career: Coppa della Laguna**, five events: a golden sprint arriving across the lagoon, an acqua alta drift, a storm
  that clears into a rainbow on lap 3's Volo, a race against the sunset where Volos are medal steps, and the finale,
  Notte dei Fuochi, a night circuit under fireworks.
- **Performance:** every Medium view about 125–165 draw calls and up to about 420 k triangles; Low about 120–130.

---

## 1. The career: Coppa della Laguna (`venice-cup`)

One championship per city (framework). Venice is the 10th city, so every Venice race is career race 4 or later under
the contract (B3): eff = min(0.935, 0.91 + 0.005(n − 4)) × {easy 0.97, normal 1, hard 1.02}, which is 0.935 here, with
`style'` and tune `{ boostWill 1, airWill 1, fair, no hold }`. The `pace` field applies only outside the career
(`careerIndex < 0`). Only P1 moves the player on; non-race events need Gold.

`FIRST_EVENT` within the cup is `venice-arrivo` (a race, as the tests require).

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather (ATMOSPHERE 6.1) | sunYaw | Rivals | Targets (ms) | Reward |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `venice-arrivo` | Arrivo | sprint | venice-ponte | 1 | 17.6 → 18.6 | `GOLDEN_LAGOON` (B), clear, baseCloud 0.2 | −0.35 | mags, dario, nyx, rook, pia | [0, 0, 0, 69000] provisional | 4,000 |
| 2 | `venice-acqua-alta` | Acqua Alta | drift | venice-laguna | 2 | 10.0 → 10.6 | `ACQUA_ALTA` (H): wet 0.85 → 0.8, light rain, pearl sky | −0.35 | none (solo) | scores, from the pilot's score | 4,500 |
| 3 | `venice-temporale` | Temporale | circuit | venice-laguna | 3 | 16.4 → 17.8 | `TEMPORALE` (E): rain laps 1–2, clearing on lap 3 | −0.35 | celeste, pia, mags, nyx, dario | [0, 0, 0, 212000] | 6,000 |
| 4 | `venice-ultimo-raggio` | L'Ultimo Raggio | sunset | venice-laguna | 3 | 18.55 → **19.0** (= `deadline`) | `ULTIMO_RAGGIO` (A), clear, fog 0.05 | −0.35 | none | [236000, 212500, 196000, 183000] | 8,000 |
| 5 | `venice-notte-dei-fuochi` | Notte dei Fuochi | circuit | venice-laguna | 3 | 21.6 → 22.4 | `FUOCHI` (N): wet 0.1, fireworks | +2.74 | mags, nyx, celeste, dario, rook | [0, 0, 0, 185500] | 15,000 |

**Targets** follow `scripts/time-events.ts`: races [0, 0, 0, 0.98 × the pilot]; sunset and time trials
[1.25, 1.125, 1.04, 0.97] × the pilot; all rounded to 500 ms; drift targets are scores set by hand from the pilot's
score the script prints. The fourth medal is Zenith; in races P1 under `targets[3]` is Zenith, else P1 gold, P2 silver,
P3 bronze. From the measured pilot runs:
- **Arrivo:** 0.98 × 70.53 s (the pilot in the pack; 70.65 s in `c1-ponte.txt` gives the same target). Provisional:
  those runs include a respawn after R3 (today's code has no crest flight) and no Passerella flight. Retime once A's
  ramps are in.
- **Temporale:** 0.98 × 216.33 s, at a constant wet 1.0, with the older flight steering (`wet.txt`). Recipe E dries
  on lap 3, so the real target will come down.
- **Notte dei Fuochi:** 0.98 × 189.40 s, dry (the pilot in the race, `c1-laguna.txt`).
- **Acqua Alta:** run the script after the routes land.
- Every target is recomputed by `scripts/time-events.ts` from the shipped code; these show what the ladder will be.

**Rewards** use Japan's scale as placeholders (the cup bonus 15,000), a little higher because this is the last cup;
the tour's economy owner sets the real numbers.

**Rivals.** Five in each race. Each rival races at least twice (mags 3, nyx 3, dario 3, celeste 2, rook 2, pia 2). All
four voiced rivals race the finale, so their `flight_<rival>` lines can play over the last Volo. Rook and Pia have no
voiced lines (contract).

### 1.1 Why each event is different

1. **Arrivo (golden sprint).** The only point-to-point: you arrive.
   - It opens with 846 m of causeway at up to 277 km/h (the pilot in the pack, with slipstream), the sun 142° off the
     nose and the skyline growing gold ahead.
   - The whole pack flies La Passerella 10 s in, past the Isola del Faro's lighthouse.
   - Then the Porta di Terra drift zone, the Riva del Vin with the Grand Canal open on the left, R3 over the Rio di San
     Polo, and the Volo.
   - The finish is on the Molo at s 3444, (−121, 121), 102 m after the Volo lands, so the sprint is decided in its
     last 10 seconds.
   - The run-off runs 88 m along the Molo, turns left through a 25 m radius between the two columns and runs 60 m north
     up the Piazzetta. The winner stops at (25, 56), facing the Campanile d'Oro 85 m ahead.
2. **Acqua Alta (drift).** The only daytime event and the only solo drift.
   - A pearl sirocco sky, water lying on the Piazza and the Molo (ATMOSPHERE 7.3), raised passerelle as dressing.
   - Grip 0.76 makes long slides easy to start and hard to hold against the stone.
   - Points count double (`DRIFT_ZONE_MULT` 2) in Campo dei Remi and the Zattere turn (s 1500–1830). The Greci, Lorenzo
     and Leoncini corners link up between.
   - Gates stay open in drift events (air and landing points), but the Volo skips the four detour corners, so here it
     is a scoring trade-off, not a shortcut.
3. **Temporale (storm circuit).** Rain on laps 1–2 (grip down to 0.72) on 90° canal corners lined with stone, and the
   Volo flown through rain over a grey Bacino.
   - Then the storm breaks. Race progress follows the leader's distance, so the hour reaches 17.69 h (progress 0.9217)
     exactly as the leader flies lap 3's Volo.
   - The sun comes out behind the glide, and the rainbow stands ahead-left over San Marco (ATMOSPHERE 5.2).
4. **L'Ultimo Raggio (sunset).** Solo, against the clock, which ends the run at 19.0 h.
   - The sun is low ahead on the Piazza and R2, and dead behind on the Volo (about 175° off the glide's heading),
     lighting the domes gold.
   - Volos are medal steps (1.3).
5. **Notte dei Fuochi (the finale).** Night, the lamps and their streaks on the water, and the moon dead ahead on the
   start straight over the Lido.
   - Fireworks over the Bacino are timed to the leader's laps.
   - The last Volo of the tour flies through the bursts onto the Molo and its crowd.

### 1.2 Weather keys

Name the five recipes in `src/cities/venice/events.ts` (or `sky.ts`) as constants, copied from ATMOSPHERE 6.1
without change: `GOLDEN_LAGOON` = B, `ACQUA_ALTA` = H, `TEMPORALE` = E, `ULTIMO_RAGGIO` = A, `FUOCHI` = N. Recipes D
(dawn mist) and F (bora noon) go to the time trials (1.4). G (dusk) is left for the title screen.

### 1.3 The sunset run: the Volo ladder

`deadline` 19.0 = `sweep.to` (test). ATMOSPHERE ends the sweep at 19.0 because the engine's sun-to-moon light swap at
about 19.0 h would pop the light blue on lap 3. Sunset progress follows the clock, `progress01 = time /
(targets[0] / 1000)`, so the sun sets at `targets[0]`.

The targets are the convention's ratios of the pilot's 3-lap solo time with the Volo on every lap: 188.68 s
(`solo-laguna-3.txt`), so the sun sets at 236.0 s. Times with fewer Volos add 11.9 s per Volo missed (measured on
2 laps: 127.16 s with the gate, 150.92 s without):

| Medal | Target | Pilot with 0 / 1 / 2 / 3 Volos (≈ 224.3 / 212.4 / 200.6 / 188.7 s) |
|---|---|---|
| Bronze (the sunset) | 236.0 s | all four |
| Silver | 212.5 s | 1 Volo (on the line: 0.1 s inside), 2 or 3 Volos |
| Gold | 196.0 s | 3 Volos (2 miss by 4.6 s) |
| Zenith | 183.0 s | 3 Volos and 5.7 s better than the pilot |

So the ladder follows the number of Volos: none gives bronze, one or two silver, three gold. A player 3 % slower than
the pilot needs all three Volos for Gold. One Volo sits on the silver line, so the shipped targets decide which side
of it it falls; either is fair.

### 1.4 Time trials (starter car)

The contract's time trial: the albatross; closed routes run 2 laps; targets [1.25, 1.125, 1.04, 0.97] × the pilot.

| Route | Sky | Pilot (albatross, measured) | Targets (ms) |
|---|---|---|---|
| venice-laguna, 2 laps | F, bora noon (crystal air, the Alps sharp) | 127.16 s, with the Volo on both laps (`solo-laguna-on.txt`) | [159000, 143000, 132000, 123500] |
| venice-ponte | D, dawn mist (the sun on the Campanile's spire from the causeway) | 70.26 s, with one respawn after R3 (`solo-ponte-on.txt`) | provisional [88000, 79000, 73000, 68000]; retime once A's crest flights land |

The ghost shows the Volo plainly: it is worth nearly 12 s of the lap, the obvious hunt.

---

## 2. The flight line

### 2.1 Il Volo della Dogana (wing gate 0, both routes)

**Numbers** (`check.txt`, LAYOUT 2.4):

| | Laguna d'Oro | Ponte Lungo |
|---|---|---|
| Kicker lip | s 2025, (−418.1, 3.5, 195.5), the outer (right, south) lane of the Zattere | s 2952, the same point |
| Lands | s 2413, (−224.1, 2.5, 121.1), on the Molo; half-width 7.0 m | s 3342 |
| Span, apex | 208 m, 8.0 m (y 11.0 at u 0.5) | 209 m, 8.0 m |
| Bearing | compass 69° | the same |
| Lip heading error | −20.9° (0.365 rad): the player's limit is 0.45, the rivals' 0.38 | −20.7° |
| Landing heading error | **−20.7° (0.361 rad)**: clean needs < 0.35, perfect < 0.12 | −20.5° |
| Glide time | 6.1 s from a 33.6 m/s lip (measured) | the same |

Today's six gates land 0.7–5.1° off their road (Corniche 5.1°, Halvard −1.9°). Venice's landing is four times the
worst of them. It can't be fixed by moving the gate: the lip is 74 m south of the Molo's line, so a line within 7° of
the Molo would land 600 m east, past the finish. It has to be flown (C1).

**What the flight shows** (`voloView.ts`; u is the fraction of the line; the times are lap 1 of the circuit race,
launch at 54.7 s, touchdown at 60.8 s):

| u | Time | What passes |
|---|---|---|
| before the lip | 48–54.7 s | The kicker rises in the right lane as the car leaves the Zattere corner (220 m out). The café pontoons' crowd (ZP) on the right, over the Giudecca canal. |
| 0–0.2 | 54.7–55.9 s | Over the Punta. Its crowd (CZ) 23 m to the left; Santa Maria della Bonaccia's dome (62 m tall) 62 m to the left. |
| 0.29–0.35 | 56.5–56.8 s | **The Dogana's tower**, 21 m to the left. It is 26 m tall and the line is at y 9.6, so its golden globe and Fortune weathervane stand about 16 m **above** the car: you fly under the crown. **Ring E** sits on the line here. |
| 0.31–0.46 | 56.6–57.5 s | The customs house (12 m tall) 31 m left. |
| 0.35–0.76 | 56.8–59.3 s | Open water 7–11 m below. The spectator flotilla on the right (nearest 26 m, at u 0.41); the moored gondolas on the left (nearest 29 m, at u 0.65). The Libreria almost dead ahead, the columns and the Palazzo del Doge to its right, San Giorgio across the Bacino ahead and to the right. |
| 0.4–0.6 | 57.1–58.4 s | The Campanile d'Oro 390–349 m ahead, 8.8–9.8° left of the line, up to 98 m tall. **Ring B** (u 0.6, 7 m left of the line) lines up with it from u 0.4. |
| 0.87 | 60.0 s | The line crosses from water to the Molo's white stone edge; asphalt from u 0.90. |
| 0.96–1 | 60.6–60.8 s | The Molo palazzi 21 m left; touchdown in front of the landing crowd (CM), 14 m left. |

**The landing** (`flight2.txt`, `flight4.txt`; the test pilot, a 33.6 m/s lip, the contract's corridor; "align" is the
car's heading against the road at touchdown; "lat" is the touchdown point from the road's centre, + = right, toward
the Bacino; the asphalt ends at ±7.0 m):

| Steering in the air | Contract as written | Flare 0.7, target on the centre | **C1: flare 1.0 + target 3 m north** | Flare 0.7 + target 3 m north |
|---|---|---|---|---|
| None (every rival, a passive player) | 20.8°: **rough** | 14.1°: clean | 11.6°: clean (lat 1.9) | 14.6°: clean (lat 1.0) |
| Full right from t 0.80 | 15.1°: clean (lat 6.6) | 13.8°, **off the asphalt** (8.1): rough | 12.5°: clean (6.0) | 14.6°: clean (5.2) |
| Full right from t 0.85 | 11.0°: clean | 6.9°, off the asphalt (7.1): rough | 6.9°: clean (5.1) | 8.1°: clean (4.3) |
| Full right from t 0.90 | 11.1°: clean | 4.5°: perfect | **2.6°: perfect** (3.5) | 4.9°: perfect (2.6) |
| Full right from t 0.95 | 16.2°: clean | 9.5°: clean | **6.8°: perfect** (2.1) | 9.8°: clean (1.2) |
| Ring B (left t 0.3–0.6), no more | 21.7°: rough | 15.0°: clean | 12.6°: clean | 15.5°: clean |
| Ring B, then right from 0.90 | 12.1°: clean | 5.4°: perfect | **5.0°: perfect** | 5.9°: perfect |
| Full right from t 0.6 | not run | not run | 20.5°: rough | 20.8°: rough |
| Full left from t 0.6 | not run | not run | 12.4°: clean | 15.5°: clean |

- **As written, nobody lands the Volo perfectly** and every rival lands rough (no burst). The best is 11°: full lean
  gives 0.30 rad of heading, and the lateral correction eats part of it.
- **The flare** (C1) turns the wing's heading from the glide bearing to the landing road's heading over t 0.75 → 1.
  On its own it makes early leans land past the right edge of the asphalt, toward the Bacino parapet. The heading
  turn carries the car sideways, and neither a tighter end corridor nor a pull-back past the edge stops it
  (`flight3.txt`: still 7.1–8.6 m).
- **The target 3 m north** (`landLat −3`, C1) fixes that: every landing in the matrix stays between −5.4 and +6.0 m.
- With both, the Volo plays as intended:
  - everyone lands clean;
  - a right lean started as the quay's white edge passes under the nose lands it perfectly (started between t 0.86 and
    0.95: a window of about half a second);
  - leaning too early, or for too long, is clean or rough.
- Flare 1.0 gives a wider perfect window than 0.7 (t 0.9–0.95 against about 0.9 only), which is kinder to a judge
  playing once.
- The flare moves today's gates by under 5°.
- Faster lips still work: with flare 1.0, right from 0.9 lands perfectly from 40 and 45 m/s lips (3.4° and 4.8°,
  glides of 5.1 and 4.5 s; measured with the target on the centre, landing 6.0 and 5.8 m right, on asphalt).

**Ring B, the skill ring.** Full left from t 0.3 to 0.6 reaches 6.1 m left of the line (the corridor's 6 m) and
passes 1.6 m from the ring's centre, inside its 3.5 m radius. Then a right lean lands it. So the Volo's skill line is
an S in the air: **left for the ring, right for the landing**. The ring is 7 m off the line, outside the contract's
height-easing reach (r + 2 = 5.5 m), so rivals (steer 0) never take it: it is the player's alone.

**Dives.** Under the contract, gate dives start from t 0.35, go at most 6 m below the line and never closer than 3 m
to the ground or water, speed the car up (+3 m/s², up to the start speed + 8) and never land early. Over the Bacino
the line is 7–11 m up, so the floor holds the car 3 m above the water. The safety net (wheels touching water in a gate
flight → rescue to the landing) should never fire on the Volo. A full dive from t 0.35 adds up to 8 m/s and takes
about 0.4 s off the glide (computed: the scratch physics has no dive). Rivals always dive on gates.

**Lip speed shortens the glide** (`flight-speed.txt`): 6.07 s at the AI's 33.6 m/s, 5.07 s at 40, 4.48 s at 45 and
4.02 s at 50 m/s. The AI holds only 33 m/s for the last 75 m (`ai.ts` line 197). Rivals don't boost on a gate's run-up
(A6), but the player can. A player who keeps the throttle flat out of the Zattere corner and burns boost gains 1–2 s
per Volo, on top of the gate itself.

**The run-up trap.** The Punta corner (left, 13 m/s) is 26 m after the lip, so the speed profile at the lip is
21 m/s, under the gate's 24 m/s.
- A player who brakes for the corner gets **'Too slow'** inside the last 70 m, then has to make the corner at 13 m/s.
- The `gateAhead` call (250 m out, s 1775), the `gate2` tip and the gate's refusal line (section 10) must all say
  "stay off the brakes".
- The Punta corner's braking boards go on the inside (left) only, after the kicker (L7).

### 2.2 Ramps

All Venice ramps pass the contract's `validateRamps` (`final-check.txt`). Under the contract a flight's length is
D = clamp(flight × wingLift × v / 35, 30, 90), where v is the lift-off speed. At Venice's lip speeds every flight hits
the 90 m cap, with a 10 m apex.

| Ramp | `RampSite` | Race m | Contract check | Lip speeds (sims) | Flight at race speed |
|---|---|---|---|---|---|
| **K1 La Passerella** (sprint, the causeway) | `{ s: 430, kind: 'kicker', style: 'planks' }` | 394 | passes: the first race's kicker 150–600 m in (contract 11.5 and 11.7) | about 245 km/h (the pack at s 500: 247–255 km/h) | 90 m, s 430 → about 520, 1.3 s |
| **R2 Ponte Grande** (circuit) | `{ s: 1261, kind: 'crest', flight: 80, style: 'stone' }` | 1261 | passes: κ 0.0232 lifts off at 20.6 m/s (needs ≤ 45); the top 1.8 m above the road 20 m away | 210–214 km/h | 90 m, lands about s 1350, 1.5 s |
| **R3 Ponte delle Sfide** (sprint) | `{ s: 2420, kind: 'crest', style: 'stone' }`, with the hump moved 8 m along (L3) | 2384 | passes once moved; at today's top (s 2412) the road turns 0.258 rad under the flight (limit 0.25) | 222–236 km/h | 90 m, lands about s 2510, 1.4 s |
| R1 Ponte dei Fanali (circuit) | **none** (L1) | 136 | fails: the first launch point is 111 m from the line (needs 150), and a car arriving at 55 m/s would brake in the air (the profile falls to 42.7 m/s by s 244 for the Greci corner) | 170–181 km/h on lap 1, 211–220 km/h later | none; a natural hop (below) |

- **Why R1 can't be fixed by moving the line:** the profile holds within 2 m/s of the arrival speed (55 m/s) only to
  s 190, and rule 4 checks it to 110 m past the last launch point (the top + 20), so the top would have to be at
  s 60 or earlier. Rule 1 needs the first launch point (the top − 25) at race m 150 or later. Both can't hold.
- **The Fanali hop.** The bridge stays as drawn and throws every car on its own, with no wing and no grade. LAYOUT's
  ballistic table gives 44 m at 45 m/s, 58 m at 54 m/s and 73 m (2.6 m high, −6.5° to the road) at 62 m/s. Every
  sim race ran over it: the hop lands before the Greci braking, with no respawn or wall hit in any run.
- **Flight zones** (`rampFlightZones`): sprint s 415–535 and 2380–2545, circuit s 1221–1386. They hold no arches,
  signs or laundry lines below road + 16 m. Both crest zones run on bridges and fondamente with nothing overhead;
  LAYOUT must keep San Polo's laundry out of 2380–2545 (L4).
- No gate run-up, lip or landing is within 60 m of a ramp, and no ramp touches a drift zone.
- The Arco della Sera (s 1135) is outside R2's zone.
- **Every car flies every ramp:** all lip speeds are far above `RAMP.wingSpeed` (22 m/s), and the contract's ramp
  corridor keeps them over the asphalt. This includes R3, which today's ballistic code throws 18 m sideways over the
  wall at 236 km/h (measured respawn at s 2540), so A's crest launch must be in before Venice ships (test, section 12).

**What each flight shows:**
- **La Passerella** (Arrivo, 10.3 s in): the pack flies together over the causeway.
  - The Isola del Faro's white lighthouse, chapel and cypresses pass 42 m to the left mid-flight; the rail viaduct's
    arches run on the right.
  - The city is low and gold 2 km ahead, and Ring P hangs over the middle of the flight.
  - It is a timber ramp in the style of the raised walkways Venice sets out for high water.
- **R2, Ponte Grande** (about 35 s into a lap): up the 10 % ramp between the shop arcades, then out over the Grand
  Canal, gondolas below and palazzi on both banks, through Ring C. At sunset (A) it flies into the sun.
- **R3, Ponte delle Sfide** (sprint, about 48 s in): over the Rio di San Polo into the narrow streets, through Ring D,
  with Dorsoduro's campo ahead.
- **The Fanali hop** (every lap, about 6 s in on lap 1): for a beat the camera looks up the narrow Rio di Palazzo at
  the white, enclosed Ponte del Silenzio; then the pack comes down on the Riva.

### 2.3 Rings

All pass `validateRings` (`final-check.txt`). Centres are from `resolveRings`.

| Ring | `RingSite` | Route | Centre (x, y, z) | Where | Who takes it |
|---|---|---|---|---|---|
| P | `{ ramp: 0, t: 0.5 }` | ponte | (−2098.8, 11.6, −693.3) | La Passerella's flight, beside the Isola del Faro | everyone |
| D | `{ s: 2444 }` | ponte | (−666.4, 10.4, −117.8) | R3's flight (t 0.34) | everyone |
| C | `{ s: 1291 }` | laguna | (−357.1, 14.1, −70.0) | R2's flight over the Grand Canal (t 0.38) | everyone |
| E | `{ gate: 0, t: 0.3 }` | both | (−359.9, 8.9, 173.1) | the Volo, on the line beside the Dogana's tower, the globe overhead | everyone who flies the Volo |
| B | `{ gate: 0, t: 0.6, lat: -7, r: 3.5 }` | both | (−304.2, 10.3, 144.3) | the Volo, 7 m left of the line, framing the Campanile d'Oro | only a player who leans left |

Circuit: 3 rings (E, B, C). Sprint: 4 (P, D, E, B). The Volo carries 2 (the limit is 3).
- The centres are for today's line (`landLat` 0). Gate rings are placed from the gate's line, so with C1's `landLat`
  −3 rings E and B move 0.9 and 1.8 m north with it. Resolve them after `landLat` is applied: Ring B must stay 7 m off
  the line, outside the rivals' easing reach.
- At race speed the flights are 90 m long with a 10 m apex, not the nominal 70–80 m the rings sit on. Launched at the
  site they pass 0.3–0.8 m from the centres of P, C and D (computed with the contract's flight shape); a crest that
  lifts off 10 m early passes about 2 m above. All are inside the 4.5 m radius and the ±4 m easing.
- LAYOUT's Ring A (on R1) goes with R1. Ring E replaces it, so every lap of both routes still has a ring the whole
  field takes.

### 2.4 Boost

- **Fills** (drifting only, 0.2/s): the Greci and Lorenzo corners (21–22 m/s), the Leoncini, Campo dei Remi's long
  left and the Zattere corner (the drift zone), the Porta di Terra (sprint), and, for cars that miss the gate, the
  Punta and Molo corners. The Volo skips four drift corners, so flying costs a little bar.
- **Pays** (about +13 % top speed):
  - the Piazza into the sun (s 998–1205) and the climb to R2;
  - the Fondamenta past the Pescheria;
  - the Riva del Vin and the causeway (sprint);
  - above all, **the Zattere into the Volo**, where only the player boosts (2.1).
- Ramp flights at Venice already hit the 90 m cap, so boost doesn't lengthen them.
- **Rivals (A6)** boost where the profile rises by 4 m/s or more over 120 m with no braking zone: the causeway, the
  Riva del Vin, out of the Leoncini into the Piazza. Not on the Riva (braking for Greci follows) or on a gate's
  run-up.

---

## 3. Hazards

**Water.** The engine walls both sides of every sample. LAYOUT's `none` stretches (the Riva, the Zattere, the Riva
del Vin) are invisible walls dressed with bollards and lamps, so only a flight can reach the water. The Volo's dive
floor keeps cars 3 m above it, and the contract's safety net rescues a car whose wheels touch it during a gate flight.
Today's splash rule stays as the last resort: grip 0.3 and drag 6; the AI respawns, and the player presses R. LAYOUT
3.6 item 6 asks for an automatic respawn 2 s after a splash; nice to have, not needed. Open water edges with a splash
come after the jam (C3).

| Hazard | Where | What happens | Handling |
|---|---|---|---|
| The Punta corner after the lip | circuit s 2051 (sprint 2978), left, 13 m/s | A refused car meets a hairpin 26 m after the lip | Radio and tip (2.1); boards on the inside after the kicker (L7); the detour's timber rails (wood barrier) forgive |
| The Volo's 21° landing | Molo, s 2413 | As written: rough for every rival, never perfect | C1 (2.1) |
| Landing past the Molo's edge | Molo, right side, toward the Bacino parapet | With a flare but no target shift, a lean started at t 0.85 or earlier lands 7.1–8.8 m right: off the asphalt | C1's `landLat −3`: every measured landing stays on asphalt |
| The Fanali hop | circuit s 136 | Every car hops 44–73 m, the whole pack together on lap 1 (six cars within 0.5 s, at 170–179 km/h, measured) | None needed: no respawn or wall hit in any run |
| R3 without a crest flight | sprint s 2412, 233–236 km/h | Today's ballistic hop: 1.9 s, about 120 m, 5.6 m high, ending 18 m right of the centre, over the wall; respawn at s 2540 (measured) | A's crest launch (test, section 12) |
| The 90° canal corners | Greci s 338, Lorenzo s 576, Zattere s 1797 | Stone parapets; wet grip 0.72 (E) and 0.76 (H) | None needed: the wet race had no respawns |
| The Arco della Sera | circuit s 1135, 26 m wide, 12 m high | At sunset its shadow band hides the road for a moment | Checked as an arch (LAYOUT rule c); outside R2's flight zone |
| Hump skims | San Trovaso s 1897, Ponte di Legno s 2247 | A 6 cm skim at 37 m/s; no lift at 26 m/s | None |
| The sprint's run-off | the Piazzetta | Finishers turn left between the columns (21 m each side) | LAYOUT's trestle closure |

---

## 4. Crowds

The contract places crowds at the start, finish, gate and ramp spots by itself. LAYOUT 2.8's extras become
`CrowdSite`s (size 0.5–3). Loudness near a spot is `smoothstep(220, 30, d) × size`.

| Route | `CrowdSite` | Who | Loudest moment |
|---|---|---|---|
| circuit | `{ s: 0, side: -1, size: 1.5 }` + automatic start/finish | the Piazzetta, both sides of the aisle | the green light, the finish |
| circuit | `{ s: 10, side: 1, size: 0.8 }` | spectator boats off the Piazzetta | the start |
| circuit | `{ s: 1261, side: 0 }` + automatic ramp | the Ponte Grande's shop arcades | R2 |
| circuit | `{ s: 1531, side: 1, size: 0.8 }` | Campo dei Remi's café tables | the drift zone |
| circuit | `{ s: 2000, side: 1, size: 1.2 }` | the Zattere's café pontoons | the kicker rising |
| circuit | `{ s: 2030, side: -1 }` + automatic gate | the Punta, beside the lip | the launch |
| circuit | `{ s: 2413, side: -1, size: 1.2 }` | the Molo, at the landing | the touchdown |
| sprint | `{ s: 36, side: 1, size: 1.2 }` + automatic start | the mainland grandstand | the green light |
| sprint | automatic ramp at s 430 | the causeway's parapet walk, by La Passerella | the pack flight |
| sprint | `{ s: 1052, side: 0 }` | the Porta di Terra | the drift zone's entry |
| sprint | `{ s: 2216, side: -1, size: 0.8 }` | Campo San Polo | R3's run-up |
| sprint | `{ s: 2930, side: 1, size: 1.2 }`, `{ s: 2957, side: -1 }` + automatic gate | the pontoons and the Punta | the launch |
| sprint | `{ s: 3342, side: -1, size: 1.2 }`, `{ s: 3444, side: -1, size: 1.5 }` + automatic finish | the landing, then the finish and the Piazzetta | the landing, then P1 |

The Volo is the loudest stretch in the game: three spots at the lip, the glide passing about 150 m from the pontoons
and the flotilla, the landing crowd, and on the sprint the finish crowd 100 m later. The flotilla and the spectator
boats carry crowd cards as part of LAYOUT's boat kit (scenery; no sound of their own). R1's automatic spot goes with
R1.

---

## 5. The signature moment: cameras

### 5.1 Live races: no cuts

The player steers in the air, so a live race never cuts away from the chase camera. The contract's glide framing
pulls the camera back and widens the field of view. The Volo is staged inside that frame (circuit, lap 1, the pilot;
`c1-laguna.txt`):

| When | Event | What happens |
|---|---|---|
| s 1775, 250 m out (the Zattere corner) | `gateAhead` | Radio (section 10); the `gate2` tip once per save |
| s 1805, 220 m out, about 48.5 s | the gate latches | The kicker plate starts to rise in the right lane of the Zattere; the pontoon crowd stands |
| 54.7 s | launch | `launch` radio, the gate cheer; the Bonaccia's dome slides past on the left |
| 56.5 s | Ring E, the Dogana | Chime, +3 m/s, 300 points; the globe passes overhead on the left |
| 57.1–58.4 s | the Bacino | The waterfront fills the screen; the Campanile lines up with Ring B |
| 58.4 s | Ring B | If the player leaned left: chime, the `ring` call, the bell tower inside the ring |
| 60.0 s | the quay edge | The white stone passes under the nose: the cue to lean right. A small HUD arrow if the heading is more than 0.12 rad off the Molo |
| 60.8 s | touchdown | Perfect (2.0 s burst + 0.25 s a ring, 1,500 points, `landPerfect`) or clean (1.5 s + 0.25 s a ring); the landing cheer, arms up (Medium and up) |

**Rejected:** a slow-motion beat at Ring B. It would take control away mid-flight; replays do it better.

### 5.2 Replays (`setPieces`)

The director places its own cameras; `setPieces` are hints `{ s, kind }`, each used once per replay when the leader
passes `s`. The frames below are what each hint should resolve to. Every suggested spot was checked for land or water
underneath (`spots.ts`), and none is inside a landmark band (test, section 12).

| Route | `s` | Kind | Frame |
|---|---|---|---|
| venice-laguna | 200 | `low` | On the Riva's quay at about (230, 2.6, 130), 0.6 m above the stone (the water starts at z 132), looking west: the pack coming down from the Fanali hop. The prisons and the Palazzo del Doge on the right, the Bacino on the left; at sunset the sun is 26° left of frame centre. |
| venice-laguna | 1135 | `tunnel` | At the Arco della Sera's west mouth, looking east: the cars burst out of the arch's shadow, with the basilica, lit, at the far end of the Piazza. |
| venice-laguna | 1261 | `crane` | High over the Grand Canal north of the bridge, about (−333, 40, −120) (water below), looking south: R2's climb between the arcades, the cars crossing left to right through Ring C, the canal running on south to the Bonaccia's dome. |
| venice-laguna | 2025 | `glide` | The Volo sequence (below). |
| venice-ponte | 500 | `low` | At water level north of the causeway, about (−2006, 0.5, −720): the pack coming down from La Passerella with the Isola del Faro beside them, then receding east along the arcade toward the gold skyline. |
| venice-ponte | 1052 | `tunnel` | On the north shoulder just inside the Porta di Terra, about (−1500, 3, −742), between the towers (PT1 at (−1505, −754), PT2 at (−1505, −700)) and outside both, looking back west as the pack funnels through. |
| venice-ponte | 2420 | `crane` | Over the Rio di San Polo west of the bridge, about (−690, 30, −150) (water below), looking south-east along R3's flight through Ring D. |
| venice-ponte | 2952 | `glide` | The Volo sequence, the sprint's last 10 seconds. |

**The Volo sequence** (the `glide` set piece; on other laps the director uses its usual `glideSide` and
`glideFront`):
1. **Lip, 1.5 s before to 0.5 s after:** trackside, low in the Punta crowd at about (−412, 2.6, 160) (land), looking
   west-south-west along the Zattere at the approaching car. In recipe A this is into the sun (compass 244°). The
   leader launches past the camera.
2. **u 0.1–0.45:** `glideSide` (10.5 m to the right of the car, 3 m ahead, 2.2 m below, FOV 44), over the water on the
   flotilla's side: the car silhouetted against the Punta with the Dogana's globe above and behind it.
3. **u 0.45–0.8:** the chase framing from behind and a little above: the Campanile stands about 9° left of the nose,
   so a car that leans for Ring B puts the bell tower inside the ring.
4. **u 0.8 to 1.5 s after touchdown:** `glideFront` from the Molo, low in the landing crowd at about (−200, 2.6, 108)
   (land), looking west: the car crossing the quay edge, the touchdown, the burst.

**Landmark bands** for the TV planner (no camera inside): the Campanile (12 × 12 m, 98 m), the Dogana's tower, the two
columns, the Arco della Sera's piers, the Porta di Terra's towers.

**The tour's last replay.** When the player wins `venice-notte-dei-fuochi`, the results screen's replay starts at the
lap-3 Volo set piece, with the fireworks behind the car over the Bacino.

### 5.3 Trailer shot list (Venice's segment, about 18 s; it can close the tour trailer)

| # | Length | Shot | Event and time |
|---|---|---|---|
| 1 | 2.5 s | Low at water level off the causeway: the pack flying La Passerella past the lighthouse, the skyline gold ahead | Arrivo, about 17.65 h |
| 2 | 1.5 s | Through the Porta di Terra, a car drifting between the towers | Arrivo |
| 3 | 2.0 s | R2 from the crane: the climb between the arcades and the flight over the Grand Canal into the sun | L'Ultimo Raggio |
| 4 | 1.5 s | The Piazza, bumper camera through the Arco della Sera into the low sun | L'Ultimo Raggio |
| 5 | 2.0 s | The Greci corner in the rain, a wet drift past the leaning campanile | Temporale |
| 6 | 5.0 s | The Volo: the Punta lip (cut on the launch) → under the globe (`glideSide`) → Ring B framing the Campanile → the touchdown in front of the crowd | Temporale lap 3 (the rainbow) or L'Ultimo Raggio |
| 7 | 3.5 s | The night Volo through the fireworks over the Bacino, lamp streaks on the water, then a wide of the Molo with the moon over the Lido as the field crosses the line | Notte dei Fuochi, lap 3 |

Capture with the replay set pieces and photo mode. No new camera code.

---

## 6. Photo-mode spots

The photo place reads "Laguna d'Oro, Venice" or "Ponte Lungo, Venice". Photo mode's camera reaches 40 m from the car,
so every spot is a pause point within 40 m of the road or the flight line. Photo mode has no time-of-day control: the
hour is the event's.

| # | Pause | Look | Best event | In frame |
|---|---|---|---|---|
| 1 | The circuit grid, beside the car | left, north | Notte dei Fuochi | The Campanile d'Oro 95° left of the car's nose, just right of the column C1; the other column (C2) 42° left in front of the Palazzo del Doge's arcade; the crowd |
| 2 | The Volo at u 0.3, the camera 25 m to the right | back at the car | L'Ultimo Raggio, lap 1 | The car mid-air under the Dogana's golden globe, the Bonaccia's dome behind, the low sun |
| 3 | The Volo at u 0.5 | down the line | any | The whole waterfront ahead, the car small over the water, the flotilla below |
| 4 | Ring B at u 0.58, behind the car | through the ring | Temporale, lap 3 | The car entering the ring, the Campanile in it, the rainbow ahead-left |
| 5 | R2, 30 m into the flight | back at the car | L'Ultimo Raggio | The car flying toward the lens over the Grand Canal, the shop arcades, the sun behind the camera |
| 6 | The Piazza at s 1150 | east, back at the arch | L'Ultimo Raggio | The car bursting out of the Arco della Sera's shadow, the basilica's domes beyond |
| 7 | The Fondamenta dei Greci, s 480 | east, across the rio | Temporale | The leaning campanile, moored boats, laundry, rain |
| 8 | The causeway, s 800 | east, along the road | time trial (D, dawn mist) | The sun sitting on the Campanile's spire, the mist lifting off the lagoon |
| 9 | The Riva, s 250, low | east | Notte dei Fuochi | The moon dead ahead over the Lido; fireworks 34–77° to the right and 19–40° up over the Bacino; lamp streaks on the water; the training ship lit |
| 10 | The Piazza, s 1050 | east | Acqua Alta | The flooded paving reflecting the arcades, the basilica and the Campanile; the passerelle |
| 11 | The Molo, s 2405 | west | Notte dei Fuochi | A car touching down in front of the crowd, the Dogana's globe and the Bonaccia lit behind |
| 12 | The sprint's stop, (25, 2.3, 56) | north | Arrivo, after the finish | The car on the Piazzetta, 85 m from the Campanile |
| 13 | La Passerella, mid-flight, the camera 25 m to the left | back at the pack | Arrivo | Six cars in the air over the causeway, the lighthouse behind them, the low gold sun |

---

## 7. AI difficulty concerns (measured)

**The races** (`race.ts`, seed 7; rivals at eff 0.935 with `style'`; gates free; the pilot is the repo's test driver
in the albatross; "C1" runs use flare 0.7 and the target 3 m north, and C1's proposed flare 1.0 lands steer-0 cars
cleaner still, 11.6° against 14.6°):

| Run | Pilot | P2 | Gap | Rival Volos | P3–P6 |
|---|---|---|---|---|---|
| Laguna, 2 laps, solo, gate on / off | 127.16 / 150.92 s (flying laps 61.5 / 73.4 s) | | | | **the Volo is worth 11.9 s a lap** |
| Ponte Lungo, solo, gate on / off | 70.26 / 82.13 s | | | | **11.9 s**; both include the R3 respawn |
| Laguna, 3 laps, C1 (contract gate rules) | 189.4 s | dario 199.7 s | 10.3 s (5.5 %) | 4 (dario 3, mags 1) | 220.8–234.1 s |
| Laguna, 3 laps, C1 + C2 part 1 (a flying player doesn't block; the 8 s gap kept) | 189.4 s | mags 193.8 s | 4.4 s (2.3 %) | 4 (mags 3, celeste 1) | 218.6–235.2 s |
| Laguna, 3 laps, C1 + C2 (shared gate: gap 0, assign from 40 m) | 189.4 s | mags 193.8 s | 4.4 s | **8** (mags 3, dario 3, celeste 1, rook 1) | dario 200.3 s; the rest 218.7–231.0 s |
| Ponte Lungo, C1 (contract gate rules) | 70.65 s | celeste 83.81 s | 13.2 s (18.6 %) | **0** (nyx assigned, then dropped as the player launched) | within 1.7 s of P2 |
| Ponte Lungo, C1 + C2 part 1 | 70.65 s | nyx 71.22 s | 0.57 s (0.8 %) | 1 (nyx, 0.5 s behind the player) | 83.8–85.5 s |
| Ponte Lungo, C1 + C2 (shared gate) | 70.65 s | nyx 71.22 s | 0.57 s | 2 (nyx, dario) | dario 73.7 s; the rest 83.9–85.4 s |
| Laguna, 3 laps, wet 1.0 (older steering) | 216.3 s | celeste 251.4 s | 35.0 s | 2 (celeste, mags) | rivals' laps without the Volo 87.6–90.7 s |
| Laguna, 2 laps, solo, the Ponte di Legno at z 70 (z 80) | gate on 127.18 s, off 145.28 s (146.46 s) | | | | the Volo then worth **9.0 s** a lap (z 80: 9.6 s) |

Part 1 gave the same results with the 8 s gap (`c5-*`), with a 3 s gap (`c2-*`) and with no blocking at all
(`PB=off`, `c2off-*`): the binding rule is the flying player. No run had a respawn or a water touch apart from the
pilot's R3 respawn on the sprint (today's code, no crest flight). The sims have no dives (2.1).

**Concerns, in order:**
1. **The Volo decides the race, and rivals can't share it.** The contract keeps `RIVAL_CLEAR` 320 m, `RIVAL_YIELD`
   140 m, `RIVAL_GATE_GAP` 8 s, one rival at a time and the 80–170 m assignment window.
   - A pack reaching the lip together gets at most one flight: the rest are refused as 'other' or 'gap'.
   - A rival right behind the player is dropped the moment the player launches. The gate un-latches, and
     `playerBlocks` sees the player at the lip without noticing that it is flying (the sprint's nyx).
   - So the pilot wins by 10–13 s and the contract's 1.3 % margin at race 9 becomes 5–19 %. For anyone who has learned
     the gate, the last cup is the easiest; for anyone who hasn't, it is lost.
   - **C2 fixes the race for the win:** P2 flies with the player every time and finishes 0.57 s (0.8 %) behind on the
     sprint and 4.4 s (2.3 %) behind over 3 laps.
   - P3–P6 still miss most Volos, so the field spreads, which suits a race decided by a big jump.
   - Fallback without C2: L6 (the shorter detour, 9.0 s).
2. **The landing.** Without C1 every rival lands rough (no burst), and the player can't land perfectly. With C1 every
   rival landing in the race runs was clean (30 landings, 14.3–16.1°, 0.8–1.1 m from the centre).
3. **'Too slow' at the lip** for humans who brake for the Punta corner (2.1). The AI never does: once committed, it
   holds 33 m/s for the last 75 m.
4. **The lip angle.** 0.365 rad leaves rivals 0.015 rad under `rivalWants`' 0.38. The rivals that flew arrived turning
   (travel error −0.30 rad, lane within 0.5 m), so none was refused for angle in these runs. If playtests show
   refusals, start the kicker 2 m later.
5. **R3 throws cars** until A's crest flights are in (respawn at 236 km/h).
6. **The lap-1 pack** hops the Fanali bridge and flies La Passerella six abreast. Flights are straight lines from each
   car's own lane, so they run parallel; no contact was measured.
7. **Wet races** spread the field more: rivals' laps grow 16–18 % against the pilot's 14 %. With no Volo a rival laps
   87.6–90.7 s; one Volo saved Celeste 13 s and Mags about 15 s. No respawns.
8. **Boost (A6).** Rivals boost on the causeway, the Riva del Vin and into the Piazza, but not on the Zattere's
   run-up; the player can.

---

## 8. The first 30 seconds (Arrivo, the first Venice race)

The player meets Venice in the golden sprint. Times are the pilot's in the pack (`sprint-marks.txt`, seed 7, today's
code: no Passerella yet, so its flight is placed by distance); the six cars stayed within 0.6 s of each other at every
mark to s 1300.

- **Before the lights.** The grid on the mainland quay at 17.6 h, facing east. The grandstand cheers on the right;
  behind is the Villa Foscolo's cypress avenue. Ahead, beyond 3 km of lagoon, the city sits low on the water, its bell
  towers and domes lit gold. The Alps stand pale to the north.
- **0–4.4 s.** Launch along the quay: 142 km/h by 100 m, the pack two by two.
- **6.6 s, 190 km/h.** Onto the causeway: 846 m of brick arcade across the lagoon, the rail viaduct 25 m to the right,
  open water on both sides.
- **10.3 s, about 244 km/h. La Passerella.** The kicker throws the whole pack 90 m over the causeway.
  - At 11.0 s the Isola del Faro (chapel, cypresses, the white lighthouse) passes 42 m to the left, beside the flying
    cars, and Ring P gives the first chime of the race.
  - They come down at about 11.6 s.
- **15.3 s, 277 km/h.** Top speed, with slipstream. The skyline grows: the Campanile d'Oro, the domes. Rivals tuck into
  the draft and fire their boosts.
- **18.5 s, 171 km/h.** Braking for the Porta di Terra.
- **19.7 s, 128 km/h.** Through the two brick towers into the drift zone.
  - The railway station's long canopy is on the right at s 1068.
  - The Piazzale left (s 1138, about 22 s) and the bank right (s 1264, about 25.5 s) bring the first drifts, which fill
    the boost bar.
- **26.4 s, 144 km/h.** Out onto the Riva del Vin: the Grand Canal opens on the left, gondolas and palazzi across the
  water, 233 km/h by s 1598.
- **33.5 s, 249 km/h.** Ca' Dorata glows gold across the canal, 68 m to the left.

After that: R3 at 47.7 s (236 km/h), the Volo at 61.5 s, touchdown at 67.7 s, and the line at 70.5 s.

---

## 9. Performance plan by quality level

**Budget** (framework): Medium B ≈ 200 draw calls and 300–500 k triangles for the whole scene, cars and effects
included. Low ≤ 0.8 B, High ≤ 1.2 B, Ultra ≤ 1.45 B. Triangles at most the baseline + 5 % (Low, Medium) or + 10 %
(High, Ultra).

**What gameplay adds** (the contract allows at most 3 draws on Medium):
- one instanced draw for the route's rings (3–4 tori of about 512 triangles each);
- one instanced draw for the boost flames;
- on the sprint, La Passerella: one draw of about 300 triangles, or none if it is merged into the route's static kit.

Crest ramps are road, drawn with the road and the bridge kits. That makes 2–3 draws and under 3 k triangles.

**Medium, worst views (estimates from LAYOUT 4.6 and ATMOSPHERE 11):**

| View | Common | Landmarks, boats, quays, bridges | Scenery (p95) | Atmosphere extras | Gameplay | Shadow casters | Draws | Triangles |
|---|---|---|---|---|---|---|---|---|
| Circuit grid, the Piazzetta, 6 cars (Notte) | ≈ 93 | 24 | 26 | 6 (birds, rings, wakes, glows, streaks, fireworks 2) | 2 | 11 | **≈ 162** | 320–380 k |
| The Volo at u 0.5, 6 cars (the widest view: the whole waterfront, flotilla, gondolas, three crowds) | ≈ 93 | 26 | 26 | 4 | 2 | 11 | **≈ 162** | 350–420 k (the largest) |
| R2 over the Grand Canal (palazzi both banks, arcades, gondolas) | ≈ 93 | 22 | 30 | 3 | 2 | 11 | **≈ 161** | 320–380 k |
| The causeway at La Passerella, 6 cars (sprint) | ≈ 93 | 13 (skyline mesh, viaduct, the Isola, the kicker) | 12 | 3 | 3 | 8 | **≈ 132** | 250–300 k |
| Acqua Alta in the Piazza (solo: 1 car) | ≈ 63 | 22 | 26 | 6 (mist, water film and passerelle 2, birds, rings) | 1 | 6 | **≈ 124** | 280–330 k |

- "Common" is about 38 for terrain near and far, 15 for the road, walls and gantry, 36 for six cars, 3 for the sky,
  Alps and horizon ring, and 1–2 for water. Venice's islands are flat, so terrain is likely less; the canal mask is a
  texture, not a draw.
- Landmarks follow LAYOUT 4.6: heroes merged per material 6–8, skyline 2, quay walls 1–2, bridge kits 3–4, boats 3–4,
  crowds 1–2, plus their shadow-pass proxies.
- Scenery is the six kinds (building blocks and ATMOSPHERE 3.5's trees and barene).

Every view lands at or under about 165 draws and up to about 420 k triangles. That leaves 35 draws for the HUD,
post-processing and the unexpected.

**Shadows** follow the preset (Low 1024/45 m, Medium 2048/60 m, High 2048/75 m, Ultra 4096/90 m).
- Casters: the cars, the nearest cypresses (Low ≤ 15, otherwise ≤ 28), and district shadow proxies for the
  Procuratie's arcades, the Arco della Sera and the Molo palazzi. The detailed landmark meshes only receive.
- The shadows that matter are near the road: the arcade bands across the Piazza at sunset and the arch's band at
  s 1135.
- The Campanile's kilometre-long sunset shadow is outside every extent; don't fake it.
- A flying car's shadow over the Bacino falls 90 m or more ahead at sunset, outside the extent. At the bora noon (53°)
  it lands about 8 m off the car on the water, if the water receives.

| Preset | Draws (worst view) | What changes |
|---|---|---|
| **Low** (≤ 160) | ≈ 120–130 | See the list below. |
| **Medium** (≤ 200) | ≈ 124–162 | As in the table. |
| **High** (≤ 240) | ≈ 185–200 | SSAO; scenery to 850 m; trees and barene 4–5 meshes a cell; fireworks 4,000; streaks 96. |
| **Ultra** (≤ 290) | ≈ 205–225 | 4096 shadow map, 90 m extent; scenery to 1,100 m; particles × 1.3; fireworks 5,000; canal mask 2 m. |

**What Low drops:**
- From LAYOUT's Low list: the crowds' far rows, gondolas, laundry, the train and the barene. Scenery stops at 380 m,
  with the skyline mesh beyond.
- From ATMOSPHERE's Low: mooring boats, wakes and oleanders. Mist drops to 8 sheets, glows to 120, streaks to 24 and
  fireworks to 1,000 sparks. The rainbow stays.
- Added by this file:
  - the flotilla keeps a third of its boats;
  - only the start, gate and landing crowd spots stay;
  - boost flames use the particle scale (0.4);
  - rings keep their emissive torus, without bloom.
- La Passerella and the rings stay at every level: they are gameplay.

**Size.** Gameplay adds no files: rings, flames and the kicker are procedural, and crests are road. Radio lines
(section 10) are text unless the voice pass runs (about 20–40 kB each). The first frame stays well under 40 MB.

**Measuring.** Use the existing Medium audit harness (headless Playwright with `--mute-audio`, `renderer.info`), with
the race clock frozen at:
- the circuit grid (Notte);
- the Volo at u 0.5 (L'Ultimo Raggio, lap 1, about 57 s);
- R2's flight (about 35 s);
- La Passerella (Arrivo, about 10.5 s);
- the Piazza in Acqua Alta.

**Photosensitivity.** The fireworks (N) behind the Volo must not flash large areas more than 3 times a second. Cap
the white bursts' rate and size.

---

## 10. Radio (optional text)

Scoped groups follow the framework: `<group>_<scope>`, where the scope is the event, the route or `venice`. Lookups
try the event, then the route, then the city, then the plain group. Only Tess, Mags, Nyx, Dario and Celeste speak.
Offered to whoever writes `cities/venice/radio.ts`:

| Group | Speaker | Line |
|---|---|---|
| `start_venice-arrivo` | Tess | "Golden hour over the lagoon. Fly the Passerella, then the Volo brings you home." |
| `start_venice-ultimo-raggio` | Tess | "Three Volos before the sun goes. Every one is a medal." |
| `start_venice-notte-dei-fuochi` | Tess | "Last race of the tour. They've saved the fireworks for you." |
| `gateAhead_venice` | Tess | "Kicker's up on the Zattere. Stay off the brakes till the lip!" |
| `gateRefused_venice` | Tess | "Too slow for the Volo. The Punta's next: brake now!" |
| `rampAhead_venice-laguna` | Tess | "Ponte Grande, the big one. Keep it straight." |
| `rampAhead_venice-ponte` | Tess | "Ramp ahead. Hit it straight, then ease off. The wing does the rest." |
| `glideClean_venice-laguna` | Tess | "Under the globe and onto the Molo. The whole Bacino saw that." |
| `glideClean_venice-ponte` | Tess | "That's how you arrive in Venice." |
| `glideRough_venice` | Tess | "Lean right as you cross the quay: the Molo runs east." |
| `landPerfect_venice` | Tess | "Straight down the Molo. That's the Volo." |
| `driftZone_venice-laguna` | Tess | "Campo dei Remi. Slide it: points count double." |
| `driftZone_venice-ponte` | Tess | "Porta di Terra. Drift the gate!" |
| `win_venice-notte-dei-fuochi` | Tess | "Ten cities. And you finished it on the Molo." |

No lines for Rook or Pia (contract). The rivals' `flight_<rival>` lines are plain and need no Venice version.

---

## 11. Changes proposed

**To `LAYOUT.md`:**
- **L1. R1 Ponte dei Fanali is not a ramp.** List no `RampSite` for it: it fails rule 1 (111 m from the line) and rule 4
  (the Greci braking), and moving the line can't fix both (2.2). Keep the bridge as drawn: it hops every car 44–73 m,
  and every sim race ran over it without trouble. Ring A goes with it; Ring E replaces it (2.3).
- **L2. Rings in the contract's `RingSite` form:**
  - circuit: `[{ gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }, { s: 1291 }]`;
  - sprint: `[{ ramp: 0, t: 0.5 }, { s: 2444 }, { gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }]`.

  The old `up: 5` values put rings 2.8–4.4 m below the flights; the `s` form puts them on the flight.
- **L3. Move R3's hump 8 m along the road**, so `HUMPS.sfide.at` becomes [−668, −142] and its top s 2420. At today's
  top (s 2412) the road turns 0.258 rad under the flight, just over the 0.25 limit; tops at 2418–2422 pass every rule.
  The Rio di San Polo moves with it.
  - *Fallback with no edit:* list `{ s: 2420, kind: 'crest' }` on today's bridge. The contract's check passes, because
    the launch window (25 m before to 20 m past) still covers the real top, but `s` is then not the top.
- **L4. La Passerella**, a new timber kicker on the causeway: `{ s: 430, kind: 'kicker', style: 'planks' }`, race m
  394. This is the contract's kicker for the city's first race (150–600 m in), and it passes every rule anywhere in
  sprint s 186–870 (`rampSpots`). Its flight zone, s 415–535, needs nothing overhead. Also keep laundry lines,
  sottoporteghi and signs out of R3's zone (s 2380–2545) and R2's (s 1221–1386) below road + 16 m.
- **L5. The Volo's landing target 3 m north** of the Molo's centre: `landLat: -3` on both routes' gate (needs C1's
  field).
- **L6. (Only if C2 is refused.)** Move the Ponte di Legno to z 70 (`DETOUR.bridgeZ`). The Volo's value drops from
  11.9 to 9.0 s (`solo-bz70-*`); the circuit becomes 2,587 m, and every `s` after 2060 falls by 60. Keep the detour's
  22 m corner radius: 30 m breaks the road (the pilot loops through respawns at s 2003).
- **L7.** The Punta corner's braking boards go on the inside, after the kicker (2.1).
- **L8. Answers to LAYOUT 6** (questions 2 and 5 are art and engine questions, not gameplay):
  - Q1: keep `humps` as the optional `RouteDef` field that shapes the road. The contract's `kind: 'crest'` does the
    launch, so no `shape: 'crest'` flag is needed.
  - Q3: the gate is worth 11.9 s, not 15 (measured). Keep it as the signature, and share it with the rivals (C2).
  - Q4: drop `startWing` on Ponte Lungo: the boost bar fills only by drifting, and the contract no longer reads it.

**To `ATMOSPHERE.md`:** none needed. Two notes:
- Temporale's rainbow lands on lap 3's Volo because race progress follows the leader: progress 0.9217 is 17.69 h and
  lap 3's lip.
- The fireworks need the photosensitivity cap (section 9).

**To the gameplay contract** (each with its evidence and a fallback):
- **C1. A landing flare for gate flights, and a landing offset.**
  1. In the glide step, `desired += wrap(roadHeading(land) − bearing) × smoothstep(0.75, 1, t) × FLIGHT.flare`, with
     `flare` 1.0, on gates only. Ramp flights follow the road and don't need it.
  2. `WingGateDef.landLat?: number` (+ = right): `computeGates` takes the target from `pointAt(iT, landLat)` instead
     of the road's centre. That is 2 lines.
  - Venice: no steer 20.8° rough → 11.6° clean; a late lean is perfect (2.6–6.8°); every landing stays on asphalt.
    Today's gates move by under 5° and keep `landLat` 0.
  - *Fallback:* Venice ships with rough AI landings and a clean-only player landing. Don't ship the flare without
    `landLat`: early leans then land off the asphalt.
- **C2. Let rivals share a big gate.**
  1. `playerBlocks` returns false while the player is gliding. Today a rival 10 m behind the player is dropped the
     moment the player launches.
  2. `WingGateDef.share?: boolean`. On a shared gate, rivals are assigned from 40 m (not 80 m) and with no
     `RIVAL_GATE_GAP`; one at a time still holds. Venice's gate sets it.

  Measured: P2 0.57 s behind on the sprint and 4.4 s over 3 laps, up to 8 rival Volos in a race, no respawns. Part 1
  alone (the 8 s gap kept) gives the same P2 (`c5-*`); part 2 brings more of the field over (8 rival Volos against 4).
  - *Fallback:* L6.
- **C3. (After the jam.)** A per-side `'open'` barrier with a splash and a respawn, for the Zattere's and the Riva's
  water side.

The earlier proposals for a crest launch window and a 120 m ramp minimum are withdrawn: the contract's `kind: 'crest'`
covers the first, and dropping R1 makes the second unnecessary.

---

## 12. Tests to add

- `validateRamps` and `validateRings` are empty for `venice-laguna` and `venice-ponte` with the placements in 2.2 and
  2.3 (after L3), and `venice-ponte`'s first ramp is a kicker 150–600 race m in.
- **The career:**
  - every Venice race has 5 rivals;
  - the cup's `FIRST_EVENT` is `venice-arrivo`, a race;
  - `venice-ultimo-raggio` has `deadline === sweep.to` (19.0) and its targets in descending order.
- **The Volo lands** (with C1), from a 33.6 m/s lip:
  - steer 0 lands clean (align < 0.35) on asphalt;
  - a full right lean from t 0.9 lands perfectly;
  - a full right lean from t 0.8 lands within the asphalt (|lat| ≤ halfW).
- **Ring B is reachable:** full left from t 0.3 to 0.6 passes within 3.5 m of its centre (measured 1.6 m), and with
  `landLat` −3 it is still 7 m off the line (rivals never take it).
- **Gate dives stay dry:** a full dive on the Volo keeps the car 3 m or more above the water and never triggers the
  safety net.
- **Ramps fly:** every car fires a ramp flight at La Passerella, R2 and R3 on every pass, with no respawn. A car
  crossing R3 at 66 m/s lands on the road near s 2510 (today's ballistic hop ends 18 m off it).
- **The Fanali hop:** a car at 62 m/s over s 136 lands on the road before s 230 and makes the Greci corner.
- **Rivals share the gate** (with C2): in Arrivo, at least one rival follows the player over the Volo.
- **check-world:**
  - no TV camera spot inside the Campanile, the columns, the Dogana's tower, the Arco della Sera's piers or the Porta
    di Terra's towers;
  - nothing overhead lower than road + 16 m in the three flight zones;
  - landmarks over 10 m tall keep 20 m from the Volo's line and the flight zones. The Dogana's tower is at 21 m: don't
    move it closer.
