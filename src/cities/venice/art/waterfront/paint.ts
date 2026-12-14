// A small triangle painter for the waterfront's hand-built geometry: quads and triangles collected
// per atlas cell (and tint), each wound to face a given direction, then handed to a Kit. uv is in
// metres, as every Venice cell expects.

import * as THREE from 'three';
import type { Kit } from '../core/kit';

export type P3 = [number, number, number];

class Tris {
  pos: number[] = [];
  uv: number[] = [];
}

const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export class Painter {
  private sets = new Map<string, { cell: string; col?: string; t: Tris }>();

  private set(cell: string, col?: string) {
    const k = `${cell}|${col ?? ''}`;
    let s = this.sets.get(k);
    if (!s) this.sets.set(k, (s = { cell, col, t: new Tris() }));
    return s.t;
  }

  /** A triangle facing `want` (its winding flipped if needed). */
  tri(cell: string, a: P3, b: P3, c: P3, ua: [number, number], ub: [number, number], uc: [number, number], want: P3, col?: string) {
    const n = cross(sub(b, a), sub(c, a));
    if (n[0] === 0 && n[1] === 0 && n[2] === 0) return;
    const t = this.set(cell, col);
    if (dot(n, want) >= 0) { t.pos.push(...a, ...b, ...c); t.uv.push(...ua, ...ub, ...uc); }
    else { t.pos.push(...a, ...c, ...b); t.uv.push(...ua, ...uc, ...ub); }
  }

  /** A quad a-b-c-d (in order round its edge) facing `want`. */
  quad(cell: string, a: P3, b: P3, c: P3, d: P3, ua: [number, number], ub: [number, number], uc: [number, number], ud: [number, number], want: P3, col?: string) {
    this.tri(cell, a, b, c, ua, ub, uc, want, col);
    this.tri(cell, a, c, d, ua, uc, ud, want, col);
  }

  /** A quad with uv from its own edges: u along a→b, v along a→d (metres). */
  face(cell: string, a: P3, b: P3, c: P3, d: P3, want: P3, col?: string, u0 = 0, v0 = 0) {
    const w = Math.hypot(...sub(b, a)), h = Math.hypot(...sub(d, a));
    this.quad(cell, a, b, c, d, [u0, v0], [u0 + w, v0], [u0 + w, v0 + h], [u0, v0 + h], want, col);
  }

  /** Hand every set to the kit. */
  into(kit: Kit) {
    for (const { cell, col, t } of this.sets.values()) {
      if (!t.pos.length) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(t.pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(t.uv, 2));
      kit.add(g, cell, col);
    }
    this.sets.clear();
    return kit;
  }
}
