// Parked cars on the grid's other streets (CITY.md 8.4, Tier 1b): generic two-box stand-ins 4.3 x
// 1.8 x 1.5 m (24 triangles), in six muted colours, one per ~25 m of kerb by hash; at 90 degrees to
// the kerb on streets steeper than 12 %, else parallel. Never on a race road (every corner keeps
// both routes' corridor + 4 m), never within 60 m of a crest, off the parks, water, landmarks,
// check entries and lamp posts. No makes, badges or plates. Drawn by the fabric (art/fabric.ts: no
// draw of their own): in the city's batch per 100 m cell, shown within D0 of the camera on Medium
// and 0.45 D1 above; in the merged meshes in their L0 tiles, while the tile is within D0. None on Low.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { Kit, hex, type V3 } from './kit';
import { ATLAS_CELL } from './atlas';
import { TINT_MARK } from './tinted';
import { D0 } from './district';
import { corridors, bothRoutes } from './corridor';
import { GRID, GRID_BOX, bayHeight } from '../region';
import { isCity, hitsKeepOut, keepOutChecks } from '../lots';
import { noScatter } from '../places';
import { lampPosts } from '../lamps';

export const CAR = { length: 4.3, width: 1.8, height: 1.5, spacing: 25, steep: 0.12, crest: 60 };
export const CAR_COLOURS = ['#6f7a80', '#8c8478', '#3f4a52', '#a8a29a', '#5d6b5a', '#7a5a50'];
/** centre's distance from the street line: parallel, and nose to the kerb */
export const CAR_LAT = { parallel: 5.2, across: 4.1 };

export interface ParkedCar {
  x: number; z: number;
  /** the car's local +z (its length) heads (sin yaw, cos yaw) */
  yaw: number;
  /** at 90 degrees to the kerb */
  across: boolean;
  colour: number;
}

function hash(a: number, b: number, c: number): number {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2246822519);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** A car's footprint corners (x, z). */
export function carFootprint(c: Pick<ParkedCar, 'x' | 'z' | 'yaw'>, grow = 0): [number, number][] {
  const s = Math.sin(c.yaw), co = Math.cos(c.yaw), hw = CAR.width / 2 + grow, hl = CAR.length / 2 + grow;
  return [[-hw, -hl], [hw, -hl], [hw, hl], [-hw, hl]].map(([a, b]) => [c.x + a * co + b * s, c.z - a * s + b * co]);
}

let placed: ParkedCar[] | null = null;

/** Every parked car of the city (the same for both routes). */
export function parkedCars(given?: Track): ParkedCar[] {
  if (placed) return placed;
  const C = corridors(given);
  const checks = keepOutChecks();
  const posts = bothRoutes(given).flatMap((t) => lampPosts(t));
  const out: ParkedCar[] = [];
  const half = GRID.plateau / 2 + 4; // keep off the crossings' terraces and their corners
  const tryCar = (c: ParkedCar) => {
    const foot = carFootprint(c);
    for (const [x, z] of [...foot, [c.x, c.z]]) {
      if (!isCity(x, z) || noScatter(x, z)) return;
      if (C.margin(x, z) < 0) return;
    }
    if (C.crestDistance(c.x, c.z) < CAR.crest) return;
    // not on a bank or a bluff: the ground under it within 1.2 m
    const hs = foot.map(([x, z]) => bayHeight(x, z));
    if (Math.max(...hs) - Math.min(...hs) > 1.2) return;
    if (hitsKeepOut(foot, checks)) return;
    for (const p of posts) if (Math.hypot(p.x - c.x, p.z - c.z) < 3.5) return;
    out.push(c);
  };
  // the streets: dir 0 runs along z (x = const), dir 1 along x (z = const)
  for (const dir of [0, 1] as const) {
    const [l0, l1, step, origin] = dir === 0 ? [GRID_BOX.x0, GRID_BOX.x1, GRID.dx, GRID.x0] : [GRID_BOX.z0, GRID_BOX.z1, GRID.dz, GRID.z0];
    const [a0, a1, seg, aOrigin] = dir === 0 ? [GRID_BOX.z0, GRID_BOX.z1, GRID.dz, GRID.z0] : [GRID_BOX.x0, GRID_BOX.x1, GRID.dx, GRID.x0];
    for (let li = Math.ceil((l0 - origin) / step); origin + li * step <= l1; li++) {
      const line = origin + li * step;
      for (let si = Math.floor((a0 - aOrigin) / seg); aOrigin + si * seg < a1; si++) {
        const na = aOrigin + si * seg, nb = na + seg;
        const P = (along: number): [number, number] => (dir === 0 ? [line, along] : [along, line]);
        const ha = bayHeight(...P(na)), hb = bayHeight(...P(nb));
        const grade = Math.abs(hb - ha) / (seg - GRID.plateau);
        const across = grade > CAR.steep;
        const usable = seg - 2 * half;
        const n = Math.max(1, Math.round(usable / CAR.spacing));
        const slot = usable / n;
        for (const side of [-1, 1] as const) {
          for (let k = 0; k < n; k++) {
            const h = hash(li * 31 + dir, si, k * 2 + (side > 0 ? 1 : 0));
            if (h < 0.12) continue; // a free space now and then
            const along = na + half + slot * (k + 0.5) + (hash(li, si * 7 + dir, k + 91 * side) - 0.5) * (slot - 5);
            const lat = side * (across ? CAR_LAT.across : CAR_LAT.parallel);
            const [x, z] = P(along);
            const cx = dir === 0 ? x + lat : x, cz = dir === 0 ? z : z + lat;
            // along the street: yaw 0 heads +z, PI/2 heads +x; across: square to it
            const alongYaw = dir === 0 ? 0 : Math.PI / 2;
            const flip = hash(si, li, k + 5 * side) < 0.5 ? 0 : Math.PI;
            const yaw = (across ? alongYaw + Math.PI / 2 : alongYaw) + flip;
            tryCar({ x: cx, z: cz, yaw, across, colour: Math.floor(hash(k, li + 3, si + 11 * side) * CAR_COLOURS.length) % CAR_COLOURS.length });
          }
        }
      }
    }
  }
  return (placed = out);
}

/** The car's shape (local: x across, y up from the ground, z along; 24 triangles): a dark skirt
 *  either side, the lower body and the cabin (glass sides, a roof in the body colour). */
export function carShape(): THREE.BufferGeometry {
  const k = new Kit();
  carParts(k, TINT_MARK);
  return k.build();
}

/** The car's parts into k (in k's transform), the body and roof painted `tint`. */
export function carParts(k: Kit, tint: string): void {
  const hw = CAR.width / 2, hl = CAR.length / 2;
  // the skirts (wheels and sills): one dark quad a side
  k.paint(ATLAS_CELL.plain, '#24272a');
  k.quad([hw + 0.01, 0.05, hl - 0.35], [hw + 0.01, 0.05, -hl + 0.35], [hw + 0.01, 0.55, -hl + 0.35], [hw + 0.01, 0.55, hl - 0.35]);
  k.quad([-hw - 0.01, 0.05, -hl + 0.35], [-hw - 0.01, 0.05, hl - 0.35], [-hw - 0.01, 0.55, hl - 0.35], [-hw - 0.01, 0.55, -hl + 0.35]);
  // the lower body, tinted per car
  k.paint(ATLAS_CELL.plain, tint);
  k.box(0, 0.65, 0, CAR.width, 0.7, CAR.length, 0, false);
  // the cabin: a frustum, set back from the bonnet
  const y0 = 1.0, y1 = CAR.height, zb = -1.35, zf = 0.95, tb = -1.15, tf = 0.35, bw = hw - 0.08, tw = hw - 0.22;
  const B: V3[] = [[-bw, y0, zb], [bw, y0, zb], [bw, y0, zf], [-bw, y0, zf]];
  const T: V3[] = [[-tw, y1, tb], [tw, y1, tb], [tw, y1, tf], [-tw, y1, tf]];
  k.paint(ATLAS_CELL.plain, '#2e3540', [0, 0], 1);
  k.quad(B[3], B[2], T[2], T[3]); // windscreen (+z)
  k.quad(B[1], B[0], T[0], T[1]); // rear window
  k.quad(B[2], B[1], T[1], T[2]); // right
  k.quad(B[0], B[3], T[3], T[0]); // left
  k.paint(ATLAS_CELL.plain, tint);
  k.quad(T[3], T[2], T[1], T[0]); // roof
}

/** Draw the cars into k, each on the track's ground in its own colour (merged, for the fabric's
 *  L0 tiles: art/fabric.ts). */
export function drawCars(k: Kit, t: Track, cars: ParkedCar[]): void {
  const { matrices } = carInstances(t, cars);
  cars.forEach((c, i) => {
    k.transform(_m2.fromArray(matrices, i * 16));
    carParts(k, CAR_COLOURS[c.colour]);
  });
  k.transform(null);
}
const _m2 = new THREE.Matrix4();

const _m = new THREE.Matrix4(), _x = new THREE.Vector3(), _y = new THREE.Vector3(), _z = new THREE.Vector3();

/** Each car's instance matrix on the track's ground (16 floats each; the car sits on the plane
 *  through its four sides' ground) and its sRGB tint (3 floats each). */
export function carInstances(t: Track, cars: ParkedCar[]): { matrices: Float32Array; tints: Float32Array } {
  const matrices = new Float32Array(cars.length * 16), tints = new Float32Array(cars.length * 3);
  cars.forEach((c, i) => {
    const fx = Math.sin(c.yaw), fz = Math.cos(c.yaw), rx = fz, rz = -fx;
    const g = (a: number, b: number) => t.terrainHeight(c.x + rx * a + fx * b, c.z + rz * a + fz * b);
    const hf = g(0, 1.9), hb = g(0, -1.9), hr = g(0.75, 0), hl = g(-0.75, 0);
    _z.set(fx * 3.8, hf - hb, fz * 3.8).normalize();
    _x.set(rx * 1.5, hr - hl, rz * 1.5).normalize();
    _y.crossVectors(_z, _x).normalize();
    _x.crossVectors(_y, _z).normalize();
    _m.makeBasis(_x, _y, _z).setPosition(c.x, (hf + hb + hr + hl) / 4 - 0.06, c.z);
    _m.toArray(matrices, i * 16);
    // the shader takes the tint in sRGB (as the Kit's vertex colours)
    tints.set(hex(CAR_COLOURS[c.colour]), i * 3);
  });
  return { matrices, tints };
}

/** Whether a preset draws the parked cars: not on Low. */
export function drawsCars(p: ExtrasContext['preset']): boolean {
  return p.name !== 'low';
}

/** How far from the camera cars are drawn in the city's batch (m): none on Low, D0 on Medium,
 *  0.45 D1 above (in the merged meshes' fallback, within the fabric's D0 of their tile). */
export function carReach(p: ExtrasContext['preset']): number {
  if (p.name === 'low') return 0;
  if (p.name === 'medium') return D0.medium;
  return Math.max(D0[p.name], 0.45 * p.sceneryDistance);
}

/** The cells (m) the batch's cars are grouped in, each shown while within carReach. */
export const CAR_CELL = 100;

/** The parked cars are drawn in the fabric's L0 tiles (art/fabric.ts, CITY.md 12.5): nothing here. */
export function parkedExtras(_track: Track, _ctx: ExtrasContext): CityExtra[] {
  return [];
}
