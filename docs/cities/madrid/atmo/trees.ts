// Scratch prototypes of Madrid's new scenery kinds, built the way scenery.ts builds its trees
// (blob/trunk/assemble copied from it), to count triangles and check footprints.
// Run: ./node_modules/.bin/tsx trees.ts
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { kindGeometry } from '../sim/src/world/scenery';
import { SCENERY_KINDS } from '../sim/src/world/sceneryLayout';

const C = (hex: string) => new THREE.Color(hex);
function posHash(x: number, y: number, z: number) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }
interface Part { geo: THREE.BufferGeometry; colour: THREE.Color | ((x: number, y: number, z: number) => THREE.Color); sway: number; shade?: [number, number] }
function blob(detail: number, r: [number, number, number], at: [number, number, number], lump: number) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + (posHash(x, y, z) - 0.5) * lump; p.setXYZ(i, x * k * r[0] + at[0], y * k * r[1] + at[1], z * k * r[2] + at[2]); }
  return g;
}
function trunk(h: number, r0: number, r1: number, sides: number, lean: [number, number], bend = 0) {
  const g = new THREE.CylinderGeometry(r1, r0, h, sides, 3, true); g.translate(0, h / 2, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h; const b = t * t * bend; p.setX(i, p.getX(i) + lean[0] * t * h + b); p.setZ(i, p.getZ(i) + lean[1] * t * h); }
  return g;
}
/** a limb from (0,0,0) up and out: length, start radius, end radius, tilt from vertical, yaw */
function limb(len: number, r0: number, r1: number, tilt: number, yaw: number, at: [number, number, number], sides = 5) {
  const g = new THREE.CylinderGeometry(r1, r0, len, sides, 1, true); g.translate(0, len / 2, 0); g.rotateZ(tilt); g.rotateY(yaw); g.translate(...at); return g;
}
function assemble(parts: Part[], centre: THREE.Vector3 | null) {
  const geos: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo; g.deleteAttribute('uv'); g.computeVertexNormals();
    const p = g.getAttribute('position') as THREE.BufferAttribute; const n = g.getAttribute('normal') as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3), sway = new Float32Array(p.count);
    let minY = Infinity, maxY = -Infinity; for (let i = 0; i < p.count; i++) { minY = Math.min(minY, p.getY(i)); maxY = Math.max(maxY, p.getY(i)); }
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), t = maxY > minY ? (y - minY) / (maxY - minY) : 1; const [lo, hi] = part.shade ?? [1, 1]; const k = lo + (hi - lo) * t;
      const jit = 0.9 + posHash(p.getX(i), y, p.getZ(i)) * 0.2;
      const c = typeof part.colour === 'function' ? part.colour(p.getX(i), y, p.getZ(i)) : part.colour;
      col[i * 3] = c.r * k * jit; col[i * 3 + 1] = c.g * k * jit; col[i * 3 + 2] = c.b * k * jit; sway[i] = part.sway;
      if (part.sway > 0 && centre) { v.set(p.getX(i), p.getY(i), p.getZ(i)).sub(centre); v.y *= 1.6; v.normalize(); v.multiplyScalar(0.8).add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(0.2)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSway', new THREE.BufferAttribute(sway, 1)); geos.push(g);
  }
  const m = mergeGeometries(geos)!; m.computeBoundingSphere(); m.computeBoundingBox(); return m;
}
/** both windings, for thin fronds and leaves seen from either side */
function twoSided(g: THREE.BufferGeometry) {
  const a = g.index ? g.toNonIndexed() : g.clone(); const b = a.clone();
  const p = b.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i += 3) { const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, x, y, z); }
  return mergeGeometries([a, b])!;
}

// --- London plane, pollarded the Madrid way: a clean pale trunk, knuckled limbs, a compact dome.
const PLANE_BARK_A = C('#a59c84'), PLANE_BARK_B = C('#d4cbb0'), PLANE_BARK_C = C('#7f7a62');
const planeBark = (x: number, y: number, z: number) => { const h = posHash(Math.round(x * 6), Math.round(y * 3), Math.round(z * 6)); return h < 0.45 ? PLANE_BARK_A : h < 0.8 ? PLANE_BARK_B : PLANE_BARK_C; };
export function plane(lod: number) {
  const parts: Part[] = []; const T = 4.4;
  parts.push({ geo: trunk(T, 0.36, 0.28, lod ? 5 : 8, [0.02, 0.01]), colour: planeBark, sway: 0, shade: [0.75, 1] });
  if (!lod) for (const [tilt, yaw] of [[0.55, 0.3], [0.6, 2.4], [0.5, 4.3], [0.35, 5.6]]) parts.push({ geo: limb(3.0, 0.2, 0.11, tilt, yaw, [0, T - 0.2, 0]), colour: planeBark, sway: 0, shade: [0.85, 1] });
  const cl: [number, number, number, number][] = lod ? [[0, T + 3.6, 0, 3.7]] : [[0, T + 4.3, 0, 2.6], [1.9, T + 3.0, 0.6, 2.2], [-1.8, T + 3.1, -0.7, 2.2], [0.5, T + 3.2, -2.0, 2.1], [-0.5, T + 2.9, 1.9, 2.1], [0.2, T + 2.2, 0.1, 2.0]];
  for (const [x, y, z, r] of cl) parts.push({ geo: blob(lod ? 1 : 1, [r * 1.05, r * (lod ? 0.62 : 0.8), r], [x, y, z], lod ? 0.18 : 0.34), colour: C('#577a31'), sway: 0.9, shade: [0.5, 1.06] });
  return assemble(parts, new THREE.Vector3(0, T + 3.2, 0));
}
// --- holm oak (encina): short stout trunk, a dense dark grey-green rounded crown.
export function holm(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(1.9, 0.34, 0.24, lod ? 5 : 7, [0.08, -0.04], 0.2), colour: C('#4e463c'), sway: 0, shade: [0.7, 1] });
  const cl: [number, number, number, number][] = lod ? [[0, 3.9, 0, 3.3]] : [[0, 4.4, 0, 2.5], [1.6, 3.6, 0.5, 2.0], [-1.5, 3.7, -0.6, 2.0], [0.3, 3.5, -1.7, 1.9], [-0.3, 3.4, 1.7, 1.9]];
  for (const [x, y, z, r] of cl) parts.push({ geo: blob(lod ? 0 : 1, [r, r * 0.74, r], [x, y, z], lod ? 0.2 : 0.38), colour: C('#3f4c2f'), sway: 0.5, shade: [0.42, 1.0] });
  return assemble(parts, new THREE.Vector3(0, 3.7, 0));
}
// --- white poplar (alamo blanco) along the canal: tall pale trunk, a tall oval silver-green crown.
export function poplar(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(lod ? 6 : 7.5, 0.3, 0.16, lod ? 5 : 7, [0.01, 0.02], 0.15), colour: (x, y, z) => (posHash(Math.round(x * 9), Math.round(y * 5), Math.round(z * 9)) < 0.18 ? C('#4a4a44') : C('#d2d2c6')), sway: 0, shade: [0.8, 1] });
  const cl: [number, number, number, number][] = lod ? [[0, 11, 0, 2.6]] : [[0, 7.4, 0, 2.4], [0.3, 10.6, 0.2, 2.5], [-0.2, 13.8, -0.1, 2.1], [0.1, 16.4, 0, 1.4]];
  for (const [x, y, z, r] of cl) parts.push({ geo: blob(lod ? 1 : 1, [r, lod ? r * 2.7 : r * 1.25, r], [x, y, z], lod ? 0.15 : 0.3), colour: C('#7c9066'), sway: 1.25, shade: [0.55, 1.1] });
  return assemble(parts, new THREE.Vector3(0, 11, 0));
}
// --- Canary palm for the river beach: a thick trunk with a diamond pattern, a crown of arched fronds.
export function palm(lod: number) {
  const parts: Part[] = [];
  const H = 7.5;
  parts.push({ geo: trunk(H, 0.5, 0.42, lod ? 6 : 9, [0.03, 0.0], 0.25), colour: (x, y, z) => (Math.floor(y * 2.2) % 2 ? C('#7a6448') : C('#9a8260')), sway: 0, shade: [0.8, 1.05] });
  const nF = lod ? 8 : 16, segs = lod ? 3 : 5;
  for (let f = 0; f < nF; f++) {
    const yaw = (f / nF) * Math.PI * 2 + (f % 2) * 0.2;
    const rise = f % 2 ? 0.55 : 0.25; // two tiers: upper fronds arch up, lower ones droop
    const pts: number[] = []; const idx: number[] = [];
    for (let s = 0; s <= segs; s++) {
      const t = s / segs, L = 4.6 * t, y = H + 0.4 + Math.sin(t * Math.PI * 0.85) * rise * 3.0 - t * t * 1.6, w = 0.55 * Math.sin(Math.min(1, t * 1.3 + 0.08) * Math.PI) + 0.05;
      pts.push(-w, y, L, w, y - 0.08, L);
    }
    for (let s = 0; s < segs; s++) { const a = s * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); g.setIndex(idx); g.rotateY(yaw);
    parts.push({ geo: twoSided(g), colour: C('#5d7a2e'), sway: 1.0, shade: [0.65, 1.1] });
  }
  return assemble(parts, new THREE.Vector3(0, H + 0.6, 0));
}
// --- Judas tree (arbol del amor): small, a crown of magenta-pink blossom (the plaza accent).
export function judas(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(1.7, 0.18, 0.12, 5, [0.1, 0.05], 0.3), colour: C('#3e3430'), sway: 0 });
  const cl: [number, number, number, number][] = lod ? [[0, 3.4, 0, 2.2]] : [[0, 3.7, 0, 1.6], [1.1, 3.1, 0.4, 1.3], [-1.0, 3.2, -0.5, 1.3], [0.2, 3.0, -1.1, 1.2], [-0.2, 2.9, 1.1, 1.2]];
  for (const [x, y, z, r] of cl) parts.push({ geo: blob(lod ? 0 : 1, [r, r * 0.8, r], [x, y, z], lod ? 0.25 : 0.42), colour: C('#c4528f'), sway: 0.8, shade: [0.6, 1.08] });
  return assemble(parts, new THREE.Vector3(0, 3.2, 0));
}
// --- clipped box hedge: a unit block (scaled per instance to its run), slightly crowned.
export function hedge(lod: number) {
  const g = new THREE.BoxGeometry(1, 1, 1, lod ? 1 : 2, 1, 1); g.translate(0, 0.5, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.99 && Math.abs(p.getX(i)) < 0.01) p.setY(i, 1.08);
  return assemble([{ geo: g, colour: C('#3a5a2a'), sway: 0, shade: [0.55, 1.0] }], null);
}
const tri = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
const rows: string[] = [];
for (const [name, fn] of [['plane', plane], ['holm', holm], ['poplar', poplar], ['palm', palm], ['judas', judas], ['hedge', hedge]] as [string, (l: number) => THREE.BufferGeometry][]) {
  const a = fn(0), b = fn(1); const bb = a.boundingBox!;
  const rad = Math.max(Math.abs(bb.min.x), bb.max.x, Math.abs(bb.min.z), bb.max.z);
  rows.push(`${name.padEnd(7)} LOD0 ${String(tri(a)).padStart(5)} tris  LOD1 ${String(tri(b)).padStart(4)} tris  height ${bb.max.y.toFixed(1)} m  footprint radius ${rad.toFixed(2)} m`);
}
for (const k of SCENERY_KINDS) { const a = kindGeometry(k, 0), b = kindGeometry(k, 1); a.computeBoundingBox(); const bb = a.boundingBox!; rows.push(`${('*' + k).padEnd(7)} LOD0 ${String(tri(a)).padStart(5)} tris  LOD1 ${String(tri(b)).padStart(4)} tris  height ${bb.max.y.toFixed(1)} m  (existing kind)`); }
console.log(rows.join('\n'));
