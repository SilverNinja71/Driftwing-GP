# Greece (Helionisos): the buildable design (CITY.md)

The one document the Greece builders follow. It merges `LAYOUT.md`, `LANDMARKS.md`, `ATMOSPHERE.md` and
`GAMEPLAY.md` (all in this folder) and fits them to three things:
- the city framework as it is actually built (`src/cities/types.ts`, `artTypes.ts`, `propsLayout.ts`,
  `scripts/check-world.ts` on the Japan branch);
- the gameplay contract (`../../gameplay/GAMEPLAY.md` §11, `src/world/placements.ts`);
- the build brief (`../../handoff/BUILD-BRIEF.md`).

It ends with eight build packages (section 15) and their integration order (section 16).

## 0. Read me first

- **Authority.** A value in this file wins. "Adopted" means: build that source section exactly as written, with only
  the changes this file lists. Anything in a source document that this file contradicts is void. Section 14 lists
  every conflict and how it was settled. The brief wins over this file on rules (files, checks, budgets, originality,
  respect); this file wins on how Helionisos looks and plays.
- **Paths.** `docs/cities/greece/…` in this file means `docs/cities/greece/…` in the
  repository (the lead copies this folder there, large binary outputs left out); `…` means the
  repository root.
- **Sources you will open** (this folder):
  - `LAYOUT.md`: the island, the height function, the routes, the placement map (the geometric anchor);
  - `LANDMARKS.md`: every building as a recipe (sections 2–5), the atlas (6), detail levels (8), test views (12);
  - `ATMOSPHERE.md`: ground paint (2), vegetation (3), water (4), sky keys (5.1), sun and moon (5.2), the sea ring
    (5.4), weather (7), small life (8), night lighting (9), sound (10);
  - `GAMEPLAY.md`: events (1), ramps, rings and gates (2), hazards (3), crowds (4), cameras, trailer and photo spots
    (5), AI concerns (6), the first 30 seconds (7).
- **Prototypes you may port** (same folder; run any of them from its own folder with
  `node_modules/.bin/tsx <file>`):
  - `tools/greece-region.ts` (the height function: port it as `region.ts` with section 4.1's changes),
    `tools/greece-routes.ts` (route builders: section 5's frozen points supersede them), `tools/stats-lib.ts`;
  - `city/pins10.ts` (the regrade of section 2.5 D1: `pinsFor(id, 'd')`), `city/final.ts` (prints section 5.5's
    numbers), `city/checks.ts` (the check entries of section 7.6), `city/rowsx.ts` and `city/rows-city.json` (the 78
    cypress-row trees of section 9.3), `city/pins.ts`, `city/geo.ts`;
  - `lm/kit.ts` (every landmark builder: `doricTemple`, `parthenonSpec`, `heliosSpec`, `propylaia`, `pictureHall`,
    `nikeBastion`, `maidenTemple`, `theatre`, `stageRuin`, `stoa`, `house`, `balconyChurch`, `bellTower`, `chapel`,
    `millTower`, `millWheel`, `kamara`, `kaiki`), `lm/count.ts`, `landmarks-sheet.png`;
  - `atmo/scatter.ts` (the vegetation `pick` and its Simplex seeds), `atmo/tints.ts`, `atmo/kinds.ts`,
    `atmo/mist.ts`, `atmo/keys.json`;
  - `gp/placements.ts` (a copy of the contract's `placements.ts`, for the prototypes only: the base's
    `src/world/placements.ts` is the real one), `gp/check-gp.ts`, `gp/cams.ts`, `gp/solve-sun.ts`.

  In the repository, point their imports at `src/`; never copy `node_modules` links into `docs/`.
- **Conventions.** Metres; y up; +x east, +z south. Bearings as LAYOUT: `atan2(dx, dz)` in degrees, 0 = +z = south,
  90 = east, −90 = west, 180 = north. `s` = metres along the road from the route's first control point
  (`Track.sAt`); "race m" = metres after the start line (Helios Run's start is at s 36). Side `+1` = the road's right
  (`Track.rx`), `−1` its left. Colours are sRGB hex. "Tris" = triangles as drawn.
- **Hard rules** (BUILD-BRIEF §3–4):
  - Greece's files are `src/cities/greece/**`, the one test file `tests/cities/greece.test.ts` and
    `docs/cities/greece/**`, plus one appended line each in `src/cities/index.ts` and `src/cities/art.ts`.
  - Engine changes: additive only (a new file named for the feature, or a new optional field with a default that
    changes nothing), each recorded in `docs/cities/greece/ENGINE-CHANGES.md`. Never touch `japan/`, `solmara/`,
    `physics.ts`, `race.ts`, `ai.ts`, `gameplay.ts`, `rivalPace.ts`, `fairPlay.ts`, `career.ts`,
    `src/audio/crowd.ts`, the internals of `placements.ts`, `save.ts`, `package.json`, the lockfile,
    `vite.config.ts`, `.github/`, `public/*/index.json`, CHANGELOG, README, PLAN, CREDITS or `FIRST_EVENT`. Use
    `docs/cities/greece/CHANGELOG-ENTRY.md` and `CityDef.credits` instead.
  - Everything is procedural geometry and canvas textures: no downloaded models or images, no keys, no network
    and no AI calls at run time.
  - No test makes a sound. Browser runs are muted headless Chromium only, launched with
    `--mute-audio --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`.
  - **No lettering** anywhere (no `fillText`/`strokeText` in any painter), no brand, logo, club, crest, real car
    make, flag, emblem or copied modern building (section 13).
  - **Respect:** the road passes beside religious sites, never through them; nothing sacred can be hit, broken or
    burnt; the radio never jokes about them.

## 1. Helionisos in one page

- **The island.** A drowned volcano in the Aegean: a sickle of land round a sea-filled caldera, its inner wall
  80–112 m of striped pumice, tuff and lava under a rim of white villages; the outer slope falls through olive
  terraces and scrub to a harbour town on a bay. In the town, a limestone Rock (57 m) carries **the Parthenon**
  (our own build of the ancient temple), the Propylaia gateway, a maiden-porch temple and a theatre cut into its south
  slope. On the far western cape a ruined **Temple of Helios** (Sounion's silhouette) stands against the sunset.
- **Two routes.**
  - *Helios Run* (`greece-helios`): a 3,214 m sprint. It starts in front of the theatre and runs along Kato Poli's
    quay (the Quay Steps kicker, a ring over the fish market), then the beach and the old port. The **Skala** follows:
    three legs and two hairpins up the caldera wall. Then Mill Ridge's windmills, the rim through Asprochori (the
    kamara, the Balcony church, the Stair Jump), the **Icarus Leap** wing gate across a 224 m sea cove, and the finish
    at the Temple of Helios.
  - *Akropolis Ring* (`greece-akropolis`): a 2,239 m circuit, run clockwise from the same grid. It climbs through
    the Agora corner and the Propylaia's gap, past the maidens and the Parthenon on the Sacred Way, then flies the
    **Lion Leap** wing gate over the town past four marble lions. Down the Lion Arches viaduct, round the Lykeion
    garden, and over the Agora dig on the **Dig Ramp**.
- **Five events** (the *Helionisos Cup*): Skala at Dawn (a clear sunrise: the town's lamps still lit at the start;
  out of the Skala's first hairpin the sun sits on the sea dead ahead, and leg B climbs straight into it), Akropolis
  Ring (morning), White Noon Drift, Parthenon Sunset (beat the sun as it sets behind the Parthenon) and Helios Run
  (the whole island at sunset).
  Every event is clear-skied: Helionisos is hard Aegean light, never mist (critic's note C2).
- **The signature moments.** The Icarus Leap's flight straight at the Temple of Helios on the sun's glitter path. On
  the circuit, the Parthenon in the Propylaia's gap and the flight over the lions.
- **Budget.** Greece's own share of a Medium view (scenery, props, the sites, the extras) stays within ≈ 105 draw
  calls and ≈ 330 k triangles; its worst view (the Sacred Way) is estimated at ≈ 99 / ≈ 314 k. The engine's shared
  base (terrain, road, cars, shadows) comes on top: ≈ 90–130 calls and ≈ 450 k with one car in view, ≈ 200–240 and
  ≈ 535 k with the whole field (measured on Japan). The brief's absolute ≈ 200 / ≈ 625 k is on hold until the lead's
  engine cuts land (BUILD-BRIEF's 8 December update); until then Greek totals are held at or under Japan's for the
  same kind of view (section 12; critic's note C1). Four merged landmark sites (two LODs), village props merged per
  500 m cell, 6 scenery kinds, one sea ring.
- **Scope.** Tier 1 ships by M3: about 2.07 agent-days in eight packages, six of which run side by side (section 15).
  Tier 2 is polish, started only once M3 passes.

## 2. Framework fit

### 2.1 Files and owners

All paths are under `src/cities/greece/` unless noted. "Pure" files import no three.js, so Node scripts and tests
can load them. Every file is created in P1's or P2's first commit (stubs where needed), so no two packages create
the same file.

| File | Pure | Holds | Package |
|---|---|---|---|
| `index.ts` | yes | the `CityDef` `greece` (skeleton by P1, finished by P8) | P1 → P8 |
| `places.ts` | yes | every constant shared by two or more packages: `ISLAND`, `PLATFORMS`, `DIG`, `THEATRE`, `ROCK`, `ISLETS`, `SITES` (centres, radii, LOD0 distances), `SITE_MASKS`, `PROPYLAIA`, `KAMARA`, `LIONS`, `MILLS`, `CHURCHES`, `CHAPELS`, `LIGHTHOUSE`, `PALAESTRA`, `VIADUCT_PIERS`, `STATIONS` | P1 |
| `region.ts` | yes | the port of `tools/greece-region.ts` (`naturalHeight`, `biomeAt`, `coast`, the Skala benches, the Propylaia ramp) with section 4.1's changes | P1 |
| `land.ts` | yes | the `Land`: `height`, `biome`, `trees`, `noise`, `seaLevel: 0`, `waters: []`, `waterAt`, `fine`, `ground` | P1 |
| `roadGrid.ts` | yes | a 4 m grid of the distance to both routes' centre lines (for `pick` and `ground`); its final API (`dist(id, x, z)`, `distAny(x, z)`) lands in P1's **first** commit, because P4 and P6 call it from P2's freeze | P1 |
| `routes.ts` | yes | both `RouteDef`s (with `ramps`, `rings`, `crowds`), `ROUTES`, `ROUTE_ORDER`, `PLANNED` | P1 |
| `sites.ts` | yes | `CHECK_KINDS`, `CHECK_SIZES`, `siteChecks(track)` (section 7.6), the four `lion` props | P1 |
| `kit.ts` | yes | the `CityKit`: `scenery` from `trees.ts`; `props.fixed` = `siteChecks + townFixed + harbourFixed + rowsFixed + lampsFixed`; `wants: () => []`; `sizes` merged from every module's `*_SIZES`; `barriers` | P1 (all wiring in its first commit) |
| `town.ts` | yes | `TOWN_SIZES`, `townFixed(track)`: houses, churches, bell tower, chapels, mill towers, the kamara | P4 |
| `harbour.ts` | yes | `HARBOUR_SIZES`, `harbourFixed(track)`: kaikia, bollards, nets, tables, awnings, stalls, the lighthouse | P5 |
| `trees.ts` | yes | the `SceneryKit` (6 kinds) and its `pick` | P6 |
| `rows.ts` | yes | `ROW_SIZES`, `rowsFixed(track)`: the 78 cypress-row trees (a constant table) | P6 |
| `lamps.ts` | yes | `LAMP_SIZES`, `lampsFixed(track)`: lamp posts and pier lanterns | P7 |
| `sky.ts` | yes | `SKY` (the 12 keys, verbatim), `GREECE_LAMP`, `AEGEAN_SUNRISE`, `AEGEAN_HAZE`, `clear()` | P1 |
| `events.ts`, `radio.ts` | yes | the cup, five events, radio lines (medal targets finished by P8) | P1 → P8 |
| `audio.ts` | yes | the `CityAudio` | P1 |
| `spec/assert.ts`, `spec/p1.ts` … `spec/p8.ts` | yes/no | each package's acceptance checks as `export const SPECS: Spec[]` (no vitest import) | each its own |
| `art.ts` | no | the `CityArt` (`export const art`, as Japan's): a stub by P1 so the city runs at M1, replaced in P2's first commit by the final assembly of every art module | P1 → P2 |
| `art/atlas.ts`, `art/material.ts`, `art/geo.ts`, `art/orders.ts`, `art/site.ts`, `art/props.ts` | no | the look core (section 3): atlas, the one material, `Baker`, the classical orders (port of `lm/kit.ts`), the site LOD manager, `buildProps` | P2 |
| `art/akropolis.ts` | no | the Akropolis site | P2 |
| `art/theatre.ts`, `art/east.ts`, `art/cape.ts` | no | the theatre, east and cape sites; `EAST_SHAPES` (the lion) | P3 |
| `art/village.ts` | no | `VILLAGE_SHAPES` (houses, churches, chapels, mill towers, the kamara) and the mill-wheel extra | P4 |
| `art/harbour.ts`, `art/crowd.ts` | no | `HARBOUR_SHAPES` (incl. `lighthouse`), the kaikia extra; the crowd figures extra | P5 |
| `art/trees.ts`, `art/life.ts` | no | `sceneryGeometry`, `sceneryColour`, `TREE_SHAPES` (`cypress_row`); birds (motes and fauna are Tier 2) | P6 |
| `art/sea.ts`, `art/mist.ts`, `art/night.ts`, `art/postcard.ts` | no | the sea ring; `art/mist.ts` is a stub in Tier 1 (`mist()` returns an empty extra; the dawn haze over the caldera water is Tier 2, section 15.3); `NIGHT_SHAPES` (lamp posts), night billboards and the lighthouse flash (the rotating beam is Tier 2); `CityArt.postcard` (the career card's painting, no lettering) | P7 |
| `tests/cities/greece.test.ts` | | the one test file: 8 `describe` blocks, each running its package's `SPECS` | P1 writes it once |

**Tests.** BUILD-BRIEF §3 allows only `tests/cities/greece.test.ts`. P1 writes it once, with eight `describe`
blocks (`'P1 ground, routes and events'` … `'P8 assembly'`). Each block runs `for (const s of SPECS) it(s.name, s.run)`
over its package's `spec/pN.ts`. `spec/assert.ts` holds the small helpers (`near`, `within`, `all`). Each package then
edits only its own spec file, and nobody touches the test file again. `tests/cities.test.ts` and
`tests/contract.test.ts` must also pass for Greece.

**Ids.** Routes, events, the cup and radio lines start with `greece-`, and radio scopes end in `_greece-…` or
`_greece`. Prop kinds are plain (`house_cube`, `chk_parthenon`), because kits are per city.

### 2.2 The built API Greece uses (no change needed)

- **`CityDef`** as built:
  - `id 'greece'`, `name 'Greece'`, `place 'Helionisos'`, `tagline 'Race the sun round a drowned volcano'`;
  - `land`, `routes`, `routeOrder ['greece-helios', 'greece-akropolis']`, `events`, `championships` (one cup),
    `firstEvent 'greece-skala-dawn'`, `radio`;
  - `sky: { keys, fogScale: 1 }`, `water: { colour: '#0b4f7d', wind: 0.42, calm: 0.16 }`, no `backdrop`;
  - `kit`, `audio`, `credits: [['Helionisos', 'Island, routes, temples, villages and sea generated in code; monuments
    after ancient Greek public-domain architecture']]`.

  The registry line **appends** `greece` to `CITIES`, so the game's `FIRST_EVENT` stays Japan's.
- `Land.ground(x, z, h, ny, roadDist, theme, out)` filling `GroundSample {r, g, b (linear), veg, rock, tone}`;
  `fine()`; `waterAt()`.
- **`PropKit`**: `sizes` (every fixed kind needs an entry: `fixedItem` reads it), `wants(track)`, `fixed(track)`.
  `placeProps` places fixed props first. A plain fixed prop (not `arch`, `underGlide` or `water`) whose clearance is
  under 4.5 m (`SCENERY_CLEARANCE` 4 + 0.5) is **silently dropped for that route**, so every Greek fixed prop keeps
  ≥ 5.0 m on both routes (section 7.6). Trees don't grow within `radius + r + 1` of a prop, so check entries also keep
  trees off the sites.
- **`CityArt`**:
  - `sceneryGeometry(kind, lod)` and `sceneryColour?(kind, t, out)`;
  - `buildProps(items, shadows)` returning a `PropsBuild { group, update(time, lights), setShadows, loadBaked,
    dispose }`;
  - `extras(track, { shadows, preset, renderer })` returning `CityExtra { object, update?(time, atm, camera),
    setShadows?, dispose, bands? }`.

  `Atmosphere.lights` (0..1) drives every night term.
- **Engine helpers:** `merge`, `box`, `cyl`, `gable`, `inside` (`meshKit.ts`); `sunDirection`, `sunToward` and
  `cityKeys` (`render/tod.ts`); `glideShape` and `Track` (`world/track.ts`); `GLIDE_HALF_WIDTH` (**8.6** with the
  contract: 2.6 m half-span + 6 m lean; the base already has it, checked 8 December; the sources planned to 4.6) and
  `SCENERY_CLEARANCE` 4 (`world/sceneryLayout.ts`).
  **Design to 8.6.**
- **Each race draws only its own road.** The other route's asphalt is not drawn. Optionally `ground()` paints it as
  a lane (section 4.3).
- **Barriers:** `RouteDef.barrierZones` with `'none'` hides the rail mesh, but the collision wall stays (roadMesh
  skips it; walls are unchanged). Open edges need request R1 (section 2.4).
- **Road heights** are control-point heights (`p.y`, else the land height), Catmull-Rom interpolated, averaged over
  ±24 m and clamped to 13 %/m. Section 5 pins heights where the land is steeper than 10 % (section 2.5, D1).

### 2.3 Check-world and the contract's rules, as Greece applies them

With `GLIDE_HALF_WIDTH` 8.6 (plan to these; `scripts/check-world.ts` runs the first five on both routes at every
preset density):

| Rule | Threshold | Greek consequence |
|---|---|---|
| Plain prop vs corridor (half width + shoulder 2.6) and glide band | gap ≥ 4 m; placeProps drops < 4.5 | design ≥ 5.0 m: **≥ 12.6 m + r from a glide line** |
| Prop over 10 m (not an arch) | ≥ 20 m from the glide band | **≥ 28.6 m + r from a glide line**; buildings over 10 m (not trees) also ≥ 20 m from every ramp flight zone (contract §11.4) |
| `underGlide` prop | road gap ≥ 4; top ≥ 10 m under the line inside the band | the Lion Leap's street (section 6.1) |
| Arch (`arch: {half, clear, post}`) | posts ≥ 2.5 m beyond the wall line (corridor edge + 0.4), barrier ≠ `none` there, posts ≥ 12.6 m from a glide line (the contract; check-world's code still tests 8.6); beam ≥ 6.5 m over the highest road sample in the span (±2 m along), ≥ 4 m over a flight | the Propylaia check (gate halves) and the kamara (section 7) |
| Water | nothing where the ground is under the sea unless `water: true` | kaikia only |
| Overhead items vs ramp flights (contract §11.4; Greece's own test) | out of every `rampFlightZones` span (s − 15 … s + 105, road wide, up to 12 m high), or underside ≥ road + 16 | no overhead item on any flight zone |
| Rings (contract §11) | t 0.15–0.85, within ±4 m of the line, ≤ 3 per flight | section 5.3 |

Trees, the cypress rows included, follow the scenery's 4 m rule beside ramp flight zones, as the game's own scenery
does; the 20 m flight-zone rule is for buildings. No Greek building over 10 m stands within 20 m of a flight zone
(the nearest, the bell tower, is about 34 m from the Stair Jump's).

**The shared scenery test** (`tests/scenery-float.test.ts`) runs on every city's routes. It looks for the kinds
named `rock` and `shrub` within 40 m of the road and fails when more than 5 % of either hang over 0.5 m above the
ground (it needs more than 20 of each to check). A city with no `shrub` kind divides 0 by 0 and fails, so Greece's
low bush **is named `shrub`** (section 9.1), and its `drop` sinks rocks and shrubs deeper on slopes, as Japan's does.

### 2.4 Engine requests, each with its fallback

Greece builds and passes every check with none of them; all are **Tier 2**. R1 and R2 touch gameplay files the brief
forbids (`physics.ts`, `race.ts`): they stay requests to the lead and are never built by the city. The lead already
lists them for the gameplay merge (its E1 "open edges, shared with Greece R1" and E2 "falls and respawns"), so the
Greece session only reports them once at M1. The others may be added by the Greece session after M3 under the
brief's additive rule, each recorded in `ENGINE-CHANGES.md`.

| # | Request | Greece uses it for | Without it |
|---|---|---|---|
| R1 | `barrierZones[].side?` (an open edge on one side) | the two danger stretches (section 5.4) | the zones' `'none'` hides the rails; the invisible walls stay; **R1 is never enabled without R2** |
| R2 | a fall respawn: > 6 m below the road or in the sea; fall camera 1.0 s (0.6 s at the quay), 0.3 s fade; respawn ≥ 25 m back, lat halfW/2 towards the wall, speed min(15, 0.6 × profile), ghosted 1.5 s, boost kept, drift chain broken | falling off the quay or the Balcony | walls (R1 not enabled) |
| R3 | `RouteDef.setPieces` and `cameras` | replay cuts, the Icarus sequence (section 6.2) | the director's own shots |
| R4 | `RouteDef.dressedSpans` | the Lion Arches viaduct replaces the engine's pillars | the viaduct's piers stand round the engine pillars (section 7.3) |
| R5 | `RouteDef.lampZones` | lamp pools (section 8.4) | the engine's current pools |
| R6 | `CityDef.title` | the title shot (the Parthenon from the grid at 18.2 h) | the default hero |
| R7 | `CityWater.fadeFrom?` (the water plane fades at 0.85–0.94 · far) | no seam where the sea meets the ring | the ring's lower edge starts at −3°, which hides most of the seam |
| R8 | `Land.rockPaint?`, `patterns?`, `CitySky.wind?`, `fogLayer?`, glitter and whitecaps | ATMOSPHERE 2.3, 2.4, 4.2, 7.1, 7.3 | `ground()` carries the caldera bands; no patterns, gusts or fog layer |
| R9 | `sceneryColour(kind, t, out, x?, z?)` | per-place tints | per-instance `t` only (section 9.2) |
| R10 | `CityAudio.place(route, s)` and `extra?(ctx, bus)` | ATMOSPHERE 10's places and Greek voices | `place` per route, beds only (section 10.5) |
| R11 | a race-event feed for extras (`update(time, atm, camera, live?)`) | crowds that cheer the leader, the Balcony bell on time | crowds react to the camera's distance; the bell is cut |
| R12 | a `danger_` radio scope | "Mind the edge" lines | no danger lines |

**Value order for the look** (ATMOSPHERE 12.3): the water fade (R7), `rockPaint`, wind, rows, `fogLayer`, colour and
bloom, the sea bed. **Cut** for good: the wing-gate portal dress, gantry colours, the `roadEnd` dress, neon signs and
house LOD districts (section 12.4).

### 2.5 Decisions that change the source documents' numbers

- **D1. No grade over 10 %: road heights are pinned.** LAYOUT's routes reach 13.4 % (Helios: 542 m over 10 %, on the
  Skala legs, the quay drop and the finish dip) and 13.1 % (Akropolis: 322 m, the Agora climb and the viaduct
  descent). The brief's test pins "steepest grade (≤ 10 %)". The fix keeps every control point's x and z, so **every
  s value in all four source documents stays valid**, and pins 27 heights on Helios and 10 on Akropolis (section 5,
  `city/pins10.ts` variant `d`). Measured on the engine's own `Track`:
  - Helios: +9.6 % / −9.7 % (0 m over 10 %);
  - Akropolis: +9.9 % (s 640, untouched) / −9.5 % (0 m over 10 %).

  What moves:
  - Helios: the beach road and old port ride a sea wall 1–3 m above the beach (s 590–750), and the Skala climbs an
    even 8.6–9.1 %, hairpins included (they were flat benches between 13 % legs). The road is at most 3.5 m into the
    hillside (s 1108) and 5.0 m above it (s 716). Mill Ridge's start is 2.4 m lower.
  - Akropolis: the Agora corner rides a 3.5 m terrace, then the climb runs in a cutting up to 6.0 m deep (s 386).
    The Lion Arches viaduct grows from 110 m (s 978–1088) to **178 m (s 974.3–1152.3), up to 17 m high**. The Lion
    Leap's apex rises from 5.0 to 9.5 m (its lip, landing and span are unchanged; the Lion ring is 4.7 m higher).
  - Unchanged: the kamara, the Balcony, both ramps' lips and every other ring (within 0.1 m), the Icarus Leap
    (apex 8.4, was 8.55).
- **D2. Event 1 is a Helios event.** The brief asks the first race for a kicker 150–600 race m in. The Akropolis
  Ring's only kicker (the Dig Ramp) is at s 1982, so GAMEPLAY's order (Akropolis Ring first) can't pass. *Skala at
  Dawn* (Helios, the Quay Steps at race m 434) opens the cup (section 11.1).
- **D3. Clearances to the real corridor.** LANDMARKS measured to the asphalt edge and forgot the 2.6 m shoulder, and
  everything was planned to `GLIDE_HALF_WIDTH` 4.6. Section 7 re-places the Propylaia (inner column faces 13.5 m
  off-centre, not 10.5), the kamara (25.4 m opening, not 18.5), the avenue cypress rows (6.5 m beyond the corridor
  edge) and the palaestra (moved to (550, 120)). Every check entry was re-measured against both routes with 8.6
  (`city/checks.ts`).

## 3. The look core (P2)

### 3.1 One material, one atlas

**Adopted:** LANDMARKS §6 (cells, colours, night), with these changes.

- **One material.** Every building, prop shape and boat, and the crowd's figures, use the one
  `MeshStandardMaterial` made by `art/material.ts`: `vertexColors: true`, roughness 0.85, metalness 0, `map` = the
  atlas, plus an `onBeforeCompile` hook. One program and one texture for all of it, so draw calls are geometry
  only. It works on `InstancedMesh` too (the instance colour multiplies). Only the transparent or additive pieces
  (the sea ring, the night billboards; in Tier 2 the dawn haze and the lighthouse beam) have small materials of their
  own.
- **Albedo** = vertex colour × 2 × atlas luminance. The atlas is luminance only with a mean of 0.5, so a flat cell
  leaves the vertex colour (LANDMARKS §6's hexes) unchanged.
- **Night terms**, all × `uLights` (= `Atmosphere.lights`, in the shared `GR_U` uniforms):
  - windows: `#ffc47a` × 1.6 on `WINDOW` cells where `aLit.x ≥ 0` and `aLit.x < uLights × 0.55`;
  - church windows: `CHURCH_WINDOW` cells glow `#ffe0a8` once `uLights > 0.5`;
  - floodlight: `albedo × #ffd9a0 × 0.45 × uLights × aLit.y`. `aLit.y` is baked as the monument's strength ×
    (1 at the foot → 0.35 at the cornice) × facing (0 on the side away from its lights, which stand in a ring 15 m
    out), × 0.15 inside a cella. Strengths: Parthenon 1.0, Propylaia 0.65, maiden temple 0.7, Temple of Helios 0.6,
    bell tower 0.5, theatre seats 0.3 (tinted `#ffcf8a`); everything else 0;
  - moonlight: + 0.05 × `uLights` on `WHITEWASH` and `DOME` cells, so the villages stay legible.
- **The atlas** (`art/atlas.ts`): a 1024² canvas, 16 × 16 cells of 64 px with 4 px gutters (56 px drawn), luminance
  only, painted at load in under 60 ms. The shader samples it with `textureGrad` inside the cell named by `aCell`
  (`fract` of the uv), so mipmaps never bleed between cells. Without `document` (Node, tests) it is a 1 × 1
  `DataTexture` at 0.5. No `fillText` or `strokeText` (a P2 test spies on the 2D context).
- **Cells** (`CELL` in `art/geo.ts`; LANDMARKS codes in brackets; the colour always comes from the vertex):
  `FLAT`, `MARBLE` (M1, M3), `MARBLE_OLD` (M2), `FLUTE` (M6), `ASHLAR` (M4), `POROS` (M5), `TRIGLYPH` (M7),
  `PAVING` (M8), `SEATS` (M9), `NAXIAN` (M10), `RUBBLE` (S1), `WHITEWASH` (W1, W2), `LANE` (P1), `PLANKS` (D1, D3,
  D4), `LOUVRES` (D2), `WINDOW` (G1), `DOME` (R1), `TILES` (R2), `STUCCO` (N1–N3), `CLOISONNE` (C1), `GRAIN` (T1),
  `WEAVE` (K1), `METAL` (B1, I1), `HULL` (H1–H4), `BLOOM` (F1), `MEANDER` (a key-pattern band), `CHURCH_WINDOW`.
- **Window colour.** LANDMARKS E1 `#FFC27A` and ATMOSPHERE 9.3 `#ffc47a` differ by two units: use `#ffc47a` × 1.6
  (section 14).

### 3.2 The Baker and the classical orders

- `art/geo.ts` exports `Baker`: `lm/kit.ts`'s `Acc` plus three attributes. `uv` is box-projected in metres per
  repeat; `aCell` is the atlas cell; `aLit` is `(x: window hash 0..1 or −1, y: flood 0..1)`.
- `art/orders.ts` ports `lm/kit.ts` lines 1–619 to `Baker`, keeping every shape and triangle count: `hash`,
  `T`/`RY`/`RZ`/`RX`/`mul`, `PAL`, `marble`, `box`, `flutedShaft`, `doricColumn`, `ionicColumn`, `maiden`,
  `pedimentPart`, `pediment`, `TempleSpec`, `peristyle`, `doricTemple`, `parthenonSpec`, `heliosSpec`, `propylaia`,
  `pictureHall`, `nikeBastion`, `maidenTemple`, `TheatreSpec`, `theatre`, `stageRuin`, `stoa`. The changes:
  - `propylaia(b, m, clear = 27, …)`: the passage is 27 m between inner column faces (13.5 m each side, D3);
  - `pictureHall(b, m, side, clear = 27, …)` to match;
  - every builder takes `lod: 0 | 1` and returns nothing; the caller owns the transform.
- P4 ports lines 620–790 (`House`, `house`, `dome`, `balconyChurch`, `bellTower`, `chapel`, `millTower`,
  `millWheel`, `kamara`) into `art/village.ts`, with `kamara`'s springing parameter (section 7.5). P5 ports `kaiki`
  into `art/harbour.ts`.
- **Check:** `lm/count.ts` prints every prototype builder's triangles. Each port must match within 2 %.

### 3.3 Sites and detail levels

The ancient buildings are four merged **sites**, all drawn by one extra (`siteExtra` in `art/site.ts`). Each site
builds both detail levels once, at load.

| Site | Package | Holds | Tris LOD0 / LOD1 | LOD0 within (m): Medium / High / Ultra |
|---|---|---|---|---|
| `akropolis` | P2 | Parthenon, Propylaia, picture hall, Nike bastion, maiden temple, the Rock's walls, the terrace walls | 30.3k / 9.1k | 180 / 270 / 360 |
| `theatre` | P3 | cavea, orchestra, stage ruin, stoa | 10.7k / 2.8k | 160 / 240 / 320 |
| `east` | P3 | the Lion Arches viaduct (2.4k / 0.95k), the Agora dig (3.0k / 0.7k), the palaestra (1.4k / 0.5k) | 6.8k / 2.15k | 140 / 210 / 280 |
| `cape` | P3 | Temple of Helios, its peribolos | 4.9k / 1.6k | 220 / 330 / 440 |

- **LOD choice:** the camera's distance to the site's circle (`places.SITES`: centre and radius), with 10 %
  hysteresis. Low: LOD1 everywhere, no maiden temple, no dig, and the stoa without its upper storey.
- **Shadows:** the drawn meshes don't cast. One LOD1 copy per site casts on `SCENERY_SHADOW_LAYER` (7) when
  `ctx.shadows` is on and the preset isn't Low. `setShadows(on)` toggles those copies.
- **TV cameras:** the extra's `bands` give one blocker per tall building (Parthenon, Propylaia, stoa, stage, Temple
  of Helios), so the director never parks a camera behind a column row.
- **The viaduct on Helios races.** Each race draws only its own road, so on a Helios race the east site also draws
  the viaduct's deck slab and parapets (section 7.3).

### 3.4 Props: `buildProps` and the shapes

- `buildProps(items, shadows)` returns a group named `props` (as Japan's; section 12.2's tally counts it as Greece's)
  and buckets the placed items into **500 m cells**. Each cell is baked into one mesh with each item's `Shape`.
  Props have no LOD and look the same on every preset.
  - It skips `CHECK_KINDS` (section 7.6) and `kaiki` (drawn by the kaikia extra).
  - A kind with no shape logs one warning in dev and is skipped.
- `type Shape = (b: Baker, item: PropItem) => void` builds in the item's own frame. The origin is the item's base
  (`item.y`, which the placer puts on the lowest ground under the footprint, minus 0.12), +z is its front, and it is
  scaled by `item.scale`. `item.variant` (0..1) drives all variation. `buildProps` applies the transform.
  - A shape on a slope carries its walls 1.5 m below its base as a skirt.
- `update(time, lights)` sets `GR_U.uLights`; `setShadows(on)` sets `castShadow` on the cell meshes; `loadBaked`
  does nothing; `dispose` frees everything.
- The shape tables are merged in `art.ts` in this order: `EAST_SHAPES` (P3: `lion`), `VILLAGE_SHAPES` (P4),
  `HARBOUR_SHAPES` (P5: including `lighthouse`), `TREE_SHAPES` (P6: `cypress_row`), `NIGHT_SHAPES` (P7: `lamp_post`,
  `lamp_wall`, `lamp_pier`).
- **Test (P2):** every kind in `kit.props.sizes` has a shape, except `CHECK_KINDS` and `kaiki`.

### 3.5 The API freeze (P2's first commit)

P2's first commit creates every art module listed in section 2.1. Each one is a working stub: an empty `SiteDef`, an
empty shape table, or an extra with an empty `Group`. `art.ts` is final from that commit, so no other package
touches it. A package that needs a new shared constant exports it from its own module; `places.ts` changes only
in P1's branch. These signatures don't change after the freeze; anything new is added beside them.

```ts
// places.ts (P1, pure): read by every package
export type SiteId = 'akropolis' | 'theatre' | 'east' | 'cape';
export const SITES: Record<SiteId, { x: number; z: number; r: number; lod0: { medium: number; high: number; ultra: number } }>;
export const SITE_MASKS: { x: number; z: number; r: number; why: string }[]; // no trees and no houses inside

// art/geo.ts (P2)
export const CELL: { readonly FLAT: 0; readonly MARBLE: 1; /* … one per cell of section 3.1 */ };
export type Cell = (typeof CELL)[keyof typeof CELL];
export interface BakeOpts { cell?: Cell; uvScale?: number; lit?: [number, number]; noBottom?: boolean }
export class Baker {
  add(g: THREE.BufferGeometry, colour: string | THREE.Color, m?: THREE.Matrix4, o?: BakeOpts): void;
  tri(a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, colour: string | THREE.Color, o?: BakeOpts): void;
  readonly tris: number;
  geometry(): THREE.BufferGeometry; // position, normal, uv, color, aCell, aLit
}

// art/material.ts (P2)
export const GR_U: { uLights: { value: number }; uTime: { value: number } };
export function greekMaterial(): THREE.MeshStandardMaterial; // one shared instance

// art/site.ts (P2)
export interface SiteDef { id: SiteId; build(lod: 0 | 1, b: Baker, track: Track, preset: QualityPreset): void }
export function siteExtra(sites: SiteDef[], track: Track, ctx: ExtrasContext): CityExtra;

// art/props.ts (P2)
export type Shape = (b: Baker, item: PropItem) => void;
export function buildProps(items: PropItem[], shadows: boolean, shapes: Record<string, Shape>): PropsBuild;

// one export set per art module, each stubbed by P2 and then owned by its package
export const AKROPOLIS_SITE: SiteDef;                                                       // art/akropolis.ts (P2)
export const THEATRE_SITE: SiteDef;                                                         // art/theatre.ts (P3)
export const EAST_SITE: SiteDef; export const EAST_SHAPES: Record<string, Shape>;           // art/east.ts (P3)
export const CAPE_SITE: SiteDef;                                                            // art/cape.ts (P3)
export const VILLAGE_SHAPES: Record<string, Shape>;                                         // art/village.ts (P4)
export function millWheels(track: Track, ctx: ExtrasContext): CityExtra;                    // art/village.ts (P4)
export const HARBOUR_SHAPES: Record<string, Shape>;                                         // art/harbour.ts (P5)
export function kaikia(track: Track, ctx: ExtrasContext): CityExtra;                        // art/harbour.ts (P5)
export function crowd(track: Track, ctx: ExtrasContext): CityExtra;                         // art/crowd.ts (P5)
export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry;           // art/trees.ts (P6)
export function sceneryColour(kind: string, t: number, out: THREE.Color): void;             // art/trees.ts (P6)
export const TREE_SHAPES: Record<string, Shape>;                                            // art/trees.ts (P6)
export function birds(track: Track, ctx: ExtrasContext): CityExtra;                         // art/life.ts (P6)
export function seaRing(track: Track, ctx: ExtrasContext): CityExtra;                       // art/sea.ts (P7)
export function mist(track: Track, ctx: ExtrasContext): CityExtra;                          // art/mist.ts (P7)
export const NIGHT_SHAPES: Record<string, Shape>;                                           // art/night.ts (P7)
export function night(track: Track, ctx: ExtrasContext): CityExtra;                         // art/night.ts (P7)
export function postcard(theme: string, s: PostcardScene): void;                            // art/postcard.ts (P7)

// art.ts (P1's stub, replaced by this in P2's first commit; named `art` as Japan's)
export const art: CityArt = {
  sceneryGeometry, sceneryColour, postcard,
  buildProps: (items, shadows) => buildProps(items, shadows, { ...EAST_SHAPES, ...VILLAGE_SHAPES, ...HARBOUR_SHAPES, ...TREE_SHAPES, ...NIGHT_SHAPES }),
  extras: (track, ctx) => [
    siteExtra([AKROPOLIS_SITE, THEATRE_SITE, EAST_SITE, CAPE_SITE], track, ctx),
    millWheels(track, ctx), kaikia(track, ctx), crowd(track, ctx), birds(track, ctx),
    seaRing(track, ctx), mist(track, ctx), night(track, ctx),
  ],
};
```

Every extra's `update(time, atm, camera)` also sets `GR_U.uLights.value = atm.lights` and `GR_U.uTime.value =
time`, so the props and the sites agree whichever updates first. No extra allocates per frame. Every extra's
`object.name` is `greece-<module>` (`greece-sites`, `greece-mill-wheels`, `greece-kaikia`, `greece-crowd`,
`greece-birds`, `greece-sea-ring`, `greece-mist`, `greece-night`), so section 12.2's tally can tell Greece's own
share from the engine's.

## 4. Ground and water (P1)

### 4.1 The height function

**Adopted:** LAYOUT §3.1 (`tools/greece-region.ts`), ported as `region.ts`, with these changes:

- `PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 }`: the Parthenon's terrace (LANDMARKS P1). Keep
  `PLATFORMS[1]` (the cape: (−1960, −258), r 30, y 66, blend 30).
- `DIG = { x: 300, z: 304, w: 60, d: 40, y: 28, blend: 3 }`: inside the rectangle `h = min(h, 28)`, eased in over
  3 m by `smoothstep`. The pit lies south of the circuit (on its left at s 1968–1982). No trench crosses the road.
- `FINE` adds the chunk `[260, 270, 340, 330]` (the dig's walls) to LAYOUT's four.
- `ISLETS` are unchanged: `[-2560, 300, 170, 46]`, `[-4700, -900, 900, 190]`, `[-3600, 2600, 700, 140]`,
  `[800, 3300, 900, 230]`, `[-5200, 1200, 420, 70]`.
- The sea floor sits at −3 just offshore and falls 22 % to −43, as LAYOUT.
- `land.biome` adds `village` and `plateau` (ATMOSPHERE 2.2's code, verbatim): `village` where
  −1470 < x < −990, −450 < z < −265 and h > 55; `plateau` where the biome isn't `caldera`, z < −400,
  x < `plateauEdgeX(z)` − 30 and x > −1900.
- `land.trees`: town 0.12, village 0.05, caldera 0, olive 0.6, scrub 0.3, plateau 0.15, beach 0.04, rock 0.15.
- `land.ground` replaces LAYOUT's `paint` sketch (section 4.3). `seaLevel: 0`, `waters: []`, `waterAt: () => null`.

### 4.2 Heights to pin

P1's test pins `land.height` at these points to ±0.15 m (`city/heights.ts`, with section 4.1's changes):

| Place | (x, z) | Height | | Place | (x, z) | Height |
|---|---|---|---|---|---|---|
| fishing quay | (−304, 50) | 9.33 | | bell tower | (−1240, −306) | 111.07 |
| the Rock's summit | (40, 40) | 58.24 | | mill 1 | (−805, −540) | 77.91 |
| Parthenon terrace | (62, 76) | 60.00 | | lighthouse | (−2110, −295) | 50.64 |
| cape platform | (−1960, −258) | 66.00 | | Kato Poli church | (−170, 322) | 14.36 |
| orchestra | (18, 206) | 19.00 | | Lykeion | (505, 135) | 38.91 |
| dig floor | (300, 304) | 28.00 | | palaestra | (550, 120) | 39.03 |
| Kameni | (−2560, 300) | 41.87 | | chapels | (−785, −362), (−445, −410), (−1650, −438) | 32.90, 60.00, 80.17 |
| Icarus slot | (−1650, −360) | −11.02 | | old port | (−560, −190) | 4.90 |
| Balcony church | (−1180, −312) | 111.30 | | maiden temple | (−5, 8) | 55.72 |
| Propylaia | (−85, −32) | 49.64 | | | | |

(The prototype without `DIG` gives 31.05 at the dig floor: that's expected.)

### 4.3 `ground()`: what the ground is made of

`land.ground(x, z, h, ny, roadDist, theme, out)` fills `GroundSample` (linear RGB, `veg`, `rock`, `tone`). Colour
constants are made once with `new THREE.Color(hex)` (sRGB in, linear out), never written as linear numbers (LAYOUT's
sketch did that and came out pinkish). The first rule that matches wins:

1. **Under the sea** (h < −0.3): mix `#62c6bd` → `#16456a` by `smoothstep(0.5, 20, −h)`. veg 0, rock 0.
2. **Black sand** (−0.3 ≤ h < 2.2, ny > 0.6, x < −470, z < −150: the caldera's foot from the old port west): mix
   `#2a2624` → `#3b3633` by `smoothstep(0.1, 1.6, h)`. veg 0, rock 0.
3. **Beach** (biome `beach`, or `town` below 2.2 m): `#d9c9a3`, veg 0.
4. **The Rock's faces** (biome `rock`, ny < 0.6): limestone `#c4b393`, rock 1, tone 0.
5. **The caldera bands** (ny < 0.6, h ≥ 2, biome `caldera`, `village`, `plateau`, `scrub` or `beach`): ATMOSPHERE
   2.3's bands, verbatim: `w = h + 5·noise(0.008) + 2·noise(0.05)`;
   - w > 80: pumice `#d8ccb2`;
   - 62 < w ≤ 80: `(w·0.17 + noise(0.02) + 3) % 3` picks ash `#7b746c`, ochre tuff `#b08a52` or rust `#7a3e2c`;
   - 35 < w ≤ 62: rust mixed towards ash;
   - w ≤ 35: dark lava `#4a2f27` mixed towards rust.

   rock 1 and tone 0, so the terrain shader mixes 45 % of this colour into its own stone. Until request R8
   (`rockPaint`, which keeps 85 %) exists, raise these five colours' saturation × 1.6 (in HSL, once, at load) so the
   bands still read.
6. **Everything else:** the biome's style, base mixed towards alt by `n · mix` (n = `land.noise(x, z, 0.012)` mapped
   to 0..1), its `veg`, rock 0, tone 0. Styles (ATMOSPHERE 2.2):

   | Biome | base | alt | mix | veg |
   |---|---|---|---|---|
   | town | `#cbbfa8` | `#b5a587` | 0.35 | 0.25 |
   | village | `#d6cfc0` | `#bdb3a0` | 0.3 | 0.15 |
   | rock | `#b9a98c` | `#a8977a` | 0.4 | 0.35 |
   | olive | `#8f5a3c` | `#b89c5a` | 0.55 | 0.8 |
   | scrub | `#b7a46a` | `#8c8a5a` | 0.45 | 0.9 |
   | plateau | `#b9b1a0` | `#a39886` | 0.4 | 0.5 |
   | caldera | `#7a3e2c` | `#5d4438` | 0.5 | 0.1 |
   | beach | `#d9c9a3` | `#c9b48a` | 0.3 | 0 |

**The other route's lane (Tier 2, cut first).** Each race draws only its own road. Optionally `ground()` paints the
other route's corridor (within 7 m of its centre line, from `roadGrid.dist(otherId, x, z)`; the other route is
Akropolis when `theme` is `'cliff'`, Helios when it is `'city'`) as packed earth `#c9bda5`, or as paving `#b9b2a3`
in `town` and `village`. Without it, the gap the houses leave along the other route reads as an unpaved street.

`roadGrid.ts` (P1, pure) holds, per route, the distance from a 4 m grid's nodes to the centre line (a two-pass
chamfer transform as in `atmo/scatter-cut.ts`'s `distField`, built lazily on first use), plus `dist(id, x, z)` and
`distAny(x, z)` (the smaller of the two). Several packages read it: the tree `pick`, the lane paint, and the house,
lamp and harbour generators. **Its API is in P1's first commit** (section 15.2), because P4 and P6 start from P2's
freeze, before P1's later work lands. A first body may measure brute force from each `Track`'s samples (cached per
route); the chamfer grid replaces it later behind the same two functions, so callers never change.

### 4.4 Water

- `water: { colour: '#0b4f7d', wind: 0.42, calm: 0.16 }`, `seaLevel` 0, no lakes. The sea bed's colours are rule 1
  above.
- The horizon, the far islands and the sun setting into the sea come from P7's sea ring (section 10.3). The water
  plane's fade into the ring is request R7; without it the ring's lower edge starts at −3°, which hides most of the
  seam.

## 5. Routes (P1)

**Adopted:** LAYOUT section 4 (the two routes), with section 2.5's pinned heights. The control points below are
frozen: they replace `tools/greece-routes.ts`. Every x and z is LAYOUT's. Only the heights marked with a third
number are new.

### 5.1 `routes.ts`

```ts
import type { RouteDef } from '../../world/track';
import { GREECE_LAND } from './land';
// PLACEMENTS (section 5.3) and PLANNED (section 5.2) live further down this file; the route builders are
// functions, so they read them after the module has loaded.

const P = (x: number, z: number, y?: number) => (y === undefined ? { x, z } : { x, z, y });

/** Helios Run: Kato Poli's theatre to the Temple of Helios on the western cape (point to point). */
export const heliosRun = (): RouteDef => ({
  id: 'greece-helios', name: 'Helios Run', area: 'Helionisos: caldera rim', city: 'greece',
  land: GREECE_LAND, theme: 'cliff', closed: false,
  points: [
    P(70, 268), P(40, 268), P(-40, 266), P(-115, 262), P(-185, 252), P(-245, 225), P(-284, 178), P(-300, 115),
    P(-304, 50), P(-312, -12), P(-338, -70, 6.0), P(-385, -118, 4.6), P(-440, -155, 9.2), P(-495, -185, 10.8),
    P(-554, -207, 12.0), P(-613, -252, 18.5), P(-672, -296, 25.1), P(-731, -341, 31.6), P(-742.6, -351, 33.1),
    P(-743.8, -366.2, 34.5), P(-733.9, -377.8, 35.7), P(-718.6, -379, 37.1), P(-645, -380, 43.7),
    P(-571, -381, 50.2), P(-497, -382, 56.8), P(-481.8, -383.2, 58.2), P(-471.8, -394.8, 59.6),
    P(-473, -410, 60.8), P(-484.6, -420, 62.3), P(-544, -465, 68.8), P(-603, -509, 75.4), P(-662, -553, 81.9),
    P(-705, -578, 85.6), P(-765, -585), P(-835, -555), P(-900, -497), P(-955, -437), P(-1005, -387),
    P(-1060, -356), P(-1140, -343), P(-1200, -333), P(-1250, -331), P(-1310, -338), P(-1380, -346), P(-1450, -343),
    P(-1500, -340, 97.6), P(-1525, -340), P(-1545, -340, 94.3), P(-1560, -352), P(-1566, -380), P(-1568, -410),
    P(-1580, -440), P(-1610, -458), P(-1650, -463), P(-1690, -458), P(-1720, -440), P(-1732, -410), P(-1734, -380),
    P(-1740, -352), P(-1755, -341), P(-1785, -338), P(-1840, -336), P(-1900, -335), P(-1950, -336, 68.6),
    P(-1994, -337, 64.6),
  ],
  width: 13, barrier: 'stone',
  wingGates: [{ launch: [-1540, -340], land: [-1765, -340] }], // the Icarus Leap
  checkpointSpacing: 320, minY: 3,
  barrierZones: [
    { from: 700, to: 880, kind: 'none' },   // the old port's sea wall (section 5.4)
    { from: 1700, to: 2100, kind: 'wood' }, // Mill Ridge
    { from: 2272, to: 2296, kind: 'none' }, // the Balcony, before the church
    { from: 2326, to: 2412, kind: 'none' }, // the Balcony, after it (stone parapet kept 2296-2326)
  ],
  driftZones: [
    { from: 290, to: 370, name: 'Agora corner' },
    { from: 1100, to: 1500, name: 'The Skala' },
    { from: 2680, to: 3040, name: 'Round the cove' },
  ],
  runoff: {
    stopAt: 190, barrier: 'stone',
    legs: [{ len: 30, curv: 2, grade: -0.03 }, { len: 70, curv: 8, grade: -0.05 }, { len: 90, curv: 9, grade: -0.06 }, { len: 70, curv: 4, grade: -0.04 }],
  },
  closure: { style: 'gate', extras: ['blocks'] },
  ...PLACEMENTS['greece-helios'],
});

/** Akropolis Ring: Kato Poli, the Rock, the Lion Arches and the Lykeion (clockwise circuit). */
export const akropolisRing = (): RouteDef => ({
  id: 'greece-akropolis', name: 'Akropolis Ring', area: 'Helionisos: Kato Poli', city: 'greece',
  land: GREECE_LAND, theme: 'city', closed: true,
  points: [
    P(40, 268), P(-40, 266), P(-115, 262), P(-180, 248), P(-222, 214, 13.2), P(-240, 150, 19.4), P(-246, 80, 25.6),
    P(-244, 25), P(-236, -8), P(-212, -38), P(-172, -48), P(-125, -42), P(-85, -32), P(-20, -24), P(50, -22),
    P(120, -22), P(172, -22), P(190, -22), P(206, -30, 55.5), P(216, -55, 53.0), P(230, -85, 50.1),
    P(258, -108, 46.8), P(300, -118, 42.9), P(340, -110, 39.1), P(368, -88, 35.9), P(380, -58), P(384, -32),
    P(396, -15), P(420, -10), P(460, -6), P(548, 16), P(604, 64), P(626, 140), P(608, 214), P(556, 258),
    P(484, 273), P(390, 271), P(250, 270), P(120, 269),
  ],
  width: 13, barrier: 'stone',
  wingGates: [{ launch: [188, -22], land: [414, -11] }], // the Lion Leap
  checkpointSpacing: 280, minY: 3,
  barrierZones: [{ from: 560, to: 700, kind: 'stone' }],
  driftZones: [
    { from: 220, to: 330, name: 'Agora corner' },
    { from: 560, to: 700, name: 'Propylaia bends' },
    { from: 960, to: 1110, name: 'Lion Arches' },
    { from: 1420, to: 1760, name: 'Lykeion sweep' },
  ],
  ...PLACEMENTS['greece-akropolis'],
});

export const ROUTES = { 'greece-helios': heliosRun, 'greece-akropolis': akropolisRing };
export const ROUTE_ORDER = ['greece-helios', 'greece-akropolis'];
```

- **Field shapes** are the built ones (`track.ts`, as Japan's `routes.ts` uses them): `barrierZones` `{from, to,
  kind}`, `driftZones` `{from, to, name}`, `runoff` `{legs, stopAt, barrier?}`, `closure` `{style, extras}`. The
  circuit has no `runoff` or `closure`.
- **Placements.** Keep `PLACEMENTS` (section 5.3) in `routes.ts` itself and spread each route's entry into it, as
  above. The base already has `src/world/placements.ts` and `RouteDef.ramps`, `rings` and `crowds` (checked
  8 December): import `RampSite`, `RingSite` and `CrowdSite` from it.
- **The other route's road.** Each race draws only its own road. The two share the grid stretch: Helios s 0–290 and
  Akropolis s 2159–2239 → 0–222 lie on the same line. They never cross anywhere else (closest other stretch: Helios
  27.6 m, Akropolis 48.6 m).

### 5.2 `PLANNED`: data for the Tier 2 engine requests

`PLANNED` is pure data in `routes.ts`. Nothing reads it until its request lands (section 2.4). Lamps are the
exception: `lamps.ts` (P7) reads `lampZones` now.

```ts
export const PLANNED: Record<string, {
  setPieces: { s: number; kind: 'low' | 'crane' | 'tunnel' | 'glide' }[];           // R3
  lampZones: { from: number; to: number; side: 1 | -1 | 0; every: number }[];       // R5 (read by lamps.ts now)
  sideBarriers: { from: number; to: number; left: string; right: string }[];        // R1
  dressedSpans: { from: number; to: number }[];                                     // R4
}> = {
  'greece-helios': {
    setPieces: [{ s: 470, kind: 'low' }, { s: 1154, kind: 'crane' }, { s: 2222, kind: 'tunnel' }, { s: 2664, kind: 'glide' }],
    lampZones: [{ from: 36, to: 880, side: 0, every: 26 }, { from: 880, to: 1690, side: 0, every: 32 }, { from: 2100, to: 2412, side: 1, every: 20 }],
    sideBarriers: [{ from: 700, to: 880, left: 'none', right: 'stone' }, { from: 2272, to: 2296, left: 'none', right: 'stone' }, { from: 2326, to: 2412, left: 'none', right: 'stone' }],
    dressedSpans: [],
  },
  'greece-akropolis': {
    setPieces: [{ s: 672, kind: 'tunnel' }, { s: 946, kind: 'glide' }, { s: 1030, kind: 'low' }, { s: 1982, kind: 'crane' }],
    lampZones: [{ from: 0, to: 560, side: 0, every: 26 }, { from: 560, to: 930, side: 1, every: 22 }, { from: 946, to: 1300, side: 0, every: 24 }, { from: 1780, to: 2239, side: 0, every: 26 }],
    sideBarriers: [],
    dressedSpans: [{ from: 974, to: 1152 }],
  },
};
```

The cameras (the Icarus sequence and the sun window, section 6.2) are code, not data. They wait for R3 and are
specified there.

### 5.3 Ramps, rings and crowds (`PLACEMENTS`)

Every row was run through the contract's `validateRamps` and `validateRings` on the regraded routes (both pass).

```ts
export const PLACEMENTS: Record<string, { ramps: RampSite[]; rings: RingSite[]; crowds: CrowdSite[] }> = {
  'greece-helios': {
    ramps: [
      { s: 470, kind: 'kicker', len: 14, h: 1.4, style: 'stone' },  // the Quay Steps (race m 434)
      { s: 2410, kind: 'kicker', len: 16, h: 1.6, style: 'stone' }, // the Stair Jump (Asprochori)
    ],
    rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }], // the Quay ring; the Icarus ring
    crowds: [
      { s: 52, side: 1, size: 3 }, { s: 30, side: -1, size: 1 }, { s: 330, side: -1, size: 0.8 },
      { s: 1150, side: -1, size: 0.7 }, { s: 1800, side: -1, size: 0.6 }, { s: 2311, side: -1, size: 1 },
      { s: 2668, side: 1, size: 1.2 }, { s: 3070, side: -1, size: 1 }, { s: 3246, side: -1, size: 1.5 },
    ],
  },
  'greece-akropolis': {
    ramps: [{ s: 1982, kind: 'kicker', len: 14, h: 1.3, style: 'planks' }], // the Dig Ramp
    rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.55 }],                       // the Agora ring; the Lion ring
    crowds: [
      { s: 22, side: 1, size: 3 }, { s: 0, side: -1, size: 1 }, { s: 672, side: 1, size: 0.8 },
      { s: 930, side: 1, size: 1 }, { s: 1290, side: 1, size: 1 }, { s: 2000, side: -1, size: 0.8 },
    ],
  },
};
```

What these resolve to on the engine's `Track`:

| Item | Route | Where | Resolved |
|---|---|---|---|
| Quay Steps | Helios | s 470 (race m 434), stone kicker on the fishing quay | lip (−302.0, 13.4, 94.1), lands (−306.1, 10.1, 24.2), apex 8.4; flight zone s 455–575 |
| Stair Jump | Helios | s 2410, stone kicker after the Balcony | lip (−1287.0, 111.8, −335.0), lands (−1356.4, 106.2, −344.1); flight zone s 2395–2515 |
| Quay ring | Helios | Quay Steps flight, t 0.5 | (−304.1, 20.2, 59.2), over the fish market |
| Icarus ring | Helios | the gate's glide, t 0.5 | (−1652.3, 93.5, −336.2), over the slot |
| Dig Ramp | Akropolis | s 1982, festival planks over the Agora dig | lip (296.1, 31.2, 270.3), lands (226.0, 26.6, 269.8); flight zone s 1967–2087 |
| Agora ring | Akropolis | Dig Ramp flight, t 0.5 | (261.1, 37.3, 270.1) |
| Lion ring | Akropolis | the gate's glide, t 0.55 | (312.7, 55.4, −13.1) |

- **Crowds.** Each one, with what it watches:
  - Helios: s 52 the theatre (the start crowd, on the cavea's lower treads); s 30 the stoa steps; s 330 the market
    steps at the Agora corner; s 1150 hairpin 1 beside its chapel; s 1800 Mill Ridge; s 2311 the Balcony church's
    terrace; s 2668 the Icarus lip; s 3070 the landing; s 3246 the finish, on the temple platform's paving between
    the temple's north flank and the rim.
  - Akropolis: s 22 the theatre; s 0 the stoa; s 672 the Propylaia; s 930 the lions at the Lion Leap; s 1290 the
    Lykeion gate; s 2000 the dig's fence (the left, beside the pit).

  The contract adds the start, finish, gate and ramp crowds itself.
- **The first race's kicker** is the Quay Steps at race m 434 (the brief's 150–600 window).
- **Kicker rules (contract §11).** All three kickers are ≥ 250 m before the finish (the Dig Ramp is 257 m before the
  line), ≥ 60 m from a gate, outside every drift zone, and on ≤ 0.25 rad of turn. Rings: 2 per route, 1 per flight.

### 5.4 Edges, drift zones and the two danger stretches

- **Barriers.** Stone everywhere (`#d8c8ad`, cap `#ede8dd`), with Mill Ridge's wooden fence (`#6b4a30`, s 1700–2100)
  and the three `'none'` zones above.
- **The two danger stretches** (Helios only; both on the left, the sea side):
  - **the old port, s 700–880:** the road rides the sea wall; on the left lies a 10–13 m stone quay, then a 3–10 m
    drop to the water;
  - **the Balcony, s 2272–2412:** on the left lies a 20–26 m terrace, then a 110 m drop into the caldera. The stone
    parapet stays at s 2296–2326, in front of the Church of the Balcony (LANDMARKS P8), so no car can reach the church.
- **What `'none'` does.** It hides the rails on both sides, and the collision wall stays, so the edge looks open and
  can't be fallen from. That is the Tier 1 behaviour. Making it a real open edge (R1, one side only) needs a fall
  respawn (R2), and both touch `physics.ts`/`race.ts`, so they stay requests to the lead. **R1 is never enabled
  without R2.**
- **M2 check (P8).** If a car scraping the invisible wall reads badly in playtests, switch those zones to `'stone'`
  (a 0.8 m parapet suits a quay and a balcony equally) and record it in `DECISIONS.md`.
- **Drift zones** (as `routes.ts`). Helios: the Agora corner 290–370, the Skala 1100–1500 (both hairpins), Round the
  cove 2680–3040 (for cars that miss the gate). Akropolis: the Agora corner 220–330, the Propylaia bends 560–700, the
  Lion Arches 960–1110, the Lykeion sweep 1420–1760.

### 5.5 Numbers P1 pins (measured on the engine's `Track` with these points)

| | Helios Run | Akropolis Ring |
|---|---|---|
| Length | 3280 ± 15 (race 3214) | 2239 ± 10 |
| Ideal time (stats-lib) | 90.6 s | 58.5 s |
| Steepest grade | +9.6 % (s 1136), −9.7 % (s 2796) | +9.88 % (s 640), −9.49 % (s 972) |
| Over 10 % | 0 m | 0 m |
| Bridge | none | 974.3–1152.3 (178 ± 6 m) |
| Gate glide | (−1540.5, 96.2, −333.1) → (−1764.2, 74.1, −339.3) | (189.0, 58.4, −15.9) → (413.9, 36.0, −10.8) |
| Span / apex / drop | 224 ± 3 / 8.4 ± 0.5 / 22.1 ± 1 | 225 ± 3 / 9.5 ± 0.5 / 22.4 ± 1 |
| Lip / lands (s) | 2664 ± 4 / 3052 ± 6 | 946 ± 4 / 1282 ± 6 |
| Start / finish | start s 36 (34.0, 22.4, 267.9); finish s 3250 (−1962.1, 67.5, −336.3) | s 0 at (40, 22.7, 268) |
| Deepest cut / highest fill | 3.5 m (s 1108) / 5.0 m (s 716) | 6.0 m (s 386) / 7.0 m (s 1154) |

Also pinned: every resolved ring within 1 m of section 5.3, `validateRamps` and `validateRings` empty, steepest
grade ≤ 9.95 %, and the road heights at these stations within ±0.3 m:

- Helios: s 470 12.0, 700 4.6, 900 12.1, 1154 34.5 (hairpin 1), 1438 59.6 (hairpin 2), 1690 81.9, 2222 109.9 (the
  kamara), 2311 111.2, 2664 94.7, 3052 73.9, 3250 67.5;
- Akropolis: s 0 22.7, 276 13.2, 414 25.6, 672 49.6 (the Propylaia), 820 56.4, 946 56.8, 1062 46.9, 1148 39.0,
  1282 35.8, 1982 29.9.

The Akropolis Ring's engine bridge pillars stand at s 984.3 + 24k up to 1152.3. The viaduct (section 7.3) is built
round them.

## 6. The two leaps

### 6.1 The Lion Leap (Akropolis, s 946 → 1282)

- **The flight.** From the end of the Sacred Way east over the Rock's flank and the town, past the four lions,
  through the Lion ring (t 0.55), landing in the Lykeion's approach.
  - Span 225 m, apex 9.53 m, drop 22.4 m, 7.8 s in the air for the Albatross.
  - Regrading raised the apex from 5.0 to 9.5 m (section 2.5). It now clears the street with room to spare.
- **The band under it.** The line's height above the ground, along the glide (t) and over its ±12.6 m band
  (`GLIDE_HALF_WIDTH` 8.6 + 4):

  | t | .15 | .20 | .25 | .30 | .35 | .40 | .45 | .50 | .55 | .60 | .65 | .70 | .75 | .80 | .85 | .90 |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
  | above the centre (m) | 8.7 | 13.8 | 19.1 | 20.3 | 21.2 | 23.5 | 23.0 | 22.2 | 20.6 | 19.0 | 17.3 | 15.2 | 13.3 | 10.9 | 6.3 | 4.2 |
  | lowest over the band (m) | 6.6 | 8.8 | 11.8 | 14.0 | 19.7 | 23.1 | 22.2 | 21.5 | 20.3 | 18.9 | 17.0 | 14.7 | 12.5 | 9.9 | 6.2 | 3.7 |

- **The street under the line** (P4, `underGlide`). Kato Poli's "Lion street" runs under the flight.
  - Inside the band, houses may stand only at t 0.35–0.65, as `underGlide: true` props, each no taller than
    band-min(t) − 10.5 m (check-world needs 10 m) and never over 8 m (2 storeys).
  - P4 computes band-min from the real `Track`'s glide, not from this table. Awnings and pergolas there stay ≤ 2 m.
  - Everywhere else the band is empty: no house, tree or lamp, and everything keeps ≥ 12.6 m + r off the line.
- **The lions** (P3 builds them; P1 places them). Four `lion` props (r 1.5, height 4) at (142.2, −37.9),
  (142.2, −6.1), (154.2, −37.9) and (154.2, −6.1), on the Sacred Way just before the lip, two on each side.
  - 5.3 m from the corridor; 26.0–41.6 m from the glide line (under 10 m tall, so the 20 m landmark rule doesn't apply).
  - Lions face the road; plinths stand on the ground. They are `EAST_SHAPES.lion`, not part of the east site's mesh.

### 6.2 The Icarus Leap (Helios, s 2664 → 3052) and its cameras

- **The flight.** Off the rim's edge across Icarus Cove (the sea slot at (−1650, −360), its floor at −11 m), straight
  at the Temple of Helios on the far cape.
  - Span 223.8 m, apex 8.35 m, drop 22.1 m, bearing about −91.6°.
  - Through the Icarus ring (t 0.5, 93.5 m above the sea), landing on the cape road at s 3052.
  - It saves 8.7–9.4 s against the cove road.
- **In the race** (no cuts while the player drives). The chase camera's glide mode frames it.
  - At event 5 (Helios Run, the leader at the lip at 19.007 h) the sun is at bearing −79.8°, 1.2° up: 12° left of
    the glide and just above the horizon.
  - The temple's front is a dark six-column silhouette on the sun's glitter path, 3–8° below-left.
  - The event's sweep (18.68 → 19.08) and sun yaw (−0.156) were solved for this with `gp/solve-sun.ts`. Keep them
    exact.
- **Replay: the Icarus sequence** (R3; specified now, built only with R3; ported from `gp/cams.ts`):

  | Glide time | Cut | Camera |
  |---|---|---|
  | 2 s before the lip | trackside | the lip crowd, s 2668 right |
  | t 0–0.3 | far rim | fixed at (−1790, 75, −318), looking 97° (east), pitch 7°: the car leaps straight at the camera |
  | t 0.3–0.55 | slot floor | fixed on the water at (−1650, 2.5, −260), looking north and up, 60° vertical FOV: the car crosses the sky gap through the ring |
  | t 0.55–0.95 | sun lock | 60 m back from the car along the sun's direction, dropped 2 m, 14° vertical FOV: the car on the sun, the temple below-left. Never before t 0.35 |
  | landing | trackside | the landing crowd, s 3070 left |

  - **Fallback when the sun isn't ahead** (more than 40° off the glide's bearing or more than 15° up: the dawn and
    noon events): lock on the temple instead, 60 m back along the line from the temple through the car.
  - The Lion Leap uses the same logic, locked on the Parthenon and looking back.
- **The finish** (Helios Run). Trackside on the temple platform at (−1975, 67.6, −285), panning with the car past
  the crowd. Then one more cut, the **sun window**:
  - the camera stands on the line from the sun through the centre of the west front's central bay, **50 m from it**
    (just outside the east front, 5.1–5.6 m above the platform, about 27.6 m east of the temple's centre on its axis);
  - it looks along the sun, so the sun sits inside the far bay and the near bay frames it again;
  - it is computed per frame from the sun.

  LANDMARKS' 107 m would put the camera 2.2–3.4 m underground with this sky (section 14).

## 7. Landmarks

**Adopted:** LANDMARKS sections 2–4 (every recipe, its materials, its LOD numbers and its IP note), with the changes
below. Positions are the ones in this section and section 7.6. Where LANDMARKS gives another centre or clearance,
this file wins (section 14).

### 7.1 The Akropolis site (P2: `art/akropolis.ts`)

- **The Parthenon** (LANDMARKS 2.1, unchanged). Terrace centre (62, 60, 76), long axis east–west (`rotation.y = 0`),
  west front towards the Propylaia, true size (stylobate 30.9 × 69.5 m, 46 columns, 40 standing). The terrace wall
  (poros, 1.2 m courses, 2–7 m) runs along its south and east sides. LOD0 14,034 / LOD1 3,594 tris.
- **The Propylaia** (LANDMARKS 3.1, D3 changes):
  - Frame: centred on the road at s 672: (−85.3, 49.6, −32.1), bearing 80.0°, `rot` −1.7461 (local +x uphill along
    the road, local −z north, the road's left), half width 6.79.
  - **Inner column faces 13.5 m either side of the centre line (27 m clear)**, not 10.5. `propylaia(b, m, 27, 1.8,
    lod)`. The broken pediment's two parts stop 12.9 m from the centre line, so nothing spans the road and nothing
    stands over the corridor.
  - Picture hall: local x −18 to −4, north (left). Nike bastion: centred about local (−22, +21.5), south. The three
    fallen architrave blocks lie outside the corridor plus 4 m.
  - The great stair stops 1.5 m short of the corridor edge (not the asphalt's).
  - Levels follow the road: the west half of each wing sits on the lower level, the east half 1.8 m higher.
  - LOD0 3,812 + picture hall 620 + Nike 2,854.
- **The maiden temple** (LANDMARKS 3.3; P2 moves it): (−5, rock, 8), long axis east–west, both porches on the north
  side facing the Sacred Way. Its porch fronts are 7.1 m beyond the corridor. Dropped on Low. 7,746 / 2,210.
- **The Rock's walls** (LANDMARKS 3.2): about 45 segments along the `ROCK` superellipse's south, west and east edges,
  each ≥ 5 m outside both corridors, plus the Parthenon's terrace walls. About 1,200 tris, LOD0 = LOD1.
- **Site total:** 30.3k / 9.1k tris (LOD0 within 180 / 270 / 360 m on Medium / High / Ultra).

### 7.2 The theatre site (P3: `art/theatre.ts`)

- **The theatre** (LANDMARKS 3.4): orchestra (18, 19, 206); the cavea on the terrain's `THEATRE` cone (orchR 12,
  caveaR 62, rake 0.43, spread 2.2 rad), opening south to the Theatre Straight; 22 tread bands drawn as 66 rows by the
  `SEATS` cell; the diazoma at r 36. 3,344 / 720.
- **The stage ruin** (LANDMARKS P3): no higher than 2.5 m across its middle 36 m, with two 6.5 m fragments (two Ionic
  columns and a beam) at its ends only, at z 222–229. 1,802 / 714.
- **The stoa** (LANDMARKS 3.5): three sections of 46.5 × 18 m centred at x −96.75, −50.25 and −3.75, z 299,
  colonnade facing north.
  - **Each section's floor is the lowest ground under its footprint + 0.3 m** (about 14.2, 16.0 and 18.4 m). Each
    sits on a stepped base whose skirt runs 1.5 m into the ground.
  - This replaces LAYOUT's 20 / 16 / 12.5, which ran against the slope.
  - Low drops the upper storey. 5,526 / 1,386.
- **The start crowd** sits on the cavea's lower treads (section 8.3).
- **Site total:** 10.7k / 2.8k (160 / 240 / 320 m).

### 7.3 The east site (P3: `art/east.ts`)

- **The Lion Arches viaduct** (LANDMARKS 3.6, redesigned by D1). It carries the Akropolis Ring from s 974.3 to
  1152.3 (178 m), descending at −9 %, the deck up to 17 m above the ground. It is data-driven from `track.bridge`
  and the road's heights.
  - **Piers:** 3.2 m along the road × 15 m across, at s 984.3 + 12k up to s 1140.3 (14 piers, 12 m bays). Every
    engine pillar (s 984.3 + 24k) stands inside a pier, so the viaduct looks right with or without R4.
  - **Abutments:** west s 962–976 and east s 1148–1160 (the east one joins the 7 m embankment).
  - **Arches:** semicircular, 8.8 m openings, springing where the deck is 4.4 m + 1.2 m above it; ring, spandrels
    and string course as LANDMARKS. A bay whose deck is less than 4 m above the ground is solid, with a blind arch.
  - **The deck:** the engine draws it on Akropolis races. **On Helios races the east site draws its own deck slab and
    stone parapets**, because each race draws only its own road.
  - Ashlar `#C9A97E` (`ASHLAR` cell). About 2,400 / 950 tris.
- **The Agora dig** (LANDMARKS 3.7, changed): the pit is `DIG` (300, 304), 60 × 40 m, floor 28.0, **entirely south
  of the circuit** (its left at s 1968–1982). **No trench crosses the road.** The Dig Ramp is the contract's
  `'planks'` kicker on the road itself. Everything stands ≥ 5 m from the corridor; nothing over 2 m within 20 m of the
  flight zone (s 1967–2087). Dropped on Low. About 3,000 / 700.
- **The palaestra** (LANDMARKS 3.8, moved): **(550, 120)**, 40 × 40 m, ground 37.4–40.8, 42.8 m beyond the
  corridor. Its two cypress rows are in `rows.ts`. About 1,400 / 500.
- **The lions** are props (`EAST_SHAPES.lion`, section 6.1), not part of the site mesh: about 180 tris each,
  Naxian marble `#DCD6C8`.
- **Site total:** about 6.8k / 2.15k (140 / 210 / 280 m).

### 7.4 The cape site (P3: `art/cape.ts`)

- **The Temple of Helios** (LANDMARKS 2.2 and P4): platform centre (−1960, 66, −258), r 30; Sounion's plan at × 1.5
  (stylobate 20.2 × 46.7 m, 6 × 13 columns 9.15 m tall, 16 flutes).
  - Long axis on bearing −79.9 / 100.1 (`rotation.y` = +0.175 rad), east front towards the Icarus lip; 16 columns
    standing.
  - Marble `#E8DCC6`, 4 % restoration blocks. 4,732 / 1,434.
- **The peribolos:** a rubble wall 0.8–1.2 m high round the platform's rim, with a 6 m gap on the road side.
- **The five temple cypresses** stand **inside** the peribolos (`rows.ts`, section 9.3), not outside it as LAYOUT
  had them.
- **The finish crowd** stands on the platform paving between the temple's north flank and the rim (crowd s 3246).
- **Site total:** 4.9k / 1.6k (220 / 330 / 440 m).

### 7.5 The kamara and the landmark props (P4: `town.ts`, `art/village.ts`)

These are fixed props (`town.ts`) drawn by `VILLAGE_SHAPES`, so they merge into the 500 m prop cells.

- **The kamara** (LANDMARKS 4.4, D3 changes):
  - At (−1100.5, 109.9, −348.1), `rot` 1.6991, a vault 24 m long along the road (Helios s 2210–2234).
  - **Opening 25.4 m between the piers** (not 18.5), piers 3.4 m thick (post centres ±14.4 m).
  - Semi-elliptic vault: springing 4.2 m, rise 6.8 m, crown 11.0 m; 8.65 m high at the wall line.
  - The room on top, its blue dome and the parapets as LANDMARKS. `kamara(b, m, 25.4, 6.8, 24, lod, springing 4.2)`.
  - Registered as an arch: `arch: { half: 14.4, clear: 8.6, post: 1.7 }`. Its posts at (−1098.7, −333.8) and
    (−1102.4, −362.4) stand 3.10 m beyond the wall line.
  - Low: the piers and the vault only. 534 / 110.
- **The Church of the Balcony** (−1180, 111.3, −312) and its **bell tower** (−1240, 111.1, −306): LANDMARKS 4.2, on
  the caldera side (left), behind the 30 m stone parapet (section 5.4).
- **Asprochori's other two churches** at 0.7 scale (h 8.4, r 6.3):
  - (−1330, 108.3, −372), with a blue dome, 15.6 m beyond the corridor;
  - (−1080, 110.5, −322), with a terracotta dome, 13.1 m beyond.

  LAYOUT's spots (−1270, −312) and (−1290, −315) are only 5.1 and 4.8 m from the corridor, so they are void.
- **Chapels** (LANDMARKS 4.2):
  - Skala hairpin 1: (−785, 32.9, −362);
  - Skala hairpin 2: (−445, 60.0, −410);
  - the cove chapel: (−1650, 80.2, −438), 88.9 m from the glide line.
- **The Kato Poli church** (LANDMARKS P9, Byzantine, cloisonné, tiled dome): (−170, 14.4, 322). About 500 / 200.
- **The windmills** (LANDMARKS 4.3): five towers (r 3.4, 13 m with the cap) at z −540, x −805, −778, −751, −724 and
  −697, sails facing south.
  - 15.5, 26.9, 33.0, 29.0 and 17.8 m beyond the corridor.
  - The eight-sail wheels are one `InstancedMesh` of 5 in the `millWheels` extra (P4), turning at 0.25–0.4 rev/s with
    a per-mill phase; still on Low.
- **The lighthouse** (P5, `HARBOUR_SHAPES.lighthouse`): (−2110, 50.6, −295), a 14 m whitewashed round tower with a
  lantern room. Its flash belongs to P7's night extra.

### 7.6 Check entries, masks and the vertex sweep (P1: `sites.ts`)

The site meshes aren't props, so `placeProps` and check-world can't see them. `siteChecks(track)` adds invisible
`chk_*` fixed props that stand in for each site's footprint:
- `buildProps` skips `CHECK_KINDS`;
- check-world measures them on both routes;
- trees keep `radius + r + 1` away from them.

Every entry clears 4.5 m (the drop threshold), most by much more.

| Kind | Centre (x, y, z) | r | height | Beyond the corridor: Helios / Akropolis (m) | Other |
|---|---|---|---|---|---|
| `chk_parthenon` | (62, 60.0, 76) | 38 | 22 | 50.7 (Akropolis) | 110.1 from a glide; tall rule 94.1 |
| `chk_maiden` | (−5, 55.8, 6) | 12.8 | 13 | 7.1 | |
| `chk_stoa` × 3 | (−96.75, 14.1, 299), (−50.25, 15.9, 299), (−3.75, 18.3, 299) | 9 each | 15 | 17.3 / 16.9; 15.3 / 15.2; 13.8 / 13.8 | |
| `chk_cavea` | (18, 26.7, 176) | 34 | 4 | 48.4 / 48.5 | |
| `chk_stage` | (18, 20.0, 225.5) | 3.5 | 6.5 | 29.5 | |
| `chk_dig` × 3 | (280, ·, 306), (300, ·, 306), (320, ·, 306) | 15 each | 3 | 11.7, 11.6, 11.5 | |
| `chk_palaestra` | (550, ·, 120) | 29 | 6 | about 34 (42.8 measured at r 20) | 160.2 from a glide |
| `chk_temple` | (−1960, 66.0, −258) | 28 | 12 | 41.1 | 175.4 from a glide; tall rule 159.4 |
| `chk_propylaia` | (−85.3, 49.6, −32.1), `rot` −1.7461 | arch `{half 20.0, clear 15, post 6.5}` | 15 | posts at (−81.8, −51.8) and (−88.8, −12.4), 3.71 m beyond the wall line | barrier `stone` there |
| `chk_picture` × 2 | Propylaia local (−14.5, −20.8) and (−7.5, −20.8) | 5.3 | 9 | 5.4, 5.8 | |
| `chk_nike` × 2 | Propylaia local (−26, +21.5) and (−18, +21.5) | 6 | 13 | 7.9, 7.0 | over 10 m: far from both glides |

- `y` is what `fixedItem` computes (the footprint's lowest ground − 0.12); "·" means "as computed". Heights are the
  check heights, not the buildings'.
- `CHECK_SIZES` gives each kind's `{radius, height}`.
- The Propylaia's arch entry exists because each half is too wide for a circle near the road: check-world then
  holds its posts to the arch rule.
- Measured by `city/checks.ts` with `GLIDE_HALF_WIDTH` 8.6. P1's test re-measures every entry on both routes and
  fails under 5.0 m (arch posts: under 3.0 m beyond the wall line).

**The prop landmarks' own clearances**, measured the same way (P4/P5 test them):

| Prop | Beyond the corridor (m) | Glide line (m) |
|---|---|---|
| Balcony church | 5.3 | |
| bell tower (h 14) | 12.5 | over 28.6 + r |
| Kato Poli church | 49.2 / 51.5 | |
| chapels h1, h2, cove | 23.4, 9.9, 11.3 | cove 88.9 |
| windmills (h 13) | 15.5, 26.9, 33.0, 29.0, 17.8 | far |
| lions | 5.3 | 41.6, 37.7, 31.0, 26.0 |
| lighthouse (h 14) | 46.9 | far |
| kamara posts | 3.10 beyond the wall line | far |

**`SITE_MASKS`** (`places.ts`): circles inside which `pick` grows no tree and `town.ts` puts no house:
- Parthenon (62, 76) r 42; maiden temple (−5, 6) r 16; Propylaia (−85, −32) r 30;
- theatre (18, 206) r 64; stoa (−96.75, 299), (−50.25, 299), (−3.75, 299), r 26 each;
- dig (300, 304) r 40; palaestra (550, 120) r 30; cape platform (−1960, −258) r 34;
- the kamara (−1100.5, −348.1) r 18; every church and chapel at its r + 3.

**The vertex sweep** (P2 and P3 acceptance, one test per site, run on both routes). Take every LOD0 vertex more
than 0.3 m above the ground under it. Its horizontal distance to each route's corridor must be ≥ 4.0 m. If it is more
than 10 m above that ground, it must also be ≥ 20 m from each glide band. Exempt:
- the viaduct and its abutments, within 7.5 m of the Akropolis centre line between s 962 and 1160;
- the Propylaia's wings, which are held to the arch rule instead: their vertices ≥ 2.5 m beyond the wall line.

This catches a site mesh that outgrows its check circles.

## 8. Villages, harbour, crowds and lamps

### 8.1 Houses (P4: `town.ts`, `art/village.ts`)

**Adopted:** LANDMARKS 4.1's four kinds and their recipes. **Changed:** houses are fixed props baked into
`buildProps`' 500 m cells. LANDMARKS' instanced districts and their far boxes are cut (section 12.4): that saves the
8 district calls and the 450 m swap.

| Kind | Tris | Size (`TOWN_SIZES`: radius, height) | Notes |
|---|---|---|---|
| `house_cube` | 42 | 3.6, 4.5 | 1 storey; chimney on 45 % |
| `house_stack` | 84 | 3.8, 7.5 | roof room (2 storeys), pergola on 60 %, outside stair on 40 % |
| `house_vault` | 82 | 3.6, 5.0 | barrel roof; a cave house is a vault sunk into the cliff so only its front shows |
| `house_neo` | 50 | 4.2, 9.5 | 3 storeys of stucco (`#D9A560`, `#D8A0A0`, `#E3C3A3`), hipped tile roof, tall green shutters |

- **One seed per house.** `variant` (0..1) is the house's seed. It drives the footprint (4–6 m, ±25 %), the height
  (±20 %), the whitewash (W1 or one of three off-whites), the door and shutters (blue 70 %, green 15 %, oxblood
  10 %, open-dark 5 %) and the window hashes. Each item also sets its own `radius`, `height` and `rot`.
- **Kato Poli** (300–380 houses).
  - **Where:** the `town` biome; never on the Rock (the `ROCK` superellipse), in `SITE_MASKS`, on the quay (h < 2.2),
    in water, or on slopes over 0.35.
  - **Spacing:** a 6 m jittered grid aligned to the nearest road, at least **9.4 m + r beyond both corridors** (12 m
    from the asphalt).
  - **Mix:** cube 35 %, stack 30 %, vault 10 %, neo 25 %. The neo fronts form the waterfront row between the stoa and
    the fishing quay (LANDMARKS P9) and the streets behind it.
- **Asprochori** (190–240 houses).
  - **Where:** the `village` biome, in rows parallel to the rim, plus a caldera-side strip 15–35 m deep stepping
    down the cliff.
  - **Spacing:** at least **5.0 m + r beyond both corridors**.
  - **Mix:** cube 40 %, stack 35 %, vault 25 %. On slopes over 0.6, vaults become cave houses.
- **Near flights.** Every house keeps ≥ 12.6 m + r from both glide lines, except the Lion street's `underGlide`
  houses (section 6.1). Within 20 m of a ramp flight zone (Helios s 455–575 and 2395–2515, Akropolis s 1967–2087),
  houses are ≤ 8 m and `house_neo` keeps 2 storeys.
- **Determinism.** `townFixed(track)` returns the same list for both routes, from a fixed seed. The generator uses
  `roadGrid.distAny`, so every house clears both corridors, including the undrawn road (the lane).
- **Landmark props** (section 7.5) come first. Houses keep 3 m clear of them and of each other.

### 8.2 The harbour (P5: `harbour.ts`, `art/harbour.ts`)

**Adopted:** LANDMARKS 5, with these spots and kinds (`HARBOUR_SIZES`).

| Kind | Size (r, h) | Where | Notes |
|---|---|---|---|
| `kaiki` (`water: true`) | 4.5, 4 | **fishing quay, 12 boats, `rot` 0** (axis east–west, stern to the quay): (−340.5, 20), (−338.5, 28), (−338.5, 36), (−336.0, 44), (−337.0, 52), (−342.5, 60), (−343.0, 68), (−344.0, 76), (−345.0, 84), (−339.5, 92), (−339.0, 100), (−340.0, 108). **Old port, 6 boats, `rot` 1.22** (stern to the quay, south-west of the sea wall): (−596.1, −193.9), (−585.1, −189.9), (−574.1, −185.9), (−563.1, −181.9), (−552.1, −177.9), (−541.1, −173.4) | every hull in water (centre −1.7 to −4.5 m, both ends below −0.3 m), 11.3–28.9 m beyond the corridor. `kaiki()` (98 tris), band colours H1–H4 in turn |
| `bollard` | 0.4, 0.8 | every 8 m along both quay edges, 1.5 m in from the water | 14 tris |
| `nets` | 1.0, 0.6 | 8 on the fishing quay, 4 at the old port | orange and yellow lumps |
| `taverna` | 1.6, 1.0 | 10 along Helios s 370–566 (left, on the quay) and 6 at the old port | a table, 4 blue chairs, a white or blue-check cloth |
| `awning` | 2.5, 2.6 | over the taverna groups (one per 2 tables) | canvas K1 on timber posts |
| `stall` | 2.0, 2.0 | 6 at the fish market, about (−322, 60) | nothing taller than 2 m within 20 m of the Quay ring |
| `lighthouse` | 3, 14 | (−2110, −295) | a whitewashed round tower and lantern room |

- **Clearance.** Every harbour prop stands ≥ 5 m beyond both corridors and on dry ground (h ≥ 0.5), except kaikia.
  P5's test checks each one.
- **Kaikia are drawn by the `kaikia` extra**, not by `buildProps`. The extra reads its spots from
  `harbourFixed(track)`. It draws two `InstancedMesh`es of 18 in the shared material, sharing matrices: the hull
  (antifouling `#7A2B23`, white topsides, wheelhouse, mast) and the band strip (white vertices × `instanceColor` =
  H1–H4).
  - The boats float at sea level, not at the item's `y`.
  - They bob: heave ±0.15 m, pitch ±2°, roll ±3°, a per-boat phase, matrices updated per frame with no allocation.
  - 2 calls, no shadows. Painted bow eyes are Tier 2.
- **No names, numbers, liveries or lettering** on any boat (section 13).

### 8.3 Crowds (P5: `art/crowd.ts`)

The base game draws no spectators (GAMEPLAY 4.2). Greece draws its own.
- **Which spots:** the route's `crowds` (section 5.3) plus the contract's automatic spots: start and finish (size 1),
  the gate lip (0.8), every ramp lip (0.7), each on both sides. If B's `src/audio/crowd.ts` exports its spot list,
  use it; otherwise compute the same list.
- **How many:** `round(12 · size)` figures per spot, so the theatre's size 3 gives 36. Greece's spots total about
  190 figures.
- **Where each figure stands:**
  - in a band 4–9 m beyond the corridor edge, over 15 m along the road (30 m for size ≥ 2), on the spot's side,
    facing the road;
  - on dry ground, ≥ 12.6 m from both glide lines, outside other sites' masks;
  - a figure whose spot fails moves 2 m outward, up to three times, else it is dropped.
- **Two special spots:**
  - the theatre spot (Helios s 52, Akropolis s 22) seats its figures on the cavea's lower treads (bands 1–6), facing
    the road, seated at 0.8 height;
  - the temple spot (Helios s 3246) stands on the platform paving between the temple's north flank and the rim.
- **The figure:** about 40 tris (box body, octahedron head, two raised-arm quads). Per-instance colour from `#F4F1EA`,
  `#1F5FA8`, `#D9A560`, `#B75B3A` and `#7f8c68`.
- **Drawing:** one `InstancedMesh` in the shared material: 1 call (+1 shadow on High and Ultra). Spots more than
  250 m from the camera are hidden (re-sorted every 0.25 s).
- **Cheering (Tier 2, section 15.3):** a hop of up to 0.25 m in the instance matrices, for spots within 120 m of the
  camera. Without R11 there are no race events, so the hop scales with the camera's nearness. Tier 1's figures
  stand still, arms raised; the crowd's sound (the gameplay branch's `crowd.ts`) carries the cheering.

### 8.4 Lamps (P7: `lamps.ts`)

`lampsFixed(track)` lines **this route's** `PLANNED.lampZones` (section 5.2), so each route gets its own lamps
(about 130 on Helios, 110 on Akropolis).

| Kind (ATMOSPHERE 9.1) | Size (r, h) | Where | Light |
|---|---|---|---|
| `lamp_post`: Fanari Limani, a 4.2 m cast-iron post (`#2B2D31`), four-pane lantern | 0.9, 4.2 | Kato Poli, the waterfront, the old port, the Akropolis Ring | `#ffb35c` |
| `lamp_wall`: Kandili Toichou, a whitewashed 2.8 m post with a bracket lamp | 0.9, 2.8 | Asprochori (Helios s 2100–2412, right) | `#ffc47a` |
| `lamp_pier`: Lychnos Skalas, a 1.1 m stone-pier lantern | 0.9, 1.1 | the Skala (Helios s 880–1690) | `#ffb35c` |

- **Placement:** each lamp's centre is 5.9 m beyond the corridor edge (r 0.9, so 5.0 m clear), every `every` metres,
  on the zone's side(s).
- **Skipped:** wet ground, slopes over 0.5, the viaduct (Akropolis s 974–1152), flight zones, `SITE_MASKS`, and spots
  within 3 m of another prop.
- Lamps are fixed props drawn by `NIGHT_SHAPES`. Their glass is a `WINDOW`-like cell lit by the night terms.
- **Taverna garlands** (Tier 2, section 15.3; Girlanda Tavernas, `#ffd27a`, 3.5 m up) are bulbs in P7's billboard
  batch, six over each `taverna` item (read from `harbourFixed`).
- Without R5, the road's lamp pools are the engine's own. `GREECE_LAMP` (`#ffb35c`) is used by Greece's own lamp
  heads and pools when R5 lands.

## 9. Nature (P6: `trees.ts`, `rows.ts`, `art/trees.ts`, `art/life.ts`)

### 9.1 The six kinds and the cut

**Adopted:** ATMOSPHERE 3.1 and 3.2, with the changes below. The changes come from the measured cut
(`atmo/scatter-cut.ts`).

| Kind | Shape | Tris LOD0 / LOD1 | `radius` | Colour | Shadow | `bands` |
|---|---|---|---|---|---|---|
| `olive` | **Greece's own olive** (≤ 216 / 50, built with `world/treeShapes`' `blob`, `trunk` and `assemble`): a gnarled split trunk, 3 grey-green crown blobs | 216 / 50 | 2.9 | `#7f8c68`, trunk `#7a7266` | yes | `[[0.4, 0, 2], [2.6, 2, 5.5]]` |
| `cypress` | the game's cypress | 192 / 90 | 0.95 | `#26391f` | yes | `[[0.9, 0, 11]]` |
| `pine` | Aleppo pine (`atmo/kinds.ts` `aleppo`) | 356 / 50 | 5.2 | `#56703a`, bark `#6e5a48` | yes | `[[0.4, 0, 6], [4.2, 6, 10]]` |
| `shrub` | the game's bush shape (maquis, thyme, oleander); **named `shrub`** for the shared float test (section 2.3) | 80 / 40 | 1.3 | by `t` (9.2) | no | `[[1.2, 0, 1.3]]` |
| `rock` | the game's rock | 80 / 20 | 1.6 | by `t` (9.2) | yes | `[[1.4, 0, 1.1]]` |
| `agave` | agave (`atmo/kinds.ts` `agave`) | 56 / 21 | 1.3 | `#7f9a8f` | no | `[[1.0, 0, 1.3]]` |

**`pick(biome, x, z, h, slope, r)`** is ATMOSPHERE 3.2's code with seven changes:
1. `roadDist` = `roadGrid.distAny(x, z)` (P1). The real `pick` gets no road distance.
2. **The far band** (`roadDist ≥ 150`) keeps trees only: olive, cypress and pine.
3. Shrub and rock weights × 0.7; agave × 0.5.
4. Rocks only in the `rock`, `caldera` and `scrub` biomes.
5. `null` inside any `SITE_MASKS` circle.
6. It returns the kind only. ATMOSPHERE's `scale` and `stretch` formulas move into `scale(kind, v, far)` (the same
   near and far; cypress multiplies by its stretch). Tints move to `sceneryColour` by `t`.
7. `drop(kind, scale, slope, biome)`: trees 0.3 + 1.5 · slope; rock (0.3 + 0.9 · slope) · scale; shrub
   0.2 + 0.65 · slope · scale; agave 0.1 + 0.6 · slope · scale. (A flat drop doesn't follow the slope, and
   `tests/scenery-float.test.ts` checks each rock's and shrub's base against the drawn terrain. Japan's kit sinks its
   rocks and shrubs with the same slope-scaled form, (0.3 + 0.75 · slope) · scale and 0.2 + 0.6 · slope · scale, and
   passes; Greece's slopes run steeper, hence the slightly larger factors. P6 tunes them until the test passes.)

Simplex seeds 9011 (grove, 0.0065), 7723 (scrub, 0.021) and 5531 (rocky, 0.03, > 0.45 adds 0.35), as ATMOSPHERE.

**Measured** with the cut (`atmo/scatter-cut.ts`, the engine's `placeScenery` and `buildScenery` counting):

| Preset | Helios: calls / tris | Akropolis: calls / tris |
|---|---|---|
| Medium p95 (max) | 55 (66) / 167k (179k) | 77 (80) / 204k (230k) |
| Low | 33 / 73k | 41 / 82k |
| High | 73 / 236k | 97 / 311k |
| Ultra | 77 / 251k | 100 / 356k |

The cuts in reserve (section 12.3), re-measured by the critic with the same script and the settings above
(`OLT=216 BR=0.7 AG=0.5 ROCKB=1 NOFAR=bush,agave,rock PRESETS=medium`, plus the variable shown; the prototype still
calls the shrub `bush`), Medium p95:

| Cut | Helios | Akropolis |
|---|---|---|
| none (the table above) | 55 / 167k | 77 / 204k |
| no shrub beyond 60 m (`BUSHD=60`) | 51 / 162k | 71 / 186k |
| no pine in the far band (`NOFAR=…,pine`) | 52 / 167k | 73 / 203k |
| olive weights × 0.8 (`OL=0.8`) | 55 / 152k | 77 / 190k |
| all three | 48 / 145k | 66 / 170k |

### 9.2 Colours by `t`

`sceneryColour(kind, t, out)`. Without R9 there's no position, so each colour's share is its `t` range:

| Kind | `t` ranges |
|---|---|
| `shrub` | 0–0.5 maquis `#4b5d35`; 0.5–0.9 thyme `#7c8360`; 0.9–0.95 oleander pink `#d97a9a`; 0.95–1 oleander white `#efe7dc` |
| `rock` | 0–0.33 limestone `#c2b49b`; 0.33–0.66 volcanic `#5d4438`; 0.66–1 ash `#7d746b` |
| `olive`, `cypress`, `pine`, `agave` | the kind's colour × the shared jitter (0.86 + 0.26 t) |

Each colour also takes ±6 % brightness from `t`'s fraction within its range. With R9 (Tier 2), ATMOSPHERE 3.3's
`tintFor` (bougainvillea in town, rock colour by biome) replaces this table.

### 9.3 The cypress rows (`rows.ts`, `TREE_SHAPES.cypress_row`)

78 `cypress_row` fixed props (`ROW_SIZES`: radius 1.0, height 12), copied verbatim from `city/rows-city.json` (made
by `city/rowsx.ts`). They are the same on both routes and drawn in the prop cells with the cypress's LOD0 shape.

| Row | Trees | Where | Closest gap to a corridor |
|---|---|---|---|
| Theatre Straight avenue | 37 | 6.5 m beyond the corridor edge along both routes' shared straight, x −137.2 to 406.6, 17 north and 20 south, every 18 m. Gaps: north x −40..80 (the theatre's front), south x 20..60 (the grid crowd), both sides x 205..340 (the Dig Ramp's flight, the ring and the dig) | 5.21 |
| Lykeion garden | 18 | two rows at x 499 and 511, z 60 + 16k (k 0–8), scale 1.1 | 43.67 |
| Temple of Helios | 5 | inside the peribolos: (−1941.9, −237.9), (−1949.8, −235.2), (−1958.1, −231.1), (−1966.3, −232.8), (−1975.1, −235.6), y 66, scale 1.1 | 87.65 |
| Skala chapels | 6 | (−794.1, 32.1, −357.2), (−794.0, 32.7, −362.2), (−793.9, 33.7, −367.2); (−437.0, 64.3, −416.5), (−436.1, 63.3, −411.5), (−435.3, 62.4, −406.6) | 22.89 |
| Asprochori cemetery | 12 | x −1380 + 5i (i 0–5), z −400 and −391, scale 1.1 | 34.51 |

At 12 m they are props over 10 m, so check-world holds them ≥ 28.6 m + r from both glide lines; every row clears
that.

### 9.4 Small life (P6: `art/life.ts`)

- **Birds** (ATMOSPHERE 8.1): swifts, gulls, falcons, doves and bats by time of day. One `InstancedMesh`, 8 tris
  each, flapping in the vertex shader. Low 20 / Medium 51 / High 74 / Ultra 100 birds. 1 call.
- **Motes** (8.2) and **fauna** (8.3: 10 cats, 3 donkeys, 8 goats, 6.3k tris) are Tier 2.

## 10. Sky, weather, light and sound

### 10.1 Sky keys (P1: `sky.ts`)

`sky: { keys: SKY, fogScale: 1 }`, with `SKY` verbatim from ATMOSPHERE 5.1 (`atmo/tints.ts` lines 22–33: full keys;
`cityKeys` merges them field by field):

```ts
  { h: 0, zenith: '#03061a', horizon: '#1a2450', away: '#111a3e', ground: '#090c18', sun: '#8fa6ff', sunI: 0.2, env: 0.36, fog: '#0f1738', fogSun: '#16204a', fogD: 0.00062, exp: 1.25, cloudLit: '#2c3870', cloudShade: '#090d20', stars: 1, lights: 1, bloom: 1.1, tint: '#c2ccff', sat: 1.1, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 4.6, zenith: '#060b24', horizon: '#28336a', away: '#151d44', ground: '#0c0f1c', sun: '#8fa6ff', sunI: 0.2, env: 0.4, fog: '#151d46', fogSun: '#222b5c', fogD: 0.00062, exp: 1.2, cloudLit: '#3a4280', cloudShade: '#0c1026', stars: 0.9, lights: 1, bloom: 1.05, tint: '#c6cfff', sat: 1.08, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 5.6, zenith: '#2a3474', horizon: '#f0a088', away: '#7a6c9e', ground: '#2c2436', sun: '#ffa080', sunI: 0.9, env: 0.55, fog: '#6e6a98', fogSun: '#dc9c96', fogD: 0.0007, exp: 1.15, cloudLit: '#ffbca4', cloudShade: '#4c3e72', stars: 0.22, lights: 0.7, bloom: 0.95, tint: '#ffe4e2', sat: 1.14, con: 1.06, lift: 0.012, glow: 1.05 },
  { h: 6.4, zenith: '#4868b4', horizon: '#ffcc96', away: '#b2b8da', ground: '#3c322c', sun: '#ffc08a', sunI: 2.5, env: 0.75, fog: '#b2b6d2', fogSun: '#f6c49e', fogD: 0.0005, exp: 1.05, cloudLit: '#ffe4c4', cloudShade: '#7a6e9e', stars: 0, lights: 0.2, bloom: 0.8, tint: '#fff2e6', sat: 1.14, con: 1.07, lift: 0.006, glow: 1.05 },
  { h: 8.5, zenith: '#2d72d4', horizon: '#e4eef6', away: '#bed8f0', ground: '#403c34', sun: '#fff2dc', sunI: 3.8, env: 0.88, fog: '#c0d6ec', fogSun: '#f0ebe0', fogD: 0.00032, exp: 1.0, cloudLit: '#ffffff', cloudShade: '#9cacc4', stars: 0, lights: 0, bloom: 0.62, tint: '#fffaf4', sat: 1.08, con: 1.09, lift: 0.0, glow: 0.5 },
  { h: 12.5, zenith: '#1d62cc', horizon: '#dbe9f6', away: '#b8d6f2', ground: '#454036', sun: '#fff8ee', sunI: 4.2, env: 0.92, fog: '#c2d8ee', fogSun: '#e2ecf6', fogD: 0.0003, exp: 0.98, cloudLit: '#ffffff', cloudShade: '#a6b6cc', stars: 0, lights: 0, bloom: 0.62, tint: '#fffbf6', sat: 1.07, con: 1.1, lift: 0.0, glow: 0.42 },
  { h: 16.2, zenith: '#2866c6', horizon: '#f4e2c6', away: '#b4cdea', ground: '#423b30', sun: '#ffe6bc', sunI: 3.8, env: 0.86, fog: '#b6cae2', fogSun: '#efd8bc', fogD: 0.00034, exp: 1.0, cloudLit: '#fff2de', cloudShade: '#a69cb2', stars: 0, lights: 0, bloom: 0.66, tint: '#fff8ee', sat: 1.14, con: 1.09, lift: 0.0, glow: 0.75 },
  { h: 17.9, zenith: '#2a5cb0', horizon: '#ffb862', away: '#a4b8d8', ground: '#33291f', sun: '#ffc476', sunI: 3.5, env: 0.8, fog: '#a2b2ca', fogSun: '#f6b276', fogD: 0.0004, exp: 1.0, cloudLit: '#ffd6a0', cloudShade: '#7c78a2', stars: 0, lights: 0.05, bloom: 0.92, tint: '#fff2e0', sat: 1.2, con: 1.09, lift: 0.0, glow: 1.4 },
  { h: 18.9, zenith: '#28397c', horizon: '#ff8640', away: '#c494be', ground: '#3a2828', sun: '#ff8e4c', sunI: 2.3, env: 0.66, fog: '#a47e9e', fogSun: '#ff9058', fogD: 0.00048, exp: 1.08, cloudLit: '#ffa06a', cloudShade: '#5a3b66', stars: 0.04, lights: 0.35, bloom: 1.12, tint: '#ffe8d8', sat: 1.2, con: 1.08, lift: 0.008, glow: 1.6 },
  { h: 19.6, zenith: '#1a2056', horizon: '#dc5c78', away: '#5a4284', ground: '#281e32', sun: '#ff5c52', sunI: 0.6, env: 0.5, fog: '#423870', fogSun: '#b24e6a', fogD: 0.00058, exp: 1.18, cloudLit: '#d466a0', cloudShade: '#2e224e', stars: 0.35, lights: 0.85, bloom: 1.15, tint: '#eed0ee', sat: 1.16, con: 1.07, lift: 0.01, glow: 1.05 },
  { h: 20.6, zenith: '#060a22', horizon: '#22295c', away: '#121a3e', ground: '#0b0d1a', sun: '#8fa6ff', sunI: 0.2, env: 0.38, fog: '#121a3e', fogSun: '#1a224c', fogD: 0.00062, exp: 1.25, cloudLit: '#343e7c', cloudShade: '#0a0e24', stars: 0.95, lights: 1, bloom: 1.1, tint: '#c6cfff', sat: 1.1, con: 1.06, lift: 0.01, glow: 0.2 },
  { h: 24, zenith: '#03061a', horizon: '#1a2450', away: '#111a3e', ground: '#090c18', sun: '#8fa6ff', sunI: 0.2, env: 0.36, fog: '#0f1738', fogSun: '#16204a', fogD: 0.00062, exp: 1.25, cloudLit: '#2c3870', cloudShade: '#090d20', stars: 1, lights: 1, bloom: 1.1, tint: '#c2ccff', sat: 1.1, con: 1.06, lift: 0.01, glow: 0.2 },
```

ATMOSPHERE's look: clear meltemi air (fog about 0.7× the shared keys), a deeper noon blue with a pale heat-haze
horizon, a honey-gold golden hour, an orange-gold sunset with a pink-mauve away side, a violet dusk, and a deep-blue
starry night with no town glow.

### 10.2 Weather (P1: `sky.ts`)

```ts
import type { WeatherKey } from '../../render/tod';
export const clear = (cloud = 0.25): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];
/** A clear Aegean sunrise: a breath of dawn haze over the sea, thinning as the sun climbs. Labelled "Clear". */
export const AEGEAN_SUNRISE: WeatherKey[] = [
  { t: 0, wet: 0.05, rain: 0, cloud: 0.25, fog: 0.08 },
  { t: 0.5, wet: 0, rain: 0, cloud: 0.2, fog: 0.05 },
  { t: 1, wet: 0, rain: 0, cloud: 0.15, fog: 0.03 },
];
/** A dry, bright Aegean morning: thin cloud, a little haze. */
export const AEGEAN_HAZE: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.1, fog: 0.05 },
  { t: 1, wet: 0, rain: 0, cloud: 0.1, fog: 0.05 },
];
export const GREECE_LAMP = '#ffb35c';
```

No rain, storm or mist in Greece (ATMOSPHERE 7.5 and 7.6; the dawn mist of ATMOSPHERE 7.3 is replaced, see
critic's note C2): every event is labelled "Clear". The meltemi gusts (7.1) need R8.

Why no mist at dawn: the engine's fog is `fogD × (1 + 2.5 · fog)`. ATMOSPHERE's mist (fog 0.75) almost triples the
dawn keys' density, which fogs a building 2 km away (the Temple of Helios from the grid) to about 99.99 % and greys
the white-and-blue palette; and the tour already has misty dawns (Japan's Lake Kagami, and the Everest, Venice,
New York, Rome and bay-city designs).
`AEGEAN_SUNRISE` (fog 0.08) leaves the dawn keys' own haze: the cape about 85 % fogged from the grid, a soft
silhouette, clearing as the race climbs and the sun rises.

### 10.3 Sun, fog and the sea ring (P7)

- **The sun.** Each event's `sweep` and `sunYaw` place it (section 11.1).
  - Event 4's are solved so the sun sets behind the Parthenon seen from the Dig Ramp's lip: `PARTHENON_SUNSET =
    { hour: 18.489, yaw: 0.841 }`. Its disc is within 0.3° of (62, 75.3, 76) seen from (296.1, 32.2, 270.3).
  - Event 5's put it 12° left of the Icarus glide, 1.2° up at the lip (section 6.2).
  - Tests pin both, as Japan's `DIAMOND` test does.
- **The sea ring** (`art/sea.ts`; ATMOSPHERE 5.4, adopted in full):
  - one open ring of 360 quads (720 tris) at radius 0.94 · far, centred on the camera; `renderOrder` −8, depth write
    off, no scene fog;
  - a live crest table (360 bearings: crest, base, distance) from a 128 m grid of `land.height` within 6 km (about
    50 KB, about 55 ms at load). It is recast from the camera **30 bearings a frame** (a full turn every 12 frames,
    about 0.2 s at 60 fps), never all 360 at once, so no frame takes a spike;
  - per column: sea below `base` (the water colour, fogged, plus the sun's glitter streak `sunColor · sunI · 0.35 ·
    exp(−(Δaz/0.035)²) · smoothstep(−0.02, 0.03, sunDir.y)`); land from `base` to `crest` (`#3a3430`, lit and fogged
    with the scene's own uniforms); sea again up to 0°.
  - 1 call on every preset. Its top edge is the true horizon, so the sun sets into the sea.
- **The water plane's fade** into the ring is R7: `alpha *= 1 − smoothstep(0.85·far, 0.94·far, dist)`.
- **If the ring fails its acceptance** (a visible seam, or over 0.3 ms per frame): P8 raises the keys' `fogD` to
  ATMOSPHERE 5.3's Medium floor (0.00038) from 8.5 h to 16.2 h and drops the ring. Fog doesn't scale per preset, so
  this is the only fallback.
- **The sunrise** (event 1, sweep 5.9 → 7.1, `sunYaw` 0.25; measured on the engine's `sunDirection` with the frozen
  route, `critic/dawn.ts`, and checked against the island's own skyline along the sun's bearing from the chase
  camera, `critic/horizon.ts`):
  - the grid at 5.9 h: the sun 4° under the sea behind the cars, a peach-and-violet sky (`SKY`'s 5.6 and 6.4 h keys),
    the last stars fading, `lights` about 0.51, so every lamp in Kato Poli is lit;
  - through the town (the quay, the beach, the old port, the Skala's foot) the sun is down or hidden by the hillside
    beside the road (up to 14° high, 40–110 m away), and the lamps go out one by one from the old port (s ≈ 730,
    `lights` 0.35) to the end of leg B (s ≈ 1375, 0.2), the Skala's pier lanterns last;
  - **out of hairpin 1** (s 1154–1220, 6.32–6.34 h) the road turns east and the sun is sitting on the sea ahead,
    1.6–1.9° up, clear of the land (whose skyline on that bearing is at 0.3° or lower, 1.5 km off);
  - **Skala leg B** (s 1300, 6.37 h) climbs straight into it: 17° right of the nose, 2.3° up (it dips behind the
    bank at the leg's very end, s ≈ 1380);
  - the Icarus lip (6.88 h): the sun 9° up, 10° off dead astern, so the Temple of Helios ahead is lit full-face
    against the western sky's deeper blue;
  - the finish at 7.1 h: 11.8° up.
- **The dawn haze** over the caldera water (ATMOSPHERE 7.3's quads, `art/mist.ts`) is **Tier 2** (section 15.3).
  Tier 1's `mist()` returns an empty extra; if Tier 2 builds it, it is drawn at no more than alpha 0.15, under
  the cliffs only (x −1700..−350, z −230..200), and never hides the cape: 1 call, 12 tris, off on Low.

### 10.4 Night (P7: `art/night.ts`)

Night here is the dusk of the sunset events (`lights` 0.35 at 18.9 h, 0.85 at 19.6 h) and the start of the dawn
event (about 0.51 at 5.9 h, falling to 0.2 by 6.4 h, as the field climbs the Skala).
- **Windows, church windows, floodlights and moonlight** are terms in the one material (section 3.1). P2 builds them
  with section 3.1's numbers. P7 checks them in its night shots, and any retune goes through P8, so only P2's
  branch edits `material.ts`.
- **The billboard batch:** lamp heads, floodlight glows and the lighthouse glow (taverna bulbs join in Tier 2). One
  call, at most 350 quads. Each lamp turns on when `lights` passes its own hash threshold (0.2–0.35), so the towns light up lamp by
  lamp.
- **The lighthouse:** a flash every 5 s (a 0.4 s ramp to 3× bloom). The beam sweeping one turn per 5 s (a cone 1.2°
  wide, alpha 0.08) is Tier 2 (section 15.3).
- **Cut:** neon signs, lettering and the "Akropolis by Night" event (section 12.4).

### 10.5 Sound (P1: `audio.ts`)

```ts
audio: {
  // the open coast and the rim on the sprint; the harbour town on the circuit
  places: ['coast', 'harbour'],
  place: (r) => (r.id === 'greece-helios' ? 'coast' : 'harbour'),
  beds: (r) => (r.id === 'greece-helios' ? { water: 0.45, trees: 0.35 } : { water: 0.25, trees: 0.45 }),
},
```

No new audio files. ATMOSPHERE 10's per-place beds, cicadas, bells and Greek voices need R10. The Balcony's bell on
time needs R11 too, and is cut until both land.

## 11. Events, radio and cameras

### 11.1 The Helionisos Cup (P1: `events.ts`; targets re-timed by P8)

**Adopted:** GAMEPLAY 1's five events, reordered by D2 (a Helios event first), in Japan's format.

```ts
import type { EventDef } from '../../game/race';
import type { Championship } from '../types';
import { AEGEAN_SUNRISE, AEGEAN_HAZE, clear } from './sky';

const ALL = ['A', 'B', 'C', 'D'];

/** Parthenon Sunset: the hour and sun yaw that set the sun behind the Parthenon (62, 75.3, 76) seen from the Dig
 *  Ramp's lip (296.1, 32.2, 270.3) (gp/solve-sun.ts). A test checks they still agree, within 0.3°. */
export const PARTHENON_SUNSET = { hour: 18.489, yaw: 0.841 };

export const EVENTS: EventDef[] = [
  {
    id: 'greece-skala-dawn', name: 'Skala at Dawn', type: 'sprint', route: 'greece-helios', laps: 1,
    sweep: { from: 5.9, to: 7.1, weather: AEGEAN_SUNRISE, sunYaw: 0.25, baseCloud: 0.25 },
    classes: ALL, rivals: ['nyx', 'dario', 'celeste', 'pia', 'mags'], pace: 0.9,
    targets: [0, 0, 0, 81000], reward: 4000,
    blurb: 'Dawn on Helionisos, the town lamps still lit. Fly the Quay Steps, climb the Skala straight into the rising sun, and race the morning to the temple on the cape.',
  },
  {
    id: 'greece-akropolis-ring', name: 'Akropolis Ring', type: 'circuit', route: 'greece-akropolis', laps: 2,
    sweep: { from: 10.0, to: 10.9, weather: AEGEAN_HAZE, sunYaw: 0, baseCloud: 0.1 },
    classes: ALL, rivals: ['mags', 'nyx', 'dario', 'celeste', 'rook'], pace: 0.93,
    targets: [0, 0, 0, 106700], reward: 5000,
    blurb: 'Two laps round the Akropolis in the morning sun: through the old gateway, past the Parthenon, and off the Lion Leap over the town.',
  },
  {
    id: 'greece-noon-drift', name: 'White Noon Drift', type: 'drift', route: 'greece-akropolis', laps: 2,
    sweep: { from: 12.0, to: 12.4, weather: AEGEAN_HAZE, sunYaw: 0, baseCloud: 0.1 },
    classes: ALL, rivals: [],
    targets: [6500, 13000, 21000, 34000], reward: 4500,
    blurb: 'No rivals, no clock: noon on the Akropolis, four drift zones a lap and nothing to hide behind.',
  },
  {
    id: 'greece-parthenon-sunset', name: 'Parthenon Sunset', type: 'sunset', route: 'greece-akropolis', laps: 2,
    sweep: { from: 17.7, to: PARTHENON_SUNSET.hour, weather: clear(0.15), sunYaw: PARTHENON_SUNSET.yaw, baseCloud: 0.15 },
    classes: ALL, rivals: [],
    targets: [133400, 120000, 111000, 103500], reward: 7000,
    deadline: PARTHENON_SUNSET.hour,
    blurb: 'Two laps before the sun drops behind the Parthenon. Fly the Dig Ramp on the last lap and see how close you cut it.',
  },
  {
    id: 'greece-helios-run', name: 'Helios Run', type: 'sprint', route: 'greece-helios', laps: 1,
    sweep: { from: 18.68, to: 19.08, weather: clear(0.15), sunYaw: -0.156, baseCloud: 0.15 },
    classes: ALL, rivals: ['celeste', 'mags', 'nyx', 'dario', 'rook'], pace: 1,
    targets: [0, 0, 0, 81000], reward: 12000,
    blurb: 'The whole island at sunset: the theatre, the quay, the Skala, the white village, and one leap across Icarus Cove to the Temple of Helios.',
  },
];

export const CHAMPIONSHIPS: Championship[] = [
  {
    id: 'greece-cup', name: 'Helionisos Cup', classes: ALL, unlock: 0,
    events: EVENTS.map((e) => e.id),
    blurb: 'Five races round Helionisos, from a gold sunrise over the Aegean to a red sunset over the Temple of Helios.',
    bonus: 15000,
  },
];
```

- **Through the day:** 5.9 → 10.0 → 12.0 → 17.7 → 18.68. P1 pins this order.
- **Weather labels** (`weatherLabel` in `src/game/career.ts`): all five "Clear" (the highest fog in any key is
  `AEGEAN_SUNRISE`'s 0.08, under the label's 0.2). All six rivals race somewhere in the cup (Japan's test rule).
- **Names.** The cup is the *Helionisos Cup*, not the sources' "Caldera Cup": Madrid's design already has a stadium
  and events called "La Caldera", and two "Caldera" names in one career menu would blur the two cities.
- **The career** (the contract, B): the three races are won by finishing first; Parthenon Sunset by beating the sun;
  White Noon Drift by Gold (34,000). `def.pace` matters only outside the career (B owns career pace). B pads every
  race to 5 rivals, and every car class is allowed.
- **Time trials** are made by B for each route from its first non-sunset event: `greece-helios-tt` (Skala at Dawn's
  look, 1 lap) and `greece-akropolis-tt` (the Akropolis Ring's, 2 laps), in the starter car. Expected targets about
  101.3 / 91.1 / 84.2 / 78.6 s and 133.4 / 120.0 / 111.0 / 103.5 s. Greece adds nothing for them.
- **Medal targets** above are first estimates. P8 re-times them with the AI driver (`scripts/time-events.ts`, as
  Japan's) once the art is in.

### 11.2 Radio (P1: `radio.ts`; registration finished by P8)

Japan's format (`L(id, who, text)`). Every key is a plain key from `tests/radio.test.ts` plus `_<event, route or
city id>`. Tess speaks unless noted.

| Key | Id | Line |
|---|---|---|
| `start_greece-skala-dawn` | `tess_gr_dawn_start_1` | Sun's about to come up. Round the first hairpin on the Skala and it's right in front of you. |
| `start_greece-akropolis-ring` | `tess_gr_ring_start_1` | Two laps round the Rock. Drift the Agora corner, climb through the gate, then fly the Lion Leap. |
| `start_greece-noon-drift` | `tess_gr_noon_start_1` | No rivals today. Four drift zones a lap: every slide fills the bar. |
| `start_greece-parthenon-sunset` | `tess_gr_sunset_start_1` | The sun goes behind the Parthenon at the end of lap two. Be on the Dig Ramp before it does. |
| `start_greece-helios-run` | `tess_gr_helios_start_1` | See that speck on the cape? That's the finish. The quickest way there is through the air. |
| `glideClean_greece-helios` | `tess_gr_glide_helios_1` | Straight across the cove. The temple's right there, bring it home. |
| `glideClean_greece-akropolis` | `tess_gr_glide_ring_1` | Over the lions and down into the Lykeion. Lovely. |
| `gateRefused_greece-helios` | `tess_gr_gate_refused_1` | The gate stayed shut. Come off the rim straight and fast next time. |
| `glideRough_greece-akropolis` | `tess_gr_glide_rough_1` | Heavy landing, and the Lykeion bends come quick. Settle it first. |
| `driftZone_greece-helios` | `tess_gr_drift_helios_1` | Drift zone, and plenty of road to slide. Fill that bar. |
| `lead_greece` | `tess_gr_lead_1` | You're leading. The island's big, and they're all behind you. |
| `lostLead_greece` | `tess_gr_lost_lead_1` | They got you. There's a whole island left. |
| `respawn_greece` | `tess_gr_respawn_1` | Back on the road. The sea can wait. |
| `win_greece-parthenon-sunset` | `tess_gr_sunset_win_1` | Home before the sun went behind the Parthenon. Look at that light. |
| `passed_mags_greece` | `mags_gr_passed_1` (mags) | Nice island. Shame you'll only see my exhaust. |
| `passed_nyx_greece` | `nyx_gr_passed_1` (nyx) | Nice view back there? Enjoy it. |
| `passed_dario_greece` | `dario_gr_passed_1` (dario) | Magnifico! The whole island saw that! |
| `passed_celeste_greece` | `celeste_gr_passed_1` (celeste) | Measured, like a column. Smooth is fast. |

- **Held for later** (`PENDING_RADIO` in `radio.ts`, not in `RADIO`):
  - `gateAhead_greece-helios`: "The gate's at the cove: square up after the village and fly at the temple."
  - `gateAhead_greece-akropolis`: "The Lion Leap is at the end of the Sacred Way: keep it straight past the lions."

  P8 moves them into `RADIO` once the merged base's `PLAIN` list has `gateAhead` (the contract renames `wingFull` to
  `boostFull`; Greece writes no `wingFull` line).
- **Never:** `danger_` lines (they need R12), or any joke about a temple, church or chapel.
- Lines have no voice files (no new audio). They show as text, as other unvoiced lines do.

### 11.3 Cameras, photo spots and the trailer

- **In the race:** no Greek cameras. The chase camera's glide mode frames both leaps (section 6.2).
- **Replays:** `PLANNED.setPieces` (section 5.2), the Icarus sequence and the sun window (section 6.2). All wait for
  R3. With it, P8 ports `gp/cams.ts` into `src/cities/greece/cams.ts`.
- **Photo spots** (GAMEPLAY 5.4, adopted):
  - the theatre grid;
  - the Propylaia (Akropolis s 672) and the Sacred Way (s 820);
  - the Lion Leap's apex;
  - Skala hairpin 1 (Helios s 1154), the windmills (s 1712–1858), the kamara (s 2210–2234), the Balcony (s 2300);
  - the Icarus Leap's apex (t 0.5);
  - the cape straight (s 3150–3250).
- **The trailer** (GAMEPLAY 5.3, 20 s, from replays of Helios Run and Skala at Dawn), with one change: the Balcony
  shot is taken from the church terrace at s 2311 (not 2330), where the crowd stands.

### 11.4 The first 30 seconds (Skala at Dawn, from 5.9 h, Albatross; Puffin in brackets)

- **Pre-race:** the grid in front of the theatre at first light, under a peach-and-violet sky, every lamp in the
  town lit. The theatre and its crowd on the right, the Parthenon pale against the sky above, the stoa on the left;
  ahead, the bay, Kameni and the rim village a pale line in the dawn haze, the cape a soft silhouette (the sun is
  still 4° under the sea behind the grid).
- **0–8 s:** the Theatre Straight under the cypress avenue.
- **8 s:** the Agora corner, the first drift zone, cheered from the market steps; the boost bar fills.
- **10–12 s:** the waterfront: tavernas, the kaikia.
- **12 s (14 s):** the Quay Steps. The first flight, over the fish market and through the Quay ring, in the
  blue-gold light before sunrise, the lamps still lit.
- **14 s:** the drop to the beach on the sea wall.
- **17–20 s:** the old port beside the water, boats on the left.
- **17–20 s:** the lamps begin to go out one by one as the field reaches the old port.
- **About 28 s:** hairpin 1, its chapel and its crowd; out of it the road turns east and **the sun is sitting on the
  sea dead ahead**. Leg B climbs straight into it.

By 30 s: the theatre, a crowd, a drift, a flight through a ring, the harbour, and the sunrise.

### 11.5 AI concerns (GAMEPLAY 6, updated)

1. **The gates decide the race.** The Icarus Leap saves 8.7–9.4 s and the Lion Leap 5.5 s a lap (the critic's
   6-car runs on the engine's own `Race`, `AIDriver` and `Vehicle`, gates on against off: 9.2 s (Albatross) and
   10.7 s (Puffin) on Helios; 6.2 and 7.8 s a lap on Akropolis; no respawns in eight races). B should run its career
   simulation on Greece's races with flights on.
2. **The Skala hairpins** (s 1154 and 1438, inside the drift zone) now climb at 8.6–9.1 %, not 13 %. Test with 6
   cars for lap-1 contact.
3. **The two danger stretches** are walled at Tier 1 (section 5.4), so nobody can be pushed off.
4. **Six cars on the Quay Steps** 12–14 s into the first race. If airborne cars collide, the contract's ghosting on
   ramp flights covers it (A).
5. **The Stair Jump lands 166 m before the gate.** Check that a rival lines up for the gate's lip after landing.
6. **The Propylaia bends** (s 560–700): the gateway is now 27 m clear, no longer a 15 m bottleneck.
7. **Dawn glare** (event 1): on Skala leg B the sun is 17° right of the nose and about 2° up. If testers find the
   bloom too much there, P8 sets the event's `sunYaw` to 0.45 (the sun about 29° right, rising over a headland
   0.8–0.9 km off instead of the open sea; `sunYaw` turns the sun round without changing its height, and
   `critic/horizon.ts` shows it still clear of the land all along leg B).

## 12. Budget

### 12.1 Where a Medium frame's draws go

The brief's 8 December update (BUILD-BRIEF §4, "Budget update") puts the absolute ≈ 200 calls / ≈ 625 k on hold:
the engine's shared base costs more than that by itself. A Greek frame is two shares.

**The engine's share** is the same in every city. Measured on Japan by the lead (a per-group tally of every draw,
shadow passes included, Medium, 8 December):

| Part | Calls | Tris |
|---|---|---|
| terrain | ≈ 31 | ≈ 300k |
| road, barriers and the road's shadow pass | ≈ 30 | ≈ 124k |
| ramps and rings (the contract's), sky, water, tyre effects | ≈ 8 | ≈ 5k |
| each car in view, its shadow included | ≈ 20–22 | ≈ 15–17k |
| small unnamed top-level meshes (Japan's tally doesn't say whose) | 0–39 | ≈ 7k |
| **with one car in view** | **≈ 90–130** | **≈ 445–455k** |
| **with the whole field of six in view** | **≈ 200–240** | **≈ 535k** |

**Greece's own share** (scenery, props, the four sites and the extras), at its worst view, Akropolis at the Sacred
Way (s 820):

| Part | Calls | Tris |
|---|---|---|
| Scenery (section 9.1, measured p95; max 80 / 230k) | 77 | 204k |
| Landmark sites (4 meshes, LOD by distance) | 8 (+3 in shadow passes) | ≈ 65k |
| Prop cells (houses, churches, rows, lamps, harbour) | ≈ 5 | ≈ 35k |
| Extras (sea ring, birds, crowd, kaikia, mill wheels, night batch) | ≈ 6 | ≈ 10k |
| **Greece's own share, the worst view** | **≈ 99** | **≈ 314k** |
| the same with section 12.3's first three cuts | ≈ 88 | ≈ 280k |

**Totals to expect:** the Sacred Way with one car ≈ 190–230 calls and ≈ 760–770 k triangles; the start with the
pack in view ≈ 265–310 calls and ≈ 0.75 M. Japan, measured the same way (the brief): ≈ 240–290 calls and
1.0–1.05 M at the start with the pack, ≈ 180 calls and 0.8 M mid-race, and 151–318 calls across its views. So
Greece's triangles sit well under Japan's, and its calls about level with them; no view can reach the old ≈ 200
calls with the field in sight until the lead's engine cuts land (cars first, then terrain and the shadow pass).

### 12.2 Acceptance (P8, with `scripts/measure.mjs` and `tools/tally.mjs`)

**Gate 1, Greece's own share** (every view of the plan; the city's real lever):

| Preset | Own share: calls | Own share: tris | Scenery alone (counted in Node, P6) |
|---|---|---|---|
| Medium | ≤ 105 | ≤ 330k | p95 ≤ 80 / 215k, max ≤ 85 / 235k |
| Low | ≤ 70 | ≤ 200k | |
| High | ≤ 145 | ≤ 500k | |

**Gate 2, totals against Japan** (the brief's rule: "at or under Japan's for the same kind of view, measured the
same way"), with Japan's views measured in the same run and build:
- `start-helios` and `start-akropolis` (the field in view, 4 frames after the start) ≤ `ref-japan-start`, calls and
  triangles;
- `mid-helios` and `mid-akropolis` (the autopilot races 40 frames with the field) ≤ `ref-japan-mid`, calls and
  triangles;
- the teleported single-car views are held by gate 1; their totals are reported, not gated.

A gate-2 miss with gate 1 passed is the engine's share (cars, terrain, road): P8 reports it to the lead with the
tally, and does **not** cut the engine's parts or strip the look to chase it (the brief). When the lead restates the
absolute targets, P8 (or the city session) re-measures and reports again.

**Gate 3, the brief's fixed rules:** Drive → racing in under 15 s, the first frame under 40 MB, the build under
150 MB, no new post effects, no per-frame allocation.

**The tally** (`docs/cities/greece/tools/tally.mjs`, written by P1 with the plan, about 40 lines): it runs a plan as
`scripts/measure.mjs` does and, over 6 frames per view, wraps `window.__dw.world.renderer.renderBufferDirect` to add
each call's `renderer.info.render` calls and triangles to its top-level object's name (walk `object.parent` up to
the child of the `Scene`; a call with `scene === null` is a shadow pass, counted under an `S` prefix), keeping the
frame with the most calls. Greece's own share is the `scenery` group (the engine names it), the `props` group
(`buildProps` names it `props`, as Japan's does), their shadow passes, and every extra, which Greece names
`greece-*` (section 3.5). Everything else is the engine's. It stays in `docs/` (the brief: no shared script is
changed).

**The budget plan** (`docs/cities/greece/measure-plan.json`, written by P1): these views from section 15.2's
`views.json`, on Medium unless named:
- `grid-sunset` on Medium, Low and High (copies named `grid-sunset-low` and `grid-sunset-high`, with `quality`
  changed);
- `title`, `quay`, `skala`, `balcony`, `icarus-lip`, `finish`;
- `sacred-way` on Medium and Low (`sacred-way-low`), `lion-lip`, `dig`, `night`;
- `start-helios`, `start-akropolis`, `mid-helios` and `mid-akropolis`;
- `ref-japan-start` and `ref-japan-mid`, Japan's two reference views.

Teleported views (`s` with the autopilot off) give each place's worst scenery; the `start-*` and `mid-*` views add
the rivals' cars.

### 12.3 What to cut first, in order (only as far as a failing gate-1 view needs)

Scenery numbers are Akropolis, Medium p95, re-measured by the critic (section 9.1's table).
1. No shrub beyond 60 m from the road: 77 / 204k → 71 / 186k (calls and triangles).
2. Olive weights × 0.8: → 77 / 190k (triangles).
3. No pine in the far band: → 73 / 203k (calls). The first three together: 66 / 170k.
4. Motes and fauna stay off on Medium (they're Tier 2 anyway).
5. `buildProps` cells of 800 m (fewer calls, more triangles in view: only if calls are short).
6. Lamps only in the towns: Helios 36–880 and 2100–2412, Akropolis 0–560.
7. Cypress scenery only in rows and in `town` (no scattered cypress elsewhere).
8. LOD0 distances −25 % on every site (triangles).

Never: lower the engine's shared parts (terrain detail, shadows, road, cars) from the city, or cut the four sites,
the sea ring or the villages' white-and-blue to chase the old absolute numbers.

### 12.4 Cut for good, or moved to Tier 2

- **Cut:**
  - neon signs and all lettering (ATMOSPHERE 9.4);
  - the wing-gate portal dress, gantry colours and the `roadEnd` dress (LANDMARKS 7);
  - house LOD districts (LANDMARKS 4.1);
  - the Akropolis by Night event, Beat the Sun, and the 17.55–18.15 drift variant (GAMEPLAY 1's extras);
  - the Balcony bell on time (needs R10 and R11).
- **Tier 2** (section 15.3): motes, fauna, Cycladic details (LANDMARKS 4.5), metopes and pediment figures, painted
  bow eyes, the jetty, the other route's lane paint, and every engine request.

## 13. Originality and respect

**Adopted:** LANDMARKS 11, with the brief's rules (BUILD-BRIEF §4, FRAMEWORK 2.12) winning where they are stricter.

- **Names.** Real geography and ancient monuments keep their real names: Greece, the Aegean, the Parthenon, the
  Propylaia, an akropolis, a stoa, a palaestra, the Lykeion. Everything else we built has an invented name: the
  island Helionisos, Kato Poli, Asprochori, Kameni, Mill Ridge, the Skala, Icarus Cove, the Temple of Helios, the
  maiden temple, the picture hall, the Lion Arches, the Church of the Balcony, the Quay Steps, the Stair Jump, the
  Dig Ramp, the Lion Leap, the Icarus Leap, both routes, all five events and the Helionisos Cup.
- **Shapes.** Ancient buildings are our own stylised builds from public plans and true sizes, never from photographs.
  The Temple of Helios takes Sounion's plan and silhouette (a 5th-century BC ruin); the houses, churches, windmills
  and boats are generic types from recipes.
- **Never:**
  - the Acropolis Museum or any modern building; restoration cranes, scaffolds or fences on the monuments;
  - a replica of a famous postcard church (the three blue domes above Oia): the Balcony church is our own design;
  - the Vergina sun, the Olympic rings or flame, national flags, emblems or crests, Medusa-head medallions;
  - boat names, numbers or ferry liveries; real shop or taverna names; brand colours on awnings or umbrellas;
  - lettering of any kind (signs, inscriptions, painted words, numbers): the meander is a border pattern only,
    never a stand-alone badge;
  - the modern reconstruction's interior or lettering inside the stoa; real car makes; anything from another game.
- **Allowed:** painted eyes on a boat's bow, a folk motif (Tier 2); a plain cross, or none, on church domes and the
  bell tower. No icons, saints' images or inscriptions.
- **Respect:**
  - the road passes beside every church, chapel and temple, never through one, and the Propylaia has nothing over
    the road (section 7.1);
  - nothing sacred can be hit, broken or burnt: props have no collision, every church and chapel stands ≥ 5.3 m
    beyond the corridor, and the Balcony's stone parapet (s 2296–2326) keeps cars off the church's terrace;
  - no damage, smoke, fire or spark effect is placed at a church, chapel or temple, and no figure stands on a
    church's roof, steps or doorway (the Balcony crowd stands on the terrace beside it);
  - the radio never jokes about religion or the temples (section 11.2's lines were written to that rule).
- **Credits:** the single `CityDef.credits` row of section 2.2.

## 14. Conflicts resolved

Every disagreement between the source documents, the framework as built and the brief, and what this file decided.
"→" gives the result; the section that carries it is in brackets.

**LAYOUT.md**

| # | LAYOUT | This file |
|---|---|---|
| 1 | Grades up to 13.4 % (Helios) and 13.1 % (Akropolis) | ≤ 9.95 %, 27 + 10 pinned heights, every x, z and s kept (D1; 2.5, 5) |
| 2 | Parthenon terrace (62, 57.5, 44) r 48 | (62, 60, 76) r 36, blend 12 (LANDMARKS P1; 4.1, 7.1) |
| 3 | Maiden temple (−10, 55, 70) | (−5, rock, 8), porches facing the Sacred Way (LANDMARKS P2; 7.1) |
| 4 | Stage building 48 × 7 × 9 m | a ruin ≤ 2.5 m with two 6.5 m end fragments (LANDMARKS P3; 7.2) |
| 5 | Temple of Helios 32 × 14 m, 9 m columns | Sounion's plan × 1.5 on the Icarus lip's axis (LANDMARKS P4; 7.4) |
| 6 | Sun 5° up "behind the columns" at 18:43, `sunYaw` −0.10 | sweep 18.68 → 19.08 h, `sunYaw` −0.156: 1.2° up, 12° left of the glide (ATMOSPHERE 12.1.4; 6.2) |
| 7 | Propylaia: a 15 m passage, 11 m clear under a lintel | no lintel, 27 m between inner column faces (LANDMARKS P6 said 21 m; D3; 7.1) |
| 8 | Kamara 16 m wide, 7.5 m clear | 25.4 m opening, springing 4.2, crown 11.0 m (LANDMARKS P7 said 18.5; D3; 7.5) |
| 9 | The Balcony open on the left, s 2272–2412 | a stone parapet at s 2296–2326 in front of the church; the rest `'none'` (rails hidden, walls kept) (LANDMARKS P8, GAMEPLAY G5; 5.4) |
| 10 | Open edges and per-side barriers as built features | `PLANNED.sideBarriers`, waiting for R1, which is never enabled without R2 (2.4, 5.4) |
| 11 | Quay Steps kicker at s 572 | s 470, race m 434 (GAMEPLAY G1; 5.3) |
| 12 | A fish-market ring | the Quay ring `{ ramp: 0, t: 0.5 }` at (−304.1, 20.2, 59.2); the stalls move to about (−322, 60) (GAMEPLAY G2; 5.3, 8.2) |
| 13 | Placements as `{ at, height }` | the contract's shapes (GAMEPLAY G4; 5.3) |
| 14 | Lion Arches viaduct s 978–1088, 110 m, 6 arches of about 17 m, 13 % descent | s 974.3–1152.3, 178 m, 14 piers, 12 m bays, 8.8 m arches, −9 % (D1; 7.3) |
| 15 | Lion Leap apex 5 m | 9.5 m after the regrade; lip, landing and span unchanged (D1; 6.1) |
| 16 | The Agora dig's trench crosses the road under the Dig Ramp | no trench: the pit lies south of the circuit, and the Dig Ramp is the contract's `'planks'` kicker on the road (4.1, 7.3) |
| 17 | Stoa floors at 20 / 16 / 12.5 m | each section's lowest ground + 0.3 m (7.2) |
| 18 | Palaestra at (505, 135) in the Lykeion | (550, 120), 42.8 m beyond the corridor (D3; 7.3) |
| 19 | Asprochori churches at (−1270, −312) and (−1290, −315) | (−1330, −372) and (−1080, −322): LAYOUT's spots are 4.8–5.1 m from the corridor (7.5) |
| 20 | Cypress avenue 6 m off the road edge; five cypresses "round" the Temple of Helios | 6.5 m beyond the corridor edge (D3); the five inside the peribolos on its south side, out of the lip's line to the sun (ATMOSPHERE 12.1.3; 9.3) |
| 21 | Four scenery kinds (olive, cypress, bush, rock) | six: + Aleppo pine and agave, and the bush is named `shrub` for the shared float test (ATMOSPHERE 12.1.1; 9.1; 2.3) |
| 22 | `paint` sketch in linear values | `ground()` with sRGB constants and the caldera bands (ATMOSPHERE 12.1.7; 4.3) |
| 23 | Three events; Akropolis Ring 3 laps | five events; Akropolis races 2 laps (GAMEPLAY G7; 11.1) |
| 24 | Kamara as a `setPieces` tunnel | in `PLANNED.setPieces` for R3 (5.2) |
| 25 | Clearances measured from the asphalt edge, glide band planned at 4.6 m | from the corridor (asphalt + 2.6 m shoulder), glide band 8.6 m, as the base has it (D3; 2.2, 2.3) |

**LANDMARKS.md**

| # | LANDMARKS | This file |
|---|---|---|
| 26 | P1–P4, P9 | adopted |
| 27 | P5: sun window camera 107 m from the temple | 50 m: at 107 m the camera is 2.2–3.4 m under the cape with this sky (GAMEPLAY G8; 6.2) |
| 28 | P6: gate halves 10.5 m off the centre line | 13.5 m (D3; 7.1) |
| 29 | P7: kamara opening 18.5 m | 25.4 m (D3; 7.5) |
| 30 | P8: a parapet or box colliders | the parapet, no colliders (5.4) |
| 31 | Window light E1 `#FFC27A` × 2.6 | `#ffc47a` × 1.6, as ATMOSPHERE 9.3 (3.1) |
| 32 | Houses in instanced districts with far boxes and a 450 m swap | fixed props baked per 500 m cell; no house LOD (8.1, 12.4) |
| 33 | Separate house parameters | `variant` is the house's seed (8.1) |
| 34 | Market stalls under the ring at (−322, 7, −41) | about (−322, 60), nothing over 2 m within 20 m of the Quay ring (8.2) |
| 35 | Lions on the Sacred Way (sketch) | (142.2, −37.9), (142.2, −6.1), (154.2, −37.9), (154.2, −6.1), 5.3 m beyond the corridor (6.1) |
| 36 | Wing-gate portal dress, gantry colours, `roadEnd` dress (7) | cut (12.4) |
| 37 | The lighthouse, kaiki, taverna and stall as shared kinds | Greece's own kinds in `HARBOUR_SIZES` (8.2) |
| 38 | Dig floor 28 m | 28 m with `DIG`; the prototype without it gives 31.05 (4.1, 4.2) |

**ATMOSPHERE.md**

| # | ATMOSPHERE | This file |
|---|---|---|
| 39 | Vegetation 65 / 86 calls at p95 on Medium (12.1.2) | the cut: p95 55 / 167k (Helios) and 77 / 204k (Akropolis) (9.1) |
| 40 | Olive 392 tris | Greece's own olive, ≤ 216 / 50 (9.1) |
| 41 | `rows` engine request | `rows.ts` fixed props, no engine change (9.3) |
| 42 | Akropolis Drift at 17.55 → 18.15 h; optional Helios Dawn, Akropolis by Night, Beat the Sun (12.1.5–6) | White Noon Drift at 12.0 → 12.4 h; Helios Dawn became Skala at Dawn; the other two cut (11.1, 12.4) |
| 43 | `lamp` in the city's sky tints | `CitySky` has no `lamp` field: `GREECE_LAMP` in `sky.ts` (10.2) |
| 44 | Lamps by zone | three lamp kinds as fixed props from `PLANNED.lampZones` (8.4) |
| 45 | Neon signs (9.4) | cut, with all lettering (10.4, 13) |
| 46 | Engine tags `ring`, `rockPaint`, `patterns`, `wind`, `fogLayer`, `glitter`, `whitecaps`, `colour`, `bloom`, `audio` | `ring`: Greece's own sea ring (P7) plus R7 for the water fade; `rockPaint`, `patterns`, `wind`, `fogLayer`, `glitter`, `whitecaps`: R8; `colour`, `bloom`: R9; `audio`: R10 (2.4) |
| 47 | `bed`, `mirage`, `storm`, `flash` | cut: `ground()` rule 1 paints the sea bed; no storm in Greece (4.3, 10.2) |
| 48 | Audio streams and per-place beds | `CityAudio` as built: `places`, `place(route)`, `beds(route)` (10.5) |
| 49 | The grid shot frames the theatre and the Parthenon (12.1.8) | they belong to the title shot (R6) and the replays; the chase view frames Kameni (11.3) |

**GAMEPLAY.md**

| # | GAMEPLAY | This file |
|---|---|---|
| 50 | G1–G8 | adopted (5.3, 5.4, 6.2, 11.1) |
| 51 | Event order: Akropolis Ring first | Skala at Dawn first: the first race needs a kicker 150–600 race m in, and only Helios has one there (D2; 11.1) |
| 52 | Rewards 4,000 (Akropolis Ring) and 5,000 (Skala at Dawn) | the rewards follow the order: Skala at Dawn 4,000, Akropolis Ring 5,000 (11.1) |
| 53 | No per-event `pace` | `pace` 0.90 / 0.93 / 1.00 on the races, as Japan's table; it applies only outside the career (11.1) |
| 54 | Lion ring at (312.7, 50.7, −13.1) | (312.7, 55.4, −13.1): the regraded glide is 4.7 m higher (D1; 5.3) |
| 55 | Balcony crowd at s 2330; dig crowd on side +1 | s 2311, behind the parapet; side −1, beside the pit (5.3) |
| 56 | Crowd figures 2–6 m past the road edge, drawn by a shared renderer (R3) | Greece draws its own, 4–9 m beyond the corridor edge (8.3) |
| 57 | Time trials `tt-greece-*` | the contract's ids `greece-helios-tt` and `greece-akropolis-tt` (11.1) |
| 58 | Skala at Dawn's blurb: "…fly to the temple before the sun is up" | the sun is first seen out of the Skala's hairpin 1 (6.32 h) and the finish is at 7.1 h: "…climb the Skala straight into the rising sun, and race the morning to the temple on the cape" (critic's note C2; 10.3, 11.1) |
| 59 | `danger_greece-helios` radio line | not registered until R12 (11.2) |
| 60 | Gate-approach lines under `wingFull` | the contract renames the plain group to `boostFull` and cities' scoped gate lines to `gateAhead_…`: Greece writes no `wingFull` line and holds two `gateAhead` lines in `PENDING_RADIO` (11.2) |
| 61 | Requests R1–R5 (GAMEPLAY's numbering) | R1, R2 kept as R1, R2; R3 (crowd renderer) → Greece's own crowd (P5); R4 (cameras) → R3; R5 (far islands in the backdrop) → P7's sea ring with a live crest table (2.4, 10.3) |

**The framework as built and the brief**

| # | Source | This file |
|---|---|---|
| 62 | Sources assume `CitySky.lamp`, `Land.paint`, `CityAudio` streams | the built API only (2.2); everything else is an R request (2.4) |
| 63 | Sources size props without the 4.5 m silent drop in `placeProps` | every fixed prop ≥ 5.0 m, tested; nothing may be dropped (7.6, 15) |
| 64 | Each race draws only its own road | the other route's lane is optional paint (4.3); the east site draws the viaduct deck on Helios races (7.3) |
| 65 | The brief's "≤ 10 % grade", "first race kicker 150–600 m", "5 rivals", "≤ 6 scenery kinds", "no lettering" | all met (5.5, 11.1, 9.1, 13) |
| 66 | The brief's ≈ 200 calls / ≈ 625 k on Medium; sources' engine share of ≈ 75 / ≈ 270 k | on hold by the brief's 8 December update; Greece's own share gated, totals held to Japan's, the engine share taken from Japan's tally (critic C1; 1, 12) |
| 67 | ATMOSPHERE 7.3's dawn mist (fog 0.75, label "Mist"), sweep 5.55 → 6.75 | a clear sunrise, `AEGEAN_SUNRISE` (fog ≤ 0.08, "Clear"), sweep 5.9 → 7.1, so the sun is seen rising over the sea from the Skala; the haze quads are Tier 2 (critic C2; 10.2, 10.3, 11.1) |
| 68 | A scenery kind named `bush` | `shrub`, so the shared `tests/scenery-float.test.ts` can check it; slope-scaled `drop` (critic C3; 2.3, 9.1) |
| 69 | GAMEPLAY's "Caldera Cup" | the "Helionisos Cup": Madrid's design already names a stadium and its events "La Caldera" (critic C4; 11.1) |

## 15. Build packages

Eight packages. P1 and P2 freeze the shared names in their first commits; then six packages run side by side in
their own worktrees, each owning its own files, and P8 assembles. Effort is in agent-days.

**Sized to the work.** Most geometry exists as prototypes to port, not design: `tools/greece-region.ts` (the land),
section 5's frozen routes, `city/checks.ts` (every check entry, measured), `lm/kit.ts` (every landmark, house and
boat builder, with counts in `lm/count.ts`), `atmo/scatter.ts` and `atmo/kinds.ts` (the six kinds and `pick`),
`city/rows-city.json` (the 78 row trees), `gp/solve-sun.ts` (both sun solves). The new code, where the time goes:
the atlas painter and the one material, the site LOD manager and `buildProps`, the viaduct, the house generator,
the crowd and kaikia extras, the sea ring with its crest table, `roadGrid.ts`, `ground()` and the tests.

| Package | Owns (section 2.1) | Depends on | Lane | Effort |
|---|---|---|---|---|
| P1 Ground, routes, events and wiring | the pure files, the registry lines, the test file, the stubs, the docs' skeletons, `tools/tally.mjs`; the base measurement | the base | W0 | 0.37 |
| P2 Look core and the Akropolis | `art.ts` (final), `art/atlas.ts`, `material.ts`, `geo.ts`, `orders.ts`, `site.ts`, `props.ts`, `akropolis.ts`; every other art module's stub | P1's first commit | W1 | 0.35 |
| P3 Theatre, east and cape sites | `art/theatre.ts`, `art/east.ts`, `art/cape.ts` | P2's freeze | W1 | 0.3 |
| P4 Villages | `town.ts`, `art/village.ts` | P2's freeze | W2 | 0.3 |
| P5 Harbour and crowds | `harbour.ts`, `art/harbour.ts`, `art/crowd.ts` | P2's freeze | W2 | 0.17 |
| P6 Nature | `trees.ts`, `rows.ts`, `art/trees.ts`, `art/life.ts` | P2's freeze | W3 | 0.2 |
| P7 Sky, sea and light | `lamps.ts`, `art/sea.ts`, `art/mist.ts` (a stub in Tier 1), `art/night.ts`, `art/postcard.ts` | P2's freeze | W3 | 0.18 |
| P8 Assembly, budget and finish | the finishing edits to `index.ts`, `events.ts`, `radio.ts`; the docs; the shots | all | W0 | 0.2 |
| **Total** | | | | **2.07** |

**Lanes.** Each lane is one workflow of at most 2 agents at a time (BUILD-BRIEF §5); the four run side by side.
W0 runs P1, then P8; W1 runs P2 and P3 together (P3 needs only P2's freeze); W2 runs P4 and P5; W3 runs P6 and P7.
That is at most 7 agents at once. The critical path is P1's first commit → P2's freeze → P2 and P3 → P8, about 0.8
agent-days. (The critic moved the crowd's cheering hop, the taverna garlands, the lighthouse beam and the dawn haze
to Tier 2, and `tools/tally.mjs` into P1: 2.15 → 2.07 agent-days.) If the usage limit is tight, run each lane's two
packages one after the other: the effort stays the same and the wall-clock grows to about 1.5 days, still well
before 11 December.

### 15.1 Rules for every package

- **The city session** reads this file, creates `claude/city-greece` from the base (which already holds this
  folder as `docs/cities/greece/`), runs the lanes, merges, pushes and reports. Packages are its agents.
- **Worktrees** (from the repository root):

  ```bash
  git worktree add ../wt-gr-<pkg> -b work/greece-<pkg> <start commit>
  ln -s "$PWD/node_modules" ../wt-gr-<pkg>/node_modules
  ```

  P1 starts from `claude/city-greece`; P2 from P1's first commit; P3–P7 from P2's freeze commit. To pick up a later
  commit of P1 or P2: `git merge --no-edit work/greece-p1` (or `-p2`). Merge, never rebase or force-push. Packages
  never push; the city session pushes `claude/city-greece` only.
- **Files.** A package edits only the files it owns (section 2.1 and the table above) and its own `spec/pN.ts`.
  Stubs it owns are replaced, never edited around. `art.ts`, `kit.ts`, `index.ts`'s wiring, the registry lines and
  `tests/cities/greece.test.ts` are final from P1's and P2's first commits. A package that needs a new shared
  constant exports it from its own module. Decisions go in its own `docs/cities/greece/decisions/pN.md` (≤ 30
  lines: what changed from this file and why); P8 merges them into `DECISIONS.md`.
- **Tests.** `src/cities/greece/spec/pN.ts` exports `SPECS: Spec[]`, with `Spec = { name: string; run: () => void |
  Promise<void>; timeout?: number }` (`spec/assert.ts`). No vitest import there: assertions throw. The app never
  imports `spec/`. The test file runs each package's list in its own `describe` block.
- **Before handing back:** `npm run typecheck`, `npx vitest run` and `npm run check:world` are green, and art
  packages also run `npm run build`. Every number in the package's acceptance is checked by a spec or a measured
  view. The hand-back (≤ 12 lines): the branch and last commit, what works, the checks, the views' calls and
  triangles, open problems.
- **Browsers:** at most 2 at once across all lanes. Wrap every browser run in a lock with two slots:

  ```bash
  flock /tmp/greece-browser-$((RANDOM % 2)).lock node scripts/measure.mjs --dist dist --out ../shots-gr-<pkg> --plan ../plan-<pkg>.json
  ```

  Runs are muted headless Chromium (`measure.mjs` and `playtest.mjs` already pass the brief's flags); never
  `playwright install`; nothing plays a sound; stop every server you start. Software rendering runs at about 1 frame
  a second, so put all of a run's views in one plan, build once per run, and tune with Node counts first.
- **Shots** come from the named views (section 15.2). A package's plan is its list of view names picked from
  `docs/cities/greece/views.json`:

  ```bash
  node -e "const v=require('./docs/cities/greece/views.json');require('fs').writeFileSync('../plan-p3.json',JSON.stringify(v.filter(x=>['theatre','viaduct','dig'].includes(x.name))))"
  ```

  Look at every shot and check it against this file. Shots stay out of git (`../shots-gr-<pkg>/`); only P8 commits
  shots.
- **Code rules:** no three.js in pure files; no per-frame allocation (scratch objects at module scope); every extra
  is named `greece-<module>` (section 3.5) and disposes its geometries, materials and textures; no new post effects, render targets or passes; no `fillText` or
  `strokeText`; no downloaded assets, network or AI calls; no model names anywhere.

### 15.2 Named views (`docs/cities/greece/views.json`, written by P1)

All Medium unless named otherwise. A chase view at an exact `s` uses `"autopilot": false, "speed": 0`, so the car
waits there (with the autopilot on, a 1-frame-a-second render moves it about 6 s down the road before the shot).
`measure.mjs`'s `pause` field does nothing in this build; don't rely on it. Fixed views use `cam`; every `cam` stands
at least 12 m above the ground under it, clear of houses.

```json
[
  { "name": "grid-dawn", "quality": "medium", "event": "greece-skala-dawn", "at": "race", "autopilot": false },
  { "name": "grid-sunset", "quality": "medium", "event": "greece-helios-run", "at": "race", "autopilot": false },
  { "name": "title", "quality": "medium", "event": "greece-helios-run", "at": "title" },
  { "name": "theatre", "quality": "medium", "event": "greece-akropolis-ring", "at": "race", "cam": { "pos": [30, 34, 300], "look": [40, 42, 150], "fov": 60 } },
  { "name": "quay", "quality": "medium", "event": "greece-helios-run", "at": "race", "s": 440, "autopilot": false, "speed": 0 },
  { "name": "old-port", "quality": "medium", "event": "greece-helios-run", "at": "race", "s": 760, "autopilot": false, "speed": 0 },
  { "name": "skala", "quality": "medium", "event": "greece-skala-dawn", "at": "race", "s": 1300, "hour": 6.37, "autopilot": false, "speed": 0 },
  { "name": "windmills", "quality": "medium", "event": "greece-helios-run", "at": "race", "s": 1780, "autopilot": false, "speed": 0 },
  { "name": "kamara", "quality": "medium", "event": "greece-helios-run", "at": "race", "s": 2190, "autopilot": false, "speed": 0 },
  { "name": "balcony", "quality": "medium", "event": "greece-helios-run", "at": "race", "s": 2290, "hour": 18.9, "autopilot": false, "speed": 0 },
  { "name": "icarus-lip", "quality": "medium", "event": "greece-helios-run", "at": "race", "s": 2650, "hour": 19.0, "autopilot": false, "speed": 0 },
  { "name": "icarus-mid", "quality": "medium", "event": "greece-helios-run", "at": "race", "hour": 19.0, "cam": { "pos": [-1640, 95, -335.9], "look": [-1960, 72, -300], "fov": 50 } },
  { "name": "finish", "quality": "medium", "event": "greece-helios-run", "at": "race", "s": 3236, "hour": 19.08, "autopilot": false, "speed": 0 },
  { "name": "propylaia", "quality": "medium", "event": "greece-akropolis-ring", "at": "race", "s": 640, "autopilot": false, "speed": 0 },
  { "name": "sacred-way", "quality": "medium", "event": "greece-akropolis-ring", "at": "race", "s": 820, "autopilot": false, "speed": 0 },
  { "name": "lion-lip", "quality": "medium", "event": "greece-akropolis-ring", "at": "race", "s": 940, "autopilot": false, "speed": 0 },
  { "name": "lion-mid", "quality": "medium", "event": "greece-akropolis-ring", "at": "race", "cam": { "pos": [290, 58, -13.6], "look": [414, 40, -10], "fov": 55 } },
  { "name": "viaduct", "quality": "medium", "event": "greece-akropolis-ring", "at": "race", "cam": { "pos": [223, 42, -180], "look": [262, 38, -100], "fov": 55 } },
  { "name": "lykeion", "quality": "medium", "event": "greece-akropolis-ring", "at": "race", "s": 1500, "autopilot": false, "speed": 0 },
  { "name": "dig", "quality": "medium", "event": "greece-parthenon-sunset", "at": "race", "s": 1960, "autopilot": false, "speed": 0 },
  { "name": "parthenon-sunset", "quality": "medium", "event": "greece-parthenon-sunset", "at": "race", "hour": 18.489, "cam": { "pos": [296.1, 32.2, 270.3], "look": [62, 75.3, 76], "fov": 35 } },
  { "name": "night", "quality": "medium", "event": "greece-akropolis-ring", "at": "race", "hour": 19.6, "cam": { "pos": [30, 34, 300], "look": [40, 42, 150], "fov": 60 } },
  { "name": "noon-low", "quality": "low", "event": "greece-noon-drift", "at": "race", "s": 2100, "autopilot": false, "speed": 0 },
  { "name": "start-helios", "quality": "medium", "event": "greece-helios-run", "at": "race", "frames": 4 },
  { "name": "start-akropolis", "quality": "medium", "event": "greece-akropolis-ring", "at": "race", "frames": 4 },
  { "name": "mid-helios", "quality": "medium", "event": "greece-helios-run", "at": "race", "frames": 40 },
  { "name": "mid-akropolis", "quality": "medium", "event": "greece-akropolis-ring", "at": "race", "frames": 40 },
  { "name": "ref-japan-start", "quality": "medium", "event": "japan-golden-gates", "at": "race", "frames": 4 },
  { "name": "ref-japan-mid", "quality": "medium", "event": "japan-golden-gates", "at": "race", "s": 1500 }
]
```

What each should show: `theatre` the cavea and its crowd, the Parthenon above; `icarus-mid` the temple's front on
the sun's glitter path, the sun 1° up; `parthenon-sunset` the sun's disc on the Parthenon's cornice; `lion-mid` the
town under the flight; `viaduct` the arches stepping down with the Rock behind; `night` the floodlit Parthenon and
lit windows; `noon-low` the horizon on Low, Kameni and the far islands on the sea ring; `skala` the low sun ahead
and to the right on leg B; `start-*` the whole field at the start and `mid-*` the field mid-race; `ref-japan-start`
and `ref-japan-mid` are Japan's reference views for section 12.2's gate 2, defined as the lead measures them (the
start 4 frames in; s 1500 with the autopilot on).

### P1 Ground, routes, events and wiring (W0; M1; 0.37 days)

**First commit, within 2 hours** (everything others build on; typecheck and vitest green):
- `places.ts` complete (sections 3.5, 4.1, 6.1, 7); `region.ts` and `land.ts` (section 4; `ground()` may start with
  the biome styles only); `routes.ts` complete (section 5: points, `PLANNED`, `PLACEMENTS`, importing `RampSite`,
  `RingSite` and `CrowdSite` from `src/world/placements.ts`, which the base has);
- `roadGrid.ts` with its final API, `dist(id, x, z)` and `distAny(x, z)` (P4 and P6 call it from P2's freeze, so it
  can't wait for P1's later work). The body may start as brute force over each route's `Track` samples, cached per
  route; the chamfer grid of section 4.3 replaces it later behind the same two functions;
- `sky.ts`, `audio.ts`, `events.ts` (with `PARTHENON_SUNSET`), `radio.ts` (with `RADIO` and `PENDING_RADIO`);
- `kit.ts`, wired to the stubs P1 commits for the others: `trees.ts` (the six kinds, `pick` returning `null`),
  `town.ts`, `harbour.ts`, `rows.ts` and `lamps.ts` (each with its full `*_SIZES` table, kinds named as sections
  7.5–9.3 name them, sizes from those sections or, where they give none, LANDMARKS' recipe dimensions; each
  `*Fixed(track)` returns `[]`), and `sites.ts` (`siteChecks` may return `[]` at first);
- a stub `art.ts` (a plain cone or box per scenery kind, `buildProps` returning an empty group, no extras);
- `index.ts` (the `CityDef`, section 2.2) and the two registry lines (`CITIES` gains `greece` at the end; `ART`
  gains `greece`);
- `tests/cities/greece.test.ts` with the eight `describe` blocks, `spec/assert.ts`, and `spec/p1.ts` … `spec/p8.ts`
  exporting empty lists;
- in `docs/cities/greece/`: `views.json` (section 15.2), `measure-plan.json` (section 12.2), `tools/tally.mjs`
  (section 12.2), `ENGINE-CHANGES.md` ("None in Tier 1"), and a `CHANGELOG-ENTRY.md` skeleton.

**Then:** `roadGrid.ts`'s chamfer grid, the full `ground()` (section 4.3), `sites.ts` (section 7.6's check entries
and the four lions), the specs, the M1 runs and the base measurement.

**Exposes:** `greece`; `GREECE_LAND`; `naturalHeight`, `biomeAt`; every `places.ts` constant; `roadGrid.dist(id,
x, z)` and `roadGrid.distAny(x, z)`; `heliosRun`, `akropolisRing`, `ROUTES`, `ROUTE_ORDER`, `PLACEMENTS`, `PLANNED`;
`CHECK_KINDS`, `CHECK_SIZES` (with `lion`), `siteChecks(track)`; `SKY`, `AEGEAN_SUNRISE`, `AEGEAN_HAZE`, `clear`,
`GREECE_LAMP`; `EVENTS`, `CHAMPIONSHIPS`, `PARTHENON_SUNSET`; `RADIO`, `PENDING_RADIO`; the stub tables
`TOWN_SIZES`, `HARBOUR_SIZES`, `ROW_SIZES`, `LAMP_SIZES`; `Spec` and the helpers in `spec/assert.ts`.

**Acceptance** (`'P1 ground, routes and events'`, plus the test file's own checks):
- the heights of section 4.2 (±0.15 m); `village` and `plateau` where section 4.1 puts them;
- every number of section 5.5 on the engine's `Track`: lengths, the steepest grades (≤ 9.95 %, 0 m over 10 %), the
  bridge span, both glides (lines, span, apex, drop, lip and landing s), start and finish, deepest cut and highest
  fill, the stations (±0.3 m);
- `validateRamps` and `validateRings` empty; every ring within 1 m of section 5.3; the Quay Steps at race m 150–600;
  every kicker outside the drift zones and ≥ 250 m before the finish;
- every check entry of section 7.6 ≥ 5.0 m beyond both corridors (arch posts ≥ 3.0 m beyond the wall line, with a
  `stone` barrier there), the lions ≥ 5.0 m, tall entries ≥ 28.6 m + r from both glide lines;
- `placeProps(track)` keeps every item of `kit.props.fixed(track)` on both routes (nothing silently dropped; this
  spec runs on whatever the other packages have merged);
- `roadGrid`: within 2 m of brute force at 500 random points; built in < 200 ms;
- events and cup exactly as section 11.1 (the cup named "Helionisos Cup"); the cup's from-hours rise (5.9 < 10.0 <
  12.0 < 17.7 < 18.68); `weatherLabel`: all five "Clear"; drift zones as section 5.1; all six rivals race somewhere;
- the dawn (section 10.3), with Skala at Dawn's sweep mapped by race metres: at hairpin 1's exit (s 1190) the sun is
  1°–3° up and above the land's skyline on its bearing (`naturalHeight` marched 6 km from a chase-camera eye 6.5 m
  behind and 2.6 m above the road, as `critic/horizon.ts`); at Skala leg B (s 1300) it is 1.5°–3.5° up and 10°–30°
  right of the road's heading; the grid's `lights` is ≥ 0.45;
- the sun: `sunDirection(PARTHENON_SUNSET.hour, PARTHENON_SUNSET.yaw)` within 0.3° of (62, 75.3, 76) seen from
  (296.1, 32.2, 270.3), and event 4's `sweep.to`, `deadline` and `sunYaw` equal it (as Japan's Diamond test);
  Helios Run at 19.007 h: the sun at bearing −79.8° ± 0.5°, 1.2° ± 0.3° up;
- an autopilot race in Node, as Japan's: Skala at Dawn and Akropolis Ring with five rivals, every car finishes, no
  respawns, the player under 130 s and 170 s (timeout 60 s each);
- the test file itself: no `fillText` or `strokeText` anywhere under `src/cities/greece/` (a source scan);
- `tests/cities.test.ts`, `tests/contract.test.ts` and `tests/radio.test.ts` pass; `npm run check:world` passes;
- M1: `?test&quality=medium&maxdt=0.5&autopilot=1&event=greece-skala-dawn` reaches racing and the autopilot
  finishes; the same for `greece-akropolis-ring`; `npx tsx scripts/map.ts greece-helios` and `greece-akropolis`
  look like section 1's description;
- **the base measurement:** section 12.2's plan, run through `tools/tally.mjs` on the stub art (no trees, no
  landmarks). Record each view's calls and triangles, total and per group, in `decisions/p1.md` and the M1 report:
  that is the engine's share of every view, which Greece never cuts. Section 12.1 expects ≈ 90–130 calls and
  ≈ 445–455 k with one car in view, and ≈ 200–240 calls and ≈ 535 k with the field; say so in the report if a view is
  far off, since section 12.2's gate 2 then needs the lead's word, not Greek cuts.
- shots for the M1 report: `grid-dawn`, `skala`, `sacred-way`.

### P2 Look core and the Akropolis (W1; M2; 0.35 days)

**Freeze commit, within 1 hour of P1's first commit:** every art module of section 2.1 as a working stub with the
signatures of section 3.5; `art.ts` final; a placeholder box `Shape` for every kind in `TOWN_SIZES`,
`HARBOUR_SIZES`, `ROW_SIZES` and `LAMP_SIZES` (built inside each stub's table, so its owner replaces it with the
table); `art/geo.ts` with `Baker` and `CELL`, and `art/material.ts` with `greekMaterial()` and `GR_U`, both final.

**Then:** the atlas (section 3.1), `orders.ts` (the port of `lm/kit.ts` lines 1–619, section 3.2), `site.ts` (LOD,
shadow proxies, `bands`), `props.ts` (`buildProps`, section 3.4) and the Akropolis site (section 7.1).

**Exposes:** the section 3.5 block, frozen; `AKROPOLIS_SITE`.

**Acceptance** (`'P2 look core and the Akropolis'`):
- one material: every mesh the site extra and `buildProps` make uses the one `greekMaterial()` instance;
- the atlas in Node is a 1 × 1 texture at 0.5; `aCell` values are within `CELL`; albedo of a `FLAT` cell equals the
  vertex colour (shader maths checked on the CPU copy of the formula);
- every ported builder within 2 % of `lm/count.ts` (Parthenon 14,034 / 3,594; Propylaia 3,812; picture hall 620;
  Nike bastion 2,854; maiden temple 7,746 / 2,210; Temple of Helios 4,732 / 1,434; theatre 3,344 / 720; stage ruin
  1,802 / 714; stoa 5,526 / 1,386);
- the Propylaia: inner column faces 13.5 m either side of the centre line (±0.05 m), and nothing over the corridor;
- the Akropolis site 30.3k / 9.1k ± 5 %; LOD switch with 10 % hysteresis at section 3.3's distances; Low drops the
  maiden temple;
- the vertex sweep (section 7.6) for the Akropolis site on both routes, with the Propylaia's arch exemption;
- every kind in `kit.props.sizes` has a shape, except `CHECK_KINDS` and `kaiki`;
- `buildProps`: one mesh per occupied 500 m cell; `update` sets `GR_U.uLights`; `dispose` frees every geometry;
- views: `theatre`, `propylaia`, `sacred-way`, `night`, `parthenon-sunset`. The site adds 1 call (+1 shadow proxy
  on High and Ultra) and at most 30.3k triangles; `sacred-way`'s Greek share (section 12.2's tally) on Medium within
  gate 1 (≤ 105 calls, ≤ 330k) with whatever else has merged.

### P3 Theatre, east and cape sites (W1; M2; 0.3 days)

**Files:** `art/theatre.ts`, `art/east.ts` (with `EAST_SHAPES.lion`), `art/cape.ts`, `spec/p3.ts`.

**Exposes:** `THEATRE_SITE`, `EAST_SITE`, `EAST_SHAPES`, `CAPE_SITE` (signatures frozen by P2).

**Acceptance** (`'P3 theatre, east and cape sites'`):
- triangle counts: theatre 10.7k / 2.8k, east 6.8k / 2.15k (± 10 %), cape 4.9k / 1.6k (± 5 %); the lion ≤ 220;
- the vertex sweep for each site on both routes, with the viaduct's exemption;
- the viaduct: 14 piers at s 984.3 + 12k (±0.5 m); every engine pillar (s 984.3 + 24k) inside a pier; the deck
  follows `track.bridge`'s extent (±2 m) and the road's height (±0.3 m); on a Helios track the east site builds the
  deck slab and parapets, on an Akropolis track it doesn't;
- the stoa floors at each footprint's lowest ground + 0.3 m (±0.05); the stage ruin ≤ 2.5 m across its middle 36 m;
- the dig: every vertex ≥ 5 m beyond the corridor; nothing over 2 m within 20 m of the flight zone (s 1967–2087);
- the Temple of Helios: `rotation.y` = 0.175 ± 0.005, the east front towards the Icarus lip; the five cypresses'
  spots (section 9.3) inside the peribolos and clear of the temple;
- views: `theatre`, `viaduct`, `dig`, `icarus-lip`, `finish`. Each site adds 1 call (+1 shadow proxy).

### P4 Villages (W2; M2; 0.3 days)

**Files:** `town.ts`, `art/village.ts` (the port of `lm/kit.ts` lines 620–790 with `kamara`'s springing), `spec/p4.ts`.

**Exposes:** `TOWN_SIZES`, `townFixed(track)`, `VILLAGE_SHAPES`, `millWheels(track, ctx)`.

**Acceptance** (`'P4 villages'`):
- Kato Poli 300–380 houses and Asprochori 190–240, in the mix of section 8.1;
- every house ≥ 9.4 m + r (Kato Poli) or 5.0 m + r (Asprochori) beyond both corridors, measured on both `Track`s;
  none in `SITE_MASKS`, on the Rock, in water, or (Kato Poli) on slopes over 0.35; 3 m clear of the landmark props
  and of each other;
- near flights: ≥ 12.6 m + r from both glide lines, except the Lion street's `underGlide` houses (t 0.35–0.65, top
  ≥ 10.5 m below the band's lowest line height, computed from the `Track`, and ≤ 8 m tall); ≤ 8 m within 20 m of a
  ramp flight zone;
- determinism: `townFixed` deep-equals itself on a second call and on the other route;
- the landmark props at section 7.5's positions (±0.5 m) with section 7.6's clearances; the kamara passes the arch
  rule (posts ≥ 2.5 m beyond the wall line with a `stone` barrier, the beam ≥ 6.5 m over the highest road in the
  span); the mill wheels: 1 `InstancedMesh` of 5, still on Low;
- all town props ≤ 45k triangles in total; `npm run check:world` passes;
- views: `quay`, `kamara`, `balcony`, `windmills`, `lion-mid`.

### P5 Harbour and crowds (W2; M2; 0.17 days)

**Files:** `harbour.ts`, `art/harbour.ts` (with the port of `kaiki`), `art/crowd.ts`, `spec/p5.ts`.

**Exposes:** `HARBOUR_SIZES`, `harbourFixed(track)`, `HARBOUR_SHAPES` (with `lighthouse`), `kaikia(track, ctx)`,
`crowd(track, ctx)`.

**Acceptance** (`'P5 harbour and crowds'`):
- the 18 kaikia at section 8.2's spots: each hull's centre and both ends below −0.3 m, ≥ 11 m beyond the corridor;
  every other harbour prop on dry ground (h ≥ 0.5) and ≥ 5 m beyond both corridors; nothing over 2 m within 20 m
  of the Quay ring;
- the crowd: `round(12 · size)` figures per spot (the route's spots plus the contract's automatic ones), at most
  10 % dropped in all; every figure 4–15 m beyond the corridor edge, on dry ground, ≥ 12.6 m from both glide
  lines, outside other sites' masks; the theatre spot seated on the cavea's treads, the temple spot on the platform;
- draw cost: the crowd 1 `InstancedMesh` (≤ 8k triangles, +1 shadow on High and Ultra); kaikia 2 calls; harbour
  props ≤ 6k triangles; the figures stand still in Tier 1 (the cheering hop is Tier 2, section 8.3);
- views: `quay`, `old-port`, `theatre`, `grid-sunset`.

### P6 Nature (W3; M2; 0.2 days)

**Files:** `trees.ts`, `rows.ts`, `art/trees.ts`, `art/life.ts`, `spec/p6.ts`.

**Exposes:** the `SceneryKit` (in `trees.ts`), `ROW_SIZES`, `rowsFixed(track)`, `sceneryGeometry`, `sceneryColour`,
`TREE_SHAPES`, `birds(track, ctx)`.

**Acceptance** (`'P6 nature'`):
- six kinds; olive ≤ 216 / 50, pine 356 / 50, agave 56 / 21 triangles (± 5 %); the radii and `bands` of section 9.1;
- the kinds are `olive`, `cypress`, `pine`, `shrub`, `rock`, `agave` (the low bush is `shrub`, section 2.3);
- `pick` at sample points: the far band (≥ 150 m) gives only olive, cypress and pine; rocks only in `rock`,
  `caldera` and `scrub`; `null` inside every `SITE_MASKS` circle; `drop` as section 9.1;
- `tests/scenery-float.test.ts` passes on both Greek routes (at most 5 % of the rocks and of the shrubs within 40 m
  of the road hang over 0.5 m; more than 20 of them to check). If it fails, raise `drop`'s slope factors, never the
  test;
- `sceneryColour` gives section 9.2's colours by `t`;
- `rowsFixed` is the 78 trees of section 9.3, each ≥ 5.0 m beyond both corridors and ≥ 28.6 m + r from both glide
  lines;
- `npm run check:world` passes at every density;
- scenery cost on Medium, counted in Node as `atmo/scatter-cut.ts` does: Helios p95 ≤ 60 calls / 180k, Akropolis p95
  ≤ 80 / 215k, max ≤ 85 / 235k;
- birds 20 / 51 / 74 / 100 on Low / Medium / High / Ultra, 1 call;
- views: `skala`, `lykeion`, `grid-sunset` (the avenue).

### P7 Sky, sea and light (W3; M2; 0.18 days)

**Files:** `lamps.ts`, `art/sea.ts`, `art/mist.ts` (kept as P2's stub in Tier 1), `art/night.ts`, `art/postcard.ts`,
`spec/p7.ts`.

**Exposes:** `LAMP_SIZES`, `lampsFixed(track)`, `NIGHT_SHAPES` (`lamp_post`, `lamp_wall`, `lamp_pier`), `seaRing`,
`mist`, `night`, `postcard`.

**Acceptance** (`'P7 sky, sea and light'`):
- lamps: about 130 on Helios and 110 on Akropolis (± 15 %), each ≥ 5.0 m beyond both corridors; none on wet ground,
  slopes over 0.5, the viaduct, a flight zone or in `SITE_MASKS`; ≥ 3 m from every other fixed prop (`townFixed`,
  `harbourFixed`, `rowsFixed`, `siteChecks`);
- the sea ring: 720 triangles, 1 call, the crest table built in < 80 ms, recast 30 bearings a frame (never all 360
  in one frame), `update` < 0.3 ms on every frame; from the Icarus lip the north-western island's crest at bearing
  −100.2° stands 1.7° ± 0.3° up;
- `mist()` returns an empty extra named `greece-mist` (no draw call; the dawn haze is Tier 2);
- the night batch ≤ 350 quads, 1 call; the lighthouse flash every 5 s (no beam, no taverna bulbs: Tier 2); at
  Skala at Dawn's start (5.9 h) the lamps are lit, and by 6.4 h all are out;
- the postcard paints no text (a fake 2D context records its calls);
- views: `icarus-mid`, `skala`, `night`, `parthenon-sunset`, `noon-low`. If the ring shows a seam or costs over
  0.3 ms, apply section 10.3's fog fallback and record it in `decisions/p7.md`.

### P8 Assembly, budget and finish (W0; M3; 0.2 days)

**Files:** the finishing edits to `index.ts`, `events.ts` (medal targets) and `radio.ts` (`PENDING_RADIO` moved into
`RADIO` once the base's `PLAIN` has `gateAhead`); `spec/p8.ts`; `docs/cities/greece/DECISIONS.md` (merged from
`decisions/`), `ENGINE-CHANGES.md`, `CHANGELOG-ENTRY.md`, `measure-plan.json`, `shots/` (≤ 8 JPEGs).

**Work:** merge the packages in section 16's order; re-time the targets with `scripts/time-events.ts` (the race's
fourth target and both solo events' four); run the budget plan through `tools/tally.mjs` and apply section 12.3's
cuts if a view fails gate 1; the
M2 and M3 reviews; the 8 committed shots: `grid-dawn`, `sacred-way`, `lion-mid`, `parthenon-sunset`, `balcony`,
`icarus-mid`, `finish`, `night`, converted to JPEG at quality 80 and ≤ 300 kB (a few lines of Playwright that
screenshot each PNG as JPEG).

**Acceptance** (`'P8 assembly'` and the brief's checks):
- `npm run typecheck`, `npx vitest run`, `npm run check:world`, `npm run build` (size checks) and
  `node scripts/playtest.mjs --quick` pass; the budget plan passes section 12.2's gates 1 and 3 on every view, and
  gate 2 passes or is reported to the lead with each view's tally (Greece's share and the engine's), as the brief's
  8 December update asks: totals and own share in the M2 and M3 reports;
- every Greek event finishes on autopilot in the browser (`?test&quality=medium&maxdt=0.5&autopilot=1&event=<id>`);
  Drive → racing in under 15 s;
- White Noon Drift's Gold (34,000) and Parthenon Sunset's Bronze are reachable by the autopilot's drift and time
  (record the margins in `DECISIONS.md`);
- `ENGINE-CHANGES.md` lists every engine change (none in Tier 1); `CHANGELOG-ENTRY.md` is written; the M3 report.

### 15.3 Tier 2 (only after M3 passes; in this order; about 1.6 more agent-days)

1. R7, the water plane's fade into the sea ring.
2. R8: `rockPaint`, then the wind (`CitySky.wind`) and the fog layer.
3. R3, the set pieces and cameras: the Icarus sequence, the sun window, the Lion Leap's lock (port `gp/cams.ts`).
4. R4, the dressed spans (the viaduct replaces the engine's pillars).
5. R5, the lamp zones' pools.
6. R9, per-place tints (ATMOSPHERE 3.3's `tintFor`).
7. R10, the audio places and Greek voices.
8. R11, the race-event feed (the crowds cheer the leader; the Balcony bell).
9. R6, the title shot.
10. R12, the `danger_` radio lines.
11. R1 + R2 together, only if the lead builds them.
12. Greece only, moved out of Tier 1 by the critic: the crowd's cheering hop (section 8.3), the taverna garlands
    (8.4), the lighthouse beam (10.4), and the dawn haze over the caldera water (`art/mist.ts`, section 10.3: at most
    alpha 0.15, under the cliffs only, never over the cape).
13. Greece only: the other route's lane paint, motes, fauna, Cycladic details (LANDMARKS 4.5), metopes and pediment
    figures, painted bow eyes, the jetty.

Each engine request is the brief's additive kind (a new file or a new optional field), recorded in
`ENGINE-CHANGES.md`; R1 and R2 stay requests to the lead.

## 16. Integration order

The city session owns `claude/city-greece` and merges each package into it with `git merge --no-edit
work/greece-<pkg>`, then runs `npm run typecheck`, `npx vitest run` and `npm run check:world` before the next merge.
Files are disjoint by design, so a conflict means a package edited a file it doesn't own: keep the owner's side.

1. **8 December, hour 0–2:** P1's first commit (W0). The city session merges the base first
   (`git fetch origin claude/cool-knuth-tk6bhd && git merge --no-edit FETCH_HEAD`).
2. **Within an hour of that:** P2's freeze commit (W1). P3, P4, P5, P6 and P7 start from it (W1–W3).
3. **M1 (aim: 8 December, within 6 hours):** P1 finishes; merge P1; the M1 runs and the base measurement; push;
   report (≤ 12 lines, to session `session_01CBgdaSkC8uXnkAr5dqtRXZ`).
4. **As packages finish, in this order when several are ready:** P2 → P6 → P3 → P4 → P5 → P7. Biggest budget movers
   first (the look core, the scenery, the sites, the houses), so each later merge is measured against a fuller
   scene; P7's lamps last, so their 3 m rule sees every other prop.
5. **M2 (aim: 9–10 December):** all six merged; the base merged again; the budget plan passes gates 1 and 3 (gate 2
   passed or reported with the tally); the M2 shots reviewed against this file; push; report.
6. **P8 (10–11 December):** targets, radio, docs, the committed shots; the M3 checks.
7. **M3: 11 December, 12 December at the latest.** Push; report. Tier 2 (section 15.3) only after that, one item at a
   time, each pushed once its checks pass.

Never rebase or force-push; merge the base again whenever the lead says it moved.

## Critic's notes (8 December 2026)

An adversarial review against the real engine (read-only, base `38a8bf8`) and the brief, including its 8 December
budget update. Evidence scripts, all in this folder and run from their own folder with
`node_modules/.bin/tsx <file>` (in the repository, point their absolute imports at `src/`):
`critic/verify.ts` (section 5's points and placements on the engine's `Track` and `placements.ts`; `race` runs
eight 6-car races with the engine's `Race`, `AIDriver` and `Vehicle`; `shared` ports the shared gate tests),
`critic/dawn.ts` (the sun along Helios Run for a sweep), `critic/horizon.ts` (whether the island hides that sun),
and `atmo/scatter-cut.ts` with environment variables (the scenery cuts).

### Confirmed, no change needed

- **Every section 5.5 number** on the engine's `Track`: lengths 3,280.0 and 2,238.7 m (Helios race 3,214 m), grades
  (`Track.grade`) +9.57 / −9.67 % and +9.88 / −9.49 % with 0 m over 10 %, minimum radii 15.9 and 19.5 m, the viaduct bridge
  974.3–1152.3, both gates (spans 223.8 and 225.0 m, apexes 8.35 and 9.53 m, drops 22.1 and 22.4 m), ramps, rings,
  flight zones and stations. `validateRamps` and `validateRings` are empty; the shared gate rules (road round each
  gate, landing gap 0.00 m, wings open, land and fold, no checkpoint in a shortcut) pass; Helios' run-off is on land.
- **Drivable now.** In eight races (both routes, Albatross and Puffin, gates on and off) every car finished with no
  respawn. Winners: Helios 80.6 s (Albatross) and 92.9 s (Puffin) with the gate; Akropolis (2 laps) 106.6 and
  121.0 s; far inside P1's 130 / 170 s. The Icarus Leap saves 9.2–10.7 s, the Lion Leap 6.2–7.8 s a lap.
- **The signature moments are real.** At the Icarus lip (19.007 h) the sun is 1.2° up at bearing −79.7°, directly
  above the Temple of Helios (−79.85°, 2.7° below the horizon from the lip), 12° left of the glide and clear of the
  north-western islet. From the Dig Ramp's lip the Parthenon Sunset disc sits on the cornice (8.07° up at −129.5°
  against 8.06° at −129.7°), and racers reach the ramp with the sun 0.6–2.8° above it.
- **Originality and respect:** invented names, no lettering, no modern buildings, the road beside every church,
  chapel and temple, and through the Propylaia only as a gateway is meant to be used (as Japan's road runs under its
  torii), with nothing spanning the road there.

### What changed

- **C1, the budget** (sections 1, 3.4, 3.5, 12, 15). Section 12.1 gave the engine 75 calls and 270 k triangles; the
  lead's per-group tally of Japan (Medium, 8 December) measures about 90–130 and 445–455 k with one car in view and
  200–240 and 535 k with the field (terrain alone ≈ 31 / 300 k, each car ≈ 20 calls). So the old totals (≈ 179 /
  589 k at the Sacred Way) were really ≈ 190–230 / 760–770 k, and no city view with the field in sight can meet
  ≈ 200 / 625 k on today's engine; the brief's 8 December update now says the same. Section 12 now gates Greece's
  own share (Medium ≤ 105 / 330 k, Low ≤ 70 / 200 k, High ≤ 145 / 500 k), holds totals at or under Japan's for the
  same kind of view measured in the same run (new views `start-*`, `mid-*`, `ref-japan-*`), and splits the shares
  with `tools/tally.mjs` (P1), for which the `props` group and every extra (`greece-*`) are named. The cut list was
  re-measured: the first three scenery cuts take the worst view's own share from ≈ 99 / 314 k to ≈ 88 / 280 k.
- **C2, the dawn** (sections 1, 2.1, 10.2–10.4, 11.1, 11.2, 11.4, 11.5, 14, 15). `CALDERA_MIST` (fog 0.75) nearly
  tripled the dawn fog: the cape and the rim village vanished from the grid (about 99.99 % fogged at 2 km), the
  white-and-blue went grey, section 11.4's promised view was false, and a misty dawn is the tour's most repeated look
  (Japan's Mirror at Dawn and the Everest, Venice, New York, Rome and bay-city designs; the Wild West's First Light is
  a hazy dawn too). It is now `AEGEAN_SUNRISE` (fog ≤ 0.08, "Clear") with the sweep 5.9 → 7.1, named and blurbed so as
  not to echo the Wild West's "First Light". `critic/horizon.ts` showed the island hides a low sun all through the
  town (the hillside rises up to 14° within 40–110 m of the quay), so the sunrise is placed where it can be seen: out
  of the Skala's hairpin 1 the sun sits on the sea ahead (1.6–1.9° up), leg B climbs straight into it (17° right, 2.3°
  up), the lamps go out one by one from the old port to leg B's end, and the temple is lit full-face at the Icarus
  Leap (9° up, behind the car). The mist quads move to Tier 2 at no more than alpha 0.15.
- **C3, `bush` → `shrub`** (sections 2.3, 9.1, 9.2, 14, P6). `tests/scenery-float.test.ts` runs on every city's
  routes and checks the kinds named `rock` and `shrub` (it also builds `sceneryGeometry('shrub', 0)`); with no
  `shrub`, its share is 0 / 0 and both Greek routes fail. `drop` is now slope-scaled as Japan's, and P6 runs the test.
- **C4, the cup's name**: "Caldera Cup" → "Helionisos Cup", because Madrid's design names a stadium and its events
  "La Caldera".
- **C5, parallelism**: `roadGrid.ts`'s API (`dist`, `distAny`) moved into P1's first commit. P4 and P6 start from
  P2's freeze and call it; in P1's "Then" it would have blocked them or forked the file.
- **C6, the sea ring**: its crest table is recast 30 bearings a frame (a full turn every 12 frames) instead of all
  360 every 0.5 s, which could spike a frame.
- **C7, scope**: the crowd's cheering hop, the taverna garlands, the lighthouse beam and the dawn haze moved to Tier 2
  (P5 0.2 → 0.17, P7 0.25 → 0.18); `tools/tally.mjs` joined P1 (0.35 → 0.37). Total 2.15 → 2.07 agent-days; the
  critical path (about 0.8 days) is unchanged.
- **C8, engine requests**: R1 and R2 are already on the lead's list (E1 open edges, E2 falls and respawns); the
  Greece session reports them once and never builds them.

### Open risks

1. **Totals.** With the field in view Greek frames will be ≈ 265–310 calls on Medium until the lead's engine cuts
   land (cars, then terrain and the shadow pass). Greece can only hold its own share; gate 2 may need the lead's
   word.
2. **Real frame rate.** Headless software rendering counts calls and triangles, not frame time. 60 fps on a real
   integrated GPU is unverified for every city; the owner's late test on a real machine is the only check.
3. **The engine share is borrowed from Japan's tally**, including 0–39 calls of small top-level meshes nobody has
   attributed. P1's base measurement replaces these numbers.
4. **Akropolis's steepest grade** (+9.88 % at s 640, the land's own slope) is 0.07 % under the 9.95 % pin. If the
   engine's height smoothing changes, pin one more height there.
5. **The sea ring is new code.** Its fallback (thicker day fog, section 10.3) loses the far islands and the sunset
   into the sea.
6. **The dawn is a look judgement.** If the M2 shots look flat, build the Tier 2 haze under the cliffs, but keep
   every fog key under 0.2 (0.2 relabels the event "Low cloud") and never over the cape. The leader's progress, not
   the player's, drives the sky, so the sun may be a little higher than these numbers when the player trails. If
   the low sun on leg B is too much, `sunYaw` 0.45 is checked as a fallback.
7. **Ramps don't fly until the gameplay merge**; the Quay Steps and the Dig Ramp are checked only with the
   contract's tools.
8. **Rome shares ancient columns, a theatre and pines.** Greece keeps its own reads (the sea horizon, the white
   cubes and blue domes, the striped caldera, the windmills, olives instead of umbrella pines); P8's M2 review
   should set Greek shots beside Rome's.
