// Lake Kagami's trees: tall shrine cedars in drooping tiers, leaning red pines with cloud-pads of
// needles on curved limbs, cherry trees in blossom (the Kagami Cup runs on one spring day), bamboo
// clumps of tall splayed culms with feathery sprays, clipped shrubs and grey granite.

import * as THREE from 'three';
import { mulberry32 } from '../../core/rng';
import { C, posHash, blob, trunk, assemble, type Part } from '../../world/treeShapes';
import { sakuraTree } from './sakuraTree';

const BARK_CEDAR = C('#5a4436'), BARK_PINE = C('#7e4a32'), BARK = C('#2e2420');

/** An open cylinder from a to b (a limb), r0 at a and r1 at b. */
function limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, sides: number) {
  const d = new THREE.Vector3().subVectors(b, a);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), sides, 1, true).translate(0, d.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  return g.translate(a.x, a.y, a.z);
}

/** Tall narrow tiers of drooping boughs, dark blue-green, each with a darker underside, on a
 *  red-brown trunk that shows only at the foot (16 m at scale 1). */
function cedar(lod: number, rng: () => number) {
  const parts: Part[] = [];
  parts.push({ geo: new THREE.CylinderGeometry(0.2, 0.36, 4, lod ? 4 : 5, 1, true).translate(0, 2, 0), colour: BARK_CEDAR, sway: 0, shade: [0.6, 1] });
  const tiers = lod ? 3 : 5, sides = lod ? 6 : 8;
  for (let k = 0; k < tiers; k++) {
    const t = k / tiers;
    const r = 2.15 * (1 - t * 0.68) * (0.9 + rng() * 0.2);
    const h = (lod ? 6.6 : 4.5) * (1 - t * 0.3);
    const base = 1.9 + t * (lod ? 12 : 12.4);
    const cone = new THREE.ConeGeometry(r, h, sides, 1, true).translate(0, base + h / 2, 0);
    // a ragged hem that droops a little between the boughs
    const p = cone.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      if (p.getY(i) > base + 0.01) continue;
      const j = posHash(Math.round(p.getX(i) * 40), k, Math.round(p.getZ(i) * 40));
      p.setXYZ(i, p.getX(i) * (0.85 + j * 0.3), base - j * 0.45, p.getZ(i) * (0.85 + j * 0.3));
    }
    parts.push({ geo: cone, colour: C('#24392a').offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * 0.03), sway: 0.6, shade: [0.4, 1.05] });
    // the bough's shadowed underside
    if (!lod) parts.push({ geo: new THREE.CircleGeometry(r * 0.95, sides).rotateX(Math.PI / 2).translate(0, base - 0.1, 0), colour: C('#101a13'), sway: 0.6 });
  }
  return assemble(parts, new THREE.Vector3(0, 9, 0));
}

/** A leaning red pine: curved limbs off the upper trunk, each ending in a flat cloud-pad of
 *  needles, deep blue-green (9.5 m). */
function pine(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const H = 7.6, lean = 0.18;
  parts.push({ geo: trunk(H, 0.3, 0.16, lod ? 4 : 5, [lean, 0.03], 1.1), colour: BARK_PINE, sway: 0, shade: [0.7, 1] });
  // pads: [along the lean, height, sideways, radius]
  const pads: [number, number, number, number][] = lod
    ? [[2.2, H + 0.6, 0, 2.4], [0.2, H - 2.2, 0.9, 1.7], [2.8, H - 1.2, -1.2, 1.5]]
    : [[2.3, H + 0.9, 0.2, 1.6], [3.4, H - 0.2, 1.3, 1.3], [0.9, H - 0.4, -1.6, 1.4], [-0.9, H - 1.6, 1.1, 1.2],
       [3.9, H - 1.5, -0.9, 1.2], [1.4, H - 2.6, 1.9, 1.1], [-0.4, H - 3.4, -1.2, 1.0], [2.6, H - 3.0, -2.0, 0.95]];
  pads.forEach(([x, y, z, r], k) => {
    if (!lod && k > 0) {
      // a limb from the trunk, rising then bending out under its pad
      const at = Math.max(2.8, y - 1.4 - r * 0.3), tx = lean * at + (at / H) ** 2 * 1.1;
      const elbow = new THREE.Vector3((tx + x) / 2, (at + y) / 2 + 0.35, z / 2);
      parts.push({ geo: limb(new THREE.Vector3(tx, at, 0), elbow, 0.12, 0.08, 4), colour: BARK_PINE, sway: 0, shade: [0.8, 1] });
      parts.push({ geo: limb(elbow, new THREE.Vector3(x, y - r * 0.25, z), 0.08, 0.05, 4), colour: BARK_PINE, sway: 0, shade: [0.8, 1] });
    }
    const geo = blob(0, [r * 1.25, r * 0.36, r * 1.1], [x, y, z], lod ? 0.15 : 0.35);
    parts.push({ geo, colour: C('#2c4a3a').offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.04), sway: 1, shade: [0.38, 1.05] });
  });
  return assemble(parts, new THREE.Vector3(1.6, H - 0.8, 0));
}

/** A cherry tree in blossom: a dark trunk forking into spreading limbs, and many small clusters of
 *  pale pink (the per-tree colour in japanColour shades them) (7 m). */
function blossom(lod: number, rng: () => number) {
  const parts: Part[] = [];
  parts.push({ geo: trunk(2.4, 0.3, 0.2, lod ? 6 : 5, [0.05, -0.04], 0.3), colour: BARK, sway: 0, shade: [0.7, 1] });
  const n = lod ? 3 : 11;
  const clusters: [number, number, number, number][] = [];
  for (let k = 0; k < n; k++) {
    const a = (k / n) * Math.PI * 2 * 2.3 + rng() * 0.6;
    const d = lod ? 1.5 : 0.6 + rng() * 2.4;
    clusters.push([Math.cos(a) * d, 4.0 + rng() * 1.8 - d * 0.25, Math.sin(a) * d, lod ? 2.2 : 0.95 + rng() * 0.55]);
  }
  if (!lod) {
    for (let k = 0; k < 5; k++) {
      const [x, y, z] = clusters[k * 2];
      parts.push({ geo: limb(new THREE.Vector3(0.1, 2.2, -0.08), new THREE.Vector3(x * 0.8, y - 0.6, z * 0.8), 0.13, 0.06, 4), colour: BARK, sway: 0, shade: [0.8, 1] });
    }
  }
  clusters.forEach(([x, y, z, r]) => {
    const pale = C('#fbeef2').offsetHSL(0, 0, (rng() - 0.5) * 0.06);
    parts.push({ geo: blob(0, [r * 1.15, r * 0.8, r], [x, y, z], lod ? 0.2 : 0.42), colour: pale, sway: 1, shade: [0.62, 1.04] });
  });
  return assemble(parts, new THREE.Vector3(0, 4.6, 0));
}

/** One straight culm, splayed out from the clump: a thin three-sided shaft (a stand of bamboo is
 *  too thin to need more sides). */
function culm(h: number, r: number, lean: [number, number]) {
  const g = new THREE.CylinderGeometry(r * 0.7, r, h, 3, 1, true).translate(0, h / 2, 0);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + lean[0] * p.getY(i), p.getY(i), p.getZ(i) + lean[1] * p.getY(i));
  return g;
}

/** A feathery spray of leaves: two narrow drooping blades crossed (one lying flat, one standing on
 *  edge), each drawn from both sides, reaching `len` out along `yaw` from `at`. */
function spray(at: THREE.Vector3, yaw: number, len: number, width: number) {
  const dx = Math.cos(yaw), dz = Math.sin(yaw);
  const pos: number[] = [];
  for (const flat of [true, false]) {
    const pt = (along: number, side: number, drop: number) =>
      flat ? [at.x + dx * along - dz * side, at.y - drop, at.z + dz * along + dx * side] : [at.x + dx * along, at.y - drop + side, at.z + dz * along];
    const b = pt(0, 0, 0), l = pt(len * 0.5, -width / 2, len * 0.14), r = pt(len * 0.5, width / 2, len * 0.14), t = pt(len, 0, len * 0.45);
    pos.push(...b, ...l, ...t, ...b, ...t, ...r); // one face
    pos.push(...b, ...t, ...l, ...b, ...r, ...t); // the other
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** A clump of tall culms leaning out 5-9 degrees, with feathery sprays from half way up (13 m). */
export function bambooClump(lod: number, rng: () => number, culms = lod ? 8 : 26, sprays = lod ? 4 : 10) {
  const parts: Part[] = [];
  const tips: THREE.Vector3[] = [];
  for (let k = 0; k < culms; k++) {
    const a = (k / culms) * Math.PI * 2 * 3.1 + rng() * 0.9;
    const d = 0.15 + Math.sqrt(rng()) * 0.95;
    const h = 11 + rng() * 3.5, r = 0.06 + rng() * 0.04;
    const tilt = Math.tan((5 + rng() * 4) * Math.PI / 180);
    const lean: [number, number] = [Math.cos(a) * tilt, Math.sin(a) * tilt];
    parts.push({ geo: culm(h, r, lean).translate(Math.cos(a) * d, 0, Math.sin(a) * d), colour: C(k % 3 ? '#8a9a52' : '#73884a'), sway: 0.8, shade: [0.55, 1.08] });
    tips.push(new THREE.Vector3(Math.cos(a) * d + lean[0] * h, h, Math.sin(a) * d + lean[1] * h));
  }
  for (let k = 0; k < sprays; k++) {
    const tip = tips[(k * 7) % tips.length];
    const up = 0.55 + rng() * 0.4;
    const at = new THREE.Vector3(tip.x * up, tip.y * up, tip.z * up);
    const yaw = Math.atan2(tip.z, tip.x) + (rng() - 0.5) * 1.2;
    parts.push({ geo: spray(at, yaw, lod ? 3.2 : 2.4 + rng() * 1.2, lod ? 1.3 : 0.8 + rng() * 0.4), colour: C('#5f7f34').offsetHSL((rng() - 0.5) * 0.03, 0, (rng() - 0.5) * 0.05), sway: 1, shade: [0.55, 1.08] });
  }
  return parts;
}

function bamboo(lod: number, rng: () => number) {
  return assemble(bambooClump(lod, rng), new THREE.Vector3(0, 9, 0));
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
    case 'blossom': return sakuraTree(lod);
    case 'bamboo': return bamboo(lod, rng);
    case 'shrub': return shrub(lod, rng);
    default: return rock(lod);
  }
}

// one season for the whole Kagami Cup (one spring day): cherry in three pinks, from near-white to
// a deep double-flowered pink; no maple red and no young green
// (the tree carries its own pinks, sakuraTree.ts: these lighten or deepen it a little per tree)
const CHERRY = [new THREE.Color(1, 1, 1), new THREE.Color(1.06, 1.05, 1.05), new THREE.Color(0.96, 0.86, 0.9)];
const AZALEA = new THREE.Color('#d47a98'), BOX = new THREE.Color('#465f30');

/** Per-tree colour: cherry trees are pale pink (50 %), near-white (30 %) or deep pink (20 %);
 *  shrubs are clipped box (moss green) or flowering azalea; the rest vary a little. */
export function japanColour(kind: string, t: number, out: THREE.Color) {
  const j = (t * 7.3) % 1;
  if (kind === 'blossom') {
    out.copy(CHERRY[t < 0.5 ? 0 : t < 0.8 ? 1 : 2]).multiplyScalar(0.94 + j * 0.1);
  } else if (kind === 'shrub') {
    out.copy(t < 0.75 ? BOX : AZALEA).multiplyScalar(0.88 + j * 0.18);
  } else {
    out.setRGB(0.88 + t * 0.22, 0.9 + j * 0.16, 0.86 + ((t * 3.1) % 1) * 0.18);
  }
  return out;
}
