import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { placeAt, partBand } from '../src/world/roadMesh';

/** Reference: a part as a mesh of its own in a checkpoint's holder, and the band makePlanner measured
 *  from it (its world box, 0.2 m bigger all round). */
function ownMesh(geo: THREE.BufferGeometry, x: number, y: number, z: number, rotY: number) {
  const mesh = new THREE.Mesh(geo);
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotY;
  const holder = new THREE.Group();
  holder.add(mesh);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(mesh);
  const r = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 + 0.2;
  return { mesh, band: { x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2, r, y0: box.min.y - 0.2, y1: box.max.y + 0.2 } };
}

describe('checkpoint flags merged into one mesh per route', () => {
  const pole = new THREE.CylinderGeometry(0.08, 0.1, 4.2, 6), flag = new THREE.PlaneGeometry(1.4, 1.8);

  it.each(Object.keys(ROUTES))('%s: every pole and flag stands and blocks replay cameras exactly as its own mesh did', (id) => {
    const t = new Track(ROUTES[id]());
    let parts = 0;
    for (const ci of t.checkpoints) {
      for (const s of [-1, 1]) {
        const p = t.pointAt(ci, (t.wallOffset(ci) + 4.6) * s);
        for (const [geo, x, y, z, rotY] of [
          [pole, p.x, p.y + 2.1, p.z, 0],
          [flag, p.x - t.rx[ci] * s * 0.8, p.y + 3.2, p.z - t.rz[ci] * s * 0.8, p.heading],
        ] as const) {
          const m = placeAt(x, y, z, rotY);
          const own = ownMesh(geo, x, y, z, rotY);
          expect(m.elements).toEqual(own.mesh.matrix.elements);
          expect(partBand(geo, m)).toEqual(own.band);
          parts++;
        }
      }
    }
    expect(parts).toBe(t.checkpoints.length * 4);
  });
});
