# Venice (Laguna d'Oro and Ponte Lungo): landmarks and architecture

The building kit for Venice: every landmark, building type and prop the city needs to read instantly as
itself, as recipes from primitives, with atlas cells, detail levels, draw-call and triangle costs,
placement rules and an IP note each. Coordinates, names, tags and route stations follow `LAYOUT.md`;
night lighting, greenery, quay furniture and the skyline's haze follow `ATMOSPHERE.md`. Where this file
changes LAYOUT it says so in section 1, with the reason and the numbers.

**Prototypes.** Every hero and every kit piece named "measured" below is built in plain three.js and counted,
not estimated (folder `docs/cities/venice/lm/`):

| File | What it is |
|---|---|
| `lm/kit.ts` | the primitives: `Kit` (parts tagged with atlas cells), boxes without bottoms, `walls`, lathes, extruded outlines, gables, hips, Gothic and round arch outlines, `archBay`, `archComb` (a whole arcade as one outline), `merlons` (3 detail levels), balustrades, chimneys, altane |
| `lm/cells.ts` | the 67 atlas cells (section 2.3), with canvas painters for the previews |
| `lm/heroes.ts` | the heroes: Campanile d'Oro, Basilica, Palazzo del Doge, Bonaccia, Dogana tower, the two columns, Torre dell'Ora, San Giorgio, Il Voto, Arsenale, and the generic `tower()` campanile |
| `lm/kits.ts` | Procuratie, Libreria, the fabric kinds (palazzo, casa), stone arch, Ponte del Silenzio, boats, poles, lamps, flagstaff, wellhead, café set, leoncino |
| `lm/views.ts` | placements (`P`), the fabric fill, the per-view triangle budget and the preview renders |
| `lm/raster.ts` | a small CPU rasterizer (z-buffer, atlas patterns, haze) for the previews: no browser, no sound |
| `lm/count.ts`, `lm/count2.ts` | triangles per LOD for every builder |
| `lm/placecheck.ts` | the proposed footprints against both routes, the glide line and the land (same method as `sim/placement.ts`) |

Run any of them from the repo root:
`cd /home/user/driftwing-gp && node_modules/.bin/tsx docs/cities/venice/lm/<file>.ts`
(`views.ts only=sheets` for the elevations, `only=views` for the perspective views, `noimg` for numbers only;
`lm/node_modules` links to the game's).

**Previews** (all in `lm/out/`): `elev-sanmarco.png` (Campanile, Basilica, Doge, Torre, columns),
`elev-others.png` (Bonaccia, Dogana tower, Il Voto, San Giorgio, Arsenale, three campanili), `lods.png`
(LOD0/1/2 side by side), and the views `view-grid-piazzetta.png`, `view-postcard.png`, `view-glide.png`,
`view-piazza-west.png`, `view-leoncini.png`, `view-title.png`.

**Conventions.** Metres; +x east, +z south, y up (the engine's). Water y 0, quay `QUAY_Y` 2.0, mainland 3.0:
every kit is built with y 0 at quay level and placed at +`QUAY_Y`. A builder's local frame: x along the main
front, the front facing local +z unless the recipe says otherwise; `M(x, y, z, ry)` places it (rotation about
y, then translation). "Tris" are triangles as drawn (bottomless boxes, downward faces dropped).
**LOD0** = near, **LOD1** = to the scenery distance, **LOD2** = the skyline beyond it. Presets (from
`src/render/quality.ts`):

| Preset | Scenery distance | LOD0 under (0.35 ×) | Fabric detailed under (0.6 ×) | Shadow map / extent |
|---|---|---|---|---|
| Low | 380 m | 133 m | 228 m | 1024 / 45 m |
| Medium | 650 m | 228 m | 390 m | 2048 / 60 m |
| High | 850 m | 298 m | 510 m | 2048 / 75 m |
| Ultra | 1100 m | 385 m | 660 m | 4096 / 90 m |

---

## 0. What makes it read as Venice (in priority order)

1. **A brick bell tower with a white belfry and a green pyramid spire, seen up the Piazzetta between two
   columns** (the Campanile d'Oro). It is the first thing on the grid, the glide's target, and the spike on
   the skyline from the causeway at 2.4 km. Its 4:1 shaft, its 9 m open belfry and its 25 m spire are the
   proportions people know.
2. **The Molo front of the Palazzo del Doge**: a solid pink-and-white diamond wall riding on two open white
   Gothic arcades, the heavy above the light, with a fringe of leaf merlons. Turns gold at sunset.
3. **Five lead domes over gold lunettes and crocketed ogee crests** (the Basilica), closing the Piazza's east
   end; long arcades on three sides of the Piazza (the Procuratie).
4. **The Punta**: a great white dome on scroll buttresses (Santa Maria della Bonaccia) and a golden globe
   held by two bronze figures (the Dogana tower), the frame of the glide.
5. **White temple fronts across the water**: San Giorgio's Palladian front and conical spire across the
   Bacino; Il Voto's dome between two slim turrets on the Giudecca.
6. **Canals edged by palazzi**: water doors and tide lines, ogee windows in pairs and threes, funnel
   chimneys, altane, gondolas, bundled mooring piles and striped poles, stone arch footbridges.
7. **Colour discipline**: Istrian white, brick red, plaster in ochre, rose, terracotta and cream, lead grey,
   verdigris spires, gold only on finials and mosaics. No text, signs or emblems anywhere.

**Budget headline** (measured, section 13): every fixed landmark and every bridge sits in **one BatchedMesh:
1 draw call plus 1 in the shadow pass on every preset**, and the skyline is **1 more**. The worst view on
Medium (the grid, looking up the Piazzetta) has **22.1k landmark triangles** plus 27k of fabric. LAYOUT 4.6
budgeted 6–8 + 2 skyline draws and about 60k + 8k triangles for the same items.

---

## 1. Proposed changes to LAYOUT (each needs the layout owner's OK)

| # | Change | Why (measured) |
|---|---|---|
| **V1** | **All fixed landmarks and all bridge dress in one `THREE.BatchedMesh`** (every landmark's LOD0, LOD1 and LOD2 geometry; one instance per landmark; the LOD picked per instance each frame with `setGeometryIdAt`), on layers 0 and 7 (`SCENERY_SHADOW_LAYER`). **The skyline is a second BatchedMesh** in ATMOSPHERE 5.4's skyline material. Replaces LAYOUT 4.6's "merged per material, 6–8 draws", "skyline 2 draws" and "bridge kits 3–4 draws". | 2 + 1 draw calls instead of 11–14. three r187 has `BatchedMesh` with `addInstance`, `setGeometryIdAt`, `setColorAt`, per-instance frustum culling and multi-draw; nothing in `src` uses it yet. One material is possible because everything samples one atlas (V2). Section 3. |
| **V2** | **The atlas set:** one RGBA colour atlas (2048² on Medium, High and Ultra; 1024² on Low; alpha = tint mask), one mask atlas (1024², 512² on Low: R lit windows, G glass, B floodlight) and a 72-entry roughness/metalness uniform table, all drawn on canvases at load. Replaces "two 1024² facade sheets, one 512² stone sheet". | One material for every landmark, bridge and prop needs every cell in one texture. 128 px/m on 2 m stone tiles and 64 px/m on 4 m facade bays matches the pixel size at about 20 m on a 1080p screen. VRAM about 28 MB (7 MB on Low) with mipmaps. No downloads: build and first-frame sizes unchanged. |
| **V3** | **Santa Maria della Bonaccia's box becomes 58.5 × 37.4 m, x −472.5…−414.0, z 86.3…123.7** (octagon centre (−437, 105); choir and twin campanili to the west; main front east, facing the Grand Canal's mouth). LAYOUT: 50 × 50 at (−445, 105). | A believable plan (an octagon 39 m across corners with buttresses, a domed choir and two campanili behind) doesn't fit 50 m deep but needs only 37 m across. `lm/placecheck.ts`: road gap **18.3 m** (LAYOUT box 24.2 m; rule a needs 4), glide line **65.4 m** (LAYOUT 61.6 m; rule e needs 20), all on land. |
| **V4** | **Palazzo del Doge's origin moves 1.2 m west, to (97.8, 37.5).** | The built palace (arcade columns included) spans x 60.4…136.7. The Rio di Palazzo's west bank is at x 136 for z −27…10, so 56 samples of the old footprint were in the rio (`lm/placecheck.ts`, `lm/dpwater.ts`). At 97.8 the rio wall stands at x 135.5 on the quay edge, as the real one rises straight from its rio. Road gap stays over 8 m. |
| **V5** | **Libreria: 32 bays of 3.7 m (118.4 m)**, front at x −10 facing the Piazzetta, from z 104.3 to −14.8; the rest of LAYOUT's LI box (x −66…−28) is the Mint block (section 6). | Matches LAYOUT's 118 m length (the real library has 21 bays; ours is re-proportioned). Road gap 7.1 m, 7.6 m clear of the Campanile. |
| **V6** | **Positions inside LAYOUT's boxes:** San Giorgio's origin (150, 430), facade at z 402; Il Voto's origin (−600, 420), facade at z 395; the brick mill at (−1150, 440); the Riva palazzi RE as a 66 × 40 block at (255, 80) (LAYOUT's RE box (255, 68) 66 × 64 also holds the church, see section 6). | Measured on land, 189–269 m from the roads (`lm/placecheck.ts`). |
| **V7** | **Measured heights that differ from LAYOUT's boxes:** the Palazzo del Doge 28 → 31.8 m (corner aedicule pinnacles; merlon tips 27.9 m), the columns 18 → 20.2 m (helmsman) and 20.8 m (sea-horse), the Procuratie 20/22 → 21.8/23.8 m (crest), the Libreria 20 → 21.8 m (statues). | None stands under a glide or within 20 m of one; none is on a sight line to the belfry except the columns, which frame it (they are seen between, not over). |
| **V8** | **The Basilica's flanks both get portals.** The south flank (local +x) is what the grid sees up the Piazzetta, beside the Campanile. | `view-grid-piazzetta.png` showed it as a blank wall; +900 tris at LOD0. |

Everything else in LAYOUT's tables stands as written (tags, centres, sizes, gaps, crowds and rings).

---

## 2. Materials: one atlas, one material

### 2.1 Textures (all generated on canvases at load, once)

| Texture | Low | Medium / High / Ultra | Content |
|---|---|---|---|
| Colour atlas (RGBA8, mipmapped, sRGB) | 1024² | 2048² | RGB = colour; **A = tint mask** (1 where the per-instance or per-style tint applies: plaster, shutters, awnings, pole bands) |
| Mask atlas (RGBA8, linear) | 512² | 1024² | **R** lit-window mask (each window's own value 0.2–1 so the night hash can pick windows), **G** glass/smooth mask, **B** floodlight receptivity |
| Roughness/metalness | uniform `vec2 uRM[72]` | same | per cell, from `cells.ts` |

- **Layout:** tile cells are 256 × 256 px with 8 px wrapped gutters (the painter draws each tile 3 × 3 and
  crops, so mip levels don't bleed). Five tall cells are 256 × 512: `T_PROC_UP`, `T_LIB`, `T_BELFRY`, `T_DRUMB`,
  `T_WAREHOUSE`. Swatches are 64 × 64 (a flat colour plus a little noise). 67 cells use about 70% of 2048².
- **Texel density:** 128 px/m on 2 m tiles (brick, Istrian), 64 px/m on 4 m bays (palazzi), 32 px/m on the
  8 m far facades. Pic cells (mosaics, the clock face) map once across their face.
- **VRAM:** 2048² colour 16 MB + mips 5.3 MB, 1024² mask 4 MB + mips 1.3 MB: about **27 MB**; Low **6.7 MB**.
- **Generation time:** budget 150 ms in the loading screen (67 cells of simple canvas paths). Measure it in the
  first build; if it is slow, cache the canvases in `IndexedDB` keyed by a hash of `cells.ts`.

### 2.2 The shader (one `MeshStandardMaterial` with `onBeforeCompile`)

- **Geometry attributes** (every geometry in the BatchedMesh has the same set): `position`, `normal`,
  `uv` **in metres** (u along the face, v up from the part's base), and `aCell` (float: the cell index).
- **Fragment:** the cell's rect and tile size come from a uniform table `uCell[72]` (`vec4` rect, `vec2` tile
  metres). Tiles repeat with `fract(vUv / tile)` mapped inside the gutters and sampled with `textureGrad`
  using the unwrapped derivatives (no seams at the wrap). Pic cells clamp; swatches sample their centre.
- **Tint:** `rgb = mix(rgb, rgb * tint, a)`; the tint is the BatchedMesh instance colour (`setColorAt`, read in
  the vertex shader) for landmarks and the instance colour for fabric.
- **Roughness/metalness:** `uRM[cell]`; the G mask drops roughness to 0.12 on glass and gilding.
- **Fog:** the engine's fog for the landmark mesh; ATMOSPHERE 5.4's skyline fog for the skyline mesh only.
- **Per-instance flood:** a 256 × 2 `RGBAFloat` DataTexture indexed by the batch id
  (`getIndirectIndex(gl_DrawID)` in three's batching chunk): row 0 flood colour × strength, row 1 the flood's
  base y, top y and falloff. `emissive += floodRGB × B-mask × lights × falloff(y)`.
- **Lit windows** (ATMOSPHERE 9.4): `hash(floor(vUv / tile), batchId) < uLitShare` × R-mask × colour from
  ATMOSPHERE's four window colours × `lights`. Madrid's "window hash fractions" ask is shared.

### 2.3 The cells (`lm/cells.ts`; 39 tiles and pics, 28 swatches)

Tile size in metres (w × h), base colour, roughness / metalness; **T** = tint mask, **L** = lit windows,
**F** = floodlight.

| Cell | Size | Colour | R / M | Flags | Painted |
|---|---|---|---|---|---|
| `T_BRICK` | 2 × 2 | `#a65a40` | 0.9 / 0 | | Venetian brick, running bond, salmon to oxblood, pale lime mortar |
| `T_ARCHETTI` | 2.4 × 2 | `#a65a40` | 0.9 / 0 | | brick frieze of small blind round arches (campanile tops, eaves) |
| `T_ISTRIAN` | 2 × 2 | `#ece6d8` | 0.7 / 0 | F | white Istrian ashlar, faint grey weathering streaks |
| `T_DIAMOND` | 3.2 × 3.2 | `#e7c2b2` | 0.75 / 0 | F | the Doge's wall: 1.6 m lozenges of rose `#e6b2a0` and white `#f1ebe0` marble |
| `T_DOGE_WIN` | pic | `#e7c2b2` | 0.6 / 0 | F L | tall Gothic window: Istrian frame, trefoil head, dark glass |
| `T_LOGGIA` | 2.18 × 2.8 | `#e9e2d4` | 0.7 / 0 | F | tracery band: pointed heads and a quatrefoil roundel per bay, dark behind |
| `T_GOTHIC` | 4 × 3.8 | `#d9a47a` | 0.85 / 0 | T L | palazzo bay: a pair of ogee windows in Istrian frames, a small balcony |
| `T_GOTHIC_POLI` | 4 × 3.8 | `#d9a47a` | 0.8 / 0 | T L | piano nobile: three ogee lights, quatrefoils over them, balustraded balcony |
| `T_RENAIS` | 4 × 3.8 | `#e3cfae` | 0.85 / 0 | T L | Renaissance bay: round-arched window, pediment, rusticated corner |
| `T_HOUSE` | 4 × 3.2 | `#d98f6a` | 0.9 / 0 | T L | two windows with green shutters, white sills (geraniums under 30%, ATMOSPHERE 3.3) |
| `T_HOUSE2` | 3 × 3.2 | `#e0b77e` | 0.9 / 0 | T L | one window, shutters half open, flower box |
| `T_WATERDOOR` | 4 × 4.5 | `#cfc6b4` | 0.85 / 0 | T | canal storey: Istrian base, round-arched water door, steps, green tide line |
| `T_SHOPS` | 4 × 4.5 | `#cfc6b4` | 0.85 / 0 | T L | campo storey: shop arch with timber shutters and a warm interior |
| `T_PROC_UP` | 2.8 × 13 (tall) | `#ebe4d6` | 0.75 / 0 | F L | Procuratie upper storeys: two arched windows a storey per ground arch, half-columns, cornices |
| `T_LIB` | 3.7 × 9 (tall) | `#ece6d8` | 0.72 / 0 | F L | Libreria upper storey: arched window between paired columns, garland frieze (no figures) |
| `T_MARBLE` | 3 × 3 | `#d8cfc0` | 0.45 / 0 | F | Basilica cladding: veined slabs, red and green porphyry discs |
| `T_MOSAIC` | pic | `#d4a63a` | 0.35 / 0.55 | F | gold lunette: gold tesserae, blue and red interlace border, abstract vine scroll (no figures, no text) |
| `T_MOSAIC2` | pic | `#2a4a8a` | 0.4 / 0.3 | F | blue lunette with gold stars and a ray burst |
| `T_CLOCK` | pic | `#1f3a7a` | 0.35 / 0.2 | L | clock face: blue enamel, gold stars, 24 gold marks (no numerals), a gold sun hand |
| `T_ROSE` | pic | `#e8e1d2` | 0.6 / 0 | F L | oculus with eight-petal tracery over dark glass |
| `T_ROOF` | 3 × 3 | `#b5644a` | 0.85 / 0 | | coppi: rows of curved terracotta tiles, lichen specks |
| `T_LEAD` | 1.6 × 3 | `#8d949a` | 0.55 / 0.45 | | lead sheets with standing seams (domes) |
| `T_COPPER` | 1.6 × 3 | `#5e9c86` | 0.5 / 0.3 | | verdigris copper with seams (spires) |
| `T_BALU` | 1.2 × 0.9 | `#e8e1d2` | 0.7 / 0 | F | balusters painted over shadow |
| `T_TIMBER` | 2 × 2 | `#6f5034` | 0.85 / 0 | | weathered planks |
| `T_QUAY` | 4 × 2.4 | `#8d6a52` | 0.9 / 0 | | quay wall: Istrian coping, brick, tide line (shared with `quays.ts`) |
| `T_WAREHOUSE` | 6 × 9 (tall) | `#a9624a` | 0.9 / 0 | | salt warehouse bay: brick, tall round-arched timber doors |
| `T_MILL` | 4 × 4 | `#9c4a36` | 0.9 / 0 | L | brick mill bay: lancet windows in white frames, string course |
| `T_FAR` | 8 × 8 | `#d6a982` | 0.9 / 0 | T L | far facades: a small window grid on plaster (LOD1 fabric) |
| `T_SHOPARC` | 3.4 × 4.2 | `#ece6d8` | 0.75 / 0 | L | bridge shop front: round arch, shutters half up, warm interior |
| `T_STATION` | 4 × 7 | `#cfc8ba` | 0.6 / 0.1 | L | generic station hall: stone piers and tall glazing |
| `T_PALLADIO` | pic | `#efe9dd` | 0.7 / 0 | F | temple front for far LODs: four columns and a pediment |
| `T_PALINA` | 0.4 × 1.2 | `#f2eee6` | 0.6 / 0 | T | mooring pole: white with a spiral band (the band takes the tint) |
| `T_AWNING` | 1.2 × 1 | `#c8473a` | 0.85 / 0 | T | awning: cream and coloured stripes (the stripes take the tint) |
| `T_BELFRY` | 2.9 × 9.1 (tall) | `#ece6d8` | 0.7 / 0 | F | belfry bay for LOD1: a tall round arch, dark inside, balustrade |
| `T_ARCADE` | 4.36 × 7.8 | `#ece6d8` | 0.7 / 0 | F | the Doge's lower arcade for LOD1: pointed arch on a stout column |
| `T_ARCADE_R` | 2.8 × 7 | `#ebe4d6` | 0.75 / 0 | F L | Procuratie arcade for LOD1: round arch, café glow at night |
| `T_DRUM` | 2.4 × 3.4 | `#d8cfc0` | 0.6 / 0 | F | Basilica drum: small round-headed window, marble |
| `T_DRUMB` | 3.4 × 10 (tall) | `#ece6d8` | 0.7 / 0 | F L | baroque and Palladian drums: tall arched window between paired pilasters |

Swatches (64 px, one colour): `SW_ISTRIAN` `#ece6d8` F; `SW_PLASTER` `#efe7da` T; `PL_TERRA` `#c27552` T
(chimneys); `SW_BRICK` `#a65a40`; `SW_ROOF` `#b5644a`; `SW_LEAD` `#8d949a` (0.55 / 0.45); `SW_COPPER` `#5e9c86`;
**`SW_GOLD` `#e0b84e` (0.25 / 1)**; `SW_BRONZE` `#7a6040` (0.4 / 0.85); `SW_LACQUER` `#141518` (0.22, gondolas);
`SW_GLASS` `#2c3742` (0.12) L; `SW_SHUTTER` `#3f6b4a`; `SW_IRON` `#25272a` (0.55 / 0.6); `SW_TIMBER` `#6b4a2e`;
`SW_VELVET` `#7a1c22`; `SW_NAVY` `#1f3550`; `SW_CANVAS` `#e9e1cc`; `SW_REDMARBLE` `#b5574c` F; `SW_GRANITE`
`#8e8a86`; `SW_PINK` `#e6bba9` F; `SW_BLUE` `#20407e`; **`SW_VRED` `#8e1b1b`** (Venetian red); `SW_WHITE`
`#f3f2ee`; `SW_GREENBAND` `#2e6b4f`; `SW_DARK` `#1b1a1c` (openings); `SW_WARM` `#5c3420` L (lit interiors);
`SW_LAMP` `#fff0c8` L; `SW_LEAF` `#4f6b34` T.

**Cells to add** (painters not yet written): `T_LAUNDRY` (256 × 64 pic: six garments on a line, tint
mask on the cloth) and `T_RUSTIC` (4 × 3.8 tile: rusticated Istrian with barred square windows: the Prigioni
and the Mint). Both fit in the free 30% of the atlas.

**Plaster tints** for the fabric and the palazzi (instance colours, multiplied on the tint mask): ochre
`#e8b878`, rose `#e8a898`, terracotta `#d88a68`, Venetian red `#c0644e`, cream `#f2e2c0`, white `#f4ede0`,
pale yellow `#f0d698`, salmon `#eeb08a`. Shutters stay `SW_SHUTTER`. The skyline uses ATMOSPHERE 5.4's
colours instead.

### 2.4 Night hooks (ATMOSPHERE 9.4 and 9.5, nothing new)

The flood rows of the DataTexture carry ATMOSPHERE 9.5's table: the Campanile's shaft `#ffd9a0` 1.0 falling to
0.35 at the belfry (base y 0, top y 50), its loggia from inside `#ffe2b0` 1.8 (the `SW_WARM` belfry ceiling)
and the weathervane `#ffe08a` 2.5; the Basilica's lunettes `#ffc65a` 1.4 (`T_MOSAIC` B mask) and domes
`#e8d8c0` 0.5; the Doge's arcade `#ffd7a8` 1.2 and upper wall 0.4; San Giorgio's front `#fff0d8` 0.9;
Bonaccia's dome `#ffe8c8` 0.9; the Dogana's globe `#ffd36a` 2.2; the columns' figures `#ffe2b0` 1.2; the Ponte
Grande's shops `#ffcf8a` 1.3 (`T_SHOPARC` L mask, always lit after dusk). The Procuratie arcades' ceilings are
`SW_WARM` strips at the arcade's crown (ATMOSPHERE's `#ffcc88` × 1.4 band).

---

## 3. Draw plan and detail levels

### 3.1 One BatchedMesh for every fixed landmark and bridge

- **Contents:** every LAYOUT 4.1 row of kind hero, building and over, the named buildings of section 6, the
  bridge dress of section 8 and the causeway's arcade units. Each landmark adds its LOD0, LOD1 and LOD2
  geometries (`addGeometry`, indexed after `mergeVertices`) and one instance (`addInstance`).
- **Size:** about 34k + 8k + 4k triangles of landmarks plus about 12k of bridges and causeway units: roughly
  45k unique vertices after merging, under 3 MB of vertex data.
- **Each frame** (in a wrapper around the mesh's own `onBeforeRender`, so no engine hook is needed):
  `d = distance(camera, the instance's bounding box)`, then LOD0 under 0.35 × scenery distance, LOD1 under the
  scenery distance, otherwise the instance is hidden (`setVisibleAt(false)`) and its skyline twin shown.
  10% hysteresis on both switches. About 300 instances (the causeway's and the viaduct's units included): under 0.1 ms of CPU.
- **Draws:** `perObjectFrustumCulled = true` and multi-draw make it **1 draw call** however many landmarks are
  in view. It sits on layers 0 and 7 with `castShadow`, so the shadow pass draws it once more (culled per
  instance against the shadow camera): **1 + 1**.
- **Check in the first build:** `WEBGL_multi_draw` in the playtest's Chromium (three falls back to a loop of
  plain draws without it, which `renderer.info` would count one by one), and how r187 counts a multi-draw in
  `renderer.info.render.calls` (`src/render/post.ts` reads it).

### 3.2 LOD rules per landmark

| LOD | Shown | Built with | Typical saving |
|---|---|---|---|
| LOD0 | under 0.35 × scenery distance | real arcades (`archComb`), open belfries with bells, statues, balustrades, merlon leaves, columns with capitals | |
| LOD1 | to the scenery distance | the same masses; arcades, loggias and belfries become atlas bands (`T_ARCADE`, `T_ARCADE_R`, `T_LOGGIA`, `T_BELFRY`) on flat walls; statues and balustrades dropped; lathes from 24 to 16 segments | 5–17 × fewer triangles |
| LOD2 | beyond the scenery distance (skyline mesh) | silhouette only: shafts, belfry boxes, spires, domes at 10 segments; vertex colours from the cells' base colours | 30–100 × fewer |

The silhouette never changes between LODs: every outline above the roofline (spires, domes, lanterns, crests,
merlons as teeth, turrets) stays in LOD1 and LOD2; only what is inside the outline is flattened into the atlas.
`lods.png` shows LOD0, LOD1 and LOD2 side by side for the Campanile, the Basilica and Bonaccia.

### 3.3 Shadows

- The landmark BatchedMesh casts with the same LOD per instance as the main pass (the shadow camera's own
  culling drops instances outside the 45–90 m box). Cost at the grid on Medium: the Doge, the columns and the
  Libreria at LOD0, about 9k triangles in the shadow pass.
- **Low** has `castShadow` on, but the 1024 map and 45 m box see only the nearest landmark.
- The skyline never casts. The fabric follows the framework's shadow copies.

### 3.4 The skyline (second BatchedMesh, ATMOSPHERE 5.4's material)

| Part | Instances | Tris each | Shown |
|---|---|---|---|
| Every landmark taller than 20 m at LOD2 | about 22 | 22–582 (3.8k in all) | beyond the scenery distance (the twin of the hidden LOD1) |
| The fabric's 12 campanili at LOD2 | 12 | 28 | beyond the scenery distance |
| Roof tiles: an 80 m square of 4 hip-roofed blocks at 14–22 m and one funnel chimney, 6 variants | about 280 on the city's land | 40 | from the scenery distance to 1.4 km |
| The city's far edge: the land outline inset 40 m, a 16 m wall with a saw-tooth roofline every 12 m | 1 strip | about 2.4k in all | beyond 1.4 km |
| ATMOSPHERE 3.3's far greenery (pines, cypress wall) | | about 900 in all | always |

- Vertex colours come from the cells' base colours (ATMOSPHERE 5.4's table for roofs and walls), plus a
  per-vertex `aGlow` for the floodlit faces (the Campanile, San Giorgio's front, the globe) at night.
- **1 draw call.** In view: about 6k triangles from the causeway at 2.4 km (Medium), 4–7k elsewhere.

### 3.5 Fallbacks (if BatchedMesh misbehaves in the playtest's browser)

Merge per chunk and LOD (chunks K1 Molo, K2 Piazza, K3 Riva, K4 Arsenale, K5 Canal, K6 Punta, K7 Isole,
K8 Frati, and the sprint's K9 Mainland and K10 Causeway), one mesh per chunk per LOD, switched by the distance
to the chunk's box. `lm/views.ts` already counts this plan: 3–7 draws plus 2–7 shadow draws in the six test
views, the same triangles. The skyline stays one merged mesh.

---

## 4. Hero landmarks: the San Marco group

### 4.1 Campanile d'Oro (BT), the beacon

**Where:** origin (−2, −28), yaw 0, the Loggetta on its east face. 12 × 12 m, **98.4 m** to the weathervane's
tip. Measured **3,002 / 292 / 46** tris (LOD0/1/2), the Loggetta included.

| Part | y (m) | Recipe | Cell |
|---|---|---|---|
| Plinth | 0–1.2 | box 12.8 × 12.8 | `T_ISTRIAN` |
| Shaft | 1.2–47.4 | 12 × 12 walls; LOD0 adds 4 corner piers 1.3 m wide (at ±5.55) and 3 pilaster strips a face, 0.9 m wide and 0.4 m proud, at −2.75, 0 and +2.75 | `T_BRICK` |
| Frieze, cornice | 47.4–49.4, 49.4–50.1 | blind-arch band; Istrian slab 12.6 square | `T_ARCHETTI`, `SW_ISTRIAN` |
| Belfry | 50.1–59.2 | **LOD0: open**, 4 round arches a face (bays 2.9 m, span 2.2 m, springing 5.4 m, rise 1.1 m, piers 0.7 m deep), a balustrade at each opening's foot, a timber bell frame holding 3 bronze bells (r 1.15, 0.9, 0.8; 12-sided lathes), a dark ceiling lit warm at night. **LOD1:** a `T_BELFRY` box | `T_ISTRIAN`, `SW_BRONZE`, `SW_TIMBER` |
| Cornice | 59.2–59.8 | slab 12.4 square | `SW_ISTRIAN` |
| Attic | 59.8–67.2 | 11 × 11 brick; LOD0 sets a white panel 6.4 × 5.4 m on each face carrying a gilded winged sea-horse 4.4 m tall (the `SEAHORSE` outline, 30 points, extruded 0.12 m) | `T_BRICK`, `SW_ISTRIAN`, `SW_GOLD` |
| Spire | 67.8–92.8 | square pyramid, base 10.4 m, 25 m tall | `T_COPPER` |
| Finial | 92.8–94.6 | gilt drum and orb (r 0.6) | `SW_GOLD` |
| Weathervane | 94.6–98.4 | a **winged sea-horse 4 m tall**, double-sided outline on a rod; turns slowly with the wind uniform | `SW_GOLD` |

**The Loggetta** (on the east face, `M(8.6, 0, 0, π/2)`): a 13.8 m-wide, 9.6 m-tall, 3.4 m-deep porch of
three round arches (bays 4.4 m, 8.4 m tall) in red marble, 8 Istrian columns paired between the arches, an
attic with a balustrade, 3 steps and a dark back. LOD1: a red-marble box 13.8 × 9.6 × 3.4. Cells
`SW_REDMARBLE`, `SW_ISTRIAN`, `SW_DARK`.

**The proportions that make it read:** the shaft is 4:1 (46 m on 12 m) with no openings at all; the belfry is
less than a tenth of the height but is the only white band; the spire is 2.4 times its base and green; the
whole is 8.2 times its width. Keep all four. Earlier corner obelisks on the attic were dropped: they blurred the
silhouette at 2 km, and the real tower has none.

**IP:** the bell tower of a historic church (rebuilt 1912 to the 16th-century design), public domain as a
building; ours is re-proportioned and carries an invented emblem (the winged sea-horse) instead of the angel,
and an invented attic relief instead of the lion.

### 4.2 Basilica delle Cinque Cupole (BA)

**Where:** origin (40, −66), yaw −π/2: the west front (local +z, at local z 30) faces the Piazza at world
x ≈ 8; the south flank (local +x) faces the Piazzetta. 58 × 65 m, **42.7 m** to the central cross. Measured
**6,490 / 1,976 / 390**.

- **Plan:** a Greek cross under five domes, at local (x, z) [0, −4] (the centre, scaled 1.1), [0, 13] (west),
  [0, −21] (east), [−17, −4] (north) and [17, −4] (south). Narthex block 58 × 12 × 22 (z 18–30); cross body
  50 m square, 21 m tall.
- **Domes:** drums r 6.1, 3.4 m tall from y 22 (`T_DRUM`); each dome a lathe from y 25.4 with the profile
  (r, h) [6.4, 0] [6.9, 1.5] [7.0, 3.0] [6.6, 5.0] [5.6, 7.0] [4.0, 8.8] [2.2, 10.0] [0.9, 10.6] [0, 10.8]: the
  swell above the drum (7.0 > 6.4) is what makes them read as onion-capped lead domes rather than Roman ones.
  Each carries a lantern (an 8-sided drum and cap), a gold orb and a rod (`T_LEAD`, `SW_GOLD`). 24 segments at
  LOD0, 16 at LOD1, 8 at LOD2.
- **Lower register (0–13.2 m):** five portals, bays [9.6, 9.6, 13.2, 9.6, 9.6] from x −25.8, with 3.2 m corner
  piers. Each portal is `archBay(w, 13.2, 2.4, round, sp, 7.6, sp/2)` standing 2.4 m proud of the upper
  register, with span 9.6 m in the middle and 6.8 m elsewhere; a half-disc mosaic lunette (`T_MOSAIC`, the
  middle one `T_MOSAIC2`) over bronze doors (`SW_BRONZE`); clusters of red-marble and granite columns (r 0.32)
  at the jambs.
- **Terrace (13.2 m):** a balustrade along the front and, over the central portal, **four bronze gulls**
  (wings half open, 2 m) where the original has horses.
- **Upper register:** five round lunettes springing at 14.6 m, the middle one 11 m wide and glazed
  (`SW_GLASS`), the others 7.4 m with mosaics. Each lunette is hugged by a **crocketed ogee crest**
  (outer width lunette + 1.6 m, height 0.95 × that), a gilded statue on the middle crest's tip and gold flames
  on the others. Six pinnacle tabernacles at x ±28.2, ±16.2 and ±6.6 (Istrian, 4.2 m shafts with pyramids).
- **Flanks** (both, V8): three portals each, `archBay(10, 12, 1, round, 7.4, 7, 3.7)` with mosaic lunettes and
  crests, 14 m apart.
- **LOD1:** the same masses; crests as plain ogee outlines (`crestSimple`), no columns, gulls or balustrade.
  **LOD2:** cross body, drums and 8-segment domes.
- **Cells:** `T_MARBLE`, `T_MOSAIC`, `T_MOSAIC2`, `T_LEAD`, `T_DRUM`, `SW_ISTRIAN`, `SW_GOLD`, `SW_BRONZE`,
  `SW_REDMARBLE`, `SW_GRANITE`, `SW_GLASS`.

**IP:** a historic church (11th–15th century), public domain. Ours: five domes in a cross with invented
proportions, abstract mosaics with no figures or text, gulls instead of the famous horses, invented crest
statues.

### 4.3 Palazzo del Doge (DP)

**Where:** origin **(97.8, 37.5)** (V4), yaw 0. 74 × 127 m; the Molo front is the +z face (world z ≈ 101), the
Piazzetta front the −x face (world x ≈ 60), the Renaissance rio front the +x face on the Rio di Palazzo.
**27.9 m** to the merlon tips, 31.8 m to the corner pinnacles. Measured **5,355 / 343 / 28**.

| Register | y (m) | LOD0 | LOD1 |
|---|---|---|---|
| Inner portico wall | 0–14.6 | a 69 × 14.6 × 122 block set back 5 m, dark-shaded | the same |
| **Lower arcade** | 0–7.8 | `archComb` along each front: **17 bays of 4.35 m on the Molo, 29 on the Piazzetta**; pointed arches (span bay − 1.1, rise 2.6, springing 4.4); stout columns r 0.5–0.55, 4 m, with 4-sided capitals; no bases (the real ones are sunk in the raised pavement) | a `T_ARCADE` band |
| **Upper loggia** | 7.8–14.6 | **twice as many columns** (r 0.2, 3.8 m); the `T_LOGGIA` tracery band (2.8 m at 11.8 m: pointed heads and quatrefoils); a dark back; a balustrade | `T_LOGGIA` over `T_ARCADE` |
| **Diamond wall** | 14.6–25.6 | 11 m of `T_DIAMOND`; `T_DOGE_WIN` windows 3.4 × 6.6 m at y 16, irregularly spaced as on the real wall: Molo x −29, −18, 10, 21, 31; Piazzetta z −52, −38, −24, −10, 22, 36, 50 | the same |
| Balconies | 14.6–31 | two ceremonial balconied windows, at Molo x −4 and Piazzetta z 8: a pointed aedicule, pinnacles and a statue on top | a flat pointed panel |
| Cornice, merlons | 25.6–27.9 | Istrian cornice; **flat leaf merlons** (1.6 m step, 1.7 m tall, the 9-point leaf with side spikes) on all four sides | 3-point teeth |
| Roof | 26.2–29.4 | lead hip, 3.2 m | the same |
| Corners | 0–31.8 | aedicules with pinnacles at the Molo corners | dropped |

The rio front is `T_RENAIS` (Renaissance bays), as the real one is. **The proportions that make it read:**
arcades 14.6 m under an 11 m solid wall (4:3 open to solid), the lower columns half as many and twice as thick
as the upper ones, windows few and far apart on the pink wall.

**IP:** a historic palace (14th–15th century), public domain. Ours is re-proportioned (127 m along the
Piazzetta), with invented balcony statues and no lion or civic relief anywhere.

### 4.4 The two columns (C1, C2)

**Where:** C1 (4, 88) and C2 (47, 88), 43 m apart, framing the Piazzetta's mouth (the grid looks between them
at the Campanile). Each: three Istrian steps (5.2 m square at the foot), a base lathe, a monolithic shaft
r 0.85 → 0.72 and 12.2 m tall, a capital lathe and an abacus at 16.6 m.
- **C1, the Column of the Helmsman:** grey granite shaft (`SW_GRANITE`); a bronze helmsman 3 m tall
  (`statue()` at 6 sides) at a torus ship's wheel (r 0.9). 20.2 m. **372 / 264 / 264.**
- **C2, the Column of the Sea-horse:** red-marble shaft (`SW_REDMARBLE`); a gilded winged sea-horse 3.6 m tall,
  the same emblem as the weathervane. 20.8 m. **320 / 272 / 272.**
- LOD2 isn't drawn: beyond the scenery distance a column is a 4 px sliver against the Molo's facades.

**IP:** the real columns carry a winged lion (the city's emblem) and a saint; ours carry invented figures. No
emblem.

### 4.5 Torre dell'Ora (CT)

**Where:** (−35, −118), yaw 0, its front facing the Piazza (+z). 19.2 × 8.5 m, **30.8 m**. Measured
**626 / 390 / 22**.
- A 9 × 25 × 8 m tower in Istrian ashlar (`T_ISTRIAN`) with two 5 × 16 × 7 m wings at x ±7 (`T_RENAIS` tinted brick red).
- A round archway at the foot (span 5 m, 9 m high) over the street behind (not a road).
- A 7.6 m Istrian square holding the **clock dial** (r 3.3 at y 13.4, `T_CLOCK`, a `CircleGeometry` at 24
  segments, its gold sun hand turning with the race clock in the game).
- Above it a blue niche with a gilded sun (r 1.2), then a blue panel of gold stars (`T_MOSAIC2`) at 21.3 m.
- A terrace balustrade at 25 m, an iron bell frame, a bronze bell (r 1.6) and **two bronze bell-ringers with
  hammers** (generic robed figures, 2.6 m), which strike on the lap count at night (an animation of their arms).

**IP:** a historic tower (1499), public domain. The real one has a winged lion on the starred panel and a Madonna
in the niche; ours has stars and a sun.

---

## 5. Heroes of the Punta and the Bacino

### 5.1 Santa Maria della Bonaccia (SA), the landmark at the gate's lip

**Where:** octagon centre (−437, 105) (V3), the main front east (+x) facing the Grand Canal's mouth and the
Punta. 58.5 × 37.4 m, **62.8 m**. Measured **3,334 / 1,334 / 582**.

| Part | Recipe | Cell |
|---|---|---|
| Octagon | prism, circumradius 19.5 m (apothem 18.0), 21 m tall, a 0.8 m cornice ring | `T_ISTRIAN` |
| **16 scroll buttresses** | a 12-point scroll outline (the "orecchioni": a big volute at the foot, a small one at the top), 1.3 m thick, two on each side of the octagon, from r 12.6 at y 21.4 out to the octagon's edge; a 2.6 m statue on every other scroll | `SW_ISTRIAN` |
| Drum | r 12.6, 11 m (y 21–32), 24 segments | `T_DRUMB` |
| **Great dome** | base r 13.3 at y 32, 16.2 m tall; profile (r, h) [13.3, 0] [13.4, 2] [13.0, 5] [11.9, 8.5] [9.8, 11.5] [7.0, 13.8] [4.0, 15.3] [2.2, 15.9] [0, 16.2] | `T_LEAD` |
| Lantern | r 3.0–3.2, 5.5 m from y 47.6; a lead cupola to 57 m; a gold finial; a 3 m bronze statue to 62.8 m | `T_DRUMB`, `T_LEAD`, `SW_GOLD`, `SW_BRONZE` |
| Choir (west) | a 16 × 26 m block, 18 m tall, at local x −26; a drum r 7 (5 m) and a smaller dome to 31.2 m with its own lantern | `T_ISTRIAN`, `T_DRUMB`, `T_LEAD` |
| **Twin campanili** | at local (−33, ±10.5): 4.2 m square shafts 32 m tall, a `T_BELFRY` stage 32–36.4 m, lead cupolas, gold finials, 42.5 m | `T_ISTRIAN`, `T_BELFRY`, `T_LEAD` |
| Main front (+x) | a triumphal arch `archBay(13, 22, 1.4, round, 6.2, 11, 3.1)`, 4 engaged columns (r 0.55, 15 m), a pediment at 22 m with 3 statues, 4 steps down to the quay | `T_ISTRIAN`, `SW_ISTRIAN` |
| Four lesser sides | a temple front each: pilasters, a round-headed window (`T_ROSE`), a pediment at 16.4 m. The two back sides (against the choir) are plain | `T_ISTRIAN` |

**The proportions that make it read:** the dome is wider than the octagon's flats are tall above it, it sits on
a drum as tall as two-thirds of its own height, and the scrolls make a ring of white curls at the drum's foot.
From the glide it is a white mound with a crown of scrolls and two slim towers behind; at LOD2 the scrolls go
and the dome, lantern and towers stay.

**IP:** a historic church (17th century), public domain. Ours is renamed, re-proportioned (one dome, one choir
dome, two towers) and its statues are generic.

### 5.2 The Dogana tower (DT) and the Dogana da Mar (DO)

**Dogana tower:** (−366, 146), the tip of the Punta, 21.3 m from the glide line (rule e: 20). **25.6 m.**
Measured **646 / 358 / 46.**
- A 9 m square tower, 13 m tall (`T_RENAIS` tinted white, rusticated corners), a cornice, a balustrade.
- A 5 × 2.2 m plinth carrying **two bronze bearers** (kneeling figures, 3.2 m, arms raised) holding a **gilded
  globe** (r 2.1, centre y 20.3, 16 × 12 lathe).
- On the globe a **gilded figure holding a sail** (3.2 m, a flat sail outline that turns with the wind
  uniform): the weathervane.
- At night the globe is floodlit (ATMOSPHERE 9.5, 2.2, it blooms).

**Dogana da Mar** (the customs house): the 10 × 65 m, 12 m-tall box along the Punta from z 75 to z 140, an
Istrian rusticated block (`T_RUSTIC`, to add; `T_RENAIS` tinted until then) with 8 arched water doors
(`T_WATERDOOR`) on its canal side and a lead hip roof. About **180 / 40 / 12**.

**IP:** the real Dogana's globe is held by two Atlases and topped by Fortune: historic (1682), public domain.
Ours keeps the idea (two figures, a globe, a weathervane figure) with generic figures and other proportions.

### 5.3 San Giorgio (SG), across the Bacino

**Where:** origin (150, 430), facade on local −z facing the Molo at z 402. 146 × 74 m with its monastery
wings, **75 m** (the campanile). Measured **1,626 / 598 / 382**.
- **Church:** a nave 24 × 26 × 58 m with a tile gable roof (`T_ISTRIAN`, `T_ROOF`); a transept 52 × 24 × 14;
  a drum r 8.6, 9 m from y 26 (`T_DRUMB`); a dome r 9.2, 12 m tall from y 35 (`T_LEAD`); a lantern and a statue
  to 54.8 m.
- **The Palladian front:** four giant columns (r 0.95 → 0.85, 17.8 m) on pedestals at x ±2.8 and ±8.4, an
  entablature at 21.8 m, a pediment 25.6 × 6.4 m at 24.2 m; over each aisle a half-pediment on smaller
  pilasters: the two interlocked temple fronts that make it read as Palladio. A door (`SW_BRONZE`), 3 steps.
- **Campanile:** `tower({ h: 75, w: 9, top: 'octcone', open: true })` behind the left transept, at local
  (−20, 34): brick, a white open belfry, an Istrian octagonal drum and a green cone.
- **Monastery wings:** two brick blocks with hip roofs either side, 3 storeys of `T_RENAIS`.
- **Small lighthouse** on the island's north-west corner, about (48, 404) (check `naturalHeight`): an Istrian
  cylinder r 1.6 × 9 m on a 4 m square base, a gallery, a glass lantern (`SW_LAMP`) and a lead cap; a
  `#fff6e0` blink at dusk (ATMOSPHERE 9.2). About **120 / 40 / 0.**
- LOD2 keeps the front as a `T_PALLADIO` card on the nave's end.

**IP:** a historic church (Palladio, 1566), public domain; ours is re-proportioned with generic statues.

### 5.4 Il Voto and the brick mill (GU), the Giudecca's front

**Il Voto:** origin (−600, 420), facade on local −z facing the Zattere at z 395. 38 × 56 m, **50 m.**
Measured **1,094 / 610 / 466.**
- Nave 22 × 23 × 50 m; a drum r 8.4, 8 m at local z 12; a dome r 9, 11 m tall from y 31; a lantern and a
  statue to 50 m.
- **Two slim round turrets** (r 2.0, 31 m) at local (±11.5, 22), just behind the dome, with `T_BELFRY` rings
  and lead cones to 40.7 m: the signature that tells it from San Giorgio at 1 km.
- The front: wide steps, a tall attic wall 22 × 31 m with a stacked pediment, a temple front of four
  columns (15 m from y 3), a pediment at 20 m, half-pediments over the side chapels, statues on the apex and
  ends.

**The brick mill** (GU2): (−1150, 440), a 90 × 30 m red-brick block 40 m tall (`T_MILL`), its roofline
broken by **five stepped gables** and four corner turrets with pyramid caps, and a 58 m tower at its east end
(brick shaft, white string courses, a steep slate-grey pyramid and four pinnacles). No clock, no lettering.
About **520 / 160 / 60.**

**The Giudecca's houses:** fabric kinds along the whole 1,060 m front (casa and palazzo, cream and rose tints),
plus ATMOSPHERE 3.3's back-garden cypresses.

**IP:** Il Voto is after a historic church (Palladio, 1577), public domain. The mill is a generic neo-Gothic
mill, not a copy of any building: no clock face, no name.

---

## 6. Other named buildings

Measured (m) or estimated (e) triangles, LOD0 / LOD1 / LOD2. All in the landmark BatchedMesh.

| Tag | What | Recipe | Cells | Tris |
|---|---|---|---|---|
| **PN** | Procuratie, north arcade | `procuratie(50, 20)`: **50 bays of 2.8 m** (140 m) from (−185, −106) along +x, front facing the Piazza; a 7 m ground arcade (`archComb` round, span 1.9, springing 3.9) over a 5 m-deep portico with warm shops behind; `T_PROC_UP` above (two arched windows a storey per arch); a cornice and a crest of small Istrian teeth | `T_ISTRIAN`, `T_SHOPS`, `T_PROC_UP`, `SW_DARK` | 1,908 / 46 / 10 (m) |
| **PS** | Procuratie, south arcade | `procuratie(61, 22)`: 61 bays (170.8 m), from (−12, −34) along −x, yaw π; same recipe, 22 m | same | 2,315 / 46 / 10 (m) |
| **AR** | Arco della Sera (west wing) | a 96 × 22 m wing, 20 m tall, at (−201, −70) along z; **one round arch 26 m wide, springing 4 m, rise 8 m (12 m clear)** through it for the road; its Piazza face continues the south arcade's bays (`T_ARCADE_R` below, `T_PROC_UP` above), its outer face plain `T_RENAIS`; statues on the attic over the arch | `T_ISTRIAN`, `T_ARCADE_R`, `T_PROC_UP` | 420 / 90 / 20 (e) |
| **LI** | Libreria | `libreria()`: **32 bays of 3.7 m**, 18 m deep (V5); a 9 m ground arcade (`archComb` round, span 2.5, springing 5.2) with Doric half-columns at every pier; `T_LIB` upper storey 8.6 m; a 1.2 m cornice; a balustrade at 18.8 m with an obelisk on every pier and a statue on every other one; a lead hip roof | `T_ISTRIAN`, `T_SHOPS`, `T_LIB`, `T_LEAD` | 3,188 / 52 / 10 (m) |
| LI | the Mint block (behind the Libreria, facing the Molo) | a 38 × 60 m block, 18 m, rusticated Istrian with barred windows, flat roof behind a cornice | `T_RUSTIC` | 60 / 20 / 10 (e) |
| **PR** | Prigioni | a 60 × 100 m block, 20 m, at (185, 50); a 7-bay Doric portico on its Riva front (`archComb` round, bay 5.6 m, 7 m tall), rusticated upper storeys with barred windows, a cornice, a lead roof | `T_ISTRIAN`, `T_RUSTIC`, `T_LEAD` | 420 / 40 / 12 (e) |
| **MW** | Molo palazzi (hotels), west | four Gothic palazzi side by side across the 68 m box, 15–17 m tall (sight line: keep ≤ 17 m with chimneys): `T_WATERDOOR` ground, `T_GOTHIC_POLI` piano nobile, `T_GOTHIC` above, hip roofs, two funnel chimneys each, a bare flagpole over each door (no flags or names) | `T_GOTHIC*`, `T_ROOF`, `PL_TERRA` | 4 × 110 / 4 × 14 / - (e) |
| **GR** | Giardini Reali | a garden 100 × 44 m: gravel paths (ground paint), a timber pergola walk along the Molo (24 posts, a lattice top, 6 m wide), and a **neoclassical pavilion** 14 × 10 m, 8 m tall, with a 4-column front and a pediment; trees are ATMOSPHERE's `tree` kind in the `garden` zone | `SW_TIMBER`, `T_ISTRIAN`, `T_ROOF` | 380 / 70 / - (e) |
| **RE** | Riva palazzi: Palazzo delle Lanterne and the church of la Pietà | the hotel: `palazzo(66, 40, 24, 'T_GOTHIC_POLI')` at (255, 80) tinted rose, a three-light balcony at the centre, **no lettering**; the church at its east end, (296, 76): a 22 m white front of four giant half-columns and a pediment (`T_PALLADIO` at LOD1) on a 20 × 30 m plaster nave | `T_GOTHIC_POLI`, `T_ISTRIAN` | 380 / 60 / 20 (e) |
| **ZA** | San Zaccaria | at (290, −40): a 30 × 50 m church, 26 m, its Istrian front in **three tiers with a big semicircular crown** and two quarter-circle side crowns (lathe half-discs); a lead roof; `tower({ h: 45, w: 8, top: 'cone' })` at local (24, 10); a campo of Istrian paving | `T_RENAIS`, `T_ISTRIAN`, `T_LEAD`, `T_BRICK` | 520 / 110 / 50 (e) |
| **LT** | leaning campanile dei Greci | `tower({ h: 42, w: 7, top: 'cupola', brick: false, open: true, lean: 1.5° })` at (400, −50), leaning towards the nearest water (pick the direction at build time from `naturalHeight`): the top sits 1.1 m out | `T_ISTRIAN`, `T_DRUMB`, `T_LEAD` | 716 / 88 / 88 (m) |
| **AS** | Arsenale water gate | two brick towers 10 m square, 22 m to a stone cornice, with flat merlons 2.6 m tall, at x ±12 either side of the Rio dell'Arsenale; crenellated walls 21 × 12 × 3 m at x ±32.5; a **timber footbridge between the towers at 12.5 m**. 86 m wide in all (LAYOUT's box: 70; nothing within 200 m) | `T_BRICK`, `SW_ISTRIAN`, `T_TIMBER` | 346 / 158 / 96 (m) |
| **SL** | San Lorenzo blocks | fabric kinds, plus one church block 30 × 50 m, 20 m, with an **unfinished brick front** (no cladding, three blind arches) | `T_BRICK` | 90 / 20 / 10 (e) |
| **MK** | Pescheria market | an open **Gothic loggia hall** 60 × 16 m on the canal: two rows of 11 pointed arches (`archComb` pointed, bay 5.5 m, 8 m tall) on stout columns, a steep tiled gable roof with timber trusses showing at the ends; striped awnings over 12 stalls (`T_AWNING`, tints red, green, blue), instanced crates in front | `T_ISTRIAN`, `T_ROOF`, `T_AWNING`, `SW_TIMBER` | 1,400 / 120 / 30 (e) |
| **GE, GW** | Grand Canal palazzi, both banks | 7 + 6 fixed palazzi along the canal walls (16–24 m, 12–20 m frontages): the `palazzo` kind at LOD0 plus a balcony slab, a water door, two striped paline each; styles alternate `T_GOTHIC_POLI`, `T_RENAIS`, `T_GOTHIC` | as fabric | 13 × 110 / 13 × 14 / - (e) |
| **ZT** | Zattere: the salt warehouses and the Gesuiti church | the warehouses: a 55 × 30 m brick block, 12 m, with 9 tall arched timber doors (`T_WAREHOUSE`) and a low gable roof. **The Gesuiti church** next to it: a 22 m white temple front (four giant half-columns, a pediment), a 20 × 40 m nave, and **twin bell towers** 4 m square, 30 m tall, behind the front's corners, with lead cupolas | `T_WAREHOUSE`, `T_ISTRIAN`, `T_BELFRY`, `T_LEAD` | 700 / 160 / 60 (e) |
| **CR** | Campo dei Remi | props (section 10) and a **squero** (gondola yard): a timber shed 14 × 10 m with a tiled roof sloping to the water, a slipway, two upturned gondola hulls | `SW_TIMBER`, `T_ROOF`, `SW_LACQUER` | 240 / 40 / - (e) |
| **FR** | Ca' dei Frati | at (−560, −300): a brick Gothic basilica, nave 32 × 84 m, 26 m to the eaves; a tall gabled front with **three Istrian pinnacles**, an oculus (`T_ROSE`) and a portal; apse windows as tall lancets; `tower({ h: 70, w: 12, top: 'octcone', open: true })` on its north side | `T_BRICK`, `T_ARCHETTI`, `T_ISTRIAN`, `T_ROSE` | 800 / 140 / 90 (e) |

**The sprint's own** (Ponte Lungo, the mainland and the causeway):

| Tag | What | Recipe | Cells | Tris |
|---|---|---|---|---|
| **VI** | Villa Foscolo | a Palladian villa at (−2600, −560): a 30 × 18 m central block 14 m tall with a **six-column portico and pediment** up a flight of steps, a hip roof with two chimneys; two arcaded **barchesse** (low farm wings, 15 × 8 m, 7 m, 6 round arches each) either side; ATMOSPHERE's cypress avenue to the north | `T_ISTRIAN`, `SW_PLASTER` (cream), `T_ROOF`, `T_ARCADE_R` | 1,200 / 150 / 40 (e) |
| **GS** | mainland grandstand | 80 × 12 m: six timber tiers, a striped canvas roof on 9 posts (`T_AWNING` tinted Venetian red), the crowd system on top | `SW_TIMBER`, `T_AWNING` | 300 / 60 / - (e) |
| **RS** | railway station | a generic low hall 90 × 40 m, 14 m, stone piers and tall glazing (`T_STATION`), a flat roof; a 120 m platform canopy on 16 iron columns along the viaduct's landing | `T_STATION`, `SW_IRON` | 260 / 60 / 20 (e) |
| **IF** | Isola del Faro | a chapel 12 × 20 m, 9 m, with a gable, a bell-cote and a round window; a **22 m lighthouse**: a white Istrian cylinder r 2.2 with a red band, a gallery, a glass lantern and a lead dome; cypresses (ATMOSPHERE 3.3) | `T_ISTRIAN`, `SW_VRED`, `SW_LAMP`, `T_ROOF` | 400 / 90 / 40 (e) |
| **PT1, PT2** | Porta di Terra | two brick towers 12 m square, 24 m, 42 m apart across the road: brick shafts with Istrian quoins, a **machicolated crown** (corbels as a `T_ARCHETTI` band) and **swallow-tail merlons** (the `merlons()` outline cut to a V), a low pyramid cap; a catenary cable between them at 14 m (lowest 12.5 m over the road) carrying 5 iron lanterns (ATMOSPHERE 9.1) | `T_BRICK`, `T_ARCHETTI`, `SW_ISTRIAN`, `SW_IRON`, `SW_LAMP` | 2 × 600 / 2 × 70 / 2 × 20 (e) |
| **CD** | Ca' Dorata | at (−870, −818), facing the canal: a 26 m Gothic front, **asymmetric**: a five-arch water loggia on the left, a seven-light loggia on each upper floor with quatrefoil tracery (`T_LOGGIA`), a solid right part with paired windows, and a **spiky crest of fine merlons** along the top; gold leaf (`SW_GOLD`) on the tracery heads, the merlon tips and the corner rope moulding | `T_GOTHIC_POLI`, `T_LOGGIA`, `SW_PINK`, `SW_GOLD` | 1,500 / 120 / 30 (e) |
| **SP** | Campo San Polo | an oval campo 26 × 60 m; a brick church with a gabled front and `T_ROSE`; its **campanile detached across a lane** (`tower({ h: 38, w: 6, top: 'cone' })`); a wellhead and plane trees | `T_BRICK`, `T_ROSE` | 500 / 80 / 30 (e) |

**IP for section 6:** every building is a historic Venetian type (Procuratie, library, prisons, palazzi,
churches, a medieval water gate, a Palladian villa) or a generic one (station, grandstand, mill), renamed and
re-proportioned. Specifically: the station is not the real modernist one; the Palazzo delle Lanterne carries
no hotel name or livery; the Arsenale's land gate (with its lions) is not built.

---

## 7. City fabric (the framework's scenery kinds)

LAYOUT 4.5 keeps six kinds. Three are buildings and are specified here; `tree`, `mooring` and `barena` are in
ATMOSPHERE 3.1–3.4.

| Kind | Recipe | LOD0 / LOD1 (m) |
|---|---|---|
| `palazzo` (16–24 m, near water and campi) | a unit to scale by `stretch` (w × d × h): **one wall box** (4 sides, 8 tris; the shader picks the water storey's cell below 4.5 m and the style cell above, so the storeys cost nothing), a hip roof with 0.6 m eaves (`T_ROOF`), **one funnel chimney** (an inverted 4-sided cone on a shaft, `PL_TERRA`) | **46 / 14** |
| `casa` (10–14 m, deeper in) | a wall box (`T_HOUSE`/`T_HOUSE2`), a tile gable roof, a chimney, and **an altana** (a timber roof terrace on 4 posts with a rail) on 40% | **64 / 16** |
| `campanile` (35–60 m, one per 6 ha) | `tower()` with a closed belfry: shaft 0.6 h, belfry max(5, 0.11 h) of `T_BELFRY`, attic 0.07 h, a top drawn from pyramid, cone, octagonal cone or cupola (by hash) | **128 / 28** |

- **Instancing:** per 160 m cell, a detailed/simple pair per kind as the framework does, switching at
  0.6 × the scenery distance. The instance attributes carry the tint (instance colour) and **`aStyle`**: one
  byte choosing the cells (palazzo: Gothic, Gothic piano nobile, Renaissance, plain; casa: two house cells),
  read in the shader from a small uniform table. **Needs the engine ask E1.**
- **Styles by district:** Gothic within 80 m of the Grand Canal, Renaissance within 150 m of San Marco, houses
  in Cannaregio and Castello, the warehouse cell on the Zattere and the Giudecca's east end.
- **The fill:** on land, skipping LAYOUT's open zones and every landmark box + 6 m. **Rule a for the game:** an
  instance's footprint (eaves included) stays 4 m beyond the asphalt and the 2.6 m shoulder, so its centre is at
  least 13.6 m + the kind's `radius` from the route's centre line (palazzo 23.6 m, casa 19.6 m, campanile
  17.6 m); the framework's `radius` per kind does this. The preview fill in `lm/views.ts` is looser (a 15 m grid,
  centres 13 m from the centre line), so its 3,167 buildings (1,177 palazzi, 1,990 case) and the fabric counts in
  section 13 err on the high side.
- **Campanili:** about 12, **none within 120 m of the Campanile d'Oro** (LAYOUT 4.2), none within 20 m of a
  glide line (rule e), heights hashed 35–60 m.
- **Measured in view on Medium:** 6–27k triangles of fabric (section 13).
- **IP:** generic Venetian house types.

---

## 8. Bridges (in the landmark BatchedMesh)

The road decks are the engine's (`bridgeAbove`, LAYOUT 3.3's humps). This is the dress: the arch shell under
the deck, the parapets' faces and the shops.

| Bridge | Recipe | Tris |
|---|---|---|
| **Stone arch kit** (R1 Ponte dei Fanali, the Palazzo bridge, Foscari, San Trovaso, R3 Ponte delle Sfide; footbridges over the rii) | `stoneArch(span, w, crest)`: a segmental arch shell (extruded outline, 8 segments) of Istrian voussoirs on brick spandrels (`T_ISTRIAN`, `T_BRICK`), the deck's underside, Istrian parapets with a coping and **a white Istrian edge strip on every step line** (the steps of Venetian bridges read as white lines). Footbridges: 4–6 m wide, span 8–12 m, crest 2.5–3.5 m, instanced from the same geometry with a scale | **424 / 256** (m) |
| **R2 Ponte Grande** | one segmental stone arch of 60 m span, crest y 7.5, about 6.5 m clear under it; the deck 14 m wide. **Two rows of shops outside the parapets** (LAYOUT PG: 92 × 30 on the deck): each side 2 × 6 shop bays (3.4 m, `T_SHOPARC`) stepping up the slope, each bay with its own little tiled gable; at the crest a **tall arched portico on each side** (9 m, a pediment) bridging the two shop rows | 1,200 / 300 / 60 (e) |
| **Ponte di Legno** | two timber arch ribs 60 m long under the deck edges (crest y 3.5), lattice diagonals between rib and deck, a timber balustrade on posts every 2 m | 700 / 160 / 20 (e) |
| **Ponte del Silenzio** (PS2, scenery) | an enclosed Istrian box bridge 14 × 4.4 m on a deck at y 8 over the Rio di Palazzo: a segmental arch underneath, two square grilled windows a side, a shallow pediment and plain scroll ends (not the real bridge's cresting) | **108 / 44** (m) |
| **The causeway** (846 m) | a **brick arcade unit every 8 m**: a pier with an Istrian cap and a round arch outline (`archComb` with n 1), low brick parapets with Istrian coping; 106 units, instanced; **lamp posts every 30 m** (ATMOSPHERE 9.1 Lampione del ponte) | 40 / 12 per unit (e): 4.2k / 1.3k in all |
| **Rail viaduct** (25 m right of the causeway, parallel) | the same unit, 9 m wide, deck y 4.0; a **train** of 6 carriages (20 × 3 × 4 m, slate blue `#3b4a5c` with a cream band, rounded cab ends, no logos) crossing every 90 s at 25 m/s (instance matrices updated per frame) | 40 / 12 per unit; train 6 × 30 (e) |

**Rules:** nothing hangs below a deck's underside where boats pass (R2 keeps 6.5 m); the Ponte Grande's shops
stay outside the road's parapets (LAYOUT rule d: they belong to the bridge dress). **IP:** a generic single-arch
shop bridge, not a copy of a specific bridge's proportions or portico; the modern glass footbridge is not
copied (LAYOUT 4.7).

---

## 9. Water props

Static boats join the props BatchedMesh (section 10); moving boats are a third BatchedMesh with per-frame
matrices (bobbing, wakes from ATMOSPHERE 4.4).

| Prop | Recipe | Tris (LOD0/1) | Where |
|---|---|---|---|
| **Gondola** | an 11 m asymmetric hull (the left side 0.24 m fuller), black lacquer (`SW_LACQUER`), a **six-toothed bow iron** (`SW_WHITE`, a flat outline), a stern post, a red velvet seat (`SW_VELVET`), a gondolier on the moving ones (a 3-box figure, striped shirt, straw hat) | **120 / 72** (m) | BG (12, moored, Grand Canal mouth), moorings in the rii, the flotilla |
| **Bricola** (mooring piles) | 3 piles bundled with an iron band, 4.4 m | **48 / 24** (m) | quays (ATMOSPHERE 3.4 merges these into the quay mesh) |
| **Palina** (striped pole) | an 8-sided pole 4.7 m, white with a spiral band (`T_PALINA`, tint red, blue or green), a gilt knob | **32 / 8** (m) | water doors of the palazzi, BG |
| **Vaporetto** | 23 m, a white hull with a **green band** (`SW_GREENBAND`), a cream cabin with a window strip (`SW_GLASS`, lit at night), an open stern deck, a short mast | **72 / 60** (m) | 3 crossing the Bacino on loops, 1 at each pontoon |
| **Pontoon** (VP) | a floating 18 × 5.6 m box with a roofed waiting cabin (cream walls, green roof, no sign), a gangway to the quay | **28 / 28** (m) | VP on the Riva, ZP café pontoons on the Zattere (with café sets) |
| **Motor launch** | a 9 m varnished hull (`SW_TIMBER`), a cabin, a red-and-gold pennant | 60 / 24 (e) | the flotillas BF and SB |
| **Sandolo / topo** | 7–9 m work boats, painted hulls (ATMOSPHERE 3.4's colours), a tarp | 16 | moorings, the flotillas |
| **Training ship** (TS) | at anchor at (360, 290): a 70 × 14 m hull (an extruded plan with a raked bow and a counter stern, **white with a single blue band**, buff deck), a bowsprit, **three masts to 40 m** (8-sided, `SW_TIMBER`) with 4 yards each, furled sails as cream cylinders on the yards, a few stays as thin quads (High and Ultra) | 900 / 200 / 40 (e) | TS; ATMOSPHERE 9.6 dresses it with lights on N |

**IP:** gondolas, paline and work boats are traditional types. The vaporetti carry no operator's livery,
numbers or names. The training ship is a generic three-master, white with one blue band (not a particular
navy ship's black-and-white livery).

---

## 10. Quay, campo and street props (a props BatchedMesh: 1 draw + 1 shadow)

| Prop | Recipe | Tris (LOD0/1) | Placement |
|---|---|---|---|
| **Fanale del Molo** (ATMOSPHERE 9.1) | cast-iron post 4.2 m (scale the prototype's 4.7 m), black with a gold ring, a four-sided lantern | **80 / 56** (m) | `wants` every 24 m on the Molo, Riva and Zattere |
| **Candelabro a tre luci** | 5.5 m post, three lanterns on scrolled arms | 130 / 70 (e) | the Piazza and Piazzetta, every 30 m both sides |
| **Ferale a muro** | a lantern on an iron arm at 4.5 m on palazzo corners | 24 / 12 (e) | every 35 m on the fondamente |
| **Bollard** | an Istrian 8-sided post 0.7 m with a cap | 30 / 10 (e) | `wants` every 12 m on the quays |
| **Flagstaff** (FL) | a 24 m mast on a **bronze lathe pedestal** (plain, no reliefs), a red pennant with a gold border, waving | **104 / 68** (m) | three, 14 m apart, in front of the Basilica |
| **Leoncino** (LN) | a **wingless** red-marble lion lying down, 2.6 m, on a low plinth | **140 / 92** (m) | two, 7 m either side of (46, −110) |
| **Wellhead** | an Istrian octagonal drum 2.6 m wide with a carved band and an iron bar on top | **128 / 76** (m) | CR, SP, and one per campo in the fabric |
| **Café set** | a round table and four chairs | **70 / 40** (m) | under the Procuratie (about 120 on Medium), CR, ZP |
| **Café orchestra stand** | a 6 × 4 m platform with a canvas canopy, music stands | 120 / 30 (e) | two under PN |
| **Laundry line** | a cable across a rio with a `T_LAUNDRY` strip (2 quads, double-sided) | 4 | 30 over the rii, 5–9 m up; Low drops them |
| **Awnings, crates** | `T_AWNING` slopes, boxes | 6, 10 | Pescheria, the Molo stalls |
| **Oleander pots** | ATMOSPHERE 3.3 | | |

---

## 11. CityKit dress: gate, gantry, barriers and road ends

| Slot | Venice |
|---|---|
| `gate.dress: 'venice-dogana'` (the wing gate at the Punta) | **two rusticated Istrian pylons**, one each side: a 3 × 3 × 2.4 m base, a 2.2 m square shaft 7 m tall with rusticated corners, a cornice, a short drum and a **gilded globe** (r 0.95) carrying a small bronze sail vane that turns with the wind (the Dogana's idea, without its figure). Between them a **festoon cable at 9.5 m (lowest 8.8 m, over the 6.5 m clearance) with 9 swallow-tail pennants** in alternating `#8e1b1b` and `#d4af37`, waving in the vertex shader. A lantern under each globe at night. Posts at least 2.5 m beyond the wall line and 8.6 m from the glide line. About 400 / 60 tris, merged into the gate's own mesh. |
| `gantry.colours` | `['#8e1b1b', '#d4af37']` (LAYOUT): Venetian red with gold trim; no emblem, no text |
| Barriers | LAYOUT's three: Istrian stone `#e7e0d0` with cap `#cfc6b2` (the Molo, the Riva, the Zattere, the bridges), timber `#6b4a2e` (the Ponte di Legno, the mainland), concrete `#b9b2a5` (the causeway's inner edge). If the barrier kind takes a texture, `T_BALU` on the stone ones on the Molo |
| `roadEnd` | `{ style: 'trestle', extras: ['blocks'] }`: timber trestles striped red and white, Istrian blocks |
| Ramps | the three crest ramps are the bridges themselves (LAYOUT 2.6): no wedges to dress |

---

## 12. Detail levels per quality

| Item | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Atlases | 1024² + 512² | 2048² + 1024² | as Medium | as Medium |
| Landmark LOD0 radius | 133 m | 228 m | 298 m | 385 m |
| Landmark LOD1 to | 380 m | 650 m | 850 m | 1,100 m |
| Skyline | beyond 380 m | beyond 650 m | beyond 850 m | beyond 1,100 m |
| Fabric | the framework's simple kinds beyond 228 m; casa altane dropped | detailed under 390 m | under 510 m | under 660 m |
| Bells, bell-ringers, vanes | still | animated | animated | animated |
| Statues and balustrades | in LOD0 only (so within 133 m) | within 228 m | within 298 m | within 385 m |
| Props | lamps, bollards, flagstaffs and lions only, within 150 m; no café sets, laundry, crates | all, within 250 m | within 330 m | within 420 m |
| Boats | moored gondolas and the 3 vaporetti only; no flotilla gondoliers; the train off | all | all | all |
| Training ship | LOD1 | LOD0 within 300 m | + stays | as High |
| Shadows | the landmark mesh casts (45 m box) | 60 m box | 75 m box | 90 m box |
| Night | windows and the Campanile only | ATMOSPHERE 9.4–9.5 in full | as Medium | as Medium |

LOD switches have 10% hysteresis. The Low cuts follow LAYOUT 4.6 ("drops crowds' far rows, gondolas, laundry,
the train and the barene").

---

## 13. Draw calls and triangles

### 13.1 Per landmark (measured by `lm/count.ts` and `lm/count2.ts`)

| Landmark | LOD0 | LOD1 | LOD2 | Height |
|---|---|---|---|---|
| BT Campanile d'Oro + Loggetta | 3,002 | 292 | 46 | 98.4 |
| BA Basilica | 6,490 | 1,976 | 390 | 42.7 |
| DP Palazzo del Doge | 5,355 | 343 | 28 | 31.8 |
| SA Santa Maria della Bonaccia | 3,334 | 1,334 | 582 | 62.8 |
| DT Dogana tower | 646 | 358 | 46 | 25.6 |
| C1 / C2 columns | 372 / 320 | 264 / 272 | not drawn | 20.2 / 20.8 |
| CT Torre dell'Ora | 626 | 390 | 22 | 30.8 |
| SG San Giorgio | 1,626 | 598 | 382 | 75 |
| GU Il Voto | 1,094 | 610 | 466 | 50 |
| AS Arsenale | 346 | 158 | 96 | 25.6 |
| PN / PS Procuratie | 1,908 / 2,315 | 46 / 46 | 10 / 10 | 21.8 / 23.8 |
| LI Libreria (32 bays) | 3,188 | 52 | 10 | 21.8 |
| LT leaning campanile | 716 | 88 | 88 | 42 |
| Generic campanile: 45 m closed belfry / 60 m open belfry | 128 / 668 | 28 / 56 | 28 / 56 | 45 / 60 |
| **All 30 placements in `lm/views.ts`** | **33,824** | **7,937** | **3,822** | |

The estimated buildings of sections 6 and 8 add about 14k at LOD0 and 3k at LOD1.

### 13.2 In view (`lm/views.ts`, frustum-culled, 96° wide, landmarks at their LOD by distance)

Landmark triangles + fabric triangles. Draws with the plan of section 3: landmarks 1 + 1 shadow, skyline 1.

| View | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Grid (chase cam, east) | 6k + 1k | 6.1k + 12k | 6.3k + 24k | 6.3k + 35k |
| **Grid, looking up the Piazzetta** | 12.5k + 4k | **22.1k + 27k** | 24.4k + 40k | 24.4k + 53k |
| Leoncini, into the Piazza | 19.5k + 4k | 20.6k + 16k | 20.8k + 25k | 20.8k + 36k |
| The Piazza, westbound | 5.9k + 5k | 7k + 20k | 7.2k + 34k | 7.4k + 44k |
| The glide's midpoint | 2.6k + 2k | 7.4k + 14k | 12.4k + 26k | 20k + 47k |
| Zattere, before the kicker | 6k + 1k | 8.9k + 8k | 9.1k + 17k | 9.2k + 30k |
| Bacino postcard (title, replay) | 4.8k + 0 | 8.1k + 6k | 8.1k + 22k | 13.2k + 45k |

Add for the estimated buildings and bridges in view: at most 4k (the Ponte Grande with the Pescheria), and the
skyline's 4–7k. **Worst Medium frame: about 60k triangles of architecture, fabric and skyline in 2 + 1 landmark draws**
plus the framework's fabric draws, against LAYOUT 4.6's 60k + 110k.

### 13.3 The city's architecture draws, against LAYOUT 4.6

| Item | LAYOUT 4.6 | This plan |
|---|---|---|
| Fixed landmarks | 6–8 | **1 + 1 shadow** |
| Skyline + hills band | 2 | **1** (hills in ATMOSPHERE's backdrop) |
| Bridge kits | 3–4 | **0** (in the landmark mesh) |
| Boats, gondolas, flotilla, pontoons | 3–4 | **2** (moving boats; static ones in the props mesh) |
| Street and quay props | in "boats" and `wants` | **1 + 1 shadow** |
| **Total** | 14–18 | **7** |

---

## 14. Placement rules (check-world, DESIGN.md 1.9)

| Rule | What Venice's kit must do | Status |
|---|---|---|
| a. 4 m from asphalt + shoulder | every box above; the fabric as section 7 | measured: the nearest proposed boxes are the Dogana tower 5.4 m, the Libreria 7.1 m, the columns 7.9 / 9.0 m, the Doge 8.8 m (more after V4), Bonaccia 18.3 m |
| b. Under a glide: tops 10 m below the line | nothing new under the glide; the Punta's tip stays bare paving | unchanged |
| c. Arches | the Arco della Sera (26 m, 12 m clear); the gate's festoon at 8.8 m minimum; the Porta di Terra cable at 12.5 m minimum | passes (LAYOUT's numbers) |
| d. Water | boats, pontoons and the flotilla `ground: 'water'`; the Ponte Grande's shops are bridge dress; the Doge stands on land after V4 | passes |
| e. Landmarks over 10 m: 20 m from glide lines and ramp flights | the Dogana tower 21.3 m; Bonaccia 65.4 m; the Molo palazzi 21.1 m (LAYOUT) | passes |
| f. Backdrop sight line | nothing above 98.4 m | passes |
| g. Budget | section 13 | inside LAYOUT 4.6 |
| Venice: the 120 m rule | no `campanile` instance within 120 m of (−2, −28) | in the fill |
| Venice: fabric clearance | instance centres at least 13.6 m + the kind's radius from a route's centre line (section 7) | the framework's `radius` |
| Venice: sight lines (LAYOUT 4.3) | the Molo palazzi ≤ 17 m (the glide's view of the belfry); nothing in the Piazzetta above 2 m except the columns, lamps and flagstaffs; re-run `sim/sightlines.ts` if any box rises | holds |
| Venice: on land | every land building's footprint has `naturalHeight` ≥ `QUAY_Y` (`lm/placecheck.ts`) | holds after V4 |

---

## 15. IP safety (summary)

- **Real places, renamed and re-proportioned historic buildings.** Every landmark here is a building of the
  11th–19th century (public domain as architecture) or a generic type. None is an exact copy: the Campanile
  carries a winged sea-horse, the Basilica gulls, the columns a helmsman and a sea-horse, the clock tower stars
  and a sun; Bonaccia, Il Voto, the Procuratie, the Libreria and San Giorgio are re-proportioned.
- **No civic emblems:** no winged lion on any flag, column, gate, gantry, relief or panel; the Arsenale's land
  gate is left out; the Leoncini are wingless (as the real ones are).
- **No modern copyrighted designs:** the station is generic; no 20th- or 21st-century bridge is copied; the
  mill has no clock or name.
- **No brands:** no hotel, café, boat-line or rail names, liveries or numbers; no signs with text anywhere;
  mosaics are abstract (no figures, no lettering).
- **Nothing from other games.** Everything is drawn in code from the recipes above.

---

## 16. Engine asks (each with a fallback)

| # | Ask | Fallback |
|---|---|---|
| **E1** | Scenery kinds may supply their own material (`SceneryKit.material?: (kind) => THREE.Material`) and an extra instance attribute (`aStyle`, one byte) | the kinds use the framework's material with **vertex colours** (walls, roof, a dark band for the water storey): the fabric reads as coloured blocks, the landmarks carry the city |
| E2 | Nothing for the landmark BatchedMesh: it lives in the city art's `extras` and wraps its own `onBeforeRender`. The ask is only to confirm `renderer.info` counts a multi-draw as one call | the chunk plan of 3.5 |
| E3 | A shared `cityUniforms` object (`lights`, `uLitShare`, wind, `uTime`, `fogBaseShare`) that the city art materials can read | each material keeps a reference to ATMOSPHERE's uniforms, set in its own `update` |
| E4 | Madrid's "window hash fractions" (shared with ATMOSPHERE 9.4) | a fixed 30% lit share at night |

---

## 17. Test views (screenshots on every change)

`lm/views.ts only=views` renders the six views below with the CPU rasterizer; in the game the same eyes and
targets serve as the photo-mode presets for the builder's screenshots (muted headless Playwright only).

| View | Eye → target | What must read |
|---|---|---|
| `view-grid-piazzetta.png` | the grid → the belfry | the two columns framing the Campanile, the Libreria left, the Doge right, the Basilica's domes and south flank beyond |
| `view-postcard.png` | from San Giorgio, 32 m up, across the Bacino → the Molo | the whole Molo front: the Doge, the columns, the Libreria, the Campanile, the domes, the roofline with campanili |
| `view-glide.png` | the glide's midpoint | the Molo palazzi, the Campanile beyond, Ring B's frame |
| `view-piazza-west.png` | the Piazza westbound | the Procuratie's arcades converging on the Arco della Sera |
| `view-leoncini.png` | entering the Piazza by the lions | the Basilica's flank, the domes, the Torre dell'Ora |
| `view-title.png` | LAYOUT's `TitleShot` | the columns, the Libreria, the Dogana's globe and Bonaccia's dome against the sunset |

Elevations: `elev-sanmarco.png` and `elev-others.png`; LODs: `lods.png`.
