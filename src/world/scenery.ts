// Scenery meshes: the city's trees, shrubs and rocks (its art module draws their shapes), drawn as
// instanced meshes in cells so the camera culls them, with simpler trees far off.
// Canopies use soft "cluster" normals and a little light shining through them from behind,
// so they read as foliage rather than piles of balls. Placement lives in sceneryLayout.ts.

import * as THREE from 'three';
import { worldUniforms } from './terrainMesh';
import type { SceneryItem, SceneryKind } from './sceneryLayout';
import { cityOf } from '../cities';
import { cityArt } from '../cities/art';
import { buildTreeScenery } from './sceneryTrees';
import type { SceneryKit } from '../cities/types';

/** One kind's shape at scale 1 in a city, at a level of detail (0 is the nearest). */
export function kindGeometry(city: string, kind: SceneryKind, lod: number) {
  return cityArt(city).sceneryGeometry(kind, lod);
}

/** One material for all scenery: sway in the wind and light through the leaves. */
export function createSceneryMaterial() {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0 });
  mat.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nuniform float uTime;\nvarying float vSway;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vSway = aSway;
  if (aSway > 0.0) {
  #if defined( USE_BATCHING )
    vec3 dwIP = (modelMatrix * batchingMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  #elif defined( USE_INSTANCING )
    vec3 dwIP = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  #else
    vec3 dwIP = (modelMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
  #endif
    float ph = dot(dwIP.xz, vec2(0.37, 0.21));
    float w = sin(uTime * 1.1 + ph) * 0.6 + sin(uTime * 2.3 + ph * 1.7) * 0.25;
    float k = aSway * transformed.y * transformed.y * 0.0016;
    transformed.x += w * k;
    transformed.z += w * k * 0.6;
  }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vSway;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  #ifdef USE_FOG
  // sunlight through the leaves when looking towards the sun
  if (vSway > 0.0) {
    vec3 dwV = normalize(vFogDir);
    float back = pow(max(dot(dwV, dwSunView.xyz), 0.0), 3.0);
    vec3 sunV = normalize((viewMatrix * vec4(dwSunView.xyz, 0.0)).xyz);
    float shaded = 1.0 - max(dot(normal, sunV), 0.0);
    totalEmissiveRadiance += diffuseColor.rgb * dwSunGlow * back * (0.4 + 0.6 * shaded) * 4.0 * vSway;
  }
  #endif`);
  };
  return mat;
}

export interface SceneryBuild {
  group: THREE.Group;
  /** whether the trees are drawn as batches (SceneryOptions.batched, and the city's shapes allow it) */
  batched?: boolean;
  /** the way it draws: tree by tree, cells or batches (set by buildScenery) */
  path?: SceneryPath;
  /** show cells within `maxDist` of the camera (fog hides the rest), draw far-off near cells with the
   *  simple trees, and give the sun's shadow map only the trees inside its box. `frameHeight` is the
   *  height in pixels the frame is drawn at. */
  update(camera: THREE.Camera, maxDist: number, sun?: THREE.DirectionalLight, frameHeight?: number): void;
  dispose(): void;
}

/** The ways the scenery can be drawn. */
export type SceneryPath = 'pertree' | 'cells' | 'batched';

/** How to draw the scenery. Tree by tree (sceneryTrees.ts) is the default for every city: true
 *  instancing, each tree culled and at its own level of detail. `?scenery=cells` (a mesh per cell
 *  and kind) or `?scenery=batched` in the address picks another, to compare them; batched also needs
 *  multi-draw (else cells). Batches are not the default: where the browser runs a multi-draw as a
 *  loop (ANGLE does on most backends) a batch is one real draw per visible tree, although
 *  renderer.info counts each multi-draw as one call (docs/engine-budget/AB-REAL-GPU.md). */
export function sceneryPath(multiDraw: boolean, search = typeof location === 'undefined' ? '' : location.search): SceneryPath {
  const mode = new URLSearchParams(search).get('scenery');
  if (mode === 'cells') return 'cells';
  if (mode === 'batched') return multiDraw ? 'batched' : 'cells';
  return 'pertree';
}

/** Whether to draw the scenery batched (sceneryPath is 'batched'). */
export function sceneryBatched(multiDraw: boolean, search = typeof location === 'undefined' ? '' : location.search) {
  return sceneryPath(multiDraw, search) === 'batched';
}

/** The layer of the shadow-casting copies: only the sun's shadow camera draws it (world.ts). */
export const SCENERY_SHADOW_LAYER = 7;
/** A near cell draws the simple trees once its nearest tree is this share of the scenery distance
 *  away (390 m on Medium) in the race camera's view, where the swap moves a tree's outline by 2-3 px. */
const SIMPLE_FROM = 0.6;
/** The race camera's view: 60° tall, on a frame up to 1080 px. */
const RACE_TAN = Math.tan(Math.PI / 6), RACE_FRAME = 1080;
/** Metres past that before a cell turns simple, so one hovering at the line never flickers. */
const SIMPLE_HYSTERESIS = 8;
/** The kinds whose trees cast shadows (the shadow sets), in the city's kit. */
function casterKinds(kit: SceneryKit): SceneryKind[] {
  // a kit may name its casters (E5); default: every kind not shadowless
  return (kit.casters ?? kit.kinds).filter((k) => kit.kinds.includes(k) && !kit.shadowless.includes(k));
}
/** Metres from the camera beyond which a near cell's trees of `kind` turn simple, before hysteresis,
 *  on a lens/frame magnifying them `mag` times the race camera's. */
function simpleFrom(kit: SceneryKit, kind: SceneryKind, maxDist: number, mag: number) {
  // a kit's own per-kind switch (E5 lodAt, metres on Medium's 650 m) can only bring it nearer
  const at = kit.lodAt?.[kind];
  return at === undefined ? maxDist * SIMPLE_FROM * mag : Math.min(maxDist * SIMPLE_FROM, maxDist * (at / 650)) * mag;
}
/** Metres the shadow casters reach past the shadow box, so their set is rebuilt every few frames. */
const SHADOW_REACH = 12;

/** Batched path: a region of this many cells (per side) shares one batch, so the camera skips the
 *  regions out of view whole and only culls the trees of the rest one by one. */
const NEAR_REGION = 3, FAR_REGION = 2;

/** One kind in one near cell: the detailed trees up close, the simple ones far away. Instanced: both
 *  meshes draw the same instances from the same matrix and colour buffers. Batched: the cell's trees
 *  of the kind are instances of a batch, switched between its two geometries. */
interface Pair {
  detailed: THREE.InstancedMesh | null;
  simple: THREE.InstancedMesh | null;
  batch: THREE.BatchedMesh | null;
  /** batched: the trees' instance ids in the batch, and the batch's ids of the two geometries */
  ids: Int32Array | null;
  geo0: number;
  geo1: number;
  /** encloses every tree of the pair (detailed shapes); each tree's matrix, 16 floats apiece */
  sphere: THREE.Sphere;
  matrices: Float32Array;
  count: number;
  /** the kind's place in the kit's kinds */
  kind: number;
  isSimple: boolean;
  /** shadow casters: the shadow set they go in (-1: none) and each tree's bounding sphere (x, y, z, r) */
  caster: number;
  spheres: Float32Array | null;
}
/** Far cells hold simple meshes only; near cells hold pairs. Batched: every tree of the cell is an
 *  instance of `batch` (ids). */
interface Cell {
  meshes: THREE.InstancedMesh[]; pairs: Pair[]; cx: number; cz: number; r: number; far: boolean; vis: boolean;
  batch: THREE.BatchedMesh | null; ids: Int32Array | null;
  /** batched: each tree's culling sphere (x, y, z, r: both its shapes, grown by the wind's reach), a
   *  sphere round them all, and which trees the batch shows now (and how many) */
  cull: Float32Array | null; bound: THREE.Sphere | null; shown: Uint8Array | null; nShown: number;
}
/** Batched path: a batch, its cells, and the view it was last culled for. */
interface BatchCull { batch: THREE.BatchedMesh; cells: Cell[]; dirty: boolean; camera: THREE.Camera | null; view: Float64Array }
/** Batched path, while building: one kind's trees in one cell. */
interface Run { cell: Cell; kind: SceneryKind; pair: Pair | null; matrices: Float32Array; colours: Float32Array }

export interface SceneryOptions {
  /** draw the trees as a few THREE.BatchedMesh (needs WEBGL_multi_draw) instead of an instanced mesh
   *  per cell and kind; falls back to instanced meshes if the city's shapes can't share a batch */
  batched?: boolean;
  /** draw tree by tree (sceneryTrees.ts): true or false overrides the kit's own `perTree` (default:
   *  the kit's, which defaults to cells) */
  perTree?: boolean;
}

/** Whether every geometry can go in one BatchedMesh: the same attributes (size, type, normalized)
 *  and all indexed or none. */
export function batchable(list: THREE.BufferGeometry[]) {
  const ref = list[0];
  if (!ref) return false;
  const names = Object.keys(ref.attributes).sort().join();
  return list.every((g) => {
    if (Boolean(g.index) !== Boolean(ref.index) || Object.keys(g.attributes).sort().join() !== names) return false;
    for (const name in ref.attributes) {
      const a = g.attributes[name] as THREE.BufferAttribute, b = ref.attributes[name] as THREE.BufferAttribute;
      if (!a.array || !b.array || a.itemSize !== b.itemSize || a.normalized !== b.normalized || a.array.constructor !== b.array.constructor) return false;
    }
    return !!g.attributes.position;
  });
}

/** How far the wind can push a vertex of the shape off its rest place (material's sway, at most
 *  0.85 of aSway * y² * 0.0016 along (1, 0, 0.6)). */
function swayReach(g: THREE.BufferGeometry) {
  const sway = g.getAttribute('aSway'), p = g.getAttribute('position');
  if (!sway) return 0;
  let k = 0;
  for (let i = 0; i < p.count; i++) k = Math.max(k, sway.getX(i) * p.getY(i) * p.getY(i));
  return k * 0.0016 * 0.85 * Math.hypot(1, 0.6);
}

export function buildScenery(items: SceneryItem[], material: THREE.MeshStandardMaterial, shadows: boolean, city: string, opts: SceneryOptions = {}): SceneryBuild {
  const group = new THREE.Group();
  group.name = 'scenery';
  const geos = new Map<string, THREE.BufferGeometry>();
  const kit = cityOf(city).kit.scenery, art = cityArt(city);
  const SCENERY_KINDS = kit.kinds;
  for (const k of SCENERY_KINDS) for (const lod of [0, 1]) geos.set(`${k}${lod}`, kindGeometry(city, k, lod));
  const casters: SceneryKind[] = shadows ? casterKinds(kit) : [];
  const casterCount = casters.map(() => 0);
  // a kit may draw its scenery tree by tree instead (sceneryTrees.ts)
  if (opts.perTree ?? kit.perTree) return { ...buildTreeScenery(items, material, shadows, kit, art, geos, SCENERY_SHADOW_LAYER), path: 'pertree' };
  // bucket into cells: small near the road (good culling), large further out
  const buckets = new Map<string, SceneryItem[]>();
  for (const it of items) {
    const size = it.far ? 400 : 160;
    const key = `${it.far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}`;
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = []));
    b.push(it);
  }
  const cells: Cell[] = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), c3 = new THREE.Vector3(), sph = new THREE.Sphere();
  const batched = !!opts.batched && batchable([...geos.values()]);
  const runs: Run[] = [];
  const regionOf = new Map<Cell, string>();
  for (const [key, list] of buckets) {
    const far = key[0] === 'f';
    const cell: Cell = { meshes: [], pairs: [], cx: 0, cz: 0, r: 0, far, vis: false, batch: null, ids: null, cull: null, bound: null, shown: null, nShown: 0 };
    for (const it of list) { cell.cx += it.x; cell.cz += it.z; }
    cell.cx /= list.length; cell.cz /= list.length;
    for (const it of list) cell.r = Math.max(cell.r, Math.hypot(it.x - cell.cx, it.z - cell.cz) + it.radius);
    if (batched) {
      const size = far ? 400 : 160, per = far ? FAR_REGION : NEAR_REGION;
      regionOf.set(cell, `${far ? 'far' : 'near'}${Math.floor(Math.floor(list[0].x / size) / per)},${Math.floor(Math.floor(list[0].z / size) / per)}`);
    }
    for (const kind of SCENERY_KINDS) {
      const mine = list.filter((it) => it.kind === kind);
      if (!mine.length) continue;
      const mesh = batched ? null : new THREE.InstancedMesh(geos.get(`${kind}${far ? 1 : 0}`)!, material, mine.length);
      const matrices = mesh ? (mesh.instanceMatrix.array as Float32Array) : new Float32Array(mine.length * 16);
      const colours = mesh ? null : new Float32Array(mine.length * 3);
      const caster = far ? -1 : casters.indexOf(kind);
      const spheres = caster >= 0 ? new Float32Array(mine.length * 4) : null;
      const ts = geos.get(`${kind}0`)!.boundingSphere!;
      mine.forEach((it, i) => {
        q.setFromAxisAngle(up, it.rot);
        pos.set(it.x, it.y, it.z);
        scl.set(it.scale, it.scale * it.stretch, it.scale);
        m.compose(pos, q, scl);
        if (mesh) mesh.setMatrixAt(i, m);
        else m.toArray(matrices, i * 16);
        if (spheres) {
          c3.copy(ts.center).applyMatrix4(m);
          spheres.set([c3.x, c3.y, c3.z, ts.radius * m.getMaxScaleOnAxis()], i * 4);
        }
        // per-tree colour: a little lighter, darker, greener or drier
        const t = it.tint;
        if (art.sceneryColour) art.sceneryColour(kind, t, col);
        else col.setRGB(0.86 + t * 0.26, 0.88 + ((t * 7.3) % 1) * 0.2, 0.84 + ((t * 3.1) % 1) * 0.2);
        if (mesh) mesh.setColorAt(i, col);
        else col.toArray(colours!, i * 3);
      });
      if (!mesh) {
        // the same sphere an instanced mesh of the detailed trees would have
        const sphere = new THREE.Sphere().makeEmpty(), g0 = geos.get(`${kind}0`)!;
        if (!g0.boundingSphere) g0.computeBoundingSphere();
        for (let i = 0; i < mine.length; i++) sphere.union(sph.copy(g0.boundingSphere!).applyMatrix4(m.fromArray(matrices, i * 16)));
        const pair: Pair | null = far ? null : {
          detailed: null, simple: null, batch: null, ids: null, geo0: -1, geo1: -1,
          sphere, matrices, count: mine.length, kind: SCENERY_KINDS.indexOf(kind), isSimple: false, caster, spheres,
        };
        if (pair) {
          if (caster >= 0) casterCount[caster] += mine.length;
          cell.pairs.push(pair);
        }
        runs.push({ cell, kind, pair, matrices, colours: colours! });
        continue;
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
      mesh.receiveShadow = !far;
      mesh.name = `${kind}-${key}`;
      group.add(mesh);
      if (far) { cell.meshes.push(mesh); continue; }
      const simple = new THREE.InstancedMesh(geos.get(`${kind}1`)!, material, 0);
      simple.instanceMatrix = mesh.instanceMatrix;
      simple.instanceColor = mesh.instanceColor;
      simple.count = mesh.count;
      simple.computeBoundingSphere();
      simple.receiveShadow = true;
      simple.visible = false;
      simple.name = `${kind}-${key}~1`;
      group.add(simple);
      if (caster >= 0) casterCount[caster] += mine.length;
      cell.pairs.push({
        detailed: mesh, simple, batch: null, ids: null, geo0: -1, geo1: -1,
        sphere: mesh.boundingSphere!, matrices, count: mesh.count, kind: SCENERY_KINDS.indexOf(kind), isSimple: false, caster, spheres,
      });
    }
    cells.push(cell);
  }

  // Batched: one batch per region of cells, near and far apart (only near trees take shadows). Every
  // tree is an instance holding its matrix and colour; a near tree swaps between its kind's two
  // shapes with its cell, and all start hidden like the cells. Before each draw of a batch (cull
  // below) it shows just the trees of its cells in sight whose sphere is in the camera's view: both
  // shapes' spheres, grown by the reach of the wind so a swaying edge never pops at the border. The
  // batch itself then only lists the shown trees, and only when that changed.
  const batches: THREE.BatchedMesh[] = [];
  const recOf = new Map<THREE.BatchedMesh, BatchCull>();
  if (batched) {
    const regions = new Map<string, Run[]>();
    for (const run of runs) {
      const rk = regionOf.get(run.cell)!;
      let list = regions.get(rk);
      if (!list) regions.set(rk, (list = []));
      list.push(run);
    }
    const grown = new Map<THREE.BufferGeometry, THREE.Sphere>();
    for (const g of geos.values()) {
      if (!g.boundingSphere) g.computeBoundingSphere();
      const s = g.boundingSphere!.clone();
      s.radius += swayReach(g);
      grown.set(g, s);
    }
    // a tree's culling shape: either of its kind's shapes (far trees only ever draw the simple one)
    const cullShape = (kind: SceneryKind, far: boolean) => {
      const s1 = grown.get(geos.get(`${kind}1`)!)!;
      return far ? s1 : grown.get(geos.get(`${kind}0`)!)!.clone().union(s1);
    };
    for (const [rk, list] of regions) {
      const far = list[0].cell.far;
      const shapes: THREE.BufferGeometry[] = [];
      for (const kind of SCENERY_KINDS) {
        if (!list.some((r) => r.kind === kind)) continue;
        if (!far) shapes.push(geos.get(`${kind}0`)!);
        shapes.push(geos.get(`${kind}1`)!);
      }
      const count = list.reduce((n, r) => n + r.matrices.length / 16, 0);
      const verts = shapes.reduce((n, g) => n + g.attributes.position.count, 0);
      const indices = shapes.reduce((n, g) => n + (g.index?.count ?? 0), 0);
      const batch = new THREE.BatchedMesh(count, verts, Math.max(1, indices), material);
      // the trees are culled here (cull), cheaper than the batch's own test of every tree each draw;
      // sorting them nearest first would cost that again
      batch.perObjectFrustumCulled = false;
      batch.sortObjects = false;
      batch.receiveShadow = !far;
      batch.castShadow = false;
      batch.name = `batch-${rk}`;
      const ids = new Map<THREE.BufferGeometry, number>();
      for (const g of shapes) {
        // the batch keeps a copy of the sphere it is given: give it the grown one
        const own = g.boundingSphere;
        g.boundingSphere = grown.get(g)!;
        ids.set(g, batch.addGeometry(g));
        g.boundingSphere = own;
      }
      const cellIds = new Map<Cell, number[]>(), cellSpheres = new Map<Cell, number[]>();
      for (const run of list) {
        const n = run.matrices.length / 16;
        const geo0 = far ? -1 : ids.get(geos.get(`${run.kind}0`)!)!, geo1 = ids.get(geos.get(`${run.kind}1`)!)!;
        const shape = cullShape(run.kind, far);
        const mine = new Int32Array(n);
        let ofCell = cellIds.get(run.cell), sphs = cellSpheres.get(run.cell);
        if (!ofCell) cellIds.set(run.cell, (ofCell = []));
        if (!sphs) cellSpheres.set(run.cell, (sphs = []));
        for (let i = 0; i < n; i++) {
          const id = batch.addInstance(far ? geo1 : geo0);
          m.fromArray(run.matrices, i * 16);
          batch.setMatrixAt(id, m);
          batch.setColorAt(id, col.fromArray(run.colours, i * 3));
          batch.setVisibleAt(id, false);
          sph.copy(shape).applyMatrix4(m);
          sphs.push(sph.center.x, sph.center.y, sph.center.z, sph.radius);
          mine[i] = id;
          ofCell.push(id);
        }
        if (run.pair) Object.assign(run.pair, { batch, ids: mine, geo0, geo1 });
      }
      const rec: BatchCull = { batch, cells: [], dirty: true, camera: null, view: new Float64Array(32) };
      for (const [cell, list2] of cellIds) {
        cell.batch = batch;
        cell.ids = Int32Array.from(list2);
        cell.cull = Float32Array.from(cellSpheres.get(cell)!);
        cell.shown = new Uint8Array(list2.length);
        const bound = (cell.bound = new THREE.Sphere().makeEmpty());
        for (let i = 0; i < list2.length; i++) bound.union(sph.set(c3.fromArray(cell.cull, i * 4), cell.cull[i * 4 + 3]));
        rec.cells.push(cell);
      }
      batch.computeBoundingSphere();
      // cull for the camera of each draw (the main view; on High also the SSAO normals, same view)
      batch.onBeforeRender = function (renderer, scene, camera, geometry, mat, grp) {
        cull(rec, camera);
        THREE.BatchedMesh.prototype.onBeforeRender.call(this, renderer, scene, camera, geometry, mat, grp);
      };
      group.add(batch);
      batches.push(batch);
      recOf.set(batch, rec);
    }
  }

  // the camera's view planes (nx, ny, nz, d) x 6, in world space (the batches sit at the origin)
  const frustum = new THREE.Frustum(), viewProj = new THREE.Matrix4(), planes = new Float64Array(24);
  /** Show the trees of a batch's cells in sight that the camera can see, hide the rest; only what
   *  changed is set, and nothing at all if neither the view nor a cell's sight changed. */
  function cull(rec: BatchCull, camera: THREE.Camera) {
    const v = rec.view, pm = camera.projectionMatrix.elements, im = camera.matrixWorldInverse.elements;
    let same = !rec.dirty && rec.camera === camera;
    for (let k = 0; k < 16; k++) {
      if (v[k] !== pm[k] || v[16 + k] !== im[k]) same = false;
      v[k] = pm[k]; v[16 + k] = im[k];
    }
    if (same) return;
    rec.dirty = false;
    rec.camera = camera;
    const all = (camera as THREE.ArrayCamera).isArrayCamera === true; // no single view: show every tree in sight
    if (!all) {
      viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(rec.batch.matrixWorld);
      const cam = camera as THREE.PerspectiveCamera;
      frustum.setFromProjectionMatrix(viewProj, cam.coordinateSystem, cam.reversedDepth);
      for (let k = 0; k < 6; k++) {
        const p = frustum.planes[k];
        planes[k * 4] = p.normal.x; planes[k * 4 + 1] = p.normal.y; planes[k * 4 + 2] = p.normal.z; planes[k * 4 + 3] = p.constant;
      }
    }
    const batch = rec.batch;
    for (const c of rec.cells) {
      const ids = c.ids!, shown = c.shown!, n = ids.length;
      // the cell's trees: 0 all hidden, 2 all shown, 1 each by its own sphere
      let mode = c.vis ? 2 : 0;
      if (mode && !all) {
        const b = c.bound!;
        for (let k = 0; k < 24; k += 4) {
          const d = planes[k] * b.center.x + planes[k + 1] * b.center.y + planes[k + 2] * b.center.z + planes[k + 3];
          if (d < -b.radius) { mode = 0; break; }
          if (d < b.radius) mode = 1;
        }
      }
      if (mode !== 1) {
        if (c.nShown === (mode ? n : 0)) continue;
        const want = mode ? 1 : 0;
        for (let i = 0; i < n; i++) if (shown[i] !== want) { shown[i] = want; batch.setVisibleAt(ids[i], !!want); }
        c.nShown = mode ? n : 0;
        continue;
      }
      const s = c.cull!;
      let count = 0;
      for (let i = 0; i < n; i++) {
        const x = s[i * 4], y = s[i * 4 + 1], z = s[i * 4 + 2], r = -s[i * 4 + 3];
        let want = 1;
        for (let k = 0; k < 24; k += 4) {
          if (planes[k] * x + planes[k + 1] * y + planes[k + 2] * z + planes[k + 3] < r) { want = 0; break; }
        }
        count += want;
        if (shown[i] !== want) { shown[i] = want; batch.setVisibleAt(ids[i], !!want); }
      }
      c.nShown = count;
    }
  }

  // The cells themselves cast no shadow: a near cell is 160 m across and the shadow box is a 120 m
  // beam a few hundred metres long, so most of the trees it touches would land outside the map.
  // Instead the shadow map draws copies of just the trees in reach of the box, one set per kind,
  // always the detailed trees as before, rebuilt when the box moves out of reach or a cell in reach
  // comes into or goes out of sight.
  const sets = casters.map((kind, k) => {
    const set = new THREE.InstancedMesh(geos.get(`${kind}0`)!, material, casterCount[k]);
    set.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    set.count = 0;
    set.visible = false;
    set.frustumCulled = false; // it only ever holds trees in reach of the box
    set.castShadow = true;
    set.layers.set(SCENERY_SHADOW_LAYER);
    set.name = `shadow-${kind}`;
    group.add(set);
    return set;
  });
  // the kit's shadow LOD: far casters go into a second set per kind, of simple trees
  const lodBeyond = kit.shadowLodBeyond;
  const farSets = lodBeyond === undefined ? [] : casters.map((kind, k) => {
    const set = new THREE.InstancedMesh(geos.get(`${kind}1`)!, material, casterCount[k]);
    set.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    set.count = 0;
    set.visible = false;
    set.frustumCulled = false;
    set.castShadow = true;
    set.layers.set(SCENERY_SHADOW_LAYER);
    set.name = `shadow-${kind}~1`;
    group.add(set);
    return set;
  });
  // where the set was gathered: the light's position and axes, and the box it reaches (light space)
  let built = false;
  const eye0 = new THREE.Vector3(), ax0 = new THREE.Vector3(), ay0 = new THREE.Vector3(), az0 = new THREE.Vector3();
  const lo = new THREE.Vector3(), hi = new THREE.Vector3();
  const basis = new THREE.Matrix4(), eye = new THREE.Vector3(), look = new THREE.Vector3();
  const ax = new THREE.Vector3(), ay = new THREE.Vector3(), az = new THREE.Vector3(), w = new THREE.Vector3();
  const inReach = (x: number, y: number, z: number, r: number) => {
    const wx = x - eye0.x, wy = y - eye0.y, wz = z - eye0.z;
    const X = wx * ax0.x + wy * ax0.y + wz * ax0.z;
    if (X + r < lo.x || X - r > hi.x) return false;
    const Y = wx * ay0.x + wy * ay0.y + wz * ay0.z;
    if (Y + r < lo.y || Y - r > hi.y) return false;
    const D = -(wx * az0.x + wy * az0.y + wz * az0.z);
    return D + r >= lo.z && D - r <= hi.z;
  };
  const touches = (s: THREE.Sphere) => built && inReach(s.center.x, s.center.y, s.center.z, s.radius);

  const fill = (set: THREE.InstancedMesh, n: number) => {
    set.count = n;
    set.visible = n > 0;
    if (!n) return;
    set.instanceMatrix.clearUpdateRanges();
    set.instanceMatrix.addUpdateRange(0, n * 16);
    set.instanceMatrix.needsUpdate = true;
  };

  function updateShadows(sun: THREE.DirectionalLight | undefined, dirty: boolean) {
    if (!sun?.castShadow) {
      built = false;
      for (const set of sets) set.visible = false;
      for (const set of farSets) set.visible = false;
      return;
    }
    // the box the shadow camera covers this frame: it sits at the light, looking at the target
    const cam = sun.shadow.camera;
    sun.updateWorldMatrix(true, false);
    sun.target.updateWorldMatrix(true, false);
    eye.setFromMatrixPosition(sun.matrixWorld);
    look.setFromMatrixPosition(sun.target.matrixWorld);
    basis.lookAt(eye, look, cam.up).extractBasis(ax, ay, az);
    const dx = (cam.right - cam.left) / (2 * cam.zoom), dy = (cam.top - cam.bottom) / (2 * cam.zoom);
    const mx = (cam.right + cam.left) / 2, my = (cam.top + cam.bottom) / 2;
    let keep = built && !dirty;
    for (let k = 0; keep && k < 8; k++) {
      // every corner of this frame's box must lie in the reach of the set
      w.copy(eye).addScaledVector(ax, k & 1 ? mx + dx : mx - dx).addScaledVector(ay, k & 2 ? my + dy : my - dy).addScaledVector(az, k & 4 ? -cam.far : -cam.near);
      keep = inReach(w.x, w.y, w.z, 0);
    }
    if (keep) return;
    built = true;
    eye0.copy(eye); ax0.copy(ax); ay0.copy(ay); az0.copy(az);
    lo.set(mx - dx - SHADOW_REACH, my - dy - SHADOW_REACH, cam.near - SHADOW_REACH);
    hi.set(mx + dx + SHADOW_REACH, my + dy + SHADOW_REACH, cam.far + SHADOW_REACH);
    const counts = sets.map(() => 0), farCounts = farSets.map(() => 0);
    const lod2 = lodBeyond === undefined ? Infinity : lodBeyond * lodBeyond;
    for (const c of cells) {
      if (!c.vis) continue; // a cell out of sight cast no shadow before either
      for (const p of c.pairs) {
        if (!p.spheres || !touches(p.sphere)) continue;
        const src = p.matrices;
        const dst = sets[p.caster].instanceMatrix.array as Float32Array;
        const s = p.spheres;
        let n = counts[p.caster];
        if (lod2 === Infinity) {
          for (let i = 0; i < p.count; i++) {
            if (!inReach(s[i * 4], s[i * 4 + 1], s[i * 4 + 2], s[i * 4 + 3])) continue;
            dst.set(src.subarray(i * 16, i * 16 + 16), n * 16);
            n++;
          }
        } else {
          // past the kit's shadow LOD distance from the focus, the simple tree casts
          const far = farSets[p.caster].instanceMatrix.array as Float32Array;
          let nf = farCounts[p.caster];
          for (let i = 0; i < p.count; i++) {
            if (!inReach(s[i * 4], s[i * 4 + 1], s[i * 4 + 2], s[i * 4 + 3])) continue;
            const fx = src[i * 16 + 12] - look.x, fz = src[i * 16 + 14] - look.z;
            if (fx * fx + fz * fz > lod2) { far.set(src.subarray(i * 16, i * 16 + 16), nf * 16); nf++; }
            else { dst.set(src.subarray(i * 16, i * 16 + 16), n * 16); n++; }
          }
          farCounts[p.caster] = nf;
        }
        counts[p.caster] = n;
      }
    }
    sets.forEach((set, k) => fill(set, counts[k]));
    farSets.forEach((set, k) => fill(set, farCounts[k]));
  }

  const simpleAt = new Float64Array(SCENERY_KINDS.length);
  return {
    group,
    batched,
    path: batched ? 'batched' : 'cells',
    update(camera: THREE.Camera, maxDist: number, sun?: THREE.DirectionalLight, frameHeight = RACE_FRAME) {
      const cp = camera.position;
      // A longer lens or a taller frame than the race camera's (photo mode, replay cameras, big
      // photos) shows far trees bigger: the switch moves out to match, so no tree swaps while it
      // stands taller on screen than at the switch in the race.
      const lens = camera as THREE.PerspectiveCamera;
      const zoom = lens.isPerspectiveCamera ? (RACE_TAN * lens.zoom) / Math.tan(THREE.MathUtils.degToRad(lens.fov) / 2) : 1;
      const mag = Math.max(1, (zoom * frameHeight) / RACE_FRAME);
      for (let k = 0; k < SCENERY_KINDS.length; k++) simpleAt[k] = simpleFrom(kit, SCENERY_KINDS[k], maxDist, mag);
      const lag = SIMPLE_HYSTERESIS * mag;
      let dirty = false;
      for (const c of cells) {
        const lim = (c.far ? maxDist : Math.min(maxDist, 900)) + c.r;
        const vis = (c.cx - cp.x) ** 2 + (c.cz - cp.z) ** 2 < lim * lim;
        for (const mesh of c.meshes) mesh.visible = vis;
        for (const p of c.pairs) {
          const s = p.sphere;
          // no tree of the pair is nearer the camera than this
          const gap = cp.distanceTo(s.center) - s.radius;
          const isSimple = gap > simpleAt[p.kind] + (p.isSimple ? 0 : lag);
          if (p.spheres && vis !== c.vis && touches(s)) dirty = true;
          if (p.batch) {
            if (isSimple !== p.isSimple) for (const id of p.ids!) p.batch.setGeometryIdAt(id, isSimple ? p.geo1 : p.geo0);
          } else {
            p.detailed!.visible = vis && !isSimple;
            p.simple!.visible = vis && isSimple;
          }
          p.isSimple = isSimple;
        }
        if (c.batch && vis !== c.vis) recOf.get(c.batch)!.dirty = true;
        c.vis = vis;
      }
      if (sets.length) updateShadows(sun, dirty);
    },
    dispose() {
      for (const c of cells) {
        for (const mesh of c.meshes) mesh.dispose();
        for (const p of c.pairs) { p.detailed?.dispose(); p.simple?.dispose(); }
      }
      for (const b of batches) b.dispose();
      for (const set of sets) set.dispose();
      for (const set of farSets) set.dispose();
      geos.forEach((g) => g.dispose());
      group.clear();
    },
  };
}
