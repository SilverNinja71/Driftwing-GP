// The same checks on every way the scenery can be drawn (tree by tree, cells, batched), on every
// route of every city (dealt out over tests/sceneryPaths.{0,1}.test.ts): every tree clearly in the
// race camera's view is drawn, none twice, as the camera drives on, turns and jumps; nothing the
// view draws casts a shadow, the shadow copies sit on the shadow layer only; dispose empties it all.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../../src/world/routes';
import { Track } from '../../src/world/track';
import { placeScenery, type SceneryItem } from '../../src/world/sceneryLayout';
import { buildScenery, createSceneryMaterial, SCENERY_SHADOW_LAYER, type SceneryPath } from '../../src/world/scenery';
import { routeShard, noteEmpty } from './shards';

const PATHS: SceneryPath[] = ['pertree', 'cells', 'batched'];
const MAX = 650; // Medium's scenery distance
const key = (x: number, z: number) => `${Math.fround(x)},${Math.fround(z)}`;

/** Where each drawn tree stands (x, z of its matrix), counting repeats, as the renderer would draw
 *  them for `cam` (a batch culls its trees just before its draw). */
function drawnTrees(group: THREE.Group, cam: THREE.Camera) {
  const out = new Map<string, number>();
  const add = (x: number, z: number) => { const k = key(x, z); out.set(k, (out.get(k) ?? 0) + 1); };
  const m = new THREE.Matrix4();
  for (const o of group.children) {
    if (!o.visible || o.layers.mask !== 1) continue;
    if ((o as THREE.BatchedMesh).isBatchedMesh) {
      const b = o as THREE.BatchedMesh;
      b.onBeforeRender({} as THREE.WebGLRenderer, new THREE.Scene(), cam, b.geometry, b.material as THREE.Material, null as unknown as THREE.Group);
      for (let id = 0; id < b.instanceCount; id++) {
        if (!b.getVisibleAt(id)) continue;
        b.getMatrixAt(id, m);
        add(m.elements[12], m.elements[14]);
      }
    } else if ((o as THREE.InstancedMesh).isInstancedMesh) {
      const im = o as THREE.InstancedMesh, a = im.instanceMatrix.array;
      for (let i = 0; i < im.count; i++) add(a[i * 16 + 12], a[i * 16 + 14]);
    }
  }
  return out;
}

/** The trees whose foot is well inside the view and nearer than `near` metres. */
function clearlyInView(items: SceneryItem[], cam: THREE.PerspectiveCamera, near: number) {
  const view = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
  const p = new THREE.Vector3();
  return items.filter((it) => {
    p.set(it.x, it.y, it.z);
    if (p.distanceTo(cam.position) > near) return false;
    return view.planes.every((pl) => pl.distanceToPoint(p) > 3);
  });
}

export function sceneryPathChecks(k: number, n: number) {
  const ids = routeShard(k, n);
  noteEmpty(ids.length);
  describe.each(ids)('scenery paths on %s', (id) => {
    const track = new Track(ROUTES[id]());
    const items = placeScenery(track, 0.75);
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 4000);
    /** the race camera a few metres over the road at sample i, looking `turn` radians off ahead */
    const place = (i: number, turn = 0) => {
      const j = track.idx(i + Math.round(30 / track.ds));
      const dx = track.x[j] - track.x[i], dz = track.z[j] - track.z[i];
      const c = Math.cos(turn), s = Math.sin(turn);
      cam.position.set(track.x[i], track.y[i] + 2.5, track.z[i]);
      cam.lookAt(track.x[i] + dx * c - dz * s, track.y[j] + 1, track.z[i] + dx * s + dz * c);
      cam.updateMatrixWorld();
    };

    it.each(PATHS)('%s: draws every tree clearly in view, none twice, driving, turning and jumping', (path) => {
      const sc = buildScenery(items, createSceneryMaterial(), true, track.def.city, { batched: path === 'batched', perTree: path === 'pertree' });
      const check = () => {
        sc.update(cam, MAX, undefined, 1080);
        const drawn = drawnTrees(sc.group, cam);
        for (const [, count] of drawn) expect(count).toBe(1);
        const want = clearlyInView(items, cam, MAX * 0.9);
        for (const it of want) expect(drawn.has(key(it.x, it.z)), `${it.kind} at ${it.x.toFixed(1)},${it.z.toFixed(1)}`).toBe(true);
        return want.length;
      };
      let seen = 0;
      // driving: about 1.5 m a frame, a few frames at each of several places along the route
      for (const at of [0.1, 0.35, 0.6, 0.85]) {
        const i0 = Math.floor(track.n * at);
        for (let f = 0; f < 6; f++) { place(track.idx(i0 + f)); seen += check(); }
        // a turn of the head and a jump (a replay cut) must show every tree that same frame
        place(track.idx(i0 + 6), 0.6); seen += check();
        place(track.idx(i0 + Math.floor(track.n / 3)), -0.4); seen += check();
      }
      expect(seen).toBeGreaterThan(0);
      sc.dispose();
      expect(sc.group.children.length).toBe(0);
    }, 120000);

    it.each(PATHS)('%s: only the shadow copies cast, on the shadow layer', (path) => {
      const sc = buildScenery(items, createSceneryMaterial(), true, track.def.city, { batched: path === 'batched', perTree: path === 'pertree' });
      const sun = new THREE.DirectionalLight();
      sun.castShadow = true;
      const c = sun.shadow.camera;
      c.left = -60; c.right = 60; c.top = 60; c.bottom = -60; c.near = 1; c.far = 600;
      c.updateProjectionMatrix();
      for (const at of [0.2, 0.5, 0.8]) {
        place(Math.floor(track.n * at));
        sun.target.position.copy(cam.position);
        sun.position.copy(cam.position).add(new THREE.Vector3(120, 200, 60));
        sc.update(cam, MAX, sun, 1080);
        for (const o of sc.group.children as THREE.Mesh[]) {
          if (o.layers.mask === 1 << SCENERY_SHADOW_LAYER) {
            expect(o.castShadow).toBe(true);
          } else expect(o.castShadow).toBe(false);
        }
      }
      sc.dispose();
    }, 60000);
  });
}
