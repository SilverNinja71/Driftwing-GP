# Driftwing GP: the city framework and Japan (design)

> **This is the design the framework and Japan were built from (7 December 2026).** Where the code in `src/cities/` differs, the code wins. Paths to `docs/cities/japan/design/` hold the prototype and maps it mentions.

7 December 2026. Design only: nothing in the repository has changed. Worktree `/home/user/dw-wt/japan`, branch `feat/japan`.

**The prototype** is in `design/proto/` next to this file:
- `land.ts`: the Japan heights;
- `routes.ts`: the two routes;
- `check.ts`: builds the real `Track` from them, using `track.ts` copied from `src/world/` with only its land import changed.

All Japan route numbers below come from its last run (`design/v4/`). Run it again with:

```
cd /home/user/dw-wt/japan && npx tsx docs/cities/japan/design/proto/check.ts <out-dir>
```

**Maps.** Top-down, north up, at 1.5 m per pixel:
- `design/v4/map-japan-gates.png` and `design/v4/map-japan-lake.png`;
- the five coast routes for comparison: `design/v4/m-*.png`.

---

## 0. In one page

**A city** is one folder, `src/cities/<id>/`, holding everything that makes the place:
- its land: a height function plus biomes, water and ground colours;
- routes, built by the existing `Track` pipeline;
- sky tints, a water style and a far backdrop;
- a scenery kit (what grows where) and a prop kit (landmarks);
- the look of gates, barriers, gantries and road ends;
- events and one championship;
- radio lines, ambience, a postcard painter and credits.

The engine stays shared and learns to ask the route's city instead of importing the coast. That covers the road, terrain mesh, scenery instancing, shadows, sky, water, wing gates, race, AI, replays and photo mode. Cities 2–10 add a folder, a test file and one line in a registry.

**Japan is Lake Kagami.** It is an invented lake town, Hanamura, below the invented Akari Shrine. Mount Takane, a snow-capped volcano 2,200 m above the lake, stands 12.8 km due north, exactly on the shrine's axis. There are two routes:

| | Thousand Gates (sprint) | Mirror Lake (circuit) |
|---|---|---|
| Length | 2,952 m race, 3,018 m road | 2,767 m lap |
| Wing gate | over the sunken Koi Garden: 199 m span, 11.9 m apex | across Heron Inlet: 196 m span |
| Steepest | 9.5 % | 5.9 % |

**The signature moment, on the sprint:**
1. Climb through a curving tunnel of about 95 vermilion torii in low golden light.
2. Leave it under the great gate, with the volcano dead ahead (1.5° off the heading).
3. Launch off the shrine terrace and glide 199 m over the koi pond and its red bridge, 26 m up.
4. Land on the far rim, then plunge to the lake.
5. Race 590 m down a straight stone causeway at the mirrored mountain.

**The career is the Kagami Cup:**
1. Golden Gates (sprint, golden hour). This is the one Drive starts.
2. Mirror at Dawn (circuit, mist).
3. Plum Rain (sprint, rain that clears to reveal the mountain).
4. Diamond Takane (a race against the sun as it sets into the crater).
5. Thousand Lanterns (a night circuit with a shower).

Every race has five rivals.

**The coast goes in three moves:**
1. Wrap it as a city, with no visible change. This proves the refactor.
2. Build Japan beside it.
3. Delete the coast's folder and every reference, and bump the save layout.

---

## 1. The city framework

### 1.1 Rules

1. **One city's world in memory at a time.** `World` is already built per route and disposed on a route change. A city adds shared resources (backdrop, canvas textures, kit materials). They are cached by city id and kept while the next route is in the same city.
2. **Shared engine, city data.** A city adds data and small builders. It never forks a pipeline module. Anything a city needs from the engine arrives as a new optional field with a default that leaves other cities unchanged.
3. **Additive for cities 2–10.** A city session touches only:
   - `src/cities/<id>/**`;
   - `tests/cities/<id>.test.ts`;
   - one line in each registry: `src/cities/index.ts` and `src/cities/art.ts`.

   Engine changes go through the lead.
4. **Pure where possible.** Land, routes, events, radio, sky numbers and kit data import no three.js. That keeps Node scripts (`check-world`, `time-events`, `map`, `racesim`) and tests light. Meshes, canvas textures and the postcard painter live in `art.ts`, which only the browser world and mesh tests load.
5. **Ids carry the city.** Routes, events and the championship are prefixed `japan-`. Radio scopes end in `_japan`. City-only TV-camera bands and baked asset ids carry the same prefix.

### 1.2 Files

```
src/cities/
  types.ts            CityDef, Land, WaterBody, GroundStyle, CitySky, KeyTint, CityWater, BackdropDef,
                      CityKit, SceneryKit, PropKit, ArchStyle, ArchRun, RampSite, RingSite, SetPiece,
                      CityAudio, TitleShot (no three.js)
  index.ts            CITIES in tour order; merged ROUTES, ROUTE_ORDER, EVENTS, EVENT_BY_ID,
                      CHAMPIONSHIPS, RADIO; FIRST_EVENT (first city's); cityOf(routeOrEventId)
  art.ts              browser registry: city id -> its art module (static import now, import() later)
  japan/
    index.ts          the CityDef (data only)
    land.ts           heights, biomes, tree cover, waters, ground styles (from proto/land.ts)
    routes.ts         thousandGates(), mirrorLake() (from proto/routes.ts)
    events.ts         five events, the weather keys, the Kagami Cup
    radio.ts          Japan's lines
    sky.ts            palette tints, fog scale, water style, Mount Takane's numbers
    kit.ts            scenery kinds/radii/TV bands/placement, prop sizes/wants/fixed props, dress names
    art.ts            three.js and canvas: trees, torii, pagoda, hall, lanterns, townhouses, bridges,
                      gravel texture, koi, petals, mist banks, the postcard silhouette
src/world/
  routeKit.ts         inletDetour, profiled (moved from routes.ts), axisDetour (from the prototype)
  treeShapes.ts       shared shape helpers (cone tree, round crown, clump, rock) from scenery.ts
  waters.ts           ponds, tarns and rivers from land.waters (replaces river.ts)
  arches.ts           structures spanning the road (torii, lantern strings): instancing, bands, checks
src/render/
  backdrop.ts         a far landmark (volcano, skyline, ridge) drawn behind everything at its true bearing
tests/
  cities.test.ts      every city obeys the framework
  cities/japan.test.ts  Japan's numbers
```

During step 1 the coast lives in `src/cities/solmara/` (its `region.ts`, route builders, events, coast radio lines, kit data and stand-in art). Step 7 deletes that folder.

### 1.3 Types (sketch)

```ts
// src/cities/types.ts: pure, no three.js
export interface CityDef {
  id: string;                         // 'japan'
  name: string;                       // 'Japan' (tour screens)
  place: string;                      // 'Lake Kagami' (photo names, career headers)
  tagline: string;                    // title line under the logo
  land: Land;
  routes: Record<string, () => RouteDef>;
  routeOrder: string[];
  events: EventDef[];
  championship: Championship;         // one per city; Championship gains `bonus`
  firstEvent: string;
  radio: Record<string, RadioLine[]>;
  sky: CitySky;
  water: CityWater;
  backdrop?: BackdropDef;
  kit: CityKit;
  audio: CityAudio;
  title?: TitleShot;
  credits: [string, string][];
}

export interface Land {
  height(x: number, z: number): number;        // ground before roads carve it
  biome(x: number, z: number): string;         // city-defined ('village', 'garden', ...)
  trees(x: number, z: number): number;         // tree cover 0..1
  noise(x: number, z: number, f?: number): number; // shared smooth noise -1..1
  seaLevel: number | null;                     // the big water plane (null = dry city)
  waters: WaterBody[];                         // standing water above the plane
  waterAt(x: number, z: number): number | null;
  fine?(x0: number, z0: number, x1: number, z1: number): boolean; // chunks needing the fine mesh
  paint?(x: number, z: number, h: number, ny: number, out: { r: number; g: number; b: number }): boolean;
}                                              // paint: special ground the table can't express

export interface WaterBody {
  id: string; kind: 'pond' | 'tarn' | 'river'; level: number;
  ellipses?: { x: number; z: number; rx: number; rz: number }[]; // a pond may be several lobes
  line?: [number, number][]; half?: number;                      // a river
  colour: string; calm: number;                                  // calm 1 = mirror
}

export interface GroundStyle {
  base: string; alt: string; mix?: number; veg?: number;
  rock: string; beach?: { below: number; colour: string };
}

export interface KeyTint { h: number; [field: string]: number | string }  // any field of tod.ts Key

export interface CitySky {
  keys: KeyTint[]; fogScale?: number; lamp?: string;
  /** colours of the sky's own extras by time */
  alpenglow?: string;
}

export interface CityWater { colour: string; deep: string; wind: number; calm: number; roughness?: number }

export interface BackdropDef {
  kind: 'volcano' | 'skyline' | 'ridge';
  x: number; z: number; height: number; radius: number;
  profile?: number; crater?: number; snowline?: number;
  haze: [base: number, top: number]; segments: [low: number, high: number];
}

export interface CityKit {
  scenery: SceneryKit;
  props: PropKit;
  arches?: Record<string, ArchStyle>;
  barriers: Partial<Record<BarrierKind, { colour: string; cap?: string }>>;
  snowPoles?: boolean;
  gate: { dress: string };                     // name the art module knows
  gantry: { colours: [string, string] };
  roadEnd: { style: ClosureStyle; extras: ClosureExtra[]; colour?: string };
}

export interface SceneryKit {
  kinds: string[];                             // at most 6: each kind costs draw calls per cell
  radius: Record<string, number>;
  bands: Record<string, [r: number, y0: number, y1: number][]>; // TV-camera blockers
  ground: Record<string, GroundStyle>;         // biome -> ground colours
  pick(biome: string, x: number, z: number, slope: number, h: number, roadDist: number, rnd: number):
    { kind: string; scale: number; stretch: number; tint?: number } | null;
}

export interface PropKit {
  sizes: Record<string, { radius: number; height: number }>;
  fixed: PropFixed[];                          // landmarks at absolute places, built for every route
  wants(track: TrackLike): PropWant[];         // route-relative (the existing placeWant solver)
  brands?: Brand[];                            // billboards; Japan has none
}

export interface ArchStyle { span: number; clear: number; post: number; spacing: [number, number] }

export interface CityAudio {
  place(routeId: string, s: number): string;  // which ambience bed
  streams: string[];
  beds: { surf: number; wind: number };
}

export interface TitleShot { side?: 1 | -1; lookUp?: number }
```

`RouteDef` in `src/world/track.ts` gains:

```ts
city: string;                 // 'japan'
land: Land;                   // Track and every world builder read heights here
theme: string;                // a city tag ('shrine', 'lake'); no engine code switches on it any more
arches?: ArchRun[];           // { from, to, style, spacing?, clear? } in metres along the road
ramps?: RampSite[];           // { s, kind: 'crest' | 'kicker' }: free ramps for feat/gp-spectacle
rings?: RingSite[];           // { x, y, z, yaw }: glowing rings for feat/gp-spectacle
setPieces?: SetPiece[];       // { s, kind: 'tunnel' | 'crane' | 'glide' | 'low' }: replay director hints
closure?: { style: ClosureStyle; extras: ClosureExtra[] };
lampZones?: { from: number; to: number; spacing: number; side: 1 | -1 | 0 }[];
dressedSpans?: { from: number; to: number; dress: string }[]; // bridge spans the city dresses (no pillars)
```

### 1.4 Changes to existing files (the minimum)

| File | Change |
|---|---|
| `src/world/track.ts` | `Theme` becomes `string`. `RouteDef` gains the fields above. The four `naturalHeight` calls (lines 214, 365, 738, 828) become `this.land.height`. Nothing else. |
| `src/world/routes.ts` | Becomes `export { ROUTES, ROUTE_ORDER } from '../cities'`, so every importer keeps working. `inletDetour` and `profiled` move to `routeKit.ts`. The coast builders move to `cities/solmara/routes.ts`. |
| `src/world/region.ts` | Moves to `cities/solmara/land.ts` as a `Land`. Its shore tone and gorge stains become that land's `paint`. Deleted in step 7. |
| `src/world/terrainMesh.ts` | `colorFor` uses `land.paint` first, then `kit.scenery.ground[land.biome(x, z)]` for base, alt, rock and beach. The snow line is kept as a ground field. `inland` and `gorgeInRect` become `land.fine` and the ground table. |
| `src/world/sceneryLayout.ts` | `SceneryKind` becomes `string`, with radii from the kit. The "what grows here" block (lines ~190–257) becomes `kit.scenery.pick`. The water test becomes `land.waterAt`. The corridor, glide and clearance functions are unchanged, except an under-glide allowance (see 1.9 b). |
| `src/world/scenery.ts` | `kindGeometry(kind, lod)` comes from the city art. The shape helpers move to `treeShapes.ts`. Instancing, LOD, cells and shadow copies on layer 7 are unchanged. |
| `src/world/propsLayout.ts`, `props.ts` | `PropKind` becomes `string`. `PROP_SIZE`, `wants` and `fixed` come from the kit, and stand-in builders from the art. `BRANDS` becomes `kit.props.brands`. The solver (flat footprints, clearance, facing) and baked-model loading stay. |
| `src/world/roadMesh.ts` | Barrier colours come from `kit.barriers`, snow poles from `kit.snowPoles`, and the gate's look from the art (`gate.dress`). Pillars skip `dressedSpans`. Lamp pools follow `lampZones`; today there is one global `uLampSpacing`, which becomes a short uniform array (at most 4 zones). |
| `src/world/roadEnd.ts` | `STYLE[theme]` becomes `route.closure ?? kit.roadEnd`. |
| `src/world/gantry.ts` | Colours come from `kit.gantry`. The geometry and `CLEAR` stay. |
| `src/world/quays.ts` | Step 1 moves it into `cities/solmara/art.ts` as one of that city's art extras (only Porto Lume uses it). Step 7 deletes it with the coast. A waterfront city (Venice) can restore it from git history and feed it its own arcs. |
| `src/world/river.ts` | Becomes `waters.ts`: draws every `land.waters` body near the route. Ponds are ellipse lobes, river ribbons stay as today. |
| `src/render/tod.ts` | Export `Key`. `evaluate(atm, hour, w, sunYaw, baseCloud, keys = KEYS)`. Add `cityKeys(tints): Key[]`, merged once per city: a tint at a key's hour replaces fields, and a tint at a new hour inserts an interpolated key. Add `sunToward(dir): { hour, yaw }`, used by Diamond Takane (section 3). |
| `src/render/sky.ts` | `setBackdrop(mesh)` puts a copy in the env scene so water reflects it. The comments at lines 143–144 lose the coast names. |
| `src/render/water.ts` | `setStyle(cityWater)`. Normal scale moves between `calm` and `wind` with `cloud + rain`, so a still dawn mirrors the mountain. |
| `src/render/backdrop.ts` | New (2.9). |
| `src/game/world.ts` | Uses `cityOf(track.def.city)` and `cityArt(id)`. Applies the keys, water style, backdrop, waters, arches, fixed props and art extras (koi, petals, mist, gravel). `quays` and `river` fields go. `blockers()` gathers scenery, props, arches and landmarks for the TV planner. |
| `src/game/events.ts` | Keeps the types, `isRace` and `TYPE_LABEL`. `EVENTS`, `EVENT_BY_ID`, `CHAMPIONSHIPS` and `FIRST_EVENT` are re-exported from `src/cities`. |
| `src/game/career.ts` | `CHAMPION_BONUS` becomes `championship.bonus`. `RETIRED_EVENTS` and its loop in `unlockMedals` go in step 7. |
| `src/game/radio.ts` | Keeps only city-neutral lines. The scope becomes `[eventId, routeId, cityId]`; lookups try event, then route, then city, then plain. City lines merge in from `CITIES`. |
| `src/game/tvCams.ts` | `BANDS` comes from the loaded city's kit, passed to `buildBlockers`. The director honours `setPieces`. |
| `src/game/camera.ts` | `hero()` reads `city.title` (side, look-up). |
| `src/audio/audio.ts` | `place` becomes `string`. Streams come from `city.audio.streams` and synthesized beds from `city.audio.beds`. |
| `src/main.ts` | The audio place and beds (lines ~1518–1522, 1646–1649) come from the city. The photo place (line 973) becomes `${route.name}, ${city.place}`. The title tagline comes from the city. Route loading already rebuilds the world per route. |
| `src/ui/postcard.ts` | Becomes the shared sky, sea and weather painter. The silhouette comes from the city art (`postcard(g, routeId, w, h, hour, night)`). |
| `src/ui/title.ts`, `credits.ts` | The tagline and credits rows come from the cities. |
| `src/core/save.ts` | Step 7: `LAYOUT` 3. `normalize` drops event progress and ghosts whose ids no longer exist. |
| `scripts/check-world.ts` | Loops over `CITIES` and adds the rules in 1.9. |
| `scripts/map.ts`, `gate-trace.ts`, `sim.ts`, `racesim.ts` | Default ids move to Japan (step 7). |

### 1.5 Loading only the current city's world

- **Geometry and textures.** These are per route, as now. Switching to a route in another city disposes the previous city's cached resources too.
- **Code.**
  - A city's data modules are small; Japan's is estimated at 25–40 kB minified. Its art module is estimated at 30–60 kB.
  - Static imports now, so `loadRoute` stays synchronous and Drive stays fast.
  - When JavaScript passes about 1.5 MB, or one city's art about 150 kB, switch `src/cities/art.ts` to `import()` per city. Preload the first event's city during the title.
  - Career data stays static, because the career lists every city.
- **Baked files.**
  - Entries in `public/{art,audio,models,voice}/index.json` gain an optional `city`. All four are empty today.
  - `loadAssetIndexes(city)` fetches shared entries plus that city's.
  - `check-build.mjs` counts the first city's files toward the 40 MB first frame.
- **Memory.** One city's meshes and textures at a time. The env map, post effects and car pool are shared.

### 1.6 The title scene

The mechanism is unchanged: the title shows the Drive event's grid with `rig.hero()`. A city can override the side and the look-up through `title`.

For Japan, Golden Gates' grid is at the lakeside plaza, heading south down Lantern Street, at 17.6 h. The hero shot stands in front of the car and looks back north: the car, the lantern-hung street front, the lake and Mount Takane lit amber from the south-west.

The tagline becomes city-level ("Chase the sun from the shrine to the mountain"). The event name shows as now.

### 1.7 Replays

The recording format is unchanged: route and event ids, per-frame car states. Three things change:
- **Blockers.** The TV planner gets them from `World.blockers()`: scenery bands from the kit, fixed and route props, arch posts (one band per post, `y0` 0 to `y1` lintel), and landmark bands.
- **Set pieces.** The director gets `setPieces` and uses each one once per replay when the leader passes its `s`. Japan's are:
  - `tunnel`: at the great gate, looking back down the tunnel;
  - `crane`: over the precinct;
  - `glide`: a camera that follows the leader across the garden glide;
  - `low`: on the causeway at water level, with the mountain behind.
- **Tests.** `replay.test.ts` already loops over routes. Add a test that no TV camera spot falls inside an arch post or a landmark band.

### 1.8 Photo mode

- The place name becomes "Thousand Gates, Lake Kagami".
- The file name becomes `driftwing-gp_thousand-gates_<date>_<time>.png`. Fix the sample comment in `photoCam.ts:197`.
- The backdrop is drawn at `gl_Position.z = gl_Position.w`, so photo mode's bigger frame and any far plane show it unchanged.
- Retarget `photo.test.ts` from "Porto Lume" to "Mirror Lake".

### 1.9 check-world

It runs once for each city and each route. Fixed props are checked against every route of their city, because they exist whatever route is loaded.

a. **Unchanged rules:** prop and scenery clearance (4 m from the corridor; 4.6 + 4 m from any glide line), brute force against placement.

b. **Under a glide.** An item may stand inside the horizontal glide band only if its top is at least 10 m below the glide line at that point. Flag it `underGlide` in the kit. This is what lets the red bridge sit under the garden glide. Trees never get the exemption, so the garden keeps a clear flight lane.

c. **Arches.** Each post must:
   - stand behind a barrier;
   - be at least 2.5 m beyond the wall line;
   - be at least 8.6 m from any glide line.

   Each lintel's underside must be at least 6.5 m above the highest road point under it. If a glide or ramp flight passes under it, it must also be at least 4 m above that flight line.

d. **Water.** No tree, rock or land prop may stand where `land.waterAt` or the sea plane covers the ground. Props marked `ground: 'water'` (the floating torii, boats) are exempt.

e. **Landmarks over 10 m tall** keep 20 m horizontally from glide lines and ramp flights. The wing steers and dives now.

f. **Backdrop sight line** (a warning only). From each route's grid and finish, the upper half of the backdrop clears the terrain, using the ray test in `proto/check.ts`.

g. **Budget estimate** (a warning only). Count instances and triangles by kind per preset and report them against the city budget (2.11). The playtest gives the real numbers.

### 1.10 Tests

`tests/cities.test.ts` (the framework) loops over `CITIES` and checks:
- **Ids:** route, event and championship ids are prefixed with the city id, radio scopes end `_<id>` or `_<id>-…`, and nothing is duplicated across cities.
- **Routes:** every route builds a `Track`, and `land.height` is finite and deterministic on a grid.
- **Waters:** each body's level is above the land at its centre and at or below the land just outside it.
- **Events:**
  - every event's route is in its own city;
  - `from < to`, and weather keys ascend in `t` within 0..1;
  - races have 5 rivals, and sunset events have `deadline === sweep.to`;
  - the championship lists exactly the city's events, and `firstEvent` is a race.
- **Kits:** at most 6 scenery kinds, each with a radius and bands; every want and fixed prop has a size.
- **Sky:** tint hours are within 0..24, and colours are valid hex.
- **Art** (a separate test file that builds meshes): every kind and prop builds without a WebGL context. Canvas work stays lazy.

`tests/cities/japan.test.ts` pins the numbers in 2.3, 2.4, 2.6 and 3. Each is given as a range so small land edits don't break it:
- race and lap lengths;
- gate spans, apexes, road-round ratios and heading errors;
- steepest grade at most 10 %;
- no bridge outside the hump span;
- the great gate within 3° of the summit;
- the drift zone on the esses;
- arch clearances;
- Diamond Takane's sun within 0.3° of the summit at `sweep.to`.

The existing generic tests (`routes`, `scenery`, `terrain`, `roadMesh`, `replay`, `postcard`) already loop over `ROUTES` and `EVENTS`, so they cover every city for free. Section 4 lists the coast tests to delete or retarget.

### 1.11 Recipe for cities 2–10

1. **Prototype the land and routes in Node first**, like `proto/check.ts`. Check lengths of 2.2–3.7 km, gate spans of 120–230 m, road rounds over 1.15 × span, apexes of 16 m or less, grades of 10 % or less, unwanted bridges, and the landmark sight line. A descending glide needs the road past the lip to fall at least as fast as the glide line (section 5, risk 5).
2. **Write `src/cities/<id>/`:** index, land, routes, events, radio, sky, kit, art.
3. **Register it:** one line in `src/cities/index.ts` and one in `src/cities/art.ts`. A conflict here is two added lines, so keep both.
4. **Add `tests/cities/<id>.test.ts`.**
5. **Run** `npm run typecheck`, `npx vitest run`, `npm run check:world`, `npm run build` and `node scripts/playtest.mjs --quick`, using `?event=<first event>` in a manual headless check.
6. **Hold the budget:** Medium at or under the coast's step-0 numbers (the brief says about 190–200 draw calls), with triangles at most 5 % over.
7. **Keep shared-file edits additive:** optional fields with defaults only. Ask the lead for anything else.

---

## 2. Japan: Lake Kagami

### 2.1 The place

Every name is invented from plain Japanese words. No real shrine, temple, lake or mountain is named or copied.

| Name | Meaning | What it is |
|---|---|---|
| Lake Kagami | *kagami*, mirror | the lake |
| Hanamura | "flower village" | the lakeside town |
| Lantern Street | | Hanamura's main street |
| Akari Shrine | *akari*, light | the shrine on the hill south of the lake |
| The Thousand Gates | | its tunnel of torii |
| The great gate | | the tunnel's last, largest torii |
| The Koi Garden | | the sunken pond garden north of the shrine's precinct |
| Mount Takane | *takane*, high peak | the volcano (backdrop only) |
| The Mirror Causeway | | the stone causeway across the lake, with the hump bridge over its boat channel |
| Heron Inlet | | the stream mouth on the west shore |
| The Bamboo Esses | | the bends along the shrine hill's west foot |

- City id: `japan`. Place line: "Lake Kagami". Tagline: "Chase the sun from the shrine to the mountain".

### 2.2 The land

Axes as in the game: +x east, +z south, y up. The lake and the shared water plane sit at 0. The shrine axis is x = −40, running due north to the summit.

Not to scale; see the PNG maps.

```
                                    NORTH (-z)
         Mount Takane (backdrop): summit 2,200 m up, 12.8 km due north, on the shrine axis x = -40
         front range: wooded ridges 70-160 m high from z -1300 to -2900 (they hide the volcano's foot)

  x = -530                             x = -40                                 x = +430
     .-------- north shore road ---------F   sprint finish (z -930)
     |         inns, boathouses          H
    (o) Heron Inlet                      H   T  floating torii (5, -800)
     |  (circuit wing gate)              H
     |              LAKE KAGAMI          #   hump bridge over the boat channel (z -580)    LAKE KAGAMI
     |              (west part)          H   the Mirror Causeway                           (east part)
     |                                   H
     S  lakeside plaza: sprint grid      H   lake's south shore (z -245)
     |  (z -335)                        / \
     |  Lantern Street, Hanamura       /   |  the plunge to the lake (9.5 % at most)
     |  (4 m rising to 16 m)          /    |
     |                  back road    /     L  landing on the north rim (z -32)
     +----------------- (circuit) --'     (G) Koi Garden: floor 8 m, pond 8.2 m;
      \                                    |  the road loops round its east side
       \  Bamboo Esses (drift zone)       [precinct at 28 m, z 150 to 350: pagoda west, hall east]
        \                                  |  great gate (z 362)
         \____ the Thousand Gates (torii tunnel), climbing from 21 m to 27 m ____/
                                    SOUTH (+z)
```

The lake is 940 × 600 m and the causeway crosses its middle; both routes use its western half and the causeway.

The reference implementation is `design/proto/land.ts` (version v4).

| Feature | Where | Shape |
|---|---|---|
| Lake Kagami | centre (−40, −545), radii 470 × 300 | Shelving bowl to −12 m; shore flats at about 2 m, rising away from the water. |
| Shrine hill | precinct box x −175…95, z 150…350, level at 28 m | A mesa: a shelf round the precinct, then slopes. North shelf 205 m wide, falling to 15 m. Slopes reach the plain 440 m out (north), 420 m (east, west) and 520 m (south). The north face's bumps are calmed within 70 m of the axis. |
| Koi Garden | bowl at (−40, 72), radii 82 × 64, floor 8 m | Cut into the north shelf. Pond: two lobes, (−62, 78) at 26 × 20 m and (−20, 66) at 24 × 18 m, floor 6.8 m, water 8.2 m. The red bridge crosses the waist at x ≈ −42. |
| Hanamura | (−530, −140), radii 150 × 240 | Level across; 4 m at the lake end rising to 16 m at the south end (2–4 % along the street). |
| Mirror Causeway | x −40 ± 15, z −150…−905, top 1.6 m | Stone-faced embankment. Boat channel at z −600…−560, cut to −6 m (new; not in the prototype). |
| Heron Inlet | (−545, −625), radii 58 × 66 | Cut to −3 m. |
| Hills | front range z −1300…−2900; east and west beyond 800 m of the axis; south beyond z 700 | 60–160 m, wooded. |
| Mount Takane | summit (−40, 2,200, −12,800) | Backdrop mesh, not terrain (2.9). |

**Changes from the prototype for the build:**
1. The boat channel and the hump in both routes' causeway points: control-point heights 2.5 → 6.0 → 2.5 over ±35 m.
2. The two-lobed pond.
3. The tunnel's control points get explicit heights rising evenly from 21 m to 27 m. The prototype dips 3 m at the tunnel mouth.
4. The circuit's point list is rotated so index 0, the start line for closed routes, is mid-street at (−528, −15). That puts the grid on the straight with the volcano at the end of the street.

### 2.3 Thousand Gates (sprint, `japan-gates`)

Race metres are the road's `s` minus the 36 m start offset. Heights are road heights in the prototype.

| Race m | Section | Heading | Height (m) |
|---|---|---|---|
| 0–354 | **Lantern Street.** Grid at the plaza; south between townhouses under lantern strings. The mountain is in the mirrors. | S | 4 → 15 |
| 354–422 | out of the village | SSE | 15 → 19 |
| 422–920 | **Bamboo Esses**, five bends through bamboo, cedars above. Drift zone is road s 450–960. | SSE/S | 19 → 22 |
| 920–1,486 | **The Thousand Gates.** About 95 torii, 5.0–6.5 m apart. The road climbs and curves left from east to north. | E → N | 21 → 27 |
| 1,486 | **The great gate.** The precinct opens; Mount Takane is 1.5° off the heading, 9.4° up, 13.2 km away. | N | 27.3 |
| 1,486–1,664 | **Precinct.** Pagoda on the left, hall on the right, stone lanterns lining the road. | N | 28 |
| 1,664–1,682 | wing gate kicker at the terrace edge; lip at (−43, 166) | N | 28 → 29.5 |
| glide | 199 m due north over the Koi Garden; 26.6 m above the pond at mid-span | N | 29.5 → 16 |
| 1,682–2,054 | road round the garden's east side (372 m, 1.87 × the glide) | loop E | 28 → 16 |
| 2,054 | landing on the north rim at (−42, −32) | N | 16 |
| 2,054–2,278 | **the plunge to the lake** (at most −9.5 %) | N | 16 → 2.5 |
| 2,278–2,868 | **the Mirror Causeway**, straight at the summit; hump bridge crest at 2,602 | N | 2.5 (crest 6.0) |
| 2,868–2,952 | north shore; finish at (−39, −930) | N | 2.7 |
| +240 | run-off north; the road is closed with a bamboo-pole barrier | N | |

**Settings:**
- width 12.5 m;
- `barrier: 'wood'`, with `barrierZones` set to `stone` on the precinct and the causeway;
- `checkpointSpacing` 300 (10 checkpoints);
- `minY` 2.5 and `bridgeAbove` 9 (only the hump's channel span becomes a bridge, dressed by the city);
- `runoff { legs: [{ len: 240, curv: 0 }], stopAt: 150 }`.

**Prototype results:**
- steepest grades +6.3 % and −9.5 %;
- no bridges before the hump is added;
- the summit is within ±40° of the heading and unhidden for 48 % of the race, and within ±75° for 59 %;
- the build takes 58–73 ms in Node.

**Arches:**
- `{ from: 1000, to: 1520, style: 'torii' }`;
- the great gate as one torii scaled 1.6 at s 1,522;
- `lanterns` runs over Lantern Street every 25 m, from s 60 to 380, kept 15 m clear of the start gantry.

**Set pieces:** a tunnel camera at s 1,522, a crane at s 1,600, a glide camera at the gate, and a low camera at s 2,640.

### 2.4 Mirror Lake (circuit, `japan-lake`)

Lap metres are the prototype's, from the street's south end. The build rotates the start to mid-street, about 70 m on.

| Lap m | Section | Heading |
|---|---|---|
| 0–390 | **Lantern Street north**, with the volcano framed at the end of the street | N |
| 390–470 | the lakeside plaza | N |
| 470–590 | the west shore; inlet gate lip at (−526, −533), y 3.7 | N |
| glide | 196 m across Heron Inlet's mouth, 10.7 m above the water | N |
| 590–932 | road round the inlet (342 m, 1.75 × the glide); landing at (−528, −728) | loop W |
| 932–1,100 | the west shore north | N |
| 1,100–1,610 | **the north shore** east, past inns and boathouses; the mountain on the left | E |
| 1,610–2,165 | **the causeway south**, hump bridge at 1,837; the pagoda on the hill ahead; the floating torii on the left | S |
| 2,165–2,767 | the back road west along the shrine hill's foot, under the Koi Garden | W/NW |

**Settings:** width 13, wood barriers with stone on the causeway, `checkpointSpacing` 280 (10 checkpoints), `minY` 2.5, `bridgeAbove` 9.

**Prototype results:**
- lap 2,767 m;
- steepest +5.2 % and −5.9 %;
- no bridges before the hump;
- the summit is ahead (±40°) for 31 % of the lap and within ±75° for 40 %. That is structural: half a loop faces away from it. The volcano is the backdrop of the street and the west shore; the pagoda is the landmark of the southbound causeway.

**Arches:** the same `lanterns` runs over Lantern Street.

**Set pieces:** a low camera at the channel, a crane over the inlet, and a glide camera at the gate.

**For comparison, the coast routes:**

| Route | Kind | Length | Wing gates (span, apex) |
|---|---|---|---|
| Corniche | sprint | 3,546 m | 194 m, 7.7 m |
| Greywater | sprint | 3,690 m | 224 m, 5.0 m |
| Halvard | sprint | 2,604 m | 149 m, 9.0 m |
| Gull | circuit | 2,244 m | 198 m |
| Porto | circuit | 1,168 m | 167 m |

### 2.5 The signature moment (Golden Gates, at AI pace of about 31 m/s)

| Time | What happens |
|---|---|
| 0:00 | The title shot: the car in front of the lake and Mount Takane, lantern strings overhead, golden light from behind the camera. Lights out; south down Lantern Street. |
| 0:13 | Out of the village into the Bamboo Esses: dappled light, five linked bends, the wing charging. |
| 0:31 | Into the Thousand Gates. The low western sun is behind the car, so the gates throw bands of shadow along the road ahead. The tunnel climbs and bends left. |
| 0:48 | Out under the great gate. The road levels onto the white-gravel precinct, the pagoda rises on the left, and Mount Takane fills the gate, snowcap glowing. |
| 0:54 | The kicker at the terrace edge. The wing opens and the car glides 199 m over the Koi Garden: 26 m above the pond, straight over the red bridge, cherry petals in the air (High and Ultra), the lake and the mountain ahead. |
| 1:00 | Touchdown on the north rim, then the plunge to the lake. |
| 1:08 | The Mirror Causeway: 590 m dead straight at the summit, the mountain mirrored in the lake. The hump bridge lifts the car into the air past the floating torii. |
| 1:35 | The finish on the north shore as dusk falls and the lanterns light. |

### 2.6 Wing gates, ramps and rings

**The garden gate** (sprint). The numbers are from the prototype's v4 run:

| | Value |
|---|---|
| Lip | (−43, 166), y 29.5 |
| Landing | (−42, −32), y 16.0 |
| Span | 199 m |
| Apex | 11.9 m (limit 16) |
| Road round | 372 m (1.87 × the span) |
| Landing heading error | 5.1° |
| Least clearance | 0.6 m, at t = 0.98 (the touchdown, as on the coast gates) |

*Why it's believable:* the precinct ends at a stone retaining wall that drops 20 m into the sunken garden. The race has built a timber ramp on the terrace, its lip 16 m short of the wall (the glide clears the terrace edge by about 1.5 m, then the ground falls away):
- a plank deck with a vermilion-lacquered lip rail and rope lashings;
- the cantilever above becomes a timber beam with a long cloth banner (pattern, no text) and a small "DRIFTWING GATE" board in the game's own type;
- the red/cyan open signal and the holographic barrier stay exactly as now.

*Why it works:* the shelf past the terrace falls away into the bowl, so the descending glide never meets ground near the lip. That was the first prototype's failure: a level 34 m plateau clipped the glide.

**The inlet gate** (circuit):

| | Value |
|---|---|
| Lip | (−526, −533), y 3.7 |
| Landing | (−528, −728), y 2.7 |
| Span | 196 m |
| Apex | 7.5 m |
| Road round | 342 m (1.75 × the span) |
| Landing heading error | 4.1° |

*The dress:* an old timber boat slipway turned into a ramp, with net floats and a lantern pole each side.

**The hump bridge** (both routes; a free ramp for feat/gp-spectacle):
- The causeway crosses a 40 m boat channel on a grey stone arch bridge with granite parapets. It is a `dressedSpans` entry; the pipeline draws its deck, and the art draws the arch instead of pillars.
- The road rises from 2.5 m to a 6.0 m crest over 35 m on each side, about 10 %, after smoothing. Tune it with `map.ts` heights.
- At 40–55 m/s the car leaves the road for about 1.5–2 s and lands on the straight causeway.
- Route data: `ramps: [{ s: <crest>, kind: 'crest' }]`. If the gameplay branch prefers kickers, the same spot takes one.
- *Fallback:* if jumps prove unfair for the AI, lower the crest to 4.0 m. It becomes a bump with a brief float.

**Rings** (for feat/gp-spectacle):
- three on the garden glide line, at t 0.35, 0.5 and 0.65;
- two on the hump flight, at the apex and the descent;
- one at the inlet glide's middle.

**For feat/gp-spectacle's dive:** diving early over the garden reaches the bowl floor, and over the inlet reaches water. Both must respawn at the gate's landing.

### 2.7 Scenery kit (six kinds, as on the coast, so cells cost the same)

| Kind | Look | Where | Radius (m) |
|---|---|---|---|
| `cedar` | Tall narrow cone, dark blue-green, red-brown trunk. | Shrine-hill slopes, behind the gates, front range. | 2.2 |
| `pine` | Leaning red pine with flat, cloud-like pads of needles. | Lakeshore, garden rim, plaza. | 3.0 |
| `blossom` | Round crown; the colour is per instance: cherry pink 60 %, maple red 30 %, young green 10 %. | Garden, plaza, causeway ends, shore. | 3.2 |
| `bamboo` | A clump of 12–20 tall culms with feathery tops (one merged mesh per LOD). | Bamboo Esses, the hill's west foot. | 2.4 |
| `shrub` | Clipped round azalea or box, moss-green or flowering pink per instance. | Garden, precinct edges, village yards. | 1.2 |
| `rock` | Grey granite stones and boulders. | Garden groups, shore, slopes. | 1.3 |

TV bands follow the shapes (e.g. cedar `[[0.4, 0, 3], [2.0, 3, 16]]`, bamboo `[[1.6, 0, 12]]`).

**Biomes** (`land.biome`) and what grows there:

| Biome | Ground (base / alt) | Plants (share of placements) |
|---|---|---|
| `village` | packed earth `#8c7a62` / `#9c8b70` | blossom 0.4, pine 0.3, shrub 0.3; none in the townhouse rows (props are placed first) |
| `precinct` | white gravel `#d9d4c7` / `#c9c3b4` | only four old cedars at the corners (fixed) |
| `garden` | moss `#4f6b2f` / `#6d8a3e` | blossom 0.45, pine 0.15, shrub 0.3, rock 0.1. Nothing within 8.6 m of the glide's ground track (a clear flight lane). Rock groups are fixed props. |
| `cedar` (shrine hill) | needle litter `#4a4030` / moss `#3e4f28` | cedar 0.9, blossom 0.1 at edges; a dense wall behind the torii (at least 4 m behind the posts) |
| `bamboo` | `#5f6a3a` / `#7a7440` | bamboo 0.7, cedar 0.3; bamboo walls 6–20 m from the road |
| `shore` | pebbles `#8d8a80` below 1.2 m, then grass `#6b7d3f` | pine 0.5 (leaning toward the water), blossom 0.3, rock 0.2 |
| `fields` (south plain) | young rice `#7fa04a` / `#93ad55` | sparse: blossom (green) 0.3, shrub 0.4; farmhouses as fixed props |
| `forest` (hills, front range) | `#3c4a2b` / `#4a4030` | cedar 0.6, pine 0.4 |

Rock is grey granite everywhere. There is no snow line: the terrain never passes about 300 m. The only snow is on the backdrop.

### 2.8 Landmarks and props

Stand-ins are drawn in code. Static landmarks are merged into one mesh per material, and repeats are instanced. "Draws" means draw calls on Medium, main pass plus shadow pass.

| Prop | Placement | Build | Draws |
|---|---|---|---|
| Thousand Gates, about 95 torii | Sprint arch run s 1,000–1,520. Posts 2.5 m beyond the wall line (span about 20.5 m between posts). Lintel underside 9 m above the road. Plain myōjin style: vermilion posts on black bases, black top lintel with upturned ends. | `arches.ts`, one InstancedMesh, about 320 triangles each | 1 + 1 |
| Great gate | Sprint s 1,522 | Same mesh, scale 1.6 (lintel 14 m) | in the above |
| Floating torii | In the lake at (5, −800), facing south, posts into the water (`ground: 'water'`); fixed | Same mesh, scale 1.3 | in the above |
| Pagoda, five storeys, 32 m | West of the road at (−80, 255), its edge about 33 m from the road centre; fixed | Merged landmarks | landmarks: 1 + 1 |
| Main hall | East of the road at (5, 240), facing the road, its front about 33 m from the road centre; fixed | Merged landmarks | in the above |
| Red arched bridge | Across the pond's waist under the glide, top 11 m (24 m below the glide); fixed, `underGlide` | Merged landmarks | in the above |
| Hump bridge arch and parapets | The causeway channel | Merged landmarks (route-relative) | in the above |
| Stone lanterns, about 80 | Precinct, 12 m apart on both sides; causeway parapet, 24 m apart; garden by the pond | InstancedMesh | 1 + 1 |
| Lantern strings, about 14 | Across Lantern Street every 25 m, 7.5 m up, about 10 paper lanterns each | `arches.ts` style `lanterns`: poles + wire + lanterns | 2 + 1 |
| Townhouses, about 46 | Both sides of Lantern Street, 2 variants, set back at least 4 m beyond the corridor. Dark timber lattice, tiled roofs, noren cloths (plain colours); windows glow at night. | 2 InstancedMeshes | 2 + 2 |
| Inns and boathouses, about 10 | North shore; fixed | InstancedMesh | 1 + 1 |
| Banners, about 24 | Precinct and street; tall cloth on poles, patterns only | InstancedMesh, double-sided | 1 |
| Raked gravel | The garden floor around the pond: concentric rake lines round the pond and three rock islands, straight lines elsewhere | One mesh; canvas texture of 1024², drawn once | 1 |
| Koi pond | Koi Garden | `waters.ts` | 1 |
| Garden rock groups (3) | West-lobe island, east bank, north bank; fixed, `underGlide` | `rock` kind | – |
| Koi (24 on High, 40 on Ultra) | The pond | InstancedMesh swimming in the vertex shader | 1 |
| Petals (400 High, 800 Ultra) | Garden and gates | Points | 1 |
| Mist banks (6) | On the lake at dawn and in rain (Medium and up) | Instanced soft quads, faded by `fog` | 1 |
| Lantern glows | Every lantern and window | Instanced additive sprites, driven by `lights` | 1 |
| Mount Takane | Backdrop | `backdrop.ts` | 1 (+1 per env bake face) |

**Placement rules:**
- Everything passes check-world (1.9).
- Townhouse rows run parallel to the road.
- No lantern string within 15 m of the start or finish gantry.
- Nothing stands on the causeway's road. Its stone lanterns are on the parapet, outside the barrier.
- No billboards or brands anywhere in Japan.

**Road lamp pools** (`lampZones`): Lantern Street at 25 m on both sides, the precinct at 12 m, the causeway at 24 m. The lamp colour is `#ffb066`.

### 2.9 Sky, palettes, fog, water and the backdrop

**Palettes per time of day.** Japan's tints on the shared keys in `tod.ts`. Fields not listed keep the shared values.

| Key | Mood | horizon | zenith | away | fog / fogSun | cloudLit / cloudShade | Other |
|---|---|---|---|---|---|---|---|
| 5.6 dawn | Rose and lavender; mist on the lake. Takane's east face turns pink. | `#f0a3b0` | `#2a2f6e` | `#6c628f` | `#7b7299` / `#e6a9b3` | `#ffc2c8` / `#4e4373` | tint `#ffe3ea` |
| 6.4 sunrise | Pale gold. | `#ffcf9e` | `#4a63a8` | `#b0b3d4` | `#b6b2cf` / `#f4c0a0` | `#ffe4cc` / `#7d6e9c` | |
| 12.5 day | Soft azure with humid haze. | `#dfeaf2` | `#3a78c9` | `#c3d6ea` | `#c4d4e2` / `#e0e8ee` | `#ffffff` / `#a8b6c8` | sat 1.03 (softer than the coast) |
| 17.9 golden | Amber, coral clouds, blue shadows; the gates' shadow bands. | `#ffb062` | `#2f5fae` | `#a9b6d2` | `#a3b0c8` / `#f6a66e` | `#ffcf9a` / `#7a76a0` | glow 1.4, sat 1.18 |
| 18.9 sunset | Vermilion, echoing the gates. | `#ff7048` | `#26397a` | `#c58fb2` | `#9c7898` / `#ff8656` | `#ff8f70` / `#563766` | |
| 19.6 dusk | Magenta and violet; lanterns come on. | `#c94f78` | `#1b1f50` | `#4d3c78` | `#3d3667` / `#a9476a` | `#d06090` / `#2e2148` | lights 0.9 |
| 20.6 / 0 / 24 night | Indigo, lantern amber, a moonlit snowcap. | `#1e2350` | `#05081c` | `#141a3a` | `#121738` / `#1c2148` | `#30386e` / `#0a0d1e` | lamp `#ffb066` |

**Fog.** The shared FogExp2, with `fogScale` 1.1 (humid). Mist banks add the dawn and rain layer over the lake.

**Water.**
- Lake: `#1d4f5a`, deep `#0b2f3a`, wind normal scale 0.35, calm 0.08. Calm dawns and nights mirror the mountain.
- Pond: `#2a4a3a`, calm 0.05.
- Reflections come from the env map. The env scene holds a copy of the backdrop, so the lake shows Mount Takane upside down: correct at this distance.

**Mount Takane** (`backdrop.ts`):
- **Shape.** A concave cone centred at (−40, 0, −12,800): height 2,200 m, base radius 7,500 m, profile `y = H(1 − r/R)^1.7`. The crater is 320 m wide with an uneven rim. Snow sits above 62 % of the height and reaches lower in 18 radial gullies, with slight asymmetry.
- **Mesh.** 96 × 24 segments, about 4.6 k triangles; Low uses 48 × 16.
- **Drawing.** After the sky (`renderOrder −9`), with `gl_Position.z = gl_Position.w`: always at the far plane, never clipped, `frustumCulled = false`. Terrain in front hides its foot with real depth. The front range covers everything below about 3.5°.
- **Haze.** Its own, not FogExp2: it mixes toward the fog colour by 0.9 at the base and 0.35 at the summit. Cloud cover hides it: visibility is `1 − smoothstep(0.5, 0.95, cloud)`, so rain hides it and clearing reveals it.
- **Light.** Lambert plus a rim from the sun direction. Alpenglow `#ff9aa8` tints the snow while the sun is within 6° of the horizon, so the summit stays lit after the lake falls into shadow. Faint moonlit snow at night. It hides the sun disc where it is in front, which makes Diamond Takane work.
- **Where you see it.** Lantern Street and the plaza; the great gate (1.5° off the heading, 9.4° up); the precinct; the garden glide; the whole causeway; the west shore.

**Sun yaw per event:**
- golden events: −0.35. The sun sinks in the west-south-west, behind the car in the tunnel and to the left of the causeway, so the volcano's west face is side-lit.
- dawn: 0. Sunrise in the east, to the right of the mountain.
- Diamond Takane: solved (section 3).

### 2.10 Sound

- **Places** (`city.audio.place`):
  - `village`: the street and the plaza;
  - `cedar`: the esses, gates, precinct and garden;
  - `lake`: the causeway and the shores.
- **Baked streams** (when made, offline): `amb_jp_lake` (lapping, birds), `amb_jp_cedar` (wind in cedars), `amb_jp_village` (wind chimes, a distant crowd), plus the shared `amb_night`, `amb_rain`, `amb_crowd` and `amb_glide`. An optional `sfx_jp_bell`: one temple-bell stroke at the precinct at dusk.
- **Until baked:** the synthesized beds, `surf` 0.25 (lake lapping) and the forest wind.
- **Music:** original tracks with taiko and koto colours over synth. The `gen-music.ts` prompts name no artists or songs.

### 2.11 Performance budget

**Baseline (B).** Step 0 records the coast's numbers with the same playtest. The brief: Medium about 190–200 draw calls. The CHANGELOG mentions about 390 on the busiest grid frames, so step 0 records grid frames and mid-race frames separately, and each Japan frame type is held to its own baseline. The "about" figures below assume the brief's 200.

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Draw calls, grid and mid-race, full field | ≤ 0.8 B (about 160) | **≤ B (about 200)** | ≤ 1.2 B | ≤ 1.45 B |
| Triangles | ≤ baseline Low + 5 % | ≤ baseline Medium + 5 % | ≤ baseline High + 10 % | ≤ baseline Ultra + 10 % |
| Scenery density / distance | 0.45 / 380 m | 0.75 / 650 m | 1 / 850 m | 1.25 / 1,100 m |
| Torii, landmarks, stone lanterns, lantern strings | all | all | all | all |
| Townhouse variants | 1 | 2 | 2 | 2 |
| Backdrop segments | 48 × 16 | 96 × 24 | 96 × 24 | 128 × 32 |
| Mist banks | off | 6 | 6 | 6 |
| Koi | off | off | 24 | 40 |
| Petals | off | off | 400 | 800 |
| Shadows from torii and landmarks | on | on | on | on |

**How Medium stays inside B:**
- Japan has no billboards, quays or coast stand-ins, which frees about 14 draws.
- The landmarks are one merged mesh (2 draws instead of about 12).
- Six scenery kinds, as before. The torii are one InstancedMesh (about 30 k triangles).
- *If still over:*
  1. fold the lantern-glow sprites into the lantern material's emissive (−1);
  2. make the inns a third townhouse variant (−2);
  3. as a last resort, scale this city's scenery distance down by 10 %.

**Integrated graphics.**
- The mist banks are the only new overdraw: 6 low-resolution quads, faded out by day.
- The backdrop costs one cheap pass.
- The gravel texture is drawn once.

**Drive within 15 s.**
- The `Track` build takes 58–73 ms in Node.
- The gravel canvas takes about 20–40 ms.
- Koi, petals and mist are built after the first frame.
- The playtest measures Drive → racing.

### 2.12 Respect and originality

- **Names and shapes:**
  - All names are invented.
  - Mount Takane is a generic snow-capped stratovolcano shape, not modelled on a photograph.
  - The torii are the generic myōjin style; the pagoda is a generic five-storey form.
  - The floating torii is a plain gate in the water, not a copy of any famous one.
- **Nothing sacred can be hit:**
  - The road passes beside the hall and the pagoda, never through them.
  - Torii posts and lanterns stand behind barriers, outside the clearance.
  - Nothing breaks, burns or is knocked over.
- **Text and brands:** banners and noren carry colours and patterns only, never invented or random lettering. There are no brands or adverts at the shrine or in the village.
- **Stylisation:** cherry and maple in colour together is a postcard choice.
- **Tone:** the radio never jokes about religion.

---

## 3. The career on Japan only: the Kagami Cup

One championship (`japan-cup`, "Kagami Cup"), open from the start, bonus 15,000. Progression rules belong to feat/gp-career: only 1st place moves you on, rubber-banding in races 1–3, and a demo run after 3 losses.

| # | id | Name | Type | Route | Laps | Sweep (h) | Weather | sunYaw | Rivals | Pace | Reward |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | `japan-golden-gates` | Golden Gates | sprint | japan-gates | 1 | 17.6 → 19.5 | `clear(0.25)` | −0.35 | 5 | 0.90 | 3,000 |
| 2 | `japan-mirror-dawn` | Mirror at Dawn | circuit | japan-lake | 2 | 5.2 → 6.9 | `LAKE_MIST` | 0 | 5 | 0.93 | 3,500 |
| 3 | `japan-plum-rain` | Plum Rain | sprint | japan-gates | 1 | 12.6 → 13.8 | `PLUM_RAIN` | 0 | 5 | 0.96 | 4,500 |
| 4 | `japan-diamond` | Diamond Takane | sunset | japan-lake | 2 | 17.75 → about 18.36 (= deadline) | `clear(0.15)` | about +1.79 (solved) | 0 | – | 6,000 |
| 5 | `japan-lanterns` | Thousand Lanterns | circuit | japan-lake | 3 | 19.4 → 22.4 | `LANTERN_SHOWER` | −0.35 | 5 | 1.00 | 12,000 |

`FIRST_EVENT = 'japan-golden-gates'`. Rivals are five of the six (mags, nyx, dario, celeste, rook, pia), rotating.

**Estimated lengths** at AI pace:

| Event | Length | Time |
|---|---|---|
| Golden Gates, Plum Rain | 2.95 km | about 1:35 |
| Mirror at Dawn | 5.5 km | about 2:50 |
| Diamond Takane | about 2:55 to beat the sun | |
| Thousand Lanterns | 8.3 km | about 4:15, like the coast's finale |

**Weather keys** (in `cities/japan/events.ts`):

| Key | t | wet | rain | cloud | fog |
|---|---|---|---|---|---|
| `LAKE_MIST` | 0 | 0.15 | 0 | 0.3 | 0.85 |
| | 0.55 | 0.1 | 0 | 0.25 | 0.35 |
| | 1 | 0 | 0 | 0.2 | 0.06 |
| `PLUM_RAIN` | 0 | 0.6 | 0.8 | 1 | 0.25 |
| | 0.5 | 0.75 | 0.6 | 0.95 | 0.2 |
| | 0.68 | 0.7 | 0.1 | 0.6 | 0.08 |
| | 0.8 | 0.55 | 0 | 0.35 | 0.04 |
| | 1 | 0.4 | 0 | 0.25 | 0.02 |
| `LANTERN_SHOWER` | 0 | 0 | 0 | 0.3 | 0 |
| | 0.4 | 0.05 | 0 | 0.7 | 0.05 |
| | 0.55 | 0.5 | 0.7 | 0.9 | 0.12 |
| | 0.8 | 0.45 | 0.05 | 0.45 | 0.05 |
| | 1 | 0.3 | 0 | 0.15 | 0 |

In `PLUM_RAIN` the rain stops and the cloud breaks during the glide over the Koi Garden. The sky follows the leader's distance: t 0.57 at the lip, 0.70 at the north rim (race m 2,054 of 2,952). Mount Takane goes from about a fifth visible at the lip to clear over the lake as the plunge begins.

**Diamond Takane.** In sunset events the sky's clock runs on time, not distance: `progress01 = time / bronze`, and the deadline hits when it reaches 1. So `sweep.to` is the deadline, and the bronze target is the time to beat.

A new `sunToward(dir)` in `tod.ts` solves the afternoon hour when the sun's elevation, `0.95 · sin(π · dayT)`, equals the summit's elevation seen from the finish line, then the yaw that turns the sun's azimuth onto the summit's bearing:
- the finish is mid-street at (−528, −15), with the summit about 9.7° up;
- the hour comes out at about 18.36 and the yaw at about 1.79 rad.

The event stores the solved numbers. A test checks the sun is within 0.3° of the summit at `sweep.to`.

During the race the sun hangs low ahead on every northbound leg and sinks onto the crater at the end of Lantern Street, the finish straight. Only this event turns the sun to set in the north, and the world has no compass.

**Blurbs** (player-facing):
1. Golden Gates: "Golden hour at Lake Kagami. Slide through the Bamboo Esses to charge your wing, climb through the Thousand Gates and fly the Koi Garden toward Mount Takane."
2. Mirror at Dawn: "Two laps of the lake as the mist lifts and the mountain turns pink. The water is so still it doubles everything."
3. Plum Rain: "Rain on the shrine hill and cloud on the mountain. It's clearing from the north: hang on, and Takane will be waiting at the lake."
4. Diamond Takane: "Tonight the sun sets straight into Takane's crater. Finish two laps before it touches the summit."
5. Thousand Lanterns: "Three laps from dusk into a lantern-lit night, with a shower over the lake on lap two."

**Medal targets.** Run `GATES=1 npx tsx scripts/time-events.ts japan-golden-gates japan-mirror-dawn japan-plum-rain japan-diamond japan-lanterns` after the routes are built.

**Not in the list:**
- *Drift:* the Bamboo Esses drift zone is in the route data, ready for a drift event.
- *Time trial:* in the starter car, per feat/gp-career, on both routes, with targets from the same script.

**Radio** (`cities/japan/radio.ts`):

| Scope | id | Line |
|---|---|---|
| `start_japan-golden-gates` | `tess_jp_gates_start_1` | Golden hour at Lake Kagami. Slide the Bamboo Esses to charge the wing, then fly the Koi Garden. |
| `start_japan-golden-gates` | `tess_jp_gates_start_2` | Climb through the gates and keep your eyes up at the top. You'll see why. |
| `start_japan-mirror-dawn` | `tess_jp_dawn_start_1` | Mist on the lake and the mountain going pink. Two laps, and keep it neat on the causeway. |
| `start_japan-plum-rain` | `tess_jp_rain_start_1` | It's pouring on the hill, but it's clearing from the north. Hang on until the lake. |
| `start_japan-diamond` | `tess_jp_diamond_start_1` | The sun sets right into the crater tonight. Two laps before it touches the summit. Go. |
| `start_japan-lanterns` | `tess_jp_lanterns_start_1` | Three laps under the lanterns. There's a shower coming over the lake on lap two. |
| `wingFull_japan-gates` | `tess_jp_wing_gates_1` | Wing is full. The gate is on the shrine terrace, straight on past the great gate. |
| `wingFull_japan-lake` | `tess_jp_wing_lake_1` | Wing is full. Heron Inlet is next: line up on the shore and fly straight across. |
| `gateRefused_japan-gates` | `tess_jp_gate_refused_1` | The gate stayed shut. Square up through the precinct and carry more speed. |
| `glideClean_japan-gates` | `tess_jp_glide_gates_1` | Over the Koi Garden, and not a pebble moved. |
| `glideClean_japan-lake` | `tess_jp_glide_lake_1` | Straight across the inlet. The herons didn't even look up. |
| `glideRough_japan-gates` | `tess_jp_rough_gates_1` | Heavy landing, and the drop to the lake starts right there. Settle it first. |
| `driftZone_japan-gates` | `tess_jp_zone_1` | Bamboo Esses! Every slide counts double up to the gates. |
| `lead_japan` | `tess_jp_lead_1` | You're leading. The causeway is long and straight, so watch your mirrors. |
| `lostLead_japan` | `tess_jp_lost_1` | They got you. Plenty of lake left. |
| `respawn_japan` | `tess_jp_reset_1` | Reset. Breathe. The mountain isn't going anywhere. |
| `win_japan-diamond` | `tess_jp_diamond_win_1` | Home before the sun touched the summit! Look at that sky. |
| `win_japan-lanterns` | `tess_jp_lanterns_win_1` | First under the lanterns! What a night. |
| `passed_mags_japan` | `mags_jp_pass_1` | Long way from home, rookie. Stay behind me. |
| `passed_nyx_japan` | `nyx_jp_pass_1` | Lanterns suit me. You, not so much. |
| `passed_dario_japan` | `dario_jp_pass_1` | Did you see that slide? Even the koi applauded! |
| `passed_celeste_japan` | `celeste_jp_pass_1` | Quiet hands, like raking gravel. Smooth is fast. |

**Shared lines rewritten** (they name coast features):

| id | New line |
|---|---|
| `tess_start_1` | Sun is dropping fast. Drift to charge the wing, then take the shortcut. |
| `tess_glide_2` | Textbook. Nobody even saw you go. |
| `tess_win_2` | P1 at sunset. The whole world saw that. |

---

## 4. Retiring the coast

Do this after Japan races end to end (step 7). Leave nothing dangling.

**Delete:**

| What | Notes |
|---|---|
| `src/cities/solmara/` | The coast as wrapped in step 1: its land (`region.ts`), the five route builders with `coveDetour` and `gorgeDetour`, the 18 events and 4 championships, its kit and stand-in art. That includes the lighthouse, chapel, alpine chapel, windmill, fishing boat, market stall, café table, beach umbrella, the billboards and `BRANDS`. |
| `src/world/quays.ts` | Only Porto Lume used it. |
| `tests/halvard.test.ts`, `tests/tarn.test.ts` | Coast-only; generic gate rules stay covered by `routes.test.ts` and `cities.test.ts`. |
| Coast-scoped radio lines | Every `*_halvard*`, `*_tarnside*` and `*halvard-*` line in `src/game/radio.ts`. Their voice files don't exist: `public/voice/index.json` is empty. |
| `RETIRED_EVENTS` | And its loop in `career.ts`: coast medals no longer open anything. |

**Change:**

| File | Change |
|---|---|
| `src/game/events.ts` | Re-export from `src/cities` (section 1.4). `FIRST_EVENT` is `japan-golden-gates`. |
| `src/game/career.ts` | `CHAMPION_BONUS` comes from `championship.bonus`. |
| `src/core/save.ts` | `LAYOUT` 3, with the comment "3: the world tour; the old coast routes retired". `normalize` drops progress, best times and ghosts for unknown events or routes. Money and owned cars are kept unless feat/gp-career resets the career. Add a test with a layout-2 save fixture holding coast medals: Drive starts Golden Gates and nothing crashes. |
| `src/game/radio.ts` | The three shared lines rewritten (section 3). City scope added. |
| `src/game/roster.ts` | Mags: "Three-time world tour champion. Clean lines, no mercy, never misses a braking point." Dario: "A showman from a Mediterranean harbour town who'd rather slide past you than overtake you." Line 1's comment: "the rivals of the world tour". |
| `src/car/carDefs.ts` | Shearwater: "A long-bonnet grand tourer built for fast open roads." |
| `src/audio/audio.ts` | `place` becomes a string. The `amb_coast` and `amb_harbour` names become city stream lists; the coast's synthesized surf becomes the city's `beds.surf`. |
| `src/main.ts` | Audio place and beds from the city; photo place name; title tagline. |
| `src/game/world.ts` | No quays or river. |
| `src/render/sky.ts` | The comments at lines 143–144 use Japan's fastest sweep and storm. |
| `src/game/photoCam.ts:197` | Sample file name: `driftwing-gp_thousand-gates_…`. |
| `src/ui/title.ts:29` | The tagline comes from the city. |
| `src/ui/credits.ts` | Line 20 becomes "Lake Kagami: terrain, roads, shrine, garden and lake generated from the route data"; line 45 becomes "For the excuse to build a world". |
| `src/ui/postcard.ts` | The coast's cliff, headland, forest, mountain and harbour silhouettes go. Japan's (volcano, lake, a torii or the pagoda and street) come from its art. |
| `index.html` | Meta description: race the world's most cinematic roads while the sun moves across the sky, starting at Lake Kagami. |

**Scripts:**
- `map.ts`, `gate-trace.ts`, `sim.ts` and `racesim.ts` default to `japan-gates` / `japan-golden-gates`.
- `gen-images.ts`: billboard art prompts go.
- `gen-models.ts`: the lighthouse and chapel prompts become a stone lantern, a townhouse and a boathouse.
- `gen-music.ts`: titles and prompts name the Japan leg, with no artists named.
- `gen-sfx.ts`: gulls, surf and harbour become lake lapping, cedar wind, a temple bell and a village crowd.
- `gen-voice.ts`: reads lines from every city; Celeste's sample becomes "first season on the world tour". These scripts are the owner's offline tools; nothing here runs them, and no keys are involved.

**Tests to retarget:**

| Test | Change |
|---|---|
| `career.test.ts` | 18 events become 5; Japan ids; no `RETIRED_EVENTS` |
| `circuitCoolDown.test.ts` | `coast-cup-final` and `driftwing-gp` become `japan-mirror-dawn` and `japan-lanterns` |
| `drift-zone.test.ts` | The Bamboo Esses zone on `japan-gates`, via `ROUTE_ORDER` |
| `finishStop.test.ts` | Corniche, Greywater and Halvard become `japan-gates`; the events become `japan-golden-gates` and `japan-plum-rain` |
| `heave.test.ts` | `halvard-first-light` becomes `japan-golden-gates`, on the climb to the great gate |
| `photo.test.ts` | "Porto Lume" becomes "Mirror Lake" |
| `radio.test.ts` | Japan scopes plus the city fallback |
| `rewind.test.ts`, `rivals.test.ts` | `golden-corniche` becomes `japan-golden-gates` |
| `roadEnd.test.ts` | `japan-gates` has a closure; `japan-lake` (closed) has none |
| `roadMarks.test.ts` | Snow poles become a synthetic-kit test; Japan has none |
| `roadMesh.test.ts`, `sky.test.ts` | Comments only |
| `runoff.test.ts` | `naturalHeight` becomes `track.land.height`; `gull` becomes `japan-lake` |
| `scenery-float.test.ts` | Loops over all `ROUTES` |
| `sceneryDraw.test.ts` | `greywater` becomes `japan-gates` |
| `sunsetStop.test.ts` | `race-the-sunset` becomes `japan-diamond` |

**Docs and store:**

| File | Change |
|---|---|
| `README.md` | The world-tour pitch, Japan's routes and events. Controls are unchanged. |
| `PLAN.md` | "Art direction" and "Content" describe the world tour and Lake Kagami. One line notes the Solmara Coast was retired on 7 December. |
| `SPONSOR_USAGE.md` | Match the changed generation prompts. |
| `store/STORE_PAGE.md` | Pitch, features and screenshots list from Japan. |
| `CREDITS.md` | Check only: it names no coast places. |
| `CHANGELOG.md` | A new "## 7 December 2026" entry at the top, in player language: the world tour begins at Lake Kagami (the two routes, the five events, the moment at the great gate), and the Solmara Coast is retired, with old best times and ghosts cleared and money and cars kept. Older entries stay: they're history. |

**Check.** This grep must return only `CHANGELOG.md` history lines and the PLAN.md retirement note:

```
git grep -niwE "solmara|corniche|gull|gull point|porto|porto lume|lume|greywater|halvard|tarnside|coast cup|lemon grove|lemon-grove|storm-cape|cape-wind"
```

**Starting within 15 s.** On a fresh or migrated save, Drive picks `japan-golden-gates`. The playtest asserts Drive → racing and an autopilot finish.

---

## 5. Risks, then the step order with checks

### Risks

1. **The refactor breaks the shared pipeline.** Step 1 touches track, terrain, scenery, props, road and road ends. *Mitigation:* wrap the coast first and prove nothing changed: identical `map.ts` numbers for all five routes, identical check-world output, the same test count, the same playtest draw calls and triangles, and screenshots of the title and two mid-route spots differing in under 1 % of pixels.
2. **Merge conflicts** with feat/gp-spectacle and feat/gp-career (race, AI, career, HUD) and the nine city sessions. *Mitigation:*
   - land steps 1–2 early as their own commits;
   - touch race, AI and career only for imports;
   - the gameplay branches own the career rules and ramp physics;
   - cities only add folders and registry lines.
3. **The torii tunnel.**
   - *Strobing:* at 30–40 m/s the gates pass 5–7 times a second. Vary the spacing from 5.0 to 6.5 m, keep shadow contrast moderate, keep posts outside the near field, and check the tunnel against photosensitivity guidance (no large-area flashes above 3 a second).
   - *Shimmering:* thin posts at a distance shimmer. SMAA only, so use posts at least 0.45 m thick.
   - *Replay cameras clipping through posts:* fixed by the post bands.
   - *Shadows:* one instanced draw in the shadow pass.
4. **The backdrop at the far plane** interacts with fog, bloom (snow plus sun: `bloomGuard.test.ts`), SSAO (no AO at far depth, as wanted), the env copy and photo mode. A seam could show where the terrain's far ring meets the backdrop's base. *Mitigation:* haze to the fog colour at the base; the front range always hides the base; screenshots at five hours and three spots in step 4.
5. **Gate geometry on a mesa.**
   - A descending glide clips the platform unless the road past the lip falls at least as fast as the glide line. The garden bowl solves it.
   - Land edits move the numbers. *Mitigation:* the ranges pinned in `japan.test.ts`, with `map.ts` after every land edit.
6. **The hump jump and the AI.** Rivals may crash or land badly; it depends on feat/gp-spectacle. *Mitigation:* it's optional, and the fallback is a 4.0 m crest.
7. **Draw calls** grow with landmarks and new kinds. *Mitigation:* merging and instancing, measured in step 5 on all four presets, with the cut list in 2.11.
8. **Start time.** More geometry is built on the Drive path. *Mitigation:* build koi, petals and mist after the first frame; the playtest asserts Drive within 15 s.
9. **The volcano is in view for less of the circuit (31 %).** Accepted: the pagoda and lanterns carry the causeway; replays, photo mode, Diamond Takane and the title show the mountain.
10. **The sun sets in the north in one event.** Only Diamond Takane, and the world has no compass.
11. **Cultural respect and originality** (2.12). Review screenshots for text on banners, real names and anything a sacred structure could suffer.
12. **Save migration.** Coast progress and ghosts are dropped by `LAYOUT` 3. A fixture test covers it.
13. **Ten cities' code and memory.** Static imports now, `import()` later, and assets indexed per city.
14. **Mesh tests in Node.** Canvas textures need a DOM. Keep canvas work lazy, and let data tests import data modules only.
15. **Time.** The code freeze is 16 December. *Cut list, in order:* koi, petals, mist banks, the hump jump, the inns, the Plum Rain event.

### Step order (small commits, checks after each step; the lead pushes)

**Step 0: baseline.** No code. Run the following and save the outputs under `docs/cities/japan/s0/`:
- `npm run typecheck`;
- `npx vitest run` (note the test count);
- `npm run check:world` (keep the text);
- `npm run build` (sizes);
- `node scripts/playtest.mjs --out <s0>`: Drive → racing time, draw calls and triangles per preset, fps;
- `npx tsx scripts/map.ts <id>` for each of the five coast routes.

**Step 1: the framework, with the coast wrapped as city `solmara`.** No visible change. Add `cities/types.ts`, `index.ts` and `art.ts`; move the coast into `cities/solmara/`; add `RouteDef.city` and `land`; make `Theme` a string; route every region import through `track.land` or the kit.

*Checks:*
- typecheck;
- the same test count, all green;
- check-world text identical;
- `map.ts` numbers identical;
- build sizes within 1 %;
- playtest draw calls and triangles identical within 1, and Drive time within 10 %;
- title screenshot diff under 1 % of pixels.

**Step 2: shared pieces.** `routeKit.ts` (`axisDetour`), `waters.ts`, `arches.ts` plus its check-world rule, `backdrop.ts` plus the env copy, `cityKeys` and `sunToward`, water styles, set pieces in the TV planner, and the new optional `RouteDef` fields.

*Checks:*
- the coast is still identical (step 1's checks);
- new unit tests: arch post and lintel rules on a synthetic route; the backdrop's bounds and far-plane depth; `sunToward` round trips; `cityKeys` merges.

**Step 3: Japan's land and routes,** from `proto/` v4 plus the changes in 2.2. Register the city and its events, with `FIRST_EVENT` still the coast's.

*Checks:*
- `tests/cities/japan.test.ts` (2.3 and 2.4 numbers);
- `map.ts` maps;
- check-world with a minimal kit;
- headless screenshots via `?test&quality=medium&maxdt=0.5&event=japan-golden-gates` at the grid, the great gate, mid-glide and the causeway.

**Step 4: Japan's sky, water and Mount Takane.** Tints, fog scale, mist banks, lake and pond styles, the backdrop.

*Checks:*
- `sky.test.ts`, `bloomGuard.test.ts`;
- screenshots at 5.6, 12.5, 17.9, 19.6 and 22 h at three spots, compared with the palette table;
- playtest draw calls: the backdrop adds 1.

**Step 5: Japan's kit and art.** The scenery kinds and placement; the landmarks (merged); the torii run, great gate and floating torii; lantern strings, townhouses, inns, banners, gravel, koi and petals; the dress for gates, barriers, gantries and road ends; lamp zones, set pieces and audio places.

*Checks:*
- check-world, all rules;
- playtest on all four presets: Medium within B at the grid and mid-race, triangles within budget, fps in software no more than 10 % under the coast baseline;
- the replay test (no camera inside posts or landmarks);
- screenshots at speed in the tunnel.

**Step 6: Japan's career.** The five events and the Kagami Cup; the radio lines and shared rewrites; roster bios; tagline, postcard and credits; `FIRST_EVENT = 'japan-golden-gates'`; medal targets from `time-events`; the Diamond Takane test.

*Checks:*
- the career, radio, `sunsetStop` and postcard tests;
- the `time-events` output, saved;
- the full playtest: Drive → racing within 15 s on Golden Gates, the autopilot finishes, the results and replay work, no console errors, no off-origin requests, and the key scan passes.

**Step 7: retire the coast** (section 4).

*Checks:*
- the grep in section 4 is clean;
- typecheck, vitest, check-world;
- `npm run build`: first frame under 40 MB, whole build under 150 MB;
- the full playtest;
- the save-migration fixture test.

**Step 8: the review pass.**
- the jam's five window sizes, photo mode, replays, gamepad menus;
- a 10-minute soak on Medium (fps, memory);
- the `CHANGELOG.md` entry under "## 7 December 2026";
- README, PLAN, store page and SPONSOR_USAGE updated;
- every server started is stopped.
