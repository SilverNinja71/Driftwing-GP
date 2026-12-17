// The skyline (CITY.md 7.1, LANDMARKS 5.9 and 5.10): downtown's 39 generic towers on the grid's
// east end (x 760-1,150, z -300 to 300), and the Twin Summits mast, a square lattice in red and
// white bands with three blinking aircraft lamps. No pyramid, no obelisk, no lit crown, no signs:
// flat roofs and set-backs only. Lit windows come from the facade cells' window mask (aLight.x).

import type { Track } from '../../../world/track';
import type { QualityPreset } from '../../../render/quality';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { bayHeight } from '../region';
import { LM } from '../places';
import { Kit, type V3 } from './kit';
import { ATLAS_CELL } from './atlas';
import { district, type DistrictDef } from './district';
import { glowFor } from './glow';

/** The aircraft-lamp red and its blink: 1 s on, 1 s off. */
export const AIR_RED = '#ff3020';
export const AIR_BLINK = (phase: number) => ({ period: 2, on: 1, phase });

/** Seeded random 0..1 (the prototype's, so the towers stand where LANDMARKS measured them). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TONES = ['#b9b6ae', '#a9b1b8', '#c7bba7', '#8f9aa3', '#d2c9b8', '#9fa7a6', '#b3a58f'];
const FACADES = [ATLAS_CELL.facadeA, ATLAS_CELL.facadeB, ATLAS_CELL.facadeC, ATLAS_CELL.facadeD];
const ROOF = '#7d8288';

/** One downtown site as generated (world metres). */
export interface Tower { x: number; z: number; y: number; w: number; d: number; h: number; tower: boolean; tone: string; cell: number; split: number }

/** Downtown's sites: four per block (block centres x 840-1,080 by 120, z -245 to 195 by 110),
 *  62 % towers (40-180 m, tallest at (960, 20)), the rest 4-10 storey blocks. */
export function downtownSites(): Tower[] {
  const R = rng(77);
  const out: Tower[] = [];
  for (let bx = 840; bx <= 1080; bx += 120) for (let bz = -245; bz <= 195; bz += 110) for (const [ox, oz] of [[-26, -24], [26, -24], [-26, 24], [26, 24]]) {
    const x = bx + ox, z = bz + oz;
    if (z < -300 || z > 300) continue;
    const r = R();
    const y = bayHeight(x, z) - 1;
    const cx = x + (R() - 0.5) * 6, cz = z + (R() - 0.5) * 6;
    const ti = Math.floor(R() * TONES.length);
    const centre = 1 - Math.min(1, Math.hypot((x - 960) / 200, (z - 20) / 260));
    if (r < 0.62) {
      const h = Math.min(180, 40 + centre * 115 + R() * 30);
      const w = 20 + R() * 12, d = 18 + R() * 12;
      const split = h * (0.55 + R() * 0.2);
      out.push({ x: cx, z: cz, y, w, d, h, tower: true, tone: TONES[ti], cell: FACADES[ti % 4], split });
    } else {
      const h = 14 + R() * 24;
      out.push({ x: cx, z: cz, y, w: 44, d: 40, h, tower: false, tone: TONES[ti], cell: FACADES[(ti + 1) % 4], split: h });
    }
  }
  return out;
}

/** A block of building: four lit walls on a facade cell and a dark flat roof (no base). */
function block(k: Kit, cx: number, y0: number, cz: number, w: number, h: number, d: number, cell: number, tone: string, roofTone = ROOF) {
  const hw = w / 2, hd = d / 2, y1 = y0 + h;
  const p = (x: number, y: number, z: number): V3 => [cx + x, y, cz + z];
  k.paint(cell, tone, [1, 0]);
  k.quad(p(-hw, y0, hd), p(hw, y0, hd), p(hw, y1, hd), p(-hw, y1, hd));
  k.quad(p(hw, y0, -hd), p(-hw, y0, -hd), p(-hw, y1, -hd), p(hw, y1, -hd));
  k.quad(p(hw, y0, hd), p(hw, y0, -hd), p(hw, y1, -hd), p(hw, y1, hd));
  k.quad(p(-hw, y0, -hd), p(-hw, y0, hd), p(-hw, y1, hd), p(-hw, y1, -hd));
  k.paint(ATLAS_CELL.concrete, roofTone);
  k.quad(p(-hw, y1, hd), p(hw, y1, hd), p(hw, y1, -hd), p(-hw, y1, -hd));
}

/** A plain box with its base at y0 (every face, no lights). */
function plain(k: Kit, cell: number, tone: string, cx: number, y0: number, cz: number, w: number, h: number, d: number) {
  k.paint(cell, tone);
  k.box(cx, y0 + h / 2, cz, w, h, d, 0, false);
}

/** Four walls of a box (no top or base): ledges and bands. */
function ring(k: Kit, cell: number, tone: string, cx: number, y0: number, cz: number, w: number, h: number, d: number) {
  const hw = w / 2, hd = d / 2, y1 = y0 + h;
  const p = (x: number, y: number, z: number): V3 => [cx + x, y, cz + z];
  k.paint(cell, tone);
  k.quad(p(-hw, y0, hd), p(hw, y0, hd), p(hw, y1, hd), p(-hw, y1, hd));
  k.quad(p(hw, y0, -hd), p(-hw, y0, -hd), p(-hw, y1, -hd), p(hw, y1, -hd));
  k.quad(p(hw, y0, hd), p(hw, y0, -hd), p(hw, y1, -hd), p(hw, y1, hd));
  k.quad(p(-hw, y0, -hd), p(-hw, y0, hd), p(-hw, y1, hd), p(-hw, y1, -hd));
}

/** Downtown at a level of detail: towers with their set-back ledge; L0 adds the plant rooms. */
export function downtownKit(lod: 0 | 1): { k: Kit; towers: number; roofs: V3[] } {
  const k = new Kit();
  const roofs: V3[] = [];
  let towers = 0;
  for (const t of downtownSites()) {
    if (!t.tower) { block(k, t.x, t.y, t.z, t.w, t.h, t.d, t.cell, t.tone); continue; }
    towers++;
    block(k, t.x, t.y, t.z, t.w, t.split, t.d, t.cell, t.tone);
    block(k, t.x, t.y + t.split, t.z, t.w * 0.78, t.h - t.split, t.d * 0.78, t.cell, t.tone);
    // the set-back's ledge, a pale band where the shaft steps in
    ring(k, ATLAS_CELL.stone, '#d6d0c4', t.x, t.y + t.split - 0.9, t.z, t.w + 0.4, 0.9, t.d + 0.4);
    let top = t.y + t.h;
    if (t.h > 110) { block(k, t.x, top, t.z, t.w * 0.5, 8, t.d * 0.5, t.cell, t.tone); top += 8; }
    if (lod === 0) plain(k, ATLAS_CELL.concrete, ROOF, t.x + t.w * 0.1, top, t.z, t.w * 0.3, 4, t.d * 0.3);
    roofs.push([t.x + t.w * 0.1, top + 4, t.z]);
  }
  return { k, towers, roofs };
}

/** The roofs that carry red aircraft lamps: the five tallest towers' plant rooms. */
export function downtownLamps(): V3[] {
  const { roofs } = downtownKit(0);
  return roofs.slice().sort((a, b) => b[1] - a[1]).slice(0, 5).map(([x, y, z]) => [x, y + 0.6, z] as V3);
}

export const MAST = { x: LM.mast.x, y: LM.mast.y, z: LM.mast.z, h: 110, top: LM.mast.y + LM.mast.h, lamps: [296, 332, 369] };
const MAST_RED = '#d0352a', MAST_WHITE = '#efece4';

/** The Twin Summits mast: square lattice legs tapering from 8 m to 2 m across over 110 m in eleven
 *  alternating red and white bands, lattice faces on the cut material, grey platforms at 40 and
 *  80 m, a tip to y 371.7 and three lamp housings. Same at both levels. */
export function mastKit(): Kit {
  const k = new Kit();
  const { x: X, y: Y, z: Z, h: H } = MAST;
  const half = (h: number) => 4 - (3 * h) / H;
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (let b = 0; b < 11; b++) {
    const h0 = b * 10, h1 = h0 + 10, col = b % 2 ? MAST_WHITE : MAST_RED;
    const a0 = half(h0), a1 = half(h1);
    k.paint(ATLAS_CELL.plain, col);
    for (const [sx, sz] of corners) k.beam([X + sx * a0, Y + h0, Z + sz * a0], [X + sx * a1, Y + h1, Z + sz * a1], 0.5, 0.5);
    k.paint(ATLAS_CELL.bracing, col);
    for (let c = 0; c < 4; c++) {
      const [ax, az] = corners[c], [bx, bz] = corners[(c + 1) % 4];
      k.quad([X + ax * a0, Y + h0, Z + az * a0], [X + bx * a0, Y + h0, Z + bz * a0], [X + bx * a1, Y + h1, Z + bz * a1], [X + ax * a1, Y + h1, Z + az * a1]);
    }
  }
  k.paint(ATLAS_CELL.plain, '#9a9a9a');
  for (const h of [40, 80]) k.box(X, Y + h, Z, 2 * half(h) + 2, 0.8, 2 * half(h) + 2);
  k.paint(ATLAS_CELL.plain, MAST_RED);
  k.beam([X, Y + H, Z], [X, MAST.top, Z], 0.4, 0.4);
  k.paint(ATLAS_CELL.plain, '#3a3030');
  for (const y of MAST.lamps) k.box(X, y - 0.6, Z, 1.0, 0.8, 1.0, 0, false);
  return k;
}

const FAR = 6000;

/** The skyline: downtown (switching to L1 at 0.45 D1) and the mast (one level, seen from both
 *  routes), with their aircraft lamps in the glow batch. */
export function skylineDefs(track: Track): DistrictDef[] {
  const d0 = downtownKit(0).k.build(), d1 = downtownKit(1).k.build();
  const mast = mastKit().build();
  const s = d0.boundingSphere!;
  const downtown: DistrictDef = {
    name: 'skyline',
    centre: [s.center.x, s.center.y, s.center.z], radius: s.radius,
    lods: [{ solid: d0 }, { solid: d1 }],
    near: (p: QualityPreset) => [0.45 * p.sceneryDistance, FAR],
    shadows: 'never',
  };
  const ms = mast.boundingSphere!;
  const mastD: DistrictDef = {
    name: 'skyline-mast',
    centre: [ms.center.x, ms.center.y, ms.center.z], radius: ms.radius,
    lods: [{ cut: mast }],
    near: () => [FAR],
    shadows: 'never',
  };
  const glow = glowFor(track);
  MAST.lamps.forEach((y, i) => glow.halo(MAST.x, y, MAST.z, 6, AIR_RED, AIR_BLINK(i * 0.33)));
  downtownLamps().forEach(([x, y, z], i) => glow.halo(x, y, z, 5, AIR_RED, AIR_BLINK(0.5 + i * 0.27)));
  return [downtown, mastD];
}

/** The skyline's districts (landmarkExtras builds them from skylineDefs). */
export function skylineExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  return skylineDefs(track).map((d) => district(d, ctx));
}
