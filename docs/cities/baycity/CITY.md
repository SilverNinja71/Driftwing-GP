# The bay city: the buildable design (CITY.md)

The one document the bay city's builders follow. City id `baycity`, shown as San Francisco. It merges `LAYOUT.md`,
`LANDMARKS.md`, `ATMOSPHERE.md` and `GAMEPLAY.md` (all in this folder), fits them to the framework as it is actually
built (`src/cities/types.ts`, `artTypes.ts`, `src/world/track.ts`, `roadMesh.ts`, `sceneryLayout.ts`, `placements.ts`,
`scripts/check-world.ts` on the lead branch `claude/cool-knuth-tk6bhd`) and to the build brief
(`docs/cities/BUILD-BRIEF.md`). It ends with seven build packages (section 15), their integration order (16) and the
critic's notes (17).

**Critic's pass (8 December 2026).** An adversarial review checked this file against the engine on
`claude/cool-knuth-tk6bhd` (scripts and outputs in `critic/` and `critic2/` beside it) and changed it in place.
Section 17 lists every change and the open risks, and wins over any older line it contradicts. In short:
- the oculus sunset couldn't work (from the circuit's line the oculus is seen edge-on, 82° off its axis), so the
  sunset event is now **Between the Towers**: the sun goes down between the bridge's two towers;
- the Drawbridge Leap is gone (New York keeps the bascule jump, the lead's call): the jumps are plate kickers on Fort
  Hill's last crossing, the Cable Drop's first crossing and Lantern's promenade, and all three pass today's contract;
- `dressedSpans` is already on the base, so the city adds two engine fields, not three, and E3 is now a downhill-corner
  speed cut that measurably stops the hairpin hits (the grade-aware brake didn't);
- the `fine` terrain mask shrinks to the water features (as written it added 56–66 % to Medium's terrain);
- Tier 1 is cut to about 2.05 agent-days, with a Tier 1b list after M3; M3 is about 1.2 days after the start.

## 0. Read me first

- **Authority.** A value in this file wins. "Adopted" means: build that source section exactly as written, with only
  the changes this file lists. Anything a source document says that this file contradicts is void. Section 14 lists
  every conflict and how it was settled.
- **The bridge is never named**: not in code, comments, UI strings, radio, blurbs, photo names, docs or commit text.
  In code it is `bridge`; its towers are the north tower and the south tower. P1's test greps for the real name.
- **Sources you will open** (paths relative to `/tmp/claude-0/s/739445758018/scratchpad/`; P1 copies this folder to
  `docs/cities/baycity/` without the `node_modules` links):
  - `cities/baycity/LAYOUT.md`: routes, terrain, the placement map (the geometric anchor);
  - `cities/baycity/LANDMARKS.md`: the bridge, the Victorians, every landmark, the atlas and LOD;
  - `cities/baycity/ATMOSPHERE.md`: ground paint, plants, water, sky keys, the fog bank, weather, night, sound;
  - `cities/baycity/GAMEPLAY.md`: the cup, placements, crowds, cameras, photo spots, AI notes, budget, radio, tests;
  - `docs/cities/FRAMEWORK.md` §1 on the lead branch (the framework's rules; the scratchpad's `japan/DESIGN.md`);
    `src/world/placements.ts` (the contract: `RampSite`, `RingSite`,
    `CrowdSite`, `RAMP`, `FLY`, `RING`, `validateRamps`, `validateRings`, `resolveRings`, `rampFlightZones`);
  - `docs/cities/BUILD-BRIEF.md` on the lead branch (the scratchpad's `handoff/BUILD-BRIEF.md`): the rules every city
    session follows. It wins over this file, except on how the bay
    city looks and plays and on the two questions below, which go to the lead.
- **Prototypes you may port** (same folder):
  - `scripts/bayRegion.ts`: the height function, biomes and every terrain constant (port it verbatim; section 4.1);
  - `routes.json`: both routes' frozen points (361 and 415 `{x, z, y}`; drop the per-point `w`);
  - `scripts/bayRoutes.ts`: the route recipe (reference only: `routes.json` wins);
  - `lm/geo.ts` (the geometry `Kit`), `lm/bridge.ts`, `lm/houses.ts`, `lm/city.ts` (the lots), `lm/landmarks.ts`:
    LANDMARKS' working generators, with previews in `lm/out/`;
  - `atmo/trees.ts` (the four tree shapes), `atmo/tints.ts`, `atmo/keys.ts`, `atmo/fogcheck.ts`;
  - `gp/*.ts`: GAMEPLAY's checks (`check.ts`, `knee2.ts`, `sun.ts`, `photo.ts`);
  - `city/verify.ts` (this file's check: both routes on today's pipeline and with the new fields, the shipped and
    final placements; output `city/out_verify.txt`), `city/tenpct2.ts` and `city/fort10.ts` (what a 10 % cap would
    cost; output `city/out_tenpct.txt`). Their placements are the pre-critic ones;
  - `critic/*.ts` and `critic2/*.ts`: the critic's checks against the real engine (the sunset's sight line, the
    kickers, E3's speed cut, the `fine` mask's cost, the rival sims; outputs `critic*/out_*.txt`; run each with
    `npx --prefix <the game's worktree> tsx <script>.ts`, after pointing its imports at that worktree).
- **Hard rules** (BUILD-BRIEF §3–4):
  - Files: `src/cities/baycity/**`, `tests/cities/baycity.test.ts`, `docs/cities/baycity/**`, one appended line each
    in `src/cities/index.ts` (at the **end** of `CITIES`) and `src/cities/art.ts`; plus the two additive engine
    fields of section 2.3 (E1, E3), each logged in `docs/cities/baycity/ENGINE-CHANGES.md`.
  - Never touch other cities, the gameplay files (`physics.ts`, `race.ts`, `ai.ts`, `gameplay.ts`, `rivalPace.ts`,
    `fairPlay.ts`, `career.ts`, `audio/crowd.ts`, the internals of `placements.ts`), `save.ts`, `package.json`, the
    lockfile, `vite.config.ts`, `.github/`, `public/*/index.json`, `CHANGELOG.md`, `README.md`, `PLAN.md`,
    `CREDITS.md`, `FIRST_EVENT`, or the shared tests.
  - Everything is procedural geometry and canvas textures: no downloaded models or images, no network or AI at run
    time. No test makes a sound: browser runs are muted headless Chromium with the brief's flags.
  - Original IP: every name is invented, there is **no lettering** on any sign, screen, banner, boat or tram, and no
    brand, logo, real car make or copied modern building (section 13).
  - No model names anywhere. Commits end with the session's attribution lines.
- **Two questions only the lead can decide.** P1 puts both in the M1 report. The build ships either way:
  1. **The steepest grade** is 13.3 % on the sprint and 20 % on the circuit's Cable Drop, against the brief's
     "≤ 10 %" test pin. The city is its hills: a 10 % cap turns the Drop into a 316 m viaduct 16.8 m above the street
     (section 5.5). The answer changes one line per route.
  2. **The first race's kicker.** Fogline's first legal kicker spot is 710 m into the race (the bridge's approach),
     past the brief's 150–600 m; the kicker it actually places is Fort Hill's, at race m 2,854. Gate 1 launches the
     wing for free 76 m in (6.1 s). If the lead refuses the exception, the cup swaps its first and last events
     (section 11.1): Lamplighter's promenade kicker is 200 m in. The answer changes one array.

## 1. The bay city in one page

- **The city.** A hilly city on a bay: pastel Victorian rows stepping up a grid of very steep streets, every crossing
  a flat terrace whose downhill edge is a crest; a crooked garden street; cable-car rails down the steepest hill; a
  granite waterfront with a clock pier, finger piers, a marina and two lowered drawbridges; a brick fort, a domed rotunda on a
  lagoon, an island with a lighthouse, a downtown cluster and a mast on the southern summits; north across the strait,
  golden grass headlands.
- **The hero.** A red suspension bridge over the strait (original towers: an elliptical portal, diminishing X panels,
  a round oculus in the crown), and the **marine layer**: a fog bank that rolls in through the golden hour until the
  deck runs 10–20 m above a white sea.
- **Two routes.**
  - *Fogline Run* (`baycity-fogline`, sprint, 3,690 m): off the headland through wing gate 1 over Headland Gully
    (6.1 s in), Fogline Bend to fill the boost, the 1,040 m bridge through both portals, Anchorage Corner, wing gate 2
    over the Hollow, down Fort Hill Steps' crests to the kicker on its last crossing, along the marina and over both
    drawbridges, to the waterfront finish.
  - *Lantern Hill Circuit* (`baycity-lantern`, 3,213 m lap): the waterfront and the promenade kicker (200 m in),
    both drawbridges, Lagoon Sweep, Ridge Street and the Old Reservoir gate, Painted Row, the crooked Hydrangea Bends
    and the 20 % Cable Drop, whose first crossing carries a kicker and whose second throws cars by itself, the plaza
    and home.
- **Five events, the Strait Cup** (`baycity-cup`): Above the Fog (golden-hour sprint), Marine Layer (dawn drift),
  Squall Line (storm sprint), Between the Towers (the sun goes down between the bridge's two towers), Lamplighter
  (night circuit).
- **Budget.** The city's own share on Medium, at any view: at most 50 draw calls by day and 56 at night or in the
  squall, and 250 k triangles (estimated worst Tier 1 views: 43 draws by day, 45 in the squall and about 179 k triangles;
  48, 51 and about 188 k once Tier 1b is in); the Medium totals stay at or under
  Japan's for the same kind of view (the brief's 8 December rule; section 12). Landmarks in merged district meshes, houses in tiled merged meshes with
  three LODs, 4 scenery kinds, instancing for repeats. Code only, about 200–300 kB minified.
- **Scope.** Tier 1 is what ships by M3 (10 December, if started on the 9th): about 2.05 agent-days in seven
  packages, two at a time (about 1.2 days; section 16). Tier 1b (about 0.8 agent-days, section 15.8) holds the parts
  the city reads without and follows M3; Tier 2 (also 15.8) is polish after that.

## 2. Framework fit

### 2.1 Files and owners

All paths under `src/cities/baycity/` unless noted. "Pure" files import no three.js (Node, tests and check-world load
them). **P1 creates every file below that another package's code imports, as a working stub with its final export
names**, so no two packages ever edit the same file except `kit.ts` (P1, then one hunk by P4) and `index.ts`.

| File | Pure | Holds | Package |
|---|---|---|---|
| `index.ts` | yes | the `CityDef` `baycity` | P1 (complete at M1); P7 touches only `credits` |
| `region.ts` | yes | the port of `scripts/bayRegion.ts`: `bayHeight`, `bayBiome`, `mono`, every terrain constant | P1 |
| `places.ts` | yes | every constant two packages share: `BRIDGE`, `LM` (each landmark's centre, size, height, yaw, ground), `WATERFRONT`, `NO_SCATTER` (rectangles and ellipses no plant may grow in), `FLIGHT_ZONES` (section 5.3), `GAP_SIGHT` (the sunset's sight line: `eye` (47, 7.6, −605), `target` (−1,640, 131.0, −1,180); section 11.1), `FORT_HILL_STRIP`, `roadNear(x, z)` (section 9.2) | P1 |
| `points.ts` | yes | `FOGLINE_POINTS`, `LANTERN_POINTS` (from `routes.json`) | P1 |
| `land.ts` | yes | the `Land`; `ground` calls `paintGround` from `ground.ts` | P1 |
| `ground.ts` | yes | `paintGround(x, z, h, ny, roadDist, theme, out)` (P1: biome base colours; P5: the full paint) | P1 stub → P5 |
| `routes.ts` | yes | both `RouteDef`s, `ROUTES`, `ROUTE_ORDER`, `PLACEMENTS` (section 5.3) | P1 |
| `crowds.ts` | yes | `crowdSpots(track)`: every crowd group's world position and figure count (automatic spots + the routes' `crowds` + LAYOUT's named groups) | P1 |
| `checks.ts` | yes | the check-only `FixedProp`s (arches, landmarks, crowd stands), `CHECK_KINDS`, `CHECK_SIZES` | P1 |
| `trees.ts` | yes | the `SceneryKit` (P1: one kind; P5: four kinds and the full `pick`) | P1 stub → P5 |
| `lamps.ts`, `lots.ts`, `furniture.ts` | yes | lamp posts per route; the lot generator; palm rows and `FURNITURE_SIZES` | P4 |
| `kit.ts` | yes | the `CityKit`: `trees.ts` + `checks.ts` (+ `lamps.ts`, `furniture.ts` from P4) | P1 → P4 (one hunk) |
| `sky.ts` | yes | `SKY`, `MARINE_LAYER`, `SQUALL`, `clear()`, `SUNSET_GAP`, `FOG` (cover table, edge, top, band), `BACKDROP`, `litFrac(hour)` | P1 |
| `audio.ts` | yes | the `CityAudio` | P1 |
| `events.ts`, `radio.ts` | yes | the cup, five events, radio lines; medal targets re-timed by P7 | P1 → P7 |
| `art.ts` | no | the `CityArt`: imports the modules below and never changes after P1 | P1 |
| `art/trees.ts` | no | `sceneryGeometry(kind, lod)`, `sceneryColour(kind, t, out)` | P1 stub → P5 |
| `art/props.ts` | no | `buildProps(items, shadows)`: lamp posts, palms, crowd stands' figures are P7's | P1 stub → P4 |
| `art/materials.ts`, `art/atlas.ts`, `art/kit.ts`, `art/district.ts`, `art/glow.ts` | no | the look core (section 3): three materials, the atlas, the geometry `Kit`, the district LOD manager, the glow batch | P2 (P1 stubs `lookExtras` only) |
| `art/bridge.ts` | no | `bridgeExtras(track, ctx)`: the bridge district | P1 stub → P2 |
| `art/landmarks.ts` (+ `island.ts`, `waterfront.ts`, `heights.ts`, `skyline.ts`, `beam.ts`) | no | `landmarkExtras(track, ctx)` | P1 stub → P3 |
| `art/fabric.ts` (+ `houses.ts`, `streets.ts`, `paintedRow.ts`) | no | `fabricExtras(track, ctx)`: houses, Painted Row, streets, kerbs, rails | P1 stub → P4 |
| `art/atmosphere.ts` (+ `fog.ts`, `horizon.ts`, `life.ts`, `rain.ts`, `night.ts`) | no | `atmosphereExtras(track, ctx)` | P1 stub → P6 |
| `art/crowd.ts` | no | `crowdExtras(track, ctx)`: the drawn crowds (a stub returning `[]` until Tier 1b) | P1 stub → P7 (Tier 1b) |
| `postcard.ts` | no | `postcard(theme, scene)` for `strait` and `hills` | P1 stub → P6 |
| `src/world/track.ts` | | the two additive fields of section 2.3 (E1, E3); `roadMesh.ts` is untouched (`dressedSpans` is on the base) | P1 |
| `tests/cities/baycity.test.ts` | | the one test file: seven `describe` blocks, one per package | each its own block |
| `docs/cities/baycity/` | | the design folder (P1), `ENGINE-CHANGES.md` (P1), `CHANGELOG-ENTRY.md`, `measure-plan.json`, `DECISIONS.md`, `shots/` (P7) | |

**Tests:** P1 creates `tests/cities/baycity.test.ts` with seven `describe` blocks (`'P1 ground, routes and events'`,
`'P2 look core and the bridge'`, `'P3 landmarks'`, `'P4 fabric, streets and lamps'`, `'P5 nature and ground'`,
`'P6 atmosphere and night'`, `'P7 assembly'`), each holding an `it.todo`, separated by blank lines and a comment. Each
package edits only its own block, so merges touch separate hunks. `tests/cities.test.ts` must pass for the city.

**Ids:** routes, events, the cup and radio line ids start with `baycity-` or `tess_bay_` (radio keys end in
`_baycity` or a route or event id); prop kinds are plain (`lamp-globe`, `palm`, `anchorage`) because kits are per city.

### 2.2 The built API the city uses (no change needed)

- `CityDef` as built: `id 'baycity'`, `name 'San Francisco'`, `place 'Lantern Hill & the Strait'` (LAYOUT's names;
  photo names and career headers use it), `tagline 'Above the fog. Down the hills.'`, `land`, `routes`, `routeOrder ['baycity-fogline', 'baycity-lantern']`,
  `events`, `championships` (one cup), `firstEvent 'baycity-above-the-fog'`, `radio`, `sky` (`{ keys, fogScale: 1 }`),
  `water`, `backdrop` (section 10.2), `kit`, `audio`, `credits: [['Lantern Hill & the Strait', 'Terrain, roads,
  bridge, houses, fog and waterfront generated from the route data']]`. The registry line **appends** `baycity` to `CITIES`; the game's
  `FIRST_EVENT` stays Japan's.
- `Land { height, biome, trees, noise, seaLevel, waters, waterAt, fine, ground }`. There is **no `paint`** hook: every
  colour LAYOUT and ATMOSPHERE give to `paint` goes through `ground(x, z, h, ny, roadDist, theme, out)`, which writes
  `out.r, g, b, veg, rock, tone`. `WaterBody` ponds take `ellipses`, `colour` and `calm` (a ripple normal scale).
- `SceneryKit.pick(biome, x, z, h, slope, r)` returns a kind or `null`. It gets **no road distance, yaw, scale or tint**
  (ATMOSPHERE §3.2 assumed all four); the engine supplies rotation, stretch and tint from its own hashes, and
  `scale(kind, v, far)` and `drop(kind, scale, slope, biome)` finish the item. `sceneryColour(kind, t, out)` colours by
  the tint hash only. `minItems` (default 1,000) is the count the shared scenery suite holds every route to at full
  density: Lantern places 266, so the kit sets `minItems: 150` (section 9.2).
- `PropKit.fixed(track)`: exact props that `check-world` holds to the rules (`arch`, `underGlide`, `water`). The
  landmarks, bridge portals, anchorage gates, canal frame and crowd stands are **check-only**: `buildProps` draws
  nothing for kinds in `CHECK_KINDS`; the districts draw them. They keep searched props and plants off the landmarks.
- `CityArt.extras(track, ctx)` → `CityExtra { object, update?(time, atm, camera), setShadows?, dispose, bands? }`;
  `ExtrasContext { shadows, preset, renderer }`; `atm` carries `hour`, `lights`, `rain`, `wetness`, `fogColor`,
  `cloudLit`, `cloudShade`, `sunDir`, `visibility`.
- `BackdropDef` is `kind: 'volcano'` only (`x, z, height, radius, profile, crater, snowline, segments`).
- `CityWater { colour, wind, calm }`; `CitySky { keys, fogScale? }` (no `lamp`); `CityAudio { places, place(route),
  beds(route) → { water, trees } }`.
- **check-world's thresholds** (read from the script; plan to them): every prop footprint ≥ 4 m beyond the corridor
  edge (half-width + shoulder 2.6) and ≥ 4 m beyond the glide band (`GLIDE_HALF_WIDTH` 8.6), so **≥ 12.6 m from a glide
  line**; props over 10 m tall (not arches) **≥ 28.6 m from a glide line**; an arch's two posts are circles of radius
  `post` centred `half` metres either side of its centre, each ≥ 2.5 m beyond the wall line (half-width + 3.0) with a
  barrier other than `none` in front and ≥ 8.6 m from a glide line; its beam (`y + clear`) ≥ 6.5 m over the highest
  road sample under it and ≥ 4 m over any glide under it; `underGlide` props have their top ≥ 10 m under the line;
  nothing on water unless `water: true`. **The arch formula is `half − post − wall ≥ 2.5`**: LANDMARKS read `half` as
  the inner face, so its two arch entries are corrected in section 7.6.
- **The contract's §11.4, the city's own test** (check-world doesn't run it): nothing overhead inside a
  `rampFlightZones` span below road + 16 m; landmarks over 10 m tall keep 20 m from glide lines and flight zones,
  measured to the corridor edge along the zone's road span.
- **The canal, slip, marina and Lagoon need no engine change:** terrain under 0 is water at the sea plane; the routes
  cross them on flagged bridge samples (section 5).

### 2.3 Engine changes P1 makes (Tier 1; additive, defaults change nothing)

The brief allows "a new optional field with a default that changes nothing for other cities". The city needs two,
E1 and E3. Each is a few lines, tested, and logged in `docs/cities/baycity/ENGINE-CHANGES.md`. None touches a
forbidden file. (E2, `dressedSpans`, is already on the base: `RouteDef.dressedSpans` in `track.ts`, the pillar loop in
`roadMesh.ts`. The city only uses it.)

| # | Field (on `RouteDef`) | Where | Why the city can't do without it | Test |
|---|---|---|---|---|
| E1 | `maxGrade?: number` (default 0.13) and `heightWindow?: number` (default 24 m) | `Track.computeHeights`: `const w = Math.round((this.def.heightWindow ?? 24) / this.ds)` and `const maxStep = (this.def.maxGrade ?? 0.13) * this.ds` (LAYOUT Appendix C) | Without it the Cable Drop floats on two flagged bridges (s 2,775–2,777 and 2,859–2,891, pillars in the street, 7.8 m of fill) and every crossing melts into its ramps, so no street throws a car. | every existing route's `y` unchanged to 1e-6; Lantern has bridge samples only at 330–350 and 488–502 |
| E3 | `downhillCut?: number` (m/s; default 0) | `Track.computeRacingLine`, after its two passes: mark every sample with `Math.abs(curv) > 1 / 70` and `grade < -0.04`, and the 40 m before each (wrapping on circuits); then `v[i] = Math.max(6, v[i] - cut)` on the marked samples | The AI plans braking at 9.5 m/s² on flat ground, and its coasting band carries speed past the plan downhill: at the foot of Hydrangea Bends' 8.6–9.8 % legs the fastest car hits the hairpin walls about twice a lap. `downhillCut: 2` on Lantern (566 m of road: s 1,514–1,620, 2,183–2,291, 2,313–2,421, 2,441–2,593 and 2,885–2,967, the reservoir road, the Bends and the plaza corner) takes the Albatross pilot from 2.0 hits a lap to 0 and its rivals from 2.23 to 0.44 (Japan's lake circuit: 0.30), and the Gannet field's rivals from 0.94 to 0.60 (Japan: 0.53); the two pilots' two laps get 1.3 and 0.4 s faster (seven seeds, `critic2/out_e3var.txt` and `out_e3var3.txt`). Marking the Bends alone (under 40 m) left the rivals at 0.84 and 0.76. The Gannet pilot, clean without E3, then brushes the plaza corner's exit about once a lap (section 17.3). The first version, `gradeBrake` (braking at 9.5 − g × fall), moved planned speeds by under 1 m/s and changed no hit. | Lantern's planned speed exactly 2 m/s lower (floor 6) on the marked 566 m and unchanged elsewhere; every other route's `speed` unchanged |

The spans the city dresses (the base's `dressedSpans`; no engine pillars inside them, so none stand under the deck, in
the Brick Fort or in the slip): Fogline `{ 857, 1897, 'suspension-bridge' }`, `{ 3305, 3321, 'canal-bascule' }`,
`{ 3457, 3479, 'slip-bascule' }`; Lantern `{ 329, 351, 'slip-bascule' }`, `{ 487, 503, 'canal-bascule' }`.

### 2.4 Requests to the lead (each with its fallback; none blocks the build)

| # | Request | Owner | The city uses it for | Without it (Tier 1 ships this) |
|---|---|---|---|---|
| L1 | Accept the grades (section 5.5) | lead | the city's identity | `maxGrade: 0.16` on Lantern (one line), or the full 10 % redesign the lead would have to schedule |
| L2 | Accept gate 1 as the first race's early flight (section 11.1) | lead | Above the Fog opening the cup | swap Above the Fog and Lamplighter in the cup |
| L3 | (withdrawn: the crossings carry plate kickers that pass today's `validateRamps`; section 5.3) | | | |
| L4 | G-3, crest-aware AI braking (airborne spans are not braking road), and the AI's coasting band overshooting its plan downhill (`src/game/ai.ts`) | contract owner | rivals past the reservoir gate's lip, and every car over the Drop's foot crossing, which is light or airborne in the plaza corner's braking zone | with E3, 0.44–0.60 rival wall hits a lap remain, most of them past the reservoir gate's lip, and the Gannet pilot brushes the plaza corner's exit about once a lap (section 17.3) |
| L5 | Request 4: landings judged against the road's grade | contract owner | the clean-landing boost for the two hill kickers, which land on 13 % and 20 % falls | those landings are judged against level road and will mostly read as rough; the kickers still fly and their rings still pay |
| L6 | `RouteDef.lampZones` with per-zone `colour` and staggered pools | lead | road light pools | the city's own pools in `bay-glow` (section 8.3) |
| L7 | `setPieces` (+ `side`, C6) and `WingGateDef.look` | lead | replay shots of section 11.3, gate 1's look `{ yaw: -0.26, from: 0.1, to: 0.6 }` | the director's own shots |
| L8 | `ttSweep` (a route's trial look) | lead | the Lantern trial at noon | B6's copy of the first non-sunset event |
| L9 | One rival through gate 1 on every difficulty (LAYOUT 11), per-gate `rivalGap` | contract owner | the judge sees a rival fly first | the judge flies alone |
| L10 | `fogbank` in the shared fog chunk (ATMOSPHERE §5.3) | lead | the fog sea on every preset, free | the city's fog deck and sheets (section 10.3), 2 calls |
| L11 | `CityAudio.extra?(ctx, bus)` and a per-s `place` | lead | the foghorn, cable slap, gulls, sea lions | synthesized beds only |
| L12 | calm zones, `WeatherKey.wind`, whitecaps, glitter, skyglow, rainbow, road tint per span | lead | water and sky polish | the plain sea; a rainbow extra in Tier 2 |
| L13 | A drawn-crowd renderer (R3) | lead | every city's crowds | the city's own crowd extra (P7, Tier 1b); Tier 1 has the crowds' sound and clear ground but no figures |
| L14 | `G-4` sunset finish hold | contract owner | the sun settling between the towers after the flag | photo mode spot P1 and the trailer |
| L15 | (withdrawn with the Drawbridge Leap) | | | |

## 3. Look core (P2 builds it; everyone uses it)

### 3.1 Palette (sRGB) and roles

Adopted: LANDMARKS §2.4 (buildings, bridge, waterfront) and ATMOSPHERE §2.1 (ground, plants, water). The roles that
recur everywhere:

| Role | Colours |
|---|---|
| The bridge | oxide red `#b5402c`, shadowed red `#9c3424`, cables `#a53a29`, pier concrete `#b8b0a2`, tide band `#7f786c`, cable mouths `#2a2420`, walkways `#a19a8e` |
| Victorian body pastels (40 % of houses; the first seven 4.2 % each, the rest 2.1 %) | lavender `#b9a9d6`, mint `#a8d8c0`, butter `#f0dc8c`, rose `#e8a9a9`, sky `#a9c8e8`, cream `#f2e6c8`, sage `#b5c4a0`, coral `#e08a6a`, teal `#5e9c9a`, plum `#8c6a8c`, ochre `#d7a64e`, slate `#7f93a8` |
| Victorian muted bodies (60 %) | ATMOSPHERE §3.3's seven at 6/7 of its shares: stucco white `#e8e2d8` 19 %, sand `#d8c8a8` 12 %, grey-blue `#9aa6b0` 8.5 %, pale green `#c2cba8` 7 %, salmon `#d9a690` 5 %, slate `#8e96a0` 5 %, ochre `#c9a86a` 3.5 % |
| Victorian trim, roofs, glass | trim `#f7f4ee`, roof `#55514f`, shingle `#c9b8a0`, steps `#a39d94`, glass `#3b4352`, doors `#6b3b2e`, plinth `#9e978c` |
| Masonry | brick `#9a5040` / `#7a3d31`, stone `#cdbfa6`, sandstone `#d9bd94`, slate `#59606a`, verdigris `#6f9c8a`, dome `#c98f5d`, concrete `#c4bcae`, timber `#7b6650`, iron `#2f3438`, lantern glass `#9fb8c4` |
| Downtown greys | `#b9b6ae`, `#a9b1b8`, `#c7bba7`, `#8f9aa3`, `#d2c9b8`, `#9fa7a6`, `#b3a58f` |
| The tram | cream `#efe3c2`, bottle green `#2f5d46` |
| Light | city lamps `#ffc48a`, bridge sodium `#ffa54a`, windows `#ffcf8a`, aircraft lamps `#ff3020` |

### 3.2 Three materials for everything static (LANDMARKS §2.1, adopted with these limits)

- **`bay-solid`**: `MeshStandardMaterial` (flat shading) patched with `onBeforeCompile`; the atlas as `map`; vertex
  colour RGB tints the atlas. A per-vertex `aLight` (vec2) carries the light terms: `x` the window weight, `y` the
  flood weight. Emission = `uNight` × (`x` × atlas alpha (the window mask) × lit × `#ffcf8a` + `y` × `#ffd8a8` × 0.5),
  where lit = `step(hash3(floor(wp.x / 4), floor(wp.z / 4), floor(wp.y / 3.4)), uLitFrac)`: lit floors in patches,
  with ATMOSPHERE §9.3's `litFrac(hour)` (0.55 from 19.0 to 23.0, 0.3 from 1.0 to 5.0, 0 after 8.0). Wet darkening
  from the engine's `uWet` (`worldUniforms`); glass (`aSurf` 1) drops to roughness 0.3. Opaque; casts and receives
  shadows. The vertex shader drops (moves outside the clip volume) every vertex whose level (`aBlock & 3`) differs
  from `uBlockLod[aBlock >> 2]`: that is how the fabric shows one level per block (section 8.2). The fabric's shadows come from its L1
  meshes alone, drawn with the default depth material (no test, so every block's L1 house casts); its L0 tiles and
  far mesh cast none (section 8.2), so no custom depth material is needed.
- **`bay-cut`**: the same shader with `alphaTest: 0.5`, double-sided, for railings, the Warren web, hangers at L1,
  rigging and the deck's lateral bracing. Thin cards widen to at least 1.2 px on screen in the vertex shader
  (LANDMARKS' wire widening), so the hanger harp never shimmers away.
- **`bay-glow`**: one `InstancedMesh` of quads for every light in the city: camera-facing halos (lamp heads, lantern,
  lighthouse lamp, aircraft lamps, harbour lights) and flat pools on the road (section 8.3). Per instance: position,
  size, colour, kind (halo, pool, blinking halo), blink period, on-time and phase, and for pools yaw, stretch, pitch and
  roll (four `vec4` instanced attributes). Additive, depth-tested, no depth write, `polygonOffset` (−2, −4) so pools
  never flicker on the road, fogged, fades with `uNight`; pools fade out beyond 250 m. One draw, hidden
  (`visible = false`) while `uNight` < 0.01, so it costs nothing by day.
- **The lighthouse beam** is P3's own additive cone (one draw, Medium and up; Low shows the lamp's flash only).
- **One instance of each material** for the whole city, so the uniforms are set once a frame: `art/materials.ts`
  exports `lookExtras(track, ctx)`, which `art.ts` lists first; its first extra's `update` sets `uNight = smoothstep(0.15, 0.85,
  atm.lights)`, `uLitFrac = litFrac(atm.hour)` and `uTime`, with no allocation.
- **Rules:** no new post effects; no per-frame allocations (reuse vectors); no lettering in any cell; every material
  is created once and disposed by its owner extra.

### 3.3 The atlas (`bay-atlas`, painted on a canvas at load)

Adopted: LANDMARKS §2.2. One 2048² canvas, an 8 × 8 grid of 256 px cells, painted procedurally with mipmaps:
cells 0–7 Victorian (siding, shingle, bay windows, trim, doors, stoops, cornice, turret slate), 8–15 masonry (brick,
stone, granite seawall, slate roof, dome, verdigris, concrete, timber), 16–23 the bridge and steel (rivet plate, Warren
web, railing, bracing, cable wrap, lamp standard, girders, rust streaks), 24–31 downtown and the waterfront (four
facade grids, pier shed, campanile, boat hull, deck planks), 32–39 props (striped boom, tram, crowd cloth, lamp
glass, hedge, flower bed, bench, kerb), 40–47 street (brick paving, mortar, rails, crossings, cobbles), 48–63
reserved. RGB is greyscale detail the vertex colour tints (except the few painted cells); A is the window mask.
`ATLAS_CELL` names every cell. Painted in idle time after the first frame (about 150 ms); until then the materials use
a 1 × 1 white map. Tier 1 paints the cells its geometry uses; the rest (the boat hull, crowd cloth, hedge and the
like) stay flat grey until their Tier 1b parts land (section 15.8).

### 3.4 LOD, districts and the API P2 freezes first

**Distances** (LANDMARKS §8, adopted): `D0` 90 / 160 / 240 / 320 m and `D1` 380 / 650 / 850 / 1,100 m on Low / Medium /
High / Ultra. Heroes (the bridge, Pelican Island, the clock pier) show L0 within 0.9 `D1` (585 m on Medium), large
landmarks within 0.45 `D1`, small ones within `D0`. Low draws the bridge at L0 only within 190 m. Switching runs every
0.25 s with 8 m of hysteresis; nothing is built or freed while switching.

**The API, frozen and merged first (P2's first commit, before P3 and P4 start):**

```ts
// art/kit.ts: geometry in world or local coordinates, written straight into typed arrays
export class Kit {
  cell: number; tint: [number, number, number]; light: [number, number]; surf: 0 | 1;   // state for the next part
  block: number;                                      // the fabric's block id (section 8.2); 0 for everything else
  box(cx, cy, cz, sx, sy, sz, yaw?): this;            prism(...): this;   cylinder(...): this;
  quad(a, b, c, d): this;   card(a, b, width): this;  // card: a bay-cut strip (wire widening attribute)
  extrude(outline: [number, number][], y0, y1): this; transform(m: Matrix4): this;
  build(): BufferGeometry;   // indexed: position f32x3, uv f32x2, color u8x4 (RGB tint), aLight u8x2, aSurf u8,
}                            // aBlock u16 (block * 4 + level), aWide i8x3 on cards; no normals (flat shading)
// art/materials.ts
export function solid(): Material; export function cut(): Material;
export function lookExtras(track: Track, ctx: ExtrasContext): CityExtra[];   // the uniforms' extra, then the glow batch
export const LOOK: { uNight: { value: number }; uLitFrac: { value: number }; uTime: { value: number };
  uBlockLod: { value: DataTexture } };   // 512 x 1, R8: each fabric block's shown level (section 8.2); entry 0 is 0
// art/district.ts: one merged mesh per material per LOD; one LOD visible at a time
export interface DistrictDef {
  name: string; centre: [number, number, number]; radius: number;
  lods: { solid?: BufferGeometry; cut?: BufferGeometry }[];   // L0, L1 (and an optional L2)
  near(p: QualityPreset): number[];                            // switch distances: L0 within near[0], L1 within near[1]...
  shadows: 'near' | 'never';                                   // beyond the last, hidden
}
export const D0: Record<QualityName, number>;                  // { low: 90, medium: 160, high: 240, ultra: 320 }; D1 is p.sceneryDistance
export interface DistrictExtra extends CityExtra { level: number }   // -1 hidden, 0 = L0, 1 = L1...
export function district(def: DistrictDef, ctx: ExtrasContext): DistrictExtra;
export function lodLevel(d: number, near: number[], current: number): number;   // with 8 m of hysteresis
// art/glow.ts: one batch per track, shared by every module (a WeakMap keyed by the track)
export function glowFor(track: Track): Glow;
export class Glow {
  halo(x, y, z, size, colour, blink?: { period: number; on: number; phase: number }): void;
  pool(x, y, z, radius, colour, yaw: number, stretch: number, pitch = 0, roll = 0): void;   // on the road's plane, 3 cm up
  extra(ctx: ExtrasContext): CityExtra;   // one InstancedMesh (capacity 4,096), uploaded on its first update
}
```

`art.ts` (P1) calls, in order: `lookExtras`, `bridgeExtras`, `landmarkExtras`, `fabricExtras`, `atmosphereExtras`,
`crowdExtras`, each `(track, ctx) => CityExtra[]`. P1 stubs `art/materials.ts` with `lookExtras = () => []`; P2's API
commit replaces it. Every module adds its lights with `glowFor(track)` while it builds; the batch uploads them on its
first `update`, so the order of modules doesn't matter.

**Why no `BatchedMesh`:** headless SwiftShader (every test and measure run) lacks `WEBGL_multi_draw`, where a
`BatchedMesh` falls back to one draw per item. Merged meshes per district cost a few more calls but are predictable
on every machine (LANDMARKS' own fallback, §2.3).

## 4. Ground and water (P1)

### 4.1 The height function

Port `scripts/bayRegion.ts` (333 lines) verbatim to `region.ts`: imports become `../../core/rng` and
`../../core/math`; keep the seed `19370527` but **replace its comment** with "any fixed seed" (the comment points at the
real bridge). `bayHeight(x, z)` is the natural ground; `bayBiome(x, z)` the biome; the constants (`MARINA`, `CANAL`,
`LAGOON`, `SLIP`, `RESERVOIR`, `ISLAND`, `BRIDGE_X`, `GRID`, `GRID_BOX`, `GRID_HOLES`, `RAVINES`, `SADDLE`, the shores)
are exported for every package. The routes carry their own heights (`points.ts`), so the land only has to agree
with them under the road; `Track.ground` carves the rest.

### 4.2 Heights to pin (P1's test, ±0.3 m on the road, ±0.5 m on the land)

| Where | Value |
|---|---|
| Fogline start line (−1,116, −1,940), s 36 | road 112.4 |
| Fogline bridge deck at s 857 / mid-span (z −1,180) / s 1,897 | 52.4 / 56.0 / 52.1 |
| Fogline finish (−41.6, −605), s 3,726 | 5.0 |
| Lantern s 0 / 1,348 / 2,193 / 2,591 / 2,701 / 2,801 / 2,919 | 5.0 / 50.9 / 88.3 / 56.4 / 40.2 / 23.6 / 8.9 |
| The Old Reservoir: floor at (−195.6, −80), pond level, rim | 28, 31, above 31 just outside the pond |
| Pelican Island top (300, −1,460) | 38 |
| Headland Gully floor at its head (−1,300, −2,000); the Hollow's (−1,330, −455) | 64; 16 |
| Lantern Hill's top terrace (300, −20) | 88 |

### 4.3 Biomes and ground paint

**Biomes** (`bayBiome`): `water`, `headland`, `bluff`, `beach`, `park`, `waterfront`, `city`, `downtown`, `island`.

**Ground** (adopted: ATMOSPHERE §2.1–2.2, written through `ground()` instead of `paint`). P1's stub returns the base
colour per biome; P5 writes the rest in `ground.ts`:

| Biome | Base | Painted over it |
|---|---|---|
| headland | gold grass `#a89a5c` / sage `#7d8a5a` by noise | red chert outcrops `#7e4a3e` on slopes over 0.5, greywacke `#6f6a60` on cliffs, ice plant `#6f8a3e` near the shore with flowers `#c8407e` |
| bluff | gum litter `#5e5a45` / moss `#4f5d3a` | bark litter `#9c8a6a`, wet cliff `#5a5248` on the strait face |
| beach | sand `#d8c9a0`, dune grass `#b8b27a` | wet sand `#a89a7c` below 1.2 m, foam `#e8ecea` on the swash line (0.2–0.6 m) |
| park | lawn `#6f8f4a` / `#7f9c55` | mulch `#4a3a2e` in the beds, gravel paths `#c9bfa8` |
| city | stucco `#b9b1a6` | street asphalt `#5a5c5e` and sidewalks `#a9a49c` on the grid's street lines (within 7 m and 7–10 m of each `x = 300 + 120k` and `z = −80 + 110k`), backyards `#6c7a50` in the middle of each block |
| waterfront | paving `#a8a29a` / `#bab3a8` | seawall granite `#8c8f93` within 4 m of the seawall line and on the moles |
| downtown | paving `#9a978f` / `#8a8780` | |
| island | rock `#857d6e`, grass `#a3955e` | guano `#cfcabc` on the north cliffs |
| any | | the reservoir's brick lining `#8a4a3a` (ellipse radius 0.86–1.0 of the rim); silt `#5c6458` / `#4c564e` below 0 |

`veg`, `rock` and `tone` follow ATMOSPHERE §2.2's table. The ground under the road is the engine's.

### 4.4 Water

- `seaLevel: 0`: the Pacific, the strait, the bay, the marina basin, the canal, the ferry slip and the Lagoon are all
  the sea plane (LAYOUT §3's table). The Lagoon is **not** a body: it is open to the canal and a body 5 cm above the
  plane would fight it for depth (ATMOSPHERE §4.2).
- `waters`: the Old Reservoir pond only, `{ id: 'reservoir', kind: 'pond', level: 31, ellipses: [{ x: -195.6, z: -80,
  rx: 40, rz: 31 }], colour: '#3e5c55', calm: 0.6 }`. `waterAt(x, z)`: 31 inside the pond, 0 where `bayHeight < 0`,
  else `null`.
- `water: { colour: '#1f4b57', wind: 0.5, calm: 0.2 }` (ATMOSPHERE §4.1 without its `deep` and `roughness`, which the
  type doesn't have). Calm zones for the marina, canal, slip and Lagoon are L12.
- `trees(x, z)`: LAYOUT's `COVER` table × noise; `fine(x0, z0, x1, z1)`: true only over the water features, the
  reservoir, the canal, the slip and both ravines (their boxes from `region.ts`), so the brick basin, the cuts and the
  gullies keep their edges. LAYOUT's sketch also made the grid within 250 m of either route and the marina fine: 94 of
  Fogline's 568 near chunks, raising Medium's terrain from 248 k to 387 k triangles (Lantern 157 k to 261 k; High
  360 k to 622 k; `critic2/out_fine.txt`). The water features alone cost 270 k and 173 k (+9–10 %); the marina adds
  about 10–12 k more if its moles show gaps (`critic2/out_fine2.txt`). Within 170 m of the camera Medium's ordinary
  chunks already have 5.3 m cells, enough for the 16 m terraces, and the houses cover the ground beyond.

## 5. Routes and placements (P1)

Both routes' points come from `routes.json` unchanged (`points.ts`: 361 and 415 `{x, z, y}`; drop `w`). The route
recipe (`scripts/bayRoutes.ts`) is reference only. Road s values below are the route's own `s` (Fogline's race metre
= s − 36; Lantern's race metre = s).

### 5.1 Fogline Run (`baycity-fogline`, sprint, `theme: 'strait'`, `closed: false`)

```ts
export const fogline = (): RouteDef => ({
  id: 'baycity-fogline', name: 'Fogline Run', city: 'baycity', land,
  area: 'San Francisco: the headlands, the bridge, Fort Hill and the waterfront',
  theme: 'strait', closed: false, points: FOGLINE_POINTS,
  width: 12, barrier: 'concrete', checkpointSpacing: 330, minY: 4.5,
  maxGrade: 0.2, heightWindow: 9,                 // E1; section 5.5 has the lead's fallback
  dressedSpans: [                                 // the base's field: no engine pillars here
    { from: 857, to: 1897, dress: 'suspension-bridge' },
    { from: 3305, to: 3321, dress: 'canal-bascule' },
    { from: 3457, to: 3479, dress: 'slip-bascule' },
  ],
  startWing: 1,                                   // gate 1 is 76 race m after the line
  wingGates: [
    { launch: [-1191.5, -1940], land: [-1418.4, -1940], minSpeed: 18 },  // Headland Gully (keeps it open from the green light)
    { launch: [-1438.5, -500], land: [-1211.6, -500] },                  // the Hollow
  ],
  barrierZones: [
    { from: 0, to: 60, kind: 'none' },             // the viewpoint and the start crowd
    { from: 60, to: 554.7, kind: 'wood' },         // the headland road
    { from: 554.7, to: 857.4, kind: 'stone' },     // Fogline Bend and the north approach
    { from: 857.4, to: 1897.4, kind: 'guardrail' },// the bridge (the walls stay; the railing is the bridge's)
    { from: 1897.4, to: 2225.7, kind: 'stone' },   // the bluff
    { from: 2225.7, to: 2559.2, kind: 'wood' },    // round the Hollow
    { from: 2559.2, to: 3287.3, kind: 'stone' },   // Fort Hill Steps' retaining walls, the marina seawall
    { from: 3287.3, to: 3492.3, kind: 'guardrail' },// the canal bridge and the drawbridge
    { from: 3492.3, to: 4157.3, kind: 'none' },    // the finish promenade and the run-off (kerbs and bollards)
  ],
  driftZones: [
    { from: 544.7, to: 744.7, name: 'Fogline Bend' },
    { from: 1937.4, to: 2137.4, name: 'Anchorage Corner' },
  ],
  runoff: { stopAt: 220, legs: [{ len: 300, curv: 0, grade: 0 }] },
  closure: { style: 'trestle', extras: ['blocks'] },
  ...PLACEMENTS.fogline,                          // ramps, rings, crowds (5.3)
});
```

- `none` zones keep their collision wall (the engine's rule): nobody falls off this city.
- **Key places** (s): grid 0–36, gate 1 lip 112 → landing 444, Fogline Bend 545–745, both towers dead ahead 745, deck
  857–1,897 (north portal 1,027, mid-span about 1,377, south portal 1,727), Anchorage Corner 1,937–2,137, gate 2 lip
  2,212 → 2,544, Fort Hill Steps 2,559–3,056 (crossings at about 2,580, 2,740, 2,890; the kicker's lip at 2,890), waterfront
  3,056, canal bridge 3,305–3,321, the slip's drawbridge 3,457–3,479, finish 3,726, road end 4,157.

### 5.2 Lantern Hill Circuit (`baycity-lantern`, circuit, `theme: 'hills'`, `closed: true`)

```ts
export const lantern = (): RouteDef => ({
  id: 'baycity-lantern', name: 'Lantern Hill Circuit', city: 'baycity', land,
  area: 'San Francisco: the waterfront, the Heights and Lantern Hill',
  theme: 'hills', closed: true, points: LANTERN_POINTS,
  width: 11.5, barrier: 'concrete', checkpointSpacing: 310, minY: 4.5,   // 310: none in the Drop kicker's flight
  maxGrade: 0.2, heightWindow: 9,                 // E1 (5.5)
  downhillCut: 2,                                 // E3: the reservoir road, the Bends, the plaza corner (566 m)
  dressedSpans: [
    { from: 329, to: 351, dress: 'slip-bascule' },
    { from: 487, to: 503, dress: 'canal-bascule' },
  ],
  wingGates: [{ launch: [-304, -80], land: [-77.2, -80] }],   // the Old Reservoir
  barrierZones: [
    { from: 0, to: 300, kind: 'none' },            // the promenade and the start crowd
    { from: 300, to: 520, kind: 'guardrail' },     // the drawbridge and the canal bridge
    { from: 520, to: 805.6, kind: 'stone' },       // the marina seawall
    { from: 805.6, to: 1347.6, kind: 'wood' },     // Lagoon Rise and Sweep: the park's rail fence
    { from: 1347.6, to: 1791.1, kind: 'stone' },   // round the Old Reservoir
    { from: 1791.1, to: 2192.3, kind: 'none' },    // Ridge Street past Painted Row
    { from: 2192.3, to: 2590.4, kind: 'stone' },   // Hydrangea Bends' garden walls
    { from: 2590.4, to: 2918.2, kind: 'concrete' },// the Cable Drop: striped race blocks
    { from: 2918.2, to: 3222.4, kind: 'none' },    // the plaza and the promenade
  ],
  driftZones: [
    { from: 970.6, to: 1347.6, name: 'Lagoon Sweep' },
    { from: 2192.3, to: 2600.4, name: 'Hydrangea Bends' },
  ],
  ...PLACEMENTS.lantern,
});
```

- **Key places** (s): line 0 (x ≈ 47, z −605, heading west), the promenade kicker's lip 200, the slip's drawbridge
  329–351, canal bridge 487–503, Marina Corner,
  Lagoon Rise 746–880, Lagoon Sweep 971–1,348, the reservoir gate lip 1,484 → 1,815, Painted Row 1,830–1,900, Lantern
  Hill's top 2,193 (y 88.3), Hydrangea Bends' hairpins 2,295 / 2,425 / 2,545 (R 17.9), the Cable Drop 2,591–2,918
  (crossings 2,681 and 2,791; the kicker's lip at 2,680), the plaza corner 2,918, lap 3,212.9.
- **Barrier colours** (`kit.barriers`): `concrete` `#c9c4ba` with a red-and-white striped cap on the Drop's race
  blocks (`#b5402c`), `stone` granite `#8c8f93`, `wood` weathered `#8a7660`, `guardrail` galvanised `#9aa3a8`.

### 5.3 Placements (the contract's forms)

`routes.ts` exports `PLACEMENTS`. Every jump is a plate kicker (`style: 'plate'`, len 11, h 1.7: 2h/len 0.31). The
hill kickers sit on the downhill edge of a crossing's flat terrace, where the street drops away; the promenade's gives
the circuit a jump inside the first race's 150–600 m (the L2 fallback). Kickers have no `w`, so they span the asphalt.
All three pass today's `validateRamps` and `validateRings` (`critic2/out_kickers2.txt`). The bare crests stay unlisted
(`kind: 'crest'` would need G-1 and G-2, which aren't asked any more), and nothing jumps on the drawbridges.

```ts
const PLATE = (s: number): RampSite => ({ s, kind: 'kicker', len: 11, h: 1.7, style: 'plate' });
export const PLACEMENTS = {
  fogline: {
    ramps: [PLATE(2890)],                         // Fort Hill Steps' last crossing: race m 2,854, crest R 121 m
    rings: [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }],     // Gully, Hollow, Fort Hill
    crowds: [
      { s: 2040, side: 1 },               // Anchorage Corner, the outside of the drift
      { s: 2545, side: 1, size: 0.8 },    // the Hollow's landing bank
      { s: 2700, side: -1 },              // Fort Hill Steps' first crossing
      { s: 3180, side: -1, size: 0.8 },   // the marina seawall
    ],
  },
  lantern: {
    ramps: [PLATE(200), PLATE(2680)],             // the promenade, westbound; the Cable Drop's first crossing (R 66 m)
    rings: [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }],    // Reservoir, Promenade, Drop
    crowds: [
      { s: 1160, side: 1, size: 1.2 },    // Lagoon Sweep's lawn
      { s: 1910, side: 1, size: 1.5 },    // Painted Row Park
      { s: 2200, side: 1, size: 1.5 },    // the lantern garden atop Hydrangea Bends
      { s: 2791, side: 0 },               // the Drop's second crossing
      { s: 2960, side: 1, size: 2 },      // the plaza by the turntable
      { x: -195, z: -33, size: 2 },       // the Old Reservoir's lawn by the gatehouse
    ],
  },
} satisfies Record<'fogline' | 'lantern', Placements>;
```

- **At the lips** (planned speed; the least over the next 110 m; the nominal flight's highest point above the road):
  Fogline 2,890: 71.3 m/s, 71.3, 9.4 m (road 18.7 m, grade −6 %); Lantern 200: 74.9 m/s, 74.9, 9.4 m (flat);
  Lantern 2,680: 37.1 m/s, 37.1, 9.0 m (road 43.7 m, grade −9 %). No braking in the air on any of them.
- **Not adopted:** a second Fogline kicker on the middle crossing (2,740) also passes, but its flight zone would put
  most of Fort Hill's rows under the two-floor rule (section 8.1).

**Resolved rings** (`resolveRings`, ±0.2 m; radius 4.5 m default). The gates' rings fly over open ground; the kickers'
rings stand over their own roads with their bottoms 4.6 (Fort Hill), 4.9 (Promenade) and 4.5 m (Drop) above the road at
their station (`critic2/out_ringroad.txt`):

| Ring | Route | Position (x, y, z) | Yaw (rad) |
|---|---|---|---|
| Gully | Fogline | (−1305.6, 108.6, −1937.7) | −1.591 |
| Hollow | Fogline | (−1324.7, 56.8, −502.3) | 1.550 |
| Fort Hill | Fogline | (−840.0, 23.8, −581.6) | 1.822 |
| Reservoir | Lantern | (−190.6, 64.8, −77.7) | 1.591 |
| Promenade | Lantern | (−195.1, 14.4, −605.0) | −1.571 |
| Drop | Lantern | (300.0, 46.4, −342.1) | 3.142 |

**Flight zones** (`rampFlightZones`, top 12 m): Fogline 2,875–2,995; Lantern 185–305 and 2,665–2,785. `places.ts`
exports them as `FLIGHT_ZONES`, so every package plans its overhead and height rules to them.

**Unlisted crests stay in the road** (2,580 and 2,740 on Fogline; 2,791 on Lantern): physics throws cars off them,
they pay nothing, and every one lands on its own straight between walls.

**Data for requests that may land later** (`routes.ts` exports them; nothing reads them in Tier 1 except P4's lamps):
- `SET_PIECES` (L7): Fogline 112 glide `side: 1`, 1,027 tunnel, 1,377 crane, 2,212 glide `side: 1`, 2,890 low (a
  camera at the crossing's kerb: the car flies over it toward the marina); Lantern 200 low (the pack leaps at a camera
  on the promenade, the towers beyond), 1,484 glide `side: 1`, 2,290 crane, 2,680 tunnel. `GATE_LOOK` (L7): gate 1 `{ yaw: -0.26, from: 0.1, to: 0.6 }`.
- `LAMP_ZONES` (L6; P4 builds its posts and pools from it), all `side: 0`, staggered by half a spacing:

  | Route | from–to | Spacing | Colour | Post |
  |---|---|---|---|---|
  | Fogline | 882–1,872 (the deck) | 45 | sodium `#ffa54a` | the bridge's own standards (P2) |
  | | 2,559–3,056 (Fort Hill Steps) | 36 | `#ffc48a` | Hillcrest Lantern |
  | | 3,056–3,440 (marina waterfront, drawbridges) | 30 | `#ffc48a` | Seawall Standard |
  | | 3,640–4,056 (finish, run-off) | 30 | `#ffc48a` | Seawall Standard |
  | Lantern | 0–310 (promenade) | 30 | `#ffc48a` | Seawall Standard |
  | | 500–1,460 (marina, Lagoon Rise and Sweep, Ridge Street) | 36 | `#ffc48a` | Seawall to 805, then Hillcrest |
  | | 1,830–2,590 (Painted Row, Hydrangea Bends) | 25 | `#ffc48a` | Globe |
  | | 2,590–3,213 (the Drop, the plaza, the promenade) | 30 | `#ffc48a` | Hillcrest on the Drop, Seawall from 2,918 |

  The reservoir loop (1,460–1,830) stays dark. No lamp arm reaches over the road inside `FLIGHT_ZONES` (Fogline
  2,875–2,995; Lantern 185–305 and 2,665–2,785), nor anywhere else (section 8.3).

### 5.4 Route numbers to pin (P1's test; built with `new Track()` and the E1 and E3 fields)

| Number | Fogline | Lantern |
|---|---|---|
| Race length | 3,690.0 ± 2 m | lap 3,212.9 ± 2 m |
| Smallest radius | 43.3 m (s 312) | 17.9 m (s 2,393) |
| Steepest grade | ≤ 13.5 % (13.3 % at s 2,904) | ≤ 20.5 % (20.0 % at s 2,697) |
| Bridge samples | only 894–1,896, 3,306–3,320, 3,458–3,478 (± 4 m), each inside a dressed span | only 330–350 and 488–502 (± 4 m) |
| Gates | 112 → 444, span 227.3, apex 10.4 (± 0.3), minSpeed 18; 2,212 → 2,544, span 227.3, apex 7.3 | 1,484.4 → 1,814.5, span 225.4, apex 6.1 |
| Heights | section 4.2 | section 4.2 |
| Placements | `validateRamps` and `validateRings` return `[]`; flight zone 2,875–2,995; the rings of section 5.3 | `[]`; flight zones 185–305 and 2,665–2,785; the rings of section 5.3 |
| Checkpoints | none inside a listed ramp's [lip − 6, lip + 76] | the same (spacing 310; with 300 one falls at 2,701) |
| E3 | `speed` unchanged by it | 2 m/s lower (floor 6) on s 1,514–1,620, 2,183–2,291, 2,313–2,421, 2,441–2,593 and 2,885–2,967 (566 ± 6 m), unchanged elsewhere |
| Build time | `new Track()` < 300 ms in Node | < 300 ms |

**Today's pipeline for comparison** (no E1, `city/out_verify.txt`): Fogline identical except 13.0 % and apex 10.1;
Lantern 13.0 % with two unwanted bridges on the Drop (2,775–2,777 and 2,859–2,891, pillars in the street).

### 5.5 The grade deviation (request L1)

The brief's city test pins the steepest grade at ≤ 10 %. Measured with the real `Track` (`city/tenpct2.ts`,
`city/tenpct3.ts`, outputs `city/out_tenpct.txt`, `city/out_tenpct3.txt`):

| `maxGrade` / window | Fogline steepest, cost | Lantern steepest, cost |
|---|---|---|
| 0.20 / 9 m (**ships**) | 13.3 %; no unwanted bridge | 20.0 %; no unwanted bridge; fill ≤ 5.4 m |
| 0.16 / 9 m | 13.3 % | 16.0 % (s 2,629); no unwanted bridge; fill ≤ 5.4 m |
| 0.13 / 24 m (today's default) | 13.0 % | 13.0 %; a 38 m bridge over the street; fill 7.8 m |
| 0.10 / 9 m | **10.0 %** (s 2,602); Fort Hill's crests cut up to 4.4 m; no unwanted bridge | 10.1 %; a **318 m viaduct** (s 2,719–3,037) up to 16.9 m over the Drop |

- **Ship 0.20 on both** and ask the lead (L1). The Drop and Fort Hill's crossings are the city.
- **If the lead wants less:** Fogline `maxGrade: 0.1` (one line: Fort Hill keeps its crossings, flatter) and Lantern
  `maxGrade: 0.16` (one line). The test pins become 10.5 % and 16.5 %. Re-run `validateRamps` for the hill kickers (the
  crossings and the falls get flatter, the throws shorter).
- **A strict 10 % on Lantern** means redesigning the Drop (another street, or a switchback): not in this plan; the lead
  would have to schedule it (about 1 agent-day with re-verification).

## 6. The bridge (P2, `art/bridge.ts`)

### 6.1 The recipe (adopted: LANDMARKS §3, which already carries its §11.1 changes 1–6)

Port `lm/bridge.ts`. On x = −1,640, carrying Fogline s 857–1,897 (z −1,700 → −660). Heights "h" are metres above the
deck at a tower; every absolute height is read from Fogline's `Track` samples (deck 52.1–56.0), never hard-coded.

| Part | Numbers |
|---|---|
| Towers | at z −1,530 (s 1,027) and −830 (s 1,727). Pier: a concrete stadium 54 × 18 m, y −8 to 6, tide band `#7f786c` below 2.5, stepped cap 50 × 15 to y 8. Legs: chamfered octagons from the cap to h 97.8, centres x ±(17 − h·tan 2°), 5 → 3.5 m across, 6 → 4 m along; collars at h −7, 27, 48, 67, 84 (L0). Portal: a 3 m plate springing at h 14, crown h 22 (half-width 14.3), top beam h 27. Struts at h 27, 48, 67, 84 with crossed beams between (diamond plates at L0). Crown h 84–97.8: a deep beam pierced by the **oculus** (r 4.3, centre h 91.4; ring r 4.75 at L0; the hole stays open at every LOD), a 1.2 m cap beam, a centre aircraft lamp. Saddles on the leg tops (cable crest y 153.8) with aircraft lamps. Below the deck: a strut at h −6.5, one big X to the cap, a foot strut. |
| Anchorage gates | the road passes **through** them: bodies 40 × 30 m centred z −1,700 and −660; opening ±12.6 m × 7.0 m over the road; landward 20 m rise to +14, the 10 m facing the tower to +11; footings 3 m below the ground; band course +3.6 to +4.2 (L0); arched cable mouths 2.4 × 3.2 m at x ±13.5, 7.4–10.6 m up; lanterns on the landward corners (−1,640 ± 18.5, road + 16.6, z −1,713.5 and −646.5) |
| Main cables | x ±13.5, 0.9 m, `bay-cut` tubes with wire widening, `#a53a29`. Main span a parabola from the saddles (153.8) to 68.0 at z −1,180; side spans sag 1.714e-4·L². Heights (z → y): −1,685 61.3, −1,600 107.9, −1,530 153.8, −1,400 101.9, −1,180 68.0, −960 101.9, −830 153.8, −760 107.9, −675 61.2. Segments 18/72/18 × 8 sides (L0), 10/40/10 × 5 (L1) |
| Hangers | 128: 46 a plane in the main span at z −1,180 ± 7.5 + 15k, 9 a plane in each side span every 15 m out from the towers; open 4-sided prisms 0.34 m, top chord to 0.4 m under the cable, inner faces 13.33 m from the axis; `bay-cut` |
| Deck dress (`suspension-bridge`) | swept along the road's samples (stations 15 m at L0, 30 m at L1): walkways ±8.6 to 13.9 at +0.15 (`#a19a8e`), top chord 0.7 × 0.8 and bottom chord 0.7 × 1.0 at ±13.5, Warren web card −4.5 to −1.35, railing card ±13.9 +0.15 to +1.3, soffit at −1.0, lateral bracing card at −5.4; L1: a closed red band ±13.9, +0.15 to −5.5 |
| Lamp standards | 46: z = −1,180 + 45k (k −11 … 11) × both sides; 7.4 m poles at ±13.2 with 1.8 m arms to heads at ±11.6, 7.2 m up; not on Low |

**Colours:** oxide red `#b5402c` (shadowed `#9c3424`), pier concrete `#b8b0a2`, walkways `#a19a8e`, cable mouths
`#2a2420`. Wet darkens the red by 25 % × 0.3 (the material's `uWet`).

### 6.2 Fit with the engine

- E2 skips pillars on s 857–1,897; the road mesh's bridge skirt (±8.6) meets the walkways' inner edge (the kerb).
- The collision walls stay at hw + 3.0 = 9.0 (the `guardrail` zone); the railing at ±13.9 is visual.
- **Check entries** (P1's `checks.ts`, Fogline only, check-only, `y` = the highest road sample within 2 m of the centre):
  `bridge-portal` × 2 at (−1,640, −1,530) and (−1,640, −830), `rot: 0`, `arch: { half: 17, post: 3, clear: 14 }`
  (posts 5.0 m beyond the wall line); `anchorage` × 2 at (−1,640, −1,700) and (−1,640, −660), `rot: 0`,
  `arch: { half: 16.3, post: 3.7, clear: 7.0 }` (the post circles fill x ±12.6 to ±20; 3.6 m beyond the wall line).
  check-world puts arch posts along `(cos rot, −sin rot)`, so `rot: 0` spans x, across this north–south road.
- The piers, legs below the deck, the deck dress and the Brick Fort are **not** props: check-world's corridor test is
  two-dimensional and would see them as standing in the road. P2's own test checks them (6.4); `NO_SCATTER` keeps
  plants out of the gates' bodies and the fort.

### 6.3 Light

- **Deck lamps:** halos (2.2 m, sodium `#ffa54a`) at the 46 heads; pools on the road (`glowFor(track).pool`) at ±4.0 m
  under each head's line, radius 7, stretched 1.4 along the road. On Low the standards go but halos and pools stay.
- **Towers:** the legs' flood weight (`aLight.y`) is 1 at the pier cap falling to 0 at h 40, so at dusk the lower towers
  glow warm out of the fog (ATMOSPHERE §9.5's look, from LANDMARKS' vertex channel); the crowns stay dark.
- **Aircraft lamps:** the four saddles and two crowns, red `#ff2a1a`, 1 s on and 1 s off, the two towers half a period
  apart, 3 m halos, while night > 0.1. The gate lanterns `#ffc48a`.
- **No light on the cables**, ever (no necklace, no light art).

### 6.4 P2's own clearance test (every LOD, against Fogline's samples)

- Inside |lat| < 9.0 (the wall line): nothing above road + 0.2 except the portal undersides (≥ road + 14.0) and the
  gate lintels (≥ road + 7.0).
- Between 9.0 and 12.6: only the walkways (≤ +0.15), the railing (≤ +1.3), and lamp arms and heads (≥ +6.5).
- Legs ≥ 14.5 m, hangers ≥ 13.33 m and lamp poles ≥ 13.05 m from the axis; cable heights within 0.3 m of 6.1's table.
- The sunset's sight line: a ray from `GAP_SIGHT`'s eye (47, 7.6, −605) toward its target (−1,640, 131.0, −1,180) hits
  no bridge triangle at L0 or L1 (it passes about 63 m above the main cables at mid-span and 350 m from each tower).
- Triangles: whole bridge L0 12,696 and L1 4,068, ±10 %.

### 6.5 LOD and draws

One district for the whole bridge (`bridgeExtras` returns it): L0 while the camera is within 0.9 D1 of its bounding
sphere (585 m on Medium; Low 190 m), else L1, to the far plane. Two draws (solid, cut) and their two shadow draws.

## 7. Landmarks (P3)

### 7.1 What is built (adopted: LANDMARKS §5 with the changes in 7.2)

Each module returns one district (`DistrictDef`, L0 and L1) from `landmarkExtras`. Heroes switch to L1 at 0.9 D1, the
rest at 0.45 D1 (Medium 585 and 293 m), measured to the district's bounding sphere.

| District (module) | Contents (LANDMARKS section) | L0 / L1 tris |
|---|---|---|
| `west` (`landmarks.ts`) | the Brick Fort (5.3) at (−1,640, 8.8, −750), 50 × 80 m, 14 m walls, a 14 m mast with a plain red pennant; the headland viewpoint terrace (5.16) at (−1,100, 117.5, −1,959) with three coin telescopes; the Rotunda (5.4) at (−605, 13, −470), dome top y 51 | 1,334 / 612 |
| `waterfront` (`waterfront.ts`) | the clock pier and campanile (5.2: tower (130, 3.2, −655), top y 65.2, bar-mark clock faces); five finger piers at x 420, 540, 660, 780, 900 (5.14); the yacht club on the west mole (18 × 6 × 10 m); the sea-lion float (40 × 6 × 0.6 m at (−680, 0.3, −672)); the turntable and tram (5.13) at (300, 4, −632); the canal bridge (5.12); the slip's drawbridge (7.3) | about 4.4 k / 1.3 k |
| `marina boats` (`waterfront.ts`; **Tier 1b**) | 60 boats (5.15) in three rows of 20 at 22 m in x −880 to −462, z −770 to −690, kept 8 m clear of the float; one `InstancedMesh` bobbing and rolling (Medium and up; off on Low); anchor-light halos on 40 % | 1,920 |
| `heights` (`heights.ts`) | the Old Reservoir's gatehouse and coping (5.5, 7.2); Lantern Hill's lantern (5.6) at (300, 88.4, −20); the Tower Hill lookout (5.7) at (650, 70.5, −330); the Grand Hill hotels (5.8) at (352, 338) and (408, 318) | 1,058 / 414 |
| `skyline` (`skyline.ts`) | downtown's 39 towers (5.10), x 760–1,150, z −300 to 300; the Twin Summits mast (5.9) at (−360, 259.1, 1,360), top y 371.7, red and white bands | 2,464 / 1,996 |
| `island` (`island.ts`) | Pelican Island (5.1): cellhouse, lighthouse (lamp room y 55, top 58.5), water tower, dock shed, guardhouse ruin | 662 / 318 |
| the beam (`beam.ts`; **Tier 1b**) | the lighthouse's two opposite cones, 3.5° wide and 800 m long, one turn every 10 s, `#fff4d6`, opacity `0.07 · smoothstep(0.15, 0.7, lights) · (1 + 0.6·cover)`; 1 draw at dusk and night, Medium and up; on Low only the 7 m flash halo, which is all Tier 1 has on every preset | 48 |

### 7.2 Changes to LANDMARKS (settled here)

1. **The canal bridge's frame posts** stand at ±12.1 m (inner faces 11.6), not ±11.8: section 7.6's arch entry needs
   `half − post − wall ≥ 2.5` with the wall at 9.0 on Fogline.
2. **The reservoir's coping** leaves a 26.2 m gap centred on the glide line (no segment within 13.1 m of it), not
   LANDMARKS' 10.4 m: the glide's 2.5 m clearance at t 0.15–0.35 is the thinnest in the city (GAMEPLAY §3.2).
3. **The lookout** stands at (650, 70.5, −330), LAYOUT's table (LANDMARKS 11.1 item 17 asked).
4. **Tall things and the flight zones:** nothing over 10 m within 20 m of `FLIGHT_ZONES` measured to the corridor edge
   (the contract's §11.4); the operator houses are 9.0 m.
5. **No lettering anywhere**: the clock faces carry bar marks, the piers' bulkheads no numbers, the tram no boards, the
   fort's pennant no emblem, the hotels and downtown no signs.
6. **The tram's livery is cream `#efe3c2` and bottle green `#2f5d46`**; it never moves.
7. **The slip's drawbridge is dress only** (7.3): both leaves down and flush, no jump; the canal bridge's leaf is
   always lowered too.

### 7.3 The slip's drawbridge (`slip-bascule`)

The slip spans x −311 to −289 on the waterfront road (z −605, road y 5.0); its two 11 m leaves meet at x −300. Both
routes cross it on a dressed span with no engine pillars (Fogline s 3,457–3,479 eastbound, Lantern s 329–351
westbound). It is a working bascule at rest and carries **no ramp**: the Drawbridge Leap was dropped because New York
keeps the bascule jump (the lead's call, 8 December), and the city's jumps are on its hills (section 5.3).

- **Both leaves** lie flush with the road: side girders 0.6 × 1.5 m `#6a7f8a` at ±9.3, level, with a dark hinge line
  at each heel.
- Heel pits (concrete, 4 × 4.5 × 22 m) below each end; traffic booms **raised** (5.5 m striped arms, cell 36) on posts
  at ±12.9 with red lamps; operator houses at NE (−282, 5, −622) and SW (−318, 7, −588): brick, 6 × 5.4 × 6 m, white
  window band, hipped slate roof, top 9.0 m.

### 7.4 Night

Per ATMOSPHERE §9.6–9.7, through `aLight` and `glowFor(track)`: the clock faces `#fff1d8` (emissive), the belfry
flooded; the lantern's glass `#ffd08a` with a 6 m halo; the lookout's lantern room and a soft flood up its shaft; the
Rotunda flooded `#ffcf9a` from its base; the gatehouse lamp (1.2 m halo); the fort's six terrace lanterns; two dim
cellhouse windows; the hotels' windows (lit 0.65); harbour lights on the marina's mole heads (red at (−600, −805),
flashing 0.5 s in 4; green at (−470, −805), 0.5 s in 6); the mast's three aircraft lamps (y 296, 332, 369) and red
lamps on the campanile and the tallest downtown roofs, all 1 s on, 1 s off.

### 7.5 Cost

All landmarks at L0, the upper bound in any view: about 10.2 k triangles; at L1 about 4.7 k. Draws: 2 per district in
view (solid and cut); in Tier 1b the boats 1 and the beam 1 at night; shadows only for districts inside the shadow extent.

### 7.6 Check entries (P1's `checks.ts`; check-only kinds draw nothing in `buildProps`)

Both routes get every entry that stands within 720 m of them; `y` is explicit where noted.

| Kind | Where (x, z) | Size | Flags | Routes |
|---|---|---|---|---|
| `bridge-portal` | (−1,640, −1,530), (−1,640, −830) | arch half 17, post 3, clear 14 | `rot: 0`, `y` = road | Fogline |
| `anchorage` | (−1,640, −1,700), (−1,640, −660) | arch half 16.3, post 3.7, clear 7.0 | `rot: 0`, `y` = road (52.44, 52.10) | Fogline |
| `canal-frame` | (−443, −605) | arch half 12.1, post 0.5, clear 8.1 | `rot: π/2`, `y` 5.0 | both |
| `operator-house` | (−282, −622), (−318, −588) | r 3.6, h 9 | | both |
| `viewpoint` | (−1,112, −1,959), (−1,100, −1,959), (−1,088, −1,959) | r 6, h 2 | | Fogline |
| `rotunda` | (−605, −470) | r 21.5, h 38 | | both |
| `campanile` | (130, −655) | r 10.3, h 62 | `water: true` | both |
| `turntable` | (300, −632) | r 6, h 4 | | Lantern |
| `gatehouse` | (−195, −40) | r 4.2, h 8 | | Lantern |
| `lantern` | (300, −20) | r 2.3, h 14.5 | | Lantern |
| `painted-row` | x −14.5 + 11k (k 0–6), z −98 | r 5.5, h 13.2 | | Lantern |
| `lookout` | (650, −330) | r 8, h 50 | | Lantern |
| `crowd-stand` | every circle of every crowd group (section 11.4) | r 6, h 2 | | its route |

- The arch rule (`half − post − (hw + 3.0) ≥ 2.5`, a barrier other than `none` in front, ≥ 8.6 m from glide lines, the
  beam ≥ 6.5 m over the highest road under it) passes for all five arches on both routes; P1's test asserts each.
- Things not listed (the fort, the piers, the island, downtown, the mast, the hotels, every lot) are kept off by
  `NO_SCATTER` and checked by their package's own tests.

## 8. The city fabric, streets, lamps and palms (P4)

### 8.1 Lots and houses (adopted: LANDMARKS §4.1, §4.3 and §4.4, with these changes)

- **One generator draws the houses** (`lots.ts` places them, `art/houses.ts` builds them). ATMOSPHERE §3.3's
  instanced boxes are not built (section 14, row 1); its colour shares and its far city are kept.
- **The grid fill** is LANDMARKS §4.3 exactly: streets at `x = 300 + 120k` and `z = −80 + 110k` inside `GRID_BOX`,
  fronts 9 m from the street line, 18 m deep, widths 6.5–9 m, its keep rules 1–6, seed 1906 (72 % three storeys,
  55 % gabled, 60 % canted bays). Expect **6,092 lots in 177 blocks** (P4's test: ±2 %).
- **Bodies:** 60 % muted and 40 % pastel, by the shares in section 3.1 (a second hash of the lot seed). Trim
  `#f7f4ee`, flat roofs `#55514f`, gable shingle `#c9b8a0`, steps `#a39d94`, glass `#3b4352` (atlas alpha), doors
  `#6b3b2e`, plinths `#9e978c`.
- **The house** is `victorian()`: L0 124 triangles (production drops hidden bottoms and party walls), L1 33 (`lean()`),
  L2 5 (`rowStrip()`, one strip per block face, set 0.3 m behind the facade line so it never pokes through L1). Windows
  are atlas cells 0–4 with the glass mask in alpha, never geometry. The plinth steps with the slope (LANDMARKS' rule).
- **Fort Hill Steps** (`fortHillRows()`): lots on both sides of Fogline s 2,650–3,050, fronts at hw + 9.2 (16 + 2.6
  within 60 m of the crests at 2,580, 2,740 and 2,890), 16 m deep, the same plinth rule. They stand on
  `FORT_HILL_STRIP` (`places.ts`: 40 m beyond the corridor + 4 m on each side of that span), which `ground.ts` paints
  as `city` and where `trees.ts` grows nothing, so `region.ts` stays a verbatim port. A lot is dropped when any
  corner's ground is under 1 m or within 4 m of water. Expect about 36 lots (test: 30–42).
- **Height beside the flight zones** (the contract's §11.4, GAMEPLAY §2.4): inside `FLIGHT_ZONES`' road spans
  (Fogline 2,875–2,995; Lantern 185–305 and 2,665–2,785), a lot closer than 20 m to the corridor edge gets two floors and a
  flat front, so its top is at most 10 m above the lowest ground under it (at most 9.4 m by construction). The street
  stays lined; nothing tall stands beside a flight.
- **Keep-out boxes** (rule 6): Painted Row x −26 to 63, z −116 to −88; the lantern garden; the gatehouse; the
  turntable plaza; every check entry of section 7.6 grown by 2 m.

### 8.2 Drawing the fabric: tiles and a block mask

- **Tiles:** a 240 × 220 m lattice aligned to the grid's streets (edges at `x = 300 + 240k`, `z = −80 + 220k`), so a
  tile is 2 × 2 blocks. Everything P4 builds goes into the tile that holds its centre: about 50 tiles hold houses.
- **Blocks** are the LOD unit: the 177 grid blocks, Fort Hill's two rows, and one "street block" per tile for street
  dress that stands outside a lot block. Ids 1–511 (0 is "not fabric"); P4 assigns them in `lots.ts`.
- **Meshes, all in `bay-solid`:** per tile an L0 mesh (only its blocks within D0 + 60 m of the chosen route: built for
  this route, nowhere else) and an L1 mesh (all its blocks); one **far mesh** with every lot's L2 strip in the city
  (about 30 k triangles), drawn to the far plane. So the hills stay built from the bridge and the headland, where
  scenery cut at its distance would leave them bare (ATMOSPHERE §3.4's finding).
- **Levels per block,** every 0.25 s: `lodLevel(distance to the block's nearest lot, [D0, D1], current)` with 8 m of
  hysteresis, clamped to the levels that block has built (a block without L0 shows L1). The levels go into
  `LOOK.uBlockLod` (one byte each, `needsUpdate` only when one changed). Each vertex's `aBlock` is `block · 4 + level`;
  the material drops the vertices of a level its block isn't showing (section 3.2). A tile's L0 mesh is
  `visible` only while one of its blocks shows L0, its L1 mesh while any of its blocks is within D1 (its L1 vertices are
  dropped wherever a block shows L0, but it still casts that block's shadow); the far mesh is always on.
- **Building** (`art/fabric.ts`): before the first frame, the far mesh; then in 4 ms idle slices after it, every
  tile's L1, then the L0 tiles nearest the start first. Each slice ends at 4 ms; nothing is freed or rebuilt while
  driving. With `test` in the page's query (every playtest and measure run), every tile is built before the first race
  frame instead, so no shot catches a half-built city (still well inside Drive → racing's 15 s). Measured on Medium in Node (P4's test): all L1 ≤ 1.5 s of slices in total, Lantern's L0 ≤ 1.5 s.
- **Memory:** indexed quads, about 29 bytes a vertex (section 3.4's attributes). Lantern on Medium: L1 and L2 for all
  lots (about 230 k triangles) and L0 near the circuit (about 270 k): about 36 MB with indices; Fogline about 24 MB.
  P4's test sums the attribute and index `byteLength`s and fails above 40 MB on Medium.
- **Draws on Medium:** about 12–16 tile meshes in view at the worst views plus the far mesh; shadows come only from
  the L1 tile meshes inside the shadow extent (1–3, about 5–14 k triangles; L0 houses and the far mesh cast none).
  Section 12 carries the totals.

### 8.3 Lamps and pools

**Posts** (`lamps.ts`, pure; FixedProps from `kit.props.fixed`, drawn by `buildProps`): along each `LAMP_ZONES` entry
(section 5.3) except the bridge's, on both sides, the left at `from + spacing·k`, the right half a spacing later; each
post at lateral ±(`halfW[i]` + 7.4) on the road's outward normal (its 0.5 m footprint stays outside the corridor + 4
m). A post is skipped on a dressed span, where its centre's ground is water, inside a crowd stand, where a check
entry stands, or where its head comes within 2 m of `GAP_SIGHT`'s line (section 8.5; expected: Lantern's north post at
about s 45). Three original types (ATMOSPHERE §9.1's looks on LANDMARKS §6.3's types):

| Kind | Where | Post | Head | Halo |
|---|---|---|---|---|
| `lamp-globe` | Painted Row and Hydrangea Bends (Lantern 1,830–2,590) | 4.2 m fluted cast iron `#2c3a36`, 0.5 m square base | one opal globe 0.5 m `#fff4e0` at 4.4 m | 1.4 m |
| `lamp-hillcrest` | Fort Hill Steps, Lagoon Rise to Ridge Street (Lantern 805–1,460), the Drop (2,590–2,918) | 4.2 m fluted cast iron `#2c3a36` | a four-pane lantern 0.9 m, glass `#ffe2b8`, a pyramid cap, at 4.0–4.9 m | 1.6 m |
| `lamp-seawall` | the waterfront, the marina seawall, the promenade, the plaza, the finish | 6.0 m tapered post `#1f2a33`, a 1.6 m cross-arm along the road | two 0.45 m globes `#fff0d8` at 5.8 m | 1.2 m each |

Sizes (`FURNITURE_SIZES`): radius 0.6, heights 4.7, 4.9 and 6.4 m; 40–70 triangles each; no arm ever reaches over
the road (the heads stand at least 5 m beyond its edge), so the flight zones need no special case.

**Light** (`art/fabric.ts`, through `glowFor(track)`): a halo at every head, `#ffc48a`, `0.15 + 2.6·lights` as the
shared lamps; and one **pool** per post, on the road's own plane at that sample (pitch from the grade, roll from the
bank), centred at lateral ±(`halfW` − 2.5) on the post's side, radius 5, stretched 1.6 along the road, in the zone's
colour. The bridge's 46 pools are P2's (section 6.3). With request L6, the road shader's pools replace these and the
posts stay.

### 8.4 Streets (adopted: LANDMARKS §6.1–6.3, Tier 1 parts)

- **Hydrangea Bends** (Lantern 2,192–2,600; **Tier 1b**): clipped hedges 0.9 × 1.1 m (cell 44) edging the beds;
  brick-capped retaining walls 0.6–1.4 m (cells 43, 47) on the inside of each bend; pedestrian steps 2.4 m wide
  (cell 42) down both sides of the garden block, about 30 triangles per 10 m of fall. Everything keeps the corridor
  + 4 m (12.35 m). LANDMARKS' step strips at x 236–241 and 359–364 reach 8.35 and 6.28 m into the corridor
  (`critic/out_stairs.txt`), so the steps are trimmed to the corridor + 4 m and the strips are not in `NO_SCATTER`.
  The beds themselves are P5's `bloom` and ground paint (Tier 1). Plain asphalt (the brick tint is L12).
- **The Cable Drop's rails:** two tracks at ±2.3 m (gauge 1.07 m), each two 0.07 m rails and a slot, as strips 3 cm
  above the road, following its surface and bank exactly (from the `Track` samples, every 2 m), Lantern 2,590–2,918,
  then across the plaza to the turntable at (300, −632). Visual only; about 2 k triangles; in the tiles.
- **Kerbs and bollards** on every `none` zone (Fogline 0–60 and 3,492–4,157; Lantern 0–300, 1,791–2,192 and
  2,918–3,222): granite kerbs (cell 41) along the road's edge, and cast-iron bollards (`#2f3438`, 0.25 × 0.9 m, 12
  triangles) every 6 m on the wall line (hw + 3.0), so the invisible wall has something to stand for. L0 only.
- **Parked cars** (**Tier 1b**) on the grid's other streets: generic two-box stand-ins 4.3 × 1.8 × 1.5 m, 24 triangles, muted
  colours (`#6f7a80`, `#8c8478`, `#3f4a52`, `#a8a29a`, `#5d6b5a`, `#7a5a50`), one per 25 m of kerb by hash, at 90° to the
  kerb (wheels turned) on streets steeper than 12 %, else parallel; never on a race road, never within 60 m of a crest.
  No makes, badges or plates. L0 only (High: L1 too); none on Low.
- **Fences** (**Tier 1b**) round Painted Row Park (P4, in the Painted Row district) and the Reservoir's lawn (P3, `heights`), iron
  cut cell 45 in `bay-cut`.
- **Trolley wires** are Tier 2 (section 15.8).

### 8.5 Palms (`furniture.ts`; FixedProps, drawn by `buildProps`)

Canary date palms (ATMOSPHERE §3.1's shape at about 160 triangles: a ringed trunk, a knob, 10 two-sided fronds of 3
segments) at lateral ±23 m (behind the crowds at 13–20 m), every 14 m, the right side 7 m later: Fogline 3,056–3,440
and 3,640–3,790; Lantern 0–170 and 2,950–3,213. Scale `0.95 + hash·0.15`, yaw by hash; kind `palm`, radius 3.0,
height 11.5 m. A palm is skipped where a check entry, a crowd stand, a lamp post or water is, and where its trunk or
crown (4 m round the trunk's top) comes within 2 m of `GAP_SIGHT`'s line: the line to the towers crosses Lantern's north
row 7.5 m above the promenade about 70 m out, so that row starts at about s 110. Lantern's promenade rows end at s 170,
more than 20 m (to the corridor edge) from the promenade kicker's flight zone (185–305), so the 10 m rule holds;
Fogline's rows have no flight zone near them. `buildProps` merges
props per 400 m cell, as Japan's does, in `bay-solid`; it has no preset, so Low keeps every palm (about 76 a route,
12 k triangles at most in view).

### 8.6 Painted Row (adopted: LANDMARKS §4.2, as written)

Seven hero houses on Ridge Street's north side, x −20 to 57 (11 m each), facade line z −93.7 (bays, porches and
cornices end at −92.4), 18.3 m deep, plinth 2.0 m, three storeys, gable tips 13.2 m; the colourway table (lavender,
mint, butter, rose, sky, cream, sage bodies; accents `#6a4a7a`, `#3f6f55`, `#b8862e`, `#8a3a48`, `#3a5378`, `#3f7f7f`,
`#5b6e3e`; houses 3 and 6 flat-fronted); the east house's turret at (57.2, −95.1), r 2.0, 11.5 m, cone r 2.5 × 5.2 m
to y 84.6; porch posts, roofs, friezes, finials, gable sunbursts. Its own district: L0 2,008 triangles within 0.9 D1,
L1 about 300 beyond; the park's iron fence in `bay-cut`; porch lamps (0.8 m halos `#ffd6a0`) lit whenever `uNight` >
0.1. The seven check entries (section 7.6) keep everything else off it.

## 9. Nature: scenery and ground paint (P5)

### 9.1 Four kinds (ATMOSPHERE §3.1, with `palm` moved to props and `bloom` added)

| Kind | Shape (ATMOSPHERE §3.1) | L0 / L1 tris | Height at scale 1 | `radius` | `bands` (TV blockers) | Shadow |
|---|---|---|---|---|---|---|
| `cypress` | Monterey cypress: a short leaning trunk, two limbs, flat "tables" | 192 / 64 | 8.3 m | 3.3 | `[[0.5, 0, 3], [3.2, 3, 10]]` | yes |
| `eucalyptus` | blue gum: a tall pale trunk, peeling bark colours, four loose lobes | 132 / 44 | 27.6 m | 3.0 | `[[0.4, 0, 13], [2.6, 13, 33]]` | yes |
| `scrub` | four low mounds | 80 / 40 | 1.1 m | 1.5 | none | no |
| `bloom` | the hydrangea beds: two leaf mounds `#8aa070` under three round flower heads built white, so they take the instance colour (L1: one of each) | 100 / 40 | 1.0 m | 1.2 | none | no |

Why: `pick` gets no road distance, yaw or tint (section 2.2), so the beds can't be told apart from the headland's
scrub by tint; they get their own kind, which grows in one 128 × 120 m block only (1–2 draws). Palms need exact rows,
so they are props (section 8.5). The engine supplies rotation, so ATMOSPHERE's downwind cypress lean is dropped (its
own fallback).

### 9.2 Where they grow (`trees.ts`)

`places.ts` (P1) exports `roadNear(x, z)`: the distance to the nearer route's centreline, from a 10 m `Uint8Array`
grid over x −2,600 to 1,400 and z −2,400 to 1,000, capped at 255 m, built on first call (pure; < 60 ms in Node). With
it, ATMOSPHERE §3.2's rules survive the real `pick`:

```ts
const folds = (x: number, z: number) => Math.sin(x * 0.011 + Math.sin(z * 0.007) * 2.1) * Math.cos(z * 0.013 - x * 0.004);
const inBeds = (x: number, z: number) => x > 236 && x < 364 && z > -192 && z < -72;   // GRID_HOLES[0]
type Rule = [kind: string, nearM2: number, farM2: number, when?: (x: number, z: number, road: number) => boolean];
const FILL: Record<string, Rule[]> = {          // m² per item within 150 m of a road, and beyond (Infinity: none)
  headland: [['scrub', 300, Infinity, (x, z, road) => road < 60], ['cypress', 1400, 3500, (x, z) => folds(x, z) > 0.25]],
  bluff: [['eucalyptus', 450, 900]],
  beach: [['scrub', 500, Infinity]],
  park: [['bloom', 90, Infinity, (x, z) => inBeds(x, z)], ['cypress', 700, 2000, (x, z) => !inBeds(x, z)]],
  // water, waterfront, city, downtown, island: nothing (the fabric, the palms and the island's own trees)
};
export function pick(biome: string, x: number, z: number, h: number, _slope: number, r: number): string | null {
  if (h < 1 || noScatter(x, z)) return null;
  const road = roadNear(x, z), area = road < 150 ? 42.25 : 196;   // the engine's cells: 6.5 m near, 14 m far
  let lo = 0;
  for (const [kind, near, far, when] of FILL[biome] ?? []) {
    if (when && !when(x, z, road)) continue;
    const p = area / (road < 150 ? near : far);
    if (r >= lo && r < lo + p) return kind;
    lo += p;
  }
  return null;
}
```

**`NO_SCATTER`** (`places.ts`; `noScatter` tests it): the Brick Fort (x −1,670 to −1,610, z −795 to −705); both
anchorage gates (x −1,662 to −1,618; z −1,717 to −1,683 and −677 to −643); the viewpoint terrace (x −1,125 to
−1,075, z −1,975 to −1,943); the Old Reservoir's basin (ellipse at (−195.6, −80), radii 51.75 × 40.25); the Rotunda
(circle r 30 at (−605, −470)); the lantern garden (r 25 at (300, −20)); the lookout (r 15 at (650, −330)); the
turntable plaza (r 20 at (300, −632)); `FORT_HILL_STRIP`. Hydrangea Bends' steps take no strip in Tier 1 (they are
Tier 1b, trimmed to the corridor + 4 m, and P4 adds their strips with them: section 8.4). The engine's own `propBlocks` keep plants off every FixedProp and check entry, and its clearance
tests keep them 4 m off the corridor and 8.6 m off glide lines.

**Scale** (`scale(kind, v, far)`): cypress `0.8 + 0.5v` (6.6–10.8 m), eucalyptus `0.9 + 0.35v` (24.8–34.5 m), scrub
`(0.7 + 0.8v) · (far ? 1.3 : 1)`, bloom `0.8 + 0.4v`. **Drop** (`drop(kind, scale, slope)`): trees `0.1 + 0.46 ·
slope · scale`, scrub and bloom `0.05 + 0.6 · slope · scale`, so no trunk floats on the headland's slopes.

**Colours** (`sceneryColour(kind, t, out)`; the instance colour multiplies the vertex colours, so scrub and the bloom
heads are built white):

| Kind | By `u = t` |
|---|---|
| cypress, eucalyptus | a grey multiplier `0.86 + 0.28u` (ATMOSPHERE's bark and crown colours are in the vertices) |
| scrub | coyote brush `#56643a` (u < 0.35), sage `#8a9068` (< 0.65), dry gold `#b9a464` (< 0.9), ice plant in flower `#c8407e` (< 0.96), nasturtium `#e8873a` |
| bloom | hydrangea blue `#7d9be0` (u < 0.5), hydrangea pink `#e08cb4` (< 0.85), white `#e6e6e0` |

**Placed at density 1** by the engine's own `placeScenery` with this `pick` (`critic2/out_scenery3.txt`; ATMOSPHERE
§3.4's counts came from its own placer and don't hold): Fogline 1,448 (eucalyptus 863, cypress 291, scrub 261, bloom
33); Lantern 266 (eucalyptus 157, cypress 55, bloom 54; 257 and 45 while the stairs' strips were in `NO_SCATTER`,
`critic/out_scenery.txt`). Clearance violations: none on either route. Lantern is mostly city and water, so it stays far under the
shared suite's default `minItems` of 1,000: the kit sets 150 (section 2.2). P5's test runs `placeScenery` for both
routes at density 1 and pins each route's count of each kind within ±25 % of these.

### 9.3 Ground paint (`ground.ts`, the full version of section 4.3's table)

ATMOSPHERE §2.1–2.2 through `ground(x, z, h, ny, roadDist, theme, out)`: the base colour by biome and noise, the
overlays in section 4.3 (chert outcrops on slopes over 0.5, ice plant near the shore, wet sand and foam lines, mulch
and gravel paths in the parks, the grid's street and sidewalk lines and backyards in the `city` biome, granite along
the seawall, guano on the island's north cliffs, the reservoir's brick lining, silt below 0), and `veg`, `rock` and
`tone` by ATMOSPHERE §2.2's table. Also: `FORT_HILL_STRIP` paints as `city`; the hydrangea beds' mulch is dotted
`#7d9be0` where a fixed noise `f > 0.75` and `#e08cb4` where `f < −0.75`, so the beds read even on Low, where few
blooms survive the density test. Pure and allocation-free (it runs once per ground vertex).

## 10. Sky, horizon, fog, weather, night, life and sound (P1 data, P6 art)

### 10.1 The sky (`sky.ts`, P1)

`SKY: CitySky = { fogScale: 1, keys: [...] }`: ATMOSPHERE §5.1's twelve tints exactly (the `h: 0` to `h: 24` list in
its first code block), without its `lamp` field (not in the type; the lamp colours live in `LAMP_ZONES` and the
lamp kinds). Events set `baseCloud` 0.15–0.35: the marine layer is the fog bank, not cloud. The weather keys
(`MARINE_LAYER`, `SQUALL`) and `clear(cloud)` are GAMEPLAY §1.2's, in `sky.ts` (written out in section 11.1;
`events.ts` imports them).

### 10.2 The horizon

- **North, the backdrop** (`sky.ts`'s `BACKDROP`, which `index.ts` uses): `{ kind: 'volcano', x: -2600, z: -9500, height: 780, radius: 6000, profile:
  1.4, crater: 240, snowline: 2, segments: [[32, 8], [64, 12], [96, 16]] }`. The built `BackdropDef` has only
  `'volcano'` (LAYOUT's `'ridge'` doesn't exist): profile 1.4 gives LAYOUT's broad coastal mountain, `snowline: 2`
  means no snow (snow starts above twice the height), and a 240 m crater makes a rounded summit about 22 m below
  the peak with an uneven rim, invisible from below; `crater: 0` would stack the summit ring's 28 m rim jitter on the
  axis as a spike.
- **East, the East Bay hills** (P6, `horizon.ts`): a camera-centred band at 0.95 × the preset's far plane (it
  follows the camera in `update`, no allocation), over bearings 20° to 165° in 128 segments (256 triangles, 1 call),
  its foot at −0.3° and its crest `crest(b) = (1.9 + 0.45·sin((b − 20)·0.061) + 0.2·sin((b − 20)·0.173 + 1.3)) ·
  smoothstep(20, 30, b) · (1 − smoothstep(155, 165, b))` degrees, the band's height scaled with its radius so the
  angles hold on every preset. It writes depth, so the sky never paints over it, and everything nearer covers it.
  Colour `mix(fogColor, #5a6478, 0.45)` by day, `mix(fogColor, #141526, 0.6)` at night with the far shore's lights
  at its foot (`night · step(0.62, hash(floor(b·25)))` in `#ffb870`, each twinkling `0.7 + 0.3·sin(3t + 6.28·hash)`).
- **West:** the Pacific to the horizon; **south:** the city's own hills and the mast. **Skyglow** waits for L12: the
  night keys' warm horizon (`#35283e`) carries it.

### 10.3 The marine layer (P1 `sky.ts` data, P6 `fog.ts`)

- **`FOG`** (pure): `cover(hour, rain)`: keys 0 → 1, 9.5 → 1, 12.0 → 0.15, 16.0 → 0.15, 17.8 → 0.4, 18.9 → 1, 24 → 1,
  smoothstep between them, times `1 − rain`. The east edge `edge = −1900 + 800·cover` (soft over ±200 m); the strait
  band z −1,800 to −760 (soft over 60 m at both sides); the top `top = 32 + 10·cover`, rippled ±3 m by noise. Above
  the Fog starts at cover 0.4 and ends at 1; dusk, night and dawn are full; noon is 0.15 (offshore).
- **The fog deck, on every preset** (1 call; the fallback for L10's `fogbank`): three stacked layers at `top − 8`,
  `top − 4` and `top` of one 48 × 20 grid over x −3,000 to −700, z −1,860 to −760 (5.8 k triangles). Each vertex
  carries the ground height under it (`aGround`, from `bayHeight` at build). Alpha = ATMOSPHERE §5.3's outline mask
  (`bm`, the edge and band above) × `smoothstep(0, 0.2, cover)` × `(0.55 + 0.45·noise(xz − drift))` × `(1 −
  smoothstep(layerY − 12, layerY − 2, aGround))` (no hard line where the cliffs dip into it) × `smoothstep(20, 80, d)`
  (never a wall in front of the camera) × 0.5 / 0.7 / 0.9 by layer. Colour `mix(dwBankShade, dwBankLit, layer)`, with
  `dwBankLit = mix(fogColor, cloudLit, 0.6)` and `dwBankShade = mix(fogColor, cloudShade, 0.55)` (ATMOSPHERE's table
  is the check); at night the top layer adds `#ffa54a × 0.35 × night × exp(−|x + 1640| / 60)`, the deck lamps on the
  fog. The drift adds `(0.97, 0.26) × 1.8 m/s × dt` on the CPU. Transparent, no depth write, fogged.
- **The sheets** (Medium 12, High 24, Ultra 32; 1 call): LAYOUT's soft 300 × 120 m sheets of a 128² canvas noise,
  instanced; `round(count·cover)` shown, all west of `edge + 150`, between `top − 6` and `top + 2`, a third stood up as
  billows along the edge, drifting east; plus, in Tier 1b, four 60 × 30 m wisps (Medium and up): two in Headland Gully at
  (−1,300, 45, −1,800) and (−1,300, 30, −1,700), two in the Hollow at (−1,330, 24, −520) and (−1,330, 14, −620), all
  far below the glides. Tops `dwBankLit`, undersides `dwBankShade`, the night glow near the deck; alpha discarded
  under 0.02; faded within 80 m of the camera.
- **Checks** (P6's test, ATMOSPHERE's `atmo/fogcheck.ts`): at cover 1 Fogline's road is at least 10.3 m above `top`
  (7.3 m above the ripple's crest) inside the outline, the least at s 872; Lantern never enters it; the outline stays 155 m off the waterfront road (z −605) and clear
  of the Brick Fort. At Between the Towers' deadline (18.80 h, cover 0.99: edge x −1,111, top 41.9 m) `GAP_SIGHT`'s line
  stays at least 30 m above the ripple's crest and the sheets' tops wherever it is over the outline (32.8 m at the
  soft east edge, x −911, where the line is 77.7 m up), so from the eye the bank is at most 2.2° up and never reaches
  the sun's lower limb (2.45°).

### 10.4 Weather

- **The squall** (Squall Line): the shared storm colours; rain streaks (P6 `rain.ts`, `tyreFx`'s `Particles` pattern:
  a 60 × 30 × 60 m box on the camera, 0.02 × 0.9 m quads falling 9 m/s and slanting 6 m/s toward 105°, `#c8d0d8` at
  0.22; Low 400, Medium 1,200, High 2,000, Ultra 2,600, the draw range × `rain`; 1 call); the bank lifts through
  `cover · (1 − rain)`; the lamps come on through the engine's `lights = max(lights, 0.6·cloud)`. No lightning.
- **The marine layer's drip** is `wet` 0.25 (the road shader's damp), not particles.
- **The rainbow** over Pelican Island at the squall's end is Tier 2 (section 15.8; ATMOSPHERE §7.3's GLSL in a
  sky-band extra), or L12.
- **Wind** is the engine's (L12 adds `WeatherKey.wind`); nothing here depends on it.

### 10.5 Night, all in one place

| What | Who | Section |
|---|---|---|
| Lit windows in patches by `litFrac(hour)` | P2's material, P3/P4's `aLight.x` and the atlas's glass mask | 3.2 |
| The towers' warm flood, deck lamps, aircraft lamps, gate lanterns | P2 | 6.3 |
| Clock faces, lantern, lookout, Rotunda, gatehouse, fort, cellhouse, hotels, harbour lights, the mast (the beam: Tier 1b) | P3 | 7.1, 7.4 |
| Street lamps and pools, porch lamps | P4 | 8.3, 8.6 |
| Neon pictograms, the far shore's lights, the fog's glow | P6 | below, 10.2, 10.3 |

**Neon pictograms** (P6 `night.ts`; ATMOSPHERE §9.4's places, its words replaced by pictures, section 13): one
merged mesh of sign quads over a 1,024 × 512 single-channel canvas atlas (8 × 4 cells of 128 px) of tube-line
pictures drawn with `lineWidth` 6 and round caps, each sign coloured by its vertices; the six hero signs in Tier 1, about 60 signs once Tier 1b's blades are in, 0.3 k
triangles, 1 call; emissive `0.08 + night·2.4` × the colour, and 35 % of the colour by day.

| Sign | Where | Picture | Colour |
|---|---|---|---|
| The taller hotel's roof sign, 12 × 6 m | Grand Hill (380, 147–153, 330), facing north-west | a gull with its wings spread | `#ff4a3a` |
| The clock pier's shed, 6 × 2.5 m | its south face (z −665), x 160–180, y 12 | a fish | `#5ab4ff` |
| The yacht club, 3 × 3 m | the west mole (x −910), facing the basin | a sailboat | `#7cf0c0` |
| The turntable's kiosk, 1.2 m | (300, 4, −632) | a bell | `#ffd24a` |
| The plaza's blade | the fabric house nearest Lantern s 2,950, on the left | a cup with rising steam; the steam drops out for 0.08 s three times every 7 s | `#4ad8ff` |
| Ridge Street's blade | the corner house at Ridge Street's crossing at x 180, north side | a lantern | `#ffe8c0` |
| **Tier 1b:** blades on 1 in 12 houses within 40 m of Ridge Street (Lantern 1,791–2,192), Fort Hill Steps (Fogline 2,559–3,056) and the waterfront's blocks, by hash | 0.6 × 2.4 m double-sided panels 4 m up at the front corner, perpendicular to the front | a cocktail glass, a crab, an oyster, a bowl, a teapot, a star | `#ff3a5c`, `#ff5ad0`, `#ffb020`, `#ff6a3a`, `#c8a0ff` |

The blades come from `bladeLots(track)` in `lots.ts` (P4's pure generator), so they are Tier 1b: P6's Tier 1 needs
nothing of P4's. The hotel's sign was a crescent moon and a star; that is a faith's and several nations' emblem, which
section 13 rules out, so it is a gull.

### 10.6 Small life (P6 `life.ts`; Tier 1b)

- **Birds:** ATMOSPHERE §8.1 as written: one `InstancedMesh` of 6-triangle gulls and pelicans whose paths run in the
  vertex shader (no CPU per frame); the seven flocks (both towers, the marina, the clock pier, the headland cliffs,
  the seawall perch, the pelican lines at 5.6–8.0 and 17.0–20.5 h); Low 16, Medium 40, High 64, Ultra 80; 1 call.
- **Sea lions** (Medium and up): 10 (High and Ultra 14) on P3's float at (−680, 0.3, −672), about 40 triangles each,
  `#5a4636` dry and `#3e2e22` wet, one head raised every 4–9 s; 1 call.
- **Eucalyptus leaves** (Medium and up): `Points` while the camera is on Fogline's bluff (s 1,897–2,559), ATMOSPHERE
  §8.3's numbers (120 / 220 / 300); 1 call.
- **Spray and steam** (Medium and up): ATMOSPHERE §8.4's places and numbers (160 / 240 / 320); 1 call.
- All of it is Tier 1b (section 15.8): the city reads without it. Once it is in, it is first in the cut order
  (section 12.5).

### 10.7 Sound (`audio.ts`, P1)

`{ places: ['strait', 'hills'], place: (r) => (r.theme === 'strait' ? 'strait' : 'hills'), beds: (r) => (r.theme
=== 'strait' ? { water: 0.14, trees: 0.5 } : { water: 0.08, trees: 0.3 }) }`. There are no baked `amb_strait` or
`amb_hills` files; the synthesized beds play (the brief allows it). ATMOSPHERE §10.2's foghorns, cable hum, bells and
gulls need L11 and are Tier 2 at most. No test makes a sound: the audio bus never starts in tests, and browser runs
are muted.

## 11. Events, radio, cameras and crowds (P1 data; P7 times the targets)

### 11.1 The Strait Cup (adopted: GAMEPLAY §1, §1.2 and §1.3)

```ts
// sky.ts (pure; events.ts, the tests and the art import these)
export const clear = (cloud = 0.2): WeatherKey[] => [{ t: 0, wet: 0, rain: 0, cloud, fog: 0 }];
export const MARINE_LAYER: WeatherKey[] = [ /* GAMEPLAY §1.2, three keys, verbatim */ ];
export const SQUALL: WeatherKey[] = [ /* GAMEPLAY §1.2, five keys, verbatim */ ];
/** The sun goes down between the bridge's two towers, seen from the circuit's chase eye on the line: GAP_SIGHT
 *  (places.ts) runs from (47, 7.6, -605) to (-1640, 131.0, -1180), 63 m above the main cables' sag at mid-span.
 *  tod.ts sunToward gives this hour and yaw for it; a test checks they still agree. */
export const SUNSET_GAP = { hour: 18.801, yaw: 0.401 };
// events.ts
const ALL = ['A', 'B', 'C', 'D'];                 // every class, as Japan's
export const EVENTS: EventDef[] = [
  { id: 'baycity-above-the-fog', name: 'Above the Fog', type: 'sprint', route: 'baycity-fogline', laps: 1,
    sweep: { from: 17.8, to: 18.9, weather: clear(0.2), sunYaw: 0, baseCloud: 0.2 },
    classes: ALL, rivals: ['mags', 'nyx', 'dario', 'celeste', 'rook'], pace: 1,
    targets: [0, 0, 0, 70000], reward: 3000, blurb: '…' },
  { id: 'baycity-marine-layer', name: 'Marine Layer', type: 'drift', route: 'baycity-lantern', laps: 2,
    sweep: { from: 6.0, to: 6.9, weather: MARINE_LAYER, sunYaw: -0.35, baseCloud: 0.35 },
    classes: ALL, rivals: [], targets: [6000, 12000, 19500, 31500], reward: 3500, blurb: '…' },
  { id: 'baycity-squall', name: 'Squall Line', type: 'sprint', route: 'baycity-fogline', laps: 1,
    sweep: { from: 15.8, to: 16.6, weather: SQUALL, sunYaw: 0, baseCloud: 0.3 },
    classes: ALL, rivals: ['dario', 'celeste', 'rook', 'pia', 'nyx'], pace: 1,
    targets: [0, 0, 0, 73500], reward: 4500, blurb: '…' },
  { id: 'baycity-between-the-towers', name: 'Between the Towers', type: 'sunset', route: 'baycity-lantern', laps: 2,
    sweep: { from: 18.0, to: SUNSET_GAP.hour, weather: clear(0.15), sunYaw: SUNSET_GAP.yaw, baseCloud: 0.15 },
    classes: ALL, rivals: [], targets: [216000, 194500, 180000, 168000], reward: 6000,
    deadline: SUNSET_GAP.hour, blurb: '…' },
  { id: 'baycity-lamplighter', name: 'Lamplighter', type: 'circuit', route: 'baycity-lantern', laps: 3,
    sweep: { from: 19.1, to: 19.8, weather: clear(0.25), sunYaw: 0, baseCloud: 0.25 },
    classes: ALL, rivals: ['nyx', 'mags', 'celeste', 'dario', 'pia'], pace: 1,
    targets: [0, 0, 0, 253000], reward: 12000, blurb: '…' },
];
export const CUP_ORDER = EVENTS.map((e) => e.id);   // the L2 fallback swaps the first and the last
export const CHAMPIONSHIPS: Championship[] = [{
  id: 'baycity-cup', name: 'Strait Cup', classes: ALL, unlock: 0, events: CUP_ORDER, bonus: 15000,
  blurb: 'Five races round the bay: above the fog on the strait, down the steepest streets of the tour, and into the night under the lamps.',
}];
```

- **Blurbs** are GAMEPLAY §1's, verbatim, but for the sunset's, which is new: "Look out past the marina: the sun is
  going down between the two towers. Finish two laps before it reaches the bridge." `pace: 1` on the races leaves
  the pace to B3's career tier (0.935 on Normal at this point of the tour).
- **Targets:** the races' pars are 0.98 × the pilot (Above the Fog 71.6 s → 70.0 s; Squall Line about 75 s; Lamplighter
  about 258 s); the sunset targets are 1.25 / 1.125 / 1.04 / 0.97 × the pilot's 172.95 s, so bronze, 216 s, is
  `deadline`; Marine Layer's are placeholders (Tarnside's × 1.5). **P7 re-times all of them** with
  `scripts/time-events.ts` (and a drift pilot for Marine Layer) on the merged build.
- **The L2 fallback:** if the lead refuses gate 1 as the first race's early flight, swap the first and last ids in
  `CUP_ORDER` and set `firstEvent` to `'baycity-lamplighter'` (the promenade kicker is 200 m in). Two lines.
- **The sunset:** `deadline === sweep.to === SUNSET_GAP.hour` (18.801). The oculus can't carry it: from the circuit's
  line it is seen 82.4° off its axis, edge-on, and shows no opening at any crown depth (`critic/out_eye.txt`). The gap
  between the towers can. As the event runs, the sun starts 14.4° up straight over the south tower (bearing 277.6°)
  and slides down and to the right into the gap: 5.7° up at a gold finish (180 s), 5.0° at silver, and at the
  deadline centred 3.96° up at bearing 288.8°, below both tower tops (4.91° and 4.35°), its 3.03° disc's lower limb
  0.5° over the cables' sag (1.94°) with the deck (1.56°) beneath (`critic2/out_sunpath.txt`). Race time keeps the
  sky moving after the flag, so a winner watches it settle there. The far ridge behind it (2.85° up, 4.95 km) is past
  every far plane but Ultra's. The sight line clears the terrain and every landmark by 2 m (P1's test, from
  `region.ts` and `places.ts`), hits no bridge triangle at L0 or L1 (P2's, 6.4), stays 30 m over the fog (P6's, 10.3),
  and P4 keeps lamp heads and palms 2 m off it (8.3, 8.5).

### 11.2 Time trials

B6 makes `baycity-fogline-tt` (1 lap, Above the Fog's look, expected targets [89500, 80500, 74500, 69500]) and
`baycity-lantern-tt` (2 laps; Marine Layer's look until L8's `ttSweep` gives it noon, `clear(0.15)`, 12.4 → 12.9 h).
When B6 lands (the gameplay branch; its target script is not on the lead branch yet), P7 runs it and pins what it
writes; until then there is no trial to time.

### 11.3 Radio, cameras and photo spots

- **Radio** (`radio.ts`): GAMEPLAY §10's 19 lines, keys, ids, speakers and text verbatim (tess, mags, nyx, dario and
  celeste only), except three:
  - `start_baycity-between-the-towers` (`tess_bay_towers_start_1`, tess): "See the two towers out past the marina? The
    sun's going down between them. Two laps, and beat it there.";
  - `win_baycity-between-the-towers` (`tess_bay_towers_win_1`, tess): "You beat the sun to the bridge. Keep watching,
    here it goes.";
  - `rampAhead_baycity` (`tess_bay_ramp_1`, tess): "Jump ahead. Land it straight and keep your speed." (the promenade's
    kicker is on the flat, so "the street drops away" was true of only two of the three).

  No line names the bridge; P1's name test covers `RADIO`.
- **Set pieces and gate 1's look** are data in `routes.ts` (section 5.3) until L7.
- **Photo spots** P1–P14 (GAMEPLAY §6) are the city's screenshot list, verbatim but for two (and P9's best time,
  which is Between the Towers' lap 1):
  - P1 is **Between the Towers**, from the circuit's line (47, 7.6, −605), facing 288.8°, fov 15: the south tower at
    rel −11, the north tower at rel +10, and at 18.80 h the sun between them, just over the cables;
  - P8 is **the slip's drawbridge** from the operator house (−282, 8, −622), facing 150°: a car on the lowered leaves
    with the city behind it, the campanile at rel −65 (Above the Fog, 18.85 h).

  P7 turns P1, P2 (the viewpoint), P4 (the north portal), P9 (Painted Row) and P11 (the Drop's first crossing, now
  with its kicker) into measure-plan shots with `cam`.
- **The trailer** uses GAMEPLAY §5.3's list with two shots changed: shot 6 is a low camera at Fort Hill's last
  crossing as a car leaves the kicker over it toward the marina (Above the Fog, 18.65 h), and shot 9 a telephoto from
  the circuit's line as the sun slides down into the gap between the towers (Between the Towers, 18.70 → 18.80 h).
  Shot 7's beam needs Tier 1b, and shot 10's rainbow Tier 2 or L12.

### 11.4 Crowds (P1 data in `crowds.ts`; P7 draws them)

- **Groups** (LAYOUT §4 and the routes' `crowds`, each counted once):

  | Group | Where | Figures |
  |---|---|---|
  | The viewpoint (Fogline's start) | s 0–60: right 14–25 m on the terrace, left 13–18 m on the bank | 120 |
  | The finish promenade (Fogline's finish; Lantern's line) | Fogline 3,640–3,790; Lantern 3,150–3,213 and 0–80; both sides 13–20 m | 200 |
  | Headland Gully (gate 1) | Fogline 80–120, left 20–30 m on the bank by the lip | 60 |
  | The Hollow (gate 2) | Fogline 2,530–2,560, right 15–25 m (it is the route's `s: 2545` entry) | 50 |
  | The Old Reservoir (gate) | x −230 to −160, z −38 to −28, behind a railing (it is Lantern's `{ x: -195, z: -33 }` entry) | 80 |
  | The kickers (the contract's automatic spots) | Fogline 2,890; Lantern 200 and 2,680: both sides of each lip, 15–25 m, outside its flight zone's corridor | 60 each |
  | Every other `crowds` entry | its `s` and side (`side: 0`: both) | 30 × `size` |

- **Footprints:** each group is laid out as circles of radius 6 m holding up to 30 figures, at least 4 m beyond the
  corridor and 12.6 m from glide lines; each circle is a `crowd-stand` check entry (section 7.6). Fogline carries
  about 575 figures in all, Lantern about 620.
- **The drawn crowd** (P7 `art/crowd.ts`, **Tier 1b**; Greece's R3 when the lead lands it, L13; Tier 1 has the
  crowds' sound and their cleared ground, but no figures): one `InstancedMesh` of about 40
  triangles a figure (a body, a head, arms that wave), facing the road, in the bay palette: coats and scarves in navy
  `#2f3a4c`, camel `#b08a5a`, olive `#5d6343`, burgundy `#6e2f36`, grey `#7d7f82`, cream `#e6dcc6`, a few yellow rain
  slickers `#d9b13a` in the squall; skins from the shared five tones. No lettering on anything. They sway; within 60 m
  of a passing car they wave (a vertex-shader bob driven by one uniform per group, set in `update`). Only groups within 400 m of the
  camera are drawn: every 0.25 s their prebuilt matrices and colours are copied to the front of the instance buffers and
  `count` is set (no allocation), so about 300 figures (12 k triangles) at the busiest views. 1 call, plus 1 shadow
  call on High and Ultra; Low draws every other figure and none beyond 150 m.
- **Sound:** the contract's `CrowdSite` loudness never passes 1, so the promenade and the plaza can't stack.

## 12. Budget, measurement and cuts (P7 measures; every package holds its own line)

### 12.1 What counts, and the budget

- **The city's share** is everything the city adds, counted as `scripts/measure.mjs` counts (`renderer.info`, every
  pass: main and shadow): its extras (section 2.1's art modules), `buildProps`'s cells (lamps and palms), its scenery
  cells and shadow sets, its fog, crowds and glow. The base is the engine's: terrain, road and walls, sky, sea, cars
  and their shadows, tyre effects, rings and kickers, post.
- **The budget on Medium, at any race view:** at most **50 draws by day and 56 at dusk, at night or in the squall,
  and 250 k triangles**. The Medium totals stay at or under Japan's for the same kind of view (the brief's 8 December
  rule, which puts GAMEPLAY §9's 200-call and 625 k lines on hold).
- **Measuring the share.** The same plan runs on two builds of the same commit: the real `dist`, and a base build
  with the city's art off, `VITE_BAY_ART_OFF=1 npx vite build --outDir <a folder outside the worktree>`. The switch is
  one constant in `art.ts` and `trees.ts`: `const ART_OFF = (import.meta as { env?: Record<string, string> }).env
  ?.VITE_BAY_ART_OFF === '1'` (undefined under tsx and Vitest's default env, so `check:world` and the tests never see
  it); when set, `extras` returns `[]`, `buildProps` an empty group and `pick` `null`. The share is the difference,
  shot by shot. The base build is never committed. When the lead's engine cuts move the base, both are re-measured;
  the share doesn't change.

### 12.2 The worst Medium views (estimated from the specs; P7's measures replace them)

Draws (main + shadow pass). Scenery cells are ATMOSPHERE §3.4's measured counts; everything else is counted from
sections 6–11, assuming three.js's frustum culling keeps what its bounding sphere puts in view. Tier 1 first; the
Tier 1b rows add what lands after M3 (section 15.8).

| Item | Fogline grid, s 36 (17.8 h, the pack) | The bridge's south half, s 1,690 (Squall Line) | Lantern grid, s 0 (Lamplighter, the pack) | Lantern Hill's top, s 2,193 (Lamplighter) |
|---|---|---|---|---|
| Scenery cells + shadow sets | 25 + 1 | 23 + 1 | 4 + 0 | 4 + 1 |
| The bridge (+ shadows) | 2 | 2 + 2 | 2 | 0 |
| Landmark districts (+ shadows) | 2 + 2 (the terrace) | 10 (west, waterfront, heights, skyline, Painted Row) | 8 + 2 (waterfront, west, heights, Painted Row) | 8 + 2 (heights, waterfront, island, skyline) |
| Fabric: L0 tiles, L1 tiles, far mesh (+ L1 shadows) | 0, 0, 1 | 0, 0, 1 | 2, 8, 1 (+ 2) | 3, 12, 1 (+ 2) |
| Props cells (+ shadows) | 0 | 0 | 2 + 1 | 2 + 1 |
| Glow | 0 | 1 | 1 | 1 |
| Fog deck, sheets, East Bay band, neon | 4 | 4 | 4 | 4 |
| Rain | 0 | 1 | 0 | 0 |
| **Tier 1 draws** | **37** (38 at dusk) | **45** (43 by day) | **37** (36 by day) | **41** (40 by day) |
| Tier 1b: crowds, boats, the beam, birds, spray, sea lions | +3 (+4 at dusk) | +6 (+5 by day) | +6 (+5 by day) | +5 (+4 by day) |
| **With Tier 1b** | **40** (42 at dusk) | **51** (48 by day) | **43** (41 by day) | **46** (44 by day) |

Triangles (k, main + shadow pass):

| Item | Fogline grid | Bridge, south half | Lantern grid | Hilltop |
|---|---|---|---|---|
| Scenery (+ shadow sets) | 45 + 3 | 70 + 4 | 10 | 10 + 2 |
| The bridge (+ shadows) | 12.7 | 12.7 + 12.7 | 4.1 | 0 |
| Landmarks (+ shadows) | 1.3 + 1.3 | 5.3 | 5.7 + 4.4 | 4.7 + 1.1 |
| Fabric: L0, L1, far (+ L1 shadows) | 0, 0, 30 | 0, 0, 30 | 37.5, 37, 30 (+ 9) | 53.5, 55, 30 (+ 9) |
| Props (+ shadows) | 0 | 0 | 6 + 2 | 4 + 1 |
| Glow, fog, sheets, band, neon, rain | 7 | 9.4 | 8.4 | 8.3 |
| **Tier 1 triangles** | **about 100 k** | **about 144 k** | **about 154 k** | **about 179 k** |
| Tier 1b: crowds; boats; birds and sea lions; the Bends' hedges, walls and steps (1.5 k); parked cars (about 2 k at the hilltop) | +7.3 | +3.6 | +16 | +9.6 |
| **With Tier 1b** | **about 107 k** | **about 148 k** | **about 170 k** | **about 188 k** |

The promenade's palms now stop at s 170 and start at about s 110 on the north side (section 8.5), so the Lantern
grid's props are 6 + 2 k, not 8 + 3. The `fine` mask's terrain (section 4.4) is the base's, not the city's share.

- **Against Japan** (Medium, the brief's figures): 240–290 calls and 1.0–1.05 M triangles at the start with the
  pack, about 180 calls and 0.8 M mid-race. With the base above 200 calls and 625 k triangles at a grid, the city's
  grids come to about 240 calls (245 with Tier 1b) and 0.73–0.8 M: under Japan. **Mid-race is the tight one:** Japan's 180 leaves the
  base about 130 calls if the city sits at its 50. P7 measures both cities in the same run before M2's report.
- **Estimates run low:** Japan, on the same framework, measured 157–318 calls and 442–947 k triangles across its
  Medium shots (as `docs/cities/rome/CITY.md` §12.1 records). These tables are estimates; the M2 measure is the gate.

### 12.3 The measure plan and the limits (`docs/cities/baycity/measure-plan.json`, P7)

Every race shot with an `s` also sets `pause: true`; the brief's frames don't.

| Shot | Event | Fields | Why |
|---|---|---|---|
| `fogline-grid-medium` | `baycity-above-the-fog` | `at: 'race'`, `frames: 2` | the brief's grid frame: the pack, the headland, both towers |
| `fogline-midrace-medium` | `baycity-above-the-fog` | `at: 'race'`, `frames: 110` | the brief's mid-race frame (autopilot) |
| `lantern-grid-medium` | `baycity-lamplighter` | `at: 'race'`, `frames: 2` | the night grid: glow, windows, neon, the waterfront at L0 |
| `lantern-midrace-medium` | `baycity-lamplighter` | `at: 'race'`, `frames: 110` | mid-race at night |
| `japan-grid-medium`, `japan-midrace-medium` | `japan-golden-gates` | as the two Fogline shots | the comparison: same build, same run |
| `portal-medium` | `baycity-above-the-fog` | `s: 1027` | the bridge at L0, the hangers' shadows on the deck |
| `bridge-squall-medium` | `baycity-squall` | `s: 1690` | the estimated worst by draws (45 in Tier 1, 51 with Tier 1b) |
| `gully-glide-medium` | `baycity-above-the-fog` | `at: 'race'`, `s: 112`, `cam: { pos: [-1276, 112, -1938], look: [-1305.6, 108.6, -1937.7], fov: 60 }` | 30 m behind the Gully ring, about 3 m above the glide (P7 checks the eye against `scripts/gate-trace.ts`) |
| `lagoon-medium` | `baycity-between-the-towers` | `s: 1224` | LANDMARKS' worst view by triangles |
| `hilltop-medium` | `baycity-lamplighter` | `s: 2193` | the estimated worst by triangles (179 k in Tier 1, 188 k with Tier 1b) |
| `drop-medium` | `baycity-lamplighter` | `s: 2600` | the fill down the hill, the rails, lamps, the Drop's kicker and ring (the beam with Tier 1b) |
| `row-medium` | `baycity-between-the-towers` | `s: 1865` | Painted Row at L0 |
| `gap-medium` | `baycity-between-the-towers` | `at: 'race'`, `hour: 18.801`, `pause: true`, `cam: { pos: [47, 7.6, -605], look: [-1640, 131.0, -1180], fov: 15 }` | the sun between the towers, clear of both, over the cables (photo spot P1) |
| `fogline-grid-low`, `bridge-squall-low` | as above | `quality: 'low'` | Low's fog deck and far plane |
| `fogline-grid-high`, `hilltop-high` | as above | `quality: 'high'` | High's targets |

| What | Limit |
|---|---|
| The city's share, every Medium shot | ≤ 50 draws by day, ≤ 56 at dusk, night or in the squall; ≤ 250 k triangles |
| Medium totals at both grids and both mid-races | at or under Japan's same-kind shots in the same run (both reported) |
| Low share | ≤ 38 draws by day (≤ 42 at night or in the squall), ≤ 150 k triangles |
| High share (target) | ≤ 58 (≤ 64), ≤ 320 k; Ultra ≤ 64 (≤ 70), ≤ 400 k. Over a target, P7 applies 12.5's cuts to that preset only |
| Every shot | no console errors, no popups, the expected picture (P7 looks at each) |
| First playable frame; build | < 40 MB; < 150 MB (`npm run build` checks both) |
| Drive → racing | < 15 s (the playtest) |
| The city's extras built at load, Medium, headless | < 1.5 s in all (the fabric's tiles come later, in idle slices) |
| GPU memory the city creates, Medium | ≤ 70 MB: the atlas 22.4 MB, the fabric ≤ 40 MB, the rest ≤ 8 MB |
| Per frame | no allocation in any `update`; no new post effects |

### 12.4 What Low drops (adopted: GAMEPLAY §9.4, with this file's parts)

- The bridge at L0 only within 190 m; the deck's lamp standards (their halos and pools stay).
- The marina boats, the parked cars, the sea lions, the leaves, the spray, the fog sheets and wisps. **The fog deck
  stays** on every preset, so Above the Fog never crosses plain water.
- Birds 16; rain 400 quads; the beam down to the lighthouse's flash halo.
- Half the crowd figures, none beyond 150 m, no crowd shadows.
- The fabric by Low's D0 and D1 (90 and 380 m); its far mesh stays.
- Low's far plane (2,600 m) clips downtown and the mast from the sprint's grid: the haze carries the east.

### 12.5 If a shot is over: cut in this order

Each cut goes into `docs/cities/baycity/DECISIONS.md` with the shot it fixed; stop as soon as the shot is in budget,
and never strip the city's look to chase the on-hold absolute numbers (the brief).

**Draws:**
1. The leaves, the spray and the sea lions where they are (−1 each).
2. The neon hidden by day (`visible` while `uNight` > 0.05; −1 by day).
3. The East Bay band hidden while the camera faces away from bearings 20–165° (−1 in about half the views).
4. The skyline's and the island's few cut parts folded into their solid meshes (−2 where both show).
5. L1 tiles of 4 × 4 blocks (480 × 440 m) on Medium (about −4 at the hilltop, the same triangles).
6. Medium's scenery distance −10 % (about −3 at the headland grid).

**Triangles:**
1. Crowds within 300 m, not 400.
2. The fabric's D0 on Medium from 160 to 120 m (about −19 k at the hilltop).
3. The bridge at L0 within 0.6 D1 on Medium (390 m; −8.6 k at the Fogline grid).
4. The fabric's D1 on Medium from 650 to 500 m (about −15 k).
5. Medium's scenery distance −10 %.

### 12.6 Memory, download and time

- **GPU memory on Medium:** the atlas 22.4 MB (2,048² RGBA with mipmaps); the fabric about 36 MB on Lantern and 24 MB
  on Fogline (P4's test fails above 40 MB); the bridge, landmarks, props, crowds, fog, glow and the rest about 6 MB.
- **Download:** code only, about 200–300 kB minified; no images, models or sounds. Nothing the city makes counts toward
  the 40 MB first playable frame.
- **Time:** `new Track()` under 300 ms a route in Node; `roadNear`'s grid and the land's `fine` mask under 60 ms each;
  the extras built at load (look core, bridge, landmarks, Painted Row, atmosphere, crowds and the fabric's far mesh)
  under 1.5 s on Medium in the headless browser; the atlas painted in idle time after the first frame (about 150 ms);
  the fabric's tiles in 4 ms idle slices (all L1 within 1.5 s of slices, Lantern's L0 within another 1.5 s).
- **The reports** (M2, M3) give, for the four brief frames: the Medium totals, Japan's same-kind totals from the same
  run, and the city's share (real minus base).

## 13. Originality and respect (adopted: LANDMARKS §10, with the names and the test here)

- **Names.** Every place, route, event and landmark name is invented: Fogline Run, Lantern Hill Circuit, the Strait
  Cup, Headland Gully, the Hollow, Fort Hill Steps, Lagoon Sweep, Ridge Street, the Old
  Reservoir, Painted Row, Hydrangea Bends, the Cable Drop, Pelican Island, the Brick Fort, the Rotunda, the clock
  pier, the Tower Hill lookout, the Twin Summits mast, Grand Hill. The city is shown as San Francisco (a real city's
  name, as for every city of the tour); its real landmarks' and streets' names are never used, and **the bridge has
  no name at all**.
- **The name test** (P1). The real names this city evokes (the bridge; the island; the crooked street; the column
  tower; the broadcast tower; the pyramid tower; the square of the famous Victorian row; the domed palace; the fort
  under the bridge; the ferry terminal; the pier with the sea lions; the county of the headlands; the big park) are
  stored **base64-encoded** in `tests/cities/baycity.test.ts`, decoded at run time and matched as whole words,
  case-insensitively, against every file under `src/cities/baycity/` and `docs/cities/baycity/` (but `shots/`) and
  every string the city exposes (`CityDef`, routes, drift zones, events, the cup, radio). So the names appear nowhere
  in the repository's text, the test included. P1 writes the list; nobody pastes it into a doc, a comment or a commit.
  Whole-word matching matters: P7's measure plan names Japan's event by its id for the comparison shots, and the test
  must not trip on other cities' ids.
- **The bridge:** elliptical portals, diminishing X panels, the oculus crown, smooth tapered legs; no stepped Art
  Deco portals and no fluting; oxide red, not an aviation-orange match; no light on the cables.
- **Buildings:** downtown is 39 generic towers (no pyramid, no tall rounded obelisk with a lit crown, nothing
  recognisable); the mast is a square lattice, not three-legged with cross-arms; the lookout plain and glazed, not a
  fluted column with an arcaded top; the Rotunda generic Doric (no Corinthian order, no colonnade wings, no
  sculpture); the campanile a generic Italianate tower; the fort and the island generic, unnamed historic types; the
  Victorians generic Italianate, Stick and Queen Anne types in the city's own colourways and in no real row's order;
  Hydrangea Bends a generic switchback garden street.
- **The tram:** a generic combination cable tram in cream and bottle green (the real system's car is a registered
  image), with no boards or numbers; it never moves in Tier 1.
- **No lettering, numbers or emblems** anywhere: pictogram signs only (section 10.5), bar marks on the clock faces, no
  numbers on the piers, a plain red pennant on the fort, no signs on the hotels or downtown. The neon and atlas
  painters draw paths only (P2's and P6's tests: the stub canvas receives no text calls).
- **Cars:** the parked cars are generic two-box stand-ins with no makes, badges or plates.
- **Respect:** no disaster imagery (no earthquake damage, no fire), no military insignia, no faith's or nation's
  emblem (the hotel's neon is a gull, not a crescent and star), and nothing calls the island a prison: it is a
  lighthouse island with old buildings. The radio and blurbs name no real landmark.

## 14. Conflicts resolved

| # | Topic | The sources | Settled | Section |
|---|---|---|---|---|
| 1 | The city fabric | ATMOSPHERE §3.3: instanced house boxes in 320 m tiles and a far mesh; LANDMARKS §4: one lot generator, three LODs, `BatchedMesh` | LANDMARKS' generator and LODs, in merged tiles with a per-block level mask; ATMOSPHERE's colour shares and far city (the L2 mesh) kept; counted once (GAMEPLAY §9) | 8.1, 8.2 |
| 2 | `BatchedMesh` | LANDMARKS §2.3 | merged meshes per district: headless SwiftShader lacks multi-draw | 3.4 |
| 3 | Scenery kinds | LAYOUT: six kinds with `rowhouse` and `block`; ATMOSPHERE: cypress, gum, scrub, palm; both assume `pick` gets road distance, yaw and tint | four kinds (`cypress`, `eucalyptus`, `scrub`, `bloom`); palms as fixed props; `roadNear` restores the road distance | 9.1, 9.2 |
| 4 | Ground colours | LAYOUT and ATMOSPHERE write to `paint` | no such hook: all through `ground()` | 2.2, 4.3 |
| 5 | The backdrop | LAYOUT: `kind: 'ridge'` | only `'volcano'` exists: profile 1.4, no snow, crater 240 | 10.2 |
| 6 | The marine layer | ATMOSPHERE §5.3: the shared `fogbank`, 0 calls | not built: the city's fog deck on every preset, plus sheets; `fogbank` asked as L10 | 10.3 |
| 7 | Fog on Low | LAYOUT: 6 large sheets on Low; GAMEPLAY §9.4: keep them if there's room | the deck covers Low; no sheets on Low | 10.3, 12.4 |
| 8 | Neon | ATMOSPHERE §9.4: words | pictograms | 10.5 |
| 9 | Light sprites | ATMOSPHERE's billboard batch, LANDMARKS' halos, GAMEPLAY's "billboards" call | one `bay-glow` batch for every halo and pool | 3.2 |
| 10 | Lamps and pools | ATMOSPHERE §9.1: arms over the road; pools in the road shader | posts at hw + 7.4, no arm over the road; the city's own pools until L6 | 8.3 |
| 11 | Place name, tagline | LANDMARKS vs LAYOUT | LAYOUT's | 2.2 |
| 12 | House colours | ATMOSPHERE §3.3's seven muted; LANDMARKS' 12 pastels | 60 % muted at 6/7 of ATMOSPHERE's shares, 40 % pastels | 3.1 |
| 13 | The tram's livery | LAYOUT: cream and maroon | cream and bottle green | 7.2 |
| 14 | The lookout's place | LANDMARKS §11.1 item 17 vs LAYOUT's table | LAYOUT's (650, 70.5, −330) | 7.2 |
| 15 | Arch `half` | LANDMARKS: the inner face | check-world's post centre; entries corrected, the canal frame's posts at ±12.1 | 2.2, 7.2, 7.6 |
| 16 | The reservoir's coping | LANDMARKS: a 10.4 m gap | 26.2 m (the thinnest glide clearance) | 7.2 |
| 17 | The steepest grade | LAYOUT: 20 % on the Drop; the brief: ≤ 10 % | ship 0.20, ask the lead (L1), one-line fallbacks | 5.5 |
| 18 | The first race's kicker | the brief: 150–600 m in; Fogline's first legal kicker spot: 710 m, its kicker at race m 2,854 | gate 1 at 76 m; swap the cup's ends if refused (L2: the promenade kicker, 200 m in) | 0, 11.1 |
| 19 | Crests as ramps | GAMEPLAY §2.1 lists them; `validateRamps` refuses them today | plate kickers on three crossings' flat terraces, which pass today; the bare crests stay unlisted; L3 withdrawn | 5.3 |
| 20 | Grade and window settings | LAYOUT Appendix C; the brief: additive fields only | E1 and E3, additive, defaults unchanged, logged; E2 (`dressedSpans`) is already the base's | 2.3 |
| 21 | Sky `lamp`; water `deep`, `roughness` | ATMOSPHERE §5.1, §4.1 | not in the types: dropped | 4.4, 10.1 |
| 22 | The Lagoon as a pond body | LAYOUT request 9 | the sea plane (a body would fight it for depth) | 4.4 |
| 23 | The cypress lean | ATMOSPHERE: downwind | the engine supplies rotation: dropped | 9.1 |
| 24 | Palms | ATMOSPHERE: a scenery kind | exact rows of fixed props | 8.5 |
| 25 | Crowds | GAMEPLAY's `crowds` vs LAYOUT §4's groups | one list, each group once; drawn by the city until L13 | 11.4 |
| 26 | The slip's bascule | LANDMARKS and GAMEPLAY: the Drawbridge Leap, the leaves rising with the plate | dress only, both leaves down; New York keeps the bascule jump (the lead's call) | 7.3 |
| 27 | The budget | GAMEPLAY §9: 41–45 calls with ATMOSPHERE's instanced fabric; the 200 / 625 k caps | recounted for the merged fabric under the 8 December rule | 12 |
| 28 | Fabric shadows | LANDMARKS: every LOD casts | L1 casts for every block; L0 and the far mesh cast none | 3.2, 8.2 |
| 29 | Fort Hill's houses | LANDMARKS' rows need ground the verbatim port doesn't give | `FORT_HILL_STRIP` in `places.ts`; `region.ts` stays verbatim | 8.1 |
| 30 | Sounds | ATMOSPHERE §10.2: foghorns, cable hum, gulls, sea lions | synthesized beds only; the rest needs L11 (Tier 2) | 10.7 |
| 31 | The rainbow | ATMOSPHERE §7.3 | Tier 2, or L12 | 10.4 |
| 32 | The lighthouse beam | ATMOSPHERE and LANDMARKS each list it | one call, P3's, counted once | 7.1 |
| 33 | Weather keys' home | GAMEPLAY: `events.ts` | `sky.ts` (pure, shared) | 10.1, 11.1 |
| 34 | Marine Layer's targets | GAMEPLAY: placeholders | P7 re-times them with a drift pilot | 11.1 |
| 35 | The sunset | GAMEPLAY §1.3: the sun sinks into the south tower's oculus, seen from the circuit's line | from there the oculus is edge-on (82.4° off its axis, no opening at any depth): Between the Towers, the sun going down between the two towers over mid-span (`SUNSET_GAP`, `GAP_SIGHT`) | 11.1 |
| 36 | The hairpins' rival hits | LAYOUT risk 1 and E3 as first written: a grade-aware brake | the brake changed no hit; E3 is a 2 m/s cut on downhill corners under 70 m radius: 0.44–0.60 hits per rival-lap left (most past the reservoir gate's lip), against Japan's 0.30–0.53; the Gannet pilot brushes the plaza corner's exit | 2.3, 17.3 |
| 37 | The `fine` terrain mask | section 4.4 as first written: the streets and hills | +56–66 % of Medium's terrain: only the water features (reservoir, canal, slip, both ravines) | 4.4 |
| 38 | `minItems` | the shared scenery suite: more than 1,000 items at density 1 | Lantern places 266: the kit sets 150 | 2.2, 9.2 |
| 39 | The hotel's neon | section 10.5 as first written: a crescent moon and a star | a gull (no faith's or nation's emblem) | 10.5, 13 |
| 40 | Scope | 4.2 agent-days in one tier | 2.05 in Tier 1 by M3, 0.8 in Tier 1b after it, Tier 2 after that | 15 |

## 15. Build packages

### 15.0 Rules every package follows

**Branches and worktrees.**
- The city's branch is `claude/city-baycity`; P1 creates it from the lead's `claude/cool-knuth-tk6bhd`. Push only
  there; open no pull request (the lead integrates).
- Each package works in its own worktree off the city branch:
  ```bash
  git worktree add ../wt-p3 -b work/baycity-p3 claude/city-baycity
  ln -s "$PWD/node_modules" ../wt-p3/node_modules
  ```
- The integrator (the city session) merges a finished package with `git merge --no-edit work/baycity-pN`, runs the
  four checks below and pushes. At the start of each milestone, and whenever the lead says the base moved, it merges
  the lead's branch: `git fetch origin claude/cool-knuth-tk6bhd && git merge --no-edit FETCH_HEAD`. Never rebase or
  force-push.
- At most 2 agents at a time per workflow; at most 2 browsers at once across all packages, all muted headless
  Chromium with the brief's flags.

**Ownership.** A package edits only the files section 2.1 gives it. The exceptions are named: P4's one hunk in
`kit.ts`, P7's `credits` in `index.ts` and the target values in `events.ts`. A change one package needs in another's
file goes through the integrator.

**Stubs and the frozen API.** P1's first commit creates every file of section 2.1 that another package imports, with
its final exports as working stubs (`lots.ts` included: `lots(track)` and `bladeLots(track)` return `[]`). P2's first
commit freezes section 3.4's API with working code, not signatures. Nothing else blocks anyone.

**Tests.** Each package fills only its own `describe` block in `tests/cities/baycity.test.ts`. Tests run in Node: no
WebGL, canvases stubbed with a recording 2D context, geometry counted rather than rendered.

**Before handing over:** `npm run typecheck`, `npx vitest run`, `npm run check:world` and `npm run build`. Art packages
also run `node scripts/playtest.mjs --quick` and their shots from section 12.3 (`node scripts/measure.mjs --dist dist
--out <dir> --plan <plan>`), and look at the pictures against this file.

**Always:** no allocation in any `update`; dispose what you create; no lettering; never name the bridge; no model
names; no test makes a sound; commits end with the session's attribution lines.

**Effort** (agent-days; the prototypes are ported, not rewritten). The first estimate, 4.2 agent-days in one tier,
was twice the brief's size. The parts the city reads without moved to Tier 1b (about 0.8), and what is left is costed
as porting working prototypes (`lm/`, `atmo/`, `scripts/`, `gp/`) with their tests: P2's shader patches are the only
new engine-facing code, and P2 is the tightest estimate (section 17.3).

| Package | Tier 1 | Tier 1b (after M3) | Can start after | Milestone |
|---|---|---|---|---|
| P1 Ground, routes, data and the engine fields | 0.35 | — | the lead branch | M1 |
| P2 Look core and the bridge | 0.4 | — | P1's first commit | M2 |
| P3 Landmarks | 0.3 | 0.1: the boats, the beam, the Reservoir lawn's fence | P2's API commit | M2 |
| P4 Fabric, streets, lamps, palms, Painted Row | 0.45 | 0.2: Hydrangea Bends' hedges, walls and steps, parked cars, Painted Row Park's fence, `bladeLots` | P2's API commit | M2 |
| P5 Nature and ground paint | 0.15 | — | P1's first commit | M2 |
| P6 Atmosphere, horizon, night, postcards | 0.25 | 0.2: small life, the wisps, the neon blades | P2's API commit (nothing of P4's) | M2 |
| P7 Timing, measurement, assembly; the crowds | 0.15 | 0.3: the drawn crowds | every merge (the crowds: P2's API commit) | M3 |
| **Total** | **2.05** | **0.8** | | |

### P1 Ground, routes, data and the engine fields (M1) — 0.35 d

**Files:** `index.ts`, `region.ts`, `places.ts`, `points.ts`, `land.ts`, `ground.ts` (stub), `routes.ts`, `crowds.ts`,
`checks.ts`, `trees.ts` (stub), `kit.ts`, `sky.ts`, `audio.ts`, `events.ts`, `radio.ts`, `art.ts`, the stubs of every
`art/*.ts`, `lots.ts` and `postcard.ts`; `src/world/track.ts` (E1 and E3 only);
`tests/cities/baycity.test.ts`; the two registry lines; `docs/cities/baycity/` (this folder without its `node_modules`
links, plus `ENGINE-CHANGES.md`).

**Exposes:** `baycity: CityDef`; `bayHeight`, `bayBiome`, `mono` and the terrain constants; `BRIDGE`, `LM`,
`WATERFRONT`, `NO_SCATTER` and `noScatter`, `FLIGHT_ZONES`, `GAP_SIGHT`, `FORT_HILL_STRIP`, `roadNear`; `FOGLINE_POINTS`,
`LANTERN_POINTS`; `ROUTES`, `ROUTE_ORDER`, `PLACEMENTS`, `SET_PIECES`, `GATE_LOOK`, `LAMP_ZONES`;
`crowdSpots(track)`; `CHECK_KINDS`, `CHECK_SIZES`, `checkProps(track)`; `SKY`, `FOG`, `BACKDROP`, `litFrac`, `clear`,
`MARINE_LAYER`, `SQUALL`, `SUNSET_GAP`; `EVENTS`, `CHAMPIONSHIPS`, `CUP_ORDER`; `RADIO`; the `CityAudio`.

**Depends on:** the lead branch only.

**First commit (within about 2 hours):** the stubs, the registry lines, the test file's seven blocks, and real data
in `places.ts`, `points.ts`, `region.ts`, `routes.ts` (with `LAMP_ZONES`), `land.ts`, `checks.ts` and `crowds.ts`. The
city is drivable from it (on today's pipeline if E1 and E3 aren't in yet: `city/out_verify.txt` shows it works), so P2 and
P5 start.

**Tier 1:** sections 2.2–2.3 (E1 and E3, with `ENGINE-CHANGES.md`), 4, 5, 6.2's check entries, 7.6, 9.2's `roadNear` and
`NO_SCATTER`, 10.1–10.3's data, 10.7, 11.1–11.4's data, section 12.1's `ART_OFF` switch (in `art.ts` and the stub
`trees.ts`), and section 13's name test.

**Acceptance** (P1's block, with `tests/cities.test.ts` and `check:world` passing):
- Heights: section 4.2's table, ±0.3 m on the road and ±0.5 m on the land.
- Routes: section 5.4's table: lengths, radii, grades, bridge samples, gates, placements, checkpoints, build times.
- E1 and E3: every other city's routes unchanged (heights to 1e-6, pillar counts, planned speeds); Lantern's bridge
  samples only at 330–350 and 488–502; E3's speeds as section 5.4 (2 m/s lower on 566 ± 6 m, unchanged elsewhere).
- Check entries: the five arches pass the arch rule on both routes; entries over 10 m (not arches) ≥ 28.6 m from
  glide lines; the contract's §11.4 as the city's test (nothing overhead inside `FLIGHT_ZONES` below road + 16 m;
  entries over 10 m ≥ 20 m from glides and flight zones, to the corridor edge).
- The sunset: `SUNSET_GAP` agrees with `sunToward` (`src/render/tod.ts`) for `GAP_SIGHT`'s direction, from (47, 7.6,
  −605) to (−1,640, 131.0, −1,180), within 0.01 h and 0.005 rad; the sight line clears `bayHeight` and every `LM` box
  by 2 m.
- `roadNear`: built in under 60 ms; within 7.1 m (half a cell's diagonal) of the brute-force distance at 1,000 points.
- Events: five, in section 11.1's cup order with their sweeps; `classes: ALL`; five rivals in each race; the sunset's `deadline ===
  sweep.to`; the weather labels and drift zone names pinned. Radio: 19 lines, the shared test's scopes pass.
- The name test (section 13).
- **M1 in the browser:** `?test&quality=medium&maxdt=0.5&autopilot=1&event=baycity-above-the-fog` reaches racing and
  the autopilot finishes with no console errors; the same with `event=baycity-lamplighter`; Drive → racing < 15 s.
  The outputs of `npx tsx scripts/ramp-spots.ts <route>` and `npx tsx scripts/map.ts <route>` for both routes go into
  `docs/cities/baycity/`. The integrator sends the M1 report, with section 0's two questions and a pointer to 2.4.

### P2 Look core and the bridge (M2) — 0.4 d

**Files:** `art/materials.ts`, `art/atlas.ts`, `art/kit.ts`, `art/district.ts`, `art/glow.ts`, `art/bridge.ts`.

**Exposes:** section 3.4's API; `bridgeExtras(track, ctx)`.

**Depends on:** P1's first commit.

**First commit (within about 2 hours; merged at once):** section 3.4's API working: `Kit` (a port of `lm/geo.ts`), the
three materials with flat colours (the atlas a 1 × 1 white map; the vertex drop and the night terms in), `district()`
and `lodLevel`, `glowFor` and its batch, `lookExtras`. P3, P4, P6 and P7 build on it from then on.

**Tier 1:** section 3 (the shader patches, the atlas's Tier 1 cells painted in idle time, LOD with hysteresis, the glow
batch with blinking and oriented pools) and section 6 (port `lm/bridge.ts`: towers, gates, cables, hangers, the deck
dress on the dressed span, lamp standards, the lights).

**Acceptance:**
- `Kit`: every primitive writes section 3.4's attributes; `build()` is indexed; `aBlock` is `block · 4 + level`.
- Materials: one program each; a CPU replica of the vertex test drops exactly the vertices whose level differs from
  `uBlockLod`; `litFrac`'s keys.
- `lodLevel` switches at `near ± 8 m` and holds in between.
- The glow batch: capacity 4,096; a pool on a 20 % grade with 5° of bank lies within 1 cm of the road plane across its
  radius; the aircraft lamps' blink and phases as section 6.3.
- The atlas: every cell Tier 1 uses painted on the stub canvas (the rest flat grey until Tier 1b), with no text calls.
- The bridge: section 6.4's clearances at L0 and L1; 12,696 / 4,068 triangles ±10 %; the oculus open at L1 (a ray
  along the bridge's axis); `GAP_SIGHT` hits no triangle at L0 or L1; cable heights ±0.3 m; built in under 150 ms in
  Node.
- Shots `portal-medium` and `gap-medium`: the bridge is 2 draws (+ 2 shadow draws on the deck); the sun sits between
  the towers, clear of both, just over the cables.

### P3 Landmarks (M2) — 0.3 d (Tier 1b 0.1)

**Files:** `art/landmarks.ts`, `art/island.ts`, `art/waterfront.ts`, `art/heights.ts`, `art/skyline.ts`, `art/beam.ts`.

**Exposes:** `landmarkExtras(track, ctx)`.

**Depends on:** P2's API commit; `LM`, `WATERFRONT` and `FLIGHT_ZONES` from P1.

**Tier 1:** section 7 (port `lm/landmarks.ts`): the five districts of 7.1 (the slip's drawbridge in `waterfront`) and the
night lights of 7.4, with the lighthouse's flash halo. **Tier 1b:** the marina boats, the beam, the Reservoir lawn's
fence.

**Acceptance:**
- Each district's L0 / L1 triangles within ±10 % of section 7.1's table (Tier 1b: 60 boats, 8 m clear of the float).
- Every landmark at its `LM` centre ±0.1 m, and inside its check entry (7.6) or `NO_SCATTER`.
- Clearances: no landmark geometry over a `FLIGHT_ZONES` span below road + 16 m; nothing over 10 m within 20 m
  of a glide or a flight zone (to the corridor edge); the canal frame's posts at ±12.1 m; the coping's gap 26.2 m; the
  operator houses 9.0 m tall.
- The slip's drawbridge: both leaves' girders level, the deck within 1 cm of the road, the booms raised, nothing on
  the road.
- No lettering: only section 3.3's cells; the clock faces' bar marks carry no numerals.
- Shots `lantern-grid-medium` (the waterfront at L0 by night) and `drop-medium` (the island): 2 draws per district in
  view (Tier 1b adds the boats 1 and the beam 1 at night).

### P4 Fabric, streets, lamps, palms and Painted Row (M2) — 0.45 d (Tier 1b 0.2)

**Files:** `lots.ts` (replacing P1's stub), `lamps.ts`, `furniture.ts`; `art/fabric.ts`, `art/houses.ts`,
`art/streets.ts`, `art/paintedRow.ts`, `art/props.ts`; one hunk in `kit.ts` (`props.fixed` adds the lamp posts and
palms, `props.sizes` adds `FURNITURE_SIZES`).

**Exposes:** `lots(track)` (each lot with its block and tile), `bladeLots(track)` (P6's neon blades; Tier 1b), `lampPosts(track)`,
`palms(track)`, `FURNITURE_SIZES`, `fabricExtras(track, ctx)`, `buildProps`.

**Depends on:** P2's API commit; `places.ts`, `routes.ts` (`LAMP_ZONES`) and `crowds.ts` from P1.

**Tier 1:** section 8 (port `lm/city.ts` and `lm/houses.ts`): lots, houses at three LODs, tiles and the block mask,
Fort Hill's rows, the height rule beside the flight zones, streets (the Drop's rails, kerbs and bollards), lamp posts
and pools, palms (both kept 2 m off `GAP_SIGHT`), Painted Row. **Tier 1b:** Hydrangea Bends' hedges, walls and trimmed
steps with their `NO_SCATTER` strips; parked cars; Painted Row Park's fence; `bladeLots`.

**Acceptance:**
- 6,092 lots ±2 % in 177 blocks; Fort Hill's rows 30–42 lots; no lot in a keep-out box, on water or within 4 m of it.
- Beside `FLIGHT_ZONES`, every lot within 20 m of the corridor edge tops out ≤ 10 m above its lowest ground.
- Houses: 124 / 33 / 5 triangles ±10 %; the block mask shows each block at exactly one level from 200 camera points
  along both routes (a CPU replica).
- Memory: attribute and index `byteLength`s on Medium ≤ 40 MB (Lantern, the larger).
- Time in Node: the far mesh under 300 ms; all L1 within 1.5 s of 4 ms slices; Lantern's L0 within another 1.5 s.
- Lamps and palms: every footprint ≥ 4 m beyond the corridor and ≥ 12.6 m from glide lines, none on water, a dressed
  span or a crowd stand, no head or crown within 2 m of `GAP_SIGHT`'s line; `check:world` passes with them; pools
  within 1 cm of the road plane; the Drop's rails within 3 cm of the road at every 2 m sample (Tier 1b: no parked car
  on a race road or within 60 m of a crest).
- Painted Row: seven houses at x −20 + 11k, facade line −93.7, L0 2,008 triangles ±10 %.
- Shots `hilltop-medium`, `row-medium` and `drop-medium`: the fabric within section 12.2's lines (≤ 18 draws and
  ≤ 160 k triangles at the hilltop, shadows included).

### P5 Nature and ground paint (M2) — 0.15 d

**Files:** `trees.ts` and `ground.ts` (replacing P1's stubs), `art/trees.ts`.

**Exposes:** the `SceneryKit` (four kinds, `pick`, `scale`, `drop`, `bands`), `paintGround`, `sceneryGeometry`,
`sceneryColour`.

**Depends on:** P1's first commit (`roadNear`, `noScatter`, `FORT_HILL_STRIP`, `bayBiome`).

**Tier 1:** section 9 (port `atmo/trees.ts` and `atmo/tints.ts`).

**Acceptance:**
- The engine's `placeScenery` for both routes at density 1: each route's count of each kind within ±25 % of section
  9.2, both above the kit's `minItems` (150); no plant inside `NO_SCATTER` or `FORT_HILL_STRIP`; at most 6 kinds.
- Each kind's triangles ±10 % of section 9.1; no trunk floats at slope 1 (the drop rule).
- `paintGround`: 20 fixed points, one per overlay of section 4.3, each colour ±2/255; it writes only `out`.
- `trees.ts` keeps section 12.1's `ART_OFF` switch (`pick` returns `null` when it is set).
- Shots `fogline-grid-medium` (the headland: scenery cells ≤ 26 draws) and `bridge-squall-medium` (the bluff's gums).

### P6 Atmosphere, horizon, night and postcards (M2) — 0.25 d (Tier 1b 0.2)

**Files:** `art/atmosphere.ts`, `art/fog.ts`, `art/horizon.ts`, `art/life.ts`, `art/rain.ts`, `art/night.ts`,
`postcard.ts`.

**Exposes:** `atmosphereExtras(track, ctx)`, `postcard(theme, scene)`.

**Depends on:** P2's API commit only (the blades, which need P4's `lots.ts`, are Tier 1b).

**Tier 1:** sections 10.2–10.5 (the East Bay band, the fog deck and sheets, rain, the six hero neon signs) and the two
postcards, drawn as Japan's are (canvas 2D, no text): `strait` (the headland and
both towers, their oculi, over the fog sea) and `hills` (pastel rows stepping up to the lantern, the rails, the bay
and the island's light). **Tier 1b:** section 10.6's small life (birds, sea lions, leaves, spray), the wisps and
the neon blades.

**Acceptance:**
- The fog check (10.3): at cover 1, Fogline's road ≥ 10.3 m above `top` inside the outline (the least at s 872);
  Lantern never inside; the outline ≥ 155 m off the waterfront road and clear of the Brick Fort; `GAP_SIGHT` ≥ 30 m
  over the deck's ripple and the sheets at 18.80 h.
- `FOG.cover`'s keys; the deck's alpha 0 within 20 m of the camera; the band's crest within 0.05° of its formula on
  every preset; the band writes depth and follows the camera without allocating.
- The neon atlas: 32 cells, paths only (no text calls on the stub canvas); the six hero signs where 10.5 puts them
  (Tier 1b: blades only on `bladeLots`).
- Counts per preset (Low / Medium / High / Ultra): sheets 0 / 12 / 24 / 32; rain 400 / 1,200 / 2,000 / 2,600
  (Tier 1b: birds 16 / 40 / 64 / 80; sea lions 0 / 10 / 14 / 14; leaves 0 / 120 / 220 / 300; spray 0 / 160 / 240 /
  320).
- Shots `fogline-grid-medium` (the bank coming in), `gully-glide-medium`, `bridge-squall-medium` (rain),
  `gap-medium` (the bank well under the sun) and `lantern-grid-medium` (the neon, the far shore's lights): the
  atmosphere ≤ 5 draws in any shot (≤ 9 with Tier 1b).

### P7 Timing, measurement and assembly (M3) — 0.15 d; the crowds (Tier 1b) 0.3

**Files:** `art/crowd.ts`; the target values in `events.ts`; `credits` in `index.ts`;
`docs/cities/baycity/measure-plan.json`, `DECISIONS.md`, `CHANGELOG-ENTRY.md`, `shots/`.

**Exposes:** `crowdExtras(track, ctx)`.

**Depends on:** every other package merged (Tier 1); P2's API commit and P1's `crowds.ts` (the crowds, Tier 1b).

**Tier 1:** the targets re-timed (`npx tsx scripts/time-events.ts`, a drift pilot for
Marine Layer, the trials when B6 lands); section 12's plan, base build and comparison with Japan, and 12.5's cuts if a
shot is over; the screenshots; a review of the merged city against this file; the M3 report. **Tier 1b:** section
11.4's drawn crowds, then the four worst views measured again.

**Acceptance:**
- Crowds (Tier 1b): every figure inside its group's circles, ≥ 4 m beyond the corridor and ≥ 12.6 m from glide lines;
  about 575 figures on Fogline and 620 on Lantern (±10 %); only groups within 400 m drawn (a fake camera moved along both routes
  checks `count`); 1 draw, + 1 shadow draw on High and Ultra.
- Every limit of section 12.3 on the merged build; the totals, the share and Japan's numbers in `DECISIONS.md` and
  the report.
- Targets: medals in order, the sunset's bronze equal to `deadline`, the pilot inside each event's silver–gold window
  (as Japan's tests check).
- Typecheck, vitest, `check:world`, build and `node scripts/playtest.mjs --quick` pass; Drive → racing < 15 s.
- Up to 8 JPEGs (quality 80, ≤ 300 kB each) in `docs/cities/baycity/shots/`: the grid with the towers, gate 1
  mid-glide, the deck above the fog, the sun between the towers, Painted Row, the Drop's kicker, the Lamplighter grid,
  Fort Hill's kicker.

### 15.8 Tier 1b (after M3) and Tier 2 (after Tier 1b)

**Tier 1b** (about 0.8 agent-days; each package's own list, in its own files, with its own tests; the M3 build stays
the fallback, and the city reads as itself without any of it):
- **P7 (0.3):** the drawn crowds (section 11.4), until L13 gives every city one.
- **P4 (0.2):** Hydrangea Bends' hedges, walls and trimmed steps with their `NO_SCATTER` strips (8.4); parked cars;
  Painted Row Park's fence; `bladeLots`.
- **P6 (0.2):** small life (10.6), the wisps (10.3), the neon blades (10.5).
- **P3 (0.1):** the marina boats, the beam, the Reservoir lawn's fence (7.1).
- Each re-runs its shots from 12.3, and P7 re-measures the four worst views against section 12.2's "with Tier 1b"
  rows; 12.3's limits hold for Tier 1b as for Tier 1.

**Tier 2** (only after Tier 1b; each stands alone):
- Landings judged on slopes (L5); the bare crests as listed ramps, if the contract ever takes them.
- The road shader's lamp pools and per-zone colours (L6); `setPieces` and gate 1's look (L7); the noon trial (L8).
- ATMOSPHERE §10.2's sounds (L11): foghorns, the cables' slap, gulls, sea lions.
- Calm water in the marina, canal and slip, whitecaps, glitter and skyglow (L12); the rainbow over Pelican Island as a
  sky-band extra; Hydrangea Bends' brick road tint (L12).
- Trolley wires over Ridge Street and the Drop (never over a flight zone); the clock's moving hands; the tram running on
  the Drop's rails between races; Low's 6 fog sheets if Low has room.

## 16. Integration order

1. **P1** first. The integrator merges its first commit at once (so P2 and P5 can start), then the rest; M1 checks;
   push; the M1 report.
2. **P2's API commit** merges as soon as it lands: P3, P4, P6 and P7 build on it.
3. Merge order after that: **P2, P4, P3, P5, P6, P7**. After each merge the integrator runs the four checks and
   measures `fogline-grid-medium` and `hilltop-medium`, so an overrun shows when it lands, not at M3.
4. **M2** report once P6 is merged; **M3** report after P7's assembly.
5. **Tier 1b** after M3, two at a time: P7's crowds beside P4's list, then P6's beside P3's; each merged and measured
   as in step 3.

With two agents at a time (days from the start; an agent-day of effort takes about a day):

| Package | Slot | Starts | Ends |
|---|---|---|---|
| P1 | A | 0 | 0.35 (first commit at 0.15) |
| P2 | B | 0.15 | 0.55 (API commit at 0.25) |
| P4 | A | 0.35 | 0.8 |
| P3 | B | 0.55 | 0.85 |
| P6 | A | 0.8 | 1.05 |
| P5 | B | 0.85 | 1.0 |
| P7 | B | 1.05 | 1.2 |
| Tier 1b: P7's crowds, then P6's list | A | 1.2 | 1.7 |
| Tier 1b: P4's list, then P3's | B | 1.2 | 1.5 |

The city is drivable from P1's first commit (about 0.15), M1 lands at about 0.35, M2 at about 1.05 and M3 at about
1.2: started on 9 December, M3 lands on 10 December, and Tier 1b at about 1.7. No package waits on one that isn't
merged before it starts. A second workflow can start P5 beside P2 (it needs only P1's first commit) and the crowds
as soon as P2's API commit lands.

## 17. Critic's notes (8 December 2026)

An adversarial pass checked this file against the engine on `claude/cool-knuth-tk6bhd` (read-only; scripts and
outputs in `critic/` and `critic2/`, run with the game's own `tsx`) and edited it in place. This section replaces the
author's notes; the ones that still hold are kept in 17.3.

### 17.1 What changed, and why

1. **The sunset event.** Through the Eye couldn't work: from the circuit's line the south tower's oculus is 82.4° off
   its axis, seen edge-on, and a crown beam of any depth shows no opening (`critic/out_eye.txt`). It is now **Between
   the Towers**: the sun goes down between the bridge's two towers. `GAP_SIGHT` runs from the line to a point 63 m
   over the cables' sag at mid-span; `SUNSET_GAP` is 18.801 h and yaw 0.401 (`critic2/out_gap.txt`). The sun starts
   14.4° up over the south tower and slides down into the gap, finishing below both tower tops with its lower limb
   0.5° over the cables (`critic2/out_sunpath.txt`). New: the event id and name, the blurb, two radio lines, photo
   spot P1, the shot `gap-medium`, trailer shot 9, and P2's, P4's and P6's sight-line tests (6.4, 8.3, 8.5, 10.3,
   11.1).
2. **No Drawbridge Leap.** New York keeps the bascule jump (the lead's call), so the jumps moved to the hills: three
   plate kickers (len 11, h 1.7) on flat crossing terraces, at Fort Hill's last crossing (Fogline 2,890, race m
   2,854), the promenade (Lantern 200) and the Cable Drop's first crossing (Lantern 2,680). All three pass today's
   `validateRamps` and `validateRings` (`critic2/out_kickers2.txt`). The rings, `FLIGHT_ZONES`, set pieces, crowds
   (a group of 60 at each kicker), photo spot P8 and trailer shot 6 follow; the slip's bascule is dress only;
   `PLACEMENTS_FINAL`, L3 and L15 are withdrawn; section 0's second question is restated (Fogline's first legal kicker
   spot is 710 m in, its kicker 2,854). Lantern's checkpoint spacing is 310: 300 puts one at 2,701, inside the Drop
   kicker's window.
3. **E2 is already the base's.** `RouteDef.dressedSpans` exists and `roadMesh.ts` already skips pillars inside it, so
   the city adds two engine fields, E1 and E3, and never touches `roadMesh.ts`.
4. **E3 is a different field.** The grade-aware brake moved planned speeds by under 1 m/s and changed no wall hit
   (`critic/out_hairpins.txt`). `downhillCut: 2` on downhill corners under 70 m radius (566 m: the reservoir road,
   the Bends, the plaza corner) takes the fastest pilot from 2.0 hits a lap to 0 and its rivals from 2.23 to 0.44,
   the Gannet field's rivals from 0.94 to 0.60, and the pilots' two laps get 1.3 and 0.4 s faster (seven seeds,
   `critic2/out_e3var.txt`, `out_e3var3.txt`). The Bends alone (under 40 m) left the rivals at 0.84 and 0.76, and a
   wider road or shoulder made them worse (`critic2/out_shoulder.txt`).
5. **The `fine` mask** covers the water features only. As first written (the grid within 250 m and the features) it
   added 56 % to Fogline's terrain on Medium and 66 % to Lantern's (248 → 387 k, 157 → 261 k); now it adds 9–10 %
   (`critic2/out_fine2.txt`).
6. **Scenery.** The shared suite's default `minItems` (1,000) would fail Lantern, which places 266 items: the kit sets
   150. P5's test pins the engine's own placer's counts (`critic2/out_scenery3.txt`), not ATMOSPHERE's. Hydrangea
   Bends' stair strips, which reached 8.35 m into the corridor (`critic/out_stairs.txt`), left `NO_SCATTER`; the
   steps come back trimmed in Tier 1b.
7. **Scope and parallel work.** 4.2 agent-days in one tier became 2.05 in Tier 1 and 0.8 in Tier 1b (the drawn
   crowds, the boats, the beam, small life, the wisps, the neon blades, the Bends' dress, parked cars, fences). P6
   no longer waits for P4 (the blades were its only tie). M3 comes at about 1.2 days, not 2.5. The budget tables show
   both tiers: Tier 1's worst views are 43 draws by day, 45 in the squall and about 179 k triangles.
8. **Smaller fixes:** the hotel's neon is a gull, not a crescent and star (section 13's no-emblem rule); the promenade's
   palms stop at s 170 (20 m clear of the kicker's flight zone) and the north row starts at about s 110 (the sight
   line); the lamp post near s 45 drops for the same reason; `rampAhead_baycity` no longer promises a falling street;
   P5's test runs at density 1; the lap-time note on E3 had its sign backwards.

### 17.2 Checked against the engine, and holds

- Both routes build with E1 and E3 in under 300 ms; section 5.4's lengths, radii, grades, bridge samples and gates
  (`city/out_verify.txt`, `critic2/out_kickers2.txt`, `critic2/out_stats.txt`).
- The kickers: planned 71.3, 74.9 and 37.1 m/s at the lips, the least over the next 110 m the same (no braking in the
  air); nominal flights 9.0–9.4 m high; no checkpoint in a kicker's window; every kicker's ring 4.5–4.9 m over its
  own road at its station (`critic2/out_ringroad.txt`; the road 8 m upstream is up to 1.6 m higher, but a ring hangs
  across the road, not along it, and rings only score).
- The sunset: `sunToward` gives 18.801 h and 0.401 for `GAP_SIGHT`; the sun's path stays clear of both towers from
  the start to the deadline; the fog stays 32.8 m under the line at full cover; race time, and so the sky, runs on
  after the flag (`src/game/race.ts`), so the win line's "keep watching" is true.
- Scenery: 1,448 and 266 items at density 1, no clearance violation (`critic2/out_scenery3.txt`).
- Originality: the bridge is never named in this file, and its towers keep LANDMARKS' original design (elliptical
  portals, diminishing X panels, an oculus crown, smooth tapered legs); the name test (section 13) still covers the
  code. The city may be called San Francisco.

### 17.3 Open risks

1. **Rival wall hits** stay at 0.44 (the Albatross field) and 0.60 (the Gannet field) per rival-lap on Lantern, against
   Japan's 0.30 and 0.53: most of them 34 m past the reservoir gate's lip, where a gliding car brushes the wall
   (Japan's gates show the same 14–16 m past their lips, `critic/out_gatehits.txt`). The fix is the AI's (G-3 and
   its coasting band, L4). P7 records the merged build's numbers in `DECISIONS.md`.
2. **The Gannet pilot brushes the plaza corner's exit** (s 3,009–3,017; 8.0–8.4 m/s into the bollard line where
   measured, just over the hard-hit line) 13 times in 14 laps with E3, in traffic or alone; without E3 it never does
   (`critic2/out_e3var.txt`, `out_e3var3.txt`, `out_promenade.txt`). The foot crossing's terrace (y 10, s 2,889–2,899)
   leaves a car light or airborne over 2,880–2,910, inside the corner's braking zone; with E3 the Gannet reaches it
   straight and about 1 m/s faster (with the Bends-only cut it turned in at 34.0 m/s against a plan of 29.8,
   `critic2/out_trace.txt`). A bigger cut clears it only at 4 m/s with an 80 m lead-in, which costs the Albatross 6 s
   (`critic2/out_e3var2.txt`). The fix is L4 (no braking planned on airborne road). Without it, P1 tries easing the
   Drop's last block into the foot crossing (a longer sag, the ground following) and keeps it if the brush goes and
   the crossing still reads as a terrace. Players are never the pilot, so nothing waits on this.
3. **The kickers are unflown.** `rampAt` returns 0 on the lead branch, so no car has jumped them in the engine. The
   Drop's kicker launches at 37 m/s onto a 20 % fall (landings judged as rough until L5); a boosted car flies past the
   nominal 70 m; six cars reach the promenade kicker together on Lamplighter's lap 1. P7 flies all three on the
   gameplay branch before M3 and moves a lip if one misbehaves (Fogline's 2,740 also passes the contract).
4. **The budget is estimated** from the specs, and Japan measured wider than its own estimates. The per-merge
   measures (section 16) are the gate; the share is measured against a base built from the same commit (12.1).
5. **The fabric** is the biggest art risk (triangles, memory, build time). It has L1-only shadows, the block mask,
   idle building, and P4's memory and time tests; the first cut if it runs over is Medium's D0 from 160 to 120 m.
6. **The smaller `fine` mask.** The grid's painted street lines are now only as sharp as the base terrain's vertices;
   the house rows carry the grid. If the streets read as smears in `hilltop-medium`, add the grid within 60 m of the
   routes back to the mask (+40–60 k terrain triangles on Medium, `critic2/out_fine2.txt`).
7. **The sunset on screen.** The towers (1.7–1.9 km) are inside Medium's 3,600 m far plane, but nothing has been
   rendered: if the distance haze washes them out at 18.8 h, hold the fog term at its clear-sky density for this
   event (GAMEPLAY §11, item 10). P2 and P6 look at `gap-medium` before M2.
8. **The vertex-drop mask:** drop a vertex by writing `gl_Position = vec4(0.0, 0.0, 2.0, 1.0)` (beyond the far clip
   plane). All of a house's vertices share one `aBlock`, so no triangle is ever half-dropped. Three.js still counts
   the whole mesh, and the tables count it that way.
9. **Half-built shots:** in `?test` runs the fabric builds every tile before the first race frame (section 8.2), or
   SwiftShader's slow frames would catch the city half-built and under-count it.
10. **The two lead decisions** (the grade, the first kicker) have one-line fallbacks. P1 asks at M1; nothing waits.
11. **The fog's readability** on Low (the deck alone) and at noon (cover 0.15): check `fogline-grid-low` and the
    trial's look before M3.
12. **The gully glide shot's camera** is approximate (12.3): P7 sets it from `scripts/gate-trace.ts`'s path.
13. **The effort estimates** assume ports of working prototypes. P2 (the shader patches and the atlas) is the
    tightest: if its API commit slips past about 0.3 days, P3, P4 and P6 slip with it, so start P5 in its place.
14. **Not verified:** nothing was rendered (the sunset, the fog and the towers were checked by geometry only, the
    kickers by the contract's nominal flight only); the generators' triangle counts are their prototypes'
    (`lm/out/`); the budget is estimated. The route numbers, gate spans, heights, the engine fields, the kickers, the
    scenery counts, the `fine` cost and the rival sims were run against the real `Track`, `placeScenery` and AI
    (`city/`, `critic/`, `critic2/`).
