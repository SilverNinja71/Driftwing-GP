# New York: the buildable design (CITY.md)

The one document the New York builders follow. It merges `LAYOUT.md`, `LANDMARKS.md`, `ATMOSPHERE.md` and
`GAMEPLAY.md` (all in this folder) and fits them to three things:
- the framework as it is actually built on the base branch `claude/cool-knuth-tk6bhd` (bfd6dae, 8 December: the coast retired, Japan the only city; f62b5c6 after it adds only design docs):
  `src/cities/types.ts`, `artTypes.ts`, `src/world/track.ts`, `roadMesh.ts`, `sceneryLayout.ts` and
  `scripts/check-world.ts`;
- the gameplay contract: `src/world/placements.ts` and `docs/GAMEPLAY.md`
  section 11 (in the repo: `docs/GAMEPLAY.md`);
- the build brief, `/tmp/claude-0/s/739445758018/scratchpad/handoff/BUILD-BRIEF.md` (in the repo:
  `docs/cities/BUILD-BRIEF.md`).

It ends with seven build packages (section 15) and their integration order (section 16).

**Critic's pass (8 December 2026).** An adversarial review rebuilt both routes with the real engine (`Track`,
`placements.ts`, the car physics and the AI rival rules from the base, read-only; `critic/routes.ts`, `critic/drive.ts`
and `critic/timeline.ts` in this folder) and checked the rest against the code. The routes hold: every pinned number
in section 5.4 reproduces, the shared route tests' conditions pass, and AI rivals take both gates and land clean.
Fixed in this file: the far skyline's depth trick (it would have drawn the skyline over nearer buildings; section 8.5),
the budget (its item caps added up to 346 k against a 250 k target, and engine scenery was counted at a few draws;
section 12), the El train's per-frame teleport (section 10.4), two type errors (`Land` and `Championship` fields;
sections 2.1 and 11.1), the first-30-seconds times (section 5.5), and the scope: 6.25 agent-days cut to about 2.0 in
four agents plus a short finish, with the rest moved to Tier 2 (sections 15 and 16). Section 17 lists every change and
the open risks.

## 0. Read me first

- **Authority.** A value in this file wins over the four source documents. "Adopted" means: build that source
  section exactly as written, with only the changes this file lists. Anything in a source document that this file
  contradicts is void. Section 14 lists every conflict and how it was settled. The build brief wins over this file
  except on how New York looks and plays; this file already follows the brief.
- **The city key is `newyork`.** The source documents say `ny`; rename everything:

  | Source documents | Here |
  |---|---|
  | `cities/ny/`, `tests/cities/ny/…` | `src/cities/newyork/`, `tests/cities/newyork.test.ts` (one file), `docs/cities/newyork/` |
  | routes `ny-rainlight`, `ny-lumen` | `newyork-rainlight`, `newyork-lumen` |
  | events `ny-<name>`, cup `ny-cup` | `newyork-<name>`, `newyork-cup` |
  | time trials `ny-rainlight-tt`, `ny-lumen-tt` | `newyork-rainlight-tt`, `newyork-lumen-tt` (the gameplay branch makes them from each route's first event when the lead merges it; New York writes nothing) |
  | radio scope `_ny`, keys like `start_ny-rainlight` | `_newyork`, keys `<plain key>_<event, route or city id>` (section 11.2) |
  | `CityDef.id` `ny` | `newyork` |

- **Six changes the brief and the shared tests force on the source documents** (each is detailed where it applies):
  1. **The sprint starts 250 m further east** (section 5.1), so the city's first race has a kicker 150–600 m after
     the start (brief section 4; `docs/GAMEPLAY.md` 11.5). **Every sprint road metre (`s`) in the source documents is
     +250 here.** World positions don't change, except the start area's.
  2. **No lettering anywhere** (brief section 4): signs, neon, screens, marquees, shop fascias, the El's signs and the
     taxis' roof lights show pictograms, colours and patterns only. Every brand name and shop word in the source
     documents is void (section 13).
  3. **The harbour statue is cut.** LANDMARKS' lighthouse fallback is built instead (section 13).
  4. **Engine changes are additive only.** Two small ones are Tier 1 (`minApex` on a wing gate, `dressedSpans` on a
     route; section 2.3). Every other engine or contract ask in the source documents is Tier 2 or dropped.
  5. **The gameplay files are off-limits** (`physics.ts`, `race.ts`, `ai.ts`, `gameplay.ts`, `rivalPace.ts`,
     `fairPlay.ts`, `career.ts`, `src/audio/crowd.ts`, the internals of `placements.ts`), so GAMEPLAY's contract asks
     C1–C6 are dropped (section 14).
  6. **The shared tests in `tests/` run on every city's routes and events**, so New York fits them rather than changing
     them: the Lumen Leap is shortened from 239 m to about 225 m (`tests/routes.test.ts` wants every glide under 230 m;
     section 5.1); the engine scenery grows more than 1,000 items a route and puts rocks and shrubs beside both roads
     (`tests/scenery.test.ts`, `tests/scenery-float.test.ts`; section 9); the radio keys follow `tests/radio.test.ts`;
     and the weather keys and the cup's order are set so the career cards read right (section 11.1). The Leap keeps the
     default `minSpeed` (24 m/s).
- **Sources you will open** (paths relative to `/tmp/claude-0/s/739445758018/scratchpad/`; in the repo,
  `docs/cities/newyork/…`):
  - `cities/newyork/LAYOUT.md`: routes, terrain and the placement map (the geometric anchor);
  - `cities/newyork/LANDMARKS.md`: every structure and building, the atlases, materials, LOD and districts;
  - `cities/newyork/ATMOSPHERE.md`: ground paint, trees, water, sky, weather, rain, steam, night lighting, sound;
  - `cities/newyork/GAMEPLAY.md`: events, flights, rings, crowds, AI concerns, the first 30 seconds, tests;
  - `japan/DESIGN.md` section 1 (in the repo `docs/cities/FRAMEWORK.md`): the framework's rules;
    `src/world/placements.ts` and `docs/GAMEPLAY.md` section 11: `RampSite`, `RingSite`, `CrowdSite`, `RAMP`, `FLY`,
    `RING`, `validateRamps`, `validateRings`, `resolveRings`, `rampFlightZones`.
- **Prototypes you may port** (same folder; they ran against a copy of the engine, so check every import):
  - `scripts/nycLand.ts` (the height function and zones), `scripts/nycPlaces.ts` (the 59 places),
    `scripts/nycRoutes.ts` (the route builders: add section 5.1's first point), `scripts/verify.ts` and `gp/check2.ts`
    (clearance and ramp checks; raise the sprint's start offsets by 250), `scripts/timeline.ts`;
  - `lm/geo.ts`, `lm/blocks.ts`, `lm/heroes.ts`, `lm/more.ts` (meshes, lots and heroes; `lm/out/costs.txt` has their
    triangle counts);
  - `atmo/tints.ts` and `atmo/nyKeys.ts` (the sky keys), `atmo/trees4.ts` (tree shapes), `atmo/rain.ts`,
    `atmo/streaks.ts`, `atmo/lights.ts` (light sources: drop the names), `atmo/fog.ts`, `atmo/sun.ts`;
  - `out/verify-report.txt`, `out/timeline.txt`, `out/sightlines.txt`, `out/places.md` (the old sprint numbering).
  - Never ship `scripts/nyTrack.ts`: it is the prototype's copy of `Track`. Use the real one.
- **Hard rules** (brief sections 3–4): New York's files are `src/cities/newyork/**`, `tests/cities/newyork.test.ts`
  and `docs/cities/newyork/**`, plus one appended line each in `src/cities/index.ts` and `src/cities/art.ts`. Engine
  changes are new optional fields or new files, recorded in `docs/cities/newyork/ENGINE-CHANGES.md`. Everything is
  procedural geometry and canvas textures: no downloaded models or images, no network or AI calls. No test makes a
  sound: browser runs are muted headless Chromium with the brief's flags (`--mute-audio --use-angle=swiftshader
  --enable-unsafe-swiftshader --ignore-gpu-blocklist`). Every name is invented; real geography (New York, Brooklyn,
  Manhattan) may be named.
- **No coast words in New York's code.** The coast was retired on 8 December, and its names are grepped for: never use
  `solmara`, `corniche`, `gull`, `porto`, `lume` (as a word; "Lumen" is fine), `greywater`, `halvard`, `tarnside`,
  `lemon grove` or `storm-cape` in `src/cities/newyork/**` or the test file. Birds are `seabird`s.

## 1. New York in one page

- **The city.** Brooklyn's brick wharves and Manhattan's canyons on a rainy evening: cast-iron lofts, original Art
  Deco and glass towers, a granite suspension bridge, a green-girder elevated railway (the El), manhole steam, generic
  yellow cabs, and Lumen Square, a square of neon and screens framed by two 150 m towers joined by a lit truss: the
  Lumen Gate. Wet roads mirror everything. No real building or brand is copied or named.
- **The heroes.**
  - **The Granite Bridge**: two rain-dark granite towers, each pierced by one tall pointed arch (26 m clear, apex
    62 m), cables with a dense harp of hangers, stone-arch approaches. The sprint crosses it at 230–270 km/h; the
    sunset event frames the sun in its west arch.
  - **The Aurelian** (Art Deco, 380 m, four amber lantern rings) and **Vela Tower** (glass, 420 m, a sail crown):
    the skyline's anchors, on the axis of the sprint's start and of Lantern Avenue.
  - **The Lumen Gate**: the Lumen Leap flies between its towers, over the El, into the square.
  - **The El**: green riveted girders over Iron Avenue and Cannon Street, with a train timed to pass under the Leap.
- **Two routes.**
  - **Rainlight Run** (`newyork-rainlight`, sprint, 3,810 m start to finish): the canyon plate kicker at race m 200
    (the Canyon Ring), the skyline reveal, the Ferry Slip glide past the ferry (the Slip Ring), the Quay under the
    bridge, the Belgian Block Bends, the lifting canal bascule (a kicker), the Anchorage Curve, the Granite Bridge,
    the Lumen Leap over the El (the Lumen Ring) and the finish in Lumen Square.
  - **Lumen Loop** (`newyork-lumen`, circuit, 2,795 m a lap): Lantern Avenue's theatres, the tow-truck kicker over
    Cedar Lane's waiting cabs, Iron Avenue under the El, the steam-main plates (the Steam Ring in a steam column), River
    Drive beside the open river, the Flyover, and the Lumen Leap every lap.
- **Five events, the Rainlight Cup:** Rainlight Run (sprint, dusk into night, light rain), Steam at Sunrise (circuit,
  dawn mist after the rain), Arch Sunset (sunset: the sun sits in the bridge's west arch), Iron & Steam (drift, night
  rain under the El), Lumen Nights (3-lap circuit, the rain easing into a clear night).
- **Budget.** New York's own share at the worst Medium view: at most about 85 draw calls and about 290 k triangles as
  `renderer.info` counts them (main pass and shadow pass), on top of an engine base of about 100–115 draws and
  230–340 k (measured at M1), so the frame stays inside the brief's caps of about 200 draws and 625 k (section 12).
  Textures about 31 MB of GPU memory, painted at load. Code only.
- **Scope.** Tier 1 is what M1–M3 need, about 2.0 agent-days: the seven work packages of section 15 are run by four
  agents plus a short finish, two workflows side by side. Everything else is Tier 2 polish, started only once M3
  passes.

## 2. Framework fit

### 2.1 Files and owners

All under `src/cities/newyork/`. P1's first commit creates **every** file below with its exports (stubs return empty
data), so the other packages edit only their own files.

| File | Owner | Pure? | Exposes |
|---|---|---|---|
| `places.ts` | P1 | yes | every coordinate in this file as named constants: `GRANITE`, `LUMEN_GATE`, `LEAP_LINE`, `SLIP_LINE`, `EL`, `FERRY`, `TERRACE`, `SHEDS`, `BASCULE`, `KICKERS`, `STEAM_VENTS`, `CROWD_GROUPS`, `BEDS` (section 9), `PLACES` (LAYOUT 4.1's table, renamed) |
| `land.ts` | P1 | yes | `land: Land`: every field the interface requires (`src/cities/types.ts`): `height`, `biome` (`nyZoneAt`), `trees` (0 in built zones; the cover ATMOSPHERE gives the park, the Heights' gardens, the cliffs and the far shore), `noise` (a seeded smooth noise, as Japan's `land.ts`), `seaLevel` 0, `waters` [], `waterAt` null, `fine` (true only for chunks touching the Heights' bluff or the far cliffs, so the terrain mesh keeps their sheer faces), `ground` via P5's `paintGround` |
| `routes.ts` | P1 | yes | `ROUTES`, `ROUTE_ORDER`, `DRESSED_SPANS` (with their `dress` names), `SPRINT_SHIFT = 250` |
| `checks.ts` | P1 | yes | `CHECK_KINDS`, `CHECK_SIZES`, `checkProps(track): FixedProp[]` (section 6.4) |
| `events.ts` | P1 | yes | `EVENTS`, `CHAMPIONSHIPS`, `FIRST_EVENT`, the weather keys (section 11) |
| `radio.ts` | P1 | yes | `RADIO` (section 11.2) |
| `sky.ts` | P1 | yes | `SKY: CitySky`, `WATER: CityWater`, `NY_LAMP` |
| `districts.ts` | P2 | yes | `lots(): Lot[]` (seeded; section 8.1): each lot's centre, frontage, depth, heading, zone and height, `open` for a wharf yard left unbuilt, `frontage` when it faces a race road; `LOT_RULES` |
| `furniture.ts` | P2 | yes | street-prop positions: `furniture(track): Furniture[]` |
| `trees.ts` | P5 (P1 writes the first working version) | yes | `SCENERY: SceneryKit` (six kinds through `pick`, read from its ground-use grid) and `FIXED_TREES` (the rows, the park, the plaza, the planters; section 9) |
| `ground.ts` | P5 | yes | `paintGround(x, z, h, ny, roadDist, theme, out)` |
| `kit.ts` | P1 | yes | `kit: CityKit` (re-exports `SCENERY` from `trees.ts`; its `PropKit` is built from `checks.ts`) |
| `index.ts` | P1 | yes | `newyork: CityDef` |
| `art.ts` | P2 | no | `newyorkArt: CityArt` (assembles every art module; its `postcard` is `postcard.ts`'s) |
| `art/core.ts`, `art/atlas.ts`, `art/tiles.ts`, `art/street.ts` | P2 | no | section 3.4's API; district tiles; street furniture |
| `art/granite.ts`, `art/approaches.ts`, `art/bascule.ts`, `art/el.ts`, `art/quays.ts` | P3 | no | the civil structures (section 7.1) |
| `art/heroes.ts`, `art/lumen.ts`, `art/screens.ts`, `art/neon.ts` | P4 | no | the heroes, Lumen Square, the screens and the neon (sections 7.2–7.4) |
| `art/boats.ts`, `art/skyline.ts`, `art/trees.ts` | P5 | no | boats, the far skyline, tree meshes and the fixed-tree extra (sections 7.5, 8.5, 9); P1's stub of `art/trees.ts` already returns simple real shapes for all six kinds (the rock flat-bottomed), so the shared scenery tests run from M1 |
| `postcard.ts` | P5 | yes (draws on the canvas it is given) | `postcard(theme, scene)`: the career cards' land (section 8.6) |
| `art/rain.ts`, `art/steam.ts`, `art/lights.ts`, `art/train.ts`, `art/life.ts` | P6 | no | weather and light effects, the El train (section 10) |
| `art/crowds.ts` | P7 | no | the visible crowds (section 8.4) |
| `audit/p1.ts` … `audit/p7.ts` | each package its own | yes (no three.js) or geometry-only | `audit(): string[]`, the package's checks (empty = fine); never imported by game code |

**The test file** `tests/cities/newyork.test.ts` (P1 creates it) has one `describe` block per package. Each block
calls its package's `audit()` and expects `[]`; a package may add `it` cases inside its own block only. Packages put
their checks in their own `audit/pN.ts`, so the test file barely changes after P1.

**Registries** (P1, one appended line each): `src/cities/index.ts` gets `newyork`, `src/cities/art.ts` gets
`newyorkArt`. A merge conflict there is two added lines: keep both.

### 2.2 The built API New York uses (no change needed)

- **`CityDef`** (`types.ts`): `id 'newyork'`, `name 'New York'`, `place 'Lumen Square'`, `tagline 'Wet streets,
  neon, and a leap over the El'`, `land`, `routes`, `routeOrder`, `events`, `championships`, `firstEvent`, `radio`,
  `sky`, `water`, `kit`, `audio`, and `credits: [['New York', 'Streets, bridges, towers, trees and weather drawn in
  code from the route data']]` (`tests/cities.test.ts` wants at least one line). No `backdrop` (it is volcano-only): the
  far skyline is a `CityExtra` (section 8.5).
- **`Land.ground`** writes **linear** RGB: convert ATMOSPHERE section 2's sRGB palette once, at module load.
- **`seaLevel: 0`** and **`waters: []`**: the engine's sea plane is the river, the slip, the canal and the harbour.
  `waterAt` returns null. The water rule (check-world's `wet`) then treats any ground under 0 as water.
- **`CitySky`**: `keys` = ATMOSPHERE 5.1's table as `KeyTint`s (port `atmo/tints.ts`), `fogScale: 1`. Drop every field
  `KeyTint` lacks. The street-lamp colour is a constant, `NY_LAMP = '#ffb866'`, used by P6's glows.
- **`CityWater`**: `{ colour: '#1e3236', wind: 0.42, calm: 0.04 }`. ATMOSPHERE's `deep` and `roughness` are dropped.
- **`CityAudio`** (the base's shape since 8 December): `places: ['wharf', 'avenue']`,
  `place: (r) => (r.theme === 'wharf' ? 'wharf' : 'avenue')`,
  `beds: (r) => (r.theme === 'wharf' ? { water: 0.3, trees: 0.08 } : { water: 0.15, trees: 0.06 })` (section 10.6).
- **`SceneryKit`**: six kinds through `pick`: four trees (plane, locust, maple, ailanthus), `shrub` and `rock`, placed
  by a ground-use grid built from the lots: side-street tree pits, open wharf yards, the back gardens and beds beside
  the race roads (section 9). The race roads' street rows, the park, the plaza and the planters are fixed trees drawn by
  P5's extra (section 9), because check-world holds every engine tree 4 m off the corridor.
- **`PropKit`**: `sizes` from `CHECK_SIZES`; `fixed(track)` = `checkProps(track)` only (street furniture is merged into
  the tiles, section 8.3); `wants` empty; `brands` empty (no lettering).
- **`kit.barriers`**: concrete `#8c8984` (cap `#a7a39b`), guardrail `#7c848a`, stone `#6e6a63` (cap `#8a857c`).
- **`CityArt`**: `sceneryGeometry(kind, lod)` and `sceneryColour` from P5's `art/trees.ts`; `buildProps(items,
  shadows)` draws nothing (every New York prop kind is a check kind, drawn by the extras) and returns an empty
  `PropsBuild`; `extras(track, ctx)` returns every art module's `CityExtra`s; `postcard(theme, scene)` draws the
  career cards' land (section 8.6).
- **Route data**: `wingGates`, `driftZones`, `barrierZones`, `checkpointSpacing`, `runoff`, and the contract's
  `ramps`, `rings` and `crowds`.
- **Themes**: the sprint is `'wharf'` and the circuit `'avenue'`. The engine reads a theme only for a run-off's closure
  (neither name is in its table, so the sprint's run-off ends in the default trestles and blocks), snow poles (none)
  and `'mountain'` barrier colours; New York uses it for the postcards and the audio place.

### 2.3 Engine changes

**Tier 1 (P1 makes both in its first day; each is a new optional field whose default changes nothing):**

| # | Change | Files | Why | If refused |
|---|---|---|---|---|
| E1 | `WingGateDef.minApex?: number`: in the gate setup, start the apex search at `Math.max(5, g.minApex ?? 0)` instead of 5 (the `GLIDE.maxApex` cap stays) | `src/world/track.ts` (2 lines) | The Lumen Leap must pass 10 m over the El's railings (section 6.2). | The P1 test marks it `todo`; the El's railings stop 20 m either side of the crossing; the train is scheduled away from the line. |
| E10 | `RouteDef.dressedSpans?: { from: number; to: number; dress: string }[]`: `roadMesh.ts` draws no pillars on bridge samples inside a span (wrap on a closed route). `dress` is for the city; the engine ignores it. | `src/world/track.ts` (type), `src/world/roadMesh.ts` (1 line in the pillar loop) | Without it, box pillars every 12 samples stand in the river under the Granite Bridge and in the canal under the bascule. | The bridge reads as a pier on stilts. Ship anyway and say so in the M2 report. |

Record both in `docs/cities/newyork/ENGINE-CHANGES.md`, with a test that a route without the field builds exactly as
before (same pillar count, same apex).

**Used as it is (no change):** the road's lamp pools come from the engine's exported `roadUniforms.uLampSpacing`
(`src/world/roadMesh.ts`, 0 by default, set by nothing today). New York's lights extra sets it to 30 and puts it back to
0 in `dispose` (section 10.5).

**Tier 2 (only after M3, one at a time, each additive, each with its fallback in brackets):** E9 `CityDef.title` and
`RouteDef.setPieces` (the default hero camera; no set pieces); E8 `lampZones` (New York draws its own lamps); E6 a
city lamp colour and skyglow in the sky shader (none); E7 one-shot sounds (none; per-place beds are already in the
engine, section 10.6); ATMOSPHERE's spray, ripples, cloud base, headlight cones and lens drops (none).

**Dropped:** E2 per-side barriers and open river edges (guardrails both sides instead; physics is off-limits); E5 a
storm palette; E11 engine tree rows; E15 a live race view for extras (the train keys off the camera instead, section
10.4); GAMEPLAY's C1 `profile: 'plane'`, C2 `rivalGap`/`stream`, C3 brake-blocks-burst, C5 the carry rule and C6
`ttLook` (all in gameplay files); the High-only race-feed render target on a screen.

## 3. The look core (P2 builds it; every art package uses it)

### 3.1 Materials

- **`nyCityMaterial`**: adopted from LANDMARKS 2.1 exactly (one `MeshStandardMaterial` patched with `onBeforeCompile`;
  per-vertex `uv` in metres, `aCell`, `color` = tint plus flood A, `aSurf` = roughness class, metal, emissive class
  0–4, thin flag; `textureGrad` tiling with 2-texel gutters; hashed lit windows with the fake 0.3 m reveal; the wet
  terms; baked floodlight A). Two changes:
  - **lit-window shares** follow ATMOSPHERE 9.3's table by hour and class (offices and towers / homes), not
    LANDMARKS' 0.35 / 0.55 / 0.3;
  - **emissive class 4** (aviation): flashing at 0.5 Hz with a per-vertex phase on the Aurelian's spire, Vela, the
    Lumen Gate towers and the Riveter's towers; steady on the Granite saddles and the cranes' jib tips (ATMOSPHERE
    9.5 wins over LANDMARKS' 1 Hz).
- **`nyLatticeMaterial`**: the same shader with `alphaTest 0.5`, double-sided, wire widening (LANDMARKS 2.1). One
  city-wide mesh (fire escapes, railings, trusses, the El's railings, hangers, grandstand backs): 1 draw + 1 shadow.
- **Uniforms.** Reuse what the engine's `worldUniforms` (`src/world/terrainMesh.ts`, as Japan's props do) already
  provides. Everything else lives in one New York uniform object, set in the core extra's `update(time, atm)`:
  `uWet = atm.wetness`, `uLights = atm.lights`, `uRain = atm.rain`, `uFog = 1 − atm.visibility`, `uHour = atm.hour`,
  `uTime = time`. No allocation per frame.
- **Other materials** (all in `NyMaterials`, built once per `extras()` call, shared, disposed once by the core extra):
  `glow` (additive sprites), `neon`, `screen`, `crowd`, `steam`, `rain`, `streak`.

### 3.2 Textures (all canvas-drawn in code; nothing loaded)

| Texture | Size | Content | GPU |
|---|---|---|---|
| Facade atlas | 2048², 8 × 8 cells of 256 px | LANDMARKS 2.2's 61 cells (3 spare). `bayShop`'s fascia band is blank; `clockFace` has bars, not numerals | about 22 MB |
| Neon atlas | 1024², lit top half, unlit bottom half | the 23 pictogram signs of section 7.4, the koi's 6 frames, chase-bulb borders | about 5.6 MB |
| Screens | 1024 × 512 | 8 abstract ad slots, a chequer-and-bars panel, ticker bands (section 7.4); drawn once, animated in the shader | about 2.8 MB |
| Glow, steam | 64² each | radial gradient; soft noise puff | < 0.1 MB |

About 31 MB in all. **No text is ever drawn:** no `fillText` or `strokeText` anywhere in `src/cities/newyork/**`
(P1's grep test). Paint the atlases once per page load and cache them at module level for both routes. P2 logs the
paint time; if it exceeds 150 ms, upload each cell's flat base colour first and paint the detail in slices after the
first frame.

### 3.3 Detail levels and chunks

Adopted: LANDMARKS 1 (L0 / L1 / L2 radii by preset) and 2.4 (200 m L0 tiles, 1,200 m L1 sectors hidden per tile by the
`uHideTiles` bitmask, the two hero meshes switching at 600 m on Medium, the bridge chunk, the lattice mesh). Changes:
- The skyline is a `CityExtra`, not a `BackdropDef` (section 8.5).
- Low and Medium build L0 tiles only within 900 m of either race road (LANDMARKS).
- Geometry is written straight into typed arrays per tile by the `Kit` (no per-lot `BufferGeometry`, no
  `mergeGeometries` on thousands of parts). Target: all New York geometry for a route built in ≤ 1.5 s on the CI box.
- The bitmasks change at most every 0.25 s, from the camera's position, without allocating.
- **`renderer.info` counts collapsed vertices.** The bitmask trick saves draw calls, not measured triangles: a lot shown
  at L0 is still submitted in its sector at L1. Section 12's triangle numbers include that.

### 3.4 The API every art module uses (P2's first commit freezes it)

```ts
// art/core.ts
export type ArtModule = (track: Track, c: NyCtx) => CityExtra[];
export interface NyCtx {
  track: Track;
  route: 'newyork-rainlight' | 'newyork-lumen';
  preset: QualityPreset;              // ExtrasContext.preset
  shadows: boolean;
  mats: NyMaterials;                  // section 3.1
  cell(name: CellName): [number, number, number, number];   // atlas rectangle
  // sinks: modules append; art.ts finishes them after every module has run
  tiles: TileSink;     // static city-material geometry by world position, at L0 and/or L1 (P2 finishes tiles + sectors)
  lattice: Kit;        // the city-wide lattice mesh
  heroes: HeroSink;    // hero geometry with a hero id: near (L0) and far (L1) meshes
  glows: GlowList;     // glow sprites: position, colour, size, intensity, blink Hz and phase, no-fog flag
  lights: LightList;   // light sources for rain lighting and reflection streaks: position, colour, radius, gain S
  neon: NeonList;      // neon quads: position, frame, size, cell in the neon atlas, flicker flag
  bands: BandLike[];   // replay-camera blockers (CityExtra.bands of the core extra)
}
export class Kit {      // ported from lm/geo.ts and lm/blocks.ts; appends to growable typed arrays
  box(...); prism(...); lathe(...); tube(...); extrude(...); quad(...); // cell, tint, aSurf flags, optional id
  finish(): THREE.BufferGeometry;
}
export function extra(object: THREE.Object3D, o?: { update?: CityExtra['update']; bands?: BandLike[]; dispose?: () => void }): CityExtra;
```

- **`art.ts`** (P2, written once in the API commit) builds `NyCtx`, then calls the modules in this fixed order:
  core → `street`, `tiles` (districts) → `granite`, `approaches`, `bascule`, `el`, `quays` → `heroes`, `lumen`,
  `screens`, `neon` → `boats`, `skyline`, `trees` → `crowds` → `rain`, `steam`, `lights`, `train`, `life`; then it
  finishes the sinks (tiles and sectors, lattice, heroes) and returns every extra. P1's skeleton already stubs each
  module as `() => []`, so no package edits `art.ts` after P2's API commit.
- **Rules for every module:** no allocation in `update`; dispose your own geometries; never dispose shared textures or
  materials; put a `BandLike` on anything near a road that a replay camera mustn't see through (buildings, the El's
  girders at x −646…−634, y 10.7–14.1, except the track bed; the ferry's superstructure; the bascule's pit).

## 4. Land, water and ground (P1; P5 paints)

- **Adopted:** LAYOUT 3 (the river 480 m wide at x −240…240, the harbour from z ≈ 900, Brooklyn east, Manhattan west,
  water at y 0, bulkheads 5 m above it, the Heights' 15 m bluff, the far cliffs and shore) and its code from
  `scripts/nycLand.ts` (`nyNaturalHeight`, `nyZoneAt`, the constants). `land.biome = nyZoneAt`: river, wharf, heights,
  brooklyn, civic, lumen, midtown, downtown, manhattan, cliffs, farshore.
- **One change:** the land under the sprint's new first 250 m (x 560…840, z −520…−440) is level wharf, so the road's
  first point sits on it (section 5.1).
- **Water:** `seaLevel 0`, `waters []`, `waterAt` null; the engine's sea plane is every river, slip, canal and
  harbour. `WATER = { colour: '#1e3236', wind: 0.42, calm: 0.04 }`.
- **Ground** (P5's `paintGround`): ATMOSPHERE 2.2's `GROUND` styles turned into linear RGB once at load: base and alt
  mixed by noise, the rock colour on steep faces (the Heights' bluff, the far cliffs), `veg` as a green-brown tint only
  where ATMOSPHERE gives it (cliffs, far shore, Lamplighter Park, the Heights' back gardens). No grass shows in any
  built zone. The two `paint` overrides (the park's lawn and ring path; the Heights' back gardens) are kept.
- **Check values** (P1's test, ±0.15 m): mid-river −14.0; Lumen Square 6.4; Ropewalk 5.3; the Ferry Slip −9.8; the
  canal −9.4, its head 5.0; the Quay 5.0; River Drive 5.0 and −9.0 11 m east of it; the harbour −14.0; the far river
  −14.0; the cliffs 48 at x −3,800; the Heights 20.1; the far shore 21.8 at z 4,700; Brooklyn 2 km inland 6.5; the
  Aurelian's foot 7.0. New: the land at (810, −480) is within 0.3 m of the road's first point.
- **Quays** (P3's `quays.ts`): the bulkhead wall kit (granite courses, coping, bollards every 8 m) along every shore
  polyline within 30 m of a road (Wharf Road, the Terminal Loop, the Quay, Dock Street at the canal, River Drive), plus
  the Quay's crates and rail spur at (285, 30), 10 × 120 m, 9 m (under the bridge deck, so not a check prop).

## 5. Routes (P1)

### 5.1 The sprint's new start (+250 m)

- **Why:** the city's first race needs a kicker 150–600 m after the start (brief 4). LAYOUT's first ramp is the
  bascule at race m 1,394, and Ropewalk Street (straight, between brick walls) is the one place a kicker fits early.
- **How:** prepend 250 m of Ropewalk Street. P1's builder starts
  `new Path(810, -480, y0, 'road start (Ropewalk Street)')` with `y0 = nyNaturalHeight(810, -480) + 0.2` (about 5.6),
  then `p.line(560, -480, 5.5, 'Ropewalk Street')`, then LAYOUT's builder unchanged from its `p.line(308, -480, 5.0,
  …, 45)`. `SPRINT_SHIFT = 250`.
- **The start line stays at s 36** (now x 774). Grid rows at 2, 12 and 22 m behind it. Road 3,876 m; finish s 3,846;
  3,810 m start to finish.
- **Moved with it:** Ropewalk's warehouse lots run east to x 820 on both sides; the start crowd to (770, −464); steam
  vents #1 and #2 to (780.0, 5.6, −477.5) and (740.0, 5.6, −483.0) (vent #3 stays at (370, 5.1, −477), now s 440);
  photo spot 1 to (825, 7, −482), looking west along the canyon at (786, −480).
- **Lumen Lane moves 14 m east** (both routes; `lumenDetour` in `scripts/nycRoutes.ts`): `p.line(-688, -110, 5.5)`
  becomes `p.line(-674, -110, 5.5)` and `p.line(-738, -22, 5.5)` becomes `p.line(-724, -22, 5.5)`. The last turn into
  the square then ends at (−746, 0), where the Leap now lands: its glide is about 225 m instead of 239 (the shared
  `tests/routes.test.ts` wants every glide between 120 and 230 m). Cannon Street is 14 m shorter and the square's
  straight 14 m longer, so both routes keep their lengths; the detour is 384 m.

**Tagged points, new numbering** (every other sprint `s` in the source documents is +250):

| s | Where |
|---|---|
| 0 / 36 | road start (810, −480) / the start line (774, −480) |
| 220–236 | **the canyon plate kicker** (lip at x 574, race m 200); its flight zone 221–341 |
| 250 | LAYOUT's old start (x 560) |
| 36–502 | Ropewalk Street, west |
| 502–584 | the Ferry Landing sweep, r 52 left: the reveal |
| 584–686 | Wharf Road, south |
| 686 | **the Ferry Slip lip** (251.1, 6.1, −325.8) |
| 686–1,092 | the Terminal Loop (the detour) |
| 1,092 | the Slip landing (256.0, 5.5, −100.4) |
| 1,092–1,306 | the Quay; under the bridge's east side span at about 1,182–1,204 |
| 1,276–1,604 | the Belgian Block Bends (the Jog 1,476–1,564) |
| 1,650 / 1,680 | **the bascule**: hinge / lip (580.6, about 8.0, 200); flight zone 1,665–1,785 |
| 1,680–1,860 | Dock Street, east |
| 1,860–1,946 | Anchorage Road |
| 1,926–2,180 | the Anchorage Curve (r 130 left), onto the arches from 1,946 |
| 2,180–2,408 | the Brooklyn approach |
| 2,408 / 2,592 / 2,808 / 3,022 / 3,108 | E anchorage / E tower / the crown (30 m) / W tower / W anchorage |
| 3,108–3,328 | the Manhattan approach |
| 3,328 | **the Lumen Leap lip** (−520.9, 21.8, 5.3) |
| 3,328–3,712 | the detour (384 m): the exit ramp (r 22 right), Cannon Street west under the El, Lumen Lane south at x −724 |
| 3,712 | the Leap landing (−746.0, 5.7, 0), the end of the last turn into Lumen Square |
| 3,846 / 3,876 | the finish / road end, then LAYOUT's run-off west along Lumen Street West |

### 5.2 Rainlight Run (`newyork-rainlight`)

```ts
{
  id: 'newyork-rainlight', name: 'Rainlight Run', area: 'New York: Ropewalk Wharf to Lumen Square',
  city: 'newyork', theme: 'wharf', closed: false, land,
  width: 13, shoulder: 2.0, barrier: 'concrete', minY: 0.5, bridgeAbove: 6, checkpointSpacing: 320,
  points: /* section 5.1 + LAYOUT's builder (scripts/nycRoutes.ts) */,
  wingGates: [
    { launch: [256, -326], land: [256, -100] },                                   // the Ferry Slip
    { launch: [-520, 0], land: [-746, 0], minApex: 11.5 },                        // the Lumen Leap (E1)
  ],
  driftZones: [
    { from: 1276, to: 1604, name: 'Belgian Block Bends' },
    { from: 1926, to: 2180, name: 'Anchorage Curve' },
  ],
  barrierZones: [
    { from: 1122, to: 1316, kind: 'guardrail' },  // the Quay: guardrails both sides (no open edge; section 14)
    { from: 1634, to: 1686, kind: 'guardrail' },  // the bascule
    { from: 1976, to: 2408, kind: 'stone' },      // the Brooklyn arches
    { from: 2408, to: 3108, kind: 'guardrail' },  // the Granite Bridge
    { from: 3108, to: 3494, kind: 'stone' },      // the Manhattan arches and the exit ramp
  ],
  ramps: [
    { s: 236, kind: 'kicker', style: 'plate' },                                   // the canyon plate (len 16, h 1.5)
    { s: 1680, kind: 'kicker', len: 30, h: 2.5, flight: 70, style: 'plate' },     // the bascule's leaf
  ],
  rings: [
    { ramp: 0, t: 0.5 },   // the Canyon Ring, about (539, 14.6, -480)
    { gate: 0, t: 0.5 },   // the Slip Ring, about (253.6, 12.1, -213.1), beside the ferry
    { gate: 1, t: 0.53 },  // the Lumen Ring, about (-640.2, 24.7, 2.5), over the El
  ],
  crowds: [
    { x: 303, z: -215, size: 0.6 },   // the ferry's top deck
    { x: 508, z: 0, size: 0.5 },      // the market under the Brooklyn arches
    { x: -760, z: 35, size: 1 },      // the Leap's landing crowd
  ],
  dressedSpans: DRESSED_SPANS.rainlight,   // E10; below
  runoff: /* LAYOUT 2.2: 90 m flat, 200 m at 0.5 %, 220 m at r 833 right */,
}
```

`DRESSED_SPANS.rainlight`: `newyork-bascule` 1,638–1,686 (the counterweight pier from x 540, the leaf and the east
abutment); `newyork-arches` 1,946–2,386; `newyork-suspended` 2,386–3,130; `newyork-arches` 3,130–3,328;
`newyork-bastion` 3,328–3,362 (the exit ramp's r 22 turn, too tight for arch bays: one battered granite block under the
turn); `newyork-arches` 3,362–3,484. Together they cover every bridge-flag sample (today 1,640–1,682 and 2,024–3,440).

**The canyon kicker.** P1 confirms it with `npx tsx scripts/ramp-spots.ts newyork-rainlight` and may move `s` within
220–296 (race m 184–260) if a rule or a checkpoint asks; the Canyon Ring follows it (`ramp: 0`).

### 5.3 Lumen Loop (`newyork-lumen`)

LAYOUT 2.3's route as built by `scripts/nycRoutes.ts`, 2,795 m a lap, start/finish in Lumen Square heading west, grid
rows 6, 16 and 26 m behind the line.

```ts
{
  id: 'newyork-lumen', name: 'Lumen Loop', area: 'New York: Lumen Square and the river',
  city: 'newyork', theme: 'avenue', closed: true, land,
  width: 14, shoulder: 2.0, barrier: 'concrete', minY: 0.5, bridgeAbove: 6, checkpointSpacing: 330,
  wingGates: [{ launch: [-520, 0], land: [-746, 0], minApex: 11.5 }],   // the Lumen Leap (E1)
  driftZones: [
    { from: 350, to: 460, name: 'Clock Corner' },
    { from: 690, to: 802, name: 'Iron Corner' },
    { from: 1689, to: 2199, name: 'The Flyover' },
    { from: 2290, to: 2651, name: 'Cannon Street' },   // the Leap's detour, ending 10 m before its landing (2,661)
  ],
  barrierZones: [
    { from: 1474, to: 1675, kind: 'guardrail' },  // River Drive: guardrails both sides
    { from: 1675, to: 2189, kind: 'concrete' },   // the Flyover
    { from: 2189, to: 2443, kind: 'stone' },      // the Manhattan arches and the exit ramp
  ],
  ramps: [
    { s: 490, kind: 'kicker', len: 9, h: 1.4, w: 8, lat: 0, flight: 70, style: 'plate' },   // the tow-truck plates
    { s: 1176, kind: 'kicker', len: 10, h: 1.6, flight: 70, style: 'plate' },               // the steam-main plates
  ],
  rings: [
    { gate: 0, t: 0.53 },         // the Lumen Ring, about (-640.2, 24.7, 2.6)
    { ramp: 1, t: 0.35, r: 3 },   // the Steam Ring, about (-521.9, 13.4, 650.0), inside steam column #13
  ],
  crowds: [
    { s: 250, side: -1, size: 0.6 },   // Lantern Avenue's theatre crowd, east side
    { x: -760, z: 35, size: 1 },       // the landing crowd
  ],
  dressedSpans: DRESSED_SPANS.lumen,
}
```

`DRESSED_SPANS.lumen`: `newyork-trestle` 1,709–2,159; `newyork-arches` 2,159–2,277; `newyork-bastion` 2,277–2,311;
`newyork-arches` 2,311–2,433. Flight zones: tow 475–595, plates 1,161–1,281. The plates' lip is (−545.9, 7.0, 650.0)
on the centre line (LAYOUT's lane offset is gone: GAMEPLAY 7.4).

### 5.4 Numbers P1 pins in the test

| Item | Value |
|---|---|
| Sprint road / start to finish | 3,876 / 3,810 m, ±2 |
| Circuit lap | 2,795 m, ±2 |
| Slip gate | lip within 1 m of (251.1, 6.1, −325.8); span 225 ± 2 m; apex 6.3 ± 0.3 m |
| Leap gate (both routes) | lands at (−746, 0) (sprint s 3,712, circuit 2,661); span 225 ± 2 m; apex 11.5 ± 0.1 m with E1; the line at x −640 at y 24.7 ± 0.2 |
| Shared tests | every test in `tests/` passes with New York registered: among them `routes.test.ts` (every span 120–230 m, the road round longer than 1.15 × the span, landing gaps, wings fold), `scenery.test.ts` (more than 1,000 engine scenery items a route, all 4 m clear), `scenery-float.test.ts` (rocks and shrubs beside each road, on the ground), `cities.test.ts` (registries, audio places and beds, credits, radio scopes), `contract.test.ts`, `radio.test.ts`, `career.test.ts` (rivals only in races; `EVENTS` in the cup's order), `postcard.test.ts`, `roadMesh.test.ts`, `terrain.test.ts` and `replay.test.ts` |
| Scenery counts | at density 1, at least 1,200 engine scenery items on each route; at Medium's 0.75, at least 30 rocks and shrubs within 40 m of each corridor, at least 8 of each, at most 5 % of each hanging over 0.5 m (section 9) |
| Steepest grade | ≤ 10 % (the exit ramp's −8.9 % is the steepest) |
| The first race's kicker | race metre (s − 36) of the first sprint ramp in [150, 600] |
| Contract | `validateRamps` and `validateRings` return no errors on both routes |
| Checkpoints | none inside a ramp's [s − 6, s + 110]; none inside a glide span. If one is, change `checkpointSpacing` by ±10 |
| Bridges | every bridge-flag sample (y − ground > 6) lies inside a `dressedSpans` entry |
| Speed | `new Track(route)` under 300 ms for each route |

### 5.5 The first 30 seconds (Rainlight Run, ideal line)

GAMEPLAY 8 adopted, shifted by the new 250 m. The critic timed it with the base's AI (pilot skill, Normal, cleared
for both gates by the race's rival rules; `critic/timeline.ts`): albatross / puffin reach the plate at 6.3 / 7.8 s,
the sweep at 12.1 / 14.8 s, the Slip lip at 18.2 / 21.6 s, land at 25.7 / 29.2 s (the engine's glide over 225 m
takes about 7.5 s, not 5), pass under the bridge at 28.3 / 32.1 s and leave the Quay at 31.7 / 35.7 s; the finish at
91.1 / 104.9 s. So the beats below hold to about 8 s and run 2–3 s later after the Slip:
- **0 s:** the grid in the brick canyon, rain in the crookneck lamps, steam from vents #1 and #2 between the rows, the
  start crowd under umbrellas on the loading dock to the left, the Aurelian's amber crown above the canyon's end.
- **about 8 s:** the canyon plate (race m 200), the wing opens free, through the **Canyon Ring**, landing on Ropewalk.
- **about 14.5 s:** the Ferry Landing sweep (s 502): the canyon opens onto the river and the whole skyline at once.
- **about 18–19 s:** the Slip lip; **about 22 s** the Slip Ring beside the ferry; **about 26 s** the landing.
- **about 28 s:** under the Granite Bridge on the Quay; **about 32 s** the end of the Quay, into the Bends.

## 6. Flights, check props and clearances

### 6.1 The Ferry Slip glide

LAYOUT 2.4: lip (251.1, 6.1, −325.8), landing (256.0, 5.5, −100.4), 225 m, apex 6.3, top 12.1 m, bearing 1.2°, the
kicker in the right (river-side) lane. It crosses 60 m of the slip at 12 m. The ferry lies east of the line (6.4); the
sheds and the Slip crowd stand west of the lip on the quay. Detour if refused: the Terminal Loop (406 m, four corners).

### 6.2 The Lumen Leap over the El

- **The line:** lip (−520.9, 21.8, 5.3) on the sprint and (−520.9, 21.9, 5.6) on the circuit, landing (−746.0, 5.7,
  0) at the end of Lumen Lane's last turn (section 5.1), about 225 m, bearing −91.3°, the default `minSpeed` (24 m/s),
  `minApex 11.5` (E1). At the El (x −640, t ≈ 0.53) the line is at y 24.7: 10.6 m over the El's railings (14.1),
  9.1 m over a train's roof (15.6).
- **The El at the crossing** (LAYOUT 3): deck 10 m wide (x −645…−635), girder underside 10.7, rails 11.8, girder
  tops 12.9, railings to 14.1; columns at x −654 and −626 every 15 m. New York's own rule (P3's audit): every part of
  the El within 12.6 m (plan) of the glide segment stays ≥ 10 m under the line.
- **The Lumen Gate** is one arch check prop: `{ kind: 'newyork-lumen-gate', x: -690, z: 0, y: 5.5, rot: -Math.PI / 2,
  arch: { half: 38, clear: 124, post: 14 }, height: 150 }`. The towers (28 × 28 m, centres z ∓38, inner faces at
  z ∓24) are its posts, 36.7 and 39.3 m off the line; its beam is a lit lintel truss spanning the inner faces at
  y 129.5–135.5, about 113 m over the line (about 16.1 m there). It passes check-world's arch rule.
- **The Terrace Building** (the Leap crowd's roof): centre (−560, 48.5), 46 × 26 × 22 m, north face at z 35.5. The
  line there is at about z 4.4, y 22.8, so the face is 31.1 m off: it passes the tall rule (off − r ≥ 28.6).
- **Nothing else over 10 m** stands within 31 m (plan) of either glide segment; nothing at all within 12.6 m.

### 6.3 Kickers and their dressing

The contract draws every kicker's surface. New York dresses beside the road only, behind the barrier.

| Kicker | s, lip | Form | Flight zone | Dressing (owner) |
|---|---|---|---|---|
| Canyon plate | sprint 236, (574, 5.5, −480) | len 16, h 1.5, full width, `plate` | 221–341 | a street-works zone on both sidewalks, s 205–250: sawhorses, a compressor, two work-light towers (glows), orange drums (P2) |
| Bascule | sprint 1,680, (580.6, 8.0, 200) | len 30, h 2.5 (the leaf: hinge at x 550.6, s 1,650), `plate` | 1,665–1,785 | side girders outside the guardrails (≤ 2.4 m above the leaf), the counterweight pier in the canal at x 540–550.6, the granite pit, the hut at (526, 180), warning lights at (536, 4, 200), the red tug at (560, 228) (P3; the tug P5) |
| Tow plates | circuit 490, (−906, 7.4, 303.6) | len 9, h 1.4, w 8, centred, `plate` | 475–595 | a tow truck on each sidewalk with its bed tilted down and amber beacons; Cedar Lane's two cab queues (6 cabs each at x −840, z 268–283 and 318–333) waiting at red (P2) |
| Steam plates | circuit 1,176, (−545.9, 7.0, 650.0) | len 10, h 1.6, full width, `plate` | 1,161–1,281 | the steam-main trench's edges, stacked plates, traffic drums, the striped steam stack (vent #14) beside the road, steam column #13 (P2; steam P6) |

**Overhead rule** (`docs/GAMEPLAY.md` 11.4): inside a flight zone nothing is over the asphalt (|lat| < halfW) unless
its underside is ≥ road + 16 m. Cedar Lane's signal arms point along Cedar Lane; lamp posts inside a flight zone stand
at lat ±(halfW + 2.5) so no arm reaches the asphalt; nothing spans the bascule's leaf; the hut's barrier arms stay
vertical.

### 6.4 Check props (`checks.ts`)

`checkProps(track)` returns, for every footprint below, `FixedProp`s that check-world can measure: a rectangle becomes
inscribed circles (r = half its short side) spaced at most r apart along its long axis, plus 0.5 m circles at its four
corners, each with explicit `radius` and `height`. `buildProps` draws none of these kinds; their owners' extras draw
them. P1's audit also measures the exact rectangles against the corridors and glide segments.

| Kind | Footprint | Height | Notes | Drawn by |
|---|---|---|---|---|
| `newyork-lumen-gate` | arch, as 6.2 | 150 | the towers and the lintel | P4 |
| `newyork-terrace` | (−560, 48.5), 46 × 26 | 22 | circles r 13 at x −570 and −550, plus corners | P4 |
| `newyork-ferry-aft` | r 8 at (277.5, −215) | 5 | `water: true`; the open car deck | P5 |
| `newyork-ferry` | x 284–334, z −223…−207 | 17 | `water: true`; circles r 7 at x 291, 300, 309, 318, 327, plus corners | P5 |
| `newyork-sheds` | (302.5, −380), 51 × 70 (x 277–328, z −415…−345) | 18 | trimmed: the nearest corner is 32.2 m from the Slip lip | P4 |
| `newyork-terminal` | (348, −215), 12 × 56, long axis z | 22 | | P4 |
| `newyork-refinery` | (296, −580), 52 × 40 | 46 | with its roof sign frame | P4 |
| `newyork-aurelian` | (−1500, −300), 70 × 70 | 380 | | P4 |
| `newyork-vela` | (−1100, 1000), 60 × 60 | 420 | | P4 |
| `newyork-clockworks` | (−1035, 335), 24 × 24 | 72 | | P4 |
| `newyork-courthouse` | (−440, 150), 60 × 50 | 38 | | P4 |
| `newyork-theatres-w` / `-e` | (−1040, 150), 48 × 220 / (−960, 160), 40 × 200 | 70 / 60 | long axis z, both sides of Lantern Avenue | P4 |
| `newyork-screens-ne`, `-n`, `-nw`, `-se`, `-s`, `-sw` | (−800, −100) 60 × 40; (−910, −100) 70 × 50; (−1040, −95) 60 × 40; (−790, 100) 60 × 40; (−900, 100) 70 × 50; (−1060, 95) 50 × 40 | 110, 140, 120, 100, 130, 95 | | P4 |
| `newyork-el-station` | (−640, −240), 16 × 60 | 18 | on the El, 100 m from Cannon Street | P3 |
| `newyork-bascule-hut` | (526, 180), 12 × 12 | 12 | outside the bascule's flight zone | P3 |

**Not check props** (under or over a deck, or spanning a road; New York's own audits check them with height bands):
the El, the bridge towers and anchorages, the approaches, the Flyover, the bastions, the Quay's crates and rail spur,
the market stalls, street furniture, fixed trees, crowds and the far skyline.

### 6.5 Rings

| Ring | Route | Placement | Centre (about; P1 prints `resolveRings`) | Radius |
|---|---|---|---|---|
| Canyon Ring | sprint | `{ ramp: 0, t: 0.5 }` | (539, 14.6, −480) | 4.5 |
| Slip Ring | sprint | `{ gate: 0, t: 0.5 }` | (253.6, 12.1, −213.1) | 4.5 |
| Lumen Ring | both | `{ gate: 1 / 0, t: 0.53 }` | (−640.2, 24.7, 2.5 / 2.6), over the El | 4.5 |
| Steam Ring | circuit | `{ ramp: 1, t: 0.35, r: 3 }` | (−521.9, 13.4, 650.0) | 3 (4.5 if `validateRings` refuses 3) |

At most one ring per flight; the rings draw after the steam. LAYOUT's radii 6 and 2.5 are void.

## 7. Structures (P3 civil, P4 heroes, P5 boats)

### 7.1 Civil structures (P3: `granite.ts`, `approaches.ts`, `bascule.ts`, `el.ts`, `quays.ts`)

- **The Granite Bridge**: LANDMARKS 3.1 adopted. Towers at x ±215 on z 0, each pierced by one pointed arch (26 m
  clear, apex 62 m, springing at **39.5 m**; LAYOUT's 48 is void); saddles at 86 m with steady red aviation lights;
  main cables `y = 34 + 52·(x/215)²`; back-stays to the anchorages (sprint s 2,408 and 3,108); 220 hangers in the
  lattice mesh; the steel deck with its side trusses outside the guardrails; 44 twin-globe lamps (glows). A tower is
  1,564 / 628 / 468 triangles (L0 / L1 / L2).
- **One bridge chunk** (LANDMARKS 2.4): the bridge, the approach bays and their market stalls, the bastions, the
  Flyover's bents and spans, the bascule and its hut, in one city-material mesh with a near and a far version
  (switched at 600 m on Medium): about 23 k triangles near, 8.3 k far, 1 draw + 1 shadow.
- **Both routes show every structure.** Where a route doesn't drive a structure (the bridge, the Brooklyn approach and
  the bascule on the circuit; the Flyover on the sprint), P3 adds its road surface: an asphalt slab with kerbs, its
  guardrails or stone parapets and its lamps, at the other route's deck heights (build both `Track`s once at load to
  read them; they are cheap). Bays are keyed by world position, so the shared Manhattan approach is built once.
- **What stands under each dressed span** (the engine draws no pillars inside them, E10):

  | Dress | What P3 builds |
  |---|---|
  | `newyork-suspended` | nothing but the two towers; the river shows under the deck |
  | `newyork-arches` | LANDMARKS 3.1's granite arch bays: wedge bays on the r 130 Anchorage Curve, walled bays where the deck is under 12 m above the ground, open bays elsewhere; about 40 market stalls under the Brooklyn arches (their crowd at (508, 0)) |
  | `newyork-bastion` | one battered granite block under the exit ramp's r 22 turn, with a lamp on each corner |
  | `newyork-trestle` | LANDMARKS 4's Flyover: riveted steel bents every 18 m, plate-girder spans, trestle lamps every 30 m |
  | `newyork-bascule` | the bascule (below) |

- **The bascule**: LANDMARKS 4's recipe with this file's numbers. A 30 m leaf from the hinge at x 550.6 (sprint s
  1,650) to the tip at x 580.6 (s 1,680), raised by atan(2.5 / 30); the engine draws its road surface (the kicker).
  P3 draws the leaf's steel underside and its side girders (outside the guardrails, at most 2.4 m above the leaf), the
  counterweight pier in the canal at x 540–550.6, the granite pit, the east abutment, the operator hut at (526, 180)
  with its barrier arms raised straight up, and amber warning lights at (536, 4, 200), `#ffb020`, flashing at 1 Hz. The
  leaf never moves. Nothing spans the leaf.
  - **Cross-city clash (critic; the lead decides before P3 starts):** the bay city's design jumps a canal drawbridge
    in both its routes (its "Drawbridge Leap"), so two cities would share the set piece. If the lead keeps the bay
    city's, New York keeps every number here (the kicker, its flight zone, the dressed span, the hut's footprint)
    and P3 dresses it as **the Dock Street dig** instead: a fixed granite canal bridge (the approaches' arch-bay kit,
    one bay) half dug up for a steam main, the kicker a contractor's steel ramp over the trench, orange-and-white
    barrels, a chevron arrow board (no letters), work lights in place of the amber lamps, a small crawler crane on
    the hut's footprint and a steam plume from the open main (vent #14's sprite). It is cheaper to build than the
    leaf; the radio's and the docs' "bascule" then reads "the dig".
- **The El**: LANDMARKS 4's recipe (15 m bays, columns at x −654 and −626, girders 10.7–12.9 m, rails at 11.8 m,
  railings to 14.1 m, `steelGreen`) from z −1,700 to 1,150 without LAYOUT's 12 dropped columns, merged into the L0
  tiles (`c.tiles`), its railings and knee braces in the lattice. Where Cannon Street and the circuit's cross streets
  pass under it, the underside clears the road by at least 4.8 m (5.2 m as built). The **Cannon Street station** at
  (−640, −240) (platforms, canopies, a gabled station house with a lit ridge lantern) is part of the tiles and a check
  prop.
- **P3's audit** (`audit/p3.ts`, from the built geometry's bounding boxes): every part of the El within 12.6 m (plan)
  of a glide segment stays at least 10 m under the line; nothing over the asphalt (|lat| < halfW) of either route is
  lower than road + 4.8 m, and inside a ramp's flight zone lower than road + 16 m; no bridge or approach part stands in
  a race corridor.
- **Quays**: section 4.

### 7.2 Heroes (P4: `heroes.ts`)

LANDMARKS 3.2 (the Aurelian), 3.3 (Vela Tower), 3.5 (the Clockworks) and section 4's ferry terminal, refinery,
Courthouse, Terrace Building and theatres adopted, all in the two hero meshes (near and far, swapped at 600 m on Medium
by the hide mask), with section 6.4's footprints and heights. Changes:
- **The Terrace Building** stands at (−560, 48.5), its north face at z 35.5 (section 6.2). The Leap crowd stands on its
  roof terrace; its pennant poles stand on the north edge, inside the footprint.
- **The refinery's sign** keeps LANDMARKS' steel frame and place (facing west, z ±20, 35.6–46 m) but shows a
  pictogram: a giant sugar cube with three colour bands in red neon `#ff3b30` on a 12 s cycle (8 s lit, 0.5 s dark,
  the bands lighting one by one over 3.5 s). No letters.
- **The theatres** on Lantern Avenue (the circuit's first straight): marquees with chase-bulb borders and coloured
  panels, no words (section 7.4).
- **The sheds** on the Slip's quay (x 277–328, z −415…−345, 18 m) are trimmed to that footprint (section 6.4).
- **The ferry terminal** at (348, −215) keeps its clock turret: the clock face has bars, not numerals.

### 7.3 Lumen Square (P4: `lumen.ts`)

LANDMARKS 3.4 adopted, with these changes:
- **The Lumen Gate**: two towers at (−690, ∓38), 28 × 28 m, 150 m tall, inner faces at z ∓24, joined by a lit lintel
  truss across the inner faces, underside 129.5 m, about 6 m deep, its underside a cyan neon line `#33e1ff`. One arch
  check prop (section 6.2). The Leap flies between the towers about 16 m up.
- **The six screen blocks** of section 6.4 frame the square (screens in section 7.4).
- **Lumen Lane** now runs at x −724 (section 5.1), 11 m clear of the north tower's west face (x −704).
- The square's paving is the ground paint (`lumen` biome) around the road; its grandstands at the finish (−880, ±17)
  are P2's furniture.

### 7.4 Neon and screens (P4: `neon.ts`, `screens.ts`)

**No lettering anywhere.** Every sign is a pictogram at LANDMARKS' place and colour:

| Where (x, y, z) | Colour | Pictogram |
|---|---|---|
| (296, 40, −580), the refinery roof | `#ff3b30` | the sugar cube (section 7.2) |
| (360, 12, 166), the Jog corner | `#39f5e0` | a bird over a bowl; the wing flickers out for 60–120 ms every 2–9 s |
| (340, 14, −215), the ferry terminal | `#9fd4ff` | a ferry over waves |
| (285, 9, −395), the sheds | `#4aa8ff` | an anchor |
| (−760, 6, 278), Clock Street | `#ffb347` | a steaming cup |
| (−618, 6, 520), Iron Avenue | `#5bff8a` | a boot and a coat |
| (−985, 6, 220), Lantern Avenue | `#ff9ad5` | an ice-cream cone |
| (−1018, 9, 300), Lantern Avenue | `#ffcf5a` | a candle |
| (−1040, 58, 160), the west theatre's roof | `#ff6a3a` | a radio mast with waves |
| (−1016, 6, 180), (−982, 6, 250), (−1016, 6, 330), the marquees | `#ffe2a0` | chase-bulb borders round coloured panels; bulbs 2.4 Hz, 3 phases at 6 Hz |
| (−640, 13, −240), the El station | `#ffd05a` | a plain disc |
| the square's blades and shop fronts (LANDMARKS 3.4) | their colours | koi (6 frames at 4 fps), stars, arrows, hearts, lightning bolts, cups, notes |

- **Screens** (one atlas, section 3.2; one draw): north (−910, 40, −76) `#b6ff3a`; south (−900, 40, 76) `#ffd23a`;
  the gate's north tower (−690, 60, −24) `#33e1ff`; the gate's south tower (−690, 60, 24) `#ffffff`: a decorative
  "leaderboard" of shuffling car-colour bars (not the race's real order: extras can't see the race); north-east
  (−800, 35, −80) `#ff5fa8`; south-east (−790, 35, 80) `#7a8cff`. Content: abstract ads (shapes, gradients, a
  rotating product silhouette, the koi), animated in the shader at 15 fps on Medium, 30 on High, still on Low.
- **Levels:** neon emissive 3.0 × `uLights`, in Lumen Square `max(uLights, 0.35)`; screens 1.6, always on. One sign in
  ten flickers. Halos (glows) × (1 + 0.6·fog + 0.8·rain).
- **Floods and fixed lights** (P4 adds them to `c.glows` and `c.lights`): the Courthouse floods (−440, 4, 125)
  `#ffe6c0`, the Clockworks' faces (−1035, 55, 335) `#fff4d6`, the steam works (−505, 6, 660) `#ffb020`.
- Neon: one instanced draw of quads, atlas cells by frame.

### 7.5 Boats (P5: `boats.ts`)

- **One mesh** for every boat; each vertex carries its boat's id and pivot, and the vertex shader bobs and rolls it
  (about 0.3 m and 1.5° at 0.12–0.2 Hz per boat). The bob is a shared GLSL chunk, `NY_BOB` in `art/core.ts`, which the
  ferry's crowd also uses so it rides the deck. 1 + 1 draws, about 1 k triangles.
- **The ferry** (replaces LANDMARKS' double-ender): single-ended, bow east, 66 × 16 m in the slip, x 270–336, centred
  z −215. Open car deck aft (x 270–284); superstructure x 284–334: lower cabin to 7.6 m, upper cabin to 11.4 m, top-deck
  rail 12.5 m, wheelhouse 14.4 m, funnel 17 m. Black hull, teal band `#2f7d78`, warm lit windows. No name, no
  livery. The Slip crowd stands on its top deck. Its check props are `newyork-ferry-aft` and `newyork-ferry`.
- **The fireboat** at (0, 260) mid-river (red hull, white deckhouse, three brass monitors); P6 draws its water arcs.
- **The red tug** at (560, 228), beside the bascule. **Barges** at (40, −700). The container ship and cranes are in the
  skyline (section 8.5).

## 8. Districts, street, crowds and the skyline

### 8.1 Lots (P2: `districts.ts`, `art/tiles.ts`)

LANDMARKS 2.4 and 5 adopted: the zone grid, 18 m streets, two rows of lots per block, the archetypes and their recipes,
water towers, fire escapes, up to 600 triangles for a lot facing a race road. `lots()` is seeded (one fixed seed), so
every run and both routes build the same city. The rules (P2's audit checks every lot):
1. its footprint is at least 4 m beyond both routes' race corridors (halfW + shoulder);
2. at least 12.6 m (plan) from both glide segments, and at least 31 m if it is over 10 m tall (check-world's tall rule,
   off − r ≥ 28.6, plus 2.4 m);
3. not on water; not under or over a deck; not within 6 m of a check prop's footprint or of a structure;
4. **the canyon**: on Ropewalk Street (sprint s 0–502) the building line is 4–6 m behind the corridor edge, both sides,
   so brick walls frame the grid (the lots run east to x 820);
5. **sightlines** (LAYOUT 5): nothing taller than the cone's floor in the cones from the grid to the Aurelian, from the
   sweep to the skyline and from the Quay to the bridge;
6. **Iron Avenue**: shops only (two to four storeys), set back 2 m more, under the El;
7. shop fascias are pictograms and colour blocks (section 7.4);
8. the count is within ±5 % of 4,953 plus the start's new lots;
9. **beds and yards**: no lot within 2 m of a bed (section 9); the wharf lots left open (55 %, LANDMARKS 5) are
   returned too, flagged `open`, and don't count in rule 8.

### 8.2 The ground under the city

Section 4 (P5 paints). Streets between lots are ground paint, not road.

### 8.3 Street furniture (P2: `furniture.ts`, `art/street.ts`)

LANDMARKS 6 adopted. **Everything is merged into the L0 tiles**; nothing goes through the engine's prop path. Every
piece stands at least 0.5 m beyond the corridor edge; section 6.3's overhead rule holds in every flight zone.
- **Lamps** (ATMOSPHERE 9.1's three fictional types) every 30 m along both race roads, staggered, at lat
  ±(halfW + 2.5) in flight zones; the bridge's twin globes are P3's.
- **The canyon work zone** (sprint s 205–250, both sidewalks), the **tow trucks** (circuit s 490, lat ±(halfW + 3),
  beds tilted down, amber beacons), **Cedar Lane's two cab queues** (6 cabs each at x −840, z 268–283 and 318–333) and
  the **steam-trench dressing** (circuit s 1,140–1,200): section 6.3.
- **Signals** at ATMOSPHERE 9.6's ten crossings: (−850, 290), (−830, 310), (−668, 290), (−612, 640), (−960, 140),
  (−1000, 285), (−282, 640), (312, −470), (420, 150), (560, 190); heads 5.5 m up, green `#32e68c`, amber `#ffb020`, red
  `#ff3326`, a 20 s / 3 s / 23 s cycle (P6 animates the glows); Cedar Lane's stay red; arms along the cross street.
- **Vehicles**: parked cars and taxis along the kerbs (not in the corridors). Taxis are generic yellow sedans with
  plain amber roof boxes: no numbers, no words, no real livery.
- **Grandstands**: at the finish (−880, ±17), 40 m, five rows; at the start (770, −464) on the loading dock. Their
  banners are stripes of the game's colours, no words.
- Hydrants, newsstands (pictogram racks), mailboxes, subway entrances (lit globes), bus shelters, awnings, bollards.

### 8.4 Crowds (P7: `crowds.ts`)

- The route's `crowds` and the engine's automatic spots (start, finish, gate lips, ramps) only drive the **crowd
  sound** (`docs/GAMEPLAY.md` B10). New York draws its own **visible crowds**, one instanced draw (billboard people,
  coats in city colours; 60 % carry umbrellas while `atm.rain` > 0.05), animated on a loop (cheering, waving, a bob):
  extras can't see the race.

| Group | Where | Size (m), count |
|---|---|---|
| Start | (770, −464) on the loading dock | 40 × 4, 90 |
| Canyon kicker | both sidewalks at sprint s 225–260, behind the work zone | 12 × 3 each side, 30 |
| Slip | (300, −320) on the quay by the sheds | 30 × 12, 120 |
| Ferry deck | the ferry's top deck (bobs with it) | 40 × 10, 70 |
| Leap terrace | the Terrace Building's roof, (−560, 45.5) at 22 m | 40 × 14, 120 |
| Leap landing | (−760, 35), south edge of the square | 30 × 8, 80 |
| Finish | the grandstands at (−880, ±17) | 40 × 6 each side, 200 |
| Market | the stall-keepers under the Brooklyn arches, around (508, 0) | 20 |
| Theatres | Lantern Avenue's east side at circuit s 250 | 30 × 4, 50 |

- Low halves every count; High and Ultra add 50 %.

### 8.5 The far skyline (P5: `skyline.ts`)

LANDMARKS 2.4's backdrop as a `CityExtra` (the framework's `backdrop` is volcano-only): **one mesh, 1 draw, about 25 k
triangles** (35 k in the source; section 12), no shadow, `frustumCulled = false`, lit windows by the city shader. **Depth (critic's fix):** it keeps
its real depth. Only vertices farther from the camera than 0.9 × the preset's far plane are pulled in along their
view ray, in the vertex shader, onto 0.9–0.99 × far (`d' = 0.9 f + 0.09 f · (1 − exp(−(d − 0.9 f) / f))`, which keeps
the order of everything it moves); fog still uses the true distance. The source's depth slab
(`gl_Position.z = mix(0.996, 0.9995, depth01) * gl_Position.w`) is void: with the camera's near plane at 0.15 m and
Medium's far plane at 3,600 m, NDC depths 0.996–0.9995 are what real geometry at about 74–514 m writes, so the
skyline would have been drawn over every nearer L0 and L1 building beyond about 74 m. Nothing in the skyline stands
nearer than the L1 radius, so its real depth is always behind the city's own lots. It holds:
- every lot's L2 box beyond the L1 radius; Midtown's and Downtown's towers; Downtown Brooklyn;
- the **Riveter Bridge** (towers at x ±200 on z −1,650) and the **Northgate Arch** (z −3,600), as LANDMARKS 4;
- the eight container cranes and the container ship 2.4 km south-east;
- the **lighthouse** at (−900, 3200) on the 22-point star fort: a 26 m tapering granite tower with a cast-iron lantern
  room and a warm lamp glow. Its sweeping beam is Tier 2;
- the far cliffs' and the far shore's lights.

### 8.6 Postcards (P5: `postcard.ts`)

The career cards draw each route's land over the event's sky through `CityArt.postcard(theme, scene)`; a city without
one gets the engine's hills. Canvas only, no lettering, under 2 ms a card, with `scene`'s colours (`haze`, `water`,
`land`, `near`, darkened by `night`):
- **`'wharf'`** (Rainlight Run, Arch Sunset): the river across the lower third; the Granite Bridge's two towers, each
  with its pointed arch cut out, and the cable's curve between them; behind it the Manhattan skyline, the Aurelian's
  four tiers with amber lantern rings and Vela's sail crown among plain blocks; Brooklyn's warehouse roofs and two water
  towers along the bottom. After dark: warm window dots, the bridge's necklace lights, and their streaks on the water.
- **`'avenue'`** (Steam at Sunrise, Iron & Steam, Lumen Nights): Lumen Square from the street: the two towers framing the
  card with the lit lintel truss between them, the El's green girders across the lower third, neon colour blocks
  (pictograms only) mirrored in the wet street, two steam columns.

P5's test records both, as `tests/postcard.test.ts` does for Japan: they differ from each other, from the hills, and
from themselves after dark.

## 9. Nature (P5: `trees.ts`, `ground.ts`, `art/trees.ts`)

Two shared tests count the engine scenery (what `placeScenery` places: `SCENERY`'s kinds only, never the fixed trees)
on every route:
- `tests/scenery.test.ts`: more than 1,000 items at density 1, all 4 m clear;
- `tests/scenery-float.test.ts`: at Medium's density (0.75), more than 20 rocks and shrubs together within 40 m of the
  corridor, at least one of each, and at most 5 % of each with its base more than 0.5 m over the drawn ground.

New York's own test keeps a margin (section 5.4): at least 1,200 items a route at density 1, and at least 30 rocks and
shrubs within 40 m, at least 8 of each.

- **Six engine kinds** (`SCENERY.kinds`, the framework's maximum): ATMOSPHERE 3.1's trees, ported from
  `atmo/trees4.ts`, and two small kinds.

  | Kind | What | Radius | Scale | Triangles (L0 / L1) | Shadow |
  |---|---|---|---|---|---|
  | `plane` | London plane | 4.2 | 0.9–1.15 | 340 / 64 | yes |
  | `locust` | honey locust | 3.6 | 0.85–1.1 | 300 / 48 | yes |
  | `maple` | red maple | 3.4 | 0.85–1.1 | 320 / 56 | yes |
  | `ailanthus` | tree-of-heaven, the wharf weed | 2.8 | 0.7–1.0 | 260 / 44 | yes |
  | `shrub` | privet and sumac: three or four lumpy blobs, privet `#3e4a2c`, 30 % sumac `#8a3a22` | 1.0 | 0.7–1.4 | 80 / 24 | no |
  | `rock` | schist and granite rubble: a low boulder whose lowest vertices sit flat at y 0; `#6f6c66`, `tint` toward granite `#8a8780` | 1.1 | 0.5–1.5 | 60 / 20 | no |

  `drop` is Japan's (`src/cities/japan/kit.ts`): rock `(0.3 + 0.75·slope)·scale`, shrub `0.2 + 0.6·slope·scale`,
  trees 0.25. TV bands as ATMOSPHERE 3.1, plus shrub `[1.0, 0, 1.4]` and rock `[1.1, 0, 0.9]`.
- **Where they grow: the ground-use grid.** `pick` gets no road distance and knows nothing of the buildings, so
  `trees.ts` builds a grid on its first call: 4 m cells over x −2,200…1,600 and z −1,300…1,500, one byte each (about
  0.67 MB, about 50 ms, built once from P2's `lots()`, the footprints `places.ts` names, and `BEDS`). Each cell has one
  use:

  | Use | Cells | `pick` (r is its 0–1 pick) |
  |---|---|---|
  | closed | inside a built lot or a named footprint, plus 1.5 m | nothing |
  | yard | inside a wharf lot left open (`open`) | shrub r < 0.3, rock < 0.45, ailanthus < 0.6 |
  | pit | 0.5–4 m outside a built lot's street face, where that lot doesn't face a race road (race roads have the fixed rows) | brooklyn and heights: locust < 0.38, plane < 0.66, maple < 0.85; manhattan, civic, downtown and midtown: plane < 0.5, locust < 0.85; wharf and lumen: nothing |
  | bed | inside a `BEDS` box | shrub < 0.55, rock < 0.85, ailanthus < 0.95 |
  | garden | the Heights' back gardens and Lamplighter Park's lawn (section 4's `paint`) | maple < 0.25, locust < 0.45, shrub < 0.75 |
  | open | everything else: streets, plazas, quays, water | nothing |

  Shrubs and rocks also need `slope ≤ 0.35`. **While `lots()` returns no lots** (P1's stub, until P2 merges), every land
  cell of the brooklyn, heights, manhattan, civic, downtown and midtown zones is a pit at a quarter of those odds, so
  both counts hold from M1. If a route falls under 1,200 with the real lots, widen the pit band to 0.5–5 m, then let
  pits line the race roads' side streets beyond 30 m of the corridor.
- **`BEDS`** (P1, `places.ts`): weedy banks and planted strips beside the race roads, as boxes along a route (`side` −1
  left, 1 right, 0 both; `lat` in metres from the centre line). Start from these; P1 moves a box along its road (never
  nearer than lat 15) if a footprint, a quay edge (keep 8 m), the water or a lot is in it, and P2's lots keep 2 m clear
  of every bed (section 8.1, rule 9):

  ```ts
  export const BEDS = [
    { route: 'newyork-rainlight', from: 1606, to: 1630, side: 0, lat: [15, 40] },  // the canal's west bank, by the bascule
    { route: 'newyork-rainlight', from: 1694, to: 1720, side: 0, lat: [15, 40] },  // the canal's east bank, on Dock Street
    { route: 'newyork-rainlight', from: 1980, to: 2120, side: -1, lat: [15, 34] }, // the anchorage green, inside the curve
    { route: 'newyork-lumen', from: 1760, to: 2040, side: 1, lat: [15, 40] },      // the Flyover meadow, toward the river
    { route: 'newyork-lumen', from: 1200, to: 1420, side: 1, lat: [15, 34] },      // the works yard, south of Pier Street
  ];
  ```

  Together they cover at least 5,000 m² beside each route: at Medium about 70 rocks and shrubs on the sprint and over 100
  on the circuit, all within 40 m. Beds are flat ground (the quays stand 5 m over the water and beds keep 8 m from their
  edges), so nothing hangs.
- **Fixed trees** (`FIXED_TREES`, drawn by P5's extra in `art/trees.ts`): the race roads' street rows (planes and
  locusts on the avenues, pears in pits), Lamplighter Park (−415, 65), the square's plaza trees and the planters
  (radius 1.1). Merged per 400 m cell; cells beyond 650 m hidden; street-row trees at most scale 1.0. They are not
  engine scenery because street trees stand closer than 4 m to the road. P5's audit holds LAYOUT 6 #9's rule instead: a
  trunk at least 4.35 m beyond the corridor edge, a crown at least 0.5 m beyond it (radius included), and at least
  8.6 m + radius from any glide segment; no row inside a flight zone's 16 m overhead box.
- **Small life** (seabirds over the river, pigeons on the El): Tier 2.

## 10. Sky, weather, light and sound

### 10.1 Sky (P1 data; the engine draws it)

- `SKY.keys` = ATMOSPHERE 5.1's table, ported from `atmo/tints.ts` and `atmo/nyKeys.ts`; `fogScale` 1. Fields
  `KeyTint` lacks (skyglow, cloud base) are dropped.
- Each event's `sunYaw` and `baseCloud`: section 11. The cloud cover is `baseCloud + cloud·(1 − baseCloud)`, so the
  sunset event uses a low `baseCloud` to keep the sun in the arch.

### 10.2 Rain (P6: `rain.ts`)

- ATMOSPHERE 7.1 adopted: streaks in one instanced draw round the camera, Low 1,000, Medium 2,400, High 4,000, Ultra
  6,000, falling with the wind W = (−1.03, 0, −2.82) (from 160°), alpha × `atm.rain`; nothing below rain 0.02.
- **Shelters** (no drops inside): the El (x −657…−623, z −1,700…1,150, under y 10.7); the Granite deck (x 215…400,
  z ±12, under 24); the Manhattan approach (x −520…−300, z ±12, under 20); the El station (x −648…−632, z −270…−210,
  under 18).
- **Lit drops**: 16 slots (8 on Low) take the colour of the nearest sources in `c.lights`, re-chosen every 0.25 s.
- **Drips** from the El's girders and the awnings, on Medium and up: a second small set in the same draw.
- Splash crowns and ripples: Tier 2.

### 10.3 Steam (P6: `steam.ts`)

- ATMOSPHERE 7.4's 14 vents adopted, with #1 and #2 at the new start (section 5.1) and **#13 moved onto the Steam
  Ring's line at (−521.9, 5.4, 650.0)**. #14 is the striped stack beside the steam plates.
- **Puffs** (one instanced draw of soft sprites, lit by `atm`): Low #13 only × 16 puffs; Medium 12 vents (not #3 or
  #10) × 12; High 14 × 16; Ultra 14 × 20.
- **#13 is always on**: 2.0 m/s up, 24 puffs (16 on Low), its alpha held to 0.18 within 3 m of the ring's centre so
  the ring reads through it.
- **Doubled** while the hour is 5.5–8 and the fog (1 − `visibility`) is over 0.2: Steam at Sunrise.
- **The fireboat's arcs**: nozzles at (−6, 10, 260), (0, 10, 260) and (6, 10, 260), bearings 300°, 0° and 60°, 55° up,
  18 m/s, ballistic droplets (30 per arc on Low, 60 elsewhere), in the steam draw.

### 10.4 The El train (P6: `train.ts`)

- Four merged 15 m stainless cars (LANDMARKS 4) on the El's west track (x −642.5), southbound at 18 m/s. 1 draw (+1
  shadow on High).
- **Timed to the camera** (extras see the camera, not the race): while the camera is inside the capsule x −520…−220,
  |z| ≤ 15, y > 15 (the Manhattan approach), moving at 20–90 m/s (from its last positions, smoothed over 0.5 s)
  within 30° of west, the train is **steered, never placed**: with `t = (cam.x + 640) / |vx|` the camera's time to
  x −640, the middle car's wanted position is `z = −18·t`, and the train's speed eases (at most 3 m/s², between 6
  and 30 m/s) towards the speed that brings it there on time. It passes under the flight line as the camera crosses
  x −640. **Critic's fix:** the source placed the car at `z = −18·t` every frame, so every change in the car's speed
  (braking, a bump, a slide) made the train jump metres in one frame, and it leapt from its loop to the timed spot
  as the capsule was entered, 420 m from the El in full view. A jump is allowed only while no train car is inside
  the camera's frustum within 900 m. Otherwise the
  train runs its loop south from z −1,700 to 1,150 and starts again, and its loop phase is chosen at load so that it
  is already near its timed spot when a car crosses the bridge at race pace.
- **Low:** one train, still timed. **High and Ultra:** a second train northbound on the east track (x −637.5), on its
  own loop, never at (−634, 12.5, 45) while the first is timed (the Tier 2 low camera's spot).
- Third-rail flashes: a `#b8d8ff` glow under the train for 80 ms every 3–8 s.
- P6's test drives a fake camera along the approach at 30, 60 and 90 m/s, and once braking from 60 to 35 m/s
  halfway: the middle car is within 8 m of z 0 when the camera crosses x −640, and while any train car is in the
  frustum it never moves more than its own speed × dt + 0.1 m in a frame.

### 10.5 Night light (P6: `lights.ts`; windows are in the city material)

- **Windows**: ATMOSPHERE 9.3's shares by hour (section 3.1).
- **Street lamps**: glows on P2's lamp heads (`c.glows`) in `NY_LAMP` `#ffb866`. **Lamp pools** on the road: the
  engine's existing `roadUniforms.uLampSpacing` (from `src/world/roadMesh.ts`, 0 by default) is set to 30 when the
  lights extra is built and back to 0 in its `dispose`: one row of amber pools with wet streaks, no engine change.
  ATMOSPHERE 9.2's per-zone pools are Tier 2 (E8).
- **Aviation lights**: ATMOSPHERE 9.5 (section 3.1), plus glows: 0.5 Hz flashing on the Aurelian's spire, Vela, the
  Lumen Gate and the Riveter's towers; steady red on the Granite saddles and the crane jibs; 40 random blinkers on tall
  lots (20 on Low).
- **Signals, cabs, beacons, the bascule's lights**: glows animated here from P2's and P3's positions.
- **Glow sprites**: one instanced draw, about 920 (650 on Low), size × (1 + 0.6·fog + 0.8·rain); off while
  `atm.lights` < 0.05, except neon in Lumen Square and the screens.
- **Reflection streaks** on the wet road and the river: ATMOSPHERE 9.9's maths for **static sources only** (gain S:
  lamps 1, neon 1.6, screens 1.2, signals 1.2), Low 48, Medium 96, High 128, Ultra 160 instances, one draw, × `uWet`.
  Car-light streaks, headlight cones and tyre spray need the race: Tier 2.
- Puddle breakup from `worldUniforms.uNoise` when it is set.

### 10.6 Sound (P1 data)

`CityAudio` (section 2.2) names two places, `wharf` (the sprint) and `avenue` (the circuit). Their baked beds,
`amb_wharf` and `amb_avenue`, don't exist until the lead bakes them with `scripts/gen-sfx.ts` (suggested: water
slapping the bulkheads, a far ship's horn and rain on tin roofs; a far city hum, steam hiss and the El's distant
rumble). Until then the engine plays its synthesized water and tree beds at full level, with the rain, night and crowd
beds. New York adds no audio files, and nothing plays in tests. One-shots (the El's rumble, steam hiss, horns, the
bascule's bell) are Tier 2 (E7). `art/life.ts` stays a stub returning `[]`.

### 10.7 Tier 2 (only after M3, one at a time, each with its own check run)

1. E9: the title view and replay set pieces (section 11.5).
2. The lighthouse beam; seabirds and pigeons (keyed to the camera like the train).
3. E8 lamp zones; E6 skyglow and the city lamp colour in the sky.
4. Splash crowns, ripples, tyre spray, car-light streaks, headlight cones.
5. E7 one-shot sounds.

## 11. Events, radio and cameras (P1; P7 sets the targets)

### 11.1 The Rainlight Cup (`newyork-cup`)

One championship: `{ id: 'newyork-cup', name: 'Rainlight Cup', blurb: 'Rain on the river, steam in the streets and
a leap over the El into a square of light.', classes: ['A', 'B', 'C', 'D'], unlock: 0, events, bonus: 15000 }`
(`blurb` is required by `Championship` in `src/cities/types.ts`; the source left it out) (the lead sets `unlock` and the career order). It opens with the dusk showcase, then runs through one
day: every later event ends after the one before it (pinned in the test). `firstEvent: 'newyork-rainlight-run'`.
`EVENTS` and the cup's `events` list them in the table's order (`tests/career.test.ts` wants `EVENTS` in championship
order).

| # | id, name | Type, route, laps | Sweep (h), `baseCloud` | Weather | `sunYaw` | Rivals | Pace | Targets (ms or points) | Reward |
|---|---|---|---|---|---|---|---|---|---|
| 1 | `newyork-rainlight-run`, Rainlight Run | sprint, `newyork-rainlight`, 1 | 19.3 → 20.1, 0.5 | `RAINLIGHT` (Showers) | 0 | nyx, celeste, mags, dario, pia | 0.97 | [0, 0, 0, 83500] | 3,000 |
| 2 | `newyork-steam-sunrise`, Steam at Sunrise | circuit, `newyork-lumen`, 2 | 6.0 → 6.9, 0.3 | `MORNING_MIST` (Mist) | −0.05 | mags, celeste, rook, dario, pia | 0.98 | [0, 0, 0, 159000] | 3,500 |
| 3 | `newyork-arch-sunset`, Arch Sunset | sunset, `newyork-rainlight`, 1 | 18.3 → 19.0, 0.15; `deadline` 19.0 | `CLEARING` (Clear) | 0.07 | none | — | [107500, 97000, 89500, 83500] | 4,500 |
| 4 | `newyork-iron-steam`, Iron & Steam | drift, `newyork-lumen`, 2 | 20.3 → 21.0, 0.5 | `RAINLIGHT` (Showers) | 0 | none | — | [6000, 9000, 12000, 15000] (placeholder) | 6,000 |
| 5 | `newyork-lumen-nights`, Lumen Nights | circuit, `newyork-lumen`, 3 | 21.0 → 22.4, 0.4 | `RAIN_EASING` (Showers) | 0 | nyx, mags, celeste, dario, rook | 1.0 | [0, 0, 0, 238500] | 12,000 |

```ts
// rain 0.4 and fog 0.5 so the career cards read "Showers" and "Mist" (weatherLabel in src/game/career.ts)
const RAINLIGHT: WeatherKey[] = [
  { t: 0, wet: 0.7, rain: 0.4, cloud: 0.8, fog: 0.12 },
  { t: 1, wet: 0.7, rain: 0.35, cloud: 0.75, fog: 0.1 },
];
const RAIN_EASING: WeatherKey[] = [
  { t: 0, wet: 0.75, rain: 0.4, cloud: 0.8, fog: 0.12 },
  { t: 0.6, wet: 0.7, rain: 0.15, cloud: 0.6, fog: 0.08 },
  { t: 1, wet: 0.6, rain: 0, cloud: 0.4, fog: 0.05 },
];
const CLEARING: WeatherKey[] = [
  { t: 0, wet: 0.55, rain: 0.1, cloud: 0.55, fog: 0.08 },
  { t: 0.5, wet: 0.45, rain: 0, cloud: 0.3, fog: 0.05 },
  { t: 1, wet: 0.4, rain: 0, cloud: 0.2, fog: 0.04 },
];
const MORNING_MIST: WeatherKey[] = [
  { t: 0, wet: 0.5, rain: 0, cloud: 0.35, fog: 0.5 },
  { t: 0.6, wet: 0.45, rain: 0, cloud: 0.3, fog: 0.22 },
  { t: 1, wet: 0.4, rain: 0, cloud: 0.25, fog: 0.12 },
];
```

**Blurbs:**
- Rainlight Run: "Dusk rain in Brooklyn. Fly the canyon plate, glide the Ferry Slip, cross the Granite Bridge and leap
  the El into Lumen Square."
- Steam at Sunrise: "Two laps as the city wakes after the rain. Steam on Pier Street, and the sun comes up right down
  it on lap two."
- Arch Sunset: "The sun is setting into the bridge's west arch. Take both gates and beat it to Lumen Square."
- Iron & Steam: "A night drift session under the El, with the rain back. Four corners a lap, and Cannon Street pays
  more than the Leap."
- Lumen Nights: "Three laps of Lumen Loop as the rain eases into a clear night. The Leap comes round every lap."
- The cup: "Five races through New York's wet streets, from a rainy dusk on the Brooklyn wharves to a neon night in
  Lumen Square."

**Arch Sunset.** A sunset event's hour runs on time: `progress = time / (targets[0] / 1000)` (`race.ts`), so the sweep
reaches 19.0 h, and the sun wins, at the Bronze time. GAMEPLAY 1.3's ratio argument holds with the new start: the car
crosses the towers at about 0.79–0.86 of its own finish time, so the sun (at `sunYaw` 0.07 within ±3.4° of the bridge
axis from 18.52 h) sits in the west arch at every medal pace: Zenith about 18.73 → 18.77 h, Bronze 18.85 → 18.90 h.
Without either gate (about 115 s) the sun wins; one gate (about 100–102 s) earns Bronze; Gold needs both. P7 confirms
with a render at the crown at Zenith and at Bronze pace, and re-times all four targets with `scripts/time-events.ts`
**run with `GATES=1`** (the design assumes gliding; without it the script times a gateless run, about 111 s, and its
factors would hand Gold to a run with no gates). From the critic's gliding run (about 91 s) the factors give about
[113.5, 102.5, 94.5, 88.5] s, which would still give a gateless run Bronze; P7 therefore sets Bronze by hand to
about 1.17 × the gliding pilot's time (so a gateless run loses to the sun, as designed) and notes it in
`DECISIONS.md`.

**Targets.** Races carry only their Zenith time (P7 re-times them with `scripts/time-events.ts`; the numbers above
are estimates, and optimistic: the critic's run of the base's AI pilot without glides, as `time-events.ts` drives by
default, took about 111 s for the sprint and about 89.5 s for a standing lap of the circuit in the albatross, so
expect Zenith near 109 s, 172 s and 256 s rather than 83.5, 159 and 238.5; with both gates the sprint took 91 s). Drift targets are points, ascending; P7 calibrates them from autopilot drift runs so that a clean run
earns Bronze and Cannon Street (taken by skipping the Leap) is worth more than 1,800 points a lap.

### 11.2 Radio (`radio.ts`)

Keys are `<plain key>_<scope>` with a plain key from `src/game/radio.ts` and a New York event, route or city id
(`tests/radio.test.ts`); speakers are `tess`, `mags`, `nyx`, `dario` and `celeste`; ids are unique, `tess_ny_…` like
Japan's `tess_jp_…`.

| Key | Who | Line |
|---|---|---|
| `start_newyork-rainlight-run` | tess | "Streets are glass tonight. There's a plate down the canyon: hit it straight, then fly the slip." |
| `start_newyork-steam-sunrise` | tess | "Morning after the rain. Steam's up on Pier Street, and the sun comes up right down it on lap two." |
| `start_newyork-arch-sunset` | tess | "The sun's racing you to the cliffs. Take both gates or it wins." |
| `start_newyork-iron-steam` | tess | "Night under the El. Four corners a lap, and Cannon Street pays if you skip the Leap." |
| `start_newyork-lumen-nights` | tess | "Three laps, and the rain's easing. The Leap comes round every lap: don't leave it on the table." |
| `gateRefused_newyork-rainlight` | tess | "Gate stayed shut. Square up early and carry your speed into it." |
| `gateRefused_newyork-lumen` | tess | "The Leap stayed shut. Carry more speed up the approach." |
| `glideClean_newyork-rainlight` | tess | "Wheels down, nice and clean. The city's watching." |
| `glideClean_newyork-lumen` | tess | "Over the El and through the gate. The whole square saw that." |
| `wingFull_newyork-lumen` | tess | "Wing is full. The Leap is next: up the ramp beside the El and fly it straight." |
| `driftZone_newyork-rainlight` | tess | "Drift zone. Wet stone all the way: every slide counts double in here." |
| `driftZone_newyork-lumen` | tess | "Drift zone. Slide it like the streets are glass: every slide counts double." |
| `finalLap_newyork-lumen-nights` | tess | "Last lap. The rain's stopped, but the road's still wet." |
| `lead_newyork` | tess | "You're leading. The streets are slick, so brake early." |
| `respawn_newyork` | tess | "Reset. Shake it off: the city's still out there." |
| `win_newyork` | tess | "Winner in New York. They'll put that on the big screen." |
| `passed_mags_newyork` | mags | "Big city, rookie. Stay in my mirrors." |
| `passed_nyx_newyork` | nyx | "Neon suits me. You're just a reflection." |
| `passed_dario_newyork` | dario | "Did you see that slide? Even the cabs honked!" |
| `passed_celeste_newyork` | celeste | "Smooth on wet stone. That's the whole trick." |

`gateRefused` fires for "too slow" and "bad angle" alike, so the lines name neither. `driftZone` (new on the base) fires
on entering any drift zone, so each route's line names none of its zones; the sprint has no `wingFull` line because
its two gates come in turn and the plain line already says "the next gate". The lines are text now; voicing
waits for the lead (no AI calls in this build). Credits: as section 2.2 (`[['New York', 'Streets, bridges, towers, trees
and weather drawn in code from the route data']]`).

### 11.3 Time trials

`newyork-rainlight-tt` (1 lap) and `newyork-lumen-tt` come from the gameplay branch when the lead merges it (the
starter car, no rivals, the route's first event's look). New York writes nothing. Expected targets: sprint [107.5,
97, 89.5, 83.5] s, circuit [205, 184.5, 170.5, 159] s; P7 sends its timings to the lead.

### 11.4 Cameras

GAMEPLAY 6's 16 photo spots are kept as P7's review cameras (measure-plan `cam` entries), with spot 1 at (825, 7, −482)
looking west down the canyon, spot 3 at (303, 13.2, −215) on the ferry and spot 10 at (−560, 23.5, 52) on the Terrace.
No names on screen.

### 11.5 Replay set pieces (Tier 2, E9)

Sprint: s 686 the glide from (303, 14, −215); s 1,180 the Quay tunnel from (250, 7, 15); s 1,660 the crane view from
(585, 55, 250); s 3,320 the low El view from (−634, 12.5, 45). Circuit: s 470 the crane from (−835, 40, 340); s 860 Iron
Avenue from (−649, 6.5, 520); s 1,176 the glide from (−522, 14, 662); s 2,270 the low El view. Live races never cut.

## 12. Budget (P7 measures; every package keeps to its share)

**Caps (the brief):** Medium at most about 200 draw calls at the grid and mid-race with a full field; the whole frame at
most about 625 k triangles as `renderer.info` counts them; drive to racing within 15 s; first frame under 40 MB.
**New York's share** (critic's rewrite): at most about **85 draws** and about **290 k counted triangles** of its own
at the worst Medium view, main pass and shadow pass together. The engine's base (cars, road, barriers, terrain,
water, sky, post) is not New York's to cut: Japan's Medium tallies (`scratchpad/japan/tally`, `shots/measure.json`)
show terrain about 30 draws and up to 300 k, the road about 30 draws, and **about 20 draws for each car in view**, so
the base is about 100–115 draws and 230–340 k at a typical race view and more at the grid with the field bunched.
P1 measures it at M1 with New York's art stubbed and writes it in `DECISIONS.md`; if the base alone tops 115 draws at
a plan view, New York's share there shrinks to fit the brief's 200 and P7 reports the base's part to the lead.
`renderer.info` counts every vertex submitted, collapsed or not, so a lot hidden in its sector by the bitmask still
counts, and the shadow pass counts its casters' triangles again; the numbers below include both.

| Item (Medium, worst view) | Draws (main + shadow) | Counted triangles (main + shadow) | Owner |
|---|---|---|---|
| L0 tiles in view (lots, frontage fire escapes and water towers, El bays) | 5–10 + 1–3 | ≤ 85 k | P2, P3 |
| L1 sectors in view | 2–6 | ≤ 45 k (L1 lots at most 12 triangles; see below) | P2 |
| Lattice | 1 + 1 | ≤ 12 k | P2, P3 |
| Heroes (near, far) | 2 + 1 | ≤ 15 k | P4 |
| Bridge chunk | 1 + 1 | ≤ 25 k | P3 |
| Neon, screens | 2 | ≤ 3 k | P4 |
| Boats | 1 + 1 | ≤ 1.5 k | P5 |
| Skyline | 1 | ≤ 25 k | P5 |
| Fixed trees | 2–4 + 1 | ≤ 15 k | P5 |
| Engine scenery | 12–30 (one per kind per 160 m near cell and per 400 m far cell in view, plus the shadow sets) | ≤ 40 k | P5 |
| Crowds | 1 | ≤ 12 k | P7 |
| Rain, steam, glows, streaks | 4 | ≤ 10 k | P6 |
| Train | 1 | ≤ 1.5 k | P6 |
| **New York, total** | **about 40–72** | **≤ 290 k** | |

- **Engine scenery is the line most likely to overrun.** The engine draws one `InstancedMesh` per kind per cell
  (`src/world/scenery.ts`; near band to 150 m from the road in 160 m cells, far band to 720 m in 400 m cells), so
  draws grow with cells × kinds: Japan's forest exit counts 87 scenery draws and 290 k triangles in one Medium view.
  New York keeps it down by what `pick` returns: in the far band only the park kinds (`plane`, `rock`) and only in
  the park, the Heights' gardens, the cliffs and the far shore; in the near band at most four kinds in any 160 m
  cell. P5 prints the worst view's scenery draws at M2.
- **L1 sectors:** the source's 1,200 m sectors submit every lot in a sector whether shown or not. P2 prints the worst
  view's submitted L1 triangles at M2; over 45 k, it halves the sector size to 600 m (more draws, about +4) or drops
  L1 roofs' crowns, whichever the plan views prefer.
- **Other presets** (recorded, not capped by the brief): Low about 30–45 of New York's own draws, High and Ultra up to
  about 100.

**The measure plan** (`docs/cities/newyork/measure-plan.json`, P7; `cam` places the camera where `s` alone can't):

```json
[
  { "name": "title-medium", "quality": "medium", "event": "newyork-rainlight-run", "at": "title" },
  { "name": "title-low", "quality": "low", "event": "newyork-rainlight-run", "at": "title" },
  { "name": "title-high", "quality": "high", "event": "newyork-rainlight-run", "at": "title" },
  { "name": "grid-medium", "quality": "medium", "event": "newyork-rainlight-run", "at": "race", "s": 34, "speed": 0 },
  { "name": "slip-medium", "quality": "medium", "event": "newyork-rainlight-run", "at": "race", "s": 640, "speed": 50,
    "cam": { "pos": [262, 14, -360], "look": [254, 12, -213], "fov": 70 } },
  { "name": "crown-medium", "quality": "medium", "event": "newyork-rainlight-run", "at": "race", "s": 2808, "speed": 65 },
  { "name": "leap-medium", "quality": "medium", "event": "newyork-lumen-nights", "at": "race", "s": 2240, "speed": 60,
    "cam": { "pos": [-560, 26, 4], "look": [-746, 10, 0], "fov": 70 } },
  { "name": "lantern-medium", "quality": "medium", "event": "newyork-lumen-nights", "at": "race", "s": 250, "speed": 40 },
  { "name": "plates-dawn-medium", "quality": "medium", "event": "newyork-steam-sunrise", "at": "race", "s": 1150, "speed": 40, "hour": 6.5 },
  { "name": "arch-sunset-medium", "quality": "medium", "event": "newyork-arch-sunset", "at": "race", "s": 2850, "speed": 65, "hour": 18.8 }
]
```

**Cut order** if a Medium view is over: (1) engine scenery: far cells hold one kind (`plane`), near cells at most
three; (2) the L1 radius −20 %; (3) fixed-tree cells beyond 450 m hidden; (4) the skyline's far lots merged into
fewer, taller boxes (25 k → 15 k); (5) rain 2,400 → 1,800; (6) glows 920 → 650; (7) steam: 8 vents; (8) the L0
radius 450 → 400 m; (9) shadows off for the fixed trees and the lattice. (Splitting the lattice into near and far adds
a draw and saves only counted triangles: last.) **Never cut:** the rings, the kickers and their dressing, the timed train,
steam column #13, the Lumen Gate's lintel and neon.

## 13. Originality and respect

- **No lettering** on any sign, banner, screen, marquee, fascia, cab, boat or stand: pictograms, colours, stripes and
  patterns only. No `fillText` or `strokeText` in New York's code (P1's grep test).
- **Invented names** for everything built: Rainlight Run, Lumen Loop, the Granite Bridge, the Aurelian, Vela Tower,
  the Lumen Gate, the Clockworks, the Riveter Bridge, the Northgate Arch, Cannon Street station. Real geography
  (New York, Brooklyn, Manhattan, the river) may be named. No real brands, teams or people.
- **Original shapes**: the Granite Bridge has one pointed arch per tower (not a real bridge's paired Gothic arches);
  the Aurelian and Vela are our own Art Deco and glass towers; the Riveter and Northgate are generic steel types; the
  El is generic public-domain engineering; the Courthouse is a generic temple front; the ferry has no real operator's
  colours; the refinery's sign is an original pictogram.
- **The harbour statue is cut**; a generic lighthouse stands on the fort instead.
- **The test greps** `src/cities/newyork/**` for real landmark and brand names (for example "Brooklyn Bridge",
  "Empire State", "Chrysler", "Times Square", "Liberty", "Flatiron", "Woolworth", "Domino", "Williamsburg",
  "Manhattan Bridge", "Hell Gate", "Yellow Cab", "MTA") and for the coast words (section 0).
- **Respect**: no religious site is on or beside either route. Nothing in the city can be hit, broken or burnt except by
  the engine's own rules; the radio jokes about no place or people.

## 14. Conflicts and how they were settled

| # | Conflict | Settled (section) |
|---|---|---|
| 1 | The sources held tall props 20 m from glide lines ("rule e"); check-world's real rule is off − r ≥ 28.6 m | The gate became an arch prop, the ferry was split, the Terrace moved, the sheds were trimmed (6.2, 6.4) |
| 2 | The ferry, a 17 m prop 16.5 m from the Slip's line | Two check props: the 5 m aft deck and the 17 m superstructure; single-ended (6.4, 7.5) |
| 3 | No kicker in the first race before race m 1,394 | +250 m of Ropewalk Street and the canyon plate at race m 200 (5.1) |
| 4 | Lettering (the refinery, the noodle bar, marquees, the El's signs, banners, cab numbers) | Pictograms, stripes or nothing (7.4, 8.3, 13) |
| 5 | The harbour statue | Cut; the lighthouse (8.5, 13) |
| 6 | Ramp forms: LAYOUT's bascule len 40 h 2.6, tow w 3 lat 3.6, plates w 4.5 lat −3.4 | GAMEPLAY's contract forms (5.2, 5.3) |
| 7 | Rings: LAYOUT's world rings r 6 and 2.5 | The contract's `{ gate }` and `{ ramp }` forms, r 4.5 (3 for the Steam Ring), plus the Canyon Ring (6.5) |
| 8 | `minApex`: LAYOUT 9, GAMEPLAY 10.5 | 11.5, for the shorter Leap (6.2) |
| 9 | Iron Corners as one drift zone | Clock Corner and Iron Corner (5.3) |
| 10 | GAMEPLAY's Cannon Street drift zone | Kept, 2,290–2,651 (5.3) |
| 11 | Open river edges (E2, per-side barriers) | Guardrails both sides (5.2, 5.3) |
| 12 | ATMOSPHERE's optional events (Night Mail, Belgian Blocks) | Not built (11.1) |
| 13 | Arch Sunset and time-trial targets for the old start | +250 m: [107.5, 97, 89.5, 83.5] s; P7 re-times (11.1) |
| 14 | GAMEPLAY's contract asks C1–C6 | Dropped: they live in gameplay files (2.3) |
| 15 | The bascule: LANDMARKS' 40 m leaf hinged at x 540 | A 30 m leaf hinged at x 550.6, the kicker's numbers (7.1) |
| 16 | Steam vent #13 beside the plates | On the Steam Ring's line at (−521.9, 5.4, 650.0) (10.3) |
| 17 | The key `ny` | `newyork` everywhere (0) |
| 18 | Shop words and brand names in the sources | Void (7.4, 13) |
| 19 | `startWing: 1` on the sprint | Removed: gates and ramps launch the wing for free |
| 20 | `PropKit.brands` | Empty |
| 21 | Audio places that don't exist (`ny_street`); the base's audio changed on 8 December (`places`, beds `{ water, trees }`) | `places: ['wharf', 'avenue']` (2.2, 10.6) |
| 22 | Engine asks E1–E15 | E1 and E10 in Tier 1; E6–E9 Tier 2; the rest dropped (2.3) |
| 23 | `CityWater`'s `deep` and `roughness` | Dropped (2.2) |
| 24 | The circuit's checkpoint spacing 300 | 330, clear of both flight zones (5.3) |
| 25 | The skyline as a `BackdropDef` | A `CityExtra` (8.5) |
| 26 | Silver Noon for the time trials (C6) | Dropped; time trials copy their route's first event (11.3) |
| 27 | The sheds' full footprint | Trimmed to x 277–328, z −415…−345 (6.4) |
| 28 | The Lumen Gate's towers as two tall props within 28.6 m of the line | One arch prop with a lit lintel (6.2) |
| 29 | The Terrace Building at (−560, 45) | (−560, 48.5), north face at z 35.5 (6.2) |
| 30 | "Lume ferry" (a coast word) | "the ferry" (7.5) |
| 31 | Street trees as engine scenery (held 4 m off the road) | Fixed trees in P5's extra, with their own audit (9) |
| 32 | Lamp zones (E8) | The existing `roadUniforms.uLampSpacing` = 30 (10.5) |
| 33 | Dressed spans that missed bridge samples | The bascule's span widened to 1,638–1,686; the bastion added (5.2) |
| 34 | A live race view for extras (E15: car streaks, the real leaderboard, crowd reactions, the train by the leader) | Dropped; the train keys off the camera (10.4) |
| 35 | Time trials from `ttEvent()` | It isn't on the base; the gameplay branch makes them (0, 11.3) |
| 36 | The tower arch's spring: LAYOUT 48 m, LANDMARKS 39.5 m | 39.5 m (7.1) |
| 37 | Triangles "in view" (90–135 k) | Counted as `renderer.info` counts them; New York's share ≤ 290 k, main and shadow passes together (12; the critic's rewrite) |
| 38 | AI concerns C2 (rivals stream the gates), C3 (the bascule's burst overshoots into the wall at s 1,860), C5 (carry after landings) | Reported to the lead in the M1 report; nothing in New York's files can fix them |
| 39 | `kit.ts` with three owners; furniture through the prop path | P1 owns `kit.ts`; `fixed` = `checkProps` only; furniture in the tiles (2.1, 2.2, 8.3) |
| 40 | The Leap's 239 m span (the shared `tests/routes.test.ts` needs under 230 m) | Lumen Lane 14 m east; the Leap lands at (−746, 0), about 225 m (5.1, 6.2) |
| 41 | The Leap's `minSpeed: 22` | The default 24 m/s: cars arrive far faster; the coast's test that held every other gate at 24 went with the coast (5.2) |
| 42 | Rain 0.35 and fog 0.4 read "Clear" and "Low cloud" on the career cards | Rain 0.4, fog 0.5 (11.1) |
| 43 | The cup's order went back in time (Iron & Steam at 22.4 → 23.2 before the sunset) | Iron & Steam at 20.3 → 21.0, fourth; the cup runs through the day after its opener (11.1) |
| 44 | LANDMARKS' start grandstand at (520, −464) | At the new start, (770, −464) (8.3) |
| 45 | Four engine kinds growing only in green zones: under `tests/scenery.test.ts`'s 1,000 items, and no rocks or shrubs for `tests/scenery-float.test.ts` | Six kinds with `shrub` and `rock`, placed by the ground-use grid: side-street pits, open wharf yards, gardens and beds by the roads (9) |
| 46 | Both routes on theme `'city'`: one picture (or the engine's hills) on every career card | Themes `'wharf'` and `'avenue'`, and New York's own postcards (2.2, 8.6) |
| 47 | Written against the base at 9d4304d; the base is now bfd6dae (the coast retired, `tests/halvard.test.ts` gone, the scenery tests on every route, `CityAudio` and `CityArt.postcard` new) | Checked against bfd6dae (0, 2.2, 9) |

## 15. BUILD PACKAGES

Seven work packages, run by **four agents plus a short finish: about 2.0 agent-days in all** (the critic's cut from
6.25; the brief allows a city about 1.5–2 days of agent work). The packages keep their numbers, files and interfaces,
so every P-number in this file still names the same files; what changed is who runs them, their effort, and the
**Tier 1 cuts** line in each, which moves detail to Tier 2 (section 10.7) to make the days fit:

| Agent | Runs, in order | Effort | Starts |
|---|---|---|---|
| A | P1 | 0.4 day | at once |
| B | P2, then `art/skyline.ts` (P5's file: the skyline is the lots' L2, built from P2's `lots()` and atlas) | 0.5 day | after P1's skeleton |
| C | P3, then P4 (the bridge and the El carry both signature moments, so they come first) | 0.6 day | after P2's API commit |
| D | P5 (without the skyline), P6, then P7's crowds | 0.35 day | after P2's API commit |
| finish | P7's measuring, targets, shots and changelog (the city's lead session, or a fifth short agent) | 0.15 day | at M2 |

Each package runs in its own git worktree; an agent that runs two packages uses two worktrees in turn.

**Rules for every package:**
- **Worktree:** `git worktree add ../wt-newyork-pN -b work/newyork-pN`, then
  `ln -s "$PWD/node_modules" ../wt-newyork-pN/node_modules`.
- **Files:** edit only the files section 2.1 gives your package, your `audit/pN.ts`, your own `describe` block in
  `tests/cities/newyork.test.ts` and your heading in `docs/cities/newyork/DECISIONS.md` (one line per decision you had
  to make). If you need a change in someone else's file, write it under your heading as a request; the city's lead
  session decides.
- **Checks before you hand back:** `npm run typecheck`, `npx vitest run`, `npm run check:world`; art packages also run
  `npm run build`.
- **Browsers:** any art package may take screenshots, holding one of two lock files
  (`flock -n /tmp/newyork-browser-1.lock …`, or `-2`), muted headless Chromium with the brief's flags, through
  `node scripts/measure.mjs` and a plan with `cam` views. Never more than two at once; stop every server you start.
- **Always:** no allocation in `update`; no lettering; no network; no sound; no engine change beyond E1 and E10.
- **Hand back** to the city's lead session in at most 8 lines: what's done, the checks, draws and triangles if
  measured, the shots, open problems.

### P1: Routes, land, events and checks (pure data; M1)

- **Files:** `places.ts`, `land.ts`, `routes.ts`, `checks.ts`, `events.ts`, `radio.ts`, `sky.ts`, `kit.ts`,
  `index.ts`; a stub of every other file in section 2.1, except that `trees.ts` gets its first working version (the
  six kinds, the grid with its M1 fallback, `BEDS`, Japan's `scale` and `drop`) and `art/trees.ts`'s stub returns
  simple real shapes (section 9); the two registry lines; `tests/cities/newyork.test.ts` (seven
  `describe` blocks); `audit/p1.ts`; `docs/cities/newyork/ENGINE-CHANGES.md` and `DECISIONS.md`; E1 and E10 in
  `src/world/track.ts` and `src/world/roadMesh.ts`.
- **Interface it freezes** in its first commit (within 2 hours): every export in section 2.1 with its type; the
  constants in `places.ts` (with `BEDS`); `ROUTES` with the final ids; `DRESSED_SPANS`; `CHECK_KINDS`, `CHECK_SIZES`
  and `checkProps(track)`.
- **Depends on:** nothing. Port `scripts/nycLand.ts`, `scripts/nycRoutes.ts` (with sections 5.1 and 5.2's changes) and
  the checks in `scripts/verify.ts` and `gp/check2.ts`.
- **Acceptance:**
  1. `?test&quality=medium&maxdt=0.5&autopilot=1&event=newyork-rainlight-run` reaches racing within 15 s and the
     autopilot finishes; the same for `newyork-lumen-nights`.
  2. Section 4's heights within ±0.15 m; every row of section 5.4.
  3. Every shared test passes with New York registered (section 5.4), the two scenery tests included (section 9's
     fallback while `lots()` is empty), and `npm run check:world` passes for both routes. `npx tsx scripts/ramp-spots.ts newyork-rainlight` agrees with the canyon kicker's place.
  4. E1 and E10 change nothing for a route without the fields (same apex, same pillar count): a test.
  5. Events: ids, types, laps, sweeps, `deadline`, `sunYaw`, rivals (five in each race, none in solo events), all
     four classes, the weather labels (Showers, Mist, Clear, Showers, Showers), the cup's order through the day.
  6. Radio keys and ids pass `tests/radio.test.ts`.
  7. The grep tests of section 13 and section 0.
  8. The M1 baseline: draws and triangles at the plan views with New York's art stubbed, written in `DECISIONS.md`.
  9. `BEDS`: every box beside its road, outside every footprint and 8 m from every quay edge (P1's audit).
- **Effort:** 0.4 agent-day (was 1.0). The land and both routes are already ported and checked against the real
  `Track`, `placements.ts` and the AI in this folder's `critic/routes.ts` (it reproduces every row of section 5.4
  that the engine can compute): lift that port rather than the prototype `scripts/nyTrack.ts`.
- **Tier 1 cuts:** `audit/p1.ts` checks section 5.4's rows and `BEDS` only; the M1 baseline covers four plan views
  (grid, slip, crown, leap), the rest at M2.

### P2: Look core, districts and the street (API at M1, art at M2)

- **Files:** `art.ts`, `art/core.ts`, `art/atlas.ts`, `art/tiles.ts`, `art/street.ts`, `districts.ts`,
  `furniture.ts`, `audit/p2.ts`.
- **Interface it freezes** in its first commit (within 2 hours of P1's): section 3.4 (`NyCtx`, the sinks, `Kit`,
  `cell()`, `extra()`, `ArtModule`), `NyMaterials`, the atlas cell names, `NY_BOB`, the `Lot` type (section 2.1), and
  `art.ts` calling every module in section 3.4's order, each still a stub.
- **Depends on:** P1's skeleton.
- **Acceptance:**
  1. The API commit compiles with every module stubbed, and the M1 run still passes.
  2. The atlases are painted with no text; the paint time is logged.
  3. The lot audit (section 8.1's nine rules) and the furniture audit (section 8.3's 0.5 m, section 6.3's overhead
     rule, the signal arms) return `[]`; the lot count is in range.
  4. All New York geometry for a route builds in Node in under 3 s (a timed test; aim for 1.5 s).
  5. Medium at the grid: tiles, sectors and lattice together at most 16 draws.
  6. Shots of the canyon grid and Lantern Avenue at night, checked against sections 3 and 8.
  7. With the real lots in, the shared scenery tests and section 5.4's scenery counts still pass (section 9's pits and
     yards replace the M1 fallback).
- **Effort:** 0.4 agent-day (was 1.0), then the skyline (0.1 day; section 8.5, P5's acceptance 4).
- **Tier 1 cuts:** `furniture.ts` places lamps, signals, hydrants, parked cabs and the canyon's awnings only (the
  rest of section 8.3 is Tier 2); fire escapes and water towers on frontage lots only; one facade atlas per family
  (brick, cast iron, limestone Deco, glass), not per district; all atlases painted in at most 1.5 s on the CI box and
  shared by both routes.

### P3: Civil structures (M2)

- **Files:** `art/granite.ts`, `art/approaches.ts`, `art/bascule.ts`, `art/el.ts`, `art/quays.ts`, `audit/p3.ts`.
- **Interface:** each file exports one `ArtModule`; P3 writes into `c.tiles`, `c.lattice`, `c.glows`, `c.lights` and
  `c.bands` and exports nothing else.
- **Depends on:** P1 (places, dressed spans, E10) and P2's API.
- **Acceptance:**
  1. P3's audit (section 7.1) returns `[]`.
  2. No engine pillar stands in the river, the slip or the canal on either route; every dressed span has its supports.
  3. The circuit shows the bridge whole; the sprint shows the Flyover.
  4. The bridge chunk is 1 + 1 draws and at most 25 k triangles near.
  5. Shots: the Quay under the bridge, the crown, the bascule from the grid side.
- **Effort:** 0.35 agent-day (was 1.0).
- **Tier 1 cuts:** one arch-bay kit for every approach, bastion and the trestle (no per-bay variation); the
  bascule's leaf, counterweight pier and abutment only; one girder-bay kit and one station for the El; one bulkhead
  kit for every quay (the Quay's crates and rail spur are Tier 2).

### P4: Heroes, Lumen Square, neon and screens (M2)

- **Files:** `art/heroes.ts`, `art/lumen.ts`, `art/screens.ts`, `art/neon.ts`, `audit/p4.ts`.
- **Interface:** `ArtModule`s writing into `c.heroes`, `c.neon`, `c.glows`, `c.lights` and `c.bands`.
- **Depends on:** P1 (places, `CHECK_SIZES`) and P2's API.
- **Acceptance:**
  1. P4's audit: every hero's built footprint and height match `CHECK_SIZES` within 0.5 m; the lintel's underside is
     at 129.5 ± 0.5 m; the Terrace's north face at z 35.5; the sheds' nearest corner at least 32 m from the Slip lip.
  2. No letters in any texture: the grep test, and a look at each atlas.
  3. Heroes 2 + 1 draws and at most 15 k triangles near; neon 1 draw; screens 1 draw.
  4. Shots: the Leap from the plan's `leap-medium` camera, and Lantern Avenue at night.
- **Effort:** 0.25 agent-day (was 1.0).
- **Tier 1 cuts:** full detail for the Aurelian, Vela and the Lumen Gate (towers and truss) only; every other hero and
  check prop in sections 6.4 and 7.2 stands as a plain massed lot at its `CHECK_SIZES` (its detail is Tier 2); the
  neon is one merged mesh of pictogram signs; the screens one mesh with one scrolling atlas.

### P5: Ground, trees, water, boats and the skyline (M2)

- **Files:** `ground.ts`, `trees.ts`, `art/trees.ts`, `art/boats.ts`, `art/skyline.ts`, `postcard.ts`, `audit/p5.ts`.
- **Interface:** `paintGround` (used by P1's `land.ts`), `SCENERY` (re-exported by `kit.ts`), `FIXED_TREES`;
  `ArtModule`s for boats, the skyline and the fixed trees; `sceneryGeometry`, `sceneryColour` and `postcard` for
  `art.ts`.
- **Depends on:** P1 (land, places) and P2's API.
- **Acceptance:**
  1. The ground paint: no green in built zones; Lamplighter Park's lawn and the Heights' back gardens painted.
  2. `SCENERY` has six kinds; section 5.4's scenery counts and both shared scenery tests pass on both routes; the
     fixed-tree audit (section 9) returns `[]`.
  3. Boats are one mesh that bobs in the shader; the ferry matches its two check props.
  4. The skyline: 1 draw, at most 25 k triangles, never clipped by Medium's far plane, never in front of a nearer
     building (a shot from the crown); the lighthouse at (−900, 3200).
  5. The postcards (section 8.6): both themes, by day and after dark, no lettering, and P5's recording test.
- **Effort:** 0.15 agent-day (was 1.0; the skyline moved to agent B, after P2).
- **Tier 1 cuts:** boats are the ferry (it must match its two check props) and two moored barges; the fireboat and the
  rest are Tier 2. Fixed trees on Lantern Avenue and in Lamplighter Park only. One postcard painting per theme, tinted
  for night.

### P6: Rain, steam, night light and the El train (M2)

- **Files:** `art/rain.ts`, `art/steam.ts`, `art/lights.ts`, `art/train.ts`, `art/life.ts` (a stub), `audit/p6.ts`.
- **Interface:** `ArtModule`s; they read `c.lights` and `c.glows`, which fill as P2, P3 and P4 merge (empty until
  then).
- **Depends on:** P1 (places, vents, shelters) and P2's API.
- **Acceptance:**
  1. Counts by preset as section 10; no drop inside a shelter (a test of the shelter function); steam #13's alpha rule.
  2. The train test of section 10.4.
  3. `roadUniforms.uLampSpacing` is 30 while New York is loaded and 0 after `dispose`.
  4. Effects 4 draws, the train 1; no allocation in any `update`.
  5. Shots: the grid in the rain at night, the steam plates at dawn.
- **Effort:** 0.15 agent-day (was 0.75).
- **Tier 1 cuts:** rain without lit drops and drips; steam without the fireboat's arcs; one El train on every preset
  (the second train on High and Ultra is Tier 2).

### P7: Crowds, targets, measuring and the finish (M3)

- **Files:** `art/crowds.ts`, `audit/p7.ts`, `docs/cities/newyork/measure-plan.json`, `docs/cities/newyork/shots/`
  (at most 8 JPEGs, quality 80, at most 300 kB each), `docs/cities/newyork/CHANGELOG-ENTRY.md`; the targets in
  `events.ts` and the wording in `radio.ts` (P1's files, edited last, by P7 only).
- **Depends on:** P1–P6 merged (M2).
- **Acceptance:**
  1. Crowds: one draw, section 8.4's groups, umbrellas in the rain.
  2. Targets: the races' Zenith times and the sunset's four from `scripts/time-events.ts`; the drift targets
     calibrated (section 11.1); the time trials' timings sent to the lead.
  3. The sun sits in the west arch at the crown at Zenith and at Bronze pace (two renders).
  4. Section 12's budget at every plan view (Medium at most 200 draws and 625 k triangles; Low and High recorded);
     the cut order applied if needed.
  5. The brief's six checks pass: typecheck, vitest, check:world, build (with its size checks), `playtest.mjs
     --quick`, `measure.mjs`.
  6. Shots: the grid, the Slip, the crown, the Leap, the finish, Lantern Avenue, the plates at dawn, the arch at sunset.
- **Effort:** 0.2 agent-day (was 0.5): the crowds (0.05, agent D, as soon as P2's API is in) and the finish (0.15,
  at M2).
- **Tier 1 cuts:** two shots per route at M3 (the grid, the Slip, the crown, the Leap); the rest of acceptance 6 at
  Tier 2.

## 16. Integration order

1. **Base check** (the city's lead session): `npm ci`; typecheck, vitest and check:world pass on the base.
2. **P1's skeleton commit** (within 2 hours): merge it into `claude/city-newyork` at once; every package branches from
   it.
3. **P2's API commit** (within 2 hours after): merge at once.
4. **Two workflows side by side, two agents each** (section 15's table): (agent A: P1 finishing M1; agent B: P2, then
   the skyline) from the start, and (agent C: P3 then P4; agent D: P5, P6, then the crowds) as soon as P2's API
   commit is merged. Two browsers in all, by the lock files. The critical path is P1's skeleton → P2's API → agent C
   (0.6 day) → the finish: about one day of wall time if nothing slips.
5. **M1:** P1 merged, the M1 run passes, report M1 (branch, commit, checks, the baseline numbers, C2, C3 and C5).
6. **Merge as packages finish**, in this order when several are ready: P2 → P6 → P5 → P3 → P4 → the skyline → the crowds. After each merge run
   typecheck, vitest and check:world; fix forward in the package's own files. P2's real lots change the scenery
   counts, so check section 5.4's scenery row after P2 merges (P5 fixes forward).
7. **M2:** merge the base (`git fetch origin claude/cool-knuth-tk6bhd && git merge --no-edit FETCH_HEAD`); P7
   measures every plan view and applies section 12's cut order if needed; report M2 with the shots.
8. **M3** (by 11 December, 12 December at the latest): P7's crowds, targets, radio and shots; all six checks;
   `CHANGELOG-ENTRY.md`; push; report M3.
9. **Tier 2** (section 10.7), one item at a time, only while M3's checks still pass and before 12 December.

## 17. Critic's notes (8 December 2026)

**How it was checked.** Both routes were rebuilt from the prototypes with section 5.1's changes and run through the
base's real code, imported read-only: `Track`, `placements.ts`, the car physics and `AIDriver` (`critic/routes.ts`,
output in `critic/routes.out.txt`). `critic/drive.ts` drives one AI rival per route, cleared for each gate the way
`Race.assignRivalGates` and `rivalWants` clear rivals, on New York's routes and Lake Kagami's on the same harness
(`critic/drive.out.txt`); `critic/timeline.ts` times section 5.5's beats. Run them from this folder with
`TMPDIR=$PWD/.tmp node_modules/.bin/tsx critic/<file>.ts`.

**What held** (every pinned number in section 5.4 that the engine computes reproduces):
- Sprint road 3,876 m, start s 36, finish s 3,846 (3,810 m); circuit 2,795 m; `new Track` in 124 and 63 ms.
- The Slip: lip s 686 at (251.1, 6.1, −325.8), lands s 1,092, span 225.4 m, apex 6.33 m, road round 1.80 × the span.
  The Leap: lip s 3,328 (circuit 2,277) at (−520.9, 21.8, 5.3), lands s 3,712 (2,661) at (−746, 5.7, 0), span 225.0 m,
  apex 5.0 m without E1 (the line at x −640 at 18.3 m); with `minApex` 11.5 the line is at 24.7 m there, as pinned.
- The shared route test's conditions pass for every gate: span 120–230 m, the road round over 1.15 × the span, the
  landing-gap slide 0.0 m past the edge, the wings open, a clean landing after 7.6–7.7 s, folded a second later.
- `validateRamps` and `validateRings` return no errors on either route; the rings resolve where section 5.2 says
  (the Lumen Ring at 18.3 m until E1 lands).
- Bridge-flag samples (sprint 1,640–1,680 and 2,024–3,438; circuit 1,845–2,387) all lie inside `DRESSED_SPANS`.
- Steepest grade −8.7 % (the exit ramp). The tightest corners, r 18–20 m, are on the detours (the Terminal Loop, the
  exit ramp, the last turn into the square); on the racing line the tightest are r 24–28 m (Dock Street, the Jog,
  Anchorage Road), taken at 17–21 m/s.
- AI rivals raise both gates 90 m out at 27–43 m/s and glide at 32–34 m/s; no rescue, no stuck car, no DNF. Albatross /
  puffin: the sprint in 91.1 / 104.9 s with both gates and 111.4 / 127.4 s without; a circuit lap in 81.3 / 92.3 s with
  the Leap and 89.5 / 102.3 s without (Lake Kagami: 62.8 / 74.1 s and 67.4 / 77.2 s).
- The racing line's speed at the Leap's lip is 18.6–18.8 m/s (the exit ramp's r 20 turn comes 14 m after it), under
  the gate's 24 m/s, as at Lake Kagami's two gates (17.1 and 14.8 m/s): only a driver going for the gate carries the
  speed, which is what the race's rival logic does.
- In the code: `WingGateDef` has no `minApex` and `RouteDef` no `dressedSpans` (E1 and E10 are needed and rightly
  small); `roadUniforms.uLampSpacing` exists and is 0 by default; `weatherLabel`'s thresholds and the sunset's
  `progress` formula are as quoted; `tests/career.test.ts`'s season checks pin only the lead city, while "at least two
  races" and "`EVENTS` in championship order" apply to New York (three races; the order is kept).

**What changed in this file:**
- Section 0: the critic's-pass paragraph. Section 1: the budget and scope lines.
- 2.1: `land.ts` provides every `Land` field; `trees`, `noise` and `fine` were missing (a type error, and the terrain
  mesh reads `fine`).
- 5.5: the beats re-timed from the AI (the engine's 225 m glide takes about 7.5 s, not 5).
- 7.1: the clash with the bay city's drawbridge, and New York's fallback dressing, the Dock Street dig.
- 8.5: the skyline keeps its real depth and is squashed only beyond 0.9 × the far plane; the source's depth slab
  would have drawn it over every building beyond about 74 m. Its cap is 25 k triangles.
- 10.4: the El train is steered by its speed, never placed each frame (the source teleported it with every change of
  the car's speed, and on entering the capsule in full view); it may jump only out of view; the test covers braking.
- 11.1: the cup's `blurb` (required by `Championship`; a type error without it); the expected re-timed targets; the
  sunset timed with `GATES=1` and its Bronze set by hand so a gateless run still loses to the sun.
- 12: New York's share rewritten so the items add up (the source's caps summed to 346 k against a 250 k target):
  about 85 draws and 290 k counted triangles, main and shadow passes; engine scenery counted at 12–30 draws, not about
  8 (one instanced mesh per kind per cell; Japan's forest exit draws 87), with the rules that hold it there; the L1
  sectors' submitted triangles checked at M2 with a fallback; the engine's base (about 20 draws a car) measured at M1;
  the cut order revised. Section 14 row 37 follows.
- 15 and 16: four agents plus a short finish, about 2.0 agent-days (from 6.25), two workflows side by side, the
  critical path about one day; each package's effort and its Tier 1 cuts.

**Open risks** (for the lead):
1. **E1 must land with P1.** Without it the Lumen Ring sits at 18.3 m and the flight line passes about 3 m over a
   train roof instead of about 9 m.
2. **Kickers need the gameplay branch.** On the base `rampAt` returns 0, so the canyon plate, the bascule, the tow and
   steam plates, and the Canyon and Steam Rings do nothing until that branch merges.
3. **Cross-city overlap.** The bay city also jumps a canal drawbridge (7.1: the lead picks which city keeps it), also
   has a lighthouse (New York's is only a far skyline detail) and also crosses a suspension bridge at speed (red steel
   in fog at golden hour there, granite in rain at night here: distinct enough).
4. **The sprint is 3,810 m**, 110 m over FRAMEWORK's 2.2–3.7 km check, because of the +250 m start. Kept: the first
   race needs its early kicker. If the lead holds the limit: start +140 m (road start x 700) and move the canyon plate
   60 m west to s 186 (x 514), still race m 150, landing on Ropewalk.
5. **The grid view's draws are the engine's.** Six cars bunched at about 20 draws each, plus terrain and road, may top
   200 on Medium before any city art; P1's M1 baseline will show it.
6. **Load time.** About 5,000 lots, painted atlases and the scenery all build at load; P1 also times the M1 run with
   Chrome's 4× CPU throttle, so slow laptops still reach racing within 15 s.
7. **The Lumen Gate's lintel never shows in flight.** It is 113 m over the line and the camera's 60° vertical field
   reaches about 30° up, so the gate reads on the approach, not during the glide. A second lit truss about 45 m up
   (one draw; the arch rule needs only 4 m over the flight) would make the fly-through visible: Tier 2.
8. **Targets will move a lot** when re-timed (11.1), and the sunset's sweep speed follows its Bronze time.
9. **Wall contact.** The albatross scrapes most in the Terminal Loop, the Jog and the detour's r 20 turns; its worst
   100 m on the racing line (about 560 contact frames) is no worse than Lake Kagami's worst (about 640), so nothing
   changed; P7 watches it in the playtest.
10. **A doubled checkpoint.** After the Slip the engine places two checkpoints on s 1,106 (both pushed past the
    glide); Lake Kagami's circuit does the same at s 874. Harmless, and the engine's.
11. **The days are tight.** If an agent runs over, its Tier 1 cuts line and section 12's cut order say what goes next.
