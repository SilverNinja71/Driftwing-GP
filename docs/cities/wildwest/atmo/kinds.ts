// Sundown Mesas: the six scenery kinds, the tumbleweed and the hero cactus, built the way the game's
// scenery.ts builds its trees (blob/trunk/assemble copied), to count triangles and sizes.
// Run: ./node_modules/.bin/tsx kinds.ts
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const C = (hex: string) => new THREE.Color(hex);
function posHash(x: number, y: number, z: number) { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); }
interface Part { geo: THREE.BufferGeometry; colour: THREE.Color | ((x: number, y: number, z: number) => THREE.Color); sway: number; shade?: [number, number] }
export function blob(detail: number, r: [number, number, number], at: [number, number, number], lump: number) {
  const g = new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = 1 + (posHash(x, y, z) - 0.5) * lump; p.setXYZ(i, x * k * r[0] + at[0], y * k * r[1] + at[1], z * k * r[2] + at[2]); }
  return g;
}
export function tube(h: number, r0: number, r1: number, sides: number, segs: number, open = true) {
  const g = new THREE.CylinderGeometry(r1, r0, h, sides, segs, open); g.translate(0, h / 2, 0); return g;
}
function place(g: THREE.BufferGeometry, rotZ: number, rotY: number, at: [number, number, number]) { g.rotateZ(rotZ); g.rotateY(rotY); g.translate(...at); return g; }
export function assemble(parts: Part[], centre: THREE.Vector3 | null) {
  const geos: THREE.BufferGeometry[] = [];
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo; if (g.getAttribute('uv')) g.deleteAttribute('uv'); g.computeVertexNormals();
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

// ---- colours
export const COL = {
  sage: C('#8e9a7b'), creosote: C('#6c7442'), twig: C('#7a6a52'),
  cactus: C('#4f7a45'), cactusRib: C('#3c6136'), cactusTip: C('#7d9a5c'),
  pad: C('#5f8a4a'), padOld: C('#8a9a5a'), fruit: C('#b8324a'),
  yucca: C('#6f8a5a'), yuccaDead: C('#b39a6c'), yuccaTrunk: C('#7d6a50'),
  rockA: C('#a8482c'), rockB: C('#c4552d'), rockC: C('#e2c19a'), rockD: C('#8a3e2c'),
  leaf: C('#6f9a3a'), bark: C('#cdc4ad'), tumble: C('#b89a6e'),
};
const ribbed = (base: THREE.Color, rib: THREE.Color, sides: number) => (x: number, _y: number, z: number) => {
  const a = Math.atan2(z, x); const k = Math.round(((a / (Math.PI * 2)) * sides * 2 + sides * 2)) % 2; return k ? rib : base;
};
const rockMottle = (x: number, y: number, z: number) => { const h = posHash(Math.round(x * 2), Math.round(y * 2), Math.round(z * 2)); return h < 0.42 ? COL.rockA : h < 0.72 ? COL.rockB : h < 0.9 ? COL.rockC : COL.rockD; };

export function scrub(lod: number) {
  const parts: Part[] = lod === 0
    ? [{ geo: blob(0, [0.78, 0.52, 0.72], [0, 0.42, 0], 0.5), colour: COL.sage, sway: 0.5, shade: [0.6, 1.1] },
       { geo: blob(0, [0.5, 0.42, 0.52], [0.42, 0.55, 0.22], 0.5), colour: COL.creosote, sway: 0.5, shade: [0.6, 1.1] }]
    : [{ geo: blob(0, [0.85, 0.55, 0.8], [0.1, 0.45, 0.05], 0.45), colour: COL.sage, sway: 0.4, shade: [0.65, 1.05] }];
  return assemble(parts, new THREE.Vector3(0.1, 0.45, 0.05));
}
export function cactus(lod: number) {
  const parts: Part[] = [];
  const S = lod === 0 ? 8 : 5;
  const H = 7;
  parts.push({ geo: tube(H, 0.44, 0.38, S, lod === 0 ? 3 : 1), colour: lod === 0 ? ribbed(COL.cactus, COL.cactusRib, S) : COL.cactus, sway: 0.12, shade: [0.7, 1.05] });
  parts.push({ geo: place(new THREE.SphereGeometry(0.38, S, 2, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, [0, H, 0]), colour: COL.cactusTip, sway: 0.12 });
  // arms: [height on trunk, yaw, reach, rise]
  const arms: [number, number, number, number][] = lod === 0 ? [[2.6, 0.3, 1.1, 2.6], [3.4, 2.4, 0.9, 2.2], [2.2, 4.3, 0.8, 1.6]] : [[2.6, 0.3, 1.1, 2.6], [3.4, 2.4, 0.9, 2.2]];
  for (const [y, yaw, reach, rise] of arms) {
    const s2 = lod === 0 ? 6 : 4;
    parts.push({ geo: place(tube(reach, 0.27, 0.27, s2, 1), -Math.PI / 2, yaw, [0, y, 0]), colour: COL.cactus, sway: 0.12 });
    parts.push({ geo: place(tube(rise, 0.27, 0.24, s2, 1), 0, 0, [Math.cos(yaw) * reach, y - 0.15, -Math.sin(yaw) * reach]), colour: lod === 0 ? ribbed(COL.cactus, COL.cactusRib, s2) : COL.cactus, sway: 0.12, shade: [0.75, 1.05] });
    if (lod === 0) parts.push({ geo: place(new THREE.SphereGeometry(0.24, s2, 2, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, [Math.cos(yaw) * reach, y - 0.15 + rise, -Math.sin(yaw) * reach]), colour: COL.cactusTip, sway: 0.12 });
  }
  return assemble(parts, null);
}
export function pear(lod: number) {
  const parts: Part[] = [];
  const pads: [number, number, number, number, number][] = [ // x, y, z, tilt, yaw
    [0, 0.35, 0, 0.1, 0], [0.35, 0.75, 0.05, -0.35, 0.6], [-0.3, 0.7, 0.1, 0.4, 1.4], [0.05, 1.1, -0.05, 0.15, 2.2], [0.55, 0.35, 0.35, -0.6, 2.9], [-0.45, 0.32, -0.3, 0.7, 0.9],
  ];
  const use = lod === 0 ? pads : [pads[0], pads[1], pads[2]];
  for (const [x, y, z, tilt, yaw] of use) {
    const g = blob(0, [0.32, 0.4, 0.09], [0, 0, 0], 0.2); g.rotateZ(tilt); g.rotateY(yaw); g.translate(x, y, z);
    parts.push({ geo: g, colour: y > 0.9 ? COL.pad : (x > 0.4 ? COL.padOld : COL.pad), sway: 0, shade: [0.75, 1.05] });
  }
  if (lod === 0) for (const [x, y, z] of [[0.3, 1.13, 0.05], [0.12, 1.46, -0.05], [-0.25, 1.04, 0.12], [-0.05, 1.47, 0.02]] as [number, number, number][])
    { const g = new THREE.TetrahedronGeometry(0.09); g.translate(x, y, z); parts.push({ geo: g, colour: COL.fruit, sway: 0 }); }
  return assemble(parts, null);
}
export function yucca(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: tube(1.0, 0.16, 0.13, lod === 0 ? 5 : 4, 1), colour: COL.yuccaTrunk, sway: 0 });
  if (lod === 0) parts.push({ geo: place(new THREE.ConeGeometry(0.42, 0.7, 6, 1, true), Math.PI, 0, [0, 0.95, 0]), colour: COL.yuccaDead, sway: 0 });
  if (lod === 0) {
    for (let i = 0; i < 16; i++) {
      const yaw = i * 2.39996, tilt = 0.25 + (i % 4) * 0.28;
      const g = new THREE.ConeGeometry(0.06, 0.95, 3, 1, true); g.translate(0, 0.475, 0); g.rotateZ(tilt); g.rotateY(yaw); g.translate(0, 1.05, 0);
      parts.push({ geo: g, colour: COL.yucca, sway: 0.6, shade: [0.8, 1.15] });
    }
  } else parts.push({ geo: blob(0, [0.7, 0.55, 0.7], [0, 1.4, 0], 0.9), colour: COL.yucca, sway: 0.5, shade: [0.8, 1.1] });
  return assemble(parts, null);
}
export function boulder(lod: number) {
  const g = blob(lod === 0 ? 1 : 0, [1.0, 0.72, 0.9], [0, 0.45, 0], 0.38);
  return assemble([{ geo: g, colour: rockMottle, sway: 0, shade: [0.72, 1.06] }], null);
}
export function cottonwood(lod: number) {
  const parts: Part[] = [];
  parts.push({ geo: tube(lod === 0 ? 5 : 4.5, 0.38, 0.24, lod === 0 ? 6 : 4, lod === 0 ? 2 : 1), colour: COL.bark, sway: 0.05, shade: [0.7, 1.0] });
  if (lod === 0) for (const [yaw, tilt] of [[0.4, 0.55], [2.6, 0.6]] as [number, number][])
    parts.push({ geo: place(tube(2.8, 0.18, 0.1, 5, 1), tilt, yaw, [0, 4.2, 0]), colour: COL.bark, sway: 0.2 });
  const crown: [number, number, number, number, number][] = lod === 0
    ? [[1, 0, 8.2, 0, 3.2], [1, 1.9, 7.4, 0.9, 2.5], [1, -1.7, 7.6, -0.8, 2.6], [0, 0.4, 10.2, -0.3, 2.1]]
    : [[0, 0, 8.0, 0, 3.6], [0, 0.6, 9.8, 0.2, 2.5]];
  for (const [d, x, y, z, r] of crown) parts.push({ geo: blob(d, [r, r * 0.86, r], [x, y, z], 0.34), colour: COL.leaf, sway: 0.9, shade: [0.55, 1.05] });
  return assemble(parts, new THREE.Vector3(0, 8.2, 0));
}
export function tumbleweed() { // a twig ball: an outer shell with a twig alpha texture and a darker core, both detail 1
  return assemble([
    { geo: blob(1, [0.55, 0.5, 0.55], [0, 0.5, 0], 0.25), colour: COL.tumble, sway: 0 },
    { geo: blob(1, [0.36, 0.32, 0.36], [0, 0.5, 0], 0.4), colour: C('#8a6f4c'), sway: 0 },
  ], null);
}
export function heroCactus() { // 14 m, 12 sides, five arms
  const parts: Part[] = [];
  const S = 12, H = 14;
  parts.push({ geo: tube(H, 0.75, 0.62, S, 6), colour: ribbed(COL.cactus, COL.cactusRib, S), sway: 0.12, shade: [0.65, 1.05] });
  parts.push({ geo: place(new THREE.SphereGeometry(0.62, S, 3, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, [0, H, 0]), colour: COL.cactusTip, sway: 0.12 });
  for (const [y, yaw, reach, rise] of [[4.2, 0.2, 1.7, 5.2], [5.6, 1.6, 1.4, 4.4], [4.8, 2.9, 1.6, 4.8], [6.6, 4.1, 1.2, 3.6], [3.6, 5.2, 1.4, 3.0]] as [number, number, number, number][]) {
    parts.push({ geo: place(tube(reach, 0.48, 0.48, 8, 2), -Math.PI / 2, yaw, [0, y, 0]), colour: COL.cactus, sway: 0.12 });
    parts.push({ geo: place(tube(rise, 0.48, 0.42, 8, 3), 0, 0, [Math.cos(yaw) * reach, y - 0.25, -Math.sin(yaw) * reach]), colour: ribbed(COL.cactus, COL.cactusRib, 8), sway: 0.12 });
    parts.push({ geo: place(new THREE.SphereGeometry(0.42, 8, 2, 0, Math.PI * 2, 0, Math.PI / 2), 0, 0, [Math.cos(yaw) * reach, y - 0.25 + rise, -Math.sin(yaw) * reach]), colour: COL.cactusTip, sway: 0.12 });
  }
  return assemble(parts, null);
}

const tris = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count) / 3;
const size = (g: THREE.BufferGeometry) => { const b = g.boundingBox!; return `h ${b.max.y.toFixed(2)} m, w ${(b.max.x - b.min.x).toFixed(2)} x ${(b.max.z - b.min.z).toFixed(2)} m`; };
if (process.argv[1]?.endsWith('kinds.ts')) {
  for (const [name, f] of [['scrub', scrub], ['cactus', cactus], ['pear', pear], ['yucca', yucca], ['boulder', boulder], ['cottonwood', cottonwood]] as [string, (l: number) => THREE.BufferGeometry][]) {
    const a = f(0), b = f(1);
    console.log(`${name.padEnd(10)} LOD0 ${tris(a)} tris (${size(a)}), LOD1 ${tris(b)} tris (${size(b)})`);
  }
  const t = tumbleweed(), h = heroCactus();
  console.log(`tumbleweed ${tris(t)} tris (${size(t)})`);
  console.log(`hero cactus ${tris(h)} tris (${size(h)})`);
}
