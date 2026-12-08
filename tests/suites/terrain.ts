import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../../src/world/routes';
import { Track } from '../../src/world/track';
import { buildTerrain } from '../../src/world/terrainMesh';
import { PRESET_ORDER, PRESETS } from '../../src/render/quality';
import { snake, noteEmpty } from './shards';

/**
 * Chunks share a side without a skirt only where they meet vertex for vertex. Check it on the
 * built meshes: every ground edge along a chunk border (x or z on a 128 m line) either has a skirt
 * under it or is used by two ground triangles whose copies of its ends agree in every attribute.
 * Every preset's terrain detail, since it sets the grids and so which sides are twins.
 */
/** File k of n checks one preset of every route, a different preset in each file, so every
 *  file holds a share of the costly routes and of the costly presets. */
export function terrainChecks(k: number, n: number) {
const ids = Object.keys(ROUTES);
const cases = ids.flatMap((id, r) => PRESET_ORDER.map((q, p) => [id, q, (snake(r, n) + p) % n] as const))
  .filter((c) => c[2] === k).map(([id, q]) => [id, q] as const);
noteEmpty(cases.length);
describe.each(cases)('terrain of %s on %s', (id, quality) => {
  it('meets exactly wherever chunks share a side with no skirt', () => {
    const terrain = buildTerrain(new Track(ROUTES[id]()), new THREE.MeshStandardMaterial(), PRESETS[quality].terrainDetail);
    type End = { attrs: THREE.BufferAttribute[]; v: number };
    const ground = new Map<string, End[][]>();
    const skirted = new Set<string>();
    for (const mesh of terrain.group.children as THREE.Mesh[]) {
      const geo = mesh.geometry;
      const p = geo.getAttribute('position').array as Float32Array;
      const attrs = ['normal', 'color', 'aKind'].map((n) => geo.getAttribute(n) as THREE.BufferAttribute);
      const idx = geo.index!.array;
      const key = (v: number) => `${p[v * 3]},${p[v * 3 + 1]},${p[v * 3 + 2]}`;
      const sameXZ = (a: number, b: number) => p[a * 3] === p[b * 3] && p[a * 3 + 2] === p[b * 3 + 2];
      const onBorder = (a: number, b: number) =>
        (p[a * 3] === p[b * 3] && p[a * 3] % 128 === 0) || (p[a * 3 + 2] === p[b * 3 + 2] && p[a * 3 + 2] % 128 === 0);
      for (let t = 0; t < idx.length; t += 3) {
        const tri = [idx[t], idx[t + 1], idx[t + 2]];
        // a skirt hangs straight down: two of its corners share x and z
        const skirt = sameXZ(tri[0], tri[1]) || sameXZ(tri[1], tri[2]) || sameXZ(tri[2], tri[0]);
        for (let e = 0; e < 3; e++) {
          const a = tri[e], b = tri[(e + 1) % 3];
          if (sameXZ(a, b) || !onBorder(a, b)) continue;
          const [ka, kb] = [key(a), key(b)];
          const k = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
          if (skirt) { skirted.add(k); continue; }
          let uses = ground.get(k);
          if (!uses) ground.set(k, (uses = []));
          uses.push(ka < kb ? [{ attrs, v: a }, { attrs, v: b }] : [{ attrs, v: b }, { attrs, v: a }]);
        }
      }
    }
    let open = 0, shared = 0, bare = 0, mismatched = 0;
    for (const [k, uses] of ground) {
      if (skirted.has(k)) continue; // a skirt hides whatever is or isn't on the other side
      if (uses.length === 1) { bare++; continue; }
      shared++;
      for (const use of uses.slice(1)) for (let end = 0; end < 2; end++) {
        const x = uses[0][end], y = use[end];
        for (let n = 0; n < x.attrs.length; n++) {
          const ax = x.attrs[n], ay = y.attrs[n];
          for (let c = 0; c < ax.itemSize; c++) if (ax.array[x.v * ax.itemSize + c] !== ay.array[y.v * ay.itemSize + c]) mismatched++;
        }
      }
    }
    for (const uses of ground.values()) if (uses.length === 1) open++;
    expect(open).toBeGreaterThan(0);
    expect(shared).toBeGreaterThan(open); // most chunk sides meet a twin
    expect(bare).toBe(0);
    expect(mismatched).toBe(0);
  }, 60000);
});
}
