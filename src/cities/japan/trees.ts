// Lake Kagami's trees: tall shrine cedars, leaning red pines with flat cloud-pads of needles, round
// blossom trees (cherry pink, maple red or young green, picked per tree), bamboo clumps, clipped
// shrubs and grey granite.

import * as THREE from 'three';
import { mulberry32 } from '../../core/rng';
import { C, posHash, blob, trunk, assemble, type Part } from '../../world/treeShapes';

const BARK_CEDAR = C('#6b3f2a'), BARK_PINE = C('#8a5236'), BARK = C('#4e3a2e');

/** Tall narrow cone, dark blue-green, on a red-brown trunk (16 m at scale 1). */
function cedar(lod: number, rng: () => number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(4.2, 0.36, 0.22, lod ? 5 : 7, [0, 0]), colour: BARK_CEDAR, sway: 0, shade: [0.65, 1] });
  const tiers = lod ? 2 : 4;
  for (let k = 0; k < tiers; k++) {
    const t = k / tiers;
    const r = 2.05 * (1 - t * 0.62);
    const h = (lod ? 7.4 : 4.6) * (1 - t * 0.25);
    const cone = new THREE.ConeGeometry(r, h, lod ? 6 : 9, 1, true);
    cone.translate(0, 3 + t * 11 + h / 2, 0);
    // a ragged, slightly drooping hem so the tiers read as boughs
    const p = cone.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const k2 = 1 + (posHash(Math.round(p.getX(i) * 40), y, Math.round(p.getZ(i) * 40)) - 0.5) * 0.3;
      p.setXYZ(i, p.getX(i) * k2, y, p.getZ(i) * k2);
    }
    parts.push({ geo: cone, colour: C('#24392a').offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * 0.03), sway: 0.6, shade: [0.45, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0, 9, 0));
}

/** A leaning red pine with flat, cloud-like pads of needles (9.5 m). */
function pine(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const H = 7.6;
  parts.push({ geo: trunk(H, 0.3, 0.16, lod ? 5 : 7, [0.18, 0.03], 1.1), colour: BARK_PINE, sway: 0, shade: [0.7, 1] });
  // pads: [along the lean, height, sideways, radius]
  const pads: [number, number, number, number][] = lod
    ? [[2.2, H + 0.6, 0, 2.6], [0.2, H - 2.6, 0.4, 1.8]]
    : [[2.4, H + 0.9, 0.2, 2.2], [0.6, H - 0.6, -1.4, 1.7], [-0.6, H - 2.4, 1.2, 1.6], [3.3, H - 1.0, 1.4, 1.5], [1.2, H - 3.6, -0.6, 1.3]];
  if (!lod) {
    for (const [x, y, z] of pads.slice(1)) {
      const len = Math.hypot(x - 1.4, z) + 0.6;
      const b = new THREE.CylinderGeometry(0.06, 0.11, len, 5, 1, true).translate(0, len / 2, 0);
      b.rotateZ(-Math.atan2(x - 1.4, y - (H - 2.2)) * 0.9);
      b.rotateY(Math.atan2(z, x - 1.4 + 1e-3) * -1);
      b.translate(1.4, y - 1.2, 0);
      parts.push({ geo: b, colour: BARK_PINE, sway: 0, shade: [0.8, 1] });
    }
  }
  pads.forEach(([x, y, z, r], k) => {
    // the two biggest pads rounded, the small ones simpler (they read as flat pads either way)
    const geo = blob(lod || k > 1 ? 0 : 1, [r * 1.15, r * 0.34, r], [x, y, z], lod ? 0.15 : 0.3);
    parts.push({ geo, colour: C('#3a5431').offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.04), sway: 1, shade: [0.42, 1.05] });
  });
  return assemble(parts, new THREE.Vector3(1.6, H, 0));
}

/** A round crown on a short trunk. Its leaves are drawn pale: each tree's colour (art.ts) turns
 *  them cherry pink, maple red or young green. */
function blossom(lod: number, rng: () => number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(2.6, 0.3, 0.2, lod ? 5 : 7, [0.05, -0.04], 0.3), colour: BARK, sway: 0, shade: [0.7, 1] });
  if (!lod) {
    for (const a of [0.4, 2.5, 4.4]) {
      const b = new THREE.CylinderGeometry(0.07, 0.12, 2.4, 5, 1, true).translate(0, 1.2, 0);
      b.rotateZ(0.75);
      b.rotateY(a);
      b.translate(0, 2.3, 0);
      parts.push({ geo: b, colour: BARK, sway: 0, shade: [0.8, 1] });
    }
  }
  const clusters: [number, number, number, number][] = lod
    ? [[0, 4.6, 0, 3.0]]
    : [[0, 5.2, 0, 2.4], [-1.6, 4.4, 0.7, 2.0], [1.5, 4.5, -0.6, 2.0], [0.2, 4.2, 1.5, 1.8]];
  clusters.forEach(([x, y, z, r], k) => {
    const pale = C('#f4ecec').offsetHSL(0, 0, (rng() - 0.5) * 0.05);
    parts.push({ geo: blob(lod || k > 2 ? 0 : 1, [r * 1.05, r * 0.78, r], [x, y, z], lod ? 0.2 : 0.38), colour: pale, sway: 1, shade: [0.55, 1.04] });
  });
  return assemble(parts, new THREE.Vector3(0, 4.6, 0));
}

/** One straight, leaning culm: a thin three-sided shaft (bamboo stands too thin to need more). */
function culm(h: number, lean: [number, number]) {
  const g = new THREE.CylinderGeometry(0.045, 0.07, h, 3, 1, true).translate(0, h / 2, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + lean[0] * p.getY(i), p.getY(i), p.getZ(i) + lean[1] * p.getY(i));
  return g;
}

/** A clump of tall culms with feathery tops (12 m). */
function bamboo(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const n = lod ? 6 : 12;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rng() * 0.8;
    const d = 0.25 + rng() * 1.1;
    const h = 8.5 + rng() * 3.5;
    const lean: [number, number] = [Math.cos(a) * 0.05 * (0.5 + d), Math.sin(a) * 0.05 * (0.5 + d)];
    const geo = culm(h, lean).translate(Math.cos(a) * d, 0, Math.sin(a) * d);
    parts.push({ geo, colour: C(k % 3 ? '#7d9448' : '#6a8540'), sway: 0.8, shade: [0.75, 1.05] });
    if (k % (lod ? 2 : 4) === 3 || (lod && k % 2)) continue;
    // feathery top: a loose, tall tuft along the culm's upper third
    const tx = Math.cos(a) * d + lean[0] * h * 0.85, tz = Math.sin(a) * d + lean[1] * h * 0.85;
    const tuft = blob(0, [1.05, 2.3, 1.05], [tx, h * 0.78, tz], 0.5);
    parts.push({ geo: tuft, colour: C('#5f7f34').offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.05), sway: 1, shade: [0.5, 1.08] });
  }
  return assemble(parts, new THREE.Vector3(0, 8, 0));
}

/** A clipped round azalea or box: moss green, or pink in flower (per shrub, art.ts). */
function shrub(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const n = lod ? 1 : 3;
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 + rng();
    const r = k === 0 ? 1.0 : 0.7 + rng() * 0.2;
    const d = k === 0 ? 0 : 0.6;
    parts.push({ geo: blob(k === 0 && !lod ? 1 : 0, [r * 1.05, r * 0.7, r], [Math.cos(a) * d, r * 0.55, Math.sin(a) * d], lod ? 0.1 : 0.14), colour: C('#e8ece0'), sway: 0.25, shade: [0.5, 1.05] });
  }
  return assemble(parts, new THREE.Vector3(0, 0.3, 0));
}

/** Grey granite. */
function rock(lod: number) {
  const g = new THREE.IcosahedronGeometry(1, lod ? 0 : 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.76 + posHash(x, y, z) * 0.44;
    p.setXYZ(i, x * k * 1.2, Math.max(-0.4, y * k * 0.78) + 0.3, z * k);
  }
  return assemble([{ geo: g, colour: C('#8f8d88'), sway: 0, shade: [0.6, 1.05] }], null);
}

/** One kind's shape at scale 1, at a level of detail (0 is the nearest). */
export function japanTree(kind: string, lod: number): THREE.BufferGeometry {
  const rng = mulberry32(kind.length * 131 + lod * 17);
  switch (kind) {
    case 'cedar': return cedar(lod, rng);
    case 'pine': return pine(lod, rng);
    case 'blossom': return blossom(lod, rng);
    case 'bamboo': return bamboo(lod, rng);
    case 'shrub': return shrub(lod, rng);
    default: return rock(lod);
  }
}

// (the maple is an orange-crimson: a purer red loses its shading to flat red under the low sun)
const PINK = new THREE.Color('#f2a7bd'), RED = new THREE.Color('#b5533a'), YOUNG = new THREE.Color('#9fc26a');
const AZALEA = new THREE.Color('#e48aa8'), BOX = new THREE.Color('#5d7a3a');

/** Per-tree colour: blossom trees are cherry (58 %), maple (26 %) or young green (16 %); shrubs are
 *  clipped box or flowering azalea; the rest vary a little. */
export function japanColour(kind: string, t: number, out: THREE.Color) {
  const j = (t * 7.3) % 1;
  if (kind === 'blossom') {
    out.copy(t < 0.58 ? PINK : t < 0.84 ? RED : YOUNG).multiplyScalar(0.92 + j * 0.16);
  } else if (kind === 'shrub') {
    out.copy(t < 0.7 ? BOX : AZALEA).multiplyScalar(0.9 + j * 0.2);
  } else {
    out.setRGB(0.88 + t * 0.22, 0.9 + j * 0.16, 0.86 + ((t * 3.1) % 1) * 0.18);
  }
  return out;
}
