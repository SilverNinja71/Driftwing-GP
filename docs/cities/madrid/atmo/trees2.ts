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


// Slim versions for the budget (see ATMOSPHERE.md section 2): fewer, coarser crown blobs; the radial
// normals assemble() writes hide the facets.
const PLANE_BARK_A = C('#a59c84'), PLANE_BARK_B = C('#d4cbb0'), PLANE_BARK_C = C('#7f7a62');
const planeBark = (x: number, y: number, z: number) => { const h = posHash(Math.round(x * 6), Math.round(y * 3), Math.round(z * 6)); return h < 0.45 ? PLANE_BARK_A : h < 0.8 ? PLANE_BARK_B : PLANE_BARK_C; };
export function plane(lod: number) {
  const parts: Part[] = []; const T = 3.8;
  parts.push({ geo: trunk(T, 0.32, 0.24, lod ? 4 : 6, [0.02, 0.01]), colour: planeBark, sway: 0, shade: [0.75, 1] });
  if (!lod) for (const [tilt, yaw] of [[0.55, 0.3], [0.6, 2.4], [0.5, 4.3]]) parts.push({ geo: limb(2.6, 0.17, 0.1, tilt, yaw, [0, T - 0.2, 0], 4), colour: planeBark, sway: 0, shade: [0.85, 1] });
  const cl: [number, number, number, number, number][] = lod
    ? [[0, T + 3.3, 0, 3.3, 0], [0.8, T + 2.4, -0.6, 2.4, 0]]
    : [[0, T + 3.8, 0, 2.4, 1], [1.6, T + 2.7, 0.5, 2.0, 1], [-1.5, T + 2.8, -0.6, 2.0, 1], [0.4, T + 2.6, -1.7, 1.8, 0], [-0.4, T + 2.4, 1.6, 1.8, 0]];
  for (const [x, y, z, r, d] of cl) parts.push({ geo: blob(d, [r * 1.05, r * 0.8, r], [x, y, z], 0.32), colour: C('#577a31'), sway: 0.9, shade: [0.5, 1.06] });
  return assemble(parts, new THREE.Vector3(0, T + 2.9, 0));
}
export function poplar(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(lod ? 6 : 7.5, 0.3, 0.16, lod ? 4 : 6, [0.01, 0.02], 0.15), colour: (x, y, z) => (posHash(Math.round(x * 9), Math.round(y * 5), Math.round(z * 9)) < 0.18 ? C('#4a4a44') : C('#d2d2c6')), sway: 0, shade: [0.8, 1] });
  const cl: [number, number, number, number, number, number][] = lod ? [[0, 11, 0, 2.6, 2.7, 0]] : [[0, 7.6, 0, 2.4, 1.25, 1], [0.3, 10.8, 0.2, 2.5, 1.25, 1], [-0.2, 14.0, -0.1, 2.0, 1.3, 1], [0.1, 16.4, 0, 1.4, 1.2, 0]];
  for (const [x, y, z, r, s, d] of cl) parts.push({ geo: blob(d, [r, r * s, r], [x, y, z], 0.3), colour: C('#7c9066'), sway: 1.25, shade: [0.55, 1.1] });
  return assemble(parts, new THREE.Vector3(0, 11, 0));
}
// a grove: five crowns of holm oak and stone pine as one instance (Casa de Campo, park interiors)
export function grove(lod: number) {
  const parts: Part[] = [];
  const crowns: [number, number, number, string][] = [[0, 0, 3.4, '#3f4c2f'], [7.5, 2.5, 3.0, '#3f4c2f'], [-6.5, 3.5, 3.2, '#33452a'], [2.5, -7.0, 3.6, '#3a4a2c'], [-4.0, -5.5, 2.8, '#3f4c2f']];
  if (lod) {
    parts.push({ geo: blob(0, [8.5, 3.2, 7.5], [0, 4.2, -0.8], 0.45), colour: C('#3c4a2e'), sway: 0.3, shade: [0.42, 1.0] });
    parts.push({ geo: blob(0, [4.5, 2.6, 4.0], [2.5, 4.6, -6.0], 0.35), colour: C('#3a4a2c'), sway: 0.3, shade: [0.42, 1.0] });
  } else for (const [x, z, r, col] of crowns) {
    parts.push({ geo: trunk(1.9, 0.3, 0.22, 4, [0.06, -0.03], 0.2), colour: C('#4e463c'), sway: 0, shade: [0.7, 1] });
    (parts[parts.length - 1].geo as THREE.BufferGeometry).translate(x, 0, z);
    parts.push({ geo: blob(0, [r, r * 0.72, r], [x, 1.9 + r * 0.6, z], 0.4), colour: C(col), sway: 0.5, shade: [0.42, 1.0] });
    parts.push({ geo: blob(0, [r * 0.7, r * 0.55, r * 0.7], [x + r * 0.5, 1.9 + r * 0.9, z - r * 0.3], 0.4), colour: C(col), sway: 0.5, shade: [0.45, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0, 4, 0));
}
const tri = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
for (const [name, fn] of [['plane', plane], ['poplar', poplar], ['grove', grove]] as [string, (l: number) => THREE.BufferGeometry][]) {
  const a = fn(0), b = fn(1); const bb = a.boundingBox!;
  const rad = Math.max(Math.abs(bb.min.x), bb.max.x, Math.abs(bb.min.z), bb.max.z);
  console.log(`${name.padEnd(7)} LOD0 ${String(tri(a)).padStart(5)} tris  LOD1 ${String(tri(b)).padStart(4)} tris  height ${bb.max.y.toFixed(1)} m  footprint radius ${rad.toFixed(2)} m`);
}
