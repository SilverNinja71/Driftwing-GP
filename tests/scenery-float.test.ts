// Rocks and bushes near the road must sit on the ground the game draws. Each item's flat base (its
// kind's shape, placed as buildScenery places it) is checked against the drawn terrain triangles at
// Medium's detail: on steep ground a base set at its centre's height hangs off the downhill side.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { placeScenery, corridorDistance } from '../src/world/sceneryLayout';
import { placeProps } from '../src/world/propsLayout';
import { buildTerrain } from '../src/world/terrainMesh';
import { kindGeometry } from '../src/world/scenery';

/** Share of rocks and of bushes within 40 m of the road whose base hangs more than 0.5 m in the air. */
function floating(route: string) {
  const track = new Track(ROUTES[route]());
  const items = placeScenery(track, 0.75, placeProps(track)).filter((it) => it.kind === 'rock' || it.kind === 'bush');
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
  // the points a shape stands on: a rock's flat bottom, a bush's lowest sixth
  const base = (kind: 'rock' | 'bush') => {
    const p = kindGeometry(kind, 0).getAttribute('position').array as Float32Array;
    let lo = Infinity, hi = -Infinity;
    for (let i = 1; i < p.length; i += 3) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); }
    const out: number[] = [];
    for (let i = 0; i < p.length; i += 3) if (p[i + 1] <= lo + (kind === 'bush' ? 0.15 * (hi - lo) : 0.02)) out.push(p[i], p[i + 1], p[i + 2]);
    return out;
  };
  const bases = { rock: base('rock'), bush: base('bush') };
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  const count = { rock: [0, 0], bush: [0, 0] };
  for (const it of items) {
    if (it.far || corridorDistance(track, it.x, it.z) >= 40) continue;
    const kind = it.kind as 'rock' | 'bush', b = bases[kind];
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
  return { rock: count.rock[1] / count.rock[0], bush: count.bush[1] / count.bush[0] };
}

describe('rocks and bushes sit on the drawn ground', () => {
  it('no more of them hang in the air near Halvard\'s road than near Greywater\'s (or 5%)', () => {
    const h = floating('halvard'), g = floating('greywater');
    const pc = (f: number) => `${(100 * f).toFixed(1)}%`;
    expect(h.rock, `Halvard's rocks ${pc(h.rock)}, Greywater's ${pc(g.rock)}`).toBeLessThanOrEqual(Math.max(0.05, g.rock));
    expect(h.bush, `Halvard's bushes ${pc(h.bush)}, Greywater's ${pc(g.bush)}`).toBeLessThanOrEqual(Math.max(0.05, g.bush));
  }, 60000);
});
