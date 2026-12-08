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

## M2 (8 December)

- **The fabric's budget cuts** (CITY.md 12.5, for the hilltop's line of 18 draws and 160 k triangles): the fabric's
  D0 on Medium is 120 m, not 160 (`FABRIC_D0`), and L1 is built in 480 × 220 m pieces (2 × 1 tiles, `L1_GROUP`)
  instead of per tile. Hilltop: the fabric adds 15 draws and 155 k triangles, shadows included.
- **Fabric lots:** 6,065 grid lots in 178 blocks (design: 6,092 in 177) and 37 on Fort Hill Steps. No lot stands
  within 4 m of water anywhere (the design asked it of Fort Hill only).
- **Siding windows:** the siding cell carries one sash window per 3.4 × 3.5 m bay, so the houses' flat walls light
  up at night like the bays.
- **Lamp posts** use a 0.25 m footprint (the 0.5 m base), not the 0.6 m size, which made the prop placer drop
  every post. **Palms:** 65 on Fogline and 53 on Lantern (design: about 76); the sight-line rule as written
  skips Lantern's north row only near s 55–83.
- **Painted Row** houses each stand on the ground at their own front (the street climbs 3.7 m along the row).
- **The fog** fades in from 20 to 50 m of the camera (not 80, which left it see-through under the deck); the
  bottom layer's noise is weaker (0.85 + 0.15n) so the sea's glitter doesn't show through; the outline is only
  eaten inward.
- **Landmarks:** L1 stays drawn out to 1,300 m (2,400 m for the island), so the island shows down the Cable Drop.
  The lighthouse beam (Tier 1b) came with P3a.
- **Boom stripes** on the drawbridge are geometry bands (CITY.md's cell 36 is the hedge).
- **Tier 1b already in:** the lighthouse beam, the birds and the sea lions (they came with their packages).
