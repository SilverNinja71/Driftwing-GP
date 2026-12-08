# Rome: landmarks and architecture

Driftwing GP, city `rome` (routes `rome-anello`, `rome-trionfi`). This file is the build spec for everything in Rome that is built rather than grown: the named monuments, the buildings, the bridges, the street props and the scenery that has to read as Roman. It follows `LAYOUT.md` (coordinates, names, clearances, budget) and the city framework in `japan/DESIGN.md` (`CityArt`, `FixedProp`, `PropKit`, `CityExtra`, ids prefixed `rome-`). Where it disagrees with `LAYOUT.md`, section 7 says so and proposes the change.

**Prototype.** The heroes are built and measured in `lm/` (Node + three.js, no browser):
- `lm/geo.ts`: the kit helpers (bays, arches, reveals, stairs, columns, ellipse arc length, bending onto an ellipse); the game's `src/cities/rome/landmarks/kit.ts` should start from it.
- `lm/rome.ts`: the Colosseum (3 LODs), the Vittoriano (2), the Arcus Neroniani with its road arch (2), the Arch of Constantine (2), Trajan's Column (2), St Peter's (far), the umbrella pine (2) and the palazzo (2 variants × 2).
- `lm/run.ts`: triangle counts, world placement on the real terrain, vertex-exact clearances against both routes (rules a, c, e); `lm/out/run.txt`.
- `lm/render.py`: painter's-algorithm previews (flat colours, no textures): `lm/out/colosseum-elev.png` (north face by day, the broken south side, the north face by night, LOD1, LOD2), `vittoriano-elev.png`, `kits-elev.png`, `aqueduct-elev.png`, and views `v-grid.png`, `v-glide.png`, `v-glide-night.png`, `v-piazza.png`, `v-sangregorio.png`, `v-stpeters.png`.
- `lm/cut.ts`: how far the hill rises through the Vittoriano's terraces (section 7, item 1).
- Run: `cd lm && ./node_modules/.bin/tsx run.ts && python3 render.py out elev && python3 render.py out views` (about 7 s; `lm/node_modules` links to the game's own, used read-only).

**Measured (prototype, LOD0 / LOD1 / LOD2 triangles):** Colosseum 15,376 / 1,354 / 272; Vittoriano 4,308 / 670; Arcus Neroniani (300 m) 2,154 / 1,158; Arch of Constantine 1,062 / 378; Trajan's Column 346 / 182; St Peter's (far) 1,340; umbrella pine 306 / 36; palazzo 66–80 / 32–46.

**Headline decisions**
1. **One material for all stone** (`romeStone`): a 1024² canvas atlas of 16 cells, per-vertex cell, tint, roughness/metal and night glow. Every landmark group is **one draw call** (plus one in the shadow pass when the shadow box reaches it).
2. **Five near groups, one far group and the tunnel tube**: 7 draws for all the stone, against the layout's 10 (three groups × two materials, 2 far, 2 tunnel), and finer culling (section 2).
3. **About 57 k triangles of landmarks at LOD0 in the whole city**, 12–41 k in any one view (the layout budgeted 120 k and 60–80 k): headroom for the palazzi, and for more Colosseum detail on High and Ultra.
4. **The Vittoriano is built to its real proportions**: 70 m to the propylaea's attic, 81 m to the tops of the quadrigas, the portico's 15 m columns standing 43 m above the piazza, the equestrian statue's head level with their feet (3.2).
5. Nine proposed changes to the layout (section 7). Two are needed before anything looks right: **the Capitoline hill must be cut under the Vittoriano** (it rises up to 17.8 m through its front stair) and **Santa Maria in Aracoeli overlaps the Vittoriano** (38 × 80 m of shared footprint).

---

## 1. The stone kit

### 1.1 The material: `romeStone`

One `MeshStandardMaterial` shared by every landmark group, the far group, the palazzi and the street furniture that isn't cloth:
- `map`: the atlas (1024 × 1024, sRGB, mipmapped, anisotropy 4 on Medium+); `vertexColors: true` (the tint); roughness 0.88, metalness 0 by default.
- `onBeforeCompile` (pattern of `src/world/roadEnd.ts`, `customProgramCacheKey: 'romeStone'`):
  1. **Cell tiling.** `uv` is in *cell units* (metres ÷ the cell's tile size, or bays and tiers for painted cells); `aCell` picks the cell. Fragment: `atlasUv = cellOrigin(aCell) + (0.5/256 + fract(uv) * (255/256)) * 0.25`, sampled with `textureGrad(map, atlasUv, dFdx(uv) * 0.25, dFdy(uv) * 0.25)` so the `fract` seam never picks a tiny mip. 4 px gutters painted by repeating each cell's edge.
  2. **Roughness and metal per vertex** (`aRM`, two bytes): bronze 0.45/0.7, gilt 0.3/0.9, water 0.08/0, cloth 0.95/0, the rest 0.88/0.
  3. **Night.** `emissive = atlas.a × warm(#ffc27a) × uLights + aGlow × flood(#ffd9a0 × 0.55) × uLights`. The atlas's alpha is the *lit-window mask* (palazzo panes, the tunnel's lamps); `aGlow` is the floodlight weight baked per vertex (section 1.4). `uLights` is the existing `worldUniforms.uLights` (0 by day, 1 at night).
  4. Water cells get a 2-octave `uTime` sparkle on the tint (fountain basins only; the Tiber has its own material).
- Optional on High/Ultra: a normal atlas from the same height painting (another 1024², 5.6 MB with mips) for the travertine pitting and brick courses.

Vertex layout (indexed geometry wherever the helpers allow): position 12 B, normal 12 B (or 4 B oct-encoded), uv 8 B, `aCell`+`aGlow` 2 B, tint 3 B + roughness 1 B, metal 1 B. About 40 B a vertex.

### 1.2 The atlas: 16 cells of 256 px, painted on a canvas at load

Means are what the cell averages to in sRGB (the prototype's previews use them). Tile = how many metres one repetition covers.

| # | Cell | What is painted | Tile | Mean |
|---|---|---|---|---|
| 0 | `trav` | travertine ashlar: courses 0.6 m, fine joints, pitting, honey streaks; ground grime band in v | 2 × 2 m | `#E8DCC4` |
| 1 | `travPit` | eroded travertine of the Colosseum's reveals: the medieval clamp holes (dark pits on every joint), soot | 2 × 2 m | `#D9CBB0` |
| 2 | `brick` | opus latericium: thin red bricks in thick mortar, putlog holes, weathering | 2 × 2 m | `#B5653A` |
| 3 | `tuff` | grey-brown tuff blocks and opus reticulatum net | 2 × 2 m | `#A88B6A` |
| 4 | `marble` | Botticino white, faint veins, darker grime at the bottom of v | 3 × 3 m | `#F4F1EA` |
| 5 | `stucco` | greyscale plaster with peeling patches and rain streaks: **tinted** per vertex/instance (ochre `#D9A441`, salmon, sienna, cream, terracotta `#C8743C`) | 4 × 4 m | grey 0.8 |
| 6 | `tiles` | coppi (terracotta roll tiles) in rows; tinted grey-blue for lead domes, with rib lines | 2 × 2 m | `#B8643A` |
| 7 | `rustic` | bugnato: rusticated travertine blocks with deep joints | 2.4 × 1.2 m | `#CFC0A0` |
| 8 | `arcade` | **one Colosseum bay-tier**: pier, half column, impost, the arch with its black hole and a hint of the lit ambulatory (alpha mask = the hole, for night) | 1 bay × 1 tier | `#A89A80` |
| 9 | `arcadeBrick` | one brick arcade bay (aqueduct LOD1, the Palatine substructures, the Colosseum's ring 2, Trajan's Markets' upper storey) | 1 bay | `#8F5A3C` |
| 10 | `attic` | the Colosseum's attic bay: Corinthian pilaster, small window, three corbels | 1 bay | `#DDD0B4` |
| 11 | `window` | a palazzo bay, 3.6 × 4.2 m: green-shuttered window, travertine frame and sill, stucco round it (alpha = the panes) | 1 bay × 1 storey | `#C9A070` |
| 12 | `coffer` | coffered vault: square coffers with rosettes | 3 × 3 m | `#C8B896` |
| 13 | `frieze` | relief band: figure groups as soft warm-grey noise in registers; the spiral of Trajan's Column uses it with `v += u` | 2 × 1.25 m | `#D8CBB0` |
| 14 | `cavea` | the ruined seating bowl: radial brick ribs, dark vault mouths, travertine step remnants | 6.8 × 10 m | `#A07454` |
| 15 | `white` | flat white: bronze, gilt, iron, timber, cloth, foliage, water, dark voids all take their colour from the tint | n/a | `#FFFFFF` |

Each cell is a few dozen Canvas 2D calls (rects, arcs, seeded noise, gradients): about 20 ms in all at load, **no files**. The prototype's extra colour names map onto these cells: `dark`, `bronze`, `gilt`, `water`, `timber`, `sand`, `iron`, `cloth` and the foliage → `white` with a tint; `hypo` → `brick` tinted dark; `stairs` → `marble` a shade darker; `drum` and `facade` → `trav`. The tints the prototype uses for flat parts: bronze `#4F4636`, gilt `#C9A24A`, dark ambulatory `#3A332C`, iron `#2F3532`, iron green `#3D4A40`, timber `#7A5434`, crimson cloth `#8E1F22`, canvas `#E8DDC4`, pine `#3E5A2F` / `#2C4222`, bark `#6A5240`, lead `#6E7378`, water `#4E6A5A`, granite `#8A6A60` and `#77787A`.

### 1.3 The kit helpers (`lm/geo.ts` → `src/cities/rome/landmarks/kit.ts`)

- `openingBay(W, y0, y1, hole, depth, cells, tint, glowIn, back)`: a wall face with one opening (round, segmental or flat), its reveal `depth` deep, and optionally the dark back wall and ceiling of the space behind. This one function makes every arcade in Rome: the Colosseum, the aqueduct, the Theatre of Marcellus, the Tabularium, the bridges, the Markets.
- `archOutline(w, y0, ys, segs, rise)`: round or segmental arch outlines; `rectOutline` for windows. (Fixed during the prototype: a semicircle's springing angle must use `|ys − cy|`, or rounding flips the arch upside down.)
- `ellipse(a, b)` (arc-length lookup) and `bendOnEllipse(kit, e, s0)`: a bay is built straight (x along the wall, z out of it) and bent onto the ellipse; offsets inward (ring 2, the cavea) come out as true offset curves.
- `column(order)`, `halfColumn`, `stair`, `hipRoof`, `gableRoof`, `lathe`, `slab`, `blk` (a box with chosen faces).
- Every part is tagged with a cell, tint, glow, and optionally `fine` (dropped on Low; 1.5).
- The game builds each group's LOD meshes once at load (the prototype builds every hero at every level, places them and checks their clearances in about 3 s in Node; the per-bay triangulation can be cached by bay type and bent per bay). Build them in an idle callback after the first frame if load time matters.

### 1.4 Night lighting (`aGlow`)

| Where | `aGlow` |
|---|---|
| Colosseum: arch reveals and the ambulatory behind them | 1.0 (the famous lit arcades) |
| Colosseum outer face | 0.55 at the ground falling to 0.25 at the attic (floodlit from below) |
| `spot` landmarks (layout 4.1): Arch of Constantine, PV fountain, the aqueduct's road arch, the obelisk, the Temple of Hercules Victor, Ponte Fabricio, Ponte Palatino, the Theatre of Marcellus | 0.6 on their faces |
| Vittoriano colonnade and propylaea | 0.7; the terraces 0.4; the Dea Roma niche 0.5 |
| St Peter's drum and dome ribs (far) | 0.5 |
| Palazzo windows | 0 (the atlas alpha lights a random third of the panes by instance) |

### 1.5 Quality presets

| Preset | LOD0 → LOD1 | LOD1 → LOD2 | Parts tagged `fine` | Far group |
|---|---|---|---|---|
| Low | 250 m (G3: 336 m) | 840 m | dropped (statues, corbels, horse legs, hypogeum walls, cavea fins, string courses: about −25 %) | St Peter's, Castel Sant'Angelo, Pyramid, San Giovanni, Caracalla; no far domes |
| Medium | 420 m (G3: 560 m, so the grid and title shot see the Colosseum at LOD0) | 1,400 m | kept | all |
| High | 520 m (G3: 700 m) | 1,750 m | kept; normal atlas | all |
| Ultra | 680 m (G3: 900 m) | 2,240 m | kept; normal atlas; corbels 3 a bay; columns 12 sides | all |

Distances are from the camera to the group's centre (`THREE.LOD`). Only LOD0 casts shadows.

---

## 2. Draw calls and triangles

| Group | Members | Centre, radius | LOD0 | LOD1 | LOD2 (beyond d2) | Draws |
|---|---|---|---|---|---|---|
| **G1 Venezia–Capitoline** | Vittoriano, PV fountain, Palazzo Venezia, east palazzo, Trajan's Column and the Basilica Ulpia's columns, Trajan's Markets and Torre delle Milizie, the twin domes (new), Aracoeli, Campidoglio and Tabularium, the tunnel's north portal | (20, 90), 270 m | 13.5 k (4.7 k measured) | 2.4 k | the Vittoriano's LOD1, the Torre, the domes, the Campidoglio's tower: 0.9 k | 1 (+1 shadow) |
| **G2 Fori** | Basilica of Maxentius, Temple of Venus and Rome with the Santa Francesca Romana campanile, the columns of the Fora of Caesar, Augustus (with the firewall) and Nerva | (330, 260), 190 m | 4.3 k | 0.8 k | the basilica and the campanile: 0.3 k | 1 (+1) |
| **G3 Colosseum** | Colosseum, Arch of Constantine, Meta Sudans, Ludus Magnus, Baths of Trajan exedra, the apparato arch (gate dress) | (580, 400), 220 m | 18.1 k (16.4 k measured) | 2.0 k | the Colosseum's LOD2: 0.3 k | 1 (+1) |
| **G4 Circus–San Gregorio** | Arcus Neroniani with the road arch, Palatine substructures, Circus spina, metae, obelisk and dolphins, R1 and R2 dress | (330, 700), 250 m | 5.2 k (2.2 k measured) | 1.8 k | the aqueduct's LOD1 and the obelisk: 1.2 k | 1 (+1) |
| **G5 Tiber** | Temples of Hercules Victor and Portunus, Santa Maria in Cosmedin, Ponte Fabricio, Cestio, Rotto and Palatino, the Theatre of Marcellus, the Portico of Octavia, Isola Tiberina's church, campanile and travertine "ship", the tunnel's south portal, R3 dress | (−150, 470), 250 m | 8.6 k | 1.6 k | the campanili and the theatre: 0.5 k | 1 (+1) |
| **Far** | St Peter's, Castel Sant'Angelo, Pyramid of Cestius with Porta San Paolo, San Giovanni in Laterano, Baths of Caracalla, the far domes and bell towers | n/a | 5.0 k (always this level; no shadow) | | | 1 |
| **Tunnel tube** | the 157 m tube: walls, vault, lamps (4.5) | | 2.8 k | | | 1 |
| Palazzi | instanced, A and B | | 240 / 40 a block (detailed / simple, 5.1) | | | 2 (+2) |
| Festival banners (`vexilla`) | ArchRun, cloth material | | 1.0 k | | | 1–2 |

**Totals:** about 57 k triangles of landmarks at LOD0 across the city (the layout allowed 120 k, with 36 k for the Colosseum alone); 7 draws for all the stone, of which 3–6 are in view at once.

A group is one mesh, so the main pass draws all of it whenever its bounding sphere touches the view (G1's sphere holds the grid, so the grid draws it), and the shadow pass whenever the sphere touches the shadow box. Only LOD0 meshes cast shadows, so a group switched to LOD1 costs nothing in the shadow pass.

**What a frame costs (Medium, landmarks only):**

| Moment | Groups drawn (level) | Triangles | Draws (main + shadow) |
|---|---|---|---|
| Grid / title shot, facing 115° | G1 (LOD0: the Column and the Markets in view, the Vittoriano behind), G2 (LOD0, 234 m), G3 (LOD0, 532 m), far | 41 k + 18 k shadow | 4 + 2 |
| The glide along the north face | G3 and G2 (LOD0), G1 and G4 (LOD1), far | 32 k + 22 k shadow | 5 + 2 |
| San Gregorio, facing south | G4 (LOD0), G5 (LOD1), far; G3 behind, culled | 12 k + 5 k shadow | 3 + 1 |
| Piazza Venezia hairpin | G1 and G2 (LOD0), G3 and G5 (LOD1), far, the tube | 29 k + 14 k shadow | 6 + 1 |

The layout's 4.5 allowed 10 draws and 60–80 k in view for these lines; this plan stays under both and leaves the difference for Rome's palazzi and props. If the grid's 59 k ever matters, split G1 in two (the Vittoriano with Piazza Venezia; the Column, Markets and domes), which also lets the grid cull the Vittoriano behind it.

---

## 3. The heroes

### 3.1 The Colosseum (G3, the hero of the circuit)

*What it must read as from 24 m (the glide) and from 517 m (the grid):* a tall oval of four storeys, three of arches framed by engaged half columns and one plain attic, honey travertine, every arch a black hole that glows at night; on the south side the outer ring gone, the inner ring jagged and brick-coloured; the brick buttresses holding the ends of the intact arc.

**Frame.** Centre (563.6, 419.4), long axis along the Fori line (`U`, bearing 115°): `rot`/yaw **−0.4363**. Local x along the long axis (east +), z towards the Celian (south); the intact arc faces −z, the line and the glide. Base y **14.6** (the measured lowest ground round the footprint; 14.6–15.4), with a 0.8 m travertine plinth ring covering the slope.

**Plan.** Outer ellipse 189 × 156 m (half-axes 94.5 × 78; perimeter 543.2 m), **80 bays of 6.79 m**. Bay j (0–79) is centred at arc length (j + 0.5) × 6.79 m from the east end, counting towards +z. The **intact outer ring is bays 44–75**: 32 bays, as the real north side keeps its arches numbered XXIII to LIV, centred on the north apex.

| Element | Recipe (all metres, the bay built straight then bent onto the ellipse) |
|---|---|
| Tiers | ground (Tuscan) 0–10.5; second (Ionic) 10.5–22.35; third (Corinthian) 22.35–33.95; attic 33.95–47.95 |
| Ring 1 arches | ground: 4.2 wide, springing 4.95, crown 7.05, down to the floor; upper: 4.2 wide, from a 1.1 m parapet, crown 8.05 above the tier's floor; reveal 2.4 deep (`travPit`); behind it the dark ambulatory 3.2 m deep (`white` tinted `#3A332C`, `aGlow` 1) |
| Half columns | one per pier (the bay's left edge), diameter 0.95, 4-sided half cylinder + 0.8 m capital block; the order is in the atlas, not the geometry |
| Entablatures | a band per tier, 1.8 / 1.7 / 1.7 m tall, 0.55 m proud, three faces |
| Attic | a plain wall; a 1.5 × 2.4 m window (sill at 5.2 m) in every other bay; a pilaster 1.15 × 0.32 at each pier; corbels (0.5 m blocks) 1.7 m under the cornice, 2 a bay (the real 3 on Ultra); cornice 1.6 tall, 0.9 proud; its inner face and the top of the upper ambulatory, seen across the bowl |
| **Valadier buttress** (west end, 1820s) | bays 41–43: the order rebuilt in brick (`arcadeBrick`, half columns tinted `#C98A60`), 3, 2 and 1 tiers stepping down, arches open |
| **Stern buttress** (east end, 1807) | a brick wedge from the end of bay 75: 47.95 m tall at the wall, falling to 5 m over 24 m along the ring, 8.6 m thick; the arches of bays 74–75 walled up in brick 0.7 m behind the face |
| Ring 2 (the broken side, bays 76–79 and 0–40) | 5.6 m inside the outer face: the inner arcade, 3 tiers within 6 bays of the intact ends, 2 elsewhere, plus a ragged brick top 0.6–4 m high; ground tier travertine, upper tiers tuff with brick reveals; a 0.6 m string course per tier |
| Lost outer ring | pier stumps 0.6–2.8 m high on its line, one a bay |
| Cavea | a ruled band from ring 2's inner face (7.6 m in, at the ring's top, at most 33.95) down to the podium (51.3 m in, y 4.5), 5 rows × 160 points (`cavea` cell); LOD0 adds a brick fin 1.8 m high every second bay down the slope (the cuneus walls) |
| Arena | podium wall from y −6 to 4.5 round the 86 × 54 m arena; hypogeum floor at −6 (`brick`, dark); 10 parallel hypogeum walls 5.6 m high along the long axis (`fine`); the modern timber platform over the east third at y 0.4 |

**LODs (measured).**

| LOD | What | Triangles |
|---|---|---|
| 0 | as above | **15,376** (trav 6.5 k, travPit 3.1 k, brick 2.0 k, tuff 1.3 k, cavea 1.3 k, ambulatory 0.9 k) |
| 1 | one `arcade` quad per bay and tier, an `attic` quad, a cornice strip per tier, the ring-2 bays as `arcadeBrick` quads with a ragged top, the Stern wedge, the cavea in 3 rows × 40, the arena podium and floor | **1,354** |
| 2 | two quads a pair of bays (arcade over 3 tiers, attic), ring 2 as one band, the cavea in 2 rows × 24, the arena floor | **272** |

**Clearances (vertex-exact, `lm/out/run.txt`).** 30.9 m outside the corridor (s 1191, both routes; rule a needs 4 m). **23.1 m in plan from the gate's glide line** at the half columns and cornices (rule e needs 20 m; the layout's footprint figure was 24.0 m). Nothing of the Colosseum is over the road.

**Needs from the land:** an arena basin (section 7, item 3), or the hypogeum is built at y 0 as a painted floor.

**Accuracy notes.** Proportions follow the standard survey (four storeys of 10.5 / 11.85 / 11.6 / 14 m, 80 bays, arena 86 × 54 m). The entrance numerals over the surviving ground-floor arches can be painted into the `arcade` cell at most (no geometry); the statues once in the upper arches and the velarium are not modelled (there are none today).

### 3.2 The Vittoriano (G1, the hero of Piazza Venezia)

*What it must read as from the hairpin and the tunnel exit:* a white marble mountain of a building, about twice as wide as it is tall, rising in terraces from the piazza: the long concave colonnade high on top between two temple-fronted propylaea, each carrying a bronze quadriga against the sky; below it the dark equestrian statue on its tall pedestal, with stairs climbing on both sides of it; the altar in the middle of the lower stairs; the gilded groups at their foot.

**Frame.** Footprint centre (0, 162), 136 × 132 m (x ±68, z 96–228), front facing −z (north, onto the piazza), yaw 0. **Base y 15.53**, the road's height in front of it (s 3042): it stands on the piazza, not on the hill (section 7, item 1). **Heights are the real ones:** 70 m to the propylaea's attic and 81 m to the tops of the quadrigas (the monument's published figures), with the portico's 15 m columns standing on a podium 43 m above the piazza. (The prototype's first version put the portico at 30 m and read as squat; `lm/out/vittoriano-elev.png` shows the corrected one.)

| Element | Recipe (local x east, z south from the centre; y from the piazza) | Cells |
|---|---|---|
| Forecourt | 136 × 8 m (z −66 to −58), 1.4 m high | `rustic` |
| Side blocks | x ±22 to ±68, z −60 to −28, 0–11 m, rusticated | `rustic` |
| Fountains (Adriatic east, Tyrrhenian west) | at x ±46 against the side blocks: a half basin r 8, 1.2 m tall, water at 2.3; a sculpture group of three standing masses (6, 4.5 and 4.5 m) | `marble` tinted `#E4DFD4`, `white` water |
| Gilded groups | pedestals 6 m wide, 5 m tall and 7 m deep at x ±25.5 flanking the stair's foot, each with two gilded figure masses, 4.2 and 5.5 m | `marble`, `white` gilt `#C9A24A` |
| Main stair | 44 m wide, 30 steps, 1.4 → 11 m over 30 m (z −58 to −28) | `marble` |
| Altar terrace and the Altare della Patria | terrace at 11 (z −28 to −14); the altar wall 60 m wide, 11–22 m, relief frieze and cornice; the central niche 9 × 8.8 m with a gilded back and a standing white figure 5.5 m | `frieze`, `white` gilt, `marble` |
| Lower side flights | 12 m wide at x ±36, 11 → 22 m (z −28 to −14), 22 steps; blocks x ±42 to ±68 up to 22 m | `marble` |
| Equestrian monument | terrace two at 22 (z −14 to 14); a pedestal 11 m wide, 9 m tall and 17 m deep with a relief band (`frieze`), its cornice at 31.8; a bronze horse and rider **12 m tall** (the horse kit at 1.15: body 3 × 3.5 × 8.7 m, legs, neck, head, tail, then the rider's torso and head), the rider's head at y 44, level with the portico's floor | `white` bronze `#4F4636` |
| Upper flights | two flights 16 m wide at x ±32 flanking the statue, 22 → 43 m over 38 m (z −14 to 24), 24 steps each, with cheek walls; between them, behind the statue, the podium wall (x ±24, z 14, 22–43 m) with a relief band at 36 m | `marble`, `frieze` |
| Propylaea basements | x ±40 to ±68, z −14 to 24, up to 43 m: a terrace in front of each propylaeum | `marble` |
| **Portico** | on the podium at 43: **16 Corinthian columns 15 m tall, 1.6 m thick**, on a concave arc (radius 164.3 m, chord 88 m, 6 m deep); entablature 58–61.2; attic 61.2–67 (`frieze`, plain panels, **no lettering**); 16 statues 4.2 m on the entablature in front of the attic, one over each column; a coffered ceiling and the back wall 7 m behind | `marble`, `coffer`, `frieze` |
| **Propylaea** | x ±44 to ±64, z 22–42: 4 columns 15 m on the front, side walls, a coffered vestibule ceiling at 58, entablature 58–61.4, attic 61.4–69 (plain) | `marble`, `coffer`, `frieze` |
| **Quadrigas** | on a 10 × 2 × 10 m pedestal at 69: four rearing horses side by side (the horse kit at 0.62), a gilded chariot 3.2 × 2.2 × 2.6 m, a gilded standing figure 5.2 m with a raised staff: **top at y 81** | `white` bronze and gilt |
| Museum block | behind, z 40–66, 0–62 m, flat roof (below the attic, so the portico keeps the skyline); its flanks, which the route passes, carry blind arches (`window` tinted marble) | `marble` |

**LODs (measured):** LOD0 **4,308**; LOD1 **670** (columns as 4-sided prisms, stairs as sloped quads a shade darker, statues and horses as blocks). On Low the statues, the horses' legs and the fountain groups go (`fine`).

**Clearance (vertex-exact):** 12.6 m outside the corridor at its north-east corner (s 3078; 12.7 m on the sprint, s 1474): the layout's 12.7 m. The route passes its flanks behind stone barriers.

**Respect** (layout 4.6): no crowds, banners, ramps or crash debris on or in front of the steps; the eternal flame and the honour guard are not modelled; the inscriptions on the propylaea and the altar are not reproduced (plain panels).

### 3.3 The Arcus Neroniani and the road arch (G4, the hero of San Gregorio)

*What it must read as:* the Roman aqueduct, a long march of tall brick arches across the valley, with one big travertine gate where it crosses the road, framing R1's landing like a finish arch.

**Frame.** World coordinates. Axis through (440, 660) at rot −0.18 (yaw **+0.18**), 300 m long (u ±150). The road runs south at x 440, so it meets the axis 10.3° off square.

| Element | Recipe |
|---|---|
| **Road arch (gate block)** | 34.8 m along the axis, 7 m deep: a round arch of **radius 13 along the axis (12.8 m square to the road)** springing 4.7 m above the road (y 19.2), crown y 32.2; faces of rusticated travertine (`rustic`) down to y 13.9; a full-depth soffit (`trav`, `aGlow` 0.6); flat pilasters 2.2 m wide each side of the opening; a cornice at 33.8–34.6; a plain attic 34.6–40.5 (**no inscription**); a cornice; the two stacked water channels (specus) 41.1–44.5 in tuff, as at Porta Maggiore |
| **Arcade** | from the gate both ways: bays of 8 m, piers 2.6 m wide and 3.2 m deep, arches 5.4 m wide with their crowns at y 39 (springing 36.3); each bay's face goes down to the ground under it minus 1 m; a travertine string course at y 27 on piers more than 14 m tall; a bay whose opening would be under 3 m (on the hill ends) is a solid wall |
| Specus | a brick channel 3.6 m wide over the arcade, 40.5–44.5, tuff lid |
| Ends | cut faces at u ±145.4; the Palatine end (west) rises with the hill to y 32 (ground profile u −150: 32.1, −100: 23.6, −50: 15.2, 0: 14.2, +150: 14.7) |

**LODs (measured):** LOD0 **2,154**, LOD1 **1,158** (3-segment arches, no string courses; real holes kept, since seeing through the arcade is its silhouette).

**Clearances (vertex-exact, both routes):**
- piers **12.2 m** from the road's centre line at the skewed corner of the 7 m-deep block: **3.1 m outside the corridor, 2.7 m beyond the wall line** (rule c needs 2.5): it passes, thinly. **Proposed (section 7, item 5): build the road arch as a skew arch**, its pier faces parallel to the road, which keeps 12.8 m on both faces (3.3 m beyond the wall line, the layout's figure);
- soffit **17.7 m** over the road's centre, 11.9 m over the wall line at the skewed corner, **13.8 m** at its lowest over the corridor (rule c: 6.5 m);
- R1's flight passes through the road arch (0.7 m in plan from its nearest stone); the lowest stone over the flight line is **9.1 m above it** (rule c: 4 m); ring B (top 27.6) has 4.6 m under the crown.

### 3.4 The Arch of Constantine (G3)

Local x across (25.9 m), z through the passages (7.4 m), placed at (438, 494), **yaw −0.57** (the layout's rot 0.57), base y 15.52.

| Element | Recipe |
|---|---|
| Body | 25.9 × 7.4 × 14.6 m; three arches through it: the central 6.5 m wide, springing 8.2, crown 11.45; the side ones 3.36 wide, springing 5.72, crown 7.4, centred at x ±8.13; full-depth soffits | 
| Columns | four free-standing on each face at x ±4.85 and ±11.38, 1.25 m proud: pedestals 2.1 × 3.2 × 2.3; Corinthian shafts 10.2 m, d 1.05, yellow marble (`marble` tinted `#E0C98A`); a ressaut block over each |
| Cornice and attic | cornice at 14.2–15.0; attic 15.0–20.4 (`frieze`: the relief panels) with a **blank** central panel 8.4 × 4.4 (the real dedication is not reproduced); top cornice to 21.0 |
| Statues | a standing figure 3.4 m in pavonazzetto (`#D8D0D8`) on each column, in front of the attic |
| Roundels | a pair of discs r 1.2 over each side arch on both faces (the Hadrianic tondi; the prototype has one each, the pair adds 40 triangles) |

Measured: LOD0 **1,062**, LOD1 **378**. Clearance **11.3 m** outside the corridor (s 1241; layout 11.7). `spot`: `aGlow` 0.6.

### 3.5 Trajan's Column and the twin domes (G1)

**Column** at (150, 30), standing in the excavated Forum of Trajan at **y 9.5** (the fora basin, 6 m below the avenue): pedestal 5.6 × 5.4 m (`frieze`), cornice, torus base, the shaft 7.0–33.2 m with a slight entasis (r 1.9 → 1.68, 16 sides), painted with the 23-turn spiral frieze (`frieze`, `v += u`), Tuscan capital and abacus 4.3 m, the drum and a bronze standing figure 3.6 m: 39.4 m in all, top at y 48.9. Measured LOD0 **346**, LOD1 **182**.

**The twin domes (proposed addition):** Santa Maria di Loreto and Santissimo Nome di Maria flank the column in every photograph of it and give the Fori end of Piazza Venezia its skyline. Each: a square base 20 × 20 × 16 m, an octagonal drum 14 m across to 26 m, a ribbed dome to 36 m and a lantern to 42 m (Loreto's lantern with its little open cage). `dome` kit (5.2), about 420 triangles each. Proposed at **(118, 28)** (west of the column) and **(178, 46)** (east of it, clear of the Markets' footprint by about 15 m), each about 40–50 m from the corridor by the line frame (rule a needs 4 m; confirm with `scripts/check.ts`).

### 3.6 St Peter's (far group only)

At (−1760, −560), facade facing east towards Castel Sant'Angelo (yaw −0.108), base y 15; seen at 1.8–2.5 km on its true bearing (WNW 293–301°) from the Fori, the Tiber and the tunnel exit.

| Element | Recipe |
|---|---|
| Drum | lathe r 26 → 24, y 44–72.5 (the paired columns and windows painted with `arcade` tinted `#F0E6D2`) |
| Dome | raised profile (della Porta's): r 21.8 at y 73 to r 4.4 at y 107, 24 sides, `tiles` tinted lead with rib lines |
| Lantern | y 107–128.8, ball r 1.25 at 130 (gilt), a slender cross to y 136.2 |
| Minor cupolas | two, r 7 to y 66.5, at x 40, z ±40 |
| Body | crossing and transepts 44–46 m, apse, nave to the facade at x 118–124, 116 m wide and 46 m tall (`trav`, painted bays), 13 attic statues as slim prisms, end towers |

Measured **1,340** triangles. No Vatican insignia, no Bernini colonnade (invisible at this range).

---

## 4. The other landmarks

Coordinates, sizes and sides are `LAYOUT.md` 4.1's. Triangles are LOD0 / LOD1 targets for the implementation (estimated from the prototype's per-part costs).

### 4.1 G1: Piazza Venezia and the Capitoline

| Landmark | Recipe | Cells | Tris |
|---|---|---|---|
| **Piazza Venezia fountain** (0, 0), r 13, 5 m, `spot` | an original Roman fountain: a round travertine basin r 13 with a moulded rim 0.9 m (24 sides); water at 0.6; a rock base of 7 irregular travertine boulders r 4, 2 m; a marble tazza r 3 on a baluster at 3.6 m spilling a water curtain (`water`, open cylinder); a central jet (thin cone); four small travertine dolphins (generic) spouting into the basin | `trav`, `marble`, `white` water | 620 / 120 |
| **Palazzo Venezia** (−150, −16), 64 × 144 × 26 m | a plain Renaissance fortress-palace: tan stucco (`#C8A27A`) walls, three storeys (small ground windows, tall cross-mullioned piano nobile windows, a mezzanine of square ones), **crenellated** cornice (merlons 1.2 × 1.6 m every 2.4 m, a zigzag strip), the arched main portal on the piazza; the **corner tower** at its south-east corner (x −132 to −118, z 42–56), 14 × 14 m, 40 m tall, with machicolations and merlons; the balcony is plain and unmarked | `stucco`, `window`, `trav` | 1,400 / 220 |
| **East-side palazzo** (132, −42), 56 × 80 × 24 m | the generic twin: the same crenellated design and a smaller corner tower (south-west); **no lion, no name** | `stucco`, `window` | 900 / 160 |
| **Trajan's Markets** (222, −8), 110 × 40 × 28 m, rot −0.35 | the brick hemicycle: a curved facade r 40 of three storeys: 11 shop doors with travertine frames, the first floor's arched windows between brick pilasters under alternating triangular and segmental pediments, a terrace storey above; behind it stepped brick halls | `brick`, `arcadeBrick`, `trav` | 1,600 / 300 |
| **Torre delle Milizie** (on the Markets' upper terrace, about (250, −20)) | medieval brick tower 13 × 13 m, three stages to 42 m, leaning 1.5° | `brick` | 120 / 40 |
| **Forum of Trajan columns** | the Basilica Ulpia's two rows of grey granite columns (12 standing, 8 stumps) in the basin round the column | `marble` tinted `#77787A` | 900 / 150 |
| **Santa Maria in Aracoeli** (moved, section 7 item 2) | a plain brick facade 30 m wide and 25 m tall with three doors and a round window; nave roof (gable, `tiles`); its long stair (124 steps) as 40 modelled steps down the hill's brow, ending on a terrace above the north portal | `brick`, `tiles`, `trav` | 600 / 120 |
| **Campidoglio** (−10, 240), 80 × 28 × 30 m | its back is what the route sees: the **Tabularium**'s ancient arcade (11 bays of 6 m, tuff) at the foot, the Palazzo Senatorio's travertine-banded facade above, its bell tower 14 × 14 to 52 m with a small lantern | `tuff`, `trav`, `stucco` | 1,200 / 220 |
| **Tunnel north portal** (−95.2, 111.1), road y 15.5 | a rusticated travertine facade 34 m wide and 14 m tall (the layout's size) set into the tuff cliff; the opening is the tube's own section, 20.2 m wide with walls to 4.5 m and a segmental vault to a 9.0 m crown (a round arch cannot fit: section 7, item 8), framed by 13 voussoirs and a keystone; a cornice and a **plain** attic; tuff wing walls retaining the slope; ivy as a few draped quads (`white` tinted `#3F5A2E`) and a pine (scenery) above | `rustic`, `trav`, `tuff` | 600 / 80 |

### 4.2 G2: the Fori

| Landmark | Recipe | Cells | Tris |
|---|---|---|---|
| **Basilica of Maxentius** (366, 297), 100 × 64 × 35 m, long axis along `U` | the surviving north aisle: **three barrel-vaulted bays**, each 20.5 m wide, 17 m deep and 24.5 m to the crown, divided by piers 3 m thick, their coffered vaults (`coffer`) opening south onto the lost nave and the Forum; the aisle's outer north wall, which faces the avenue: brick, about 27 m tall, large arched windows in two tiers, and Constantine's apse (a half cylinder r 10 with a half dome and niches) bulging from the middle bay; the stubs of the nave's springers along the south edge to 35 m; pier stumps of the rest southwards. **Accuracy:** from the avenue the player sees the brick north wall, its windows and the apse, not the vaults (section 7, item 4); the 1930s marble maps on that wall are not modelled (8) | `brick`, `coffer` | 1,450 / 280 |
| **Temple of Venus and Rome** (446, 355), 132 × 60 × 18 m | the podium (1.5 m, travertine); the double cella's two back-to-back apses (coffered half domes, brick, 18 m); cella wall stubs; re-erected grey granite column shafts round the edge; **box hedges** 1.4 m marking the lost columns (`white` tinted dark green); the Santa Francesca Romana **campanile** (5.1) at its west end, 38 m | `trav`, `brick`, `coffer` | 1,500 / 300 |
| Forum of Caesar | the three Corinthian columns of the Temple of Venus Genetrix with their entablature, on a podium stub, 6 m below the avenue | `marble` | 420 |
| Forum of Augustus | three columns of the Temple of Mars Ultor, its stair, and the **tuff firewall** behind (33 m tall, a curtain of grey blocks) | `marble`, `tuff` | 600 |
| Forum of Nerva | the "Colonnacce": two columns with a deep carved entablature and attic | `marble`, `frieze` | 300 |

### 4.3 G3: round the Colosseum

| Landmark | Recipe | Cells | Tris |
|---|---|---|---|
| **Meta Sudans** (462, 468), r 9, 4 m | the fountain's foundation ring (brick, 1 m) and the conical brick core stub to 4 m | `brick` | 150 / 30 |
| **Ludus Magnus** (726, 495), 80 × 54 × 3 m | the gladiator school's half-excavated oval: a sunken practice arena (a ring wall 2 m), brick cell walls round it, travertine kerbs | `brick`, `trav` | 600 / 100 |
| **Baths of Trajan exedra** (702, 203), 60 × 24 × 20 m | a great brick exedra (half rotunda r 15, 20 m, broken half dome) on the Colle Oppio among the pines | `brick` | 300 / 60 |
| **Apparato arch** (gate dress, centred on the road at circuit s 405: (516.4, 281.5), road y 15.1) | a painted-canvas triumphal arch on a timber frame: two piers 3.2 m wide whose inner faces stand 15 m from the centre line (5.4 m beyond the wall line and 15 m from the glide line: rule c); a segmental opening 30 m wide springing at 9 m with its crown at 15 m (12.8 m at the wall line) under a painted coffered vault; entablature and attic to 24 m with a gilt laurel wreath on the attic panel, **no lettering**; painted marble pilasters, garlands and relief panels on the canvas (`white` tinted canvas, the `frieze` cell for the painted reliefs), crimson swags with a gold fringe; the timber scaffolding shows from behind | `white`, `frieze`, `coffer` | 600 / 80 |

### 4.4 G4: the Circus and San Gregorio

| Landmark | Recipe | Cells | Tris |
|---|---|---|---|
| **Palatine substructures** (255, 694), 210 × 44 × 32 m, rot 0.53 (yaw −0.53) | the Severan palace's brick arcades stepping up the Palatine above the Circus: three tiers of arches (6 m bays), the front tier with real openings, the back tiers painted (`arcadeBrick`), ragged tops, a few pines on top | `brick`, `arcadeBrick` | 2,000 / 400 |
| **Circus spina** (178.5, 774.1), 340 × 10 × 2 m, rot 0.49 | a long low wall with a water channel along its top (`white` water); the **metae** at both ends: three gilt-capped cones 6 m on a half-round base; the **seven bronze dolphins** lap counter on a frame (generic dolphins, `white` bronze) and the seven eggs frame | `trav`, `marble`, `white` | 500 / 90 |
| **Circus obelisk** (on the spina), r 3, 32 m, `spot` | a four-sided granite shaft 24 m tapering 2.4 → 1.6 m with a pyramidion (hieroglyph columns in the `frieze` cell tinted granite `#8A6A60`), on a 6 m pedestal with a moulded base, a small gilt ball | `frieze`, `trav` | 80 / 30 |
| **R1 dress** | a timber ramp skirted in crimson cloth with a gold fringe and gilt laurel garlands; the aqueduct frames the landing | `white` | 200 |
| **R2 dress** (*carceres*) | the kicker built like the Circus's starting stalls: a short arcade of three stalls painted as marble, a bronze dolphin frame | `marble`, `white` | 300 |

### 4.5 G5: the Tiber, the Forum Boarium and the Ghetto

| Landmark | Recipe | Cells | Tris |
|---|---|---|---|
| **Temple of Hercules Victor** (−92, 592), r 8, 18 m, `spot` | round temple: a stepped base r 8.4; **20 Corinthian columns** 10.7 m tall, d 0.9 (8 sides on LOD0) round a marble cella wall (r 5.2, 12 m); a low conical roof of terracotta tiles (the real one is a later replacement; keep it) | `marble`, `tiles` | 1,300 / 260 |
| **Temple of Portunus** (−110, 560), 12 × 24 × 15 m, rot 0.1 | Ionic, on a 2.5 m podium with front steps: 4 free columns in front, 2 on the sides, engaged half columns along the cella; gable roof with a plain pediment; travertine and tuff | `trav`, `tuff`, `tiles` | 700 / 140 |
| **Santa Maria in Cosmedin** (−40, 676), 24 × 44 m | the church (stucco front with a small arched portico) and its **campanile** (5.1): 6 × 6 m, 34 m, 7 storeys of triple arched openings, string courses, inset ceramic discs, a low pyramid roof. **The Bocca della Verità is not modelled** | `stucco`, `brick` | 500 / 100 |
| **Ponte Fabricio** (−203, 380), 100 × 12 m, `spot` | two 25 m segmental river arches (tuff and brick with travertine voussoirs) on a central pier pierced by a small relief arch; parapets; the east abutment over the quay with the **flat-soffit underpass**, 25 m wide (walls 12.5 m either side of the road's centre line, behind the stone barriers), soffit y **13.3** (6.8–6.9 m over the road; the layout's numbers, rule c) | `tuff`, `brick`, `trav` | 800 / 160 |
| **Ponte Cestio** (−317, 448) | one large arch and two small ones, travertine, parapets | `trav` | 300 / 60 |
| **Ponte Rotto** (−222, 560), rot 0.25 | the lone surviving arch standing in mid-river on its two piers, its 16th-century spandrel decoration as a `frieze` band | `trav`, `frieze` | 250 / 50 |
| **Ponte Palatino** (−230, 624), 92 × 16 m, `spot` | five segmental masonry arches with iron balustrades, its east head at the top of the rampa | `trav`, `white` iron | 600 / 120 |
| **Theatre of Marcellus** (−95, 345), half ring 116 × 84 m, rot 0.3, `spot` | the curved facade of the cavea: **12 surviving bays** of two tiers (Doric 0–11, Ionic 11–21.5) built with `openingBay` (Colosseum-like at smaller scale, 4 m arches), the medieval and Renaissance **Palazzo Orsini** on top (stucco, windows, roof) to 32 m; the arcades' ends ragged | `trav`, `travPit`, `stucco`, `window` | 2,200 / 400 |
| **Portico of Octavia** (−175, 240), 28 × 12 × 14 m | the propylaeum ruin: a gabled front on columns, its middle filled by a medieval brick arch | `marble`, `brick` | 400 / 80 |
| **Isola Tiberina** (the island at (−272, 445), 54 × 184 m, top y 9) | the church front and its Romanesque campanile (5.1, 28 m), the hospital as generic palazzi 15–20 m, and the travertine facing that makes the island's south-east tip look like a ship (a curved wall with a carved band) | `stucco`, `brick`, `trav` | 600 / 120 |
| **Tunnel south portal** (−124.9, 257.3) | as the north portal (4.1) | `rustic`, `trav`, `tuff` | 600 / 80 |
| **Tunnel tube** (157 m, s 2595–2752) | vertical walls to 4.5 m in pale concrete (`stucco` tinted `#BDB6A8`) above the travertine dado that the `concrete` barrier forms, a darker segmental vault to the 9.0 m crown, and a lamp at each springing every 12 m (the `window` cell's lit pane, `aGlow` 1 inside at all hours); its own mesh and draw (the layout's 4 k included the portals, which are in G1 and G5 here) | `stucco`, `window`, `white` | 2,800 |
| **R3 dress** (*ponteggio*) | restoration scaffolding at the top of the rampa: tube frame, green mesh panels, timber boards | `white` | 300 |
| Embankment walls (*muraglioni*) | travertine ashlar walls 12.5 m tall from the quays to the Lungotevere with a parapet; the bronze mooring rings painted every 40 m. **Built by the river/land art**, with `romeStone`'s `trav` cell | `trav` | (river art) |

### 4.6 Far group (one draw, no shadow, always this level)

| Landmark | Recipe | Tris |
|---|---|---|
| **St Peter's** | 3.6 | 1,340 (measured) |
| **Castel Sant'Angelo** (−930, −470) | a square base 84 m with round corner bastions, the great drum r 32 to 21 m, the upper papal block to 40 m, a bronze angel 6 m on top (y 48) | 450 |
| **Pyramid of Cestius** (−150, 1480) | white marble pyramid 30 × 30 × 36 m on a low base, and Porta San Paolo beside it (two crenellated half-round towers on the Aurelian wall) | 200 |
| **San Giovanni in Laterano** (1260, 860) | the late-Baroque facade 70 m wide, 45 m tall, with the **15 colossal statues** on its top balustrade (the skyline), the twin bell towers behind | 600 |
| **Baths of Caracalla** (640, 1230), 220 × 160 × 38 m, rot 0.5 | five or six huge brick wall masses with arched openings, the caldarium's drum stub | 800 |
| **Far domes and towers** (layout 4.4's eight spots) | a `dome` (5.2, three sizes) and one or two `campanile`s at each spot, about 12 shapes; the Janiculum's spot is a fountain front instead: a white wall with five arches between six columns, the middle three tall, and a plain attic (no inscription or arms) | 1,600 |

---

## 5. Generic kits (instanced)

### 5.1 Buildings and towers

| Kit | Recipe | Cells | Detailed / simple |
|---|---|---|---|
| **`palazzo` A** (layout: ochre with green shutters) | 24 × 24 × 20 m block: rusticated ground floor 4.4 m with arched shop doors (`rustic`, painted arches), three storeys of `window` bays, travertine string courses, a balcony with an iron rail over the door, a 1.1 m cornice with modillions painted underneath, a terracotta hip roof rising 3.4 m. **Tint per instance** (`instanceColor`): ochre `#D9A441`, salmon, sienna, cream, terracotta `#C8743C`, pale yellow | `rustic`, `stucco`, `window`, `trav`, `tiles` | 240 / 40 |
| **`palazzo` B** (salmon with a cornice) | as A, with a deeper cornice and an **altana** (a roof loggia 6 × 5 × 3 m with its own little roof) on one corner, and roof terraces with potted shrubs | same | 280 / 50 |
| **`campanile`** | Romanesque brick bell tower 6 × 6 m, 28–38 m: 5–7 storeys of paired or triple arched openings (little columns), brick dentil string courses, inset ceramic discs, low pyramid roof (`tiles`) | `brick`, `tiles` | 400 / 60 |
| **`dome`** | a Baroque church dome: square base, octagonal drum with windows, a ribbed dome (lead or terracotta), a lantern; sizes 14, 18 and 24 m across | `stucco`, `tiles` | 420 / 80 |

The prototype's palazzo (`lm/rome.ts`, 66–80 triangles) has the massing only; the detailed level adds the window sills and balconies as geometry for the facades within 150 m.

### 5.2 Scenery kinds (`sceneryGeometry(kind, lod)`; six kinds)

| Kind | Recipe | Detailed / simple |
|---|---|---|
| **`pine`** (umbrella pine) | a bare trunk 14.5–17.5 m (r 0.42 → 0.28, 6 sides), leaning 5–8°, forking into three limbs at the top; a **flat crown** of five flattened clumps (spheres scaled 0.36 in y: one r 6.2 in the middle and four r 3.2–3.8 round it), about 14 m across and 4 m thick, dark green `#3E5A2F` with `#2C4222` under-clumps. This replaces the game's 9.5 m `stonePine`: Roman pines are taller and flatter | **306** / **36** (measured) |
| `cypress` | narrow spire 12–18 m: a lathe of 8 sides × 6 rows, dark `#2F4A2A`, slight taper to a point | 96 / 8 |
| `plane` (London plane, the Lungotevere) | trunk 9 m with mottled bark (`bark` tint), broad irregular crown of six clumps, 20–24 m tall | 300 / 50 |
| `oak` (holm oak) | short trunk, dense dark rounded crown of three clumps, 10–14 m | 200 / 40 |
| `shrub` (oleander, box) | 1–2 m clumps; oleander pink/white flowers as tint variation | 60 / 12 |
| `ruin` | four variants: a standing column (marble or grey granite, 8–12 m, capital); three columns with their entablature; a brick wall fragment 6–9 m with an arch; a fallen drum and capital with wall stumps | 150–300 / 20–40 |

### 5.3 Street props (`PropKit.sizes`; one InstancedMesh per kind; `brands: none`)

| Prop | Recipe | Tris |
|---|---|---|
| `nasone` | Rome's cast-iron drinking fountain: a cylinder r 0.22, 1.2 m tall, domed top, the curved spout ("the big nose") as a bent 3-segment tube, a thin stream (`white` water) into a drain grate. Dark iron green `#3D4A40`. **No lettering or crest** on it | 80 |
| `lamppost` | cast-iron street lamp 5 m: moulded base, fluted post (6 sides), a four-sided lantern with a little roof; the panes lit at night (atlas alpha). Lamp zones `#ffc27a` (layout) | 70 |
| `bollard` | travertine *paracarro*: a truncated cone 0.8 m with a rounded top | 30 |
| `umbrella` | a café set: square canvas umbrella 3 m (cream or terracotta), pole, round table, two chairs. **No names** | 60 |
| `scooter` | a generic step-through scooter (two 8-sided wheels, body, seat, handlebar, small screen) in pastel colours. **No make** | 120 |
| `palazzo` | 5.1 | 240 / 40 |

### 5.4 Festival banners (`vexilla`, ArchRun across the Fori, s 60–380, every 40 m)

Two bronze-green poles 0.5 m thick and 16 m tall at ±17 m (the layout's style: span 34, post 0.5), a gilt laurel finial on each, a crossbar at 15.5 m, **one long crimson banner with a gold border and a laurel wreath, hanging to 9.5 m above the road** (`clear: 9`; the layout text says "to 7 m", which contradicts its own `clear: 9`: section 7, item 6). Plain cloth, no lettering, **no eagles or fasces**. The banner is a 2 × 6 grid swaying in the wind in the cloth material (layout: 2 draws); about 110 triangles an arch, 1 k in all.

---

## 6. Placement

### 6.1 Fixed props (`PropKit.fixed(track)`)

Every landmark is a `FixedProp` so `check-world` sees it; Rome's `buildProps` recognises the `rome-lm-*` kinds and merges them into their group (section 2) instead of instancing them. `rot` here is three.js's `rotation.y`: local +x turns to (cos rot, −sin rot) in (x, z). LAYOUT 4.1 and `scripts/romeLandmarks.ts` turn the other way (their local x is (cos rot, sin rot)), so **FixedProp rot = −(layout rot)**; section 4's tables quote the layout's. The tunnel tube is not a fixed prop: Rome's `extras()` builds it from the route's tunnel span.

| kind | x | z | y (base) | rot (yaw) | radius / height | extra |
|---|---|---|---|---|---|---|
| `rome-lm-colosseum` | 563.6 | 419.4 | 14.6 | −0.4363 | 95 / 48 | group G3 |
| `rome-lm-arch-constantine` | 438 | 494 | 15.52 | −0.57 | 13.5 / 21 | G3, spot |
| `rome-lm-meta-sudans` | 462 | 468 | ground | 0 | 9 / 4 | G3 |
| `rome-lm-ludus` | 726 | 495 | ground | −0.4363 | 40 / 3 | G3 |
| `rome-lm-trajan-exedra` | 702.2 | 202.6 | ground | −0.4363 | 30 / 20 | G3 |
| `rome-lm-apparato` | 516.4 | 281.5 | 15.13 (road, circuit s 405) | 1.1345 (local z, its passage, along the road) | 18 / 24 | G3; `arch: { half: 15, clear: 12.8, post: 3.2 }` (clear at the wall line; 9 m at the piers) |
| `rome-lm-vittoriano` | 0 | 162 | 15.53 | 0 | 95 / 70 | G1; needs the land cut (7.1) |
| `rome-lm-pv-fountain` | 0 | 0 | ground | 0 | 13 / 5 | G1, spot, `water` |
| `rome-lm-palazzo-venezia` | −150 | −16 | ground | 0 | 78 / 40 (tower) | G1 |
| `rome-lm-east-palazzo` | 132 | −42 | ground | 0 | 48 / 30 | G1 |
| `rome-lm-trajan-column` | 150 | 30 | 9.5 | 0 | 3 / 38 | G1 |
| `rome-lm-trajan-markets` | 222 | −8 | ground | 0.35 | 58 / 42 (Torre) | G1 |
| `rome-lm-dome-loreto` (new) | 118 | 28 | ground | 0 | 11 / 42 | G1 |
| `rome-lm-dome-nome-maria` (new) | 178 | 46 | ground | 0 | 11 / 42 | G1 |
| `rome-lm-aracoeli` (moved) | −98 | 192 | hill | 0 | 36 / 25 | G1; over the tube (7.2) |
| `rome-lm-campidoglio` | −10 | 240 | hill | 0 | 42 / 52 (tower) | G1 |
| `rome-lm-portal-north` | −95.2 | 111.1 | road | tube's bearing | 16 / 15 | G1 |
| `rome-lm-maxentius` | 365.7 | 297.3 | ground | −0.4363 | 60 / 35 | G2 |
| `rome-lm-venus-roma` | 446.0 | 354.6 | ground | −0.4363 | 72 / 38 (campanile) | G2 |
| `rome-lm-fora` | below the avenue, both sides, circuit s 0–330 | | basin (y 9.5) | −0.4363 | per column 1 / 12–33 | G2 |
| `rome-lm-aqueduct` | 440 | 660 | per pier | 0.18 | 150 / 30 | G4; `arch: { half: 12.8, clear: 13.3, post: 4.4 }` (clear at the wall line; built as a skew arch, 7.5) |
| `rome-lm-palatine` | 255 | 694 | ground | −0.53 | 107 / 32 | G4 |
| `rome-lm-spina` | 178.5 | 774.1 | ground | −0.49 | 170 / 2 | G4 |
| `rome-lm-obelisk` | 178.5 | 774.1 | spina top | 0 | 3 / 32 | G4, spot |
| `rome-lm-hercules` | −92 | 592 | ground | 0 | 8.4 / 18 | G5, spot |
| `rome-lm-portunus` | −110 | 560 | ground | −0.1 | 13 / 15 | G5 |
| `rome-lm-cosmedin` | −40 | 676 | ground | −0.3 | 25 / 34 | G5 |
| `rome-lm-fabricio` | −203 | 380 | quay / water | 0 | 50 / 15 | G5; river piers `water: true`; underpass `arch: { half: 12.5, clear: 6.8, post: 3 }` |
| `rome-lm-cestio` | −317 | 448 | water | 0 | 22 / 12 | G5, `water` |
| `rome-lm-rotto` | −222 | 560 | water | −0.25 | 14 / 15 | G5, `water` |
| `rome-lm-palatino` | −230 | 624 | water | 0 | 46 / 16 | G5, `water`, spot |
| `rome-lm-marcellus` | −95 | 345 | ground | −0.3 | 58 / 32 | G5, spot |
| `rome-lm-octavia` | −175 | 240 | ground | 0 | 15 / 14 | G5 |
| `rome-lm-island` | −272 | 445 | 9 (the island's top) | −0.08 | 30 / 28 | G5 |
| `rome-lm-portal-south` | −124.9 | 257.3 | road | tube's bearing | 16 / 15 | G5 |
| far: St Peter's, Castel Sant'Angelo, Pyramid, San Giovanni, Caracalla, the far domes and towers | layout 4.1 / 4.4 | | | | | far group (all over 290 m from the corridor) |

### 6.2 Rules for placing the rest

- **Palazzi** in the `quarter` zones only (layout's `wants`), facades parallel to the nearest road, 4 m or more from the corridor (rule a), never on the Fori embankment, in the fora basins, inside a landmark's footprint plus 6 m, or on the Vittoriano's, Colosseum's or Circus's open ground. Rows of 3–6 with random A/B and tint; the roofline varies by ±3 m with the ground.
- **Pines**: in clumps of 3–9 (the Colle Oppio inside the gate's loop, the Palatine, the Celian, the Aventine, round the Circus), crowns 6 m or more from any landmark wall; not under the gate's glide (the crowns reach 21 m: keep them 20 m or more from the glide line, rule e, and out of R1–R3's flights).
- **Cypresses** in pairs and short rows at the fora and the Palatine's edges; **planes** along the Lungotevere every 14 m; **holm oaks** on the hills.
- **Nasoni** at street corners and piazza edges (one every 80–120 m), **bollards** in rows of 6–12 at piazza edges, **café umbrellas** in groups of 4–10 round Piazza Venezia's west side and the piazzas of the Ghetto, **scooters** in rows of 3–6 against palazzi; never on the corridor, in the gate's landing gap or in a crowd zone.
- Nothing on or in front of the Vittoriano's steps or in front of a church door (layout 4.6).

### 6.3 Measured clearances (prototype, `lm/out/run.txt`)

| Landmark | Rule (a): nearest low part outside the corridor | Over the road | Flights |
|---|---|---|---|
| Colosseum | 30.9 m (s 1191) | none | gate glide: 23.1 m in plan (rule e: 20) |
| Vittoriano | 12.6 m (s 3078; sprint 12.7) | none | none near |
| Arch of Constantine | 11.3 m (s 1241) | none | none near |
| Trajan's Column | 59.9 m (s 3122) | none | none near |
| Arcus Neroniani | piers 3.1 m outside (2.7 m beyond the wall line; rule c: 2.5) | soffit 17.7 m (centre), 11.9 m (wall line), 13.8 m lowest | R1: 9.1 m over the flight line (rule c: 4) |

---

## 7. Proposed changes to `LAYOUT.md`

1. **Cut the Capitoline under the Vittoriano (needed).** Standing on the piazza (y 15.53), the monument meets the Capitoline's north slope: natural ground 8.7 m above the piazza at the middle of its front edge and 23 m at its centre. The hill rises **17.8 m above its front stair, 16.0 m above the forecourt, 11.8 m above the altar terrace, 10.6 m above the lower flights and 1.5 m above terrace two**, and stays inside it from there back (`lm/cut.ts`; `lm/out/v-piazza.png` shows the hill swallowing its lower half). Add a land clamp `VITTORIANO_CUT`: inside x ±70, z 94–230 the terrain is at most `15.53 + top(x, z) − 0.6`, where `top` is the monument's walkable top (1.4 on the forecourt; the main stair 1.4 → 11; 11 on the altar terrace and the side blocks; the flights' slopes; 22 on terrace two; 43 on the basements and the podium; 62 on the museum block), with a 6 m feather outside; the cells there need the fine terrain (like the tunnel portals). The hill then meets the monument's flanks and back as the real Capitoline does.
2. **Move Santa Maria in Aracoeli off the Vittoriano.** At (−52, 178), 44 × 80 m, it shares 38 × 80 m of footprint with the Vittoriano's west half. Really the Aracoeli stands on the summit west of the Vittoriano's back, and that is where the tunnel runs (its axis is at x −94 to −101 for z 103–227). Proposed: **(−98, 192), 30 × 70 m, long axis north–south, its plain facade at z about 157 on the hill's brow**, its stair coming down the brow to a terrace above the north portal's attic. It stands over the tube with about 12 m of hill above the vault's crown (hill y 37, crown y 24), which **needs the engine's tunnel feature** (natural ground over the tube, LAYOUT 3.4 item 1). With the fallback cutting it cannot stand there: drop it from G1 and keep the facade and stair as a far-group card on the cutting's west rim. (The layout's fallback "move it 15 m east to x −37" puts it further into the Vittoriano.)
3. **Sink the arena.** A land basin under the Colosseum's arena: ellipse 43 × 27 m round its centre along `U`, floor y 8.6 (6 m below the base), vertical edge (the podium wall hides it). Without it the hypogeum is built at ground level as a painted floor.
4. **Basilica of Maxentius: wording only.** The layout says its "three giant coffered vaults face the avenue" (and 4.3 and section 5 speak of its vaults on the right). The surviving aisle's vaults open south, onto the Forum; the avenue sees the aisle's brick north wall, its great windows and Constantine's apse. Keep the position; change the notes to "its brick north wall, great windows and apse face the avenue".
5. **The aqueduct's road arch is a skew arch.** Built square to the aqueduct (7 m deep), its pier corners come 0.6 m closer to the road (12.2 m from the centre line, 2.7 m beyond the wall line). Built with the piers' inner faces parallel to the road, both faces keep the layout's 12.8 m (3.3 m beyond the wall line). Real skew arches were built exactly this way.
6. **Vexilla text.** "hanging to 7 m above the road" contradicts the style's `clear: 9`; use 9.5 m.
7. **Groups and draws.** Replace 4.5's "three area groups, two materials each (6 draws)", "far landmarks and domes (2)" and "tunnel tube and portals (2)" by five groups, a far group and the tube, one material (7 draws in all, section 2), and add the twin domes by Trajan's Column (3.5) to the landmark list (check rule a).
8. **Tunnel portals.** 3.4 gives the portals "a single round arch", but a round arch over the 20.2 m tube would crown at 14.6 m, above the 14 m facade; the portal's opening is the tube's segmental section (walls 4.5 m, crown 9.0 m), with voussoirs.
9. **The apparato's place and size.** The gate dress names no size: here it is a 36 × 24 m arch over the road at circuit s 405 (4.3), its piers 5.4 m beyond the wall line.

---

## 8. Originality, IP and respect

- **Every monument is historic and in the public domain as a design**: the Colosseum (AD 80), Trajan's Column (113), the Arch of Constantine (315), the Arcus Neroniani (1st century), the temples, bridges and theatre (2nd century BC to 2nd century AD), St Peter's (completed 1626), the Vittoriano (architect Giuseppe Sacconi, died 1905). They are built as stylised procedural shapes from public plans and proportions: no scans, photos or textures from anywhere.
- **The Vittoriano's sculpture** includes 20th-century works: the quadrigas by Carlo Fontana (died 1956, protected in Italy until the end of 2026) and Paolo Bartolini, and the Tyrrhenian fountain by Pietro Canonica (died 1959, protected until the end of 2029). Ours are **generic massings** (four horse blocks, a chariot box, a standing figure; three standing masses in a basin), not copies of any sculpture. Keep them that way.
- **The Piazza Venezia fountain** is an original design (the real piazza has a lawn there).
- **No lettering anywhere**: the Arch of Constantine's dedication, the Vittoriano's "PATRIAE UNITATI" / "CIVIUM LIBERTATI" and the altar's inscriptions, the aqueduct's attic, St Peter's facade and the nasoni's "SPQR" are all plain panels.
- **No emblems**: no SPQR, no Comune di Roma crest, no Vatican or state insignia, no papal keys; **no fasces and no Roman eagles** on the banners (Via dei Fori Imperiali was built as a Fascist parade avenue; nothing in its dress may recall that). The east-side palazzo has no insurer's lion or name; scooters and cars have no makes; café umbrellas carry no names.
- **Respect** (layout 4.6): no ramps, crowds, banners or debris on or in front of the Vittoriano's steps; the eternal flame and the guards not modelled; nothing staged at church doors; the Ghetto is generic palazzi and the Great Synagogue is not modelled; the Bocca della Verità is not modelled; Palazzo Venezia's balcony is a plain balcony; the 1930s marble maps of the empire on the Basilica of Maxentius's north wall are not modelled.
- **Cultural heritage law**: Italy's Codice dei beni culturali (arts. 107–108) lets the state charge for commercial reproductions of its cultural property; courts have applied it to images. The layout already flags this for the release check; these are stylised procedural shapes, not reproductions of images, but the flag stays.
- **Nothing from other games**: the shapes come from the monuments themselves.

---

## 9. Requests for the framework and engine

1. **`buildProps` merging by group**: Rome's `buildProps(items, shadows)` must be able to take the `rome-lm-*` fixed props, merge them into five `THREE.LOD` group meshes plus the far mesh, and return them in its `PropsBuild` (or Rome builds the groups in `extras()` and the fixed props are listed for `check-world` only). Either works; the first keeps one code path.
2. **Per-quality LOD distances** passed in `ExtrasContext.preset` (section 1.5), and the `fine` tag honoured on Low.
3. **The tunnel feature** (LAYOUT 3.4) for the Aracoeli (7.2) and the hill over the tube.
4. **Two land features**: `VITTORIANO_CUT` (7.1) and the arena basin (7.3), both needing fine terrain cells.
5. **`worldUniforms.uLights` and `uTime`** in `romeStone` (as `roadEnd.ts` does).

---

## 10. Files

- `docs/cities/rome/LANDMARKS.md`: this file.
- `docs/cities/rome/lm/geo.ts`, `rome.ts`, `run.ts`, `cut.ts`, `render.py`: the prototype.
- `docs/cities/rome/lm/out/`: `run.txt` (counts and clearances) and the previews listed at the top.
