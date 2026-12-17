// Goldspur, the town (CITY.md §9.3-9.4, LANDMARKS 2.4, 2.7, 3): four zones, each one THREE.LOD
// (art/zone.ts) of merged geometry on the city's atlas, built before the first frame on both routes.
//   Town-Main   the ten street buildings (false fronts), the three behind the grid (P11), boardwalks,
//               porches, pictogram signs, 20 lamps, 14 horses at hitch rails, troughs and furniture,
//               the bunting, the back lots and the forge
//   Town-North  the water tower with the town's emblem (D35: no letters), the depot, platform and
//               siding, cordwood and baggage carts
//   West        the windmill and its stock tank, the stockyards' pens
//   Cattle      (Tier 1b) 20 / 40 / 40 / 60 longhorns in the pens: one InstancedMesh on the atlas, the
//               head's graze-and-bob and the tail's swish done in the vertex shader from one uTime
//               uniform (nothing per frame but uniforms)
// High and Ultra add the production extras (§9.7, LANDMARKS 13) to Town-Main's LOD0: rear stairs on
// the two-storey buildings, wash lines with laundry (cut-out) in the back yards, and more boardwalk
// props. Low and Medium build exactly what they did before.
//   Church      the church, its picket fence, Boot Hill's crosses, fence and dead tree (beside the
//               loop, behind its barrier, no overhead frame anywhere: BUILD-BRIEF §4), Church
//               Corner's 6 lamps
// Ported from docs/cities/wildwest/lm/kit.ts (building, SPECS, waterTower, depot, windmill, church,
// horse, cross, bootHillBits), with the flat colours replaced by atlas cells. Positions come from
// fixed/town.ts and places.ts, so the footprints and the art agree.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { patchShader, wwMaterials, type CellId } from './atlas';
import { Model, type PartOptions } from './model';
import { box, cyl, beam, rod, roofSheets, lathe, extrude, sag, V, mat4 } from './geo';
import { zone, NEAR, presetIndex } from './zone';
import { PLACE } from '../places';
import {
  STREET, BEHIND, HOUSE, BOARDWALKS, BUNTING, BUNTING_LOW, FRONT_X, WALK_H, mainLamps, churchLamps, armDir,
  DEPOT, SIDING, HITCHES, HORSE_X, BOOT_HILL, CHURCH_YARD, EAST_CORRAL, FORGE, LAMP_ARM, LAMP_GLASS_Y, townHash,
  PENS, PEN_COLS, PEN_ROWS, PEN_TROUGHS, HAY_RACK, CATTLE_COUNT, HIDES, cattle, STAIR, stairLayout, LAUNDRY, WALK_PROPS,
  type StreetBuilding, type WalkProp,
} from '../fixed/town';

/** Metres per repeat for walls, roofs and timbers (LANDMARKS 11: boards repeat every 2 m). */
const T2: PartOptions = { tile: [2, 2] };
const T1: PartOptions = { tile: [1, 1] };
const cell = (c: string) => c as CellId;
const WINDOW_GLOW = '#ffb060';
const LACE_GLOW = '#ff9850';
const CHURCH_GLOW = '#ffc27a';
const LAMP_GLOW = '#ffa64d';
const FORGE_GLOW = '#ff7a2a';

/** A thin plane showing one whole copy of a cell, facing +x (for signs and emblems). */
function panelX(w: number, h: number, x: number, y: number, z: number) {
  return new THREE.PlaneGeometry(w, h).rotateY(Math.PI / 2).translate(x, y, z);
}
/** The same facing +z. */
function panelZ(w: number, h: number, x: number, y: number, z: number, back = false) {
  const g = new THREE.PlaneGeometry(w, h);
  if (back) g.rotateY(Math.PI);
  return g.translate(x, y, z);
}

/** A disc wheel of radius r and width w centred at (x, y, z), its axle along z. */
function wheelAt(r: number, w: number, n: number, x: number, y: number, z: number) {
  return new THREE.CylinderGeometry(r, r, w, n).rotateX(Math.PI / 2).translate(x, y, z);
}

// ---------------------------------------------------------------- the false-front builder (LANDMARKS 3.1)

/** One building in its own frame: the front on x = 0 facing +x (the street), the body to -x, the
 *  frontage along z, the floor at y = 0. `lit` picks which windows glow. */
export function building(s: StreetBuilding, lod: number, seed: number, extra = false): Model {
  const m = new Model(s.id);
  const H = s.floors.reduce((a, b) => a + b, 0);
  const hw = s.w / 2;
  const wall = cell(s.wall), trim = cell(s.trim), roof = cell(s.roof);
  // Each window is lit by its own hash of (seed, floor, bay, wall: 0 the front, 1 and 2 the side walls),
  // so the same windows glow at every LOD. A front with no lit street window lights the one by the door.
  const doorBay = s.bays % 2 ? (s.bays - 1) / 2 : s.bays / 2 - 1;
  const isDoorBay = (b: number) => (s.bays % 2 ? b === doorBay : b === doorBay || b === doorBay + 1);
  const hashLit = (f: number, b: number, wall: number) => townHash(seed * 7.31 + f * 1.93 + wall * 0.57, b * 3.17 + wall * 11.3 + f * 0.71) < s.lit;
  let byDoor = -1;
  {
    let best = Infinity, any = false;
    for (let b = 0; b < s.bays; b++) {
      if (isDoorBay(b)) continue;
      if (hashLit(0, b, 0)) any = true;
      const d = Math.min(Math.abs(b - doorBay), Math.abs(b - doorBay - (s.bays % 2 ? 0 : 1)));
      if (d < best) { best = d; byDoor = b; }
    }
    if (any) byDoor = -1;
  }
  const win = (geo: THREE.BufferGeometry, shop: boolean, f: number, b: number, wall: number) => {
    const on = hashLit(f, b, wall) || (f === 0 && wall === 0 && b === byDoor);
    m.add(geo, shop ? 'F14' : 'F15', on ? { glow: shop ? WINDOW_GLOW : LACE_GLOW } : {});
  };
  if (s.shape === 'gable') {
    // the livery's (P6) and the feed barn's: a central 35° gable between two lean-tos
    const lean = s.w >= 20 ? 5 : 0, cw = s.w - 2 * lean, rise = (cw / 2) * Math.tan((35 * Math.PI) / 180);
    m.add(box(s.d, H, cw, -s.d / 2, H / 2, 0, 0, true), wall, T2);
    const tri = extrude([[-cw / 2 - 0.01, 0], [cw / 2 + 0.01, 0], [0, rise]], 0.3).rotateY(Math.PI / 2);
    m.add(tri.clone().translate(-0.15, H, 0), wall, T2);
    m.add(tri.clone().translate(-s.d + 0.15, H, 0), wall, T2);
    for (const g of roofSheets(cw, rise, s.d, 0.18, 0, H, 0, 0.45)) m.add(g.rotateY(Math.PI / 2).translate(-s.d / 2, 0, 0), roof, T2);
    if (lean) {
      const lh = H - 1.4;
      for (const sz of [-1, 1]) {
        const zc = sz * (cw / 2 + lean / 2);
        m.add(box(s.d, lh, lean, -s.d / 2, lh / 2, zc, 0, true), wall, T2);
        const rg = new THREE.BoxGeometry(s.d + 0.6, 0.14, lean + 0.6);
        rg.rotateX(sz * Math.atan2(H - lh, lean)).translate(-s.d / 2, (H + lh) / 2 + 0.1, zc);
        m.add(rg, roof, T2);
      }
    }
    // loft door, hay beam and hood (liveryExtras)
    m.add(box(0.1, 2.2, 2.6, 0.05, H + 1.5, 0), 'F13d', T2);
    m.add(beam(V(0, H + rise - 0.3, 0), V(1.8, H + rise - 0.3, 0), 0.3), 'R1', T2);
    m.add(box(1.9, 0.12, 2.6, 0.9, H + rise + 0.05, 0), 'F19', T2);
    if (lod === 0) m.add(rod(V(1.6, H + rise - 0.4, 0), V(1.6, H + 0.8, 0), 0.03, 4), 'R21', { repeat: [1, 4] });
  } else {
    m.add(box(s.d, H, s.w, -s.d / 2, H / 2, 0, 0, true), wall, T2);
    const rise = hw * Math.tan((8 * Math.PI) / 180);
    for (const g of roofSheets(s.w - 0.2, rise, s.d - 0.2, 0.15, 0, H - 0.1, 0, 0.15)) m.add(g.rotateY(Math.PI / 2).translate(-s.d / 2 - 0.15, 0, 0), roof, T2);
    m.add(extrude([[-hw, 0], [hw, 0], [0, rise]], 0.2).rotateY(Math.PI / 2).translate(-s.d + 0.1, H, 0), wall, T2);
  }
  // the false front, its cornice and brackets, and the sign board
  if (s.shape !== 'gable' && s.front > H) {
    const F = s.front, pts: [number, number][] = [];
    if (s.shape === 'flat' || s.shape === 'parapet') pts.push([-hw, 0], [hw, 0], [hw, F - H], [-hw, F - H]);
    else if (s.shape === 'step') { const c = s.w * 0.22; pts.push([-hw, 0], [hw, 0], [hw, F - H - 1.4], [c, F - H - 1.4], [c, F - H], [-c, F - H], [-c, F - H - 1.4], [-hw, F - H - 1.4]); }
    else {
      const c = s.w * 0.25, top = F - H, low = top - 1.6, n = lod === 0 ? 6 : 3;
      pts.push([-hw, 0], [hw, 0], [hw, low]);
      for (let q = 0; q <= n; q++) { const a = (q / n) * (Math.PI / 2); pts.push([c + (hw - c) * Math.cos(a), low + 1.6 * Math.sin(a)]); }
      pts.push([-c, top]);
      for (let q = 0; q <= n; q++) { const a = (Math.PI / 2) * (1 - q / n); pts.push([-c - (hw - c) * Math.cos(a), low + 1.6 * Math.sin(a)]); }
    }
    m.add(extrude(pts, 0.3).rotateY(Math.PI / 2).translate(-0.15, H, 0), wall, T2);
    const runs = s.shape === 'step' ? [[-s.w * 0.22, s.w * 0.22, F], [-hw, -s.w * 0.22, F - 1.4], [s.w * 0.22, hw, F - 1.4]]
      : s.shape === 'shoulder' ? [[-s.w * 0.25, s.w * 0.25, F]] : [[-hw, hw, F]];
    for (const [a, b, y] of runs) {
      m.add(box(0.75, 0.45, b - a + 0.5, 0.2, y + 0.05, (a + b) / 2), trim, T2);
      if (lod === 0) for (let z = a + 0.6; z < b - 0.3; z += 1.6) m.add(box(0.35, 0.5, 0.18, 0.15, y - 0.4, z), trim, T2);
    }
    if (s.shape === 'parapet') m.add(extrude([[-3.2, 0], [3.2, 0], [0, 1.6]], 0.35).rotateY(Math.PI / 2).translate(0.05, F + 0.25, 0), trim, T2);
    // the sign: a dark board with the trade's pictogram (no letters, D35), or two painted bands
    const sy = H + (F - H) * 0.45, sw = Math.min(s.w * 0.55, 12);
    m.add(box(0.08, 1.6, sw, 0.2, sy, 0), 'F13d', T2);
    if (s.sign.startsWith('F23')) {
      m.add(panelX(1.5, 1.5, 0.25, sy, 0), cell(s.sign));
      if (lod === 0) for (const dz of [-1, 1]) m.add(panelX(1.0, 1.0, 0.25, sy, dz * Math.min(3.2, sw / 2 - 0.9)), cell(s.sign));
    } else if (s.sign === 'bands' || s.sign === 'pole') {
      m.add(box(0.04, 0.25, sw - 0.6, 0.26, sy + 0.35, 0), 'F13c', T2);
      m.add(box(0.04, 0.25, sw - 0.6, 0.26, sy - 0.35, 0), 'F13a', T2);
    }
  } else if (s.sign.startsWith('F23')) {
    // a gable front: the pictogram over the barn door
    m.add(panelX(1.4, 1.4, 0.06, s.floors[0] - 0.3, 0), cell(s.sign));
  }
  // corner boards and belt courses
  m.add(box(0.12, H, 0.3, 0.05, H / 2, hw - 0.15), trim, T2); m.add(box(0.12, H, 0.3, 0.05, H / 2, -hw + 0.15), trim, T2);
  // front windows and doors, storey by storey
  let y = 0;
  const bays = s.bays;
  for (let f = 0; f < s.floors.length; f++) {
    const fh = s.floors[f];
    if (f > 0) m.add(box(0.16, 0.25, s.w, 0.06, y, 0), trim, T2);
    for (let b = 0; b < bays; b++) {
      const z = -hw + (s.w / bays) * (b + 0.5);
      const isDoor = f === 0 && isDoorBay(b);
      if (f === 0) {
        if (isDoor && s.door === 'open') {
          // the forge: a dark opening with the glowing forge mouth inside (FORGE)
          m.add(box(0.06, 3.2, 3.4, 0.02, 1.6, z), 'F39', T2);
          m.add(box(0.5, 0.7, 1.0, -1.4, FORGE.y, z), 'F40', { glow: FORGE_GLOW });
          m.add(box(1.4, FORGE.y - 0.35, 1.4, -1.4, (FORGE.y - 0.35) / 2, z), 'F10', T2);
        } else if (isDoor) {
          const dw = s.door === 'barn' ? 4.5 : 1.9, dh = s.door === 'barn' ? 4.5 : 2.7;
          const dc: CellId = s.door === 'batwing' ? 'F17' : s.door === 'barn' ? 'F4' : 'F16';
          m.add(box(0.06, dh, dw, 0.02, dh / 2, z), dc, s.door === 'barn' ? T2 : {});
          m.add(box(0.14, 0.18, dw + 0.4, 0.06, dh + 0.1, z), trim, T2);
          if (s.door === 'barn') { m.add(box(0.12, 0.2, dw, 0.08, dh / 2, z), trim, T2); m.add(beam(V(0.1, 0.2, z - dw / 2), V(0.1, dh - 0.2, z + dw / 2), 0.16), trim, T2); }
        } else if (s.shape !== 'gable') {
          const ww = Math.min(2.4, s.w / bays - 0.8), wh = Math.min(2.4, fh - 1.4);
          win(box(0.04, wh, ww, 0.02, 0.9 + wh / 2, z), true, f, b, 0);
          if (lod === 0) { m.add(box(0.12, 0.12, ww + 0.2, 0.06, 0.9, z), trim, T2); m.add(box(0.12, 0.12, ww + 0.2, 0.06, 0.9 + wh, z), trim, T2); }
        } else {
          win(box(0.04, 1.4, 1.2, 0.02, 2.4, z), false, f, b, 0);
        }
      } else {
        const ww = 1.05, wh = Math.min(1.9, fh - 1.4);
        win(box(0.04, wh, ww, 0.02, y + 0.85 + wh / 2, z), false, f, b, 0);
        if (lod === 0) {
          m.add(box(0.12, 0.1, ww + 0.25, 0.06, y + 0.82, z), trim, T2);
          m.add(box(0.18, 0.28, ww + 0.45, 0.08, y + 0.85 + wh + 0.2, z), trim, T2);
        }
      }
    }
    // production additions on Medium (LANDMARKS 3.1): two windows per storey on each side wall
    if (lod === 0) for (const sz of [-1, 1]) for (const dx of [0.3, 0.7]) {
      const wy = f === 0 ? 1.0 : y + 0.85, wh = f === 0 ? Math.min(1.6, fh - 1.6) : Math.min(1.6, fh - 1.4);
      win(box(1.0, wh, 0.04, -s.d * dx, wy + wh / 2, sz * (hw + 0.02)), false, f, dx < 0.5 ? 0 : 1, sz < 0 ? 1 : 2);
    }
    y += fh;
  }
  // a stovepipe on the roof
  if (lod === 0) m.add(cyl(0.14, 0.14, 1.6, 6, -s.d * 0.65, H + 0.7, hw * 0.4, true), 'R5', { repeat: [1, 1] });
  // the porch: an awning on posts, a balcony, or a two-level gallery; posts at |x| 14.4
  const pd = FRONT_X - 14.4 + 0.1;
  if (s.porch !== 'none') {
    const levels = s.porch === 'gallery' ? [s.floors[0], s.floors[0] + s.floors[1]] : s.porch === 'balcony' ? [s.floors[0]] : [];
    const roofY = s.porch === 'awning' ? Math.min(3.7, s.floors[0] - 0.3) : levels[levels.length - 1] + Math.min(3.3, s.floors[levels.length] - 0.3);
    const nPost = Math.max(3, Math.round(s.w / 3.6) + 1);
    for (let q = 0; q < nPost; q++) {
      const z = -hw + 0.3 + ((s.w - 0.6) * q) / (nPost - 1);
      m.add(box(0.2, roofY, 0.2, pd - 0.1, roofY / 2, z, 0, true), trim, T2);
      if (lod === 0) m.add(beam(V(pd - 0.1, roofY - 0.9, z), V(pd - 0.7, roofY - 0.25, z), 0.12), trim, T2);
    }
    m.add(box(0.25, 0.3, s.w, pd - 0.1, roofY - 0.1, 0), trim, T2);
    const rg = new THREE.BoxGeometry(pd + 0.5, 0.12, s.w + 0.3);
    rg.rotateZ(-0.12).translate((pd + 0.5) / 2 - 0.05, roofY + 0.25, 0);
    m.add(rg, roof, T2);
    for (const ly of levels) {
      m.add(box(pd, 0.25, s.w, pd / 2, ly, 0), 'R3', T2);
      m.add(box(0.12, 0.1, s.w, pd - 0.1, ly + 1.0, 0), trim, T2);
      m.add(box(0.06, 0.85, s.w - 0.2, pd - 0.1, ly + 0.55, 0), 'F24', { tile: [1.2, 0.85], cutout: true });
    }
    // a hanging pictogram shingle under the porch roof, seen by the traffic (production)
    if (lod === 0 && s.sign.startsWith('F23')) {
      const sz = hw - 1.2;
      m.add(rod(V(pd - 0.4, roofY - 0.2, sz), V(pd - 0.4, roofY - 0.55, sz), 0.02, 3), 'R5', { repeat: [1, 1] });
      m.add(panelZ(0.9, 0.9, pd - 0.4, roofY - 1.0, sz + 0.01), cell(s.sign));
      m.add(panelZ(0.9, 0.9, pd - 0.4, roofY - 1.0, sz - 0.01, true), cell(s.sign));
    }
  }
  if (s.sign === 'pole') {
    // the barber's pole on its porch post
    m.add(cyl(0.12, 0.12, 1.5, 8, pd - 0.1, 2.2, hw - 0.3 - 0.25, true), 'F8', { repeat: [1, 1.5] });
    m.add(cyl(0.16, 0.16, 0.15, 8, pd - 0.1, 3.0, hw - 0.55), 'F30', { repeat: [1, 1] });
  }
  if (extra && s.floors.length >= 2) rearStairs(m, s);
  return m;
}

/** Production extra (High, Ultra): the outside stairs on the back wall, from the ground (0.6 m under
 *  the floor) along the frontage to a landing and a door at the first floor (fixed/town.ts stairLayout). */
function rearStairs(m: Model, s: StreetBuilding) {
  const { rise, n, top, land, foot } = stairLayout(s);
  const xb = -s.d, xo = xb - STAIR.out, xm = (xb + xo) / 2, y0 = -WALK_H, yt = s.floors[0];
  for (const x of [xb - 0.1, xo + 0.08]) m.add(beam(V(x, y0, foot), V(x, yt, land), 0.08, 0.28), 'R1', T2);
  for (let k = 1; k < n; k++) m.add(box(STAIR.out - 0.1, 0.06, 0.3, xm, y0 + (k * rise) / n - 0.03, foot + (k - 0.5) * STAIR.step), 'R3', T1);
  m.add(box(STAIR.out, 0.12, top - land, xm, yt - 0.06, (top + land) / 2), 'R3', T1);
  const px = xo + 0.07;
  for (const z of [land, top]) m.add(box(0.14, yt - y0 + 1.0, 0.14, px, (yt + y0 + 1.0) / 2, z, 0, true), 'R1', T2);
  m.add(beam(V(px, y0 + 0.95, foot), V(px, yt + 0.95, land), 0.06), 'R1', T1);
  m.add(beam(V(px, yt + 0.95, land), V(px, yt + 0.95, top), 0.06), 'R1', T1);
  m.add(beam(V(px, yt + 0.95, top), V(xb, yt + 0.95, top), 0.06), 'R1', T1);
  m.add(box(0.06, 2.2, 1.0, xb - 0.03, yt + 1.1, (top + land) / 2), 'F16');
}

/** The small house behind the grid (P11): walls, a gable roof and a porch out to x -14.8. */
function house(lod: number): Model {
  const m = new Model('house');
  const { x0, x1, z0, z1, wall } = HOUSE, w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  m.add(box(w, wall, d, cx, wall / 2, cz, 0, true), 'F1', T2);
  const rise = 2.2;
  for (const g of roofSheets(w, rise, d, 0.15, cx, wall, cz, 0.4)) m.add(g, 'F18', T2);
  const tri = extrude([[-w / 2, 0], [w / 2, 0], [0, rise]], 0.2);
  m.add(tri.clone().translate(cx, wall, z0 + 0.1), 'F1', T2);
  m.add(tri.clone().translate(cx, wall, z1 - 0.1), 'F1', T2);
  // the porch: a deck at 0.6 m, posts at x -14.8, a shed roof
  const pw = x1 - HOUSE.porchX + 0.2;
  m.add(box(pw, 0.2, d - 2, x1 + pw / 2 - 0.2, -0.1, cz), 'R3', T2);
  m.add(box(pw - 0.1, WALK_H, d - 2, x1 + pw / 2 - 0.2, -0.1 - WALK_H / 2, cz, 0, true), 'F39', T2);
  for (let q = 0; q < 4; q++) m.add(box(0.16, 3.0, 0.16, HOUSE.porchX + 0.1, 1.5, z0 + 1.2 + (q * (d - 2.4)) / 3, 0, true), 'F13a', T2);
  const rg = new THREE.BoxGeometry(pw + 0.4, 0.1, d - 1.6);
  rg.rotateZ(-0.15).translate(x1 + pw / 2 - 0.1, 3.2, cz);
  m.add(rg, 'F19', T2);
  m.add(box(0.04, 2.2, 1.0, x1 + 0.02, 1.1, cz), 'F16');
  for (const dz of [-4, 4]) m.add(box(0.04, 1.3, 1.0, x1 + 0.02, 1.6, cz + dz), 'F15', townHash(cz, dz) < 0.5 ? { glow: LACE_GLOW } : {});
  if (lod === 0) m.add(box(0.06, 0.9, d - 2.4, HOUSE.porchX + 0.1, 0.5, cz), 'F25', { tile: [1.2, 0.9], cutout: true });
  return m;
}

// ---------------------------------------------------------------- street furniture

/** The kerosene lamp (§8.1): a 4.2 m post, an iron arm reaching +x, the lantern (glass 3.9 m). */
function lamp(lod: number): Model {
  const m = new Model('lamp');
  m.add(box(0.18, 4.2, 0.18, 0, 2.1, 0, 0, true), 'R1', T2);
  if (lod === 0) m.add(beam(V(0, 4.05, 0), V(LAMP_ARM, 4.05, 0), 0.06), 'R5', T1);
  m.add(box(0.3, 0.45, 0.3, LAMP_ARM, LAMP_GLASS_Y, 0), 'F40', { glow: LAMP_GLOW });
  if (lod === 0) {
    m.add(new THREE.ConeGeometry(0.26, 0.22, 4, 1, true).rotateY(Math.PI / 4).translate(LAMP_ARM, LAMP_GLASS_Y + 0.33, 0), 'R5', { repeat: [1, 1] });
    m.add(beam(V(0, 3.6, 0), V(0.3, 4.02, 0), 0.05), 'R5', T1);
  }
  return m;
}

/** A standing horse (lm/kit.ts horse()), body along +x; LOD1 a few boxes. */
function horse(lod: number, coat: CellId): Model {
  const m = new Model('horse');
  const o: PartOptions = { repeat: [1, 1] };
  if (lod > 0) {
    m.add(box(1.6, 0.7, 0.6, 0, 1.25, 0), coat, o);
    m.add(beam(V(0.7, 1.35, 0), V(1.2, 1.95, 0), 0.3, 0.24), coat, o);
    m.add(box(0.12, 1.0, 0.5, 0.6, 0.5, 0), coat, o); m.add(box(0.12, 1.0, 0.5, -0.6, 0.5, 0), coat, o);
    return m;
  }
  m.add(new THREE.CapsuleGeometry(0.36, 1.15, 3, 6).rotateZ(Math.PI / 2).translate(0, 1.22, 0), coat, o);
  m.add(beam(V(0.7, 1.35, 0), V(1.08, 1.98, 0), 0.32, 0.26), coat, o);
  m.add(beam(V(1.02, 2.0, 0), V(1.42, 1.62, 0), 0.24, 0.2), coat, o);
  for (const [x, s] of [[0.62, -1], [0.62, 1], [-0.62, -1], [-0.62, 1]] as const) m.add(beam(V(x, 1.02, s * 0.17), V(x + 0.02, 0, s * 0.16), 0.12), coat, o);
  m.add(beam(V(-0.86, 1.32, 0), V(-1.02, 0.6, 0), 0.1, 0.06), 'R26', o);
  m.add(box(0.55, 0.12, 0.62, 0.05, 1.6, 0), 'F36', { repeat: [0.2, 1] });
  return m;
}

/** A hitch rail: two posts and a 3 m rail along z, 1 m high. */
function hitchRail(): Model {
  const m = new Model('hitch');
  for (const z of [-1.4, 1.4]) m.add(box(0.12, 1.0, 0.12, 0, 0.5, z, 0, true), 'R1', T2);
  m.add(box(0.1, 0.1, 3.0, 0, 0.95, 0), 'R1', T2);
  return m;
}

function barrelM(): Model {
  const m = new Model('barrel');
  m.add(lathe([[0.27, 0], [0.32, 0.45], [0.27, 0.9]], 8), 'R3', { repeat: [2, 1] });
  return m;
}
function crateM(s = 0.8): Model {
  const m = new Model('crate');
  m.add(box(s, s * 0.88, s, 0, s * 0.44, 0), 'R3', { repeat: [1, 1] });
  return m;
}
function haleM(): Model {
  const m = new Model('hay');
  m.add(box(1.1, 0.5, 0.6, 0, 0.25, 0), 'R20', { repeat: [1, 1] });
  return m;
}
function troughM(): Model {
  const m = new Model('trough');
  m.add(box(2.2, 0.6, 0.7, 0, 0.3, 0, 0, true), 'R3', T2);
  m.add(box(2.0, 0.04, 0.5, 0, 0.55, 0), 'F13b');
  return m;
}
function benchM(): Model {
  const m = new Model('bench');
  m.add(box(0.45, 0.08, 1.8, 0, 0.45, 0), 'R1', T2);
  m.add(box(0.08, 0.45, 1.8, -0.2, 0.75, 0), 'R1', T2);
  for (const z of [-0.8, 0.8]) m.add(box(0.4, 0.45, 0.08, 0, 0.22, z, 0, true), 'R1', T2);
  return m;
}
/** A small wagon (back lots): bed, bonnet (canvas), four disc wheels. */
function wagonM(lod: number, covered: boolean): Model {
  const m = new Model('wagon');
  m.add(box(3.6, 0.6, 1.3, 0, 1.2, 0), 'R3', T2);
  if (covered) {
    const bonnet = new THREE.CylinderGeometry(0.95, 0.95, 3.9, lod === 0 ? 10 : 6, 1, true, -Math.PI / 2, Math.PI);
    bonnet.rotateX(-Math.PI / 2).rotateY(Math.PI / 2).translate(0, 1.55, 0);
    m.add(bonnet, 'F35', { repeat: [1, 1] });
  }
  for (const [x, r] of [[-1.2, 0.72], [1.2, 0.55]] as const) for (const s of [-1, 1]) m.add(wheelAt(r, 0.1, lod === 0 ? 12 : 8, x, r, s * 0.8), 'R1', { repeat: [1, 1] });
  m.add(beam(V(1.8, 0.8, 0), V(4.2, 0.55, 0), 0.08), 'R1', T2);
  return m;
}
/** A back-lot shed: board walls, a shed roof. */
function shedM(w: number, d: number, h: number, outhouse = false): Model {
  const m = new Model('shed');
  m.add(box(w, h, d, 0, h / 2, 0, 0, true), outhouse ? 'F12' : 'F12', T2);
  const rg = new THREE.BoxGeometry(w + 0.5, 0.1, d + 0.5);
  rg.rotateX(0.18).translate(0, h + 0.15, 0);
  m.add(rg, outhouse ? 'F12' : 'F19', T2);
  m.add(box(0.9, 1.9, 0.04, 0, 0.95, d / 2 + 0.02), 'F16');
  return m;
}

// ---------------------------------------------------------------- placement helpers

interface Ground { h(x: number, z: number): number }

/** The track's ground, memoised on a 10 cm grid (both LODs ask for the same spots). */
const grounds = new WeakMap<Track, Ground>();
function groundOf(track: Track): Ground {
  let g = grounds.get(track);
  if (!g) {
    const memo = new Map<number, number>();
    g = {
      h(x, z) {
        const k = Math.round(x * 10) * 100003 + Math.round(z * 10);
        let v = memo.get(k);
        if (v === undefined) memo.set(k, (v = track.terrainHeight(x, z)));
        return v;
      },
    };
    grounds.set(track, g);
  }
  return g;
}

/** Fence rails and posts along a polyline (posts every `step`, rails in runs of up to 4 posts). */
function fence(m: Model, g: Ground, pts: [number, number][], step: number, h: number, rails: number, closed = false) {
  const ring = closed ? [...pts, pts[0]] : pts;
  for (let i = 0; i + 1 < ring.length; i++) {
    const [ax, az] = ring[i], [bx, bz] = ring[i + 1];
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / step));
    const pos: THREE.Vector3[] = [];
    for (let k = 0; k <= n; k++) {
      const x = ax + ((bx - ax) * k) / n, z = az + ((bz - az) * k) / n;
      pos.push(V(x, g.h(x, z), z));
      if (k < n || (!closed && i + 2 === ring.length)) m.add(beam(V(x, pos[k].y - 0.1, z), V(x, pos[k].y + h, z), 0.14), 'R1', T2);
    }
    const run = 5;
    for (let k = 0; k < n; k += run) {
      const a = pos[k], b = pos[Math.min(n, k + run)];
      for (let r = 0; r < rails; r++) {
        const y = h * (0.35 + (0.6 * r) / Math.max(1, rails - 1)) - (rails === 1 ? 0.2 * h : 0);
        m.add(beam(V(a.x, a.y + y, a.z), V(b.x, b.y + y, b.z), 0.08, 0.14), 'R1', T2);
      }
    }
  }
}

// ---------------------------------------------------------------- Town-Main

const COATS: CellId[] = ['R24', 'R25', 'R26', 'R27'];

function townMain(track: Track, lod: number, preset: number): Model {
  const m = new Model(`town-main-${lod}`);
  const G = groundOf(track);
  /** High and Ultra's production extras, on LOD0 only (§9.7) */
  const extra = preset >= 2 && lod === 0;
  /** the ground, or the boardwalk's deck where one stands */
  const walk = (x: number, z: number) => G.h(x, z) + (BOARDWALKS.some(([x0, x1, z0, z1]) => x >= x0 && x <= x1 && z >= z0 && z <= z1) ? WALK_H : 0);
  // buildings: the floor at the boardwalk's height, a stone footing under the walls
  let seed = 11;
  for (const b of [...STREET, ...BEHIND]) {
    const fx = b.side * FRONT_X, gy = Math.min(G.h(fx, b.z), G.h(b.side * (FRONT_X + b.d), b.z));
    const mat = mat4(fx, gy + WALK_H, b.z, b.side < 0 ? 0 : Math.PI);
    m.addModel(building(b, lod, seed++, extra), mat);
    m.add(box(b.d, WALK_H + 0.4, b.w, b.side * (FRONT_X + b.d / 2), gy + (WALK_H - 0.4) / 2, b.z, 0, true), 'F10', T2);
  }
  {
    const gy = G.h(HOUSE.x1, (HOUSE.z0 + HOUSE.z1) / 2);
    m.addModel(house(lod), mat4(0, gy + WALK_H, 0));
    m.add(box(HOUSE.x1 - HOUSE.x0, WALK_H + 0.4, HOUSE.z1 - HOUSE.z0, (HOUSE.x0 + HOUSE.x1) / 2, gy + (WALK_H - 0.4) / 2, (HOUSE.z0 + HOUSE.z1) / 2, 0, true), 'F10', T2);
  }
  // boardwalks: plank deck, dark skirt, steps at the ends
  for (const [x0, x1, z0, z1] of BOARDWALKS) {
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, l = z1 - z0, gy = G.h(cx, cz);
    m.add(box(w, 0.1, l, cx, gy + WALK_H - 0.05, cz), 'F38', T2);
    m.add(box(w - 0.1, WALK_H - 0.1, l, cx, gy + (WALK_H - 0.1) / 2 - 0.05, cz, 0, true), 'F39', T2);
    if (lod === 0) for (const ez of [z0, z1]) if (Math.abs(ez) < 100 || ez === -104) m.add(box(w, 0.3, 0.5, cx, gy + 0.15, ez + (ez === z0 ? -0.25 : 0.25)), 'F38', T2);
  }
  // lamps (20)
  for (const l of mainLamps()) {
    const [dx, dz] = armDir(l);
    m.addModel(lamp(lod), mat4(l.x, walk(l.x, l.z), l.z, Math.atan2(-dz, dx)));
  }
  // hitch rails and horses (14; Low half)
  let hk = 0;
  for (const h of HITCHES) {
    m.addModel(hitchRail(), mat4(h.side * 14.25, walk(h.side * 14.25, h.z), h.z));
    for (const hz of h.horses) {
      if (!(preset === 0 && hk % 2)) m.addModel(horse(lod, COATS[hk % 4]), mat4(h.side * HORSE_X, G.h(h.side * HORSE_X, hz), hz, (hk % 2 ? 1 : -1) * Math.PI / 2));
      hk++;
    }
  }
  // troughs (livery, hotel), barrels and crates on the Mercantile's porch and at the blacksmith,
  // benches on the saloon's and hotel's boardwalks, hay at the livery
  const on = walk;
  m.addModel(troughM(), mat4(-14.9, on(-14.9, -60), -60, Math.PI / 2));
  m.addModel(troughM(), mat4(14.9, on(14.9, 28), 28, Math.PI / 2));
  if (lod === 0) {
    for (const [x, z] of [[-16.4, -20.5], [-16.6, -19.6], [-15.9, -19.9], [-16.5, -36], [-16.5, -35.2], [-16.3, -101], [16.5, -48.4]]) m.addModel(barrelM(), mat4(x, on(x, z), z));
    for (const [x, z, r] of [[-16.3, -23, 0.3], [-16.4, -24, 0], [-16.4, -23.5, 0.1], [-16.4, -90.5, 0.5]]) {
      m.addModel(crateM(), mat4(x, on(x, z), z, r));
    }
    m.addModel(crateM(0.6), mat4(-16.4, on(-16.4, -23.5) + 0.7, -23.5, 0.4));
    for (const [x, z] of [[-16.4, 46], [-16.4, 33], [16.4, 38], [16.4, 50], [16.4, -46]]) m.addModel(benchM(), mat4(x, on(x, z), z, x < 0 ? 0 : Math.PI));
    for (const [x, z] of [[-14.9, -71.5], [-14.9, -72.6]]) m.addModel(haleM(), mat4(x, on(x, z), z, Math.PI / 2));
    // the anvil on a stump outside the forge
    const ax = -14.9, az = -98.5, ay = on(ax, az);
    m.add(cyl(0.3, 0.32, 0.6, 7, ax, ay + 0.3, az), 'R1', { repeat: [1, 1] });
    m.add(box(0.7, 0.2, 0.3, ax, ay + 0.72, az), 'R5', T1);
    m.add(box(0.25, 0.2, 0.2, ax, ay + 0.55, az), 'R5', T1);
  }
  // bunting: poles at x +-17, strings tied at 8.4 m sagging to 7.2 m, 30 opaque pennants each
  for (const z of BUNTING.z) {
    const show = preset > 0 || BUNTING_LOW.includes(z);
    const gy = (G.h(-BUNTING.poleX, z) + G.h(BUNTING.poleX, z)) / 2;
    for (const s of [-1, 1]) m.add(cyl(BUNTING.poleR, BUNTING.poleR + 0.03, BUNTING.poleH, lod === 0 ? 6 : 4, s * BUNTING.poleX, G.h(s * BUNTING.poleX, z) + BUNTING.poleH / 2, z, true), 'R1', { repeat: [1, 3] });
    if (!show) continue;
    const a = V(-BUNTING.poleX, gy + BUNTING.tie, z), b = V(BUNTING.poleX, gy + BUNTING.tie, z), dip = BUNTING.tie - BUNTING.sagTo;
    m.add(sag(a, b, dip, 0.025, lod === 0 ? 10 : 4), 'R21', { repeat: [1, 4] });
    if (lod === 0) m.add(pennantString(a, b, dip, z), 'F36');
  }
  // back lots: sheds, outhouses, corrals, wagons and haystacks (LANDMARKS 3.5)
  const sheds: [number, number, number][] = [[-62, -60, 0.1], [-74, -30, -0.05], [-60, 10, 0.15], [-80, 30, 0], [-58, -88, 0], [-70, 44, -0.1], [60, -70, 0.05], [74, -40, 0], [58, -10, -0.1], [82, 20, 0.1], [62, 52, 0], [86, -80, 0]];
  sheds.forEach(([x, z, r], i) => m.addModel(shedM(6, 4, 4.4 + (i % 3) * 0.3), mat4(x, G.h(x, z), z, r + (x < 0 ? Math.PI / 2 : -Math.PI / 2))));
  const outh: [number, number][] = [[-50, -48], [-52, 2], [-49, 30], [-52, -76], [50, -36], [49, 0], [52, -60], [50, 30]];
  if (lod === 0) outh.forEach(([x, z]) => m.addModel(shedM(1.2, 1.2, 2.4, true), mat4(x, G.h(x, z), z, x < 0 ? Math.PI / 2 : -Math.PI / 2)));
  fence(m, G, [[-86, -12], [-66, -12], [-66, -32], [-86, -32]], lod === 0 ? 2.4 : 4.8, 1.5, lod === 0 ? 3 : 2, true);
  fence(m, G, [[66, 30], [86, 30], [86, 8], [66, 8]], lod === 0 ? 2.4 : 4.8, 1.5, lod === 0 ? 3 : 2, true);
  // the corral east of the street behind the grid (P11), 4 m clear of the loop
  fence(m, G, EAST_CORRAL, lod === 0 ? 2.4 : 4.8, 1.5, lod === 0 ? 3 : 2);
  const wagons: [number, number, number, boolean][] = [[-78, -48, 0.4, true], [-60, 26, -1.2, false], [70, -54, 2.2, true], [76, 42, 0.9, false]];
  for (const [x, z, r, c] of wagons) m.addModel(wagonM(lod, c), mat4(x, G.h(x, z), z, r));
  if (lod === 0) for (const [x, z] of [[-74, -8], [-82, -20], [78, 18], [70, 26], [-56, -70], [60, 40]]) m.add(lathe([[1.6, 0], [1.5, 1.2], [0.9, 2.2], [0.05, 2.6]], 7).translate(x, G.h(x, z), z), 'R20', { repeat: [2, 1] });
  // alleys: firewood and rain barrels
  if (lod === 0) {
    for (const [x, z] of [[-30, 22], [-30, -8], [-33, -46], [32, 22], [30, -8], [31, -37]]) m.add(box(3.0, 1.2, 1.0, x, G.h(x, z) + 0.6, z), 'R2', T1);
    for (const [x, z] of [[-18.4, 18], [-18.4, -16.4], [18.4, 18.4], [18.4, -14]]) m.addModel(barrelM(), mat4(x, G.h(x, z), z));
  }
  if (extra) {
    // production extras: more boardwalk props, and wash lines with laundry in the back yards
    for (const [kind, x, z, r] of WALK_PROPS) m.addModel(walkProp(kind), mat4(x, on(x, z), z, r));
    for (const [x0, z0, x1, z1] of LAUNDRY) washLine(m, G, x0, z0, x1, z1);
  }
  return m;
}

/** One extra boardwalk prop (High, Ultra), standing at its origin; the street is +x. */
function walkProp(kind: WalkProp): Model {
  const m = new Model(kind);
  const o: PartOptions = { repeat: [1, 1] };
  switch (kind) {
    case 'chair': case 'rocker':
      m.add(box(0.45, 0.05, 0.45, 0, 0.45, 0), 'R1', T1);
      m.add(box(0.05, 0.55, 0.45, -0.21, 0.75, 0), 'R1', T1);
      for (const z of [-0.2, 0.2]) m.add(box(0.42, 0.43, 0.04, 0, 0.21, z, 0, true), 'R1', T1);
      if (kind === 'rocker') for (const z of [-0.2, 0.2]) m.add(beam(V(-0.4, 0.06, z), V(0.35, 0.0, z), 0.04, 0.05), 'R1', T1);
      break;
    case 'can':
      m.add(lathe([[0.15, 0], [0.16, 0.42], [0.09, 0.52], [0.07, 0.62]], 6), 'F19', o);
      break;
    case 'sack':
      m.add(box(0.5, 0.32, 0.36, 0, 0.16, 0), 'F35', o);
      m.add(box(0.12, 0.1, 0.16, 0.27, 0.22, 0), 'F35', o);
      break;
    case 'wheel':
      // a spare wagon wheel leaning on the wall (the wall at -x)
      m.add(new THREE.CylinderGeometry(0.6, 0.6, 0.08, 12).rotateZ(Math.PI / 2 + 0.12).translate(0.05, 0.6, 0), 'R1', o);
      break;
    case 'spittoon':
      m.add(lathe([[0.1, 0], [0.15, 0.08], [0.08, 0.17], [0.12, 0.22]], 7), 'F30', o);
      break;
    case 'trunk':
      m.add(box(0.5, 0.5, 0.9, 0, 0.25, 0), 'F13d', o);
      m.add(box(0.52, 0.05, 0.92, 0, 0.4, 0), 'R5', o);
      break;
    case 'saddle':
      // a saddle on a sawhorse
      m.add(box(0.12, 0.1, 1.0, 0, 0.8, 0), 'R1', T1);
      for (const z of [-0.4, 0.4]) for (const x of [-0.2, 0.2]) m.add(beam(V(0, 0.78, z), V(x, 0, z), 0.06), 'R1', T1);
      m.add(box(0.62, 0.16, 0.5, 0, 0.93, 0), 'R24', o);
      for (const x of [-0.3, 0.3]) m.add(box(0.04, 0.45, 0.32, x, 0.7, 0), 'R24', o);
      break;
    case 'barrel':
      m.addModel(barrelM());
      break;
    case 'crate':
      m.addModel(crateM(0.7));
      break;
    case 'broom':
      // leaning on the wall (at -x)
      m.add(rod(V(0.3, 0.3, 0), V(0.03, 1.45, 0), 0.02, 4), 'R2', o);
      m.add(box(0.12, 0.35, 0.3, 0.33, 0.17, 0), 'R20', o);
      break;
  }
  return m;
}

/** A wash line (production extra): two T-posts, the sagging line at 2.2 m, laundry hanging under it
 *  (F26, cut-out, both faces). */
function washLine(m: Model, G: Ground, x0: number, z0: number, x1: number, z1: number) {
  const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len;
  const ya = G.h(x0, z0), yb = G.h(x1, z1), tie = 2.2, dip = 0.22;
  for (const [x, z, y] of [[x0, z0, ya], [x1, z1, yb]]) {
    m.add(beam(V(x, y - 0.1, z), V(x, y + 2.4, z), 0.12), 'R2', T1);
    m.add(beam(V(x - uz * 0.6, y + tie + 0.05, z + ux * 0.6), V(x + uz * 0.6, y + tie + 0.05, z - ux * 0.6), 0.08), 'R2', T1);
  }
  const a = V(x0, ya + tie, z0), b = V(x1, yb + tie, z1);
  m.add(sag(a, b, dip, 0.012, 6), 'R21', { repeat: [1, 4] });
  // the laundry: a strip whose top follows the line, 0.9 m deep, one copy of the cell every 1.6 m
  const n = 8, pos: number[] = [], uv: number[] = [], idx: number[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, y = a.y + (b.y - a.y) * t - dip * 4 * t * (1 - t) - 0.02;
    const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t, u = (t * len) / 1.6;
    pos.push(x, y, z, x, y - 0.9, z);
    uv.push(u, 0.999, u, 0);
    if (i < n) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  m.add(g, 'F26', { cutout: true });
}

/** One string's pennants: 30 opaque triangles (both faces), 0.6 m wide, 0.45 m deep, cycling F36's
 *  five colours; the tips stay at or above 6.75 m. */
function pennantString(a: THREE.Vector3, b: THREE.Vector3, dip: number, _z: number) {
  const n = BUNTING.pennants, pos: number[] = [], uv: number[] = [];
  const at = (t: number) => V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t - dip * 4 * t * (1 - t), a.z + (b.z - a.z) * t);
  for (let i = 0; i < n; i++) {
    const t0 = (i + 0.15) / n, t1 = (i + 0.85) / n, p0 = at(t0), p1 = at(t1), tip = at((t0 + t1) / 2);
    tip.y -= BUNTING.tip + 0.02;
    const k = i % 5, u0 = (k + 0.2) / 5, u1 = (k + 0.8) / 5;
    for (const [P, Q] of [[p0, p1], [p1, p0]]) {
      pos.push(P.x, P.y, P.z, tip.x, tip.y, tip.z, Q.x, Q.y, Q.z);
      uv.push(u0, 0.8, (u0 + u1) / 2, 0.2, u1, 0.8);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- Town-North

/** The water tower (LANDMARKS 2.4) at its spot, the emblem on the south (+z) face. */
function waterTower(lod: number): Model {
  const m = new Model('water-tower');
  const seg = lod === 0 ? 20 : 12, R = 3.6, tankH = 6, base = 12;
  m.add(cyl(R, R, tankH, seg, 0, base + tankH / 2, 0), 'F37', { repeat: [8, 1] });
  if (lod === 0) for (let k = 0; k < 5; k++) m.add(cyl(R + 0.05, R + 0.05, 0.12, seg, 0, base + 0.5 + k * 1.25, 0, true), 'R5', { repeat: [4, 1] });
  // the emblem (D35): a red band with cream pinstripes over ~100°, and the gold rowel, 2.4 m
  const ey = base + 3.0, eh = 1.2, ew = 2.4 / R;
  const segm = (r: number, h: number, y: number, t0: number, tl: number, n: number) => new THREE.CylinderGeometry(r, r, h, n, 1, true, t0, tl).translate(0, y, 0);
  const band = (100 * Math.PI) / 180;
  m.add(segm(R + 0.02, eh * 0.5, ey, -band / 2, band, lod === 0 ? 10 : 6), 'F13c', { repeat: [4, 1] });
  for (const dy of [-1, 1]) m.add(segm(R + 0.025, 0.07, ey + dy * (eh * 0.25 - 0.08), -band / 2, band, lod === 0 ? 10 : 6), 'F13a', { repeat: [4, 1] });
  const n = lod === 0 ? 4 : 2;
  m.add(segm(R + 0.04, eh, ey + eh / 2, -ew / 2, ew / 2, n), 'F22a');
  m.add(segm(R + 0.04, eh, ey + eh / 2, 0, ew / 2, n), 'F22b');
  m.add(segm(R + 0.04, eh, ey - eh / 2, -ew / 2, ew / 2, n), 'F22c');
  m.add(segm(R + 0.04, eh, ey - eh / 2, 0, ew / 2, n), 'F22d');
  // roof and finial
  m.add(lathe([[R + 0.35, 0], [R + 0.3, 0.15], [0.25, 1.6], [0.01, 1.7]], seg).translate(0, base + tankH, 0), 'F18', { repeat: [6, 1] });
  m.add(lathe([[0.12, 0], [0.12, 0.5], [0.2, 0.6], [0.01, 0.9]], 6).translate(0, base + tankH + 1.6, 0), 'R5', { repeat: [1, 1] });
  // the tower: four battered posts, girts, iron X-rods (LOD0)
  const P = (sx: number, sz: number, y: number) => { const s = 4.5 - (1.5 * y) / base; return V(sx * s, y, sz * s); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(beam(P(sx, sz, 0), P(sx, sz, base), 0.36), 'R1', T2);
  const lv = [0.6, 4.2, 8.1, 11.6];
  for (let l = 0; l < lv.length; l++) {
    for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const) {
      m.add(beam(P(a[0], a[1], lv[l]), P(b[0], b[1], lv[l]), 0.22), 'R1', T2);
      if (l < lv.length - 1 && lod === 0) {
        m.add(rod(P(a[0], a[1], lv[l]), P(b[0], b[1], lv[l + 1]), 0.05, 3), 'R5', { repeat: [1, 1] });
        m.add(rod(P(b[0], b[1], lv[l]), P(a[0], a[1], lv[l + 1]), 0.05, 3), 'R5', { repeat: [1, 1] });
      }
    }
  }
  m.add(box(7.8, 0.4, 7.8, 0, base - 0.2, 0), 'R1', T2);
  m.add(cyl(R + 1.0, R + 1.0, 0.12, seg, 0, base - 0.35, 0), 'R3', { repeat: [6, 1] });
  if (lod === 0) {
    for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; m.add(box(0.08, 1.0, 0.08, Math.cos(a) * (R + 0.95), base + 0.2, Math.sin(a) * (R + 0.95), 0, true), 'R1', T1); }
    m.add(cyl(R + 0.95, R + 0.95, 0.08, seg, 0, base + 0.7, 0, true), 'R1', { repeat: [6, 1] });
    const l0 = P(1, -1, 0).add(V(0.45, 0, -0.45)), l1 = P(1, -1, base).add(V(0.45, 0, -0.45));
    m.add(beam(l0.clone().add(V(-0.25, 0, -0.25)), l1.clone().add(V(-0.25, 0, -0.25)), 0.08), 'R1', T1);
    m.add(beam(l0.clone().add(V(0.25, 0, 0.25)), l1.clone().add(V(0.25, 0, 0.25)), 0.08), 'R1', T1);
  }
  // the spout, swung north over the track and stowed raised (mouth 7.0 m), its chain and pulley
  const s0 = V(0, base + 0.3, -R + 0.4), s1 = V(0, 7.0, -11.5);
  m.add(rod(s0, s1, 0.32, lod === 0 ? 10 : 6), 'R5', { repeat: [1, 2] });
  m.add(lathe([[0.32, 0], [0.45, -0.6], [0.48, -0.9]], 8).translate(s1.x, s1.y, s1.z), 'R5', { repeat: [1, 1] });
  if (lod === 0) m.add(rod(V(0, base + tankH - 0.2, -R), V(0, 8.95, -8.5), 0.025, 3), 'R21', { repeat: [1, 4] });
  m.add(box(0.5, 0.7, 0.5, 0, base + tankH + 0.1, -R - 0.2), 'R5', T1);
  return m;
}

/** The depot (lm/kit.ts depot()), track side +z in its own frame (turned to face north). */
function depotM(lod: number): Model {
  const m = new Model('depot');
  const { L, D, H } = DEPOT;
  m.add(box(L, H, D, 0, H / 2, 0, 0, true), 'F1', T2);
  for (const g of roofSheets(D, 2.2, L, 0.15, 0, H, 0, 0.3)) m.add(g.rotateY(Math.PI / 2), 'F3', T2);
  const tri = extrude([[-D / 2, 0], [D / 2, 0], [0, 2.2]], 0.2).rotateY(Math.PI / 2);
  for (const sx of [-1, 1]) m.add(tri.clone().translate(sx * (L / 2 - 0.1), H, 0), 'F1', T2);
  // gable boards: two painted bands, no name (LANDMARKS 3.4)
  for (const sx of [-1, 1]) { m.add(box(0.05, 0.18, 2.6, sx * (L / 2 + 0.02), H + 0.8, 0), 'F13c', T1); m.add(box(0.05, 0.18, 2.6, sx * (L / 2 + 0.02), H + 0.5, 0), 'F13a', T1); }
  const cg = new THREE.BoxGeometry(L + 2, 0.15, 4.6); cg.rotateX(0.14).translate(0, H + 0.1, D / 2 + 2.2); m.add(cg, 'F3', T2);
  if (lod === 0) for (let k = 0; k <= 8; k++) m.add(beam(V(-L / 2 + k * (L / 8), H - 1.4, D / 2), V(-L / 2 + k * (L / 8), H + 0.1, D / 2 + 1.6), 0.14), 'F13d', T1);
  // the operator's bay window and the semaphore mast (red arm, its lamp)
  m.add(box(3, 3.2, 1.2, 2, 1.9, D / 2 + 0.6), 'F1', T2);
  m.add(box(2.6, 1.5, 0.04, 2, 2.2, D / 2 + 1.22), 'F14', { glow: WINDOW_GLOW });
  m.add(box(0.2, 9, 0.2, 2, 4.5, D / 2 + 1.0), 'F2', T2);
  m.add(box(0.05, 0.25, 1.6, 2.0, 8.0, D / 2 + 1.8), 'F32', T1);
  m.add(box(0.2, 0.2, 0.12, 2.0, 8.0, D / 2 + 1.1), 'F40', { glow: '#ff3a2a' });
  for (let k = 0; k < 7; k++) {
    const x = -L / 2 + 2.5 + k * 4;
    if (Math.abs(x - 2) < 2) continue;
    m.add(box(1.2, 2.0, 0.04, x, 2.0, D / 2 + 0.02), k % 3 === 1 ? 'F16' : 'F14', k % 3 === 1 ? {} : townHash(x, 7) < 0.5 ? { glow: WINDOW_GLOW } : {});
  }
  // the street side (-z in its frame): windows and a door, so its back isn't a blank wall
  for (let k = 0; k < 6; k++) {
    const x = -L / 2 + 3 + k * 4.8;
    m.add(box(1.2, k === 2 ? 2.4 : 1.6, 0.04, x, k === 2 ? 1.2 : 2.0, -D / 2 - 0.02), k === 2 ? 'F16' : 'F15', k !== 2 && townHash(x, 3) < 0.4 ? { glow: LACE_GLOW } : {});
  }
  // the plain clock: a face with tick marks, no numerals
  if (lod === 0) m.add(wheelAt(0.45, 0.08, 10, -6, H - 0.7, D / 2 + 0.06), 'F13a', { repeat: [1, 1] });
  // platform: 100 x 4.6 x 0.9 m, grey boards; lanterns under the canopy (DEPOT_LANTERNS)
  m.add(box(100, 0.9, 4.6, 0, 0.45, D / 2 + 2.3), 'F38', T2);
  for (const x of [-11, 0, 11]) {
    m.add(rod(V(x, H + 0.05, D / 2 + 2.4), V(x, 3.95, D / 2 + 2.4), 0.02, 3), 'R5', { repeat: [1, 1] });
    m.add(box(0.26, 0.38, 0.26, x, 3.6, D / 2 + 2.4), 'F40', { glow: LAMP_GLOW });
  }
  if (lod === 0) {
    // baggage carts, mail sacks, a bench
    for (const x of [-30, 22]) {
      m.add(box(2.4, 0.15, 1.2, x, 1.55, D / 2 + 2.5), 'R3', T2);
      for (const dx of [-0.9, 0.9]) for (const dz of [-0.55, 0.55]) m.add(wheelAt(0.35, 0.08, 8, x + dx, 1.25, D / 2 + 2.5 + dz), 'R5', { repeat: [1, 1] });
      m.add(box(0.8, 0.5, 0.7, x - 0.4, 1.9, D / 2 + 2.5), 'F35', { repeat: [1, 1] });
    }
    m.add(box(0.45, 0.45, 2.0, -9, 1.12, D / 2 + 1.0), 'R1', T2);
  }
  return m;
}

function townNorth(track: Track, lod: number): Model {
  const m = new Model(`town-north-${lod}`);
  const G = groundOf(track), h = (x: number, z: number) => G.h(x, z);
  const wt = PLACE.waterTower;
  m.addModel(waterTower(lod), mat4(wt.x, h(wt.x, wt.z), wt.z));
  const dg = Math.min(h(DEPOT.x - 15, DEPOT.z), h(DEPOT.x + 15, DEPOT.z));
  m.addModel(depotM(lod), mat4(DEPOT.x, dg, DEPOT.z, Math.PI));
  m.add(box(DEPOT.L, 0.6, DEPOT.D, DEPOT.x, dg - 0.25, DEPOT.z, 0, true), 'F10', T2);
  // the siding: ballast with ties, two rails, a buffer stop, cordwood and a water column
  const sx = (SIDING.x0 + SIDING.x1) / 2, sl = SIDING.x1 - SIDING.x0, sy = h(sx, SIDING.z) + 0.15;
  m.add(box(sl, 0.3, 3.2, sx, sy, SIDING.z), 'R4', { tile: [1.8, 3.2] });
  for (const dz of [-0.46, 0.46]) m.add(box(sl, 0.14, 0.08, sx, sy + 0.22, SIDING.z + dz, 0, true), 'R5', T1);
  m.add(box(0.6, 1.2, 2.4, SIDING.x1 + 0.3, sy + 0.6, SIDING.z), 'R1', T2);
  if (lod === 0) {
    m.add(box(6, 1.6, 2.0, 170, h(170, -247) + 0.8, -247), 'R2', T1);
    m.add(box(4, 1.2, 2.0, 162, h(162, -247) + 0.6, -247), 'R2', T1);
    const wc = V(128, h(128, -237.5), -237.5);
    m.add(cyl(0.22, 0.25, 4.2, 8, wc.x, wc.y + 2.1, wc.z, true), 'R5', { repeat: [1, 2] });
    m.add(rod(V(wc.x, wc.y + 4.0, wc.z), V(wc.x, wc.y + 4.0, wc.z - 2.4), 0.14, 6), 'R5', { repeat: [1, 1] });
  }
  return m;
}

// ---------------------------------------------------------------- West: windmill and stockyards

function windmillM(lod: number): Model {
  const m = new Model('windmill');
  const H = 10.6;
  const P = (sx: number, sz: number, y: number) => { const s = 2.2 - (1.75 * y) / H; return V(sx * s, y, sz * s); };
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.add(beam(P(sx, sz, 0), P(sx, sz, H), 0.2), 'R2', T2);
  for (const y of [0.4, 3.8, 7.2, 10.4]) for (const [a, b] of [[[-1, -1], [1, -1]], [[1, -1], [1, 1]], [[1, 1], [-1, 1]], [[-1, 1], [-1, -1]]] as const) m.add(beam(P(a[0], a[1], y), P(b[0], b[1], y), 0.12), 'R2', T2);
  m.add(box(1.4, 0.12, 1.4, 0, H + 0.1, 0), 'R3', T1);
  m.add(box(1.1, 0.5, 0.5, 0.1, H + 0.7, 0), 'R5', T1);
  // the wheel (18 blades between two iron rings) faces the wind from 250°: its tail points ENE
  const nb = lod === 0 ? 18 : 9;
  for (let k = 0; k < nb; k++) {
    const a = (k / nb) * Math.PI * 2;
    const g = new THREE.BoxGeometry(0.03, 1.25, 0.32); g.rotateY(0.45).translate(0, 1.15, 0).rotateX(a).translate(0.8, H + 0.75, 0);
    m.add(g, 'F12', T1);
  }
  m.add(new THREE.TorusGeometry(1.75, 0.04, 3, lod === 0 ? 18 : 10).rotateY(Math.PI / 2).translate(0.8, H + 0.75, 0), 'R5', { repeat: [1, 1] });
  if (lod === 0) m.add(new THREE.TorusGeometry(0.6, 0.04, 3, 10).rotateY(Math.PI / 2).translate(0.8, H + 0.75, 0), 'R5', { repeat: [1, 1] });
  m.add(beam(V(-0.3, H + 0.75, 0), V(-2.6, H + 0.9, 0), 0.08), 'R5', T1);
  m.add(box(1.6, 1.0, 0.04, -2.9, H + 1.0, 0), 'F12', T1);
  m.add(rod(V(0.1, H, 0), V(0.1, 0, 0), 0.03, 3), 'R5', { repeat: [1, 1] });
  // the galvanized stock tank (tin) and its water
  m.add(cyl(3, 3, 1, lod === 0 ? 20 : 10, 4.5, 0.5, 0, true), 'F19', { repeat: [6, 0.5] });
  m.add(cyl(2.95, 2.95, 0.05, lod === 0 ? 20 : 10, 4.5, 0.85, 0), 'F13b', { repeat: [1, 1] });
  if (lod === 0) m.add(box(3, 0.5, 0.7, 4.5, 0.25, 3.6), 'R3', T2);
  return m;
}

function west(track: Track, lod: number): Model {
  const m = new Model(`west-${lod}`);
  const G = groundOf(track);
  const wm = PLACE.windmill;
  // turned so the wheel (its local +x) faces the wind from 250°: the tail points ENE
  const wind = (250 * Math.PI) / 180, toward: [number, number] = [Math.sin(wind), -Math.cos(wind)];
  m.addModel(windmillM(lod), mat4(wm.x, G.h(wm.x, wm.z), wm.z, Math.atan2(-toward[1], toward[0])));
  // the pens: three columns by three rows, 4-5 m alleys between them
  const step = lod === 0 ? 2.4 : 4.8, rails = lod === 0 ? 3 : 2;
  for (const [x0, x1] of PEN_COLS) for (const [z0, z1] of PEN_ROWS) {
    // a gate gap on each pen's alley side
    const gx = (x0 + x1) / 2;
    fence(m, G, [[gx - 1.6, z0], [x0, z0], [x0, z1], [x1, z1], [x1, z0], [gx + 1.6, z0]], step, 1.6, rails);
  }
  if (lod === 0) {
    for (const [x, z] of PEN_TROUGHS) m.addModel(troughM(), mat4(x, G.h(x, z), z, 0.2));
    // a hay rack and the loading platform on the west side
    const [hx, hz] = HAY_RACK;
    m.add(box(4, 1.4, 1.2, hx, G.h(hx, hz) + 0.7, hz), 'R1', T2);
    m.add(box(3.6, 0.6, 1.0, hx, G.h(hx, hz) + 1.4, hz), 'R20', T1);
    m.add(box(6, 1.2, 4, PENS.x0 - 3, G.h(PENS.x0 - 3, -48) + 0.6, -48), 'R3', T2);
  }
  return m;
}

// ---------------------------------------------------------------- Church and Boot Hill

/** The church (lm/kit.ts church()): nave along z, the tower end at -z facing north. */
function churchM(lod: number): Model {
  const m = new Model('church');
  const w = 10, L = 20, wh = 4.5, rise = 5 * Math.tan((40 * Math.PI) / 180);
  m.add(box(w, wh, L, 0, wh / 2, 0, 0, true), 'F2', T2);
  for (const g of roofSheets(w, rise, L, 0.16, 0, wh, 0, 0.45)) m.add(g, 'F18', T2);
  const gt = extrude([[-w / 2, 0], [w / 2, 0], [0, rise]], 0.25);
  m.add(gt.clone().translate(0, wh, L / 2 - 0.12), 'F2', T2);
  m.add(gt.clone().translate(0, wh, -L / 2 + 0.12), 'F2', T2);
  // the lancets: lit at night (100 %, CITY.md §8.5)
  for (const sx of [-1, 1]) for (let k = 0; k < 4; k++) {
    const z = -6 + k * 4.5;
    m.add(box(0.06, 2.2, 1.0, sx * (w / 2 + 0.02), 2.3, z), 'F15', { glow: CHURCH_GLOW });
    m.add(extrude([[-0.5, 0], [0.5, 0], [0, 0.7]], 0.06).rotateY(Math.PI / 2).translate(sx * (w / 2 + 0.02), 3.4, z), 'F15', { glow: CHURCH_GLOW, repeat: [1, 0.3] });
  }
  const tz = -L / 2 - 1.6;
  m.add(box(3.2, 12, 3.2, 0, 6, tz, 0, true), 'F2', T2);
  m.add(box(1.4, 2.6, 0.06, 0, 1.3, tz - 1.62), 'F16');
  m.add(extrude([[-0.7, 0], [0.7, 0], [0, 0.8]], 0.06).translate(0, 2.6, tz - 1.62), 'F13d', T1);
  m.add(box(0.8, 1.6, 0.06, 0, 7.6, tz - 1.62), 'F15', { glow: CHURCH_GLOW });
  for (const [px, pz] of [[-1.4, -1.4], [1.4, -1.4], [1.4, 1.4], [-1.4, 1.4]]) m.add(box(0.35, 2, 0.35, px, 13, tz + pz, 0, true), 'F2', T2);
  m.add(box(3.5, 0.3, 3.5, 0, 12.05, tz), 'F2', T2);
  m.add(box(3.6, 0.35, 3.6, 0, 14.1, tz), 'F2', T2);
  if (lod === 0) m.add(lathe([[0.45, 0], [0.5, 0.7], [0.12, 0.8]], 8).translate(0, 12.4, tz), 'F30', { repeat: [1, 1] });
  m.add(new THREE.ConeGeometry(2.0, 4.0, 4, 1, true).rotateY(Math.PI / 4).translate(0, 16.3, tz), 'F18', { repeat: [3, 2] });
  m.add(box(0.08, 0.9, 0.08, 0, 18.6, tz), 'R5', T1);
  m.add(box(0.5, 0.08, 0.08, 0, 18.75, tz), 'R5', T1);
  m.add(box(3.6, 0.3, 1.2, 0, 0.15, tz - 2.2), 'F10', T2);
  // a stovepipe and a side porch (production)
  if (lod === 0) {
    m.add(cyl(0.14, 0.14, 1.6, 6, 3.0, wh + rise * 0.4 + 0.6, 6, true), 'R5', { repeat: [1, 1] });
    m.add(box(2.4, 0.2, 2.0, w / 2 + 1.0, 0.1, 4), 'R3', T2);
    m.add(box(0.06, 2.4, 1.0, w / 2 + 0.03, 1.2, 4), 'F16');
  }
  return m;
}

function church(track: Track, lod: number): Model {
  const m = new Model(`church-${lod}`);
  const G = groundOf(track);
  const c = PLACE.church;
  const cg = Math.min(G.h(c.x - 5, c.z - 10), G.h(c.x + 5, c.z + 10), G.h(c.x, c.z - 12));
  m.addModel(churchM(lod), mat4(c.x, cg + 0.3, c.z));
  m.add(box(10.4, 0.7, 23.6, c.x, cg - 0.05, c.z - 1.6, 0, true), 'F10', T2);
  // the yard's picket fence (cut-out), the gate gap on the north side, no overhead frame
  const { x0, x1, z0, z1 } = CHURCH_YARD;
  const runs: [number, number, number, number][] = [[x0, z0, c.x - 1.6, z0], [c.x + 1.6, z0, x1, z0], [x1, z0, x1, z1], [x1, z1, x0, z1], [x0, z1, x0, z0]];
  for (const [ax, az, bx, bz] of runs) {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / 2.5));
    for (let k = 0; k < n; k++) {
      const t0 = k / n, t1 = (k + 1) / n;
      const pa = V(ax + (bx - ax) * t0, 0, az + (bz - az) * t0), pb = V(ax + (bx - ax) * t1, 0, az + (bz - az) * t1);
      const ya = G.h(pa.x, pa.z), yb = G.h(pb.x, pb.z);
      const g = new THREE.PlaneGeometry(pa.distanceTo(pb), 1.1);
      g.rotateY(-Math.atan2(pb.z - pa.z, pb.x - pa.x)).translate((pa.x + pb.x) / 2, (ya + yb) / 2 + 0.55, (pa.z + pb.z) / 2);
      m.add(g, 'F25', lod === 0 ? { tile: [1.2, 1.1], cutout: true } : { tile: [1.2, 1.1] });
      if (lod === 0) m.add(box(0.1, 1.3, 0.1, pa.x, ya + 0.6, pa.z, 0, true), 'F2', T1);
    }
  }
  // Boot Hill: 36 plain crosses in loose rows following the knoll, some leaning up to 8°, all
  // within 22 m of its centre; a broken picket fence, a low gate (two posts, no crossbar); the dead tree
  const bh = BOOT_HILL;
  let k = 0;
  for (let row = 0; row < 6; row++) for (let i = 0; i < 6; i++, k++) {
    const r1 = townHash(row * 7 + 1, i * 3 + 2), r2 = townHash(i * 5 + 3, row * 11 + 4);
    const x = bh.x - 12 + i * 4.6 + (r1 - 0.5) * 1.6, z = bh.z - 12 + row * 4.4 + (r2 - 0.5) * 1.4;
    if (Math.hypot(x - bh.x, z - bh.z) > bh.r - 2) continue;
    const lean = ((r1 - 0.5) * 16 * Math.PI) / 180, y = G.h(x, z);
    const cm = new Model('cross');
    if (lod === 0) {
      cm.add(box(0.1, 1.3, 0.06, 0, 0.55, 0), 'R2', T1);
      cm.add(box(0.1, 0.08, 0.6, 0, 0.9, 0), 'R2', T1);
    } else {
      // far away: the cross as flat boards seen from either side
      for (const back of [false, true]) {
        cm.add(panelZ(0.1, 1.3, 0, 0.55, 0, back).rotateY(Math.PI / 2), 'R2', T1);
        cm.add(panelZ(0.6, 0.08, 0, 0.9, 0, back).rotateY(Math.PI / 2), 'R2', T1);
      }
    }
    const mat = mat4(x, y - 0.1, z, (r2 - 0.5) * 0.5).multiply(new THREE.Matrix4().makeRotationX(lean));
    m.addModel(cm, mat);
    if (lod === 0 && k % 3 === 0) m.add(box(0.8, 0.25, 1.8, x, y + 0.05, z + 1.1), 'R19', T1); // a low mound
  }
  // the broken fence: segments of a ring at 20 m, gaps here and there; the gate faces the town (north)
  for (let a = 0; a < 360; a += 12) {
    if (townHash(a, 3) < 0.3 || (a >= 264 && a <= 276)) continue;
    const a0 = (a * Math.PI) / 180, a1 = ((a + 10) * Math.PI) / 180, r = bh.r - 1.5;
    const pa = V(bh.x + Math.cos(a0) * r, 0, bh.z + Math.sin(a0) * r), pb = V(bh.x + Math.cos(a1) * r, 0, bh.z + Math.sin(a1) * r);
    const ya = G.h(pa.x, pa.z), yb = G.h(pb.x, pb.z);
    const g = new THREE.PlaneGeometry(pa.distanceTo(pb), 0.9);
    g.rotateY(-Math.atan2(pb.z - pa.z, pb.x - pa.x)).translate((pa.x + pb.x) / 2, (ya + yb) / 2 + 0.4, (pa.z + pb.z) / 2);
    m.add(g, 'F25', lod === 0 ? { tile: [1.2, 0.9], cutout: true } : { tile: [1.2, 0.9] });
  }
  for (const a of [262, 278]) { const t = (a * Math.PI) / 180, x = bh.x + Math.cos(t) * (bh.r - 1.5), z = bh.z + Math.sin(t) * (bh.r - 1.5); m.add(box(0.14, 1.2, 0.14, x, G.h(x, z) + 0.55, z, 0, true), 'R2', T1); }
  {
    const tx = bh.x + 6, tz = bh.z + 4, ty = G.h(tx, tz) - 0.1;
    const t = (a: [number, number, number], b: [number, number, number], w: number) => m.add(beam(V(tx + a[0], ty + a[1], tz + a[2]), V(tx + b[0], ty + b[1], tz + b[2]), w), 'R22', T1);
    t([0, 0, 0], [0.4, 3.2, 0.2], 0.32);
    t([0.4, 3.2, 0.2], [1.8, 4.6, 0.8], 0.14); t([0.3, 2.6, 0.1], [-1.4, 3.9, -0.5], 0.14);
    t([0.4, 3.2, 0.2], [0.2, 5.0, -0.7], 0.14); t([1.8, 4.6, 0.8], [2.6, 4.9, 0.4], 0.1);
  }
  // Church Corner's six lamps
  for (const l of churchLamps()) {
    const [dx, dz] = armDir(l);
    m.addModel(lamp(lod), mat4(l.x, G.h(l.x, l.z), l.z, Math.atan2(-dz, dx)));
  }
  return m;
}

// ---------------------------------------------------------------- the cattle (Tier 1b; LANDMARKS 3.9)

/** The neck's pivot (the head and horns turn about z through it) and the tail's root, in the steer's
 *  frame: body along +x, standing on y 0. */
export const COW_NECK = V(0.62, 1.2, 0);
export const COW_TAIL = V(-0.82, 1.18, 0);
/** aPart: 0 body and legs, 1 neck and head, 2 horns (untinted), 3 tail. */
const COW_PARTS = 4;

/** One longhorn, about 116 triangles (§9.7: about 120): the atlas's hide cell R28 (tinted per
 *  instance) and cream horns spanning 1.8 m. Exported for the selftest. */
export function cowGeometry(): THREE.BufferGeometry {
  const parts: Model[] = [];
  for (let k = 0; k < COW_PARTS; k++) parts.push(new Model(`cow-${k}`));
  const hide: PartOptions = { tile: [1.2, 1.2] };
  // body: a six-sided barrel, a touch narrower than deep
  parts[0].add(new THREE.CylinderGeometry(0.4, 0.44, 1.55, 6).rotateZ(Math.PI / 2).scale(1, 1, 0.82).translate(-0.05, 1.08, 0), 'R28', hide);
  for (const [x, s] of [[0.5, -1], [0.5, 1], [-0.56, -1], [-0.56, 1]] as const) parts[0].add(beam(V(x, 0.86, s * 0.19), V(x + 0.02, 0, s * 0.18), 0.12), 'R28', hide);
  // neck and head, hanging a little forward
  parts[1].add(beam(V(0.58, 1.2, 0), V(0.92, 1.2, 0), 0.32, 0.28), 'R28', hide);
  parts[1].add(beam(V(0.86, 1.24, 0), V(1.24, 0.94, 0), 0.26, 0.2, false), 'R28', hide);
  // horns: out, then up and forward, tips 0.9 m from the middle
  for (const s of [-1, 1]) {
    parts[2].add(beam(V(0.96, 1.26, s * 0.08), V(1.0, 1.32, s * 0.58), 0.065), 'F13a', { repeat: [1, 1] });
    parts[2].add(beam(V(1.0, 1.32, s * 0.58), V(1.1, 1.5, s * 0.9), 0.045), 'F13a', { repeat: [1, 1] });
  }
  // tail
  parts[3].add(beam(COW_TAIL, V(-0.86, 0.45, 0), 0.05), 'R28', hide);
  const geos = parts.map((m, k) => {
    const g = m.bake().opaque;
    g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(g.getAttribute('position').count).fill(k), 1));
    return g;
  });
  const out = mergeGeometries(geos, false);
  for (const g of geos) g.dispose();
  out.name = 'wildwest-cow';
  return out;
}

/** The idle motion, shared by the colour and shadow programs: per steer (aCow.x its phase), the head
 *  bobs, and now and then goes down to graze for a while; the tail swishes. Only uTime moves. */
const COW_VERT_DECL = `
attribute float aPart;
attribute vec4 aCow;
uniform float uTime;
float wwCowHead() {
  float t = uTime + aCow.x * 97.0;
  float graze = smoothstep(0.15, 0.75, sin(t * 0.09 + aCow.x * 6.2832));
  return -0.95 * graze + mix(0.07 * sin(t * 1.6), 0.05 * sin(t * 2.6), graze);
}
vec3 wwCowMove(vec3 p) {
  if (aPart > 0.5 && aPart < 2.5) {
    float a = wwCowHead(), c = cos(a), s = sin(a);
    vec2 d = p.xy - vec2(${COW_NECK.x.toFixed(3)}, ${COW_NECK.y.toFixed(3)});
    p.xy = vec2(${COW_NECK.x.toFixed(3)}, ${COW_NECK.y.toFixed(3)}) + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  } else if (aPart > 2.5) {
    float a = 0.35 * sin(uTime * 2.1 + aCow.x * 40.0) * smoothstep(-0.2, 0.6, sin(uTime * 0.4 + aCow.x * 9.0)), c = cos(a), s = sin(a);
    vec2 d = p.yz - vec2(${COW_TAIL.y.toFixed(3)}, 0.0);
    p.yz = vec2(${COW_TAIL.y.toFixed(3)}, 0.0) + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
  }
  return p;
}
vec3 wwCowTurn(vec3 n) {
  if (aPart > 0.5 && aPart < 2.5) { float a = wwCowHead(), c = cos(a), s = sin(a); n.xy = vec2(c * n.x - s * n.y, s * n.x + c * n.y); }
  return n;
}`;

function cowVertex(sh: { uniforms: Record<string, THREE.IUniform>; vertexShader: string }, uTime: THREE.IUniform<number>, colour: boolean) {
  sh.uniforms.uTime = uTime;
  let v = sh.vertexShader.replace('#include <common>', `#include <common>\n${COW_VERT_DECL}${colour ? '\nattribute vec3 aHide;\nvarying vec3 vCowTint;\nvarying vec4 vCowSpot;' : ''}`);
  v = v.replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed = wwCowMove(transformed);');
  if (colour) {
    v = v.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = wwCowTurn(objectNormal);');
    // the horns keep their cream; the white hides get brown patches (from the steer's own frame)
    v = v.replace('#include <uv_vertex>', `#include <uv_vertex>
  vCowTint = (aPart > 1.5 && aPart < 2.5) ? vec3(1.0) : aHide;
  vCowSpot = vec4(position, (aPart > 1.5 && aPart < 2.5) ? 0.0 : aCow.y);`);
  }
  sh.vertexShader = v;
}

/** The cattle's material: ww.arch's atlas program plus the motion, the hide tint and the patches. */
export function cowMaterial(map: THREE.Texture, uLights: THREE.IUniform<number>, uTime: THREE.IUniform<number>) {
  const mat = new THREE.MeshStandardMaterial({ map, roughness: 0.9, metalness: 0 });
  mat.name = 'ww.cattle';
  mat.onBeforeCompile = (sh) => {
    patchShader(sh, 'arch', uLights);
    cowVertex(sh, uTime, true);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vCowTint;\nvarying vec4 vCowSpot;')
      .replace('#include <color_fragment>', `#include <color_fragment>
  float wwPatch = sin(vCowSpot.x * 4.1 + vCowSpot.w * 31.0) * sin(vCowSpot.z * 7.3 + vCowSpot.y * 3.7 + vCowSpot.w * 17.0);
  float wwSpot = step(0.001, vCowSpot.w) * smoothstep(0.12, 0.26, wwPatch);
  diffuseColor.rgb *= vCowTint * mix(vec3(1.0), vec3(0.36, 0.25, 0.19), wwSpot);`);
  };
  mat.customProgramCacheKey = () => 'ww.cattle';
  return mat;
}

export function cowDepth(uTime: THREE.IUniform<number>) {
  const mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
  mat.name = 'ww.cattle-depth';
  mat.onBeforeCompile = (sh) => cowVertex(sh, uTime, false);
  mat.customProgramCacheKey = () => 'ww.cattle-depth';
  return mat;
}

/** The herd for a preset (0 Low .. 3 Ultra) as one InstancedMesh, standing on the track's ground.
 *  Exported for the selftest (no WebGL needed). */
export function cattleMesh(track: Track, preset: number, mat: THREE.Material): THREE.InstancedMesh {
  const herd = cattle().slice(0, CATTLE_COUNT[Math.max(0, Math.min(3, preset))]);
  const geo = cowGeometry();
  const im = new THREE.InstancedMesh(geo, mat, herd.length);
  const hide = new Float32Array(herd.length * 3), info = new Float32Array(herd.length * 4);
  const base = new THREE.Color('#d9cbb2'), c = new THREE.Color();
  const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = V(0, 1, 0), sc = V(1, 1, 1), at = V(0, 0, 0);
  herd.forEach((s, k) => {
    // the lowest ground under the steer, so no hoof floats on the pens' slight slope
    const y = Math.min(track.terrainHeight(s.x, s.z), track.terrainHeight(s.x + 0.6, s.z), track.terrainHeight(s.x - 0.6, s.z), track.terrainHeight(s.x, s.z + 0.6), track.terrainHeight(s.x, s.z - 0.6)) - 0.04;
    sc.setScalar(s.scale);
    mtx.compose(at.set(s.x, y, s.z), q.setFromAxisAngle(up, s.yaw), sc);
    im.setMatrixAt(k, mtx);
    c.set(HIDES[s.hide]);
    hide.set([c.r / base.r, c.g / base.g, c.b / base.b], k * 3);
    // aCow: phase, patches (white hides only: > 0 turns them on), unused
    info.set([s.phase, s.hide === 1 ? 0.55 + s.phase * 0.4 : 0, 0, 0], k * 4);
  });
  geo.setAttribute('aHide', new THREE.InstancedBufferAttribute(hide, 3));
  geo.setAttribute('aCow', new THREE.InstancedBufferAttribute(info, 4));
  im.instanceMatrix.needsUpdate = true;
  im.computeBoundingSphere();
  im.computeBoundingBox();
  im.name = 'wildwest-cattle';
  im.receiveShadow = true;
  im.castShadow = false;
  return im;
}

/** The cattle extra: one draw; High and Ultra cast shadows (through a depth program with the same
 *  motion); hidden beyond 2.5 x the town's LOD0 radius. update() writes two uniforms, nothing else. */
export function cattleExtra(track: Track, ctx: ExtrasContext): CityExtra {
  const pi = Math.max(0, presetIndex(ctx.preset));
  const mats = wwMaterials(ctx.preset);
  const uTime: THREE.IUniform<number> = { value: 0 };
  const mat = cowMaterial(mats.arch.map!, mats.uLights, uTime);
  const depth = cowDepth(uTime);
  const im = cattleMesh(track, pi, mat);
  im.customDepthMaterial = depth;
  const shadowOk = pi >= 2;
  im.castShadow = ctx.shadows && shadowOk;
  const cx = (PENS.x0 + PENS.x1) / 2, cz = (PENS.z0 + PENS.z1) / 2, far = NEAR.town[pi] * 2.5;
  return {
    object: im,
    update(time: number, atm: Atmosphere, camera: THREE.Camera) {
      uTime.value = time;
      mats.uLights.value = atm.lights;
      const p = camera.position;
      im.visible = Math.hypot(p.x - cx, p.z - cz) < far;
    },
    setShadows(on: boolean) { im.castShadow = on && shadowOk; },
    dispose() {
      im.geometry.dispose();
      im.dispose();
      mat.dispose();
      depth.dispose();
      mats.release();
    },
  };
}

// ---------------------------------------------------------------- the extras

export interface TownModels { main: Model[]; north: Model[]; west: Model[]; church: Model[] }

/** Every town zone's levels (LOD0, LOD1) for a route and preset (0 Low .. 3 Ultra). */
export function townModels(track: Track, preset: number): TownModels {
  const lods = [0, 1];
  return {
    main: lods.map((l) => townMain(track, l, preset)),
    north: lods.map((l) => townNorth(track, l)),
    west: lods.map((l) => west(track, l)),
    church: lods.map((l) => church(track, l)),
  };
}

export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  if (track.def.city !== 'wildwest') return [];
  const pi = Math.max(0, presetIndex(ctx.preset));
  const t = townModels(track, pi);
  return [
    zone({ id: 'wildwest-zone-town-main', lods: t.main, near: NEAR.town, shadows: 'lod0' }, ctx),
    zone({ id: 'wildwest-zone-town-north', lods: t.north, near: NEAR.town, shadows: 'lod0' }, ctx),
    zone({ id: 'wildwest-zone-west', lods: t.west, near: NEAR.town, shadows: 'lod0' }, ctx),
    zone({ id: 'wildwest-zone-church', lods: t.church, near: NEAR.town, shadows: 'lod0' }, ctx),
    cattleExtra(track, ctx),
  ];
}
