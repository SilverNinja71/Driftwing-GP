// Nitro flames: a cyan additive cone out of each exhaust while a car burns its nitro (full size)
// or rides a landing's burst (smaller), live and in replays. Every car's flames are one
// InstancedMesh: one draw call, none at all while nobody boosts. A car with no exhausts gets two
// flames under its tail.

import * as THREE from 'three';

/** Most flames drawn at once: a full grid of six cars with four pipes each. */
const MAX = 24;
/** a flame's radius at the pipe and its length (m) before the intensity and the flicker */
const RADIUS = 0.068;
const LENGTH = 0.82;
const CYAN = new THREE.Color(0x33e8ff);

export class BoostFx {
  readonly group = new THREE.Group();
  private mesh: THREE.InstancedMesh;
  private count = 0;
  private m = new THREE.Matrix4();
  private local = new THREE.Matrix4();
  private colour = new THREE.Color();

  constructor() {
    // an open cone along -z (out of the back of the car), its base at the pipe
    const geo = new THREE.ConeGeometry(1, 1, 10, 1, true);
    geo.rotateX(-Math.PI / 2);
    geo.translate(0, 0, -0.5);
    // (additive light needs no back-to-front order, so both faces go in one draw call: a
    // transparent double-sided material is otherwise drawn twice, back faces first)
    const mat = new THREE.MeshBasicMaterial({
      transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true,
      blending: THREE.AdditiveBlending, fog: false,
    });
    this.mesh = new THREE.InstancedMesh(geo, mat, MAX);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, CYAN);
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

  /** One car's flames: its model's root (posed this frame), where its flames leave it (car
   *  space), how strong (1 while the nitro burns, 0.65 under a landing's burst), a seed that
   *  staggers the flicker between cars, and the world's clock. */
  add(root: THREE.Object3D, spots: readonly THREE.Vector3[], intensity: number, seed: number, time: number) {
    if (intensity <= 0.02) return;
    const t = time + seed * 0.37;
    const flicker = 0.86 + 0.24 * Math.sin(t * 58) + 0.12 * Math.sin(t * 97);
    const r = RADIUS * (0.85 + 0.25 * intensity);
    const len = LENGTH * (0.55 + 0.85 * intensity) * flicker;
    // (additive: the brightness is the colour times the opacity)
    this.colour.copy(CYAN).multiplyScalar(Math.min(1, 0.45 + 0.55 * intensity));
    for (let k = 0; k < spots.length && k < 4 && this.count < MAX; k++) {
      this.local.makeScale(r, r, len).setPosition(spots[k]);
      this.m.multiplyMatrices(root.matrixWorld, this.local);
      this.mesh.setMatrixAt(this.count, this.m);
      this.mesh.setColorAt(this.count, this.colour);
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
