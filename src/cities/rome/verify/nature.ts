// Nature's checks (CITY.md 15, P6; section 8 and 4.3): the six kinds' triangles and radii, where
// pick puts things (never in the cuts, the river or a flight band; the far band pine only; the
// Lungotevere rows), and the Tiber's water mesh. Each returns [] when it passes, or its failures.

import * as THREE from 'three';
import { hash2 } from '../../../core/rng';
import { PRESETS } from '../../../render/quality';
import { Track } from '../../../world/track';
import { land } from '../land';
import { ROUTES } from '../routes';
import { flightDist } from '../places';
import { inRiver, inVittorianoCut, waterDist } from '../terrain';
import { scenery, inTunnelCut, routeDist, FLIGHT_CLEAR, PINE_FLIGHT_CLEAR, ROWS } from '../trees';
import { sceneryGeometry } from '../art/trees';
import { extras, tiberGeometry, TIBER_LOOK } from '../art/tiber';

/** CITY.md 8's table: triangles LOD0 / LOD1 and the radius */
const TABLE: Record<string, [number, number, number]> = {
  pine: [552, 50, 5.1], cypress: [192, 60, 0.9], plane: [472, 50, 4.9], oak: [372, 50, 3.4], shrub: [80, 40, 1.5], rock: [120, 48, 1.8],
};
const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

/** plan distance from the trunk axis that 95 % of a shape's vertices stay within */
function reach95(g: THREE.BufferGeometry) {
  const p = g.getAttribute('position'), r: number[] = [];
  for (let i = 0; i < p.count; i++) r.push(Math.hypot(p.getX(i), p.getZ(i)));
  r.sort((a, b) => a - b);
  return r[Math.floor(r.length * 0.95)];
}

const slopeAt = (x: number, z: number, h: number) => { const e = 1.6; return Math.hypot(land.height(x + e, z) - h, land.height(x, z + e) - h) / e; };

/** The water's triangles in plan, bucketed on a 20 m grid. */
function waterIndex() {
  const g = tiberGeometry(), p = g.getAttribute('position'), idx = g.getIndex()!.array;
  const T: number[] = [], cell = 20, grid = new Map<string, number[]>();
  for (let k = 0; k < idx.length; k += 3) {
    const t = T.length / 6;
    const pts = [idx[k], idx[k + 1], idx[k + 2]].map((i) => [p.getX(i), p.getZ(i)]);
    T.push(...pts.flat());
    const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[1]);
    for (let i = Math.floor(Math.min(...xs) / cell); i <= Math.floor(Math.max(...xs) / cell); i++)
      for (let j = Math.floor(Math.min(...zs) / cell); j <= Math.floor(Math.max(...zs) / cell); j++) {
        const key = `${i},${j}`;
        (grid.get(key) ?? grid.set(key, []).get(key)!).push(t);
      }
  }
  /** how many of the water's triangles hold (x, z) */
  const cover = (x: number, z: number) => {
    let n = 0;
    for (const t of grid.get(`${Math.floor(x / cell)},${Math.floor(z / cell)}`) ?? []) {
      const [ax, az, bx, bz, cx, cz] = T.slice(t * 6, t * 6 + 6);
      const d = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      if (Math.abs(d) < 1e-9) continue;
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / d, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / d;
      if (l1 >= -1e-9 && l2 >= -1e-9 && 1 - l1 - l2 >= -1e-9) n++;
    }
    return n;
  };
  return { g, cover };
}

export const CHECKS: Record<string, () => string[] | Promise<string[]>> = {
  'nature: the six kinds\' triangles, radii, bands and shadows (CITY.md 8)'() {
    const out: string[] = [];
    if (scenery.kinds.join() !== Object.keys(TABLE).join()) out.push(`kinds ${scenery.kinds.join()}`);
    for (const [kind, [t0, t1, r]] of Object.entries(TABLE)) {
      const g0 = sceneryGeometry(kind, 0), g1 = sceneryGeometry(kind, 1);
      if (tris(g0) !== t0 || tris(g1) !== t1) out.push(`${kind}: ${tris(g0)}/${tris(g1)} triangles, want ${t0}/${t1}`);
      if (scenery.radius[kind] !== r) out.push(`${kind}: radius ${scenery.radius[kind]}, want ${r}`);
      const r95 = reach95(g0);
      if (r95 > r + 0.05) out.push(`${kind}: 95 % of the shape reaches ${r95.toFixed(2)} m, past its radius ${r}`);
      if (!scenery.bands[kind]?.length) out.push(`${kind}: no TV bands`);
      for (const a of ['position', 'normal', 'color', 'aSway']) if (!g0.getAttribute(a) || !g1.getAttribute(a)) out.push(`${kind}: no ${a}`);
    }
    if (scenery.shadowless.join() !== 'shrub') out.push(`shadowless ${scenery.shadowless.join()}`);
    return out;
  },

  'nature: pick puts nothing in the cuts, the river, below the water or a flight band; far is pine only (10 m grid)'() {
    const out: string[] = [];
    const R = [0.03, 0.31, 0.58, 0.86];
    let found = 0;
    for (let x = -1100; x <= 1700; x += 10) for (let z = -800; z <= 1650; z += 10) {
      const h = land.height(x, z), b = land.biome(x, z), s = slopeAt(x, z, h);
      for (const r of R) {
        const k = scenery.pick(b, x, z, h, s, r);
        if (!k) continue;
        found++;
        const fd = flightDist(x, z), bad: string[] = [];
        if (!scenery.kinds.includes(k)) bad.push(`unknown kind ${k}`);
        if (inRiver(x, z) || h < 0.6) bad.push('in the river');
        if (inTunnelCut(x, z)) bad.push('in the tunnel cut');
        if (inVittorianoCut(x, z)) bad.push('in the monument cut');
        if (fd < FLIGHT_CLEAR || (k === 'pine' && fd < PINE_FLIGHT_CLEAR)) bad.push(`${fd.toFixed(1)} m from a flight`);
        // the far band (150 m on, with the lattice's slack) is pine only, bar the rows' planes
        const wd = waterDist(x, z);
        if (routeDist(x, z) > 175 && k !== 'pine' && !(k === 'plane' && wd >= ROWS.from && wd <= ROWS.to)) bad.push('far, not a pine');
        if (bad.length) { out.push(`${k} at (${x}, ${z}): ${bad.join(', ')}`); if (out.length > 12) return out; }
      }
    }
    if (found < 2000) out.push(`only ${found} picks on the grid`);
    return out;
  },

  'nature: the Lungotevere rows give planes with p 0.85 +/- 0.05'() {
    const out: string[] = [];
    let n = 0, planes = 0;
    for (let x = -1100; x <= 600; x += 3) for (let z = -1800; z <= 2100; z += 3) {
      const wd = waterDist(x, z);
      if (wd < ROWS.from || wd > ROWS.to) continue;
      const b = land.biome(x, z);
      if (b !== 'lungotevere') continue;
      const h = land.height(x, z), s = slopeAt(x, z, h);
      if (scenery.pick(b, x, z, h, s, 0) !== 'plane') continue; // where the rules let a plane stand
      n++;
      if (scenery.pick(b, x, z, h, s, hash2(x * 7 + 3, z * 13 - 5)) === 'plane') planes++;
    }
    if (n < 500) out.push(`only ${n} row samples`);
    const p = planes / Math.max(1, n);
    if (Math.abs(p - ROWS.p) > 0.05) out.push(`rows give a plane ${(100 * p).toFixed(1)} % of the time (${planes} of ${n})`);
    return out;
  },

  'nature: the Tiber\'s water covers the river within 1000 m of the lap and reaches at most 1 m past it'() {
    const out: string[] = [];
    const { g, cover } = waterIndex();
    const p = g.getAttribute('position');
    for (let i = 0; i < p.count; i++) {
      const wd = waterDist(p.getX(i), p.getZ(i));
      if (wd > 1) out.push(`a vertex ${wd.toFixed(2)} m past the water at (${p.getX(i).toFixed(0)}, ${p.getZ(i).toFixed(0)})`);
      if (Math.abs(p.getY(i)) > 1e-6) out.push('a vertex off y 0');
      if (out.length > 8) return out;
    }
    const lap = new Track(ROUTES['rome-anello']());
    let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
    for (let i = 0; i < lap.n; i++) { x0 = Math.min(x0, lap.x[i]); x1 = Math.max(x1, lap.x[i]); z0 = Math.min(z0, lap.z[i]); z1 = Math.max(z1, lap.z[i]); }
    let wet = 0;
    for (let x = Math.floor((x0 - 1000) / 5) * 5; x <= x1 + 1000; x += 5) for (let z = Math.floor((z0 - 1000) / 5) * 5; z <= z1 + 1000; z += 5) {
      const wd = waterDist(x, z);
      if (wd > 3) continue;
      const c = cover(x, z), river = inRiver(x, z);
      if (!c && !river) continue;
      // the distance to the lap, by its samples (the river runs well clear of the road)
      const i = lap.nearestGlobal(x, z);
      if (i >= 0 && Math.hypot(lap.x[i] - x, lap.z[i] - z) > 1000) continue;
      if (river) wet++;
      if (river && !c) out.push(`river not covered at (${x}, ${z})`);
      if (c > 1) out.push(`water over water at (${x}, ${z})`);
      if (c && wd > 1) out.push(`water ${wd.toFixed(2)} m past the river at (${x}, ${z})`);
      if (out.length > 8) return out;
    }
    if (wet < 5000) out.push(`only ${wet} river samples`);
    return out;
  },

  'nature: the Tiber is one draw, with no shadow, on every preset'() {
    const out: string[] = [];
    const track = new Track(ROUTES['rome-anello']());
    for (const [name, preset] of Object.entries(PRESETS)) {
      const ex = extras(track, { shadows: true, preset, renderer: null });
      const meshes: THREE.Mesh[] = [];
      for (const e of ex) e.object.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push(o as THREE.Mesh); });
      if (meshes.length !== 1) out.push(`${name}: ${meshes.length} meshes`);
      for (const m of meshes) {
        const mat = m.material as THREE.MeshPhysicalMaterial;
        if (m.castShadow) out.push(`${name}: casts a shadow`);
        if (Math.abs(mat.normalScale.x - TIBER_LOOK.ripple) > 1e-6 || Math.abs(mat.roughness - 0.12) > 1e-6) out.push(`${name}: ripple ${mat.normalScale.x}, roughness ${mat.roughness}`);
        if (`#${mat.color.getHexString()}` !== '#4f6e52') out.push(`${name}: colour #${mat.color.getHexString()}`);
      }
      for (const e of ex) e.dispose();
    }
    return out;
  },
};
