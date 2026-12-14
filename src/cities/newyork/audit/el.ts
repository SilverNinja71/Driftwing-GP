// P3's El and quay checks (CITY.md 6.2, 7.1): empty = fine. Never imported by game code.
//  1. every part of the El within 12.6 m (plan) of a glide segment stays >= 10 m under the line;
//  2. no El part over either route's corridor (asphalt + shoulder) is lower than road + 4.8 m, or
//     lower than road + 16 m inside a ramp's flight zone;
//  3. no bollard of the quays stands in a race corridor.

import { Track, glideShape, type WingGate } from '../../../world/track';
import { rampFlightZones } from '../../../world/placements';
import { ROUTES } from '../routes';
import { elParts, type ElPart } from '../art/el';
import { quayRuns, quayBollards } from '../art/quays';

const GLIDE_R = 12.6, GLIDE_UNDER = 10, ROAD_CLEAR = 4.8, FLIGHT_CLEAR = 16;

/** Where (x, z) falls along a glide's ground track (as scripts/check-world.ts): how far off it and
 *  the line's height at its projection. */
function alongGlide(g: WingGate, x: number, z: number) {
  const ax = g.start[0], az = g.start[2];
  const dx = g.target[0] - ax, dz = g.target[2] - az;
  const l2 = dx * dx + dz * dz;
  const t = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
  const off = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
  return { off, y: g.start[1] + (g.target[1] - g.start[1]) * t + g.apex * glideShape(t) };
}

/** The smallest height of the line over the part's top, over footprint points (0.5 m grid) within
 *  12.6 m of the segment (Infinity when none is). */
function glideMargin(g: WingGate, p: ElPart) {
  let best = Infinity;
  const nx = Math.max(1, Math.ceil((p.x1 - p.x0) / 0.5)), nz = Math.max(1, Math.ceil((p.z1 - p.z0) / 0.5));
  // quick reject: the footprint's centre is far from the line
  const c = alongGlide(g, (p.x0 + p.x1) / 2, (p.z0 + p.z1) / 2);
  if (c.off > GLIDE_R + Math.hypot(p.x1 - p.x0, p.z1 - p.z0)) return best;
  for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
    const a = alongGlide(g, p.x0 + (p.x1 - p.x0) * (i / nx), p.z0 + (p.z1 - p.z0) * (j / nz));
    if (a.off <= GLIDE_R) best = Math.min(best, a.y - p.y1);
  }
  return best;
}

export function audit(): string[] {
  const out: string[] = [];
  const tracks = Object.values(ROUTES).map((r) => new Track(r()));
  const parts = elParts(tracks);

  // 1. glide lines (check-world's under-glide rule): every footprint point within 12.6 m of a
  // glide segment keeps the part's top 10 m under the line where that point projects onto it
  for (const t of tracks) {
    for (const g of t.gates) {
      for (const p of parts) {
        const m = glideMargin(g, p);
        if (m < GLIDE_UNDER) out.push(`${t.def.id}: El ${p.what} at (${p.x0.toFixed(1)}..${p.x1.toFixed(1)}, ${p.z0.toFixed(1)}..${p.z1.toFixed(1)}) tops ${p.y1.toFixed(2)}, only ${m.toFixed(2)} m under the glide line`);
      }
    }
  }

  // 2. corridors: sample across each road (1 m steps) and test every part's footprint
  for (const t of tracks) {
    const zones = rampFlightZones(t.def);
    const inZone = (s: number) => zones.some((zn) => (s >= zn.from && s <= zn.to) || (t.closed && s + t.length >= zn.from && s + t.length <= zn.to));
    for (let i = 0; i < t.n; i++) {
      if (t.x[i] > -600 || t.x[i] < -680) continue; // the El's strip (x -654.6 .. -625.4)
      const w = t.halfW[i] + t.shoulder;
      const need = inZone(t.sAt(i)) ? FLIGHT_CLEAR : ROAD_CLEAR;
      for (let lat = -w; lat <= w + 1e-6; lat += 1) {
        const x = t.x[i] + t.rx[i] * lat, z = t.z[i] + t.rz[i] * lat;
        const ry = t.y[i];
        for (const p of parts) {
          if (x < p.x0 || x > p.x1 || z < p.z0 || z > p.z1) continue;
          if (p.y1 < ry - 0.5) continue; // under the road
          if (p.y0 < ry + need) out.push(`${t.def.id} s ${t.sAt(i).toFixed(0)} lat ${lat.toFixed(1)}: El ${p.what} bottom ${p.y0.toFixed(2)} over road ${ry.toFixed(2)} (needs +${need})`);
        }
      }
    }
  }

  // 3. bollards
  const runs = quayRuns(tracks);
  for (const [x, z] of quayBollards(tracks, runs)) {
    for (const t of tracks) {
      for (let i = 0; i < t.n; i++) {
        if (Math.hypot(t.x[i] - x, t.z[i] - z) < t.halfW[i] + t.shoulder) out.push(`${t.def.id}: quay bollard at (${x.toFixed(1)}, ${z.toFixed(1)}) in the corridor`);
      }
    }
  }
  return [...new Set(out)];
}

/** Numbers the notes quote: the tightest margins found (for the decisions file). */
export function margins() {
  const tracks = Object.values(ROUTES).map((r) => new Track(r()));
  const parts = elParts(tracks);
  let glide = Infinity, road = Infinity;
  for (const t of tracks) {
    for (const g of t.gates) for (const p of parts) glide = Math.min(glide, glideMargin(g, p));
    for (let i = 0; i < t.n; i++) {
      for (const p of parts) {
        if (t.x[i] < p.x0 || t.x[i] > p.x1 || t.z[i] < p.z0 || t.z[i] > p.z1 || p.y1 < t.y[i]) continue;
        road = Math.min(road, p.y0 - t.y[i]);
      }
    }
  }
  return { glide, road, parts: parts.length, runs: quayRuns(tracks).length };
}
