## 9. Waterfront (P5: quays, bridges, boats)

### 9.1 Quay walls and their furniture

**The walls** follow `quayEdges()` (§3.5) and ATMOSPHERE §2.3. Each 160 m cell is one `ArchPiece` (`kind 'quay'`), using the atlas's brick, Istrian and tide-zone cells.

**The furniture**, ATMOSPHERE §3.4 adopted, merged into the same cell pieces (triangles, no draw calls):
- **Mooring groups:** 3 oak piles with an iron band plus a moored sandolo or topo. One per 13 m of rio quay, within 4 m of the quay, about 471 groups. 60 triangles each; Low drops the boats, leaving 24.
- **Paline:** 4 m striped poles (red and white, or blue and white) at water doors, 1 in 3 groups.
- **The bricole channel line:** 6 m 3-pile clusters, 45 m north and south of the causeway, every 25 m, about 68 × 36 triangles. Six of them carry a static cormorant.
- **Boat paint:** hull `#1d2a3a`, `#f2efe6` or `#7a2a22`; gunwale `#d8b26a`; tarp `#3e6a8a` or `#9a8a6a`.
- **Bollards** (Istrian, 0.7 m, every 12 m on the quays) are road dress in the same pieces.

**Rule:** nothing in these pieces lies within 12.6 m of a glide line. That clears the Punta's tip and the Molo's landing.

### 9.2 Bridges (LANDMARKS §8, adopted)

The engine draws the road decks; P5 draws the dress for each `dressedSpans` entry.

| Dress | Recipe | Triangles |
|---|---|---|
| `venice-stone-arch` | `stoneArch(span, w, crest)`: a segmental Istrian-and-brick arch shell, parapets with coping, **a white Istrian strip on every step line**. Used for R1 Ponte dei Fanali, the Palazzo bridge (C 768), Foscari, San Trovaso, R3 Ponte delle Sfide (S 2408–2428), S 2548 and S 2816 | 424 / 256 |
| footbridges | the same geometry scaled: 4–6 m wide, span 8–12 m, crest 2.5–3.5 m, over the rii near the routes | instanced |
| `venice-ponte-grande` | one 60 m segmental arch, crest y 7.5, 6.5 m clear; the 14 m deck; **two rows of shops outside each parapet** (PG: 92 × 30, 2 × 6 bays of 3.4 m a side, stepping up); at the crest a 9 m arched portico on each side joining that side's two rows, **outside the parapet, never over the road** (R2's flight zone) | 1,200 / 300 / 60 |
| `venice-timber-bridge` | two 60 m timber arch ribs under the deck edges (crest y 3.5), lattice diagonals, a balustrade on posts every 2 m | 700 / 160 / 20 |
| Ponte del Silenzio (PS2) | an enclosed 14 × 4.4 m Istrian bridge on a deck at y 8 over the Rio di Palazzo at (147, 40); two grilled windows a side, a shallow pediment | 108 / 44 |
| `venice-causeway-arcade` | a brick pier with an Istrian cap and a round arch every 8 m (106 units, instanced), with a low parapet. Lamp posts every 30 m come from `lamps.ts` | 40 / 12 per unit |
| the rail viaduct | the same unit, 9 m wide, deck y 4.0, 25 m right of the causeway, parallel | 40 / 12 per unit |

**Rules**
- Nothing hangs below a deck where boats pass; R2 keeps 6.5 m clear.
- Shops, porticoes and parapets are road dress, not registered.
- **Where the R2 approach meets the quay,** check the engine's fill (`terrainHeight` fades fills over `min(3 + diff·0.3, 16)` m). If the fill shows as a ramp of earth into the canal, add Istrian abutment walls to the dress.
- Bridges are not registered as props. P5 adds a `band` over each bridge's arch, so no TV camera sits inside one.

### 9.3 Boats and water props (LANDMARKS §9, adopted)

**Static boats join the ArchBatch:**
- **BG:** 12 moored gondolas at the Grand Canal's mouth (−328, 105), 50 × 30. Each is an 11 m asymmetric black hull with a six-toothed bow iron and a red seat; 120 / 72 triangles.
- **VP:** two vaporetto pontoons on the Riva (265, 140), 40 × 10. Each is a floating 18 × 5.6 m box with a roofed cabin and **no sign**.
- **ZP:** the Zattere café pontoons (−480, 210), 80 × 12, with café sets.
- **SB:** spectator boats off the Piazzetta (30, 157), 120 × 30.
- **BF:** the spectator flotilla south of the glide (−290, 205), 80 × 30, made of motor launches and sandoli; Low keeps a third.
- **TS: the training ship** at anchor at (360, 290). A 70 × 14 m hull, white with a single blue band, and three masts to 40 m with furled sails. LOD 900 / 200 / 40; Low uses LOD1; stays only on High and up.

**Moving things share one BatchedMesh** (the "movers", in the atlas material, per-frame matrices): **1 draw.** It holds:
- 3 vaporetti on loops across the Bacino (23 m, white hull with a green band, no livery or numbers);
- gondolas with gondoliers in the rii near the routes;
- launches;
- **the train**: 6 carriages of 20 × 3 × 4 m, slate `#3b4a5c` with a cream band and rounded cabs, crossing the viaduct every 90 s at 25 m/s; off on Low.

Boats bob with `uTime`. No mover ever enters a glide band.

**Wakes:** ATMOSPHERE §4.4 and §8.4, one instanced draw. 6 boats on Medium, 8 on High, 10 on Ultra, off on Low.

**Water flags:** every water item is `water: true` where it is registered (AS, the pontoons). Nothing else on water is registered.

---

## 10. Nature and street life (P6)

### 10.1 The tree kind (ATMOSPHERE §3.1–3.2, adopted)

- `SceneryKit` has **one kind, `tree`**: broadleaf only (plane, lime, fig and poplar, chosen by `scale`).
  - 392 / 60 triangles at LOD0 / LOD1.
  - `radius`, `shadowless`, `bands`, `pick`, `scale` and `drop` follow ATMOSPHERE §3.1–3.2.
- `pick` returns `tree` only in `campo`, `garden`, `park`, `mainland`, `lido` and `islet`. It returns `null` in `fabric`, `quay` and water, so trees never grow inside buildings.
- Densities as in §3.3.
- Campo dei Remi's four plane trees and the Giardini del Molo's rows are exact (`FixedProp` trees in `furniture.ts`, drawn by the props batch).

### 10.2 Fixed planting (ATMOSPHERE §3.3)

- **Cypresses** as fixed instanced groups (one InstancedMesh, 7.3k + 1.4k triangles): Villa Brentella's avenue 24, Isola del Faro 14, the Giudecca 10, San Giorgio 6.
  - 1 draw, plus 1 in the shadow pass for the nearest (Low ≤ 15, otherwise ≤ 28).
  - None within 28.6 m + r of a glide line.
- **Umbrella pines** are skyline pieces.
- **Oleander pots:** 2k triangles, in the props batch, off on Low.

### 10.3 Barene (salt-marsh tufts)

- One merged mesh of tufts on the lagoon flats, **150 m or more from the road** (ATMOSPHERE §12.1): about 4k triangles.
- **1 draw**; off on Low.
- Salt-marsh mud `#5e5a42` underneath, in the ground paint of `islet`.

### 10.4 The Piazza's stripes

The Istrian stripes in the trachyte (0.5 m wide, ATMOSPHERE §2.2) are a thin decal geometry 0.02 m above the paving. It is one `ArchPiece` (`kind 'dress'`).

### 10.5 Street and campo props (`buildProps`: the props BatchedMesh, 1 draw + 1 shadow; LANDMARKS §10)

**`furniture.ts`** exports `FURNITURE_SIZES`, `furnitureWants(track)` and `furnitureFixed(track)`. They hold:
- wellheads (CR, SP, one per campo);
- café sets (about 120 under the Portici Nord on Medium, plus CR and ZP);
- two café orchestra stands under PN;
- awnings and crates (the Pescheria, the Molo stalls);
- oleander pots;
- Campo dei Remi's and the gardens' fixed trees.

**`art/nature/props.ts`** implements `buildProps(items, shadows)`:
- one BatchedMesh in the atlas material;
- it draws nothing for `CHECK_KINDS`;
- its shadow copy is on layer 7;
- it also draws P8's pylons and braking boards, which are `FixedProp`s. (FL and LN are P3's `ArchPiece`s; every waving pennant is P8's pennant extra, §13.1.)

**Lamp posts are road dress, not props.**
- The solver can't put them 4 m beyond the corridor on a 10 m quay.
- `lamps.ts` (P1) places them at the wall line + 0.6 m, following `LAMP_ZONES`. It skips any slot within 12.6 m of a glide line, inside an arch's span, or on a bridge deck (bridges carry their own lamps).
- P6 draws them as `ArchPiece`s, in ATMOSPHERE §9.1's types:

| Lamp | Where | Description | Triangles |
|---|---|---|---|
| Fanale del Molo | the Molo, the Riva, the Zattere | 4.2 m cast-iron, black with a gold ring, a four-sided lantern | 80 / 56 |
| Candelabro a tre luci | the Piazza and the Piazzetta | 5.5 m | 130 / 70 |
| Ferale a muro | the fondamente | a wall lantern at 4.5 m on palazzo corners, every 35 m | 24 / 12 |
| Lampione del ponte | the causeway | every 30 m | |

**Laundry lines** (30 over the rii, 5–9 m up, two double-sided quads each; off on Low):
- never inside a flight zone below road + 16 m;
- never over a route.

---
