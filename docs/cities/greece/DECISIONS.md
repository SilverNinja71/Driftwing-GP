# Greece (Helionisos): build decisions

Choices made while building, where CITY.md left room or had to change. Package notes are in `decisions/pN.md`; this file collects the ones that matter to the lead and owner.

## Session-level

- **How it was built.** One foundation commit (P1's first commit and P2's freeze, together), then seven package agents (P1 rest, P2–P7) in parallel, each in its own git worktree and branch (`work/greece-pN`), merged into `claude/city-greece` in CITY.md section 16's order. P8 (assembly, budget, finish) is done by the city session itself.
- **Danger stretches stay walled (lead's note, 8 December).** The old port (Helios s 700–880) and the Balcony (Helios s 2272–2412) are walled road: `barrierZones` `'none'` hides the rails but the collision walls stay. `PLANNED.sideBarriers` in `src/cities/greece/routes.ts` marks both stretches (open edge on the left, the sea side) so the lead can open them when E1 (open edges) and E2 (falls and respawns) merge with the gameplay branch. The Balcony church keeps its stone parapet (s 2296–2326) with no open edge in front of it, open or not.
- **The cup** is the Helionisos Cup (critic's C4).
- **No engine changes in Tier 1** (see `ENGINE-CHANGES.md`).

## Package decisions (summary; full notes in `decisions/pN.md`)

- **P1 ground and routes.** `pick` is real from the start (the shared float test needs rocks and shrubs). `roadGrid` uses an exact nearest-point transform instead of a chamfer (same API, ≤ 2 m error). Terrain load sped up for the lead: Helios 8.89 → 2.40 µs per triangle (2.87× → 1.12× Japan), Akropolis 9.83 → 2.60 (3.17× → 1.21×), with heights identical. Landmark kind names chosen: `church`, `church_byz`, `bell_tower`, `chapel`, `mill_tower`, `kamara`.
- **P2 look core.** The atlas is painted from bytes into a `DataTexture` (no canvas, so no text is possible). The Propylaia frame comes from the circuit's own Track at s 672. Its great stair starts 1.2 m inside the column faces so it clears the corridor on the bend. Three fallen architrave blocks, as CITY.md. Akropolis site: 30,368 / 9,214 triangles.
- **P3 sites.** Stoa floors sit on the highest ground + 0.3 m on stepped podiums (the lowest would bury their east ends). The stage ruin uses a local builder so its tall fragments stay at the ends. The viaduct's masonry stays within ±7.5 m. Counts: theatre 10.9k / 2.8k, east 6.5k / 2.1k, cape 5.0k / 1.5k, lion 119.
- **P4 villages.** 330 houses in Kato Poli and 212 in Asprochori; houses keep 13.6 m + r from glide lines (not 12.6), so the placer never drops one. A `house_cave` kind was added. Churches and chapels carry their walls 4 m below their base, so doors aren't buried. Ten `underGlide` houses on the Lion street.
- **P5 harbour and crowds.** A crowd spot may stand inside the site mask it watches (the Propylaia, the dig fence, the Balcony terrace, the theatre front). Figures stand within 8 m of the road's height.
- **P6 nature.** Birds flap by scaling on the CPU (one shared material, no shader of their own). The game's cypress, shrub and rock shapes were recovered from the retired coast city.
- **P7 sky, sea and light.** Lamps sit 6.0 m beyond the corridor (5.0 m clear on the inside of bends) and try spots further out before dropping: 114 on Helios, 98 on the circuit. Lamp thresholds are 0.21–0.35, so all are out by 6.4 h. The sea ring's crest table keeps each cell's highest point so the far islands keep their summits.

## Medal targets (P8, `scripts/time-events.ts`, GATES=1, 8 December)

| Event | Pilot | Targets (was) |
|---|---|---|
| Skala at Dawn | 80.2 s, P1, 1 glide | Zenith 78.5 s (81.0) |
| Akropolis Ring | 117.6 s, P1, no glide | Zenith 115.5 s (106.7) |
| Parthenon Sunset | 117.1 s | 146.5 / 131.5 / 122.0 / 113.5 s (133.4 / 120.0 / 111.0 / 103.5) |
| Helios Run | 80.1 s, P1, 1 glide | Zenith 78.5 s (81.0) |
| White Noon Drift | PILOT_DRIFT 0.6: 5,610; 1.0: 31,679 (Silver); 1.5: 45,172 (Gold) | kept 6,500 / 13,000 / 21,000 / 34,000 |

The pilot didn't take the Lion Leap in these runs (Japan's pilot skips its gates too), so the circuit targets are generous for a player who flies it. Gold in the drift event is reachable with steady drifting (margin 11k at drift 1.5); Parthenon Sunset's Bronze has a 29 s margin.

## M2 review fixes (city session)

- **Ground darkened in town, village, Rock and plateau.** The M2 shots showed Kato Poli's ground almost white under the noon sun, so the white houses disappeared into it and the Rock read like snow. The ground styles of CITY.md 4.3 are now a warmer, darker earth and paving (town `#b49c7c`/`#9e8664`, village `#c0b197`/`#a99a80`, rock `#a99674`/`#968262`, plateau `#aaa08a`/`#958a74`, limestone faces `#b5a281`). The whitewash now stands out against them.
- **Floodlight doubled** (0.45 → 0.9 in the material's night term): at 19.6 h the Parthenon barely showed its floodlight.
- **Fewer, paler neoclassical houses** (set beside Rome's M2 shots, which are ochre and red stucco under tiled roofs): Kato Poli's `house_neo` share is 15 % (CITY.md 25 %), and its stucco is pale (`#e8d3a4`, `#efe4d0`, `#ecc9c4`, mostly cream) instead of `#d9a560` ochre. Greece reads as whitewash and blue; Rome keeps the warm stucco.

## M2 budget (`tools/tally.mjs`, full art, 8 December; raw numbers in `tally-m2.json`)

Greece's own share = `scenery` + `props` + every `greece-*` extra, with their shadow passes.

| View | Total calls / tris | Greece's own share | Stub-art total at M1 |
|---|---|---|---|
| start-helios | 341 / 730k | 66 / 221k | 318 / 559k |
| start-akropolis | 314 / 585k | 61 / 226k | 294 / 405k |
| mid-helios | 320 / 647k | 81 / 207k | 303 / 544k |
| mid-akropolis | 243 / 568k | 92 / 252k | 231 / 403k |
| ref-japan-start | 376 / 1003k | (Japan's own 111 / 511k) | 387 / 1021k |
| ref-japan-mid | 249 / 823k | (Japan's own 87 / 341k) | 258 / 827k |

- **Gate 1 (own share).** Medium worst views: sacred-way 90 / 288k, lion-lip 79 / 302k, mid-akropolis 92 / 252k, all within 105 / 330k. Low: 49 / 133k at most (limit 70 / 200k). High: grid-sunset 155 / 481k. Calls are over the 145 limit, but on High every group, the engine's included, is counted twice (the sea ring shows 2 calls, the props 16). That looks like an extra engine pass on High, so the real per-pass share is about 78.
- **Gate 2 (totals against Japan, same run).** The start views and mid-akropolis are under Japan on calls and triangles. mid-helios is 320 calls against Japan's 249 (triangles 647k against 823k). Its stub-art total was already 303, so the excess is the field of cars and the engine's road and terrain in that view, not Greece's art (17 calls). Reported to the lead, as the brief says; the look was not trimmed for it.

## M3 (city session)

- **Window glow raised** from 1.6 to 2.2 × `#ffc47a` (CITY.md 3.1): at 19.6 h the lit windows were too faint to read at a distance.
- **Three more radio lines:** the circuit's drift zone, and wins for Skala at Dawn and Helios Run. The two `gateAhead` lines stay in `PENDING_RADIO`, because the base's plain radio keys still have no `gateAhead` (`tests/radio.test.ts`).
- **P8 specs** check the medal targets' order, the assembled cup, the radio lines, and the committed shots (at most 8 JPEGs, each at most 300 kB).
- **Every event on autopilot in the browser** (`tools/m1.mjs`, Medium, 8 December): Skala at Dawn 89.1 s (P1), Akropolis Ring 118.1 s (P1), White Noon Drift finished, Parthenon Sunset 117.7 s (inside the sunset), Helios Run 89.3 s (P3). Drive → racing in 9.6–10.3 s every time, with no page errors.
- **Lead's M2 notes.**
  - The grid at dawn: the stoa is pale marble with a grey tile roof; the houses by the Theatre Straight are whitewashed (no neoclassical fronts within 90 m); a blue-domed chapel stands ahead under the gantry at (−266, 260), with its own mask.
  - The kamara: plaster bands, a rubble plinth, worn patches, a voussoir ring with keystones and a cornice (534 → 1,294 triangles).
  - Birds: about 2.5× bigger and dark, with gulls low over the quay and swifts round the Rock.
  - The caldera wall is painted in level strata with a ragged dark rim, and the wall under Asprochori is now fine terrain (about 10k more triangles). Load cost stays at 1.12× Japan on both routes.
  - The headland still looks fairly flat from the quay, because the terrain shader keeps only 45 % of a city's rock paint. Real contrast needs R8 (`Land.rockPaint`, Tier 2).

## Stage 0 (lead's integration data, 8 December; read by later stages, ignored by today's build)

- **R1/W3, open edges behind a flag.** `OPEN_EDGES` (routes.ts, `false`) drives the Helios left edge at s 700–880, 2272–2296 and 2326–2412: `{ side: -1, kind: OPEN_EDGES ? 'none' : 'stone', open: OPEN_EDGES }`. While it's off, the edge is a walled stone parapet. The Balcony church's parapet (s 2296–2326) is never opened.
- **W4.** `fallCamera: 0.6` on the quay zone (s 700–880).
- **R5.** `lampZones` use `spacing` (was `every`) and are set on both RouteDefs; `lamps.ts` reads the same data.
- **R3.** `setPieces` on both RouteDefs. The Icarus sequence's fixed cameras are entries with `at` and `look`: the far rim (−1790, 75, −318) at s 2664 and the slot floor (−1650, 2.5, −260) at s 2858, looking up at the ring. The finish has its camera on the temple platform at s 3236. The sun-lock and sun-window cameras are computed per frame, so they aren't data.
- **R6.** `title: { side: -1, lookUp: 1.6 }`: the camera on the road's south side at the grid, looking north past the car to the theatre and the Rock.
- **R4** (`dressedSpans`) was not asked for and is left off. The viaduct's piers already stand round the engine's pillars.
