// The ghost of your best run: recorded by the race at 20 Hz, stored compactly in
// localStorage, and replayed as a see-through car that never collides.

import * as THREE from 'three';
import type { CarVisual } from '../car/carModel';
import type { GhostFrame } from './race';
import { lerp, wrapAngle } from '../core/math';

const STRIDE = 9; // t x y z heading pitch roll steer wing

export interface GhostData {
  v: 1;
  ms: number; // finishing time of the run
  car: string; // car id
  paint: string;
  splits: number[];
  f: number[]; // flat frames
}

export function packGhost(frames: GhostFrame[], ms: number, car: string, paint: string, splits: number[]): string {
  const f: number[] = [];
  const r2 = (v: number) => Math.round(v * 100) / 100;
  const r3 = (v: number) => Math.round(v * 1000) / 1000;
  for (const g of frames) f.push(r2(g.t), r2(g.x), r2(g.y), r2(g.z), r3(g.h), r3(g.p), r3(g.r), r3(g.s), r2(g.w));
  const data: GhostData = { v: 1, ms: Math.round(ms), car, paint, splits: splits.map(Math.round), f };
  return JSON.stringify(data);
}

export function unpackGhost(json: string | null): GhostData | null {
  if (!json) return null;
  try {
    const d = JSON.parse(json) as GhostData;
    if (d.v !== 1 || !Array.isArray(d.f) || d.f.length < STRIDE * 2 || d.f.length % STRIDE) return null;
    return d;
  } catch {
    return null;
  }
}

export class GhostCar {
  readonly vis: CarVisual;
  private data: GhostData;
  private n: number;
  private k = 0;
  private materials: THREE.Material[] = [];

  constructor(vis: CarVisual, data: GhostData) {
    this.vis = vis;
    this.data = data;
    this.n = data.f.length / STRIDE;
    vis.root.rotation.order = 'YXZ';
    vis.contact.visible = false;
    vis.root.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = false;
      m.receiveShadow = false;
      const src = m.material as THREE.Material | THREE.Material[];
      const make = (mat: THREE.Material) => {
        const c = mat.clone();
        c.transparent = true;
        c.opacity = 0.32;
        c.depthWrite = false;
        this.materials.push(c);
        return c;
      };
      m.material = Array.isArray(src) ? src.map(make) : make(src);
      m.renderOrder = 2;
    });
    vis.setLights(0.6, false);
  }

  get finishMs() {
    return this.data.ms;
  }

  /** Place the ghost at race time t (seconds). Hidden before the start and after its finish. */
  update(t: number) {
    const f = this.data.f, n = this.n;
    const root = this.vis.root;
    if (t <= 0 || t > f[(n - 1) * STRIDE] + 1.5) {
      root.visible = t <= 0 && t > -10; // waits on the grid during the countdown
      if (t <= 0) this.place(0, 0, 0);
      return;
    }
    root.visible = true;
    // frames are evenly spaced, so a local search from the last index is cheap
    let k = Math.min(this.k, n - 2);
    while (k < n - 2 && f[(k + 1) * STRIDE] < t) k++;
    while (k > 0 && f[k * STRIDE] > t) k--;
    this.k = k;
    const t0 = f[k * STRIDE], t1 = f[(k + 1) * STRIDE];
    const a = t1 > t0 ? Math.min(1, Math.max(0, (t - t0) / (t1 - t0))) : 0;
    this.place(k, k + 1, a);
  }

  private place(i: number, j: number, a: number) {
    const f = this.data.f;
    const A = i * STRIDE, B = j * STRIDE;
    const root = this.vis.root;
    root.position.set(lerp(f[A + 1], f[B + 1], a), lerp(f[A + 2], f[B + 2], a), lerp(f[A + 3], f[B + 3], a));
    const h = f[A + 4] + wrapAngle(f[B + 4] - f[A + 4]) * a;
    root.rotation.set(-lerp(f[A + 5], f[B + 5], a), h, lerp(f[A + 6], f[B + 6], a));
    const steer = lerp(f[A + 7], f[B + 7], a);
    for (const w of this.vis.wheels) if (w.front) w.pivot.rotation.y = -steer;
    this.vis.setDeploy(lerp(f[A + 8], f[B + 8], a));
  }

  dispose() {
    this.vis.root.removeFromParent();
    for (const m of this.materials) m.dispose();
    this.vis.dispose();
  }
}
