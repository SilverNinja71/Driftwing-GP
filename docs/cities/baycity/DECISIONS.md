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
## Plaza corner (P7c, 8 December)

- **Eased from R ~60 to R ~79** (Lantern points 386–406): one arc, centre (221.4, −526.4), from the foot
  crossing's terrace end (z −526.4, s ~2,898; the terrace y 10 at s 2,888–2,898 is untouched) to the promenade
  line at x 221.4 (z −605 from there west, as before). Heights ease 10 → 5 m over s ~2,898–3,006. The Track
  reads the corner's tightest radius as 71 m (was 57); the turntable (300, −632) is 38 m clear (was 30).
- **Lap 3,212.9 → 3,205.0 m.** R 78.6 rather than a round 80 so the sample spacing stays within 1e-5 m of the
  old one: every sample before the corner sits where it did (the reservoir ring, the coping gap and the Drop's
  kicker, rings and flight zones are unchanged).
- **Rival wall hits** (4 seeds, `TIMING.md` §2): the plaza bin goes to 0 in both fields (it was 1 and 11).
  Gannet field 0.63 → 0.40 (Japan 0.35), Albatross field 0.45 → 0.38 (Japan 0.20: what's left is all the
  reservoir gate's lip and landing, the lead's L4). The Gannet pilot no longer hits the corner (1.00 → 0).
  Clothoid or two-radius versions that kept the entry at R 45–60 did worse (0.53–0.72).
- **E3 no longer marks the plaza corner** (its radius is over 70 m): `downhillCut` now cuts 482 m, not 566.
- **Needs two lines outside P7c's files** (see the P7c report): the plaza's neon blade in `art/night.ts` sits
  on the new corner's inside edge (the `p6b` hero-sign test fails until it moves with the road), and the
  palm row `{ from: 2950, to: 3213 }` in `furniture.ts` now runs 8 m past the lap end and wraps one palm 2 m
  from a start-row palm (`to: 3205`).
- **Fabric L1 reach on Medium: 500 m** (CITY.md 12.5 triangle cut 4): Lantern mid-race at night went from 58 to
  39 draws of the city's share, the drop view from 268 k to 234 k triangles.
- **Known overage:** `row-medium` (Painted Row by day) is 262 k triangles of share against the 250 k line. Shorter
  fabric reaches (D0 100 m, D1 450 m) don't move it: it is the near detail. To fix in M3.

## M3 (8 December)

- **Engine-budget base (fb43499) merged.** The new terrain levels never coarsened a bay city chunk (the ground
  paint varies too much, and the shared LOD test needs at least one coarse chunk). Deep water (below −6 m) now
  paints one even silt colour and its bed has a slight unevenness (±0.6 m), so the open strait's chunks take
  the coarse levels. The land's look is unchanged.
- **Plaza corner:** see "Plaza corner" above (R 79 m; the lap is 3,205 m).
- **Crowds (Tier 1b):** 574 figures on Fogline and 616 on Lantern, one draw. Groups beyond 150 m draw half their
  figures (the start and finish area peaked at 440 figures otherwise).
- **Neon blades** share the hero neon's draw (night.ts draws both); Tier 1b's blades: 49 on each route.
- **M3 measure (Medium, same run as Japan, base fb43499):** every shot's city share is within CITY.md 12.3
  (worst 47 draws at the night Drop, 208 k triangles at Painted Row and the Drop). Totals: Fogline grid 268 calls /
  372 k, Lantern grid 278 / 493 k, Japan grid 261 / 750 k; mid-race Fogline 169 / 426 k, Lantern 218 / 393 k,
  Japan 130 / 554 k. Our triangles are about half Japan's, but the calls run 7–17 over at the grids: our base
  (engine) is 245 and 236 there, and the share is spread over many single draws (fog deck and sheets, neon,
  crowd, boats, glow, fabric pieces, props cells), none of which can go without losing a part of the look. The
  mid-race gap is mostly cars: our mid-race frames hold 4 rivals in view, Japan's 1 (about 15 calls each).
- **High:** hilltop-high's share is 65 draws / 364 k (target 58 / 320 k); left for the lead's call (CITY.md 12.5
  cuts would apply to High only).

## 14 December

- **The canal bridge is fixed** (review C1, by the lead's ruling that New York owns the bascule). The canal crossing
  on both routes is a plain 16 m steel plate-girder span on granite abutments: side girders rising 1.1 m above the
  road as parapets (outside the barriers), floor beams, stone end piers. No leaf hinge, no counterweight, nothing over
  the road. The dress is renamed `canal-bascule` → `canal-bridge`, and the `canal-frame` check entry is gone (the
  arch count is four, all on Fogline). The slip's bascule (`slip-bascule`, CITY.md 7.3) is unchanged. CITY.md's
  older text on the canal's leaf and frame (and LANDMARKS 5.12, LAYOUT) is superseded by this note.

## 14 December (main's handling, the review's findings)

- **Glides (routes test, gate 0 rescued).** On main's handling a glide reaches 78 m/s. Headland Gully's glide flew
  parallel to the old 7.5 % fall past its landing and was rescued; once that was flattened (s 420–510 at 2.7 %,
  then 11 % to Fogline Bend) the race showed the next problem: the car touched down on the gully loop's own road
  under the glide's last third and was respawned. `minApex: 14` (the Hollow: 12) lifts both glides clear. The
  landings can't move further into their straights: the shared test caps a glide's span at 230 m.
- **P2, the S-bends.** Opening the gully loops to R 70 can't fit the gates (300° of turning round a gully head with
  the lip and the landing 227 m apart needs 366 m of arc and a loop 240 m deep): it would mean new glides. Instead
  Fogline's AI eases 2 m/s on every corner under R 70 (`cutGrade`, ENGINE-CHANGES E3b). Rival hits a race: 0.20
  (Albatross field) and 0.05 (Gannet), against Japan's 0.05–0.15 in the same sim; the Albatross field's four are
  all at s 100, the start's squeeze at gate 1's lip.
- **P1, the run-off.** Confirmed (the Albatross field reached +286–300 of 300 m): now 640 m, stop at 560 m; the field
  stops at +486 to +530. Fogline joins the run-off and road-end test lists (finishStop's tests are Japan's alone).
- **C3:** Lamplighter's win line claims the race; the cup's blurb follows its order.
- **Stage 0 data:** `lampZones` (from LAMP_ZONES, both sides, staggered), `setPieces`, Lantern's noon `ttSweep`, gate 1
  `rivals: { gap: 3 }`. Kept: `startWing: 1`, since today a gate opens only on a full wing and gate 1 is 76 m from
  the line (without it no car glides there). Gate 1's camera look stays in `GATE_LOOK`: Amazon's test allows
  `WingGateDef.look` on its Leap alone. The bridge draws its own deck pools: when the engine reads `lampZones`, drop
  the bridge zone's or the bridge's.
- **Targets** re-timed on main's handling (TIMING.md).
- **C2:** the timing tests (p1, p2, p4a) read CPU time, best of 3 (`tests/cities/baycity/cpu.ts`).
