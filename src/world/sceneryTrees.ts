// Scenery drawn tree by tree (a city's kit opts in with `SceneryKit.perTree`): instead of one
// instanced mesh per kind per cell, each kind has one detailed and one simple instanced mesh (and
// one simple mesh for the far band), refilled with just the trees in the camera's view, each at its
// own level of detail. A dense forest then costs a dozen draw calls, and a tree's swap distance is its
// own, not its cell's nearest tree's. Used by buildScenery (scenery.ts); cities without the flag never
// reach this file.
//
// The refill walks only the trees in 64 m cells that reach the camera's range and frustum (each kind's
// trees are stored cell by cell), distance first, planes second, and skips the planes for a cell wholly
// in view. Each kind's meshes are refilled every second frame, half the kinds on one frame and half on
// the next (so no frame does it all): the view a refill fills is widened by MOVE metres and TURN
// radians, so the frame after shows every tree it would have, and a camera that moved or turned
// further (a cut: replay, respawn), or a new lens or distance, refills every kind that same frame.

import * as THREE from 'three';
import type { SceneryItem } from './sceneryLayout';
import type { SceneryBuild } from './scenery';
import type { SceneryKit } from '../cities/types';
import type { CityArt } from '../cities/artTypes';

/** copy n floats without making a subarray view (no per-frame allocation) */
function copyN(dst: Float32Array, at: number, src: Float32Array, from: number, n: number) {
  for (let j = 0; j < n; j++) dst[at + j] = src[from + j];
}

/** The base's switch to the simple trees, as a share of the scenery distance (scenery.ts). */
const SIMPLE_FROM = 0.6;
const RACE_TAN = Math.tan(Math.PI / 6), RACE_FRAME = 1080;
/** Metres past a tree's switch before it turns simple, so one hovering at the line never flickers. */
const HYSTERESIS = 6;
/** Metres the shadow casters reach past the shadow box, so their set is rebuilt every few frames. */
const SHADOW_REACH = 12;
/** Near trees further than this are not drawn, whatever the scenery distance (scenery.ts's 900). */
const NEAR_LIMIT = 900;
/** The cells the trees are stored by (m). */
const CELL = 64;
/** How far (m) and how much (rad) the camera may move and turn between two refills; the refill's view
 * is widened by both, and a bigger change refills at once. */
const MOVE = 4, TURN = THREE.MathUtils.degToRad(3);
/** a point d metres off moves at most d × this when the camera turns by TURN */
const TURN_REACH = 2 * Math.sin(TURN / 2);
const COS_HALF_TURN = Math.cos(TURN / 2);

/** One kind's trees: their matrices, colours and bounding spheres, and the meshes drawing them. */
interface KindSet {
  kind: string;
  far: boolean;
  n: number;
  mats: Float32Array;
  cols: Float32Array;
  /** x, y, z, r of each tree's bounding sphere (the detailed shape's) */
  spheres: Float32Array;
  /** the trees are stored cell by cell: cell c's are [cellStart[c], cellStart[c + 1]) */
  cellStart: Int32Array;
  simpleNow: Uint8Array;
  /** near: [detailed, simple]; far: [simple] */
  meshes: THREE.InstancedMesh[];
  /** this kind's switch as a share of the scenery distance */
  share: number;
  caster: number;
}

export function buildTreeScenery(items: SceneryItem[], material: THREE.MeshStandardMaterial, shadows: boolean, kit: SceneryKit,
  art: CityArt, geos: Map<string, THREE.BufferGeometry>, layer: number): SceneryBuild {
  const group = new THREE.Group();
  group.name = 'scenery';
  const casters = shadows ? (kit.casters ?? kit.kinds).filter((k) => kit.kinds.includes(k) && !kit.shadowless.includes(k)) : [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), scl = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0), col = new THREE.Color(), c3 = new THREE.Vector3();
  // the cells: a grid over every tree, each cell with a sphere holding all its trees' spheres
  const kept = items.filter((it) => kit.kinds.includes(it.kind));
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const it of kept) { x0 = Math.min(x0, it.x); x1 = Math.max(x1, it.x); z0 = Math.min(z0, it.z); z1 = Math.max(z1, it.z); }
  if (!kept.length) x0 = x1 = z0 = z1 = 0;
  const nx = Math.floor((x1 - x0) / CELL) + 1, nz = Math.floor((z1 - z0) / CELL) + 1, nCells = nx * nz;
  const cellOf = (x: number, z: number) => Math.min(nz - 1, Math.floor((z - z0) / CELL)) * nx + Math.min(nx - 1, Math.floor((x - x0) / CELL));
  /** each cell's box over its trees' spheres (min x, y, z, max x, y, z), then its sphere (x, y, z, r) */
  const box = new Float32Array(nCells * 6).fill(Infinity);
  for (let c = 0; c < nCells; c++) box[c * 6 + 3] = box[c * 6 + 4] = box[c * 6 + 5] = -Infinity;
  const cellSphere = new Float32Array(nCells * 4);
  const filled = new Uint8Array(nCells);
  let rMax = 0;

  const sets: KindSet[] = [];
  for (const far of [false, true]) for (const kind of kit.kinds) {
    const mine = items.filter((it) => it.kind === kind && it.far === far);
    if (!mine.length) continue;
    const n = mine.length;
    // stored cell by cell (stable within a cell)
    const cells = mine.map((it) => cellOf(it.x, it.z));
    const order = mine.map((_, i) => i).sort((a, b) => cells[a] - cells[b] || a - b);
    const cellStart = new Int32Array(nCells + 1);
    for (const c of cells) cellStart[c + 1]++;
    for (let c = 0; c < nCells; c++) cellStart[c + 1] += cellStart[c];
    mine.splice(0, n, ...order.map((i) => mine[i]));
    const mats = new Float32Array(n * 16), cols = new Float32Array(n * 3), spheres = new Float32Array(n * 4);
    const ts = geos.get(`${kind}0`)!.boundingSphere!;
    mine.forEach((it, i) => {
      q.setFromAxisAngle(up, it.rot);
      m.compose(pos.set(it.x, it.y, it.z), q, scl.set(it.scale, it.scale * it.stretch, it.scale));
      m.toArray(mats, i * 16);
      c3.copy(ts.center).applyMatrix4(m);
      const r = ts.radius * m.getMaxScaleOnAxis();
      spheres[i * 4] = c3.x; spheres[i * 4 + 1] = c3.y; spheres[i * 4 + 2] = c3.z; spheres[i * 4 + 3] = r;
      const c = cellOf(it.x, it.z) * 6;
      box[c] = Math.min(box[c], c3.x - r); box[c + 1] = Math.min(box[c + 1], c3.y - r); box[c + 2] = Math.min(box[c + 2], c3.z - r);
      box[c + 3] = Math.max(box[c + 3], c3.x + r); box[c + 4] = Math.max(box[c + 4], c3.y + r); box[c + 5] = Math.max(box[c + 5], c3.z + r);
      filled[c / 6] = 1;
      rMax = Math.max(rMax, r);
      const t = it.tint;
      if (art.sceneryColour) art.sceneryColour(kind, t, col);
      else col.setRGB(0.86 + t * 0.26, 0.88 + ((t * 7.3) % 1) * 0.2, 0.84 + ((t * 3.1) % 1) * 0.2);
      col.toArray(cols, i * 3);
    });
    const meshes = (far ? [1] : [0, 1]).map((lod) => {
      const mesh = new THREE.InstancedMesh(geos.get(`${kind}${lod}`)!, material, n);
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
      mesh.count = 0;
      mesh.visible = false;
      mesh.frustumCulled = false; // it only ever holds trees in view
      mesh.receiveShadow = !far;
      mesh.name = `${kind}-${far ? 'far' : 'near'}${lod ? '~1' : ''}`;
      group.add(mesh);
      return mesh;
    });
    const lodAt = kit.lodAt?.[kind];
    sets.push({
      kind, far, n, mats, cols, spheres, cellStart, simpleNow: new Uint8Array(n), meshes,
      share: lodAt === undefined ? SIMPLE_FROM : Math.min(SIMPLE_FROM, lodAt / 650),
      caster: far ? -1 : casters.indexOf(kind),
    });
  }

  for (let c = 0; c < nCells; c++) {
    if (!filled[c]) continue;
    const b = c * 6, hx = (box[b + 3] - box[b]) / 2, hy = (box[b + 4] - box[b + 1]) / 2, hz = (box[b + 5] - box[b + 2]) / 2;
    cellSphere[c * 4] = box[b] + hx; cellSphere[c * 4 + 1] = box[b + 1] + hy; cellSphere[c * 4 + 2] = box[b + 2] + hz;
    cellSphere[c * 4 + 3] = Math.sqrt(hx * hx + hy * hy + hz * hz) + 0.01;
  }

  // the shadow sets: the casters in reach of the sun's shadow box, detailed near the focus and
  // simple past the kit's shadow LOD distance
  const lodBeyond = kit.shadowLodBeyond ?? Infinity;
  const shadowSets = casters.map((kind) => {
    const n = sets.find((s) => s.kind === kind && !s.far)?.n ?? 0;
    return [0, 1].map((lod) => {
      const set = new THREE.InstancedMesh(geos.get(`${kind}${lod}`)!, material, Math.max(1, n));
      set.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      set.count = 0;
      set.visible = false;
      set.frustumCulled = false;
      set.castShadow = true;
      set.layers.set(layer);
      set.name = `shadow-${kind}${lod ? '~1' : ''}`;
      group.add(set);
      return set;
    });
  });

  let built = false;
  const eye0 = new THREE.Vector3(), ax0 = new THREE.Vector3(), ay0 = new THREE.Vector3(), az0 = new THREE.Vector3();
  const lo = new THREE.Vector3(), hi = new THREE.Vector3(), focus = new THREE.Vector3();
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
  const fill = (set: THREE.InstancedMesh, n: number) => {
    set.count = n;
    set.visible = n > 0;
    if (!n) return;
    set.instanceMatrix.clearUpdateRanges();
    set.instanceMatrix.addUpdateRange(0, n * 16);
    set.instanceMatrix.needsUpdate = true;
  };

  function updateShadows(sun: THREE.DirectionalLight | undefined) {
    if (!sun?.castShadow) {
      built = false;
      for (const pair of shadowSets) for (const set of pair) set.visible = false;
      return;
    }
    const cam = sun.shadow.camera;
    sun.updateWorldMatrix(true, false);
    sun.target.updateWorldMatrix(true, false);
    eye.setFromMatrixPosition(sun.matrixWorld);
    look.setFromMatrixPosition(sun.target.matrixWorld);
    basis.lookAt(eye, look, cam.up).extractBasis(ax, ay, az);
    const dx = (cam.right - cam.left) / (2 * cam.zoom), dy = (cam.top - cam.bottom) / (2 * cam.zoom);
    const mx = (cam.right + cam.left) / 2, my = (cam.top + cam.bottom) / 2;
    let keep = built;
    for (let k = 0; keep && k < 8; k++) {
      w.copy(eye).addScaledVector(ax, k & 1 ? mx + dx : mx - dx).addScaledVector(ay, k & 2 ? my + dy : my - dy).addScaledVector(az, k & 4 ? -cam.far : -cam.near);
      keep = inReach(w.x, w.y, w.z, 0);
    }
    if (keep) return;
    built = true;
    eye0.copy(eye); ax0.copy(ax); ay0.copy(ay); az0.copy(az); focus.copy(look);
    lo.set(mx - dx - SHADOW_REACH, my - dy - SHADOW_REACH, cam.near - SHADOW_REACH);
    hi.set(mx + dx + SHADOW_REACH, my + dy + SHADOW_REACH, cam.far + SHADOW_REACH);
    const lod2 = lodBeyond * lodBeyond;
    for (const s of sets) {
      if (s.caster < 0) continue;
      const [near, far] = shadowSets[s.caster];
      const dn = near.instanceMatrix.array as Float32Array, df = far.instanceMatrix.array as Float32Array;
      let a = 0, b = 0;
      for (let i = 0; i < s.n; i++) {
        const sp = s.spheres;
        if (!inReach(sp[i * 4], sp[i * 4 + 1], sp[i * 4 + 2], sp[i * 4 + 3])) continue;
        const fx = s.mats[i * 16 + 12] - focus.x, fz = s.mats[i * 16 + 14] - focus.z;
        if (fx * fx + fz * fz > lod2) { copyN(df, b * 16, s.mats, i * 16, 16); b++; }
        else { copyN(dn, a * 16, s.mats, i * 16, 16); a++; }
      }
      fill(near, a);
      fill(far, b);
    }
  }

  const frustum = new THREE.Frustum(), pv = new THREE.Matrix4();
  const counts = [0, 0];
  // the cells in view this refill: id, the plane margin of its trees, and whether it is wholly in view
  const visCell = new Int32Array(nCells), visMargin = new Float32Array(nCells), visIn = new Uint8Array(nCells);
  // The refill is spread over two frames: the kind sets are split into two halves of about as many
  // trees, and each frame refills one half and keeps the other, filled the frame before. Each half
  // remembers the camera at its last refill, to tell whether a frame may keep its trees.
  const phaseOf = new Uint8Array(sets.length);
  {
    const load = [0, 0];
    sets.map((s, i) => [s.n, i]).sort((a, b) => b[0] - a[0]).forEach(([n, i]) => {
      const h = load[0] <= load[1] ? 0 : 1;
      phaseOf[i] = h;
      load[h] += n;
    });
  }
  const halves = [0, 1].map(() => ({ refilled: false, dist0: 0, mag0: 0, cp0: new THREE.Vector3(), q0: new THREE.Quaternion(), proj0: new Float64Array(16) }));
  const qNow = new THREE.Quaternion();
  let turn = 0;
  const holds = (h: (typeof halves)[number], camera: THREE.Camera, maxDist: number, mag: number) => {
    if (!h.refilled || maxDist !== h.dist0 || mag !== h.mag0 || camera.position.distanceToSquared(h.cp0) > MOVE * MOVE) return false;
    const pe = camera.projectionMatrix.elements;
    for (let k = 0; k < 16; k++) if (pe[k] !== h.proj0[k]) return false;
    qNow.setFromRotationMatrix(camera.matrixWorld);
    return Math.abs(qNow.dot(h.q0)) >= COS_HALF_TURN;
  };

  /** Refill the sets of half 0, half 1, or both (`which` 0, 1 or 2) for this camera. */
  function refill(camera: THREE.Camera, maxDist: number, mag: number, which: number) {
    const cp = camera.position;
    for (let k = 0; k < 2; k++) {
      if (which !== 2 && which !== k) continue;
      const h = halves[k];
      h.refilled = true; h.dist0 = maxDist; h.mag0 = mag; h.cp0.copy(cp);
      h.q0.setFromRotationMatrix(camera.matrixWorld);
      h.proj0.set(camera.projectionMatrix.elements);
    }
    frustum.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    const planes = frustum.planes;
    // the cells that reach the widest range (the far band's) and the widened frustum
    const reach = maxDist + MOVE + rMax;
    // a tree is filed by its foot, which may lie a radius from its sphere's centre
    const span = reach + rMax;
    const ixa = Math.max(0, Math.floor((cp.x - span - x0) / CELL)), ixb = Math.min(nx - 1, Math.floor((cp.x + span - x0) / CELL));
    const iza = Math.max(0, Math.floor((cp.z - span - z0) / CELL)), izb = Math.min(nz - 1, Math.floor((cp.z + span - z0) / CELL));
    let nVis = 0;
    for (let iz = iza; iz <= izb; iz++) for (let ix = ixa; ix <= ixb; ix++) {
      const c = iz * nx + ix;
      if (!filled[c]) continue;
      const x = cellSphere[c * 4], y = cellSphere[c * 4 + 1], z = cellSphere[c * 4 + 2], r = cellSphere[c * 4 + 3];
      const dx = x - cp.x, dz = z - cp.z, h2 = dx * dx + dz * dz;
      if (h2 > (reach + r) * (reach + r)) continue;
      const margin = MOVE + (Math.sqrt(h2 + (y - cp.y) ** 2) + r) * TURN_REACH;
      let inside = 1, out = false;
      for (let k = 0; k < 6; k++) {
        const p = planes[k], d = p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant;
        if (d < -r - margin) { out = true; break; }
        if (d < r) inside = 0;
      }
      if (out) continue;
      visCell[nVis] = c; visMargin[nVis] = margin; visIn[nVis] = inside; nVis++;
    }
    for (let si = 0; si < sets.length; si++) {
      if (which !== 2 && phaseOf[si] !== which) continue;
      const s = sets[si];
      const lim = (s.far ? maxDist : Math.min(maxDist, NEAR_LIMIT)) + MOVE;
      const at = maxDist * s.share * mag, lag = HYSTERESIS * mag;
      const sp = s.spheres, start = s.cellStart;
      const ma = s.meshes[0].instanceMatrix.array as Float32Array, ca = s.meshes[0].instanceColor!.array as Float32Array;
      const mb = s.meshes[s.far ? 0 : 1].instanceMatrix.array as Float32Array, cb = s.meshes[s.far ? 0 : 1].instanceColor!.array as Float32Array;
      let na = 0, nb = 0;
      for (let v = 0; v < nVis; v++) {
        const c = visCell[v], margin = visMargin[v], inside = visIn[v];
        for (let i = start[c], end = start[c + 1]; i < end; i++) {
          const x = sp[i * 4], y = sp[i * 4 + 1], z = sp[i * 4 + 2], r = sp[i * 4 + 3];
          const ddx = x - cp.x, ddz = z - cp.z, h2 = ddx * ddx + ddz * ddz;
          if (h2 > (lim + r) * (lim + r)) continue;
          if (!inside) {
            let inView = true;
            for (let k = 0; k < 6; k++) {
              const p = planes[k];
              if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -r - margin) { inView = false; break; }
            }
            if (!inView) continue;
          }
          let simple = true;
          if (!s.far) {
            const gap = Math.sqrt(h2 + (y - cp.y) ** 2) - r;
            simple = gap > at + (s.simpleNow[i] ? 0 : lag);
            s.simpleNow[i] = simple ? 1 : 0;
          }
          if (simple && !s.far) { copyN(mb, nb * 16, s.mats, i * 16, 16); copyN(cb, nb * 3, s.cols, i * 3, 3); nb++; }
          else { copyN(ma, na * 16, s.mats, i * 16, 16); copyN(ca, na * 3, s.cols, i * 3, 3); na++; }
        }
      }
      counts[0] = na; counts[1] = nb;
      for (let j = 0; j < s.meshes.length; j++) {
        const mesh = s.meshes[j];
        fill(mesh, counts[j]);
        if (!counts[j]) continue;
        mesh.instanceColor!.clearUpdateRanges();
        mesh.instanceColor!.addUpdateRange(0, counts[j] * 3);
        mesh.instanceColor!.needsUpdate = true;
      }
    }
  }
  return {
    group,
    update(camera: THREE.Camera, maxDist: number, sun?: THREE.DirectionalLight, frameHeight = RACE_FRAME) {
      const lens = camera as THREE.PerspectiveCamera;
      const zoom = lens.isPerspectiveCamera ? (RACE_TAN * lens.zoom) / Math.tan(THREE.MathUtils.degToRad(lens.fov) / 2) : 1;
      const mag = Math.max(1, (zoom * frameHeight) / RACE_FRAME);
      camera.updateMatrixWorld();
      // each frame refills one half of the sets; the other keeps the trees it got the frame before,
      // if the camera stayed within that refill's margins (else it refills now too)
      turn ^= 1;
      const other = turn ^ 1;
      refill(camera, maxDist, mag, holds(halves[other], camera, maxDist, mag) ? turn : 2);
      if (shadowSets.length) updateShadows(sun);
    },
    dispose() {
      group.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); });
      geos.forEach((g) => g.dispose());
      group.clear();
    },
  };
}
