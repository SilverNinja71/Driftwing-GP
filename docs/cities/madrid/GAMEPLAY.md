# Madrid: gameplay and cinematics

Gameplay design for Madrid (city id `madrid`, routes `madrid-paseo` and `madrid-anillo`). It covers the career
events, the flight line (the La Caldera wing gate, ramps and rings), hazards, crowds, the signature moment's cameras,
photo-mode spots, AI concerns, the first 30 seconds, and the performance plan.

It follows `LAYOUT.md` (coordinates, names, `s` along the road), `LANDMARKS.md` (La Caldera variant D) and
`ATMOSPHERE.md` (sky, weather, sun). It also follows the Japan framework (`scratchpad/japan/DESIGN.md`: ids prefixed
`madrid-`, one championship, `setPieces`, `title`) and the gameplay contract (`scratchpad/gameplay/GAMEPLAY.md`:
`RampDef`, `RingDef`, `CrowdDef`, boost, flights and career rules B3). Where this file changes another, the change is
listed in section 11.

**Measured, not guessed.** The numbers below come from scratch scripts in
`docs/cities/madrid/gp/`. They run headless against the layout's own sim copy
(`../sim`, today's `main` code with `madridHeight`). They read the repo only and play no sound.

| Script | What it does |
|---|---|
| `check.ts` | Runs the contract's `validateRamps` rules, flight heights, ring positions, the gate's portal corridor and dive window, and overhead items |
| `race.ts` | Runs headless races with today's AI, the gate made free as the contract says, and rivals at the race-4+ pace (eff 0.935, `style'`) |
| `sun.ts` | Finds when the sun touches the Casa de Campo ridge, seen from the finish, R3, R2 and the Cuesta's foot |
| `spots.ts`, `side.ts`, `band.ts`, `cps.ts` | Map crowd and landmark positions to `s` and side, and print the kicker band against the racing line and the checkpoints |

Today's code has no ramps, boost or rings yet (they land with feat/gp-spectacle). So ramp flights are computed from the
contract's formulas, using the lip speeds the AI really reaches.

---

## 0. Summary

- **Signature:** the La Caldera wing gate.
  - It is a 6.5 s glide through the stadium's north portal, 27 m over the pitch, through Ring B on the centre spot,
    and out of the south portal.
  - It saves **5.7 s on the sprint** (pilot: 93.7 s → 88.0 s) and **5.4 s a lap on the circuit** (72.4 s → 67.0 s).
  - That is far more than the race-4+ pilot margin, so **the gate decides Madrid's races** (section 7).
- **Flights per sprint:** three ramp flights and one gate.
  - **R1** is over the rail cutting, 6 s after the start: the whole pack flies under Las Gemelas' sky-bridge.
  - **R2** is off the Cuesta's brow, into the setting sun.
  - **R3** is along the beach jets, 160 m before the line.
- **Rings:** two per route (A over the rail cutting, B over the centre spot).
- **Career:** the Copa del Ocaso has five events.
  1. A golden-hour sprint.
  2. A calima drift event.
  3. A storm sprint that clears on the Cuesta.
  4. A sunset run that ends when the sun sinks behind the Casa de Campo, at 18.90 h, not 19.4.
  5. A floodlit, wet night circuit of 3 laps (the finale).
- **Changes asked of other documents:** R1 moves to s 186 with an 80 m flight. R2's flight shrinks to 90 m. Ring C is
  dropped. The River Bend's parapet runs on to s 3,560. The sunset deadline moves to 18.90 h. Three contract points are
  raised (section 11).

---

## 1. The career: Copa del Ocaso (`madrid-cup`)

One championship per city, as the framework requires. Madrid is the 8th city on the tour, so every Madrid race falls
under the contract's B3 rules for career race 4 on:
- eff = 0.935 × {easy 0.97, normal 1, hard 1.02};
- `style'` skill +0.05;
- `airWill` 1, `fair`, and no band.

So the `pace` column is not used. Non-race events need Gold, and only P1 moves the player on.

`FIRST_EVENT` within the cup is `madrid-hora-dorada`.

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather | sunYaw | Rivals | Reward |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `madrid-hora-dorada` | Hora Dorada | sprint | madrid-paseo | 1 | 17.9 → 18.7 | `GOLDEN_DUST` (ATMOSPHERE 6.1 opener) | −0.60 | mags, dario, nyx, rook, pia | 3,000 |
| 2 | `madrid-calima` | Calima | drift | madrid-anillo | 2 | 16.6 → 17.4 | `CALIMA` (ATMOSPHERE 6.1 drift) | −0.60 | none (solo) | 3,500 |
| 3 | `madrid-tormenta` | Tormenta de Mayo | sprint | madrid-paseo | 1 | 17.6 → 18.3 | `TORMENTA` (below) | −0.60 | celeste, pia, mags, nyx, dario | 4,500 |
| 4 | `madrid-ultimo-sol` | Último Sol | sunset | madrid-paseo | 1 | 18.45 → 18.90 (= deadline) | `SUNSET_DUST` (ATMOSPHERE 6.1 sunset keys) | −0.60 | none | 6,000 |
| 5 | `madrid-noche-caldera` | Noche de La Caldera | circuit | madrid-anillo | 3 | 20.8 → 21.8 | `BALDEO` (ATMOSPHERE 6.1 night, wet 0.3 → 0.25) | −1.80 | nyx, mags, celeste, dario, rook | 12,000 |

**Rewards and bonus.** These copy Japan's scale (cup bonus 15,000) as placeholders; the tour's economy owner sets the
real ones.

**Rivals.** Five of the six in each race, chosen to fit the event:
- Each rival races at least twice.
- The four voiced rivals (mags, nyx, dario, celeste) are all in the finale, so their `flight_<rival>` lines can play.
  Rook and Pia have no voiced lines (contract).

**Names.** The ids are ASCII. If the UI font has no "Ú", "Último Sol" falls back to "Ultimo Sol".

### 1.1 Why each event is different

1. **Hora Dorada (sprint, golden hour, dry).** The teaching race. All four flights come in one run:
   - R1 at 6 s;
   - La Caldera at 20 s;
   - R2 into a sun 8° up, dead ahead down the Cuesta (ATMOSPHERE: 18.47 h at the brow);
   - R3 over the jets.

   Rook and Pia make the R1 pack landing a brawl.
2. **Calima (drift, 2 laps, solo, Saharan dust).** A points event on the Anillo's three drift zones a lap: the
   Glorieta, the Ronda and the Esquinas del Coso. It carries **the only real choice about the gate**:
   - flying it scores about 1,000–1,500 (the landing skill, a perfect landing and a ring);
   - but it skips the Ronda, the richest drift zone (345 m and five bends).

   So the best scores take the Ronda. The low copper sun (31° → 23°) and the dust (0.6 → 0.8) make it look unlike any
   other event. Targets come from the career's drift calibration, which this design doesn't set.
3. **Tormenta de Mayo (storm sprint).** The same road as the opener, read again in the wet:
   - rain starts as you fly the stadium;
   - the Gran Vía's neon streaks on a road with grip 0.80;
   - the rain stops at the Plaza de España;
   - the cloud breaks on the Cuesta with the sun 12° up and 12° left of the road;
   - the finish is on a wet promenade beside the open canal edge.

   Pia, the rally kid, finally makes sense here.
4. **Último Sol (sunset, solo).** The sun is the clock (section 1.3).
   - Gold (1.04 P) needs the stadium flight. Without the gate even the pilot is 1.065 P (93.7 s against P = 88.0 s);
     see section 7.6.
   - The R2 launch puts the disc 3° above the ridge, dead ahead.
5. **Noche de La Caldera (night circuit, 3 laps, the finale).** The longest event, about 3:20:
   - the floodlit bowl three times, with flares and confetti while the gate is live;
   - the moon just right of La Caldera (ATMOSPHERE);
   - streets just hosed down (baldeo);
   - Nyx, who loves the night.

### 1.2 `TORMENTA` weather keys (race fraction, Paseo Dorado)

The sky follows the leader's distance. The race is 3,906 m from the start line at s 36, so `t = (s − 36) / 3,906`.

| t | wet | rain | cloud | fog | dust | Where (s) | What the player sees |
|---|---|---|---|---|---|---|---|
| 0 | 0 | 0 | 0.55 | 0.02 | 0 | the grid (36) | a dark wall over the Sierra behind; low sun under the cloud's edge |
| 0.12 | 0.05 | 0.3 | 0.8 | 0.06 | 0 | Glorieta exit (505) | first drops |
| 0.17 | 0.15 | 0.6 | 0.9 | 0.10 | 0 | the gate's lip (700) | rain starts as you fly the bowl; floodlights on (ATMOSPHERE's storm-light rule) |
| 0.30 | 0.50 | 1.0 | 0.95 | 0.18 | 0 | the underpass (1,210) | downpour |
| 0.62 | 0.70 | 0.7 | 0.9 | 0.14 | 0 | Gran Vía (2,460) | neon in the rain, grip 0.80 |
| 0.70 | 0.65 | 0.2 | 0.75 | 0.08 | 0 | Plaza de España (2,770) | the rain stops |
| 0.78 | 0.55 | 0 | 0.5 | 0.05 | 0 | the Cuesta (3,080) | the cloud breaks, the sun ahead |
| 1 | 0.40 | 0 | 0.35 | 0.03 | 0 | the finish (3,942) | wet promenade, the jets catching the sun |

**Lightning** uses ATMOSPHERE's rule: seeded per race, at least 8 s apart, two flickers, and none with "reduce
flashing" on. **Gameplay adds one constraint:** no flash within ±2 s of the player's launch or landing (gate or ramp).
Those are skill checks; a white-out there feels unfair.

**Optional (ATMOSPHERE decides).** A sky rainbow in the clearing:
- at 18.3 h the sun is about 10° up at bearing 225°, so the antisolar point is 10° below the north-east horizon;
- the arc stands over the old city;
- the replay's `low` camera at R3 looks east into it (section 5.2).

### 1.3 Último Sol: the deadline is the ridge, not the horizon

In sunset events the sky's clock runs on time (`progress01 = time / bronze`), and `sweep.to` is the deadline (Japan
1.7; existing `sunsetStop`).

**ATMOSPHERE and LAYOUT have 18.6 → 19.4**, with the sun on the geometric horizon at 19.1. But the Casa de Campo ridge
stands about 3° high across the canal (`sun.ts`, terrain only):

| Seen from | Ridge toward the sun | Lower limb touches | Disc gone |
|---|---|---|---|
| the finish (−1,433, 813) | 3.08° at 1.5 km | 18.880 h (sun 2.9°) | 18.915 h |
| R3's lip | 2.93° at 1.3 km | 18.875 h | 18.910 h |
| the Cuesta's foot | 2.20° at 1.9 km | 18.920 h | 18.960 h |
| R2's lip (the brow) | 1.23° at 2.4 km | 18.990 h | 19.030 h |

With 18.6 → 19.4, the sun is gone behind the ridge at about 40 % of the bronze time. The run would end 0.5 h of sky
time later, in dusk. That breaks "the sun ends the run".

**Proposed** `sweep: { from: 18.45, to: 18.90, sunYaw: -0.60, baseCloud: 0.35, weather: <ATMOSPHERE's sunset keys> }`,
`deadline: 18.90`. At 18.90 the disc is half sunk behind the ridge, seen from the finish line.
- **Targets:** [1.25, 1.125, 1.04, 0.97] × P, where P is the pilot's time on the final build with gate and ramps.
  Today P = 88.0 s, so about 110 / 99 / 91.5 / 85.4 s.
- **At bronze pace:** R2 comes at about 75 % of the time, so 18.79 h. The sun is then 4.1° up and 2.9° above the ridge,
  dead ahead. The player finishes as the disc halves on the ridge.
- **At gold pace:** the sun is still 0.6° clear of the ridge when they finish.
- **Test** (like Japan's `sunToward` check): at `sweep.to`, the sun's centre is within 0.3° of the ridge's elevation
  seen from the finish line.

**Time trials.** The contract's time trial uses a `GOLDEN` sweep copied from the first event. For Madrid, use the
opener's sweep (17.9 → 18.7, yaw −0.60) for `tt-madrid-paseo` and `tt-madrid-anillo`. A global `GOLDEN` with another
yaw would point the sun away from the Cuesta.

---

## 2. The flight line: wing gate, ramps and rings

In the contract's form: metres along the road, defaults `RAMP = { len 16, height 1.5, flight 70, wingSpeed 22 }` and
`RING = { r 4.5, up 5 }`. Flight length is D = clamp(flight × wingLift, 30, min(90, vLip × 2.6)), and the apex is
clamp(0.12 D, 4, 10).

```ts
// madrid-paseo (sprint): start line s 36, finish s 3,942, race 3,906 m
ramps: [
  { at: 186, flight: 80, style: 'stone' },   // R1 Salto del Ferrocarril: over the rail cutting, out from under the sky-bridge
  { at: 2830, flight: 90, style: 'plate' },  // R2 Balcón de la Cuesta: off the brow into the sun (a steel GP kicker)
  { at: 3690, flight: 90, style: 'planks' }, // R3 Salto de las Fuentes: a boardwalk kicker along the beach jets
],
rings: [
  { at: 231 },            // Ring A: over the cutting, near R1's apex
  { gate: 0, t: 0.5 },    // Ring B: over La Caldera's centre spot
],
wingGates: [{ launch: [0, -1010], land: [0, -788], minApex: 12 }],   // as LAYOUT (minApex is LAYOUT's addition 4)

// madrid-anillo (circuit, 2,494 m a lap)
ramps: [{ at: 1040, flight: 80, style: 'stone' }],    // R1 at the same physical spot (z −1,514.6)
rings: [{ at: 1085 }, { gate: 0, t: 0.5 }],
```

### 2.1 Validation (`check.ts`, contract A3's rules)

| Flight | Ramp (s) | Race m | Landing (s) | Apex | Highest over road | Heading change, 90 m | Landing profile | Next bend after landing | Result |
|---|---|---|---|---|---|---|---|---|---|
| R1, sprint | 170–186 | 150 (minimum 150) | 266 | 9.6 m | 10.4 m at s 226 | < 0.25 rad | 177 km/h, halfW 7.0 | R110 at s 344 (78 m on), the Glorieta's entry at 110 km/h | pass, except the sky-bridge (below) |
| R2 | 2,814–2,830 | 2,794 | 2,920 | 10 m | 10.7 m at s 2,874 | < 0.25 rad | 191 km/h | none within 400 m | pass |
| R3 | 3,674–3,690 | 3,654 (maximum 3,656) | 3,780 | 10 m | 10.9 m at s 3,734 | < 0.25 rad | 233 km/h | none; the line is 162 m on | pass |
| R1, circuit | 1,024–1,040 | 1,040 | 1,120 | 9.6 m | 10.4 m | < 0.25 rad | 177 km/h | R113 at s 1,198 (78 m on) | pass, except the sky-bridge |

**The other rules:**
- No ramp is within 60 m of a gate's kicker or landing, or of the start or finish.
- No flight overlaps a drift zone.
- Every nominal flight (35 m/s) stays within |lat| ≤ halfW − 1.
- Every flight stays under the 12 m cap.

**R3** passes the "race length − 250 m" rule by 2 m. Don't move it later.

**R1 sits under Las Gemelas' sky-bridge** (s ≈ 172), inside the "±40 m of the flight span" overhead rule. The bridge
is 42 m over the road, 31.6 m above the flight's highest point, and the cars pass under it on the ramp itself. This is
the most striking frame in Madrid, so ask for an exemption: overhead items whose underside is ≥ 16 m above the road
(12 m cap + 4 m) are allowed. The contract's test only checks gantries, and the city checks the rest by eye. It also
passes check-world rule (c): ≥ 4 m over a flight.

**Lip speeds measured with today's AI** (albatross, no boost yet), and the flights they give:

| Flight | Lip speed | D (albatross / kittiwake 1.25 / cormorant 0.8) | Airtime | Crowd "big flight" (≥ 70 m) |
|---|---|---|---|---|
| R1 | 177–188 km/h at 5.8–6.3 s (pack) | 80 / 90 / 64 m | 1.6 s | yes (cormorant no) |
| R2 | 140–156 km/h (dry); about 140 in the storm | 90 / 90 / 72 m | 2.1 s | yes |
| R3 | 185–200 km/h | 90 / 90 / 72 m | 1.6 s | yes |
| La Caldera | 120–123 km/h committed (86 km/h minimum) | 222 m glide | 6.5 s | yes, plus the gate cheer |

### 2.2 What each flight shows

| Flight | The view | The skill in it |
|---|---|---|
| **R1, Salto del Ferrocarril** (s 186 → 266) | The pack shoots out from under the sky-bridge, 42 m overhead between Las Gemelas. Then 80 m over the rail cutting (about 20 m above the tracks at Ring A) with a train sliding beneath (5.3). Ahead: the bronze globe of the Glorieta and, 640 m on, La Caldera's copper rim. | Ring A sits on the line. The landing is 78 m before the Glorieta's first right, with an automatic 1.5–2.0 s burst. Brake through it (section 3). |
| **La Caldera gate** (lip s 708 → landing 1,046) | Through the 40 × 11.2 m north portal at y 57.3, then 27 m over the pitch. The stands rise to y ≈ 100, so the upper tiers are above you, with the wave and the LED chase following the leader. Ring B is on the centre spot at 3.2 s, then out of the south portal at y 55.8 onto the south plaza, with the Columna dead ahead. | The kicker is in the right lane (side +1, band lat 1.0–11.1 m) at 120 km/h, where the road brakes to 69 km/h. Commit, or go round the Ronda. No diving inside the bowl: dives open at t ≈ 0.88, after the south portal (t 0.84). |
| **R2, Balcón de la Cuesta** (s 2,830 → 2,920) | Off the brow, heading 234°, into the low sun. The whole canal valley opens: the Casa de Campo's ridge, the teleférico's cabins crossing to the right, the Basílica de San Telmo's dome and the Palacio del Ocaso lit gold on the left, and the Puente de las Nueve Lunas far ahead. | A free burst down the 11 % slope. The River Bend (s 3,420) is the braking test 500 m later. |
| **R3, Salto de las Fuentes** (s 3,690 → 3,780) | Along the promenade, 11 m up, beside the Playa de los Surtidores' arching jets (spray, and a rainbow on Medium and up). The open canal is on the right, the finish 160 m ahead, and the old bridge's land arch beyond. | Land straight: the landing clamp keeps you 2 m off the edge's granite (section 3). The burst carries you over the line. |

**La Caldera's numbers** (`check.ts`, apex 12):

| Section | z | Line x | Line y | Ground | Car's sides (corridor ±10 + 1.1 m) | Portal (LANDMARKS) | Vomitorio slot (line ±13) |
|---|---|---|---|---|---|---|---|
| north façade | −976 | −0.7 | 57.3 | 52.5 | −11.8 … 10.4 | −15.4 … 24.6 | −13.7 … 12.3 |
| centre spot | −900 | 1.7 | 65.1 | 37.8 | −9.4 … 12.8 | — | — |
| south façade | −824 | 4.1 | 55.8 | 51.5 | −7.0 … 15.2 | −15.4 … 24.6 | −8.9 … 17.1 |

- The portals leave at least 3.6 m on the tight side.
- The lintel is 5.69 m over the line (LANDMARKS), so 4.4 m over a car's roof.
- The terrain alone gives an apex of 8.3 m. `minApex: 12` is needed so that Ring B is 27.3 m over the pitch.
- Ring B: `{ gate: 0, t: 0.5 }` resolves to (1.7, 65.1, −898.8). LAYOUT's hand-placed (4.6, 65.0, −899.7) is replaced.
- The contract eases a flight's height toward a ring only inside t 0.3–0.7. That is inside the bowl and never at a
  portal, so a flyer can't climb into a lintel.

### 2.3 Rings

| Ring | Route data | Position | Over the road / ground | Taken by |
|---|---|---|---|---|
| A | `{ at: 231 }` (sprint), `{ at: 1085 }` (circuit) | (0.0, 68.0, −1,468) | 10.1 m over the road, 19.8 m over the cutting | anyone flying R1 straight (rivals too: it is on their line) |
| B | `{ gate: 0, t: 0.5 }` | (1.7, 65.1, −898.8) | 27.3 m over the pitch | every gate flyer |
| C (dropped) | `{ at: 3735 }` | (−1,433, 17.9, 607) | 10.9 m over the promenade | optional, only if the contract allows 3 rings on a 3.9 km sprint |

There are two rings per route, the top of the contract's "0–2 rings" guidance. Each pays +3 m/s and +0.25 s of burst.
Ring A turns the first 10 seconds into a skill check. Ring B makes the stadium crossing pay off even for players who
already know it.

### 2.4 Checkpoints

The sprint's 8th checkpoint is at s 2,916, 4 m before R2's landing. It is harmless if the race keeps counting road
progress during ramp flights, which it should, because flights stay over the road.

LAYOUT asked for no checkpoint between lip − 6 m and landing + 6 m. If the build follows that, add ramp spans to
`inShortcut` for checkpoint placement; the checkpoint then moves to about s 2,926.

The other checkpoints, at s 396, 1,060, 1,116, 1,476, 1,836, 2,196, 2,556, 3,276, 3,636 and 3,942, and all of the
circuit's, are clear of every flight.

---

## 3. Hazards

| # | Hazard | Where | What happens | Design response |
|---|---|---|---|---|
| H1 | **The canal's open edge** | promenade, right side, s 3,530 (proposed 3,560) to 3,942 | Beyond the edge: 3.4 m of granite, then a 7 m drop into the water. `car.surface === 'water'` triggers the engine's `respawn`: back on the road 6 m behind the last road sample, at half speed (12–30 m/s). That costs several seconds (about 5–7 s, estimated), which loses any race-4+ race. | Extend the River Bend's stone parapet from s 3,515 to **3,560**. The bend is two left-handers, so its exit runs wide toward the canal, the right side. That puts the parapet where a car that overcooks the bend leaves the road, and leaves the edge open where the road is straight. Keep `openEdges: [{ from: 3560, to: 3942, side: 'right' }]`. |
| H2 | **R3's landing beside the edge** | s 3,780, at about 230 km/h, with a burst | The landing clamp ±(halfW − 2) = ±5 m keeps a lander 2 m inside the asphalt plus 3.4 m of granite: 5.4 m of margin. A crooked landing in the wet finale is the real risk. | Keep R3 full-width with no lateral offset. Make the jets non-solid (visual only), so the spray never pushes a car. In the storm event the promenade is still at wet 0.40 (grip 0.89). |
| H3 | **The R1 landing burst into the Glorieta** | land s 266; the bend at s 344 (110 km/h) and R42R at s 362 | At about 177 km/h, braking to 110 needs about 78 m: the whole gap. The automatic 1.5–2.0 s burst (about 70–95 m) pushes against the brakes. A perfect landing, with the bigger burst, is the hotter one. | Flight 80 instead of 90 gives 10 m more to brake. If playtests show rivals running wide (more than one impact over 3 m/s in s 266–400 per race), cut to `flight: 70`, or ask the contract to stop a burst's thrust while brake ≥ 0.5 (section 11, C3). It also makes a fine drift entry: the Glorieta's drift zone starts at s 340. |
| H4 | **The gate refused at speed** | kicker s 690–708 | A committed car arrives at 120 km/h. If the gate refuses it ("Bad angle", maximum heading error 0.45), the holographic barrier is solid and the R18L at s 728 needs 63 km/h. | This is the existing design and stays. The radio says `rampAhead`/`launch`, and the HUD shows "Too slow" and "Bad angle". The kicker sits on the outside of the left-hander, away from the racing line (section 7.2). |
| H5 | **The underpass after the gate's landing** | land s 1,046; the dive starts at s 1,146 (12.4 %); exit crest about s 1,422 at 230 km/h | The landing burst runs into the down ramp. The exit crest is passed at the route's top speed. | The layout's drive measured 0.0 s of airtime over the whole route. Re-measure with boost (the bar empties on the Gran Paseo south). If airtime at s 1,422 goes over 0.3 s, soften the crest (LAYOUT) rather than cap speed. |
| H6 | **Plaza de la Diosa after 250 km/h** | R29R at s 1,898 (77 km/h); braking from s 1,780 | Boosting on the Gran Paseo south (rivals boost on straights) means braking from about 260 km/h. Overshoots hit the plaza's stone barrier (1,850–1,965); nobody falls in water. | Leave it as the city's big braking test. The fountain is on the inside (right), and the Puerta del Poniente is 186 m out on the left. |
| H7 | **The Cuesta into the River Bend** | down 37 m to s 3,420 (109 km/h); a guardrail on the slope | Braking downhill from 230+ km/h after R2's burst. | The layout's drive measured 0 impacts, and `race.ts` saw no respawns there, dry or wet. Keep the guardrail. |
| H8 | **The wet finale** | the whole Paseo in `TORMENTA`; the Anillo at wet 0.3 | Grip 0.80 at worst. The kicker still needs 86 km/h. | The AI scales its speed by √grip. A storm race had no splashes or respawns, and the player and Nyx flew the gate. |

**Respawn rules stay the engine's own:**
- off the road or `surface === 'water'` → back on the road;
- never inside a glide shortcut (the Ronda is a road, so a failed glide lands you back on it).

On the Paseo the water is the only drop. The rest of Madrid has walls.

---

## 4. Crowds

Spots for sound and cheers, in `CrowdDef` form. The contract adds automatic spots at the start, the finish, gate lips
(0.8) and ramp lips (0.7). Its proximity curve is `smoothstep(220, 30, distance) · size`.

```ts
// madrid-paseo: set pieces only (plus automatic start 36, R1 186, gate 708, R2 2830, R3 3690, finish 3942)
crowds: [
  { at: 878, side: 1, size: 1 },      // La Caldera's east stand: 27 m from the Ronda; gliders pass 85–110 m from it
  { at: 1062, side: 1, size: 0.8 },   // the south plaza, where the gate lands (31 m right)
  { at: 1880, side: 1, size: 0.6 },   // Plaza de la Diosa, round the fountain (48 m right)
  { at: 2700, side: -1, size: 0.6 },  // Plaza de España (84 m left)
],
// madrid-anillo (plus automatic line 0, R1 1040, gate 1564)
crowds: [{ at: 1732, side: 1, size: 1 }, { at: 1916, side: 1, size: 0.8 }],
```

**Visual crowds come from the other documents:**
- LANDMARKS: the stadium's own crowd, plus 12 groups and 480 figures in one draw.
- LAYOUT §4: the start's two tower plazas (40 each), the Las Gemelas podium at R1 (30), the north and south plazas
  (50 each), the beach jets at R3 (30), the finish beach (60) and the old bridge's parapet (30).

The automatic R1 spot is 32 m from the Las Gemelas podium and covers its sound. The R3 spot is 38 m from the jets'
crowd.

**Cheers** use the contract's levels:
- green light 0.8;
- gate launch 0.6;
- big flight 0.7 (every Madrid flight qualifies);
- the player's clean landing 0.5;
- P1 1.0.

**Madrid adds:**
- **The wave in the bowl.** Its `uWavePhi` follows the leader, so the stadium's cheer peaks with the leader under
  Ring B.
- **The tribunas at the finish.** The beach crowd (60) is in the automatic finish spot.

---

## 5. The signature moment: La Caldera

### 5.1 Live races: no cuts

The player steers and can dive in the air, so a live race never cuts away from the chase camera. The contract's glide
framing already pulls the camera back (×1.75 distance, +1.6 m height, FOV +9, +4 more when diving). The moment is
staged inside that frame:

| When (opener, pilot pace) | Event | What happens |
|---|---|---|
| 14 s (s 490) | committing latches the gate | The kicker plate starts to rise in the right lane, the LED chase on the façade wakes up, and the north-plaza crowd stands (arms-up swap, Medium and up). |
| 20.0 s (lip, s 708) | launch | The gate cheer (0.6) and the radio's `launch`. Flares light on the south end's lower tier (Medium and up, while the gate is live). |
| 20.7 s | north portal | The frame narrows to the 40 × 11 m portal. It has no screens (LANDMARKS removed them), so nothing pulls the eye. |
| 23.3 s | over the centre spot | Ring B: chime, `ring` event, +3 m/s, "Through the ring!" banner. The wave crests under you. The tifo (amber wing over a sun disc, "DRIFTWING GP") faces you on the south end's lower tier. Confetti bursts on Medium and up (ATMOSPHERE: 120 flares + 150 confetti, one draw while live). |
| 25.4 s | south portal | — |
| 26.7 s | landing on the south plaza | Clean or perfect landing: the burst, the landing cheer (0.5), the south-plaza crowd. |

**Rejected:** a slow-motion beat at Ring B. It would take control away mid-flight, and replays do it better.

### 5.2 Replays (`setPieces`, each used once per replay when the leader passes `s`)

| Route | `s` | Kind | Camera | Frame |
|---|---|---|---|---|
| madrid-paseo | 150 | `low` | On the rail cutting's floor at (−40, 49, −1,470), looking east along the cutting at the bridge | The pack crosses overhead through Ring A, 20 m up. The sky-bridge is behind and above, and the train comes toward the lens (5.3). |
| madrid-paseo | 600 | `crane` | (60, 140, −1,090), high over the north plaza, looking south (LANDMARKS) | The leader's kicker rising, the pack braking for the Ronda, the leader committing into the north portal. |
| madrid-paseo | 708 | `glide` | (−60, 105, −900), the west roof's rim, following the leader (LANDMARKS) | Across the bowl at stand height: Ring B, the wave on the east stand, flares, out of the south portal. |
| madrid-paseo | 1,240 | `tunnel` | In the Plaza de la Columna underpass (lid s ≈ 1,234–1,334), looking back up the north ramp | The cars dive in out of the light, under the 40 m column. |
| madrid-anillo | 1,000 | `low` | As the sprint's R1 camera | The same, on lap 1. |
| madrid-anillo | 1,490 | `crane` | As above | Lap 1's commitment. |
| madrid-anillo | 1,564 | `glide` | As above | Lap 1's crossing. Later laps use the director's usual `glideSide` and `glideFront`. |

**R3** gets no set piece. The director's flight shots cover it. Give its TV planner one band on the beach side so a
`glideSide` camera stands among the jets' crowd. The `low` kind is spent on R1.

**Blockers.** These TV planner bands, from LANDMARKS, keep the cameras out of the stands and piers:
- stand cylinders r 70–84, y 37.8–101.6;
- piers r 20, y 52–70.

**The circuit intro.** LANDMARKS' crane at the north portal also serves as the circuit's opening shot, if the replay
starts with an establishing shot.

### 5.3 The timed train (R1)

LANDMARKS has a 4-car, 100 m train in the cutting, on Medium and up. Make its schedule deterministic, keyed to race
time, so it passes under the bridge at **race time 6.0–7.6 s** on the first pass, when the pack flies. After that it
loops at its normal period. Replays then match the race. On Low the train is dropped, and the cutting is empty.

### 5.4 Trailer shot list (Madrid's segment, about 15 s)

| # | Length | Shot | Event and time of day |
|---|---|---|---|
| 1 | 2.0 s | A helicopter over the Gran Paseo at (0, 160, −1,350), looking north: the six towers, the Sierra pink behind, the grid lights turning green | Hora Dorada, 17.9 h |
| 2 | 2.5 s | R1 from the `low` cutting camera: six cars cross overhead through Ring A, the train sliding beneath, the sky-bridge above | Hora Dorada |
| 3 | 1.5 s | The Glorieta: trackside on the outside of R42R, a car drifting past the bronze globe | Hora Dorada |
| 4 | 4.0 s | La Caldera: the crane (the kicker rising, the launch into the portal) → cut on the launch to the west-roof glide camera (Ring B, the wave, flares) → cut to a low south-plaza camera for the landing and the burst | Noche de La Caldera (floodlit, flares), or Hora Dorada for daylight |
| 5 | 1.5 s | Gran Vía, bumper camera, neon streaks on the wet road | Tormenta de Mayo |
| 6 | 2.0 s | R2, chase camera: off the brow into the sun, the dome and the palace gold | Último Sol or Hora Dorada |
| 7 | 1.5 s | R3 from the canal's water (−1,460, 1, 650), looking east: a car over the jets, the rainbow, San Telmo's dome; then the finish arch and the crowd | Tormenta (clearing) or Hora Dorada |

Capture with the replay director's set pieces plus photo-mode positions. There is no new camera code.

---

## 6. Photo-mode spots

The photo place reads "Paseo Dorado, Madrid" or "Anillo de La Caldera, Madrid" (framework 1.8).

| # | Spot (x, y, z) | Look | Best event and time | In frame |
|---|---|---|---|---|
| 1 | (−40, 49, −1,470), the cutting's floor | east and up | Hora Dorada, about 6–7 s | the pack mid-air through Ring A, the train, the bridge from below, the sky-bridge |
| 2 | (0, 39, −900), the centre spot | up, north | Noche de La Caldera | a car through Ring B, the floodlit roof's teal LED rim, flares |
| 3 | (−60, 105, −900), the west roof | east, across the bowl | any race | the car at stand height, the east stand doing the wave |
| 4 | (0, 53, −770), the south plaza | north, into the portal | Hora Dorada | the car bursting out of the 40 × 11 m portal, the bowl's light behind |
| 5 | (16, 60, −1,262), the globe's plinth | north-west | Calima (dust) | a drift round the bronze globe, the towers behind in a copper haze |
| 6 | (−30, 46, 10), by the goddess fountain | south-west | Tormenta | a car through R29R, the bulls and wheat sheaf, the Puerta del Poniente's arches, rain |
| 7 | low on the Gran Vía (about s 2,300) | along the road | Tormenta, Noche | neon reflections on the wet asphalt, the Plaza del Cine's marquees |
| 8 | (−1,020, 44, 36), 130 m along R2's flight | north-east, back at the car | Último Sol | the car flying toward the lens, front-lit by the sun behind the camera, the old city behind |
| 9 | behind R2's lip, looking 234° | into the sun | Último Sol | a silhouette and lens flare over the canal valley, the teleférico's cabins |
| 10 | (−1,460, 1, 650), on the canal | east | Tormenta (clearing), Hora Dorada | the car over the jets, the rainbow in the spray, San Telmo's dome gold |
| 11 | the river by the Puente de las Nueve Lunas (z 900) | north | Hora Dorada finish | the car braking after the line, framed by the old bridge's land arch |
| 12 | the title hero shot | — | the opener's grid | section 8 |

---

## 7. AI and difficulty concerns

All measured with `race.ts`. Today's AI with rivals at the race-4+ pace (eff 0.935, `style'`) and `airWill` 1. Boost,
ramps and `fairTraffic` aren't in today's code, so re-run these on the merged gameplay branch.

**7.1 The gate is worth more than any margin.** In every measured race the gate decided the order:

| Race | Gate flyers | Order |
|---|---|---|
| Dry sprint, 6 cars (mags, celeste, dario, nyx, rook) | nobody | pilot 95.75 s, Celeste 96.09 s: a 0.34 s (0.36 %) margin |
| Storm sprint, `TORMENTA` keys (Tormenta's rivals) | player and Nyx | player 93.6 s, Nyx 95.3 s, everyone else 103.1–104.2 s |
| Wet night circuit, wet 0.3, 3 laps (nyx, mags, rook, pia, dario) | player 3 times, Nyx twice | player 206.9 s, Nyx 220.6 s, the rest 233.0–236.5 s |

The cause is the contract's `RIVAL_CLEAR` (320 m). No rival may raise the gate while the player is within 320 m of its
lip without having opened it. So rivals *ahead* of the player in a close race never fly. Rivals just *behind* can
follow once the player has latched it: Nyx did, one at a time, `RIVAL_GATE_GAP` 8 s.

The result:
- a player who flies La Caldera gains 5–6 s a pass on everyone ahead;
- a player who misses it races at the 0.4–1.3 % margin the tier was tuned for.

**Proposed (contract owner A, section 11, C2):** a per-gate override, `WingGateDef.rivalClear?: number`. With it, a
rival may raise the gate when it is that far *ahead of the player* (Madrid: 150 m, about 5 s), instead of the player
being 320 m from the lip. The kicker can then rise and drop for a rival without ambushing the player behind. The
other choice is to calibrate Madrid's races with the pilot and `airWill` rivals both flying.

**7.2 The kicker sits in the Ronda's braking zone.**
- The road's speed profile falls from 96 km/h at the kicker's start (s 690) to 69 km/h at the lip. That is below the
  gate's 86 km/h minimum, so only a car committed to the gate (not braking) flies.
- The racing line is on the left (lineOff −5.2 to −6.3 m) and the kicker band on the right (lat 1.0 to 11.1 m), so the
  pack's line doesn't block it.
- But in the dry 6-car race, Nyx sat 2 m ahead of the player in the band (lat 1.6 → 5.3) while braking. The autopilot
  was refused "Too slow" at 86 km/h.
- Rivals already keep out of a kicker band from 70 m before it (`gateWeight(k, g, 25, 70)`). Nyx was in the band from
  78 m out, beside the player, just outside that window, and stayed there under braking.

Proposed:
- (a) a per-gate `clearLane` (Madrid 150 m) for that keep-out;
- (b) B's `fairTraffic` gives way to the kicker band when the player is within 60 m behind and committed.

A human picks a gap more cleverly than the autopilot, so treat this as a sometimes-problem. In the storm run both the
player and Nyx flew.

**7.3 The R1 pack landing.**
- Six cars fly together at 6 s and land together 78 m before the Glorieta, each with a burst (H3).
- Rivals don't dive on R1. The contract's dive rule is "profile 40 m past the landing > 10 m/s under their speed". At
  s 306 the profile is about 38 m/s against their 47–49 m/s, so it is borderline.
- Test on gp-spectacle: impacts over 3 m/s between s 266 and 400, across 10 seeds. If the average is more than 1, cut
  R1 to `flight: 70`.

**7.4 The open edge.**
- No splashes or respawns in the storm sprint or the wet night circuit (12 car-races, every car watched), nor for the
  player in two dry sprints.
- The R3 landing with bursts is new and untested; re-check in `TORMENTA`, at wet 0.40 on the promenade.

**7.5 Judges who skip the career.** With `careerIndex = −1` the race-4+ rules apply. A judge who jumps straight to
Madrid meets the hardest tier on a gate-decided race. The 3-loss demo offer ("Want to watch a perfect run?") is the
safety net; make sure it is wired for Madrid's races too.

**7.6 Último Sol's Gold needs the gate.** The pilot without the gate is at 93.7 s, against Gold at 1.04 × 88.0 = 91.5 s.
That is right for a late-career signature check. If playtests say otherwise, set Gold at 1.07 P for this event only.

**7.7 Calima.** No AI. The flight versus the Ronda is a scoring choice (section 1.1). Check that the drift targets
assume the Ronda driven: Gold should not need the gate.

---

## 8. The first 30 seconds

From the title screen: the title camera is `rig.hero()` on the Drive event's grid.

**Proposed `title: { side: 1, lookUp: 1.4 }`:**
- the camera stands ahead of the car, on the road's right (west), looking back north-north-east;
- the golden sun (west-south-west) lights the car's nose from behind the camera;
- behind the car: the north plaza and the towers at its corners, and the Sierra pink and snow-capped on the horizon,
  sweeping across the frame as the hero camera swings (−20° to +34° from dead ahead);
- a look-up of 1.4 m (default 0.7) takes in more tower.

There is no intro flyover in today's code: Drive → a 3.2 s countdown → racing. The times below are pilot pace in the
opener (`race.ts`), from the green light.

| Time | s | What happens |
|---|---|---|
| −3.2 to 0 | 36 | Countdown on the grid between the tower plazas (40 a side): the sky-bridge 137 m ahead, La Caldera's copper rim at the end of the Gran Paseo, the sun low to the right ahead. |
| 0–5.8 s | 36–170 | Six cars launch due south down the level Gran Paseo, 0 → 177–188 km/h. The `rampAhead` radio line plays ("Ramp ahead. Hit it straight, then ease off: throttle dives."). |
| 5.8–7.4 s | 170–266 | **R1.** Under the sky-bridge, up the stone kicker on the rail bridge, every wing out at once. The flight crosses 80 m of cutting, the timed train beneath, Ring A for whoever flies straight. |
| 7.4–9.6 s | 266–344 | The landing and its burst; brake hard. |
| 9.6–14 s | 340–540 | **The Glorieta:** right-left-right round the bronze globe. The first drift zone, the boost bar filling. |
| 14–20 s | 540–708 | The Gran Paseo north. La Caldera's copper wall grows ahead. At s 490 the kicker starts to rise in the right lane, the LED chase wakes, and the north plaza stands. |
| 20.0–26.7 s | 708 → 1,046 | **La Caldera:** the portal, the pitch, Ring B at 23.3 s, the wave, flares, the south portal. |
| 26.7–30 s | 1,046–1,150 | The landing burst across the south plaza, the 40 m column ahead, the underpass mouth at 29.6 s. |

By 30 s the player has had two flights, two rings, a train, a drift and a packed stadium from the inside, and has
filled and spent boost. A player who chose the Ronda instead gets a second drift zone and reaches the column at about
35 s. Still to come: the Gran Vía, the sunset launch and the beach finish.

---

## 9. Performance plan by quality level

**Budget** (framework): on Medium, B ≈ 200 draw calls and 300–500 k triangles for the whole scene, cars and effects
included. Low ≤ 0.8 B, High ≤ 1.2 B, Ultra ≤ 1.45 B. Triangles at most the baseline + 5 % (Low, Medium) or + 10 %
(High, Ultra).

**What gameplay adds** (contract A: at most 3 draws on Medium):
- one merged ramp mesh for the route's kickers (3 on the Paseo, about 200 triangles each);
- one instanced draw for the two rings (tori of about 512 triangles);
- one instanced draw for the boost flames.

That is under 3 k triangles.

**Medium, worst gameplay views (estimates):**

| View | Common | Landmarks (main + shadow) | Trees (p95) | Atmosphere extras | Gameplay | Shadow casters (cars + trees) | Draws | Triangles (est.) |
|---|---|---|---|---|---|---|---|---|
| Grid, looking south, 6 cars | ≈ 93 | 24 | 26 | 3 (birds 2, fluff 1) | 3 | 6 + ≤ 5 | **≈ 160** | 300–360 k |
| La Caldera flight, 6 cars, flares | ≈ 93 | 20 | 26 | 4 (+ flares and confetti 1) | 3 | 11 | **≈ 157** | 320–380 k (the bowl's crowd is the largest single item) |
| Gran Vía, night and wet | ≈ 93 | 22 | ≈ 14 | 5 (billboards, dome, rain, mist, bats) | 1 | 11 | **≈ 146** | 280–330 k |
| The Cuesta's brow, R2, the train and cabins | ≈ 93 | 22 | 34 (max, gardens) | 3 | 3 | 11 | **≈ 166** | 300–370 k |
| Promenade finish, R3, the jets | ≈ 93 | ≈ 18 | 26 | 5 (jets, spray, birds 2, fluff) | 3 | 11 | **≈ 156** | 290–350 k |

- "Common" = terrain near and far ≈ 38, road, barriers and gantries ≈ 15, six cars ≈ 36, sky + Sierra backdrop +
  horizon ring 3, and water 1–3 (LAYOUT, ATMOSPHERE).
- Landmarks are from LANDMARKS 3.4, which sits about 135 k triangles under LAYOUT's reservation.
- Trees are from ATMOSPHERE 11.

Every view lands at or under 170 draws, leaving about 30 for the HUD, post-processing and the unexpected.

**Shadows** follow the preset's map and extent (Low 1024/45 m, Medium 2048/60 m, High 2048/75 m, Ultra 4096/90 m):
- casters are the cars, the nearest trees (Low ≤ 15, otherwise ≤ 28), and one or two district shadow proxies (LOD2,
  LOD1 for La Caldera);
- the detailed landmark meshes only receive.

A flying car's shadow at golden hour falls 100–150 m away, outside the extent, so nothing is lost there. At the time
attack's noon sun (54°) the shadow lands 20 m off and crosses the pitch: a free height cue.

| Preset | Draws (worst view) | What changes |
|---|---|---|
| **Low** (≤ 160) | ≈ 125–130 | Everything in LANDMARKS 3.4's Low list: crowd cards beyond 150 m and half the stadium rows go; neon static; jets frozen; no train or cabins; no arms-up swap, flares or phone sparkle; LOD0 within 228 m. ATMOSPHERE drops spray (so no rainbow), fluff, calima motes and mist; fewer birds; trees 14. Gameplay: boost flames at the particle scale (0.4); rings keep their emissive torus without bloom; ramps unchanged (one cheap draw). The timed train is absent: the cutting is empty. |
| **Medium** (≤ 200) | ≈ 146–166 | As in the table above. |
| **High** (≤ 240) | ≈ 185–200 | SSAO pass; trees 34–43; LOD0 to 510 m; more birds and spray (800); confetti 300. |
| **Ultra** (≤ 290) | ≈ 205–225 | 4096 shadow map, 90 m extent; trees 43–51; LOD0 to 660 m; particles ×1.3; flares 160 and confetti 400. |

**Size.** Gameplay adds no files. Ramps, rings and flames are procedural, and the radio lines in section 10 are text
unless the voice pass runs (about 20–40 kB each). That keeps the first frame well under 40 MB.

**Measuring.** Use the existing Medium performance audit harness: headless Playwright with `--mute-audio`, reading
`renderer.info`. Run it at the five views above. Freeze the race clock at:
- the grid;
- Ring B (opener, 23.3 s);
- the Gran Vía (Noche, lap 1, s 2,300);
- R2's lip (Último Sol);
- R3's landing (Tormenta).

---

## 10. Radio (optional text)

The framework scopes radio lines with `_madrid`. These are offered for whoever writes `cities/madrid/radio.ts`:
- `glideClean_madrid-paseo`: "In one end and out the other. They'll be singing about that."
- `glideClean_madrid-anillo`: "Over the pitch again. The whole stand stood up."
- `rampAhead_madrid-r1`: "Bridge ahead. Keep it straight, fly the cutting."
- `sunset_madrid`: "Sun's on the hills. Go!"

There are no lines for Rook or Pia (contract).

---

## 11. Changes proposed to other documents and the contract

**To `LAYOUT.md`:**
1. **Ramps in the contract's form.** Metres along the road, not lip and landing coordinates, with the contract's
   defaults (len 16, height 1.5):

   | Ramp | Lip (s) | Flight | Landing (s) | Apex |
   |---|---|---|---|---|
   | R1 | 170 → **186** (the 150-race-metre minimum) | 120 → **80 m** (cap 90; 80 for the Glorieta, H3) | 290 → **266** | 7 → **9.6 m** |
   | R2 | 2,830 (unchanged) | 160 → **90 m** | 2,990 → **2,920** | 9 → **10 m** |
   | R3 | 3,690 (unchanged) | 90 m | 3,810 → **3,780** | 6 → **10 m** |
   | Circuit R1 | 1,026 → **1,040** | 80 m | **1,120** | 9.6 m |

   LAYOUT's `minSpeed` per ramp goes; the contract's `RAMP.wingSpeed` (22 m/s) applies.
2. **Rings in the contract's form.**
   - A: `{ at: 231 }`, 10.1 m over the road (was 7.6).
   - B: `{ gate: 0, t: 0.5 }` at (1.7, 65.1, −898.8).
   - C: dropped (two rings per route); keep it as an option.
3. **The River Bend's parapet** runs on to s 3,560; `openEdges` from 3,560 (was 3,530). See H1.
4. **`startWing: 0.5`** is no longer read (contract: the meter starts at 0). Remove it.
5. **The sunset event** sweep 18.45 → 18.90 with deadline 18.90, not 18.6 → 19.4 (1.3). Same change to ATMOSPHERE
   6.1's sunset recipe; its keys (cloud 0.35 → 0.4, dust 0.2) stay.
6. **Events and names** as in section 1. LAYOUT's §6 types and routes stand; it gains a storm sprint and drops the time
   attack. If the career needs a time attack, it is the `tt-madrid-anillo` time trial at ATMOSPHERE's 12.5 → 13.0.

**To `LANDMARKS.md`:**
7. **The train** gets a deterministic, race-time-keyed schedule (5.3).
8. **The jets** are visual only, not colliders (H2).
9. **The TV planner** gets the beach-side band for R3 (5.2).

**To `ATMOSPHERE.md`:**
10. **The sunset recipe:** see 5.
11. **`TORMENTA` (1.2) is a Paseo version** of the optional summer storm. Lightning skips ±2 s around the player's
    launches and landings.
12. **Optional sky rainbow** in the storm's clearing.

**To the contract** (owner A, unless noted):
- **C1.** The overhead rule exempts items whose underside is ≥ 16 m above the road. Las Gemelas' sky-bridge over R1 is
  42 m up (2.1).
- **C2.** Per-gate `rivalClear?: number` (rivals that far ahead of the player may raise the gate) and
  `clearLane?: number` (rivals not flying keep out of the kicker band from that far before it). Madrid: 150 and 150
  (7.1, 7.2). B's `fairTraffic` could give way to a committed player at the kicker.
- **C3.** If H3 bites in playtests: a landing burst adds no thrust while brake ≥ 0.5 (the seconds still count down).
- **C4.** `minApex` on `WingGateDef`, which LAYOUT already asked for. Today's gate code has no such field, and La
  Caldera needs 12 m.

---

## 12. Tests to add (in `cities/madrid` or the contract's suites)

- `validateRamps` passes for both routes with the data in section 2. The sky-bridge is exempt by C1, or checked by eye.
- Ring B's centre ± (r + 1.1 m) fits inside both portals' openings, at z −976 and −824, horizontally and vertically.
- The gate's dive window starts after the south portal: t ≥ 0.85.
- `madrid-ultimo-sol`: at `sweep.to` the sun's centre is within 0.3° of the ridge's elevation seen from the finish
  (−1,433, 8.2, 813), and `deadline === sweep.to`.
- No checkpoint lies within a ramp's [lip − 6, landing + 6], if the build adopts LAYOUT's rule (2.4).
- Races have 5 rivals, solo events 0. Every event id starts with `madrid-`. The cup's `FIRST_EVENT` is
  `madrid-hora-dorada`.
- Headless 6-car runs of each race, at Normal and over 10 seeds:
  - water respawns average below 0.2 a race;
  - impacts over 3 m/s in s 266–400 average ≤ 1 (H3);
  - at least one rival flies La Caldera in a race where the player doesn't (after C2).
