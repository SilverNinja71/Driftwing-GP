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
