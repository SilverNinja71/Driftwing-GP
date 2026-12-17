# Everest: the buildable design (CITY.md)

The one document the Everest builders follow. It merges `LAYOUT.md`, `LANDMARKS.md`, `ATMOSPHERE.md` and `GAMEPLAY.md`
(all in this folder) and fits them to:
- the city framework as it is actually built on branch `feat/japan` (`src/cities/types.ts`, `artTypes.ts`,
  `src/world/track.ts`, `sceneryLayout.ts`, `scripts/check-world.ts`, `src/render/tod.ts`, `src/game/world.ts`,
  `src/audio/audio.ts`);
- the gameplay contract (`docs/GAMEPLAY.md` in the repo);
- the build brief (`docs/cities/BUILD-BRIEF.md` in the repo).

Open questions for the lead are in section 14.3. It ends with seven build packages (section 15) and their
integration order (section 16). Written 8 December 2026; nothing in any repository was changed.

**Critic's pass (8 December 2026).** An adversarial review re-checked the routes with the base's own `Track`,
`placements.ts` and `Race` (every number holds), then changed the budget (Everest is now held to its own share of each
frame), the light at the cave's exit, the headline event's hour, Base Camp Dawn's laps and the scope (3.25 to about
2.0 agent-days). Section 17 lists every change and the open risks; where it and an older line disagree, section 17
wins.

## 0. Read me first

- **Authority.** A value in this file wins. "Adopted" means: build that source section exactly as written, with only
  the changes this file lists. Anything in a source document that this file contradicts is void. Section 14 lists
  every conflict and how it was settled.
- **Sources you will open** (repo paths; in the design scratchpad the same files are `cities/everest/*.md`,
  `japan/DESIGN.md`, `gameplay/GAMEPLAY.md` and `handoff/BUILD-BRIEF.md`):
  - `docs/cities/everest/LAYOUT.md`: routes, terrain, placement map, the geometric anchor. **Its sprint heights from
    s 2290 on are void** (section 5.1 re-profiles the Stairs and the cave to keep every grade under 10 %).
  - `docs/cities/everest/LANDMARKS.md`: the massif, every building and kit, atlases, materials, zones and LOD.
  - `docs/cities/everest/ATMOSPHERE.md`: ground paint, scatter, water, cloud deck, sky keys, weather, particles, night
    lighting, sound.
  - `docs/cities/everest/GAMEPLAY.md`: events, flights, rings, crowds, hazards, cameras, AI, tests.
  - `docs/cities/FRAMEWORK.md` §1: the framework's rules. `docs/GAMEPLAY.md` §11 and its `src/world/placements.ts`: the
    contract's `RampSite`, `RingSite`, `CrowdSite`, `RAMP`, `RING`, `FLY`, `validateRamps`, `validateRings`.
  - `docs/cities/BUILD-BRIEF.md`: the rules every city session follows. It wins over this file except on how Everest
    looks and plays.
- **Prototypes you may port** (same folder; all pure TypeScript unless noted):

  | File | What it gives | Port to |
  |---|---|---|
  | `city/everestTerrain.ts` | `naturalHeight`, `floorY`, `biomeAt`, `glacierAt`, `TARN`, `CLOUD_Y`, `CREST_Z` | `land.ts` (split, see 2.1) |
  | `city/everestShape.ts` | the road-shaped land parts (spine, Stairs rib, crevasse, Sky Rift, tarn bay) | `shape.ts` |
  | `city/plan.ts`, `city/turtle.ts` | the route plan (turtle program) that generates both routes | `plan.ts`, `turtle.ts` |
  | `city/everestProfile.ts` | **the re-profiled sprint heights** (section 5.1) | `profile.ts` |
  | `city/everestRoutes.ts` | both `RouteDef`s in the old format | `routes.ts` (rewritten, section 5) |
  | `city/track.ts`, `city/checks.ts`, `city/racesplits.ts`, `city/grade.ts`, `city/trench.ts`, `city/cps350.ts` | the game's `Track` on this terrain and every measurement in this file | reference only |
  | `lm/hero.ts` | the massif's height functions (`summitH`, `wallH`, `spireH`, `lanternH`, `massifH`) | `massif.ts` |
  | `lm/massifMesh.ts` | the massif mesh: ridge-aligned grids, trim, cull, painter sort, colours, three LODs | `art/massif.ts` |
  | `lm/cave.ts` | the shell's `section(s)`, `formations()`, the arch, the Sky Ring | `tunnel.ts` (pure) + `art/cave.ts` |
  | `lm/kits.ts`, `lm/helpers.ts`, `lm/start.ts` | every prop kit, the `Kit` helper, the start area's 14 lodge spots | `art/*.ts`, `places.ts` |
  | `atmo/scatter.ts` | `pick()` and the six kinds' shapes | `scenery.ts`, `art/scenery.ts` |
  | `atmo/palette.ts`, `atmo/sun.ts`, `atmo/window.ts` | the merged sky keys; sun and moon per event; the Sky Ledge's western window | `sky.ts`; tests |
  | `gp/contract/placements.ts`, `gp/vramps3.ts`, `gp/cps.ts`, `gp/race.ts` | the contract's validators on these routes; headless 6-car races | tests; P7's reruns |

  Prototype imports point at the game's own `src/...` files by absolute paths on the design machine; in the game they
  become `../../core/math`, `../../core/rng` and so on.
- **Hard rules** (BUILD-BRIEF §3–4):
  - Everest's files are `src/cities/everest/**`, the one test file `tests/cities/everest.test.ts` and
    `docs/cities/everest/**`, plus one appended line each in `src/cities/index.ts` and `src/cities/art.ts`.
  - Engine changes are allowed only as a new feature-named file or a new optional field whose default changes nothing
    for the other cities. Everest makes four in Tier 1 (E3, E5, E14, E16, section 2.3), each with a fallback, and
    records every one in `docs/cities/everest/ENGINE-CHANGES.md`.
  - Never touch `physics.ts`, `race.ts`, `ai.ts`, `gameplay.ts`, `rivalPace.ts`, `fairPlay.ts`, `career.ts`,
    `crowd.ts`, the internals of `placements.ts`, `save.ts`, `package.json` or its lock, `vite.config.ts`,
    `.github/`, `public/*/index.json`, CHANGELOG, README, PLAN or CREDITS, or `FIRST_EVENT`. The changelog entry goes
    in `docs/cities/everest/CHANGELOG-ENTRY.md`.
  - Everything is procedural geometry and canvas textures: no downloaded models or images, no network or AI calls at
    run time, 0 MB of assets.
  - **No lettering** anywhere the city draws: no sign text, script, pseudo-script, mantra or numerals. The engine's
    own gantry and gate signs are the only words in the city.
  - Original names only; no brand, logo, expedition company, national flag, real car make or copied building.
  - Sacred sites (chortens, mani walls, prayer wheels, the gompa, darchors) stand beside the road on the driver's
    right, can't be hit, broken or burnt, are never ramps and never under a glide band, and no radio line jokes about
    them (section 13).
  - No test makes a sound. Browser runs are headless Chromium with `--mute-audio --use-angle=swiftshader
    --enable-unsafe-swiftshader --ignore-gpu-blocklist`, at most two browsers at once across all packages.

## 1. Everest in one page

- **The city.** Chomolungma, High Himalaya: the only white world in the tour, and the only one above the clouds. A
  cloud deck at y 60 replaces the sea on every horizon. Snow, black granite and a deep cobalt sky; five-colour prayer
  flags (blue, white, red, green, yellow) are the main saturated colour, then 80 orange and yellow expedition tents and
  the turquoise ice of a glacier and an ice cave.
- **The hero.** The massif: a dark rock pyramid 1,200 m up, 6 km north of the start, with a pale band, a South Summit
  step, a col and a serrated Wall, a plume streaming east. The West Spire frames it on the left; the Lantern (a horn
  with two arms and a hanging glacier) rises out of the cloud due south, behind the start.
- **Two routes.**
  - *Windhorse Ascent* (`everest-windhorse`): a 4,244 m sprint (route 4,308 m plus a 300 m run-off). Out of Windhorse
    Gompa, up the Pilgrims' Straight, through base camp and the **Double Kicker** (two flights in 4.3 s), across the
    glacier and the **Crevasse Gate**, up the Stairs (three hairpins, climbing at 9–9.8 %), into the mountain through a rock bore
    and the turquoise **Blue Cathedral**, then out of its mouth through the **Sky Gate**: a 199 m glide across the Sky
    Rift with the summit filling the ring, the arete and the finish on the Roof Col at y 300.
  - *Base Camp Circuit* (`everest-basecamp`): a 2,117 m anticlockwise lap from base camp round the glacier's snout, off
    the **Snout Kicker**, over the turquoise tarn through the **Tarn Gate**, and back through the Mani Sweep and the
    Yak Bends.
- **The signature.** The Sky Gate at 98.8 s of the headline race: 50 s of withheld summit, a blue tube of ice, then
  a blinding doorway that resolves into open air 232 m above a white cloud sea under a cobalt sky, with 846 m of the
  summit in view 16° up, its plume streaming east, and the Sky Ring in front of it. In Last Light the same doorway
  opens on a gold sea and a summit in alpenglow. Japan's signature is also a tunnel and a 199 m glide toward a
  mountain, so this one leans on what only Everest has: dark to dazzling light, a 510 m drop into cloud under the
  wing, spindrift and the plume, and the cobalt sky (section 6.10).
- **Five events** (the *Roof of the World Cup*, `everest-cup`): Base Camp Dawn (circuit, two laps at dawn), Yak Bends
  Drift (drift in falling snow), Windhorse Ascent (sprint, a cobalt high-altitude afternoon, the headline), Last Light
  on the Roof (sunset: the golden run, the sun setting into the cloud sea at the deadline), Starlight Ascent (night
  sprint under the Milky Way). Plus the two time trials the contract makes.
- **Budget.** Everest is held to its own share of each frame (its extras, props, scatter and cave, with their shadow
  casters): at most 90 draws and 250 k triangles in any Medium view (60 and 150 k inside the cave), estimated at
  30–90 draws. The engine's base comes on top (about 95 draws and 450–500 k triangles with one car in view, about 200
  draws with six cars at the grid), so whole Medium frames are about 125–175 draws mid-race and 275–300 at the grid,
  against Japan's measured 152–280 and 341 (section 12). Code only, about 160–220 kB minified.
- **Scope.** Tier 1 ships by M3 in seven packages, about 2.0 agent-days (section 15). Tier 2 is polish, started only
  once M3 passes.

## 2. Framework fit

### 2.1 Files and owners

All paths under `src/cities/everest/` unless noted. "Pure" files import no three.js (Node scripts and tests load them).

| File | Pure | Holds | Package |
|---|---|---|---|
| `index.ts` | yes | the `CityDef` `everest` (skeleton by P1, finished by P7) | P1 → P7 |
| `places.ts` | yes | every constant two or more packages share: `LM` (every landmark's centre, size, height, rotation, side), `GATES`, `RAMPS`, `RINGS_EXPECTED`, `CROWD_GROUPS`, `TUNNEL` (spans, section names), `CARVE_ZONES` (section 6.2), `ARCH`, `BALCONY`, `RIFT_BRIDGE`, `TARN`, `CLOUD_Y`, `LODGE_SPOTS`, `CAMP_RECT` | P1 |
| `turtle.ts`, `plan.ts`, `profile.ts` | yes | the route plan and the re-profiled sprint heights (ported verbatim from `city/`) | P1 |
| `shape.ts`, `terrain.ts` | yes | the road-shaped land parts; `groundHeight` (without the massif), `floorY`, `biomeAt`, `glacierAt` | P1 |
| `massif.ts` | yes | the massif's height functions (`lm/hero.ts`) and `viewHeight(x, z) = max(groundHeight, massifH)` | P1 |
| `land.ts` | yes | the `Land`: height, biome, trees, noise, `seaLevel: null`, waters, `waterAt`, `fine`, and `ground`, which calls `paintGround` | P1 |
| `paint.ts` | yes | `paintGround(x, z, h, ny, roadDist, out)`: ground colours (P1's stub paints each biome's base; P6 writes the rules of section 4.2) | P1 (stub) → P6 |
| `routes.ts` | yes | both `RouteDef`s, `ROUTES`, `ROUTE_ORDER`, and `inTunnelFootprint(x, z)` (within 130 m of the sprint's centreline between s 3240 and 3670: the box that holds the trench with or without E5; used by P2, P3 and P6) | P1 |
| `tunnel.ts` | yes | `section(s)`, `shellHalfWidth(s)`, `shellHeight(s)`, `caveDepth(x, y, z)` (metres inside the shell, ≤ 0 outside), `tunnelBands(track)`, `CAVE_VIEW` (section 6.7) | P2 |
| `events.ts`, `radio.ts` | yes | the cup, five events, weather constants, radio lines (targets filled by P7) | P1 → P7 |
| `sky.ts` | yes | `SKY_KEYS` (ATMOSPHERE 5.1 verbatim), `LAMP`, `ALPENGLOW`, `CAVE_LIGHT`, `WIND_BASE` and `gust(t)` (section 3.5) | P1 |
| `audio.ts` | yes | the `CityAudio` | P1 |
| `scenery.ts` | yes | the `SceneryKit` (six kinds) and its `pick` | P6 |
| `kit.ts` | yes | the `CityKit`: scenery, props (`sizes`, `fixed`, `wants`, `brands: []`), barriers, `snowPoles`, `gantry` | P1 (skeleton) → P7; P4 adds the one `gantry` line with E14 |
| `kits/sacred.ts`, `kits/village.ts`, `kits/cave.ts`, `kits/camp.ts`, `kits/ice.ts`, `kits/furniture.ts` | yes | each group's `FixedProp`s, `PropWant`s and `SIZES`; `kit.ts` concatenates them | P4, P4, P2, P5, P5, P5 |
| `art.ts` | no | the `CityArt`: `sceneryGeometry`, `sceneryColour`, `buildProps`, `extras`, `postcard`, `light` (E3). It only dispatches: each `art/*.ts` exports one builder or `xxxExtras(track, ctx): CityExtra[]`, so packages never edit it | P1 (skeleton) → P7; P2 adds the one `light` line with E3 |
| `art/core.ts`, `art/atlas.ts`, `art/materials.ts` | no | `Kit`, `ZoneDef`, the zone LOD manager; atlases A and F; `M_HIMAL`, `M_CLOTH`, `M_ICE`, `M_GLOW` | P4 |
| `art/flags.ts` | no | flag strings → one `InstancedMesh` | P4 |
| `art/sacred.ts`, `art/village.ts` | no | gompa, chortens, mani walls, wheels, kani gate, darchors; lodges, start stands | P4 |
| `art/camp.ts`, `art/ice.ts`, `art/furniture.ts` | no | tents, yaks, puja mast, helipad, crowd stands; snout, pinnacles, icefall, crevasse ladder; balcony, Rift Bridge, col platforms, lamp posts, kicker dress | P5 |
| `art/cave.ts`, `art/light.ts` | no | lid, portal and mouth faces, shell, formations, the Sky Gate arch; the cave light (E3) | P2 |
| `art/massif.ts`, `art/sky.ts`, `art/weather.ts`, `art/points.ts`, `art/postcard.ts` | no | the massif, plume, cloud deck; mist; snow, spindrift; the points system and birds; the career postcard (section 7.7) | P3 |
| `art/scenery.ts`, `art/water.ts` | no | the six kinds' meshes and colours; the ice sheet, the meltwater strip | P6 |
| `tests/cities/everest.test.ts` | | the one test file, one `describe` block per package | each its own block |
| `docs/cities/everest/` | | `ENGINE-CHANGES.md` (one section per engine change), `DECISIONS.md` (one section per package), `CHANGELOG-ENTRY.md`, `plans/*.json` (one measure plan per package, plus `m3.json`), `shots/` (up to 8 JPEGs); `TRAILER.md`, `points.txt` and `plans/photo.json` are Tier 2 | P1 creates them; each package fills only its own sections and plan; P7 finishes them |

**Skeleton.** P1's first commit (within an hour, section 16) creates **every file in this table** with its final exported
names and types: pure files with real data where P1 owns them, stubs elsewhere (a builder that returns an empty group,
`xxxExtras` that returns `[]`, kit arrays that are empty). From then on each package edits only the files it owns, plus
its own `describe` block and its own sections in `docs/cities/everest/ENGINE-CHANGES.md` and `DECISIONS.md` (each
section a heading and one placeholder line that the package replaces), so the worktrees merge without conflicts. A package that needs another's constant adds nothing to that package's file: it asks, or reads `places.ts`.

**Tests.** BUILD-BRIEF §3 allows only `tests/cities/everest.test.ts`. P1 creates it with seven `describe` blocks
(`'P1 ground, routes and events'`, `'P2 cave and Sky Gate'`, `'P3 massif, sky and weather'`, `'P4 look core and sacred
sites'`, `'P5 camp, ice and furniture'`, `'P6 nature and water'`, `'P7 assembly'`), each holding one `it.todo`,
separated by blank lines and a comment. Each package edits only its own block, so merges touch separate hunks.
`tests/cities.test.ts` must also pass for Everest.

**Ids.** Routes, events, the cup and radio scopes start with `everest-` (radio suffix `_everest`). Prop kinds are plain
(`chorten`, `mani-module`, `sky-gate-arch`) because kits are per city.

### 2.2 The built API Everest uses (no change needed)

- `CityDef` as built: `id 'everest'`, `name 'Everest'`, `place 'Chomolungma'`, `tagline 'Race up the roof of the
  world and fly out of the mountain'`, `land`, `routes`, `routeOrder ['everest-basecamp', 'everest-windhorse']`,
  `events`, `championships` (one cup), `firstEvent 'everest-basecamp-dawn'`, `radio`, `sky` (`{ keys: SKY_KEYS,
  fogScale: 1 }`), `water`, **no `backdrop`** (the massif is a city extra, section 7.3), `kit`, `audio`,
  `credits: [['Chomolungma', 'Terrain, roads, monastery, camp, glacier and ice cave generated from the route data']]`.
  The registry line **appends** `everest` to `CITIES`; the game's `FIRST_EVENT` stays Japan's.
- `Land` with `seaLevel: null`: the world hides its water plane, and scenery skips nothing for the sea.
  `Land.ground(x, z, h, ny, roadDist, theme, out)` paints every terrain vertex, the road verge included
  (`roadDist` is metres past the shoulder, 99 when not carved), as Japan's does.
- `WaterBody` with `kind: 'tarn'`, `ellipses`, and **`calm` as a ripple normal scale where 0 is a mirror** (section 4.4).
- `PropKit.fixed(track)`: exact props that `scripts/check-world.ts` holds to its rules (corridor, arch, `underGlide`,
  water, tall landmarks). Landmarks drawn by zone meshes are **check-only**: `buildProps` draws nothing for kinds in
  `CHECK_KINDS` (a `Set` exported by `kit.ts`). They still keep searched props and scatter off the landmarks and give
  the TV planner its blockers.
- `CityArt.extras(track, ctx)` returning `CityExtra`s with `update(time, atm, camera)`, `setShadows`, `dispose`,
  `bands`. Extras update after the sky each frame; `ctx` gives `shadows`, `preset`, `renderer`.
- `RouteDef` fields used: `id`, `name`, `area`, `city`, `land`, `theme: 'mountain'`, `closed`, `points`, `width: 14`,
  `barrier: 'stone'`, `wingGates` (with `minSpeed` on the Tarn Gate), `checkpointSpacing`, `minY`, `barrierZones`,
  `bridgeAbove`, `driftZones`, `runoff`, `closure`, and with the contract merged `ramps`, `rings`, `crowds`.
- `CityKit.barriers` (colour and cap per existing kind) and `snowPoles: ['mountain']`: the engine's red and white
  poles every 16 m on `stone` walls of routes with theme `mountain`.
- Engine helpers: `createTerrainMaterial()` (shares `worldUniforms`), `worldUniforms` (`uTime`, `uWet`, `uLights`),
  `sunDirection`, `cityKeys`, `glideShape`, `Track`, `SCENERY_CLEARANCE` 4, `GLIDE_HALF_WIDTH` 8.6 with the contract
  merged.
- **check-world's thresholds with the contract merged** (plan to them): every prop footprint ≥ 4 m from the corridor
  edge and from the glide band, so ≥ 12.6 m from a glide line; props over 10 m ≥ 20 m from the glide band; arch posts
  ≥ 2.5 m beyond the wall line with a barrier other than `none` in front and ≥ 8.6 m from a glide line (plan to
  12.6 m); arch beams ≥ 6.5 m over the highest road under them and ≥ 4 m over any flight; `underGlide` tops ≥ 10 m
  under the line; nothing on water unless `water: true`.
- **What `seaLevel: null` does not change** (read in `track.ts`): off the corridor, terrain below 0 still reports
  `surface: 'water'` at y 0. In Everest that is only the Sky Rift (floor −220) and the basins under the cloud deck
  (−260), which no car reaches while the ledge keeps its walls (section 5.4).

### 2.3 Engine changes Everest makes itself (Tier 1)

Each is a new optional field whose default changes nothing for the other cities, recorded in
`docs/cities/everest/ENGINE-CHANGES.md` with the file, the diff's size and a line saying why the default is inert.
Each has a fallback the city builds first, so a package never waits on its engine change.

| # | Change | Where | Default | Everest uses it for | Owner | Fallback |
|---|---|---|---|---|---|---|
| E3 | `CityArt.light?(atm, camera, track)`: called in `world.update` before the backdrop and the sky, **only on frames where `setTime` re-evaluated the atmosphere** (a `fresh` flag set by `setTime`, cleared after the call), so photo capture and the benchmark, which call `update` without `setTime`, never apply it twice | `src/game/world.ts` (about 10 lines), `src/cities/artTypes.ts` (one optional member) | absent: nothing is called | the Blue Cathedral's light: sun off, turquoise fog, exposure, bloom, tint (section 6.7) | P2 | the ice's emissive strata carry the cave; the sun stays on (no cathedral mood, but nothing breaks) |
| E5 | `RouteDef.carveZones?: { from: number; to: number; floor?: number; cutFade?: number; side?: 'left' \| 'right' \| 'both' }[]`: inside `[from, to]` (road s), the carve's flat half-width is `max(edge, floor)` and cuts rise to the land over `cutFade` metres instead of `min(5 + 0.9·diff, 45)`; both blend back over 10 m at each end. Precomputed per sample at construction (two `Float32Array`s), so `terrainHeight` stays as cheap | `src/world/track.ts` (about 25 lines) | absent: the carve is unchanged | the cave's floor and walls (section 6.2), the Sky Ledge's vertical rock wall | P1 (it is a route field) | the shell narrows to the default trench (section 6.3); the ledge wall leans back as today |
| E14 | `CityKit.gantry?: { clear?: number }`: the board's underside over the road | `src/world/gantry.ts` (reads it instead of `CLEAR` 5.8), `src/cities/types.ts` | absent: 5.8 | 8.5 m, so the summit shows under the start board from the front row (LANDMARKS L8) | P4 | 5.8 m: the board hides the summit's tip from the front row's chase camera; the title shot still shows it |
| E16 | `SceneryKit.pick` gets a seventh argument, `roadDist` (the engine already has it); the type gains an optional parameter | `src/world/sceneryLayout.ts` (one argument), `src/cities/types.ts` | other cities ignore the extra argument | ATMOSPHERE's far-band rule: no small kinds past 150 m (section 9) | P6 | the far band keeps the near weights: about +10 instanced draws at the grid; cut per section 12.3 if over |

### 2.4 Requests to the lead and the contract owners (Everest never edits these files)

| # | Request | Owner | Everest uses it for | Without it |
|---|---|---|---|---|
| F1 | `RouteDef.ttSweep?` (also wanted by Venice) | lead | the windhorse time trial in the noon "Blue Cathedral" look (`CATHEDRAL_NOON`, 12.0 → 12.6, yaw 0) | the trial wears the ascent's cobalt afternoon (little lost since the critic's change) |
| F2 | `RouteDef.openEdges?: { from, to, side }[]` (no physical wall there) plus **the fall rule for every car**: y < road − 12, or airborne beyond the corridor + 6 m, for 0.75 s → a white fade and a respawn 6 m behind the last road sample at half speed; never inside a glide shortcut | lead (`track.ts`, `race.ts`) | the Sky Ledge's rift side and the arete as open drops (GAMEPLAY H2, H4) | **visible `stone` walls** on the whole ledge and arete (section 5.4) |
| F3 | with `seaLevel: null`, a tarn's `WaterBody` counts as `water` for splash, respawn and the gate safety net | lead | the open tarn shore | `none` (an invisible wall) on the shore; the tarn is decor |
| F4 | `TunnelDef.hideOutside`, or any "camera inside a shell" hook: hide terrain chunks and scatter while the camera is more than 100 m inside the cave, and skip the shadow pass while the sun is off there | lead | the cave view at about 80 draws | Everest hides only its own extras inside (section 6.7): about 125 draws |
| C1–C7 | GAMEPLAY §11 verbatim: C1 `playerBlocks` false while the player glides or is at the lip; C2 rivals line up from 25 m and queue 15 m apart; C3 rivals keep gates after the player finishes; C4 a per-gate judge distance (Tarn 45 m); C5 no burst thrust while braking; C6 fair contact on open edges; C7 a rival's dive starts after the last ring on its line | contract owners A (C6: B) | rivals that fly (the gates decide Everest's races) | rivals ahead rarely fly: the player wins by 11–15 % |
| R1 | checkpoint placement treats ramp flights as shortcuts and merges checkpoints within 20 m | lead | safety for future edits | not needed: Everest's spacings already avoid both problems (section 5.4) |
| R2 | a per-city ring palette (`CityKit.rings?: { colours: string[] }`): five arcs in the flag colours | contract owner A | LANDMARKS 12.3's rings | the contract's default ring |
| R3 | the career's weather label reads "Snow" for an event whose city marks it snowy (`EventDef.label?` or similar) | lead (`career.ts`) | Yak Bends Drift | the label the weather keys give (overcast, wet) |
| R4 | `CityAudio.night?: number` scaling the shared `amb_night` stream (default 1) | lead (`audio.ts`) | silence at night instead of a lowland night bed | the shared night bed plays |
| R5 | the contract's crowd figures take a per-city dress (`CityKit.crowdDress?` or similar) | contract owner B | down jackets and knitted hats; at the start, villagers in dark wool with striped aprons; no monks' robes (section 13) | the default figures stand on Everest's stands |

## 3. The look core (P4)

### 3.1 Palette

**Adopted:** LANDMARKS 2.1 for everything built (whitewash `#efe9dc`, maroon `#6c1e18`, temple red `#a8261c`, gold
`#d6a63a`, the tin roofs, tent orange `#e8742a` and yellow `#efc23a`, barrel blue `#3b7fc4`, the yak colours, the five
flag colours `#2f6fc0`, `#f3f1ea`, `#c8392b`, `#3f8f4f`, `#efc23a` always in that order) and ATMOSPHERE 2.1 for the
ground, rock and ice. One change: **snow is `#dfe6ec` everywhere** (kits' `aSnow`, the massif, the ground, `snowrock`),
not LANDMARKS' `#eef2f6`. Without the bloom threshold (E6, Tier 2) a brighter snow blooms into milk at noon
(ATMOSPHERE 5.8).

### 3.2 Materials (`art/materials.ts`)

| Id | Material | Used by | Build exactly as | Changes |
|---|---|---|---|---|
| A | `M_HIMAL`: `MeshStandardMaterial`, vertex colours, atlas A, its emissive twin × `worldUniforms.uLights`, ORM twin | every opaque kit; an instanced variant for wheels, tents, barrels, yaks, lamp posts | LANDMARKS 2.2 row A | the `aSnow` mix reads `EV.uSnowCover` (below) |
| F | `M_CLOTH`: double-sided, `alphaTest` 0.5, atlas F, `aCell` and `aPhase` instance attributes, "lit through" emissive | flags, darchor banners, ladder rungs, the Rift Bridge's deck | LANDMARKS 2.2 row F | the free edge sways with `EV.uWind` and `EV.uGust` |
| I | `M_ICE` | the snout, pinnacles, seracs on kits, the Sky Gate arch, ice columns and falls | ATMOSPHERE 4.5: gradient `#3f9fc0` → `#bfe4ef`, top faces `#f2f8fb`, roughness 0.22, emissive `#0c3a48` × 0.35 plus `#2aa8c8` × 0.25 · (1 − \|N·V\|)³ | the cave's copy adds `EV.uCaveGlow` |
| G | `M_GLOW`: additive `MeshBasicMaterial`, `depthWrite: false` | light shafts, kicker under-glow, the cave's glow cone | LANDMARKS 2.2 row G | |

**The city's shared uniforms**, one object exported from `art/materials.ts`, created once, never reallocated:

```ts
export const EV = {
  uSnowCover: { value: 0.35 },  // written by P3's weather extra: 0.35 + 0.55 * snow (section 7.6)
  uWind: { value: 0.5 },         // P3: WIND_BASE + the height term (section 7.6)
  uGust: { value: 0.55 },        // P3: gust(t) from sky.ts
  uWindDir: { value: new Vector2(0, -1) },  // P3: toward bearing 350 by day, 170 at night and dawn
  uCaveGlow: { value: 0 },       // P2's light: 0 outside, 1 inside the cathedral
};
```

P4 owns the object; P3 and P2 only write `.value` in their `update`. Nothing else in the city keeps per-frame state.

### 3.3 Atlases (`art/atlas.ts`), painted on canvases on first use

**Adopted:** LANDMARKS 2.3 (atlas A 512², 8 × 8 cells of 64 px with 2 px gutters; atlas F 256 × 128, 8 cells), with
three changes:
- **Row 6's four lodge boards carry no names.** Each is a carved timber board with a painted border and one plain motif:
  a teapot, a juniper sprig, a blue poppy, a mountain outline. ATMOSPHERE 9's and LANDMARKS 12.6's lodge names are
  dropped (BUILD-BRIEF: no lettering).
- Row 5 cell 4 (the game's sign blank) stays blank: the engine draws its own START, FINISH and gate text.
- **Painted on first use, never at import** (critic). `src/cities/art.ts` imports every city's art statically, so
  anything an Everest module does at import runs at every boot, whichever city is raced. Atlases, materials, geometry
  and the massif are made by the first builder or extra that needs them (a cached getter); module scope holds only
  plain data and the `EV` object.

No cell carries text, script, pseudo-script, mantra or numeral. **Test:** the atlas painters run against a mock 2D
context whose `fillText` and `strokeText` throw; painting both atlases takes under 30 ms in Node with a canvas stub.

### 3.4 Kits, zones and LOD (`art/core.ts`)

**Adopted:** LANDMARKS 3.1 (LOD distances by preset), 3.2 (nine zones) and 3.3 (instanced kits), with one interface
so several packages can feed one zone without editing each other's files:

```ts
export class Kit { /* LANDMARKS' helper: box, lathe, prism, extrude, merge; vertex colours; aSnow */ }
export type ZoneId = 'start' | 'pilgrim' | 'yak' | 'camp' | 'glacier' | 'stairs' | 'cave' | 'north' | 'west';
export function zone(id: ZoneId): { add(lod0: Kit, lod1: Kit, material: 'A' | 'I'): void };
export function addFlagString(a: Vec3, b: Vec3, opts?: { sag?: number; spacing?: number; gantry?: boolean }): void;
export function addInstances(kind: InstancedKind, items: InstanceItem[]): void;  // wheels, tents, barrels, yaks,
                                                                                    // pinnacles, icefall seracs
export function buildAll(track: Track, ctx: ExtrasContext): CityExtra[];        // zones, flags, instanced kits
```

- A zone is one merged geometry per material (A, plus I where it has ice), LOD0 and LOD1 built at load, swapped by the
  camera's distance to the zone's box at LANDMARKS 3.1's distances. One `CityExtra` per zone; it casts shadows.
- Every flag string in the city goes through `addFlagString` into **one** `InstancedMesh` (about 3,300 flags, 6.6 k
  triangles, no shadow). Low keeps strings within 400 m of a route, one string in two.
- Instanced kits follow LANDMARKS 3.3's table, counts by preset from 3.1, except headlamps (section 7.8).
- `buildProps(items)` draws only the small kinds the engine places for the city (`INSTANCED_PROP_KINDS`: lamp posts,
  cairns, banner poles), one `InstancedMesh` each; every landmark kind is in `CHECK_KINDS` and draws nothing there,
  since its zone draws it.

**Zone owners** (who calls `zone(id).add`): start and pilgrim, P4; yak, camp, glacier and west, P5; stairs, P5 except
the portal frame (P2); cave, P2; north, P5 except the rift-head chorten and the col's darchor (P4).

### 3.5 Wind

One wind for flags, spindrift, snow, the plume and the scenery's sway (ATMOSPHERE 7.2), with a constant base because
`WeatherKey.wind` doesn't exist (E7, Tier 2):
- `gust(t) = 0.55 + 0.45·sin(t·0.37)·sin(t·0.13 + 1.9)` (exported from `sky.ts`);
- `WIND_BASE = 0.5`; speed in m/s `4 + 8·WIND_BASE + 6·smoothstep(240, 300, camera y)`: the gale on the ledge and col;
- direction (toward): `mix(valleyDir, 070, smoothstep(220, 300, camera y))`, with `valleyDir` 350 when `atm.lights` is
  below 0.25 and 170 otherwise (night and dawn);
- flag flap: `sin(t·(6 + 6·g) + x·0.8 + phase) · (0.35 + 0.65·g)` in `M_CLOTH`'s vertex shader.

## 4. Ground and water (P1 data, P6 paint)

### 4.1 The land (`land.ts`)

| Member | Value |
|---|---|
| `height(x, z)` | `groundHeight`: `everestTerrain`'s ground **without the massif** (LANDMARKS 4.10, L4) |
| `biome(x, z)` | LAYOUT's `biomeAt`: `pasture`, `moraine`, `tarn`, `glacier`, `icefall`, `crevasse`, `icecap`, `snow`, `rock`, `rift` |
| `trees(x, z)` | 0.15 in `pasture`, 0 elsewhere (no forest) |
| `noise(x, z, f)` | the shared simplex, as Japan's |
| `seaLevel` | `null` |
| `waters` | the tarn (section 4.4) |
| `waterAt(x, z)` | 112 inside the tarn's two ellipses, else `null` |
| `fine(x0, z0, x1, z1)` | true for chunks touching the crevasse, the Sky Rift, the trench (s 3240–3670), the Sky Ledge's wall (s 3640–4060) and the Stairs' rib |
| `ground(...)` | calls `paintGround` (section 4.2) |

`viewHeight(x, z) = max(groundHeight, massifH)` is exported from `massif.ts` for tests and scripts only (E1, the
`Land` member, is Tier 2). The far terrain ring, built from `height`, draws only basins under the cloud deck north of
the Roof Col; the deck hides them.

### 4.2 Ground paint (`paint.ts`, P6)

`Land.ground` paints every terrain vertex, the verge included, as Japan's does. Rules, in order:

1. **The biome's base**: ATMOSPHERE 2.2's table (`base`, `alt` mixed by noise with `mix`; the biome's `rock` colour
   where `ny < 0.6`, blended over 0.6–0.75). The table's `veg` and `beach` columns become rule 5 and the scatter's
   weights; `GroundStyle` itself doesn't exist.
2. **ATMOSPHERE 2.2's seven rules** exactly: snow on ledges (`line = 300 + 45·n`), lingering patches above 140 m,
   medial moraine, blue crevasse and icefall walls, the tarn's silt ring (`0.3 < h − 112 < 2.5`), base camp's gravel
   (x 215–330, z −1150 to −820, 12 m fade), the snow biomes.
3. **The verge**, where `roadDist < 12`: dirt `#6f6252` below y 240, packed snow `#cfd8e0` above (blended over
   240–250), faded out from roadDist 8 to 12.
4. **The cave floor**: where `inTunnelFootprint(x, z)` and `h < groundHeight(x, z) − 2`, deep ice `#5fa9c6`, so the floor
   reads turquoise under the cave light; the portal's first 10 m stay rock `#2a2826`.

The shared snow line (the engine's 430–520 m term) isn't used: Everest paints its own. **Test:** sample points give the
right colours (a silt-ring point at h 113, a verge point at y 260 and roadDist 3, a cave-floor point at s 3480, a
ledge point at y 320 with ny 0.9).

### 4.3 What lies below y 60

- The cloud deck (section 7.5) is opaque at y 60 and hides everything under it.
- Off the corridor the physics still treat terrain below 0 as water at y 0 (built `track.ts`). Only the Sky Rift
  (floor −220) and the basins under the deck are that low. No car reaches them while the ledge keeps its walls
  (section 5.4). A Sky Gate diver who drops into the rift meets that "water" at y 0, and the existing gate safety net
  rescues them, as over the sea elsewhere. Nothing to build.

### 4.4 Water

- **The tarn** (`land.waters`):
  ```ts
  { id: 'everest-tarn', kind: 'tarn', level: 112,
    ellipses: [{ x: -200, z: -1000, rx: 120, rz: 170 }, { x: -95, z: -950, rx: 108, rz: 32 }],
    colour: '#2fa3b0', calm: 0.06 }
  ```
  `calm` is the engine's ripple-normal scale, where 0 is a mirror (Japan's koi pond uses 0.05). ATMOSPHERE's 0.75 meant
  "75 % still" and would be a choppy sea here. The deep colour `#0f5a6a` and the per-event calm don't exist; skip them.
- **`CityWater`**: `{ colour: '#2fa3b0', wind: 0.25, calm: 0.05 }`.
- **The ice sheet** (P6, `art/water.ts`): ATMOSPHERE 4.2 exactly: y 112.04 inside the bowl ellipse where
  `x < −200 + 18·sin(z·0.02) + 10·noise(x, z, 0.03)`, base `#cfe6ee`, roughness 0.22, a 512² crack atlas (`#3f9fb8`
  cracks, `#f2f8fb` ridges), a 2.5 m rime rim `#e8f1f5`. 1 draw, about 600 triangles.
- **Meltwater** (P6): ATMOSPHERE 4.3's fallback, a flat strip 4.4 m wide 0.05 m above the ground along
  `[-55, -1395] → [-80, -1300] → [-120, -1220] → [-150, -1160]`, colour `#6cc0c8`, scrolling normals. A `WaterBody`
  can't slope. 1 draw. The portal's drips and mist are in the points system (section 7.8).

## 5. Routes and gameplay data (P1)

### 5.1 The sprint's heights: re-profiled

LAYOUT's Stairs climb at 12 % (12.1 % at s 2412), and the brief caps every grade at 10 % (FRAMEWORK §1.11; pinned in
`tests/cities/everest.test.ts`, since the shared `tests/cities.test.ts` doesn't check grades). **`profile.ts` replaces LAYOUT's `everestProfile.ts`** (the edited copy is `city/everestProfile.ts`): the legs,
the transitions, the bore and the cathedral at 9.57 %, the hairpins at 9.1 %, and the climb starting at s 2290 instead
of 2313. Before s 2290 the road follows the valley floor (`floorY`), as before.

```ts
export const STAIRS_FROM = 2290;
export const SPRINT_PROFILE: [number, number][] = [   // [s, road y]
  [2290, 161.6], [2381, 170.3], [2541, 185.6], [2596, 190.6], [2766, 206.8], [2821, 211.8], [2990, 228.0],
  [3045, 232.9], [3145, 242.5], [3213, 249.0], [3253, 252.8], [3323, 259.5], [3609, 286.9], [3659, 291.7],
  [3669, 292], [3800, 290.2], [4041, 288.5], [4065, 288.6], [4278, 300], [4308, 301],
];
```

**Every height between s 2290 and 3659 that LANDMARKS, ATMOSPHERE or GAMEPLAY quote is void**: take it from the built
`Track` (props get their `y` from the ground; photo spots in section 11.6). Measured with the game's `Track` on this
terrain (`city/grade.ts`, `city/trench.ts`, `city/racesplits.ts`):

| Measure | windhorse (re-profiled) | basecamp (unchanged) |
|---|---|---|
| Length | 4,308 m (race 4,244 m, s 36 → 4,280; run-off 300 m) | 2,117 m a lap |
| Min radius (line) | 22.9 m at s 2774 (16.1) | 26.1 m at s 884 (19.9) |
| Hairpins / bends under 80 m | 7 / 15 | 3 / 8 |
| Max grade | **9.77 % at s 2442**; 9.0–9.8 % every 20 m from s 2300 to 3640 | 6.2 % at s 494 |
| Climb / drop | 204 / 3 m | 33 / 33 m |
| y range | 100–301 | 107–140 |
| Average grade | 4.7 % | 1.5 % |
| Width | 14–19.9 m; max bank 4° | 14–18.9 m |
| Min separation | 47.6 m (s 2536 / 2600) | 51.1 m |
| Profile top speed | 342 km/h | 246 km/h |

| Gate | Span | Apex | Road around | Lip y | Target y | Min clearance |
|---|---|---|---|---|---|---|
| Crevasse (sprint) | 188 m | 6.6 m | 374 m | 160.9 | 161.6 | 0.5 m (floor 98) |
| Sky (sprint) | 199 m | 8.5 m | 410 m | 292.3 | 289.4 | 0.6 m (floor −220) |
| Tarn (circuit) | 180 m | 7.1 m | 340 m | 122.7 | 115.2 | 0.5 m (floor 107) |

- **The tunnel's cover** is 38 m at the portal (s 3253; LAYOUT had 33) and up to 132 m in the cathedral.
- **Cuts:** 44.7 m at s 3786 (over 3706–3846) and 29.2 m over 3664–3674, both the Sky Ledge's rock wall, on purpose.
  Elsewhere under 8 m. Max fill 3.4 m at s 3238. Sample road heights: s 3240 → 251.5, 3260 → 253.4, 3480 → 274.5,
  3660 → 291.4.
- **Race splits** (the game's `Race`, 5 rivals, the autopilot taking every gate; the Serac still at LAYOUT's s 1540):
  Albatross: White Chorten 6.5 s, T1 13.5, Yak Bends 17.7, base camp 30.9, Moraine 36.2 (235 km/h), Serac 39.8,
  Crevasse launch 47.0 (glide 47.3–52.8), Stairs 54.0, portal 89.2, Sky glide 98.8–104.7, **finish 109.6 s, P1**.
  Puffin: Crevasse glide 56.5–62.2, portal 102.8, Sky glide 114.3–120.4, **finish 126.2 s, P1**. P1 re-runs both with
  the Serac at 1484 and records them in its test notes. The critic re-ran them with the base's own `Track` and `Race`
  and the Serac at 1484 (`critic/check.ts`, `critic/out-race-*.txt`): Albatross 109.6 s, Puffin 126.3 s, Gannet
  116.3 s, no respawns, both gates flown, slowest at 46–63 km/h on the Stairs' hairpins; lengths, grades, radii,
  checkpoints and gate spans as in the tables (`critic/out-stats.txt`).
- **The summit** (with `viewHeight`): from the grid 10.3° up with 329 m in view; base camp 12.0° (281 m); the Moraine
  12.4° (228 m); the Crevasse run-up 3 m; hidden from the top of the Stairs to the portal; the cave mouth 16.2° (846 m,
  3.13 km); the Sky Gate's apex 16.5° (887 m); the Roof Col 18.2° (859 m, 2.74 km). The 50-second withholding and
  the reveal stand.
- **Length:** the sprint's 4,244 m race is a documented exception to the recipe's 2.2–3.7 km: it is the city's climb,
  and with its gates it races in 110–126 s, like Greywater.

The points are generated at load from `plan.ts` and `turtle.ts` (LAYOUT Appendix B) with
`y = s < STAIRS_FROM ? floorY(x, z) : sprintY(s)`; the windhorse has 221 points. The P1 test pins them (section 5.5).
`shape.ts` derives the spine, the Stairs' rib, the crevasse, the Sky Rift and the tarn bay from the same plan, as
LAYOUT's `everestShape.ts` does.

### 5.2 The two routes (`routes.ts`)

```ts
const windhorse = (): RouteDef => ({
  id: 'everest-windhorse', name: 'Windhorse Ascent', area: 'Chomolungma, High Himalaya',
  city: 'everest', land: EVEREST_LAND, theme: 'mountain', closed: false,
  points: sprintPoints(), width: 14, barrier: 'stone',
  wingGates: [
    { launch: [165.6, -1726.9], land: [165.6, -1914.9] },   // the Crevasse Gate (default minSpeed 24)
    { launch: [173.3, -2874.3], land: [139.0, -3069.2] },   // the Sky Gate
  ],
  checkpointSpacing: 350, minY: 6, bridgeAbove: 9,
  barrierZones: [
    { from: 1016, to: 1430, kind: 'wood' },      // base camp's timber rails
    { from: 3254, to: 3656, kind: 'concrete' },  // drawn as ice kerbs (section 5.4)
  ],
  driftZones: [
    { from: 652, to: 936, name: 'The Yak Bends' },
    { from: 2480, to: 3060, name: 'The Stairs' },
    { from: 3324, to: 3610, name: 'The Cathedral S' },
  ],
  runoff: { legs: RUNOFF_LEGS, stopAt: 180, bridgeAbove: 14 },   // RUNOFF_LEGS from city/everestRoutes.ts
  closure: { style: 'gate', extras: ['heap', 'blocks'] },
  carveZones: CARVE_ZONES,                                         // E5 (section 6.2)
  ramps: [
    { s: 1316, kind: 'kicker', style: 'planks' },   // the Moraine Kicker
    { s: 1484, kind: 'kicker', style: 'earth' },    // the Serac Kicker (LAYOUT's s 1540 fails "brake in the air")
  ],
  rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }],   // Moraine, Crevasse, Sky
  crowds: [{ s: 1124, side: 0, size: 0.8 }, { x: 220.1, z: -1289.4, size: 0.6 }],
});

const basecamp = (): RouteDef => ({
  id: 'everest-basecamp', name: 'Base Camp Circuit', area: 'Chomolungma, High Himalaya',
  city: 'everest', land: EVEREST_LAND, theme: 'mountain', closed: true,
  points: circuitPoints(), width: 14, barrier: 'stone',
  wingGates: [{ launch: [-60.3, -1030.8], land: [-60.3, -852.8], minSpeed: 22 }],   // the Tarn Gate
  checkpointSpacing: 360, minY: 6,
  barrierZones: [
    { from: 0, to: 330, kind: 'wood' },
    { from: 1170, to: 1300, kind: 'none' },     // the tarn shore (an open edge once F2 lands)
    { from: 1880, to: 2117, kind: 'wood' },
  ],
  driftZones: [
    { from: 342, to: 520, name: 'The Snout Hairpin' },
    { from: 1457, to: 1931, name: 'Mani Sweep and the Yak Bends' },
  ],
  ramps: [{ s: 596, kind: 'kicker', style: 'earth' }],    // the Snout Kicker
  rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }],      // Snout, Tarn
  crowds: [{ s: 150, side: 0, size: 1 }, { x: 99.4, z: -1216.1, size: 0.8 }, { x: 220.1, z: -1289.4, size: 0.6 }],
});

export const ROUTES = { 'everest-windhorse': windhorse, 'everest-basecamp': basecamp };
export const ROUTE_ORDER = ['everest-basecamp', 'everest-windhorse'];
```

- `ramps`, `rings`, `crowds` exist once the gameplay contract is merged (BUILD-BRIEF: merge the lead's branch first).
  `carveZones` exists once E5 is in; until then leave the line out and build the fallback trench (section 6.3).
- Sprint s 592–1426 and circuit s 1587–2117 plus 0–302 are the same road with identical points. Each race builds only
  its own route's ramps, so the **Moraine Kicker exists only on the sprint**; its deck is the contract's `'planks'`
  kicker, never part of the camp zone, which both routes build.
- Theme `mountain` (Halvard's), so the engine's mountain defaults apply and `kit.snowPoles` can name it.

### 5.3 Ramps, rings and crowds

| Flight | Data | Lip (x, y, z), heading | Legal lips | Lands | Notes |
|---|---|---|---|---|---|
| Moraine Kicker | sprint `{ s 1316, 'planks' }` | (197.5, 131.0, −1152.9), 000 | 1116–1364 | s 1386 (1406 at 90 m) | 9.3 m over the road at s 1351; every car hits the 90 m cap at 232–235 km/h |
| Serac Kicker | sprint `{ s 1484, 'earth' }` | (190.3, 138.4, −1320.2), 345 | 1460–1506 | s 1554 (1574) | 78 m after the Moraine's landing: the **Double Kicker**, two flights in 4.3 s |
| Snout Kicker | circuit `{ s 596, 'earth' }` | near (71.6, 130.7, −1209.9), 224 | 588–628 | about s 666 | 4 m inside the first race's 600 m limit, so sampling can't push it over; reached at about 21 s |
| Crevasse Gate | sprint gate 0 | (160.2, 160.9, −1727.4), 002 | | 188 m glide, s 1904 → 2278 | kicker band on the left |
| Sky Gate | sprint gate 1 | (168.2, 292.4, −2873.0), 351 | | 199 m glide, s 3656 → 4066 | kicker band on the left; launch 4 m inside the arch |
| Tarn Gate | circuit gate 0, `minSpeed 22` | (−65.8, 122.7, −1031.8), 178 | | 180 m glide, s 834 → 1175 | kicker band on the right; 22 lets rivals commit in the braking zone |

| Ring | Data | Centre (x, y, z) | Facing |
|---|---|---|---|
| Moraine | sprint `{ ramp: 0, t: 0.5 }` | about (197.5, 141.6, −1187.9) | 000 |
| Crevasse | sprint `{ gate: 0, t: 0.5 }` | (162.9, 167.9, −1821.6) | 002 |
| Sky | sprint `{ gate: 1, t: 0.5 }` | (153.4, 299.2, −2971.2) | 351 |
| Snout | circuit `{ ramp: 0, t: 0.5 }` | (47.8, 138.8, −1190.0) with the lip at 596 (the base's `resolveRings`) | 230 |
| Tarn | circuit `{ gate: 0, t: 0.5 }` | (−63.1, 126.0, −941.8) | 178 |

- Ramps: 2 on the sprint, 1 on the circuit; rings 3 and 2, one per flight. All pass the contract's `validateRamps`
  and `validateRings` (`gp/vramps3.ts`, `gp/out-vramps3.txt`; re-run by the critic with the base's own `placements.ts`
  on the re-profiled routes, `critic/out-stats.txt`): more than 60 m from every gate, out of every drift zone,
  at least 150 race m after the start and 250 m before the finish, nothing overhead.
- Crowds (sound and figures are the contract's; automatic at the start, finish, every gate lip and ramp): base camp's
  rails `{ s 1124 }` on the sprint and `{ s 150 }` on the circuit, plus the two visual groups as `{ x, z }` sites: the
  Snout group (99.4, 132.5, −1216.1), about 30 figures, on the circuit, and the Serac group (220.1, 137.6, −1289.4),
  about 20, on both routes (it also watches the circuit's Snout Hairpin). P5 builds their stands (section 8).
- LAYOUT's hand-placed Kicker Ring at (197.5, 138.0, −1194.9) and LAYOUT's per-ramp sizes and launch speeds are void:
  the contract's defaults apply (`RAMP.len 16`, `h 1.5`).

### 5.4 Checkpoints, barriers, edges and falls

**Checkpoints** (verified with the game's `computeCheckpoints`, `city/cps350.ts`):
- sprint, spacing 350: **386, 736, 1086, 1436, 1786, 2292, 2486, 2836, 3186, 3536, 4080, 4278**. None in the Moraine
  flight (1310–1412) or the Serac flight (1478–1580); none in the gate shortcuts; no duplicates.
- circuit, spacing 360: **360, 720, 1189, 1441, 1801, 0**. The Snout flight (590–692) and the Tarn shortcut
  (822–1187) are clear.

So R1 isn't needed for Everest. Any later edit to the routes re-runs this check (it is in the P1 tests).

**Barriers.** No new kinds: ATMOSPHERE's `snow` and `ice` become recoloured `stone` and `concrete`.

| Kind | Colour | Cap | Where |
|---|---|---|---|
| `stone` | `#6e6a64` | `#e2e8ee` | the default: snow-banked dry stone (ATMOSPHERE's `snow` look); the engine's red and white snow poles every 16 m (`snowPoles: ['mountain']`) |
| `concrete` | `#a8d8e6` | `#e8f6fa` | sprint s 3254–3656: blue ice kerbs (ATMOSPHERE's `ice` look) |
| `wood` | `#7a5a3a` | none | sprint s 1016–1430; circuit s 0–330 and 1880–2117 |
| `none` | | | circuit s 1170–1300, the tarn shore (the physical wall stays) |

**The Sky Ledge and the arête keep visible `stone` walls in Tier 1**, s 3656–4232 on both sides. GAMEPLAY H1 and H3's
snow walls (left 3698–3760, right 3846–4042) are then part of that. LAYOUT's `none` there is void: an invisible wall
over a 219 m drop reads as a bug, and without F2 there is no open edge and no fall rule.

**When F2 lands** (P7, or Tier 2): add `openEdges: [{ from: 3760, to: 4042, side: 'left' }, { from: 4042, to: 4232,
side: 'both' }]` to the sprint and `[{ from: 1170, to: 1300, side: 'right' }]` to the circuit, drop the circuit's
`none` zone, and keep the stone walls everywhere else on the ledge. Falls then follow the lead's rule (section 2.4,
F2). Re-run the headless races: fewer than 0.2 falls a race over 10 seeds.

**The road end:** `closure: { style: 'gate', extras: ['heap', 'blocks'] }`, the mountain theme's pole barrier.

### 5.5 Numbers to pin (the P1 test block)

| Check | Value |
|---|---|
| Route lengths | 4,308 ± 2 m; 2,117 ± 2 m |
| Max grade | ≤ 9.9 % (sprint), ≤ 6.5 % (circuit); and the shared 10 % cap |
| Min radius, min separation | ≥ 22.5 m; ≥ 45 m |
| Checkpoints | exactly the lists in 5.4 (± 2 m) |
| Gates | spans 188 / 199 / 180 ± 2 m; min clearance ≥ 0.4 m |
| Ramps and rings | `validateRamps` and `validateRings` pass; ring centres within 0.5 m of 5.3 (Moraine and Snout from the built track) |
| First race | its kicker lip 150–600 m after the start (the Snout at 596) |
| Points | the windhorse has 221 points; a hash of the rounded points of both routes equals the value P1 records |
| Ids | every route, event, the cup and radio scope start `everest-` (radio suffix `_everest`) |
| Carve | with `carveZones`, the carved floor at s 3480 is within 0.3 m of the road for 45 m either side; without zones the engine's `terrainHeight` is unchanged at 10,000 random samples on a copy of Japan's lake route (E5 is inert) |

### 5.6 Fields to add only when the types have them

| Field | Value | Owner |
|---|---|---|
| `ttSweep` (F1) | windhorse: `{ from: 12.0, to: 12.6, weather: CATHEDRAL_NOON, sunYaw: 0, baseCloud: 0.1 }` | P7 |
| `openEdges` (F2) | section 5.4 | P7 |
| `setPieces` | GAMEPLAY 5.2's seven rows, verbatim (`crane` 1290, `low` 1886, `tunnel` 3620, `glide` 3656 on the windhorse; `low` 330, `crane` 560, `glide` 820 on the basecamp) | P7 |
| `title` | basecamp: `{ side: -1, lookUp: 1.2 }` (the Lantern behind the car, GAMEPLAY 8) | P7 |
| `lampZones` | ATMOSPHERE 9's four zones; until then lamp posts are props (section 8.5) and there are no road lamp pools | P7 |

## 6. The cave and the Sky Gate (P2)

### 6.1 How it is built

The framework has no `TunnelDef`, and Everest won't add one: cars, the AI and every camera follow `terrainHeight`,
and changing them is out of bounds. So the cave is scenery over a road that never leaves the ground:
1. **A trench.** The terrain carve cuts the road's slot through the spur, s 3254–3660, exactly as it cuts any road
   cut; E5 makes its walls near vertical and its floor as wide as the cave.
2. **A lid.** A mesh of the *natural* ground is drawn over the trench, with the portal's and the mouth's rock faces.
   From outside the mountain looks whole; inside it is the roof.
3. **The shell** lines the trench: rock in the bore, emissive strata ice in the cathedral (LANDMARKS 9.2).
4. **Formations, the light and the arch.**

Physics, the AI and the chase camera see only the carved floor, which is the road. Photo mode's free camera can leave
the shell; that is acceptable.

### 6.2 Carve zones (E5)

`CARVE_ZONES` in `places.ts`:

| Span (s) | Section | `floor` (flat half-width, m) | `cutFade` (m) | `side` |
|---|---|---|---|---|
| 3254–3324 | the rock bore | 11.5 | 2 | both |
| 3324–3610 | the Blue Cathedral | 48 | 2 | both |
| 3610–3660 | the exit passage | 18 (E5's 10 m blends take it from 48) | 2 | both |
| 3664–3846 | the Sky Ledge's rock wall | (the default edge) | 4 | right |

The last row is LAYOUT's §6 item 5: the ledge's 44.7 m cut stays a vertical wall instead of a 45 m slope. The cathedral
floor is 96 m wide, so the vault (30–47 m half-width) springs from flat ground; the floor is painted ice (section 4.2).

### 6.3 Without E5: the default trench

The engine's carve leans every cut back over up to 45 m. The trench it gives (`city/trench.ts`):

| s | Road y | Cover | Trench half-width at 10 / 20 / 27 / 37 / 47 m above the road |
|---|---|---|---|
| 3254 | 252.8 | 38 m | 25 / 32 / 37 / 47 / over 120 |
| 3298 | 257.0 | 78 m | 22 / 26 / 29 / 33 / 37 |
| 3342–3540 | | 98–131 m | 20–21 / 23–25 / 25–28 / 28–31 / 30–34 |
| 3650 | 290.7 | 66 m | 23 / 28 / 31 / 36 / 41 |

Fallback: the vault shrinks to half-width 19 and height 30, and its lower edge follows the sloping carved ground
(the shell's clamp below does it). The cathedral is smaller but still turquoise; everything else in this section
stands.

### 6.4 The shell

**Adopted:** LANDMARKS 9.2, swept along the sprint's built centreline every 4 m (LOD0) and 6 m (LOD1):

| Section | s | Profile | Points a ring |
|---|---|---|---|
| The rock bore | 3254–3324 | horseshoe, half-width 11.2, height 10.2: `x = 11.2·sign(cos a)·\|cos a\|^0.55`, `y = 10.2·sin(a)^0.4` | 11 / 9 |
| The Blue Cathedral | 3324–3610 | vault, half-width `37 + 7·sin(0.021(s − 3324)) + 3·noise`, height `37 + 7·sin(0.017(s − 3324) + 1.2) + 3·noise`, superellipse 0.7 across and 0.55 up, ±2.2 m bulges | 27 / 19 |
| The exit passage | 3610–3660 | blends linearly to **the Sky Gate's opening, half-width 17, height 25** (LANDMARKS: 15.5 × 23.4; section 6.8) | 27 / 19 |

- **The clamp:** every vertex is kept at least 0.3 m above the carved ground and at least 1.5 m under the natural
  ground (tested every 4 m). The bore-to-cathedral step is closed by a fan, ice on the cathedral side.
- **Materials:** the bore is rock `#2a2826`, roughness 0.4, with two rope lights merged in (emissive strips `#9fe8ff`
  at radiance 2.2, 1 m up each wall). The cathedral is `M_ICE` with ATMOSPHERE 4.6's strata atlas (1024 × 256 canvas,
  tiled every 24 m along s: base `#7fd8e8` at 0.45–0.6, seams `#c8f6ff` at 1.3, cracks `#0f5a7a`, bubbles at 0.9).
- 4,656 triangles at LOD0, 2,156 at LOD1; 2 draws; receives shadows, casts none.

### 6.5 The lid and the faces

- **The lid:** the natural ground (`groundHeight`) over s 3244–3670 out to the trench's rim, on a 6 m grid (Low and
  Medium) or 4 m (High, Ultra). Triangles go wherever the carved ground is within 0.3 m of the natural, so the lid ends
  exactly at the rim. Coloured by `paintGround`, drawn with `createTerrainMaterial()`'s look, casts and receives
  shadows. About 3 k triangles on Medium; 1 draw + 1 shadow.
- **The portal face** closes the trench's south end around the bore's 22 × 10 m opening, rock up to the natural ground
  (38 m). LANDMARKS 9.1's timber frame, lamp shelves and flag strings stand on it (P2 builds them into the stairs
  zone).
- **The mouth face** closes the north end around the arch: the spur's ice cliff, coloured `#cfe2ec` → `#9cc8da`.
- Both faces are merged into the lid's geometry.

### 6.6 Formations

**Adopted:** LANDMARKS 9.3, counts by preset from LANDMARKS 3.1:

| Formation | Count (Low / Medium / High / Ultra) | Rule |
|---|---|---|
| Stalactites (18 / 6 triangles) on 6 crack lines of the clamped vault | 250 / 600 / 900 / 1,200 | tips ≥ 6.5 m over the road everywhere; ≥ 10 m over the Sky Gate's kickers and the glide's first 30 m |
| Stalagmites (24 triangles) | 60 / 120 / 120 / 160 | ≥ 4 m outside the corridor |
| Ice columns (160 triangles) | 3: s 3390 24 m left, s 3475 24 m right, s 3575 22 m left | ≥ 8 m from the corridor; TV bands `[[4, 0, 45]]` |
| Frozen falls (150 triangles) | 2: s 3440 right wall, s 3530 left wall | on the walls |
| Light shafts (`M_GLOW`, `#bff4ff` × 0.35) | 0 / 4 / 4 / 6 at s 3360, 3450, 3520, 3590 | by day only |
| Snow drifts | 6, on the outsides of the Cathedral S | outside the corridor |

### 6.7 The light inside (E3), and hiding the outside

- **`caveLight(atm, camera, track)`** in `art/light.ts` blends `atm` toward ATMOSPHERE 7.4 with two weights, found from
  the camera's road s (its nearest sample, searched from last frame's) and `caveDepth` (critic: one weight hid the
  reveal):
  - **`kLight`** rises from 0 to 1 over the 18 m after the camera passes the portal, and falls from 1 to 0 between 30 m
    before the mouth (s 3626) and 15 m past it (s 3671): about 1.3 s at 120 km/h, the eye adapting. It drives
    `atm.sunIntensity` → 0, `envIntensity` → 0.3, `exposure` → 1.12, `bloom` → 1.25, `grade.tint` → `#d6f8ff` and
    `grade.saturation` → 1.15 (ATMOSPHERE's `sunI`, `env`, `exp`, `bloom`, `tint`, `sat`).
  - **`kFog`** rises with `kLight` at the portal but falls from 1 to 0 between s 3480 and 3560. It drives
    `atm.fogColor` → `#0f5866` and `atm.fogDensity` → 0.0055 (`fog`, `fogD`). The arch is within 15° of the road's
    heading from s 3500 on (`critic/out-arch.txt`), and the scene's fog also tints the sky dome's horizon band: a cave
    fog still on there would paint the doorway, the far rim and the sky's lower band dark teal (at 0.0055 the fog is
    total beyond about 400 m) until the last half second. The haze lifting toward the bright doorway is the look.
  - In the bore (s 3254–3324) the fog is `#10181c` and the ambient 0.25.
  - Before blending, it copies the outside values into `CAVE_VIEW.outside` (`valid`, the fog colour as `r`, `g`, `b`,
    `fogDensity`, `sunIntensity`: plain numbers, so `tunnel.ts` stays pure). The massif, the plume and the deck take
    their haze and light from there whenever `valid` is true, never the cave's.
- One `HemisphereLight` (`#5fd0e0` over `#0f5866`) is added at load at intensity 0, so the shader programs compile once;
  it rises to 0.6 × `kLight` inside (0.25 in the bore). `EV.uCaveGlow = kLight` in the cathedral.
- E3 calls it only on frames where `setTime` evaluated the atmosphere afresh, so photo capture and the benchmark,
  which call `update` alone, never apply it twice. It mutates `atm` in place and allocates nothing.
- **Without E3:** the emissive ice carries the cave and the sun stays on; the lid's shadow darkens the floor within the
  shadow extent. No cathedral mood, nothing broken.
- **Hiding the outside (part of F4):** while the camera is inside the shell and **neither opening is in its sight**
  (the straight line from the camera to the portal's centre, and the one to the mouth's, each leave the shell when
  tested at 12 points against `shellHalfWidth` and `shellHeight`), Everest's own extras outside the cave (the deck, the
  massif, the plume, mist, spindrift, birds, the flags and every zone but `cave`) set `visible = false`. The cave
  extra writes `CAVE_VIEW.hideOutside` (a plain object exported from `tunnel.ts`) in its `update`; `art.ts` lists it
  first, so every other extra reads the same frame's value in its own `update`. The test is a
  few dozen operations a frame with no allocation, and the summit is never hidden while the arch shows it. The
  engine's terrain and scatter still draw until F4; skipping the shadow pass is E13 (Tier 2).

### 6.8 The Sky Gate arch

- **A 34 × 25 m pointed opening** (LANDMARKS 9.4's recipe at a new size): `x = −17·cos a`, `y = 25·sin(a)^0.75`,
  swept as a band with a rim 4.5 m thick (crown at 29.5 m) and 6 m deep; 19 icicles 1.2–4.7 m long inside the soffit;
  `M_ICE` with the cave glow on its inner face; about 1,200 triangles with a lumpy rim, blue cracks and snow on top.
- **Centre (170.7, −2877.6)**, road y 291.7, facing 350. LANDMARKS had 30 × 23 m at (172.7, −2877.9), its west jamb
  9.6 m from the glide line. With the contract merged the glide band is 8.6 m wide each side, so plan to 12.6 m: the
  west jamb moves 4 m west and the opening widens. Measured: the glide line (lip → target) passes 3.2 m west of the new
  centre; the west jamb's inner face is 13.8 m from it, the east's 20.2 m; the soffit about 24.7 m over the glide; the
  lowest icicle tip about 16 m over the corridor.
- **For check-world** (check-only; the cave zone draws it):
  ```ts
  { kind: 'sky-gate-arch', x: 170.7, z: -2877.6, y: 291.7, rot: 0.1745, arch: { half: 20, clear: 16, post: 3 } }
  ```
  Posts at ±20 m, radius 3: 8.4 m and 12.4 m beyond the wall lines, where the default `stone` stands (the concrete
  ends at s 3656). The beam at 307.7 is 16 m over the road and well over the flight.
- **The gate itself** stays the engine's: its sign and kicker plates (the `'himal'` dress with the sign hung from the
  crown is E12, Tier 2). An under-glow strip `#3fd0e6` (`M_GLOW`) runs 0.1 m above the road along the kicker band's
  outer edge.
- **The glow:** an additive cone out of the arch toward 350, `#3fd0e6` at 0.6 by day and 1.6 at night (`0.6 + lights`),
  shimmering 0.9–1.0, with a soft spill quad on the snow outside. 1 draw. **The cone's alpha is multiplied by
  `smoothstep(25, 60, d)`**, d the camera's distance from the arch's centre (critic): the chase camera flies through the
  cone at the reveal, and an additive layer over the whole screen would wash the summit cyan. The spill quad keeps its
  alpha.
- The balcony (193.9, −2902.1), the Rift Bridge and the flag lines are P5's (section 8).

### 6.9 Cameras, tests and budget

- **`tunnelBands(track)`**, the cave extra's `bands`, keep the TV planner's cameras and sight lines inside: wall bands
  every 8 m at ±(shell half-width + 1) (r 4.5, from road − 2 to road + shell height + 2) and lid bands every 12 m on
  the centreline (r half-width + 2, from the crown to the natural ground + 2).
- **Tests (P2 block):** the clamp; the stalactite, stalagmite and column rules; `caveDepth > 0` at the road's centre
  for s 3260–3655; no TV camera of the sprint between s 3254 and 3660 stands outside the shell; the arch passes
  `check:world`; E3 is inert (a city without `light` gets a bit-identical `atm`); **the reveal** (critic): with the
  camera on the road at s 3560, 3600, 3630 and 3656, `caveLight` leaves `atm.fogColor` and `atm.fogDensity` exactly
  the outside's; `CAVE_VIEW.outside` equals the un-blended `atm` at every s; the cone's alpha is 0 at the arch.
- **Screenshots** (muted headless, Medium): the portal approach (`everest-last-light`, golden); the Cathedral S at noon
  (photo spot 12); the reveal as a strip, `everest-ascent` at s 3560, 3630 and 3656 and `everest-last-light` at s 3630
  (the doorway bright and untinted, the summit through the arch in all four); the far rim looking back at the mouth
  (photo spot 13).
- **Budget:** the cave's pieces ≤ 7 draws (shell 2, stalactites, stalagmites, shafts, the cave zone, the lid) plus the
  lid's shadow, ≤ 25 k triangles on Medium. Inside the cathedral, Everest's share of the frame is ≤ 60 draws and
  150 k triangles (section 12.1); the whole frame is about 125–135 draws with one car until F4.

### 6.10 Keeping the reveal Everest's (critic)

Japan's signature climbs a tunnel of torii in golden light and glides 199 m toward Mount Takane. Everest's, at golden
hour, would read as the same beat. What only Everest has, and what the builders keep:
1. **Dark to dazzling.** The cave is closed and dim; from s 3560 the doorway blooms white (cave exposure and bloom on,
   no cave fog: 6.7), then resolves over 1.3 s as `kLight` falls. Japan's torii tunnel is open to the sky.
2. **The drop.** The glide leaves the lip 232 m above the cloud deck, over a rift whose floor is 510 m down, with the
   rift's three mist banks rising through it (7.6). They stay Tier 1.
3. **Spindrift and the plume.** The snow snakes cross the landing and the arête (s 4042–4232) and the plume streams
   east off the summit through the whole glide (7.4, 7.6). Both stay Tier 1.
4. **Cobalt in the headline, gold in Last Light.** Windhorse Ascent runs 15.4 → 16.4 h (11.1): a cobalt zenith over
   white snow, the summit's south-west face lit from behind the driver's left and its south-east face in blue shade.
   The golden light and the alpenglow belong to Last Light on the Roof, on the same route at 18.4 → 19.1 h, where the
   sun is under 2° at the Sky Gate and the summit glows pink. The cup no longer runs two golden sprints back to back.

## 7. Massif, sky, weather and particles (P3; the sky keys by P1)

### 7.1 Sky keys (`sky.ts`)

**Adopted:** ATMOSPHERE 5.1 verbatim: the night values (hours 0, 20.6 and 24) and both tables, including the two new
hours **6.05** (first light) and **19.25** (afterglow), whose rows are complete, so `cityKeys` (copy the key before,
then override) gives exactly the intended values. `fogScale: 1`. `LAMP = '#ffb24a'` and `ALPENGLOW = '#ff8a7a'` are
city constants for the materials; `CitySky` has no fields for them. The low day `bloom` keys (0.38–0.45) and `exp`
(0.92–0.95) are what keep snow out of the shared bloom threshold until E6.

### 7.2 Sun and moon by event

**Adopted:** ATMOSPHERE 5.2 with one change: Base Camp Dawn −0.35, Windhorse Ascent **0** (critic: the event moved to
15.4 → 16.4 h, section 6.10; the sun stands about 35° up at bearing 230 at the Sky Gate, behind the driver's left.
ATMOSPHERE's +0.31 put a 9° sun in the Sky Ledge's western window), Yak Bends Drift 0, Last Light on the
Roof 0 (the disc meets the cloud sea at bearing 270 at 19.1 h), Starlight Ascent **−1.53** (the moon behind the driver,
lighting the faces ahead), the noon time-trial look 0. The moon's colour (E2) is Tier 2.

### 7.3 The massif (`art/massif.ts`)

- **Adopted:** LANDMARKS 4.1–4.9 with L1–L3: the summit with four faces (SW 54.8°, SE 51.6°, back faces 31–32°), the SE
  ridge's notch, the South Summit, the step down to the South Col at (420, −5735, 740), the West Shoulder and the
  plinth; the Wall rising to 975 m; the West Spire (faces 110 / 205 at slope 1.45, 325 at 1.2, fluted); the Lantern
  horn with two arms and a 132 × 40 m hanging glacier. The height functions are `massif.ts` (P1).
- **Drawn as a city extra**, exactly as Japan's volcano backdrop is drawn (`gl_Position.z = w`, no depth write, no
  scene fog, never frustum-culled, `renderOrder −9`). `CityDef.backdrop` only offers `'volcano'`, so Everest doesn't
  use it.
- **Mesh:** ridge-aligned polar grids and the Wall's strip, trimmed, culled for the routes' 20 viewpoints and
  painter-sorted far to near from (150, 200, −1500) (`lm/massifMesh.ts`). **2,283 / 4,845 / 9,517 triangles** on Low /
  Medium / High and Ultra; under 75 ms to build on Medium, done in idle time after the first frame. High and Ultra
  re-sort after every 300 m of camera travel (photo mode too).
- **Shading (`M_MASSIF`, LANDMARKS 4.7):** vertex colours by its rules (snow `#dfe6ec`, firn `#d3dde8`, blue ice
  `#b6cde3`, black granite `#3f3d3c`, granite `#575350`, the grey band `#6f6b67` at 978–1010 m under the pale band
  `#b8a77c` at 1010–1048 m); fall-line streaks and a ±8° normal perturbation from noise; Lambert plus a sun rim;
  alpenglow `#ff8a7a` with `k = max(0, 1 − |elevation − 1.5°| / 4.5°)`; moonlit at night; the mist skirt fading to the
  deck's colour below 140 m by y 60.
- **Haze:** the scene's fog colour and density, applied in its own shader by true distance and height (copied in
  `update` from `CAVE_VIEW.outside` when it is `valid`, else from `atm`: section 6.7); visibility `1 − smoothstep(0.5, 0.95, cloud)`, so Yak Bends Drift leaves a ghost.
- **Not built:** the env-scene copy (E4, Tier 2), so the tarn doesn't reflect the Lantern yet.
- **Sightlines** (test with `viewHeight`): the grid 10.3° up with 329–331 m in view; the cave mouth 846–849 m; the Roof
  Col 859–883 m (the table in 5.1).

### 7.4 The plume

**Adopted:** ATMOSPHERE 5.6, rooted at (−60, 1185, −6000) (LANDMARKS 4.8's option, so the point stays clean): two
crossed ribbons toward bearing 100 for 2,200 m, widening 60 → 620 m, sagging 160 m, twisting 15°; segments 16 × 4 /
24 × 6 / 24 × 6 / 32 × 8; the fbm alpha streaming along it; colour between `cloudShade` and `cloudLit` with forward
scatter and alpenglow; far depth like the massif, `renderOrder −8`, no depth write; fades out as cloud passes 0.6.
1 draw, under 1 k triangles.

### 7.5 The cloud deck

**Adopted:** ATMOSPHERE 4.4: one quad 24 × 24 km centred at (150, −1500) at y 60, opaque, **writing depth** (it hides
everything below 60 m), drawn after the terrain; fbm tops (frequencies 0.0012, 0.0031, 0.0079 per m; amplitudes 0.6,
0.28, 0.12; Low 1 octave, Medium 2, High and Ultra 3) drifting toward 070 at 6 m/s; fake relief (flat on Low);
`c = mix(cloudShade, cloudLit, lit) · (0.55 + 0.45·sunVisible) · 0.85`; gaps under 0.18 darkened by 0.6; forward
scatter `fogSun · pow(max(dot(V, sunDir), 0), 8) · 0.35`; scene fog. One change: **the far fade runs from 0.5 to 0.95
of the camera's far plane** (Medium: about 1,800 → 3,400 m), not 2.5 → 11 km, so the deck has become the horizon
colour before the far plane clips it and meets the dome's below-horizon band without a seam. 1 draw.

### 7.6 Weather

- **The weather keys** are in `events.ts` (section 11.2): every key has all five fields, and `rain` is 0 in every
  Everest event.
- **Snow** (`art/weather.ts`): ATMOSPHERE 7.1's camera-attached volume (a 60 × 30 × 60 m box wrapped round the camera;
  fall 0.9–1.4 m/s plus the wind × 0.6; ±0.3 m/s flutter at 0.7 Hz; 3–6 cm soft discs drawn at 2–4 px; `#f4f8ff` at
  alpha 0.85, lit by `0.6·sunColour·sunI/4 + env·0.4`; streaks up to 8 × above 120 km/h), **keyed on wetness**, since
  only Yak Bends Drift has `wet > 0` and `WeatherKey.snow` doesn't exist (E7):
  `snow = smoothstep(0.05, 0.15, atm.wet) · min(1, 0.2 + 1.2·atm.wet)` (0.38 at the start, 0.56 at the peak).
  Counts 400 (Low, this event only) / 1,800 / 3,000 / 4,500, × `snow`. Off inside the tunnel (camera in the footprint
  and under the natural ground − 2), fading over 20 m. `EV.uSnowCover = 0.35 + 0.55·snow`. 1 draw while snowing.
- **Spindrift** (off on Low): ATMOSPHERE 7.2: ridge banners 12 / 18 / 24 (one merged strip mesh) on the spur's
  saddle, the Stairs' rib, the arête and the east wall's rim; snow snakes 40 / 60 / 80 (instanced) streaming across the
  road at 6 m/s in sprint s 1016–1316, 1426–1918, 4042–4232 and on the Roof Col; alpha × gust × `WIND_BASE`. 2 draws.
- **Mist banks** (off on Low): ATMOSPHERE 7.3: six soft quads in one draw: three rising out of the Sky Rift at 0.5 m/s
  (opacity 0.35 by day, 0.55 at dusk), one in the crevasse (0.3), two at the valley mouth south of the start whose
  opacity is `min(0.6, 4·atm.fog)`, so they show at dawn only.
- **Not built:** rain, the road's snow dust (needs the road shader; Tier 2), the career's "Snow" label (R3).

### 7.7 The career postcard (`art/postcard.ts`)

Both routes have the theme `mountain`, so one picture serves both: over the event's sky, the summit pyramid with its
pale band and the South Summit step, the Wall to its right and the West Spire to its left, the plume streaming right;
the cloud sea as the band under the horizon (the scene's `water` colour); a dark rock foreground with one string of
prayer flags in the five colours sagging across it. At night the massif is dark against the stars. Paths and fills
only, no `fillText`.

### 7.8 Points and birds (`art/points.ts`)

**Adopted:** ATMOSPHERE 8, one points draw. Tier 1 builds the ice crystals and the headlamps; the glints, the drips
and the birds' draw are Tier 2 (critic, scope):

| Set | Low / Medium / High / Ultra | Where and how |
|---|---|---|
| Ice crystals | 0 / 300 / 500 / 800 | in the cathedral, drifting 0.2 m/s, lit turquoise |
| Climbers' headlamps | 8 / 14 / 14 / 20 | a chain on the icefall at (−40, −2230), r 160, `#e8f2ff` at radiance 3 × `lights`, climbing 0.15 m/s, blinking off 0.4 s at random |
| Glints | 0 / 120 / 200 / 300 | on seracs and the snout's portal, by day |
| Drips and mist | 0 / 6 / 6 / 6 | the snout's ice portal (−55, −1410) |
| Choughs | 0 / 18 / 30 / 48 | flocks of 6–12 circling 30–80 m over the gompa and base camp |
| Lammergeier | 0 / 1 / 2 / 2 | soaring 120–200 m over the Stairs and the icefall |

Incense smoke, yaks' breath (they need the game's smoke system) and the distant avalanche are Tier 2.

## 8. Landmarks and kits (P4 sacred and village, P5 camp, ice and furniture, P2 cave)

### 8.1 What is adopted

**LANDMARKS 5–13 are adopted** for every landmark, kit, recipe, size and placement, with the changes in 8.2.
- **P4:** §5 (Windhorse Gompa on its 3.5 m terrace, the 2.2 m compound wall, the 7-bay prayer-wheel colonnade with 56
  wheels, the tea-house village's 14 lodges at `LODGE_SPOTS` from `lm/start.ts`, the kani gate, the start stands, the
  courtyard darchor), §6 (the White Chorten, chortens in three sizes, the mani walls, every flag string through
  `addFlagString`), §10.3 (the rift-head chorten), §10.4's darchor and the circuit's Mani Sweep walls (§11).
- **P5:** §7 (yaks, the black tent, the corral, cairns, base camp's 60 dome and 20 A-frame tents on stone platforms,
  mess domes, the puja altar and its 14 m mast, the helipad and windsock, 40 barrels, rails and banners, kicker
  dress), §8 (the snout's ice cliff and portal, the Serac Kicker's dress, the 40-blade Pinnacle Slalom, the crevasse
  platform, the ladder bridge, the icefall, the Stairs' cairns and hairpin flag strings), §10.1 (the Sky Gate balcony),
  §10.2 (the Rift Bridge and the two rift flag lines), §10.4 (the col's platforms, the finish's flood poles), §11
  (the Tarn stand, the tarn cairns), §12.5 (lamp posts) and the two new crowd stands.
- **P2:** §9 (the portal frame, the shell, formations, the arch; section 6).

### 8.2 Changes to LANDMARKS

| # | LANDMARKS says | Build | Why |
|---|---|---|---|
| 1 | backdrop kind `'massif'` with an env copy | a city extra (7.3); the env copy is Tier 2 | `CityDef.backdrop` offers only `'volcano'` |
| 2 | four lodge boards with names (§2.3 row 6, §12.6) | pattern-only boards (3.3) | no lettering |
| 3 | the Snout Hairpin chorten at (147.5, −1374) | **(215, −1374)**: right of both routes, 41.0 m from sprint s 1524 and 47.9 m from circuit s 384 | it stood 21.6 m left of the sprint, against the kora |
| 4 | the Moraine Kicker's deck in the camp zone; banner poles at ±10.5 m | the deck is the contract's `'planks'` kicker (sprint only); the poles and cairns at **±14 m**, in the camp zone | the circuit has no ramp there; ±10.5 m is 0.9 m from the corridor's edge (9.6 m) and check-world wants 4 m |
| 5 | the Serac Kicker's dress at s 1540, heading 338 | the contract's `'earth'` kicker at s 1484, heading 345; blue-ice side blocks and banner poles at ±14 m | GAMEPLAY 2 |
| 6 | (new) the Snout Kicker | the contract's `'earth'` kicker at s 596; marker poles and two banner poles at ±14 m; the Snout group's 20 m rail at (99.4, −1216.1) | GAMEPLAY 4, 11 |
| 7 | the Sky Gate arch 30 × 23 m at (172.7, −2877.9) | 34 × 25 m at (170.7, −2877.6) | section 6.8 |
| 8 | the `'himal'` gate dress; the Sky Gate's sign from the crown (L9) | the engine's gate; the dress is Tier 2 (E12) | engine change |
| 9 | gantries: timber posts 11.8 m, board underside 8.5 m, red and maroon beam | the engine's gantry with `kit.gantry.clear = 8.5` (E14), plus a flag string along its beam's top (`addFlagString(a, b, { gantry: true })`) | the gantry is engine-built; only its clearance becomes a field |
| 10 | rings in the five flag colours | R2; the contract's ring meanwhile | contract-owned |
| 11 | road end recoloured `#6b4a2e` | the theme's `'gate'` closure as it is | no colour field |
| 12 | lamp posts as `props.wants` on `lampZones` | fixed props computed from the track (8.5) | no `lampZones`; a want searches round a point |
| 13 | barrier kinds `snow` and `ice`; snow poles orange and black every 0.5 m | recoloured `stone` and `concrete`; the engine's poles (5.4) | no new kinds |
| 14 | a headlamp chain of 30 | 8 / 14 / 14 / 20 by preset | ATMOSPHERE's count; budget |
| 15 | `art/religious.ts` | `art/sacred.ts` | name only |
| 16 | every height on the Stairs, at the portal and in the cave from LAYOUT's profile | `y` from the built ground or road | the re-profile (5.1) |

LANDMARKS L5 (the ladder bridge at (−98, −1829)), L6 (the Rift Bridge) and L7 (the gompa's terrace, wall and stair)
stand.

### 8.3 Sacred sites

- **Sacred kinds:** the gompa, chortens of every size, mani walls, prayer wheels and their colonnade, darchors. The kani
  gate, the lodges and the Tarn stand are not circled, and stand on the left.
- **Rules:** each stands on the driver's right of every route that passes within 60 m (on the circuit: the outside,
  which is the right, of its left-hand bends); none in a glide band or a ramp's flight span; none is a ramp; all are
  static props behind the walls, so no car can hit, break or burn them; flags never cross the corridor except on the
  two gantries.
- **Test (P4 block):** computed from the built `Track`s, the signed lateral offset of every sacred item's centre at its
  nearest sample, and every flag string's segments against the corridor.

### 8.4 Placement and check-world

LANDMARKS 13's table is adopted with 8.2's changes 3, 4, 6 and 7, plus the new items (lamp posts, the two crowd
stands). Every item passes `npm run check:world` with the contract's thresholds (2.2): ≥ 4 m from the corridor edge,
≥ 12.6 m from glide lines, items over 10 m ≥ 28.6 m from glide lines and ramp flights. The tightest today are the
hairpin chortens (4.4 and 4.5 m), the Sky Gate balcony (5.1 m) and the colonnade (6.0 m), all from the corridor.

### 8.5 Lamp posts (P5)

`lampPosts(track)` in `kits/furniture.ts` returns fixed props along ATMOSPHERE 9's zones, at the corridor's edge
+ 4.6 m, facing the road:

| Route | s | Spacing | Side |
|---|---|---|---|
| windhorse | 0–200 | 18 m | both |
| windhorse | 1016–1316 | 24 m | right |
| windhorse | 4180–4300 | 16 m | both |
| basecamp | 1950–2117 and 0–200 | 24 m | right |

A spot within 4 m of another fixed prop, or in a glide band or ramp flight span, is skipped. The kit is LANDMARKS
12.5's (a 3.4 m timber post on a stone footing, an arm, a box lantern whose glass is `#ffb24a` × `lights`; 28
triangles), drawn by `buildProps` as one shadow-casting `InstancedMesh`; about 60–70 posts. There are no road lamp
pools until `lampZones` exists.

### 8.6 Night lights

**Adopted:** ATMOSPHERE 9's emissive radiances, all × `worldUniforms.uLights`, flicker computed in the shaders from
`uTime`: butter lamps `#ffb24a` 2.4 (the courtyard's two rows of 40, the colonnade, the mani wall's top every 6 m, the
portal's shrine; flame quads merged into their zones), tea-house windows `#ffc27a` 1.3, the gompa's windows and door
`#ffb24a` 1.6, tents `#ff8a2e` / `#ffcf4a` × 0.9 (the lower 20 % of each panel darker), the mess dome `#ffc070` 1.2 with
6 strings of 20 bulbs `#ffd9a0` at 2.0, the finish's floods `#fff1d6` 2.0 on two poles beside the gantry, the
headlamps and the cave's glow. No real lights except the cave's hemisphere light. No neon; nothing lit is lettered.

### 8.7 Instanced kits

LANDMARKS 3.3 and 3.1 by preset: flags about 3,300 (1 draw), prayer wheels 56 (static on Low and Medium, turning on
High and Ultra), dome tents 60, A-frames 20, barrels 40, yaks 12 / 24 / 24 + 6 / 30 + 6 (re-bucketed by distance every
0.5 s), pinnacles 20 / 40 / 40 / 40, icefall seracs 30 / 60 / 60 / 80, stalactites and stalagmites (6.6), lamp posts.

## 9. Nature and scatter (P6)

### 9.1 The six kinds (`scenery.ts`, `art/scenery.ts`)

**Adopted:** ATMOSPHERE 3.1 verbatim: `juniper`, `rhodo`, `tussock`, `boulder`, `serac`, `snowrock`, with their detailed
and simple meshes, measured triangles (100 / 20, 120 / 20, 33 / 5, 80 / 20, 42 / 10, 80 / 20), radii (1.4, 1.0, 0.5,
1.6, 1.6, 2.0), colours, sway (0.15, 0.2, 1.0, 0, 0, 0), shadow casting (`boulder`, `serac` and `snowrock` cast; the
three small kinds are `shadowless`), the scale table (near and far band), the instance tint (blue channel only for
`serac`) and the TV bands (`boulder` `[[1.3, 0, 1.4]]`, `serac` `[[1.2, 0, 3.2]]`, `snowrock` `[[1.6, 0, 1.2]]`).
Changes:
- `snowrock`'s snow takes `#dfe6ec` (section 3.1), not `#e2e8ee`.
- The serac's gloss (`aGloss`, E10) is Tier 2: it uses the shared scenery material's roughness, and its top colour
  `#e8f4f8` carries the ice.
- The sway is the engine's own (wind-directed sway is E15, Tier 2).
- `drop(kind, scale, slope, biome)` follows Japan's kit: `boulder`, `snowrock` and `serac` `(0.3 + 0.75·slope)·scale`
  (their meshes are already sunk as ATMOSPHERE builds them), the three small kinds `0.2 + 0.6·slope·scale`. The shared
  scenery-float test holds them to the ground.

### 9.2 Where they grow (`pick`)

**Adopted:** ATMOSPHERE 3.2: the per-biome weights in `atmo/scatter.ts`'s `pick()`, ported as written, and its rules
(above y 260–330 boulders become snowrocks and the small kinds fade; on slopes over 0.8 no small kinds and seracs × 0.4;
the far band; the shared clearance; nothing in landmark footprints; base camp's tent rectangle). How each rule is met in
the built engine:

| Rule | Built how |
|---|---|
| Far band (`roadDist > 150`): no small kinds, boulders and snowrocks × 0.6, none + 0.4 | E16 passes `roadDist` as `pick`'s 7th argument (the engine's far band starts at exactly 150 m). **Without E16** the far band keeps the near weights: about +10 instanced draws at the grid; section 12.3 cuts them if a view goes over |
| Nothing below water + 0.6 | the engine already skips it (`waterAt`) |
| Nothing in landmark footprints | the engine's `propBlocks`: every landmark is also a fixed prop of its own kind with its footprint radius (`CHECK_KINDS`, section 2.2), so scatter and searched props keep off it |
| Clearance (corridor, glide lines) | the engine's, with the contract's `GLIDE_HALF_WIDTH` 8.6 |
| **Nothing in the cave** (new) | `pick` returns `null` where `inTunnelFootprint(x, z)` (from `routes.ts`, P1) and `h < groundHeight(x, z) − 0.3`: there the ground the engine stands scatter on is the trench, under the lid. Scatter on the lid itself (the mountain over the cave, `h` natural) stays |
| **Nothing below y 62** (new) | `pick` returns `null` for `h < 62`: the cloud deck hides everything under 60 m |
| Base camp's tent rectangle (x 215–330, z −1150 to −820) | boulders only, at a third of the weight; tents, platforms and barrels own it |

### 9.3 Counts and checks (the P6 test block)

- With E16, the placed counts per route and preset are within 15 % of ATMOSPHERE 3.3's table (windhorse Medium 6,441:
  juniper 342, rhodo 103, tussock 1,230, boulder 1,806 + 922, serac 462 + 124, snowrock 412 + 1,040; basecamp Medium
  2,516). Without E16, only the near-band counts are pinned.
- No item stands inside the tunnel footprint, below y 62, or (other than boulders) in the tent rectangle.
- `kinds.length ≤ 6`; `pick` is deterministic (same inputs, same kind).
- `npm run check:world` passes (the engine's clearance proof).
- E16 is inert: Japan's scatter on both its routes is item-for-item identical with and without the change.
- **Budget** (ATMOSPHERE's counter, Medium): at most 63 InstancedMeshes and 73 k triangles in the race camera's view at
  the windhorse grid; at most 57 / 44 k at every other view of 3.3's table.
- **Screenshots** (Medium): the Yak Bends' pasture from photo spot 3; the glacier run at s 1650; the tarn bay from photo
  spot 7.

## 10. Sound (P1)

Sound stays muted in every test; headless runs use `--mute-audio`, and nothing starts before the first click. The built
`CityAudio` is one place and one pair of synth-bed levels per route (`{ water, trees }`, where `trees` is the engine's
gusting wind-in-the-pines noise, the closest bed it has to a mountain gale), so ATMOSPHERE 10's per-place table
collapses to this:

```ts
audio: {
  // baked beds amb_ev_wind and amb_ev_camp are optional (ATMOSPHERE 10); until they exist the synth beds play
  places: ['ev_wind', 'ev_camp'],
  place: (r) => (r.id === 'everest-windhorse' ? 'ev_wind' : 'ev_camp'),
  beds: (r) => (r.id === 'everest-windhorse' ? { water: 0, trees: 1 } : { water: 0.06, trees: 1 }),
},
```

- `trees: 1` is ATMOSPHERE's `wind: 1.0` ("the wind is the voice of the city"); `water: 0.06` on the circuit is the
  tarn's lapping. There is no sea.
- Night: the shared `amb_night` bed plays if it is baked; R4 (`CityAudio.night`) would silence it.
- **Not built (Tier 2, `CityAudio` has no hooks):** the per-place synth layers (yak bells, tent flapping, ice groans and
  cracks, cave drips and hum, spindrift hiss, flag flutter, frost ticks), the dawn horn, the gompa's bell stroke and the
  avalanche rumble.
- **Test (P1 block):** `places` contains `place(def)` for both routes, and every bed level is within 0..1 (the shared
  `tests/cities.test.ts` checks the same).

## 11. Events, radio and cameras (P1 writes them, P7 re-times them)

### 11.1 The Roof of the World Cup

**Adopted:** GAMEPLAY 1 and 1.1: five events, one cup, the rivals, paces and rewards as written, with the critic's two
changes: Base Camp Dawn is two laps, not three (a 3-minute first race on one 2.1 km lap was too long for a judge), and
Windhorse Ascent runs 15.4 → 16.4 h with yaw 0 and `COBALT` instead of 17.3 → 18.6 h, +0.31 and `GOLD` (section 6.10).
Every Everest race is
career race 4 or later (Japan opens the tour), so B3's top-tier pace applies in the career; `pace` only matters to a
judge who picks an event directly.

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather | sunYaw | baseCloud | Rivals | Pace | Reward |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `everest-basecamp-dawn` | Base Camp Dawn | circuit | everest-basecamp | 2 | 5.9 → 7.1 | `DAWN` | −0.35 | 0.15 | mags, celeste, dario, rook, pia | 0.95 | 3,000 |
| 2 | `everest-yak-drift` | Yak Bends Drift | drift | everest-basecamp | 2 | 14.8 → 15.6 | `YAK_SNOW` | 0 | 0.6 | none | | 3,500 |
| 3 | `everest-ascent` | Windhorse Ascent | sprint | everest-windhorse | 1 | 15.4 → 16.4 | `COBALT` | 0 | 0.15 | nyx, mags, celeste, dario, rook | 0.97 | 4,500 |
| 4 | `everest-last-light` | Last Light on the Roof | sunset | everest-windhorse | 1 | 18.4 → 19.1, `deadline` 19.1 | `LAST_LIGHT` | 0 | 0.2 | none | | 6,000 |
| 5 | `everest-starlight` | Starlight Ascent | sprint | everest-windhorse | 1 | 21.2 → 22.0 | `STARLIGHT` | −1.53 | 0.05 | nyx, mags, dario, celeste, pia | 1.00 | 12,000 |

`firstEvent: 'everest-basecamp-dawn'`; its kicker (the Snout, lip s 596) is inside the first race's 150–600 m. The cup
runs through the day in event order (5.9, 14.8, 15.4, 18.4, 21.2 h). Mags, Celeste and Dario race three times; Nyx,
Rook and Pia twice; all four voiced rivals race the finale.

```ts
export const CHAMPIONSHIPS: Championship[] = [{
  id: 'everest-cup', name: 'Roof of the World Cup', classes: ALL, unlock: 0, events: EVENTS.map((e) => e.id),
  blurb: 'Five races on the roof of the world, from a blue dawn at base camp to a night climb under the Milky Way.',
  bonus: 15000,
}];
```

**Blurbs** (UI text; no religious words, as GAMEPLAY 10 asks of the radio):
1. "Two laps of base camp before the sun clears the wall. Drift the Snout Hairpin, fly the kicker, then glide the tarn
   while the summit turns pink."
2. "Snow on the Yak Bends. Two laps for points: drift the hairpin and the Mani Sweep, and decide whether the tarn is
   worth flying."
3. "Four kilometres up the mountain under a cobalt sky: the Double Kicker, the Crevasse, the Stairs and the ice cave,
   then out through the Sky Gate into open air."
4. "The sun sets into the cloud sea at the top. Reach the Roof Col before it does, and fly both gates for Gold."
5. "The finale under the Milky Way: headlamps on the icefall, a glowing cave and the four fastest rivals on the tour."

### 11.2 Weather keys (`events.ts`)

ATMOSPHERE 6's recipes without their `snow` and `wind` fields (E7 is Tier 2): every key has all five fields and `rain`
is 0 everywhere. Snow falls where `wet > 0` (section 7.6), which is only Yak Bends Drift.

```ts
const clear = (cloud: number): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];
/** Base Camp Dawn: valley mist that lifts as the light line slides down the walls. */
export const DAWN: WeatherKey[] = [
  { t: 0, wet: 0, rain: 0, cloud: 0.15, fog: 0.06 },
  { t: 0.6, wet: 0, rain: 0, cloud: 0.15, fog: 0.02 },
  { t: 1, wet: 0, rain: 0, cloud: 0.15, fog: 0 },
];
/** Yak Bends Drift: soft overcast and falling snow (the flakes are keyed on wet, section 7.6). */
export const YAK_SNOW: WeatherKey[] = [
  { t: 0, wet: 0.15, rain: 0, cloud: 0.65, fog: 0.12 },
  { t: 0.5, wet: 0.3, rain: 0, cloud: 0.75, fog: 0.2 },
  { t: 1, wet: 0.25, rain: 0, cloud: 0.6, fog: 0.1 },
];
export const COBALT = clear(0.15);
export const LAST_LIGHT = clear(0.2);
export const STARLIGHT = clear(0.05);
/** The windhorse time trial's noon look, once F1 (`ttSweep`) exists: 12.0 -> 12.6, yaw 0, baseCloud 0.1. */
export const CATHEDRAL_NOON = clear(0.1);
```

- **One change:** `YAK_SNOW`'s peak fog is 0.2, not 0.18, so the career labels the event "Low cloud" instead of
  "Clear" (`weatherLabel`: fog ≥ 0.2). R3 would label it "Snow".
- Labels to pin (P1 block): "Clear" for the other four.
- Grip: `wet` 0.3 gives the 0.92 grip GAMEPLAY measured; the road takes the engine's wet look (meltwater).
- The per-event wind (0.25–0.75) waits for E7; the city wind is `WIND_BASE` (section 3.5).

### 11.3 Medal targets

| Event | Targets | How P7 re-times them on the merged build |
|---|---|---|
| Base Camp Dawn | `[0, 0, 0, 121000]` (two laps: 0.98 × 123.3 s, the critic's Albatross run with the base's `Race`, to 0.5 s; placeholder) | `GATES=1 npx tsx scripts/time-events.ts everest-basecamp-dawn`, take the printed targets |
| Windhorse Ascent | `[0, 0, 0, 107500]` (0.98 × 109.59 s) | the same, `everest-ascent` |
| Starlight Ascent | `[0, 0, 0, 107500]` (placeholder) | the same, `everest-starlight` |
| Last Light on the Roof | `[137000, 123500, 114000, 106500]` = [1.25, 1.125, 1.04, 0.97] × 109.59 s, to 0.5 s | the same, `everest-last-light`; keep `deadline === sweep.to` |
| Yak Bends Drift | `[4000, 8000, 12000, 18000]` (placeholder) | `PILOT_DRIFT=0.6 npx tsx scripts/time-events.ts everest-yak-drift` with `GATES=0` and with `GATES=1`; S = the higher score; targets = [0.35, 0.6, 0.85, 1.15] × S rounded to 500, so a clean pilot run earns Gold and a clean slow run Bronze. Record both scores in `DECISIONS.md` (GAMEPLAY expects driving round the bay to score more) |

- **Last Light's sun test** (P7 block): at `sweep.to` the sun's centre is within 0.3° of the terrain horizon at its
  bearing, seen from the finish line (127.7, 300.0, −3281.4) (GAMEPLAY 1.2), using `viewHeight` for the horizon.
- Skipping both gates finishes in about 1.21 P: Bronze, still a win. One gate skipped is about 1.10 P: Silver.

### 11.4 Time trials

Made by the contract's `ttEvent(routeId)` (B6), nothing in Everest's files: `everest-basecamp-tt` copies
`everest-basecamp-dawn` and `everest-windhorse-tt` copies `everest-ascent`, in the starter car, no rivals, targets from
`scripts/tt-targets.ts` (P7 runs it after the gameplay merge). Neither `ttEvent` nor `scripts/tt-targets.ts` is in
the base yet: if the merge doesn't bring them, Everest has no time trials and P7 reports it. The windhorse trial copies
the ascent's afternoon look, so F1's `CATHEDRAL_NOON` adds little for Everest.

### 11.5 Radio (`radio.ts`)

GAMEPLAY 10's eight lines, keyed for the triggers the built game fires (`start`, `wingFull`, `gateRefused`,
`glideClean`, `glideRough`, `lead`, `lostLead`, `passed_<rival>`, `bump_<rival>`, `finalLap`, `respawn`, `driftZone`,
`win`, `podium`, `finish`; scopes tried in the order event, route, city). `gateAhead` isn't a trigger, so its line
moves to `wingFull` with its wording fitted to it:

```ts
export const RADIO: Record<string, RadioLine[]> = {
  'start_everest-basecamp-dawn': [L('tess_ev_dawn_start_1', 'tess', 'Sun\'s still behind the wall. Drift the hairpin, then fly the tarn.')],
  'start_everest-ascent': [L('tess_ev_ascent_start_1', 'tess', 'Four kilometres of climbing. Save some boost for the ledge.')],
  'wingFull_everest-windhorse': [L('tess_ev_wing_windhorse_1', 'tess', 'Wing is full. The gates are straight onto the kickers, so let the wing take it.')],
  'glideClean_everest-windhorse': [L('tess_ev_glide_windhorse_1', 'tess', 'Clean flight. Thin air suits you.')],
  'glideClean_everest-basecamp': [L('tess_ev_glide_basecamp_1', 'tess', 'Over the water and dry. Nice.')],
  respawn_everest: [L('tess_ev_reset_1', 'tess', 'Back on the road. Plenty of mountain left.')],
  win_everest: [L('tess_ev_win_1', 'tess', 'Top of the world. Take a breath, the air\'s thin up here.')],
  'passed_nyx_everest-starlight': [L('nyx_ev_pass_1', 'nyx', 'Night\'s my time. Enjoy it while it lasts.')],
};
```

Speakers are only the voiced five (`tess`, `mags`, `nyx`, `dario`, `celeste`); none for Rook or Pia. Ids are unique and
start `tess_ev_` or `<rival>_ev_`. No line mentions the gompa, monks or anything religious. P7 may add lines for
`driftZone_everest-basecamp` and `gateRefused_everest-windhorse` in the same voice.

**After the gameplay merge:** the race no longer says `wingFull` (the Nitro bar fills by drifting, and gates launch
for free); it says `gateAhead` 250 m before each wing gate. So the windhorse gate line is filed as
`gateAhead_everest-windhorse`, without its "Wing is full." opener, and "boost" in the lines reads "nitro" (D29).
`src/cities/everest/radio.ts` is the source; the block above is the plan as it stood.

### 11.6 Photo spots

**Adopted:** GAMEPLAY 6's fifteen spots (positions, look bearings, best moments), with the heights the re-profile
changed. They are not game data, and they are Tier 2 (critic, scope): after M3, P7 writes them as `cam` shots in
`docs/cities/everest/plans/photo.json` for
`scripts/measure.mjs` (look point = position + 50 m along the bearing and pitch), and the P7 test checks each camera
stands 0.5–4 m above the built ground (inside the shell for #12) and sees the road within 120 m.

| # | Position (x, y, z) | Look | Change |
|---|---|---|---|
| 1 | (−15, 106.5, −20) | 015 | |
| 2 | (40, 107, −492) | 270 | |
| 3 | (150, 110, −655) | toward the nearest bend (P7 picks the bearing) | |
| 4 | (240, 128, −1000) | 270 | |
| 5 | (218, 132.6, −1120) | 343, up 7° | |
| 6 | (40, 127.2, −1100) | 016 | |
| 7 | (−72, 112.6, −960) | 005, up 15° | |
| 8 | (165, 100, −1820) | 000, up 70° | |
| 9 | (−98, 177.6, −1829) | 092 | |
| 10 | (380, **189.2**, −2095) | 262 | re-profiled ground |
| 11 | 12 m right of sprint s 3213, ground + 1.6 | 000 | from the built track |
| 12 | (160, **276.1**, −2700) | 170 | road 274.5 at s 3480 |
| 13 | (200, 296, −3013) | 191 | |
| 14 | (150, 286, −3140) | 279, up 10° | |
| 15 | (120, 303.3, −3340) | 173 | |

The photo place reads "Windhorse Ascent, Chomolungma" or "Base Camp Circuit, Chomolungma".

### 11.7 Replays, title and trailer

- **Replays:** GAMEPLAY 5.2's seven set pieces go into `setPieces` once the type has it (section 5.6). Until then the
  director's own cameras cover the routes, and the cave extra's `bands` keep them inside the shell (section 6.9).
- **Live races never cut** (GAMEPLAY 5.1): the Sky Gate reveal happens in the chase camera's frame.
- **Title:** `title: { side: -1, lookUp: 1.2 }` on the basecamp once the type has it (GAMEPLAY 8).
- **Trailer:** GAMEPLAY 5.3's seven shots are adopted as `docs/cities/everest/TRAILER.md`, Tier 2 (critic: written
  after M3), captured with photo-mode positions; shot 4 takes Last Light's golden look.

### 11.8 Rivals and the headless checks (P7, after the gameplay merge)

GAMEPLAY 7 and 12 are adopted as acceptance checks that **report** rather than block, because their fixes (C1–C7, F2)
belong to other owners (section 2.4):
- 6-car runs at Normal over 10 seeds: falls fewer than 0.2 a race (once F2 is in); at least 3 rivals fly each sprint
  gate and at least 2 the Tarn Gate on lap 2 (once C1 and C2 are in); impacts above 3 m/s in sprint s 1574–1700 and
  circuit s 666–800 average 1 or fewer; the pilot's A-class margin 0–3 %; the D class reported.
- The contract's browser check A10: `?test&quality=medium&autopilot=1&event=everest-basecamp-dawn` shows a boost before
  10 s and a launch before 40 s.
- B5's "Watch a perfect run" works for the three races and the sunset run.
- Yak Bends Drift has no AI; its Gold must be reachable driving round the bay (11.3).

## 12. Budget

### 12.1 Medium: the whole frame, and Everest's share of it (rewritten by the critic)

The first version of this table started from GAMEPLAY 9's "Common ≈ 86 draws": the retired coast's race frame minus its
scenery, with one car in view, and terrain assumed at 150 k triangles. It put every whole frame at 125–175 draws and
250–340 k triangles. Frames measured on this engine say otherwise (Japan on Medium, `japan/shots/measure.json` and a
per-group tally of its tunnel exit with the field in view):
- terrain about 31 draws and 300 k triangles; road, walls and gantry about 30 draws and 125 k with their shadow
  casters; sky, backdrop and post about 6 draws;
- each car about 20 draws and 10–15 k triangles: six bunched cars cost 120–135 draws;
- Japan's whole frames: grid 341 draws and 1.07 M triangles; tunnel 174 / 789 k; tunnel exit 243 / 937 k; glide
  198 / 788 k; garden 152 / 764 k; finish 175 / 674 k; dusk 171 / 653 k; night 280 / 839 k.

So the engine's base is about 90–100 draws and 450–500 k triangles with one car in view, and about 200 draws and
550 k with six cars at the grid, before a city adds anything. **No city can meet the brief's 200-draw grid cap while a
car costs about 20 draws** (question 8 in 14.3). And `measure.mjs` moves only the player, so only the grid rows have the
whole field in view; every other row shows one car.

Everest is held to what it controls, **its share**: everything it adds (extras, props, scatter, the cave and the deck,
with their shadow casters). P7 measures it as the difference between two builds running the same plan: `dist`, and
`dist-bare` (`VITE_EVEREST_BARE=1 npx vite build --outDir dist-bare`), in which `art.ts` returns no extras and draws
no props, and `scenery.ts`'s `pick` returns `null`. The switch is read as `(import.meta as any).env?.VITE_EVEREST_BARE
=== '1'` in Everest's own two files, so it is inert in every normal build and in Node; the terrain, road, cars and sky
are identical in both builds.

| View (Medium) | Plan (`plans/m3.json`) | Everest's share: cap (estimate) | Whole frame (estimate) | Japan's matching frame |
|---|---|---|---|---|
| Windhorse Ascent grid, 6 cars | `everest-ascent`, `at: 'race'`, s 0 | ≤ 90 draws, ≤ 250 k (75–90, 150–200 k) | 275–295 draws, 0.7–0.85 M | grid 341 / 1.07 M |
| Base Camp Dawn grid, 6 cars (tents, crowds, lamp posts) | `everest-basecamp-dawn`, s 0 | ≤ 90, ≤ 250 k (80–90) | 280–300, 0.7–0.85 M | grid 341 / 1.07 M |
| The Double Kicker, the player | `everest-ascent`, s 1330 | ≤ 90, ≤ 250 k (55–70) | 150–170, 0.6–0.75 M | garden 152 / 764 k |
| The Sky Gate glide, the Sky Ring | `everest-ascent`, s 3700 | ≤ 90, ≤ 250 k (40–50) | 135–150, 0.55–0.7 M | glide 198 / 788 k |
| Inside the Cathedral S | `everest-ascent`, s 3480 | ≤ 60, ≤ 150 k (30–40) | 125–135, 0.5–0.65 M (about 80 with F4) | tunnel 174 / 789 k |
| Roof Col finish | `everest-ascent`, s 4270 | ≤ 90, ≤ 250 k (50–60) | 145–160, 0.55–0.7 M | finish 175 / 674 k |
| Yak Bends Drift, peak snow, 1 car | `everest-yak-drift`, s 1700, `hour` 15.2 | ≤ 90, ≤ 250 k (65–80) | 160–175, 0.6–0.75 M | dusk 171 / 653 k |
| Starlight Ascent on the Stairs | `everest-starlight`, s 2600 | ≤ 90, ≤ 250 k (45–55) | 140–155, 0.55–0.7 M | night 280 / 839 k |

The share's estimate at the grids is scatter about 63 instanced draws (9.3) and 3 shadow groups, P4's pieces up to 8,
P5's up to 10 and P3's up to 9: about 80–90, so the grid rows sit at their cap and 12.3's first two cuts are the
margin. **Acceptance (P7):** every row's share within its cap. Whole frames are reported beside Japan's matching
frames, measured in the same run (P7 adds Japan's views to the plan, so the machine and the build are the same); a whole
frame more than 5 % worse than Japan's matching frame in draws, or 10 % in triangles, goes to the lead with the share
that caused it.

### 12.2 By preset

**Adopted:** ATMOSPHERE 11 and GAMEPLAY 9's preset table, with this file's changes: headlamps 8 / 14 / 14 / 20; snow
on Low only for Yak Bends Drift (400 flakes, 1 draw); incense smoke, yak breath and the distant avalanche not built
(Tier 2); prayer wheels static on every preset; the Low massif 2,283 triangles, Medium 4,845, High and Ultra 9,517.
The caps are Everest's share (12.1); the engine's base comes on top.

| Preset | Everest's share: cap | Estimate, worst view | What changes |
|---|---|---|---|
| Low | ≤ 60 draws, ≤ 150 k | ≈ 45–55 | scatter 0.45 to 380 m; zones' LOD0 to 250 m, hidden past 1 km; flags within 400 m of a route, one string in two; yaks 12, pinnacles 20, icefall seracs 30; stalactites 250, stalagmites 60, no light shafts; deck 1 octave; plume 16 × 4; no mist or spindrift; points are headlamps only |
| Medium | ≤ 90, ≤ 250 k (60, 150 k in the cave) | ≈ 75–90 | section 12.1 |
| High | ≤ 120, ≤ 400 k | ≈ 100–115 | scatter 1.0 to 850 m; zones' LOD0 to 500 m; yaks 24 + 6; stalactites 900; snow 3,000; spindrift 18 / 60; points 720; the High massif |
| Ultra | ≤ 150, ≤ 550 k | ≈ 125–145 | scatter 1.25 to 1,100 m; zones' LOD0 to 700 m; yaks 30 + 6; icefall seracs 80; stalactites 1,200, stalagmites 160; 6 light shafts; snow 4,500; spindrift 24 / 80; points 1,126 |

### 12.3 The cut list (in this order, Medium first)

1. `rhodo` out of the far half of the pasture (−3 draws).
2. `juniper` merged into `tussock` cells north of the gompa (−4).
3. Light shafts off on Medium (−1).
4. Mist banks off on Medium (−1).
5. Birds off on Medium (−1).
6. Zones' LOD1 hidden past 1 km on Medium, as on Low (−1 to −3).
7. Flags: Low's thinning on Medium (no draw saved; about −3 k triangles).
8. The plume as one ribbon, glints off (triangles only).
9. The Low massif on Medium (−2.5 k triangles).

Apply them when a view's share (12.1) is over its cap, not for the whole frame. The engine's shared presets
(scatter density, shadow maps) are never changed for Everest.

### 12.4 What the sources asked for and this file doesn't build

- **Engine changes left to Tier 2** (section 15): E1 the `'massif'` backdrop kind and `Land.viewHeight`; E2 the moon's
  colour; E4 the env-scene copy (reflections of the massif); E6 the bloom threshold; E7 `WeatherKey.snow` and `wind`;
  E8 valley shade; E9 the terrain shader's snow sheen, glints, cloud skirt and alpenglow; E10 scenery gloss; E11 the
  star density and Milky Way; E12 the `'himal'` gate dress; E13 no shadow pass while the sun is off; E15 the road's snow
  dust and verge, `fogBase`, the Belt of Venus and wind-directed sway.
- **Effects:** the distant avalanche, incense smoke, yaks' breath, road lamp pools (`lampZones`).
- **Sound:** every synth layer and one-off sound, and the baked streams (section 10).
- **Data:** a `TunnelDef`, new barrier kinds, the sixth event (LAYOUT's time attack, now the time trial), the lodge
  names, a 30-headlamp chain, monks among the spectators.

## 13. Originality and respect

**Adopted:** LANDMARKS 14's table and rules, LANDMARKS 4.11 (the massif's shapes and names are ours) and 9.5 (a generic
ice cave), with three tightenings:
- **No lettering anywhere** (BUILD-BRIEF): the lodge boards carry plain motifs, not names (section 3.3), and no sign
  carries anything but the engine's own START, FINISH and gate words. No script, pseudo-script, mantra, numeral or
  inscription on any atlas cell, flag, mani stone, wheel or board; the atlas test's mock context throws on `fillText`
  and `strokeText`.
- **No monks among the spectators.** LANDMARKS 7.4 and LAYOUT dressed some crowd figures as monks in maroon robes. A
  car race is not something to put monks in the stands of: the crowds are trekkers, climbers, porters and villagers
  (R5's dress), and the gompa's courtyard has butter lamps and flags, but no figures.
- **Words:** blurbs and radio never mention the gompa, monks or religion (GAMEPLAY 10); the city's credits line names
  "monastery" only as a building generated from data.

The rest, restated for every builder:
- No swastika (including the yungdrung), deity image, statue, mural, mantra text or script, anywhere. Carved and painted
  marks are lotus, wheel and geometric shapes; the flags' windhorse is our own drawing.
- Sacred structures (the gompa, chortens, mani walls, prayer wheels, darchors) are never breakable, never ramps, never
  on the racing line or under a glide band, and stand on the driver's right of every route within 60 m (section 8.3's
  test).
- Flags never hang over the road except on the two gantries.
- No real monastery, stupa, expedition, company, logo, memorial, person's name or national flag; the helipad's H is
  generic.
- The massif is our own functions and noise, not traced; the cave copies no real cave, film set or game.

## 14. Conflicts settled, and open questions

### 14.1 Where the four documents disagree

| # | Question | The sources | Decision | Where |
|---|---|---|---|---|
| D1 | Ramps | LAYOUT: the Moraine Kicker on both routes, the Serac at s 1540, its own sizes and launch speeds. GAMEPLAY: Moraine on the sprint only, Serac at 1484, a new Snout Kicker on the circuit at 600 (both old spots fail "brake in the air") | GAMEPLAY, with the Snout's lip at **596** so sampling can't push it past the first race's 600 m; the contract's `RAMP` sizes | 5.2, 5.3 |
| D2 | Rings | LAYOUT: a hand-placed Kicker Ring. LANDMARKS: rings in the five flag colours. GAMEPLAY: the contract's `RingSite`s at t 0.5 | GAMEPLAY's five rings; the flag colours are R2 | 5.3, 8.2 |
| D3 | The Serac Kicker's dress | LANDMARKS at s 1540, heading 338. GAMEPLAY at 1484, heading 345 | 1484, 345 | 8.2 |
| D4 | The Snout Hairpin chorten | LAYOUT and LANDMARKS at (147.5, −1374), 21.6 m left of the sprint. GAMEPLAY: move it, or make it a plain cairn | moved to (215, −1374), right of both routes | 8.2 |
| D5 | The career | LAYOUT: six events, including a Blue Cathedral time attack, and the headline's id `everest-windhorse`. GAMEPLAY: five events, the time trials from the contract, the headline `everest-ascent` | GAMEPLAY; the noon look waits for F1 | 11 |
| D6 | The sun's yaw | LAYOUT: 0 for Windhorse Ascent and Starlight Ascent. ATMOSPHERE: +0.31 and −1.53 (the Sky Gate's western window; the moon behind the driver) | ATMOSPHERE's −1.53 for Starlight; Windhorse Ascent moved to 15.4 → 16.4 h with yaw 0 (critic, 6.10) | 7.2, 11.1 |
| D7 | The Sky Ledge and the arête | LAYOUT: barrier `none` from 3656 (open drops). GAMEPLAY: open from 3760, a snow wall at 3698–3760, a visible right wall from 3846, `openEdges` and a fall rule (F2) | visible `stone` walls on both sides of 3656–4232 until F2; then GAMEPLAY's edges | 5.4 |
| D8 | The headlamp chain | LANDMARKS 30. ATMOSPHERE 8 / 14 / 14 / 20 by preset | ATMOSPHERE | 7.8 |
| D9 | Snow's colour | LANDMARKS `#eef2f6`. ATMOSPHERE `#dfe6ec` (ground) and `#e2e8ee` (snowrock) | `#dfe6ec` everywhere: brighter snow blooms at noon without E6 | 3.1 |
| D10 | The plume's root | ATMOSPHERE at the summit. LANDMARKS 4.8: just under it, so the point stays clean | (−60, 1185, −6000) | 7.4 |
| D11 | Crowds | LANDMARKS 7.4: stands at seven sites. GAMEPLAY 4: automatic crowds at the start, finish, gates and ramps, plus two new groups (Snout, Serac) | GAMEPLAY's sites; LANDMARKS' stands under them, plus stands for the two new groups (P5); the Serac group is listed on both routes | 5.3, 8.1 |
| D12 | Spectators' dress | LAYOUT, LANDMARKS and GAMEPLAY: monks in maroon robes at the start | no monks: trekkers, climbers, porters and villagers (R5) | 13 |
| D13 | Checkpoints | LAYOUT's spacing. GAMEPLAY: count ramp flights as shortcuts and merge near-duplicates (R1) | the measured lists at spacing 350 and 360, which already avoid both; R1 isn't needed | 5.4 |

### 14.2 Where a source disagrees with the built framework or the contract

| # | Source says | The built code | Decision | Where |
|---|---|---|---|---|
| D14 | LAYOUT: the Stairs at 12.1 % | the shared test caps grades at 10 % | the re-profile: 9.77 % at most; every height quoted from s 2290 on is void | 5.1 |
| D15 | LANDMARKS and ATMOSPHERE: a `'massif'` backdrop kind | `BackdropDef` is `'volcano'` only | a city extra drawn the volcano's way; E1 is Tier 2 | 7.3 |
| D16 | LAYOUT and LANDMARKS: a `TunnelDef` with `light` and `hideOutside` | no tunnel type | a carved trench (E5, or the default trench), a lid and a shell; the light by E3; Everest hides its own extras, F4 the rest | 6 |
| D17 | ATMOSPHERE: `WeatherKey.snow` and `wind`; omitted fields are 0 | `WeatherKey` is `{ t, wet, rain, cloud, fog }`, all required; `weatherLabel` reads only rain and fog | snow keyed on `wet`; a constant wind base; five-field keys; Yak Bends' peak fog 0.2 for a "Low cloud" label | 3.5, 7.6, 11.2 |
| D18 | ATMOSPHERE: ground styles and a snow verge | `Land.ground(...)` paints every vertex | `paint.ts` paints ATMOSPHERE's rules, verge included | 4.2 |
| D19 | ATMOSPHERE and LANDMARKS: barrier kinds `snow` and `ice`; orange and black snow poles | existing kinds only; the engine's red and white poles | recoloured `stone` and `concrete`; the engine's poles | 5.4 |
| D20 | ATMOSPHERE: tarn `calm` 0.75 ("75 % still"), a deep colour, per-event calm | `calm` is a ripple scale, 0 a mirror; no deep colour | `calm` 0.06; `CityWater { '#2fa3b0', 0.25, 0.05 }` | 4.4 |
| D21 | ATMOSPHERE: the cloud deck fades from 2.5 to 11 km | the far plane is nearer on Medium | the fade runs from 0.5 to 0.95 of the far plane | 7.5 |
| D22 | LANDMARKS: its own timber gantry, board at 8.5 m | the engine builds gantries at 5.8 m | the engine's gantry, E14 `clear` 8.5, a flag string on the beam | 8.2 |
| D23 | LANDMARKS and ATMOSPHERE: lamp posts as wants on `lampZones` | no `lampZones`; a want searches round a point | fixed props computed from the track | 8.5 |
| D24 | LANDMARKS and ATMOSPHERE: named lodge boards | BUILD-BRIEF: no lettering | motifs only | 3.3 |
| D25 | LANDMARKS: the Sky Gate arch 30 × 23 m at (172.7, −2877.9) | the contract's glide band is 8.6 m each side | 34 × 25 m at (170.7, −2877.6), jambs 13.8 and 20.2 m from the glide line | 6.8 |
| D26 | LANDMARKS: kicker banner poles at ±10.5 m | check-world wants 4 m beyond the corridor edge (9.6 m) | ±14 m | 8.2 |
| D27 | LANDMARKS: the `'himal'` gate dress, the sign hung from the arch | the engine draws gates | the engine's gate; the dress is E12, Tier 2 | 6.8, 8.2 |
| D28 | ATMOSPHERE: beds `{ surf, wind }` and places by road s | `{ water, trees }` and one place per route | `ev_wind` and `ev_camp`, `trees` 1, the circuit's `water` 0.06 | 10 |
| D29 | GAMEPLAY: a `gateAhead` radio line | no such trigger | the line moves to `wingFull`, reworded; after the gameplay merge it is `gateAhead_everest-windhorse` again, without "Wing is full." | 11.5 |
| D30 | GAMEPLAY: race targets from the pilot's time | `scripts/time-events.ts` prints `[0, 0, 0, 0.98 P]` for races and `[1.25, 1.125, 1.04, 0.97] × P` for sunset events | as the script prints | 11.3 |

### 14.3 Open questions for the lead (defaults used)

1. **Engine changes.** Everest makes E3, E5, E14 and E16 itself (section 2.3), each inert for other cities and each
   with a fallback. If the lead prefers to own any of them, the fallbacks keep Everest buildable. *Default: Everest
   makes them.*
2. **F1–F4, R1–R5 and C1–C7.** Without C1 and C2, rivals ahead of the player rarely fly and the player wins Everest's
   races by 11–15 %; without F2 the ledge and arête keep walls. *Default: build without them; P7 reports.*
3. **No monks among the spectators** (D12). *Default: none.*
4. **The sprint's length.** Its 4,244 m race is longer than the recipe's 2.2–3.7 km; with its gates it races in
   110–126 s, like Greywater. *Default: keep it.*
5. **D class at the top tier.** Once rivals fly, Everest may be unwinnable in D class (GAMEPLAY 7.6). *Default: P7
   reports the D-class runs; B3 has no per-class term to tune.*
6. **Rewards and the cup bonus** copy Japan's scale. *Default: as Japan's until the tour's economy owner sets them.*
7. **The drift targets** are placeholders until P7's calibration (11.3). *Default: P7 sets them.*
8. **The grid cap** (critic). Six cars cost 120–135 draws, so a grid frame is about 200 draws before any city adds
   anything; Japan's measures 341. The brief's "≤ about 200 draws at the grid with a full field" can't be met by any
   city. *Default: Everest holds to its share caps (12.1) and reports whole frames beside Japan's; the lead decides
   whether to cut car draws (merging each car's parts by material and instancing the wheels across cars might save
   50–60 at the grid) or restate the cap.*
9. **The headline's hour and Base Camp Dawn's laps** (critic, 6.10 and 11.1). *Default: the ascent at 15.4 → 16.4 h in
   the cobalt look, the gold and alpenglow in Last Light; Base Camp Dawn two laps.*

## 15. BUILD PACKAGES

Seven packages build Tier 1 (everything above). Each runs in its own git worktree, `../wt-p<n>` on branch
`work/everest-p<n>` with `node_modules` linked in (BUILD-BRIEF §5), branched from `claude/city-everest` **after** P1's
skeleton commit and P4's look-core API commit are merged there (P1 and P4 branch earlier, to make those commits;
section 16).

**Rules for every package:**
- Edit only the files section 2.1 gives you, plus:
  - your own `describe` block in `tests/cities/everest.test.ts`;
  - your own sections in `docs/cities/everest/ENGINE-CHANGES.md` and `DECISIONS.md`;
  - your own plan `docs/cities/everest/plans/p<n>.json`.
- Never change another package's exported names or signatures. If you need a change, write it in your `DECISIONS.md`
  section and tell the integrator.
- No per-frame allocations, no lettering, no sound. All screenshots come from `node scripts/measure.mjs --dist dist
  --out <scratch dir> --plan docs/cities/everest/plans/p<n>.json` (muted headless Chromium), and at most two browsers
  run at once across the city.
- Every extra outside the cave sets `object.visible = !CAVE_VIEW.hideOutside` in its `update` (section 6.7). Until P2
  merges, the flag stays `false`. The massif, the plume and the deck also take their haze and light from
  `CAVE_VIEW.outside` while it is `valid`.
- Before handing back, run `npm run typecheck`, `npx vitest run` and `npm run check:world`, and look at your shots.

### P1. Spine: land, routes, events and sound (makes M1) · 0.3 agent-day (ports `city/` as it is); the skeleton within 1 hour

- **Builds:**
  - the skeleton (2.1);
  - the land (4.1), the tarn's data (4.4), the routes and their gameplay data (5), `CARVE_ZONES` (6.2);
  - the sky keys and the wind (7.1, 3.5), sound (10), and events, targets and radio (11.1–11.5).
- **Files:**
  - city data: `index.ts`, `places.ts`, `turtle.ts`, `plan.ts`, `profile.ts`, `shape.ts`, `terrain.ts`, `massif.ts`,
    `land.ts`, `routes.ts`, `events.ts`, `radio.ts`, `sky.ts`, `audio.ts`;
  - skeletons: `paint.ts` (a stub painting each biome's base colour), `kit.ts`, `art.ts` (dispatching to every
    `xxxExtras`, the cave's first), and every other file of 2.1 as a stub with its final exports (`tunnel.ts` with
    `CAVE_VIEW = { hideOutside: false, outside: { valid: false, r: 0, g: 0, b: 0, fogDensity: 0, sunIntensity: 0 } }`);
  - the two registry lines (`src/cities/index.ts`, `src/cities/art.ts`);
  - the test file with its seven blocks, and the docs skeletons (2.1).
- **Engine:** E5 in `src/world/track.ts` (2.3), with its `ENGINE-CHANGES.md` section.
- **Exports others rely on:**
  - land: `EVEREST_LAND`, `groundHeight(x, z)`, `floorY(x, z)`, `biomeAt(x, z)`, `glacierAt(x, z)`, `massifH(x, z)`,
    `viewHeight(x, z)`;
  - routes: `STAIRS_FROM`, `SPRINT_PROFILE`, `sprintY(s)`, `ROUTES`, `ROUTE_ORDER`, `inTunnelFootprint(x, z)`;
  - every constant in `places.ts`;
  - sky and sound: `SKY_KEYS`, `LAMP`, `ALPENGLOW`, `CAVE_LIGHT`, `WIND_BASE`, `gust(t)`;
  - career: `EVENTS`, `CHAMPIONSHIPS`, `RADIO`, the weather constants;
  - `CHECK_KINDS` (`kit.ts`: the union of every `kits/*.ts`'s `*_KINDS`) and `INSTANCED_PROP_KINDS` (re-exported
    from `kits/furniture.ts`).
- **Depends on:** the lead's branch merged first, and the gameplay contract for `ramps`, `rings` and `crowds`. Without
  the contract, P1 leaves those three lines out and records that in `DECISIONS.md`.
- **Acceptance:**
  - Block `'P1 ground, routes and events'`:
    - every row of 5.5;
    - the five events of 11.1, in time order, with 5 rivals in each race and none in the solo events;
    - every rival used at least twice, and all four voiced rivals in `everest-starlight`;
    - `deadline === sweep.to` for Last Light;
    - the weather labels of 11.2, and every weather key with five fields and `rain` 0;
    - the cup's id, `firstEvent` and bonus;
    - the radio keys valid for the shared test;
    - `audio.places` covers both routes.
  - `tests/cities.test.ts` passes with Everest registered.
  - `check:world` passes with the stub kit.
  - **M1:** both `?test&quality=medium&maxdt=0.5&autopilot=1&event=everest-basecamp-dawn` and `&event=everest-ascent`
    reach racing within 15 s, and the autopilot finishes both. The sprint drives through the trench and lands the Sky
    Gate with E5 or the default trench.
  - **Shots** (`plans/p1.json`): both grids on Medium, and the Stairs from photo spot 10 at `hour` 17.5 (the camera
    0.5–4 m above the re-profiled ground).
  - `npx tsx scripts/map.ts` for both routes, checked by eye against LAYOUT's maps.

### P2. The cave and the Sky Gate · 0.45 agent-day (the riskiest; ports `lm/cave.ts`)

- **Builds:** section 6: the shell, the lid and its faces, the formations, the cave light, hiding the outside, the arch,
  the glow and the bands; and the portal's timber frame and flag strings into the `stairs` zone (LANDMARKS 9.1). The
  portal's lamp shelves and 6.6's snow drifts are Tier 2.
- **Files:** `tunnel.ts`, `kits/cave.ts`, `art/cave.ts`, `art/light.ts`, and the one `light` line in `art.ts`.
- **Engine:** E3 in `src/game/world.ts` and `src/cities/artTypes.ts` (2.3), with its `ENGINE-CHANGES.md` section.
- **Exports:**
  - `section(s)`, `shellHalfWidth(s)`, `shellHeight(s)`, `caveDepth(x, y, z)`, `tunnelBands(track)`;
  - `caveFixed(track)` (the arch's check-only prop) and `CAVE_KINDS`;
  - `CAVE_VIEW` (6.7), written only by the cave extra;
  - `caveExtras(track, ctx)`, `caveLight(atm, camera, track)`.
- **Depends on:**
  - P1's skeleton (`TUNNEL`, `CARVE_ZONES`, `ARCH`, `inTunnelFootprint`);
  - P4's API (`Kit`, `zone('cave')`, `zone('stairs')`, `M_ICE`, `M_GLOW`, `EV.uCaveGlow`);
  - E5 from P1 for the full-size cathedral. Until it merges, build and test against the default trench (6.3).
- **Acceptance:**
  - Block `'P2 cave and Sky Gate'`: the tests of 6.9 (the clamp, the formation rules, `caveDepth > 0` on the road for
    s 3260–3655, no sprint TV camera outside the shell in s 3254–3660, E3 inert, and the reveal test).
  - `check:world` passes with the arch.
  - Budget: at most 7 draws and 25 k triangles on Medium for the cave's pieces, and Everest's share at most 60 draws
    and 150 k with the camera in the Cathedral S (12.1).
  - **Shots** (`plans/p2.json`), the four of 6.9:
    - the portal approach, `everest-last-light` s 3200;
    - the Cathedral S at noon, photo spot 12 with `hour` 12.3;
    - the reveal strip: `everest-ascent` at s 3560, 3630 and 3656, and `everest-last-light` at s 3630;
    - the far rim, photo spot 13 with `hour` 18.4.
    Check that the summit shows through the arch, untinted, and that it never vanishes while the arch is in view.

### P3. Massif, sky and weather · 0.3 agent-day (ports `lm/hero.ts` and `lm/massifMesh.ts`)

- **Builds:**
  - the massif, the plume and the cloud deck (7.3–7.5);
  - snow, spindrift and mist (7.6), the wind uniforms (3.5);
  - the postcard (7.7), and the points' ice crystals and headlamps (7.8; glints, drips and birds are Tier 2).
- **Files:** `art/massif.ts`, `art/sky.ts`, `art/weather.ts`, `art/points.ts`, `art/postcard.ts`.
- **Exports:** `massifExtras(track, ctx)`, `skyExtras(track, ctx)` (the plume, the deck and the mist),
  `weatherExtras(track, ctx)` (snow, spindrift, the wind uniforms), `pointsExtras(track, ctx)`,
  `postcard(theme, scene)`.
- **Depends on:**
  - P1 (`massif.ts`, `viewHeight`, `sky.ts`, `CLOUD_Y`, `inTunnelFootprint`);
  - P4's API (`EV`, `M_GLOW`).
- **Acceptance:**
  - Block `'P3 massif, sky and weather'`:
    - massif triangles 2,283 / 4,845 / 9,517 ± 5 %, and its Medium build time logged (target under 75 ms);
    - the sightlines of 7.3 by `viewHeight`: the grid 10.3° up with 329–331 m in view, the cave mouth 846–849 m, the
      Roof Col 859–883 m;
    - the deck at y 60 with its far fade at 0.5–0.95 of the far plane;
    - the massif, the plume and the deck read `CAVE_VIEW.outside` whenever it is `valid` (6.7);
    - `snow` 0 at `wet` 0, about 0.38 at 0.15 and 0.56 at 0.3, and `EV.uSnowCover` following it;
    - no flakes with the camera inside the cave;
    - the headlamp counts by preset;
    - the postcard drawing on a mock context whose `fillText` throws.
  - Budget: at most 9 draws for P3's pieces in any view, and the massif within its triangle counts.
  - **Shots** (`plans/p3.json`):
    - the Windhorse Ascent grid at 15.4 h (summit, plume and deck under the cobalt sky);
    - Yak Bends Drift at s 1700, `hour` 15.2 (peak snow);
    - Starlight Ascent at s 2600 (stars, headlamps);
    - Last Light at `hour` 19.1 from the finish line, where 11.3's sun test stands: `cam` at (127.7, 301.6, −3281.4)
      looking at (77.7, 301.6, −3281.4), due west (the disc on the cloud sea). Photo spot 14 looks at the arête from
      below it, so the sun is behind the ridge there.

### P4. Look core, sacred sites and the village · 0.35 agent-day (ports `lm/kits.ts` and `lm/helpers.ts`); the API within 1 hour of the skeleton

- **Builds:**
  - the palette, materials, atlases, kits, zones and LOD (3.1–3.4);
  - the gompa, compound wall, colonnade and wheels (static), the village and lodges, the start stands and the
    courtyard darchor (LANDMARKS 5; the kani gate is Tier 2);
  - the White Chorten, all chortens, mani walls and flag strings (LANDMARKS 6);
  - the col's darchor (LANDMARKS 10.4) and the Mani Sweep walls (LANDMARKS 11); the rift-head chorten (10.3) is
    Tier 2;
  - the night lights of these (8.6), the sacred test (8.3), the gantry clearance and its flag string (section 8.2,
    change 9).
- **Files:** `art/core.ts`, `art/atlas.ts`, `art/materials.ts`, `art/flags.ts`, `art/sacred.ts`, `art/village.ts`,
  `kits/sacred.ts`, `kits/village.ts`, and the one `gantry` line in `kit.ts`.
- **Engine:** E14 in `src/world/gantry.ts` and `src/cities/types.ts`, with its `ENGINE-CHANGES.md` section.
- **The API commit** comes first, within an hour of P1's skeleton: `core.ts` (`Kit`, `ZoneId`, `zone`,
  `addFlagString`, `addInstances`, `buildAll`), `materials.ts` (`EV`, the four materials) and `atlas.ts`'s cell map,
  with their final signatures and working minimal bodies. P2, P3 and P5 build on it.
- **Exports:** the 3.4 API; `EV`; `M_HIMAL`, `M_CLOTH`, `M_ICE`, `M_GLOW`; `atlasCell(row, col)`; `sacredFixed(track)`,
  `villageFixed(track)`, `SACRED_KINDS`, `VILLAGE_KINDS`; `sacredExtras(track, ctx)`, `villageExtras(track, ctx)`.
- **Depends on:** P1's skeleton (`LM`, `LODGE_SPOTS`, the routes for the sacred test).
- **Acceptance:**
  - Block `'P4 look core and sacred sites'`:
    - the atlas painters run on a mock context whose `fillText` and `strokeText` throw, in under 30 ms;
    - the sacred test of 8.3;
    - no flag string crosses the corridor except on the gantries;
    - the LOD distances by preset (LANDMARKS 3.1), and about 3,300 flags on Medium;
    - `EV` is one object whose `.value`s are written in place;
    - E14 inert: every other city's gantry clearance is 5.8.
  - `check:world` passes for every P4 prop.
  - Budget: at most 8 draws for P4's pieces at the grid.
  - **Shots** (`plans/p4.json`):
    - the front-row grid of Windhorse Ascent (the summit under the 8.5 m board);
    - photo spot 1 (the White Chorten);
    - Starlight Ascent at the grid, `hour` 21.5 (the colonnade's butter lamps on the right).

### P5. Camp, ice and furniture · 0.3 agent-day (ports `lm/kits.ts`)

- **Builds:**
  - yaks, cairns, base camp's 80 tents and platforms, the puja mast and its flags, barrels, rails, banners and the
    kicker dress (LANDMARKS 7, with section 8.2's changes 4–6); the black tent and corral, the mess domes, the puja
    altar and the helipad are Tier 2;
  - the snout and its portal, the Serac and Snout kicker dress, the Pinnacle Slalom, the crevasse platform, the ladder
    bridge, the icefall, the Stairs' cairns and hairpin flags (LANDMARKS 8);
  - the Sky Gate balcony, the Rift Bridge and flag lines, and the finish floods (LANDMARKS 10.1, 10.2, 10.4); the
    col's platforms are Tier 2;
  - the Tarn stand and cairns (LANDMARKS 11), the stands for the Snout and Serac crowd groups, and lamp posts (8.5);
  - their night lights (8.6) and instanced kits (8.7).
- **Files:** `kits/camp.ts`, `kits/ice.ts`, `kits/furniture.ts`, `art/camp.ts`, `art/ice.ts`, `art/furniture.ts`.
- **Exports:**
  - `campFixed(track)`, `iceFixed(track)`, `furnitureFixed(track)` (with `lampPosts(track)`, section 8.5), and
    `CAMP_KINDS`, `ICE_KINDS`, `FURNITURE_KINDS` (check-only) and `INSTANCED_PROP_KINDS` (drawn by `buildProps`);
  - `buildFurnitureProps(items, shadows)`: lamp posts, cairns and banner poles, one `InstancedMesh` each. A cairn or
    pole merged into a zone (the kickers' dress) has a check-only kind, so nothing is drawn twice;
  - `campExtras(track, ctx)`, `iceExtras(track, ctx)`, `furnitureExtras(track, ctx)`.
- **Depends on:**
  - P1 (`LM`, `CAMP_RECT`, `BALCONY`, `RIFT_BRIDGE`, `RAMPS`, `CROWD_GROUPS`, the routes);
  - P4's API (zones `yak`, `camp`, `glacier`, `west`, `stairs`, `north`, `addInstances`, `addFlagString`, `M_HIMAL`,
    `M_ICE`).
- **Acceptance:**
  - Block `'P5 camp, ice and furniture'`:
    - lamp posts follow 8.5's zones, spacings and sides, skip the glide and flight spans, and number 55–75;
    - 60 dome tents and 20 A-frames inside `CAMP_RECT`, and 40 barrels;
    - each crowd group has its stand within 15 m;
    - the instanced counts by preset (8.7).
  - `check:world` passes for every P5 prop: kicker poles at ±14 m, the balcony 5.1 m from the corridor, nothing under a
    glide band.
  - Budget: at most 10 draws for P5's pieces in any view.
  - **Shots** (`plans/p5.json`):
    - Base Camp Dawn at the start (photo spot 4);
    - the Double Kicker from the rail (photo spot 5, `everest-ascent` s 1300);
    - the Rift Bridge from the glide (s 3700);
    - the Pinnacle Slalom (s 1600).

### P6. Nature, ground paint and water · 0.15 agent-day (ports `atmo/scatter.ts`)

- **Builds:** ground paint (4.2, 4.3), the ice sheet (4.4), and scatter (9). The meltwater strip is Tier 2.
- **Files:** `paint.ts`, `scenery.ts`, `art/scenery.ts`, `art/water.ts`.
- **Engine:** E16 in `src/world/sceneryLayout.ts` and `src/cities/types.ts`, with its `ENGINE-CHANGES.md` section.
- **Exports:** `paintGround(x, z, h, ny, roadDist, out)`, `SCENERY` (the `SceneryKit`), `sceneryGeometry(kind, lod)`,
  `sceneryColour(kind, t, out)`, `waterExtras(track, ctx)`.
- **Depends on:** P1 (`EVEREST_LAND`, `groundHeight`, `biomeAt`, `inTunnelFootprint`, `CAMP_RECT`, `TARN`).
- **Acceptance:**
  - Block `'P6 nature and water'`:
    - the counts and rules of 9.3;
    - the four sample points of 4.2's test (the silt ring, the verge at y 260, the cave floor at s 3480, the ledge at
      y 320), and each biome's base;
    - the ice sheet inside the bowl ellipse at y 112.04.
  - `check:world` passes.
  - E16 inert, as 9.3 says.
  - **Shots** (`plans/p6.json`): the three of 9.3.

### P7. Assembly, targets and proof (makes M2's measure and M3) · 0.15 agent-day

- **Builds:**
  - `index.ts`, `kit.ts` and `art.ts` in their final form;
  - the targets (11.3) and any extra radio lines (11.5);
  - the fields of 5.6, as each type lands;
  - the docs: `DECISIONS.md` and `ENGINE-CHANGES.md` finished, and `CHANGELOG-ENTRY.md` (`TRAILER.md`, `points.txt`
    and `plans/photo.json` are Tier 2);
  - `plans/m3.json`: the rows of 12.1, the grid on Low, High and Ultra, and Japan's matching views, run on `dist` and
    on `dist-bare` for every share (12.1);
  - the 8 committed shots in `docs/cities/everest/shots/`:
    - the Base Camp Dawn grid;
    - the Double Kicker;
    - the Cathedral S;
    - the Sky Gate glide;
    - the Roof Col finish;
    - Yak Bends Drift;
    - Starlight on the Stairs;
    - Last Light at the deadline.
- **Runs:**
  - `scripts/time-events.ts`, and `scripts/tt-targets.ts` if the gameplay merge brings it (11.4);
  - the headless checks of 11.8 (they report, they don't block);
  - `npm run build` (the size checks), `node scripts/playtest.mjs --quick` and `scripts/measure.mjs`.
- **Depends on:** every other package merged.
- **Acceptance:**
  - Block `'P7 assembly'`:
    - Last Light's sun test (11.3);
    - the targets' shapes (races `[0, 0, 0, t]`; Last Light's four times falling; the drift's four scores rising);
    - no file under `src/cities/everest/` contains `fillText` or `strokeText`;
    - `CHECK_KINDS` and `INSTANCED_PROP_KINDS` are disjoint, and every fixed prop's kind is in one of them.
  - All checks of BUILD-BRIEF §6 pass.
  - Every row of 12.1 has its share within its cap, and the grid's share on Low, High and Ultra is within 12.2's caps;
    whole frames are reported beside Japan's (12.1).
  - Drive reaches racing within 15 s.
  - The M3 report (BUILD-BRIEF §7) goes to the lead.

**Total:** about 2.0 agent-days (0.3 + 0.45 + 0.3 + 0.35 + 0.3 + 0.15 + 0.15), run as three workflows of two agents
(section 16); the critical path (P1's skeleton, P4's API, P2, P7) is about 0.75 agent-days. The first estimate was
3.25: the critic cut it by porting the prototypes as they are and moving the decoration listed under Tier 2 out of
Tier 1.

**Tier 2** (only after M3 passes, each its own small package, all engine changes needing the lead's yes):
- engine changes E1, E2, E4, E6–E13 and E15 (section 12.4);
- once their types land: F1–F4 data (the `ttSweep`, `openEdges`, tarn water and hide-outside lines);
- R2's flag-coloured rings and R5's crowd dress;
- the synth sound layers and the baked streams;
- the distant avalanche, incense smoke, yaks' breath and the road's snow dust;
- the critic's cuts: the glints, drips and birds (7.8); the kani gate and the rift-head chorten (P4); the black tent
  and corral, the mess domes, the puja altar, the helipad and the col's platforms (P5); the portal's lamp shelves and
  the cave's snow drifts (P2); the meltwater strip (P6); `TRAILER.md`, `points.txt` and the photo plan (P7).

## 16. Integration order

The integrating session owns `claude/city-everest`: it merges, runs the checks after every merge, and sends the
reports (BUILD-BRIEF §7). It never edits a package's files to fix a merge; the owning package does, in its worktree.

**Step 0, the base (before any agent starts).**
- Merge the lead's base (`git fetch origin claude/cool-knuth-tk6bhd && git merge --no-edit FETCH_HEAD`), run `npm ci`,
  and see `npm run typecheck`, `npx vitest run` and `npm run check:world` pass.
- Check whether the gameplay contract is in (`RouteDef.ramps`, `rings`, `crowds`; `GLIDE_HALF_WIDTH` 8.6). If not, P1
  builds without those lines, as its "Depends on" says.

**Step 1, the skeleton (hour 0–1).** P1 alone. Its first commit (section 2.1's skeleton, the two registry lines, the
test file's blocks, the docs skeletons) is merged as soon as the three checks pass. P1 commits E5 next, on its own, and
that commit is merged at once too, so P2 can build the full-size cathedral.

**Step 2, the look-core API (hour 1–2).** P4 branches and makes its API commit (section 15, P4), merged at once. P1
carries on.

**Step 3, everything else in parallel (hour 2 on).** Three workflows of two agents each (a workflow runs at most two):

| Workflow | Agents | Why they pair |
|---|---|---|
| A | P2 and P3 | both build extras over the same views; P2 is the riskiest and gets the first browser slot |
| B | P4 (the rest) and P5 | P5 fills the zones P4's core manages |
| C | P1 (the rest) and P6 | P6 needs only P1's pure land, which the skeleton already holds |

**With more agents free** (the owner asked for many; decide before step 1): split P5 into **P5a camp** (`kits/camp.ts`,
`art/camp.ts`: yaks, tents, barrels, the crowd stands) and **P5b ice and furniture** (the other four files), which share
no file, and run P5b as a fourth workflow. P1's skeleton then has an eighth test block (`'P5b ice and furniture'`), an
eighth `DECISIONS.md` section and `plans/p5b.json`; P5's acceptance checks go to whichever half builds the item. That is
seven agents at once, then P7.

**Step 4, merges.** A package merges once the packages it depends on are merged and its checks pass in its worktree.
When several are ready, merge in this order: **P1, P6, P3, P4, P5, P2**, the riskiest last so a cave problem never
holds the others. After every merge, run `npm run typecheck`, `npx vitest run` and `npm run check:world` on
`claude/city-everest`. A merge that breaks them is reverted (`git revert -m 1`, never a rebase or force-push) and the
owning package fixes it and merges again. **P7** starts on the merged branch once the other six are in.

**Milestones and reports:**

| Milestone | When | Proof |
|---|---|---|
| M1, drivable | P1 merged | P1's acceptance: both events reach racing and the autopilot finishes; the M1 report |
| M2, the look | P2–P6 merged and P7's first `measure.mjs` run of `plans/m3.json` | every row's share within its cap (12.1), or 12.3's cuts applied; shots at the grid, the Sky Gate, mid-glide and the finish; the M2 report |
| M3, finished | P7 done, by 11 December (12 December at the latest) | every check of BUILD-BRIEF §6; the 8 shots committed; the M3 report |

Merge the lead's base again at the start of M2 and M3, and whenever the lead says it moved. Push
`claude/city-everest` at every milestone; open no pull request.

**Browsers** (two at once across every workflow). A package opens one only for its final shots, and P1 for the M1
drive. Slots go in finishing order, P2 first when it is waiting; from M2 on P7 holds both.

**Where merges could collide, and why they don't:**
- `art.ts` and `kit.ts`: P1's skeleton already dispatches to every builder and kit. The only other edits before P7 are
  P2's `light` line and P4's `gantry` line.
- `places.ts` and the registry lines: P1's alone. A package that needs a new shared constant asks for it (2.1).
- The test file, `DECISIONS.md` and `ENGINE-CHANGES.md`: each package edits only its own block or section, separated
  by placeholder lines, so no two hunks overlap.
- Engine files: each engine change is its own commit touching only its files (E3 `src/game/world.ts` and
  `src/cities/artTypes.ts`; E5 `src/world/track.ts`; E14 `src/world/gantry.ts`; E16 `src/world/sceneryLayout.ts`),
  so the lead can review, take or revert each alone. E14 and E16 both add one optional member to
  `src/cities/types.ts`, on different interfaces (`CityKit`, `SceneryKit`); if git still flags it, keep both.

**If something slips:**
- An engine change refused or late: its fallback (2.3) ships, and nothing else waits for it.
- A share over its cap on Medium (12.1): the owning package applies 12.3's cuts in order, and P7 measures again.
- P2 late or failing at M2: merge the cave with the default trench and without E3 (the fallbacks of 6.3 and 6.7); the
  rest of M2 doesn't wait.
- The gameplay contract late: P1 merges without `ramps`, `rings` and `crowds`; when the lead's base brings it, P7 adds
  them and re-runs 5.5's ramp and ring rows.
- The F, R and C requests (2.4): none blocks a milestone. P7 reports which are missing.

## 17. Critic's notes (8 December 2026)

An adversarial pass checked this file against the real engine (`/home/user/driftwing-gp`, read only) and the brief.
The numbers come from scripts in `critic/` that load the base's own `Track`, `placements.ts` and `Race` with the
repo's `tsx`: `check.ts` (`out-stats.txt`, `out-race-albatross.txt`, `out-race-puffin.txt`, `out-race-gannet.txt`)
and `arch.ts` (`out-arch.txt`). The file as it stood before this pass is `critic/CITY.before-critic.md`. Where this
section and an older line disagree, this section wins.

### 17.1 Checked and sound

- **Routes**, with the base's `Track` on `everestTerrain`'s heights: windhorse 4,308.0 m, steepest 9.77 % at s 2440,
  tightest radius 22.9 m; basecamp 2,117.1 m, 6.20 %, 26.1 m; checkpoints exactly 5.4's lists; gate spans 188.3,
  198.7 and 180.0 m with apexes 6.6, 8.5 and 7.1 m. The base's `validateRamps` and `validateRings` pass on both.
- **Races**, six cars with the base's `Race` and the autopilot: windhorse Albatross 109.6 s, Puffin 126.3 s, Gannet
  116.3 s; basecamp (two laps) 123.3, 137.0 and 130.3 s; no respawns, every gate flown. It drives with the current
  handling: slowest 46–63 km/h on the Stairs' hairpins, fastest about 233 km/h into the Double Kicker.
- **The sun** (`sweepHour` by progress, `sunDirection`): in Last Light it stands 1.4° up at bearing 268 when the car
  reaches the Sky Gate, so the summit is in full alpenglow; in the re-timed ascent, 35° up at bearing 230.
- **Engine fit:** E3's `light`, E5's `carveZones`, E14's `gantry` and E16's seventh `pick` argument are absent from the
  base, as 2.3 says; `seaLevel: null`, `WaterBody.calm`, `snowPoles`, `postcard?` and the `extras` contract are as 2.2
  says; `world.update` calls the sky and the extras before it sets the fog from `atm`, so E3's order works.
- **IP and respect:** no brand, logo, real car make, real monastery, person's name or national flag; real peaks appear
  only as inspirations under original names (the Wall, the West Spire, the Lantern); no lettering; strict sacred-site
  rules. Nothing to change.
- **Parallel packages:** file ownership is disjoint (2.1); the shared files take one line or one block per package;
  dependencies run P1's skeleton, then P4's API, then the rest (16).

### 17.2 What changed

1. **The budget** (1, 6.9, 12, 14.3 q8, 15, 16). "Common ≈ 86" was the retired coast's one-car frame minus its scenery,
   with terrain at 150 k. Japan's measured frames put the engine's base at about 95 draws and 450–500 k triangles with
   one car, and about 200 draws with six at the grid (Japan's grid: 341 and 1.07 M). No city can meet the 200-draw grid
   cap, so Everest now answers for its share (≤ 90 draws and 250 k on Medium, 60 and 150 k in the cave), measured as
   `dist` minus `dist-bare`, with whole frames reported beside Japan's.
2. **The reveal was fogged** (6.7–6.9). One weight kept the cave's teal fog (0.0055, total past about 400 m) until 18 m
   before the mouth, but the arch is in view from s 3500: the doorway, the far rim and the sky's horizon band would
   have been dark teal until the last half second. Now `kFog` clears by s 3560 and `kLight` (exposure, bloom, sun)
   fades from 30 m before to 15 m past the mouth, so the doorway blooms white and resolves; the massif, plume and deck
   read the outside's haze from `CAVE_VIEW.outside`; the additive glow cone fades round the camera instead of washing
   the summit cyan. A test and a four-shot strip pin it, and the Key fields are mapped to `Atmosphere`'s names.
3. **Too close to Japan** (1, 6.10, 7.2, 11). Japan's signature is a golden climb through a tunnel and a 199 m glide
   toward its mountain; Everest's was the same at the same hour, and its two windhorse events ran at back-to-back
   golden hours. Windhorse Ascent now runs 15.4 → 16.4 h, yaw 0, `COBALT`: the deep cobalt sky over white snow that only
   Everest has. Gold and alpenglow are Last Light's. 6.10 lists the Everest-only beats to keep.
4. **Base Camp Dawn is two laps** (11.1, 11.3): three made the city's first race about 3 minutes on one 2.1 km lap.
   Target placeholder 121.0 s.
5. **Scope 3.25 → about 2.0 agent-days** (1, 15). Packages port the prototypes as they are; the glints, drips, birds,
   kani gate, rift-head chorten, black tent and corral, mess domes, puja altar, helipad, col platforms, the portal's
   lamp shelves, the cave's snow drifts, the meltwater strip, the trailer, `points.txt` and the photo plan moved to
   Tier 2. Seven packages stay, still parallel.
6. **Engine and wording:** atlases and materials are made on first use, never at import, since `src/cities/art.ts`
   imports every city statically (3.3); the 10 % grade cap is the brief's, pinned in `tests/cities/everest.test.ts`,
   and `tests/cities.test.ts` doesn't check it (5.1); the base has no `ttEvent` or `scripts/tt-targets.ts` (11.4, P7);
   the Snout ring's centre is the base's `resolveRings` value (5.3).

### 17.3 Open risks

1. **The grid cap is the lead's call** (14.3 q8). Until it is restated, every city's grid fails it; Everest's estimated
   275–300 draws are under Japan's 341.
2. **The grid share sits at its cap** (about 80–90 of 90; scatter is about 63 of it). 12.3's first two cuts are the
   margin. If P1's M1 numbers come in higher, cut scatter before kits.
3. **The summit is small from the grid:** 10.3° up with only its top 329 m over a 7.3° foreground, about 3° tall (about
   55 px at 1080p). The plume (about 20° wide), the flags and the gompa carry the first read, and the big view is kept
   for the cave mouth on purpose. If the M1 grid shot doesn't read as Everest, the cheap lever is the grid camera or the
   title's `lookUp`, not the terrain.
4. **The cobalt afternoon hasn't been seen.** ATMOSPHERE wrote the 16.2 h key but never shot it as the hero look. P3's
   grid shot at 15.4 h and P2's reveal strip are the first look; if the doorway blooms too hard, lower the cave's
   `bloom` before touching the outside keys.
5. **The haze lifts inside the cathedral** from s 3480, so its last 170 m lose the teal fog. The emissive ice and the
   cave light keep it turquoise; check the strip.
6. **Rivals rarely fly** until C1 and C2 land (2.4): the player wins Everest's races by 11–15 %, and on the windhorse
   the two gates save about 186 m and 211 m of road.
7. **The share needs a dev switch** in Everest's `art.ts` and `scenery.ts`. It must stay inert; P7 checks that a build
   without `VITE_EVEREST_BARE` draws the same frame.
8. **Shared engine files:** E3, E5, E14 and E16 touch `world.ts`, `track.ts`, `gantry.ts`, `sceneryLayout.ts` and
   `types.ts`, which other cities may change too. Each is its own commit; name them in the M1 report.
9. **Not checked:** frame time on real integrated graphics (only draw and triangle counts), the fill cost of the deck,
   plume, mist and glow at 1080p, the atlases' paint time in a browser, and the prototypes inside the engine (`lm/` and
   `atmo/` have never run in the game).
10. **Browser time** is the bottleneck: software rendering runs at about a frame a second, two browsers serve the whole
    city, and P7 now runs the m3 plan on two builds plus Japan's views.
