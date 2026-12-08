# Venice: atmosphere and nature

This is the atmosphere and nature design for Venice in Driftwing GP. Read `LAYOUT.md` first: every place, coordinate, name and route position (`s`) here comes from it. The few new positions (the fixed cypress groups, the firework barges) are proposals, checked against LAYOUT's land and water (section 13).

- Colours are sRGB hex. Convert them with `new THREE.Color(hex)`, as `tod.ts` and `terrainMesh.ts` already do.
- Distances are in metres and hours are game hours. Compass bearings put north at 0° and east at 90°.
- Every number was either measured with the scratch scripts in `atmo/` (section 13) or copied from the game's code on `main` (commit `b5a4449`). Nothing in the repo was changed.

## 0. What I assumed

**The framework.** This design follows `scratchpad/japan/DESIGN.md`, section 1. Venice's data goes in `src/cities/venice/`:
- `sky.ts`: `CitySky`, with key tints, `lamp` and `alpenglow`.
- `land.ts`: `biome`, `trees` and `paint`.
- `kit.ts`: `SceneryKit`, with kinds, radii, bands, ground styles and `pick`.
- `index.ts`: `water`, `backdrop` and `audio`.
- The routes' `lampZones`.
- `art.ts`: the art extras (section 12.2).

The engine underneath is `main`'s:
- `tod.ts` (its keys and `evaluate()`), `sky.ts` and the shared height fog in `shaderChunks.ts`;
- `water.ts`;
- `scenery.ts` and `sceneryLayout.ts`: instanced kinds in 160 m near cells and 400 m far cells, with two LODs;
- `post.ts` and `audio.ts`.

Anything Venice needs from the engine beyond the framework is in section 12.3, each item with a fallback. Where an ask is the same as one in Madrid's ATMOSPHERE.md, it keeps Madrid's tag.

**The season is early September.**
- The lagoon is warm, and the salt marsh (barene) is turning red as the glasswort colours.
- Swallows gather over the water at golden hour before they migrate.
- Plane trees are still green, with the first yellow leaves. The Virginia creeper on garden walls is starting to turn red.
- Dawn mist (caligo) sits on the lagoon.
- Fixing one season keeps the details consistent. There are no autumn leaves, no snow (see 7.6 for after the jam) and no full acqua alta flood; the September equinox tides give a minor one (7.3).

**Wind.**

| When | From | Speed | Effect |
|---|---|---|---|
| Daytime sea breeze | south-east (135°) | 3–5 m/s | rippled Bacino |
| Evening | south-east, dying away | under 1 m/s | glassy lagoon, so sunsets mirror the sky |
| Bora (event F) | east-north-east (60°) | 10–15 m/s, gusting | whitecaps, crisp air, the Alps visible |
| Sirocco (event H) | south-east (140°) | 6–8 m/s, warm and humid | high water |

Wind sets the tree sway, the laundry, flags, the drift of the mist and smoke, and the bird headings.

**The look in one line:** a pale cerulean sky over a milky green lagoon, ochre, rose and white stone, gold light raking along the waterfront at sunset over pink water, violet dusks, and gold lamps doubled in black canals at night.

## 1. The signatures

| Signature | Where and when | Section |
|---|---|---|
| **The glide into pink water**: the sun behind the car, the Molo and the Palazzo del Doge lit gold, the Bacino ahead mirroring the rose `away` sky | sunset event A, every lap | 5, 6 |
| **The sun on the spire**: the rising sun sits right on top of the Campanile d'Oro, seen from the causeway at s 800 | dawn sprint D | 5.2, 7.1 |
| **Campanili rising out of the mist**: the houses hidden, the towers above the mist bank | dawn sprint D | 5.4, 7.1 |
| **A rainbow over the Campanile d'Oro**, seen from the glide on lap 3 | storm event E | 7.2 |
| Glassy canals mirroring the sky between the palazzi | calm events | 4 |
| Gold lamp streaks wobbling on black water | dusk G and night N | 9.3 |
| The moon ahead over the Ponte Grande; fireworks over the Bacino with the moon over the Lido | G; N | 5.2, 8.5 |
| Pigeons bursting up from the Piazza as the cars arrive | every event by day | 8.1 |
| Russet salt marsh beside the causeway | sprints | 3 |
| Acqua alta: water welling up between the Piazza's stones, raised walkways | drift event H | 7.3 |
| Bells tolling the hour from the Campanile d'Oro | whenever the race clock crosses one | 10 |

## 2. Ground and terrain

### 2.1 Palette

| Material | Colour | Notes |
|---|---|---|
| Trachyte paving (masegni), field | `#6f6b66` | streets, fondamente, campi |
| Trachyte, alternate block | `#5e5b57` | mixed by noise (`mix` 0.4) |
| Trachyte, worn polish | `#86817a` | highlights where people walk |
| Istrian stone (quay rims, steps, stripes) | `#e7e0d0`, shade `#cfc6b2` | LAYOUT's stone barrier and its cap (4.5) |
| Venetian brick | `#9b4b33`, with `#a85d43` and `#7a3e2c` | rio walls, campanili, the causeway arcades |
| Mortar | `#c9b8a0` | |
| Quay tide zone, wet stone | `#3e3a30` | 0–0.9 m above the water (2.3) |
| Algae | `#3c5a30` to `#5a7034` | the tide zone, brighter where sunlit |
| Salt bloom line | `#d9d4c4` | 1.0 m above the water |
| Canal bed (seen through the water) | `#1e2a24` | deep green-black silt |
| Lagoon bed | `#3c4a3a` | shallow, milky green |
| Garden lawn | `#5f7a3c`, alternate `#6f8a44` | watered |
| Gravel paths | `#c4b593` | villa and gardens |
| Mainland grass, early September | `#7d8648`, alternate `#8f8a52` (stubble) | |
| Maize patches | `#6e7d3a` | |
| Mainland verge and dirt | `#8a7a5e` | |
| Salt-marsh mud | `#5e5a42` | under the barene |

### 2.2 Biomes, ground styles and `paint`

LAYOUT's `biome()` list, with three changes proposed in 12.1:
- `lagoon` for water outside the canals, alongside `canal`;
- `park` for the villa grounds;
- `garden` boxes for the Giudecca's back gardens, the Giardini di Castello and Sant'Elena.

`SceneryKit.ground` (framework `GroundStyle`):

```ts
ground: {
  fabric:   { base: '#6f6b66', alt: '#5e5b57', mix: 0.4,  veg: 0,    rock: '#9b4b33' },
  quay:     { base: '#77726b', alt: '#6a6660', mix: 0.3,  veg: 0,    rock: '#e7e0d0' },
  campo:    { base: '#706c66', alt: '#625e58', mix: 0.35, veg: 0.05, rock: '#9b4b33' }, // moss in the joints
  garden:   { base: '#5f7a3c', alt: '#6f8a44', mix: 0.5,  veg: 1,    rock: '#9b4b33' },
  park:     { base: '#6c8040', alt: '#7d8648', mix: 0.4,  veg: 0.9,  rock: '#b9b2a5' },
  mainland: { base: '#7d8648', alt: '#8f8a52', mix: 0.6,  veg: 0.8,  rock: '#8a7a5e' },
  lido:     { base: '#7a8450', alt: '#d8c8a2', mix: 0.25, veg: 0.7,  rock: '#b9b2a5' },
  islet:    { base: '#6a7a42', alt: '#7d7a4c', mix: 0.5,  veg: 0.8,  rock: '#9b4b33' },
  canal:    { base: '#1e2a24', alt: '#26332a', mix: 0.3,  veg: 0,    rock: '#1e2a24' }, // under water
  lagoon:   { base: '#3c4a3a', alt: '#4a5540', mix: 0.5,  veg: 0,    rock: '#3c4a3a' },
},
```

**How these are used.**
- `rock` is the colour of the bank slope that the fine mesh makes inside one cell at every water edge. The quay-wall mesh hides most of it.
- `canal` and `lagoon` are the bed colours the water's 28% transparency shows near the camera (`water.ts` opacity runs from 0.72 at 10 m to 0.97 at 220 m). If the framework keeps the terrain's `PAL.shallow` and `PAL.deep` instead, use shallow `#3c4a3a` and deep `#1e2a24`.

**`paint(x, z, h, ny, out)`** extends LAYOUT's (3.1: the Istrian band beside water, trachyte for campi):
1. Land within 1.2 m of water: Istrian `#e7e0d0`, LAYOUT's band. These are the quay rims.
2. `fabric`, `quay` and `campo`, not only campi: trachyte with a block hash, so the engine's dirt verge never shows. Paint returns `true` and the colour is `mix('#6f6b66', '#5e5b57', hash(floor(x / 2.7), floor(z / 1.8)))`. That gives large blocks of tone; the vertices are too far apart for real joints (12.3 `paving`).
3. The villa's gravel: `#c4b593` within 4 m of its avenue axis (x −2600).

**The Piazza's stripes.** These are Istrian bands 0.5 m wide, in an original pattern:
- lines every 12 m along x and every 9 m along z, between x −190…0 and z −106…−34;
- a row of lozenges, 6 × 4.5 m, down the middle at z −70.

`paint` can't resolve 0.5 m, so they are one decal mesh: quads 0.012 m above the paving with `polygonOffset`, about 220 triangles in the Istrian stone material. Merge it into the landmark stone mesh, so it adds no draw call.

### 2.3 The quay wall (for `quays.ts`, LAYOUT 3.6 item 3)

The quay-wall material is one atlas cell, 2 m tall by 4 m wide, drawn on a canvas at 128 × 256 px. From the top:

| Band | Height above the water (m) | Colour |
|---|---|---|
| Istrian coping | 2.0–1.55 | `#e7e0d0`, with dark joint lines `#b8ae98` every 1.1 m |
| Brick | 1.55–1.0 | `#8e4a34` with `#a85d43` and `#7a3e2c` bricks |
| Salt bloom | 1.0–0.92 | `#d9d4c4`, ragged |
| Tide zone | 0.92–0 | `#3e3a30` blended with algae `#3c5a30` to `#5a7034` (noise, 60%) |
| Below the water | 0 to −0.6 | `#1f2a22` |

- Add two more cells in the same atlas: a weathered oak cell (`#6b4a2e`, with `#8a6a48` grain and a grey-silver top `#9a968c`) and a boat-paint cell (section 3.4).
- The quay furniture then shares the quay mesh and material.
- Iron mooring rings are dots `#3a3430` on the coping every 6 m.

### 2.4 The road surface

The engine's asphalt is hard-coded. Venice's roads are stone streets, so ask for Madrid's `road` tint with `#5d5a55` (a warm trachyte grey), and for the new `paving` joint pattern (12.3) on all routes except the causeway and the mainland quay.

**Fallback:** the shared asphalt. It still reads, because the Istrian walls and the white rims frame it.

## 3. Vegetation and scatter

### 3.1 The kinds

Venice is stone and water, so its greenery is rare and precious: courtyard gardens, a few campo trees, the Giardini, the villa and the islands. That keeps the scatter cheap.

**Changes to LAYOUT's kit (proposed in 12.1):**
- `mooring` leaves the `SceneryKit` and becomes **quay furniture**, merged into the quay mesh (3.4). As a scenery kind it cost 9.4 visible meshes on average on Medium on the circuit, measured. It is the largest item, because moorings line every rio in many 160 m cells.
- `barena` is placed only in the far band, 150 m or more from the road. The causeway runs in a dredged channel, so the near water stays open.
- Venice uses **five kinds**: `palazzo`, `casa`, `campanile`, `tree` and `barena`. The sixth slot stays free.

**`tree`: one broadleaf geometry.** Species differ by `scale`, `stretch` and `tint` from `pick`. The canopy is four lumpy blobs: icosahedron detail 1, with `blob()` lump 0.32 and the engine's soft cluster normals. The trunk is a 7-sided, 3-segment open cylinder with three branches.

| Part | Detailed | Simple |
|---|---|---|
| Canopy | 4 blobs (detail 1) | 2 blobs (detail 0) |
| Trunk | 7 sides, 3 segments, with 3 branches | 5 sides, 2 segments |
| Triangles | 392 | 60 |

- Canopy `#56703a`, with sunlit tips `#7a8c48` from the shade ramp `[0.45, 1.08]`.
- Bark `#a39a80`, mottled with `#7d7563`: the plane's patchy bark.
- `aSway` is 1 on the canopy.

| Species (by `pick`) | Where | `scale` | `stretch` | `tint` |
|---|---|---|---|---|
| Plane (platano) | campi, gardens, villa | 1.0–1.3 | 1.0–1.2 | 0–0.55 |
| Lime / horse chestnut | gardens, Giudecca | 0.85–1.1 | 0.9–1.05 | 0.55–0.8: the engine's per-tree colour gives darker and drier ones; 15% of these brown at the edges |
| Fig / mulberry | campo corners, garden walls | 0.6–0.75 | 0.8–0.9 | 0.8–0.92 |
| Poplar | mainland ditches | 0.7 | 1.8–2.2 | 0.92–1 |

**`barena`: salt-marsh tufts on the water.**
- Detailed (64 triangles): a low irregular 16-triangle disc at y 0.1, plus six 4-sided tuft cones 0.3–0.7 m tall.
- Simple (16 triangles): the disc only. Far cells only ever draw the simple LOD, so in practice that is what shows.
- Radius 5 (LAYOUT), with `scale` 1.2–2.6, so a patch reads at 150–700 m.
- Vertex colours:
  - mud rim `#5e5a42`;
  - glasswort `#9a3f36` and `#b8584a`, turning red in September, over 55% of the top;
  - cordgrass `#7d8a5a`;
  - sea-lavender flecks `#9b8fc4`.
- No sway.

### 3.2 Where they grow (`pick`)

```ts
pick(biome, x, z, slope, h, roadDist, rnd) {
  switch (biome) {
    case 'garden':   return rnd < 0.6 ? tree(rnd < 0.7 ? 'plane' : 'lime', rnd) : null;
    case 'park':     return rnd < 0.18 ? tree('plane', rnd) : null;    // specimen trees on the villa's lawns
    case 'mainland': {                                                  // groves of planes; lone poplars on the field edges
      const grove = Math.sin(x * 0.011 + 1.3) * Math.sin(z * 0.013 - 0.4);
      return rnd < (grove > 0.45 ? 0.3 : 0.03) ? tree(grove > 0.45 ? 'plane' : 'poplar', rnd) : null;
    }
    case 'lido': case 'islet': return rnd < 0.45 ? tree('lime', rnd) : null;
    case 'campo': {                                                     // Campo San Polo's edges only (see below)
      if (!inBox(CAMPO_SAN_POLO, x, z)) return null;
      return edgeDist(CAMPO_SAN_POLO, x, z) < 5 && rnd < 0.5 ? tree(rnd < 0.8 ? 'plane' : 'fig', rnd) : null;
    }
    case 'lagoon': {                                                    // salt marsh 18-300 m from the causeway and the islets
      const near = Math.min(causewayDist(x, z), ...ISLETS.map(([ix, iz, r]) => Math.hypot(x - ix, z - iz) - r));
      const patch = Math.sin(x * 0.021 + 2) * Math.sin(z * 0.017 + 1) + 0.35 * Math.sin(x * 0.07 - z * 0.05);
      return roadDist >= 150 && near >= 18 && near <= 300 && patch > 0.35 && rnd < 0.6
        ? { kind: 'barena', scale: 1.2 + rnd * 1.4, stretch: 1, tint: rnd } : null;
    }
    default: return null;                                               // fabric, quay, canal: no scatter
  }
}
// CAMPO_SAN_POLO = [-700, -380, -600, -300] (minx, minz, maxx, maxz: the open-squares list in sim/sightlines.ts)
```

- **No trees** in the Piazza, the Piazzetta, the Punta or on the Molo: rule b (glide band) and LAYOUT's open views.
- **Campi.**
  - Campo San Polo gets trees only within 5 m of its edges, so its paving and wellhead stay clear.
  - Campo dei Remi has LAYOUT's four plane trees (4.2). The art module places them by hand at the campo's corners, clear of the drift line.
  - The Pescheria's square gets none: it belongs to the market.
- **`trees()`** values for LAYOUT's `Land`:
  - garden 0.6;
  - park 0.18;
  - mainland 0.3 in groves, 0.03 elsewhere;
  - lido and islet 0.45;
  - campo 0.08;
  - everything else 0.

  LAYOUT's plan (0.45 on the mainland, the villa grounds as garden at 0.6) puts 1,340 instances and 295k triangles in view on the sprint's grid frame on Medium; this plan puts 370 and 43k. Both were measured (`atmo/measureTrees.txt`, `atmo/measure.txt`).
- **`barena` needs scatter on water.** The layout skips `h < 1.0` for every kind; ask `water` (12.3). **Fallback:** the art module draws the barene as one simple-LOD InstancedMesh per 800 m block along the causeway: 3–4 meshes, about 260 instances, about 4k triangles.

### 3.3 Fixed planting (art extras, instanced)

| Group | Where | Count | Geometry |
|---|---|---|---|
| Villa Foscolo's cypress avenue | two rows at x −2606 and −2594, every 9 m from the villa's north front (z −586) to z −685, behind the grid | 24 | the engine's own cypress, `kindGeometry('cypress', 0)` in `scenery.ts`: a 9 × 9 lathe plus the trunk, 192 triangles |
| Isola del Faro | a ring of radius 28 m round the chapel at (−2050, −770), plus 2 by the lighthouse | 14 | the same, LOD 0 |
| Giudecca back gardens | clumps within 8 m of (−600, 495) and (−320, 488) | 10 | `kindGeometry('cypress', 1)`: a 5 × 6 lathe plus the trunk, 90 triangles |
| San Giorgio's cloister | (230, 465), within 12 m | 6 | the same, LOD 1 |

- Every spot was checked to be on land (`atmo/check3.ts`).
- Cypress colour `#2c4325` and bark `#5b4a3a`, as `main` already uses.
- Two InstancedMeshes, each culled by its own bounding sphere, 1 draw call each when in view:
  - mainland, seen close from the grid and the causeway: 38 × 192 = 7.3k triangles;
  - city, seen from 300 m or more: 16 × 90 = 1.4k triangles.
- **Far greenery belongs in LAYOUT's skyline mesh** (4.4 and 3.6 item 5), with these silhouettes added:
  - the Lido's line of umbrella pines, 2 km east: flat discs on sticks, `#3d5a2c`;
  - the Giardini's tree mass at x 700–1040;
  - the cemetery islet's cypress wall: about 60 cones at (−200, −1900), radius 260;
  - in all, about 900 extra triangles in the skyline's existing 2 draw calls.

**Small green**, as props and atlas cells (no scatter):
- **Geraniums** under 30% of first-floor windows, in the facade atlas: red `#d8344a`, pink `#ff7aa8`, leaves `#3f6a2e`.
- **Oleander pots** on the Zattere pontoons, the Riva and Campo dei Remi: one instanced prop of about 60.
  - Each is a terracotta pot `#b0603e` (12 triangles) with a bush blob (20 triangles), coloured by vertex.
  - Leaves `#4d6a3a`; flowers `#f07ca0`, `#fff4f4` or `#d83c5a`.
  - 1 draw call and about 2k triangles. Off on Low.
- **Climbers**, as atlas cells on garden walls: wisteria leaves `#5a7040`, and Virginia creeper turning red, `#9a2f2a` patches on 20% of garden walls.

### 3.4 Quay furniture: moorings, bricole and channel posts

These are merged into the quay mesh sector by sector, in the quay material's atlas (wood and boat-paint cells). They add triangles, not draw calls.

| Item | Where | Triangles |
|---|---|---|
| Mooring group: 3 oak piles as 4-sided boxes, with an iron band, plus a moored boat (sandolo or topo hull, 16 triangles) | in the water within 4 m of a rio's quay, 1 per 13 m of quay, measured as 471 groups across both routes' bands | 60; Low drops the boats, leaving 24 |
| Paline: striped poles, red and white or blue and white spiral, 4 m | at the palazzi's water doors, 1 in 3 groups | in the group |
| Bricole channel line: 3-pile clusters 6 m tall | both sides of the navigation channel, 45 m north and south of the causeway, every 25 m | about 68 × 36 |
| Cormorants drying their wings (static, black `#1a1a1e`) | on 6 of the channel bricole | 6 × 10 |

- Boat paint: hull `#1d2a3a`, `#f2efe6` or `#7a2a22`; gunwale `#d8b26a`; tarp `#3e6a8a` or `#9a8a6a`.
- Measured: on average 342 groups are within reach on the circuit (233 on the sprint), so about 20k triangles on Medium.
- The channel line gives the causeway a rhythm at 242 km/h: a pile cluster flicks past every 0.37 s.

### 3.5 Cost (measured)

`atmo/measure.ts` uses the engine's two bands (6.5 m cells to 150 m, 14 m cells from 150 to 720 m), `keep > density`, the 160 m and 400 m cells, and the swap to the simple LOD at 0.6 × the scenery distance. It moves a chase camera 7 m behind the car every 25 m along both routes and counts the meshes whose cell sphere touches a 96°-wide view (a 64° tall view at 16:9).

The `tree` and `barena` kinds, with moorings as quay furniture:

| Preset (density, distance) | Laguna d'Oro: meshes, mean / max | Triangles, mean / max | Ponte Lungo: meshes | Triangles |
|---|---|---|---|---|
| Low (0.45, 380 m) | 1 / 5 | 2.3k / 7.8k | 2 / 9 | 2.8k / 22k (the grid) |
| Medium (0.75, 650 m) | 3 / 7 | 8.7k / 23k | 4 / 15 | 8.2k / 43k (the grid) |
| High (1, 850 m) | 4 / 10 | 14k / 30k | 5 / 18 | 13k / 76k (the grid) |
| Ultra (1, 1100 m) | 5 / 11 | 16k / 38k | 6 / 19 | 15k / 76k |

Low's row still counts the barene (0.7 meshes on average on the sprint), which Low drops, so it is an upper bound.

- The baseline, measured the same way on the current coast routes (`atmo/coastBase.ts`, the engine's own `placeScenery`): 63–74 visible scenery meshes on average on Medium (Corniche 72, Porto 63, Gull 74), and 1,600–2,400 instances.
- Venice's greenery uses about 5% of that, which leaves the building kinds the coast's share, as the framework's equal-cost rule wants.

## 4. Water

### 4.1 `CityWater` (a fix to LAYOUT 3.4)

`water.ts` (framework) moves the normal scale between `calm` and `wind` with cloud and rain. Japan's lake uses calm 0.08 and wind 0.35. LAYOUT's `calm: 0.6`, `wind: 0.35` is inverted: calm water would be rougher than a storm.

```ts
water: { colour: '#3f6f6a', deep: '#24434a', wind: 0.42, calm: 0.1, roughness: 0.1 },
```

- LAYOUT's lagoon colours are kept: milky green-teal, darker with depth.
- Calm 0.1 makes the sunset and dawn lagoon a near mirror.
- Wind 0.42 gives the storm and the bora a chop. With the `wind` ask in 12.3, the bora's whitecaps don't need cloud.
- Roughness 0.1, against the engine's 0.06, gives softer, hazier sun glitter for the humid air.

### 4.2 The canal mask (Venice only; needs the lead, 12.3 `canal`)

The canals between the palazzi should be darker, greener and glassier than the Bacino, and should reflect the facades rather than open sky.

**One RG8 texture over the city box**, x −1600…1100 and z −1200…260:
- 675 × 365 px at 4 m per pixel, 481 KB on the GPU. Low uses 8 m per pixel (120 KB); Ultra uses 2 m (1.9 MB).
- **R** is "canal": 1 inside the Grand Canal and the rii, 0 in the Bacino, the Giudecca canal and the lagoon, blurred over 12 m.
- **G** is "near a wall": 1 at a quay wall, falling to 0 at 15 m.
- **Bake it on a 2D canvas, not point by point.**
  - Draw every capsule chain of `GRAND` and `RII` as a polyline with round caps and joins and `lineWidth = 2 · halfWidth / 4`, then apply `ctx.filter = 'blur(3px)'`. This takes about 2 ms.
  - The point-by-point bake with `inCanal()` took 0.6–0.7 s in Node (measured), which is too slow for the first frame.
  - G uses the land polygons with a stroke and blur.
- **In the water shader:**
  - `normalScale *= mix(1.0, 0.35, R)`, so canals are near mirrors (0.035 when calm);
  - `diffuseColor.rgb = mix(colour, '#2d5249', R)`;
  - `roughness = mix(0.1, 0.04, R)`;
  - the reflection is pulled toward a facade tint: `refl = mix(refl, facade, R · 0.55 · (1 − G · 0.3))`, where `facade = '#6e5a48'` × the sun colour × 0.6 by day, and `'#2a2030'` plus the window glow × `lights` at night. The env map holds only the sky, so a narrow canal otherwise mirrors a bright sky between dark walls.
  - Ripples die at the walls: `normalScale *= 1 − 0.5 · G`.
- **Fallback:** one style everywhere. It is the open-water look, which is what most of the water seen at speed is.

**Measured** in the city box: 18.7 ha of canal, 107.3 ha of open water and about 18.6 km of quay edge.

### 4.3 Reflections and light on the water

- **Sky:** the env map (`main`'s reflection map: 64/128/128/256 px, rebaked every 3/1.5/1/0.75 s by preset). At sunset the lagoon ahead of the glide mirrors the rose `away` colour `#d6a2b8`. That is the main reason the 18.9 key's away colour is pinker than the shared one.
- **Sun glitter** is `main`'s specular. Roughness 0.1 spreads it into a wide gold path toward the sun at golden hour.
- **Lamp streaks** at dusk and night are an art extra; see 9.3.

### 4.4 Wakes, boats and the quay foot

- **Moving boats** follow LAYOUT 3.4's loops across the Bacino, clear of the glide band: 3 vaporetti (white with a green band) and 2 barges.
  - Each boat trails a V-wake: a 2-quad strip 40 m long, using a canvas foam texture (128², `#eef4f0`, alpha 0.55 at the stern and 0 at the tail), plus a bow wave.
  - All wakes are one InstancedMesh: 1 draw call, 6 boats × 4 triangles. Off on Low.
- **Rocking:** gondolas and moored boats bob 0.04 m at 0.35 Hz and roll 1.2° at 0.5 Hz, phase-hashed by position, in the vertex shader of the boat props and quay furniture (`uTime`; no CPU cost).
- **Lapping at the quay foot:** a 0.25 m strip of the quay atlas just above the water, darkened `#2c3428`, under a wet sheen (roughness 0.25 on that cell). There is no animated foam.

### 4.5 The acqua alta film (event H)

- One quad, 190 × 72 m, at y 2.06 over the Piazza (x −190…0, z −106…−34).
- Its material is MeshPhysical with the water normal map at scale 0.05, colour `#5a6e66`, roughness 0.05 and opacity 0.75.
- An alpha mask (canvas, 256 × 96) makes irregular pools: 55% coverage, deepest along the basilica and the middle of the Piazza, none under the arcades.
- The road sits at y 2.3, above the film, so the cars drive through on the road's own wet-weather puddles (`uWet` 0.85).
- **Passerelle:** raised walkways of plank tables 1.1 m high, 4 m long, `#7a5a3c`, in lines along the Procuratie arcades. One instanced prop, about 40 instances × 12 triangles.
- 2 draw calls, event H only.

## 5. Sky and fog

### 5.1 Venice's time-of-day keys

`sky.keys` is a `KeyTint[]` on the shared `KEYS` in `tod.ts`. Every hour is an existing key, so no key is inserted.

**LAYOUT's two tints at new hours are folded into existing ones:**
- 18.0 h, sun `#ffd28a`, goes into 17.9;
- 19.0 h, horizon `#ff9a5c` and zenith `#5b6fa8`, goes into 18.9, with the zenith a little deeper: `#4a5c9c`.

Folding avoids inserting two interpolated keys, which would change the shared ramp's timing around them. The fog density is set per key, so `fogScale` is 1 (12.1).

**Compared with the shared table:**
- the day sky is a paler, greener cerulean over a milky horizon, for humid lagoon air;
- golden hour is more amber, with a lilac `away` side;
- sunset has a violet zenith and a rose `away` side, the Venetian pink that the lagoon doubles;
- dusk is lilac-violet;
- night is deep blue with a warm horizon over the water;
- there are fewer stars (0.8): humid air and the city's light;
- dawn is a pearl-pink mist.

```ts
export const SKY: CitySky = {
  fogScale: 1,
  lamp: '#ffcf87',        // LAYOUT's: road pools and lamp heads (9)
  alpenglow: '#f2a7a0',   // LAYOUT's: the Alps' snow while the sun is within 6 degrees of the horizon (5.5)
  keys: [ // from atmo/tints.ts: the full table below minus the fields equal to the shared keys
    { h: 0, zenith: '#040817', horizon: '#2a2c55', away: '#161c3e', ground: '#0b0d18', sun: '#9fb2ff', sunI: 0.2, env: 0.4, fog: '#17193c', fogSun: '#262650', fogD: 0.00085, exp: 1.24, cloudLit: '#3a3d70', cloudShade: '#0c0e22', stars: 0.8, bloom: 1.14, tint: '#c8cdfa', lift: 0.012, glow: 0.22 },
    { h: 4.6, zenith: '#070b22', horizon: '#343463', away: '#1a1f44', ground: '#0e1020', sun: '#9fb2ff', sunI: 0.22, env: 0.42, fog: '#1c2046', fogSun: '#2c2d5a', fogD: 0.00095, cloudLit: '#45457e', cloudShade: '#0f1228', stars: 0.75, bloom: 1.08, tint: '#ccd0ff', lift: 0.012, glow: 0.22 },
    { h: 5.6, zenith: '#2c3672', horizon: '#eaa09a', away: '#6c6a96', ground: '#2e2838', sun: '#ffa688', sunI: 0.85, env: 0.6, fog: '#7a7698', fogSun: '#dca4a4', fogD: 0.0011, cloudLit: '#ffbcaa', cloudShade: '#4e4374', stars: 0.2, bloom: 1, tint: '#ffe4e6', sat: 1.08, con: 1.04, lift: 0.016, glow: 1.1 },
    { h: 6.4, zenith: '#4a68ac', horizon: '#ffc89a', away: '#b6b8d6', ground: '#3c3430', sun: '#ffc492', sunI: 2.3, env: 0.8, fog: '#b9b8d0', fogSun: '#f6c6a2', fogD: 0.0009, cloudLit: '#ffe4c6', cloudShade: '#82769e', bloom: 0.85, tint: '#fff0e8', sat: 1.08, con: 1.05, lift: 0.008, glow: 1.1 },
    { h: 8.5, zenith: '#3f7cc8', horizon: '#e4eaee', away: '#c6d8ea', ground: '#3c3c38', sun: '#fff0da', sunI: 3.5, env: 0.88, fog: '#c4d4e2', fogSun: '#ece8e0', fogD: 0.0005, cloudShade: '#a0acc2', sat: 1.04, con: 1.07, lift: 0.002, glow: 0.55 },
    { h: 12.5, zenith: '#3474c8', horizon: '#dae6ee', away: '#c2d8ec', ground: '#403f3a', sun: '#fff6ea', sunI: 3.9, env: 0.92, fog: '#bfd2e2', fogSun: '#e0e8ee', fogD: 0.00045, cloudShade: '#a8b6ca', sat: 1.04, con: 1.07, lift: 0.002, glow: 0.45 },
    { h: 16.2, zenith: '#3a6cbc', horizon: '#f2dec4', away: '#b8cce4', ground: '#403a32', sun: '#ffe6bc', sunI: 3.6, env: 0.86, fog: '#b8c8dc', fogSun: '#eed8c0', fogD: 0.0005, cloudLit: '#fff2de', cloudShade: '#a89eb4', bloom: 0.66, sat: 1.12, con: 1.07, glow: 0.75 },
    { h: 17.9, zenith: '#3462ae', horizon: '#ffbe74', away: '#bcb4d0', ground: '#34302a', sun: '#ffd28a', env: 0.82, fog: '#a8b2cc', fogSun: '#f8bc84', fogD: 0.0006, cloudLit: '#ffd8a8', cloudShade: '#8a7ea4', bloom: 0.92, tint: '#fff2e0', con: 1.08, glow: 1.4 },
    { h: 18.9, zenith: '#4a5c9c', horizon: '#ff9a5c', away: '#d6a2b8', ground: '#3a2a2c', sun: '#ff9456', env: 0.68, fog: '#b48aa4', fogSun: '#ff9864', fogD: 0.00075, cloudLit: '#ffa474', cloudShade: '#66406c', stars: 0.04, bloom: 1.12, tint: '#ffe6d6', con: 1.07, glow: 1.6 },
    { h: 19.6, zenith: '#1c2558', horizon: '#d86478', away: '#50467c', ground: '#2a2032', sun: '#ff6656', env: 0.52, fog: '#463e70', fogSun: '#b4566e', fogD: 0.00085, cloudLit: '#d66a96', cloudShade: '#30244c', stars: 0.3, bloom: 1.18, tint: '#eed2ec', sat: 1.12, con: 1.06, lift: 0.012, glow: 1.05 },
    { h: 20.6, zenith: '#070b20', horizon: '#2c2c58', away: '#181d40', ground: '#0d0f1c', sun: '#9fb2ff', env: 0.4, fog: '#181c40', fogSun: '#22244c', fogD: 0.00085, exp: 1.24, cloudLit: '#3e4278', cloudShade: '#0d1024', stars: 0.8, bloom: 1.14, tint: '#c8cdfa', lift: 0.012, glow: 0.22 },
    { h: 24, zenith: '#040817', horizon: '#2a2c55', away: '#161c3e', ground: '#0b0d18', sun: '#9fb2ff', sunI: 0.2, env: 0.4, fog: '#17193c', fogSun: '#262650', fogD: 0.00085, exp: 1.24, cloudLit: '#3a3d70', cloudShade: '#0c0e22', stars: 0.8, bloom: 1.14, tint: '#c8cdfa', lift: 0.012, glow: 0.22 },
  ],
};
```

The full rows, with every field, are `VENICE_KEYS` in `atmo/tints.ts`. 202 fields are set; 50 equal the shared table.

**Clouds.** `baseCloud` is 0.22 unless an event sets it: fair-weather cumulus over the Alps and the mainland. The cloud colours are in the keys.

**Storm colours** (12.3 `storm`, Madrid's ask), for the pearl-green lagoon under rain and sirocco:
- zenith `#4a5560`, horizon `#8a9496`, away `#7e888c`;
- fog `#76807f`;
- cloud `#9ea6a8`, cloudShade `#3a4248`;
- tint `#d8e2e4`.

**Fallback:** `main`'s `STORM`.

### 5.2 Where the sun and moon stand

These come from `tod.ts`'s formulas (`atmo/sun.ts`, `atmo/dawn.ts`, `atmo/measure.ts`). "Rel" is the bearing off the car's nose: 0 is ahead and 180 is behind.

| Event, spot | Hour | Sun | Rel | What you see |
|---|---|---|---|---|
| A sunset, lap 1, the Piazza (west) | 18.67 | 5.7° at 244° | 26° left | low sun through the Arco della Sera |
| A, lap 1, R2's crest | 18.68 | 5.6° | 26° left | flight over the Grand Canal toward the sun |
| A, lap 1, the glide | 18.73 | 4.9° | 176° | sun dead behind; everything ahead gold, the water pink |
| A, lap 3, the glide (ends at 19.0, 12.1) | 18.97 | 1.8° | 179° | the last light on the Campanile and the domes |
| B golden sprint, the causeway | 17.77 | 17.4° at 231° | 142° | the skyline ahead lit gold |
| B, the glide | 18.46 | 8.5° | 172° | |
| C golden circuit, the glide | 18.21 | 11.8° | 168° | |
| D dawn, causeway s 200–400 | 6.34–6.39 | 1.8–2.5° at 109–110° | 16–28° right | the sun 2.7–4° right of the Campanile (spire 2.2–2.3° up) |
| **D, causeway s 800** | 6.48 | 3.7° at 111.1° | 27° right | **the sun on top of the spire**: Campanile at 111.2°, spire 2.8° up, the sun's centre 0.9° above it |
| D, Riva del Vin s 1600 | 6.67 | 6.2° at 114° | 3° right | sun dead ahead down the Grand Canal; the Campanile 16° right |
| E storm, lap 3, the glide | 17.69 | 18.3° at 230° | 161° | rainbow ahead-left (7.2) |
| F bora noon | 11.6–12.1 | 53° at 145–149° | | short shadows; the Alps crisp to the north |

| Event | `sunYaw` | Moon (20° up, fixed from sunset to midnight) | Where it shows |
|---|---|---|---|
| G dusk | −0.35 | compass 273° | ahead on the Piazza, the Fondamenta di San Lorenzo and R2's flight (Ring C into the moon) |
| N night | +2.74 | compass 90° | dead ahead on the Molo and the Riva (the start straight), rising over the Lido with the fireworks |
| (photo mode) | −2.30 | compass 161° | over San Giorgio's campanile from the grid (156°, 11° up) |

The engine moves the scene's light from the sun to the moon once the sun's direction falls below y 0.02: about 1.15°, at about 19.0 h. That swap is a visible pop from warm to blue light, so:
- event A ends at 19.0, not 19.1;
- event D starts at 6.3, not 6.0 (12.1).

### 5.3 Fog and the far plane

| Hour | `fogD` | 300 m | 650 m | 1 km | Water at Low's far plane (2.6 km) | Water at Medium's (3.6 km) | Skyline at 2.2 km, ×0.5 (5.4) |
|---|---|---|---|---|---|---|---|
| 0, 19.6, 20.6 | 0.00085 | 8% | 32% | 59% | 100% | 100% | 62% |
| 5.6 (dawn) | 0.0011 | 13% | 47% | 78% | 100% | 100% | 80% |
| 6.4 | 0.0009 | 9% | 35% | 64% | 100% | 100% | 66% |
| 8.5, 16.2 | 0.0005 | 3% | 12% | 27% | 88% | 98% | 29% |
| 12.5 | 0.00045 | 2% | 10% | 22% | 82% | 96% | 24% |
| 17.9 | 0.0006 | 4% | 17% | 36% | 95% | 100% | 38% |
| 18.9 | 0.00075 | 6% | 26% | 50% | 99% | 100% | 53% |

These are the share fogged, at y 2 unless stated, with the shared height term `mix(0.3, 1.25, exp(−max(y − 2, 0) · 0.012))`.

- The table goes with LAYOUT's flat, wet city: Medium's 650 m of scenery is 10–26% hazed by day and at golden hour, and dawn and night close in.
- **Against LAYOUT:** `fogScale` 1.2 on the shared 18.9 key (0.0007 × 1.2) fogs the skyline at 2.2 km by 98% at roof height and the belfry by 93%. That erases the sprint's skyline (LAYOUT 4.3), which is why the density is set per key and the skyline gets its own rule (5.4).
- **The water's far edge.** The 9 km sea plane is clipped by the far plane. On Low by day only 82–88% of it is fogged there, so a faint seam can show against the sky. That already happens on today's coast on Low. Polish ask (12.3 `fogFloor`): `fogDensity = max(fogDensity, 1.55 / far)`, which fogs water at the far plane by 95%.

### 5.4 The skyline's haze (for LAYOUT's skyline mesh)

The skyline mesh (LAYOUT 3.6 item 5: the heroes past 650 m plus a band of roofs) uses its own fog in its own material. This is an `onBeforeCompile` swap of `fog_fragment` in that material only, with no engine change:

```glsl
float base = fogDensity * uFogBaseShare;            // the key's density, without the weather (12.3 fogBase)
float mist = max(fogDensity - base, 0.0);           // dawn mist, rain, sirocco haze
float k = mix(0.3, 1.25, exp(-max(vFogWorldY - 2.0, 0.0) * 0.012));
float fogFactor = 1.0 - exp(-vFogDepth * vFogDepth * ((0.5 * base) * (0.5 * base) * k + mist * mist * exp(-max(vFogWorldY - 2.0, 0.0) / 14.0)));
```

- **The clear part** is half the key's density. At golden hour (17.9) the roofline 2.2 km away is 38% fogged and the belfry 29%. At sunset (18.9) the roofline is 53% fogged and the belfry 41%, measured.
- **The mist part** lies in a 14 m-deep layer. In the dawn mist at s 600 (density 0.00188, 0.00098 of it mist), the houses at 2.07 km are 93% fogged, the belfry 52% and the spire 41%. The towers rise out of a white bank: the dawn signature.
- `uFogBaseShare` is `1 / (1 + 2.5 · fog + 1.6 · rain)` for the current weather (12.3 `fogBase`).
- **Fallback:** density × 0.5 overall, so the mist hides the skyline at dawn.

**Colours of the skyline's silhouettes** (vertex colours, lit by the sun as usual):

| Material | Colour |
|---|---|
| Roofs | terracotta `#a0583e` |
| Walls | ochre `#c8a070`, rose `#d4a090`, white `#e7e0d0` |
| Campanili | brick `#9b4b33` |
| Domes | lead `#6e7478` |
| The Campanile's spire | green `#4e7a5a` |
| The weathervane and the Dogana's globe | gold `#e8c060`, with emissive `#ffd36a` × 0.5 in direct sun (a glint you can read at 2 km) |

### 5.5 The Alps and the horizon

**The Alps** are LAYOUT's backdrop, completed with the framework's missing fields. The `ridge` kind is Madrid's proposal: a straight range through (x, z) at right angles to the bearing from the origin, `radius` its half-length, `snowline` a share of the local crest.

```ts
backdrop: { kind: 'ridge', x: 0, z: -80000, height: 3000, radius: 70000, profile: 1.3, snowline: 0.77,
  haze: [0.94, 0.55], segments: [48, 96] },
```

- **Snow** sits above 0.77 of the crest, which is LAYOUT's 2,300 m of 3,000. By early September only the highest summits and gullies keep it.
- **Haze** is heavier than Madrid's Sierra (0.9 and 0.35), because the Alps are 80 km away in lagoon air.
  - By day they read as a pale blue ghost about 2.1° high, with white tops.
  - At sunset their snow takes LAYOUT's alpenglow `#f2a7a0`.
  - The cloud rule (`1 − smoothstep(0.5, 0.95, cloud)`) hides them in E and H.
  - In the bora (F), with the weather fog at −0.25 (7.4), the scene haze drops to 0.375 of the key, so they stand out sharp. This is the famous clear-day view.
- **Fallback** (no `ridge`): LAYOUT's art draws them in the low ring below. The crest is 1.4–2.1° from bearing 300° through north to 60°, with snow on its top quarter.

**The low horizon ring** (Venice's art extra; Madrid's shared `ring` idea):
- One open ring of 128 quads (256 triangles), radius `0.94 · far`, centred on the camera.
- Drawn after the sky and the backdrop and before the terrain (`renderOrder` −8), with depth test on, depth write off and no scene fog.
- Its crest table:

| Bearing | Crest | What |
|---|---|---|
| 228° → 262° | 0.35° rising to 0.85° with three domes at 236°, 247° and 255° | the **Euganean Hills**, volcanic cones 45 km west-south-west. The sunset event's sun (243–249°) sinks behind them |
| 262° → 300° | 0.2° | the mainland's plain, trees and roofs |
| 300° → 60° | 0.15° | under the Alps backdrop, only to close the ring |
| 60° → 228° | 0.05° | the sea horizon (Adriatic and open lagoon) |

- Colour: `mix(fogDir, '#7a7a6c', 0.25)` by day, `mix(fogDir, '#4a3e5e', 0.4)` at golden hour and dusk, and `mix(fogDir, '#141430', 0.35)` at night. `fogDir` is the fog colour seen in that direction, so the ring sits in the air.
- 1 draw call on every preset.

## 6. Palettes by time of day

| Time | Events | Sky | Light | Water | What you notice |
|---|---|---|---|---|---|
| **Dawn** 6.3–7.1 | D | rose horizon `#eaa09a` into peach `#ffc89a`; pearl mist `#7a7698` → `#b9b8d0` | low sun `#ffc492` rising behind the city | a silver-pink mirror: calm 0.1, canals 0.035 | campanili rising from the mist; the sun on the spire |
| **Day** 8.5–16.2 | F, H | cerulean `#3474c8` over a milky horizon `#dae6ee` | `#fff6ea` at 3.9 | green-teal `#3f6f6a` with a glitter path | bora: the Alps crisp, whitecaps. Sirocco: pearl grey, a flooded Piazza |
| **Golden hour** 17.3–18.6 | B, C, E's last lap | zenith `#3462ae`, horizon `#ffbe74`, `away` lilac `#bcb4d0` | `#ffd28a` at 3.4 | a gold path toward the sun, lilac away from it | gold facades; the basilica's mosaics catch the sun |
| **Sunset** 18.55–19.0 | A | zenith `#4a5c9c`, horizon `#ff9a5c`, `away` rose `#d6a2b8` | `#ff9456` at 2.2 | pink-lilac ahead on the glide | the Palazzo del Doge gold over pink water |
| **Dusk** 19.2–20.4 | G | zenith `#1c2558`, horizon `#d86478`, fading to night | moonlight from 273° | dark violet with gold lamp streaks | the Molo's lamps coming on; the moon ahead over R2 |
| **Night** 21.6–22.4 | N | `#070b20` with a warm horizon `#2c2c58` | moonlight from 90° | black-blue with lamp and firework streaks | fireworks over the Bacino; the moon over the Lido |

### 6.1 Event recipes

These are `SkySweep`s for `events.ts`. Progress follows `main`'s rules: races follow the leader's distance, time attack and drift follow the player, and sunset events follow the clock.

```ts
// A. sunset (LAYOUT 2.10), Laguna d'Oro, 3 laps. Ends at 19.0, before the engine's moon swap (5.2)
{ from: 18.55, to: 19.0, sunYaw: -0.35, baseCloud: 0.22, weather: [{ t: 0, wet: 0, rain: 0, cloud: 0, fog: 0.05 }] },
// B. golden sprint, Ponte Lungo: the skyline grows ahead, lit gold, the sun behind the car
{ from: 17.6, to: 18.6, sunYaw: -0.35, baseCloud: 0.2 },
// C. golden circuit, Laguna d'Oro, 2 laps
{ from: 17.9, to: 18.7, sunYaw: -0.35, baseCloud: 0.28 },
// D. dawn mist (caligo), Ponte Lungo: the sun on the Campanile's spire at s 800, the mist lifting by the city
{ from: 6.3, to: 7.1, sunYaw: 0.3, baseCloud: 0.15, weather: [
  { t: 0, wet: 0.2, rain: 0, cloud: 0, fog: 0.55 }, { t: 0.3, wet: 0.15, rain: 0, cloud: 0, fog: 0.35 },
  { t: 0.6, wet: 0.05, rain: 0, cloud: 0, fog: 0.08 }, { t: 1, wet: 0, rain: 0, cloud: 0, fog: 0 }] },
// E. storm clearing (temporale), Laguna d'Oro, 3 laps: rain on laps 1-2, the rainbow on lap 3
{ from: 16.4, to: 17.8, sunYaw: -0.35, baseCloud: 0.3, weather: [
  { t: 0, wet: 0.3, rain: 0.2, cloud: 0.7, fog: 0.1 }, { t: 0.15, wet: 1, rain: 0.9, cloud: 1, fog: 0.3 },
  { t: 0.45, wet: 1, rain: 0.8, cloud: 0.95, fog: 0.25 }, { t: 0.62, wet: 0.9, rain: 0.25, cloud: 0.6, fog: 0.1 },
  { t: 0.75, wet: 0.6, rain: 0, cloud: 0.4, fog: 0 }, { t: 1, wet: 0.3, rain: 0, cloud: 0.3, fog: 0 }] },
// F. bora noon (time attack), Laguna d'Oro: crystal air, the Alps sharp, chop on the Bacino
{ from: 11.6, to: 12.1, sunYaw: -0.35, baseCloud: 0.12, weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.15, fog: -0.25 }] },
// G. dusk (blu veneziano), Laguna d'Oro, 3 laps: the lamps come on, the moon ahead on the Piazza and R2
{ from: 19.2, to: 20.4, sunYaw: -0.35, baseCloud: 0.18 },
// H. acqua alta (drift), Laguna d'Oro: sirocco, a pearl sky, water in the Piazza
{ from: 10.0, to: 10.6, sunYaw: -0.35, baseCloud: 0.55, weather: [
  { t: 0, wet: 0.85, rain: 0.12, cloud: 0.7, fog: 0.25 }, { t: 1, wet: 0.8, rain: 0.05, cloud: 0.62, fog: 0.2 }] },
// N. Notte dei Fuochi (night), Laguna d'Oro, 3 laps: fireworks, the moon over the Lido ahead on the start straight
{ from: 21.6, to: 22.4, sunYaw: 2.74, baseCloud: 0.12, weather: [{ t: 0, wet: 0.1, rain: 0, cloud: 0, fog: 0.08 }] },
```

**Grip** is `lerp(1, 0.72, wet)`: E reaches 0.72, H 0.76 and D 0.94.

**LAYOUT 2.10's five types map to:** sunset A, circuit C (or E for a weather race), drift H, sprint B, time attack F. D, G and N are extra recipes for the career and championship. N makes a good finale.

**The title screen** (LAYOUT's `TitleShot`, looking west from the Molo against the setting sun): 18.6 h with `sunYaw` 0.16, `baseCloud` 0.22. From 60 m east of the start line the sun stands 6.6° up at 272°, sitting on Santa Maria della Bonaccia's dome (271.8°, top 6.5° up), with the Dogana's globe 5° to its left. With the events' −0.35 it would stand 29° left of the dome.

## 7. Weather

### 7.1 Caligo: dawn mist (D; and the start of E and H)

- **Scene:** the weather fog multiplies the dawn key's density by up to 2.4. On the causeway the scene is 42% fogged at 300 m and 92% at 650 m at the start (6.3 h, density 0.0022), 33% and 85% at s 600 (0.00188), and 26% and 76% where the causeway ends (s 1054, 0.00164).
- **Skyline:** the mist rule (5.4) keeps the towers above the mist and hides the houses.
- **Mist sheets** (art extra, 1 draw call):
  - 24 horizontal quads, 120 × 40 m, at y 0.6–5 m, over the lagoon either side of the causeway and over the Bacino. Low uses 8, High 32 and Ultra 40.
  - Each uses a canvas noise texture (256², two octaves) with alpha `0.35 · fog · smoothstep(15, 60, distance to the camera)`. The near fade keeps the overdraw down.
  - They drift at 0.6 m/s with the wind and scroll their texture at 0.01 per second.
  - Colour: `mix(fogColor, fogSun, sunSide)`, a pearl pink toward the sunrise.
  - None stand within 25 m of the road.
- **Lifting:** as `fog` falls, the sheets fade, and the skyline sharpens from the top down.

### 7.2 Temporale and the rainbow (E)

- **Rain:** `main` has no rain particles. Rain shows in:
  - the sky, the storm colours, fog and the wet road;
  - the rain audio;
  - the water: `normalScale` rises toward wind 0.42;
  - the `flash` ask (Madrid's): lightning over the Lido and the Adriatic to the east, 2–4 flashes a minute while `cloud` > 0.85, thunder 3–9 s later.
- **Clearing:** on lap 3 the cloud falls from 0.53 to 0.3 and the sun comes out at 23° falling to 17°, low enough for a rainbow (the sun must be under 42°). The bow's strength is 0.35 as lap 3 starts and 0.83 at its glide.

**The rainbow** (art extra, 1 draw call; Madrid's rainbow mesh can be shared):
- It is a band ring at the far plane round the antisolar point (−`sunDir`), with additive blending and depth test on, so buildings cover it.
- Primary: 40.5° to 42.4°, coloured from inside out violet `#9a5cff`, blue `#4a8cff`, green `#5cff7a`, yellow `#fff35c`, orange `#ffa53a`, red `#ff4a3a`, at a peak of 0.18.
- The sky inside the bow is brightened with `#ffffff` at 0.04.
- Secondary: 50–53°, with the colours reversed, at 0.06.
- It fades below 1° of elevation.
- Strength: `(1 − smoothstep(0.55, 0.75, cloudCover)) · smoothstep(0.1, 0.5, wetness) · (1 − smoothstep(0.2, 0.5, rain)) · smoothstep(0.67, 0.45, sunDir.y)`.

**Where it stands** (measured, recipe E):

| Spot | Hour | Bow centre | Top | Feet | What you see |
|---|---|---|---|---|---|
| **Lap 3, the glide** | 17.69 | compass 50°, 19° left of the nose | 23.7° | 12° and 89° | the arc crosses the Campanile d'Oro's bearing (60°, 368 m from the glide's middle) at 22.8°, **an arch 9.5° above the spire** (13.3°), with Ring B framing the tower under it |
| Lap 3, Fondamenta dei Greci (north) | 17.41 | 46° right | 20.3° | | over Castello's roofs |
| Lap 3, the Molo after landing | 17.77 | 39° left | 24.7° | | |
| Lap 2, the glide | 17.22 | | 18.0° | | still raining, so not shown |

### 7.3 Acqua alta (H)

- **Sirocco:** a warm, humid south-easterly. The sky is pearl grey-green from the storm colours at cloud 0.62–0.7, the light is soft and shadows are weak.
- **Wet stone:** wet 0.8–0.85 gives grip about 0.76, so drift-friendly.
- **The tide:** the film and the passerelle in the Piazza (4.5).
- **Puddles elsewhere:** the Molo's lowest stones get the road shader's puddles from `uWet`, and the quay rims darken (`paint` × 0.75 within 2 m of the water while `wetness` > 0.5).
- The Bacino runs high and choppy: the normal scale moves toward wind.
- **Sound:** water gurgling up through the Piazza's drains (10.2).

### 7.4 Bora (F)

- **Air:** the weather fog at −0.25 scales the density to 0.375 of the key. Noon at 0.00045 becomes 0.00017, so 1 km is 4% fogged and the Alps stand clear.
  - This needs `sampleWeather` and `evaluate` to accept a negative `fog`. They do today; it is only a multiply. If the framework clamps it, use 0.
- **Wind:** from 60°, 10–15 m/s, with the `wind` ask (12.3).
  - Whitecaps: `normalScale` 0.42, plus a foam fleck term on wave crests.
  - Laundry and flags stiff; the trees sway at 2.2× amplitude.
  - Gulls hang in the wind with few wing beats.
- **Fallback:** `cloud: 0.25` instead of the `wind` key: scattered cumulus that move the water a quarter of the way toward wind.

### 7.5 Rain on the car and spray

`main` has no wet tyre spray (`tyreFx` has smoke, dust and sparks). Venice doesn't add one; it is a shared feature for the lead.

### 7.6 After the jam

**Snow in Venice:** white roofs (an alternate facade atlas row), snow on the moored boats' tarps, grey-white skies and soft snowfall. It needs snow particles, which no city has yet.

**Dust:** none. The lagoon has none.

## 8. Particles and small life

All the birds share one InstancedMesh: an 8-triangle V-shaped bird with a vertex-shader wing flap (`flap` 0 means folded). That is 1 draw call. Counts scale with the preset's particle multiplier: Low 0.4, Medium 0.7, High 1, Ultra 1.3. The figures below are at 1.

### 8.1 Birds

| Bird | Look | Where and when | How it moves | Count |
|---|---|---|---|---|
| Gulls (yellow-legged) | white `#f2f2ee`, grey back `#9aa2a8`, black wingtips `#2a2a2c`; span 1.4 m | over the Bacino, the Zattere and the causeway, 6–20 h | circles of radius 60–120 m at 15–40 m, 6–9 m/s; 2.2 Hz flaps with glides; turns into the wind | 24, plus 8 perched on bricole and the Molo's posts |
| Pigeons | grey `#8a8e96`, green-purple neck `#5e7a6e`, dark wing bars | the Piazza and the Piazzetta, 7–19 h | groups of 10–15 on the paving; within 35 m of a car they burst up 6–12 m, scatter away from its path at 7 m/s and land again after 6–10 s | 60 |
| Swallows (gathering to migrate) | dark `#1c1e2a`, span 0.3 m | low over the Zattere, the Bacino edge and Campo dei Remi, 17.0–19.5 h | fast (10–14 m/s), erratic, 0.5–6 m over the water | 16 |
| Bats (pipistrelles) | `#1a1618`, span 0.25 m | over the rii at dusk (G), 19.4–21 h | jittery loops within 30 m | 8 |

There are no pigeons at night, and only 2 gulls fly.

### 8.2 Mist

See 7.1.

### 8.3 Leaves and fluff

None. It is early September: no leaf fall yet and no poplar fluff. That keeps it quiet and keeps the particle budget for the birds.

### 8.4 Wakes and boats

See 4.4. A few slow vaporetti and barges cross the Bacino: they are the moving life on the water.

### 8.5 Fireworks (N only)

- **Launch:** from 3 barges round the training ship, at (300, 330), (420, 340) and (520, 300), all on open water (`atmo/check2.txt`).
  - From the start line (s 48) they lie at compass 111–131°, 21–41° right of the nose, 12–29° up.
  - From the Zattere heading east they are 6–10° right, 6–13° up. From the glide (flying at 69°) they are 28–32° right, 7–14° up.
  - From the Riva (s 240) they are 34–77° right and 19–40° up: the bursts fill the right side of the screen.
- **Bursts:** 110–180 m high, radius 25–45 m, 120–220 sparks each.
  - Kinds: peony, willow (gold, long-lived, drooping), ring, crossette and palm.
  - Sparks live 1.8–2.6 s, with gravity 9.8 and drag 1.2/s.
  - One burst every 1.6–3.5 s, from a schedule seeded per race. The last lap's finale is 6 bursts a second for 12 s.
- **Colours** (HDR 4–8, so the bloom at threshold 0.82 catches them): gold `#ffd27a`, silver `#f4f2ff`, red `#ff4a4a`, green `#5cff8a`, blue `#6a8cff`, violet `#c07aff`.
- **Drawing:**
  - The sparks are one points mesh. Each spark stores its birth position, velocity, birth time and colour, and its position is computed in the vertex shader. Nothing is uploaded per frame beyond a uniform clock.
  - The smoke is grey `#8a8a96` puffs, lit briefly by each burst's colour and drifting with the wind.
  - Each burst also adds a soft streak on the water below it, sharing the lamp streak mesh (9.3).
- **Budget:** live sparks peak at 1,000 on Low, 2,500 on Medium, 4,000 on High and 5,000 on Ultra. 2 draw calls.

### 8.6 Small extras

| Extra | Details | Cost |
|---|---|---|
| Laundry across the rii (LAYOUT's dress) | colours `#f4f2ec`, `#9cc4e4`, `#e8a0a8`, `#f2d27a`, `#a8d8b8`; sways with `aSway` 0.8 and the wind | dressed with the fondamente |
| Flags | game pennants on the flagstaffs (FL) and the gantry, in LAYOUT's red and gold | |
| Lighthouse beams | the Lido's tip (far east) and the Isola del Faro (22 m): white `#fff6e0`, a 0.4 s flash every 5 s while `lights` > 0.2; the Faro adds a swept cone (additive, alpha 0.08, 32 triangles) | shares the glow mesh (9.3) except the cone |
| Channel lights | red `#ff3a2a` and green `#3aff6a` blinkers on the bricole by the causeway (3.4) and 6 buoys on the Bacino channel (z 220–260): 1 s on, 1 s off | glow mesh |

**Not added:**
- **Fireflies:** not a Venetian sight.
- **Steam and smoke from chimneys:** there is no fuel smoke in September.
- **Tumbleweed and dust:** wrong place.

## 9. Night lighting

`lights` comes from the keys: 0.1 at 17.9, 0.45 at 18.9, 0.85 at 19.6 and 1 at night. Everything here scales with it.

### 9.1 Lamps (fictional type names)

| Type | Where | Look | Head emissive |
|---|---|---|---|
| **Fanale del Molo** | the Molo, the Riva, the Zattere and the sprint's Riva del Vin (the `lampZones` at 24 m; the Riva del Vin's on the water side; `wants` on `none` stretches) | cast-iron post 4.2 m, black `#1c1c1e` with a gold ring `#b89040`, a four-sided lantern with a cap | glass `#fff1d0`, × 3.2 at night (`main`'s `NIGHT_GLOW.lampNight`) |
| **Candelabro a tre luci** | the Piazza (`lampZones` 998–1240, 30 m, both sides) and the Piazzetta (props beside the columns) | 5.5 m post, 3 lanterns | `#ffe2b0`, × 3.2 |
| **Ferale a muro** | wall brackets at the palazzi's corners on the fondamente, every 35 m (`wants`) | a small lantern on an iron arm at 4.5 m | `#ffc887`, × 2.4 |
| **Lampione del ponte** | the causeway (`lampZones` 200–1054, 30 m, both sides) | slim 8 m post with a bracket | `#ffcf87`, × 2.8 |
| **Lanterns on the Porta di Terra cable** | between the two towers | 5 lanterns | `#ffb060`, × 2.4 |

**Road pools** use LAYOUT's `lampZones` and the city `lamp` colour `#ffcf87`: 49 pools on the circuit and 98 on the sprint, measured. `main` draws pools on one side only; the both-sides zones need Madrid's `stagger` and both-sides ask (12.3).

### 9.2 Lamp glows

One InstancedMesh of camera-facing quads, using a 64² radial gradient canvas texture, additive, with depth test on. It is shown only while `lights` > 0.02. Size and colour by source:

| Source | Size | Colour |
|---|---|---|
| Lamp posts | 1.4 m | `#ffcf87` |
| Wall lanterns | 0.9 m | `#ffc887` |
| Candelabra | 2.2 m | `#ffe2b0` |
| Boat lights | 0.6 m | `#ffb060` |
| Channel blinkers | 0.5 m | red or green |
| Lighthouses | 3 m | `#fff6e0` |
| The training ship's rigging lights (N only) | 0.4 m | `#ffd590`, 60 of them |

About 250 instances (120 on Low), 1 draw call.

### 9.3 Lamp streaks on the water

This is the main night signature: wobbly gold columns under every lamp on the open quays.
- **Geometry:** one InstancedMesh of quads lying on the water. Each runs from a lamp's mirror point toward the camera, re-aimed each frame.
- **Size:** 0.8–3 m wide and 18–60 m long. Calm water gives long, sharp streaks; wind gives short, broken ones (length × `1.4 − normalScale / 0.42`).
- **Texture:** a canvas ribbon 32 × 256 with horizontal breaks, scrolled with `uTime` by the wave speed.
- **Colour:** the lamp colour × 1.6 × `lights`, additive, depth write off, `renderOrder` 2 (after the water).
- **Sources:**
  - the Molo, Riva and Zattere lamps (31 on the circuit); on the sprint, the causeway's 58 and the Riva del Vin's 27 too;
  - wide soft streaks under the floodlit San Giorgio (6) and the Giudecca's waterfront lights (20);
  - the boats (20);
  - firework bursts (N).
- Low uses the 24 nearest, Medium 64, High and Ultra 96. 1 draw call. Venice doesn't need Madrid's `streaks` ask.

### 9.4 Windows

Facade atlas emissive mask, with the window cells hashed. **Madrid's "window hash fractions" ask is shared.**
- **Share lit:** 22% at `lights` 0.45, 34% at 0.85 and 38% at 1.
- **Colours:** `#ffcf8a` 60%, `#ffe2b0` 22%, `#ffb070` 12% and cool `#b8c8ff` (a TV) 6%.
- **Strength:** 1.1 in linear, × `lights`, kept under the bloom threshold. The `#ffe2b0` ones go to 1.4 and bloom a little.
- **The Procuratie arcades:** the ceilings of the arches are an emissive band `#ffcc88` × 1.4. The cafés' chairs below catch it.

### 9.5 Monuments (uplight in their own materials, × `lights`)

| Landmark | Light |
|---|---|
| Campanile d'Oro | shaft lit from the base: `#ffd9a0` 1.0 at the bottom, falling to 0.35 at the belfry. The loggia lit from inside, `#ffe2b0` 1.8. The gilded weathervane under a spot, `#ffe08a` 2.5 (it blooms) |
| Basilica delle Cinque Cupole | the gold lunettes glow `#ffc65a` 1.4; the domes in soft `#e8d8c0` 0.5 |
| Palazzo del Doge | the ground-floor arcade `#ffd7a8` 1.2; the upper facade 0.4 |
| San Giorgio | the whole front floodlit `#fff0d8` 0.9 across the Bacino, with its water streak |
| Santa Maria della Bonaccia | dome `#ffe8c8` 0.9 |
| The Dogana's globe | `#ffd36a` 2.2 under a spot (it blooms) |
| The columns' figures | `#ffe2b0` 1.2 spots on the helmsman and the sea-horse |
| The Ponte Grande's shop arcades | warm interiors `#ffcf8a` 1.3 |

### 9.6 Boats and beacons

- **Gondolas:** a small lantern `#ffb060` at the bow, lit at G and N.
- **Vaporetti:** cabin strip `#fff2d8`, and red and green side lights.
- **The training ship:** white masthead lights. On N it is dressed overall with 60 rigging lights.
- **Beacons:** see 8.6.

### 9.7 Signs (fictional names only)

Venice has little neon. Its signs are small, warm and backlit, with a few neon scripts on the busier waterfronts. Each is a canvas-drawn sign texture with emissive × `lights`, as a small prop.

| Sign | Where | Style |
|---|---|---|
| **Caffè Bonaccia** | the Zattere café pontoons (ZP) | warm white script `#fff0d0` |
| **Albergo Ca' Serenella** | the Riva palazzi (RE) | red neon script `#ff4a5a` |
| **Vetri d'Aurora** (glass shop) | by the Pescheria (MK) | cyan `#5ad8ff` |
| **Bàcaro del Remo** (wine bar) | Campo dei Remi (CR) | amber `#ffb347` |
| **Gelateria Nuvoletta** | the Riva del Vin (sprint) | pink `#ff7ac8` |
| **Locanda Luna Storta** | a fondamenta near San Lorenzo | warm `#ffd27a` |
| **Stazione** (a generic word) | the station's canopy (RS) | white box sign `#e8f0ff` |

There are no brands and no real business names. Check every name again before the build.

## 10. Soundscape

Everything is procedural first; the baked files are optional. Tests stay silent, because all audio is gated as `main` does.

**Places** (`CityAudio.place`, extending LAYOUT's):

| Route | s | Place |
|---|---|---|
| Laguna d'Oro | 0–320, 1850–2060, 2420–2647 | `lagoon` |
| Laguna d'Oro | 320–864, 1240–1850, 2060–2420 | `canal` |
| Laguna d'Oro | 864–1240 | `piazza` |
| Ponte Lungo | 0–200 | `mainland` (new) |
| Ponte Lungo | 200–1054, 2780–2990, 3350–3474 | `lagoon` |
| Ponte Lungo | 1054–2780, 2990–3350 | `canal` |
| Ponte Lungo | the run-off past 3474 | `piazza` |

`beds: { surf: 0.35, wind: 0.5 }`. The shared `amb_night` (crickets and surf) plays only on `mainland` and `lagoon` at 0.5: the city centre has no crickets.

### 10.1 Beds (12.3 `audio`, Madrid's `CityAudio.extra`)

| Bed | Recipe | Level |
|---|---|---|
| **Lapping** | noise → bandpass 380 Hz, Q 0.7, its amplitude moved by a sum of 0.31 Hz and 0.53 Hz sines, plus a "slap" every 1.5–4 s (60 ms of noise, lowpass 900 Hz, −12 dB) | `canal` 0.10, `lagoon` 0.06 |
| **Open water** | `main`'s surf bed (lowpass 420 Hz) | `lagoon` 0.35; the storm raises it to 0.6 |
| **Murmur** | noise → bandpass 600–2000 Hz with slow random amplitude: a crowd talking | `piazza` 0.04 by day, 0.06 at G and N; plus café clinks (a 3.2–4.1 kHz sine, 40 ms decay) every 2–6 s |
| **Boat engines** | per moving boat: a 42 Hz sawtooth plus 84 Hz, lowpass 300 Hz, with a 3 Hz wobble, placed at the boat, with Doppler | within 250 m |
| **Wind** | `main`'s wind bed | `wind` 0.5; bora × 2.2 with gusts |

### 10.2 Events

| Sound | Recipe | When |
|---|---|---|
| **Bells** | Additive bell: partials at 0.5 (hum), 1.0, 1.2 (minor third), 1.5, 2.0, 2.5 and 3.0 × f, decaying 4 s → 0.6 s, with an 8 ms noise strike. The Campanile d'Oro's big bell at 165 Hz, plus smaller bells at 220, 247, 277 and 330 Hz. Gain `1 / (1 + d / 150)` from (−2, −28), heard within 800 m | Tolls the hour when the race clock crosses one: A 7 at the finish line (19:00), C 6 on lap 1 (s 662), E 5 on lap 2 (s 756), F 12 at s 2118, G 8 as lap 3 starts, N 10 on lap 2 (s 1324), D 7 on the Zattere (s 3018). B crosses 18:00 on the Riva del Vin, 1.2 km away, where it isn't heard. A 5-bell peal for the winner at the line |
| **Gulls** | FM chirps: carrier 1800–2600 Hz gliding down 600 Hz over 0.35 s, 7 Hz vibrato, 2–4 calls a burst | every 6–15 s on `lagoon` |
| **Pigeons** | wing claps: 20 bursts of 8 ms noise at 14 a second, bandpass 1.2 kHz | when a flock bursts up (8.1); coos (380 Hz sine with 5 Hz vibrato, three parts) while idle |
| **Gondola creak** | a noise impulse through a resonant bandpass, 900 Hz, Q 12 | every 5–12 s on `canal`, low |
| **Vaporetto horn** | two tones, 220 and 277 Hz square waves, lowpass 1.2 kHz, 1.2 s | at the pontoons (VP) on G |
| **Thunder** | Madrid's `flash` ask | E |
| **Drains gurgling** | bubbling bandpass noise at 500 Hz, random 0.2–0.6 s blips | H, in the Piazza |
| **Fireworks** | a low thump (sine 50 → 30 Hz plus noise lowpassed at 300 Hz), arriving after distance / 343 m/s (about 1.2 s), then crackle (highpassed noise bursts) | N, at −18 dB under the engines |

### 10.3 Optional baked streams (made offline by `scripts/gen-sfx.ts`, never at run time)

| Id | Length | Prompt |
|---|---|---|
| `amb_venice_canal` | 20 s loop | "Narrow Venetian canal ambience in the evening: water lapping gently against old stone walls and wooden mooring poles, a small boat's hull knocking softly, distant footsteps on stone, faint far-off church bells, swallows. No music, no voices." |
| `amb_venice_lagoon` | 20 s loop | "Open lagoon waterfront ambience: wide calm water slapping a stone quay, distant motorboats and a waterbus passing, seagulls calling, a light sea breeze, a faint crowd murmur far away. No music." |
| `sfx_bell_toll` | 6 s | "One deep bronze church bell struck once in an open stone square, a long resonant hum fading slowly. No other sounds." |

- **Size:** `main`'s format is mp3 at 44.1 kHz and 128 kbps, so 320 + 320 + 96 KB = 0.74 MB, loaded after the first frame.
- **Without them:** the procedural beds play. With them, the beds drop to 0.25, as `main` already does for `amb_coast`.

## 11. Cost by quality preset

| Item | Draw calls | Low | Medium | High | Ultra |
|---|---|---|---|---|---|
| `tree` + `barena` kinds (measured, 3.5): meshes, mean (max) | per cell | 1–2 (9) | 3–4 (15) | 4–5 (18) | 5–6 (19) |
| ... triangles, mean (the sprint's grid frame) | | 2.3–2.8k (22k) | 8.2–8.7k (43k) | 13–14k (76k) | 15–16k (76k) |
| Quay furniture (3.4) | 0: in the quay mesh | piles only, about 8k | about 20k | about 20k | about 22k |
| Fixed cypresses (3.3) | 0–2 | 7.3k + 1.4k | 7.3k + 1.4k | same | same |
| Oleander pots | 1 | off | 2k | 2k | 2k |
| Birds (8.1) | 1 | × 0.4 | × 0.7 | × 1 | × 1.3; 116 birds × 8 = 0.9k triangles at × 1 |
| Mist sheets (D, E, H only) | 1 | 8 | 24 | 32 | 40 |
| Lamp glows (dusk and night) | 1 | 120 | 250 | 250 | 250 |
| Lamp streaks (dusk and night) | 1 | 24 | 64 | 96 | 96 |
| Wakes | 1 | off | 6 boats | 8 | 10 |
| Low horizon ring (5.5) | 1 | on | on | on | on |
| Rainbow (E) | 1 | on | on | on | on |
| Fireworks (N) | 2 | 1,000 sparks | 2,500 | 4,000 | 5,000 |
| Acqua alta film and passerelle (H) | 2 | film only | both | both | both |
| Piazza stripes (2.2) | 0: in the stone mesh | | | | |
| Skyline haze (5.4) | 0: LAYOUT's skyline mesh | | | | |
| Canal mask (4.2) | 0 | 8 m per px, 120 KB | 4 m, 481 KB | 4 m | 2 m, 1.9 MB |
| Canvas textures (glow 64², streak 32 × 256, foam 128², mist 256², quay atlas cells) | | under 1 MB of GPU memory | | | |
| Audio | CPU only | procedural; optional files 0.74 MB, lazy | | | |

**A typical Medium race frame** adds these over LAYOUT's buildings:
- tree and barena 3–4 draw calls;
- cypresses 0–2;
- birds 1;
- the ring 1;
- wakes 1;
- at dusk and night, glows and streaks 2;
- event extras 1–2.

That is about 8–11 draw calls and 32–41k triangles: the trees and barene 8–9k, the quay furniture about 20k, the cypresses up to 8.7k (on the sprint's mainland), oleanders 2k, birds 0.9k.

**Against LAYOUT 4.6:** LAYOUT's scatter plan (moorings as a kind, barene in both bands, 0.45 on the mainland) measured 13 meshes on average on Medium on the circuit and 16 on the sprint (31 at the grid, with 311k triangles there), against 3 and 4 here (`atmo/measureLayout.txt`). The moorings alone were 9.4 and 8.7 meshes on average. So Venice's atmosphere layer, with its extras, costs about the same draw calls as LAYOUT's scatter alone, and far fewer triangles.

**Low** keeps all the signatures (rainbow, lamp streaks, mist and fireworks at reduced counts). It drops the barene (as LAYOUT says), the boats on the moorings, the wakes and the oleanders.

**Downloads:** no new files are needed. The optional streams add 0.74 MB after the first frame.

## 12. Changes proposed to LAYOUT.md and the framework

### 12.1 To LAYOUT.md

| Item | Proposed change | Why |
|---|---|---|
| 4.5 `CitySky.fogScale` 1.2 | **1**, with the density in each key (5.1) | LAYOUT's 1.2 fogs the 2.2 km skyline by 93–98% at sunset |
| 4.5 tints at 18.0 and 19.0 h | **Folded into 17.9 and 18.9**; 18.9's zenith `#4a5c9c` | no inserted keys |
| 3.4 `CityWater` | **`calm: 0.1, wind: 0.42, roughness: 0.1`** | calm and wind were inverted |
| 4.5 `mooring` kind | **Quay furniture merged into the quay mesh** (3.4); Venice uses five kinds | saves about 9 draw calls on Medium |
| 4.5 `barena` | **The far band only** (150 m or more from the road); off on Low | the near band adds 779 tufts at density 1, and 3.8 barena meshes on average on the sprint on Medium against 1.0 (measured) |
| 3.1 `biome` | **Add `lagoon`** (water outside the canals) **and `park`** (the villa's grounds); add `garden` boxes for the Giudecca's back strip (z > 468), the Giardini di Castello (x 700…950, z 20…125) and Sant'Elena (x 950…1040, z −60…60) | where the greenery is |
| 3.1 `trees` | **Park 0.18; mainland 0.3 in groves and 0.03 elsewhere** (not 0.45) | the sprint's grid frame on Medium drops from 295k to 43k triangles (measured) |
| 4.5 `tree` kind | **Broadleaf only** (plane, lime, fig, poplar). The cypresses become fixed instanced groups (3.3) and the umbrella pines join the skyline mesh | a stretched broadleaf can't pass for a cypress; the cypresses LAYOUT names (the villa's avenue, the Isola del Faro) stand in fixed places |
| 3.1 `paint` | As 2.2: trachyte on every paved biome, not only campi; the Piazza's stripes become a decal mesh | the engine's worn-dirt verge would show along every street; 0.5 m stripes are finer than the terrain's vertices |
| 4.4 backdrop | **Add `profile: 1.3, snowline: 0.77, haze: [0.94, 0.55], segments: [48, 96]`**; snowline as a share of the crest (2,300 m of 3,000) | the framework's required fields |
| 4.4 west "flat silhouette band" | **The low horizon ring** with the Euganean crest table (5.5) | where the sunset sun sinks |
| 2.10 sunset sweep "about 18.6 → 19.1" | **18.55 → 19.0** | the engine's moon swap at about 19.0 would pop the light blue on lap 3 |
| 4.5 `CityAudio.place` | **Add `mainland`** (sprint s 0–200) **and the run-off as `piazza`**; `beds: { surf: 0.35, wind: 0.5 }` | 10 |
| 4.6 budget | Add the atmosphere extras (11): about 8–11 calls, offset by the mooring move | |

### 12.2 Venice only, inside the framework

- `sky.ts`: keys, `lamp` and `alpenglow`.
- `land.ts`: `biome`, `trees` and `paint`.
- `kit.ts`: `ground`, `pick`, the five kinds' shapes and radii. LAYOUT's bands stay.
- `index.ts`: `water`, `backdrop`, `audio`.
- `art.ts`:
  - the tree and barena shapes;
  - the fixed cypresses and oleander pots;
  - the quay atlas cells and the quay furniture (with LAYOUT's `quays.ts`);
  - the Piazza stripes;
  - the skyline haze material and the far greenery silhouettes;
  - the low ring;
  - the birds, mist sheets and wakes;
  - lamp glows, lamp streaks, beacons and the lighthouse cone;
  - the rainbow, fireworks, acqua alta film and passerelle;
  - the monuments' uplight terms, signs and window fractions.
- **The art extras that belong to one event** (rainbow E, film H, fireworks N) switch on from the event. If the framework's art hook doesn't receive the event, add `EventDef.extras?: string[]` (for example `['acquaAlta']`); without it they stay off.

### 12.3 Needs the lead (engine changes), each with a fallback

| Tag | Change | Used in | Without it |
|---|---|---|---|
| `water` | `SceneryKit.water?: string[]`: kinds `pick` may return on water (`h < 1`), placed at the sea level | `barena` (3.2) | the art module's per-800 m barene meshes (3–4 calls, about 4k triangles) |
| `canal` | `CityWater.canal?: { colour, scale, roughness, facade }` plus a mask from the city (4.2) | glassy canals reflecting the facades | one water style everywhere |
| `fogBase` | `Atmosphere.fogBase`: the density before the weather multiply, one line in `evaluate()` | the skyline's mist rule (5.4) | skyline at 0.5 × the total density, so the dawn mist hides it |
| `wind` | `WeatherKey.wind?` (0–1): water normal scale, tree and laundry sway, the wind bed | bora F, sirocco H (7.3, 7.4) | `cloud: 0.25` |
| `storm` | `CitySky.storm?` colours (Madrid's) | E, H (5.1) | `main`'s `STORM` |
| `flash` | lightning and thunder (Madrid's) | E | no lightning |
| `stagger` | pools on both sides and staggered for `side: 0` (Madrid's) | the causeway and the Piazza (9.1) | pools on one side |
| `road` | a city road tint, Venice `#5d5a55` (Madrid's) | 2.4 | the shared asphalt |
| `paving` | a stone-joint detail (a canvas 256² tile of running-bond blocks, 0.9 × 0.45 m) on paved biomes and the road | 2.2, 2.4 | blocks of tone only |
| `audio` | `CityAudio.extra?(ctx, bus)` (Madrid's) | 10.1, 10.2 | surf and wind beds, plus the optional streams |
| `fogFloor` | `fogDensity = max(fogDensity, 1.55 / far)` | the water's far edge on Low (5.3) | `main`'s faint seam, as on the coast |

None is needed for Venice to work. In order of value for the look: `canal`, `water`, `fogBase`, `wind`, `audio`. The rest are polish.

**Tests to add** (silent, no browser):
- the tints' hours all exist in the shared `KEYS`;
- the skyline at 2.2 km is fogged 45% or less at 17.9 (5.4);
- recipe E's lap-3 glide: the rainbow's top is 18–26° up and its bearing within 25° of the nose;
- recipe D at s 800: the sun is within 1.5° of the Campanile's bearing;
- the canal mask is 1 at the Grand Canal's centre (−328, 40) and 0 in the Bacino (0, 250);
- no audio node is created in tests.

## 13. Scratch scripts

All are in `docs/cities/venice/atmo/`. Run them from the repo with `cd /home/user/driftwing-gp && node_modules/.bin/tsx <file>`. They import LAYOUT's sim in `../sim` and `three` through a `node_modules` link to the repo's.

| Script | Output | What it measures |
|---|---|---|
| `sun.ts` | `sun.txt` | sun and moon elevation and bearing along both routes for recipes A–F; moon yaws; the dawn alignment |
| `dawn.ts` | `dawn.txt` | recipe D at 6.3 → 7.1 (the sun on the spire at s 800) and recipe A's end at 19.0 |
| `measure.ts` | `measure.txt` | the fog table; the scatter cost per preset (tree and barena kinds, quay-furniture moorings); water areas and the mask bake; lamp counts; recipe E's rainbow |
| `coastBase.ts` | `coastBase.txt` | the baseline: the current coast routes' scenery meshes and instances per preset with the engine's own `placeScenery` |
| `tints.ts` | `tints.txt` | derives 5.1's tints from the full key table and `tod.ts`'s shared keys |
| `measureTrees.ts` | `measureTrees.txt` | `measure.ts` with LAYOUT's tree densities (mainland 0.45, villa grounds 0.6) |
| `measureLayout.ts` | `measureLayout.txt` | `measure.ts` with LAYOUT's whole scatter plan (also moorings as a kind and barene in both bands) |
| `check2.ts` | `check2.txt` | car headings along both routes, the firework barges' bearings and water check, the canal-mask test points |
| `check3.ts` | `check3.txt` | the fixed cypress spots are all on land |
