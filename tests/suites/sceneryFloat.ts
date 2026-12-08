// Rocks and shrubs near the road must sit on the ground the game draws. Each item's flat base (its
// kind's shape, placed as buildScenery places it) is checked against the drawn terrain triangles at
// Medium's detail: on steep ground a base set at its centre's height hangs off the downhill side.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTES, ROUTE_ORDER } from '../../src/world/routes';
import { Track } from '../../src/world/track';
import { placeScenery, corridorDistance } from '../../src/world/sceneryLayout';
import { placeProps } from '../../src/world/propsLayout';
import { buildTerrain } from '../../src/world/terrainMesh';
import { kindGeometry } from '../../src/world/scenery';
import { cityOf } from '../../src/cities';
import { noteEmpty, routeShard } from './shards';

type Flat = 'rock' | 'shrub';
/** The flat-based kinds a route's city plants: a city of stone squares may have neither. */
const flatKinds = (route: string) =>
  (['rock', 'shrub'] as Flat[]).filter((k) => cityOf(ROUTES[route]().city).kit.scenery.kinds.includes(k));

/** Share of rocks and of shrubs within 40 m of the road whose base hangs more than 0.5 m in the air. */
function floating(route: string) {
  const track = new Track(ROUTES[route]());
  const kinds = flatKinds(route);
  const items = placeScenery(track, 0.75, placeProps(track)).filter((it) => (kinds as string[]).includes(it.kind));
  const terrain = buildTerrain(track, new THREE.MeshStandardMaterial(), 0.75);
  const CELL = 8, tris: number[] = [], grid = new Map<number, number[]>();
  const key = (ix: number, iz: number) => ix * 73856093 ^ iz * 19349663;
  for (const mesh of terrain.group.children as THREE.Mesh[]) {
    const pos = mesh.geometry.getAttribute('position').array as Float32Array;
    const idx = mesh.geometry.getIndex()!.array;
    for (let k = 0; k < idx.length; k += 3) {
      const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3;
      if (Math.abs((pos[b] - pos[a]) * (pos[c + 2] - pos[a + 2]) - (pos[c] - pos[a]) * (pos[b + 2] - pos[a + 2])) < 1e-4) continue; // skirts
      const t = tris.length / 9;
      tris.push(pos[a], pos[a + 1], pos[a + 2], pos[b], pos[b + 1], pos[b + 2], pos[c], pos[c + 1], pos[c + 2]);
      for (let ix = Math.floor(Math.min(pos[a], pos[b], pos[c]) / CELL); ix <= Math.floor(Math.max(pos[a], pos[b], pos[c]) / CELL); ix++)
        for (let iz = Math.floor(Math.min(pos[a + 2], pos[b + 2], pos[c + 2]) / CELL); iz <= Math.floor(Math.max(pos[a + 2], pos[b + 2], pos[c + 2]) / CELL); iz++) {
          const kk = key(ix, iz);
          (grid.get(kk) ?? grid.set(kk, []).get(kk)!).push(t);
        }
    }
  }
  const ground = (x: number, z: number) => {
    let best = NaN;
    for (const t of grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
      const o = t * 9, [ax, ay, az, bx, by, bz, cx, cy, cz] = tris.slice(o, o + 9);
      const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
      const l1 = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det, l2 = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
      if (l1 < -1e-6 || l2 < -1e-6 || 1 - l1 - l2 < -1e-6) continue;
      const y = l1 * ay + l2 * by + (1 - l1 - l2) * cy;
      if (!(y <= best)) best = y;
    }
    return best;
  };
  // the points a shape stands on: a rock's flat bottom, a shrub's lowest sixth
  const base = (kind: Flat) => {
    const p = kindGeometry(track.def.city, kind, 0).getAttribute('position').array as Float32Array;
    let lo = Infinity, hi = -Infinity;
    for (let i = 1; i < p.length; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); }
    const out: number[] = [];
    for (let i = 0; i < p.length; i += 3) if (p[i + 1] <= lo + (kind === 'shrub' ? 0.15 * (hi - lo) : 0.02)) out.push(p[i], p[i + 1], p[i + 2]);
    return out;
  };
  const bases = { rock: kinds.includes('rock') ? base('rock') : [], shrub: kinds.includes('shrub') ? base('shrub') : [] };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const count = { rock: [0, 0], shrub: [0, 0] };
  for (const it of items) {
    if (it.far || corridorDistance(track, it.x, it.z) >= 40) continue;
    const kind = it.kind as Flat, b = bases[kind];
    m.compose(v.set(it.x, it.y, it.z), q.setFromAxisAngle(up, it.rot), s.set(it.scale, it.scale * it.stretch, it.scale));
    let lift = -Infinity;
    for (let i = 0; i < b.length; i += 3) {
      v.set(b[i], b[i + 1], b[i + 2]).applyMatrix4(m);
      const g = ground(v.x, v.z);
      if (!Number.isNaN(g)) lift = Math.max(lift, v.y - g);
    }
    count[kind][0]++;
    if (lift > 0.5) count[kind][1]++;
  }
  const share = (k: Flat) => (count[k][0] ? count[k][1] / count[k][0] : 0);
  return { rock: share('rock'), shrub: share('shrub'), counts: count };
}

/** File k of n checks its share of the routes. */
export function sceneryFloatChecks(k: number, n: number) {
const routes = routeShard(k, n, ROUTE_ORDER);
describe('rocks and shrubs sit on the drawn ground', () => {
  noteEmpty(routes.length);
  for (const route of routes) {
    if (!flatKinds(route).length) {
      it.skip(`on ${route}: its city plants no rocks or shrubs`, () => {});
      continue;
    }
    it(`on ${route}, at most 5% of those near the road hang in the air`, () => {
      const f = floating(route);
      const pc = (v: number) => `${(100 * v).toFixed(1)}%`;
      expect(f.counts.rock[0] + f.counts.shrub[0], 'some to check').toBeGreaterThan(20);
      expect(f.rock, `rocks ${pc(f.rock)} of ${f.counts.rock[0]}`).toBeLessThanOrEqual(0.05);
      expect(f.shrub, `shrubs ${pc(f.shrub)} of ${f.counts.shrub[0]}`).toBeLessThanOrEqual(0.05);
    }, 60000);
  }
});
}
