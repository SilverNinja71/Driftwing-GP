// Which of Madrid's shadow casters can reach the sun's shadow box. The box is 120 m across on
// Medium and follows the car, so a caster whose bounds span the city (an instanced family, an
// 800 m fabric tile) would otherwise draw every instance into the shadow map every frame. Madrid
// keeps a shadow-only copy of such casters holding just the instances in reach of the box, rebuilt
// when the box moves out of the reach, as the engine's scenery does for its trees (scenery.ts).

import * as THREE from 'three';

/** Metres the gathered set reaches past the shadow box, so it is rebuilt only every few frames. */
export const SHADOW_REACH = 16;

/** The sun with the shadow map, found once from any object in the scene. */
export function findSun(obj: THREE.Object3D): THREE.DirectionalLight | null {
  let root = obj;
  while (root.parent) root = root.parent;
  if (!(root as THREE.Scene).isScene) return null;
  let sun: THREE.DirectionalLight | null = null;
  root.traverse((o) => { if (!sun && (o as THREE.DirectionalLight).isDirectionalLight) sun = o as THREE.DirectionalLight; });
  return sun;
}

export class ShadowReach {
  private built = false;
  private readonly eye0 = new THREE.Vector3();
  private readonly ax0 = new THREE.Vector3();
  private readonly ay0 = new THREE.Vector3();
  private readonly az0 = new THREE.Vector3();
  private readonly lo = new THREE.Vector3();
  private readonly hi = new THREE.Vector3();
  private readonly basis = new THREE.Matrix4();
  private readonly eye = new THREE.Vector3();
  private readonly look = new THREE.Vector3();
  private readonly ax = new THREE.Vector3();
  private readonly ay = new THREE.Vector3();
  private readonly az = new THREE.Vector3();
  private readonly w = new THREE.Vector3();

  constructor(private readonly reach = SHADOW_REACH) {}

  /** Forget the gathered box (the next check rebuilds). */
  reset() { this.built = false; }

  /**
   * 'off' when the sun casts no shadow, 'keep' while this frame's box lies inside the reach of the
   * gathered one, 'rebuild' when the set must be gathered again (inReach then tests the new box).
   */
  check(sun: THREE.DirectionalLight | null): 'off' | 'keep' | 'rebuild' {
    if (!sun?.castShadow) { this.built = false; return 'off'; }
    const cam = sun.shadow.camera;
    sun.updateWorldMatrix(true, false);
    sun.target.updateWorldMatrix(true, false);
    this.eye.setFromMatrixPosition(sun.matrixWorld);
    this.look.setFromMatrixPosition(sun.target.matrixWorld);
    this.basis.lookAt(this.eye, this.look, cam.up).extractBasis(this.ax, this.ay, this.az);
    const dx = (cam.right - cam.left) / (2 * cam.zoom), dy = (cam.top - cam.bottom) / (2 * cam.zoom);
    const mx = (cam.right + cam.left) / 2, my = (cam.top + cam.bottom) / 2;
    let keep = this.built;
    for (let k = 0; keep && k < 8; k++) {
      this.w.copy(this.eye)
        .addScaledVector(this.ax, k & 1 ? mx + dx : mx - dx)
        .addScaledVector(this.ay, k & 2 ? my + dy : my - dy)
        .addScaledVector(this.az, k & 4 ? -cam.far : -cam.near);
      keep = this.inReach(this.w.x, this.w.y, this.w.z, 0);
    }
    if (keep) return 'keep';
    this.built = true;
    this.eye0.copy(this.eye); this.ax0.copy(this.ax); this.ay0.copy(this.ay); this.az0.copy(this.az);
    const r = this.reach;
    this.lo.set(mx - dx - r, my - dy - r, cam.near - r);
    this.hi.set(mx + dx + r, my + dy + r, cam.far + r);
    return 'rebuild';
  }

  /** Whether a sphere touches the gathered box (with its reach). */
  inReach(x: number, y: number, z: number, r: number) {
    const e = this.eye0, wx = x - e.x, wy = y - e.y, wz = z - e.z;
    const X = wx * this.ax0.x + wy * this.ax0.y + wz * this.ax0.z;
    if (X + r < this.lo.x || X - r > this.hi.x) return false;
    const Y = wx * this.ay0.x + wy * this.ay0.y + wz * this.ay0.z;
    if (Y + r < this.lo.y || Y - r > this.hi.y) return false;
    const D = -(wx * this.az0.x + wy * this.az0.y + wz * this.az0.z);
    return D + r >= this.lo.z && D - r <= this.hi.z;
  }
}
