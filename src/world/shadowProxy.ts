// Shadow-only copies of long static meshes, cut into short pieces.
// A barrier, a row of posts or a line of pillars along the whole route is one mesh: its bounding
// sphere always touches the sun's shadow box, so the shadow map drew every triangle of it every
// frame, almost all of them far outside the box. The copies hold the same triangles in world
// space, cut into square cells, so the shadow camera culls all but the few cells in its box. They
// sit on the shadow-only layer (only the sun's shadow camera draws it, world.ts), and the
// originals stop casting: the shadow map gets the same triangles, so the same shadows.

import * as THREE from 'three';
import { SCENERY_SHADOW_LAYER } from './scenery';

/** The layer only the sun's shadow camera draws. */
export const SHADOW_ONLY_LAYER = SCENERY_SHADOW_LAYER;

/** Which faces a mesh draws into the shadow map (three's rule: a material's shadowSide, or else
 *  the side opposite its own for one-sided materials). The copies must draw the same faces. */
function shadowFaces(m: THREE.Material): THREE.Side {
  if (m.shadowSide !== null && m.shadowSide !== undefined) return m.shadowSide;
  return m.side === THREE.DoubleSide ? THREE.DoubleSide : m.side === THREE.BackSide ? THREE.FrontSide : THREE.BackSide;
}

/** Can a mesh's shadow be drawn from its plain triangles? Not if its depth comes from a texture's
 *  alpha, a displacement map, a custom depth material or a morph or skin. */
function plainCaster(o: THREE.Mesh) {
  const m = o.material;
  if (Array.isArray(m)) return false;
  const s = m as THREE.MeshStandardMaterial;
  if (s.alphaTest > 0 || s.alphaMap || s.displacementMap || (s.map && s.alphaTest > 0)) return false;
  if (o.customDepthMaterial || (o as THREE.SkinnedMesh).isSkinnedMesh || o.morphTargetInfluences) return false;
  if (s.clippingPlanes?.length) return false;
  return !!o.geometry.getAttribute('position');
}

export interface ShadowProxies {
  /** the copies, to add next to the originals */
  meshes: THREE.Mesh[];
  /** the one material they share */
  material: THREE.Material;
  /** the sources the copies stand in for (their castShadow is now false) */
  replaced: THREE.Mesh[];
}

/**
 * Copy the shadow casters among `sources` (meshes and instanced meshes whose world matrices never
 * change, with any parent already placed) into shadow-only pieces of at most `cell` metres square,
 * and stop the originals casting. A source that can't be copied exactly keeps casting as before.
 */
export function buildShadowProxies(sources: THREE.Mesh[], cell = 512): ShadowProxies {
  const buckets = new Map<string, number[]>();
  const replaced: THREE.Mesh[] = [];
  const m = new THREE.Matrix4(), im = new THREE.Matrix4();
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (const o of sources) {
    if (!o.castShadow || !plainCaster(o)) continue;
    const side = shadowFaces(o.material as THREE.Material);
    o.updateWorldMatrix(true, false);
    const pos = o.geometry.getAttribute('position');
    const index = o.geometry.getIndex();
    const range = o.geometry.drawRange;
    const start = Math.max(0, range.start), end = Math.min(index ? index.count : pos.count, range.start + range.count);
    const inst = (o as THREE.InstancedMesh).isInstancedMesh ? (o as THREE.InstancedMesh) : null;
    const copies = inst ? inst.count : 1;
    for (let k = 0; k < copies; k++) {
      if (inst) m.multiplyMatrices(o.matrixWorld, inst.getMatrixAt(k, im));
      else m.copy(o.matrixWorld);
      for (let t = start; t + 2 < end; t += 3) {
        const i0 = index ? index.getX(t) : t, i1 = index ? index.getX(t + 1) : t + 1, i2 = index ? index.getX(t + 2) : t + 2;
        a.fromBufferAttribute(pos, i0).applyMatrix4(m);
        b.fromBufferAttribute(pos, i1).applyMatrix4(m);
        c.fromBufferAttribute(pos, i2).applyMatrix4(m);
        const key = `${side}|${Math.floor((a.x + b.x + c.x) / 3 / cell)},${Math.floor((a.z + b.z + c.z) / 3 / cell)}`;
        let list = buckets.get(key);
        if (!list) buckets.set(key, (list = []));
        list.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
      }
    }
    o.castShadow = false;
    replaced.push(o);
  }
  // one material per kind of face the copies draw (the main view never draws them)
  const mats = new Map<THREE.Side, THREE.MeshBasicMaterial>();
  const material = new THREE.MeshBasicMaterial({ colorWrite: false });
  const meshes: THREE.Mesh[] = [];
  for (const [key, list] of buckets) {
    const side = Number(key.split('|')[0]) as THREE.Side;
    let mat = mats.get(side);
    if (!mat) {
      // shadowSide is what the shadow map reads; side alone would be flipped for one-sided ones
      mat = mats.size === 0 ? material : material.clone();
      mat.shadowSide = side;
      mats.set(side, mat);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(list, 3));
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = false;
    mesh.layers.set(SHADOW_ONLY_LAYER);
    mesh.name = `shadow-copy ${key}`;
    meshes.push(mesh);
  }
  const all = [...mats.values()];
  if (!all.length) all.push(material);
  // the extra materials go with the first, so one dispose call frees them all
  if (all.length > 1) material.addEventListener('dispose', () => { for (const x of all.slice(1)) x.dispose(); });
  return { meshes, material, replaced };
}
