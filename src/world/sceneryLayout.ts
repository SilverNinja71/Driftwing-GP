// Where the scenery goes: the trees, shrubs and rocks of the route's city, scattered by biome
// (the city's kit says what grows where). Nothing may stand within SCENERY_CLEARANCE of the
// drivable corridor or of a Driftwing glide line; checkClearance() proves it, and the build
// fails if it ever doesn't (scripts/check-world.ts).
// Pure TS (no three.js) so the check runs in Node.

import { cityOf } from '../cities';
import type { Track } from './track';
import { propBlocker, type PropItem } from './propsLayout';
import { hash2 } from '../core/rng';
import { clamp, lerp } from '../core/math';

/** A kind of tree, shrub or rock: the city's kit names them (at most six per city). */
export type SceneryKind = string;

/** Metres between any scenery footprint and the edge of the drivable corridor. */
export const SCENERY_CLEARANCE = 4;
/** Half width of a glide corridor (m): the wing's half span (2.6) plus the 6 m a player can lean
 * off the line (placements.ts FLY: wingHalfSpan + gateLean; a test keeps them equal). */
export const GLIDE_HALF_WIDTH = 8.6;

/** Extra metres placement keeps beyond SCENERY_CLEARANCE. */
const PLACE_MARGIN = 0.5;

export interface SceneryItem {
  kind: SceneryKind;
  x: number; y: number; z: number;
  rot: number;
  scale: number; // uniform scale
  stretch: number; // extra height scale (trees vary in height more than width)
  tint: number; // 0..1 colour variation
  radius: number; // footprint radius after scaling (m)
  far: boolean; // far band: low detail, no shadows
}

interface Band { cell: number; from: number; to: number; far: boolean }
// Near the road: dense and detailed. Further out: sparser and simpler.
const BANDS: Band[] = [
  { cell: 6.5, from: 0, to: 150, far: false },
  { cell: 14, from: 150, to: 720, far: true },
];

/** Approximate distance to the route's centre line on a 16 m grid (for banding, not clearance). */
class DistanceField {
  private ox: number; private oz: number; private nx: number; private nz: number;
  private d: Float32Array;
  constructor(track: Track, pad: number, private cell = 16) {
    // the lattice is anchored on the race's own samples (up to raceEnd): an open route's run-off
    // only adds whole cells, so every distance the race's scenery is banded by stays as it was
    const race = track.raceEnd + 1;
    let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
    for (let i = 0; i < race; i++) {
      minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]);
      minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]);
    }
    this.ox = minx - pad; this.oz = minz - pad;
    let nx = Math.ceil((maxx - minx + 2 * pad) / cell) + 1;
    let nz = Math.ceil((maxz - minz + 2 * pad) / cell) + 1;
    for (let i = race; i < track.n; i++) {
      const x = track.x[i], z = track.z[i];
      if (x - pad < this.ox) { const k = Math.ceil((this.ox - (x - pad)) / cell); this.ox -= k * cell; nx += k; }
      if (z - pad < this.oz) { const k = Math.ceil((this.oz - (z - pad)) / cell); this.oz -= k * cell; nz += k; }
      nx = Math.max(nx, Math.ceil((x + pad - this.ox) / cell) + 1);
      nz = Math.max(nz, Math.ceil((z + pad - this.oz) / cell) + 1);
    }
    this.nx = nx; this.nz = nz;
    const d = (this.d = new Float32Array(nx * nz).fill(1e9));
    for (let i = 0; i < track.n; i++) {
      const ix = Math.round((track.x[i] - this.ox) / cell), iz = Math.round((track.z[i] - this.oz) / cell);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
        const jx = ix + a, jz = iz + b;
        if (jx < 0 || jz < 0 || jx >= nx || jz >= nz) continue;
        const dd = Math.hypot(this.ox + jx * cell - track.x[i], this.oz + jz * cell - track.z[i]);
        const k = jz * nx + jx;
        if (dd < d[k]) d[k] = dd;
      }
    }
    // two chamfer sweeps spread the distances across the grid
    const c = cell, c2 = cell * Math.SQRT2;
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
  }
  dist(x: number, z: number) {
    const ix = Math.round((x - this.ox) / this.cell), iz = Math.round((z - this.oz) / this.cell);
    if (ix < 0 || iz < 0 || ix >= this.nx || iz >= this.nz) return Infinity;
    return this.d[iz * this.nx + ix];
  }
}

const edgeMaxCache = new WeakMap<Track, number>();
/** The widest the corridor gets anywhere on the route: half width plus shoulder (m). */
function edgeMax(track: Track) {
  let m = edgeMaxCache.get(track);
  if (m === undefined) {
    m = 0;
    for (let i = 0; i < track.n; i++) m = Math.max(m, track.halfW[i]);
    m += track.shoulder;
    edgeMaxCache.set(track, m);
  }
  return m;
}

/**
 * Distance (m) from (x, z) to the edge of the drivable corridor (asphalt plus shoulder around
 * every road segment, so round at bends and at the ends of an open route); negative inside it.
 * Exact up to 25 m from the edge; farther out it returns a lower bound, which is all the
 * clearance checks need.
 */
export function corridorDistance(track: Track, x: number, z: number): number {
  const i = track.nearestGlobal(x, z);
  if (i < 0) return Infinity;
  const d0 = Math.hypot(track.x[i] - x, track.z[i] - z);
  const em = edgeMax(track);
  // every point of the road lies within ds / 2 of a sample, so nothing is nearer than this
  const lower = d0 - track.ds / 2 - em;
  if (lower > 25) return lower;
  // a segment can only beat sample i's own if one of its ends lies within this reach
  const reach = d0 + em + track.ds;
  const segs = track.closed ? track.n : track.n - 1;
  let best = Infinity;
  track.forEachSampleNear(x, z, reach, (k) => {
    for (let s = k - 1; s <= k; s++) { // the two segments that meet at sample k
      const a = s < 0 ? (track.closed ? s + track.n : -1) : s;
      if (a < 0 || a >= segs) continue;
      const b = (a + 1) % track.n;
      const ax = track.x[a], az = track.z[a];
      const dx = track.x[b] - ax, dz = track.z[b] - az;
      const l2 = dx * dx + dz * dz;
      const t = l2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
      const gap = Math.hypot(x - (ax + dx * t), z - (az + dz * t)) - (lerp(track.halfW[a], track.halfW[b], t) + track.shoulder);
      if (gap < best) best = gap;
    }
  });
  return best;
}

/** Horizontal distance from (x, z) to the nearest glide line (lip to landing target). */
export function glideDistance(track: Track, x: number, z: number): number {
  let best = Infinity;
  for (const g of track.gates) {
    const ax = g.start[0], az = g.start[2], bx = g.target[0], bz = g.target[2];
    const dx = bx - ax, dz = bz - az;
    const l2 = dx * dx + dz * dz;
    const t = l2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
    best = Math.min(best, Math.hypot(x - (ax + dx * t), z - (az + dz * t)));
  }
  return best;
}

/** How much room an item has: the smaller of its corridor and glide margins (m). */
export function itemClearance(track: Track, it: { x: number; z: number; radius: number }) {
  const road = corridorDistance(track, it.x, it.z) - it.radius;
  const glide = glideDistance(track, it.x, it.z) - it.radius - GLIDE_HALF_WIDTH;
  return Math.min(road, glide);
}

export function checkClearance(track: Track, items: SceneryItem[]) {
  let worst = Infinity;
  const violations: { item: SceneryItem; clearance: number }[] = [];
  for (const it of items) {
    const c = itemClearance(track, it);
    if (c < worst) worst = c;
    if (c < SCENERY_CLEARANCE) violations.push({ item: it, clearance: c });
  }
  return { worst, violations, count: items.length };
}

/** Ground height the scenery stands on (follows the carved terrain near the road). */
function groundAt(track: Track, x: number, z: number, roadDist: number) {
  return roadDist < 90 ? track.terrainHeight(x, z) : track.def.land.height(x, z);
}

/**
 * Scatter the scenery for a route. `density` scales how many items survive (quality preset).
 * Deterministic: the same route and density always give the same layout.
 */
export function placeScenery(track: Track, density = 1, props: PropItem[] = []): SceneryItem[] {
  const items: SceneryItem[] = [];
  const field = new DistanceField(track, BANDS[BANDS.length - 1].to + 30);
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < track.n; i++) {
    minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]);
    minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]);
  }
  const seed = Math.round(track.x[0] * 7 + track.z[0] * 13) | 0;
  const land = track.def.land, kit = cityOf(track.def.city).kit.scenery;
  const sea = land.seaLevel ?? -Infinity;
  const blocked = propBlocker(props);
  for (let b = 0; b < BANDS.length; b++) {
    const band = BANDS[b];
    const pad = band.to + 10;
    const x0 = Math.floor((minx - pad) / band.cell), x1 = Math.ceil((maxx + pad) / band.cell);
    const z0 = Math.floor((minz - pad) / band.cell), z1 = Math.ceil((maxz + pad) / band.cell);
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      const h1 = hash2(gx * 3 + b + seed, gz * 5 - b);
      const h2 = hash2(gz * 7 + 11 + b, gx * 13 - seed);
      const keep = hash2(gx + 917 * b, gz - 331);
      if (keep > density) continue;
      const x = (gx + 0.15 + h1 * 0.7) * band.cell;
      const z = (gz + 0.15 + h2 * 0.7) * band.cell;
      const rd = field.dist(x, z);
      if (rd < band.from || rd >= band.to) continue;
      const h = groundAt(track, x, z, rd);
      if (h < sea + 1.0) continue; // the sea, the lakes and the coves
      if (h < (land.waterAt(x, z) ?? -Infinity) + 0.6) continue; // a river, a pond or a tarn
      const e = 1.6;
      const slope = Math.hypot(groundAt(track, x + e, z, rd) - h, groundAt(track, x, z + e, rd) - h) / e; // rise over run
      const biome = land.biome(x, z);
      const kind = kit.pick(biome, x, z, h, slope, hash2(gx * 31 + b, gz * 17 + seed), rd);
      if (!kind) continue;
      const v = hash2(gx * 101 - b, gz * 7 + 3);
      const scale = kit.scale(kind, v, band.far);
      const stretch = 0.85 + hash2(gz * 19, gx * 23 + b) * 0.35;
      const radius = kit.radius[kind] * scale;
      const item: SceneryItem = {
        kind, x, z, y: h - kit.drop(kind, scale, slope, biome),
        rot: hash2(gx * 5 + 1, gz * 9 - 2) * Math.PI * 2, scale, stretch, tint: hash2(gx * 41, gz * 43 + b), radius, far: band.far,
      };
      if (props.length && blocked(x, z, radius)) continue;
      // keep clear of the road and the glide lines, with a margin to spare
      if (rd < 90 + radius) {
        if (itemClearance(track, item) < SCENERY_CLEARANCE + PLACE_MARGIN) continue;
      } else if (track.gates.length && glideDistance(track, x, z) - radius - GLIDE_HALF_WIDTH < SCENERY_CLEARANCE + PLACE_MARGIN) continue;
      items.push(item);
    }
  }
  return items;
}
