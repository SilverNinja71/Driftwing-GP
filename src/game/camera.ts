// Cameras: two chase distances, hood and bumper views, plus the slow orbit used on the
// title and results screens. The chase camera follows the direction of travel, so a
// drift swings the car into view instead of hiding it.

import * as THREE from 'three';
import type { Vehicle } from '../car/physics';
import type { Track, WingGate } from '../world/track';
import { clamp, lerp, wrapAngle } from '../core/math';

export const CAMERA_NAMES = ['Chase', 'Far chase', 'Hood', 'Bumper'];

interface ChaseSpec { dist: number; height: number; lookUp: number; lookAhead: number; fov: number }
export const CHASE: ChaseSpec[] = [
  { dist: 5.4, height: 1.75, lookUp: 1.05, lookAhead: 3.5, fov: 60 },
  { dist: 8.2, height: 2.6, lookUp: 1.1, lookAhead: 4.5, fov: 56 },
];

const tmpV = new THREE.Vector3();
// cameras look down their -z; cars face +z
const FLIP = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI);

export class CameraRig {
  camera: THREE.PerspectiveCamera;
  view = 0;
  private pos = new THREE.Vector3();
  private look = new THREE.Vector3();
  private yaw = 0;
  private height = 1.75;
  private dist = 5.4;
  private fovNow = 60;
  private shakeT = 0;
  private impact = 0;
  shakeScale = 1;
  /** extra field of view from boosts and glides, eased */
  private fovKick = 0;
  /** Moves the subject left by this fraction of the screen (the garage panel covers the right). */
  shift = 0;

  constructor(aspect: number, far = 4200) {
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.15, far);
  }

  setAspect(aspect: number) {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
    this.applyShift();
  }

  /** filmOffset slides the image sideways without turning the camera. */
  applyShift() {
    const cam = this.camera;
    const want = this.shift ? this.shift * cam.getFilmWidth() * cam.aspect * 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) : 0;
    if (Math.abs(cam.filmOffset - want) > 1e-4) {
      cam.filmOffset = want;
      cam.updateProjectionMatrix();
    }
  }

  bump(strength: number) {
    this.impact = Math.min(1.2, this.impact + strength);
  }

  /** Snap behind the car (start, restart, respawn). */
  snap(car: Vehicle, root: THREE.Object3D) {
    this.yaw = car.heading;
    const s = CHASE[Math.min(this.view, 1)];
    this.dist = s.dist;
    this.height = s.height;
    this.pos.set(root.position.x - Math.sin(this.yaw) * s.dist, root.position.y + s.height, root.position.z - Math.cos(this.yaw) * s.dist);
    this.look.set(root.position.x + Math.sin(this.yaw) * s.lookAhead, root.position.y + s.lookUp, root.position.z + Math.cos(this.yaw) * s.lookAhead);
    // undo whatever a replay or photo mode left: a rolled up vector, a long lens
    this.camera.up.set(0, 1, 0);
    this.camera.position.copy(this.pos);
    this.camera.lookAt(this.look);
    if (this.camera.fov !== this.fovNow) {
      this.camera.fov = this.fovNow;
      this.camera.updateProjectionMatrix();
    }
    this.impact = 0;
    this.applyShift();
  }

  /** Follow a car. root is the car's interpolated visual transform. */
  follow(dt: number, car: Vehicle, root: THREE.Object3D, track: Track) {
    const cam = this.camera;
    const speed = car.speed;
    const gliding = !!car.glideGate;
    // the nitro (the boost bar burning) widens the view by 10.5°, a landing burst by 6.5°, a glide
    // by 9° and a dive by 4° more
    const nitro = car.boosting;
    const boosting = nitro || car.boost > 0;
    const targetKick = (nitro ? 10.5 : boosting ? 6.5 : 0) + (gliding ? 9 : 0) + 4 * car.dive;
    this.fovKick = lerp(this.fovKick, targetKick, 1 - Math.exp(-dt * (nitro ? 5.5 : 2.8)));
    this.shakeT += dt;
    this.impact = Math.max(0, this.impact - dt * 2.2);
    const nitroShake = nitro ? 0.55 : boosting ? 0.22 : 0;
    if (this.view >= 2) {
      // hood or bumper: rigidly attached to the body
      const local = this.view === 2 ? tmpV.set(0, 1.18, 0.35) : tmpV.set(0, 0.55, car.def.length * 0.5 + 0.05);
      local.applyMatrix4(root.matrixWorld);
      cam.position.copy(local);
      cam.quaternion.copy(root.quaternion).multiply(FLIP);
      const s = this.shakeAmount(speed, nitroShake) * 0.6;
      cam.rotateX(Math.sin(this.shakeT * 31) * s * 0.004);
      cam.rotateZ(Math.sin(this.shakeT * 23 + 1) * s * 0.003);
      this.setFov(dt, (this.view === 2 ? 64 : 70) + speed * 0.12 + this.fovKick);
      return;
    }
    const s = CHASE[this.view];
    // follow the direction of travel more than the nose, so drifts show the car's slide
    const travel = speed > 3 ? Math.atan2(car.vx, car.vz) : car.heading;
    let target = car.heading + wrapAngle(travel - car.heading) * (gliding ? 0.9 : 0.6);
    const gl = car.glideGate?.look;
    if (gl) target -= gl.yaw * gateLookWeight(car.glideGate!, gl.from, gl.to, root.position.x, root.position.z);
    const yawRate = 4.2 + Math.min(Math.abs(car.yawRate), 2) * 1.5;
    this.yaw += wrapAngle(target - this.yaw) * (1 - Math.exp(-yawRate * dt));
    const wantDist = (gliding ? s.dist * 1.75 : s.dist) + Math.min(speed, 80) * 0.012 + (nitro ? 0.35 : 0);
    const wantH = gliding ? s.height + 1.6 : s.height;
    this.dist = lerp(this.dist, wantDist, 1 - Math.exp(-dt * 2.2));
    this.height = lerp(this.height, wantH, 1 - Math.exp(-dt * 2.2));
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const px = root.position.x - fx * this.dist;
    const pz = root.position.z - fz * this.dist;
    let py = root.position.y + this.height;
    // stay above the ground (and above walls of rock behind the car)
    const g = track.terrainHeight(px, pz, car.index);
    py = Math.max(py, g + 0.8);
    // vertical position lags a little (landings feel heavy), horizontal stays tight
    const k = 1 - Math.exp(-dt * 14);
    this.pos.x = lerp(this.pos.x, px, k);
    this.pos.z = lerp(this.pos.z, pz, k);
    this.pos.y = lerp(this.pos.y, py, 1 - Math.exp(-dt * (car.airborne ? 4 : 9)));
    const ahead = s.lookAhead + Math.min(speed, 60) * 0.03;
    this.look.set(root.position.x + fx * ahead, root.position.y + s.lookUp, root.position.z + fz * ahead);
    cam.position.copy(this.pos);
    const sh = this.shakeAmount(speed, nitroShake);
    cam.position.x += Math.sin(this.shakeT * 37.1) * sh * 0.018;
    cam.position.y += Math.sin(this.shakeT * 29.3 + 2) * sh * 0.014;
    cam.lookAt(this.look);
    // lean into corners a touch
    cam.rotateZ(clamp(-car.yawRate * speed * 0.0016, -0.05, 0.05));
    this.setFov(dt, s.fov + Math.min(speed, 90) * 0.15 + this.fovKick);
  }

  private shakeAmount(speed: number, extra = 0) {
    return (Math.max(0, speed - 45) * 0.04 + this.impact * 3 + extra) * this.shakeScale;
  }

  private setFov(dt: number, want: number) {
    this.fovNow = lerp(this.fovNow, clamp(want, 40, 92), 1 - Math.exp(-dt * 3));
    if (Math.abs(this.camera.fov - this.fovNow) > 0.01) {
      this.camera.fov = this.fovNow;
      this.camera.updateProjectionMatrix();
    }
  }

  /** A fixed camera (the garage turntable). */
  place(pos: THREE.Vector3, look: THREE.Vector3, fov: number) {
    const cam = this.camera;
    cam.position.copy(pos);
    cam.lookAt(look);
    this.fovNow = fov;
    if (cam.fov !== fov) { cam.fov = fov; cam.updateProjectionMatrix(); }
    this.applyShift();
  }

  /** Slow orbit around a point (title, results, waiting screens). */
  orbit(t: number, focus: THREE.Vector3, radius = 7.2, height = 1.5, speed = 0.07, track?: Track, hint = 0) {
    const a = t * speed + 2.4;
    const cam = this.camera;
    let y = focus.y + height + Math.sin(t * 0.21) * 0.35;
    let x = focus.x + Math.sin(a) * radius;
    let z = focus.z + Math.cos(a) * radius;
    if (track) {
      // swung round the road's direction rather than the world's, and pulled in so it stays inside
      // the walls: a car stopped by a parapet or a quay wall never has it across the picture
      aroundCar(track, hint, focus, a, radius, ORBIT_AT);
      x = ORBIT_AT.x; z = ORBIT_AT.z;
      y = Math.max(y, track.terrainHeight(x, z, hint) + 0.7);
    }
    cam.position.set(x, y, z);
    cam.lookAt(focus.x, focus.y + 0.75, focus.z);
    this.fovNow = 42;
    if (cam.fov !== 42) { cam.fov = 42; cam.updateProjectionMatrix(); }
    this.applyShift();
  }

  /** The title shot: a slow sweep across the car's front quarter, starting 34° off the nose
   *  on its open side (side +1 or -1: away from the car beside it on the grid), easing to 20°
   *  past the nose and back each minute. It never goes behind the car, where the start
   *  gantry would sit behind the logo, and stays inside the walls. A far landmark seen past
   *  the car (a city's mountain) stays clear of the logo on the left: the sweep keeps to the
   *  angles that show it between 0.6 and 0.9 of the frame's width. */
  hero(t: number, focus: THREE.Vector3, track: Track, index: number, side: number, landmark?: { x: number; z: number } | null) {
    let lo = -0.35, hi = 0.6;
    if (landmark) [lo, hi] = this.heroRange(focus, track, index, side, landmark, lo, hi);
    const a = side * (lo + (hi - lo) * (0.5 + 0.5 * Math.cos(t * 0.105)));
    aroundCar(track, index, focus, a, 7.8, this.pos);
    this.pos.y = Math.max(focus.y + 1.25 + Math.sin(t * 0.21) * 0.2, track.terrainHeight(this.pos.x, this.pos.z, index) + 0.7);
    const cam = this.camera;
    cam.position.copy(this.pos);
    cam.lookAt(focus.x, focus.y + HERO_LOOK_UP, focus.z);
    this.fovNow = 42;
    if (cam.fov !== 42) { cam.fov = 42; cam.updateProjectionMatrix(); }
    this.applyShift();
  }

  /** The part of the title sweep (angles from the nose, before `side`) that shows the landmark
   *  at 0.6-0.9 of the frame's width; the whole sweep when no part of it does. */
  private heroRange(focus: THREE.Vector3, track: Track, index: number, side: number, mark: { x: number; z: number }, lo: number, hi: number): [number, number] {
    const i = track.idx(index);
    const lx = mark.x - focus.x, lz = mark.z - focus.z;
    // half the frame's width as a tangent, at the title's 42° field of view
    const half = this.camera.aspect * Math.tan(THREE.MathUtils.degToRad(42) / 2);
    let a0 = Infinity, a1 = -Infinity;
    for (let k = 0; k <= 40; k++) {
      const u = lo + ((hi - lo) * k) / 40, a = side * u;
      // looking back at the car from angle a: the view's direction and its right
      const vx = -(track.tx[i] * Math.cos(a) + track.rx[i] * Math.sin(a)), vz = -(track.tz[i] * Math.cos(a) + track.rz[i] * Math.sin(a));
      const ahead = lx * vx + lz * vz;
      if (ahead <= 0) continue;
      const f = 0.5 + (0.5 * ((lx * -vz + lz * vx) / ahead)) / half;
      if (f >= 0.6 && f <= 0.9) { a0 = Math.min(a0, u); a1 = Math.max(a1, u); }
    }
    return a0 <= a1 ? [a0, a1] : [lo, hi];
  }
}

const ORBIT_AT = new THREE.Vector3();

/**
 * How much of a gate's camera hint applies (0..1) at a point on its glide: the progress u along
 * start -> target, eased in over the first 30 % of from..to and out over the last 30 %. No allocation.
 */
export function gateLookWeight(g: WingGate, from: number, to: number, x: number, z: number) {
  const dx = g.target[0] - g.start[0], dz = g.target[2] - g.start[2];
  const u = ((x - g.start[0]) * dx + (z - g.start[2]) * dz) / (dx * dx + dz * dz || 1);
  const ramp = (to - from) * 0.3;
  if (ramp <= 0 || u <= from || u >= to) return 0;
  const a = Math.min(1, (u - from) / ramp), b = Math.min(1, (to - u) / ramp);
  const e = Math.min(a, b);
  return e * e * (3 - 2 * e);
}

/** How far above the car's root the title camera aims (and the Drive swing, to match). */
export const HERO_LOOK_UP = 0.7;

/**
 * A camera spot around a car on the road: angle a from dead ahead (positive to the road's
 * right), up to d metres out, pulled in so it stays at least half a metre inside the wall on
 * that side. Writes x and z into out.
 */
export function aroundCar(track: Track, index: number, focus: THREE.Vector3, a: number, d: number, out: THREE.Vector3) {
  const i = track.idx(index);
  const s = Math.sin(a), c = Math.cos(a);
  const carLat = (focus.x - track.x[i]) * track.rx[i] + (focus.z - track.z[i]) * track.rz[i];
  const room = Math.max(1.5, track.wallOffset(i) - 0.5 - carLat * Math.sign(s));
  const r = Math.abs(s) > 1e-3 ? Math.min(d, room / Math.abs(s)) : d;
  out.x = focus.x + (track.tx[i] * c + track.rx[i] * s) * r;
  out.z = focus.z + (track.tz[i] * c + track.rz[i] * s) * r;
  return out;
}
