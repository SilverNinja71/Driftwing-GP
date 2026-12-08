// The distance from any point to each Greek route's centre line (CITY.md 4.3), for the tree pick,
// the ground paint and the house, lamp and harbour generators. Each route gets a 4 m grid, built
// lazily on first use: nodes near the road take the exact distance to its sample segments, then two
// sweeps carry the nearest road point across the grid (a vector distance transform, so far nodes stay
// within a fraction of a metre of brute force). Queries interpolate the grid bilinearly; outside it
// they add the distance to its edge. Pure TS (no three.js).

import { Track } from '../../world/track';
import { heliosRun, akropolisRing } from './routes';

const STEP = 4;
/** how far past the road's bounding box the grid reaches (m) */
const MARGIN = 240;
/** nodes within this of a segment's box get the exact distance (m) */
const SEED = 2 * STEP;
/** forward and backward sweeps (two pairs land within centimetres of brute force) */
const PASSES = 2;

interface Grid { x0: number; z0: number; nx: number; nz: number; d: Float32Array; /** every 4th sample, for points off the grid */ coarse: Float32Array; closed: boolean }

const BUILDERS: Record<string, () => Track> = {
  'greece-helios': () => new Track(heliosRun()),
  'greece-akropolis': () => new Track(akropolisRing()),
};
export const ROAD_IDS = Object.keys(BUILDERS);

const grids = new Map<string, Grid>();
const tracks = new Map<string, Track>();

/** The route's Track, built once and shared. */
export function roadTrack(id: string): Track {
  let t = tracks.get(id);
  if (!t) {
    const b = BUILDERS[id];
    if (!b) throw new Error(`roadGrid: no Greek route ${id}`);
    tracks.set(id, (t = b()));
  }
  return t;
}

function build(id: string): Grid {
  const t = roadTrack(id);
  const segs = t.closed ? t.n : t.n - 1;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (let i = 0; i < t.n; i++) {
    minX = Math.min(minX, t.x[i]); maxX = Math.max(maxX, t.x[i]);
    minZ = Math.min(minZ, t.z[i]); maxZ = Math.max(maxZ, t.z[i]);
  }
  const x0 = Math.floor((minX - MARGIN) / STEP) * STEP, z0 = Math.floor((minZ - MARGIN) / STEP) * STEP;
  const nx = Math.ceil((maxX + MARGIN - x0) / STEP) + 1, nz = Math.ceil((maxZ + MARGIN - z0) / STEP) + 1;
  const N = nx * nz;
  // nearest road point per node (NaN: none yet)
  const px = new Float32Array(N).fill(NaN), pz = new Float32Array(N).fill(NaN), d = new Float32Array(N).fill(Infinity);
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % t.n;
    const ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
    const gx0 = Math.max(0, Math.floor((Math.min(ax, ax + dx) - SEED - x0) / STEP));
    const gx1 = Math.min(nx - 1, Math.ceil((Math.max(ax, ax + dx) + SEED - x0) / STEP));
    const gz0 = Math.max(0, Math.floor((Math.min(az, az + dz) - SEED - z0) / STEP));
    const gz1 = Math.min(nz - 1, Math.ceil((Math.max(az, az + dz) + SEED - z0) / STEP));
    for (let gz = gz0; gz <= gz1; gz++) for (let gx = gx0; gx <= gx1; gx++) {
      const x = x0 + gx * STEP, z = z0 + gz * STEP;
      const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
      const qx = ax + dx * f, qz = az + dz * f, dd = Math.sqrt((x - qx) ** 2 + (z - qz) ** 2);
      const k = gz * nx + gx;
      if (dd < d[k]) { d[k] = dd; px[k] = qx; pz[k] = qz; }
    }
  }
  // d holds squared distances while sweeping
  for (let k = 0; k < N; k++) d[k] *= d[k];
  const relax = (k: number, n: number, x: number, z: number) => {
    const qx = px[n];
    if (qx !== qx) return; // NaN: no road point yet
    const ex = x - qx, ez = z - pz[n], dd = ex * ex + ez * ez;
    if (dd < d[k]) { d[k] = dd; px[k] = qx; pz[k] = pz[n]; }
  };
  for (let pass = 0; pass < PASSES; pass++) {
    for (let gz = 0; gz < nz; gz++) {
      const z = z0 + gz * STEP;
      for (let gx = 0; gx < nx; gx++) {
        const k = gz * nx + gx, x = x0 + gx * STEP;
        if (gx > 0) relax(k, k - 1, x, z);
        if (gz > 0) {
          relax(k, k - nx, x, z);
          if (gx > 0) relax(k, k - nx - 1, x, z);
          if (gx < nx - 1) relax(k, k - nx + 1, x, z);
        }
      }
    }
    for (let gz = nz - 1; gz >= 0; gz--) {
      const z = z0 + gz * STEP;
      for (let gx = nx - 1; gx >= 0; gx--) {
        const k = gz * nx + gx, x = x0 + gx * STEP;
        if (gx < nx - 1) relax(k, k + 1, x, z);
        if (gz < nz - 1) {
          relax(k, k + nx, x, z);
          if (gx < nx - 1) relax(k, k + nx + 1, x, z);
          if (gx > 0) relax(k, k + nx - 1, x, z);
        }
      }
    }
  }
  for (let k = 0; k < N; k++) d[k] = Math.sqrt(d[k]);
  const pick: number[] = [];
  for (let i = 0; i < t.n; i += 4) pick.push(t.x[i], t.z[i]);
  if ((t.n - 1) % 4) pick.push(t.x[t.n - 1], t.z[t.n - 1]);
  return { x0, z0, nx, nz, d, coarse: new Float32Array(pick), closed: t.closed };
}

function grid(id: string): Grid {
  let g = grids.get(id);
  if (!g) grids.set(id, (g = build(id)));
  return g;
}

/** Metres from (x, z) to route `id`'s centre line. */
export function dist(id: string, x: number, z: number): number {
  const g = grid(id);
  const fx = (x - g.x0) / STEP, fz = (z - g.z0) / STEP;
  if (fx < 0 || fz < 0 || fx > g.nx - 1.001 || fz > g.nz - 1.001) return offGrid(g, x, z);
  const ix = Math.floor(fx), iz = Math.floor(fz), tx = fx - ix, tz = fz - iz;
  const k = iz * g.nx + ix, d = g.d;
  return (d[k] * (1 - tx) + d[k + 1] * tx) * (1 - tz) + (d[k + g.nx] * (1 - tx) + d[k + g.nx + 1] * tx) * tz;
}

/** Off the grid (more than MARGIN from the road): brute force over the coarse samples. */
function offGrid(g: Grid, x: number, z: number) {
  const c = g.coarse, m = c.length / 2, segs = g.closed ? m : m - 1;
  let best = Infinity;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % m;
    const ax = c[i * 2], az = c[i * 2 + 1], dx = c[j * 2] - ax, dz = c[j * 2 + 1] - az, l2 = dx * dx + dz * dz;
    const f = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    const ex = x - ax - dx * f, ez = z - az - dz * f, dd = ex * ex + ez * ez;
    if (dd < best) best = dd;
  }
  return Math.sqrt(best);
}

/** Metres from (x, z) to the nearer of both routes' centre lines. */
export function distAny(x: number, z: number): number {
  return Math.min(dist('greece-helios', x, z), dist('greece-akropolis', x, z));
}

/** Builds both grids now (for timing, or to keep the first pick from paying for them). */
export function warm() {
  for (const id of ROAD_IDS) grid(id);
}

/** Builds route `id`'s grid afresh (not cached), for the build-time check. */
export function buildGrid(id: string) {
  return build(id);
}
