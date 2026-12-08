# Engine budget: notes

What the shared engine costs per frame before any city art, what was cut, and how it was measured.

## How it was measured

- `npm run build`, then `node scripts/frame-breakdown.mjs --plan docs/engine-budget/plan-japan.json --dist dist --out <dir>`.
- The tool counts exactly one frame (the main view, the sun's shadow map and the post effects) and
  splits it by pass and by part of the scene. Its totals match `measure.mjs`.
- Muted headless Chromium with software GL (SwiftShader), 1280×720.
- Grid shots pause the race 4 frames after the start (all six cars in view). Mid-race shots put the
  player at 1500 m.

## What the branch draws now, Japan, Medium (one build, one run)

Trees, shrubs and rocks are drawn **tree by tree** by default (`perTree`, src/world/sceneryTrees.ts),
for every city. `?scenery=cells` or `?scenery=batched` in the address picks one of the other two
ways, to compare them. Calls / triangles; not counting the cars in brackets; "trees" is the
scenery in the main view (its shadow copies add 3-4 calls and 37-47k triangles on every path):

| Shot | perTree (default) | cells | batched |
|---|---|---|---|
| Start grid | 267 / 679k [90 / 533k] | 361 / 861k [184 / 715k] | 259 / 757k [82 / 611k] |
| Trees alone | 16 / 205k | 110 / 387k | 8 / 283k |
| Mid-race (1500 m) | 120 / 567k [90 / 542k] | 177 / 684k [147 / 659k] | 114 / 610k [84 / 585k] |
| Trees alone | 14 / 148k | 71 / 265k | 8 / 191k |
| Title | 172 / 364k [75 / 275k] | 194 / 438k [97 / 349k] | 165 / 369k [68 / 280k] |
| Trees alone | 12 / 8k | 34 / 78k | 5 / 13k |

With perTree, Japan without the cars fits the budget of about 200 calls and 625k triangles at the
grid and mid-race. A batched call is a multi-draw: `renderer.info` counts it as one call however
many draws it makes inside (one per visible tree in WebGL), so its low count hides its real cost.

## First look (base 38a8bf8, Japan, "Golden Gates", before the pause fix)

| Shot | Calls | Triangles | Cars (calls / tris) | Not cars (calls / tris) |
|---|---|---|---|---|
| Medium, grid | 353 | 992k | 180 / 148k | 173 / 844k |
| Medium, mid-race | 173 | 759k | 30 / 25k | 143 / 734k |
| Low, title | 175 | 485k | 97 / 89k | 78 / 396k |
| Medium, title | 207 | 618k | 97 / 89k | 110 / 530k |
| High, title | 374 | 1.35M | 134 / 119k | 240 / 1.23M |

Medium, grid, the parts that aren't cars:

| Part | Main view | Shadow map |
|---|---|---|
| Trees, shrubs, rocks | 97 calls / 363k | 4 / 49k |
| Terrain | 23 / 215k | 0 |
| Post effects | 21 / 0 | — |
| Road, barriers, gates | 11 / 79k | 5 / 42k |
| City props (houses) | 5 / 62k | 1 / 26k |
| Sky, far mountain, water | 3 / 7k | 0 |

Medium, mid-race: trees 53 / 209k, terrain 30 / 298k, road 15 / 82k (+ 5 / 42k in the shadow map).

On High, the ambient-occlusion pass draws the scene a second time, so the main view counts double.

The shadow map was already lean apart from the cars: at the grid, 60 of its 70 calls are cars.

## Before and after (base ca48cfd vs claude/engine-budget, measured before perTree)

The "after" columns were measured when the branch drew the trees batched; with today's default
(perTree) the grid is about 8 calls more and 78k triangles fewer (table above).

Japan, "Golden Gates" (calls / triangles; "not cars" leaves out every car's draws, main view and shadow):

| Shot | Before | After | Not cars, before | Not cars, after |
|---|---|---|---|---|
| Medium, grid | 372 / 1,008k | 259 / 757k | 195 / 862k | 82 / 611k |
| Medium, mid-race | 173 / 759k | 112 / 518k | 143 / 734k | 82 / 493k |
| Medium, grid, night (22:00) | 371 / 1,010k | 259 / 765k | 194 / 864k | 82 / 619k |
| Medium, mid-race, night | 172 / 724k | 111 / 483k | 142 / 700k | 81 / 458k |
| Low, title | 176 / 485k | 154 / 299k | 78 / 396k | 56 / 211k |
| Medium, title | 207 / 618k | 165 / 369k | 110 / 529k | 68 / 280k |
| High, title | 374 / 1,346k | 252 / 822k | 240 / 1,228k | 118 / 703k |
| Low, grid | 310 / 637k | 247 / 471k | 133 / 491k | 70 / 325k |
| High, grid | 732 / 2,753k | 440 / 2,114k | 438 / 2,520k | 146 / 1,881k |

Japan, Medium grid by part, after (trees batched then): trees 8 calls / 283k, terrain 14 / 138k, road 19 / 47k,
post effects 21, city props 5 / 61k; shadow map apart from cars 9 calls / 72k (road 3 / 4k).

Madrid ("Hora Dorada", and "Noche de La Caldera" at night), on claude/city-madrid ce4b396 with this
branch merged in locally:

| Shot | Before | After | Not cars, before | Not cars, after |
|---|---|---|---|---|
| Medium, grid | 333 / 1,092k | 300 / 847k | 156 / 946k | 123 / 700k |
| Medium, mid-race | 142 / 719k | 126 / 449k | 112 / 694k | 96 / 425k |
| Medium, night grid | 284 / 634k | 272 / 502k | 107 / 488k | 95 / 356k |
| Low, title | 153 / 398k | 148 / 211k | 56 / 309k | 53 / 124k |
| High, title | 232 / 755k | 228 / 391k | 102 / 640k | 96 / 275k |

Madrid's own city meshes (districts and "fabric", 26 calls at the grid) are the city's to cut.

## What the night costs

Nothing extra in draws. Japan at 22:00 draws the same calls as by day (259 vs 259 at the grid),
and Madrid's night circuit draws fewer than its day route. The night's own pieces (glows, lamps) are
a call or two. Headlights are lights in the shader, not draws. Post effects are the same 21 calls by
day and night.

## What changed

1. Trees, shrubs and rocks: drawn tree by tree by default for every city (src/world/sceneryTrees.ts,
   from the Amazon's branch): one instanced mesh per kind and level of detail, refilled with just
   the trees in view, each at its own level of detail. The refill is spread over two frames: each
   frame refills half the kinds (split by tree count) and keeps the other half, filled the frame
   before; a camera that moved or turned past the refill's margins refills every kind at once.
   About 16 real draws at Japan's grid instead of 110. The two other ways stay behind the address:
   `?scenery=cells` (an instanced mesh per 160 m cell and kind, today's picture exactly) and
   `?scenery=batched` (a few BatchedMesh multi-draws, culled tree by tree; needs multi-draw, else
   cells). A kit's `lodAt` and `casters` work on all three.
2. Terrain (src/world/terrainMesh.ts): each merged mesh leaves out the 128 m / 512 m chunks off
   screen by rewriting its index buffer, and draws far chunks coarser only where the error stays
   under half a pixel (border rings stay full resolution, so no cracks). Near chunks are merged into
   1024 m groups (was 512 m): fewer calls, no extra triangles. Road-carved, gorge and shoreline
   chunks always keep full detail. Level 0 is byte-identical to before.
3. Road (src/world/roadMesh.ts, shadowProxy.ts, viewCull.ts): barriers, posts and pillars cast
   their shadows through shadow-only copies in 512 m pieces (42k shadow triangles down to about 4k);
   the road surface and barriers draw only the runs of triangles in view.

## Checks of the picture

- Same-frame A/B (render one frame with the change off, twice, then on): the road changes give 0
  differing pixels at the grid, mid-race, 06:30, 12:00, 19:00, 22:00, the High title and a glide 20 m
  up. With the road's shadow copies hidden, the same frame differs in 2,848 pixels, so the test sees
  shadows. The terrain change: 0 differing pixels at the grid at all four hours, the glide, a long
  lens and the Low title; at most 74 pixels by at most 8 levels elsewhere (far shore).
- Run-to-run screenshots differ as much between two runs of the old build as between old and new
  (clouds, wind sway and the title camera move with time).

## CPU per frame (Medium, main thread)

- Trees: see "Tree paths: CPU" below for all three paths, standing, driving and on a 4x slower CPU.
  BatchedMesh's built-in per-tree culling was too slow (2 ms) and is off; the batched path culls its
  cells itself.
- Terrain: index rewrites when chunks enter or leave the view, about 0.7 per frame while driving,
  uploading only from the first changed chunk on.

## For cities

- Nothing to change: every city's scenery draws tree by tree. New optional hooks:
  `TerrainBuild.update`, `RoadBuild.update`, and `buildScenery(..., { batched, perTree })`. `buildShadowProxies(meshes)` (src/world/shadowProxy.ts) is there
  for a city with long static shadow casters of its own; `viewCull(meshes)` for long static meshes
  that don't cast.
- Measure with the default (perTree). To compare, add `"scenery": "cells"` or `"scenery": "batched"`
  to a shot in `frame-breakdown.mjs`'s plan.
- With `?scenery=batched`, a city whose scenery shapes differ in attributes (one with uv, one
  without) falls back to cells.

## Cells or batched trees: headless timing

Japan, Medium, 160×90 pixels (where the cost per draw counts most), paused, software GL
(SwiftShader), one browser at a time. Each value is the best of 3 runs of 40 frames; two passes, in
opposite orders, so two values per cell:

| ms per frame | cells | batched |
|---|---|---|
| Start grid | 281, 278 | 291, 295 |
| Mid-race | 177, 201 | 178, 184 |

Batched is not faster: about 5% slower at the grid, and mid-race is a tie. In WebGL, three.js's
multi-draw issues one draw per visible tree (its merged, instanced form is WebGPU-only), and ANGLE
runs multi-draw as a loop on most backends. Software GL is not a real GPU: AB-REAL-GPU.md is the
owner's check on one.

## Earlier reference numbers (cells, the default before perTree), Japan, Medium

| Shot | Whole frame | Not cars | Trees (main view) |
|---|---|---|---|
| Start grid | 361 calls / 861k | 184 / 715k | 110 / 387k |
| Mid-race (1500 m) | 158 / 583k | 128 / 558k | 53 / 209k |
| Title | 193 / 438k | 96 / 349k | 33 / 78k |

With `?scenery=batched` (same build, same run): grid 259 / 758k, mid-race 112 / 518k, title
165 / 369k. In `frame-breakdown.mjs` a shot's `"scenery": "batched"` field adds the switch.

## Tree paths: CPU

Japan, Medium, main thread: the scenery's own work each frame (its update, plus a batch's culling
before its draw), mean / 95th percentile in ms over 60 frames (40 on the slowed CPU), one build,
paths alternated. Driving is the race running with 1/30 s steps; "4x slower" is Chromium's CPU
throttle, standing in for a slow laptop. Software GL shares the CPU, so single frames are noisy.

| ms | perTree (default) | cells | batched |
|---|---|---|---|
| Grid, standing | 0.15 / 0.4 | 0.11 / 0.2 | 0.12 / 0.5 |
| Grid, driving | 0.38 / 1.3 | 0.08 / 0.2 | 0.29 / 0.5 |
| Mid-race, driving | 0.32 / 1.0 | 0.29 / 0.2 | 0.31 / 1.1 |
| Grid, driving, 4x slower | 0.88 / 3.0 | 0.31 / 1.0 | 1.17 / 3.5 |
| Mid-race, driving, 4x slower | 1.10 / 3.3 | 0.49 / 2.2 | 1.54 / 4.6 |

The two-frame refill flattens perTree's worst frames on the slowed CPU: the 95th percentile was
4.3 ms (grid) and 5.9 ms (mid-race) when every kind refilled on the same frame. perTree costs about
0.6 ms more than cells per frame on the slowed CPU; it saves 94 real draws and 182k triangles at
Japan's grid.

## The Amazon: two-frame refill against the original

One build with both versions of sceneryTrees.ts, the Amazon's own Medium shots (its
measure-plan.json), "Golden Canopy", paths alternated. Calls and triangles are the same: both draw
the same trees (grid 174 / 519k against 191 / 536k, which is the rivals' spread at that moment; alley,
stair, leap, lagoon at night and storm match within 1 call and 2k triangles). The scenery's CPU, mean / 95th percentile in
ms:

| ms | two-frame (now) | original |
|---|---|---|
| Alley (s 400), standing | 0.12 / 0.2 | 0.13 / 0.4 |
| Alley, driving | 0.17 / 0.4 | 0.16 / 0.3 |
| Grid, driving | 0.18 / 0.3 | 0.19 / 0.4 |
| Alley, driving, 4x slower | 0.75 / 1.9 | 0.94 / 5.0 |
| Grid, driving, 4x slower | 0.68 / 1.7 | 0.82 / 3.1 |
