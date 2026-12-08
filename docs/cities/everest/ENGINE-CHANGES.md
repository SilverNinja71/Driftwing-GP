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

(No engine changes yet.)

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

