# The bay city: timing notes (P7c)

Provisional medal targets, rival wall hits on Lantern Hill Circuit against Japan's lake circuit, and
the starter car on the 20 % Cable Drop. Measured on `work/baycity-p7c` (P1's routes with E1 and E3,
before the art packages merged; the art changes no timing). Scratch scripts were run from the
session's scratchpad; this file keeps their numbers.

## 1. Medal targets (`scripts/time-events.ts`)

Japan's targets match the script's `GATES=1 PILOT_DRIFT=0.6` mode (Golden Gates: pilot 73.1 s, par
71.5 s against the 71.0 s set; Diamond Takane: pilot 151.6 s, targets [189.5, 170.5, 157.5, 147] s
against [187.5, 169, 156, 145.5] s), so the bay city is timed the same way: Albatross pilot, Normal.

| Event | Pilot, no glides, no drift | Pilot, `GATES=1 PILOT_DRIFT=0.6` (two runs) | Targets set (were) |
|---|---|---|---|
| Above the Fog | 83.7 s (P1) | 79.4 / 79.4 s, 1 glide | par 78.0 s (70.0) |
| Squall Line | 89.5 s (P2) | 83.1 / 83.0 s, 1 glide | par 81.5 s (73.5) |
| Between the Towers | 180.9 s | 175.8 / 175.7 s, 1 glide; 175.1 s after the plaza corner | 219.0 / 197.0 / 182.0 / 170.0 s (216 / 194.5 / 180 / 168) |
| Lamplighter | 273.5 s (P2) | 268.2 / 268.9 s, 1 glide a lap; 265.8 s after the plaza corner | par 260.5 s (253.0) |
| Marine Layer (drift) | | score 10,721, 6,527, 7,711, 6,663, 6,012, 7,392, 7,760, 7,467, 8,017 (median 7,467) | 3,500 / 5,000 / 6,500 / 8,500 (6,000 / 12,000 / 19,500 / 31,500) |

- Races: `[0, 0, 0, par]`, par = 0.98 × the pilot, to the half second.
- Between the Towers: 1.25 / 1.125 / 1.04 / 0.97 × the pilot (175.75 s). Bronze is the deadline
  (GAMEPLAY §1: the sky clock runs `time / bronze`, so it reaches `deadline` = `sweep.to` = 18.801 h
  exactly at 219.5 s). The pilot finishes inside gold; the test in `tests/cities/baycity/p1.test.ts`
  runs it and checks it lands between Zenith and gold.
- Marine Layer: the script supports a drift pilot (`PILOT_DRIFT=0.6`) but prints no targets for
  drift; set as New York set Iron & Steam (its DECISIONS.md): the drifting pilot earns gold in most
  runs (7 of 9), Zenith asks for more than the pilot's median (beaten once in 9). Still provisional:
  the drift score depends on the gameplay merge's boost and zone rules.
- **Why the races are slower than the design's** (Above the Fog 71.6 s in CITY.md 11.1): the pilot
  glides once a race (gate 1, which `startWing: 1` opens); the Hollow's gate 2 goes unflown. Rivals
  glide rarely (Rook once on Fogline, Nyx once a race on Lantern). Worth a look in the gameplay merge (the wing meter after gate 1 and Fogline Bend); if the
  pilot starts flying gate 2, re-time Above the Fog and Squall Line (about 7–8 s faster).
- The trials (`baycity-*-tt`) are not timed: B6's script isn't on this base.

## 2. Rival wall hits a lap (the critic's harness: impact > 8 m/s, 0.6 s apart)

Two laps, Albatross or Gannet pilot with gates, the event's five rivals on Normal, seeds 1–4.

| Route | Field | Each rival, hits a lap | Pilot, hits a lap | Where (rival hits, by road s) |
|---|---|---|---|---|
| Japan, lake circuit | Albatross | 0.20 | 0.50 | 2,700: 5, 500: 2 |
| Japan, lake circuit | Gannet | 0.35 | 0.75 | 2,700: 9, 500: 4 |
| Lantern, `maxGrade 0.2` (ships) | Albatross | **0.45** | 0.00 | 1,800: 12 (reservoir landing), 1,500: 5 (reservoir lip), 3,000: 1 |
| Lantern, `maxGrade 0.2` (ships) | Gannet | **0.63** | 1.00 (plaza corner, s ~3,011) | 3,000: 11, 1,800: 10, 1,500: 4 |
| Lantern, `maxGrade 0.16` (fallback) | Albatross | 0.68 | 0.00 | 1,800: 13, 3,000: 8, 1,500: 5 |
| Lantern, `maxGrade 0.16` (fallback) | Gannet | 0.55 | 0.00 | 1,800: 12, 3,000: 6, 1,500: 4 |
| Lantern, plaza corner eased to R ~79 (P7c) | Albatross | **0.38** | 0.00 | 1,800: 10, 1,500: 5 (none at the plaza) |
| Lantern, plaza corner eased to R ~79 (P7c) | Gannet | **0.40** | 0.00 | 1,800: 11, 1,500: 4, 1,700: 1 (none at the plaza) |

- **The plaza corner (P7c).** Eased from R ~60 to R ~79 (lap 3,212.9 → 3,205.0 m; `DECISIONS.md`, "Plaza
  corner"). Same harness, same run as Japan's rows: the plaza's rival hits go to 0 in both fields and the
  Gannet pilot stops hitting its exit. The Gannet field is now within 0.05 of Japan; the Albatross field
  (0.38 against 0.20) is all the reservoir gate's lip and landing (L4). Eight seeds agree: Albatross
  0.40, Gannet 0.38 (were 0.45 and 0.61), plaza bin 0 in both. R 75 and R 85 read the same; two-radius
  corners that kept a tight entry (R 45–60, to clear the plaza's neon blade) read 0.53–0.72 and were dropped.
- Japan's band from CITY.md (0.30–0.53) is from the critic's seven seeds; with these four seeds it
  reads 0.20–0.35.
- **No rival hit is on the Cable Drop** (s 2,591–2,918) at either grade. They are at the Old
  Reservoir gate (its lip and landing: L4, the AI's crest and landing braking) and the plaza corner
  (s ~3,000; CITY.md 17.3). The 0.16 fallback doesn't lower them (0.54 a lap averaged over both
  fields at 0.20, 0.62 at 0.16; seed noise is about ±0.15).

## 3. The starter car on the 20 % Cable Drop

Puffin (the starter, class D; Kittiwake for comparison), the pilot at skill 1 and 0.6, no drift,
from a 300 m run-up. "Up" drives the circuit's own points reversed (heights travel with the points).

| Run | Through | Speed in / min / out | Wall hits (> 3 m/s) | Airborne (longest) | Respawns |
|---|---|---|---|---|---|
| Puffin down (skill 1) | yes, 27.9 s | 61 / 61 / 91 km/h (max 143) | 0 | 2.51 s (1.34 s: the kicker) | 0 |
| Puffin down (skill 0.6) | yes, 29.1 s | 61 / 61 / 84 km/h | 0 | 2.45 s | 0 |
| Kittiwake down | yes, 29.5 s | 57 / 57 / 89 km/h | 0 | 2.50 s | 0 |
| Puffin up (skill 1) | yes, 21.9 s | 83 / 80 / 122 km/h | 0 | 1.06 s (0.64 s: the crossings) | 0 |
| Puffin up (skill 0.6) | yes, 22.4 s | 77 / 75 / 121 km/h | 0 | 1.06 s | 0 |
| Puffin, standing start on the 20.0 % | 60 m in 4.4 s, 86 km/h | | | | |

The starter car climbs and descends the Drop cleanly: no wall hit, no respawn, the only long flight is
the kicker's. (Note for the physics owner: Puffin gains speed climbing 20 % and pulls away from a
standstill on it to 86 km/h in 60 m, so the grade costs a car very little going up.)

## 4. Recommendation (L1: may the 20 % grade stay?)

- The starter car's half of the lead's rule passes.
- The rival half fails by the letter for the Gannet field (0.63 > 0.53) and passes for the
  Albatross field (0.45); but none of those hits is on the Drop, and `maxGrade: 0.16` doesn't
  reduce them (0.68 and 0.55). The fallback would cost the city its steepest street for nothing
  measurable.
- **Recommend: keep `maxGrade: 0.2` on Lantern** and treat the remaining hits as L4's (the AI's
  braking over the reservoir gate's lip and landing, and the plaza corner exit, since eased: §2). `routes.ts` is
  unchanged. If the lead holds the rule strictly, the fallback is one line (`maxGrade: 0.16` on
  Lantern); the test pins then become ≤ 16.5 % at s ~2,629, and Lantern's E3 spans and rings need
  re-measuring.

## 14 December: main's handling

`GATES=1 PILOT_DRIFT=0.6`, Albatross pilot, Normal, after the glide fixes: Above the Fog 74.5 s (P2, 1 glide) → par
73.0 s; Squall Line 76.9 s (P2) → par 75.5 s; Between the Towers 164.8 s (1 glide; 175.4 s in the 1 run in 4 that
doesn't glide) → 206 / 185.5 / 171.5 / 160 s, bronze the deadline; Lamplighter 252.4 s → par 247.5 s. Marine
Layer's drift targets unchanged.

## 15 December: the gameplay merge

`GATES=1 PILOT_DRIFT=0.6`, Albatross pilot, Normal, on the merged build (free gate launches, the owner's flight law,
drift-only nitro, and the rivals' landing cap, which stops a dive before Fort Hill's crest throws the car off the
road). The pilot now flies both of Fogline's gates (the design's 7-8 s) and every gate on Lantern. Three runs each:
- Above the Fog 70.0 / 70.1 / 70.0 s (P1, 3 glides) → par 68.5 s.
- Squall Line 72.0 / 72.0 / 72.2 s (P1, 3 glides) → par 70.5 s.
- Between the Towers 159.8 / 159.9 / 159.8 s (6 glides; the p1 test's run 159.825 s) → 200 / 180 / 166 / 155 s,
  bronze the deadline. The pilot finishes between Zenith and gold, as the test asks.
- Lamplighter 238.5 / 238.3 / 238.5 s (10 glides) → par 233.5 s.
- Marine Layer: twelve scores, 13,898-15,536 (median 14,878), about twice main's: the merged drift and boost rules
  pay more. Set by the same rule as before: Gold 14,500 (10 runs in 12 earn it), Zenith 15,500 (beaten once in 12),
  and Bronze and Silver at their old shares of Gold (7/13 and 10/13): 8,000 / 11,000 / 14,500 / 15,500.
