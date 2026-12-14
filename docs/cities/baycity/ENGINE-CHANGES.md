# Bay city: engine changes

Two optional `RouteDef` fields in `src/world/track.ts`, one commit each. Their defaults change nothing
for any other city (every other route builds with the same heights and planned speeds to the bit).

| # | Field | Where | What it does | Why the city needs it | Fallback if refused |
|---|---|---|---|---|---|
| E1 | `maxGrade?: number` (default 0.13), `heightWindow?: number` (default 24 m) | `Track.computeHeights` | the grade limiter's steepest grade and the height smoothing's half-window | the steep streets: Fort Hill Steps (13.3 %) and the Cable Drop (20 %) keep their flat crossings; without it the Drop floats on two unwanted bridges with pillars in the street | Lantern `maxGrade: 0.16` (one line in `routes.ts`) |
| E3 | `downhillCut?: number` (m/s, default 0) | `Track.computeRacingLine`, after the speed passes | lowers the AI's planned speed by the cut (floor 6 m/s) on downhill corners (radius < 70 m, grade < −4 %) and the 40 m before them | without it the fastest rivals hit Hydrangea Bends' hairpin walls about twice a lap | remove `downhillCut: 2` from Lantern (more rival wall hits) |

`dressedSpans` (the bridge decks the city dresses itself) was already on the base and is only used.
| E3b | `cutGrade?: number` (default −0.04) | `Track.computeRacingLine` (E3's test) | the grade under which a corner under R 70 gets `downhillCut`; 1 means every tight corner | Fogline's two gully loops (R 43–46, nearly level round the Hollow) cost rivals 0.35/0.65 wall hits a race on main's handling; `downhillCut: 2, cutGrade: 1` takes them to 0.20/0.05 (Japan's sprint: 0.05–0.15) | drop `cutGrade` from Fogline |
