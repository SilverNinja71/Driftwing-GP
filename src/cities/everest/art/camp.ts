// Base camp: tents on their platforms, yaks, barrels, the puja mast and the crowd stands (CITY.md 8).
// P5a. Ports lm/kits.ts's domeTent, aFrame, barrel, yak and stand onto the look core:
//   - the camp zone (one merged mesh per LOD): the tents' levelled stone platforms, the puja mast on
//     its plinth and its flag stakes, base camp's crowd rails and their colour-panel banners, and the
//     four timber stands (the circuit's two, the Serac's and the Snout's);
//   - instanced kits: 'domeTent' 60, 'aFrame' 20, 'barrel' 40, 'yak' 12 / 24 / 30 / 36 by preset;
//   - prayer flags: the mast's eight strings and a string along each stand's back, through
//     addFlagString (the city's one flag mesh).
// Night (8.6): the tents glow from inside in their own colour × lights, the lower skirt darker.
// Draws in a camp view on Medium: the zone and its shadow, the dome tents and their shadow, the
// A-frames and the barrels (no shadows: they are small) = 6. The yaks are 400 m north.
// Everything is placed from kits/camp.ts's layout, so the check-only fixed props match the drawing.

import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { BARREL_STACK, campLayout, YAK_CAP, type CampStand } from '../kits/camp';
import { Kit, V, addFlagString, addInstances, box, cone, cyl, defineInstanced, gable, lathe, sbox, sphere, zone, type InstanceItem } from './core';
import { PAL } from './materials';

const PI = Math.PI;

// ---------------------------------------------------------------- the instanced kits (local, at the origin)

/** A dome tent: a squashed lathe 2.5 x 1.8 m, 1.25 m tall, with a vestibule (60 triangles). White:
 *  each instance's colour paints it. The fly glows warm at night, the skirt less. */
function domeTent() {
  const k = new Kit('domeTent');
  k.add(lathe([[1.15, 0], [1.1, 0.25]], 7).scale(1.1, 1, 0.8), '#c8c8c8', undefined, { glow: 0.3, snow: 0 });
  k.add(lathe([[1.1, 0.25], [1.08, 0.5], [0.8, 0.95], [0.35, 1.2], [0.01, 1.25]], 7).scale(1.1, 1, 0.8), '#ffffff', undefined, { glow: 0.65, snow: 0.4 });
  k.add(gable(0.9, 1.3, 0.85, 0, 0, -1.05).rotateY(PI / 2), '#ffffff', undefined, { glow: 0.5, snow: 0.4 }); // the vestibule, at the front
  return k;
}

/** An A-frame: a ridge tent 2.4 x 1.8 m, 1.3 m tall (8 triangles; LANDMARKS' 20 with its ends). */
function aFrame() {
  const k = new Kit('aFrame');
  k.add(gable(2.4, 1.8, 1.3), '#ffffff', undefined, { glow: 0.6, snow: 0.4 });
  return k;
}

/** A blue expedition barrel, r 0.29 m, 0.9 m tall (28 triangles). */
function barrel() {
  const k = new Kit('barrel');
  k.add(cyl(0.29, 0.29, 0.9, 7), '#ffffff', undefined, { cell: 'barrel', snow: 0.5 });
  return k;
}

/** A yak: 3.4 m nose to tail, 1.9 m to the hump; nose toward local −z (lm/kits.ts turned a quarter). */
function yak(lod: 0 | 1) {
  const k = new Kit('yak');
  const body = '#4a3426', hair = '#3a2a20', horn = PAL.lime;
  if (lod === 0) {
    k.add(sphere(0.62, 8, 5).scale(1.75, 1.0, 0.85).translate(0, 1.15, 0), body);           // the body
    k.add(sphere(0.45, 6, 4).translate(0.75, 1.45, 0), body);                                 // the hump, forward
    k.add(lathe([[0.7, 0], [0.66, 0.45]], 8).scale(1.6, 1, 0.9).translate(0, 0.45, 0), hair);  // the long-hair skirt
    k.add(box(0.5, 0.42, 0.42, 0, 0, 0).rotateZ(-0.3).translate(1.35, 1.2, 0), body);        // the head, low
    for (const s of [-1, 1]) k.add(cone(0.06, 0.45, 5).rotateX(s * 1.1).translate(1.45, 1.5, s * 0.25), horn);
    for (const [x, z] of [[0.65, 0.28], [0.65, -0.28], [-0.7, 0.28], [-0.7, -0.28]]) k.add(sbox(0.16, 0.6, 0.16, x, 0, z), body);
    k.add(cone(0.12, 0.6, 5).rotateZ(PI * 0.8).translate(-1.15, 1.25, 0), horn);             // the white tail
  } else {
    k.add(sbox(2.2, 0.9, 0.9, 0, 0.5, 0), body);
    k.add(sbox(0.5, 0.45, 0.45, 1.3, 0.85, 0), body);
  }
  for (const p of k.parts) { p.g.rotateY(PI / 2); p.opts = { ...p.opts, snow: 0.3 }; } // nose (+x) to −z
  return k;
}

/** Yak coats by instance: black, dark brown or brown (multiplying the brown body). */
const YAK_COATS = ['#707070', '#a09088', '#ffffff'] as const;

// ---------------------------------------------------------------- the zone's pieces

/** A two-tier timber stand w x d on a stone footing; its front (local −z) faces the road. */
function stand(s: CampStand, lod: 0 | 1) {
  const k = new Kit('stand');
  const { w, d } = s;
  k.add(sbox(w, 0.6, d, 0, -0.3, 0), '#ffffff', undefined, { cell: 'dryStone', repeat: [w / 3, 1] });
  k.add(sbox(w, 0.5, d / 2, 0, 0.3, d / 4), '#ffffff', undefined, { cell: 'planks', repeat: [w / 2, 1] }); // the upper tier
  if (lod === 0) {
    for (let i = 0; i <= 4; i++) {
      const x = -w / 2 + 0.1 + (i * (w - 0.2)) / 4;
      k.add(sbox(0.12, 1.1, 0.12, x, 0.3, -d / 2 + 0.1), PAL.timber);          // front rail posts
      k.add(sbox(0.14, 2.6, 0.14, x, 0.8, d / 2 - 0.1), PAL.dtimber);          // back posts (the flag string's)
    }
    k.add(sbox(w, 0.1, 0.1, 0, 1.35, -d / 2 + 0.1), PAL.timber);               // the front rail
    k.add(box(w - 0.4, 0.9, 0.04, 0, 1.0, -d / 2 + 0.05), '#ffffff', undefined, { cell: 'railBanner', repeat: [Math.round(w / 2.4), 1], snow: 0 });
  }
  return k;
}

/** One 3 m bay of a crowd rail (1.1 m tall) with its colour-panel banner; front (−z) to the road. */
function railBay(lod: 0 | 1) {
  const k = new Kit('rail');
  k.add(sbox(0.12, 1.1, 0.12, -1.45, 0, 0), PAL.timber);
  k.add(sbox(3, 0.1, 0.08, 0, 1.0, 0), PAL.timber);
  if (lod === 0) {
    k.add(sbox(3, 0.08, 0.06, 0, 0.5, 0), PAL.timber);
    k.add(box(2.5, 0.7, 0.03, 0, 0.62, -0.08), '#ffffff', undefined, { cell: 'railBanner', snow: 0 });
  }
  return k;
}

/** The puja mast: a stone plinth and a cairn, a 14 m timber pole and a gold finial (local, base at 0). */
function mast(h: number, lod: 0 | 1) {
  const k = new Kit('mast');
  k.add(sbox(2.6, 0.6, 2.6, 0, -0.3, 0), '#ffffff', undefined, { cell: 'dryStone' });
  k.add(cone(1.1, 1.3, lod ? 5 : 7, 0, 0.3, 0), '#ffffff', undefined, { cell: 'cairnStones' });
  k.add(cyl(0.1, 0.17, h, lod ? 5 : 7, 0, 0.3, 0), PAL.timber);
  k.add(cone(0.22, 0.8, 6, 0, h + 0.3, 0), PAL.gold, undefined, { cell: 'gold', snow: 0 });
  return k;
}

// ---------------------------------------------------------------- campExtras

const TENT_UP = 0.2; // the platform's top over the highest ground under it

export function campExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  void ctx;
  const L = campLayout();
  const ground = (x: number, z: number) => track.terrainHeight(x, z);
  /** lowest and highest ground under a w x d footprint turned by yaw */
  const span = (x: number, z: number, w: number, d: number, yaw: number) => {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    let lo = ground(x, z), hi = lo;
    for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      const lx = (u * w) / 2, lz = (v * d) / 2;
      const h = ground(x + lx * c + lz * s, z - lx * s + lz * c);
      lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    return { lo, hi };
  };

  const z0 = new Kit('camp0'), z1 = new Kit('camp1');

  // tents on levelled dry-stone platforms
  const domes: InstanceItem[] = [], aframes: InstanceItem[] = [];
  for (const t of L.tents) {
    const w = 3.0, d = t.kind === 'dome' ? 2.6 : 2.4;
    const { lo, hi } = span(t.x, t.z, w, d, t.yaw);
    const top = hi + TENT_UP, base = lo - 0.3;
    const plat = sbox(w, top - base, d, 0, base, 0, t.yaw).translate(t.x, 0, t.z);
    z0.add(plat, '#ffffff', undefined, { cell: 'dryStone', repeat: [2, 1] });
    z1.add(plat.clone(), '#ffffff', undefined, { cell: 'dryStone', repeat: [2, 1] });
    (t.kind === 'dome' ? domes : aframes).push({ x: t.x, y: top, z: t.z, yaw: t.yaw, colour: t.colour });
  }

  // barrels: four standing in a square and one on top
  const barrels: InstanceItem[] = [];
  for (const b of L.stacks) {
    const y = ground(b.x, b.z) - 0.05;
    const c = Math.cos(b.yaw), s = Math.sin(b.yaw);
    for (const [u, v] of [[-0.31, -0.31], [0.31, -0.31], [0.31, 0.31], [-0.31, 0.31]]) {
      barrels.push({ x: b.x + u * c + v * s, y, z: b.z - u * s + v * c, yaw: b.yaw + u });
    }
    barrels.push({ x: b.x + 0.31 * c, y: y + 0.9, z: b.z - 0.31 * s, yaw: b.yaw });
  }
  void BARREL_STACK;

  // the puja mast, its stakes and its eight strings over the tents
  const mg = ground(L.mast.x, L.mast.z);
  z0.take(mast(L.mast.h, 0).place(L.mast.x, mg, L.mast.z));
  z1.take(mast(L.mast.h, 1).place(L.mast.x, mg, L.mast.z));
  const top = V(L.mast.x, mg + L.mast.h * 0.97, L.mast.z);
  for (const st of L.stakes) {
    const g = ground(st.x, st.z);
    z0.add(cyl(0.05, 0.07, st.h, 5, st.x, g - 0.2, st.z), PAL.dtimber);
    z0.add(cone(0.45, 0.5, 5, st.x, g - 0.15, st.z), '#ffffff', undefined, { cell: 'cairnStones' });
    addFlagString(top, V(st.x, g + st.h - 0.3, st.z), { sag: 0.04 });
  }

  // base camp's rails, bay by bay on the ground
  for (const r of L.rails) {
    const g = ground(r.x, r.z) - 0.1;
    z0.take(railBay(0).place(r.x, g, r.z, r.yaw));
    z1.take(railBay(1).place(r.x, g, r.z, r.yaw));
  }

  // the stands, each with a flag string along its back posts' tops
  for (const s of L.stands) {
    const { lo } = span(s.x, s.z, s.w, s.d, s.yaw);
    z0.take(stand(s, 0).place(s.x, lo, s.z, s.yaw));
    z1.take(stand(s, 1).place(s.x, lo, s.z, s.yaw));
    const c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    const lz = s.d / 2 - 0.1, y = lo + 0.8 + 2.6;
    const at = (lx: number) => V(s.x + lx * c + lz * sn, y, s.z - lx * sn + lz * c);
    addFlagString(at(-s.w / 2 + 0.1), at(s.w / 2 - 0.1), { sag: 0.05 });
  }

  zone('camp').add(z0, z1, 'A');

  // the yaks: 24 in the pasture, then the caravan (High), then 6 more (Ultra)
  const yaks: InstanceItem[] = L.yaks.map((y) => ({
    x: y.x, y: ground(y.x, y.z) - 0.05, z: y.z, yaw: y.yaw, colour: YAK_COATS[Math.floor(y.coat * 3)],
  }));

  defineInstanced('domeTent', { lod0: domeTent, material: 'A', shadows: true });
  defineInstanced('aFrame', { lod0: aFrame, material: 'A', shadows: false });
  defineInstanced('barrel', { lod0: barrel, material: 'A', shadows: false });
  defineInstanced('yak', { lod0: () => yak(0), lod1: () => yak(1), material: 'A', shadows: true, cap: { ...YAK_CAP } });
  addInstances('domeTent', domes);
  addInstances('aFrame', aframes);
  addInstances('barrel', barrels);
  addInstances('yak', yaks);
  return [];
}
