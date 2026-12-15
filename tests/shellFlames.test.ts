import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { CARS } from '../src/car/carDefs';
import { GLB_EXHAUST, shellFit, shellFlamePos } from '../src/car/blenderShell';

async function chassis() {
  const buf = readFileSync(resolve(__dirname, '..', 'public', 'models', 'f1_chassis.glb'));
  const gltf = await new GLTFLoader().parseAsync(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), '');
  return gltf.scene;
}

/** The bounds of a material's vertices behind z (the GLB's own units). */
function tailBounds(scene: THREE.Object3D, material: string, behind: number) {
  const box = new THREE.Box3();
  scene.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || (m.material as THREE.Material).name !== material) return;
    const pos = m.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i++) if (pos.getZ(i) < behind) box.expandByPoint(new THREE.Vector3(pos.getX(i), pos.getY(i), pos.getZ(i)));
  });
  return box;
}

describe('the nitro flames on the GLB chassis', () => {
  it("GLB_EXHAUST is the chassis' chrome exhaust tip", async () => {
    const tip = tailBounds(await chassis(), 'F1_Chrome', -2.2);
    expect(tip.isEmpty()).toBe(false);
    const c = tip.getCenter(new THREE.Vector3());
    expect(Math.abs(c.x)).toBeLessThan(0.01);
    expect(c.y).toBeCloseTo(GLB_EXHAUST.y, 2);
    // the flames start at the pipe's mouth, its rearmost face
    expect(tip.min.z).toBeCloseTo(GLB_EXHAUST.z, 2);
  });

  it("every car wearing the shell fires its flames from the shell's exhaust", async () => {
    const scene = await chassis();
    const tip = tailBounds(scene, 'F1_Chrome', -2.2);
    const rear = new THREE.Box3().setFromObject(scene).min.z;
    for (const def of CARS.filter((d) => d.f1)) {
      const f = shellFit(def);
      const spots = shellFlamePos(def);
      expect(spots.length, def.id).toBe(1);
      const p = spots[0];
      // centred, within the tip's height, at its mouth: inside the body's tail, not floating behind
      // or beside it (the hidden procedural pipes were up to 0.46 m off-centre and 0.2 m behind)
      expect(p.x, def.id).toBe(0);
      expect(p.y, def.id).toBeGreaterThan(tip.min.y * f.sy);
      expect(p.y, def.id).toBeLessThan(tip.max.y * f.sy);
      expect(p.z, def.id).toBeGreaterThan(rear * f.sz + f.z);
      expect(p.z, def.id).toBeLessThan(rear * f.sz + f.z + 0.1);
    }
  });
});
