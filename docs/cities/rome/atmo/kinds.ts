// Rome's six scenery kinds built the way scenery.ts builds the coast's (blob, trunk, lathe; same
// primitive settings), to count triangles per LOD and measure each canopy's reach (the kind radius)
// and height (the TV bands). Run: npx tsx kinds.ts
import * as THREE from '/home/user/driftwing-gp/node_modules/three/build/three.module.js';
const posHash = (x: number, y: number, z: number) => { const s = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return s - Math.floor(s); };
function blob(detail: number, r: [number, number, number], at: [number, number, number], lump: number) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + (posHash(x, y, z) - 0.5) * lump; p.setXYZ(i, x * k * r[0] + at[0], y * k * r[1] + at[1], z * k * r[2] + at[2]); }
  return g;
}
function trunk(h: number, r0: number, r1: number, sides: number, lean: [number, number], bend = 0, segs = 3) {
  const g = new THREE.CylinderGeometry(r1, r0, h, sides, segs, true); g.translate(0, h / 2, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / h, b = t * t * bend; p.setX(i, p.getX(i) + lean[0] * t * h + b); p.setZ(i, p.getZ(i) + lean[1] * t * h); }
  return g;
}
function limb(len: number, r0: number, r1: number, tilt: number, yaw: number, at: [number, number, number], sides = 5) {
  const b = new THREE.CylinderGeometry(r1, r0, len, sides, 1, true); b.translate(0, len / 2, 0); b.rotateZ(tilt); b.rotateY(yaw); b.translate(...at); return b;
}
type Parts = { foliage: THREE.BufferGeometry[]; wood: THREE.BufferGeometry[] };
/** pino domestico: a tall bare trunk forking into three limbs under a broad, flat parasol */
function pine(lod: number): Parts {
  const H = 11.5, wood = [trunk(H, 0.36, 0.22, lod ? 5 : 7, [0.07, 0.02], 0.6)], foliage: THREE.BufferGeometry[] = [];
  if (!lod) for (const a of [0.4, 2.5, 4.4]) wood.push(limb(3.6, 0.15, 0.09, 0.95, a, [0.7, H - 2.2, 0.1]));
  const C: [number, number, number, number][] = lod ? [[0.5, H + 1.0, 0, 4.9]]
    : [[0.3, H + 1.1, 0.1, 3.5], [2.6, H + 0.6, 1.0, 2.4], [-2.1, H + 0.7, -0.9, 2.5], [0.6, H + 0.5, -2.5, 2.2], [-0.4, H + 0.6, 2.5, 2.2], [2.3, H + 0.4, -1.8, 1.9]];
  for (const [x, y, z, r] of C) foliage.push(blob(lod ? 0 : 1, [r * 1.08, r * (lod ? 0.3 : 0.36), r], [x + 0.5, y, z], lod ? 0.12 : 0.3));
  return { foliage, wood };
}
/** Italian cypress: a 14 m spire, the coast lathe made taller and slimmer */
function cypress(lod: number): Parts {
  const prof: THREE.Vector2[] = [], steps = lod ? 5 : 9;
  for (let i = 0; i <= steps; i++) { const t = i / steps, r = 1.02 * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.92 + 0.12), 0.8) * (1 - t * 0.4) + 0.02; prof.push(new THREE.Vector2(Math.max(0.02, r), 0.6 + t * 13.6)); }
  return { foliage: [new THREE.LatheGeometry(prof, lod ? 6 : 9)], wood: lod ? [] : [trunk(1.2, 0.18, 0.15, 5, [0, 0])] };
}
/** London plane: a pale mottled trunk to 5 m, three limbs, a big round crown */
function plane(lod: number): Parts {
  const H = 5.2, wood = [trunk(H, 0.42, 0.3, lod ? 5 : 7, [0.03, 0], 0.2)], foliage: THREE.BufferGeometry[] = [];
  if (!lod) for (const a of [0.9, 3.0, 5.0]) wood.push(limb(4.2, 0.2, 0.11, 0.6, a, [0.1, H - 0.6, 0]));
  const C: [number, number, number, number][] = lod ? [[0, H + 5.0, 0, 4.4]]
    : [[0, H + 6.2, 0, 3.4], [2.2, H + 4.6, 0.8, 2.9], [-2.0, H + 4.8, -0.9, 3.0], [0.5, H + 4.4, -2.3, 2.7], [-0.6, H + 4.5, 2.3, 2.7]];
  for (const [x, y, z, r] of C) foliage.push(blob(lod ? 0 : 1, [r, r * 0.86, r], [x, y, z], lod ? 0.15 : 0.32));
  return { foliage, wood };
}
/** holm oak (leccio): a short dark trunk and a dense, dark, round crown */
function oak(lod: number): Parts {
  const wood = [trunk(2.6, 0.34, 0.22, lod ? 5 : 7, [0.05, -0.03], -0.2)], foliage: THREE.BufferGeometry[] = [];
  if (!lod) wood.push(limb(2.2, 0.15, 0.09, 0.7, 2.2, [0, 2.2, 0]));
  const C: [number, number, number, number][] = lod ? [[0, 5.0, 0, 3.3]] : [[0, 5.6, 0, 2.6], [1.6, 4.6, 0.5, 2.0], [-1.5, 4.7, -0.6, 2.1], [0.2, 4.4, 1.7, 1.9]];
  for (const [x, y, z, r] of C) foliage.push(blob(lod ? 0 : 1, [r, r * 0.82, r], [x, y, z], lod ? 0.15 : 0.34));
  return { foliage, wood };
}
/** oleander, box and laurel: the coast bush's clumps */
function shrub(lod: number): Parts {
  const foliage: THREE.BufferGeometry[] = [], n = lod ? 2 : 4;
  for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2 + 0.7 * k, r = 0.8 + ((k * 37) % 10) / 30, d = k === 0 ? 0 : 0.6; foliage.push(blob(0, [r, r * 0.8, r], [Math.cos(a) * d, r * 0.6, Math.sin(a) * d], 0.3)); }
  return { foliage, wood: [] };
}
/** ruin: a broken fluted shaft standing on its base, a fallen drum and a squared travertine block */
function ruin(lod: number): Parts {
  const n = lod ? 6 : 12, wood: THREE.BufferGeometry[] = [];
  const shaft = new THREE.CylinderGeometry(0.42, 0.46, 2.6, n, 1, false); shaft.translate(0, 1.6, 0); wood.push(shaft);
  wood.push(new THREE.BoxGeometry(1.3, 0.3, 1.3).translate(0, 0.15, 0));
  if (!lod) { const drum = new THREE.CylinderGeometry(0.45, 0.45, 1.1, n, 1, false); drum.rotateZ(Math.PI / 2); drum.rotateY(0.6); drum.translate(1.1, 0.42, 0.5); wood.push(drum); }
  wood.push(new THREE.BoxGeometry(1.2, 0.7, 0.8).rotateY(0.3).translate(-0.95, 0.35, -0.55));
  return { foliage: [], wood };
}
const KINDS = { pine, cypress, plane, oak, shrub, ruin };
const tri = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.attributes.position.count) / 3;
export const ROME_TRIS: Record<string, [number, number]> = {};
const lines: string[] = [];
for (const [name, f] of Object.entries(KINDS)) {
  const l0 = f(0), l1 = f(1);
  const t0 = [...l0.foliage, ...l0.wood].reduce((a, g) => a + tri(g), 0), t1 = [...l1.foliage, ...l1.wood].reduce((a, g) => a + tri(g), 0);
  ROME_TRIS[name] = [t0, t1];
  // reach: the farthest vertex from the trunk axis (all parts, LOD0); height range of foliage and of everything
  let reach = 0, reach90: number[] = [], fy0 = Infinity, fy1 = -Infinity, y1 = -Infinity;
  for (const g of [...l0.foliage, ...l0.wood]) { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { const r = Math.hypot(p.getX(i), p.getZ(i)); reach = Math.max(reach, r); reach90.push(r); y1 = Math.max(y1, p.getY(i)); } }
  for (const g of l0.foliage) { const p = g.getAttribute('position'); for (let i = 0; i < p.count; i++) { fy0 = Math.min(fy0, p.getY(i)); fy1 = Math.max(fy1, p.getY(i)); } }
  reach90.sort((a, b) => a - b);
  const p95 = reach90[Math.floor(reach90.length * 0.95)];
  lines.push(`${name.padEnd(8)} triangles LOD0 ${String(t0).padStart(4)} / LOD1 ${String(t1).padStart(3)}; reach max ${reach.toFixed(2)} m (95th percentile ${p95.toFixed(2)}); foliage y ${Number.isFinite(fy0) ? fy0.toFixed(1) : '-'}..${Number.isFinite(fy1) ? fy1.toFixed(1) : '-'}; top ${y1.toFixed(1)} m`);
}
if (process.argv[1]?.endsWith('kinds.ts')) { console.log(lines.join('\n')); }
export const KIND_LINES = lines;
