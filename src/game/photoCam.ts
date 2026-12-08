// The photo-mode camera. It swings around a point near the car (drag), turns where it stands
// (right-drag), moves with the keys or a stick, and zooms with the wheel. It never goes under
// the ground, into the car, or so far from the car that the shadows and detail run out.

import * as THREE from 'three';
import { clamp } from '../core/math';
import { isStandIn } from '../car/carMerge';

/** how far from the car the point the camera looks at may wander (m) */
export const PHOTO_REACH = 40;
export const MIN_DIST = 1;
export const MAX_DIST = 40;
const PITCH_LIMIT = 1.48;
const GROUND_CLEARANCE = 0.25;
const CAR_MARGIN = 0.18;

const tmp = new THREE.Vector3();

export class PhotoCamera {
  /** the point the camera looks at */
  target = new THREE.Vector3();
  /** around the target: yaw 0 puts the camera on +z; pitch > 0 puts it above */
  yaw = 0;
  pitch = 0.2;
  dist = 8;
  /** tilt around the view direction, radians */
  roll = 0;
  fov = 45;
  readonly position = new THREE.Vector3();
  private home = { target: new THREE.Vector3(), yaw: 0, pitch: 0.2, dist: 8, fov: 45 };
  private dir = new THREE.Vector3();

  /** Start where the game camera is, looking where it looks, at about the car's distance. */
  begin(cam: THREE.PerspectiveCamera, car: THREE.Vector3) {
    cam.updateMatrixWorld();
    const fwd = cam.getWorldDirection(this.dir);
    const d = clamp(cam.position.distanceTo(car), 2.5, 25);
    this.target.copy(cam.position).addScaledVector(fwd, d);
    this.dist = d;
    this.yaw = Math.atan2(-fwd.x, -fwd.z);
    this.pitch = clamp(Math.asin(clamp(-fwd.y, -1, 1)), -PITCH_LIMIT, PITCH_LIMIT);
    this.roll = 0;
    this.fov = cam.fov;
    const h = this.home;
    h.target.copy(this.target);
    h.yaw = this.yaw;
    h.pitch = this.pitch;
    h.dist = this.dist;
    h.fov = this.fov;
  }

  /** Back to where photo mode started. */
  reset() {
    const h = this.home;
    this.target.copy(h.target);
    this.yaw = h.yaw;
    this.pitch = h.pitch;
    this.dist = h.dist;
    this.fov = h.fov;
    this.roll = 0;
  }

  /** Unit vector from the target to the camera. */
  offset(out: THREE.Vector3, yaw = this.yaw, pitch = this.pitch) {
    const cp = Math.cos(pitch);
    return out.set(Math.sin(yaw) * cp, Math.sin(pitch), Math.cos(yaw) * cp);
  }

  /** Drag: swing around the target (radians; right and down are positive). */
  orbit(dx: number, dy: number) {
    this.yaw -= dx;
    this.pitch = clamp(this.pitch + dy, -PITCH_LIMIT, PITCH_LIMIT);
  }

  /** Right-drag: turn the camera where it stands. */
  look(dx: number, dy: number) {
    const pos = tmp.copy(this.target).addScaledVector(this.offset(this.dir), this.dist);
    this.yaw -= dx;
    this.pitch = clamp(this.pitch + dy, -PITCH_LIMIT, PITCH_LIMIT);
    this.target.copy(pos).addScaledVector(this.offset(this.dir), -this.dist);
  }

  /** Keys or a stick: move along the view (flat), sideways and up, in metres. */
  move(forward: number, right: number, up: number) {
    const s = Math.sin(this.yaw), c = Math.cos(this.yaw);
    this.target.x += -s * forward + c * right;
    this.target.z += -c * forward - s * right;
    this.target.y += up;
  }

  /** Wheel: closer (factor < 1) or further away. */
  zoom(factor: number) {
    this.dist = clamp(this.dist * factor, MIN_DIST, MAX_DIST);
  }

  /**
   * Put the camera in place. The target stays within reach of the car and above the ground;
   * the camera stays outside the car (its box in its own frame) and above the ground.
   */
  apply(cam: THREE.PerspectiveCamera, car: THREE.Vector3, ground: (x: number, z: number) => number, carBox?: CarBox) {
    const t = this.target;
    const r = t.distanceTo(car);
    if (r > PHOTO_REACH) t.sub(car).multiplyScalar(PHOTO_REACH / r).add(car);
    t.y = Math.max(t.y, ground(t.x, t.z) + 0.1);
    const p = this.position.copy(t).addScaledVector(this.offset(this.dir), this.dist);
    if (carBox) pushOutOfBox(p, carBox, CAR_MARGIN);
    p.y = Math.max(p.y, ground(p.x, p.z) + GROUND_CLEARANCE);
    cam.position.copy(p);
    cam.up.set(0, 1, 0);
    if (p.distanceToSquared(t) > 1e-6) cam.lookAt(t);
    if (this.roll) cam.rotateZ(this.roll);
    if (cam.fov !== this.fov) {
      cam.fov = this.fov;
      cam.updateProjectionMatrix();
    }
    cam.updateMatrixWorld();
  }

  /** Distance from the camera to a point (for focusing on the car). */
  distanceTo(p: THREE.Vector3) {
    return this.position.distanceTo(p);
  }
}

/** A car's box in its own frame, with the matrices to go there and back. */
export interface CarBox {
  box: THREE.Box3;
  toLocal: THREE.Matrix4;
  toWorld: THREE.Matrix4;
}

/** The box around every visible mesh of an object, in the object's own frame. A car's merged
 *  draws don't count: the parts they draw for are still there, set aside on a layer of their own,
 *  and measure the car as they are now. */
export function localBox(root: THREE.Object3D): CarBox {
  root.updateMatrixWorld(true);
  const toWorld = root.matrixWorld.clone();
  const toLocal = toWorld.clone().invert();
  const box = new THREE.Box3();
  const b = new THREE.Box3();
  const m = new THREE.Matrix4();
  root.traverseVisible((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry || isStandIn(mesh)) return;
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox();
    b.copy(mesh.geometry.boundingBox!).applyMatrix4(m.multiplyMatrices(toLocal, mesh.matrixWorld));
    box.union(b);
  });
  return { box, toLocal, toWorld };
}

/** Move a point out of the box (plus a margin) by the shortest way that isn't down. */
export function pushOutOfBox(p: THREE.Vector3, c: CarBox, margin: number) {
  const l = tmp.copy(p).applyMatrix4(c.toLocal);
  const { min, max } = c.box;
  const x0 = min.x - margin, x1 = max.x + margin;
  const y0 = min.y - margin, y1 = max.y + margin;
  const z0 = min.z - margin, z1 = max.z + margin;
  if (l.x <= x0 || l.x >= x1 || l.y <= y0 || l.y >= y1 || l.z <= z0 || l.z >= z1) return false;
  const pen = [l.x - x0, x1 - l.x, y1 - l.y, l.z - z0, z1 - l.z];
  let k = 0;
  for (let i = 1; i < pen.length; i++) if (pen[i] < pen[k]) k = i;
  if (k === 0) l.x = x0;
  else if (k === 1) l.x = x1;
  else if (k === 2) l.y = y1;
  else if (k === 3) l.z = z0;
  else l.z = z1;
  p.copy(l).applyMatrix4(c.toWorld);
  return true;
}

/** Photo frames: the part of the screen a saved photo keeps. */
export const FRAMES = [
  ['full', 'Screen', 0],
  ['wide', '16:9', 16 / 9],
  ['cinema', 'Cinema', 2.39],
  ['square', 'Square', 1],
  ['portrait', '4:5', 4 / 5],
] as const;
export type FrameId = (typeof FRAMES)[number][0];

/** The rectangle of a w×h image that a frame keeps, centred. */
export function cropRect(w: number, h: number, frame: FrameId) {
  const aspect = FRAMES.find((f) => f[0] === frame)?.[2] ?? 0;
  if (!aspect) return { x: 0, y: 0, w, h };
  if (w / h > aspect) {
    const cw = Math.round(h * aspect);
    return { x: Math.round((w - cw) / 2), y: 0, w: cw, h };
  }
  const ch = Math.round(w / aspect);
  return { x: 0, y: Math.round((h - ch) / 2), w, h: ch };
}

/** How big to render a photo: at least 1920 px wide, at most 3840 and what the GPU allows. */
export function photoPixelRatio(cssWidth: number, devicePixelRatio: number, maxSize: number) {
  const want = clamp(Math.max(1920, cssWidth * devicePixelRatio), 1, Math.min(3840, maxSize));
  return want / Math.max(1, cssWidth);
}

/** driftwing-gp_gull-point_2026-12-04_17-36-05.png */
export function photoFileName(route: string, when: Date) {
  const p = (n: number) => String(n).padStart(2, '0');
  const slug = route.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'photo';
  const date = `${when.getFullYear()}-${p(when.getMonth() + 1)}-${p(when.getDate())}`;
  const time = `${p(when.getHours())}-${p(when.getMinutes())}-${p(when.getSeconds())}`;
  return `driftwing-gp_${slug}_${date}_${time}.png`;
}
