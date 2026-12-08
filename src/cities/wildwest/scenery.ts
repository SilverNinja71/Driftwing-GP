// Sundown Mesas' scenery kit (CITY.md §10, ATMOSPHERE 3): six kinds (scrub, saguaro, prickly pear,
// yucca, talus boulders and cottonwoods by the river), planted by ATMOSPHERE 3.3's zoned plan: a belt
// of sage within about 60 m of the road, cactus stands where the road turns toward the sun, boulders
// on talus, the cottonwoods in the gorge and sparse boulders and scrub within 300 m of its rims (L7).
// Beyond 150 m only the stand cacti, talus boulders, the rims' sparse cover and the gorge's trees grow. No hoodoos (D14): the engine's own stretch (0.85-1.2) is the only one.
//
// `pick` isn't told how far the item stands from the road, so the city keeps its own road-distance
// grid (§10.3): both routes' points, densified to <= 10 m, spread over a 10 m grid, built on the first
// call. It is the distance to the nearer road of the two. Pure TS (no three.js).

import type { SceneryKit } from '../types';
import { railDist, polyDist, GORGE } from './terrain';
import { sundownRun, goldspurLoop } from './routes';

export const SCENERY_KINDS = ['scrub', 'cactus', 'pear', 'yucca', 'boulder', 'cottonwood'];

// ---------------------------------------------------------------- the stands (ATMOSPHERE 3.3)

/** Cactus stands: [centre x, centre z, radius x, radius z], verbatim. */
export const STANDS: [number, number, number, number][] = [
  [-335, -201, 185, 21], [-400, -110, 200, 45], [-900, -400, 140, 40], [-1000, -660, 110, 45],
  [-2140, -680, 160, 45], [-2420, -490, 170, 40], [-2600, -670, 150, 40], [-2800, -520, 130, 35],
  [-430, 40, 45, 150], [-250, 330, 80, 60],
];

export const inStand = (x: number, z: number) => {
  for (const [cx, cz, rx, rz] of STANDS) if (((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1) return true;
  return false;
};

// ---------------------------------------------------------------- the road-distance grid (§10.3)

const GRID = 10;
interface Field { ox: number; oz: number; nx: number; nz: number; d: Float32Array }
let field: Field | null = null;

function buildField(): Field {
  // both routes' points, densified to <= 10 m
  const pts: number[] = [];
  for (const def of [sundownRun(), goldspurLoop()]) {
    const p = def.points;
    const n = def.closed ? p.length + 1 : p.length;
    for (let i = 1; i < n; i++) {
      const a = p[i - 1], b = p[i % p.length];
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / GRID));
      for (let k = 0; k < steps; k++) pts.push(a.x + ((b.x - a.x) * k) / steps, a.z + ((b.z - a.z) * k) / steps);
    }
    pts.push(p[p.length - 1].x, p[p.length - 1].z);
  }
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < pts.length; i += 2) {
    minx = Math.min(minx, pts[i]); maxx = Math.max(maxx, pts[i]);
    minz = Math.min(minz, pts[i + 1]); maxz = Math.max(maxz, pts[i + 1]);
  }
  const pad = 800; // the engine's far band ends at 720 m
  const ox = minx - pad, oz = minz - pad;
  const nx = Math.ceil((maxx - minx + 2 * pad) / GRID) + 1, nz = Math.ceil((maxz - minz + 2 * pad) / GRID) + 1;
  const d = new Float32Array(nx * nz).fill(1e9);
  // exact distances round every point, then two chamfer sweeps
  for (let i = 0; i < pts.length; i += 2) {
    const ix = Math.round((pts[i] - ox) / GRID), iz = Math.round((pts[i + 1] - oz) / GRID);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      const jx = ix + a, jz = iz + b;
      if (jx < 0 || jz < 0 || jx >= nx || jz >= nz) continue;
      const dd = Math.hypot(ox + jx * GRID - pts[i], oz + jz * GRID - pts[i + 1]);
      const k = jz * nx + jx;
      if (dd < d[k]) d[k] = dd;
    }
  }
  const c = GRID, c2 = GRID * Math.SQRT2;
  for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
    const k = z * nx + x;
    let v = d[k];
    if (x > 0) v = Math.min(v, d[k - 1] + c);
    if (z > 0) {
      v = Math.min(v, d[k - nx] + c);
      if (x > 0) v = Math.min(v, d[k - nx - 1] + c2);
      if (x < nx - 1) v = Math.min(v, d[k - nx + 1] + c2);
    }
    d[k] = v;
  }
  for (let z = nz - 1; z >= 0; z--) for (let x = nx - 1; x >= 0; x--) {
    const k = z * nx + x;
    let v = d[k];
    if (x < nx - 1) v = Math.min(v, d[k + 1] + c);
    if (z < nz - 1) {
      v = Math.min(v, d[k + nx] + c);
      if (x < nx - 1) v = Math.min(v, d[k + nx + 1] + c2);
      if (x > 0) v = Math.min(v, d[k + nx - 1] + c2);
    }
    d[k] = v;
  }
  return { ox, oz, nx, nz, d };
}

/** Distance (m) from (x, z) to the nearer of the two roads' centre lines, on a 10 m grid. */
export function roadDist(x: number, z: number): number {
  const f = (field ??= buildField());
  const ix = Math.round((x - f.ox) / GRID), iz = Math.round((z - f.oz) / GRID);
  if (ix < 0 || iz < 0 || ix >= f.nx || iz >= f.nz) return Infinity;
  return f.d[iz * f.nx + ix];
}

// ---------------------------------------------------------------- the gorge's rims (L7)

const RIM_REACH = 300;
const GORGE_BOX = (() => {
  const xs = GORGE.pts.map((p) => p[0]), zs = GORGE.pts.map((p) => p[1]), pad = 80 + RIM_REACH;
  return { x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, z0: Math.min(...zs) - pad, z1: Math.max(...zs) + pad };
})();

/** Distance (m) from (x, z) out past Sundown Gorge's rim (its half width at the nearest point, without
 *  the walls' wander), Infinity well away from it; negative inside the gorge. */
export function gorgeRimDist(x: number, z: number): number {
  const b = GORGE_BOX;
  if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return Infinity;
  const q = polyDist(GORGE.pts, x, z);
  return q.d - (GORGE.w[q.seg] + (GORGE.w[q.seg + 1] - GORGE.w[q.seg]) * q.t);
}

// ---------------------------------------------------------------- the densities (ATMOSPHERE 3.3)

/** The near band's cell (6.5 m) and the far band's (14 m), in hectares. */
const NEAR_HA = 42.25e-4, FAR_HA = 196e-4;
const fade = (d: number, a: number, b: number) => Math.min(1, Math.max(0, (b - d) / (b - a)));

/** Sparse boulders and scrub within ~300 m of the gorge's rims (L7), per hectare at density 1:
 *  [near band, far band], full to 150 m from the rim, gone by 300 m. None in the far band: two more
 *  kinds in its 400 m cells cost Medium 4 scenery calls at p95 (36, over ATMOSPHERE 3.4's 33). */
const RIM_PER_HA = { boulder: [4, 0], scrub: [4, 0] };

/** What grows here, per hectare at density 1, in pick order (`rim`: gorgeRimDist). */
export function perHa(biome: string, far: boolean, rd: number, slope: number, st: boolean, rim = Infinity): [string, number][] {
  switch (biome) {
    case 'desert': case 'bench': case 'bank': case 'townrim': {
      const k = biome === 'desert' || biome === 'bench' ? fade(rim, 150, RIM_REACH) : 0, b = far ? 1 : 0;
      if (far) return [['cactus', st ? 4 : 0], ['boulder', RIM_PER_HA.boulder[b] * k], ['scrub', RIM_PER_HA.scrub[b] * k]];
      return [
        ['scrub', (biome === 'townrim' ? 30 : 55) * fade(rd, 55, 75) + RIM_PER_HA.scrub[b] * k],
        ['pear', biome === 'desert' && st ? 25 * fade(rd, 40, 50) : 0],
        ['yucca', biome === 'bench' && st ? 8 * fade(rd, 90, 110) : 0],
        ['cactus', biome !== 'townrim' && st ? 12 : 0],
        ['boulder', (slope > 0.25 ? 10 : 0) + RIM_PER_HA.boulder[b] * k],
      ];
    }
    case 'slickrock':
      if (slope > 0.75) return far ? [] : [['boulder', 4]];
      return far ? [['boulder', 8]] : [['boulder', 22], ['scrub', 14 * fade(rd, 55, 75)], ['cactus', st ? 1.5 : 0]];
    case 'riparian':
      return far ? [['cottonwood', 30]] : [['cottonwood', 80], ['scrub', 30]];
    case 'badlands': // boulders only, no hoodoos (D14)
      return slope > 0.2 ? [['boulder', far ? 2 : 6]] : [];
    default: // town, wash, mine, playa
      return [];
  }
}

export function pick(biome: string, x: number, z: number, _h: number, slope: number, r: number): string | null {
  if (biome === 'town' || biome === 'wash' || biome === 'mine' || biome === 'playa') return null;
  if (railDist(x, z) < 8) return null; // the railway's bed stays clear
  const rd = roadDist(x, z);
  const far = rd >= 150;
  const cellHa = far ? FAR_HA : NEAR_HA;
  let acc = 0;
  for (const [kind, n] of perHa(biome, far, rd, slope, inStand(x, z), gorgeRimDist(x, z))) {
    acc += n * cellHa;
    if (r < acc) return kind;
  }
  return null;
}

// ---------------------------------------------------------------- sizes (§10.1-10.2)

export const RADIUS: Record<string, number> = { scrub: 0.9, cactus: 1.2, pear: 1.0, yucca: 0.8, boulder: 1.5, cottonwood: 4.5 };

export function scale(kind: string, v: number): number {
  switch (kind) {
    case 'scrub': return 0.6 + 0.9 * v;
    case 'cactus': return 0.6 + 0.65 * v;
    case 'pear': return 0.6 + 0.55 * v;
    case 'yucca': return 0.8 + 0.7 * v;
    case 'boulder': return 0.4 + 1.25 * v;
    case 'cottonwood': return 0.7 + 0.45 * v;
    default: return 1;
  }
}

export const scenery: SceneryKit = {
  kinds: SCENERY_KINDS,
  radius: RADIUS,
  shadowless: ['scrub', 'pear'],
  bands: {
    scrub: [],
    cactus: [[0.5, 0, 7.4]],
    pear: [],
    yucca: [[0.4, 0, 2.0]],
    boulder: [[1.0, 0, 1.15]],
    cottonwood: [[0.4, 0, 5.0], [4.5, 5.0, 12.0]],
  },
  pick,
  scale: (kind, v) => scale(kind, v),
  drop: (kind, s, slope) => 0.1 * s + (kind === 'boulder' ? 0.3 * slope : 0),
  minItems: 300, // D33: the loop plants about 495
};
