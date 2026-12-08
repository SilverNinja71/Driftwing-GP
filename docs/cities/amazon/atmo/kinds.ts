// Prototype of the Amazon's six scenery kinds (ATMOSPHERE.md 3.2), built the way scenery.ts builds
// the coast's: three.js primitives merged into one non-indexed geometry per kind and LOD, with
// vertex colours and an aSway weight. Run: npx tsx kinds.ts [json]
// It prints each kind's triangles, height and crown radius, and the coast kinds' for comparison.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../sim/src/core/rng';

const C = (hex: string) => new THREE.Color(hex);
const posHash = (x: number, y: number, z: number) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };

interface Part { geo: THREE.BufferGeometry; colour: THREE.Color; sway: number; shade?: [number, number]; leaf?: boolean }

/** lumpy blob (scenery.ts blob) */
export function blob(detail: number, r: [number, number, number], at: [number, number, number], lump: number) {
  // detail -1: dodecahedron (36 tris), -2: octahedron (8), else icosahedron (20 at 0, 80 at 1)
  const g = detail === -1 ? new THREE.DodecahedronGeometry(1, 0) : detail === -2 ? new THREE.OctahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (posHash(x, y, z) - 0.5) * lump;
    p.setXYZ(i, x * k * r[0] + at[0], y * k * r[1] + at[1], z * k * r[2] + at[2]);
  }
  return g;
}
/** open tapered cylinder from y 0 to h, leaning and bending (scenery.ts trunk, with height segments) */
export function trunk(h: number, r0: number, r1: number, sides: number, segs: number, lean: [number, number] = [0, 0], bend = 0) {
  const g = new THREE.CylinderGeometry(r1, r0, h, sides, segs, true);
  g.translate(0, h / 2, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const t = p.getY(i) / h;
    p.setX(i, p.getX(i) + lean[0] * t * h + t * t * bend);
    p.setZ(i, p.getZ(i) + lean[1] * t * h);
  }
  return g;
}
/** a limb: a cylinder from a to b */
function limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, sides: number, segs: number) {
  const d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), sides, segs, true);
  g.translate(0, d.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}
/** a strip of quads along points with a width at each point, both faces (no back-face culling in
 *  scenery's single-sided material): `fold` > 0 gives a V cross-section (leaflets of a palm frond) */
function ribbon(pts: THREE.Vector3[], widths: number[], side: THREE.Vector3, fold = 0) {
  const pos: number[] = [];
  const up = new THREE.Vector3();
  const quad = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3) => {
    // front: a b c, a c d; back: a c b, a d c
    pos.push(...a.toArray(), ...b.toArray(), ...c.toArray(), ...a.toArray(), ...c.toArray(), ...d.toArray());
    pos.push(...a.toArray(), ...c.toArray(), ...b.toArray(), ...a.toArray(), ...d.toArray(), ...c.toArray());
  };
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i], p1 = pts[i + 1];
    const t = p1.clone().sub(p0).normalize();
    up.copy(t).cross(side).normalize();
    const e0 = side.clone().multiplyScalar(widths[i] / 2), e1 = side.clone().multiplyScalar(widths[i + 1] / 2);
    if (fold > 0) {
      // V: centre line raised by fold*width
      const c0 = p0.clone().addScaledVector(up, fold * widths[i]), c1 = p1.clone().addScaledVector(up, fold * widths[i + 1]);
      quad(p0.clone().sub(e0), p1.clone().sub(e1), c1, c0);
      quad(c0, c1, p1.clone().add(e1), p0.clone().add(e0));
    } else quad(p0.clone().sub(e0), p1.clone().sub(e1), p1.clone().add(e1), p0.clone().add(e0));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}
/** an arching frond from `base` heading `yaw` (rad), rising then drooping */
function frond(base: THREE.Vector3, yaw: number, len: number, w: number, segs: number, droop: number, fold: number) {
  const pts: THREE.Vector3[] = [], ws: number[] = [];
  const dir = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    pts.push(base.clone().addScaledVector(dir, len * t).add(new THREE.Vector3(0, len * (0.55 * t - droop * t * t), 0)));
    ws.push(w * Math.sin(Math.PI * Math.min(1, 0.15 + t * 0.95)) + 0.02);
  }
  return ribbon(pts, ws, new THREE.Vector3(-Math.sin(yaw), 0, Math.cos(yaw)), fold);
}
/** a vine hanging straight down from `top`, `len` long */
function vine(top: THREE.Vector3, len: number, w: number, segs: number, yaw: number) {
  const pts: THREE.Vector3[] = [], ws: number[] = [];
  for (let i = 0; i <= segs; i++) { const t = i / segs; pts.push(top.clone().add(new THREE.Vector3(Math.sin(t * 5 + yaw) * 0.25, -len * t, Math.cos(t * 4 + yaw) * 0.25))); ws.push(w * (1 - t * 0.6)); }
  return ribbon(pts, ws, new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw)));
}
/** a buttress fin: from the trunk (r0, height h) out to `reach` along the ground, concave edge */
function fin(yaw: number, r0: number, h: number, reach: number, segs: number) {
  const pts: THREE.Vector3[] = [], ws: number[] = [];
  const d = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
  // a fan of vertical strips from the trunk outwards: each column's height follows a concave curve
  const pos: number[] = [];
  let prevTop: THREE.Vector3 | null = null, prevBot: THREE.Vector3 | null = null;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = r0 * 0.8 + (reach - r0 * 0.8) * t;
    const top = d.clone().multiplyScalar(r).setY(h * Math.pow(1 - t, 2.2) + 0.15);
    const bot = d.clone().multiplyScalar(r).setY(-0.3);
    if (prevTop && prevBot) {
      const q = [prevBot, bot, top, prevTop];
      pos.push(...q[0].toArray(), ...q[1].toArray(), ...q[2].toArray(), ...q[0].toArray(), ...q[2].toArray(), ...q[3].toArray());
      pos.push(...q[0].toArray(), ...q[2].toArray(), ...q[1].toArray(), ...q[0].toArray(), ...q[3].toArray(), ...q[2].toArray());
    }
    prevTop = top; prevBot = bot;
  }
  void pts; void ws;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** scenery.ts assemble(): vertex colours, sway, soft canopy normals */
export function assemble(parts: Part[], canopyCentre: THREE.Vector3 | null) {
  const geos: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    if (g.getAttribute('uv')) g.deleteAttribute('uv');
    if (g.getAttribute('normal')) g.deleteAttribute('normal');
    g.computeVertexNormals();
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const n = g.getAttribute('normal') as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3), sway = new Float32Array(p.count);
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < p.count; i++) { minY = Math.min(minY, p.getY(i)); maxY = Math.max(maxY, p.getY(i)); }
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const t = maxY > minY ? (y - minY) / (maxY - minY) : 1;
      const [lo, hi] = part.shade ?? [1, 1];
      const k = lo + (hi - lo) * t;
      const jit = 0.9 + posHash(p.getX(i), y, p.getZ(i)) * 0.2;
      col[i * 3] = part.colour.r * k * jit; col[i * 3 + 1] = part.colour.g * k * jit; col[i * 3 + 2] = part.colour.b * k * jit;
      sway[i] = part.sway;
      if ((part.sway > 0 || part.leaf) && canopyCentre) {
        v.set(p.getX(i), p.getY(i), p.getZ(i)).sub(canopyCentre);
        v.y *= 1.6;
        v.normalize();
        v.multiplyScalar(0.8).add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(0.2)).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
    geos.push(g);
  }
  const merged = mergeGeometries(geos)!;
  merged.computeBoundingSphere();
  merged.computeBoundingBox();
  return merged;
}

// ------------------------------------------------------------------ palette (sRGB hex)
export const PAL = {
  kapokBark: '#a39c8c', kapokBarkLow: '#7d7668', canopyBark: '#6e6455', palmStem: '#8a7f6a', deadWood: '#8c877c', figRoot: '#7a6f5c',
  crownA: '#2f5226', crownB: '#3d6a2c', crownC: '#4f7a34', crownSun: '#6a8f3a', figCrown: '#24421f',
  palmFrond: '#4a6e2c', palmShaft: '#6f8a3c', acai: '#3a1f3c',
  liana: '#4b5a2e', bromeliad: '#a8432a', bromeliadG: '#6d8a30', epiphyte: '#5e7a2c',
  heliconiaLeaf: '#3f6e2a', bract: '#d8361f', bractTip: '#f2b705', elephantEar: '#356a26', fern: '#55822e', litterBlob: '#2c4320',
  laterite: '#8e4a2b', sandstone: '#8b7b63', moss: '#4a5e2a',
};
const K = (k: keyof typeof PAL) => C(PAL[k]);

// sway weights (aSway): see ATMOSPHERE.md 3.3 for the shader rule they assume
export const SWAY = { kapokCrown: 0.3, kapokVine: 0.6, canopyCrown: 0.5, canopyVine: 0.8, palm: 0.9, understory: 1.0, figCrown: 0.4, figVine: 0.8 };

function kapok(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const H = 38;
  parts.push({ geo: trunk(H, 1.05, 0.7, lod ? 6 : 8, lod ? 1 : 3, [0.004, -0.003]), colour: K('kapokBark'), sway: 0, shade: [0.62, 1.05] });
  const fins = lod ? 3 : 5;
  for (let k = 0; k < fins; k++) parts.push({ geo: fin((k / fins) * Math.PI * 2 + 0.4, 1.05, lod ? 4.5 : 6, 4.6, lod ? 1 : 3), colour: K('kapokBarkLow'), sway: 0, shade: [0.7, 1] });
  const top = new THREE.Vector3(0.15, H, -0.1);
  const limbs = lod ? 0 : 5;
  const ends: THREE.Vector3[] = [];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + rng() * 0.5;
    const r = 7 + rng() * 3;
    ends.push(new THREE.Vector3(Math.cos(a) * r, H + 4 + rng() * 2, Math.sin(a) * r));
  }
  for (let k = 0; k < limbs; k++) parts.push({ geo: limb(top.clone().setY(H - 2), ends[k], 0.5, 0.22, 5, 1), colour: K('kapokBark'), sway: 0, shade: [0.8, 1] });
  // the umbrella crown: a wide flat dome of lumps over the limb ends, plus a centre
  const crown: [number, number, number, number][] = lod
    ? [[0, H + 7.5, 0, 9.5], [6.5, H + 6.5, 3, 6], [-6, H + 6.5, -3.5, 6]]
    : [[0, H + 9, 0, 5.2], ...ends.map((e) => [e.x * 0.95, e.y + 2.6, e.z * 0.95, 4.6 + rng() * 1.2] as [number, number, number, number]), [3, H + 8, -5, 4.2]];
  for (const [i, [x, y, z, r]] of crown.entries()) {
    const tone = [K('crownA'), K('crownB'), K('crownC')][Math.floor(rng() * 3)];
    parts.push({ geo: blob(i < (lod ? 1 : 3) ? 1 : -1, [r * 1.1, r * 0.48, r * 1.1], [x, y, z], lod ? 0.18 : 0.34), colour: tone, sway: SWAY.kapokCrown, shade: [0.42, 1.08] });
  }
  if (!lod) {
    // bromeliads and other epiphytes on the limbs, lianas hanging from them
    for (let k = 0; k < 4; k++) {
      const e = ends[k % 5], t = 0.45 + rng() * 0.3;
      const at = top.clone().setY(H - 2).lerp(e, t);
      parts.push({ geo: blob(-2, [0.9, 0.6, 0.9], [at.x, at.y + 0.5, at.z], 0.4), colour: k % 3 === 0 ? K('bromeliad') : K('bromeliadG'), sway: 0, shade: [0.6, 1.1] });
    }
    for (let k = 0; k < 3; k++) {
      const e = ends[k];
      parts.push({ geo: vine(e.clone().multiplyScalar(0.9).setY(e.y - 0.5), 10 + rng() * 6, 0.18, 3, rng() * 6), colour: K('liana'), sway: SWAY.kapokVine, shade: [0.7, 1] });
    }
  }
  return assemble(parts, new THREE.Vector3(0, H + 6, 0));
}

function canopy(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const H = 20;
  parts.push({ geo: trunk(H, 0.55, 0.36, lod ? 4 : 6, lod ? 1 : 2, [0.01, 0.006], 0.6), colour: K('canopyBark'), sway: 0, shade: [0.6, 1.05] });
  if (!lod) for (let k = 0; k < 3; k++) parts.push({ geo: fin((k / 3) * Math.PI * 2 + 0.9, 0.55, 1.8, 1.7, 1), colour: K('canopyBark'), sway: 0, shade: [0.7, 1] });
  const ends: THREE.Vector3[] = [];
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + rng(); ends.push(new THREE.Vector3(Math.cos(a) * 3.6, H + 3.5, Math.sin(a) * 3.6)); }
  if (!lod) for (const e of ends) parts.push({ geo: limb(new THREE.Vector3(0.2, H - 3, 0.1), e, 0.28, 0.14, 4, 1), colour: K('canopyBark'), sway: 0 });
  const crown: [number, number, number, number, number][] = lod
    ? [[0, H + 5.5, 0, 6.2, -1], [3.8, H + 4.2, -1.5, 3.6, 0], [-3.2, H + 4.4, 2.2, 3.6, 0]]
    : [[0, H + 6.5, 0, 4.0, 1], ...ends.map((e) => [e.x * 1.12, e.y + 1.6, e.z * 1.12, 3.5 + rng() * 0.8, -1] as [number, number, number, number, number]), [-1.2, H + 4.2, -3.2, 3.2, -1]];
  for (const [x, y, z, r, d] of crown) {
    const tone = [K('crownA'), K('crownB'), K('crownC'), K('crownSun')][Math.floor(rng() * 4)];
    parts.push({ geo: blob(d, [r * 1.05, r * 0.62, r * 1.05], [x, y, z], lod ? 0.2 : 0.34), colour: tone, sway: SWAY.canopyCrown, shade: [0.45, 1.08] });
  }
  if (!lod) for (let k = 0; k < 3; k++) parts.push({ geo: vine(ends[k].clone().setY(H + 2.5), 6 + rng() * 4, 0.16, 2, rng() * 6), colour: K('liana'), sway: SWAY.canopyVine, shade: [0.7, 1] });
  return assemble(parts, new THREE.Vector3(0, H + 5, 0));
}

function palm(lod: number, rng: () => number) {
  // an açaí-style clump: four slender stems of different heights, each with a crown of arching fronds
  const parts: Part[] = [];
  const stems: [number, number, number, number][] = [[0, 0, 15, 0.05], [1.0, 0.5, 12.5, -0.06], [-0.8, 0.7, 10, 0.08]];
  for (const [sx, sz, h, lean] of stems) {
    parts.push({ geo: trunk(h, 0.13, 0.1, lod ? 3 : 4, lod ? 1 : 2, [lean + sx * 0.01, sz * 0.012], 0.4), colour: K('palmStem'), sway: 0, shade: [0.7, 1.05] });
    const topX = sx + (lean + sx * 0.01) * h + 0.4, topZ = sz + sz * 0.012 * h;
    if (!lod) parts.push({ geo: trunk(1.4, 0.14, 0.11, 4, 1).translate(topX, h - 0.2, topZ), colour: K('palmShaft'), sway: 0 });
    const n = lod ? 5 : 6;
    for (let k = 0; k < n; k++) {
      const yaw = (k / n) * Math.PI * 2 + rng() * 0.6;
      parts.push({ geo: frond(new THREE.Vector3(topX, h + 1.1, topZ), yaw, 3.6 + rng() * 0.8, 0.9, lod ? 1 : 2, 0.95, lod ? 0 : 0.22), colour: K('palmFrond'), sway: SWAY.palm, shade: [0.55, 1.1], leaf: true });
    }
    if (!lod && h > 11) parts.push({ geo: blob(-2, [0.35, 0.5, 0.35], [topX + 0.3, h + 0.4, topZ], 0.3), colour: K('acai'), sway: 0 });
  }
  return assemble(parts, new THREE.Vector3(0, 12, 0));
}

function understory(lod: number, rng: () => number) {
  // a merged clump: heliconia (paddle leaves, red and yellow bracts), an elephant-ear, ferns
  const parts: Part[] = [];
  if (lod) {
    parts.push({ geo: blob(0, [1.4, 1.0, 1.4], [0, 0.9, 0], 0.3), colour: K('heliconiaLeaf'), sway: SWAY.understory, shade: [0.45, 1.05] });
    parts.push({ geo: blob(0, [0.9, 0.8, 0.9], [0.9, 1.5, -0.4], 0.3), colour: K('elephantEar'), sway: SWAY.understory, shade: [0.5, 1.05] });
    return assemble(parts, new THREE.Vector3(0, 0.8, 0));
  }
  parts.push({ geo: blob(0, [0.9, 0.5, 0.9], [0, 0.3, 0], 0.35), colour: K('litterBlob'), sway: 0.3, shade: [0.45, 1] });
  for (let k = 0; k < 4; k++) {
    const yaw = (k / 4) * Math.PI * 2 + rng() * 0.5;
    // heliconia: a stalk, then a paddle leaf held up and out
    const b = new THREE.Vector3(Math.cos(yaw) * 0.25, 0.9 + rng() * 0.5, Math.sin(yaw) * 0.25);
    parts.push({ geo: frond(b, yaw, 1.6, 0.42, 2, 0.25, 0.08), colour: K('heliconiaLeaf'), sway: SWAY.understory, shade: [0.55, 1.1], leaf: true });
  }
  for (let k = 0; k < 2; k++) parts.push({ geo: blob(-2, [0.13, 0.45, 0.13], [0.3 - k * 0.6, 1.9 + k * 0.3, 0.2 * k], 0.25), colour: k ? K('bractTip') : K('bract'), sway: SWAY.understory });
  for (let k = 0; k < 3; k++) {
    // elephant ear: a broad heart-shaped leaf on a long stalk (a wide two-segment ribbon)
    const yaw = rng() * Math.PI * 2;
    parts.push({ geo: frond(new THREE.Vector3(0.8, 1.5 + rng() * 0.4, -0.5), yaw, 1.3, 1.1, 2, 0.5, 0), colour: K('elephantEar'), sway: SWAY.understory, shade: [0.6, 1.1], leaf: true });
  }
  for (let k = 0; k < 5; k++) {
    const yaw = (k / 5) * Math.PI * 2 + 0.3;
    parts.push({ geo: frond(new THREE.Vector3(-0.6, 0.25, 0.5), yaw, 1.3, 0.38, 2, 0.75, 0), colour: K('fern'), sway: SWAY.understory, shade: [0.6, 1.1], leaf: true });
  }
  return assemble(parts, new THREE.Vector3(0, 1.0, 0));
}

function strangler(lod: number, rng: () => number) {
  // a strangler fig: a pale dead host trunk wrapped in twisting roots, a dark glossy crown, aerial roots
  const parts: Part[] = [];
  const H = 14;
  parts.push({ geo: trunk(H, 0.7, 0.45, lod ? 4 : 6, lod ? 1 : 2, [0.012, 0], 0.3), colour: K('deadWood'), sway: 0, shade: [0.6, 1.05] });
  const strands = lod ? 2 : 4;
  for (let k = 0; k < strands; k++) {
    const a0 = (k / strands) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, a = a0 + t * 2.4, r = 0.78 - t * 0.25; pts.push(new THREE.Vector3(Math.cos(a) * r + t * 0.17, t * H + 0.2 - (i === 0 ? 0.6 : 0), Math.sin(a) * r)); }
    parts.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), lod ? 3 : 6, 0.16, 3, false), colour: K('figRoot'), sway: 0, shade: [0.65, 1.05] });
  }
  const crown: [number, number, number, number, number][] = lod
    ? [[0.4, H + 3.2, 0, 4.2, -1]]
    : [[0.4, H + 3.6, 0, 3.4, 1], [2.6, H + 2.4, 1.2, 2.6, -1], [-1.8, H + 2.6, -1.3, 2.7, -1]];
  for (const [x, y, z, r, d] of crown) parts.push({ geo: blob(d, [r * 1.1, r * 0.7, r * 1.1], [x, y, z], 0.36), colour: K('figCrown'), sway: SWAY.figCrown, shade: [0.4, 1.1] });
  if (!lod) for (let k = 0; k < 3; k++) parts.push({ geo: vine(new THREE.Vector3(Math.cos(k * 1.7) * 2.6, H + 1.6, Math.sin(k * 1.7) * 2.6), 7 + rng() * 5, 0.12, 2, k), colour: K('figRoot'), sway: SWAY.figVine, shade: [0.7, 1] });
  return assemble(parts, new THREE.Vector3(0.4, H + 3, 0));
}

function rock(lod: number) {
  const g = new THREE.IcosahedronGeometry(1, lod ? 0 : 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.78 + posHash(x, y, z) * 0.42;
    p.setXYZ(i, x * k * 1.3, Math.max(-0.4, y * k * 0.7) + 0.3, z * k);
  }
  // laterite body, mossy top (the moss is painted per vertex by height in assemble's shade ramp:
  // here as a second part would cost triangles, so the builder lerps to PAL.moss above y 0.55)
  const geo = assemble([{ geo: g, colour: K('laterite'), sway: 0, shade: [0.6, 1.05] }], null);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute, col = geo.getAttribute('color') as THREE.BufferAttribute;
  const moss = K('moss');
  for (let i = 0; i < pos.count; i++) { const m = THREE.MathUtils.smoothstep(pos.getY(i), 0.5, 0.85); col.setXYZ(i, THREE.MathUtils.lerp(col.getX(i), moss.r, m), THREE.MathUtils.lerp(col.getY(i), moss.g, m), THREE.MathUtils.lerp(col.getZ(i), moss.b, m)); }
  return geo;
}

export const AMAZON_KINDS = ['kapok', 'canopy', 'palm', 'understory', 'strangler', 'rock'] as const;
export function amazonKind(kind: string, lod: number) {
  const rng = mulberry32(kind.length * 97 + lod * 13);
  switch (kind) {
    case 'kapok': return kapok(lod, rng);
    case 'canopy': return canopy(lod, rng);
    case 'palm': return palm(lod, rng);
    case 'understory': return understory(lod, rng);
    case 'strangler': return strangler(lod, rng);
    default: return rock(lod);
  }
}
export const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;

if (process.argv[1]?.endsWith('kinds.ts')) {
  const out: Record<string, { lod0: number; lod1: number; height: number; crownR: number; sphereR: number }> = {};
  for (const k of AMAZON_KINDS) {
    const g0 = amazonKind(k, 0), g1 = amazonKind(k, 1);
    const bb = g0.boundingBox!;
    out[k] = { lod0: tris(g0), lod1: tris(g1), height: +bb.max.y.toFixed(1), crownR: +Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z).toFixed(1), sphereR: +g0.boundingSphere!.radius.toFixed(1) };
  }
  if (process.argv[2] === 'json') console.log(JSON.stringify(out));
  else {
    console.log('kind        LOD0 tris  LOD1 tris  height m  half-spread m  bounding sphere r');
    for (const [k, v] of Object.entries(out)) console.log(`${k.padEnd(11)} ${String(v.lod0).padStart(9)} ${String(v.lod1).padStart(10)} ${String(v.height).padStart(9)} ${String(v.crownR).padStart(14)} ${String(v.sphereR).padStart(18)}`);
  }
}
