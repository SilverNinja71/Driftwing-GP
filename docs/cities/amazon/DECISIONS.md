# Sumaúma Falls: design decisions

Each build package records its design decisions and measurements in its own section.

## P1

**Files.** `places.ts`, `terrain.ts`, `land.ts`, `points.ts`, `routes.ts`, `roadDist.ts`, `checks.ts`, `sky.ts`,
`audio.ts`, `events.ts`, `radio.ts`, `kit.ts`, `index.ts`, the stubs `trees.ts`, `riverside.ts` and `art.ts`, the two
registry lines, and P1's test block. `docs/cities/amazon/p1/gen-places.ts` writes `GATE_LINES` and `ROOT_FINS` into
`places.ts` (re-run it if a route moves).

Decisions:
- **The height function** is LAYOUT 3.4's prototype, ported as is with CITY 4.1's changes; every height of CITY 4.2
  comes out within 0.01 m. The channels live in `places.ts` (`GORGE_CHANNEL` is the gorge's polyline; `GORGE` is
  the head pit as CITY 2.4 names it).
- **Zones and biomes.** `zoneAt` gives the seven zones; the kit's biome is `clearing` inside 85 % of a clearing's
  radius. The Mother Tree's glade makes (78, −508) a `clearing` to the kit (CITY 4.2's table still calls it terra:
  its zone is).
- **Themes** are `canopy` and `varzea` (CITY 5.1/5.2), not routes.json's `forest`. The circuit's gate uses
  routes.json's exact launch and landing x (−344.26, −115.74), which CITY rounds.
- **`roadDist`** measures to the centre lines of both routes, the sprint's run-off included (its legs re-walked as
  Track does). Distances are whole metres, bilinear between 4 m cells; worst error against brute force over 1,000
  points is 1.96 m (most of it the V of the distance at the line itself). It builds in about 100 ms in Node.
- **Check entries** (`checks.ts`, `CHECK_KINDS`, `CHECK_SIZES`) follow CITY 7.2, with these changes:
  - Lily Lagoon's two poles stand on the old jetty's piles, in the flooded forest's water: `water: true`.
  - The Caiman Steps pool's sandbar lies wholly under the Canopy Stair's deck (in plan inside the corridor), so it
    has no caiman check disc: P5's caimans there should be swimmers (or none).
  - The Hollow's fifth flange (up the shell's top) is in `ROOT_FINS` with `onShell: true` and has no ground discs.
  - `ROOT_FINS`: 38 alley fins (8–16 m long, 2–6 m tall, ≥ 4.6 m beyond the corridor of **both** routes, none on
    the right bank at sprint 588–630, which is the Hollow Jump's crowd spot) plus five flanges. Yaw is
    `FixedProp.rot`'s: the fin runs along (cos yaw, −sin yaw).
  - **Not placed by the engine's placer** (its own 0.5 m margin over check-world's 4 m drops fixed props inside it, so
    neither check-world nor the tree placer sees them): the three platform trunks (4.15 m out), the north jaguar
    (4.2 m), the Leap's two poles (4.4 m). They are legal (≥ 4 m) and P1's test holds them to it.
  - **Open problem: the Brink anchors** (r 2.8 at CITY 2.4's spots) stand 2.9 m beyond Brink Bridge's corridor, under
    the 4 m rule. They are behind the bridge's wood rail while `BRINK_OPEN` is false. Moving them is P2/P4's call
    (or the lead's, to accept); P1's test pins them at > 2.5 m.
- **The stub kit** has three kinds (tree, shrub, rock) with a plain pick by biome, because the shared tests
  (`scenery.test.ts`, `scenery-float.test.ts`) need over 1,000 scenery items and some rocks and shrubs on every route.
  **P6: the six kinds must still include `rock` and `shrub`, or those shared tests fail** (ATMOSPHERE's six kinds
  have `rock` but no `shrub`; the understory could be named `shrub`, or the lead asked).
- **Tests and imports.** P1's block imports what it needs right above it as `p1`-prefixed namespaces and uses the
  test context's `expect`, so other blocks can import freely without clashing names.
- **Timing tests** take the best of three builds (a loaded machine made the first, cold build of the sprint 323 ms).
- **Time trials' expected targets** (GAMEPLAY 1.5, for the lead to compare): canopy [131500, 118500, 109500, 102000],
  várzea [136000, 122500, 113000, 105500].

**M1 runs** (8 December, the stub kit's build, Medium, `maxdt=0.5`, `autopilot=1`): `amazon-golden-canopy` reached
racing 9.7 s after Drive and the pilot won in 1:47.85; `amazon-firefly-night` reached racing in 10.4 s and the pilot
won its five laps in 4:30.99. No page or console errors. `scripts/playtest.mjs` always races the game's first event
(Japan's), so it doesn't exercise the Amazon; it was not run. Shots: `/home/user/shots-p1/m1-*.png`.

**Base measurement** (CITY 13.2, 8 December): stub art, `pick` returning `null` everywhere (a separate build, the
committed stub kit unchanged), no landmarks; `docs/cities/amazon/measure-plan.json`'s views, 1280 × 720, through
`scripts/measure.mjs`. Draws / triangles of the whole frame (`post.frameInfo`). `grid` places the player at s 0 and
then runs 12 frames, so its camera is at about road 240 with the field just ahead; `pack` caught the player at road
482 (in 300–620). No errors in any shot. Shots: `/home/user/shots-p1/base/`.

| View | Medium base | Medium cap − base | Low base | Low cap − base | High base | High cap − base |
|---|---|---|---|---|---|---|
| grid | 147 / 508 k | 53 / 117 k | 192 / 458 k | -17 / -98 k | 209 / 1184 k | 101 / -284 k |
| pack | 236 / 533 k | -36 / 92 k | 229 / 463 k | -54 / -103 k | 385 / 1065 k | -75 / -165 k |
| alley | 83 / 335 k | 117 / 290 k | 73 / 279 k | 102 / 81 k | 133 / 767 k | 177 / 133 k |
| stair | 114 / 407 k | 86 / 218 k | 104 / 341 k | 71 / 19 k | 144 / 894 k | 166 / 6 k |
| leap | 110 / 365 k | 90 / 260 k | 101 / 320 k | 74 / 40 k | 138 / 754 k | 172 / 146 k |
| lagoon-night | 238 / 375 k | -38 / 250 k | 227 / 320 k | -52 / 40 k | 396 / 817 k | -86 / 83 k |
| storm-stair | 99 / 516 k | 101 / 109 k | 88 / 386 k | 87 / -26 k | 165 / 1316 k | 145 / -416 k |

**Against the lead's budget update (8 December, 01:36).** The brief's absolute caps are on hold; the Amazon keeps its
own share within CITY 13.1 (about 85 draws and 285 k a view; the forest ≤ 50 draws and 200 k with shadows) and its
Medium totals at or under Japan's same views. Japan measured in the same run (full city, Medium):
`japan-golden-gates` grid 238 draws / 1010 k, pack 243 / 951 k.
- Room up to Japan's totals over the Amazon's base: **grid 91 draws / 502 k**,
  **pack 7 draws / 418 k**. Triangles have room for the full 285 k share
  everywhere; **draws at `pack` do not**: the base there is already 236 draws (the five rivals bunched in
  view, their shadows and tyre effects), so the Amazon's 85-draw share would take `pack` to about
  321, over Japan's 243.
- `lagoon-night` is also a heavy base (238 draws on Medium, 396 on High) with only stub
  art in view: the night's headlights and post passes; worth a look by the lead.
- Under the old absolute caps, the Medium shares (cap − base) at `grid` (53 draws, 117 k) and `pack` (−36 draws,
  92 k) were far under 70 draws / 220 k; `lagoon-night` too (−38 draws). So: **P6's forest cannot have 200 k at the
  grid or the pack under the old caps**; under the update it can, if the draws stay inside Japan's totals at `pack`.
- Low's base is already over Low's old draw cap at `grid`, `pack` and `lagoon-night` (192, 229, 227 against 175).


## P2

**The API** (`art/core.ts`, tag `amz-p2-api`) is section 3.4's, frozen. Additions, none of which change a signature:
- every Kit helper takes its options first: `kit.box({ tint, cell, mat? }, w, h, d, x, y, z)`; `ShapeOpts` is
  `PartOpts` plus `mat` (default solid; `cards` default leaf). The rest of each tuple is `lm/geo.ts`'s signature.
- `PartOpts.tint` may also be a colour function `(x, y, z, nx, ny, nz) => hex` per triangle, in the part's own
  frame (as `lm/geo.ts`'s `Col`); `moss` (normal-y threshold) bakes LANDMARKS 2.5's moss; `uv: 'world' | 'keep'`.
- `kit.at(matrix | null)` places every later add (a part builds in its own frame, then `at` puts it in the world);
  `kit.preset` is the quality (Low skips fringe cards: `kit.cards` draws nothing on Low).
- exported helpers: `hash`, `rng`, `V`, `limbPath`, `placeAt`, the raw shapes (`tubeGeo`, `blobGeo`, `finGeo`,
  `cardGeos`, `sagPath`, `prismGeo`, `latheGeo`), `MergeKit` (a Kit that counts and merges; tests use it),
  `partLod`, `nextLod`, `distToBounds`, `DISTRICT_BOUNDS` (from `places.ts`'s `DISTRICTS`), `CELL_TILE`.
- `art/materials.ts` exports `amzMaterials()` (a fresh solid/leaf/glow set over the shared atlases; the caller
  disposes it), `art/atlas.ts` exports `amzAtlases()`, the three painters and `PAINT_MS`.

**Cells.** `CELL` names all 46 `amz-atlas` cells (LANDMARKS 2.3's table, row by row, plus `plain` = 45, white) and
the 12 `amz-leafs` cells as `leaf*` (`leafKapok` 0 … `leafFloss` 11). Detail cells are light greys, so the vertex
colour (`tint`) gives the hue; the hull, stripe, row 4 (glows), the corner board and the streamer cells carry their
own colours and want a white tint. The textures are linear (no sRGB decode), so a grey multiplies directly; coloured
cells are painted pre-linearised. Default cell: `plain` (solid), `leafFill` (leaf).

**UVs.** Solid geometry gets uv in tiles from its world position by each face's main axis (tile metres per cell in
`CELL_TILE`, default 2 m); leaf geometry with its own uv (cards, streamers) keeps it over the whole cell; blobs use
world uv. The shader wraps uv inside the cell with `textureLod`, the mip level clamped to 4.

**Materials.** `amz-leaf` copies the scenery material's leaf light instead of importing `world/scenery.ts` (that
import would loop through every city's art), and changes the sway law: the districts are merged in world space, so
`aSway·y²` would swing a 150 m crown by metres; the reach is `aSway · 0.45 m`, phased per vertex. The night is
the world's `uLights` (CITY.md's `uNight`). The glow quads compute their radial falloff in the shader instead of a
64² texture (one texture fewer).

**Districts.** One merged mesh per material per LOD per district, all three LODs built at load (the giants take
about 0.1 s in Node). Glows come from each district's LOD0 build only. The LOD distance is from the camera to the
district's bounds (x, z). Shadow focus is the camera position (extras get no focus); the shadow-only copy is LOD1 on
layer 7, and the nearest two districts within the preset's shadow extent cast. Main meshes receive shadows.

**Giants** (`art/giants.ts`, ported from `lm/trees.ts`). Cards are single-sided (the leaf material is two-sided), so
the LOD0 counts are a little under LANDMARKS' (within 10 %). Measured triangles (LOD 0 / 1 / 2): Mother Tree
7,281 / 1,775 / 312 (solid 2,751, leaf 4,530 at LOD0); Turnstile Tree 3,904 / 896 / 180; Sentinel 3,904 / 896 / 180.
The Mother Tree's pads are pulled in so the crown stays inside r 43 (top y 150.1); the Sentinel is the Turnstile
recipe with seed 61, scaled 1.15 across and 1.5 up, and its crown pads pulled in to 0.86 so the crown stays inside
r 30 (it measures 28.9 at LOD1; top 69.4 m over its ground; roots above ground inside r 12.2).

**Measured** (Medium, my shots in `/home/user/shots-p2/`): `grid` 239 draws, 669 k against P1's stub `grid` 240 draws,
693 k (the frames differ a little; the start district is still empty, so the delta is about 0); `landing`
198 draws, 646 k; `crown` 150 draws; `turnstile` (s 870) 123 draws. No errors in any shot. Atlases in the browser (software GL), first use: `amz-atlas` 31 ms, `amz-leafs` 3 ms, `amz-emit`
1 ms (caps 120 / 40 / 40).


## P3

- **Files.** `art/ruins.ts` (Sun Terrace and fig, jaguars, fire bowls, root fins), `art/falls.ts` (the rock frame),
  `art/flight.ts` (Leap and Lily dress, kicker dress, ring skins, closure lanterns); all `Part`s in 3.4's districts.
- **Positions come from P1's `checkProps`** (Leap blocks, poles and crowd discs, Lily poles, the Root Hop's roots) and
  from `Track` (fire bowls, kicker dress, closure), so the drawn dress and the checked dress are the same points.
- **The Leap's `look` lives in `PLANNED`** and `routes.ts` reads it into `wingGates[0]` (one line in P1's file), so
  there is one source of the numbers; `places.ts` is unchanged.
- **Triangles (LOD 0 / 1 / 2, measured by the test):** Sun Terrace + fig 3,680 / 1,236 / 220; each jaguar 596 / 262 /
  104; 32 fire bowls 5,504 / 3,072 / 0 (172 each with the corbel at LOD 0, 96 at LOD 1, none at LOD 2); 38 root fins
  2,546 / 1,330 / 0; the falls' frame 1,423 / 523 / 200; the Leap's dress 672; Lily's 728; kicker dress 720 (Hollow
  and Turnstile) + 96 (Causeway Step) + 120 (Root Hop); ring skins 208 each; closure lanterns 96. **Sprint total
  about 16.6 k at LOD 0, circuit 10.1 k**, over CITY.md's "about 12 k": the per-part counts it also asks for (bowls
  32 × 160, fins 40 × 70) already sum past 12 k. Only districts within 0.45 D show LOD 0, so a view never holds it all
  (the causeway's 5.5 k of bowls and the creek's fins are never at LOD 0 together).
- **Leaf cards are single-sided** in P2's Kit (the leaf material is double-sided), so the prototype's leaf counts
  are halved in the test's targets.
- **Jaguars:** LANDMARKS' 1.6 m-deep haunches reached 2.9 m from the centre; they are 1.25 m deep and 0.1 m further
  forward, and the tail's loop is a little tighter, so every vertex is inside r 2.5 (tested at all three LODs).
- **Fire bowls:** stations every 30 m from 2,600 (16 stations × 2 sides); the rim is `min(edge y, centre y) − 0.2`;
  the flame is a disc inside the bowl with the flame emit cell plus one glow quad; nothing rises above the rim.
- **Root fins** follow the ground along their length (every vertex is moved to the land's height), the tall end chosen
  by a hash. The Hollow's five butt flanges in `ROOT_FINS` are left to P4 (`flange: true`).
- **The falls' ledges follow the real face:** the face is a 60–70° slope (x 150: the 44 m contour at z −475, the 2.7 m
  one at z −455), not a wall at z −472, so each ledge's tread is placed on the terrain's contour at its height. P7's
  curtain at z −472 with a 2.7 m bow would sit inside that slope below about 30 m: **P7 should hang it on the face**
  (`faceZ()` in `art/falls.ts` gives the contour) or P1 should steepen the gorge head.
- **Streamers** are the leaf material's streamer cell (it sways), tinted in macaw chevron colours, and droop away from
  the road, so all of the Leap's dress (cloth included) stays ≥ 12.6 m from the glide line in plan (tested).
- **Ring skins** are the only P3 geometry over a flight zone's road: they are the rings. The engine doesn't draw rings
  yet, so the skin is what shows.
- **Lily jetty:** log piles every 6 m under the kicker band, broken boards 1.8 m under the road on both sides, ten
  4-triangle net floats per side.
- **Closure lanterns:** two 3 m poles just beyond the closure's reach, a lantern and a halo each (the `small` class).
- **Shots** (Medium, P2's look merged, no trees or spans yet; `/home/user/shots-p3/`, not in git): Leap lip 180 draws /
  611 k triangles; Causeway Step 198 / 576 k (the bowls' flames read as a dotted line down both edges); Turnstile
  bank 173 / 492 k; Hollow bank 188 / 509 k; Lily Lagoon at night 121 / 227 k. Whole frames, base included.


## P4

Spans, deck and arches (`art/spans.ts`, `deck.ts`, `casings.ts`, `arches.ts`), ported from `lm/arch.ts`.
- **Parts.** One district part per dressed span (`keepLod1`), one per deck stretch, one casing part per route
  and district, the Hollow (`creek`, both routes) and the Lianas (`causeway`: their 3,120-3,440 m lie at
  x 988-1,076, inside its bounds). Brink Bridge's two anchor trees are their own part (`brink-anchors`,
  `plateau`), so the bridge's count compares with 8.1's (which never held the trees).
- **Frames.** Modules are built in a sample's frame: x to the road's right, y up, z backward along the road
  (the Track's right is (-tz, tx); a right-handed frame then runs z backward). The viaduct's modules are
  sheared with the grade so their tops follow the deck.
- **Triangles** (LOD 0 / 1, against 8.1; pinned within 10 % in the test): Caiman Crossing 1,184 / 264
  (1,110 / 282); trestle 1,178-1,290 3,848 / 1,256 (3,836 / 1,220); tree platforms 4,392 / 1,512 (4,152 /
  1,416); rope span 2,492 / 684 (2,560 / 728); trestle up the face 5,708 / 2,072 (5,480 / 1,936); Brink
  Bridge 1,052 / 276 (1,002 / 270); Onça viaduct 1,036 / 724 (1,020 / 708); boardwalk 3,832 / 976
  (3,700 / 900). 8.1's counts held a plank box per sample; that skin is now the deck overlay, so the
  stringers, cross-beams and rope steps were tuned to land on the same totals. The Hollow 1,761 / 351 / 160;
  the Lianas 392 / 136 each.
- **Deck overlay.** Columns split to about 2 m (4 m at LOD 1), every quad its own uv 0..1: the Kit clamps
  kept uv to the cell, and world uv would lay the boards along the world's axes, not across the road. Planks
  run across the road. Skipped over each ramp's plate (s - len - 2 … s + 3) and each wing gate's kicker
  (the Lily gate's lies on the boardwalk), so the kickers stay readable. About 4.5 k triangles on the
  boardwalk, 4.1 k on the causeway's stone deck at LOD 0.
- **The Hollow's axis is at y 8.4, not 8.** The circuit banks its road: its right edge reaches y 5.56 at
  616-620, which leaves 15.74 m under r 15 round y 8 (8.4 asks 16 m). Lifted 0.4 m: the circuit gets 16.1 m,
  the sprint 17.0 m at the edge; the posts' faces stay 14.6 m out (the sprint needs 11.75, the circuit 12.44).
  The inner shell's vertices sit out by 1/cos(half a segment), so its flat panels never dip inside r 15.
  The inner bracket fungi stand only low on the walls (11-14.5 m out), never over the asphalt.
- **Flanges** come from P1's `ROOT_FINS` (`flange: true`): their outer ends are P1's; their roots reach
  back to 16.2 m from the axis, into the shell's foot. The one `onShell` runs west from the mouth along the
  shell's top.
- **Crowns lean away from the road.** The platform trunks' and Brink anchors' crowns are pushed 4 m off the
  road, so nothing hangs over the open stretches.
- **Sway.** `amz-solid` has no sway, so the rope span's and Brink Bridge's ropes hang still (8.1's
  ±0.25 m sway would need a per-vertex sway weight in P2's solid material). The Lianas are leaf pieces: the
  Kit gives a piece one sway weight, so a liana sways 0.5 (its top stays near the branch) and its leaves
  0.45-0.75. **The tips don't part round the camera** (8.5's `uCam`): that needs a uniform in P2's leaf
  material; left for P8 / Tier 2.
- **Caiman Crossing's bents** stand on the first dry sample in from each end (never in the river).
- **Free spans through `dressedSpans`, not E3b.** The lead chose the base's `RouteDef.dressedSpans` over a
  `pillarGaps` field: the sprint lists only the rope span and Brink Bridge there (the other spans keep the
  engine's pillars, which the casings wrap); every span's look is still read from `PLANNED`.


## P5

- **Files.** `riverside.ts` (pure) holds every position: `BOATS`, `STANDS`, `crowdGroups(track)`, `allCaimans`/`caimans(track)`,
  `lilyPads`, `FLOCKS`, `lamps(track)`, `riverFixed`, `riverWants`. It measures clearance itself (check-world's brute force:
  `roadGap`, `glideGap`) because importing `sceneryLayout` from the kit makes an import cycle that breaks when an art module
  is loaded first.
- **Check entries.** Boats (`riverboat`, r 12.3, water), each stand as a chain of discs (`stand`, r depth/2 + 0.3; the lagoon
  platform's on water) and every caiman (`caiman` with its own radius 1.9 × scale; swimmers water, the falls pool's
  underGlide) go to check-world. `buildProps` draws only `DRAWN_PROPS` (canoe, driftwood, net-rack, ruin-block, stele,
  snag), merged into one solid mesh plus one leaf mesh (the nets): 2 draws.
- **Moves.** The start's east stilt stand sits at x 108.8, not 108, so its footprint keeps the placer's 4.5 m. Riverboat 1 is
  at (1,360, 405), not 412, so its plank gangway reaches the sand. Canoe and driftwood radii are 3.3 and 3.0 m (LANDMARKS'
  1.2 and 1.5 can't hold a 6.5 m dugout or a 4–6 m log; driftwood is 4–6 m, not 4–12).
- **Crowds** (104 figures, 11 groups, counts as 9.2; Low every other one): stand figures on the stands' terraces; road groups
  5.6–6 m past the corridor. The Leap's lip figures stand on P1's six `leap-crowd` discs. The Root Hop group stands at s 742–760
  (not 740) beside P1's root ends. Figures are 72-triangle boxes; one in five holds a banner (chevrons or stripes painted on a
  64 × 320 canvas; no text calls). The cheer uses the camera's distance (40–60 m) as the car's.
- **Caimans** (owner's brief: crocodiles below the bridges must read). 37 per route on the seven sandbars (Caiman Crossing 8:
  6 basking under the plank bridge plus 2 swimmers; the Caiman Steps pool under the Canopy Stair holds 5 swimmers only, on both
  routes: the road sweeps its sand). 285 / 115 triangles (spec 192 / 92), 3.1–4.1 m (spec 2.4–3.8): bigger and richer so they read from the
  deck — dark crossbanded back on pale sand, a saw-edged double scute ridge on the tail, raised yellow eye bumps, the head
  lifted in a basking gape over a pale mouth with teeth. Medium+ animate head (20 s) and tail; Low static, LOD1 body.
  Eyeshine is its own additive instanced draw, hidden by day (`atm.lights` > 0.05), with glints on Medium+. Swimmers lie at
  y −0.38: back and eyes out of the water.
- **Lilies:** 300 pads (Low 150), 21 triangles each with the V-notch, 25 flowers (12 triangles; none on Low) turning pink after
  18.9 h; every pad ≥ 8.6 m + its radius from the Lily glide line; one merged draw with drift in the shader.
- **Macaws:** 3 flocks (8, 6, 7) flying elliptical loops in the vertex shader (1 draw, not frustum-culled); Low the start's
  flock only. No scripted 4–6 s crossing (no race clock in an extra): the start flock's lap is 48 s.
- **Shots** (`/home/user/shots-p5/`, Medium): caimans read clearly from the Caiman Crossing deck and from the creek under
  it (`caiman-deck`, `caiman-low`); eyeshine shows at night (`caiman-night`). Whole-frame draws in those views 114–350
  are mostly other packages' and the stub trees; P5's own: crowds 2, caimans 1 by day (+1 eyeshine at night), lilies 1,
  macaws 1, props 2. Lily pads were raised to y 0.1 after the first shots showed them under the ripples.
- **Lamps:** 10 beach torches (sprint, left, 4.5 m past the corridor) and the boardwalk lanterns (circuit, both sides, 1.2 m
  past the edge on posts from the water, none within 12.6 m of the Lily glide line: 31 of the planned 40). The Lily gate's
  jetty is P3's gate dress (6.2); the lagoon platform has its own ladder, net rack, floats and two tied canoes.



## P6

**Files.** `trees.ts` (the kit and `pick`), `art/trees.ts` (the six kinds), `art/shell.ts` (the canopy shell), E5 in
`src/cities/types.ts`, `src/world/scenery.ts` and the new `src/world/sceneryTrees.ts` (ENGINE-CHANGES.md ## P6), and
P6's test block.

Decisions:
- **The understory's kind id is `shrub`** (the shared `scenery-float` test needs `shrub` and `rock` on every route).
  The kinds: `kapok` 610/164 triangles (49.4 m), `canopy` 308/82 (28.6 m), `palm` 376/78, `shrub` 112/40 (thinned,
  step 3: flat paddles, four ferns), `strangler` 344/86, `rock` 80/20. Every LOD1 keeps its LOD0's crown lumps
  (same centres and radii, icosahedra of detail 0 or octahedra).
- **Towering:** kapok trunks 1.45 m at the foot with 7.5 m fins; canopy trees' crowns deeper (×0.85 in height, not
  ×0.62) plus a lower side lump at 12 m as a sub-canopy; far-band emergent kapoks at 0.05 a candidate.
- **`pick`** is ATMOSPHERE 3.3 with CITY 10's additions: only `shrub` and `rock` within 34 m of a ramp flight's
  road (25 m past the corridor edge) and inside `CLEARINGS` (full radius); near forest thinned to 75 % within 150 m of
  sprint 250–624 and 1,150–1,585 (step 4, by a position hash so the kinds keep their shares); understory to 30 m
  (step 3). **The far band's canopy pokers are cut on every preset** (step 2: the kit cannot tell the preset; the
  shell carries the crowns there), far kapoks kept. Flooded-forest canopy trees are scaled ×0.78 through `scale`
  (the engine gives every kind the same stretch, so `pick` remembers the biome for the `scale` call that follows it).
- **`roadDist`**: `trees.ts` builds its own 8 m grid of distance to both routes' centre lines (P1's `roadDist.ts` was
  not in `amz-p1-api`); the shell reads it too. Swap to P1's at P8 if wanted.
- **E5 and tree-by-tree drawing.** With E5's per-kind distances on the base's 160 m cells the forest measured 44–59
  draws and 450–565 k triangles on Medium (cells keep a kind detailed while its nearest tree is near; 320 m cells cut
  draws but cost more triangles). So the kit sets `perTree`: each kind is one detailed and one simple mesh, refilled
  each frame with the trees in view, each tree at its own LOD distance. LOD distances as CITY 2.3 (kapok 120, canopy
  160, palm 110, strangler 120, shrub 70, rock 50 m); shadow LOD past 60 m.
- **Step 5 taken**: palms and figs are shadowless (casters: kapok and canopy), because `pack` has no draws to spare
  (P1: base 236 against Japan's 243). Step 6 (shell nearer) not needed.
- **The shell**: 36 m grid (72 on Low), holes under 110 m from a road, where `canopyTop` is 0 or the canopy is under
  10 m over the ground (the face); hole corners drop to ground + 3 m. 1 draw, about 21 k triangles, receives shadows,
  casts none. Crown atlas painted on the first `shell()` call.

**Measured** (`measure.mjs` with a step that hides the scenery and the shell for one frame and diffs, 1280 × 720,
golden canopy; before step 5; the forest's numbers include the shell's 1 draw / ~21 k; diffs between two frames, so
`pack`'s draws carry some of the moving field's noise — the most the forest can draw is 12 + 6 + 8 + 1 = 27):

| View (Medium) | Whole frame | Forest + shell |
|---|---|---|
| grid | 195 / 656 k | 22 / 146 k |
| pack | 250 / 651 k | 35 / 201 k |
| alley | 104 / 464 k | 19 / 151 k |
| stair | 131 / 497 k | 16 / 88 k |
| leap | 120 / 426 k | 7 / 50 k |
| plateau (s 1,800) | 102 / 488 k | 9 / 52 k |
| far (grid, looking north) | 275 / 731 k | 17 / 117 k |
| alley, Low / High | 91 / 316 k; 169 / 1,059 k | 16 / 55 k; 30 / 340 k |

Step 5 then took 4 shadow draws and about 10 k shadow triangles off every view (the Node model, which reproduces
`scenery.ts` exactly minus the GPU: pack 13 forest draws and 127 k without the shell). With cells, before
`perTree`: grid 59 / 565 k, pack 58 / 480 k, alley 44 / 455 k. High's alley (340 k) is over its share: High wasn't
given one by P1 that fits, and its triangles are the base's problem first (P1: High's base is over the old cap).
**LOD-pop pair**: `lodpop-a`/`-b`, the camera 10 m apart in Buttress Alley (shots in `/home/user/shots-p6/m3/`):
no visible pop at the kapok's 120 m swap. **Open:** the forest interior reads tall but open (trunks and bare laterite
between them); a denser look needs more triangles, which `grid` has room for but `pack` does not.


## P7

- **The falls hang on the slope.** P1's terrain under the lip is a 60–70° slope (44 m at z −474 down to the pool at
  about z −452), not a wall at z −472. Each curtain vertex takes the larger of LANDMARKS' free-fall bow and the face
  line plus 1.8 m (front) or 1.1 m (back) (`faceOut`, the same search as P3's `faceZ`), so the water clears P3's ledges.
  The top row stays on the lip. The spray's foot moves from (150, 3, −460), inside the slope, to z −448.5 at the face's foot.
- **Curtain triangles:** 1,056 in the strips (front and back) plus 60 in the curved lip, 1,116 in all ("about 1,000").
- **The ribbon is white water by vertex tint:** the material is white, and the vertex colours carry `#7a5a36` and
  `#e8dcc4`, so the river stays one draw. It ends 2 m (along the river) before the lip's middle, at z ≈ −474.
- **Tepuis: 960 triangles for both** (64 segments east, 32 west; 32 and 16 on Low = 480), plus the 2-triangle waterfall
  thread. Walls get gullies by a radial wobble. They have no reflection copy (they stand north, away from the river).
- **No soft-particle depth fade** (it needs a depth texture, a new render target): the spray and mist fade by their own
  shapes and by distance to the camera instead.
- **Critter sprites are drawn in the shader** (a glow dot, wings squeezed by the flap, a leaf, a bat), not from a 256²
  canvas atlas. One `Points` draw, premultiplied. The counts per preset are `LIFE_SIZES` (Medium: 600 fireflies,
  120 butterflies, 80 leaves, 150 motes, 30 bats, 120 foxfire = 1,100). Low has 150 fireflies, shown only at night.
- **Shafts:** 8 axis-billboarded cards (one card per shaft faces the camera round its own axis, so no crossed pairs).
  Their feet sit on the verges at `SHAFT_S`; each reaches up towards the sun 30–110 m.
- **Rain streaks:** in a 60 × 40 × 60 m box wrapped round the camera in the shader; length from the relative speed
  (×1.5/60 s, clamped 0.9–4 m), width growing with distance so they never drop below a pixel. The under-canopy drips
  (a 256² mask) are left out of Tier 1.
- **The weather's fog** is read back from the atmosphere's density (`weatherFog`), since extras get no weather key.
- Every effect is a fixed buffer filled once; `update()` writes uniforms only. Low builds no fx object at all.
- **Measured** (Medium, whole frame, the stub forest): `leap` 150 draws / 451 k, `grid` 246 / 672 k, `storm-stair`
  192 / 684 k. P7's own share: at most 8 draws (river 1, falls 2, mist 1, shafts 1, rain 1, critters 1, tepuis 1) and
  about 7 k triangles (3.6 k of them rain, only in rain events).


## P8

Assembly (gameplay, data and docs; the visual review and budget shots are the parallel M2 package's).
- **Brink Bridge's anchors moved 1.8 m out**, away from the road: (123.3, 52.5, −506.8) and (170.5, 52.1, −471.9),
  4.70 m beyond the corridor (were 2.9 m). `BRINK_ANCHORS` stays the one source: `checks.ts` and `art/spans.ts` read
  it, and past the placer's 0.5 m margin the engine now places them, so `check:world` checks them too. P8's test
  holds them to ≥ 4.5 m. (P1's open problem is closed.)
- **Planned fields.** The base has `dressedSpans` (already in the sprint for the rope span and Brink Bridge),
  `humps` (not needed: no humped bridge) and the gate fields `minSpeed`, `minApex`, `look` (the Leap uses `look` and
  now `minSpeed`). `setPieces`, `arches`, `lampZones` and `title` have no base field and stay in `PLANNED`.
- **The Leap asks 22 m/s (79 km/h)**, not the default 24. Scratch harness (fresh `Track` and `Race` per run, the
  pilot drifting 0.6/0.8/1.0, all eight cars, Golden Canopy and Cloudburst, 12 runs per car and event; the race is
  random, so a run is a sample). Charged runs that still missed the gate: default 11 of 154 (7 %), `minSpeed: 22`
  2 of 152 (1.3 %), `minApex: 12` 6 of 146, both 8 of 154. The misses are the pilot braking to 60–77 km/h for the
  r 25 bend past the lip; the raised apex didn't help. Runs whose wing wasn't full at the lip (slow drifters such as
  the Puffin) are not a speed-margin problem and aren't counted. Lily Lagoon keeps the defaults.
- **`time-events.ts` reuses one Track per route across events**, so a second event on the same route inherits the
  first one's gate state: Cloudburst run after Golden Canopy showed "glides 0" though it glides when run alone.
  Time each event on its own (one id per command). Tooling note for the lead; the script is not the city's.
- **Targets** (`GATES=1 npx tsx scripts/time-events.ts <id>`, one event a run, three runs each; drift 0 as Japan's
  were timed): Golden Canopy pilot 112.2–112.4 s → par 110,000 (one run glided by itself: 107.2 s); Cloudburst
  122.9–123.1 s → 120,500; Firefly Night 279.5–279.7 s → 274,000; Sun in the Crown 111.8 s (3.1 s over 108.7, so
  re-scaled) → [140000, 130000, 119500, 112000], the 140 s sunset kept. Buttress Ballet keeps [2000, 4000, 6000,
  10000]: `PILOT_DRIFT=0.6` scores 7,764–9,903, over Gold. With the Leap's 22 m/s the drift-0 pilot still mostly
  doesn't glide (its wing never fills), so these pars are for a clean, unglided line; a gliding pilot runs 106–108 s.
- **Time trials** (12.2): `ttEvent` and `tt-targets.ts` are still not on the base. For the lead: GAMEPLAY 1.5's
  expected values ([131500, 118500, 109500, 102000] and [136000, 122500, 113000, 105500]) stand; the re-timed pilot
  is about 3 s slower on the sprint than GAMEPLAY assumed, so scale them by about 1.03 if the script isn't run.
- **Radio:** `RADIO_B11` stays out. The base's `tests/radio.test.ts` lists no `gateAhead`, `rampAhead` or `flight_`
  group and `main.ts` fires none of them; P8's test holds `city.radio` to `RADIO`.
- **Credits:** one row, "Rainforest, river, falls, ruins and creatures generated from the route data".
- **Browser runs** (built `dist`, `?test&quality=medium&maxdt=0.5&autopilot=1&event=<id>`, 1280 × 720 to racing,
  then 400 × 225 to finish faster; no errors in any run). Drive → racing (s): Golden Canopy 16.0 / 15.9 / 15.1,
  Buttress Ballet 15.4, Cloudburst 17.7 / 15.4, Sun in the Crown 15.7, Firefly Night 15.6. Japan's Golden Gates,
  measured the same way in the same session: 15.8 / 14.8. About 3.3–4.3 s of each is the countdown, which at
  software rendering's ~1–2 frames a second takes 6–8 frames; Drive → countdown is 11.6–12.2 s (Japan 11.7–13.5).
  The Amazon loads as fast as Japan; both sit at the 15 s line only because of software rendering and load from
  other agents. Autopilot (the albatross, drifting 0.6, gates on): Golden Canopy 106.9 s P1, 1 glide; Buttress
  Ballet 114.3 s, score 10,075; Cloudburst 114.7 s P1, 1 glide; Sun in the Crown 111.7 s (before the sunset), 1
  glide; Firefly Night 270.8 s P1, 5 glides. The Leap opened in every browser run.


## M2 review

**Method.** `scripts/measure.mjs` with a scratch hook (not committed) that wraps `renderer.renderBufferDirect` for one
`post.render` and sums draws and triangles by each object's named path, so every view splits into the Amazon's own
share (`amz-*`, `amazon-*`, the scenery trees and their shadow casters, the districts) and the base. CITY 13.2's views
plus the true pack (`pause: true`, `frames: 4`, no `s`) and Caiman Crossing (s 800); built from `claude/city-amazon`
b1285a1 plus this review. Whole frame (`post.frameInfo`) / the Amazon's share. No errors in any of the 32 shots.

| View | Medium | Low | High |
|---|---|---|---|
| grid | 198 / 721 k; share 37 / 243 k | 241 / 537 k; 34 / 88 k | 294 / 1833 k; 70 / 667 k |
| pack (30 frames) | 268 / 693 k; 37 / 195 k | 250 / 488 k; 33 / 85 k | 412 / 1501 k; 67 / 456 k |
| true pack | 295 / 840 k; 39 / 199 k | 277 / 584 k; 34 / 82 k | 505 / 2131 k; 75 / 609 k |
| alley | 119 / 495 k; 32 / 168 k | 106 / 341 k; 29 / 73 k | 202 / 1152 k; 60 / 412 k |
| stair | 148 / 574 k; 34 / 176 k | 133 / 420 k; 29 / 80 k | 208 / 1281 k; 62 / 394 k |
| leap | 140 / 494 k; 30 / 139 k | 127 / 379 k; 27 / 64 k | 190 / 1044 k; 52 / 299 k |
| lagoon-night | 271 / 536 k; 34 / 170 k | 256 / 394 k; 29 / 77 k | 459 / 1212 k; 64 / 406 k |
| storm-stair | 124 / 651 k; 27 / 182 k | 107 / 415 k; 25 / 83 k | 211 / 1641 k; 50 / 464 k |
| Caiman Crossing (s 800) | 108 / 422 k; 41 / 240 k | | |

- **Medium passes everywhere:** the share is at most 41 draws and 243 k (CITY 13.1: about 85 / 285 k), and every total
  is under Japan's same kind of view (grid and pack 240–290 / 1.0–1.05 M; true pack 372 / 1.01 M; mid-race 180 / 0.8 M).
  The flagged views were not over on this build: Caiman Crossing 108 draws, the rope span in rain 149 / 765 k,
  the start 198–295 draws (the field). `lagoon-night`'s 271 draws are the base's (night lights and post: its share is
  34); its draw count also swings by about 120 between frames (the bake), so read it with care.
- **High** draws most of the Amazon twice (the water's reflection pass renders the scenery and districts again): its
  share of 450–670 k is about twice the one-pass cost. That is the engine's reflection, the same for every city; no
  High budget was set (P1). Not cut here.
- No §13.3 cut was needed, so none was taken.

**Look fixes** (all inside the share above; screenshots in `docs/cities/amazon/shots/`, all shots in
`/home/user/shots-m2/`):
- **The forest read as a park** (bare trunks, sky and red ground between them): the canopy shell's skirt comes in to
  62–100 m from the road in terra firme and várzea (110–140 m elsewhere, and on Low, whose 72 m grid turns a near
  skirt into slabs), its foot shaded darker, so a green wall stands behind the near trunks (no extra draw, about
  +1 k triangles); the understory reaches 38 m (was 30) at 0.48 a candidate (was 0.3), 0.9–1.7× (was 0.7–1.4); the
  forest floor is dark litter and moss (terra and várzea bases greener, `veg` 0.3 so the engine's dry/bare patches stop
  painting it orange), the verge's laterite 0.5 (was 0.75) and the escarpment's face mostly vines.
- **Root fins** were tinted pale by a local-height test on world-space vertices (so all of it was pale): now a dark wet
  foot, lichen patches and pale bark above.
- **The falls** read as orange rock in golden light: whiter water colours, a higher minimum opacity, and their light
  half desaturated and 1.25× brighter.
- **Light shafts** 2.5× brighter and wider (4–8 m); **rain streaks** in a 36 × 24 × 36 m box (was 60 × 40 × 60, so the
  same 1,800 are about 3× denser near the car), thin (about 1–3 px, they were 25 px confetti up close), alpha 0.34.
- **Lily pads at night** get a faint emissive of their own colour (0.22 × night): they now read on the black water.

**Open:**
- The Mother Tree's crown is hidden from the grid camera by the engine's start gantry banner (it sits 7–8° up, right
  behind it); from past the gantry at 18.46 h the crown is small (about 40 px at 940 m) and washed by the sun's glare.
  A bigger read needs the tree or the gantry moved (not an art fix).
- The near shell skirt seen from the creek beds shows the crown atlas's big discs (and a flowering crown) as a wall.
- A translucent pink-striped plane shows at the Leap's lip from above (the engine's, not an Amazon object by name).
- Root fins still read flat-sided; trunks at their tall ends (about 4 k triangles) would make them giants' roots.

## M3 roots and giants

Medium, the same build before and after (`claude/city-amazon` 54ee176, then this branch); whole frame and the
Amazon's share by the M2 review's per-object hook. Shots in `/home/user/shots-m3b/before` and `after1`; no errors.

| View | before | after |
|---|---|---|
| grid (true pack) | 295 / 840 k; share 39 / 199 k | 295 / 850 k; 39 / 208 k |
| alley s 330 | 125 / 657 k; 37 / 246 k | 126 / 670 k; 38 / 259 k |
| alley s 430 | 121 / 658 k; 35 / 250 k | 122 / 671 k; 36 / 263 k |
| alley s 530 | 120 / 547 k; 37 / 213 k | 120 / 560 k; 37 / 225 k |
| hollow (s 545) | 120 / 543 k; 37 / 208 k | 120 / 555 k; 37 / 221 k |
| crown (18.46 h) | 126 / 454 k; 36 / 147 k | 125 / 464 k; 36 / 157 k |
| turnstile (s 870) | 114 / 492 k; 30 / 156 k | 114 / 505 k; 30 / 168 k |
| creek bed (side view) | 164 / 686 k; 39 / 218 k | 165 / 699 k; 40 / 230 k |

- **Buttress Alley's giants** (`ruins.ts`, part `root-fins`, still one creek-district part: no new draw; +13 k
  triangles in the alley views, LOD 0 plus the LOD 1 shadow copy). Every ROOT_FINS fin is now a buttress of a giant
  kapok: neighbouring fins on one side share a trunk (a lone fin close behind a trunk joins it), 17 trunks in all.
  The trunk stands 2.4 m behind the fins' line plus its radius (2.4–3.0 m, flared to 1.55×), away from the road;
  each fin keeps to its ROOT_FINS line, thin and 0.35 m high at its far end, and sweeps up (to 1.3 × h + 1.2 m) and
  back into the trunk along a Bezier curve, with a flared foot, a rounded crest and a gentle sideways wave; two short
  back buttresses brace each trunk. The bole rises 13–19 m past the canopy (crowns at y 46–51) to three limbs and a
  flat two-pad umbrella set 7 m back from the road. Bark is grey-brown with a wet dark foot, streaks and small
  lichen patches (was pale grey). Counts: fin 113 / 35 / 0 triangles (LOD 0/1/2), a trunk with its braces, limbs
  and crown 476 / 155 / 40; the part 12.4 k / 4.0 k / 0.7 k (was 2.7 k / 1.5 k / 0).
- Where the ground behind is creek (the two east fins on the north side, x 100–112) a trunk would stand in water, so
  those three fins stand alone (straight, tall at one end) as before.
- **Footprints:** the fins' check discs (checks.ts) are unchanged; every vertex of the part, every LOD, crowns
  included, is ≥ 4.85 m beyond the corridor of both routes (the P3 test now checks every LOD). The trunks have no
  collision of their own: they stand behind the fins and the walls (OPEN_EDGES is off). If open edges land, the
  trunks need check discs (P1's checks.ts).
- Tests: the fins' "about 70 each" became the giants' counts above (within 10 %, ≤ 13 k on LOD 0, ≤ 4.5 k on LOD 1);
  P3's part total bound rose from 18 k to 28 k for the giants' 9.7 k.
- **The canopy shell's atlas** (`shell.ts`): 300 small crowns (r 9–31 px, about 2–7 m across), each a shadowed base
  under four to six leafy clumps, in seven greens (olive, blue-green, yellow-green, dark terra firme), over a darker
  gap colour; one small muted yellow flowering crown per tile and no pink. From the creek bed the near skirt reads as
  layered foliage, not polka dots. Same texture size, same draw.
- **The Mother Tree** (`giants.ts`, `materials.ts`): deeper crown greens; the LOD 1 crown's pads a third thicker
  (still inside r 43, top ≤ y 152); its far crown is rigid and less back-lit (a negative sway now means less
  back-light: the leaf shader's back-light factor is `clamp(sway + 0.5, 0, 1)`). Looked at: from past the gantry at
  18.46 h the difference is slight; the crown sits in the sun's disc at 940 m, and the sky's fog and bloom, not its
  vertex colour, wash it out. From the grid it is still behind the gantry's banner (the banner covers about 530 px;
  the crown at its r 44 limit is about 80 px). Both need the engine (bloom or fog toward the sun) or a moved camera,
  tree or gantry; not done.
- The Turnstile Tree reads well at sprint s 870 (dead ahead over the road, root lattice clear); the Sentinel's dark
  dome shows over the Leap's landing in the glide view.


## M3 falls

**The falls' water** (`art/fallsWater.ts`; still 2 draws, the curtain about 1,100 triangles, was 1,116):
- The curtain read as a beige slab of short smudges: the streak map repeated about six times down the drop (streaks
  1–5 m long, 0.3–1 m wide). One repeat now spans about the whole drop and the map is squeezed 1.8–6× across, so
  the streaks are long and thin, short at the lip (slow water) and stretched towards the foot. They scroll at 1.6×
  the water's free-fall pace (`tf − 1.6·time`; at the water's own pace the far view read as still), plus slow
  surges of thicker water and a third fine scale.
- Colour: white-blue (`#d2e4ea` at the lip into foam 1.12× white), bright ropes and shaded gaps; the light is
  70 % desaturated (was 55 %) and 1.3× (was 1.25×), so golden hour warms it without turning it to sandstone.
  Opacity 0.34–0.94 over the ropes, so the rock behind shows only a little through the gaps.
- The chutes spread 35 % as they fall (was 15 %), so they merge into one white foot; the back copy only stands behind
  the three chutes (none behind the four threads), the same width as the front and a 0.75× veil, not a darker
  1.1× strip (its dark rims were the vertical bands).
- The lip is tea-amber glass combed into white as it tips over, not a flat beige band.
- **The plunge pool**: a foam half disc (3 rings × 14, 84 triangles) in the curtain's own mesh (kind 3), 2–15 m from
  the foot in front of the face at y 0.25, streaks scrolling outward and turning: solid at the curtain, lace at the rim.
- Spray: the foot cloud is 0.42 (was 0.35).

**The rainbow** read as a vertical stripe because it was drawn only inside the foot cloud's column. The spray draw
gets one more quad (`SPRAY.bow`, kind 2): a near-clear mist sheet 120 m across over the gorge (26 m above the foot,
white alpha 0.035) that carries the bow at weight 0.3, so it shows as an arc through the gorge; the column and veil
keep a third of their old bow. The bow now fades harder in cloud and rain (`1 − 0.9 cloud`, `1 − 0.8 rain`), so the
Cloudburst shows almost none. A billboard sheet cuts against the rock where it meets it (no soft particles: no depth
target); at 0.035 that edge is only visible where the bow crosses it.

**The Leap's camera**: `PLANNED['amazon-canopy'].look` is `{ yaw: -0.7, from: 0, to: 0.62 }` (was -0.45 / 0.05 / 0.6;
P3's and P8's tests follow). A real glide (autopilot, Golden Canopy, 17.2 h, the car placed 60 m before the kicker at
30 m/s with a full wing) at glide 0.1, 0.25 and 0.4: with the old look the falls were out of frame at 0.1 (only the
lip's edge) and cut by the left edge at 0.4; now they turn in from the lip and stay in the left third through 0.4,
with the bow over the gorge. At 0.1 the car is still low over the rim, which hides most of the drop: no look value
fixes that.

**The pink-striped plane** at the Leap's lip is the engine's wing-gate barrier (`roadMesh.ts`, the holographic
barrier along the wall gap: red while the gate is closed, green when open). Left alone, as the lead asked.

**Measured** (Medium, whole frame, before → after): `leap` 140 / 492,871 → 141 / 492,643 (the falls stay 2 draws; the
extra draw is the base's frame-to-frame swing); camera in the gorge: golden 141 / 445,847 → 141 / 445,983, storm
140 / 442,407 → 140 / 442,195, dusk 139 / 442,525 → 139 / 442,421. Glide 0.1 / 0.25 / 0.4: 146 / 133 / 132 draws →
143 / 129 / 125. No page errors.
Shots in `/home/user/shots-m3a/` (`before/`, `after/`; not in git).

**Open:** the "falls foot" mist bank (`fx.ts`, P7) cuts against the gorge's bowl as a hard pale half circle when seen
from inside the gorge (a flat billboard meeting the terrain); not seen from the road or the glide.

## M3 load and rails

**What "Drive → racing" measures.** With `?event=` the route's world is built at boot, before the title shows, so
Drive → racing (Medium, maxdt 0.5, 1280 × 720, software rendering) is about 17 rendered frames: Playwright's click
waits 7–10 s of title frames (it needs a stable element over animation frames), then the blend and countdown take
about 7 frames. Per-frame cost on the title and grid views is the same as Japan's or lower (title ~0.65–0.75 s per
frame vs Japan's 0.75–0.85; every 4th frame is ~1.3 s in both cities). Run to run noise is about ±1 s.
- Alternated runs (Japan, Amazon before, Amazon after), one per event, same browser:

| Event | Japan (same run) | Amazon before | Amazon after |
|---|---|---|---|
| golden-canopy | gates 15.7 s | 14.6 s | 15.6 s |
| buttress-ballet | mirror-dawn 15.4 s | 15.3 s | 14.6 s |
| cloudburst | plum-rain 14.2 s | 14.5 s | 16.2 s |
| sun-in-the-crown | diamond 16.3 s | 14.5 s | 14.3 s |
| firefly-night | lanterns 16.2 s | 14.3 s | 15.6 s |

  Every Amazon event is within 1 s of the Japan run next to it (an earlier alternated run: Amazon 14.8–16.6 s,
  Japan 14.8–15.8 s). The 17.7 s seen before was a non-alternated run under other agents' browser load.
- **Where the Amazon's load really is:** the world build at boot (first frame 3.25 s before, 2.73 s after; Japan
  2.34 s, means of the five runs) and, in the game, a career start that switches city (`startEvent` from Japan's
  title: the synchronous build was 1.6–2.1 s for the sprint and 1.15–1.25 s for the circuit before, 1.27–1.39 s and
  0.92–1.16 s after; Japan's lake route 0.66–0.78 s; to racing: sprint 7.7–9.6 s before, 7.0–7.9 s after, the
  circuit ~7.1 s, Japan 6.1–6.7 s).

**Changed (no visual change: every terrain, extra, prop and scenery geometry of both routes hashes the same before
and after, Medium):**
- `terrain.ts` `amazonHeight` is twice as fast, same values bit for bit (1.48 M points checked, with `canopyTop`,
  `zoneAt`, `plateauRiverD`, `inGorge`): no hill ridge noise within 500 m of the rim (its weight is 0 there), no
  ground roughness noise under −0.5 m (weight 0), the flooded forest's edge noise only near its ellipse, a channel's
  bank-wander noise only within reach of its cut (`WANDER_MAX` 1.11 ≥ the noise's measured max 0.998 + margin), the
  sandbars' cosines once.
- `core.ts` `MergeKit.add`: no per-vertex arrays, colour strings parsed once (a cache), face centres from the array.
- `trees.ts`: one `Track` per route shared by the thinning mask, the flight check and the road grid (it built four).
- Node, sprint: the CPU world build 2.05 s → 1.72 s.

**Not done (and why).**
- Lazy LOD1/2 district merges: at the start the sprint needs LOD0 for start, creek and lagoon and LOD1 for the rest,
  so lazy builds would save ~150 ms of ~450, but the deferred builds land in the blend and countdown frames (no net
  gain to racing) or as mid-race hitches, the glow draw needs every district's LOD0, and P2's tests read all LODs
  right after construction.
- Shader programs: the Amazon compiles 55 programs to Japan's 42 (17 of its own: solid, leaf, crowd, banners, caiman,
  macaws, lilies, eyeshine, glow, shell, tepuis, plateau river, falls curtain, spray, mist, shafts, life); each costs
  ~45 ms on software rendering (`getProgramInfoLog` 0.92 s vs 0.43 s in a switch). Merging them means rewriting other
  packages' shaders; engine-side levers for the lead: `renderer.debug.checkShaderErrors = false` in production,
  `compileAsync` during the build.
- The rest is engine work the Amazon only feeds: `Track.nearestGlobal` under `terrainHeight` (terrain carving and
  scenery ground), `propBlocks` scanning the prop list per scenery candidate.

**The rope span's rail: none, by design.** CITY.md §8.1 ("Nothing above the deck on an open stretch: no rails, hand
ropes or posts higher than the road") and LANDMARKS §10 ("No rails, hand-ropes, towers or stays above the road
surface"; the ropes hang under the deck as a stress ribbon) and P4's test "nothing of the spans, deck or casings
stands above the deck on the open stretches" all say so; 1,385–1,450 is inside the Canopy Stair's `none` barrier
zone. rope-rain.jpg is right as it is.

**Night chase shot.** `shots/night-chase.jpg`: Firefly Night, Medium, chase camera, circuit s 681 on the creek road
at 105 km/h, hour 20.4 (`hourOverride`, so the HUD clock still shows the start's 18:38). The road reads: edge lines,
centre dashes and the posts' reflectors carry it. On the boardwalk (s 1,317, 81 km/h, not kept) the planks read only
round the lanterns and in the near headlight pool; the deck's far left is black and its edge reads by the lantern
posts alone. Engine lighting not changed.

## M3 Mother Tree move

**The Mother Tree moved from (78, 51.7, −508) to (430, 52.7, −415), yaw −2.69 (data only).** From Golden Canopy's
grid camera (95, 6, 551, looking −z) the old crown sat straight ahead at about 1,070 m, behind the gantry's banner and
signal lights. The grid frame's only open sky beside the gantry is the strip between its right post and the
grandstand's roof and near trees; a plateau tree at about 21° right of the straight lands there (the left of the frame
is near forest under the HUD). At (430, −415) its pale trunk and crown tiers stand in that strip (shots/grid.jpg,
Medium, pause, frames 4); the sun at 17:00 is behind the camera (about 150° off). The spot is terra firme, ground
51.6–54.3 m within 30 m, about 76 m from the nearest centre line (crown edge ≥ 32 m off it, no flight span near),
177 m beyond the end of the Leap's glide line, 141 m from the Sentinel and outside the Sun Terrace's clearing. The glade
(CLEARINGS, r 34) moved with it; `top`/`crown` y follow the new ground (+1.0 m); yaw turned by the change in
bearing to the grid. The Leap's glide now looks straight at it beyond the landing (east). Sun in the Crown's `CROWN`
re-solved from `MOTHER.top` (hour 18.4371, yaw 2.0971; the test now reads `MOTHER.top`, same 0.3° check); from the
circuit's start straight the crown is about 21° right of the road instead of dead ahead. Tests pinning the old
glade (height/zone row, ground sample, shell hole) follow the new spot; check:world passes unchanged.
