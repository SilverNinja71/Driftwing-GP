// The cape site (CITY.md 7.4): the Temple of Helios on its platform (Sounion's plan at x 1.5, the
// long axis on the Icarus lip's line, the east front towards the lip) and the peribolos, a rubble
// wall 0.8-1.2 m high round the platform's rim with a 6 m gap on the road side. The five temple
// cypresses (rows.ts) stand inside it.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { QualityPreset } from '../../../render/quality';
import { PLATFORMS } from '../places';
import { roadTrack } from '../roadGrid';
import { CELL, type Baker } from './geo';
import type { SiteDef } from './site';
import { doricTemple, heliosSpec, setFlood } from './orders';
import { quadToward, hash2 } from './east';

const PLATFORM = PLATFORMS[1];
/** The Icarus lip the east front faces (CITY.md 7.4, LANDMARKS 2.2). */
export const ICARUS_LIP = { x: -1541, z: -333 };
/** The temple: platform centre, its yaw (rotation.y = atan2(-dirZ, dirX) towards the lip). */
export const TEMPLE = {
  x: PLATFORM.x, y: PLATFORM.y, z: PLATFORM.z,
  rot: Math.atan2(-(ICARUS_LIP.z - PLATFORM.z), ICARUS_LIP.x - PLATFORM.x),
};
/** The peribolos: the wall's centre radius, thickness, heights and the gap facing the road. */
export const PERIBOLOS = { r: 29.4, thick: 0.6, lo: 0.8, hi: 1.2, gap: 6 };

/** The bearing (atan2(dx, dz)) from the platform's centre to the nearest point of the Helios Run. */
export function roadBearing(): number {
  const t = roadTrack('greece-helios');
  let bi = 0, bd = Infinity;
  for (let i = 0; i < t.n; i++) { const d = Math.hypot(t.x[i] - TEMPLE.x, t.z[i] - TEMPLE.z); if (d < bd) { bd = d; bi = i; } }
  return Math.atan2(t.x[bi] - TEMPLE.x, t.z[bi] - TEMPLE.z);
}

const RUBBLE = '#a8987f', RUBBLE_TOP = '#b7a78c';

function peribolos(lod: 0 | 1, b: Baker) {
  const P = PERIBOLOS, segs = lod ? 28 : 40;
  const gapHalf = P.gap / 2 / P.r; // radians
  const road = roadBearing();
  const ri = P.r - P.thick / 2, ro = P.r + P.thick / 2, y0 = TEMPLE.y - 0.4;
  const o = { cell: CELL.RUBBLE, uvScale: 1.5 };
  const da = (2 * Math.PI - 2 * gapHalf) / segs;
  const pt = (r: number, a: number, y: number): [number, number, number] => [TEMPLE.x + r * Math.sin(a), y, TEMPLE.z + r * Math.cos(a)];
  const top = (k: number) => TEMPLE.y + P.lo + (P.hi - P.lo) * hash2(k, 17);
  for (let k = 0; k < segs; k++) {
    const a0 = road + gapHalf + k * da, a1 = a0 + da;
    const h0 = top(k), h1 = top(k + 1);
    const out: [number, number, number] = pt(P.r + 10, (a0 + a1) / 2, TEMPLE.y), inn: [number, number, number] = [TEMPLE.x, TEMPLE.y + 0.5, TEMPLE.z];
    quadToward(b, pt(ro, a0, y0), pt(ro, a1, y0), pt(ro, a1, h1), pt(ro, a0, h0), out, RUBBLE, o);
    quadToward(b, pt(ri, a0, h0), pt(ro, a0, h0), pt(ro, a1, h1), pt(ri, a1, h1), [pt(P.r, a0, 0)[0], h0 + 10, pt(P.r, a0, 0)[2]], RUBBLE_TOP, o);
    if (!lod) quadToward(b, pt(ri, a0, y0), pt(ri, a1, y0), pt(ri, a1, h1), pt(ri, a0, h0), inn, RUBBLE, o);
  }
  // the wall's two ends at the gap
  if (!lod) for (const [a, k] of [[road + gapHalf, 0], [road - gapHalf, segs]] as const) {
    const h = top(k);
    quadToward(b, pt(ri, a, y0), pt(ro, a, y0), pt(ro, a, h), pt(ri, a, h), pt(P.r, road, TEMPLE.y), RUBBLE, o);
  }
}

function build(lod: 0 | 1, b: Baker, _track: Track, _preset: QualityPreset) {
  const m = new THREE.Matrix4().makeRotationY(TEMPLE.rot).setPosition(TEMPLE.x, TEMPLE.y, TEMPLE.z);
  setFlood({ x: TEMPLE.x, z: TEMPLE.z, y0: TEMPLE.y, y1: TEMPLE.y + 13, strength: 0.6, inner: 9 });
  doricTemple(b, m, heliosSpec(), lod);
  setFlood(null);
  peribolos(lod, b);
}

export const CAPE_SITE: SiteDef = { id: 'cape', build };
export const CAPE_PARTS = { peribolos };
