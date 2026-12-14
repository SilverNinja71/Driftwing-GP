// New York art module: the El train (P6; CITY.md 10.4, LANDMARKS 4). Four merged 15 m stainless
// cars on the El's west track, southbound, one draw (+1 shadow on High and Ultra). The train is timed
// to the camera, never placed: while the camera comes along the Manhattan approach towards the Lumen
// Leap it steers its speed (at most 3 m/s², 6-30 m/s) so its middle passes under the flight line as
// the camera crosses the El. It jumps only while no car is inside the camera's frustum within 900 m;
// otherwise it runs its loop south from z -1,700 to 1,150 and starts again.
//
// `TrainSteer` is the pure steering logic (no three.js, no allocation per step), so the audit can
// drive it with a fake camera.

import * as THREE from 'three';
import { EL } from '../places';
import { Kit, extra, type ArtModule } from './core';

/** The train's numbers. `z` everywhere is the middle of the train (between cars 2 and 3). */
export const TRAIN = {
  x: EL.trackX[0],
  rail: EL.rail,
  cruise: 18,
  accel: 3,
  vMin: 6,
  vMax: 30,
  z0: EL.z0,
  z1: EL.z1,
  /** car centres from the middle of the train (15 m cars, 0.6 m apart) */
  cars: [-23.4, -7.8, 7.8, 23.4] as const,
  carLen: 15,
  /** a car's bounding sphere: centre height and radius */
  sphereY: 13.9,
  sphereR: 8.2,
  /** a car counts as seen inside the frustum and this close */
  seenWithin: 900,
};

const COS30 = Math.cos(Math.PI / 6);
const RING = 64;

/** Middle-of-train z on the free loop at `time` seconds, for a train due at z 0 at `due` seconds. */
export function loopZ(time: number, due: number): number {
  const L = TRAIN.z1 - TRAIN.z0;
  const p = (((time - due) * TRAIN.cruise - TRAIN.z0) % L + L) % L;
  return TRAIN.z0 + p;
}

/**
 * The steering. Feed it the camera every frame with `step`; read `z` and `v`. `seen(z)` says
 * whether any car of a train with its middle at z is inside the camera's frustum within 900 m.
 */
export class TrainSteer {
  /** middle of the train (m) and its speed (m/s, southbound = +z) */
  z: number;
  v: number = TRAIN.cruise;
  /** steering towards the camera's crossing this frame */
  timed = false;
  /** jumped this frame */
  jumped = false;
  /** the camera's smoothed velocity (from its last positions over about 0.5 s) */
  vx = 0; vy = 0; vz = 0;
  private ring = new Float64Array(RING * 4);
  private head = 0;
  private count = 0;
  private clock = 0;

  constructor(z: number) { this.z = z; }

  /** Forget the camera's history (after a cut). */
  reset() { this.count = 0; this.vx = this.vy = this.vz = 0; }

  private observe(dt: number, x: number, y: number, z: number) {
    this.clock += dt;
    const r = this.ring;
    const i = this.head * 4;
    r[i] = this.clock; r[i + 1] = x; r[i + 2] = y; r[i + 3] = z;
    this.head = (this.head + 1) % RING;
    if (this.count < RING) this.count++;
    // the newest sample at least 0.5 s old, or the oldest there is
    let j = -1;
    for (let k = 1; k < this.count; k++) {
      const s = ((this.head - 1 - k) % RING + RING) % RING;
      j = s;
      if (this.clock - r[s * 4] >= 0.5) break;
    }
    if (j < 0) { this.vx = this.vy = this.vz = 0; return; }
    const age = this.clock - r[j * 4];
    if (age <= 1e-6) return;
    this.vx = (x - r[j * 4 + 1]) / age;
    this.vy = (y - r[j * 4 + 2]) / age;
    this.vz = (z - r[j * 4 + 3]) / age;
  }

  /** Distance covered in t seconds easing from the current speed to u at 3 m/s², then holding it. */
  private reach(u: number, t: number): number {
    const a = TRAIN.accel, v = this.v;
    const tau = Math.min(t, Math.abs(u - v) / a);
    const s = u >= v ? 1 : -1;
    const vEnd = v + s * a * tau;
    return v * tau + 0.5 * s * a * tau * tau + vEnd * (t - tau);
  }

  /** One frame. */
  step(dt: number, camX: number, camY: number, camZ: number, seen: (z: number) => boolean) {
    this.jumped = false;
    if (!(dt > 0)) return;
    this.observe(dt, camX, camY, camZ);
    const T = TRAIN;
    const vx = this.vx, vz = this.vz;
    const vh = Math.hypot(vx, vz);
    const west = vx < 0 && -vx >= vh * COS30;
    const pace = vh >= 20 && vh <= 90.5; // a hair over 90 for rounding in the smoothing
    // the capsule (x -520 ... -220 over the Manhattan approach), and before it the Granite Bridge,
    // where the train may already be set up out of view
    const capsule = camX >= -520 && camX <= -220 && Math.abs(camZ) <= 15 && camY > 15;
    const before = camX > -220 && camX <= 700 && Math.abs(camZ) <= 30 && camY > 15;
    // once timed, the steering holds on over the glide until the camera has crossed the El
    const glide = this.timed && camX < -520 && camX >= -650 && Math.abs(camZ) <= 15 && camY > 15;
    this.timed = west && pace && (capsule || before || glide);
    let target: number = T.cruise;
    if (this.timed) {
      const t = (camX + 640) / -vx; // the camera's time to x -640
      const want = -T.cruise * t;
      if (Math.abs(this.z - want) > 1 && !seen(this.z) && !seen(want)) {
        this.z = want;
        this.v = T.cruise;
        this.jumped = true;
        return;
      }
      // the cruising speed u that, eased to at 3 m/s² and then held, brings the middle to z 0 in t
      // (re-solved every frame; the distance covered grows with u, so bisect)
      if (t > 0.05) {
        let lo: number = T.vMin, hi: number = T.vMax;
        if (this.z + this.reach(hi, t) <= 0) target = hi;
        else if (this.z + this.reach(lo, t) >= 0) target = lo;
        else {
          for (let k = 0; k < 24; k++) {
            const mid = (lo + hi) / 2;
            if (this.z + this.reach(mid, t) < 0) lo = mid; else hi = mid;
          }
          target = (lo + hi) / 2;
        }
      } else target = this.v;
    } else {
      // brake for the end of the line, so it never stops in view abruptly
      const left = T.z1 - this.z;
      target = Math.min(T.cruise, Math.sqrt(2 * T.accel * Math.max(0, left)));
      if (left <= 0.01) {
        target = 0;
        if (!seen(this.z) && !seen(T.z0)) { this.z = T.z0; this.v = T.cruise; this.jumped = true; return; }
      }
    }
    const dv = target - this.v, lim = T.accel * dt;
    this.v += Math.max(-lim, Math.min(lim, dv));
    this.z = Math.min(T.z1, this.z + this.v * dt);
  }
}

// --------------------------------------------------------------------------------------------
// the mesh

/** When the train is due under the Leap on the free loop (s after load, a guess at race pace:
 *  the countdown, then the Leap at sprint race 74 s / circuit lap 1 at 70 s). */
const DUE: Record<string, number> = { 'newyork-rainlight': 80, 'newyork-lumen': 76 };

function trainGeometry(): { g: THREE.BufferGeometry; solid: number } {
  const k = new Kit();
  const body = { colour: '#c6cbd0', rough: 0.32, metal: 0.75 };
  const roof = { colour: '#34383c', rough: 0.6, metal: 0.4 };
  const ends = { colour: '#5f7d62', rough: 0.5, metal: 0.3 };
  const glass = { colour: '#6b5636', rough: 0.15, metal: 0, glow: 2.2 };
  const under = { colour: '#1c1e20', rough: 0.8, metal: 0.4 };
  const y0 = TRAIN.rail + 0.5; // 12.3
  for (const cz of TRAIN.cars) {
    k.box(3.0, 2.9, 14.6, 0, y0, cz, 0, body);
    // the window band, a little proud of the body
    k.box(3.06, 1.0, 13.2, 0, y0 + 1.35, cz, 0, glass);
    // the roof: low-sloped sides and a flat top, to 15.6
    const ry = y0 + 2.9, top = 15.6, h = TRAIN.carLen / 2 - 0.2;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), d = new THREE.Vector3();
    for (const s of [-1, 1]) {
      a.set(s * 1.5, ry, cz - h); b.set(s * 1.5, ry, cz + h); c.set(s * 0.8, top, cz + h); d.set(s * 0.8, top, cz - h);
      if (s > 0) k.quad(a, d, c, b, roof); else k.quad(a, b, c, d, roof);
    }
    a.set(-0.8, top, cz - h); b.set(-0.8, top, cz + h); c.set(0.8, top, cz + h); d.set(0.8, top, cz - h);
    k.quad(a, b, c, d, roof);
    // the green ends (with the roof's end gables)
    for (const s of [-1, 1]) {
      k.box(2.9, 2.85, 0.2, 0, y0 + 0.02, cz + s * 7.35, 0, ends);
      const ez = cz + s * h;
      a.set(-1.5, ry, ez); b.set(1.5, ry, ez); c.set(0.8, top, ez); d.set(-0.8, top, ez);
      if (s > 0) k.quad(a, b, c, d, ends); else k.quad(a, d, c, b, ends);
    }
    // trucks
    for (const tz of [-5, 5]) k.box(2.3, 0.75, 2.6, 0, TRAIN.rail - 0.25, cz + tz, 0, under);
  }
  const solid = k.triangles;
  // third-rail flash: small crossed quads by the shoe under the middle cars, drawn only while lit
  const flash = { colour: '#b8d8ff', lit: 4 };
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  for (const cz of [TRAIN.cars[1], TRAIN.cars[2]]) {
    // by the west shoe, in the gap between the car and the girder; faces up, down and to both sides
    const fx = -1.8, fy = TRAIN.rail + 0.1, r = 0.6, q = r * 0.6;
    k.quad(V(fx - r, fy, cz - r), V(fx - r, fy, cz + r), V(fx + r, fy, cz + r), V(fx + r, fy, cz - r), flash);
    k.quad(V(fx - r, fy, cz - r), V(fx + r, fy, cz - r), V(fx + r, fy, cz + r), V(fx - r, fy, cz + r), flash);
    k.quad(V(fx, fy - q, cz - r), V(fx, fy - q, cz + r), V(fx, fy + q, cz + r), V(fx, fy + q, cz - r), flash);
    k.quad(V(fx, fy - q, cz - r), V(fx, fy + q, cz - r), V(fx, fy + q, cz + r), V(fx, fy - q, cz + r), flash);
  }
  const g = k.finish()!;
  return { g, solid };
}

/** Triangles in the train's mesh (for the audit). */
export function trainTriangles(): number {
  const { g } = trainGeometry();
  const n = g.getAttribute('position').count / 3;
  g.dispose();
  return n;
}

export const train: ArtModule = (c) => {
  const { g, solid } = trainGeometry();
  const all = g.getAttribute('position').count;
  g.setDrawRange(0, solid * 3);
  // the geometry is centred on the train's middle; make the bounds cover it (the flash quads too)
  g.computeBoundingSphere();
  const mesh = new THREE.Mesh(g, c.mats.city);
  mesh.name = 'ny-el-train';
  const tall = c.preset.name === 'high' || c.preset.name === 'ultra';
  mesh.castShadow = c.shadows && tall;
  mesh.receiveShadow = c.shadows;
  mesh.frustumCulled = true;

  const steer = new TrainSteer(loopZ(0, DUE[c.route] ?? 78));
  mesh.position.set(TRAIN.x, 0, steer.z);

  // is any car inside the camera's frustum within 900 m?
  const frustum = new THREE.Frustum();
  const pv = new THREE.Matrix4();
  const sphere = new THREE.Sphere();
  const camPos = new THREE.Vector3();
  const seen = (zm: number) => {
    for (const off of TRAIN.cars) {
      sphere.center.set(TRAIN.x, TRAIN.sphereY, zm + off);
      sphere.radius = TRAIN.sphereR;
      if (sphere.center.distanceTo(camPos) > TRAIN.seenWithin + TRAIN.sphereR) continue;
      if (frustum.intersectsSphere(sphere)) return true;
    }
    return false;
  };

  let last = -1;
  let nextFlash = 3 + Math.random() * 5;
  let flashOff = 0;
  let clock = 0;
  return [extra(mesh, {
    update(time, _atm, camera) {
      let dt = last < 0 ? 0 : time - last;
      last = time;
      if (dt < 0 || dt > 0.5) { steer.reset(); dt = 0; }
      dt = Math.min(dt, 0.1);
      camera.updateMatrixWorld();
      camera.getWorldPosition(camPos);
      pv.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      frustum.setFromProjectionMatrix(pv);
      steer.step(dt, camPos.x, camPos.y, camPos.z, seen);
      mesh.position.z = steer.z;
      // the third-rail flash: 80 ms every 3-8 s while moving
      clock += dt;
      if (clock >= nextFlash && steer.v > 2) { flashOff = clock + 0.08; nextFlash = clock + 3 + Math.random() * 5; }
      g.setDrawRange(0, clock < flashOff ? all : solid * 3);
    },
    setShadows(on) { mesh.castShadow = on && tall; mesh.receiveShadow = on; },
    dispose() { g.dispose(); },
  })];
};
