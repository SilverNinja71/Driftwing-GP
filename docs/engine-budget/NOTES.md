# Engine budget: notes

What the shared engine costs per frame before any city art, what was cut, and how it was measured.

## How it was measured

- `npm run build`, then `node scripts/frame-breakdown.mjs --plan docs/engine-budget/plan-japan.json --dist dist --out <dir>`.
- The tool counts exactly one frame (the main view, the sun's shadow map and the post effects) and
  splits it by pass and by part of the scene. Its totals match `measure.mjs`.
- Muted headless Chromium with software GL (SwiftShader), 1280×720.
- Grid shots pause the race 4 frames after the start (all six cars in view). Mid-race shots put the
  player at 1500 m.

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

## Before and after (base ca48cfd vs claude/engine-budget, same tool, same shots)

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

Japan, Medium grid by part, after: trees 8 calls / 283k, terrain 14 / 138k, road 19 / 47k,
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

1. Trees, shrubs and rocks (src/world/scenery.ts): with multi-draw, one batched mesh per region of
   cells, culled tree by tree, about 8 calls instead of 110 at the grid. The per-cell switch to the
   simple trees, the colours, matrices and shadow sets are unchanged. Without multi-draw, or if a
   city's shapes can't share a batch, it draws as before. The switch distance per kind and the
   caster kinds each come from one function, ready for a kit's `lodAt` / `casters`.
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

- Batched trees: scenery update 0.10 ms mean at the grid, 0.34 ms mid-race; the batches' own culling
  0.04 / 0.17 ms. Cells: 0.22 / 0.26 ms. BatchedMesh's built-in per-tree culling was too slow (2 ms)
  and is off.
- Terrain: index rewrites when chunks enter or leave the view, about 0.7 per frame while driving,
  uploading only from the first changed chunk on.

## For cities

- Nothing to change. New optional hooks: `TerrainBuild.update`, `RoadBuild.update`, and
  `buildScenery(..., { batched })`. `buildShadowProxies(meshes)` (src/world/shadowProxy.ts) is there
  for a city with long static shadow casters of its own; `viewCull(meshes)` for long static meshes
  that don't cast.
- A city whose scenery shapes differ in attributes (one with uv, one without) falls back to cells.
- Amazon's `perTree` path can sit beside the batched one: a kit's `perTree` first, else batched where
  multi-draw exists, else cells.

## Cells or batched trees: headless timing

Japan, Medium, 160×90 pixels (where the cost per draw counts most), paused, best of 3 runs of 40
frames, two passes in opposite orders, software GL (SwiftShader), one browser at a time:

| ms per frame | cells | batched |
|---|---|---|
| Start grid | 246, 278, 281 | 291, 295 |
| Mid-race | 177, 177, 201 | 178, 184 |

Batched is not faster here: about 5% slower at the grid, even mid-race. In WebGL, three.js's
multi-draw issues one draw per visible tree (its merged, instanced form is WebGPU-only), and ANGLE
runs multi-draw as a loop on most backends. So the 8 batched calls can be thousands of driver
draws, against the cells' ~110 instanced ones. Software GL is not a real GPU: see AB-REAL-GPU.md
for the owner's check on a real one.

**Decision (lead): cells are the default.** Batched draws only with `?scenery=batched` in the
address (and multi-draw). Note that `renderer.info` (and so `measure.mjs` and
`frame-breakdown.mjs`) counts a whole multi-draw as one call, however many draws it makes inside:
the batched path's low call count hides its real cost.

## Reference numbers for cities (cells, the default), Japan, Medium

| Shot | Whole frame | Not cars | Trees (main view) |
|---|---|---|---|
| Start grid | 361 calls / 861k | 184 / 715k | 110 / 387k |
| Mid-race (1500 m) | 158 / 583k | 128 / 558k | 53 / 209k |
| Title | 193 / 438k | 96 / 349k | 33 / 78k |

With `?scenery=batched` (same build, same run): grid 259 / 758k, mid-race 112 / 518k, title
165 / 369k. In `frame-breakdown.mjs` a shot's `"scenery": "batched"` field adds the switch.
