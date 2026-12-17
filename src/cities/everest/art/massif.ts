// The far massif: the summit, the Wall, the West Spire and the Lantern, in three levels of detail
// (CITY.md 7.3, LANDMARKS 4.6-4.7). Ported from docs/cities/everest/lm/massifMesh.ts: ridge-aligned
// polar grids (the summit, the spire, the Lantern) and a strip along the Wall's crest, so every ridge
// is a row of vertices; each hero keeps only the triangles where it is the top surface, those under
// the cloud deck go, and so do those no route viewpoint can face; the rest are painter-sorted far to
// near into one index buffer. Drawn as Japan's volcano is drawn (gl_Position.z = w, no depth write,
// renderOrder -9, never frustum-culled), with its own haze, alpenglow and moonlight.
//
// The geometry is built the first time a route asks for it (never at import), then cached per LOD.

import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { getTextures } from '../../../render/textures';
import { sunSideGLSL } from '../../../render/shaderChunks';
import { Simplex } from '../../../core/rng';
import { summitH, wallH, spireH, lanternH, SUMMIT, WALL, WEST_SPIRE, LANTERN, SUMMIT_FACES, SPIRE_FACES } from '../massif';
import { CLOUD_Y } from '../places';
import { ALPENGLOW } from '../sky';
import { plumeGeometry, plumeVisibility } from './sky';
import { CAVE_VIEW } from '../tunnel';

const R = Math.PI / 180;
const nC = new Simplex(4242);

// ---------------------------------------------------------------- the mesh (lm/massifMesh.ts)

/** Every place a camera can be on either route (eye heights), for the back-face cull. */
export const VIEWERS: [number, number, number][] = [
  [0, 102.5, 30], [0, 103, 200], [32, 108, -486], [150, 118, -700], [200, 126, -1100], [180, 140, -1450],
  [180, 163, -1880], [300, 230, -2200], [219, 262, -2480], [172.7, 293.2, -2878], [155, 300, -2970],
  [150, 297, -3070], [127.6, 301.5, -3282.4], [130, 300, -3500], [-60, 117, -1000], [-60, 110, -600],
  [-80, 106, -200], [100, 100, 60], [200, 298, -3013], [194, 298, -2902],
];
/** The painter's reference point: the middle of the routes. */
export const SORT_FROM: [number, number, number] = [150, 200, -1500];

type H = (x: number, z: number) => number;
/** the whole massif's height given this hero's own height there (the other three heroes' max) */
type Top = (x: number, z: number, own: number) => number;
const topOf = (others: H[]): Top => (x, z, own) => { let m = own; for (const f of others) m = Math.max(m, f(x, z)); return m; };
/** x, y, z and the whole massif's height there (the trim test) */
type P3 = [number, number, number, number];
export interface Grid { P: P3[][]; closed: boolean }

/** rings x spokes around (cx, cz); spoke bearings in degrees (sorted), ring radii from 0 */
function polar(h: H, top: Top, cx: number, cz: number, rings: number[], spokes: number[]): Grid {
  const P: P3[][] = [];
  for (const r of rings) {
    const row: P3[] = [];
    for (const b of spokes) {
      const x = cx + r * Math.sin(b * R), z = cz - r * Math.cos(b * R);
      { const y = h(x, z); row.push([x, y, z, top(x, z, y)]); }
    }
    P.push(row);
  }
  return { P, closed: true };
}

/** rows along a polyline [x, z] every `step` m, columns at lateral offsets (right of travel +) */
function strip(h: H, top: Top, line: [number, number][], step: number, offsets: number[]): Grid {
  const P: P3[][] = [];
  const segs: { a: [number, number]; d: [number, number]; L: number }[] = [];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
    segs.push({ a, d: [dx / L, dz / L], L });
  }
  const total = segs.reduce((s, g) => s + g.L, 0);
  const n = Math.ceil(total / step);
  for (let k = 0; k <= n; k++) {
    let u = (k / n) * total, i = 0;
    while (i < segs.length - 1 && u > segs[i].L) { u -= segs[i].L; i++; }
    const g = segs[i];
    // averaged direction near corners keeps offset rows from crossing
    const g2 = segs[Math.min(segs.length - 1, i + (u > g.L - 60 ? 1 : 0))], g0 = segs[Math.max(0, i - (u < 60 ? 1 : 0))];
    let tx = g.d[0] + 0.5 * (g2.d[0] + g0.d[0]), tz = g.d[1] + 0.5 * (g2.d[1] + g0.d[1]);
    const tl = Math.hypot(tx, tz); tx /= tl; tz /= tl;
    const px = g.a[0] + g.d[0] * u, pz = g.a[1] + g.d[1] * u;
    const row: P3[] = [];
    for (const o of offsets) {
      const x = px - tz * o, z = pz + tx * o; // right of travel: (-tz, tx)
      { const y = h(x, z); row.push([x, y, z, top(x, z, y)]); }
    }
    P.push(row);
  }
  return { P, closed: false };
}

/** the massif's colours (LANDMARKS 4.7; snow #dfe6ec, CITY.md 3.1) */
export const MASSIF_COLOURS = {
  snow: '#dfe6ec', firn: '#d3dde8', ice: '#b6cde3', dark: '#3f3d3c', rock: '#575350',
  grey: '#6f6b67', band: '#b8a77c', wallRock: '#4a4846',
} as const;
type ColKey = keyof typeof MASSIF_COLOURS;
type Colour = (x: number, y: number, z: number, ny: number) => ColKey;

/** the slope's gradient (rise over run) from the normal's y */
const grad = (ny: number) => Math.sqrt(Math.max(0, 1 - ny * ny)) / Math.max(0.05, ny);

const summitColour: Colour = (x, y, z, ny) => {
  const g = grad(ny), w = nC.noise(x * 0.012, z * 0.012), streak = nC.noise(x * 0.035, y * 0.005);
  if (y > 1188) return 'snow'; // the summit's snow cap
  const band = y + 14 * w;
  if (g < 0.98) return y > 860 ? (streak > -0.2 ? 'snow' : 'firn') : w > 0.5 ? 'ice' : (y % 90) < 12 ? 'ice' : 'snow';
  if (y > 560) {
    if (band > 1010 && band < 1048) return 'band'; // the pale band
    if (band > 978 && band <= 1010) return 'grey';
    return streak > 0.58 ? 'firn' : 'dark'; // wind-scoured rock, snow down a few gullies
  }
  if (g > 1.2) return streak > 0.4 ? 'firn' : 'rock';
  return w > 0.45 ? 'ice' : 'snow';
};
const wallColour: Colour = (x, y, z, ny) => {
  const g = grad(ny), w = nC.noise(x * 0.006, z * 0.006), v = nC.noise(x * 0.03, y * 0.004);
  if (g > 1.25 && (w > -0.15 || v > 0.3)) return 'wallRock';
  if (y > 880 && g > 1.0) return v > 0 ? 'dark' : 'wallRock';
  const f = Math.sin(x * 0.11 + z * 0.07 + 3 * w); // fluted snow with thin blue-ice runnels
  return f > 0.82 ? 'ice' : g > 0.8 ? 'firn' : 'snow';
};
const spireColour: Colour = (x, y, z, ny) => {
  const g = grad(ny), w = nC.noise(x * 0.015, z * 0.015);
  const bear = Math.atan2(x - WEST_SPIRE.x, -(z - WEST_SPIRE.z));
  const flute = Math.sin(bear * 46 + 2.5 * w + y * 0.004);
  if (y > WEST_SPIRE.y - 25) return 'snow';
  // thin rock ribs between firn runnels (the prototype's wider ribs read as a mosaic at 2.3 km)
  if (g > 1.2) return flute > 0.6 ? (y > 700 ? 'rock' : 'grey') : 'firn';
  const v = nC.noise(x * 0.006, z * 0.006 + 3.1);
  if (g > 0.75) return flute > 0.7 && v > -0.25 ? 'grey' : ((y + 20 * w) % 80) < 9 ? 'ice' : 'firn';
  return w > 0.45 || ((y + 20 * w) % 80) < 9 ? 'ice' : 'snow';
};
const lanternColour: Colour = (x, y, z, ny) => {
  const g = grad(ny), w = nC.noise(x * 0.02, z * 0.02);
  const dg = Math.hypot((x - 600) / 66, (z - 3449) / 20);
  if (dg < 1.1 && y > 670) return dg > 0.85 || ny < 0.5 ? 'ice' : 'snow'; // the hanging glacier
  if (g > 1.5) return w > 0.15 ? 'firn' : 'rock';
  if (g > 1.0) return w > -0.25 ? 'snow' : 'rock';
  return w > 0.5 ? 'ice' : 'snow';
};

interface Tris { pos: number[]; col: ColKey[] }

/** The kept triangles of a grid as [row, column] corners (upward winding): drop those under the
 *  cloud deck, those where another hero is on top, and those no viewer can face. */
export function keptTriangles(g: Grid): [number, number][][] {
  const P = g.P, rows = P.length, cn = P[0].length;
  const under = CLOUD_Y - 8;
  const out: [number, number][][] = [];
  const tri = (ia: [number, number], ib: [number, number], ic: [number, number]) => {
    const a = P[ia[0]][ia[1]];
    let b = P[ib[0]][ib[1]], c = P[ic[0]][ic[1]];
    if (a[1] < under && b[1] < under && c[1] < under) return;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const l2 = nx * nx + ny * ny + nz * nz;
    if (l2 < 1e-6) return;
    // each hero keeps only the triangles where it is the top surface, so the four never overlap
    if (a[1] < a[3] - 0.5 && b[1] < b[3] - 0.5 && c[1] < c[3] - 0.5) return;
    if (ny < 0) { const t = b; b = c; c = t; const ti = ib; ib = ic; ic = ti; nx = -nx; ny = -ny; nz = -nz; } // upward winding
    const l = Math.sqrt(l2); nx /= l; ny /= l; nz /= l;
    const mx = (a[0] + b[0] + c[0]) / 3, my = (a[1] + b[1] + c[1]) / 3, mz = (a[2] + b[2] + c[2]) / 3;
    for (const v of VIEWERS) {
      const dx = v[0] - mx, dy = v[1] - my, dz = v[2] - mz;
      if (nx * dx + ny * dy + nz * dz > -0.02 * Math.sqrt(dx * dx + dy * dy + dz * dz)) { out.push([ia, ib, ic]); return; }
    }
  };
  for (let i = 0; i + 1 < rows; i++) {
    const last = g.closed ? cn : cn - 1;
    for (let j = 0; j < last; j++) {
      const j2 = (j + 1) % cn;
      const a: [number, number] = [i, j], b: [number, number] = [i, j2], c: [number, number] = [i + 1, j], d: [number, number] = [i + 1, j2];
      if (i === 0 && g.closed) { tri(a, c, d); continue; } // the apex ring is one point
      if (Math.abs(P[i][j][1] - P[i + 1][j2][1]) < Math.abs(P[i][j2][1] - P[i + 1][j][1])) { tri(a, c, d); tri(a, d, b); } else { tri(a, c, b); tri(b, c, d); }
    }
  }
  return out;
}

/** append a grid's kept triangles and their colours */
function mesh(out: Tris, g: Grid, colour: Colour) {
  for (const t of keptTriangles(g)) {
    const [a, b, c] = t.map(([i, j]) => g.P[i][j]);
    out.pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    out.col.push(colour((a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3, (a[2] + b[2] + c[2]) / 3, ny / Math.hypot(nx, ny, nz)));
  }
}

/** the bearings where two adjacent faces of a pyramid meet (its ridges) */
function ridgeBearings(faces: [number, number][]) {
  const out: number[] = [];
  let prev = -1;
  for (let b = 0; b <= 360; b += 0.25) {
    let best = -1, bi = 0;
    faces.forEach(([fb, s], i) => { const v = s * Math.cos((b - fb) * R); if (v > best) { best = v; bi = i; } });
    if (prev >= 0 && bi !== prev) out.push(b - 0.125);
    prev = bi;
  }
  return out;
}

/** spokes: every `base` degrees, every `fine` degrees inside sectors, plus exact extras */
function spokes(base: number, fine: number, sectors: [number, number][], extra: number[]) {
  const s = new Set<number>();
  for (let b = 0; b < 360; b += base) s.add(+b.toFixed(3));
  for (const [a, z] of sectors) for (let b = a; b <= z; b += fine) s.add(+(((b % 360) + 360) % 360).toFixed(3));
  for (const e of extra) s.add(+(((e % 360) + 360) % 360).toFixed(3));
  const arr = [...s].sort((p, q) => p - q);
  return arr.filter((b, i) => i === 0 || b - arr[i - 1] > 0.4);
}

function ringsTo(rmax: number, first: number, k: number, scale: number) {
  const r = [0];
  let v = first * scale;
  while (v < rmax) { r.push(v); v *= Math.pow(k, scale); }
  r.push(rmax);
  return r;
}

export type MassifLod = 'low' | 'medium' | 'high';
interface LodSpec { base: number; fine: number; ringScale: number; wallStep: number; wallCols: number[] }
const LODS: Record<MassifLod, LodSpec> = {
  low: { base: 12, fine: 4, ringScale: 1.8, wallStep: 55, wallCols: [-1600, -600, -260, -90, 0, 90, 260, 600, 1000, 1500] },
  medium: { base: 8, fine: 2.5, ringScale: 1.3, wallStep: 34, wallCols: [-1600, -650, -380, -200, -90, -30, 0, 30, 90, 200, 380, 650, 1000, 1500] },
  high: { base: 5, fine: 1.5, ringScale: 1, wallStep: 22, wallCols: [-1600, -700, -450, -280, -160, -80, -30, 0, 30, 80, 160, 280, 450, 700, 1050, 1500] },
};

/** the preset's massif LOD: Low, Medium, then High for High and Ultra */
export const massifLod = (preset: string): MassifLod => (preset === 'low' ? 'low' : preset === 'medium' ? 'medium' : 'high');

export interface MassifBuild {
  geometry: THREE.BufferGeometry;
  /** triangles per hero, and in all */
  tris: { summit: number; wall: number; spire: number; lantern: number; total: number };
  /** build time (ms) */
  ms: number;
}

/** The Wall's crest line for its strip, run on past its east end (2900, -4620, 640 m) until its
 *  flanks have fallen under the deck there, so the strip has no open end above the cloud. */
const WALL_LINE: [number, number][] = (() => {
  const line = WALL.map(([x, z]) => [x, z] as [number, number]);
  const [ax, az] = line[line.length - 2], [bx, bz] = line[line.length - 1], L = Math.hypot(bx - ax, bz - az);
  line.push([bx + ((bx - ax) / L) * 900, bz + ((bz - az) / L) * 900]);
  return line;
})();

/** The four heroes' grids at a LOD, with their colourings (summit, Wall, West Spire, Lantern). Every
 *  grid reaches down under the deck at its outer ring, outer columns and ends (the look test). */
export function massifGrids(lod: MassifLod): { name: 'summit' | 'wall' | 'spire' | 'lantern'; grid: Grid; colour: Colour }[] {
  const l = LODS[lod];
  return [
    { name: 'summit', colour: summitColour, grid: polar(summitH, topOf([wallH, spireH, lanternH]), SUMMIT.x, SUMMIT.z, ringsTo(3200, 14, 1.28, l.ringScale),
      spokes(l.base, l.fine, [[95, 125], [255, 300], [175, 215]], [...ridgeBearings(SUMMIT_FACES), 106.5, 107.4, 108.4, 114.1, 117.9, 268, 274])) },
    { name: 'wall', colour: wallColour, grid: strip(wallH, topOf([summitH, spireH, lanternH]), WALL_LINE, l.wallStep, l.wallCols) },
    // out to 2400 m: at 1000 m the spire's ridges still stood 200-300 m above the deck (a cut edge)
    { name: 'spire', colour: spireColour, grid: polar(spireH, topOf([summitH, wallH, lanternH]), WEST_SPIRE.x, WEST_SPIRE.z, ringsTo(2400, 16, 1.36, l.ringScale),
      spokes(l.base * 1.5, l.fine * 1.6, [[105, 175], [240, 280]], ridgeBearings(SPIRE_FACES))) },
    { name: 'lantern', colour: lanternColour, grid: polar(lanternH, topOf([summitH, wallH, spireH]), LANTERN.x, LANTERN.z, ringsTo(1500, 8, 1.3, l.ringScale),
      spokes(l.base, l.fine, [[55, 85], [275, 310], [330, 30]], ridgeBearings([[350, 2.6], [80, 2.4], [170, 2.2], [260, 2.4]]))) },
  ];
}

const built = new Map<MassifLod, MassifBuild>();

/** Build (or take from the cache) the massif's geometry at a LOD: non-indexed positions with creased
 *  normals and per-triangle colours (`aCol`), and an index buffer in painter's order from SORT_FROM. */
export function massifGeometry(lod: MassifLod): MassifBuild {
  const hit = built.get(lod);
  if (hit) return hit;
  const t0 = performance.now();
  const parts: Tris = { pos: [], col: [] };
  const counts: number[] = [];
  const go = (f: () => void) => { const n0 = parts.col.length; f(); counts.push(parts.col.length - n0); };
  for (const { grid, colour } of massifGrids(lod)) go(() => mesh(parts, grid, colour));

  const raw = new THREE.BufferGeometry();
  raw.setAttribute('position', new THREE.Float32BufferAttribute(parts.pos, 3));
  // smooth across faces and facets, sharp along crests and tower edges
  const g = toCreasedNormals(raw, 35 * R);
  raw.dispose();
  const n = parts.col.length;
  const col = new Float32Array(n * 9);
  const c = new THREE.Color();
  const lin = {} as Record<ColKey, [number, number, number]>;
  for (const k of Object.keys(MASSIF_COLOURS) as ColKey[]) { c.set(MASSIF_COLOURS[k]); lin[k] = [c.r, c.g, c.b]; }
  // each corner blends its triangle's colour with the mean of every triangle meeting there, so the
  // flutes, bands and rock ribs read as soft streaks at 2-6 km rather than a mosaic of facets
  const P = parts.pos;
  const key = (j: number) => Math.round(P[j] * 4) * 1e5 + Math.round(P[j + 2] * 4); // |z| x 4 < 5e4
  const sum = new Map<number, number[]>();
  for (let i = 0; i < n; i++) {
    const v = lin[parts.col[i]];
    for (let k = 0; k < 3; k++) {
      const kk = key(i * 9 + k * 3);
      const a = sum.get(kk) ?? [0, 0, 0, 0];
      a[0] += v[0]; a[1] += v[1]; a[2] += v[2]; a[3]++;
      sum.set(kk, a);
    }
  }
  const ends = [counts[0], counts[0] + counts[1], counts[0] + counts[1] + counts[2], n];
  for (let i = 0, h = 0; i < n; i++) {
    while (i >= ends[h]) h++;
    const own = OWN[h], v = lin[parts.col[i]];
    for (let k = 0; k < 3; k++) {
      const a = sum.get(key(i * 9 + k * 3))!;
      for (let ch = 0; ch < 3; ch++) col[i * 9 + k * 3 + ch] = own * v[ch] + (1 - own) * (a[ch] / a[3]);
    }
  }
  // the Milky Way rides in the same draw: its triangles go after the massif's in the buffers and
  // first in the index, so the mountains always paint over it
  const way = milkyWay();
  const nb = way.col.length / 9;
  // the plume rides in the same draw too, last in the index so it paints over the summit (it was
  // renderOrder -8 after the massif's -9); both windings, since its ribbons are seen from either side
  const plume = plumeTriangles(lod);
  const np = plume.col.length / 9;
  const cp = g.getAttribute('position').array as Float32Array, cn = g.getAttribute('normal').array as Float32Array;
  const all = n + nb + np;
  const pos = new Float32Array(all * 9), nor = new Float32Array(all * 9), cols = new Float32Array(all * 9);
  pos.set(cp); pos.set(way.pos, n * 9); pos.set(plume.pos, (n + nb) * 9);
  nor.set(cn); nor.set(way.nor, n * 9); nor.set(plume.nor, (n + nb) * 9);
  cols.set(col); cols.set(way.col, n * 9); cols.set(plume.col, (n + nb) * 9);
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('aCol', new THREE.BufferAttribute(cols, 3));
  const index = new Uint32Array(all * 3);
  for (let i = 0; i < nb * 3; i++) index[i] = n * 3 + i;
  for (let i = 0; i < np * 3; i++) index[(nb + n) * 3 + i] = (n + nb) * 3 + i;
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.userData.massifTris = n;
  g.userData.skyTris = nb;
  g.userData.plumeTris = np;
  sortMassif(g, SORT_FROM[0], SORT_FROM[1], SORT_FROM[2]);
  g.computeBoundingSphere();
  const [summit, wall, spire, lantern] = counts;
  const out = { geometry: g, tris: { summit, wall, spire, lantern, total: n }, ms: performance.now() - t0 };
  built.set(lod, out);
  return out;
}

/** The Milky Way's great circle (ATMOSPHERE 5.7): its pole, so it rises at bearing 080, peaks 30° up
 *  at 350 (over the summit) and sets at 260; and its half-width (radians) and segments. */
export const MILKY_WAY = { pole: [0.087, 0.866, 0.492] as [number, number, number], half: 0.2, segments: 72 };

/** The band as triangles of directions (x 1000 m, placed round the camera in the shader), flagged by
 *  aCol = (-1, across -1..1, along 0..1). */
function milkyWay() {
  const P = new THREE.Vector3(...MILKY_WAY.pole).normalize();
  const e1 = new THREE.Vector3(1, 0, 0).sub(P.clone().multiplyScalar(P.x)).normalize();
  const e2 = new THREE.Vector3().crossVectors(P, e1);
  const N = MILKY_WAY.segments, rows = [-1, -0.5, 0, 0.5, 1];
  const at = (i: number, v: number) => {
    const t = (i / N) * Math.PI * 2;
    return e1.clone().multiplyScalar(Math.cos(t)).addScaledVector(e2, Math.sin(t)).addScaledVector(P, v * MILKY_WAY.half).normalize().multiplyScalar(1000);
  };
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  const tri = (p: [number, number][]) => {
    const q = p.map(([i, v]) => at(i, v));
    // seen from the camera at its centre, every triangle must wind counter-clockwise (front side)
    const nrm = new THREE.Vector3().subVectors(q[1], q[0]).cross(new THREE.Vector3().subVectors(q[2], q[0]));
    if (nrm.dot(q[0]) > 0) { p = [p[0], p[2], p[1]]; q.splice(0, 3, q[0], q[2], q[1]); }
    for (let k = 0; k < 3; k++) { pos.push(q[k].x, q[k].y, q[k].z); nor.push(0, 1, 0); col.push(-1, p[k][1], p[k][0] / N); }
  };
  for (let i = 0; i < N; i++) {
    if (at(i, 0).y < -300 && at(i + 1, 0).y < -300) continue; // well under the horizon: the deck hides it
    for (let r = 0; r + 1 < rows.length; r++) {
      const a = rows[r], b = rows[r + 1];
      tri([[i, a], [i + 1, a], [i, b]]);
      tri([[i + 1, a], [i + 1, b], [i, b]]);
    }
  }
  return { pos, nor, col };
}

/** The plume's triangles (art/sky.ts's two crossed ribbons, Low's or Medium's segments; High and
 *  Ultra take Medium's), each in both windings, flagged by aCol = (-2, along, across). */
function plumeTriangles(lod: MassifLod) {
  const g = plumeGeometry(lod === 'low' ? 'low' : 'medium');
  const P = g.getAttribute('position'), N = g.getAttribute('normal'), U = g.getAttribute('uv'), I = g.getIndex()!;
  const pos: number[] = [], nor: number[] = [], col: number[] = [];
  for (let t = 0; t < I.count; t += 3) {
    for (const order of [[0, 1, 2], [0, 2, 1]]) for (const k of order) {
      const v = I.getX(t + k);
      pos.push(P.getX(v), P.getY(v), P.getZ(v));
      nor.push(N.getX(v), N.getY(v), N.getZ(v));
      col.push(-2, U.getX(v), U.getY(v));
    }
  }
  g.dispose();
  return { pos, nor, col };
}

/** how much of a corner's colour is its own triangle's (the rest is its neighbours' mean), per hero:
 *  the summit stays a crisp dark pyramid with its bands; the spire's flutes blend most */
const OWN = [0.85, 0.5, 0.3, 0.5];

// scratch for the painter's sort, grown once to the largest LOD (a re-sort never allocates)
let sortKey = new Uint16Array(0);
let sortOrder = new Uint32Array(0);
const BUCKETS = 4096;
const bucketStart = new Uint32Array(BUCKETS + 1);

/** Write the index buffer so the triangles draw far to near from (x, y, z): a counting sort on the
 *  centroid distance quantised into 4,096 steps (about 3 m across the massif's 12 km), O(n) and
 *  allocation-free, so High and Ultra's re-sort every 300 m costs well under a millisecond. */
export function sortMassif(g: THREE.BufferGeometry, x: number, y: number, z: number) {
  const p = g.getAttribute('position').array as Float32Array;
  const idx = g.getIndex()!;
  const ia = idx.array as Uint32Array;
  const n: number = g.userData.massifTris ?? ia.length / 3, off: number = g.userData.skyTris ?? 0;
  if (sortKey.length < n) { sortKey = new Uint16Array(n); sortOrder = new Uint32Array(n); }
  let lo = Infinity, hi = 0;
  for (let i = 0; i < n; i++) {
    const o = i * 9;
    const dx = (p[o] + p[o + 3] + p[o + 6]) / 3 - x, dy = (p[o + 1] + p[o + 4] + p[o + 7]) / 3 - y, dz = (p[o + 2] + p[o + 5] + p[o + 8]) / 3 - z;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < lo) lo = d;
    if (d > hi) hi = d;
  }
  const scale = (BUCKETS - 1) / Math.max(1e-3, hi - lo);
  bucketStart.fill(0);
  for (let i = 0; i < n; i++) {
    const o = i * 9;
    const dx = (p[o] + p[o + 3] + p[o + 6]) / 3 - x, dy = (p[o + 1] + p[o + 4] + p[o + 7]) / 3 - y, dz = (p[o + 2] + p[o + 5] + p[o + 8]) / 3 - z;
    // far first: bucket 0 is the farthest
    const k = (BUCKETS - 1) - Math.floor((Math.sqrt(dx * dx + dy * dy + dz * dz) - lo) * scale);
    sortKey[i] = k;
    bucketStart[k + 1]++;
  }
  for (let k = 0; k < BUCKETS; k++) bucketStart[k + 1] += bucketStart[k];
  for (let i = 0; i < n; i++) sortOrder[bucketStart[sortKey[i]]++] = i;
  for (let i = 0; i < n; i++) {
    const t = sortOrder[i] * 3, o = (off + i) * 3;
    ia[o] = t; ia[o + 1] = t + 1; ia[o + 2] = t + 2;
  }
  idx.needsUpdate = true;
}

// ---------------------------------------------------------------- the haze every far piece shares

/** GLSL: the scene's own fog by true distance and height (shaderChunks' formula), its colour on the
 *  sun's side of the sky, from the `haze` uniforms below. Needs sunSideGLSL. */
export const HAZE_GLSL = /* glsl */ `
uniform vec3 uFog, uFogSun, uSunDir, uGlowC;
uniform float uFogD;
vec3 evHaze(vec3 col, vec3 wp) {
  vec3 d = wp - cameraPosition;
  float dist = length(d);
  d /= max(dist, 1e-3);
  float hgt = exp(-max(wp.y - 2.0, 0.0) * 0.012);
  float f = 1.0 - exp(-uFogD * uFogD * dist * dist * mix(0.3, 1.25, hgt));
  vec3 fc = mix(uFog, uFogSun, dwSunSide(d, uSunDir)) + uGlowC * pow(max(dot(d, uSunDir), 0.0), 8.0);
  return mix(col, fc, f);
}`;

/** The uniforms HAZE_GLSL reads, plus the light every far piece uses. */
export function hazeUniforms(): Record<string, THREE.IUniform> {
  return {
    uFog: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() }, uFogD: { value: 0.0002 },
    uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uGlowC: { value: new THREE.Color() },
    uSunColor: { value: new THREE.Color() }, uSunI: { value: 1 },
  };
}

/** Whether the last `setHaze` took the outside's haze from CAVE_VIEW (tests read it). */
export const HAZE_SOURCE = { fromCave: false };

/** Fill the haze uniforms from the atmosphere, or from CAVE_VIEW.outside while it is valid (the cave
 *  light changes the scene's fog and sun; the far pieces keep the outside's: CITY.md 6.7). */
export function setHaze(u: Record<string, THREE.IUniform>, a: Atmosphere) {
  const o = CAVE_VIEW.outside;
  HAZE_SOURCE.fromCave = o.valid;
  if (o.valid) {
    (u.uFog.value as THREE.Color).setRGB(o.r, o.g, o.b);
    u.uFogD.value = o.fogDensity;
    u.uSunI.value = o.sunIntensity;
  } else {
    (u.uFog.value as THREE.Color).copy(a.fogColor);
    u.uFogD.value = a.fogDensity;
    u.uSunI.value = a.sunIntensity;
  }
  (u.uFogSun.value as THREE.Color).copy(a.fogSun);
  (u.uSunDir.value as THREE.Vector3).copy(a.sunDir);
  (u.uSunColor.value as THREE.Color).copy(a.sunColor);
  // the sun's glow in the haze, as world.ts sets it for the shared fog
  const s = THREE.MathUtils.smoothstep(a.sunDir.y, -0.06, 0.04);
  (u.uGlowC.value as THREE.Color).copy(a.sunColor).multiplyScalar(0.12 * a.glow * s);
}

/** The alpenglow's strength from the sun's elevation (degrees): max(0, 1 - |e - 1.5| / 4.5). */
export function alpenglowK(sunElevationDeg: number) {
  return Math.max(0, 1 - Math.abs(sunElevationDeg - 1.5) / 4.5);
}

/** How much of the far massif the clouds leave: 1 - smoothstep(0.5, 0.95, cloud). */
export function massifVisibility(cloud: number) {
  return 1 - THREE.MathUtils.smoothstep(cloud, 0.5, 0.95);
}

/** How much of a clear, starry night it is (0 by day and at dusk, 1 under full stars with no cloud):
 *  the Milky Way, the starlit snow and the starlit deck follow it. */
export function nightness(a: Atmosphere) {
  return THREE.MathUtils.smoothstep(a.stars, 0.5, 0.9) * (1 - THREE.MathUtils.smoothstep(a.cloudCover, 0.3, 0.7));
}

/** The cloud deck's mean colour at this hour (the mist skirt fades the massif's foot into it): the
 *  deck's own formula with the relief's mean light (art/sky.ts). */
export function deckColour(a: Atmosphere, out: THREE.Color) {
  const lit = THREE.MathUtils.clamp(a.sunDir.y * 0.6 + 0.4, 0, 1);
  const vis = THREE.MathUtils.smoothstep(a.sunDir.y, -0.04, 0.06);
  out.copy(a.cloudShade).lerp(a.cloudLit, lit).multiplyScalar((0.55 + 0.45 * vis) * 0.85);
  // the starlit night term, with the relief's mean moonlight (flat tops), as the deck adds it
  const night = nightness(a);
  if (night > 0) {
    const k = night * (0.5 + 0.5 * THREE.MathUtils.clamp(a.moonDir.y * 0.6 + 0.4, 0, 1));
    out.r += (a.cloudLit.r * 0.9 + 0.05) * k; out.g += (a.cloudLit.g * 0.9 + 0.06) * k; out.b += (a.cloudLit.b * 0.9 + 0.09) * k;
  }
  // the gaps darken a little of every few hundred metres
  return out.multiplyScalar(0.96);
}

// ---------------------------------------------------------------- M_MASSIF

const vert = /* glsl */ `
attribute vec3 aCol;
varying vec3 vWP;
varying vec3 vN;
varying vec3 vCol;
void main() {
  vCol = aCol;
  vN = normal;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  if (aCol.x < -0.5 && aCol.x > -1.5) wp.xyz = cameraPosition + position; // the Milky Way: a direction, round the camera
  vWP = wp.xyz;
  vec4 p = projectionMatrix * viewMatrix * wp;
  p.z = p.w; // at the far plane: never clipped; nearer land hides it with real depth
  gl_Position = p;
}`;

const frag = /* glsl */ `
uniform vec3 uMoonDir, uZenith, uHorizon, uAway, uAlpen, uDeck, uSunColor;
uniform float uSunI, uEnv, uMoon, uAlpK, uGlow, uVis, uNight, uPlumeVis, uTime;
uniform vec3 uLit, uShade;
uniform sampler2D uNoise;
varying vec3 vWP;
varying vec3 vN;
varying vec3 vCol;
${sunSideGLSL}
${HAZE_GLSL}
void main() {
  if (vCol.x < -1.5) {
    // the plume (ATMOSPHERE 5.6): an fbm alpha racing along the ribbons, between the cloud colours
    vec2 uv = vCol.yz;
    vec2 q = uv * vec2(6.0, 1.6) - vec2(uTime * 0.09, 0.0);
    float f = texture2D(uNoise, q * 0.25).r * 0.6 + texture2D(uNoise, q * 0.61 + 0.3).g * 0.4;
    float u = uv.x;
    float pa = smoothstep(0.28, 0.62, f) * sin(3.14159 * uv.y) * pow(1.0 - u, 0.7) * smoothstep(0.0, 0.03, u);
    vec3 V = normalize(vWP - cameraPosition);
    float lit = 0.5 + 0.5 * abs(dot(uSunDir, normalize(vN)));
    float pday = smoothstep(-0.04, 0.06, uSunDir.y);
    vec3 pc = mix(uShade, uLit, lit) * (0.6 + 0.4 * pday);
    pc += uFogSun * pow(max(dot(V, uSunDir), 0.0), 6.0) * 0.5;
    pc += uAlpen * uAlpK * 0.5;
    gl_FragColor = vec4(evHaze(pc, vWP), clamp(pa * 1.1, 0.0, 0.9) * uPlumeVis);
    return;
  }
  if (vCol.x < -0.5) {
    // the Milky Way: a soft glow with dark dust lanes, only on clear nights (the sky's stars do the rest)
    float v = vCol.y, u = vCol.z;
    vec4 nz = texture2D(uNoise, vec2(u * 3.0, v * 0.25 + 0.5));
    vec4 nf = texture2D(uNoise, vec2(u * 9.0 + 0.37, v * 0.7 + 0.2));
    float core = exp(-v * v * 5.0);
    float lanes = mix(0.25, 1.0, smoothstep(0.38, 0.55, nz.g + 0.15 * (nf.r - 0.5)));
    float up = smoothstep(0.02, 0.2, normalize(vWP - cameraPosition).y);
    float a = core * (0.5 + 0.5 * nz.r) * (0.8 + 0.4 * nf.b) * lanes * 0.4 * up * uNight;
    gl_FragColor = vec4(0.2, 0.22, 0.3, clamp(a, 0.0, 0.45));
    return;
  }
  vec3 n = normalize(vN);
  // the face's own frame: across the fall line and down it, 1:6, for streaks and a normal wobble
  vec2 fl = normalize(n.xz + vec2(1e-4, 0.0));
  vec2 ac = vec2(-fl.y, fl.x);
  vec4 nz = texture2D(uNoise, vec2(dot(vWP.xz, ac) / 70.0, (vWP.y - dot(vWP.xz, fl) * 0.3) / 420.0));
  float s = nz.r + 0.5 * nz.g - 0.75;
  n = normalize(n + vec3(ac.x, 0.0, ac.y) * s * 0.28);
  float snowy = smoothstep(0.25, 0.5, dot(vCol, vec3(0.3, 0.59, 0.11)));
  // streaks: snow darkened by up to 15 %, rock lightened by up to 10 %
  vec3 alb = vCol * (1.0 + s * mix(0.13, -0.2, snowy));
  vec3 L = normalize(uSunDir);
  float day = smoothstep(-0.02, 0.06, L.y);
  float ndl = max(dot(n, L), 0.0);
  vec3 sky = mix(mix(uAway, uHorizon, 0.5), uZenith, 0.35 + 0.4 * n.y) * uEnv;
  vec3 col = alb * (uSunColor * uSunI * ndl * day * 0.3183 + sky * 0.75);
  // alpenglow on the snow facing the low sun
  vec2 lh = normalize(L.xz + vec2(1e-5, 0.0));
  float facing = 0.4 + 0.6 * max(dot(normalize(n.xz + vec2(1e-5, 0.0)), lh), 0.0);
  col += uAlpen * snowy * uAlpK * facing * 0.55;
  // moonlit snow at night
  col += alb * vec3(0.55, 0.65, 1.0) * max(dot(n, normalize(uMoonDir)), 0.0) * uMoon * 0.3;
  // and the snow catching the starlight: a cold glow that keeps the faces from going black
  col += alb * vec3(0.32, 0.38, 0.6) * snowy * uNight * 0.12;
  // a rim where the slope turns away, toward the sun
  vec3 dir = normalize(vWP - cameraPosition);
  float rim = pow(1.0 - abs(dot(n, -dir)), 4.0) * max(dot(normalize(dir.xz), lh), 0.0);
  col += uSunColor * rim * day * 0.12 * uGlow;
  // the mist skirt: below 140 m the foot fades into the cloud deck by y 60
  // (with the deck's own broad brightening toward the sun, so the foot meets it in any light)
  col = mix(col, uDeck + uFogSun * pow(max(dot(dir, L), 0.0), 2.0) * 0.1, 1.0 - smoothstep(60.0, 140.0, vWP.y));
  col = evHaze(col, vWP);
  gl_FragColor = vec4(col, uVis);
}`;

/** The massif's material (LANDMARKS 4.7's M_MASSIF): one per extra, since its uniforms are per frame. */
function massifMaterial() {
  return new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: false,
    uniforms: {
      ...hazeUniforms(),
      uMoonDir: { value: new THREE.Vector3(0, 1, 0) }, uZenith: { value: new THREE.Color() },
      uHorizon: { value: new THREE.Color() }, uAway: { value: new THREE.Color() },
      uAlpen: { value: new THREE.Color(ALPENGLOW) }, uDeck: { value: new THREE.Color() },
      uEnv: { value: 1 }, uMoon: { value: 0 }, uAlpK: { value: 0 }, uGlow: { value: 1 }, uVis: { value: 1 }, uNight: { value: 0 },
      uPlumeVis: { value: 1 }, uTime: { value: 0 }, uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() },
      uNoise: { value: getTextures().noise },
    },
  });
}

/** Under this cloud visibility the massif is not drawn at all. */
export const MASSIF_MIN_VIS = 0.15;

/** Re-sort High and Ultra's massif from the camera after this much travel (m). */
export const RESORT_DIST = 300;

export function massifExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  void track;
  const lod = massifLod(ctx.preset.name);
  const b = massifGeometry(lod);
  const material = massifMaterial();
  const mesh = new THREE.Mesh(b.geometry, material);
  mesh.name = 'everest-massif';
  mesh.frustumCulled = false;
  mesh.renderOrder = -9;
  const u = material.uniforms;
  const resort = lod === 'high';
  const sortedAt = new THREE.Vector3(...SORT_FROM);
  return [{
    object: mesh,
    update(time, a, camera) {
      setHaze(u, a);
      (u.uMoonDir.value as THREE.Vector3).copy(a.moonDir);
      (u.uZenith.value as THREE.Color).copy(a.zenith);
      (u.uHorizon.value as THREE.Color).copy(a.horizon);
      (u.uAway.value as THREE.Color).copy(a.away);
      deckColour(a, u.uDeck.value as THREE.Color);
      u.uEnv.value = a.envIntensity;
      u.uMoon.value = a.stars;
      u.uGlow.value = a.glow;
      u.uAlpK.value = alpenglowK(Math.asin(THREE.MathUtils.clamp(a.sunDir.y, -1, 1)) / R);
      // below 0.15 the massif is only a ghost in thick snow cloud: drop it (CITY.md 12.3, the Yak view)
      const vis = massifVisibility(a.cloudCover);
      u.uVis.value = vis > MASSIF_MIN_VIS ? vis : 0;
      u.uNight.value = nightness(a);
      u.uPlumeVis.value = plumeVisibility(a.cloudCover);
      u.uTime.value = time % 10000;
      (u.uLit.value as THREE.Color).copy(a.cloudLit);
      (u.uShade.value as THREE.Color).copy(a.cloudShade);
      mesh.visible = !CAVE_VIEW.hideOutside && (u.uVis.value > 0 || u.uPlumeVis.value > 0.004 || u.uNight.value > 0.004);
      if (resort && mesh.visible && camera.position.distanceToSquared(sortedAt) > RESORT_DIST * RESORT_DIST) {
        sortedAt.copy(camera.position);
        sortMassif(b.geometry, sortedAt.x, sortedAt.y, sortedAt.z);
      }
    },
    dispose() {
      // the geometry is cached for the next route; only the material goes
      material.dispose();
    },
  }];
}
