// New York art module: quays (P3). The bulkhead wall kit (CITY.md 4; LAYOUT 3): granite courses
// from the river bed (y -9) to the street (5), a coping stone and iron bollards every 8 m, along
// every shore polyline (land.ts) within about 60 m of either race road: Wharf Road, the Ferry Slip,
// the Quay, Dock Street at the canal, River Drive. The wall faces the water and hides the
// terrain's bulkhead step. Into the L0 tiles; about 30 triangles per 8 m.

import type { Track } from '../../../world/track';
import { MANHATTAN_SHORE, BROOKLYN_SHORE, STREET_Y } from '../land';
import type { ArtModule, Kit, PartOpts } from './core';

/** One straight run of wall: from a to b (plan), the water on the side `wx, wz` (unit). */
export interface QuayRun { ax: number; az: number; bx: number; bz: number; wx: number; wz: number }

const NEAR = 60; // m from a road sample
const PIECE = 8; // m: the test step and the bollard spacing
const RUN = 40; // m: the longest single wall run (one tile each)

function nearAny(tracks: Track[], x: number, z: number, r: number): boolean {
  for (const t of tracks) {
    for (let i = 0; i < t.n; i++) {
      const dx = t.x[i] - x, dz = t.z[i] - z;
      if (Math.abs(dx) < r && Math.abs(dz) < r && dx * dx + dz * dz < r * r) return true;
    }
  }
  return false;
}

/** Inside either route's race corridor (half width + shoulder + margin)? */
function inCorridor(tracks: Track[], x: number, z: number, margin: number): boolean {
  for (const t of tracks) {
    for (let i = 0; i < t.n; i++) {
      const dx = t.x[i] - x, dz = t.z[i] - z;
      if (Math.abs(dx) > 30 || Math.abs(dz) > 30) continue;
      if (Math.hypot(dx, dz) < t.halfW[i] + t.shoulder + margin) return true;
    }
  }
  return false;
}

/** The wall runs near either road (pure). */
export function quayRuns(tracks: Track[]): QuayRun[] {
  const out: QuayRun[] = [];
  const walk = (pl: [number, number][], landOnRight: boolean) => {
    for (let i = 1; i < pl.length; i++) {
      const [ax, az] = pl[i - 1], [bx, bz] = pl[i];
      const L = Math.hypot(bx - ax, bz - az);
      const dx = (bx - ax) / L, dz = (bz - az) / L;
      // right of travel is (-dz, dx)
      const wx = landOnRight ? dz : -dz, wz = landOnRight ? -dx : dx;
      const n = Math.max(1, Math.ceil(L / PIECE));
      let from = -1;
      const flush = (to: number) => {
        // split [from, to] pieces into runs of at most RUN m
        const per = Math.max(1, Math.floor(RUN / (L / n)));
        for (let k = from; k < to; k += per) {
          const k1 = Math.min(to, k + per);
          out.push({ ax: ax + dx * (L * k / n), az: az + dz * (L * k / n), bx: ax + dx * (L * k1 / n), bz: az + dz * (L * k1 / n), wx, wz });
        }
      };
      for (let k = 0; k < n; k++) {
        const m = (k + 0.5) / n;
        const near = nearAny(tracks, ax + (bx - ax) * m, az + (bz - az) * m, NEAR);
        if (near && from < 0) from = k;
        if (!near && from >= 0) { flush(k); from = -1; }
      }
      if (from >= 0) flush(n);
    }
  };
  walk(MANHATTAN_SHORE, true);
  walk(BROOKLYN_SHORE, false);
  return out;
}

/** Bollard spots along the runs (every 8 m on the coping), clear of both race corridors (pure). */
export function quayBollards(tracks: Track[], runs: QuayRun[]): [number, number][] {
  const out: [number, number][] = [];
  for (const r of runs) {
    const L = Math.hypot(r.bx - r.ax, r.bz - r.az);
    for (let s = PIECE / 2; s < L; s += PIECE) {
      const x = r.ax + (r.bx - r.ax) * (s / L) - r.wx * 0.55, z = r.az + (r.bz - r.az) * (s / L) - r.wz * 0.55;
      if (!inCorridor(tracks, x, z, 0.6)) out.push([x, z]);
    }
  }
  return out;
}

// the courses, bottom to top: [y0, y1, colour]
const COURSES: [number, number, string][] = [
  [-9.6, -0.7, '#2b322e'], // under the water: dark and weedy
  [-0.7, 0.6, '#3e4440'], // the tide band
  [0.6, 1.5, '#6f6d66'],
  [1.5, 2.4, '#7d7a71'],
  [2.4, 3.3, '#6a6861'],
  [3.3, 4.2, '#7b786f'],
  [4.2, 4.75, '#6d6b64'],
];

function wall(k: Kit, r: QuayRun) {
  // the face stands 0.15 m out over the water; wound so its normal points at the water
  const o = 0.15;
  const ax = r.ax + r.wx * o, az = r.az + r.wz * o, bx = r.bx + r.wx * o, bz = r.bz + r.wz * o;
  // (b - a) x up points right of a->b; we want it on the water side
  const flip = (bz - az) * r.wx - (bx - ax) * r.wz > 0;
  const [px, pz, qx, qz] = flip ? [bx, bz, ax, az] : [ax, az, bx, bz];
  for (const [y0, y1, colour] of COURSES) {
    k.quad({ x: px, y: y0, z: pz }, { x: qx, y: y0, z: qz }, { x: qx, y: y1, z: qz }, { x: px, y: y1, z: pz }, { colour, rough: y1 < 0.7 ? 0.5 : 0.85 });
  }
  // the coping: 1.9 m deep, its lip 0.35 m over the water, its top just above the street
  const L = Math.hypot(r.bx - r.ax, r.bz - r.az);
  const cx = (r.ax + r.bx) / 2 - r.wx * 0.6, cz = (r.az + r.bz) / 2 - r.wz * 0.6;
  const yaw = Math.atan2(r.bx - r.ax, r.bz - r.az);
  k.box(1.9, STREET_Y + 0.1 - 4.75, L + 0.3, cx, 4.75, cz, yaw, { colour: '#8d8a80', rough: 0.8 }, true);
}

const BOLLARD: PartOpts = { colour: '#23262a', rough: 0.45, metal: 0.6 };

export const quays: ArtModule = (c) => {
  const tracks = Object.values(c.tracks);
  const runs = quayRuns(tracks);
  for (const r of runs) wall(c.tiles.nearAt((r.ax + r.bx) / 2, (r.az + r.bz) / 2), r);
  for (const [x, z] of quayBollards(tracks, runs)) {
    const k = c.tiles.nearAt(x, z);
    k.box(0.42, 0.6, 0.42, x, STREET_Y + 0.1, z, 0, BOLLARD);
    k.box(0.56, 0.12, 0.56, x, STREET_Y + 0.7, z, 0, BOLLARD);
  }
  return [];
};
