// Bridge dress (CITY.md §9.2, LANDMARKS §8): the engine draws the road decks; this draws what is
// under and beside them for every dressed span (the stone arches, the Ponte Grande with its shops
// and porticoes, the timber Ponte di Legno, the causeway's brick arcade), the footbridges over the
// rii, the Ponte del Silenzio and the rail viaduct. A TV band over every arch.

import * as THREE from 'three';
import type { Track } from '../../../../world/track';
import type { BandLike } from '../../../../game/tvCams';
import type { BuildCtx } from '../contract';
import { Kit, archBay, gable, outline, sbox, toGeometry, walls } from '../core/kit';
import {
  FOOT_RAMP, PORTICO_LEN, SHOP_BAY, SHOP_H, PORTICO_H, SILENZIO, VIADUCT_HALF, VIADUCT_Y, archY, pgShops,
  type Footbridge, type SpanDress, type Waterfront,
} from '../../waterfrontLayout';
import { QUAY_Y } from '../../places';
import { Painter, type P3 } from './paint';

const FOOT = -3.6;

/** A point on the road `u` metres from sample ic (interpolated), `lat` to the right. */
function roadAt(track: Track, ic: number, u: number, lat: number) {
  const f = ic + u / track.ds;
  const i0 = Math.max(0, Math.min(track.n - 1, Math.floor(f))), i1 = Math.min(track.n - 1, i0 + 1), t = f - Math.floor(f);
  const a = track.pointAt(i0, lat), b = track.pointAt(i1, lat);
  const rx = track.rx[i0], rz = track.rz[i0];
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, z: a.z + (b.z - a.z) * t, rx, rz, tx: track.tx[i0], tz: track.tz[i0] };
}

/** The stations along a span: every metre over the water, both springings exact, 3 m beyond. */
function spanStations(s: SpanDress, track: Track): number[] {
  const lo = Math.max(s.uA - 3, (s.i0 - s.ic) * track.ds), hi = Math.min(s.uB + 3, (s.i1 - s.ic) * track.ds);
  const us = new Set<number>([lo, hi, s.uA, s.uB]);
  for (let u = Math.ceil(lo); u < hi; u += 1) us.add(u);
  return [...us].filter((u) => u >= lo && u <= hi).sort((a, b) => a - b);
}

/** The arch shell of a road bridge: spandrel faces each side from the road's edge down to the
 *  intrados (to the foot beside the water), an Istrian voussoir band round the arch, a coping
 *  string course, the soffit and the abutments' inner faces. `faceCell` brick or timber. */
function archShell(P: Painter, track: Track, s: SpanDress, opts: { faceCell: string; ring: string | null; soffit: string; topStrip?: boolean; deckDrop?: number }) {
  const us = spanStations(s, track);
  const bot = (u: number) => archY(s, u) ?? FOOT;
  for (const side of [-1, 1]) {
    const lat = side * s.half;
    for (let k = 0; k + 1 < us.length; k++) {
      const u0 = us[k], u1 = us[k + 1];
      // a springing: the bottom steps from the foot to the arch at the same u
      const b0 = u0 === s.uA ? archY(s, u0 + 1e-3) ?? FOOT : bot(u0), b1 = u1 === s.uB ? archY(s, u1 - 1e-3) ?? FOOT : bot(u1);
      const p0 = roadAt(track, s.ic, u0, lat), p1 = roadAt(track, s.ic, u1, lat);
      const want: P3 = [p0.rx * side, 0, p0.rz * side];
      const t0 = p0.y + 0.03, t1 = p1.y + 0.03;
      P.quad(opts.faceCell, [p0.x, t0, p0.z], [p1.x, t1, p1.z], [p1.x, b1, p1.z], [p0.x, b0, p0.z], [u0, t0], [u1, t1], [u1, b1], [u0, b0], want);
      // the coping string course, standing a hand proud of the face
      const o = 0.1 * side;
      const c0 = roadAt(track, s.ic, u0, lat + o), c1 = roadAt(track, s.ic, u1, lat + o);
      P.quad('SW_ISTRIAN', [c0.x, t0 + 0.04, c0.z], [c1.x, t1 + 0.04, c1.z], [c1.x, t1 - 0.36, c1.z], [c0.x, t0 - 0.36, c0.z], [u0, 0], [u1, 0], [u1, 0.4], [u0, 0.4], want);
      P.quad('SW_ISTRIAN', [p0.x, t0 + 0.04, p0.z], [p1.x, t1 + 0.04, p1.z], [c1.x, t1 + 0.04, c1.z], [c0.x, t0 + 0.04, c0.z], [u0, 0], [u1, 0], [u1, 0.1], [u0, 0.1], [0, 1, 0]);
      const y0 = archY(s, u0 + 1e-3), y1 = archY(s, u1 - 1e-3);
      if (y0 !== null && y1 !== null) {
        if (opts.ring) {
          // Istrian voussoirs round the arch
          const r0 = roadAt(track, s.ic, u0, lat + 0.05 * side), r1 = roadAt(track, s.ic, u1, lat + 0.05 * side);
          const h0 = Math.min(0.6, t0 - y0 - 0.1), h1 = Math.min(0.6, t1 - y1 - 0.1);
          if (h0 > 0.05 && h1 > 0.05) P.quad(opts.ring, [r0.x, y0, r0.z], [r1.x, y1, r1.z], [r1.x, y1 + h1, r1.z], [r0.x, y0 + h0, r0.z], [u0, 0], [u1, 0], [u1, h1], [u0, h0], want);
        }
        if (side === 1) {
          // the soffit, facing the water
          const a0 = roadAt(track, s.ic, u0, -s.half), a1 = roadAt(track, s.ic, u1, -s.half);
          P.quad(opts.soffit, [a0.x, y0, a0.z], [a1.x, y1, a1.z], [p1.x, y1, p1.z], [p0.x, y0, p0.z], [u0, 0], [u1, 0], [u1, 2 * s.half], [u0, 2 * s.half], [0, -1, 0]);
        }
      }
      // the walkway over the shell outside the corridor (the Ponte Grande's shops stand on it)
      if (opts.topStrip) {
        const edge = track.halfW[s.ic] + track.shoulder;
        const e0 = roadAt(track, s.ic, u0, side * edge), e1 = roadAt(track, s.ic, u1, side * edge);
        P.quad('SW_ISTRIAN', [e0.x, e0.y - 0.06, e0.z], [e1.x, e1.y - 0.06, e1.z], [p1.x, t1 - 0.02, p1.z], [p0.x, t0 - 0.02, p0.z], [u0, 0], [u1, 0], [u1, 5], [u0, 5], [0, 1, 0]);
      }
    }
  }
  // the abutments' faces towards the water
  for (const [u, dir] of [[s.uA, 1], [s.uB, -1]] as const) {
    const y = archY(s, u + dir * 1e-3) ?? s.spring;
    const a = roadAt(track, s.ic, u, -s.half), b = roadAt(track, s.ic, u, s.half);
    P.face(opts.faceCell, [a.x, FOOT, a.z], [b.x, FOOT, b.z], [b.x, y, b.z], [a.x, y, a.z], [a.tx * dir, 0, a.tz * dir]);
  }
}

/** White Istrian strips across the shoulders on every step line of a humped bridge. */
function stepLines(P: Painter, track: Track, s: SpanDress) {
  const end = Math.min(track.y[s.i0], track.y[s.i1]);
  if (track.y[s.ic] - end < 0.3) return;
  const hw = track.halfW[s.ic], sh = track.shoulder;
  for (let u = (s.i0 - s.ic) * track.ds + 0.6; u < (s.i1 - s.ic) * track.ds - 0.6; u += 1.1) {
    for (const side of [-1, 1]) {
      const a = roadAt(track, s.ic, u, side * (hw + 0.25)), b = roadAt(track, s.ic, u, side * (hw + sh - 0.25));
      const a2 = roadAt(track, s.ic, u + 0.16, side * (hw + 0.25)), b2 = roadAt(track, s.ic, u + 0.16, side * (hw + sh - 0.25));
      P.face('SW_ISTRIAN', [a.x, a.y + 0.06, a.z], [b.x, b.y + 0.06, b.z], [b2.x, b2.y + 0.06, b2.z], [a2.x, a2.y + 0.06, a2.z], [0, 1, 0]);
    }
  }
}

/** The Ponte di Legno: two timber ribs under the deck edges, posts and diagonals between rib and
 *  deck every 2 m, a deep timber fascia over the engine's deck edge, and a plank soffit. */
function timberBridge(P: Painter, track: Track, s: SpanDress) {
  const us = spanStations(s, track);
  const edge = track.halfW[s.ic] + track.shoulder;
  for (const side of [-1, 1]) {
    for (let k = 0; k + 1 < us.length; k++) {
      const u0 = us[k], u1 = us[k + 1];
      const p0 = roadAt(track, s.ic, u0, side * s.half), p1 = roadAt(track, s.ic, u1, side * s.half);
      const want: P3 = [p0.rx * side, 0, p0.rz * side];
      P.quad('T_TIMBER', [p0.x, p0.y + 0.06, p0.z], [p1.x, p1.y + 0.06, p1.z], [p1.x, p1.y - 1.36, p1.z], [p0.x, p0.y - 1.36, p0.z], [u0, 0], [u1, 0], [u1, 1.4], [u0, 1.4], want);
      // the rib: an arch of squared timber under the deck edge
      const y0 = archY(s, u0 + 1e-3), y1 = archY(s, u1 - 1e-3);
      if (y0 === null || y1 === null) continue;
      for (const [l, w] of [[edge - 0.2, 1], [edge - 0.8, -1]] as const) {
        const r0 = roadAt(track, s.ic, u0, side * l), r1 = roadAt(track, s.ic, u1, side * l);
        P.quad('SW_TIMBER', [r0.x, y0 - 0.6, r0.z], [r1.x, y1 - 0.6, r1.z], [r1.x, y1, r1.z], [r0.x, y0, r0.z], [u0, 0], [u1, 0], [u1, 0.6], [u0, 0.6], [r0.rx * side * w, 0, r0.rz * side * w]);
      }
      const i0 = roadAt(track, s.ic, u0, side * (edge - 0.2)), i1 = roadAt(track, s.ic, u1, side * (edge - 0.2));
      const j0 = roadAt(track, s.ic, u0, side * (edge - 0.8)), j1 = roadAt(track, s.ic, u1, side * (edge - 0.8));
      P.quad('SW_TIMBER', [i0.x, y0 - 0.6, i0.z], [i1.x, y1 - 0.6, i1.z], [j1.x, y1 - 0.6, j1.z], [j0.x, y0 - 0.6, j0.z], [0, 0], [1, 0], [1, 1], [0, 1], [0, -1, 0]);
    }
    // posts and diagonals between rib and deck every 2 m
    for (let u = Math.ceil(s.uA + 1); u < s.uB - 1; u += 2) {
      const y = archY(s, u);
      if (y === null) continue;
      const p = roadAt(track, s.ic, u, side * (edge - 0.5));
      const top = p.y - 1.36;
      if (top - y < 0.15) continue;
      const q = roadAt(track, s.ic, u + 2, side * (edge - 0.5));
      for (const w of [1, -1]) {
        const o = roadAt(track, s.ic, u, side * (edge - 0.5 + 0.12 * w));
        P.face('SW_TIMBER', [o.x - p.tx * 0.1, y, o.z - p.tz * 0.1], [o.x + p.tx * 0.1, y, o.z + p.tz * 0.1], [o.x + p.tx * 0.1, top, o.z + p.tz * 0.1], [o.x - p.tx * 0.1, top, o.z - p.tz * 0.1], [p.rx * side * w, 0, p.rz * side * w]);
        const y2 = archY(s, u + 2);
        if (y2 !== null && q.y - 1.36 - y2 > 0.15) {
          const o2 = roadAt(track, s.ic, u + 2, side * (edge - 0.5 + 0.12 * w));
          P.face('SW_TIMBER', [o.x, y, o.z], [o2.x, q.y - 1.36, o2.z], [o2.x, q.y - 1.56, o2.z], [o.x, y + 0.2, o.z], [p.rx * side * w, 0, p.rz * side * w]);
        }
      }
    }
  }
  // the plank soffit under the whole deck
  for (let k = 0; k + 1 < us.length; k++) {
    const u0 = us[k], u1 = us[k + 1];
    const a0 = roadAt(track, s.ic, u0, -s.half), a1 = roadAt(track, s.ic, u1, -s.half), b0 = roadAt(track, s.ic, u0, s.half), b1 = roadAt(track, s.ic, u1, s.half);
    P.quad('T_TIMBER', [a0.x, a0.y - 1.3, a0.z], [a1.x, a1.y - 1.3, a1.z], [b1.x, b1.y - 1.3, b1.z], [b0.x, b0.y - 1.3, b0.z], [u0, 0], [u1, 0], [u1, 2 * s.half], [u0, 2 * s.half], [0, -1, 0]);
  }
}

/** uv in metres from the larger two of a triangle's extents (for geometry built without uv). */
function fitBoxUv(g: THREE.BufferGeometry) {
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  const uv: number[] = [];
  for (let i = 0; i < p.count; i++) uv.push(p.getX(i) + p.getZ(i), p.getY(i));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

/** A Ponte Grande shop bay (3.4 m, its arched front to the road, a little tiled gable) or the
 *  crest's 9 m portico. Local frame: x along the road, z to the road's right, y from the floor. */
function shopKit(depth: number, portico: boolean, side: number): Kit {
  const k = new Kit(portico ? 'portico' : 'shop');
  if (portico) {
    // an Istrian gateway open along the bridge, a pediment over it
    k.add(archBay(depth, PORTICO_H - 1.6, PORTICO_LEN, 'round', depth - 1.6, PORTICO_H - 1.6 - (depth - 1.6) / 2 - 1.2, (depth - 1.6) / 2, 5).rotateY(Math.PI / 2), 'T_ISTRIAN');
    k.add(gable(depth + 0.4, 1.6, PORTICO_LEN + 0.3, 0, PORTICO_H - 1.6, 0, Math.PI / 2), 'SW_ISTRIAN');
    return k;
  }
  // the bay: an Istrian front with an arched opening to the floor, its reveal 0.8 m deep and dark,
  // and the shop set back behind it (shutters half up, a warm lit room above them)
  const f = side > 0 ? -1 : 1, front = (f * depth) / 2, hgt = SHOP_H - 0.9, w = (SHOP_BAY - 0.1) / 2;
  const REC = 0.8, sp = 2.3, sy = 1.7;
  const arch = archBay(2 * w, hgt, REC, 'round', sp, sy, sp / 2, 6);
  const ap = arch.getAttribute('position') as THREE.BufferAttribute;
  // the extrusion's inner (reveal) faces go dark; its front and back plates stay Istrian
  const plate: number[] = [], reveal: number[] = [];
  for (let t = 0; t < ap.count; t += 3) {
    const flat = Math.abs(ap.getZ(t) - ap.getZ(t + 1)) < 1e-4 && Math.abs(ap.getZ(t + 1) - ap.getZ(t + 2)) < 1e-4;
    const dst = flat ? plate : reveal;
    for (let v = t; v < t + 3; v++) dst.push(ap.getX(v), ap.getY(v), ap.getZ(v) + front - (f * REC) / 2);
  }
  for (const [pos, cell] of [[plate, 'SW_ISTRIAN'], [reveal, 'SW_DARK']] as const) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    k.add(fitBoxUv(g), cell);
  }
  const P = new Painter();
  const back = (-f * depth) / 2, shop = front - f * (REC + 0.05);
  for (const x of [-w, w]) P.face('SW_ISTRIAN', [x, 0, back], [x, 0, front], [x, hgt, front], [x, hgt, back], [Math.sign(x), 0, 0]);
  P.face('SW_ISTRIAN', [-w, 0, back], [w, 0, back], [w, hgt, back], [-w, hgt, back], [0, 0, -f]);
  P.face('T_TIMBER', [-sp / 2, 0, shop], [sp / 2, 0, shop], [sp / 2, 1.3, shop], [-sp / 2, 1.3, shop], [0, 0, f]);
  P.face('SW_WARM', [-sp / 2, 1.3, shop], [sp / 2, 1.3, shop], [sp / 2, sy + sp / 2, shop], [-sp / 2, sy + sp / 2, shop], [0, 0, f]);
  P.into(k);
  k.add(gable(depth + 0.3, 0.9, SHOP_BAY + 0.1, 0, SHOP_H - 0.9, 0, 0).rotateY(Math.PI / 2), 'T_ROOF');
  return k;
}

/** A causeway or viaduct arcade unit 8.2 m long: brick piers with Istrian caps, one segmental arch
 *  between them, through the whole width (2 x half). Deck top at local y 0; `deck` adds a deck and
 *  low parapets (the viaduct's). Local x along the road, z across. */
function arcadeUnit(half: number, spring: number, crown: number, deck: boolean, lod: 0 | 1): Kit {
  const k = new Kit('arcade');
  const L = 8.2, pier = 1.3, sp = L - 2 * pier, rise = crown - spring;
  const R = ((sp / 2) ** 2 + rise ** 2) / (2 * rise);
  const pts: [number, number][] = [[-L / 2, -6.5], [-L / 2 + pier, -6.5], [-L / 2 + pier, spring]];
  const segs = lod === 0 ? 6 : 3;
  for (let j = 1; j < segs; j++) {
    const x = -sp / 2 + (sp * j) / segs;
    pts.push([x, spring + Math.sqrt(Math.max(0, R * R - x * x)) - (R - rise)]);
  }
  pts.push([sp / 2, spring], [sp / 2, -6.5], [L / 2, -6.5], [L / 2, -0.02], [-L / 2, -0.02]);
  const g = outline(pts, 2 * half);
  // drop the top (under the road) and the bottom (under the bed); the faces stay brick, while the
  // barrel vault and the piers' inner sides go dark, so the openings read as recesses over the water
  // (lit brick there filled every opening with an orange half-disc seen from the road)
  const p = g.getAttribute('position') as THREE.BufferAttribute, uv = g.getAttribute('uv') as THREE.BufferAttribute;
  const face: number[] = [], faceUv: number[] = [], inner: number[] = [], innerUv: number[] = [];
  for (let t = 0; t < p.count; t += 3) {
    const ys = [p.getY(t), p.getY(t + 1), p.getY(t + 2)];
    if (ys.every((y) => y > -0.05) || ys.every((y) => y < -6.4)) continue;
    const zs = [p.getZ(t), p.getZ(t + 1), p.getZ(t + 2)];
    const side = Math.abs(zs[0] - zs[1]) < 1e-3 && Math.abs(zs[1] - zs[2]) < 1e-3;
    const xs = [p.getX(t), p.getX(t + 1), p.getX(t + 2)];
    const outerEnd = xs.every((x) => Math.abs(Math.abs(x) - L / 2) < 1e-3);
    const [P0, U0] = side || outerEnd ? [face, faceUv] : [inner, innerUv];
    for (let v = t; v < t + 3; v++) { P0.push(p.getX(v), p.getY(v), p.getZ(v)); U0.push(uv.getX(v), uv.getY(v)); }
  }
  for (const [pos, uvs, cell] of [[face, faceUv, 'T_BRICK'], [inner, innerUv, 'SW_DARK']] as const) {
    if (!pos.length) continue;
    const body = new THREE.BufferGeometry();
    body.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    body.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    k.add(body, cell);
  }
  // an Istrian ring round each opening, on both faces
  const ring: [number, number][] = pts.slice(2, pts.length - 4).map(([x, y]) => [x, y]);
  const R2 = new Painter();
  for (const sd of [-1, 1]) {
    const z = sd * (half + 0.04);
    for (let j = 0; j + 1 < ring.length; j++) {
      const [ax, ay] = ring[j], [bx, by] = ring[j + 1];
      const o = (x: number, y: number): [number, number] => {
        const cy = spring - (R - rise), d = Math.hypot(x, y - cy) || 1;
        return y <= spring + 1e-3 ? [x + Math.sign(x) * 0.45, y] : [x + (x / d) * 0.45, y + ((y - cy) / d) * 0.45];
      };
      const [cx, cy2] = o(bx, by), [dx, dy] = o(ax, ay);
      R2.quad('SW_ISTRIAN', [ax, ay, z], [bx, by, z], [cx, cy2, z], [dx, dy, z], [ax, ay], [bx, by], [cx, cy2], [dx, dy], [0, 0, sd]);
    }
  }
  R2.into(k);
  // the Istrian string course and the piers' caps: flat bands a hand proud of each face
  const P = new Painter();
  for (const s of [-1, 1]) {
    const z = s * (half + 0.05);
    P.face('SW_ISTRIAN', [-L / 2, -0.66, z], [L / 2, -0.66, z], [L / 2, -0.3, z], [-L / 2, -0.3, z], [0, 0, s]);
    if (lod === 0) for (const x of [-L / 2, L / 2 - pier]) P.face('SW_ISTRIAN', [x, spring - 0.22, z], [x + pier, spring - 0.22, z], [x + pier, spring, z], [x, spring, z], [0, 0, s]);
  }
  if (deck) {
    P.face('SW_PLASTER', [-L / 2, 0, -half], [L / 2, 0, -half], [L / 2, 0, half], [-L / 2, 0, half], [0, 1, 0], '#6d6862');
    for (const z of [-0.75, 0.75]) P.face('SW_IRON', [-L / 2, 0.04, z - 0.05], [L / 2, 0.04, z - 0.05], [L / 2, 0.04, z + 0.05], [-L / 2, 0.04, z + 0.05], [0, 1, 0]);
    for (const s of [-1, 1]) {
      const zo = s * half, zi = s * (half - 0.35);
      P.face('T_BRICK', [-L / 2, 0, zo], [L / 2, 0, zo], [L / 2, 0.9, zo], [-L / 2, 0.9, zo], [0, 0, s]);
      P.face('T_BRICK', [-L / 2, 0, zi], [L / 2, 0, zi], [L / 2, 0.9, zi], [-L / 2, 0.9, zi], [0, 0, -s]);
      P.face('SW_ISTRIAN', [-L / 2, 0.9, zo], [L / 2, 0.9, zo], [L / 2, 0.9, zi], [-L / 2, 0.9, zi], [0, 1, 0]);
    }
  }
  return P.into(k);
}

/** A footbridge over a rio (local x across the rio, z its width), its deck rising from the quay at
 *  QUAY_Y to the crest, faces down to the arch, low parapets with Istrian coping, white step lines. */
function footbridgeKit(f: Footbridge, lod: 0 | 1): Kit {
  const k = new Kit('footbridge'), P = new Painter();
  const H = f.span / 2 + FOOT_RAMP, half = f.width / 2, L = f.span / 2;
  const deck = (x: number) => QUAY_Y + 0.02 + (f.crest - QUAY_Y) * Math.cos((Math.PI * Math.min(H, Math.abs(x))) / (2 * H)) ** 2;
  const spring = 0.35, crown = f.crest - 0.5, rise = crown - spring;
  const R = (L * L + rise * rise) / (2 * rise);
  const arch = (x: number) => (Math.abs(x) >= L ? FOOT : spring + Math.sqrt(Math.max(0, R * R - x * x)) - (R - rise));
  const n = lod === 0 ? 12 : 6;
  const xs: number[] = [];
  for (let j = 0; j <= n; j++) xs.push(-H + (2 * H * j) / n);
  xs.push(-L, L);
  xs.sort((a, b) => a - b);
  const par = 0.95, pw = 0.28;
  for (let j = 0; j + 1 < xs.length; j++) {
    const x0 = xs[j], x1 = xs[j + 1];
    if (x1 - x0 < 1e-4) continue;
    const d0 = deck(x0), d1 = deck(x1);
    const b0 = Math.abs(x0) >= L - 1e-6 && x0 < 0 ? FOOT : arch(x0 + 1e-4), b1 = Math.abs(x1) >= L - 1e-6 && x1 > 0 ? FOOT : arch(x1 - 1e-4);
    for (const s of [-1, 1]) {
      const z = s * half, zi = s * (half - pw);
      P.quad('T_BRICK', [x0, d0 + par, z], [x1, d1 + par, z], [x1, b1, z], [x0, b0, z], [x0, d0 + par], [x1, d1 + par], [x1, b1], [x0, b0], [0, 0, s]);
      P.face('SW_ISTRIAN', [x0, d0 + par, z], [x1, d1 + par, z], [x1, d1 + par, zi], [x0, d0 + par, zi], [0, 1, 0]);
      P.quad('T_BRICK', [x0, d0, zi], [x1, d1, zi], [x1, d1 + par, zi], [x0, d0 + par, zi], [x0, d0], [x1, d1], [x1, d1 + par], [x0, d0 + par], [0, 0, -s]);
    }
    P.face('SW_PLASTER', [x0, d0, -half + pw], [x1, d1, -half + pw], [x1, d1, half - pw], [x0, d0, half - pw], [0, 1, 0], '#7a756e');
    if (Math.abs(x0) < L && Math.abs(x1) <= L + 1e-6) {
      const a0 = arch(x0 + 1e-4), a1 = arch(x1 - 1e-4);
      P.face('T_ISTRIAN', [x0, a0, -half], [x1, a1, -half], [x1, a1, half], [x0, a0, half], [0, -1, 0]);
    }
  }
  if (lod === 0) {
    for (let x = -H + 0.5; x < H - 0.3; x += 0.7) {
      const d = deck(x) + 0.03, d2 = deck(x + 0.12) + 0.03;
      P.face('SW_ISTRIAN', [x, d, -half + pw], [x + 0.12, d2, -half + pw], [x + 0.12, d2, half - pw], [x, d, half - pw], [0, 1, 0]);
    }
  }
  P.into(k);
  return k;
}

/** The Ponte del Silenzio: an enclosed Istrian box on an arch over the Rio di Palazzo, two grilled
 *  windows a side, a shallow pediment. Local x along its length. */
function silenzioKit(): Kit {
  const k = new Kit('silenzio');
  const { len, width, deck, h } = SILENZIO;
  k.add(archBay(len, deck, width, 'round', len - 2.4, deck - 4.0, 2.6, 6), 'T_ISTRIAN');
  const P = new Painter();
  for (const s of [-1, 1]) {
    const z = s * width / 2;
    P.quad('T_RUSTIC', [-len / 2, deck, z], [len / 2, deck, z], [len / 2, deck + h, z], [-len / 2, deck + h, z], [0, 0], [8, 0], [8, 3.8], [0, 3.8], [0, 0, s]);
  }
  P.into(k);
  k.add(sbox(len + 0.3, 0.3, width + 0.3, 0, deck + h, 0), 'SW_ISTRIAN');
  k.add(gable(width + 0.3, 0.9, len + 0.3, 0, deck + h + 0.3, 0, Math.PI / 2), 'SW_ISTRIAN');
  return k;
}

/** Every bridge for this route into the ArchBatch, and their bands. */
export function buildBridges(ctx: BuildCtx, w: Waterfront): { tris: [number, number]; bands: BandLike[] } {
  const track = ctx.track;
  const bands: BandLike[] = [];
  let t0 = 0, t1 = 0;
  const add = (name: string, k0: Kit, k1: Kit | null, matrices: THREE.Matrix4[] = [new THREE.Matrix4()]) => {
    if (!k0.parts.length) return;
    t0 += k0.tris() * matrices.length; t1 += (k1?.tris() ?? 0) * matrices.length;
    ctx.addPiece({ name, kind: 'bridge', lods: [toGeometry(k0), k1 && k1.parts.length ? toGeometry(k1) : undefined], instances: matrices.map((matrix) => ({ matrix })), shadow: 'none' });
  };
  const bandAlong = (s: SpanDress, r: number, top: (u: number) => number) => {
    for (let u = s.uA; u <= s.uB + 0.01; u += Math.max(4, r)) {
      const p = roadAt(track, s.ic, Math.min(u, s.uB), 0);
      bands.push({ x: p.x, z: p.z, r, y0: -1, y1: top(u) });
    }
  };

  for (const s of w.spans) {
    const name = `${s.dress}:${s.from}`;
    if (s.dress === 'venice-causeway-arcade') {
      const road = s.units.map((i) => track.y[i]);
      const avg = road.reduce((a, b) => a + b, 0) / Math.max(1, road.length);
      const ms = s.units.map((i) => new THREE.Matrix4().makeRotationY(Math.atan2(-track.tz[i], track.tx[i])).setPosition(track.x[i], track.y[i], track.z[i]));
      add(name, arcadeUnit(s.half, 0.35 - avg, -1.4, false, 0), arcadeUnit(s.half, 0.35 - avg, -1.4, false, 1), ms);
      s.units.forEach((i, j) => { if (j % 2 === 0) bands.push({ x: track.x[i], z: track.z[i], r: s.half, y0: -1, y1: track.y[i] - 1.3 }); });
      continue;
    }
    const P0 = new Painter(), P1 = new Painter();
    if (s.dress === 'venice-timber-bridge') {
      timberBridge(P0, track, s); timberBridge(P1, track, s);
    } else {
      const pg = s.dress === 'venice-ponte-grande';
      archShell(P0, track, s, { faceCell: 'T_BRICK', ring: 'T_ISTRIAN', soffit: 'T_BRICK', topStrip: pg });
      archShell(P1, track, s, { faceCell: 'T_BRICK', ring: null, soffit: 'T_BRICK', topStrip: pg });
      stepLines(P0, track, s);
    }
    const k0 = P0.into(new Kit(name)), k1 = P1.into(new Kit(name));
    if (s.dress === 'venice-ponte-grande') {
      // two rows of shops outside each parapet, stepping up, and the crest's porticoes
      const edge = track.halfW[s.ic] + track.shoulder;
      const depth = s.half - edge - 0.15;
      for (const sh of pgShops(track, s)) {
        const yaw = Math.atan2(-track.tz[sh.i], track.tx[sh.i]);
        const m = shopKit(depth, sh.portico, sh.side).place(sh.x, sh.floor, sh.z, yaw);
        k0.take(m);
        if (sh.portico || Math.abs(sh.u) < 12) k1.take(m);
        bands.push({ x: sh.x, z: sh.z, r: sh.portico ? 3.6 : 2.4, y0: sh.floor - 0.5, y1: sh.floor + sh.h });
      }
    }
    add(name, k0, k1);
    bandAlong(s, Math.min(s.half, 10), (u) => Math.max(0.5, (archY(s, u) ?? s.spring) - 0.2));
  }

  // footbridges, instanced by span
  const bySpan = new Map<number, Footbridge[]>();
  for (const f of w.footbridges) {
    const key = Math.round(f.span);
    if (!bySpan.has(key)) bySpan.set(key, []);
    bySpan.get(key)!.push(f);
    bands.push({ x: f.x, z: f.z, r: f.span / 2 + FOOT_RAMP, y0: -1, y1: f.crest - 0.3 });
  }
  for (const [span, list] of bySpan) {
    const f = { ...list[0], span };
    add(`footbridge:${span}`, footbridgeKit(f, 0), footbridgeKit(f, 1), list.map((b) => new THREE.Matrix4().makeRotationY(b.yaw).setPosition(b.x, 0, b.z)));
  }

  // the Ponte del Silenzio, when the route comes near it
  if (Math.hypot(track.x[track.nearestGlobal(SILENZIO.x, SILENZIO.z)] - SILENZIO.x, track.z[track.nearestGlobal(SILENZIO.x, SILENZIO.z)] - SILENZIO.z) < 900) {
    const k = silenzioKit();
    add('silenzio', k, k.clone(), [new THREE.Matrix4().setPosition(SILENZIO.x, 0, SILENZIO.z)]);
    bands.push({ x: SILENZIO.x, z: SILENZIO.z, r: SILENZIO.len / 2 + 1, y0: -1, y1: SILENZIO.deck + SILENZIO.h + 1 });
  }

  // the rail viaduct beside the causeway
  if (w.viaduct.length) {
    const ms = w.viaduct.map((v) => new THREE.Matrix4().makeRotationY(v.yaw).setPosition(v.x, v.y, v.z));
    add('viaduct', arcadeUnit(VIADUCT_HALF, 0.4 - VIADUCT_Y, -1.0, true, 0), arcadeUnit(VIADUCT_HALF, 0.4 - VIADUCT_Y, -1.0, true, 1), ms);
    w.viaduct.forEach((v, j) => { if (j % 2 === 0) bands.push({ x: v.x, z: v.z, r: VIADUCT_HALF + 0.5, y0: -1, y1: VIADUCT_Y + 1.2 }); });
  }
  return { tris: [t0, t1], bands };
}
