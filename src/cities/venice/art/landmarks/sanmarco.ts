// The San Marco group (CITY.md §7; package P3a): BT, BA, DP, C1, C2, CT, PN, PS, AR, LI (with the
// Mint), PR, FL and LN. Each tag is one ArchPiece: its LODs built in a local frame at the tag's LM
// box (y 0 = QUAY_Y), one instance translated there, its flood row (§11.5), shadow (§6.3's casters)
// and skyline flags. The TV bands (§13.5) for BT, the columns, AR's piers and the Portici's piers go
// through ctx.addBands.

import * as THREE from 'three';
import type { BandLike } from '../../../../game/tvCams';
import type { CityExtra } from '../../../artTypes';
import type { ArchPiece, BuildCtx, FloodDef } from '../contract';
import { Kit, toGeometry } from '../core/kit';
import { LM, QUAY_Y } from '../../places';
import { M, campanile, basilica, doge, column, torreOra, procuratie, arco, libreria, mint, prigioni, flagstaff, leoncino } from './recipes';

/** One part of a hero, in the hero's local frame, and the LM box it must fit. */
export interface HeroPart { box: string; build: (lod: number) => Kit }
export interface Hero {
  tag: string;
  /** world origin of the local frame (the main LM box's centre); y is QUAY_Y */
  x: number; z: number;
  /** how many LODs it has (2: hidden beyond the scenery distance, no skyline twin) */
  lods: 2 | 3;
  parts: HeroPart[];
  shadow: 'lod1' | 'lod2' | 'none';
  skyline: boolean;
  /** floodlight: colour and strength at y0 (m above the quay), falling to strength x falloff at y1 */
  flood?: FloodDef;
}

const at = (k: Kit, x: number, z: number, yaw = 0) => k.apply(M(x, 0, z, yaw));
const lm = (tag: string) => LM[tag];

export const SAN_MARCO: Hero[] = [
  {
    tag: 'BT', x: lm('BT').x, z: lm('BT').z, lods: 3, shadow: 'lod2', skyline: true,
    parts: [{ box: 'BT', build: campanile }],
    flood: { colour: '#ffd9a0', strength: 1.0, y0: 0, y1: 50, falloff: 0.35 },
  },
  {
    // the west front faces the Piazza (world -x); shifted 0.47 m so the 64.9 m body centres in its box
    tag: 'BA', x: lm('BA').x, z: lm('BA').z, lods: 3, shadow: 'none', skyline: true,
    parts: [{ box: 'BA', build: (l) => at(basilica(l), 0.47, 0, -Math.PI / 2) }],
    flood: { colour: '#ffc65a', strength: 1.4, y0: 0, y1: 26, falloff: 0.35 },
  },
  {
    // V4's origin (97.8, 37.5) inside the box centred at x 98.55
    tag: 'DP', x: lm('DP').x, z: lm('DP').z, lods: 3, shadow: 'none', skyline: true,
    parts: [{ box: 'DP', build: (l) => at(doge(l), 97.8 - lm('DP').x, 37.5 - lm('DP').z) }],
    flood: { colour: '#ffd7a8', strength: 1.2, y0: 0, y1: 14.6, falloff: 0.33 },
  },
  {
    tag: 'C1', x: lm('C1').x, z: lm('C1').z, lods: 2, shadow: 'lod1', skyline: false,
    parts: [{ box: 'C1', build: (l) => column('helmsman', l) }],
    flood: { colour: '#ffe2b0', strength: 1.2, y0: 16, y1: 21, falloff: 1 },
  },
  {
    tag: 'C2', x: lm('C2').x, z: lm('C2').z, lods: 2, shadow: 'lod1', skyline: false,
    parts: [{ box: 'C2', build: (l) => column('seahorse', l) }],
    flood: { colour: '#ffe2b0', strength: 1.2, y0: 16, y1: 21, falloff: 1 },
  },
  {
    tag: 'CT', x: lm('CT').x, z: lm('CT').z, lods: 3, shadow: 'none', skyline: true,
    parts: [{ box: 'CT', build: torreOra }],
  },
  {
    // 50 bays from x -185 along +x, the arcade facing the Piazza (+z) at z -106
    tag: 'PN', x: lm('PN').x, z: lm('PN').z, lods: 3, shadow: 'lod1', skyline: true,
    parts: [{ box: 'PN', build: (l) => at(procuratie(50, 20, l), -70, 6) }],
  },
  {
    // 61 bays from x -12 along -x, the arcade facing the Piazza (-z) at z -34
    tag: 'PS', x: lm('PS').x, z: lm('PS').z, lods: 3, shadow: 'lod1', skyline: true,
    parts: [{ box: 'PS', build: (l) => at(procuratie(61, 22, l), 86, -6, Math.PI) }],
  },
  {
    // the wing runs north-south; the road passes east-west through the arch at z -70
    tag: 'AR', x: lm('AR').x, z: lm('AR').z, lods: 3, shadow: 'lod1', skyline: true,
    parts: [{ box: 'AR', build: (l) => at(arco(l), 0, 0, Math.PI / 2) }],
  },
  {
    // the Libreria's front at x -10 facing the Piazzetta, 32 bays from z 103.95 to -14.45; the Mint behind
    tag: 'LI', x: lm('LI').x, z: lm('LI').z, lods: 3, shadow: 'lod1', skyline: true,
    parts: [
      { box: 'LI', build: (l) => at(libreria(l), 9, 59.2, Math.PI / 2) },
      { box: 'LI-mint', build: (l) => at(mint(l), lm('LI-mint').x - lm('LI').x, lm('LI-mint').z - lm('LI').z) },
    ],
  },
  {
    tag: 'PR', x: lm('PR').x, z: lm('PR').z, lods: 3, shadow: 'none', skyline: true,
    parts: [{ box: 'PR', build: prigioni }],
  },
  {
    tag: 'FL', x: lm('FL').x, z: lm('FL').z, lods: 2, shadow: 'none', skyline: false,
    parts: [{ box: 'FL', build: (l) => { const k = new Kit('flagstaffs'); for (const dz of [-14, 0, 14]) k.take(at(flagstaff(l), 0, dz)); return k; } }],
  },
  {
    tag: 'LN', x: lm('LN').x, z: lm('LN').z, lods: 2, shadow: 'none', skyline: false,
    parts: [{ box: 'LN', build: (l) => { const k = new Kit('leoncini'); for (const s of [-1, 1]) k.take(at(leoncino(l), s * 5.5, 0, s > 0 ? Math.PI : 0)); return k; } }],
  },
];

/** A hero's whole kit at one LOD, in its local frame. */
export function heroKit(h: Hero, lod: number): Kit {
  const k = new Kit(h.tag);
  for (const p of h.parts) k.take(p.build(lod));
  return k;
}

/** The TV bands (CITY.md §13.5): the Campanile, the two columns, the Arco della Sera's piers and the
 *  Portici's arcade piers. Circles in world metres, from the quay up. */
export function sanMarcoBands(): BandLike[] {
  const y0 = QUAY_Y - 0.5;
  const out: BandLike[] = [];
  const bt = LM.BT;
  out.push({ x: bt.x, z: bt.z, r: Math.hypot(bt.w, bt.d) / 2, y0, y1: QUAY_Y + bt.h });
  for (const t of ['C1', 'C2']) out.push({ x: LM[t].x, z: LM[t].z, r: 2.1, y0, y1: QUAY_Y + LM[t].h });
  // AR: two piers, each 35 m along z either side of the 26 m arch, covered by 2 x 5 cells of 11 x 7 m
  const ar = LM.AR, pier = (ar.d - 26) / 2, cz = pier / 5;
  for (const s of [-1, 1]) for (let j = 0; j < 5; j++) for (const dx of [-ar.w / 4, ar.w / 4]) {
    out.push({ x: ar.x + dx, z: ar.z + s * (13 + cz * (j + 0.5)), r: Math.hypot(ar.w / 4, cz / 2), y0, y1: QUAY_Y + ar.h });
  }
  // the Portici: a pier at every bay line of the arcade fronts (PN at z -106 from x -185 east; PS at z -34 from x -12 west)
  for (let i = 0; i <= 50; i++) out.push({ x: -185 + i * 2.8, z: -106.4, r: 0.6, y0, y1: QUAY_Y + 7 });
  for (let i = 0; i <= 61; i++) out.push({ x: -12 - i * 2.8, z: -33.6, r: 0.6, y0, y1: QUAY_Y + 7 });
  return out;
}

/** The piece for one hero (its geometry built now). */
export function heroPiece(h: Hero): ArchPiece {
  const lods: ArchPiece['lods'] = [toGeometry(heroKit(h, 0)), toGeometry(heroKit(h, 1))];
  if (h.lods === 3) lods[2] = toGeometry(heroKit(h, 2));
  return {
    name: h.tag,
    kind: 'hero',
    lods,
    instances: [{ matrix: new THREE.Matrix4().makeTranslation(h.x, QUAY_Y, h.z), ...(h.flood ? { flood: h.flood } : {}) }],
    shadow: h.shadow,
    skyline: h.skyline && h.lods === 3,
  };
}

export function buildSanMarco(ctx: BuildCtx): CityExtra[] {
  for (const h of SAN_MARCO) ctx.addPiece(heroPiece(h));
  ctx.addBands(sanMarcoBands());
  return [];
}
