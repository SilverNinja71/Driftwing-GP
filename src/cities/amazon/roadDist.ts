// The road-distance grid (CITY.md 4.5): metres from any point to the nearest centre line of either
// route (the sprint's run-off included), for the scenery's pick, which the engine gives no road
// distance. A Uint8Array on a 4 m grid over x −1,400…2,600 and z −1,400…1,500 (1,000 × 725 cells),
// capped at 255 and built lazily on the first call: the centre lines are sampled every metre (the
// same Catmull-Rom spline Track builds, and its run-off legs), seeded into the grid, and spread by a
// two-pass sweep that carries each cell's nearest seed point (so distances stay Euclidean, not
// chamfered). Pure TS (no three.js).

import type { RouteDef } from '../../world/track';
import { ROUTES } from './routes';

export const ROAD_GRID = { x0: -1400, z0: -1400, cell: 4, nx: 1000, nz: 725 } as const;

let grid: Uint8Array | null = null;

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** A route's centre line, about every metre (x, z pairs): its spline, then its run-off. */
export function centreLine(def: RouteDef): number[] {
  const pts = def.points, m = pts.length, closed = def.closed;
  const get = (i: number) => (closed ? pts[((i % m) + m) % m] : pts[Math.max(0, Math.min(m - 1, i))]);
  const out: number[] = [];
  const segs = closed ? m : m - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    const steps = Math.max(2, Math.ceil(Math.hypot(p2.x - p1.x, p2.z - p1.z)));
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      out.push(catmull(p0.x, p1.x, p2.x, p3.x, t), catmull(p0.z, p1.z, p2.z, p3.z, t));
    }
  }
  if (!closed) {
    out.push(pts[m - 1].x, pts[m - 1].z);
    // the run-off: curvature easing linearly leg by leg from the road end's (taken as straight)
    const ro = def.runoff;
    if (ro) {
      const n = out.length;
      let h = Math.atan2(out[n - 1] - out[n - 3], out[n - 2] - out[n - 4]);
      let x = out[n - 2], z = out[n - 1], k0 = 0;
      for (const leg of ro.legs) {
        const k1 = leg.curv !== undefined ? leg.curv / 1000 : k0;
        const steps = Math.ceil(leg.len);
        const d = leg.len / steps;
        for (let j = 1; j <= steps; j++) {
          const k = k0 + ((k1 - k0) * (j - 0.5)) / steps;
          const hm = h + (k * d) / 2;
          x += Math.cos(hm) * d; z += Math.sin(hm) * d;
          h += k * d;
          out.push(x, z);
        }
        k0 = k1;
      }
    }
  }
  return out;
}

/** Builds a fresh grid (roadDist builds one lazily and keeps it). */
export function buildRoadDist(): Uint8Array {
  const { x0, z0, cell, nx, nz } = ROAD_GRID;
  const N = nx * nz;
  const px = new Float32Array(N).fill(NaN), pz = new Float32Array(N), d2 = new Float32Array(N).fill(Infinity);
  const visit = (ix: number, iz: number, sx: number, sz: number) => {
    if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) return;
    const k = iz * nx + ix;
    const cx = x0 + (ix + 0.5) * cell, cz = z0 + (iz + 0.5) * cell;
    const e = (cx - sx) ** 2 + (cz - sz) ** 2;
    if (e < d2[k]) { d2[k] = e; px[k] = sx; pz[k] = sz; }
  };
  // seed: every centre-line point marks the cells round it
  for (const make of Object.values(ROUTES)) {
    const line = centreLine(make());
    for (let i = 0; i < line.length; i += 2) {
      const sx = line[i], sz = line[i + 1];
      const ix = Math.floor((sx - x0) / cell), iz = Math.floor((sz - z0) / cell);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) visit(ix + a, iz + b, sx, sz);
    }
  }
  // two sweeps, each cell taking a neighbour's nearest seed when it is nearer
  const take = (k: number, j: number, cx: number, cz: number) => {
    if (Number.isNaN(px[j])) return;
    const e = (cx - px[j]) ** 2 + (cz - pz[j]) ** 2;
    if (e < d2[k]) { d2[k] = e; px[k] = px[j]; pz[k] = pz[j]; }
  };
  for (let iz = 0; iz < nz; iz++) {
    const cz = z0 + (iz + 0.5) * cell;
    for (let ix = 0; ix < nx; ix++) {
      const k = iz * nx + ix, cx = x0 + (ix + 0.5) * cell;
      if (ix > 0) take(k, k - 1, cx, cz);
      if (iz > 0) {
        take(k, k - nx, cx, cz);
        if (ix > 0) take(k, k - nx - 1, cx, cz);
        if (ix < nx - 1) take(k, k - nx + 1, cx, cz);
      }
    }
    for (let ix = nx - 2; ix >= 0; ix--) take(iz * nx + ix, iz * nx + ix + 1, x0 + (ix + 0.5) * cell, cz);
  }
  for (let iz = nz - 1; iz >= 0; iz--) {
    const cz = z0 + (iz + 0.5) * cell;
    for (let ix = nx - 1; ix >= 0; ix--) {
      const k = iz * nx + ix, cx = x0 + (ix + 0.5) * cell;
      if (ix < nx - 1) take(k, k + 1, cx, cz);
      if (iz < nz - 1) {
        take(k, k + nx, cx, cz);
        if (ix < nx - 1) take(k, k + nx + 1, cx, cz);
        if (ix > 0) take(k, k + nx - 1, cx, cz);
      }
    }
    for (let ix = 1; ix < nx; ix++) take(iz * nx + ix, iz * nx + ix - 1, x0 + (ix + 0.5) * cell, cz);
  }
  const out = new Uint8Array(N);
  for (let k = 0; k < N; k++) out[k] = Math.min(255, Math.round(Math.sqrt(d2[k])));
  return out;
}

/** Builds the grid now (it is otherwise built on the first roadDist call). */
export function roadDistGrid(): Uint8Array {
  return (grid ??= buildRoadDist());
}

/** Metres from (x, z) to the nearest centre line of either route, bilinear between cell centres;
 *  255 outside the grid (and at least that far). */
export function roadDist(x: number, z: number): number {
  const g = grid ?? roadDistGrid();
  const { x0, z0, cell, nx, nz } = ROAD_GRID;
  const fx = (x - x0) / cell - 0.5, fz = (z - z0) / cell - 0.5;
  if (fx < 0 || fz < 0 || fx > nx - 1 || fz > nz - 1) return 255;
  const ix = Math.min(nx - 2, Math.floor(fx)), iz = Math.min(nz - 2, Math.floor(fz));
  const u = fx - ix, v = fz - iz, k = iz * nx + ix;
  return (g[k] * (1 - u) + g[k + 1] * u) * (1 - v) + (g[k + nx] * (1 - u) + g[k + nx + 1] * u) * v;
}
