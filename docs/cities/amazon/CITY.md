# Amazon (Sumaúma Falls): the buildable design (CITY.md)

The one document the Amazon builders follow. It merges `LAYOUT.md`, `LANDMARKS.md`, `ATMOSPHERE.md` and `GAMEPLAY.md`
(all in this folder) and fits them to:
- the city framework as built on the lead's branch `claude/cool-knuth-tk6bhd` (`src/cities/types.ts`, `artTypes.ts`,
  `src/world/track.ts`, `sceneryLayout.ts`, `scripts/check-world.ts`);
- the gameplay contract (`../../gameplay/GAMEPLAY.md` §11, `src/world/placements.ts`);
- the build brief (`../../handoff/BUILD-BRIEF.md`).

It ends with eight build packages (section 16) and their integration order (section 17). 8 December 2026.

**Critic's pass (8 December 2026).** An adversarial review checked this file against the real engine and rewrote the
budget (section 13), the scope (section 16), the Leap's camera and framing (sections 2.3, 5.3, 6.3), and added the
Sentinel tree (section 7). Section 18 lists every change and the open risks. Where section 18 and an older line
disagree, section 18 wins.

## 0. Read me first

- **Authority.** A value in this file wins. "Adopted" means: build that source section exactly as written, with only
  the changes this file lists. Anything in a source document that this file contradicts is void. Section 15 lists
  every conflict and how it was settled.
- **The brief wins over this file**, except on how the Amazon looks and plays.
- **Sources you will open.** Paths are relative to `/tmp/claude-0/s/739445758018/scratchpad/`. In the repo,
  `cities/amazon/…` is `docs/cities/amazon/…`, `japan/DESIGN.md` is `docs/cities/FRAMEWORK.md`, `gameplay/GAMEPLAY.md`
  is `docs/GAMEPLAY.md` and `handoff/BUILD-BRIEF.md` is `docs/cities/BUILD-BRIEF.md`.
  - `cities/amazon/LAYOUT.md`: routes, terrain, the placement map (the geometric anchor), `routes.json` (the frozen
    points);
  - `cities/amazon/LANDMARKS.md`: every built thing, the palette, atlases, materials, LOD and districts;
  - `cities/amazon/ATMOSPHERE.md`: ground paint, the six tree kinds, water, sky, weather, night lights, sound;
  - `cities/amazon/GAMEPLAY.md`: events, flights, rings, crowds, hazards, cameras, AI, radio;
  - `japan/DESIGN.md` §1: the framework's rules (1.1 rules, 1.9 check-world, 1.11 the recipe for cities 2–10);
  - `gameplay/GAMEPLAY.md` §11 (and B6 for time trials, B11 for radio) and `src/world/placements.ts`: `RampSite`,
    `RingSite`, `CrowdSite`, `RAMP`, `FLY`, `RING`, `validateRamps`, `validateRings`, `resolveRings`,
    `rampFlightZones`.
- **Prototypes you may port** (same folder):
  - `sim/src/world/amazon.ts`: the height function. Port it without the tepuis (section 4.1).
  - `sim/routesAmazon.ts`: the route builders. Section 5's RouteDefs and `routes.json`'s points supersede them.
  - `sim/land.ts`: the framework `Land`.
  - `lm/geo.ts`, `lm/*.ts`: the landmark builders and the `Kit` helpers (`tube`, `blob`, `fin`, `cards`, `sag`,
    `prism`).
  - `atmo/kinds.ts`: the six tree kinds. `atmo/scatter.ts`: `pick()`'s weights, patches and groves.
  - `synth/hollowhop.ts`, `synth/spots.ts`, `synth/zones.ts`: this file's checks of the new first ramp, its ring, the
    drift-zone change, the checkpoints and the Hollow's clearances. Run them with
    `node_modules/.bin/tsx <file>` from `synth/`.
- **Hard rules** (BUILD-BRIEF §3–4):
  - **Files.** The Amazon's files are `src/cities/amazon/**`, the one test file `tests/cities/amazon.test.ts` and
    `docs/cities/amazon/**`, plus one appended line each in `src/cities/index.ts` and `src/cities/art.ts`.
  - **Engine changes.** The Amazon builds and passes every check with no engine change; **its Medium budget needs E5**
    (section 13), and the Leap's framing wants E8's gate `look` (section 6.3), so the city adds both in Tier 1. Engine
    changes (section 2.3) are new optional fields with defaults that change nothing for other cities, or new files,
    each recorded in `docs/cities/amazon/ENGINE-CHANGES.md`. Never in the gameplay files the brief lists.
  - **Content.** Procedural geometry and canvas textures only: no downloaded models or images, and no network or AI
    calls at run time.
  - **Sound.** No test makes a sound. Browser runs are muted headless Chromium with the brief's flags
    (`--mute-audio --use-angle=swiftshader --enable-unsafe-swiftshader --ignore-gpu-blocklist`); never
    `playwright install`.
  - **Names and respect.** Everything we build has an invented name. There is **no lettering** on any sign, banner,
    board or hull, and no brand, logo, club, crest or real car make. Sacred and cultural sites are passed beside, never
    through, and nothing of theirs can be hit, broken or burnt (section 14).
  - **Performance.** No new post effects, and no allocations per frame.

## 1. The Amazon in one page

- **The place.** Sumaúma Falls: a wide brown river in the south (y 0); a floodplain of creeks, a black-water lagoon
  and a flooded forest (ground 2–7 m); a 45–50 m escarpment; and a sandstone plateau (about 52 m at the rim). A 47 m
  waterfall drops off the plateau into a round gorge under a 100 m emergent kapok, **the Mother Tree**. Two tabletop
  mountains (tepuis) stand on the northern horizon.
- **The look.** Pale kapok buttress roots taller than the car; rope-and-plank bridges and log trestles with nothing
  above the deck; caimans basking on sandbars; macaws, butterflies, mist and light shafts by day; fireflies, lanterns
  and eyeshine at night; an overgrown stone causeway with fire bowls and two seated jaguar guardians.
- **Two routes.**
  - *Sumaúma Canopy Run* (`amazon-canopy`): a 3,804 m sprint from the river grid, through the roots, a hollow fallen
    trunk and the open bridges, up the Canopy Stair onto the plateau, across the gorge in front of the falls (**the
    Leap**), down Onça Causeway and along the beach. Three ramps (the new **Hollow Jump** at race m 590, the
    Turnstile Launch, the Causeway Step), four rings, three drift zones and 1,016 m of open edge.
  - *Várzea Loop* (`amazon-varzea`): a 1,829 m circuit sharing the start and the roots, then down Caiman Creek and
    back on a boardwalk through the flooded forest, gliding across Lily Lagoon. One ramp (the Root Hop), two rings and
    172 m of open edge a lap.
- **Five events**, the Sumaúma Cup (`amazon-cup`): Golden Canopy (golden-hour sprint), Buttress Ballet (morning drift),
  Cloudburst (storm sprint), Sun in the Crown (sunset circuit: beat the sun into the Mother Tree's crown) and Firefly
  Night (five-lap night circuit). Plus two time trials, made by the contract from the first and last events.
- **Hazards are open edges, not walls.** Falling off means a respawn. That needs two engine changes (E1, E2) and the
  AI's edge manners (E4). Until they land, the open stretches show no rail but keep the engine's invisible wall
  (section 2.3).
- **Budget.** The brief's caps (about 200 draws and 625 k triangles on Medium) are for the **whole frame**, and the
  engine's own base (terrain, road, six cars and their shadows, tyre effects, post) already measures about 100–115
  draws and 230–340 k. So the Amazon's own share is about **85 draws and 285 k per view**, and the forest gets at most
  50 draws and 200 k of it, shadow casters included (section 13.1). The forest model's worst view (364 k plus 60 k of
  shadow) is twice that: E5 is Tier 1 and P6 thins the forest to fit before M2. Seven merged landmark districts with
  three LODs, six instanced tree kinds, one canopy shell. Code only.
- **Scope.** Tier 1 ships by M3, about **2.0 agent-days** in eight packages: most geometry is ported from the
  prototypes in `lm/` and `atmo/`, and palafitas, petroglyphs, drift debris, the Caiman Steps' curtains and the gantry
  cap moved to Tier 2 (section 16). Tier 2 (section 16.9) is polish, started only once M3 passes.

## 2. Framework fit

### 2.1 Files and owners

All paths are under `src/cities/amazon/` unless noted. "Pure" files import no three.js, so Node scripts and tests can
load them.

| File | Pure | Holds | Package |
|---|---|---|---|
| `index.ts` | yes | the `CityDef` `amazon` (P1's skeleton, P8 finishes it) | P1 → P8 |
| `places.ts` | yes | every constant two or more packages share (section 2.4) | P1 |
| `terrain.ts` | yes | `amazonHeight`, `zoneAt`, `canopyTop`, `rimZ`, `bankZ`, `farBankZ`, `plateauWaterAt` (ported from `sim/src/world/amazon.ts`) | P1 |
| `land.ts` | yes | the `Land`: height, biome, trees, noise, `seaLevel: 0`, `waters`, `waterAt`, `fine`, `ground` | P1 |
| `roadDist.ts` | yes | the road-distance grid (section 4.5) | P1 |
| `routes.ts`, `points.ts` | yes | both `RouteDef`s, `ROUTES`, `ROUTE_ORDER`; the frozen points from `routes.json` | P1 |
| `checks.ts` | yes | the check-only `FixedProp`s (section 7.2), `CHECK_KINDS`, `CHECK_SIZES` | P1 |
| `kit.ts` | yes | the `CityKit` (P1's skeleton; P5 and P6 fill their parts; P8 finishes) | P1 → P8 |
| `trees.ts` | yes | the `SceneryKit` (six kinds) and its `pick` | P6 |
| `riverside.ts` | yes | the river's props, stands and crowd groups: `RIVER_SIZES`, `riverFixed(track)`, `riverWants(track)` | P5 |
| `sky.ts` | yes | `SKY` (key tints), weather keys, `AMZ_LAMPS` | P1 |
| `audio.ts` | yes | the `CityAudio` (the built API) | P1 |
| `events.ts`, `radio.ts` | yes | the cup, the five events, `CROWN`, `RADIO` and `RADIO_B11` (the contract makes the two time trials; P8 re-times the targets) | P1 → P8 |
| `art.ts` | no | the `CityArt` (assembles every art module) | P2 → P8 |
| `art/atlas.ts`, `art/materials.ts`, `art/core.ts` | no | the three atlases and three materials; the `Kit`, `Part`, the district builder and LOD manager | P2 |
| `art/giants.ts` | no | the Mother Tree, the Turnstile Tree and the Sentinel (section 7.1) | P2 |
| `art/ruins.ts` | no | the Sun Terrace and its fig, the jaguars, the causeway dress, fire bowls, root fins (petroglyph rocks: Tier 2) | P3 |
| `art/falls.ts` | no | the falls' rock frame and the gorge head's dressing | P3 |
| `art/flight.ts` | no | kicker dress, the gates' dress, the ring skin, the closure's lanterns (the gantry cap: Tier 2) | P3 |
| `src/world/track.ts` (one optional field), `src/game/camera.ts` (about 10 lines) | no | E8's gate `look` (sections 2.3, 6.3), recorded in ENGINE-CHANGES.md | P3 |
| `art/spans.ts`, `art/deck.ts`, `art/casings.ts` | no | the dressed spans, the deck overlay, the pillar casings | P4 |
| `art/arches.ts` | no | the Hollow and the Lianas | P4 |
| `art/river.ts`, `art/stands.ts`, `art/props.ts` | no | riverboats, canoes, the jetty, torches and lanterns (palafitas: Tier 2); the stands; `buildProps` | P5 |
| `art/crowd.ts`, `art/creatures.ts` | no | the visible crowds; caimans, lily pads and macaws | P5 |
| `art/trees.ts`, `art/shell.ts` | no | the six kinds' geometry and colours; the canopy shell | P6 |
| `art/waters.ts`, `art/fallsWater.ts` | no | the plateau river's ribbon; the falls' curtains and spray with the rainbow (the Caiman Steps' curtains: Tier 2) | P7 |
| `art/fx.ts`, `art/life.ts`, `art/tepuis.ts` | no | mist banks, light shafts, rain streaks (drift debris: Tier 2); critter points (fireflies, butterflies); the tepuis | P7 |
| `src/world/scenery.ts`, `src/cities/types.ts` (optional fields only) | no | E5's per-kind LOD and shadow casters (sections 2.3, 10), recorded in ENGINE-CHANGES.md | P6 |
| `tests/cities/amazon.test.ts` | | the one test file, one `describe` block per package | each package, its own block |

**Tests.** BUILD-BRIEF §3 allows only `tests/cities/amazon.test.ts`. P1 creates it with eight `describe` blocks, each
holding an `it.todo` and separated by blank lines and a comment:
- `'P1 ground, routes and events'`;
- `'P2 look core and giants'`;
- `'P3 ruins, falls and flight dress'`;
- `'P4 spans, deck and arches'`;
- `'P5 river, people and creatures'`;
- `'P6 nature'`;
- `'P7 sky, water and life'`;
- `'P8 assembly'`.

Each package edits only its own block, so the merges touch separate hunks. `tests/cities.test.ts` must also pass for
the Amazon.

**Ids.** Routes, events, the cup and radio lines start with `amazon-`; radio scopes end `_amazon`. Prop kinds are
plain (`mother-tree`, `canoe`), because kits are per city.

### 2.2 The built API the Amazon uses (no change needed)

- **`CityDef`** as built:
  - `id 'amazon'`, `name 'Amazon'`, `place 'Sumaúma Falls'`, `tagline 'Climb out of the rainforest and leap the
    falls'`;
  - `land`, `routes`, `routeOrder ['amazon-canopy', 'amazon-varzea']`, `events`, `championships` (one cup),
    `firstEvent 'amazon-golden-canopy'`, `radio`;
  - `sky` (`{ keys, fogScale: 1.35 }`), `water` (`{ colour: '#6b4a2a', wind: 0.25, calm: 0.15 }`), no `backdrop`
    (the tepuis are an extra, section 11.6), `kit`, `audio`;
  - `credits: [['Sumaúma Falls', 'Rainforest, river, falls and ruins generated from the route data']]`.

  The registry line **appends** `amazon` to `CITIES`. The game's own `FIRST_EVENT` is `CITIES[0].firstEvent` and does
  not change (BUILD-BRIEF §3).
- **`Land.ground(x, z, h, ny, roadDist, theme, out)`**, `fine()`, `waterAt()`. `WaterBody` with `ellipses` and `calm`
  (a ripple normal scale: 0 is a mirror). The engine draws the water plane at `seaLevel` 0 with `city.water`, and
  `Track.sample` reports terrain under 0 as `surface: 'water'` at y 0. **It draws no `waters`**: the plateau river's
  surface is P7's ribbon (section 4.4).
- **`PropKit.fixed(track)`**: exact props that `scripts/check-world.ts` holds to the rules (`arch`, `underGlide`,
  `water`). Landmarks are drawn by the district meshes, so their fixed props are **check-only**: `buildProps` draws
  nothing for kinds in `CHECK_KINDS`. They still keep searched props and trees off the landmarks, and give the TV
  planner its bands.
- **`CityArt`**: `sceneryGeometry(kind, lod)`, `sceneryColour?`, `buildProps(items, shadows)`,
  `extras(track, ctx)` returning `CityExtra`s with `update(time, atm, camera)`, `setShadows`, `dispose` and `bands`.
- **Engine helpers:**
  - `Water` (`render/water.ts`, `{ colour, ripple }`);
  - `worldUniforms` (`uTime`, `uWet`) and `SCENERY_SHADOW_LAYER`;
  - `sunDirection`, `sunToward` and `cityKeys` (`render/tod.ts`);
  - `glideShape` and `Track` (`world/track.ts`);
  - the volcano backdrop's far-plane handling (`render/backdrop.ts`), which P7 copies for the tepuis;
  - `GLIDE_HALF_WIDTH` 8.6 and `SCENERY_CLEARANCE` 4.
- **Track facts the design relies on** (read from `track.ts`; don't change them):
  - DS = 2 m between samples; `halfW = 6.25 + clamp(70 / r, 0, 3)`; shoulder 2.6; the corridor edge is 8.85 m from
    the centre on a straight, the wall line 9.25 m (`halfW + shoulder + 0.4`).
  - A sample is a **bridge** where the road is more than `bridgeAbove` over the land: a 1.3 m skirt, no embankment,
    and concrete pillars (box 1.6 m, `#bfb6a6`) at lateral ±0.6·halfW every 12 samples. P4 cases them (section 8.3).
  - `barrierAt` takes the run-off's barrier past `raceEnd`. `computeWalls()` runs in the constructor, so **a `'none'`
    zone hides its rail but still collides** (see E1).
  - A gate's glide line starts at lateral `side·(0.12·hw + hw + 2.6)/2` at the lip: **+4.90 m at the Leap and
    +4.87 m at Lily Lagoon**, both on the road's right. Gate dress is measured from that line, not the road centre.
- **The scenery's placement grid:** 6.5 m cells from 0 to 150 m from the road, 14 m cells from 150 to 720 m. Plants
  skip ground under `seaLevel + 1.0` and water + 0.6, and keep off `propBlocks`. The built `pick` gets no road distance,
  so P6 reads `roadDist.ts`.
- **check-world's thresholds** with the contract merged (plan to them):
  - every prop's footprint ≥ 4 m from the corridor edge and ≥ 4 m from the glide band, so **≥ 12.6 m from a glide
    line**;
  - props over 10 m tall ≥ 20 m from the glide band (**≥ 28.6 m from the line**);
  - arch posts ≥ 2.5 m beyond the wall line, with a barrier other than `'none'` in front, and ≥ 12.6 m from a glide
    line; the arch beam ≥ 6.5 m over the highest road sample under it and ≥ 4 m over any glide;
  - `underGlide` props within the band have their top ≥ 10 m under the line;
  - nothing on water (terrain under 0, or `waterAt`) unless `water: true`;
  - for `arch` entries, `ux = cos(rot)`, `uz = −sin(rot)` is the beam's axis across the road.
- **The contract's §11.4, the Amazon's own test** (check-world doesn't run it): overhead things keep out of every
  `rampFlightZones` span, or have their underside at road + 16 m or higher there. Gate posts stay 12.6 m from the line
  and lintels ≥ 4 m above it. Landmarks over 10 m tall keep 20 m from glide lines and flight zones.
- **The contract's §11.3 and §11.5** (`validateRamps`, `validateRings`; and career race 1's kicker 150–600 m in, which
  the brief makes the first race's rule): section 5.4 pins the results.

### 2.3 Engine requests, each with its fallback

The Amazon must build and pass every check without any of them.
- **Lead only:** E2, E4 and E11 touch files the brief forbids (`race.ts`, `ai.ts`, `placements.ts` internals). Ask the
  lead in the M1 report.
- **The city may add** E1, E3b, E5, E8's gate `look`, E9 and E12 itself (a new file or an optional field; defaults
  that change nothing; each recorded in `docs/cities/amazon/ENGINE-CHANGES.md`), under the conditions in the table.
  **Tier 1 adds E3b (P4), E5 (P6) and E8's gate `look` (P3)**; E1, E9 and E12 wait for Tier 2 (section 16.9). If
  another city lands the same field first, use theirs and drop the copy.
- **The rest is Tier 2**, or not needed.

| # | Request | Owner | The Amazon uses it for | Without it |
|---|---|---|---|---|
| E1 | **Open edges**: `barrierZones[].open?: boolean` (default false). `true` builds no wall for that zone (set `raceEnd` before `computeWalls()`, or skip `open` zones in it). Shared with Greece's R1. | lead; the city may add it (opt-in) | the owner's "no barriers on bridges and canopy roads" | `'none'` zones show no rail but keep their invisible wall: nobody falls |
| E2 | **Falls and respawns**: a player fall respawn (3 m below the road for 0.5 s, or water); the splash tested against the water's own surface (`waterY(x, z)`, not `y < 0.6`); respawn points round gates (GAMEPLAY §3.3) | lead only (`race.ts`) | "falling off means a respawn" | `OPEN_EDGES = false`: E1's flag is never set, even if E1 exists |
| E3 | **Deck skins**: `dressedSpans[].surface?: 'planks' \| 'stone'` selects a road-shader cell (LANDMARKS §22.2-1) | lead | planks and pavers on the spans | P4's deck overlay (section 8.2) |
| E3b | **Pillar gaps**: `RouteDef.pillarGaps?: [number, number][]` (default none); the pillar loop in `roadMesh.ts` skips samples inside a gap | the city, Tier 1 (P4) | the rope span and Brink Bridge hanging free | lashed three-log towers under them (section 8.3) |
| E4 | **AI edge manners and gate courtesy** (GAMEPLAY §7.2 fixes 1–3) | lead only (`ai.ts`) | rivals keeping to the open bridges; no player boxed out of the Leap | `BRINK_OPEN = false` (Brink Bridge keeps wood rails); 2 of 12 sim runs refused the player at the Leap in traffic |
| E5 | **Scenery LOD**: `SceneryKit.lodAt?` (per-kind LOD1 distance on Medium, scaled by distance / 650), `shadowLodBeyond?`, `casters?` (ATMOSPHERE A2, A3, A3b). The base already swaps every kind to its simple mesh at 0.6 × the scenery distance (390 m on Medium, `SIMPLE_FROM` in `scenery.ts`) and already limits shadow casters to the shadow box; E5 makes the swap distance per kind | **the city, Tier 1 (P6)**: the budget needs it (section 13.1) | kapok 120, canopy 160, palm 110, strangler 120, understory 70, rock 50 m; shadow LOD past 60 m; casters kapok, canopy, palm and strangler (palm and strangler go `shadowless` first if the share needs it, section 13.3) | scenery 536 k worst + 167 k shadow on Medium, about 2.5 times the forest's share: no fallback fits |
| E6 | **Planned route fields** (DESIGN §1.3): `setPieces` (with `side?`), `dressedSpans`, `arches`, `lampZones` | lead | replay shots, lamp pools on the causeway, beach and boardwalk | `PLANNED` constants (section 5.3): the city's art reads them; the director's default shots; no lamp pools |
| E7 | `lampZones[].colour?` and per-zone `spacing` in the road shader (ATMOSPHERE A8) | lead | three kinds of firelight | one colour, when E6 lands |
| E8 | **Camera hints**: `WingGateDef.look?: { yaw, from, to }` (copied into `WingGate.look`), `CityDef.title?` (GAMEPLAY C6). `yaw` is radians, **+ to the car's right** like every lateral in this file; `from`/`to` are glide fractions. In `camera.ts`'s chase branch, when `car.glideGate?.look` is set: `u` = the car's progress along `start → target` (a dot product over `span²`, no allocation), `w` = a smooth bump (in over the first 30 % of `from…to`, out over the last 30 %), and `target -= look.yaw * w` (camera.ts's `yaw` grows to the left). No `look`, no change | **the gate `look`: the city, Tier 1 (P3)**; `title?`: the lead | the Leap's chase camera turning toward the falls (section 6.3); the title shot | the default chase camera (the falls leave the frame 1.6 s into the 4.9 s glide) and title hero |
| E9 | `CitySky.fogFalloff?` (ATMOSPHERE A5: 0.022 against 0.012) | the city may add it (Tier 2) | valley mist with a clearer plateau | `fogScale` 1.35 carries the haze |
| E10 | `CityAudio.place(route, s)` and synth layers (ATMOSPHERE §10) | lead | per-stretch beds | `place: () => 'forest'`, `beds: () => ({ coast: 0.35, forest: 0.4 })` |
| E11 | `RampSite.crowd?: boolean` (default true) | lead only (`placements.ts`) | no crowd sound at the Causeway Step's open lip | the sound plays; the visible group stands at s 2,575 behind the ruin wall |
| E12 | Sway law `aSway·y·min(y, 10)·0.0016` (ATMOSPHERE A1) | the city may add it (Tier 2) | tall crowns swaying gently | P6 caps crown `aSway` at 0.35 on the kapok and 0.6 on the canopy tree |
| E13 | `CityWater.opacity?`, `foam?`, `deep?`, `roughness?` (ATMOSPHERE A6) | lead | a silty river with buff foam | the built `{ colour, wind, calm }` |
| E14 | `BackdropDef.kind: 'mesa'` (LAYOUT ask 5) | not needed | | the tepuis are an extra (section 11.6) |
| E15 | `SceneryKit.minGround?` (A4) | not needed | | the flooded forest's hummocks are raised to 1.2 m (section 4.1) |
| E16 | a `uCar` uniform (LANDMARKS §22.2-5) | not needed | | the Lianas' tips part around the camera (section 8.5) |
| E17 | shared mist, rain-streak, lens-drop and critter helpers (A9) | not needed | | the city's own `art/fx.ts` and `art/life.ts`; lens drops are cut (13.4) |
| E18 | free gates (GAMEPLAY C5) | lead | B3's margins | not recommended for city 2 |

**Value order** (what to ask first): E1 with E2 (the owner's brief), E4, E3, E6, E8's `title?`, E7, E10, E12, E9, E13,
E11.

### 2.4 `places.ts`: the shared constants (frozen by P1's first commit)

Every number below is in this file's other sections; `places.ts` is where code reads them.

| Constant | Holds |
|---|---|
| `AMZ` | the terrain parameters ported from `sim/src/world/amazon.ts`, with the changes in 4.1 |
| `FALLS` | x 130–170, z −472, top 47.5, foot 0; spray foot (150, 3, −460); lip discs (section 7.2) |
| `GORGE` | the head pit (150, −430), r 40; the pool's sandbar (170, −413) |
| `MOTHER` | (78, 51.7, −508), yaw −2.35, trunk r 6, buttresses r 18, crown r 38 from y 108 to 152, top (78, 150, −508); glade r 34 |
| `TURNSTILE` | (−565, 5.1, −42), trunk r 7, buttresses r 12, 45 m |
| `SENTINEL` | (300, 52.5, −470), yaw 0.9: the Turnstile recipe scaled 1.15 across and 1.5 up (trunk r 8, buttresses r 14, 67 m, crown r ≤ 30) (section 7.1) |
| `HOLLOW` | centre (−259, 8, 115), axis along x, x −241…−277, inner r 15, outer r 17; the butt flanges at the east mouth (section 8.4) |
| `SUN_TERRACE` | (290, 50.5, −345), yaw 0.42, 40 × 40 m, 12 m tall plus its fig; clearing r 70 |
| `JAGUARS` | (476.8, 49.5, −199.8) yaw −1.31; (471.2, 45.3, −168.2) yaw −2.18 |
| `BRINK_ANCHORS` | (123.4, 52.5, −505.0) and (171.1, 52.3, −473.6), r 2.8, 30 m |
| `PLATFORM_TRUNKS` | (−408.5, −114.1), (−371.9, −87.5), (−345.3, −124.2), r 3, 16 m off the centre line |
| `LAGOON`, `FLOODED`, `ISLAND` | Lily Lagoon (−235, −2.2, 575) rx 62 rz 46; the flooded forest (−270, 548) rx 180 rz 66; the island (1200, 485) rx 130 rz 20 |
| `SANDBARS` | Caiman Crossing (−360, 0.4, 108) with its caiman area x −363…−352, z 92…101; (190, 590), (154, 360), (170, −413), (−298, −112), (−470, 310) |
| `PLATEAU_RIVER`, `CAIMAN_RAVINE` | the polylines from `amazon.ts` |
| `TEPUIS` | east (520, −2900) top 380 rx 560 rz 330 rot 0.25; west (−1450, −2650) top 260 rx 320 rz 220 rot −0.4 |
| `CLEARINGS` | `amazon.ts`'s list, plus the Mother Tree's glade (78, −508) r 34 |
| `DISTRICTS` | section 3.4's seven districts |
| `GATE_LINES` | each gate's real glide line: start, end, lateral offset at the lip (+4.90, +4.87), apex |
| `FLIGHT_SPANS` | `rampFlightZones` per route: sprint 611–731, 871–991, 2,665–2,785; circuit 725–845 |
| `ROOT_FINS` | Buttress Alley's about 40 root fins (position, yaw, length, height), generated once from a seed by P1's scratch script and written as literals (section 7.2) |
| `ROUTE_EXTRAS` | fields the base `RouteDef` doesn't have yet, spread into the RouteDefs: `canopy: { pillarGaps: [[1385, 1450], [2076, 2112]] }` (E3b, section 8.3) |
| `OPEN_EDGES`, `BRINK_OPEN` | both `false` until E1 + E2 (and E4 for Brink) land (section 2.3) |
| `PLANNED` | the planned route fields (section 5.3); the Leap's gate `look` waits here until P3 adds the field, then moves into the sprint's `wingGates[0]` (an object literal can't carry an unknown field) |

## 3. Look core (P2 builds it; everyone uses it)

### 3.1 Palette (sRGB) and roles

Adopted: LANDMARKS §2.1, verbatim. Additions from ATMOSPHERE, which win where the two differ:
- **Canopy shell crowns** (ATMOSPHERE §3.5): `#4f7a34` → `#24421f`, gaps `#16260f`, sunlit tops `#6a8f3a`, flowering
  `#f2c12e` and `#c0508a`.
- **Lily flowers** open `#f6efe6` and turn `#e89ab0` after 18.9 h (LANDMARKS' `#f4efe6` is void).
- **Plateau river** `#7a5a36`, white water `#e8dcc4`; **main river** `#6b4a2a`.
- **Laterite earth** (bare ground) `#5a3a24`; **road-edge dust** (Tier 2, section 16.9) `#8e4a2b`.
- **Lamps:** fire bowls `#ff8a3a`, beach torches `#ff9a48`, boardwalk lanterns `#ffc070` (`AMZ_LAMPS` in `sky.ts`).

### 3.2 Three materials for everything static

Adopted: LANDMARKS §2.2, with one change: the containers are **district merges** (3.4), not `BatchedMesh`es.
- `amz-solid`: `MeshStandardMaterial` (roughness 0.9, metalness 0), vertex colours times an `amz-atlas` cell, night
  glow from `amz-emit` added in `onBeforeCompile` (the `roadEnd.ts` way: `uNight`, `uTime`, flicker by cell).
- `amz-leaf`: the scenery material (`createSceneryMaterial`: `aSway`, light through the leaves), `alphaTest` 0.5,
  `DoubleSide`, the `amz-leafs` atlas.
- `amz-glow`: additive, depth test on, depth write off, camera-facing quads scaled by `uNight` (a 64² radial
  gradient).

**Every geometry carries** `position`, `normal`, `color` (moss baked in), `uv` in metres, `aCell`, `aSway` (0 rigid,
0–1 leaves, ropes and lianas) and `aGlow` (0 or an emissive cell). Leaf geometry also carries what the scenery shader
reads. Moss, wet and wear are baked into the vertex colours at build: LANDMARKS §2.5, adopted.

### 3.3 Atlases (painted on canvases on first use)

Adopted: LANDMARKS §2.3 (`amz-atlas`, 1024², 8 × 8 cells of 128 px, 4 px gutters, mipmaps to level 4) and §2.4
(`amz-leafs`, 512², 4 × 4), and the emissive `amz-emit` (512², black except row 4). The canopy shell's crown atlas
(512², ATMOSPHERE §3.5) is P6's.
- **Painted lazily, never at import.** `src/cities/art.ts` imports every city's art module statically, so the Amazon's
  module loads for every player, Japan's included. The painters run on the first Amazon call (`sceneryGeometry`,
  `buildProps` or `extras`), keep their canvases and textures at module scope, and never run for another city. P2's
  test imports `art.ts` and checks that no canvas was created.
- **Only the cells Tier 1 uses** are painted in detail; a cell only Tier 2 needs is a flat colour until then.
- **No lettering anywhere.** No painter calls `fillText` or `strokeText` (P2's test spies on the 2D context). The
  corner boards are chevrons; the streamers are chevron bands, never feathers or headdresses.
- **Time:** `amz-atlas` ≤ 120 ms on first use; `amz-leafs` and `amz-emit` ≤ 40 ms each. About 10 MB of GPU memory
  with mipmaps (5.6 MB for the 1024² atlas, 1.4 MB for each 512² one, the crown atlas included).

### 3.4 Districts, LOD and the API P2 freezes first

**Seven districts.** Every static built thing belongs to exactly one. A district is merged into one mesh per material
per LOD (three LODs), so a district in view costs 2 draws (solid and leaf) plus its share of the one glow draw.

| District | Holds | Bounds (x; z) |
|---|---|---|
| `start` | the grid, the start stands, the creek mouth's sandbar dress, riverboat 2 at (60, 0, 672) | 0…300; 380…720 |
| `creek` | Buttress Alley's root fins, the Hollow, Caiman Crossing, the Turnstile Tree, the Turnstile Launch's dress, the Root Hop's roots | −650…0; −150…450 |
| `stair` | the Canopy Stair's spans, the platform trunks, the Caiman Steps' rocks | −560…−160; −340…−50 |
| `plateau` | the Leap's dress, the Mother Tree, the Sentinel, the falls' frame, Brink Bridge and its anchors, the east-rim stand, the Sun Terrace, the jaguars | −20…560; −620…−150 |
| `causeway` | the embankment and viaduct dress, the fire bowls, the Causeway Step, the Lianas | 450…1,300; −250…360 |
| `finish` | the beach, the finish stands, riverboat 1 at (1,360, 0, 412), the torches, the closure, the optional landing | 1,000…1,800; 300…700 |
| `lagoon` | the boardwalk, the lagoon platform, the jetty's dress | −460…0; 450…650 |

**LOD.** `D` is the quality's scenery distance: Low 380, Medium 650, High 850, Ultra 1,100 m.
- A district shows LOD0 within 0.45 D of the camera (to its bounds), LOD1 within 1.5 D, LOD2 beyond.
- 10 % hysteresis; checked every 0.25 s, never per frame.
- Inside a district, each part builds by its class (LANDMARKS §3.2):
  - `hero` and `large` parts take the district's LOD;
  - `small` parts appear only in LOD0;
  - `keepLod1` parts (the Mother Tree, the spans, the riverboats, the jaguars) use their LOD1 in LOD2.
- **Shadows:** a district casts only while its bounds are within the shadow extent of the focus (45, 60, 75, 90 m by
  preset). It casts from a shadow-only copy of its LOD1 geometry on `SCENERY_SHADOW_LAYER`. At most two districts cast
  at once.
- **Low:** LANDMARKS §3.2's Low list applies (no leaf fringe cards, bromeliads, moss cards, hammocks, surface roots or
  fungi; the Mother Tree's LOD1 crown on its LOD0 trunk).

**The API** (`art/core.ts`; P2's first commit freezes it, with stubs for every other art module):

```ts
export type Lod = 0 | 1 | 2;
export type MatId = 'solid' | 'leaf';
export type DistrictId = 'start' | 'creek' | 'stair' | 'plateau' | 'causeway' | 'finish' | 'lagoon';
export type LodClass = 'hero' | 'large' | 'small';
export interface PartOpts { cell?: number; sway?: number; glow?: number; tint?: string; m?: THREE.Matrix4 }
export interface Kit {
  add(mat: MatId, geo: THREE.BufferGeometry, o?: PartOpts): void;      // geometry is consumed (merged, then disposed)
  box(...a: BoxArgs): void; cylinder(...a: CylArgs): void; lathe(...a: LatheArgs): void;
  tube(...a: TubeArgs): void; blob(...a: BlobArgs): void; fin(...a: FinArgs): void;
  cards(...a: CardArgs): void; sag(...a: SagArgs): THREE.Vector3[]; prism(...a: PrismArgs): void;
  glow(kind: 'flame' | 'halo' | 'fungus' | 'eye' | 'window', at: THREE.Vector3, size: number): void;
  tris(mat?: MatId): number;
}
export interface Part {
  id: string; district: DistrictId; cls: LodClass; routes?: string[]; keepLod1?: boolean;
  build(lod: Lod, kit: Kit, track: Track): void;
  bands?: BandLike[];                                                   // the TV planner's bands
}
export function districtsExtra(parts: Part[], track: Track, ctx: ExtrasContext): CityExtra;
export const CELL: Record<string, number>;                              // named atlas cells for every package
// Stubs P2 commits, each returning [] until its package lands:
//   giants(), ruins(), fallsFrame(), flightDress(), spans(), deck(), casings(), arches(), river(), stands(): Part[]
//   crowd(), creatures(), shell(), waters(), fallsWater(), fx(), life(), tepuis(): (track, ctx) => CityExtra[]
//   buildProps(items, shadows), amazonTree(kind, lod), amazonColour(kind, t, out)
```

The `*Args` tuples are `lm/geo.ts`'s helper signatures, ported. `routes` limits a part to the routes it serves (the
kickers' dress, for example). `art.ts` returns `[districtsExtra(allParts, track, ctx), ...the other extras]`.

**Rules for every art module:**
- No allocation in `update()`: scratch vectors at module scope.
- Every `CityExtra` disposes its geometries, materials and textures in `dispose()`.
- No new post effects, render targets or passes.

## 4. Ground and water (P1)

### 4.1 The height function

Adopted: LAYOUT §3.4 (`sim/src/world/amazon.ts`), ported to `terrain.ts`, with four changes:
1. **The tepuis leave the land.** Remove the `tepui()` loop from `naturalHeight` (line 255 of the prototype) and the
   `'tepui'` zone from `zoneAt` (line 279). They are P7's extra (section 11.6). `TEPUIS` stays in `places.ts`.
2. **The flooded forest's hummocks rise from 0.9 to 1.2 m** (line 235: `lerp(-0.7, 1.2, …)`), so trees can stand on
   them under the engine's `seaLevel + 1.0` rule. They stay out of the boardwalk's band and the glide band, as now.
3. **The Mother Tree's glade:** add `{ name: 'Mother Tree glade', x: 78, z: -508, r: 34 }` to `CLEARINGS`
   (understory and rock only).
4. Nothing else moves: the rim, the face, the gorge, the channels, the lagoon, the sandbars and the island are as the
   prototype has them.

**Zones** (the `biome` the framework sees): `river`, `flooded`, `beach`, `varzea`, `face`, `terra`, `gorge`, plus
`clearing` inside `CLEARINGS`.

### 4.2 Heights to check (P1's test, ±0.15 m)

Measured on the prototype (`synth/heights.ts`); the tepui change moves none of them.

| Point | (x, z) | Height | Zone |
|---|---|---|---|
| Mother Tree | (78, −508) | 51.71 | terra |
| Sun Terrace | (290, −345) | 50.49 | terra (clearing) |
| Turnstile Tree | (−565, −42) | 5.13 | varzea |
| Jaguar, north | (476.8, −199.8) | 49.46 | terra |
| Jaguar, south | (471.2, −168.2) | 45.33 | face |
| Falls curtain foot | (150, −472) | 38.04 | gorge |
| Start, west group | (70, 478) | 3.00 | varzea |
| Start, east stilt stand | (108, 540) | 4.28 | varzea |
| Finish beach | (1,295, 384) | 0.58 | beach |
| Finish forest edge | (1,295, 345) | 3.46 | varzea |
| The Leap, east rim | (230, −398) | 51.07 | terra (clearing) |
| Lagoon platform | (−235, 518) | −0.70 | river |
| Caiman Crossing sandbar | (−360, 108) | 0.40 | beach |
| Brink anchors | (123.4, −505), (171.1, −473.6) | 52.53, 52.32 | terra |

### 4.3 Ground paint

Adopted: ATMOSPHERE §2.1–2.2 (`GroundStyle` per biome and `paint()`), written as the built
`ground(x, z, h, ny, roadDist, theme, out)`. ATMOSPHERE's A7 needs no engine change: `ground()` returns the face's rock
mix (0.7) and the bare laterite (`#5a3a24`) itself.
- `tone`: 0 pale, 1 granite, over 1 wet and dark. The gorge walls ≈ 1.6; the beach's wet band (within 6 m of the
  water) 1.3.
- `veg` and `rock` drive the shared ground shader's grass and rock; `roadDist` softens the verge to laterite within
  3 m of the corridor.

### 4.4 Water

- **The river and everything at y 0** (creeks, the gorge pool, Lily Lagoon, the flooded forest): the shared water
  plane at `seaLevel` 0 with `CityWater { colour: '#6b4a2a', wind: 0.25, calm: 0.15 }`. ATMOSPHERE's per-body colours
  at y 0 (the lagoon's black water, Caiman Creek's) are cut: one plane, one colour.
- **The plateau river** (`land.waters`):
  `{ id: 'plateau-river', kind: 'river', level: 47.5, ellipses, colour: '#7a5a36', calm: 0.25 }`. `ellipses` are
  circles of r = the channel's half-width at each `PLATEAU_RIVER` point and each midpoint. `waterAt` is
  `plateauWaterAt` (47.5 inside the channel, never over the gorge pit).
- **The engine draws no `waters`.** P7 draws the plateau river as a ribbon `Water` (`{ colour: '#7a5a36',
  ripple: 0.25 }`) along `PLATEAU_RIVER`, half-width 19 m, at 47.5. It stops 2 m short of the falls' lip, where the
  falls' curtain takes over. The last 12 m before the lip are white water `#e8dcc4` (a second ribbon or a vertex tint).
- Caimans, lilies, canoes, boats and floating leaves are props or extras with `water: true` or `ground: 'water'`.

### 4.5 The road-distance grid (`roadDist.ts`)

The built `pick` gets no road distance, and ATMOSPHERE's weights need it.
- A `Uint8Array` of metres to the nearest centre line of either route, capped at 255, on a 4 m grid over
  x −1,400…2,600 and z −1,400…1,500 (1,000 × 725 cells, 725 kB).
- Built lazily on first call with a two-pass chamfer distance transform seeded from both routes' points.
- `roadDist(x, z)` returns bilinear metres, and 255 outside the grid.
- **Acceptance:** builds in < 150 ms in Node; within 2 m of brute force at 1,000 random points within 300 m of a road.

### 4.6 Barriers

`CityKit.barriers`: `{ wood: { colour: '#6a5038', cap: '#5a4430' }, stone: { colour: '#8f8577', cap: '#55703a' } }`.
The circuit's omega keeps `wood` (LANDMARKS' rope rail is Tier 2, a look only).

## 5. Routes and placements (P1)

Adopted: LAYOUT §2.1–2.3 (legs, sections, open stretches, start, finish) and `routes.json` (the frozen, profiled
points: `points.ts` holds them as `[x, y, z]` triples), with the changes below. Ramps, rings and crowds are in the
contract's forms (GAMEPLAY §2.1, with this file's changes).

### 5.1 Sumaúma Canopy Run (`amazon-canopy`, sprint, `theme: 'canopy'`, `area: 'Sumaúma Falls'`)

`walk(92, 560, heading north)`. The pole is at (92, 3.9, 524), heading north; the race starts at road m 36 and finishes
at road m 3,840 on the beach, (1,296, 2.4, 365), heading east. The sprint stays 104 m over the recipe's 3.7 km cap, to
keep the river grid (section 15, item 34).

```ts
{
  id: 'amazon-canopy', city: 'amazon', land, name: 'Sumaúma Canopy Run', area: 'Sumaúma Falls', theme: 'canopy',
  closed: false, points: CANOPY_POINTS, width: 12.5, barrier: 'wood', bridgeAbove: 3.5, minY: 1.5,
  wingGates: [{ launch: [56, -425], land: [254, -425] }],                 // the Leap
  barrierZones: [
    { from: 765, to: 840, kind: 'none' },                                  // Caiman Crossing
    { from: 1150, to: 1585, kind: 'none' },                                // the Canopy Stair
    { from: 2064, to: 2124, kind: BRINK_OPEN ? 'none' : 'wood' },          // Brink Bridge (E4)
    { from: 2236, to: 2612, kind: 'stone' },                               // ruin walls, past the jaguars
    { from: 2612, to: 3058, kind: 'none' },                                // Onça Causeway
  ],                                                                       // + open: OPEN_EDGES on 'none' zones once E1 exists
  driftZones: [
    { from: 262, to: 612, name: 'Buttress Alley' },                        // ends where the Hollow Jump's kicker starts
    { from: 1040, to: 1140, name: 'Turnstile Tree' },
    { from: 3120, to: 3440, name: 'The Lianas' },
  ],
  checkpointSpacing: 370,
  runoff: { stopAt: 380, legs: [{ len: 120, curv: 0, grade: 0 }, { len: 160, curv: -1.2, grade: 0 }, { len: 180, curv: 0, grade: 0.01 }] },
  closure: { style: 'trestle', extras: ['logs'] },
  ramps: [
    { s: 626, kind: 'kicker', len: 14, h: 1.2, style: 'earth' },          // the Hollow Jump (new; race m 590)
    { s: 886, kind: 'kicker', len: 14, h: 1.2, style: 'earth' },          // the Turnstile Launch
    { s: 2680, kind: 'kicker', len: 20, h: 1.6, w: 7, style: 'stone' },   // the Causeway Step
  ],
  rings: [
    { ramp: 0, t: 0.6 },                                                   // Hollow Ring
    { ramp: 1, t: 0.5 },                                                   // Turnstile Ring
    { gate: 0, t: 0.475, lat: -5 },                                        // Falls Ring
    { ramp: 2, t: 0.55 },                                                  // Causeway Ring
  ],
  crowds: [{ x: 230, z: -398, size: 1.2 }, { s: 2575, side: 1, size: 0.6 }],
}
```

### 5.2 Várzea Loop (`amazon-varzea`, circuit, `theme: 'varzea'`, `area: 'Sumaúma Falls'`)

`walk(92, 470, heading north)`; the line is at (92, 3.0, 470), heading north.

```ts
{
  id: 'amazon-varzea', city: 'amazon', land, name: 'Várzea Loop', area: 'Sumaúma Falls', theme: 'varzea',
  closed: true, points: VARZEA_POINTS, width: 12.5, barrier: 'wood', bridgeAbove: 2, minY: 1.5,
  wingGates: [{ launch: [-344.3, 543], land: [-115.8, 543] }],             // Lily Lagoon
  barrierZones: [{ from: 1195, to: 1318, kind: 'none' }, { from: 1543, to: 1592, kind: 'none' }],
  driftZones: [{ from: 170, to: 520, name: 'Buttress Alley' }, { from: 1050, to: 1160, name: 'Caiman Corner' }],
  ramps: [{ s: 740, kind: 'kicker', len: 17, h: 1.2, w: 6, style: 'earth' }],   // the Root Hop
  rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.48, lat: 4, r: 4 }],             // Root Ring, Lily Ring
  crowds: [{ x: -235, z: 518, size: 1 }],                                        // the lagoon platform
}
```

### 5.3 Planned framework fields (`PLANNED` in `places.ts`)

The built `RouteDef` has none of these yet (E6, E7, E8). `PLANNED` holds them, the city's art reads the spans, arches
and lamps from it, and P8 moves each into the `RouteDef` if the field exists by M3.

**Stage 0 (the base's fields landed):** `setPieces` and `lampZones` (colours from `AMZ_LAMPS`) are now in the
`RouteDef`s (`routes.ts`), `title` is `CityDef.title = { side: 1, lookUp: 1.3 }` (the lead's numbers), and
`dressedSpans` entries name their look `dress` (the base's field). Both routes have `fall: { depth: 3 }`; the Causeway
Step's ramp has `crowd: false` (E11). The open-edge stretches build through `edgeZone()`: one zone per side with
`open: true` only while `OPEN_EDGES` (and, for Brink Bridge, `BRINK_OPEN`) is true; both stay false, so the zones
build as before. `PLANNED` keeps `dressedSpans` (the art's full span list), `arches` and `look`.

| Field | Sprint | Circuit |
|---|---|---|
| `setPieces` | 692 tunnel; 801 low; 1,416 crane; 1,962 glide, `side: 1` (LAYOUT's second `low` at 3,830 is dropped: each kind fires once) | 600 tunnel; 1,110 low; 1,301 glide, `side: 1`; 1,590 crane (moved out of the lagoon shortcut) |
| `dressedSpans` | 780–822 rope-plank; 1,178–1,290 trestle; 1,290–1,385 tree-platforms; 1,385–1,450 rope-span; 1,450–1,560 trestle; 2,076–2,112 rope-plank; 2,732–2,944 stone-viaduct; the stone deck over the whole causeway, 2,600–3,058 | 1,207–1,579 boardwalk |
| `arches` | 674–710 `hollow`; 3,120–3,440 `liana`, spacing 34 | 584–620 `hollow` |
| `lampZones` | 2,600–3,058 every 30 m, both sides, `#ff8a3a` (32 fire bowls); 3,640–3,870 every 25 m, left, `#ff9a48` (10 beach torches) | 1,195–1,592 every 20 m, both sides, `#ffc070` (40 lanterns) |
| gate `look` | the Leap: `{ yaw: -0.45, from: 0.05, to: 0.6 }` (toward the falls, on the left; `yaw` + to the right). P3 adds the field (E8) and moves this into `wingGates[0]` | none |
| `title` | the sprint's grid at 17.0 h: `{ side: 1, lookUp: 0.08 }` (past the car's flank, up the creek to the falls) | |

### 5.4 Numbers to pin (P1's test)

Measured with the engine's own `Track` and the contract's functions (`synth/`, `gameplay/check3.ts`, LAYOUT's
`verify.ts`):

| Check | Sprint | Circuit |
|---|---|---|
| Length | road 3,870 m; race 3,804 m (36 → 3,840) | 1,829 m; lap 1,827 m |
| Tightest corner, steepest grade | r 22.7 m at 2,186; 9.9 % at 1,590 | r 35.6 m; 7.7 % |
| Nearest approach of the road to itself | 71.0 m | |
| Bridge samples (deck y) | 780–822 (5.0); 1,178–1,560 (9.5 → 45.5); 2,076–2,112 (53.4); 2,732–2,944 (39.5 → 19.0) | 1,207–1,579 (1.8) |
| Open edge | 1,016 m (956 m while `BRINK_OPEN` is false) | 172 m a lap |
| Wing gate | the Leap 1,962 → 2,234: span 198 m, road round 272 m (1.38×), apex 7.8 m | Lily Lagoon 1,301 → 1,569: 228 m, 268 m (1.17×), apex 5.0 m |
| `validateRamps`, `validateRings` | pass | pass |
| `rampFlightZones` | 611–731, 871–991, 2,665–2,785 (top 12 m) | 725–845 |
| Rings (`resolveRings`, ±0.2 m) | Hollow (−235.1, 13.4, 115.1), yaw −1.571; Turnstile (−469.7, 14.7, 67.9), −2.442; Falls (149.3, 60.5, −427.4), 1.596; Causeway (591.5, 49.9, −165.6), 1.414 | Root (−368.7, 13.5, 230.7), −0.489; Lily (−235.1, 7.5, 549.9), 1.592 |
| First kicker | the Hollow Jump's lip at road 626 = race m 590 (the brief's 150–600) | |
| Checkpoints | 406, 776, 1,146, 1,516, 1,886, 2,256, 2,626, 2,996, 3,366, 3,736: none inside a flight zone or a kicker | the default spacing; none inside 725–845 |
| Drift zones | no kicker inside one | the same |
| Grade | nowhere over 10 % | the same |

Also: `new Track(...)` for each route takes < 300 ms in Node (83 ms and 39 ms measured).

**Re-checked by the critic with the base's own `Track` and `placements.ts`** (not `sim/`'s copy;
`critic/routes.ts`, output in `critic/routes.out`): every number above holds. Two more to know:
- **The Leap's speed margin is thin.** The racing line reaches the lip at 94 km/h against the gate's 86 km/h
  (`GLIDE.minSpeed` 24 m/s), because it brakes there for the r 25 road round just past the lip; 80 m before, it is at
  132 km/h. Lily Lagoon's lip is at 109 km/h. A player who brakes early for the bend they can see ahead can lose
  the gate. P8 checks the pilot opens the Leap in every timed run (`GATES=1 … time-events.ts`); if a run or the playtest
  misses it, set the existing optional `minSpeed: 22` on the Leap (no engine change).
- **The sprint is the longest race on the tour:** 114 s on the racing line (Japan's two are 69 s and 77 s), 14 bends
  under r 50 but none under r 22.7, against Japan's r 9.5–11.5 hairpins. It drives fast and flowing; the length was
  accepted in section 15, item 34.

## 6. The flight line

### 6.1 The real glide lines (`GATE_LINES`)

P1 builds each gate's line from `Track`'s own glide shape (`glideShape`), not from hand numbers.
- **The Leap:** the lip at (55.6, 51.7, −425), heading east. The line starts 4.90 m to the road's right (south,
  z ≈ −420.1), at lip y 52.9, and lands at y 52.7 after 198 m; apex 7.8 m.
- **Lily Lagoon:** the lip at (−344.8, 1.8, 543.4), heading east; the line starts 4.87 m to the right; lip y 3.0,
  landing y 2.0; apex 5.0 m.

Every gate-dress and landmark rule is measured from these lines: posts and props ≥ 12.6 m in plan, landmarks over
10 m ≥ 28.6 m, lintels ≥ 4 m above.

### 6.2 The gates' dress (P3)

Adopted: LANDMARKS §17, with positions fixed here (lateral is from the road's centre at the lip, + to the right):

| Gate | Item | Where | Size | Rule it meets |
|---|---|---|---|---|
| The Leap | the kicker | the framework's own 18 m kicker, in the plank cell with log ends | | |
| | the platform's edge | 12 laterite blocks, 1.2–2 m: north rows at lateral −15.0 and −17.5 for x 46, 51, 56; south rows at +19.5 and +22.0 for x 57, 61, 65 (±1 m seeded jitter) | about 500 triangles with the root tubes (r 0.5–0.9) gripping them | north: 4 m beyond the corridor; south: ≥ 12.6 m from the line plus the block's half-diagonal |
| | streamer poles ×2 | lateral −13.7 and +18.2 at the lip | 9 m; 3 chevron streamers each, 6 m long, swaying | 13.3 and 18.6 m from the line; 4 m beyond the corridor; under 10 m |
| | the lip's crowd | 6 figures on discs r 0.6, lateral +20…+26, x 40–55 | the crowd system's figures (P5) | on the south side, away from the falls |
| Lily Lagoon | the jetty | log piles under the kicker; the old boards either side 1.8 m below the road, ending in broken planks; net floats | | |
| | lantern poles ×2 | lateral −13.7 and +18.2 at the lip | 6 m, a lantern and a halo | as the Leap's poles |

### 6.3 Sumaúma Falls

- **The rock frame (P3):** adopted LANDMARKS §4, **without the lip boulder at local x +21** (it stood too close to
  Brink Bridge's approach). The lip boulders and the wet cliff (cells 3·4, 3·5) frame the curtain at x 130–170,
  z −472.
- **The water (P7):** adopted ATMOSPHERE §4.3: two draws. One is the curtains (front and back strips merged, about
  1,000 triangles, scrolling); the other is the spray at the foot (150, 3, −460) with the rainbow computed in its own
  shader, showing only when the sun is behind the camera. (The Caiman Steps' five short curtains are Tier 2.) The
  plateau river's ribbon stops 2 m short of the lip, and the curtain starts there.
- **Check entries** (P1): section 7.2's five `falls-lip` discs.
- **What the chase camera really sees** (the critic's check with `camera.ts`'s glide rig: 9.9 m back, +3.35 m, about
  75° tall at 40 m/s; `critic/routes.ts`, `critic/look.ts`):
  - **The approach is the hero shot:** the falls are dead ahead 150–100 m before the lip (21° right to 8° left, 250–200
    m away) with the Mother Tree straight behind them; keep that line of sight clear (P6: only understory and rock in the
    wedge between the road at sprint 1,812–1,962 and the falls' lip; the Leap's poles and blocks are fine).
  - **The glide passes the falls side-on.** With the default camera the falls leave the frame 1.6 s into the 4.9 s
    glide (t 0.32; at mid-glide they are 82° to the left, behind the camera's shoulder), the spray and its rainbow
    after the same third, and **the Mother Tree's crown is never in frame** (68–152° left and 22–39° up). On 4:3 the
    falls go at 1.2 s.
  - **Fixes in Tier 1:** E8's gate `look` (`yaw −0.45` over glide 0.05–0.6, section 5.3) keeps the falls in frame
    to 2.2 s (46 % of the glide; −0.22 gave 1.9 s); and **the Sentinel** (section 7.1), a 67 m kapok on the east rim at
    (300, −470), stands ahead and to the left for the whole glide (10° left at the lip, 16° at mid-glide, 37° at the
    landing, its crown climbing out of the top of the frame as the car lands), so the glide's second half flies
    toward a giant instead of at empty sky.
- **What it must show:**
  - from the grid, the falls catching gold 1 km ahead under the Mother Tree (Golden Canopy, 17.0 h), the Sentinel
    8° to their right on the skyline;
  - in the Leap (18.52 h), the falls on the left with the rainbow in the spray for **the first third of the glide**,
    then the Sentinel ahead over the landing. "Mid-Leap" stills of the falls and rainbow are replay and photo shots
    (section 12.4), not the live camera.

### 6.4 The ramps and their dress (P3, crowds P5)

| Ramp | Route, lip | Dress | Crowd |
|---|---|---|---|
| **Hollow Jump** (new) | sprint 626 (race m 590), heading west into the Hollow; lip (−193.1, 6.1, 115.1); nominal flight 70 m to (−263.1, 5.3, 115.1), apex 8.4 m; the Hollow Ring 5.9 m before the trunk's mouth | a bank of red laterite with kapok roots spilling over its sides, leading the eye into the trunk; two 4 m marker poles with chevron streamers, 4 m beyond the corridor | the automatic ramp spot: about 6 figures on the right (north) bank at s 600–620, ≥ 4 m beyond the corridor |
| **Turnstile Launch** | sprint 886, NW at the Turnstile Tree (181 m ahead) | a root-bound bank of red earth; two marker poles with chevron streamers (GAMEPLAY §11-12) | about 8 behind the rail on the right (the inside of the r 60) |
| **Causeway Step** | sprint 2,680, ESE down the causeway | the causeway's top step: heaved paver blocks, moss in the joints; no poles (the edges are open) | none at the lip: the group at s 2,575 behind the ruin wall (`crowds` entry; E11 would silence the lip) |
| **Root Hop** | circuit 740, (−352.3, 4.5, 199.8), heading 118° | the kicker in the kapok-bark cell with ridges across its hump; root tubes (r 0.9) rising 4 m beyond the corridor on both sides, so the eye joins them into one root arching over the road | about 6 on the creek-side bank |

**The kickers themselves** are the contract's (`placementsView`, one merged draw per style). P3 only dresses round them.

**Overhead clearance (§11.4).** Over every flight zone, nothing overhead is lower than road + 16 m.
- The Hollow is the only overhead thing in one: its inner surface is 16.64 m over the road's edge (section 8.4).
- P6 keeps tree crowns out: within 25 m of each zone's road span, `pick` grows only understory and rock
  (`FLIGHT_SPANS`).

### 6.5 The first 30 seconds (Golden Canopy; replaces GAMEPLAY §8)

The pilot starts last (P6, road 14 m). Times are approximate, after the green light.

| Time | Road m | What the player sees and does |
|---|---|---|
| −3.2 → 0 | grid | the countdown; a low shot past the rear wheels, the stilt stand's crowd to the right, the falls dead ahead under the Mother Tree |
| 0 → 7.5 | 14 → 186 | the start straight up Falls Creek, a macaw flock crossing, the falls growing ahead |
| 7.5 → 20 | 186 → 604 | **Buttress Alley** (drift zone 262–612): five bends between root fins; the boost bar fills (`boostFull`) |
| about 20.3 | 626 | **the Hollow Jump**: off the red-earth bank at about 123 km/h (`rampAhead` 150 m out) |
| 20.3 → 22.3 | 626 → about 696 | the first flight: through the **Hollow Ring** and into the fallen trunk's mouth, landing inside it; `launch`, `ring`, `landPerfect` |
| 22.3 → 25.5 | 696 → 816 | out of the Hollow, boost into **Caiman Crossing** (765–840): the plank bridge 5 m over the creek, caimans on the sandbar to the left |
| 25.5 → 28 | 816 → 886 | the r 60 right, then the **Turnstile Launch** |
| 28 → 30 | 886 → about 956 | the second flight, through the Turnstile Ring at the giant tree |

In 30 seconds a judge has seen the falls, a drift filling the boost, two flights through two rings, a tunnel that is a
tree, an open bridge over caimans and a giant tree. The Leap comes at about 1:00.

## 7. Landmarks (P2 and P3)

### 7.1 What is built where

Every recipe is adopted from LANDMARKS with the changes in the last column. Triangles are LANDMARKS' measured LOD 0 /
1 / 2.

| Landmark | Where | Package, module | Triangles | Changes |
|---|---|---|---|---|
| The Mother Tree (§5) | (78, 51.7, −508) | P2 `giants.ts` | 7,671 / 1,775 / 312 | yaw −2.35; its glade r 34 (section 4.1); `keepLod1` (its LOD1 is its far mesh: the crown is Sun in the Crown's finish line at 978 m); crown edge at most r 44 |
| The Turnstile Tree (§6) | (−565, 5.1, −42) | P2 `giants.ts` | 3,964 / 896 / 180 | none |
| **The Sentinel** (new; the Turnstile recipe) | (300, 52.5, −470), yaw 0.9 | P2 `giants.ts` | about 3,964 / 896 / 180 | `turnstileTree` with another seed, scaled 1.15 across and 1.5 up: trunk r 8, buttresses r 14, 67 m, crown r ≤ 30. Checked: ground 52.0–53.1 m round it, terra firme, no water within 30 m, 46 m from the sprint's road (s 2,276) and 65 m from the Leap's glide line, outside every clearing. `keepLod1`. Smaller than the Mother Tree (100 m), so the hierarchy holds |
| The Sun Terrace and its fig (§7) | (290, 50.5, −345) | P3 `ruins.ts` | 1,676 + 2,096 at LOD 0 | yaw 0.42 (the stair faces the Leap's landing); a ruin beside the road, 38.2 m clear, never touched by it |
| Onça Causeway dress (§8) | sprint 2,600–3,058 | P3 `ruins.ts` | about 1 k for the viaduct dress | the viaduct's arches are P4's spans; the 32 fire bowls hang on corbels, rims 0.2 m under the deck, 9.6 m from the centre |
| The jaguars (§8) | (476.8, 49.5, −199.8), yaw −1.31; (471.2, 45.3, −168.2), yaw −2.18 | P3 `ruins.ts` | 596 / 262 / 104 each | seated, 7 m to the ears on stepped plinths inside r 2.5; behind the stone wall, which now runs to 2,612 |
| Root fins (§12) | Buttress Alley, sprint 250–624 | P3 `ruins.ts` | about 70 each, about 40 | parallel to the road, ≥ 4 m beyond the corridor, 2–6 m tall (beside the road, never over it) |
| Petroglyph rocks (§19) | 6 by the creek road and the Steps | **Tier 2** (16.9) | 80 each | generic spirals and rings of our own |
| The falls' frame (§4) | x 130–170, z −472 | P3 `falls.ts` | 480 boulders + the cliff dress | without the x +21 boulder |
| The Hollow (§9) | sprint 674–710, circuit 584–620 | P4 `arches.ts` | about 2,000 / 340 / 160 | rebuilt at r 15 / 17, with butt flanges at the east mouth (section 8.4) |
| The Lianas (§11) | sprint 3,120–3,440 | P4 `arches.ts` | 464 / 136 each, 9 | tips part around the camera (section 8.5) |
| Spans (§10) | section 8.1 | P4 `spans.ts` | section 8.1 | casings and the deck overlay (8.2–8.3) |
| Riverboats, canoes, stands (§13, §16); palafitas Tier 2 | section 9 | P5 | | riverboat 2 at (60, 0, 672), yaw π/2: the same model as riverboat 1 |

### 7.2 Check entries (`checks.ts`; all check-only)

Every landmark gets `FixedProp`s that `check-world` holds to the rules, and that keep trees and searched props off it.
`y` is the ground unless stated.

| Kind | Where | Radius | Height | Flags |
|---|---|---|---|---|
| `falls-lip` ×5 | x 130, 140, 150, 160, 170; z −471; y 0 | 1.5 | 47.5 | `water: true` |
| `mother-tree` | (78, −508) | 18 | 98.4 | |
| `turnstile` | (−565, −42) | 12 | 45 | |
| `sentinel` | (300, −470) | 14 | 67 | |
| `brink-anchor` ×2 | (123.4, −505.0), (171.1, −473.6) | 2.8 | 30 | |
| `platform-trunk` ×3 | (−408.5, −114.1), (−371.9, −87.5), (−345.3, −124.2) | 3 | 45 | |
| `sun-terrace` | (290, −345) | 28 | 28.5 | |
| `jaguar` ×2 | (476.8, −199.8), (471.2, −168.2); rot −1.31, −2.18 | 2.5 | 8 | |
| `hollow-arch` ×7 | x −241, −247, …, −277 (every 6 m); z 115; y the route's road there | | 20 | `rot: Math.PI / 2`, `arch: { half: 15.1, clear: 16, post: 0.4 }` |
| `liana-arch` ×9 | sprint s = 3,130 + 34k (k = 0…8), at the centre line; `rot` across the road from `Track` | | 30 | `arch: { half: wallLine(s) + 2.85 + 1.7, clear: 13, post: 1.7 }` |
| `leap-pole` ×2, `lily-pole` ×2 | section 6.2 | 0.3 | 9, 6 | |
| `leap-block` ×12 | section 6.2 | the block's half-diagonal | 2 | |
| `leap-crowd` ×6 | section 6.2 | 0.6 | 1.8 | |
| `root-fin` ×about 40 | P3's list, generated into `places.ts` by P1 from a seed (`ROOT_FINS`) | a disc per 4 m of fin, r 1 | 2–6 | |
| `root-fin` ×5 more | the Hollow's butt flanges (section 8.4): one disc per 4 m of each flange, written into `ROOT_FINS` with the rest | r 1 | 6–9 | |
| `root-hop-root` ×2 | where each root tube meets the ground, 4 m beyond the corridor | 0.9 | 3 | |
| `caiman` | the sandbars' caiman areas (section 9.3) | 1.2 | 0.5 | the falls pool's are `underGlide` (55 m below the line) |

**§11.4 in P1's test:** every check entry and every P3/P4 part with an underside over the road is either outside all
`FLIGHT_SPANS` or has its underside ≥ road + 16 m there; every entry over 10 m tall is ≥ 28.6 m from each glide line
and ≥ 20 m from each flight zone's corridor edge.

## 8. Spans, deck and arches (P4)

### 8.1 Dressed spans

Adopted: LANDMARKS §10 (Caiman Crossing §10.1, the Canopy Stair §10.2, Brink Bridge §10.3, the boardwalk §10.5) and
the viaduct's arches (§8, §10.4), placed per road sample from `Track` and the spans in `PLANNED.dressedSpans`.

| Span | Route, m | Deck y | Build | LOD 0 / 1 (measured) |
|---|---|---|---|---|
| Caiman Crossing | sprint 780–822 | 5.0 | rope-and-plank on two log trestles (the engine's pillars, cased, are the trestles' posts); no rail | 1,110 / 282 |
| Trestle | sprint 1,178–1,290 | 9.5 → | 14 bents every 8 m, up to 13.6 m | 3,836 / 1,220 |
| Tree platforms | 1,290–1,385 | → 27.3 | 12 bents up to 23.7 m, plus the three platform trunks (16 m off the centre, ring platforms 1.8 m under the deck) | 4,152 / 1,416 |
| Rope span | 1,385–1,450 | | a 65 m stress ribbon 31 m over the Caiman Steps pool: four ropes dipping 4–5 m, hangers every 4 m | 2,560 / 728 |
| Trestle up the face | 1,450–1,560 | → 45.5 | 14 bents up to 30.4 m | 5,480 / 1,936 |
| Brink Bridge | 2,076–2,112 | 53.4 | rope-and-plank between the two anchor trees, 18 m upstream of the falls' lip | 1,002 / 270 |
| Onça viaduct | 2,732–2,944 | 39.5 → 19.0 | 13 modules of stone arches every 16 m, up to 9.5 m | 1,020 / 708 |
| Várzea Boardwalk | circuit 1,207–1,579 | 1.8 | 3 log stilts every 4 m (2 every 8 m at LOD 1), cross-beams, fascia beams | about 3.7 k / 0.9 k |

- **Nothing above the deck** on an open stretch: no rails, hand ropes or posts higher than the road. Where `BRINK_OPEN`
  is false, Brink Bridge gets the engine's wood rails, and that is fine.
- **Sway is visual only.** The rope span's and Brink Bridge's ropes and hangers sway in the vertex shader (±0.25 m,
  0.4 Hz, `aSway` 0 at the anchors and 1 mid-span). The deck and its overlay never move: collision never moves.
- Every bent stands on ground or rock; none stands in the river.

### 8.2 The deck overlay (`art/deck.ts`; E3's fallback, built in Tier 1)

Without it the plank and stone spans would show asphalt, white lines, curbs and the engine's skirt.
- For every `PLANNED.dressedSpans` entry, and for the causeway's stone deck (2,600–3,058), a strip that follows the
  road samples across ±(halfW + shoulder), 0.03 m above the road surface, with `polygonOffset` (−1, −1).
- **Cells:** planks (boards across the road, 1 cm gaps, uv in metres) on rope, trestle, platform and boardwalk spans;
  causeway pavers on the stone deck.
- **On bridge samples it also skins the engine's 1.3 m skirt** (a fascia strip down each edge) **and the deck's
  underside** (facing down), each 3 cm outside the engine's surfaces, matching `roadMesh.ts`'s dimensions.
- **LOD:** every sample at LOD 0; every 2nd sample at LOD 1, lifted 0.05 m; every 4th at LOD 2, lifted 0.10 m.
- It is part of its district's solid mesh: no extra draw. It is visual only. Skid marks draw under it on the spans,
  which is accepted.

### 8.3 Pillar casings (`art/casings.ts`) and pillar gaps

The engine draws a concrete pillar (box 1.6 m, `#bfb6a6`) under every 12th bridge sample, at lateral ±0.6·halfW, from
the deck's underside (road − 1.2) down to max(ground, −6), skipped under 1 m (`roadMesh.ts`, lines 256–280).
- **Casings.** P4 replicates that loop exactly with `Track` and wraps each pillar:
  - in a log (a 7-sided cylinder, r 1.0, log cell, lashing bands) on the timber spans and the boardwalk;
  - in a 2.0 m battered stone prism (sandstone cell) on the viaduct.
- **Pillar gaps (E3b; the city adds it in Tier 1).** A new optional `RouteDef.pillarGaps?: [number, number][]`
  (default none). The pillar loop skips samples whose `s` is inside a gap: 3 lines in `roadMesh.ts` plus the type in
  `track.ts`, recorded in ENGINE-CHANGES.md.
  - The sprint sets `[[1385, 1450], [2076, 2112]]`, so the rope span and Brink Bridge hang free.
  - **Without it**, those pillars are cased as lashed three-log towers, and the rope span reads as three short rope
    spans.

### 8.4 The Hollow (`art/arches.ts`)

Adopted: LANDMARKS §9's recipe (outer and inner shells, 4 rot holes with light-shaft cards, broken ends with splinter
teeth, 24 bracket fungi, 12 of them glowing at night, ferns, 3 saplings), **rebuilt larger** so that it can stand over
the Hollow Jump's flight zone (the contract's §11.4):

| | LAYOUT | This file |
|---|---|---|
| Inner / outer radius | 12 / 14 m | **15 / 17 m** |
| Axis | 3 m over the road | 3 m over the sprint's road: y 8, along x from −241 to −277, centre (−259, 8, 115) |
| Underside over the road's edge (sprint halfW 6.25, road y 5.00) | | **16.64 m** (≥ the contract's 16); 18 m at the centre |
| Underside over the circuit's road (halfW up to 7.02 at its s 622, road y 5.22–5.38) | | ≥ 16.0 m |
| Half-chord at road level | 11.6 m | 14.70 m (the post's inner face): the sprint needs 11.75 (wall line 9.25 + 2.5), the circuit 12.44 at its s 620 |
| Top | y 22 | y 25 |

Triangles stay about LANDMARKS' 1,556 / 256 / 160 for the shell. The `tunnel` set piece (sprint 692, circuit 600)
looks out through the mouth.

**Scale (the critic).** At 34 m across and 36 m long, the Hollow is three times as thick as the Mother Tree's trunk
(r 6) and about as wide as its buttress spread (36 m), so as a plain log it reads as a ring-shaped tunnel, and it
makes the Mother Tree look small. It can't grow longer: past x −277 the circuit bends north (r 133 at circuit 616, r 41
at 640), and the Hollow Jump's flight enters the east mouth. So it is dressed as **the hollow butt of a fallen giant**,
the size a giant kapok's buttressed base really is:
- **the east mouth** (where the flight enters) loses its splinter teeth and gets a torn root-plate rim and **five butt
  flanges** (the root-fin recipe, 6–9 m tall at the shell, running 8–10 m outward and down to the ground; two north,
  two south, one up the outer shell's top, which stays above the shell): about 400 triangles at LOD0, 80 at LOD1;
- each standing flange is ≥ 4 m beyond the corridor on both routes (the shell's foot is already 14.7 m out); P1 writes
  their discs into `ROOT_FINS` (section 7.2);
- the west mouth keeps its splinter teeth: the trunk broke off there and the forest took the rest.

### 8.5 The Lianas (`art/arches.ts`)

Adopted: LANDMARKS §11 (`lianaArch`, 9 curtains 34 m apart, two seeds alternating):
- fig-bark posts r 1.3 → 1.7, 30 m tall, their inner faces at the wall line + 2.85 m;
- the branch's underside about 13 m up;
- 12 lianas each (6 at LOD 1; +4 on Ultra) with tips 4.5–7 m over the lanes.

**The tips part around the camera, not a `uCar` uniform** (E16): `update()` writes the camera's position into the
material's `uCam`, and the vertex shader pushes tips within 6 m of it up to 2 m sideways. No collision.

## 9. River, people and creatures (P5)

### 9.1 The river's things (`riverside.ts`, `art/river.ts`)

Adopted: LANDMARKS §13 (the river), §14 (Lily Lagoon's platform and the flooded forest), §16 (stands) and §19 (small
props).

| Item | Where | Notes |
|---|---|---|
| Riverboat 1 | moored at the finish beach, (1,360, 0, 412) | 924 / 336 / 60; hammocks tinted per instance from the hammock palette; 6 deck lights at night; `water: true` |
| Riverboat 2 | anchored off the start, (60, 0, 672), yaw π/2 | the same model and geometry, placed twice |
| Palafitas | 4–6 on the river banks by the finish and the creek mouth, over the water | **Tier 2** (16.9); 122 / 104; 8 windows glow at night |
| Canoes | about 12: beached, tied at the platform, and 2 drifting | 60 each; `wants` with `ground: 'shore'` or `'water'` |
| The lagoon platform | (−235, −0.7, 518), 18 × 8 m, `ground: 'water'` | its crowd of about 10 |
| Beach torches, boardwalk lanterns, boat lanterns | the routes' `lampZones`; the closure; the jetty | in the district meshes, with halos in the glow draw |
| Driftwood, net racks, ruin blocks, stelae, surface roots | `wants` per LANDMARKS §19 | `RIVER_SIZES` |

The optional riverside landing (LANDMARKS §22.1-7) is Tier 2.

### 9.2 Visible crowds (`art/crowd.ts`; one instanced draw for the bodies, one for the banners)

Every automatic crowd-sound spot that has people gets figures, so what you hear matches what you see (GAMEPLAY §4).

| Group | Where | Figures |
|---|---|---|
| Start, west | (70, 3, 478), 8 × 30 m | 14 |
| Start, east stilt stand | (108, 4.3, 540), 6 × 30 m, on stilts over the creek bank | 12 |
| Finish, beach | (1,295, 0.6, 384), 50 × 5 m | 16 |
| Finish, forest edge | (1,295, 3.5, 345), 30 × 4 m | 10 |
| The Hollow Jump | sprint s 600–620, right (north) bank, ≥ 4 m beyond the corridor | 6 |
| The Turnstile Launch | sprint s 886, right, behind the rail | 8 |
| The Leap's lip | section 6.2 | 6 |
| The Leap, east rim | (230, 51, −398), 16 × 6 m, in the rim clearing | 10 |
| Causeway | sprint s 2,575, right, behind the ruin wall, ≥ 4 m beyond the corridor (P1 tests it) | 6 |
| The Root Hop | circuit 740, the creek-side bank | 6 |
| Lily Lagoon platform | (−235, −0.7, 518) | 10 |

- **About 104 figures** in all, from the crowd system's figure in the city's own colours: the hammock palette, plus
  white and straw. No club colours, crests or kits.
- **Banners** are plain cloth in chevron or stripe patterns, never lettering.
- **The cheer:** figures bounce on `uTime`, more when a car is within 60 m (the camera's distance stands in for it:
  no live race view).
- **Low:** half the figures, no shadows. Medium: all, no shadows.

### 9.3 Creatures (`art/creatures.ts`)

| Creature | Model (LANDMARKS §15) | Where | Draws | By preset |
|---|---|---|---|---|
| Caimans | 192 / 92 triangles; back `#2f3326`, belly `#9a8f62` | about 30 on the sandbars: Caiman Crossing's area (x −363…−352, z 92…101; 4–6), (190, 590), (154, 360), (170, −413) in the falls pool (`underGlide`, 55 m under the line), (−298, −112), (−470, 310); always ≥ 4 m beyond the corridor and on sand (swimmers are `water`) | 2: bodies, and eyeshine | Low static; Medium+ slow jaws and tails in the vertex shader. Eyeshine at night: boxes `#e05a20`, with `#ffb040` glints on Medium+ |
| Lily pads | 14 triangles each; top `#4f7a2a`, rim `#7a2a2a` | about 300 in Lily Lagoon (−235, 575), rx 62, rz 46; every pad ≥ 8.6 m from the glide line | 1 | Low 150; flowers (1 pad in 12) on Medium+, `#f6efe6`, turning `#e89ab0` after 18.9 h |
| Macaws | LANDMARKS' model; ATMOSPHERE's flight (scarlet `#d8302a` / `#f2c230` / `#2a5ad0`; blue-and-yellow `#2a6ad8` / `#f0c030`) | 3 flocks of 5–8: across the start straight in the first 10 s; over the gorge, crossing the Leap's view; over the finish beach | 1 | Low 1 flock |

## 10. Nature (P6)

Adopted: ATMOSPHERE §3 (kinds, weights, patches, groves, cost) and the TV bands of LAYOUT §4.2, with the changes below.
LAYOUT's biome mix and its 2.4 k-triangle kapok are void.

| Kind | LOD 0 / 1 triangles | Height | `radius` | Casts a shadow | Notes |
|---|---|---|---|---|---|
| `kapok` | 610 / 176 | 49.4 m | 5.0 | yes | crown `aSway` ≤ 0.35 (E12's fallback); groves at the drift zones' edges |
| `canopy` | 308 / 84 | 28.9 m (18–24 on hummocks) | 3.5 | yes | 3 crown tints per instance; crown `aSway` ≤ 0.6 |
| `palm` (açaí clump) | 376 / 78 | 16.3 m | 2.0 | yes | |
| `understory` | 164 / 40 | 2.6 m | 1.6 | no (`shadowless`) | |
| `strangler` | 344 / 80 | 19.9 m | 2.4 | yes | fig patches near the ruins |
| `rock` | 80 / 20 | 1.0 m | 1.3 | no (`shadowless`) | scree patches on the face |

- **`pick`:** ATMOSPHERE §3.3's per-candidate weights for the near band (0–150 m: `fall` and `under` by road
  distance) and the far band (150–720 m: only what shows above the shell), with its patches and groves. `rd` comes
  from `roadDist.ts`.
- **Two additions:**
  - within 25 m of each `FLIGHT_SPANS` zone's road span, only understory and rock (section 6.4);
  - in `CLEARINGS` (the Mother Tree's glade among them), only understory and rock.
- **The flooded forest** stands on the hummocks at 1.2 m (section 4.1). No `minGround` change (E15).
- **The canopy shell** (`art/shell.ts`): adopted ATMOSPHERE §3.5.
  - A heightfield on a 36 m grid (72 m on Low) over x −1,700…2,100 and z −3,200…1,100, at `canopyTop − 1.5` from
    140 m out, with the skirt from 110 to 140 m and holes nearer than 110 m.
  - The scenery material with the crown atlas (512², tiling every 60 m).
  - It receives shadows and casts none: 1 draw, about 22 k triangles (5.5 k on Low).
  - It runs under the tepuis, whose talus meets it.
- **Modelled cost** (ATMOSPHERE §3.4 and §11; E5 on; a count of instances in the view, not a render): Medium about
  226 k on average, 364 k at worst (Buttress Alley), at most 83 draws; the golden-hour shadow casters 60 k. Without
  E5: 536 k at worst and 167 k of shadow.
- **The forest's share** (section 13.1): **at most 50 draws and 200 k triangles on Medium in every acceptance view,
  its shadow casters included.** The model's worst view (364 k + 60 k, 83 draws) is about twice that, and its average
  (226 k + 60 k) is over it too, so the forest is thinned **now**, not if a shot fails:
  1. **E5** (Tier 1, P6): the per-kind LOD1 distances and shadow LOD of section 2.3.
  2. **No far-band pokers on Medium** (kapok and strangler crowns past 400 m over the shell; High keeps them): −15 k.
  3. **Understory** reach from the road 45 → 30 m, and its LOD0 164 → about 110 triangles (fewer fronds).
  4. **Near-band density** −25 % in Buttress Alley (sprint 250–624) and beside the Canopy Stair (1,150–1,585), by
     `pick` returning `null` more often there: the root fins, the Hollow and the light shafts carry the alley.
  5. **Palm and strangler `shadowless`** (an existing `SceneryKit` field) if the golden-hour casters still pass 40 k.
  6. **The shell comes in:** whole from 110 m of the road (was 140), its skirt 90–110 m, holes nearer than 90 m, if
     the alley still passes the share; P6's `alley` shot checks that the skirt never reads as a ceiling.

  P6 measures `grid`, `pack`, `alley`, `stair` and `leap` (section 13.2) after each step and stops when the forest is
  inside its share; the numbers go in its `DECISIONS.md` section.
- **The LOD swap will show.** E5 swaps a 49 m kapok to its 176-triangle mesh at 120 m, where it is still 300–380 px
  tall at 1080p; the base swaps at 390 m because that is where the outline moves only 2–3 px (`scenery.ts`). Each LOD1
  keeps its LOD0's crown outline (the same blob centres and radii, fewer faces), and P6 checks a pair of frames 10 m
  either side of the kapok's swap. If the pop shows, the kapok's and strangler's swaps move out to 160 m and step 4
  pays for it.

## 11. Sky, weather, light and sound

### 11.1 Key tints and fog (`sky.ts`, P1)

`SKY.keys` is ATMOSPHERE §6.2's `KeyTint` table, verbatim; `fogScale` 1.35. P1's test: `cityKeys(SKY.keys)`
reproduces the table at every key hour (to 1e-6). ATMOSPHERE's `lamp` and `fogFalloff` are E7 and E9; until then
`AMZ_LAMPS` is used by the city's own lamps only.

### 11.2 Weather keys (`sky.ts`, P1)

| Key | Used by | Table |
|---|---|---|
| `HUMID_HAZE` | Golden Canopy, the canopy time trial | ATMOSPHERE §7 |
| `MORNING_STEAM` | Buttress Ballet | GAMEPLAY §1.2 |
| `CLOUDBURST` | Cloudburst | GAMEPLAY §1.2: it bursts at the Turnstile hairpin (t 0.30), peaks on the Canopy Stair, and is clear at the Leap's landing (t 0.58) |
| `clear(0.2)` | Sun in the Crown | no fog key above 0.08, so the Mother Tree stays sharp at 978 m |
| `FIREFLY_NIGHT` | Firefly Night, the varzea time trial | GAMEPLAY §1.2 |
| `RIVER_MIST` | none (exported for later) | ATMOSPHERE §7; if a dawn circuit returns, use sunYaw +0.5 |

ATMOSPHERE's `TROPICAL_DOWNPOUR` and `NIGHT_SHOWER` are void (CLOUDBURST replaces the first; the second leaves with the
21–23.5 h night circuit). If the shared storm gains lightning (Madrid's E5), it skips ±2 s around the player's launches
and landings.

### 11.3 Effects (`art/fx.ts`, `art/life.ts`, P7)

Adopted: ATMOSPHERE §5 (mist banks and light shafts), §7 (rain streaks) and §8 (critters, debris), with the cuts in
13.4.

| Effect | Where | Low | Medium | High | Ultra | Draws |
|---|---|---|---|---|---|---|
| Mist banks | over the river at dawn and in rain; in the gorge all day (spray) | off | 6 quads | 6 | 6 | 1 |
| Light shafts | Buttress Alley and the Hollow's rot holes | off | 8 cards | 8 | 8 | 1 |
| Rain streaks (the base has no falling-rain visual: its rain is fog, wet roads and sound, `tod.ts`) | rain events only | off | 1,800 | 3,500 | 5,000 | 1 |
| Drift debris (leaves, petals off the slides) | drift zones | **Tier 2** (16.9) | | | | |
| Critter points: fireflies at night (flooded forest, Buttress Alley, the Lianas, the lagoon), butterflies by day (Buttress Alley, the Lianas; 120 on Medium) | | 150 fireflies, night events only | 1.1 k | 1.4 k | 2.0 k | 1 |

Every effect is a fixed-size buffer filled once, updated in place, with no per-frame allocation. Fireflies, lanterns
and eyeshine come on from about 19.4 h (`uNight`).

### 11.4 The sun per event

Each event's `sunYaw` is in section 12.1. Golden Canopy's −1.0 keeps the falls front-lit from the grid and puts the
rainbow in the spray at the Leap, with no glare (0 s of sun within 25° of the nose under 16°). Sun in the Crown's
1.712 and its deadline 18.462 are solved with Japan's `sunToward` (GAMEPLAY §1.3).

### 11.5 Night lighting

Adopted: LANDMARKS §2.6 and ATMOSPHERE §9. Everything that glows is listed there, so nothing needs lights:
- 32 fire bowls, 10 beach torches, 40 boardwalk lanterns and about 14 boat lanterns, with halos;
- the riverboats' deck lights (and, in Tier 2, 8 palafita windows);
- 12 glowing fungi in the Hollow (6 halo clusters) and the jaguars' 4 eye stones;
- the caimans' eyeshine.

That is one glow draw, about 120 halo quads. The road's firelight pools on the causeway, beach and boardwalk come with
E6 and E7; without them the stone and planks carry only the halos.

### 11.6 The tepuis (`art/tepuis.ts`, P7)

Adopted: LANDMARKS §18's mesa (flat top, sheer walls with dark streaks, a talus skirt, a green crown on top) at
`TEPUIS`:
- east (520, −2,900), top 380, rx 560, rz 330, rot 0.25;
- west (−1,450, −2,650), top 260, rx 320, rz 220, rot −0.4;
- 96 / 48 segments (960 triangles; 480 on Low).

It is one draw with no shadow. It is drawn like the volcano backdrop (copy `render/backdrop.ts`'s far-plane handling:
its depth range and fog), so it shows past Low's 2,600 m far plane. Bearings from the grid: 7° east of north and 26°
west of north.

### 11.7 Sound (`audio.ts`, P1)

`audio: { place: () => 'forest', beds: () => ({ coast: 0.35, forest: 0.4 }) }`. No stream ships
(`public/audio/index.json` is `{}`), so the synth beds play: the river's wash at 0.35 and the forest at 0.4. ATMOSPHERE
§10's layers (howler monkeys at dawn, frogs and insects at night, the falls' roar by distance) are E10, Tier 2. No test
plays a sound.

## 12. Events, career, radio and cameras (P1; P8 re-times the targets)

### 12.1 The Sumaúma Cup (`amazon-cup`) and its five events

Adopted: GAMEPLAY §1, with the changes in this section.

`{ id: 'amazon-cup', name: 'Sumaúma Cup', classes: ['A', 'B', 'C', 'D'], unlock: <set by the tour owner>, events:
[the five ids, in the table's order], bonus: 15000, blurb: 'Five events at Sumaúma Falls: leap the gorge beside the
falls, slide the buttress roots, outrun a storm and the sunset, then race into a night of fireflies.' }`
- **`unlock`:** P1 writes `0` with the comment `// set by the tour owner`. The lead sets the career order across cities
  (BUILD-BRIEF §3); GAMEPLAY assumed the Amazon is 2nd, after Japan.
- **Pace:** no event sets `pace`. In career races the contract's B3 owns the pace (`def.pace` is ignored there; as the
  2nd city, its races are career races 5–7, eff 0.915, 0.92 and 0.925 on Normal). Outside the career, `def.pace`
  would multiply B3's eff, so setting GAMEPLAY's eff values as `pace` would count them twice. Madrid does the same.
- **Moving on** (B's career rules, nothing in the city's data): races need P1, Sun in the Crown any medal, Buttress
  Ballet Gold. B's `UNLOCK_ORDER` gives the Skua after Golden Canopy and the Puffin after Buttress Ballet.
- Every event has `classes: ['A', 'B', 'C', 'D']`. Races have 5 rivals; solo events none.

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather | sunYaw | baseCloud | Rivals | Reward |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `amazon-golden-canopy` | Golden Canopy | sprint | amazon-canopy | 1 | 17.0 → 20.0 | `HUMID_HAZE` | −1.0 | 0.35 | mags, nyx, dario, celeste, rook | 4,000 |
| 2 | `amazon-buttress-ballet` | Buttress Ballet | drift | amazon-canopy | 1 | 8.0 → 9.2 | `MORNING_STEAM` | 0 | 0.3 | none | 4,500 |
| 3 | `amazon-cloudburst` | Cloudburst | sprint | amazon-canopy | 1 | 14.6 → 16.2 | `CLOUDBURST` | 0.4 | 0.6 | nyx, dario, celeste, rook, pia | 6,000 |
| 4 | `amazon-sun-in-the-crown` | Sun in the Crown | sunset | amazon-varzea | 2 | `CROWN.hour − 0.75` → `CROWN.hour` (17.712 → 18.462), `deadline: CROWN.hour` | `clear(0.2)` | `CROWN.yaw` (1.712) | 0.2 | none | 7,000 |
| 5 | `amazon-firefly-night` | Firefly Night | circuit | amazon-varzea | 5 | 18.6 → 21.4 | `FIREFLY_NIGHT` | 0 | 0.25 | nyx, mags, celeste, dario, pia | 12,000 |

**Targets.** P1 writes GAMEPLAY's values; P8 re-times them on the merged build (section 16, P8).
- **Races** `[0, 0, 0, par]`: Golden Canopy 104,500, Cloudburst 112,500, Firefly Night 266,000. P8 runs
  `GATES=1 npx tsx scripts/time-events.ts amazon-golden-canopy amazon-cloudburst amazon-firefly-night` and takes the
  printed targets (par = 0.98 × the pilot's time, rounded to 0.5 s).
- **Sun in the Crown** `[140000, 126500, 116500, 108500]`, Japan's Diamond Takane ratios (1.288 / 1.165 / 1.071 /
  1.0 × the pilot's 108.7 s). `targets[0]` is the sunset and stays 140,000: the sweep is solved for it. If the re-timed
  pilot P moves more than 2 s, the other three become 1.165, 1.071 and 1.0 × P, rounded to 0.5 s.
- **Buttress Ballet** `[2000, 4000, 6000, 10000]` (GAMEPLAY §7.5). P8 checks with
  `PILOT_DRIFT=0.6 npx tsx scripts/time-events.ts amazon-buttress-ballet` that the pilot's score clears Gold (6,000),
  and tells the lead in the M3 report if it doesn't.

**Blurbs:** GAMEPLAY §1's five, verbatim. "Sumaúma" falls back to "Sumauma" if the UI font lacks "ú"; ids are ASCII.

### 12.2 Time trials

`amazon-canopy-tt` (1 lap) and `amazon-varzea-tt` (2 laps) are made by the contract's `ttEvent(routeId)` (`docs/GAMEPLAY.md`
B6: id `${routeId}-tt`) from each route's first non-sunset event. The city writes nothing for them. **`ttEvent`,
`scripts/tt-targets.ts` and `src/game/ttTargets.ts` come with the gameplay branch: none is on the base (checked on
8 December at `bfd6dae`).** Nobody in the Amazon session looks for them or runs them; P1 tests only the event order
below, which needs nothing from the contract.
- **Their looks** follow from the event order: the canopy trial takes Golden Canopy's sweep (17 → 20 h), the várzea
  trial Firefly Night's (18.6 → 21.4 h over 2 laps: the sunset on lap 1, fireflies on lap 2). P1's test pins the order:
  the first non-sunset event of `amazon-canopy` is `amazon-golden-canopy`, and of `amazon-varzea` `amazon-firefly-night`.
- **Their targets** come from `scripts/tt-targets.ts`, which writes `src/game/ttTargets.ts`: the lead's file, run
  as each city lands. GAMEPLAY §1.5's expected values ([131500, 118500, 109500, 102000] and [136000, 122500, 113000,
  105500]) go into DECISIONS.md for the lead to compare.

### 12.3 Radio (`radio.ts`, Japan's format)

Adopted: GAMEPLAY §10's 13 lines, verbatim, with one key fixed and four lines held back until the contract's radio
groups exist.
- **Fixed key.** GAMEPLAY's `win_sunset_amazon-sun-in-the-crown` is never looked up: the radio tries
  `${group}_${scope}`, and `sunset` is a scope, not part of a group. The key is `win_amazon-sun-in-the-crown`, as Japan's
  `win_japan-diamond`.
- **Two exports.** `RADIO` holds the nine lines whose groups the base already fires; `RADIO_B11` the four whose groups
  only the contract's B11 adds (`gateAhead`, `rampAhead`, `flight_<rival>`). On the base, `tests/radio.test.ts`
  refuses keys of unknown groups. The CityDef uses `{ ...RADIO, ...RADIO_B11 }` only once that test's `PLAIN` lists
  B11's groups on the merged base; until then P1 leaves `RADIO_B11` out and the M3 report tells the lead.

| Export | Key | id | Speaker | Line |
|---|---|---|---|---|
| `RADIO` | `start_amazon-golden-canopy` | `tess_amz_canopy_start_1` | tess | "See the falls? That's the road. Slide the roots to fill your boost and save it for the plateau." |
| | `start_amazon-cloudburst` | `tess_amz_storm_start_1` | tess | "Storm's coming over the escarpment. It'll be pouring on the Canopy Stair, and there's no rail up there." |
| | `start_amazon-sun-in-the-crown` | `tess_amz_crown_start_1` | tess | "See the big tree at the end of the straight? Beat the sun into its crown." |
| | `start_amazon-firefly-night` | `tess_amz_night_start_1` | tess | "Five laps into the dark. The lanterns mark the boardwalk. Past them it's water." |
| | `glideClean_amazon-canopy` | `tess_amz_glide_1` | tess | "Right past the falls. Tell me you saw that rainbow." |
| | `glideClean_amazon-varzea` | `tess_amz_glide_2` | tess | "Over the lilies and down clean. The platform's on its feet." |
| | `respawn_amazon` | `tess_amz_respawn_1` | tess | "No rails out here. Back on the road, go!" |
| | `win_amazon-sun-in-the-crown` | `tess_amz_crown_win_1` | tess | "You beat the sun to the crown. Look at that light." |
| | `win_amazon-firefly-night` | `tess_amz_night_win_1` | tess | "Five laps in the dark and not one swim. The Sumaúma Cup is ours!" |
| `RADIO_B11` | `gateAhead_amazon-canopy` | `tess_amz_gate_1` | tess | "The Leap's ahead. Carry your speed to the lip, or it won't let you fly." |
| | `rampAhead_amazon` | `tess_amz_ramp_1` | tess | "Ramp ahead. Land it straight: half these roads have no edges." |
| | `flight_nyx_amazon-canopy` | `nyx_amz_flight_1` | nyx | "Mind the edge. Oh, wait, there isn't one." |
| | `flight_dario_amazon-canopy` | `dario_amz_flight_1` | dario | "Past the waterfall! Bellissimo!" |

- Speakers are tess, nyx and dario only (Rook and Pia have no lines, B11). No line mentions the ruins, the jaguars or
  the riverside people.
- **P1's test:** every key is `<group>_<scope>` with the scope one of the city's event ids, route ids or `amazon`; ids
  are unique and start with the speaker's id. `tests/radio.test.ts` does the rest once `CITIES` includes the Amazon.

### 12.4 Cameras, the title, photo spots and the trailer

- **Live races:** no cuts. The Leap's chase-camera turn is E8's gate `look` (sections 2.3, 5.3), which P3 adds in
  Tier 1; without it, the default glide camera (distance × 1.75, +1.6 m, fov +9°) frames the falls on the left only
  for the glide's first 1.6 s (section 6.3), and the Sentinel carries the rest.
- **Replays:** the routes' `setPieces` (section 5.3).
- **Title:** `CityDef.title` (`{ side: 1, lookUp: 1.3 }`).
- **Photo-mode spots:** GAMEPLAY §6's ten, adopted. They are P8's shot list and the store material's, not code.
- **Trailer:** GAMEPLAY §5.3's eight shots, adopted; shot 6 is "the Causeway Step".

### 12.5 Sun in the Crown's checks (P1's test)

- `events.ts` exports `CROWN = { hour: 18.4622, yaw: 1.7118 }`, solved with Japan's method:
  `sunToward(78 − 92, 150 − 5.2, −508 − 470)`, from the circuit's line (92, 3.0, 470) with the eye 2.2 m up to the
  crown's top (78, 150, −508). The test checks the solve to 1e-3 (it gives 18.46217 and 1.71182; 8.42° up).
- At `sweep.to`, `sunDirection(CROWN.hour, CROWN.yaw)` is within 0.3° of that direction (it is 0.01°).
- `deadline === sweep.to`, `sweep.to − sweep.from === 0.75`, and `targets[0] === 140000`.
- The weather's fog stays at 0 (`clear(0.2)`), so the crown reads sharp at 978 m. P2's test holds the Mother Tree's
  crown top at y 150 ± 2 at its LOD1, the mesh seen from the line (section 7.1).

## 13. Budget and cuts

### 13.1 The Medium budget (rewritten by the critic; the brief's caps are about 200 draws and 625 k triangles)

**The caps are for the whole frame** (BUILD-BRIEF §4: "at the grid and mid-race with a full field"), counted by
`post.frameInfo`, which includes the shadow pass and the 21 post passes. The earlier table gave the engine's base 74
draws and 35 k triangles; the road alone is 110–180 k in every measured view. Measured frames, minus their own scenery
and props (each group rendered alone, so the base is if anything a little larger):

| Measured frame (Medium) | Whole frame | Its scenery, props | What is left: the engine's base |
|---|---|---|---|
| the coast's title (`japan/step2/bd-title-coast.txt`) | 203 draws, 458 k | 68 and 28 draws; 178 k and 48 k | about 107 draws, 232 k (road 183 k, terrain 93 k, six cars, tyre effects 47 k, water 23 k) |
| Japan's exit view (`japan/step2/bd-exit-jp.txt`) | 151 draws, 604 k | 47 and 7 draws; 192 k and 73 k | about 97 draws, 339 k (terrain 200 k, road 110 k, shadow pass 79 k) |
| a forest sprint mid-pack (the old Greywater Pines, `perf-tools/merged/drawbreak.txt`) | 262–373 draws, 0.9–1.0 M | trees 232–338 k + 41–87 k of shadow | rivals alone 74 k and 150 draws at the start: a bunched field is the worst case |

So the base is **about 100–115 draws and 230–340 k**, more with the field bunched in view, and **the Amazon's share
in every acceptance view is about 85 draws and 285 k**. P1 measures the real base on the Amazon's own routes at M1
(13.2) and writes each view's share into `DECISIONS.md`; those numbers replace this table's.

| The Amazon's share (Medium, worst view) | Draws | Triangles |
|---|---|---|
| Scenery: six kinds, two LODs, instanced, with E5, **and** their shadow casters | ≤ 50 | ≤ 200 k (the model's worst was 83 draws and 364 k + 60 k: section 10 thins it) |
| The canopy shell | 1 | 22 k |
| Districts in view (solid and leaf each), the one glow draw, at most two casting districts | ≤ 11 | ≤ 25 k (the plateau at LOD0, with the Sentinel) |
| Atmosphere: mist, shafts, critters, the falls (2), lily pads, macaws; rain streaks in Cloudburst | 7 (8 in rain) | ≤ 10 k |
| Caimans (2), crowds (2), kickers and rings (2), searched props (≤ 4), the tepuis (1), the plateau river's ribbon (1) | ≤ 12 | ≤ 25 k |
| **The share** | **≤ 81 (82 in rain)** | **≤ 282 k** |

**Other presets, the same rule:** P1 measures each preset's base at M1, and the share is the cap minus the base. Low
is the tight one: its cap (175 draws, 360 k) is what the coast's Low title used with its own scenery (173, 357 k), so
the Amazon's Low share will be small, which is why Low drops the mist, shafts and streaks, halves the crowds and
lilies, and puts the shell on its 72 m grid. No guess is written here for Low or High: P1's numbers set them.

### 13.2 Acceptance (P8 measures; every package measures its own views on the way)

`node scripts/measure.mjs --dist dist --out <dir outside the repo> --plan docs/cities/amazon/measure-plan.json`, with
seven views at each of the four presets (28 shots, `w` 1280, `h` 720). `"s"` moves only the player (`measure.mjs`
calls `placeOnRoad` on the player alone), so only `grid` and `pack` have the field in view; the brief's caps ask for
both "at the grid and mid-race with a full field".

| Name | Event | Placement | Hour |
|---|---|---|---|
| `grid` | `amazon-golden-canopy` | `"at": "race", "s": 0` | 17.0 |
| `pack` | `amazon-golden-canopy` | `"at": "race"`, no `s`, `"frames": 30` (with `maxdt` 0.5 in software, about 15 s of racing: the field strung through Buttress Alley; check `index` in `measure.json`, the player's road sample (2 m apart), is 150–310, road 300–620, and adjust `frames`) | 17.0 |
| `alley` | `amazon-golden-canopy` | `"s": 400` | 17.2 |
| `stair` | `amazon-golden-canopy` | `cam` from `Track`: 25 m beside and 20 m below the deck at sprint 1,416, looking up at it, fov 60 | 17.6 |
| `leap` | `amazon-golden-canopy` | `cam: { pos: [149.3, 60.5, -427.4], look: [150, 25, -472], fov: 60 }` (the Falls Ring, looking at the falls) | 18.52 |
| `lagoon-night` | `amazon-firefly-night` | `cam: { pos: [-300, 6, 546], look: [-150, 2, 545], fov: 60 }` (along the glide line) | 20.1 |
| `storm-stair` | `amazon-cloudburst` | `"s": 1300` | 15.2 |

**The base, first (P1, at M1).** The same seven views (Medium, Low, High) on P1's build with `pick` returning `null`
everywhere and the stub art (no landmarks): this is the engine's base on the Amazon's own land and roads. P1 writes
each view's base and share (cap − base) into `DECISIONS.md` and the M1 report; P6 and every art package hold their
parts to those shares, and the M2 merge order (section 17) checks them after each art merge.

**Pass:**
- **Medium:** every view ≤ 200 draws and ≤ 625 k triangles.
- **Low:** ≤ 175 draws and ≤ 360 k (the coast's Low title was 173 and 357 k). **High:** ≤ 310 draws and ≤ 900 k (the
  coast's 308 and 902 k). **Ultra:** recorded, no cap.
- No `errors` in any shot. The saved plan and `measure.json`'s numbers go into DECISIONS.md.
- **Load:** Drive → racing ≤ 15 s; the first playable frame under 40 MB and the build under 150 MB (`npm run build`
  checks both); the atlases ≤ 200 ms together; `roadDist` ≤ 150 ms; each `Track` < 300 ms.

### 13.3 If a view still goes over (in this order; stop when it passes)

Section 10's six thinning steps come first and are Tier 1 work, not a fallback. After them:
1. The palm's LOD1 distance, 110 → 80 m, and the canopy tree's, 160 → 120 m (E5).
2. The shell's grid, 36 → 48 m: −9 k.
3. The scenery density, −10 % for the Amazon only, through its own `pick` (the `SceneryKit` has no density field;
   never the shared preset).
4. The districts' LOD0 distance, 0.45 D → 0.35 D (P2's LOD manager).

Draw calls over 200: merge the searched props' kinds first (P5), then the light shafts off on Medium (P7), then one
casting district instead of two (P2). Never cut the falls, the Mother Tree's LOD1, the Sentinel, the caimans or the rings.

### 13.4 Cut from the source documents

| Cut | Source | Why |
|---|---|---|
| Lens droplets, rain rings on the water | ATMOSPHERE §7 | a post-like screen effect, and a per-drop cost the budget can't carry |
| Palafitas, petroglyph rocks, drift debris, the Caiman Steps' curtains, the gantry cap (moved to Tier 2 by the critic) | LANDMARKS §13, §19; ATMOSPHERE §4.3, §8 | Tier 1 had to come down from 3.65 to about 2 agent-days; none of them is on the owner's list or in the first 30 seconds |
| Per-body water colours at y 0 | ATMOSPHERE §4 | the engine has one water plane |
| `BatchedMesh` containers | LANDMARKS §2.2 | district merges (section 3.4) |
| The Beach Launch and the Beach Ring | LAYOUT §2.3 | the lip is 140 m before the finish; the contract refuses it |
| The River Launch and River Ring | GAMEPLAY §2.1 ("kept, not placed") | the sprint already has 3 ramps, the most allowed |
| The sprint's second `low` set piece (3,830) | LAYOUT | each kind fires once per replay |
| The dawn circuit (`RIVER_MIST`) and the midday time attack | ATMOSPHERE §12 | GAMEPLAY's five events; `RIVER_MIST` stays exported, unused |
| `NIGHT_SHOWER`, `TROPICAL_DOWNPOUR` | ATMOSPHERE §7 | `CLOUDBURST` replaces the downpour; the shower left with the late night circuit |
| The `mesa` backdrop kind | LAYOUT ask 5 | the tepuis are an extra (section 11.6) |
| `minGround` (A4) | ATMOSPHERE | the hummocks rise to 1.2 m instead |
| The falls' lip boulder at x +21 | LANDMARKS §4 | too close to Brink Bridge's approach |
| LAYOUT's biome mix and its 2.4 k-triangle kapok | LAYOUT §4 | ATMOSPHERE's weights and 610-triangle kapok |
| Dolphins, the riverside landing | LANDMARKS §22.1 | Tier 2 (section 16.9) |

## 14. Originality and respect

Adopted: LANDMARKS §21 (IP safety and respect) and §5's note on the sumaúma, verbatim, plus the brief's §4.
- **Names.** Real geography keeps its real names (the Amazon). Everything built has an invented one: Sumaúma Falls,
  the Mother Tree, the Turnstile Tree, Buttress Alley, the Hollow, Caiman Crossing, the Canopy Stair, the Caiman
  Steps, the Leap, Brink Bridge, the Sentinel, the Sun Terrace, Onça Causeway, the Causeway Step, the Lianas, Lily
  Lagoon, the Várzea Boardwalk, the Root Hop, Caiman Corner, both routes, the five events and the cup.
- **Renamed by this file:** LAYOUT's and GAMEPLAY's "Temple Steps" and "Temple Ring" are **the Causeway Step** and
  **the Causeway Ring** (nothing on the causeway is a temple). **"Jaguar Causeway" is Onça Causeway** (*onça*, the
  jaguar in Portuguese, like Sumaúma and Várzea): Jaguar is also a real car make, and a racing game whose rule is "no
  real car makes" should not name a stretch of road after one, however innocently. The statues stay "the jaguars"
  (the animal), and so do the code's `JAGUARS` and `jaguar` kinds. The source documents keep the old names; this
  file's win in code, radio, docs, photo spots, store text and the trailer.
- **No lettering** on any sign, banner, board, boat or stand; no flags with emblems (pennants are plain cloth); no
  brands, club colours or crests; the crowd wears the hammock palette, white and straw.
- **The ruins are invented and generic:** a four-step platform with a stone ring (the Sun Terrace, no temple house),
  seated jaguars of our own design, an original frieze of circles and zig-zags, a carved disc of 3 rings and 12 rays,
  petroglyph rocks with our own spirals and rings. No Mesoamerican or Andean silhouette, named site, museum piece or
  treasure-temple trope.
- **Cultural sites are passed beside, never through, and can't be hit, broken or burnt** (brief §4):
  - the road passes the Sun Terrace 38.2 m clear, behind the stone wall;
  - the stone wall runs from 2,236 to 2,612, past both jaguars, so no car reaches them, even with E1;
  - the Mother Tree stands 41 m from the sprint's road round at s 2,045, behind its wood rail, and is shown as a
    magnificent tree with no shrine, offerings or rituals;
  - the fire bowls are lamps on corbels under the deck's edge: they light nothing else and nothing can knock them;
  - petroglyph rocks (Tier 2) stand ≥ 4 m beyond the corridor and are not breakable (the city has no breakable props).
- **Living peoples are not décor:** no costumes, masks, headdresses, body paint or sacred objects; the riverboats,
  palafitas and canoes are shown plainly, as working river life; the streamers are chevron cloth, not feathers.
- **The radio never jokes** about the ruins, the jaguars, the Mother Tree or the riverside people (section 12.3).
- **Unlike the other nine cities** (Japan, Rome, Everest, New York, the bay city, the Wild West, Madrid, Greece,
  Venice). Three things could blur, so they are rules:
  - **The tepuis are not the Wild West's mesas:** green crowns on top, cloud and mist on their shoulders, dark wet
    streaks down sheer grey-brown walls, and their talus vanishing into the canopy shell. Never bare red rock, never
    banded layers, never a desert floor at their feet.
  - **The escarpment and plateau are forest, not canyon:** the sandstone is mossy, dark-streaked and wet (cells 3·4
    and 3·5), the plateau is under trees, and the bare red laterite is kept to the kickers, the creek banks and the
    road's verges. Nowhere a bare red cliff in sun (P2's and P7's shots of the face and the plateau check it).
  - **The ruins are mossy laterite blocks, never columns, marble or arches on columns** (Rome and Greece); the
    streamers are chevron cloth on poles, never strings of small flags across the road (Everest); the boats are river
    hammock boats and dugouts, never gondolas or lagoon palaces (Venice).
  - What only the Amazon has: the wide brown river, buttress roots taller than the car, rope-and-plank bridges between
    trunks, caimans, macaws and fireflies, and a waterfall under a 100 m tree. The grid shot shows the falls and the
    giants; the river itself is behind the grid (the grid faces north, away from it), so it reads from the replays,
    Caiman Crossing at 25 s, the Várzea Loop and the finish beach.

## 15. Conflicts resolved

Every disagreement between the four source documents, the framework, the contract and the brief, and how this file
settles it. Where a row says "void", the source's text is not built.

| # | Conflict | Settled | Where |
|---|---|---|---|
| 1 | LAYOUT §4's biome mix against ATMOSPHERE §3.3's per-candidate weights | ATMOSPHERE's; LAYOUT's mix is void | 10 |
| 2 | The kapok: LAYOUT's 2.4 k triangles against ATMOSPHERE's 610 / 176 | 610 / 176 | 10 |
| 3 | Trees on the flooded forest: ATMOSPHERE's `minGround` (A4) against the engine's `seaLevel + 1.0` rule | the hummocks rise from 0.9 to 1.2 m; no engine change | 4.1 |
| 4 | The tepuis: in the height function (LAYOUT) or a `mesa` backdrop (LAYOUT ask 5) | out of the land; an extra drawn like the volcano backdrop | 4.1, 11.6 |
| 5 | Ground paint: ATMOSPHERE's `GroundStyle` and `paint()` against the built `ground()` | written as `ground()`; A7 needs no engine change | 4.3 |
| 6 | Water at y 0: ATMOSPHERE's per-body colours against one water plane | one plane, `#6b4a2a` | 4.4 |
| 7 | The plateau river: a `WaterBody` the engine doesn't draw | P7's ribbon, stopping 2 m short of the lip | 4.4 |
| 8 | Road distance: ATMOSPHERE's weights need it; the built `pick` doesn't pass it | the `roadDist` grid | 4.5 |
| 9 | The Mother Tree's glade: none in LAYOUT | r 34 in `CLEARINGS` | 4.1 |
| 10 | Crowns near flights: ATMOSPHERE's scatter against the contract's §11.4 | understory and rock only within 25 m of each flight span | 6.4, 10 |
| 11 | The canopy shell's start distance and cost | from 140 m (skirt 110–140 m), 1 draw, no shadow | 10 |
| 12 | Sway: E12's law against the built shader | crown `aSway` capped at 0.35 (kapok) and 0.6 (canopy) until E12 | 10 |
| 13 | Scenery LOD: ATMOSPHERE assumes E5 | the city adds E5 in Tier 1 (P6), and thins the forest to its share (critic) | 10, 13.1 |
| 14 | Containers: LANDMARKS' `BatchedMesh`es and its district list | seven districts, each merged per material per LOD | 3.2, 3.4 |
| 15 | Lily flowers: LANDMARKS `#f4efe6` against ATMOSPHERE `#f6efe6` | `#f6efe6`, turning `#e89ab0` after 18.9 h | 3.1 |
| 16 | The falls' water: LANDMARKS' parts against ATMOSPHERE §4.3's two draws | two draws; the Caiman Steps' curtains join the curtain draw in Tier 2 | 6.3 |
| 17 | The falls' lip boulder at local x +21 | dropped | 6.3 |
| 18 | The jaguars: standing (LAYOUT) against seated (LANDMARKS) | seated, 7 m to the ears on plinths inside r 2.5 | 7.1 |
| 19 | The fire bowls: on posts against on corbels | on corbels, rims 0.2 m under the deck, 9.6 m from the centre | 7.1 |
| 20 | The Mother Tree's yaw, glade and far mesh | yaw −2.35, glade r 34, `keepLod1` (its LOD1 is the far mesh), crown edge ≤ r 44 | 7.1 |
| 21 | The platform trunks' positions | 16 m off the centre line | 2.4, 8.1 |
| 22 | The Hollow: r 12 / 14 (LAYOUT, LANDMARKS) over the new kicker's flight zone | r 15 / 17: 16.64 m over the road's edge, the contract's 16; dressed as a fallen giant's butt so the size reads (critic) | 8.4 |
| 23 | The Lianas' tips: a `uCar` uniform (LANDMARKS, E16) | 4.5–7 m up, parting around the camera through `uCam` | 8.5 |
| 24 | Plank and paver decks: E3 or nothing | P4's overlay (deck, skirt and underside, sampled by LOD) until E3 | 8.2 |
| 25 | Concrete pillars under the rope span and Brink Bridge | E3b `pillarGaps`, added by the city in Tier 1; log towers without it | 8.3 |
| 26 | Riverboat 2's place | (60, 0, 672), yaw π/2 | 9.1 |
| 27 | Macaws: LANDMARKS' model against ATMOSPHERE's flight | LANDMARKS' model, flown as ATMOSPHERE says | 9.3 |
| 28 | The caimans' eyeshine | `#e05a20`, with `#ffb040` glints on Medium and up | 9.3 |
| 29 | Lily pads' cost and flowers | 14 triangles; 1 pad in 12 flowered on Medium and up | 9.3 |
| 30 | Butterflies: High only (ATMOSPHERE) against Medium | 120 on Medium | 11.3 |
| 31 | Fireflies on Low: none against some | 150, night events only | 11.3 |
| 32 | The Leap's streamers: macaw feathers (LAYOUT, GAMEPLAY §11-12) | chevron cloth bands | 3.3, 14 |
| 33 | Recolouring the start gantry (LANDMARKS) | the city's thatch cap is Tier 2 (moved by the critic); the gantry's own colours are a lead request, Tier 2 | 2.1, 16.9 |
| 34 | The sprint's length: the recipe's 3.7 km cap against LAYOUT's route | keeps 3,804 m of racing, to keep the river grid | 5.1, 5.4 |
| 35 | The first race's kicker 150–600 m in: none in LAYOUT | the Hollow Jump at road 626 (race m 590), with the Hollow Ring | 5.1, 6.4 |
| 36 | Buttress Alley's drift zone, to 624 | 262–612, ending before the kicker | 5.1 |
| 37 | Checkpoints: spacing 330 put one on the Causeway Step's kicker | 370; none in a flight zone or a kicker | 5.4 |
| 38 | The Beach Launch and Beach Ring (LAYOUT) | dropped: the lip is 140 m before the finish | 5.1, 13.4 |
| 39 | The Turnstile Launch (GAMEPLAY §11-2) | added, with the Turnstile Ring | 5.1, 6.4 |
| 40 | The River Launch (GAMEPLAY, "kept, not placed") | dropped: the sprint has 3 ramps, the most allowed | 13.4 |
| 41 | Rings: LAYOUT's points with `yaw: 0` (east in `walk()` terms; its Falls Ring 12.6 m off the real line) | the contract's `ramp` and `gate` forms; the Falls Ring 5 m left of the line | 5.1, 5.4 |
| 42 | Ramp styles | `'earth'` for the Hollow Jump, the Turnstile Launch and the Root Hop; `'stone'` for the Causeway Step (`len` 20, `h` 1.6, `w` 7) | 5.1 |
| 43 | Set pieces: a second `low` at 3,830; glide sides; the circuit's crane inside the lagoon shortcut | dropped; `side: 1` on both glides; the crane at 1,590 | 5.3 |
| 44 | The Leap's camera | `look: { yaw: −0.45, from: 0.05, to: 0.6 }`, toward the falls, added by the city in Tier 1 (E8, critic); plus the Sentinel ahead | 2.3, 5.3, 6.3 |
| 45 | Gate dress measured from the road's centre (LANDMARKS) | from the real glide lines (`GATE_LINES`: +4.90 and +4.87 m) | 6.1, 6.2 |
| 46 | The Leap's blocks and poles | the positions in 6.2 | 6.2 |
| 47 | Onça Causeway's walls: stone to 2,600 (LAYOUT) | stone from 2,236 to 2,612, past the jaguars; open edge 1,016 m (956 m with Brink Bridge railed) | 5.1, 14 |
| 48 | "Temple Steps" and "Temple Ring" | the Causeway Step and the Causeway Ring | 14 |
| 49 | The run-off's closure | `{ style: 'trestle', extras: ['logs'] }` | 5.1 |
| 50 | Open edges and the AI: LAYOUT's "caution is insurance only" against GAMEPLAY §7's falls | the AI fixes are needed (E4, lead); `BRINK_OPEN` stays false until then | 2.3 |
| 51 | The fall respawn's trigger | 3 m below the road for 0.5 s, or water (E2) | 2.3 |
| 52 | The first 30 seconds (GAMEPLAY §8) | replaced by 6.5: the Hollow Jump at about 20 s | 6.5 |
| 53 | Events: LAYOUT's and ATMOSPHERE §12's lists against GAMEPLAY's five | GAMEPLAY's; the dawn circuit, the midday time attack and `NIGHT_SHOWER` are cut | 12.1, 13.4 |
| 54 | Rival pace: GAMEPLAY's eff values as `pace` | no `pace`; B3 owns the career's pace | 12.1 |
| 55 | The cup's `unlock` | set by the tour owner (`0` until then) | 12.1 |
| 56 | Time-trial ids: `amazon-*-tt` (GAMEPLAY), `tt-<city>-<route>` (Madrid's design) | the contract's `${routeId}-tt`, made by `ttEvent`: `amazon-canopy-tt`, `amazon-varzea-tt` | 12.2 |
| 57 | Sun in the Crown's win line keyed `win_sunset_…` | `win_amazon-sun-in-the-crown` | 12.3 |
| 58 | Radio groups only the contract adds (`gateAhead`, `rampAhead`, `flight_<rival>`) | `RADIO_B11`, wired in once the radio test knows them | 12.3 |
| 59 | Crowds: GAMEPLAY's sound spots against visible people | about 104 figures in 11 groups, cheering by camera distance; P1 tests the causeway group's 4 m | 9.2 |
| 60 | The Hollow Jump's crowd | 6 figures on the north bank, s 600–620 | 9.2 |
| 61 | Sound: ATMOSPHERE §10's places and layers against the built API | `place: () => 'forest'`, beds coast 0.35 and forest 0.4; the layers are E10 | 11.7 |
| 62 | Lens droplets and rain rings (ATMOSPHERE §7) | cut | 13.4 |
| 63 | The scenery distance cut: a shared preset or the city's own | the city's own density only | 13.3 |
| 64 | Engine requests: who builds them | the lead (E2, E4, E11 and the rest), the city (E1, E3b, E5, E8's gate `look`, E9, E12; Tier 1: E3b, E5, the `look`) or nobody (E14–E17) | 2.3 |
| 65 | Tests: several files (GAMEPLAY §12, LANDMARKS) against the brief's one | `tests/cities/amazon.test.ts`, one `describe` block per package | 2.1 |
| 66 | The budget: the engine's base at 74 draws and 35 k (this file) against measured frames (critic) | the base is about 100–115 draws and 230–340 k; the Amazon's share is about 85 draws and 285 k, the forest's 50 draws and 200 k; P1 measures the real base at M1 | 1, 10, 13.1, 13.2 |
| 67 | The Leap's second half: nothing hero in frame (critic's camera check) | the Sentinel, a 67 m kapok on the east rim at (300, −470) | 6.3, 7.1, 7.2 |
| 68 | "Jaguar Causeway": the name of a real car make | Onça Causeway | 14 |
| 69 | Tier 1's size: 3.65 agent-days against the brief's 1.5–2 | about 2.0: ported geometry, five items to Tier 2 | 16 |

## 16. Build packages

Eight packages. P1 and P2 freeze the shared names in their first commits; then six run in parallel worktrees, each
owning its own files, and P8 assembles. Effort is in agent-days.

**Sized to the brief (the critic).** The first plan summed to 3.65 agent-days; the brief allows about 1.5–2. Most
geometry already exists as prototypes to port, not design: `lm/arch.ts` (the Sun Terrace, jaguar, Hollow, plank rows,
trestle bents, rope span, viaduct module, fire bowl, riverboat, caiman, lily pad, falls curtain, tepui, stilt stand,
canoe, liana arch), `lm/trees.ts` (the Mother Tree, the Turnstile Tree, the terrace fig), `atmo/kinds.ts` and
`atmo/scatter.ts` (the six kinds and `pick`), `sim/` (land and routes). With that, and five items moved to Tier 2
(palafitas, petroglyph rocks, drift debris, the Caiman Steps' curtains, the gantry cap), Tier 1 is about **2.0**.
The genuinely new code, where the time goes: the atlas painters, the district merger and LOD manager, the deck
overlay and casings, the crowd extra, the falls' water with its rainbow, the canopy shell, E5, `roadDist` and the
tests.

| Package | Owns | Depends on | Lane | Effort |
|---|---|---|---|---|
| P1 Ground, routes and events | the pure files, the tests' skeleton, the docs' skeletons, the registry lines; **the base measurement** (13.2) | the base | W0 | 0.3 |
| P2 Look core and the giants | `art.ts`, atlases, materials, the district builder, the Mother Tree, the Turnstile Tree, **the Sentinel** | P1's first commit | W1 | 0.35 |
| P3 Ruins, falls and flight dress | `art/ruins.ts`, `art/falls.ts`, `art/flight.ts`, **E8's gate `look`** | P2's API commit | W1 | 0.2 |
| P4 Spans, deck and arches | `art/spans.ts`, `art/deck.ts`, `art/casings.ts`, `art/arches.ts`, E3b | P2's API commit | W2 | 0.3 |
| P5 River, people and creatures | `riverside.ts`, `art/river.ts`, `art/stands.ts`, `art/props.ts`, `art/crowd.ts`, `art/creatures.ts` | P2's API commit | W2 | 0.2 |
| P6 Nature | `trees.ts`, `art/trees.ts`, `art/shell.ts`, **E5 (always)**, the forest's share | P2's API commit; P1's base numbers | W3 | 0.3 |
| P7 Sky, water and life | `art/waters.ts`, `art/fallsWater.ts`, `art/fx.ts`, `art/life.ts`, `art/tepuis.ts` | P2's API commit | W3 | 0.2 |
| P8 Assembly, budget and finish | the finishing edits to P1's and P2's files, the docs, the shots | all | W0 | 0.15 |
| **Total** | | | | **2.0** |

**Lanes.** Each lane is one workflow of at most 2 agents at a time (BUILD-BRIEF §5); several workflows run side by
side. W0 runs P1, then P8; W1 runs P2 and P3 side by side (P3 needs only P2's API commit); W2 runs P4 and P5; W3 runs
P6 and P7. That is at most 7 agents at once, and the critical path is P1's first commit → P2's API commit → P2 →
P8, about 0.6 agent-days. If the owner's usage limit is tight, run each lane's two packages one after the other:
the effort stays 2.0, the wall-clock grows to about 1.5 days, still well before 11 December.

### 16.0 Rules for every package

- **Worktrees:** `git worktree add ../wt-amz-<pkg> -b work/amazon-<pkg>` from `claude/city-amazon` at the commit the
  table names, then `ln -s "$PWD/node_modules" ../wt-amz-<pkg>/node_modules`. Merge, never rebase.
- **Files:** a package edits only the files it owns (section 2.1) and its own `describe` block in
  `tests/cities/amazon.test.ts`. Shared docs have a section per package, created by P1: `docs/cities/amazon/DECISIONS.md`
  and `ENGINE-CHANGES.md` hold a `## P<n>` heading each, with a placeholder line and two blank lines after it; a package
  replaces only its own placeholder. Stubs other packages own (`trees.ts`, `riverside.ts`, every `art/*.ts`) are
  replaced, never edited around.
- **Before handing back:** `npm run typecheck`, `npx vitest run` and `npm run check:world` are green; art packages also
  run `npm run build`. Every number in the package's acceptance is checked by a test or by a measured shot.
- **Browsers:** at most 2 at once across all lanes. Take a lock before any browser run (`mkdir ../.amz-browser-1` or
  `../.amz-browser-2`; if both exist, wait), and remove it after. Stop any server you start. Runs are muted headless
  Chromium (`scripts/measure.mjs` already passes the brief's flags); never `playwright install`; nothing plays a sound.
  Software rendering runs at about 1 frame a second (the merged playtest: 0.83 fps on Medium), so put every view of a
  run in one plan, build once per run, and tune with Node models first (P6: `atmo/view.ts`'s instance count,
  calibrated once against a measured shot), using the browser to confirm.
- **Shots:** `node scripts/measure.mjs --dist dist --out ../shots-<pkg> --plan <plan.json>`, with plan entries
  `{ name, quality, event, at: 'race', s?, lat?, hour?, frames?, cam? }` (section 13.2's views). Look at every shot and check it
  against this file. Packages keep their shots out of git; only P8 commits shots (≤ 8 JPEGs, quality 80, ≤ 300 kB each,
  in `docs/cities/amazon/shots/`).
- **Code rules:** no three.js in pure files; no per-frame allocation (scratch objects at module scope); every extra
  disposes its geometries, materials and textures; no new post effects, render targets or passes; no `fillText` or
  `strokeText`; no downloaded assets, network or AI calls.

### P1 Ground, routes and events (pure; M1; 0.3 days)

**First commit, within 1 hour** (everything others build on; typecheck and vitest green):
- `places.ts` complete (section 2.4), with `GATE_LINES` and `ROOT_FINS` written as literals by a scratch script;
  `ROUTE_EXTRAS.canopy = { pillarGaps: [[1385, 1450], [2076, 2112]] }`;
- `terrain.ts` and `land.ts` (section 4.1; `ground()` may start simple); `routes.ts` and `points.ts` (section 5; the
  sprint spreads `...ROUTE_EXTRAS.canopy`, which the engine ignores until E3b types it);
- `sky.ts`, `audio.ts`, `events.ts` with `CROWN`, `radio.ts` with `RADIO` and `RADIO_B11` (section 12);
- `kit.ts`, importing `trees.ts` and `riverside.ts`, which P1 commits as stubs (one placeholder tree kind; no river
  props) for P6 and P5 to replace;
- a stub `art.ts` (a cone tree for every kind, empty props, no extras) for P2 to replace;
- `index.ts` (the `CityDef`), and the two registry lines (`CITIES` gains `amazon`; `ART` gains `amazon`);
- `tests/cities/amazon.test.ts` with the eight blocks (section 2.1); `DECISIONS.md`, `ENGINE-CHANGES.md` and
  `CHANGELOG-ENTRY.md` skeletons in `docs/cities/amazon/`.

**Then:** `roadDist.ts`, `checks.ts` (section 7.2, with the Sentinel and the Hollow's flanges), the full `ground()`,
and the tests. **Before the M1 report: the base measurement** (section 13.2): the seven views on Medium, Low and High
with `pick` returning `null` and the stub art; each view's base and share go into `DECISIONS.md` and the report.

**Exposes:** `amazon` (`CityDef`); every `places.ts` constant; `amazonHeight`, `zoneAt`, `canopyTop`, `rimZ`, `bankZ`,
`farBankZ`, `plateauWaterAt`; `roadDist(x, z)`; the two `RouteDef`s, `ROUTES`, `ROUTE_ORDER`; `checkProps(track)`,
`CHECK_KINDS`, `CHECK_SIZES`; `SKY`, the weather keys, `AMZ_LAMPS`; `EVENTS`, `CHAMPIONSHIPS`, `FIRST_EVENT`, `CROWN`;
`RADIO`, `RADIO_B11`.

**Acceptance:**
- `?test&quality=medium&maxdt=0.5&autopilot=1&event=amazon-golden-canopy` reaches racing and the autopilot finishes;
  the same for `amazon-firefly-night`.
- Tests in `'P1 ground, routes and events'`:
  - the heights of 4.2 (±0.15 m) and the zones;
  - every number of 5.4: lengths (±2 m), corners and grades, bridge spans (±2 m), open edge (±4 m), the gates, the
    flight zones, the rings (±0.2 m), the checkpoints exactly;
  - `validateRamps` and `validateRings` pass; the first kicker is 150–600 race m in;
  - `GATE_LINES` against `Track` and `glideShape` (±0.05 m);
  - the §11.4 rule over every check entry (section 7.2); the causeway crowd group ≥ 4 m beyond the corridor;
  - the events and cup exactly as 12.1; the time trials' source events (12.2); the radio rules (12.3); `CROWN` (12.5);
  - `cityKeys(SKY.keys)` reproduces ATMOSPHERE §6.2's table at every key hour (1e-6);
  - `roadDist`: < 150 ms, within 2 m of brute force; each `new Track` < 300 ms;
  - `OPEN_EDGES` and `BRINK_OPEN` are false.
- `tests/cities.test.ts`, `tests/contract.test.ts` and `tests/radio.test.ts` pass with the Amazon registered;
  `npm run check:world` has no errors.
- Two Medium shots for the M1 report: `grid` and the sprint at s 1,300.
- **The base measurement** (13.2): 21 shots (seven views × Medium, Low, High) with no trees and no landmarks; each
  view's base and share in `DECISIONS.md` and the M1 report. If a view's Medium share is under 220 k or 70 draws, say
  so in the report: the forest's 200 k is then too much, and P6 must know before it starts thinning.

### P2 Look core and the giants (M2; 0.35 days)

**API commit, within 1 hour of P1's first commit:** `art/core.ts` with section 3.4's types and signatures and `CELL`;
a stub for every other art module (each returning `[]`, or an empty group for `buildProps`); `art.ts` assembling them
all (`[districtsExtra(allParts, track, ctx), ...the other extras]`). Every other package branches from this commit.

**Then:** `art/atlas.ts` (the three atlases), `art/materials.ts` (the three materials), the `Kit` helpers ported from
`lm/geo.ts`, `districtsExtra` (merging, LOD, shadows), and `art/giants.ts` (ported from `lm/trees.ts`: the Mother
Tree, the Turnstile Tree, and the Sentinel as `turnstileTree` with another seed, scaled 1.15 across and 1.5 up).
Land the atlases and materials first (about 3 hours in) on `work/amazon-p2`, so P3–P5 can merge them before their
shots. The atlases paint on first use, never at import (section 3.3).

**Exposes:** section 3.4's API (`Kit`, `Part`, `districtsExtra`, `CELL`), the materials, `giants(): Part[]`.

**Acceptance** (`'P2 look core and giants'`):
- the atlas painters, run on a recording 2D context, never call `fillText` or `strokeText`; importing `art.ts` creates
  no canvas and no texture (the painters wait for the first Amazon call); in the browser, `amz-atlas` paints in
  ≤ 120 ms and `amz-leafs` and `amz-emit` in ≤ 40 ms each (logged once, on first use);
- the Mother Tree's triangles 7,671 / 1,775 / 312 and the Turnstile Tree's 3,964 / 896 / 180, each ±10 %; the Mother
  Tree's crown top at y 150 ± 2 and its edge within r 44 at LOD1; the Sentinel's top at 67 ± 3 m over its ground, its
  buttresses inside r 14, its crown inside r 30;
- the LOD manager, driven by a moving fake camera, switches at 0.45 D and 1.5 D with 10 % hysteresis, checks every
  0.25 s, never casts from more than two districts, and uses `keepLod1` parts' LOD1 in LOD2;
- `dispose()` releases every geometry, material and texture it made;
- shots: `grid` (the falls and the Mother Tree ahead, the Sentinel to their right), the crown from the circuit's line
  at the deadline (`amazon-sun-in-the-crown`, s 0, hour 18.46), the Turnstile Tree from s 870, and the Leap's landing
  from the lip (`cam: { pos: [56, 57, -420], look: [300, 80, -470], fov: 75 }`, 18.52 h: the Sentinel ahead); at most 6
  more draws than P1's `grid`.

### P3 Ruins, falls and flight dress (0.2 days)

**Builds:** section 7.1's Sun Terrace and fig, the jaguars, the causeway dress and fire bowls, and the root fins from
`ROOT_FINS` (`art/ruins.ts`, ported from `lm/arch.ts`); the falls' rock frame (`art/falls.ts`); the kickers' dress
(6.4), the gates' dress (6.2), the ring skin and the closure's lanterns (`art/flight.ts`). The petroglyph rocks and
the gantry cap are Tier 2. And **E8's gate `look`** (section 2.3): `look?` on `WingGateDef` and `WingGate` in
`track.ts`, copied in the constructor; about 10 lines in `camera.ts`'s chase branch; the Leap's `PLANNED` look moved
into the sprint's `wingGates[0]`; recorded in its `ENGINE-CHANGES.md` section.

**Exposes:** `ruins()`, `fallsFrame()`, `flightDress()`: `Part[]`, in the districts of 3.4; the `look` field.

**Acceptance** (`'P3 ruins, falls and flight dress'`):
- each part's triangles within ±10 % of LANDMARKS' measured counts; about 12 k at LOD0 in all;
- the gates' dress measured from `GATE_LINES`: blocks and poles ≥ 12.6 m from the line in plan, poles under 10 m, the
  lip crowd's discs on the south side;
- the fire bowls' rims ≤ road − 0.2 m and 9.6 m from the centre; the jaguars inside r 2.5; root fins ≥ 4 m beyond
  the corridor;
- nothing of P3's over a road inside `FLIGHT_SPANS`; `check:world` clean;
- **E8:** a camera test drives a fake car along the Leap's glide: with the Leap's `look`, the camera's yaw offset is 0
  before glide 0.05, reaches −0.45 (to the left in screen terms) between about 0.22 and 0.43, and is 0 again by 0.6;
  with no `look` (every other gate, every other city), `follow()` gives exactly the same camera as before, frame by
  frame; `follow()` allocates nothing;
- shots: `leap` (Medium, 18.52 h), the Causeway Step at 19.09 h (s 2,660), the Turnstile Launch (s 860).

### P4 Spans, deck and arches (0.3 days)

**Builds:** section 8: the dressed spans from `PLANNED.dressedSpans` (`art/spans.ts`), the deck overlay
(`art/deck.ts`), the pillar casings (`art/casings.ts`), the Hollow with its butt flanges (section 8.4) and the
Lianas (`art/arches.ts`), porting `lm/arch.ts`'s plank rows, trestle bents, rope span, viaduct module, Hollow and
liana arch; and **E3b**: the
optional `RouteDef.pillarGaps?` (the type, and 3 lines in `roadMesh.ts`'s pillar loop), recorded in its
`ENGINE-CHANGES.md` section.

**Exposes:** `spans()`, `deck()`, `casings()`, `arches()`: `Part[]`; the `pillarGaps` field.

**Acceptance** (`'P4 spans, deck and arches'`):
- the Hollow's inner surface ≥ road + 16 m over the asphalt inside 611–731 (sprint) and ≥ 16.0 m over the circuit's
  road at 584–620; its post faces ≥ the wall line + 2.5 m on both routes; its flanges ≥ 4 m beyond the corridor on
  both routes and over no road; the Lianas' post faces at the wall line +
  2.85 m and their tips ≥ 4.5 m over the lanes;
- nothing above the deck on the open stretches (5.1, 5.2); the overlay within 0.05 m of the road surface at every
  sample it covers;
- the casings match the engine's pillars to ±0.05 m; with E3b, no pillar inside a gap, and every other city's road
  mesh unchanged (its pillar count before and after);
- each span's triangles within ±10 % of 8.1's; no draws beyond the districts';
- `check:world` clean with P1's `hollow-arch` and `liana-arch` entries;
- shots: the rope span from below (sprint 1,416, Cloudburst), Caiman Crossing from the sandbar side (s 800), inside the
  Hollow (s 692), the Lianas (s 3,200).

### P5 River, people and creatures (0.2 days)

**Builds:** section 9: `riverside.ts` (`RIVER_SIZES`, `riverFixed`, `riverWants`, the crowd groups), the riverboat
(one model placed twice), canoes, jetty and lamps (`art/river.ts`; palafitas are Tier 2), the stands (`art/stands.ts`), `buildProps` (`art/props.ts`), the
crowds (`art/crowd.ts`), and the caimans, lily pads and macaws (`art/creatures.ts`).

**Exposes:** `RIVER_SIZES`, `riverFixed(track)`, `riverWants(track)`; `river()`, `stands()`: `Part[]`;
`buildProps(items, shadows)`; the `crowd` and `creatures` extras.

**Acceptance** (`'P5 river, people and creatures'`):
- `check:world` clean with every river prop and want (boats `water: true`; canoes `'shore'` or `'water'`);
- 9.2's figure counts per group (about 104; half on Low); every group and every caiman ≥ 4 m beyond the corridor;
  caimans on sand, swimmers on water, the falls pool's `underGlide`; every lily pad ≥ 8.6 m from the Lily glide line;
  three macaw flocks (one on Low);
- the banners' painter never calls `fillText`; `update()` allocates nothing over 1,000 calls;
- draws: crowds 2, caimans 2, lilies 1, macaws 1, props ≤ 4;
- shots: `grid` from the river side (caimans on the sandbar), `lagoon-night`, the finish beach (s 3,800).

### P6 Nature (0.3 days)

**Builds:** section 10: the `SceneryKit` with its six kinds and `pick` (`trees.ts`, ported from `atmo/kinds.ts` and
`atmo/scatter.ts`), their geometry and colours (`art/trees.ts`), and the canopy shell (`art/shell.ts`). **E5, always**
(the budget needs it: section 13.1): `SceneryKit.lodAt?`, `shadowLodBeyond?` and `casters?` as optional fields in
`types.ts`, read by `scenery.ts` with the base's behaviour when they are absent, recorded in its `ENGINE-CHANGES.md`
section. Then section 10's thinning steps, in order, until the forest is inside its share.

**Exposes:** the `SceneryKit`; `amazonTree(kind, lod)`, `amazonColour(kind, t, out)`; the `shell` extra.

**Acceptance** (`'P6 nature'`):
- `pick` over 10,000 sample candidates reproduces ATMOSPHERE §3.3's shares (±3 %); only understory and rock within
  25 m of each flight span's road and inside `CLEARINGS`; no crown over a road inside `FLIGHT_SPANS`;
- each kind's triangles as section 10 (the understory's as thinned); the shell has nothing within 110 m of a road
  (90 m if step 6 is taken), its skirt to 140 m (110 m), 22 k triangles (5.5 k on Low), and no shadow;
- with E5, every other city's scenery is unchanged (the same instance counts and meshes at the same camera, before and
  after);
- measured at `grid`, `pack`, `alley`, `stair` and `leap` on Medium: **the forest, its shadow casters included, at most
  50 draws and 200 k** (or the share P1 wrote, if smaller), and on Low and High inside P1's shares; the numbers, the
  steps taken and the LOD-pop frame pair go in its `DECISIONS.md` section;
- shots: `alley`, the plateau (s 1,800), the far silhouette from the grid (the shell and the tepuis' footing).

### P7 Sky, water and life (0.2 days)

**Builds:** the plateau river's ribbon (`art/waters.ts`); the falls' curtains and the spray with its rainbow
(`art/fallsWater.ts`, the curtain ported from `lm/arch.ts`); mist banks, light shafts and rain streaks (`art/fx.ts`);
critter points (`art/life.ts`); the tepuis (`art/tepuis.ts`, ported from `lm/arch.ts`). The Caiman Steps' curtains and
drift debris are Tier 2.

**Exposes:** the `waters`, `fallsWater`, `fx`, `life` and `tepuis` extras.

**Acceptance** (`'P7 sky, water and life'`):
- the ribbon follows `PLATEAU_RIVER` at y 47.5, half-width 19 m, stops 2 m short of the lip, white over its last 12 m;
- every effect's buffer has the size of 11.3's table for its preset and is never reallocated over 1,000 updates; Low
  has no mist, shafts or streaks, and 150 fireflies only in night events; fireflies from about 19.4 h;
- the falls in 2 draws (about 1,000 curtain triangles); the tepuis 1 draw, 960 triangles (480 on Low), drawn past
  Low's 2,600 m far plane;
- the rainbow in frame for the first third of the Leap's glide on the chase camera (with P3's `look` merged; until
  then, in the `leap` shot's fixed camera);
- shots: `leap` (the rainbow), `storm-stair`, `lagoon-night`, and the tepuis from the plateau on Low and Medium.

### P8 Assembly, budget and finish (M3; 0.15 days)

**Does:** merges in section 17's order; finishes `index.ts` (credits), `art.ts`, `kit.ts`; moves `PLANNED`'s fields
into the `RouteDef`s where the merged base has them (E6, E8's `title?`; the Leap's `look` is P3's), else leaves them
in `PLANNED`; checks the Leap's speed margin (section 5.4); wires `RADIO_B11` if
B11's groups are known (12.3); re-times the targets (12.1); writes `measure-plan.json`, the merged `DECISIONS.md`,
the checked `ENGINE-CHANGES.md` and `CHANGELOG-ENTRY.md`; commits the 8 shots; sends the M3 report.

**Acceptance** (`'P8 assembly'` and the runs):
- 13.2's 28 shots (seven views, `pack` included, on four presets) within the whole-frame caps and the Amazon's
  shares (13.1, as P1 measured them), with no errors; the numbers in `DECISIONS.md`;
- all five events reach racing from Drive in ≤ 15 s and the autopilot finishes them; `node scripts/playtest.mjs
  --quick` passes;
- the Leap opens in every timed run (`GATES=1 … time-events.ts`, section 12.1) and in the `pack` view's field; if one
  misses it, the Leap gets the existing `minSpeed: 22` and the runs are repeated;
- `npm run typecheck`, `npx vitest run`, `npm run check:world` and `npm run build` (with its size caps) pass;
- the shots: the grid, Buttress Alley, the Hollow, the rope span in the rain, mid-Leap with the rainbow, the causeway
  at dusk, the crown at the deadline, Lily Lagoon at night.

### 16.9 Tier 2 (only after M3 passes; in this order)

1. The city-addable engine requests the lead hasn't built: E1 only together with the lead's E2 (Greece's R1 needs the
   same field, so agree it with the lead first), then E12 (the sway law) and E9 (fog falloff).
2. The Caiman Steps' five short curtains (P7's falls recipe, joining the curtain draw; section 6.3).
3. The palafitas on the banks by the finish and the creek mouth (section 9.1; their windows, section 11.5).
4. The six petroglyph rocks by the creek road and the Steps (section 7.1; ≥ 4 m beyond the corridor, added to
   `checks.ts`).
5. Drift debris off the slides in the drift zones (section 11.3; its buffer fixed, none on Low).
6. The palm-thatch cap on the start gantry's beam (LANDMARKS §17: 2 extruded prisms in the thatch cell).
7. The riverside landing (LANDMARKS §22.1-7).
8. Dolphins in the river, High and up.
9. The circuit's rope-rail look on the boardwalk's omega.
10. Kapok floss drifting on Ultra.
11. Lily flowers opening at dusk on High and up.
12. Road-edge dust `#8e4a2b` beside the laterite verges.
13. Lead requests, for the M3 report: ATMOSPHERE §10's sound layers (E10), the start gantry's colours, E13's water.

Every Tier 2 item is measured with the 28 shots before it merges, and stays out if it pushes a view past its share.

## 17. Integration order

0. **Set up** (the Amazon session, on `claude/city-amazon` from the lead's `claude/cool-knuth-tk6bhd`): `npm ci`;
   `npm run typecheck`, `npx vitest run` and `npm run check:world` pass before any change. Merge the lead's branch at
   the start of each milestone and whenever the lead says the base moved
   (`git fetch origin claude/cool-knuth-tk6bhd && git merge --no-edit FETCH_HEAD`). Never rebase or force-push.
1. **P1's first commit** (within 1 hour), merged into `claude/city-amazon` at once.
2. **P2's API commit** (within 1 hour after), merged at once. Every other worktree branches from here.
3. **Four lanes in parallel** (section 16's lanes: at most 2 agents a lane, at most 2 browsers in all): W0 finishes
   P1 (the base measurement included), then P8; W1 runs P2 and P3 side by side; W2 P4 and P5; W3 P6 and P7. P3–P5
   merge `work/amazon-p2` once its atlases and materials land, before their shots; P6 starts thinning only once P1's
   base numbers are in `DECISIONS.md`. If usage is tight, each lane runs its two packages one after the other.
4. **Merge into `claude/city-amazon` in this order:** P1 → P2 → P7 → P6 → P4 → P3 → P5 → P8.
   - P7 and P6 carry the biggest costs (the sky's effects, the forest), so the budget is known before the landmarks
     land; P4's spans come before P3's dress and P5's people, which stand beside them.
   - After each merge: `npm run typecheck`, `npx vitest run`, `npm run check:world`; after an art package, also
     `npm run build` and the Medium `grid`, `pack` and `leap` shots, each inside the share P1 measured (13.1).
5. **M1, drivable** (steps 1–2 and P1's rest; aim: the first 4–6 hours): the M1 URL reaches racing and the autopilot
   finishes, and P1's base measurement is done. Push, and report to the lead's session (≤ 12 lines): the base and the
   Amazon's share per view; the request for E1 with E2, then E4 and E11; E3, E6, E8's `title?` and E7 in value order
   (section 2.3); and that the city adds E3b, E5 and E8's gate `look` itself (P4, P6, P3).
6. **M2, the look** (P2–P7 merged; aim: day 2): every landmark, the forest, the sky, the water and the creatures in,
   within the shares P1 measured (13.1) at all seven views on Medium. Push and report.
7. **M3, finished** (P8; by 11 December, 12 December at the latest): targets, radio, tests, shots and the review pass
   done. Push and report, with the Tier 1 requests still open and the time-trial values for the lead (12.2).
8. **Tier 2**, in 16.9's order, each as a small package from `claude/city-amazon`, only once M3 passes.

## 18. Critic's notes (8 December 2026)

An adversarial pass checked this file against the real engine (`/home/user/driftwing-gp`, read only) and the brief.
The numbers come from scripts in `critic/` that load the base's own `Track`, `placements.ts` and camera maths (run
with the repo's `tsx`; `critic/node_modules` links to the repo's): `routes.ts` (`routes.out`), `look.ts`
(`look.out`), `sentinel.ts` (`sentinel.out`) and `hollow.ts` (`hollow.out`). Where this section and an older line
disagree, this section wins.

### 18.1 What changed

1. **The budget was wrong by about ten times** (sections 0, 1, 10, 13; conflict 66). The old table gave the engine's
   base 74 draws and 35 k triangles; measured frames put it at about 100–115 draws and 230–340 k (the road alone is
   110–180 k). The caps are for the whole frame, so the Amazon's share is about 85 draws and 285 k a view, and the
   forest gets at most 50 draws and 200 k, shadow casters included, about half the model's worst (83 draws,
   364 k + 60 k). So: E5 is Tier 1 and always built (P6); section 10 has six thinning steps in order; P1 measures the
   real base and each view's share at M1 (21 shots) and every art package holds to them; a `pack` view was added,
   because `measure.mjs`'s `s` moves only the player and only `grid` had the field in view (28 shots in all).
2. **The signature moment barely reached the screen** (sections 2.3, 5.3, 6.3, 7). On the chase camera the falls
   leave the frame 1.6 s into the 4.9 s glide (1.2 s at 4:3) and are 82° to the left at mid-glide; the Mother Tree's
   crown is never in frame from the glide. Now: E8's gate `look` (yaw −0.45, glide 0.05–0.6, + to the right) is city
   Tier 1 in P3 and keeps the falls 2.2 s, 46 % of the glide; **the Sentinel**, a 67 m giant from the Turnstile
   recipe at (300, 52.5, −470), stands 10–37° left of centre for the whole glide and 8° right of the falls from the
   grid; the rainbow is judged on the glide's first third; mid-Leap stills are replay and photo shots.
3. **The Leap's speed margin is thin** (5.4): the racing line reaches the lip at 94 km/h against the gate's 86 km/h.
   P8 checks every timed run and the `pack` field, and has the existing `minSpeed: 22` as its lever.
4. **Scope: 3.65 → about 2.0 agent-days** (16, 17; conflict 69). Packages port `lm/` and `atmo/`'s prototypes; the
   palafitas, petroglyph rocks, drift debris, the Caiman Steps' curtains and the gantry's thatch cap moved to Tier 2
   (16.9, items 2–6). Lanes are workflows of at most 2 agents (at most 7 at once; critical path about 0.6
   agent-days), and can run one package after the other if usage is tight.
5. **Engine fit.** `art.ts` imports every city's art statically, so the atlases paint on first use, never at import
   (3.3; about 10 MB of GPU memory with mipmaps, tested by P2). The base has no falling-rain visual (the streaks are
   the city's own draw, 11.3) and no `ttEvent`, `scripts/tt-targets.ts` or `src/game/ttTargets.ts` (12.2). `SceneryKit`
   has no density field (thinning goes through `pick` returning `null`). A `RouteDef` literal can't carry `look` until
   P3 adds the field, so it waits in `PLANNED`.
6. **The Hollow read as a tunnel ring** (7.1, 7.2, 8.4): 34 m across and 36 m long, and it can't be lengthened (the
   circuit bends r 41 at s 640, and the Hollow Jump's flight enters its east mouth). It is dressed as a fallen
   giant's butt: a torn root-plate rim and five butt flanges, 6–9 m, checked ≥ 4 m beyond the corridor on both
   routes.
7. **Names and distinctness** (14; conflict 68). "Jaguar Causeway" and "Jaguar viaduct" are now Onça Causeway and
   the Onça viaduct (Jaguar is a real car make); the statues stay "the jaguars". New rules keep the Amazon unlike the
   other nine cities: tepuis, not Wild West mesas; laterite red only on kickers, banks and verges; mossy laterite
   ruins, never columns or marble; chevron streamers, never strung flags; riverboats and canoes, never gondolas.
8. **Every route number re-checked** with the base's own `Track` (5.4): all hold. The sprint is the tour's longest
   race (114 s on the racing line; Japan's are 69 s and 77 s), with 14 bends under r 50 and none under r 22.7.

### 18.2 Open risks

1. **The forest may not fit its share without looking thin.** 200 k is about half the model's worst view, and P1's
   measured share may be smaller still. "Towering trees" then leans on the shell, the three giants and the districts
   more than on the instanced forest; if the M1 share is under about 220 k, the lead should hear it at once.
2. **E5's LOD swap may pop**: a kapok at 120 m is 300–380 px tall at 1080p. The fallback (swapping at 160 m) costs
   triangles the share may not have.
3. **Shared engine files.** E3b (`roadMesh.ts`), E5 (`types.ts`, `scenery.ts`) and E8's `look` (`track.ts`,
   `camera.ts`) touch files other cities may also change. The rule is "use the field another city landed first", but
   two cities adding different shapes on the same day is a real merge risk; the M1 report names all three.
4. **"No barriers" stays a look in Tier 1.** The base builds walls everywhere but gate gaps (even `'none'` zones
   collide), and E1 open edges and E2 falls and respawns are the lead's. Until they land, nobody falls off a bridge.
5. **The falls still leave the frame for over half the glide**, even with E8; the Sentinel carries the rest. A
   player who misses the Leap's gate (thin margin, or boxed out by rivals until the lead's E4) sees neither.
6. **The river is behind the grid**: the first seconds read as forest and falls, not "wide brown river", until the
   Caiman Crossing at about 25 s.
7. **Low is tight**: its cap (175 draws, 360 k) is what the coast's Low title used with its own scenery, so the
   Amazon's Low share may force more cuts than 13.3 lists.
8. **The base in 13.1 comes from other cities' frames** until P1 measures it at M1.
9. **Browser time is the bottleneck**: software rendering runs at about 1 frame a second, at most 2 browsers across
   all lanes, and the plan asks for 21 shots at M1, 28 at M3 and each package's own.
10. **The estimates assume the prototypes port cleanly**; `lm/`'s geometry has never run inside the engine.
11. **Not checked**: frame time on real integrated graphics (only the draw and triangle caps), the rainbow's shader,
    and the atlases' painting time in a browser.
12. **Required reading is long** (CITY.md plus four source documents, about 360 KB); builders may miss a rule, which
    is why this file wins over its sources.
