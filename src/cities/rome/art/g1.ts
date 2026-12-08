// G1 Venezia–Capitoline (P3; CITY.md 3.3, 6.1, 13; LANDMARKS 3.2, 3.5, 4.1): the white monument,
// the Piazza Venezia fountain, Palazzo Venezia and the east palazzo (plain crenellated blocks),
// Trajan's Column and the Basilica Ulpia's columns in Trajan's forum basin, Trajan's Markets (one
// stepped brick hemicycle; the Torre is Tier 1b), the twin domes, and the Campidoglio with the
// Tabularium. Not here: the Aracoeli and the tunnel's north portal (P4's `g1` parts).
//
// Every part builds WORLD-space geometry at its LANDMARKS_AT centre. LOD0 keeps the `fine` detail
// except on Low; LOD1 drops it; LOD2 is the massing seen beyond the group's far distance.
// Sculpture is generic massing only: no likeness, no lettering, no emblems (section 13).
// romeStone is FrontSide: every hand-made face here is wound (or turned with `orient`) to face out,
// and the arcade reveals are walked backwards so they face the opening (geo.ts `reveal` faces in).

import * as THREE from 'three';
import type { GroupPart, PartContext } from './groups';
import {
  Kit, V, sbox, boxFaces, tubeBox, blk, cyl, cone, sphere, lathe, face, reveal, fan, quad, grid, stair,
  column, halfColumn, archOutline, cellUv, kitGeometry,
} from './geo';
import { LANDMARKS_AT, outline, type Landmark } from '../places';
import type { Land } from '../../types';

type Lod = 0 | 1 | 2;
type P2 = [number, number];
type Dir = [number, number, number];

// ---------- small geometry helpers ----------

const at = (kind: string): Landmark => {
  const l = LANDMARKS_AT.find((q) => q.kind === kind);
  if (!l) throw new Error(`g1: no landmark ${kind}`);
  return l;
};

/** Turn any triangle whose face normal points against `dir` (for hand-made quads, fans and grids). */
function orient(g: THREE.BufferGeometry, dir: Dir): THREE.BufferGeometry {
  const ng = g.index ? g.toNonIndexed() : g;
  const p = ng.getAttribute('position') as THREE.BufferAttribute;
  const uv = ng.getAttribute('uv') as THREE.BufferAttribute | undefined;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i + 2 < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    b.sub(a); c.sub(a);
    const n = b.cross(c);
    if (n.x * dir[0] + n.y * dir[1] + n.z * dir[2] < 0) {
      const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1);
      p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2));
      p.setXYZ(i + 2, x, y, z);
      if (uv) { const u = uv.getX(i + 1), v = uv.getY(i + 1); uv.setXY(i + 1, uv.getX(i + 2), uv.getY(i + 2)); uv.setXY(i + 2, u, v); }
    }
  }
  ng.deleteAttribute('normal');
  return ng;
}
const UP: Dir = [0, 1, 0], DOWN: Dir = [0, -1, 0], NORTH: Dir = [0, 0, -1];

/** Vertical wall quads along a plan polyline from y0 to y1. Each face's normal is (-dz, dx) of its
 *  segment, so a rectLoop() faces outward and an arc walked -x to +x round its far side faces its
 *  centre. uv in cell units: `tw` metres across a repetition, `th` up (bays: vAbs false). */
function strip(pts: P2[], y0: number, y1: number, tw: number, th: number, vAbs = true): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [];
  let s = 0;
  const v0 = vAbs ? y0 / th : 0, v1 = vAbs ? y1 / th : (y1 - y0) / th;
  for (let i = 1; i < pts.length; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i];
    const l = Math.hypot(bx - ax, bz - az);
    const ua = s / tw, ub = (s + l) / tw;
    pos.push(ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az);
    uv.push(ua, v0, ub, v0, ub, v1, ua, v0, ub, v1, ua, v1);
    s += l;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return cellUv(g);
}
const pathLen = (pts: P2[]) => { let s = 0; for (let i = 1; i < pts.length; i++) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return s; };
/** a strip painted with `n` whole bays of a bay cell */
const bayStrip = (pts: P2[], y0: number, y1: number, n: number) => strip(pts, y0, y1, pathLen(pts) / Math.max(1, n), y1 - y0, false);
/** a closed rectangle walked so its walls face outward */
const rectLoop = (x0: number, x1: number, z0: number, z1: number): P2[] => [[x0, z0], [x0, z1], [x1, z1], [x1, z0], [x0, z0]];
/** the four walls of a rectangle, each side painted with whole bays about `bayW` wide */
function rectBays(k: Kit, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, bayW: number, cell: string, tint = '#ffffff', glow = 0) {
  const L = rectLoop(x0, x1, z0, z1);
  for (let i = 1; i < L.length; i++) {
    const seg: P2[] = [L[i - 1], L[i]];
    k.add(bayStrip(seg, y0, y1, Math.max(1, Math.round(pathLen(seg) / bayW))), cell, tint, glow);
  }
}
/** a rectangle's walls in a metre-tiled cell */
const rectWalls = (k: Kit, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, cell: string, tint = '#ffffff', glow = 0, tile = 2) =>
  k.add(strip(rectLoop(x0, x1, z0, z1), y0, y1, tile, tile), cell, tint, glow);
/** a flat horizontal rectangle facing up (or down) */
const hquad = (x0: number, x1: number, z0: number, z1: number, y: number, dir = UP) => orient(quad(V(x0, y, z0), V(x1, y, z0), V(x1, y, z1), V(x0, y, z1)), dir);

/** Merlons along a loop that faces outward: a front face on the loop's line and a top `thick` deep. */
function merlons(loop: P2[], y: number, h = 1.6, w = 1.2, pitch = 2.4, thick = 0.6): THREE.BufferGeometry {
  const fronts: number[] = [], tops: number[] = [];
  for (let i = 1; i < loop.length; i++) {
    const [ax, az] = loop[i - 1], [bx, bz] = loop[i];
    const l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l;
    const nx = -uz, nz = ux; // outward
    const n = Math.floor(l / pitch), off = (l - n * pitch) / 2 + pitch / 2;
    for (let j = 0; j < n; j++) {
      const t0 = off + j * pitch - w / 2, t1 = t0 + w;
      const p0x = ax + ux * t0, p0z = az + uz * t0, p1x = ax + ux * t1, p1z = az + uz * t1, Y = y + h;
      fronts.push(p0x, y, p0z, p1x, y, p1z, p1x, Y, p1z, p0x, y, p0z, p1x, Y, p1z, p0x, Y, p0z);
      const i0x = p0x - nx * thick, i0z = p0z - nz * thick, i1x = p1x - nx * thick, i1z = p1z - nz * thick;
      tops.push(p0x, Y, p0z, p1x, Y, p1z, i1x, Y, i1z, p0x, Y, p0z, i1x, Y, i1z, i0x, Y, i0z);
    }
  }
  const t = new THREE.BufferGeometry();
  t.setAttribute('position', new THREE.Float32BufferAttribute(tops, 3));
  const top = orient(t, UP).getAttribute('position').array as Float32Array;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([...fronts, ...top], 3));
  return g;
}

/** points on a circle of radius r about (cx, cz): angle p from the -z direction, +x positive */
const arcPts = (cx: number, cz: number, r: number, p0: number, p1: number, n: number): P2[] =>
  Array.from({ length: n + 1 }, (_, i) => { const p = p0 + ((p1 - p0) * i) / n; return [cx + r * Math.sin(p), cz - r * Math.cos(p)] as P2; });
/** a horizontal band between two point rows (same length) at height y, facing up or down */
const hband = (a: P2[], b: P2[], y: number, dir = UP) => orient(grid([a.map(([x, z]) => V(x, y, z)), b.map(([x, z]) => V(x, y, z))]), dir);

/** the lowest natural ground over a footprint (and its centre), less `sinkBy` */
function footY(land: Land, l: Landmark, sinkBy = 0.6) {
  let m = land.height(l.x, l.z);
  for (const [x, z] of outline(l, 3)) m = Math.min(m, land.height(x, z));
  return m - sinkBy;
}
/** move every vertex at or below `y` down to `to` (walls reaching into dipping ground); normals kept */
function sink(k: Kit, y: number, to: number) {
  for (const p of k.parts) {
    const a = p.g.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) if (a.getY(i) <= y + 1e-3) a.setY(i, to);
    a.needsUpdate = true;
  }
}
/** set every part's glow by a rule on its bounding box */
function glowBy(k: Kit, f: (minY: number, cell: string, glow: number) => number) {
  for (const p of k.parts) {
    p.g.computeBoundingBox();
    p.glow = f(p.g.boundingBox!.min.y, p.cell, p.glow);
  }
}
const keepFine = (lod: Lod, ctx: PartContext) => lod === 0 && ctx.preset?.name !== 'low';

// ---------- generic sculpture massing (LANDMARKS 8: no likeness) ----------

/** a horse as blocks (body, neck, head, tail; the legs are `fine`), front -z, scale s */
function horse(k: Kit, x: number, y: number, z: number, s: number, cell: string) {
  const hk = new Kit();
  hk.add(sbox(2.6, 3.0, 7.6, 0, 4.2, 0), cell);
  hk.fine((f) => { for (const [lx, lz] of [[-0.8, -2.9], [0.8, -2.9], [-0.8, 2.9], [0.8, 2.9]]) f.add(sbox(0.7, 4.4, 0.7, lx, 0, lz), cell); });
  hk.add(sbox(1.4, 3.8, 1.9).rotateX(-0.55).translate(0, 5.6, -3.3), cell);
  hk.add(sbox(1.1, 1.3, 3.0).rotateX(0.5).translate(0, 8.4, -4.9), cell);
  hk.add(sbox(0.5, 3.0, 0.6).rotateX(0.35).translate(0, 3.0, 4.0), cell);
  hk.place(x, y, z, 0, s);
  k.take(hk);
}
/** a standing figure: a tapering column and a block for the head */
function figure(k: Kit, x: number, y: number, z: number, h: number, cell: string, tint = '#ffffff', seg = 5) {
  k.add(cyl(h * 0.11, h * 0.16, h * 0.82, seg, x, y, z, true), cell, tint);
  k.add(sbox(h * 0.16, h * 0.18, h * 0.16, x, y + h * 0.82, z), cell, tint);
}

// =====================================================================================
// The white monument (LANDMARKS 3.2; ported from lm/rome.ts vittoriano()). Local x east, z south,
// the front faces -z onto the piazza; y from its base, 15.53. Real heights: the portico's columns
// stand on the 43 m podium, the propylaea's attic tops 69, the quadrigas reach 81.
// =====================================================================================
function vittoriano(lod: Lod): Kit {
  const k = new Kit('vittoriano' + lod);
  const Mb = 'marble', T = '#ffffff', Tsh = '#ebe6dc';
  if (lod === 2) return vittorianoFar(k);
  // the base: forecourt, the rusticated side blocks and their fountains
  blk(k, -68, 68, -66, -58, 0, 1.4, 'rustic', T, '+x-x+y-z');
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -68 : 22, x1 = sx < 0 ? -22 : 68;
    blk(k, x0, x1, -60, -28, 0, 11, 'rustic');
    const fx = sx * 46;
    k.add(cyl(8, 8, 1.2, lod === 0 ? 12 : 6, fx, 1.4, -60, true, Math.PI / 2, Math.PI), Mb, Tsh);
    k.add(orient(fan([V(fx, 2.3, -60), ...Array.from({ length: 9 }, (_, i) => { const t = Math.PI / 2 + (Math.PI * i) / 8; return V(fx + 7.8 * Math.sin(t), 2.3, -60 + 7.8 * Math.cos(t)); })]), UP), 'water');
    if (lod === 0) k.fine((f) => { figure(f, fx, 2.4, -61.5, 6, Mb, '#e4dfd4', 6); figure(f, fx - 2.4, 2.4, -61, 4.5, Mb, '#e4dfd4', 5); figure(f, fx + 2.4, 2.4, -61, 4.5, Mb, '#e4dfd4', 5); });
    // gilded groups on pedestals flanking the foot of the stair (generic masses)
    blk(k, sx * 25.5 - 3, sx * 25.5 + 3, -66, -59, 1.4, 6.4, Mb);
    if (lod === 0) k.fine((f) => { figure(f, sx * 25.5, 6.4, -62.5, 5.5, 'gilt'); figure(f, sx * 25.5 + sx * 1.4, 6.4, -61.5, 4.2, 'gilt'); });
    else k.add(cone(2, 5, 4, sx * 25.5, 6.4, -62.5), 'gilt');
  }
  // the main stair, the altar terrace and the altar wall with its niche (a plain gilded back)
  if (lod === 0) k.add(stair(44, 9.6, 30, 30, 0, 1.4, -58, false), Mb);
  else k.add(orient(quad(V(-22, 1.4, -58), V(22, 1.4, -58), V(22, 11, -28), V(-22, 11, -28)), [0, 1, -1]), 'stairs');
  blk(k, -68, 68, -28, -14, 0, 11, Mb, T, '+x-x+y');
  blk(k, -30, 30, -16, -14, 11, 22, 'frieze');
  k.add(orient(quad(V(-4.5, 12.4, -16.05), V(4.5, 12.4, -16.05), V(4.5, 21.2, -16.05), V(-4.5, 21.2, -16.05)), NORTH), 'gilt', T, 0.5);
  figure(k, 0, 12.4, -17, 5.5, Mb, '#f4f1ea', lod === 0 ? 6 : 4);
  k.add(boxFaces(62, 0.9, 2.2, '+x-x+y-y-z', 0, 21.4, -15), Mb);
  for (const sx of [-1, 1]) {
    if (lod === 0) k.add(stair(12, 11, 14, 22, sx * 36, 11, -28), Mb);
    else k.add(orient(quad(V(sx * 36 - 6, 11, -28), V(sx * 36 + 6, 11, -28), V(sx * 36 + 6, 22, -14), V(sx * 36 - 6, 22, -14)), [0, 1, -1]), 'stairs');
    blk(k, sx < 0 ? -68 : 42, sx < 0 ? -42 : 68, -28, -14, 11, 22, Mb);
  }
  // terrace two: the equestrian monument on its pedestal (a generic horse and rider)
  blk(k, -68, 68, -14, 14, 0, 22, Mb, T, '+x-x+y');
  blk(k, -5.5, 5.5, -8.5, 8.5, 22, 31, 'frieze');
  k.add(boxFaces(12.4, 0.8, 18.4, '+x-x+y-y+z-z', 0, 31, 0), Mb);
  if (lod === 0) {
    horse(k, 0, 31.8, 0, 1.15, 'bronze');
    k.add(cyl(1.04, 1.27, 3.45, 6, 0, 39.16, 0.7, true), 'bronze');
    k.add(sbox(1.04, 1.27, 1.04, 0, 42.6, 0.7), 'bronze');
  } else {
    k.add(sbox(3.0, 11.0, 8.8, 0, 31.8, 0), 'bronze');
  }
  // the flights up to the podium (43 m) either side of the statue, the podium wall behind it, and
  // the propylaea's basements
  for (const sx of [-1, 1]) {
    if (lod === 0) k.add(stair(16, 21, 38, 24, sx * 32, 22, -14), Mb);
    else k.add(orient(quad(V(sx * 32 - 8, 22, -14), V(sx * 32 + 8, 22, -14), V(sx * 32 + 8, 43, 24), V(sx * 32 - 8, 43, 24)), [0, 1, -1]), 'stairs');
    blk(k, sx < 0 ? -68 : 40, sx < 0 ? -40 : 68, -14, 24, 22, 43, Mb, T, '+x-x+y-z');
  }
  blk(k, -24, 24, 14, 24, 22, 43, Mb, T, '+x-x+y-z');
  k.add(boxFaces(48, 1.6, 0.6, '+y-y-z', 0, 36, 13.7), 'frieze', '#f6f2e8');
  blk(k, -68, 68, 14, 24, 0, 22, Mb, T, '+x-x');
  blk(k, -68, 68, 24, 40, 0, 43, Mb, T, '+x-x+y');
  // the curved portico: 16 Corinthian columns 15 m tall on a concave arc, the entablature, the plain
  // attic (no lettering) with 16 generic statues, the coffered ceiling and the back wall
  const R = 164.3, cz = 31 - R, phiMax = Math.asin(44 / R);
  const pt = (phi: number, r: number, y: number) => V(r * Math.sin(phi), y, cz + r * Math.cos(phi));
  const nPh = lod === 0 ? 16 : 6;
  const arc = (r: number, y: number) => Array.from({ length: nPh + 1 }, (_, i) => pt(-phiMax - 0.02 + ((2 * phiMax + 0.04) * i) / nPh, r, y));
  for (let i = 0; i < 16; i++) {
    const phi = -phiMax + (2 * phiMax * i) / 15, p = pt(phi, R, 43);
    if (lod === 0) column(k, 15, 1.6, 10, p.x, 43, p.z, Mb, T, 'corinthian');
    else k.add(tubeBox(1.5, 15, 1.5, p.x, 43, p.z), Mb);
    if (lod === 0) k.fine((f) => figure(f, p.x, 61, p.z - 1.6, 4.2, Mb, '#f0ece2', 5));
  }
  k.add(orient(grid([arc(R - 1, 58), arc(R - 1, 61.2)]), NORTH), Mb);
  k.add(orient(grid([arc(R - 1, 58), arc(R + 7, 58)]), DOWN), 'coffer');
  k.add(orient(grid([arc(R - 0.6, 61.2), arc(R - 0.6, 67)]), NORTH), 'frieze', '#f6f2e8');
  k.add(orient(grid([arc(R - 0.6, 67), arc(R + 7.5, 67)]), UP), Mb, '#d8d2c6');
  k.add(orient(grid([arc(R + 7, 43), arc(R + 7, 58)]), NORTH), 'window', '#f0ece4');
  // the two propylaea, each four columns under a plain attic carrying a quadriga: a chariot block,
  // four horse blocks and a standing mass (CITY.md 13: no likeness)
  for (const sx of [-1, 1]) {
    const xa = sx < 0 ? -64 : 44, xb = sx < 0 ? -44 : 64, xm = (xa + xb) / 2;
    for (let i = 0; i < 4; i++) {
      const x = xa + 2 + (i * (xb - xa - 4)) / 3;
      if (lod === 0) column(k, 15, 1.6, 10, x, 43, 22.5, Mb, T, 'corinthian');
      else k.add(tubeBox(1.5, 15, 1.5, x, 43, 22.5), Mb);
    }
    blk(k, xa, xa + 1.5, 24, 42, 43, 58, Mb, Tsh);
    blk(k, xb - 1.5, xb, 24, 42, 43, 58, Mb, Tsh);
    blk(k, xa + 1.5, xb - 1.5, 40, 42, 43, 58, Mb, '#d9d3c8', '-z');
    k.add(orient(quad(V(xa, 58, 21.4), V(xb, 58, 21.4), V(xb, 58, 42), V(xa, 58, 42)), DOWN), 'coffer');
    blk(k, xa - 0.6, xb + 0.6, 21.4, 42.4, 58, 61.4, Mb);
    blk(k, xa, xb, 22, 42, 61.4, 69, 'frieze', '#f6f2e8');
    blk(k, xm - 5, xm + 5, 27, 37, 69, 71, Mb);
    if (lod === 0) {
      // four horse blocks, rearing (fronts raised to the north), side by side
      for (const hx of [-2.7, -0.9, 0.9, 2.7]) k.add(sbox(1.3, 3.6, 5.2, 0, -1.8, 0).rotateX(0.32).translate(xm + hx, 73.6, 30), 'bronze');
      k.add(sbox(3.2, 2.2, 2.6, xm, 71.6, 33.2), 'gilt');
      figure(k, xm, 73.8, 33.4, 5.2, 'gilt');
      k.add(sbox(0.5, 3.2, 0.5, xm + 1.2, 77.6, 33.4), 'gilt');
    } else {
      k.add(sbox(7.4, 4.6, 6.4, xm, 71, 31.5), 'bronze');
      k.add(sbox(1.6, 6.4, 1.6, xm, 71, 33.4), 'gilt');
    }
  }
  // the museum block behind; its flanks, which the route passes, carry blind bays
  blk(k, -68, 68, 40, 66, 0, 62, Mb, '#efe9dd', '+y+z');
  k.add(bayStrip([[-68, 40], [-68, 66]], 0, 62, 6), 'window', '#f0ece4');
  k.add(bayStrip([[68, 66], [68, 40]], 0, 62, 6), 'window', '#f0ece4');
  return k;
}
/** the monument's massing beyond the far distance (LOD2) */
function vittorianoFar(k: Kit): Kit {
  const Mb = 'marble';
  blk(k, -68, 68, -66, -28, 0, 11, Mb, '#ece7dc', '+x-x+y-z');
  blk(k, -68, 68, -28, -14, 0, 22, Mb, '#ffffff', '+x-x+y-z');
  blk(k, -68, 68, -14, 40, 0, 43, Mb, '#ffffff', '+x-x+y-z');
  k.add(sbox(3, 11, 8.8, 0, 22, 0), 'bronze');
  // the portico's arc, concave to the north: x = R sin(p), z = cz + R cos(p); walked east to west
  const R = 164.3, cz = 31 - R, ph = Math.asin(46 / R);
  const fr: P2[] = Array.from({ length: 5 }, (_, i) => { const p = ph - (2 * ph * i) / 4; return [R * Math.sin(p), cz + R * Math.cos(p)] as P2; });
  k.add(strip(fr, 43, 67, 3, 3), Mb, '#f2eee6');
  k.add(hband(fr, fr.map(([x, z]) => [x, z + 8] as P2), 67), Mb, '#d8d2c6');
  for (const sx of [-1, 1]) {
    const xa = sx < 0 ? -64 : 44, xb = sx < 0 ? -44 : 64, xm = (xa + xb) / 2;
    blk(k, xa, xb, 21, 42, 43, 69, Mb, '#ffffff', '+x-x+y-z');
    k.add(sbox(7, 9, 6, xm, 69, 31.5), 'bronze');
  }
  blk(k, -68, 68, 40, 66, 0, 62, Mb, '#efe9dd', '+x-x+y+z');
  return k;
}

/** the monument's kit in the world at a level (exported for checks) */
export function vittorianoKit(lod: Lod): Kit {
  const l = at('rome-lm-vittoriano');
  const k = vittoriano(lod);
  // the walls standing on the piazza reach below it where the ground dips (to 15.16)
  sink(k, 0, -1.6);
  // night: the colonnade and propylaea 0.7, the terraces 0.4, the niche 0.5 (LANDMARKS 1.4)
  glowBy(k, (lo, cell, g) => (g === 0.5 ? 0.5 : cell === 'water' ? 0.2 : lo >= 42.9 ? 0.7 : 0.4));
  k.place(l.x, l.y ?? 15.53, l.z, 0);
  return k;
}

// =====================================================================================
// The Piazza Venezia fountain (LANDMARKS 4.1): an original design. A moulded travertine basin
// r 13, water at 0.6, a rock base of seven boulders, a marble tazza on a baluster spilling a water
// curtain, a central jet and four generic dolphins. A `spot` landmark: glow 0.6.
// =====================================================================================
function fountain(lod: Lod, land: Land): Kit | null {
  if (lod === 2) return null;
  const l = at('rome-lm-pv-fountain');
  const y = land.height(l.x, l.z), foot = footY(land, l, 0.5) - y;
  const k = new Kit('pv-fountain' + lod);
  const S = lod === 0 ? 24 : 12;
  k.add(lathe([[13.2, foot], [13.25, 0.45], [13.05, 0.9], [12.55, 0.9], [12.4, 0.6]], S), 'trav', '#efe6d2');
  k.add(orient(fan(Array.from({ length: S }, (_, i) => { const t = (i / S) * Math.PI * 2; return V(12.45 * Math.cos(t), 0.6, 12.45 * Math.sin(t)); })), UP), 'water');
  if (lod === 0) {
    for (let i = 0; i < 7; i++) {
      const t = (i / 7) * Math.PI * 2 + 0.3, r = i % 2 ? 2.6 : 1.8, s = 1.5 + (0.35 * ((i * 37) % 5)) / 4;
      k.add(sphere(s, 6, 3, r * Math.cos(t), 0.6, r * Math.sin(t)), 'trav', '#cdbf9f');
    }
    k.add(lathe([[0.75, 1.6], [0.5, 2.2], [0.75, 2.8], [0.4, 3.3], [0.9, 3.6]], 8), 'marble');
    k.add(lathe([[0.9, 3.5], [2.6, 3.9], [3.1, 4.2], [3.0, 4.45]], 12), 'marble');
    k.add(cyl(3.05, 2.9, 2.45, 12, 0, 1.75, 0, true), 'water', '#cfe1dc');
    k.add(cone(0.22, 1.9, 6, 0, 4.2, 0), 'water', '#e8f1ee');
    k.fine((f) => {
      // four small dolphins on the basin's floor near the rim, spouting inward
      for (let i = 0; i < 4; i++) {
        const t = (i / 4) * Math.PI * 2 + Math.PI / 4, r = 9.6;
        const d = new Kit();
        d.add(sbox(0.9, 0.9, 2.2).rotateX(-0.5), 'trav', '#e2d6bd');
        d.add(sbox(0.5, 0.5, 1.1).rotateX(0.9).translate(0, 0.6, 1.2), 'trav', '#e2d6bd');
        d.place(r * Math.cos(t), 0.6, r * Math.sin(t), Math.atan2(-Math.cos(t), -Math.sin(t)));
        f.take(d);
      }
    });
  } else {
    k.add(cone(3.2, 2.2, 6, 0, 0.5, 0), 'trav', '#cdbf9f');
    k.add(cyl(3.0, 0.7, 2.2, 8, 0, 2.3, 0, false), 'marble');
    k.add(cone(0.4, 1.8, 4, 0, 4.5, 0), 'water', '#e8f1ee');
  }
  glowBy(k, (_lo, cell) => (cell === 'water' ? 0.25 : 0.6));
  k.place(l.x, y, l.z, 0);
  return k;
}

// =====================================================================================
// Palazzo Venezia and its generic twin on the piazza's east side (LANDMARKS 4.1): plain
// fortress-palaces in tan stucco, three storeys, a machicolation band, merlons and a corner tower.
// The balcony is plain; no lion, no name, no arms.
// =====================================================================================
interface Fortress { kind: string; tower: { x0: number; x1: number; z0: number; z1: number; h: number }; h: number; portal: 1 | -1 }
const PV: Fortress = { kind: 'rome-lm-palazzo-venezia', h: 24.4, tower: { x0: 18, x1: 32, z0: 58, z1: 72, h: 38.4 }, portal: 1 };
const EAST: Fortress = { kind: 'rome-lm-east-palazzo', h: 22.4, tower: { x0: -28, x1: -18, z0: 30, z1: 40, h: 30.4 }, portal: -1 };

function fortress(spec: Fortress, lod: Lod, land: Land): Kit {
  const l = at(spec.kind);
  const f = l.footprint;
  if (f.shape !== 'rect') throw new Error('g1: a fortress needs a rect footprint');
  const hx = f.w / 2, hz = f.d / 2, y = land.height(l.x, l.z), foot = footY(land, l) - y;
  const k = new Kit(spec.kind + lod);
  const tan = '#C8A27A', win = '#e6cfae', trav = '#e8dcc4', roof = '#a89a86', H = spec.h, T = spec.tower;
  if (lod === 2) {
    rectWalls(k, -hx, hx, -hz, hz, foot, H, 'stucco', tan);
    k.add(hquad(-hx, hx, -hz, hz, H), 'stucco', roof);
    rectWalls(k, T.x0, T.x1, T.z0, T.z1, H, T.h, 'stucco', tan);
    k.add(hquad(T.x0, T.x1, T.z0, T.z1, T.h), 'stucco', roof);
  } else if (lod === 1) {
    rectWalls(k, -hx, hx, -hz, hz, foot, 5.5, 'stucco', tan, 0, 4);
    rectBays(k, -hx, hx, -hz, hz, 5.5, 19, 4.2, 'window', win);
    rectWalls(k, -hx, hx, -hz, hz, 19, H + 1.6, 'stucco', tan, 0, 4);
    k.add(hquad(-hx, hx, -hz, hz, H), 'stucco', roof);
    rectWalls(k, T.x0, T.x1, T.z0, T.z1, H + 1.6, T.h + 1.6, 'stucco', tan, 0, 4);
    k.add(hquad(T.x0, T.x1, T.z0, T.z1, T.h + 1.6), 'stucco', roof);
  } else {
    // ground storey, piano nobile (tall windows), a band, the mezzanine of square ones, the top
    rectWalls(k, -hx, hx, -hz, hz, foot, 5.5, 'stucco', tan, 0, 4);
    rectBays(k, -hx, hx, -hz, hz, 5.5, 12.5, 4.4, 'window', win);
    rectWalls(k, -hx, hx, -hz, hz, 12.5, 15.5, 'stucco', tan, 0, 4);
    rectBays(k, -hx, hx, -hz, hz, 15.5, 19.3, 4.4, 'window', win);
    rectWalls(k, -hx, hx, -hz, hz, 19.3, H - 1.4, 'stucco', tan, 0, 4);
    // the machicolation band (standing out 0.6 m), the wall-walk and the merlons
    k.add(boxFaces(2 * hx + 1.2, 1.4, 2 * hz + 1.2, '+x-x-y+z-z', 0, H - 1.4, 0), 'trav', '#d9c6a6');
    k.add(hquad(-hx - 0.6, hx + 0.6, -hz - 0.6, hz + 0.6, H), 'stucco', roof);
    k.add(merlons(rectLoop(-hx - 0.6, hx + 0.6, -hz - 0.6, hz + 0.6), H), 'stucco', tan);
    k.fine((q) => { for (const yy of [5.5, 12.5]) q.add(boxFaces(2 * hx + 0.5, 0.4, 2 * hz + 0.5, '+x-x+y-y+z-z', 0, yy - 0.2, 0), 'trav', trav); });
    // the arched portal on the piazza side and a plain balcony over it
    const door = archOutline(4.4, 0, 4.4, 6);
    const portal = new Kit();
    portal.add(face([[-3.6, 0], [3.6, 0], [3.6, 7.6], [-3.6, 7.6]], [door.slice().reverse()]), 'trav', trav);
    portal.add(face(door).translate(0, 0, -0.05), 'white', '#2b2520');
    portal.add(boxFaces(6, 0.4, 1.6, '+x-x+y-y+z', 0, 8.2, 0.8), 'trav', trav);
    portal.place(spec.portal * (hx + 0.05), 0, 0, (spec.portal * Math.PI) / 2);
    k.take(portal);
    // the tower: shaft, a row of windows, machicolations and merlons
    rectWalls(k, T.x0, T.x1, T.z0, T.z1, H, T.h - 6, 'stucco', tan, 0, 4);
    rectBays(k, T.x0, T.x1, T.z0, T.z1, T.h - 6, T.h - 1.4, 4.6, 'window', win);
    k.add(boxFaces(T.x1 - T.x0 + 1.2, 1.4, T.z1 - T.z0 + 1.2, '+x-x-y+z-z', (T.x0 + T.x1) / 2, T.h - 1.4, (T.z0 + T.z1) / 2), 'trav', '#d9c6a6');
    k.add(hquad(T.x0 - 0.6, T.x1 + 0.6, T.z0 - 0.6, T.z1 + 0.6, T.h), 'stucco', roof);
    k.add(merlons(rectLoop(T.x0 - 0.6, T.x1 + 0.6, T.z0 - 0.6, T.z1 + 0.6), T.h), 'stucco', tan);
  }
  k.place(l.x, y, l.z, 0);
  return k;
}

// =====================================================================================
// Trajan's Column (LANDMARKS 3.5; ported from lm/rome.ts trajanColumn()) at its base y 9.5 in the
// forum basin: pedestal, torus base, the shaft painted with the spiral frieze, the Tuscan capital
// and a generic bronze figure: 38 m in all.
// =====================================================================================
function trajanColumn(lod: Lod): Kit {
  const l = at('rome-lm-trajan-column');
  const k = new Kit('column' + lod);
  if (lod === 2) {
    k.add(tubeBox(5.6, 5.4, 5.6), 'frieze', '#ece4d4');
    k.add(cyl(1.7, 1.9, 29, 4, 0, 5.4, 0, true, Math.PI / 4), 'frieze', '#ece4d4');
  } else {
    const seg = lod === 0 ? 16 : 6;
    blk(k, -2.8, 2.8, -2.8, 2.8, -0.5, 5.4, 'frieze', '#ece4d4', '+x-x+y+z-z');
    k.add(boxFaces(6.2, 0.5, 6.2, '+x-x+y-y+z-z', 0, 5.4, 0), 'trav', '#f0e8d8');
    if (lod === 0) k.add(lathe([[2.35, 5.9], [2.4, 6.3], [2.1, 6.8], [1.9, 7.0]], seg), 'marble', '#efe8da');
    k.add(lathe([[1.9, lod === 0 ? 7.0 : 5.9], [1.86, 15], [1.8, 24], [1.68, 33.2]], seg), 'frieze', '#ece4d4');
    k.add(lathe([[1.68, 33.2], [1.95, 33.8], [2.1, 34.3]], seg), 'marble', '#efe8da');
    k.add(boxFaces(4.3, 0.6, 4.3, '+x-x+y-y+z-z', 0, 34.3, 0), 'marble', '#efe8da');
    k.add(cyl(0.9, 1.0, 0.9, Math.max(4, seg / 2), 0, 34.9, 0, false), 'marble', '#efe8da');
    if (lod === 0) k.fine((f) => figure(f, 0, 35.8, 0, 3.6, 'bronze', '#ffffff', 6));
    else k.add(cone(0.5, 3.6, 4, 0, 35.8, 0), 'bronze');
  }
  glowBy(k, () => 0.5);
  k.place(l.x, l.y ?? 9.5, l.z, 0);
  return k;
}

// The Basilica Ulpia's columns: two rows of grey granite columns along Trajan's forum basin, east of
// the column and clear of the second dome (12 standing, 8 stumps), on two strips of its paving.
const BASIN = { x: 175, z: 35, rot: 0.67 }; // the basin's layout angle: local x = (cos rot, sin rot)
const ROWS = [-10, -21];
function ulpiaSpots(): { x: number; z: number; standing: boolean }[] {
  const c = Math.cos(BASIN.rot), s = Math.sin(BASIN.rot), out: { x: number; z: number; standing: boolean }[] = [];
  const stand = [1, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 0, 1, 1, 0, 1, 0, 1, 0, 1];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 10; i++) {
    const lx = -26 + i * 7.6, lz = ROWS[row];
    out.push({ x: BASIN.x + lx * c - lz * s, z: BASIN.z + lx * s + lz * c, standing: stand[row * 10 + i] === 1 });
  }
  return out;
}
function ulpia(lod: Lod, land: Land): Kit | null {
  if (lod === 2) return null;
  const k = new Kit('ulpia' + lod), G = '#77787A';
  for (const [i, p] of ulpiaSpots().entries()) {
    const y = land.height(p.x, p.z);
    if (lod === 0) {
      if (p.standing) column(k, 9.5, 1.1, 7, p.x, y, p.z, 'marble', G, 'ionic');
      else {
        k.add(cyl(0.75, 0.8, 0.5, 7, p.x, y, p.z, true), 'marble', '#d9d2c4');
        k.add(cyl(0.5, 0.55, 1.6 + (i % 3) * 0.6, 7, p.x, y + 0.5, p.z, false), 'marble', G);
      }
    } else if (p.standing) k.add(tubeBox(1.0, 9.5, 1.0, p.x, y, p.z), 'marble', G);
  }
  if (lod === 0) k.fine((f) => {
    const c = Math.cos(BASIN.rot), s = Math.sin(BASIN.rot);
    for (const lz of ROWS) {
      const x = BASIN.x + 8.2 * c - lz * s, z = BASIN.z + 8.2 * s + lz * c;
      f.add(boxFaces(74, 0.25, 4.2, '+x-x+y+z-z', 0, 0, 0).rotateY(-BASIN.rot).translate(x, land.height(x, z) - 0.05, z), 'marble', '#cfc7b6');
    }
  });
  glowBy(k, () => 0.3);
  return k;
}

// =====================================================================================
// Trajan's Markets (LANDMARKS 4.1): one stepped brick hemicycle wrapping the forum's exedra. The
// concave facade faces the basin (local +z): a ground storey of shop doors, a first floor of arched
// windows under alternating pediments, a terrace storey set back; stepped brick halls behind and
// lower wings. Its front stands on the basin floor, its back on the street (the Torre is Tier 1b).
// =====================================================================================
function markets(lod: Lod, land: Land): Kit {
  const l = at('rome-lm-trajan-markets');
  const f = l.footprint;
  const a = f.shape === 'rect' ? f.a : 0;
  const yb = footY(land, l, 0) + 0.05, foot = -0.6;
  const k = new Kit('markets' + lod);
  const B = '#ffffff', roof = '#a0603e', trav = '#e8dcc4', cz = 44, r = 40, ph = Math.acos(24 / 40); // the arc meets z 20 at x +-32
  const n = lod === 0 ? 22 : lod === 1 ? 8 : 4;
  const arc = (rr: number) => arcPts(0, cz, rr, -ph, ph, n);
  if (lod === 2) {
    k.add(strip(arc(r), foot, 17, 2, 2), 'brick', B);
    k.add(hband(arc(r), arc(r + 10), 17), 'brick', '#9a6a52');
    rectWalls(k, -55, 55, -20, -4, foot, 26, 'brick', B);
    k.add(hquad(-55, 55, -20, -4, 26), 'tiles', roof);
  } else {
    // the hemicycle: ground storey, first floor, the terrace storey set back 4 m
    k.add(bayStrip(arc(r), foot, 7, lod === 0 ? 11 : 4), 'arcadeBrick', '#e9d3bd');
    k.add(bayStrip(arc(r), 7, 13, lod === 0 ? 22 : 8), 'arcadeBrick', B);
    k.add(hband(arc(r), arc(r + 4), 13), 'brick', '#a8735a');
    k.add(strip(arc(r + 4), 13, 17.5, 2, 2), 'brick', B);
    k.add(hband(arc(r + 4), arc(r + 11), 17.5), 'tiles', roof);
    if (lod === 0) {
      // the travertine string course, and over each first-floor window a pediment (triangular and
      // segmental by turns) 0.25 m proud of the brick
      k.add(hband(arc(r - 0.4), arc(r), 7.2), 'trav', trav);
      k.add(strip(arc(r - 0.4), 6.9, 7.2, 2, 2), 'trav', trav);
      k.fine((q) => {
        for (let i = 0; i < 22; i++) {
          const p = -ph + (2 * ph * (i + 0.5)) / 22;
          const ex = Math.sin(p), ez = -Math.cos(p); // outward from the circle's centre
          const cx = (r - 0.25) * ex, czz = cz + (r - 0.25) * ez, tx = Math.cos(p), tz = Math.sin(p);
          const w = 1.9, y0 = 12.0;
          const pts = i % 2 === 0
            ? [V(cx - tx * w, y0, czz - tz * w), V(cx + tx * w, y0, czz + tz * w), V(cx, y0 + 0.9, czz)]
            : [V(cx - tx * w, y0, czz - tz * w), V(cx + tx * w, y0, czz + tz * w), V(cx + tx * w * 0.6, y0 + 0.55, czz + tz * w * 0.6), V(cx, y0 + 0.7, czz), V(cx - tx * w * 0.6, y0 + 0.55, czz - tz * w * 0.6)];
          q.add(orient(fan(pts), [-ex, 0, -ez]), 'trav', trav);
        }
      });
    }
    // the stepped halls behind, rising up the slope, and the two lower wings by the facade
    const halls: [number, number, number, number, number, string][] = [
      [-55, -18, -20, 2, 21, 'brick'], [18, 55, -20, 2, 24, 'brick'], [-18, 18, -20, -6, 28, 'brick'],
      [-55, -32, 4, 20, 12, 'arcadeBrick'], [32, 55, 4, 20, 10, 'arcadeBrick'],
    ];
    for (const [x0, x1, z0, z1, h, cell] of halls) {
      if (cell === 'arcadeBrick') rectBays(k, x0, x1, z0, z1, foot, h, 7, cell, B);
      else rectWalls(k, x0, x1, z0, z1, foot, h, cell, B);
      k.add(hquad(x0, x1, z0, z1, h), 'tiles', roof);
    }
    if (lod === 0) k.fine((q) => {
      // the great hall's pitched roof and travertine cornices on the halls
      q.add(orient(fan([V(-18, 28, -20), V(18, 28, -20), V(18, 30.5, -13), V(-18, 30.5, -13)]), [0, 1, -1]), 'tiles', roof);
      q.add(orient(fan([V(-18, 28, -6), V(18, 28, -6), V(18, 30.5, -13), V(-18, 30.5, -13)]), [0, 1, 1]), 'tiles', roof);
      for (const [x0, x1, z0, z1, h] of halls) q.add(boxFaces(x1 - x0 + 0.6, 0.5, z1 - z0 + 0.6, '+x-x-y+z-z', (x0 + x1) / 2, h - 0.5, (z0 + z1) / 2), 'trav', trav);
    });
  }
  glowBy(k, () => 0.3);
  k.place(l.x, yb, l.z, -a);
  return k;
}

// =====================================================================================
// The twin domes flanking the column (LANDMARKS 3.5): a square base 20 x 20 x 16 m, an octagonal
// drum 14 m across to 26 m, a ribbed lead dome to 36 m and a lantern to 42 m (Loreto's with its
// little open cage). The base stands on the ground at its centre; its walls reach the lowest ground
// under it (the basin's rim).
// =====================================================================================
function dome(kind: string, lod: Lod, land: Land, cage: boolean): Kit {
  const l = at(kind);
  const y = land.height(l.x, l.z), foot = footY(land, l) - y;
  const k = new Kit(kind + lod);
  const st = '#e6d6b6', lead = '#8c949a', trav = '#e8dcc4';
  rectWalls(k, -10, 10, -10, 10, foot, 16, 'stucco', st, 0, 4);
  if (lod === 2) {
    k.add(lathe([[7.2, 16], [7, 26], [5.5, 31], [0.1, 37]], 6, 0, 0, 0, Math.PI / 6), 'tiles', lead);
  } else {
    k.add(hquad(-10, 10, -10, 10, 16), 'tiles', '#a0603e');
    k.add(cyl(7, 7, 10, 8, 0, 16, 0, true, Math.PI / 8), 'stucco', st);
    k.add(lathe([[7.3, 26], [6.9, 28.5], [6.0, 31.5], [4.4, 34], [2.2, 35.8], [1.6, 36]], lod === 0 ? 16 : 8, 0, 0, 0, Math.PI / 8), 'tiles', lead);
    if (lod === 0) {
      // the cornices, the door under a pediment on the front (-z), the drum's windows, ribs, lantern
      k.add(boxFaces(21.2, 1.2, 21.2, '+x-x-y+y+z-z', 0, 15, 0), 'trav', trav);
      k.add(cyl(7.6, 7.6, 0.9, 8, 0, 25.5, 0, false, Math.PI / 8), 'trav', trav);
      k.add(face([[-2.2, 0], [2.2, 0], [2.2, 6], [-2.2, 6]]).rotateY(Math.PI).translate(0, 0, -10.05), 'white', '#2b2520');
      k.add(orient(fan([V(-3.4, 6.6, -10.1), V(3.4, 6.6, -10.1), V(0, 8.6, -10.1)]), NORTH), 'trav', trav);
      const ap = 7.0 * Math.cos(Math.PI / 8) + 0.06;
      for (let i = 0; i < 8; i++) {
        const t = (i / 8) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
        k.add(face([[-1, 0], [1, 0], [1, 4], [-1, 4]]).rotateY(Math.atan2(c, s)).translate(ap * c, 19.5, ap * s), 'white', '#3a332c', 0.2);
      }
      k.fine((q) => {
        for (let i = 0; i < 8; i++) {
          const t = (i / 8) * Math.PI * 2 + Math.PI / 8;
          q.add(lathe([[7.35, 26.2], [6.95, 28.6], [6.05, 31.6], [4.45, 34.1], [2.25, 35.9]], 2, 0, 0, 0, t - 0.035, 0.07), 'tiles', '#6f777d');
        }
      });
      k.add(cyl(1.6, 1.6, 3.2, 8, 0, 36, 0, true), 'stucco', st);
      if (cage) {
        k.fine((q) => { for (let i = 0; i < 4; i++) { const t = (i / 4) * Math.PI * 2 + Math.PI / 4; q.add(tubeBox(0.25, 1.8, 0.25, 1.9 * Math.cos(t), 39.2, 1.9 * Math.sin(t)), 'iron'); } });
        k.add(cyl(1.5, 1.5, 1.8, 8, 0, 39.2, 0, false), 'white', '#3a332c');
      }
      k.add(cone(1.9, 2.0, 8, 0, cage ? 41 : 39.2, 0), 'tiles', lead);
      k.add(sphere(0.35, 6, 4, 0, cage ? 43.2 : 41.4, 0), 'gilt');
    } else {
      k.add(cone(1.6, 5, 4, 0, 36, 0), 'tiles', lead);
    }
  }
  glowBy(k, (_lo, _c, g) => Math.max(g, 0.35));
  k.place(l.x, y, l.z, 0);
  return k;
}

// =====================================================================================
// The Campidoglio (LANDMARKS 4.1, CITY.md 6.1: moved to (-10, 245)): the Tabularium's ancient tuff
// arcade (11 bays of 6 m) high on its blind substructure, facing south over the falling ground; the
// Palazzo Senatorio's travertine-banded block above it; its bell tower 14 x 14 m with a lantern,
// 52 m over the hilltop.
// =====================================================================================
function campidoglio(lod: Lod, land: Land): Kit {
  const l = at('rome-lm-campidoglio');
  const y = land.height(l.x, l.z), foot = footY(land, l) - y;
  const k = new Kit('campidoglio' + lod);
  const tuff = '#ffffff', trav = '#e8dcc4', sen = '#e9dcc0', flat = '#cfc3aa', lead = '#8c949a';
  const X = 40, Z = 14, top = 8; // the substructure: x +-40, z +-14, to 8 m over the hilltop
  if (lod === 2) {
    rectWalls(k, -X, X, -Z, Z, foot, top, 'tuff', tuff);
    rectWalls(k, -30, 30, -Z, 4, top, 27, 'trav', sen);
    k.add(hquad(-30, 30, -Z, 4, 27), 'trav', flat);
    rectWalls(k, -7, 7, -10, 4, 27, 52, 'trav', sen);
  } else {
    // the substructure's blind walls (east, north, west) and the south wall under the arcade
    k.add(strip([[X, Z], [X, -Z], [-X, -Z], [-X, Z]], foot, top, 2, 2), 'tuff', tuff);
    k.add(strip([[-X, Z], [X, Z]], foot, 1, 2, 2), 'tuff', tuff);
    if (lod === 0) {
      // the arcade: one face with 11 arched openings, their reveals (walked backwards so they face
      // the opening), a dark gallery behind, engaged half columns and the entablature
      const holes: [number, number][][] = [];
      const ar = new Kit();
      for (let i = 0; i < 11; i++) {
        const cx = -30 + i * 6;
        const h = archOutline(4.2, 1.0, 4.6, 6).map(([x, yy]) => [x + cx, yy] as [number, number]);
        holes.push(h.slice().reverse());
        ar.add(reveal([...h, h[0]].reverse(), 0, -1.8), 'tuff', '#bfa88a', 0.3);
      }
      ar.add(face([[-X, 0], [X, 0], [X, 7], [-X, 7]], holes), 'tuff', tuff);
      ar.add(orient(quad(V(-34, 1, -3.4), V(34, 1, -3.4), V(34, 7, -3.4), V(-34, 7, -3.4)), [0, 0, 1]), 'white', '#2e2924', 0.5);
      ar.add(hquad(-34, 34, -3.4, -1.8, 1), 'white', '#4a4038');
      ar.fine((q) => { for (let i = 0; i <= 11; i++) halfColumn(q, 6.2, 0.8, -33 + i * 6, 0.2, 'tuff', '#d6c3a5', 0.6); });
      ar.add(boxFaces(2 * X + 0.6, 1.0, 0.8, '+x-x+y-y+z', 0, 7, 0.4), 'trav', trav);
      ar.place(0, 1, Z, 0);
      k.take(ar);
    } else {
      k.add(bayStrip([[-X, Z], [X, Z]], 1, top, 13), 'arcade', '#d8c4a4');
    }
    k.add(hquad(-X, X, -Z, Z, top), 'trav', flat);
    // the Palazzo Senatorio: rusticated base, two storeys of windows, a plain attic
    rectWalls(k, -30, 30, -Z, 4, top, 12, 'rustic', trav, 0, 2.4);
    rectBays(k, -30, 30, -Z, 4, 12, 23, lod === 0 ? 3.8 : 7.6, 'window', '#efe4cc');
    rectWalls(k, -30, 30, -Z, 4, 23, 27, 'trav', sen);
    k.add(hquad(-30, 30, -Z, 4, 27), 'trav', flat);
    if (lod === 0) k.add(boxFaces(61.2, 0.9, 19.2, '+x-x-y+z-z', 0, 22.6, -5), 'trav', trav);
    // the bell tower: shaft, belfry (its openings lit at night), cornices, a small lantern
    rectWalls(k, -7, 7, -10, 4, 27, 43, 'trav', sen);
    k.add(bayStrip(rectLoop(-7, 7, -10, 4), 43, 48.5, 4), 'arcade', '#efe4cc', 0.4);
    k.add(hquad(-7.5, 7.5, -10.5, 4.5, 48.5), 'trav', flat);
    if (lod === 0) {
      k.add(boxFaces(15.2, 0.8, 15.2, '+x-x-y+z-z', 0, 42.6, -3), 'trav', trav);
      k.add(boxFaces(15.4, 0.9, 15.4, '+x-x-y+z-z', 0, 48.5, -3), 'trav', trav);
      k.add(cyl(2.6, 2.6, 2.0, 8, 0, 49.4, -3, true), 'trav', sen);
      k.add(lathe([[2.9, 51.4], [2.2, 52.0], [0.8, 52.6], [0.1, 53.2]], 8, 0, 0, -3), 'tiles', lead);
    } else {
      k.add(cone(2.8, 3.5, 4, 0, 48.5, -3), 'tiles', lead);
    }
  }
  glowBy(k, (_lo, _c, g) => Math.max(g, 0.3));
  k.place(l.x, y, l.z, 0);
  return k;
}

// ---------- the parts ----------

/** every G1 kit of this package at a level, by part name (world space; for parts() and checks) */
export const KITS: Record<string, (lod: Lod, land: Land) => Kit | null> = {
  'g1-vittoriano': (lod) => vittorianoKit(lod),
  'g1-pv-fountain': (lod, land) => fountain(lod, land),
  'g1-palazzo-venezia': (lod, land) => fortress(PV, lod, land),
  'g1-east-palazzo': (lod, land) => fortress(EAST, lod, land),
  'g1-trajan-column': (lod) => trajanColumn(lod),
  'g1-ulpia-columns': (lod, land) => ulpia(lod, land),
  'g1-trajan-markets': (lod, land) => markets(lod, land),
  'g1-dome-loreto': (lod, land) => dome('rome-lm-dome-loreto', lod, land, true),
  'g1-dome-nome-maria': (lod, land) => dome('rome-lm-dome-nome-maria', lod, land, false),
  'g1-campidoglio': (lod, land) => campidoglio(lod, land),
};

export function parts(): GroupPart[] {
  return Object.entries(KITS).map(([name, kit]): GroupPart => ({
    group: 'g1',
    name,
    build(lod, ctx) {
      const k = kit(lod, ctx.land);
      return k ? kitGeometry(k, { fine: keepFine(lod, ctx) }) : null;
    },
  }));
}
