// Boost flames: a short additive cone out of each exhaust while a car boosts (the bar, or a
// landing's burst), live and in replays. Every car's flames are one InstancedMesh: one draw call,
// none at all while nobody boosts. An electric car, with no exhausts, glows cyan from its tail.

import * as THREE from 'three';

/** Most flames drawn at once: a full grid of six cars with four pipes each. */
const MAX = 24;
/** a flame's radius at the pipe, and its length (m) at rest and at full flicker */
const RADIUS = 0.1;
const LENGTH = 0.55, FLICKER = 0.45;

const WARM = new THREE.Color(1, 0.62, 0.32);
const COOL = new THREE.Color(0.35, 0.85, 1);

export class BoostFx {
  readonly group = new THREE.Group();
  private mesh: THREE.InstancedMesh;
  private count = 0;
  private m = new THREE.Matrix4();
  private local = new THREE.Matrix4();
  private tail = new THREE.Vector3();

  constructor() {
    // a cone along -z (out of the back of the car), its base at the pipe, bright at the base and
    // fading to nothing (black, in additive light) at the tip
    const geo = new THREE.ConeGeometry(1, 1, 10, 4, true);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -0.5);
    const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
    for (let k = 0; k < pos.count; k++) {
      const t = Math.min(1, -pos.getZ(k)); // 0 at the pipe, 1 at the tip
      const f = (1 - t) ** 1.6;
      col[k * 3] = 0.25 + 0.75 * f;
      col[k * 3 + 1] = 0.12 + 0.88 * f * f;
      col[k * 3 + 2] = 0.05 + 0.95 * f * f * f;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    // (additive light needs no back-to-front order, so both faces go in one draw call: a
    // transparent double-sided material is otherwise drawn twice, back faces first)
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
      blending: THREE.AdditiveBlending, fog: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, WARM);
    this.mesh.instanceColor!.setUsage(THREE.DynamicDrawUsage);
    // the instances move with the cars: the bounding sphere is never right, so never cull
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = false;
    this.mesh.receiveShadow = false;
    this.mesh.renderOrder = 4;
    this.mesh.count = 0;
    this.mesh.visible = false;
    this.mesh.name = 'boost-flames';
    this.group.add(this.mesh);
  }

  /** Start a frame's flames. */
  begin() {
    this.count = 0;
  }

  /** One car's flames: its model's root (posed this frame) and exhaust spots (car space).
   *  seed staggers the flicker between cars; time is the world's clock. */
  add(root: THREE.Object3D, exhausts: readonly THREE.Vector3[], tail: THREE.Vector3, seed: number, time: number) {
    const pipes = exhausts.length;
    // one flame per pipe (at most four), or one from the tail of a car with none
    const n = pipes === 0 ? 1 : Math.min(pipes, 4);
    for (let k = 0; k < n && this.count < MAX; k++) {
      const p = pipes === 0 ? this.tail.set(0, tail.y - 0.12, tail.z + 0.05) : exhausts[k];
      const w = time * 31 + seed * 2.3 + k * 1.7;
      const flick = 0.5 + 0.25 * Math.sin(w) + 0.25 * Math.sin(w * 2.71 + 1.3);
      const len = (LENGTH + FLICKER * flick) * (pipes === 0 ? 0.8 : 1);
      const r = RADIUS * (pipes === 0 ? 1.6 : 1) * (0.9 + 0.2 * flick);
      this.local.makeScale(r, r, len).setPosition(p);
      this.m.multiplyMatrices(root.matrixWorld, this.local);
      this.mesh.setMatrixAt(this.count, this.m);
      this.mesh.setColorAt(this.count, pipes === 0 ? COOL : WARM);
      this.count++;
    }
  }

  /** Finish the frame: upload this frame's flames (none: no draw call). */
  end() {
    const mesh = this.mesh;
    mesh.count = this.count;
    mesh.visible = this.count > 0;
    if (this.count > 0) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
    }
  }

  dispose() {
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
    this.mesh.dispose();
  }
}
