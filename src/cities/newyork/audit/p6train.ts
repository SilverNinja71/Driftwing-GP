// P6's train check (CITY.md 10.4): drive a fake camera along the Manhattan approach (over the
// Granite Bridge, into the capsule, over the El) at 30, 60 and 90 m/s, and once braking from 60 to
// 35 m/s halfway, and steer the train with the real steering. The middle of the train must be within
// 8 m of z 0 when the camera crosses x -640, and while any car is inside the camera's frustum it
// never moves more than its own speed x dt + 0.1 m in a frame. Empty = fine.

import * as THREE from 'three';
import { TrainSteer, TRAIN, loopZ, trainTriangles } from '../art/train';

export interface TrainRun { name: string; missAt640: number; worstJumpInView: number; jumpsInView: number; seenFrames: number }

/** One run: camera from x `from` westwards at `speed` (m/s), braking to `brakeTo` from x `brakeAt`. */
export function trainRun(name: string, speed: number, opts: { brakeAt?: number; brakeTo?: number; from?: number; startZ?: number; dt?: number } = {}): TrainRun {
  const dt = opts.dt ?? 1 / 60;
  const cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.5, 4000);
  const frustum = new THREE.Frustum();
  const pv = new THREE.Matrix4();
  const sphere = new THREE.Sphere();
  const steer = new TrainSteer(opts.startZ ?? loopZ(0, 80));
  const seen = (zm: number) => {
    for (const off of TRAIN.cars) {
      sphere.center.set(TRAIN.x, TRAIN.sphereY, zm + off);
      sphere.radius = TRAIN.sphereR;
      if (sphere.center.distanceTo(cam.position) > TRAIN.seenWithin + TRAIN.sphereR) continue;
      if (frustum.intersectsSphere(sphere)) return true;
    }
    return false;
  };
  let x = opts.from ?? 900, v = speed;
  let missAt640 = NaN, worst = 0, jumps = 0, seenFrames = 0;
  for (let f = 0; f < 60 * 120 && x > -760; f++) {
    if (opts.brakeAt !== undefined && x <= opts.brakeAt && v > (opts.brakeTo ?? v)) v = Math.max(opts.brakeTo ?? v, v - 12 * dt);
    const px = x;
    x -= v * dt;
    // the chase camera: about 4 m over the road; the bridge deck about 27-30 m, the lip 21.8, the glide 24.7
    const y = x > -300 ? 31 : x > -520 ? 26 : 28;
    cam.position.set(x, y, 0);
    cam.lookAt(x - 100, y - 3, 0);
    cam.updateMatrixWorld();
    pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    frustum.setFromProjectionMatrix(pv);
    const z0 = steer.z, v0 = steer.v;
    const before = seen(z0);
    steer.step(dt, x, y, 0, seen);
    const moved = Math.abs(steer.z - z0);
    if (before || seen(steer.z)) {
      seenFrames++;
      const over = moved - Math.max(v0, steer.v) * dt;
      if (over > worst) worst = over;
      if (over > 0.1) jumps++;
    }
    if (px > -640 && x <= -640) missAt640 = steer.z;
  }
  return { name, missAt640, worstJumpInView: worst, jumpsInView: jumps, seenFrames };
}

export function trainRuns(): TrainRun[] {
  const out: TrainRun[] = [];
  for (const s of [30, 60, 90]) {
    out.push(trainRun(`${s} m/s`, s));
    // the train starts anywhere on its loop
    for (const z of [-1600, -900, -300, -60, 0, 200, 900]) out.push(trainRun(`${s} m/s, train at ${z}`, s, { startZ: z }));
  }
  out.push(trainRun('60 braking to 35', 60, { brakeAt: -430, brakeTo: 35 }));
  for (const z of [-900, -300, 0, 400]) out.push(trainRun(`60 braking to 35, train at ${z}`, 60, { brakeAt: -430, brakeTo: 35, startZ: z }));
  // the camera already on the bridge, the train in view
  out.push(trainRun('60 m/s from x 100, train in view at -300', 60, { from: 100, startZ: -300 }));
  out.push(trainRun('90 m/s from x 400, train in view at -250', 90, { from: 400, startZ: -250 }));
  out.push(trainRun('60 m/s at 30 fps', 60, { dt: 1 / 30 }));
  return out;
}

export function audit(): string[] {
  const out: string[] = [];
  for (const r of trainRuns()) {
    if (!(Math.abs(r.missAt640) <= 8)) out.push(`train ${r.name}: middle at z ${r.missAt640.toFixed(1)} as the camera crosses x -640 (want within 8 m of 0)`);
    if (r.jumpsInView > 0) out.push(`train ${r.name}: ${r.jumpsInView} frames in view moved more than speed x dt + 0.1 m (worst +${r.worstJumpInView.toFixed(2)} m)`);
  }
  const tris = trainTriangles();
  if (tris > 1500) out.push(`train ${tris} triangles (want <= 1,500)`);
  return out;
}
