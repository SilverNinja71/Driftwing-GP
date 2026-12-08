// The Hollow and the Lianas (CITY.md 8.4, 8.5), ported from lm/arch.ts's hollow and lianaArch.
// - The Hollow: the hollow butt of a fallen giant lying along x over both routes (sprint 674-710,
//   circuit 584-620), rebuilt at inner r 15 / outer r 17 round an axis at y 8 so its inside stays
//   16 m over the Hollow Jump's flight. The west mouth keeps its splinter teeth; the east mouth, where
//   the flight enters, has a torn root-plate rim and five butt flanges.
// - The Lianas: nine curtains 34 m apart on the sprint's last run (3,120-3,440), fig-bark posts beyond
//   the wall line, a branch across about 13 m up and lianas hanging to 4.5-7 m over the lanes.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Part, Kit, Lod, DistrictId } from './core';
import { CELL, V, hash, rng } from './core';
import { put, COL, tubeG, cylG, blobG, cardsG, sagP, sampleAt } from './spans';
import { HOLLOW, ROOT_FINS } from '../places';

// ------------------------------------------------------------------ the Hollow

/** The Hollow's frame (CITY.md 8.4). */
export const HOLLOW_GEO = {
  // the axis stands 0.4 m over places.ts's 8: the circuit banks its road up to 5.56 m on its right edge
  // at 616-620, which leaves 15.74 m under r 15 round y 8 (CITY.md 8.4 asks 16)
  x0: HOLLOW.x0, x1: HOLLOW.x1, cx: HOLLOW.x, axisY: HOLLOW.y + 0.4, cz: HOLLOW.z, rIn: HOLLOW.inner, rOut: HOLLOW.outer,
  /** the shells' arc: from just under the horizontal on each side, over the top (rad) */
  a0: -0.42,
  a1: Math.PI + 0.42,
};

/** A butt flange (the root-fin recipe), as P1 wrote it into ROOT_FINS: its middle (x, z), yaw (it runs
 *  along (cos yaw, -sin yaw)), length and height at the shell. A standing flange's root reaches back
 *  into the shell's foot (r0 from the axis); the one up the shell's top runs west from the mouth. */
export interface Flange { x: number; side: 1 | -1 | 0; r0: number; R: number; h: number; meander: number }

/** The five flanges at the east mouth, from ROOT_FINS: two north, two south, one up the shell's top. */
export const FLANGES: Flange[] = ROOT_FINS.filter((f) => f.flange).map((f, k) => {
  const meander = [1.0, -0.8, -1.0, 0.7, 0.5][k % 5];
  if (f.onShell) return { x: f.x + f.len / 2, side: 0 as const, r0: 0, R: f.len, h: f.h, meander };
  const side = f.z > HOLLOW.z ? 1 as const : -1 as const;
  const d = Math.abs(f.z - HOLLOW.z);
  return { x: f.x, side, r0: 16.2, R: d + f.len / 2, h: f.h, meander };
});

/** A thin sinuous wall (lm/geo.ts's fin) from (r0 along dir) out to R, `h` tall at its root, its
 *  base `base` below y 0 of its frame, falling to the ground with a concave edge. */
function finG(dirx: number, dirz: number, r0: number, R: number, h: number, meander: number, t0: number, t1: number, K: number, base: number) {
  const pos: number[] = [], idx: number[] = [];
  const px = -dirz, pz = dirx;
  for (let i = 0; i < K; i++) {
    const u = i / (K - 1);
    const d = r0 + (R - r0) * u;
    const m = meander * Math.sin(Math.PI * u * 1.25);
    const cx = dirx * d + px * m, cz = dirz * d + pz * m;
    const top = h * Math.pow(1 - u, 1.9) + 0.35;
    const t = (t0 + (t1 - t0) * u) / 2;
    const sl = (meander * Math.cos(Math.PI * u * 1.25) * Math.PI * 1.25) / (R - r0);
    let sx = px - dirx * sl, sz = pz - dirz * sl;
    const l = Math.hypot(sx, sz); sx /= l; sz /= l;
    pos.push(cx - sx * t, -base, cz - sz * t, cx - sx * t, top - t * 0.8, cz - sz * t, cx, top, cz, cx + sx * t, top - t * 0.8, cz + sz * t, cx + sx * t, -base, cz + sz * t);
  }
  for (let i = 0; i < K - 1; i++) for (let k = 0; k < 4; k++) {
    const a = i * 5 + k, b = a + 1, c = a + 5, d = a + 6;
    idx.push(a, c, b, b, c, d);
  }
  const e = (K - 1) * 5;
  idx.push(e, e + 1, e + 4, e + 1, e + 3, e + 4, e + 1, e + 2, e + 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A flange's geometry in world coordinates, standing on the ground (or riding the shell's top). */
export function flangeGeo(f: Flange, ground: (x: number, z: number) => number, lod: Lod) {
  const H = HOLLOW_GEO;
  const K = lod === 0 ? 8 : 3;
  if (f.side === 0) {
    // up the outer shell's top, running west from the mouth: its base sits 0.6 m into the shell
    const g = finG(-1, 0, 0, f.R, f.h, f.meander, 1.6, 0.5, K, 0.6);
    return g.translate(f.x, H.axisY + H.rOut - 0.3, H.cz);
  }
  const gy = ground(f.x, H.cz + f.side * (f.r0 + f.R) / 2);
  const g = finG(0, f.side, f.r0, f.R, f.h, f.meander, 1.4, 0.4, K, 1.2);
  return g.translate(f.x, gy, H.cz);
}

/** The Hollow's shell, inner (facing in) or outer, with rot holes at LOD 0. */
function shellG(r: number, inside: boolean, segA: number, segL: number, holes: Set<string>) {
  const H = HOLLOW_GEO, L = H.x1 - H.x0;
  const pos: number[] = [], idx: number[] = [];
  for (let i = 0; i <= segL; i++) for (let j = 0; j <= segA; j++) {
    const a = H.a0 + (H.a1 - H.a0) * (j / segA), x = H.x0 + (L * i) / segL;
    // the inner shell's vertices sit out by 1/cos(half a segment), so its flat panels never dip inside r
    const bump = inside ? 1 / Math.cos((H.a1 - H.a0) / segA / 2) : 1 + 0.035 * Math.sin(j * 1.7 + i * 2.3) + 0.02 * Math.sin(j * 5.1);
    pos.push(x, H.axisY + Math.sin(a) * r * bump, H.cz + Math.cos(a) * r * bump);
  }
  for (let i = 0; i < segL; i++) for (let j = 0; j < segA; j++) {
    if (holes.has(`${i},${j}`)) continue;
    const a = i * (segA + 1) + j, b = a + 1, c = a + segA + 1, d = c + 1;
    if (inside) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A broken end: the annulus between the shells, with splinter teeth (west) or a torn root-plate
 *  rim reaching out past the outer shell (east). */
function endG(e: 1 | -1, segA: number, teeth: boolean, rim: boolean) {
  const H = HOLLOW_GEO;
  const x = e > 0 ? H.x1 : H.x0;
  const pos: number[] = [], idx: number[] = [];
  for (let j = 0; j <= segA; j++) {
    const a = H.a0 + (H.a1 - H.a0) * (j / segA);
    const tooth = teeth && j % 2 ? 1.5 + 2.5 * hash(j, e) : 0;
    const out = rim ? H.rOut + 1.2 + 2.3 * hash(j * 3.1, 7) : H.rOut;
    const back = rim ? -0.8 * hash(j, 11) : tooth;
    pos.push(x + e * tooth * 0.5, H.axisY + Math.sin(a) * H.rIn, H.cz + Math.cos(a) * H.rIn, x + e * back, H.axisY + Math.sin(a) * out, H.cz + Math.cos(a) * out);
  }
  for (let j = 0; j < segA; j++) {
    const a = j * 2;
    if (e > 0) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The Hollow at a LOD (world coordinates). */
export function buildHollow(kit: Kit, ground: (x: number, z: number) => number, lod: Lod) {
  const H = HOLLOW_GEO, L = H.x1 - H.x0;
  const R = rng(9);
  const segA = lod === 0 ? 28 : lod === 1 ? 16 : 10, segL = lod === 0 ? 8 : 3;
  const holes = new Set(lod === 0 ? ['3,13', '4,15', '5,12', '6,16'] : []);
  const barkOut = (x: number, y: number, _z: number, _nx: number, ny: number) =>
    ny > 0.45 ? (hash(Math.round(x), Math.round(y)) > 0.4 ? COL.moss : COL.mossDark) : hash(Math.round(x * 0.5), Math.round(y)) > 0.8 ? '#7a7a62' : '#8a8272';
  put(kit, 'solid', shellG(H.rOut, false, segA, segL, holes), barkOut, CELL.kapok);
  put(kit, 'solid', shellG(H.rIn, true, segA, segL, holes), (_x, y) => (y < H.axisY - 1 ? '#3a2e22' : '#5a4632'), CELL.log);
  put(kit, 'solid', endG(-1, segA, lod === 0, false), COL.logEnd, CELL.endGrain);
  put(kit, 'solid', endG(1, segA, false, true), (_x, y) => (y < H.axisY + 4 ? '#5a3a24' : '#6d5a44'), CELL.endGrain);
  if (lod === 2) return;
  for (const f of FLANGES) put(kit, 'solid', flangeGeo(f, ground, lod), COL.kapokDark, CELL.kapok, undefined, undefined, undefined, 0.6);
  if (lod > 0) return;
  // bracket fungi: 12 inside, low on the walls beside the road (they glow at night), 12 outside
  for (let i = 0; i < 24; i++) {
    const inside = i % 2 === 1;
    const side = R() < 0.5 ? 0 : 1;
    const a = inside ? (side ? Math.PI - 0.26 - R() * 0.45 : 0.26 + R() * 0.45) : H.a0 + 0.3 + R() * (H.a1 - H.a0 - 0.6);
    const x = H.x0 + 1 + R() * (L - 2), r = inside ? H.rIn - 0.05 : H.rOut + 0.1;
    const f = new THREE.CircleGeometry(0.6 + R() * 0.5, 6, 0, Math.PI).rotateX(-Math.PI / 2);
    // the half disc's flat edge against the wall, its round edge out into the air
    const outward = inside ? -1 : 1;
    f.rotateY(Math.cos(a) * outward > 0 ? Math.PI / 2 : -Math.PI / 2);
    f.translate(x, H.axisY + Math.sin(a) * r, H.cz + Math.cos(a) * r);
    put(kit, 'solid', f, inside ? '#d8d0a8' : '#c88a3a', CELL.fungus, undefined, undefined, inside ? CELL.glowFungus : undefined);
    if (inside && i % 4 === 1) kit.glow('fungus', V(x, H.axisY + Math.sin(a) * (r - 0.4), H.cz + Math.cos(a) * (r - 0.4)), 1.6);
  }
  // ferns on the back and three saplings: a nurse log
  for (let i = 0; i < 30; i++) {
    const a = 0.9 + R() * 1.3, x = H.x0 + R() * L;
    // none over the rot holes: from inside their cards would show through as pale patches
    if (Math.abs(x - H.cx) < 11 && a > 1.25 && a < 2.05) continue;
    for (const g of cardsG([x, H.axisY + Math.sin(a) * (H.rOut + 0.4), H.cz + Math.cos(a) * (H.rOut + 0.4)], [0.2, 0.2, 0.2], 1, 2.2, R)) {
      put(kit, 'leaf', g, COL.mossDark, CELL.leafFern, undefined, 0.3);
    }
  }
  for (let s = 0; s < 3; s++) {
    const x = H.cx - 10 + s * 9, z = H.cz + 1.5 - s, y = H.axisY + H.rOut - 0.3;
    put(kit, 'solid', cylG(0.12, 0.2, 6, 5, x, y, z), '#5b4a3a', CELL.log);
    put(kit, 'leaf', blobG(1, [2.2, 1.6, 2.2], [x, y + 6.5, z], 0.3), '#4c7a2c', CELL.leafFill, undefined, 0.4);
  }
}

// ------------------------------------------------------------------ the Lianas

export const LIANA = { first: 3130, spacing: 34, count: 9, faceBeyondWall: 2.85, postR: 1.7, clear: 10, tipMin: 4.5, tipMax: 7 };

/** Where each curtain stands: its sample and its posts' centres (lateral, from the centre line). */
export function lianaSites(track: Track) {
  const out: { s: number; i: number; half: number }[] = [];
  for (let k = 0; k < LIANA.count; k++) {
    const s = LIANA.first + LIANA.spacing * k;
    const i = sampleAt(track, s);
    out.push({ s, i, half: track.wallOffset(i) + LIANA.faceBeyondWall + LIANA.postR });
  }
  return out;
}

/** One curtain at a LOD, in world coordinates: two posts, the branch, the lianas and their leaves. */
export function buildLiana(kit: Kit, track: Track, site: { s: number; i: number; half: number }, lod: Lod, seed: number) {
  const R = rng(seed);
  const l = (lod === 2 ? 1 : lod) as Lod;
  const i = site.i, roadY = track.y[i];
  const corridor = track.halfW[i] + track.shoulder;
  const ends: THREE.Vector3[] = [];
  for (const side of [-1, 1]) {
    const p = track.pointAt(i, side * site.half);
    const g = track.def.land.height(p.x, p.z);
    const h = roadY + 29 - (g - 1);
    put(kit, 'solid', cylG(1.3, 1.7, h, l === 0 ? 9 : 6, p.x, g - 1, p.z), COL.fig, CELL.fig);
    ends.push(V(p.x, roadY + LIANA.clear + 4, p.z));
  }
  const br = sagP(ends[0], ends[1], -2.5, l === 0 ? 10 : 4);
  put(kit, 'solid', tubeG(br, 1.0, l === 0 ? 7 : 5), COL.fig, CELL.fig, undefined, undefined, undefined, 0.55);
  const n = l === 0 ? 12 : 6;
  const rx = track.rx[i], rz = track.rz[i];
  for (let k = 0; k < n; k++) {
    const t = 0.08 + (k / (n - 1)) * 0.84;
    const top = br[Math.round(t * (br.length - 1))].clone();
    top.y -= 0.8;
    const lat = (t - 0.5) * 2 * site.half + (R() - 0.5) * 1.5;
    let tipY: number;
    if (Math.abs(lat) <= corridor + 0.5) tipY = roadY + LIANA.tipMin + R() * (LIANA.tipMax - LIANA.tipMin);
    else {
      const q = track.pointAt(i, lat);
      tipY = Math.max(track.def.land.height(q.x, q.z) + 0.3, roadY - 3);
    }
    const along = (R() - 0.5) * 2;
    const bottom = V(track.x[i] + rx * lat + track.tx[i] * along, tipY, track.z[i] + rz * lat + track.tz[i] * along);
    const mid = top.clone().lerp(bottom, 0.5).add(V((R() - 0.5) * 0.8, 0, (R() - 0.5) * 0.8));
    const g = tubeG([top, mid, bottom], [0.12, 0.1, 0.07], 3);
    // the leaf material sways a whole piece alike: half way, so the top stays near the branch
    put(kit, 'leaf', g, '#4a4a2a', CELL.leafFill, undefined, 0.5);
    if (l === 0) for (let j = 0; j < 3; j++) {
      const f = 0.25 + j * 0.3;
      const q = top.clone().lerp(bottom, f);
      for (const c of cardsG([q.x, q.y, q.z], [0.2, 0.2, 0.2], 1, 1.6, R)) {
        put(kit, 'leaf', c, '#3f6a2a', CELL.leafHeart, undefined, 0.3 + f * 0.5);
      }
    }
  }
}

/** Which district the Lianas fall in (by their middle's position; CITY.md 3.4's bounds). */
function lianaDistrict(): DistrictId {
  return 'causeway';
}

/** The Hollow (both routes) and the Lianas (the sprint), as district parts. */
export function arches(): Part[] {
  return [
    {
      id: 'hollow',
      district: 'creek',
      cls: 'large',
      build(lod: Lod, kit: Kit, track: Track) {
        buildHollow(kit, (x, z) => track.def.land.height(x, z), lod);
      },
    },
    {
      id: 'lianas',
      district: lianaDistrict(),
      cls: 'large',
      routes: ['amazon-canopy'],
      build(lod: Lod, kit: Kit, track: Track) {
        if (track.def.id !== 'amazon-canopy') return;
        lianaSites(track).forEach((site, k) => buildLiana(kit, track, site, lod, k % 2 ? 2 : 5));
      },
    },
  ];
}
