# Chomolungma, High Himalaya: landmarks and architecture

7 December 2026. Design only: nothing in `/home/user/driftwing-gp` has changed. This file is the landmarks and architecture
part of the Everest city. It follows:
- `LAYOUT.md` (names, coordinates, routes, glides, the placement map in §4);
- the city framework in `docs/cities/FRAMEWORK.md` §1;
- `ATMOSPHERE.md`, written alongside: it owns the six scenery kinds, barriers, snow poles, lights, the cloud deck, the
  plume's shader and the cave's light. This file builds every object it doesn't, and the geometry the two share.

Where this file changes `LAYOUT.md` or `ATMOSPHERE.md`, §0.3 and §0.4 say what and why.

**Prototypes** are in `lm/` next to this file. They build the massif and every kit from primitives with three.js 0.187,
count triangles, check sightlines and render flat-shaded previews:

```
cd docs/cities/everest/lm
npx tsx massifMesh.ts     # the massif backdrop at three LODs, its triangle counts and the grid's skyline -> out/massif_*, out/plume_*
npx tsx sight.ts          # summit sightlines with the new massif (terrain without the massif in front)
npx tsx kits.ts           # every prop kit: LOD0/LOD1 triangles and size
npx tsx start.ts          # the start area composed -> out/start, out/fg_start
npx tsx cave.ts           # the cave shell, formations, the Sky Gate arch and the Sky Ring -> out/cave
npx tsx scene.ts          # terrain wedges for previews -> out/fg_*
python3 render.py '{"bases":["out/massif_medium","out/plume_medium","out/fg_grid","out/start"],"eye":[0,104.6,36],"target":[0,160,-1500],"fov":60,"out":"out/x.png","hour":"dawn"}'
```

(`2>&1 | grep -v -i "deprecat\|^Replace\|^(Use"` hides three.js's deprecation noise.)

**Previews** (all in `lm/out/`; flat-shaded painter's renders with no textures: they check silhouette, proportion and
framing, not the final look; the foreground is uncarved terrain, so roads and cuts are missing):

| File | What it shows |
|---|---|
| `v_grid.png` | the first frame: the front row's chase camera at dawn, the summit and its plume in the window under the start gantry, the White Chorten, the kani gate, the prayer-wheel bays |
| `v_grid_tele.png` | the same from the grid through a 16° lens: the pyramid, the Yellow Band, the South Summit step, the col, the Wall |
| `v_skygate_inside.png` | the signature moment: from the exit passage, 25 m before the Sky Gate arch, the summit centred in the ice doorway with the Sky Ring under it |
| `v_skyring.png` | on the glide, 18 m before the Sky Ring: the summit sits in the ring's top arc, the West Spire left, the Wall right |
| `v_mouth_wide.png` | from the cave mouth at 70°: West Spire, summit, Wall |
| `v_col.png` | from the Roof Col at noon |
| `v_lantern.png` | the Lantern from the Pilgrims' Straight, looking back south |
| `v_start.png`, `v_gompa.png`, `v_chorten.png` | the start village, the gompa and the White Chorten close up (rendered before the gantry was made taller, §12.1) |

---

## 0. In one page

### 0.1 What makes it read as Everest

1. **The pyramid.** A dark, wind-scoured rock pyramid with two steep front faces split by a buttress, a small snow cap,
   a **pale ochre band** across its upper third, and a **plume** torn off its lee side. The right skyline steps down to a
   **South Summit**, falls to a **col** and rises into a **wall**. Nothing else in the tour has this shape.
2. **The frame.** A serrated, fluted ice **Wall** on the right, a steep fluted **West Spire** on the left, and behind the
   start, a **horn with two arms and a hanging glacier** (the Lantern). Each is a real Khumbu idea, stylised and renamed.
3. **Prayer flags everywhere.** Five colours in a fixed order (blue, white, red, green, yellow), on strings from every
   finial, mast, gantry and chorten. About 3,300 flags, one draw.
4. **Whitewashed Buddhist architecture:** a gompa with battered walls, a maroon frieze and a golden roof; a white
   chorten with a stepped gold spire; mani walls; prayer-wheel bays; a kani gate. Always on the driver's right (the kora).
5. **Stone and tin villages, and an expedition camp:** tea-house lodges with painted window frames and coloured tin
   roofs; 80 orange and yellow tents on levelled stone platforms; yaks.
6. **Ice you can drive inside:** pinnacles, seracs, a crevasse with a ladder, an icefall with headlamps at night, and the
   turquoise **Blue Cathedral** that opens through the **Sky Gate** onto the mountain.

### 0.2 The heroes

| Hero | Where | What it is | Cost on Medium |
|---|---|---|---|
| **The massif**: the summit, the Wall, the West Spire, the Lantern | backdrop, 2.7–6 km | one mesh drawn behind everything (framework backdrop kind `'massif'`), ridge-aligned grids, painter-sorted, with a plume | 4,845 + 144 triangles, 2 draws |
| **Windhorse Gompa** with its compound and prayer-wheel colonnade | (64, 36), right of the grid | a generic Sherpa monastery: terrace, courtyard, cloister wings, assembly hall, golden roof | about 5.6 k triangles at LOD0, in the start zone's 1 draw |
| **The White Chorten** | (27, −96), s 156 | a 19 m stupa with a 13-ring gold spire and painted eyes | 1,600 at LOD0 |
| **The Blue Cathedral and the Sky Gate** | sprint s 3254–3660 | the cave shell, 720 formations, ice columns and falls, and the 30 × 23 m ice arch the glide bursts out of | about 22 k triangles, 6 draws, no shadow pass |
| **Base camp** | x 215–330, z −820 to −1150 | 80 tents on stone platforms, mess domes, the puja altar and its 14 m mast, the helipad | about 13 k triangles, 6 draws |

Measured: from the front row the summit's top 330 m shows above the spur's saddle at 10.3° (LAYOUT: 329 m); from the cave
mouth 849 m (846) at 16.1°; from the Roof Col 883 m (859) at 18.2°. Golden hour lights the south-west face gold and leaves
the south-east face blue, as LAYOUT §1 wants.

### 0.3 Changes proposed to `LAYOUT.md`

| # | `LAYOUT.md` says | Proposed | Why |
|---|---|---|---|
| L1 | The summit: `pyramid((−80, −6000), 1,200 m, slope 0.78, faces 135/235/0, rough 50)`. The Wall's first point (230, −5830, 700), its high point (700, −5560, 960). | **The hero massif of §4:** the same summit point; four faces with their own slopes (SW 54.8°, SE 51.6°, back faces 31–32°); a SE ridge with a notch, a South Summit and the step down to a **South Col at (420, −5735, 740)**; a West Shoulder; a snowy plinth with buttresses. The Wall starts at the South Col and its high point rises to 975 m. | The old 38° three-sided pyramid read as a snowy volcano from the grid. The real mountain's signature is two steep front faces, the South Summit step and the col (`v_grid_tele.png`). Every sightline in §4.9 stays within 1 % of LAYOUT's, except the Roof Col's (883 m in view, was 859). |
| L2 | West Spire: faces 20/140/260 at slope 1.05. | Faces **110 / 205 at slope 1.45 and 325 at 1.2**, concavity 3,000, with fall-line flutes. Same centre and height. | Two faces turned to the route give a lit face and a shadowed face, like a real fluted Himalayan spire; the old one showed a blunt edge. Steeper and narrower, so it frames the summit without competing (`v_mouth_wide.png`). From the Roof Col its top is 15.8° up at bearing 300 (LAYOUT: about 16°). |
| L3 | The Lantern: a pyramid (faces 60/180/300, slope 1.35). | A **horn** (four faces at 60–62°) on a broad base, **two arms** curling north, and a **hanging glacier** 132 × 40 m on its north face. Same centre and height. | The arms and the hanging glacier are what make the idea read; a three-sided pyramid read as a fourth generic peak (`v_lantern.png`). |
| L4 | `naturalHeight` includes the massif. | **`Land.height` excludes the massif; a new optional `Land.viewHeight` includes it**, for check-world's sight-line rule (f), the horizon scripts and ATMOSPHERE's valley-shade march. The massif's height functions move to a pure `src/cities/everest/massif.ts`. | The massif is drawn once, as the backdrop. The far terrain ring then draws only the basins under the cloud deck there, so nothing is drawn twice and no footprint seam is possible (§4.10). |
| L5 | Ladder bridge across the crevasse at (50, −1820). | **(−98, −1829)**: 3 ladders lashed end to end across the crevasse's 10 m-wide west end. | At (50, −1820) the crevasse is about 46 m wide; real ladder crossings span at most about 10 m. Still in view on the Crevasse glide, 264 m to the left. |
| L6 | Three prayer-flag lines across the Sky Rift at x 205–230. | Keep the lines at x 205 and 230; the middle one becomes the **Rift Bridge**: a flag-hung suspension footbridge at x ≈ 217 from rim (z −2947) to rim (z −3005), 58 m, with stone towers. | A bridge reads as a place people walk, and gives the glide's right side a strong horizontal 60–69 m away (rule a: 8.6 m). |
| L7 | Gompa 48 × 40 m, 24 m tall; colonnade x 18, z 80 to −8. | Same footprint. The gompa stands on a **3.5 m stone terrace** with a 12 m-wide stair (so its finial is 27 m above the road-side ground); the compound wall is **2.2 m**; a flagstone path runs from the gate gap (z 14–25) to the stair. The colonnade is **7 bays**: 3 north of the gate (centres z −1, 5, 11) and 4 south of it (z 31, 41, 51, 61). | From the grid the old 2.6 m wall hid the gompa's lower storeys (`v_gompa.png`). |
| L8 | Start and finish gantries: timber, hung with prayer flags. | Tall and slender: posts 11.8 m, the board's underside **8.5 m** over the road, flags along the beam's top. | A board at 6–7 m hid the summit from the front row's chase camera (12 m behind the line and 4.7 m up, it sees the summit's top 9.6° up). `v_grid.png` shows the window open. |
| L9 | Sky Gate gate sign: the game's wing-gate sign. | The gate dress `'himal'` (§12.2). At the Sky Gate the sign hangs from the arch's crown on a timber board, with no posts. | The arch already frames the gate; posts inside a 30 m doorway would clutter it. |

Everything else in `LAYOUT.md` §2.3 and §4 stands: centres, sizes, sides and clearances.

### 0.4 With `ATMOSPHERE.md`

| Topic | ATMOSPHERE | This file | Resolution |
|---|---|---|---|
| Backdrop `'massif'` (its P1-b) | a 30–40 m grid of `Land.height` over two footprint rectangles, about 35 k triangles on Medium; the far ring skips chunks in the footprints | ridge-aligned grids from the hero functions, culled for the route's viewpoints and painter-sorted: 2.3 k / 4.8 k / 9.5 k triangles; `Land.height` without the massif (L4) | Same kind, same drawing (z = w, renderOrder −9, haze `'fog'`, alpenglow `#ff8a7a`, env copy); this file's builder. A rectangle's edge would cut the West Spire's foot (it reaches z −3,500), and the crests would be 30 m staircases. |
| Massif colours | snow above 420 m; black granite on steep faces; a pale band at 980–1030 m | ATMOSPHERE's four hexes, plus firn, ice and a grey band of this file's; the band split into a grey band (978–1010) under the pale band (1010–1048); fall-line flutes; serac bands; a mist skirt below 140 m | refinement (§4.7) |
| Plume | two crossed ribbons from (−80, 1185, −6000), 2.2 km toward 100°, fbm shader | ATMOSPHERE's plume; optionally rooted 20 m east of the top (§4.8) | ATMOSPHERE's |
| Pinnacle Slalom | "the 40 hero pinnacles reuse the `serac` kind" | its material, colours and gloss, with a taller blade mesh (a 3 m block scaled to 15 m is a fat barrel) | one InstancedMesh, ATMOSPHERE's ice material |
| Barriers, snow poles, lights, lamp zones, the cave's light | owned there | this file supplies the lamp-post kit and the emissive cells | ATMOSPHERE's |

### 0.5 Budget, in short

Static kits merge into nine zones (two materials, an LOD chain each). Repeats are instanced: flags, prayer wheels, tents,
barrels, yaks, pinnacles, seracs, stalactites, stalagmites, lamp posts. Everything is painted on canvases at load:
**0 MB of assets**, about 70–90 kB of minified code.

| View (Medium) | Draws (main + shadow) | Triangles | LAYOUT's allotment |
|---|---|---|---|
| Grid | 9 | about 27 k | about 20 draws, 80 k kits + backdrop |
| Base camp | 13 | about 22 k | "4 draws for tents and flags" |
| Glacier | 9 | about 12 k | |
| Cave | 6 (no shadow pass) | about 22 k | 35 k shell + 24 k stalactites |
| Sky Gate and the Roof Col | 7 | about 13 k | |

---

## 1. Fit with the city framework (`japan/DESIGN.md` §1)

**Files** (all under `src/cities/everest/`):

| File | Holds |
|---|---|
| `massif.ts` (pure) | the hero height functions of §4 (from `lm/hero.ts`); `land.ts` imports it for `viewHeight` |
| `kit.ts` (pure) | `props.sizes`, `props.fixed` (every landmark below), `props.wants` (lamp posts on `lampZones`, cairns, kicker poles), `brands: []`, the gate dress, gantry colours, road end |
| `art.ts` | re-exports `art/*.ts` |
| `art/atlas.ts` | paints atlases A (and its emissive and ORM twins) and F (§2.3) |
| `art/materials.ts` | `M_HIMAL`, `M_CLOTH`, `M_MASSIF`, the additive shaft material; ice comes from ATMOSPHERE's `M_ICE` and strata |
| `art/massif.ts` | `backdrop(quality)`: the massif's geometry (§4.6) |
| `art/religious.ts`, `art/village.ts`, `art/camp.ts`, `art/ice.ts`, `art/cave.ts`, `art/furniture.ts` | the builders, `(lod) => Kit`, merged per zone (§3.2) |
| `art/flags.ts` | flag strings → one InstancedMesh |

**CityKit:**

```ts
kit: {
  scenery: everestScenery,                     // ATMOSPHERE §3: juniper, rhodo, tussock, boulder, serac, snowrock
  props: { sizes: PROP_SIZES, fixed: FIXED, wants: everestWants, brands: [] },
  barriers: ATMOSPHERE_BARRIERS,               // stone, snow, ice, wood (ATMOSPHERE §2.4)
  snowPoles: true,
  gate: { dress: 'himal' },                    // §12.2
  gantry: { colours: ['#a8261c', '#6c1e18'] }, // red beam, maroon cap, on timber posts (§12.1)
  roadEnd: { style: 'gate', extras: ['heap', 'blocks'], colour: '#6b4a2e' },
}
backdrop: { kind: 'massif', haze: 'fog', alpenglow: '#ff8a7a', ref: [150, 200, -1500] }  // §4.6
```

**`BackdropDef` gains** `kind: 'massif'` and an optional `ref` (the sort point). The geometry comes from
`cityArt(id).backdrop(quality)`, so `backdrop.ts` only supplies the shared material and drawing; `height`, `radius` and
`segments` are unused for this kind.

**`TunnelDef` dress** (LAYOUT §6 item 3): the shell's cross-sections and formations in §9. The TunnelDef carves, clamps
the camera and switches the light (ATMOSPHERE 7.4); this file gives the shapes.

**Ramps and rings:** `RampSite`/`RampDef` dress per kicker (§7.3, §8.2, §9.4); `RingSite` dress (§12.3).

**check-world rules** (framework §1.9), and where they bite here:
- **(a)** 4 m from any corridor edge, 8.6 m from any glide line: every fixed prop. Tightest: the hairpin chortens (4.4 and
  4.5 m), the Sky Gate balcony (5.1 m), the colonnade (6.0 m).
- **(b)** under a glide: nothing. The crevasse's ladder is 264 m from the Crevasse glide; the Rift Bridge 60 m from the
  Sky Gate glide.
- **(c)** spans: the two gantries (underside 8.5 m ≥ 6.5) and the Sky Gate arch (jambs 9.6 m from the glide line;
  soffit about 21.9 m over the road, icicle tips 17.2 m).
- **(e)** landmarks over 10 m keep 20 m from glide lines and ramp flights: the darchors, the puja mast, the ice columns
  (none within 80 m of a flight).
- **New city rule, `sacred`** (in `tests/cities/everest.test.ts`): every item tagged `sacred` (chortens, mani walls,
  wheels, the gompa, darchors) stands on the driver's right of the sprint, and on the outside (the right) of the
  circuit's left-hand bends; none is on a ramp, in a glide band, breakable or a ramp itself. Every flag string's segments
  stay outside the corridor unless the string belongs to a gantry.

---

## 2. Look: palette, materials and atlases

### 2.1 Palette (sRGB)

| Name | Hex | Used for |
|---|---|---|
| whitewash | `#efe9dc` | gompa, chortens, lodges, kani gate |
| lime | `#e6dfcf` | aged whitewash, yak horns |
| maroon | `#6c1e18` | brushwood frieze, gantry cap, monks' robes |
| temple red | `#a8261c` | pillars, doors, beams, gantry beam |
| gold | `#d6a63a` | roofs, spires, finials, banners (metal 0.9, roughness 0.35) |
| ochre | `#c48a3a` | chorten trim |
| tin green / tin blue / tin red | `#3f7b5a` / `#4d7f8c` / `#9b3b2a` | roofs |
| window blue / window green | `#2f5f8f` / `#3f8f4f` | window frames |
| stone / dark stone | `#8b8174` / `#6a6158` | terraces, mani walls, platforms |
| timber / dark timber | `#6b4a2e` / `#3e2a1b` | posts, decks, stands |
| tent orange / tent yellow | `#e8742a` / `#efc23a` | base camp |
| barrel blue | `#3b7fc4` | barrels |
| yak black / yak hair | `#2a2320` / `#3a302a` | yaks, black tent |
| aluminium / rope | `#b8bec6` / `#d9c27a` | ladders, cables / ropes |
| flags | `#2f6fc0`, `#f3f1ea`, `#c8392b`, `#3f8f4f`, `#efc23a` | blue, white, red, green, yellow, always in that order |

The massif's palette is ATMOSPHERE's (§4.7). Ice is ATMOSPHERE's (its 4.5 and 4.6).

### 2.2 Materials

| Id | Material | What | Notes |
|---|---|---|---|
| **A** | `M_HIMAL`: `MeshStandardMaterial`, vertex colours | every opaque kit | `map` atlas A (512²), `emissiveMap` (same layout; ATMOSPHERE §9's radiances × `lights`), `metalnessMap`/`roughnessMap` from one ORM canvas (gold and tin cells metallic). An `aSnow` vertex attribute (0–1, set on upward faces at build) mixes in snow `#eef2f6` by `aSnow · uSnowCover`, with `uSnowCover` 0.35 on dry events and 0.9 in snow events. Instanced variant for wheels, tents, barrels, yaks, lamp posts. |
| **F** | `M_CLOTH`: double-sided, `alphaTest` 0.5 | prayer flags, banners, ladder rungs, the bridge's deck mesh | atlas F (256 × 128, 8 cells); an `aCell` instance attribute picks the cell, `aPhase` the sway phase; the free edge sways with ATMOSPHERE's shared wind. "Lit through": emissive = map × sun colour × 0.25 × max(0, −N·L). |
| **I** | ATMOSPHERE's `M_ICE` | pinnacles, seracs, the snout, kicker ice, the Sky Gate arch, ice columns and falls | the cave's copy takes `uCaveGlow` (1 inside the cathedral) |
| **S** | ATMOSPHERE's cave strata | the cathedral shell | the TunnelDef's |
| **M** | `M_MASSIF` | the backdrop | §4.7 |
| **G** | additive `MeshBasicMaterial`, `depthWrite: false` | the cave's light shafts; the Sky Gate's under-glow | |

### 2.3 Atlases (painted on canvases at load; no files)

**Atlas A**: 512 × 512, 8 × 8 cells of 64 px, a 2 px gutter in each cell:

| Row | Cells 0–7 |
|---|---|
| 0 walls | whitewash · whitewash with a trapezoid window (black frame, blue surround) · a cloister row of three small windows · the maroon brushwood frieze with gold rosettes · coursed masonry · dry stone · mani stones (carved lotus and wheel shapes; no script) · flagstones |
| 1 timber and paint | the painted beam band (blue, green, red, yellow geometric bands) · red pillar with a bracket capital · red door with gold studs · dark timber · planks · blue window frame · green window frame · glazed panes |
| 2 metal and roofs | gold · gold rings (the 13 rings at LOD1) · corrugated tin green · tin blue · tin red · slate · aluminium · steel cable mesh |
| 3 camp | tent orange · tent yellow · tent red · tent green · tent blue (all with seams and a darker skirt) · mess-dome yellow · canvas · ribbed blue barrel |
| 4 animals and ground | yak black · yak brown · yak piebald · a geometric saddle rug · wall-top slabs · cairn stones · helipad H in a circle · windsock stripes |
| 5 sacred and signs | painted eyes (two eyes and brows; no numeral nose, no third eye) · a geometric mandala (circles and squares only) · an eight-spoked wheel · a butter-lamp shelf · the game's sign blank (§12) · snow · ice trim · dark rock |
| 6 boards | the four lodge boards from ATMOSPHERE §9 ("Snow Lion Lodge", "Windhorse Tea House", "Juniper Lodge", "Blue Poppy Rest") · crowd-rail banners (plain colour panels) · blue tarpaulin · rope coil |
| 7 | spare |

The emissive twin lights only windows, doors, lamp shelves, tent skirts and lantern glass. Signs are painted, never lit
(ATMOSPHERE §9).

**Atlas F**: 256 × 128, 8 cells of 64 × 64:
- cells 0–4: the five flags, blue, white, red, green, yellow. Each carries an **abstract windhorse** (an original running
  horse in three strokes with a round jewel on its back) in the middle, four corner dots and a frayed lower edge; the
  string is painted into the cell's top 4 px;
- cell 5: a vertical banner for darchors (five stacked colour panels);
- cell 6: the ladder (rails and rungs with transparent gaps);
- cell 7: the footbridge's deck mesh.

No text, mantra or pseudo-script on any cell.

---

## 3. LOD, merging, quality and budget

### 3.1 LOD switching

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| Zone LOD0 → LOD1 | 250 m | 350 m | 500 m | 700 m |
| Zone LOD1 → hidden | 1.0 km | 1.5 km | 2.0 km | 2.5 km |
| Massif | Low mesh (2.3 k) | Medium (4.8 k) | High (9.5 k) | High |
| Flags | strings within 400 m of a route, one string in two | all strings | all | all |
| Prayer wheels | static | static | turning | turning |
| Yaks | 12 | 24 | 24 + a caravan of 6 | 30 + 6 |
| Pinnacles / icefall seracs | 20 / 30 | 40 / 60 | 40 / 60 | 40 / 80 |
| Stalactites / stalagmites | 250 / 60 | 600 / 120 | 900 / 120 | 1,200 / 160 |
| Light shafts in the cave | off | 4 | 4 | 6 |
| Ice columns and falls | 3 / 2 at LOD1 | 3 / 2 | 3 / 2 | 3 / 2 |

The two hero buildings, the gompa and the White Chorten, also have an LOD2 (about 250 and 120 triangles) used beyond
1.0 km on Medium; nothing else needs one, since every zone hides by 1.5 km.

### 3.2 Zones (the merged meshes)

Each zone is one merged geometry per material (A, plus I where it has ice), with LOD0 and LOD1 built at load. A zone
casts shadows; with Medium's 60 m shadow extent, at most one or two zones are in the shadow pass.

| Zone | Holds | Extent | LOD0 / LOD1 triangles |
|---|---|---|---|
| **start** | the gompa (terrace, stair, courtyard, path chortens), the compound wall, 7 colonnade bays (without wheels), the kani gate, 14 lodges, the start gantry, 2 stands, the darchor's cairn, the courtyard mast, the incense stove | x −110 to 95, z −50 to 85 | about 12 k / 4.5 k |
| **pilgrim** | the White Chorten, 31 mani modules, the 2 end chortens, Chorten Corner and its pole | x 15–65, z −90 to −490 | about 6 k / 2 k |
| **yak** | the corral, the black tent, 6 cairns | around (150, −655) and (250, −700) | about 0.8 k / 0.3 k |
| **camp** | 3 mess domes, tent platforms, boundary walls, the puja altar and mast, the helipad and windsock, the crowd rails and banners, the two circuit stands, the Moraine Kicker's dress and banner poles | x 170–335, z −820 to −1230 | about 7 k / 2.5 k |
| **glacier** | the snout's ice cliff and portal (I), the Serac Kicker's dress, the Snout Hairpin chorten, the Crevasse platform, the ladder bridge and pickets, flag poles | x −250 to 200, z −1350 to −1840 | about 3.5 k / 1.2 k |
| **stairs** | the two hairpin chortens, Stairs cairns, the portal frame and lamp shelves, the icefall's ladders and ropes | x −250 to 390, z −1960 to −2500 | about 2 k / 0.7 k |
| **cave** | 3 ice columns, 2 frozen falls, the Sky Gate arch (I); the kicker dress | the tunnel | about 3.4 k / 1.2 k |
| **north** | the Sky Gate balcony, the Rift Bridge, the flag-line poles, the rift-head chorten, the finish gantry, the col platforms, the darchor | x 100–320, z −2895 to −3310 | about 4 k / 1.4 k |
| **west** (circuit) | 20 mani modules round the Mani Sweep, the tarn cairns and poles, the Tarn stand | x −230 to 90, z −490 to −1050 | about 3 k / 1 k |

### 3.3 Instanced kits

| Kit | Placed | LOD0 / LOD1 triangles (production) | Draws | Material |
|---|---|---|---|---|
| prayer flag | about 3,300 (§6.4) | 2 | 1 (all flags in the city) | F |
| prayer wheel | 56 | 40 | 1 + 1 shadow | A |
| dome tent | 60 | 60 / 24 | 1 + 1 | A |
| A-frame tent | 20 | 20 | 1 | A |
| barrel | 40 | 28 | 1 | A |
| yak | 24 (+6) | 200 / 24 | 1 + 1 (two InstancedMeshes, re-bucketed by distance every 0.5 s) | A |
| ice pinnacle | 40 | 42 / 12 | 1 + 1 | I |
| icefall serac | 60 | 24 | 1 | I |
| stalactite | 600 | 18 / 6 | 1 | I (cave glow) |
| stalagmite | 120 | 24 | 1 | I |
| lamp post | about 70 (`lampZones`) | 28 | 1 + 1 | A |
| cairn | about 30 | 40 | in the zones | A |

### 3.4 Budget against `LAYOUT.md`

**The grid (Medium).** Backdrop 1, plume 1 (ATMOSPHERE's), start zone 1 + 1 shadow, pilgrim zone 1, prayer wheels
1 + 1, flags 1, lamp posts 1. That is 9 draws, plus the crowds' (gameplay). LAYOUT reserved about 8 for the gompa,
colonnade and village, 8 for flags, crowds, chortens and the mani wall, and 4 for sky, deck, backdrop and plume.

Triangles: backdrop 4.8 k, start zone 12 k, pilgrim zone 6 k, wheels 2.2 k, flags 6.6 k (all of them: one
InstancedMesh), lamp posts 1 k: **about 33 k with every flag, 27 k counting the flags in view**. LAYOUT allowed 80 k for
kits.

**Base camp.** Backdrop 1, plume 1, camp zone 1 + 1, dome tents 1 + 1, A-frames 1, barrels 1, yaks 1 + 1 (the pasture behind),
flags 1, lamp posts 1 + 1: **13 draws, plus the Kicker Ring's (gameplay); about 22 k triangles** counting the flags and
yaks in view (camp zone 7 k, backdrop 4.8 k, tents 4 k, flags 3 k, yaks 1.5 k, barrels 1.1 k, lamp posts 1 k).

**The glacier.** Backdrop 1, plume 1, glacier zone 1 + 1 (A and I merged per material: 2 meshes, the I one without
shadows), pinnacles 1 + 1, icefall seracs 1, flags 1: **9 draws, about 12 k triangles**.

**The cave.** Shell 2 (rock bore and ice: the TunnelDef's), stalactites 1, stalagmites 1, light shafts 1, cave zone 1;
the sun is off inside, so no shadow pass: **6 draws**. Shell 4.7 k + stalactites 10.8 k (600 × 18) + stalagmites 2.9 k
(120 × 24) + the cave zone (columns, falls, the arch, drifts, kicker dress) 3.4 k: **about 22 k triangles**, against
LAYOUT's 59 k.

**The Sky Gate and the Roof Col.** Backdrop 1, plume 1, north zone 1 + 1, the arch (in the cave zone) 1, flags 1,
lamp posts 1: **7 draws, about 13 k triangles**.

---

## 4. Hero: the massif

### 4.1 What it must read as

The view this city sells is the real one from the south: a dark pyramid behind and above a ridge, its right skyline
stepping down to a col and up into a great wall. The design keeps the features that make that silhouette recognisable,
in our own geometry:

| Real feature | Ours | Where |
|---|---|---|
| South-west face (in Nepal) and the Kangshung/south-east side | **SW face** (bearing 222, 54.8°) lit gold at golden hour; **SE face** (150, 51.6°) in blue shade | the summit's two front faces |
| The Yellow Band | a **pale band** `#b8a77c` at 1010–1048 m over a **grey band** at 978–1010 m, both wavering ±14 m | across the pyramid's upper third |
| The South Summit and the step | a notch (1,149 m) 140 m from the top, the **South Summit** (1,153 m), then a sharp step to 1,120 m | the right skyline |
| The South Col and the Lhotse face | the **South Col** (420, −5735, 740), then the Wall rising to 975 m | between the summit and the Wall |
| Nuptse's wall | **the Wall**: a serrated ridge with towers, 54° fluted flanks under the crest and 29° snowfields lower | north-east, 640–975 m |
| The summit plume | ATMOSPHERE's plume, rooted on the lee side (§4.8) | streaming east |
| Pumori | **the West Spire**: a steep, fluted, symmetric spire | north-west |
| Ama Dablam | **the Lantern**: a horn, two arms and a hanging glacier | due south, behind the start |

### 4.2 The summit (`summitH`, `lm/hero.ts`)

Bearings are compass bearings; `along(dx, dz, b) = dx·sin b − dz·cos b`.

- **Top:** (−80, 1200, −6000).
- **The pyramid:** `h = 1200 − D / (1 + D/5200)`, where `D = max over faces of slope · along(dx, dz, bearing)`:

  | Face | Bearing | Slope | Angle |
  |---|---|---|---|
  | SW (front, lit) | 222 | 1.42 | 54.8° |
  | SE (front, shade) | 150 | 1.26 | 51.6° |
  | NE (back) | 62 | 0.62 | 31.8° |
  | NW (back) | 316 | 0.60 | 31.0° |

  The steep front faces meet in a buttress pointing down the valley (bearing 186). The gentle back faces give both
  skylines about 30°, the real mountain's proportion from the south.
- **Ribs and gullies:** `26 · (ridgeNoise(x·0.0065 + 3.3, z·0.0021) − 0.45) · smoothstep(60, 420, D)`: none at the top,
  so it stays a clean point; deeper lower down. Seed 8848.
- **The plinth** (the Cwm's head and the Lhotse face's foot): an ellipse, `r = hypot(0.8·dx, 1.15·dz)`,
  `o = max(0, r − 520)`, height `610 − 0.42·o − 0.00018·o² + buttress + 16·(ridge − 0.45)`, with nine buttresses a turn
  (`46·(|sin(9·bearing + 1.7·noise)| − 0.55)·smoothstep(0, 250, o)`). It meets the mist skirt (§4.7) about 1.2 km south of
  the top, where the pyramid's front faces do too.
- **The SE ridge** (a crest polyline, flanks 1.5 on the left and 1.05 on the right):
  (−80, −6000, 1200) → notch (55, −5960, 1149) → South Summit (118, −5938, 1153) → step (175, −5915, 1120) →
  (300, −5830, 905) → South Col (420, −5735, 740).
- **The West Shoulder** (flanks 0.75 and 0.95): (−420, −6040, 905) → (−700, −6020, 895) → (−960, −5980, 872) →
  (−1250, −5900, 760) → (−1600, −5780, 520). A long, nearly level snow hump on the left skyline.
- The summit is the max of the pyramid, the plinth and the two crests.

From the grid (measured on the Medium mesh): the top at 10.17° (bearing −1°), the South Summit step at 9.93° (+1°), the
col at 7.40° (+5°), the Wall's towers at 8.5–8.8° (+7° to +13°), and the West Shoulder at 7.2–7.4° (−6° to −9°). The
spur's saddle in front is at 7.3°, so the pyramid, the step and the col all clear it.

### 4.3 The Wall (`wallH`)

- **Crest:** (420, −5735, 740) → **high point (700, −5560, 975)** → (1150, −5370, 900) → (1700, −5160, 940) →
  (2300, −4900, 820) → (2900, −4620, 640). It heads ESE (111–122°); its right side faces the route.
- **Towers:** along the crest (u = metres along it),
  `58·|sin(0.0125u + 0.9·noise)|⁴ + 22·|sin(0.031u + 2.1)|⁶ − 26`: two periods, so it never looks regular; plus a
  ±26 m jag (ridge noise).
- **Flanks:** concave. 54° (1.38) for the 180 m under the crest, then snowfields at 29° (0.55):
  `drop = d < 180 ? 1.38d : 248 + 0.55(d − 180)`. The valley-side flank reaches the cloud 1.0–1.5 km out.

### 4.4 The West Spire (`spireH`)

- **Top:** (−1650, 880, −4300).
- **Faces:** 110° and 205° at 1.45 (55°), 325° at 1.2 (50°); concavity 3,000; ribs `18·(ridge − 0.45)`.
  Its foot reaches the cloud 0.8–0.95 km out.
- Seen from the mouth: 14.2° up at bearing 308, 2.3 km away; from the Roof Col 15.8° at 300.

### 4.5 The Lantern (`lanternH`)

- **The horn:** top (600, 780, 3500); four faces, linear (no concavity): 352° and 172° at 1.75 (60°), 82° and 262° at
  1.9 (62°). Rib noise ±8 m below 20 m from the top.
- **The base:** `470 − 1.05·max(0, r − 190)` with seven buttresses (±15 m).
- **The arms** (crests, flanks 1.3), curling north toward the start like arms held out:
  - east (on the left, seen from the start): (740, 3485, 525) → (1000, 3420, 492) → (1250, 3300, 432) →
    (1450, 3120, 300) → (1600, 2950, 120);
  - west: (460, 3485, 530) → (200, 3420, 482) → (−20, 3300, 412) → (−200, 3120, 270) → (−330, 2930, 100).
  The east arm runs higher for longer than the west one, so they don't mirror.
- **The hanging glacier:** an ice pendant on the north face, an ellipse centred (600, 3449), 132 m wide and 40 m deep,
  bulging to 710 m: `694 + 16·√(1 − d²)`. From the grid (3.5 km) it is 2.1° wide.
- From the grid: bearing 170, 3.52 km, top 10.9° up; 497 m in view (LAYOUT).

### 4.6 The mesh

**Grids that follow the shapes** (`lm/massifMesh.ts`):
- the summit, the spire and the Lantern on **polar grids**: rings growing geometrically out from the top
  (`ringsTo(rmax, first, k)`; summit to 3,200 m from 14 m with k 1.28, spire to 1,000 m from 16 m with k 1.36, Lantern to
  1,500 m from 8 m with k 1.3), and **spokes on every ridge bearing** (where two faces meet), plus fine spokes in the
  sectors the route sees;
- the Wall on a **strip** along its crest, with a column exactly on the crest and offsets out to 1,500 m on the valley
  side (650 m behind).

So every ridge is an edge of the mesh: the skyline is exact at any LOD, which a square grid of the same size can't give.

**Trim, cull, sort:**
1. Each hero keeps only the triangles where it is the top surface (at least one corner within 0.5 m of `massifH`, the
   max of all four). The four meshes then never overlap.
2. Triangles entirely below y 52 (under the cloud deck) go.
3. Triangles no route viewpoint can see go: the mesh holds 20 viewpoints (the grids, base camp, the kickers, the
   crevasse, the top of the Stairs, the mouth, the glide's apex, the far rim, the Roof Col, the circuit's west road);
   a triangle is kept if its normal faces at least one (`n·d > −0.02|d|`). This removes 35–50 %.
4. The triangles are sorted far to near from the reference point (150, 200, −1500), the middle of the routes, into a
   static index buffer. With back-face culling, that painter's order resolves the remaining self-overlap (the plinth in
   front of the pyramid, the spire in front of the West Shoulder) for the route's viewpoints, since all of them lie on the
   same side of each hero (south of the summit, the Wall and the spire; north of the Lantern), 2.7–6 km away. High and
   Ultra may re-sort from the camera whenever it has moved 300 m (a 9.5 k-triangle sort, about 1 ms), which also covers
   photo mode's free camera.

**Drawing:** `gl_Position.z = gl_Position.w`, `renderOrder −9`, `depthTest: true`, `depthWrite: false`,
`side: FrontSide`, `frustumCulled = false`; a copy in the env scene (the tarn reflects the Lantern, ATMOSPHERE §4.1).
Real terrain, the cloud deck and everything else overwrite it with real depth.

**Normals:** `toCreasedNormals(geometry, 35°)` (three's `BufferGeometryUtils`): smooth across faces and the plinth's
facets, sharp along crests and tower edges.

**Measured** (after trimming and culling):

| LOD | Summit | Wall | Spire | Lantern | Total | Grid spacing |
|---|---|---|---|---|---|---|
| Low | 897 | 475 | 442 | 469 | **2,283** | spokes 12° (fine 4°), rings × 1.8 |
| Medium | 1,832 | 1,089 | 903 | 1,021 | **4,845** | spokes 8° (2.5°), rings × 1.3, Wall step 34 m |
| High (and Ultra) | 3,551 | 1,905 | 1,893 | 2,168 | **9,517** | spokes 5° (1.5°), rings × 1, Wall step 22 m |

Building it at load takes under 75 ms on Medium and 150 ms on High in Node (`lm/timeit.ts`; the scratch builder also
builds an unculled copy for counting, so the real cost is lower). Run it during the loading screen, or in a worker.

### 4.7 Shading (`M_MASSIF`)

**Vertex colours** from the rules below, using the face's gradient g and noise. The hexes are ATMOSPHERE's (snow
`#dfe6ec`, kept under the bloom threshold; black granite `#3f3d3c`; granite `#575350`; the pale band `#b8a77c`) plus
three of this file's: firn `#d3dde8`, blue ice `#b6cde3` and the grey band `#6f6b67`. (The previews use brighter
stand-ins, `#eef3f8` for snow, because their renderer has no tone mapping.)

| Hero | Rule |
|---|---|
| Summit | above 1,188 m: snow cap. g < 0.98 (ridges, shoulders, plinth): snow above 860 m (firn streaks); below, snow with ice serac bands every 90 m. Steep and above 560 m: the pale band at 1010–1048 and the grey band at 978–1010 (both ±14 m of noise), otherwise wind-scoured granite with firn in a few gullies. Steep and lower: rock with firn streaks. |
| Wall | rock on buttresses and the steep band under the crest (g > 1.25); granite or dark rock above 880 m; elsewhere fluted snow with thin blue-ice runnels. |
| West Spire | a snow tip (top 25 m). On the faces, fall-line flutes: `sin(46·bearing + 2.5·noise + 0.004y)` alternates rock ribs (granite above 700 m) and firn runnels; lower, rock buttresses between flutes and serac bands every 80 m. |
| Lantern | the hanging glacier ice-blue at its rim and underside, snow on top; fluted faces with rock ribs (g > 1.5); snow and rock on the arms. |
| All | **the mist skirt:** below 140 m the colour fades to the cloud deck's (`#f1eee9` by day; the deck's key colour at runtime) by y 60, so the foot dissolves into the cloud sea whatever the deck's far extent. |

**In the shader** (cheap, all procedural):
- **Fall-line streaks:** an fbm in the face's own frame (along the fall line × across it, 1:6), darkening snow by up to
  15 % and lightening rock by 10 %, so faces read as fluted at 3–6 km where the mesh can't.
- **A normal perturbation** from the same noise (±8°).
- **Light:** Lambert plus a sun rim; **alpenglow** `#ff8a7a` on the same curve as ATMOSPHERE's terrain; moonlit snow at
  night.
- **Haze:** `'fog'`, the scene's own fog by true distance and height (ATMOSPHERE 5.3); visibility
  `1 − smoothstep(0.5, 0.95, cloud)`.

### 4.8 The plume

ATMOSPHERE 5.6 owns it. One thing to know when tuning it: the plume (renderOrder −8) draws after the massif (−9), and
neither writes depth, so wherever the plume overlaps the mountain on screen it covers it, even where it is behind it. Its
`smoothstep(0, 0.03, u)` fade-in keeps the root soft; optionally, root it **20 m east of the top, at (−60, 1185, −6000)**,
on the crest between the SE and NE faces, so the very point stays clean against the sky and the plume visibly tears off
the lee side. My preview's stand-in (`plume()` in `massifMesh.ts`: 3 layers, 2.6 km toward 099°, widening 10 → 370 m,
sagging 210 m, 48/144 triangles) shows the bearing and sag read well from every viewpoint; the fbm shader makes it wispy.

### 4.9 Sightlines (`lm/sight.ts`: the new massif, with the terrain without the massif in front)

| From | Distance | Top elevation | Foreground | In view (LAYOUT) |
|---|---|---|---|---|
| Grid (front row) | 6.04 km | 10.3° | 7.3° | 330 m (329) |
| Moraine Kicker | 4.85 km | 12.4° | 9.8° | 228 m (228) |
| Cave mouth | 3.13 km | 16.1° | 1.0° | 849 m (846) |
| Sky Gate apex | 3.04 km | 16.5° | 0.3° | 886 m (886) |
| Roof Col | 2.73 km | 18.2° | 0.3° | 883 m (859) |

The Roof Col's foreground is 0.3°, against LAYOUT's 0.8°: with L4 the massif's own foot no longer counts as foreground,
hence 883 m in view. The top 300 m of the pyramid spans 10.3° × 2.8° from the grid, 19.0° × 5.5° from the mouth and 21.6° × 6.3° from the
Roof Col. On the glide, 18 m before the Sky Ring, the summit sits in the ring's top arc (`v_skyring.png`), as LAYOUT §1
promises.

### 4.10 Terrain: `viewHeight`

- `land.height(x, z)`: `everestTerrain`'s ground **without** `massif()` (my `groundHeight`). Within 2 km of either route
  it is unchanged, because the massif lies below the ground there (checked: every foreground horizon in §4.9 matches
  LAYOUT's).
- `land.viewHeight?(x, z) = max(height, massifH)`: for check-world's rule (f), `horizon.ts`, `checks.ts` and ATMOSPHERE's
  valley-shade march.
- The far terrain ring, built from `height`, now draws only basins under the cloud deck north of the Roof Col. A cheap
  extra saving: skip far-ring chunks whose highest vertex is below the deck (y 60).

### 4.11 Originality

Real mountains are allowed, and these are stylised from their general form, not traced from photos, maps or another
game: the numbers above are our own pyramid, crests and noise. The names are ours (the Wall, the West Spire, the
Lantern, the South Summit, the step). No climbing route, camp sign, memorial or person's name appears anywhere.

---

## 5. Windhorse Gompa and the start

### 5.1 The gompa (64, 36), ground 100.7, its front (stair, gate) facing −x, the road

A generic Sherpa monastery in the Tibetan style. Production LOD0 is about 5,600 triangles with the terrace and
courtyard; the prototype (`gompa()` in `kits.ts`) is the 832-triangle massing.

| Part | Recipe (local: x toward the back, z across; y up from the terrace top) |
|---|---|
| **Terrace** | 52 × 44 m, 3.5 m high on the road side (the ground rises behind), walls battered 6°, coursed stone, flagstone top. Front stair: 12 m wide, 14 steps of 0.25 m, two stone cheek walls with white caps. |
| **Courtyard** | 24 × 28 m of flagstones between the cloister wings; a 12 m courtyard mast (darchor) in the middle; two lamp shelves of 40 butter lamps each (atlas cell, emissive; flames are ATMOSPHERE's sprites); a whitewashed incense stove 1 × 1 × 2.4 m with a chimney (ATMOSPHERE's smoke rises from it). |
| **Gate porch** (x −21) | two whitewashed piers 6 m deep, 4 m wide and 7 m tall, centres 8 m apart (a 4 m passage); a lintel over it; the maroon frieze (0.9 m); a painted beam band; a small gilded hip roof 13 × 7.6 m, 2.4 m tall, from 6.7 m. |
| **Cloister wings** (z ±17) | two blocks 24 m long, 6 m deep and 6.5 m tall either side of the courtyard: whitewash with a row of small trapezoid windows (atlas, two storeys), the maroon frieze 0.8 m, green tin hip roofs 25.6 × 7.4 m, 2.2 m tall. |
| **Assembly hall** (x 15) | 18 × 22 m, walls 11.4 m tall battered 0.55 m (2.8°), whitewashed; three rows of trapezoid windows (black frames, blue surrounds); the brushwood frieze 1.8 m (11.4–13.2 m) with gold rosettes. A portico of four red pillars (0.4 m, 5.6 m tall, bracket capitals), the painted beam band 3.6 × 1.1 m and a maroon beam over it; red double doors with gold studs. |
| **Upper shrine room** | 10 × 12 m and 3.2 m tall on the hall's roof (13.2–16.4 m), its own frieze 0.8 m; an up-turned eave skirt in gold (to 17.1 m). |
| **Golden roof** | a hip roof 14.2 × 12.4 m, 3.6 m tall (17.1–20.7 m), its four eave corners raised 0.4 m (a slight flare); four gold victory banners (cylinders 0.45 × 1.9 m) on the roof's corners; on the front parapet an eight-spoked wheel (r 0.85 m) between two kneeling deer (simple blocks); the finial, a gold lathe 3.1 m tall. Its tip is **23.5 m above the terrace**, 27 m above the stair's foot (LAYOUT's 24 m plus the terrace: L7). |
| **Flags** | four strings from the finial to the courtyard's corners (40 flags each), eight from the courtyard mast. |

**LOD1** (about 1,000 triangles): terrace and stair as blocks, the hall, wings and porch as battered boxes with windows
from the atlas, roofs, the finial as a cone. **LOD2** (about 250): the hall, the wings, the golden roof.

**Placement:** right of the grid, 64 m from the road; clearance 20.5 m (LAYOUT). Its axis is z 36; the gate gap in the
compound wall is at z 14–25, so the flagstone path bends from the gate up to the stair; two 3 m chortens stand beside the
path on the walker's right going in.

**Originality:** no real monastery's plan or roofline is copied. It follows the common vocabulary of Tibetan monastic
buildings (battered whitewash, a maroon frieze, a golden roof, a wheel with deer). No statue, deity image, mural or
inscription appears; window interiors are dark atlas cells.

### 5.2 The compound wall and the prayer-wheel colonnade

- **Compound wall:** x 20, from z 25 to 80 and from −8 to 14 (the gate gap at 14–25): 0.8 m thick, **2.2 m** tall,
  whitewashed with a slate cap, a flag string along its top.
- **Colonnade:** 7 bays at x 18 facing the road (yaw π/2): 3 north of the gate (centres z −1, 5, 11, contiguous) and 4
  south of it (z 31, 41, 51, 61). One bay (`wheelBay()`): 6 × 3 m; a whitewashed back wall 3 m tall; a stone plinth
  0.45 m; two timber posts 0.22 m; a red beam; a green tin gable roof 6.4 × 3 m, 0.7 m tall. 160 triangles at LOD0
  without its wheels.
- **Prayer wheels:** 8 a bay, **56**, in their own InstancedMesh: red drums r 0.27 m, 0.72 m tall, with two gold bands
  and painted abstract bands (no script); 40 triangles each. On High and Ultra they turn clockwise seen from above,
  each at its own slow rate, faster for a second when a pilgrim figure passes.
- **Clearance:** 6.0 m (LAYOUT).

### 5.3 The tea-house village (−62, 30), r 40

14 lodges (`lodge()`), each 10 × 8 m, 6 m walls, on a stone terrace footing 11 × 9 m:
- whitewash or bare stone (alternating), blue or green window frames (atlas), a gable roof of green, blue or red tin,
  2.4 m tall, with a stove pipe;
- LOD0 adds a glazed sun room 6 × 3 × 2.2 m on the front and the terrace wall; 300 triangles at LOD0, 32 at LOD1;
- 4 carry the fictional boards of ATMOSPHERE §9 over their doors;
- strings of flags from ridge to ridge (10 strings);
- their windows glow at night (ATMOSPHERE §9).

Placed on terraces stepping down to the road, yawed ±0.3 rad off the slope, at the 14 spots in `lm/start.ts`.

### 5.4 The kani gate (−26, −40), r 5, 11.1 m tall

A chorten gateway over the old foot path (a 2 m flagstone path painted by `Land.paint` from (−26, 60) to (−26, −120)),
not over the road:
- two whitewashed piers 2.2 m wide, 5.5 m deep and 5 m tall, 3 m apart: the passage, 3.0 m wide and 3.6 m high;
- a lintel block 7.4 × 1.4 × 5.5 m from 3.6 m, the maroon frieze 0.6 m, a flat roof at 5.0 m;
- the passage's ceiling painted with the geometric mandala cell;
- a 6.9 m chorten (the chorten kit at 0.62) on the roof.

300 triangles at LOD0. Clearance 11.4 m.

### 5.5 The start gantry, stands and the darchor

- **Start gantry** (0, 24), across the road: §12.1.
- **Start crowds:** east (18, 19.5) at the gompa gate: monks and pilgrims stand on the flagstones (no stand); west
  (−20, 22): the tea-house terrace, a timber stand 8 × 4 m in two tiers (`stand()`, 72 triangles).
- **Darchor** (50, 36), in the compound: a 12 m mast on a stone cairn (r 1.4 m, 1 m tall), a gold finial, a vertical
  five-colour banner 0.6 × 9 m (atlas F cell 5) and four flag strings.

### 5.6 Measured

The composed start area (`lm/start.ts`: the prototype gompa, wall, 7 bays with wheels, the White Chorten, 31 mani
modules, 3 chortens, the kani gate, the darchor, 14 lodges, the gantry, a stand and 12 flag strings) is 15,254
triangles. Production adds detail to the gompa (+4.8 k) and drops the wheels into their InstancedMesh.

---

## 6. The pilgrims' way

### 6.1 The White Chorten (27, −96), ground 102.6, s 156, right of the road

| Part | Recipe |
|---|---|
| Base | four whitewashed steps: 14 × 1.2, 12 × 1.2, 10.4 × 1.0 and 8.8 × 1.6 m (top at 5.0 m); an ochre trim 9.0 × 0.2 m |
| Dome (bumpa) | a lathe, slightly bell-shaped: r 4.25 → 4.35 → 4.3 → 3.95 → 3.2 → 2.1 → 0.9 over 4.2 m; on a gold ring r 4.4, 0.25 m |
| Harmika | 2.7 × 1.9 × 2.7 m, whitewash, the painted eyes on its four sides (atlas cell 40); a gold cornice 3.1 × 0.25 m |
| Spire | 13 gold rings stepping in from r 1.25 to 0.5 over 5.5 m, from 11.35 m (LOD0 modelled; LOD1 a cone with the rings cell) |
| Top | a gold parasol (r 1.35, 0.35 m), a cone, a crescent (half torus r 0.42), a sun (sphere r 0.24) and a jewel point; 19.0 m in all |
| Flags | 8 strings from the spire's tip to stone anchors on a 15 m circle; the three toward the road end 11 m out, so no anchor is nearer than 16 m from the centreline |

1,600 triangles at LOD0 (prototype 1,228), 324 at LOD1, 120 at LOD2. Clearance 8.4 m. A lamp shelf of 12 butter lamps on
its east side (night).

**Originality:** the form is the standard Tibetan chorten (stepped base, dome, harmika, 13 rings, parasol, moon and sun),
common to thousands of monuments. The eyes are our own drawing, without the Nepali numeral nose or the third eye, so it
copies neither Boudhanath nor Swayambhunath.

### 6.2 Chortens in three sizes (`chorten(scale)`)

At scale 1: four whitewashed steps (4.2, 3.6, 3.0 m wide, then 2.5 m) to 3.2 m; a vase-shaped dome, r 1.6 m at the
shoulder and 2 m tall; a harmika 1.1 m square and 0.7 m tall; a gold cone spire 2.4 m; a parasol and a tip: **8.9 m**
tall. 240 / 156 triangles
(production 300 / 120).

| Size | Scale | Height | Where |
|---|---|---|---|
| Large | 1.0 | 8.9 m | Chorten Corner (32.5, −485.7), r 4.5; with a 12 m flag pole at (60, −470) and three strings to it |
| Large | 0.9 | 8.0 m | the Snout Hairpin's outside (147.5, −1374); hairpins 1 and 3 of the Stairs (380, −2095) and (380, −2326); the rift's head (315.3, −2958.2) |
| Medium | 0.6 | 5.4 m | the camp's puja altar (beside it), the Tarn shore |
| Small | 0.35 | 3.1 m | the mani wall's ends (19.5, −146) and (19.5, −404); the gompa path (two); the Mani Sweep's section ends |

Each large chorten carries three flag strings to the ground away from the road. Clearances 4.4–9.0 m (LAYOUT).

### 6.3 Mani walls

- **Module** (`maniModule()`): 8 m long, 1.8 m thick at the foot, battered, 1.55 m tall, capped with slabs; on top, a
  row of carved stones leaning in from both faces (0.75 × 0.5 m, atlas cell 6, alternating stone and whitewash), to
  2.1 m. 100 / 28 triangles.
- **The Pilgrims' Straight:** x 19.5, z −150 to −400: 31 modules, right of the road, with small chortens at both ends.
  Clearance 7.9 m. A lamp shelf every 6 m on top (ATMOSPHERE's butter lamps, about 42).
- **The Mani Sweep** (circuit): 4 sections of 5 modules on the outside of the R81 bend about (−0.3, −570.7), each ending
  in a small chorten. Clearance 8.2–8.8 m.

The kora rule: drivers pass every mani wall with it on their right.

### 6.4 Prayer flags

- **One flag:** a quad 0.32 × 0.26 m (2 triangles), hung from its top edge; material F, one cell each, colours in the
  fixed order blue, white, red, green, yellow, repeating.
- **A string** is a catenary between two anchors (sag 6 % of its length), with one flag every 0.45 m. Building a string
  writes instance matrices (position, yaw along the string, a random ±8° roll) and `aCell`, `aPhase` attributes.
- **All strings in the city share one InstancedMesh** (about 3,300 flags, 6.6 k triangles), so they cost one draw;
  `castShadow` off.

| Group | Strings | Flags |
|---|---|---|
| Start (gompa, courtyard mast, compound wall, gantry, lodges, kani gate, darchor) | 32 | about 1,050 |
| White Chorten and Chorten Corner | 11 | 360 |
| Base camp (the puja mast's 8 strings, the rails, the kicker's poles) | 12 | 620 |
| Glacier (Crevasse platform, ladder handlines, Snout Hairpin chorten) | 7 | 160 |
| The Stairs (hairpin chortens, the portal) | 8 | 180 |
| North (balcony, two rift lines, the Rift Bridge's handrails, rift-head chorten, finish gantry, platforms, darchor) | 17 | 815 |
| Circuit west (tarn cairns, the Tarn stand) | 4 | 120 |

**Rule:** no string crosses the corridor, except those on the start and finish gantries (checked in the `sacred` test,
§1).

---

## 7. The Yak Bends and base camp

### 7.1 Yaks, the black tent, the corral

- **Yak** (`yak()`): a body (sphere scaled 1.75 × 1.0 × 0.85, r 0.62) with the hump forward, a long-hair skirt, a low
  head, horns, four legs and a white tail: 3.4 m nose to tail and 1.9 m to the hump (a touch large, so it reads at
  speed). 200 / 24 triangles (LOD1 two boxes); colours black, brown or
  piebald (atlas), and 1 in 5 carries a saddle rug. 24 in the pasture (150, −655), r 45, at least 6 m from the walls,
  yawed at random, a slow idle (head bob) in the vertex shader. High adds a caravan of 6 with a herder figure walking the
  old foot path.
- **Black tent:** a yak-hair tent 8 × 6 m, 2.4 m tall, hip-shaped, on a centre pole, guy ropes to stones. In the pasture.
- **Corral** (250, −700), r 12: a ring of dry-stone wall 1.2 m tall, 0.8 m thick, with a 3 m gap; two yaks inside.
- **Cairns:** 6 round the pasture, 1–2 m, each topped with a short flag stick.

### 7.2 Base camp (x 215–330, z −820 to −1150), right of the base-camp straight

- **Tents:** 60 dome tents (`domeTent()`: a lathe r 1.15 m squashed to 2.5 × 1.8 m, 1.25 m tall, with a vestibule;
  60 / 24 triangles) and 20 A-frames (2.4 × 1.8 m, 1.3 m tall; 20). Colours: orange and yellow mostly, 1 in 8 red, green
  or blue. Each stands on a **levelled stone platform** 3.0 × 2.6 × 0.2 m (merged into the camp zone, not instanced).
  Laid out in terraces of 6–10 following the ground, 2.5–4 m apart, yaw within ±25° of the slope's contour.
- **Mess domes:** 3 (r 6 m, 4.2 m tall, yellow, with a gable porch), merged in the zone; warm light strings at night
  (ATMOSPHERE §9).
- **Walls:** dry-stone boundary walls 1 m tall round the camp's terraces.
- **The puja altar** (232, −1075): a stone altar 3 × 2 × 1.6 m with a juniper burner (ATMOSPHERE's smoke), a medium
  chorten beside it, and a **14 m mast** with eight flag strings radiating over the tents, all to the east of the road
  (clearance 20.9 m).
- **Helipad** (295, −1215), r 12: a stone pad 0.4 m tall with the painted H in a circle (atlas), and a 5 m windsock pole
  (the sock a tapered cylinder, striped orange and white; it swings with the wind).
- **Barrels:** 40 blue expedition barrels (r 0.29 m, 0.9 m tall, 28 triangles), in stacks of 4–6 beside tents.
- **Banners:** plain colour panels on timber frames along the crowd rails. No names, logos or national flags.

**Clearance:** the zone starts 18 m from the road.

### 7.3 The Moraine Kicker (197.5, −1152.9), heading 000, and the Kicker Ring

- **Ramp dress:** a timber deck of planks (atlas) 14 m wide and 10 m long on a dry-stone base; the lip 1.6 m at 12°, its
  edge a dark timber beam with the shared chevron decal (gameplay readability) tinted gold.
- **Banner poles:** two 6 m timber poles at ±10.5 m from the centreline (beyond rule a's 8.6 m from the flight), each
  with a vertical five-colour banner; a cairn at each foot corner of the ramp.
- **The Kicker Ring:** §12.3.

### 7.4 Crowds

Crowd figures are gameplay's; this file gives their stands and dress.

| Where | Structure |
|---|---|
| Base camp, (218, −1120) and (177, −1100) | timber rails 30 m long, 1.1 m tall, on both sides, hung with banners |
| Circuit start/finish, (222, −958) | standing on the camp's boundary wall |
| Circuit start/finish, (173, −962) | a timber stand 8 × 4 m, two tiers |
| Crevasse Gate, (196, −1697) | a timber platform 10 × 6 m on log stilts 1.5 m over the moraine, with rails and two flag poles |
| Sky Gate, (193.9, −2902.1) | §10.1 |
| Roof Col, (100, −3290) and (156, −3276) | timber stands 14 × 6 m, two tiers, on the 40 m shelf |
| Tarn Gate, (−40, −1045) | a timber stand 8 × 4 m |

**Dress:** down jackets in red, orange, yellow, blue and green with dark trousers and knitted hats; monks in maroon
robes with saffron; at the start, pilgrims in dark wool with striped aprons. No logos, expedition names or flags of any
country.

---

## 8. The glacier

### 8.1 The snout (−55, −1410), x −250 to 140

A 22 m ice cliff where the glacier ends, facing south toward the tarn basin:
- **Skin:** a vertical ribbon along the snout line, from (−250, −1395) to (140, −1425) with ±8 m of wobble, sampled every
  6 m (66 columns) and 5 rows (0, 4, 9, 15, 22 m), leaning back 10–20°, with ±1.5 m noise bulges. Its top breaks into
  serac teeth (vertex jitter); its base is buried 2 m in the moraine. **Its height follows the terrain's step**: 22 m from
  x −100 to 60, tapering to 0 over the last 30 m before x 140, so the sprint (at x 156 there) ramps onto the glacier
  without a wall.
- **Colour:** ATMOSPHERE's glacier ice (vertex gradient `#3f9fc0` to `#bfe4ef`, tops `#f2f8fb`), with two dirty debris
  strata (`#6f665c`).
- **The ice portal** (−55, −1395): an arched opening 8 m wide and 6 m tall (a half-torus rim, 12 × 4 segments), its
  inside a recessed dark-blue fan, icicles on the rim; the meltwater stream leaves it (ATMOSPHERE 4.3).
- 660 + 100 triangles, material I, in the glacier zone. Clearance: LAYOUT measured 106 m from its centre; its east end,
  where it has tapered to nothing, is 9 m from the sprint's road edge (the road is at x 156 there).

### 8.2 The Serac Kicker and the Pinnacle Slalom

- **Serac Kicker** (171.3, −1372.9), heading 338: a wedge of packed snow (snow cell) 14 × 9 m with blue-ice sides
  (material I) and a timber lip board 0.3 m thick; the lip 1.4 m at 11°; snow poles both sides.
- **Pinnacles:** 40 at (85, −1580), r 55, x 20–150, each at least 4 m from the corridor. The blade (`pinnacle()`):
  six-sided rings narrowing and twisting (5.2 × 2.6 m across at the foot, 1.0 × 0.4 m at 8.8 m) to a point at 10 m; scale
  0.6–1.5 (6–15 m), random yaw, a lean of up to 8°. ATMOSPHERE's ice material with gloss 0.8; a dirty band at the foot.
  42 / 12 triangles. TV bands: `[[2.2, 0, 15]]` × scale.

### 8.3 The crevasse

- **The Crevasse Gate:** the game's wing gate in the `'himal'` dress (§12.2), with the crowd platform (§7.4).
- **The ladder bridge** (−98, −1829), proposed (L5): three 3.2 m aluminium ladders lashed end to end across the crevasse's
  10 m-wide west end (11 m with 0.5 m bearing at each lip): each ladder two quads in material F (rails and rungs with
  transparent gaps, atlas F cell 6); two rope handlines at 0.9 m (thin boxes) to aluminium pickets 1 m back from each lip;
  flags on the handlines. About 40 triangles.
- The crevasse's walls are terrain (`CREVASSE` in LAYOUT's code), coloured by ATMOSPHERE.

### 8.4 The icefall (−40, −2230), r 160

Left of the Stairs:
- **60 seracs** (Low 30): tilted ice blocks 6 × 8 × 5 m, their top faces sloped and their corners jittered; scale 0.6–2;
  24 triangles; material I.
- **Ladders and ropes:** 12 ladders (vertical up serac walls and horizontal across gaps) in material F, and fixed ropes
  (thin red and blue lines) between pickets: about 200 triangles in the stairs zone.
- **Headlamps at night:** ATMOSPHERE's points (a chain of 30).

### 8.5 The Stairs

The two hairpin chortens (§6.2), 12 cairns on the outsides of the hairpins (1–1.8 m, 40 triangles), snow poles on
both sides (`snowPoles: true`; ATMOSPHERE §2.4).

---

## 9. The cave: the portal, the Blue Cathedral and the Sky Gate

### 9.1 The portal (219.9, −2484.3), facing the approach (south)

The rock bore's mouth in the spur's face, 33 m of rock above:
- a timber frame round the 22 × 10 m opening: two posts 1 × 10.6 m, raking struts, a red lintel 25.4 × 1.1 m, a painted
  beam band and a maroon cap (to 12.1 m);
- two stone butter-lamp shelves 2.6 × 1 × 1.4 m beside the posts (a small shrine niche on the right, with lamps only);
- two flag strings from the lintel's ends to the rock, outside the corridor.

108 triangles (production about 400). In the stairs zone.

### 9.2 The shell (what the TunnelDef sweeps)

Swept along the sprint's centreline (LAYOUT's RoutePoints) from s 3254 to 3660, every 4 m at LOD0 and every 6 m at LOD1.
Each ring is a cross-section above the road from the left floor to the right floor (`section(s)` in `lm/cave.ts`):

| Section | s | Profile | Points a ring (LOD0 / LOD1) |
|---|---|---|---|
| The rock bore | 3254–3324 | a horseshoe, half-width 11.2, height 10.2: `x = 11.2·sign(cos a)·|cos a|^0.55`, `y = 10.2·sin(a)^0.4` | 11 / 9 |
| The Blue Cathedral | 3324–3610 | a vault, half-width `37 + 7·sin(0.021(s − 3324)) + 3·noise` (30–47 m), height `37 + 7·sin(0.017(s − 3324) + 1.2) + 3·noise` (27–47 m), superellipse exponent 0.7 across, 0.55 up, ±2.2 m bulges | 27 / 19 |
| The exit passage | 3610–3660 | blends linearly to the Sky Gate's pointed arch (half-width 15.5, height 23.4) | 27 / 19 |

The step where the bore opens into the cathedral is an end wall: a fan from the bore's mouth ring to the cathedral's
first ring, ice on the cathedral side (about 40 triangles; the prototype leaves the gap open).

**Measured:** 4,656 triangles at LOD0 and 2,156 at LOD1, against LAYOUT's 35 k estimate. The strata atlas
(ATMOSPHERE 4.6) maps u along s (every 24 m) and v round the ring. The bore uses rock with the two rope lights.

### 9.3 Formations (`formations()` in `lm/cave.ts`)

| Formation | Recipe | Count | Rule |
|---|---|---|---|
| **Stalactites** | a 6-sided lathe hanging down, one band and a tip (r 0.2 at the ceiling, 0.12 at 0.45, a point at 1 m), scaled to 0.8–10 m long and 0.9 + 0.12·length wide; 18 / 6 triangles (the prototype's four bands are 48) | 600 (Low 250, High 900, Ultra 1,200), on 6 crack lines along the vault at 0.25 steps of the half-width, every 2.2–3.8 m | tips at least 6.5 m above the road everywhere, and at least 10 m over the Sky Gate's kickers and the first 30 m of the glide |
| **Stalagmites** | an 8-sided lathe, one band and a tip (r 0.5 at the floor, 0.3 at 0.7, a point at 1 m), scaled 1–8 m tall; 24 triangles (the prototype's 56) | 120 (Low 60) | at least 4 m outside the corridor (13–31 m from the centreline) |
| **Ice columns** | a lathe floor to ceiling, r 4 at the foot, 2.2 at the waist, 3.5 at the top, twisted fluting (8 sides × 10 rings); 160 triangles; TV bands `[[4, 0, 45]]` | 3: s 3390, 24 m left (the inside of the first left bend); s 3475, 24 m right (inside the right bend); s 3575, 22 m left | at least 8 m from the corridor |
| **Frozen falls** | a curtain 15 m wide, 25 m tall down the wall: a grid 8 × 6 bulged out 2–4 m with vertical icicle ribs; 150 triangles | 2: s 3440 on the right wall, s 3530 on the left | on the walls |
| **Light shafts** | additive cones from ceiling cracks to the floor, 4 m wide at the top, 9 m at the floor, `#bff4ff` × 0.35 by day, off at night; 4 triangles each | 4 (Ultra 6) at s 3360, 3450, 3520, 3590 | by day only |
| **The Cathedral S drifts** | low snow mounds 0.5–1.2 m on the outsides of the S's bends, beyond the kerbs | 6, in the cave zone | outside the corridor |
| **Ice kerbs** | ATMOSPHERE's `ice` barrier | | |

### 9.4 The Sky Gate (172.7, −2877.9), road at y 291.7, facing 350

**The arch** (`skyGate()`): a pointed opening 30 m wide and 23 m tall, `x = −15·cos a`, `y = 23·sin(a)^0.75`, swept
as a band with a rim 4.5 m thick (its crown at 27.5 m) and 6 m deep; an icicle fringe of 19 icicles, 1.2–4.7 m long,
hanging inside the soffit;
material I with the cave glow on its inner face. 284 / 72 triangles in the prototype; production about 1,200 with a
lumpy outer rim, blue cracks and snow on the top surfaces. Around it, the spur's ice cliff is terrain (carved by the
TunnelDef).

**Clearance** (rule c): the glide line passes 5.2 m west of the arch's centre; the west jamb's inner face is 9.6 m from
it (rule: 8.6 m); the soffit is about 21.9 m over the road there, and the lowest icicle tip 17.2 m up, so a car leaving
the kickers just inside passes well over 10 m under any ice (rule: 4 m).

**The kickers** (the last 18 m inside the cave): the game's kicker plates dressed as ice wedges (material I) with
timber lips and a blue under-glow strip (material G, `#3fd0e6`) along each lip.

**At night** the arch glows from inside (ATMOSPHERE's cave glow cone and spill).

`v_skygate_inside.png` shows the moment: the doorway, the summit centred in it with its gold band, the plume streaming
right, the Wall's towers to the right, the Sky Ring just under the summit.

### 9.5 Originality

A generic ice cave; no real cave's plan or a film's set is copied. The portal's timber frame and lamp niche are plain
Himalayan carpentry, with lamps only (no image).

---

## 10. The Sky Ledge, the Sky Rift and the Roof Col

### 10.1 The Sky Gate balcony (193.9, −2902.1), 6 m above the road

A rock shelf cut into the spur's ice cliff, inside the ledge's first bend: a timber deck 6 × 3.5 m cantilevered on three
log brackets, a timber railing, steps cut in the ice down to the road's verge, two flag strings up to the cliff, room for
12 spectators. About 250 triangles. Clearance 5.1 m.

### 10.2 The Rift Bridge and the flag lines (proposed, L6)

- **The Rift Bridge**, x ≈ 217, from the south rim (z −2947) to the north rim (z −3005): 58 m, sag 4.1 m (1/14).
  - A Himalayan pedestrian suspension bridge: two main cables at the handrail height (1.0 m), a deck of steel mesh 1.2 m
    wide on cross-beams, hangers every 1.5 m;
  - the deck and the mesh side panels are material F (atlas cell 7; transparent gaps), the cables thin boxes;
  - stone towers on both rims: two pillars 1.6 × 3.2 × 1.6 m, 2 m apart, with a timber lintel;
  - prayer flags tied along both handrails (about 190 flags);
  - about 170 triangles (the prototype with modelled cables is 624).
  - It is 16 m from the south road's centreline and 19 m from the north road's: towers 9–12 m from the corridor edges.
    From the glide it lies 60–69 m to the right.
- **The flag lines** at x 205 and x 230 stay: rim to rim, each on a 6 m pole at each end.

### 10.3 The rift-head chorten (315.3, −2958.2)

A large chorten at 0.9 on the outside of the head bend (§6.2), three flag strings toward the rift's lip. Clearance 9.0 m.

### 10.4 The Roof Col

- **Finish gantry** (127.6, −3282.4), heading 354: the start gantry's twin (§12.1), the board reading FINISH. Floods
  (ATMOSPHERE §9) on its posts.
- **Crowd platforms** at (100, −3290) and (156, −3276) on the 40 m shelf (§7.4). Clearance 8.1 and 9.0 m.
- **Darchor** (166, −3300): a 16 m mast on a stone cairn, the vertical banner, four strings running east and south, never
  over the road. Clearance 23.5 m.

---

## 11. The circuit's west side

- **The Tarn Gate:** the game's wing gate in the `'himal'` dress; the timber stand (§7.4).
- **The tarn's south shore** (−205, −820): three cairns (1.5–2 m, `#8b8174` stones) each with a 6 m flag pole, and flag
  strings between the poles (about 90 flags), reflected in the open water (ATMOSPHERE 4.1). Clearance 128.6 m.
- **The Mani Sweep:** §6.3.
- The tarn's water, ice sheet and meltwater are ATMOSPHERE's.

---

## 12. Shared furniture

### 12.1 Gantries (`kit.gantry`)

Start (0, 24) and finish (127.6, −3282.4), across the road, 22 m between the posts:
- **posts:** timber 1.0 × 11.8 m on stone footings 1.8 × 1.4 × 1.8 m, gold cone finials;
- **the board:** the game's START or FINISH text on a whitewashed board `span − 2` × 1.0 m, its **underside 8.5 m** over
  the road (rule c: ≥ 6.5 m);
- **the beam:** temple red (`#a8261c`) 0.9 m over it, a maroon cap (`#6c1e18`) 0.4 m;
- **flags** along the beam's top only (about 55), so nothing hangs into the summit's window.

From the front row's chase camera (12 m behind the line, 4.7 m up) the board's underside is 17.6° up and the summit's top
9.6°: the summit sits in the window between the posts, under the board (`v_grid.png`). A board at 6.7 m would be 9.5° up
and cover it. **Check-world addition:** the
ray from each grid slot's chase camera to the summit's top must clear the start gantry.

108 triangles in the prototype; production about 300 (carved post capitals, bracket arms, the beam band).

### 12.2 Gate dress `'himal'` (the wing gates)

The game's gate (its kicker plates and the canvas sign) dressed:
- the sign board framed in carved timber with the painted beam band along its top and five-colour bunting along its
  bottom edge;
- timber posts on stone cairn bases; flag strings from the post tops down to the barrier ends (never across the road);
- the kicker plates keep the shared chevrons (gameplay readability), tinted ice-blue and white;
- **at the Sky Gate**, no posts: the sign hangs from the arch's crown on a timber board with two chains, its underside at
  least 12 m above the road.

### 12.3 Rings (`RingSite` dress)

The 9 m hoop (R 4.5 m, tube 0.32 m) in five arc segments in the flag colours (blue, white, red, green, yellow, starting
at the top and going clockwise as seen along the flight), emissive (× 0.6 by day, × 1.6 at night). About 600 triangles,
one draw for all rings on a route. The Kicker Ring, the Sky Ring and the Tarn Ring (LAYOUT §2.3).

### 12.4 Road end (`kit.roadEnd`)

The shared `'gate'` closure with `['heap', 'blocks']`: a timber pole barrier (`#6b4a2e`) with a flag string, a heap of
stones and two cut blocks. The mountain theme's existing look, recoloured.

### 12.5 Lamp posts (`props.wants` on ATMOSPHERE's `lampZones`)

A timber post 3.4 m on a stone footing, an arm, and a hanging box lantern (glass cells emissive `#ffb24a`): 28 triangles,
about 70 posts, one InstancedMesh (A) with shadows.

### 12.6 Signs

Only the game's own text (START, FINISH, the gate sign) and the four fictional lodge names (ATMOSPHERE §9). No place,
company, expedition, altitude or real-sign layout.

---

## 13. Placement and check-world table

Clearances are LAYOUT's (`out-place.txt`) unless marked new. All pass rule (a); "e" marks items over 10 m checked against
rule (e).

| Item | Centre (x, z) | Size | Side | Clearance | Rules |
|---|---|---|---|---|---|
| Windhorse Gompa (terrace) | (64, 36) | 52 × 44 m, 24 m | right | 20.5 m | a, e, sacred |
| Compound wall | x 20, z −8 to 80 | 2.2 m | right | about 12 m (new) | a |
| Colonnade (7 bays) | x 18, z −4 to 64 | 3.8 m | right | 6.0 m | a, sacred |
| Tea-house village | (−62, 30) | r 40, 9 m | left | zone | a |
| Kani gate | (−26, −40) | 7.6 × 5.7 m, 11.1 m | left, over the foot path | 11.4 m | a, e |
| Darchor (compound) | (50, 36) | 12 m | right | inside the compound | a, e, sacred |
| Start gantry | (0, 24) | span 22 m, board 8.5 m | across | posts behind the barriers | c |
| White Chorten | (27, −96) | 14 m, 19 m | right | 8.4 m | a, e, sacred |
| Mani wall | x 19.5, z −150 to −404 | 250 m, 2.1 m | right | 7.9 m | a, sacred |
| Chorten Corner and pole | (32.5, −485.7), pole (60, −470) | 8.9 m; 12 m | right | 9.0 m | a, sacred |
| Yak pasture, black tent | (150, −655) | r 45 | inside the Yak Bends | yaks 6 m from the walls | a |
| Corral | (250, −700) | r 12 | right | 48.7 m | a |
| Base camp | x 215–330, z −820 to −1150 | | right | 18 m | a |
| Puja altar and mast | (232, −1075) | 14 m | right | 20.9 m | a, e, sacred |
| Base-camp rails | (218, −1120), (177, −1100) | 30 m | both | 4.9 m | a |
| Circuit stands | (222, −958), (173, −962) | | both | 8.9 m | a |
| Moraine Kicker poles | ±10.5 m at (197.5, −1152.9) | 6 m | both | 10.5 m from the flight (new) | a |
| Helipad | (295, −1215) | r 12 | right | 72.0 m | a |
| Snout cliff and portal | (−55, −1410), x −250 to 140 | 22 m | left | 106 m (LAYOUT); its tapered east end 9 m from the road edge | a |
| Snout Hairpin chorten | (147.5, −1374) | 8.0 m | circuit, right | 6.0 m | a, sacred |
| Pinnacles | (85, −1580), r 55 | 6–15 m | left | each ≥ 4 m | a |
| Crevasse platform | (196, −1697) | 10 × 6 m | right | 13.7 m | a |
| Ladder bridge (moved) | (−98, −1829) | 11 m | | 264 m from the glide (new) | a, b (outside the band) |
| Icefall | (−40, −2230), r 160 | | left | zone | a |
| Hairpin chortens | (380, −2095), (380, −2326) | 8.0 m | right | 4.5 and 4.4 m | a, sacred |
| Portal frame | (219.9, −2484.3) | 25.8 × 12.1 m | on the road | on the bore's face | c (TunnelDef) |
| Ice columns | s 3390 L24, s 3475 R24, s 3575 L22 | 27–47 m | in the cave | ≥ 8 m from the corridor (new) | a, e |
| Blue Cathedral (shell, formations) | centre (171.0, −2688.1) | 286 m of road; 60–94 m wide, 27–47 m tall | around the road | stalagmites ≥ 4 m from the corridor; stalactite tips ≥ 6.5 m over the road | a, TunnelDef |
| Sky Gate arch | (172.7, −2877.9) | 30 × 23 m | on the road | jambs 9.6 m from the glide | c |
| Sky Gate balcony | (193.9, −2902.1) | 6 × 3.5 m | right | 5.1 m | a |
| Rift Bridge (new) | x 217, z −2947 to −3005 | 58 m | right of the glide | towers 9–12 m from the corridor; 60 m from the glide | a |
| Rift flag lines | x 205 and 230 | 58 m | right of the glide | 32.4 m | a |
| Rift-head chorten | (315.3, −2958.2) | 8.0 m | right | 9.0 m | a, sacred |
| Finish gantry | (127.6, −3282.4) | span 22 m | across | | c |
| Roof Col platforms | (100, −3290), (156, −3276) | 14 × 6 m | both | 8.1 and 9.0 m | a |
| Darchor (col) | (166, −3300) | 16 m | right | 23.5 m | a, e, sacred |
| Tarn stand | (−40, −1045) | 8 × 4 m | circuit, left | 5.8 m | a |
| Tarn cairns | (−205, −820) | 6 m poles | circuit, right | 128.6 m | a |
| Mani Sweep walls | arc R81 about (−0.3, −570.7) | 4 × 40 m | circuit, outside | 8.2–8.8 m | a, sacred |

The kani gate, the village and the Tarn stand stand on the left; none is something one circles (the kora rule applies to
chortens, mani walls, wheels, darchors and the gompa).

---

## 14. Originality and respect

| Landmark | Basis | What keeps it ours and respectful |
|---|---|---|
| The massif | real mountains (allowed) | our own functions and noise, not traced; our names; no route names, camps, memorials or people |
| Windhorse Gompa | the common Tibetan monastic vocabulary | not Tengboche or any other real monastery; no statues, deities, murals or inscriptions |
| White Chorten and chortens | the standard chorten form | our own eyes (no numeral nose, no third eye); not Boudhanath or Swayambhunath |
| Mani walls, prayer wheels, flags | living religious objects | no script or pseudo-script anywhere; carved and painted marks are lotus, wheel and geometric shapes; the flags' windhorse is our own drawing |
| Kani gate | the generic gateway chorten | over a foot path, never the road |
| Base camp | a generic expedition camp | no company names, logos or national flags; a generic helipad H |
| Lodges | Sherpa tea houses | fictional names only |
| Cave and Sky Gate | generic ice cave | nothing from a film or another game |

**Rules for every builder:**
- no swastika (including the yungdrung), deity image, statue, mantra text, script or pseudo-script, anywhere;
- religious structures are never breakable, never ramps, never on the racing line, never under a glide band, and stand
  on the driver's right (the `sacred` test);
- flags never hang over the road except on the gantries;
- signs carry only the game's own words and the fictional lodge names.

---

## 15. Files

| File | What it is |
|---|---|
| `lm/hero.ts` | the massif's height functions: the proposed `src/cities/everest/massif.ts` |
| `lm/massifMesh.ts` | the backdrop builder: grids, trim, cull, colours, LODs, the plume stand-in; writes `out/massif_*`, `out/plume_*` |
| `lm/timeit.ts` | how long the massif takes to build, per LOD |
| `lm/kits.ts` | every prop kit (gompa, chortens, mani, wheels, kani gate, darchor, lodge, tents, yak, ice, ladder, portal, arch, gantry, stand, flag, footbridge) and the triangle table |
| `lm/start.ts` | the start area composed |
| `lm/cave.ts` | the cave shell (§9.2), formations (§9.3), the arch placed, the Sky Ring |
| `lm/terrain.ts` | a scratch copy of `scripts/everestTerrain.ts` using the new massif, exporting `groundHeight` (without it) |
| `lm/sight.ts`, `lm/ys.ts` | sightlines; ground heights at every site |
| `lm/scene.ts` | terrain wedges for previews |
| `lm/helpers.ts`, `lm/render.py` | primitives, the dump format, the painter's renderer |
