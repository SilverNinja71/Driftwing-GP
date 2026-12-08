# Madrid: landmarks and architecture

7 December 2026. Design only: nothing in `/home/user/driftwing-gp` has changed. This file is the landmarks and architecture
part of Madrid. It follows `LAYOUT.md` (names, coordinates, routes, glides) and the city framework in
`docs/cities/FRAMEWORK.md` §1, which appeared while this was being written. Where this file
changes `LAYOUT.md`, §0.3 lists the change and why.

**Prototypes** are in `lm/` next to this file. They build the hero stadium and the tower district from primitives
with three.js 0.187, measure triangles, run the glide checks against the real glide line and render previews:

```
cd docs/cities/madrid/lm
CALV=C ./node_modules/.bin/tsx run_caldera.ts     # La Caldera: LOD0-2, glide checks, out/caldera.*
./node_modules/.bin/tsx run_towers.ts              # the four towers and Las Gemelas, out/towers.*
python3 render.py '{"bases":["out/caldera"],"eye":[4,58,-1060],"target":[4,62,-900],"fov":62,"out":"out/x.png"}'
```

Previews: `lm/out/cal_D_approach.png` (the stadium from the launch run-up), `lm/out/cal_D_aerial.png`,
`lm/out/cal_D_flight.png` (through the north portal), `lm/out/cal_compare.png` (the three earlier variants),
`lm/out/towers_from_south.png`, `lm/out/towers_aerial.png`. They are flat-shaded painter's renders with no textures:
they check silhouette, proportion and clearance, not the final look.

---

## 0. In one page

### 0.1 What makes it read as Madrid

1. **A warm stone city on a plateau.** Six- to nine-storey blocks in ochre, terracotta and cream with white window
   surrounds, iron balconies and **zinc-grey mansard roofs**. Old-city roofs are terracotta tile.
2. **Slate spires and domes.** Every few blocks a church tower ends in a **chapitel**: a slate-blue pyramid, a bulb and
   an iron needle. Big domes are slate with gilded ribs. This is the skyline signature no other city in the game has.
3. **Corner buildings with domes and statues** on the Gran Vía, and neon blade signs with generic words.
4. **Grand plazas with a monument in the middle:** a goddess fountain, a granite column, a five-arch gate, a stepped
   monument with two riders.
5. **Copper-and-glass towers** at the north end, with the snowy Sierra behind them.
6. **The hero:** La Caldera, a copper football cauldron the glide flies straight through.
7. **The river below the cliff:** a palace and a domed basilica on the brow, a city beach with fountain jets, a
   nine-arch granite bridge, a canal and a cable car into the wooded hills.

### 0.2 The hero: La Caldera (variant D)

An elliptical copper vessel 168 × 152 m. The rim is a saddle, 48 m above the plaza along the east and west stands and
18 m at the ends. A 40 m wide portal cuts each end wall on the glide line: the **Puerta Norte** and the **Puerta Sur**.
On the approach it reads as one building with a glowing teal mouth. From the air it reads as a bowl. In flight you go in
through one portal, over the pitch between two 48 m stands, and out through the other.

Measured with `lm/run_caldera.ts`:
- **Triangles:** 21,464 at LOD0, 5,288 at LOD1 and 3,432 at LOD2. Add about 6,000 for crowd cards at LOD0.
- **Under the glide:** nothing in the 8.6 m band lies within 10.4 m below the glide line at LOD0 (framework rule b).
- **Over the glide:** the lintel is 5.69 m above it (rule c).
- **Beside the glide:** the end-wall piers are 20 m to each side of it (rules c and e).
- **To the roads:** every upper part is at least 7.2 m from both routes' corridor edges.

### 0.3 Changes proposed to `LAYOUT.md`

| # | `LAYOUT.md` says | Proposed | Why |
|---|---|---|---|
| 1 | La Caldera's north and south ends are sunken and open. | 18 m end walls, each cut by a 40 × 11.2 m portal centred on the glide line (x −15.4 to 24.6), corners r 3 m. Inside, the end tiers drop into a slot (the *vomitorio*) that stays at least 10.4 m under the glide line. | Open ends made the stadium read as two separate stands from the approach (`lm/out/cal_approach_A.png`); a portal keeps one continuous vessel. Under the framework, the lintel is an arch over the flight (rule c: posts at least 8.6 m from the line, lintel at least 4 m above it), the piers keep rule e's 20 m, and the slot meets rule b's 10 m. |
| 2 | The old bridge's land arch spans 28 m, crown 8 m over the road, 4.9 m at the corridor edges. | Span **30 m** (piers 15 m either side of the centre), crown still 8 m: **6.59 m over the road edge** and 5.24 m over the corridor edge. | Framework rule c wants an arch's underside at least 6.5 m over the road under it; 28 m gives only 6.41 m at the road edge. The two neighbouring arches shrink to 27 m. |
| 3 | Torre Lumbre 230 m. | 230 m to the crown ring; mast and red light to 240 m. | Aviation light; silhouette. |
| 4 | Stadium screens: none within 8.6 m of the glide. | No video screens at all on the stadium (the prototype's two looked pasted on). The LED board ring round the pitch and the portal ribbons carry the GP graphics. | Cleaner silhouette, fewer triangles. |
| 5 | `Edificio Fénix`. | Keep the name. Optionally rename it *Edificio del Ave*. | The phoenix is a generic myth. The old Madrid building the idea recalls carried an insurer's emblem, so the bird must have our own pose, with no rider and no lettering (see §13). |

Everything else in `LAYOUT.md` §4 stands: centres, footprints, heights and clearances.

### 0.4 Budget, in short

Landmarks are merged per district. There are seven districts, each with two materials and an LOD chain. Repeats are
instanced. All textures are canvas atlases painted at load, so the build grows by code only, about 90–120 kB minified.

The worst Medium view, the grid looking south, is about 24 draws (main plus shadow) and about 70 k triangles for
everything in this file. `LAYOUT.md` reserved about 28 draws and well over 210 k triangles for the same items (§3.4).

---

## 1. Fit with the city framework (`japan/DESIGN.md` §1)

**Files** (all under `src/cities/madrid/`, so a city session touches nothing else):

| File | Holds |
|---|---|
| `kit.ts` (pure) | `props.sizes` (radius, height per landmark), `props.fixed` (every landmark below, at absolute places, built for both routes), `props.wants` (route-relative furniture: lamp posts on `lampZones`, kiosks, crowd groups), `brands: []` (no adverts), `barriers`, `gate.dress = 'caldera'`, `gantry.colours`, `roadEnd` |
| `art.ts` | re-exports `art/*.ts`; the framework's browser registry imports only this |
| `art/atlas.ts` | paints atlases A, C and D (§2.3) on canvases at load |
| `art/materials.ts` | `M_CITY`, `M_GLOW`, `M_CROWD` and their instanced variants (§2.2) |
| `art/caldera.ts`, `art/towers.ts`, `art/civic.ts`, `art/granvia.ts`, `art/rio.ts` | landmark builders, `(lod: 0 \| 1 \| 2) => Kit`, merged per district |
| `art/blocks.ts` | the building kits (§10) |
| `art/furniture.ts` | lamp posts, kiosks, benches, shelters, flags, tribunas (§11) |
| `art/movers.ts` | the train, the teleférico's cabins, flares |

Art size is estimated at 90–120 kB minified, over the framework's 60 kB guess for one city. It stays a static import until
the 150 kB trigger in §1.5 of the framework.

**Framework rules each landmark must pass** (`check-world`, framework §1.9; table in §12):
- **(a)** 4 m from any corridor edge; 8.6 m from any glide line.
- **(b)** Inside the glide band, the top must be at least 10 m below the glide line, and the item is flagged `underGlide`.
  Only La Caldera's end tiers use this.
- **(c)** Spans over a road or a flight: posts at least 8.6 m from the glide line and at least 2.5 m beyond the wall line.
  The underside must be at least 6.5 m over the road under it, and at least 4 m over a flight that passes under it.
  These are the stadium portals, Las Gemelas' sky-bridge, the Columna lid, the old bridge's land arch and the two rail
  bridges.
- **(e)** Landmarks over 10 m tall keep 20 m horizontally from glide lines and ramp flights.

**How `LAYOUT.md`'s assumptions map to the framework:**

| `LAYOUT.md` §0 | Framework |
|---|---|
| overhead spans checked for clearance | rule c, plus `dressedSpans` for the two rail bridges |
| crowd spots | `props.wants` entries of kind `crowd` (instanced cards, §11) |
| horizon band | `backdrop: { kind: 'ridge' }` for the Sierra, plus the skyline strip in §10.4 (art extra) |
| fixed gate camera | `setPieces: [{ s: 708, kind: 'glide' }]`, camera at (−60, 105, −900) |

---

## 2. Look: palette, materials and atlases

### 2.1 Palette (sRGB)

| Role | Hex | Where |
|---|---|---|
| Copper (new) | `#b8673a`, lit `#d98b4f` | La Caldera's fins and rim, Torre Lumbre's bands and lantern, sky-bridge trusses |
| Bronze | `#7a5634` | every 7th fin, portal soffits, statues, the globe, the gnomon |
| Patina | `#3f8f86` | old copper roofs, bronze statues' streaks, kiosks |
| Terracotta | `#b5563a`; brick `#a4553b` | plinths, Ensanche brick, roof tiles `#a9583c` |
| Ochre stucco | `#d6a35c`; rose `#d79a83`; cream `#e7d9bd` | Ensanche façades |
| Cream limestone | `#e8dcc2` | palace, basilica, Telégrafo (`#efe8da`, the whitest thing in the city) |
| Granite | `#9c958a`; warm `#b1a796` | the column, the gate, the bridge, rusticated bases |
| Sandstone | `#d8c7a6`, `#cdb48c` | the temple, Las Gemelas, tower podiums |
| Slate | `#4f5b66`, gilded rib `#c9a24a` | domes, chapiteles, mansards (`#6c6f72` zinc) |
| Glass | bronze `#5b4a3e`, blue `#3f6274`, teal `#3d6f73`, dark `#2e3a44` | towers |
| Teal accent | `#22c3b4` | LED ribbons, portal outlines, the Celosía lens, fountain lights |
| GP colours | ink `#0e1116`, cream `#f4f1ea`, amber `#ffb020` | flags, tifo, pitch lines, tribunas, chevrons |
| Night warm | windows `#ffcf8a`, lamps `#ffd9a0`, floods `#fff4d6` | emissives |

**Stadium palette rule:** copper, bronze, terracotta, ochre and teal only. No white-dominant surfaces. No red-and-white
or blue-and-white pairs anywhere at La Caldera, the crowd included (§4.8).

### 2.2 Three materials for everything static

Everything is `MeshStandardMaterial`, changed in `onBeforeCompile` as `roadEnd.ts` and `quays.ts` already do. That keeps
fog, shadows and tone mapping, and reads `worldUniforms` (`uLights`, `uTime`).

| Material | Used by | Extra shader work |
|---|---|---|
| **M_CITY** (atlas A, opaque) | every landmark's stone, brick, metal, glass, roofs, pitch, seat tiers | tile-in-atlas UVs; a per-vertex material class; window lighting; uplights; baked AO in vertex colour |
| **M_GLOW** (atlas C, opaque emissive; additive halo cards) | neon, LED ribbons, flood strips, clock faces, lantern cores, lamp globes, screens | `uLights` fade-in; chase and flicker from `uTime` and a per-vertex phase; screens cycle cells |
| **M_CROWD** (atlas D, alpha-tested at 0.5) | stadium crowd cards, crowd groups, tifo | per-vertex bounce (the wave), an arms-up cell swap, phone-light sparkle at night |

Each district mesh is one M_CITY draw plus one M_GLOW draw. Water reuses the river material (`waters.ts`), and jets
reuse the particle system.

**Per-vertex attributes** (non-indexed, flat normals):
- `position` and `normal`;
- `color`: AO times tint;
- `aCell`: 4 × unorm16, the atlas rectangle;
- `aTile`: 2 × float16, metres per tile;
- `aMat`: uint8, a class index into a 16-entry uniform table of {roughness, metalness, env intensity, emissive mode};
- `aSeed`: uint8, which windows light.

That is about 40 bytes a vertex. About 160 k vertices in all the landmarks makes about 6.4 MB of buffers.

**Tile-in-atlas** (atlas cells have 16 px gutters, so mips up to level 3 don't bleed):

```glsl
// vertex: vUvM = position along the face in metres (written per face by the builder into uv), vCell = aCell
vec2 g = vUvM / aTile;                                   // tiles: 1 = one bay x one storey
vec2 uv = vCell.xy + fract(g) * vCell.zw;
vec4 c = textureGrad(uAtlasA, uv, dFdx(g) * vCell.zw, dFdy(g) * vCell.zw);
// windows: alpha = window mask; a hashed share of windows light at night
float lit = step(1.0 - uLights * uLitShare[aMat], hash12(floor(g) + vSeed));
emissive += (1.0 - c.a) * lit * uLights * uWindow[aMat];  // warm homes, cool offices
// floodlit monuments: an uplight that fades with height above the base (aMat says which)
emissive += uLights * uUp[aMat] * c.rgb * smoothstep(uUpH[aMat], 0.0, vHeightAboveBase);
```

The material table has these classes: stone, brick, stucco, copper, bronze, gilt, slate, zinc, glass office, glass
bronze, pitch, seats, paving, water-stone, timber and iron. Copper is metalness 0.85 and roughness 0.38, with a ±0.1
per-fin variation from `aSeed`. Glass is metalness 0.9 and roughness 0.08, and gets env reflections from the existing
env map. Gilt is metalness 1 and roughness 0.25.

### 2.3 Atlases (painted on canvases at load; no files)

**Atlas A** (M_CITY): 2048² on Medium and up, 1024² on Low; 8 × 8 cells of 256 px (224 px of content). Façade cells are
one bay by one storey, with alpha as the window mask. Material cells are 4 × 4 m patches.

| Row | Cells 0–7 |
|---|---|
| 0: typical storeys | ochre stucco + iron balcony · terracotta brick + stone trims (neo-Mudéjar) · cream stone + glazed mirador · rose stucco + green shutters · 1960s pale ribbon windows · 1950s brick + stone surrounds · old-city ochre + timber balcony · white-stone grand order (palaces) |
| 1: ground floors | shop + canvas awning (tinted per instance) · arcade · rusticated granite · doors and gates · café terrace · cinema marquee base · stone base with bronze doors · stair entrance |
| 2: roofs and tops | zinc mansard with oval dormers · terracotta tiles · slate with gilded ribs (domes) · flat gravel with tanks · cornice moulding · balustrade with statues (painted) · copper (new to patina) · zinc standing seam |
| 3: towers and modern glass | bronze curtain wall (Lumbre) · blue-teal pleats (Abanico) · white lattice over dark glass (Celosía) · pale stone ribs + glass (Gnomon) · sand stone + vertical windows (Gemelas) · office ribbon glass · copper fin skin (stadium LOD1/2) · glass roof and sky-bridge |
| 4: masonry | granite ashlar · rusticated granite · limestone · sandstone with abstract incised bands · brick · board-marked concrete · granite setts · plaza paving (radial) |
| 5: ground and seats | pitch stripes · albero (ochre clay) · beach sand · timber deck · rail ballast and sleepers · canal wall (water stain, mooring rings) · empty seats (terracotta, ochre, teal mosaic) · bronze patina |
| 6: details | clock face (hands at 6:40) · sundial plate (hour lines) · armillary band (ticks only) · rose window (geometric) · voussoirs · coffered soffit · iron railing (opaque, gaps painted dark) · stone balusters |
| 7: shading | vertical AO ramp · lit-window noise · six spares |

**Atlas C** (M_GLOW): 1024².
- Neon words in tube style with a baked halo, each a 512 × 128 or 256 × 128 strip: `CINE`, `TEATRO`, `HOTEL`, `CAFÉ`,
  `BAILE`, `TAPAS`, `LUCES`, `HELADOS`, `METRO`, `DRIFTWING GP`.
- A chase-bulb strip, an LED ribbon gradient, a flood card, a lantern core, a globe lamp and window glow.
- Four screen panels: the GP wing, a chequered sweep, `BOOST`, abstract waves.

**Atlas D** (M_CROWD): 1024².
- Crowd strips, seated, standing and arms-up, 3 colourways each. A strip is a tile of about ten figures, heads and
  shoulders, in terracotta, ochre, teal, copper, ink and up to 15 % cream.
- The tifo, 512 × 256.
- Card-holders, for the tifo's mosaic edge.

Painting cost: A takes about 120 ms on a laptop and C and D about 40 ms each. A is painted before the first frame (the
landmarks need it); C and D after it.

---

## 3. LOD, merging, quality and budget

### 3.1 LOD switching

Each district has LOD0, LOD1 and LOD2 meshes. The switch is by camera distance to the district's centre, with 10 %
hysteresis.

| | Low | Medium | High | Ultra |
|---|---|---|---|---|
| LOD0 within (0.6 × scenery distance) | 228 m | 390 m | 510 m | 660 m |
| LOD1 within (2 × scenery distance) | 760 m | 1,300 m | 1,700 m | 2,200 m |
| LOD2 | beyond, to the far plane | | | |
| Atlas A | 1024² | 2048² | 2048², aniso 4 | 2048², aniso 8 |

- **The big silhouettes hold at every LOD:** the towers, La Caldera, the domes and the column.
- **LOD1 drops:** fins (they become a textured skin), balconies, statues and crowd cards, and halves curve segments.
- **LOD2:** boxes, prisms and lathes at 8–12 segments.

**Shadows.** Every district casts from a shadow proxy: its LOD2 mesh, LOD1 for La Caldera, on layer 7, as the scenery
copies do. The detailed meshes only receive. So the shadow pass costs one draw per district inside the 45–60 m shadow
extent, which is usually one or two.

### 3.2 Districts (the merged meshes)

Triangles are main-pass counts. "m" means measured with the prototypes; everything else is an estimate from the
recipes below.

| District | Contents | LOD0 / LOD1 / LOD2 tris | Draws (main + shadow) |
|---|---|---|---|
| **D1 Torres** | 4 towers, Las Gemelas and sky-bridge, tower plazas (paving edges, planters, flag poles, two kiosks), rail bridge at x = 0 | 12 k (towers 4.3 k m) / 2 k (1.3 k m) / 1.3 k | M_CITY 1 + M_GLOW 1 + shadow 1 |
| **D2 Caldera** | stadium, portals, pitch, LED boards | 21.5 k m + 6 k crowd / 5.3 k m + 2 k / 3.4 k m | M_CITY 1 + M_GLOW 1 + M_CROWD 1 + shadow 1 |
| **D3 Paseo** | Glorieta del Globo, Plaza de la Columna and the underpass mouths, rail bridge at x = −280, Alameda pavilion and colonnade | 9 k / 2.5 k / 0.8 k | 2 + 1 |
| **D4 Diosa** | Fuente de la Diosa, Palacio del Telégrafo, Puerta del Poniente, Edificio Fénix | 13.5 k / 3.5 k / 1 k | 2 + 1 |
| **D5 Gran Vía** | frontage both sides, six corner buildings, Plaza del Cine, Plaza de España monument, Torre de la Plaza, Edificio Mirador, Templo de Poniente | 25 k / 7 k / 2 k | 2 + 1 |
| **D6 Cuesta** | Jardines de la Cuesta, R2 mirador dressing, Palacio del Ocaso, Basílica de San Telmo | 13 k / 3.5 k / 1.2 k | 2 + 1 |
| **D7 Río** | beach, R3 dressing, Puente de las Nueve Lunas, Pasarela de la Cinta, canal walls, teleférico stations, pylons and cables | 12.3 k / 4 k / 1.5 k | 2 + 1 |

### 3.3 Instanced kits

| Kit | Instances | Tris each (near / far) | Draws |
|---|---|---|---|
| City buildings (§10), near | about 3,000 in all; drawn per 800 m tile, 2–4 tiles in view | 40 / collapsed beyond LOD0 | 1 per tile |
| Block shells (§10), far | about 260 blocks, merged per 2 km sector | 20 | 1–2 |
| Churches with chapiteles | 14 | 260 / 60 | 1 + 1 |
| Lamp posts (3 variants in one mesh) | about 420 | 60 / 14 | 1 + 1 |
| Small furniture (benches, bollards, bins, planters) | about 600 | 24 | 1 |
| Kiosks, shelters, metro mouths | about 40 | 120 | 1 |
| Crowd groups (cards) | 12 groups, 480 figures | 2 per figure | 1 |
| Train (4 cars) | 1 | 1.2 k | 1 + 1 (Medium up) |
| Teleférico cabins | 20 | 60 | 1 (Medium up) |
| Jets | about 200 | particles | shared with the particle system |

**One mesh, several variants.** Variants that share a draw keep all their vertices. The vertex shader collapses the
unused ones to a point, using a per-instance `kind`, and does the same for buildings beyond LOD0. Nothing is rebuilt on
the CPU while racing.

### 3.4 Budget against `LAYOUT.md`

Worst views on Medium, counting only what this file owns:

| View | Draws (main + shadow) | Triangles in the frustum |
|---|---|---|
| Grid, looking south (D1 LOD0, D2 LOD1, D3 LOD1, blocks, furniture, crowds) | about 24 | about 70 k |
| Stadium flight (D2 LOD0 + crowd, D3 LOD1, blocks) | about 20 | about 75 k |
| Gran Vía, dusk (D5 LOD0, D4 LOD1, neon, blocks) | about 22 | about 65 k |
| Cuesta brow (D6 LOD0, D7 LOD1, train, cabins, jets) | about 22 | about 55 k |

`LAYOUT.md` §4 reserved, for these same items:
- **Draws:** about 28. That is towers 2, La Caldera 4, other landmarks 2, blocks 6–8, crowds 2, neon and screens 2,
  train 1, teleférico 2, bridges 2, horizon 1, and part of water 3.
- **Triangles:** about 210 k for the landmarks, plus an unstated share for the blocks.

So this plan sits inside the reservation with headroom. The headroom is best spent on the towers' detail (§5) and on the
crowd, not on more calls.

**Low** drops:
- crowd cards beyond 150 m, and half the stadium rows;
- the neon chase (neon stays static and lit);
- jets (frozen as translucent cones), the train and the cabins (as `LAYOUT.md` says);
- the arms-up swap, flares and phone sparkle;
- LOD0 beyond 228 m.

**Load.** Atlas A takes about 120 ms and landmark geometry about 150–250 ms for both routes' fixed props, built once per
city and cached (framework §1.1, rule 1). Atlases C and D, the movers and the crowd build after the first frame. Drive to
racing stays under 15 s.

**Memory.** GPU textures:
- A: 21 MB with mips at 2048²;
- C and D: 5 MB each.

Vertex buffers are about 6 MB for the landmarks and about 3 MB for the instanced kits. Nothing is downloaded.

---

## 4. Hero: La Caldera

### 4.1 Concept

A copper cauldron sunk into the plaza. The pitch is 14.6 m below the plaza, and the rim rises 48 m above it along the
east and west stands. It has three readings:
- **From the Gran Paseo:** the rim's saddle and the teal mouth of the Puerta Norte close the 760 m straight.
- **From the air:** a bowl with two crescent roofs.
- **From inside, in flight:** you enter through the north portal, cross the pitch 27 m up between two walls of fans, pass
  Ring B over the centre spot, and leave through the south portal straight at the column on the Plaza de la Columna.

The façade is a field of **vertical copper fins** with a bellied profile and louvres. The fins twist open and shut in
four waves round the bowl, so the low sun catches them in bands.

### 4.2 Frame (world coordinates)

| Item | Value |
|---|---|
| Centre, façade ellipse | (0, −900); semi-axes 84 m (x) × 76 m (z): 168 × 152 m |
| Plaza level outside | 52.4 at the north portal, 51.4 at the south, sampled 6 % outside the ellipse (`plazaAt`) |
| Pitch | y 37.8; grass 68 × 105 (along z), albero surround to 80 × 117 |
| Rim height above the plaza | `max(48 · smoothstep(30, 72, \|x\|), 18)`: 48 m along the sides (top y ≈ 100), 18 m at the ends |
| Glide line | x = 4.2 at the north façade to 5.0 at the south (taken as 4.6); y 57.3 at z −975, 64.9 over the centre, 55.8 at z −825 |
| Portals | 40 m wide (x −15.4 to 24.6), 11.2 m clear above the plaza, upper corners r 3 m, 3.6 m deep bronze soffit |

### 4.3 Parts (LOD0)

| Part | Recipe | Material |
|---|---|---|
| Fins | About 210 blades at 2.4 m arc spacing on the façade ellipse. Each is 2.4 × 0.4 m in section, 7 segments tall, from the plinth (3.2 m) or the portal top up to the rim. **Belly:** inward offset −4.3 + 3.0 · sin(π(0.15 + 0.75t)) for height fraction t, which bulges 1.6 m at mid-height. **Louvre angle:** 0.6 · sin(4φ) rad. Every 7th blade is bronze. | M_CITY copper / bronze (per-blade roughness jitter) |
| Concourse wall | Glass ring 4.6 m inside the façade, plinth to rim; warm at night (window class "glass bronze", 80 % lit) | M_CITY glass |
| Plinth | Terracotta brick band, 3.2 m, open in the portals | M_CITY brick |
| Rim lip | Copper tube r 0.9 along both saddle arcs, plus a teal LED strip inside it. A flush LED ribbon crosses each lintel. | M_CITY copper + M_GLOW |
| Portals | Lintel = the end wall above 11.2 m; bronze coffered soffit (atlas A 6.5); 0.7 m teal LED outline round the opening | M_CITY + M_GLOW |
| Lower tier | All round; from the pitch edge (front superellipse 40 m out at the sides, 54.7 m at the ends) up 23 m to just under the plaza; 6 bands | M_CITY seats (A 5.6) |
| **Vomitorio slot** | In each end tier, within 13 m of the glide line, every vertex is held at least 10.4 m under the glide line: a dark slot under each portal, like a players' tunnel | M_CITY concrete |
| Middle tier | Sides only (rim ≥ 24 m); front 4.5 m above the plaza, 17 m deep, slope 0.62, **teal fascia** | M_CITY seats + M_GLOW fascia |
| Upper tier | Sides only (rim ≥ 40 m); front 23.5 m above the plaza, 16 m deep, slope 0.72 | M_CITY seats |
| Roofs | Two crescents over the east and west stands. The inner edge is at max(40/|sin θ|, face − 6), so never inside \|x\| = 40, at 3.5 m below the rim. Zinc top, warm underside, bronze fascia, bronze ribs every 6°, a teal LED line and a **flood strip** (the floodlights) along the inner edge. | M_CITY + M_GLOW |
| Pitch | 10 mowing stripes; lines and goals in GP cream `#f4f1ea`; albero surround; a 1 m LED board ring at the pitch edge (GP panels, scrolling) | M_CITY pitch + M_GLOW |

**Measured** (`run_caldera.ts`, `CALV=C`, portal half-width 20, corner r 3):

| LOD | Tris | M_CITY | M_GLOW | Notes |
|---|---|---|---|---|
| 0 | 21,464 | 20,272 | 1,192 | 144 polar segments; real fins |
| 1 | 5,288 | 4,704 | 584 | 72 segments; fins become a skin (atlas A 3.6); 3/2/2 tier bands |
| 2 | 3,432 | 2,896 | 536 | 36 segments; 1 band per tier |
| Crowd cards | about 6 k / 2 k / 0 | M_CROWD | | rows every 1.6 m of tier depth, 72 segments |

### 4.4 Clearances (measured on LOD0)

| Rule | Result |
|---|---|
| b: inside the 8.6 m band, at least 10 m under the glide line | **10.40 m** (the slot); the portal floor and concourse at plaza level are ground, 4.06 m under it |
| c: the lintel over the flight at least 4 m | **5.69 m** |
| c and e: posts and tall parts beside the flight | end-wall piers **20 m** each side; the lintel's underside reaches 15.3 m out only at 5.5 m over the line (it is the arch) |
| e: stands and roofs | at least 35 m from the line |
| a: roads | upper structure **7.2 m** from the nearest corridor edge (the Ronda) |
| Ring B | (4.6, 65.0, −899.7), r 5.5, inside the glide tube |

LOD1 and LOD2 sample the slot more coarsely: it is 9.55 and 8.78 m under the line there. They only show beyond 390 m,
never in the flight. The build should still sample the end tiers at the portals' 1 m steps (`ringPhis`), so the
numbers hold at every LOD.

### 4.5 Night and weather

- **LED chase.** The teal ribbon runs round the rim at 45 m/s, about the cars' speed: `phase = s_rim − 45·uTime`. On the
  race's gate event it locks to the leader's z, so it races the car.
- **Floodlit pitch.** The pitch's emissive is `uLights × 0.35 ×` grass. The flood strips glow `#fff4d6`, and the fins get
  a warm uplight that fades over the bottom 20 m (`uUp`). The concourse glass glows warm through the fins.
- **Rain.** Copper roughness −0.15 and the albero darkens. Nothing new is needed.

### 4.6 The crowd, the wave, the tifo and flares

- **Cards.** M_CROWD quads stand on every row of the side tiers and the lower end tiers, facing the pitch, about 6 k tris.
  At LOD1 and LOD2 the seat texture (A 5.6) carries painted crowd instead.
- **The wave.** Each card carries `aPhi` (its angle round the bowl). It lifts `0.5 · max(0, cos(aPhi − uWavePhi))^8` m
  and swaps to the arms-up cell when the lift passes 0.3 m.
  - By default, `uWavePhi = 0.52 · uTime`: once round in 12 s.
  - When a car takes the gate, `uWavePhi` follows the angle of the leader's position. The stands rise beside you as you
    fly through.
- **Phone lights.** At night, 3 % of head pixels sparkle: `hash(cell, floor(uTime·2)) > 0.97`.
- **The tifo.** It covers the south end's lower tier, facing the incoming cars. It shows a vast amber wing over a low sun
  disc on ink, edged in cream cards, with `DRIFTWING GP` in cream. These are the game's own marks, so no club, crest or
  city arms. It is painted in atlas D and mapped over the cards. It stays below the slot's line.
- **Flares.** Eight emitters on the north and south lower tiers, amber and teal smoke, from the existing tyre-smoke
  particles with tinted colours. Medium and up only.

### 4.7 Cameras and set pieces

- The fixed camera from `LAYOUT.md`, on the west roof at (−60, 105, −900), 4.6 m above the roof, looks east and down
  along the glide. In the framework it is `setPieces` kind `glide` at s 708.
- Add one `crane`: (60, 140, −1,090), looking at the north portal, for the race intro on the circuit.
- TV-camera blocker bands (`World.blockers()`):
  - the stand cylinders, r 70–84, y 37.8–101.6, minus the portal sectors;
  - each portal pier, r 20 at y 52–70.

### 4.8 Originality

- **No club in it.** No name, crest, mascot, club colours or kit stripes. The crowd uses terracotta, ochre, teal, copper,
  ink and a little cream. Nothing is white-dominant. There are no red-and-white or blue-and-white pairs. Pitch lines and
  goals are GP cream.
- **Not a copy of either Madrid stadium.** It is an elliptical copper vessel with vertical bellied louvre fins, a saddle
  rim and two end portals.
  - It is not the rectangular volume wrapped in horizontal steel lamellae, with a retractable roof, of Madrid's best-known
    stadium.
  - It is not the undulating translucent roof, with red seats, of the other.
- **The name.** "La Caldera" is a common noun ("the cauldron").

---

## 5. Las Torres del Norte and Las Gemelas

Ground: the tower plazas are at y ≈ 58. All five are measured in `lm/towers.ts`:

| | LOD0 | LOD1 |
|---|---|---|
| Measured | 4,328 | 1,308 |
| With the details below | about 10 k | about 1.8 k |

The towers stand behind the start. From the promenade they are on the skyline 2.6 km away, so **LOD1 must hold each
silhouette**, and it does (`towers_aerial.png`).

### 5.1 Torre Lumbre, the lantern (110, −1,640), ground 58.6

| Part | Recipe |
|---|---|
| Plan | 44 × 44 square, 6 m chamfers (octagonal corners) |
| Lobby | 0–8 m, sandstone (A 4.2), recessed 1 m |
| Shaft | 8–196 m, bronze curtain wall (A 3.0, office lights, cool), copper bands 0.8 m every 24 m (6 floors). LOD0 adds vertical copper mullion fins every 3 m on the chamfers. |
| Setback | 196–206 m, 38 m chamfered square, copper ring at 205.4 |
| **Lantern** | 206–230 m: 8 copper posts (1.2 × 1.2), 3 rings r 15 at 212, 218 and 224, a glowing core cylinder r 9–11 (M_GLOW, amber `#ffc27a`, on at `uLights` > 0.05; by day a warm glass look), and a crown ring r 16.2 at 229.4–230.8 |
| Spire | copper cone 6 m, mast to 240, red aviation light (M_GLOW, blink 1 Hz) |
| Tris | 1,288 (LOD0, 8 posts), 344 (LOD1, 4 posts) |

It reads as a giant copper *farol*, a street lantern. The intro camera drops past the glowing crown.

### 5.2 Torre Abanico, the fan (−115, −1,600), ground 57.9

| Part | Recipe |
|---|---|
| Plan | a fan: a circular sector radius 50 m, inner radius 8 m, ±22°; the apex west, the arc facing east to the avenue; 44 × 38 m, inside `LAYOUT.md`'s 50 × 38 |
| Podium | 10 m stone on the whole plan |
| Pleats | 9 radial V-folds (each a prism whose outer edge pokes 2.2 m out at mid-pleat), alternating blue and teal glass (A 3.1). Heights 185 + 20 · sin(π(i + 0.5)/9): the centre is tallest at 205, the ends at 188, like the ribs of an open fan. A white 1.2 m rib cap on each, and a white crease fin at each fold. |
| Tris | 688 / 364 |

It reads as a fan, or *abanico*, from the avenue: the pleated arc. From the north and south it reads as a stepped crest.

### 5.3 Torre Celosía, the lattice (125, −1,760), ground 59.5

| Part | Recipe |
|---|---|
| Body | a 40 × 40 square turning 45° over 180 m, lofted from 30 slices at LOD0 (6 at LOD1); dark glass behind a white diagrid lattice (A 3.2, alpha holds the lattice-light pattern) |
| Corners | white tubes r 0.9, following the twist |
| Crown | a white plate, then a lens (lathe r 10, 7 m) glowing teal at night |
| Tris | 1,308 / 300 |

### 5.4 Torre del Gnomon, the sundial (−120, −1,780), ground 59.2

| Part | Recipe |
|---|---|
| Body | 42 × 42, 2 m chamfers, 172 m; pale stone ribs (pilasters) every 6 m on each face (LOD0 geometry, LOD1 texture A 3.3) |
| Dial | a stone plate on the roof with hour lines (A 6.1) |
| Gnomon | a bronze blade 0.8 m thick in the north–south plane. Its edge rises toward the north at **40.4°, Madrid's latitude**, so it is a real sundial style. Base 21 m long, top at 190.9 m. Red light at the tip. |
| Tris | 480 / 144 |

The armillary globe on the Glorieta (§6.1) uses the same 40.4° axis. The two quietly agree.

### 5.5 Las Gemelas and the sky-bridge (±52, −1,527), ground 57.5 / 57.8, road 58.4

| Part | Recipe |
|---|---|
| Towers | each 36 × 36 to 130 m, setbacks 32 × 32 to 140 and 26 × 26 to 150; sand stone with deep vertical window slots (A 3.4); stone string course every 26 m; a 40 × 40 × 6 m podium with steps (crowd spot R1 at (−26, −1,545)) |
| Sky-bridge | a glass tube 68 m (x −34 to 34) × 9 m × 7 m. **Underside at road + 42 = y 100.4.** Copper Warren trusses on both faces: 10 panels each, top and bottom chords. Teal LED lines under both edges. |
| Tris | 564 / 156 measured; about 1.5 k with vertical stone piers on the shafts at LOD0 |
| Clearances | inner faces at \|x\| = 34, so 34 m from R1's glide line (rule e: 20); the bridge is at least 34 m over R1's flight apex of 7.6 m over the road (rule c: 4) |

R1's lip sits 3 m south of the bridge's centre line. The pack launches from right under it, with Ring A 57 m beyond.

### 5.6 The tower plazas

- **Paving:** granite setts in bands (A 4.6).
- **Planters:** stone, with olive trees (a scenery kind).
- **Flags:** 16 poles with GP pennants in ink, amber and cream.
- **Grid side:** low stone benches and two kiosks.
- **Crowds:** cards at (±24, −1,676).
- **Lighting:** modern teal-grey double-arm lamps along the avenue (§11).

### 5.7 Originality

Nothing leans, and there is no tower group copy:
- **Lumbre** is a copper lantern cage on a chamfered shaft, not a faceted glass crown.
- **Abanico** has a radial pleated fan plan.
- **Celosía** is a square twist with a white diagrid, without the stacked cubes or exoskeleton spine of famous twisting
  towers.
- **Gnomon** carries a sundial blade.
- **Las Gemelas** are square stone shafts with flat crowns and a copper truss bridge. They do not have the star plans,
  pinnacles or steel of the famous twin towers with a sky-bridge.

---

## 6. Along the Gran Paseo

### 6.1 Glorieta del Globo (16, −1,272), island ellipse 50 × 90, ground 56.1

| Part | Recipe |
|---|---|
| Island | stone kerb, lawn, a low basin r 14 round the plinth with 12 low jets (Medium up) |
| Plinth | three stepped granite drums (r 9, 7 and 5; 2 m each): 6 m |
| Armillary sphere | diameter 16 m on a bronze ring stand 2 m tall. The **axis** rod is tilted 40.4° toward the north, out 2 m beyond the sphere, so the top is 24 m. Rings are bronze tori: equator, ecliptic (23.4° to it, a wider band with ticks, A 6.2), two colures, two tropics and two polar circles. LOD0 has 8 rings at 48 × 6 segments; LOD1 has 3 rings at 24 × 4. A gilded sun ball r 1.2 sits at the centre. |
| Night | warm uplight on the plinth; the gilded ball glows faintly; the basin's jets lit teal |
| Tris | about 4 k / 700 / 200 |
| Clearances | 14.8 m to the corridor (`LAYOUT.md`); no glide near |

### 6.2 Rail cutting, rail bridges and the train

- **Cutting** (z −1,470, x −1,250 to the far terrain east; 26 m wide, 9 m deep):
  - vertical retaining walls of brick (A 4.4) with granite coping and buttresses every 8 m (texture plus a 0.6 m relief
    every 4th);
  - two tracks: rails as thin boxes in 100 m segments, sleepers and ballast in A 5.4;
  - catenary portals every 50 m (2 posts and a beam, 30 tris), wires as thin quads.
  - About 3 k tris along the visible 1.2 km.
  - A tunnel mouth in rusticated granite at x −1,250, where the cutting enters the plateau.
- **Rail bridges at x = 0 and x = −280** (`dressedSpans`; the road mesh is the deck):
  - plate-girder fascias in bronze-green paint with rivets (A 6.6), 26 m;
  - four granite corner pylons 3 m tall with iron lanterns. They stand 10 m from the road centre, so outside R1's 8.6 m
    band (rule a) and under 10 m tall (rule e doesn't apply).
  - About 600 tris each.
- **Train** (4 cars, 100 m; Medium up):
  - generic commuter cars with rounded noses, cream with one teal band, copper-brown roofs, dark windows lit warm at
    night;
  - about 300 tris a car, moved per frame along x at 25 m/s on a loop, entering and leaving through the tunnel mouth and
    the far terrain.
  - No real operator livery: not white with a red stripe.

### 6.3 Plaza de la Columna (0, −550): lid 34 × 100 over the underpass, plaza level 49.9

| Part | Recipe |
|---|---|
| Lid edges | granite balustrades along the slot's two long sides (A 6.7), stone posts every 3 m (LOD0) |
| Underpass mouths | at z −600 and −500: rusticated granite portals (A 4.1) with a flat-arched head 6.9 m clear, a carved keystone, two bronze lanterns. Ramp retaining walls in granite, stepping with the ramp. |
| **Column** | 40 m on the lid's centre. Pedestal 8 × 8 × 6 m with carved panels (abstract laurel, A 6.5) and four bronze lamps. Shaft a fluted lathe, 16 flutes, diameter 3.2 to 2.8 m, 26 m. Capital 2.5 m (a stacked lathe). Figure plinth 1.5 m. **Bronze figure, 4 m:** *La Navegante*, a cloaked woman holding an astrolabe up to the north. Built from a lathe robe, a sphere head, cylinder arms and a torus-ring astrolabe. |
| Plaza | radial paving (A 4.7) round the column; four small fountains (Medium up); GP pennants |
| Tris | about 2.5 k / 500 / 150 |
| Clearance | road under the lid 6.9 m (rule c: 6.5) |

### 6.4 Parque de la Alameda (620, −85)

- **Glass pavilion,** 40 × 20 on the lake's shore:
  - an iron-and-glass hall with a barrel vault and a small glass dome (lathe), on a brick base;
  - glowing warm at night;
  - about 1.2 k tris.
- **Colonnade:** a semicircular stone colonnade (14 columns) on the lake's east shore, 0.8 k tris.
- Both sit more than 130 m from any road, so they are LOD1 from every route.

---

## 7. Plaza de la Diosa

### 7.1 Fuente de la Diosa (−48, 0), basin r 18 at y 43.5

| Part | Recipe |
|---|---|
| Basin | stone rim (lathe profile, 0.8 m tall, r 18) round a water disc (the river material, calm 0.7) |
| Rock | a central rocky mound r 5, 2.5 m (lathe with noise) |
| Chariot | a scallop shell 6 m long (half-lathe with 12 ribs), on two wheels (tori) |
| **Bulls** | two bronze bulls striding out of the water ahead of the chariot. Each has: an ellipsoid body 3.2 × 1.6 × 1.3 m; a deep chest (sphere); a box-and-sphere head lowered; horns as curved tapered tubes; 4 tapered-cylinder legs, one foreleg raised; and a tail tube. |
| **Goddess** | seated on the chariot, 4 m. A lathe robe and the torso, a sphere head, a wreath of wheat (torus with spikes). She holds a wheat sheaf (a bundle of 12 thin cylinders with a cone head) raised in her right hand, and a sceptre. Marble `#e8e2d6`. Top of the sheaf at 9 m above the water. |
| Jets | 8 arching jets from the rim toward the centre, plus a spout from each bull's nostrils (Medium up) |
| Night | warm uplight on the goddess from the basin; jets lit teal |
| Tris | about 3 k / 900 / 200 |

### 7.2 Palacio del Telégrafo (80, 80), 80 × 100 × 40 m, ground 44.3

| Part | Recipe |
|---|---|
| Body | 80 × 100 × 28 m to the cornice, white limestone with a tall arched grand order (A 0.7, the whitest stone in the city); arcade base (A 1.1); a balustrade with urns |
| Corner turrets | four, 10 × 10 to 36 m, slate pyramid caps to 42 |
| **Clock tower** | at the centre of the west façade, facing the fountain at (47, 80): 14 × 14 to 56 m; a 4-sided lantern stage with clock faces (A 6.0, glowing at night) to 64; a slate spire with pinnacles to **70 m** |
| Front | 9 round arches at ground level on the west façade (geometry at LOD0), the arcade's depth 4 m |
| Tris | about 4 k / 900 / 250 |

Coming down the Gran Paseo it stands ahead and to the left, white and gold against the evening sky.

### 7.3 Puerta del Poniente (0, 230), 40 × 10 × 20 m, ground 43.5

| Part | Recipe |
|---|---|
| Body | the elevation drawn as a shape with five holes and extruded 10 m: three round arches (centre 6 m wide × 11 m tall, sides 4.5 × 9) and two square-headed side passages 3.5 × 6 |
| Order | paired pilasters between the openings, rusticated piers (A 4.1), an entablature at 15 m |
| Attic | 15–20 m: a central panel with a sun disc in relief (no arms or lettering), flanked by four flaming urns (lathe, 12 segments) and two trophies of stacked shields and helmets |
| Tris | about 3 k / 600 / 120 |

It closes the Gran Paseo's axis beyond the fountain and is lit gold at dusk.

### 7.4 Edificio Fénix (−115, 88), 50 × 45 wedge, ground 42.9

| Part | Recipe |
|---|---|
| Plan | a wedge between the Gran Vía and the cross street, its point rounded (r 8) and facing east toward the fountain |
| Body | 30 m: six storeys plus an attic in cream stone (A 0.2 / A 2.4). A giant order of paired columns round the rounded corner over three storeys, iron balconies, slate mansard behind |
| **Corner crown** | a drum r 7 × 6 m with oculi, a slate ogee dome (lathe) with gilded ribs, a small lantern |
| **Phoenix** | gilded, wings half-raised as if rising: an ellipsoid body, an S-neck tube, two fan wings of 5 feather blades each, a tail fan of 7. The tip of the wings at **45 m**. On a short flame-shaped plinth (gilded cone with 6 tongues). No rider, no lettering. |
| Tris | about 3.5 k / 800 / 200 |

---

## 8. The Gran Vía

### 8.1 The frontage kit (x −130 to −790, both sides)

`LAYOUT.md` fixes the frontage:
- façade planes 14.5 m from the road centre, so 4.9 m beyond the corridor edge (rule a);
- heights 30–55 m;
- a 29 m canyon.

The frontage follows the road's polyline, including the kink at the Plaza del Cine.

**Plots.** Widths are 14–28 m from a seeded list, and only the front 20 m is modelled; the blocks behind hide the rest.
There are about 70 plots in all.

| Style | Storeys / height | Recipe |
|---|---|---|
| GV1 Beaux-Arts | 8 / 34 m + 5 m mansard | cream stone (A 0.2), rusticated base, balconies on 2nd and 6th, zinc mansard with oval dormers (A 2.0) |
| GV2 Art Deco | 11 / 46 m + stepped crown 8 m | brick piers and stone spandrels (A 0.5), three setbacks, a flagless mast |
| GV3 Neo-Baroque corner | 9 / 40 m + dome or turret 14 m | ochre stone, statues on the cornice, the corner crown (below) |
| GV4 Rationalist | 7 / 28 m | pale ribbon windows (A 0.4), a cylindrical corner drum with a glazed top band |
| GV5 Cinema palace | 5 / 26 m | a vertical blade sign 18 m (M_GLOW `CINE` or `TEATRO`), a 3 m marquee with chase bulbs, a plain stone front above |
| GV6 Hotel | 10 / 38 m | brick with stone balconies, rooftop letters `HOTEL` on a steel frame |

**Corners.** There are six corner buildings, at the cross streets x ≈ −200, −330, −450, −560, −690 and −790. Each
carries one crown:
- **a slate dome:** a lathe of 24 segments with gilded ribs, a lantern and a statue;
- **or a turret:** a cylinder and a cone.

The statues are generic classical types in our own poses: a bronze quadriga, a winged trumpeter (*Fama*) and a gilded
torch-bearer. They are about 1.2 k tris each at LOD0 and 250 at LOD1.

**Neon** (M_GLOW, atlas C):
- **Blade signs:** 14.
- **Rooftop letter signs:** 10 (`LUCES`, `HOTEL`, `DRIFTWING GP`…).
- **Marquees:** 8.
- **Window signs:** about 30 (`CAFÉ`, `TAPAS`, `BAILE`, `HELADOS`).

They animate:
- the bulbs chase at 6 bulbs a second;
- 2 signs have a flickering letter;
- each sign has its own phase.

On Low the neon is lit but still.

**Tris.** Plots about 10.5 k, corners 7 k, neon 2.5 k: about 20 k at LOD0, 6 k at LOD1, and 1 k at LOD2 (block shells).

### 8.2 Plaza del Cine (−450, 18)

- **Screens:** three LED screens on the façades round the kink:
  - a 16 × 9 m landscape;
  - a 12 × 20 m portrait on a corner;
  - a curved 24 × 6 m band.
  - They are M_GLOW quads that cycle atlas C's four GP panels every 4 s, with a scroll and wipe.
  - There is no live video, no brands and no film titles.
- **Frames:** steel, in M_CITY.
- **Plaza:** paving, a kiosk and two benches.
- About 400 tris.

### 8.3 Plaza de España (−800, −10), garden 100 × 90

| Part | Recipe |
|---|---|
| Monument | a stepped stone pylon 22 m: three stacked, tapering blocks on a 14 × 8 m terraced base; a carved band of open books (relief, A 6.5) |
| **Riders** | in front, on a low plinth, two bronze riders from the public-domain novel, **in our own composition**: a tall thin knight on a lean horse with a raised lance, and a short round squire on a donkey, side by side, heading west |
| Pool | 40 × 12 m in front, reflecting the riders (the river material) |
| Garden | hedges, two fountains, benches; olive trees from the scenery kit |
| Tris | about 3 k / 700 / 150 |

### 8.4 Torre de la Plaza (−760, −175) and Edificio Mirador (−880, −165)

They close the Gran Vía's view: brick and stone, in a generic 1950s style.

**Torre de la Plaza** (40 × 30, 140 m):
- a slab with a projecting central spine;
- step-backs at 100 m and 120 m;
- a flat crown with a lattice antenna mast and red lights;
- brick with stone window surrounds (A 0.5);
- about 800 tris.

**Edificio Mirador** (60 × 40, 115 m):
- three stepped blocks: 60 × 40 to 70 m, 44 × 30 to 95, and 28 × 20 to 106;
- a **crown loggia:** an open stone colonnade of 7 round arches each way with a flat roof, up to 115 m. It is the
  *mirador*, a viewpoint, lit warm at night;
- about 1.2 k tris.

### 8.5 Templo de Poniente (−950, −220), ground 46.4

Three parts on an east–west axis, in a 120 × 40 m pool (y 46.4):

1. **The east pylon gate:** two 4 × 6 m trapezoid towers with walls battered at 4°, 10 m tall, and a lintel with a
   cavetto (gorge) cornice.
2. **The west pylon gate:** the same at 8 m, 12 m further west.
3. **The temple:** 20 × 12 × 9 m, battered, with a cavetto cornice. It has a portico of four columns with papyrus
   capitals (lathes) and a dark doorway.

- **Sandstone:** A 4.3, with abstract incised bands. There are no invented hieroglyph texts.
- **Night:** warm uplight and its reflection in the pool.
- About 1.8 k / 400 / 100 tris.

From the end of the Gran Vía it is silhouetted against the sunset.

---

## 9. The Cuesta and the river

### 9.1 Jardines de la Cuesta (−1,110, 60), 380 × 380 on the escarpment

- **Terrace walls:** five granite walls 2 m tall along the contours, 300 m each, with a stone coping, merged strips
  following `madridHeight`.
- **Stairs:** 12 flights in zig-zags between the terraces, with balustrades (A 6.7).
- **Fountains:** three small basins with one jet each.
- **Pergolas:** two, of stone posts and timber beams.
- **Trees:** cypress and umbrella pines from the scenery kit, at least 8.6 m from R2's glide line.
- **R2 mirador dressing:** a timber deck (A 5.3) on the 22 m ramp kit. Steel rails stop 3 m short of the lip on both
  sides. Two lamp posts and a bronze orientation table stand off the road on the north side.
- About 3.5 k tris.

### 9.2 Palacio del Ocaso (−980, 450), 140 × 140, ground 42.9

| Part | Recipe |
|---|---|
| Body | a hollow square, 140 outer and an 80 m court, 32 m tall: a granite rusticated podium 8 m (A 4.1), above it cream stone with a giant order (A 0.7), cornice and balustrade |
| Corner pavilions | four, 26 × 26, raised to 40 m, slate-hipped roofs |
| West front (the show face, over the beach and the sunset) | a central pavilion 40 m wide with a pediment and a slate cupola (lathe) to 48 m, a balcony |
| Statues | 60 small figures on the balustrade (instanced into the district mesh, 40 tris each; LOD0 only) |
| Night | warm uplight on the cream stone; windows 40 % lit |
| Tris | about 5 k / 1.2 k / 300 |

### 9.3 Basílica de San Telmo (−1,000, 610), 70 × 110, ground 41.2

| Part | Recipe |
|---|---|
| Plan | Latin cross: a nave 24 m wide along z (110 m) and a transept 70 × 24, both 26 m to the cornice, cream stone (A 0.7) with terracotta tile roofs (A 2.1) |
| Dome | a drum r 12 × 14 m on the crossing at 30 m (with windows), a slate ogee dome r 13 with gilded ribs to 62, a lantern r 3 to 70, a finial cross to **72 m** |
| Front towers | two, 9 × 9 to 40 m, each ending in a **chapitel**: slate pyramid, bulb, needle to 55 m |
| Rose window | in the front (A 6.3), glowing warm at night |
| Tris | about 4.5 k / 1 k / 300 |

The dome is the promenade's landmark. The towers repeat the chapitel motif seen across the city (§10.3).

### 9.4 Playa de los Surtidores (−1,372, 655), 94 × 410

- **Sand:** the terrain's paint, in A 5.2's colour, with lawns at the ends.
- **Jet fields:** three fields of 7 × 4 nozzles: bronze rings flush in granite pads, 16 tris each. Particle jets
  2–6 m tall run programmes: a wave across a field, a breathing pulse, a chase.
- **The jet curtain beside R3:** 40 nozzles 3 m apart along x = −1,417, from z 561 to 681. That is 16 m from the glide
  line and outside the 8.6 m band. The jets are 8–14 m tall. They are water effects, not solid, so rule e doesn't
  apply. They are lit teal and amber from the nozzles at night.
- **Parasols:** 60, instanced in the district mesh at 30 tris each. Their canvas is in three plain colourways: straw,
  teal stripes and terracotta. There are no brands.
- **Loungers:** 80. Also two showers.
- **The kiosk:** a small *chiringuito*, a timber kiosk with a `HELADOS` neon.
- **R3 kicker dressing:** sand-coloured concrete, teal chevrons, two low stone bollards outside the barrier.
- **Tris:** about 5 k plus jets. On Low the jets freeze as translucent cones.

### 9.5 Puente de las Nueve Lunas (z 900, x −1,265 to −1,545), deck y ≈ 17

| Part | Recipe |
|---|---|
| Elevation | one shape 280 m long with **nine segmental arches**, extruded 12 m (the deck's width). Piers 3.5 m thick at 31.5 m pitch; arches 28 m (27 m beside the land arch). Each arch rises 8 m from its springing; the springings follow the ground. |
| **Land arch over the run-off** (x −1,433) | **30 m span** (piers ±15 m), rise 8 m: radius 18.06, the centre 10.06 m below the road. Underside **6.59 m over the road's edge** (±7 m) and 5.24 m over the corridor's edge (±9.6). Rule c passes (6.5 m). The piers are 5.4 m beyond the corridor edge (rule c: 2.5 m beyond the wall line). |
| Cutwaters | triangular prisms on every pier's north and south faces (the canal flows south) |
| Stone | warm granite (A 4.0); the arch soffits in voussoirs (A 6.4) |
| Parapet | 1.1 m solid granite with a coping |
| **The nine moons** | a white globe lamp (r 0.6, M_GLOW) on an iron post above each arch's crown, on both parapets. Eighteen moons; the ones over the canal double in the water at night. |
| Tris | about 3 k / 800 / 200 |

### 9.6 Pasarela de la Cinta (z 200, x −1,455 to −1,505)

- **The deck:** a 60 m footbridge, 4 m wide, rising 1.5 m at mid-span, at y 10.
- **The ribbon:** a white steel ribbon twists 180° along the span as the handrail band. It is a tube geometry with
  rotated cross-sections.
- About 800 tris.
- It stands off the road. It is not a copy of the spiral or shell footbridges of Madrid's real river park.

### 9.7 Canal walls (x −1,494 and −1,446, z −4,200 to +4,200)

- **Walls:** granite ashlar 7 m high (A 5.5: water stain and mooring rings), coping, iron railing (A 6.6) on top. Steps
  down to the water every 400 m, and drain outfalls.
- **Mesh:** 50 m segments, 6 tris each, about 2 k tris in all, merged into D7.

### 9.8 Teleférico, (−1,050, −430) to (−2,150, −660), 1,124 m

- **Stations:** modernist boxes with glazed fronts and a visible bull-wheel (torus), 200 tris each.
- **Pylons:** four tapered square lattice towers, 30–50 m tall. Each is 4 legs and cross-bars, 200 tris.
- **Cables:** four thin quad strips.
- **Cabins:** 20 small rounded capsules in alternating cream and teal, with no logo. They are instanced and moved in the
  vertex shader along the cable's catenary: `t = fract(uTime·v/L + i/20)`. Medium up only.
- **Clearance:** 380 m from the nearest road.

---

## 10. The city fabric

### 10.1 Building kit (instanced; about 3,000 buildings)

**One geometry for every building.** It is a unit box body, a 0.6 m cornice band, and three roof variants (mansard,
pitched tiles, flat with parapet and tank). The variants are collapsed per instance. That is about 40 tris at LOD0.

**Per-instance attributes:**
- `size` (w, d, h);
- `style`, which picks the façade, ground-floor and roof cells;
- `tint` (a ±8 % hue and value shift);
- `roofKind`;
- `seed`.

The shader works out each storey's row and picks the ground-floor cell for storey 0, the attic cell for the top storey,
and the typical cell otherwise.

| Family | Where | Plot | Height | Façade (A row 0) | Roof |
|---|---|---|---|---|---|
| **Ensanche perimeter block** | between the routes, north and centre | blocks 100–120 m, perimeter buildings 14–18 m deep with a courtyard; plots 12–24 m; small 4 m corner chamfers | 6–9 storeys, 22–30 m | ochre, brick, cream, rose (cells 0–3) | zinc mansard (70 %), flat (30 %) |
| **Old city** | south-east and round the Plaza de la Diosa's back streets | irregular plots 8–16 m on bent streets | 4–5 storeys, 14–18 m | old-city ochre + timber balconies (cell 6), rose | terracotta tiles |
| **1950s–70s slabs** | east, toward the eastern hills | slabs 12 × 40–70 m, in rows | 10–14 storeys | 1950s brick (cell 5), pale ribbons (cell 4) | flat, antennas |
| **Offices** | round the towers | 30–60 m blocks | 8–12 storeys, 30–45 m | office glass (A 3.5), stone | flat with plant boxes |
| **Rail sheds** | along the cutting | sawtooth sheds 30 × 60 m | 8–10 m | brick | sawtooth (a roof variant) |

**Placement.**
- Fill the street blocks between the routes, keeping 4 m from corridor edges (rule a). The `blocks()` stand-in in
  `lm/context.ts` shows the method.
- Façades follow the street lines.
- Heights follow the family, with the ±1 storey noise seeded per plot.
- Ground floors open to the street side only.
- Inside 120 m of a landmark, buildings stop at 26 m so the landmark wins the skyline.

**LOD.**
- **Near:** instanced per 800 m tile; instances beyond LOD0 collapse in the vertex shader.
- **Far:** a **block shell** per block, about 20 tris: the hollow block's outer walls and a roof ring with the atlas's
  windows. Shells are merged per 2 km sector.
- **Low:** shells beyond 228 m.

**Night.** Homes light at 55 % at 21 h, falling to 25 % by 1 h. Shopfronts glow warm at street level; that is the
ground-floor cell's alpha.

### 10.2 Corner turrets

About 5 % of Ensanche corners carry a round mirador turret: a cylinder with a cone or small dome, 30 tris. They are
part of the building mesh's variant set.

### 10.3 Churches with chapiteles (14, instanced)

- **Church:** a nave box 14 × 30 × 16 m with a pitched tile roof.
- **Tower:** a bell tower 8 × 8 × 30 m (brick and stone, A 0.1) with louvred openings.
- **Chapitel:** a slate pyramid 6 m, a bulb (lathe), a slender slate needle 7 m and an iron weathervane, to about 48 m.
- **Cost:** 260 tris near, 60 far.
- **Placement:** in the old city and the Ensanche, 300–600 m apart, never within 20 m of a glide. They are the
  punctuation of every skyline view.

### 10.4 Skyline strip and the Sierra

- **The Sierra** is the framework's `backdrop` of kind `ridge`: snow-capped crests in the north arc, 300° to 60°.
- **The skyline strip:** an art extra, a 360° canvas band 4096 × 256 drawn beyond the far plane, like the backdrop. It
  shows:
  - far city silhouettes south and east: church chapiteles, two or three domes, generic slab towers and the eastern hills;
  - the Casa de Campo's tree line west;
  - nothing in the north, where the Sierra stands.
- It is painted at load, one draw, fogged by the sky's haze colour.
- It shows no real modern towers.

---

## 11. Street furniture and crowds

| Item | Recipe | Placement |
|---|---|---|
| **Lamp posts** (one instanced mesh, 3 variants) | (1) Cast-iron *farola*: a fluted post with a 4-sided lantern on a crook, 6.5 m (old city, Gran Vía, plazas, bridge approaches). (2) Double-arm teal-grey pole, 10 m (Gran Paseo, Ronda, towers). (3) Globe lamp on a short post, 4 m (promenade, beach). Glass is M_GLOW-style emissive through `aMat`, on with `uLights`. | On the road's `lampZones` (framework §1.4): one post at each pool centre, s = spacing/2 + k·spacing, on the zone's side, 1.2 m outside the corridor edge. Never within 8.6 m of a glide line. |
| Benches, bollards, bins, planters | one instanced mesh, kinds collapsed | plazas and wide pavements, 4 m from corridors |
| **Kiosks** | green-painted iron with a curved canopy, `PRENSA` or `HELADOS` neon only | 2 per plaza |
| Metro entrances | stairs down with an iron railing and a lantern sign reading `METRO` in plain cream on ink (no real logo, no lozenge) | 6, on the Gran Paseo and Gran Vía pavements |
| Bus shelters | glass and steel, showing GP posters (the game's own) | 8 |
| Flags | GP pennants (ink, amber, cream) on poles | tower plazas, Plaza de la Columna, start and finish |
| **Tribunas** (temporary stands) | scaffold stands 30 × 8 × 6 m with crowd cards and GP banners | start (tower plazas) and finish (the beach, (−1,405, 815)) |
| **Crowd groups** | M_CROWD cards, 2 tris a figure, cheering bounce | at `LAYOUT.md`'s spots: start (±24, −1,676) 40 each; R1 (−26, −1,545) 30; gate (−29, −1,025) 50 and (−29, −778) 50; R3 (−1,405, 600) 30; finish (−1,405, 815) 60 and the old bridge's parapet 30; circuit start/finish (−262 and −298, −990) 40 each |

---

## 12. Placement and `check-world`

Every landmark is in `props.fixed`. It is checked against both routes, because it exists whatever route is loaded.

| Landmark | Centre | Size (r, h) | a: corridor | a/e: glides | b/c | Note |
|---|---|---|---|---|---|---|
| La Caldera | (0, −900) | 84, 64 | 7.2 m | portal and stands as §4.4 | b 10.4 m; c 5.69 m | `underGlide` on the end tiers; portal = arch |
| Las Gemelas | (±52, −1,527) | 26, 150 | 24.4 m | 34 m from R1 | c: bridge ≥ 34 m over R1's flight | sky-bridge = span over road (42 m) |
| Torre Lumbre | (110, −1,640) | 31, 240 | 76.9 m | > 100 m | – | |
| Torre Abanico | (−115, −1,600) | 27, 205 | 21.4 m | > 100 m | – | |
| Torre Celosía | (125, −1,760) | 28, 182 | 102.8 m | – | – | |
| Torre del Gnomon | (−120, −1,780) | 30, 191 | 99.4 m | – | – | |
| Glorieta del Globo | (16, −1,272) | 25 × 45, 24 | 14.8 m | 138 m from R1's landing | – | |
| Rail bridges | x 0 and −280, z −1,470 | – | pylons 2.5 m beyond the wall | pylons 10 m from R1's line, 3 m tall | c: no span over the road | `dressedSpans` |
| Plaza de la Columna | (0, −550) | 17 × 50, 40 | over the road | – | c: 6.9 m | lid = span |
| Fuente de la Diosa | (−48, 0) | 18, 9 | 18.8 m | – | – | |
| Palacio del Telégrafo | (80, 80) | 64, 70 | 33.5 m | – | – | |
| Puerta del Poniente | (0, 230) | 21, 20 | 167 m | – | – | |
| Edificio Fénix | (−115, 88) | 34, 45 | 7.6 m | – | – | |
| Gran Vía frontage | x −130 to −790 | – | 4.9 m | – | – | |
| Plaza de España monument | (−800, −10) | 12, 22 | 15.2 m | – | – | |
| Torre de la Plaza / Mirador | (−760, −175) / (−880, −165) | 25 / 36; 140 / 115 | 53.2 / 41.6 m | – | – | |
| Templo de Poniente | (−950, −220) | 25, 10 | 135.9 m | about 185 m from R2's lip | – | |
| Palacio del Ocaso | (−980, 450) | 99, 48 | 250 m | – | – | |
| Basílica de San Telmo | (−1,000, 610) | 65, 72 | 388 m | – | – | |
| Beach jets and parasols | (−1,372, 655) | – | ≥ 4 m | curtain 16 m, parasols ≥ 14 m from R3's line | jets are effects | |
| Puente de las Nueve Lunas | z 900 | – | piers 5.4 m beyond the corridor | – | c: 6.59 m over the road edge | land arch = span |
| Pasarela de la Cinta | z 200 | – | off road | – | – | |
| Teleférico | (−1,050, −430) to (−2,150, −660) | – | 380 m | – | – | |
| Churches | 14 | 10, 48 | ≥ 4 m | ≥ 20 m | – | placed by rule |

---

## 13. Originality, landmark by landmark

| Item | Real echo | Why it is safe |
|---|---|---|
| La Caldera | Madrid's two big stadiums | §4.8: our own form, no club name, crest, colours or stripes |
| The four towers, Las Gemelas | Madrid's business-district towers; twin towers with a sky-bridge | §5.7: original forms; nothing leans |
| Glorieta del Globo | armillary spheres in general | a scientific instrument, public domain |
| Plaza de la Columna | 19th-century column monuments | a generic column; our own figure, *La Navegante* |
| Fuente de la Diosa | an 18th-century goddess fountain | our goddess has bulls and wheat, not lions; the old fountain is public domain anyway |
| Palacio del Telégrafo | early 20th-century white palaces | our own massing, tower and arcade |
| Puerta del Poniente | an 18th-century five-opening gate (public domain) | our own proportions; a sun disc instead of arms and figures |
| Edificio Fénix | Gran Vía's domed corner buildings (1910s) | a phoenix alone in our own pose, no rider, no lettering, no insurer's name; not the winged human figure on the real dome, whose sculptor's rights still run; optional rename (§0.3) |
| Gran Vía | the real avenue's styles | generic period styles; no real theatre, cinema or shop names; no brand neon (including the famous rooftop drink sign); words only from the list in §2.3 |
| Plaza de España riders | a public-domain novel's knight and squire | our own composition; not the 20th-century monument's group, part of which is still in copyright |
| Torre de la Plaza, Mirador | 1950s Madrid towers (architects' rights still run) | generic stepped brick; a loggia crown, not the real ornate one |
| Templo de Poniente | an ancient Egyptian temple (public domain) | an Egyptian style; no invented text |
| Palacio del Ocaso, Basílica | an 18th-century palace, a cathedral | our own massing |
| Playa, Pasarela | Madrid's 2011 river park | generic jets and parasols; the footbridge is a twisted ribbon, not the park's spiral or shell bridges |
| Puente de las Nueve Lunas | a 16th-century nine-arch bridge (public domain) | our own name, lamps and land arch |
| Teleférico | a real cable car | generic cabins, no livery or logo |
| Train | the commuter network | cream and teal, not the operator's livery |
| Metro entrances | the city's metro logo | the plain word `METRO` only, no lozenge or symbol |
| Flags | national, regional and city flags | only GP pennants are flown |
| Adverts | – | none; `brands: []`; the only marks are the game's own (`DRIFTWING GP`, the wing) |

No car makes, no other game's assets, and no models or textures downloaded.

---

## 14. Prototype files

| File | What it is |
|---|---|
| `lm/helpers.ts` | `Kit` (parts by material, triangle counts, place/merge), shape helpers (box, cylinder, lathe, torus, prism, grid, tube, fan), `dump()` for the renderer |
| `lm/glide.ts` | the gate's glide envelope and ground heights at every landmark (numbers in §4.2 and §5) |
| `lm/caldera.ts` | La Caldera, LOD0–2, variants A/B/C via `CALV` (C plus the 40 m portal = variant D, the default half-width now) |
| `lm/run_caldera.ts` | builds every LOD, checks the glide band (rules b, c and e), the façade ellipse and the corridor gap; writes `out/caldera.*` |
| `lm/towers.ts`, `lm/run_towers.ts` | the four towers and Las Gemelas, LOD0–1, triangle counts, `out/towers.*` |
| `lm/context.ts` | terrain, roads and stand-in blocks for the previews |
| `lm/render.py` | the flat-shaded preview renderer (numpy and PIL) |
| `lm/out/*.png` | previews named in the header |
