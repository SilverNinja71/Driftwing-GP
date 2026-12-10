// G4 Circus–San Gregorio (P4; CITY.md 4.5, 6.1, 6.5, 15 P4; LANDMARKS 3.3, 4.4, 7.5): the Arcus
// Neroniani's 300 m arcade with its skew road arch over San Gregorio, the Palatine's brick
// substructures, and the Circus's spina with its metae, obelisk and seven bronze dolphins.
// Every part builds world-space geometry in the one stone material.
//
// Winding: romeStone is FrontSide. geo.ts's reveal(pts, z0, z1) faces into the opening only when
// z0 < z1 (back, front), so every reveal here is built that way; openingBay is used only for its
// face (its own reveal is popped), and every hand-made quad is ordered so its normal points out.

import * as THREE from 'three';
import type { GroupPart, PartContext } from './groups';
import { Kit, V, sbox, boxFaces, blk, cyl, sphere, lathe, face, reveal, archOutline, openingBay, quad, fan, planarUv, kitGeometry } from './geo';
import { LANDMARKS_AT, AQUEDUCT_ARCH } from '../places';

type Lod = 0 | 1 | 2;
type Ground = (x: number, z: number) => number;
const M4 = () => new THREE.Matrix4();
const hash = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const lm = (kind: string) => LANDMARKS_AT.find((l) => l.kind === kind)!;
/** a FixedProp's yaw from its footprint's layout angle (rot = -a) */
const yawOf = (kind: string) => { const f = lm(kind).footprint; return f.shape === 'circ' ? 0 : -f.a; };

// ---------- quads with a known facing (local frame) ----------
/** a face in the plane z = const, facing +z (dir 1) or -z (dir -1) */
export function wallZ(x0: number, x1: number, y0: number, y1: number, z: number, dir: 1 | -1) {
  return dir > 0 ? quad(V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)) : quad(V(x1, y0, z), V(x0, y0, z), V(x0, y1, z), V(x1, y1, z));
}
/** a face in the plane x = const, facing +x (dir 1) or -x (dir -1) */
export function wallX(z0: number, z1: number, y0: number, y1: number, x: number, dir: 1 | -1) {
  return dir > 0 ? quad(V(x, y0, z1), V(x, y0, z0), V(x, y1, z0), V(x, y1, z1)) : quad(V(x, y0, z0), V(x, y0, z1), V(x, y1, z1), V(x, y1, z0));
}
/** a horizontal face at y, facing up */
export const floorUp = (x0: number, x1: number, z0: number, z1: number, y: number) => quad(V(x0, y, z1), V(x1, y, z1), V(x1, y, z0), V(x0, y, z0));
/** a horizontal face at y, facing down */
export const floorDown = (x0: number, x1: number, z0: number, z1: number, y: number) => quad(V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1));

/** a front face built at z = 0 (facing +z) moved to +depth/2, and its copy turned round to -depth/2 */
function both(bk: Kit, depth: number) {
  const back = bk.clone();
  back.apply(M4().makeRotationY(Math.PI));
  bk.apply(M4().makeTranslation(0, 0, depth / 2));
  back.apply(M4().makeTranslation(0, 0, -depth / 2));
  return bk.take(back);
}

// =====================================================================================
// The Arcus Neroniani and its road arch (LANDMARKS 3.3, 7.5; CITY.md 6.1, 6.5)
// =====================================================================================

/** The aqueduct's frame: centre, yaw (the arch prop's rot; local +x runs along the aqueduct),
 *  the road there (San Gregorio runs due south along x = cx), the road arch and the arcade. */
export const AQ = {
  cx: AQUEDUCT_ARCH.x, cz: AQUEDUCT_ARCH.z, yaw: AQUEDUCT_ARCH.rot, roadY: AQUEDUCT_ARCH.y,
  /** springing 5.2 m over the road, crown y 32.5 (CITY.md 4.5, 6.1) */
  spring: AQUEDUCT_ARCH.y + 5.2, crown: 32.5,
  /** the asphalt edge: a profile vertex sits exactly there */
  edge: 6.5,
  /** the gate block: half its length square to the road, its depth, the impost cornice */
  gateHalf: 17.4, depth: 7, attic: 33.8,
  /** the arcade: half length, bays, arch span and springing, the specus top */
  half: 150, bay: 8, span: 5.4, arcSpring: 36.3, top: 44.5,
};
/** the road arch's radius square to the road = the piers' inner faces' distance from the centre line */
export const AQ_R = AQ.crown - AQ.spring;

/** The skew frame (X across the road from its centre line, y, w square to the aqueduct's faces) to
 *  world: pier faces X = const run parallel to the road, faces w = const parallel to the aqueduct. */
export function skewToWorld(X: number, y: number, w: number): [number, number, number] {
  return [AQ.cx + X, y, AQ.cz - X * Math.tan(AQ.yaw) + w / Math.cos(AQ.yaw)];
}

/** The road arch's intrados square to the road, left jamb foot to right jamb foot: a semicircle of
 *  radius AQ_R springing at AQ.spring, with extra vertices exactly over the asphalt edges. */
export function gateProfile(y0: number, segs: number): [number, number][] {
  const R = AQ_R;
  const ang: number[] = [];
  for (let k = 0; k <= segs; k++) ang.push(Math.PI * (1 - k / segs));
  const ae = Math.acos(AQ.edge / R);
  ang.push(ae, Math.PI - ae);
  const uniq = [...new Set(ang.map((a) => Math.round(a * 1e6) / 1e6))].sort((a, b) => b - a);
  return [[-R, y0], ...uniq.map((a): [number, number] => [R * Math.cos(a), AQ.spring + R * Math.sin(a)]), [R, y0]];
}

/** The travertine gate block over the road, built square to the road and sheared into the skew. */
function roadGate(lod: Lod): Kit {
  const g = new Kit();
  const H = AQ.gateHalf, D = AQ.depth, y0 = AQ.roadY - 0.6, yA = AQ.attic, R = AQ_R;
  const prof = gateProfile(y0, lod === 0 ? 16 : 8);
  const front = new Kit();
  front.add(face([[-H, y0], ...prof, [H, y0], [H, yA], [-H, yA]]), 'rustic', '#ffffff', 0.6);
  // flat pilasters framing the arch on both faces
  for (const sx of [-1, 1]) front.add(boxFaces(2.2, yA - 1.4 - y0, 0.5, '+x-x+z+y', sx * (R + 2.3), y0, 0), 'rustic', '#ece2cc', 0.6);
  g.take(both(front, D));
  // the full-depth soffit and the piers' inner faces (reveal back -> front: faces the opening)
  g.add(reveal(prof, -D / 2, D / 2), 'trav', '#d8ccb4', 0.6);
  // the block's ends, where the arcade meets it
  for (const sx of [-1, 1] as const) g.add(wallX(-D / 2, D / 2, y0, yA, sx * H, sx), 'rustic', '#ffffff', 0.6);
  // impost cornice, the plain attic (no inscription), its cornice, the twin specus in tuff
  g.add(boxFaces(2 * H + 1, 0.8, D + 1, '+x-x+y-y+z-z', 0, yA, 0), 'trav', '#f0e6d2', 0.6);
  blk(g, -H, H, -D / 2 + 0.3, D / 2 - 0.3, yA + 0.8, 40.5, 'trav', '#ffffff', '+x-x+y+z-z', 0.6);
  g.add(boxFaces(2 * H + 0.8, 0.6, D + 0.2, '+x-x+y-y+z-z', 0, 40.5, 0), 'trav', '#f0e6d2', 0.6);
  blk(g, -H, H, -2.0, 2.0, 41.1, AQ.top, 'tuff', '#ffffff', '+x-x+y+z-z');
  return g.warp(skewToWorld);
}

/** The brick arcade both ways from the gate (a port of lm/rome.ts aqueduct()). */
function arcade(ground: Ground, lod: Lod): Kit {
  const local = new Kit();
  const c = Math.cos(AQ.yaw), s = Math.sin(AQ.yaw);
  const world = (u: number, w: number): [number, number] => [AQ.cx + c * u + s * w, AQ.cz - s * u + c * w];
  const gl = (u: number) => {
    let m = Infinity;
    for (const w of [-1.6, 1.6]) for (const du of [-2.7, 0, 2.7]) { const [x, z] = world(u + du, w); m = Math.min(m, ground(x, z)); }
    return m;
  };
  const segs = lod === 0 ? 8 : lod === 1 ? 3 : 2;
  // the first bay starts just inside the skewed gate block
  const u0 = AQ.gateHalf / c - 0.3;
  for (const sx of [-1, 1] as const) {
    let n = 0;
    for (; ; n++) {
      const uc = sx * (u0 + AQ.bay / 2 + AQ.bay * n);
      if (Math.abs(uc) + AQ.bay / 2 > AQ.half) break;
      const y0 = Math.min(gl(uc), AQ.roadY + 10) - 1.0, ys = AQ.arcSpring;
      const bk = new Kit();
      if (ys - y0 > 3) {
        const hole = archOutline(AQ.span, y0, ys, segs);
        openingBay(bk, AQ.bay, y0, 40.5, hole, 0, { face: 'brick', reveal: 'brickDark' }, '#ffffff', 0, 0);
        bk.parts.pop(); // openingBay's own zero-depth reveal
        both(bk, 3.2);
        bk.add(reveal(hole, -1.6, 1.6), 'brickDark');
        if (lod === 0 && ys - y0 > 14) bk.add(boxFaces(2.9, 0.5, 3.7, '+x-x+y-y+z-z', -AQ.bay / 2, 27, 0), 'trav', '#e0d0b0');
      } else {
        bk.add(face([[-AQ.bay / 2, y0], [AQ.bay / 2, y0], [AQ.bay / 2, 40.5], [-AQ.bay / 2, 40.5]]), 'brick');
        both(bk, 3.2);
      }
      // the specus: a brick channel with a tuff lid
      blk(bk, -AQ.bay / 2, AQ.bay / 2, -1.8, 1.8, 40.5, AQ.top, 'brick', '#c07850', '+y+z-z');
      bk.apply(M4().makeTranslation(uc, 0, 0));
      local.take(bk);
    }
    // the cut end
    const ue = sx * (u0 + AQ.bay * n);
    const ge = gl(ue - (sx * AQ.bay) / 2) - 1;
    local.add(wallX(-1.8, 1.8, ge, AQ.top, ue, sx), 'brickDark');
  }
  return local.place(AQ.cx, 0, AQ.cz, AQ.yaw);
}

/** The whole aqueduct at a level (LOD2 is LOD1 with two-segment arcade arches, LANDMARKS 2). */
export function aqueduct(ground: Ground, lod: Lod): Kit {
  return new Kit('aqueduct').take(roadGate(Math.min(lod, 1) as Lod)).take(arcade(ground, lod));
}

// =====================================================================================
// The Palatine's substructures (LANDMARKS 4.4): three tiers of brick arches stepping up the hill
// above the Circus, the front tier with real openings, the back tiers painted, ragged tops.
// =====================================================================================
const PAL_LM = lm('rome-lm-palatine');
export const PAL = {
  x: PAL_LM.x, z: PAL_LM.z, yaw: yawOf('rome-lm-palatine'), half: 105, bay: 6,
  /** each tier's front and back (local z; +z faces the Circus) and its top (y) */
  tiers: [{ front: 22, back: 8, top: 27 }, { front: 8, back: -6, top: 36 }, { front: -6, back: -22, top: 45 }],
};

export function palatine(ground: Ground, lod: Lod): Kit {
  const k = new Kit('palatine');
  const c = Math.cos(PAL.yaw), s = Math.sin(PAL.yaw);
  // local (u, w) -> world: local +x = (cos yaw, -sin yaw), local +z = (sin yaw, cos yaw)
  const gAt = (u: number, w: number) => ground(PAL.x + c * u + s * w, PAL.z - s * u + c * w);
  const nb = Math.round((2 * PAL.half) / PAL.bay);
  // the east end (local +x, where the hill ends) is the most ruined
  const ruin = (u: number) => Math.max(0, (u - 30) / 75) * 9;
  const group = lod === 0 ? 1 : lod === 1 ? 1 : 5;
  for (let ti = 0; ti < PAL.tiers.length; ti++) {
    const T = PAL.tiers[ti];
    for (let b0 = 0; b0 < nb; b0 += group) {
      const b1 = Math.min(nb, b0 + group);
      const x0 = -PAL.half + b0 * PAL.bay, x1 = -PAL.half + b1 * PAL.bay, xc = (x0 + x1) / 2;
      let gF = Infinity, top = 0;
      for (let b = b0; b < b1; b++) top += T.top - ruin(-PAL.half + (b + 0.5) * PAL.bay) - 1.6 * hash(b * 7 + ti * 131);
      top /= b1 - b0;
      for (const u of [x0, xc, x1]) for (const dw of [-1.5, 1.5]) gF = Math.min(gF, gAt(u, T.front + dw));
      const y0 = gF - 1;
      if (top < y0 + 1.5) continue; // the hill swallows it
      // the front face
      if (lod === 0 && ti === 0 && top - gF >= 4.5) {
        const ys = Math.min(top - 3.4, y0 + Math.max(3, (top - y0) * 0.55));
        const hole = archOutline(4, y0, ys, 6);
        const bk = new Kit();
        openingBay(bk, PAL.bay, y0, top, hole, 0, { face: 'brick', reveal: 'brick' }, '#ffffff', 0, 0);
        bk.parts.pop();
        bk.add(reveal(hole, -2.5, 0), 'brick', '#b08070');
        bk.add(wallZ(-2.2, 2.2, y0, ys + 2.2, -2.5, 1), 'hypo');
        bk.apply(M4().makeTranslation(xc, 0, T.front));
        k.take(bk);
      } else {
        k.add(planarUv(wallZ(x0, x1, y0, top, T.front, 1), PAL.bay, 10, x0, top), 'arcadeBrick');
      }
      // the terrace on top, ruined, grassed over
      if (lod < 2 || ti === PAL.tiers.length - 1) k.add(floorUp(x0, x1, T.back, T.front, top - 0.5), 'brick', '#a89a6a');
      // the back wall of the last tier, seen from the hill
      if (ti === PAL.tiers.length - 1 && lod === 0) {
        let gB = Infinity;
        for (const u of [x0, xc, x1]) gB = Math.min(gB, gAt(u, T.back));
        if (gB < top - 0.8) k.add(wallZ(x0, x1, gB - 1, top, T.back, -1), 'brick');
      }
      // the end walls
      for (const [edge, dir] of [[-PAL.half, -1], [PAL.half, 1]] as const) {
        if ((dir < 0 && b0 !== 0) || (dir > 0 && b1 !== nb)) continue;
        let gE = Infinity;
        for (const w of [T.front, (T.front + T.back) / 2, T.back]) gE = Math.min(gE, gAt(edge, w));
        if (gE < top - 0.5) k.add(wallX(T.back, T.front, gE - 1, top, edge, dir), 'brick');
      }
    }
  }
  return k.place(PAL.x, 0, PAL.z, PAL.yaw);
}

// =====================================================================================
// The Circus Maximus's spina (LANDMARKS 4.4): a long low wall with a water channel, the metae at
// both ends, the obelisk (32 m), the seven bronze dolphins and the seven eggs.
// =====================================================================================
const SP_LM = lm('rome-lm-spina');
export const SPINA = { x: SP_LM.x, z: SP_LM.z, yaw: yawOf('rome-lm-spina'), half: 166, w: 8, rise: 2, obelisk: 32 };

/** a bronze dolphin, head down towards the track (LANDMARKS 4.4: generic, not a copy) */
function dolphin(k: Kit, x: number, y: number, z: number) {
  const body = lathe([[0, 0], [0.17, 0.32], [0.11, 0.8], [0, 1.05]], 3);
  const tail = fan([V(-0.32, -0.12, 0), V(0, 0.06, 0), V(0.32, -0.12, 0)]);
  const tailBack = fan([V(0.32, -0.12, 0), V(0, 0.06, 0), V(-0.32, -0.12, 0)]);
  const m = M4().makeTranslation(x, y, z).multiply(M4().makeRotationX(2.4));
  for (const g of [body, tail, tailBack]) k.add(g.applyMatrix4(m), 'bronze');
}

export function circus(ground: Ground, lod: Lod): Kit {
  const k = new Kit('circus');
  const c = Math.cos(SPINA.yaw), s = Math.sin(SPINA.yaw);
  const gAt = (u: number, w: number) => ground(SPINA.x + c * u + s * w, SPINA.z - s * u + c * w);
  let gMin = Infinity;
  for (let u = -SPINA.half; u <= SPINA.half; u += 16) for (const w of [-4, 0, 4]) gMin = Math.min(gMin, gAt(u, w));
  const g0 = gAt(0, 0), yTop = g0 + SPINA.rise, yb = gMin - 0.6, H = SPINA.half, W = SPINA.w / 2;
  // the wall
  k.add(boxFaces(2 * H, yTop - yb, SPINA.w, '+x-x+z-z', 0, yb, 0), 'trav');
  k.add(floorUp(-H, H, 2.5, W, yTop), 'trav', '#f0e6d2');
  k.add(floorUp(-H, H, -W, -2.5, yTop), 'trav', '#f0e6d2');
  // the water channel along its top
  k.add(floorUp(-H, H, -2.5, 2.5, yTop - 0.25), 'water');
  k.add(wallZ(-H, H, yTop - 0.25, yTop, 2.5, -1), 'trav');
  k.add(wallZ(-H, H, yTop - 0.25, yTop, -2.5, 1), 'trav');
  // the metae: three gilt-capped cones 6 m on a half-round base at each end
  const ms = lod === 0 ? 6 : 4;
  for (const sx of [-1, 1]) {
    k.add(cyl(W, W, yTop - yb, ms, sx * H, yb, 0, false, sx > 0 ? 0 : Math.PI, Math.PI), 'trav');
    if (lod < 2) for (const w of [-2.2, 0, 2.2]) {
      k.add(cyl(0.25, 0.85, 5.2, ms, sx * (H + 1.5), yTop, w, true), 'marble', '#e8dcc4', 0.3);
      k.add(cyl(0, 0.35, 0.8, ms, sx * (H + 1.5), yTop + 5.2, w, true), 'gilt');
    }
  }
  // the obelisk on the spina's middle: plinth, pedestal, a 24 m granite shaft, pyramidion, gilt ball;
  // its top is SPINA.obelisk over the ground
  k.add(sbox(5.2, 0.6, 5.2, 0, yTop, 0), 'trav', '#ffffff', 0.6);
  k.add(boxFaces(4.2, 3.8, 4.2, '+x-x+y+z-z', 0, yTop + 0.6, 0), 'trav', '#ffffff', 0.6);
  const ys = yTop + 4.4, r0 = 2.4 / Math.SQRT2, r1 = 1.6 / Math.SQRT2;
  k.add(cyl(r1, r0, 24, 4, 0, ys, 0, true, Math.PI / 4), 'frieze', '#a4878c', 0.6);
  k.add(new THREE.ConeGeometry(r1, 1.2, 4, 1, true, Math.PI / 4).translate(0, ys + 24.6, 0), 'gilt', '#ffffff', 0.6);
  if (lod === 0) k.add(sphere(0.2, 6, 4, 0, ys + 25.6, 0), 'gilt');
  if (lod < 2) {
    // the lap counters: the dolphins' frame and the eggs' frame
    for (const [uc, eggs] of [[60, false], [-60, true]] as const) {
      for (const dx of [-3.8, 3.8]) k.add(boxFaces(0.3, 3.2, 0.3, '+x-x+z-z', uc + dx, yTop, 0), 'bronze');
      k.add(boxFaces(8, 0.3, 0.3, '+x-x+y-y+z-z', uc, yTop + 3.2, 0), 'bronze');
      if (lod === 1) continue;
      for (let i = 0; i < 7; i++) {
        const x = uc - 3 + i;
        if (eggs) k.add(lathe([[0, 0], [0.22, 0.2], [0.17, 0.48], [0, 0.62]], 3, x, yTop + 3.5, 0), 'marble', '#efe6d2', 0, true);
        else dolphin(k, x, yTop + 4.25, 0);
      }
    }
  }
  return k.place(SPINA.x, 0, SPINA.z, SPINA.yaw);
}

// =====================================================================================
export const groundOf = (ctx: PartContext): Ground => (ctx.track ? (x, z) => ctx.track.terrainHeight(x, z) : (x, z) => ctx.land.height(x, z));
const fineOf = (lod: Lod, ctx: PartContext) => lod === 0 && ctx.preset?.name !== 'low';

export function parts(): GroupPart[] {
  return [
    { group: 'g4', name: 'rome-g4-aqueduct', build: (lod, ctx) => kitGeometry(aqueduct(groundOf(ctx), lod), { fine: fineOf(lod, ctx) }) },
    { group: 'g4', name: 'rome-g4-palatine', build: (lod, ctx) => kitGeometry(palatine(groundOf(ctx), lod), { fine: fineOf(lod, ctx) }) },
    { group: 'g4', name: 'rome-g4-circus', build: (lod, ctx) => kitGeometry(circus(groundOf(ctx), lod), { fine: fineOf(lod, ctx) }) },
  ];
}
