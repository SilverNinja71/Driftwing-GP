# Madrid look core: the frozen API (P2)

Everything under `src/cities/madrid/art/`. Landmark packages (P3, La Caldera) build **districts** with the `Kit`;
P4 uses the materials, their instanced twins and the atlas cells. `art/index.ts` exports `art: CityArt`, which
assembles every module; `src/cities/madrid/art.ts` re-exports it.

## `art/core.ts`

| Export | Signature | What it is |
|---|---|---|
| `Lod` | `0 \| 1 \| 2` | level of detail (Tier 1 builds 0 and 2) |
| `MatId` | `'city' \| 'glow' \| 'crowd'` | which material (atlas A, C, D) |
| `DistrictId` | `'D1' … 'D7'` | |
| `Paint` | `{ cls, cell, mat?, tint?, power?, tile?, seed?, variant?, ao? }` | how a piece is painted (below) |
| `At` | `THREE.Matrix4 \| [x, y, z, yaw?]` | where a piece goes |
| `Kit` | interface (below) | the district builder's toolbox |
| `DistrictDef` | `{ id, build(lod, kit), shadowLod?, update?(time, atm, camera), bands? }` | one district |
| `MadridKit` / `createKit()` | `class implements Kit` / `() => MadridKit` | adds `geometry(mat): BufferGeometry \| null` and `bounds()` |
| `districtsExtra` | `(defs: DistrictDef[], ctx: ExtrasContext) => CityExtra` | one extra for all seven districts |
| `buildDistrictLod` | `(def, lod) => { group, geos, tris }` | one LOD's meshes (for tests and previews) |
| `pickLod` | `(dist, current: Lod, sceneryDistance, low: boolean, built = BUILT_LODS) => Lod` | the pure LOD rule |
| `lodEdges` | `(sceneryDistance) => [0.6 sd, 2 sd]` | |
| `BUILT_LODS`, `HYSTERESIS` | `[0, 2]`, `0.1` | |

### `Paint`

- `cls`: the material class. For `'city'` a `MAT.*` (16 classes); for `'glow'` a `GLOW.*` mode; for `'crowd'` a `CROWD.*`.
- `cell`: the atlas cell. `CELL_A.*` for city, `CELL_C.*` for glow, `CELL_D.*` for crowd.
- `mat`: default `'city'`. `tint`: sRGB colour multiplying the atlas (default white). `power`: multiplies the tint (use
  it for emissive strength: LED teal at 3.0).
- `tile`: metres per atlas tile `[across, up]`. Default for atlas A is the cell's own (`tileA(cell)`: storeys 3.4 × 3.6,
  ground floors 4.2 × 4.6, materials 4 × 4); C and D default to 4 × 4 (a `quad` defaults to its own size, one tile).
- `seed` 0..255: which windows light, the copper ±0.1 roughness variation, the crowd card's angle round the bowl (the
  wave), the screen's phase. Default: hashed from the piece's position.
- `variant`: for instanced meshes (the twins collapse vertices whose variant isn't the instance's `iKind`).
- `ao`: darkening at the foot of the piece over its first 3 m (default 0.18 for city, 0 otherwise).

### `Kit`

All shapes are in world metres, built at the origin and then moved by `at`.

```ts
add(mat, geo, cls, cell, m?: Matrix4, paint?: Partial<Paint>): void   // any geometry (indexed or not)
box(w, h, d, p, at?)                                                   // standing on y = 0
prism(poly: [x, z][], y0, h, p, at?)                                   // plan polygon, either winding
cylinder(rTop, rBottom, h, seg, p, at?, open = false)                  // standing on y = 0
lathe(pts: [r, y][], seg, p, at?, arc = 2π)
torus(R, r, radial, tubular, p, at?, arc = 2π)                         // in the xy plane
tube(pts: Vector3[], r, segs, radial, p, at?)
fan(pts: Vector3[], p, at?)                                            // fan from the first point
grid(rows: Vector3[][], p, at?)                                        // two triangles per cell
quad(w, h, p, at?)                                                     // card facing +z, bottom centre at origin
tris(mat?): number
```

Texture coordinates are written for you: on walls, `u` runs along the wall (to the right as you face it) and `v` is the
height above the piece's lowest point (so storeys line up from each piece's base, and uplights fade with it); on flat
faces (|n.y| > 0.7) they are plan `x, z`. Tiles start at each face's own left edge (per face direction within one
call), so a `quad` with the default tile shows its cell exactly once, upright. All geometry ends up non-indexed, merged per material.

### How a landmark package builds a district

```ts
import * as THREE from 'three';
import { type DistrictDef } from './core';
import { MAT, GLOW } from './materials';
import { CELL_A, CELL_C } from './atlas';
import { LM } from '../places';

export function towers(): DistrictDef[] {
  return [{
    id: 'D1',
    build(lod, kit) {
      const { x, z, ground } = LM.lumbre;                                  // whatever places.ts exposes
      kit.box(30, 6, 30, { cls: MAT.STONE, cell: CELL_A.SANDSTONE_BANDS }, [x, ground, z]);       // podium
      kit.cylinder(14, 15, 200, lod ? 12 : 32, { cls: MAT.GLASS_BRONZE, cell: CELL_A.TOWER_BRONZE_WALL }, [x, ground + 6, z]);
      if (lod === 0) for (let k = 0; k < 8; k++)                           // copper bands, LOD0 only
        kit.torus(14.6, 0.4, 6, 48, { cls: MAT.COPPER, cell: CELL_A.COPPER, tint: '#d98b4f' },
          new THREE.Matrix4().makeRotationX(Math.PI / 2).setPosition(x, ground + 30 + k * 22, z));
      kit.cylinder(9, 9, 12, lod ? 8 : 24, { mat: 'glow', cls: GLOW.NIGHT, cell: CELL_C.LANTERN, power: 2 }, [x, ground + 206, z]);
    },
    bands: [{ x: 110, z: -1640, r: 31, y0: 58, y1: 298 }],
  }];
}
```

`build` is called once per built LOD (0 and 2 in Tier 1; also the `shadowLod` if it differs) at load. Its `'city'`
geometry at `shadowLod` (default 2) is the shadow proxy. Do not keep state between calls; read `lod` and choose segment
counts and details. Keep LOD2 to boxes, prisms and lathes at 8–12 segments.

### `districtsExtra(defs, ctx)`

- Builds every def's LODs at load; one `Mesh` per material per LOD (`M_CITY` 1 + `M_GLOW` 1 + `M_CROWD` 1 if used).
  Detailed meshes only **receive** shadows; one proxy mesh per district (its `shadowLod`'s city geometry) casts, on
  `SCENERY_SHADOW_LAYER` (7), visible only while shadows are on (`setShadows`).
- Per frame: the camera's distance to each district's **bounding box** (union of all its LODs) picks the LOD with
  `pickLod`, using `ctx.preset.sceneryDistance` (Low 380, Medium 650, High 850, Ultra 1,100) and `ctx.preset.name`.
  Medium and up: LOD0 to 2 × sd, LOD2 beyond; Low: LOD0 to 0.6 × sd, LOD2 beyond. A coarser LOD switches in at
  edge × 1.1, a finer one back at the edge. Then calls each def's `update`.
- Paints atlas A at build (1024² on Low, 2048² otherwise; anisotropy 4 on High, 8 on Ultra), atlas C on the second
  frame and D on the third; `M_GLOW` and `M_CROWD` are invisible until their atlas is painted.
- `bands` is every def's `bands` concatenated.

## `art/materials.ts`

| Export | What |
|---|---|
| `M_CITY`, `M_GLOW`, `M_CROWD` | the three shared materials (never dispose them) |
| `M_CITY_I`, `M_GLOW_I`, `M_CROWD_I` | instanced twins: also read a per-instance `iKind` (`InstancedBufferAttribute`, 1 float) and collapse vertices whose `aVar` differs; `instanceColor` works as usual |
| `materialOf(mat, instanced?)` | the material for a `MatId` |
| `MAT`, `MAT_TABLE` | the 16 city classes and their values |
| `GLOW` | glow modes: `NIGHT` 0 (× lights), `LED_DAY` 1 (max(lights, `uLedDay`) × (1 + 0.6 `uGateLive`)), `FLOOD` 2 (max(lights, `uFloodFloor`)), `CHASE` 3 (scrolls by `uChase` tiles), `SCREEN` 4 (cycles the four screen panels every 5 s; LED day floor), `NEON` 5 (× lights, a slight flicker) |
| `CROWD` | `STATIC` 0 (tifo, cards, banners), `FIGURES` 1 (bounce, wave, arms-up swap, phone sparkle at night) |
| `MADRID_U` | shared uniforms: `uLights` (the engine's own object), `uWavePhi`, `uChase`, `uGateLive`, `uLeaderZ`, `uFloodFloor`, `uLedDay` (0.55), `uBounce` (0.6), `uAtlasA/C/D` |
| `ensureAtlasA(low, aniso?)`, `ensureAtlasC()`, `ensureAtlasD()` | paint (once) and bind the atlases; `districtsExtra` calls them |

Every vertex the materials draw needs `position`, `normal`, `uv` (metres), `color`, `aCell` (4 × unorm16: u0, v0, du, dv,
v down from the canvas top), `aTile` (2 floats), `aMat`, `aSeed`, `aVar` (uint8 each). `MadridKit.geometry(mat)` writes
them all; P4's instanced meshes should take their geometry from a Kit too.

**The 16 material classes** (`MAT`, roughness / metalness / wet darkening / lit-window share):

| # | Class | Values | # | Class | Values |
|---|---|---|---|---|---|
| 0 | `STONE` | 0.82 / 0 / 0.22 / 0.32, uplight 14 m | 8 | `GLASS_OFFICE` | 0.08 / 0.9 / 0 / 0.6 (cool windows) |
| 1 | `BRICK` | 0.88 / 0 / 0.25 / 0.45 | 9 | `GLASS_BRONZE` | 0.08 / 0.9 / 0 / 0.5 |
| 2 | `STUCCO` | 0.86 / 0 / 0.18 / 0.45 | 10 | `PITCH` | 0.95 / 0 / 0.2 / 0 |
| 3 | `COPPER` | 0.38 / 0.85 (±0.1 by seed; −0.15 wet) | 11 | `SEATS` | 0.6 / 0 / 0.1 / 0 |
| 4 | `BRONZE` | 0.45 / 0.8, uplight 6 m | 12 | `PAVING` | 0.85 / 0 / 0.35 (−0.4 rough wet) |
| 5 | `GILT` | 0.25 / 1 | 13 | `WATER_STONE` | 0.7 / 0 / 0.3 |
| 6 | `SLATE` | 0.6 / 0.15 / 0.25 | 14 | `TIMBER` | 0.8 / 0 / 0.25 / 0.4 |
| 7 | `ZINC` | 0.5 / 0.6 / 0.1 / 0.3 | 15 | `IRON` | 0.55 / 0.7 |

Window light: atlas A's alpha is the window mask (0.5 in a window, 1 elsewhere); at night a hashed share of the bays
(`lit share × uLights`) glows warm (`#ffcf8a`-ish) or cool (offices). Every emissive is × `uLights` except the glow
`LED_DAY`, `SCREEN` and `FLOOD` floors.

## `art/atlas.ts`

8 × 8 grids; gutters of 1/16 cell filled by wrapping the cell, so any cell can tile. `cellRect(atlas, cell)` gives the
UV rectangle; `cellGrid` the grid rectangle; `tileA(cell)` the default metres per tile; `ARMS_UP_DV` = 0.25.

**Atlas A** (`CELL_A`, index = row × 8 + column):

| Row | Cells |
|---|---|
| 0 storeys | `STOREY_OCHRE_BALCONY`, `STOREY_BRICK_MUDEJAR`, `STOREY_CREAM_MIRADOR`, `STOREY_ROSE_SHUTTERS`, `STOREY_RIBBON_60S`, `STOREY_BRICK_50S`, `STOREY_OLD_TIMBER`, `STOREY_GRAND_ORDER` |
| 1 ground floors | `GROUND_SHOP_AWNING`, `GROUND_ARCADE`, `GROUND_RUSTICATED`, `GROUND_DOORS`, `GROUND_CAFE`, `GROUND_MARQUEE`, `GROUND_BRONZE_DOORS`, `GROUND_STAIRS` |
| 2 roofs | `ROOF_ZINC_MANSARD`, `ROOF_TILES`, `ROOF_SLATE_GILT`, `ROOF_GRAVEL`, `CORNICE`, `BALUSTRADE_STATUES`, `COPPER`, `ZINC_SEAM` |
| 3 towers | `TOWER_BRONZE_WALL`, `TOWER_PLEATS`, `TOWER_LATTICE`, `TOWER_STONE_RIBS`, `TOWER_SAND_VERTICAL`, `OFFICE_RIBBON`, `COPPER_FIN_SKIN`, `GLASS_ROOF` |
| 4 masonry | `GRANITE_ASHLAR`, `GRANITE_RUSTICATED`, `LIMESTONE`, `SANDSTONE_BANDS`, `BRICK`, `CONCRETE_BOARD`, `SETTS`, `PAVING_RADIAL` |
| 5 ground, seats | `PITCH`, `ALBERO`, `SAND`, `TIMBER_DECK`, `BALLAST`, `CANAL_WALL`, `SEATS`, `PATINA` |
| 6 details | `CLOCK_FACE` (6:40), `SUNDIAL`, `ARMILLARY_BAND`, `ROSE_WINDOW`, `VOUSSOIRS`, `COFFERS`, `RAILING`, `BALUSTERS` |
| 7 plain | `AO_RAMP`, `WINDOW_NOISE`, `FLAT` (white: pure tint), `FLAT_SPECKLE`, `GP_CHEQUER`, `GP_CHEVRONS`, `TEAL_PAINT`, `DARK_GLASS` |

**Atlas C** (`CELL_C`): `CHASE_BULBS` and `LED_RIBBON` (4 cells wide, tile along their length), `FLOOD`, `LANTERN`,
`GLOBE`, `WINDOW_WARM`, `WINDOW_COOL`, `HALO`, `LAMP_HEAD`, `SPARKLE`; screens (2 × 2 cells, row 2–3, cycled by
`GLOW.SCREEN`) `SCREEN_WING`, `SCREEN_CHEQUER`, `SCREEN_CHEVRONS`, `SCREEN_WAVES`; neon shapes (no words) `NEON_SUN`,
`NEON_WING`, `NEON_WAVE`, `NEON_STAR`, `NEON_CHEVRON`, `NEON_REEL`, `NEON_CUP`, `NEON_FAN`; flats `LED_TEAL`,
`LED_AMBER`, `LED_CREAM`, `COPPER_GLOW`, `CLOCK_GLOW`, `FLOOD_STRIP`, `WHITE`, `PORTAL_OUTLINE`.

**Atlas D** (`CELL_D`, transparent background, alpha-tested): strips of ten figures (2 cells wide)
`STRIP_SEATED_A/B/C`, `STRIP_STANDING_A/B/C`, `STRIP_ARMS_A/B/C`; single figures `FIGURE_0…7` (seated),
`STANDING_0…7`, `FIGURE_UP_0…7`; `TIFO` (4 × 2 cells: 512 × 256); card-holders `CARD_AMBER`, `CARD_TEAL`,
`CARD_COPPER`, `CARD_INK`; banners `BANNER_CHEQUER`, `BANNER_CHEVRONS`, `BANNER_STRIPES`, `BANNER_WING`. With
`CROWD.FIGURES`, a seated cell in rows 0–3 swaps to the arms-up cell 0.25 lower as the wave passes.

## Stub modules (each returns empty results until its package fills it)

```ts
art/caldera.ts:  caldera(): DistrictDef                       // D2 (La Caldera's package)
art/towers.ts:   towers(): DistrictDef[]                      // D1 (P3)
art/civic.ts:    civic(): DistrictDef[]                       // D3, D4 (P3)
art/avenida.ts:  avenida(): DistrictDef[]                     // D5 (P3)
art/rio.ts:      rio(): DistrictDef[]                         // D6, D7 (P3)
art/blocks.ts:   fabric(track, ctx): CityExtra[]              // P4
art/props.ts:    buildProps(items, shadows): PropsBuild       // P4
art/movers.ts:   movers(track, ctx): CityExtra[]              // P4, Tier 2
art/trees.ts:    madridTree(kind: string, lod): BufferGeometry; madridColour(kind: string, t, out): Color   // P4
art/ponds.ts:    ponds(track, ctx): CityExtra[]               // P4
art/life.ts:     life(track, ctx): CityExtra[]                // P4, Tier 2
art/horizon.ts:  horizon(track, ctx): CityExtra[]             // P4
art/fx.ts:       fx(track, ctx): CityExtra[]                  // P4
art/index.ts:    art: CityArt                                 // assembles all of the above
```
