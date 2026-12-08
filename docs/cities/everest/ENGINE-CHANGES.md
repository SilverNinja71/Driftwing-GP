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

(No engine changes yet.)

## P5

(No engine changes yet.)

## P5b

(No engine changes yet.)

## P6

(No engine changes yet.)

## P7

(No engine changes yet.)

