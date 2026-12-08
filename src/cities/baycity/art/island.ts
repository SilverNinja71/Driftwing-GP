// The `island` district (CITY.md 7.1; LANDMARKS 5.1): Pelican Island, an old lighthouse island
// with its old buildings: the long concrete cellhouse, the lighthouse (lamp room to y 55, top
// 58.5), the water tower on its trestle, the dock shed on its landing, a keeper's house and a
// guardhouse ruin. Generic and unnamed; no lettering. Two dim windows in the cellhouse at night,
// and the lighthouse lamp's 7 m flash in the glow batch (the beam is Tier 1b, beam.ts).

import { ATLAS_CELL } from './atlas';
import { LM } from '../places';
import { bayHeight } from '../region';
import { PAL, LIGHT, parts, sbox, hip, lathe, type Parts, type Light } from './landmarks';

/** the lowest ground under a w x d footprint at (x, z), less `sink` */
function base(x: number, z: number, w: number, d: number, sink = 0.5): number {
  let g = Infinity;
  for (const i of [-0.5, 0, 0.5]) for (const j of [-0.5, 0, 0.5]) g = Math.min(g, bayHeight(x + i * w, z + j * d));
  return g - sink;
}

/** The lighthouse: where its lamp is and how it flashes (two beams, one turn in 10 s). */
export const LIGHTHOUSE = { x: LM.lighthouse.x, z: LM.lighthouse.z, y: 34.2, lampY: 53.8, room: 55.3, top: 58.5, flash: { period: 5, on: 0.7, phase: 0 } };

/** The cellhouse's two dim windows (on its face toward the city). */
export const CELL_WINDOWS: [number, number][] = [[292, 44.5], [331, 41]];

function cellhouse(p: Parts, lod: 0 | 1): void {
  const k = p.solid;
  const { x: X, z: Z } = LM.cellhouse, top = 51;
  k.paint(ATLAS_CELL.concrete, PAL.concrete);
  sbox(k, 90, top - base(X, Z, 90, 25), 25, X, base(X, Z, 90, 25), Z);
  k.paint(ATLAS_CELL.concrete, '#b0a898');
  sbox(k, 91, 1.2, 26, X, top, Z);
  // the admin wing toward the lighthouse and the rear wing
  k.paint(ATLAS_CELL.concrete, PAL.concrete);
  sbox(k, 24, 46 - base(254, -1450, 24, 14), 14, 254, base(254, -1450, 24, 14), -1450);
  k.paint(ATLAS_CELL.concrete, '#b7ae9e');
  sbox(k, 22, 42 - base(362, -1478, 22, 16), 16, 362, base(362, -1478, 22, 16), -1478);
  if (lod === 0) {
    k.paint(ATLAS_CELL.concrete, '#8f897e');
    for (let x = X - 36; x <= X + 36; x += 12) sbox(k, 3, 2.2, 3, x, top + 1.2, Z);
  }
  // two dim windows on the face toward the city (+z)
  k.paint(ATLAS_CELL.plain, '#3b4352', [0, 0.45]);
  const fz = Z + 12.55;
  for (const [x, y] of CELL_WINDOWS) k.quad([x - 1, y, fz], [x + 1, y, fz], [x + 1, y + 1.8, fz], [x - 1, y + 1.8, fz]);
  k.light = [0, 0];
}

function lighthouse(p: Parts, lod: 0 | 1): void {
  const k = p.solid;
  const { x: X, z: Z, y: Y } = LIGHTHOUSE;
  const n = lod ? 10 : 16;
  k.paint(ATLAS_CELL.plain, PAL.white);
  k.prism([{ y: base(X, Z, 6, 6, 0.3), cx: X, cz: Z, w: 5.2, d: 5.2 }, { y: Y, cx: X, cz: Z, w: 5.2, d: 5.2 }, { y: Y + 17.5, cx: X, cz: Z, w: 3.6, d: 3.6 }], 1.4, false);
  k.paint(ATLAS_CELL.plain, PAL.iron);
  k.cylinder(X, Y + 17.5, Z, 2.9, 2.9, 0.6, n);
  k.paint(ATLAS_CELL.lampGlass, PAL.lamp, [0, 1], 1);
  k.cylinder(X, Y + 18.1, Z, 1.6, 1.6, 3.0, n, true);
  k.light = [0, 0]; k.surf = 0;
  k.paint(ATLAS_CELL.plain, PAL.iron);
  lathe(k, X, Y + 21.1, Z, lod ? [[1.9, 0], [1.2, 1.4], [0, 3.4]] : [[1.9, 0], [1.6, 0.9], [0.9, 1.8], [0.25, 2.6], [0, 3.4]], n);
  // the keeper's house beside it
  k.paint(ATLAS_CELL.stone, PAL.white);
  const by = base(224, -1466, 8, 7);
  sbox(k, 8, 34 + 4.5 - by, 7, 224, by, -1466);
  k.paint(ATLAS_CELL.slateRoof, PAL.slate);
  hip(k, 224, 38.5, -1466, 8.6, 7.6, 2.2, 3);
}

function waterTower(p: Parts, lod: 0 | 1): void {
  const s = p.solid, c = p.cut;
  const { x: X, z: Z } = LM.waterTower, Y = 25.9;
  const legs = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  for (const [sx, sz] of legs) {
    const a: [number, number, number] = [X + sx * 4.5, bayHeight(X + sx * 4.5, Z + sz * 4.5) - 0.3, Z + sz * 4.5];
    const b: [number, number, number] = [X + sx * 3, Y + 21, Z + sz * 3];
    if (lod === 0) { s.paint(ATLAS_CELL.plain, PAL.iron); s.beam(a, b, 0.5, 0.5); } else { c.paint(ATLAS_CELL.plain, PAL.iron); c.card(a, b, 0.5, [1, 0, 0]); }
  }
  if (lod === 0) {
    c.paint(ATLAS_CELL.plain, PAL.iron);
    for (const h of [7, 14]) {
      const r = 4.5 - (1.5 * h) / 21;
      for (let i = 0; i < 4; i++) {
        const [ax, az] = legs[i], [bx, bz] = legs[(i + 1) % 4];
        c.card([X + ax * r, Y + h, Z + az * r], [X + bx * r, Y + h, Z + bz * r], 0.3, [0, 1, 0]);
      }
    }
  }
  s.paint(ATLAS_CELL.plain, '#c9c2b4');
  s.cylinder(X, Y + 21, Z, 4.5, 4.5, 8, lod ? 16 : 24, true);
  s.paint(ATLAS_CELL.plain, '#8f897e');
  lathe(s, X, Y + 29, Z, lod ? [[4.7, 0], [0, 1.8]] : [[4.7, 0], [3.0, 1.0], [0, 1.8]], lod ? 16 : 24);
}

function landing(p: Parts, lod: 0 | 1): void {
  const k = p.solid;
  const { x: X, z: Z } = { x: 445, z: -1418 };
  // the landing's deck on pilings, the dock shed on it
  k.paint(ATLAS_CELL.deckPlanks, PAL.timber);
  sbox(k, 44, 1, 20, X, 2, Z);
  k.paint(ATLAS_CELL.plain, '#5a4c3e');
  {
    for (const dx of lod ? [-20, 20] : [-20, -7, 7, 20]) for (const dz of [-9, 9]) k.cylinder(X + dx, -3, Z + dz, 0.35, 0.35, 5, 4, true);
  }
  k.paint(ATLAS_CELL.concrete, '#a39a8c');
  sbox(k, 36, 7, 12, X, 3, Z);
  k.paint(ATLAS_CELL.slateRoof, PAL.slate);
  hip(k, X, 10, Z, 37, 13, 2.2, 24);
}

/** the guardhouse ruin: three broken wall stubs */
function ruin(p: Parts): void {
  const k = p.solid;
  k.paint(ATLAS_CELL.stone, '#a8a090');
  for (const [x, z, w, h] of [[200, -1420, 10, 3.5], [206, -1426, 2, 2.2], [194, -1414, 1.2, 4.5]]) {
    const b = base(x, z, w, 1.2, 0.6);
    sbox(k, w, h + (bayHeight(x, z) - 0.5 - b), 1.2, x, b, z);
  }
}

/** The island district's geometry at a level. */
export function islandParts(lod: 0 | 1): Parts {
  const p = parts();
  cellhouse(p, lod); lighthouse(p, lod); waterTower(p, lod); landing(p, lod); ruin(p);
  return p;
}

/** The island's lights: the lighthouse lamp's steady glow and its 7 m flash. */
export function islandLights(): Light[] {
  const L = LIGHTHOUSE;
  return [
    { x: L.x, y: L.lampY, z: L.z, size: 2.4, colour: LIGHT.beacon },
    { x: L.x, y: L.lampY, z: L.z, size: 7, colour: LIGHT.beacon, blink: L.flash },
  ];
}
