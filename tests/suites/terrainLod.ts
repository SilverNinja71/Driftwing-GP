// Per-route checks of the terrain's levels of detail and culling, on every route of every city
// (dealt out over tests/terrainLod.{0..3}.test.ts).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../../src/world/routes';
import { Track } from '../../src/world/track';
import { buildTerrain } from '../../src/world/terrainMesh';
import { routeShard, noteEmpty } from './shards';
import { PRESETS } from '../../src/render/quality';
import { CHASE } from '../../src/game/camera';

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

export function terrainLodChecks(k: number, n: number) {
  const ids = routeShard(k, n);
  noteEmpty(ids.length);
  describe.each(ids)('terrain levels of %s', (id) => {
  const terrain = buildTerrain(new Track(ROUTES[id]()), new THREE.MeshStandardMaterial(), PRESETS.medium.terrainDetail);
  const level0 = meshes(terrain).map((m) => Array.from(m.geometry.index!.array));

  it('draws exactly the built geometry at level 0', () => {
    const cam = overhead(terrain, 3000);
    // first as coarse as each chunk goes, so the level-0 lists are really written back, not left over
    const versions = meshes(terrain).map((m) => m.geometry.index!.version);
    terrain.update!(cam, 1e-6);
    expect(meshes(terrain).some((m, i) => m.geometry.index!.version !== versions[i])).toBe(true);
    // an infinitely tall frame: every pixel counts, so every chunk draws level 0 (at any finite size a
    // perfectly flat chunk's coarser level, with no error at all, is free, and is taken)
    terrain.update!(cam, Infinity);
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
    terrain.update!(overhead(terrain, 3000), Infinity);
    meshes(terrain).forEach((m, i) => expect(drawn(m)).toEqual(level0[i]));
  }, 60000);

  it('keeps a coarse chunk within half a pixel of level 0 from the chase camera (1080 px frame)', () => {
    const track = new Track(ROUTES[id]());
    const s = CHASE[0];
    const cam = new THREE.PerspectiveCamera(s.fov, 16 / 9, 0.3, 4000);
    const H = 1080, W = 1920;
    const P = new THREE.Vector3(), Q = new THREE.Vector3();
    let worst = 0;
    const step = Math.max(1, Math.round(60 / track.ds));
    for (let i = 0; i < track.n; i += step) {
      // the chase camera behind a car on the road at sample i, as camera.ts places it
      const j = track.idx(i + 1);
      const hx = track.x[j] - track.x[i], hz = track.z[j] - track.z[i], hl = Math.hypot(hx, hz) || 1;
      const dx = hx / hl, dz = hz / hl, y = track.y[i];
      cam.position.set(track.x[i] - dx * s.dist, y + s.height, track.z[i] - dz * s.dist);
      cam.lookAt(track.x[i] + dx * s.lookAhead, y + s.lookUp, track.z[i] + dz * s.lookAhead);
      cam.updateMatrixWorld();
      terrain.update!(cam, H);
      const view = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      meshes(terrain).forEach((m, mi) => {
        const idx = drawn(m);
        if (idx.length === level0[mi].length) return;
        const p = m.geometry.getAttribute('position').array as Float32Array;
        // the drawn ground triangles, filed by the 16 m squares their footprint covers
        const G = 16, cells = new Map<string, number[]>();
        const used = new Uint8Array(p.length / 3);
        for (let t = 0; t < idx.length; t += 3) {
          const a = idx[t], b = idx[t + 1], c = idx[t + 2];
          used[a] = used[b] = used[c] = 1;
          const cross = (p[b * 3] - p[a * 3]) * (p[c * 3 + 2] - p[a * 3 + 2]) - (p[c * 3] - p[a * 3]) * (p[b * 3 + 2] - p[a * 3 + 2]);
          if (Math.abs(cross) < 1e-4) continue; // a skirt
          const x0 = Math.floor(Math.min(p[a * 3], p[b * 3], p[c * 3]) / G), x1 = Math.floor(Math.max(p[a * 3], p[b * 3], p[c * 3]) / G);
          const z0 = Math.floor(Math.min(p[a * 3 + 2], p[b * 3 + 2], p[c * 3 + 2]) / G), z1 = Math.floor(Math.max(p[a * 3 + 2], p[b * 3 + 2], p[c * 3 + 2]) / G);
          for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
            const k = `${gx},${gz}`;
            let l = cells.get(k);
            if (!l) cells.set(k, (l = []));
            l.push(t);
          }
        }
        // each ground point level 0 has and the drawn ground leaves out: where the drawn surface
        // passes over it, the two must project within half a pixel of each other
        for (const v of new Set(level0[mi])) {
          if (used[v]) continue;
          const x = p[v * 3], yv = p[v * 3 + 1], z = p[v * 3 + 2];
          P.set(x, yv, z);
          if (!view.containsPoint(P)) continue;
          const list = cells.get(`${Math.floor(x / G)},${Math.floor(z / G)}`);
          if (!list) continue; // culled ground: not drawn at all
          for (const t of list) {
            const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
            const d = (p[b + 2] - p[c + 2]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 2] - p[c + 2]);
            const u = ((p[b + 2] - p[c + 2]) * (x - p[c]) + (p[c] - p[b]) * (z - p[c + 2])) / d;
            const w = ((p[c + 2] - p[a + 2]) * (x - p[c]) + (p[a] - p[c]) * (z - p[c + 2])) / d;
            if (u < -1e-6 || w < -1e-6 || u + w > 1 + 1e-6) continue;
            Q.set(x, u * p[a + 1] + w * p[b + 1] + (1 - u - w) * p[c + 1], z);
            P.set(x, yv, z).project(cam);
            Q.project(cam);
            const px = Math.hypot((P.x - Q.x) * W / 2, (P.y - Q.y) * H / 2);
            worst = Math.max(worst, px);
            expect(px, `${m.name} at ${x},${z}`).toBeLessThanOrEqual(0.5 + 1e-3);
            break;
          }
        }
      });
    }
    // (a route whose coarse levels never come into view checks nothing, and passes)
    expect(worst).toBeLessThanOrEqual(0.5 + 1e-3);
  }, 120000);

  it('only leaves out ground the camera cannot see', () => {
    const track = new Track(ROUTES[id]());
    const cam = new THREE.PerspectiveCamera(50, 16 / 9, 0.3, 6000);
    const a = 0, b = track.idx(Math.round(40 / track.ds));
    cam.position.set(track.x[a], track.terrainHeight(track.x[a], track.z[a]) + 3, track.z[a]);
    cam.lookAt(track.x[b], track.terrainHeight(track.x[b], track.z[b]) + 1, track.z[b]);
    cam.updateMatrixWorld();
    terrain.update!(cam, Infinity); // level 0 everywhere: only culling changes what is drawn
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
}
