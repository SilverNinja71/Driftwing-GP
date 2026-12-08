## 15. Conflicts resolved

Every place where the four documents, the built engine or the brief disagreed, and what this file decided. Row 9 is the one decision left to the lead.

| # | Conflict | Decision | See |
|---|---|---|---|
| 1 | The documents placed tall buildings by "20 m from the glide line"; check-world's code needs off − r ≥ 28.6 m for anything over 10 m tall | DT moves to (−369.2, 137.6); DO shortens to z 75…132; MW's north strip drops to 9.5 m; GE is trimmed to x −270…−223; MK is capped at 9.5 m | §5.2 |
| 2 | LANDMARKS V3–V8 against LAYOUT's boxes and heights | adopted: Bonaccia's box, the palace's origin, the Libreria's 32 bays, the positions inside LAYOUT's boxes, the measured heights, and portals on both of the Basilica's flanks | §7, §8.1 |
| 3 | LAYOUT makes R1 Ponte dei Fanali a ramp, with Ring A | a hump only (GAMEPLAY L1): as a ramp it fails the contract's rules 1 and 4. Ring A goes; Ring E on the Volo replaces it | §4.2, §4.4 |
| 4 | LAYOUT's rings (`up: 5`) sat 2.8–4.4 m under the flights | the contract's `RingSite` forms (L2) | §4.2, §4.3 |
| 5 | R3's top at s 2412 turns 0.258 rad under the flight (the limit is 0.25) | the hump moves 8 m to [−668, −142], top s 2420, and the Rio di San Polo and the dressed span move with it (L3) | §3.2, §4.1, §4.3 |
| 6 | the city's first race had no kicker 150–600 m in | La Passerella, `{ s: 430, kind: 'kicker', style: 'planks' }`, race m 394 (L4) | §4.3 |
| 7 | the Volo lands on the Molo's centre line, and the AI's landings are rough | `landLat −3` (L5, with C1's flare). Every clearance is tested on both lines | §5.1, §13.2 |
| 8 | where the Punta's braking boards stand | on the inside, after the lip (L7) | §13.1 |
| 9 | **C2 refused:** rivals can't share the gate | **L6.** The Ponte di Legno moves to z 70 (`DETOUR.bridgeZ`). The Volo is then worth 9.0 s, not 11.9; the circuit becomes 2,587 m; every `s` after 2060 falls by 60 (the spans, zones, crowds, lamp zones, `SET_PIECES` and §4.5's pins); the detour keeps its 22 m radius (30 m breaks the road). The lead decides at M2. Until then P1 builds with z 40 | §2.3 |
| 10 | LAYOUT's `startWing` on Ponte Lungo | dropped (L8 Q4): the boost bar fills only by drifting | §4.3 |
| 11 | LAYOUT asked for a hump field with a `shape: 'crest'` flag | humps are an optional `RouteDef` field (EC1). The contract's `kind: 'crest'` does the launch, so no flag (L8 Q1) | §2.3 |
| 12 | LAYOUT: the gate is worth 15 s | 11.9 s, measured (L8 Q3). It stays the signature | §1 |
| 13 | LANDMARKS E1: scenery kinds with their own material and an `aStyle` attribute, for the fabric | dropped: the fabric is Venice's own layout in the ArchBatch, one geometry per style | §8.2 |
| 14 | LANDMARKS E2–E4 | E2 becomes R10; E3 and E4 become `veniceUniforms` and the lit-share table | §6.1 |
| 15 | LAYOUT 4.6's draw plan: heroes merged per material (6–8 draws), skyline 2, bridge kits 3–4, boats 3–4 | LANDMARKS V1 and V2: one atlas, the ArchBatch, the skyline batch and shadow proxies. Static boats join the ArchBatch; moving things share one BatchedMesh | §6.3, §9.3 |
| 16 | LANDMARKS §11's kit slots (`gate.dress`, `gantry.colours`, `roadEnd`) | the built `CityKit` has none: the pylons are Venice's own props, the gantry stays the shared one, the road end is the sprint's `closure`, and the barrier colours go in `kit.barriers` | §2.2, §13.1 |
| 17 | LANDMARKS §11's festoon over the road | cut: an arch's posts need a barrier in front, and the lip stands in a `none` zone | §5.2 |
| 18 | LANDMARKS §11's pylons, 2.4 + 7 m and more | shortened to 9.75 m (registered as 9.8), so the south pylon (20.6 m off the line) stays under the tall rule | §13.1 |
| 19 | LAYOUT's `fogScale` 1.2 | 1, with the density in each key (ATMOSPHERE): 1.2 fogged the 2.2 km skyline by 93–98 % at sunset | §11.1 |
| 20 | LAYOUT's tints at 18.0 and 19.0 h | folded into the shared 17.9 and 18.9 keys (ATMOSPHERE); no key is inserted | §11.1 |
| 21 | ATMOSPHERE's `CityWater` with `deep` and `roughness` | both dropped: the built type has `colour`, `wind` and `calm` only. ATMOSPHERE's fix of LAYOUT's swapped `calm` and `wind` stands | §3.4 |
| 22 | LAYOUT's `mooring` scenery kind | quay furniture, merged into the quay pieces (ATMOSPHERE: about 9 draws saved) | §9.1 |
| 23 | LAYOUT's barene in both scenery bands; ATMOSPHERE's `barena` kind | the far band only, as one extra: the built `SceneryKit` can't put a kind on water (R7) | §10.3 |
| 24 | tree density on the mainland: LAYOUT 0.45, ATMOSPHERE 0.3 in groves | ATMOSPHERE's | §3.3 |
| 25 | LAYOUT's single `tree` kind standing in for cypresses and pines | broadleaf only (ATMOSPHERE). The cypresses are fixed groups; the umbrella pines join the skyline | §10.1, §10.2 |
| 26 | the Alps as a `ridge` backdrop (LAYOUT, ATMOSPHERE) and the hills as a band in the city art (LAYOUT) | the built `BackdropDef` is a volcano only, so both go in the low horizon ring | §11.2 |
| 27 | LAYOUT's sunset sweep, about 18.6 → 19.1 | 18.55 → 19.0, before the engine's sun-to-moon light swap (ATMOSPHERE, GAMEPLAY) | §11.3 |
| 28 | E's storm key, rain 0.9, reads "Showers" on the event card | rain 0.95 at t 0.15, so it reads Storm | §11.3, §12.1 |
| 29 | F's `fog: -0.25` might break the fog | kept verbatim; P7's test proves the density stays finite and ≥ 0 | §11.3 |
| 30 | ATMOSPHERE's sound: procedural bells, gulls and water, and two baked streams | the built `CityAudio`: two places, whose baked beds the lead makes, over the synthesized beds; the procedural sounds wait for R6 | §11.8 |
| 31 | ATMOSPHERE §9.7's signs | no lettering anywhere: colour panels and simple shapes | §11.7, §14 |
| 32 | ATMOSPHERE's canal mask (R8) and LAYOUT's road tint (R9) | both cut: one water style (an optional overlay at M3) and the shared asphalt | §3.3, §3.4, §11.9 |
| 33 | the road light pools (`lampZones`) | not in the built `RouteDef`: `LAMP_ZONES` is data, and Venice's own glows and streaks light the quays | §4.2, §11.6 |
| 34 | `setPieces` and the title shot | not in the built types: `SET_PIECES` and `TITLE_SHOT` are data until R1 | §13.3 |
| 35 | ATMOSPHERE's `EventDef.extras` for the rainbow, the flood and the fireworks | not needed: the extras switch on from the hour and the weather they receive | §11.4 |
| 36 | LAYOUT 3.6's automatic respawn after a splash | not needed: the engine's safety net and `R` (GAMEPLAY) | §1 |
| 37 | the open water edges | the engine's `none` zones; C3 (an open barrier with a splash) after the jam | §2.3 |
| 38 | lamp posts as searched props | road dress from `lamps.ts`: the solver can't fit them 4 m beyond the corridor on a 10 m quay | §10.5 |
| 39 | where the quay walls' code lives (the coast's `quays.ts` was removed on 8 December) | Venice's own, adapted from the coast's code in git history | §3.5 |
| 40 | the R2 approach: the engine's fill under a raised road | Istrian abutments in the bridge dress, where the fill shows | §9.2 |
| 41 | the detailed pieces in the shadow pass | proxies only: LOD2 boxes on layer 7 | §6.3 |
| 42 | the docs' "clear ≥ 7.0" for the Arco della Sera | registered at its real 12 m (check-world needs 6.5) | §7 |
| 43 | the Porta di Terra's cable had no owner | P4 draws it, P7 lights it, `checks.ts` registers it as an arch | §8.1 |
| 44 | GAMEPLAY's Volo lip camera at (−412, 2.6, 160) would look through the north pylon | moved to (−412, 2.6, 178) | §13.3 |
| 45 | GAMEPLAY's `gateAhead`, `rampAhead` and `landPerfect` lines use groups the shared radio test doesn't list yet | `RADIO_PENDING` | §12.2 |
| 46 | the planned time trial takes each route's first non-sunset sweep (H and B), not F and D | R11 asked for; H and B accepted without it | §2.3, §12.1 |
| 47 | the career's rule that each cup runs through the day | met: a golden-hour opener, then the day in order, pinned in Venice's own test | §12.1 |
| 48 | the real buildings' names in the sources | the renames in §14 | §14 |
| 49 | GAMEPLAY's draw estimates used LAYOUT 4.6's landmark plan | re-estimated for this file's plan | §17 |

---

## 16. Tests (`tests/cities/venice.test.ts`)

### 16.1 The rules

- **One file, one block per package**, in package order. P1's skeleton creates the eight `describe` blocks with `it.todo`s. Each package edits only its own block.
- **Imports live inside each block** (`await import(...)` in its `beforeAll`). Nobody edits the file's header, and a module that isn't built yet fails only its own block.
- **The shared tests pass unedited** (BUILD-BRIEF §6). What they ask of Venice:
  - `routes.test.ts`: every event's route has a gate; each glide is 120–230 m and a real shortcut (the road round is over 1.15 × the span); the apex is at most `GLIDE.maxApex`; the kicker comes before the lip; no checkpoint or grid lies inside a shortcut;
  - `contract.test.ts`: `validateRamps` and `validateRings` return `[]` on both routes;
  - `career.test.ts`: every event is in exactly one championship; `EVENTS` follow the cups' order, so `events` lists the cup's order; every race event has rivals and every solo event none;
  - `radio.test.ts`: every key is plain or `<plain>_<scope>`, ids are unique and every speaker is known (hence `RADIO_PENDING`);
  - `postcard.test.ts`: every non-Clear label draws differently from Clear (true for any theme, `canals` and `causeway` included);
  - `cities.test.ts`: unique ids; each city's routes, events and cup kept to itself; Venice's art has `sceneryGeometry`, `buildProps` and `extras`; each route's `place` is in `places`, and the beds are within 0–1; credits, name, place and tagline aren't empty; every `CITY_RADIO` group's scope is a city, route or event id;
  - the tests that loop over every route: `scenery` (trees 4 m clear), `scenery-float` (at most 5 % of the scenery near the road hangs in the air), `terrain` (chunks meet exactly, on every preset), `roadMarks` (the poles on stone walls), `roadEnd` (the sprint's closure) and `runoff` (closed routes have none).
- **Before every milestone push,** BUILD-BRIEF §6's list: `npm run typecheck`, `npx vitest run`, `npm run check:world`, `npm run build` (check-world again, then the size checks), `node scripts/playtest.mjs --quick` and P8's measure plan. Before a package hands over: the first three (§18).
- No test makes a sound or creates an audio node.

### 16.2 What each block checks

**P1: data, land, routes and events**
- §4.5's pins: lengths, the steepest grade (≤ 10 %), the gate (lip, target, apex, span), the ramps (`nominalFlight` and the flight zones), the rings (`resolveRings`), the crest heights, and La Passerella at race m 394.
- `validateRamps` and `validateRings` return `[]`.
- EC1: a route without `humps` gets exactly the heights it had (compare a copy of a Japan route with and without an empty `humps`). Every hump top is within 3 m of its `at`.
- EC2: every bridge run (`track.bridge[i] ≠ 0`) lies inside a `dressedSpans` entry. A route without spans keeps every engine pillar.
- The land: quay height 2.0; the canal bed −2.6 at (−328, 40); the lagoon bed −3.4 at (0, 250); the mainland 3.0; `waterAt` true in the canals and the lagoon, false on the quays.
- Every `LM` box that LAYOUT's table puts on land stands on land; AS is registered `water: true`. `landmarkChecks` passes `CLEAR` on both Volo variants.
- `lampPosts`: none within 12.6 m of a glide line, inside an arch's span or on a bridge deck.
- The events:
  - five, with their ids, in cup order;
  - every race has 5 rivals; Acqua Alta and L'Ultimo Raggio have none; classes `['A', 'B', 'C', 'D']`;
  - L'Ultimo Raggio's `deadline` equals `sweep.to` (19.0), and its targets descend;
  - after the opener, no event ends before the one before it (§12.1);
  - the weather labels Clear, Low cloud, Storm, Clear and Clear;
  - the drift zones: C 1500–1830 and S 1040–1300, by name.
- Radio: every key in `RADIO` is valid by the shared test's rule; ids are unique across `RADIO` and `RADIO_PENDING`.
- Audio: each route's `place` is in `places`; the beds are §11.8's values, all within 0–1.

**P2: the look core**
- `toGeometry` and `mergeKeep` keep `uv` and `aCell`.
- The ArchBatch's instance and geometry counts match what the modules added.
- LOD: 10 % hysteresis, and at most 1/8 of the instances switch per frame.
- The shadow proxies are on layer 7 only.
- At most 72 cells.
- `litShare` is 22, 34 and 38 % at dusk, evening and night.
- The chunk fallback, forced on, gives at most 20 meshes.
- R10: `renderer.info.render.calls` for one multi-draw, recorded in the test's output (a browser fact, so the number is read in the playtest and pinned here).

**P3: landmarks**
- Every landmark's LOD0 bounding box fits its `LM` box, + 0.5 m.
- Heights within 0.5 m of §7's table.
- Triangles within + 15 % of LANDMARKS §13.1 each; the totals ≤ 34k / 8k / 4k.
- DT's globe: centre y 20.3, r 2.1.
- `addBands` received BT, C1, C2, DT, AR's piers and the Portici's piers.

**P4: cityscape**
- `fabricLayout` is deterministic, and no two lots overlap.
- Exclusions: every `LM` box + 6 m, `OPEN_ZONES`, water, gardens and parks, the corridor + 4 m, and `GATE_DRESS` + 3 m.
- The height rules (§8.2), including ≤ 9.5 m within 28.6 m + footprint of either Volo line and within 20 m of a flight zone's corridor edge.
- 2,000–2,600 lots within 650 m of the routes.
- The campanili: none within 120 m of the Campanile d'Oro; every clearance in §8.3.
- `fabricChecks` registers every lot within 40 m of a corridor, and nothing farther.
- Canal fronts stand within 0.1 m of the quay wall line.
- MW's 16 m part ends at z 88; MK is at most 9.5 m.
- The Porta di Terra cable's lowest point is ≥ 12.5 m over the road.

**P5: waterfront**
- The quay pieces follow `quayEdges()`, and nothing in them lies within 12.6 m of a glide line.
- About 471 mooring groups (± 10 %).
- One dress per `dressedSpans` entry; the shops and porticoes never stand over the asphalt; R2 keeps 6.5 m clear under its arch.
- Every boat stands on water and outside both glide bands, and so does every mover's loop.
- The pontoons and AS are registered `water: true`.
- `addBands` received a band for every bridge's arch.

**P6: nature and street**
- `pick` returns `null` in `fabric`, `quay` and water.
- The cypresses: 24, 14, 10 and 6, all on land, all ≥ 28.6 m + r from both Volo lines.
- The barene are ≥ 150 m from both roads.
- `furnitureFixed` passes `CLEAR`; no laundry line inside a flight zone below road + 16 m, or over a route.
- Lamp types by zone (§10.5).
- `buildProps` draws nothing for any kind in `CHECK_KINDS`.

**P7: sky and atmosphere**
- Every recipe's hours lie on the shared key ramp, and `SKY` has no inserted key.
- The skyline at 2.2 km is fogged ≤ 45 % at 17.9 h.
- F's fog density is finite and ≥ 0.
- E's rainbow: its top 18–26° up, its bearing within 25° of the nose at lap 3's Volo.
- D at S s 800: the sun within 1.5° of the Campanile's bearing.
- The moon at 273° in G and at 90° in N (± 3°).
- Fireworks: at most 3 large flashes a second, and each burst under its size cap.
- The counts per preset (§11.4, §11.6).
- Each extra switches on only at its hours and weather.

**P8: race day and the whole city**
- `GATE_DRESS` passes `CLEAR` on both Volo variants: on land or flagged `water: true`, ≤ 9.8 m tall, its corridor margins as §13.1.
- **The global `CLEAR` test:** on both routes, `clearFailures(track, m.clearItems(track))` is empty for every pure module that places things (`checks`, `lamps`, `fabricLayout`, `waterfrontLayout`, `trees`, `furniture` and `raceday`). That covers the landmarks, the lots and campanili, the waterfront's pieces, boats and movers' loops, the cypresses, the furniture, the gate's dress and the lamp posts, against all four `VOLO_LINES`.
- Nothing overhead inside a flight zone below road + 16 m; nothing over 10 m tall within 20 m of a flight zone's corridor edge.
- The TV bands include GAMEPLAY's five (BT, the columns, DT, AR's piers, the Porta di Terra's towers), and no `TvPlanner` camera spot lies inside a band.
- `SET_PIECES` and `PHOTO_SPOTS`: every `s` on its route, every camera spot off the road and out of every band.
- The target ladders: races [0, 0, 0, z]; the sunset event and `TIME_TRIALS` descending.
- **The Fanali hop** (headless physics, as `tests/routes.test.ts` runs `Vehicle` and `AIDriver`): a car at 62 m/s over s 136 lands before s 230, inside the walls.
- **The stops, Venice's own copies of Japan-only shared tests:** the sprint's run-off (as `tests/finishStop.test.ts`: a car crossing at 77 m/s stops on its spot, short of the road end, inside the walls); and L'Ultimo Raggio (as `tests/sunsetStop.test.ts`: with the sun setting at 0.3–0.75 of the target time, the gentle lap stays on the asphalt and clear of the walls).
- **`it.todo` until the contract lands,** then real tests:
  - the Volo landing with C1 (clean with no steer, within 3.5 m of `landLat −3`);
  - Ring B within 3.5 m on a full-left lean;
  - no dry dive on either route;
  - the crest ramps fly: R3 lands near s 2510, inside the walls;
  - rivals share the gate with C2.

---
