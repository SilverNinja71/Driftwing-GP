// G5 Tiber (P4, CITY.md 3.3, 4.5, 6.1; LANDMARKS 4.5; LAYOUT 3.5): the round temple of Hercules
// Victor, the Theatre of Marcellus (two arcade tiers and the palazzo on top), Ponte Fabricio (two
// river arches and the east abutment with the quay road's flat-soffit underpass), Ponte Cestio, and
// the island's church, campanile and hospital as plain masses. Every part is a 'g5' GroupPart that
// builds world-space geometry per LOD. Portunus, Santa Maria in Cosmedin, the Portico of Octavia,
// the travertine ship and Ponti Rotto and Palatino are Tier 1b (their ground stays reserved).
// The south portal of the tunnel is a g5 part too, built in tunnel.ts.
//
// Winding: romeStone culls back faces. `reveal` faces into the wall when its z runs from front to
// back (flipped here where it does), openingBay's reveal and ambulatory ceiling are turned (`bay`),
// and bending onto a circle mirrors a bay's frame (`bend` flips it back).

import * as THREE from 'three';
import type { Land } from '../../types';
import { FABRICIO_UNDERPASS, LANDMARKS_AT } from '../places';
import { ISLAND } from '../terrain';
import type { GroupPart, PartContext } from './groups';
import {
  Kit, V, archOutline, bendOnEllipse, cone, cyl, ellipse, face, fan, gableRoof, halfColumn, hipRoof, kitGeometry,
  lathe, openingBay, planarUv, quad, rectOutline, reveal, boxFaces, tubeBox,
} from './geo';
import { flip } from './tunnel';

type Lod = 0 | 1 | 2;
const lm = (kind: string) => LANDMARKS_AT.find((l) => l.kind === kind)!;

/** flip a face's winding and its normals (a face turned round) */
function turn<T extends THREE.BufferGeometry>(g: T): T {
  flip(g);
  const n = g.getAttribute('normal') as THREE.BufferAttribute | undefined;
  if (n) {
    for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    n.needsUpdate = true;
  }
  return g;
}
/** openingBay with its reveal and its ambulatory ceiling turned to face the opening */
function bay(k: Kit, ...args: Parameters<typeof openingBay> extends [Kit, ...infer R] ? R : never) {
  const n0 = k.parts.length;
  openingBay(k, ...args);
  flip(k.parts[n0 + 1].g);
  if (k.parts.length > n0 + 3) flip(k.parts[n0 + 3].g);
}
/** bend a straight bay onto the circle, keeping its faces outward */
function bend(k: Kit, e: ReturnType<typeof ellipse>, s0: number) {
  bendOnEllipse(k, e, s0);
  for (const p of k.parts) flip(p.g);
  return k;
}
/** a vertical quad from (ax, az) to (bx, bz), y0..y1, facing away from (cx, cz) */
function vwall(ax: number, az: number, bx: number, bz: number, y0: number, y1: number, cx: number, cz: number, by0 = y0, by1 = y1) {
  // (a, b, b', a') faces (-dz, dx) for a → b; swap when that points at the centre
  const nx = -(bz - az), nz = bx - ax;
  const mx = (ax + bx) / 2 - cx, mz = (az + bz) / 2 - cz;
  if (nx * mx + nz * mz < 0) return quad(V(bx, by0, bz), V(ax, y0, az), V(ax, y1, az), V(bx, by1, bz));
  return quad(V(ax, y0, az), V(bx, by0, bz), V(bx, by1, bz), V(ax, y1, az));
}
/** the lowest natural ground round a circle */
function lowGround(land: Land, x: number, z: number, r: number) {
  let h = land.height(x, z);
  for (let a = 0; a < 12; a++) h = Math.min(h, land.height(x + r * Math.cos((a * Math.PI) / 6), z + r * Math.sin((a * Math.PI) / 6)));
  return h;
}

// ---------- the temple of Hercules Victor ----------

export function hercules(land: Land, lod: Lod): Kit {
  const L = lm('rome-lm-hercules');
  const y0 = lowGround(land, L.x, L.z, 8.6) - 0.3;
  const k = new Kit('hercules');
  const seg = lod === 0 ? 20 : lod === 1 ? 12 : 8;
  const top = 1.35, colH = 10.7, colR = 7.0;
  if (lod === 0) k.add(lathe([[8.6, -0.6], [8.6, 0.45], [8.15, 0.45], [8.15, 0.9], [7.7, 0.9], [7.7, top], [0.01, top]], seg), 'trav', '#efe8da');
  else k.add(cyl(8.6, 8.6, top + 0.6, seg, 0, -0.6, 0, true), 'trav', '#efe8da');
  if (lod < 2) {
    // the twenty columns round the cella
    for (let c = 0; c < 20; c++) {
      const a = (c / 20) * Math.PI * 2, x = colR * Math.cos(a), z = colR * Math.sin(a);
      if (lod === 0) {
        k.add(cyl(0.4, 0.46, colH - 0.9, 8, x, top, z, true), 'marble');
        k.add(cyl(0.64, 0.42, 0.9, 8, x, top + colH - 0.9, z, true), 'marble', '#ebe5d8');
      } else {
        k.add(cyl(0.42, 0.46, colH, 4, x, top, z, true), 'marble');
      }
    }
    // the cella and its door (east)
    k.add(cyl(5.2, 5.2, 11.4, seg, 0, top, 0, true), 'marble', '#f0ebe0');
    if (lod === 0) k.add(quad(V(5.22, top, 1.1), V(5.22, top, -1.1), V(5.22, top + 6.2, -1.1), V(5.22, top + 6.2, 1.1)), 'dark');
  } else {
    k.add(cyl(colR + 0.4, colR + 0.4, colH, seg, 0, top, 0, true), 'marble', '#e6e0d2');
  }
  // the low conical roof of terracotta tiles, and its underside over the colonnade
  k.add(cone(8.4, 2.6, seg, 0, top + colH, 0), 'tiles');
  if (lod === 0) k.add(new THREE.RingGeometry(5.2, 8.4, seg).rotateX(Math.PI / 2).translate(0, top + colH, 0), 'trav', '#d8cbb0');
  return k.place(L.x, y0, L.z, 0);
}

// ---------- the Theatre of Marcellus ----------

/** The cavea's outer ring in the footprint's frame (layout angle 0.3): a half ring of radius 42 m
 *  round (-6, 0), its curve towards local -x, which is the quay road's side; 24 bays, of which the
 *  middle twelve survive with both tiers and the palazzo on top. */
export const MARCELLUS = { cx: -6, cz: 0, R: 42, bays: 24, keep: [6, 18] as [number, number], tiers: [0, 11, 21.5], top: 30.5 };

export function marcellus(land: Land, lod: Lod): Kit {
  const L = lm('rome-lm-marcellus');
  const a = (L.footprint as { a: number }).a;
  const { cx, cz, R, bays } = MARCELLUS;
  const e = ellipse(R, R), W = (Math.PI * R) / bays;
  const s0 = (Math.PI * R) / 2; // local +z end; the bays run through -x to the -z end
  const sC = (j: number) => s0 + (j + 0.5) * W;
  const kept = (j: number) => j >= MARCELLUS.keep[0] && j < MARCELLUS.keep[1];
  const [, t1, t2] = MARCELLUS.tiers, top = MARCELLUS.top;
  // the base: the lowest ground under the ring
  let y0 = Infinity;
  for (let j = 0; j <= bays; j++) {
    const p = e.at(s0 + j * W);
    const lx = cx + p.x, lz = cz + p.z;
    const x = L.x + lx * Math.cos(a) - lz * Math.sin(a), z = L.z + lx * Math.sin(a) + lz * Math.cos(a);
    y0 = Math.min(y0, land.height(x, z));
  }
  y0 -= 0.15;
  const k = new Kit('marcellus');
  const step = lod === 0 ? 1 : lod === 1 ? 2 : 4;
  const segs = 6;
  for (let j = 0; j < bays; j += step) {
    const w = W * step, mid = s0 + (j + step / 2) * W;
    const bk = new Kit();
    const keep = kept(j);
    if (keep && lod === 0) {
      // tier 1, Doric: an arch 4 m wide on half columns, an entablature
      bay(bk, w, 0, t1 - 0.8, archOutline(4.0, 0, 6.0, segs, 2.0), 1.8, { face: 'trav', reveal: 'travPit', back: 'dark' }, '#ffffff', 1, 2.6);
      halfColumn(bk, t1 - 0.8, 0.9, -w / 2, 0, 'trav', '#f4ecdc', 0.7);
      bk.add(boxFaces(w, 0.8, 0.5, '+y-y+z', 0, t1 - 0.8, 0.25), 'trav', '#f6f0e4');
      // tier 2, Ionic
      bay(bk, w, t1, t2 - 0.8, archOutline(4.0, t1 + 1.2, t1 + 6.2, segs, 2.0), 1.8, { face: 'trav', reveal: 'travPit', back: 'dark' }, '#ffffff', 1, 2.6);
      halfColumn(bk, t2 - 0.8 - t1, 0.8, -w / 2, t1, 'trav', '#f4ecdc', 0.6);
      bk.add(boxFaces(w, 0.8, 0.5, '+y-y+z', 0, t2 - 0.8, 0.25), 'trav', '#f6f0e4');
    } else if (keep) {
      // painted arcades: one bay a tier
      for (const [ya, yb] of [[0, t1], [t1, t2]]) bk.add(planarUv(face([[-w / 2, ya], [w / 2, ya], [w / 2, yb], [-w / 2, yb]]), w / step, yb - ya, -w / 2, ya), lod === 1 ? 'arcade' : 'trav', '#ffffff', 0.6);
    }
    if (keep) {
      // the palazzo on top: windowed stucco set 0.6 m back, 14 m deep, a tiled roof
      const pz = -0.6, d = 14;
      bk.add(planarUv(face([[-w / 2, t2], [w / 2, t2], [w / 2, top], [-w / 2, top]]), lod === 0 ? w / 2 : w / (2 * step), (top - t2) / 2, -w / 2, t2).translate(0, 0, pz), lod === 2 ? 'stucco' : 'window', '#f3d9ae');
      bk.add(quad(V(-w / 2, top, pz), V(w / 2, top, pz), V(w / 2, top + 2.6, pz - d / 2), V(-w / 2, top + 2.6, pz - d / 2)), 'tiles');
      bk.add(quad(V(-w / 2, top + 2.6, pz - d / 2), V(w / 2, top + 2.6, pz - d / 2), V(w / 2, top, pz - d), V(-w / 2, top, pz - d)), 'tiles');
      if (lod < 2) bk.add(quad(V(w / 2, 15.8, pz - d), V(-w / 2, 15.8, pz - d), V(-w / 2, top, pz - d), V(w / 2, top, pz - d)), 'stucco', '#e2c79c');
      if (lod === 0) bk.add(boxFaces(w, 0.6, 0.9, '+y-y+z', 0, top - 0.6, pz + 0.45), 'trav', '#efe4cc');
    } else {
      // the houses built into the lost bays: plain windowed stucco, a tiled roof
      const tint = j % 3 === 0 ? '#e0b27a' : j % 3 === 1 ? '#d9a06a' : '#e8c896';
      bk.add(planarUv(face([[-w / 2, 0], [w / 2, 0], [w / 2, 15.8], [-w / 2, 15.8]]), w / (2 * step), 15.8 / 4, -w / 2, 0), lod === 2 ? 'stucco' : 'window', tint);
      bk.add(quad(V(-w / 2, 15.8, 0), V(w / 2, 15.8, 0), V(w / 2, 18.2, -7), V(-w / 2, 18.2, -7)), 'tiles');
    }
    bend(bk, e, mid);
    k.take(bk.apply(new THREE.Matrix4().makeTranslation(cx, 0, cz)));
  }
  // the arcade's ragged ends above the houses: the broken tiers' brick cores
  if (lod < 2) for (const end of [0, 1]) {
    const bk = new Kit();
    const x = end ? W / 2 : -W / 2;
    const g = quad(V(x, 15.8, 0), V(x, 15.8, -3.2), V(x, t2 - 2.5, -3.2), V(x, t2, 0)); // faces +x
    bk.add(end ? g : turn(g), 'brick', '#c08868');
    bend(bk, e, sC(end ? MARCELLUS.keep[1] - 1 : MARCELLUS.keep[0]));
    k.take(bk.apply(new THREE.Matrix4().makeTranslation(cx, 0, cz)));
  }
  // the cavea's fill under the houses' roofs, and the stage wall on the diameter
  const n = lod === 0 ? 24 : lod === 1 ? 12 : 6;
  const pts = [V(cx, 15.8, cz)];
  for (let i = n; i >= 0; i--) {
    const t = Math.PI / 2 + (Math.PI * i) / n;
    pts.push(V(cx + (R - 0.4) * Math.cos(t), 15.8, cz + (R - 0.4) * Math.sin(t)));
  }
  k.add(fan(pts), 'tiles', '#c9805a');
  k.add(quad(V(cx, 0, cz + R), V(cx, 0, cz - R), V(cx, 15.8, cz - R), V(cx, 15.8, cz + R)), 'stucco', '#dcb888');
  return k.place(L.x, y0, L.z, -a);
}

// ---------- Ponte Fabricio ----------

/** Ponte Fabricio's river pier (x0, x1, z0, z1) and its arches; the east abutment holds the
 *  quay road's underpass: walls 12.5 m either side of the road's centre line, soffit y 13.3. */
export const FABRICIO = {
  z0: 374, z1: 386,
  piers: [[-225, -220, 374, 386]] as [number, number, number, number][],
  arches: [{ x0: -247, x1: -225 }, { x0: -220, x1: -198 }],
  under: { x0: FABRICIO_UNDERPASS.x - 12.5, x1: FABRICIO_UNDERPASS.x + 12.5, y0: 1.0, soffit: 13.3 },
  deck: [[-258, 10.6], [-250, 14.0], [-236, 16.2], [-222.5, 16.7], [-209, 16.2], [-192, 15.6], [-150, 15.3]] as [number, number][],
};
/** Ponte Cestio: one large arch and two small ones; two river piers. */
export const CESTIO = {
  z0: 443, z1: 453,
  piers: [[-327, -324, 443, 453], [-308, -305, 443, 453]] as [number, number, number, number][],
  arches: [{ x0: -331, x1: -327, rise: 2, ys: 2.0 }, { x0: -324, x1: -308, rise: 8, ys: 0.5 }, { x0: -305, x1: -301, rise: 2, ys: 2.0 }],
  deck: [[-341, 11.6], [-316, 12.6], [-293, 10.6]] as [number, number][],
};

const PARAPET = 1.1;

/** A masonry bridge along x: side faces with arch holes, intrados, deck and parapets. */
function bridge(k: Kit, deck: [number, number][], z0: number, z1: number, holes: [number, number][][], lod: Lod, cells: { side: string; tint: string; soffit: string }) {
  const outer: [number, number][] = [...deck.map(([x, y]) => [x, y + PARAPET] as [number, number]), [deck[deck.length - 1][0], -4], [deck[0][0], -4]];
  // the north face (+z) and the south face (-z)
  k.add(face(outer, holes).translate(0, 0, z1), cells.side, cells.tint);
  k.add(turn(face(outer, holes)).translate(0, 0, z0), cells.side, cells.tint);
  // the intrados: each hole's ring from z0 to z1 faces into the opening
  // (open rings below the water and the road; a sill under a hole higher up)
  for (const h of holes) k.add(reveal(h[0][1] > 5 ? [...h, h[0]] : h, z0, z1), cells.soffit, '#cbbd9e');
  // the two ends, closing the masonry
  for (const [x, y, out] of [[deck[0][0], deck[0][1], -1], [deck[deck.length - 1][0], deck[deck.length - 1][1], 1]]) {
    k.add(vwall(x, z0, x, z1, -4, y + PARAPET, x - out * 5, (z0 + z1) / 2), cells.side, cells.tint);
  }
  // the deck between the parapets, the parapets' inner faces and tops
  const t = 0.5;
  for (let i = 1; i < deck.length; i++) {
    const [xa, ya] = deck[i - 1], [xb, yb] = deck[i];
    k.add(quad(V(xa, ya, z0 + t), V(xa, ya, z1 - t), V(xb, yb, z1 - t), V(xb, yb, z0 + t)), 'trav', '#d8cdb4');
    if (lod < 2) {
      k.add(vwall(xa, z0 + t, xb, z0 + t, ya, ya + PARAPET, (xa + xb) / 2, z0 - 5, yb, yb + PARAPET), 'trav', '#e8dcc4');
      k.add(vwall(xa, z1 - t, xb, z1 - t, ya, ya + PARAPET, (xa + xb) / 2, z1 + 5, yb, yb + PARAPET), 'trav', '#e8dcc4');
      for (const [za, zb] of [[z0, z0 + t], [z1 - t, z1]]) k.add(quad(V(xa, ya + PARAPET, za), V(xa, ya + PARAPET, zb), V(xb, yb + PARAPET, zb), V(xb, yb + PARAPET, za)), 'trav', '#efe5d0');
    }
  }
}

/** a segmental arch's ring of voussoirs as one face (x, y), `t` deep across */
function archRing(x0: number, x1: number, ys: number, rise: number, t: number, segs: number): [number, number][] {
  const w = x1 - x0, xc = (x0 + x1) / 2;
  const r = (rise * rise + (w / 2) ** 2) / (2 * rise), cy = ys + rise - r;
  const a0 = Math.atan2(ys - cy, -w / 2), a1 = Math.atan2(ys - cy, w / 2);
  const inner: [number, number][] = [], outer: [number, number][] = [];
  for (let i = 0; i <= segs; i++) {
    const aa = a0 + ((a1 - a0) * i) / segs;
    inner.push([xc + r * Math.cos(aa), cy + r * Math.sin(aa)]);
    outer.push([xc + (r + t) * Math.cos(aa), cy + (r + t) * Math.sin(aa)]);
  }
  return [...inner, ...outer.reverse()];
}

export function fabricio(lod: Lod): Kit {
  const k = new Kit('fabricio');
  const B = FABRICIO;
  const segs = lod === 0 ? 10 : lod === 1 ? 6 : 4;
  const holes: [number, number][][] = B.arches.map(({ x0, x1 }) => archOutline(x1 - x0, -3.5, 0.8, segs, 9).map(([x, y]) => [x + (x0 + x1) / 2, y] as [number, number]));
  // the small relief arch through the central pier
  if (lod === 0) holes.push(archOutline(2.2, 9.0, 10.4, 6, 1.1).map(([x, y]) => [x - 222.5, y] as [number, number]));
  // the quay road's underpass: flat soffit at 13.3, walls 12.5 m either side of the centre line
  const U = B.under;
  holes.push(rectOutline(U.x1 - U.x0, U.y0, U.soffit).map(([x, y]) => [x + (U.x0 + U.x1) / 2, y] as [number, number]));
  bridge(k, B.deck, B.z0, B.z1, holes, lod, { side: 'brick', tint: '#d49a78', soffit: 'tuff' });
  if (lod === 0) {
    // travertine voussoirs round the river arches, on both faces
    k.fine((q) => {
      for (const { x0, x1 } of B.arches) {
        const ring = archRing(x0, x1, 0.8, 9, 1.3, 10);
        q.add(face(ring).translate(0, 0, B.z1 + 0.04), 'trav', '#efe5d0');
        q.add(turn(face(ring)).translate(0, 0, B.z0 - 0.04), 'trav', '#efe5d0');
      }
      // the central pier's cutwaters, up and down stream
      for (const [zf, tip] of [[B.z0, B.z0 - 3.5], [B.z1, B.z1 + 3.5]]) {
        q.add(vwall(-225, zf, -222.5, tip, -4, 8.5, -222.5, (B.z0 + B.z1) / 2), 'trav', '#e0d4bc');
        q.add(vwall(-222.5, tip, -220, zf, -4, 8.5, -222.5, (B.z0 + B.z1) / 2), 'trav', '#e0d4bc');
      }
    });
  }
  return k;
}

export function cestio(lod: Lod): Kit {
  const k = new Kit('cestio');
  const B = CESTIO;
  const segs = lod === 0 ? 10 : lod === 1 ? 6 : 4;
  const holes = (lod === 2 ? [B.arches[1]] : B.arches).map(({ x0, x1, rise, ys }) => archOutline(x1 - x0, -3.5, ys, rise > 4 ? segs : Math.max(3, segs / 2), rise).map(([x, y]) => [x + (x0 + x1) / 2, y] as [number, number]));
  bridge(k, B.deck, B.z0, B.z1, holes, lod, { side: 'trav', tint: '#e2d6bc', soffit: 'travPit' });
  return k;
}

// ---------- the island: church, campanile, hospital ----------

export function island(lod: Lod): Kit {
  const L = lm('rome-lm-island');
  const a = (L.footprint as { a: number }).a;
  const k = new Kit('island');
  // the church: nave along local z, its front to the north (towards Ponte Fabricio)
  k.add(tubeBox(14, 15, 30, 0, 0, -6), 'stucco', '#eadcc0');
  k.add(gableRoof(30, 14, 4, 0, 15, 0, 0.4).rotateY(Math.PI / 2).translate(0, 0, -6), 'tiles');
  if (lod < 2) k.add(boxFaces(10, 7, 3, '+x-x+y-z', 0, 0, -22.5), 'trav', '#efe4cc');
  // the Romanesque campanile
  k.add(tubeBox(6, 26, 6, 10.5, 0, 2), 'brick', '#c98a62');
  k.add(hipRoof(6.8, 6.8, 2.6, 10.5, 26, 2), 'tiles');
  if (lod === 0) {
    // the belfry's openings: two dark arches each side
    for (const [nx, nz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const o of [-1.2, 1.2]) {
      const cxw = 10.5 + nx * 3.02 + (nz ? o : 0), czw = 2 + nz * 3.02 + (nx ? o : 0);
      const ux = nz ? 0.45 : 0, uz = nx ? 0.45 : 0;
      k.add(vwall(cxw - ux, czw - uz, cxw + ux, czw + uz, 20.5, 23.5, 10.5, 2), 'dark');
    }
  }
  // the hospital to the south
  k.add(tubeBox(24, 15, 14, 0, 0, 19), 'stucco', '#e3c08e');
  k.add(hipRoof(24.8, 14.8, 3, 0, 15, 19), 'tiles');
  return k.place(L.x, ISLAND.top - 0.4, L.z, -a);
}

// ---------- parts ----------

const part = (name: string, f: (lod: Lod, ctx: PartContext) => Kit): GroupPart => ({
  group: 'g5',
  name,
  build(lod: Lod, ctx: PartContext) { return kitGeometry(f(lod, ctx), { fine: lod === 0 }); },
});

export function parts(): GroupPart[] {
  return [
    part('g5-hercules', (lod, ctx) => hercules(ctx.land, lod)),
    part('g5-marcellus', (lod, ctx) => marcellus(ctx.land, lod)),
    part('g5-fabricio', (lod) => fabricio(lod)),
    part('g5-cestio', (lod) => cestio(lod)),
    part('g5-island', (lod) => island(lod)),
  ];
}
