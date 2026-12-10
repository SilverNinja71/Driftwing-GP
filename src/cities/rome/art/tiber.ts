// The Tiber's water (CITY.md 4.3): one Water at y 0 over the river's outline, a strip along TIBER at
// +/-TIBER_HALF with the pool round the island merged in. One draw, no shadow, every preset.
// The outline is a single polygon (round outer bends, mitred inner ones, the pool's arc spliced into
// the bank it widens), triangulated once, so no piece of water lies over another.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { Water } from '../../../render/water';
import { POOL, TIBER, TIBER_HALF } from '../terrain';

/** the mesh's reach past the water's edge (m): inRiver stops short of it, the check allows 1 */
const GROW = 0.5;
export const TIBER_LOOK = { colour: '#4f6e52', ripple: 0.12, roughness: 0.12 };

/** One bank of the strip, upstream to downstream, `side` +1 left of the flow, -1 right: mitred at
 *  inner bends, rounded (every 6 degrees) at outer ones, so it stays half + GROW from the line. */
function bank(side: number, half: number): [number, number][] {
  const out: [number, number][] = [], n = TIBER.length;
  const nrm = (i: number): [number, number] => { // left normal of segment i (from point i to i + 1)
    const dx = TIBER[i + 1][0] - TIBER[i][0], dz = TIBER[i + 1][1] - TIBER[i][1], l = Math.hypot(dx, dz);
    return [(-dz / l) * side, (dx / l) * side];
  };
  for (let i = 0; i < n; i++) {
    const [px, pz] = TIBER[i];
    if (i === 0 || i === n - 1) { const m = nrm(i === 0 ? 0 : n - 2); out.push([px + m[0] * half, pz + m[1] * half]); continue; }
    const a = nrm(i - 1), b = nrm(i);
    const cross = (TIBER[i][0] - TIBER[i - 1][0]) * (TIBER[i + 1][1] - TIBER[i][1]) - (TIBER[i][1] - TIBER[i - 1][1]) * (TIBER[i + 1][0] - TIBER[i][0]);
    // this bank is outside the bend when it turns away from it
    const outer = cross * side < 0;
    if (!outer) {
      const bx = a[0] + b[0], bz = a[1] + b[1], cos = (a[0] * b[0] + a[1] * b[1] + 1) / 2, k = half / Math.sqrt(Math.max(cos, 1e-6)) / Math.hypot(bx, bz);
      out.push([px + bx * k, pz + bz * k]);
    } else {
      const a0 = Math.atan2(a[1], a[0]);
      let d = Math.atan2(b[1], b[0]) - a0;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      const steps = Math.max(1, Math.ceil(Math.abs(d) / (Math.PI / 30)));
      for (let s = 0; s <= steps; s++) { const t = a0 + (d * s) / steps; out.push([px + Math.cos(t) * half, pz + Math.sin(t) * half]); }
    }
  }
  return out;
}

const poolR = (x: number, z: number, grow: number) => {
  const dx = x - POOL.x, dz = z - POOL.z, c = Math.cos(POOL.rot), s = Math.sin(POOL.rot);
  return Math.hypot((dx * c + dz * s) / (POOL.rx + grow), (-dx * s + dz * c) / (POOL.rz + grow));
};
const poolAt = (t: number, grow: number): [number, number] => {
  const u = Math.cos(t) * (POOL.rx + grow), v = Math.sin(t) * (POOL.rz + grow), c = Math.cos(POOL.rot), s = Math.sin(POOL.rot);
  return [POOL.x + u * c - v * s, POOL.z + u * s + v * c];
};
const poolAngle = (x: number, z: number, grow: number) => {
  const dx = x - POOL.x, dz = z - POOL.z, c = Math.cos(POOL.rot), s = Math.sin(POOL.rot);
  return Math.atan2((-dx * s + dz * c) / (POOL.rz + grow), (dx * c + dz * s) / (POOL.rx + grow));
};

/** Where a bank's segment a-b crosses the pool's edge (a inside or outside, b the other). */
function crossing(a: [number, number], b: [number, number], grow: number): [number, number] {
  let lo = 0, hi = 1;
  const inA = poolR(a[0], a[1], grow) < 1;
  for (let k = 0; k < 40; k++) {
    const m = (lo + hi) / 2, x = a[0] + (b[0] - a[0]) * m, z = a[1] + (b[1] - a[1]) * m;
    if ((poolR(x, z, grow) < 1) === inA) lo = m; else hi = m;
  }
  const m = (lo + hi) / 2;
  return [a[0] + (b[0] - a[0]) * m, a[1] + (b[1] - a[1]) * m];
}

/** The river's outline (counter-clockwise or not: the triangulator takes either), in plan. */
export function tiberOutline(grow = GROW): [number, number][] {
  const half = TIBER_HALF + grow;
  const ring = [...bank(1, half), ...bank(-1, half).reverse()];
  // splice the pool's arc in where the ring runs inside it (one run, on the western bank)
  const n = ring.length, inside = ring.map(([x, z]) => poolR(x, z, grow) < 1);
  let first = -1;
  for (let i = 0; i < n; i++) if (inside[i] && !inside[(i - 1 + n) % n]) { first = i; break; }
  if (first < 0) return ring;
  let last = first;
  while (inside[(last + 1) % n]) last = (last + 1) % n;
  const enter = crossing(ring[(first - 1 + n) % n], ring[first], grow), leave = crossing(ring[last], ring[(last + 1) % n], grow);
  // the arc from enter to leave that runs outside the strip: test the way round through its middle
  const t0 = poolAngle(enter[0], enter[1], grow), t1 = poolAngle(leave[0], leave[1], grow);
  let d = t1 - t0;
  while (d <= 0) d += 2 * Math.PI;
  const mid = poolAt(t0 + d / 2, grow);
  const strip = (x: number, z: number) => {
    let best = Infinity;
    for (let i = 1; i < TIBER.length; i++) {
      const ax = TIBER[i - 1][0], az = TIBER[i - 1][1], dx = TIBER[i][0] - ax, dz = TIBER[i][1] - az, l2 = dx * dx + dz * dz;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t));
    }
    return best;
  };
  if (strip(mid[0], mid[1]) < half) d -= 2 * Math.PI; // the other way round
  const steps = Math.ceil(Math.abs(d) / (Math.PI / 60));
  const arc: [number, number][] = [enter];
  for (let s = 1; s < steps; s++) arc.push(poolAt(t0 + (d * s) / steps, grow));
  arc.push(leave);
  const out: [number, number][] = [];
  // walk the ring from just after `last` round to just before `first`, then the arc
  for (let k = (last + 1) % n; k !== first; k = (k + 1) % n) out.push(ring[k]);
  // out ends just before `first`, i.e. at the point before entering: then the arc from enter to leave
  out.push(...arc);
  return out;
}

/** The water's geometry at y 0, in world space. */
export function tiberGeometry(): THREE.BufferGeometry {
  const ring = tiberOutline().map(([x, z]) => new THREE.Vector2(x, z));
  const tris = THREE.ShapeUtils.triangulateShape(ring, []);
  const pos = new Float32Array(ring.length * 3);
  ring.forEach((p, i) => pos.set([p.x, 0, p.y], i * 3));
  const idx: number[] = [];
  for (const [a, b, c] of tris) {
    // face up (+y): in plan (x, z) an upward face winds clockwise
    const cr = (ring[b].x - ring[a].x) * (ring[c].y - ring[a].y) - (ring[b].y - ring[a].y) * (ring[c].x - ring[a].x);
    if (cr > 0) idx.push(a, c, b); else idx.push(a, b, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
}

export function extras(_track: Track, _ctx: ExtrasContext): CityExtra[] {
  const water = new Water({ colour: TIBER_LOOK.colour, ripple: TIBER_LOOK.ripple }, tiberGeometry());
  water.material.roughness = TIBER_LOOK.roughness;
  water.mesh.castShadow = false;
  water.mesh.name = 'tiber';
  return [{ object: water.mesh, dispose: () => water.dispose() }];
}
