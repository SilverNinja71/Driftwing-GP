// Everest's six scenery kinds: the pick() below run over each route the way sceneryLayout.ts places
// scenery (bands, cells, keep hash, clearance), the geometries built with three to count triangles,
// and the draw calls and triangles in view from five viewpoints on each preset.
import * as THREE from '/home/user/driftwing-gp/node_modules/three/build/three.module.js';
import { tracks } from '../scripts/place';
import { naturalHeight, biomeAt, TARN } from '../scripts/everestTerrain';
import { hash2 } from '/home/user/driftwing-gp/src/core/rng';
import { writeFileSync } from 'node:fs';
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const KINDS = ['juniper', 'rhodo', 'tussock', 'boulder', 'serac', 'snowrock'] as const;
type Kind = typeof KINDS[number];
export const RADIUS: Record<Kind, number> = { juniper: 1.4, rhodo: 1.0, tussock: 0.5, boulder: 1.6, serac: 1.6, snowrock: 2.0 };
const CASTS: Record<Kind, boolean> = { juniper: false, rhodo: false, tussock: false, boulder: true, serac: true, snowrock: true };
// a smooth value noise for patches (the land's own noise() in the game)
const vn = (x: number, z: number, f: number) => {
  const X = x * f, Z = z * f, ix = Math.floor(X), iz = Math.floor(Z), fx = X - ix, fz = Z - iz;
  const s = (t: number) => t * t * (3 - 2 * t), h = (a: number, b: number) => hash2(a, b) * 2 - 1;
  const a = h(ix, iz), b = h(ix + 1, iz), c = h(ix, iz + 1), d = h(ix + 1, iz + 1);
  return a + (b - a) * s(fx) + (c - a) * s(fz) + (a - b - c + d) * s(fx) * s(fz);
};
/** Everest's SceneryKit.pick (weights per biome; see ATMOSPHERE.md 3.2). roadDist > 150 is the far
 *  band: only the three big kinds go there, so far cells hold one or two kinds and few draws. */
export function pick(biome: string, x: number, z: number, slope: number, h: number, roadDist: number, rnd: number): Kind | null {
  const patch = vn(x, z, 0.012) * 0.5 + 0.5, clump = vn(x + 517, z - 233, 0.02) * 0.5 + 0.5;
  const rocky = ss(0.25, 0.6, slope) + (vn(x - 211, z + 97, 0.03) > 0.45 ? 0.35 : 0);
  const high = ss(260, 330, h); // above about y 300 boulders wear snow: snowrock replaces boulder
  const far = roadDist > 150;
  const w: Record<Kind, number> = { juniper: 0, rhodo: 0, tussock: 0, boulder: 0, serac: 0, snowrock: 0 };
  let none = 1;
  switch (biome) {
    case 'pasture': w.tussock = 0.7; w.juniper = 0.3 * ss(0.35, 0.7, patch) + 0.05; w.rhodo = 0.6 * ss(0.7, 0.88, clump); w.boulder = 0.08 + rocky * 0.25; none = 1.2; break;
    case 'moraine': w.boulder = 0.2 + rocky * 0.3; w.tussock = z > -1150 ? 0.14 * patch : 0; none = 1.6; break;
    case 'tarn': w.tussock = 0.4; w.boulder = 0.2; none = 1.0; break;
    case 'glacier': w.serac = 0.15 + 0.3 * ss(0.6, 0.85, patch); w.snowrock = 0.1; none = 1.6; break;
    case 'icefall': w.serac = 1.2; none = 0.6; break;
    case 'crevasse': w.serac = 0.45; none = 1.0; break;
    case 'icecap': w.serac = 0.15; w.snowrock = 0.12; none = 1.6; break;
    case 'snow': w.snowrock = 0.22 + rocky * 0.25; none = 1.6; break;
    case 'rock': w.boulder = 0.2 + rocky * 0.25; none = 1.6; break;
    case 'rift': w.snowrock = 0.25; w.serac = 0.08; none = 1.4; break;
  }
  if (high > 0) { w.snowrock += w.boulder * high; w.boulder *= 1 - high; w.tussock *= 1 - high; w.juniper *= 1 - high; w.rhodo *= 1 - high; }
  if (slope > 0.8) { w.juniper = w.rhodo = w.tussock = 0; w.serac *= 0.4; }
  if (far) { w.juniper = w.rhodo = w.tussock = 0; w.boulder *= 0.6; w.snowrock *= 0.6; none += 0.4; }
  let total = none; for (const k of KINDS) total += w[k];
  let u = rnd * total;
  for (const k of KINDS) if ((u -= w[k]) < 0) return k;
  return null;
}
// ---- triangles per kind and LOD (the recipes in ATMOSPHERE.md 3.1)
const tri = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;
const sum = (gs: THREE.BufferGeometry[]) => gs.reduce((a, g) => a + tri(g), 0);
const cone = (r: number, hh: number, n: number) => new THREE.ConeGeometry(r, hh, n, 1, true);
export const TRIS: Record<Kind, [number, number]> = {
  juniper: [sum([new THREE.IcosahedronGeometry(1, 1), new THREE.IcosahedronGeometry(0.6, 0)]), tri(new THREE.IcosahedronGeometry(1, 0))],
  rhodo: [sum([new THREE.IcosahedronGeometry(0.6, 1), new THREE.IcosahedronGeometry(0.4, 0), new THREE.IcosahedronGeometry(0.4, 0)]), tri(new THREE.IcosahedronGeometry(0.7, 0))],
  tussock: [sum([...Array(9)].map(() => cone(0.05, 0.7, 3))) + tri(cone(0.35, 0.3, 6)), tri(cone(0.45, 0.6, 5))],
  boulder: [tri(new THREE.IcosahedronGeometry(1, 1)), tri(new THREE.IcosahedronGeometry(1, 0))],
  serac: [tri(new THREE.CylinderGeometry(0.9, 1.15, 3, 5, 2)) + tri(new THREE.BoxGeometry(1, 1.2, 0.9)), tri(new THREE.CylinderGeometry(0.9, 1.15, 3, 5, 1, true))],
  snowrock: [tri(new THREE.IcosahedronGeometry(1, 1)), tri(new THREE.IcosahedronGeometry(1, 0))],
};
// ---- placement, as sceneryLayout.ts does it
interface Item { kind: Kind; x: number; z: number; far: boolean; r: number }
function route(T: any) {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= T.raceEnd; i++) pts.push([T.x[i], T.z[i], T.halfW[i]]);
  const cell = 32, grid = new Map<string, number[]>();
  pts.forEach((p, i) => { const k = `${Math.floor(p[0] / cell)},${Math.floor(p[1] / cell)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); });
  const near = (x: number, z: number) => { // distance to the centre line and to the asphalt edge (within 3 cells)
    let best = Infinity, edge = Infinity; const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (const i of grid.get(`${cx + a},${cz + b}`) ?? []) { const d = Math.hypot(x - pts[i][0], z - pts[i][1]); if (d < best) { best = d; edge = d - pts[i][2]; } }
    return { d: best, edge };
  };
  // coarse distance for banding: 16 m lattice
  const coarse = (x: number, z: number) => { let best = Infinity; for (let i = 0; i < pts.length; i += 4) best = Math.min(best, Math.hypot(x - pts[i][0], z - pts[i][1])); return best; };
  return { pts, near, coarse };
}
function place(T: any, density: number): Item[] {
  const R = route(T), items: Item[] = [];
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (const [x, z] of R.pts) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); minz = Math.min(minz, z); maxz = Math.max(maxz, z); }
  const seed = Math.round(T.x[0] * 7 + T.z[0] * 13) | 0;
  const bands = [{ cell: 6.5, from: 0, to: 150, far: false }, { cell: 14, from: 150, to: 720, far: true }];
  // band distance from a 16 m field, computed once
  const F = 16, fx0 = Math.floor((minx - 760) / F), fz0 = Math.floor((minz - 760) / F), fnx = Math.ceil((maxx - minx + 1520) / F), fnz = Math.ceil((maxz - minz + 1520) / F);
  const field = new Float32Array(fnx * fnz).fill(Infinity);
  for (const [px, pz] of R.pts) { const r = 47; const ix = Math.floor((px - fx0 * F) / F), iz = Math.floor((pz - fz0 * F) / F);
    for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const gx = ix + a, gz = iz + b; if (gx < 0 || gz < 0 || gx >= fnx || gz >= fnz) continue; const d = Math.hypot((gx + 0.5) * F + fx0 * F - px, (gz + 0.5) * F + fz0 * F - pz); const k = gz * fnx + gx; if (d < field[k]) field[k] = d; } }
  const dist = (x: number, z: number) => { const gx = Math.floor((x - fx0 * F) / F), gz = Math.floor((z - fz0 * F) / F); return gx < 0 || gz < 0 || gx >= fnx || gz >= fnz ? Infinity : field[gz * fnx + gx]; };
  for (let b = 0; b < bands.length; b++) {
    const band = bands[b], pad = band.to + 10;
    for (let gx = Math.floor((minx - pad) / band.cell); gx <= Math.ceil((maxx + pad) / band.cell); gx++)
      for (let gz = Math.floor((minz - pad) / band.cell); gz <= Math.ceil((maxz + pad) / band.cell); gz++) {
        const h1 = hash2(gx * 3 + b + seed, gz * 5 - b), h2 = hash2(gz * 7 + 11 + b, gx * 13 - seed);
        if (hash2(gx + 917 * b, gz - 331) > density) continue;
        const x = (gx + 0.15 + h1 * 0.7) * band.cell, z = (gz + 0.15 + h2 * 0.7) * band.cell;
        const rd = dist(x, z);
        if (rd < band.from || rd >= band.to) continue;
        const h = naturalHeight(x, z);
        if (Math.hypot((x - TARN.x) / TARN.rx, (z - TARN.z) / TARN.rz) < 1 && h < TARN.water + 0.6) continue;
        const e = 1.6, slope = Math.hypot(naturalHeight(x + e, z) - h, naturalHeight(x, z + e) - h) / e;
        const kind = pick(biomeAt(x, z, h), x, z, slope, h, rd, hash2(gx * 31 + b, gz * 17 + seed));
        if (!kind) continue;
        const v = hash2(gx * 101 - b, gz * 7 + 3);
        const scale = kind === 'tussock' ? 0.6 + v * 0.8 : kind === 'boulder' ? 0.45 + v * 1.4 : kind === 'serac' ? 0.8 + v * 1.8 : kind === 'snowrock' ? 0.6 + v * 1.6 : 0.7 + v * 0.8;
        const r = RADIUS[kind] * scale;
        if (rd < 40) { const n = R.near(x, z); if (n.edge - r < 4 + 0.5 + 2.5) continue; } // shoulder 2.5 m + clearance 4 + margin 0.5
        items.push({ kind, x, z, far: band.far, r });
      }
  }
  return items;
}
const out: string[] = [];
const log = (s: string) => { out.push(s); console.log(s); };
log(`Triangles per kind (detailed / simple): ${KINDS.map((k) => `${k} ${TRIS[k][0]}/${TRIS[k][1]}`).join(', ')}`);
const PRESETS: [string, number, number][] = [['Low', 0.45, 380], ['Medium', 0.75, 650], ['High', 1, 850], ['Ultra', 1.25, 1100]];
const VIEWS: Record<string, [string, number, number, number][]> = {
  windhorse: [['grid', 0, 24, 0], ['base camp straight', 198, -1000, 0], ['glacier run', 150, -1600, 350], ['Sky Gate lip', 172.7, -2878, 351]],
  basecamp: [['start line', 197.5, -960, 0], ['Tarn Gate', -65.8, -1031.8, 178], ['Mani Sweep', -0.3, -560, 55]],
};
for (const [rid, views] of Object.entries(VIEWS)) {
  const T = (tracks as any)[rid];
  for (const [pname, dens, dist] of PRESETS) {
    const items = place(T, Math.min(1, dens));
    const extra = dens > 1 ? dens : 1; // Ultra's 1.25 keeps every cell (density caps at 1 in placement)
    const per: Record<string, string> = {}; for (const k of KINDS) per[k] = `${items.filter((i) => i.kind === k && !i.far).length}+${items.filter((i) => i.kind === k && i.far).length}`;
    log(`\n${rid} ${pname} (density ${dens}, distance ${dist} m): ${items.length} items  ${KINDS.map((k) => `${k} ${per[k]}`).join(', ')} (near+far)${extra > 1 ? ' (Ultra: same items; the distance grows)' : ''}`);
    for (const [vname, vx, vz, hd] of views) {
      const cells = new Map<string, { n: number; lod1: number; casters: number }>();
      let tris = 0;
      const fx = Math.sin((hd * Math.PI) / 180), fz = -Math.cos((hd * Math.PI) / 180);
      for (const it of items) {
        const dx = it.x - vx, dz = it.z - vz, d = Math.hypot(dx, dz);
        const size = it.far ? 400 : 160, cx = Math.floor(it.x / size), cz = Math.floor(it.z / size);
        const ccx = (cx + 0.5) * size - vx, ccz = (cz + 0.5) * size - vz, cd = Math.hypot(ccx, ccz);
        const ang = Math.acos(Math.max(-1, Math.min(1, (ccx * fx + ccz * fz) / Math.max(cd, 1)))) * 180 / Math.PI;
        const inView = (cd < size * 0.71 || ang < 46 + (Math.asin(Math.min(1, (size * 0.71) / Math.max(cd, 1))) * 180) / Math.PI) && cd - size * 0.71 < dist;
        if (!inView || d > dist + 60) continue;
        const key = `${it.far ? 'f' : 'n'}${cx},${cz},${it.kind}`;
        const c = cells.get(key) ?? { n: 0, lod1: 0, casters: 0 }; cells.set(key, c);
        c.n++;
        const simple = it.far || d > 0.6 * dist;
        tris += TRIS[it.kind][simple ? 1 : 0];
        if (!it.far && CASTS[it.kind] && d < 72) c.casters++;
      }
      let shadowDraws = 0; const casterKinds = new Set<string>();
      for (const [k, c] of cells) if (c.casters) casterKinds.add(k.split(',').pop()!);
      shadowDraws = casterKinds.size; // one caster set per kind
      log(`  ${vname.padEnd(18)} draws ${String(cells.size).padStart(3)} (+${shadowDraws} shadow sets)  triangles ${(tris / 1000).toFixed(1)}k`);
    }
  }
}
// lamp-zone s ranges for the circuit: where the base camp straight is
const C = (tracks as any).basecamp;
let bs = -1, be = -1;
for (let i = 0; i <= C.raceEnd; i++) { const inCamp = Math.abs(C.x[i] - 197.5) < 25 && C.z[i] < -820 && C.z[i] > -1150; if (inCamp && bs < 0) bs = i * C.ds; if (inCamp) be = i * C.ds; }
log(`\nbasecamp: the base-camp straight runs s ${bs.toFixed(0)}-${be.toFixed(0)} of ${C.length.toFixed(0)} m; start index s ${(C.startIndex * C.ds).toFixed(0)}`);
writeFileSync(new URL('./out-scatter.txt', import.meta.url), out.join('\n') + '\n');
