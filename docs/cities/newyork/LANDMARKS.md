# New York: landmarks and architecture

Every landmark, building type and street prop New York needs so that it reads at once as itself: a wet
brick canyon with fire escapes and water towers, a granite Gothic suspension bridge, an Art Deco and glass
skyline, a square of screens, an iron El and yellow cabs in the rain. Each entry gives:
- the recipe from primitives, in metres;
- the atlas cells;
- the detail levels per quality preset;
- how it is merged or instanced, and what it costs;
- where it goes and which check-world rules apply;
- how it stays original (IP safety).

**Read with:** `LAYOUT.md` (coordinates, names, places, budget) and the framework in `japan/DESIGN.md`
section 1. The atmosphere scratch (`atmo/`) owns the trees (`atmo/trees.ts`), the lamp pools and the
light list (`atmo/lights.ts`), the rain, steam and fog. The lamp posts, signs and screens here match its
lamp types and fixed-light positions.

**Every triangle count here is measured.** The recipes are real code:
- `lm/heroes.ts`: the heroes;
- `lm/blocks.ts`: the archetypes and small props;
- `lm/more.ts`: the secondary landmarks, boats and lamps.

`lm/run.ts` builds each recipe with three.js in Node and counts its triangles per detail level
(`lm/out/costs.txt`). It also lays out about 5,000 lots over LAYOUT's zone grid and counts what the camera
sees from seven viewpoints. `lm/render.py` draws the previews in `lm/out/`.

The recipes are the minimum silhouette. The build may add relief up to the budgets in section 8, which
leave room to spare.

**Assumptions:**
- The city id is **`ny`**, so `ny-rainlight` and `ny-lumen` fit the framework's id prefixes.
- Static architecture goes in `src/cities/ny/art.ts` (meshes and canvases).
- Sizes, dress names and the fixed-prop list go in `src/cities/ny/kit.ts`.

---

## 0. In one page

**What makes it New York, in order of importance** (if time runs short, build from the top):
1. **The canyon.** Six- to nine-storey brick fronts close to the road, with cornices, zig-zag fire escapes,
   rooftop water towers, lit windows, and steam from the street.
2. **The Granite Bridge.** Two rain-dark granite towers, each with one tall pointed arch. Cables sweep
   down to head height at the crown, with a harp of hangers and a necklace of lights.
3. **The skyline.** It reads from everywhere:
   - the **Aurelian**, a 380 m Deco tower with a stepped crown of four glowing amber lanterns;
   - **Vela**, a 420 m twisted glass tower with a lit sail;
   - Midtown's setback towers behind them.
4. **Lumen Square.** Two 150 m screen towers (the Lumen Gate) frame the Leap, and six screen-clad
   blocks wear fictional brands.
5. **The El.** Green riveted steel over Iron Avenue: columns at both kerbs, half-through plate girders,
   and a silver train.
6. **Yellow cabs**, bishop's-crook lamps, mast-arm signals, hydrants and striped steam stacks.
7. **The working river.** The ferry and its iron terminal, a red tug, a fireboat, barges, the ORBELLA
   SUGAR sign, and container cranes on the horizon.

**Who carries each key view** (renders in `lm/out/`):

| View | What frames it | Preview |
|---|---|---|
| Sprint grid, looking west down Ropewalk | the warehouse canyon, water towers, the Aurelian's lanterns on the axis 2 km away | (cost only) |
| Wharf Road reveal | ORBELLA SUGAR red over the river, the bridge, the whole Manhattan skyline | (cost only) |
| The Brooklyn approach | the east anchorage and tower, the arch, the Aurelian 8° right | `approach-night.png` |
| The crown, looking west | the west tower's arch frames the Lumen Gate's gap; the Aurelian 11° right, Vela 42° left | `crown-day.png`, `crown-night.png` |
| The Leap's lip | the two Lumen Gate towers and their screens; the Terrace Building's crowd on the left | `lip-night.png` |
| Lantern Avenue | theatre marquees both sides, the Clockworks ahead, Vela behind it | (cost only) |
| Iron Avenue | a tunnel of El columns and girders | `el.png` |

The heroes on one sheet at one scale: `sheet.png`. The tower, close: `tower.png`. The heroes at night:
`heroes-night.png`. Also `props.png` and `boats.png`.

**Cost on Medium**, New York's own static architecture in the worst view (measured, section 8):
- about 22–25 draw calls on the main pass plus 3–4 on the shadow pass, against LAYOUT's 42–46 for all of
  New York (which includes rain, steam and reflections);
- about 60–110k triangles, against LAYOUT's 260–290k.

**Proposed changes** (detail in section 9):
1. **The arch's spring line moves from 48 m to 39.5 m** (an equilateral pointed arch). The clear width
   (26 m) and the apex (62 m) stay, so every framing angle in LAYOUT stays.
2. **A check-world rule for overhead structures along a road (the El).** The underside must be at least
   road + 4.8 m. The El has 5.2 m; the arch rule's 6.5 m doesn't apply to it.
3. **A new place: the Terrace Building** under the Leap crowd: 46 × 26 m at (−560, 45), roof terrace at
   22 m.
4. **The district fill covers every zone**, not only LAYOUT's road-side strips, with exclusions.
   It is about 5,000 lots.
5. **Fewer draw calls than LAYOUT section 7 allots** for street props and the El: they merge into the
   district tiles. The budget table is restated in section 8.
6. **The far skyline is real geometry in the framework's `skyline` backdrop**, not painted cards.
7. **Textures:** one 2048² facade atlas instead of eight 1024² atlases. About 31 MB in all.

---

## 1. Conventions and how this maps to the framework

**Frame** (LAYOUT's):
- +x is east (Brooklyn), +z is south (the harbour), y is up.
- The water is at y 0 and the street at about 5 m.
- The origin is mid-span on the Granite Bridge's axis (z = 0).
- Recipes are in local frames, stated with each one.

**Detail levels:**

| Level | Meaning | Medium | Low | High | Ultra |
|---|---|---|---|---|---|
| **L0** | full recipe | within 450 m, in 200 m tiles | 300 m | 600 m | 800 m |
| **L1** | massing with the atlas (cornice and crown kept; no fire escapes, awnings or props) | 450–1,200 m, in 1,200 m sectors | 300–700 m | 600–1,600 m | 800–2,000 m |
| **L2** | a box (or the hero's L1) inside the skyline backdrop | beyond 1,200 m | beyond 700 m | beyond 1,600 m | beyond 2,000 m |

Heroes and big landmarks are always built: they are seen from everywhere. They switch L0 to L1 at 600 m on
Medium, by moving whole hero chunks between two merged meshes (section 2.4).

**Framework hooks used:**

| Hook | What uses it |
|---|---|
| `CityKit.props.fixed` (built for every route) | the heroes, landmarks and boats |
| `props.wants(track)` | the street props, placed along the race roads per `lampZones` and the light list |
| `props.brands` | the fictional brands of LAYOUT section 8 |
| `RouteDef.dressedSpans` | `ny-granite-arches`, `ny-flyover-trestle` and `ny-bascule` replace the default box pillars |
| `BackdropDef` kind `'skyline'` | the far ring (section 2.4) |
| `lampZones` | `atmo/lights.ts` owns them; the post recipes are in section 6 |
| `arches` | not used: New York has no gate arches over the road (the bridge towers are part of the bridge chunk; the El has its own rule) |

**"Draws"** counts draw calls on Medium as in Japan's table: main pass + shadow pass.

---

## 2. The shared rendering plan

### 2.1 One city material for all static architecture

Every opaque static building, bridge, El and street-prop triangle uses **one** `MeshStandardMaterial`,
`nyCityMaterial`, patched with `onBeforeCompile` like the existing `roadEnd.ts` and `nightGlow`. So a
merged chunk is one draw call, plus one in the shadow pass when it is inside the shadow frustum.

**Per-vertex inputs:**

| Attribute | Holds |
|---|---|
| `position`, `normal` | as usual |
| `uv` | metres along the face (u across, v up) |
| `aCell` (vec4) | the atlas cell's rectangle |
| `color` | an RGB tint, from per-lot colour variety (brick ±8 % hue, paint colours), and A = flood intensity |
| `aSurf` (vec4, unsigned bytes) | roughness class; metal; emissive class (0 none, 1 windows, 2 lamp or lantern, 3 sign, 4 aviation with blink phase); thin-part flag for wire widening |

**In the fragment shader:**
- **Tiling.** `uvCell = aCell.xy + fract(uv / tile) * aCell.zw`, sampled with `textureGrad` from the
  derivatives of the un-wrapped coordinates, so mip levels don't seam at tile edges. Each cell has a
  2-texel gutter.
- **Albedo.** Atlas RGB × tint.
- **Glass and windows.** Atlas alpha is the glass mask, 1 on window panes. Glass gets roughness 0.08 and
  metalness 0. In the day it reflects the environment (the existing env bake).
- **Lit windows** (`uLights`). Each pane hashes `floor(worldPos / bay)` with the lot's seed. It is lit when
  `hash < litShare`. `litShare` rises with `uLights`:
  - 0 by day;
  - 0.35 at dusk;
  - 0.55 at night;
  - office cells drop to 0.3 after 22 h.

  Lit panes are warm `#ffcf8a` (70 %) or cool `#cfe0ff` (30 %), with a fake 0.3 m reveal: the pane is
  sampled at an offset along the view direction in tangent space, and the edge is darkened. That gives
  depth with no triangles. No flicker.
- **Wet** (`uWet`):
  - albedo darkens by 25 % × porosity (stone and brick 1, metal 0.3, glass 0);
  - faces pointing up (`normal.y > 0.6`: ledges, sills, roofs, decks) go to roughness 0.12;
  - facades get vertical streaks: a 1D noise in u stretched in v, at 0.4 × `uWet`.

  This is what makes the canyon glisten without screen-space reflections.
- **Emissive classes:**
  - 2: lanterns and lamp heads glow by `uLights × 1.8`;
  - 3: signs and marquee bulbs;
  - 4: aviation lights blink at 1 Hz with a per-vertex phase.
- **Floodlighting.** Colour A is baked per vertex at build time: 1 at a floodlight's foot, falling to 0
  over the lit height. The shader adds `albedo × A × uLights × floodColour`. This is how the bridge
  towers, the Aurelian's setbacks and the Courthouse portico glow at night, with no lights.

**Shadows.** The same merged meshes are drawn by three.js's depth material. Only chunks inside Medium's
60 m shadow extent are drawn there: typically 1–3 tiles plus the bridge chunk while on the bridge.

**The lattice material** (`nyLatticeMaterial`). The same shader with `alphaTest: 0.5`, double-sided. It
covers every see-through part:
- fire-escape lattices;
- railings;
- the bridge's stiffening trusses;
- the Riveter and Northgate lattices;
- grandstand backs.

It is **one mesh for the whole city** (about 35–45k triangles in all, always drawn): one draw call plus
one shadow draw, instead of one per tile. Discard happens only in that draw, so early depth testing stays
on for every opaque facade.

**Wire widening** (lattice material only). Cables, hangers, the El's rails and thin masts are flagged in
`aSurf`. The vertex shader pushes them out along their normals to at least 0.75 px at their distance,
and the fragment's alpha (used as coverage, with alpha-to-coverage under SMAA) falls by the same ratio.
At 500 m a pixel is about 0.53 m on Medium, so a 0.14 m hanger would otherwise shimmer. Widened, the
220 hangers read as a soft harp.

### 2.2 The facade atlas (2048², 8 × 8 cells of 256 px, drawn on a canvas at load)

**Memory.** One RGBA 2048² texture with mipmaps is about 22 MB, against LAYOUT's estimate of eight 1024²
(about 40 MB). Every cell is drawn procedurally: rectangles, gradients, noise and arches on a 2D canvas.
No images are loaded.

**Tile sizes** are the real-world size of one repeat of a cell, so storeys and bays come out right on any
building size. "Glass" means the cell's alpha marks panes.

| Group | Cell | Base colour | Tile (m) | What is drawn | Glass |
|---|---|---|---|---|---|
| Masonry | `granite` | `#8d877e` | 4 × 2 | ashlar courses, 0.6 m blocks, rusticated joints | – |
| | `graniteDark` | `#5f5a54` | 4 × 2 | the same, wet and stained (waterline, pier) | – |
| | `granitePale` | `#a8a196` | 2 × 1 | smooth dressed stone for mouldings, string courses, columns | – |
| | `limestone` | `#c9bfa9` | 3 × 1.5 | smooth ashlar | – |
| | `limestoneWarm` | `#d4c3a0` | 3 × 1.5 | a warmer tone for cornices, spines and the podium | – |
| | `brickRed` / `brickBrown` | `#8e4a36` / `#6e4232` | 2 × 1 | running bond | – |
| | `brownstone` | `#6b4a3a` | 2 × 1 | sandstone blocks | – |
| | `castIron` / `castIronGrey` | `#d8d0bd` / `#9aa0a2` | 1 × 1 | painted cast iron | – |
| | `concrete` | `#9a968d` | 4 × 4 | | – |
| | `terracotta` | `#b9764f` | | | – |
| | `stucco` | `#b8ae9c` | | | – |
| | `sandstone` | `#b79d78` | | | – |
| Facade bays (repeating) | `bayWarehouse` | `#86483a` | 4 × 3.6 | segmental-arched windows with iron shutters (half closed), brick piers, stone sills | yes |
| | `bayTenement` | `#7d4436` | 3 × 3.2 | two-over-two sash windows, stone lintels | yes |
| | `bayBrownstone` | `#64463a` | 6 × 3.6 | one house front per tile: three windows with hooded lintels (the door is in the ground storey's row) | yes |
| | `bayCastIron` | `#cfc6b0` | 4.5 × 4.2 | tall windows between thin colonnettes, an entablature band per storey | yes |
| | `bayLimestone` | `#c3b8a2` | 3 × 3.8 | punched office windows | yes |
| | `bayDeco` | `#c8bea6` | 3 × 3.8 | continuous vertical piers, recessed dark spandrels with chevrons, windows between | yes |
| | `bayGlass` / `bayGlassBlue` | `#25323f` / `#2c4258` | 3 × 3.8 | curtain wall: mullions, spandrel bands | yes |
| | `bayShop` | `#5a4c40` | 6 × 5 | shopfront: fascia band (blank: lettering is in the neon atlas), lit window or roll-down shutter (chosen per tile by hash) | yes |
| | `bayDock` | `#4a4038` | 8 × 4.5 | loading doors with steel shutters | – |
| | `bayLobby` | `#2a3038` | 8 × 8 | a tall glass lobby | yes |
| Roofs and metal | `tar` | `#3a3836` | | | |
| | `slate` | `#4a4e54` | | | |
| | `copper` / `copperDark` | `#4f8f7a` / `#356a5b` | | verdigris | |
| | `gold` | `#c9a24a` | | | |
| | `timber` / `timberDark` | `#6f5238` / `#4d3a2a` | | water-tower staves and hoops | |
| | `steelBlue` | `#5e7385` | | | |
| | `steelGreen` | `#3d5a4c` | | the El, with rivet rows | |
| | `steelBlack` | `#2c2e31` | | | |
| | `steelRust` | `#7a4a32` | | | |
| | `ironBlack` | `#222326` | | | |
| | `aluminium` | `#b8bcc0` | | | |
| | `stainless` | `#c6cbd0` | | the El train, fluted | |
| | `bronze` | `#7a5a34` | | | |
| Lights and faces | `lantern` | `#ffb24a` | | amber mullioned panes | |
| | `lampWhite` | `#fff2d0` | | | |
| | `clockFace` | `#f4ecd0` | | Roman numerals and a ring | |
| | `aviation` | `#ff2a1a` | | | |
| | `glassDark` / `glassWarm` / `glassGreen` | | | | yes |
| Small parts | `white` | | | | |
| | `red` | | | | |
| | `yellow` | `#e8b923` | | cabs | |
| | `orange` | `#e06a1e` | | works | |
| | `canvas` (awnings, per-vertex tint) | | | | |
| | `hullBlack` / `hullRed` | | | | |
| | `containers` | | | container ends in four dull colours | |
| Lattice (alpha, in the lattice material) | `fireEscape` | `#1e1f21` | 6 × 3.6 | zig-zag stair, platform rails, drop ladder | – |
| | `truss` | `#4a5c6a` | 6 × 3.6 | Warren truss with verticals | – |
| | `lattice` | `#59707e` | 4 × 4 | double-diagonal riveted lattice | – |
| | `railing` | `#2a2c2e` | 2 × 1.1 | bars and a handrail | – |

That is 61 cells of 64. The three spares are kept for the build.

### 2.3 The other textures and the draws they cost

| Texture | Size | What it holds | Mesh and material | Draws |
|---|---|---|---|---|
| **Neon atlas** | 1024² RGBA, static | Every sign face, drawn as neon tubes (canvas strokes with `shadowBlur` glow) in original lettering, plus their unlit daytime look in the lower half. Signs: ORBELLA SUGAR and its sugar-cube icon, NIGHTJAR NOODLES with a bird-and-bowl icon, LUME FERRIES, CORNICHE CRUISES, GREYWATER COFFEE, HALVARD OUTFITTERS, GELATERIA LUME, GLIMMERWICK, RADIO SOLMARA 98.4, the three marquees (THE TIN LIGHTHOUSE, MOONLIGHT ON PIER 9, SEVEN BELLS), IRON AV LINE, the koi (a 6-frame flip in one strip), TAXI roof lights, and fleet numbers | one merged "neon" mesh of quads, emissive (`uLights`), no shadow | 1 |
| **Screen texture** | 1024 × 512, redrawn only when an ad changes (one slot every 8–12 s) | 8 ad slots (SOLMARA FIZZ, TIDEGRIP, DRIFTWING GP, …), the leaderboard (redrawn at each position change), and the race feed slot | one merged "screens" mesh (Lumen Gate wraps, square screens, tickers); the shader scrolls tickers and crossfades slots with `uTime`. High: the race feed is a 256 × 144 render target | 1 |
| **Glow sprites** | 64² radial gradient | lamp halos, lantern halos, aviation lights (blinking), the bridges' necklace bulbs, window sparkle on the heroes | one instanced additive quad mesh (shared with `atmo/lights.ts`'s list) | 1 |

**GPU memory:** facade 22 MB, neon 5.6 MB, screens 2.8 MB, glow < 0.1 MB. About **31 MB**, inside
LAYOUT's 40 MB.

### 2.4 Tiles, sectors, hero chunks and the skyline backdrop

- **L0 tiles** (200 m squares). Each holds one merged city-material mesh with:
  - every L0 lot whose centre is in the tile;
  - its rooftop water towers;
  - the street props on that tile's roads;
  - the El's bays and bents;
  - fire-escape platforms and awnings.

  Lattices go in the city-wide lattice mesh. Tiles are built on load in Node-fast code, as `Track` is
  today: about 5,000 lots, 533k triangles at L0 in all (measured), so generation stays well under 1M.
  - **Low and Medium build L0 only within 900 m of the race roads.** The rest of the city never gets
    that close.
- **L1 sectors** (1,200 m; 3 × 3 over the 3.6 × 3.35 km city). One merged mesh per sector of every lot
  at L1. A tile within the L0 radius hides its lots in the sector mesh by a per-vertex tile id compared
  against a 64-entry uniform bitmask (`uHideTiles`): the vertex shader collapses hidden lots to a point.
  So switching detail costs no rebuild and no extra draw.
- **The skyline backdrop** (framework `BackdropDef` kind `'skyline'`). One merged mesh holding:
  - every lot's L2 box beyond the L1 radius (about 2,500 lots × 10 triangles);
  - the Midtown and Downtown Brooklyn towers (deco and glass L1 shapes);
  - the Riveter Bridge, the Northgate Arch, the harbour statue, the container cranes and ship;
  - the cliffs' lights.

  It is drawn with its depth pushed into a slab just inside the far plane
  (`gl_Position.z = mix(0.996, 0.9995, depth01) * gl_Position.w`). It still hides itself correctly
  (Midtown's towers occlude each other), but never clips at Medium's 3,600 m far plane and never pokes
  through the nearer city. That is **1 draw, about 35k triangles**, with no frustum culling, a window-light
  pass by the same shader, and no shadow.
- **Hero chunks.** All the heroes and landmarks merge into **two** meshes: "heroes near" (L0) and
  "heroes far" (L1). Each hero's vertices carry its id, and the same bitmask trick hides it in one mesh or
  the other by distance (600 m on Medium). That is **2 draws** in all, about 4.7k triangles at L0 for
  everything. The bridge chunk is separate (below).
- **The bridge chunk.** It holds:
  - the towers, anchorages and steel deck;
  - the 32 approach arch bays and their market stalls;
  - the Flyover's bents and spans;
  - the bascule and its hut.

  It is one city-material mesh, always drawn: **1 draw + 1 shadow** when it is near.

**Measured cost of the fill.** `lm/run.ts`, section 3, with LAYOUT's zone grid:
- blocks per zone, 18 m streets, two rows of lots per block;
- lots dropped within the race corridors (half-width + 2.6 m shoulder + 4 m + half the lot);
- lots dropped on every hero, landmark or prop footprint (+6 m), within 20 m of both glide lines, and
  on Iron Avenue.

That leaves **4,953 lots**:

| Zone | Lots |
|---|---|
| Brooklyn | 2,232 |
| Manhattan | 1,532 |
| Midtown | 446 |
| Downtown | 382 |
| Wharf | 224 |
| Heights | 70 |
| Civic | 67 |

With the recipe archetypes as measured (section 5), counting lots within ±50° of the view:

| Viewpoint | Medium: L0 lots / tiles | L1 lots / sectors | Triangles | Draws (tiles + sectors + backdrop) | Low | High |
|---|---|---|---|---|---|---|
| Sprint grid | 17 / 6 | 198 / 2 | 6.2k | 9 | 1.6k, 8 | 15k, 13 |
| Wharf Road reveal | 5 / 4 | 188 / 5 | 4.3k | 10 | 0.8k, 6 | 11k, 13 |
| Granite crown | 23 / 4 | 449 / 6 | 10.6k | 11 | 2.5k, 5 | 23k, 18 |
| Leap lip | 61 / 9 | 630 / 3 | 21.7k | 13 | 5.3k, 7 | 41k, 19 |
| Lantern Avenue | 96 / 10 | 377 / 2 | 28.2k | 13 | 9.9k, 12 | 41k, 19 |
| Iron Avenue | 75 / 10 | 190 / 2 | 15.1k | 13 | 9.5k, 9 | 17k, 18 |
| Quay, under the bridge | 16 / 6 | 300 / 4 | 7.3k | 11 | 1.4k, 8 | 15k, 12 |

**The recipes leave triangle headroom.** Section 5 spends it on the lots that face race roads: up to
600 triangles each at L0. At worst that adds 96 × 400 ≈ 40k triangles (Lantern Avenue), so the district
total stays under 70k against LAYOUT's 110–140k.

---

## 3. The heroes

### 3.1 The Granite Bridge (stone towers, steel deck, approaches)

**The silhouette that must read.**
- **The towers.** Two rain-dark granite towers, 90 m tall and 40 m across the river. Each is pierced by
  one tall **equilateral pointed arch**: 26 m clear, apex 62 m. Its legs are slender (about 7 m of stone
  each side) and battered.
- **The crown.** A deep corbelled cornice, then an attic with a row of small blind lancets, and on top two
  copper-roofed saddle houses where the cables cross. Four iron lanterns stand at the corners, with red
  lights on the saddles.
- **The cables.** They fall from the saddles to 4 m above the road at the crown, so at the top of the
  bridge they pass at head height, with a dense harp of vertical hangers.

**The arch's proportions:** 26/40 = 0.65 of the tower's width, and an apex at 62/90 = 0.69 of its height.
Those are what make it graceful rather than stubby.

**Tower recipe** (`graniteTower`). Local frame: origin on the water at the tower's centre, x along the
bridge (the road runs through the arch along x), z across.

| Part | Recipe | Cell |
|---|---|---|
| Pier and cutwaters | A hexagonal prism pointed up- and downstream (±11 × ±28), from −3 to 4 m, then a ±10 × ±26.5 course to 6 m | `graniteDark`, `granite` |
| Shaft (6–74 m) | The face outline (±20 m across, 6–74 m) with the arch hole cut out: sill 23.5 m (under the deck structure), straight jambs to the spring at **39.5 m**, two arcs of radius 26 to the apex at 62 m. Extruded 18 m along x. **Batter:** the river faces lean in from ±9 to ±8 m and the legs' outer faces from ±20 to ±18.7 m by 74 m; the jambs stay plumb, so the clear width stays 26 m. | `granite` |
| Archivolt | A 1.4 m moulded band round the opening, 0.7 m proud, both river faces | `granitePale` |
| Corner buttresses | 2.2 m wide, proud 0.8 m on the faces, full height | `granite` |
| String course | 0.8 m band at the spring line, across both legs (not the opening) | `granitePale` |
| Blind lancets (L0) | One per leg per face: 3.2 m wide, 28 → 52 m plus a pointed head, 0.4 m deep | `graniteDark` |
| Medallion (L0) | A disc of radius 1.9 at 68 m over the apex | `granitePale` |
| Corbel table, cornice | 74–75.5 m (+0.5 each side), 75.5–77.5 m (+1.3) | `granitePale`, `granite` |
| Attic | 77.5–84.5 m, inset 0.6 m; **5 blind lancets per river face** (2.4 m wide, 78.6 → 81.6 + head; L0); a cap to 85.5 m | `granite`, `graniteDark`, `granitePale` |
| Saddle houses | Two, at z ±11 (the cable planes): 12 × 3.4 × 3 m, with copper half-barrel roofs (radius 1.7, axis along the cable) to 90.2 m | `granite`, `copperDark` |
| Lights | Aviation lights at 90.4 m on each saddle. Four corner lanterns: 2.6 m iron post, 1.2 m lantern, pyramid cap (L0); a single glowing post at L1 | `aviation`, `ironBlack`, `lantern` |

**Measured:** L0 1,564 / L1 628 / L2 468 triangles per tower. **Proposed refinement for the build:**
cutwater copings and a darker band of wet granite up to 1.5 m.

**Anchorages** (`anchorage`): 44 × 44 m granite blocks, tops 2 m above the deck (27.5 m west, 27 m east).
- a dark plinth;
- two side masses either side of the 19 m roadway core, battered 1 m;
- a pale cornice band and coping;
- iron cable shoes on top;
- an 18 m blind round arch on each side face (L0).

Measured 232 / 120 triangles.

**Steel** (`bridgeSteel`), from the shoes at x 386 (east) and −286 (west) over saddles at 86 m:

| Part | Recipe | Cell |
|---|---|---|
| Main cables | Main span y = 34 + 52·(x/215)²; the side spans are near-straight, with sags of 5 m (east) and 2 m (west). One tube per span (radius 0.55, kinked at the saddles), 8 sides at L0 and 5 at L1, flagged as thin parts | `steelBlack` |
| Hangers | Every 6 m along both cable planes, 0.14 m square, none within 5 m of a tower: **220 in all** | `steelBlack` |
| Walkways | Outboard at z ±(9.3 to 12) | `granitePale` |
| Railings | 1.1 m alpha railings at z ±12 | `railing` |
| Stiffening truss | 3.5 m deep alpha Warren truss under each deck edge | `truss` |
| Underside | A steel bottom plate; floor beams every 6 m at L0, seen from the Quay | `steelBlue` |
| Lamps | A twin-globe lamp every 30 m at z ±10.6, kept 12 m from the towers: 44 posts | section 6 |

**Approach arch bays** (`approachBay`). Each is 24 m along the road and 26 m across; `h` is the deck
underside's height above the ground.
- **h ≥ 12 m:** a semicircular arch of 18 m span, springing at h − 11 m (so arches are 9–16 m tall, as
  LAYOUT says), with 3 m piers. At L0, a voussoir ring 1.4 m wide, pier pilasters, and a string course
  under the road's own skirt.
- **h < 12 m:** a walled embankment bay.

Measured 292 / 60 triangles for an 18 m bay and 36 for a low one.

**The whole bridge chunk, measured:**

| Part | L0 | L1 |
|---|---|---|
| Towers, anchorages and steel | 11,304 (stone 3,528, metal 6,640, emissive 240, lattice 896) | 5,584 |
| The 32 approach bays (Brooklyn 19, Manhattan 8, exit ramp 5) | 7,040 | 1,704 |
| Flyover | 4,570 | 970 |
| Bascule and hut | 156 | |
| **Total** | **about 23k** | **about 8.3k** |

Against LAYOUT: 25k for the bridge and 18k for arches and Flyover.

**Draws:** bridge chunk 1 + 1; its lattice parts are in the city lattice mesh.

**How the approaches are placed:**
- The approaches and the Flyover are route-relative `dressedSpans`:
  - `{dress: 'ny-granite-arches'}` for sprint 1,726–2,136, 2,880–3,078 and 3,112–3,234, and circuit
    2,159–2,277 and 2,311–2,433;
  - `{dress: 'ny-flyover-trestle'}` for circuit 1,709–2,159.
- A bay is placed every 24 m along the centreline, yawed to the tangent. On the r 130 Anchorage Curve
  the bays become wedges (the outer face 26/130 longer). The bay shape is extruded between the two
  sample frames, not as a rigid box.
- `dressedSpans` suppress the default box pillars.
- **The two approaches that share stone with the sprint are built once.** The Manhattan approach is on
  both routes; the build keys bays by world position, so it is not built twice.

**Placement and checks:**
- Towers at x ±215 (feet in the river), anchorages at x −300 and 400, on the axis z = 0. These are fixed
  (`props.fixed`).
- check-world rule c: the arch's jambs stand 13 m from the axis. The road's half-width at the towers is
  6.5 m (wall line about 7 m), so the jambs stand about 6 m beyond the wall line; the rule asks 2.5 m.
- The opening's head (62 m) is far above anything; the sill (23.5 m) is under the deck.
- Rule e doesn't apply: no glide line is near.

**The Arch Sunset** (`sunYaw 0.07`, 18.3 → 19.0 h; the sun about 4° up while the player crosses, 58–69 s in). Seen from the crown, the sun meets the west
tower at y 46.2 m. With spring 39.5 the opening there is ±12.12 m wide (±3.23°), so the sun's 0.53° disc
sits inside the arch, between the Lumen Gate towers.

**Night:**
- **Necklace.** A glow sprite every 6 m on both main cables (about 230). `atmo/lights.ts` uses one water
  streak per 24 m.
- The four lanterns and the twin-globe lamps.
- Aviation lights on the saddles.
- **Floodlight A:** from the cutwater (A = 1 at 6 m) fading to 0 at 74 m on both river faces, warm
  `#ffd9a8`. The arch's underside stays dark, so the arch reads as a black lancet in a glowing tower.

**IP:**
- The real 1883 bridge has two arches per tower, a diagonal stay web and its own cornice and attic
  profile.
- Ours has one equilateral lancet per tower, no stays, blind lancets on the legs, an attic arcade and
  copper saddle houses.
- It evokes a 19th-century stone suspension bridge without copying one. The masonry Gothic vocabulary
  itself is public domain.

### 3.2 The Aurelian Building (Art Deco, 380 m)

**The silhouette that must read.** A limestone setback tower. It rises from a 70 m podium through a
63 m lower stage and a 54 m cross-plan shaft (each corner notched 6 m), with a pale spine running up the
middle of each face. Three copper-banded setbacks lead into the **Lantern Crown**: four stacked octagonal
drums of tall amber windows, each narrower than the last, with copper skirts between. A gold spire carries
a white beacon.

**Proportions:**
- height to base 380/70 = 5.4;
- the setbacks start at 62 % of the height;
- the crown (320–364 m) is 12 % of the height.

At night the crown is a glowing amber pagoda of light, visible from every part of the race.

**Recipe** (`aurelian`; local frame at the foot, which is 7 m above the water at (−1500, −300)):

| Stage | Plan | Height (m) | Cell |
|---|---|---|---|
| Podium | notched square, ±35 m, corners notched 4 m; a bronze portal 14 × 18 m on each face (L0) | 0–28, cornice 28–30 | `limestone`, `limestoneWarm`, `bronze` |
| Lower stage | notched ±31.5, corners 6.5 | 30–66, cornice 66–68 | `bayDeco`, `limestoneWarm` |
| Shaft | notched ±27, corners 6 | 68–236 | `bayDeco` |
| Spines | 12 m wide, 1.4 m proud, centred on each face, rising to 244 m under copper pyramid caps | 68–244 | `limestoneWarm`, `copper` |
| Copper band | notched ±27.6 | 232–236 | `copper` |
| Setback 1 | notched ±21, corners 5; copper band | 236–276 | `bayDeco`, `copper` |
| Setback 2 | notched ±16, corners 4; copper band | 276–304 | `bayDeco`, `copper` |
| Octagon | radius 15.5, then a copper skirt to radius 13 | 304–316, skirt 316–320 | `limestoneWarm`, `copper` |
| Lantern Crown | four octagonal drums of amber windows, radius and height 12.5 × 12, 10 × 10.5, 7.8 × 9 and 5.6 × 7.5. Copper fins on the 8 corners of each drum (L0). A 2.5 m copper skirt above each, tapering to the next drum | 320–364 | `lantern` (emissive), `copper` |
| Spire and beacon | a gold lathe spire, radius 1.6 → 0.15, 11 m; a white beacon sphere | 364–380 | `gold`, `lampWhite` |

**Measured:** L0 1,128 / L1 696 triangles.

**Room for relief** (within the heroes' 18k):
- the podium's three-bay entrance colonnade;
- chevron spandrel panels as real 0.3 m reliefs on the shaft's lowest 30 m (about 1.5k triangles);
- eight copper "pinnacle" fins on setback 1.

**Night:**
- the drums are emissive class 2 (`uLights × 1.8`);
- the setbacks are floodlit (A = 1 at each copper band, fading upward over 20 m);
- the beacon glows;
- shaft windows lit at the office rate;
- a red aviation light on the spire.

**Placement:** fixed at (−1500, −300), 536 m from the nearest road edge (at circuit metre 122). It is far
from every glide and corridor, so no check-world interaction. It sits 5° left of the start straight and
11° right of the road on the bridge.

**IP.** Not the Empire State Building: that has a mooring mast, an antenna and a limestone shaft with
aluminium piers. Not the Chrysler Building: that has terraced sunburst arches with triangular windows, a
stainless needle and eagle gargoyles.

The Aurelian's identity is the **octagonal lantern drums**, an original element. Its other features are
the generic 1920s–30s setback-and-copper vocabulary (public domain).

### 3.3 Vela Tower (glass, 420 m)

**The silhouette that must read.** A dark faceted glass tower. Its plan is a 60 m square with two opposite
corners chamfered 12 m. It **twists 0.38 rad (22°) and tapers to 62 %** as it rises. A **glowing sail**
on the roof climbs from the south-east corner to a tip over the north-west corner at 420 m. LED seams run
up the six corners, so the twist reads at night.

**Recipe** (`vela`; local frame at the foot, (−1100, 1000)):

| Part | Recipe | Cell |
|---|---|---|
| Plan B | (30, −18), (30, 30), (−18, 30), (−30, 18), (−30, −30), (18, −30) | |
| Lobby | B scaled 0.9, 0–24 m; an aluminium canopy band at 22–24 m | `bayLobby`, `aluminium` |
| Lower body | flat-faceted loft from B at 24 m to M = B rotated 0.14 rad and scaled 0.86, at 210 m | `bayGlass` |
| Upper body | loft from M to T = B rotated 0.38 rad and scaled 0.62, at 366 m; a flat roof | `bayGlass`, `tar` |
| The sail | Two glass faces 1.6 m apart on T's long diagonal (south-east to north-west). The top edge is 48·u^1.7 above the roof (u = 0 at the SE corner, 1 at NW), so it sweeps up like a sail's leech. It bows 4.5 m to the south-west. 10 × 6 cells at L0, 5 × 3 at L1 | `lampWhite` (emissive) |
| Spars | the luff (the vertical NW edge, 366–414 m) and the leech, as aluminium tubes; an aviation light at 414.8 m | `aluminium`, `aviation` |
| Seams | a tube of radius 0.35 up each of the six corners, B → M → T | `lampWhite` (emissive) |

**Measured:** L0 548 / L1 308 triangles.

**Room for relief:** a 3 m spandrel step every 30 storeys (a thin aluminium band), and mullion fins on the
lobby.

**Night.** The sail glows white-blue (`#e8f0ff`) by `uLights`. A slow 20 s brightness wave travels up the
sail; this is the only motion. The seams glow, and the glass shows the office window rate.

**Placement:** fixed at (−1100, 1000), the tallest thing in every southward and westward view. Far from
roads and glides.

**IP.** Not One World Trade Center: that is a square-plan obelisk whose chamfers make eight triangular
facets, with a spire. Not the Citigroup Center: that has a 45° slanted crown. Vela's twist plus its
asymmetric fabric-like sail are original.

### 3.4 The Lumen Gate and Lumen Square

**The silhouette that must read.** Two 150 m screen towers, 28 m square, with 48 m between their inner
faces (z ±24). The arriving cars see screens wrapping round each tower's inner corner: 16 m on the east
face, round a 6.8 m radius, 20 m along the inner face. A pink ticker band runs round the top, and a neon
cornice crowns each. Around them, six screen-clad blocks (95–140 m) stack three to five screens up their
square-facing faces.

**Recipe** (`lumenTower`). Local frame: footprint centred, the inner face is +z, the east face +x. **The
north tower uses it as is; the south tower is mirrored in z.**

| Part | Recipe | Cell |
|---|---|---|
| Body | 28 × 136 × 28 m; a crown 24 × 14 × 24 m to 150 m; an aluminium band at 135 m | `bayGlass`, `aluminium` |
| Neon cornice | 24.6 m square, 0.8 m, at 149.2 m | `neonCyan` (neon mesh) |
| Wrap screen | 10–118 m high, along the path (14.8, −8) → (14.8, 8) → a quarter circle about (8, 8), radius 6.8 → (8, 14.8) → (−12, 14.8). 12 segments at L0 | screens |
| Ticker | a band round all four sides at 122–127 m | screens (scrolling) |
| Billboard | 20 × 28 m on the outer face at 40–68 m | screens |
| Canopy | over the square-side shopfronts at 6 m | `neonCyan` |

**Measured:** L0 104 / L1 92 triangles per tower.

**Screen blocks** (`screenBlock(w, d, top, seed)`), the six LAYOUT places:
- a 12 m podium of shopfronts;
- a tower (w − 6) × (d − 6) to `top`, glass or limestone by seed;
- a neon marquee band at 5 m;
- 3–5 screens up the square-facing face, each proud of the last, to at most 96 m;
- a rooftop lattice sign frame with a neon face (L0).

Measured 96 / 72 triangles for 70 × 50 × 140 m.

**Each block's special:**

| Block | Special |
|---|---|
| North | the big race-feed screen |
| South | the neon koi: 6 frames in the neon atlas, swapped at 6 fps by a UV offset |
| South-east | a theatre marquee |
| North-west | a neon stack of four blade signs |

**What each screen shows** (matching `atmo/lights.ts`):

| Screen | Shows |
|---|---|
| Gate north, inner face | DRIFTWING GP |
| Gate south, inner face | the leaderboard |
| North block | SOLMARA FIZZ, rotating with the race feed |
| South block | TIDEGRIP |
| North-east and south-east | rotating fictional ads |

**Draws:** bodies in the hero chunks; all screens 1; all neon 1.

**Placement.** Fixed at LAYOUT's six places and (−690, ∓38). The towers stand 26–41 m from the circuit's
road edge, the Leap's gap between them.
- Rule e: the Leap's glide lines pass between them at z ≈ 1.5 (y 16.6), so the inner faces are 22.0 m
  (south) and 25.2 m (north) from them, measured on `out/ny-geo.json`. They keep the 20 m.
- The screens are fully original artwork drawn on the canvas.

**IP.** The real square's specific buildings, its ball and its signs aren't reproduced. A square of
screens and theatre marquees is a generic urban form. Every brand is invented, and LAYOUT recommends a
trademark search before shipping.

### 3.5 The Clockworks (cast iron, 72 m)

**The silhouette that must read.** A pale cast-iron block topped by a square clock stage. Four lit faces,
7 m across, sit at 55 m. Above them, a square copper dome with an open lantern and a gold finial. It is
dead ahead, 8° right, all the way down Lantern Avenue, in front of Vela.

**Recipe** (`clockworks`; local frame at the foot):

| Stage | Size | Height (m) | Cell |
|---|---|---|---|
| Body | 24 × 24 | 0–40 | `bayCastIron` |
| Cornice | 25.6 | 40–41.5 | `castIron` |
| Tower | 16 × 16 | 41.5–53.5 | `bayCastIron` |
| Clock stage | 14 × 14 | 52–60 | `castIron` |
| Clock faces | four, radius 3.5, centred at 55.5 m; iron hands (L0), set to the race clock's hour in the vertex shader | | `clockFace` (emissive) |
| Square copper dome | lathe profile radius 10 → 1.4, 4-sided | 60–67.6 | `copper` |
| Lantern | | 67.4–70.2 | `lantern` |
| Finial | | to 72 | `gold` |

**Measured:** L0 600 / L1 280 triangles. Placement: fixed at (−1035, 335), 35 m from the circuit's road
edge.

**IP.** A generic 19th-century cast-iron commercial clock tower.

---

## 4. Landmarks

Japan-style table. "Draws" are main + shadow. "Heroes" means the two hero meshes (2 + 1 in all), and
"tiles" means the merged L0 tile meshes. Triangles are L0 / L1, measured.

| Landmark | Recipe (key dimensions) | Cells | Tris | Placement | Draws |
|---|---|---|---|---|---|
| **Riveter Bridge** (horizon, steel suspension) | Towers at x ±200 on z −1650: four legs 5 × 6 m tapering 35 % to 110 m. Lattice X panels at 48–74 and 78–104 m; struts at 34, 76 and 106 m. A 7 m deck truss and a 1,120 × 40 m slab at 40 m. Two cables from the saddles at 110 m to granite anchorages at x ±560. Necklace bulbs every 30 m. | `steelBlue`, `lattice`, `truss`, `granite` | 912 | fixed; 1.15 km from the sprint | backdrop |
| **Northgate Arch** (horizon, steel through-arch) | Two ribs at z −3600 ± 12. Top chord 8 + 87(1 − t²), bottom chord 8 + 67(1 − t²), 520 m span; a lattice between them; the deck at 44 m; concrete abutments. No masonry end towers. | `steelRust`, `lattice`, `concrete` | 916 | fixed, far north | backdrop |
| **Harbour statue** | A 22-point star fort (radii 26 and 40), a lawn, a stepped foundation, the pedestal 26–47 m. The robed figure is a lathe 47–79.5 m: head, 7 crown rays, raised arm, torch flame at about 90–93 m, tablet. Faceless at 3.2 km. | `granitePale`, `granite`, copper `#6fae98`, `lantern` | 487 | fixed at (−900, 3200) | backdrop |
| **Ferry terminal** | A 12 × 8 × 56 m cast-iron shed with a glazed barrel roof (radius 6), iron end screens, and a 4.4 × 16 m clock turret at the slip end with a copper cupola to 22 m | `bayCastIron`, `glassGreen`, `castIronGrey`, `clockFace`, `copper` | 480 / 400 | (348, −215), long axis along z; 7 m off the Terminal Loop's corridor | heroes |
| **Lume ferry** | A 66 × 16 m double-ender: stadium hull, teal rubbing band, two lit cabin decks (58 × 14, then 52 × 12.4), wheelhouses at both ends, funnel, top-deck railing | `hullBlack`, teal `#2f7d78`, `glassWarm`, `white` | 194 / 136 | moored in the slip at (303, −215), stern 16.5 m from the glide line (a prop, so rule e's 20 m doesn't apply; LAYOUT's `verify.ts` passes it); bobs in the vertex shader | boats |
| **ORBELLA SUGAR** refinery and sign | A 52 × 40 × 30 m brick block with a brick cornice. On the roof's west half, a steel frame (6 legs and a lattice back) carries the sign facing west: ORBELLA in 6.5 m letters (z ±20, 39.5–46 m) over SUGAR plus the cube icon (z ±12, 35.6–39 m) | `bayWarehouse`, `brickBrown`, `steelBlack`, `lattice`, neon | 88 / 76 (+ neon quads) | (296, −580); its sign 24° right of the start grid | heroes, neon |
| **Courthouse** | Three granite steps (60 × 50 m); a 56 × 26 × 36 m body; a cornice, an attic to 35.6 m. **A ten-column portico on the north face**: columns radius 0.95–1.1 m, 20 m tall, 12 sides at L0, with bases and capitals; entablature at 24.4 m; a pediment 54 × 7.6 m | `granitePale`, `granite`, `bayLimestone` | 824 / 344 | (−440, 150), portico facing the approach (north); floodlit from 4 m (A over the portico, `#ffe6c0`) | heroes |
| **Terrace Building** (new) | A 46 × 26 × 22 m civic block: a 5 m shop storey, a limestone body, a roof terrace with a balustrade on three sides, a glass pavilion at the back, and ten pennant poles on the north edge (L0) | `bayShop`, `bayLimestone`, `limestoneWarm`, `railing`, `glassWarm` | 212 / 52 | (−560, 45); north face at z 32 (27 m from the Leap's glide line); holds the Leap crowd on its terrace | heroes |
| **Nightjar Noodles corner** | the Jog block (70 × 50 × 24 m brick) with a two-storey corner sign: a neon cyan bird over a bowl, NIGHTJAR / NOODLES vertical blade 1.2 × 8 m at the corner at 6–14 m | `bayTenement`, neon | district + 8 neon quads | (360, 166) corner | tiles, neon |
| **The El** (Iron Av Line) | Per 15 m bay: two half-through plate girders 2.2 × 0.5 m (bottoms at the 10.7 m underside, tops at 12.9 m) with top flanges and stiffeners (L0); a floor of ties; four rails at 11.8 m (L0); railings above the girders. Per bent: two lathe-turned columns at the kerbs (x −654 and −626) with flared bases and caps (L0; square at L1); knee braces; a 28.8 m cross girder whose bottom is the underside | `steelGreen`, `steelBlack`, `aluminium`, `railing` | 352 / 84 per 15 m | z −1,700 → 1,150 minus LAYOUT's 12 dropped columns; merged into tiles | tiles |
| **El train** | Four 15 m stainless cars: body 3 × 3.3 m from 12.3 m, a window band, an elliptical roof to 15.6 m, trucks (L0). The bodies' bottom 0.6 m hides behind the girders | `stainless`, `glassWarm`, `aluminium` | 320 / 160 | runs the El at 12 m/s on one of its two tracks (centred 2.5 m either side of the axis; rails at ±1.8 and ±3.2 m), on a 240 s loop. High adds a second train | 1 + 1 |
| **Cannon Street station** | Platforms 3.4 × 60 m both sides; monopitch canopies on iron columns; a gabled 14 × 16 m station house over the tracks with a lit ridge lantern; stairs down to both kerbs | `concrete`, `castIronGrey`, `slate`, `bayCastIron` | 176 / 100 | (−640, −240) | tiles |
| **The Flyover** | Riveted steel trestle bents every 18 m: two battered columns 0.9 × 0.7 m, footing ±(6 + 0.08h) m to ±6 m at the cap; a cap girder; X bracing (lattice). 18 m plate-girder spans 1.8 m deep at ±5.4 m with stiffeners (L0). Trestle lamps every 30 m | `steelBlue`, `truss` | about 4.6k / 1k for 25 bays | `dressedSpans` circuit 1,709–2,159 | bridge chunk |
| **Gowan bascule** | A 40 m leaf: two side girders (8 m tail plus 40 m, 2.4 → 0.6 m deep) and a 15 m concrete counterweight under the hinge, all rotated by atan(2.6/40); a granite pit. Its road surface is the ramp's own mesh. | `steelGreen`, `concrete`, `granite`, `railing` | 52 | `dressedSpans` sprint 1,390–1,430, hinge at x 540 | bridge chunk |
| **Operator hut** | brick 6 m, a glazed 7 × 3.2 m cab, a copper pyramid roof, warning light, two raised barrier arms | `brickRed`, `glassWarm`, `copper`, `red`, `white` | 104 / 64 | (526, 180) | bridge chunk |
| **Container cranes** (8) | Ship-to-shore portal: four 46 m legs at ±9 × ±14, a 22 × 32 m portal beam, an A-frame to 82 m, a 110 m boom at 52 m (60 m over the water), lights at both ends | `red`, `white`, `lattice`, `aviation` | 104 each | 2.4 km south-east, along the Brooklyn shore | backdrop |
| **Container ship** | 250 × 38 m hull, 200 m of container stacks (14 m), a bridge house aft | `hullBlack`, `containers`, `white` | 56 | at the cranes | backdrop |
| **Fireboat** | 30 × 8 m: red hull, white deckhouse, lit wheelhouse, three brass monitors, a mast. The water arcs are atmo's (three lit spline ribbons) | `hullRed`, `white`, `gold`, `glassWarm` | 144 / 96 | (0, 260), mid-river | boats |
| **Red tug** | 25 × 9 m hull, black fendering, two-tier white house, lit wheelhouse, stack, bow fender (L0) | `hullRed`, `tar`, `white`, `glassWarm` | 132 / 88 | (560, 228), under the raised leaf | boats |
| **Barges** | Two gravel barges (60 × 16 m, with two gravel cones each) and a crane barge with a 40 m lattice boom and a work light | `steelRust`, `concrete`, `yellow`, `lattice` | 28 and 42 | (40, −700) | boats |
| **Grandstands** | 40 m scaffold stands, 5 rows; a lattice back; a DRIFTWING GP banner | `aluminium`, `lattice`, neon | 64 | finish (−880, ±17); start dock (520, −464) | tiles |

**Merging the boats.** All boats are one mesh. Each vertex carries its boat's id and pivot, and the vertex
shader bobs and rolls it: about 0.3 m and 1.5° at 0.12–0.2 Hz, per boat. That is 1 + 1 draws and about
1k triangles, against LAYOUT's 3 draws and 10k.

**The lighthouse fallback for the statue** (LAYOUT's alternative). On the same fort, a 26 m tapering
granite tower with a cast-iron lantern room. A slow sweeping beam: an additive cone with a rotating
alpha. About 200 triangles.

**IP notes:**
- **Riveter Bridge.** Blue-grey lattice towers suggest the generic early-20th-century steel suspension
  bridge. No specific bridge's tower shape (the real ones have distinctive portal frames) is copied.
- **Northgate.** A generic parabolic through-arch, deliberately **without** stone end pylons.
- **The statue** is a real 1886 public monument: the brief and LAYOUT allow it. It is shown only as a
  faceless 3 km silhouette; the lighthouse swap is ready.
- **The ferry** has no real operator's orange livery.
- **ORBELLA's** lettering is geometric Deco capitals drawn for the game, not the script of any real sugar
  sign, with an original sugar-cube icon.
- **The El** is a generic 1880s–1950s elevated railway, public-domain engineering.
- **The courthouse** is a generic neoclassical temple front.

---

## 5. District building archetypes

All archetypes take a lot: frontage `w` along local x, depth `d` along local z, the street at +z, and a
height `h`. The local origin is the lot's centre on the ground. They are in `lm/blocks.ts` (`building`,
`waterTower`).

| Archetype | Recipe | Cells | Tris L0 / L1 / L2 (measured; lot size) | Where |
|---|---|---|---|---|
| **warehouse** | A 4.5 m ground storey (loading docks), the brick body above. L0: a corbelled cornice and a 1.1 m parapet; a steel dock canopy 2.6 m deep at 4.4 m; fire escapes (one per 16 m of frontage) with a platform every 3.6 m; a stair bulkhead | `bayDock`, `bayWarehouse`, `brickBrown`, `steelBlack`, `fireEscape` | 210 / 18 / 10 (40 × 30 × 30) | Ropewalk, Wharf Road sheds, Dock Street, the canal; heights 12–36 m |
| **brickres** (tenement and loft) | As above with shops: `bayShop` below, `bayTenement` above, awnings 6 m wide and 1.4 m deep in three colours | `bayShop`, `bayTenement`, `brickBrown`, `canvas` | 118 / 18 / 10 (24 × 20 × 24) | Brooklyn grid, Iron Avenue, the Jog; 12–30 m |
| **castiron** | As brickres, with the pale cast-iron bay and an iron entablature cornice | `bayCastIron`, `castIron` | 142 / 18 / 10 (24 × 30 × 34) | Clock Street, Lantern Avenue's flanks, Manhattan; 18–55 m |
| **brownstone** | A row of 6 m houses on one body; per house (L0): a stoop (a 4.2 × 2.4 × 1.8 m wedge to the parlour floor), an areaway step and a 0.8 m iron cornice | `bayBrownstone`, `brownstone`, `ironBlack` | 202 / 10 / 10 (a 36 m row of 6 houses) | the Heights (four storeys, 13–17 m), Brooklyn mix |
| **office** (limestone) | A 6 m shop base, then setbacks: the first at 60 m, then every 30–50 m, each 80 % of the last, each with a 0.8 m cornice | `bayShop`, `bayLimestone`, `limestoneWarm` | 74 / 38 / 10 (40 × 36 × 110) | Civic blocks, Manhattan, Downtown, Pier Street; 30–150 m |
| **glass** | An 8 m glass lobby, the curtain-wall body, an aluminium mechanical crown 70 % of the plan | `bayLobby`, `bayGlass(Blue)`, `aluminium` | 26 / 26 / 10 (40 × 40 × 180) | Downtown, Midtown, Downtown Brooklyn; 60–300 m |
| **deco** | Four tiers at 42 %, 25 %, 15 % and 10 % of the height, each 76 % of the last, with copper bands. A crown: a gold pyramid (50 %) or an aluminium needle (50 %) | `bayDeco`, `copper`, `gold`, `aluminium` | 92 / 44 / 10 (44 × 44 × 220) | Midtown, Civic, Downtown; 80–330 m |
| **theatre** | A cast-iron front; a neon marquee 14 × 1.8 × 3.6 m at 4.2 m with its bulb border; a 1.2 × 14 m vertical blade sign at the corner (L0) | `bayCastIron`, neon | 34 / 22 / 10 (30 × 40 × 26) | Lantern Avenue, both sides, and the square's south-east block |
| **water tower** (rooftop) | Four 3.6 m steel legs with alpha cross-braces; a timber tank (radius 3–3.1 m, 4.6 m tall, staves and hoops in the cell); a 2 m conical roof; a finial | `steelBlack`, `railing`, `timber`, `timberDark` | 136 / 62 | on about 1 in 3 brick roofs, 2–5 m back from the street face; never on lots within 30 m of a glide line |

**What the build spends the headroom on (frontage lots only, up to 600 triangles each at L0):**
- **Cornices:** modillion brackets as small blocks every 1.2 m along the street face (a 0.4 m-deep
  merged strip).
- **Fire escapes:** zig-zag stair flights as two thin slabs per storey, and a drop ladder.
- **The street:** a shop fascia step with a lit sign quad (from the neon atlas, sharing its draw), awning
  frames, and a door recess.
- **Rooftops:** a second water tower or rooftop bulkhead and AC boxes. Antennas on tall lots.

Interior lots stay at the measured numbers.

**The lot generator** (`lm/run.ts`, section 3). It is reproducible: seeded by lot position.

| Zone | Block (m) | Lot frontage | Height range | Mix |
|---|---|---|---|---|
| wharf | 120 × 90 | 30 | 12–34 | warehouse; 45 % kept, the rest stays open quay and yards |
| brooklyn | 90 × 70 | 24 | 12–30 | brickres 6, warehouse 3, brownstone 2 |
| heights | 110 × 60 | 36 | 13–17 | brownstone 4, brickres 1 |
| civic | 110 × 80 | 50 | 30–80 | office 3, deco 2 |
| manhattan | 80 × 200 | 30 | 18–80 | brickres 4, castiron 3, office 3 |
| midtown | 80 × 200 | 50 | 80–330 | deco 4, glass 4, office 3 |
| downtown | 90 × 140 | 50 | 60–300 | glass 5, office 4, deco 2 |

Heights are drawn as `hmin + u^1.6 × (hmax − hmin)`, so tall towers are rare. LAYOUT's named road-side
districts override the zone mix, as LAYOUT section 4.1 describes: for example Clock Street is all cast
iron, and Lantern Avenue is all theatres. The streets are 18 m wide.

**Placement rules:**
1. **Clearances.** Every lot passes check-world rule a: at least 4 m beyond the corridor (road plus
   2.6 m shoulder), and 4.6 + 4 m from both glide lines. Every lot is over 10 m, so rule e applies too:
   20 m from both glide lines and ramp flights.
2. **The canyon.** Frontage lots face the road (local +z towards the nearest race road). Their street
   faces sit on a common building line 4–6 m behind the corridor edge. That straight wall is what makes
   it a canyon. Corner lots get their L0 extras on both faces.
3. **Sightline cones stay low.** No lot may rise above the cone from these eyes to their targets:
   - the crown's eye (0, 31.2, 0) to the Lumen Gate's gap (±4.31°, up to the towers' tops);
   - the sprint grid to the Aurelian's crown;
   - Lantern Avenue to the Clockworks and Vela.

   A lot inside a cone is capped at the cone's height at its distance, less 5 m. On the sprint grid's
   axis, warehouses beyond Ropewalk are capped at 24 m, so the Aurelian's lanterns stay in view.
4. **Iron Avenue.** Under the El, only shops (brickres and castiron) with roll-down shutters, set back
   2 m behind the column line.
5. **Hero footprints.** No lot within 6 m of any hero, landmark, bridge, rail or prop footprint
   (LAYOUT's 59 places, district and horizon kinds excepted).
6. **Variety.** Brick hue ±8 %, cornice colour from three choices, and which storeys are lit, all by
   seed. No two neighbouring lots repeat the same archetype and height within 10 %.

**IP:** all archetypes are generic New York vernacular (1850s–1930s), which is public domain. No
specific building is reproduced.

---

## 6. Street props and vehicles

All are static, merged into the L0 tiles (city material); their small lattices are in the lattice mesh.
So the **street props cost no draw calls of their own**, only triangles. LAYOUT section 7 had 7 draws.
Prop LOD: the L1 recipe beyond 200 m on Medium (150 m on Low), dropped beyond 450 m.

| Prop | Recipe | Cells | Tris L0 / L1 | Where (from `atmo/lights.ts` and LAYOUT) |
|---|---|---|---|---|
| **crookneck** (bishop's crook) | A fluted lathe post 6.6 m on a 0.9 m base; a 0.7 m crook arm (tube); a bell-shaped glass head | `ironBlack`, `lampWhite` | 148 / 32 | Ropewalk, Dock Street, Anchorage Road, Clock Street, the Terminal Loop; 30–32 m, staggered both sides |
| **harbour-post** | A 4.6 m fluted post and one lantern | `ironBlack`, `lampWhite` | 100 / 52 | the Quay, Wharf Road and River Drive (land side only); 24–30 m |
| **twin-globe** | A 5.2 m post, a 1.8 m cross arm, two globes | `steelGreen`, `lampWhite` | 220 / 82 | the approaches and the bridge; 28 m (44 on the bridge) |
| **cobra** | A tapered 8.6 m aluminium pole, a curved 2.6 m arm, a cobra-head luminaire | `aluminium`, `lampWhite` | 62 / 46 | Lantern Avenue, Pier Street, the detours; 30–36 m |
| **el-bracket** | a 1.6 m bracket arm and a lamp head bolted to an El column at 6 m | `steelGreen`, `lampWhite` | about 40 | Iron Avenue, every second column |
| **trestle** | a cobra head on a 4 m post bolted to the Flyover's girder | `steelBlue`, `lampWhite` | about 50 | the Flyover, every 30 m |
| **Mast-arm signal** | A 6.4 m pole, a 7.5 m arm over the lanes, two signal heads. The lit aspect's colour comes from a per-instance vertex colour: red when the race is running | `steelBlack`, `yellow`, `lampWhite` | 84 / 68 | the 10 signal positions in `atmo/lights.ts` |
| **Hydrant** | a lathe body with an aluminium side cap | `red`, `aluminium` | 120 / 60 | kerbs, one per 60–80 m, never within 1.5 m of a lamp |
| **Steam stack** | four 0.75 m orange-and-white rings (radius 0.33–0.35 m), open | `orange`, `white` | 80 / 48 | at atmo's 12 steam emitters, on the 4 that are street works (Pier Street, Iron Avenue ×2, the square); the others are plain manhole steam |
| **Traffic drum** | four striped rings | `orange`, `white` | 48 | the Pier Street works (12), the Steam-Main Plates' trench |
| **Bollard** | a cast-iron lathe | `ironBlack` | 80 / 50 | the Quay's apron every 8 m; the slip edge |
| **Taxi** | A generic boxy sedan 4.9 × 1.9 × 1.55 m, extruded from a side profile; a dark glasshouse; four wheels; a roof light. The roof light reads TAXI and a three-digit fleet number is on the doors (neon atlas). **No make, no grille badge, no chequered stripe, no city logo** | `yellow`, `glassDark`, `steelBlack`, `lampWhite` | 216 / 152 | parked lines on Lantern Avenue's east kerb (13 m out); the Cedar Lane queues (4 + 4, tail lights per `atmo/lights.ts`); 2–3 at the square |
| **Tow truck** | A white cab, a 9 m steel flatbed lowered as the ramp, a light bar | `white`, `steelBlack`, `orange` | 240 | Clock Street, beside its lowered flatbed (the `tow-flatbed` ramp's dressing) |
| **Street cart** | a steel cart with an orange umbrella (no brand) | `aluminium`, `orange` | 36 / 34 | the square, Lantern Avenue corners |
| **Stair kiosk** | iron railings round a stairwell; two cream globe lamps (not green) | `railing`, `ironBlack`, `lampWhite` | 198 / 70 | 6 at avenue corners |
| **Newsstand** | a green steel kiosk with lit racks (neon atlas) | `steelGreen` | 26 | 4 at corners |
| **Market stall** | a timber counter, an awning, a lantern | `timber`, `canvas`, `lantern` | 46 | 3 per Brooklyn approach arch with h ≥ 12 m (about 40) |
| **Crates and the rail spur** | 2.4 m crates in stacks; two rails and a boxcar (12 × 3 × 4 m) | `timber`, `steelRust` | about 300 | the Quay's land side (285, 30) |

**Cost.** About 30 lamps, 10 other props and 6 cabs in view near a road: about 8–10k triangles at L0 on
Medium, against LAYOUT's 20k.

**IP:**
- The crookneck and twin-globe are historic public-domain lamp patterns; their decoration is simplified.
- Cabs are generic: no make or model, no city livery, no chequers.
- The kiosk lamps are cream, not a transit system's coloured globes.

---

## 7. Night: how the city lights up

| Element | How | Driven by |
|---|---|---|
| Windows | the city material's hashed panes (2.1), 35 % lit at dusk and 55 % at night; offices 30 % after 22 h; warm or cool | `uLights`, hour |
| The Aurelian's crown | emissive drums, floodlit setbacks, the beacon | `uLights` |
| Vela's sail and seams | emissive, with a slow wave up the sail | `uLights`, `uTime` |
| Granite towers | floodlight A on the river faces; lanterns, necklace sprites, aviation lights | `uLights` |
| Riveter and Northgate | necklace sprites; Northgate's red-lit ribs (emissive class 3 on the rib tubes) | `uLights` |
| Lumen Square | screens (always on), neon (`uLights`, and 0.35 by day so the square still glows in rain) | screens, `uLights` |
| Signs | neon atlas quads at the 23 fixed positions in `atmo/lights.ts`; their reflections are atmo's wet-road quads | `uLights` |
| Street | lamp heads (emissive class 2) plus atmo's lamp pools and glow sprites | `uLights` |
| Aviation | emissive class 4, a 1 Hz blink with a per-tower phase: Aurelian, Vela, Lumen Gate, granite saddles, cranes | always at night |
| The El train | lit windows (`glassWarm` emissive); a pair of headlights as sprites | `uLights` |

---

## 8. Budget (Medium, worst view), against LAYOUT section 7

"Measured" means triangle counts from `lm/out/costs.txt`, with the in-view lot counts of section 2.4.

| Item | Draws (main + shadow) | Triangles in view | LAYOUT |
|---|---|---|---|
| District L0 tiles (with the El, its station, street props and water towers) | 4–10 + 1–3 | 6–28k measured; up to about 70k with the frontage relief | 14–18 draws, 110–140k (districts); 3 draws, 30k (El); 7 draws, 20k (props) |
| District L1 sectors | 2–6 | 2–15k | (in districts) |
| Skyline backdrop (far lots, Midtown, Downtown Brooklyn, the Riveter and Northgate, statue, cranes) | 1 | about 35k | 3 draws, 20k (horizon) |
| Heroes near and far (Aurelian, Vela, Lumen Gate ×2, six screen blocks, Clockworks, Courthouse, Terrace, ORBELLA, ferry terminal) | 2 + 1 | about 4.7k at L0 (all of them); up to 12k with relief | 3 draws, 18k |
| Screens | 1 | about 0.5k | 2 draws, 4k (with neon) |
| Neon | 1 | about 1k | (above) |
| Bridge chunk (granite bridge, 32 approach bays, Flyover, bascule) | 1 + 1 | about 23k at L0 (about 8k at L1 when far) | 2 + 2 draws, 25k + 18k |
| City lattice mesh (fire escapes, railings, trusses) | 1 + 1 | about 3–6k visible of about 40k | – |
| El train | 1 + 1 | 0.3k | (in the El's 3) |
| Boats | 1 + 1 | about 1k | 3 draws, 10k |
| Glow sprites (shared with atmo) | 1 | about 1k | – |
| **Architecture total** | **about 15–25 + 6–8** | **about 60–110k** | about 37–41 of the 42–46 draws and 260–290k triangles (the rest is atmo's rain, steam and reflections) |

**This frees about 12–16 draws on Medium**, which LAYOUT can give to the crowds or atmo's reflections.

**Low** is about 15 draws and 25–50k triangles:
- L0 to 300 m;
- no frontage relief;
- prop L1 beyond 150 m;
- the backdrop without the far lots' window pass;
- one train.

**High and Ultra** extend L0 to 600 and 800 m (+4 to 8 draws) and add:
- the second El train;
- the race-feed render target;
- sail and screen animation at 30 fps.

**Load time.**
- Building about 5k lots plus heroes in TypeScript takes an estimated 150–300 ms (the recipes are small;
  the run here builds 4,953 lots' costs in about 4 s, including three.js geometry objects for every
  variant).
- **The build should write positions straight into typed arrays per tile, not via `BufferGeometry` per
  part.**
- Draw the facade atlas canvas after the first frame (a flat-colour placeholder first). It is about
  60–120 ms of canvas drawing.

---

## 9. Proposed changes (explicit)

1. **The arch spring: 48 → 39.5 m.**
   - LAYOUT's `GRANITE.archSpring` is 48. With the clear width 26 and apex 62, a two-centred arch
     springing at 48 has arcs of radius 14.04 m meeting at 171.5°: a near-round arch, not a lancet.
   - Spring 39.5 with radius 26 gives a true equilateral pointed arch.
   - The clear width and the apex are unchanged, so LAYOUT's framing numbers (±3.46°, −1.1° to +8.2°
     from the crown) and the Arch Sunset still hold (section 3.1).
   - Change `archSpring` in `scripts/nycLand.ts` and the two place notes ("spring 48").
2. **check-world rule h: overhead structures along a road** (new, for the El).
   - A fixed structure that runs over a road along its length (not across it, which is rule c) needs its
     underside at least road + 4.8 m. That is the chase camera's highest point, 2.6 + 1.6 m, plus 0.6 m.
   - Its supports keep rule a.
   - The El has 5.2 m over Iron Avenue and Cannon Street (underside 10.7, street 5.5). Rule c's 6.5 m and
     the gantry's 5.8 m do not apply to it.
   - At the Leap crossing, the El deck is `underGlide`. LAYOUT puts the glide line over the El at 18.8 m
     (22.8 m with the gate's `minApex: 9`). The girder tops (12.9 m) and railings (14.1 m) are 4.7–8.7 m
     under it, and the train roof (15.6 m) 3.2–7.2 m. That is less than rule b's 10 m, so the rule needs
     the same El exception LAYOUT already made for its columns. The train stays a non-collider, as LAYOUT
     proposes.
3. **A new place: the Terrace Building.**
   - (−560, 45), 46 × 26 m, roof terrace at 22 m with the Leap crowd (LAYOUT's 40 × 14 crowd at
     (−560, 42) sits on its north half).
   - Measured against `out/ny-geo.json`: it is 27.0 m (sprint) and 26.8 m (circuit) from the glide lines,
     and 22.6 m beyond the nearest corridor (the end of the Manhattan approach). So it passes rules a and e.
   - Add it to `scripts/nycPlaces.ts` and re-run `verify.ts`.
4. **District fill over every zone** (section 5): about 5,000 lots from the zone grid, with the listed
   exclusions and sightline caps. LAYOUT's district rectangles become the road-side overrides.
5. **Budget re-split** (section 8):
   - the El structure and the street props merge into the district tiles (0 draws of their own);
   - all boats are one mesh;
   - the far horizon is one skyline backdrop mesh;
   - heroes are 2 meshes plus screens and neon.

   Restate LAYOUT section 7's table with these numbers.
6. **The skyline backdrop** carries real geometry with a depth slab, not painted cards. That fixes the
   Northgate (3.6 km) and the statue (3.2 km), which sit at or near Medium's far plane, and keeps parallax
   between Midtown's towers.
7. **Textures:** one 2048² facade atlas (22 MB), a 1024² neon atlas, a 1024 × 512 screen texture. About
   31 MB, instead of eight 1024² atlases (about 40 MB).
8. **`dressedSpans` dress names:** `ny-granite-arches`, `ny-flyover-trestle` and `ny-bascule`, with
   LAYOUT's spans (section 3.1, section 4).
9. **The El structure.** LAYOUT's EL numbers (underside 10.7, rails 11.8) leave 1.1 m for the floor. So
   the El is built **half-through**: the plate girders rise past the rails to 12.9 m, and the train runs
   between them. That is also the look of the old elevated lines. No number changes.

---

## 10. IP and respect: summary

| Item | Evokes | Deliberately different |
|---|---|---|
| Granite Bridge | 19th-century stone-towered suspension bridges | one equilateral lancet per tower (not two), no diagonal stay web, blind lancets and an attic arcade, copper saddle houses |
| The Aurelian | 1930s setback skyscrapers | octagonal stacked lantern drums (original); no mooring mast, no sunburst arches, no needle, no gargoyles |
| Vela | 21st-century supertalls | twisting chamfered plan and a lit asymmetric sail (original); not an obelisk, no slanted roof |
| Lumen Square | a theatre-district square of screens | invented layout and brands; no ball, no real signs or buildings |
| Clockworks, Courthouse, warehouses, tenements, brownstones, cast iron, the El | public-domain vernacular and engineering | generic recipes, no specific building |
| Riveter Bridge, Northgate Arch | generic steel suspension and through-arch bridges | no specific tower portals; no stone pylons on the arch |
| Harbour statue | the real 1886 monument (allowed by the brief) | distant faceless silhouette only; lighthouse fallback ready |
| ORBELLA SUGAR | a riverside refinery sign | invented name, original Deco lettering and cube icon, no script |
| Taxis | generic yellow cabs | no make, no chequers, no city logo; TAXI plus a fleet number |
| Ferry | a harbour ferry | invented LUME FERRIES livery in cream and teal |
| Signs and screens | city neon | every brand invented (LAYOUT section 8 list); trademark search before shipping |

Nothing copies another game's buildings or layout. Every texture is drawn procedurally at load.

---

## 11. Files and re-running

All in `docs/cities/newyork/`:

| File | What it holds |
|---|---|
| `lm/geo.ts` | primitives, the `Kit` part list, `CELL` colours, `pointedArch`, the dump format |
| `lm/heroes.ts` | the Granite Bridge (tower, anchorage, steel, approach bay), Aurelian, Vela, Lumen tower and screen block, Clockworks, ferry terminal, Riveter, Northgate, statue, the El (deck, bent, train) |
| `lm/blocks.ts` | the eight archetypes, water tower, crookneck lamp, hydrant, steam stack, bollard, taxi, cart, grandstand |
| `lm/more.ts` | Courthouse, Terrace Building, ORBELLA, El station, Flyover, bascule, operator hut, cranes, container ship, ferry, tug, fireboat, barges, signal, kiosk, newsstand, drum, tow truck, market stall, harbour-post, twin-globe and cobra lamps |
| `lm/run.ts` | costs, the zone-grid lot fill, the viewpoint counts, the preview dumps |
| `lm/render.py` | the preview renderer |
| `lm/out/costs.txt` | every number quoted here |
| `lm/out/*.png` | `sheet`, `tower`, `heroes-night`, `crown-day`, `crown-night`, `lip-night`, `approach-night`, `el`, `props`, `boats` |

**Re-run:**

```sh
cd docs/cities/newyork
env TMPDIR=$PWD/.tmp node_modules/.bin/tsx lm/run.ts
cd lm && python3 -I render.py out all
```
