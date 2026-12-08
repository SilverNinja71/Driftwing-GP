// G5's Tier 1b extras (CITY.md 15.9 item 4; LANDMARKS 4.5; places.ts LANDMARKS_AT's reserved
// footprints): the Temple of Portunus, Santa Maria in Cosmedin with its Romanesque bell tower, the
// Portico of Octavia, the travertine "ship" on the island's south tip, Ponte Rotto's lone arch in
// mid-river and Ponte Palatino's five arches. Every part is a 'g5' GroupPart building world-space
// geometry per level; the integrator adds parts() to art.ts's allParts().
//
// Frames: a footprint's layout angle `a` turns its local x onto (cos a, sin a); Kit.place with
// yaw = -a sets a kit built in that frame (x along the footprint's w, z along its d).
//
// Winding: romeStone is FrontSide. The primitives face out by construction; every hand-made face
// goes through `orient` (aracoeli.ts), which turns each triangle to face a given direction.
// verify/t1b-stone.ts measures it with rays.

import * as THREE from 'three';
import type { Land } from '../../types';
import { LANDMARKS_AT } from '../places';
import { ISLAND } from '../terrain';
import type { GroupPart, PartContext } from './groups';
import { Kit, V, archOutline, boxFaces, cyl, face, halfColumn, kitGeometry, lathe, planarUv, reveal, sbox, stair, tubeBox } from './geo';
import { band, dir, orient, poly, type Lod } from './aracoeli';

type V3 = THREE.Vector3;
const lm = (kind: string) => LANDMARKS_AT.find((l) => l.kind === kind)!;
const angle = (kind: string) => { const f = lm(kind).footprint; return f.shape === 'circ' ? 0 : f.a; };

/** the lowest natural ground under a footprint's rectangle (local half sizes hx, hz, layout angle a) */
function lowGround(land: Land, x: number, z: number, hx: number, hz: number, a: number) {
  let lo = Infinity;
  const c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) {
    const lx = -hx + (hx * i) / 2, lz = -hz + (hz * j) / 2;
    lo = Math.min(lo, land.height(x + lx * c - lz * s, z + lx * s + lz * c));
  }
  return lo;
}

/** an arch's intrados (the opening's outline from z0 to z1), facing into the opening */
function intrados(pts: [number, number][], z0: number, z1: number, xc: number, yc: number) {
  const d = new THREE.Vector3();
  return orient(reveal(pts, z0, z1), (m) => d.set(xc - m.x, yc - m.y, 0));
}
/** the dark gap behind an opening: a plane at z facing +z (or -z) */
const darkPlane = (x0: number, x1: number, y0: number, y1: number, z: number, sz: 1 | -1) =>
  poly([V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)], dir(0, 0, sz));
/** a ShapeGeometry face turned to face -z */
const back = (g: THREE.BufferGeometry) => orient(g, dir(0, 0, -1));
/** a wall face (x across, y up) with openings that reach its foot: one outline round them all */
function arcadeFace(x0: number, x1: number, y0: number, y1: number, holes: [number, number][][]) {
  const o: [number, number][] = [[x0, y0]];
  for (const h of holes) o.push([h[0][0], y0], ...h.slice(1, -1), [h[h.length - 1][0], y0]);
  o.push([x1, y0], [x1, y1], [x0, y1]);
  return face(o);
}
const shift = (h: [number, number][], dx: number): [number, number][] => h.map(([x, y]) => [x + dx, y]);
/** a closed column: base, tapering shaft and capital as one lathe (no open rims), an abacus box */
function col(k: Kit, h: number, d: number, seg: number, x: number, y: number, z: number, cell: string, tint: string, glow: number, order: 'ionic' | 'corinthian') {
  const b = d * 0.5, ab = d * 0.22, cap = order === 'corinthian' ? d * 1.15 : d * 0.55, top = order === 'corinthian' ? d * 0.72 : d * 0.62;
  k.add(lathe([[0.7 * d, -0.05], [0.7 * d, b], [0.48 * d, b], [0.43 * d, h - cap], [top, h - ab + 0.02]], seg, x, y, z), cell, tint, glow);
  k.add(sbox(d * 1.5, ab, d * 1.5, x, y + h - ab, z), cell, tint, glow);
}

// ---------- the Temple of Portunus ----------

/** Ionic, on a 2.5 m podium with front steps: four free columns in front and one more each side,
 *  half columns along the cella, an entablature and a plain pediment. Front to the north (local -z). */
export function portunus(land: Land, lod: Lod): Kit {
  const L = lm('rome-lm-portunus'), a = angle('rome-lm-portunus');
  const y0 = lowGround(land, L.x, L.z, 6, 12, a) - 0.3;
  const k = new Kit('portunus');
  const P = 2.8, colH = 8.9, top = P + colH, ent = 1.5, roof = 2.6, hx = 5.4;
  const zF = -8, zR = 12; // the podium's front and back (the steps run from -12 to -8)
  k.add(boxFaces(2 * 6 - 0.4, P, zR - zF, '+x-x+y+z-z', 0, 0, (zF + zR) / 2), 'tuff', '#b9a082');
  // the front steps between low cheek blocks
  if (lod === 0) {
    k.add(stair(9.2, P, 4, 9, 0, 0, -12, false), 'trav', '#e2d6bc');
    for (const sx of [-1, 1]) k.add(boxFaces(1.2, P, 4, '+x-x+y-z', sx * 5.2, 0, -10), 'tuff', '#b9a082');
  } else {
    k.add(poly([V(-5.8, 0, -12), V(5.8, 0, -12), V(5.8, P, zF), V(-5.8, P, zF)], dir(0, 1, -1)), 'trav', '#e2d6bc');
    for (const sx of [-1, 1]) k.add(poly([V(sx * 5.8, 0, -12), V(sx * 5.8, 0, zF), V(sx * 5.8, P, zF)], dir(sx, 0, 0)), 'tuff', '#b9a082');
  }
  if (lod === 2) {
    k.add(tubeBox(2 * hx, colH + ent, zR - zF - 0.6, 0, P, (zF + zR) / 2), 'trav', '#e6dac0');
  } else {
    // the cella
    k.add(tubeBox(2 * 4.6, colH, 14.4, 0, P, 4.4), 'trav', '#e6dac0', 0.5);
    k.add(darkPlane(-1.3, 1.3, P, P + 6, -2.85, -1), 'dark');
    // the free columns: four across the front, one more each side
    const cols: [number, number][] = [[-4.5, -7.2], [-1.5, -7.2], [1.5, -7.2], [4.5, -7.2], [-4.5, -4.3], [4.5, -4.3]];
    for (const [x, z] of cols) {
      if (lod === 0) col(k, colH, 0.9, 8, x, P, z, 'trav', '#efe6d2', 0.5, 'ionic');
      else k.add(cyl(0.4, 0.45, colH + 0.15, 4, x, P - 0.05, z, true), 'trav', '#efe6d2', 0.5);
    }
    if (lod === 0) {
      // the half columns engaged along the cella's sides and back
      const half = (x: number, z: number, yaw: number) => {
        const h = new Kit();
        halfColumn(h, colH, 0.8, 0, P, 'trav', '#efe6d2', 0.7);
        k.take(h.place(x, 0, z, yaw));
      };
      for (const z of [-0.6, 3.0, 6.6, 10.2]) { half(4.6, z, Math.PI / 2); half(-4.6, z, -Math.PI / 2); }
      for (const x of [-2.3, 2.3]) half(x, 11.6, 0);
    }
  }
  // the entablature, its underside seen under the porch
  k.add(boxFaces(2 * hx, ent, zR - zF + 0.4, '+x-x-y+z-z', 0, top, (zF + zR) / 2), 'trav', '#e9dec6', 0.5);
  // the gable roof (ridge along z) and its two pediments
  const yE = top + ent, zf = zF - 0.2, zb = zR + 0.2;
  for (const sx of [-1, 1]) k.add(poly([V(sx * hx, yE, zf), V(sx * hx, yE, zb), V(0, yE + roof, zb), V(0, yE + roof, zf)], dir(sx * roof, hx, 0)), 'tiles');
  k.add(poly([V(-hx, yE, zf), V(hx, yE, zf), V(0, yE + roof, zf)], dir(0, 0, -1)), 'trav', '#ece2cc', 0.5);
  k.add(poly([V(-hx, yE, zb), V(hx, yE, zb), V(0, yE + roof, zb)], dir(0, 0, 1)), 'trav', '#ece2cc', 0.5);
  return k.place(L.x, y0, L.z, -a);
}

// ---------- Santa Maria in Cosmedin ----------

/** One storey face of the bell tower (x across, y up, at z = 0 facing +z): brick, its three arched
 *  openings as dark shapes a hand's breadth proud of it (no see-through hole to leak through). */
function belfryFace(k: Kit, w: number, y0: number, h: number, place: (g: THREE.BufferGeometry) => THREE.BufferGeometry) {
  k.add(place(new THREE.PlaneGeometry(w, h).translate(0, y0 + h / 2, 0)), 'brick', '#c98a62', 0.3);
  const ow = 0.9, gap = w / 3;
  for (const i of [-1, 0, 1]) {
    const o = shift(archOutline(ow, y0 + 0.6, y0 + h - 1.3, 4, ow / 2), i * gap);
    k.add(place(face(o).translate(0, 0, 0.04)), 'dark');
  }
}

/** The church (a stucco front with a small arched portico, nave and aisles, three apses) and its
 *  Romanesque campanile (6 x 6 m, 34 m, seven storeys of triple arched openings, string courses,
 *  ceramic discs, a low pyramid roof). Front to the north (local -z), towards the road. */
export function cosmedin(land: Land, lod: Lod): Kit {
  const L = lm('rome-lm-cosmedin'), a = angle('rome-lm-cosmedin');
  const y0 = lowGround(land, L.x, L.z, 12, 22, a) - 0.3;
  const k = new Kit('cosmedin');
  const zF = -17, zB = 15, aisle = 10, clere = 14, ridge = 17;
  // --- the bell tower at the front's west corner ---
  const tx = -8.5, tz = -14.5, tw = 6, storeys = 7, sh = 4.5, t0 = 0, tTop = t0 + storeys * sh;
  if (lod === 2) {
    k.add(tubeBox(tw, tTop, tw, tx, 0, tz), 'brick', '#c98a62');
  } else {
    k.add(tubeBox(tw, 2 * sh, tw, tx, 0, tz), 'brick', '#c98a62');
    const open = lod === 0 ? 2 : 0; // the top storeys with real openings
    for (let i = 2; i < storeys; i++) {
      const y = t0 + i * sh;
      for (let f = 0; f < 4; f++) {
        const yaw = (f * Math.PI) / 2;
        const place = (g: THREE.BufferGeometry) => g.translate(0, 0, tw / 2).rotateY(yaw).translate(tx, 0, tz);
        if (i >= storeys - open) belfryFace(k, tw, y, sh, place);
        else k.add(place(planarUv(new THREE.PlaneGeometry(tw, sh).translate(0, y + sh / 2, 0), tw / 3, sh, -tw / 2, y)), 'arcadeBrick', '#ffffff', 0.3);
      }
    }
    if (lod === 0) {
      // the travertine string courses between the belfry storeys
      for (let i = 2; i <= storeys; i++) k.add(boxFaces(tw + 0.4, 0.3, tw + 0.4, '+x-x+y-y+z-z', tx, t0 + i * sh - 0.3, tz), 'trav', '#e2d4b8');
      // the inset ceramic discs, two a face on the third storey from the top
      const yd = t0 + (storeys - 3) * sh + sh - 0.75;
      for (let f = 0; f < 4; f++) for (const o of [-1.4, 1.4]) {
        k.add(new THREE.CircleGeometry(0.32, 6).translate(o, yd, tw / 2 + 0.03).rotateY((f * Math.PI) / 2).translate(tx, 0, tz), 'gilt', f % 2 ? '#7fa08a' : '#ffffff');
      }
    }
  }
  // the low pyramid roof and its eaves
  k.add(new THREE.ConeGeometry((tw + 1) * Math.SQRT1_2, 2.4, 4, 1, true, Math.PI / 4).translate(tx, tTop + 1.2, tz), 'tiles');
  if (lod < 2) k.add(poly([V(tx - tw / 2 - 0.5, tTop, tz - tw / 2 - 0.5), V(tx + tw / 2 + 0.5, tTop, tz - tw / 2 - 0.5), V(tx + tw / 2 + 0.5, tTop, tz + tw / 2 + 0.5), V(tx - tw / 2 - 0.5, tTop, tz + tw / 2 + 0.5)], dir(0, -1, 0)), 'trav', '#d8cab0');

  // --- the church: the front (stucco), the aisles' and nave's walls (brick), the roofs ---
  const front: [number, number][] = [[-12, 0], [12, 0], [12, aisle], [6, aisle + 1.2], [6, clere], [0, ridge], [-6, clere], [-6, aisle + 1.2], [-12, aisle]];
  k.add(back(face(front)).translate(0, 0, zF), 'stucco', '#ead8b8', 0.3);
  k.add(face(front).translate(0, 0, zB), 'brick', '#c48766');
  for (const sx of [-1, 1]) {
    k.add(poly([V(sx * 12, 0, zF), V(sx * 12, 0, zB), V(sx * 12, aisle, zB), V(sx * 12, aisle, zF)], dir(sx, 0, 0)), 'brick', '#c48766');
    k.add(poly([V(sx * 6, aisle + 1.2, zF), V(sx * 6, aisle + 1.2, zB), V(sx * 6, clere, zB), V(sx * 6, clere, zF)], dir(sx, 0, 0)), 'brick', '#c48766');
    // the aisle's lean-to roof and the nave's gable
    k.add(poly([V(sx * 12, aisle, zF), V(sx * 12, aisle, zB), V(sx * 6, aisle + 1.2, zB), V(sx * 6, aisle + 1.2, zF)], dir(sx * 1.2, 6, 0)), 'tiles');
    k.add(poly([V(sx * 6, clere, zF), V(sx * 6, clere, zB), V(0, ridge, zB), V(0, ridge, zF)], dir(sx * 3, 6, 0)), 'tiles');
    if (lod === 0) for (let i = 0; i < 5; i++) {
      const z = zF + 4 + i * 6;
      k.add(poly([V(sx * 6.06, aisle + 1.8, z - 0.6), V(sx * 6.06, aisle + 1.8, z + 0.6), V(sx * 6.06, clere - 0.6, z + 0.6), V(sx * 6.06, clere - 0.6, z - 0.6)], dir(sx, 0, 0)), 'dark');
    }
  }
  // the three apses behind
  if (lod < 2) {
    const seg = lod === 0 ? 8 : 4;
    for (const [x, r, h] of [[0, 4.5, 9], [-9, 2.6, 6.5], [9, 2.6, 6.5]] as const) {
      k.add(new THREE.CylinderGeometry(r, r, h, seg, 1, true, -Math.PI / 2, Math.PI).translate(x, h / 2, zB), 'brick', '#c48766');
      k.add(new THREE.ConeGeometry(r, 1.8, seg, 1, true, -Math.PI / 2, Math.PI).translate(x, h + 0.9, zB), 'tiles');
    }
  }
  // the front's window and the small arched portico (5 bays) before it
  const zp = zF - 4, ph = 6;
  if (lod === 0) {
    k.add(darkPlane(-1.6, 1.6, 11.2, 13.2, zF - 0.06, -1), 'dark');
    const holes = [-2, -1, 0, 1, 2].map((i) => shift(archOutline(2.2, 0, 2.9, 5, 1.1), i * 3.5));
    k.add(back(arcadeFace(-9, 9, 0, ph, holes)).translate(0, 0, zp), 'stucco', '#ead8b8', 0.4);
    for (const h of holes) k.add(intrados(h, zp, zp + 0.7, (h[0][0] + h[h.length - 1][0]) / 2, 2.9), 'stucco', '#c9b694');
    // its back wall in shade (the church front seen through the arches), its ceiling and its sides
    k.add(darkPlane(-9, 9, 0, ph - 0.6, zF - 0.04, -1), 'dark', '#ffffff');
    k.add(poly([V(-9, ph - 0.6, zp + 0.7), V(9, ph - 0.6, zp + 0.7), V(9, ph - 0.6, zF), V(-9, ph - 0.6, zF)], dir(0, -1, 0)), 'stucco', '#9a8a70');
    for (const sx of [-1, 1]) {
      k.add(poly([V(sx * 9, 0, zp), V(sx * 9, 0, zF), V(sx * 9, ph + 1.1, zF), V(sx * 9, ph, zp)], dir(sx, 0, 0)), 'stucco', '#e0ccaa');
      k.add(poly([V(sx * 8.4, 0, zp + 0.7), V(sx * 8.4, 0, zF), V(sx * 8.4, ph - 0.6, zF), V(sx * 8.4, ph - 0.6, zp + 0.7)], dir(-sx, 0, 0)), 'stucco', '#b8a688');
    }
  } else if (lod === 1) {
    k.add(back(face([[-9, 0], [9, 0], [9, ph], [-9, ph]])).translate(0, 0, zp), 'stucco', '#d8c4a2');
    for (const sx of [-1, 1]) k.add(poly([V(sx * 9, 0, zp), V(sx * 9, 0, zF), V(sx * 9, ph + 1.1, zF), V(sx * 9, ph, zp)], dir(sx, 0, 0)), 'stucco', '#e0ccaa');
  }
  if (lod < 2) k.add(poly([V(-9, ph, zp), V(9, ph, zp), V(9, ph + 1.1, zF), V(-9, ph + 1.1, zF)], dir(0, 4, -1.1)), 'tiles');
  return k.place(L.x, y0, L.z, -a);
}

// ---------- the Portico of Octavia ----------

/** The propylaeum's ruin: four Corinthian columns across the front (to the south, local +z), the
 *  middle filled by a medieval brick arch, an entablature and a gabled pediment, brick side and back
 *  walls, a dark coffered ceiling seen between the columns. */
export function octavia(land: Land, lod: Lod): Kit | null {
  if (lod === 2) return null;
  const L = lm('rome-lm-octavia');
  const y0 = lowGround(land, L.x, L.z, 14, 6, 0) - 0.3;
  const k = new Kit('octavia');
  const B = 0.8, colH = 8.6, yE = B + colH, ent = 1.6, yR = yE + ent, rise = 3.0, zf = 5.6, zb = -5.6;
  k.add(boxFaces(28, B, 12, '+x-x+y+z-z', 0, 0, 0), 'trav', '#d9ccb0');
  for (const x of [-11.6, -7.6, 7.6, 11.6]) {
    if (lod === 0) col(k, colH, 0.95, 8, x, B, 4.8, 'marble', '#ece6d8', 0.4, 'corinthian');
    else k.add(cyl(0.45, 0.48, colH + 0.15, 4, x, B - 0.05, 4.8, true), 'marble', '#ece6d8', 0.4);
  }
  // the medieval brick arch filling the middle
  const hole = archOutline(5.2, B, B + 4.2, lod === 0 ? 6 : 3, 2.6);
  k.add(arcadeFace(-5.6, 5.6, B, yE, [hole]).translate(0, 0, zf - 0.4), 'brick', '#b97a58');
  if (lod === 0) {
    k.add(back(arcadeFace(-5.6, 5.6, B, yE, [hole])).translate(0, 0, zf - 1.6), 'brick', '#9a6448');
    k.add(intrados(hole, zf - 1.6, zf - 0.4, 0, B + 4.2), 'brick', '#a06a4c');
    for (const sx of [-1, 1]) k.add(poly([V(sx * 5.6, B, zf - 1.6), V(sx * 5.6, B, zf - 0.4), V(sx * 5.6, yE, zf - 0.4), V(sx * 5.6, yE, zf - 1.6)], dir(sx, 0, 0)), 'brick', '#a86e50');
  }
  // the entablature across the front, the pediment, the roof
  k.add(boxFaces(28.4, ent, 1.6, '+x-x+y-y+z-z', 0, yE, zf - 0.6), 'marble', '#e8e1d2', 0.4);
  k.add(poly([V(-14, yR, zf + 0.2), V(14, yR, zf + 0.2), V(0, yR + rise, zf + 0.2)], dir(0, 0, 1)), 'marble', '#e2dacb', 0.4);
  k.add(poly([V(-14, yR, zb), V(14, yR, zb), V(0, yR + rise, zb)], dir(0, 0, -1)), 'brick', '#b07250');
  for (const sx of [-1, 1]) k.add(poly([V(sx * 14, yR, zb), V(sx * 14, yR, zf + 0.2), V(0, yR + rise, zf + 0.2), V(0, yR + rise, zb)], dir(sx * rise, 14, 0)), 'tiles');
  // the back and side walls (brick outside, shaded stucco inside), the ceiling
  k.add(poly([V(-14, B, zb), V(14, B, zb), V(14, yR, zb), V(-14, yR, zb)], dir(0, 0, -1)), 'brick', '#b97a58');
  k.add(poly([V(-14, B, zb + 0.6), V(14, B, zb + 0.6), V(14, yE, zb + 0.6), V(-14, yE, zb + 0.6)], dir(0, 0, 1)), 'tuff', '#8a7a62');
  for (const sx of [-1, 1]) {
    k.add(poly([V(sx * 14, B, zb), V(sx * 14, B, zf - 1.4), V(sx * 14, yR, zf - 1.4), V(sx * 14, yR, zb)], dir(sx, 0, 0)), 'brick', '#b97a58');
    k.add(poly([V(sx * 13.4, B, zb + 0.6), V(sx * 13.4, B, zf - 1.4), V(sx * 13.4, yE, zf - 1.4), V(sx * 13.4, yE, zb + 0.6)], dir(-sx, 0, 0)), 'tuff', '#8a7a62');
    k.add(poly([V(sx * 13.4, B, zf - 1.4), V(sx * 14, B, zf - 1.4), V(sx * 14, yR, zf - 1.4), V(sx * 13.4, yR, zf - 1.4)], dir(0, 0, 1)), 'brick', '#b97a58');
  }
  k.add(poly([V(-13.4, yE, zb + 0.6), V(13.4, yE, zb + 0.6), V(13.4, yE, zf - 1.4), V(-13.4, yE, zf - 1.4)], dir(0, -1, 0)), 'coffer', '#8c8068');
  if (lod === 0) k.add(darkPlane(-1.6, 1.6, B, B + 4, zb - 0.05, -1), 'dark');
  return k.place(L.x, y0, L.z, 0);
}

// ---------- the travertine ship on the island's south tip ----------

/** The island's frame: local z along its long axis (the tip at +z, downstream), x across. */
const islandWorld = (lx: number, lz: number): [number, number] => {
  const c = Math.cos(ISLAND.rot), s = Math.sin(ISLAND.rot);
  return [ISLAND.x + lx * c - lz * s, ISLAND.z + lx * s + lz * c];
};
/** The prow's outline: its half width at local z (from SHIP.z0 to the point at SHIP.tip). */
export const SHIP = { z0: 66, tip: 97, half0: 0, top: 10.2, deck: 9.3, foot: -4.5 };
SHIP.half0 = ISLAND.rx * 0.97 * Math.sqrt(1 - (SHIP.z0 / (ISLAND.rz * 0.97)) ** 2);
export const shipHalf = (lz: number) => SHIP.half0 * (1 - Math.max(0, Math.min(1, (lz - SHIP.z0) / (SHIP.tip - SHIP.z0))) ** 1.6);

/** A curved travertine wall round the tip, sharpened to a bow, with a carved band, a coping, a low
 *  parapet and a paved deck behind it at the island's top. World space. */
export function ship(land: Land, lod: Lod): Kit | null {
  if (lod === 2) return null;
  const k = new Kit('ship');
  const n = lod === 0 ? 9 : 4;
  // the outline from the west side round the point to the east side (local x, z)
  const pts: [number, number][] = [];
  for (let i = 0; i <= n; i++) { const z = SHIP.z0 + ((SHIP.tip - SHIP.z0) * i) / n; pts.push([-shipHalf(z), z]); }
  for (let i = n - 1; i >= 0; i--) { const z = SHIP.z0 + ((SHIP.tip - SHIP.z0) * i) / n; pts.push([shipHalf(z), z]); }
  const W = (lx: number, lz: number, y: number) => { const [x, z] = islandWorld(lx, lz); return V(x, y, z); };
  // outward: away from a point on the axis behind the bow
  const [cx, cz] = islandWorld(0, SHIP.z0 - 10);
  const out = (m: V3) => new THREE.Vector3(m.x - cx, 0, m.z - cz);
  const inward = (m: V3) => new THREE.Vector3(cx - m.x, 0, cz - m.z);
  // the same outline pulled in by the parapet's thickness
  const t = 0.7;
  const inner = pts.map(([x, z]) => {
    const f = Math.max(0, 1 - t / Math.max(0.5, Math.hypot(x, z - (SHIP.z0 - 10))));
    return [x * f, SHIP.z0 - 10 + (z - (SHIP.z0 - 10)) * f] as [number, number];
  });
  const top = pts.map(([x, z]) => W(x, z, lod === 0 ? SHIP.top : SHIP.deck)), bot = pts.map(([x, z]) => W(x, z, SHIP.foot));
  if (lod === 0) {
    // the hull in three courses, the middle one the carved band
    const row = (y: number) => pts.map(([x, z]) => W(x, z, y));
    k.add(band(top, row(6.6), out), 'trav', '#e4d8bf', 0.4);
    k.add(band(row(6.6), row(5.2), out), 'frieze', '#e0d2b6', 0.4);
    k.add(band(row(5.2), bot, out), 'trav', '#e4d8bf', 0.4);
  } else {
    k.add(band(top, bot, out), 'trav', '#e4d8bf', 0.4);
  }
  if (lod === 0) {
    // the coping and the parapet's inner face
    const inTop = inner.map(([x, z]) => W(x, z, SHIP.top));
    k.add(band(top, inTop, dir(0, 1, 0)), 'trav', '#efe5d0');
    k.add(band(inTop, inner.map(([x, z]) => W(x, z, SHIP.deck)), inward), 'trav', '#d6c9ae');
  }
  // the deck behind the bow, paved, a little over the island's top
  const deck = (lod === 0 ? inner : pts).map(([x, z]) => W(x, z, SHIP.deck));
  const dm = deck[0].clone().add(deck[deck.length - 1]).multiplyScalar(0.5);
  k.add(poly([dm, ...deck], dir(0, 1, 0)), 'trav', '#cfc3a8');
  // close the hollow behind the bow: the wall's two ends (LOD0, where the wall has an inside) and
  // the deck's back edge down into the island's ground, all facing back along the island
  const backDir = dir(Math.sin(ISLAND.rot), 0, -Math.cos(ISLAND.rot));
  const e0 = lod === 0 ? inner[0] : pts[0], e1 = lod === 0 ? inner[inner.length - 1] : pts[pts.length - 1];
  if (lod === 0) {
    for (const [o, i] of [[pts[0], inner[0]], [pts[pts.length - 1], inner[inner.length - 1]]]) {
      k.add(poly([W(o[0], o[1], SHIP.top), W(i[0], i[1], SHIP.top), W(i[0], i[1], SHIP.foot), W(o[0], o[1], SHIP.foot)], backDir), 'trav', '#d6c9ae');
    }
  }
  const chordTop: V3[] = [], chordBot: V3[] = [];
  for (let i = 0; i <= 8; i++) {
    const x = e0[0] + ((e1[0] - e0[0]) * i) / 8, z = e0[1] + ((e1[1] - e0[1]) * i) / 8;
    const p = W(x, z, SHIP.deck);
    chordTop.push(p);
    chordBot.push(V(p.x, Math.min(land.height(p.x, p.z) - 0.5, SHIP.deck - 0.3), p.z));
  }
  k.add(band(chordTop, chordBot, backDir), 'trav', '#d6c9ae');
  return k;
}

// ---------- the bridges ----------

/** A masonry bridge along local x: side faces (z0, z1) with arch holes, each hole's intrados, the
 *  deck, a kerb and the two end faces. `deck` is [x, y] along the bridge. */
function bridgeBody(k: Kit, deck: [number, number][], z0: number, z1: number, holes: { pts: [number, number][]; xc: number; yc: number }[], bottom: number, kerb: number, cells: { side: string; tint: string; soffit: string; sTint: string }, glow = 0) {
  const outer: [number, number][] = [...deck.map(([x, y]) => [x, y + kerb] as [number, number]), [deck[deck.length - 1][0], bottom], [deck[0][0], bottom]];
  const hs = holes.map((h) => h.pts);
  k.add(face(outer, hs).translate(0, 0, z1), cells.side, cells.tint, glow);
  k.add(back(face(outer, hs)).translate(0, 0, z0), cells.side, cells.tint, glow);
  for (const h of holes) k.add(intrados(h.pts, z0, z1, h.xc, h.yc), cells.soffit, cells.sTint);
  for (const [x, y, sx] of [[deck[0][0], deck[0][1], -1], [deck[deck.length - 1][0], deck[deck.length - 1][1], 1]] as const) {
    k.add(poly([V(x, bottom, z0), V(x, bottom, z1), V(x, y, z1), V(x, y, z0)], dir(sx, 0, 0)), cells.side, cells.tint, glow);
    for (const [za, zb] of [[z0, z0 + 0.5], [z1 - 0.5, z1]]) k.add(poly([V(x, y, za), V(x, y, zb), V(x, y + kerb, zb), V(x, y + kerb, za)], dir(sx, 0, 0)), 'trav', '#e0d4bc');
  }
  const t = 0.5;
  for (let i = 1; i < deck.length; i++) {
    const [xa, ya] = deck[i - 1], [xb, yb] = deck[i];
    k.add(poly([V(xa, ya, z0 + t), V(xb, yb, z0 + t), V(xb, yb, z1 - t), V(xa, ya, z1 - t)], dir(0, 1, 0)), 'trav', '#d2c6ac');
    for (const [za, zb, s] of [[z0, z0 + t, 1], [z1 - t, z1, -1]] as const) {
      k.add(poly([V(xa, ya + kerb, za), V(xb, yb + kerb, za), V(xb, yb + kerb, zb), V(xa, ya + kerb, zb)], dir(0, 1, 0)), 'trav', '#e8dcc4');
      const zi = s > 0 ? zb : za;
      k.add(poly([V(xa, ya, zi), V(xb, yb, zi), V(xb, yb + kerb, zi), V(xa, ya + kerb, zi)], dir(0, 0, s)), 'trav', '#e0d4bc');
    }
  }
}
/** a pointed cutwater on a pier's face at z (sz: which way it points), from y0 to y1, a low pyramid cap */
function cutwater(k: Kit, x0: number, x1: number, z: number, sz: 1 | -1, y0: number, y1: number, len: number, cell: string, tint: string) {
  const xm = (x0 + x1) / 2, zt = z + sz * len, zBack = z - sz * len;
  const out = (m: V3) => new THREE.Vector3(m.x - xm, 0, m.z - zBack);
  const up = (m: V3) => out(m).setY(1);
  k.add(poly([V(x0, y0, z), V(xm, y0, zt), V(xm, y1, zt), V(x0, y1, z)], out), cell, tint);
  k.add(poly([V(x1, y0, z), V(xm, y0, zt), V(xm, y1, zt), V(x1, y1, z)], out), cell, tint);
  const ap = V(xm, y1 + 0.9, z + (sz * len) / 3);
  k.add(poly([V(x0, y1, z), V(xm, y1, zt), ap], up), cell, tint);
  k.add(poly([V(x1, y1, z), V(xm, y1, zt), ap], up), cell, tint);
  k.add(poly([V(x0, y1, z), V(x1, y1, z), ap], dir(0, 1, 0)), cell, tint);
}

/** Ponte Rotto: the lone surviving arch on its two piers in mid-river, broken off at both ends, its
 *  spandrels' carved band, a small arched window through each pier, weeds on its top. */
export const ROTTO = { half: 14, piers: [[-14, -8], [8, 14]] as [number, number][], z: 4.5, top: 11.5, spring: 2, rise: 7.6 };
export function rotto(lod: Lod): Kit | null {
  if (lod === 2) return null;
  const L = lm('rome-lm-rotto'), a = angle('rome-lm-rotto');
  const k = new Kit('rotto');
  const R = ROTTO, segs = lod === 0 ? 10 : 5;
  const main = archOutline(16, -3.6, R.spring, segs, R.rise);
  const holes: { pts: [number, number][]; xc: number; yc: number; ring?: [number, number][] }[] = [{ pts: main, xc: 0, yc: R.spring }];
  if (lod === 0) for (const x of [-11, 11]) { const w = shift(archOutline(1.8, 5.4, 6.8, 4, 0.9), x); holes.push({ pts: w, xc: x, yc: 6.8, ring: [...w, w[0]] }); }
  // the side faces and intrados, the broken ends; no deck slab (the top is the weeds below)
  const outer: [number, number][] = [[-R.half, -4.5], [R.half, -4.5], [R.half, R.top], [-R.half, R.top]];
  const hs = holes.map((h) => h.pts);
  k.add(face(outer, hs).translate(0, 0, R.z), 'trav', '#ddd0b4', 0.3);
  k.add(back(face(outer, hs)).translate(0, 0, -R.z), 'trav', '#ddd0b4', 0.3);
  for (const h of holes) k.add(intrados(h.ring ?? h.pts, -R.z, R.z, h.xc, h.yc), 'travPit', '#cbbd9e');
  for (const sx of [-1, 1]) k.add(poly([V(sx * R.half, -4.5, -R.z), V(sx * R.half, -4.5, R.z), V(sx * R.half, R.top, R.z), V(sx * R.half, R.top, -R.z)], dir(sx, 0, 0)), 'brick', '#b98466');
  k.add(poly([V(-R.half, R.top, -R.z), V(R.half, R.top, -R.z), V(R.half, R.top, R.z), V(-R.half, R.top, R.z)], dir(0, 1, 0)), 'green', '#9aa070');
  if (lod === 0) {
    // the carved band across both spandrels
    // the carved band across both spandrels: a thin closed slab on each face
    for (const sz of [-1, 1] as const) {
      const zo = sz * (R.z + 0.06), zi = sz * R.z;
      k.add(darkPlane(-R.half, R.half, 9.7, 10.9, zo, sz), 'frieze', '#e4d6ba', 0.3);
      for (const [y, sy] of [[10.9, 1], [9.7, -1]] as const) k.add(poly([V(-R.half, y, zi), V(R.half, y, zi), V(R.half, y, zo), V(-R.half, y, zo)], dir(0, sy, 0)), 'trav', '#d8cbb0');
      for (const sx of [-1, 1]) k.add(poly([V(sx * R.half, 9.7, zi), V(sx * R.half, 9.7, zo), V(sx * R.half, 10.9, zo), V(sx * R.half, 10.9, zi)], dir(sx, 0, 0)), 'trav', '#d8cbb0');
    }
    for (const [x0, x1] of R.piers) for (const sz of [-1, 1] as const) cutwater(k, x0 + 0.4, x1 - 0.4, sz * R.z, sz, -4.5, 4.2, 2.4, 'trav', '#d6c8aa');
  }
  return k.place(L.x, 0, L.z, -a);
}

/** Ponte Palatino: five segmental masonry arches on four river piers, iron balustrades on a
 *  masonry kerb, its west head on the far quay and its east head at the top of the rampa. */
export const PALATINO = {
  z0: 617.5, z1: 630.5,
  /** river piers [x0, x1] (world x) */
  piers: [[-244.8, -241.3], [-230.1, -226.6], [-215.4, -211.9], [-200.7, -197.2]] as [number, number][],
  arches: [[-256, -244.8], [-241.3, -230.1], [-226.6, -215.4], [-211.9, -200.7], [-197.2, -186]] as [number, number][],
  spring: 3.6,
  deck: [[-276, 14.6], [-252, 15.5], [-230, 16.0], [-208, 15.6], [-184, 15.0]] as [number, number][],
};
export function palatino(lod: Lod): Kit {
  const k = new Kit('palatino');
  const B = PALATINO, segs = lod === 0 ? 8 : lod === 1 ? 4 : 0;
  if (lod === 2) {
    // the deck as a slab and its two faces
    const d = B.deck;
    const outer: [number, number][] = [...d.map(([x, y]) => [x, y + 0.4] as [number, number]).reverse(), [d[0][0], 9], [d[d.length - 1][0], 9]];
    k.add(face(outer.slice().reverse()).translate(0, 0, B.z1), 'trav', '#e4d8be', 0.6);
    k.add(back(face(outer.slice().reverse())).translate(0, 0, B.z0), 'trav', '#e4d8be', 0.6);
    k.add(poly([V(d[0][0], 15, B.z0), V(d[d.length - 1][0], 15, B.z0), V(d[d.length - 1][0], 15, B.z1), V(d[0][0], 15, B.z1)], dir(0, 1, 0)), 'trav', '#d2c6ac');
    return k;
  }
  const holes = B.arches.map(([x0, x1]) => ({ pts: shift(archOutline(x1 - x0, -3.6, B.spring, segs, (x1 - x0) / 2), (x0 + x1) / 2), xc: (x0 + x1) / 2, yc: B.spring }));
  bridgeBody(k, B.deck, B.z0, B.z1, holes, -4.5, 0.4, { side: 'trav', tint: '#e4d8be', soffit: 'travPit', sTint: '#cbbd9e' }, 0.6);
  if (lod === 0) {
    k.fine((q) => {
      // the iron balustrades, seen from both sides
      for (const z of [B.z0 + 0.25, B.z1 - 0.25]) for (let i = 1; i < B.deck.length; i++) {
        const [xa, ya] = B.deck[i - 1], [xb, yb] = B.deck[i];
        const top = [V(xa, ya + 1.25, z), V(xb, yb + 1.25, z)], bot = [V(xa, ya + 0.4, z), V(xb, yb + 0.4, z)];
        const off = (ps: V3[], dz: number) => ps.map((p) => p.clone().setZ(p.z + dz));
        q.add(band(off(top, 0.03), off(bot, 0.03), dir(0, 0, 1)), 'iron', '#ffffff', 0, false);
        q.add(band(off(top, -0.03), off(bot, -0.03), dir(0, 0, -1)), 'iron', '#ffffff', 0, false);
        q.add(band(off(top, 0.03), off(top, -0.03), dir(0, 1, 0)), 'iron', '#ffffff', 0, false);
        for (const [p, sx] of [[0, -1], [1, 1]] as const) {
          if ((sx < 0 && i !== 1) || (sx > 0 && i !== B.deck.length - 1)) continue;
          const tp = top[p], bp = bot[p];
          q.add(poly([V(tp.x, tp.y, z - 0.03), V(tp.x, tp.y, z + 0.03), V(bp.x, bp.y, z + 0.03), V(bp.x, bp.y, z - 0.03)], dir(sx, 0, 0)), 'iron', '#ffffff', 0, false);
        }
      }
      // the piers' cutwaters, up and down stream
      for (const [x0, x1] of B.piers) for (const [z, sz] of [[B.z0, -1], [B.z1, 1]] as const) cutwater(q, x0, x1, z, sz, -4.5, B.spring, 1.3, 'trav', '#d6c8aa');
    });
  }
  return k;
}

// ---------- parts ----------

const fineOn = (lod: Lod, ctx: PartContext) => lod === 0 && ctx.preset?.name !== 'low';
const part = (name: string, f: (lod: Lod, ctx: PartContext) => Kit | null): GroupPart => ({
  group: 'g5',
  name,
  build(lod: Lod, ctx: PartContext) { const k = f(lod, ctx); return k ? kitGeometry(k, { fine: fineOn(lod, ctx) }) : null; },
});

/** G5's Tier 1b extras (the integrator adds them to art.ts's allParts). */
export function parts(): GroupPart[] {
  return [
    part('g5-portunus', (lod, ctx) => portunus(ctx.land, lod)),
    part('g5-cosmedin', (lod, ctx) => cosmedin(ctx.land, lod)),
    part('g5-octavia', (lod, ctx) => octavia(ctx.land, lod)),
    part('g5-ship', (lod, ctx) => ship(ctx.land, lod)),
    part('g5-rotto', (lod) => rotto(lod)),
    part('g5-palatino', (lod) => palatino(lod)),
  ];
}
