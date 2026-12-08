import { describe, it, expect, beforeAll, afterAll, vi } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { buildRoad, type RoadBuild } from '../src/world/roadMesh';

const paint: unknown = new Proxy({}, {
  get: (_o, key) => key === 'measureText' ? () => ({ width: 0 })
    : key === 'getImageData' ? (_x: number, _y: number, w: number, h: number) => ({ data: new Uint8ClampedArray(w * h * 4) })
    : key.toString().startsWith('create') ? () => ({ addColorStop() {} })
    : () => {},
  set: () => true,
});

describe('road drawn only where it is in view', () => {
  let track: Track, road: RoadBuild;
  const full = new Map<THREE.Mesh, Uint32Array>();
  const culled = () => (road.group.children as THREE.Mesh[]).filter((o) => o.name === 'road-surface' || o.name.startsWith('barrier-'));
  beforeAll(() => {
    vi.stubGlobal('document', { createElement: () => ({ width: 0, height: 0, getContext: () => paint }) });
    track = new Track(ROUTES['japan-gates']());
    road = buildRoad(track);
    for (const m of culled()) full.set(m, Uint32Array.from(m.geometry.getIndex()!.array));
  });
  afterAll(() => { road.dispose(); vi.unstubAllGlobals(); });

  const drawn = (m: THREE.Mesh) => {
    const idx = m.geometry.getIndex()!;
    const n = Math.min(idx.count, m.geometry.drawRange.count);
    const set = new Set<string>();
    for (let t = 0; t < n; t += 3) set.add(`${idx.getX(t)},${idx.getX(t + 1)},${idx.getX(t + 2)}`);
    return set;
  };

  it('keeps every triangle with a corner in view, and leaves out most of the rest', () => {
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.3, 4000);
    const i = Math.floor(track.n * 0.4), j = track.idx(i + Math.round(30 / track.ds));
    cam.position.set(track.x[i], track.y[i] + 2, track.z[i]);
    cam.lookAt(track.x[j], track.y[j] + 1, track.z[j]);
    cam.updateMatrixWorld();
    road.update!(cam);
    const frustum = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
    const v = new THREE.Vector3();
    let total = 0, kept = 0;
    for (const m of culled()) {
      const all = full.get(m)!, now = drawn(m), pos = m.geometry.getAttribute('position');
      total += all.length / 3;
      kept += now.size;
      for (let t = 0; t < all.length; t += 3) {
        let seen = false;
        for (let c = 0; c < 3 && !seen; c++) seen = frustum.containsPoint(v.fromBufferAttribute(pos, all[t + c]));
        if (seen) expect(now.has(`${all[t]},${all[t + 1]},${all[t + 2]}`)).toBe(true);
      }
    }
    expect(kept).toBeLessThan(total * 0.8);
  });

  it('draws it all again when all of it is in view', () => {
    const cam = new THREE.OrthographicCamera(-5000, 5000, 5000, -5000, 1, 20000);
    cam.position.set(0, 9000, 0);
    cam.lookAt(0, 0, 0);
    cam.updateMatrixWorld();
    road.update!(cam);
    for (const m of culled()) {
      const all = full.get(m)!;
      expect(drawn(m).size).toBe(all.length / 3);
      expect(m.castShadow).toBe(false);
    }
  });

  it('draws nothing and uploads nothing when it looks at empty sky', () => {
    const cam = new THREE.PerspectiveCamera(30, 16 / 9, 0.3, 4000);
    const i = Math.floor(track.n * 0.4);
    cam.position.set(track.x[i], track.y[i] + 3000, track.z[i]);
    cam.lookAt(track.x[i], track.y[i] + 6000, track.z[i] + 1);
    cam.updateMatrixWorld();
    // first a view with some road in it, so the next one changes the list
    const low = new THREE.PerspectiveCamera(60, 16 / 9, 0.3, 4000);
    low.position.set(track.x[i], track.y[i] + 2, track.z[i]);
    low.lookAt(track.x[track.idx(i + 10)], track.y[i], track.z[track.idx(i + 10)]);
    low.updateMatrixWorld();
    road.update!(low);
    const versions = culled().map((m) => m.geometry.getIndex()!.version);
    road.update!(cam);
    culled().forEach((m, k) => {
      expect(m.geometry.drawRange.count).toBe(0);
      expect(m.geometry.getIndex()!.version).toBe(versions[k]);
    });
  });
});
