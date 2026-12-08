// The horizon fill (CITY.md §8.4, LAYOUT §4.4): addSkyline pieces drawn only beyond the scenery
// distance, in the skyline haze material. The whole city's roofline as coarse blocks with campanili
// (Cannaregio, Castello, Dorsoduro, the Giudecca and San Giorgio: near the camera the fabric stands
// in for them, so they cover the whole city), the Lido's line of villas and hotels, the mainland's
// low town and sheds, and the lagoon islets. The far greenery (umbrella pines) is P6's. Each 1 km
// sector is one piece, so the skyline batch's sectors match. ATMOSPHERE §5.4's colours. P4b's file.

import * as THREE from 'three';
import type { BuildCtx } from '../contract';
import { canalYaw, fabricIndex, hash3, isFabric, lmObb, obbOverlap, type Obb } from '../../fabricLayout';
import { CITY, GIUDECCA, ISLETS, LIDO, MAINLAND, SAN_GIORGIO, inPoly } from '../../region';
import { VILLA_PARK } from '../../land';
import { LM, MAINLAND_Y, OPEN_ZONES, QUAY_Y, VOLO_LINES, voloDist } from '../../places';
import { GeoWriter, WHITE, frame, rgb } from './fabric-geo';

const SECTOR = 1000;
const WALLS = ['#c8a070', '#d4a090', '#e7e0d0'].map(rgb);

/** Every LM box + 4 m: the heroes and named buildings draw their own far shapes. */
const LM_OBBS: Obb[] = Object.values(LM).map((b) => lmObb(b, 4));

export const skylineStats = { blocks: 0, towers: 0, tris: 0 };

export function buildSkyline(ctx: BuildCtx) {
  const ix = fabricIndex(ctx.track);
  const sectors = new Map<string, GeoWriter>();
  const writer = (x: number, z: number) => {
    const k = `${Math.floor(x / SECTOR)}:${Math.floor(z / SECTOR)}`;
    let g = sectors.get(k);
    if (!g) sectors.set(k, (g = new GeoWriter()));
    return g;
  };
  const free = (o: Obb, r: number) => {
    if (LM_OBBS.some((b) => obbOverlap(o, b))) return false;
    // off this route's road (a far block must never stand on the asphalt ahead) and the Volo
    if (ix.gap(o.x, o.z, r, 10) < 6) return false;
    return !VOLO_LINES.some((l) => voloDist(l, o.x, o.z) < r + 30);
  };
  let blocks = 0, towers = 0;
  const block = (x: number, z: number, w: number, d: number, rot: number, h: number, y: number, k: number, flat = false) => {
    const g = writer(x, z), f = frame(x, 0, z, rot);
    const rise = flat ? 0 : Math.min(3, h * 0.18);
    const col = WALLS[Math.floor(hash3(x, z, k) * WALLS.length) % WALLS.length];
    g.walls(f, w / 2, d / 2, y - 0.5, y + h - rise, y, 'SW_PLASTER', col);
    if (flat) g.top(f, w / 2, d / 2, y + h, 'SW_PLASTER', col);
    else g.hip(f, w / 2 + 0.5, d / 2 + 0.5, y + h - rise, rise, 'SW_ROOF', WHITE);
    blocks++;
  };
  const tower = (x: number, z: number, w: number, h: number, y: number, dome: boolean) => {
    const g = writer(x, z), f = frame(x, 0, z, hash3(x, z, 81));
    const shaft = h * 0.78;
    g.walls(f, w / 2, w / 2, y - 0.5, y + shaft, y, 'SW_BRICK', WHITE);
    if (dome) g.hip(f, w * 0.4, w * 0.4, y + shaft, h - shaft, 'SW_LEAD', WHITE);
    else g.hip(f, w * 0.45, w * 0.45, y + shaft, h - shaft, 'SW_COPPER', WHITE);
    towers++;
  };

  // ---- the city's roofline: every 38 m of its own built-up land
  const S = 38;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (const [x, z] of [...CITY, ...GIUDECCA, ...SAN_GIORGIO]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
  for (let j = 0, z = z0; z < z1; j++, z += S) {
    for (let i = 0, x = x0; x < x1; i++, x += S) {
      const cx = x + (hash3(i, j, 82) - 0.5) * 8, cz = z + (hash3(i, j, 83) - 0.5) * 8;
      const w = 20 + 10 * hash3(i, j, 84), d = 20 + 10 * hash3(i, j, 85);
      const rot = canalYaw(cx, cz, 150) ?? 0;
      const o: Obb = { x: cx, z: cz, hw: w / 2, hd: d / 2, c: Math.cos(rot), s: Math.sin(rot) };
      let ok = isFabric(cx, cz);
      for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        if (!ok) break;
        const lx = u * (o.hw - 1), lz = v * (o.hd - 1);
        ok = isFabric(cx + lx * o.c + lz * o.s, cz - lx * o.s + lz * o.c);
      }
      if (!ok || !free(o, Math.hypot(o.hw, o.hd))) continue;
      const tall = hash3(i, j, 86);
      block(cx, cz, w, d, rot, tall < 0.08 ? 22 : 11 + 8 * hash3(i, j, 87), QUAY_Y, 88);
    }
  }
  // the far city's campanili: only where the fabric never reaches on this route (beyond its reach,
  // so none vanishes as the car comes near)
  const placed: [number, number][] = [];
  for (let j = 0, z = z0; z < z1; j++, z += 60) {
    for (let i = 0, x = x0; x < x1; i++, x += 60) {
      const cx = x + hash3(i, j, 91) * 40, cz = z + hash3(i, j, 92) * 40;
      if (hash3(i, j, 93) > 0.18 || ix.roughDist(cx, cz) < 780) continue;
      if (placed.some(([px, pz]) => Math.hypot(px - cx, pz - cz) < 200)) continue;
      if (Object.values(LM).some((b) => b.h >= 35 && Math.hypot(b.x - cx, b.z - cz) < 150)) continue;
      if (!isFabric(cx, cz)) continue;
      placed.push([cx, cz]);
      tower(cx, cz, 6 + 2 * hash3(i, j, 94), 38 + 20 * hash3(i, j, 95), QUAY_Y, hash3(i, j, 96) < 0.3);
    }
  }

  // ---- the Lido: villas and hotels along its spine, two campanili
  const spine = (pts: [number, number][], step: number, f: (x: number, z: number, nx: number, nz: number, k: number) => void) => {
    let k = 0;
    for (let s = 1; s < pts.length; s++) {
      const [ax, az] = pts[s - 1], [bx, bz] = pts[s];
      const L = Math.hypot(bx - ax, bz - az), tx = (bx - ax) / L, tz = (bz - az) / L;
      for (let u = 0; u < L; u += step) f(ax + tx * u, az + tz * u, -tz, tx, k++);
    }
  };
  spine([[1960, -1480], [2060, -500], [2300, 650], [2520, 2240]], 34, (x, z, nx, nz, k) => {
    for (const side of [-1, 1]) {
      const off = side * (15 + 50 * hash3(k, side, 101));
      const cx = x + nx * off, cz = z + nz * off;
      if (!inPoly(LIDO, cx, cz) || hash3(k, side, 102) < 0.25) continue;
      const hotel = hash3(k, side, 103) < 0.1;
      const rot = Math.atan2(-nz, nx) + Math.PI / 2;
      block(cx, cz, hotel ? 26 : 10 + 6 * hash3(k, side, 104), hotel ? 14 : 9 + 5 * hash3(k, side, 105), rot, hotel ? 18 : 7 + 4 * hash3(k, side, 106), QUAY_Y, 107, hotel);
    }
    if (k === 30 || k === 70) tower(x, z, 6, 40, QUAY_Y, false);
  });

  // ---- the mainland: a low town and sheds back from its shore
  spine([[-2350, -2000], [-2300, -1300], [-2350, -700], [-2450, 0]], 40, (x, z, _nx, _nz, k) => {
    for (let r = 0; r < 6; r++) {
      const off = 35 + r * 48 + 20 * hash3(k, r, 111);
      // inland is west of the shore
      const cx = x - off, cz = z;
      if (!inPoly(MAINLAND, cx, cz) || hash3(k, r, 112) < 0.3) continue;
      if (cx > VILLA_PARK.x0 - 60 && cx < VILLA_PARK.x1 + 60 && cz > VILLA_PARK.z0 - 60 && cz < VILLA_PARK.z1 + 60) continue;
      if (OPEN_ZONES.some((o) => cx > o.x0 - 50 && cx < o.x1 + 50 && cz > o.z0 - 50 && cz < o.z1 + 50)) continue;
      const shed = hash3(k, r, 113) < 0.35;
      const w = shed ? 24 + 16 * hash3(k, r, 114) : 10 + 5 * hash3(k, r, 115);
      const d = shed ? 14 + 10 * hash3(k, r, 116) : 9 + 4 * hash3(k, r, 117);
      const o: Obb = { x: cx, z: cz, hw: w / 2, hd: d / 2, c: 0, s: 1 };
      if (!free(o, Math.hypot(w, d) / 2 + 24)) continue;
      block(cx, cz, w, d, Math.PI / 2, shed ? 7 + 3 * hash3(k, r, 118) : 8 + 4 * hash3(k, r, 119), MAINLAND_Y, 120);
    }
    if (k === 12 || k === 40) tower(x - 160, z, 6.5, 42, MAINLAND_Y, false);
  });

  // ---- the islets: a few houses each, a campanile on the larger ones; the cemetery's wall and
  // chapel; the glassworks' chimneys
  for (const [ix0, iz0, r] of ISLETS) {
    if (r < 60) continue; // Isola del Faro is P4a's
    const n = Math.round(r / 22);
    for (let k = 0; k < n; k++) {
      const a = hash3(ix0, k, 131) * Math.PI * 2, rr = r * 0.6 * Math.sqrt(hash3(iz0, k, 132));
      const cx = ix0 + Math.cos(a) * rr, cz = iz0 + Math.sin(a) * rr;
      block(cx, cz, 9 + 6 * hash3(cx, cz, 133), 8 + 5 * hash3(cx, cz, 134), hash3(cx, cz, 135) * Math.PI, 7 + 5 * hash3(cx, cz, 136), QUAY_Y, 137);
    }
    if (r >= 100) tower(ix0 + r * 0.2, iz0 - r * 0.15, 6, 36 + r * 0.04, QUAY_Y, false);
  }
  {
    // the cemetery islet (-200, -1900): a low wall round it, and its chapel with a dome
    const [cx, cz, r] = ISLETS[0];
    const g = writer(cx, cz), f = frame(cx, 0, cz, 0), w = r * 1.2;
    for (const [lx, lz, hw, hd] of [[0, -w / 2, w / 2, 0.6], [0, w / 2, w / 2, 0.6], [-w / 2, 0, 0.6, w / 2], [w / 2, 0, 0.6, w / 2]]) {
      g.walls(f, hw, hd, QUAY_Y - 0.5, QUAY_Y + 3.5, QUAY_Y, 'SW_BRICK', WHITE, lx, lz);
    }
    tower(cx, cz + 20, 14, 20, QUAY_Y, true);
    // the glassworks (500, -1700): three brick chimneys
    for (let k = 0; k < 3; k++) {
      const gx = 500 - 30 + k * 28, gz = -1700 + (k - 1) * 18;
      const gg = writer(gx, gz), ff = frame(gx, 0, gz, 0);
      gg.walls(ff, 1.4, 1.4, QUAY_Y - 0.5, QUAY_Y + 26 + k * 3, QUAY_Y, 'SW_BRICK', WHITE);
    }
  }

  const identity = new THREE.Matrix4();
  let tris = 0;
  for (const [k, g] of sectors) {
    tris += g.tris;
    ctx.addSkyline({ name: `skyline:${k}`, kind: 'fabric', lods: [g.build()], instances: [{ matrix: identity }] });
  }
  skylineStats.blocks = blocks;
  skylineStats.towers = towers;
  skylineStats.tris = tris;
}
