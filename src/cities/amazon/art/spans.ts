// The dressed spans (CITY.md 8.1): Caiman Crossing's rope-and-plank, the Canopy Stair's trestles,
// tree platforms and rope span, Brink Bridge between its anchor trees, the Onça viaduct's stone
// arches and the Várzea Boardwalk's stilts. Ported from lm/arch.ts (plankRow's stringers,
// trestleBent, ropeSpan, viaductModule) and placed per road sample from the Track. Nothing stands
// above the deck: every rope hangs under it. Also holds the small geometry helpers P4's art shares.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Part, Kit, Lod, DistrictId, PartOpts, ColFn } from './core';
import { CELL, V, hash, rng } from './core';

export { V, hash, rng };
import { PLANNED, BRINK_ANCHORS, PLATFORM_TRUNKS } from '../places';

// ------------------------------------------------------------------ geometry helpers

export const triCount = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

/** A box, turned about y by ry. */
export function boxG(w: number, h: number, d: number, x = 0, y = 0, z = 0, ry = 0) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (ry) g.rotateY(ry);
  return g.translate(x, y, z);
}

/** A cylinder standing on y (its foot at y). */
export function cylG(rt: number, rb: number, h: number, seg: number, x = 0, y = 0, z = 0, open = true) {
  return new THREE.CylinderGeometry(rt, rb, h, seg, 1, open).translate(x, y + h / 2, z);
}

/** A tube along a path, a radius per point, `sides` round (parallel-transported frames). */
export function tubeG(path: THREE.Vector3[], radii: number[] | number, sides: number) {
  const n = path.length;
  const rad = (i: number) => (typeof radii === 'number' ? radii : radii[i]);
  const pos: number[] = [], idx: number[] = [];
  const T: THREE.Vector3[] = [];
  for (let i = 0; i < n; i++) T.push(new THREE.Vector3().subVectors(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)]).normalize());
  const N = new THREE.Vector3(0, 1, 0);
  if (Math.abs(N.dot(T[0])) > 0.9) N.set(1, 0, 0);
  const B = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    N.addScaledVector(T[i], -N.dot(T[i])).normalize();
    B.crossVectors(T[i], N);
    for (let k = 0; k < sides; k++) {
      const a = (k / sides) * Math.PI * 2;
      v.copy(path[i]).addScaledVector(N, Math.cos(a) * rad(i)).addScaledVector(B, Math.sin(a) * rad(i));
      pos.push(v.x, v.y, v.z);
    }
  }
  for (let i = 0; i < n - 1; i++) for (let k = 0; k < sides; k++) {
    const a = i * sides + k, b = i * sides + ((k + 1) % sides), c = (i + 1) * sides + k, d = (i + 1) * sides + ((k + 1) % sides);
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A rope's sag between a and b (dip < 0 bows it up). */
export function sagP(a: THREE.Vector3, b: THREE.Vector3, dip: number, steps: number) {
  const out: THREE.Vector3[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const p = a.clone().lerp(b, t);
    p.y -= dip * 4 * t * (1 - t);
    out.push(p);
  }
  return out;
}

/** A lumpy blob (an icosphere pushed in and out). */
export function blobG(detail: number, r: [number, number, number], at: [number, number, number], lump: number) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (hash(Math.round(x * 97) + at[0], Math.round(y * 97) + at[1], Math.round(z * 97) + at[2]) - 0.5) * lump;
    p.setXYZ(i, x * k * r[0] + at[0], y * k * r[1] + at[1], z * k * r[2] + at[2]);
  }
  g.computeVertexNormals();
  return g;
}

/** Leaf cards scattered over an ellipsoid's upper and outer surface (each card two quads, back to back). */
export function cardsG(at: [number, number, number], r: [number, number, number], n: number, size: number, rand: () => number) {
  const gs: THREE.BufferGeometry[] = [];
  for (let k = 0; k < n; k++) {
    const az = rand() * Math.PI * 2, el = -0.15 + rand() * 1.1;
    const nx = Math.cos(az) * Math.cos(el), ny = Math.sin(el), nz = Math.sin(az) * Math.cos(el);
    const q = new THREE.PlaneGeometry(size * (0.8 + rand() * 0.4), size * (0.6 + rand() * 0.3));
    q.rotateX(-0.25 - rand() * 0.5);
    q.rotateY(-az + Math.PI / 2);
    q.translate(at[0] + nx * r[0] * 0.92, at[1] + ny * r[1] * 0.92, at[2] + nz * r[2] * 0.92);
    gs.push(q);
  }
  return gs;
}

// ------------------------------------------------------------------ the road's frame

/** A sample's frame: the road centre at the origin, local +x to the road's right, y up and local +z
 *  backward along the road (the Track's right is (-tz, tx), so x = right, y = up makes z = -forward in a
 *  right-handed frame; a mirrored frame would turn faces inside out). */
export function frameAt(track: Track, i: number, out = new THREE.Matrix4()) {
  const k = track.idx(i);
  return out.set(
    track.rx[k], 0, -track.tx[k], track.x[k],
    0, 1, 0, track.y[k],
    track.rz[k], 0, -track.tz[k], track.z[k],
    0, 0, 0, 1,
  );
}

/** The sample index nearest a road distance (m). */
export const sampleAt = (track: Track, s: number) => track.idx(Math.round(s / track.ds));

/** The lowest ground across the deck at a sample (m), never below -6 (the engine's pillar floor). */
export function groundUnder(track: Track, i: number, half: number) {
  let g = Infinity;
  for (const f of [-1, -0.5, 0, 0.5, 1]) {
    const p = track.pointAt(i, f * half);
    g = Math.min(g, track.def.land.height(p.x, p.z));
  }
  return Math.max(g, -6);
}

// ------------------------------------------------------------------ colours and cells

export const COL = {
  log: '#5e4a36', logEnd: '#b89468', plank: '#8a6a48', plankOld: '#6e5a44', rope: '#b9a57a', ropeDark: '#8d7a55',
  sandstone: '#a8906c', statue: '#8f8577', kapok: '#bdb7a8', kapokDark: '#8e897b', fig: '#6a5f4a',
  crown: '#4c7a2c', crownTop: '#6c9a3a', moss: '#55703a', mossDark: '#3f5a2a',
};

export const CELLS = {
  log: () => CELL.log, plank: () => CELL.plank, oldPlank: () => CELL.oldPlank, rope: () => CELL.rope,
  sandstone: () => CELL.sandstone, statue: () => CELL.statue, kapok: () => CELL.kapok, fig: () => CELL.fig,
  endGrain: () => CELL.endGrain, pavers: () => CELL.pavers, fungus: () => CELL.fungus, moss: () => CELL.moss,
  crownFill: () => CELL.leafFill, heartLeaf: () => CELL.leafHeart, fern: () => CELL.leafFern,
};

/** Adds one piece, placed by m, with a tint and a cell. */
export function put(kit: Kit, mat: 'solid' | 'leaf', g: THREE.BufferGeometry, tint: string | ColFn, cell: number | undefined, m?: THREE.Matrix4, sway?: number, glow?: number, moss?: number) {
  const o: PartOpts = { tint };
  if (moss !== undefined) o.moss = moss;
  if (cell !== undefined) o.cell = cell;
  if (m) o.m = m;
  if (sway !== undefined) o.sway = sway;
  if (glow !== undefined) o.glow = glow;
  kit.add(mat, g, o);
}

// ------------------------------------------------------------------ the span modules (lm/arch.ts)

/** Two stringer logs under a 2 m row of deck (plankRow's), local to the sample's frame. */
function stringers(kit: Kit, half: number, len: number, sides: number, m: THREE.Matrix4) {
  for (const s of [-1, 1]) put(kit, 'solid', tubeG([V(s * (half - 1.2), -1.0, -len / 2), V(s * (half - 1.2), -1.0, len / 2)], 0.32, sides), COL.log, CELLS.log(), m);
}

/** A log trestle bent (trestleBent): four posts from y -h to the deck's underside (y -1.3), a cap
 *  log, X-braces in tiers of about 6 m with a waler at each tier line. Local to the sample. */
export function trestleBent(kit: Kit, h: number, w: number, lod: Lod, m: THREE.Matrix4, walers = true) {
  const xs = [-w / 2 + 1.0, -w / 6, w / 6, w / 2 - 1.0];
  const top = -1.3, foot = top - h;
  const log = CELLS.log();
  for (const x of xs) put(kit, 'solid', cylG(0.28, 0.34, h, lod === 0 ? 7 : 4, x, foot, 0), COL.log, log, m);
  put(kit, 'solid', tubeG([V(-w / 2 - 0.4, top - 0.35, 0), V(w / 2 + 0.4, top - 0.35, 0)], 0.34, lod === 0 ? 7 : 4), COL.log, log, m);
  const tiers = Math.max(1, Math.floor(h / 6));
  for (let t = 0; t < tiers; t++) {
    const y0 = foot + t * (h / tiers), y1 = y0 + h / tiers;
    for (let p = 0; p < xs.length - 1; p += lod === 0 ? 1 : 2) {
      put(kit, 'solid', tubeG([V(xs[p], y0 + 0.4, 0), V(xs[p + 1], y1 - 0.6, 0)], 0.16, 4), COL.log, log, m);
      if (lod === 0) put(kit, 'solid', tubeG([V(xs[p + 1], y0 + 0.4, 0), V(xs[p], y1 - 0.6, 0)], 0.16, 4), COL.log, log, m);
    }
    if (t > 0 && walers) put(kit, 'solid', tubeG([V(xs[0] - 0.3, y0, 0), V(xs[3] + 0.3, y0, 0)], 0.2, 4), COL.log, log, m);
  }
}

/** One 16 m module of the stone viaduct (viaductModule): a pier, an arch with its spandrels, and a
 *  cornice 0.55 m under the deck (no parapet). Local: deck at y 0, centred on z 0, h m tall. */
export function viaductModule(kit: Kit, h: number, w: number, lod: Lod, m: THREE.Matrix4) {
  const span = 13, pier = 3, rise = Math.min(h - 1.2, span / 2);
  const stone = CELLS.sandstone();
  put(kit, 'solid', boxG(w, h - 0.8, pier, 0, -h + (h - 0.8) / 2, -8 + pier / 2), COL.sandstone, stone, m, undefined, undefined, 0.7);
  if (rise > 0.6) {
    const s = new THREE.Shape();
    const y0 = -h + Math.max(0, h - 0.8 - rise), z0 = -8 + pier, z1 = 8;
    s.moveTo(z0, y0); s.lineTo(z0, -0.8); s.lineTo(z1, -0.8); s.lineTo(z1, y0);
    const segs = lod === 0 ? 12 : 6;
    // a segmental arch over the 13 m opening, springing at y0
    for (let i = 1; i < segs; i++) { const a = (i / segs) * Math.PI; s.lineTo(z1 - (1 - Math.cos(a)) * span / 2, y0 + Math.sin(a) * rise); }
    s.lineTo(z0, y0);
    const g = new THREE.ExtrudeGeometry(s, { depth: w, bevelEnabled: false, curveSegments: 1 });
    // the shape's x is along the road (z), its y is up; extrude across the road (x)
    g.rotateY(-Math.PI / 2).translate(w / 2, 0, 0);
    put(kit, 'solid', g, COL.sandstone, stone, m, undefined, undefined, 0.7);
  } else {
    put(kit, 'solid', boxG(w, h - 0.8, 16 - pier, 0, -h + (h - 0.8) / 2, pier / 2), COL.sandstone, stone, m, undefined, undefined, 0.7);
  }
  put(kit, 'solid', boxG(w + 0.8, 0.5, 16, 0, -0.8, 0), COL.statue, CELLS.statue(), m, undefined, undefined, 0.6);
}

// ------------------------------------------------------------------ the spans

export type SpanDress = 'rope-plank' | 'trestle' | 'tree-platforms' | 'rope-span' | 'stone-viaduct' | 'boardwalk';
export interface SpanDef { route: string; from: number; to: number; dress: SpanDress }

/** The dressed spans from PLANNED (both routes), without the causeway's stone deck (deck.ts's). */
export function spanDefs(): SpanDef[] {
  const out: SpanDef[] = [];
  const planned = PLANNED as unknown as Record<string, { dressedSpans?: { from: number; to: number; dress?: string; surface?: string; kind?: string }[] }>;
  for (const route of Object.keys(planned)) {
    for (const d of planned[route].dressedSpans ?? []) {
      const dress = (d.dress ?? d.kind) as SpanDress | 'stone-deck' | undefined;
      if (!dress || !['rope-plank', 'trestle', 'tree-platforms', 'rope-span', 'stone-viaduct', 'boardwalk'].includes(dress)) continue;
      out.push({ route: routeId(route), from: d.from, to: d.to, dress: dress as SpanDress });
    }
  }
  return out;
}

/** PLANNED's keys may be the routes' ids or short names. */
export const routeId = (k: string) => (k.startsWith('amazon-') ? k : `amazon-${k}`);

/** Each span's district (CITY.md 3.4). */
export function spanDistrict(sp: SpanDef): DistrictId {
  if (sp.route === 'amazon-varzea') return 'lagoon';
  if (sp.dress === 'stone-viaduct') return 'causeway';
  if (sp.from >= 2000) return 'plateau';
  if (sp.from < 1000) return 'creek';
  return 'stair';
}

/** 8.1's measured LOD 0 / 1 triangles, which the built spans hold to within 10 %. */
export const SPAN_TRIS: Record<string, [number, number]> = {
  'amazon-canopy:780': [1110, 282],
  'amazon-canopy:1178': [3836, 1220],
  'amazon-canopy:1290': [4152, 1416],
  'amazon-canopy:1385': [2560, 728],
  'amazon-canopy:1450': [5480, 1936],
  'amazon-canopy:2076': [1002, 270],
  'amazon-canopy:2732': [1020, 708],
  'amazon-varzea:1207': [3700, 900],
};

const deckW = (track: Track, i: number) => 2 * (track.halfW[i] + track.shoulder);

/** Bents every `step` m from a span's start; the bent stands on the lowest ground across the deck and
 *  never in the river (ground under 0.3 m). */
function bents(kit: Kit, track: Track, from: number, to: number, step: number, lod: Lod, off = step / 2, walers = true) {
  const m = new THREE.Matrix4();
  for (let s = from + off; s < to; s += step) {
    const i = sampleAt(track, s);
    const w = deckW(track, i);
    const g = groundUnder(track, i, w / 2);
    if (g < 0.3) continue;
    const h = track.y[i] - 1.3 - g + 0.4;
    if (h < 1.2) continue;
    trestleBent(kit, h, w, lod, frameAt(track, i, m), walers);
  }
}

/** Stringer logs along a span, one pair per `every` samples. */
function deckStringers(kit: Kit, track: Track, from: number, to: number, every: number, sides: number) {
  const m = new THREE.Matrix4();
  const i0 = sampleAt(track, from), i1 = sampleAt(track, to);
  for (let i = i0; i < i1; i += every) {
    const n = Math.min(every, i1 - i);
    stringers(kit, track.halfW[i] + track.shoulder, track.ds * n, sides, frameAt(track, i, m).multiply(SHIFT.makeTranslation(0, 0, -track.ds * n / 2)));
  }
}

/** Cross-beams under the deck, one per `every` samples. */
function crossBeams(kit: Kit, track: Track, from: number, to: number, every: number) {
  const m = new THREE.Matrix4();
  const i0 = sampleAt(track, from), i1 = sampleAt(track, to);
  for (let i = i0; i <= i1; i += every) {
    const half = track.halfW[i] + track.shoulder;
    put(kit, 'solid', boxG(2 * half + 0.3, 0.22, 0.28, 0, -1.45, 0), COL.log, CELLS.log(), frameAt(track, i, m));
  }
}
const SHIFT = new THREE.Matrix4();

/** How a span's ropes are drawn at a LOD: points along each rope, its sides, a hanger every n points
 *  (0 for none). */
interface RopeCfg { steps: number; sides: number; hangEvery: number }

/** Cross-beams under the deck (one per `every` samples) and four ropes hanging between the span's
 *  ends with a `dip`, hangers up to the beams: the stress ribbon. (The solid material has no sway, so
 *  the ropes hang still: CITY.md 8.1's rope sway waits for a sway weight in amz-solid.) */
function ropeRibbon(kit: Kit, track: Track, from: number, to: number, dip: number, cfg: RopeCfg) {
  const i0 = sampleAt(track, from), i1 = sampleAt(track, to);
  const { steps, sides, hangEvery } = cfg;
  const half = track.halfW[i0] + track.shoulder;
  for (const f of [-1, -0.62, 0.62, 1]) {
    const lat = f * (half - 0.6);
    const path: THREE.Vector3[] = [], ts: number[] = [];
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, i = Math.round(i0 + (i1 - i0) * t);
      const p = track.pointAt(i, lat);
      path.push(V(p.x, p.y - 1.6 - dip * 4 * t * (1 - t), p.z));
      ts.push(t);
    }
    put(kit, 'solid', tubeG(path, 0.16, sides), COL.rope, CELLS.rope());
    if (hangEvery > 0) {
      for (let k = hangEvery; k < steps; k += hangEvery) {
        const p = path[k], top = track.pointAt(Math.round(i0 + (i1 - i0) * ts[k]), lat);
        if (top.y - 1.5 - p.y < 0.3) continue;
        put(kit, 'solid', tubeG([p, V(p.x, top.y - 1.5, p.z)], 0.05, 3), COL.ropeDark, CELLS.rope());
      }
    }
  }
}

/** A rope's anchor beside the road at a span's end: an A-frame of logs and four stakes, below deck
 *  level, 4 m beyond the corridor. */
function anchor(kit: Kit, track: Track, s: number, dir: 1 | -1, lod: Lod) {
  const i = sampleAt(track, s - dir * 6);
  const half = track.halfW[i] + track.shoulder;
  for (const side of [-1, 1]) {
    const p = track.pointAt(i, side * (half + 4.6));
    const g = track.def.land.height(p.x, p.z);
    if (g < 0.3 || g > track.y[i] - 1.4) continue;
    const top = Math.min(track.y[i] - 1.4, g + 3);
    const m = new THREE.Matrix4().makeTranslation(p.x, 0, p.z);
    put(kit, 'solid', tubeG([V(-0.9, g - 0.3, 0), V(0, top, 0)], 0.2, lod === 0 ? 5 : 4), COL.log, CELLS.log(), m);
    put(kit, 'solid', tubeG([V(0.9, g - 0.3, 0), V(0, top, 0)], 0.2, lod === 0 ? 5 : 4), COL.log, CELLS.log(), m);
    if (lod === 0) for (let k = 0; k < 4; k++) put(kit, 'solid', cylG(0.1, 0.12, 0.9, 4, (k - 1.5) * 0.6, g - 0.2, -dir * 1.5), COL.log, CELLS.log(), m);
  }
}

/** A canopy tree standing beside a span: a kapok-bark lathe trunk, small buttress fins, a crown of
 *  blobs; for the tree platforms a ring platform 1.8 m under the deck; for Brink Bridge a log collar
 *  1 m under it, where the ropes tie on. World coordinates. */
function spanTree(kit: Kit, x: number, gy: number, z: number, r: number, h: number, deckY: number, lod: Lod, ring: boolean, seed: number, away: [number, number]) {
  const R = rng(seed);
  const seg = lod === 0 ? 10 : 6;
  const trunk = new THREE.LatheGeometry([
    new THREE.Vector2(r * 1.5, -1), new THREE.Vector2(r * 1.05, 2), new THREE.Vector2(r, h * 0.3),
    new THREE.Vector2(r * 0.75, h * 0.85), new THREE.Vector2(r * 0.5, h),
  ], seg).translate(x, gy, z);
  put(kit, 'solid', trunk, COL.kapok, CELLS.kapok());
  if (lod === 0) {
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + R();
      const fx = Math.cos(a), fz = Math.sin(a);
      const fin = tubeG([V(x + fx * r * 0.8, gy + 3.5, z + fz * r * 0.8), V(x + fx * (r + 2.5), gy + 1, z + fz * (r + 2.5)), V(x + fx * (r + 4), gy - 0.3, z + fz * (r + 4))], [0.7, 0.45, 0.2], 4);
      put(kit, 'solid', fin, COL.kapokDark, CELLS.kapok());
    }
  }
  if (ring) {
    const y = deckY - 1.8;
    const plat = new THREE.CylinderGeometry(5.5, 5.5, 0.3, 8, 1, false).translate(x, y - 0.15, z);
    put(kit, 'solid', plat, COL.plank, CELLS.plank());
    if (lod === 0) for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      put(kit, 'solid', tubeG([V(x + Math.cos(a) * r, y - 2.2, z + Math.sin(a) * r), V(x + Math.cos(a) * 5.3, y - 0.35, z + Math.sin(a) * 5.3)], 0.14, 4), COL.log, CELLS.log());
    }
  } else {
    put(kit, 'solid', new THREE.TorusGeometry(r + 0.25, 0.35, 4, seg).rotateX(Math.PI / 2).translate(x, deckY - 1.0, z), COL.log, CELLS.log());
  }
  // the crown: a cluster of blobs above the trunk, leaning away from the road so none hangs over it
  const cx = x + away[0] * 4, cz = z + away[1] * 4;
  const n = lod === 0 ? 3 : 2;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + R(), d = k === 0 ? 0 : 3 + R() * 2;
    put(kit, 'leaf', blobG(lod === 0 ? 1 : 0, [5 + R() * 2, 3 + R(), 5 + R() * 2], [cx + Math.cos(a) * d, gy + h + 1 + R() * 2, cz + Math.sin(a) * d], 0.3), k === 0 ? COL.crownTop : COL.crown, CELLS.crownFill(), undefined, 0.3);
  }
}

/** The unit direction in plan from a road sample out to (x, z). */
function awayFrom(track: Track, i: number, x: number, z: number): [number, number] {
  const dx = x - track.x[i], dz = z - track.z[i], l = Math.hypot(dx, dz) || 1;
  return [dx / l, dz / l];
}

/** Two raking struts from a platform ring to the deck's cross-beams. */
function struts(kit: Kit, track: Track, x: number, z: number, deckY: number, lod: Lod) {
  if (lod > 0) return;
  const i = track.nearestGlobal(x, z, deckY);
  for (const ds of [-3, 3]) {
    const j = track.idx(i + ds);
    const p = track.pointAt(j, 0);
    const toward = Math.sign((x - p.x) * track.rx[j] + (z - p.z) * track.rz[j]) || 1;
    const q = track.pointAt(j, toward * (track.halfW[j] + track.shoulder - 0.5));
    put(kit, 'solid', tubeG([V(x + (q.x - x) * 0.4, deckY - 2.0, z + (q.z - z) * 0.4), V(q.x, q.y - 1.5, q.z)], 0.18, 4), COL.log, CELLS.log());
  }
}

/** Builds one span's dress at a LOD (LOD 2 is LOD 1: the spans keep it). The knobs hold each span to
 *  8.1's measured triangles (SPAN_TRIS). */
export function buildSpan(kit: Kit, track: Track, sp: SpanDef, lod: Lod) {
  const l = (lod === 2 ? 1 : lod) as Lod;
  const near = l === 0;
  switch (sp.dress) {
    case 'rope-plank': {
      if (sp.from < 2000) {
        // Caiman Crossing: two log trestles at the banks, ropes hanging under the deck between them
        deckStringers(kit, track, sp.from, sp.to, near ? 1 : 4, near ? 6 : 4);
        crossBeams(kit, track, sp.from, sp.to, near ? 2 : 4);
        // the two bents stand on each bank: the first dry sample in from each end
        for (const [s0, dir] of [[sp.from + 3, 1], [sp.to - 3, -1]] as const) {
          for (let s = s0; Math.abs(s - s0) <= 14; s += dir * 2) {
            const i = sampleAt(track, s);
            if (groundUnder(track, i, deckW(track, i) / 2) < 0.3) continue;
            bents(kit, track, s, s + 1, 8, l, 0);
            break;
          }
        }
        ropeRibbon(kit, track, sp.from + 3, sp.to - 3, 1.2, near ? { steps: 8, sides: 5, hangEvery: 2 } : { steps: 4, sides: 3, hangEvery: 0 });
        if (near) { anchor(kit, track, sp.from, -1, l); anchor(kit, track, sp.to, 1, l); }
      } else {
        // Brink Bridge: between the two anchor trees (their own part), ropes tied to their collars
        deckStringers(kit, track, sp.from, sp.to, near ? 1 : 3, near ? 6 : 4);
        crossBeams(kit, track, sp.from, sp.to, near ? 1 : 3);
        ropeRibbon(kit, track, sp.from, sp.to, 1.2, near ? { steps: 8, sides: 5, hangEvery: 2 } : { steps: 4, sides: 3, hangEvery: 0 });
      }
      break;
    }
    case 'trestle':
      deckStringers(kit, track, sp.from, sp.to, near ? 1 : 2, near ? 8 : 4);
      if (near) crossBeams(kit, track, sp.from, sp.to, 2);
      bents(kit, track, sp.from, sp.to, 8, l);
      break;
    case 'tree-platforms': {
      deckStringers(kit, track, sp.from, sp.to, near ? 2 : 4, near ? 6 : 4);
      bents(kit, track, sp.from, sp.to, 8, l, 4, near);
      PLATFORM_TRUNKS.forEach((t, k) => {
        const i = track.nearestGlobal(t.x, t.z);
        const deckY = track.y[i];
        const gy = track.def.land.height(t.x, t.z);
        spanTree(kit, t.x, gy, t.z, t.r, 35 + 5 * k, deckY, l, true, 20 + k, awayFrom(track, i, t.x, t.z));
        struts(kit, track, t.x, t.z, deckY, l);
      });
      break;
    }
    case 'rope-span':
      deckStringers(kit, track, sp.from, sp.to, near ? 1 : 2, near ? 6 : 4);
      crossBeams(kit, track, sp.from, sp.to, near ? 1 : 2);
      ropeRibbon(kit, track, sp.from, sp.to, 4.5, near ? { steps: 24, sides: 5, hangEvery: 2 } : { steps: 8, sides: 3, hangEvery: 0 });
      anchor(kit, track, sp.to, 1, l);
      break;
    case 'stone-viaduct': {
      const m = new THREE.Matrix4(), sh = new THREE.Matrix4();
      for (let s = sp.from + 8; s < sp.to; s += 16) {
        const i = sampleAt(track, s);
        const w = deckW(track, i) + 0.4;
        const g = groundUnder(track, i, w / 2);
        const h = track.y[i] - g;
        if (h < 2) continue;
        // sheared with the road's grade, so the module's top follows the deck
        const grade = (track.y[track.idx(i + 2)] - track.y[track.idx(i - 2)]) / (4 * track.ds);
        sh.set(1, 0, 0, 0, 0, 1, -grade, 0, 0, 0, 1, 0, 0, 0, 0, 1); // local z runs backward
        viaductModule(kit, h + 0.5, w, l, frameAt(track, i, m).multiply(sh));
      }
      break;
    }
    case 'boardwalk': {
      const i0 = sampleAt(track, sp.from), i1 = sampleAt(track, sp.to);
      const m = new THREE.Matrix4();
      const step = near ? 2 : 4; // a row every 4 m (2 samples), every 8 m at LOD 1
      for (let i = i0; i <= i1; i += step) {
        frameAt(track, i, m);
        const half = track.halfW[i] + track.shoulder;
        const lats = l === 0 ? [-half + 0.6, 0, half - 0.6] : [-half + 0.6, half - 0.6];
        for (const lat of lats) {
          const p = track.pointAt(i, lat);
          const g = Math.max(track.def.land.height(p.x, p.z), -1.5);
          const h = p.y - 1.3 - g;
          if (h < 0.3) continue;
          put(kit, 'solid', cylG(0.17, 0.2, h + 0.4, 4, lat, -1.3 - h - 0.4, 0), COL.log, CELLS.log(), m);
        }
        if (near) put(kit, 'solid', boxG(2 * half + 0.4, 0.25, 0.3, 0, -1.45, 0), COL.log, CELLS.log(), m);
      }
      // fascia beams down both edges, one per 16 m (32 m at LOD 1)
      const fStep = near ? 8 : 16;
      for (let i = i0; i < i1; i += fStep) {
        const n = Math.min(fStep, i1 - i);
        frameAt(track, i + Math.floor(n / 2), m);
        const half = track.halfW[i] + track.shoulder;
        for (const s of [-1, 1]) put(kit, 'solid', boxG(0.3, 0.35, n * track.ds + 0.4, s * (half + 0.1), -1.2, (n % 2) * track.ds / 2), COL.plankOld, CELLS.log(), m);
      }
      break;
    }
  }
}

/** The dressed spans as district parts (one per span, kept at LOD 1 in the distance). */
export function spans(): Part[] {
  const brink = spanDefs().find((d) => d.dress === 'rope-plank' && d.from >= 2000);
  const anchors: Part[] = brink ? [{
    id: 'brink-anchors',
    district: 'plateau',
    cls: 'large',
    routes: [brink.route],
    keepLod1: true,
    build(lod: Lod, kit: Kit, track: Track) {
      if (track.def.id !== brink.route) return;
      const deckY = track.y[sampleAt(track, (brink.from + brink.to) / 2)];
      BRINK_ANCHORS.forEach((a, k) => spanTree(kit, a.x, a.y, a.z, a.r, a.height, deckY, (lod === 2 ? 1 : lod) as Lod, false, 40 + k, awayFrom(track, track.nearestGlobal(a.x, a.z), a.x, a.z)));
    },
  }] : [];
  return [...anchors, ...spanDefs().map((sp): Part => ({
    id: `span-${sp.route}-${sp.from}`,
    district: spanDistrict(sp),
    cls: 'large',
    routes: [sp.route],
    keepLod1: true,
    build(lod: Lod, kit: Kit, track: Track) {
      if (track.def.id !== sp.route) return;
      buildSpan(kit, track, sp, lod);
    },
  }))];
}
