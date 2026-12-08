// Venice's two routes (CITY.md §4), ported from the design's sim/vroutes.ts. Laguna d'Oro is the
// circuit: the Molo and the Riva, the Fondamenta dei Greci, San Lorenzo, the Piazza into the sunset
// under the Arco della Sera, the Ponte Grande, Campo dei Remi, the Zattere and the Volo della
// Dogana. Ponte Lungo is the sprint: the mainland, La Passerella, the causeway, the Porta di Terra,
// the Riva del Vin, Campo San Polo and the Ponte delle Sfide, the Zattere and the Volo to the Molo.
// Pure TS (no three.js).

import type { LampZone, RouteDef, RoutePoint, SetPiece, WingGateDef } from '../../world/track';
import { land } from './land';
import { BRIDGE_ABOVE, DETOUR, HUMPS, MOLO_Z, ROUTE_MIN_Y, ZATTERE_Z } from './places';
import { quayEdges, type QuayEdge } from './region';
import { D, F } from './sky';

const P = (x: number, z: number, y?: number): RoutePoint => (y === undefined ? { x, z } : { x, z, y });
/** points on an arc round (cx, cz), angles from +x towards +z (south) */
function arc(cx: number, cz: number, r: number, a0: number, a1: number, steps: number): RoutePoint[] {
  const out: RoutePoint[] = [];
  for (let k = 0; k <= steps; k++) { const a = a0 + ((a1 - a0) * k) / steps; out.push(P(cx + r * Math.cos(a), cz + r * Math.sin(a))); }
  return out;
}
const PI = Math.PI;

/** The Grand Canal detour round the Punta: up the Dorsoduro bank, over the Ponte di Legno, down
 *  the San Marco bank; and the gate that flies straight across it (default minSpeed 24). */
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
  // C1 and C2 (read from the gameplay merge): the landing 3 m left of the Molo's centre line with a
  // flare onto its heading, and rivals handed the gate from 40 m with no gap between them
  return {
    pts,
    gate: { launch: [west - r - 10, ZATTERE_Z], land: [east + r + 24, MOLO_Z], landLat: -3, flare: 1, rivals: { nearest: 40, gap: 0 } },
  };
}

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
    id: 'venice-laguna', city: 'venice', land, name: "Laguna d'Oro", area: 'Venice: San Marco and Dorsoduro', theme: 'canals', closed: true,
    points, width: 14, barrier: 'stone', minY: ROUTE_MIN_Y, bridgeAbove: BRIDGE_ABOVE, wingGates: [d.gate], checkpointSpacing: 300,
    lampZones: LAMP_ZONES['venice-laguna'], setPieces: SET_PIECES['venice-laguna'], ttSweep: F, // the bora's noon (R11)
    humps: [HUMPS.fanali, HUMPS.grande, HUMPS.legno, HUMPS.trovaso],
    // one kind for both sides (the engine's rule); 'none' stretches are open to the water on one side
    barrierZones: [
      { from: 0, to: 165, kind: 'stone' }, { from: 165, to: 320, kind: 'none' }, { from: 320, to: 1850, kind: 'stone' },
      { from: 1850, to: 2010, kind: 'none' }, { from: 2080, to: 2420, kind: 'wood' }, { from: 2420, to: 2647, kind: 'stone' },
    ],
    driftZones: [{ from: 1500, to: 1830, name: 'Campo dei Remi and the Zattere turn' }],
    // R2, the Ponte Grande: the hump's crest throws the car (R1 stays a hump only)
    ramps: [{ s: 1261, kind: 'crest', flight: 80, style: 'stone' }],
    // E and B on the Volo (B frames the Campanile d'Oro), C on R2's flight over the Grand Canal
    rings: [{ gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }, { s: 1291 }],
    crowds: [
      { s: 0, side: -1, size: 1.5 }, { s: 10, side: 1, size: 0.8 }, // the Piazzetta; boats off it
      { s: 1261, side: 0 }, { s: 1531, side: 1, size: 0.8 }, // Ponte Grande; Campo dei Remi
      { s: 2000, side: 1, size: 1.2 }, { s: 2030, side: -1 }, { s: 2413, side: -1, size: 1.2 }, // the gate; the Molo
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
    // right, away from the canal, south through Santa Croce and Campo San Polo, straight under R3's flight
    P(-702, -585), P(-690, -510), P(-672, -430), P(-650, -345), P(-656, -262), P(-656, -150), P(-656, -82),
    // the Dorsoduro run to the Zattere (as the circuit)
    P(-657, -32), P(-655, 0), P(-652, 60), P(-648, 118), P(-636, 160), P(-610, 183), P(-570, 190), P(-546, 190), P(-490, 190), P(-450, 190),
    ...d.pts,
    // the Molo: finish line 30 m before the last point, then the run-off between the columns
    P(-200, 121), P(-150, 121), P(-90, 121),
  ];
  return {
    id: 'venice-ponte', city: 'venice', land, name: 'Ponte Lungo', area: 'Venice: the causeway to San Marco', theme: 'causeway', closed: false,
    points, width: 14, barrier: 'stone', minY: ROUTE_MIN_Y, bridgeAbove: BRIDGE_ABOVE, wingGates: [d.gate], checkpointSpacing: 330,
    lampZones: LAMP_ZONES['venice-ponte'], setPieces: SET_PIECES['venice-ponte'], ttSweep: D, // the dawn mist (R11)
    humps: [HUMPS.sfide, HUMPS.legno, HUMPS.trovaso],
    barrierZones: [
      { from: 0, to: 200, kind: 'concrete' }, { from: 200, to: 1300, kind: 'stone' }, { from: 1300, to: 1930, kind: 'none' },
      { from: 1930, to: 2780, kind: 'stone' },
      { from: 2780, to: 2940, kind: 'none' }, { from: 3005, to: 3350, kind: 'wood' }, { from: 3350, to: 3480, kind: 'stone' },
    ],
    driftZones: [{ from: 1040, to: 1300, name: 'Porta di Terra' }],
    // La Passerella, a timber kicker on the causeway (race metre 394); R3, the Ponte delle Sfide's crest
    ramps: [{ s: 430, kind: 'kicker', style: 'planks' }, { s: 2420, kind: 'crest', style: 'stone' }],
    // P on La Passerella's flight, D on R3's, E and B on the Volo
    rings: [{ ramp: 0, t: 0.5 }, { s: 2444 }, { gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }],
    crowds: [
      { s: 36, side: 1, size: 1.2 }, { s: 1052, side: 0 }, { s: 2216, side: -1, size: 0.8 },
      { s: 2928, side: 1, size: 1.2 }, { s: 2955, side: -1 }, { s: 3340, side: -1, size: 1.2 }, { s: 3442, side: -1, size: 1.5 },
    ],
    dressedSpans: [
      { from: 204, to: 1058, dress: 'venice-causeway-arcade' }, { from: 2408, to: 2428, dress: 'venice-stone-arch' },
      { from: 2548, to: 2568, dress: 'venice-stone-arch' }, { from: 2816, to: 2834, dress: 'venice-stone-arch' },
      { from: 3142, to: 3210, dress: 'venice-timber-bridge' },
      // the run-off's crossing of the Rio di Palazzo
      { from: 3698, to: 3724, dress: 'venice-stone-arch' },
    ],
    closure: { style: 'trestle', extras: ['blocks'] },
    // past the line: straight on along the Molo and over the Rio di Palazzo onto the Riva, long enough
    // for a finisher crossing at full speed (77 m/s) to stop without a bend (DECISIONS.md)
    runoff: { stopAt: 320, barrier: 'stone', legs: [{ len: 420, curv: 0, grade: 0 }] },
  };
}

export const ROUTES: Record<string, () => RouteDef> = { 'venice-laguna': laguna, 'venice-ponte': ponteLungo };
export const ROUTE_ORDER = ['venice-laguna', 'venice-ponte'];

/** The road lamps after dark (RouteDef.lampZones, R2; the colour is SKY.lamp). */
export const LAMP_ZONES: Record<string, LampZone[]> = {
  'venice-laguna': [
    { from: 0, to: 320, spacing: 24, side: 1 }, { from: 998, to: 1240, spacing: 30, side: 0 },
    { from: 1850, to: 2010, spacing: 24, side: 1 }, { from: 2420, to: 2647, spacing: 24, side: 1 },
  ],
  'venice-ponte': [
    { from: 200, to: 1054, spacing: 30, side: 0 }, { from: 1300, to: 1930, spacing: 24, side: -1 },
    { from: 2778, to: 2938, spacing: 24, side: 1 }, { from: 3348, to: 3472, spacing: 24, side: 1 },
  ],
};

/** The replay set pieces (RouteDef.setPieces, R1; CITY.md §13.3). */
export const SET_PIECES: Record<string, SetPiece[]> = {
  'venice-laguna': [
    { s: 200, kind: 'low', at: [230, 2.6, 130] }, // the Riva, the pack off the Fanali hop
    { s: 1135, kind: 'tunnel' }, // the Arco della Sera's west mouth, looking east
    { s: 1261, kind: 'crane', at: [-333, 40, -120] }, // over the Grand Canal: R2's climb, Ring C
    { s: 2025, kind: 'glide', at: [-412, 2.6, 178] }, // the Volo sequence, from the lip's camera
  ],
  'venice-ponte': [
    { s: 500, kind: 'low', at: [-2006, 0.5, -720] }, // water level north of the causeway
    { s: 1052, kind: 'tunnel', at: [-1500, 3, -742] }, // inside the Porta di Terra, looking west
    { s: 2420, kind: 'crane', at: [-690, 30, -150] }, // over the Rio di San Polo: R3 through Ring D
    { s: 2952, kind: 'glide', at: [-412, 2.6, 178] }, // the Volo sequence, the sprint's last 10 s
  ],
};

let edges: QuayEdge[] | null = null;
/** Every land-water boundary within 720 m of either route (CITY.md §3.5), computed once. */
export function routeQuayEdges(): QuayEdge[] {
  if (!edges) {
    const near: [number, number][] = [];
    for (const r of [laguna(), ponteLungo()]) {
      const p = r.points;
      for (let k = 0; k < p.length; k++) {
        const a = p[k], b = p[(k + 1) % p.length];
        const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 40));
        for (let j = 0; j < steps; j++) near.push([a.x + ((b.x - a.x) * j) / steps, a.z + ((b.z - a.z) * j) / steps]);
      }
    }
    edges = quayEdges(near, 720, 2);
  }
  return edges;
}
