// Rome's scenery kinds (CITY.md 8; ATMOSPHERE 3.1-3.3, a port of docs/cities/rome/atmo/scatter.ts):
// umbrella pines, cypresses, planes, holm oaks, shrubs and ruins (the kind 'rock', drawn as broken
// columns and wall stubs). Pure TS (no three.js): the placer, scripts/check-world.ts and the tests
// read it; art/trees.ts draws the shapes.

import type { SceneryKit } from '../types';
import { Simplex } from '../../core/rng';
import { smoothstep } from '../../core/math';
import { TUNNEL, flightDist, landmarkAt } from './places';
import { inRiver, inVittorianoCut, waterDist } from './terrain';
import { anello, trionfi } from './routes';

export const SCENERY_KINDS = ['pine', 'cypress', 'plane', 'oak', 'shrub', 'rock'];

export const RADIUS: Record<string, number> = { pine: 5.1, cypress: 0.9, plane: 4.9, oak: 3.4, shrub: 1.5, rock: 1.8 };
const BANDS: Record<string, [number, number, number][]> = {
  pine: [[0.5, 0, 11.2], [5.1, 10.8, 14.0]],
  cypress: [[0.9, 0, 14.2]],
  plane: [[0.5, 0, 7.0], [4.9, 7.0, 14.2]],
  oak: [[0.4, 0, 2.7], [3.4, 2.7, 7.6]],
  shrub: [[1.4, 0, 1.4]],
  rock: [[1.6, 0, 2.9]],
};
/** scale ranges (ATMOSPHERE 3.2) */
const SCALE: Record<string, [number, number]> = { pine: [0.9, 1.3], cypress: [0.85, 1.25], plane: [0.85, 1.2], oak: [0.75, 1.15], shrub: [0.6, 1.3], rock: [0.6, 1.4] };

/** CITY.md 8: no pine within this of a flight or glide line (its crown reaches 21 m), nor any other kind within FLIGHT_CLEAR */
export const PINE_FLIGHT_CLEAR = 20;
export const FLIGHT_CLEAR = 12.6;
/** ATMOSPHERE 3.2: nothing within this of either route's centre line (both routes share one world) */
export const ROUTE_CLEAR = 14;
/** where the far band starts (sceneryLayout's bands start it at 150 m; 135 covers the lattice's slack) */
const FAR_FROM = 135;
/** the Lungotevere rows fallback (ATMOSPHERE 3.3): planes along the quays' tops */
export const ROWS = { from: 31.5, to: 34.5, p: 0.85 };

const noise = new Simplex(753);
const grove = (x: number, z: number) => noise.noise(x * 0.0065, z * 0.0065) * 0.5 + 0.5;
const clump = (x: number, z: number) => noise.noise((x + 913) * 0.021, (z - 377) * 0.021) * 0.5 + 0.5;

/** True within the tunnel's cut (35 m of the line over the tube's span, its two legs). */
export function inTunnelCut(x: number, z: number) {
  const { south, north } = TUNNEL;
  const seg = (ax: number, az: number, bx: number, bz: number) => {
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    return Math.hypot(x - ax - dx * t, z - az - dz * t);
  };
  return Math.min(seg(south.x, south.z, -98, 210), seg(-98, 210, north.x, north.z)) < TUNNEL.cut.half;
}

// ---- distance to the routes' centre lines (both routes' control polylines) ----
let lines: [number, number][][] | null = null;
const G = 16, PAD = 800;
let grid: { x0: number; z0: number; nx: number; nz: number; d: Float32Array } | null = null;

function polylines() {
  if (!lines) {
    const a = anello().points.map((p) => [p.x, p.z] as [number, number]);
    lines = [[...a, a[0]], trionfi().points.map((p) => [p.x, p.z] as [number, number])];
  }
  return lines;
}
/** Exact plan distance (m) to the nearest route centre line (control polylines). */
export function routeDist(x: number, z: number): number {
  let best = Infinity;
  for (const l of polylines()) {
    for (let i = 1; i < l.length; i++) {
      const ax = l[i - 1][0], az = l[i - 1][1], dx = l[i][0] - ax, dz = l[i][1] - az, l2 = dx * dx + dz * dz;
      const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
      if (d < best) best = d;
    }
  }
  return best;
}
/** The same on a 16 m lattice (nearest node), for the far band's test: off the lattice is far. */
function roughRouteDist(x: number, z: number): number {
  if (!grid) {
    let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
    for (const l of polylines()) for (const [px, pz] of l) { minx = Math.min(minx, px); maxx = Math.max(maxx, px); minz = Math.min(minz, pz); maxz = Math.max(maxz, pz); }
    const x0 = minx - PAD, z0 = minz - PAD, nx = Math.ceil((maxx - minx + 2 * PAD) / G) + 1, nz = Math.ceil((maxz - minz + 2 * PAD) / G) + 1;
    const d = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) d[j * nx + i] = routeDist(x0 + i * G, z0 + j * G);
    grid = { x0, z0, nx, nz, d };
  }
  const i = Math.round((x - grid.x0) / G), j = Math.round((z - grid.z0) / G);
  if (i < 0 || j < 0 || i >= grid.nx || j >= grid.nz) return Infinity;
  return grid.d[j * grid.nx + i];
}

/** Ground nothing grows on: the river and below the water, the tunnel's and the monument's cuts. */
export function barren(x: number, z: number, h: number) {
  return h < 0.6 || inRiver(x, z) || inTunnelCut(x, z) || inVittorianoCut(x, z);
}

type W = Record<string, number>;
/** ATMOSPHERE 3.2's weights for a biome (near band); `none` sets the density */
function weights(biome: string, x: number, z: number, slope: number, rd: number): W | null {
  switch (biome) {
    // at most two or three kinds a biome: each kind in a cell is one more draw (CITY.md 12.1)
    case 'hill': {
      const g = grove(x, z);
      return { pine: 0.45 + 0.5 * smoothstep(0.5, 0.8, g), oak: 0.25 + 0.3 * smoothstep(0.55, 0.85, 1 - g), shrub: 0.08, none: 0.9 };
    }
    // the Fori stay fairly open: ruins and cypresses, a few pines on the rims' slopes
    case 'fora': return { rock: 0.45 + 0.4 * clump(x, z), cypress: 0.12, pine: slope > 0.15 ? 0.15 : 0, none: 2.8 };
    case 'circus': return slope > 0.12 ? { pine: 0.5, cypress: 0.15, none: 1.6 } : null; // nothing on the floor
    case 'isola': return { plane: 0.6, pine: 0.4, none: 1.2 };
    // the palazzi stand here: sparse pines only
    case 'quarter': return { pine: 0.05 + 0.3 * smoothstep(0.45, 0.75, grove(x, z)), none: 7 };
    case 'campagna': return { pine: 0.1 + 0.6 * smoothstep(0.35, 0.7, grove(x, z)), cypress: 0.05 + 0.2 * smoothstep(0.6, 0.85, clump(x, z)), none: 1.6 };
    // planes come as rows; pines break up the banks where the road cuts down to the quay
    case 'lungotevere': return slope > 0.12 ? { pine: 0.35, none: 1.6 } : null;
    // fallen drums and column stubs on the paving, pines further from the road
    case 'piazza': return rd > 14 ? { pine: rd > 25 ? 0.3 : 0, rock: 1.0, none: 1.5 } : null;
    default: return null; // the quays
  }
}

export const scenery: SceneryKit = {
  kinds: SCENERY_KINDS,
  radius: RADIUS,
  shadowless: ['shrub'],
  bands: BANDS,
  pick(biome, x, z, h, slope, r) {
    if (barren(x, z, h)) return null;
    const fd = flightDist(x, z);
    if (fd < FLIGHT_CLEAR) return null;
    // the 16 m lattice first: only ground near a route needs the exact (costly) distance
    const rough = roughRouteDist(x, z);
    const rd = rough > 70 ? rough : routeDist(x, z);
    if (rd < ROUTE_CLEAR) return null;
    let kind: string | null = null;
    // E8's fallback: loose rows of planes along the quays' tops
    const wd = biome === 'lungotevere' ? waterDist(x, z) : -1;
    if (wd >= ROWS.from && wd <= ROWS.to && slope <= 0.6) {
      if (r < ROWS.p) kind = 'plane';
      else r = (r - ROWS.p) / (1 - ROWS.p);
    }
    if (!kind) {
      const w = weights(biome, x, z, slope, rd);
      if (!w) return null;
      if (slope > 0.6) { if (w.pine) w.pine *= 0.3; delete w.plane; delete w.oak; delete w.rock; }
      // the far band picks pine only, with an extra 0.5 chance of none (CITY.md 8, change 1)
      if (rough >= FAR_FROM) { for (const k in w) if (k !== 'pine' && k !== 'none') delete w[k]; w.none += 0.5; }
      let total = 0;
      for (const k in w) total += w[k];
      let u = r * total;
      for (const k in w) if ((u -= w[k]) < 0) { kind = k; break; }
      if (!kind || kind === 'none') return null;
    }
    if (kind === 'pine' && fd < PINE_FLIGHT_CLEAR) return null;
    // landmarks: radius + 1 (their footprints are props too, which the scenery avoids anyway)
    if (landmarkAt(x, z, RADIUS[kind] * SCALE[kind][1] + 1)) return null;
    return kind;
  },
  scale: (kind, v) => { const s = SCALE[kind] ?? [0.85, 1.15]; return s[0] + v * (s[1] - s[0]); },
  // on a slope a flat base hangs off the downhill side, so ruins and shrubs settle into the face
  drop: (kind, scale, slope) => (kind === 'rock' ? (0.3 + 1.6 * slope) * scale : kind === 'shrub' ? 0.2 + 0.8 * slope * scale : 0.3 + 0.4 * slope * scale),
};
