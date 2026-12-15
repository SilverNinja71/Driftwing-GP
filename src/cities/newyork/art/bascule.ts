// New York art module: the canal bascule (P3, CITY.md 7.1 and 6.3; LANDMARKS 4). Dock Street
// crosses the canal on a fixed granite counterweight pier (x 540–550.6) and a 30 m steel leaf from
// the hinge (x 550.6, sprint s 1,650) to its tip (x 580.6, s 1,680), raised by atan(2.5 / 30): the
// sprint's kicker. The engine draws the leaf's road surface; this module draws the leaf's steel
// underside and cross girders, its two side girders outside the guardrails (their railings end at
// most 2.4 m above the leaf), the counterweight in the granite pit, the east abutment, the
// operator hut at (526, 180) with its barrier arms raised straight up, and amber warning lights
// 4 m above the road at x 536, flashing at 1 Hz. The leaf never moves; nothing spans it.
//
// On the sprint the engine draws the leaf's road surface as the route's kicker (rampAt), so the leaf
// is raised wherever rampAt lifts the road; without that kicker it would lie flat, with no steel
// above the road. On the circuit, which doesn't drive Dock Street, the leaf is raised and this
// module's deck slab draws its road surface.

import * as THREE from 'three';
import { rampAt, type RampHit } from '../../../world/placements';
import { nyNaturalHeight } from '../land';
import { BASCULE } from '../places';
import type { ArtModule, PartOpts } from './core';
import { P3C, SPRINT, tbox, tbeam, tquad, tgeo, deckSlab, spanIdx, tileKit, DOWN } from './approaches';

export const bascule: ArtModule = (c) => {
  const S = c.tracks[SPRINT];
  if (!S) return [];
  const B = BASCULE;
  const z0 = B.z;
  const iHinge = S.nearestGlobal(B.hingeX, z0, 5.5);
  const yRoad = S.y[iHinge];
  // raised when the engine draws the kicker (or when this module draws the deck itself)
  const hit: RampHit = { h: 0, slope: 0 };
  const iMid = S.nearestGlobal((B.hingeX + B.tipX) / 2, z0, 5.5);
  const raised = c.route !== SPRINT || rampAt(S, iMid, 0, 0, hit).h > 0.3;
  const L = B.tipX - B.hingeX;
  const ang = raised ? Math.atan2(B.rise, L) : 0;
  const near = tileKit(c, (B.hingeX + B.tipX) / 2, z0, false), far = tileKit(c, (B.hingeX + B.tipX) / 2, z0, true);
  const N = near.kit, F = far.kit;
  const fh = far.hide;
  const gr: PartOpts = { colour: P3C.granite, rough: 0.82 };
  const gp: PartOpts = { colour: P3C.granitePale, rough: 0.8 };
  const gd: PartOpts = { colour: P3C.graniteDark, rough: 0.85 };
  const green: PartOpts = { colour: P3C.steelGreen, rough: 0.5, metal: 0.6 };
  const bed = -9.5, under = yRoad - 1.3;

  // ---- the counterweight pier: a granite U (the pit opens east under the hinge), its walls rising
  //      to a parapet outside the guardrails
  const px0 = B.pier[0], px1 = B.pier[1], pw = px1 - px0;
  for (const k of [N, F]) {
    const o = (p: PartOpts) => (k === F ? { ...p, hide: fh } : p);
    tbox(k, 'support', 2.2, under - bed, 22, px0 + 1.1, bed, z0, 0, o(gr)); // the back wall
    tbox(k, 'support', pw, 3.5, 22, (px0 + px1) / 2, bed, z0, 0, o(gd)); // the floor
    for (const sz of [-1, 1]) {
      tbox(k, 'support', pw, under - bed, 2.0, (px0 + px1) / 2, bed, z0 + sz * 8.0, 0, o(gr));
      tbox(k, 'parapet', pw, yRoad + 0.95 - bed, 1.5, (px0 + px1) / 2, bed, z0 + sz * 10.75, 0, o(gr));
    }
  }
  for (const sz of [-1, 1]) {
    tbox(N, 'parapet', pw + 0.4, 0.3, 1.8, (px0 + px1) / 2, yRoad + 0.95, z0 + sz * 10.75, 0, gp); // coping
    tbox(N, 'parapet', pw + 0.3, 1.6, 1.7, (px0 + px1) / 2, bed + 9.5 - 0.6, z0 + sz * 10.75, 0, { colour: P3C.graniteWet, rough: 0.5 }); // the tide line
  }

  // ---- the east abutment
  const ax0 = B.tipX, ax1 = B.tipX + 7;
  for (const k of [N, F]) {
    const o = (p: PartOpts) => (k === F ? { ...p, hide: fh } : p);
    tbox(k, 'support', ax1 - ax0, under - bed, 18, (ax0 + ax1) / 2, bed, z0, 0, o(gr));
    for (const sz of [-1, 1]) tbox(k, 'parapet', ax1 - ax0, yRoad + 0.95 - bed, 1.5, (ax0 + ax1) / 2, bed, z0 + sz * 10.75, 0, o(gr));
  }
  for (const sz of [-1, 1]) tbox(N, 'parapet', ax1 - ax0 + 0.4, 0.3, 1.8, (ax0 + ax1) / 2, yRoad + 0.95, z0 + sz * 10.75, 0, gp);
  tbox(N, 'support', 0.4, 1.4, 18, ax0 + 0.2, under - 1.4, z0, 0, gp); // the bearing course at the tip

  // ---- the leaf, in its own frame: u along from the hinge, v up from the leaf's top surface
  const ca = Math.cos(ang), sa = Math.sin(ang);
  const LP = (u: number, v: number, z: number) => new THREE.Vector3(B.hingeX + u * ca - v * sa, yRoad + u * sa + v * ca, z);
  const leafM = new THREE.Matrix4().makeRotationZ(ang).premultiply(new THREE.Matrix4().makeTranslation(B.hingeX, yRoad, 0));
  const half = 8.6; // the leaf's own deck reaches the guardrails
  for (const k of [N, F]) {
    const hide = k === F ? fh : undefined;
    const steel: PartOpts = { ...green, hide };
    // the underside plate and its edges
    tquad(k, 'leaf', LP(0, -1.3, z0 - half), LP(L, -1.3, z0 - half), LP(L, -1.3, z0 + half), LP(0, -1.3, z0 + half), steel, DOWN);
    for (const sz of [-1, 1]) tquad(k, 'leaf', LP(0, -1.3, z0 + sz * half), LP(L, -1.3, z0 + sz * half), LP(L, -0.05, z0 + sz * half), LP(0, -0.05, z0 + sz * half), steel, new THREE.Vector3(0, 0, sz));
    tquad(k, 'leaf', LP(L, -1.3, z0 - half), LP(L, -1.3, z0 + half), LP(L, -0.05, z0 + half), LP(L, -0.05, z0 - half), steel, new THREE.Vector3(1, 0, 0));
    // the side girders outside the guardrails: 0.7 m webs from the 8 m tail to the tip, 2.4 m deep
    // at the hinge and 0.6 at the tip, their tops 1.1 m over the leaf
    for (const sz of [-1, 1]) {
      const s = new THREE.Shape([new THREE.Vector2(-8, -2.4), new THREE.Vector2(L, -0.6), new THREE.Vector2(L, 1.1), new THREE.Vector2(-8, 1.1)]);
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.7, bevelEnabled: false });
      g.translate(0, 0, z0 + sz * 9.45 - 0.35);
      tgeo(k, 'leaf-girder', g, leafM, steel);
      g.dispose();
    }
  }
  // cross girders under the leaf every 5 m, the counterweight on the tail, the railings
  for (let u = 2.5; u < L; u += 5) {
    const p = LP(u, -1.7, z0);
    tbox(N, 'leaf', 0.45, 0.8, 2 * half, p.x, p.y - 0.4, z0, 0, green);
  }
  const cw = new THREE.BoxGeometry(7, 6.5, 13);
  cw.translate(-4.2, -1.3 - 3.25 - 0.2, z0);
  tgeo(N, 'leaf', cw, leafM, { colour: P3C.concrete, rough: 0.9 });
  cw.dispose();
  for (const sz of [-1, 1]) {
    const z = z0 + sz * 9.45;
    // the railing on each girder: from 1.1 to 2.2 m over the leaf (at most 2.4)
    tquad(c.lattice, 'leaf-girder', LP(-6, 1.1, z), LP(L, 1.1, z), LP(L, 2.2, z), LP(-6, 2.2, z), { colour: P3C.steelGreen, rough: 0.5, metal: 0.6, pattern: 2 });
    // the top flange
    tbeam(N, 'leaf-girder', LP(-8, 1.04, z), LP(L, 1.04, z), 0.9, 0.12, green);
  }

  // ---- the operator hut at (526, 180): brick, a glazed cab, a copper pyramid roof (12 x 12 x 12)
  const H = B.hut;
  const hg = nyNaturalHeight(H.x, H.z);
  const hutK = tileKit(c, H.x, H.z, false).kit, hutF = tileKit(c, H.x, H.z, true);
  for (const k of [hutK, hutF.kit]) {
    const hide = k === hutF.kit ? hutF.hide : undefined;
    tbox(k, 'hut', H.w - 2, 6.5, H.d - 2, H.x, hg - 0.3, H.z, 0, { colour: P3C.brick, rough: 0.85, windows: k === hutK ? 2 : 0, hide });
    tbox(k, 'hut', H.w - 1, 3.0, H.d - 1, H.x, hg + 6.2, H.z, 0, { colour: '#b88a4e', rough: 0.2, glow: 0.45, hide });
    tbox(k, 'hut', H.w - 0.4, 0.5, H.d - 0.4, H.x, hg + 9.2, H.z, 0, { colour: P3C.granitePale, rough: 0.7, hide });
    const roof = new THREE.ConeGeometry(H.w / Math.SQRT2, H.h - 9.7, 4);
    roof.rotateY(Math.PI / 4);
    tgeo(k, 'hut', roof, new THREE.Matrix4().makeTranslation(H.x, hg + 9.7 + (H.h - 9.7) / 2, H.z), { colour: P3C.copper, rough: 0.5, metal: 0.5, hide });
    roof.dispose();
  }
  // a lantern on the roof's tip
  tbox(hutK, 'hut', 0.5, 0.6, 0.5, H.x, hg + H.h - 0.4, H.z, 0, { colour: '#ffb020', glow: 2 });
  // the two barrier arms beside the road, raised straight up (red and white bands)
  for (const sz of [-1, 1]) {
    const z = z0 + sz * 9.8, x = B.lights[0] - 3;
    tbox(hutK, 'barrier', 0.5, 1.2, 0.5, x, yRoad, z, 0, { colour: P3C.white, rough: 0.6 });
    for (let q = 0; q < 7; q++) tbox(hutK, 'barrier', 0.22, 1, 0.22, x, yRoad + 1.2 + q, z, 0, { colour: q % 2 ? P3C.white : P3C.red, rough: 0.5 });
  }

  // ---- the warning lights: a post each side at x 536, two amber heads 4 m over the road
  const [wx, wy] = B.lights;
  for (const sz of [-1, 1]) {
    const z = z0 + sz * 10.4;
    tbox(hutK, 'signal', 0.25, wy + 0.8, 0.25, wx, yRoad, z, 0, { colour: P3C.iron, rough: 0.5, metal: 0.5 });
    tbox(hutK, 'signal', 0.2, 0.2, 1.6, wx, yRoad + wy + 0.35, z, 0, { colour: P3C.iron, rough: 0.5, metal: 0.5 });
    for (const [dz, ph] of [[-0.6, 0], [0.6, 0.5]] as const) {
      tbox(hutK, 'signal', 0.5, 0.5, 0.5, wx, yRoad + wy - 0.25, z + dz, 0, { colour: '#ffb020', glow: 1.5 });
      c.glows.push({ x: wx - 0.3, y: yRoad + wy, z: z + dz, colour: '#ffb020', size: 1.3, intensity: 3, blink: 1, phase: ph, kind: 'warning' });
    }
  }
  c.lights.push({ x: wx, y: yRoad + wy, z: z0, colour: '#ffb020', radius: 18, gain: 1.2 });

  // ---- on the circuit, Dock Street's leaf and its approaches carry no engine road: the deck
  if (c.route !== SPRINT) {
    const span = (S.def.dressedSpans ?? []).find((d) => d.dress === 'newyork-bascule');
    if (span) {
      const [i0, i1] = spanIdx(S, span.from, span.to);
      deckSlab(c, S, i0, i1, { style: 'steel', far: true, kitFor: (x, z, f) => tileKit(c, x, z, f) });
    }
  }

  // ---- replay-camera blockers: the pit, the abutment, the hut
  for (const sz of [-1, 1]) c.bands.push({ x: (px0 + px1) / 2, z: z0 + sz * 10, r: 3, y0: bed, y1: yRoad + 1 });
  c.bands.push({ x: H.x, z: H.z, r: 6.5, y0: hg, y1: hg + H.h });
  return [];
};
