## 17. Budget and cuts

### 17.1 Draw calls on Medium, by piece (estimate)

| Piece | Draws | Notes |
|---|---|---|
| Common: terrain near and far, road, walls and gantry, six cars, sky and horizon ring, water | ≈ 93 | GAMEPLAY §9's "common" (≈ 63 with one car); Venice's flat islands may need less terrain |
| ArchBatch, and its shadow proxies | 1 + 1 | 12–20 + 1 with the chunk fallback (§6.5) |
| Skyline batch | 1 | |
| Props batch, and its shadow copy | 1 + 1 | furniture, fixed trees, oleanders |
| Movers: vaporetti, gondolas, launches, the train | 1 | |
| Wakes | 1 | off on Low |
| Trees (the one scenery kind) | 3–6 | the engine draws one instanced mesh per visible cell that has trees, plus its caster set; Venice's trees grow only in the campi, gardens, parks and islands |
| Cypresses, and their shadow | 0–2 | the mainland and the islands only |
| Barene | 0–1 | far band; off on Low |
| Atmosphere extras | 4–8 | mist, rainbow, flood film, passerelle, fireworks (2), birds, glows, streaks, beacons: never all at once |
| Pennant extra | 1 | |
| Gameplay: rings, boost flames, La Passerella, crowds | 2–4 | the contract's |
| The rest of the shadow pass (cars) | ≈ 10 | |
| **Total** | **≈ 120–135** | ≈ 135–155 with the chunk fallback |

### 17.2 The five budget views

GAMEPLAY §9 estimated them from LAYOUT 4.6's plan (heroes merged per material, boats and bridge kits as separate draws). This file puts the landmarks, fabric, bridges, quays and static boats in one batch, so the draws fall. The triangles are GAMEPLAY's estimates.

| View (Medium) | GAMEPLAY §9 | This file | Triangles |
|---|---|---|---|
| The circuit grid on the Piazzetta, 6 cars (Notte) | ≈ 162 | ≈ 130 | 320–380k |
| The Volo at u 0.5, 6 cars | ≈ 162 | ≈ 128 | 350–420k |
| R2 over the Grand Canal | ≈ 161 | ≈ 127 | 320–380k |
| The causeway at La Passerella, 6 cars | ≈ 132 | ≈ 115 | 250–300k |
| Acqua Alta in the Piazza (1 car) | ≈ 124 | ≈ 100 | 280–330k |

**Targets** (P8 measures them with the measure plan, §13.6):

| Preset | Draws | Triangles |
|---|---|---|
| Medium | ≤ 165 at all five views (the brief's cap is about 200) | ≤ 560k (the brief's cap: the baseline's 595k + 5 %, about 625k) |
| Low | ≤ 160 | ≤ 375k (the brief's Low title frame, 357k, + 5 %) |
| High | ≤ 240 | ≤ 990k (the High title frame, 902k, + 10 %) |
| Ultra | ≤ 290 | the baseline's Ultra + 10 % (the brief's table records no Ultra frame; P8 asks the lead for it) |

**Over a target,** cut in this order:
- triangles: the fabric's LOD0 distance (0.6 → 0.5 × the scenery distance), the movers' gondolas, then the campanili's LOD0;
- draws: the barene, the wakes, then the cypresses' shadow.

**Other budgets**
- **VRAM:** the two atlases, about 28 MB with mipmaps (7 MB on Low).
- **Download:** Venice adds no files: every texture is painted at load. The two ambience beds, if the lead bakes them, are the lead's (§11.8). The first frame stays under 40 MB, the build under 150 MB.
- **CPU:** the batch's culling and LOD under 0.5 ms a frame on Medium (§6.5).
- **Load:** Venice's work at load (painting the atlases, the layouts, the geometry and the batches) must keep Drive → racing under 15 s in the brief's headless Chromium. P8 reports the time at each milestone. If it's over, P4 lays out fewer fabric lots beyond 400 m.

### 17.3 Shadows

- Low 1024 / 45 m; Medium 2048 / 60 m; High 2048 / 75 m; Ultra 4096 / 90 m.
- **Casters:** the cars, the ArchBatch's proxies (§6.3), the props' shadow copy, the engine's tree casters, and the nearest cypresses (≤ 15 on Low, ≤ 28 otherwise).
- The Campanile's kilometre-long sunset shadow is outside every extent: don't fake it.

### 17.4 What each preset drops

**Low** (GAMEPLAY §9's list, with this file's pieces):
- the crowds' far rows: only the start, gate and landing crowd spots stay;
- the gondolas in the rii, the laundry, the train, the barene, the mooring boats, the wakes and the oleanders;
- the café sets, the crates and the flotilla's gondoliers; the flotilla keeps a third of its boats;
- the passerelle in the flooded Piazza (the flood film stays);
- mist 8 sheets, glows 120, streaks 24, fireworks 1,000 sparks, birds × 0.4;
- the 1024² atlas; scenery to 380 m, with the skyline beyond;
- the training ship at LOD1;
- boost flames at the particle scale (0.4); the rings without bloom.

**Low keeps** the rainbow, La Passerella (the kicker), the rings, the pylons and the pennants.

**High:** SSAO; scenery to 850 m; fireworks 4,000; streaks 96; the training ship's rigging stays.

**Ultra:** 4096 shadows over 90 m; scenery to 1,100 m; particles × 1.3; fireworks 5,000.

### 17.5 What was cut, and what would bring it back

| Cut | Why | Back with |
|---|---|---|
| the festoon over the gate | an arch's posts need a barrier, and the lip is in a `none` zone | C3, after the jam |
| the pylon vanes turning in the wind | the ArchBatch is static | a mover, after the jam |
| the canal water style | one sea plane | R8 |
| the city road tint and stone joints | the shared asphalt | R9 |
| road light pools | no `RouteDef` field | R2 |
| bells, gulls, lapping and creaks | no audio hook | R6 |
| the storm's own colours, and lightning | no `CitySky` field | R5 |
| bora and sirocco chop and sway | no weather field | R4 |
| barene as a scenery kind | no water kinds | R7 |
| the skyline's exact mist rule | no base fog density | R3 |
| replay set pieces and the title shot | no fields | R1 |
| a Venetian start gantry | no kit slot | a kit field |
| LANDMARKS E1's per-kind materials | the fabric is in the ArchBatch | not needed |
| the Campanile's sunset shadow | outside every shadow extent | not needed |

---

## 18. BUILD PACKAGES

Eight packages, each built by its own agent in its own git worktree (BUILD-BRIEF §5):

```bash
git worktree add ../wt-p3 -b work/venice-p3 <base>
ln -s "$PWD/node_modules" ../wt-p3/node_modules
```

Each package's base is named below. Finished packages merge into the city's branch, `claude/city-venice`; the city lead merges them, and nobody opens a pull request.

**How conflicts are kept small**
- Every package writes only the files listed for it (the table at the end of this section).
- The shared files are frozen early: P1's skeleton (`places.ts`, `checks.ts`, `sky.ts`, `kit.ts` and the stubs) and P2's freeze (`art/contract.ts`). After that, packages meet only through those interfaces and the one test file, where each edits its own block.
- A change to another package's file goes to its owner, or to the city lead if the owner has finished.

**Every package:**
- follows §0's hard rules and §16.1's test rules;
- merges the latest `claude/city-venice` before it hands over, then passes `npm run typecheck`, `npx vitest run` and `npm run check:world`;
- runs a headless browser only through `scripts/measure.mjs` or `scripts/playtest.mjs` (muted), and no more than one per workflow at a time, so the team never runs more than two;
- lists any departure from this file in its hand-over; P8 collects them in `DECISIONS.md`.

**Total:** about 55–70 agent-hours. The critical path is P1 → P4 or P5 → P8's timing and measuring: about 17–22 hours.

### P1: Data, land, routes and the skeleton (6–8 h)

**Base:** `claude/city-venice`.

**Owns:**
- `src/cities/venice/{index, places, region, land, ground, routes, lamps, checks, kit, sky, audio, events, radio}.ts` (`sky.ts` until the freeze, `events.ts` until P8 times it);
- the stubs below, until their owners take them;
- `src/world/humps.ts`, EC1's hook in `src/world/track.ts`, and EC2's field and its check in `roadMesh.ts`;
- the registry lines in `src/cities/index.ts` and `src/cities/art.ts` (an import and an entry each, at the end);
- `tests/cities/venice.test.ts`: the skeleton and P1's block;
- `docs/cities/venice/ENGINE-CHANGES.md`, and the design folder's copy in `docs/cities/venice/`.

**Step 1, the skeleton** (one commit, within two hours; P2 branches from it):
- **`places.ts`, complete:**
  - every §3.1 and §4.1 constant;
  - `LM`: `Record<tag, { x, z, w, d, rot?, h, water? }>` (centre, size along x and z before the yaw, height, on water), one entry per §7 and §8.1 tag after §5.2's moves. A tag with parts of different heights gets one box per part (`MW` and `MW-arcade`);
  - `OPEN_ZONES` (LAYOUT §4.2), `CLEAR` (§5.1), `GATE_DRESS` (§13.1) and `PT_CABLE` (§8.1);
  - `VOLO_LINES`: the four lip–target segments in plan, from §4.5 and §5.1:
    - Laguna (−418.1, 195.5) → (−224.1, 121.1), or (−224.1, 118.1) with `landLat −3`;
    - Ponte (−418.8, 195.4) → (−223.0, 121.1), or (−223.0, 118.1).
- **`checks.ts`, complete:**
  - `landmarkChecks(track)` (§7);
  - `CHECK_SIZES`, the sizes `kit.ts` gives the check-only kinds, and `CHECK_KINDS`, their names: every `lm-<tag>`, `fabric`, `campanile`, `pontoon`, `pt-cable`, `pylon-globo` and `board-punta`;
  - the clearance helper every package's tests use:

    ```ts
    export interface ClearItem {
      name: string; x: number; z: number; r: number; h: number;
      registered?: boolean;  // a check-world footprint: also ≥ 4 m beyond the corridor edge
      arch?: boolean;        // spans the road: no corridor rule
      underside?: number;    // overhead items: the underside's height above the road under it
    }
    // One line per §5.1 rule an item breaks, against all four VOLO_LINES and every ramp flight zone.
    export function clearFailures(track: Track, items: ClearItem[]): string[];
    export function clearItems(track: Track): ClearItem[]; // the landmarks, the AR arch and the cable
    ```

- **`sky.ts`**, verbatim (§11.1, §11.3).
- **The stubs**, with their final signatures, returning empty lists. Each also exports `clearItems(track): ClearItem[]` (everything it places), so P8's global test needs nothing else from it:
  - `fabricLayout.ts`: `fabricLots(track)`, `campanili(track)` and `fabricChecks(track)`;
  - `waterfrontLayout.ts`: `waterfrontWants(track)`, `waterfrontFixed(track)` and `WATERFRONT_SIZES`;
  - `trees.ts`: `SCENERY`, a `SceneryKit` whose `pick` returns `null`, and `CYPRESSES`;
  - `furniture.ts`: `FURNITURE_SIZES`, `furnitureWants(track)` and `furnitureFixed(track)`;
  - `raceday.ts`: `racedayFixed(track)`, and `SET_PIECES`, `PHOTO_SPOTS`, `VOLO_TUNING` and `TITLE_SHOT` with their types.
- **`kit.ts`, in its final form:**
  - `props.sizes` = `CHECK_SIZES` + `FURNITURE_SIZES` + `WATERFRONT_SIZES`;
  - `props.fixed(track)` = every module's fixed props;
  - `props.wants` = the furniture's and the waterfront's.
- **`art.ts`:** a stub `export const art: CityArt` (empty scenery geometry, an empty props group, no extras), replaced by P2's freeze.
- **The test file:** the eight blocks with `it.todo`s (§16.1).
- **The design folder** in `docs/cities/venice/` (without `gp/src/`, `node_modules` links and `.bak` files), unless the city lead has committed it.

The skeleton doesn't register the city: a registered city with no routes would fail the shared tests. Registration comes with M1.

**Step 2, to M1:**
- `region.ts`, `land.ts` and `ground.ts` (§3);
- `routes.ts` (§4), EC1 and EC2 (§2.3), `lamps.ts` (§10.5, §11.6, with its `clearItems`);
- `audio.ts` (§11.8), `events.ts` and `radio.ts` (§12, verbatim), and `index.ts`;
- the registry lines;
- `ENGINE-CHANGES.md`: EC1, EC2 and the request for the two ambience beds (§11.8).

**Acceptance**
- P1's block passes (§16.2); with Venice registered, every shared test passes unedited.
- `VOLO_LINES` matches the built gates within 0.5 m.
- `npm run check:world` passes on both routes, with the landmarks and the cable registered.
- `npx tsx scripts/map.ts venice-laguna` and `venice-ponte` show the routes, the gate and the ramps where §4 says.
- **M1:** `?test&quality=medium&maxdt=0.5&autopilot=1&event=venice-arrivo` reaches racing and the autopilot finishes. So does `event=venice-notte-dei-fuochi`, and `node scripts/playtest.mjs --quick` passes.
- `ENGINE-CHANGES.md` lists EC1, EC2 and the two beds, each with its file, its default and why.

### P2: The look core (6–8 h)

**Base:** P1's skeleton.

**Owns:** `art.ts` (from the freeze on), `art/contract.ts` and `art/core/*`; in the freeze commit only, the six module stubs and the three function stubs (§6.4).

**Step 1, the freeze** (one commit, within 90 minutes; P3, P6 and P7 branch from it). It is exactly §6.4's list:
- `art/contract.ts` as written;
- the ports `art/core/kit.ts` (with `toGeometry` and `mergeKeep`, §6.2) and `art/core/cells.ts`;
- `art.ts` with the composition;
- the six module stubs and the three function stubs.

After the freeze, §6.4 changes only by the city lead's say, in one commit that every package merges.

**Step 2:**
- the atlas painters (every cell, plus `T_RUSTIC`) and the material (§6.1);
- the ArchBatch with its LOD and culling, the shadow proxies, and the skyline batch with its haze (§6.3, §11.2);
- `veniceUniforms`;
- the multi-draw check and the chunk fallback (§6.5). A Venice-only URL flag, `?venice-chunks`, forces the fallback on for testing.

**Acceptance**
- P2's block passes (§16.2).
- After merging M1, with placeholder pieces (a box at every `LM` position, in a temporary module that is never merged), the Medium title shot draws the ArchBatch in 1 call, its proxies in 1 and the skyline in 1, read from `renderer.info`. With `?venice-chunks`, at most 20.
- R10's answer is recorded (§6.5).
- The batch's `update()` takes under 0.5 ms a frame on Medium.

### P3: Landmarks (8–10 h)

**Base:** P2's freeze. **Owns:** `art/landmarks/*`.

**Builds** every hero in §7 from LANDMARKS §4–§6, porting `lm/heroes.ts` and `lm/kits.ts`:
- the San Marco group: BT, BA, DP, the columns C1 and C2, CT, PN, PS, AR, LI with the Mint, PR, FL and LN;
- the Punta: SA, DT and DO;
- across the water: SG and GU.

Each tag is one `ArchPiece`, with its LODs, flood rows (§11.5), shadow and skyline flags, and its TV bands (§7).

**Uses:** `LM` and `CLEAR` (P1); the contract, the kit and the cells (P2).

**Acceptance**
- P3's block passes (§16.2).
- After merging M1, in the Medium grid, Volo and postcard shots: every hero stands where §7 says, the belfry stands between the columns from the grid, and the globe passes beside the flight.
- No `LM` box moves: a box that must change goes to P1, or to the city lead once P1 has finished.

### P4: Cityscape (8–10 h)

**Base:** M1. **Owns:** `fabricLayout.ts` and `art/cityscape/*`.

**Builds:**
- the secondary buildings (§8.1), with the Porta di Terra's cable (`PT_CABLE`);
- the fabric (§8.2) and the campanili (§8.3);
- the horizon fill (§8.4), as `addSkyline` pieces.

**Uses:** P1's region, routes, `LM`, `OPEN_ZONES`, `GATE_DRESS`, `PT_CABLE` and `clearFailures`; P2's contract.

**Acceptance**
- P4's block passes (§16.2).
- `npm run check:world` passes with `fabricChecks` registered.
- The causeway shot shows the skyline with the Campanile's belfry. The R2 shot shows palazzi on both banks, none over 9.5 m inside the flight zone's margin.
- Medium triangles stay within §17.2 at R2 and the Volo.

### P5: Waterfront (9–11 h)

**Base:** M1. **Owns:** `waterfrontLayout.ts` and `art/waterfront/*`.

**Builds:**
- the quay walls and their furniture (§9.1);
- the bridge dress for every `dressedSpans` entry, and the footbridges (§9.2);
- the static boats, the movers, the wakes and the train (§9.3);
- the pontoons' registration in `waterfrontFixed` (kind `pontoon`, `water: true`).

**Uses:** `quayEdges()`, `dressedSpans` and EC2 (P1); P2's contract.

**Acceptance**
- P5's block passes (§16.2), and check-world passes with the pontoons registered.
- In screenshots of R1, R2 and the causeway: no engine pillar shows inside a dressed span, R2's arch keeps 6.5 m clear, and the walls meet the road's edge with no skirt showing.
- On Medium the movers are 1 draw and the wakes 1.

### P6: Nature and street (5–6 h)

**Base:** P2's freeze. **Owns:** `trees.ts`, `furniture.ts` and `art/nature/*`.

**Builds:**
- the tree kind and its `pick` (§10.1);
- the cypresses (§10.2), the barene (§10.3) and the Piazza's stripes (§10.4);
- the far greenery;
- the furniture and the props builder, `buildProps` (§10.5);
- the lamp posts from `lampPosts(track)`, once M1 is merged.

**Uses:** the biome names (§3.3), `lampPosts(track)` and `CHECK_KINDS` (P1); P2's contract.

**Acceptance**
- P6's block passes (§16.2), and so do the shared `scenery` and `scenery-float` tests on both routes.
- On Medium the props are 1 draw (+ 1 shadow) and the trees 3–6.

### P7: Sky, weather and light (8–10 h)

**Base:** P2's freeze. **Owns:** `art/atmo/*`, and `sky.ts` from the freeze on (it changes only with tests).

**Builds:**
- the horizon ring, with the Alps and the Euganean Hills (§11.2);
- mist, birds, the rainbow, the acqua alta film and its passerelle, and the fireworks (§11.4);
- the windows' and monuments' night light, through `veniceUniforms` (§11.5);
- glows, streaks and beacons (§11.6), including the pylons' and the cable's lanterns;
- last, the optional canal overlay (§11.9).

**Uses:** `SKY` and the recipes, `lampPosts(track)`, `GATE_DRESS` and `PT_CABLE` (P1); P2's contract and `veniceUniforms`.

**Acceptance**
- P7's block passes (§16.2).
- Screenshots show Acqua Alta's flooded Piazza, the Notte fireworks, and Temporale's rainbow from lap 3's Volo.
- Every extra is off outside its hours and weather. Medium stays within §17.2 with every extra on.

### P8: Race day, timing, measuring and docs (5–7 h)

**Base:** M1.

**Owns:**
- `raceday.ts` and `art/raceday/*`;
- in `events.ts`, only `targets` and `TIME_TRIALS`;
- `docs/cities/venice/{measure-plan.json, shots/, DECISIONS.md, CHANGELOG-ENTRY.md}`.

**Builds:**
- the pylons, the boards and the pennant extra (§13.1);
- `VOLO_TUNING`, `SET_PIECES`, `PHOTO_SPOTS` and `TITLE_SHOT` (§13.2–§13.4), and the career card's land (§13.7);
- the targets, from `npx tsx scripts/time-events.ts venice-arrivo venice-acqua-alta venice-temporale venice-ultimo-raggio venice-notte-dei-fuochi` (with `GATES=1 PILOT_DRIFT=0.6`, as the script's notes say), and the pilot times in `TIME_TRIALS`;
- the measure plan, the measurements and the screenshots (§13.6);
- `DECISIONS.md` and `CHANGELOG-ENTRY.md` (§13.8);
- P8's test block, with the global `CLEAR` test (§16.2).

**Order:** the race-day pieces after M1; the timing, the measuring and the docs last, once every other package has merged.

**Acceptance**
- Every block passes on `claude/city-venice`, and so does every shared test.
- §17.2's targets are met at the measure plan's shots on Low, Medium and High, and Drive → racing stays under 15 s.
- The screenshots (at most 8) match this file (§13.6).
- `DECISIONS.md` lists every departure from this file, and `CHANGELOG-ENTRY.md` is ready for the lead.

### Who may touch what

| Path | Owner |
|---|---|
| `src/cities/venice/*.ts` (data) | P1, except: `fabricLayout.ts` P4; `waterfrontLayout.ts` P5; `trees.ts` and `furniture.ts` P6; `raceday.ts` P8; `sky.ts` P7 from the freeze; the targets in `events.ts` P8 |
| `src/cities/venice/art.ts`, `art/contract.ts`, `art/core/*` | P2 |
| `art/landmarks/*`, `art/cityscape/*`, `art/waterfront/*`, `art/nature/*`, `art/atmo/*`, `art/raceday/*` | P3, P4, P5, P6, P7, P8 |
| `src/world/humps.ts`, the EC1 and EC2 lines, the registry lines | P1 |
| `tests/cities/venice.test.ts` | each package's own block |
| `docs/cities/venice/*` | P1 (`ENGINE-CHANGES.md`, the design copy); P8 (the rest) |

---

## 19. Integration order

1. **P1's skeleton** lands on `claude/city-venice`.
2. **P2's freeze** lands on top of it.
3. **From the freeze,** four packages run at once: P1 continues to M1, P2 builds the core, and P3, P6 and P7 start. They need only the contract, `LM`, `CLEAR`, `VOLO_LINES` and the sky.
4. **M1 merges** (the land, the routes, the events, and the city registered). P4, P5 and P8 start from it. P2, P3, P6 and P7 merge it in, so they can look at their work in the game.
5. **The art packages merge as they finish,** each after merging the latest `claude/city-venice` and passing the checks. P2's core goes first, since the others' pieces draw only through it; then P3, P6 and P7; then P4 and P5.
6. **M2 (10 December), the look:**
   - The lead decides L6 (§15, row 9). If it is chosen, P1 (or the city lead, once P1 has finished) moves the Ponte di Legno, lowers every circuit `s` after 2060 by 60 and re-pins §4.5 the same day.
   - If the contract's C1 (the flare and `landLat`) and C2 (`share`) have landed, P8 writes `VOLO_TUNING` into the gate def and turns the matching `it.todo`s into tests.
7. **P8 last:** the event timing, the measurements on every preset, the screenshots and the docs.
8. **M3 (11 December, 12 December at the latest):** everything merged, every check green, §17's targets met, and P8's report sent.

**Running in parallel.** A workflow runs at most two agents at a time (BUILD-BRIEF §5), so the city runs two workflows side by side:
- **Workflow A:** P1 ‖ P2, then P4 ‖ P5 once M1 is in.
- **Workflow B,** from the freeze: P3 ‖ P7, then P6 ‖ P8.

**When the base moves.** At the start of each milestone, and whenever the lead says the base moved, the city lead merges the lead's branch into `claude/city-venice` (`git fetch origin claude/cool-knuth-tk6bhd && git merge --no-edit FETCH_HEAD`). It then re-reads `src/cities/types.ts`, `src/cities/artTypes.ts` and the shared tests for changes, and the running packages merge `claude/city-venice` in. Nobody rebases or force-pushes.

**At each milestone:**
- run BUILD-BRIEF §6's full list on `claude/city-venice`: `npm run typecheck`, `npx vitest run`, `npm run check:world`, `npm run build`, `node scripts/playtest.mjs --quick`, and the measure plan;
- push to `claude/city-venice`;
- send the lead a report of at most 12 lines (BUILD-BRIEF §7), with the Medium draw calls and triangles at the grid and mid-race.
