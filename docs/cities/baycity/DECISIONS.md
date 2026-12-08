# Bay city: decisions

Choices made while building, so the lead can check or reverse them.

## M1 (8 December)

- **The cup's first event (L2).** The first event must fly in its first 150–600 m. `ramp-spots` finds no legal
  kicker on Fogline before race m 710, and no crest fits either: gate 1's landing (s 444, plus the 60 m rule) and
  Fogline Bend (from s 545) leave no room. So the cup takes CITY.md's fallback: it opens with **Lamplighter**
  (the promenade kicker, 200 m in) and closes with **Above the Fog**. `firstEvent` is `baycity-lamplighter`.
- **Grades (L1).** Shipped as designed: `maxGrade: 0.2` on both routes (Fogline's steepest 13.3 %, Lantern's
  20.0 % on the Cable Drop). The starter-car and rival-hit checks are in `TIMING.md`; if they fail the lead's
  rule, the fallback is `maxGrade: 0.16` on Lantern.
- **No open edges.** Every danger stretch is walled road (the design has no falls: GAMEPLAY §3.1). Nothing to
  open for E1/E2 later.
- **Radio.** Five lines (boost, gate and ramp calls, two rivals' flight lines) belong to groups the gameplay
  merge brings; the shared radio test rejects unknown groups today, so they wait in `RADIO_PENDING`.
- **Tests** live in `tests/cities/baycity/*.test.ts`, one file per build package, so parallel packages never
  edit the same file. (The brief names `tests/cities/baycity.test.ts`; the folder is ours alone.)
- **Load time.** The land port first cost 2–4× Japan's terrain time per triangle (tsx wraps every inner
  closure); hoisting `mono`'s closures, memoising the grid crossings and the last heights brought it to
  about 1.1–1.2×.
- **Packages split for parallel work:** P3 into P3a (fort, viewpoint, Rotunda, heights, island) and P3b
  (waterfront, drawbridges, skyline, mast); P4 into P4a (lots, houses, tiles) and P4b (lamps, palms, streets,
  Painted Row); P6 into P6a (fog, horizon, rain) and P6b (neon, postcards). `art.ts` calls
  `waterfrontExtras`, `streetExtras` and `nightExtras` beside the design's modules.
