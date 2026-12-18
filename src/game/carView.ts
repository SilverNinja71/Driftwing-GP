// Draws a physics car: interpolates between physics steps, turns and spins the wheels,
// compresses the suspension, unfolds the wing and switches the lights.

import * as THREE from 'three';
import type { Vehicle } from '../car/physics';
import type { CarVisual } from '../car/carModel';
import { attachBlenderF1Shell, type BlenderShellHandle } from '../car/blenderShell';
import type { CarSetup } from '../core/save';
import { lerp, wrapAngle } from '../core/math';
import { FLAG, type CarSample } from './replay';

export class CarView {
  private prev = new Float64Array(6);
  private cur = new Float64Array(6);
  root: THREE.Group;
  /** headlight beam for the player's car at dusk and night */
  beam: THREE.SpotLight | null = null;
  /** wheel angles while a replay drives the model */
  private spin = [0, 0, 0, 0];
  private blenderShell: BlenderShellHandle | null = null;

  constructor(public vis: CarVisual, public car: Vehicle, setup?: CarSetup) {
    this.root = vis.root;
    this.root.rotation.order = 'YXZ';
    if (setup) this.blenderShell = attachBlenderF1Shell(vis, setup);
    this.snap();
  }

  syncSetup(setup: CarSetup) {
    this.blenderShell?.syncSetup(setup);
  }

  /** Call after every physics step. */
  capture() {
    this.prev.set(this.cur);
    const c = this.car, b = this.cur;
    b[0] = c.x; b[1] = c.y; b[2] = c.z; b[3] = c.heading; b[4] = c.pitch; b[5] = c.roll;
  }

  /** Teleports (start, respawn, rewind): no interpolation across the jump. */
  snap() {
    this.capture();
    this.prev.set(this.cur);
  }

  addHeadlightBeam() {
    const beam = new THREE.SpotLight(0xfff1dc, 0, 90, 0.5, 0.55, 1.4);
    beam.position.set(0, 0.75, this.vis.def.length * 0.45);
    beam.target.position.set(0, 0, this.vis.def.length * 0.45 + 30);
    beam.castShadow = false;
    this.root.add(beam, beam.target);
    this.beam = beam;
  }

  /** alpha: fraction of the way from the previous physics step to the current one. */
  sync(alpha: number, lights: number) {
    const a = this.prev, b = this.cur, car = this.car;
    const r = this.root;
    r.position.set(lerp(a[0], b[0], alpha), lerp(a[1], b[1], alpha), lerp(a[2], b[2], alpha));
    const h = a[3] + wrapAngle(b[3] - a[3]) * alpha;
    r.rotation.set(-lerp(a[4], b[4], alpha), h, lerp(a[5], b[5], alpha));
    r.updateMatrixWorld();
    const v = this.vis;
    for (let k = 0; k < 4; k++) {
      const wv = v.wheels[k], ws = car.wheels[k];
      if (wv.front) wv.pivot.rotation.y = -car.steer;
      wv.spin.rotation.x = ws.spin % (Math.PI * 2);
      wv.pivot.position.y = wv.radius + ws.compress;
    }
    v.setDeploy(car.wingDeploy);
    let gy = 0;
    for (const w of car.wheels) gy += w.groundY;
    this.shadow(r.position.y - gy / car.wheels.length);
    const braking = car.brake > 0.1 || car.handbrake || car.lamp;
    v.setLights(lights, braking);
    if (this.beam) this.beam.intensity = beamIntensity(lights);
  }

  /** Replays: pose the model from a recorded sample instead of the physics car. */
  pose(s: CarSample, lights: number, playDt: number) {
    const r = this.root, v = this.vis;
    r.position.set(s.x, s.y, s.z);
    r.rotation.set(-s.pitch, s.heading, s.roll);
    r.updateMatrixWorld();
    for (let k = 0; k < 4; k++) {
      const wv = v.wheels[k];
      if (!wv) continue;
      if (wv.front) wv.pivot.rotation.y = -s.steer;
      this.spin[k] = (this.spin[k] + (k < 2 ? s.omegaF : s.omegaR) * playDt) % (Math.PI * 2);
      wv.spin.rotation.x = this.spin[k];
      wv.pivot.position.y = wv.radius + s.compress[k];
    }
    v.setDeploy(s.wing);
    this.shadow(s.y - s.ground);
    v.setLights(lights, (s.flags & FLAG.BRAKE) !== 0);
    if (this.beam) this.beam.intensity = beamIntensity(lights);
  }

  /** contact shadow: stays on the ground under the car and fades as it leaves it */
  private shadow(height: number) {
    const v = this.vis;
    const above = Math.max(0, height);
    const cm = v.contact.material as THREE.MeshBasicMaterial;
    cm.opacity = 0.62 * Math.max(0, 1 - above / 2.5);
    v.contact.visible = cm.opacity > 0.01;
    v.contact.position.y = 0.02 - above;
  }

  dispose() {
    // Detach shared Blender GLB shell BEFORE vis.dispose() traverses and disposes procedural geometries
    this.blenderShell?.dispose();
    this.blenderShell = null;
    this.vis.root.removeFromParent();
    this.vis.dispose();
    this.beam?.dispose();
  }
}

/** The headlight beam's strength from the scene's lights level (0 day .. 1 night). The level is
 *  already above 0 in golden hour (for lit windows), which put a bright pool of headlight on the
 *  road in daylight; the beam now comes on only as it really gets dark. */
export function beamIntensity(lights: number) {
  const t = Math.min(1, Math.max(0, (lights - 0.3) / 0.5));
  return 60 * t * t * (3 - 2 * t);
}
