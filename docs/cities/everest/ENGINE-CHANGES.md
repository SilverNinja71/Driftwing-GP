# Everest: engine changes

One section per package. Each change: the file, what was added, its size, and why the default is inert
for every other city (BUILD-BRIEF section 3; CITY.md 2.3).

## P1

### E5: `RouteDef.carveZones` (route-shaped terrain carve)

- **File:** `src/world/track.ts` (about 55 lines added, 3 changed).
- **What:** a new optional `RouteDef.carveZones?: CarveZoneDef[]` (`{ from, to, floor?, cutFade?, side? }`, road
  metres). Inside a zone the carve's level ground reaches at least `floor` metres from the centreline, and cuts rise
  to the land over `cutFade` metres instead of `min(5 + 0.9 x height, 45)`; both blend back over 10 m past each end,
  on the zone's side (`'left'`, `'right'` or both). `Track.computeCarve()` precomputes it per sample and side into
  three small `Float32Array`s (after the widths, and again after the run-off), so `terrainHeight` costs one array
  read more.
- **Why:** the Everest cave is a trench the carve cuts through the spur; E5 gives it near-vertical walls and a floor
  as wide as the Blue Cathedral (96 m), and keeps the Sky Ledge's 45 m cut a sheer rock wall (CITY.md 6.2).
- **Inert by default:** without `carveZones` the arrays stay empty, `terrainHeight` takes exactly the old path (same
  edge, same fade), and nothing else reads them. No other city sets the field. The arrays hold the extra width
  past the usual edge, so a zone that touches no sample leaves every height bit for bit as it was (pinned in
  `tests/cities/everest.test.ts` on a copy of Japan's lake route, 10,000 samples). Measured on the sprint: the gates'
  apexes are unchanged with and without the zones (6.63 and 8.48 m).
- **Fallback:** remove the `carveZones` line from `everest-windhorse`; the cave then uses the default trench
  (CITY.md 6.3).

## P2

### E3: `CityArt.light` (a city's light for where the camera is)

- **Files:** `src/cities/artTypes.ts` (one optional member, 4 lines), `src/game/world.ts` (9 lines added, 1 changed).
- **What:** `CityArt.light?(atm, camera, track)`. `World` keeps the city art's `light` and a `fresh` flag that
  `setTime` sets after evaluating the atmosphere. At the top of `update`, before the backdrop, the sky and the extras,
  it calls `light` once if `fresh`, then clears the flag. So photo capture and the benchmark, which call `update`
  without `setTime`, never apply it twice. Everest's `caveLight` (`art/light.ts`) uses it for the Blue Cathedral's
  light (CITY.md 6.7).
- **Why:** inside the cave the sun is switched off, the fog turns teal and the exposure and bloom rise; outside the
  mouth they fade back as the eye adapts. The sky, the fog and the post effects all read `world.atm`, so the change
  has to happen to `atm` before they do.
- **Inert by default:** a city without `light` (Japan) takes exactly the old path: the flag is set and cleared and
  nothing else runs; `atm` is untouched. The P2 test block checks that `cityArt('japan').light` is undefined and that
  `caveLight` leaves a freshly evaluated `atm` bit-identical anywhere outside the cave.
- **Fallback:** remove the `light` line from `src/cities/everest/art.ts`; the cave's emissive ice still carries it
  (CITY.md 6.7, "Without E3").

## P3

(No engine changes yet.)

## P4

### E14: `CityKit.gantry` (the gantry beam's clearance)

- **Files:** `src/cities/types.ts` (one optional member, 2 lines), `src/world/gantry.ts` (an import, a 4-line
  `gantryClear(city)` helper, `CLEAR` exported, one line changed in `buildGantry`).
- **What:** `CityKit.gantry?: { clear?: number }`, the start and finish beams' underside over the road. `buildGantry`
  reads `gantryClear(track.def.city)`, which is the kit's `gantry.clear` or `CLEAR` (5.8 m).
- **Why:** Everest's board sits at 8.5 m so the summit shows under it from the front row (LANDMARKS 12.1, CITY.md
  8.2 change 9). Everest's `kit.ts` sets `gantry: { clear: 8.5 }`.
- **Inert by default:** a kit without `gantry` gets 5.8 m, the old constant, so every other city's gantry is built
  exactly as before. The P4 test block pins 5.8 for every other city.
- **Fallback:** drop the `gantry` line from Everest's `kit.ts`; the board then hides the summit's tip from the front
  row's chase camera.

## P5

(No engine changes yet.)

## P5b

None: the glacier and the furniture use only the built API and P4's look core.

## P6

### E16: `SceneryKit.pick`'s seventh argument, `roadDist`

- **File:** `src/world/sceneryLayout.ts` (one argument added to the one `kit.pick(...)` call),
  `src/cities/types.ts` (one optional parameter and two comment lines on `SceneryKit.pick`).
- **What:** `placeScenery` already computes `rd`, the banding distance to the route's centre line on its 16 m field
  (the far band is `rd >= 150`); it now passes it as `pick`'s seventh argument. The type gains `roadDist?: number`.
- **Why:** ATMOSPHERE 3.2's far band: past 150 m Everest grows no small kinds, and boulders and snowrocks thin to
  0.6, which keeps far cells to one or two kinds (about 10 fewer instanced draws at the windhorse grid, CITY.md 9.2).
- **Inert by default:** the argument is extra; Japan's `pickKind` takes six parameters and never reads a seventh, and
  nothing else about placement changes (same cells, same hashes, same order). The Everest test block checks it:
  Japan's scatter on both its routes is item-for-item identical to a copy of the kit whose `pick` is called with
  six arguments only.
- **Fallback:** revert the one argument; Everest's `pick` then sees `roadDist` undefined and keeps the near weights
  everywhere (CITY.md 2.3).

## P7

None. Summary of what Everest changes in the engine, all optional fields with inert defaults, each in its own
commit and section above:

| # | Owner | Files | Default |
|---|---|---|---|
| E3 `CityArt.light` | P2 | `src/cities/artTypes.ts`, `src/game/world.ts` | absent: nothing called, `atm` untouched |
| E5 `RouteDef.carveZones` | P1 | `src/world/track.ts` | absent: the carve is bit for bit the old one |
| E14 `CityKit.gantry` | P4 | `src/cities/types.ts`, `src/world/gantry.ts` | absent: 5.8 m |
| E16 `SceneryKit.pick`'s `roadDist` | P6 | `src/cities/types.ts`, `src/world/sceneryLayout.ts` | the extra argument is ignored |

The share measurement's bare build (`VITE_EVEREST_BARE=1`, CITY.md 12.1) lives in Everest's own `art.ts` and
`scenery.ts`, not in the engine. Not taken (Tier 2, CITY.md 12.4): E1, E2, E4, E6-E13, E15.

