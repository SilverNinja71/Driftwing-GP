# Greece (Helionisos): landmarks and architecture

The building kit for Helionisos: every landmark, building type and prop the island needs to read
instantly as Greece, as recipes from primitives, with atlas cells, detail levels, draw-call and
triangle costs, placement rules and an IP note each. Coordinates, names and route stations follow
`LAYOUT.md`; where this file changes LAYOUT it says so in section 1, with the reason and the numbers.

**Prototypes.** Every hero recipe below is built and measured, not estimated:
`docs/cities/greece/lm/kit.ts` (the builders, plain three.js),
`lm/count.ts` (triangle counts per landmark, LOD and site), `lm/render.ts` + `lm/shot.cjs` (a muted
headless-Chromium contact sheet). The current sheet is
`docs/cities/greece/landmarks-sheet.png`. Sightline numbers come
from `lm/sight.ts` and `lm/sight2.ts` (ray-marching `tools/greece-region.ts`'s `naturalHeight`), the
sun geometry from `lm/sun.py`. Run any of them from `lm/` with
`node_modules/.bin/tsx <file>`; `lm/node_modules` links to the game's.

**Conventions.** Metres; y up; bearings as in LAYOUT (`atan2(dx, dz)` in degrees: 0 = +z = south,
90 = east, -90 = west, 180 = north). A builder's local frame: x along the building's main axis
(towards its "east" front or uphill along a road), z across, y up from the building's ground line.
"Tris" are triangles as drawn (non-indexed, downward faces dropped). LOD0 = near, LOD1 = far.
Medium figures are for the Medium preset (scenery 0.75 / 650 m, LOD1 beyond 390 m, shadows 2048 /
60 m).

---

## 0. What makes it read as Greece (in priority order)

1. **A Doric temple on a rock above the town**: the Parthenon's eight-column front, low pediment and
   long colonnade, honey-gold at sunset. Seen from every metre of the Akropolis Ring and the grid.
2. **A lone ruined temple on a sea cape against the sun**: the Temple of Helios (Sounion's
   silhouette: slender columns, a front still carrying its beam, the sea through the gaps).
3. **White cubes and blue domes on a cliff top**: Asprochori along the caldera rim, its blue-domed
   church and belfry on the Balcony, windmills on the ridge.
4. **The theatre's fan of seats** cut into the Rock's south slope, crowd in the lower rows.
5. **A working harbour**: painted kaikia, blue-and-white taverna tables, neoclassical house fronts
   along the quay, a stoa colonnade.
6. **Colour discipline**: whitewash, Aegean blue, marble gold, terracotta, olive and cypress green.
   Nothing else saturated. No signs, no text anywhere.

Budget headline (Medium, measured LOD0/LOD1 from the prototypes): the whole city's architecture is
**8-13 draw calls (+3-5 shadow copies) and 35-65k triangles in the worst views**, under LAYOUT's
estimate (about 31 draws, 72k) for the same items. Section 9 has the table.

---

## 1. Proposed changes to LAYOUT (each needs the layout owner's OK)

| # | Change | Why (measured) |
|---|---|---|
| **P1** | **Move the Parthenon's terrace from (62, 57.5, 44) r 48 to (62, 60, 76) r 36, blend 12** (`PLATFORMS[0]` in `greece-region.ts`); build it at its true size (stylobate 30.9 x 69.5 m, section 2.1). A 2-7 m ashlar terrace wall rings its south and east sides. | At LAYOUT's spot the Rock's own north brow hides it: from the grid only 5-12 % of the temple shows (the top of the entablature), and 0 % along most of the Theatre Straight. At (62, 76) with the terrace 3 m above the summit: grid 80 / 64 / 78 % visible (three grid slots), Theatre Straight s 120 76 / 62 / 54 %, s 230 73 / 62 / 45 %, s 330 69 / 53 / 31 %; the circuit at s 1900 89 / 93 / 95 % and s 2100 69 / 78 / 78 %. Still on the summit (the Rock reaches z 126 there), its terrace edge 62 m from the Sacred Way's centre line, 32 m clear of the theatre's top row (z 144). |
| **P2** | **Move the maiden temple from (-10, 55, 70) to (-5, rock, 8)**, long axis east-west, both its porches on the north side facing the Sacred Way (an Erechtheion-family temple rearranged, section 3.3). | At (-10, 70) it is 0 % visible from the grid and hidden from the Sacred Way by the Rock's crown. At (-5, 8) its porches' fronts are 20.6 m from the road's centre line (14.1 m from the edge): the maidens are seen side-on for 6 s of every lap. |
| **P3** | **The theatre's stage building is a ruin no higher than 2.5 m** across its middle 36 m, with two taller fragments (columns and a beam, 6.5 m) only at its ends. LAYOUT has a 48 x 7 x 9 m stage at z 222-229. | A 9 m stage hides 85 % of the cavea from the grid (the chase camera sees only rows beyond r 50); 5 m still hides everything inside r 30; 2.5 m shows every row. The cavea and its crowd are the start's backdrop. |
| **P4** | **Temple of Helios: Sounion's plan at x1.5** (stylobate 20.2 x 46.7 m, 6 x 13 columns 9.15 m tall, 16 flutes), long axis on the Icarus lip's line (bearing -79.9 / 100.1), east front facing the lip. Platform r 30 still holds it (half-diagonal of the lowest step 27.8 m). | LAYOUT's 32 x 14 m with 9 m columns makes Doric columns 9 diameters tall: they read Ionic, not Sounion. Keeping the 9 m columns and scaling the plan with them keeps the true proportions (Sounion's columns are 6.1 diameters, unusually slender for Doric). On the lip's axis the glide sees the full east front end-on, its six columns and beam on the sun's path on the sea. |
| **P5** | **The "sun behind the temple" moment is recomposed.** From the glide the temple is *below* the horizon (stylobate -4 to -5°, column tops -2.2 to -3.5° from the lip and the glide line), and the sun at 0.7-5° is 3-8° above it, not behind the columns. What the glide really sees: the temple front silhouetted on the sun's glitter path on the sea, the sun just above. Ask the sky owner for the sun at **1.5-3.5° up, bearing -79 to -81, at the glide (about 70 s)**, and add a **"sun window" camera** (section 2.2) for the finish replay and photo mode, which frames the sun inside the temple's central bays. | `lm/sun.py`. The sun-window geometry works for sun elevations 0.5-4.5° and bearings within 1° of the axis. |
| **P6** | **Propylaia: no lintel over the road.** The central bay's beams lie fallen beside the road, so the passage is open to the sky; the two halves of the gate stand **10.5 m either side of the centre line (21 m between column faces)**, with the picture hall (north) and the Nike bastion (south) projecting forward to make the Propylaia's U-plan. LAYOUT has a 15 m wide, 11 m clear passage. | The road is 13 m wide: 15 m between columns puts them 1 m from the road's edge, inside the 4 m corridor clearance (and inside the 2.5 m an arch post needs beyond the wall line). With no lintel there is nothing over the road: no arch rules, no camera clipping, and the Parthenon appears in the gap as the car climbs through. |
| **P7** | **Kamara: 18.5 m opening, vault 24 m long, semi-elliptic, rise 9.5 m**, registered as a `setPieces` 'tunnel' at s 2210-2234. LAYOUT gives 16 m wide, 7.5 m clear. | Piers 9.25 m from the centre line stand 2.75 m beyond the wall line (rule: 2.5 m); the vault is 6.76 m high at the wall line (rule: 6.5 m), 8.3 m at 4.5 m off-centre, 9.5 m at the crown. |
| **P8** | **Solid fronts on the Balcony** (lead request): props have no collision, and the danger stretch s 2272-2412 has no wall on the sea side, so a car leaving the road there drives straight through the Church of the Balcony and its bell tower. Either keep a 30 m stone parapet in front of the church (split the `sideBarriers` 'none' stretch at s 2296-2326), or let `CityKit` declare a few box colliders for landmarks. | Integrity: a car passing through a church breaks the fantasy faster than any missing detail. |
| **P9** | **Kato Poli's waterfront gets a row of neoclassical house fronts** (ochre, rose, cream; tiled hipped roofs) between the stoa and the fishing quay, and one small Byzantine church with a tiled dome on a tall drum. | Flat white cubes alone read "any Cyclades village"; the harbour town of a big island reads Greek through its 19th-century fronts and its old brick-banded churches. Both are kit pieces (section 4). |

Everything else in LAYOUT's tables stands as written (centres, sizes and clearances).

---

## 2. Hero landmarks

### 2.1 The Parthenon (hero 1)

**Read.** Eight columns across a low triangular pediment; seventeen down each side; a three-step
base; a deep, even entablature with a triglyph rhythm; no roof, so the sky shows between the
columns; a gap in the south colonnade where six columns lie as drums. Proportions are everything:
the front is 30.9 m wide and 18.7 m to the pediment's apex; columns are 5.5 diameters tall.

**Placement.** Terrace centre (62, 60, 76) (P1), long axis east-west (`rotation.y = 0`; the real
building lies 8° off east-west, keep it square to the Rock so the Sacred Way runs parallel). Terrace:
an ashlar retaining wall (poros cell, 1.2 m courses) where the platform stands above the natural
summit, 2-7 m tall on the south and east, flush on the north. The west front faces the Propylaia
(-85, 50, -32), as on the real Acropolis.

**Recipe** (prototype: `parthenonSpec()` + `doricTemple()` in `lm/kit.ts`):

| Part | Primitive | Dimensions | Count |
|---|---|---|---|
| Crepidoma | 3 stacked boxes (lowest carries on 2 m into the ground as foundation) | each 0.51 m high, 0.7 m tread; top (stylobate) 30.9 x 69.5 m | 3 |
| Peristyle columns | fluted shaft (`flutedShaft`: 20 facets, concave-flute normals, 2 segments with entasis 1.2 %) + echinus (lathe, 2 rings) + abacus (box) | H 10.43 m incl. capital 0.87 m; lower D 1.905, upper 1.48; abacus 2.04 x 2.04 x 0.36 | 40 standing (west 8, east 8, north 15, south 9), 6 fallen |
| Axial spacing | | 4.30 m, **end bays contracted to 3.68 m on all four sides, corner columns 2 % thicker** (the real building's corner contraction, visible at game scale); corner column centres 1.0 m in from the stylobate's edge | |
| Entablature | per-bay boxes, only over bays whose two columns stand | architrave 1.35, frieze 1.35 (inset 2 %), cornice 0.6 overhanging 0.45 | 39 of 46 bays |
| Triglyphs | boxes proud of the frieze by 0.12 m, triglyph cell | 0.84 x 1.32 m, two per bay plus the corners | about 80 |
| Pediments | `pediment()`: tympanum prism set back 0.25 m + 2 raking-cornice slabs | width 31.8 m, rise 3.45 m (12.3°), depth 2.0 m | 2 (west and east) |
| Cella ruin | boxes: low wall courses (0.9-1.7 m, a few stretches 3.5 m), the west cross wall standing to 9.6 m with its 8.2 m doorway, two inner porches of 6 columns (west complete 9.6 m x D 1.65, east as stumps) | cella 21.7 x 59 m | |
| Fallen drums | short cylinders (20 sides), rolled south of the gap, 35 % carted away | r 0.74-0.95, 1.1 m long | about 14 |
| Restoration blocks | `marbleNew` cell on 8 % of drums and blocks | | |

**Materials.** Marble cells M1 (Pentelic, honey patina), M2 (weathered lower drums and risers), M3
(new restoration marble, the crisp white patches of the real anastylosis), M4 (ashlar, cella
walls), M7 (triglyph), M8 (paving, stylobate tops). Vertex tone per drum/course from a hash (warm
0.15-0.5 towards `#E2C9A2`), 8 % new-marble blocks, 8 % darker at the foot (soil splash). The
flute facets map to the flute cell (a horizontal light-dark-light gradient across each facet),
which doubles the concave-flute shading at no triangle cost.

**Light.** Its west front faces the Propylaia and the setting sun: at the sunset event the whole
west front and north flank glow gold while the south flank (towards the grid) is in raking light
that picks out every flute. At night it is floodlit (section 6): warm uplight, bright at the
column feet, falling to 35 % at the cornice, the cella interior dark so the colonnade reads as a
lit comb.

**LOD and cost** (measured):

| | Tris | Notes |
|---|---|---|
| LOD0 | 14,034 | 172 per column (20 flutes x 2 segments + capital); this is the version at < 180 m |
| LOD1 | 3,594 | octagonal shafts, no triglyphs or drums, same entablature and pediments; reads at 260 m (sheet, top right) |
| Shadow copy | LOD1 | on layer 7 |

High/Ultra add: the east pediment's two corner figure groups (3 low lumps each, about 60 tris),
metope panels in very low relief (one box per metope, 92 boxes, about 900 tris), and 6 more
scattered architrave blocks. Low uses LOD1 at all distances.

**IP.** An ancient monument (5th century BC), public domain. Do not model the modern restoration
cranes, scaffolds or the Acropolis Museum (a modern copyrighted building) anywhere in view.

### 2.2 The Temple of Helios (hero 2, the finish)

**Read.** Sounion's temple: a Doric front of six slender, shallow-fluted columns still carrying
its beam; behind it a broken colonnade on a three-step base; a lone corner column and a pair of
central columns with their lintel at the far end; the sea and the low sun through every gap.

**Placement.** Platform centre (-1960, 66, -258), r 30 (LAYOUT). **Long axis on bearing
-79.9 / 100.1** (P4): `rotation.y = atan2(-dirZ, dirX)` with `dir` the unit vector from the temple
to the Icarus lip (-1541, -333): +0.175 rad. East front towards the lip. A low peribolos wall
(rubble, 0.8-1.2 m) runs round the platform's rim with a 6 m gap on the road side, and five
cypresses (scenery) stand outside it (LAYOUT).

**Recipe** (prototype: `heliosSpec()`):

| Part | Dimensions |
|---|---|
| Crepidoma | 3 steps 0.42 m high, 0.6 m tread; stylobate 20.2 x 46.7 m |
| Columns | H 9.15 m (capital 0.76), lower D 1.5, upper 1.17, **16 flutes** (Sounion's own trait); axial spacing 3.74 m (fronts), 3.77 m (flanks) |
| Standing (16) | east front all 6 (its full beam over 5 bays); north flank the 4 nearest the east (positions 8-11 from the west) with their beam; south flank 3 (positions 9-11) with their beam; west front the north-west corner and the two central columns, the central bay's lintel still on them |
| The rest | stumps 0.4-2.4 m (one or two drums), drums rolled outwards |
| Entablature | architrave 1.05, frieze 1.05 with triglyphs, cornice 0.45 overhanging 0.35; no pediments (fallen) |
| Cella | low wall courses 0.8-1.1 m; the pronaos's two wall ends (antae) standing to 4.2 and 3.1 m behind the east front |

**Materials.** A slightly greyer, more crystalline marble (Sounion's local marble, `#E8DCC6`)
with almost no restoration blocks (4 %); the platform's paving cell; dry-grass ground (terrain).
At sunset its west-facing surfaces are lit pink-gold and its east front is backlit: the view from
the glide is a dark six-column silhouette with gold edges.

**The sun window** (P5). A cinematic and photo-mode camera that frames the low sun inside the
temple: place it on the line from the sun through the middle of the west front's central bay,
`cam = westBayCentre - sunHoriz * 107 m`, at height `westBayCentreY - 107 * tan(sunElev)` (about
1.5 m above the platform for a 3° sun), looking along the sun direction. The west bay spans -0.2°
to 4.7° from there and is 1.4° wide (the sun disc is 0.53°); the east front's central bay (2.45°
wide) frames it again in front. It works for sun elevations 0.5-4.5° and bearings within ±1° of the
axis. Suggested use: the finish-line replay cut and a photo-mode preset "Sun temple".

**LOD and cost:** LOD0 4,732 tris; LOD1 1,434. The cape site's mesh also carries the peribolos
(about 200 tris). The lighthouse stays the existing `lighthouse` prop.

**IP.** Ancient (5th century BC). "Temple of Helios" is an original in-game name. No sun-disc
emblem anywhere: specifically never the 16-ray "Vergina sun".

---

## 3. The Akropolis and the ancient town

### 3.1 Propylaia (the gateway the circuit drives through, s 672)

**Read.** A monumental marble stair; a gate of two Doric porches with a broken pediment whose
raking cornices climb towards the gap; a picture hall projecting forward on the north; the small
Ionic temple of Nike on its tall bastion projecting on the south. The road climbs the ramp through
the middle and the Parthenon appears in the gap.

**Placement.** Centre (-85, 50, -32), local x along the road's direction at s 672 (uphill),
built with the `PROPYLAIA_RAMP` levels: west half of each wing on the lower level, east half 1.8 m
higher. Inner column faces 10.5 m from the road's centre line (P6). Picture hall at local x -18 to
-4 north of the road; Nike bastion centred about (-22, +21) local. Check both with
`tools/place.ts`: each wing's nearest point must be ≥ 4 m from the corridor (the road edge is at
6.5 m, so ≥ 10.5 m from the centre line); nothing over the road.

**Recipe** (prototype: `propylaia()`, `pictureHall()`, `nikeBastion()`):

| Part | Dimensions |
|---|---|
| Great stair | 5 marble steps 0.2 m, 0.9 m treads, across each wing's front, stopping 1.5 m short of the corridor |
| Each gate half | front and back rows of 3 Doric columns (H 9.5, D 1.7, 20 flutes), 4.3 m apart; a hall with 2 Ionic columns (D 1.05) along the road side; side wall 1.3 m thick, 12.7 m high; flat coffered roof slab over the hall |
| Entablature | architrave and frieze 1.25 m each, cornice 0.55 |
| Broken pediment | `pedimentPart()`: the outer parts of one 45 m pediment (rise 5.6 m, 14°), each stopping 9.9 m from the centre line at 3.1 m high: the gap reads as a fallen middle |
| Fallen beams | 3 architrave blocks (5.5 x 1.25 x 1.8 m) lying tilted at the foot of each half, outside the corridor clearance |
| Picture hall | 14 x 10.6 m hall, porch of 3 Doric columns (H 6.6, D 1.15) between wall ends facing the road |
| Nike bastion | ashlar block 15 x 12 m, 7 m above the approach; on top a temple 5.6 x 4.2 m with 4 Ionic columns (H 4.05, D 0.53) at each end, two small pediments |

**Materials.** M1, M4 (walls, bastion in poros M5), paving.

**LOD and cost:** gate 3,812 / 1,164; picture hall 620 / 230; Nike 2,854 / 678 (LOD0 / LOD1). All
in the Akropolis site mesh.

**IP.** Ancient. The broken-pediment composition is this game's own.

### 3.2 The Akropolis walls

**Read.** A dark-gold band of ashlar along the top of the Rock's cliffs: from the grid and the town
it says "fortified sacred rock", not "hill with ruins".

**Recipe.** Wall segments 10 m long following the Rock's summit edge (the `ROCK` superellipse,
a 170, b 86, rot -0.06), 3 m thick, 4-12 m tall (tallest on the south above the theatre, where the
Parthenon's terrace meets it), poros cell with 1.2 m courses and a buttress strip every 30 m; a
crenellated top only on the medieval north-west stretch (3 alternating boxes per segment). Only the
south, west and east sides: the circuit runs on the north edge, which keeps a low parapet (the
road's own stone wall). Segments stay 4 m outside the corridor.

**Cost.** About 45 segments x 22 tris + buttresses: about 1,200 tris, LOD0 = LOD1. In the Akropolis
site mesh.

### 3.3 The maiden temple (after the Erechtheion)

**Read.** Six marble maidens carrying a flat roof on their heads; a tall Ionic porch beside them;
an Ionic front at the east end.

**Placement** (P2): (-5, rock, 8), long axis east-west, the Porch of the Maidens and the tall
north porch both on the north side, facing the Sacred Way 24 m away. The real building has the
maidens on its south side; facing them to the road is what makes the 6 s glimpse work.

**Recipe** (prototype: `maidenTemple()`): main block 23.5 x 11.6 x 8.2 m on a 0.9 m base; east porch
6 Ionic columns (H 6.6, D 0.69) with a pediment; tall porch 4 x 2 Ionic columns (H 7.6, D 0.82)
with its own pediment, on the lower ground (the base steps down 0.6 m); the maidens' porch: a 2.6 m
podium 5 x 3.8 m, six maidens (`maiden()`: a lathe body 1.75 m with robe flare, head, braid,
basket capital; 2.3 m with capital), 4 in front and 2 behind, under a 0.9 m flat roof. Low-pitched
marble roof over the main block.

**Materials.** M1; maidens in M3 (a whiter marble, they are copies in real life too).

**LOD and cost:** 7,746 / 2,210 (one maiden 468 / 180). In the Akropolis site mesh. Low drops it
(LAYOUT), saving 2.2k tris but no draw call.

**IP.** Ancient (421-406 BC). The rearranged plan is original.

### 3.4 The theatre

**Read.** A fan of pale stone seats cut into the hill, stairways like spokes, a walkway ring
halfway up, a round orchestra floor, a low stage ruin.

**Placement.** Orchestra (18, 19, 206); cavea on the terrain's cone (`THEATRE` in
`greece-region.ts`: orchR 12, caveaR 62, rake 0.43, spread 2.2 rad), opening south to the Theatre
Straight; the stage ruin at z 222-229 (P3).

**Recipe** (prototype: `theatre()`, `stageRuin()`):
- 22 tread bands (r 13.2 to 61.4, 2.1 m deep, rising 0.9 m each) built as riser + tread quads, 40
  segments over 126°; every 5th segment a stairway (the lighter stair cell). Each band carries the
  **seat cell, which draws three seat rows** (seat, its shadowed front lip, a foot strip), so the
  cavea reads as 66 rows from 22 bands. The front band is the row of marble thrones (0.35 m higher
  riser, throne-back cell).
- A diazoma (walkway, 2 m) at r 36.
- Orchestra: a disc of beaten earth (`#C9A77F`) ringed with marble (1.2 m).
- Stage ruin: foundations 48 x 7 x 1.4 m, a front course of blocks 0.8-2.1 m, 8 column stumps
  0.6-2.4 m, and at each end two Ionic columns 5.2 m with a beam: the only parts over 2.5 m, both
  outside the middle 36 m.

**Crowds.** The start crowd sits on the lower bands (LAYOUT's `{at: 52, side: 1, size: 3}`): the
treads are flat for the crowd system.

**LOD and cost:** cavea 3,344 / 720; stage ruin 1,802 / 714. In the theatre site mesh.

**IP.** A generic Greek theatre (after the theatres of Dionysus and Epidaurus), ancient.

### 3.5 The stoa

**Read.** A two-storey colonnade 140 m long: plain Doric columns below, Ionic above, a parapet
between them, shop doors in the back wall, a terracotta-tiled roof, stepping down the street in
three sections.

**Placement.** (-50, 16, 299), long axis east-west, x -120..20, floors 20 / 16 / 12.5 m (LAYOUT),
colonnade facing north to the Theatre Straight, 22 m from its centre line.

**Recipe** (prototype: `stoa()`): per section 46.5 x 18 m: back wall 11.2 m with 7 shop doors
(dark inset cell); 15 front columns per storey at 3.1 m (ground: Doric 5.3 m x 0.82, 12 facets;
upper: Ionic 4.3 m x 0.5); beam 1.1 m; floor slab; parapet 1.0 m between the upper columns;
cornice; gabled roof 2.6 m rise in terracotta (ridge cell darker); end walls.

**LOD and cost:** 5,526 / 1,386. In the theatre site mesh. Low drops the upper storey (LAYOUT).

**IP.** A generic Hellenistic stoa. Do not copy the 1950s reconstruction's specific details
(its interior, lettering, museum fittings).

### 3.6 The Lion Arches viaduct and the lions

**Read.** A stone viaduct of six round arches stepping down the Rock's north-east flank, its
spandrels in golden ashlar; at its head, two pairs of seated marble lions watch the Lion Leap.

**Placement.** Circuit s 978-1088 (110 m, descending 13 %, up to 13.4 m above the ground): a
`dressedSpans` entry (the city dresses the bridge, the game adds no pillars).

**Recipe.**
- 6 bays of about 17.5 m: piers 3.2 m along the road x 15 m (road 13 + 2 x 1 m), semicircular
  arches of 14.3 m span, **each springing line 2.3 m lower than the last** (13 % x 17.5 m) so the
  arches step down with the deck; where the ground comes within 3 m of an arch's crown, that bay is
  solid fill with a blind arch outline. Arch rings as 16-segment strips (soffit + 2 faces + an
  0.6 m projecting voussoir band); spandrels as quads up to the deck; a string course 0.4 m under
  the parapet. The parapet is the route's stone barrier.
- **Lions** (after the Naxian lions of Delos): seated upright on their haunches, lean and long-
  necked, mouths open. Recipe: plinth 2.6 x 1.1 x 1.4 m; body = a box 1.9 x 0.8 x 0.9 tilted 35°
  plus a chest cylinder; forelegs 2 boxes; head = a box 0.6 m with a jaw wedge; mane = a lathe
  collar; about 180 tris each. Two each side of the viaduct's head (s 955-975), plinths ≥ 6 m from
  the road edge and ≥ 8.6 m from the Lion Leap's glide line (check with `tools/place.ts`); all 4 m
  tall, so the 20 m landmark rule does not apply.

**Materials.** Ashlar cell M4 in a warmer `#C9A97E` for the viaduct; lions in the crystalline
Naxian marble cell (`#DCD6C8`).

**LOD and cost:** viaduct about 1,500 / 600 tris (LAYOUT allowed 1.5k); lions 720 / 160. In the
east site mesh.

**IP.** Ancient (lions 7th century BC); the viaduct is a generic masonry bridge.

### 3.7 The Agora dig (with the Dig Ramp)

**Read.** An active excavation: a pit of foundation walls in a grid, column drums laid out in rows,
plank walkways, white canvas shades, a sieve frame, wheelbarrows; the archaeologists' plank ramp
over the trench is the Dig Ramp.

**Placement.** (300, 31, 300), pit 60 x 40 m, floor 28 m; trench crossing the road under the Dig
Ramp (s 1968-1982); everything else 4 m from the corridor and nothing over 10 m within 20 m of the
ramp's flight (LAYOUT 4.2).

**Recipe.** Foundation walls: rubble boxes 0.5-1.5 m high on a 6 m grid (40 boxes); 24 column
drums in rows (cylinders, 12 sides); 3 column stumps; plank walkways (timber cell, 1.2 m wide,
on 0.3 m sleepers) linking the pit's edges; 4 canvas shades (4 posts + a 4 x 4 m sagging quad
pair); a perimeter fence of posts every 3 m with 2 rails (no alpha); a timber site hut 4 x 3 x 2.6
m; 2 wheelbarrows; a sieve frame on trestles. The Dig Ramp's own geometry is the framework's
`'planks'` ramp.

**LOD and cost:** about 3,000 / 700 tris. In the east site mesh. Low drops it (LAYOUT).

**IP.** Generic.

### 3.8 The Lykeion palaestra

**Read.** A square court of column stumps and low walls in a garden of olives and cypresses.

**Placement.** Inside the Lykeion garden (505, 39, 135), ≥ 24 m from the corridor.

**Recipe.** A 40 x 40 m peristyle: 44 stumps (LOD1 Doric shafts 0.3-1.8 m), 3 standing columns
(5.5 m) at one corner with a short beam, low rubble walls marking rooms on two sides, a 0.4 m
marble sill marking a running track's start line beside it. Olives and two cypress rows are
scenery (LAYOUT).

**LOD and cost:** about 1,400 / 500 tris. In the east site mesh.

---

## 4. The villages

### 4.1 Houses (Kato Poli and Asprochori)

**Read.** Lime-washed cubes with soft edges, stacked up slopes, flat roofs with parapets, a roof
room and a pergola here and there, barrel-vaulted roofs, small deep-set blue doors and shutters,
outside stairs, chimney pots; in the harbour town, a row of neoclassical fronts.

**Kinds** (prototype: `house()`; all 4-6 m footprints scale ±25 % per instance):

| Kind | Recipe | LOD0 / LOD1 tris | Where |
|---|---|---|---|
| `house_cube` | box (walls carry on 1.5 m below the ground line as a skirt for slopes), parapet rim 0.4 m 0.08 m wider, door 1.1 x 2.1 m + one window (atlas cells on thin boxes), chimney (45 %) | 42 / 22 | both |
| `house_stack` | cube + a roof room 45-70 % of the plan pushed to a corner, a pergola (4 posts, slatted top as one box) on the free roof (60 %), an outside stair of 6 boxes (40 %) | 84 / 32 | both |
| `house_vault` | cube + a half-cylinder barrel roof (10 segments, flattened to 0.55) along its depth | 82 / 46 | both; **cave houses** are `house_vault` instances sunk into the cliff so only the vaulted front shows |
| `house_neo` | 2-3 storey box, ochre / rose / cream stucco, white cornice band, 4-sided hipped tile roof (cone with 4 sides), tall green shutters in rows | 50 / 30 | Kato Poli waterfront row (P9) and the streets behind it |

**Variety without draw calls.** Per-instance colour (whitewash and three off-whites; three stucco
colours on `house_neo`), non-uniform scale (±25 %, height ±20 %), yaw, and an instanced `aVariant`
attribute (0-3) that shifts the door/shutter UVs to blue (70 %), green, oxblood or open-dark;
`aLit` per instance for night windows (35 % lit).

**Placement.** Kato Poli: about 350 houses (6-14 m, LAYOUT), streets on the terrain's town grid,
none on the Rock, `house_stack` capped at 2 storeys (8 m) within 20 m of ramp flights and along the
17 m street under the Lion Leap (LAYOUT 4.2). Asprochori: about 220 (3-8 m), terraced in rows
parallel to the rim, the caldera-side strip 15-35 m deep stepping down the cliff, cave houses in the
cliff face. All ≥ 12 m from the road edge in town (LAYOUT), ≥ 4 m elsewhere; doors face downhill or
onto a street. Houses touching side by side share a wall (offset by the parapet so tops read as one
roof terrace).

**Draw calls.** One `InstancedMesh` per kind per district (8 in all). A district within 450 m of
the camera (its bounding box) draws its 4 kinds (LOD0 on Medium and up, LOD1 on Low) plus 4 shadow
copies (LOD1 geometry); a district farther away hides them and shows its houses as 10-tri boxes
inside its site mesh's LOD1 (section 9). So 4 draw calls in most views, 8 on the Skala where both
districts are within 450 m. **Triangles:** Kato Poli at LOD0 about 23k (350 x 65 average),
Asprochori at LOD0 about 15k; as far boxes 3.5k and 2.2k.

**IP.** Vernacular Cycladic and neoclassical building types. No real house, hotel or church copied;
no painted names, numbers or signs.

### 4.2 Churches, chapels and belfries

| Piece | Recipe | Tris (LOD0 / LOD1) |
|---|---|---|
| **Church of the Balcony** (dome (-1180, 111, -312)) | cross-in-square: core 16 x 12 x 8.5 m, cross arms 8 x 15.5 and 19.5 x 6 m with flattened barrel vaults, a 9 m square base for the dome, **dome r 5 on a 2.2 m drum (blue dome cell, 18 x 7 segments)**, a small cross; a bell gable over the west door (a pierced wall 4.2 x 4 m with two bronze bells); a blue door | 542 / 230 |
| **Balcony bell tower** ((-1240, 111, -306), 4 x 4 x 14 m) | three whitewashed stages: shaft 4 x 6 m, open belfry (4 corner piers, one bell), a 2.8 m top stage, a little blue cupola r 1.25 | 434 / 194 |
| **Asprochori's other two churches** | the Balcony church at 0.7 scale, one with a terracotta dome instead of blue | 2 x 542 / 230 |
| **Chapels** (Skala x 2, 8 x 6 m; cove chapel 7 x 5 m) | barrel-vaulted nave, blue dome r 1.8 on a 0.8 m drum near the east end, a one-bell gable at the west, blue door | 392 / 176 each |
| **Kato Poli church** (P9, optional) | Byzantine cross-in-square 12 x 10 m in cloisonné masonry (cell: stone blocks framed by brick lines), terracotta-tiled dome on a tall octagonal drum (3 m, arched windows as dark insets) | about 500 / 200 |

All in their district's site mesh (rim site, town site). **Placement:** LAYOUT's centres; doors face
the road or the village street; domes ≥ 15 m clear of the corridor where LAYOUT gives it.

**IP.** Generic Orthodox churches. A plain Latin-style iron cross on top (or none), no icons,
lettering or real-church replicas (in particular not a copy of the famous three-dome view at Oia).

### 4.3 Windmills (Mill Ridge)

**Read.** A row of five round white towers with conical timber caps and eight triangular canvas
sails on spars, a bowsprit pole with rope stays to each spar tip.

**Placement.** LAYOUT's five spots at z -540, ground 76.5-79; sails facing the bay (south). 20-36 m
from the road edge.

**Recipe** (prototype: `millTower()`, `millWheel()`): tower: open cylinder r 3.1 → 2.9 m, 9.5 m (16
sides; bottom 1.5 m a greyer base), conical cap r 3.3, 3.4 m tall (timber cell), door and one small
window. Wheel: hub, bowsprit 3.6 m, **8 spars 6.2 m, a triangular sail on each (both faces)**,
rope stays (thin boxes) from the bowsprit's tip to every spar tip. The existing `windmill` prop has
6 sails: either a new kind `mill_gr` or a sails parameter on the existing one.

**Animation.** The wheels turn at 0.25-0.4 rev/s with a per-mill phase (5 instance matrices
updated per frame). Low: still.

**Cost.** Towers in the rim site mesh (68 / 24 tris each). Wheels: one `InstancedMesh` of 5 (264 /
168 tris each): 1 draw (+1 shadow).

### 4.4 The kamara (Asprochori, s 2222)

**Read.** A whitewashed house bridging the street on a deep vault, a blue-domed roof room and a
terrace parapet on top.

**Placement.** (-1101, 110, -348), vault along the road, opening 18.5 m, 24 m long (P7); `setPieces`
'tunnel' s 2210-2234 so the camera treats it as one.

**Recipe** (prototype: `kamara()`): two piers 3.4 m thick; the vault as a 20-segment semi-ellipse
(soffit facing the vault's axis, two spandrel faces, all wound by their normals) up to 10.7 m; a
roof slab; a room on top (0.6 x span, 0.7 x length, 3.4 m) with a small blue dome and three blue
windows; terrace parapets 0.9 m. Inside the vault the walls are the shaded whitewash cell (it
darkens to blue-grey at the crown).

**Cost.** 534 / 110 tris. In the rim site mesh. Low: a plain arch (the piers and the vault only,
110 tris) as LAYOUT.

### 4.5 Cycladic details (High and Ultra only, in the district site meshes)

Bougainvillea spills (3 magenta lumps on a wall top, 24 tris), whitewashed pots with geraniums,
blue-painted railings on roof terraces, white-outlined paving (a ground decal strip along the
village street: grey flags with white joints, the cell P1), a few blue-painted benches at the
Balcony. About 2-3k tris per district.

---

## 5. The harbour and its props

| Piece | Recipe | Cost | Where |
|---|---|---|---|
| **Kaiki** (caique) | `kaiki()`: a double-ended hull (8-point plan 8.8 x 2.5 m extruded 1.4 m, beam pinched 50 % at the keel, sheer rising to both ends), three colour bands (antifouling `#7A2B23`, a band colour, white topsides), a 1.6 x 1.7 m wheelhouse, a raked stem post, a short mast | 98 / 50 | 12 at the fishing quay, 6 at the old port (LAYOUT's 18); band colours blue, yellow, red, green; bobbing as the existing `fishing_boat` (reskin it or add `kaiki`) |
| Quay | the town's stone quay edge is terrain/road dressing; bollards (cylinder + cap, 14 tris) every 8 m; net heaps (orange and yellow lumps, 20 tris) | 1 instanced kind | fishing quay x -340..-300, old port (-560, 4, -190) |
| Taverna tables | existing `cafe_table` recoloured: blue-painted chairs, white or blue-check cloth | existing | waterfront s 370-566 left, old port |
| Awnings | canvas quad pairs on timber posts (white, faded blue) | merged | taverna fronts |
| Fish market | existing `market_stall`, shaded in white canvas | existing | under the Fish-market ring (-322, 7, -41); nothing above 2 m under the flight |
| Lamp posts | black cast iron, a single globe; `lampZones` along the waterfront and through Asprochori's street | existing lamp system | night only |

**IP.** No boat names, numbers or ferry-company liveries. Painted eyes on bows are a traditional
folk motif and may be used on a few boats; nothing else painted.

---

## 6. Shared atlas and materials

**One material for all architecture.** Every site mesh and every house kind uses one
`MeshStandardMaterial` (roughness 0.85, metalness 0) with one **1024² canvas atlas** drawn at load
(16 x 16 cells of 64 px, 4 px gutters, content 56 px; `mapUV` per triangle as in `roadEnd.ts`),
plus its emissive twin and the `onBeforeCompile` night hook. One program, one texture bind: the
draw calls below are geometry only. No downloaded images.

| Cell | Hex (base → accent) | Drawn as | Used on |
|---|---|---|---|
| M1 marble, Pentelic | `#E9DCC4` → `#D8BE94` | fine vertical honey streaks, faint grain | columns, entablature, pediments |
| M2 marble, weathered | `#B8A888` → `#8E8470` | grey-ochre lichen specks, dark at the foot | crepidoma risers, lower drums |
| M3 marble, new | `#F1EBDF` | clean, sharp | restoration blocks, maidens |
| M4 ashlar | `#D9C7A4` | 1.2 x 0.55 m block joints, each block ±6 % tone | cella walls, bastion, terrace and Akropolis walls |
| M5 poros | `#C9B28C` | pitted, coarse | foundations, stage ruin |
| M6 flute | M1 | horizontal light-dark-light across the facet (0.86-1.0-0.86) | every fluted facet |
| M7 triglyph | `#D3C2A3`, grooves `#8C7D63` | two vertical grooves | triglyphs |
| M8 paving | `#DDD0B6` | large slabs, grass in a few joints | stylobates, terraces, orchestra rim |
| M9 seats | `#D9CCB3`, shadow `#8D7F69` | three seat rows per cell | theatre treads |
| M10 Naxian marble | `#DCD6C8` | crystalline sparkle specks | lions |
| S1 rubble / dry stone | `#9B8E7C` | irregular stones | peribolos, dig walls, field walls |
| W1 whitewash | `#F4F1EA` | soft lime mottling, edges 3 % darker | houses, churches, mills |
| W2 whitewash shade | `#E6E1D6` → `#C9D3DD` at the top | for vault soffits and deep reveals | kamara vault, porches |
| P1 village paving | `#8E8E8A` + `#F4F1EA` joints | grey flags, white outlined joints | streets, stairs (High) |
| D1 door blue | `#1F5FA8`, frame `#173F78` | vertical planks | doors |
| D2 shutters blue | `#2A5D9C` | louvres | windows (closed) |
| D3 / D4 green, oxblood | `#3F7D5A`, `#8A3B2E` | as D1/D2 | 30 % of houses |
| G1 window dark | `#2B3A4A` | | open windows, shop doors |
| R1 dome blue | `#1F5FA8` → `#2B6CB8` | faint radial ribs, a highlight band | domes, cupolas |
| R2 terracotta tiles | `#B75B3A`, rows `#8E4630` | tile rows | stoa roof, `house_neo`, Kato Poli church dome |
| N1-N3 stucco | `#D9A560`, `#D8A0A0`, `#E3C3A3` | white cornice and pilaster strips | `house_neo` |
| C1 cloisonné | `#C9A27A` blocks in `#9A4B32` brick frames | | Kato Poli church |
| T1 timber | `#6B4A30` | grain | pergolas, planks, mill caps, boats' posts |
| K1 canvas | `#F3EEE2` | weave | sails, shades, awnings |
| B1 bronze | `#A07A3A` | | bells |
| I1 iron | `#2B2D31` | | crosses, railings |
| H1-H4 hull bands | `#1F5FA8`, `#D0A032`, `#B23A2E`, `#3F7D5A`; antifouling `#7A2B23` | | kaikia |
| F1 bougainvillea | `#B8327A` | blossom specks on green | High details |
| E1-E3 emissive | window `#FFC27A`, lamp `#FFE2A8`, floodlight `#FFD9A0` | | night |

**Night** (the framework's `uLights`):
- Windows: emissive window cell × `uLights` × per-vertex/instance `aLit` (35 % of windows).
- **Floodlit marble**: marble cells get `emissive = albedo × 0.45 × uLights × aGlow`, where the
  baked per-vertex `aGlow` is 1.0 at a column's foot falling to 0.35 at the cornice, 0.15 inside the
  cella, 0 on the far side of walls: the Parthenon, the Propylaia and the Temple of Helios read as
  lit combs on a dark rock, as the real Acropolis does at night.
- Domes and whitewash take a faint 0.05 moonlight lift so the village stays legible.

---

## 7. Gates, gantries, ramps, barriers and road ends (CityKit)

| Kit slot | Helionisos dress |
|---|---|
| `gantry.colours` | marble white `#EDE6D8`, Aegean blue `#1F5FA8`, gold `#D2A24C` |
| `gate.dress` (wing gates: the Icarus Leap and the Lion Leap) | a Doric portal: two fluted columns (16 facets) on plinths, an architrave and frieze, a low pediment holding a **plain gold disc** (Helios); built to the framework's arch rules (posts ≥ 2.5 m beyond the wall line, ≥ 8.6 m from the glide line, lintel underside ≥ 6.5 m above the road). About 900 tris, merged into the gate's own mesh. |
| Ramps | Quay Steps and Stair Jump `'stone'`: marble steps with whitewashed nosings (Cycladic stair); Dig Ramp `'planks'` (framework) |
| Barriers | the existing `'stone'` (limestone `0xd8c8ad`, block shader) fits everywhere; optional whitewash tint `#EDE8DD` through Asprochori if a tinted barrier kind appears |
| `roadEnd` | a whitewashed wall 1.1 m high, a blue-painted timber bar across the road on two white posts, a pair of terracotta pots: one merged mesh, one atlas material (as `roadEnd.ts`) |
| `lampZones` | waterfront s 370-566, the old port, Asprochori s 2100-2420 |

---

## 8. Detail levels per quality

| Item | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Akropolis site | LOD1 always; no maiden temple | LOD0 < 180 m | LOD0 < 270 m, + metopes, pediment figures, extra blocks | LOD0 < 360 m |
| Theatre site | LOD1; stoa without its upper storey | LOD0 < 160 m | < 240 m | < 320 m |
| East site (viaduct, lions, dig, palaestra) | LOD1; no dig | LOD0 < 140 m | < 210 m | < 280 m |
| Cape site | LOD1 | LOD0 < 220 m | < 330 m | < 440 m |
| Rim and town sites (churches, chapels, towers, kamara) | LOD1; no chapels; kamara as a plain arch | LOD0 < 160 m | < 240 m, + Cycladic details | < 320 m |
| Houses | LOD1 kinds; half the houses (every second house more than 40 m from a corridor); no shadows | LOD0 for the near district | + roof furniture (pergolas on 80 %) | as High |
| Windmill wheels | still | turning | turning, + stays | as High |
| Shadow copies | none | LOD1 copies within 60 m | LOD1 within the High distance | LOD0 copies |
| Night floodlights | windows only | windows + floodlit marble | as Medium | as Medium |

LOD switches use 10 % hysteresis and change a whole site at once (one mesh visible at a time).

---

## 9. Draw calls and triangles

**Merging plan.** Static architecture is merged per **site** (one mesh per LOD, one material):

| Site | Contents | LOD0 / LOD1 tris (measured or summed) |
|---|---|---|
| Akropolis | Parthenon, Propylaia, picture hall, Nike bastion, maiden temple, Akropolis walls, terrace walls | 30.3k / 9.1k |
| Theatre | cavea, orchestra, stage ruin, stoa | 10.7k / 2.8k |
| East | Lion Arches, lions, Agora dig, palaestra | 6.6k / 2.0k |
| Cape | Temple of Helios, peribolos | 4.9k / 1.6k |
| Rim | Asprochori's 3 churches, bell tower, kamara, cove chapel, Skala chapels, 5 mill towers; its LOD1 also carries **all 220 houses as 10-tri boxes** (the village seen from across the bay) | 4.1k / 3.8k |
| Town | Kato Poli church, quay bollards, awnings, net heaps; LOD1 carries Kato Poli's houses as boxes (seen from the rim and the cape) | 2.0k / 4.2k |

Each site's frustum culling is by its bounding sphere; sites are compact, except the rim (460 m)
and the town (760 m), whose sight is cheap either way.

**Worst views, Medium** (city architecture only; terrain, roads, vegetation and cars as LAYOUT):

| View | Draws (+ shadow) | Tris |
|---|---|---|
| Sprint grid looking north at the Rock | Akropolis LOD1, theatre LOD0, east LOD1, cape LOD1, rim LOD1, town LOD0; houses 4 (Kato Poli LOD0); boats 1; mill wheels 1 → **11 (+5)** | 9.1 + 10.7 + 2.0 + 1.6 + 3.8 + 2.0 + 23 + 1.8 + 0.8 ≈ **55k** |
| Circuit, the Sacred Way past the Parthenon | Akropolis LOD0, theatre LOD1, east LOD0, town LOD0, houses 4 → **8 (+3)** | 30.3 + 2.8 + 6.6 + 2.0 + 23 ≈ **65k** |
| Rim road in Asprochori | rim LOD0, houses 4 (Asprochori LOD0, about 15k), Kato Poli far in the town LOD1, Akropolis LOD1, cape LOD1, mill wheels 1 → **9 (+5)** | 4.1 + 15 + 4.2 + 9.1 + 1.6 + 1.3 ≈ **35k** |
| Finish at the cape | cape LOD0, rim LOD1, lighthouse (existing) → **3 (+1)** | ≈ 9k |

So the city's architecture costs **about 8-11 draw calls plus 3-5 shadow copies and 35-65k
triangles**, against LAYOUT's allowance of about 31 draws and 72k for the same items. Building
geometry and the atlas at load: under 60 ms on a laptop (70k triangles of `BufferGeometry` and a
1024² canvas); GPU memory about 9 MB (non-indexed, position + normal + uv + 2 bytes of `aLit`/
`aGlow`). Download size: zero (all procedural).

---

## 10. Placement rules (check-world)

Every item is checked with LAYOUT's `tools/place.ts` against the framework rules:
- **Corridor**: nothing within 4 m of a corridor except the gate dress and ramps; the Propylaia's
  wings 10.5 m from the centre line (P6), the Balcony church 14.3 m and its tower 15.4 m (LAYOUT),
  chapels ≥ 14.9 m, mills ≥ 19 m, the maiden temple's porches 14.1 m (P2).
- **Glide lines**: nothing within 4.6 + 4 m; landmarks over 10 m tall keep 20 m from glide lines and
  ramp flights (the Parthenon, Propylaia and maiden temple are 157-275 m from the Lion Leap's lip;
  the Temple of Helios 212 m from the Icarus Leap's landing); under the Lion Leap only the 17 m street
  with 2-storey houses (LAYOUT 4.2); under the Icarus Leap only rim paving.
- **Ramp flights**: nothing over 10 m within 20 m (houses there are `house_cube` or 2-storey
  `house_stack` only; no domes or belfries).
- **Over the road**: only the kamara (P7) and the gate dress. The Propylaia has no lintel (P6).
- **Rings**: Fish-market ring (-322, 12, -41) and Agora ring (262, 33, 270): nothing above 2 m
  within 6 m of the ring's centre below it (awnings and stalls only).
- **Crowds**: the theatre's lower bands are flat treads; the temple steps' crowd stands on the
  bottom step's tread (0.6 m deep: use the platform paving in front of it instead).

---

## 11. IP safety (summary)

- Real places and ancient monuments are fine: the Parthenon, the Propylaia, the Erechtheion's
  maidens, the Nike temple, Sounion, the Delos lions, a Greek theatre, a stoa are all 7th-2nd
  century BC. The island, the towns, the routes, "Temple of Helios", "maiden temple", "picture hall",
  "Lion Arches" are original names.
- Never: the Acropolis Museum or any modern landmark architecture (stadium roofs, hotels, the Oia
  three-dome postcard church as a replica), the Olympic rings or flame, the Vergina sun, flags,
  Medusa-head medallions (a fashion brand's logo), lettering or signs of any kind, boat names or
  numbers, ferry liveries, real shop or taverna names, brand colours on awnings or umbrellas.
- The meander (Greek key) border is an ancient motif and may decorate the gate dress or the stoa's
  cornice, never as a stand-alone logo-like badge.
- Nothing is copied from another game: all geometry is generated by the recipes above.

---

## 12. Test views for the builder (screenshots on every change)

1. Grid, sprint slot 1, chase camera: the Parthenon's front and south flank above the theatre,
   crowd in the lower bands, the stoa on the left.
2. Circuit s 640 approaching the Propylaia: the stair, the broken pediment, the Parthenon in the
   gap.
3. Circuit s 820 on the Sacred Way: the maidens' porch on the left, the Parthenon on the right.
4. Circuit s 1088 at the viaduct's foot looking back: the arches stepping up, the lions.
5. Sprint s 2222: through the kamara.
6. Sprint s 2300, the Balcony: church, belfry, the bay beyond.
7. The Icarus Leap's apex: the temple's front on the sun's glitter path, the lighthouse to its
   right.
8. Photo mode "Sun temple" (the sun window): the sun inside the west central bay.
9. Night variant of 1 and 7: floodlit marble, lit windows.

Prototype views 1-9 of `landmarks-sheet.png` (Parthenon near and far, Temple of Helios against the
sun, the Propylaia approach, the maiden temple, an Asprochori cluster, the theatre with the low
stage, the kamara) are the reference silhouettes.
