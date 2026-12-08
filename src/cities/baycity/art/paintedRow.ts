// Painted Row (CITY.md section 8.6, LANDMARKS section 4.2): seven hero Victorians on Ridge Street's
// north side, x -20 to 57 (11 m each), facade line z -93.7 (bays, porches and cornices end at
// -92.4), 18.3 m deep, a 2.0 m plinth, three storeys, gable tips 13.2 m over the sidewalk; our own
// colourways, two flat fronts, and a corner turret on the east house. Its own district: L0 about
// 2,008 triangles within 0.9 D1, L1 about 300 beyond. Porch lamps glow at night.

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { Kit, at, type V3 } from './kit';
import { ATLAS_CELL } from './atlas';
import { district, type DistrictDef } from './district';
import { glowFor } from './glow';

export const ROW_FACADE_Z = -93.7;
export const ROW_DEPTH = 18.3;
export const ROW_W = 11;
export const ROW_PLINTH = 2.0;
const FH = 3.5;
const UP = 2 * FH; // the two storeys over the raised ground storey
const GABLE = 4.2;
export const TRIM = '#f7f4ee', ROOF = '#55514f', SHINGLE = '#c9b8a0', STEP = '#a39d94', DOOR = '#6b3b2e', PLINTH = '#9e978c';

/** West to east: body, accent, crown (LANDMARKS section 4.2's table). */
export const ROW = [
  { body: '#b9a9d6', accent: '#6a4a7a', crown: 'gable' },
  { body: '#a8d8c0', accent: '#3f6f55', crown: 'gable' },
  { body: '#f0dc8c', accent: '#b8862e', crown: 'flat' },
  { body: '#e8a9a9', accent: '#8a3a48', crown: 'gable' },
  { body: '#a9c8e8', accent: '#3a5378', crown: 'gable' },
  { body: '#f2e6c8', accent: '#3f7f7f', crown: 'flat' },
  { body: '#b5c4a0', accent: '#5b6e3e', crown: 'gable' },
] as const;

/** The turret on the east house's east corner. */
export const TURRET = { x: 57.2, z: -95.1, r: 2.0, h: 11.5, coneR: 2.5, coneH: 5.2 };

export interface RowHouse { x: number; y: number; body: string; accent: string; crown: 'gable' | 'flat'; bay: 'canted' | 'square'; side: 1 | -1 }

/** The seven houses: centre x, the ground at the front's middle (y), and their parts' choices. */
export function rowHouses(ground: (x: number, z: number) => number): RowHouse[] {
  return ROW.map((r, i) => {
    const x = -20 + ROW_W * i + ROW_W / 2;
    return { x, y: ground(x, ROW_FACADE_Z + 0.5), body: r.body, accent: r.accent, crown: r.crown, bay: i % 3 === 2 ? 'square' : 'canted', side: i % 2 ? -1 : 1 };
  });
}

/** One hero house at L0, local frame: the front at z 0 facing +z, x across, y 0 at the sidewalk. */
export function heroHouse(k: Kit, h: RowHouse): void {
  const w = ROW_W, d = ROW_DEPTH, p = ROW_PLINTH, top = p + UP;
  // the raised ground storey (stepping down into the slope) and the two storeys over it
  k.paint(ATLAS_CELL.stone, PLINTH);
  k.box(0, (p - 1.6) / 2, -d / 2, w, p + 1.6, d, 0, false);
  k.paint(ATLAS_CELL.siding, h.body, [1, 0]);
  k.box(0, p + UP / 2, -d / 2, w, UP, d, 0, false);
  // the bay, through the upper storeys on one side of the front
  const bw = Math.min(3.4, w * 0.45), bx = h.side * (w / 2 - bw / 2 - 0.5), bd = 0.95;
  k.paint(ATLAS_CELL.bayWindow, h.body, [1, 0]);
  if (h.bay === 'canted') {
    k.extrude([[bx - bw / 2, 0], [bx + bw / 2, 0], [bx + bw / 2 - 0.6, bd], [bx - bw / 2 + 0.6, bd]], p + 0.2, top - 0.2);
    k.paint(ATLAS_CELL.trim, TRIM);
    k.extrude([[bx - bw / 2 - 0.15, -0.05], [bx + bw / 2 + 0.15, -0.05], [bx + bw / 2 - 0.5, bd + 0.15], [bx - bw / 2 + 0.5, bd + 0.15]], top - 0.2, top + 0.15);
  } else {
    k.box(bx, p + 0.2 + (UP - 0.4) / 2, bd / 2, bw, UP - 0.4, bd, 0, false);
    k.paint(ATLAS_CELL.trim, TRIM);
    k.box(bx, top - 0.02, bd / 2, bw + 0.3, 0.35, bd + 0.15, 0, false);
  }
  // the crown
  if (h.crown === 'gable') {
    const gh = GABLE;
    k.paint(ATLAS_CELL.shingle, SHINGLE);
    gableEnd(k, w, gh, top, -0.15, 0.3);
    k.paint(ATLAS_CELL.siding, h.body);
    gableEnd(k, w, gh, top, -d + 0.15, 0.3);
    // two roof boards falling from the ridge to 0.35 m eaves
    const o = 0.35;
    k.paint(ATLAS_CELL.slateRoof, ROOF);
    for (const sx of [-1, 1]) {
      const a: V3 = [0, top + gh + 0.12, 0.3], b: V3 = [sx * (w / 2 + o), top - 0.18, 0.3];
      const c: V3 = [sx * (w / 2 + o), top - 0.18, -d - 0.3], e: V3 = [0, top + gh + 0.12, -d - 0.3];
      if (sx > 0) { k.quad(a, b, c, e); k.quad(e, c, b, a); } else { k.quad(b, a, e, c); k.quad(c, e, a, b); }
    }
    k.paint(ATLAS_CELL.cornice, TRIM);
    k.box(0, top + 0.1, 0.2, w + 0.5, 0.45, 0.5, 0, false);
  } else {
    k.paint(ATLAS_CELL.siding, h.body, [1, 0]);
    k.box(0, top + 0.7, -d / 2, w, 1.4, d, 0, false); // the false front and the flat roof behind it
    k.paint(ATLAS_CELL.cornice, TRIM);
    k.box(0, top + 1.0, 0.3, w + 0.6, 0.8, 0.9, 0, false);
  }
  // the entry: a door, a hood, a landing inside the porch
  const ex = -h.side * (w / 2 - 1.1);
  k.paint(ATLAS_CELL.door, DOOR);
  k.box(ex, p + 1.3, 0.05, 1.4, 2.6, 0.4, 0, false);
  k.paint(ATLAS_CELL.stoop, STEP);
  k.box(ex, p - 0.12, 0.5, 1.6, 0.25, 1.0, 0, false);
  // the stair down to the sidewalk, inside the porch's line: three steps
  for (let j = 0; j < 3; j++) {
    const sh = (p - 0.25) * (3 - j) / 3;
    k.box(ex, sh / 2, 0.4 + 0.3 * j, 1.6, sh, 0.3, 0, false);
  }
  // corner boards and the plinth's cap: white lines that read at 100 m
  k.paint(ATLAS_CELL.trim, TRIM);
  for (const sx of [-1, 1]) k.box(sx * (w / 2 - 0.12), (UP + p) / 2, 0.06, 0.25, UP + p, 0.12, 0, false);
  k.box(0, p, 0.1, w + 0.1, 0.25, 0.2, 0, false);
  // hero extras: a porch with two turned posts and a roof, a frieze, a finial and a gable sunburst
  for (const sx of [-1, 1]) k.cylinder(ex + sx * 0.85, p, 1.0, 0.12, 0.12, 2.6, 8, true);
  // window hoods over the top storey's front windows (the bay has its own cap)
  for (const wx of [ex, 0]) k.box(wx, p + FH + 2.65, 0.12, 1.5, 0.22, 0.25, 0, false);
  k.paint(ATLAS_CELL.trim, h.accent);
  k.box(ex, p + 2.75, 0.55, 2.2, 0.35, 1.3, 0, false);
  k.box(0, p + FH - 0.2, 0.1, w - 0.4, 0.5, 0.15, 0, false);
  if (h.crown === 'gable') {
    k.paint(ATLAS_CELL.trim, TRIM);
    k.cylinder(0, top + GABLE, 0.1, 0.15, 0.04, 1.2, 4, true);
    k.paint(ATLAS_CELL.trim, h.accent);
    const ring: V3[] = [];
    for (let j = 0; j <= 10; j++) { const a = (j / 10) * Math.PI; ring.push([Math.cos(a) * 0.9, top + 0.6 + Math.sin(a) * 0.9, 0.05]); }
    k.tube(ring, 0.12, 4);
  } else {
    k.paint(ATLAS_CELL.trim, h.accent);
    k.box(0, top + 1.5, 0.6, w + 0.2, 0.2, 0.4, 0, false); // the cornice's accent band
  }
}

/** A gable end: a triangular plate w wide, gh tall, from y0, its middle at depth z, `thick` deep. */
function gableEnd(k: Kit, w: number, gh: number, y0: number, z: number, thick: number) {
  const z0 = z - thick / 2, z1 = z + thick / 2;
  const L: V3 = [-w / 2, y0, 0], R: V3 = [w / 2, y0, 0], T: V3 = [0, y0 + gh, 0];
  const f = (v: V3, zz: number): V3 => [v[0], v[1], zz];
  k.poly([f(L, z1), f(R, z1), f(T, z1)]);
  k.poly([f(R, z0), f(L, z0), f(T, z0)]);
  k.quad(f(R, z0), f(T, z0), f(T, z1), f(R, z1));
  k.quad(f(T, z0), f(L, z0), f(L, z1), f(T, z1));
}

/** One house at L1: a body, the bay as a box, the gable as two triangles and two roof planes (or
 *  the flat front's cornice), and the porch as a box. */
export function leanHouse(k: Kit, h: RowHouse): void {
  const w = ROW_W, d = ROW_DEPTH, p = ROW_PLINTH, top = p + UP;
  const hb = h.crown === 'gable' ? top : top + 1.4;
  k.paint(ATLAS_CELL.siding, h.body, [1, 0]);
  k.box(0, (hb - 1.6) / 2, -d / 2, w, hb + 1.6, d, 0, false);
  const bw = Math.min(3.4, w * 0.45), bx = h.side * (w / 2 - bw / 2 - 0.5);
  k.paint(ATLAS_CELL.bayWindow, h.body, [1, 0]);
  k.box(bx, p + 0.2 + (UP - 0.2) / 2, 0.4, bw, UP - 0.2, 0.8, 0, false);
  if (h.crown === 'gable') {
    k.paint(ATLAS_CELL.shingle, SHINGLE);
    k.poly([[-w / 2, top, 0.02], [w / 2, top, 0.02], [0, top + GABLE, 0.02]]);
    k.poly([[w / 2, top, -d], [-w / 2, top, -d], [0, top + GABLE, -d]]);
    k.paint(ATLAS_CELL.slateRoof, ROOF);
    const o = 0.3;
    k.quad([0, top + GABLE, 0.3], [-w / 2 - o, top - 0.2, 0.3], [-w / 2 - o, top - 0.2, -d - 0.3], [0, top + GABLE, -d - 0.3]);
    k.quad([w / 2 + o, top - 0.2, 0.3], [0, top + GABLE, 0.3], [0, top + GABLE, -d - 0.3], [w / 2 + o, top - 0.2, -d - 0.3]);
  } else {
    k.paint(ATLAS_CELL.cornice, TRIM);
    k.box(0, top + 1.0, 0.25, w + 0.3, 0.6, 0.5, 0, false);
  }
  const ex = -h.side * (w / 2 - 1.1);
  k.paint(ATLAS_CELL.trim, h.accent);
  k.box(ex, p + 1.45, 0.55, 2.2, 2.9, 1.1, 0, false);
}

/** The turret (world coordinates): a round tower from the east house's plinth, a trim ring and a
 *  witch's-hat cone. */
function turret(k: Kit, y0: number, lod: 0 | 1) {
  const t = TURRET, sides = lod === 0 ? 12 : 8;
  k.paint(ATLAS_CELL.siding, ROW[6].body, [1, 0]);
  k.cylinder(t.x, y0 - 1.6, t.z, t.r, t.r, t.h + 1.6, sides, true);
  if (lod === 0) {
    k.paint(ATLAS_CELL.trim, TRIM);
    k.cylinder(t.x, y0 + t.h - 0.1, t.z, 2.25, 2.25, 0.4, sides, true);
  }
  k.paint(ATLAS_CELL.turretSlate, ROOF);
  k.cylinder(t.x, y0 + t.h, t.z, t.coneR, 0.001, t.coneH, sides, true);
}

/** Painted Row's two levels as Kits (L0 heroes and L1 lean houses), and its porch lamps. */
export function paintedRowKits(ground: (x: number, z: number) => number) {
  const houses = rowHouses(ground);
  const l0 = new Kit(), l1 = new Kit();
  for (const h of houses) {
    l0.transform(at(h.x, h.y, ROW_FACADE_Z)); heroHouse(l0, h);
    l1.transform(at(h.x, h.y, ROW_FACADE_Z)); leanHouse(l1, h);
  }
  l0.transform(null); l1.transform(null);
  const east = houses[6];
  turret(l0, east.y + ROW_PLINTH, 0);
  turret(l1, east.y + ROW_PLINTH, 1);
  const porch = houses.map((h): V3 => [h.x - h.side * (ROW_W / 2 - 1.1), h.y + ROW_PLINTH + 2.35, ROW_FACADE_Z + 1.25]);
  return { houses, l0, l1, porch };
}

/** Painted Row's district definition (Lantern only) and its porch
 *  lamps' halos. */
export function paintedRowDefs(track: Track): DistrictDef[] {
  if (track.def.id !== 'baycity-lantern') return [];
  const { l0, l1, porch } = paintedRowKits((x, z) => track.terrainHeight(x, z));
  const glow = glowFor(track);
  for (const [x, y, z] of porch) glow.halo(x, y, z, 0.8, '#ffd6a0');
  const cy = porch[3][1] + 5;
  return [{
    name: 'painted-row', centre: [18.5, cy, -103], radius: 50,
    lods: [{ solid: l0.build() }, { solid: l1.build() }],
    near: (p) => [0.9 * p.sceneryDistance, 4000],
    shadows: 'near',
  }];
}

/** Painted Row's district and its porch lamps' halos (landmarkExtras adds it). */
export function paintedRowExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  return paintedRowDefs(track).map((d) => district(d, ctx));
}
