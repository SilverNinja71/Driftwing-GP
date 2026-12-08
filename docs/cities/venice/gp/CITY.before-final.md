# Venice: the buildable design (CITY.md)

Two routes through an original Venice:
- **Laguna d'Oro** (`venice-laguna`): a 2,647 m circuit round San Marco and Dorsoduro;
- **Ponte Lungo** (`venice-ponte`): a sprint over the lagoon causeway into the city, 3,408 m raced.

Both end with **Il Volo della Dogana**, a wing gate that flies from the Zattere across the Punta's tip and the canal mouth, and lands on the Molo.

This file merges LAYOUT.md, LANDMARKS.md, ATMOSPHERE.md and GAMEPLAY.md into one design that a team can build. It settles every conflict between them, keeps their measured numbers, and cuts what doesn't fit the frame budget. It ends with the build packages and the order they merge in.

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

The pinned numbers in §4.5 were measured with `gp/final-check.ts`.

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
- Cars drive the quays (*fondamente*), the campi and the hump-backed stone bridges. They never drive on water: the barriers keep them out, and a car that leaves an open edge is respawned by the engine's safety net.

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

**Ponte Lungo (sprint, 3,408 m raced).** The run:
1. a mainland grid by a villa;
2. **La Passerella**, a timber kicker on the causeway (s 430);
3. 830 m across the lagoon on a brick arcade;
4. in through the Porta di Terra (the drift zone);
5. along the Grand Canal's Riva del Vin;
6. south through Campo San Polo over **R3, the Ponte delle Sfide** (s 2420);
7. the Zattere;
8. the Volo to the finish on the Molo, then a run-off between the columns.

**The signature: Il Volo della Dogana** (wing gate 0 on both routes)
- Span 208–209 m, apex 8.0 m, minimum speed 24 m/s. It is worth about 11.9 s against the detour.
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
| `places.ts` | yes | every constant two or more packages share: `MOLO_Z`, `ZATTERE_Z`, `DETOUR`, `HUMPS`, `LM` (every landmark box after §5 and §7), `OPEN_ZONES`, `CLEAR` (§5.1's numbers), `GATE_DRESS` (§13.1), `PT_CABLE` (§8.1), `GOLD`/`STONE` palette roles | P1 |
| `region.ts` | yes | port of `sim/veniceRegion.ts`: canals, land polygons, `naturalHeight`, `isWater`, `inCanal` | P1 |
| `land.ts`, `ground.ts` | yes | the `Land`: height, biome, trees, noise, `seaLevel: 0`, waters, `waterAt`, fine, `ground` (ATMOSPHERE §2.1–2.2) | P1 |
| `routes.ts` | yes | both `RouteDef`s, `ROUTES`, `ROUTE_ORDER`, `LAMP_ZONES` | P1 |
| `lamps.ts` | yes | `lampPosts(track)`: every road lamp's base and head, from `LAMP_ZONES` and §11.6's rules | P1 |
| `checks.ts` | yes | `landmarkChecks(track)`: check-only `FixedProp`s for every `LM` box (kind `lm-<tag>`; AR and the Porta di Terra cable as arches, §7 and §8.1), and `CHECK_KINDS`, complete from the skeleton on: every `lm-<tag>`, `fabric`, `campanile`, `pt-cable`, `pylon-globo` and `board-punta` | P1 |
| `kit.ts` | yes | the `CityKit`: `barriers` (§2.2), and the scenery and props composed from `trees.ts`, `checks.ts`, `fabricLayout.ts`, `waterfrontLayout.ts`, `furniture.ts` and `raceday.ts`. `props.sizes` lists every kind, check-only ones included | P1 (final form, importing stubs) |
| `sky.ts` | yes | `SKY`, `VENICE_LAMP`, `VENICE_ALPENGLOW`, `VENICE_STORM`, the recipes `A`–`H` and `N` (§11.3) | P1 (verbatim, by M1); then P7's (changes only with tests) |
| `audio.ts` | yes | the `CityAudio` | P1 |
| `events.ts`, `radio.ts` | yes | the cup and its five events; `TIME_TRIALS` (data for the lead, §12.1); `RADIO` and `RADIO_PENDING` (§12.2) | P1 (verbatim) → P8 (targets) |
| `fabricLayout.ts` | yes | the fabric lots (§8.2) and `fabricChecks(track)` | P4 |
| `waterfrontLayout.ts` | yes | quay lines, mooring groups, boat berths, bridge list, `waterfrontWants/Fixed` | P5 |
| `trees.ts`, `furniture.ts` | yes | the `SceneryKit` (the `tree` kind and its `pick`); street and campo props: `FURNITURE_SIZES`, `furnitureWants`, `furnitureFixed` | P6 |
| `raceday.ts` | yes | `racedayFixed(track)`: the gate's pylons and the Punta's boards as check-only `FixedProp`s (§13.1); `SET_PIECES`, `PHOTO_SPOTS`, `VOLO_TUNING`, `TITLE_SHOT` | P8 |
| `art.ts` | no | the `CityArt`: runs every art module, then finalizes the batches | P1 (stub) → P2 (final) |
| `art/contract.ts` | type-only | the frozen art API (§6.4) | P2 (first commit) |
| `art/core/*` | no | atlas, cells, material, kit primitives, `ArchBatch`, skyline batch, shadow proxies, LOD manager, merge helper, multi-draw fallback, `veniceUniforms` | P2 |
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
- **Water needs no engine change.** `Track.sample` reports terrain under 0 as `surface: 'water'` at y 0, and the world draws its sea plane at `land.seaLevel`. Venice sets `seaLevel: 0`; canal beds (−2.6) and the lagoon bed (−3.4) show through the transparent plane.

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
| R10 | confirm `renderer.info` counts a multi-draw as one call | the budget numbers | P2 measures it; if not, the chunk fallback (§6.5) |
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

Port `sim/veniceRegion.ts` unchanged:
- `GRAND` and `RII`;
- the land polygons `CITY`, `GIUDECCA`, `SAN_GIORGIO`, `LIDO`, `MAINLAND` and `ISLETS`;
- `canalDepth`, `isWater`, `inCanal` and `naturalHeight`.

**There is one edit (GAMEPLAY L3).** R3's hump moves 8 m along the road, so the Rio di San Polo moves with it. Its last three points become `[-560, -152, 6]`, `[-700, -142, 6]` and `[-820, -132, 6]`. The rio then crosses the sprint at about (−668, −144), under the moved hump top (−668, −142).

`land.ts` wraps the region as the framework's `Land`:
- `height = naturalHeight`;
- `waterAt(x, z) = isWater(x, z)`;
- `waters: []` (the sea plane is the only water body);
- `fine(x, z)`: true within 40 m of a quay edge, so the terrain mesh resolves the walls.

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
- **No canal water mesh.** A second plane at y 0 would z-fight. Canals read as canals because the canal bed `#1e2a24` (deep green-black silt) shows through the transparent sea plane, while the lagoon bed `#3c4a3a` is milky green.
- **Optional at M3 only** (P7): a canal overlay at y +0.03, colour `#2d5249`, ripple 0.035. It is one draw, and only on Medium and up, if all five budget views stay ≤ 165 draws after it.
- Wakes, the acqua alta film and lamp streaks are P5's and P7's extras (§9.3, §11.4, §11.6).

### 3.5 The quay walls (P5's geometry, P1's data)

- `region.ts` exports `quayEdges()`: polylines along every land–water boundary within 720 m of either route, with the water side marked.
- P5 draws the walls from them, adapting the coast's quay code (removed on 8 December; read it with `git show 1078ba7:src/cities/solmara/quays.ts`): vertical walls from the bed up to `QUAY_Y`, with ATMOSPHERE §2.3's bands (tide zone `#3e3a30` 0–0.9 m, algae, salt-bloom line `#d9d4c4` at 1.0 m, Istrian coping).
- Where the road meets water, the wall face stands 0.1 m outside the engine's edge skirt, so the skirt never shows.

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
| `sfide` (R3 Ponte delle Sfide, the Rio di San Polo) | **[−668, −142]** (L3; it was [−668, −150]) | 1.8 | 0.10 | 22 | 40 | S |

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
- **`startWing`:** removed (GAMEPLAY L8 Q4: the boost bar fills only by drifting).
- **`humps`:** `[sfide (moved), legno, trovaso]`.
- **`ramps`:** `[{ s: 430, kind: 'kicker', style: 'planks' }, { s: 2420, kind: 'crest', style: 'stone' }]`. La Passerella is at race metre 394.
- **`rings`:** `[{ ramp: 0, t: 0.5 }, { s: 2444 }, { gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }]`. These are rings P, D, E and B.
- **`crowds`:** `[{ s: 36, side: 1, size: 1.2 }, { s: 1052, side: 0 }, { s: 2216, side: -1, size: 0.8 }, { s: 2930, side: 1, size: 1.2 }, { s: 2957, side: -1 }, { s: 3342, side: -1, size: 1.2 }, { s: 3444, side: -1, size: 1.5 }]`.
- **`dressedSpans`:**
  - `{ 204–1058, 'venice-causeway-arcade' }`, **`{ 2408–2428, stone-arch }`** (R3 moved 8 m), `{ 2548–2568, stone-arch }`, `{ 2816–2834, stone-arch }`, `{ 3142–3210, 'venice-timber-bridge' }`.
  - The same coverage test applies.
- **`LAMP_ZONES['venice-ponte']`:** `[{ from: 200, to: 1054, spacing: 30, side: 0 }, { from: 1300, to: 1930, spacing: 24, side: -1 }, { from: 2780, to: 2940, spacing: 24, side: 1 }, { from: 3350, to: 3474, spacing: 24, side: 1 }]`.

### 4.4 Placements in the contract's form: why they look like this

- **R1 Ponte dei Fanali stays a hump only.** As a ramp it fails rule 1 (111 m from the line) and rule 4 (the braking for the Greci corner). It still hops cars 44–73 m and every simulated race ran over it.
- **La Passerella** passes every rule anywhere in sprint s 186–870 (`rampSpots`). The contract wants a kicker 150–600 race metres into the city's first race; it is at race metre 394.
- **R3's top moves to s 2420.** At s 2412 the road turns 0.258 rad under the flight, over the 0.25 limit. Tops at 2418–2422 pass.
- **Rings use the `s` and `gate` forms.** The old `up: 5` rings sat 2.8–4.4 m below the flights.
- **Ring B** (`gate 0, t 0.6, lat −7, r 3.5`) frames the Campanile d'Oro's belfry from the glide, 8–11° left of the nose. A full-left lean from t 0.3 to 0.6 passes within 1.6 m of its centre. With `landLat −3`, it is still 7 m off the line, so rivals never take it.

### 4.5 Route numbers P1 pins (ranges in `tests/cities/venice.test.ts`)

**Lengths and grades**
- Laguna: 2,647 m ± 3.
- Ponte: 3,474 m of road ± 3, with the finish at s 3,444 ± 3, so 3,408 m raced.
- Steepest grade on both routes: ≤ 10 %.

**The gate**

| | Laguna | Ponte |
|---|---|---|
| lip | (−418.1, 3.5, 195.5) | (−418.8, 3.5, 195.4) |
| target | (−224.1, 2.5, 121.1) | (−223.0, 2.5, 121.1) |
| apex | 8.03 | 8.04 |
| span | 208 m | 209 m |

Tolerance: ±0.5 m on positions, ±0.3 on the apex.

**The ramps (`nominalFlight`)**

| Route | Ramp | start | target | apex | flight zone |
|---|---|---|---|---|---|
| Laguna | s 1261 | (−327.1, 7.5, −70.0) | (−407.1, 2.6, −70.0) | 9.6 | 1221–1386, top 12 |
| Ponte | s 430 | (−2133.8, 3.8, −694.5) | (−2063.8, 2.6, −692.1) | 8.4 | 415–535 |
| Ponte | s 2420 | (−668.2, 4.1, −141.7) | (−662.9, 2.6, −72.0) | 8.4 | 2380–2545 |

**The rings (`resolveRings`)**

| Route | Ring | Centre | r |
|---|---|---|---|
| Laguna | E | (−359.9, 8.9, 173.1) | 4.5 |
| Laguna | B | (−304.2, 10.3, 144.3) | 3.5 |
| Laguna | C | (−357.1, 14.1, −70.0) | 4.5 |
| Ponte | P | (−2098.8, 11.6, −693.3) | 4.5 |
| Ponte | D | (−666.4, 10.4, −117.8) | 4.5 |
| Ponte | E | (−360.0, 8.9, 173.1) | 4.5 |
| Ponte | B | (−303.8, 10.3, 144.3) | 3.5 |

**`validateRamps` and `validateRings` return `[]`** on both routes.

**The crest heights:** R2 7.5 ± 0.3; R3 4.1 ± 0.3; every hump top within 3 m of its `at`.

---

## 5. Il Volo della Dogana and the flight lines (P1's data; every package obeys)

### 5.1 Clearance rules (`CLEAR` in `places.ts`)

Every package uses these numbers, and P1's and P8's tests enforce them over every placement list Venice exports, drawn or check-only.

| Rule | Number | Applies to |
|---|---|---|
| any footprint to a glide line (to the lip–target segment, ends included) | off − r ≥ **12.6 m** | everything Venice places, registered or not, except `underGlide` items |
| anything over 10 m tall to a glide line | off − r ≥ **28.6 m** | buildings, towers, masts, cypresses, pylons |
| `underGlide` items inside the band | top ≥ 10 m below the line | none planned; flotilla boats keep outside the band |
| overhead over a ramp flight zone | underside ≥ road + 16 m, or nothing | laundry lines, sottoporteghi, bridge porticoes, signs, festoons in s 1221–1386 (C), 415–535 and 2380–2545 (S) |
| over 10 m tall beside a flight zone | ≥ 20 m in plan from the corridor edge (9.6 m) along the zone's span | registered buildings |
| registered footprint to the corridor | ≥ 4 m beyond the corridor edge, so the centre is ≥ 13.6 m + r from the centre line | props and buildings (bridge dress and quay furniture are road dress, not registered) |

**Test both variants of the Volo line:** `landLat` 0 (today) and `landLat` −3 (C1), so nothing moves again when C1 lands. With −3 the target moves 3 m north, to (−224.1, 118.1).

### 5.2 What the rules move (measured with `gp/synth-clear.ts`)

The source documents measured the Punta against "20 m from the line", but check-world's code needs 28.6 m for anything over 10 m tall.

| Item | Source position | Problem (worst variant) | Resolution |
|---|---|---|---|
| **DT, the Torre del Globo** (25.6 m) | (−366, 146), 9 m square | off − r 20.2 m (needs 28.6) | **Move it to (−369.2, 137.6)**, 9 m along the line's normal: off − r 29.2 m with r 6.4. It stays at the Punta's tip, its east face 5 m inside the Grand Canal's bank (x −359.6). Its globe still passes about 30 m off the flying car's left wing. |
| **DO, the Magazzini della Punta** (12 m) | x −371…−361, z 75…140 | DT now overlaps it | **Shorten it to z 75…132** (57 m, centre z 103.5). Gap 30.3 m ✓. The tower stands on its south end, as the source intended. |
| **MW, the Molo palazzi** (16 m) | (−206, 78), 68 × 44, z 56…100 | 18.1 m from the landing target | **The north strip z 88…100 becomes a 9.5 m arcade with a terrace and café awnings.** The 16 m block is z 56…88 (gap 30.1 m ✓). |
| **GE, the east-bank palazzi** (22 m) | x −273…−223, z −50…26 | about 18 m from the R2 zone's corridor edge (needs 20; a hand estimate, the test decides) | **Trim to x −270…−223** (centre −246.5, 47 m wide): 20.4 m ✓ |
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

**ArchBatch: one `THREE.BatchedMesh` for everything static in the atlas material.** It holds:
- every landmark, building, fabric cell, campanile, bridge, quay wall and its furniture;
- every static boat, pontoon, lamp post, bollard and the Piazza stripes.

How it is built and run:
- Built once after every art module has added its pieces.
- `perObjectFrustumCulled: true`, `sortObjects: false`.
- **1 draw**, if the browser has `WEBGL_multi_draw` (three r187 then issues one multi-draw call).

**Shadow proxies: a second BatchedMesh on layer 7 only** (`SCENERY_SHADOW_LAYER`).
- It holds each caster's LOD2 box (LOD1 for arcades).
- Instances outside the preset's shadow box (45/60/75/90 m around the car) are hidden.
- **1 draw** in the shadow pass.
- The detailed pieces only receive shadows (GAMEPLAY §9).
- Casters: the Portici's arcades, the Arco della Sera, the Molo palazzi, the Campanile, the columns, the Libreria, the fabric near the road, and the Torre del Globo.

**Skyline batch: a third BatchedMesh** in ATMOSPHERE §5.4's skyline haze material.
- It holds the heroes' LOD2 beyond the scenery distance, the far city silhouettes, umbrella pines and far greenery.
- **1 draw.** Its haze uses 0.5 × the total fog density until R3 lands.

**LOD.** LANDMARKS §12's table is adopted as written:

| Item | Low | Medium | High | Ultra |
|---|---|---|---|---|
| landmark LOD0 radius | 133 m | 228 m | 298 m | 385 m |
| LOD1 to (the scenery distance) | 380 m | 650 m | 850 m | 1,100 m |
| skyline | beyond 380 m | beyond 650 m | beyond 850 m | beyond 1,100 m |

- **Fabric cells:** LOD0 under 0.6 × the scenery distance (228/390/510/660 m), LOD1 to the scenery distance, hidden beyond (the skyline carries the far city).
- **Hysteresis:** 10 %.
- **LOD switching** runs in the ArchBatch extra's `update()`, round-robin, at most 1/8 of the instances per frame. It never runs in `onBeforeRender`, which the shadow pass also calls.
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
- The built `ExtrasContext` gives `preset` as a `QualityPreset` object (use its `name`) and may give `renderer: null` (in tests). With no renderer, the batch assumes multi-draw; nothing is drawn in a test anyway.

P2's first commit lands:
- `art/contract.ts`;
- the ports `art/core/kit.ts` and `art/core/cells.ts`;
- `art.ts` with the composition;
- the six module stubs `art/<module>/index.ts`, each `export const module: ArtModule = { id, build: () => [] }`;
- three function stubs with their final signatures: `art/nature/trees.ts` (`sceneryGeometry`, an empty geometry), `art/nature/props.ts` (`buildProps`, an empty group) and `art/raceday/postcard.ts` (`postcard`, draws nothing).

From then on, each package edits only its own `art/<module>/` folder.

### 6.5 Multi-draw, and the fallback (LANDMARKS §3.5)

**At start-up**, `art/core/batch.ts` checks `renderer.extensions.has('WEBGL_multi_draw')`.

**Without it,** BatchedMesh falls back to one draw per instance, so the batch switches to **chunk merge**:
- pieces merge per material and per 160 m cell into plain meshes;
- each cell has an LOD0 and an LOD1 mesh;
- at most 10 chunk groups K1–K10 are visible at a time.

That is about 12–20 draws instead of 1, and it is still within budget.

**R10 in the test:** P2's test confirms that `renderer.info.render.calls` counts one multi-draw as one call. If not, P8's budget table uses the chunk numbers.

**CPU:** the batch's culling and LOD must stay under 0.5 ms a frame on Medium (measured with `performance.now()` around `update()` and `onBeforeRender` in the playtest). Over that, merge fabric cells into bigger pieces.

---

## 7. Landmarks (P3: the San Marco group, the Punta and the Bacino)

**Recipes:** LANDMARKS §4–§6, adopted, ported from `lm/heroes.ts` and `lm/kits.ts`.

**Positions:** LAYOUT §4.1 with LANDMARKS V3–V8 and §5.2 of this file.

**Triangle budget:** each landmark within +15 % of its LANDMARKS §13.1 count. All P3 placements together stay ≤ 34k / 8k / 4k triangles at LOD0 / LOD1 / LOD2 (LANDMARKS: 33,824 / 7,937 / 3,822 for all 30).

| Tag | Name (§14) | Centre (x, z) / box | Height | Source | Notes |
|---|---|---|---|---|---|
| BT | Campanile d'Oro | (−2, −28), 12 × 12 | 98 m (belfry loggia at 60 m) | LANDMARKS §4.1 | the beacon: brick shaft, white loggia, green pyramid spire, gilded winged-sea-horse vane |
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
| GU | Il Voto and the Mulino Rosso | Il Voto (−600, 420), facade at z 395; the mill (−1150, 440) (V6) | 50 m | §5.4 | the Giudecca's houses are P4's fabric |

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
| the rail viaduct | the same unit, 9 m wide, deck y 4.0, 25 m right of the causeway, parallel | 40 / 12 per unit |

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

**Moving things share one BatchedMesh** (the "movers", in the atlas material, per-frame matrices): **1 draw.** It holds:
- 3 vaporetti on loops across the Bacino (23 m, white hull with a green band, no livery or numbers);
- gondolas with gondoliers in the rii near the routes;
- launches;
- **the train**: 6 carriages of 20 × 3 × 4 m, slate `#3b4a5c` with a cream band and rounded cabs, crossing the viaduct every 90 s at 25 m/s; off on Low.

Boats bob with `uTime`. No mover ever enters a glide band.

**Wakes:** ATMOSPHERE §4.4 and §8.4, one instanced draw. 6 boats on Medium, 8 on High, 10 on Ultra, off on Low.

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

### 10.5 Street and campo props (`buildProps`: the props BatchedMesh, 1 draw + 1 shadow; LANDMARKS §10)

**`furniture.ts`** exports `FURNITURE_SIZES`, `furnitureWants(track)` and `furnitureFixed(track)`. They hold:
- wellheads (CR, SP, one per campo);
- café sets (about 120 under the Portici Nord on Medium, plus CR and ZP);
- two café orchestra stands under PN;
- awnings and crates (the Pescheria, the Molo stalls);
- oleander pots;
- Campo dei Remi's and the gardens' fixed trees.

**`art/nature/props.ts`** implements `buildProps(items, shadows)`:
- one BatchedMesh in the atlas material;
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
| `rampAhead_venice-ponte` | "Ramp ahead. Stay flat out, the wing does the rest." |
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
