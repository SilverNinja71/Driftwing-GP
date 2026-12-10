// G2 Fori (P3; CITY.md 6.1 and 6.6, LANDMARKS 4.2): the Basilica of Maxentius and the Temple of Venus
// and Rome at their moved centres, the temple's bell tower, and the fora's columns standing in the
// excavated basins below the Fori avenue on both sides (terrain.ts BASINS): the three columns of
// Venus Genetrix (Caesar's forum, south of the avenue), the Colonnacce (Nerva's) and Mars Ultor's
// three columns with its stair and the tuff firewall behind (Augustus's), north of it.
//
// Every builder works in the avenue's frame: local x along U (the avenue's direction), local z along
// R (to its right, towards the amphitheatre), y absolute up from the builder's base. Kit.place with
// yaw = -atan2(U.z, U.x) turns that frame onto the world.

import type { GroupPart, PartContext } from './groups';
import { BASINS } from '../terrain';
import { LANDMARKS_AT, P0, R, U } from '../places';
import {
  Kit, THREE, boxFaces, column, cyl, face, sphere, stair, planarUv, kitGeometry,
} from './geo';
import { campanile, darkBack, disc, flip, inReveal, lowGround } from './far';

type Land = PartContext['land'];

/** the avenue's yaw: local +x along U, local +z along R */
export const FORI_YAW = -Math.atan2(U[1], U[0]);
/** world (x, z) of the avenue-frame point (s along U from P0, o to its right) */
export const atSO = (s: number, o: number) => ({ x: P0[0] + U[0] * s + R[0] * o, z: P0[1] + U[1] * s + R[1] * o });
/** a world point's (s, o) in the avenue frame */
export const toSO = (x: number, z: number) => ({ s: (x - P0[0]) * U[0] + (z - P0[1]) * U[1], o: (x - P0[0]) * R[0] + (z - P0[1]) * R[1] });

const lm = (kind: string) => LANDMARKS_AT.find((l) => l.kind === kind)!;
const basin = (name: string) => BASINS.find((b) => b.name === name)!;

/** the ground under a builder centred at (x, z): its height there and how far the walls must reach down */
function seat(land: Land, x: number, z: number, hx: number, hz: number) {
  const y0 = land.height(x, z);
  return { y0, foot: Math.max(0.5, y0 - lowGround(land, x, z, hx, hz, FORI_YAW) + 0.8) };
}

/** an arch from (-w/2, ys) over to (w/2, ys), rising `rise`, `segs` steps (no jambs) */
function arc(cx: number, w: number, ys: number, rise: number, segs: number): [number, number][] {
  const r = (rise * rise + (w / 2) ** 2) / (2 * rise), cy = ys + rise - r;
  const a0 = Math.atan2(ys - cy, -w / 2), a1 = Math.atan2(ys - cy, w / 2);
  const pts: [number, number][] = [];
  for (let k = 0; k <= segs; k++) { const a = a0 + (a1 - a0) * (k / segs); pts.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); }
  pts[0] = [cx - w / 2, ys]; pts[segs] = [cx + w / 2, ys];
  return pts;
}
/** a window: jambs from y0 to the springing, then a round head (clockwise seen from the front) */
function win(cx: number, w: number, y0: number, y1: number, segs: number): [number, number][] {
  return [[cx - w / 2, y0], ...arc(cx, w, y1 - w / 2, w / 2, segs), [cx + w / 2, y0]];
}

// =====================================================================================
// The Basilica of Maxentius (100 x 64 m): the surviving north aisle's three coffered barrel vaults,
// open south onto the lost nave; its brick north wall to the avenue (local -z) with two tiers of
// arched windows and Constantine's apse bulging from the middle bay; the nave's springers and the
// stumps of its piers to the south.
// =====================================================================================
const MAX = { zN: -32, zS: -12, T: 3, H: 27, bays: [-23.5, 0, 23.5], span: 20.5, pier: 3, ys: 14.25 };
const PIERS = [-35.25, -11.75, 11.75, 35.25];

function maxentius(lod: 0 | 1 | 2, land: Land): Kit {
  const L0 = lm('rome-lm-maxentius');
  const { y0, foot } = seat(land, L0.x, L0.z, 50, 32);
  const k = new Kit('maxentius');
  const { zN, zS, T, H, ys } = MAX, W = 73.5, r = MAX.span / 2;
  const glowV = 0.5;
  // the north wall's outer face (built facing +z, turned to face -z at zN)
  if (lod === 0) {
    const holes: [number, number][][] = [];
    for (const bx of MAX.bays) for (const dx of [-6.5, 0, 6.5]) {
      holes.push(win(bx + dx, 4.2, 15.5, 23.5, 5));
      if (bx !== 0) holes.push(win(bx + dx, 4.2, 4.5, 12.5, 5));
    }
    const wall = new Kit();
    wall.add(face([[-W / 2, -foot], [W / 2, -foot], [W / 2, H], [-W / 2, H]], holes), 'brick', '#c27a52');
    for (const h of holes) {
      wall.add(inReveal([...h, h[0]], 1.6), 'brick', '#a86848');
      wall.add(darkBack(h, -1.6), 'dark');
    }
    wall.apply(new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0, zN));
    k.take(wall);
  } else {
    // the far levels paint the windows on with the arched-brick cell
    const g = planarUv(new THREE.PlaneGeometry(W, H + foot).translate(0, (H - foot) / 2, 0), W / 9, (H + foot) / 2, -W / 2, -foot);
    k.add(g.rotateY(Math.PI).translate(0, 0, zN), 'arcadeBrick', '#ffffff');
  }
  // the wall's ends and inner face (the vaults' back)
  k.add(boxFaces(W, H + foot, T, '+x-x+z', 0, -foot, zN + T / 2), 'brick', '#b87050');
  // Constantine's apse: a half drum with a half dome, bulging north from the middle bay
  const aSeg = lod === 0 ? 10 : lod === 1 ? 8 : 6;
  k.add(cyl(10, 10, 17 + foot, aSeg, 0, -foot, zN, true, Math.PI / 2, Math.PI), 'brick', '#b86e4a');
  k.add(sphere(10, aSeg, lod === 0 ? 3 : 2, 0, 17, zN, Math.PI, Math.PI, 0, Math.PI / 2), 'tiles', '#c0a080');
  // the three vaults: coffered intrados open south, the arch faces above them, the piers between
  const vSeg = lod === 0 ? 10 : lod === 1 ? 6 : 4;
  for (const bx of MAX.bays) {
    const pts = arc(bx, MAX.span, ys, r, vSeg);
    k.add(inReveal(pts, zS - (zN + T)).translate(0, 0, zS), 'coffer', '#ffffff', glowV);
    k.add(face(([...pts.slice().reverse(), [bx - r, H], [bx + r, H]] as [number, number][]).reverse()).translate(0, 0, zS), 'brick', '#c27a52', glowV * 0.5);
  }
  if (lod < 2) {
    for (const px of PIERS) k.add(boxFaces(MAX.pier, ys + foot, zS - (zN + T), '+x-x+z', px, -foot, (zS + zN + T) / 2), 'brick', '#b87050', glowV * 0.6);
  } else {
    // one plane for the piers' faces at the far level
    for (const px of PIERS) k.add(boxFaces(MAX.pier, ys + foot, 0.2, '+z', px, -foot, zS), 'brick', '#b87050');
  }
  // the roof over the aisle
  k.add(boxFaces(W, 1, zS - zN, '+y+z+x-x', 0, H - 0.5, (zS + zN) / 2), 'brick', '#a86848');
  if (lod === 2) return k.place(L0.x, y0, L0.z, FORI_YAW);
  // the nave's springers on the piers, rising to 35 m
  PIERS.forEach((px, i) => k.add(boxFaces(4, [6, 8, 7.5, 5][i], 8, '+x-x+y+z-z', px, H + 0.5, zS + 2), 'brick', '#b87050', 0.3));
  if (lod === 0) {
    // the stumps of the nave's and the south aisle's piers
    const hs = [4, 7, 3, 9, 2, 5, 6, 3];
    [10, 29].forEach((zz, j) => PIERS.forEach((px, i) => {
      const h = hs[j * 4 + i];
      k.add(boxFaces(3, h + foot, 3, '+x-x+y+z-z', px, -foot, zz), 'brick', '#b07050');
    }));
    // the ruined north wall carried on past the vaults to the footprint's ends
    for (const s of [-1, 1]) k.add(boxFaces(13, (s < 0 ? 9 : 6) + foot, T, '+x-x+y+z-z', s * 43.25, -foot, zN + T / 2), 'brick', '#b07050');
  }
  return k.place(L0.x, y0, L0.z, FORI_YAW);
}

// =====================================================================================
// The Temple of Venus and Rome (90 x 54 m): the podium; the double cella's two back-to-back apses
// (coffered half domes in a brick mass); the cella wall stubs; grey granite shafts re-erected along
// the sides; box hedges for the lost columns; the church front and its bell tower at the west end.
// =====================================================================================
function venusRoma(lod: 0 | 1 | 2, land: Land): Kit {
  const L0 = lm('rome-lm-venus-roma');
  const { y0, foot } = seat(land, L0.x, L0.z, 45, 27);
  const k = new Kit('venus-roma');
  const P = 1.5; // podium top
  // the bell tower at the west end, on the avenue's side (38 m over the ground)
  campanile(k, -38, P, -18, 38 - P, 6, lod === 0, 0);
  if (lod === 2) {
    k.add(boxFaces(90, P + foot, 54, '+x-x+y+z-z', 0, -foot, 0), 'trav', '#e2d6bc');
    k.add(boxFaces(26, 22 - P, 22, '+x-x+y+z-z', 0, P, 0), 'brick', '#b87050');
    return k.place(L0.x, y0, L0.z, FORI_YAW);
  }
  k.add(boxFaces(90, P + foot, 54, '+x-x+y+z-z', 0, -foot, 0), 'trav', '#e2d6bc');
  // the brick mass holding the two apses, each opening into its own cella (east +x, west -x)
  const HM = 22, nr = 9, seg = lod === 0 ? 10 : 6;
  k.add(boxFaces(26, HM - P, 22, '+y+z-z', 0, P, 0), 'brick', '#b87050');
  const half = arc(0, 2 * nr, P + 7.5, nr, lod === 0 ? 8 : 4);
  const outline: [number, number][] = [[-11, P], [-nr, P], ...half, [nr, P], [11, P], [11, HM], [-11, HM]];
  for (const s of [-1, 1]) {
    // the face (built facing +z, turned to face +x or -x)
    const g = face(outline);
    k.add(g.rotateY((s * Math.PI) / 2).translate(s * 13, 0, 0), 'brick', '#c27a52');
    // the niche: an inward half drum and half dome, coffered
    const t0 = s > 0 ? Math.PI : 0;
    k.add(flip(cyl(nr, nr, 7.5, seg, s * 13, P, 0, true, t0, Math.PI)), 'coffer', '#ffffff', 0.5);
    const p0 = s > 0 ? -Math.PI / 2 : Math.PI / 2;
    k.add(flip(sphere(nr, seg, lod === 0 ? 4 : 2, s * 13, P + 7.5, 0, p0, Math.PI, 0, Math.PI / 2)), 'coffer', '#ffffff', 0.5);
  }
  // the cella walls, broken to stubs
  const hs = lod === 0 ? [[6, 3.5, 1.5], [5, 2.5, 4]] : [[4], [4]];
  for (const s of [-1, 1]) for (const zz of [-11, 11]) {
    const row = hs[s > 0 ? 0 : 1], n = row.length, len = 29 / n;
    row.forEach((h, i) => k.add(boxFaces(len, h, 1.6, '+x-x+y+z-z', s * (13 + len * (i + 0.5)), P, zz), 'brick', '#b87050'));
  }
  if (lod === 0) for (const s of [-1, 1]) for (const zz of [-7.5, 7.5]) k.add(boxFaces(1.6, 2, 7, '+x-x+y+z-z', s * 42, P, zz), 'brick', '#b07050');
  // the church front at the west end beside the tower
  k.add(boxFaces(4, 14, 16, '+x-x+y+z-z', -42, P, -2), 'trav', '#eadfc8', 0.3);
  // granite shafts and box hedges round the edge
  if (lod === 0) {
    const cols = new Set([0, 1, 3, 4, 6, 8, 9, 10]);
    for (const zz of [-24, 24]) for (let i = 0; i < 11; i++) {
      const x = -40 + i * 8;
      if (cols.has(i)) k.add(cyl(0.55, 0.62, 7 + ((i * 3 + (zz > 0 ? 1 : 0)) % 4), 6, x, P, zz, true), 'granGrey', '#ffffff', 0.5);
      else k.add(boxFaces(1.8, 1.4, 1.8, '+x-x+y+z-z', x, P, zz), 'greenDark');
    }
    for (const xx of [-44, 44]) for (let j = 0; j < 6; j++) k.add(boxFaces(1.8, 1.4, 1.8, '+x-x+y+z-z', xx, P, -20 + j * 8), 'greenDark');
  } else {
    for (const zz of [-24, 24]) k.add(boxFaces(84, 1.4, 1.8, '+x-x+y+z-z', 0, P, zz), 'greenDark');
  }
  return k.place(L0.x, y0, L0.z, FORI_YAW);
}

// =====================================================================================
// The fora's columns, in the basins below the avenue.
// =====================================================================================
/** build `f` in a local frame centred on the avenue point (s, o), base on the ground there */
function inBasin(k: Kit, land: Land, s: number, o: number, hx: number, hz: number, f: (b: Kit, foot: number) => void) {
  const c = atSO(s, o);
  const { y0, foot } = seat(land, c.x, c.z, hx, hz);
  const b = new Kit();
  f(b, foot);
  k.take(b.place(c.x, y0, c.z, FORI_YAW));
}

function fora(lod: 0 | 1 | 2, land: Land): Kit | null {
  if (lod === 2) return null;
  const k = new Kit('fora');
  const near = lod === 0;
  const col = (b: Kit, h: number, d: number, x: number, y: number, z: number) => {
    if (near) column(b, h, d, 8, x, y, z, 'marble', '#f2ece0', 'corinthian', 0.5);
    else b.add(cyl(d * 0.45, d * 0.5, h, 6, x, y, z, true), 'marble', '#f2ece0', 0.5);
  };
  // Caesar's forum (south of the avenue: the avenue is at local -z): Venus Genetrix's three columns
  // and their entablature on a podium stub, and a row of the portico's column stumps
  const caesar = toSO(basin('Forum of Caesar').x, basin('Forum of Caesar').z);
  inBasin(k, land, caesar.s + 30, caesar.o + 2, 7, 9, (b, foot) => {
    b.add(boxFaces(14, 3 + foot, 18, '+x-x+y+z-z', 0, -foot, 0), 'trav', '#d8ccb0', 0.3);
    for (const x of [-4.5, 0, 4.5]) col(b, 12.5, 1.5, x, 3, -6);
    b.add(boxFaces(11.4, 2, 2.6, '+x-x+y+z-z-y', 0, 15.5, -6), 'frieze', '#ffffff', 0.5);
  });
  if (near) for (let i = 0; i < 7; i++) {
    inBasin(k, land, caesar.s - 40 + i * 10, caesar.o + 12, 1, 1, (b, foot) => {
      b.add(cyl(0.6, 0.65, 1.5 + ((i * 7) % 4) + foot, 6, 0, -foot, 0, true), 'marble', '#e8e0d0', 0.4);
      b.add(disc(0.6, 6, 0, 1.5 + ((i * 7) % 4), 0), 'marble', '#e8e0d0');
    });
  }
  // the fora of Nerva and Augustus (north of the avenue: the avenue is at local +z)
  const aug = toSO(basin('Fora of Augustus and Nerva').x, basin('Fora of Augustus and Nerva').z);
  // Nerva's Colonnacce: two columns before a tuff wall, a deep entablature and the attic
  inBasin(k, land, aug.s - 55, aug.o, 10, 8, (b, foot) => {
    b.add(boxFaces(20, 16 + foot, 1.6, '+x-x+y+z-z', -2, -foot, -6.8), 'tuff', '#a8a092');
    b.add(boxFaces(10, 11 + foot, 1.6, '+x-x+y+z-z', 13, -foot, -6.8), 'tuff', '#a8a092');
    for (const x of [-2.6, 2.6]) col(b, 10, 1.3, x, 0, -4.2);
    b.add(boxFaces(9, 2.4, 3.6, '+x-x+y+z-y', 0, 10, -5.8), 'frieze', '#ffffff', 0.5);
    b.add(boxFaces(8.4, 4, 2.6, '+x-x+y+z', 0, 12.4, -6.3), 'frieze', '#f0e8da', 0.5);
  });
  // Augustus's: Mars Ultor's podium and stair facing the avenue, three columns on its flank, the
  // back wall of its cella, and the firewall behind: a curtain of grey tuff 33 m tall
  inBasin(k, land, aug.s + 28, aug.o - 4, 13, 14, (b, foot) => {
    b.add(boxFaces(26, 3.5 + foot, 23, '+x-x+y+z-z', 0, -foot, -2.5), 'marble', '#e4dccc', 0.3);
    if (near) b.add(stair(18, 3.5, 5, 7, 0, 0, 0, true).rotateY(Math.PI).translate(0, 0, 14), 'marble', '#e8e2d6');
    for (const z of [6, 1, -4]) col(b, 17.7, 1.8, 11, 3.5, z);
    b.add(boxFaces(2.8, 2.4, 13.4, '+x-x+y+z-z-y', 11, 21.2, 1), 'frieze', '#ffffff', 0.5);
    b.add(boxFaces(22, 8, 2, '+x-x+y+z-z', -1, 3.5, -13), 'tuff', '#b0a898');
    const hs = near ? [24, 30, 33, 33, 32, 33, 28, 22] : [31];
    const len = 100 / hs.length, zs = [-16, -16.5, -17, -17, -16.5, -16, -16.5, -17];
    hs.forEach((h, i) => b.add(boxFaces(len + 0.2, h + foot + 1, 2.2, '+x-x+y+z-z', -48 + len * (i + 0.5), -foot - 1, zs[i] ?? -16.5), 'tuff', '#a39d92'));
  });
  if (near) for (let i = 0; i < 4; i++) {
    inBasin(k, land, aug.s - 10 + i * 9, aug.o + 12, 1, 1, (b, foot) => {
      b.add(cyl(0.7, 0.75, 2 + ((i * 5) % 3) + foot, 6, 0, -foot, 0, true), 'marble', '#e8e0d0', 0.4);
      b.add(disc(0.7, 6, 0, 2 + ((i * 5) % 3), 0), 'marble', '#e8e0d0');
    });
  }
  return k;
}

// ---------- the parts ----------

const fineOn = (ctx: PartContext) => ctx.preset?.name !== 'low';
const part = (name: string, f: (lod: 0 | 1 | 2, land: Land) => Kit | null): GroupPart => ({
  group: 'g2',
  name,
  build(lod, ctx) {
    const k = f(lod, ctx.land);
    return k ? kitGeometry(k, { fine: lod === 0 && fineOn(ctx) }) : null;
  },
});

export function parts(): GroupPart[] {
  return [part('g2-maxentius', maxentius), part('g2-venus-roma', venusRoma), part('g2-fori', fora)];
}
