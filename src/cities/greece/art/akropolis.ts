// The Akropolis site (CITY.md 7.1): the Parthenon on its terrace, the Propylaia (27 m clear) with its
// picture hall and the Nike bastion, three fallen architrave blocks, the maiden temple (not on Low),
// the Rock's walls and the Parthenon's terrace walls. One Baker per detail level; the Rock's walls
// are the same at both. Everything is placed from the Akropolis Ring's own Track (shared through
// roadGrid), so the site stands in the same place on both routes.

import * as THREE from 'three';
import type { BandLike } from '../../../game/tvCams';
import { GREECE_LAND } from '../land';
import { PROPYLAIA, ROCK } from '../places';
import { roadTrack } from '../roadGrid';
import { CELL, type Baker } from './geo';
import {
  doricTemple, parthenonSpec, propylaia, pictureHall, nikeBastion, maidenTemple, box, mul, T, RY, RZ,
  marble, PAL, setFlood, withCell,
} from './orders';
import type { SiteDef } from './site';

const ground = (x: number, z: number) => GREECE_LAND.height(x, z);

/** The Parthenon's terrace centre (CITY.md 7.1) and the maiden temple's place. */
export const PARTHENON = { x: 62, y: 60, z: 76 };
export const MAIDEN = { x: -5, z: 8 };

/** The Propylaia's frame: local +x uphill along the circuit at s 672, +z the road's right (south),
 *  origin on the centre line at road level. */
export function propylaiaFrame(): THREE.Matrix4 {
  const t = roadTrack('greece-akropolis');
  const i = Math.round(PROPYLAIA.s / t.ds) % t.n;
  const fx = t.tx[i], fz = t.tz[i], l = Math.hypot(fx, fz);
  // RY(a) sends +x to (cos a, -sin a): a = atan2(-fz, fx) puts +x along the road, +z on its right
  return mul(T(t.x[i], PROPYLAIA.y, t.z[i]), RY(Math.atan2(-fz / l, fx / l)));
}

/** The Rock's wall segments: [x0, z0, x1, z1, top, height], along the summit's edge on its south,
 *  west and east sides, each kept 5 m outside both routes' corridors. Made once. */
let wallCache: [number, number, number, number, number, number][] | null = null;
export function rockWalls(): [number, number, number, number, number, number][] {
  if (wallCache) return wallCache;
  const c = Math.cos(ROCK.rot), s = Math.sin(ROCK.rot);
  // the edge: march out from the centre along each bearing until the ground falls 2.5 m below the top
  const edge: { x: number; z: number; v: number; u: number; top: number }[] = [];
  const N = 120;
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2;
    // a superellipse-ish ray in the rock's frame, so steps follow the long axis
    const du = Math.cos(a), dv = Math.sin(a);
    let last = ground(ROCK.x, ROCK.z), px = ROCK.x, pz = ROCK.z, top = last;
    for (let r = 0.3; r < 1.5; r += 0.004) {
      const lu = du * r * ROCK.a, lv = dv * r * ROCK.b;
      const x = ROCK.x + lu * c + lv * s, z = ROCK.z - lu * s + lv * c;
      const h = ground(x, z);
      if (h < top - 2.5) break;
      top = Math.max(top, h);
      last = h; px = x; pz = z;
    }
    edge.push({ x: px, z: pz, u: du, v: dv, top: last });
  }
  const corr = corridorGaps();
  const out: [number, number, number, number, number, number][] = [];
  for (let k = 0; k < N; k++) {
    const p = edge[k], q = edge[(k + 1) % N];
    // south (v > 0.2), west and east ends (|u| > 0.75); never the north edge the circuit runs along
    const mv = (p.v + q.v) / 2, mu = (p.u + q.u) / 2;
    if (!(mv > 0.2 || (Math.abs(mu) > 0.75 && mv > -0.35))) continue;
    const len = Math.hypot(q.x - p.x, q.z - p.z);
    if (len < 2 || len > 30) continue;
    // stay 5 m (plus the wall's 3 m thickness and the buttress) outside every corridor
    let ok = true;
    for (let f = 0; f <= 1; f += 0.25) if (corr(p.x + (q.x - p.x) * f, p.z + (q.z - p.z) * f) < 5 + 3.5) ok = false;
    if (!ok) continue;
    const top = Math.min(p.top, q.top) + 1.2;
    const height = 4 + 8 * Math.max(0, Math.min(1, mv));
    out.push([p.x, p.z, q.x, q.z, top, height]);
  }
  return (wallCache = out);
}

/** Metres beyond the nearer route's corridor (asphalt half width + shoulder), brute force. */
export function corridorGaps(): (x: number, z: number) => number {
  const ts = ['greece-helios', 'greece-akropolis'].map((id) => roadTrack(id));
  return (x, z) => {
    let best = Infinity;
    for (const t of ts) {
      const segs = t.closed ? t.n : t.n - 1;
      for (let a = 0; a < segs; a++) {
        const b = (a + 1) % t.n, ax = t.x[a], az = t.z[a], dx = t.x[b] - ax, dz = t.z[b] - az, l2 = dx * dx + dz * dz;
        // cheap reject: a segment's start more than 60 m off cannot be the nearest edge we care about
        if (Math.abs(x - ax) > 60 || Math.abs(z - az) > 60) continue;
        const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
        const g = Math.hypot(x - ax - dx * u, z - az - dz * u) - (t.halfW[a] * (1 - u) + t.halfW[b] * u + t.shoulder);
        if (g < best) best = g;
      }
    }
    return best;
  };
}

const WALL = '#bf9f6e';

function walls(b: Baker) {
  setFlood(null);
  withCell(CELL.ASHLAR, () => {
    const m = new THREE.Matrix4();
    let k = 0;
    for (const [x0, z0, x1, z1, top, h] of rockWalls()) {
      const len = Math.hypot(x1 - x0, z1 - z0) + 0.6, a = Math.atan2(-(z1 - z0), x1 - x0);
      // outward normal: away from the Rock's centre
      let nx = -(z1 - z0), nz = x1 - x0;
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2;
      if (nx * (mx - ROCK.x) + nz * (mz - ROCK.z) < 0) { nx = -nx; nz = -nz; }
      const nl = Math.hypot(nx, nz); nx /= nl; nz /= nl;
      m.copy(mul(T(mx - nx * 1.5, top - h, mz - nz * 1.5), RY(a)));
      box(b, len, h, 3, m, WALL);
      box(b, len + 0.2, 0.5, 3.3, mul(m.clone(), T(0, h, 0)), '#cdb084', false);
      if (k++ % 3 === 0) box(b, 2.2, h - 0.6, 1.6, mul(T(mx + nx * 0.6, top - h, mz + nz * 0.6), RY(a)), WALL);
    }
  }, 2.4);
}

/** The Parthenon's terrace walls: poros courses where the terrace stands above the ground, along its
 *  south and east sides (2-7 m). */
function terraceWalls(b: Baker) {
  const P = PARTHENON;
  const c = marble(PAL.poros, 61, 1.2, 0);
  withCell(CELL.ASHLAR, () => {
    // south side: z = P.z + 22, x from -38 to +38; east side: x = P.x + 41, z from -20 to +22
    for (let x = -36; x <= 36; x += 8) {
      const wx = P.x + x, wz = P.z + 22;
      const g = Math.min(ground(wx, wz + 3), ground(wx, wz + 1));
      const h = Math.min(7, Math.max(2, P.y + 0.4 - g + 0.8));
      box(b, 8.2, h, 1.6, T(wx, P.y + 0.4 - h, wz), c);
    }
    for (let z = -18; z <= 18; z += 9) {
      const wx = P.x + 41, wz = P.z + z;
      const g = Math.min(ground(wx + 3, wz), ground(wx + 1, wz));
      const h = Math.min(7, Math.max(2, P.y + 0.4 - g + 0.8));
      box(b, 1.6, h, 9.2, T(wx, P.y + 0.4 - h, wz), c);
    }
  }, 2.4);
}

/** Three architrave blocks fallen at the gate's foot, well outside the corridor. */
function fallenBlocks(b: Baker, m: THREE.Matrix4) {
  const c = marble(PAL.marble, 71, 1.1);
  for (const [x, z, yaw, tilt] of [[-7, 19.5, 0.3, 0.12], [-4.5, 25.5, -0.5, -0.18], [-6.5, -26, 0.15, 0.1]] as const) {
    const w = mul(m.clone(), T(x, 0, z));
    const e = new THREE.Vector3().setFromMatrixPosition(w);
    const y = ground(e.x, e.z) - 0.35 - PROPYLAIA.y;
    box(b, 5.5, 1.25, 1.8, mul(m.clone(), T(x, y, z), RY(yaw), RZ(tilt)), c);
  }
}

function build(lod: 0 | 1, b: Baker, low: boolean) {
  const P = PARTHENON;
  // the Parthenon: lights in a ring, the cella dark
  setFlood({ x: P.x, z: P.z, y0: P.y, y1: P.y + 16, strength: 1, hx: 24, inner: 11 });
  doricTemple(b, T(P.x, P.y, P.z), parthenonSpec(), lod);
  setFlood(null);
  terraceWalls(b);
  // the Propylaia, its picture hall (north) and the Nike bastion (south)
  const m = propylaiaFrame();
  const o = new THREE.Vector3().setFromMatrixPosition(m);
  setFlood({ x: o.x, z: o.z, y0: PROPYLAIA.y, y1: PROPYLAIA.y + 13, strength: 0.65 });
  propylaia(b, m, PROPYLAIA.clear, PROPYLAIA.step, lod);
  pictureHall(b, m, -1, PROPYLAIA.clear, lod);
  nikeBastion(b, mul(m.clone(), T(-22, -2.2, 21.5)), lod);
  setFlood(null);
  fallenBlocks(b, m);
  // the maiden temple, its porches north towards the Sacred Way (dropped on Low)
  if (!low) {
    const y = ground(MAIDEN.x, MAIDEN.z);
    setFlood({ x: MAIDEN.x, z: MAIDEN.z, y0: y, y1: y + 9, strength: 0.7, inner: 5 });
    maidenTemple(b, T(MAIDEN.x, y, MAIDEN.z), lod);
    setFlood(null);
  }
  walls(b);
}

/** The TV cameras' blockers: the Parthenon as three circles along its length, the gate's halves. */
function bands(): BandLike[] {
  const P = PARTHENON, out: BandLike[] = [];
  for (const dx of [-24, 0, 24]) out.push({ x: P.x + dx, z: P.z, r: 17, y0: P.y - 1, y1: P.y + 19 });
  const m = propylaiaFrame(), v = new THREE.Vector3();
  for (const side of [-1, 1]) {
    v.set(9, 0, side * 21).applyMatrix4(m);
    out.push({ x: v.x, z: v.z, r: 10, y0: PROPYLAIA.y - 1.5, y1: PROPYLAIA.y + 15 });
  }
  return out;
}

export const AKROPOLIS_SITE: SiteDef = {
  id: 'akropolis',
  build(lod, b, _track, preset) { build(lod, b, preset.name === 'low'); },
  get bands() { return bands(); },
};
