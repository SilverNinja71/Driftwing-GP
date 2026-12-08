// Scratch prototypes of the bay city's six scenery kinds, built the way scenery.ts builds its trees
// (posHash/blob/trunk/assemble copied from it), to count triangles and check footprints and heights.
// The houses are cost stand-ins of the right size and part count (the landmark spec owns their faces).
// Run: ./node_modules/.bin/tsx trees.ts
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const C = (hex: string) => new THREE.Color(hex);
function posHash(x: number, y: number, z: number) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }
type Col = THREE.Color | ((x: number, y: number, z: number) => THREE.Color);
interface Part { geo: THREE.BufferGeometry; colour: Col; sway: number; shade?: [number, number]; flower?: number; lit?: number }
function blob(detail: number, r: [number, number, number], at: [number, number, number], lump: number) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + (posHash(x, y, z) - 0.5) * lump; p.setXYZ(i, x * k * r[0] + at[0], y * k * r[1] + at[1], z * k * r[2] + at[2]); }
  return g;
}
function trunk(h: number, r0: number, r1: number, sides: number, lean: [number, number], bend = 0, segs = 3) {
  const g = new THREE.CylinderGeometry(r1, r0, h, sides, segs, true); g.translate(0, h / 2, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h; const b = t * t * bend; p.setX(i, p.getX(i) + lean[0] * t * h + b); p.setZ(i, p.getZ(i) + lean[1] * t * h); }
  return g;
}
function limb(len: number, r0: number, r1: number, tilt: number, yaw: number, at: [number, number, number], sides = 4) {
  const g = new THREE.CylinderGeometry(r1, r0, len, sides, 1, true); g.translate(0, len / 2, 0); g.rotateZ(tilt); g.rotateY(yaw); g.translate(...at); return g;
}
function box(w: number, h: number, d: number, at: [number, number, number], noBottom = true) {
  const g = new THREE.BoxGeometry(w, h, d); g.translate(at[0], at[1] + h / 2, at[2]);
  if (!noBottom) return g;
  // drop the bottom face (indices 12..17 of a BoxGeometry are -y)
  const idx = Array.from(g.index!.array); idx.splice(18, 6); g.setIndex(idx); return g;
}
function twoSided(g: THREE.BufferGeometry) {
  const a = g.index ? g.toNonIndexed() : g.clone(); const b = a.clone();
  const p = b.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i += 3) { const x = p.getX(i + 1), y = p.getY(i + 1), z = p.getZ(i + 1); p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, x, y, z); }
  return mergeGeometries([a, b])!;
}
function assemble(parts: Part[], centre: THREE.Vector3 | null) {
  const geos: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    let g = part.geo.index ? part.geo.toNonIndexed() : part.geo; if (g.getAttribute('uv')) g.deleteAttribute('uv'); g.computeVertexNormals();
    const p = g.getAttribute('position') as THREE.BufferAttribute; const n = g.getAttribute('normal') as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3), sway = new Float32Array(p.count), fl = new Float32Array(p.count), lit = new Float32Array(p.count);
    let minY = Infinity, maxY = -Infinity; for (let i = 0; i < p.count; i++) { minY = Math.min(minY, p.getY(i)); maxY = Math.max(maxY, p.getY(i)); }
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), t = maxY > minY ? (y - minY) / (maxY - minY) : 1; const [lo, hi] = part.shade ?? [1, 1]; const k = lo + (hi - lo) * t;
      const jit = 0.9 + posHash(p.getX(i), y, p.getZ(i)) * 0.2;
      const c = typeof part.colour === 'function' ? part.colour(p.getX(i), y, p.getZ(i)) : part.colour;
      col[i * 3] = c.r * k * jit; col[i * 3 + 1] = c.g * k * jit; col[i * 3 + 2] = c.b * k * jit; sway[i] = part.sway; fl[i] = part.flower ?? 0; lit[i] = part.lit ?? 0;
      if (part.sway > 0 && centre) { v.set(p.getX(i), p.getY(i), p.getZ(i)).sub(centre); v.y *= 1.6; v.normalize(); v.multiplyScalar(0.8).add(new THREE.Vector3(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(0.2)).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
    g.setAttribute('aFlower', new THREE.BufferAttribute(fl, 1)); g.setAttribute('aLit', new THREE.BufferAttribute(lit, 1)); geos.push(g);
  }
  const m = mergeGeometries(geos)!; m.computeBoundingSphere(); m.computeBoundingBox(); return m;
}

/** Monterey cypress: a short, thick, forked trunk and a flat-topped, layered crown blown east (+x). */
export function cypress(lod: number) {
  const parts: Part[] = [];
  const BARK = C('#5a4d43'), LEAF = C('#2e4535');
  parts.push({ geo: trunk(4.2, 0.46, 0.3, lod ? 4 : 6, [0.08, 0.02], 0.45), colour: BARK, sway: 0, shade: [0.7, 1] });
  if (!lod) for (const [tilt, yaw] of [[0.7, 0.15], [0.6, 2.9]]) parts.push({ geo: limb(2.6, 0.22, 0.12, tilt, yaw, [0.35, 3.9, 0]), colour: BARK, sway: 0, shade: [0.8, 1] });
  // [x, y, z, rx, ry, rz, detail]: layered tables, the windward (west) side clipped short
  const tables: [number, number, number, number, number, number, number][] = lod
    ? [[0.4, 6.6, 0, 2.9, 1.3, 2.4, 0], [0.8, 8.0, -0.2, 2.0, 0.7, 1.7, 0]]
    : [[0.3, 6.4, 0.1, 2.6, 1.0, 2.3, 1], [-1.5, 5.8, 0.5, 1.5, 0.8, 1.5, 0], [1.7, 6.0, -0.6, 1.4, 0.8, 1.4, 0], [0.5, 7.7, -0.2, 2.1, 0.65, 1.8, 0]];
  for (const [x, y, z, rx, ry, rz, d] of tables) parts.push({ geo: blob(d, [rx, ry, rz], [x, y, z], 0.34), colour: LEAF, sway: 0.55, shade: [0.42, 1.08] });
  return assemble(parts, new THREE.Vector3(0.4, 6.6, 0));
}
/** Blue gum eucalyptus: a tall, slightly bent pale trunk with peeling strips and a loose, narrow grey-green crown. */
export function eucalyptus(lod: number) {
  const parts: Part[] = [];
  const bark = (x: number, y: number, z: number) => { const h = posHash(Math.round(x * 4), Math.round(y * 1.5), Math.round(z * 4)); return h < 0.5 ? C('#d8d0bc') : h < 0.8 ? C('#a39d90') : C('#b4936c'); };
  parts.push({ geo: trunk(lod ? 17 : 19, 0.46, 0.14, lod ? 4 : 6, [0.015, -0.01], 0.6), colour: bark, sway: 0, shade: [0.65, 1.05] });
  if (!lod) for (const [tilt, yaw, h] of [[0.4, 0.4, 13], [0.45, 3.3, 15.5]]) parts.push({ geo: limb(3.0, 0.16, 0.06, tilt, yaw, [0.2, h, 0]), colour: bark, sway: 0, shade: [0.8, 1] });
  const crowns: [number, number, number, number, number, number, string][] = lod
    ? [[0.5, 20.5, 0, 2.5, 6.8, 2.2, '#71856a']]
    : [[0.4, 15.5, 0.3, 2.1, 2.6, 1.9, '#6a7d62'], [0.6, 19.5, -0.4, 2.1, 3.0, 2.0, '#71856a'], [-0.6, 23.0, 0.2, 2.0, 2.6, 1.8, '#7d8f72'], [0.6, 26.0, -0.1, 1.4, 1.6, 1.3, '#71856a']];
  crowns.forEach(([x, y, z, rx, ry, rz, col]) => parts.push({ geo: blob(0, [rx, ry, rz], [x, y, z], 0.42), colour: C(col), sway: 1.1, shade: [0.5, 1.08] }));
  return assemble(parts, new THREE.Vector3(0.5, 21, 0));
}
/** Coastal scrub: three or four low mounds; blob 1 (and 3) carry aFlower for hydrangea, ice plant, nasturtium tints. */
export function scrub(lod: number) {
  const parts: Part[] = [];
  const mounds: [number, number, number, number, number][] = lod ? [[0, 0.45, 0, 1.25, 1], [0.5, 0.35, 0.4, 0.8, 0]] : [[0, 0.5, 0, 0.95, 1], [0.8, 0.4, 0.35, 0.75, 0], [-0.7, 0.42, 0.45, 0.8, 1], [0.1, 0.36, -0.8, 0.7, 0]];
  mounds.forEach(([x, y, z, r, fl]) => parts.push({ geo: blob(0, [r, r * 0.62, r], [x, y, z], 0.3), colour: fl ? C('#e6e6e0') : C('#56643a'), sway: 0.3, shade: [0.5, 1.05], flower: fl }));
  return assemble(parts, new THREE.Vector3(0, 0.2, 0));
}
/** Canary palm: a thick ringed trunk, a knob, and a round crown of drooping two-sided fronds. */
export function palm(lod: number) {
  const parts: Part[] = [];
  const H = 9.5;
  const ring = (x: number, y: number, z: number) => (Math.floor(y * 2.2) % 2 ? C('#7a6a55') : C('#6a5c4a'));
  parts.push({ geo: trunk(H, 0.62, 0.5, lod ? 4 : 6, [0.02, 0.01], 0.25, lod ? 2 : 4), colour: ring, sway: 0, shade: [0.75, 1] });
  parts.push({ geo: blob(0, [0.95, 1.1, 0.95], [0.25, H + 0.4, 0.1], 0.25), colour: C('#8a7a50'), sway: 0, shade: [0.7, 1] });
  const n = lod ? 7 : 14, segs = lod ? 2 : 4, L = 3.5;
  for (let k = 0; k < n; k++) {
    const yaw = (k / n) * Math.PI * 2 + (k % 2) * 0.2, up = k % 2 ? 0.55 : 0.2; // two tiers: raised and drooping
    const pos: number[] = [];
    let px = 0, py = 0;
    const pts: [number, number, number][] = [];
    for (let s = 0; s <= segs; s++) { const t = s / segs; const ang = up - t * 1.25; pts.push([px, py, 0.32 * (1 - t * 0.85)]); px += Math.cos(ang) * L / segs; py += Math.sin(ang) * L / segs; }
    for (let s = 0; s < segs; s++) {
      const [x0, y0, w0] = pts[s], [x1, y1, w1] = pts[s + 1];
      pos.push(x0, y0, -w0, x1, y1, -w1, x1, y1, w1, x0, y0, -w0, x1, y1, w1, x0, y0, w0);
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.rotateY(yaw); g.translate(0.25, H + 0.6, 0.1);
    parts.push({ geo: twoSided(g), colour: C(k % 3 ? '#5d7a3a' : '#6b8445'), sway: 1.2, shade: [0.6, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0.25, H + 0.4, 0.1));
}
/** Cost stand-in for the Victorian rowhouse (7.5 x 18 m, 2-3 storeys): plinth, body, bay window, cornice or
 *  gable, stoop, window panes (aLit 1) and white trim. The body takes the instance pastel (aFlower 1). */
export function rowhouse(lod: number) {
  const parts: Part[] = [];
  const W = 7.5, D = 14;
  if (lod) {
    parts.push({ geo: box(W, 10.5, D, [0, 0, 0]), colour: C('#e8e2d8'), sway: 0, flower: 1 });
    const g = new THREE.BufferGeometry(); // gable ridge across the front: 2 slopes + 2 ends
    const y = 10.5, r = 2.6;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-W / 2, y, -D / 2, 0, y + r, -D / 2, 0, y + r, D / 2, -W / 2, y, -D / 2, 0, y + r, D / 2, -W / 2, y, D / 2,
      W / 2, y, -D / 2, W / 2, y, D / 2, 0, y + r, D / 2, W / 2, y, -D / 2, 0, y + r, D / 2, 0, y + r, -D / 2,
      -W / 2, y, -D / 2, W / 2, y, -D / 2, 0, y + r, -D / 2], 3));
    parts.push({ geo: g, colour: C('#5e5a5c'), sway: 0 });
    return assemble(parts, null);
  }
  parts.push({ geo: box(W, 1.4, D, [0, 0, 0]), colour: C('#8c8478'), sway: 0 });                 // plinth (steps with the slope)
  parts.push({ geo: box(W, 9.1, D - 0.6, [0, 1.4, 0.3]), colour: C('#e8e2d8'), sway: 0, flower: 1 }); // body: the pastel
  parts.push({ geo: box(3.2, 6.2, 1.1, [-1.4, 2.0, -D / 2]), colour: C('#e8e2d8'), sway: 0, flower: 1 }); // bay window
  parts.push({ geo: box(W + 0.5, 0.7, 1.0, [0, 10.5, -D / 2 + 0.2]), colour: C('#f4f1ea'), sway: 0 }); // cornice: white trim
  parts.push({ geo: box(1.6, 1.4, 1.6, [2.2, 0, -D / 2 + 0.8]), colour: C('#d9d3c6'), sway: 0 });  // stoop, set into the porch
  const pane: number[] = [];
  for (const [x, y, w, h] of [[-1.4, 3.0, 2.6, 1.8], [-1.4, 6.4, 2.6, 1.8], [2.2, 3.1, 1.1, 1.8], [2.2, 6.5, 1.1, 1.8], [2.2, 1.6, 1.1, 1.4]]) {
    const z = x < 0 ? -D / 2 - 1.12 : -D / 2 - 0.02;
    pane.push(x - w / 2, y, z, x + w / 2, y, z, x + w / 2, y + h, z, x - w / 2, y, z, x + w / 2, y + h, z, x - w / 2, y + h, z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pane, 3));
  parts.push({ geo: g, colour: C('#3a4048'), sway: 0, lit: 1 });
  return assemble(parts, null);
}
/** Cost stand-in for the plain stucco or brick block: a box, a parapet, two dark window bands (aLit). */
export function block(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: box(12, 14, 12, [0, 0, 0]), colour: C('#e0d8cc'), sway: 0, flower: 1 });
  if (lod) return assemble(parts, null);
  parts.push({ geo: box(12.4, 0.8, 12.4, [0, 14, 0]), colour: C('#c9c1b4'), sway: 0 });
  const band: number[] = [];
  for (const y of [4.2, 9.0]) for (let f = 0; f < 4; f++) {
    const a = (f * Math.PI) / 2, cx = Math.sin(a) * 6.02, cz = Math.cos(a) * 6.02, tx = Math.cos(a) * 5.2, tz = -Math.sin(a) * 5.2;
    band.push(cx - tx, y, cz - tz, cx + tx, y, cz + tz, cx + tx, y + 1.6, cz + tz, cx - tx, y, cz - tz, cx + tx, y + 1.6, cz + tz, cx - tx, y + 1.6, cz - tz);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(band, 3));
  parts.push({ geo: twoSided(g), colour: C('#3a4048'), sway: 0, lit: 1 });
  return assemble(parts, null);
}
const tri = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
for (const [name, fn] of [['cypress', cypress], ['eucalyptus', eucalyptus], ['scrub', scrub], ['palm', palm], ['rowhouse', rowhouse], ['block', block]] as [string, (l: number) => THREE.BufferGeometry][]) {
  const a = fn(0), b = fn(1); const bb = a.boundingBox!;
  const rad = Math.max(Math.abs(bb.min.x), bb.max.x, Math.abs(bb.min.z), bb.max.z);
  console.log(`${name.padEnd(10)} LOD0 ${String(tri(a)).padStart(5)} tris  LOD1 ${String(tri(b)).padStart(4)} tris  height ${bb.max.y.toFixed(1)} m  x ${bb.min.x.toFixed(1)}..${bb.max.x.toFixed(1)} z ${bb.min.z.toFixed(1)}..${bb.max.z.toFixed(1)}  footprint radius ${rad.toFixed(2)} m`);
}
