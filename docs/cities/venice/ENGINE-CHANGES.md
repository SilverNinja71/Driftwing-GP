# Venice: engine changes

Venice changes the shared engine in two places, each a new optional field whose absence changes nothing for
other cities. It also asks the lead for two ambience beds.


**Status (8 December): EC1 and EC2 are taken into the base** (commit f165044 on the lead's branch, byte-identical); the lead also added `SceneryKit.minItems`, which Venice sets. The two beds are noted by the lead.
## EC1: humped bridges

- **Files:** new `src/world/humps.ts` (`HumpDef`, `humpParts`, `humpProfile`, copied from the design's
  `sim/track.ts`); `src/world/track.ts` (`RouteDef.humps?: HumpDef[]`, and a loop in `Track.computeHeights`).
- **What it does:** after the road heights are smoothed and grade-limited, and before the bridge flags, each hump
  adds its profile (straight ramps of `grade`, a crest arc and two sag arcs, `rise` metres high) round the road
  sample nearest its `at`. On an open route the samples past either end are skipped.
- **Default:** no `humps`, no change. `tests/cities/venice.test.ts` (P1) checks that Japan's routes with
  `humps: []` keep exactly the heights they had.
- **Why:** Venice's stone bridges are short, steep humps (R2's crest 7.5 m, R3's 4.1 m, the Ponte dei Fanali's
  4.0 m). The engine's ±24 m smoothing and 13 % grade limit would flatten them into long slopes, and the
  contract's crest ramps (R2, R3) need the real crest to throw the car.

## EC2: dressed spans

- **Files:** `src/world/track.ts` (`RouteDef.dressedSpans?: { from: number; to: number; dress: string }[]`, the
  shape FRAMEWORK §1.3 planned); `src/world/roadMesh.ts` (the bridge-pillar loop skips samples inside a span).
- **What it does:** the road mesh draws no 1.6 m pillars under a bridge inside a span. Everything else about the
  bridge (deck, underside, barriers, the bridge flags physics reads) is unchanged.
- **Default:** no `dressedSpans`, every pillar as before.
- **Why:** Venice dresses its bridges itself (stone arches, the Ponte Grande, the timber Ponte di Legno, the
  causeway's brick arcade). Engine pillars would poke through the arches and the arcade's bays.
- If the framework lands its own field first, Venice uses it and this one goes.

## Request: two ambience beds (the lead's to make)

`CityAudio.places` names `venice_canal` (the circuit) and `venice_lagoon` (the sprint), so the game looks for
`public/audio/amb_venice_canal` and `amb_venice_lagoon`. Until they exist the synthesized water and wind beds
play at full level, which is the shipping fallback. Venice never edits `scripts/gen-sfx.ts` or
`public/*/index.json`; the two entries for `SOUNDS` are (ATMOSPHERE §10.3):

```ts
{
  id: 'amb_venice_canal', seconds: 20, loop: true, use: 'Venice: the canals (Laguna d\'Oro)',
  prompt: 'Narrow Venetian canal ambience in the evening: water lapping gently against old stone walls and wooden mooring poles, a small boat\'s hull knocking softly, distant footsteps on stone, faint far-off church bells, swallows. No music, no voices.',
},
{
  id: 'amb_venice_lagoon', seconds: 20, loop: true, use: 'Venice: the lagoon and the causeway (Ponte Lungo)',
  prompt: 'Open lagoon waterfront ambience: wide calm water slapping a stone quay, distant motorboats and a waterbus passing, seagulls calling, a light sea breeze, a faint crowd murmur far away. No music.',
},
```
