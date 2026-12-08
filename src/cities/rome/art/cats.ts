// Rome's cats in the ruins (CITY.md 7.6, ATMOSPHERE 8.1): up to 24 cats sitting on fallen travertine
// blocks at furniture.ts `CAT_SPOTS`, on the fora basins' edges and in the ruins by the theatre. One
// InstancedMesh (one draw, no shadow), on High and Ultra only. Each instance is a block and a cat
// on it; the cat's coat (ginger, grey, black, cream, tabby brown, pale) is a per-instance colour
// that leaves the block alone. Static: the matrices are written once.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { hash2 } from '../../../core/rng';
import { CAT_SPOTS } from '../furniture';
import { Kit, boxFaces, cone, kitGeometry, mergeGeometries, sphere } from './geo';

export const CAT_COATS = ['#C8742E', '#8A8580', '#26221F', '#E8E2D6', '#7A5A3A', '#D9B98A'];
/** the block a cat sits on: width, height, depth */
export const CAT_BLOCK = { w: 0.9, h: 0.35, d: 0.62 };
export const CAT_MAX = 24;

/** the block, base at y 0 */
function blockKit(): Kit {
  return new Kit('catBlock').add(boxFaces(CAT_BLOCK.w, CAT_BLOCK.h, CAT_BLOCK.d, '+x-x+y+z-z'), 'white', '#D3C5A8');
}
/** a sitting cat, 0.45 m tall, on the block's top, facing +z (white: its coat colours it) */
function catKit(): Kit {
  const k = new Kit('cat');
  const y = CAT_BLOCK.h;
  k.add(sphere(0.12, 6, 4).scale(1, 1.25, 1.3).translate(0, y + 0.15, -0.04), 'white');
  k.add(sphere(0.075, 6, 4).translate(0, y + 0.37, 0.05), 'white');
  for (const sd of [1, -1]) k.add(cone(0.028, 0.06, 3, 0.045 * sd, y + 0.42, 0.05), 'white');
  // the tail, curled forward along the block's top
  k.add(boxFaces(0.03, 0.03, 0.2, '+x-x+y-y', 0.11, y, -0.02).rotateY(0.25), 'white');
  return k;
}

/** One cat's geometry: the block and the cat, with aTint 0 on the block and 1 on the cat. */
export function catGeometry(): THREE.BufferGeometry {
  const b = kitGeometry(blockKit())!, c = kitGeometry(catKit())!;
  for (const [g, v] of [[b, 0], [c, 1]] as const) {
    g.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(v), 1));
  }
  const g = mergeGeometries([b, c])!;
  b.dispose(); c.dispose();
  for (const a of ['uv', 'aCell', 'aRM', 'aGlow']) g.deleteAttribute(a);
  g.computeBoundingSphere();
  return g;
}

/** The cats' spots on a track's terrain: [x, y, z, yaw], at most 24. */
export function catSpots(track: Track): [number, number, number, number][] {
  return CAT_SPOTS.slice(0, CAT_MAX).map(([x, z, yaw]) => [x, track.terrainHeight(x, z) - 0.05, z, yaw]);
}

export interface CatsExtra extends CityExtra { mesh: THREE.InstancedMesh }

/** The cats, on High and Ultra only: one InstancedMesh. */
export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const name = ctx.preset?.name ?? 'medium';
  if (name !== 'high' && name !== 'ultra') return [];
  const spots = catSpots(track);
  if (!spots.length) return [];
  const geo = catGeometry();
  const coat = new Float32Array(spots.length * 3);
  const col = new THREE.Color();
  spots.forEach(([x, , z], i) => col.set(CAT_COATS[Math.floor(hash2(Math.round(x * 3), Math.round(z * 3)) * CAT_COATS.length) % CAT_COATS.length]).toArray(coat, i * 3));
  geo.setAttribute('aCoat', new THREE.InstancedBufferAttribute(coat, 3));
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  material.name = 'romeCats';
  material.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aTint;\nattribute vec3 aCoat;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb *= mix(vec3(1.0), aCoat, aTint);');
  };
  material.customProgramCacheKey = () => 'romeCats';
  const mesh = new THREE.InstancedMesh(geo, material, spots.length);
  mesh.name = 'rome-cats';
  mesh.castShadow = false;
  mesh.receiveShadow = true;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
  spots.forEach(([x, y, z, yaw], i) => mesh.setMatrixAt(i, m.compose(p.set(x, y, z), q.setFromAxisAngle(up, yaw), one)));
  mesh.instanceMatrix.needsUpdate = true;
  mesh.computeBoundingSphere();
  const out: CatsExtra = {
    object: mesh, mesh,
    dispose() { geo.dispose(); material.dispose(); },
  };
  return [out];
}
