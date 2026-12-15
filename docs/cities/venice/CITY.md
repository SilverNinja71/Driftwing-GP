# Venice: the buildable design (CITY.md)

Two routes through an original Venice:
- **Laguna d'Oro** (`venice-laguna`): a 2,647 m circuit round San Marco and Dorsoduro;
- **Ponte Lungo** (`venice-ponte`): a sprint over the lagoon causeway into the city, 3,406 m raced.

Both end with **Il Volo della Dogana**, a wing gate that flies from the Zattere across the Punta's tip and the canal mouth, and lands on the Molo.

This file merges LAYOUT.md, LANDMARKS.md, ATMOSPHERE.md and GAMEPLAY.md into one design that a team can build. It settles every conflict between them, keeps their measured numbers, and cuts what doesn't fit the frame budget. It ends with the build packages and the order they merge in.

**Critic's pass (8 December).** An adversarial review rebuilt both routes in the current engine and checked every engine claim against the code. It changed: the sprint's road under R3, which threw cars into Rio Foscari (§4.3, §4.4); the terrain's `fine` rule, which tripled the terrain (§3.2); the quay edges (§3.5); the draw plan, now merged cells on every browser instead of `BatchedMesh` (§6.3, §6.5); the budget, now Venice's own share over a measured base (§17); the scope, from about 7–9 agent-days to about 2.1 with a Tier 2 list (§18); and one name (§14). Section 20 lists every change and the open risks. Where this pass contradicts older text, this pass wins.

---

## 0. Read me first

**Authority**
- A value in this file wins.
- "Adopted" means: build that source section exactly as written, with only the changes this file lists.
- Anything in a source document that this file contradicts is void. Section 15 lists every conflict and how it was settled.
- `docs/cities/BUILD-BRIEF.md` wins over this file, except on how Venice looks and plays.

**Paths.** The design folder `docs/cities/venice/` becomes `docs/cities/venice/` in the repo. Every path below is relative to it.

**Sources you will open:**
- `LAYOUT.md`: routes, terrain, canals, bridges, the placement table (§4.1), zones and sight lines.
- `LANDMARKS.md`: every building, the atlas, the material, LOD and triangle counts.
- `ATMOSPHERE.md`: ground paint, trees, water, sky keys, weather, particles, night light, sound.
- `GAMEPLAY.md`: the cup, the flight line, ramps, rings, crowds, cameras, AI, the performance plan, radio, tests.
- In the repo: `docs/cities/FRAMEWORK.md` §1 (framework rules), `src/world/placements.ts` (the gameplay contract: `RampSite`, `RingSite`, `CrowdSite`, `validateRamps`, `validateRings`, `rampFlightZones`, `nominalFlight`), and `docs/cities/madrid/CITY.md` (a sibling city built to the same brief).

**Prototypes you may port.** They are verified; port them rather than rewrite them.

| Prototype | Port to |
|---|---|
| `sim/veniceRegion.ts` (height model, canals, islands) | `src/cities/venice/region.ts`, with the §3.2 edit |
| `sim/vroutes.ts` (both routes) | `routes.ts`, with the §4 edits |
| `sim/track.ts` lines 66–82 (`HumpDef`, `humpParts`, `humpProfile`) and lines 383–387 (the hook) | engine change EC1 (§2.3) |
| `lm/kit.ts`, `lm/cells.ts` | `art/core/` (P2) |
| `lm/heroes.ts`, `lm/kits.ts` (recipes) | `art/landmarks/` (P3) and `art/cityscape/` (P4) |
| `atmo/tints.ts` (`VENICE_KEYS`) | `sky.ts` (the full rows) |
| `gp/final-check.ts` | the model for P1's placement tests |

The pinned numbers in §4.5 were measured with `gp/final-check.ts` against an older engine copy. The critic re-measured them against the current `src/world/track.ts` (with EC1's hook) and `src/world/placements.ts` (`critic/check.ts`); the circuit's are unchanged, the sprint's follow §4.3's straightening.

**Hard rules (BUILD-BRIEF §3–4)**

*Where you may write:*
- `src/cities/venice/**`;
- `tests/cities/venice.test.ts` (the only test file);
- `docs/cities/venice/**`;
- one appended line each in `src/cities/index.ts` and `src/cities/art.ts`.

*Engine changes:*
- Only EC1 and EC2 (§2.3), each a new file or a new optional field whose default changes nothing for other cities.
- Record both in `docs/cities/venice/ENGINE-CHANGES.md`.
- Never touch `physics.ts`, `race.ts`, `ai.ts`, `gameplay.ts`, `rivalPace.ts`, `fairPlay.ts`, `career.ts`, `crowd.ts`, or the internals of `placements.ts`.

*Content:*
- Everything is procedural geometry and canvas textures: no downloaded models or images, and no network or AI calls at run time.
- No test makes a sound. Browser runs use headless Chromium only, with `--mute-audio`.
- Every built thing has an invented name (§14). No lettering on any sign, banner or screen. No brand, logo, crest or real car make.

**Milestones (BUILD-BRIEF §5)**
- **M1, drivable:** `?test&quality=medium&maxdt=0.5&autopilot=1&event=venice-arrivo` reaches racing and the autopilot finishes.
- **M2, the look:** by 10 December.
- **M3, finished:** by 11 December, 12 December at the latest.

---

## 1. Venice in one page

**The city**
- A flat city of quays 2.0 m above the water, cut by canals, with the lagoon all round.
- The Alps stand 100 km north, low on the horizon.
- The look is warm Istrian white, brick and plaster under a humid, pearly sky.
- Cars drive the quays (*fondamente*), the campi and the hump-backed stone bridges. They never drive on water: the engine keeps a wall at the corridor edge everywhere except at the gate's gaps, `none` zones included (they only drop the barrier mesh), so only an airborne car can reach the water, and the engine's safety net respawns it.

**Laguna d'Oro (circuit, 2,647 m).** The grid is on the Molo, facing east, with the Piazzetta's two columns on the left. The lap runs:
1. east along the Riva over R1, the Ponte dei Fanali hump;
2. north up the Fondamenta dei Greci;
3. west along San Lorenzo, past the Basilica's lions;
4. through the Piazza into the sunset, under the Arco della Sera;
5. over **R2, the Ponte Grande** (a crest ramp, s 1261);
6. the long left of Campo dei Remi (the drift zone);
7. south over Rio Foscari, then east along the Zattere;
8. **the Volo**, across the Punta's tip onto the Molo.

Riders who refuse the gate take the detour round the Punta and over the timber Ponte di Legno.

**Ponte Lungo (sprint, 3,406 m raced).** The run:
1. a mainland grid by a villa;
2. **La Passerella**, a timber kicker on the causeway (s 430);
3. 830 m across the lagoon on a brick arcade;
4. in through the Porta di Terra (the drift zone);
5. along the Grand Canal's Riva del Vin;
6. south through Campo San Polo over **R3, the Ponte delle Sfide** (s 2420);
7. the Zattere;
8. the Volo to the finish on the Molo, then a run-off between the columns.

**The signature: Il Volo della Dogana** (wing gate 0 on both routes)
- Span 208 m, apex 8.0 m, minimum speed 24 m/s. It is worth 11.3–11.9 s against the detour (the A-class autopilot in the current engine).
- The flight passes about 30 m from a gilded globe on its tower, frames the Campanile d'Oro through Ring B, and lands on the Molo in front of the crowd.

**The career: Coppa della Laguna** (`venice-cup`), five events over one day:

| Event | When | Recipe |
|---|---|---|
| Arrivo | golden sprint, 17.6–18.6 h | B |
| Acqua Alta | drift in a flooded Piazza, 10.0–10.6 h | H |
| Temporale | storm clearing to a rainbow, 16.4–17.8 h | E |
| L'Ultimo Raggio | sunset race against the clock, 18.55–19.0 h | A |
| Notte dei Fuochi | fireworks finale, 21.6–22.4 h | N |

There are also two time trials in the starter car, meant for recipes F (the circuit) and D (the sprint). They need R11 (§2.3); without it they run in H and B.

---

## 2. Framework fit

### 2.1 Files and owners

All paths are under `src/cities/venice/` unless noted. "Pure" files import no three.js at run time (`import type` is fine), so Node scripts and Vitest can load them.

| File | Pure | Holds | Package |
|---|---|---|---|
| `index.ts` | yes | the `CityDef` `venice` | P1 |
| `places.ts` | yes | every constant two or more packages share: `MOLO_Z`, `ZATTERE_Z`, `DETOUR`, `HUMPS`, `LM` (every landmark and secondary-building box, §7 and §8.1, after §5.2's moves; its shape is in §18, P1), `OPEN_ZONES`, `CLEAR` (§5.1's numbers), `VOLO_LINES` (the Volo's lip–target segments, both `landLat` variants), `GATE_DRESS` (§13.1), `PT_CABLE` (§8.1), `GOLD`/`STONE` palette roles | P1 |
| `region.ts` | yes | port of `sim/veniceRegion.ts`: canals, land polygons, `naturalHeight`, `isWater`, `inCanal` | P1 |
| `land.ts`, `ground.ts` | yes | the `Land`: height, biome, trees, noise, `seaLevel: 0`, waters, `waterAt`, `fine` (always false, §3.2), `ground` (ATMOSPHERE §2.1–2.2) | P1 |
| `routes.ts` | yes | both `RouteDef`s, `ROUTES`, `ROUTE_ORDER`, `LAMP_ZONES` | P1 |
| `lamps.ts` | yes | `lampPosts(track)`: every road lamp's base and head, from `LAMP_ZONES` and §11.6's rules; `clearItems(track)` | P1 |
| `checks.ts` | yes | `landmarkChecks(track)`: check-only `FixedProp`s for every `LM` box (kind `lm-<tag>`; AR and the Porta di Terra cable as arches, §7 and §8.1), and `CHECK_KINDS` with their `CHECK_SIZES`, complete from the skeleton on: every `lm-<tag>`, `fabric`, `campanile`, `pontoon`, `pt-cable`, `pylon-globo` and `board-punta`; `ClearItem`, `clearFailures(track, items)` and `clearItems(track)` (§18, P1) | P1 |
| `kit.ts` | yes | the `CityKit`: `barriers` (§2.2), and the scenery and props composed from `trees.ts`, `checks.ts`, `fabricLayout.ts`, `waterfrontLayout.ts`, `furniture.ts` and `raceday.ts`. `props.sizes` lists every kind, check-only ones included | P1 (final form, importing stubs) |
| `sky.ts` | yes | `SKY`, `VENICE_LAMP`, `VENICE_ALPENGLOW`, `VENICE_STORM`, the recipes `A`–`H` and `N` (§11.3) | P1 (verbatim, in the skeleton); then P7's from the freeze (changes only with tests) |
| `audio.ts` | yes | the `CityAudio` | P1 |
| `events.ts`, `radio.ts` | yes | the cup and its five events; `TIME_TRIALS` (data for the lead, §12.1); `RADIO` and `RADIO_PENDING` (§12.2) | P1 (verbatim) → P8 (targets) |
| `fabricLayout.ts` | yes | `fabricLots(track)` (§8.2), `campanili(track)` (§8.3), `fabricChecks(track)` and `clearItems(track)` | P4 |
| `waterfrontLayout.ts` | yes | quay lines, mooring groups, boat berths, the bridge list; `waterfrontWants(track)`, `waterfrontFixed(track)` (the pontoons), `WATERFRONT_SIZES` and `clearItems(track)` | P5 |
| `trees.ts`, `furniture.ts` | yes | `SCENERY`, the `SceneryKit` (the `tree` kind and its `pick`), and `CYPRESSES` (§10.2); street and campo props: `FURNITURE_SIZES`, `furnitureWants`, `furnitureFixed`; each file with its `clearItems(track)` | P6 |
| `raceday.ts` | yes | `racedayFixed(track)`: the gate's pylons and the Punta's boards as check-only `FixedProp`s (§13.1); `SET_PIECES`, `PHOTO_SPOTS`, `VOLO_TUNING`, `TITLE_SHOT`; `clearItems(track)` | P8 |
| `art.ts` | no | the `CityArt`: runs every art module, then finalizes the batches | P1 (stub) → P2 (final) |
| `art/contract.ts` | type-only | the frozen art API (§6.4) | P2 (first commit) |
| `art/core/*` | no | atlas, cells, material, kit primitives, `ArchBatch` (merged cells, §6.3), skyline sectors, shadow proxies, the per-cell LOD switch, merge helper, `veniceUniforms` | P2 |
| `art/landmarks/*` | no | the heroes (§7) | P3 |
| `art/cityscape/*` | no | secondary buildings, fabric pieces, campanili, the mainland set, the skyline silhouettes (§8) | P4 |
| `art/waterfront/*` | no | quay walls and furniture, bridges, boats, wakes, pontoons, the train (§9) | P5 |
| `art/nature/*` | no | tree shapes and colours, cypresses, barene, oleanders, Piazza stripes, far greenery, `buildProps` (§10) | P6 |
| `art/atmo/*` | no | horizon ring, haze, mist, birds, rainbow, flood film, fireworks, glows, streaks, beacons, windows (§11) | P7 |
| `art/raceday/*` | no | the pylons and boards (`ArchPiece`s), the pennant extra (§13.1) and the career card's land (`postcard.ts`, §13.7) | P8 |
| `src/world/humps.ts` | yes | EC1 (§2.3) | P1 |
| `tests/cities/venice.test.ts` | | one `describe` block per package (§16) | each package edits only its own block |

**Ids**
- Routes, events, the cup and radio lines start with `venice-`; the radio scope suffix is `_venice`.
- Prop and piece kinds are plain (`lamp-ferale`, `pylon-globo`), because kits are per city.

### 2.2 The built API Venice uses (no change needed)

**The `CityDef`** (as built in `src/cities/types.ts`):

| Field | Value |
|---|---|
| `id` | `'venice'` |
| `name` | `'Venice'` |
| `place` | `'Venice'` |
| `tagline` | `'Hump the bridges, fly the Bacino, beat the sunset home'` |
| `land` | §3 |
| `routes` | §4 |
| `routeOrder` | `['venice-laguna', 'venice-ponte']` |
| `events` | §12 |
| `championships` | `[venice-cup]` |
| `firstEvent` | `'venice-arrivo'` |
| `radio` | `RADIO` |
| `sky` | `SKY` = `{ fogScale: 1, keys }` |
| `water` | `{ colour: '#3f6f6a', wind: 0.42, calm: 0.1 }` |
| `backdrop` | none (§11.2) |
| `kit` | §2.1; `barriers` below; no `snowPoles`; `props.brands` empty |
| `audio` | §11.8 |
| `credits` | `[['Venice', 'Lagoon, canals, bridges and palazzi generated from the route data']]` |

**`kit.barriers`** (LANDMARKS §11; which road gets which kind is the routes' own `barrierZones`):
- `stone: { colour: '#e7e0d0', cap: '#cfc6b2' }`: Istrian, on the causeway, the quays and the bridges;
- `wood: { colour: '#6b4a2e' }`: the detour over the Ponte di Legno (C 2060–2420, S 2990–3350);
- `concrete: { colour: '#b9b2a5' }`: the mainland start (S 0–200).

The kit has no gate, gantry or road-end slots, so LANDMARKS §11's gate dress becomes Venice's own props (§13.1), the start gantry stays the shared one, and the road end is the sprint's `closure` (§4.3).

The registry line **appends** `venice` at the end of `CITIES`, as the brief asks; the lead sets the final career order. The game's `FIRST_EVENT` (`CITIES[0].firstEvent`) does not change.

**The world API:**
- **`PropKit.fixed(track)`:** exact props that `scripts/check-world.ts` holds to its rules. Venice draws landmarks, fabric and bridges in its own batches, so their fixed props are **check-only**: `buildProps` draws nothing for kinds in `CHECK_KINDS`. They still keep searched props off the buildings and give the TV planner its blockers.
- **`CityArt.extras(track, ctx)`:** returns `CityExtra`s with `update(time, atm, camera)`, `setShadows`, `dispose` and `bands`.
- **The engine helpers:**
  - `Water` (`render/water.ts`);
  - `SCENERY_SHADOW_LAYER` (7);
  - `sunDirection` and `cityKeys` (`render/tod.ts`);
  - `glideShape` and `Track` (`world/track.ts`);
  - `GLIDE_HALF_WIDTH` 8.6 and `SCENERY_CLEARANCE` 4 (`world/sceneryLayout.ts`).
- **Water needs no engine change.** `Track.sample` reports terrain under 0 as `surface: 'water'` at y 0, and the world draws its sea plane at `land.seaLevel`. Venice sets `seaLevel: 0`; canal beds (−2.6) and the lagoon bed (−3.4) lie under it. The plane is drawn at opacity 0.9 (`render/water.ts`), so a bed tints the water only slightly: canals read as canals from their walls, paline, boats and shade (§3.4).

**check-world's real thresholds** (read from `scripts/check-world.ts`; plan to these, not to the docs' "20 m"):

| Rule | Threshold |
|---|---|
| (a) every registered footprint | ≥ 4 m beyond the corridor edge (road + 2.6 m shoulder, so 9.6 m from the centre line), and ≥ 4 m beyond the glide band: **off − r ≥ 12.6 m from a glide line**, where the distance is to the lip–target segment, ends included |
| (b) props over 10 m tall (not arches) | **off − r ≥ 28.6 m from the glide line**. The script's comment says "20 m from the glide lines"; the code measures 20 m beyond the 8.6 m band, plus the 4 m clearance |
| (c) arch posts | ≥ 2.5 m beyond the wall line, with a barrier other than `none` in front, and ≥ 8.6 m from a glide line |
| (d) arch beam | ≥ 6.5 m above the highest road sample under it, and ≥ 4 m above any glide under it |
| (e) `underGlide` props in the band | top ≥ 10 m under the line |
| (f) water | nothing on water (terrain under sea level) unless `water: true` |

**The contract's own rule** (GAMEPLAY §12; check-world doesn't run it yet, Venice's test does):
- overhead items stay out of every `rampFlightZones` span, or have their underside at road + 16 m or higher;
- registered buildings over 10 m tall keep 20 m in plan from the corridor edge along each flight zone's road span.

### 2.3 Engine changes Venice makes, and requests with fallbacks

**Venice's two engine changes (P1).** Both are optional fields whose absence changes nothing, and both go in `ENGINE-CHANGES.md`.

- **EC1, humped bridges.**
  - New file `src/world/humps.ts`: `HumpDef`, `humpParts` and `humpProfile`, copied from `sim/track.ts` lines 66–82.
  - Add `humps?: HumpDef[]` to `RouteDef`.
  - Add the loop from `sim/track.ts` lines 383–387 in `Track.computeHeights`, after the grade-limit passes and before the bridge flags.
  - With no humps the heights are unchanged.
  - *If the lead refuses it:* pin each crest with a route point's `y` (the crests are R2 7.5, R3 4.1, the Fanali 4.0, the Legno 3.5 and the Trovaso 2.9) and re-run `validateRamps`. R2 and R3 must still pass. The Fanali hop gets milder (accepted).
- **EC2, dressed spans.**
  - Add `dressedSpans?: { from: number; to: number; dress: string }[]` to `RouteDef`, the exact shape planned in FRAMEWORK §1.3.
  - `roadMesh.ts` skips its bridge pillars inside those spans; with no spans, nothing changes.
  - If the lead lands the framework's own field first, use it and drop this one.
  - *Fallback:* the causeway arcade puts a pier on every engine pillar, every third arcade bay, wider than the 1.6 m pillar. The arch bridges hide their pillars inside the arch shell.

**Requests to the gameplay contract** (owner A). Venice never edits gameplay files.

| # | Request | Venice uses it for | Without it |
|---|---|---|---|
| C1 | a landing flare for gate flights (`FLIGHT.flare` 1.0, on gates only), and `WingGateDef.landLat?` (+ = right) | clean Volo landings: no steer 20.8° rough → 11.6° clean; Venice sets `landLat: -3` | rough AI landings, and a clean landing only for a player who leans; the flare must not ship without `landLat` |
| C2 | `playerBlocks` false while the player glides, and `WingGateDef.share?` (rivals assigned from 40 m, no `RIVAL_GATE_GAP`) | rivals following the player over the Volo (P2 0.57 s behind on the sprint) | decision L6 at M2 (§15, row 9) |
| C3 | (after the jam) a per-side `'open'` barrier with a splash and respawn | the Zattere's and the Riva's water side | the engine's `none` zones and its safety net |

`raceday.ts` exports `VOLO_TUNING = { landLat: -3, share: true, flare: 1 }`. P8 writes `landLat` and `share` into the gate def only once the contract has the fields; the type-checker enforces this.

**Requests to the lead (Tier 2: none is needed, in value order).** Each is a new optional field. Venice builds and passes without any of them.

| # | Request | Venice uses it for | Without it (the shipping plan) |
|---|---|---|---|
| R1 | the planned `RouteDef.setPieces` (+ `at`) and `CityDef.title` | replay set pieces and the title shot | `SET_PIECES` and `TITLE_SHOT` exported as data, unused |
| R2 | the planned `RouteDef.lampZones` (road light pools) | warm pools on the Molo, the causeway and the Piazza | `LAMP_ZONES` as data; Venice's own lamps, glows and water streaks (§11.6) |
| R3 | `Atmosphere.fogBase` (density before the weather multiply) | the skyline's mist rule (ATMOSPHERE §5.4) | the skyline haze uses 0.5 × total density |
| R4 | `WeatherKey.wind?` | bora (F) and sirocco (H) chop and sway | `cloud: 0.25` |
| R5 | `CitySky.storm?` and lightning `flash` (Madrid's E5) | Temporale | the shared storm colours; `VENICE_STORM` exported for later |
| R6 | `CityAudio.extra?` (Madrid's E7) | bells, gulls, lapping water | the two places' beds (§11.8) |
| R7 | `SceneryKit.water?` | barene as scenery | the barene extra (§10.3) |
| R8 | `CityWater.canal?` plus a mask | glassy, darker canals | one water style; an optional overlay mesh (§3.4) |
| R9 | a city road tint and stone-joint paving | `#5d5a55` streets | the shared asphalt |
| R10 | answered by the critic, no request: three r187 counts one multi-draw as one call, but a browser without `WEBGL_multi_draw` draws a `BatchedMesh` one call per instance | the budget numbers | Tier 1 uses merged cells only (§6.3, §6.5) |
| R11 | a time-trial sweep per route, for the planned time trial (`ttEvent(routeId)` in the contract's docs takes the route's first non-sunset event's sweep) | the bora noon (F) on the circuit and the dawn mist (D) on the sprint | the default: H (Acqua Alta's sky) on the circuit and B (Arrivo's) on the sprint; `TIME_TRIALS` stays data |

---
## 3. Ground, terrain and water (P1)

### 3.1 Constants (`places.ts`, from `sim/veniceRegion.ts`)

| Name | Value | Meaning |
|---|---|---|
| `WATER_Y` | 0 | the sea plane (canals and lagoon) |
| `QUAY_Y` | 2.0 | every quay, campo and fondamenta |
| mainland | 3.0 | the mainland polygon |
| `CANAL_BED` | −2.6 | canal beds |
| `LAGOON_BED` | −3.4 | the lagoon floor |
| route `minY` | 2.3 | |
| route `bridgeAbove` | 4.5 | so every canal crossing and the whole causeway are bridges |
| `seaLevel` | 0 | |

Axes: +x east, +z **south** (towards the open lagoon), y up.

### 3.2 The height function

Port `sim/veniceRegion.ts` with the two edits below:
- `GRAND` and `RII`;
- the land polygons `CITY`, `GIUDECCA`, `SAN_GIORGIO`, `LIDO`, `MAINLAND` and `ISLETS`;
- `canalDepth`, `isWater`, `inCanal` and `naturalHeight`.

**Edit 1 (GAMEPLAY L3, and the critic's straightening in §4.3).** The Rio di San Polo's last three points become `[-560, -152, 6]`, `[-700, -142, 6]` and `[-820, -132, 6]`. The rio then crosses the straightened sprint at about (−656, −145), under R3's hump top (−656, −141).

**Edit 2 (the critic).** `naturalHeight` returns `CANAL_BED` (−2.6) where `inCanal(x, z)` finds a canal, and `LAGOON_BED` (−3.4) on other water. The prototype returned −3.4 on all water, against §3.1 and P1's land test. No bridge flag and no §4.5 number changes with it (checked).

`land.ts` wraps the region as the framework's `Land`:
- `height = naturalHeight`;
- `waterAt(x, z) = isWater(x, z) ? 0 : null` (the built type is `number | null`: the water's surface, here the sea plane);
- `waters: []` (the sea plane is the only water body);
- `fine(x0, z0, x1, z1)` (the built signature takes a chunk's rectangle): **always `false`**. A fine rule near every quay would put 174 of the circuit's near chunks and 216 of the sprint's on the 44-segment grid and triple the terrain: on Medium 132k → 411k triangles in the circuit's near ring and 231k → 557k in the sprint's (the engine's own chunk rules, `critic/terr.ts`). A 3.9 m grid still can't draw a vertical wall; the walls are P5's geometry (§3.5).

### 3.3 Biomes, trees and ground paint (ATMOSPHERE §2.1–2.2 and §3.2, adopted)

**Biomes** (`land.biome`):

| Biome | Where |
|---|---|
| `fabric` | built-up blocks |
| `quay` | within 6 m of water |
| `campo` | LAYOUT §4.2's open zones and campi |
| `garden` | the Giudecca's back strip (z > 468); the Giardini di Castello (x 700…950, z 20…125); Sant'Elena (x 950…1040, z −60…60); the Giardini del Molo (§14) |
| `park` | the villa's grounds |
| `mainland` | the mainland polygon |
| `lido` | the Lido |
| `islet` | the lagoon islets |
| `canal` | canal water |
| `lagoon` | water outside the canals |

**Tree density** (`land.trees`):
- park 0.18;
- mainland 0.3 in groves and 0.03 elsewhere;
- the rest as ATMOSPHERE §3.2's `pick` table;
- `fabric`, `quay` and water are 0.

**Ground paint** (`ground.ts`): ATMOSPHERE §2.1's palette and §2.2's styles, converted from sRGB to linear in `out`.
- Trachyte paving on every paved biome.
- Istrian stone within 1.2 m of water.
- Gravel in the villa and the gardens.
- The 0.5 m Piazza stripes are **not** ground paint: they are a decal mesh (P6, §10.4).
- The road keeps the shared asphalt (R9 is cut).

### 3.4 Water

- `CityWater = { colour: '#3f6f6a', wind: 0.42, calm: 0.1 }` (ATMOSPHERE §4.1). Its `roughness` is dropped: the built type has no such field.
- **No canal water mesh.** A second plane at y 0 would z-fight. The beds are still painted (canal `#1e2a24`, deep green-black silt; lagoon `#3c4a3a`, milky green), but the sea plane's opacity is 0.9, so they move the water's colour only a little. Canals read as canals from the quay walls, the paline, the moored boats and the shade between the palazzi. If M2's screenshots show canal and lagoon as one flat sheet, P7 brings the overlay below forward from Tier 2.
- **Optional at M3 only** (P7): a canal overlay at y +0.03, colour `#2d5249`, ripple 0.035. It is one draw, and only on Medium and up, if Venice's share stays within §17.2 after it.
- Wakes, the acqua alta film and lamp streaks are P5's and P7's extras (§9.3, §11.4, §11.6).

### 3.5 The quay walls (P5's geometry, P1's data)

- `region.ts` exports `quayEdges()`: polylines along every land–water boundary within 720 m of either route, with the water side marked.
- P5 draws the walls from them, adapting the coast's quay code (removed on 8 December; read it with `git show 1078ba7:src/cities/solmara/quays.ts`): vertical walls from the bed up to `QUAY_Y`, with ATMOSPHERE §2.3's bands (tide zone `#3e3a30` 0–0.9 m, algae, salt-bloom line `#d9d4c4` at 1.0 m, Istrian coping).
- **Where the road runs along the water** (the Riva, the Molo, the Zattere, the Riva del Vin), the engine's fill sets the ground, not the polygon: the region's water starts 10 m from the centre line, but `track.terrainHeight` stays above 0 out to about 13 m (fills fade over `min(3 + diff·0.3, 16)` m; measured at C 60, C 200, C 1980, S 1500 and S 2900). There the wall's face stands where `track.terrainHeight` first drops below 0, plus 0.3 m, and the coping and paving run back to the corridor edge, so no earth slope shows in front of a wall. Elsewhere the face follows the polygon edge.
- **The terrain's own step** from quay to bed spans one grid cell (5–8 m near the road). `ground()` paints every vertex below 1.0 m in the tide-zone stone `#3e3a30`, so a sliver of that slope in front of a wall reads as the wall's wet foot.
- The walls are solid blocks from y −4.5 to the coping, with a 6.5 m paving strip on the land side, as the coast's `quays.ts` built them. The road's edge skirt stays behind the face.

---

## 4. Routes and placements (P1)

### 4.1 The shared pieces (port `sim/vroutes.ts`)

- `MOLO_Z = 121`, `ZATTERE_Z = 190`, `DETOUR = { west: -386, east: -270, bridgeZ: 40, r: 22 }`.
- `doganaDetour()` returns the detour's points and the gate `{ launch: [-418, 190], land: [-224, 121] }` (default `minSpeed`: 24).
- `HUMPS` (EC1):

| Hump | `at` | rise | grade | crest | sag | Routes |
|---|---|---|---|---|---|---|
| `fanali` (R1 Ponte dei Fanali, the Rio di Palazzo on the Riva) | [147, 121] | 1.7 | 0.10 | 24 | 40 | C |
| `grande` (R2 Ponte Grande) | [−328, −70] | 5.2 | 0.10 | 34 | 60 | C |
| `legno` (Ponte di Legno, the detour) | [−328, 40] | 1.2 | 0.05 | 200 | 120 | C, S |
| `trovaso` (Ponte di San Trovaso, the Zattere) | [−546, 190] | 0.6 | 0.05 | 120 | 80 | C, S |
| `sfide` (R3 Ponte delle Sfide, the Rio di San Polo) | **[−656, −142]** (L3 and the critic's straightening; it was [−668, −150]) | 1.8 | 0.10 | 22 | 40 | S |

### 4.2 Laguna d'Oro (`venice-laguna`)

**Port `laguna()` unchanged**, except for the fields below.

**Kept as written:** `id`, `city 'venice'`, `name "Laguna d'Oro"`, `area 'Venice: San Marco and Dorsoduro'`, `theme 'canals'`, `closed: true`, `points`, `width 14`, `barrier 'stone'`, `minY 2.3`, `bridgeAbove 4.5`, `wingGates [gate]`, `checkpointSpacing 300`, `humps [fanali, grande, legno, trovaso]`, `barrierZones` (six zones; the `none` zones 165–320 and 1850–2010 are the open water edges at the Riva and the gate's run-up), `driftZones [{ from: 1500, to: 1830, name: 'Campo dei Remi and the Zattere turn' }]`.

**Changed:**
- **`ramps`:** `[{ s: 1261, kind: 'crest', flight: 80, style: 'stone' }]`. R1 is not a ramp (GAMEPLAY L1); it stays a hump.
- **`rings`:** `[{ gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }, { s: 1291 }]`. These are rings E, B and C.
- **`crowds`:** `[{ s: 0, side: -1, size: 1.5 }, { s: 10, side: 1, size: 0.8 }, { s: 1261, side: 0 }, { s: 1531, side: 1, size: 0.8 }, { s: 2000, side: 1, size: 1.2 }, { s: 2030, side: -1 }, { s: 2413, side: -1, size: 1.2 }]`.
- **`dressedSpans`** (EC2), as in the prototype:
  - `{ 128–148, 'venice-stone-arch' }`, `{ 768–788, stone-arch }`, `{ 1233–1301, 'venice-ponte-grande' }`, `{ 1621–1641, stone-arch }`, `{ 1887–1907, stone-arch }`, `{ 2213–2281, 'venice-timber-bridge' }`.
  - P1's test (§16) proves that every bridge run (`track.bridge[i] ≠ 0`) lies inside a span. Fix the spans from the built track if any run sticks out.
- **`setPieces` and `lampZones` move out of the `RouteDef`.** Built `RouteDef` has neither field. `lampZones` go to `LAMP_ZONES['venice-laguna']` in `routes.ts`, verbatim: `[{ from: 0, to: 320, spacing: 24, side: 1 }, { from: 998, to: 1240, spacing: 30, side: 0 }, { from: 1850, to: 2010, spacing: 24, side: 1 }, { from: 2420, to: 2647, spacing: 24, side: 1 }]`. `setPieces` go to `SET_PIECES` (§13.3).

### 4.3 Ponte Lungo (`venice-ponte`)

**Port `ponteLungo()` unchanged**, except for the fields below.

**Kept as written:** `name 'Ponte Lungo'`, `area 'Venice: the causeway to San Marco'`, `theme 'causeway'`, `closed: false`, `points` (the grid is 36 m in, so race metres = s − 36), `width 14`, `barrier 'stone'`, `minY 2.3`, `bridgeAbove 4.5`, `wingGates [gate]`, `checkpointSpacing 330`, `barrierZones` (seven zones), `driftZones [{ from: 1040, to: 1300, name: 'Porta di Terra' }]`, `closure: { style: 'trestle', extras: ['blocks'] }`, `runoff` (stopAt 200, five legs, `barrier 'stone'`).

**Changed:**
- **`points` (the critic):** `P(-668, -150)` and `P(-664, -82)` become `P(-656, -150)` and `P(-656, -82)`, so the road runs straight from about s 2270 to s 2560, under the whole of R3's real flight. As ported, the road bent about 7° under the flight: in the current engine the A-class autopilot reached R3 at 237 km/h, flew 126 m, landed 17 m off the centre line in Rio Foscari and was respawned, on every run, with the gate or without. Straightened, it flies 128–130 m at 241–243 km/h and lands within 1.6 m of the centre; the Puffin flies 66 m. Every sprint `s` past about s 2440 drops by 2 m; the numbers below include that, and the `dressedSpans` still cover every bridge run unchanged.
- **`startWing`:** removed (GAMEPLAY L8 Q4: the boost bar fills only by drifting).
- **`humps`:** `[sfide (moved), legno, trovaso]`.
- **`ramps`:** `[{ s: 430, kind: 'kicker', style: 'planks' }, { s: 2420, kind: 'crest', style: 'stone' }]`. La Passerella is at race metre 394.
- **`rings`:** `[{ ramp: 0, t: 0.5 }, { s: 2444 }, { gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }]`. These are rings P, D, E and B.
- **`crowds`:** `[{ s: 36, side: 1, size: 1.2 }, { s: 1052, side: 0 }, { s: 2216, side: -1, size: 0.8 }, { s: 2928, side: 1, size: 1.2 }, { s: 2955, side: -1 }, { s: 3340, side: -1, size: 1.2 }, { s: 3442, side: -1, size: 1.5 }]`.
- **`dressedSpans`:**
  - `{ 204–1058, 'venice-causeway-arcade' }`, **`{ 2408–2428, stone-arch }`** (R3 moved 8 m), `{ 2548–2568, stone-arch }`, `{ 2816–2834, stone-arch }`, `{ 3142–3210, 'venice-timber-bridge' }`.
  - The same coverage test applies.
- **`LAMP_ZONES['venice-ponte']`:** `[{ from: 200, to: 1054, spacing: 30, side: 0 }, { from: 1300, to: 1930, spacing: 24, side: -1 }, { from: 2778, to: 2938, spacing: 24, side: 1 }, { from: 3348, to: 3472, spacing: 24, side: 1 }]`.

### 4.4 Placements in the contract's form: why they look like this

- **R1 Ponte dei Fanali stays a hump only.** As a ramp it fails rule 1 (111 m from the line) and rule 4 (the braking for the Greci corner). It still hops cars 44–73 m and every simulated race ran over it.
- **La Passerella** passes every rule anywhere in sprint s 186–870 (`rampSpots`). The contract wants a kicker 150–600 race metres into the city's first race; it is at race metre 394.
- **R3's top moves to s 2420.** At s 2412 the road turned 0.258 rad under the flight, over the 0.25 limit. Tops at 2418–2422 passed; on the straightened road (§4.3) s 2420 passes with room.
- **Real flights are about twice the nominal (the critic).** The contract checks a flight at 35 m/s, but cars reach the crests at 50–67 m/s. Measured in the current engine (the A-class autopilot, `critic/sim3.ts`): the Fanali hump 70–72 m at 180 km/h; R2 100–102 m at 213 km/h, landing at s 1363 (its nominal zone ends at 1386); R3 128–130 m at 241–243 km/h, landing at s 2548–2550 (its zone ends at 2545). All land within 1.6 m of the centre line. §5.1's overhead spans are stretched to cover them, and P1's acceptance re-runs the check (§18).
- **Rings use the `s` and `gate` forms.** The old `up: 5` rings sat 2.8–4.4 m below the flights.
- **Ring B** (`gate 0, t 0.6, lat −7, r 3.5`) frames the Campanile d'Oro's belfry from the glide, 8–11° left of the nose. A full-left lean from t 0.3 to 0.6 passes within 1.6 m of its centre. With `landLat −3`, it is still 7 m off the line, so rivals never take it.

### 4.5 Route numbers P1 pins (ranges in `tests/cities/venice.test.ts`)

**Lengths and grades**
- Laguna: 2,647 m ± 3.
- Ponte: 3,472 m of road ± 3, with the finish at s 3,442 ± 3, so 3,406 m raced.
- Steepest grade on both routes: ≤ 10 %.

**The gate**

| | Laguna | Ponte |
|---|---|---|
| lip | (−418.1, 3.5, 195.5) | (−417.4, 3.5, 195.5) |
| target | (−224.1, 2.5, 121.1) | (−223.6, 2.5, 121.1) |
| apex | 8.03 | 7.99 |
| span | 208 m | 208 m |

Tolerance: ±0.5 m on positions, ±0.3 on the apex.

**The ramps (`nominalFlight`)**

| Route | Ramp | start | target | apex | flight zone |
|---|---|---|---|---|---|
| Laguna | s 1261 | (−327.1, 7.5, −70.0) | (−407.1, 2.6, −70.0) | 9.6 | 1221–1386, top 12 |
| Ponte | s 430 | (−2133.8, 3.8, −694.5) | (−2063.8, 2.6, −692.1) | 8.4 | 415–535 |
| Ponte | s 2420 | (−656.0, 4.1, −141.0) | (−656.2, 2.6, −71.0) | 8.4 | 2380–2545 |

**The rings (`resolveRings`)**

| Route | Ring | Centre | r |
|---|---|---|---|
| Laguna | E | (−359.9, 8.9, 173.1) | 4.5 |
| Laguna | B | (−304.2, 10.3, 144.3) | 3.5 |
| Laguna | C | (−357.1, 14.1, −70.0) | 4.5 |
| Ponte | P | (−2098.8, 11.6, −693.3) | 4.5 |
| Ponte | D | (−656.1, 10.4, −117.0) | 4.5 |
| Ponte | E | (−359.3, 8.9, 173.2) | 4.5 |
| Ponte | B | (−303.6, 10.3, 144.3) | 3.5 |

**`validateRamps` and `validateRings` return `[]`** on both routes.

**The crest heights:** R2 7.5 ± 0.3; R3 4.1 ± 0.3; every hump top within 3 m of its `at`.

**The real runs** (P1's acceptance, §18): `scripts/racesim.ts` on both routes, gates off and on, prints no `respawn`. Measured by the critic: the circuit 77.8–79.2 s without the Volo and 65.9–67.4 s with it; the sprint 81.6 s and 69.0–70.3 s.

---

## 5. Il Volo della Dogana and the flight lines (P1's data; every package obeys)

### 5.1 Clearance rules (`CLEAR` in `places.ts`)

Every package uses these numbers, and P1's and P8's tests enforce them over every placement list Venice exports, drawn or check-only.

| Rule | Number | Applies to |
|---|---|---|
| any footprint to a glide line (to the lip–target segment, ends included) | off − r ≥ **12.6 m** | everything Venice places, registered or not, except `underGlide` items |
| anything over 10 m tall to a glide line | off − r ≥ **28.6 m** | buildings, towers, masts, cypresses, pylons |
| `underGlide` items inside the band | top ≥ 10 m below the line | none planned; flotilla boats keep outside the band |
| overhead over a ramp flight zone | underside ≥ road + 16 m, or nothing | laundry lines, sottoporteghi, bridge porticoes, signs, festoons in s 1221–1420 (C), 415–535 and 2380–2600 (S): the contract's zones, stretched to cover the real flights (§4.4) |
| over 10 m tall beside a flight zone | ≥ 20 m in plan from the corridor edge (9.6 m) along the zone's span | registered buildings |
| registered footprint to the corridor | ≥ 4 m beyond the corridor edge, so the centre is ≥ 13.6 m + r from the centre line | props and buildings (bridge dress and quay furniture are road dress, not registered) |

**Test both variants of the Volo line:** `landLat` 0 (today) and `landLat` −3 (C1), so nothing moves again when C1 lands. With −3 the target moves 3 m north, to (−224.1, 118.1).

### 5.2 What the rules move (measured with `gp/synth-clear.ts`)

The source documents measured the Punta against "20 m from the line", but check-world's code needs 28.6 m for anything over 10 m tall.

| Item | Source position | Problem (worst variant) | Resolution |
|---|---|---|---|
| **DT, the Torre del Globo** (25.6 m) | (−366, 146), 9 m square | off − r 20.2 m (needs 28.6) | **Move it to (−369.2, 137.6)**, 9 m along the line's normal: off − r 29.2 m with r 6.4. It stays at the Punta's tip, its east face 5 m inside the Grand Canal's bank (x −359.6). Its globe still passes about 30 m off the flying car's left wing. |
| **DO, the Magazzini della Punta** (12 m) | x −371…−361, z 75…140 | DT now overlaps it | **Shorten it to z 75…132** (57 m, centre z 103.5). Gap 30.3 m: passes. The tower stands on its south end, as the source intended. |
| **MW, the Molo palazzi** (16 m) | (−206, 78), 68 × 44, z 56…100 | 18.1 m from the landing target | **The north strip z 88…100 becomes a 9.5 m arcade with a terrace and café awnings.** The 16 m block is z 56…88 (gap 30.1 m: passes). |
| **GE, the east-bank palazzi** (22 m) | x −273…−223, z −50…26 | about 18 m from the R2 zone's corridor edge (needs 20; a hand estimate, the test decides) | **Trim to x −270…−223** (centre −246.5, 47 m wide): 20.4 m: passes |
| **MK, the fish market** (12 m) | (−427, −111), 84 × 40 | about 11 m from the R2 zone's corridor edge | **Cap it at 9.5 m**: a one-storey Gothic loggia with a low hip roof |
| CM, the Molo crowd at the landing | 14.1 m (11.1 m with `landLat −3`) | a `CrowdSite`, placed and checked by the contract | Venice draws nothing there but paving |
| BF, BG, ZP, CZ, SA, ZT, DO, GR, LI | 22.7–159 m | all pass | unchanged |

**The gate's own dress** (P8, §13.1): two pylons, never a festoon over the road.
- A festoon is an arch, and arch posts need a barrier in front. The lip stands in the `none` zone 1850–2010, so check-world would fail it.

### 5.3 The sight lines that must survive (LAYOUT §4.3, adopted)

- **From the grid:** the belfry up the Piazzetta between the columns.
- **From the glide at u 0.2–0.8:** the belfry the whole way, 8–11° left, framed by Ring B. Nothing taller than 9.5 m stands between the Molo's quay edge and the line of sight over MW's north strip.
- **From the causeway (S 200–600):** the belfry 18–24° right, on the skyline. The skyline mesh keeps the Campanile's silhouette (§8.4).
- **From the Ponte di Legno's crest (C 2221):** the spire dead ahead.
- **Elsewhere,** in the canal streets, it stays hidden on purpose.

---
## 6. The look core (P2: everyone builds on it)

### 6.1 One atlas, one material (LANDMARKS V2 and §2, adopted)

**The textures** (all painted on canvases at load, once; no downloads):
- **Colour atlas:** RGBA, 2048² on Medium, High and Ultra; 1024² on Low. Alpha is the tint mask.
- **Mask atlas:** 1024² (512² on Low). R = lit windows, G = glass, B = floodlight.
- **A 72-entry roughness/metalness uniform table** `uRM[72]`.

**The cells:** `lm/cells.ts`, ported with every id, colour and tile size. Add `T_RUSTIC` (the Magazzini's rusticated Istrian, LANDMARKS §5.2); until it exists, use `T_RENAIS` tinted.

**Sizes:**
- 128 px/m on 2 m stone tiles and 64 px/m on 4 m facade bays.
- About 28 MB of VRAM with mipmaps (7 MB on Low).
- Build size and first-frame download are unchanged.

**The shader:** one `MeshStandardMaterial` with `onBeforeCompile`.
- Geometry carries `uv` in metres and a float `aCell`.
- The shader looks up the cell's atlas rectangle and tile size in `uCell[72]` and repeats it with `fract`.
- It samples with `textureGrad` on the unwrapped uv, so mips don't seam.
- Tint = instance colour × vertex colour, applied where the atlas alpha is 1.
- Windows glow where mask R is set and a per-window hash falls under `litShare × lights`.
- Floodlight (mask B) uses each instance's flood row in a 256 × 2 `DataTexture`: colour and strength, and `y0`, `y1`, falloff.

**Night hooks** (ATMOSPHERE §9.4–9.5) are read from `veniceUniforms`:
- `{ uTime, lights, litShare, wind, wet, fogShare }`, each a `{ value }` object;
- P2 updates them in the ArchBatch extra's `update(time, atm)`, and every Venice material holds references to the same objects.

This replaces asks E3 and E4.

**Lit-window share by hour** (E4's fallback, ATMOSPHERE §9.4): 22 % at dusk, 34 % in the evening, 38 % at night. On Low, only the windows and the Campanile light up.

### 6.2 The primitives

- Port `lm/kit.ts` as `art/core/kit.ts`: the `Kit` class (`add`, `apply`, `place`, `take`, `clone`, `bbox`, `byCell`) and every primitive.
  - The primitives: `box`, `sbox`, `sboxNB`, `walls`, `cyl`, `cone`, `lathe`, `pyramid`, `extrude`, `gable`, `hip`, `archPts`, `archBay`, `arcade`, `outline`, `merlons`, `archComb`, `chimney`, `altana`, `balustrade`.
- Add `toGeometry(kit): THREE.BufferGeometry`, which emits position, normal, uv in metres and `aCell`.
- Add `mergeKeep(geoms)`. The engine's `meshKit.merge` drops uv, so Venice needs its own merge that keeps uv and `aCell`.

### 6.3 Draw plan and detail levels

**ArchBatch: everything static in the atlas material, merged per 160 m cell** (the critic: one path, the same on every browser). It holds:
- every landmark, building, fabric cell, campanile, bridge, quay wall and its furniture;
- every static boat, pontoon, lamp post, bollard and the Piazza stripes.

How it is built and run:
- Built once, after every art module has added its pieces. Each instance is baked into its piece's geometry (the matrix applied, the tint multiplied into the vertex colour, the flood row written to a vertex attribute `aFlood`), then `mergeKeep` merges each cell's pieces into one LOD0 and one LOD1 mesh. A hero larger than a cell goes whole into the cell that holds its centre.
- three.js culls each cell mesh against the frustum: **about 12–20 draws** in a Medium view.
- **Why not a `BatchedMesh`.** three r187 draws one multi-draw call where `WEBGL_multi_draw` exists, but one call per instance where it doesn't, and its per-instance culling and LOD cost CPU every frame. Merged cells cost the same on every browser and need nothing per frame but the LOD switch. A multi-draw path is Tier 2 (§18), only if P8's measurements ask for fewer draws.

**Shadow proxies: merged per cell, on layer 7 only** (`SCENERY_SHADOW_LAYER`).
- Each caster's LOD2 box (LOD1 for arcades), merged per 160 m cell.
- Only the cells that touch the preset's shadow box (45/60/75/90 m around the car) are visible: **1–4 draws** in the shadow pass.
- The detailed pieces only receive shadows (GAMEPLAY §9).
- Casters: the Portici's arcades, the Arco della Sera, the Molo palazzi, the Campanile, the columns, the Libreria, the fabric near the road, and the Torre del Globo.

**Skyline sectors** in ATMOSPHERE §5.4's skyline haze material: the heroes' LOD2 beyond the scenery distance, the far city silhouettes, umbrella pines and far greenery, merged per 1 km sector. **2–4 draws.** Their haze uses 0.5 × the total fog density until R3 lands.

**LOD.** LANDMARKS §12's table is adopted as written:

| Item | Low | Medium | High | Ultra |
|---|---|---|---|---|
| landmark LOD0 radius | 133 m | 228 m | 298 m | 385 m |
| LOD1 to (the scenery distance) | 380 m | 650 m | 850 m | 1,100 m |
| skyline | beyond 380 m | beyond 650 m | beyond 850 m | beyond 1,100 m |

- **Fabric cells:** LOD0 under 0.6 × the scenery distance (228/390/510/660 m), LOD1 to the scenery distance, hidden beyond (the skyline carries the far city).
- **Hysteresis:** 10 %.
- **LOD switching** runs per cell in the ArchBatch extra's `update()` (a few hundred cells at most, so every frame is fine). A cell holding a hero switches at that hero's LOD0 radius. It never runs in `onBeforeRender`, which the shadow pass also calls.
- **Statues and balustrades** live in LOD0 only.
- **Low** drops café sets, laundry, crates, the flotilla's gondoliers and the train. Props stay within 150/250/330/420 m.

### 6.4 The art contract (`art/contract.ts`: P2's first commit, frozen after)

```ts
import type * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra } from '../../artTypes';
import type { BandLike } from '../../../game/tvCams';
import type { Kit } from './core/kit';

export type Preset = 'low' | 'medium' | 'high' | 'ultra';
export type PieceKind = 'hero' | 'building' | 'fabric' | 'bridge' | 'quay' | 'boat' | 'dress';
export interface FloodDef { colour: string; strength: number; y0: number; y1: number; falloff: number }
export interface ArchInstance { matrix: THREE.Matrix4; tint?: string; flood?: FloodDef }
export interface ArchPiece {
  name: string;                                        // unique: 'BT', 'fabric:12:7', 'quay:r3', 'arch:fanali'
  kind: PieceKind;
  lods: [THREE.BufferGeometry, THREE.BufferGeometry?, THREE.BufferGeometry?]; // from toGeometry(kit)
  instances: ArchInstance[];
  shadow?: 'lod1' | 'lod2' | 'none';                   // default 'none'
  skyline?: boolean;                                   // its LOD2 joins the skyline batch beyond the scenery distance
  lodAt?: [number, number];                            // override the preset's LOD distances (m)
}
export interface VeniceUniforms { uTime: { value: number }; lights: { value: number }; litShare: { value: number };
  wind: { value: number }; wet: { value: number }; fogShare: { value: number } }
export interface BuildCtx {
  track: Track; preset: Preset; shadows: boolean; renderer: THREE.WebGLRenderer;
  kit: () => Kit;                                      // a fresh Kit
  addPiece(p: ArchPiece): void;                        // into the ArchBatch (static, atlas material)
  addSkyline(p: ArchPiece): void;                      // into the skyline batch only
  addBands(b: BandLike[]): void;                       // TV-camera blockers for things not registered as props
  material: THREE.Material;                            // the atlas material, for a module's own movers
  uniforms: VeniceUniforms;
}
export interface ArtModule { id: string; build(ctx: BuildCtx): CityExtra[] }  // runs once per track build
```

**`art.ts` (P2) composes the modules.**
- `extras(track, ctx)` builds the core, then runs `landmarks`, `cityscape`, `waterfront`, `nature`, `atmo` and `raceday` in that order.
- It then finalizes the three batches and returns `[batchExtra, ...moduleExtras]`.
- `sceneryGeometry(kind, lod)` comes from `art/nature/trees.ts`.
- `buildProps(items, shadows)` comes from `art/nature/props.ts`.
- `postcard(theme, scene)` comes from `art/raceday/postcard.ts` (§13.7).
- The built `ExtrasContext` gives `preset` as a `QualityPreset` object (use its `name`) and may give `renderer: null` (in tests). With no renderer (in tests) the cells are still merged; nothing is drawn in a test anyway.

P2's first commit lands:
- `art/contract.ts`;
- the ports `art/core/kit.ts` and `art/core/cells.ts`;
- `art.ts` with the composition;
- the six module stubs `art/<module>/index.ts`, each `export const module: ArtModule = { id, build: () => [] }`;
- three function stubs with their final signatures: `art/nature/trees.ts` (`sceneryGeometry`, an empty geometry), `art/nature/props.ts` (`buildProps`, an empty group) and `art/raceday/postcard.ts` (`postcard`, draws nothing).

From then on, each package edits only its own `art/<module>/` folder.

### 6.5 One draw path (the critic replaced the multi-draw plan)

Tier 1 has one path, §6.3's merged cells, on every browser: no `WEBGL_multi_draw` check, no `BatchedMesh`, no `?venice-chunks` flag. The movers (§9.3) are one `InstancedMesh` per boat type, and the props (§10.5) are merged per cell like Japan's.

**Memory.** Merging copies a repeated piece's vertices once per instance. P2 keeps the index buffers and packs the attributes (normals as normalized `Int8`, colour as normalized `Uint8`, `aCell` and `aFlood` as one `Uint8` pair), about 28 bytes a vertex. P2 reports the merged buffers' size at M2: expect 30–60 MB; over 80 MB, the fabric's LOD0 radius comes down first (§17.2).

**CPU:** the ArchBatch's `update()` (the LOD switch) stays under 0.2 ms a frame on Medium, measured with `performance.now()` in the playtest.

---

## 7. Landmarks (P3: the San Marco group, the Punta and the Bacino)

**Recipes:** LANDMARKS §4–§6, adopted, ported from `lm/heroes.ts` and `lm/kits.ts`.

**Positions:** LAYOUT §4.1 with LANDMARKS V3–V8 and §5.2 of this file.

**Triangle budget:** each landmark within +15 % of its LANDMARKS §13.1 count. All P3 placements together stay ≤ 34k / 8k / 4k triangles at LOD0 / LOD1 / LOD2 (LANDMARKS: 33,824 / 7,937 / 3,822 for all 30).

| Tag | Name (§14) | Centre (x, z) / box | Height | LANDMARKS | Notes |
|---|---|---|---|---|---|
| BT | Campanile d'Oro | (−2, −28), 12 × 12 | 98 m (belfry loggia at 60 m) | §4.1 | the beacon: brick shaft, white loggia, green pyramid spire, gilded winged-sea-horse vane |
| BA | Basilica delle Cinque Cupole | (40, −66), 64 × 58 | 43 m | §4.2 | five lead domes, canvas-painted gold lunettes, four bronze gulls; **portals on both flanks** (V8) |
| DP | Palazzo dei Rombi | (97.8, 37.5) (V4), spans x 60.4…136.7, 74 × 127 | 31.8 m (V7) | §4.3 | pink-and-white diamond brickwork over two white Gothic arcades; its rio wall stands at x 135.5 |
| C1, C2 | Colonna del Timoniere, Colonna del Cavalluccio | (4, 88), (47, 88), 3 × 3 | 20.2 m, 20.8 m (V7) | §4.4 | they frame the belfry from the grid |
| CT | Torre dell'Ora | (−35, −118), 14 × 12 | 32 m | §4.5 | |
| PN, PS | Portici Nord, Portici Sud | (−115, −112) 140 × 12; (−98, −28) 172 × 12 | 21.8 m, 23.8 m (V7) | §6, `procuratie()` | shadow proxies: the sunset arcade bands across the Piazza |
| AR | Arco della Sera | (−201, −70), 22 × 96 | 20 m | §6 | spans the road at C 1125 (its west mouth at C 1135): the arch is 26 m wide and 12 m clear. Registered as an arch `FixedProp` (`lm-ar`), `arch: { half: 16, clear: 12, post: 3 }` across the road (check-world needs 6.5 m clear and posts 2.5 m beyond the wall line), in the `stone` zone 320–1850 |
| LI | Libreria (+ the Mint block) | front at x −10 facing the Piazzetta, z −14.8…104.3: 32 bays of 3.7 m (V5); the Mint fills x −66…−28 | 21.8 m (V7) | §6 | 7.6 m clear of the Campanile |
| PR | the prison block | (185, 50), 60 × 100 | 20 m | §6 | |
| FL | three flagstaffs | (2, −66) | 24 m | §6 | plain coloured pennants, no emblem |
| LN | two red marble lions | (46, −110), 14 × 3 | 2 m | §6 | |
| SA | Santa Maria della Bonaccia | box x −472.5…−414.0, z 86.3…123.7 (V3); octagon centre (−437, 105) | 62 m | §5.1 | white octagon, great dome on scroll buttresses, second dome, twin campanili west; the landmark at the gate's lip |
| DT | Torre del Globo | **(−369.2, 137.6)**, 9 m square (§5.2) | 25.6 m | §5.2 | 13 m tower; two bronze bearers holding a gilded globe (r 2.1, centre y 20.3); a sail-vane figure that turns with `wind`; floodlit at night |
| DO | Magazzini della Punta | x −371…−361, **z 75…132** | 12 m | §5.2 | rusticated Istrian, 7 arched water doors on the canal side (8 before the shortening), lead hip roof |
| SG | Chiesa dell'Isola (on San Giorgio) | origin (150, 430), facade at z 402 (V6) | 75 m campanile | §5.3 | white front, dome, campanile, small lighthouse |
| GU | Il Voto and Il Granaio | Il Voto (−600, 420), facade at z 395; the mill (−1150, 440) (V6) | 50 m | §5.4 | the Giudecca's houses are P4's fabric |

**Check-only registration (P1's `checks.ts` turns `LM` into `FixedProp`s):**
- Each box becomes 1–4 circles that cover it, of kind `lm-<tag>` in lower case (`lm-bt`, `lm-sa`), with `radius` and `height` set (the landmark's height). The built `variant` is a number, so the tag goes in the kind.
- AR's box spans the road, so it is registered as the arch above instead of circles.
- They are drawn by nothing.
- `placeProps` silently leaves out a fixed prop that comes within 4.5 m of a corridor, so Venice's own tests hold the raw lists to `CLEAR` (§16).
- **Recipes must fit inside their `LM` box**; P3's test checks every LOD0 bounding box.

**Bands for the TV planner:** P3 also adds `bands` (via `addBands`) for BT, C1, C2, DT, AR's piers, and the Portici's arcade piers.

**IP:** LANDMARKS §15 adopted. Every hero is a generic, re-proportioned historic form. None copies a modern building.

---

## 8. Cityscape (P4: secondary buildings, fabric, campanili, the mainland, the skyline)

### 8.1 Secondary buildings (LANDMARKS §6, adopted; positions per LAYOUT §4.1 with these changes)

| Tag | Name | Centre / box | Height | Notes |
|---|---|---|---|---|
| MW | Palazzi del Molo | (−206, 78), 68 × 44 | 16 m for z 56…88; **9.5 m** for z 88…100 (§5.2) | the north strip is an arcade with a terrace and café awnings |
| GR | Giardini del Molo | (−120, 82), 100 × 44 | pavilion ≤ 10 m | garden biome; trees by P6 |
| RE | Palazzo delle Lanterne and the Chiesa della Riva | a 66 × 40 block at (255, 80) (V6), inside LAYOUT's RE box (255, 68) 66 × 64 | 24 m | |
| ZA | Chiesa dei Marinai | (290, −40), 44 × 60 | 34 m; campanile 45 m | with its campo |
| LT | Torre Pendente | (400, −50), 7 × 7 | 42 m | leans 1.5° towards the Rio dei Greci |
| AS | Torri della Darsena | (615, −20), 70 × 16 | 26 m | two crenellated towers and a wall bridge over the Rio dell'Arsenale; registered `water: true` |
| SL | the San Lorenzo blocks | (232.5, −95), 145 × 66 | 18 m | |
| MK | Pescheria | (−427, −111), 84 × 40 | **9.5 m** (§5.2) | Gothic loggia, awnings, crates |
| GE | east-bank palazzi | **x −270…−223**, z −50…26 (§5.2) | 22 m | Gothic styles |
| GW | west-bank palazzi | (−410, −10), 60 × 50 | 22 m | |
| ZT | the salt warehouses and the Chiesa delle Due Torri | (−507.5, 145), 55 × 30 | 18 m | |
| CR | Campo dei Remi | (−605, −105), 60 × 24 | 9 m | P4 builds the boatyard (squero) roof. P6 builds the wellhead, the four plane trees and the café tables |
| FR | Ca' dei Mattoni | (−560, −300), 40 × 90 | 70 m campanile | brick Gothic basilica |
| CD | Ca' Dorata | (−870, −818), 26 × 20 | 22 m | the gilded Gothic front faces the Grand Canal |
| SP | Campo San Polo | (−612, −350), 26 × 60 | 10 m | the church; P6 builds the wellhead |
| VI | Villa Brentella | (−2600, −560), 60 × 40 | 18 m | Palladian-style villa; P6 builds the cypress avenue |
| GS | the mainland grandstand | (−2520, −620), 80 × 12 | 8 m | the contract's crowd spot at s 36 stands on it |
| RS | the railway station | (−1440, −655), 90 × 40 | 14 m | low hall, long canopy |
| IF | Isola del Faro | (−2050, −770), 70 × 50 | lighthouse 22 m | chapel; P6 builds the 14 cypresses; P7 the lighthouse beam |
| PT1, PT2 | Porta di Terra towers | (−1505, −754), (−1505, −700), 12 × 12 | 24 m | brick with Istrian quoins, a machicolated crown, swallow-tail merlons; TV bands. **The cable** (`PT_CABLE`, LANDMARKS §6): a catenary between the towers at 14 m, lowest 12.5 m over the road, carrying 5 iron lanterns; two thin strips in the ArchBatch; P7 adds the 5 glows. `checks.ts` registers it as an arch (`pt-cable`: centred between the towers, `half` 27, `post` 6, `clear` 12.5 over the road's height at S 1062; the `stone` zone) |

### 8.2 The fabric (Venice's own layout; replaces LANDMARKS §7's scenery kinds and E1)

**Why not the engine's scenery kinds.** Engine scenery rotates and stretches each item by a hash, with no overlap test. Buildings would face random ways and overlap. So `fabricLayout.ts` (pure, Node-testable, deterministic) lays out lots itself.

**Where lots go**
- Lots go along every canal frontage and street frontage within the preset's scenery distance of either route (720 m maximum), plus interior blocks behind them.
- Each lot is aligned to its nearest canal or route tangent.
- No two lots overlap. Each lot is an oriented box, tested through a 20 m spatial hash.

**Exclusions:** every `LM` box + 6 m, `OPEN_ZONES` (LAYOUT §4.2's zones and every campo), water, garden and park biomes, and the corridor + 4 m.

**Lot sizes:**
- palazzi 14–24 m wide, 16–24 m tall, near water and campi;
- case 6–12 m wide, 10–14 m tall, deeper in;
- warehouses on the Zattere and the Giudecca's east end.

**Styles by district:** Gothic within 80 m of the Grand Canal, Renaissance within 150 m of San Marco, houses elsewhere. Plaster tints come from ATMOSPHERE's palette, hashed per lot.

**Facades meet the water.** Along canals the front stands 0.05 m outside the quay wall line, so palazzi rise straight from the water.

**Height rules:**
- ≤ 9.5 m within 28.6 m + footprint of either glide line;
- ≤ 9.5 m within 20 m of a flight zone's corridor edge;
- no lot within 12.6 m of a glide line.

**Geometry**
- Recipes per LANDMARKS §7: palazzo 46 / 14 triangles (a wall box, a hip roof with 0.6 m eaves, a funnel chimney); casa 64 / 16 (a gable roof, a chimney, an altana on 40 %).
- Each style is its own geometry, so no `aStyle` attribute is needed.
- **All lots of a 160 m cell merge into one LOD0 and one LOD1 geometry**, with tint baked into vertex colour. Each cell is one `ArchPiece` (`kind 'fabric'`). That keeps the batch at a few hundred instances.

**Registration**
- Lots whose footprint comes within 40 m of a corridor are exported by `fabricChecks(track)` as check-only `FixedProp`s, two circles each, with their real height.
- So check-world, the props solver and the TV planner see the street walls.
- Lots further away are not registered.

**Counts to expect:** LANDMARKS' preview had 3,167 buildings in a looser fill. Venice's own fill should land near 2,000–2,600 lots within 650 m. In view on Medium that is 6–27k triangles.

### 8.3 The campanili (12)

- Fixed instances of `tower()` (LANDMARKS §7): 35–60 m tall, by hash, with a closed belfry and a top drawn from pyramid, cone, octagonal cone or cupola.
- About one per 6 ha of fabric.
- **None within 120 m of the Campanile d'Oro.**
- Each is ≥ 28.6 m + r from both Volo lines and ≥ 20 m from every flight zone's corridor edge.
- Registered check-only only when within 40 m of a corridor.
- Shadow proxy: LOD2.

### 8.4 The horizon fill (LAYOUT §4.4, adopted)

The skyline batch carries, as `addSkyline` pieces:
- the far city: Cannaregio's and Castello's roofline silhouettes with their campanili;
- the Giudecca's and the Lido's lines;
- the mainland's low town and the islets.

The Campanile d'Oro's LOD2 must stay in the skyline. From the causeway it is the belfry at 2.0–2.4 km. The Alps and the Euganean Hills are P7's ring (§11.2).

---
## 9. Waterfront (P5: quays, bridges, boats)

### 9.1 Quay walls and their furniture

**The walls** follow `quayEdges()` (§3.5) and ATMOSPHERE §2.3. Each 160 m cell is one `ArchPiece` (`kind 'quay'`), using the atlas's brick, Istrian and tide-zone cells.

**The furniture**, ATMOSPHERE §3.4 adopted, merged into the same cell pieces (triangles, no draw calls):
- **Mooring groups:** 3 oak piles with an iron band plus a moored sandolo or topo. One per 13 m of rio quay, within 4 m of the quay, about 471 groups. 60 triangles each; Low drops the boats, leaving 24.
- **Paline:** 4 m striped poles (red and white, or blue and white) at water doors, 1 in 3 groups.
- **The bricole channel line:** 6 m 3-pile clusters, 45 m north and south of the causeway, every 25 m, about 68 × 36 triangles. Six of them carry a static cormorant.
- **Boat paint:** hull `#1d2a3a`, `#f2efe6` or `#7a2a22`; gunwale `#d8b26a`; tarp `#3e6a8a` or `#9a8a6a`.
- **Bollards** (Istrian, 0.7 m, every 12 m on the quays) are road dress in the same pieces.

**Rule:** nothing in these pieces lies within 12.6 m of a glide line. That clears the Punta's tip and the Molo's landing.

### 9.2 Bridges (LANDMARKS §8, adopted)

The engine draws the road decks; P5 draws the dress for each `dressedSpans` entry.

| Dress | Recipe | Triangles |
|---|---|---|
| `venice-stone-arch` | `stoneArch(span, w, crest)`: a segmental Istrian-and-brick arch shell, parapets with coping, **a white Istrian strip on every step line**. Used for R1 Ponte dei Fanali, the Palazzo bridge (C 768), Foscari, San Trovaso, R3 Ponte delle Sfide (S 2408–2428), S 2548 and S 2816 | 424 / 256 |
| footbridges | the same geometry scaled: 4–6 m wide, span 8–12 m, crest 2.5–3.5 m, over the rii near the routes | instanced |
| `venice-ponte-grande` | one 60 m segmental arch, crest y 7.5, 6.5 m clear; the 14 m deck; **two rows of shops outside each parapet** (PG: 92 × 30, 2 × 6 bays of 3.4 m a side, stepping up); at the crest a 9 m arched portico on each side joining that side's two rows, **outside the parapet, never over the road** (R2's flight zone) | 1,200 / 300 / 60 |
| `venice-timber-bridge` | two 60 m timber arch ribs under the deck edges (crest y 3.5), lattice diagonals, a balustrade on posts every 2 m | 700 / 160 / 20 |
| Ponte del Silenzio (PS2) | an enclosed 14 × 4.4 m Istrian bridge on a deck at y 8 over the Rio di Palazzo at (147, 40); two grilled windows a side, a shallow pediment | 108 / 44 |
| `venice-causeway-arcade` | a brick pier with an Istrian cap and a round arch every 8 m (106 units, instanced), with a low parapet. Lamp posts every 30 m come from `lamps.ts` | 40 / 12 per unit |
| the rail viaduct | the same unit, 9 m wide, deck y 4.0, 25 m right of the causeway, parallel (static; the train on it is Tier 2) | 40 / 12 per unit |

**Rules**
- Nothing hangs below a deck where boats pass; R2 keeps 6.5 m clear.
- Shops, porticoes and parapets are road dress, not registered.
- **Where the R2 approach meets the quay,** check the engine's fill (`terrainHeight` fades fills over `min(3 + diff·0.3, 16)` m). If the fill shows as a ramp of earth into the canal, add Istrian abutment walls to the dress.
- Bridges are not registered as props. P5 adds a `band` over each bridge's arch, so no TV camera sits inside one.

### 9.3 Boats and water props (LANDMARKS §9, adopted)

**Static boats join the ArchBatch:**
- **BG:** 12 moored gondolas at the Grand Canal's mouth (−328, 105), 50 × 30. Each is an 11 m asymmetric black hull with a six-toothed bow iron and a red seat; 120 / 72 triangles.
- **VP:** two vaporetto pontoons on the Riva (265, 140), 40 × 10. Each is a floating 18 × 5.6 m box with a roofed cabin and **no sign**.
- **ZP:** the Zattere café pontoons (−480, 210), 80 × 12, with café sets.
- **SB:** spectator boats off the Piazzetta (30, 157), 120 × 30.
- **BF:** the spectator flotilla south of the glide (−290, 205), 80 × 30, made of motor launches and sandoli; Low keeps a third.
- **TS: the training ship** at anchor at (360, 290). A 70 × 14 m hull, white with a single blue band, and three masts to 40 m with furled sails. LOD 900 / 200 / 40; Low uses LOD1. Its rigging stays (thin quads) are drawn only on High and Ultra.

**Moving things are one `InstancedMesh` per type** (the "movers", in the atlas material, per-frame matrices): **3 draws** (§6.5). They are:
- 3 vaporetti on loops across the Bacino (23 m, white hull with a green band, no livery or numbers);
- gondolas with gondoliers in the rii near the routes;
- launches;
- **Tier 2: the train**: 6 carriages of 20 × 3 × 4 m, slate `#3b4a5c` with a cream band and rounded cabs, crossing the viaduct every 90 s at 25 m/s; off on Low.

Boats bob with `uTime`. No mover ever enters a glide band.

**Wakes (Tier 2):** ATMOSPHERE §4.4 and §8.4, one instanced draw. 6 boats on Medium, 8 on High, 10 on Ultra, off on Low.

**Water flags:** every water item is `water: true` where it is registered (AS, the pontoons). Nothing else on water is registered.

---

## 10. Nature and street life (P6)

### 10.1 The tree kind (ATMOSPHERE §3.1–3.2, adopted)

- `SceneryKit` has **one kind, `tree`**: broadleaf only (plane, lime, fig and poplar, chosen by `scale`).
  - 392 / 60 triangles at LOD0 / LOD1.
  - `radius`, `shadowless`, `bands`, `pick`, `scale` and `drop` follow ATMOSPHERE §3.1–3.2.
- `pick` returns `tree` only in `campo`, `garden`, `park`, `mainland`, `lido` and `islet`. It returns `null` in `fabric`, `quay` and water, so trees never grow inside buildings.
- Densities as in §3.3.
- Campo dei Remi's four plane trees and the Giardini del Molo's rows are exact (`FixedProp` trees in `furniture.ts`, drawn by the props batch).

### 10.2 Fixed planting (ATMOSPHERE §3.3)

- **Cypresses** as fixed instanced groups (one InstancedMesh, 7.3k + 1.4k triangles): Villa Brentella's avenue 24, Isola del Faro 14, the Giudecca 10, San Giorgio 6.
  - 1 draw, plus 1 in the shadow pass for the nearest (Low ≤ 15, otherwise ≤ 28).
  - None within 28.6 m + r of a glide line.
- **Umbrella pines** are skyline pieces.
- **Oleander pots:** 2k triangles, in the props batch, off on Low.

### 10.3 Barene (salt-marsh tufts)

- One merged mesh of tufts on the lagoon flats, **150 m or more from the road** (ATMOSPHERE §12.1): about 4k triangles.
- **1 draw**; off on Low.
- Salt-marsh mud `#5e5a42` underneath, in the ground paint of `islet`.

### 10.4 The Piazza's stripes

The Istrian stripes in the trachyte (0.5 m wide, ATMOSPHERE §2.2) are a thin decal geometry 0.02 m above the paving. It is one `ArchPiece` (`kind 'dress'`).

### 10.5 Street and campo props (`buildProps`: merged per 160 m cell, 3–6 draws + 1–3 shadow; LANDMARKS §10)

**`furniture.ts`** exports `FURNITURE_SIZES`, `furnitureWants(track)` and `furnitureFixed(track)`. They hold:
- wellheads (CR, SP, one per campo);
- café sets (about 120 under the Portici Nord on Medium, plus CR and ZP);
- two café orchestra stands under PN;
- awnings and crates (the Pescheria, the Molo stalls);
- oleander pots;
- Campo dei Remi's and the gardens' fixed trees.

**`art/nature/props.ts`** implements `buildProps(items, shadows)`:
- the items merged per 160 m cell in the atlas material, as Japan's props are (a `BatchedMesh` would cost one call per item without multi-draw);
- it draws nothing for `CHECK_KINDS`;
- its shadow copy is on layer 7;
- P8's pylons and boards are check-only kinds too: P8 draws them itself as `ArchPiece`s (§13.1). FL and LN are P3's `ArchPiece`s; FL's banners are P8's pennant extra.

**Lamp posts are road dress, not props.**
- The solver can't put them 4 m beyond the corridor on a 10 m quay.
- `lamps.ts` (P1) places them at the wall line + 0.6 m, following `LAMP_ZONES`. It skips any slot within 12.6 m of a glide line, inside an arch's span, or on a bridge deck (bridges carry their own lamps).
- P6 draws them as `ArchPiece`s, in ATMOSPHERE §9.1's types:

| Lamp | Where | Description | Triangles |
|---|---|---|---|
| Fanale del Molo | the Molo, the Riva, the Zattere | 4.2 m cast-iron, black with a gold ring, a four-sided lantern | 80 / 56 |
| Candelabro a tre luci | the Piazza and the Piazzetta | 5.5 m | 130 / 70 |
| Ferale a muro | the fondamente | a wall lantern at 4.5 m on palazzo corners, every 35 m | 24 / 12 |
| Lampione del ponte | the causeway | every 30 m | |

**Laundry lines** (30 over the rii, 5–9 m up, two double-sided quads each; off on Low):
- never inside a flight zone below road + 16 m;
- never over a route.

---
## 11. Sky, weather, light and sound (P1's data, P7's art)

### 11.1 The keys (`sky.ts`: ATMOSPHERE §5.1, verbatim)

**Every hour is an existing shared key, so no key is inserted.** LAYOUT's 18.0 and 19.0 tints are folded into 17.9 and 18.9 (zenith `#4a5c9c`).

The built `CitySky` has only `keys` and `fogScale`, so `lamp` and `alpenglow` become exported constants:
- `VENICE_LAMP = '#ffcf87'`: lamp heads, glows and streaks;
- `VENICE_ALPENGLOW = '#f2a7a0'`: the Alps' snow while the sun is within 6° of the horizon.

`VENICE_STORM` holds ATMOSPHERE §5.1's storm colours for R5:
- zenith `#4a5560`, horizon `#8a9496`, away `#7e888c`;
- fog `#76807f`;
- cloud `#9ea6a8`, cloudShade `#3a4248`;
- tint `#d8e2e4`.

```ts
export const SKY: CitySky = {
  fogScale: 1,
  keys: [ // ATMOSPHERE 5.1; the full rows (every field) are VENICE_KEYS in atmo/tints.ts
    { h: 0, zenith: '#040817', horizon: '#2a2c55', away: '#161c3e', ground: '#0b0d18', sun: '#9fb2ff', sunI: 0.2, env: 0.4, fog: '#17193c', fogSun: '#262650', fogD: 0.00085, exp: 1.24, cloudLit: '#3a3d70', cloudShade: '#0c0e22', stars: 0.8, bloom: 1.14, tint: '#c8cdfa', lift: 0.012, glow: 0.22 },
    { h: 4.6, zenith: '#070b22', horizon: '#343463', away: '#1a1f44', ground: '#0e1020', sun: '#9fb2ff', sunI: 0.22, env: 0.42, fog: '#1c2046', fogSun: '#2c2d5a', fogD: 0.00095, cloudLit: '#45457e', cloudShade: '#0f1228', stars: 0.75, bloom: 1.08, tint: '#ccd0ff', lift: 0.012, glow: 0.22 },
    { h: 5.6, zenith: '#2c3672', horizon: '#eaa09a', away: '#6c6a96', ground: '#2e2838', sun: '#ffa688', sunI: 0.85, env: 0.6, fog: '#7a7698', fogSun: '#dca4a4', fogD: 0.0011, cloudLit: '#ffbcaa', cloudShade: '#4e4374', stars: 0.2, bloom: 1, tint: '#ffe4e6', sat: 1.08, con: 1.04, lift: 0.016, glow: 1.1 },
    { h: 6.4, zenith: '#4a68ac', horizon: '#ffc89a', away: '#b6b8d6', ground: '#3c3430', sun: '#ffc492', sunI: 2.3, env: 0.8, fog: '#b9b8d0', fogSun: '#f6c6a2', fogD: 0.0009, cloudLit: '#ffe4c6', cloudShade: '#82769e', bloom: 0.85, tint: '#fff0e8', sat: 1.08, con: 1.05, lift: 0.008, glow: 1.1 },
    { h: 8.5, zenith: '#3f7cc8', horizon: '#e4eaee', away: '#c6d8ea', ground: '#3c3c38', sun: '#fff0da', sunI: 3.5, env: 0.88, fog: '#c4d4e2', fogSun: '#ece8e0', fogD: 0.0005, cloudShade: '#a0acc2', sat: 1.04, con: 1.07, lift: 0.002, glow: 0.55 },
    { h: 12.5, zenith: '#3474c8', horizon: '#dae6ee', away: '#c2d8ec', ground: '#403f3a', sun: '#fff6ea', sunI: 3.9, env: 0.92, fog: '#bfd2e2', fogSun: '#e0e8ee', fogD: 0.00045, cloudShade: '#a8b6ca', sat: 1.04, con: 1.07, lift: 0.002, glow: 0.45 },
    { h: 16.2, zenith: '#3a6cbc', horizon: '#f2dec4', away: '#b8cce4', ground: '#403a32', sun: '#ffe6bc', sunI: 3.6, env: 0.86, fog: '#b8c8dc', fogSun: '#eed8c0', fogD: 0.0005, cloudLit: '#fff2de', cloudShade: '#a89eb4', bloom: 0.66, sat: 1.12, con: 1.07, glow: 0.75 },
    { h: 17.9, zenith: '#3462ae', horizon: '#ffbe74', away: '#bcb4d0', ground: '#34302a', sun: '#ffd28a', env: 0.82, fog: '#a8b2cc', fogSun: '#f8bc84', fogD: 0.0006, cloudLit: '#ffd8a8', cloudShade: '#8a7ea4', bloom: 0.92, tint: '#fff2e0', con: 1.08, glow: 1.4 },
    { h: 18.9, zenith: '#4a5c9c', horizon: '#ff9a5c', away: '#d6a2b8', ground: '#3a2a2c', sun: '#ff9456', env: 0.68, fog: '#b48aa4', fogSun: '#ff9864', fogD: 0.00075, cloudLit: '#ffa474', cloudShade: '#66406c', stars: 0.04, bloom: 1.12, tint: '#ffe6d6', con: 1.07, glow: 1.6 },
    { h: 19.6, zenith: '#1c2558', horizon: '#d86478', away: '#50467c', ground: '#2a2032', sun: '#ff6656', env: 0.52, fog: '#463e70', fogSun: '#b4566e', fogD: 0.00085, cloudLit: '#d66a96', cloudShade: '#30244c', stars: 0.3, bloom: 1.18, tint: '#eed2ec', sat: 1.12, con: 1.06, lift: 0.012, glow: 1.05 },
    { h: 20.6, zenith: '#070b20', horizon: '#2c2c58', away: '#181d40', ground: '#0d0f1c', sun: '#9fb2ff', env: 0.4, fog: '#181c40', fogSun: '#22244c', fogD: 0.00085, exp: 1.24, cloudLit: '#3e4278', cloudShade: '#0d1024', stars: 0.8, bloom: 1.14, tint: '#c8cdfa', lift: 0.012, glow: 0.22 },
    { h: 24, zenith: '#040817', horizon: '#2a2c55', away: '#161c3e', ground: '#0b0d18', sun: '#9fb2ff', sunI: 0.2, env: 0.4, fog: '#17193c', fogSun: '#262650', fogD: 0.00085, exp: 1.24, cloudLit: '#3a3d70', cloudShade: '#0c0e22', stars: 0.8, bloom: 1.14, tint: '#c8cdfa', lift: 0.012, glow: 0.22 },
  ],
};
```

**Clouds:** `baseCloud` is 0.22 unless an event sets it.

**The sun and moon** (ATMOSPHERE §5.2, adopted; P7's tests):
- recipe D at s 800 on the causeway: the sun within 1.5° of the Campanile's bearing (6.48 h);
- the moon at 273° in recipe G and at 90° in N.

### 11.2 Fog, haze and the horizon (ATMOSPHERE §5.3–5.5)

- **Fog density comes from each key** (`fogScale` 1).
- **The skyline haze** (ATMOSPHERE §5.4's GLSL) is the skyline batch's material (P2). It uses 0.5 × the total density until R3 lands. Test: the skyline at 2.2 km is fogged 45 % or less at 17.9 h.
- **No `backdrop`.** The built `BackdropDef` is a volcano only.
- **The Alps and the Euganean Hills** are **the low horizon ring** (ATMOSPHERE §5.5's fallback), one draw on every preset:
  - the Alps' crest 1.4–2.1° high from 300° through north to 60°, with `VENICE_ALPENGLOW` on the snow at low sun;
  - the Euganean crest table to the west-south-west, where the sunset sun sinks.

### 11.3 The event recipes (`sky.ts`: ATMOSPHERE §6.1, verbatim but for one number)

```ts
// A. sunset (LAYOUT 2.10), Laguna d'Oro, 3 laps. Ends at 19.0, before the engine's moon swap (5.2)
{ from: 18.55, to: 19.0, sunYaw: -0.35, baseCloud: 0.22, weather: [{ t: 0, wet: 0, rain: 0, cloud: 0, fog: 0.05 }] },
// B. golden sprint, Ponte Lungo: the skyline grows ahead, lit gold, the sun behind the car
{ from: 17.6, to: 18.6, sunYaw: -0.35, baseCloud: 0.2 },
// C. golden circuit, Laguna d'Oro, 2 laps
{ from: 17.9, to: 18.7, sunYaw: -0.35, baseCloud: 0.28 },
// D. dawn mist (caligo), Ponte Lungo: the sun on the Campanile's spire at s 800, the mist lifting by the city
{ from: 6.3, to: 7.1, sunYaw: 0.3, baseCloud: 0.15, weather: [
  { t: 0, wet: 0.2, rain: 0, cloud: 0, fog: 0.55 }, { t: 0.3, wet: 0.15, rain: 0, cloud: 0, fog: 0.35 },
  { t: 0.6, wet: 0.05, rain: 0, cloud: 0, fog: 0.08 }, { t: 1, wet: 0, rain: 0, cloud: 0, fog: 0 }] },
// E. storm clearing (temporale), Laguna d'Oro, 3 laps: rain on laps 1-2, the rainbow on lap 3
{ from: 16.4, to: 17.8, sunYaw: -0.35, baseCloud: 0.3, weather: [
  { t: 0, wet: 0.3, rain: 0.2, cloud: 0.7, fog: 0.1 }, { t: 0.15, wet: 1, rain: 0.95, cloud: 1, fog: 0.3 }, // rain 0.95, not 0.9: the card reads Storm (12.1)
  { t: 0.45, wet: 1, rain: 0.8, cloud: 0.95, fog: 0.25 }, { t: 0.62, wet: 0.9, rain: 0.25, cloud: 0.6, fog: 0.1 },
  { t: 0.75, wet: 0.6, rain: 0, cloud: 0.4, fog: 0 }, { t: 1, wet: 0.3, rain: 0, cloud: 0.3, fog: 0 }] },
// F. bora noon (time attack), Laguna d'Oro: crystal air, the Alps sharp, chop on the Bacino
{ from: 11.6, to: 12.1, sunYaw: -0.35, baseCloud: 0.12, weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.15, fog: -0.25 }] },
// G. dusk (blu veneziano), Laguna d'Oro, 3 laps: the lamps come on, the moon ahead on the Piazza and R2
{ from: 19.2, to: 20.4, sunYaw: -0.35, baseCloud: 0.18 },
// H. acqua alta (drift), Laguna d'Oro: sirocco, a pearl sky, water in the Piazza
{ from: 10.0, to: 10.6, sunYaw: -0.35, baseCloud: 0.55, weather: [
  { t: 0, wet: 0.85, rain: 0.12, cloud: 0.7, fog: 0.25 }, { t: 1, wet: 0.8, rain: 0.05, cloud: 0.62, fog: 0.2 }] },
// N. Notte dei Fuochi (night), Laguna d'Oro, 3 laps: fireworks, the moon over the Lido ahead on the start straight
{ from: 21.6, to: 22.4, sunYaw: 2.74, baseCloud: 0.12, weather: [{ t: 0, wet: 0.1, rain: 0, cloud: 0, fog: 0.08 }] },
```

**Wet grip** is `lerp(1, 0.72, wet)`: E reaches 0.72, H 0.76 and D 0.94.

**F's `fog: -0.25` stays verbatim.** P7's test checks that `evaluate()` gives a finite fog density ≥ 0 for it. If the engine clamps it to 0, F is merely clear.

**Temporale's rainbow lands on lap 3's Volo**, because progress follows the leader: 0.9217 = 17.69 h, at lap 3's lip.

### 11.4 Weather, particles and small life (ATMOSPHERE §7–8, adopted with these limits)

Mist, the rainbow and the flood film switch on from the atmosphere state the extra's `update(time, atm)` receives; no `EventDef` field is needed. Photo mode at other hours may show them, and that is fine.

| Effect | When | Counts by preset | Draws |
|---|---|---|---|
| **Mist sheets** (caligo) | D, E, H | 120 × 40 m sheets: 8 / 24 / 32 / 40 (Low / Medium / High / Ultra) | 1 |
| **Rainbow** | laguna, hour 17.2–17.9, rain falling under 0.3 after it was over 0.6 | ATMOSPHERE §7.2's formula and colours. Test: top 18–26° up, bearing within 25° of the nose at lap 3's Volo | 1, every preset |
| **Acqua alta film** | laguna, hour 10.0–10.6, wetness ≥ 0.75 | a 190 × 72 m sheet at y 2.06 over the Piazza, `#5a6e66`, opacity 0.75; Low has no passerelle | 1 |
| **Passerelle** | with the film | about 40 timber walkways × 12 triangles | 1 |
| **Fireworks** | laguna, hour ≥ 21 | barges at (300, 330), (420, 340) and (520, 300); 1,000 / 2,500 / 4,000 / 5,000 sparks. **Photosensitivity cap: no large white flash more than 3 times a second; cap each burst's size** | 2 |
| **Birds** | always | gulls 24 (+8 perched), pigeons 60, swallows 16, bats 8 (at night), × 0.4 / 0.7 / 1 / 1.3 | 1 |
| **Leaves and fluff** | as ATMOSPHERE §8.3 | | 0 (they join the birds' draw) |

### 11.5 Windows and monuments (ATMOSPHERE §9.4–9.5)

- **Windows:** lit shares come from §6.1, through `veniceUniforms.litShare`.
- **Monuments are floodlit** through the atlas's flood rows, scaled by `lights`: the Campanile, the Basilica, the Palazzo dei Rombi, Bonaccia's dome, the Torre del Globo's globe (it blooms), the columns and the Chiesa dell'Isola.

### 11.6 Lamps, glows and streaks (ATMOSPHERE §9.1–9.3)

- **Lamp heads** come from `lampPosts(track)` (P1); P6 draws the posts.
- **Glows:** one billboard draw, using `VENICE_LAMP`. 250 on Medium, High and Ultra; 120 on Low. They cover the lamp heads, the gate pylons' two lanterns (§13.1) and the Porta di Terra's 5 cable lanterns (`#ffb060` × 2.4, ATMOSPHERE §9).
- **Streaks:** one draw of water reflections under the lamps by the water. 24 / 64 / 96 / 96.
- **Beacons and the lighthouse cone:** one draw. Isola del Faro, San Giorgio's lantern, the channel bricole and the training ship's lights (recipe N).

All of them show at dusk and at night only (`lights > 0.05`). There are no road light pools (R2).

### 11.7 Signs (ATMOSPHERE §9.7, changed)

There is **no lettering anywhere**. Shop and café signs are plain colour panels or simple neon shapes (a gondola, a cup, a key), in the atlas's sign cells.

### 11.8 Sound (`audio.ts`; ATMOSPHERE §10, cut to the built API)

The built `CityAudio` (since 8 December) names each city's places; each place has a baked bed, `amb_<place>`.

```ts
export const AUDIO: CityAudio = {
  places: ['venice_canal', 'venice_lagoon'], // the beds amb_venice_canal and amb_venice_lagoon (ATMOSPHERE 10.3)
  place: (r) => (r.id === 'venice-ponte' ? 'venice_lagoon' : 'venice_canal'),
  beds: (r) => (r.id === 'venice-ponte' ? { water: 0.45, trees: 0.15 } : { water: 0.3, trees: 0.1 }),
};
```

- The places carry the city's name, because the game merges every city's places into one set: a plain `canal` could collide with another city's.
- **The two beds are the lead's to make.** They need two entries in `scripts/gen-sfx.ts`'s `SOUNDS`, with ATMOSPHERE §10.3's prompts, and a run with the sponsor's key. P1 writes both entries (id, 20 s loop, prompt, use) into `docs/cities/venice/ENGINE-CHANGES.md` as a request; Venice never edits the script or `public/*/index.json`.
- **Until they exist,** the engine's synthesized water and wind beds play at full level. That is the shipping fallback, and it is fine.

**Cut:** the procedural bells, gulls, gondola creaks and lapping slaps (they need R6). The bell-toll sound effect waits for R6 too.

**Sound stays off in every test.** No test creates an audio node.

### 11.9 The canal overlay (optional, M3)

Only if the budget allows (§3.4). P7 builds it last, behind a constant `CANAL_OVERLAY = false` by default.

---

## 12. Events, career, radio (P1 writes them verbatim at M1; P8 times them)

### 12.1 The Coppa della Laguna (`venice-cup`, bonus 15,000)

**The contract's rules** (GAMEPLAY §1):
- Every Venice race is career race 4 or later: eff 0.935.
- Only P1 advances. Non-race events need Gold.
- The fourth medal is Zenith.
- Classes are `['A', 'B', 'C', 'D']`, as Japan's.

**The championship:** `{ id: 'venice-cup', name: 'Coppa della Laguna', blurb, classes: ['A', 'B', 'C', 'D'], unlock: 3, events: [the five below, in order], bonus: 15000 }`. The `unlock` is a placeholder: the lead sets it with the career order. The blurb is one plain sentence (a day on the lagoon, from the golden arrival to the fireworks).

| # | id | Name | Type | Route | Laps | Sweep | Rivals | Targets (ms) | Reward |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `venice-arrivo` | Arrivo | sprint | venice-ponte | 1 | B | mags, dario, nyx, rook, pia | [0, 0, 0, 69000] provisional | 4,000 |
| 2 | `venice-acqua-alta` | Acqua Alta | drift | venice-laguna | 2 | H | none (solo) | drift scores set from the pilot's score (P8) | 4,500 |
| 3 | `venice-temporale` | Temporale | circuit | venice-laguna | 3 | E | celeste, pia, mags, nyx, dario | [0, 0, 0, 212000] | 6,000 |
| 4 | `venice-ultimo-raggio` | L'Ultimo Raggio | sunset | venice-laguna | 3 | A, `deadline: 19.0` (= `sweep.to`) | none | [236000, 212500, 196000, 183000] | 8,000 |
| 5 | `venice-notte-dei-fuochi` | Notte dei Fuochi | circuit | venice-laguna | 3 | N | mags, nyx, celeste, dario, rook | [0, 0, 0, 185500] | 15,000 |

**`TIME_TRIALS`** (exported data; the starter car, the albatross):

| Route | Laps | Sweep | Targets (ms) |
|---|---|---|---|
| venice-laguna | 2 | F | [159000, 143000, 132000, 123500] |
| venice-ponte | 1 | D | provisional [88000, 79000, 73000, 68000] |

**Blurbs:** one plain sentence per event, about the light and the moment (no jokes about sacred places).

**Targets:**
- P8 re-times every target with `scripts/time-events.ts` once the routes and placements are in:
  - races: [0, 0, 0, 0.98 × the pilot];
  - the sunset event: [1.25, 1.125, 1.04, 0.97] × the pilot (`TIME_TRIALS` records the same ladder, as data);
  - all rounded to 500 ms.
- Arrivo's target and the sprint's time trial stay provisional until the contract's crest flights land (today the R3 hop ends in a respawn).

**Through the day** (the brief: each city pins its cup's order in its own test). The cup opens with a golden-hour showcase, then starts the day again, as the Kagami Cup does: Arrivo ends at 18.6, then Acqua Alta 10.6, Temporale 17.8, L'Ultimo Raggio 19.0 and Notte dei Fuochi 22.4. After the opener, no event ends before the one before it.

**Weather labels** (`weatherLabel`, pinned in Venice's test): Arrivo Clear, Acqua Alta Low cloud, Temporale Storm (needs E's 0.95, §11.3), L'Ultimo Raggio Clear, Notte dei Fuochi Clear.

**The time trials** are the contract's (docs/GAMEPLAY.md B6): `ttEvent(routeId)` builds them from each route's first non-sunset event, and `scripts/tt-targets.ts` writes their targets into `src/game/ttTargets.ts`. Both are the lead's files; Venice never writes them. `TIME_TRIALS` is the pilot data the lead needs, and the skies are F and D only with R11.

### 12.2 Radio (`radio.ts`, Japan's format; GAMEPLAY §10 verbatim, all spoken by Tess)

| Group | Line |
|---|---|
| `start_venice-arrivo` | "Golden hour over the lagoon. Fly the Passerella, then the Volo brings you home." |
| `start_venice-ultimo-raggio` | "Three Volos before the sun goes. Every one is a medal." |
| `start_venice-notte-dei-fuochi` | "Last race of the tour. They've saved the fireworks for you." |
| `gateAhead_venice` | "Kicker's up on the Zattere. Stay off the brakes till the lip!" |
| `gateRefused_venice` | "Too slow for the Volo. The Punta's next: brake now!" |
| `rampAhead_venice-laguna` | "Ponte Grande, the big one. Keep it straight." |
| `rampAhead_venice-ponte` | "Ramp ahead. Hit it straight, then ease off. The wing does the rest." |
| `glideClean_venice-laguna` | "Under the globe and onto the Molo. The whole Bacino saw that." |
| `glideClean_venice-ponte` | "That's how you arrive in Venice." |
| `glideRough_venice` | "Lean right as you cross the quay: the Molo runs east." |
| `landPerfect_venice` | "Straight down the Molo. That's the Volo." |
| `driftZone_venice-laguna` | "Campo dei Remi. Slide it: points count double." |
| `driftZone_venice-ponte` | "Porta di Terra. Drift the gate!" |
| `win_venice-notte-dei-fuochi` | "Ten cities. And you finished it on the Molo." |

**Format:** Japan's, `const L = (id, who, text): RadioLine => ({ id, who, text })`, with ids `tess_ve_<group>_<n>` (for example `tess_ve_start_arrivo_1`) and `who: 'tess'`.

**`RADIO_PENDING`:** `gateAhead_venice`, `rampAhead_venice-laguna`, `rampAhead_venice-ponte` and `landPerfect_venice` use plain groups the gameplay contract adds (`gateAhead`, `rampAhead`, `landPerfect`), which `tests/radio.test.ts`'s `PLAIN` doesn't list yet. They live in an exported `RADIO_PENDING`, and move into `RADIO` only once `PLAIN` has them. Until then the `CityDef`'s `radio` is `RADIO` alone, so the shared radio test passes unedited. The other ten lines use existing groups and scopes (event ids, route ids and `venice`).

There are no lines for Rook or Pia. The "Ten cities" line assumes Venice ends the tour, and the lead sets the order. If Venice isn't last, use "Fireworks over the Bacino, and every one of them is for you." P8 checks at integration.

---

## 13. Race day (P8)

### 13.1 The gate's dress and the Punta's boards (`raceday.ts`, `art/raceday/`)

The built `CityKit` has no gate, gantry or road-end slots, so Venice dresses its gate with its own props.

**The spots** are `GATE_DRESS` in `places.ts` (P1). They were measured with `gp/synth-pylons.ts` against both routes and both `landLat` variants:

| Item | Centre (x, z) | r | Height | Where | Margin beyond the corridor* | Off the Volo lines − r |
|---|---|---|---|---|---|---|
| North pylon (`pylon-globo`) | (−438, 170) | 2.2 | 9.8 | the Zattere's quay, left of the road; C s 2005, S s 2932 | 8.2 m | 29.7 m |
| South pylon (`pylon-globo`, `water: true`) | (−432, 214) | 2.2 | 9.8 above the water | on a stone base in the Giudecca Canal, right of the road; C s 2011, S s 2938 | 12.1 m | 20.6 m |
| Board 1 (`board-punta`) | (−410, 170) | 0.8 | 2.4 | inside the Punta corner; C s 2043, S s 2970 | 7.8 m | 19.6 m |
| Board 2 (`board-punta`) | (−405, 168) | 0.8 | 2.4 | inside the corner; C s 2059, S s 2988 | 6.0 m | 19.7 m |

\* The corridor is the asphalt plus the 2.6 m shoulder; check-world needs 4 m.

- **The pylons** stand 15–20 m before the lip (C s 2025, S s 2952), one each side of the road. The car drives between them, then launches.
  - They are under 10 m tall, so the 28.6 m rule doesn't apply. They keep 12.6 m + r from both lines.
- **The boards** stand after the lip and before the corner's peak (C s 2063, radius 20 m), on the inside (left) only (L7). A player who reaches them has already flown or been refused.
- **The fabric** keeps 3 m clear of every spot (P4 reads `GATE_DRESS`).

**The pylon** is LANDMARKS §11's, shortened to stay under 10 m (about 400 / 60 triangles):
- a rusticated Istrian base, 3 × 3 × 2.0 m;
- a 2.2 m square shaft, 4.6 m tall with rusticated corners;
- a 0.35 m cornice and a 0.45 m drum;
- a gilded globe, r 0.95, its centre at 8.35 m;
- a small bronze sail vane on top, 0.45 m. It stays still (the ArchBatch is static); the pennant on it waves instead;
- a lantern under the globe (P7 adds its glow at night).

The south pylon's base runs down to the canal bed under the water. It is registered with `y: 0` (the water) and `water: true`, so its height is measured from the water and its top stays under y 9.8. (Without `y`, the engine would measure from the lowest ground under it, the canal bed.)

**The boards:** a 1.6 × 1.2 m panel of red-and-white chevrons pointing left, on two posts, 2.4 m to the top. No digits and no text.

**What the gate does not get:**
- no festoon across the road (§5.2);
- no gantry recolour: the built kit has no gantry slot, so the start gantry stays the shared one.

**Registration:** the four spots are check-only `FixedProp`s from `racedayFixed(track)`: kind `pylon-globo` (`radius` 2.2, `height` 9.8) and kind `board-punta` (`radius` 0.8, `height` 2.4). Both kinds are in `CHECK_KINDS`. P8 draws them as `ArchPiece`s. Both routes pass the gate, so both get all four.

**The pennant extra** (P8; 1 draw on every preset) is double-sided cloth quads that wave in the vertex shader with `uTime` and `wind`:
- three great banners on the flagstaffs FL, plain red with a gold border and no emblem, at the staffs' tops from `LM.FL`;
- a short swallow-tail pennant in `#8e1b1b` and `#d4af37` on each pylon's vane.

### 13.2 The Volo's tuning (`VOLO_TUNING`)

`VOLO_TUNING = { landLat: -3, share: true, flare: 1 }` (§2.3, C1 and C2).
- P8 writes `landLat` and `share` into both routes' gate defs only once the contract's `WingGateDef` has the fields. The type-checker refuses them before that.
- `flare` belongs to the contract. Venice records the value its numbers were measured with.
- When C1 lands, P8 re-pins §4.5's gate numbers with `landLat −3` (the target moves 3 m north) and turns on the landing tests (§16).

### 13.3 Replay set pieces (`SET_PIECES`, data until R1)

GAMEPLAY §5.2 is adopted. `raceday.ts` exports the set pieces per route as `{ s, kind, at? }`; the director uses them once R1 lands.

| Route | s | Kind | Camera spot (world) | Frame |
|---|---|---|---|---|
| venice-laguna | 200 | `low` | (230, 2.6, 130), 0.6 m above the Riva's stone | west: the pack coming off the Fanali hop, the prisons and the Palazzo dei Rombi right, the Bacino left |
| venice-laguna | 1135 | `tunnel` | the Arco della Sera's west mouth | east: cars bursting out of the arch's shadow, the Basilica at the far end |
| venice-laguna | 1261 | `crane` | (−333, 40, −120), over water | south: R2's climb between the shops, Ring C, Bonaccia's dome beyond |
| venice-laguna | 2025 | `glide` | the Volo sequence (below) | |
| venice-ponte | 500 | `low` | (−2006, 0.5, −720), at water level north of the causeway | the pack coming off La Passerella, the Isola del Faro beside them |
| venice-ponte | 1052 | `tunnel` | (−1500, 3, −742), on the north shoulder inside the Porta di Terra | back west as the pack funnels through |
| venice-ponte | 2420 | `crane` | (−690, 30, −150), over the Rio di San Polo | south-east along R3's flight through Ring D |
| venice-ponte | 2952 | `glide` | the Volo sequence | the sprint's last 10 s |

**The Volo sequence** (the `glide` set piece):
1. **The lip,** 1.5 s before to 0.5 s after: low at the road's edge at (−412, 2.6, 178), looking west-south-west along the Zattere (into the sun in recipe A). GAMEPLAY put it at (−412, 2.6, 160). It moves to the road's edge because from there the north pylon would hide the approaching car.
2. **u 0.1–0.45:** `glideSide`, 10.5 m right of the car, 3 m ahead and 2.2 m below, FOV 44. The car is framed against the Punta, with the globe above and behind it.
3. **u 0.45–0.8:** the chase framing, with the Campanile about 9° left of the nose.
4. **u 0.8 to 1.5 s after touchdown:** `glideFront` from (−200, 2.6, 108), low in the landing crowd, looking west.

**The tour's last replay** (only if Venice ends the tour): after a win in Notte dei Fuochi, the results replay starts at lap 3's Volo. This needs R1; without it, the director chooses.

**`TITLE_SHOT`** (data; the title shows the first city's grid): `{ route: 'venice-laguna', side: -1, lookUp: 0.2, hour: 18.6, sunYaw: 0.16, baseCloud: 0.22 }`. It looks west from the Molo at the columns, the Libreria, the globe and Bonaccia's dome against the sunset (LAYOUT 4.5, ATMOSPHERE 6.1).

### 13.4 Photo spots (`PHOTO_SPOTS`, data)

GAMEPLAY §6 is adopted with §14's names. Photo mode reaches 40 m from the car, and the hour is the event's. P8 uses these spots for the screenshots.

| # | Pause | Look | Best event | In frame |
|---|---|---|---|---|
| 1 | the circuit grid, beside the car | left, north | Notte dei Fuochi | the Campanile d'Oro just right of the Colonna del Timoniere; the Colonna del Cavalluccio before the Palazzo dei Rombi's arcade; the crowd |
| 2 | the Volo at u 0.3, the camera 25 m to the right | back at the car | L'Ultimo Raggio, lap 1 | the car mid-air under the Torre del Globo's globe, Bonaccia's dome behind, the low sun |
| 3 | the Volo at u 0.5 | down the line | any | the whole waterfront, the car small over the water, the flotilla below |
| 4 | Ring B at u 0.58, behind the car | through the ring | Temporale, lap 3 | the Campanile in the ring, the rainbow ahead-left |
| 5 | R2, 30 m into the flight | back at the car | L'Ultimo Raggio | the car flying at the lens over the Grand Canal, the shops, the sun behind the camera |
| 6 | the Piazza, C s 1150 | east, back at the arch | L'Ultimo Raggio | the car bursting out of the Arco della Sera's shadow, the Basilica's domes beyond |
| 7 | the Fondamenta dei Greci, C s 480 | east, across the rio | Temporale | the Torre Pendente, moored boats, laundry, rain |
| 8 | the causeway, S s 800 | east, along the road | the ponte time trial in D (needs R11); otherwise Arrivo | the sun on the Campanile's spire and the mist lifting (D), or the gold skyline (B) |
| 9 | the Riva, C s 250, low | east | Notte dei Fuochi | the moon over the Lido; fireworks 34–77° to the right and 19–40° up; lamp streaks; the training ship lit |
| 10 | the Piazza, C s 1050 | east | Acqua Alta | the flooded paving reflecting the arcades, the Basilica and the Campanile; the passerelle |
| 11 | the Molo, C s 2405 | west | Notte dei Fuochi | a car touching down in front of the crowd, the globe and Bonaccia lit behind |
| 12 | the sprint's stop, (25, 2.3, 56) | north | Arrivo, after the finish | the car on the Piazzetta, 85 m from the Campanile |
| 13 | La Passerella mid-flight, the camera 25 m to the left | back at the pack | Arrivo | six cars in the air over the causeway, the lighthouse behind them, the low gold sun |

### 13.5 TV bands

The TV planner never puts a camera inside a band (GAMEPLAY §5.2).
- **P3** adds the Campanile d'Oro (12 × 12 m, 98 m), the Torre del Globo, the two columns, the Arco della Sera's piers and the Portici's arcade piers.
- **P4** adds the Porta di Terra's towers.
- **P5** adds every bridge's arch.

Each module adds its bands through `ctx.addBands`, and P2's batch extra returns them all as its `bands`. Registered props (the landmarks' check-only props, the fabric near the road, the pylons) block cameras already. P8's test checks that GAMEPLAY's five bands are present.

### 13.6 Measuring and screenshots (P8)

**The plan** is `docs/cities/venice/measure-plan.json`, in `scripts/measure.mjs`'s fields:

```json
[
  { "name": "grid-notte-medium", "quality": "medium", "event": "venice-notte-dei-fuochi", "at": "race", "s": 0 },
  { "name": "grid-notte-low", "quality": "low", "event": "venice-notte-dei-fuochi", "at": "race", "s": 0 },
  { "name": "grid-notte-high", "quality": "high", "event": "venice-notte-dei-fuochi", "at": "race", "s": 0 },
  { "name": "volo-medium", "quality": "medium", "event": "venice-ultimo-raggio", "at": "race", "s": 2000,
    "cam": { "pos": [-321.1, 13, 158.3], "look": [-224.1, 2.5, 121.1], "fov": 60 } },
  { "name": "r2-medium", "quality": "medium", "event": "venice-ultimo-raggio", "at": "race", "s": 1261 },
  { "name": "passerella-medium", "quality": "medium", "event": "venice-arrivo", "at": "race", "s": 430 },
  { "name": "causeway-medium", "quality": "medium", "event": "venice-arrivo", "at": "race", "s": 800 },
  { "name": "acqua-alta-medium", "quality": "medium", "event": "venice-acqua-alta", "at": "race", "s": 1050 },
  { "name": "piazza-dusk-medium", "quality": "medium", "event": "venice-ultimo-raggio", "at": "race", "s": 1050, "hour": 19.6 },
  { "name": "riva-notte-medium", "quality": "medium", "event": "venice-notte-dei-fuochi", "at": "race", "s": 250 },
  { "name": "postcard-medium", "quality": "medium", "event": "venice-ultimo-raggio", "at": "race", "s": 0,
    "cam": { "pos": [140, 32, 395], "look": [0, 20, 80], "fov": 50 } },
  { "name": "title-arrivo-low", "quality": "low", "event": "venice-arrivo", "at": "title" },
  { "name": "title-arrivo-medium", "quality": "medium", "event": "venice-arrivo", "at": "title" },
  { "name": "title-arrivo-high", "quality": "high", "event": "venice-arrivo", "at": "title" }
]
```

- The five budget views (§17.2) are `grid-notte-medium`, `volo-medium`, `r2-medium`, `passerella-medium` and `acqua-alta-medium`; the grid is also measured on Low and High. Every Medium race shot must meet §17.2's targets.
- Run at most 2 browsers at once.
- Report each milestone's Medium grid and mid-race numbers (the brief's report format).

**The screenshots** (at most 8 JPEGs, quality 80, ≤ 300 kB each, in `docs/cities/venice/shots/`, overwritten at each milestone):
1. `grid.jpg`, the circuit grid at night;
2. `passerella.jpg`;
3. `volo.jpg`, the Volo's midpoint view;
4. `postcard.jpg`, the Molo from San Giorgio (LANDMARKS' `view-postcard`);
5. `r2.jpg`;
6. `piazza-dusk.jpg`, the Piazza westbound at dusk (LANDMARKS' `view-piazza-west`);
7. `acqua-alta.jpg`;
8. `riva-notte.jpg`, the fireworks and the lamp streaks.

Look at every shot against this file before each report (the brief's step 4).

### 13.7 The career card's land (`art/raceday/postcard.ts`)

The built `CityArt.postcard?(theme, scene)` draws a route's land on its career card, over the event's sky and water. Japan's `postcard.ts` is the model.
- **`canals` (the circuit):** the Bacino seen from San Giorgio. The Molo's quay line low across the card; the two columns; the Palazzo dei Rombi's long block to their right; the Campanile d'Oro rising left of centre with the Basilica's domes behind; Bonaccia's dome and the Torre del Globo's globe to the left.
- **`causeway` (the sprint):** the city across the lagoon from the causeway. The arcade's low arches running into the card from the left; the long roofline, with the Campanile d'Oro and four or five campanili; the Isola del Faro's lighthouse on the right.
- Silhouettes only, in the scene's `land` and `near` colours shaded toward its `haze`. A gold glint on the globe and the spire at golden hours; lit windows and lamps when `night`. No lettering.
- Any other theme draws nothing.
- **Test (P8's block):** record the calls on a proxy context, as `tests/postcard.test.ts` does: both themes draw, they differ from each other, and an unknown theme draws nothing.

### 13.8 Docs (P8)

- `DECISIONS.md`: every place the build departed from this file, and why.
- `CHANGELOG-ENTRY.md`: the player-facing entry for the lead.
- `ENGINE-CHANGES.md`: P1 writes EC1 and EC2; P8 checks it at M3.

---

## 14. Names and originality

**The rule** (BUILD-BRIEF, clarified on 7 December):
- Real geography keeps its real names.
- Every route, event, cup, building, bridge and venue gets an invented name.
- Famous modern buildings are never copied. Historic monuments may be stylised and re-proportioned.
- There is no lettering anywhere.

**Real geography (kept):** Venice, the lagoon, the Bacino, the Grand Canal, the Giudecca (island and canal), San Marco, Dorsoduro, Castello, Cannaregio, San Polo, the Zattere, the Molo, the Riva, the Punta, San Giorgio (the island), the Lido, Sant'Elena, the Giardini di Castello, the Alps and the Euganean Hills. Also the rii, fondamente and campi by their place names: the Rio di Palazzo, the Rio dei Greci, the Rio di San Polo, Rio Foscari, the Rio dell'Arsenale, the Fondamenta dei Greci, San Lorenzo, the Riva del Vin and Campo San Polo.

**Renamed buildings** (source name → the name in the game):

| Tag | Source name | In the game |
|---|---|---|
| DP | Palazzo del Doge | Palazzo dei Rombi |
| DO | Dogana da Mar | Magazzini della Punta |
| DT | the Dogana's tower | Torre del Globo |
| ZA | San Zaccaria | Chiesa dei Marinai |
| LT | the campanile dei Greci | Torre Pendente |
| AS | the Arsenale gate | Torri della Darsena |
| ZT | the Gesuati church | Chiesa delle Due Torri |
| FR | the Frari | Ca' dei Mattoni |
| SG | the church on San Giorgio | Chiesa dell'Isola |
| RE | the Pietà | Chiesa della Riva |
| GR | the Giardini Reali | Giardini del Molo |
| PN, PS | the Procuratie | Portici Nord, Portici Sud |
| VI | Villa Foscolo | Villa Brentella |
| C1, C2 | the columns | Colonna del Timoniere, Colonna del Cavalluccio |
| GU | the brick mill | Il Granaio (the critic: "Mulino Rosso" is the Italian form of a famous cabaret's trademarked name) |

**Invented names, kept from the sources:** Laguna d'Oro, Ponte Lungo, Coppa della Laguna, Arrivo, Acqua Alta (the event), Temporale, L'Ultimo Raggio, Notte dei Fuochi, Campanile d'Oro, Basilica delle Cinque Cupole, Torre dell'Ora, Arco della Sera, Santa Maria della Bonaccia, Il Voto, Ponte Grande, Ponte di Legno, Ponte dei Fanali, Ponte delle Sfide, Ponte del Silenzio, Isola del Faro, Porta di Terra, Campo dei Remi, La Passerella, Il Volo della Dogana, Palazzo delle Lanterne and Ca' Dorata.

**Rules for the art** (LANDMARKS §15 and LAYOUT 4.7, adopted):
- **No lettering** of any kind: no words, numbers or monograms on signs, banners, boats, the train, boards or screens. Signs are colour panels or simple shapes (§11.7). Mosaics are abstract, with no figures and no lettering.
- **No civic emblems.** No winged lion anywhere: the two lions are wingless, and the flags and banners are plain.
- **Generic transport:**
  - the vaporetti are white with a green band, with no livery or numbers;
  - the train is slate with a cream band, with no operator's livery;
  - the training ship is generic, white with one blue band.
- **No modern designs.** The station is a generic low hall. No 20th- or 21st-century bridge is copied. The mill has no clock and no name.
- **Re-proportioned monuments:**
  - the Campanile carries a winged sea-horse vane;
  - the Basilica carries bronze gulls;
  - the columns carry a helmsman and a sea-horse;
  - the clock tower shows stars and a sun.
- **No brands and no billboards** (`props.brands` stays empty). Nothing is copied from another game.

**In the code,** ids and kinds use the invented names or plain words (`venice-ponte-grande`, `pylon-globo`). The source tags (DP, DO, DT…) stay as tags.

---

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

**After the critic:** rows 5 (R3's place), 14 (R10) and 15 (the draw plan) are superseded by §4.3, §2.3 and §6.3–§6.5; section 20 lists why.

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
- The land: quay height 2.0; the canal bed −2.6 at (−328, 40); the lagoon bed −3.4 at (0, 250); the mainland 3.0; `waterAt` 0 in the canals and the lagoon, `null` on the quays; `fine` false.
- Every `LM` box that LAYOUT's table puts on land stands on land; AS is registered `water: true`. `landmarkChecks` passes `CLEAR` on both Volo variants.
- `VOLO_LINES` matches both routes' built gates (lip and target) within 0.5 m, and `clearFailures` flags a test item at each of §5.1's limits.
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
- The ArchBatch's merged cells hold every piece the modules added (vertex counts match).
- LOD: 10 % hysteresis, switched per cell.
- The shadow proxies are on layer 7 only.
- At most 72 cells.
- `litShare` is 22, 34 and 38 % at dusk, evening and night.
- No `BatchedMesh` anywhere in Venice's Tier 1 art (search the built scene graph).
- The packed attributes (§6.5) survive the merge: `aCell` and `aFlood` read back per vertex.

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

## 17. Budget and cuts

### 17.1 Venice's share on Medium, by piece (estimate; recast by the critic)

The first draft put the engine's "common" pieces at about 93 draws, far too low. Japan, measured on Medium with `scripts/measure.mjs` on 7–8 December, spends 149–280 draws and 457k–937k triangles a frame; in its busiest view the base alone (terrain 31 draws and 300k triangles, road 30 draws, six cars about 130 with their shadows, sky, water and the rest about 40) is about 230 draws. The base moves with the cars in view, so this file budgets **Venice's own share**, and P1 measures the base at M1 (§18).

| Piece | Draws | Notes |
|---|---|---|
| ArchBatch (merged cells) | 12–20 | §6.3 |
| its shadow proxies | 1–4 | shadow pass |
| Skyline sectors | 2–4 | |
| Props (merged cells), and their shadow copy | 3–6 + 1–3 | furniture and fixed trees |
| Movers | 3 | vaporetti, gondolas, launches |
| Trees (the one scenery kind) | 3–6 | the engine draws one instanced mesh per visible cell that has trees, plus its caster set; Venice's trees grow only in the campi, gardens, parks and islands |
| Cypresses, and their shadow | 0–2 | the mainland and the islands only |
| Atmosphere extras | 2–6 | mist, rainbow, flood film, fireworks, glows: never all at once |
| Gameplay: rings, boost flames, La Passerella, crowds | 2–4 | the contract's |
| **Venice's share** | **≈ 30–55** | the target is ≤ 50 draws and ≤ 220k triangles at every view (§17.2) |

Venice's terrain is cheap with `fine` off (§3.2): flat islands give 132k (circuit) and 231k (sprint) triangles in the whole near ring on Medium, about a third of it in view, against Japan's 300k in one view.

### 17.2 The five budget views

| View (Medium) | Venice's share: draws | Venice's share: triangles |
|---|---|---|
| The circuit grid on the Piazzetta, 6 cars (Notte) | ≤ 50 | ≤ 220k |
| The Volo at u 0.5, 6 cars | ≤ 50 | ≤ 220k |
| R2 over the Grand Canal | ≤ 45 | ≤ 200k |
| The causeway at La Passerella, 6 cars | ≤ 35 | ≤ 150k |
| Acqua Alta in the Piazza (1 car) | ≤ 45 | ≤ 200k |

**Targets** (P8 measures them with the measure plan, §13.6; the share is the frame minus P1's base at the same view):
- **Venice's share** as above on Medium; on Low ≤ 40 draws and ≤ 140k triangles; on High ≤ 60 draws and ≤ 320k.
- **The totals** against the brief: about 200 draws and 625k triangles on Medium, at the grid and mid-race with a full field. Where the base alone breaks them (Japan's does in its busiest views), P8 reports it with the base's numbers and the lead decides; Venice answers for its share.
- **Frame time:** 60 fps on Medium in the playtest's frame-rate check.

**Over a target,** cut in this order:
- triangles: the fabric's LOD0 distance (0.6 → 0.5 × the scenery distance), the movers' gondolas, then the campanili's LOD0;
- draws: the barene, the wakes, then the cypresses' shadow.

**Other budgets**
- **VRAM:** the two atlases, about 28 MB with mipmaps (7 MB on Low), plus the merged cells' buffers, 30–60 MB (§6.5).
- **Download:** Venice adds no files: every texture is painted at load. The two ambience beds, if the lead bakes them, are the lead's (§11.8). The first frame stays under 40 MB, the build under 150 MB.
- **CPU:** the ArchBatch's LOD switch under 0.2 ms a frame on Medium (§6.5).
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

**Sized to the brief (the critic).** The first plan came to 55–70 agent-hours, about 7–9 agent-days; the brief allows about 1.5–2. Most geometry already exists as prototypes to port (`lm/kit.ts`, `lm/cells.ts`, `lm/heroes.ts`, `lm/kits.ts`, `atmo/tints.ts`, `sim/`), P2's second draw path is gone (§6.5), and the Tier 2 list below is cut. Tier 1 comes to about **2.1 agent-days**:

| Package | Tier 1 effort (agent-days) | Workflow |
|---|---|---|
| P1 Data, land, routes and the skeleton | 0.35 | A |
| P2 The look core (merged cells only) | 0.25 | A |
| P3 Landmarks | 0.35 | B |
| P4 Cityscape | 0.3 | A |
| P5 Waterfront | 0.3 | A |
| P6 Nature and street | 0.15 | B |
| P7 Sky, weather and light | 0.25 | B |
| P8 Race day, timing, measuring and docs | 0.15 | B |
| **Total** | **≈ 2.1** | |

The critical path is P1's skeleton → P2's freeze → M1 → P4 or P5 → P8, about 1.1 agent-days: about a day and a half of wall clock with two workflows of two agents. If the owner's usage is tight, run each workflow's packages one after the other.

**Tier 2** (only after M3 passes, in this order; for Tier 1, the sections' text on these is void):
1. a multi-draw `BatchedMesh` path (§6.3), only if P8's measurements ask for fewer draws;
2. the train and the wakes (§9.3);
3. the barene (§10.3), the Piazza's stripes decal (§10.4), the laundry lines and the oleanders (§10.5);
4. the passerelle in the flooded Piazza and the birds (§11.4), the water streaks and the beacons (§11.6);
5. the Punta's boards and the pennant extra (§13.1); a detailed career card (§13.7: Tier 1 draws a flat silhouette);
6. the café orchestra stands, the training ship's rigging, the bricole's cormorants, and footbridges away from the routes;
7. the canal overlay (§11.9), unless M2 pulls it forward (§3.4).

### P1: Data, land, routes and the skeleton (0.35 agent-days)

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
    - Ponte (−417.4, 195.5) → (−223.6, 121.1), or (−223.6, 118.1).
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
  - `fabricLayout.ts`: `fabricLots(track)`, `campanili(track)` and `fabricChecks(track)` (the lots and campanili within 40 m of a corridor, kinds `fabric` and `campanile`);
  - `waterfrontLayout.ts`: `waterfrontWants(track)`, `waterfrontFixed(track)` and `WATERFRONT_SIZES`;
  - `trees.ts`: `SCENERY`, a `SceneryKit` whose `pick` returns `null`, and `CYPRESSES`;
  - `furniture.ts`: `FURNITURE_SIZES`, `furnitureWants(track)` and `furnitureFixed(track)`;
  - `raceday.ts`: `racedayFixed(track)`, and `SET_PIECES`, `PHOTO_SPOTS`, `VOLO_TUNING` and `TITLE_SHOT` with their types.
- **`kit.ts`, in its final form:**
  - `props.sizes` = `CHECK_SIZES` + `FURNITURE_SIZES` + `WATERFRONT_SIZES`;
  - `props.fixed(track)` = `landmarkChecks`, `fabricChecks`, `waterfrontFixed`, `furnitureFixed` and `racedayFixed`;
  - `props.wants(track)` = `furnitureWants(track)` + `waterfrontWants(track)`.
- **`art.ts`:** a stub `export const art: CityArt` (empty scenery geometry, an empty props group, no extras), replaced by P2's freeze.
- **The test file:** the eight blocks with `it.todo`s (§16.1).
- **The design folder** in `docs/cities/venice/` (without `gp/src/`, `critic/src/`, `critic/CITY.before-critic.md`, `node_modules` links and `.bak` files), unless the city lead has committed it.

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
- **The real runs (§4.4):** `npx tsx scripts/racesim.ts venice-laguna 1 0` and `… 1 1`, and the same for `venice-ponte`, finish with no `respawn` line.
- **The base measurement (§17.1):** at M1, the measure plan's five views with the stub art, on Low, Medium and High; P1 hands the draws and triangles to P8 for `DECISIONS.md`.

### P2: The look core (0.25 agent-days)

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
- the ArchBatch's merged cells with their LOD switch, the merged shadow proxies, and the skyline sectors with their haze (§6.3, §11.2);
- `veniceUniforms`;
- the packed attributes and the buffer-size report (§6.5).

**Acceptance**
- P2's block passes (§16.2).
- After merging M1, with placeholder pieces (a box at every `LM` position, in a temporary module that is never merged), the Medium title shot draws the ArchBatch in at most 20 calls, its proxies in at most 4 and the skyline in at most 4, read from `renderer.info`.
- The batch's `update()` takes under 0.2 ms a frame on Medium.

### P3: Landmarks (0.35 agent-days)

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

### P4: Cityscape (0.3 agent-days)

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

### P5: Waterfront (0.3 agent-days)

**Base:** M1. **Owns:** `waterfrontLayout.ts` and `art/waterfront/*`.

**Builds:**
- the quay walls and their furniture (§9.1);
- the bridge dress for every `dressedSpans` entry, and the footbridges (§9.2);
- the static boats and the movers (§9.3); the train and the wakes are Tier 2;
- the pontoons' registration in `waterfrontFixed` (kind `pontoon`, `water: true`).

**Uses:** `quayEdges()`, `dressedSpans` and EC2 (P1); P2's contract.

**Acceptance**
- P5's block passes (§16.2), and check-world passes with the pontoons registered.
- In screenshots of R1, R2 and the causeway: no engine pillar shows inside a dressed span, R2's arch keeps 6.5 m clear, and the walls meet the road's edge with no skirt or earth slope showing (§3.5), seen from the Volo and from across the Bacino.
- On Medium the movers are 3 draws.

### P6: Nature and street (0.15 agent-days)

**Base:** the latest `claude/city-venice` when it starts (the freeze at the earliest). **Owns:** `trees.ts`, `furniture.ts` and `art/nature/*`.

**Builds:**
- the tree kind and its `pick` (§10.1);
- the cypresses (§10.2); the barene and the Piazza's stripes are Tier 2;
- the far greenery;
- the furniture and the props builder, `buildProps` (§10.5);
- the lamp posts from `lampPosts(track)`, once M1 is merged.

**Uses:** the biome names (§3.3), `lampPosts(track)` and `CHECK_KINDS` (P1); P2's contract.

**Acceptance**
- P6's block passes (§16.2), and so do the shared `scenery` and `scenery-float` tests on both routes.
- On Medium the props are at most 6 draws (+ 3 in the shadow pass) and the trees 3–6.

### P7: Sky, weather and light (0.25 agent-days)

**Base:** P2's freeze. **Owns:** `art/atmo/*`, and `sky.ts` from the freeze on (it changes only with tests).

**Builds:**
- the horizon ring, with the Alps and the Euganean Hills (§11.2);
- mist, the rainbow, the acqua alta film and the fireworks (§11.4); the birds and the passerelle are Tier 2;
- the windows' and monuments' night light, through `veniceUniforms` (§11.5);
- glows (§11.6), including the pylons' and the cable's lanterns; the streaks and beacons are Tier 2;
- the canal overlay (§11.9) only if M2's screenshots need it (§3.4); otherwise it is Tier 2.

**Uses:** `SKY` and the recipes, `lampPosts(track)`, `GATE_DRESS` and `PT_CABLE` (P1); P2's contract and `veniceUniforms`.

**Acceptance**
- P7's block passes (§16.2).
- Screenshots show Acqua Alta's flooded Piazza, the Notte fireworks, and Temporale's rainbow from lap 3's Volo.
- Every extra is off outside its hours and weather. Medium stays within §17.2 with every extra on.

### P8: Race day, timing, measuring and docs (0.15 agent-days)

**Base:** the latest `claude/city-venice` when it starts (M1 at the earliest).

**Owns:**
- `raceday.ts` and `art/raceday/*`;
- in `events.ts`, only `targets` and `TIME_TRIALS`;
- `docs/cities/venice/{measure-plan.json, shots/, DECISIONS.md, CHANGELOG-ENTRY.md}`.

**Builds:**
- the pylons (§13.1); the boards and the pennant extra are Tier 2;
- `VOLO_TUNING`, `SET_PIECES`, `PHOTO_SPOTS` and `TITLE_SHOT` (§13.2–§13.4), and the career card's land (§13.7; a flat silhouette in Tier 1);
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
3. **From the freeze,** four packages run at once: P1 continues to M1 and P2 builds the core (workflow A), while P3 and P7 start (workflow B). They need only the contract, `LM`, `CLEAR`, `VOLO_LINES` and the sky. P6 follows in workflow B when one of them finishes.
4. **M1 merges** (the land, the routes, the events, and the city registered). P4 and P5 start from it as workflow A frees up, and P8 after them in workflow B. The running packages merge it in, so they can look at their work in the game.
5. **The art packages merge as they finish,** each after merging the latest `claude/city-venice` and passing the checks. P2's core goes first, since the others' pieces draw only through it; then P3 and P7; then P6, P4 and P5.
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

---

## 20. Critic's notes (8 December)

An adversarial pass over this file. Both routes were rebuilt in the current engine: `src/world/track.ts` with EC1's hook added, `src/world/placements.ts`, `src/game/race.ts` and `ai.ts`, all unchanged, in a scratch copy (`critic/` in the design folder: `check.ts`, `sim.ts`, `sim3.ts`, `terr.ts`, `probe.ts`). The repo itself was only read.

### What changed

1. **R3 threw cars into Rio Foscari (§4.3, §4.4).** The A-class autopilot reached R3 at 237 km/h and flew 126 m while the road bent about 7° under it. It landed 17 m off the centre line in the canal and was respawned on every sprint run, with the gate or without. Three route points now keep the road straight from s 2270 to s 2560, and the hump's `at` is [−656, −142]. The rio and the dressed spans still fit. Re-measured, the flight is 128–130 m at 241–243 km/h and lands within 1.6 m of the centre. `validateRamps` and `validateRings` still return `[]`. The sprint's pins in §4.5 are updated (3,406 m raced, finish s 3,442, the gate, R3, rings D, E and B), along with its crowds and lamp zones past s 2440 and P1's `VOLO_LINES`.
2. **Real flights are about twice the contract's nominal ones (§4.4, §5.1).** The overhead-free spans now run to C 1420 and S 2600. P1's acceptance runs `scripts/racesim.ts` on both routes, gates off and on, and expects no respawn.
3. **The terrain's `fine` rule (§3.2).** The built signature is `fine(x0, z0, x1, z1)`. The rule now returns false: the old one tripled the near-ring terrain on Medium (132k → 411k triangles on the circuit, 231k → 557k on the sprint) and still couldn't draw a wall.
4. **The land (§3.2).** `naturalHeight` now returns `CANAL_BED` in canals; the prototype returned −3.4 on all water, which contradicted P1's own test. `waterAt` returns `number | null`, as the built type requires.
5. **The quay edges (§3.5).** Beside the road, the engine's fill keeps the ground above water out to about 13 m from the centre, while the polygon puts water at 10 m. The wall's face now stands at `terrainHeight`'s zero crossing, and `ground()` paints the step below 1 m as wet stone.
6. **Water (§2.2, §3.4).** The sea plane's opacity is 0.9, so the bed colours barely show. Canals read from walls, paline, boats and shade, and the overlay is the fallback.
7. **`none` zones (§1).** They still have the engine's invisible wall; only an airborne car reaches the water.
8. **The draw plan (§6.3, §6.5, §9.3, §10.5).** Static art is merged per 160 m cell (12–20 draws), the movers are one `InstancedMesh` per type, and the props are merged per cell. three r187 does count a multi-draw as one call, but without `WEBGL_multi_draw` a `BatchedMesh` costs one call per instance. The two-path plan (multi-draw plus chunk fallback) was also twice P2's work. Attributes are packed, and P2 reports the merged buffers' size.
9. **The budget (§17).** "Common ≈ 93" was far too low: Japan's base alone is about 230 draws in its busiest Medium view, and Japan measures 149–280 draws and 457k–937k triangles. Venice now budgets its own share, at most 50 draws and 220k triangles per view, over a base P1 measures at M1, and reports the totals against the brief.
10. **Scope (§18).** 55–70 agent-hours (about 7–9 agent-days) became about 2.1 agent-days of Tier 1 in the same eight packages, with a Tier 2 list. The train, wakes, barene, stripes, laundry, oleanders, passerelle, birds, streaks, beacons, boards, pennant, orchestra stands, rigging and the canal overlay wait for Tier 2.
11. **IP (§7, §14).** "Mulino Rosso" is the Italian form of a famous cabaret's trademarked name; the mill is now Il Granaio.

### Checked and sound

- **The circuit's pins all reproduce in the current engine:** 2,647 m, the gate (208 m, apex 8.03), R2's crest 7.5 at s 1261, rings E, B and C, the flight zone 1221–1386, every hump top within 1 m of its `at`, and every bridge run inside a dressed span.
- **Drivability against Japan.** The tightest corners are 20–22 m, the Punta detour at 47–58 km/h; Japan has 9.5–12 m hairpins. The steepest grade is 10.0 % (Japan 9.5–10.1 %), and the road is 14–20 m wide (Japan 12.5–18.9 m). The A-class autopilot needs 65.9–67.4 s a lap with the Volo and 77.8–79.2 s without; the sprint takes 69.0–70.3 s and 81.6 s. Japan's laps are 68–77 s. The Volo is worth 11.3–11.9 s.
- **The signature.** The gate opens and glides in every run (121–122 km/h at the lip). The landing is rough without C1's flare, as §2.3 says.
- **Engine fit.** The `RouteDef` fields, `WingGateDef`, `Theme` as a string, `Land`, `CityExtra` and `ExtrasContext` match the code. So do the URL flags, `time-events.ts`'s `GATES` and `PILOT_DRIFT`, and `playtest.mjs --quick`. `ttEvent` and `ttTargets` exist only in the contract's docs, as R11 says. The Medium preset is terrain detail 0.75, scenery 650 m and far plane 3,600 m.
- **Identity.** Venice reads at once: the Campanile, the domes, quay walls with paline, gondola rows, the Bacino and the causeway. None of the other nine cities shares that look. Names, lettering, emblems and transport liveries otherwise pass the brief.

### Open risks

- **Faster cars or boost lengthen the crest flights.** R2 already lands 23 m before its nominal zone's end. Re-run P1's racesim check after any change to cars or physics.
- **The quay edge is a rule, not yet a picture.** P5 must check it from the Volo and from across the Bacino at M2.
- **Canal legibility at opacity 0.9** may need the overlay, pulled forward from Tier 2.
- **The totals in six-car views** may break the brief's 200 draws and 625k triangles because of the base, as Japan's do. That is the lead's call; Venice reports its share.
- **Merged buffers are estimated at 30–60 MB, and load time is unmeasured.** P8 reports both; Drive must reach racing within 15 s.
- **Unchanged dependencies.** AI landings stay rough until C1 lands, and rivals over the Volo depend on C2 (decision L6).
