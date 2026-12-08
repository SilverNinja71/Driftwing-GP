import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { placeScenery } from '../src/world/sceneryLayout';
import { batchable, buildScenery, createSceneryMaterial, kindGeometry, SCENERY_SHADOW_LAYER } from '../src/world/scenery';

// The batched path must draw the same trees as the instanced one: the same shapes, matrices and
// colours, the same cells shown, the same cells simple, and the same shadow casters.
const track = new Track(ROUTES['japan-gates']());
const city = track.def.city;
const items = placeScenery(track, 0.75);
const MAX = 650;

const key = (a: ArrayLike<number>, o: number, n: number) => Array.from({ length: n }, (_, k) => a[o + k]).join(',');
const instanced = (g: THREE.Group) => g.children.filter((o): o is THREE.InstancedMesh => (o as THREE.InstancedMesh).isInstancedMesh);
const batches = (g: THREE.Group) => g.children.filter((o): o is THREE.BatchedMesh => (o as THREE.BatchedMesh).isBatchedMesh);

/** Every tree the instanced build draws: its matrix -> what it draws now (null: nothing). */
function instancedState(g: THREE.Group) {
  const byName = new Map(instanced(g).map((m) => [m.name, m]));
  const out = new Map<string, { verts: number; colour: string; visible: boolean }>();
  for (const m of instanced(g)) {
    if (m.name.startsWith('shadow-') || m.name.endsWith('~1')) continue;
    const simple = byName.get(`${m.name}~1`);
    const shown = simple?.visible ? simple : m;
    for (let i = 0; i < m.count; i++) {
      out.set(key(m.instanceMatrix.array, i * 16, 16), {
        verts: shown.geometry.getAttribute('position').count,
        colour: key(m.instanceColor!.array, i * 3, 3),
        visible: m.visible || !!simple?.visible,
      });
    }
  }
  return out;
}
function batchedState(g: THREE.Group) {
  const out = new Map<string, { verts: number; colour: string; visible: boolean }>();
  const mat = new THREE.Matrix4(), col = new THREE.Color();
  const ma: number[] = [], ca: number[] = [];
  for (const b of batches(g)) {
    for (let id = 0; id < b.instanceCount; id++) {
      b.getMatrixAt(id, mat).toArray(ma);
      b.getColorAt(id, col).toArray(ca);
      // through float32, as the texture holds them
      const k = key(Float32Array.from(ma), 0, 16);
      expect(out.has(k)).toBe(false);
      out.set(k, {
        verts: b.getGeometryRangeAt(b.getGeometryIdAt(id)).vertexCount,
        colour: key(Float32Array.from(ca), 0, 3),
        visible: b.getVisibleAt(id),
      });
    }
  }
  return out;
}
/** Draw the batches as the renderer would for `cam`: each culls its trees before the draw. */
function draw(g: THREE.Group, cam: THREE.Camera) {
  cam.updateMatrixWorld();
  for (const b of batches(g)) b.onBeforeRender({} as THREE.WebGLRenderer, new THREE.Scene(), cam, b.geometry, b.material as THREE.Material, null as unknown as THREE.Group);
}
const viewOf = (cam: THREE.Camera) => new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
/** A tree of a cell in sight that the batch hides must be out of view: its shape's own sphere
 *  (smaller than the batch's grown one) misses the camera's frustum. */
function expectOutOfView(view: THREE.Frustum, geometry: THREE.BufferGeometry, m: THREE.Matrix4) {
  expect(view.intersectsSphere(geometry.boundingSphere!.clone().applyMatrix4(m))).toBe(false);
}
/** The batched trees against the instanced ones after `draw`: the same trees with the same colours;
 *  where a cell is shown, the same shapes, and each tree shown unless out of view; nothing else shown. */
function expectSame(a: THREE.Group, b: THREE.Group, cam: THREE.Camera) {
  draw(b, cam);
  const view = viewOf(cam);
  const x = instancedState(a), y = batchedState(b);
  expect(y.size).toBe(x.size);
  const geoOf = new Map<string, THREE.BufferGeometry>();
  for (const m of instanced(a)) for (let i = 0; i < m.count; i++) if (!m.name.endsWith('~1')) geoOf.set(key(m.instanceMatrix.array, i * 16, 16), m.geometry);
  let shown = 0, culled = 0;
  for (const [k, v] of x) {
    const w = y.get(k);
    expect(w).toBeDefined();
    expect(w!.colour).toBe(v.colour);
    if (!v.visible) { expect(w!.visible).toBe(false); continue; }
    expect(w!.verts).toBe(v.verts);
    if (w!.visible) { shown++; continue; }
    culled++;
    expectOutOfView(view, geoOf.get(k)!, new THREE.Matrix4().fromArray(k.split(',').map(Number)));
  }
  return { shown, culled };
}

/** Each instanced tree with its batched twin (found by matrix), to compare step after step. */
function correspond(a: THREE.Group, b: THREE.Group) {
  const at = new Map<string, [THREE.BatchedMesh, number]>();
  const mat = new THREE.Matrix4(), ma: number[] = [];
  for (const x of batches(b)) for (let id = 0; id < x.instanceCount; id++) at.set(key(Float32Array.from(x.getMatrixAt(id, mat).toArray(ma)), 0, 16), [x, id]);
  const byName = new Map(instanced(a).map((m) => [m.name, m]));
  const out: { mesh: THREE.InstancedMesh; index: number; simple: THREE.InstancedMesh | undefined; batch: THREE.BatchedMesh; id: number }[] = [];
  for (const m of instanced(a)) {
    if (m.name.startsWith('shadow-') || m.name.endsWith('~1')) continue;
    for (let i = 0; i < m.count; i++) {
      const [batch, id] = at.get(key(m.instanceMatrix.array, i * 16, 16))!;
      out.push({ mesh: m, index: i, simple: byName.get(`${m.name}~1`), batch, id });
    }
  }
  return out;
}

function makeSun(focus: THREE.Vector3) {
  const sun = new THREE.DirectionalLight();
  sun.castShadow = true;
  const cam = sun.shadow.camera;
  cam.left = -60; cam.right = 60; cam.top = 60; cam.bottom = -60; cam.near = 1; cam.far = 600;
  cam.updateProjectionMatrix();
  sun.target.position.copy(focus);
  sun.position.copy(focus).add(new THREE.Vector3(120, 200, 80));
  return sun;
}

describe('batched scenery', () => {
  it('holds the same trees, shapes and colours as the instanced meshes, in a few batches', { timeout: 30000 }, () => {
    const a = buildScenery(items, createSceneryMaterial(), true, city);
    const b = buildScenery(items, createSceneryMaterial(), true, city, { batched: true });
    expect(a.batched).toBe(false);
    expect(b.batched).toBe(true);
    const cam = new THREE.PerspectiveCamera(60);
    const i = Math.floor(track.n * 0.3);
    cam.position.set(track.x[i], track.y[i] + 1.5, track.z[i]);
    a.update(cam, MAX); b.update(cam, MAX);
    const { shown, culled } = expectSame(a.group, b.group, cam);
    expect(shown).toBeGreaterThan(100);
    expect(culled).toBeGreaterThan(100);
    const list = batches(b.group);
    expect(list.length).toBeGreaterThan(1);
    expect(list.length).toBeLessThan(40);
    expect(list.some((x) => x.name.startsWith('batch-near'))).toBe(true);
    expect(list.some((x) => x.name.startsWith('batch-far'))).toBe(true);
    for (const x of list) {
      expect(x.castShadow).toBe(false);
      expect(x.receiveShadow).toBe(x.name.startsWith('batch-near'));
      expect(x.perObjectFrustumCulled).toBe(false); // culled by the scenery itself, cheaper
    }
    // only the shadow sets are instanced meshes
    expect(instanced(b.group).every((m) => m.name.startsWith('shadow-') && m.layers.mask === 1 << SCENERY_SHADOW_LAYER)).toBe(true);
    a.dispose(); b.dispose();
  });

  it('switches and shows cells exactly as the instanced meshes do, on the way round and with a long lens', { timeout: 60000 }, () => {
    const a = buildScenery(items, createSceneryMaterial(), true, city);
    const b = buildScenery(items, createSceneryMaterial(), true, city, { batched: true });
    const cam = new THREE.PerspectiveCamera(60);
    let simple = 0, detailed = 0;
    const twins = correspond(a.group, b.group);
    expect(twins.length).toBe(items.length);
    const range = { vertexCount: 0 } as ReturnType<THREE.BatchedMesh['getGeometryRangeAt']>;
    for (let f = 0; f < 1; f += 0.025) {
      const i = Math.floor(track.n * f);
      cam.position.set(track.x[i], track.y[i] + 1.5, track.z[i]);
      // every few steps a photo camera: a long lens on a tall frame moves the switch out
      const photo = Math.round(f * 40) % 4 === 3;
      cam.fov = photo ? 20 : 60; cam.updateProjectionMatrix();
      const sun = makeSun(cam.position);
      a.update(cam, MAX, sun, photo ? 2160 : 1080);
      b.update(cam, MAX, sun, photo ? 2160 : 1080);
      draw(b.group, cam);
      const view = viewOf(cam);
      for (const t of twins) {
        const visible = t.mesh.visible || !!t.simple?.visible;
        if (!visible) { expect(t.batch.getVisibleAt(t.id)).toBe(false); continue; }
        if (!t.batch.getVisibleAt(t.id)) expectOutOfView(view, t.mesh.geometry, t.mesh.getMatrixAt(t.index, new THREE.Matrix4()));
        const shown = t.simple?.visible ? t.simple : t.mesh;
        expect(t.batch.getGeometryRangeAt(t.batch.getGeometryIdAt(t.id), range).vertexCount).toBe(shown.geometry.getAttribute('position').count);
        if (t.simple) { if (shown === t.simple) simple++; else detailed++; }
      }
      // and the same shadow casters
      const sa = new Map(instanced(a.group).filter((m) => m.name.startsWith('shadow-')).map((m) => [m.name, m]));
      for (const set of instanced(b.group).filter((m) => m.name.startsWith('shadow-'))) {
        const t = sa.get(set.name)!;
        expect(set.count).toBe(t.count);
        expect(set.visible).toBe(t.visible);
        expect(key(set.instanceMatrix.array, 0, set.count * 16)).toBe(key(t.instanceMatrix.array, 0, t.count * 16));
      }
    }
    expect(simple).toBeGreaterThan(0);
    expect(detailed).toBeGreaterThan(0);
    a.dispose(); b.dispose();
  });

  it('culls each tree by a sphere grown by the reach of the wind', () => {
    const b = buildScenery(items, createSceneryMaterial(), false, city, { batched: true });
    const s = new THREE.Sphere();
    let grown = 0;
    for (const x of batches(b.group)) {
      for (let id = 0; id < x.instanceCount; id++) {
        const g = x.getGeometryIdAt(id);
        const verts = x.getGeometryRangeAt(g).vertexCount;
        x.getBoundingSphereAt(g, s);
        // find the shape it is: a swaying one has a bigger sphere than its own
        for (const kind of ['cedar', 'pine', 'blossom', 'bamboo'] as const) for (const lod of [0, 1]) {
          const geo = kindGeometry(city, kind, lod);
          if (geo.getAttribute('position').count !== verts) continue;
          geo.computeBoundingSphere();
          expect(s.center.distanceTo(geo.boundingSphere!.center)).toBeLessThan(1e-6);
          expect(s.radius).toBeGreaterThan(geo.boundingSphere!.radius);
          grown++;
        }
        break;
      }
    }
    expect(grown).toBeGreaterThan(0);
    b.dispose();
  });

  it('falls back to instanced meshes for shapes that cannot share a batch', () => {
    const g1 = kindGeometry(city, 'cedar', 0), g2 = kindGeometry(city, 'pine', 0);
    expect(batchable([g1, g2])).toBe(true);
    const g3 = g2.clone();
    g3.deleteAttribute('aSway');
    expect(batchable([g1, g3])).toBe(false);
    const g4 = g2.clone();
    g4.setIndex([0, 1, 2]);
    expect(batchable([g1, g4])).toBe(false);
  });

  it('culls again only when the view or a cell in sight changes', () => {
    const b = buildScenery(items, createSceneryMaterial(), false, city, { batched: true });
    const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 5000);
    const i = Math.floor(track.n * 0.5);
    cam.position.set(track.x[i], track.y[i] + 1.5, track.z[i]);
    cam.lookAt(track.x[i + 20], track.y[i + 20] + 1.5, track.z[i + 20]);
    b.update(cam, MAX);
    draw(b.group, cam);
    const list = batches(b.group);
    const shown = () => list.map((x) => { let n = 0; for (let id = 0; id < x.instanceCount; id++) n += +x.getVisibleAt(id); return n; });
    const before = shown();
    expect(before.reduce((p, q) => p + q, 0)).toBeGreaterThan(0);
    // the batch lists its trees again only after a change
    const changed = (x: THREE.BatchedMesh) => (x as unknown as { _visibilityChanged: boolean })._visibilityChanged;
    expect(list.every((x) => !changed(x))).toBe(true);
    draw(b.group, cam);
    expect(list.every((x) => !changed(x))).toBe(true);
    // turned round: other trees
    cam.rotateY(Math.PI);
    b.update(cam, MAX);
    draw(b.group, cam);
    expect(shown()).not.toEqual(before);
    cam.rotateY(Math.PI);
    b.update(cam, MAX);
    draw(b.group, cam);
    expect(shown()).toEqual(before);
    b.dispose();
  });

  it('frees every batch on dispose', () => {
    const b = buildScenery(items, createSceneryMaterial(), true, city, { batched: true });
    const list = batches(b.group);
    let freed = 0;
    for (const x of list) x.addEventListener('dispose', () => freed++);
    const geo = list[0].geometry;
    let geoFreed = false;
    geo.addEventListener('dispose', () => { geoFreed = true; });
    b.dispose();
    expect(freed).toBe(list.length);
    expect(geoFreed).toBe(true);
    expect(b.group.children.length).toBe(0);
  });

  it('draws the wind sway from the batch matrix in a batched mesh', () => {
    const mat = createSceneryMaterial();
    const sh = { uniforms: {}, vertexShader: THREE.ShaderLib.standard.vertexShader, fragmentShader: THREE.ShaderLib.standard.fragmentShader } as unknown as THREE.WebGLProgramParametersWithUniforms;
    mat.onBeforeCompile(sh, undefined as unknown as THREE.WebGLRenderer);
    const v = sh.vertexShader;
    expect(v).toContain('modelMatrix * batchingMatrix');
    // batchingMatrix is set before the sway reads it
    expect(v.indexOf('#include <batching_vertex>')).toBeLessThan(v.indexOf('vSway = aSway'));
  });
});

describe('scenery path from the address', () => {
  it('draws cells unless ?scenery=batched asks for batches (and multi-draw exists)', async () => {
    const { sceneryBatched } = await import('../src/world/scenery');
    expect(sceneryBatched(true, '')).toBe(false);
    expect(sceneryBatched(true, '?scenery=cells')).toBe(false);
    expect(sceneryBatched(true, '?quality=high&scenery=batched')).toBe(true);
    expect(sceneryBatched(false, '?scenery=batched')).toBe(false);
    expect(sceneryBatched(false, '')).toBe(false);
  });
});

describe('scenery path chosen from the address', () => {
  it('draws tree by tree by default; ?scenery=cells and ?scenery=batched pick the others', async () => {
    const { sceneryPath } = await import('../src/world/scenery');
    expect(sceneryPath(true, '')).toBe('pertree');
    expect(sceneryPath(false, '?quality=low')).toBe('pertree');
    expect(sceneryPath(true, '?scenery=pertree')).toBe('pertree');
    expect(sceneryPath(true, '?scenery=cells')).toBe('cells');
    expect(sceneryPath(true, '?scenery=batched')).toBe('batched');
    expect(sceneryPath(false, '?scenery=batched')).toBe('cells'); // batches need multi-draw
  });
});
