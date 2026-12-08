// The Traforo Capitolino (P4, CITY.md 4.4, LAYOUT 3.4, LANDMARKS 4.5 and 7.8): the tube under the
// Capitoline, its two portals and the lid that closes the hill over the engine's open cut.
//   parts():  the north portal (a g1 part) and the south portal (a g5 part): rusticated travertine
//             facades 34 x 14 m set into the hill, their openings the tube's own segmental section.
//   extras(): the tube (its own mesh in romeStone, with the day's darkness baked into its vertex
//             colours and a lamp at each springing every 12 m) and the lid (a 2 m grid painted with
//             the ground's paint, 1 draw + 1 shadow draw), which carries the replay cameras' bands.
// The tube's walls stand 10.1 m from the centre line, or 0.7 m behind the barrier line where the
// road is wider than its design width (the concrete barrier's back face is 0.62 m behind its line),
// so no car and no barrier ever passes through them.
//
// Winding: romeStone culls back faces. Every face here is wound to face its viewer: the tube's
// bands face the centre line, `reveal` (which faces into the wall) is flipped, and the checks in
// verify/g5tunnel.ts measure it.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Land } from '../../types';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { BandLike } from '../../../game/tvCams';
import { createTerrainMaterial } from '../../../world/terrainMesh';
import { TUNNEL } from '../places';
import type { GroupPart, PartContext } from './groups';
import { romeStone } from './stone';
import { Kit, V, archOutline, boxFaces, cyl, face, grid, kitGeometry, quad, reveal, sbox, shade, sphere } from './geo';

/** reverse every triangle's winding (in place); normals are left as they are */
export function flip<T extends THREE.BufferGeometry>(g: T): T {
  if (g.index) {
    const a = g.index.array as Uint16Array | Uint32Array;
    for (let i = 0; i + 2 < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; }
    g.index.needsUpdate = true;
    return g;
  }
  for (const name of Object.keys(g.attributes)) {
    const at = g.getAttribute(name) as THREE.BufferAttribute, s = at.itemSize, arr = at.array as Float32Array;
    for (let i = 0; i + 2 < at.count; i += 3) for (let c = 0; c < s; c++) {
      const p = (i + 1) * s + c, q = (i + 2) * s + c, t = arr[p]; arr[p] = arr[q]; arr[q] = t;
    }
    at.needsUpdate = true;
  }
  return g;
}

// ---------- the tube's frame along the road ----------

/** The tunnel's span (m along this track) for the track's route. */
export function tunnelSpan(track: Track): { from: number; to: number } {
  return track.def.id === 'rome-trionfi' ? TUNNEL.trionfi : TUNNEL.anello;
}
/** The lid's span (m along this track). */
export function lidSpan(track: Track): { from: number; to: number } {
  return track.def.id === 'rome-trionfi' ? TUNNEL.lid.trionfi : TUNNEL.lid.anello;
}

/** The walls keep this far behind the barrier line where the road is wider than its design width. */
export const WALL_BEHIND = 0.7;
/** The tube's shell is this thick (the outer wall at about 10.7 m). */
export const SHELL = 0.6;
const DADO = 1.4;
/** metres of s between the tube's rings */
export const TUBE_STEP = 2;

/** The wall's lower bound at sample i: TUNNEL.innerHalf, or the barrier line plus WALL_BEHIND. */
export function wallRaw(track: Track, i: number) {
  return Math.max(TUNNEL.innerHalf, track.wallOffset(track.idx(i)) + WALL_BEHIND);
}

/** Per-sample wall half widths round the span: a running max then a running mean, so the wall
 *  never comes inside wallRaw and has no kinks. Keyed by sample index. */
const wallCache = new WeakMap<Track, Map<number, number>>();
function wallTable(track: Track) {
  let m = wallCache.get(track);
  if (m) return m;
  m = new Map();
  const { from, to } = tunnelSpan(track);
  const i0 = Math.floor(from / track.ds) - 12, i1 = Math.ceil(to / track.ds) + 12;
  const mx = new Map<number, number>();
  for (let i = i0 - 4; i <= i1 + 4; i++) {
    let v = 0;
    for (let k = -4; k <= 4; k++) v = Math.max(v, wallRaw(track, i + k));
    mx.set(i, v);
  }
  for (let i = i0; i <= i1; i++) {
    let v = 0;
    for (let k = -3; k <= 3; k++) v += mx.get(i + k)!;
    m.set(i, v / 7);
  }
  wallCache.set(track, m);
  return m;
}

export interface TubeFrame {
  s: number;
  x: number; z: number; y: number;
  tx: number; tz: number; rx: number; rz: number;
  bank: number;
  /** the inner wall's distance from the centre line */
  w: number;
}

/** The road's frame at s (interpolated between samples). */
export function frameAt(track: Track, s: number): TubeFrame {
  const u = s / track.ds, a0 = Math.floor(u), f = u - a0;
  const a = track.idx(a0), b = track.idx(a0 + 1);
  const L = (p: Float32Array) => p[a] + (p[b] - p[a]) * f;
  let tx = L(track.tx), tz = L(track.tz);
  const l = Math.hypot(tx, tz) || 1;
  tx /= l; tz /= l;
  const tab = wallTable(track);
  const wa = tab.get(a0) ?? wallRaw(track, a0), wb = tab.get(a0 + 1) ?? wallRaw(track, a0 + 1);
  return { s, x: L(track.x), z: L(track.z), y: L(track.y), tx, tz, rx: -tz, rz: tx, bank: L(track.bank), w: wa + (wb - wa) * f };
}

/** The tube's rings, every TUBE_STEP metres over the span (both ends included). */
export function tubeFrames(track: Track): TubeFrame[] {
  const { from, to } = tunnelSpan(track);
  const n = Math.max(1, Math.round((to - from) / TUBE_STEP));
  const out: TubeFrame[] = [];
  for (let k = 0; k <= n; k++) out.push(frameAt(track, from + ((to - from) * k) / n));
  return out;
}

/** The vault's inner surface above the road's centre height at lateral `lat` (|lat| <= w): a
 *  segmental arch from the springing (4.5 m) to the crown (9.0 m), chord 2w. */
export function vaultRel(w: number, lat: number) {
  const H = TUNNEL.crown - TUNNEL.springing;
  const r = (H * H + w * w) / (2 * H), cy = TUNNEL.crown - r;
  const l = Math.min(Math.abs(lat), w);
  return cy + Math.sqrt(Math.max(0, r * r - l * l));
}
/** The shell's outer skin above the road's centre height at lateral `lat`; -Infinity outside it. */
export function outerSkinRel(w: number, lat: number) {
  if (Math.abs(lat) > w + SHELL) return -Infinity;
  return vaultRel(w, lat) + SHELL;
}

/** Track s and lateral offset of a world point (hint: a sample index nearby, or none). */
export function sAt(track: Track, x: number, z: number, hint?: number) {
  let i = hint === undefined ? -1 : track.nearestLocal(x, z, hint, 10);
  // a hint left behind (a jump to another stretch) falls back to the whole road
  if (i < 0 || Math.hypot(x - track.x[i], z - track.z[i]) > 40) i = track.nearestGlobal(x, z);
  const p = track.project(x, z, i);
  return { s: (p.a + p.f) * track.ds, lat: p.lat, i };
}

// ---------- the tube (an extra: its own mesh) ----------

const CONCRETE = '#BDB6A8';
const VAULT = '#9b958a';

/** The tube's kit in world space: the dado, the walls and the vault as ruled bands between rings
 *  (each wound to face the centre line), and a lamp at each springing every 12 m. */
export function tubeKit(track: Track): Kit {
  const F = tubeFrames(track);
  const k = new Kit('tube');
  const at = (f: TubeFrame, lat: number, dy: number) => V(f.x + f.rx * lat, f.y + dy, f.z + f.rz * lat);
  const base = (f: TubeFrame, lat: number) => -Math.tan(f.bank) * lat - 0.5;
  // a profile running left to right over the top (up the left wall, down the right) faces inward:
  // grid's normal is (next ring - here) x (next point - here) = T x profile
  const side = (f: TubeFrame, sd: 1 | -1, y0: number, y1: number) => {
    const a = at(f, sd * f.w, y0), b = at(f, sd * f.w, y1);
    return sd < 0 ? [a, b] : [b, a];
  };
  for (const sd of [-1, 1] as const) {
    k.add(grid(F.map((f) => side(f, sd, base(f, sd * f.w), DADO))), 'trav', '#e2d6bc');
    k.add(grid(F.map((f) => side(f, sd, DADO, TUNNEL.springing))), 'stucco', CONCRETE);
  }
  const N = 10;
  k.add(grid(F.map((f) => archOutline(2 * f.w, TUNNEL.springing, TUNNEL.springing, N, TUNNEL.crown - TUNNEL.springing).map(([lat, dy]) => at(f, lat, dy)))), 'stucco', VAULT);
  // the lamps: a short bar under the springing on both walls, every 12 m
  const { from, to } = tunnelSpan(track);
  for (let s = from + TUNNEL.lampEvery / 2; s <= to - 3; s += TUNNEL.lampEvery) {
    const f = frameAt(track, s);
    for (const sd of [-1, 1]) {
      const g = sbox(0.28, 0.3, 1.8, 0, -0.15, 0);
      const lat = sd * (f.w - 0.14);
      // across, up, back along the road: a proper rotation (det +1), so the box stays outward
      const m = new THREE.Matrix4().makeBasis(V(f.rx, 0, f.rz), V(0, 1, 0), V(-f.tx, 0, -f.tz));
      m.setPosition(f.x + f.rx * lat, f.y + TUNNEL.springing - 0.35, f.z + f.rz * lat);
      k.add(g.applyMatrix4(m), 'lamp', '#ffffff', 1);
    }
  }
  return k;
}

/** The day's darkness: 0.45 from 12 m inside each portal, ramping to 1 at the portal. */
export function darkness(track: Track, s: number) {
  const { from, to } = tunnelSpan(track);
  const d = Math.max(0, Math.min(s - from, to - s));
  return d >= 12 ? 0.45 : 1 - (0.55 * d) / 12;
}

/** Bake the darkness into the vertex colours (glowing lamps untouched). */
function bakeDarkness(track: Track, g: THREE.BufferGeometry) {
  const P = g.getAttribute('position'), C = g.getAttribute('color'), G = g.getAttribute('aGlow');
  let hint: number | undefined;
  for (let v = 0; v < P.count; v++) {
    if (G.getX(v) > 0.5) continue;
    const q = sAt(track, P.getX(v), P.getZ(v), hint);
    hint = q.i;
    const k = darkness(track, q.s);
    C.setXYZ(v, C.getX(v) * k, C.getY(v) * k, C.getZ(v) * k);
  }
  C.needsUpdate = true;
}

/** The tube's geometry (romeStone's attributes), darkness baked. */
export function tubeGeometry(track: Track): THREE.BufferGeometry {
  const g = kitGeometry(tubeKit(track))!;
  bakeDarkness(track, g);
  return g;
}

// ---------- the lid (an extra: ground paint over the cut) ----------

/** The lid's geometry: a 2 m world grid over the lid's span out to +/-35 m, its vertices on the
 *  natural ground + 0.15 wherever the carved ground is more than 0.3 m below the natural ground
 *  (never less than 0.35 m over the shell), and a skirt from every free edge to 0.6 m below the
 *  carved ground (over the tube, only down into the shell, so it never hangs into the tube).
 *  Attributes: position, normal, color, aKind (the terrain material's veg, rock, tone). The first
 *  `userData.top` vertices are the top faces, the rest the skirts. */
export function lidGeometry(track: Track): THREE.BufferGeometry {
  const land = track.def.land;
  const { from, to } = lidSpan(track);
  const span = tunnelSpan(track);
  const half = TUNNEL.lid.half, step = TUNNEL.lid.grid;
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let s = from; s <= to; s += 4) {
    const f = frameAt(track, s);
    x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); z0 = Math.min(z0, f.z); z1 = Math.max(z1, f.z);
  }
  x0 = Math.floor((x0 - half - 4) / step) * step; z0 = Math.floor((z0 - half - 4) / step) * step;
  const NX = Math.ceil((x1 + half + 4 - x0) / step) + 1, NZ = Math.ceil((z1 + half + 4 - z0) / step) + 1;
  const ok = new Uint8Array(NX * NZ);
  const Y = new Float32Array(NX * NZ), B = new Float32Array(NX * NZ), RD = new Float32Array(NX * NZ);
  for (let j = 0; j < NZ; j++) {
    let hint: number | undefined;
    for (let i = 0; i < NX; i++) {
      const x = x0 + i * step, z = z0 + j * step, v = j * NX + i;
      const q = sAt(track, x, z, hint);
      // trust the local search only while it stays near the tunnel
      hint = q.s > span.from - 60 && q.s < span.to + 60 ? q.i : undefined;
      if (q.s < from || q.s > to || Math.abs(q.lat) > half) continue;
      const nat = land.height(x, z), carved = track.terrainHeight(x, z, q.i);
      if (!(carved < nat - 0.3)) continue;
      const f = frameAt(track, q.s);
      ok[v] = 1;
      Y[v] = Math.max(nat + 0.15, f.y + outerSkinRel(f.w, q.lat) + 0.35);
      B[v] = Math.abs(q.lat) <= f.w + SHELL + 0.5 ? Math.max(carved - 0.6, f.y + vaultRel(f.w, q.lat) + 0.2) : carved - 0.6;
      RD[v] = Math.max(0, Math.abs(q.lat) - track.halfW[q.i] - track.shoulder);
    }
  }
  const cell = (i: number, j: number) => i >= 0 && j >= 0 && i < NX - 1 && j < NZ - 1 && !!ok[j * NX + i] && !!ok[j * NX + i + 1] && !!ok[(j + 1) * NX + i] && !!ok[(j + 1) * NX + i + 1];
  const pos: number[] = [], nor: number[] = [], col: number[] = [], knd: number[] = [];
  const gs = { r: 0, g: 0, b: 0, veg: 0, rock: 0, tone: 0 };
  const theme = track.def.theme;
  const nrm = (x: number, z: number) => {
    const e = 1;
    const nx = land.height(x - e, z) - land.height(x + e, z), nz = land.height(x, z - e) - land.height(x, z + e);
    const l = Math.hypot(nx, 2 * e, nz);
    return [nx / l, (2 * e) / l, nz / l];
  };
  const put = (i: number, j: number, bottom: boolean, n?: number[]) => {
    const v = j * NX + i, x = x0 + i * step, z = z0 + j * step;
    const nn = n ?? nrm(x, z);
    const y = bottom ? B[v] : Y[v];
    land.ground(x, z, y, n ? 0.3 : nn[1], RD[v], theme, gs);
    pos.push(x, y, z); nor.push(nn[0], nn[1], nn[2]); col.push(gs.r, gs.g, gs.b); knd.push(gs.veg, gs.rock, gs.tone);
  };
  // the top: two triangles a cell, wound to face up
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
    if (!cell(i, j)) continue;
    put(i, j, false); put(i, j + 1, false); put(i + 1, j + 1, false);
    put(i, j, false); put(i + 1, j + 1, false); put(i + 1, j, false);
  }
  const top = pos.length / 3;
  // the skirts on free edges, both windings (seen from either side)
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
    if (!cell(i, j)) continue;
    const edges: [number, number, number, number, number, number][] = [
      [i, j, i + 1, j, i, j - 1], [i + 1, j, i + 1, j + 1, i + 1, j], [i + 1, j + 1, i, j + 1, i, j + 1], [i, j + 1, i, j, i - 1, j],
    ];
    for (const [ai, aj, bi, bj, ni, nj] of edges) {
      if (cell(ni, nj)) continue;
      // (top a, bottom a, top b) faces (-dz, 0, dx) for an edge a → b
      const n = [-(bj - aj), 0, bi - ai];
      const m = [-n[0], 0, -n[2]];
      put(ai, aj, false, n); put(ai, aj, true, n); put(bi, bj, false, n);
      put(bi, bj, false, n); put(ai, aj, true, n); put(bi, bj, true, n);
      put(ai, aj, false, m); put(bi, bj, false, m); put(ai, aj, true, m);
      put(bi, bj, false, m); put(bi, bj, true, m); put(ai, aj, true, m);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aKind', new THREE.Float32BufferAttribute(knd, 3));
  g.userData.top = top;
  g.computeBoundingSphere();
  return g;
}

// ---------- replay cameras ----------

/** Circles the replay cameras can't see through or stand in (CITY.md 4.4 item 4): radius 7 m every
 *  6 m of s over the tube's span, centred 16 m and 28 m either side, from the road's y - 1 to the
 *  natural ground + 1; and over the vault (radius 9 m on the centre line, from just above the
 *  shell's crown), so no high camera sees down through the hill into the tube. */
export function tunnelBands(track: Track): BandLike[] {
  const land = track.def.land;
  const { from, to } = tunnelSpan(track);
  const out: BandLike[] = [];
  const top = (x: number, z: number, r: number) => {
    let h = land.height(x, z);
    for (let a = 0; a < 8; a++) h = Math.max(h, land.height(x + r * Math.cos((a * Math.PI) / 4), z + r * Math.sin((a * Math.PI) / 4)));
    return h + 1;
  };
  for (let s = from; s < to + 3; s += 6) {
    const f = frameAt(track, Math.min(s, to));
    for (const sd of [-1, 1]) for (const off of [16, 28]) {
      const x = f.x + f.rx * sd * off, z = f.z + f.rz * sd * off;
      out.push({ x, z, r: 7, y0: f.y - 1, y1: top(x, z, 7) });
    }
    out.push({ x: f.x, z: f.z, r: 9, y0: f.y + TUNNEL.crown + SHELL + 0.1, y1: top(f.x, f.z, 9) });
  }
  return out;
}

// ---------- extras ----------

/** The tube and the lid (CITY.md 4.4). The lid's extra carries the replay bands. */
export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const tubeGeo = tubeGeometry(track);
  const tube = new THREE.Mesh(tubeGeo, romeStone());
  tube.name = 'rome-tube';
  tube.castShadow = false;
  tube.receiveShadow = true;
  tube.matrixAutoUpdate = false;
  tube.updateMatrix();

  const lidGeo = lidGeometry(track);
  const lidMat = createTerrainMaterial();
  const lid = new THREE.Mesh(lidGeo, lidMat);
  lid.name = 'rome-lid';
  lid.castShadow = ctx.shadows;
  lid.receiveShadow = true;
  lid.matrixAutoUpdate = false;
  lid.updateMatrix();

  return [
    { object: tube, dispose() { tubeGeo.dispose(); } },
    {
      object: lid,
      bands: tunnelBands(track),
      setShadows(on) { lid.castShadow = on; },
      dispose() { lidGeo.dispose(); lidMat.dispose(); },
    },
  ];
}

// ---------- the portals (group parts) ----------

/** The portal's frame: its ring, the outward direction (away from the tube) and the across
 *  direction (across, up and outward are right-handed). */
export function portalFrame(track: Track, which: 'south' | 'north') {
  const { from, to } = tunnelSpan(track);
  const f = frameAt(track, which === 'south' ? from : to);
  const sg = which === 'south' ? -1 : 1;
  const ox = f.tx * sg, oz = f.tz * sg;
  return { f, ox, oz, ex: oz, ez: -ox };
}

/** The opening frames the tube by this much: no portal face shares the tube's surfaces. */
export const PORTAL_INSET = 0.12;

/** A portal facade (LANDMARKS 4.1, 7.8): rusticated travertine, 34 m wide and 14 m tall, its
 *  opening the tube's section, voussoirs and keystone, pilasters, a cornice, ivy, and an umbrella
 *  pine on the hill above. Built in a local frame (x across, y up from the road, z outward, the
 *  facade at z = 0) and set in world space on the portal's ring. A box 6 m deep runs back into the
 *  hill behind it, so the cut between the portal and the lid stays hidden. */
export function portalKit(track: Track, land: Land, which: 'south' | 'north', lod: 0 | 1 | 2): Kit {
  const { f, ox, oz, ex, ez } = portalFrame(track, which);
  const W = TUNNEL.portal.w / 2, H = TUNNEL.portal.h, D = 6, foot = -1.2;
  const w = f.w - PORTAL_INSET;
  const rise = TUNNEL.crown - PORTAL_INSET - TUNNEL.springing;
  const segs = lod === 0 ? 12 : 6;
  const k = new Kit('portal-' + which);
  const hole = archOutline(2 * w, foot, TUNNEL.springing, segs, rise);
  const corn = H - 1.3;
  // the facade (facing out), with its opening down to the road
  const outer: [number, number][] = [[-W, foot], [hole[0][0], foot], ...hole.slice(1, -1), [hole[hole.length - 1][0], foot], [W, foot], [W, corn], [-W, corn]];
  k.add(face(outer), 'rustic', '#f2e8d6');
  if (lod === 0) k.add(flip(reveal(hole, 0, -0.6)), 'trav', '#d8cbb0');
  // the box into the hill: its top, its sides and its back (holed like the facade, facing the hill)
  k.add(face(outer).rotateY(Math.PI).translate(0, 0, -D), 'tuff', '#9a8466');
  k.add(quad(V(-W, H, 0), V(W, H, 0), V(W, H, -D), V(-W, H, -D)), 'trav', '#cfc2a4');
  if (lod < 2) {
    k.add(quad(V(W, foot, 0), V(W, foot, -D), V(W, H, -D), V(W, H, 0)), 'tuff', '#9a8466');
    k.add(quad(V(-W, foot, -D), V(-W, foot, 0), V(-W, H, 0), V(-W, H, -D)), 'tuff', '#9a8466');
  }
  // the cornice and attic band, projecting 0.8 m
  k.add(boxFaces(2 * W + 1.2, H - corn, 1.0, '+x-x+y-y+z', 0, corn, 0.3), 'trav', '#efe4cc');
  if (lod === 0) {
    // voussoirs over the arch: a projecting ring of blocks, the keystone taller
    const ring = 1.5;
    const R = (rise * rise + w * w) / (2 * rise), cy = TUNNEL.springing + rise - R;
    const nb = lod === 0 ? 15 : 9;
    const a0 = Math.atan2(TUNNEL.springing - cy, -w), a1 = Math.atan2(TUNNEL.springing - cy, w);
    const dz = 0.3;
    for (let b = 0; b < nb; b++) {
      const t0 = a0 + ((a1 - a0) * b) / nb, t1 = a0 + ((a1 - a0) * (b + 1)) / nb;
      const r1 = R + ring + (b === (nb - 1) / 2 ? 0.8 : 0);
      const p = (r: number, t: number, z: number) => V(r * Math.cos(t), cy + r * Math.sin(t), z);
      const tint = b % 2 ? '#e8dcc4' : '#f2e9d8';
      // the front (+z) and the outer edge (outward from the arch)
      k.add(quad(p(R, t0, dz), p(R, t1, dz), p(r1, t1, dz), p(r1, t0, dz)), 'trav', tint);
      if (lod === 0) k.add(quad(p(r1, t0, dz), p(r1, t1, dz), p(r1, t1, 0), p(r1, t0, 0)), 'trav', shade(tint, 0.85));
    }
    // pilasters at the opening's sides and the wings' ends
    for (const px of [-(w + ring + 1.4), w + ring + 1.4, -W + 0.8, W - 0.8]) {
      k.add(boxFaces(1.4, corn - foot, 0.4, '+x-x+z', px, foot, 0.2), 'trav', '#efe5d0');
    }
    // the plinth course
    k.add(boxFaces(W - w, 1.6 - foot, 0.25, '+y+z', -(W + w) / 2, foot, 0.12), 'trav', '#d8cbb0');
    k.add(boxFaces(W - w, 1.6 - foot, 0.25, '+y+z', (W + w) / 2, foot, 0.12), 'trav', '#d8cbb0');
  }
  if (lod === 0) {
    // ivy hanging from the cornice over the wings
    k.fine((q) => {
      const ivy: [number, number, number][] = [[-W + 0.2, 4.8, 6.5], [-W + 4.6, 2.6, 3.4], [W - 5.2, 3.2, 5.0], [W - 3.0, 2.2, 7.5]];
      for (const [x, wd, h] of ivy) {
        const pts: [number, number][] = [[x, corn], [x + wd * 0.15, corn - h * 0.7], [x + wd * 0.5, corn - h], [x + wd * 0.8, corn - h * 0.6], [x + wd, corn]];
        q.add(face(pts).translate(0, 0, 0.45), 'green', '#8aa070');
      }
    });
  }
  // local → world: across e, up, outward o; the road's centre height at the portal
  k.warp((x, y, z) => [f.x + ex * x + ox * z, f.y + y, f.z + ez * x + oz * z]);
  // the pine on the hill above, set on the natural ground
  if (lod < 2) {
    const lx = which === 'south' ? 9 : -10, lz = -12;
    const px = f.x + ex * lx + ox * lz, pz = f.z + ez * lx + oz * lz;
    k.take(pine(px, land.height(px, pz) - 0.3, pz, lod === 0 ? 0 : 1));
  }
  return k;
}

/** An umbrella pine (after lm/rome.ts umbrellaPine): a leaning trunk and a flat crown. */
function pine(x: number, y: number, z: number, lod: 0 | 1): Kit {
  const k = new Kit('pine');
  const H = 15.5, lean = 0.11;
  k.add(cyl(0.28, 0.42, H - 2.5, lod === 0 ? 6 : 4, 0, 0, 0, true).rotateZ(lean).translate(x, y, z), 'bark');
  const tx = x - Math.sin(lean) * (H - 2.5), ty = y + (H - 2.5) * Math.cos(lean);
  if (lod === 0) {
    for (const [cx, cz, r] of [[0, 0, 6.0], [-3.4, 1.4, 3.8], [3.2, -1.6, 3.8]] as const) {
      k.add(sphere(r, 9, 3).scale(1, 0.36, 1).translate(tx + cx, ty + 1.4, z + cz), cx === 0 ? 'green' : 'greenDark');
    }
  } else {
    k.add(sphere(7.4, 6, 2).scale(1, 0.32, 1).translate(tx, ty + 1.4, z), 'green');
  }
  return k;
}

const portalPart = (which: 'south' | 'north'): GroupPart => ({
  group: which === 'south' ? 'g5' : 'g1',
  name: `tunnel-portal-${which}`,
  build(lod: 0 | 1 | 2, ctx: PartContext) {
    return kitGeometry(portalKit(ctx.track, ctx.land, which, lod), { fine: lod === 0 });
  },
});

/** The two portals: north (g1) and south (g5). */
export function parts(): GroupPart[] {
  return [portalPart('north'), portalPart('south')];
}
