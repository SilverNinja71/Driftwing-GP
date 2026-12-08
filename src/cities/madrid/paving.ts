// Madrid's streets, read off the building fabric for the ground paint (land.ts ground()): how far a
// point is from the nearest building, and whether it lies in a block's courtyard. Built once, lazily,
// on a 2 m grid over the fabric (a distance transform of the footprints, then the open ground split
// into connected pieces on a 4 m grid: the small enclosed ones are courtyards). Pure TS (no three.js).
// The layout imports land.ts, and land.ts imports this file: a cycle that is safe because nothing here
// (or in the layout) runs at load. Madrid's routes.ts must load before land.ts (madrid/index.ts and
// the layout both import it first), as routes.ts reads `land` when it loads.

import { fabricLayout } from './art/blocks/layout';

const CELL = 2;
const X0 = -1120, Z0 = -2020, X1 = 1300, Z1 = 840;
const NX = Math.ceil((X1 - X0) / CELL) + 1, NZ = Math.ceil((Z1 - Z0) / CELL) + 1;
/** the courtyard grid: every other cell (4 m) */
const MX = Math.floor((NX + 1) / 2), MZ = Math.floor((NZ + 1) / 2);
/** the distance field's ceiling (m) */
const FAR = 60;
/** open ground narrower than twice this (m) between buildings seals the courtyards' gaps */
const SEAL = 3.2;
/** an enclosed open piece smaller than this (m²) is a courtyard */
const COURTYARD_AREA = 9000;

let dist: Float32Array | null = null;
let court: Uint8Array | null = null;

function build() {
  const D = new Float32Array(NX * NZ).fill(FAR);
  const { buildings, churches } = fabricLayout();
  // the footprints (rotated rectangles) rasterized as zero distance
  for (const r of [...buildings, ...churches]) {
    const c = Math.cos(r.yaw), s = Math.sin(r.yaw);
    const ex = Math.abs(c) * r.hw + Math.abs(s) * r.hd, ez = Math.abs(s) * r.hw + Math.abs(c) * r.hd;
    const i0 = Math.max(0, Math.floor((r.x - ex - X0) / CELL)), i1 = Math.min(NX - 1, Math.ceil((r.x + ex - X0) / CELL));
    const j0 = Math.max(0, Math.floor((r.z - ez - Z0) / CELL)), j1 = Math.min(NZ - 1, Math.ceil((r.z + ez - Z0) / CELL));
    for (let j = j0; j <= j1; j++) {
      const dz = Z0 + j * CELL - r.z;
      for (let i = i0; i <= i1; i++) {
        const dx = X0 + i * CELL - r.x;
        // three's rotation.y: local x = dx cos + ... (the inverse rotation)
        const lx = dx * c - dz * s, lz = dx * s + dz * c;
        if (Math.abs(lx) <= r.hw + 0.5 && Math.abs(lz) <= r.hd + 0.5) D[j * NX + i] = 0;
      }
    }
  }
  // two-pass chamfer distance (3x3, weights CELL and CELL√2): within a few per cent of Euclidean
  const a = CELL, b = CELL * Math.SQRT2;
  for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
    const k = j * NX + i;
    let v = D[k];
    if (v === 0) continue;
    if (i > 0) v = Math.min(v, D[k - 1] + a);
    if (j > 0) {
      v = Math.min(v, D[k - NX] + a);
      if (i > 0) v = Math.min(v, D[k - NX - 1] + b);
      if (i < NX - 1) v = Math.min(v, D[k - NX + 1] + b);
    }
    D[k] = v;
  }
  for (let j = NZ - 1; j >= 0; j--) for (let i = NX - 1; i >= 0; i--) {
    const k = j * NX + i;
    let v = D[k];
    if (v === 0) continue;
    if (i < NX - 1) v = Math.min(v, D[k + 1] + a);
    if (j < NZ - 1) {
      v = Math.min(v, D[k + NX] + a);
      if (i < NX - 1) v = Math.min(v, D[k + NX + 1] + b);
      if (i > 0) v = Math.min(v, D[k + NX - 1] + b);
    }
    D[k] = v;
  }
  // the open ground (more than SEAL from any building) in connected pieces on a 4 m grid; a small
  // piece that never reaches the grid's edge is a courtyard (its band along the walls stays pavement)
  const C = new Uint8Array(MX * MZ);
  const seen = new Uint8Array(MX * MZ);
  const queue = new Int32Array(MX * MZ);
  const open = (k: number) => D[2 * Math.floor(k / MX) * NX + 2 * (k % MX)] > SEAL;
  for (let start = 0; start < MX * MZ; start++) {
    if (seen[start] || !open(start)) continue;
    let head = 0, tail = 0, edge = false;
    queue[tail++] = start; seen[start] = 1;
    while (head < tail) {
      const k = queue[head++];
      const i = k % MX, j = (k - i) / MX;
      if (i === 0 || j === 0 || i === MX - 1 || j === MZ - 1) { edge = true; continue; }
      for (let m = 0; m < 4; m++) {
        const n = m === 0 ? k - 1 : m === 1 ? k + 1 : m === 2 ? k - MX : k + MX;
        if (!seen[n] && open(n)) { seen[n] = 1; queue[tail++] = n; }
      }
    }
    if (!edge && tail * 16 < COURTYARD_AREA) for (let q = 0; q < tail; q++) C[queue[q]] = 1;
  }
  dist = D; court = C;
}

export interface PavingSample {
  /** distance to the nearest building or church footprint (m, up to 60) */
  d: number;
  /** 0..1: how much of the point lies in a block's courtyard */
  court: number;
}

/** What the fabric says about the ground at (x, z) (bilinear on the 2 m grid). */
export function pavingAt(x: number, z: number, o: PavingSample): PavingSample {
  if (!dist) build();
  const fx = (x - X0) / CELL, fz = (z - Z0) / CELL;
  if (fx < 0 || fz < 0 || fx >= NX - 1 || fz >= NZ - 1) { o.d = FAR; o.court = 0; return o; }
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
  const k = j * NX + i;
  const D = dist!, C = court!;
  o.d = (D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[k + NX] * (1 - u) + D[k + NX + 1] * u) * v;
  const gx = Math.min(fx / 2, MX - 1.001), gz = Math.min(fz / 2, MZ - 1.001);
  const a = Math.floor(gx), b = Math.floor(gz), p = gx - a, q = gz - b, m = b * MX + a;
  o.court = (C[m] * (1 - p) + C[m + 1] * p) * (1 - q) + (C[m + MX] * (1 - p) + C[m + MX + 1] * p) * q;
  return o;
}
