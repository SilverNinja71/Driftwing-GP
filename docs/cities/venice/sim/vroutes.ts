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
