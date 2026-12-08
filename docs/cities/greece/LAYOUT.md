# Greece: Helionisos (layout)

Layout designer's plan for the Greece city of the world tour. Everything below was checked with the
scripts in `docs/cities/greece/tools/` against a copy of the
game's own `Track` (only its height import changed) and the game's own AI driver and car physics,
read-only from `/home/user/driftwing-gp`.

Coordinates: metres, +x east, +z south, y up, sea level y = 0. Bearings are the game's
`atan2(dx, dz)` in degrees: 0 = south, 90 = east, 180 = north, -90 = west. `s` = metres along a route.

**Fit with the framework and the gameplay contract.** This plan was checked against the lead's
framework design (`docs/cities/FRAMEWORK.md`, section 1) and the
gameplay contract (`docs/gameplay/contract.patch`, which adds
`src/world/placements.ts`):

1. **City and ids.** `city: 'greece'`; route ids `greece-helios` and `greece-akropolis` (rule 5:
   ids carry the city).
2. **Land.** `greece-region.ts` is the height function; section 3.2 wraps it as the framework's
   `Land` (sea plane at y = 0, no other water, biomes, tree cover).
3. **Ramps, rings and crowds** use the contract's shapes (`RampDef { at, len, height, style }`,
   `RingDef { at | gate + t }`, `CrowdDef { at, side, size }`) with its defaults (ramp flight 70 m,
   ring r 4.5 m, 5 m up). Ramp flights and the ring heights on them are the gameplay branch's
   physics; this plan only places them.
4. **Still a request to the lead: per-side barriers and a real `'none'`.** Today `'none'` only hides
   the rail; `computeWalls` still builds collision walls on both sides. The two danger stretches
   need the sea side to have no wall at all (`sideBarriers` in the route file). Without it they
   build as ordinary walled road and nothing else breaks.
5. **Sun.** `sunYaw` per event, as today (or the framework's `sunToward`), section 4.5.

**The framework's recipe checks** (DESIGN.md 1.11):

| Check | Wanted | Helios Run | Akropolis Ring |
|---|---|---|---|
| length | 2.2-3.7 km | 3.21 km (race) | 2.24 km |
| gate span | 120-230 m | 224 m | 225 m |
| road round / span | over 1.15 | 1.73 (388 m) | 1.49 (336 m) |
| gate apex | 16 m or less | 8.6 m | 5.0 m |
| unwanted bridges | none | none | none (the 112 m Lion Arches viaduct is designed) |
| landmark sight line | yes | the finish temple from the grid and from the lip | the Parthenon all lap |
| glide past a lip | road and ground fall away | the lip is on the rim; the glide is over the sea | the Rock's east shoulder falls away (0.6 m clear at 2 %, then 8-18 m) |
| grades | 10 % or less | **13 %**: 542 m are over 10 % | **13 %**: 322 m are over 10 % |

**Grades are the one miss, on purpose.** Greece keeps the engine's 13 % cap, as every current
route does (Corniche and Gull reach -13.0 %, Greywater and Halvard 12-12.6 %). The steep parts are
the Skala's three legs (the zigzag *is* the climb: 75 m up the caldera wall), the Quay Steps drop
(cars are in the air there), the circuit's Agora climb (s 278-408) and the Lion Arches viaduct
(s 946-1138), plus a short dip at the sprint's finish. The game's own AI drives all of it clean
(section 2.4). Holding Greece to 10 % would need a fourth Skala leg with another hairpin and about
30 % more road on the circuit's climb and viaduct.

---

## 1. Concept

**The fantasy.** You race round the rim of a drowned volcano in the Aegean: from an ancient theatre
under a Parthenon-crowned rock, along a fishing quay, up a zigzag cut into the caldera wall, through
a white-and-blue village perched 110 m above the sea, and you finish by flying off a cliff across a
sea slot towards a ruined temple with the sun setting right behind its columns. It is the one city
where the whole race is visible from the grid: the finish temple stands on the cape across the bay,
2 km away, and the road takes the long way round the water to reach it.

**Names (all original).** The island is **Helionisos** ("Sun Island"). Its town at the head of the
bay is **Kato Poli**, the village on the rim is **Asprochori** ("white village"), the zigzag is **the
Skala**, the sea slot is **Icarus Cove**, the cape temple is the **Temple of Helios**, the burnt islet
in the bay is **Kameni**. The routes are **Helios Run** (sprint) and **Akropolis Ring** (circuit).
The real monuments it borrows from (the Parthenon, the Propylaia, a Greek theatre, Cape Sounion's
temple, Santorini's caldera, Skala and windmills) are ancient or natural; no modern building, brand
or logo is copied.

**How it differs from the other nine.**

| City | What it owns | What Greece owns instead |
|---|---|---|
| Rome | ancient *city streets*, marble urban canyon, the Colosseum | an *island*: open sea on three sides, monuments standing alone on rock against the sky |
| Venice | lagoon, canals, water at road level | water 100 m *below* you; cliffs, not quays |
| Everest | snow, altitude, alpine hairpins | heat haze, whitewash, a sea-level-to-cliff-top climb in 1.7 km |
| Wild West / Madrid | dry inland plains, red and ochre | white and Aegean blue, olive green, a sunset over the sea |
| New York / Bay City | modern skylines | no building over 3 storeys except temples; the skyline is the caldera rim |
| Amazon / Japan | green, enclosed, vertical vegetation | wide-open views: you can see the finish from the start |

Its colours: whitewash `#F4F1EA`, Aegean blue `#1F5FA8` (domes, doors, shutters), Pentelic marble
gold in low sun, volcanic rust-brown cliffs banded with grey ash, olive green, cypress near-black,
sea turquoise in the shallows to ink-blue in the caldera.

**Signature moment: the Icarus Leap** (Helios Run, s 2664, about 70 s into the race).
The rim road runs west along the cliff top, 95 m above the sea. The kicker rises in the left lane;
the road ahead swings hard right round the head of Icarus Cove, a slot 85 m wide and 165 m deep cut
into the caldera wall. Take the kicker and the car flies straight on, 224 m across the slot, up to
97 m above the turquoise water, through the glowing Icarus ring at mid-span. Dead ahead, 420 m away,
the Temple of Helios stands on the cape with the sun (bearing -79°, 5° up) sitting exactly behind
its columns, Kameni and the long western island dark on a gold sea. The cinematic camera holds
alongside and slightly below the car so the frame is car, slot and sun-in-the-columns; crowds on
both rims. The car lands on the far rim with a clean-landing boost and has 200 m to the finish line,
which it crosses abeam the temple while the crowd on the temple steps cheers. Why it sticks: it is
the image the whole race has been promising since the grid (the temple was visible across the bay
from the start), it is the highest air in the game (97 m over water, 22 m of drop), and the sun
behind the columns is a postcard every player recognises.

---

## 2. Routes

Both routes start on the **Theatre Straight**, heading west in front of the theatre, so the city
has one home: grid, crowd, theatre, Parthenon above. Width 13 m (half width 6.5, widening to 9.5 in
the tightest bends by the game's own rule), shoulder 2.6 m, as on the current routes.

### 2.1 Helios Run (sprint, 3.2 km, the sunset event)

| s (m) | Stretch | Barrier | Notes |
|---|---|---|---|
| 0-36 | route start, grid behind the line | stone kerbs | grid rows of 2 every 10 m on x 44, 54, 64 (z 268 +-3) |
| 36 | **start line** (34, 22.4, 268), bearing -91 | | in front of the theatre (orchestra 62 m north) |
| 36-290 | Theatre Straight, downhill -5% between cypresses | stone | the Stoa colonnade on the left, theatre and Parthenon on the right |
| 290-370 | **Agora corner** (R 130 right-hander) | stone | drift zone "Agora corner" |
| 370-566 | Kato Poli waterfront, north along the quay | stone | fishing boats and taverna tables on the left |
| 558-572 | **ramp "Quay Steps"** `{ at: 572, len: 14, height: 1.4, style: 'stone' }`: full width at the quay's crest, bearing -168, about 150 km/h | | the default 70 m flight carries the car over the steep drop (-13%) onto the beach road (s 642) |
| 607 | **ring "Fish-market ring"** `{ at: 607 }`: mid-flight, over the fish market (-322, 7 + 5, -41), bearing -160 | | contract defaults: 5 m up, r 4.5 m |
| 600-700 | beach road, round the head of the bay | stone | |
| 700-880 | **the old port quay: danger stretch** | left (sea) side: **none**, right: stone | 180 m: 10-13 m of quay with only bollards, then the water; the road is 3-10 m up |
| 880-1690 | **the Skala**: three legs up the caldera wall, hairpins at s 1154 (right, R 16) and s 1438 (left, R 18) on stone benches | stone (dry-stone retaining walls) | drift zone "The Skala" 1100-1500; climb 9 -> 84 m |
| 1690-2100 | Mill Ridge: over the plateau past the windmill row | **wood** (post-and-rail farm fence) | the windmill row 20-36 m left (s 1712-1858), on the rim edge 5-10 m below the road |
| 2100-2272 | Asprochori, the white village | stone (whitewashed walls) | the kamara vault over the road at s 2210-2234 |
| 2272-2412 | **the Balcony of Asprochori: danger stretch** | left (caldera) side: **none**, right: stone | 20-26 m of whitewashed terrace (the Church of the Balcony and its bell tower stand on it), then a 110 m drop |
| 2394-2410 | **ramp "Stair Jump"** `{ at: 2410, len: 16, height: 1.6, style: 'stone' }`: full width at the crest where the rim starts down, bearing -98, about 230 km/h | | over a whitewashed stair alley; lands at s 2480, 166 m before the wing gate's kicker |
| 2410-2646 | rim descent towards the cove (-5%) | stone | |
| 2646-2664 | **wing gate kicker** (left lane), lip (-1541, 96, -333) | holographic barrier | the Icarus Leap, see section 1 |
| 2664-3052 | road round Icarus Cove (non-gliders): hard right, round the head at z -463, hard left | stone | drift zone "Round the cove" 2680-3040 |
| (air) | glide: span 224 m, apex 8.6 m, drop 22 m, bearing -92 | | **ring "Icarus ring"** `{ gate: 0, t: 0.5 }`: on the glide line at mid-span, (-1652, 93, -336) |
| 3052 | landing (-1764, 74, -339) | landing gap | clean-landing boost |
| 3052-3250 | the cape straight, temple ahead-left | stone | |
| 3250 | **finish line** (-1962, 67.8, -336), bearing -91 | | Temple of Helios 78 m to the left |
| 3280-3540 | **run-off**: 260 m, swinging right (north) along the outer coast, -3 to -6% | stone | first finisher stops at 190 m past the line; max fill 5.4 m, 101 m from the coast at its closest |

Wing gate: `{ launch: [-1540, -340], land: [-1765, -340] }` (default 24 m/s minimum speed).
Checkpoints every 320 m: 356 676 996 1316 1636 1956 2276 2596 3066 3250.

**Crowds** (`CrowdDef { at, side, size }`; checked 4-12 m beyond the corridor edge, all at least
22 m from the glide line and on level ground): the theatre `{ at: 52, side: 1, size: 3 }` (a seated
audience in the theatre's lower rows is part of the theatre art); the grid, stoa side
`{ at: 30, side: -1 }`; hairpin 1, outside the apex on its bench `{ at: 1150, side: -1, size: 0.7 }`;
the Icarus lip, inside the right-hander, so the cars launch past them `{ at: 2668, side: 1 }`; the
landing, on the cove's west rim `{ at: 3070, side: -1 }`; the temple steps at the finish
`{ at: 3246, side: -1, size: 1.5 }`; the finish's north side `{ at: 3250, side: 1 }`.

### 2.2 Akropolis Ring (circuit, 2.24 km)

| s (m) | Stretch | Barrier | Notes |
|---|---|---|---|
| 0 | **start/finish line** (40, 22.7, 268), bearing -91 | | in front of the theatre; grid behind on x 50-70 (the loop's end) |
| 0-220 | Theatre Straight (shared with the sprint) | stone | |
| 220-330 | **Agora corner** (R 75-120) | stone | drift zone "Agora corner" |
| 330-560 | north along the Agora, climbing +13% then levelling | stone | |
| 560-700 | **the Propylaia ramp**: a right-hand climb onto the Rock up the ancient ramp (10%) | stone | drift zone "Propylaia bends"; the Propylaia gateway over the road at s 672 |
| 700-930 | **the Sacred Way** along the Rock's north edge, 57 m up, the Parthenon 45 m to the right | stone parapet | sheer 30 m north face on the left |
| 928-946 | **wing gate kicker "Lion Leap"**, lip (189, 58, -16) | holographic barrier | glide east off the end of the Rock over Kato Poli: span 225 m, apex 5 m, drop 22 m, 8-18 m over a street kept clear under it (section 4.2) |
| 946-1282 | road for non-gliders: hard left down the **Lion Arches viaduct** (s 978-1088), round the north-east flank, back east | stone | drift zone "Lion Arches" 960-1110 |
| 1282 | landing (414, 36, -11) | landing gap | |
| 1300-1780 | **the Lykeion sweep**: a 180° right-hander, R 113-200, round a cypress-and-olive gymnasium garden | stone | drift zone "Lykeion sweep" 1420-1760 |
| 1780-1968 | back west along the Theatre Straight's east half, downhill 4-6% | stone | |
| 1968-1982 | **ramp "Dig Ramp"** `{ at: 1982, len: 14, height: 1.3, style: 'planks' }` at (298, 30, 270), bearing -90, about 235 km/h | | archaeologists' plank ramp over the dig's trench, which crosses the straight; lands at s 2052 |
| 2017 | **ring "Agora ring"** `{ at: 2017 }`: mid-flight, over the straight at (262, 28 + 5, 270) | | contract defaults |
| 2052-2239 | on down the Theatre Straight to the line | stone | |

Wing gate: `{ launch: [188, -22], land: [414, -11] }`. Checkpoints every 280 m: 280 560 840 1296
1400 1680 1961 0. Crowds: the theatre `{ at: 22, side: 1, size: 3 }` and the stoa side
`{ at: 0, side: -1 }` (as the sprint); the Lion Leap's run-up, the Parthenon behind them
`{ at: 930, side: 1 }` (18 m from the glide line); the Lion Leap landing `{ at: 1290, side: 1 }`.

### 2.3 Control points (`greece-routes.ts`, RoutePoint format)

```ts
// Helionisos routes (Greece). Same RouteDef shape as the game's routes.ts, plus the city framework's
// `city` field and the gameplay contract's ramps, rings and crowds. `marks` are extra map labels for
// render.py only. Coordinates in metres: +x east, +z south, y up, sea level 0.
import type { RouteDef, RoutePoint } from './track-gr';

// The gameplay contract's shapes (src/world/placements.ts in scratchpad/gameplay/contract.patch),
// copied so this file runs on its own. Defaults: RAMP = { len 16, height 1.5, flight 70, wingSpeed 22 },
// RING = { r 4.5, up 5 }. `at` = metres along the road from the route's first point.
export interface RampDef { at: number; len?: number; height?: number; lat?: number; width?: number; flight?: number; style?: 'plate' | 'planks' | 'stone' }
export interface RingDef { at?: number; gate?: number; t?: number; lat?: number; up?: number; r?: number }
export interface CrowdDef { at: number; side?: 1 | -1 | 0; size?: number }
type Def = RouteDef & {
  city?: string;
  marks?: { x: number; z: number; label: string }[];
  /** map labels for the ramps and rings, in order (render.py only) */
  names?: { ramps?: string[]; rings?: string[] };
  ramps?: RampDef[]; rings?: RingDef[]; crowds?: CrowdDef[];
  /** per-side barrier override (still a request to the lead): side 'left'/'right' of the direction of travel */
  sideBarriers?: { from: number; to: number; side: 'left' | 'right'; kind: 'none' | 'stone' | 'wood' | 'guardrail' }[];
};

const P = (x: number, z: number, y?: number): RoutePoint => (y === undefined ? { x, z } : { x, z, y });

/** The Theatre Straight: both routes start in front of the ancient theatre, heading west. */
const THEATRE_STRAIGHT = [P(110, 268), P(40, 268), P(-40, 266), P(-115, 262)];

/** Sprint: theatre -> waterfront -> olive valley -> the Skala zigzag -> Mill Ridge -> the caldera
 *  rim through Asprochori -> Icarus Cove (wing gate) -> finish at the Temple of Helios. */
export function helios(): Def {
  const points: RoutePoint[] = [
    P(70, 268), ...THEATRE_STRAIGHT.slice(1),
    // the Agora corner and the waterfront (Kato Poli's quay), heading north
    P(-185, 252), P(-245, 225), P(-284, 178), P(-300, 115), P(-304, 50), P(-312, -12),
    // round the beach at the head of the bay to the old port at the foot of the Skala
    P(-338, -70), P(-385, -118), P(-440, -155), P(-495, -185),
    // the Skala: three legs up the caldera wall, two hairpins on benches
    P(-554, -207), P(-613, -252), P(-672, -296), P(-731, -341), // leg A, west
    P(-742.6, -351), P(-743.8, -366.2), P(-733.9, -377.8), // hairpin 1 (right)
    P(-718.6, -379), P(-645, -380), P(-571, -381), P(-497, -382), // leg B, east
    P(-481.8, -383.2), P(-471.8, -394.8), P(-473, -410), // hairpin 2 (left)
    P(-484.6, -420), P(-544, -465), P(-603, -509), P(-662, -553), // leg C, west
    // Mill Ridge: over the plateau, south-west towards the rim
    P(-705, -578), P(-765, -585), P(-835, -555), P(-900, -497), P(-955, -437), P(-1005, -387),
    // the rim road through Asprochori, the caldera on the left
    P(-1060, -356), P(-1140, -343), P(-1200, -333), P(-1250, -331), P(-1310, -338), P(-1380, -346),
    P(-1450, -343), P(-1500, -340),
    // Icarus Cove: the road goes round its head; the wing gate flies straight across
    P(-1525, -340), P(-1545, -340), P(-1560, -352), P(-1566, -380), P(-1568, -410), P(-1580, -440),
    P(-1610, -458), P(-1650, -463), P(-1690, -458), P(-1720, -440), P(-1732, -410), P(-1734, -380),
    P(-1740, -352), P(-1755, -341), P(-1785, -338),
    // the cape: the finish beside the Temple of Helios
    P(-1840, -336), P(-1900, -335), P(-1950, -336), P(-1994, -337),
  ];
  return {
    id: 'greece-helios', city: 'greece', name: 'Helios Run', area: 'Helionisos: caldera rim', theme: 'cliff', closed: false,
    points, width: 13, barrier: 'stone', checkpointSpacing: 320, minY: 3,
    wingGates: [{ launch: [-1540, -340], land: [-1765, -340] }],
    // stone kerbs and whitewashed walls by default; farm fences over Mill Ridge; nothing at all on
    // the two danger stretches (the old port's quay edge and the Balcony of Asprochori)
    barrierZones: [
      { from: 700, to: 880, kind: 'none' }, { from: 1700, to: 2100, kind: 'wood' }, { from: 2272, to: 2412, kind: 'none' },
    ],
    sideBarriers: [
      { from: 700, to: 880, side: 'left', kind: 'none' }, { from: 700, to: 880, side: 'right', kind: 'stone' },
      { from: 2272, to: 2412, side: 'left', kind: 'none' }, { from: 2272, to: 2412, side: 'right', kind: 'stone' },
    ],
    driftZones: [
      { from: 290, to: 370, name: 'Agora corner' }, { from: 1100, to: 1500, name: 'The Skala' },
      { from: 2680, to: 3040, name: 'Round the cove' },
    ],
    // past the line the cape road swings right (north) along the outer coast, gently downhill
    runoff: { stopAt: 190, barrier: 'stone', legs: [
      { len: 30, curv: 2, grade: -0.03 }, { len: 70, curv: 8, grade: -0.05 }, { len: 90, curv: 9, grade: -0.06 },
      { len: 70, curv: 4, grade: -0.04 },
    ] },
    ramps: [
      { at: 572, len: 14, height: 1.4, style: 'stone' }, // Quay Steps: the quay's crest; lands on the beach road
      { at: 2410, len: 16, height: 1.6, style: 'stone' }, // Stair Jump: over a stair alley at the Balcony's end
    ],
    rings: [
      { at: 607 }, // Fish-market ring: mid-flight off the Quay Steps, over the fish market (-322, 12, -41)
      { gate: 0, t: 0.5 }, // Icarus ring: mid-span of the Icarus Leap, about 93 m over the cove (-1652, 93, -336)
    ],
    crowds: [
      { at: 52, side: 1, size: 3 }, // the theatre: start crowd (more sit in its lower rows, part of the theatre art)
      { at: 30, side: -1, size: 1 }, // the grid, stoa side
      { at: 1150, side: -1, size: 0.7 }, // hairpin 1, outside the apex on its stone bench
      { at: 2668, side: 1, size: 1 }, // the Icarus lip, inside the right-hander: cars launch past them
      { at: 3070, side: -1, size: 1 }, // the landing, on the cove's west rim
      { at: 3246, side: -1, size: 1.5 }, // the temple steps at the finish
      { at: 3250, side: 1, size: 1 }, // the finish, north side
    ],
    names: { ramps: ['Quay Steps', 'Stair Jump'], rings: ['Fish-market ring', 'Icarus ring'] },
    marks: [
      { x: 18, z: 206, label: 'Theatre' }, { x: 62, z: 44, label: 'Parthenon' }, { x: -1960, z: -258, label: 'Temple of Helios' },
      { x: -1650, z: -330, label: 'Icarus Cove' }, { x: -1150, z: -300, label: 'Asprochori' }, { x: -780, z: -458, label: 'Mill Ridge' },
      { x: -560, z: -180, label: 'Old port' }, { x: -2560, z: 300, label: 'Kameni' },
    ],
  };
}

/** Circuit round and over the Akropolis: the Theatre Straight, the Propylaia climb, the Sacred Way
 *  past the Parthenon, the Lion Leap gate off the east end, the Lykeion sweep back to the theatre. */
export function akropolis(): Def {
  const points: RoutePoint[] = [
    P(40, 268), P(-40, 266), P(-115, 262),
    // T1 (the Agora corner), then the Propylaia climb up the west shoulder
    P(-180, 248), P(-222, 214), P(-240, 150), P(-246, 80), P(-244, 25), P(-236, -8), P(-212, -38), P(-172, -48),
    P(-125, -42), P(-85, -32),
    // the Sacred Way along the north edge of the summit, the Parthenon on the right
    P(-20, -24), P(50, -22), P(120, -22), P(172, -22), P(190, -22),
    // the Lion Leap: the road drops round the north-east flank while the gate flies straight on
    P(206, -30), P(216, -55), P(230, -85), P(258, -108), P(300, -118), P(340, -110), P(368, -88),
    P(380, -58), P(384, -32), P(396, -15), P(420, -10), P(460, -6),
    // the Lykeion sweep back to the theatre
    P(548, 16), P(604, 64), P(626, 140), P(608, 214), P(556, 258), P(484, 273), P(390, 271), P(250, 270),
    P(120, 269),
  ];
  return {
    id: 'greece-akropolis', city: 'greece', name: 'Akropolis Ring', area: 'Helionisos: Kato Poli', theme: 'city', closed: true,
    points, width: 13, barrier: 'stone', checkpointSpacing: 280, minY: 3,
    wingGates: [{ launch: [188, -22], land: [414, -11] }],
    barrierZones: [{ from: 560, to: 700, kind: 'stone' }],
    driftZones: [
      { from: 220, to: 330, name: 'Agora corner' }, { from: 560, to: 700, name: 'Propylaia bends' },
      { from: 960, to: 1110, name: 'Lion Arches' }, { from: 1420, to: 1760, name: 'Lykeion sweep' },
    ],
    ramps: [{ at: 1982, len: 14, height: 1.3, style: 'planks' }], // Dig Ramp: planks over the dig's trench
    rings: [{ at: 2017 }], // Agora ring: mid-flight off the Dig Ramp (262, 33, 270)
    crowds: [
      { at: 22, side: 1, size: 3 }, { at: 0, side: -1, size: 1 }, // the theatre and the stoa side, as the sprint
      { at: 930, side: 1, size: 1 }, // Lion Leap: beside the kicker's run-up, the Parthenon behind them
      { at: 1290, side: 1, size: 1 }, // Lion Leap landing
    ],
    names: { ramps: ['Dig Ramp'], rings: ['Agora ring'] },
    marks: [
      { x: 18, z: 206, label: 'Theatre' }, { x: 62, z: 44, label: 'Parthenon' }, { x: 505, z: 135, label: 'Lykeion' },
    ],
  };
}

export const GREECE_ROUTES: Record<string, () => Def> = { 'greece-helios': helios, 'greece-akropolis': akropolis };
```

### 2.4 Verification

Script: `tools/check.ts` (the same `stats()` as for the current routes, in `tools/stats-lib.ts`,
plus cut/fill against the natural ground and glide clearance). The near-road search covers 90 m
round each sample; "closest other stretch" is the gap between corridors (road + shoulder) of two
samples more than 80 m apart along the road, i.e. the self-intersection check.

**Greece:**

```text
greece-helios (sprint, width 13, barrier stone): length 3280 m (race 3214 m), ideal time 90.6 s on the speed profile
  min radius 15.9 m (centreline, at 1170 m), racing line 10.4 m; road under R60 218 m, under R30 132 m
  grade max +13.4% (at 1136 m), max -13.0% (at 626 m); climb 116 m, descent 74 m; y 3.0..111.6
  half width 6.5..9.5 m; profile speed 37..244 km/h; bridge 0 m
  closest other stretch of road: 27.6 m between corridors (at 1396 / 1476 m, height gap 2.9 m), overlapping sample pairs 0
  gate 0: span 224 m, apex 8.6 m, lip at 2664 m, lands at 3052 m, drop 22.0 m
  fill max 4.3 m at 1842 m (-804, -572); cut max 4.3 m at 1106 m (-718, -331); over water 24 m
  start 36 m (34, 268, y 22.4), finish 3250 m (-1962, -336, y 67.8), end 3540 m
  gate: lip (-1541, 96, -333) -> target (-1764, 74, -339), bearing -92 deg, min clearance 1.0 m at 99%, max height over ground/sea 97 m
greece-akropolis (circuit, width 13, barrier stone): length 2239 m (race 2239 m), ideal time 58.5 s on the speed profile
  min radius 19.5 m (centreline, at 964 m), racing line 20.7 m; road under R60 118 m, under R30 32 m
  grade max +13.0% (at 284 m), max -13.1% (at 964 m); climb 59 m, descent 59 m; y 9.1..56.9
  half width 6.5..9.4 m; profile speed 53..293 km/h; bridge 112 m
  closest other stretch of road: 48.6 m between corridors (at 1220 / 1300 m, height gap 1.7 m), overlapping sample pairs 0
  gate 0: span 225 m, apex 5.0 m, lip at 946 m, lands at 1282 m, drop 21.9 m
  fill max 13.4 m at 1004 m (220, -65); cut max 5.7 m at 370 m (-243, 124); over water 0 m
  start 0 m (40, 268, y 22.7), finish 0 m (40, 268, y 22.7), end 2237 m
  gate: lip (189, 58, -16) -> target (414, 36, -11), bearing 89 deg, min clearance 0.6 m at 2%, max height over ground/sea 19 m
```

**Current routes, same script, for comparison:**

```text
corniche (sprint, width 13.5, barrier guardrail): length 3546 m (race 3480 m), ideal time 106.4 s on the speed profile
  min radius 13.5 m (centreline, at 2096 m), racing line 6.7 m; road under R60 352 m, under R30 114 m
  grade max +6.7% (at 804 m), max -13.0% (at 2402 m); climb 35 m, descent 66 m; y 34.5..81.1
  half width 6.8..9.7 m; profile speed 30..260 km/h; bridge 0 m
  closest other stretch of road: 38.6 m between corridors (at 2056 / 2136 m, height gap 1.4 m), overlapping sample pairs 0
  gate 0: span 194 m, apex 7.7 m, lip at 696 m, lands at 1064 m, drop -2.0 m
  gate 1: span 188 m, apex 7.7 m, lip at 2216 m, lands at 2572 m, drop 4.8 m
gull (circuit, width 14, barrier stone): length 2244 m (race 2244 m), ideal time 63.7 s on the speed profile
  min radius 15.8 m (centreline, at 334 m), racing line 10.3 m; road under R60 200 m, under R30 50 m
  grade max +11.9% (at 1669 m), max -13.0% (at 1993 m); climb 48 m, descent 48 m; y 15.9..41.0
  half width 7.0..10.0 m; profile speed 37..234 km/h; bridge 0 m
  closest other stretch of road: 42.6 m between corridors (at 568 / 648 m, height gap 0.5 m), overlapping sample pairs 0
  gate 0: span 198 m, apex 6.8 m, lip at 318 m, lands at 632 m, drop 2.6 m
porto (circuit, width 13, barrier stone): length 1168 m (race 1168 m), ideal time 37.7 s on the speed profile
  min radius 12.3 m (centreline, at 792 m), racing line 10.7 m; road under R60 112 m, under R30 42 m
  grade max +5.1% (at 958 m), max -2.6% (at 1060 m); climb 5 m, descent 5 m; y 3.2..7.3
  half width 6.6..9.4 m; profile speed 38..212 km/h; bridge 170 m
  closest other stretch of road: 50.8 m between corridors (at 772 / 852 m, height gap 0.8 m), overlapping sample pairs 0
  gate 0: span 167 m, apex 5.4 m, lip at 618 m, lands at 818 m, drop 0.3 m
greywater (sprint, width 12.5, barrier wood): length 3690 m (race 3624 m), ideal time 94.2 s on the speed profile
  min radius 18.8 m (centreline, at 2624 m), racing line 15.9 m; road under R60 294 m, under R30 138 m
  grade max +12.0% (at 1278 m), max -12.2% (at 748 m); climb 123 m, descent 137 m; y 90.4..173.3
  half width 6.3..9.2 m; profile speed 46..329 km/h; bridge 0 m
  closest other stretch of road: 30.1 m between corridors (at 2932 / 3012 m, height gap 8.5 m), overlapping sample pairs 0
  gate 0: span 224 m, apex 5.0 m, lip at 1516 m, lands at 1942 m, drop -2.3 m
halvard (sprint, width 13, barrier wood): length 2604 m (race 2538 m), ideal time 95.0 s on the speed profile
  min radius 22.5 m (centreline, at 2342 m), racing line 15.9 m; road under R60 736 m, under R30 210 m
  grade max +12.3% (at 1972 m), max -12.6% (at 512 m); climb 199 m, descent 32 m; y 241.8..417.4
  half width 6.5..9.5 m; profile speed 46..214 km/h; bridge 0 m
  closest other stretch of road: 27.7 m between corridors (at 2324 / 2404 m, height gap 8.6 m), overlapping sample pairs 0
  gate 0: span 149 m, apex 9.0 m, lip at 1982 m, lands at 2234 m, drop -21.5 m
```

**Comparison.**

| | Helios Run | Akropolis Ring | Current range |
|---|---|---|---|
| race length | 3214 m | 2239 m | sprints 2538-3624, circuits 1168-2244 |
| min radius (centreline / line) | 15.9 / 10.4 m | 19.5 / 20.7 m | 12.3-22.5 / 6.7-15.9 m |
| max grade up / down | +13.4 / -13.0% | +13.0 / -13.1% | +12.3 / -13.0% |
| closest other road | 27.6 m (Skala legs, 2.9 m height gap) | 48.6 m | 27.7-50.8 m |
| overlapping (self-intersecting) pairs | 0 | 0 | 0 |
| gate span / apex / drop | 224 / 8.6 / 22.0 m | 225 / 5.0 / 21.9 m | 149-224 / 5.0-9.0 / -21.5..4.8 m |
| bridge | 0 m | 112 m (designed viaduct) | 0-170 m |
| max cut / fill vs natural ground | 4.3 / 4.3 m | 5.7 / 13.4 m (viaduct) | |
| ideal time on the speed profile | 90.6 s | 58.5 s | corniche 106.4, greywater 94.2, gull 63.7 |

**Driven by the game's AI** (`tools/sim-gr.ts`: the repo's `Vehicle` + `AIDriver`, skill 1, no
glide taken because the AI had no wing charge): Helios Run 89.1 s in the Albatross (A class, top
231 km/h, 2 light wall touches, no respawn), 102.4 s in the Puffin starter (no contact). Akropolis
Ring about 58.5 s a lap in the Albatross (117.0 s for two laps, two 3-4 m/s touches in the
Propylaia bends at s 652), about 67.5 s in the Puffin (135.0 s for two, no contact). Same AI on current routes for calibration: corniche 101.9
s, greywater 92.7 s, gull 123.6 s for two laps. The Albatross reaches the Quay Steps at 14.9 s, the
old port at 20.4 s, hairpin 1 at 27.7 s, the top of the Skala at 47.8 s, the Balcony at 60.7 s and
the Icarus kicker at 69.1 s. A glide saves about 10 s (the detour takes the AI 15 s).

---

## 3. Terrain and water

**Shape.** Helionisos is a C-shaped island 3.2 km across round a caldera bay 1.7 km long and
0.5-0.6 km wide that opens west to the open sea.

- **North arm**: caldera cliffs 96-112 m high, W (cliff width) 28-46 m, so they are sheer. The rim
  is highest (112 m) above Asprochori and falls to 74 m at the cove and 56 m at the cape. Behind the
  rim the plateau falls gently north (3.5% plus a quadratic) to an outer coast of lower cliffs.
- **Icarus Cove**: an 85 m wide, 165 m deep slot in the north cliffs (x -1608..-1692 at z -325, head
  at z -394), sea floor about -10 m.
- **The Skala**: at the bay's north-east corner the caldera wall is an even 25% slope instead of a
  cliff (from the old port at 4 m to 86 m about 330 m inland), with two flat stone benches for the
  hairpins.
- **Kato Poli and the Akropolis** at the bay's head: low ground rising 3.5% eastwards (8 m at the
  quay to 40 m at x 600). The Rock is a superellipse mesa 340 x 172 m, summit 53-57 m, sheer 25-30 m
  north and south faces, long east and west shoulders; the Parthenon's terrace is levelled at 57.5 m;
  the Propylaia ramp climbs the west shoulder at 10%; the theatre is a cone of seats cut into the
  south talus (orchestra at 19 m, seats rising north at 0.43 per metre to 40 m).
- **South arm**: a low ridge of olive terraces (24-38 m) with a gentle inner shore (W 100-120).
- **The olive valley** runs north-north-east from the beach at the bay head into the hills east of
  the plateau (floor 3 -> 64 m).
- **Islands** on the horizon: Kameni (burnt islet in the bay mouth, r 170, 42 m), and four far
  islands 2.7-5.3 km out (up to 230 m high) so no sightline ends in empty sea.

**Water.** One sea plane at y = 0 (the game's existing 9 km plane). Sea floor: -3 m at the
waterline falling at 22% to -43 m, so the caldera reads deep blue and the beaches and slot turquoise.
No lakes or rivers above sea level. The road is never below y 3 (`minY: 3`).

**Bridges and tunnels.**

| Structure | Route, s | Span / length | Height | Notes |
|---|---|---|---|---|
| Lion Arches viaduct | Akropolis Ring, s 978-1088 | 110 m, 6 arches of about 17 m | up to 13.4 m over the ground at (220, -65) | stone, descending 13% off the Rock's north-east corner; the game's bridge rule (fill > 7 m) already makes it a bridge |
| Propylaia gateway | Akropolis Ring, s 672 | 14 m deep passage | 11 m clear, 15 m wide | the circuit drives through the Propylaia's central passage onto the Rock |
| Kamara vault | Helios Run, s 2210-2234 | 24 m long | 7.5 m clear, 16 m wide | a whitewashed house bridging the road in Asprochori (Low: a plain arch) |
| Icarus Cove | Helios Run, s 2664 -> 3052 | 224 m glide | up to 97 m over the sea | the wing gate; no structure |

No other bridges or tunnels: the Helios Run has no sample more than 4.3 m off the natural ground.

### 3.1 Height function (`greece-region.ts`)

```ts
// Helionisos ("Sun Island"): the Greece city's terrain. A drowned volcano: a C-shaped island rings
// a caldera bay that opens to the west, towards the sunset. The Akropolis rock and its town stand at
// the head of the bay (east), sheer caldera cliffs with a white village on top run along its north
// side, and a cliff-top temple stands on the cape at the west end of those cliffs.
//
// +x east, +z south, y up, sea level y = 0. Pure TS (no three.js), so world checks run in Node.
// Cost: one naturalHeight() is a spatial-hash lookup of ~20 coast segments plus 6 noise calls.

import { Simplex } from 'src/core/rng';
import { clamp, lerp, smoothstep } from 'src/core/math';

const noise = new Simplex(20261208);
const noise2 = new Simplex(4242);

export const SEA_LEVEL = 0;

// ---------------------------------------------------------------------------------------------
// The coast: one closed outline round the whole island, the caldera's shore included (the bay is the
// sea inside the C). Each control point carries the cliff width W there: metres from the waterline
// to where the land reaches its full inland height. Small W = sheer cliff (the caldera), large W =
// a gentle shore (the town quay, the outer beaches).
// ---------------------------------------------------------------------------------------------

/** [x, z, W] */
export type CoastPt = [number, number, number];

export const COAST: CoastPt[] = [
  // the cape (west tip of the north arm), then east along the caldera's north cliffs
  [-2105, -238, 70], [-2070, -192, 46], [-1990, -168, 40], [-1880, -186, 40], [-1790, -206, 40],
  // Icarus Cove: a narrow slot in the cliffs that the rim road goes round (the wing gate flies across it)
  [-1735, -230, 34], [-1708, -275, 30], [-1692, -325, 28], [-1686, -370, 28], [-1665, -394, 28],
  [-1635, -394, 28], [-1614, -370, 28], [-1608, -325, 28], [-1592, -275, 30], [-1565, -230, 34],
  [-1440, -238, 42], [-1290, -262, 44], [-1130, -276, 44], [-980, -274, 44], [-840, -258, 46],
  [-720, -236, 52], [-610, -205, 70],
  // the head of the bay: Kato Poli's beach and quay (low, gentle shore)
  [-505, -165, 110], [-420, -118, 120], [-356, -52, 90], [-336, 30, 70], [-344, 118, 70],
  [-372, 196, 80], [-430, 262, 90],
  // the south arm's inner shore: low hills, olive slopes
  [-560, 306, 110], [-760, 336, 120], [-980, 352, 120], [-1200, 366, 120], [-1400, 384, 110],
  [-1560, 410, 100], [-1660, 446, 90], [-1700, 500, 80], [-1670, 556, 100],
  // the outer south coast
  [-1500, 612, 140], [-1220, 664, 160], [-920, 702, 160], [-600, 740, 170], [-280, 756, 170],
  [40, 744, 170], [330, 690, 170],
  // the east coast
  [600, 560, 170], [830, 330, 170], [930, 30, 170], [900, -330, 170], [720, -690, 170],
  // the north coast
  [420, -1000, 170], [40, -1230, 170], [-460, -1380, 160], [-980, -1430, 150], [-1480, -1350, 140],
  [-1890, -1120, 120],
  // the outer west coast of the north arm: cliffs, but lower than the caldera's
  [-2190, -820, 90], [-2290, -540, 80], [-2270, -360, 70],
];

interface Seg { ax: number; az: number; bx: number; bz: number; wa: number; wb: number }

const SEG_STEP = 10; // m between dense coast samples
const CELL = 60; // spatial hash cell (m)
const REACH = 420; // distances beyond this are clamped (every profile has saturated by then)

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** The coast as a dense closed polyline (Catmull-Rom through the control points). */
export const COAST_DENSE: [number, number, number][] = (() => {
  const out: [number, number, number][] = [];
  const m = COAST.length;
  for (let i = 0; i < m; i++) {
    const p0 = COAST[(i - 1 + m) % m], p1 = COAST[i], p2 = COAST[(i + 1) % m], p3 = COAST[(i + 2) % m];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / SEG_STEP));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push([catmull(p0[0], p1[0], p2[0], p3[0], t), catmull(p0[1], p1[1], p2[1], p3[1], t), lerp(p1[2], p2[2], t)]);
    }
  }
  return out;
})();

const SEGS: Seg[] = COAST_DENSE.map((p, i) => {
  const q = COAST_DENSE[(i + 1) % COAST_DENSE.length];
  return { ax: p[0], az: p[1], bx: q[0], bz: q[1], wa: p[2], wb: q[2] };
});

const HASH = new Map<number, number[]>();
const key = (gx: number, gz: number) => gx * 73856093 ^ gz * 19349663;
for (let s = 0; s < SEGS.length; s++) {
  const g = SEGS[s];
  const x0 = Math.floor((Math.min(g.ax, g.bx) - REACH) / CELL), x1 = Math.floor((Math.max(g.ax, g.bx) + REACH) / CELL);
  const z0 = Math.floor((Math.min(g.az, g.bz) - REACH) / CELL), z1 = Math.floor((Math.max(g.az, g.bz) + REACH) / CELL);
  for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
    const k = key(gx, gz);
    let a = HASH.get(k);
    if (!a) HASH.set(k, (a = []));
    a.push(s);
  }
}

/** Even-odd inside test against the dense outline, for points farther than REACH from the coast. */
function insideIsland(x: number, z: number) {
  let inside = false;
  for (const g of SEGS) {
    if ((g.az > z) !== (g.bz > z) && x < g.ax + ((z - g.az) * (g.bx - g.ax)) / (g.bz - g.az)) inside = !inside;
  }
  return inside;
}
const FAR_CELL = 40;
const farInside = new Map<number, boolean>();

const coastOut = { d: 0, w: 100 };
/** Signed distance to the coast (m, + on land, clamped to +-REACH) and the cliff width there. */
export function coast(x: number, z: number) {
  const list = HASH.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
  let best = Infinity, bw = 100, bs = 0;
  if (list) {
    for (const s of list) {
      const g = SEGS[s];
      const dx = g.bx - g.ax, dz = g.bz - g.az;
      const l2 = dx * dx + dz * dz;
      const t = l2 > 0 ? clamp(((x - g.ax) * dx + (z - g.az) * dz) / l2, 0, 1) : 0;
      const px = g.ax + dx * t, pz = g.az + dz * t;
      const d = Math.hypot(x - px, z - pz);
      if (d < best) {
        best = d; bw = lerp(g.wa, g.wb, t);
        bs = dx * (z - g.az) - dz * (x - g.ax); // side of the segment the point lies on
      }
    }
  }
  if (best <= REACH) {
    coastOut.d = (bs < 0 ? 1 : -1) * best * ORIENT;
    coastOut.w = bw;
    return coastOut;
  }
  const k = key(Math.floor(x / FAR_CELL), Math.floor(z / FAR_CELL));
  let ins = farInside.get(k);
  if (ins === undefined) farInside.set(k, (ins = insideIsland((Math.floor(x / FAR_CELL) + 0.5) * FAR_CELL, (Math.floor(z / FAR_CELL) + 0.5) * FAR_CELL)));
  coastOut.d = ins ? REACH : -REACH;
  coastOut.w = 160;
  return coastOut;
}
// which side of the outline is land depends on its winding: fix the sign once from a known land point
let ORIENT = 1;
{
  const probe = coast(-1150, -700); // on the north plateau, well inland
  if (probe.d < 0) ORIENT = -1;
}

// ---------------------------------------------------------------------------------------------
// The interior: how high the land is away from the shore (before the landmarks are cut in)
// ---------------------------------------------------------------------------------------------

/** Height of the caldera rim along the north cliffs, by x: low at the bay head, highest above the
 *  white village, falling to the cape. */
export function rimHeight(x: number) {
  let h = 98;
  h = lerp(h, 112, smoothstep(-800, -1150, x));
  h = lerp(h, 100, smoothstep(-1250, -1450, x));
  h = lerp(h, 74, smoothstep(-1450, -1800, x));
  h = lerp(h, 56, smoothstep(-1850, -2100, x));
  return h;
}

/** The east edge of the north plateau (the slope the Skala zigzag climbs): x of the edge at z. */
export const plateauEdgeX = (z: number) => -560 - 0.12 * (z + 220);

/** The olive valley's floor: a gentle trough from the bay head's beach north-east into the hills. */
export const VALLEY: [number, number, number][] = [
  // x, z, floor height
  [-400, -130, 3], [-330, -330, 14], [-270, -520, 30], [-230, -700, 46], [-210, -900, 58], [-200, -1120, 64],
];

function valleyFloor(x: number, z: number) {
  let best = Infinity, fy = 0;
  for (let i = 1; i < VALLEY.length; i++) {
    const [ax, az, ay] = VALLEY[i - 1], [bx, bz, by] = VALLEY[i];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; fy = lerp(ay, by, t); }
  }
  return { d: best, y: fy };
}

/** Land height before the coast profile, the landmarks and the noise. */
export function interior(x: number, z: number) {
  // north plateau: the caldera rim, falling gently northwards to the outer coast
  const north = rimHeight(x) - 0.035 * Math.max(0, -330 - z) - 0.00002 * Math.max(0, -330 - z) ** 2;
  // hills east of the olive valley
  const east = 24 + 45 * smoothstep(-200, -800, z) + 0.02 * Math.max(0, x);
  // the plateau ends in a steep slope down to the valley (the Skala zigzag climbs it)
  const pe = plateauEdgeX(z);
  let h = lerp(east, north, smoothstep(pe + 110, pe - 10, x));
  // the town round the bay head and the Akropolis: low ground rising gently eastwards
  const town = 8 + 0.035 * Math.max(0, x + 340);
  h = lerp(h, town, smoothstep(-560, -380, x) * smoothstep(-320, -130, z) * smoothstep(680, 480, z));
  // the south arm: a low ridge of olive terraces
  const south = 24 + 14 * Math.exp(-(((z - 560) / 140) ** 2)) - 6 * smoothstep(-900, -1650, x);
  h = lerp(h, south, smoothstep(200, 380, z) * smoothstep(-380, -560, x));
  // the olive valley: a trough with terraced sides, cut into everything above
  const v = valleyFloor(x, z);
  const side = v.y + 0.0011 * v.d * v.d + 0.05 * v.d;
  h = Math.min(h, lerp(side, h, smoothstep(170, 300, v.d)));
  return h;
}

/** The Skala: the caldera wall at the bay's north-east corner is an even slope here (not a cliff),
 *  so the zigzag road can climb it from the old port to the plateau. Height rises with distance
 *  inland from the shore; benches flatten the two hairpins. */
export const SKALA = { east: -440, west: -790, fade: 55, base: 4, rise: 0.25, top: 86, topFade: 80 };
export const SKALA_BENCHES: { x: number; z: number; r: number; y: number }[] = [
  { x: -733, z: -362, r: 30, y: 34 }, // hairpin 1
  { x: -481, z: -400, r: 30, y: 59 }, // hairpin 2
];
function skalaRamp(x: number, z: number, h: number, d: number) {
  const k = smoothstep(SKALA.east + SKALA.fade, SKALA.east, x) * smoothstep(SKALA.west - SKALA.fade, SKALA.west, x);
  if (k <= 0 || d <= 0) return h;
  const full = (SKALA.top - SKALA.base) / SKALA.rise; // inland distance where the ramp meets the plateau
  let r = SKALA.base + SKALA.rise * Math.min(d, full) + 1.2 * noise2.fbm(x * 0.03, z * 0.03, 2);
  for (const b of SKALA_BENCHES) {
    const q = Math.hypot(x - b.x, z - b.z);
    if (q < b.r + 30) r = lerp(r, b.y, smoothstep(b.r + 30, b.r, q));
  }
  return lerp(h, lerp(r, h, smoothstep(full - 10, full + SKALA.topFade, d)), k);
}

// ---------------------------------------------------------------------------------------------
// Landmarks cut into the ground
// ---------------------------------------------------------------------------------------------

/** The Akropolis: a limestone mesa, sheer on its north and south faces, with long shoulders east
 *  (the climb onto it) and west (the descent from the Propylaia). */
export const ROCK = { x: 40, z: 40, a: 170, b: 86, top: 57, rot: -0.06 };

function rockDist(x: number, z: number) {
  const c = Math.cos(ROCK.rot), s = Math.sin(ROCK.rot);
  const dx = x - ROCK.x, dz = z - ROCK.z;
  // the outline wanders a little, so the rock never reads as a stadium
  const wob = 1 + 0.05 * noise2.noise(x * 0.012, z * 0.012) + 0.025 * noise2.noise(x * 0.04, z * 0.04);
  const u = (dx * c - dz * s) / ROCK.a / wob, v = (dx * s + dz * c) / ROCK.b / wob;
  const r = Math.pow(Math.pow(Math.abs(u), 4) + Math.pow(Math.abs(v), 4), 0.25); // superellipse
  return { r, u, v };
}

export function rockHeight(x: number, z: number, ground: number) {
  const q = rockDist(x, z);
  const ends = smoothstep(0.55, 0.95, Math.abs(q.u)); // the east and west shoulders
  const cliffW = lerp(15, 70, ends), talusW = lerp(55, 150, ends);
  const d = Math.max(0, (q.r - 1) * lerp(ROCK.b, ROCK.a, ends));
  const top = ROCK.top - 4 * smoothstep(0.3, -1, q.u) + 1.5 * noise2.fbm(x * 0.01, z * 0.01, 2);
  if (d <= 0) return Math.max(ground, top);
  const foot = lerp(0.42, 0.62, ends) * top; // where the cliff meets its talus
  const h = d < cliffW
    ? lerp(top, foot, Math.pow(smoothstep(0, cliffW, d), lerp(0.55, 1, ends)))
    : lerp(foot, ground, smoothstep(cliffW, cliffW + talusW, d));
  return Math.max(ground, h);
}

/** The Propylaia ramp: the ancient way up the Akropolis' west shoulder, an even 10% slope along the
 *  circuit's climb (the ground within halfW of the line is set to the ramp, blending out over blend). */
export const PROPYLAIA_RAMP = {
  pts: [[-246, 60], [-240, 0], [-214, -38], [-170, -48], [-110, -38], [-50, -27]] as [number, number][],
  y0: 27, y1: 53, halfW: 16, blend: 34,
};
function rampCut(x: number, z: number, h: number) {
  const r = PROPYLAIA_RAMP;
  let best = Infinity, sAt = 0, acc = 0, total = 0;
  for (let i = 1; i < r.pts.length; i++) total += Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]);
  for (let i = 1; i < r.pts.length; i++) {
    const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i];
    const dx = bx - ax, dz = bz - az, l = Math.hypot(dx, dz);
    const t = clamp(((x - ax) * dx + (z - az) * dz) / (l * l), 0, 1);
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; sAt = acc + t * l; }
    acc += l;
  }
  if (best > r.halfW + r.blend) return h;
  const y = lerp(r.y0, r.y1, sAt / total);
  return lerp(h, y, smoothstep(r.halfW + r.blend, r.halfW, best));
}

/** Flat platforms: the Parthenon's and the cape temple's. */
export const PLATFORMS: { x: number; z: number; r: number; y: number; blend: number }[] = [
  { x: 62, z: 44, r: 48, y: 57.5, blend: 24 }, // the Parthenon's terrace
  { x: -1960, z: -258, r: 30, y: 66, blend: 30 }, // the Temple of Helios on the cape
];

/** The ancient theatre: a cone of seats cut into the Akropolis' south slope, the audience facing
 *  south over the start straight and the agora. */
export const THEATRE = { x: 18, z: 206, orchR: 12, caveaR: 62, y: 19, rake: 0.43, spread: 2.2 };

function theatreCut(x: number, z: number, h: number) {
  const t = THEATRE;
  const dx = x - t.x, dz = z - t.z;
  const r = Math.hypot(dx, dz);
  if (r > t.caveaR + 25) return h;
  // the seats rise northwards (towards -z), within +-spread/2 of north
  const off = Math.abs(Math.atan2(dx, -dz));
  const inSector = smoothstep(t.spread / 2 + 0.3, t.spread / 2, off);
  const seat = t.y + Math.max(0, r - t.orchR) * t.rake;
  const k = Math.max(inSector * smoothstep(t.caveaR + 22, t.caveaR, r), smoothstep(t.orchR + 14, t.orchR, r));
  return lerp(h, r <= t.orchR ? t.y : inSector > 0.5 ? seat : t.y, k);
}

// ---------------------------------------------------------------------------------------------
// Natural height
// ---------------------------------------------------------------------------------------------

/** The far islands on the horizon and the burnt islet in the bay's mouth: [x, z, radius, height] */
export const ISLETS: [number, number, number, number][] = [
  [-2560, 300, 170, 46], // Kaméni, the burnt islet in the mouth of the bay
  [-4700, -900, 900, 190], // a long island to the west, under the sunset
  [-3600, 2600, 700, 140], // south-west
  [800, 3300, 900, 230], // south-east
  [-5200, 1200, 420, 70],
];

export function naturalHeight(x: number, z: number): number {
  const c = coast(x, z);
  let h: number;
  if (c.d < 0) {
    h = -3 + Math.max(c.d * 0.22, -40);
    for (const [ix, iz, ir, ih] of ISLETS) {
      const d = Math.hypot(x - ix, z - iz) / ir;
      if (d < 1.4) h = Math.max(h, ih * Math.pow(Math.max(0, 1 - d), 1.6) * (1 + 0.25 * noise.fbm(x * 0.004, z * 0.004, 3)) - 4);
    }
    return h;
  }
  const t = clamp(c.d / c.w, 0, 1);
  const cliff = 1 - Math.pow(1 - t, 2.4);
  const inner = interior(x, z);
  h = lerp(-3, inner, cliff);
  // rolling ground inland, never on the cliff faces
  const inland = smoothstep(c.w * 0.8, c.w + 90, c.d);
  h += inland * (6 * noise.fbm(x * 0.0021, z * 0.0021, 3) + 1.2 * noise2.fbm(x * 0.02, z * 0.02, 2));
  h = skalaRamp(x, z, h, c.d);
  h = rockHeight(x, z, h);
  h = rampCut(x, z, h);
  h = theatreCut(x, z, h);
  for (const p of PLATFORMS) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + p.blend) h = lerp(h, p.y, smoothstep(p.r + p.blend, p.r, d));
  }
  return h;
}

export type Biome = 'town' | 'caldera' | 'olive' | 'scrub' | 'beach' | 'rock';

/** What kind of land this is: drives ground colours and what grows. */
export function biomeAt(x: number, z: number): Biome {
  const c = coast(x, z);
  if (c.d < 14 && c.w > 60) return 'beach';
  if (rockDist(x, z).r < 1.05) return 'rock';
  if (x > -420 && z > -200 && z < 420 && x < 420) return 'town';
  if (c.d < c.w + 10 && c.w < 60) return 'caldera';
  if (noise2.noise(x * 0.004, z * 0.004) > 0.15) return 'scrub';
  return 'olive';
}
```

Evaluation cost: one spatial-hash lookup of about 20 coast segments, six noise calls, plus the Rock,
the Skala ramp and the Propylaia ramp only near them. Dumping a 1000 x 375 grid takes about 1.7 s in
Node, comparable to the current region.

### 3.2 As the framework's `Land` (sketch for `src/cities/greece/land.ts`)

```ts
import type { Land } from '../types';
import { Simplex } from '../../core/rng';
import { naturalHeight, biomeAt } from './region'; // section 3.1

const n = new Simplex(31337);
const TREES: Record<string, number> = { town: 0.12, caldera: 0, olive: 0.6, scrub: 0.3, beach: 0.04, rock: 0.15 };
/** chunks that need the fine mesh: the Rock with the Propylaia ramp and the theatre, the Skala and
 *  its benches, Icarus Cove, the temple platform */
const FINE: [x0: number, z0: number, x1: number, z1: number][] = [
  [-290, -80, 370, 280], [-800, -600, -430, -180], [-1760, -480, -1540, -220], [-2020, -320, -1900, -195],
];
export const greeceLand: Land = {
  height: naturalHeight,
  biome: biomeAt,
  trees: (x, z) => TREES[biomeAt(x, z)] ?? 0,
  noise: (x, z, f = 1) => n.noise(x * f, z * f),
  seaLevel: 0, // the one sea plane; no lakes or rivers above it
  waters: [],
  waterAt: () => null,
  fine: (x0, z0, x1, z1) => FINE.some(([a, b, c, d]) => x0 < c && x1 > a && z0 < d && z1 > b),
  // the caldera faces in bands: rust-brown lava, grey ash, dark lava, cream pumice (steep ground only)
  paint(x, z, h, ny, out) {
    if (ny > 0.6 || h < 2) return false;
    const band = (h + 6 * n.noise(x * 0.01, z * 0.01) + 30) % 30;
    const c = band < 12 ? [0.42, 0.24, 0.18] : band < 18 ? [0.45, 0.44, 0.42] : band < 24 ? [0.33, 0.19, 0.15] : [0.78, 0.72, 0.6];
    out.r = c[0]; out.g = c[1]; out.b = c[2];
    return true;
  },
};
```

---

## 4. Placement map

Maps rendered from the real height function and the real `Track` (hillshade, 10 m contours, routes,
walls, gates, start and finish rings, labels):
`docs/cities/greece/greece-map.png` (whole play area),
`docs/cities/greece/helios-map.png` and
`docs/cities/greece/akropolis-map.png`.

### 4.1 Landmarks

| Landmark | Centre (x, y, z) | Size | Relation to the road |
|---|---|---|---|
| **Parthenon** (ruined Doric temple, 8 x 17 columns, no roof, 6 south columns fallen as drums) | (62, 57.5, 44) on a levelled terrace r 48 | 64 x 28 m, columns 1.8 m thick x 10 m, entablature to 14 m; long axis east-west | circuit: 45 m right of the Sacred Way's edge (s 820); sprint grid: 224 m north and 35 m above |
| **Propylaia** (gateway, 6 Doric columns each side of the passage, side wings) | (-85, 50, -32) | 30 x 14 m, 14 m high | circuit drives through it (s 672) |
| **Maiden porch temple** (small Ionic temple, porch of 6 maiden statues) | (-10, 55, 70) | 24 x 14 m, 9 m high | 90 m right of the Sacred Way; seen from the grid above the theatre |
| **The Rock** | (40, 53-57, 40) | 340 x 172 m summit, rot -0.06 | circuit on its north edge; sprint grid 230 m south |
| **Theatre** | orchestra (18, 19, 206) | cavea r 62 over 126° facing south, 22 rows, top row 40 m; stage building 48 x 7 x 9 m at z 222-229 | 39 m north of the Theatre Straight's centre line; the start crowd sits in its lower rows |
| **Stoa** (two-storey colonnade) | (-50, 16, 299) | 140 x 18 m, 11 m high, long axis east-west; three stepped sections whose floors follow the street down from 20 m (east end) to 12.5 m (west end) | south side of the Theatre Straight, 22 m from its centre line (x -120..20) |
| **Agora dig** (fenced excavation, column drums, plank walkways) | (300, 31, 300) | 60 x 40 m pit, floor at 28 m | south of the straight; its trench crosses the road under the Dig Ramp (s 1968-1982) |
| **Lykeion garden** (old gymnasium: olives, 2 rows of cypresses, a ruined palaestra) | (505, 39, 135) | an oval 150 x 190 m | inside the Lykeion sweep, at least 24 m clear of the corridor |
| **Kato Poli** (flat-roofed white houses, blue doors, 2-3 storeys) | x -340..420, z -200..420 (the `town` biome) | about 350 houses, 6-14 m | from 12 m off the road edge; none on the Rock; 2 storeys at most (8 m) within 20 m of a ramp flight and under the Lion Leap (section 4.2) |
| **Fishing quay** | x -340..-300, z -60..200 | 12 fishing boats moored | left of the sprint's waterfront |
| **Old port** (Skala's foot: quay, 6 boats, taverna tables) | (-560, 4, -190) | 80 m quay | left of the danger stretch s 700-880 |
| **Skala chapels** (white, blue dome) | (-785, 33, -362) and (-445, 60, -410) | 8 x 6 m, dome 5 m | outside each hairpin on its bench, 28 m and 15 m clear of the corridor |
| **Windmill row on Mill Ridge** (round white towers, conical roofs, 8 canvas sails facing the bay) | (-805,-540), (-778,-540), (-751,-540), (-724,-540), (-697,-540); ground 76.5-79 | towers 6 m wide x 10 m, sails 7 m | 20-36 m left of the road's edge (s 1712-1858) on the rim edge, 5-10 m below the road: from the bay their sails top the skyline |
| **Asprochori** (cubic white houses, blue domes, cave houses down the cliff face) | x -1000..-1460, z -270..-440; y 60-112 | about 220 houses (4 sizes, 3-8 m), 3 blue-domed churches, 1 bell tower | both sides of the road; on the caldera side a strip 15-35 m deep and houses stepping down the cliff face |
| **Church of the Balcony** (blue dome 10 m, bell tower) | dome (-1180, 111, -312), tower (-1240, 111, -306) | church 16 x 12 m, tower 4 x 4 m x 14 m | on the Balcony's terrace at the cliff edge, 24-25 m left of the centre line (14-15 m clear of the corridor) |
| **Kamara vault** | (-1101, 110, -348) | 24 x 16 m, clear 7.5 m | over the road (s 2222) |
| **Cove chapel** | (-1650, 80, -438) | 7 x 5 m | on the cliff top at the head of Icarus Cove, between the slot and the road (25 m) |
| **Temple of Helios** (ruined Doric temple, 6 x 13 columns, 16 still standing, on 3 marble steps) | (-1960, 66, -258) on a levelled cape platform r 30 | 32 x 14 m, columns 9 m | 78 m left of the finish line; 420 m ahead of the Icarus lip, bearing -80 |
| **Cape lighthouse** (existing `lighthouse` prop, white) | (-2110, 51, -295) | 14 m | on the cape's tip, 50 m left of the run-off's bend; from the Icarus lip it stands 5° right of the temple |
| **Kameni** (black-and-rust lava islet) | (-2560, 0..42, 300) | r 170 | in the bay mouth; seen from the grid, the Skala and the rim |
| **Far islands** | (-4700,-900) r 900 h 190; (-3600, 2600) r 700 h 140; (800, 3300) r 900 h 230; (-5200, 1200) r 420 h 70 | | horizon silhouettes (far terrain chunks) |

### 4.2 Scenery zones (game kinds: olive, cypress, bush, rock; 4 m clear of corridors and glide lines)

| Zone | Where | What |
|---|---|---|
| Town | Kato Poli, Asprochori | houses (instanced), bougainvillea-pink `bush`, potted olives, cypress pairs at doors |
| Cypress avenues | both sides of the Theatre Straight (every 18 m, 6 m off the road edge, x -150..400); round the Temple of Helios (5); the Skala benches (3 each); Asprochori's cemetery (-1380, -400) (12) | `cypress` |
| Olive groves | the south arm's terraces (x -1600..-400, z 330..700), the olive valley, the Lykeion garden, the plateau north of Mill Ridge | `olive`, dense, in terrace rows with dry-stone walls |
| Maquis and rock | the caldera wall round the Skala, the plateau, the cape, the Rock's talus | `bush`, `rock` |
| Bare cliff | caldera faces, cove walls | none (the cliff colour bands carry it) |

**Clearances** (the framework's check-world rules, DESIGN.md 1.9; checked with `tools/place.ts` and
`tools/crowds.ts`):

- **Corridor (4 m) and glide lines (4.6 + 4 m).** Every landmark above clears both. The closest:
  the Church of the Balcony 14.3 m, the hairpin 2 chapel 14.9 m, the bell tower 15.4 m, the cove
  chapel 15.6 m, the nearest windmill 19 m from the corridor; the crowds 18 m or more from a glide line.
- **Structures over the road.** The Propylaia's passage (11 m clear) and the kamara (7.5 m clear)
  are over 6.5 m above the road, stand behind the walls, and no glide or ramp flight passes under them.
- **Under the Lion Leap** (anything inside the band must top out 10 m below the line). The line is
  8-18 m above Kato Poli's ground between 15 % and 85 % of the span (1.3 m just past the lip, 3.3 m
  before the landing). So the town keeps a straight paved street under it, 17 m wide, from the
  Rock's east foot to the landing: awnings under 2 m and low walls only, with 2-storey houses (8 m)
  lining it. The cars fly down the street above the roofs; a car that dives early lands in it.
- **Under the Icarus Leap.** 89-97 m over the water from 30 % to 70 % of the span, 2.5-28 m over the
  rims at its ends: nothing but rim paving inside the band. The cove chapel is 98 m off the line.
- **Ramp flights** (nothing over 10 m within 20 m): the Quay Steps flight (sprint s 572-642) has the
  fishing quay on its left and 2-storey houses on its right; the Stair Jump flight (s 2410-2480) is
  among Asprochori's 3-8 m houses; the Dig Ramp flight (circuit s 1982-2052) passes the dig and
  2-storey houses. The three rings hang over the road at the flights' middles with nothing above them.

### 4.3 Sightlines

- **The Parthenon** is seen from the grid (north, 224 m, 35 m up, lit gold from the west), the
  whole Theatre Straight, the waterfront and the beach (looking back east), leg B of the Skala
  (heading east: the Rock 800 m ahead across the bay head) and every metre of the Akropolis Ring.
- **The Temple of Helios** is seen from the grid (bearing -105, 2.06 km, across the bay, a speck of
  columns on the cape with the low sun 26° to its left), from legs A and C of the Skala (heading
  west-north-west), from the rim road (ahead from s 2100), from the Icarus lip (bearing -80, with
  the sun exactly behind it) and from the finish.
- **Asprochori and the windmills** are seen from the grid, the waterfront and the beach as a white
  line along the top of the caldera wall, with the Skala's zigzag below them.
- **The bay** is on the driver's left from the Agora corner to the finish (2.9 km of the 3.2).

### 4.4 Horizon in every direction (from the bay head)

- **West**: the bay opening to the open sea; Kameni; the long western island under the sunset; the
  cape with its temple and lighthouse to the north-west.
- **North**: the caldera wall, 100-112 m, white village along its top, windmill row; behind it only
  sky (the plateau falls away north).
- **East**: Kato Poli climbing to the Akropolis; behind, the east hills (to 70 m) and sea.
- **South**: across the bay, the olive terraces of the south arm (38 m ridge); from the rim, the
  south-west and south-east islands beyond it.
- From the rim looking south the whole bay, Kato Poli, the Rock and the south arm are in one frame.

### 4.5 Light

Sunset event: `sunYaw -0.10` with the clock at 18:43 puts the sun at bearing -79° (11° south of
west), 5° up: exactly behind the Temple of Helios as seen from the Icarus lip (temple bearing -80°),
11° left of straight ahead at the start, and on the left of the cape straight towards the finish.
If the event's time-of-day sweep advances the clock during the race, choose `sunYaw` so the sun's
bearing is -80° at the moment of the glide (about 70 s in): at 19:03 the same yaw gives -84°, 0.7° up.

### 4.6 Performance and size (Medium: about 190-200 draw calls, 300-500k triangles in view)

| Item | Draw calls | Triangles in view (worst case: grid looking at the Rock) |
|---|---|---|
| terrain (existing near and far chunks) | ~36 (existing) | existing |
| road, walls, kerbs (existing) | ~10 | existing |
| vegetation: olive, cypress, bush, rock, instanced in the existing two bands | 8 | 60-90k |
| houses: 4 variants instanced, one 1024² canvas atlas (whitewash, blue doors and shutters, windows) | 4 (+4 shadow) | 15-20k (about 450 in view, 12-40 triangles each) |
| blue domes, chapels, bell tower: instanced | 2 | 3k |
| landmarks, each one merged mesh with a 512² canvas marble atlas: Parthenon 12k, Propylaia 3k, maiden porch 2k, theatre 8k, stoa 4k, Temple of Helios 6k, viaduct 1.5k, kamara 0.5k, lighthouse (existing) | 9 | 37k |
| windmills: tower + sails instanced (sails turn) | 2 | 8k |
| crowds (existing system) | 1-2 | existing |
| boats (existing `fishing_boat`, 18) | 1 | 4k |
| **city total** | **about 75-80** | **about 130-170k + terrain** |

That leaves the existing budget for cars, effects and UI. Low drops the stoa's upper storey, the dig
site, the maiden porch, the chapels, half the houses and the sail animation, and draws the kamara as
a plain arch. Everything is built from primitives and canvas atlases: no downloaded models or
textures; the two atlases are generated at load, so the city adds only code (tens of kB) to the build.

---

## 5. The first 30 seconds (Helios Run, sunset, Puffin or any car)

- **Grid (0 s).** Chase camera behind the car on the Theatre Straight, heading due west, road
  dipping gently ahead between dark cypresses. Right: the theatre's marble cavea, 40 spectators in
  the lower rows on their feet; above it, 35 m up on its sheer rock, the Parthenon, its west columns
  lit orange. Left: the stoa's colonnade with 12 more spectators. Ahead, past the town's white roofs,
  the bay is a sheet of gold; the sun hangs 11° left of the road, 5° up, beside the black hump of
  Kameni; across the water the 110 m caldera wall runs to the cape, a white line of houses along its
  top, the windmill row, and at its far end the speck of the Temple of Helios where the race ends.
- **0-8 s.** Full throttle down the straight past the theatre to about 140 km/h; the five rivals
  fan out.
- **8-11 s.** The Agora corner: the first drift zone, a wide right-hander onto the waterfront.
- **11-15 s.** The quay: boats and taverna tables on the left, the bay opening beside you.
- **15 s.** The Quay Steps: the road crests and drops to the beach; the kicker throws the car into
  the first free wing flight of the game, 2-3 s through the Fish-market ring, landing on the beach
  road with a boost.
- **17-20 s.** The beach curve: ahead the caldera wall fills the windscreen with the Skala's three
  legs cut across it and leaders already climbing; the old port and its boats on the left (the first
  danger stretch: only bollards between you and the sea).
- **20-28 s.** Leg A of the Skala climbing at 10% with the whole bay, Kato Poli and the Rock opening
  up on the left, then the stone bench of hairpin 1 with its chapel and a cheering group: the
  second drift zone, the first hairpin.

In the first half-minute a judge has seen the theatre and Parthenon, the bay, the village and the
finish temple, a crowd, a drift corner, a ramp flight with a ring, a danger stretch and the first
hairpin of the zigzag.

---

## 6. Suggested events (existing types)

| Event | Route | Time of day | Notes |
|---|---|---|---|
| Helios Run (sunset) | Helios Run | 18:43 sweep to sunset, `sunYaw -0.10` | the headline: Icarus Leap into the sun |
| Akropolis Ring (circuit) | Akropolis Ring, 3 laps | 10:00 | Lion Leap every lap |
| Skala Sprint | Helios Run | 08:30, sun behind you from the east | same road, morning light on the white village |
| Akropolis Drift | Akropolis Ring | 17:00 | four drift zones |
| Time attack | Akropolis Ring, starter car | 12:00 | about 67.5 s a lap in the Puffin |

## 7. Files

All under `docs/cities/greece/`:

- `LAYOUT.md`: this plan.
- `greece-map.png`, `helios-map.png`, `akropolis-map.png`: maps from the real height function and routes.
- `tools/greece-region.ts`: the height function (section 3.1).
- `tools/greece-routes.ts`: both routes with gates, barriers, drift zones, ramps, rings, crowds (section 2.3).
- `tools/check.ts`, `tools/stats-lib.ts`, `tools/current.ts`: route statistics; outputs in
  `tools/greece-routes.txt` and `tools/current-routes.txt`.
- `tools/sim-gr.ts`, `tools/sim-marks.ts`: the game's AI driver on the Greece routes (runs in
  `tools/sim-helios-alb.txt`, `tools/sim-akro-alb.txt` and `tools/sim-akro-puf.txt`).
- `tools/place.ts` (ground and road-gap grid, `gap()`), `tools/crowds.ts` (crowd spots against the
  glide lines): placement checks.
- `tools/track-gr.ts`: copy of the game's `track.ts` with only the height import changed.
- `tools/dump.ts`, `tools/render.py`, `tools/probe.ts`, `tools/spots.ts`: map and probe helpers
  (run with `node_modules/.bin/tsx` from `tools/`).
