# New York: decisions made while building

## Lead (city session)
- Art module signature is `(c: NyCtx) => CityExtra[]` (the track is `c.track`), not `(track, c)`: one argument is simpler and nothing is lost.
- Distance hiding uses a per-vertex `aHide` (centre x, z and a mode) collapsed in the vertex shader, instead of LANDMARKS' per-tile bitmask uniform: same draw-call saving, no bitmask bookkeeping. L0 tiles are 300 m (not 200 m) so fewer tiles are in view on Medium.
- Lit windows are procedural in the city material (a hashed grid in metres) until the facade atlas lands; the `aSurf.w` window type chooses offices, homes, shops or a glass wall.
- Shared materials are only the city and lattice materials; effect modules own (and dispose) their own materials.
- Scenery grid fallback while `lots()` is empty: pits only within 150 m of either race road, so the engine's far band stays nearly empty (draw calls).
- The registries changed two lines each (an import and the list entry): the files have no one-line form.

## P1
- Land check heights are pinned at ±0.35 m in `audit/p1.ts` (the prototype's spot heights round to the zone values; ±0.15 failed nowhere but leaves no slack for P5's paint).

## M1 baseline (New York's art stubbed, the engine scenery fallback in; Medium, measure.mjs)
| View | Draw calls | Triangles |
|---|---|---|
| grid (pack in view, ~9 s in) | 282 | 639 k |
| Ferry Slip | 159 | 487 k |
| bridge crown | 142 | 489 k |
| the Leap | 224 | 525 k |
The base alone tops 115 draws at the grid and the Leap (cars bunched): New York's share there must stay near its CITY.md line; totals are held to Japan's for the same view (lead, 8 Dec).
M1 runs: Rainlight Run reached racing in 9.5 s, autopilot finished in 110.4 s; Lumen Nights finished 3 laps in 285.6 s; no page errors.

## Load time (lead's request, 8 Dec)
`scripts/load-cost.ts`, Medium terrain: before rainlight 2.58 µs/tri (1.66× Japan), lumen 2.70 (1.73×); after rainlight 1.84 (1.25×), lumen 1.77 (1.20×). Exact speed-ups only (heights unchanged): shore-distance segments skipped by bounding box, and the last point's height remembered (terrain, ground paint and zone ask for the same point in turn).

## M2 measure (Medium unless named; New York's share = the frame minus a VITE_NY_OFF=1 build at the same shot)
| View | Calls | Triangles | NY calls | NY triangles |
|---|---|---|---|---|
| grid, pack held (pause) | 351 | 787 k | 30 | 135 k |
| Ferry Slip | 161 | 591 k | 24 | 134 k |
| bridge crown | 168 | 518 k | 27 | 147 k |
| the Leap | 238 | 509 k | 26 | 135 k |
| Lantern Avenue (night) | 173–178 | 567–583 k | 30 | 160 k |
| steam plates, dawn | 112 | 374 k | 24 | 123 k |
| arch sunset | 168 | 515 k | 26 | 139 k |
| title Medium / Low / High | 196 / 176 / 304 | 425 / 382 / 796 k | 25 / 19 / 37 | 87 / 78 / 162 k |
New York's own share stays inside CITY.md's 85 draws / 290 k everywhere. Totals are at or under Japan's for the same views (grid with the pack 372 / 1.01 M).

## Targets (M3; `scripts/time-events.ts`, albatross pilot on Normal)
| Event | Pilot, no glides | Pilot, GATES=1 PILOT_DRIFT=0.6 | Targets set |
|---|---|---|---|
| Rainlight Run | 120.7 s | 110.2 s (1 glide) | Zenith 108.0 s |
| Steam at Sunrise | 189.2 s | 170.3 s | Zenith 167.0 s |
| Arch Sunset | 116.5 s | 108.2 s (1 glide) | 114 / 106.5 / 101 / 97 s |
| Iron & Steam | 3,250 (no drift) | 18,258 | 8,000 / 12,000 / 16,000 / 20,000 |
| Lumen Nights | 296.1 s | 272.8 s | Zenith 267.5 s |
- Arch Sunset, set by hand (CITY.md 11.1): the sun wins at the Bronze time, so Bronze (114 s) sits between a one-gate run (108 s) and a gateless run (116.5 s): no gates loses to the sun, one gate earns Bronze, Silver and up need both gates (about 7 s more from the Leap).
- Iron & Steam: the drifting pilot earns Gold; Zenith asks for more than the pilot.
- Time-trial timings for the lead: sprint pilot 110.2 s gliding / 120.7 s not; circuit lap about 85 s gliding (170.3 / 2).
- Sun in the arch (P7 acceptance 3): rendered from the crown at hour 18.78 (Zenith pace) and 18.86 (Bronze pace): the sun sits inside the west tower's pointed arch both times (shots/arch-crown.jpg).
- Stage 0 (8 Dec): gates' rivals { gap: 1, stream: true } on the Ferry Slip and both Lumen Leaps (C2); ttSweep Silver Noon (12.0-13.0 h, SILVER, baseCloud 0.45) on both routes (C6). Data only until Stage 1.
