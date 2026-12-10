// Rome's six scenery shapes (CITY.md 8; ATMOSPHERE 3.1, a port of docs/cities/rome/atmo/kinds.ts):
// the umbrella pine (a flat parasol of flattened clumps on a tall, leaning, bare trunk), the Italian
// cypress, the London plane of the Lungotevere, the dark holm oak, the oleander and box shrubs, and
// the ruins (kind 'rock': a broken column on its plinth, a fallen drum and a stub of brick wall).
// Built with the shared helpers (blob, trunk, assemble), so a cell costs what the coast's does.

import * as THREE from 'three';
import { mulberry32 } from '../../../core/rng';
import { C, posHash, blob, trunk, assemble, type Part } from '../../../world/treeShapes';

/** A thin open limb from `at`, tilted out by `tilt` and turned to `yaw`. */
function limb(len: number, r0: number, r1: number, tilt: number, yaw: number, at: [number, number, number], sides = 5) {
  return new THREE.CylinderGeometry(r1, r0, len, sides, 1, true).translate(0, len / 2, 0).rotateZ(tilt).rotateY(yaw).translate(...at);
}

/** Paint a share of the triangles in vertices `from`..`to` of `g` another colour (bark mottle,
 *  flowers, lichen): per triangle, keyed on its centre, so the patches stay crisp. */
function speckle(g: THREE.BufferGeometry, from: number, to: number, colour: THREE.Color, above: number, scale = 1) {
  const p = g.getAttribute('position') as THREE.BufferAttribute, c = g.getAttribute('color') as THREE.BufferAttribute;
  for (let i = from; i + 2 < to; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    if (posHash(x * scale, y * scale, z * scale) <= above) continue;
    for (let k = i; k < i + 3; k++) {
      const j = 0.92 + posHash(p.getX(k), p.getY(k), p.getZ(k)) * 0.12;
      c.setXYZ(k, colour.r * j, colour.g * j, colour.b * j);
    }
  }
}

/** Vertices a part leaves in the merged geometry (assemble keeps the order, non-indexed). */
const verts = (g: THREE.BufferGeometry) => (g.index ? g.index.count : g.getAttribute('position').count);

const jitter = (hex: string, rng: () => number, h: number, l: number) => C(hex).offsetHSL((rng() - 0.5) * 2 * h, 0, (rng() - 0.5) * 2 * l);

/** pino domestico: a tall bare trunk leaning and bending a little, forking into three limbs under a
 *  broad, flat parasol of six flattened clumps (LOD1: one flat blob). */
function pine(lod: number) {
  const rng = mulberry32(11 + lod), H = 11.5, bark = C('#7a5a46'), parts: Part[] = [];
  parts.push({ geo: trunk(H, 0.36, 0.22, lod ? 5 : 7, [0.07, 0.02], 0.6), colour: bark, sway: 0, shade: [0.6, 1] });
  if (!lod) for (const a of [0.4, 2.5, 4.4]) parts.push({ geo: limb(3.6, 0.15, 0.09, 0.95, a, [0.7, H - 2.2, 0.1]), colour: bark, sway: 0, shade: [0.7, 1] });
  const clumps: [number, number, number, number][] = lod ? [[0.5, H + 1.0, 0, 4.9]]
    : [[0.3, H + 1.1, 0.1, 3.5], [2.6, H + 0.6, 1.0, 2.4], [-2.1, H + 0.7, -0.9, 2.5], [0.6, H + 0.5, -2.5, 2.2], [-0.4, H + 0.6, 2.5, 2.2], [2.3, H + 0.4, -1.8, 1.9]];
  for (const [x, y, z, r] of clumps) {
    parts.push({ geo: blob(lod ? 0 : 1, [r * 1.08, r * (lod ? 0.3 : 0.36), r], [x + 0.5, y, z], lod ? 0.12 : 0.3), colour: jitter('#3e5a2f', rng, 0.015, 0.03), sway: 0.6, shade: [0.42, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0.9, H + 0.2, 0));
}

/** the Italian cypress: a 14 m dark spire (a lathe), with a short trunk on LOD0 */
function cypress(lod: number) {
  const prof: THREE.Vector2[] = [], steps = lod ? 5 : 9;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, r = 1.02 * Math.pow(Math.sin(Math.min(1, t * 1.15) * Math.PI * 0.92 + 0.12), 0.8) * (1 - t * 0.4) + 0.02;
    prof.push(new THREE.Vector2(Math.max(0.02, r), 0.6 + t * 13.6));
  }
  const parts: Part[] = [{ geo: new THREE.LatheGeometry(prof, lod ? 6 : 9), colour: C('#26402a'), sway: 0.6, shade: [0.5, 1.05] }];
  if (!lod) parts.unshift({ geo: trunk(1.2, 0.18, 0.15, 5, [0, 0]), colour: C('#5b4a3a'), sway: 0, shade: [0.7, 1] });
  return assemble(parts, new THREE.Vector3(0, 6.5, 0));
}

/** the London plane: a pale mottled trunk to 5 m, three limbs and a big round crown */
function plane(lod: number) {
  const H = 5.2, bark = C('#b8ac90'), parts: Part[] = [];
  parts.push({ geo: trunk(H, 0.42, 0.3, lod ? 5 : 7, [0.03, 0], 0.2), colour: bark, sway: 0, shade: [0.75, 1] });
  if (!lod) for (const a of [0.9, 3.0, 5.0]) parts.push({ geo: limb(4.2, 0.2, 0.11, 0.6, a, [0.1, H - 0.6, 0]), colour: bark, sway: 0, shade: [0.8, 1] });
  const woodVerts = parts.reduce((n, p) => n + verts(p.geo), 0);
  const clumps: [number, number, number, number][] = lod ? [[0, H + 5.0, 0, 4.4]]
    : [[0, H + 6.2, 0, 3.4], [2.2, H + 4.6, 0.8, 2.9], [-2.0, H + 4.8, -0.9, 3.0], [0.5, H + 4.4, -2.3, 2.7], [-0.6, H + 4.5, 2.3, 2.7]];
  const rng = mulberry32(23 + lod);
  for (const [x, y, z, r] of clumps) parts.push({ geo: blob(lod ? 0 : 1, [r, r * 0.86, r], [x, y, z], lod ? 0.15 : 0.32), colour: jitter('#6f8a3c', rng, 0.01, 0.025), sway: 1, shade: [0.5, 1.05] });
  const g = assemble(parts, new THREE.Vector3(0, H + 5, 0));
  speckle(g, 0, woodVerts, C('#8a8a6a'), 0.55, 3); // the plane's flaking bark
  return g;
}

/** the holm oak (leccio): a short dark trunk and a dense, dark, glossy round crown */
function oak(lod: number) {
  const bark = C('#4a3e34'), parts: Part[] = [];
  parts.push({ geo: trunk(2.6, 0.34, 0.22, lod ? 5 : 7, [0.05, -0.03], -0.2), colour: bark, sway: 0, shade: [0.7, 1] });
  if (!lod) parts.push({ geo: limb(2.2, 0.15, 0.09, 0.7, 2.2, [0, 2.2, 0]), colour: bark, sway: 0, shade: [0.8, 1] });
  const clumps: [number, number, number, number][] = lod ? [[0, 5.0, 0, 3.3]] : [[0, 5.6, 0, 2.6], [1.6, 4.6, 0.5, 2.0], [-1.5, 4.7, -0.6, 2.1], [0.2, 4.4, 1.7, 1.9]];
  const rng = mulberry32(37 + lod);
  for (const [x, y, z, r] of clumps) parts.push({ geo: blob(lod ? 0 : 1, [r, r * 0.82, r], [x, y, z], lod ? 0.15 : 0.34), colour: jitter('#34482a', rng, 0.01, 0.02), sway: 0.6, shade: [0.45, 1.0] });
  return assemble(parts, new THREE.Vector3(0, 5, 0));
}

/** oleander, box and laurel: the coast bush's clumps, with pale flowers by triangle (each bush's
 *  colour warms them pink or deep pink, leaves them white, or greens the bush into box) */
function shrub(lod: number) {
  const parts: Part[] = [], n = lod ? 2 : 4;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + 0.7 * k, r = 0.8 + ((k * 37) % 10) / 30, d = k === 0 ? 0 : 0.6;
    parts.push({ geo: blob(0, [r, r * 0.8, r], [Math.cos(a) * d, r * 0.6, Math.sin(a) * d], 0.3), colour: C('#4a6a3a'), sway: 0.35, shade: [0.55, 1.05] });
  }
  const g = assemble(parts, new THREE.Vector3(0, 0.6, 0));
  speckle(g, 0, verts(g), C('#f4d2dc'), 0.62, 2);
  return g;
}

/** a ruin: a broken shaft on its plinth, a fallen drum (LOD0) and a stub of brick wall, all standing
 *  on y 0. Drawn pale: each ruin's colour turns the stone marble, travertine or tuff. */
function ruin(lod: number) {
  const n = lod ? 6 : 12, parts: Part[] = [];
  const stone = C('#f2eee4'), brick = C('#c98a62');
  // the shaft, its top broken off unevenly (the cap and the side's top ring move together)
  const shaft = new THREE.CylinderGeometry(0.42, 0.46, 2.6, n, 1, false).translate(0, 1.6, 0);
  const p = shaft.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < 2.89) continue;
    const x = p.getX(i), z = p.getZ(i);
    const a = Math.atan2(z, x), rim = Math.hypot(x, z) > 0.01;
    p.setY(i, 2.9 - (rim ? 0.1 + 0.6 * (0.5 + 0.5 * Math.sin(a * 2 + 0.7)) : 0.3));
  }
  parts.push({ geo: shaft, colour: stone, sway: 0, shade: [0.7, 1.05] });
  parts.push({ geo: new THREE.BoxGeometry(1.3, 0.3, 1.3).translate(0, 0.15, 0), colour: stone, sway: 0, shade: [0.75, 1] });
  if (!lod) {
    const drum = new THREE.CylinderGeometry(0.45, 0.45, 1.1, n, 1, false).rotateZ(Math.PI / 2).rotateY(0.6).translate(1.1, 0.45, 0.5);
    parts.push({ geo: drum, colour: stone, sway: 0, shade: [0.7, 1.05] });
  }
  // the wall stub: brick facing, its top broken down to one side
  const wall = new THREE.BoxGeometry(1.2, 1.1, 0.8).translate(0, 0.55, 0);
  const w = wall.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < w.count; i++) if (w.getY(i) > 1) w.setY(i, 1.1 - (w.getX(i) > 0 ? 0.45 : 0) - (w.getZ(i) > 0 ? 0.12 : 0));
  wall.rotateY(0.3).translate(-0.95, 0, -0.55);
  parts.push({ geo: wall, colour: brick, sway: 0, shade: [0.75, 1] });
  const g = assemble(parts, null);
  speckle(g, 0, verts(g), C('#9a9a7a'), 0.8, 2); // lichen
  return g;
}

const SHAPES: Record<string, (lod: number) => THREE.BufferGeometry> = { pine, cypress, plane, oak, shrub, rock: ruin };
const cache = new Map<string, THREE.BufferGeometry>();

/** A kind's shape at scale 1 (lod 0 nearest): a fresh copy of the cached shape each call, since
 *  the world disposes the geometry it is given. */
export function sceneryGeometry(kind: string, lod: number): THREE.BufferGeometry {
  const key = `${kind}:${lod}`;
  let g = cache.get(key);
  if (!g) cache.set(key, (g = (SHAPES[kind] ?? ruin)(lod ? 1 : 0)));
  return g.clone();
}

const GOLD = C('#a8963c'), PLANE_LEAF = C('#6f8a3c');
/** the plane's first gold, as a multiplier of its green */
const GOLDEN = new THREE.Color(GOLD.r / PLANE_LEAF.r, GOLD.g / PLANE_LEAF.g, GOLD.b / PLANE_LEAF.b);
/** the shrubs: oleander pink 45 %, white 25 %, deep pink 10 %, box 20 % */
const FLOWERS = [C('#fff0f3'), C('#ffffff'), C('#fbd8e0'), C('#d4e0cc')];
/** the ruins: marble 50 %, travertine 35 %, tuff 15 % (over the pale stone they are drawn in) */
const STONES = [C('#e8e2d4'), C('#d8ccb0'), C('#a88b6a')].map((c) => c.multiplyScalar(1.12));
const ONE = new THREE.Color(1, 1, 1);

/** per-instance colour from a 0..1 tint */
export function sceneryColour(kind: string, t: number, out: THREE.Color): void {
  const j = 0.92 + ((t * 7.3) % 1) * 0.16; // a little lighter or darker
  switch (kind) {
    case 'plane': out.copy(ONE).lerp(GOLDEN, t * 0.35).multiplyScalar(j); break;
    case 'shrub': out.copy(FLOWERS[t < 0.45 ? 0 : t < 0.7 ? 1 : t < 0.8 ? 2 : 3]).multiplyScalar(j); break;
    case 'rock': out.copy(STONES[t < 0.5 ? 0 : t < 0.85 ? 1 : 2]).multiplyScalar(0.95 + ((t * 3.1) % 1) * 0.1); break;
    default: out.setRGB(0.9 + t * 0.16, 0.92 + ((t * 7.3) % 1) * 0.14, 0.88 + ((t * 3.1) % 1) * 0.12);
  }
}
