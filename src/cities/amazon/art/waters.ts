// The plateau river's surface (P7, CITY.md 4.4): the engine draws no `waters`, so the river that
// feeds the falls is a ribbon of the engine's own Water along PLATEAU_RIVER at 47.5 m, 19 m each
// side of its line. It stops 2 m short of the falls' lip, where the curtain's lip takes over, and
// its last 12 m are white water (a vertex tint, so the ribbon stays one draw).

import * as THREE from 'three';
import { Water } from '../../../render/water';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { AMZ, FALLS, PLATEAU_RIVER } from '../places';

export const RIBBON = {
  level: AMZ.plateauWater,
  half: 19,
  /** it stops this short of the lip */
  short: 2,
  /** white water over the last metres */
  white: 12,
  /** metres between cross-sections */
  step: 4,
  colour: '#7a5a36',
  foam: '#e8dcc4',
  ripple: 0.25,
};

/** Arc length along a polyline to the point nearest (x, z). */
export function alongPolyline(pts: readonly (readonly [number, number])[], x: number, z: number) {
  let best = Infinity, at = 0, run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az;
    const L = Math.hypot(dx, dz);
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (L * L)));
    const d = Math.hypot(x - ax - dx * t, z - az - dz * t);
    if (d < best) { best = d; at = run + t * L; }
    run += L;
  }
  return at;
}

/** The point at arc length `s` along a polyline. */
export function pointAlong(pts: readonly (readonly [number, number])[], s: number, out: [number, number] = [0, 0]) {
  let run = 0;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], dx = pts[i][0] - ax, dz = pts[i][1] - az;
    const L = Math.hypot(dx, dz);
    if (s <= run + L || i === pts.length - 1) {
      const t = Math.max(0, Math.min(1, (s - run) / L));
      out[0] = ax + dx * t;
      out[1] = az + dz * t;
      return out;
    }
    run += L;
  }
  return out;
}

/** Where the ribbon ends: 2 m short of the lip's middle, measured along the river. */
export const ribbonEnd = () => alongPolyline(PLATEAU_RIVER.pts, (FALLS.x0 + FALLS.x1) / 2, FALLS.z) - RIBBON.short;

/** The ribbon in the xz plane at y 0 (the mesh is lifted to the river's level): cross-sections every
 *  4 m, their direction smoothed over ±10 m so the bends don't pinch; vertex colours brown, then white. */
export function ribbonGeometry() {
  const pts = PLATEAU_RIVER.pts;
  const end = ribbonEnd();
  const n = Math.ceil(end / RIBBON.step);
  const pos = new Float32Array((n + 1) * 2 * 3);
  const col = new Float32Array((n + 1) * 2 * 3);
  const uv = new Float32Array((n + 1) * 2 * 2);
  const brown = new THREE.Color(RIBBON.colour), white = new THREE.Color(RIBBON.foam), c = new THREE.Color();
  const a: [number, number] = [0, 0], b: [number, number] = [0, 0], p: [number, number] = [0, 0];
  for (let k = 0; k <= n; k++) {
    const s = Math.min(end, k * RIBBON.step);
    pointAlong(pts, s, p);
    pointAlong(pts, Math.max(0, s - 10), a);
    pointAlong(pts, Math.min(end, s + 10), b);
    let tx = b[0] - a[0], tz = b[1] - a[1];
    const L = Math.hypot(tx, tz) || 1;
    tx /= L; tz /= L;
    // the right of the flow
    const rx = -tz, rz = tx;
    const wf = THREE.MathUtils.smoothstep(s, end - RIBBON.white, end - RIBBON.white + 4);
    c.copy(brown).lerp(white, wf);
    for (let side = 0; side < 2; side++) {
      const lat = side ? RIBBON.half : -RIBBON.half;
      const v = k * 2 + side;
      pos.set([p[0] + rx * lat, 0, p[1] + rz * lat], v * 3);
      col.set([c.r, c.g, c.b], v * 3);
      uv.set([side, s / 38], v * 2);
    }
  }
  const idx: number[] = [];
  for (let k = 0; k < n; k++) {
    const v = k * 2;
    idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** The plateau river's ribbon: one draw. */
export function waters(_track: Track, _ctx: ExtrasContext): CityExtra[] {
  const geo = ribbonGeometry();
  // the material is white and the vertex colours carry the river's brown and the white water
  const water = new Water({ colour: '#ffffff', ripple: RIBBON.ripple }, geo);
  water.material.vertexColors = true;
  water.mesh.position.y = RIBBON.level;
  water.mesh.name = 'amz-plateau-river';
  return [{ object: water.mesh, dispose: () => water.dispose() }];
}
