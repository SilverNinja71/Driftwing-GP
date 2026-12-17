// The Victorian rowhouse at three levels of detail (CITY.md 8.1; LANDMARKS 4.1, ported from
// lm/houses.ts): L0 `victorian()` (about 124 triangles: no hidden bottoms), L1 `lean()` (about 33),
// L2 `rowStrip()` (about 5: a front, a gable or a flat roof, set 0.3 m behind the facade line).
// Local frame: the front face at z = 0 facing +z (the street), the back at z = -d, x across;
// y = 0 at the sidewalk in front of the house's middle. Windows are atlas cells (the glass mask in
// alpha; aLight.x lights them at night), never geometry. Every part is written into a Kit.

import type { Kit, V3 } from './kit';
import { at, hex } from './kit';
import { ATLAS_CELL } from './atlas';
import { FLOOR_H, gableH, type Lot } from '../lots';

export const TRIM = '#f7f4ee', ROOF = '#55514f', SHINGLE = '#c9b8a0', STEP = '#a39d94', GLASS = '#3b4352', DOOR = '#6b3b2e', PLINTH = '#9e978c', RECESS = '#3e3631';

const C = ATLAS_CELL;
const tints = new Map<string, [number, number, number]>();
const tint = (c: string) => { let t = tints.get(c); if (!t) tints.set(c, (t = hex(c))); return t; };
function paint(k: Kit, cell: number, colour: string, win = 0) {
  k.cell = cell; k.tint = tint(colour); k.light[0] = win; k.light[1] = 0; k.surf = 0;
}

/** A quad with explicit uv (corners counter-clockwise from outside: a-b along the bottom). */
function quv(k: Kit, a: V3, b: V3, c: V3, d: V3, u0: number, u1: number, v0: number, v1: number) {
  const i = k.vert(a[0], a[1], a[2], u0, v0), j = k.vert(b[0], b[1], b[2], u1, v0);
  const m = k.vert(c[0], c[1], c[2], u1, v1), n = k.vert(d[0], d[1], d[2], u0, v1);
  k.tri(i, j, m).tri(i, m, n);
}
/** A vertical wall from (ax, az) to (bx, bz) seen from outside (a on the left), y0..y1; u in
 *  metres / tu from a, v = (y - vBase) / tv. */
function wall(k: Kit, ax: number, az: number, bx: number, bz: number, y0: number, y1: number, tu: number, tv: number, vBase: number) {
  const L = Math.hypot(bx - ax, bz - az);
  quv(k, [ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], 0, L / tu, (y0 - vBase) / tv, (y1 - vBase) / tv);
}
/** A box without its back (-z) face or bottom unless asked: front, ends, top (and bottom). */
function trimBox(k: Kit, cx: number, cy: number, cz: number, sx: number, sy: number, sz: number, bottom: boolean, back = false) {
  const x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2;
  k.quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); // front
  k.quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); // +x
  k.quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]); // -x
  k.quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); // top
  if (bottom) k.quad([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  if (back) k.quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
}

/** The house's derived sizes. */
function dims(l: Lot) {
  const p = l.plinth, up = (l.floors - 1) * FLOOR_H, top = p + up;
  const yb = Math.min(0, l.ground - l.y) - 0.4; // the foundation's foot (local), under the lowest ground
  const bw = Math.min(3.4, l.w * 0.45), bx = l.side * (l.w / 2 - bw / 2 - 0.5);
  const ex = -l.side * (l.w / 2 - 1.1);
  return { p, up, top, yb, bw, bx, ex, gh: gableH(l.w) };
}

/** The walls every level shares: plinth front (garage storey), upper front (windows), back, sides;
 *  `hTop` is the walls' top (the eaves, or the flat front's parapet). */
function shell(k: Kit, l: Lot, hTop: number, frontTop: number) {
  const { p, yb } = dims(l), w = l.w, d = l.d, hw = w / 2;
  paint(k, C.door, PLINTH, 0.5);
  quv(k, [-hw, yb, 0], [hw, yb, 0], [hw, p, 0], [-hw, p, 0], 0, 1, yb / p, 1);
  paint(k, C.siding, l.body, 1);
  wall(k, -hw, 0, hw, 0, p, frontTop, 3.4, FLOOR_H, p);
  if (hTop > frontTop + 0.01) { paint(k, C.plain, l.body); wall(k, -hw, 0, hw, 0, frontTop, hTop, 4, 4, 0); }
  // the back: windows too (seen from the next street, the promenade and the hills above), lit at
  // night like the front; a flat front's parapet band above them is plain
  paint(k, C.siding, l.body, 1);
  wall(k, hw, -d, -hw, -d, yb, frontTop, 3.4, FLOOR_H, p);
  paint(k, C.plain, l.body);
  if (hTop > frontTop + 0.01) wall(k, hw, -d, -hw, -d, frontTop, hTop, 4, 4, 0);
  // the sides: an exposed one (a row's end, a corner, a gap) has the front's siding and windows,
  // lit at night; a party wall against its neighbour is plain shingle
  const open = l.open ?? [true, true];
  const side = (ax: number, az: number, bx: number, bz: number, o: boolean) => {
    if (!o) { paint(k, C.shingle, l.body); wall(k, ax, az, bx, bz, yb, hTop, 2, 2, 0); return; }
    paint(k, C.siding, l.body, 1);
    wall(k, ax, az, bx, bz, yb, frontTop, 3.4, FLOOR_H, p);
    if (hTop > frontTop + 0.01) { paint(k, C.plain, l.body); wall(k, ax, az, bx, bz, frontTop, hTop, 4, 4, 0); }
  };
  side(hw, 0, hw, -d, open[1]); // +x side
  side(-hw, -d, -hw, 0, open[0]); // -x side
}

/** The bay through the upper storeys: canted (three faces) or square, depth bd; its soffit, and
 *  its top unless a trim cap covers it. */
function bay(k: Kit, l: Lot, bd: number, ret: number, capped: boolean) {
  const { p, up, bw, bx } = dims(l);
  const y0 = p + 0.2, y1 = p + up;
  const a: [number, number][] = l.bay
    ? [[bx - bw / 2, 0], [bx - bw / 2 + ret, bd], [bx + bw / 2 - ret, bd], [bx + bw / 2, 0]]
    : [[bx - bw / 2, 0], [bx - bw / 2, bd], [bx + bw / 2, bd], [bx + bw / 2, 0]];
  paint(k, C.bayWindow, l.body, 1);
  for (let i = 0; i < 3; i++) wall(k, a[i][0], a[i][1], a[i + 1][0], a[i + 1][1], y0, y1, i === 1 ? 3.4 : 1.7, FLOOR_H, p);
  paint(k, C.plain, l.body);
  k.quad([a[0][0], y0, a[0][1]], [a[3][0], y0, a[3][1]], [a[2][0], y0, a[2][1]], [a[1][0], y0, a[1][1]]);
  if (!capped) k.quad([a[0][0], y1, a[0][1]], [a[1][0], y1, a[1][1]], [a[2][0], y1, a[2][1]], [a[3][0], y1, a[3][1]]);
  return a;
}

/** L0: the full house (about 124 triangles over the lot mix). */
export function victorian(k: Kit, l: Lot): void {
  const { p, up, top, bw, bx, ex, gh } = dims(l), w = l.w, d = l.d, hw = w / 2;
  const hTop = l.gabled ? top : top + 1.4;
  shell(k, l, hTop, top);
  if (!l.gabled) { paint(k, C.plain, ROOF); k.quad([-hw, hTop, 0], [hw, hTop, 0], [hw, hTop, -d], [-hw, hTop, -d]); }
  // the bay, its trim cap and the bracket under it
  const a = bay(k, l, 0.95, 0.6, true);
  paint(k, C.trim, TRIM);
  const c: [number, number][] = [[a[0][0] - 0.15, 0], [a[1][0] - 0.1, a[1][1] + 0.15], [a[2][0] + 0.1, a[2][1] + 0.15], [a[3][0] + 0.15, 0]];
  for (let i = 0; i < 3; i++) wall(k, c[i][0], c[i][1], c[i + 1][0], c[i + 1][1], top, top + 0.35, 2, 1, top);
  k.quad([c[0][0], top + 0.35, c[0][1]], [c[1][0], top + 0.35, c[1][1]], [c[2][0], top + 0.35, c[2][1]], [c[3][0], top + 0.35, c[3][1]]);
  k.poly([[bx - bw / 2 + 0.4, p + 0.2, 0.6], [bx, p - 0.5, 0], [bx + bw / 2 - 0.4, p + 0.2, 0.6]]); // the bracket under it
  // the crown
  if (l.gabled) {
    paint(k, C.shingle, SHINGLE, 0.6);
    quvTri(k, [-hw, top, 0.01], [hw, top, 0.01], [0, top + gh, 0.01], w / 2, gh / 2);
    paint(k, C.plain, l.body);
    k.poly([[hw, top, -d], [-hw, top, -d], [0, top + gh, -d]]);
    const o = 0.35, drop = (o * gh) / hw, t = 0.18;
    paint(k, C.plain, ROOF);
    for (const sx of [-1, 1]) {
      const r: V3 = [0, top + gh + t, 0.3], e: V3 = [sx * (hw + o), top - drop + t, 0.3];
      const rb: V3 = [0, top + gh + t, -d - 0.3], eb: V3 = [sx * (hw + o), top - drop + t, -d - 0.3];
      const lo = (v: V3): V3 => [v[0], v[1] - t, v[2]];
      if (sx < 0) {
        k.quad(e, r, rb, eb); k.quad(lo(r), lo(e), lo(eb), lo(rb)); k.quad(lo(e), lo(r), r, e);
        k.quad(lo(eb), lo(e), e, eb);
      } else {
        k.quad(r, e, eb, rb); k.quad(lo(e), lo(r), lo(rb), lo(eb)); k.quad(lo(r), lo(e), e, r);
        k.quad(lo(e), lo(eb), eb, e);
      }
    }
    paint(k, C.cornice, TRIM);
    trimBox(k, 0, top + 0.1, 0.2, w + 0.5, 0.45, 0.5, true);
    // the chimney on the ridge, toward the back
    paint(k, C.plain, PLINTH);
    trimBox(k, hw * 0.4, top + gh * 0.7 + 0.6, -d * 0.7, 0.7, 2.2, 0.9, false, true);
  } else {
    paint(k, C.cornice, TRIM);
    trimBox(k, 0, top + 1.0, 0.3, w + 0.6, 0.8, 0.9, true);
    for (const sx of [-1, 1]) trimBox(k, sx * (hw - 0.2), top + 0.35, 0.25, 0.25, 0.5, 0.5, true); // brackets
    paint(k, C.plain, PLINTH);
    trimBox(k, -hw * 0.5, hTop + 0.8, -d * 0.75, 0.7, 1.6, 0.9, false, true);
  }
  // the entry: door, hood, stairs
  paint(k, C.door, DOOR, 0.4);
  quv(k, [ex - 0.7, p, 0.03], [ex + 0.7, p, 0.03], [ex + 0.7, p + 2.6, 0.03], [ex - 0.7, p + 2.6, 0.03], 0, 1, 0, 1);
  paint(k, C.trim, TRIM);
  trimBox(k, ex, p + 2.95, 0.45, 2.0, 0.3, 0.9, true);
  paint(k, C.stoop, STEP);
  if (l.stairs === 'front') {
    const run = Math.max(1.2, p * 1.1), s0 = ex - 0.8, s1 = ex + 0.8;
    k.quad([s0, 0, run], [s1, 0, run], [s1, p, 0.02], [s0, p, 0.02]);
    k.poly([[s1, 0, run], [s1, 0, 0.02], [s1, p, 0.02]]);
    k.poly([[s0, 0, 0.02], [s0, 0, run], [s0, p, 0.02]]);
  } else {
    // recessed stairs (a house pushed back off a race street): they climb inside a dark opening
    // under the door, so the door never hangs over the sidewalk with no way up
    paint(k, C.plain, RECESS);
    quv(k, [ex - 0.7, 0, 0.03], [ex + 0.7, 0, 0.03], [ex + 0.7, p, 0.03], [ex - 0.7, p, 0.03], 0, 1, 0, 1);
    paint(k, C.stoop, STEP);
    trimBox(k, ex, p - 0.12, 0.5, 1.6, 0.25, 1.0, false);
  }
  // trim: corner boards, the plinth's cap, the belt course between the upper storeys, the sills
  paint(k, C.trim, TRIM);
  for (const sx of [-1, 1]) {
    const x0 = sx * (hw - 0.12) - 0.125, x1 = x0 + 0.25, z1 = 0.12;
    k.quad([x0, 0, z1], [x1, 0, z1], [x1, top, z1], [x0, top, z1]);
    k.quad([x1, 0, z1], [x1, 0, 0], [x1, top, 0], [x1, top, z1]);
    k.quad([x0, 0, 0], [x0, 0, z1], [x0, top, z1], [x0, top, 0]);
  }
  trimBox(k, 0, p, 0.1, w + 0.1, 0.25, 0.2, true);
  if (l.floors === 3) trimBox(k, 0, p + FLOOR_H, 0.05, w - 0.5, 0.2, 0.1, true);
  for (let f = 0; f < l.floors - 1; f++) {
    const y = p + f * FLOOR_H + 0.85, xa = l.side > 0 ? -hw + 0.3 : bx + bw / 2 + 0.1, xb = l.side > 0 ? bx - bw / 2 - 0.1 : hw - 0.3;
    k.quad([xa, y, 0.12], [xb, y, 0.12], [xb, y + 0.12, 0.12], [xa, y + 0.12, 0.12]);
    k.quad([xa, y + 0.12, 0.12], [xb, y + 0.12, 0.12], [xb, y + 0.12, 0], [xa, y + 0.12, 0]);
  }
}

/** A triangle with uv from its local x and y (the gable's field). */
function quvTri(k: Kit, a: V3, b: V3, c: V3, tu: number, tv: number) {
  const i = k.vert(a[0], a[1], a[2], 0, 0), j = k.vert(b[0], b[1], b[2], (b[0] - a[0]) / tu, 0);
  const m = k.vert(c[0], c[1], c[2], (c[0] - a[0]) / tu, (c[1] - a[1]) / tv);
  k.tri(i, j, m);
}

/** L1: the walls, the bay as a box, the gable as two triangles and two roof planes (or the flat
 *  front's cornice), the stairs as one ramp: about 33 triangles, no hidden faces. */
export function lean(k: Kit, l: Lot): void {
  const { p, top, ex, gh } = dims(l), w = l.w, d = l.d, hw = w / 2;
  const hTop = l.gabled ? top : top + 1.4;
  shell(k, l, hTop, top);
  bay(k, l, 0.8, 0.5, false);
  if (l.gabled) {
    paint(k, C.shingle, SHINGLE, 0.6);
    quvTri(k, [-hw, top, 0.01], [hw, top, 0.01], [0, top + gh, 0.01], w / 2, gh / 2);
    paint(k, C.plain, l.body);
    k.poly([[hw, top, -d], [-hw, top, -d], [0, top + gh, -d]]);
    paint(k, C.plain, ROOF);
    const o = 0.3, yl = top - 0.2;
    k.quad([-hw - o, yl, 0.3], [0, top + gh, 0.3], [0, top + gh, -d - 0.3], [-hw - o, yl, -d - 0.3]);
    k.quad([0, top + gh, 0.3], [hw + o, yl, 0.3], [hw + o, yl, -d - 0.3], [0, top + gh, -d - 0.3]);
    k.quad([0, top + gh - 0.02, 0.3], [-hw - o, yl - 0.02, 0.3], [-hw - o, yl - 0.02, -d - 0.3], [0, top + gh - 0.02, -d - 0.3]);
    k.quad([hw + o, yl - 0.02, 0.3], [0, top + gh - 0.02, 0.3], [0, top + gh - 0.02, -d - 0.3], [hw + o, yl - 0.02, -d - 0.3]);
  } else {
    paint(k, C.plain, ROOF);
    k.quad([-hw, hTop, 0], [hw, hTop, 0], [hw, hTop, -d], [-hw, hTop, -d]);
    paint(k, C.cornice, TRIM);
    trimBox(k, 0, top + 1.0, 0.25, w + 0.3, 0.6, 0.5, true);
  }
  paint(k, C.stoop, STEP);
  if (l.stairs === 'front') {
    const run = Math.max(1.2, p * 1.1);
    k.quad([ex - 0.8, 0, run], [ex + 0.8, 0, run], [ex + 0.8, p, 0.02], [ex - 0.8, p, 0.02]);
  }
}

/** L2: one house's piece of its block face's strip, 0.3 m behind the facade line: a front from
 *  2 m under the sidewalk to the eaves, then a gable and one roof plane (5 triangles), or up to the
 *  parapet and a flat roof (4). */
export function rowStrip(k: Kit, l: Lot): void {
  const { top } = dims(l), hw = l.w / 2, d = l.d, z = -0.3;
  const yb = Math.min(-2, l.ground - l.y - 0.4);
  const gh = gableH(l.w) * 0.8;
  if (l.gabled) {
    paint(k, C.siding, l.body, 1);
    quv(k, [-hw, yb, z], [hw, yb, z], [hw, top, z], [-hw, top, z], 0, l.w / 3.4, 0, (top - yb) / FLOOR_H);
    paint(k, C.plain, l.body);
    k.poly([[-hw, top, z], [hw, top, z], [0, top + gh, z]]);
    paint(k, C.plain, ROOF);
    k.quad([0, top + gh, z], [hw, top, z], [hw, top, -d], [0, top + gh, -d]);
  } else {
    const h = top + 1.4;
    paint(k, C.siding, l.body, 1);
    quv(k, [-hw, yb, z], [hw, yb, z], [hw, h, z], [-hw, h, z], 0, l.w / 3.4, 0, (h - yb) / FLOOR_H);
    paint(k, C.plain, ROOF);
    k.quad([-hw, h, z], [hw, h, z], [hw, h, -d], [-hw, h, -d]);
  }
}

/** Write a lot's house at a level (0, 1 or 2) into the kit, in world coordinates, tagged with its
 *  block and level. */
export function house(k: Kit, l: Lot, level: 0 | 1 | 2): void {
  k.block = l.block; k.level = level;
  k.transform(at(l.x, l.y, l.z, l.yaw));
  if (level === 0) victorian(k, l); else if (level === 1) lean(k, l); else rowStrip(k, l);
  k.transform(null);
}
