// Leave out of a long static mesh the stretches off screen.
// The road surface and its barriers run the whole route as single meshes: their bounding spheres
// are always in view, so every triangle was drawn every frame, most of them behind the camera or
// far off to the side. Here each mesh's triangles are cut into runs of a few hundred (the road is
// built along the route, so a run is a short stretch), each with its box, and each frame the index
// buffer holds only the runs whose box is in the camera's view. Only for meshes drawn by the main
// view alone (no shadow casting): a run out of this camera's view draws nothing on screen.

import * as THREE from 'three';

interface Run { start: number; count: number; box: THREE.Box3 }
interface Culled { geo: THREE.BufferGeometry; index: THREE.BufferAttribute; master: Uint16Array | Uint32Array; runs: Run[]; shown: Uint8Array }

export interface ViewCull {
  /** Per frame, before drawing: keep the runs in this camera's view. */
  update(camera: THREE.Camera): void;
  /** the meshes it culls */
  meshes: THREE.Mesh[];
}

/** Metres a run's box is grown by, for vertices a shader nudges (and rounding). */
const MARGIN = 0.5;

/** Cull `meshes` (indexed, not instanced, not casting shadows, never moved) in runs of `runTris`
 *  triangles. Others are left as they are. */
export function viewCull(meshes: THREE.Mesh[], runTris = 192): ViewCull {
  const list: Culled[] = [];
  const used: THREE.Mesh[] = [];
  const v = new THREE.Vector3();
  for (const m of meshes) {
    const geo = m.geometry, idx = geo.getIndex();
    if (!idx || m.castShadow || (m as THREE.InstancedMesh).isInstancedMesh || geo.groups.length) continue;
    m.updateWorldMatrix(true, false);
    const pos = geo.getAttribute('position');
    const master = (idx.array as Uint16Array | Uint32Array).slice(0, idx.count);
    const runs: Run[] = [];
    for (let s = 0; s < master.length; s += runTris * 3) {
      const count = Math.min(runTris * 3, master.length - s);
      const box = new THREE.Box3();
      for (let k = s; k < s + count; k++) box.expandByPoint(v.fromBufferAttribute(pos, master[k]).applyMatrix4(m.matrixWorld));
      box.expandByScalar(MARGIN);
      runs.push({ start: s, count, box });
    }
    idx.setUsage(THREE.DynamicDrawUsage);
    list.push({ geo, index: idx, master, runs, shown: new Uint8Array(runs.length).fill(1) });
    used.push(m);
  }
  const frustum = new THREE.Frustum(), viewProj = new THREE.Matrix4();
  return {
    meshes: used,
    update(camera) {
      camera.updateMatrixWorld();
      frustum.setFromProjectionMatrix(viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const c of list) {
        let changed = false;
        for (let r = 0; r < c.runs.length; r++) {
          const s = frustum.intersectsBox(c.runs[r].box) ? 1 : 0;
          if (s !== c.shown[r]) { c.shown[r] = s; changed = true; }
        }
        if (!changed) continue;
        const arr = c.index.array as Uint16Array | Uint32Array;
        let n = 0;
        for (let r = 0; r < c.runs.length; r++) {
          if (!c.shown[r]) continue;
          const run = c.runs[r];
          arr.set(c.master.subarray(run.start, run.start + run.count), n);
          n += run.count;
        }
        // nothing in view: just draw nothing (a range of length 0 would upload the whole buffer)
        if (n > 0) {
          c.index.addUpdateRange(0, n);
          c.index.needsUpdate = true;
        }
        c.geo.setDrawRange(0, n);
      }
    },
  };
}
