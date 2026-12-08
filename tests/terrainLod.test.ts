import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { buildTerrain, pickLevel, LOD_MAX_PX } from '../src/world/terrainMesh';
import { PRESETS } from '../src/render/quality';

type Build = ReturnType<typeof buildTerrain>;
const meshes = (t: Build) => t.group.children as THREE.Mesh[];
/** the indices a mesh draws now */
const drawn = (m: THREE.Mesh) => {
  const g = m.geometry;
  return Array.from(g.index!.array.subarray(g.drawRange.start, Math.min(g.index!.count, g.drawRange.start + g.drawRange.count)));
};
/** a camera that sees all of the terrain, `height` metres above its middle */
function overhead(t: Build, height: number) {
  const box = new THREE.Box3().setFromObject(t.group);
  const c = box.getCenter(new THREE.Vector3());
  const cam = new THREE.PerspectiveCamera(150, 1, 1, 1e7);
  cam.position.set(c.x, height, c.z);
  cam.up.set(0, 0, -1);
  cam.lookAt(c.x, 0, c.z);
  cam.updateMatrixWorld();
  return cam;
}
/** Ground edges (no skirts) lying along a chunk side: 128 m apart in near meshes, 512 m in far ones. */
function borderEdges(m: THREE.Mesh, idx: number[]) {
  const p = m.geometry.getAttribute('position').array as Float32Array;
  const side = m.name.startsWith('f') ? 512 : 128;
  const out = new Set<string>();
  const sameXZ = (a: number, b: number) => p[a * 3] === p[b * 3] && p[a * 3 + 2] === p[b * 3 + 2];
  for (let t = 0; t < idx.length; t += 3) {
    const tri = [idx[t], idx[t + 1], idx[t + 2]];
    if (sameXZ(tri[0], tri[1]) || sameXZ(tri[1], tri[2]) || sameXZ(tri[2], tri[0])) continue;
    for (let e = 0; e < 3; e++) {
      const a = tri[e], b = tri[(e + 1) % 3];
      const onX = p[a * 3] === p[b * 3] && p[a * 3] % side === 0, onZ = p[a * 3 + 2] === p[b * 3 + 2] && p[a * 3 + 2] % side === 0;
      if (onX || onZ) out.add(a < b ? `${a},${b}` : `${b},${a}`);
    }
  }
  return out;
}

/** Ground triangles' area seen from above, and how many face the other way to level 0's. */
function cover(m: THREE.Mesh, idx: number[]) {
  const p = m.geometry.getAttribute('position').array as Float32Array;
  let area = 0, flipped = 0;
  for (let t = 0; t < idx.length; t += 3) {
    const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
    const cross = (p[b] - p[a]) * (p[c + 2] - p[a + 2]) - (p[c] - p[a]) * (p[b + 2] - p[a + 2]);
    if (Math.abs(cross) < 1e-4) continue; // skirts
    area += Math.abs(cross) / 2;
    if (cross > 0) flipped++;
  }
  return { area, flipped };
}

describe('pickLevel', () => {
  const err = [0, 0.2, 1, 5];
  it('takes the coarsest level under the pixel limit', () => {
    expect(pickLevel(err, 10, 0)).toBe(0); // 0.2 m at 10 px/m is 2 px
    expect(pickLevel(err, 1, 0)).toBe(1); // 0.2 px
    expect(pickLevel(err, 0.3, 0)).toBe(2); // 0.3 px
    expect(pickLevel(err, 0.01, 0)).toBe(3);
    expect(pickLevel([0], 0, 0)).toBe(0);
  });
  it('needs a margin to go coarser, none to stay', () => {
    const atLimit = LOD_MAX_PX * 0.9; // between the margin and the limit
    expect(pickLevel(err, atLimit / 1, 0)).toBe(1); // level 2 would show 0.45 px: not from finer
    expect(pickLevel(err, atLimit / 1, 2)).toBe(2); // but kept once drawn
    expect(pickLevel(err, (LOD_MAX_PX * 1.1) / 1, 2)).toBe(1); // over the limit: finer again
  });
  it('never goes coarse for an orthographic or infinitely close view', () => {
    expect(pickLevel(err, Infinity, 3)).toBe(0);
  });
});

describe.each(['japan-gates', ...Object.keys(ROUTES).filter((id) => id !== 'japan-gates').slice(0, 2)])('terrain levels of %s', (id) => {
  const terrain = buildTerrain(new Track(ROUTES[id]()), new THREE.MeshStandardMaterial(), PRESETS.medium.terrainDetail);
  const level0 = meshes(terrain).map((m) => Array.from(m.geometry.index!.array));

  it('draws exactly the built geometry at level 0', () => {
    const cam = overhead(terrain, 3000);
    terrain.update!(cam, 1e9); // every chunk in view, and every pixel counts
    meshes(terrain).forEach((m, i) => expect(drawn(m)).toEqual(level0[i]));
  });

  it('meets vertex for vertex along every chunk side, at any mix of levels', () => {
    const before = meshes(terrain).map((m, i) => borderEdges(m, level0[i]));
    let coarser = 0;
    // from all fine, through a mix, to as coarse as each chunk goes
    for (const frame of [1e9, 2000, 300, 40, 1e-6]) {
      terrain.update!(overhead(terrain, 3000), frame);
      meshes(terrain).forEach((m, i) => {
        const idx = drawn(m);
        if (idx.length < level0[i].length) coarser++;
        const now = borderEdges(m, idx);
        // the very same vertices (one buffer for all levels) joined by the very same edges
        expect(now.size).toBe(before[i].size);
        for (const e of before[i]) expect(now.has(e)).toBe(true);
        // and the coarse ground covers each chunk once, all facing up
        const c0 = cover(m, level0[i]), c = cover(m, idx);
        expect(c.flipped).toBe(c0.flipped);
        expect(Math.abs(c.area - c0.area)).toBeLessThan(c0.area * 1e-6);
      });
    }
    expect(coarser).toBeGreaterThan(0);
    terrain.update!(overhead(terrain, 3000), 1e9);
    meshes(terrain).forEach((m, i) => expect(drawn(m)).toEqual(level0[i]));
  }, 60000);

  it('only leaves out ground the camera cannot see', () => {
    const track = new Track(ROUTES[id]());
    const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.3, 6000);
    const a = 0, b = track.idx(Math.round(40 / track.ds));
    cam.position.set(track.x[a], track.terrainHeight(track.x[a], track.z[a]) + 3, track.z[a]);
    cam.lookAt(track.x[b], track.terrainHeight(track.x[b], track.z[b]) + 1, track.z[b]);
    cam.updateMatrixWorld();
    terrain.update!(cam, 1e9); // level 0 everywhere: only culling changes what is drawn
    const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const v = new THREE.Vector3();
    let total = 0, kept = 0;
    meshes(terrain).forEach((m, i) => {
      const p = m.geometry.getAttribute('position');
      const now = new Set<string>();
      const idx = drawn(m);
      for (let t = 0; t < idx.length; t += 3) now.add(`${idx[t]},${idx[t + 1]},${idx[t + 2]}`);
      const all = level0[i];
      total += all.length / 3;
      kept += idx.length / 3;
      for (let t = 0; t < all.length; t += 3) {
        let seen = false;
        for (let c = 0; c < 3 && !seen; c++) seen = frustum.containsPoint(v.fromBufferAttribute(p, all[t + c]));
        if (seen) expect(now.has(`${all[t]},${all[t + 1]},${all[t + 2]}`)).toBe(true);
      }
    });
    // some ground behind the camera is left out (how much depends on the route's shape)
    expect(kept).toBeLessThan(total * 0.9);
  }, 60000);
});
