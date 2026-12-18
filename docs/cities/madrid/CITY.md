# Madrid: the buildable design (CITY.md)

The one document the Madrid builders follow. It merges `LAYOUT.md`, `LANDMARKS.md`, `ATMOSPHERE.md` and `GAMEPLAY.md`
(all in this folder), fits them to the city framework as it is actually built (branch `feat/japan`,
`src/cities/types.ts`, `artTypes.ts`, `propsLayout.ts`, `scripts/check-world.ts`) and to the gameplay contract
(`../../gameplay/GAMEPLAY.md`) and to the build brief (`../../handoff/BUILD-BRIEF.md`). It ends with five build packages
(section 15), their integration order (section 16) and the critic's notes (section 17).

## 0. Read me first

- **Authority.** A value in this file wins. "Adopted" means: build that source section exactly as written, with only the
  changes this file lists. Anything in a source document that this file contradicts is void. Section 14 lists every
  conflict and how it was settled.
- **Sources you will open** (paths relative to `/tmp/claude-0/s/739445758018/scratchpad/`):
  - `cities/madrid/LAYOUT.md`: routes, terrain, placement map (the geometric anchor);
  - `cities/madrid/LANDMARKS.md`: every building, the atlases, materials, LOD and districts;
  - `cities/madrid/ATMOSPHERE.md`: ground paint, trees, water, sky, weather, night lighting, sound;
  - `cities/madrid/GAMEPLAY.md`: events, flights, rings, crowds, cameras, AI concerns, tests;
  - `japan/DESIGN.md` §1: the framework's rules; `gameplay/GAMEPLAY.md` §11 and `src/world/placements.ts`: the
    contract's `RampSite`, `RingSite`, `CrowdSite`, `RAMP`, `FLY`, `RING`, `validateRamps`, `validateRings`,
    `rampFlightZones`;
  - `handoff/BUILD-BRIEF.md`: the rules every city session follows. It wins over this file, except on how Madrid looks
    and plays.
- **Prototypes you may port** (same folder): `sim/madridTerrain.ts` (the height function; set `underpass.ramp` to 130),
  `sim/madridRoutes.ts` (the route builders; section 5's frozen points supersede them: the Paseo starts 150 m further
  north and pins five heights on the Cuesta), `critic/final.ts` (prints every number section 5 pins), `lm/caldera.ts` (La Caldera, `CALV` variant D), `lm/towers.ts`,
  `lm/helpers.ts` (the `Kit`), `atmo/trees2.ts` (tree shapes), `atmo/tints.ts`, `atmo/backdrop.ts`, `gp/check.ts`
  (ramp validation), `city/line.ts` and `city/line.out.txt` (this file's check of both routes' gate lines).
- **Hard rules** (BUILD-BRIEF §3–4): Madrid's files are `src/cities/madrid/**`, the one test file
  `tests/cities/madrid.test.ts` and `docs/cities/madrid/**`, plus one appended line each in `src/cities/index.ts` and
  `src/cities/art.ts`. Madrid builds and passes every check with no engine change; the optional ones (section 2.3) are
  Tier 2, added only as new optional fields with defaults and recorded in `docs/cities/madrid/ENGINE-CHANGES.md`, and
  never in the gameplay files the brief lists. Everything is procedural geometry and canvas textures; no downloaded
  models or images; no network or AI calls at run time. No test makes a sound: browser runs are muted headless
  Chromium with the brief's flags. Every name is invented, there is **no lettering** on any sign, screen or banner,
  and no brand, logo, club, crest, real car make or copied modern building (section 13).

## 1. Madrid in one page

- **The city.** A warm stone city on a plateau 44–58 m up: ochre, terracotta and cream blocks with zinc mansards; slate
  church spires (*chapiteles*) every few blocks; grand avenues and plazas with monuments; four original copper-and-glass
  towers in the north with the snowy Sierra behind; a 7–37 m escarpment down to a walled river canal with a city beach
  of fountain jets, a nine-arch granite bridge and a cable car into wooded hills.
- **The hero.** *La Caldera*: an original elliptical copper stadium, 168 × 152 m, sunk into the Gran Paseo. The wing
  gate flies straight through it: in the north portal, 24 m over the pitch through Ring B (27 m once E1 lands), out the
  south portal.
- **Two routes.** *Paseo Dorado* (`madrid-paseo`): a 4,056 m sprint from the towers to the river beach, with two ramps
  (R1 at race m 234: under the twin towers' sky-bridge and through Ring A, landing at the rail bridge; R2 off the Cuesta's
  brow into the sunset), the La Caldera gate and two rings. *Anillo de La Caldera* (`madrid-anillo`): a 2,494 m clockwise
  circuit round the towers and the stadium, with R1, the gate and two rings.
- **Five events** (the *Copa del Ocaso*): Hora Dorada (sprint, golden hour), Calima (drift, Saharan dust), Tormenta de
  Mayo (storm sprint), Último Sol (sunset: the sun sets onto the Monte de las Encinas ridge), Noche de La Caldera
  (night circuit, floodlit bowl).
- **Budget.** Medium worst views about 146–166 draw calls and 330–430 k triangles (the brief's cap: about 200 calls and
  625 k); Low about 125–130. Seven merged landmark districts (two LODs in Tier 1, three with Tier 2), instanced fabric,
  5 tree kinds. Code only, about 150–250 kB minified.
- **Scope.** Tier 1 is what ships by M3: about 2 agent-days in five packages (section 15). Tier 2 is polish, started
  only once M3 passes.

## 2. Framework fit

### 2.1 Files and owners

All paths under `src/cities/madrid/` unless noted. "Pure" files import no three.js (Node scripts and tests load them).

| File | Pure | Holds | Package |
|---|---|---|---|
| `index.ts` | yes | the `CityDef` `madrid` (skeleton by P1, finished by P5) | P1 → P5 |
| `places.ts` | yes | every constant shared by two or more packages: `MADRID` (terrain), `CALDERA`, `CALDERA_LINE`, `GEMELAS`, `LM` (every landmark centre, size, height, rotation), `PROMENADE`, `RAIL`, `UNDERPASS` | P1 |
| `land.ts` | yes | the `Land`: height, biome, trees, noise, `seaLevel`, waters, `waterAt`, `fine`, `ground` | P1 |
| `routes.ts` | yes | both `RouteDef`s, `ROUTES`, `ROUTE_ORDER` | P1 |
| `checks.ts` | yes | the landmarks' check-only `FixedProp`s (section 6.5, 7.9) and `CHECK_SIZES` | P1 |
| `kit.ts` | yes | the `CityKit`: assembles `trees.ts` and `checks.ts` + `furniture.ts` | P1 (skeleton) → P5 |
| `furniture.ts` | yes | furniture, lamps, churches, crowds, tribunas: `FURNITURE_SIZES`, `furnitureFixed(track)`, `furnitureWants(track)` | P4 |
| `trees.ts` | yes | the `SceneryKit` (5 kinds) and its `pick` | P4 |
| `sky.ts` | yes | `SKY` (key tints), `MADRID_LAMP`, `MADRID_ALPENGLOW`, `BACKDROP`, `RING_CREST`, weather keys (all tables, verbatim) | P1 |
| `audio.ts` | yes | the `CityAudio` (the built API) | P1 |
| `events.ts`, `radio.ts` | yes | the cup, five events, radio lines (medal targets filled by P5) | P1 → P5 |
| `art.ts` | no | the `CityArt` (assembles every art module) | P2 |
| `art/atlas.ts`, `art/materials.ts`, `art/core.ts` | no | atlases A, C, D; `M_CITY`, `M_GLOW`, `M_CROWD` (+ instanced); `Kit`, `DistrictDef`, the district LOD manager | P2 |
| `art/caldera.ts` | no | D2 La Caldera with its crowd, tifo, wave, LED chase, flare hooks | P2 |
| `art/towers.ts` | no | D1 Torres | P3 |
| `art/civic.ts` | no | D3 Paseo, D4 Diosa | P3 |
| `art/avenida.ts` | no | D5 Avenida de las Luces | P3 |
| `art/rio.ts` | no | D6 Cuesta, D7 Río | P3 |
| `art/blocks.ts`, `art/props.ts`, `art/movers.ts` | no | building fabric; `buildProps` (lamps, furniture, churches, crowds, tribunas); train and cable-car cabins (Tier 2) | P4 |
| `art/trees.ts`, `art/ponds.ts`, `art/life.ts` | no | tree shapes and colours; the two ponds; birds, fluff, calima motes (Tier 2) | P4 |
| `art/horizon.ts`, `art/fx.ts` | no | the horizon ring (the skyline strip's silhouettes are Tier 2); jets, night billboards; spray and rainbow, flares and confetti, light dome (Tier 2) | P4 |
| `tests/cities/madrid.test.ts` | | the one test file, one `describe` block per package | each its own block |

**Tests:** BUILD-BRIEF §3 allows only `tests/cities/madrid.test.ts`. P1 creates it with five `describe` blocks
(`'P1 ground, routes and events'`, `'P2 look core and La Caldera'`, `'P3 landmarks'`, `'P4 fabric, nature and light'`,
`'P5 assembly'`), each holding an `it.todo` and separated by blank lines and a comment. Each package edits only its own
block, so the merges touch separate hunks. `tests/cities.test.ts` must also pass for Madrid.

**Ids:** routes, events, the cup and radio lines start with `madrid-` (radio scope suffix `_madrid`); prop kinds are
plain (`caldera-arch`, `lamp-baculo`) because kits are per city.

### 2.2 The built API Madrid uses (no change needed)

- `CityDef` as built: `id 'madrid'`, `name 'Madrid'`, `place 'Madrid'`, `tagline 'Fly the cauldron and race the sun
  down to the river'`, `land`, `routes`, `routeOrder ['madrid-paseo', 'madrid-anillo']`, `events`,
  `championships` (an array with one cup), `firstEvent 'madrid-hora-dorada'`, `radio`, `sky` (`{ keys, fogScale: 1 }`),
  `water`, `backdrop?` (only once E3 lands), `kit`, `audio`, `credits: [['Madrid', 'Terrain, roads, towers, stadium and
  river generated from the route data']]`. The registry line **appends** `madrid` to `CITIES`: the game's own
  `FIRST_EVENT` is `CITIES[0].firstEvent` and stays Japan's (BUILD-BRIEF §3).
- `Land.ground(x, z, h, ny, roadDist, theme, out)`, `fine()`, `waterAt()`; `WaterBody` ponds with `ellipses`, `edge`,
  and `calm` as a **ripple normal scale (0 is a mirror)**.
- `PropKit.fixed(track)`: exact props that `scripts/check-world.ts` holds to the rules (arch, `underGlide`, `water`).
  Landmarks are drawn by district meshes, so their fixed props are **check-only**: Madrid's `buildProps` draws nothing
  for kinds in `CHECK_KINDS` (a `Set` exported by `checks.ts`). They still keep searched props off the landmarks and give
  the TV planner its bands.
- `CityArt.extras(track, ctx)` returning `CityExtra`s with `update(time, atm, camera)`, `setShadows`, `dispose`, `bands`.
- Engine helpers: `Water` (`render/water.ts`, `{ colour, ripple }`), `worldUniforms` (`uTime`, `uWet`),
  `SCENERY_SHADOW_LAYER`, `sunDirection`/`sunToward` and `cityKeys` (`render/tod.ts`), `glideShape` and `Track`
  (`world/track.ts`), `GLIDE_HALF_WIDTH` **8.6** with the gameplay contract merged (2.6 m half-span + 6 m lean; 4.6
  before it) and `SCENERY_CLEARANCE` 4 (`world/sceneryLayout.ts`).
- **check-world's thresholds with the contract merged** (the base Madrid builds on; read from the script and the
  contract's DESIGN 1.9 notes; plan to them): every prop's footprint ≥ 4 m from the corridor edge and ≥ 4 m from the
  glide band (so **≥ 12.6 m from a glide line**); props over 10 m tall ≥ 20 m from the glide band (**≥ 28.6 m from the
  line**, measured in plan to the line segment); arch posts ≥ 2.5 m beyond the wall line, with a barrier other than
  `none` in front, **≥ 12.6 m** from a glide line; arch beam ≥ 6.5 m over the highest road sample under it, ≥ 4 m over
  any glide under it and at road + 16 m or higher over a ramp's flight zone; `underGlide` props within the band have
  their top ≥ 10 m under the line; nothing on water (terrain under the sea level, or `waterAt`) unless `water: true`.
- **The contract's §11.4, Madrid's own test** (check-world doesn't run it yet): overhead items keep out of every
  `rampFlightZones` span or have their underside at road + 16 m or higher there; landmarks over 10 m tall keep 20 m
  horizontally from glide lines and from flight zones, measured from their real footprints to the corridor edge
  (road + shoulder, 9.6 m from the centre line) along the zone's road span.
- **The canal needs no engine change:** `Track.sample` already reports terrain under 0 as `surface: 'water'` at y 0, and
  the world draws its water plane at `land.seaLevel` with `city.water`. Madrid sets `seaLevel: 0`; the only land under 0
  is the canal bed (section 4.4).

### 2.3 Engine requests (to the lead or contract owner A), each with its fallback

Each is a new optional field with a default, in the framework's style. Madrid must build and pass every check without
any of them, and all of them are **Tier 2**. If M3 passes with time left, the Madrid session may add E1–E11 and E15
itself (BUILD-BRIEF §3: a new file or a new optional field, defaults that change nothing for other cities, each recorded
in `docs/cities/madrid/ENGINE-CHANGES.md`). E13 and E14 touch gameplay files the brief forbids (`ai.ts`, `gameplay.ts`,
`physics.ts`): they stay requests to the lead.

| # | Request | Owner | Madrid uses it for | Without it |
|---|---|---|---|---|
| E1 | `WingGateDef.minApex?` (apex = max(computed, minApex), still capped at 16) | lead (`track.ts`) | La Caldera's 12 m apex: Ring B 27 m over the pitch | apex 8.30 (sprint) / 8.16 (circuit); `CALDERA_LINE.apex` = 8.3; the slot floor and Ring B follow the line (section 6.1) |
| E2 | `barrierZones[].side?: 1 \| -1` (`none` on one side = an open edge) | lead | the promenade's open canal edge (H1) | `stone` both sides 3,710–4,122 (no water hazard) |
| E3 | `BackdropDef.kind: 'ridge'` (ATMOSPHERE §5.4's shape) | lead (`backdrop.ts`) | the snowy Sierra 12.9–19 km out | the horizon ring draws the Sierra (section 10.3) |
| E4 | `WeatherKey.dust?` + the calima blend in `evaluate()` (ATMOSPHERE §7.1) | lead (`tod.ts`) | Calima, the golden and sunset haze | drop `dust`; Calima uses `fog 0.3` |
| E5 | `CitySky.storm?` colours and a seeded lightning `flash` | lead | Tormenta | the shared storm, no lightning |
| E6 | `CitySky.lamp?`, `alpenglow?`, `skyglow?` | lead | sodium pools, pink snow, night glow | the shared lamp colour and alpenglow; no skyglow term |
| E7 | `CityAudio.place(route, s)` and `extra?(ctx, bus)` | lead | per-stretch places and Madrid's procedural beds | `place: () => 'city'` (no stream), beds `{ coast: 0.05, forest: 0.3 }` |
| E8 | `RouteDef.lampZones` (DESIGN §1.3, planned) | lead | road lamp pools | the engine's current pools |
| E9 | `RouteDef.setPieces` (+ optional `at: [x, y, z]`) and `CityDef.title` (DESIGN §1.3, planned) | lead | replay set pieces, the title shot | the director's own shots and the default hero |
| E10 | `RouteDef.dressedSpans` (DESIGN §1.3, planned) | lead | the two rail bridges' granite parapets | the engine's bridge with the `stone` barrier zones |
| E11 | `SceneryKit.rows?(track)` | lead | avenue planes and riverbank poplars in exact rows | `pick` grows them in thin road-distance windows (looser lines) |
| E12 | **granted**: the contract's §11.4 lets overhead items span a flight zone at road + 16 m or higher | – | Las Gemelas' sky-bridge 42 m over R1 | nothing to do: `GEMELAS.z` stays −1,527 |
| E13 | C2: per-gate `rivalClear?` and `clearLane?` (Madrid 150 / 150) | A | rivals flying La Caldera | the contract's global 320 m and 8 s |
| E14 | C3: no burst thrust while brake ≥ 0.5 (a gameplay file: request only) | A | H3 (R1's landing into the Glorieta) | R1 `flight: 50` if H3 bites (at 48 m/s every `flight` from 65 up is clamped to the same 90 m); no checkpoint falls inside a ramp's flight on the new route |
| E15 | a live race view for extras: `update(time, atm, camera, live?)` with `live = { raceTime, leader: { x, z, s }, gateLive }` | lead | the train timed to R1, the stadium's wave and LED following the leader | the train runs on the world clock; the stadium reacts to the camera (section 6.6) |

Value order for the look (Tier 2): E1, E3, E4, E8, E2; the rest is polish.

## 3. Look core (P2 builds it; everyone uses it)

### 3.1 Palette (sRGB) and roles

Adopted: LANDMARKS §2.1. The colours that recur:
- **Metals:** copper `#b8673a` (lit `#d98b4f`), bronze `#7a5634`, patina `#3f8f86`, gilt `#c9a24a`, zinc `#6c6f72`.
- **Masonry:** terracotta `#b5563a`, brick `#a4553b`, roof tiles `#a9583c`, ochre `#d6a35c`, rose `#d79a83`, cream
  `#e7d9bd`, limestone `#e8dcc2` (Telégrafo `#efe8da`), granite `#9c958a` (warm `#b1a796`), sandstone `#d8c7a6` /
  `#cdb48c`, slate `#4f5b66`.
- **Glass:** `#5b4a3e`, `#3f6274`, `#3d6f73`, `#2e3a44`.
- **GP marks:** ink `#0e1116`, cream `#f4f1ea`, amber `#ffb020`.
- **Teal, two roles:** painted teal (fascias, trims, the train's band) `#22c3b4`; emitted LED teal (rim ribbon, portal
  outline, fascia LEDs) `#22d3c5` at 3.0 (ATMOSPHERE §9.6).
- **Light:** windows `#ffcf8a`, lamps `#ffd9a0` (heads) with road pools `#ffc070`, La Caldera's floods `#eef4ff`
  (ATMOSPHERE §9.6; LANDMARKS' `#fff4d6` is replaced).

### 3.2 Three materials for everything static

Adopted: LANDMARKS §2.2. `M_CITY` (atlas A), `M_GLOW` (atlas C, emissive), `M_CROWD` (atlas D, alpha test 0.5), each a
`MeshStandardMaterial` with `onBeforeCompile`, plus instanced twins for P4. Vertex attributes `aCell`, `aTile`, `aMat`
(a 16-class table: stone, brick, stucco, copper (metal 0.85, rough 0.38), bronze, gilt (1 / 0.25), slate, zinc, glass
office, glass bronze (0.9 / 0.08), pitch, seats, paving, water-stone, timber, iron), `aSeed`. Shared uniforms live in
one object `MADRID_U` (`uLights`, `uWavePhi`, `uChase`, `uGateLive`, `uLeaderZ`) next to the engine's `worldUniforms`
(`uTime`, `uWet`). Rain: copper roughness −0.15, albero and paving darken with `uWet`. Every emissive is multiplied by
`atm.lights`, except the two LED day floors and the storm-light floods (section 6.6).

### 3.3 Atlases (painted on canvases at load)

Adopted: LANDMARKS §2.3. Atlas A 2048² (1024² on Low), 8 × 8 cells of 256 px with 16 px gutters, painted **before the
first frame** (about 120 ms). Atlases C (1024²: neon shapes, chase bulbs, LED gradient, flood, lantern, globe, window
glow, 4 screen panels) and D (1024²: crowd strips, the 512 × 256 tifo, card-holders) are painted **after the first
frame** (about 40 ms each); until then `M_GLOW` and `M_CROWD` draw nothing. GPU memory: A 21 MB, C 5 MB, D 5 MB, the
skyline strip 5.3 MB (section 10.3). **No atlas carries lettering** (BUILD-BRIEF §4): the painters never call
`fillText` or `strokeText`; signs, screens and banners are colours, shapes, patterns and the game's wing.

### 3.4 LOD, districts and the API P2 freezes first

- **Switching:** per district, by camera distance to the district's **bounding box** (not its centre: D5 is 660 m
  long), 10 % hysteresis. LOD0 within 0.6 × scenery distance, LOD1 within 2 ×, LOD2 beyond:

  | | Low | Medium | High | Ultra |
  |---|---|---|---|---|
  | scenery distance (preset) | 380 | 650 | 850 | 1,100 |
  | LOD0 within | 228 | 390 | 510 | 660 |
  | LOD1 within | 760 | 1,300 | 1,700 | 2,200 |

- **Tier 1 builds LOD0 and LOD2 only.** On Medium and up it shows LOD0 out to the LOD1 distance and LOD2 beyond it
  (about 30–50 k more triangles in the worst views; still well under the brief's 625 k); on Low, LOD2 beyond the LOD0
  distance. LOD1 is Tier 2, and switches in as the table says.
- **Draws:** each district is `M_CITY` 1 + `M_GLOW` 1 (+ `M_CROWD` 1 for D2) in the main pass, and one shadow proxy (its
  LOD2; LOD1 for La Caldera once Tier 2 builds it) on `SCENERY_SHADOW_LAYER`. The detailed meshes only receive shadows.
- **Every LOD builds at load** (150–250 ms for both routes' districts with three, cached per city like the framework's
  other builders). Nothing is rebuilt while racing.
- **The API (P2's first commit, then frozen):**

  ```ts
  // art/core.ts
  export type Lod = 0 | 1 | 2;
  export type MatId = 'city' | 'glow' | 'crowd';
  export interface Kit {                      // ported from lm/helpers.ts
    add(mat: MatId, geo: THREE.BufferGeometry, cls: number, cell: number, m?: THREE.Matrix4): void;
    box(...): void; prism(...): void; cylinder(...): void; lathe(...): void; torus(...): void;
    tube(...): void; fan(...): void; grid(...): void;
    tris(mat?: MatId): number;
  }
  export interface DistrictDef {
    id: 'D1' | 'D2' | 'D3' | 'D4' | 'D5' | 'D6' | 'D7';
    build(lod: Lod, kit: Kit): void;          // fills one LOD; bounds come from the geometry
    shadowLod?: Lod;                          // default 2
    update?(time: number, atm: Atmosphere, camera: THREE.Camera): void;
    bands?: BandLike[];                       // TV-camera blockers
  }
  export function districtsExtra(defs: DistrictDef[], ctx: ExtrasContext): CityExtra;  // one extra for all seven
  // the modules P2 stubs (each returns [] or an empty def until its package fills it):
  // art/caldera.ts: caldera(): DistrictDef        art/towers.ts: towers(): DistrictDef[]
  // art/civic.ts: civic(): DistrictDef[]          art/avenida.ts: avenida(): DistrictDef[]
  // art/rio.ts: rio(): DistrictDef[]              art/blocks.ts: fabric(track, ctx): CityExtra[]
  // art/props.ts: buildProps(items, shadows): PropsBuild
  // art/movers.ts: movers(track, ctx): CityExtra[]
  // art/trees.ts: madridTree(kind, lod), madridColour(kind, t, out)
  // art/ponds.ts: ponds(track, ctx): CityExtra[]  art/life.ts: life(track, ctx): CityExtra[]
  // art/horizon.ts: horizon(track, ctx): CityExtra[]
  // art/fx.ts: fx(track, ctx): CityExtra[]
  ```

## 4. Ground and water (P1)

### 4.1 The height function

Port `sim/madridTerrain.ts` (= LAYOUT §3.1) **verbatim** into `land.ts`, with its constants into `places.ts`:
`MADRID = { riverY 0, riverHalfW 24, riverBed −3.5, parkY 7, cityY 44, bluffW 250, riverEastWall −1,446, stadium
{ x 0, z −900, ax 84, az 76, pitchDepth 14 }, rail { z −1,470, halfW 13, depth 9 }, underpass { z0 −600, z1 −500, ramp
**130**, depth 8, halfW 12.5 } }` (the sim's 100 made the ramps 12.4 %; 130 makes them 8.4 %, under the brief's 10 %), `CUESTA_Z −60`, `bluffToeX(z) = −1,330 + 18·sin(0.0021z + 1.1)`, `bluffTopX(z) = toe + 250
+ 165·exp(−((z + 60)/200)²)`, Simplex seeds 19780604 and 1561, the plateau tilt (+0.9 % north, −0.4 % south), the land's
Sierra `520·smoothstep(0, 2200, north)·(0.55 + 0.45·ridge)` with `north = −z − 2,600 + 0.35x`, the eastern hills
`55·smoothstep(1,400, 3,600, x)` and the meseta `−10·smoothstep(900, 2,600, z) + 70·smoothstep(2,600, 4,800, z)·ridge`.

**One change (ATMOSPHERE §12.1 item 4):** two pond hollows, applied last:
- the Diosa basin: the land eases to **42.4 inside r 17** of (−48, 0), back to the plaza by r 18;
- the Alameda lake: **1.6 m below the land** inside its three lobes (section 4.4), easing back over the outer 4 m.

### 4.2 Heights to check (P1's test, ±0.15 m, outside the hollows)

Measured on the sim's `madridHeight` by this file's probe (`city/probe.ts`, output `city/probe.out.txt`):

| Place | (x, z) | y |
|---|---|---|
| start line (the grid stands just north of it) | (0, −1,814) | 59.57 (the old grid, (0, −1,664), is 58.24) |
| rail cutting floor / bank | (−600, −1,470) / (−600, −1,490) | 48.27 / 57.27 |
| La Caldera north plaza / pitch / south plaza | (0, −990) / (0, −900) / (0, −810) | 52.69 / 37.79 / 51.49 |
| underpass floor / plaza beside it | (0, −550) / (40, −550) | 41.83 / 49.90 |
| Plaza de la Diosa (outside r 18) / Plaza de los Jinetes | (−48, 30) / (−800, −10) | 43.42 / 43.75 |
| temple / palace / basilica | (−950, −220) / (−980, 450) / (−1,000, 610) | 46.39 / 42.90 / 41.16 |
| promenade / canal bed | (−1,433, 600) / (−1,470, 0) | 7.01 / −3.50 |
| Monte de las Encinas | (−2,000, 0) / (−2,600, −500) | 23.38 / 78.70 |
| the land's Sierra | (0, −3,600) / (−800, −4,200) / (0, −4,800) | 240.82 / 314.35 / 479.33 |
| eastern hills / meseta | (3,000, −800) / (0, 3,000) | 79.39 / 23.89 |
| inside the hollows (after the change above) | (−48, 0) / (520, −80) | 42.4 / 43.74 (45.34 − 1.6) |

### 4.3 Biomes and ground paint

Adopted: ATMOSPHERE §2.1 (about 30 ground colours) and §2.2 (11 biomes: canal, beach, terrace, garden, escarpment,
dehesa, park, avenue, plaza, sierra, meseta; the meseta a field patchwork on a 180 m grid; the `sierra` biome keeps snow
only on its top crests). `land.ground()` implements them; `land.trees()` returns the cover the scenery kit reads.
`fine()` is true for chunks touching the canal walls (x −1,500…−1,440), the rail cutting (|z + 1,470| < 20, x > −1,260),
the underpass slot (|x| < 20, z −740…−360), La Caldera's bowl (inside the 84 × 76 ellipse + 10 m) and the escarpment's
steepest band (between `bluffToeX` and `bluffToeX + 60`).

### 4.4 Water

- **The canal (the river) is the city's water plane.** `land.seaLevel = 0`; the land is −3.5 between the walls (x −1,494
  to −1,446, z ±4,200) and ≥ 7 everywhere else, so the plane shows only in the canal and the car physics already treat
  it as water. `CityWater = { colour: '#24443c', wind: 0.22, calm: 0.08 }` (ATMOSPHERE §4.1). LAYOUT's ribbon and
  ATMOSPHERE's `river` water body with `line`/`half` are dropped (no engine change).
- **Ponds** (`land.waters`, drawn by P4 with the engine's `Water`, like Japan's koi pond):

  ```ts
  waters: [
    { id: 'diosa', kind: 'pond', level: 43.3, ellipses: [{ x: -48, z: 0, rx: 18, rz: 18 }], colour: '#3e6f78', calm: 0.25 },
    { id: 'alameda', kind: 'pond', level: 44.9, ellipses: [{ x: 455, z: -80, rx: 40, rz: 28 }, { x: 520, z: -80, rx: 45, rz: 30 },
      { x: 585, z: -80, rx: 40, rz: 28 }], colour: '#2c4a3a', calm: 0.06 },
  ],
  ```

  `calm` is now a ripple normal scale: the jet-stirred basin 0.25, the still park lake 0.06 (ATMOSPHERE's 0.45 / 0.7
  were the old "1 is a mirror" scale). `waterAt` returns the level inside each pond's outline, and 0 inside the canal
  walls, else `null`.
- **Pools inside landmark meshes** (no extra call, P3): the Templo de Poniente's reflecting pool 120 × 40 at
  (−950, −220), y 46.4, `#1e3438`, roughness 0.03, in the temple kit's stone terrace (the land falls 0.85 m to its west);
  the Plaza de los Jinetes' pool `#3a6266`; the beach's wet film round the jet fields `#5fb3b0`, roughness 0.04.

### 4.5 Structures cut into the land (by the height function; dressing by the districts)

| Structure | Where | Numbers |
|---|---|---|
| Rail cutting | z −1,470, from x −1,250 east to the far terrain | 26 m wide, 9 m deep, vertical walls |
| Road bridges over it | x 0 and x −280, z −1,483 to −1,457 | the road holds its own y (the 0.8 m `RAIL_HUMP`); deck 9–10 m over the tracks |
| Plaza de la Columna underpass (sprint only) | x 0, slot z −730 to −370 (deeper than 0.3 m from −715 to −385; Paseo s 1,254–1,614) | floor z −600 to −500 at 41.8; ramps 130 m, 8.4 % at most; lid 100 m long, 1.2 m slab, 6.9 m clear; the circuit turns west at z −755 and never meets the slot |
| La Caldera's bowl | ellipse 84 × 76 at (0, −900) | pitch 37.8, 14 m below the plazas |
| Canal walls | x −1,494 and −1,446, z ±4,200 | 7 m granite walls; water at 0, bed −3.5 |

## 5. Routes and placements (P1)

Common to both: `city: 'madrid'`, `land`, `width: 14`, `shoulder: 2.6`, `barrier: 'concrete'`, `minY: 2`, the same
wing gate `wingGates: [{ launch: [0, -1010], land: [0, -788] }]` (`WingGateDef` has no `minApex`; add `minApex: 12`
only if E1 lands). No `startWing` (the contract starts the bar at 0). Control points are `[x, z, y?]`, frozen from
`sim/madridRoutes.ts` with the critic's changes (section 17): every number below was measured with the engine's own
`Track` and `validateRamps` (`critic/final.ts`).

### 5.1 Paseo Dorado (`madrid-paseo`, sprint, `theme: 'paseo'`, `area: 'Gran Paseo'`, `closed: false`)

```ts
const PASEO: [number, number, number?][] = [
  [0,-1850],[0,-1800],[0,-1750],                     // the critic's 150 m: room for R1 at race m 234 (5.5)
  [0,-1700],[0,-1640],[0,-1580],[0,-1520,58.4],[0,-1428,57.5],[0,-1385],[-6,-1342],
  [-28,-1310],[-40,-1270],[-28,-1230],[-6,-1198],[0,-1150],[0,-1038],[12,-998],[42.5,-990.5],[78.5,-969.3],
  [102.6,-937.5],[111,-900],[102.6,-862.5],[78.5,-830.7],[42.5,-809.5],[12,-802],[0,-762],[0,-730],[0,-670],[0,-610],
  [0,-550],[0,-490],[0,-430],[0,-370],[0,-290],[0,-210],[0,-135],[0,-70],[0,0],[-3.7,18.4],[-14.1,33.9],[-29.6,44.3],
  [-48,48],[-130,48],[-220,47],[-300,46],[-350,50],[-400,60],[-450,58],[-495,40],[-545,14],[-600,-14],[-660,-44],
  [-725,-72],[-790,-96],[-804.3,-99.4],[-818.9,-99.2],[-833.1,-95.4],[-846,-88.3],[-902.7,-47.3],[-967.5,-0.4,40.9],
  [-1032.3,46.5],[-1101.2,96.3,30.2],[-1170.1,146.2,23.4],[-1238.9,196,16.6],[-1307.8,245.8,9.6],[-1402,313.9,7.2],
  [-1415,325.9],[-1424.8,340.5],[-1431,357.1],[-1433,374.7],[-1433,444.7],[-1433,524.7],[-1433,604.7],[-1433,684.7],
  [-1433,764.7],[-1433,844.7],
];
```

- **The five pinned heights on the Cuesta** (30.2 to 7.2) are the critic's: once the road moved, the free heights
  reached 11.5 % at s 3,408. Pinned: 9.5 % at most, fill ≤ 2.4 m, cut ≤ 1.5 m, no bridge, both ramps still valid.
- `checkpointSpacing: 360`; start line s 36 at (0, 59.6, −1,814) heading south, just north of Celosía and Gnomon;
  finish s 4,092 at (−1,433, 7.0, 813); race 4,056 m. Every other Paseo road-s value in this file is the old one + 150 at
  the same world position; only the start and R1 moved (R1's lip 66 m north, z −1,580, so it now flies under the
  sky-bridge).
- `barrierZones`: stone 330–420 (rail bridge), stone 490–690 (Glorieta), stone 2,000–2,115 (Diosa), stone
  2,840–2,940 (Plaza de los Jinetes), guardrail 2,940–3,570 (the Cuesta), **stone 3,570–3,710** (the River Bend and its
  exit, extended by H1), then with E2: left `concrete` 3,710–4,122, right `none` 3,710–4,092, right `stone`
  4,092–4,122; without E2: `stone` 3,710–4,122.
- `driftZones`: `{ 490, 690, 'Glorieta del Globo' }`, `{ 865, 1210, 'Ronda de La Caldera' }`, `{ 2000, 2115, 'Plaza de
  la Diosa' }`.
- `runoff: { stopAt: 250, barrier: 'stone', legs: [{ len: 120, curv: 0 }, { len: 120, curv: 0 }, { len: 90, curv: -0.8 }] }`
  (road 4,122 → 4,452); `closure: { style: 'gate', extras: ['blocks'] }`.

### 5.2 Anillo de La Caldera (`madrid-anillo`, circuit, `theme: 'anillo'`, `area: 'La Caldera'`, `closed: true`)

```ts
const ANILLO: [number, number, number?][] = [
  [-280,-1000],[-280,-1090],[-280,-1180],[-280,-1270],[-280,-1350],[-280,-1428,58.1],[-280,-1520,58.8],[-280,-1580],
  [-280,-1620],[-276,-1635],[-265,-1646],[-250,-1650],[-190,-1650],[-150,-1650],[-80,-1650],[-30,-1650],
  [-15,-1646],[-4,-1635],[0,-1620],[0,-1560],[0,-1520,58.4],[0,-1428,57.5],[0,-1385],[-6,-1342],
  [-28,-1310],[-40,-1270],[-28,-1230],[-6,-1198],[0,-1150],[0,-1038],[12,-998],[42.5,-990.5],
  [78.5,-969.3],[102.6,-937.5],[111,-900],[102.6,-862.5],[78.5,-830.7],[42.5,-809.5],[12,-802],[0,-762],
  [0,-755],[-4,-740],[-15,-729],[-30,-725],[-110,-725],[-190,-725],[-250,-725],[-265,-729],
  [-276,-740],[-280,-755],[-280,-830],[-280,-920],
];
```

- Start/finish (−280, 52.3, −1,000) heading north on the Paseo de los Tilos, clockwise; `checkpointSpacing: 300`.
- `barrierZones`: stone 430–510 (the x −280 rail bridge, on the Paseo de los Tilos), stone 1,010–1,110 (Gran Paseo rail bridge), stone 1,195–1,390
  (Glorieta).
- `driftZones`: `{ 1195, 1390, 'Glorieta del Globo' }`, `{ 1565, 1910, 'Ronda de La Caldera' }`, `{ 1945, 2265, 'Las
  Esquinas del Coso' }`.

### 5.3 Placements (the contract's form)

```ts
// madrid-paseo
ramps: [
  // R1 Salto del Ferrocarril: race m 234 (the brief's first-race window is 150–600), 52 m before the Gemelas'
  // sky-bridge; the car flies under it and lands just short of the x 0 rail bridge (s 350 nominal, s 360 at full
  // speed), 130 m before the Glorieta's drift zone
  { s: 270, kind: 'kicker', flight: 80, style: 'stone' },
  { s: 2980, kind: 'kicker', flight: 90, style: 'planks' }, // R2 Balcón de la Cuesta: the timber mirador (lands s 3,070)
],
rings: [{ s: 322 }, { gate: 0, t: 0.5 }],  // Ring A under the sky-bridge (0.0, 66.8, -1,528); Ring B (1.7, 61.4, -898.8), y 65.1 with E1
crowds: [{ s: 1028, side: 1, size: 1 }, { s: 1212, side: 1, size: 0.8 }, { s: 2030, side: 1, size: 0.6 }, { s: 2850, side: -1, size: 0.6 }],
// madrid-anillo
ramps: [{ s: 1040, kind: 'kicker', flight: 80, style: 'stone' }],  // R1 off the Gran Paseo's rail bridge approach (lands s 1,120)
rings: [{ s: 1085 }, { gate: 0, t: 0.5 }],                         // Ring A over the cutting (0.0, 68.0, -1,469.6); Ring B (1.9, 61.3, -897.2)
crowds: [{ s: 1732, side: 1, size: 1 }, { s: 1916, side: 1, size: 0.8 }],
```

These are `RampSite`, `RingSite` and `CrowdSite` exactly as `src/world/placements.ts` types them: positions are road
metres (`s`), rings are `{ s }` or `{ gate, t }`, a kicker needs `kind: 'kicker'`. Both routes pass `validateRamps` and
`validateRings`. Flight zones: Paseo s 255–375 and 2,965–3,085; Anillo 1,025–1,145. Crowd defs are the contract's
**sound** spots; the visible crowds are P4's (section 8.4). The contract adds automatic spots at the start, finish, gate
and ramp lips.

### 5.4 Planned framework fields (write them when the framework has them; omit otherwise)

```ts
// madrid-paseo (E8, E9, E10)
lampZones: [{ from: 0, to: 1270, spacing: 30, side: 0 }, { from: 1600, to: 2115, spacing: 30, side: 0 },
  { from: 2115, to: 3570, spacing: 25, side: 0 }, { from: 3570, to: 4452, spacing: 20, side: -1 }],
// the low camera stands in the cutting: the car comes at it from under the sky-bridge, lands and crosses the bridge above
setPieces: [{ s: 234, kind: 'low', at: [-40, 49, -1470] }, { s: 750, kind: 'crane', at: [60, 140, -1090] },
  { s: 858, kind: 'glide', at: [-60, 105, -900] }, { s: 1390, kind: 'tunnel' }],
dressedSpans: [{ from: 366, to: 396, dress: 'rail' }],   // the x 0 rail bridge
// madrid-anillo
lampZones: [{ from: 0, to: 700, spacing: 30, side: 0 }, { from: 700, to: 950, spacing: 24, side: 0 },
  { from: 950, to: 2494, spacing: 30, side: 0 }],
setPieces: [{ s: 1000, kind: 'low', at: [-40, 49, -1470] }, { s: 1490, kind: 'crane', at: [60, 140, -1090] },
  { s: 1564, kind: 'glide', at: [-60, 105, -900] }],
dressedSpans: [{ from: 456, to: 484, dress: 'rail' }, { from: 1070, to: 1100, dress: 'rail' }],  // x −280, then x 0
```

The `dressedSpans` are the samples `track.bridge` marks (Paseo s 368–394 on the new route; Anillo 458–482 and
1,072–1,098; `city/probe.out.txt`), widened 2 m each way. The `dress` field's name follows whatever DESIGN §1.3 settles.

### 5.5 Route numbers to pin (P1's test)

| | Paseo Dorado | Anillo de La Caldera |
|---|---|---|
| road length | 4,122 m (+ run-off to 4,452) | 2,494 m a lap |
| min radius (road) | 24.5 m (16.1 m at s 1,176 before the Ronda was re-drawn, 16 Dec 2026) | 19.7 m (was 15.5 m) |
| steepest grade (sample) | 9.5 % at s 3,408 (the Cuesta; 9.1 % over 50 m); the underpass ramps 8.4 % | 2.1 % |
| climb / descent | 10 / 62 m | 9 / 9 m |
| y range | 7.0–59.9 | 51.4–59.0 |
| start / finish | s 36 (0.0, 59.6, −1,814.0) / s 4,092 (−1,433.0, 7.0, 813.1), both heading south | s 0 (−280.0, 52.3, −1,000.0), heading north |
| checkpoints | s 396, 756, 1,210, 1,476, 1,836, 2,196, 2,556, 2,916, 3,276, 3,636, 4,092 (none inside a ramp's flight) | s 300, 600, 900, 1,200, 1,500, 1,916 (after the gate), 2,100, then the line |
| wing gate | kicker s 840–858, landing s 1,196, span 222.5 m (plan, lip to target), side +1, apex 8.30 | kicker 1,546–1,564, landing 1,902, apex 8.16 |
| ramps | R1 lip s 270 (0.0, 57.9, −1,580.0), nominal landing s 350 (0.0, 58.3, −1,500.0); R2 lip s 2,980 (−914.0, 43.8, −39.2), lands s 3,070 (−986.9, 39.7, 13.6) | R1 lip s 1,040 (0.0, 58.4, −1,514.6), lands (0.0, 57.6, −1,434.6) |
| first-race rules | R1's lip at race m 234 (the brief's window 150–600; the contract's minimum 150); rule 4: v0 = √(10 · 234) = 48.4 m/s, the profile stays ≥ 55.7 m/s to lip + 110 (9.3 m/s spare) and first falls under 48.4 at s 419, 59 m past a full-length landing | – |
| profile time (no gate) | 94.4 s | 75.2 s a lap |
| AI (albatross, pre-boost) | about 97 s (93.5 s on the old 3.9 km route + about 3.5 s; re-time) | about 72 s a lap (two laps in 144.5 s) |

Tolerances ±2 m, ±0.2 %, ±0.3 m. **No grade passes 10 %** (the brief's test limit). **Accepted recipe deviation**
(documented in the test): the sprint is 4.06 km (recipe 2.2–3.7). The first draft's 3.9 km route had legal kicker spots
only at race m 150–166, on the contract's 150 m minimum (`critic/oldspots.ts`: past them rule 4 fails as the Glorieta's
braking starts, then its drift zone and the gate's 60 m rule fill the stretch), so the start moved 150 m north: spots now
run race m 150–266 (s 186–302), and R1 sits in their middle.

## 6. La Caldera and the flight line

### 6.1 The design line

LANDMARKS centred the portals on a line from the road's centre (x 4.2 → 5.0). The engine starts the glide at the
kicker's lateral offset (side +1: the right lane, west of the road while heading south), so the real line runs from x
−1.74 to 5.20. Both routes, measured with the scratch sim (`city/line.out.txt`):

| | start (x, y, z) | target (x, y, z) | apex |
|---|---|---|---|
| sprint | (−1.74, 54.53, −1,009.98) | (5.20, 51.68, −787.57) | 8.30 (12 with E1) |
| circuit | (−1.29, 54.52, −1,008.40) | (5.11, 51.68, −786.01) | 8.16 (12 with E1) |

`places.ts` exports `CALDERA_LINE = { start: [-1.74, 54.53, -1009.98], target: [5.20, 51.68, -787.57], apex: 8.3 }`
and `lineAt(z)` → (x, y) using the engine's `glideShape`. The circuit's line is within 0.32 m of it in plan
(north portal) and 0.15 m in height. **Every La Caldera builder reads `CALDERA_LINE`, never literal numbers**, so the
stadium follows when E1 lands (then set `apex: 12`; P2's test runs both).

Key points with apex 8.3 (12 in brackets): north façade z −976: x −0.68, y 56.3 (57.3), ground 52.5; centre z −900:
x 1.71, y 61.4 (65.1), ground 37.8; south façade z −824: x 4.07, y 54.6 (55.8), ground 51.5. The north portal is at t 0.15 and the south at t 0.84. What the
contract (A4, A5) lets a flyer do, and what the stadium allows for:
- **Steer:** at most ±6 m off the line (`FLY.gateLean`); the envelope below uses ±10 m + 1.1 m of car, as GAMEPLAY did.
- **Ring easing:** up to ±4 m towards Ring B, only for t 0.3–0.7 (inside the bowl, never at a portal).
- **Dive:** from t 0.35, at most `6 · (1 − smoothstep(0.8, 0.95, t))` m under the line and never within 3 m of the
  ground. Inside the bowl a diving car stays ≥ 4.4 m over the slot (10.4 m under the line); at the south portal the
  3 m floor holds it at y ≥ 54.4. GAMEPLAY's "no diving inside the bowl, t ≥ 0.85" predates the revised contract and
  is void.

### 6.2 The frame, re-centred (replaces LANDMARKS §4.2's portal row)

| Item | Value |
|---|---|
| Façade ellipse | centre (0, −900), semi-axes 84 (x) × 76 (z) |
| Plaza level | 52.4 at the north portal, 51.4 at the south (`plazaAt`, sampled 6 % outside the ellipse) |
| Pitch | y 37.8; grass 68 × 105 (along z), albero to 80 × 117 |
| Rim above the plaza | `max(48 · smoothstep(30, 72, |x|), 18)`: 48 m on the sides (top y ≈ 100), 18 m at the ends |
| **North portal** | centred **x −0.5** at the façade z −976; opening **±20.6 m** (41.2 m), 11.2 m clear above the plaza, upper corners r 3, bronze soffit 3.6 m deep (z −976 to −972.4) |
| **South portal** | centred **x 4.0** at z −824; ±20.6 m, 11.2 m clear, soffit z −827.6 to −824 |
| **Vomitorio slot** | in each end tier, every vertex within **13.5 m** of the design line is held **≥ 10.4 m under it**, at every LOD (the slot's edges are explicit vertices, not sampled) |
| Stands and roofs | at \|x\| ≥ 40 only (≥ 38 m from the line) |
| Ring B | `{ gate: 0, t: 0.5 }`: (1.7, 61.4, −898.8) sprint, (1.9, 61.3, −897.2) circuit (y 65.1 with E1); contract radius 4.5 |

Margins from both routes' lines across each soffit: piers 20.35–20.53 m (the contract's arch-post rule: 12.6 m); flyer
envelope (line ± 10 corridor + 1.1 car) 9.2 m clear of each pier; lintel 5.7 m (north) and 6.2 m (south) over the line
at apex 12, about 1 m more at 8.3; slot edge 2.1 m beyond the widest flyer.

### 6.3 Parts

Adopted: LANDMARKS §4.3 (fins with the belly and louvre formulas, every 7th bronze; concourse glass 4.6 m in, 80 % lit
at night; terracotta plinth 3.2 m; copper rim tube r 0.9 with the teal LED; lower tier all round, front 40 m out at the
sides and 54.7 m at the ends, 23 m tall, 6 bands; middle tier sides only (rim ≥ 24), front 4.5 m above the plaza, 17 m
deep, slope 0.62, teal fascia; upper tier (rim ≥ 40), front 23.5, 16 deep, slope 0.72; two crescent roofs, inner edge
at `max(40/|sin θ|, face − 6)`, 3.5 m below the rim, zinc top, bronze ribs every 6°, teal LED line, flood strip; pitch
with 10 mowing stripes, GP cream lines and goals, a 1 m LED board ring; **no video screens**). Changes: the portals and
slot of section 6.2. Triangles (±10 %): LOD0 21.5 k, LOD1 5.3 k, LOD2 3.4 k, plus crowd cards about 6 k / 2 k / 0.

### 6.4 Clearance numbers P2's test enforces (every LOD, both routes' lines)

1. Between the façades (z −976 to −824), no vertex within 12.6 m (plan) of either line lies above `line.y − 10`, except
   (a) the portal lintels and soffits, which lie ≥ 5.6 m **above** the line, and (b) surfaces lying on the terrain
   (within 0.3 m of `land.height`: the portal floors and concourse paving). Outside the façades, nothing of D2 within
   12.6 m of a line stands more than 0.3 m above the terrain.
2. Lintel underside ≥ 5.6 m over the line across each soffit's depth.
3. Pier faces ≥ 20.3 m (plan) from both lines; no other part over plaza + 10 m within 28.6 m of a line.
4. The flyer envelope at each portal is inside the opening with ≥ 3 m at the sides and under the lintel, and ≥ 2 m
   above the plaza: lateral ±11.1 m about the line; vertical from `min(line − 1, diveFloor)` to `line + 1.5`, where
   `diveFloor` is section 6.1's dive limit (t ≥ 0.35 only). (At apex 8.3 the landing line crosses the south portal
   3.2 m over the plaza, so the envelope's bottom is 2.2 m over it and the north's 2.9 m; "3 m on every side" held
   only at apex 12.)
5. Upper structure ≥ 7.2 m from both routes' corridor edges (the Ronda).
6. A car diving to the contract's limit anywhere between the portals keeps ≥ 4 m over every D2 vertex under it.

### 6.5 What check-world sees (P1's `checks.ts`, generated from `CALDERA` and `CALDERA_LINE`)

| Kind | Count | Form |
|---|---|---|
| `caldera-arch` | 2 | `arch: { half: 22.6, clear: 11.2, post: 2 }`, rot 0, at (−0.5, −974.2) y 52.4 and (4.0, −825.8) y 51.4 (soffit centres) |
| `caldera-wall` | 22 | circles r 5 on the 79 × 71 ellipse (5 m inside the façade), every 12°, height = the rim at that x, y = plaza level; only those whose footprint is ≥ 28.6 m from both lines (the portal posts cover the rest) |
| `caldera-slot` | 2 | `underGlide`, r 9, height 0.2, centred on the line at z −963 and −837, top at the slot floor |

The exact guarantee is P2's vertex test (section 6.4); these entries make check-world, the prop placer and the TV
planner see the stadium.

### 6.6 Live staging

GAMEPLAY §5.1 adopted (14 s latch: the kicker rises, the LED wakes, the north plaza stands; 20.0 s launch, gate cheer,
flares; 20.7 s north portal; 23.3 s Ring B, the wave cresting, the tifo, confetti; 25.4 s south portal; 26.7 s landing).
Those times are from the old start: on the new route add about 3.5 s. Tier 1 builds the wave on `uTime`, the LED day
floor and the floods; the LED chase following the leader, flares, confetti and the light dome are Tier 2.
How the stadium knows:
- **With E15:** `uWavePhi` follows the leader's angle about (0, −900) while `gateLive`, else `0.52 · uTime` (once round
  in 12 s); the LED chase `phase = s_rim − 45 · uTime` locks to the leader's z while `gateLive`; flares and confetti
  run while `gateLive`.
- **Without E15 (build this first):** the same, driven by the camera passed to `update()`: the camera inside the 1.1 ×
  ellipse and above y 45 counts as "live"; its angle drives the wave and its z the chase; the LED wakes when the camera
  is within 300 m north of the north façade (z −1,276 to −976) moving south faster than 20 m/s.
- **LED day floor:** the LED ribbon and portal outline glow at `3.0 · max(lights, wake · 0.6)`, `wake` easing 0 → 1 over
  1 s when the LED wakes and back over 5 s after the camera leaves, so the chase reads in the golden-hour opener.
- **Floods** `#eef4ff` at 5.0 · lights; also on when `atm` cloud > 0.8 (the storm-light rule). The pitch glows
  `lights × 0.35 ×` grass. Light dome (P4, Tier 2) at night.

### 6.7 Crowd, wave, tifo, flares, cameras

Adopted: LANDMARKS §4.5–4.7. Cards on every row of the side tiers and the lower end tiers (never inside the slot);
lift `0.5 · max(0, cos(aPhi − uWavePhi))^8` m with the arms-up cell past 0.3 m; phone sparkle at night
(`hash(cell, floor(uTime·2)) > 0.97`, 3 %); the tifo on the south lower tier (an amber wing over a sun disc on ink,
**no lettering**; below the slot line); the LED board ring shows moving colour bands and the wing, never words; flares
from 8 emitters (P4's flares share their draw with the confetti; Tier 2).
TV blockers: stand cylinders r 70–84, y 37.8–101.6 minus the portal sectors; each portal pier r 20, y 52–70.

## 7. Landmarks (P3)

Every recipe is adopted from LANDMARKS §5–§9 with the changes in the last column, under the invented names of section
13 (the source docs keep the old ones). **Tier 1** builds LOD0 and LOD2 of the hero set at full recipe: La Caldera, the
four towers and Las Gemelas with the sky-bridge, the Glorieta's globe, the Columna's lid and column, the Diosa, the
Puerta, the Telégrafo, the Avenida's frontages and the Plaza del Cine, the Basílica, the beach, the canal walls and the
Puente. Everything else is built in Tier 1 as massing (body, roof, atlas façade: about a quarter of its recipe) and at
full recipe in Tier 2. Centres and sizes come from
`places.ts` (`LM`), which P1 fills from LANDMARKS §12 and LAYOUT §4. Triangles are main-pass LOD0 / LOD1 / LOD2 (±15 %).

| District | Contents (LANDMARKS section) | Tris | Changes made here |
|---|---|---|---|
| **D1 Torres** | Torre Lumbre (110, −1,640), Abanico (−115, −1,600), Celosía (125, −1,760), Gnomon (−120, −1,780), Las Gemelas (±52, −1,527) with the sky-bridge, tower plazas, the x 0 rail bridge dressing (§5, §6.2) | 12 k / 2 k / 1.3 k | Lumbre 230 m to the crown ring, mast and red light to 240; Celosía 182 and Gnomon 191 to their tips; Abanico 205; Gemelas 150, sky-bridge underside 42 m over the road (y 100.4): R1's flight and Ring A pass under it (the contract allows road + 16 or higher over a flight zone); `GEMELAS.z` −1,527; the shafts' inner faces (\|x\| 34) keep 24.4 m from the corridor edge along R1's flight zone (§11.4 asks 20); the grid now stands just north of Celosía and Gnomon, so the start's plazas, pennants and tribunas sit at z −1,800…−1,850; the rail bridges' four corner pylons (1.8 m square, 3 m tall; check r 0.9) stand at **14.7 m** from the road centre, their footprints 4.2 m beyond the corridor edge (LANDMARKS had 10 m) |
| **D3 Paseo** | Glorieta del Globo (16, −1,272) island 50 × 90 with the bronze globe, Plaza de la Columna (0, −550) with the lid and *La Navegante* on a 40 m column, the underpass mouths, the x −280 rail bridge dressing, the Alameda's pavilion and colonnade (620, −85) (§6) | 9 k / 2.5 k / 0.8 k | the lid's underside 6.9 m over the underpass road; the column stands on the lid; the x −280 bridge's pylons as D1's |
| **D4 Diosa** | Fuente de la Diosa (−48, 0) basin r 18 (bulls, wheat sheaf, 9 m), Palacio del Telégrafo (80, 80) 80 × 100 × 40 with the 70 m clock tower, Puerta del Poniente (0, 230) 40 × 10 × 20 with five openings and a sun disc, Edificio del Ave (−115, 88) (LANDMARKS' "Edificio Fénix") with the phoenix at 45 m (§7) | 13.5 k / 3.5 k / 1 k | basin rim 0.6 m stone over the 43.3 water; the clock faces carry tick marks, no numerals; renamed: a real Madrid building is known by the old name |
| **D5 Avenida de las Luces** (LANDMARKS' "Gran Vía") | both frontages x −130 to −790 at 14.5 m from the centre, 30–55 m tall, corners at x ≈ −200, −330, −450, −560, −690, −790 (GV1–GV6), the Plaza del Cine (−450, 18) with 3 screens (16 × 9, 12 × 20 portrait, a curved 24 × 6 m band) showing atlas C's four GP pattern panels (colour fields and the wing; static in Tier 1, cycling every 4 s with a scroll and wipe in Tier 2; no video, words, brands or film titles), the Plaza de los Jinetes (−800, −10) (LANDMARKS' "Plaza de España") with the riders and pool, Torre de la Plaza (−760, −175) 140 m, Torre de los Arcos (−880, −165) 115 m (LANDMARKS' "Edificio Mirador", the name of a real Madrid building), Templo de Poniente (−950, −220) with its pool (§8) | 25 k / 7 k / 2 k | Aplique wall lamps are part of the façade kit (section 8.2); the façade line (ground to 5 m up) ≥ 4 m from the corridor edge at every sample of both routes (4.2 m at the Plaza del Cine kink, Paseo s 2,408–2,468); the Apliques, 7 m up, may overhang it by their 0.6 m bracket; neon is shapes only (section 10.5) |
| **D6 Cuesta** | Jardines de la Cuesta (−1,110, 60) 380 × 380, R2's mirador dressing, Palacio del Ocaso (−980, 450) 140 × 140, Basílica de San Telmo (−1,000, 610) with its 72 m dome (§9.1–9.3) | 13 k / 3.5 k / 1.2 k | the mirador is a timber deck **beside** the road (≥ 4 m outside the corridor); the contract's 16 m `planks` kicker replaces the "22 m ramp kit"; nothing of the mirador inside the corridor |
| **D7 Río** | Playa de los Surtidores (−1,372, 655) 94 × 410 with 60 parasols and 80 loungers, Puente de las Nueve Lunas (z 900, x −1,261.5 to −1,541.5, deck y ≈ 17) with 18 globe lamps, Pasarela de la Cinta (z 200, x −1,443 to −1,507: 64 m, both ends on the banks outside the canal walls, deck y 10), the canal walls and the LED rail, the teleférico's stations, pylons and cables (−1,050, −430) to (−2,150, −660) (§9.4–9.8) | 12.3 k / 4 k / 1.5 k | the land arch over the run-off spans **30 m** clear (pier faces ±15 from x −1,433, rise 8 m, radius 18.06: 6.59 m over the road edge), neighbours 27 m, the rest 28 m, piers 3.5 m; the bridge's ends follow from that: x −1,261.5 to −1,541.5 (LANDMARKS' −1,265 to −1,545 moved 3.5 m east so the land arch sits on the road); the jets are P4's effects (`art/fx.ts`) and never solid; parasols ≥ 4 m from the corridor edge; **no iron railing** on the canal's east wall from the River Bend to the run-off's end (z 375–1,173): the promenade's edge stays open (H1), its coping flush with the road and marked by the LED rail; the railing stays elsewhere |

### 7.9 Check entries for the landmarks (P1's `checks.ts`; all check-only)

| Kind | At | r, h | Flags |
|---|---|---|---|
| `tower` ×4 | Lumbre, Abanico, Celosía, Gnomon centres | 31/240, 27/205, 28/182, 30/191 | |
| `gemelas` ×2 | (±52, `GEMELAS.z`) | 26, 150 | r 26 circumscribes the 36 m shaft; Madrid's §11.4 test measures the faces |
| `gemelas-bridge` | (0, `GEMELAS.z`), y 58.4 | — | `arch: { half: 52, clear: 42, post: 26 }` |
| `globo` | (16, −1,272) | 8, 24 | |
| `columna-lid` ×3 | (0, −590), (0, −550), (0, −510), y 41.8 | height 48.2 | `arch: { half: 17, clear: 6.9, post: 1.5 }` (the column rides on the middle one) |
| `diosa` | (−48, 0) | 18, 9 | `water: true` |
| `telegrafo`, `puerta`, `ave` | (80, 80), (0, 230), (−115, 88) | 64/70, 21/20, 34/45 | |
| `jinetes-monument`, `torre-plaza`, `arcos`, `templo` | (−800, −10), (−760, −175), (−880, −165), (−950, −220) | 12/22, 25/140, 36/115, 25/10 | |
| `ocaso`, `basilica` | (−980, 450), (−1,000, 610) | 99/48, 65/72 | |
| `puente-pier` ×6 | z 900; x −1,291.25, −1,322.75, −1,354.25, −1,385.75, −1,480.25, −1,511.75 (pier centres; the land arch's two piers are its posts) | 6 (the 12 m deck depth), to the deck (y 17) | `water: true` at −1,480.25 (in the canal) |
| `puente-arch` | (−1,433, 900), y 7.0, rot 0 (spans along x) | — | `arch: { half: 16.75, clear: 6.59, post: 1.75 }`: posts on the pier centres (x −1,416.25 and −1,449.75), 5.0 m beyond the wall line |
| `pasarela-end` ×2 | (−1,443, 200), (−1,507, 200) | 3, 10 | |
| `teleferico-station` ×2 | (−1,050, −430), (−2,150, −660) | 10, 15 | 380 m from any road |
| `teleferico-pylon` ×4 | at t 0.2, 0.45, 0.65, 0.85 along the line: (−1,270, −476), (−1,545, −533.5), (−1,765, −579.5), (−1,985, −625.5) | 3, 50 (30–50 m tall) | even spacing would put one in the canal (t 0.36–0.40) |
| `alameda-pavilion` | its centre (LANDMARKS §6.4) | per recipe | |

The instanced fabric, frontages, beach dressing and furniture not listed here are checked by the packages' own tests with
check-world's formulas (section 15).

## 8. Fabric, furniture, crowds and movers (P4; movers are Tier 2)

### 8.1 Buildings

Adopted: LANDMARKS §10.1–10.3. One geometry for every building (unit body, 0.6 m cornice, three roof variants collapsed
per instance, about 40 tris), about 3,000 instances in all, one instanced draw per 800 m tile; block shells (about 20
tris) merged per 2 km sector beyond LOD0 (beyond 228 m on Low); families: Ensanche perimeter blocks, old city, 1950s–70s slabs, offices,
rail sheds; corner turrets on 5 % of Ensanche corners; buildings within 120 m of a landmark stop at 26 m. **Rules
(tested):** footprints ≥ 4 m from both routes' corridor edges, ≥ 28.6 m (plan) from both gate lines (the contract's
glide band, 8.6 + 20), ≥ 20 m from both routes' ramp flight zones when over 10 m, never on water or inside a
landmark's footprint. Night windows: ATMOSPHERE §9.3's table.

**Churches** (14, instanced, LANDMARKS §10.3): nave 14 × 30 × 16 with a tile roof, bell tower 8 × 8 × 30, chapitel to
about 48 m; 300–600 m apart in the old city and the Ensanche; `church` fixed props (r 10, h 48) so check-world holds them
to the tall-prop rule; drawn by `buildProps`. The road passes beside churches, never through them, and nothing on them
can be hit or broken (BUILD-BRIEF §4).

### 8.2 Street lamps (forms from ATMOSPHERE §9.1, instancing from LANDMARKS §11)

| Kind | Form | Where | Light |
|---|---|---|---|
| `lamp-villa` (Farol Villa) | 5.5 m cast-iron post, three 0.9 m lanterns, `#1c1c1c` | plazas: 8 on the Diosa's island at r 28 from (−48, 0), 10 on its outer pavement at r 64; tower plazas every 24 m on their edges; the Plaza de los Jinetes' walks; 6 at r 20 round the globe; the promenade's beach side every 20 m, s 3,570–4,452 (at 14.2 m, not ATMOSPHERE's 14) | `#ffc070`, 4.0 |
| `lamp-baculo` (Báculo Paseo) | 9 m pole, `#2e3b33`, 0.6 m bracket toward the road | the avenue stretches and the Ronda, every 30 m each side, staggered 15 m | `#ffc070`, 4.0 |
| `lamp-baliza` (Baliza Río) | 0.9 m granite bollard, glowing cap | between the promenade's lanterns, 10 m out of step, at 14.2 m (ATMOSPHERE's 13 m broke the 4 m rule) | `#f2f4ff`, 2.2 |

- **Placement rule (replaces LANDMARKS' "1.2 m outside the corridor edge"):** every post and bollard stands at **the
  local corridor edge + 4.6 m** from the centre line (14.2 m on a straight 14 m road), so the Báculo's 0.6 m bracket
  keeps 4.0 m; never within 12.6 m of a glide line, never within 14.2 m of the other route's centre line where the
  routes do not share the road. Pool centres follow the route's `lampZones`.
- One instanced mesh with three variants; the heads, caps and beacons are P4's night billboards. The Aplique wall
  brackets (`#ffc890`, 3.5) belong to D5's façades; the LED rail (`#f2f4ff`, 2.2) to D7's canal coping.

### 8.3 Small furniture

Adopted: LANDMARKS §11, with **no lettering anywhere** (BUILD-BRIEF §4). Benches, bollards, bins, planters (one
instanced mesh, about 600, 24 tris); kiosks (green iron with striped awnings and colour-coded panels: a news kiosk in
ink and cream, an ice-cream kiosk in pastel stripes), 2 per plaza; 6 metro entrances (an iron balustrade and canopy
with a plain train-front pictogram on a teal disc: no word, no rhombus); 8 bus shelters with colour-block posters;
plain GP pennants (ink, amber, cream, with the wing) at the tower plazas, Plaza de la Columna, the start and the
finish; tribunas (30 × 8 × 6 m scaffold stands) at the start ((±24, −1,826), beside the grid) and the finish beach
(−1,405, 815). All ≥ 4 m from both routes' corridor edges (fixed props where exact, wants otherwise).

### 8.4 Visible crowds (12 groups, 480 figures, one `M_CROWD` instanced draw, cheering bounce)

LAYOUT §4 and LANDMARKS §11 list 10 groups (410 figures) but both claim 12 and 480; the two missing groups go where
GAMEPLAY §4's sound spots already are:

| Group | At | Figures |
|---|---|---|
| start, both sides of the grid | (±24, −1,826) | 40 each |
| R1, Las Gemelas' podium steps | (−26, −1,545) | 30 |
| gate, north plaza west of the kicker / south plaza at the landing | (−29, −1,025) / (−29, −778) | 50 each |
| the beach jets (R3's group; R3 is cut) | (−1,405, 600) | 30 |
| finish, the beach | (−1,405, 815) | 60 |
| the Puente's north parapet | x −1,453 to −1,413, z 894, y 17 (on the deck, 10 m over the run-off) | 30 |
| circuit start/finish, both pavements | (−262, −990) and (−298, −990) | 40 each |
| **added:** the Diosa's island | (−25.4, 22.6): a band r 29–32 from (−48, 0), inside the arc | 35 |
| **added:** the Plaza de los Jinetes' north edge | (−800, −70), inside the turn round its corner | 35 |

Crowds are P4's `CityArt.extras` (instanced cards), not `FixedProp`s; P4's test holds every figure ≥ 4 m from both
routes' corridor edges except the Puente's deck group. The arms-up swap is Tier 2. The north and south plaza groups take the arms-up cell while
the stadium is "live" (section 6.6). Low: groups beyond 150 m drop.

### 8.5 Movers (Tier 2; Medium and up; none on Low)

- **The train:** 4 cars, 100 m, cream with a `#22c3b4` band, 25 m/s along the cutting (z −1,470) from the far east to a
  portal at x −1,250, looping; 1.2 k tris, 1 draw + 1 shadow. With E15: keyed to race time so it passes under the x 0
  bridge as the leader crosses it after R1 (about race time 11 s on the new route; take it from the AI trace); without
  E15: on the world clock with a 90 s loop.
- **Teleférico cabins:** 20 cabins (60 tris each, 1 draw) on the 1,124 m line at 5 m/s, generic, no livery.

## 9. Nature (P4)

Adopted: ATMOSPHERE §3 (kinds, zones, costs) and §8.1–8.4 (birds, fluff, spray, motes), with these settled:
- **Five kinds** (`kinds ≤ 6`): `plane` (340 / 64 tris, 9.4 m, r 4.0, `#577a31`, sway 0.9), `poplar` (296 / 44, 18 m,
  r 3.1, crown `#7c9066`, trunk `#d2d2c6`, sway 1.25), `grove` (320 / 40, 7.1 m, r 10.8, sway 0.5), `pine` and `cypress`
  (copies of the retired coast's shapes: 472 / 50, r 4.6; 192 / 90, r 0.95). Shapes from `atmo/trees2.ts`.
- **`pick(biome, x, z, h, slope, r)`** implements ATMOSPHERE §3.2's zones (2,576 trees on both routes: avenue rows,
  Alameda belts and groves, the Plaza de los Jinetes, the Jardines' cypress 65 % / pine 35 %, poplar rows at x −1,508
  and x −1,452 north of z 300, beach pines at x −1,330, the pine walk, the Monte de las Encinas groves) and its no-tree
  zones.
- **Road distance in `pick`:** the built `pick` gets none, so `trees.ts` keeps its own: a polyline of both routes'
  control points (`ROUTES`), densified to ≤ 10 m (within about 1 m of the splines) in a 50 m spatial hash. With it
  `pick` refuses any point within **14 m of either route's centre line** (the framework only keeps trees off the
  loaded route), finds the row windows below, and tells the near band (6.5 m cells: under 150 m from the nearer
  route) from the far (14 m cells) to turn ATMOSPHERE's N into `p = cellArea / N`. A far cell judged near (it lies
  near the other route) comes out sparser; accepted.
- **Rows:** with E11, exact rows (avenue planes at 18.5 m every 10 m, the sides staggered 5 m; poplars every 11 m at x
  −1,508 and x −1,452; beach pines every 12 m at x −1,330) with `keep` 0 on even items and 0.5 on odd ones
  (ATMOSPHERE's 0.99 would drop them on Medium): Low keeps every other row tree, Medium and up keep all. Without E11,
  `pick` returns `plane` at p 0.8 where the distance is 18.1–20.1 m in `avenue` (ATMOSPHERE's 17.5–19.5 m, moved out
  of the scatter's own 4.5 m cull), and `poplar` (or the beach's `pine`) at p 0.8 within 5 m of x −1,508 and x −1,452
  (x −1,330): loose lines.
- **Cost on Medium:** 8 calls median, 26 at p95, 34 at most (the Cuesta); 24 k / 51 k / 57 k tris. Low 3 / 14 / 20, High
  11 / 34 / 43, Ultra 14 / 43 / 51. Tree shadows ≤ 15 casters on Low, ≤ 28 otherwise.
- **Ponds** (`art/ponds.ts`): the two water bodies of section 4.4 as `Water` meshes on their outlines (1 call each,
  culled off screen).
- **Life** (`art/life.ts`, Tier 2): birds A (swifts, bats) and B (pigeons, storks), 1 call each: swifts 24 / 48 / 72 / 96, bats
  0 / 8 / 16 / 24, pigeons 40 / 80 / 120 / 150, storks 0 / 2 / 4 / 4 (Low / Medium / High / Ultra); fluff 0 / 150 / 300 /
  400; calima motes 0 / 150 / 250 / 350 (Calima only).

## 10. Sky, weather, light and sound (P1's data, P4's art)

### 10.1 Keys and sun

`sky.ts` exports ATMOSPHERE §5.1's `SKY` tints **verbatim** (12 keys at h 0, 4.6, 5.6, 6.4, 8.5, 12.5, 16.2, 17.9,
18.9, 19.6, 20.6, 24), as `CitySky = { fogScale: 1, keys }`. `lamp: '#ffc070'` and `alpenglow: '#ffb4a0'` move out of the
object literal (the built `CitySky` has no such fields) into `MADRID_LAMP` and `MADRID_ALPENGLOW` until E6. Base cloud
0.2 unless an event sets it. The sun follows `sunDirection(hour, yaw)`: with yaw −0.60 it stands 8.3° up at bearing 227
at R2 (18.47 h), dead ahead down the Cuesta, and reaches the horizon at 19.1 h; night events use yaw −1.80, which hangs
the moon at bearing 190 over La Caldera.

### 10.2 The Sierra (E3)

```ts
backdrop: { kind: 'ridge', x: -3000, z: -12500, height: 2000, radius: 14000, profile: 1.5, snowline: 0.74,
  segments: [[48, 16], [96, 24], [128, 32]] },   // ATMOSPHERE §5.4's shape; haze, lighting, alpenglow as Takane's
```

It spans bearings 299–34 from the centre, 12.9–19 km out (ahead on 20 % of the sprint and 48 % of the circuit).

### 10.3 The horizon ring with the skyline strip (one call; merges ATMOSPHERE §5.4's ring and LANDMARKS §10.4's strip)

- An open ring of 128 quads (256 tris), radius `0.94 · far`, centred on the camera's x and z, drawn after the sky and the
  backdrop (`renderOrder −8`), depth test on, depth write off, no scene fog.
- Each top vertex sits at `camY + R · tan(crest + 2.5°)`; the bottom at −3°. Crest table (bearing from north,
  clockwise): 34 → 150°: 1.2 → 2.2°; 150 → 240°: 0.4 → 1.0° with a 1.6° hill at 200°; 240 → 299°: 1.5 → 3°; 299 → 34°: 2.5°.
- Its texture is the **skyline strip** (4096 × 256, 2048 × 128 on Low), painted at load: land opaque below the crest;
  above it, alpha-tested silhouettes of chapiteles, two or three domes, generic slab towers and the eastern hills (south
  and east), the Monte de las Encinas' tree line (west), nothing in the north. No real modern tower. **Tier 1 paints the
  land only; the silhouettes are Tier 2.**
- Colour mixes with the fog colour in its direction: `mix(fogDir, #8a8070, 0.25)` by day, `mix(fogDir, #4a3e5e, 0.35)` at
  dusk, `mix(fogDir, #141428, 0.35)` at night.
- **Without E3** the ring carries the Sierra: crest 5.5–9° from bearing 299 to 34 with snow on its top quarter.

### 10.4 Weather keys (exported by `sky.ts`, used by P1's events)

```ts
const k = (t: number, wet: number, rain: number, cloud: number, fog: number, dust = 0) => ({ t, wet, rain, cloud, fog, dust });
export const GOLDEN_DUST = [k(0, 0, 0, 0.25, 0, 0.10), k(1, 0, 0, 0.3, 0.05, 0.12)];
export const CALIMA = [k(0, 0, 0, 0.15, 0, 0.6), k(1, 0, 0, 0.2, 0.05, 0.8)];          // without E4: fog 0.3 at both keys
export const TORMENTA = [k(0, 0, 0, 0.55, 0.02), k(0.12, 0.05, 0.3, 0.8, 0.06), k(0.17, 0.15, 0.6, 0.9, 0.10),
  k(0.30, 0.50, 1.0, 0.95, 0.18), k(0.62, 0.70, 0.7, 0.9, 0.14), k(0.70, 0.65, 0.2, 0.75, 0.08),
  k(0.78, 0.55, 0, 0.5, 0.05), k(1, 0.40, 0, 0.35, 0.03)];
export const SUNSET_DUST = [k(0, 0, 0, 0.35, 0, 0.2), k(1, 0, 0, 0.4, 0.1, 0.2)];
export const BALDEO = [k(0, 0.3, 0, 0.2, 0.05), k(1, 0.25, 0, 0.2, 0.1)];
```

Until E4 lands, `k` omits `dust` (TypeScript refuses unknown fields). With E4 and E5: the calima blend (ATMOSPHERE §7.1),
the storm colours (§7.2: zenith `#3c4452`, horizon `#7a7a78`, away `#5e6670`, fog `#646a70`, cloud `#8c9096`, cloudShade
`#2c3038`, tint `#d6dce4`) and lightning (only while rain > 0.3 and cloud > 0.6; every 9–16 s from a per-race seed;
two flickers; never closer than 8 s; **never within ±2 s of the player's launch or landing**; none with a "reduce
flashing" setting).

### 10.5 Night lighting

Adopted: ATMOSPHERE §9 (no real-time point lights; bloom threshold 0.82; every emissive × `lights`). Windows (§9.3:
homes and offices by hour), neon (§9.4: magenta `#ff3ea5`, cyan `#2de2e6`, amber `#ffb347`, warm white `#fff1d8`, red
`#ff4a3a`, green `#3dff8a`, violet `#a46bff`, emissive 3.2; **shapes only, no letters**: arrows, stars, waves, fans,
frames and chase borders, bold and varied, so the Avenida still reads as a neon street), towers (§9.5: aviation `#ff2a1a` at
0.67 Hz; Lumbre `#ffb35a` 2.4; Gemelas cyan `#33e1ff` 3.0; Celosía `#e8eeff`; Gnomon `#fff1d8`; Abanico amber → rose), La
Caldera (§9.6: floods `#eef4ff` 5.0, ribbon `#22d3c5` 3.0), the Puente's 18 globes `#e6ecff` 3.0, monument uplights
(§9.8). The landmark terms live in P2's materials (window and neon classes); the instanced lights in P4's billboards.

### 10.6 Effects (`art/fx.ts`, one draw each)

| Effect | Spec | Low / Medium / High / Ultra |
|---|---|---|
| Jets (all fountains, merged) | about 155 tapered tubes (6 sides, 4 rings, 48 tris), about 7.5 k tris: the curtain of 40 nozzles at x −1,417, z 561–681, height `11 + 3·sin(0.35i − 2.2t)`; Diosa 8 arcs + a 4 m plume; beach fields 3 × 7 × 4 at 1.5–3 m (ATMOSPHERE; LANDMARKS' 2–6 m dropped); the Plaza de los Jinetes' 6 low jets, 1.5 m; the Glorieta's 12 low jets in its r 14 basin and the Columna's 4 small fountains (LANDMARKS §6.2, §6.3; Medium up); unlit `#eaf6ff`, alpha 0.55; visual only, never solid | frozen / animated / animated / animated |
| Spray with the rainbow (ATMOSPHERE §4.3; Tier 2) | Points on the curtain and the Diosa | off / 400 / 800 / 1,000 |
| Flares and confetti (one draw, while live; Tier 2) | amber and teal smoke from 8 emitters; GP confetti | off / 120 + 150 / 120 + 300 / 160 + 400 |
| Night billboards | about 550 glow quads: lamp heads, bollard caps, aviation beacons, the Puente's globes; hidden by day | 1 call |
| La Caldera's light dome (Tier 2) | 300 × 120 m, `#c8d8ff`, 0.12, night only | 1 call |

### 10.7 Sound

Built API: `audio: { place: () => 'city', beds: () => ({ coast: 0.05, forest: 0.3 }) }` (no stream named `city` exists,
so only the two synthesized beds play: the river lapping low and the wind between towers). With E7: ATMOSPHERE §10's
per-stretch places and procedural beds and events, minus the busker. Audio starts only after the first click; tests run
muted.

## 11. Events, career, radio and cameras (P1; targets P5)

### 11.1 The Copa del Ocaso (`madrid-cup`)

`{ id: 'madrid-cup', name: 'Copa del Ocaso', classes: ['A', 'B', 'C', 'D'], unlock: <set by the tour owner>, events:
[the five ids], bonus: 15000, blurb: 'Five races in Madrid, from a dusty golden hour to a floodlit night in the
cauldron.' }`. Madrid is late in the tour, so the contract's race-4+ rules apply (eff 0.935, `style'` skill +0.05,
`airWill` 1, fair, no band); `pace` is not set. Non-race events need Gold; only P1 advances. Every event has
`classes: ['A', 'B', 'C', 'D']` (all classes, as Japan's `ALL`).

| # | id | Name | Type | Route | Laps | Sweep | Weather | sunYaw | baseCloud | Rivals | Reward |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `madrid-hora-dorada` | Hora Dorada | sprint | madrid-paseo | 1 | 17.9 → 18.7 | `GOLDEN_DUST` | −0.60 | 0.25 | mags, dario, nyx, rook, pia | 3,000 |
| 2 | `madrid-calima` | Calima | drift | madrid-anillo | 2 | 16.6 → 17.4 | `CALIMA` | −0.60 | 0.15 | none | 3,500 |
| 3 | `madrid-tormenta` | Tormenta de Mayo | sprint | madrid-paseo | 1 | 17.6 → 18.3 | `TORMENTA` | −0.60 | 0.35 (this file's choice: ATMOSPHERE's storm) | celeste, pia, mags, nyx, dario | 4,500 |
| 4 | `madrid-ultimo-sol` | Último Sol | sunset | madrid-paseo | 1 | 18.45 → 18.90, `deadline: 18.90` | `SUNSET_DUST` | −0.60 | 0.35 | none | 6,000 |
| 5 | `madrid-noche-caldera` | Noche de La Caldera | circuit | madrid-anillo | 3 | 20.8 → 21.8 | `BALDEO` | −1.80 | 0.2 | nyx, mags, celeste, dario, rook | 12,000 |

- **Targets:** races `[0, 0, 0, pilot ms]` from `scripts/time-events.ts`, as Japan's; Calima from the career's drift
  calibration, with Gold reachable **without** the gate (the Ronda is the richest zone); Último Sol `[1.25, 1.125, 1.04,
  0.97] × P`, P the pilot's time with gate and ramps on the final build (the 88.0 s measured on the old 3.9 km route
  no longer applies: the sprint grew 150 m and lost R3; re-time it, and keep `deadline` 18.90). If playtests find Gold
  too hard without the gate, Gold becomes 1.07 P for this event only.
- **Time trials** (`tt-madrid-paseo`, `tt-madrid-anillo`) take the first event's sweep (17.9 → 18.7, yaw −0.60), as the
  contract does, so the sun stays down the Cuesta.
- **Blurbs** (one or two sentences each, plain): Hora Dorada "Golden hour on the Gran Paseo. Fly under the twin
  towers, fly the stadium, then race the low sun down to the river beach."; Calima "Saharan dust and a copper sun. Two
  laps of the stadium circuit, three drift zones a lap: the Ronda pays best."; Tormenta de Mayo "A May storm breaks
  over the stadium. Neon on the wet Avenida de las Luces, then the cloud parts over the river."; Último Sol "The sun is setting onto the hills across the
  river. Reach the beach before it's gone."; Noche de La Caldera "Three laps under the floodlights, through the
  cauldron every lap. The streets have just been hosed."
- The UI falls back to "Ultimo Sol" if its font lacks "Ú".

### 11.2 Radio (`radio.ts`, Japan's format, speaker `tess`)

| Scope key | Line |
|---|---|
| `start_madrid-hora-dorada` | "Golden hour in Madrid. Fly under the twin towers, then the stadium: the gate's in the right lane before the Ronda." |
| `start_madrid-calima` | "Dust from the south and a copper sun. Three drift zones a lap, and the Ronda pays best." |
| `start_madrid-tormenta` | "Storm coming over the Sierra. It'll be pouring by the stadium and drying out by the river." |
| `start_madrid-ultimo-sol` | "The sun's on the hills across the river. When it's gone, so is the run. Go." |
| `start_madrid-noche-caldera` | "Three laps under the floodlights. The streets have just been hosed, so mind the paint." |
| `gateAhead_madrid-paseo`, `gateAhead_madrid-anillo` | "The gate's in the right lane before the Ronda. Fast and straight, and the stadium's yours." |
| `gateRefused_madrid-paseo`, `gateRefused_madrid-anillo` | "The gate stayed shut. Square up in the right lane and carry more speed." |
| `glideClean_madrid-paseo` | "In one end and out the other. They'll be singing about that." |
| `glideClean_madrid-anillo` | "Over the pitch again. The whole stand stood up." |
| `glideRough_madrid-paseo` | "Heavy landing, and the underpass is coming. Settle it first." |
| `glideRough_madrid-anillo` | "Heavy landing. Settle it before the Coso hairpin." |
| `rampAhead_madrid-anillo` | "Bridge ahead. Keep it flat, fly the cutting." |
| `finalLap_madrid-anillo` | "Last lap. One more time through the cauldron." |
| `win_madrid-ultimo-sol` | "Home before the sun touched the hills. Look at that sky." |
| `win_madrid-noche-caldera` | "First under the floodlights! Listen to that stadium." |
| `lead_madrid` | "You're leading. Long avenues here, so watch your mirrors." |
| `lostLead_madrid` | "They got you. Plenty of city left." |
| `respawn_madrid` | "Reset. Breathe. The stadium isn't going anywhere." |
| `passed_mags_madrid` (mags) | "Nice city. Enjoy the view of my exhaust." |
| `passed_nyx_madrid` (nyx) | "Bright lights, and I'm ahead of all of them." |
| `passed_dario_madrid` (dario) | "Ciao! Madrid looks better from the front." |
| `passed_celeste_madrid` (celeste) | "Patience. Even the sun takes its time here." |

Keys follow the contract (B11) and `tests/radio.test.ts`: a known key plus `_` and an event, route or city id (or
`sunset`). So:
- The contract renames `wingFull` to `boostFull` and the gate needs no charge: Madrid has no `wingFull_*` groups, and
  `gateAhead_<route>` (called 250 m before the gate) carries the gate's line.
- `rampAhead_madrid-paseo` is dropped: it repeated the plain `rampAhead` line, which plays 150 m before R1 (race m 84).
- GAMEPLAY's `rampAhead_madrid-r1` and `sunset_madrid` are not keys the radio knows. The first becomes
  `rampAhead_madrid-anillo` (the circuit's only ramp is the bridge); the second goes, its sense carried by
  `start_madrid-ultimo-sol` and `win_madrid-ultimo-sol`.

No lines for Rook or Pia (contract). Ids `<who>_md_<short>_<n>` (Japan's pattern), unique.

### 11.3 Cameras, title, photo spots

- **Title** (E9): `{ side: 1, lookUp: 1.4 }`: ahead of the car on the west, looking back north-north-east at the towers
  with the Sierra behind, the golden sun lighting the nose.
- **Set pieces:** section 5.4. The promenade gets one beach-side TV band.
- **Photo spots and the trailer list:** GAMEPLAY §6 (12 spots) and §5.4 (7 shots) adopted as reference for the store
  materials; no code.

## 12. Budget and cuts

### 12.1 Medium worst views (GAMEPLAY §9, the integrated estimate)

| View (camera) | Draws | Triangles |
|---|---|---|
| Grid looking south, 6 cars | ≈ 160 | 300–360 k |
| La Caldera flight at Ring B, flares | ≈ 157 | 320–380 k |
| Avenida de las Luces, night, wet (s 2,450) | ≈ 146 | 280–330 k |
| Cuesta brow at R2, train and cabins | ≈ 166 | 300–370 k |
| Promenade finish, jets | ≈ 156 | 290–350 k |

These are Tier 2's numbers (three LODs, every effect). Tier 1 shows LOD0 out to the LOD1 distance: add 30–50 k
triangles to each view, and take off the movers, flares, confetti, spray and fluff (about 6 calls).

"Common" in every view: terrain ≈ 38, road + barriers + gantries ≈ 15, six cars ≈ 36, sky + backdrop + ring 3, water
1–3. Madrid's own: landmarks 18–24 (main + shadow), trees 14–34, atmosphere 3–5, gameplay 1–3, shadow casters ≤ 11.

### 12.2 Acceptance per preset (measured with `renderer.info` at the five views)

| Preset | Framework cap | Madrid's pass mark (draws / triangles) | What changes |
|---|---|---|---|
| Low | 160 | ≤ 140 / ≤ 320 k | atlas A 1024²; LOD0 within 228 m; crowd cards beyond 150 m and half the stadium rows drop; neon static; jets frozen; no train, cabins, flares, confetti, spray, fluff, motes, arms-up swap or phone sparkle; birds 24 + 40; trees p95 14; ring strip 2048 × 128 |
| Medium | 200 | ≤ 175 / ≤ 470 k | as section 12.1 (the brief's cap: about 200 calls and 625 k triangles) |
| High | 240 | ≤ 215 / ≤ 650 k | SSAO; trees 34–43; LOD0 to 510 m; spray 800; confetti 300 |
| Ultra | 290 | ≤ 250 / ≤ 800 k | 4096 shadow map; trees 43–51; LOD0 to 660 m; flares 160, confetti 400 |

Also: Madrid's load (`extras` + `buildProps` + scenery placement) ≤ 1.5 s per route in headless Chromium on Medium,
and Drive → racing < 15 s; JS growth for Madrid ≤ 250 kB minified; GPU textures ≤ 40 MB (A 21 + C 5 + D 5 + strip 5.3).

### 12.3 If a view goes over

Cut in this order and re-measure after each: fluff (−1), the Low/Medium skyline strip resolution (memory only), Medium's
scenery distance −10 % (about −3), spray (−1), crowd cards beyond 250 m on Medium, LOD0 distance −15 % on Medium.

### 12.4 Cut from the source documents

| Cut | Why |
|---|---|
| Mist banks (ATMOSPHERE §7.3) | never visible in the five events (no dawn event; the storm has stopped raining when the player reaches the valley) |
| Heat shimmer pass | a full-screen pass for a faint effect |
| The optional dawn sprint and the Anillo summer storm | five events are the cup; the storm sprint covers rain |
| The busker, the street-cleaning truck, churros steam, the sky rainbow in the storm's clearing | polish with no budget line; the spray rainbow stays |
| Ring C (`{ at: 3735 }`) | it sat on R3's flight and went with it (15.6 can bring both back) |
| R3, Salto de las Fuentes (and its dressing and set piece) | the brief asks for 1–2 ramps a route (3 at most), and its lip sat 2 m from the contract's last legal spot (250 m before the finish), so any later change to the run-off or the finish broke it; 15.6 can bring it back at s 3,800 |
| Words on kiosks, metro mouths, neon, posters, the tifo and the LED boards | BUILD-BRIEF §4: no lettering (section 13) |
| Stadium video screens | LANDMARKS removed them; Plaza del Cine's three screens cycling the GP panels stay |
| `CityWater` deep colour and roughness, the `streaks`, `stagger`, `road` tint and shared `ring` requests | polish; Madrid draws its own ring |
| LAYOUT's `minSpeed` per ramp, its lip/land ramp coordinates and "22 m ramp kit", `startWing: 0.5` | the contract's ramp form replaces them |

## 13. Originality

Adopted: LANDMARKS §13 and §4.8, ATMOSPHERE's fictional lamp names, LAYOUT §7, with the brief's two rules on top.
- **Every name is invented** (BUILD-BRIEF §4), on screen and in files and ids. Renamed from the source docs, which keep
  the old names (read them through this list): Gran Vía → **Avenida de las Luces** (D5, `art/avenida.ts`); Plaza de
  España → **Plaza de los Jinetes** (`jinetes-monument`); Casa de Campo → **Monte de las Encinas**; Paseo de las
  Acacias → **Paseo de los Tilos**; Edificio Mirador (a real building's name) → **Torre de los Arcos** (`arcos`);
  Edificio Fénix (a real building's name) → **Edificio del Ave** (`ave`). Madrid itself is the tour's city name.
- **No lettering** on any sign, screen, banner, kiosk, poster, pennant, board or tifo: colours, shapes, patterns and
  the game's wing only (a test spies on `fillText` and `strokeText`).
- **La Caldera:** no club name, crest, mascot, kit stripes or club colours; crowds in terracotta, ochre, teal, copper,
  ink and a little cream; no red-and-white or blue-and-white pairs; pitch lines GP cream. Not either real Madrid stadium
  (no horizontal lamellae box, no undulating translucent roof).
- **Towers:** original forms, nothing leans; the skyline strip shows no real modern tower.
- **Avenida de las Luces:** generic period styles; neon shapes only; no real theatre, cinema, shop or drink sign, and
  no bottle-and-hat or other sign a real brand is known for.
- **Monuments:** our goddess with bulls and wheat; *La Navegante*; a sun disc on the Puerta; riders in our own
  composition; a phoenix in our own pose with no rider or lettering.
- **Signs and liveries:** metro mouths with a plain pictogram (no word, no rhombus); the train cream and teal; the
  cable car without livery; only plain GP pennants fly; `brands: []`; the only mark is the game's wing.
- **Never used:** a black bull silhouette (a drinks brand's trademark), a bear-and-tree statue (the city's emblem), club
  colour pairs (red-and-white, blue-and-white) or an all-white stand, either real stadium's skin or roof.
- No real car makes, no other game's assets, nothing downloaded.

## 14. Conflicts resolved

| # | Conflict | Resolution |
|---|---|---|
| 1 | La Caldera's portals and slot centred on x 4.2 → 5.0 (LANDMARKS) vs the engine's real glide line, x −1.74 → 5.20 | re-centred: north −0.5, south 4.0, ±20.6 m, slot ±13.5 m round `CALDERA_LINE` (6.1–6.2) |
| 2 | Ring B hand-placed at (4.6, 65.0, −899.7), r 5.5 (LAYOUT, LANDMARKS) vs `{ gate: 0, t: 0.5 }` | the contract's: (1.7, 61.4, −898.8) (65.1 with E1), r 4.5 |
| 3 | Ramps as lip/land coordinates, 22 m kit, `minSpeed`, R1 flight 120 (LAYOUT) | the contract's form (`RampSite`): R1 270/80, R2 2,980/90 on the new Paseo; circuit R1 1,040/80; R3 cut (row 59) |
| 4 | Ramp styles: GAMEPLAY R2 `plate`, R3 `planks` vs LANDMARKS' dressing (R2 timber mirador, R3 sand concrete with teal chevrons) | R1 `stone`, R2 `planks`: the style matches the dressing |
| 5 | Ring C (LAYOUT, GAMEPLAY option) | dropped |
| 6 | `startWing: 0.5` (LAYOUT) | removed (the contract starts at 0) |
| 7 | River Bend parapet to 3,515, open edge from 3,530 (LAYOUT) | parapet to 3,710, open edge 3,710–4,092 on the new Paseo (H1), and only with E2 |
| 8 | Sunset sweep 18.6 → 19.4 (LAYOUT, ATMOSPHERE) | 18.45 → 18.90 with `deadline` 18.90: the sun sets onto the 3.08° ridge from the finish |
| 9 | Events: LAYOUT §6's list with a time attack | GAMEPLAY's five; time trials use the opener's sweep |
| 10 | Night `sunYaw` −0.60 (LAYOUT) | −1.80 for the night event (moon over La Caldera); −0.60 elsewhere |
| 11 | The canal: a ribbon and no sea plane (LAYOUT), a `river` water body with `line`/`half` (ATMOSPHERE) | `seaLevel: 0`: the engine's own water plane shows only in the canal (4.4); no engine change |
| 12 | Water `calm` (old: 1 = a mirror) | ripple normal scales: Diosa 0.25, Alameda 0.06; `CityWater` 0.22 / 0.08 |
| 13 | Diosa basin at 43.5 on flat land (LAYOUT) | 43.3 in a hollow to 42.4 (ATMOSPHERE) |
| 14 | Lamps 1.2 m outside the corridor (LANDMARKS) vs rule (a) | posts at the corridor edge + 4.6 m, so the 0.6 m bracket keeps 4 m (8.2) |
| 15 | Lamp types: LANDMARKS' three vs ATMOSPHERE's four | ATMOSPHERE's forms and colours, LANDMARKS' single instanced mesh; the Aplique is part of D5 |
| 16 | The Puente's lamps: 18 moons (LANDMARKS) vs "nine globes" (ATMOSPHERE §4.1) | 18 globes `#e6ecff` 3.0 |
| 17 | Horizon: LANDMARKS' skyline strip vs ATMOSPHERE's low ring | one ring carrying the strip texture: 1 call (10.3) |
| 18 | The Sierra's arc 300–60° (LANDMARKS) vs 299–34° (ATMOSPHERE, measured) | 299–34° |
| 19 | Teal `#22c3b4` (LANDMARKS) vs LED `#22d3c5` (ATMOSPHERE) | both, by role: paint vs emitted light |
| 20 | LED chase multiplied by `lights` (dark by day) vs "the LED wakes" at golden hour (GAMEPLAY) | a day floor while woken (6.6) |
| 21 | Window lighting: LANDMARKS §10.1 vs ATMOSPHERE §9.3 | ATMOSPHERE's table |
| 22 | La Caldera as one prop with `underGlide` (LANDMARKS §12) vs check-world's tall-prop rule (28.6 m from the line with the contract) | split check entries: 2 arches, 22 wall circles, 2 slot items, plus P2's vertex test (6.4–6.5) |
| 23 | Landmarks in `props.fixed` vs drawn by merged districts | check-only kinds: `buildProps` skips `CHECK_KINDS` |
| 24 | The Columna's 40 m column stands over the underpass road (fails the generic rule) | it rides on the lid's arch entry |
| 25 | Rail-bridge pylons 10 m from the road centre, "2.5 m beyond the wall" (LANDMARKS) vs rule (a) | centres 14.7 m out, footprints 4.2 m beyond the corridor edge |
| 26 | The old bridge's land arch 28 m (LAYOUT) vs rule (c)'s 6.5 m; LANDMARKS' arch spans and its ends (x −1,265 to −1,545) don't add up with the land arch on the road | 30 m clear, 6.59 m over the road edge (LANDMARKS); pier faces ±15 m, centres ±16.75 m (the arch entry's posts); the bridge's ends at x −1,261.5 and −1,541.5 (7.9) |
| 27 | Overhead spans ≥ 5.5 m (LAYOUT) | the framework's 6.5 m over roads, 4 m over flights |
| 28 | Las Gemelas' sky-bridge inside R1's ±40 m overhead window | the contract's §11.4 allows it at road + 16 or higher; it is at road + 42, and R1 now flies under it |
| 29 | Trees "3 calls, 60 k" (LAYOUT) | ATMOSPHERE's measured 8 / 26 / 34 calls on Medium |
| 30 | "Horizon band 1 call" (LAYOUT) | backdrop 1 + ring 1 |
| 31 | The gate camera as a fixed camera (LAYOUT) | a `glide` set piece at s 708 with `at` (E9) |
| 32 | `CitySky.lamp`/`alpenglow` in the sky literal (ATMOSPHERE) | separate constants until E6 |
| 33 | `backdrop.segments [48, 96]` and `haze` (ATMOSPHERE) | the framework's per-preset triples; haze as Takane's |
| 34 | Per-stretch audio `place(routeId, s)` (ATMOSPHERE) vs the built per-route API | `place: () => 'city'`, beds { coast 0.05, forest 0.3 }; E7 for the rest |
| 35 | `championship` (design) vs the built `championships: []` | an array of one |
| 36 | The R1 sound crowd vs visual crowds | the contract's `crowds` are sound; P4's groups are visual |
| 37 | The checkpoint at s 2,916 inside R2's flight | gone: on the new Paseo no checkpoint falls inside a ramp's flight |
| 38 | Tests in one file (framework) vs a per-package folder (the first draft) | the one file `tests/cities/madrid.test.ts` (BUILD-BRIEF §3), one `describe` per package |
| 39 | Torre heights 180 / 190 (LAYOUT) vs 182 / 191 (LANDMARKS) | LANDMARKS' (to the tips) |
| 40 | Sprint 3.9 km and 12.4 % vs the recipe's 3.7 km and 10 % | grades fixed (≤ 9.5 %: 130 m underpass ramps, pinned Cuesta heights); the sprint is now 4.06 km (row 58), accepted and pinned in P1's test |
| 41 | The timed train needs race time; extras only get the world clock | E15; else a 90 s world-clock loop |
| 42 | Tribunas, kiosks and crowds near corridors | all ≥ 4 m from both routes' corridor edges (fixed where exact) |
| 43 | Floods `#fff4d6` (LANDMARKS) vs `#eef4ff` (ATMOSPHERE §9.6) | `#eef4ff` (3.1, 6.6) |
| 44 | The Pasarela at x −1,455 to −1,505 (LANDMARKS) puts its east end in the canal (walls at −1,446 and −1,494) | x −1,443 to −1,507, 64 m, both ends on the banks |
| 45 | Crowds: 10 groups and 410 figures listed, "12 groups, 480 figures" claimed (LAYOUT, LANDMARKS) | 12: the two missing at the Diosa's island and the Plaza de los Jinetes, 35 each, where GAMEPLAY's sound spots are (8.4) |
| 46 | Beach jets 2–6 m (LANDMARKS) vs 1.5–3 m (ATMOSPHERE) | ATMOSPHERE's |
| 47 | Jets as particles (LANDMARKS) vs tapered tubes (ATMOSPHERE) | tubes in one draw, with the Glorieta's 12 and the Columna's 4 merged in (10.6) |
| 48 | LOD switching by a district's centre (LANDMARKS §3) | by its bounding box: D5 is 660 m long (3.4) |
| 49 | Báculo poles at 14.2 m, Farol Villa at 14 m and Baliza bollards at 13 m from the centre line (ATMOSPHERE) | every post and bollard at the corridor edge + 4.6 m: 14.2 m on a straight road (8.2) |
| 50 | Radio: `wingFull_*`, `rampAhead_madrid-r1` and `sunset_madrid` (GAMEPLAY and the first draft) vs the keys the radio knows | `gateAhead_<route>`, `rampAhead_madrid-anillo`, `win_madrid-ultimo-sol` (11.2) |
| 51 | GAMEPLAY's "no dives inside the bowl; dives from t ≥ 0.85" vs the revised contract's dives from t 0.35 | the contract's: the 10.4 m slot keeps a diving car ≥ 4.4 m clear, and the 3 m ground floor holds it at the south portal (6.1, 6.4) |
| 52 | Plaza del Cine "4 static screen panels" (the first draft) vs three screens cycling four GP panels (LANDMARKS §8.2) | LANDMARKS' (7) |
| 53 | Teleférico pylons, evenly spaced, would put one in the canal | at t 0.2, 0.45, 0.65 and 0.85 along the line (7.9) |
| 54 | Row trees: `keep` 0.99 on odd items, "kept whole from Medium up" (ATMOSPHERE), drops them at Medium's density 0.75 | `keep` 0.5 on odd items (9) |
| 55 | ATMOSPHERE's `pick(…, roadDist, rnd)` vs the built `pick(biome, x, z, h, slope, r)`; its avenue window 17.5–19.5 m vs the scatter's own cull (≥ 18.1 m for a plane) | `trees.ts` keeps a polyline of both routes; the window is 18.1–20.1 m (9) |
| 56 | Tormenta's `baseCloud` (GAMEPLAY gives none) | 0.35, ATMOSPHERE's storm value (11.1) |
| 57 | An iron railing on the canal walls' full length (LANDMARKS §9.7) vs the promenade's open edge, 3.4 m past the shoulder (LAYOUT, GAMEPLAY H1) | no railing on the east wall at z 375–1,173; the LED rail flush in the coping marks the edge (7) |
| 58 | The first race's ramp at race m 150: on the contract's minimum with no margin (its only legal spots were 150–166), its hint played on the grid | the Paseo starts 150 m further north; R1 at race m 234, 9.3 m/s spare on rule 4 (5.1, 5.3, 5.5) |
| 59 | Three ramps on the Paseo vs the brief's 1–2 (3 at most), R3's lip 2 m from the contract's last legal spot | R3 cut (12.4); 15.6 has a checked spot to bring it back |
| 60 | Grades of 12.4 % and (after row 58) 11.5 % vs the brief's 10 % | underpass ramps 130 m; five Cuesta heights pinned (4.1, 5.1) |
| 61 | Clearances 8.6 / 24.6 m (before the contract) vs the contract's 12.6 / 28.6 m and §11.4 | the contract's everywhere (2.2, 6.4, 6.5, 8.1, 8.2) |
| 62 | `CALDERA_LINE.apex` 12 by default vs `WingGateDef` having no `minApex` | 8.3 by default, 12 once E1 lands; P2's rule 4 asks 2 m over the plaza, not 3 (6.1, 6.4) |
| 63 | Words on kiosks, metro mouths, neon, posters, screens and the tifo vs the brief's "no lettering" | shapes, colours and the wing (13) |
| 64 | Real names (Gran Vía, Plaza de España, Casa de Campo, Paseo de las Acacias, Edificio Mirador, Edificio Fénix) vs "every name is invented" | renamed (13) |
| 65 | Eight packages, 9.25 agent-days, vs about 2 | five packages of Tier 1 work, the rest Tier 2 (15) |

## 15. Build packages

Five packages, about **2 agent-days of Tier 1 work** in all (the first draft's eight packages came to 9.25). Tier 1 is
what Madrid needs for the brief's milestones: M1 drivable (P1), M2 the look (P2–P4), M3 finished (P5). Tier 2 (15.6) is
polish, started only once M3 passes.

**Every package:** its own git worktree and branch from Madrid's branch (`git worktree add ../wt-<pkg> -b
work/madrid-<pkg>`, then link `node_modules`, as BUILD-BRIEF §5 shows); files only from its row; its own `describe`
block in `tests/cities/madrid.test.ts`; `npm run typecheck` and `npx vitest run` green before handing back. Browser
checks: `npm run build`, then `node scripts/measure.mjs --dist dist --out <dir> --plan <plan.json>` (plan entries
`{ name, quality, event, hour?, at: 'race', s?, lat?, cam?: { pos, look, fov } }`; read the top of the script), which
runs muted headless Chromium with the brief's flags; URL pattern `?test&quality=medium&maxdt=0.5&event=<id>`. **At most
2 agents per workflow and 2 browsers at once** across the city. Stop every server you start. Screenshots and plans stay
in scratch folders, except the up to 8 JPEGs the brief asks for in `docs/cities/madrid/shots/` (quality 80, ≤ 300 kB,
overwritten at each milestone); nothing goes in `public/`.

| Package | Milestone | Tier 1 effort | Runs alongside |
|---|---|---|---|
| P1 Ground, routes and events | M1 | 0.35 day | none (its first commit unblocks the rest) |
| P2 Look core and La Caldera | M2 | 0.45 day | P3, P4 |
| P3 Landmarks | M2 | 0.6 day | P2, P4 |
| P4 Fabric, nature, crowds and light | M2 | 0.45 day | P2, P3 |
| P5 Assembly, budget and finish | M3 | 0.25 day | none |
| **Total** | | **about 2.1 agent-days** | |

### P1 Ground, routes and events (pure; M1)

- **Files:** `places.ts`, `land.ts`, `routes.ts`, `checks.ts`, `events.ts`, `radio.ts`, `sky.ts` (every table,
  verbatim), `audio.ts`, `index.ts`, `kit.ts` (skeleton), skeletons of `furniture.ts` and `trees.ts`, a stub `art.ts`
  (an empty `CityArt`, so the art registry line compiles; P2 replaces it), the two appended registry lines,
  `tests/cities/madrid.test.ts` with its five blocks.
- **Exposes** what section 2.1 lists for its files: the `places.ts` constants (`MADRID`, `CALDERA`, `CALDERA_LINE`
  with `lineAt(z)`, `GEMELAS`, `LM`, `PROMENADE`, `RAIL`, `UNDERPASS`), `land`, `ROUTES` and `ROUTE_ORDER`, the
  check-only props with `CHECK_KINDS` and `CHECK_SIZES`, `SKY` with the lamp, alpenglow and weather keys, the cup, events
  and radio lines, and the `CityAudio`. Their names are frozen by the first commit.
- **First commit within 1 hour:** every pure file with its exports, `places.ts` complete, the five events and the cup
  registered, stubs returning empty data. P2–P4 branch from it.
- **Acceptance:** M1 (`?test&quality=medium&maxdt=0.5&autopilot=1&event=madrid-hora-dorada` reaches racing and the
  autopilot finishes); section 4.2's heights; the water rule for both ponds and the canal (level above the land at the
  centre, at or below just outside; land < 0 only between the canal walls); section 5.5's numbers; both gate lines
  within ±0.5 m (plan) and ±0.3 m (height) of `CALDERA_LINE` for z −990…−810; `validateRamps` and `validateRings` pass
  for both routes, and `tests/contract.test.ts` with them; the first race's lip 150–600 race m in (it is at 234); no
  grade over 10 %; no checkpoint inside a ramp's [lip − 6, landing + 6]; section 2.2's §11.4 checks for every check entry; `npm run check:world` passes; section 11's
  events exactly (ids start `madrid-`, races 5 rivals, solo events 0, all classes); every radio group a known key plus a
  Madrid scope (the rule of `tests/radio.test.ts`); `cityKeys(SKY.keys)` reproduces ATMOSPHERE §5.1's table at all 12
  hours (to 1e-6), and the sun stands 8.3° ± 0.2° up at bearing 227° ± 1° at 18.47 h with yaw −0.60;
  `tests/cities.test.ts` passes; `new Track(...)` for each route < 300 ms in Node.

### P2 Look core and La Caldera (M2)

- **Files:** `art.ts`, `art/atlas.ts`, `art/materials.ts`, `art/core.ts`, `art/caldera.ts`, stubs for every other art
  module (section 3.4).
- **Exposes:** the section 3.4 API (frozen in its **first commit, within 1 hour of P1's**), `MADRID_U`, `M_CITY`,
  `M_GLOW`, `M_CROWD` and their instanced twins (section 3.2), named atlas cells for P3 and P4, `caldera()`.
- **Tier 1:** atlases A, C and D; the three materials; La Caldera at LOD0 and LOD2 (port `lm/caldera.ts`, `CALV`
  variant D) with section 6.2's portals and slot, its crowd cards with the wave on `uTime`, the tifo, and the LED day
  floor and floods driven by the camera (section 6.6 without E15).
- **Acceptance:** section 6.4's six rules at both LODs against both routes' real gate lines (built with `Track` from
  `routes.ts`), at `CALDERA_LINE.apex` 8.3 and again at 12; triangles within ±10 % of section 6.3; D2 = 3 main draws +
  1 shadow; atlas A paint ≤ 150 ms, C and D after the first frame; no painter calls `fillText` or `strokeText` (a test
  spies on the 2D context); screenshots at Medium from the crane (60, 140, −1,090), the west roof (−60, 105, −900) and
  the centre spot (0, 39, −900) at 18.2 h and 21.0 h, plus one on Low.

### P3 Landmarks (M2)

- **Files:** `art/towers.ts` (D1), `art/civic.ts` (D3, D4), `art/avenida.ts` (D5), `art/rio.ts` (D6, D7).
- **Exposes:** `towers()`, `civic()`, `avenida()`, `rio()`, each a `DistrictDef[]`.
- **Tier 1:** section 7's hero set at full recipe and the rest as massing, all at LOD0 and LOD2 (port `lm/towers.ts`
  and `lm/helpers.ts`); the Plaza del Cine's screens static; the teleférico's stations, pylons and cables (its cabins
  are Tier 2).
- **Acceptance:** section 7's rows and heights; triangles within ±15 % of section 7 (massing: about a quarter); every
  vertex that is not part of an arch entry, not on the terrain (within 0.3 m of `land.height`: kerbs, lawns, paving) and
  not under the road (the rail bridges' fascias, ≥ 0.5 m below the deck) keeps ≥ 4 m from both routes' corridor edges
  (plan), and when over 10 m keeps ≥ 28.6 m from both gate lines and ≥ 20 m from both routes' flight zones; the
  sky-bridge's underside 42 m over the road; the lid's underside ≥ 6.9 m over the road; the land arch 6.59 m over the
  road edge; the Avenida's façade line ≥ 4 m from both corridor edges at every road sample; parasols and the mirador
  ≥ 4 m from the corridor; the Puente's piers, the Pasarela's ends (on the banks) and the teleférico's pylons (off the
  canal) where section 7.9 puts them, `water: true` only in the canal; screenshots at Medium: the grid looking south at
  17.9 h, R1's flight under the sky-bridge (s 322), the Glorieta from (16, 60, −1,262), the Diosa from (−30, 46, 10),
  the Avenida at s 2,450 at 21.0 h wet, the Cuesta brow at R2 at 18.47 h, the finish from the canal (−1,460, 1, 650).

### P4 Fabric, nature, crowds and light (M2)

- **Files:** `furniture.ts` and `trees.ts` (pure), `art/blocks.ts`, `art/props.ts`, `art/trees.ts`, `art/ponds.ts`,
  `art/horizon.ts`, `art/fx.ts`. `art/movers.ts` and `art/life.ts` stay P2's empty stubs until Tier 2.
- **Exposes:** `FURNITURE_SIZES`, `furnitureFixed(track)`, `furnitureWants(track)`, `fabric(track, ctx)`,
  `buildProps(items, shadows)` (skips `CHECK_KINDS`), the `SceneryKit`, `madridTree(kind, lod)`, `madridColour(kind, t, out)`,
  `ponds(track, ctx)`, `horizon(track, ctx)`, `fx(track, ctx)`.
- **Tier 1:** about 3,000 buildings and 14 churches; lamps, bollards, furniture, kiosks, metro mouths, shelters,
  pennants and tribunas; the 12 crowd groups; the 5 tree kinds with `pick` (port `atmo/trees2.ts`); the two ponds; the
  horizon ring (land only; it carries the Sierra without E3); the jets; the night billboards.
- **Acceptance:** building footprints ≥ 4 m from both corridors, ≥ 28.6 m from both gate lines, not on water, not in a
  landmark's footprint, ≤ 26 m within 120 m of a landmark; every lamp post and bollard on section 8.2's rule (test every
  one); 12 crowd groups and 480 figures ≥ 4 m from both corridor edges except the Puente's deck group; `pick` never
  grows within 14 m of either route's centre line (a sweep over a 4 m grid near both routes); tree counts per zone
  within ±10 % of ATMOSPHERE §3.2's at density 1 (2,576 in all; the four row zones' 711 trees exempt without E11); tree
  draws on Medium ≤ 26 at p95 and ≤ 34 at most along both routes (a sweep with the engine's cell logic, as
  `atmo/scatter6.ts` did); the ring 256 tris and 1 call, its colours per section 10.3; jets in no collision list; draws
  per LANDMARKS §3.3 and section 10.6; `check:world` passes with the furniture; screenshots: the Gran Paseo south at
  230 km/h (s 1,750), the old city from the Cuesta, the jets at 18.3 h, the Sierra on the ring from the circuit's Paseo
  de los Tilos northbound at 17.9 h, the night Avenida.

### P5 Assembly, budget and finish (M3)

- **Who:** the Madrid session itself, on `claude/city-madrid` once P1–P4 are merged.
- **Files:** `index.ts` and `kit.ts` (finished), `events.ts` (medal targets), `radio.ts` (fixes),
  `docs/cities/madrid/CHANGELOG-ENTRY.md`, `docs/cities/madrid/ENGINE-CHANGES.md` (only if Tier 2 adds any).
- **Acceptance:** section 12.2's pass marks at the five views × four presets (Medium never over the brief's 200 calls
  and 625 k triangles); medal targets from `scripts/time-events.ts`; Último Sol's `deadline === sweep.to`, and at 18.90
  with yaw −0.60 the sun's centre within 0.3° of the ridge seen from the finish (−1,433, 8.2, 813) along its bearing
  (terrain from `land`, out to 4 km); `node scripts/playtest.mjs --quick` passes on all five events; headless 6-car runs
  over 10 seeds: water respawns < 0.2 a race, impacts over 3 m/s from R1's landing to the Glorieta (s 350–520) ≤ 1 on
  average (else R1 `flight: 50`), airtime at the underpass exit crest (s 1,606) ≤ 0.3 s (else soften it in `routes.ts`),
  at least one rival flies La Caldera when the player doesn't (after E13); Drive → racing < 15 s; `npm run build`
  passes its 40 MB / 150 MB checks; screenshots at the grid, R1's flight, mid-glide in La Caldera and the finish, plus
  each event's opening frame, looked at and checked against this file (BUILD-BRIEF §5 step 4).

### 15.6 Tier 2 (only after M3 passes; in this order; about 2 more agent-days)

1. E1 (`minApex: 12`: Ring B 27 m over the pitch), with P2's rules re-run at apex 12: 0.1 day.
2. R3 back, if the owner wants a jump past the beach's jets (the brief allows a third ramp):
   `{ s: 3800, kind: 'kicker', flight: 90, style: 'plate' }` with Ring C `{ s: 3845 }` passes `validateRamps` and
   `validateRings` (`critic/r3.ts`; 292 m before the finish, 42 m inside the last legal spot). Add it only if P5's runs
   show R1's and R2's landings clean, then re-run the 10-seed impacts and water respawns for s 3,890–4,092 (with E2 the
   canal edge beside the landing is open): 0.05 day.
3. LOD1 for every district: 0.3 day.
4. The full recipes where Tier 1 built massing: 0.4 day.
5. La Caldera's live staging (the LED chase on the leader, flares and confetti, arms-up cards, phone sparkle), the Cine
   screens cycling, the light dome: 0.3 day.
6. Movers: the train and the teleférico's cabins: 0.2 day.
7. Life (birds, fluff, calima motes) and the spray with its rainbow: 0.2 day.
8. The skyline strip's silhouettes: 0.1 day.
9. The other engine requests, in section 2.3's order and under its rules.

Re-measure section 12.2 after each item. Stop where the budget or the calendar runs out (city content is due 12
December).

## 16. Integration order

0. **Base:** the lead's branch `claude/cool-knuth-tk6bhd` (the framework, Japan, the gameplay contract and the measuring
   script). Run `npm ci`, then check that `npm run typecheck`, `npx vitest run` and `npm run check:world` pass before
   changing anything (BUILD-BRIEF §5). Madrid's branch is `claude/city-madrid`: push it at every milestone, merge the
   lead's branch at the start of each one (`git fetch origin claude/cool-knuth-tk6bhd && git merge --no-edit
   FETCH_HEAD`; never rebase or force-push), and report to the lead at M1, M2 and M3 (BUILD-BRIEF §7).
1. **P1's first commit** (≤ 1 h): every pure file, the registry lines, `places.ts` complete, the events registered. The
   game loads `?event=madrid-hora-dorada` on bare terrain and roads. P1 then finishes M1.
2. **P2's API commit** (≤ 1 h after): materials, atlas skeleton, `core.ts`, stubs for every art module.
3. **In parallel**, two workflows of at most two agents: P2 with P3, and P4 with what is left of P1. At most two browsers
   at once: P2 and P3 take their screenshots first, P4 after.
4. **Merge order:** P1 → P2 → P4 → P3, then P5 on the merged branch. P4 goes before P3 so the landmarks' screenshots
   show the final sky and ring. After each merge: `npm run typecheck`, `npx vitest run`, `npm run check:world`.
5. **M3 (P5):** build, playtests, budget, targets, screenshots and review; push. Then Tier 2 in its order, one item at a
   time, each with its test and a screenshot.

## 17. Critic's notes (7 December 2026)

**How this was checked.** Against the framework and contract code (read only), `handoff/BUILD-BRIEF.md` (the version of
7 December, 23:30: the first race's kicker 150–600 m in, 1–2 ramps a route and 3 at most, 0–4 rings) and the gameplay
contract's §11. Both routes were rebuilt with the engine's own `Track`, `validateRamps`, `validateRings`, `rampSpots`
and `rampFlightZones` in a scratch harness (`critic/` in this folder): `final.ts` prints every number of section 5,
`rule4.ts` and `r1new.ts` R1's spot, `r1alt.ts` its alternatives, `oldspots.ts` the first draft's kicker spots,
`cuesta2.ts` the Cuesta's heights, `crest.ts` the underpass crests, `hump.ts` the road where R1 lands, `r3.ts` the
optional R3, `where.ts` the world position of the road-s values this file names. `critic/src` is a scratch copy of the
engine with the contract merged and `critic/node_modules` a link to the repository's: copy neither into `docs/`; in the
repository, point the scripts' imports at `src/`.

**What changed**
1. **R1 moved.** The first draft's ramp sat at race m 150: on the contract's minimum with no margin (its only legal
   spots were race m 150–166), so the `rampAhead` hint (150 m before the first ramp) would have played on the grid, and
   the sky-bridge stood over the kicker rather than the flight. The Paseo now starts 150 m further north (three points
   prepended) and R1's lip is at race m 234 (s 270, z −1,580): the pack flies under the sky-bridge 52 m after the lip,
   through Ring A, and lands just short of the rail bridge, 130 m before the Glorieta's drift zone. Rule 4 has 9.3 m/s
   spare (at s 294 it would have had 2.6). The other Paseo road-s values moved +150 with their world positions
   unchanged.
2. **R3 cut, with Ring C.** The brief asks for 1–2 ramps a route (3 at most), and R3's lip sat 2 m from the contract's
   last legal spot (250 m before the finish), so any later change to the run-off or the finish would break it. Its
   dressing and set piece went; its crowd stays on the beach. 15.6 has a checked spot to bring it back.
3. **No grade over 10 %**: the underpass ramps are 130 m (8.4 %, was 12.4 %), and five Cuesta heights are pinned
   (9.5 %; 11.5 % once the road had moved).
4. **Placements in the contract's real form** (`{ s, kind, flight, style }`, rings `{ s }` or `{ gate, t }`, crowds
   `{ s, side, size }`); the first draft's `at` field doesn't exist.
5. **The contract's clearances** everywhere: 12.6 m from glide lines (props, lamps, arch posts), 28.6 m for anything over
   10 m, road + 16 m for overhead items over ramp flight zones, and §11.4's 20 m between tall landmarks and flight zones.
   E12 was granted by the contract, so the Gemelas stay put.
6. **`CALDERA_LINE.apex` defaults to 8.3**, since `WingGateDef` has no `minApex` and E1 may never land. Ring B is at
   y 61.4. P2's rule 4 now asks 2 m over the plaza: at apex 8.3 the landing line crosses the south portal 3.2 m over it,
   so "3 m on every side" could never have passed.
7. **No lettering** (kiosks, metro, neon, posters, screens, LED boards, the tifo), and a test that fails on `fillText`.
8. **Invented names** for six real ones (section 13); `art/granvia.ts` became `art/avenida.ts`.
9. **One test file**, `tests/cities/madrid.test.ts`, one `describe` per package (the brief allows no folder).
10. **Effort:** the eight packages' 9.25 agent-days became about 2.1 in five, by moving polish to Tier 2 and building
    LOD0 and LOD2 only. The worst views gain 30–50 k triangles, still far under the cap.
11. **Smaller fixes:** the "3,000 per tile" wording (3,000 in all); `caldera-wall` is 22 circles, not about 30; Último
    Sol must be re-timed; R1's H3 fallback is `flight: 50` (at 48 m/s, 70 is clamped to the same 90 m flight as 80); the
    engine-request rules follow the brief (E13 and E14 would touch forbidden gameplay files); Madrid's registry lines
    append, so Japan's first event stays the game's; screenshots for the lead go in `docs/cities/madrid/shots/`.

**Checked and sound**
- **The signature moment:** a 222 m flight through both portals and over the pitch, 6.7 s in the air; the glide chase
  camera (10.4–15.3 m back, 3.35–4.2 m up) clears both lintels by 2–3 m; Ring B at mid-bowl.
- **Drivability:** the gate's lip profile is 19.2 m/s against `minSpeed` 24, but 33.6 m/s 40 m earlier: a player who
  stays fast in the right lane opens it, and the AI carries 33 m/s. Heading errors −15.8° and 18.2°. The underpass exit
  crest (radius 726 m) lifts off only at 84 m/s against a 73 m/s top speed. R1 lands on a gentle −0.9 % slope with 59 m
  before the profile asks for braking.
- **Budget:** LANDMARKS' totals include their blocks and furniture; 146–166 calls on Medium leaves room under 200.
- **Engine fit:** the audio with no stream (as Japan), drift and sunset events with no rivals (as `rivalsFor`), all
  classes (Japan's `ALL`).
- **Madrid reads as Madrid** and as no other city: zinc mansards and slate chapiteles, warm stone avenues, four towers
  before snowy mountains, a river beach with jets, a cable car and a copper football bowl.

**Open risks**
1. **The sprint is 4.06 km** (recipe 2.2–3.7; AI about 97 s). Accepted and pinned; shortening it needs a new start area.
2. **R1's landing** at about 48 m/s comes 130 m before the Glorieta's drift zone. P5's impact count decides; the fallback
   is `flight: 50` (69 m at 48 m/s).
3. **The brief wins on rules.** If it moves again (its ramp window and counts changed during this review), re-run
   `critic/final.ts`, `r1new.ts` and `oldspots.ts` against it before P1 pins section 5.
4. **The Gemelas' check circles** (r 26) are 16.4 m from the corridor along R1's flight zone; the real faces are 24.4 m.
   If check-world ever runs §11.4 on circles, move the towers to x ±56.
5. **Without E1** the flight crosses the bowl 24 m over the pitch, not 27: still a fly-through, a little less soaring.
6. **Rome's Volo del Colosseo** also flies past an oval arena. Madrid's must read as a modern football bowl from inside
   (striped pitch, crowd, floods, roofs), never stone arcades.
7. **Lettering-free neon** costs the Avenida some identity at night: its shapes must be bold, varied and many.
8. **Nothing here ran in a browser.** The route numbers come from the engine's `Track` in Node; the budget is an
   estimate until P5 measures it; the Tier 1 effort is a judgement.
