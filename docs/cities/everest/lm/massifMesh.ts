// Everest landmarks scratch: the massif backdrop meshes (summit, Wall, West Spire, Lantern).
// Ridge-aligned grids so every crest is a row of vertices (sharp at any distance), per-triangle
// colours (snow, wind-scoured rock, the Yellow Band, fluted ice), and two culls the game can do once
// at load: triangles under the cloud deck, and triangles no route viewpoint can ever face.
// Run: npx tsx massifMesh.ts  -> out/massif_<lod>.pos/.col and a triangle table.
import * as THREE from 'three';
import { Kit, dump } from './helpers';
import { summitH, wallH, spireH, lanternH, massifH, SUMMIT, WALL, WEST_SPIRE, LANTERN, SUMMIT_FACES } from './hero';
import { Simplex } from '/home/user/driftwing-gp/src/core/rng';
import { smoothstep } from '/home/user/driftwing-gp/src/core/math';

const nC = new Simplex(4242);
const CLOUD_Y = 60;
const R = Math.PI / 180;

/** every place a camera can be on either route (eye heights), for the back-face cull */
export const VIEWERS: [number, number, number][] = [
  [0, 102.5, 30], [0, 103, 200], [32, 108, -486], [150, 118, -700], [200, 126, -1100], [180, 140, -1450],
  [180, 163, -1880], [300, 230, -2200], [219, 262, -2480], [172.7, 293.2, -2878], [155, 300, -2970],
  [150, 297, -3070], [127.6, 301.5, -3282.4], [130, 300, -3500], [-60, 117, -1000], [-60, 110, -600],
  [-80, 106, -200], [100, 100, 60], [200, 298, -3013], [194, 298, -2902],
];

type H = (x: number, z: number) => number;
interface Grid { P: THREE.Vector3[][]; closed: boolean }

/** rings x spokes around (cx, cz); spoke bearings in degrees (sorted), ring radii from 0 */
function polar(h: H, cx: number, cz: number, rings: number[], spokes: number[]): Grid {
  const P: THREE.Vector3[][] = [];
  for (const r of rings) {
    const row: THREE.Vector3[] = [];
    for (const b of spokes) {
      const x = cx + r * Math.sin(b * R), z = cz - r * Math.cos(b * R);
      row.push(new THREE.Vector3(x, h(x, z), z));
    }
    P.push(row);
  }
  return { P, closed: true };
}
/** rows along a polyline [x, z] every `step` m, columns at lateral offsets (right of travel +) */
function strip(h: H, line: [number, number][], step: number, offsets: number[]): Grid {
  const P: THREE.Vector3[][] = [];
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
    const row: THREE.Vector3[] = [];
    for (const o of offsets) {
      const x = px - tz * o, z = pz + tx * o; // right of travel: (-tz, tx)
      row.push(new THREE.Vector3(x, h(x, z), z));
    }
    P.push(row);
  }
  return { P, closed: false };
}

type Colour = (c: THREE.Vector3, n: THREE.Vector3) => number;
const hex = (s: string) => parseInt(s.slice(1), 16);
const SNOW = hex('#eef3f8'), FIRN = hex('#dbe5ef'), ICE = hex('#b6cde3'), DARK = hex('#3b3733'), ROCK = hex('#55514d'),
  GREY = hex('#6f6b67'), YELLOW = hex('#b99b5f'), WROCK = hex('#4a4a4e');

/** triangles of a grid: drop those under the cloud deck and those no viewer can face */
function mesh(kit: Kit, g: Grid, colour: Colour, cull = true) {
  const pos: number[] = [], cols: number[] = [];
  const P = g.P, rows = P.length, cn = P[0].length;
  const tri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3) => {
    if (a.y < CLOUD_Y - 8 && b.y < CLOUD_Y - 8 && c.y < CLOUD_Y - 8) return;
    const n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(c, a));
    if (n.lengthSq() < 1e-6) return;
    // each hero keeps only the triangles where it is the top surface (massifH = the max of all four), so the
    // four meshes never overlap and one far-to-near order draws them right with depthWrite off
    if (a.y < massifH(a.x, a.z) - 0.5 && b.y < massifH(b.x, b.z) - 0.5 && c.y < massifH(c.x, c.z) - 0.5) return;
    if (n.y < 0) { const t = b; b = c; c = t; n.negate(); } // upward winding
    n.normalize();
    const m = new THREE.Vector3().add(a).add(b).add(c).multiplyScalar(1 / 3);
    if (cull) {
      let seen = false;
      for (const v of VIEWERS) {
        const d = new THREE.Vector3(v[0] - m.x, v[1] - m.y, v[2] - m.z);
        if (n.dot(d) > -0.02 * d.length()) { seen = true; break; }
      }
      if (!seen) return;
    }
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    // the mist skirt: below y 140 the colour fades to the cloud deck's, so the foot dissolves into the cloud sea
    const k = Math.min(1, Math.max(0, (140 - m.y) / 80)), c0 = colour(m, n), DECK = 0xf1eee9;
    const mix = (sh: number) => Math.round(((c0 >> sh) & 255) * (1 - k) + ((DECK >> sh) & 255) * k) << sh;
    cols.push(mix(16) | mix(8) | mix(0));
  };
  for (let i = 0; i + 1 < rows; i++) {
    const last = g.closed ? cn : cn - 1;
    for (let j = 0; j < last; j++) {
      const j2 = (j + 1) % cn;
      const a = P[i][j], b = P[i][j2], c = P[i + 1][j], d = P[i + 1][j2];
      if (i === 0 && g.closed) { tri(a, c, d); continue; } // the apex ring is one point
      // split along the shorter diagonal's higher side keeps crests straight
      if (Math.abs(a.y - d.y) < Math.abs(b.y - c.y)) { tri(a, c, d); tri(a, d, b); } else { tri(a, c, b); tri(b, c, d); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  kit.add(geo, '#ffffff', 'M');
  kit.parts[kit.parts.length - 1].triCols = cols;
  return pos.length / 9;
}

const grad = (n: THREE.Vector3) => Math.sqrt(Math.max(0, 1 - n.y * n.y)) / Math.max(0.05, n.y);

// the summit: a dark wind-scoured pyramid; snow only on the cap, the shoulders and in gullies;
// the Yellow Band a pale ochre stripe across the upper pyramid; snow and ice lower down
const summitColour: Colour = (c, n) => {
  const g = grad(n), w = nC.noise(c.x * 0.012, c.z * 0.012), streak = nC.noise(c.x * 0.035, c.y * 0.005);
  if (c.y > 1188) return SNOW; // the summit's snow cap
  const band = c.y + 14 * w;
  if (g < 0.98) return c.y > 860 ? (streak > -0.2 ? SNOW : FIRN) : w > 0.5 ? ICE : (c.y % 90) < 12 ? ICE : SNOW; // ridges, shoulders, the plinth (serac bands)
  if (c.y > 560) {
    if (band > 1010 && band < 1048) return YELLOW; // the Yellow Band
    if (band > 978 && band <= 1010) return GREY;
    return streak > 0.58 ? FIRN : DARK; // wind-scoured rock, snow down a few gullies
  }
  if (g > 1.2) return streak > 0.4 ? FIRN : ROCK;
  return w > 0.45 ? ICE : SNOW; // ice cliffs and seracs on the plinth's edge
};
const wallColour: Colour = (c, n) => {
  const g = grad(n), w = nC.noise(c.x * 0.006, c.z * 0.006), v = nC.noise(c.x * 0.03, c.y * 0.004);
  if (g > 1.25 && (w > -0.15 || v > 0.3)) return WROCK; // buttresses and the steep band under the crest
  if (c.y > 880 && g > 1.0) return v > 0 ? DARK : WROCK;
  // fluted snow: a few thin blue-ice runnels
  const f = Math.sin(c.x * 0.11 + c.z * 0.07 + 3 * w);
  return f > 0.82 ? ICE : g > 0.8 ? FIRN : SNOW;
};
const spireColour: Colour = (c, n) => {
  const g = grad(n), w = nC.noise(c.x * 0.015, c.z * 0.015);
  // fall-line flutes: radial stripes round the peak, rock ribs between snow runnels (like a fluted Himalayan face)
  const bear = Math.atan2(c.x - WEST_SPIRE.x, -(c.z - WEST_SPIRE.z));
  const flute = Math.sin(bear * 46 + 2.5 * w + c.y * 0.004);
  if (c.y > WEST_SPIRE.y - 25) return SNOW; // the snow tip
  if (g > 1.2) return flute > 0.25 ? (c.y > 700 ? DARK : ROCK) : FIRN;
  // the lower faces: rock buttresses between the flutes, and serac bands where the slope eases
  const v = nC.noise(c.x * 0.006, c.z * 0.006 + 3.1);
  if (g > 0.75) return flute > 0.35 && v > -0.25 ? ROCK : ((c.y + 20 * w) % 80) < 9 ? ICE : FIRN;
  return w > 0.45 || ((c.y + 20 * w) % 80) < 9 ? ICE : SNOW;
};
const lanternColour: Colour = (c, n) => {
  const g = grad(n), w = nC.noise(c.x * 0.02, c.z * 0.02);
  const dg = Math.hypot((c.x - 600) / 66, (c.z - 3449) / 20);
  if (dg < 1.1 && c.y > 670) return dg > 0.85 || n.y < 0.5 ? ICE : SNOW; // the hanging glacier
  if (g > 1.5) return w > 0.15 ? FIRN : ROCK; // fluted faces with rock ribs
  if (g > 1.0) return w > -0.25 ? SNOW : ROCK;
  return w > 0.5 ? ICE : SNOW;
};

/** the bearings where two adjacent faces of a pyramid meet (its ridges), from its faces */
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

export interface LodSpec { name: string; base: number; fine: number; ringScale: number; wallStep: number; wallCols: number[] }
export const LODS: LodSpec[] = [
  { name: 'low', base: 12, fine: 4, ringScale: 1.8, wallStep: 55, wallCols: [-600, -260, -90, 0, 90, 260, 600, 1000, 1500] },
  { name: 'medium', base: 8, fine: 2.5, ringScale: 1.3, wallStep: 34, wallCols: [-650, -380, -200, -90, -30, 0, 30, 90, 200, 380, 650, 1000, 1500] },
  { name: 'high', base: 5, fine: 1.5, ringScale: 1, wallStep: 22, wallCols: [-700, -450, -280, -160, -80, -30, 0, 30, 80, 160, 280, 450, 700, 1050, 1500] },
];
function ringsTo(rmax: number, first: number, k: number, scale: number) {
  const r = [0];
  let v = first * scale;
  while (v < rmax) { r.push(v); v *= Math.pow(k, scale); }
  r.push(rmax);
  return r;
}

export function buildMassif(l: LodSpec) {
  const out: Record<string, { kit: Kit; tris: number; raw: number }> = {};
  const go = (name: string, f: (k: Kit, cull: boolean) => number) => {
    const k = new Kit(name);
    const raw = f(new Kit('raw'), false);
    const tris = f(k, true);
    out[name] = { kit: k, tris, raw };
  };
  const sr = ringBear();
  function ringBear() { return ridgeBearings(SUMMIT_FACES); }
  go('summit', (k, cull) => mesh(k, polar(summitH, SUMMIT.x, SUMMIT.z, ringsTo(3200, 14, 1.28, l.ringScale),
    spokes(l.base, l.fine, [[95, 125], [255, 300], [175, 215]], [...sr, 106.5, 107.4, 108.4, 114.1, 117.9, 268, 274])), summitColour, cull));
  go('wall', (k, cull) => mesh(k, strip(wallH, WALL.map(([x, z]) => [x, z] as [number, number]), l.wallStep, l.wallCols), wallColour, cull));
  go('spire', (k, cull) => mesh(k, polar(spireH, WEST_SPIRE.x, WEST_SPIRE.z, ringsTo(1000, 16, 1.36, l.ringScale),
    spokes(l.base * 1.5, l.fine * 1.6, [[105, 175], [240, 280]], ridgeBearings([[110, 1.45], [205, 1.45], [325, 1.2]]))), spireColour, cull));
  go('lantern', (k, cull) => mesh(k, polar(lanternH, LANTERN.x, LANTERN.z, ringsTo(1500, 8, 1.3, l.ringScale),
    spokes(l.base, l.fine, [[55, 85], [275, 310], [330, 30]], ridgeBearings([[350, 2.6], [80, 2.4], [170, 2.2], [260, 2.4]]))), lanternColour, cull));
  return out;
}

/** the plume: a ribbon from the summit streaming east, widening and fading (alpha in the colour) */
export function plume(k: Kit, segs = 24, layers = 3) {
  const pos: number[] = [], cols: number[] = [];
  for (let L = 0; L < layers; L++) {
    const off = (L - 1) * 40;
    for (let i = 0; i < segs; i++) {
      const u0 = i / segs, u1 = (i + 1) / segs;
      const at = (u: number, side: number) => {
        const x = SUMMIT.x + 25 + 2600 * u, z = SUMMIT.z + 40 + 420 * u + off;
        const y = 1192 + (L - 1) * 25 * u + 20 * u - 210 * u * u;
        const w = 10 + 360 * Math.pow(u, 1.1);
        return [x, y + side * w * 0.5 - w * 0.3, z];
      };
      const a = at(u0, -1), b = at(u0, 1), c = at(u1, -1), d = at(u1, 1);
      const alpha = Math.round(255 * 0.42 * Math.pow(1 - u0, 1.6) * smoothstep(0, 0.05, u0 + 0.01) * (L === 1 ? 1 : 0.55));
      pos.push(...a, ...c, ...b, ...b, ...c, ...d);
      const col = (alpha << 16) | (alpha << 8) | alpha;
      cols.push(col, col);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  k.add(geo, '#ffffff', 'P');
  k.parts[k.parts.length - 1].triCols = cols;
  return pos.length / 9;
}

if (process.argv[1]?.endsWith('massifMesh.ts')) {
  const rows: string[] = [];
  for (const l of LODS) {
    const m = buildMassif(l);
    const kits = Object.values(m).map((v) => v.kit);
    const pk = new Kit('plume');
    const pt = plume(pk, l.name === 'low' ? 12 : 24, l.name === 'low' ? 2 : 3);
    dump(`out/massif_${l.name}`, [...kits]);
    dump(`out/plume_${l.name}`, [pk]);
    const tot = Object.values(m).reduce((s, v) => s + v.tris, 0);
    rows.push(`${l.name.padEnd(7)} ${Object.entries(m).map(([k, v]) => `${k} ${v.tris} (raw ${v.raw})`).join(', ')}; total ${tot}; plume ${pt}`);
  }
  console.log(rows.join('\n'));
  // the realised skyline from the grid (screen-space): top, South Summit step, the col, the Wall's top
  const eye = [0, 102.5, 30];
  const prof: string[] = [];
  for (let b = -12; b <= 14; b += 1) {
    const r = b * R;
    let best = -90, bd = 0;
    for (let d = 2300; d < 9000; d += 10) {
      const x = eye[0] + Math.sin(r) * d, z = eye[2] - Math.cos(r) * d;
      const hgt = Math.max(summitH(x, z), wallH(x, z), spireH(x, z));
      const e = Math.atan2(hgt - eye[1], d) / R;
      if (e > best) { best = e; bd = d; }
    }
    prof.push(`${b}:${best.toFixed(2)}@${(bd / 1000).toFixed(1)}`);
  }
  console.log('skyline from the grid (bearing: elevation@km):', prof.join(' '));
}
