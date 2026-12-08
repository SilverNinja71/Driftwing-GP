// D2 La Caldera (CITY.md 6, LANDMARKS 4): the copper cauldron sunk into the Gran Paseo. An
// elliptical vessel of bellied copper fins with a saddle rim, two end portals the wing gate's
// glide flies through, a vomitorio slot in each end tier under the line, three tiers of seats
// with crowd cards (the wave), a tifo on the south end, crescent roofs with teal LED and floods,
// and a striped pitch. No club, crest, club colours or lettering anywhere (CITY.md 13).
// Tier 1: LOD0 and LOD2; the LED day floor, the floods and the wave follow the camera (no E15).

import * as THREE from 'three';
import type { Atmosphere } from '../../../render/tod';
import type { DistrictDef, Kit, Lod, Paint } from './core';
import { MAT, GLOW, CROWD, MADRID_U } from './materials';
import { CELL_A, CELL_C, CELL_D } from './atlas';
import { CALDERA } from '../places';
import {
  AX, AZ, CORNER, CX, CZ, PITCH_Y, belly, bowlThetas, calderaBands, dirOf, ell, ellIn, lowerTierY, plazaAt, portalAt,
  portalTop, rFace, rimH, ringPhis, slotCap, tierAt,
} from './caldera/frame';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const P = (th: number, r: number, y: number) => { const d = dirOf(th); return V(CX + d.x * r, y, CZ + d.z * r); };
const UP = V(0, 1, 0), DOWN = V(0, -1, 0);
/** towards the bowl's centre axis from a point */
const INWARD = (c: THREE.Vector3) => V(CX - c.x, 0, CZ - c.z);
const OUTWARD = (c: THREE.Vector3) => V(c.x - CX, 0, c.z - CZ);

// ---- paints: a modern bowl of brushed steel, glass, a pale membrane and LED (no stone, ochre or
// terracotta on the stadium itself, so it never reads as an arena of arcades); copper only as a thin accent ----
const STEEL: Paint = { cls: MAT.ZINC, cell: CELL_A.FLAT_SPECKLE, tint: '#e4e8ec', tile: [2, 6] };
// every 7th fin: graphite, not copper (copper read as red stripes against the white fins)
const COPPER_ACCENT: Paint = { cls: MAT.IRON, cell: CELL_A.FLAT_SPECKLE, tint: '#4c5258', ao: 0 };
const STEEL_TUBE: Paint = { cls: MAT.ZINC, cell: CELL_A.FLAT_SPECKLE, tint: '#f2f4f6', seed: 40 };
const GRAPHITE: Paint = { cls: MAT.IRON, cell: CELL_A.FLAT_SPECKLE, tint: '#5a6068', ao: 0 };
const SKIN: Paint = { cls: MAT.ZINC, cell: CELL_A.ZINC_SEAM, tint: '#f4f6f8', tile: [19.2, 60] };
const BASE: Paint = { cls: MAT.STONE, cell: CELL_A.CONCRETE_BOARD, tint: '#eeebe4' };
// dark graphite glass: a bronze glass mirrored the sunset as red bands between the white fins (club colours)
const GLASS: Paint = { cls: MAT.GLASS_OFFICE, cell: CELL_A.GLASS_ROOF, tint: '#4a525c', tile: [4.8, 4.6], ao: 0 };
// the concourse's back wall seen from the stands: pale board-marked concrete
const GLASS_IN: Paint = { cls: MAT.STONE, cell: CELL_A.CONCRETE_BOARD, tint: '#d2d0ca', ao: 0 };
const CONCRETE: Paint = { cls: MAT.STONE, cell: CELL_A.CONCRETE_BOARD, tint: '#dcdad4' };
const SLOT: Paint = { cls: MAT.STONE, cell: CELL_A.CONCRETE_BOARD, tint: '#5e5e60', ao: 0 };
const UNDERSIDE: Paint = { cls: MAT.STONE, cell: CELL_A.CONCRETE_BOARD, tint: '#d8d6d0', ao: 0 };
const PAVING: Paint = { cls: MAT.PAVING, cell: CELL_A.PAVING_RADIAL, tint: '#d6d8d8', ao: 0 };
// one-colour slate-teal seats; stone-class so the floods' night glow lifts the bowl (flat stone glows 0.22 x lights)
const SEATS: Paint = { cls: MAT.STONE, cell: CELL_A.FLAT_SPECKLE, tint: '#3e5a66', tile: [2, 2], ao: 0 };
const SEATS_MID: Paint = { ...SEATS, tint: '#46646f' };
const SEATS_UP: Paint = { ...SEATS, tint: '#4e6c78' };
/** the roofs: an off-white membrane over white steel ribs */
const MEMBRANE: Paint = { cls: MAT.STUCCO, cell: CELL_A.FLAT_SPECKLE, tint: '#f4f1ea', tile: [6, 6], ao: 0 };
const MEMBRANE_UNDER: Paint = { cls: MAT.STUCCO, cell: CELL_A.FLAT_SPECKLE, tint: '#e6e2da', tile: [6, 6], ao: 0 };
const RIB: Paint = { cls: MAT.ZINC, cell: CELL_A.FLAT_SPECKLE, tint: '#f6f6f4', ao: 0 };
const SOFFIT: Paint = { cls: MAT.ZINC, cell: CELL_A.ZINC_SEAM, tint: '#c8ccd0', tile: [4.4, 4.4], ao: 0 };
const SURROUND: Paint = { cls: MAT.STONE, cell: CELL_A.FLAT_SPECKLE, tint: '#3c6e34', ao: 0, tile: [3, 3] };
const GRASS_A: Paint = { cls: MAT.STONE, cell: CELL_A.FLAT_SPECKLE, tint: '#4a8a3a', ao: 0, tile: [3, 3] };
const GRASS_B: Paint = { cls: MAT.STONE, cell: CELL_A.FLAT_SPECKLE, tint: '#5c9c46', ao: 0, tile: [3, 3] };
const CREAM: Paint = { cls: MAT.STONE, cell: CELL_A.FLAT, tint: '#f4f1ea', ao: 0 };
const NET: Paint = { cls: MAT.IRON, cell: CELL_A.RAILING, tint: '#e8e4dc', ao: 0, tile: [1.2, 1.2] };
const LED: Paint = { mat: 'glow', cls: GLOW.LED_DAY, cell: CELL_C.LED_RIBBON, power: 3, tile: [12, 0.8] };
const OUTLINE: Paint = { mat: 'glow', cls: GLOW.LED_DAY, cell: CELL_C.PORTAL_OUTLINE, power: 3, tile: [3, 0.8] };
const FASCIA: Paint = { mat: 'glow', cls: GLOW.LED_DAY, cell: CELL_C.LED_TEAL, power: 1.6, tile: [4, 1.4] };
const FLOOD: Paint = { mat: 'glow', cls: GLOW.FLOOD, cell: CELL_C.FLOOD_STRIP, tint: '#eef4ff', power: 5, tile: [3.2, 0.9] };
const BOARDS: Paint = { mat: 'glow', cls: GLOW.SCREEN, cell: CELL_C.SCREEN_CHEVRONS, power: 1.4, tile: [2, 1] };
const STRIPS = [CELL_D.STRIP_SEATED_A, CELL_D.STRIP_SEATED_B, CELL_D.STRIP_SEATED_C];

/** the tifo on the south lower tier: rows of held-up cards from `back` m behind the front row */
export const TIFO = { rows: 5, dz: 1.4, back: 2.6, panels: 2 };

const hash = (a: number, b: number) => { const h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); };

// ---- winding: every surface is one-sided, so each grid and fan is turned to face where it is seen from ----

type Want = THREE.Vector3 | ((centre: THREE.Vector3) => THREE.Vector3);
const _n = new THREE.Vector3(), _u = new THREE.Vector3(), _w = new THREE.Vector3(), _c = new THREE.Vector3();
function facing(rows: THREE.Vector3[][], want: Want) {
  const R = rows.length, C = rows[0].length;
  for (let k = 0; k < R * C; k++) {
    const i = (Math.floor((R - 1) / 2) + Math.floor(k / C)) % (R - 1), j = (Math.floor((C - 1) / 2) + k) % (C - 1);
    const a = rows[i][j], b = rows[i][j + 1], c = rows[i + 1][j];
    _n.crossVectors(_u.subVectors(c, a), _w.subVectors(b, a));
    if (_n.lengthSq() < 1e-8) continue;
    _c.copy(a).add(b).add(c).multiplyScalar(1 / 3);
    const w = typeof want === 'function' ? want(_c) : want;
    return _n.dot(w) >= 0;
  }
  return true;
}
function grid(kit: Kit, rows: THREE.Vector3[][], p: Paint, want: Want) {
  if (rows.length < 2 || rows[0].length < 2) return;
  kit.grid(facing(rows, want) ? rows : rows.map((r) => r.slice().reverse()), p);
}
function fan(kit: Kit, pts: THREE.Vector3[], p: Paint, want: Want) {
  _n.crossVectors(_u.subVectors(pts[1], pts[0]), _w.subVectors(pts[2], pts[0]));
  _c.copy(pts[0]).add(pts[1]).add(pts[2]).multiplyScalar(1 / 3);
  const w = typeof want === 'function' ? want(_c) : want;
  kit.fan(_n.dot(w) >= 0 ? pts : [pts[0], ...pts.slice(1).reverse()], p);
}

// ---------------------------------------------------------------------------------------------

function facade(lod: Lod, kit: Kit, phis: number[]) {
  if (lod === 0) {
    // ~210 real blades at equal arc spacing, bellied, louvred in four waves; every 7th bronze
    const S = 2000, cum: number[] = [0];
    let prev = ell(0);
    for (let i = 1; i <= S; i++) { const q = ell((i / S) * Math.PI * 2); cum.push(cum[i - 1] + Math.hypot(q.x - prev.x, q.z - prev.z)); prev = q; }
    const per = cum[S];
    const phiAt = (L: number) => { let lo = 0, hi = S; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (cum[m] < L) lo = m; else hi = m; } return (lo / S) * Math.PI * 2; };
    const nFins = Math.round(per / 2.4);
    for (let f = 0; f < nFins; f++) {
      const phi = phiAt((f + 0.5) * (per / nFins));
      const e0 = ell(phi);
      const H = rimH(e0.x - CX);
      const py = plazaAt(e0.x, e0.z);
      // a blade near a portal starts above the opening's highest point under any part of it
      const p = portalAt(e0.z), d = Math.abs(e0.x - p.x);
      const pt = d < p.half + 1.6 ? portalTop(p.x + Math.max(0, d - 1.6) * Math.sign(e0.x - p.x || 1), e0.z) : 0;
      const y0 = py + (pt > 0 ? pt + 0.4 : 3.2), y1 = py + H;
      if (y1 - y0 < 1.5) continue;
      const alpha = 0.6 * Math.sin(4 * phi);
      const dx = e0.nx * Math.cos(alpha) + e0.tx * Math.sin(alpha), dz = e0.nz * Math.cos(alpha) + e0.tz * Math.sin(alpha);
      const px = -dz, pz = dx;
      const rows: THREE.Vector3[][] = [];
      for (let l = 0; l < 7; l++) {
        const t = l / 6, e = ellIn(phi, belly(t)), y = y0 + (y1 - y0) * t;
        rows.push([[1.2, 0.2], [1.2, -0.2], [-1.2, -0.2], [-1.2, 0.2], [1.2, 0.2]].map(([a, b]) => V(e.x + dx * a + px * b, y, e.z + dz * a + pz * b)));
      }
      const mid = ellIn(phi, belly(0.5));
      grid(kit, rows, f % 7 === 3 ? COPPER_ACCENT : { ...STEEL, seed: Math.floor(hash(f, 3) * 255) }, (c) => V(c.x - mid.x, 0, c.z - mid.z));
    }
  } else {
    // a ribbed skin following the belly (the texture carries the fins)
    const rows: THREE.Vector3[][] = [];
    for (let l = 0; l < 3; l++) {
      const t = l / 2, row: THREE.Vector3[] = [];
      for (const phi of phis) {
        const e0 = ell(phi), H = rimH(e0.x - CX), e = ellIn(phi, belly(t)), py = plazaAt(e0.x, e0.z);
        const pt = portalTop(e0.x, e0.z);
        const b0 = pt > 0 ? pt + 0.4 : 3.2;
        row.push(V(e.x, py + b0 + (H - b0) * t, e.z));
      }
      rows.push(row);
    }
    grid(kit, rows, SKIN, OUTWARD);
  }
}

/** the plinth, the concourse glass behind the fins, the portals' soffits, jambs and LED outlines */
function shell(lod: Lod, kit: Kit, phis: number[]) {
  let outer: THREE.Vector3[] = [], top: THREE.Vector3[] = [], inner: THREE.Vector3[] = [];
  const flush = () => {
    grid(kit, [outer, top], BASE, OUTWARD);
    grid(kit, [top, inner], BASE, UP);
    outer = []; top = []; inner = [];
  };
  const wallB: THREE.Vector3[] = [], wallT: THREE.Vector3[] = [];
  for (const phi of phis) {
    const e0 = ell(phi), H = rimH(e0.x - CX), py = plazaAt(e0.x, e0.z);
    const pt = portalTop(e0.x, e0.z);
    const e = ellIn(phi, -2.6), w = ellIn(phi, -4.6);
    const ph = pt > 0 ? pt + 0.6 : 3.2;
    // the glass wall: plinth (or lintel) to just under the rim
    wallB.push(V(w.x, py + ph, w.z)); wallT.push(V(w.x, py + Math.max(ph + 1, H - 1.5), w.z));
    // the plinth, open in the portals
    if (pt > 0) { if (outer.length) flush(); continue; }
    outer.push(V(e.x, py - 0.5, e.z)); top.push(V(e.x, py + 3.2, e.z)); inner.push(V(w.x, py + 3.2, w.z));
  }
  if (outer.length) flush();
  grid(kit, [wallB, wallT], GLASS, OUTWARD);
  if (lod === 0) grid(kit, [wallB.map((v) => v.clone()), wallT.map((v) => v.clone())], GLASS_IN, INWARD);

  // the portals
  for (const p of [CALDERA.north, CALDERA.south]) {
    const end = p === CALDERA.north ? -1 : 1;
    const zAt = (x: number, off: number) => CZ + end * (AZ + off) * Math.sqrt(Math.max(0, 1 - ((x - CX) / (AX + off)) ** 2));
    const n = lod === 0 ? 44 : 22;
    const s1: THREE.Vector3[] = [], s2: THREE.Vector3[] = [], o1: THREE.Vector3[] = [], o2: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) {
      const x = p.x - p.half + 0.02 + ((2 * p.half - 0.04) * i) / n;
      const zf = zAt(x, -0.25), zi = zAt(x, -p.soffit), py = plazaAt(x, zf), pt = portalTop(x, zf);
      s1.push(V(x, py + pt, zf)); s2.push(V(x, py + pt, zi));
      o1.push(V(x, py + pt, zAt(x, -0.1))); o2.push(V(x, py + pt + 0.8, zAt(x, -0.1)));
    }
    // the coffered bronze soffit (the lintel's underside) and the LED outline on its face
    grid(kit, [s1, s2], SOFFIT, DOWN);
    grid(kit, [o1, o2], OUTLINE, V(0, 0, end));
    // the jambs: bronze returns down each pier, with the outline running down them
    for (const s of [-1, 1]) {
      const x = p.x + s * p.half, zf = zAt(x, -0.25), zi = zAt(x, -p.soffit), py = plazaAt(x, zf);
      const top = py + p.clear - CORNER;
      fan(kit, [V(x, py, zf), V(x, py, zi), V(x, top, zi), V(x, top, zf)], GRAPHITE, V(-s, 0, 0));
      const xo = x + s * 0.7, zo = zAt(x, -0.1);
      fan(kit, [V(x, py + 0.1, zo), V(xo, py + 0.1, zo), V(xo, top + 0.8, zo), V(x, top + 0.8, zo)], { ...OUTLINE, tile: [0.8, 3] }, V(0, 0, end));
    }
  }
}

/** the copper rim tube along the saddle with teal LED ribbons inside it and under it */
function rim(lod: Lod, kit: Kit) {
  for (const side of [1, -1]) {
    const pts: THREE.Vector3[] = [], l1: THREE.Vector3[] = [], l2: THREE.Vector3[] = [], o1: THREE.Vector3[] = [], o2: THREE.Vector3[] = [];
    const M = lod === 0 ? 96 : 48;
    for (let i = 0; i <= M; i++) {
      const phi = side > 0 ? (i / M) * Math.PI : Math.PI + (i / M) * Math.PI;
      const e0 = ell(phi), H = rimH(e0.x - CX), py = plazaAt(e0.x, e0.z);
      const e = ell(phi, belly(1) + 0.6);
      pts.push(V(e.x, py + H + 0.4, e.z));
      const ei = ell(phi, belly(1) - 1.0);
      l1.push(V(ei.x, py + H - 0.3, ei.z)); l2.push(V(ei.x, py + H + 0.5, ei.z));
      const eo = ell(phi, belly(1) + 0.5);
      o1.push(V(eo.x, py + H - 1.3, eo.z)); o2.push(V(eo.x, py + H - 0.6, eo.z));
    }
    kit.tube(pts, 0.9, lod === 0 ? 96 : 40, lod === 0 ? 6 : 4, STEEL_TUBE);
    grid(kit, [l1, l2], LED, INWARD);
    grid(kit, [o1, o2], { ...LED, power: 2.4 }, OUTWARD);
  }
}

/** the three tiers: rows of seats, fronts, undersides; the slot cut into each end of the lower tier */
function bowl(lod: Lod, kit: Kit) {
  const N = lod === 0 ? 144 : 36;
  const thL = bowlThetas(N, lod === 0 ? 0.018 : 0.03);
  const thU: number[] = [];
  for (let i = 0; i <= N; i++) thU.push((i / N) * Math.PI * 2);
  const bands = lod === 0 ? [6, 5, 5] : [1, 1, 1];
  for (const which of [0, 1, 2] as const) {
    const ths = which === 0 ? thL : thU;
    const nb = bands[which];
    const sec = ths.map((th) => tierAt(th, which));
    // each column's vertices (the lower tier held under the slot's cap) and whether the slot touched it
    const cols = ths.map((th, i) => {
      const t = sec[i];
      let slot = false;
      const pts: THREE.Vector3[] = [];
      for (let b = 0; b <= nb; b++) {
        const u = b / nb, v = P(th, t.r0 + (t.r1 - t.r0) * u, t.y0 + (t.y1 - t.y0) * u);
        if (which === 0) {
          const cap = slotCap(v.x, v.z);
          if (v.y > cap) { v.y = cap; slot = true; }
        }
        pts.push(v);
      }
      return { pts, slot, ok: t.ok };
    });
    const runs: { from: number; to: number; slot: boolean }[] = [];
    let s = -1;
    for (let i = 0; i < ths.length; i++) {
      if (!cols[i].ok) { if (s >= 0 && i - 1 > s) runs.push({ from: s, to: i - 1, slot: false }); s = -1; continue; }
      if (s < 0) { s = i; continue; }
      if (which === 0 && cols[i].slot !== cols[i - 1].slot) {
        // the slot's walls are explicit: split the run at the boundary (the column is shared by both)
        runs.push({ from: s, to: i, slot: cols[i - 1].slot });
        s = i;
      }
    }
    if (s >= 0 && ths.length - 1 > s) runs.push({ from: s, to: ths.length - 1, slot: which === 0 && cols[ths.length - 1].slot });
    for (const run of runs) {
      const idx: number[] = [];
      for (let i = run.from; i <= run.to; i++) idx.push(i);
      const rows: THREE.Vector3[][] = [];
      for (let b = 0; b <= nb; b++) rows.push(idx.map((i) => cols[i].pts[b]));
      grid(kit, rows, run.slot ? SLOT : which === 0 ? SEATS : which === 1 ? SEATS_MID : SEATS_UP, UP);
      // the front (teal LED on the middle tier); on the upper two, the underside and the end walls
      const fb = idx.map((i) => { const q = cols[i].pts[0]; return V(q.x, Math.min(sec[i].y0, q.y) - (which ? 1.4 : 1.0), q.z); });
      const ft = idx.map((i) => cols[i].pts[0].clone());
      grid(kit, [fb, ft], which === 1 ? FASCIA : run.slot ? SLOT : CONCRETE, INWARD);
      if (which) {
        const ub = idx.map((i) => P(ths[i], sec[i].r1, sec[i].y1 - 2.4));
        grid(kit, [ub, fb.map((v) => v.clone())], UNDERSIDE, DOWN);
        for (const i of [run.from, run.to]) {
          const t = sec[i], th = ths[i];
          const q = [P(th, t.r0, t.y0 - 1.4), P(th, t.r0, t.y0), P(th, t.r1, t.y1), P(th, t.r1, t.y1 - 2.4)];
          const tan = V(Math.cos(th), 0, Math.sin(th)).multiplyScalar(i === run.from ? -1 : 1);
          fan(kit, q, CONCRETE, tan);
        }
      }
    }
    if (which === 0) {
      // the concourse floor at plaza level between the lower tier's top and the glass wall, clear of the slots
      let a: THREE.Vector3[] = [], b: THREE.Vector3[] = [];
      const done = () => { grid(kit, [a, b], PAVING, UP); a = []; b = []; };
      for (let i = 0; i < ths.length; i++) {
        const th = ths[i], t = sec[i], q = P(th, rFace(th) - 4.6, t.y1 + 0.3), back = cols[i].pts[nb];
        if (cols[i].slot || slotCap(q.x, q.z) < q.y + 0.5) { if (a.length) done(); continue; }
        a.push(back.clone()); b.push(q);
      }
      if (a.length) done();
    }
  }
}

/** two crescent roofs over the side stands: zinc top, warm underside, bronze edge and ribs, LED and floods */
function roofs(lod: Lod, kit: Kit) {
  for (const side of [1, -1]) {
    const outer: THREE.Vector3[] = [], inner: THREE.Vector3[] = [], innerLow: THREE.Vector3[] = [], under: THREE.Vector3[] = [];
    const led: THREE.Vector3[] = [], fl1: THREE.Vector3[] = [], fl2: THREE.Vector3[] = [];
    const M = lod === 0 ? 48 : 12;
    for (let i = 0; i <= M; i++) {
      const th = side > 0 ? 0.1 + (i / M) * (Math.PI - 0.2) : Math.PI + 0.1 + (i / M) * (Math.PI - 0.2);
      const rf = rFace(th), d = dirOf(th), xf = CX + d.x * rf, zf = CZ + d.z * rf, H = rimH(xf - CX);
      if (H < 36) continue;
      const rin = CALDERA.standsFrom / Math.abs(Math.sin(th));
      if (rin > rf - 6) continue;
      const py = plazaAt(xf, zf);
      outer.push(P(th, rf + belly(1) - 0.4, py + H - 0.2)); inner.push(P(th, rin, py + H - 3.5));
      innerLow.push(P(th, rin, py + H - 6.0)); under.push(P(th, rf + belly(1) - 0.6, py + H - 2.6));
      led.push(P(th, rin - 0.05, py + H - 4.4)); fl1.push(P(th, rin - 0.05, py + H - 5.0)); fl2.push(P(th, rin - 0.05, py + H - 5.9));
    }
    if (outer.length < 3) continue;
    grid(kit, [outer, inner], MEMBRANE, UP);
    grid(kit, [innerLow, under], MEMBRANE_UNDER, DOWN);
    grid(kit, [inner, innerLow], GRAPHITE, INWARD);
    grid(kit, [fl1, led], { ...LED, power: 2.2 }, INWARD);
    grid(kit, [fl2, fl1], FLOOD, INWARD);
    if (lod === 0) {
      // bronze ribs every 6 deg (every second sample)
      const m = new THREE.Matrix4();
      for (let i = 0; i < outer.length; i += 2) {
        const a = outer[i], b = inner[i], mid = a.clone().add(b).multiplyScalar(0.5);
        m.lookAt(a, b, UP).setPosition(mid.x, mid.y + 0.15, mid.z);
        kit.box(0.7, 1.3, a.distanceTo(b), RIB, m);
      }
    }
  }
}

/** four floodlight masts rising from the roofs' ends, leaning in over the pitch, each with a lamp bank */
function masts(lod: Lod, kit: Kit) {
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = V(1, 1, 1);
  for (const th of [0.92, Math.PI - 0.92, Math.PI + 0.92, Math.PI * 2 - 0.92]) {
    const rf = rFace(th), d = dirOf(th), xf = CX + d.x * rf, zf = CZ + d.z * rf;
    const py = plazaAt(xf, zf), H = rimH(xf - CX);
    const base = P(th, rf - 3, py + H - 1), top = P(th, rf - 8, py + H + 20);
    const dir = top.clone().sub(base), len = dir.length();
    q.setFromUnitVectors(UP, dir.normalize());
    m.compose(base, q, one);
    kit.cylinder(0.45, 0.8, len, lod === 0 ? 10 : 5, STEEL_TUBE, m);
    // the lamp bank: a graphite frame and its glowing face turned down to the centre spot
    const aim = V(CX - top.x, PITCH_Y - top.y, CZ - top.z).normalize();
    q.setFromUnitVectors(V(0, 0, 1), aim);
    m.compose(top, q, one);
    kit.box(8, 4, 0.8, GRAPHITE, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -2, -0.5)));
    kit.quad(7.4, 3.4, { ...FLOOD, cell: CELL_C.FLOOD, tile: [1.85, 1.7] }, m.clone().multiply(new THREE.Matrix4().makeTranslation(0, -1.7, 0.05)));
  }
}

/** the pitch: mowing stripes, GP-cream lines and goals, the albero surround and the LED board ring */
function pitch(lod: Lod, kit: Kit) {
  const y = PITCH_Y + 0.05;
  /** a flat w x d patch centred at (x, z) relative to the centre */
  const flat = (x: number, z: number, w: number, d: number, yy: number, p: Paint) =>
    kit.quad(w, d, p, new THREE.Matrix4().makeRotationX(-Math.PI / 2).setPosition(CX + x, yy, CZ + z + d / 2));
  const [aw, ad] = CALDERA.albero, [gw, gd] = CALDERA.grass;
  flat(0, 0, aw, ad, y - 0.04, SURROUND);
  const n = 10, sd = gd / n;
  for (let s = 0; s < n; s++) flat(0, -gd / 2 + sd * (s + 0.5), gw, sd, y, s % 2 ? GRASS_A : GRASS_B);
  // GP-cream lines: touchlines, goal lines, halfway, centre circle, both boxes
  const L = 0.14, ly = y + 0.03;
  const line = (x: number, z: number, w: number, d: number) => flat(x, z, w, d, ly, { ...CREAM, tile: [w, d] });
  line(-gw / 2 + L / 2, 0, L, gd); line(gw / 2 - L / 2, 0, L, gd);
  line(0, -gd / 2 + L / 2, gw, L); line(0, gd / 2 - L / 2, gw, L); line(0, 0, gw, L);
  for (const e of [-1, 1]) {
    const zg = (e * gd) / 2;
    for (const [bw, bd] of [[40.3, 16.5], [18.3, 5.5]]) {
      const zm = zg - (e * bd) / 2;
      line(-bw / 2, zm, L, bd); line(bw / 2, zm, L, bd);
      line(0, zg - e * bd, bw, L);
    }
    flat(0, zg - e * 11, 0.5, 0.5, ly, CREAM);
  }
  flat(0, 0, 0.6, 0.6, ly + 0.01, CREAM);
  const seg = lod === 0 ? 40 : 16;
  const a: THREE.Vector3[] = [], b: THREE.Vector3[] = [];
  for (let i = 0; i <= seg; i++) {
    const t = (i / seg) * Math.PI * 2;
    a.push(V(CX + Math.sin(t) * 9.15, ly, CZ + Math.cos(t) * 9.15));
    b.push(V(CX + Math.sin(t) * (9.15 - L), ly, CZ + Math.cos(t) * (9.15 - L)));
  }
  grid(kit, [b, a], { ...CREAM, tile: [4, 4] }, UP);
  // goals with nets
  for (const e of [-1, 1]) {
    const zz = CZ + (e * gd) / 2;
    for (const s of [-1, 1]) kit.box(0.15, 2.44, 0.15, CREAM, [CX + s * 3.66, y, zz]);
    kit.box(7.5, 0.15, 0.15, CREAM, [CX, y + 2.4, zz]);
    if (lod === 0) {
      kit.box(7.32, 2.4, 0.05, NET, [CX, y, zz + e * 2]);
      kit.box(7.32, 0.05, 2, NET, [CX, y + 2.38, zz + e * 1]);
    }
  }
  // the LED board ring at the pitch edge: panels cycling the GP wing, chequer, chevrons and waves (both faces)
  if (lod === 0) {
    const bx = aw / 2 - 1.5, bz = ad / 2 - 1.5;
    const c = [V(CX - bx, y, CZ - bz), V(CX + bx, y, CZ - bz), V(CX + bx, y, CZ + bz), V(CX - bx, y, CZ + bz), V(CX - bx, y, CZ - bz)];
    const t = c.map((p) => V(p.x, p.y + 1, p.z));
    grid(kit, [c, t], BOARDS, INWARD);
    grid(kit, [c.map((p) => p.clone()), t.map((p) => p.clone())], BOARDS, OUTWARD);
  }
}

/** crowd cards on every row of the side tiers and the lower end tiers (never in the slots), and the tifo */
function crowd(kit: Kit) {
  const N = 144;
  const tifo = tifoSpan();
  for (const which of [0, 1, 2] as const) {
    for (let i = 0; i < N; i++) {
      const th = ((i + 0.5) / N) * Math.PI * 2;
      const t = tierAt(th, which);
      if (!t.ok) continue;
      const rows = Math.floor(Math.hypot(t.r1 - t.r0, t.y1 - t.y0) / 1.6);
      for (let k = 0; k < rows; k++) {
        const u = (k + 0.4) / rows, r = t.r0 + (t.r1 - t.r0) * u, y = t.y0 + (t.y1 - t.y0) * u + 0.05;
        const w = 2 * r * Math.sin(Math.PI / N) * 0.97, h = 1.15;
        const d = dirOf(th), x = CX + d.x * r, z = CZ + d.z * r;
        if (which === 0) {
          // never in the slot: both of the card's ends and its top stay under the cap
          const ex = (-d.z * w) / 2, ez = (d.x * w) / 2;
          if (Math.min(slotCap(x + ex, z + ez, undefined, 15), slotCap(x - ex, z - ez, undefined, 15)) < y + h + 0.3) continue;
          if (tifo.covers(x, z)) continue;
        }
        const cell = STRIPS[Math.floor(hash(i, k + which * 40) * 3)];
        // ten figures to 5.2 m of strip: about half a metre a person, whatever the card's width
        kit.quad(w, h, { mat: 'crowd', cls: CROWD.FIGURES, cell, tile: [5.2, h], seed: Math.round((th / (Math.PI * 2)) * 255) & 255 }, [x, y, z, -th]);
      }
    }
  }
  tifo.build(kit);
}

/** The tifo on the south lower tier, facing the incoming cars: rows of held-up cards stepping up the
 *  tier, the atlas's wing-over-sun panel repeated (pattern only, no lettering), kept under the slot. */
function tifoSpan() {
  const zFront = CZ + 54.7 + TIFO.back;
  const rise = (z: number) => lowerTierY(CX, z);
  const H = rise(zFront + TIFO.rows * TIFO.dz) - rise(zFront);
  const tw = 2.2 * H;
  const half = tw * TIFO.panels;
  return {
    covers: (x: number, z: number) => z > CZ && Math.abs(x - CX) < half + 1.5 && z > zFront - 1.8 && z < zFront + TIFO.rows * TIFO.dz + 0.5,
    build(kit: Kit) {
      const pos: number[] = [];
      const xs: number[] = [];
      for (let k = 0; k <= 16; k++) xs.push(CX - half + (2 * half * k) / 16);
      for (let k = 0; k < TIFO.rows; k++) {
        const z0 = zFront + k * TIFO.dz, z1 = z0 + TIFO.dz * 0.5;
        const dy = rise(z0 + TIFO.dz) - rise(z0);
        for (let j = 0; j + 1 < xs.length; j++) {
          const xa = xs[j], xb = xs[j + 1];
          const ya = lowerTierY(xa, z0) + 0.05, yb = lowerTierY(xb, z0) + 0.05;
          const capA = Math.min(slotCap(xa, z1, undefined, 15), slotCap(xa, z0, undefined, 15)) - 0.3;
          const capB = Math.min(slotCap(xb, z1, undefined, 15), slotCap(xb, z0, undefined, 15)) - 0.3;
          const ta = Math.min(ya + dy, capA), tb = Math.min(yb + dy, capB);
          if (ta <= ya + 0.2 || tb <= yb + 0.2) continue;
          // a card leaning back up the tier, facing north
          pos.push(xa, ya, z0, xb, tb, z1, xb, yb, z0, xa, ya, z0, xa, ta, z1, xb, tb, z1);
        }
      }
      if (!pos.length) return;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      kit.add('crowd', g, CROWD.STATIC, CELL_D.TIFO, undefined, { tile: [tw, H], ao: 0 });
      g.dispose();
    },
  };
}

// ---------------------------------------------------------------------------------------------

/** Build one LOD of La Caldera into a kit (the district's build; also used by the tests). */
export function buildCaldera(lod: Lod, kit: Kit, log?: (part: string, tris: number) => void) {
  const phis = ringPhis(lod === 0 ? 144 : 36);
  const step = (part: string, f: () => void) => { const t = kit.tris(); f(); log?.(part, kit.tris() - t); };
  step('facade', () => facade(lod, kit, phis));
  step('shell', () => shell(lod, kit, phis));
  step('rim', () => rim(lod, kit));
  step('bowl', () => bowl(lod, kit));
  step('roofs', () => roofs(lod, kit));
  step('masts', () => masts(lod, kit));
  step('pitch', () => pitch(lod, kit));
  if (lod === 0) step('crowd', () => crowd(kit));
}

// ---- live staging without E15 (CITY.md 6.6): the camera drives the wave, the LED wake and the floods ----

export interface Staging { wake: number; phi: number; flood: number; last: number; pz: number }
export const stagingState = (): Staging => ({ wake: 0, phi: 0, flood: 0, last: NaN, pz: 0 });
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** One frame of the stadium's staging from the camera at (x, y, z); returns whether the camera flies the bowl. */
export function stage(s: Staging, time: number, atm: Pick<Atmosphere, 'cloudCover'>, x: number, y: number, z: number) {
  const first = Number.isNaN(s.last);
  const dt = first ? 0 : Math.max(0, Math.min(0.5, time - s.last));
  const vz = dt > 1e-4 ? (z - s.pz) / dt : 0;
  s.last = time; s.pz = z;
  const e = Math.hypot((x - CX) / AX, (z - CZ) / AZ);
  const live = e < 1.1 && y > 45;
  // the LED wakes when the camera runs south at speed within 300 m north of the north façade
  const north = CZ - AZ;
  const approach = z > north - 300 && z < north && Math.abs(x - CX) < 140 && vz > 20;
  const wantWake = live || approach ? 1 : 0;
  s.wake = wantWake > s.wake ? Math.min(1, s.wake + dt) : Math.max(0, s.wake - dt / 5);
  // the wave: once round in 12 s, or beside the camera while it flies the bowl
  const target = live ? Math.atan2(x - CX, -(z - CZ)) : 0.52 * time;
  s.phi = first ? target : wrap(s.phi + wrap(target - s.phi) * Math.min(1, dt * 8));
  // the floods: on with the night (in the shader), and by day under a storm sky
  const wantFlood = (atm.cloudCover ?? 0) > 0.8 ? 1 : 0;
  s.flood = first ? wantFlood : s.flood + (wantFlood - s.flood) * Math.min(1, dt / 2);
  return live;
}

const _cam = new THREE.Vector3();

export function caldera(): DistrictDef {
  const s = stagingState();
  return {
    id: 'D2',
    build: buildCaldera,
    bands: calderaBands(),
    update(time: number, atm: Atmosphere, camera: THREE.Camera) {
      _cam.setFromMatrixPosition(camera.matrixWorld);
      const live = stage(s, time, atm, _cam.x, _cam.y, _cam.z);
      MADRID_U.uWavePhi.value = s.phi;
      MADRID_U.uGateLive.value = s.wake;
      MADRID_U.uFloodFloor.value = s.flood;
      if (live) MADRID_U.uLeaderZ.value = _cam.z;
    },
  };
}
