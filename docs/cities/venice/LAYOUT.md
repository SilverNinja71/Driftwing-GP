# Venice: the layout (Laguna d'Oro and Ponte Lungo)

City id `venice`. Two routes:
- `venice-laguna`, **Laguna d'Oro**: a 2,647 m circuit through San Marco and Dorsoduro.
- `venice-ponte`, **Ponte Lungo**: a 3,408 m sprint from the mainland, over the lagoon causeway, to the Piazzetta.

Everything below was checked by script against the read-only game repo (`/home/user/driftwing-gp`, commit `b5a4449`) and its real `Track` pipeline (a patched copy). Nothing in the repo was changed. The scripts, maps and outputs are in `docs/cities/venice/sim/`.

Units: metres. `s` is metres along the road from the route's first point, as `barrierZones` and the gameplay contract's `at` use. The axes are the engine's: +x east, +z south, y up, water at y = 0. "Compass" means 0° north and 90° east. The engine bearing is 180° minus the compass bearing.

---

## 0. Framework, assumptions and how to recheck

**The framework.** `scratchpad/japan/DESIGN.md` appeared while this was being designed, and this layout follows its section 1:
- city and route ids carry the city: `venice`, `venice-laguna`, `venice-ponte`;
- the land is one pure `Land` (section 3);
- the routes use the framework's `RouteDef` fields: `city`, `theme` as a city tag, `setPieces`, `lampZones`, `dressedSpans` and `closure`;
- the kit, backdrop, sky and water follow its types (section 4.5).

The gameplay contract (`scratchpad/gameplay/contract.patch`, `src/world/placements.ts`) supplies the ramp, ring and crowd shapes: `RampDef`, `RingDef` and `CrowdDef`.

**The recipe checks (DESIGN.md 1.11):**

| Check | Recipe | Laguna d'Oro | Ponte Lungo |
|---|---|---|---|
| Length | 2.2–3.7 km | 2,647 m lap | 3,408 m race (3,474 m of road) |
| Gate span | 120–230 m | 208 m | 209 m |
| Road round ÷ span | over 1.15 | 388 ÷ 208 = 1.87 | 390 ÷ 209 = 1.87 |
| Glide apex | 16 m or less | 8.0 m | 8.0 m |
| Steepest grade | 10 % or less | 10.0 % (R2's ramps) | 10.0 % (R3's ramps) |
| Unwanted bridges | none | 6 decks, all over water (168 m) | causeway (846 m) and 4 decks, all over water |
| Landmark sight line | in view | Campanile d'Oro in view along the whole glide | Campanile on the skyline from the causeway, 2.0–2.4 km out |

**The check-world rules (DESIGN.md 1.9):**

| Rule | Result |
|---|---|
| a. Clearance: 4 m from asphalt + shoulder; glide 4.6 m (scenery 8.6 m) | 0 flags. The nearest are the crowds CM and ZP and the grandstand GS, at 4.4 m. The nearest item to a glide is the crowd CM, 14 m away. |
| b. Under a glide (tops at least 10 m below the line) | Nothing stands in the glide band. The Punta's tip under the first quarter of the glide is bare paving. |
| c. Arches | Arco della Sera: 26 m opening, piers 3 m beyond the wall line, 12 m clear, behind stone walls, 144 m from the glide. Passes. |
| d. Water | Boats, pontoons and the flotilla are `ground: 'water'`. The Ponte Grande's arcades belong to the bridge dress. |
| e. Landmarks over 10 m: 20 m from glide lines and ramp flights | R1's flight 20.9 m (Palazzo del Doge); R2's flight 20.4 m (Pescheria); glide 21.1 m (Molo palazzi, Dogana tower); R3's flight 134 m. Passes. |
| f. Backdrop sight line | The land is flat (y 2–3), so the Alps' upper half clears it from both grids and finishes. |
| g. Budget | Estimate in 4.6. |

**Assumptions (no framework or contract answer yet):**
- `lampZones.side` and `CrowdDef.side`: +1 right, −1 left, 0 both.
- A gate `RingDef.lat` is across the glide line, + right.
- A ramp with `height: 0` launches at `at` from the road's own crest (asked for in 3.6).
- The sun: `sunYaw = −0.35` makes the sun set west-south-west (compass about 249°) at 19.1 h, from `az = dayT·π + sunYaw`.
- The timings use a mid car (330 kW, 1,480 kg, drag 0.78) from a standing start, with no boost or wing. The speed profile (mu 1.05, top speed 95 m/s) ignores crests.

**To recheck** (from the repo, which the scripts only import from):
```bash
cd /home/user/driftwing-gp
S=docs/cities/venice/sim
node_modules/.bin/tsx $S/veniceStats.ts both     # route stats, jumps, decks      -> stats-venice.txt
node_modules/.bin/tsx $S/currentStats.ts         # the five current routes        -> stats-current.txt
node_modules/.bin/tsx $S/check.ts                # clearances, gate, key positions -> check.txt
node_modules/.bin/tsx $S/rulee.ts                # rule 1.9 e                      -> rulee.txt
node_modules/.bin/tsx $S/placement.ts            # section 4.1's table             -> placement.md
node_modules/.bin/tsx $S/sightlines.ts           # Campanile sight lines           -> sightlines.txt
node_modules/.bin/tsx $S/timeline.ts             # lap-1 timing                    -> timeline.txt
node_modules/.bin/tsx $S/render.ts -720 -260 440 280 1 $S/map-laguna.png circuit
node_modules/.bin/tsx $S/render.ts -2700 -1000 500 320 2.5 $S/map-pontelungo.png sprint
```

**Maps:**
- `sim/map-laguna.png`: the circuit at 1 m per pixel.
- `sim/map-pontelungo.png`: the sprint at 2.5 m per pixel.

On both, land is tan and water blue. The road is red where it is stone-walled, black-dotted where the wall is invisible (`none`) and hatched on decks. The glide is orange. Landmark boxes are brown, heroes yellow and crowds cyan, with rings in magenta.

---

## 1. Concept

**The fantasy.** Race the golden hour through a city built on water: along stone quays a hand's width from the canals, over humped bridges that throw you into the air, and through a grand piazza under a gilded bell tower. Then leave the road at the tip of the customs point and fly across the mouth of the Grand Canal, over the gondolas, to land on the waterfront in front of the crowd.

**Its identity among the ten.**
- **It is the only flat water city.** The circuit's road never leaves y 2.3–7.5. Every rise is a bridge, and every edge of the road is either a palazzo or the sea. Japan has a lake below a mountain; Greece and the bay city have sea with cliffs and hills. Here the water is inside the city, and it is the hazard and the spectacle at once.
- **It has a canal grammar no other city has.** Long fondamenta joined by square 90° canal corners, a narrow passage under an arch, a wide stone square, and two waterfronts facing each other across open water.
- **The arrival is unique.** The sprint crosses 846 m of lagoon on a brick arcade causeway at 242 km/h, with the skyline growing ahead. No other city starts outside the city and drives in.

**Original names:**
- the circuit is **Laguna d'Oro** ("golden lagoon");
- the sprint is **Ponte Lungo** ("the long bridge");
- the wing gate is **Il Volo della Dogana**;
- the launch bridges are the **Ponte dei Fanali** (R1), the **Ponte Grande** (R2) and the **Ponte delle Sfide** (R3);
- the hero landmark is the **Campanile d'Oro**.

The other landmarks keep invented names too (section 4.7).

**The signature cinematic moment: Il Volo della Dogana.** Both routes have it.
1. The road runs east along the Zattere, a white stone quay with open water on the right.
2. The lip of the kicker is at the Punta's tip, at (−418, 190). The road turns hard left to go round the Grand Canal. The wing goes straight on.
3. The glide heads compass 69°, so the setting sun is directly behind the car and lights everything ahead gold.
4. It is 208 m long, 11 m above the water at mid-span.
5. Below: the gondola moorings at the Grand Canal's mouth on the left, the spectator flotilla on the right, then open water.
6. Ahead, 8–11° left of the line and 430→310 m away: the Campanile d'Oro, framed by Ring B (7 m left of the line).
7. Behind the bell tower are the gilded domes of the basilica. Off to the right, across the Bacino, is San Giorgio's white church.
8. The car lands on the Molo at (−224, 121), in front of the Molo crowd. On the circuit that is 234 m before the start/finish line; on the sprint it is 102 m before the finish.

**Second moment: R2, the Ponte Grande.** The Piazza runs due west into the low sun. Through the Arco della Sera, the road climbs the 60 m arch of the Ponte Grande, between two rows of shop arcades. A mid car takes the crest at about 195 km/h and flies some 80–90 m, up to 4.7 m above the deck, over the Grand Canal, through Ring C, straight at the sun.

---

## 2. Routes

### 2.1 Shared pieces

**The Dogana detour and gate** (`doganaDetour()` in the route code). Both routes reach the Punta della Dogana along the Zattere (z 190) and leave along the Molo (z 121). The Zattere is 69 m further south, so the Punta sticks out into the Bacino and the glide crosses open water.
- **The road round:** four 22 m-radius corners. Left round the Punta, north up the Dorsoduro bank (x −386), right over the Ponte di Legno (z 40), south down the San Marco bank (x −270), then left onto the Molo. That is 388 m of road.
- **The gate:**
  - `launch: [-418, 190]`, `land: [-224, 121]`.
  - In the engine: lip (−418.1, 3.5, 195.5), target (−224.1, 2.5, 121.1), bearing 111° (compass 69°), side +1 (outside the left turn).
  - Span 208 m, apex 8.0 m.
  - Glide heights: at u = 0.25, y 7.8 over the Punta's paving; at u = 0.5, y 11.0 over water; at u = 0.75, y 7.3 over water.
  - The heading error at the lip is 21° (0.37 rad), under `maxHeadingError` 0.45.
- **The kicker:** 18 m long and 1.15 m high, in the outer lane. It is dressed as an Istrian-stone slipway with a gilded edge (`gate.dress: 'venice-dogana'`).
- **Gate speed:** the gate needs 24 m/s (`GLIDE.minSpeed`). Cars come along the Zattere at 33–37 m/s. **The road's own speed profile brakes to 13 m/s for the Punta corner 26 m after the lip**, so an AI that commits to the gate must not brake for that corner.

**The bridges.** Every bridge is a deck over water.
- Five have a humped profile (`humps`, a proposed optional field; see 3.3 and 3.6): R1, R2 and R3 launch; the Ponte di Legno and San Trovaso are gentle.
- The pipeline's `bridgeAbove: 4.5` makes every water crossing a deck, and nothing on land.
- `dressedSpans` replaces engine pillars with the city's own bridges:
  - `venice-stone-arch`: an Istrian-stone arch with balustrades;
  - `venice-ponte-grande`: one 60 m arch with shop arcades;
  - `venice-timber-bridge`: a timber truss arch;
  - `venice-causeway-arcade`: brick arches every 8 m.

### 2.2 Laguna d'Oro (`venice-laguna`, circuit)

The start/finish is on the Molo at (10, 121), heading east. Grid rows are at 6, 16 and 26 m behind the line, at ±2.6 m: six cars, the player and five rivals.

**Stretch by stretch:**

| s (m) | Stretch | Left | Right | Wall |
|---|---|---|---|---|
| 0–116 | The Molo at the Piazzetta: start/finish, 58 m/s | the Piazzetta's columns (22 m), the Palazzo del Doge (10 m), crowd CPE | spectator boats SB (11 m); San Giorgio across the Bacino | stone (white Istrian parapet) |
| 116–156 | **R1 Ponte dei Fanali**: a 1.7 m hump over the Rio di Palazzo; crest at s 136, y 4.0. **Ring A** at s 160. | the Ponte del Silenzio, 81 m up the rio | the Bacino | stone |
| 165–320 | The Riva, open to the Bacino, 173 km/h on lap 1 | Riva palazzi RE (9 m) | open water: vaporetto pontoons VP (5 m), the training ship (157 m), San Giorgio | **none** (invisible wall, dressed with bollards and lamps) |
| 320–360 | Greci corner: left, about 22 m/s | | the Rio dei Greci | stone |
| 360–560 | Fondamenta dei Greci, north | San Zaccaria (30 m) | the Rio dei Greci, and across it the leaning campanile (35 m) | stone |
| 560–600 | Lorenzo corner: left, about 21 m/s | | | stone |
| 600–864 | Fondamenta di San Lorenzo, west; Palazzo bridge deck at 772–784 | San Lorenzo blocks (10 m) | the Rio di San Lorenzo | stone |
| 864–998 | The Leoncini: left round the basilica's north side, then right into the Piazza | the basilica (11 m), the lions, the flagstaffs, the Campanile d'Oro (50 m) | the Torre dell'Ora (6 m), the Procuratie north | stone |
| 998–1205 | The Piazza, due west into the sun, under the **Arco della Sera** at s 1135 | Procuratie south (26 m) | Procuratie north (11 m) | stone |
| 1205–1317 | **R2 Ponte Grande**: 5.2 m hump, 10 % ramps, 60 m deck over the Grand Canal, crest at s 1261, y 7.5. **Ring C** at s 1291. | shop arcades (on the deck) | shop arcades | stone |
| 1317–1500 | The Pescheria and the Fondamenta, west | palazzi GW | the Pescheria market (10 m) | stone |
| 1500–1640 | **Drift zone, part 1.** Campo dei Remi: the long left (apex at s 1583, 23 m/s), then south over Rio Foscari (deck 1625–1637). | | the campo, with café tables and plane trees (9 m) | stone |
| 1640–1830 | **Drift zone, part 2.** Dorsoduro south to the Zattere corner (s 1797, left, 24 m/s). The zone ends at 1830. | | | stone |
| 1850–2010 | The Zattere, east along the Giudecca canal; the San Trovaso hump (0.6 m) at s 1897 | the Zattere warehouses (20 m); Santa Maria della Bonaccia's dome ahead-left | open water: café pontoons with a crowd (4 m), Il Voto across the canal | **none** |
| 2010–2060 | The kicker (lip at s 2025), then the Punta corner (s 2051, left, 13 m/s) | Punta crowd CZ | the flotilla (47 m) | stone (the route default) |
| 2060–2420 | The detour: up the Dorsoduro bank, over the Ponte di Legno (deck 2217–2277), down the San Marco bank, left onto the Molo (s 2377) | Santa Maria della Bonaccia (24 m), then the palazzi GE | the Dogana (5 m), then the Grand Canal | wood (timber rails and mooring posts) |
| 2413 | The glide lands | | | |
| 2420–2647 | The Molo, east to the line | the Molo palazzi (11 m), the Giardini Reali (7 m), the Molo crowd (4 m), the Libreria | the Bacino behind the parapet | stone |

**Notes on the walls:**
- The engine applies one wall kind to both sides. Where it is `none`, the building side has a pavement and facades beyond the shoulder, so the invisible wall reads as a kerb.
- Bollards, lamps and mooring rings along the quay edge every 12 m make it believable.
- Only a flight can reach the water.

**Event fields:**
- `checkpointSpacing` 300, which gives 9 checkpoints.
- `driftZones`: 1500–1830.
- `ramps`: R1, R2. `rings`: A, B, C. `crowds`: 7. `setPieces`: 4. `lampZones`: 4. `dressedSpans`: 6.

The full code is in 2.4.

### 2.3 Ponte Lungo (`venice-ponte`, sprint)

The grid is 36 m in, at (−2524, −643), heading compass 85°, on the mainland quay. The grandstand is on the right; behind is the Villa Foscolo's cypress avenue. The finish is 30 m before the last point, at s 3444, (−120, 121), on the Molo.

| s (m) | Stretch | Left | Right | Wall |
|---|---|---|---|---|
| 0–200 | The mainland quay and grid | | the grandstand GS (4 m); the villa (51 m) | concrete |
| 200–1054 | **The causeway**: 846 m across the lagoon on a brick arcade (a dressed span). 242 km/h by s 800. | Isola del Faro at s 476 (42 m): chapel, cypresses, lighthouse | the railway viaduct, 25 m off and parallel | stone |
| 1040–1300 | **Drift zone**: through the Porta di Terra (two brick towers, s 1052–1072), the Piazzale left (s 1138), the bank right (s 1264) | north tower PT1 (6 m) | south tower PT2 (12 m); the railway station (48 m) | stone |
| 1300–1930 | The Riva del Vin, the Grand Canal's south bank, with open water on the left; 71 m/s at s 1598. Ca' Dorata glows across the canal at s 1706. | the Grand Canal | palazzi | **none** |
| 1930–2400 | Right, then south through Santa Croce and San Polo; Campo San Polo at s 2216 | Campo San Polo (14 m) | | stone |
| 2391–2433 | **R3 Ponte delle Sfide**: 1.8 m hump over the Rio di San Polo, crest at s 2412. **Ring D** at s 2436. | | | stone |
| 2433–2780 | Dorsoduro: the campo (s 2522), the Foscari deck (2552–2564), the Zattere corner (s 2724) | | | stone |
| 2780–2940 | The Zattere; San Trovaso at s 2824 | | open water | **none** |
| 2940–2990 | The kicker (lip at s 2952) | | | stone |
| 2990–3350 | The detour; Ponte di Legno at 3146–3206 | | | wood |
| 3342 | The glide lands | | | |
| 3350–3474 | The Molo; **finish at s 3444** | Molo crowd, Piazzetta crowd | the Bacino | stone |

**The run-off** (`stopAt: 200`). It runs 88 m on along the Molo, then a 25 m-radius left between the two columns (21 m from each), then 60 m north up the Piazzetta.
- The first finisher stops at (25, 56), facing the Campanile d'Oro, 85 m ahead.
- The run-off ends at (26, 32) with `closure: { style: 'trestle', extras: ['blocks'] }`.
- The Piazzetta crowds CPW and CPE flank the aisle at 6–7 m.

**Event fields:**
- `checkpointSpacing` 330, which gives 9 checkpoints.
- `driftZones`: 1040–1300. `startWing` 0.3: the existing open routes use 0.4–0.5. Drop it if the new boost rules make it pointless.
- `ramps`: R3. `rings`: D, B. `crowds`: 7.

### 2.4 The route code

The `RouteDef`s, in the repo's shape plus the framework's and the contract's fields. This is the verified file `sim/vroutes.ts`:

```ts
// Venice routes (design check). The RouteDef shape of src/world/routes.ts, plus: the city framework's
// fields (scratchpad/japan/DESIGN.md 1.3: city, theme as a city tag, setPieces, lampZones, dressedSpans,
// closure), the gameplay contract's ramps/rings/crowds (src/world/placements.ts), and one proposed
// optional field, humps (sim/track.ts). The sim's Track ignores the fields it doesn't know.
import type { RouteDef, RoutePoint, WingGateDef, HumpDef } from './track';

const P = (x: number, z: number, y?: number): RoutePoint => ({ x, z, y });
/** points on an arc round (cx, cz), angles from +x towards +z (south) */
function arc(cx: number, cz: number, r: number, a0: number, a1: number, steps: number): RoutePoint[] {
  const out: RoutePoint[] = [];
  for (let k = 0; k <= steps; k++) { const a = a0 + ((a1 - a0) * k) / steps; out.push(P(cx + r * Math.cos(a), cz + r * Math.sin(a))); }
  return out;
}
const PI = Math.PI;

/** The two waterfront roads: the Molo and Riva (San Marco) and the Zattere (Dorsoduro, 69 m further
 *  south, so the Punta della Dogana sticks out into the Bacino). The Grand Canal detour round the
 *  Punta: up the Dorsoduro bank, over the Ponte di Legno, down the San Marco bank. */
export const MOLO_Z = 121, ZATTERE_Z = 190;
export const DETOUR = { west: -386, east: -270, bridgeZ: 40, r: 22 };
export function doganaDetour(): { pts: RoutePoint[]; gate: WingGateDef } {
  const { west, east, bridgeZ: zb, r } = DETOUR;
  const pts: RoutePoint[] = [
    ...arc(west - r, ZATTERE_Z - r, r, PI / 2, 0, 4), // left: east -> north (round the Punta)
    P(west, (ZATTERE_Z - r + zb + r) / 2),
    ...arc(west + r, zb + r, r, PI, 1.5 * PI, 4), // right: north -> east (onto the Ponte di Legno)
    P((west + east) / 2, zb),
    ...arc(east - r, zb + r, r, 1.5 * PI, 2 * PI, 4), // right: east -> south
    P(east, (MOLO_Z - r + zb + r) / 2),
    ...arc(east + r, MOLO_Z - r, r, PI, PI / 2, 4), // left: south -> east (onto the Molo)
  ];
  return { pts, gate: { launch: [west - r - 10, ZATTERE_Z], land: [east + r + 24, MOLO_Z] } };
}

/** Humped bridges. Launch speed off a crest of radius R is sqrt(g R). */
export const HUMPS: Record<string, HumpDef> = {
  fanali: { name: 'R1 Ponte dei Fanali (Rio di Palazzo, on the Riva)', at: [147, 121], rise: 1.7, grade: 0.10, crest: 24, sag: 40 },
  grande: { name: 'R2 Ponte Grande (Grand Canal)', at: [-328, -70], rise: 5.2, grade: 0.10, crest: 34, sag: 60 },
  legno: { name: 'Ponte di Legno (Grand Canal, the detour)', at: [-328, 40], rise: 1.2, grade: 0.05, crest: 200, sag: 120 },
  trovaso: { name: 'Ponte di San Trovaso (Zattere)', at: [-546, 190], rise: 0.6, grade: 0.05, crest: 120, sag: 80 },
  sfide: { name: 'R3 Ponte delle Sfide (Rio di San Polo; sprint)', at: [-668, -150], rise: 1.8, grade: 0.10, crest: 22, sag: 40 },
};

export function laguna(): RouteDef {
  const d = doganaDetour();
  const points: RoutePoint[] = [
    // start/finish on the Molo, facing east, the Piazzetta's columns on the left
    P(10, 121), P(80, 121), P(147, 121), P(230, 121), P(292, 119),
    // left onto the Fondamenta dei Greci (north)
    P(328, 108), P(347, 80), P(352, 20), P(352, -60), P(348, -110),
    // left onto the Fondamenta di San Lorenzo (west)
    P(330, -138), P(296, -151), P(220, -155), P(136, -153), P(92, -150),
    // the Leoncini: left round the basilica's north side, then right into the Piazza
    P(50, -140), P(10, -122), P(-25, -95), P(-65, -72),
    // the Piazza, west into the sun, through the arch, over the Ponte Grande
    P(-120, -70), P(-190, -70), P(-250, -70), P(-328, -70), P(-410, -70), P(-480, -72), P(-548, -74),
    // Campo dei Remi: the long left (drift zone), then south over Rio Foscari
    P(-598, -72), P(-634, -58), P(-652, -30), P(-655, 0), P(-652, 60), P(-648, 118), P(-636, 160),
    // left onto the Zattere (east), along the Giudecca canal
    P(-610, 183), P(-570, 190), P(-546, 190), P(-490, 190), P(-450, 190),
    ...d.pts,
    P(-200, 121), P(-130, 121), P(-60, 121),
  ];
  return {
    id: 'venice-laguna', city: 'venice', name: "Laguna d'Oro", area: 'Venice: San Marco and Dorsoduro', theme: 'canals', closed: true,
    points, width: 14, barrier: 'stone', minY: 2.3, bridgeAbove: 4.5, wingGates: [d.gate], checkpointSpacing: 300,
    humps: [HUMPS.fanali, HUMPS.grande, HUMPS.legno, HUMPS.trovaso],
    // one kind for both sides (the engine's rule); 'none' stretches are open to the water on one side
    barrierZones: [
      { from: 0, to: 165, kind: 'stone' }, { from: 165, to: 320, kind: 'none' }, { from: 320, to: 1850, kind: 'stone' },
      { from: 1850, to: 2010, kind: 'none' }, { from: 2060, to: 2420, kind: 'wood' }, { from: 2420, to: 2647, kind: 'stone' },
    ],
    driftZones: [{ from: 1500, to: 1830, name: 'Campo dei Remi and the Zattere turn' }],
    // gameplay contract: the launch bridges' crests are the lips (height 0: the hump is the slope)
    ramps: [
      { at: 136, len: 0, height: 0, style: 'stone', flight: 60 }, // R1 Ponte dei Fanali
      { at: 1261, len: 0, height: 0, style: 'stone', flight: 80 }, // R2 Ponte Grande
    ],
    rings: [
      { at: 160, up: 5 }, // A: on R1's flight, over the Riva
      { gate: 0, t: 0.6, lat: -7, up: 0, r: 3.5 }, // B: on the glide, frames the Campanile d'Oro
      { at: 1291, up: 5 }, // C: on R2's flight, over the Grand Canal, into the sun
    ],
    crowds: [
      { at: 0, side: -1, size: 1.5 }, { at: 10, side: 1, size: 0.8 }, // the Piazzetta; boats off it
      { at: 1261, side: 0 }, { at: 1531, side: 1, size: 0.8 }, // Ponte Grande; Campo dei Remi
      { at: 2000, side: 1, size: 1.2 }, { at: 2030, side: -1 }, { at: 2413, side: -1, size: 1.2 }, // the gate
    ],
    setPieces: [{ s: 200, kind: 'low' }, { s: 1135, kind: 'tunnel' }, { s: 1261, kind: 'crane' }, { s: 2025, kind: 'glide' }],
    lampZones: [
      { from: 0, to: 320, spacing: 24, side: 1 }, { from: 998, to: 1240, spacing: 30, side: 0 },
      { from: 1850, to: 2010, spacing: 24, side: 1 }, { from: 2420, to: 2647, spacing: 24, side: 1 },
    ],
    dressedSpans: [
      { from: 128, to: 148, dress: 'venice-stone-arch' }, { from: 768, to: 788, dress: 'venice-stone-arch' },
      { from: 1233, to: 1301, dress: 'venice-ponte-grande' }, { from: 1621, to: 1641, dress: 'venice-stone-arch' },
      { from: 1887, to: 1907, dress: 'venice-stone-arch' }, { from: 2213, to: 2281, dress: 'venice-timber-bridge' },
    ],
  };
}

export function ponteLungo(): RouteDef {
  const d = doganaDetour();
  const points: RoutePoint[] = [
    // the mainland quay (grid 36 m in), then the causeway: 830 m across the lagoon, gentle bends
    P(-2560, -640), P(-2440, -652), P(-2340, -668),
    P(-2150, -694), P(-1950, -688), P(-1760, -712), P(-1600, -724),
    // the Piazzale: in through the Porta di Terra, left up to the Grand Canal
    P(-1515, -728), P(-1468, -746), P(-1428, -786), P(-1380, -826), P(-1320, -843),
    // Riva del Vin: the Grand Canal's south bank, open water on the left
    P(-1200, -825), P(-1100, -806), P(-1016, -774), P(-896, -728), P(-803, -667), P(-738, -624),
    // right, away from the canal, south through Santa Croce and Campo San Polo
    P(-702, -585), P(-690, -510), P(-672, -430), P(-650, -345), P(-656, -262), P(-668, -150), P(-664, -82),
    // the Dorsoduro run to the Zattere (as the circuit)
    P(-657, -32), P(-655, 0), P(-652, 60), P(-648, 118), P(-636, 160), P(-610, 183), P(-570, 190), P(-546, 190), P(-490, 190), P(-450, 190),
    ...d.pts,
    // the Molo: finish line 30 m before the last point, then the run-off between the columns
    P(-200, 121), P(-150, 121), P(-90, 121),
  ];
  return {
    id: 'venice-ponte', city: 'venice', name: 'Ponte Lungo', area: 'Venice: the causeway to San Marco', theme: 'causeway', closed: false,
    points, width: 14, barrier: 'stone', minY: 2.3, bridgeAbove: 4.5, wingGates: [d.gate], checkpointSpacing: 330, startWing: 0.3,
    humps: [HUMPS.sfide, HUMPS.legno, HUMPS.trovaso],
    barrierZones: [
      { from: 0, to: 200, kind: 'concrete' }, { from: 200, to: 1300, kind: 'stone' }, { from: 1300, to: 1930, kind: 'none' },
      { from: 1930, to: 2780, kind: 'stone' },
      { from: 2780, to: 2940, kind: 'none' }, { from: 2990, to: 3350, kind: 'wood' }, { from: 3350, to: 3480, kind: 'stone' },
    ],
    driftZones: [{ from: 1040, to: 1300, name: 'Porta di Terra' }],
    ramps: [{ at: 2412, len: 0, height: 0, style: 'stone', flight: 70 }], // R3 Ponte delle Sfide
    rings: [{ at: 2436, up: 5 }, { gate: 0, t: 0.6, lat: -7, up: 0, r: 3.5 }], // D on R3's flight; B on the glide
    crowds: [
      { at: 36, side: 1, size: 1.2 }, { at: 1052, side: 0 }, { at: 2216, side: -1, size: 0.8 },
      { at: 2930, side: 1, size: 1.2 }, { at: 2957, side: -1 }, { at: 3342, side: -1, size: 1.2 }, { at: 3444, side: -1, size: 1.5 },
    ],
    setPieces: [{ s: 500, kind: 'low' }, { s: 1052, kind: 'tunnel' }, { s: 2412, kind: 'crane' }, { s: 2952, kind: 'glide' }],
    lampZones: [
      { from: 200, to: 1054, spacing: 30, side: 0 }, { from: 1300, to: 1930, spacing: 24, side: -1 },
      { from: 2780, to: 2940, spacing: 24, side: 1 }, { from: 3350, to: 3474, spacing: 24, side: 1 },
    ],
    dressedSpans: [
      { from: 204, to: 1058, dress: 'venice-causeway-arcade' }, { from: 2400, to: 2420, dress: 'venice-stone-arch' },
      { from: 2548, to: 2568, dress: 'venice-stone-arch' }, { from: 2816, to: 2834, dress: 'venice-stone-arch' },
      { from: 3142, to: 3210, dress: 'venice-timber-bridge' },
    ],
    closure: { style: 'trestle', extras: ['blocks'] },
    // past the line: 118 m on along the Molo, a 25 m radius left between the columns, up the Piazzetta
    runoff: { stopAt: 200, barrier: 'stone', legs: [
      { len: 88, curv: 0, grade: 0 }, { len: 6, curv: -40 }, { len: 33, curv: -40 }, { len: 6, curv: 0 }, { len: 60, curv: 0 },
    ] },
  };
}
```

### 2.5 Verified numbers, against the current routes

Measured with the repo's own `Track` pipeline: Catmull-Rom, 2 m samples, ±24 m height smoothing, 13 % grade limit, then humps.

| | Laguna d'Oro | Ponte Lungo | corniche | gull | porto | greywater | halvard |
|---|---|---|---|---|---|---|---|
| Type | circuit | sprint | sprint | circuit | circuit | sprint | sprint |
| Length / race (m) | 2,647 | 3,474 / 3,408 | 3,546 / 3,480 | 2,244 | 1,168 | 3,690 / 3,624 | 2,604 / 2,538 |
| Width (m) | 14.0–20.0 | 14.0–20.0 | 13.5–19.5 | 14.0–19.9 | 13.2–18.7 | 12.5–18.4 | 13.0–18.9 |
| Min radius (m) | 20.2 | 20.7 | 13.5 | 15.8 | 12.3 | 18.8 | 22.5 |
| Min racing-line radius (m) | 13.9 | 14.9 | 6.7 | 10.3 | 10.7 | 15.9 | 15.9 |
| Tight under 40 / 80 m (m of road) | 130 / 414 | 134 / 252 | 168 / 542 | 72 / 340 | 52 / 340 | 196 / 402 | 362 / 1,022 |
| Steepest grade | 10.0 % | 10.0 % | 13.0 % | 13.0 % | 5.1 % | 12.2 % | 12.6 % |
| Height range (y) | 2.3–7.5 | 2.3–4.1 | 34.5–81.1 | 15.9–41.0 | 3.2–7.3 | 90.4–173.3 | 241.8–417.4 |
| Bridge decks (m) | 168 | 940 | 0 | 0 | 170 | 0 | 0 |
| Ideal time | 78.8 s (121 km/h) | 78.3 s (157 km/h) | 105.0 s (119) | 63.7 s (127) | 37.7 s (112) | 93.5 s (140) | 93.5 s (98) |
| Crossings | none | none | none | none | none | none | none |
| Closest other part (m) | 91.3 | 91.3 | 85.5 | 95.6 | 105.0 | 54.1 | 52.1 |
| Gate span / apex / saves | 208 / 8.0 / 180 m | 209 / 8.0 / 181 m | 194 and 188 / 7.7 / 174 and 168 | 198 / 6.8 / 116 | 167 / 5.4 / 33 | 224 / 5.0 / 202 | 149 / 9.0 / 103 |
| Checkpoints | 9 | 9 | 11 | 7 | 4 | 11 | 8 |

**How they compare:**
- **Laguna d'Oro** has the lap length and pace of the gull circuit (121 against 127 km/h), with porto's flatness and decks. It has four true 90° canal corners.
- **Ponte Lungo** is faster than any current route (157 km/h ideal; greywater is 140, corniche 119) because of the causeway. Its second half has the tight Dorsoduro corners and the detour.
- Both are gentler than the coast's routes: no corner under 20 m radius, so no hairpins. That suits the drift-to-boost loop and five AI rivals in narrow streets.

Full output: `sim/stats-venice.txt`, `sim/stats-current.txt`.

### 2.6 Ramps (2–4 asked: three launch bridges)

In the gameplay contract, any car faster than `RAMP.wingSpeed` (22 m/s) at the lip flies `flight` m down the road with the wing out; slower cars just hop. Venice's ramps are its humped stone bridges. The crest is the lip, so the `RampDef`s carry `height: 0` and the hump makes the slope (see 3.6).

| Ramp | Route, s | Profile | Lifts off above | `flight` | Lands on |
|---|---|---|---|---|---|
| R1 Ponte dei Fanali | circuit, 136 | rise 1.7 m, 10 % ramps, crest R 24 m, 40 m long | 15.3 m/s (55 km/h) | 60 m | the straight Riva (braking for the Greci corner starts about s 300) |
| R2 Ponte Grande | circuit, 1261 | rise 5.2 m, 10 % ramps, crest R 34 m, 113 m long | 18.3 m/s (66 km/h) | 80 m | the straight Fondamenta past the Pescheria, straight until s 1500 |
| R3 Ponte delle Sfide | sprint, 2412 | rise 1.8 m, 10 % ramps, crest R 22 m, 42 m long | 14.7 m/s (53 km/h) | 70 m | the straight run south to the campo |

**Ballistic flights with no wing** (flight / peak above the road / landing angle against the road), from `sim/stats-venice.txt`:

| Speed | R1 | R2 | R3 |
|---|---|---|---|
| 38 m/s (137 km/h) | 34 m / 1.57 m / −9.2° | 43 m / 1.37 m / −7.6° | 35 m / 1.65 m / −9.5° |
| 45 m/s (162 km/h) | 44 m / 1.97 m / −8.2° | 68 m / 2.99 m / −13.4° | 45 m / 2.09 m / −8.4° |
| 54 m/s (194 km/h) | 58 m / 2.32 m / −7.1° | 89 m / 4.66 m / −11.6° | 60 m / 2.46 m / −7.4° |
| speed profile | 73 m / 2.56 m / −6.5° (62.2 m/s) | 109 m / 5.99 m / −10.4° (62.3 m/s) | 96 m / 3.08 m / −6.2° (72.1 m/s) |

On lap 1 a mid car reaches R1 at about 150 km/h and R2 at about 195 km/h.

**The gentle humps** (no `RampDef`, they never launch):
- **Ponte di Legno:** rise 1.2 m, 5 %, crest R 200 m. A car would lift off only above 44 m/s; the road speed there is 26 m/s.
- **San Trovaso:** rise 0.6 m, crest R 120 m. At 37 m/s it gives a 16 m skim 6 cm high, which is harmless.

**Decks:**
- Circuit: 132–144 (R1, crest 4.0 m), 772–784 (Palazzo bridge), 1237–1297 (R2, 60 m span, crest 7.5 m), 1625–1637 (Foscari), 1891–1903 (San Trovaso, 2.9 m), 2217–2277 (Ponte di Legno, 60 m span, 3.5 m).
- Sprint: 208–1054 (causeway), 2404–2416 (R3, 4.1 m), 2552–2564, 2820–2830 and 3146–3206.

### 2.7 Rings (1–3 per route)

| Ring | `RingDef` | World centre (x, y, z) | Faces (flight heading) | Purpose |
|---|---|---|---|---|
| A | circuit `{ at: 160, up: 5 }` (r default 4.5) | (170, 7.3, 121) | east: compass 90°, engine yaw π/2 | R1's flight along the Riva, with San Giorgio on the right |
| B | both `{ gate: 0, t: 0.6, lat: -7, up: 0, r: 3.5 }` | (−304, 10.3, 144) | compass 69°, engine yaw 1.94 rad | **The skill ring.** It is 7 m left of the glide line, and from u = 0.4 it frames the Campanile d'Oro. Hit it and the bell tower fills it. |
| C | circuit `{ at: 1291, up: 5 }` | (−358, 9.7, −70) | west: compass 270°, engine yaw −π/2 | R2's flight over the Grand Canal, the sun 21° left of the ring's centre |
| D | sprint `{ at: 2436, up: 5 }` | (−667, about 7, −126) | south: compass 180°, engine yaw 0 | R3's flight, the Campo dei Remi ahead |

### 2.8 Crowds (start, finish, wing gates)

| Route | `CrowdDef` | Where they stand |
|---|---|---|
| circuit | `{ at: 0, side: -1, size: 1.5 }` | the Piazzetta, either side of the aisle (CPW, CPE): start/finish |
| circuit | `{ at: 10, side: 1, size: 0.8 }` | spectator boats off the Piazzetta (SB) |
| circuit | `{ at: 1261, side: 0 }` | the Ponte Grande's shop arcades (R2) |
| circuit | `{ at: 1531, side: 1, size: 0.8 }` | Campo dei Remi café tables (drift zone) |
| circuit | `{ at: 2000, side: 1, size: 1.2 }` | the Zattere café pontoons, before the gate (ZP) |
| circuit | `{ at: 2030, side: -1 }` | the Punta, inside the detour, beside the lip (CZ) |
| circuit | `{ at: 2413, side: -1, size: 1.2 }` | the Molo, where the glide lands (CM) |
| sprint | `{ at: 36, side: 1, size: 1.2 }` | the mainland grandstand (GS) |
| sprint | `{ at: 1052, side: 0 }` | the Porta di Terra |
| sprint | `{ at: 2216, side: -1, size: 0.8 }` | Campo San Polo |
| sprint | `{ at: 2930, side: 1, size: 1.2 }`, `{ at: 2957, side: -1 }` | the gate: pontoons and the Punta |
| sprint | `{ at: 3342, side: -1, size: 1.2 }`, `{ at: 3444, side: -1, size: 1.5 }` | the landing, then the finish and the Piazzetta |

### 2.9 Lap-1 timing and balance

From a standing start (`sim/timeline.txt`), lap 1 of the circuit takes **83.5 s** and the sprint **88.3 s**.

**Circuit:**

| Distance | Time | Speed |
|---|---|---|
| 100 m | 4.6 s | 139 km/h |
| 200 m | 6.9 s | 173 km/h |
| 300 m | 9.5 s | 99 km/h |
| 400 m | 13.4 s | |
| 600 m | 19.7 s | 94 km/h |
| 800 m | 24.8 s | 180 km/h |
| 1000 m | 29.5 s | 100 km/h |
| 1101 m | 32.3 s | 154 km/h |
| 1301 m | 36.3 s | 200 km/h |
| 1401 m | 38.0 s | 214 km/h |
| 2001 m | 55.7 s | |
| 2401 m | 76.9 s | |

**Sprint:**

| Distance | Time | Speed |
|---|---|---|
| 800 m | 17.0 s | 242 km/h |
| 1000 m | 20.4 s | |
| 2400 m | 51.1 s | 220 km/h |
| 3000 m | 69.2 s | |
| 3400 m | 88.1 s | |

**Balance notes for the gameplay team:**
1. **The gate is worth about 15 s on the circuit** and about 13 s on the sprint. The detour from 2025 to 2413 takes about 21 s through four slow corners (13–26 m/s); the glide takes about 6 s. Corniche's gates are worth roughly half that.

   If it's too much:
   - raise the gate's `minSpeed` to 30 m/s, so the Zattere must be taken flat out; or
   - move the Ponte di Legno south to z 70, which shortens the detour by about 60 m (about 5 s). This has not been checked.

   Or keep it: the gate is Venice's big risk against reward.
2. **The AI at the gate:** when it commits, it must not brake for the Punta corner (see 2.1).
3. **Ramps throw everyone:** the AI keeps its speed-profile pace over R1–R3 (62–72 m/s). With `flight` capping the landing, that is fine. Without the wing, the ballistic table shows the worst case: 109 m at R2.

### 2.10 Event types

| Type | Route | Why |
|---|---|---|
| sunset | Laguna d'Oro, 3 laps, `sunYaw −0.35`, sweep about 18.6→19.1 h | Into the sun on the Piazza and R2; the sun behind on the glide. The Campanile catches the last light. |
| circuit | Laguna d'Oro | four 90° corners to drift, two launch bridges, the gate |
| drift | Laguna d'Oro | the drift zone at Campo dei Remi and the Zattere turn (1500–1830), plus the Greci, Lorenzo, Punta and Molo corners |
| sprint | Ponte Lungo | arrive across the lagoon, finish in the Piazzetta |
| timeattack | either | the gate's 15 s is the obvious hunt for the ghost |

---

## 3. Terrain and water

### 3.1 The model

The city is almost flat, so all its character is in where the water is.

| Thing | Height |
|---|---|
| Water: the canals and the lagoon | the sea plane, `seaLevel: 0` (`WATER_Y`) |
| Quays, campi, fondamenta and the islands | `QUAY_Y` = 2.0 m |
| The mainland | 3.0 m |
| Canal beds | −2.6 m (used only for depth tint) |
| The lagoon floor | −3.4 m (used only for depth tint) |
| The road (`minY`) | 2.3 m, so the asphalt sits 0.3 m proud of the stone and the camber reads |

**Where water is:**
- **The canals** are capsule chains (centre points with half-widths) cut out of the city polygon: the Grand Canal (28–38 m half-width) and 14 rii (5.5–16 m).
- **The lagoon** is everything outside the land polygons: the city, the Giudecca, San Giorgio, the Lido, the mainland and seven islets.

**Every water edge is a vertical quay wall,** 2 m of Istrian-stone band and brick down to the water. The heightfield can't make a vertical wall: the fine terrain mesh (`Land.fine`) slopes the bank inside one cell, and a quay-wall mesh hides that slope (3.6).

**`Land` for the framework.** `land.ts` wraps the code below:

| Field | Value |
|---|---|
| `height` | `naturalHeight` |
| `seaLevel` | 0 |
| `waters` | `[]` |
| `waterAt` | `() => null`: all the water is the sea plane |
| `biome` | `'canal'` below 0; `'mainland'`, `'lido'`, `'islet'`, `'garden'` (the Giardini Reali, villa grounds), `'campo'` (the open squares in `sightlines.ts`'s OPEN list), `'quay'` (land within 6 m of water), and `'fabric'` elsewhere |
| `trees` | 0.6 in gardens; 0.45 on the mainland, islets and the Lido; 0.08 in campi; 0 elsewhere |
| `fine` | any chunk touching a canal's bounding box or a land polygon's edge |
| `paint` | the white Istrian band for the top 1.2 m of land beside water; grey trachyte for campi |

### 3.2 The height code (`sim/veniceRegion.ts`, verified)

```ts
// Venice ("Laguna d'Oro") terrain model, written for design checks. Pure TS, no three.js.
// +x east, +z south (towards the open lagoon), y up. Water (canals and lagoon) is the sea plane, y = 0.
// Land is a few polygons at QUAY_Y with vertical quay walls; canals are cut out of it as capsule chains.

export const WATER_Y = 0;
/** top of every quay, campo and fondamenta (m above the water) */
export const QUAY_Y = 2.0;
/** canal bed and lagoon floor (m) */
export const CANAL_BED = -2.6;
export const LAGOON_BED = -3.4;

type P = [number, number];

/** A canal: centre line points [x, z, halfWidth]. Water wherever the distance to the line is under the
 *  half width (interpolated along each segment), plus round ends. */
export interface Canal { id: string; name: string; pts: [number, number, number][]; }

/** The Grand Canal, from the station reach (north-west) to its mouth into the Bacino (south-east). */
export const GRAND: Canal = {
  id: 'grand', name: 'Grand Canal',
  pts: [
    [-1500, -905, 38], [-1300, -890, 36], [-1100, -855, 34], [-880, -770, 32], [-700, -650, 30],
    [-565, -530, 29], [-460, -400, 28], [-385, -270, 28], [-345, -150, 29], [-330, -60, 30],
    [-328, 40, 30], [-328, 95, 31], [-328, 160, 32], [-328, 240, 34],
  ],
};

/** Side canals (rii) the routes run along or cross. */
export const RII: Canal[] = [
  // San Marco / Castello side
  { id: 'palazzo', name: 'Rio di Palazzo', pts: [[147, 140, 6.5], [146, 60, 6.5], [141, -30, 6], [137, -100, 6], [134, -185, 6]] },
  { id: 'greci', name: 'Rio dei Greci', pts: [[372, 140, 7], [372, 40, 7], [375, -60, 7], [380, -170, 7], [392, -330, 7]] },
  { id: 'lorenzo', name: 'Rio di San Lorenzo', pts: [[378, -172, 6], [290, -172, 6], [210, -174, 6], [134, -176, 6]] },
  { id: 'fava', name: 'Rio della Fava', pts: [[134, -185, 5.5], [60, -215, 5.5], [-40, -240, 5.5], [-150, -252, 5.5], [-260, -258, 5.5], [-352, -230, 5.5]] },
  { id: 'barcaroli', name: 'Rio dei Barcaroli', pts: [[-290, -246, 5.5], [-262, -180, 5.5], [-246, -135, 5.5], [-240, -102, 5.5]] }, // ends in a rio terà north of the Piazza road
  { id: 'arsenale', name: 'Rio dell\'Arsenale', pts: [[600, 140, 9], [610, 20, 9], [640, -120, 10], [700, -250, 14]] },
  // San Polo / Dorsoduro side
  { id: 'polo', name: 'Rio di San Polo', pts: [[-360, -170, 6], [-460, -170, 6], [-560, -160, 6], [-700, -150, 6], [-820, -140, 6]] },
  { id: 'foscari', name: 'Rio Foscari', pts: [[-358, -25, 6], [-450, -22, 6], [-540, -15, 6], [-660, -5, 6], [-800, -15, 6]] },
  { id: 'trovaso', name: 'Rio di San Trovaso', pts: [[-530, -15, 5.5], [-538, 60, 5.5], [-545, 140, 5.5], [-548, 212, 5.5]] },
  { id: 'carmini', name: 'Rio dei Carmini', pts: [[-800, -15, 6], [-765, 50, 6], [-745, 140, 6], [-742, 212, 6]] },
  // Cannaregio (sprint)
  { id: 'cannaregio', name: 'Canale di Cannaregio', pts: [[-1180, -860, 14], [-1160, -980, 14], [-1130, -1120, 16]] },
  { id: 'misericordia', name: 'Rio della Misericordia', pts: [[-980, -820, 6], [-900, -900, 6], [-780, -960, 6], [-620, -990, 6]] },
  { id: 'noale', name: 'Rio di Noale', pts: [[-760, -705, 6], [-720, -800, 6], [-650, -900, 6], [-600, -1000, 6]] },
  { id: 'santi', name: 'Rio dei Santi Apostoli', pts: [[-575, -560, 6], [-520, -660, 6], [-430, -760, 6], [-360, -880, 6]] },
];

/** Land polygons. The city outline is cut by the canals; the rest are islands seen across the water. */
export const CITY: P[] = [
  [-1560, -1000], [-1250, -1140], [-800, -1170], [-300, -1140], [200, -1020], [620, -820], [930, -560],
  [1050, -250], [1040, 40], [930, 150], [760, 131], [-330, 131], [-330, 200], [-1000, 200], [-1160, 170], [-1300, 0], [-1420, -300], [-1500, -650],
];
export const GIUDECCA: P[] = [[-1250, 400], [-900, 388], [-600, 382], [-380, 386], [-230, 400], [-190, 460], [-320, 510], [-700, 520], [-1200, 510]];
export const SAN_GIORGIO: P[] = [[40, 395], [170, 380], [260, 392], [285, 465], [210, 515], [70, 510], [25, 455]];
/** the long barrier island to the east (Lido) */
export const LIDO: P[] = [[1900, -1600], [2050, -1500], [2400, 600], [2600, 2200], [2450, 2300], [2200, 700], [1850, -1400]];
/** the mainland: far west, the causeway lands on it */
export const MAINLAND: P[] = [[-4300, -4000], [-2700, -4000], [-2350, -2000], [-2300, -1300], [-2350, -700], [-2450, 0], [-2700, 1800], [-3000, 4000], [-4300, 4000]];
/** small lagoon islands for the horizon: [x, z, radius] */
export const ISLETS: [number, number, number][] = [
  [-200, -1900, 260], [500, -1700, 120], [1400, 900, 90], [700, 1300, 110], [-1300, 1400, 140], [-2000, 700, 100], [-2050, -770, 40],
];

function inPoly(poly: P[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

interface CanalShape { c: Canal; minx: number; maxx: number; minz: number; maxz: number }
const SHAPES: CanalShape[] = [GRAND, ...RII].map((c) => {
  const xs = c.pts.map((p) => p[0]), zs = c.pts.map((p) => p[1]), w = Math.max(...c.pts.map((p) => p[2]));
  return { c, minx: Math.min(...xs) - w, maxx: Math.max(...xs) + w, minz: Math.min(...zs) - w, maxz: Math.max(...zs) + w };
});

/** How far inside a canal (m, positive = in the water), or -Infinity when well clear. */
export function canalDepth(s: CanalShape, x: number, z: number) {
  if (x < s.minx || x > s.maxx || z < s.minz || z > s.maxz) return -Infinity;
  const p = s.c.pts;
  let best = -Infinity;
  for (let i = 1; i < p.length; i++) {
    const [ax, az, aw] = p[i - 1], [bx, bz, bw] = p[i];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    best = Math.max(best, aw + (bw - aw) * t - d);
  }
  return best;
}

/** Is (x, z) water? (canal or lagoon) */
export function isWater(x: number, z: number) {
  return naturalHeight(x, z) < 0;
}

export function inCanal(x: number, z: number): string | null {
  for (const s of SHAPES) if (canalDepth(s, x, z) > 0) return s.c.id;
  return null;
}

/** Natural ground: quays at QUAY_Y, a vertical wall down to the bed at every water edge. */
export function naturalHeight(x: number, z: number): number {
  let land = inPoly(CITY, x, z);
  if (land) for (const s of SHAPES) if (canalDepth(s, x, z) > 0) { land = false; break; }
  if (!land) land = inPoly(GIUDECCA, x, z) || inPoly(SAN_GIORGIO, x, z) || inPoly(LIDO, x, z);
  if (!land) for (const [ix, iz, r] of ISLETS) if (Math.hypot(x - ix, z - iz) < r) { land = true; break; }
  if (inPoly(MAINLAND, x, z)) return 3.0;
  if (land) return QUAY_Y;
  // water: canals shallow, the lagoon a little deeper away from the city
  return LAGOON_BED;
}
```

### 3.3 The hump profile (`sim/track.ts`, the proposed optional field)

This is laid on the road's heights after smoothing and the grade limit, so bridges keep their shape. The road mesh, the walls and the physics all follow `Track.y`. Without it, the ±24 m smoothing flattens R1's 1.7 m hump to under 1 m and R2 to a vague bump.

The `fillZones` field and the bridge test's `nat < 0` clause in the paste are design-only. The final routes don't use them: `bridgeAbove: 4.5` does the same job.

```ts
  /** (Venice design check) humped bridges laid on after height smoothing and grade limiting */
  humps?: HumpDef[];
  /** (Venice design check) stretches (m along the road) over water that are embankment, not deck */
  fillZones?: { from: number; to: number }[];
}

/** A humped bridge: straight ramps of `grade` joined by a crest arc (radius `crest`) and two sag
 *  arcs (radius `sag`), `rise` metres above the road it is laid on. */
export interface HumpDef { name: string; at: [number, number]; rise: number; grade?: number; crest?: number; sag?: number }
export function humpParts(h: HumpDef) {
  const g = h.grade ?? 0.13, rc = h.crest ?? 30, rf = h.sag ?? 50;
  const dc = rc * g, df = rf * g;
  const ls = Math.max(0, (h.rise - (rc * g * g) / 2 - (rf * g * g) / 2) / g);
  return { g, rc, rf, dc, df, ls, half: dc + ls + df };
}
export function humpProfile(d: number, h: HumpDef) {
  const { g, rc, rf, dc, ls, half } = humpParts(h);
  if (d < dc) return h.rise - (d * d) / (2 * rc);
  if (d < dc + ls) return h.rise - (rc * g * g) / 2 - g * (d - dc);
  if (d < half) return ((half - d) ** 2) / (2 * rf);
  return 0;
}

    for (const h of this.def.humps ?? []) {
      const i0 = this.nearestGlobal(h.at[0], h.at[1]);
      const w = Math.ceil(humpParts(h).half / this.ds);
      for (let k = -w; k <= w; k++) this.y[this.idx(i0 + k)] += humpProfile(Math.abs(k * this.ds), h);
    }
    this.bridge = new Uint8Array(n);
    const bank = this.def.bridgeAbove ?? 7;
    const fill = (i: number) => (this.def.fillZones ?? []).some((z) => i * this.ds >= z.from && i * this.ds <= z.to);
    for (let i = 0; i < n; i++) {
      const nat = naturalHeight(this.x[i], this.z[i]);
      if (this.y[i] - nat > bank || (nat < 0 && !fill(i))) this.bridge[i] = 1;
    }
```

### 3.4 Water

- **One plane at y 0** for the canals, the Bacino, the Giudecca canal and the open lagoon.
- **The style:** `CityWater { colour: '#3f6f6a', deep: '#24434a', wind: 0.35, calm: 0.6, roughness: 0.12 }`. That is lagoon green-teal. The canals between palazzi read calm and mirror-like; the Bacino is wind-rippled. At sunset the plane reflects the sky's gold.
- **The shape** (section 3.2):
  - the Grand Canal: a reversed S from the station reach (−1500, −905), at 76 m wide, to its mouth at (−328, 240), at 68 m wide;
  - the Bacino and the Giudecca canal south of the city (the Molo is z 121–131; the Giudecca's north shore is z 382–400, so the open water is about 250 m wide);
  - the open lagoon west and north, crossed by the causeway;
  - the Lido 2 km east, with the Adriatic beyond it.
- **Cars can't drive on water.** Walls keep them off it everywhere: stone or wood where there are buildings, and `none` (invisible) on the open quays, dressed with bollards. Only a flight (wing gate, ramp or a crash over a parapet) can reach the water, and then the existing splash rule applies (grip 0.3, drag 6, the AI respawns). See 3.6 for the player.
- **Boats on the plane** (`ground: 'water'`, instanced):
  - gondolas moored at the Grand Canal's mouth (BG), 29 m north of the glide line;
  - the spectator flotilla (BF), 26 m south of it;
  - spectator boats off the Piazzetta;
  - vaporetto pontoons on the Riva;
  - a three-masted training ship at anchor;
  - moored boats and bricole along every rio (the `mooring` scenery kind);
  - a few slow vaporetti and barges crossing the Bacino on loops that stay clear of the glide band.

### 3.5 Bridges, the causeway and covered passages

There are no tunnels. Venice's covered moments are an arch and a gate:
- **The Arco della Sera** (circuit s 1135): a 26 m-wide, 12 m-high arch through the 22 m-deep west wing of the Piazza. It is checked as an arch (rule c) and is the `tunnel` set piece.
- **The Porta di Terra** (sprint s 1052–1072): the road passes between two 24 m brick towers, 42 m apart, joined by a lantern-hung cable.

| Bridge | Route, s (deck) | Span over water | Crest y | Dress |
|---|---|---|---|---|
| R1 Ponte dei Fanali | C 132–144 | 13 m (Rio di Palazzo) | 4.0 | stone arch |
| Palazzo bridge | C 772–784 | 12 m (Rio di Palazzo, north) | 2.3 | stone arch |
| R2 Ponte Grande | C 1237–1297 | 60 m (Grand Canal) | 7.5, with about 6.5 m under it for vaporetti | single arch with shop arcades |
| Foscari bridge | C 1625–1637, S 2552–2564 | 12 m | 2.3 | stone arch |
| San Trovaso | C 1891–1903, S 2820–2830 | 11 m | 2.9 | stone arch |
| Ponte di Legno | C 2217–2277, S 3146–3206 | 60 m (Grand Canal) | 3.5 | timber truss arch |
| R3 Ponte delle Sfide | S 2404–2416 | 12 m (Rio di San Polo) | 4.1 | stone arch |
| The causeway | S 208–1054 | 846 m of lagoon | 2.3–2.4 | a brick arcade every 8 m, low parapets, lamp posts every 30 m |

**Scenery bridges** (not on the road): the enclosed white Ponte del Silenzio over the Rio di Palazzo, deck at y 8, seen up the rio from R1. Footbridges over the rii, instanced from the stone-arch kit. A three-arch stone rail viaduct, 25 m right of the causeway and parallel to it.

### 3.6 What Venice asks of the engine

All of these are additive and optional, as the framework requires.

1. **`RouteDef.humps?: HumpDef[]`:** the hump profile in 3.3. Reference implementation: 20 lines. The default is none, so other cities are unchanged.
2. **Crest ramps:** a `RampDef` with `height: 0` launches from the road's own crest at `at`, adding no wedge. Alternatively, a `shape: 'crest'` flag.
3. **Restore `quays.ts`** (DESIGN.md 1.4 allows it for a waterfront city). It draws vertical quay walls along every canal and lagoon edge within the scenery distance, as one merged mesh. Feed it the canal outlines from `GRAND`/`RII` and the land polygons.
4. **Fills stop at the quay line.** Where a road fill would spill onto ground below the sea plane, stop it at the wall. Only R2's land ramps (fill up to 2.7 m) are likely to need it; elsewhere the fill is 0.3 m. Check it in the first build before adding anything.
5. **Far heroes.** The sprint sees the Campanile from 2.4 km on the causeway, beyond the 650 m scenery distance on Medium. Preferred without any engine change: the city art adds one merged "skyline" mesh as an art extra, with low-poly silhouettes of the heroes and a band of roofs. Otherwise, `PropFixed.far: true` would draw a fixed prop to the far plane.
6. **Nice to have:** the player respawns automatically 2 s after a splash (today only R does it). With walls everywhere, only a flight can splash.

---

## 4. Placement

### 4.1 Every landmark and zone, relative to the roads

This table is generated by `sim/placement.ts` from `sim/landmarks.ts`. Each box is axis-aligned, with its centre, width (x) and depth (z).
- "Nearest road" gives the route (C = Laguna d'Oro, S = Ponte Lungo), the metre mark, the side, and the gap beyond the asphalt and shoulder. Rule a needs 4 m.
- On the sprint, marks over 3474 are on the run-off.
- Kinds:
  - hero: always drawn, with a skyline LOD;
  - building: scenery-distance LOD;
  - over: spans the road or water, so the arch rule applies instead;
  - prop: small or instanced;
  - water: floating;
  - crowd: where spectators stand.

| Tag | What | Kind | Centre x, z | Size w x d, height | Nearest road: route, metre mark, side, gap | Glide line | Ground |
|---|---|---|---|---|---|---|---|
| BT | Campanile d'Oro (hero bell tower) | hero | -2, -28 | 12 x 12, 98 m | C 974 m, left, 50 m; S 3668 m, left, 49 m | 258 m | land |
| BA | Basilica delle Cinque Cupole | hero | 40, -66 | 64 x 58, 43 m | C 926 m, left, 11 m; S 3668 m, right, 60 m | 280 m | land |
| CT | Torre dell'Ora (clock tower) | building | -35, -118 | 14 x 12, 32 m | C 944 m, right, 6 m; S 3668 m, left, 144 m | 295 m | land |
| PN | Procuratie, north arcade | building | -115, -112 | 140 x 12, 20 m | C 962 m, right, 11 m; S 3668 m, left, 146 m | 230 m | land |
| PS | Procuratie, south arcade | building | -98, -28 | 172 x 12, 22 m | C 1017 m, left, 26 m; S 3668 m, left, 56 m | 148 m | land |
| AR | Arco della Sera (west wing and gateway arch) | over | -201, -70 | 22 x 96, 20 m | C 1125 m, over the road, -10 m; S 3228 m, left, 82 m | 144 m | land |
| LI | Libreria (library) | building | -38, 45 | 56 x 118, 20 m | C 2573 m, left, 7 m; S 3500 m, left, 7 m | 158 m | land |
| DP | Palazzo del Doge | hero | 99, 37.5 | 74 x 127, 28 m | C 126 m, left, 10 m; S 3600 m, right, 25 m | 286 m | land |
| PR | Prigioni (prison) | building | 185, 50 | 60 x 100, 20 m | C 146 m, left, 11 m; S 3600 m, right, 118 m | 379 m | land |
| PS2 | Ponte del Silenzio (enclosed bridge) | over | 147, 40 | 16 x 5, 12 m on a deck at y 8 | C 138 m, left, 69 m; S 3664 m, right, 104 m | 370 m | water (floating) |
| C1 | Column of the Helmsman | building | 4, 88 | 3 x 3, 18 m | C 2641 m, left, 22 m; S 3602 m, left, 9 m | 228 m | land |
| C2 | Column of the Sea-horse | building | 47, 88 | 3 x 3, 18 m | C 36 m, left, 22 m; S 3602 m, right, 10 m | 270 m | land |
| FL | three bronze flagstaffs (game pennants) | prop | 2, -66 | 2 x 30, 24 m | C 940 m, left, 17 m; S 3668 m, left, 77 m | 282 m | land |
| LN | Leoncini: two red marble lions | prop | 46, -110 | 14 x 3, 2 m | C 886 m, left, 13 m; S 3668 m, right, 132 m | 348 m | land |
| MW | Molo palazzi (hotels), west | building | -206, 78 | 68 x 44, 16 m | C 2393 m, left, 11 m; S 3322 m, left, 11 m | 21 m | land |
| GR | Giardini Reali (garden, pavilion) | building | -120, 82 | 100 x 44, 10 m | C 2469 m, left, 7 m; S 3396 m, left, 7 m | 56 m | land |
| RE | Riva palazzi (Palazzo delle Lanterne hotel, Pieta church) | building | 255, 68 | 66 x 64, 24 m | C 280 m, left, 9 m; S 3600 m, right, 185 m | - | land |
| ZA | San Zaccaria (church, campo, campanile 45 m) | building | 290, -40 | 44 x 60, 34 m | C 506 m, left, 30 m; S 3668 m, right, 236 m | - | land |
| LT | leaning campanile dei Greci (1.5 deg towards the rio) | hero | 400, -50 | 7 x 7, 42 m | C 480 m, right, 35 m; S 3668 m, right, 369 m | - | land |
| AS | Arsenale gate towers and crenellated wall | hero | 615, -20 | 70 x 16, 26 m | C 452 m, right, 218 m | - | water (floating) |
| SL | San Lorenzo blocks (between the north leg and the Rio di Palazzo) | building | 232.5, -95 | 145 x 66, 18 m | C 600 m, left, 10 m; S 3668 m, right, 154 m | - | land |
| PG | Ponte Grande shop arcades (on the deck, outside the parapet) | over | -328, -70 | 92 x 30, 6 m on a deck at y 7.5 | C 1307 m, over the road, -10 m; S 3134 m, left, 83 m | 185 m | water (floating) |
| MK | Pescheria market (Gothic loggia, awnings, crates) | building | -427, -111 | 84 x 40, 12 m | C 1403 m, right, 10 m; S 3134 m, left, 120 m | 256 m | land |
| GE | Grand Canal palazzi, east bank (Ponte Grande to Ponte di Legno) | building | -248, -12 | 50 x 76, 22 m | C 2293 m, left, 6 m; S 3222 m, left, 6 m | 95 m | land |
| GW | Grand Canal palazzi, west bank (Rio Foscari to the Pescheria) | building | -410, -10 | 60 x 50, 22 m | C 2203 m, left, 15 m; S 3130 m, left, 15 m | 155 m | land |
| DO | Dogana da Mar (customs house) | building | -366, 107.5 | 10 x 65, 12 m | C 2099 m, right, 5 m; S 3026 m, right, 5 m | 31 m | land |
| DT | Dogana tower and golden globe with weathervane Fortune | hero | -366, 146 | 10 x 10, 26 m | C 2087 m, right, 5 m; S 3016 m, right, 5 m | 21 m | land |
| SA | Santa Maria della Bonaccia (octagonal domed basilica) | hero | -445, 105 | 50 x 50, 62 m | C 2157 m, left, 24 m; S 3086 m, left, 24 m | 62 m | land |
| ZT | Zattere: salt warehouses and the Gesuiti church (twin towers) | building | -507.5, 145 | 55 x 30, 18 m | C 1909 m, left, 20 m; S 2836 m, left, 20 m | 71 m | land |
| CR | Campo dei Remi (wide campo: wellhead, plane trees, cafe tables) | prop | -605, -105 | 60 x 24, 9 m | C 1509 m, right, 9 m; S 2472 m, left, 20 m | 328 m | land |
| FR | Ca dei Frati: brick Gothic basilica, campanile 70 m | hero | -560, -300 | 40 x 90, 70 m | C 1507 m, right, 171 m; S 2230 m, left, 59 m | - | land |
| SG | San Giorgio: white church, dome, campanile 75 m, small lighthouse | hero | 155, 450 | 260 x 140, 75 m | C 196 m, right, 249 m; S 3568 m, right, 248 m | 359 m | land |
| GU | Giudecca: Il Voto (white domed church), houses, brick mill | hero | -700, 455 | 1060 x 130, 50 m | C 2039 m, right, 188 m; S 2968 m, right, 188 m | 195 m | land |
| TS | three-masted training ship at anchor | water | 360, 290 | 70 x 14, 40 m | C 292 m, right, 157 m; S 3592 m, right, 338 m | - | water |
| ZP | Zattere cafe pontoons (crowd at the gate) | crowd | -480, 210 | 80 x 12, 4 m | C 2003 m, right, 4 m; S 2930 m, right, 4 m | 23 m | water (floating) |
| BF | spectator boat flotilla, Bacino (south of the glide) | water | -290, 205 | 80 x 30, 3 m | C 2063 m, right, 47 m; S 2990 m, right, 47 m | 26 m | water |
| BG | moored gondolas, Grand Canal mouth (north of the glide) | water | -328, 105 | 50 x 30, 2 m | C 2357 m, right, 22 m; S 3286 m, right, 22 m | 29 m | water |
| VP | vaporetto pontoons on the Riva | water | 265, 140 | 40 x 10, 4 m | C 236 m, right, 5 m; S 3600 m, right, 211 m | - | water |
| SB | spectator boats off the Piazzetta | water | 30, 157 | 120 x 30, 3 m | C 0 m, right, 11 m; S 3568 m, right, 9 m | 194 m | water |
| CPW | Piazzetta crowd, west of the aisle (start/finish) | crowd | 1, 76 | 14 x 30, 2 m | C 2633 m, left, 20 m; S 3602 m, left, 6 m | 219 m | land |
| CPE | Piazzetta crowd, east of the aisle (start/finish) | crowd | 52, 92 | 16 x 26, 2 m | C 34 m, left, 6 m; S 3600 m, right, 7 m | 267 m | land |
| CM | Molo crowd at the glide landing | crowd | -200, 103.5 | 60 x 7, 2 m | C 2435 m, left, 4 m; S 3364 m, left, 4 m | 14 m | land |
| CZ | Punta crowd (inside the detour, north of the glide) | crowd | -418, 150 | 24 x 32, 2 m | C 2061 m, left, 9 m; S 2988 m, left, 9 m | 23 m | land |
| VI | Villa Foscolo (Palladian villa, cypress avenue) behind the grid | building | -2600, -560 | 60 x 40, 18 m | S 0 m, right, 51 m | - | land |
| GS | mainland grandstand at the start | crowd | -2520, -620 | 80 x 12, 8 m | S 0 m, right, 4 m | - | land |
| RS | railway station (low hall, long canopy) where the viaduct lands | building | -1440, -655 | 90 x 40, 14 m | S 1068 m, right, 48 m | - | land |
| IF | Isola del Faro: chapel, cypresses, lighthouse 22 m | hero | -2050, -770 | 70 x 50, 22 m | S 476 m, left, 42 m | - | land |
| PT1 | Porta di Terra, north tower (brick, lantern) | building | -1505, -754 | 12 x 12, 24 m | S 1072 m, left, 6 m | - | land |
| PT2 | Porta di Terra, south tower | building | -1505, -700 | 12 x 12, 24 m | S 1052 m, right, 12 m | - | land |
| CD | Ca' Dorata (gilded Gothic palazzo across the canal) | hero | -870, -818 | 26 x 20, 22 m | S 1706 m, left, 68 m | - | land |
| SP | Campo San Polo (oval campo, church, wellhead) | prop | -612, -350 | 26 x 60, 10 m | S 2230 m, left, 14 m | - | land |

**What the heroes look like** (all original, all procedural):
- **Campanile d'Oro:** a 50 m brick shaft with pilaster strips, a white loggia belfry with four arches a side, and a green pyramid spire. On top, a gilded weathervane of a winged sea-horse. It sits 12 m square at the Piazza's south-east corner and is the city's beacon.
- **Basilica delle Cinque Cupole:** five lead domes on drums with lantern finials, gold mosaic lunettes facing the Piazza (canvas-painted), and four bronze gulls over the porch.
- **Palazzo del Doge:** pink-and-white diamond brickwork over two white Gothic arcades. The setting sun turns it gold from the Molo.
- **Santa Maria della Bonaccia:** a white octagonal church with a great dome on scroll buttresses, a lantern, a second smaller dome and two slim campanili. It is the landmark at the gate's lip.
- **Dogana tower:** a low white tower at the Punta with two bronze figures holding a golden globe, with a weathervane figure on the globe.
- **San Giorgio:** a white church front, a dome, a 75 m campanile and a small lighthouse, across the Bacino.
- **Il Voto:** a white domed church with two slim towers, the Giudecca's houses, and a red-brick neo-Gothic mill at its west end.
- **Leaning campanile dei Greci:** leans 1.5° towards the rio.
- **Arsenale gate:** two crenellated towers flanking the Rio dell'Arsenale's water gate, with a wall bridge over it. The box straddles the rio on purpose.
- **Ca' dei Frati:** a brick Gothic basilica with a 70 m campanile.
- **Ca' Dorata:** a gilded Gothic palazzo facade facing the Grand Canal.
- **Isola del Faro:** a chapel, cypresses and a 22 m lighthouse.

### 4.2 Zones

| Zone | Where | What fills it |
|---|---|---|
| The Piazzetta | x −10…62, z −20…131 | Istrian and trachyte paving, the two columns, the start crowds, café chairs |
| The Piazza | x −190…0, z −106…−34 | open paving, flagstaffs, café orchestras under the north arcade (instanced chairs and tables), pigeons (particles) |
| Riva and Molo | z 104…131 along the Bacino | lamps every 24 m, bollards every 12 m, gondola poles, vaporetto pontoons |
| Fondamente (Greci, San Lorenzo, Pescheria) | 4–12 m strips between road and rio | parapet, moored boats, laundry lines across the rii (canvas strips), flower boxes |
| Campo dei Remi | x −635…−575, z −117…−93 | wellhead, four plane trees, café tables, a gondola workshop (squero) roof |
| The Zattere | z 180…200 | white quay, café pontoons on the water, the salt warehouses, the Gesuiti twin towers |
| The Punta | x −386…−330, z 131…200 | the bare promenade under the glide; the Dogana and its tower north of it, 21 m from the glide line |
| Mainland start | x −2600…−2340 | the grandstand, the villa's cypress avenue, plane trees, an iron-and-glass shed |
| Causeway | s 200–1054 | the brick arcade, lamp posts, the rail viaduct on the right, barene (salt-marsh tufts), Isola del Faro on the left |

**City fabric** (scenery kit, section 4.5):
- Every land cell more than 4 m from a corridor fills with palazzi (16–24 m) near water and campi, and houses (10–14 m) behind.
- Merged per sector cell, textured from a canvas facade atlas: Gothic and Renaissance windows, ochre, rose, terracotta and white plasters, green shutters, altane (roof terraces) and funnel chimneys.
- About 12 instanced campanili of 35–60 m, one per parish and never within 120 m of the Campanile d'Oro, give the roofline its spikes.

### 4.3 Sight lines to the Campanile d'Oro

**The model** (`sim/sightlines.ts`):
- The chase camera is 3.5 m above the road.
- Every land point outside the roads and open squares counts as 18 m of fabric; landmark boxes have their own heights.
- "Belfry" means its loggia, at 60 m; "spire" means its tip, at 98 m.

| Where | s | Distance | Bearing from the heading | Seen |
|---|---|---|---|---|
| **Grid and start line** | C 0–48 | 149–161 m | 95–112° left, up the Piazzetta between the columns | belfry |
| Leoncini, entering the Piazza | C 912–1105 | 92→174 m | 51° left → behind | spire at 912, belfry 936–1105 |
| The Piazza, westbound | C 1421–1521 | 487–587 m | behind: the chase cam and mirror catch it | belfry |
| Zattere, before the kicker | C 2021 | 473 m | 28° left, across the Bacino | belfry: the cue to commit to the gate |
| **The glide** | u 0.2–0.8 | 431→308 m | 8–11° left | **belfry, all the way**, framed by Ring B |
| Ponte di Legno crest | C 2221 | 358 m | dead ahead | spire |
| The Molo after landing | C 2421–2541 | 261→176 m | 35–58° left | belfry |
| The line | C 2637 | 149 m | 91° left | belfry |
| **Sprint: the causeway** | S 200–600 | 2.4→2.0 km | 18–24° right, on the skyline | belfry (needs the far skyline mesh) |
| Sprint: Riva del Vin | S 1800 | 1.0 km | dead ahead | spire |
| Sprint: finish | S 3400 | 196 m | 50° left | belfry |

Elsewhere, in the canal streets, it is hidden on purpose. The reveals are the reward.

Hand check: from the glide at u 0.6, the line to the belfry clears the Molo palazzi (16 m tall) at 25–30 m. Full output: `sim/sightlines.txt`.

### 4.4 Horizon fill, in every direction

Seen from the circuit's middle, about (−200, 0), and from the causeway:

| Direction | Near (under 650 m, scenery) | Middle (650 m–3.6 km, skyline mesh and fixed heroes) | Far (backdrop) |
|---|---|---|---|
| **North** | Cannaregio rooftops, campanili, the Rio dei Santi Apostoli | the city's north edge at z −1,170; the cemetery islet's cypresses (islet at (−200, −1900), r 260); the glassworks islet's chimneys (500, −1700) | **the Alps**: `BackdropDef { kind: 'ridge', x: 0, z: -80000, height: 3000, radius: 70000, snowline: 2300 }`, rising 2.1°, pink with alpenglow at sunset |
| **East** | Riva palazzi, San Zaccaria, the Arsenale gate | Castello's roofs to x 1,050; the Giardini's trees; the Lido's line of pines and villas 2 km out (x 1,850–2,600) | the Adriatic's horizon beyond the Lido; at dusk the first lighthouse blink on the Lido's tip |
| **South** | the Bacino, San Giorgio (75 m campanile) | the Giudecca's whole front (1,060 m): Il Voto's dome, houses, the brick mill; islets at (1400, 900), (700, 1300) and (−1300, 1400) | the open lagoon to the sea-haze; the training ship and slow barges for motion |
| **West** | Dorsoduro and Santa Croce, Santa Maria della Bonaccia's dome, Ca' dei Frati's campanile | the mainland at x −2,300: the villa, cypresses, low industrial sheds kept generic; the causeway's arcade and the rail viaduct | low hills under the setting sun (WSW), as a flat silhouette band in the city art (the backdrop is the Alps) |

On the sprint the same rings invert. The mainland and the villa are behind; the skyline is ahead, growing from 2.4 km, with the Campanile, the basilica's domes, Santa Maria della Bonaccia's dome, Ca' dei Frati and San Giorgio's campanile all identifiable.

### 4.5 Kit: scenery, props, dress and sky (framework types)

**`SceneryKit.kinds`** (six, like the coast, so each cell costs the same):

| Kind | Radius | Placement (`pick`) | Bands [r, y0, y1] |
|---|---|---|---|
| `palazzo` | 10 | `fabric`/`quay` within 40 m of water or a campo; 16–24 m; atlas row by district | [10, 0, 22] |
| `casa` | 6 | `fabric` deeper in; 10–14 m; altane, chimneys | [6, 0, 14] |
| `campanile` | 4 | 1 per about 6 ha of `fabric`; never within 120 m of the Campanile d'Oro; 35–60 m | [4, 0, 55] |
| `tree` | 3.5 | `garden`, `campo` (plane trees), `mainland`/`islet` (cypress, umbrella pine via `tint`/`stretch`) | [3.5, 2, 12] |
| `mooring` | 2.5 | in water within 4 m of a rio's quay: bricole (bundled piles) plus a moored boat; `ground: 'water'` | [2.5, 0, 3] |
| `barena` | 5 | lagoon water within 300 m of the causeway and the islets: salt-marsh tufts at y 0.1 | [5, 0, 1] |

**`PropKit`:**
- `fixed`: every row of 4.1 except the crowds, which become `CrowdDef`s, and the rings.
- `wants` (route-relative, through the solver): bollards and lamps on `none` stretches every 12 m and 24 m; café tables in campi; gondola poles on the Molo.
- `brands`: none. No billboards in Venice.

**Dress:**
- `barriers`: stone `#e7e0d0` with cap `#cfc6b2` (Istrian); wood `#6b4a2e`; concrete `#b9b2a5`.
- `gate.dress`: `'venice-dogana'`.
- `gantry.colours`: `['#8e1b1b', '#d4af37']` (Venetian red and gold, no emblem).
- `roadEnd`: `{ style: 'trestle', extras: ['blocks'] }`.

**`CitySky`:**
- `keys`: warm tints at 18.0 h (sun `#ffd28a`) and 19.0 h (horizon `#ff9a5c`, zenith `#5b6fa8`).
- `fogScale` 1.2, for the lagoon's humid haze.
- `lamp` `#ffcf87`.
- `alpenglow` `#f2a7a0`.

**`TitleShot`:** `{ side: -1, lookUp: 0.2 }`. The hero camera stands east of the grid on the Molo and looks back west: the car, the columns, the Libreria, the Dogana's globe and Santa Maria della Bonaccia's dome, all against the setting sun.

**`CityAudio.place`:**
- `'piazza'` (bells, crowd) for C 864–1240;
- `'canal'` (lapping water, oars) on the fondamente;
- `'lagoon'` (gulls, open water) on the Riva, Zattere and causeway.

These are only data; tests stay silent.

### 4.6 Performance budget (Medium, estimated)

| Item | Draw calls | Triangles |
|---|---|---|
| Terrain (fine chunks near canals) | as the coast | about 60k |
| Six scenery kinds × cells in 650 m | as the coast (the framework's equal-cost rule) | about 110k (low-poly blocks of 12–40 tris, about 3,500 in view) |
| Fixed landmarks, merged per material (stone, brick, plaster, lead, gold, glass) | 6–8 | about 60k |
| Skyline mesh (heroes past 650 m) plus the hills band | 2 | about 8k |
| Quay walls (one merged ribbon mesh) | 1–2 | about 15k |
| Bridge kits: stone arch, Ponte Grande, timber, causeway arcade (instanced) | 3–4 | about 20k |
| Water plane | 1 | as now |
| Boats, gondolas, flotilla, pontoons (instanced) | 3–4 | about 25k |
| Crowds (gameplay's instanced system) | 1–2 | as the system |
| Backdrop (the Alps) | 1 | about 2k |
| Cars, road, walls, gantry, effects | as now | as now |

That is the coast's step-0 numbers plus about 10 draw calls, inside the brief's 190–200, and about 300–350k triangles in view.

**Low** drops crowds' far rows, gondolas, laundry, the train and the barene, and uses a 380 m scenery distance with the skyline mesh beyond.

**Downloads:** no new files. Facades, mosaics and stone are canvas atlases generated at load (two 1024² facade sheets, one 512² stone sheet), so the first-frame and build sizes are unchanged.

### 4.7 Originality

- **Real geography, invented architecture and names.** Venice, the lagoon, the canals and the Alps are places. Every building is renamed and re-proportioned, and no landmark is a copy:
  - the bell tower: winged sea-horse weathervane, not the real angel;
  - the basilica: five domes, bronze gulls, not the horses;
  - the domed church: "della Bonaccia";
  - the bridges: "Ponte Grande" and "Ponte del Silenzio".
- **No civic emblems.** No winged-lion crest anywhere: not on flags, columns or gantries. The columns carry a helmsman and a sea-horse.
- **No modern copyrighted designs.** The modern glass-and-steel footbridge and the 20th-century station are not copied: the station is a generic low hall with a canopy. The causeway is a generic brick arcade.
- **No brands.** No real hotel, café or boat-line names or liveries. Vaporetti are white with a green band.
- **Nothing from other games.**

---

## 5. The first 30 seconds of the first race

Laguna d'Oro, the sunset event, lap 1, as a judge sees it from the chase camera. Times are a mid car's from `sim/timeline.txt`.

- **Before the lights (title, then grid).** The title's hero shot stands in front of the player's car on the Molo and looks back west at it. Behind it are the Piazzetta's two columns, the white Libreria, and across the Grand Canal's mouth the Dogana's golden globe and Santa Maria della Bonaccia's dome. The sun is low and gold, a little left of the dome. Then the race camera swings round behind the car, which faces east. Five rivals line up two by two on the stone quay. On the left, up the Piazzetta, the Campanile d'Oro rises 149 m away, its weathervane catching the sun. On the right, spectator boats bob on the Bacino, and San Giorgio's white church glows across the water. The Piazzetta crowd fills both sides of the aisle.
- **0–4.6 s.** Launch down the Molo, 139 km/h by 100 m. The Palazzo del Doge's pink-and-white facade slides past on the left, turned gold by the sun behind the car. The field squeezes into the 14 m quay, with stone parapet on both sides.
- **About 5.5 s: R1, the Ponte dei Fanali.** At about 150 km/h the car climbs the stone hump over the Rio di Palazzo, and the wing snaps out: the first free flight. For a beat the camera looks up the narrow rio at the white enclosed Ponte del Silenzio, then the car sails through **Ring A** above the Riva and lands clean (a boost tick). The rivals hop behind it.
- **6–9.5 s: the Riva.** The left wall disappears into a line of bollards and iron lamps. The quay is open to the water on the right: vaporetto pontoons, the three-masted training ship, San Giorgio's campanile. 173 km/h at 200 m.
- **About 10.5 s: the Greci corner.** Hard braking to 22 m/s, a 90° left onto the Fondamenta dei Greci, and the first drift fills the boost bar. Across the rio, the leaning campanile tilts towards the road.
- **13–19.5 s.** A tight canal street north: the rio on the right, moored boats, laundry strung across the water. San Zaccaria's campanile is on the left. At about 19 s comes the Lorenzo corner, a second 90° left and a second drift.
- **20–24.8 s.** West along the Fondamenta di San Lorenzo, building to 180 km/h. The car crosses the little Palazzo bridge over the rio.
- **26–29.5 s: the Leoncini.** The street opens. The basilica's five domes and gold mosaics fill the left of the screen, the two red marble lions flash by, and the blue-and-gold clock of the Torre dell'Ora passes on the right. The Campanile d'Oro swings across the windscreen at 77 m, belfry lit. A right flick at 100 km/h, and the car bursts into **the Piazza**: 200 m of open stone between two endless arcades, café chairs under the arches, and straight ahead, framed by the Arco della Sera, the low sun.
- **Just after:** through the arch at about 33 s, then the long climb of the Ponte Grande and the big one at about 35 s: R2, over the Grand Canal, through Ring C, into the sun.

---

## 6. Open questions for the lead

1. Accept `humps` as an optional `RouteDef` field, or fold it into `RampDef` as `shape: 'crest'` (3.6, items 1–2)?
2. Restore `quays.ts` for Venice (3.6, item 3)?
3. The gate is worth about 15 s. Keep it as Venice's signature risk, or tune it (2.9)?
4. Does `startWing` stay in the new boost rules?
5. Far skyline: an art-module mesh (preferred, no engine change) or `PropFixed.far`?
