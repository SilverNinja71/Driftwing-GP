// The cave (CITY.md 6): the lid of natural ground over the trench and the portal's rock face, the
// shell (the rock bore and the Blue Cathedral's ice), the formations, the Sky Gate arch and the ice
// cliff round it, the light shafts, the glow out of the arch, the portal's timber frame and flags,
// and each frame the cave's ambient light and whether the outside is hidden.
//
// Draws on Medium: the shell 2 (rock, ice), the lid 1 (+ its shadow), the shafts 1, the glow 1, and
// the cave zone 1 (arch, mouth cliff, columns, falls, stalactites and stalagmites, merged by the look
// core). Nothing here runs at import: materials and the strata canvas are made on first build.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { GroundSample } from '../../types';
import { createTerrainMaterial } from '../../../world/terrainMesh';
import { ARCH, TUNNEL } from '../places';
import { groundHeight } from '../terrain';
import { SKY_RIFT } from '../shape';
import { CLOUD_Y } from '../places';
import {
  CAVE_VIEW, RING_POINTS, type RoadFrame, RING_STEP, caveDepth, ceilingAt, coneAlpha, lineInside, locate, newFrame, newSlice,
  openings, roadFrame, sectionPoint, setCaveTrack, shellRing, shellSlice, tunnelBands,
} from '../tunnel';
import { Kit, addFlagString, box, cyl, sbox, soloMesh, zone } from './core';
import { M_GLOW, PAL, himalCopy } from './materials';
import { caveAmbient } from './light';

const PI = Math.PI;
const PORTAL = TUNNEL.portal, MOUTH = TUNNEL.mouth, BORE_END = TUNNEL.sections[0].to;

/** Formation counts by preset and their places (CITY.md 6.6). */
export const FORMATIONS = {
  stalactites: { low: 250, medium: 600, high: 900, ultra: 1200 },
  stalagmites: { low: 60, medium: 120, high: 120, ultra: 160 },
  shafts: { low: 0, medium: 4, high: 4, ultra: 6 },
  columns: [{ s: 3390, u: -24 }, { s: 3475, u: 24 }, { s: 3575, u: -22.5 }],
  falls: [{ s: 3440, side: 1 }, { s: 3530, side: -1 }],
  shaftAt: [3360, 3450, 3520, 3590, 3400, 3555],
} as const;

/** a small seeded random */
export function rng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const lin = (hex: string) => new THREE.Color(hex);

// ---------------------------------------------------------------- materials (made on first use)

let strataTex: THREE.CanvasTexture | null = null;

/** ATMOSPHERE 4.6's strata: 1024 x 256, tiling both ways (u along the road every 24 m, v round the
 *  vault). Base ice at about half radiance, bright seams over the bloom threshold, deep cracks and
 *  trapped bubbles. Shapes only. */
function strata(): THREE.CanvasTexture {
  if (strataTex) return strataTex;
  const W = 1024, H = 256;
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const g = c.getContext('2d')!;
  const r = rng(91);
  g.fillStyle = '#3a6870';
  g.fillRect(0, 0, W, H);
  // soft layers of base ice
  for (let k = 0; k < 26; k++) {
    const y0 = r() * H, th = 4 + r() * 18, a = 0.25 + r() * 0.35;
    g.fillStyle = `rgba(127,216,232,${a.toFixed(2)})`;
    band(g, W, H, y0, th, r() * 6, r() * 3 + 1, r());
  }
  // bright seams
  for (let k = 0; k < 9; k++) {
    g.fillStyle = `rgba(200,246,255,${(0.7 + r() * 0.3).toFixed(2)})`;
    band(g, W, H, r() * H, 1 + r() * 2.5, 2 + r() * 5, r() * 3 + 1, r());
  }
  // deep cracks: thin dark wandering lines
  g.strokeStyle = 'rgba(15,90,122,0.9)';
  g.lineWidth = 1.5;
  for (let k = 0; k < 14; k++) {
    let x = r() * W, y = r() * H;
    g.beginPath();
    g.moveTo(x, y);
    for (let j = 0; j < 9; j++) {
      x += (r() - 0.3) * 40; y += (r() - 0.5) * 22;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  // trapped bubbles
  for (let k = 0; k < 520; k++) {
    const x = r() * W, y = r() * H, rad = 0.6 + r() * r() * 2.4;
    g.fillStyle = `rgba(185,240,250,${(0.35 + r() * 0.5).toFixed(2)})`;
    g.beginPath();
    g.arc(x, y, rad, 0, PI * 2);
    g.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  // sampled with fract() over a uv that runs on along the road (M_HIMAL's cells): mip levels would
  // draw a seam at every repeat
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return (strataTex = t);
}

/** a wavy horizontal band across the canvas, drawn again a canvas-height up and down so it tiles */
function band(g: CanvasRenderingContext2D, W: number, H: number, y0: number, th: number, amp: number, waves: number, ph: number) {
  for (const oy of [-H, 0, H]) {
    g.beginPath();
    for (let x = 0; x <= W; x += 16) g.lineTo(x, y0 + oy + amp * Math.sin((x / W) * PI * 2 * Math.round(waves) + ph * 6.28));
    for (let x = W; x >= 0; x -= 16) g.lineTo(x, y0 + oy + th + amp * 0.6 * Math.sin((x / W) * PI * 2 * Math.round(waves + 1) + ph * 3.1));
    g.closePath();
    g.fill();
  }
}

let mats: { rock: THREE.MeshStandardMaterial; ice: THREE.MeshStandardMaterial } | null = null;

/** The bore's wet rock (the rope lights glow through `aGlow`) and the cathedral's ice (the strata as
 *  its emissive map at 1.15): both copies of M_HIMAL, so they share its shader program. */
function shellMaterials() {
  if (mats) return mats;
  const rock = himalCopy({ name: 'everest-cave-rock', roughness: 0.4, glow: 1 });
  const ice = himalCopy({ name: 'everest-cave-ice', roughness: 0.25, glow: 1.15 / 1.6, emissiveMap: strata() });
  return (mats = { rock, ice });
}

/** The rope lights' radiance (2.2) as M_HIMAL's `aGlow` (x 1.4). */
const ROPE_GLOW = 2.2 / 1.4;

/** The attributes M_HIMAL reads that the shell doesn't set itself: the whole texture as its cell. */
function himalAttrs(g: THREE.BufferGeometry) {
  const n = g.getAttribute('position').count;
  const rect = new Float32Array(n * 4);
  for (let i = 0; i < n; i++) { rect[i * 4 + 2] = 1; rect[i * 4 + 3] = 1; }
  g.setAttribute('aRect', new THREE.BufferAttribute(rect, 4));
  if (!g.getAttribute('aGlow')) g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n), 1));
  g.setAttribute('aSnow', new THREE.BufferAttribute(new Float32Array(n), 1));
  return g;
}

/** An additive glow with a per-vertex fade weight: `aFade` 1 parts are scaled by `uFade`. */
function glowMaterial(name: string) {
  const m = M_GLOW().clone();
  const uFade = { value: 1 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uFade = uFade;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aFade;\nuniform float uFade;\nvarying float vEvFade;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvEvFade = mix(1.0, uFade, aFade);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vEvFade;')
      .replace('#include <opaque_fragment>', 'outgoingLight *= vEvFade;\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'everest-cave-glow';
  m.name = name;
  return { m, uFade };
}

// ---------------------------------------------------------------- geometry helpers

/** A geometry from flat arrays (indexed), with normals worked out. */
function geo(pos: number[], idx: number[], cols?: number[], extra?: Record<string, [number[], number]>, uv?: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  if (cols) g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (extra) for (const k in extra) g.setAttribute(k, new THREE.Float32BufferAttribute(extra[k][0], extra[k][1]));
  g.setIndex(idx);
  g.computeVertexNormals();
  g.computeBoundingBox();
  g.computeBoundingSphere();
  return g;
}

/** Push triangle a, b, c wound so its face points along the hint (hx, hy, hz). */
function tri(pos: number[], idx: number[], a: number, b: number, c: number, hx: number, hy: number, hz: number) {
  const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
  const ux = pos[b * 3] - ax, uy = pos[b * 3 + 1] - ay, uz = pos[b * 3 + 2] - az;
  const vx = pos[c * 3] - ax, vy = pos[c * 3 + 1] - ay, vz = pos[c * 3 + 2] - az;
  const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
  if (nx * hx + ny * hy + nz * hz >= 0) idx.push(a, b, c); else idx.push(a, c, b);
}

/** Triangulate the band between two polylines that run the same way (flat xyz lists): a zip that
 *  always advances along whichever line is behind in arc length; faces point along the hint. */
function zip(a: number[], b: number[], pos: number[], idx: number[], hint: [number, number, number]) {
  const na = a.length / 3, nb = b.length / 3;
  const len = (p: number[], n: number) => {
    const t = [0];
    for (let i = 1; i < n; i++) t.push(t[i - 1] + Math.hypot(p[i * 3] - p[i * 3 - 3], p[i * 3 + 1] - p[i * 3 - 2], p[i * 3 + 2] - p[i * 3 - 1]));
    const L = t[n - 1] || 1;
    return t.map((v) => v / L);
  };
  const ta = len(a, na), tb = len(b, nb);
  const base = pos.length / 3;
  pos.push(...a, ...b);
  let i = 0, j = 0;
  const [hx, hy, hz] = hint;
  while (i < na - 1 || j < nb - 1) {
    const advA = j >= nb - 1 || (i < na - 1 && ta[i + 1] <= tb[j + 1]);
    if (advA) { tri(pos, idx, base + i, base + i + 1, base + na + j, hx, hy, hz); i++; }
    else { tri(pos, idx, base + i, base + na + j + 1, base + na + j, hx, hy, hz); j++; }
  }
}

/** A vertical face round an opening, in the road's cross-section plane at frame f: the opening is
 *  `inner` (world points, the left floor over to the right floor); each is pushed out along the ray
 *  from the opening's middle until it leaves the box |u| <= U, v <= top(u) (metres over the road),
 *  so the face never crosses the opening. The outermost two drop to bottom(u). Faces point along
 *  the hint. */
function faceRound(inner: number[], f: RoadFrame, U: number, top: (u: number) => number, bottom: (u: number) => number,
  pos: number[], idx: number[], hint: [number, number, number]) {
  const n = inner.length / 3;
  const us: number[] = [], vs: number[] = [];
  let vmax = 0;
  for (let i = 0; i < n; i++) {
    const dx = inner[i * 3] - f.x, dz = inner[i * 3 + 2] - f.z;
    us.push(dx * f.rx + dz * f.rz);
    vs.push(inner[i * 3 + 1] - f.y);
    vmax = Math.max(vmax, vs[i]);
  }
  const vc = vmax * 0.4;
  const base = pos.length / 3;
  pos.push(...inner);
  for (let i = 0; i < n; i++) {
    let du = us[i], dv = vs[i] - vc;
    const l = Math.hypot(du, dv) || 1;
    du /= l; dv /= l;
    let u = us[i], v = vs[i];
    for (let k = 0; k < 600; k++) {
      const nu = u + du * 0.5, nv = v + dv * 0.5;
      if (Math.abs(nu) > U || nv > top(nu) || nv < -3) break;
      u = nu; v = nv;
    }
    if (i === 0 || i === n - 1) v = Math.min(v, bottom(u));
    pos.push(f.x + f.rx * u, f.y + v, f.z + f.rz * u);
  }
  const [hx, hy, hz] = hint;
  for (let i = 0; i < n - 1; i++) {
    const a = base + i, b = base + i + 1, c = base + n + i, d = base + n + i + 1;
    tri(pos, idx, a, c, b, hx, hy, hz);
    tri(pos, idx, b, c, d, hx, hy, hz);
  }
}

/** Ring positions s from a to b, every `step` metres or a little less, both ends included. */
function stations(a: number, b: number, step: number) {
  const n = Math.max(1, Math.ceil((b - a) / step));
  const out: number[] = [];
  for (let i = 0; i <= n; i++) out.push(a + ((b - a) * i) / n);
  return out;
}

/** two triangles per cell between ring a (first vertex index) and ring b, n points each */
function quads(idx: number[], a: number, b: number, n: number) {
  for (let i = 0; i < n - 1; i++) idx.push(a + i, b + i, a + i + 1, a + i + 1, b + i, b + i + 1);
}

// ---------------------------------------------------------------- the shell (CITY.md 6.4)

const BORE_ROCK = lin('#2a2826'), BORE_ROCK2 = lin('#3a3633'), ROPE = lin('#9fe8ff');
const ICE_LOW = lin('#7fd8e8'), ICE_HIGH = lin('#5cc2da'), ICE_FOOT = lin('#4fa9bd');

function buildShell(track: Track, lod: 0 | 1) {
  const step = RING_STEP[lod];
  const nB = RING_POINTS.bore[lod], nV = RING_POINTS.vault[lod];
  const buf = new Float32Array(Math.max(nB, nV) * 3);
  const f = newFrame();
  const c = new THREE.Color();
  // the rock bore
  const rp: number[] = [], ri: number[] = [], rc: number[] = [], re: number[] = [];
  const boreS = stations(PORTAL, BORE_END, step);
  for (let r = 0; r < boreS.length; r++) {
    const s = boreS[r];
    shellRing(s, nB, buf, track, true);
    roadFrame(s, f);
    for (let i = 0; i < nB; i++) {
      rp.push(buf[i * 3], buf[i * 3 + 1], buf[i * 3 + 2]);
      const strat = Math.sin((buf[i * 3 + 1] - f.y) * 0.55 + s * 0.07);
      c.copy(strat > 0.6 ? BORE_ROCK2 : BORE_ROCK);
      rc.push(c.r, c.g, c.b);
      re.push(0);
    }
    if (r > 0) quads(ri, (r - 1) * nB, r * nB, nB);
  }
  // the rope lights: a strip 1 m up each wall, just inside it
  const wall = shellSlice(BORE_END - 1).hL - 0.35;
  for (const side of [-1, 1]) {
    const first = rp.length / 3;
    for (let k = 0; k < boreS.length; k++) {
      roadFrame(boreS[k], f);
      const x = f.x + f.rx * side * wall, z = f.z + f.rz * side * wall;
      const y = Math.max(f.y + 0.95, track.terrainHeight(x, z) + 0.6);
      rp.push(x, y, z, x, y + 0.1, z);
      rc.push(ROPE.r, ROPE.g, ROPE.b, ROPE.r, ROPE.g, ROPE.b);
      re.push(ROPE_GLOW, ROPE_GLOW);
      if (k > 0) {
        const a = first + (k - 1) * 2, b = first + k * 2;
        // both windings: the strip is seen from the road whichever way it was laid
        ri.push(a, b, a + 1, a + 1, b, b + 1, a, a + 1, b, a + 1, b + 1, b);
      }
    }
  }
  const rock = himalAttrs(geo(rp, ri, rc, { aGlow: [re, 1] }));
  // the cathedral and the exit passage
  const ip: number[] = [], ii: number[] = [], ic: number[] = [], iu: number[] = [];
  const vaultS = stations(BORE_END, MOUTH, step);
  for (let r = 0; r < vaultS.length; r++) {
    const s = vaultS[r];
    shellRing(s, nV, buf, track);
    roadFrame(s, f);
    for (let i = 0; i < nV; i++) {
      const y = buf[i * 3 + 1] - f.y;
      ip.push(buf[i * 3], buf[i * 3 + 1], buf[i * 3 + 2]);
      c.copy(ICE_LOW).lerp(ICE_HIGH, Math.min(1, Math.max(0, (y - 12) / 20))).lerp(ICE_FOOT, Math.max(0, 1 - y / 4) * 0.6);
      ic.push(c.r, c.g, c.b);
      iu.push(s / 24, (i / (nV - 1)) * 3);
    }
    if (r > 0) quads(ii, (r - 1) * nV, r * nV, nV);
  }
  // the end wall where the bore opens into the cathedral: a band from the bore's last ring out to
  // the cathedral's first, ice on the cathedral's side
  const boreRing = Array.from(shellRing(BORE_END, nB, new Float32Array(nB * 3), track, true));
  const vaultRing = Array.from(shellRing(BORE_END, nV, new Float32Array(nV * 3), track));
  roadFrame(BORE_END, f);
  const before = ip.length / 3;
  zip(boreRing, vaultRing, ip, ii, [f.tx, 0, f.tz]);
  for (let k = before; k < ip.length / 3; k++) {
    ic.push(ICE_FOOT.r, ICE_FOOT.g, ICE_FOOT.b);
    iu.push(ip[k * 3] / 24, (ip[k * 3 + 1] - f.y) / 16);
  }
  const ice = himalAttrs(geo(ip, ii, ic, undefined, iu));
  return { rock, ice };
}

// ---------------------------------------------------------------- the lid and the portal face (6.5)

function buildLid(track: Track, cell: number) {
  const land = track.def.land, theme = track.def.theme;
  const f = newFrame();
  // the box round the cave line
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let s = PORTAL - 10; s <= MOUTH + 10; s += 4) {
    roadFrame(s, f);
    x0 = Math.min(x0, f.x); x1 = Math.max(x1, f.x); z0 = Math.min(z0, f.z); z1 = Math.max(z1, f.z);
  }
  const m = 75;
  x0 = Math.floor((x0 - m) / cell) * cell; z0 = Math.floor((z0 - m) / cell) * cell;
  const nx = Math.ceil((x1 + m - x0) / cell), nz = Math.ceil((z1 + m - z0) / cell);
  const V = (nx + 1) * (nz + 1);
  const nat = new Float32Array(V), cut = new Uint8Array(V), sAt = new Float32Array(V);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = x0 + i * cell, z = z0 + j * cell, k = j * (nx + 1) + i;
    const p = locate(x, 0, z);
    sAt[k] = Math.abs(p.u) < 90 ? p.s : -1;
    // the natural height only where a lid cell can use it (every corner of one lies on the stretch)
    nat[k] = sAt[k] > 0 ? groundHeight(x, z) : 0;
    cut[k] = sAt[k] > 0 && track.terrainHeight(x, z) < nat[k] - 0.3 ? 1 : 0;
  }
  const pos: number[] = [], col: number[] = [], knd: number[] = [], idx: number[] = [];
  const vid = new Int32Array(V).fill(-1);
  const g: GroundSample = { r: 0, g: 0, b: 0, veg: 0, rock: 0, tone: 0 };
  const vert = (i: number, j: number) => {
    const k = j * (nx + 1) + i;
    if (vid[k] >= 0) return vid[k];
    const x = x0 + i * cell, z = z0 + j * cell, h = nat[k];
    const dx = groundHeight(x + 1, z) - groundHeight(x - 1, z), dz = groundHeight(x, z + 1) - groundHeight(x, z - 1);
    const ny = 2 / Math.hypot(dx, 2, dz);
    land.ground(x, z, h, ny, 99, theme, g);
    vid[k] = pos.length / 3;
    pos.push(x, h + 0.15, z);
    col.push(g.r, g.g, g.b);
    knd.push(g.veg, g.rock, g.tone);
    return vid[k];
  };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * (nx + 1) + i;
    if (!(cut[k] || cut[k + 1] || cut[k + nx + 1] || cut[k + nx + 2])) continue;
    // every corner over the cave's own stretch: past the mouth the spur falls away to the rift, and
    // a cell reaching over it would hang across the doorway
    const inside = (q: number) => sAt[q] >= PORTAL - 1 && sAt[q] <= MOUTH + 1;
    if (!(inside(k) && inside(k + 1) && inside(k + nx + 1) && inside(k + nx + 2))) continue;
    const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1);
    idx.push(a, c, b, b, c, d);
  }
  return geo(pos, idx, col, { aKind: [knd, 3] });
}

// ---------------------------------------------------------------- the portal's rock (LANDMARKS 9.1)

/** The terrain mesh's own height at (x, z) for a preset's terrain detail: the engine's carved chunks
 *  are 128 m with 32 x detail cells (44 x detail where the land asks for fine ground), each cell split
 *  along the diagonal whose ends are closest in height (src/world/terrainMesh.ts). */
/** grid heights already asked for (cleared each build) */
const meshCache = new Map<number, number>();
/** ground profiles already sampled along a ledge row or a rift ray (both levels of detail and both
 *  passes of a side read the same ones; cleared with meshCache) */
const profileCache = new Map<string, Float32Array>();

function terrainMeshHeight(track: Track, x: number, z: number, detail: number) {
  const cx = Math.floor(x / 128) * 128, cz = Math.floor(z / 128) * 128;
  const fine = track.def.land.fine(cx, cz, cx + 128, cz + 128);
  const segs = Math.max(8, Math.round((fine ? 44 : 32) * detail));
  const st = 128 / segs;
  const gi = Math.min(segs - 1, Math.floor((x - cx) / st)), gj = Math.min(segs - 1, Math.floor((z - cz) / st));
  const x0 = cx + gi * st, z0 = cz + gj * st;
  const fx = (x - x0) / st, fz = (z - z0) / st;
  const H = (a: number, b: number) => {
    const key = Math.round(a * 8) * 1e6 + Math.round(b * 8);
    let h = meshCache.get(key);
    if (h === undefined) meshCache.set(key, (h = track.terrainHeight(a, b)));
    return h;
  };
  const ha = H(x0, z0), hb = H(x0 + st, z0), hd = H(x0, z0 + st), he = H(x0 + st, z0 + st);
  if (Math.abs(ha - he) < Math.abs(hb - hd)) return fx > fz ? ha + (hb - ha) * fx + (he - hb) * fz : ha + (hd - ha) * fz + (he - hd) * fx;
  return fx + fz < 1 ? ha + (hb - ha) * fx + (hd - ha) * fz : he + (hd - he) * (1 - fx) + (hb - he) * (1 - fz);
}

/** a smooth-ish deterministic wobble of a position, -1..1 */
const wob = (x: number, y: number, z: number) => Math.sin(x * 1.37 + y * 0.71 + z * 0.29) * Math.cos(z * 1.13 - y * 0.47 + x * 0.31);

const GRANITE = ['#4b4743', '#5a5550', '#3e3b38'];

/** Split triangles into faceted parts of three granite tones (flat-shaded, non-indexed). */
function graniteParts(k: Kit, pos: number[]) {
  const by: number[][] = [[], [], []];
  for (let t = 0; t < pos.length; t += 9) {
    const c = Math.abs(Math.floor((pos[t] + pos[t + 3] + pos[t + 6]) * 0.37 + (pos[t + 1] + pos[t + 4]) * 0.53)) % 3;
    for (let q = 0; q < 9; q++) by[c].push(pos[t + q]);
  }
  for (let c = 0; c < 3; c++) {
    if (!by[c].length) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(by[c], 3));
    g.computeVertexNormals();
    k.add(g, GRANITE[c], 'A', { snow: 0.8 });
  }
}

/** The portal's dark granite: a faceted face round the bore's opening up to the natural ground, and
 *  a faceted skin over the road cut's walls on the approach, laid just over the terrain mesh so its
 *  stretched texture never shows. For the stairs zone (material A). */
function portalRock(track: Track, detail: number) {
  const k = new Kit('portalRock');
  const f = roadFrame(PORTAL, newFrame());
  // the face: the band round the opening, split twice into four and jittered out of the mountain
  const nF = 41;
  const inner = Array.from(shellRing(PORTAL, nF, new Float32Array(nF * 3), track, true));
  inner[1] -= 0.4; inner[inner.length - 2] -= 0.4;
  const fp: number[] = [], fi: number[] = [];
  const at = (u: number) => [f.x + f.rx * u, f.z + f.rz * u];
  faceRound(inner, f, 34, (u) => { const [x, z] = at(u); return groundHeight(x, z) + 0.4 - f.y; }, () => -2, fp, fi, [-f.tx, 0, -f.tz]);
  let tris: number[] = [];
  for (const i of fi) tris.push(fp[i * 3], fp[i * 3 + 1], fp[i * 3 + 2]);
  for (let level = 0; level < 2; level++) {
    const out: number[] = [];
    for (let t = 0; t < tris.length; t += 9) {
      const A = tris.slice(t, t + 3), B = tris.slice(t + 3, t + 6), C = tris.slice(t + 6, t + 9);
      const m = (P: number[], Q: number[]) => [(P[0] + Q[0]) / 2, (P[1] + Q[1]) / 2, (P[2] + Q[2]) / 2];
      const ab = m(A, B), bc = m(B, C), ca = m(C, A);
      out.push(...A, ...ab, ...ca, ...ab, ...B, ...bc, ...ca, ...bc, ...C, ...ab, ...bc, ...ca);
    }
    tris = out;
  }
  for (let q = 0; q < tris.length; q += 3) {
    const x = tris[q], y = tris[q + 1], z = tris[q + 2];
    // out of the mountain only, more away from the opening's rim
    const away = Math.min(1, Math.max(0, (Math.hypot((x - f.x) * f.rx + (z - f.z) * f.rz, y - f.y - 5) - 13) / 6));
    const d = (0.35 + 0.45 * wob(x, y, z)) * away + 0.15;
    tris[q] -= f.tx * d; tris[q + 2] -= f.tz * d;
    tris[q + 1] += 0.25 * wob(z, x, y) * away;
  }
  graniteParts(k, tris);
  // the spur's cliff either side of the portal (s 3248-3254, 100 m each way), the notch's walls and
  // the steep ground over the portal: a grid over road
  // metres and metres across, each point jittered and lifted just over the higher of the true ground
  // and the terrain mesh, kept where the cliff steps up; the notch round the bore is the face's
  const ds = 2.25, du = 3, S0 = PORTAL - 18, S1 = PORTAL + 40, U0 = -100, U1 = 95;
  const g = newFrame();
  const cut: number[] = [];
  const rows: { x: number; y: number; z: number; u: number; s: number }[][] = [];
  for (let s = S0; s <= S1 + 0.01; s += ds) {
    const row: { x: number; y: number; z: number; u: number; s: number }[] = [];
    for (let u = U0; u <= U1 + 0.01; u += du) {
      const ss = s + 0.7 * wob(s, u, 1.7), uu = u + 0.8 * wob(u, s, 0.3);
      roadFrame(ss, g);
      const x = g.x + g.rx * uu, z = g.z + g.rz * uu;
      // over the mountain (past the portal) the lid's natural ground is the top
      const top = ss >= PORTAL ? groundHeight(x, z) : -Infinity;
      const y = Math.max(track.terrainHeight(x, z), terrainMeshHeight(track, x, z, detail), top) + 0.3 + 0.25 * wob(x, ss, z);
      // stood 1.2 m out toward the approach, so the mesh's creases between its cells never poke through
      // the skin's flatter triangles on the near-vertical cliff
      row.push({ x: x - g.tx * 1.2, y, z: z - g.tz * 1.2, u: uu, s: ss });
    }
    rows.push(row);
  }
  for (let r = 0; r + 1 < rows.length; r++) {
    for (let j = 0; j + 1 < rows[r].length; j++) {
      const P = [rows[r][j], rows[r][j + 1], rows[r + 1][j], rows[r + 1][j + 1]];
      const lo = Math.min(...P.map((p) => p.y)), hi = Math.max(...P.map((p) => p.y));
      if (hi - lo < 2.5) continue; // only the cliff's step
      if (P.some((p) => Math.abs(p.u) < 12.5 && p.s > PORTAL - 12)) continue; // the bore's opening: the face's
      const tmp: number[] = [];
      for (const p of P) tmp.push(p.x, p.y, p.z);
      const ix: number[] = [];
      // face the approach (out of the mountain) and up
      tri(tmp, ix, 0, 2, 1, -f.tx, 0.5, -f.tz);
      tri(tmp, ix, 1, 2, 3, -f.tx, 0.5, -f.tz);
      for (const i of ix) cut.push(tmp[i * 3], tmp[i * 3 + 1], tmp[i * 3 + 2]);
    }
  }
  graniteParts(k, cut);
  return k;
}

/** The faceted granite skin over the sheer ground the glide and the Sky Ledge look at (s 3664-4120):
 *  the rift's walls below the road, the flanks beyond the arete and the ledge's cut wall above it.
 *  For each road row and each side it finds, at a ladder of heights, where the ground (the higher of
 *  the true ground and the terrain mesh) crosses that height going outward, and stands a point there
 *  1 m out in front of the face. So the skin follows the walls down as well as along, never touches
 *  the corridor (no point stands nearer than 10.2 m to the centreline) and hides the terrain's stretched texture. */
function ledgeRock(track: Track, detail: number, lod: 0 | 1) {
  const k = new Kit('ledgeRock');
  const ds = lod === 0 ? 5 : 10;
  const down = lod === 0 ? [-1.5, -4, -7, -12, -18, -25, -33, -42, -52, -64, -78, -95, -115, -140, -170, -205, -240] : [-1.5, -7, -18, -33, -52, -78, -115, -170, -240];
  const up = lod === 0 ? [3, 7, 12, 18, 25, 33, 42, 52, 62] : [3, 12, 25, 42, 62];
  const U0 = 9.8, du = 1, NU = 150;
  const tris: number[] = [];
  for (const side of [-1, 1]) {
    // on the rift's side (left) only the fill under the road: riftRock clads the walls below
    const fall = side < 0 ? down.filter((v) => v >= -18) : down;
    for (const [levels, rising] of [[fall, false], [up, true]] as const) {
      // rows of points (null where the ground never crosses that height within 160 m)
      const rows: ({ x: number; y: number; z: number } | null)[][] = [];
      let hx = 0, hz = 0;
      for (let s = 3664; s <= 4120; s += ds) {
        const i = Math.round(s / track.ds);
        const cx = track.x[i], cz = track.z[i], ry = track.y[i], rx = track.rx[i] * side, rz = track.rz[i] * side;
        const key = `ledge ${side} ${s}`;
        let H = profileCache.get(key);
        if (!H) {
          H = new Float32Array(NU);
          for (let j = 0; j < NU; j++) {
            const u = U0 + j * du, x = cx + rx * u, z = cz + rz * u;
            H[j] = Math.max(track.terrainHeight(x, z, i), terrainMeshHeight(track, x, z, detail));
          }
          profileCache.set(key, H);
        }
        const row: ({ x: number; y: number; z: number } | null)[] = [];
        for (const v of levels) {
          const L = ry + v;
          let hit = -1;
          // falling: the last metre still at or over the level before the ground drops under it for good;
          // rising: the first metre that reaches it
          if (rising) { for (let j = 0; j < NU; j++) if (H[j] >= L) { hit = j; break; } }
          else for (let j = 0; j < NU; j++) if (H[j] < L) { hit = j; break; }
          if (hit < 0 || (rising && hit === 0)) { row.push(null); continue; }
          // a fill already under the level at the corridor's edge: stand the point just past it
          const a = hit > 0 ? H[hit - 1] : L, b = H[hit], f = hit > 0 && Math.abs(b - a) > 1e-6 ? (L - a) / (b - a) : 0;
          const uu = U0 + Math.max(0, hit - 1 + Math.min(1, Math.max(0, f))) * du + (rising ? -1 : 1) + 0.6 * wob(s, v, side);
          row.push({ x: cx + rx * uu, y: L + 0.4 * wob(v, s, side), z: cz + rz * uu });
        }
        rows.push(row);
        hx = rising ? -rx : rx; hz = rising ? -rz : rz;
      }
      for (let r = 0; r + 1 < rows.length; r++) {
        for (let q = 0; q + 1 < levels.length; q++) {
          const P = [rows[r][q], rows[r][q + 1], rows[r + 1][q], rows[r + 1][q + 1]];
          if (P.some((p) => !p)) continue;
          const tmp: number[] = [];
          for (const p of P) tmp.push(p!.x, p!.y, p!.z);
          // a quad whose ends wander apart (a gap in the wall, a spur) is left to the terrain
          if (Math.hypot(tmp[0] - tmp[6], tmp[2] - tmp[8]) > ds * 4 || Math.hypot(tmp[3] - tmp[9], tmp[5] - tmp[11]) > ds * 4) continue;
          const ix: number[] = [];
          tri(tmp, ix, 0, 2, 1, hx, 0, hz);
          tri(tmp, ix, 1, 2, 3, hx, 0, hz);
          for (const i of ix) tris.push(tmp[i * 3], tmp[i * 3 + 1], tmp[i * 3 + 2]);
        }
      }
    }
  }
  graniteParts(k, tris);
  return k;
}

/** The same granite on the Sky Rift's two long walls, over which the glide flies: for rows across the
 *  slot (from its head to 420 m down it) and each side, marching out from its middle, a point where
 *  the ground first rises to each of a ladder of heights (from under the cloud deck to the rim),
 *  stood 1 m back out over the rift. */
function riftRock(track: Track, detail: number, lod: 0 | 1) {
  const k = new Kit('riftRock');
  const [fx, fz] = SKY_RIFT.from, [tx, tz] = SKY_RIFT.to;
  const len = Math.hypot(tx - fx, tz - fz), dx = (tx - fx) / len, dz = (tz - fz) / len;
  const step = lod === 0 ? 7 : 14;
  const levels: number[] = [];
  for (let y = CLOUD_Y - 10; y < 200; y += lod === 0 ? 28 : 56) levels.push(y);
  for (let y = 200; y <= 286; y += lod === 0 ? 10 : 20) levels.push(y);
  const halfAt = (t: number) => {
    const w = SKY_RIFT.width;
    for (let i = 1; i < w.length; i++) if (t <= w[i][0]) return w[i - 1][1] + ((w[i][1] - w[i - 1][1]) * (t - w[i - 1][0])) / (w[i][0] - w[i - 1][0]);
    return w[w.length - 1][1];
  };
  // one strip of rays round the slot: down its left wall from the far end, round its head in a fan,
  // and back up its right wall
  const rays: [number, number, number, number, number][] = []; // centre x, z, direction x, z, reach
  for (let a = len; a >= 0; a -= step) rays.push([fx + dx * a, fz + dz * a, dz, -dx, halfAt(a / len) + 45]);
  const h0 = halfAt(0), hx = fx + dx * h0, hz = fz + dz * h0;
  for (let ang = -80; ang <= 80; ang += lod === 0 ? 12 : 24) {
    const c = Math.cos((ang * Math.PI) / 180), sn = Math.sin((ang * Math.PI) / 180);
    // from the left wall's direction through -d (the head) to the right wall's
    rays.push([hx, hz, -dx * c - dz * sn, -dz * c + dx * sn, h0 + 45]);
  }
  for (let a = 0; a <= len; a += step) rays.push([fx + dx * a, fz + dz * a, -dz, dx, halfAt(a / len) + 45]);
  const tris: number[] = [];
  const du = 1;
  const rows: ({ x: number; y: number; z: number } | null)[][] = [];
  for (const [cx, cz, rx, rz, reach] of rays) {
    const n = Math.ceil(reach / du);
    const key = `rift ${cx} ${cz} ${rx} ${rz} ${n}`;
    let H = profileCache.get(key);
    if (!H) {
      H = new Float32Array(n);
      for (let j = 0; j < n; j++) {
        const x = cx + rx * j * du, z = cz + rz * j * du;
        H[j] = Math.max(track.terrainHeight(x, z), terrainMeshHeight(track, x, z, detail));
      }
      profileCache.set(key, H);
    }
    const row: ({ x: number; y: number; z: number } | null)[] = [];
    for (const L of levels) {
      let hit = -1;
      for (let j = 1; j < n; j++) if (H[j] >= L) { hit = j; break; }
      if (hit < 1 || H[0] >= L) { row.push(null); continue; }
      const f = (L - H[hit - 1]) / Math.max(1e-6, H[hit] - H[hit - 1]);
      const u = (hit - 1 + f) * du - 1 + 0.6 * wob(cx, L, cz);
      row.push({ x: cx + rx * u, y: L + 0.4 * wob(L, cx, cz), z: cz + rz * u });
    }
    rows.push(row);
  }
  for (let r = 0; r + 1 < rows.length; r++) {
    const [cx, cz] = rays[r];
    for (let q = 0; q + 1 < levels.length; q++) {
      const P = [rows[r][q], rows[r][q + 1], rows[r + 1][q], rows[r + 1][q + 1]];
      if (P.some((p) => !p)) continue;
      const tmp: number[] = [];
      for (const p of P) tmp.push(p!.x, p!.y, p!.z);
      if (Math.hypot(tmp[0] - tmp[6], tmp[2] - tmp[8]) > 40 || Math.hypot(tmp[3] - tmp[9], tmp[5] - tmp[11]) > 40) continue;
      // face back toward the ray's centre (out over the rift)
      const mx = (tmp[0] + tmp[6]) / 2 - cx, mz = (tmp[2] + tmp[8]) / 2 - cz;
      const ix: number[] = [];
      tri(tmp, ix, 0, 2, 1, -mx, 0, -mz);
      tri(tmp, ix, 1, 2, 3, -mx, 0, -mz);
      for (const i of ix) tris.push(tmp[i * 3], tmp[i * 3 + 1], tmp[i * 3 + 2]);
    }
  }
  graniteParts(k, tris);
  return k;
}

// ---------------------------------------------------------------- formations and ice (6.6, 6.8)

/** A spike with its base ring of radius r0 at y 0, a band to radius r1 at height y1 (as a fraction),
 *  and a tip at 1: down (a stalactite) or up (a stalagmite). seg x 3 triangles with a band. */
function spike(seg: number, r0: number, r1: number, y1: number, down = true) {
  const pos: number[] = [], idx: number[] = [];
  const dir = down ? -1 : 1;
  for (let i = 0; i < seg; i++) {
    const a = (i / seg) * PI * 2;
    pos.push(Math.cos(a) * r0, 0, Math.sin(a) * r0);
  }
  for (let i = 0; i < seg; i++) {
    const a = ((i + 0.5) / seg) * PI * 2;
    pos.push(Math.cos(a) * r1, dir * y1, Math.sin(a) * r1);
  }
  pos.push(0, dir, 0);
  const tip = seg * 2;
  const out = (a: number, b: number, c: number) => {
    const cx = (pos[a * 3] + pos[b * 3] + pos[c * 3]) / 3, cz = (pos[a * 3 + 2] + pos[b * 3 + 2] + pos[c * 3 + 2]) / 3;
    tri(pos, idx, a, b, c, cx, 0, cz);
  };
  for (let i = 0; i < seg; i++) {
    const j = (i + 1) % seg;
    if (r1 > 0) {
      out(i, j, seg + i);
      out(j, seg + j, seg + i);
      out(seg + i, seg + j, tip);
    } else out(i, j, tip);
  }
  return geo(pos, idx);
}

function stalactiteGeo(lod: 0 | 1) {
  return lod === 0 ? spike(6, 0.2, 0.12, 0.45) : spike(6, 0.2, 0, 0);
}
function stalagmiteGeo(lod: 0 | 1) {
  return lod === 0 ? spike(8, 0.5, 0.3, 0.7, false) : spike(4, 0.5, 0, 0, false);
}

const tmpPt: [number, number] = [0, 0];

/** One stalactite as placed: root (x, y, z), its length and the clearance asked of its tip. */
export interface Stalactite { x: number; y: number; z: number; s: number; length: number; clear: number }
/** One stalagmite: its foot, height, radius and metres across the road. */
export interface Stalagmite { x: number; y: number; z: number; s: number; u: number; height: number; radius: number }

/** Where the stalactites hang (on six crack lines along the vault) and the stalagmites stand (on the
 *  floor, at least 4 m outside the corridor and inside the shell's foot): CITY.md 6.6. Pure layout,
 *  shared by the art and the tests. */
export function formationLayout(track: Track, preset: keyof typeof FORMATIONS.stalactites) {
  setCaveTrack(track);
  const f = newFrame(), sl = newSlice();
  const count = FORMATIONS.stalactites[preset];
  const spacing = 650 / count;
  const r = rng(77);
  const kickFrom = track.gates[1] ? track.gates[1].kickFrom * track.ds - 8 : 3630;
  const tites: Stalactite[] = [];
  for (let ln = 0; ln < 6 && tites.length < count; ln++) {
    const frac = -0.62 + ln * 0.25;
    for (let s = 3330 + ln * 3; s < MOUTH - 4 && tites.length < count; s += (2.2 + r() * 1.6) * spacing) {
      shellSlice(s, sl);
      roadFrame(s, f);
      const a = Math.acos(Math.max(-1, Math.min(1, frac)));
      sectionPoint(s, sl, (1 - a / PI) * 1000, 1000, tmpPt);
      const u = tmpPt[0] * 0.985, v = tmpPt[1];
      const clear = s >= kickFrom ? 10 : 6.5;
      const root = v - 0.4 + 0.45; // embedded a little in the ceiling
      const want = 1.5 + r() * r() * 9;
      const L = Math.min(root - clear - 0.05, want + 0.45);
      if (L < 1.25) continue;
      tites.push({ x: f.x + f.rx * u, y: f.y + root, z: f.z + f.rz * u, s, length: L, clear });
    }
  }
  const mites: Stalagmite[] = [];
  const nG = FORMATIONS.stalagmites[preset];
  for (let tries = 0; mites.length < nG && tries < nG * 8; tries++) {
    const s = 3332 + r() * 270;
    const side = r() < 0.5 ? -1 : 1;
    const h = 1 + r() * r() * 7, rad = 0.5 * h * 0.55;
    const u = side * (14.5 + rad + r() * 16);
    shellSlice(s, sl);
    if (Math.abs(u - sl.cu) + rad > (side < 0 ? sl.hL : sl.hR) - 2 || nearColumn(s, u, 9)) continue;
    roadFrame(s, f);
    const x = f.x + f.rx * u, z = f.z + f.rz * u;
    mites.push({ x, y: track.terrainHeight(x, z) - 0.2, z, s, u, height: h, radius: rad });
  }
  return { stalactites: tites, stalagmites: mites };
}

function nearColumn(s: number, u: number, r: number) {
  return FORMATIONS.columns.some((c) => Math.hypot(c.s - s, c.u - u) < r);
}

function buildFormations(track: Track, preset: keyof typeof FORMATIONS.stalactites, kits: [Kit, Kit]) {
  const lay = formationLayout(track, preset);
  const m = new THREE.Matrix4();
  const r = rng(5);
  for (const t of lay.stalactites) {
    const w = 0.9 + (t.length - 0.45) * 0.12;
    m.makeScale(w, t.length, w).setPosition(t.x, t.y, t.z);
    const tone = r() < 0.3 ? '#c8f6ff' : '#9fe4f2';
    kits[0].add(stalactiteGeo(0).applyMatrix4(m), tone, 'I');
    kits[1].add(stalactiteGeo(1).applyMatrix4(m), tone, 'I');
  }
  for (const g of lay.stalagmites) {
    m.makeScale(g.height * 0.55, g.height, g.height * 0.55).setPosition(g.x, g.y, g.z);
    kits[0].add(stalagmiteGeo(0).applyMatrix4(m), '#8fdcec', 'I');
    kits[1].add(stalagmiteGeo(1).applyMatrix4(m), '#8fdcec', 'I');
  }
  return lay;
}

/** An ice column from the floor to the ceiling: r 4 at the foot, 2.2 at the waist, 3.5 at the top,
 *  fluted and twisted (8 sides x 10 rings). */
function columnGeo(h: number) {
  const pos: number[] = [], idx: number[] = [];
  const S = 8, R = 10;
  for (let j = 0; j < R; j++) {
    const t = j / (R - 1);
    const rad = t < 0.55 ? 4 + (2.2 - 4) * Math.sin((t / 0.55) * PI * 0.5) : 2.2 + (3.5 - 2.2) * (1 - Math.cos(((t - 0.55) / 0.45) * PI * 0.5));
    for (let i = 0; i < S; i++) {
      const a = (i / S) * PI * 2 + t * 0.9;
      const fl = rad * (1 + 0.1 * (i % 2 ? -1 : 1));
      pos.push(Math.cos(a) * fl, t * h, Math.sin(a) * fl);
    }
  }
  for (let j = 0; j < R - 1; j++) for (let i = 0; i < S; i++) {
    const a = j * S + i, b = j * S + ((i + 1) % S), c = a + S, d = b + S;
    const mx = pos[a * 3] + pos[d * 3], mz = pos[a * 3 + 2] + pos[d * 3 + 2];
    tri(pos, idx, a, c, b, mx, 0, mz);
    tri(pos, idx, b, c, d, mx, 0, mz);
  }
  return geo(pos, idx);
}

/** A frozen fall: a curtain 15 m wide and up to 25 m tall down the wall, bulged out 2-4 m, with
 *  icicle ribs (a grid 8 across x 6 down). */
function fallGeo(track: Track, s0: number, side: number) {
  const f = newFrame(), sl = newSlice();
  const C = 8, Rw = 6, pos: number[] = [], idx: number[] = [];
  let hx = 0, hz = 0;
  for (let j = 0; j < Rw; j++) for (let i = 0; i < C; i++) {
    const s = s0 + (i / (C - 1) - 0.5) * 15;
    shellSlice(s, sl);
    roadFrame(s, f);
    const top = Math.min(25, sl.H - 4);
    const v = top * (1 - j / (Rw - 1)) + 0.2;
    // the wall's u at height v (the vault's curve inverted by bisection)
    let lo = 0, hi = side < 0 ? sl.hL : sl.hR;
    for (let k = 0; k < 20; k++) {
      const mid = (lo + hi) / 2;
      if (ceilingAt(sl, sl.cu + side * mid) > v) lo = mid; else hi = mid;
    }
    const rib = i % 2 ? 0.8 : 0;
    const bulge = 2 + 2 * Math.sin((j / (Rw - 1)) * PI) * (1 - Math.abs(i / (C - 1) - 0.5) * 1.2) + rib;
    const u = sl.cu + side * (lo - bulge);
    const x = f.x + f.rx * u, z = f.z + f.rz * u;
    pos.push(x, Math.max(f.y + v - 0.4 - (j === Rw - 1 ? 0.6 : 0), track.terrainHeight(x, z) - 0.3), z);
    hx = -side * f.rx; hz = -side * f.rz;
  }
  for (let j = 0; j < Rw - 1; j++) for (let i = 0; i < C - 1; i++) {
    const a = j * C + i, b = a + 1, c = a + C, d = c + 1;
    tri(pos, idx, a, c, b, hx, 0, hz);
    tri(pos, idx, b, c, d, hx, 0, hz);
  }
  return geo(pos, idx);
}

/** The Sky Gate arch (CITY.md 6.8) in its own frame: span along +x, depth along z (−z out of the
 *  mountain), the road at y 0. A 34 x 25 m pointed opening, a lumpy rim 4.5 m thick and 6 m deep,
 *  icicles inside the soffit. */
function archKit(lod: 0 | 1) {
  const k = new Kit('skyGate');
  const seg = lod === 0 ? 40 : 18;
  const hw = ARCH.halfWidth, H = ARCH.height, rim = ARCH.rim, D = ARCH.depth;
  const r = rng(19);
  // the inner outline and the outer, from the west foot over the crown to the east foot; the feet
  // run 2.5 m into the ground
  const ins: [number, number][] = [], out: [number, number][] = [];
  for (let i = 0; i <= seg; i++) {
    const a = PI * (i / seg);
    const x = -hw * Math.cos(a), y = H * Math.pow(Math.sin(a), 0.75);
    ins.push([x, y]);
    let nx = x, ny = y - 9;
    const nl = Math.hypot(nx, ny) || 1;
    nx /= nl; ny /= nl;
    const t = rim + (i === 0 || i === seg ? 0 : (r() - 0.5) * 1.6);
    out.push([x + nx * t, y + ny * t]);
  }
  ins.unshift([ins[0][0], -2.5]); out.unshift([out[0][0] - 0.5, -2.5]);
  ins.push([ins[ins.length - 1][0], -2.5]); out.push([out[out.length - 1][0] + 0.5, -2.5]);
  const n = ins.length;
  const pos: number[] = [], idx: number[] = [];
  const zf = -D / 2, zb = D / 2;
  for (const [x, y] of ins) pos.push(x, y, zf);
  for (const [x, y] of ins) pos.push(x, y, zb);
  for (const [x, y] of out) pos.push(x, y, zf - 0.4);
  for (const [x, y] of out) pos.push(x, y, zb + 0.4);
  const IF = 0, IB = n, OF = 2 * n, OB = 3 * n;
  for (let i = 0; i < n - 1; i++) {
    const j = i + 1;
    const mx = (ins[i][0] + ins[j][0]) / 2, my = (ins[i][1] + ins[j][1]) / 2;
    // the soffit faces the opening's middle; the rim faces away from it
    const sx = -mx, sy = 9 - my;
    tri(pos, idx, IF + i, IB + i, IF + j, sx, sy, 0); tri(pos, idx, IF + j, IB + i, IB + j, sx, sy, 0);
    tri(pos, idx, IF + i, IF + j, OF + i, 0, 0, -1); tri(pos, idx, OF + i, IF + j, OF + j, 0, 0, -1);
    tri(pos, idx, IB + i, OB + i, IB + j, 0, 0, 1); tri(pos, idx, IB + j, OB + i, OB + j, 0, 0, 1);
    tri(pos, idx, OF + i, OF + j, OB + i, -sx, -sy, 0); tri(pos, idx, OB + i, OF + j, OB + j, -sx, -sy, 0);
  }
  k.add(geo(pos, idx), PAL.iceLight, 'I');
  // 19 icicles inside the soffit, over the middle of the opening only (the glide passes under)
  if (lod === 0) {
    const m = new THREE.Matrix4();
    for (let q = 0; q < 19; q++) {
      const a = PI * (0.25 + (q / 18) * 0.5);
      const x = -hw * Math.cos(a) * 0.97, y = H * Math.pow(Math.sin(a), 0.75) + 0.3;
      const L = 1.2 + 3.5 * Math.abs(Math.sin(q * 2.7));
      m.makeScale(1.4, L, 1.4).setPosition(x, y, -D / 2 + 1 + (q % 3) * 1.6);
      k.add(stalactiteGeo(0).applyMatrix4(m), PAL.iceLight, 'I');
    }
  }
  return k;
}

/** The ice cliff that closes the trench's north end round the shell's last ring (the mouth face). */
function mouthFace(track: Track) {
  const nF = 45; // finer than the shell's rings, so the face's top edge follows the ground
  const inner = Array.from(shellRing(MOUTH, nF, new Float32Array(nF * 3), track));
  const f = roadFrame(MOUTH, newFrame());
  const at = (u: number) => [f.x + f.rx * u, f.z + f.rz * u];
  inner[1] -= 0.5; inner[inner.length - 2] -= 0.5;
  const pos: number[] = [], idx: number[] = [];
  faceRound(inner, f, 27, (u) => { const [x, z] = at(u); return groundHeight(x, z) + 1 - f.y; }, (u) => {
    // down to the ground just outside, where the spur falls away to the rift
    const [x, z] = at(u);
    return Math.min(-1.5, track.terrainHeight(x + f.tx * 4, z + f.tz * 4) - 2 - f.y);
  }, pos, idx, [f.tx, 0, f.tz]);
  // 1 m out of the mountain, so it stands just in front of the shell's last ring
  for (let k = 0; k < pos.length; k += 3) { pos[k] += f.tx; pos[k + 2] += f.tz; }
  return geo(pos, idx);
}

/** The portal's timber frame (LANDMARKS 9.1; its lamp shelves are Tier 2), in its own frame: span
 *  along +x, the road at y 0. */
function portalFrameKit() {
  const k = new Kit('portalFrame');
  for (const s of [-1, 1]) {
    k.add(sbox(1.0, 10.6, 1.0, s * 11.6, -0.4), PAL.timber, 'A', { cell: 'pillar', snow: 0 });
    k.add(box(0.4, 4.4, 0.4).rotateZ(s * 0.62).translate(s * 10.3, 8.4, 0.3), PAL.dtimber, 'A', { snow: 0 });
  }
  k.add(sbox(25.4, 1.1, 1.2, 0, 10.2, 0), PAL.red, 'A', { snow: 0.3 });
  k.add(sbox(25.0, 0.5, 1.0, 0, 9.7, -0.1), PAL.white, 'A', { cell: 'beamBand', repeat: [8, 1], snow: 0 });
  k.add(sbox(25.8, 0.6, 1.4, 0, 11.3, 0), PAL.maroon, 'A');
  k.add(cyl(0.12, 0.12, 0.6, 6, 0, 11.9, 0), PAL.gold, 'A', { cell: 'gold', snow: 0 });
  return k;
}

/** The light shafts: crossed quads from cracks in the ceiling to the floor, 4 m wide at the top and
 *  9 m at the floor, bright down the middle (CITY.md 6.6). */
function buildShafts(track: Track, n: number) {
  const pos: number[] = [], col: number[] = [], fade: number[] = [], idx: number[] = [];
  const f = newFrame(), sl = newSlice();
  const c = new THREE.Color('#bff4ff').multiplyScalar(0.35);
  for (let q = 0; q < n; q++) {
    const s = FORMATIONS.shaftAt[q];
    shellSlice(s, sl);
    roadFrame(s, f);
    const u = (q % 2 ? 1 : -1) * 9;
    const top = ceilingAt(sl, u) - 1.5;
    const cx = f.x + f.rx * u, cz = f.z + f.rz * u;
    const fy = track.terrainHeight(cx, cz);
    for (const ang of [0.4 + q, 0.4 + q + PI / 2]) {
      const ax = Math.cos(ang), az = Math.sin(ang);
      const base = pos.length / 3;
      for (const [w, y, lean] of [[2, f.y + top, 0], [4.5, fy + 0.1, 3]] as const) {
        for (const e of [-1, 0, 1]) {
          pos.push(cx + ax * w * e + f.tx * lean, y, cz + az * w * e + f.tz * lean);
          const k = e === 0 ? 1 : 0;
          col.push(c.r * k, c.g * k, c.b * k);
          fade.push(0);
        }
      }
      for (const e of [0, 1]) idx.push(base + e, base + 3 + e, base + e + 1, base + e + 1, base + 3 + e, base + 4 + e);
    }
  }
  return pos.length ? geo(pos, idx, col, { aFade: [fade, 1] }) : null;
}

/** The glow out of the arch (a cone toward 350 whose strength fades round the camera), its spill on
 *  the snow outside, and the under-glow strip along the kicker band's outer edge. */
function buildGlow(track: Track) {
  const pos: number[] = [], col: number[] = [], fade: number[] = [], idx: number[] = [];
  const glow = new THREE.Color('#3fd0e6');
  const f = roadFrame(MOUTH, newFrame());
  const cy = f.y + 11;
  const ux = Math.cos(ARCH.rot), uz = -Math.sin(ARCH.rot); // across
  const ox = -Math.sin(ARCH.rot), oz = -Math.cos(ARCH.rot); // out of the mountain (toward 350)
  // the cone: a ring of 14 just outside the arch's front face, bright, and a wider dark ring 48 m out
  const S = 14;
  const ring = (rx: number, ry: number, out: number, drop: number, k: number) => {
    const first = pos.length / 3;
    for (let i = 0; i < S; i++) {
      const a = (i / S) * PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      pos.push(ARCH.x + ux * ca * rx + ox * out, cy + sa * ry - drop, ARCH.z + uz * ca * rx + oz * out);
      col.push(glow.r * k, glow.g * k, glow.b * k);
      fade.push(1);
    }
    return first;
  };
  const near = ring(13, 10, 3.5, 0, 0.5), far = ring(24, 17, 48, 6, 0);
  for (let i = 0; i < S; i++) {
    const j = (i + 1) % S;
    idx.push(near + i, far + i, near + j, near + j, far + i, far + j);
  }
  // the spill: a soft quad on the ground outside the mouth, bright at the arch
  const sp = pos.length / 3;
  for (const [d, w, k] of [[4, 14, 0.55], [30, 22, 0]] as const) {
    for (const e of [-1, 1]) {
      const x = ARCH.x + ux * w * e + ox * d, z = ARCH.z + uz * w * e + oz * d;
      pos.push(x, Math.max(track.terrainHeight(x, z), f.y - 6) + 0.25, z);
      col.push(glow.r * k, glow.g * k, glow.b * k);
      fade.push(0);
    }
  }
  idx.push(sp, sp + 2, sp + 1, sp + 1, sp + 2, sp + 3);
  // the kicker band's under-glow strip
  const g = track.gates[1];
  if (g) {
    const st = pos.length / 3;
    const lat = g.side * (g.latOut + 0.15);
    for (let i = g.kickFrom, n = 0; i <= g.launch; i++, n++) {
      for (const dl of [-0.12, 0.12]) {
        const p = track.pointAt(i, lat + dl);
        pos.push(p.x, p.y + 0.1, p.z);
        col.push(glow.r * 0.8, glow.g * 0.8, glow.b * 0.8);
        fade.push(0);
      }
      if (n > 0) { const a = st + (n - 1) * 2, b = st + n * 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    }
  }
  return geo(pos, idx, col, { aFade: [fade, 1] });
}

// ---------------------------------------------------------------- the extra

/** The cave's pieces for the sprint (nothing for any other route). */
export function caveExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  if (track.def.id !== TUNNEL.route) return [];
  setCaveTrack(track);
  const preset = ctx.preset.name;
  const group = new THREE.Group();
  group.name = 'everest-cave';
  const { rock, ice } = shellMaterials();
  // the shell, at two levels of detail
  const shells = ([0, 1] as const).map((lod) => {
    const s = buildShell(track, lod);
    const pair = [soloMesh(s.rock, rock), soloMesh(s.ice, ice)];
    for (const m of pair) {
      m.name = `everest-cave-shell-${lod}`;
      m.receiveShadow = true;
      m.castShadow = false;
      group.add(m);
    }
    return pair;
  });
  // the lid and the portal face
  const terrainMat = createTerrainMaterial();
  terrainMat.polygonOffset = true;
  terrainMat.polygonOffsetFactor = -1;
  terrainMat.polygonOffsetUnits = -2;
  const lid = new THREE.Mesh(buildLid(track, preset === 'high' || preset === 'ultra' ? 4 : 6), terrainMat);
  lid.name = 'everest-cave-lid';
  lid.castShadow = ctx.shadows;
  lid.receiveShadow = true;
  group.add(lid);
  // the cave zone: the arch, the mouth's ice cliff, the columns, the falls and the formations
  const z0 = new Kit('cave0'), z1 = new Kit('cave1');
  z0.take(archKit(0).place(ARCH.x, ARCH.y, ARCH.z, ARCH.rot));
  z1.take(archKit(1).place(ARCH.x, ARCH.y, ARCH.z, ARCH.rot));
  const face = mouthFace(track);
  z0.add(face, PAL.iceLight, 'I');
  z1.add(face.clone(), PAL.iceLight, 'I');
  const f = newFrame(), sl = newSlice();
  const bands = tunnelBands(track);
  for (const c of FORMATIONS.columns) {
    shellSlice(c.s, sl);
    roadFrame(c.s, f);
    const x = f.x + f.rx * c.u, z = f.z + f.rz * c.u;
    const y = track.terrainHeight(x, z) - 0.3;
    const h = f.y + ceilingAt(sl, c.u) - y + 1.2;
    const g = columnGeo(h).translate(x, y, z);
    z0.add(g, PAL.iceLight, 'I');
    z1.add(g.clone(), PAL.iceLight, 'I');
    bands.push({ x, z, r: 4, y0: y, y1: y + 45 });
  }
  for (const fl of FORMATIONS.falls) {
    const g = fallGeo(track, fl.s, fl.side);
    z0.add(g, PAL.iceLight, 'I');
    z1.add(g.clone(), PAL.iceLight, 'I');
  }
  buildFormations(track, preset, [z0, z1]);
  zone('cave').add(z0, z1, 'I');
  // the portal's timber frame and its two flag strings, in the stairs zone
  const pf = roadFrame(PORTAL, newFrame());
  const yaw = Math.atan2(-pf.rz, pf.rx); // the frame's +x along the road's right
  const frame = () => portalFrameKit().place(pf.x - pf.tx * 0.9, pf.y, pf.z - pf.tz * 0.9, yaw);
  zone('stairs').add(frame(), frame(), 'A');
  meshCache.clear();
  profileCache.clear();
  const rockKit = portalRock(track, ctx.preset.terrainDetail);
  zone('stairs').add(rockKit, rockKit, 'A');
  zone('north').add(ledgeRock(track, ctx.preset.terrainDetail, 0), ledgeRock(track, ctx.preset.terrainDetail, 1), 'A');
  zone('north').add(riftRock(track, ctx.preset.terrainDetail, 0), riftRock(track, ctx.preset.terrainDetail, 1), 'A');
  meshCache.clear();
  profileCache.clear();
  for (const side of [-1, 1]) {
    const ax = pf.x + pf.rx * side * 12.7 - pf.tx * 0.9, az = pf.z + pf.rz * side * 12.7 - pf.tz * 0.9;
    const bx = pf.x + pf.rx * side * 24 + pf.tx * 0.5, bz = pf.z + pf.rz * side * 24 + pf.tz * 0.5;
    addFlagString({ x: ax, y: pf.y + 11.6, z: az }, { x: bx, y: Math.min(groundHeight(bx, bz) - 0.5, pf.y + 24), z: bz }, { sag: 0.08 });
  }
  // the light: the shafts (by day), the glow out of the arch, the cave's ambient
  const shaftsGeo = buildShafts(track, FORMATIONS.shafts[preset]);
  const shaftMat = glowMaterial('everest-cave-shafts');
  const shafts = shaftsGeo ? new THREE.Mesh(shaftsGeo, shaftMat.m) : null;
  if (shafts) { shafts.name = 'everest-cave-shafts'; shafts.renderOrder = 2; group.add(shafts); }
  const glowMat = glowMaterial('everest-cave-glow');
  const glow = new THREE.Mesh(buildGlow(track), glowMat.m);
  glow.name = 'everest-cave-glow';
  glow.renderOrder = 2;
  group.add(glow);
  const hemi = new THREE.HemisphereLight(lin('#5fd0e0'), lin('#0f5866'), 0);
  hemi.name = 'everest-cave-ambient';
  group.add(hemi);
  // the cave's box, for the shell's level of detail and the hiding test
  const caveBox = new THREE.Box3();
  for (const m of shells[0]) { m.geometry.computeBoundingBox(); caveBox.union(m.geometry.boundingBox!); }
  const lod1At = ({ low: 250, medium: 350, high: 500, ultra: 700 } as const)[preset];
  const open = openings();
  const P = open.portal, M = open.mouth;
  let shownLod = -1;
  return [{
    object: group,
    bands,
    update(time, atm, camera) {
      const c = camera.position;
      const d = caveBox.distanceToPoint(c);
      const lod = d < lod1At ? 0 : 1;
      if (lod !== shownLod) {
        shownLod = lod;
        for (const m of shells[0]) m.visible = lod === 0;
        for (const m of shells[1]) m.visible = lod === 1;
      }
      hemi.intensity = caveAmbient();
      // hide the outside while the camera is in the shell and neither opening is in its sight
      let hide = false;
      if (d < 1 && caveDepth(c.x, c.y, c.z) > 0) {
        hide = !lineInside(c.x, c.y, c.z, P.x, P.y, P.z) && !lineInside(c.x, c.y, c.z, M.x, M.y, M.z);
      }
      CAVE_VIEW.hideOutside = hide;
      // the shafts by day only; the glow brighter at night, shimmering, and faded round the camera
      const day = 1 - Math.min(1, Math.max(0, (atm.lights - 0.2) / 0.4));
      if (shafts) {
        shafts.visible = day > 0.01 && d < 400;
        shaftMat.m.color.setScalar(day);
      }
      const shimmer = 0.95 + 0.05 * Math.sin(time * 3.1) * Math.sin(time * 1.7 + 0.6);
      glowMat.m.color.setScalar((0.6 + atm.lights) * shimmer);
      const ax = c.x - ARCH.x, az = c.z - ARCH.z;
      glowMat.uFade.value = coneAlpha(Math.hypot(ax, c.y - (ARCH.y + 11), az), -ax * Math.sin(ARCH.rot) - az * Math.cos(ARCH.rot));
    },
    setShadows(on) {
      lid.castShadow = on;
    },
    dispose() {
      for (const pair of shells) for (const m of pair) { m.geometry.dispose(); m.dispose(); }
      lid.geometry.dispose();
      terrainMat.dispose();
      shafts?.geometry.dispose();
      shaftMat.m.dispose();
      glow.geometry.dispose();
      glowMat.m.dispose();
      CAVE_VIEW.hideOutside = false;
      group.clear();
    },
  }];
}
