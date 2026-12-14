// The waterfront (CITY.md 7.1-7.4, LANDMARKS 5.2 and 5.11-5.14): the clock pier and its campanile,
// the five finger piers, the yacht club on the west mole, the sea-lion float, the turntable and its
// parked tram, the canal bridge (fixed) and the slip's drawbridge (both dressed spans: no engine pillars,
// so their decks, girders, abutments and heel pits carry the road here), and the harbour lights.
// One district (L0 within 0.9 D1: a hero), plus the skyline's districts from skyline.ts.
//
// No lettering anywhere: the clock faces carry bar marks, the piers no numbers, the tram no boards.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { QualityPreset } from '../../../render/quality';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { bayHeight } from '../region';
import { LM, WATERFRONT } from '../places';
import { Kit, at, arc, type V3 } from './kit';
import { ATLAS_CELL } from './atlas';
import type { DistrictDef } from './district';
import { glowFor, type Glow } from './glow';
import { skylineExtras, AIR_RED, AIR_BLINK } from './skyline';

const C = ATLAS_CELL;
const BRICK = '#9a5040', BRICK_DK = '#7a3d31', STONE = '#cdbfa6', SLATE = '#59606a', COPPER = '#6f9c8a',
  CONC = '#c4bcae', WHITE = '#efece4', TIMBER = '#7b6650', IRON = '#2f3438', STEEL = '#6a7f8a',
  CREAM = '#efe3c2', GREEN = '#2f5d46', FACE = '#fff1d8', LAMP = '#ffc48a', GLASS = '#3b4352';
const QUARTER = [0, Math.PI / 2, Math.PI, -Math.PI / 2];

/** A box with its base at y0. */
function sb(k: Kit, x: number, y0: number, z: number, w: number, h: number, d: number, bottom = false) {
  return k.box(x, y0 + h / 2, z, w, h, d, 0, bottom);
}

/** A hipped roof w (x) by d (z) standing at y, h tall, its ridge (`ridge` long) along the longer side. */
function hip(k: Kit, x: number, y: number, z: number, w: number, d: number, h: number, ridge = 0) {
  if (d > w) { k.transform(at(x, y, z, Math.PI / 2)); hip(k, 0, 0, 0, d, w, h, ridge); k.transform(null); return; }
  const hw = w / 2, hd = d / 2, r = Math.min(ridge, w) / 2;
  const b0: V3 = [x - hw, y, z - hd], b1: V3 = [x + hw, y, z - hd], b2: V3 = [x + hw, y, z + hd], b3: V3 = [x - hw, y, z + hd];
  const r0: V3 = [x - r, y + h, z], r1: V3 = [x + r, y + h, z];
  if (r > 0) { k.quad(b1, b0, r0, r1); k.quad(b3, b2, r1, r0); } else { k.poly([b1, b0, r0]); k.poly([b3, b2, r0]); }
  k.poly([b2, b1, r1]);
  k.poly([b0, b3, r0]);
}

/** A flat regular polygon in the local x/y plane facing local +z, at local depth z. */
function disc(k: Kit, r: number, z: number, n: number) {
  const pts: V3[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push([Math.cos(a) * r, Math.sin(a) * r, z]); }
  k.poly(pts);
}

/** A flat regular polygon facing up at y. */
function lid(k: Kit, x: number, y: number, z: number, r: number, n: number) {
  const pts: V3[] = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2; pts.push([x + Math.sin(a) * r, y, z + Math.cos(a) * r]); }
  k.poly(pts);
}

/** A strip in the local x/y plane facing +z: from radius r0 to r1 along clock angle a, w wide. */
function bar(k: Kit, a: number, r0: number, r1: number, w: number, z: number) {
  const ux = Math.sin(a), uy = Math.cos(a), px = (uy * w) / 2, py = (-ux * w) / 2;
  k.quad([ux * r0 - px, uy * r0 - py, z], [ux * r0 + px, uy * r0 + py, z], [ux * r1 + px, uy * r1 + py, z], [ux * r1 - px, uy * r1 - py, z]);
}

// ------------------------------------------------------------------ the clock pier

export const CAMPANILE = { x: LM.campanile.x, y: LM.campanile.y, z: LM.campanile.z, top: 65.2, faceY: LM.campanile.y + 47.8 };

/** The clock pier: the deck on piles, the long shed, and the campanile (top y 65.2). */
export function clockPier(k: Kit, lod: 0 | 1, glow: Glow | null) {
  const { x: X, y: Y, z: Z } = CAMPANILE;
  // the deck, x 50-210, z -645 to -765, on piles every 19 m
  k.paint(C.deckPlanks, TIMBER);
  sb(k, 130, Y - 0.8, -705, 160, 0.8, 120, true);
  if (lod === 0) {
    k.paint(C.timber, '#5e4e3e');
    for (let x = 54; x <= 206; x += 19) for (const z of [-647, -705, -763]) k.cylinder(x, Y - 16.8, z, 0.35, 0.35, 16, 5, true);
  }
  // the shed: x 60-200, z -665 to -700, 9 m with a shallow slate gable (lit arched windows)
  k.paint(C.pierShed, STONE, [0.35, 0]);
  sb(k, 130, Y, -682.5, 140, 9, 35);
  k.paint(C.slateRoof, SLATE);
  k.transform(at(130, Y + 9, -682.5, Math.PI / 2)).plate([[-18.5, 0], [18.5, 0], [0, 3.6]], 141).transform(null);
  k.paint(C.pierShed, STONE, [0.35, 0]); sb(k, 130, Y + 10.6, -682.5, 120, 2.4, 6);
  k.paint(C.slateRoof, SLATE);
  k.transform(at(130, Y + 13, -682.5, Math.PI / 2)).plate([[-3.4, 0], [3.4, 0], [0, 1.2]], 121).transform(null);
  // the bays' pilasters (every other one at L1) and the cornice
  k.paint(C.stone, '#d9ccb2');
  for (let x = 62; x <= 198; x += lod ? 19.4 : 9.7) for (const z of [-665, -700]) sb(k, x, Y, z, 1.2, 9, 0.8);
  if (lod === 0) { k.paint(C.stone, WHITE); sb(k, 130, Y + 8.8, -682.5, 141, 0.6, 36); }
  // the campanile: plinth, brick shaft, clock stage, open belfry, cornice, low copper cap
  k.paint(C.stone, STONE); sb(k, X, Y, Z, 14.5, 4, 14.5);
  k.paint(C.brick, BRICK); sb(k, X, Y + 4, Z, 12, 40, 12);
  k.paint(C.brick, BRICK_DK);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) sb(k, X + sx * 5.6, Y + 4, Z + sz * 5.6, 1.4, 40, 1.4);
  k.paint(C.stone, STONE);
  for (const h of [14, 24, 34]) sb(k, X, Y + h, Z, 12.6, 0.6, 12.6);
  if (lod === 0) {
    // the shaft's tall slit windows in recessed panels, and the stage's corbel course
    k.paint(C.plain, '#4a2a22');
    for (const yaw of QUARTER) for (const h of [16, 26, 36]) {
      k.transform(at(X + Math.sin(yaw) * 6.02, Y + h, Z + Math.cos(yaw) * 6.02, yaw));
      k.quad([-0.6, 0, 0], [0.6, 0, 0], [0.6, 5.2, 0], [-0.6, 5.2, 0]);
      k.transform(null);
    }
    k.paint(C.stone, STONE); sb(k, X, Y + 43.2, Z, 12.9, 0.8, 12.9);
  }
  k.paint(C.stone, STONE); sb(k, X, Y + 44, Z, 13.2, 7.5, 13.2); // the clock stage, 47.2 to 54.7
  // four clock faces: an iron rim, a cream dial (emissive at night), bar marks and two hands; no numerals
  const n = lod ? 10 : 24;
  for (const yaw of QUARTER) {
    k.transform(at(X + Math.sin(yaw) * 6.6, CAMPANILE.faceY, Z + Math.cos(yaw) * 6.6, yaw));
    if (lod === 0) { k.paint(C.plain, IRON); disc(k, 3.0, 0.06, n); }
    k.paint(C.plain, FACE, [0, 1]); disc(k, 2.7, 0.12, n);
    if (lod === 0) {
      k.paint(C.plain, IRON);
      for (let i = 0; i < 12; i++) bar(k, (i / 12) * Math.PI * 2, i % 3 ? 2.15 : 1.8, 2.5, i % 3 ? 0.14 : 0.26, 0.16);
      bar(k, 1.7, -0.2, 1.35, 0.2, 0.18); // the hour hand
      bar(k, 5.4, -0.25, 2.1, 0.12, 0.2); // the minute hand
    }
    k.transform(null);
  }
  // the belfry, 54.7 to 61.7: corner piers and an arcade plate on each face (floodlit at night)
  const bfY = Y + 51.5;
  k.paint(C.stone, STONE, [0, 1]);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) sb(k, X + sx * 5.4, bfY, Z + sz * 5.4, 2.2, 7, 2.2);
  if (lod === 0) {
    const holes = [-2.3, 2.3].map((cx) => [...arc(cx, 4.2, 1.5, 1.5, 0, Math.PI, 8), [cx - 1.5, 0.6], [cx + 1.5, 0.6]] as [number, number][]);
    for (const yaw of QUARTER) {
      k.transform(at(X + Math.sin(yaw) * 5.6, bfY, Z + Math.cos(yaw) * 5.6, yaw)).plate([[-4.4, 0], [4.4, 0], [4.4, 7], [-4.4, 7]], 0.6, holes).transform(null);
    }
    // the bell inside, dark against the flooded arches
    k.paint(C.plain, '#4a4238'); k.cylinder(X, bfY + 2.2, Z, 1.6, 0.9, 2.6, 8);
  } else {
    k.paint(C.stone, '#5a544c', [0, 0.5]); sb(k, X, bfY, Z, 10.4, 7, 10.4);
  }
  k.paint(C.stone, WHITE, [0, 0.6]); sb(k, X, bfY + 7, Z, 13.6, 0.9, 13.6);
  k.paint(C.verdigris, COPPER); hip(k, X, bfY + 7.9, Z, 13.0, 13.0, CAMPANILE.top - (bfY + 7.9));
  if (glow) {
    glow.halo(X, CAMPANILE.top + 0.4, Z, 4, AIR_RED, AIR_BLINK(0.2));
    for (const yaw of QUARTER) glow.halo(X + Math.sin(yaw) * 7.2, CAMPANILE.faceY, Z + Math.cos(yaw) * 7.2, 7.5, FACE);
  }
}

// ------------------------------------------------------------------ piers, club, float, harbour

/** Five finger piers: deck, shed and gable, an arched bulkhead front on the seawall (no numbers). */
export function fingerPiers(k: Kit, lod: 0 | 1, glow: Glow | null) {
  for (const x of WATERFRONT.fingerPiers) {
    k.paint(C.deckPlanks, TIMBER); sb(k, x, 2.4, -722, 30, 0.8, 150, true);
    k.paint(C.pierShed, '#cfc6b4', [0.3, 0]); sb(k, x, 3.2, -725, 24, 9, 140);
    k.paint(C.slateRoof, SLATE); k.transform(at(x, 12.2, -725)).plate([[-12.5, 0], [12.5, 0], [0, 3.2]], 141).transform(null);
    k.paint(C.pierShed, '#d9d0be', [0.25, 0]);
    k.transform(at(x, 3.2, -654.4)).plate([[-13, 0], [13, 0], [13, 12], [7, 14.5], [-7, 14.5], [-13, 12]], 1.2).transform(null);
    // the great arch's dark doorway and the cornice line
    k.paint(C.plain, '#3a3532');
    k.transform(at(x, 3.2, -653.75)).poly([...arc(0, 5.5, 4.5, 3.5, 0, Math.PI, lod ? 4 : 8).map(([u, v]) => [u, v, 0] as V3), [-4.5, 0, 0], [4.5, 0, 0]]).transform(null);
    k.paint(C.stone, WHITE); sb(k, x, 3.2 + 11.6, -654.4, 26.6, 0.6, 1.8);
    if (lod === 0) {
      // the pilasters either side of the arch, the roof's vents and the piles along both edges
      k.paint(C.stone, '#e4dccb');
      for (const s of [-1, 1]) sb(k, x + s * 6.2, 3.2, -653.6, 1.4, 11.6, 0.6);
      k.paint(C.plain, '#6d7075');
      for (let z = -665; z >= -785; z -= 24) sb(k, x, 14.6, z, 2.2, 1.6, 3.0);
      k.paint(C.timber, '#5e4e3e');
      for (let z = -650; z >= -795; z -= 20.5) for (const s of [-1, 1]) k.cylinder(x + s * 14.4, -12, z, 0.35, 0.35, 14.4, 5, true);
    }
    if (glow) for (const s of [-1, 1]) glow.halo(x + s * 6, 3.2 + 6.5, -653.2, 2.6, LAMP);
  }
}

/** The yacht club on the west mole: 18 m along the mole, 6 wide, 10 tall, a glazed band and a
 *  hipped roof; a small deck on the harbour side. */
export function yachtClub(k: Kit, lod: 0 | 1, glow: Glow | null) {
  const { x, y, z } = LM.yachtClub;
  k.paint(C.stone, WHITE); sb(k, x, y - 0.3, z, 6, 4.3, 18);
  // the glazed band: dark glass with four lit panes a side (3.2 m, centred on the 4 m grid the
  // lit-window test uses, so a pane is lit whole or not at all), not one glowing sheet
  k.paint(C.plain, GLASS, [0, 0], 1); sb(k, x, y + 4, z, 6.1, 2.2, 18.1);
  k.paint(C.plain, GLASS, [0.8, 0], 1);
  for (let i = 0; i < 4; i++) sb(k, x, y + 4.2, Math.floor((z - 9) / 4) * 4 + 6 + 4 * i, 6.15, 1.8, 3.2);
  k.paint(C.stone, WHITE); sb(k, x, y + 6.2, z, 6.4, 0.8, 18.4);
  k.paint(C.slateRoof, '#3f5f7a'); hip(k, x, y + 7, z, 6.4, 18.4, 3.0, 8);
  if (lod === 0) { k.paint(C.deckPlanks, TIMBER); sb(k, x + 5, y - 0.4, z, 4, 0.4, 14, true); }
  if (glow) glow.halo(x + 3.4, y + 3, z, 2.2, LAMP);
}

/** The sea-lion float: 40 x 6 x 0.6 m of weathered planks on the water. */
export function seaLionFloat(k: Kit, lod: 0 | 1) {
  const { x, y, z, w, d, h } = LM.seaLions;
  k.paint(C.deckPlanks, '#8a7a66'); k.box(x, y, z, w, h, d);
  if (lod === 0) { k.paint(C.plain, '#5a5048'); for (const dx of [-18, -6, 6, 18]) sb(k, x + dx, y - 1.2, z, 1.2, 1.2, 6.4); }
}

export const HARBOUR = {
  red: { x: WATERFRONT.harbourRed[0], z: WATERFRONT.harbourRed[1], colour: '#ff3a2a', blink: { period: 4, on: 0.5, phase: 0 } },
  green: { x: WATERFRONT.harbourGreen[0], z: WATERFRONT.harbourGreen[1], colour: '#3aff6a', blink: { period: 6, on: 0.5, phase: 1.5 } },
  y: 6.7,
};

/** The harbour lights on the marina's mole heads: a white tower each, red to the west, green to the east. */
export function harbourLights(k: Kit, lod: 0 | 1, glow: Glow | null) {
  for (const L of [HARBOUR.red, HARBOUR.green]) {
    k.paint(C.concrete, CONC); k.cylinder(L.x, -2, L.z, 2.4, 2.4, 3.6, lod ? 6 : 10);
    k.paint(C.plain, WHITE); k.cylinder(L.x, 1.6, L.z, 1.0, 0.8, 4.6, lod ? 5 : 8);
    k.paint(C.plain, L === HARBOUR.red ? '#c8352a' : '#2f8a4a'); sb(k, L.x, 6.2, L.z, 1.0, 0.9, 1.0);
    if (glow) glow.halo(L.x, HARBOUR.y, L.z, 5, L.colour, L.blink);
  }
}

// ------------------------------------------------------------------ turntable and tram

export const TRAM = { cream: CREAM, green: GREEN };

/** The cable-car turntable at (300, 4, -632) and its parked tram (cream and bottle green, no boards). */
export function turntable(k: Kit, lod: 0 | 1) {
  const { x: X, y: Y, z: Z } = LM.turntable;
  k.paint(C.timber, TIMBER); k.cylinder(X, Y - 0.1, Z, 6, 6, 0.45, lod ? 12 : 24, true);
  lid(k, X, Y + 0.35, Z, 6, lod ? 12 : 24);
  if (lod === 0) {
    k.paint(C.rails, IRON); k.cylinder(X, Y + 0.3, Z, 6.12, 6.12, 0.12, 24, true);
    for (const s of [-1, 1]) sb(k, X + s * 0.6, Y + 0.35, Z, 0.12, 0.06, 11.6);
  }
  const cy = Y + 0.35;
  k.paint(C.plain, GREEN); sb(k, X, cy + 0.45, Z, 2.3, 0.9, 8.3);
  k.paint(C.plain, CREAM); sb(k, X, cy + 1.35, Z, 2.2, 2.0, 4.0);
  k.paint(C.plain, GREEN); sb(k, X, cy + 3.325, Z, 2.6, 0.25, 8.6);
  if (lod === 0) {
    k.paint(C.plain, CREAM); sb(k, X, cy + 3.575, Z, 1.4, 0.35, 6.6);
    // the saloon's windows: three dark panes a side, a green belt under them
    k.paint(C.plain, GLASS, [0.6, 0], 1);
    for (const sx of [-1, 1]) for (const dz of [-1.25, 0, 1.25]) {
      const px = X + sx * 1.102, y0 = cy + 2.2, y1 = cy + 3.05, z0 = Z + dz - 0.5, z1 = Z + dz + 0.5;
      if (sx > 0) k.quad([px, y0, z1], [px, y0, z0], [px, y1, z0], [px, y1, z1]);
      else k.quad([px, y0, z0], [px, y0, z1], [px, y1, z1], [px, y1, z0]);
    }
    k.paint(C.plain, GREEN); sb(k, X, cy + 1.95, Z, 2.24, 0.18, 4.04);
    for (const s of [-1, 1]) {
      k.paint(C.bench, TIMBER); sb(k, X, cy + 1.35, Z + s * 3.1, 2.2, 0.5, 2.1);
      k.paint(C.plain, GREEN);
      for (const sx of [-1, 1]) sb(k, X + sx * 1.05, cy + 1.35, Z + s * 4.05, 0.12, 1.98, 0.12);
    }
    k.paint(C.plain, IRON);
    for (const s of [-1, 1]) for (const sz of [-1, 1]) sb(k, X + s * 0.8, cy, Z + sz * 2.8, 0.3, 0.6, 0.6);
  }
}

// ------------------------------------------------------------------ the dressed spans

/** The road on a dressed span: its height and line (z) from the track's samples; design values
 *  when the route has no such span. */
export function spanRoad(track: Track | null, dress: string): { y: number; z: number } {
  const span = track?.def.dressedSpans?.find((d) => d.dress === dress);
  if (!track || !span) return { y: WATERFRONT.roadY, z: WATERFRONT.roadZ };
  let sy = 0, sz = 0, n = 0;
  for (let i = Math.ceil(span.from / track.ds); i * track.ds <= span.to && i < track.n; i++) { sy += track.y[i]; sz += track.z[i]; n++; }
  return n ? { y: sy / n, z: sz / n } : { y: WATERFRONT.roadY, z: WATERFRONT.roadZ };
}

export const SLIP = { x0: WATERFRONT.slip.x0, x1: WATERFRONT.slip.x1, mid: -300, leaf: 11, girder: 9.3, boom: 12.9, armLen: 5.5 };
export const OPERATORS = [LM.operatorNE, LM.operatorSW];
export const CANAL = { x0: -463, x1: -447, girder: 9.3, parapet: 1.1 };

/** A lowered leaf from xa to xb at road height y: the deck plate (top flush with the road), side
 *  girders at +-9.3 (level), floor beams under it (L0) and the dark hinge line on the girders at
 *  the heel. Nothing stands on the road. */
function leaf(k: Kit, lod: 0 | 1, xa: number, xb: number, heel: number, y: number, z: number) {
  const cx = (xa + xb) / 2, L = Math.abs(xb - xa);
  k.paint(C.rivetPlate, '#5d6a72'); sb(k, cx, y - 1.2, z, L, 1.2, 18, true);
  k.paint(C.girders, STEEL);
  for (const s of [-1, 1]) sb(k, cx, y - 1.0, z + s * SLIP.girder, L, 1.5, 0.6, true);
  if (lod === 0) {
    k.paint(C.plain, '#56646c');
    for (let i = 0; i < 4; i++) sb(k, xa + ((i + 0.5) / 4) * (xb - xa), y - 2.0, z, 0.5, 0.8, 18, true);
    k.paint(C.plain, '#1c2024');
    for (const s of [-1, 1]) sb(k, heel, y - 1.02, z + s * (SLIP.girder + 0.325), 0.25, 1.54, 0.04);
  }
}

/** The slip's drawbridge (CITY.md 7.3): both leaves down and flush, heel pits, raised booms with red
 *  lamps on posts at +-12.9, and the two brick operator houses (top 9.0 m). */
export function slipBridge(k: Kit, lod: 0 | 1, track: Track | null, glow: Glow | null) {
  const { y, z } = spanRoad(track, 'slip-bascule');
  for (const s of [-1, 1]) {
    const heel = SLIP.mid + s * SLIP.leaf, tip = SLIP.mid + s * 0.02;
    leaf(k, lod, heel, tip, heel, y, z);
    // the heel pit: concrete, 4 x 4.5 x 22, under the heel and the quay's face
    k.paint(C.concrete, CONC); sb(k, heel + s * 1.0, y - 1.2 - 4.5, z, 4, 4.5, 22);
    {
      // the boom posts on both sides, red lamps on top; the approach's right one carries the
      // striped arm, raised straight up
      const bx = heel + s * 1.5;
      for (const side of [-1, 1]) {
        k.paint(C.plain, '#c8c2b8'); sb(k, bx, y, z + side * SLIP.boom, 0.5, 1.2, 0.5);
        k.paint(C.plain, '#8a1a12'); sb(k, bx, y + 1.2, z + side * SLIP.boom, 0.3, 0.3, 0.3);
        if (glow) glow.halo(bx, y + 1.35, z + side * SLIP.boom, 1.4, AIR_RED);
      }
      // the arm in red and white bands (L1: one pale bar)
      const seg = lod ? 1 : 10, len = SLIP.armLen / seg;
      for (let j = 0; j < seg; j++) {
        k.paint(C.plain, lod ? '#e8e4dc' : j % 2 ? '#f4f1ea' : '#d23a2c');
        sb(k, bx, y + 1.5 + j * len, z - s * SLIP.boom, 0.18, len, 0.18);
      }
    }
  }
  // the operator houses: brick 6 x 5.4 x 6, a white window band, hipped slate roof, top 9.0
  for (const o of OPERATORS) {
    const g = Math.min(o.y, bayHeight(o.x, o.z)) - 0.3, top = o.y + 9.0;
    k.paint(C.brick, BRICK); sb(k, o.x, g, o.z, 6, o.y + 5.4 - g, 6);
    k.paint(C.stone, WHITE, [1, 0]); sb(k, o.x, o.y + 5.4, o.z, 6.2, 1.4, 6.2);
    k.paint(C.slateRoof, SLATE); hip(k, o.x, o.y + 6.8, o.z, 7, 7, top - (o.y + 6.8));
    if (glow) glow.halo(o.x, o.y + 6.1, o.z + (o.z > z ? -3.3 : 3.3), 1.8, LAMP);
  }
}

/** The canal bridge (CITY.md 7.2, changed 14 December): a fixed 16 m steel plate-girder span on
 *  masonry abutments. The deck plate sits flush under the road, two side girders at +-9.3 rise
 *  1.1 m above it as parapets with a stone coping on the abutments, floor beams under it (L0).
 *  No hinge, no counterweight, nothing over the road. */
export function canalBridge(k: Kit, lod: 0 | 1, track: Track | null) {
  const { y, z } = spanRoad(track, 'canal-bridge');
  const cx = (CANAL.x0 + CANAL.x1) / 2, L = CANAL.x1 - CANAL.x0;
  k.paint(C.rivetPlate, '#5d6a72'); sb(k, cx, y - 1.2, z, L, 1.2, 18, true);
  k.paint(C.girders, STEEL);
  for (const s of [-1, 1]) sb(k, cx, y - 1.6, z + s * CANAL.girder, L + 2, 1.6 + CANAL.parapet, 0.6, true);
  if (lod === 0) {
    k.paint(C.plain, '#56646c');
    for (let i = 0; i < 4; i++) sb(k, CANAL.x0 + ((i + 0.5) / 4) * L, y - 2.0, z, 0.5, 0.8, 18, true);
    // the girders' stiffeners: thin ribs on the outer faces
    k.paint(C.plain, '#4a565e');
    for (const s of [-1, 1]) for (let i = 1; i < 8; i++) sb(k, CANAL.x0 + (i / 8) * L, y - 1.5, z + s * (CANAL.girder + 0.34), 0.14, 1.5 + CANAL.parapet, 0.08);
  }
  // the abutments: granite blocks to the canal floor, a stone coping and end piers past the girders
  for (const s of [-1, 1]) {
    const ax = s < 0 ? CANAL.x0 - 1.5 : CANAL.x1 + 1.5;
    k.paint(C.stone, '#9a958a'); sb(k, ax, -3.5, z, 3, y - 1.2 + 3.5, 22);
    k.paint(C.stone, '#b8b2a4');
    for (const side of [-1, 1]) sb(k, ax, y - 1.2, z + side * (CANAL.girder + 0.5), 3.2, 1.2 + CANAL.parapet + 0.25, 1.4);
  }
}

// ------------------------------------------------------------------ the district

/** Every waterfront part at a level of detail (lights go in `glow` when given). */
export function waterfrontKit(lod: 0 | 1, track: Track | null, glow: Glow | null = null): Kit {
  const k = new Kit();
  clockPier(k, lod, glow);
  fingerPiers(k, lod, glow);
  yachtClub(k, lod, glow);
  seaLionFloat(k, lod);
  harbourLights(k, lod, glow);
  turntable(k, lod);
  slipBridge(k, lod, track, glow);
  canalBridge(k, lod, track);
  return k;
}

const FAR = 5000;

/** The waterfront district's definition (a hero: L0 within 0.9 D1); its lights go into the
 *  track's glow batch. landmarkExtras packs it with the other landmark districts. */
export function waterfrontDef(track: Track): DistrictDef {
  const l0 = waterfrontKit(0, track, glowFor(track)).build();
  const l1 = waterfrontKit(1, track).build();
  const s = l0.boundingSphere ?? new THREE.Sphere();
  return {
    name: 'waterfront',
    centre: [s.center.x, s.center.y, s.center.z], radius: s.radius,
    lods: [{ solid: l0 }, { solid: l1 }],
    near: (p: QualityPreset) => [0.9 * p.sceneryDistance, FAR],
    shadows: 'near',
  };
}

/** The waterfront's district is in landmarkExtras' pack and the skyline's are built there too:
 *  nothing here. */
export function waterfrontExtras(_track: Track, _ctx: ExtrasContext): CityExtra[] {
  return [];
}
