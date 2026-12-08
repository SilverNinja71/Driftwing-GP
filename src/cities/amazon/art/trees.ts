// Sumaúma Falls' six scenery kinds (CITY.md section 10, ATMOSPHERE.md 3.2): emergent kapoks with
// pale buttressed trunks and umbrella crowns, canopy trees, açaí clumps, a heliconia understory,
// strangler figs on dead hosts, and mossy laterite rocks. Each is three.js primitives merged into one
// non-indexed geometry per LOD, with vertex colours and an aSway weight, the way scenery.ts draws
// every city's trees. A LOD1 keeps its LOD0's crown outline (the same blob centres and radii, fewer
// faces), so the per-kind switch (E5) reads as a change in faceting, not in shape.

import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { mulberry32 } from '../../../core/rng';
import { posHash } from '../../../world/treeShapes';

type V3 = [number, number, number];
interface Part { geo: THREE.BufferGeometry; colour: THREE.Color; sway: number; shade?: [number, number]; leaf?: boolean }

const C = (hex: string) => new THREE.Color(hex);

/** A lumpy blob: icosahedron (detail 0 or 1), dodecahedron (-1) or octahedron (-2). */
function blob(detail: number, r: V3, at: V3, lump: number) {
  const g = detail === -1 ? new THREE.DodecahedronGeometry(1, 0) : detail === -2 ? new THREE.OctahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, detail);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 1 + (posHash(x, y, z) - 0.5) * lump;
    p.setXYZ(i, x * k * r[0] + at[0], y * k * r[1] + at[1], z * k * r[2] + at[2]);
  }
  return g;
}

/** An open tapered cylinder from y 0 to h, leaning and bending. */
function trunk(h: number, r0: number, r1: number, sides: number, segs: number, lean: [number, number] = [0, 0], bend = 0) {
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

/** A limb: an open cylinder from a to b. */
function limb(a: THREE.Vector3, b: THREE.Vector3, r0: number, r1: number, sides: number) {
  const d = b.clone().sub(a);
  const g = new THREE.CylinderGeometry(r1, r0, d.length(), sides, 1, true);
  g.translate(0, d.length() / 2, 0);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()));
  g.translate(a.x, a.y, a.z);
  return g;
}

/** Quads as triangles, both faces (the scenery material is single-sided). */
function twoSided(quads: THREE.Vector3[][]) {
  const pos: number[] = [];
  for (const [a, b, c, d] of quads) {
    pos.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
    pos.push(a.x, a.y, a.z, c.x, c.y, c.z, b.x, b.y, b.z, a.x, a.y, a.z, d.x, d.y, d.z, c.x, c.y, c.z);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return g;
}

/** A strip along points with a width at each; `fold` > 0 raises the centre line into a V. */
function ribbon(pts: THREE.Vector3[], widths: number[], side: THREE.Vector3, fold = 0) {
  const quads: THREE.Vector3[][] = [];
  const up = new THREE.Vector3();
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i], p1 = pts[i + 1];
    up.copy(p1).sub(p0).normalize().cross(side).normalize();
    const e0 = side.clone().multiplyScalar(widths[i] / 2), e1 = side.clone().multiplyScalar(widths[i + 1] / 2);
    if (fold > 0) {
      const c0 = p0.clone().addScaledVector(up, fold * widths[i]), c1 = p1.clone().addScaledVector(up, fold * widths[i + 1]);
      quads.push([p0.clone().sub(e0), p1.clone().sub(e1), c1, c0], [c0, c1, p1.clone().add(e1), p0.clone().add(e0)]);
    } else quads.push([p0.clone().sub(e0), p1.clone().sub(e1), p1.clone().add(e1), p0.clone().add(e0)]);
  }
  return twoSided(quads);
}

/** An arching frond from `base` heading `yaw`, rising then drooping. */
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

/** A liana hanging from `top`, `len` long. */
function vine(top: THREE.Vector3, len: number, w: number, segs: number, yaw: number) {
  const pts: THREE.Vector3[] = [], ws: number[] = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    pts.push(top.clone().add(new THREE.Vector3(Math.sin(t * 5 + yaw) * 0.25, -len * t, Math.cos(t * 4 + yaw) * 0.25)));
    ws.push(w * (1 - t * 0.6));
  }
  return ribbon(pts, ws, new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw)));
}

/** A buttress fin from the trunk (radius r0) out to `reach` along the ground, its top edge concave. */
function fin(yaw: number, r0: number, h: number, reach: number, segs: number) {
  const d = new THREE.Vector3(Math.cos(yaw), 0, Math.sin(yaw));
  const quads: THREE.Vector3[][] = [];
  let pt: THREE.Vector3 | null = null, pb: THREE.Vector3 | null = null;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const r = r0 * 0.8 + (reach - r0 * 0.8) * t;
    const top = d.clone().multiplyScalar(r).setY(h * Math.pow(1 - t, 2.2) + 0.15);
    const bot = d.clone().multiplyScalar(r).setY(-0.3);
    if (pt && pb) quads.push([pb, bot, top, pt]);
    pt = top; pb = bot;
  }
  return twoSided(quads);
}

/** Merge parts into one geometry with vertex colours (a shade ramp up each part, jittered), a sway
 *  weight, and soft normals on the foliage (pointing away from the crown's centre). */
function assemble(parts: Part[], crownCentre: THREE.Vector3 | null) {
  const geos: THREE.BufferGeometry[] = [];
  const v = new THREE.Vector3(), nv = new THREE.Vector3();
  for (const part of parts) {
    const g = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    if (g !== part.geo) part.geo.dispose();
    if (g.getAttribute('uv')) g.deleteAttribute('uv');
    if (g.getAttribute('normal')) g.deleteAttribute('normal');
    g.computeVertexNormals();
    const p = g.getAttribute('position') as THREE.BufferAttribute;
    const n = g.getAttribute('normal') as THREE.BufferAttribute;
    const col = new Float32Array(p.count * 3), sway = new Float32Array(p.count);
    let minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < p.count; i++) { minY = Math.min(minY, p.getY(i)); maxY = Math.max(maxY, p.getY(i)); }
    const [lo, hi] = part.shade ?? [1, 1];
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i);
      const t = maxY > minY ? (y - minY) / (maxY - minY) : 1;
      const k = (lo + (hi - lo) * t) * (0.9 + posHash(p.getX(i), y, p.getZ(i)) * 0.2);
      col[i * 3] = part.colour.r * k; col[i * 3 + 1] = part.colour.g * k; col[i * 3 + 2] = part.colour.b * k;
      sway[i] = part.sway;
      if ((part.sway > 0 || part.leaf) && crownCentre) {
        v.set(p.getX(i), y, p.getZ(i)).sub(crownCentre);
        v.y *= 1.6;
        v.normalize().multiplyScalar(0.8).add(nv.set(n.getX(i), n.getY(i), n.getZ(i)).multiplyScalar(0.2)).normalize();
        n.setXYZ(i, v.x, v.y, v.z);
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aSway', new THREE.BufferAttribute(sway, 1));
    geos.push(g);
  }
  const merged = mergeGeometries(geos)!;
  geos.forEach((g) => g.dispose());
  merged.computeBoundingSphere();
  merged.computeBoundingBox();
  return merged;
}

/** The palette (sRGB), ATMOSPHERE.md 3.2. */
const PAL = {
  kapokBark: '#a39c8c', kapokFin: '#7d7668', canopyBark: '#6e6455', palmStem: '#8a7f6a', deadWood: '#8c877c', figRoot: '#7a6f5c',
  crownA: '#2f5226', crownB: '#3d6a2c', crownC: '#4f7a34', crownSun: '#6a8f3a', figCrown: '#24421f',
  palmFrond: '#4a6e2c', palmShaft: '#6f8a3c', acai: '#3a1f3c',
  liana: '#4b5a2e', bromeliad: '#a8432a', bromeliadG: '#6d8a30',
  heliconiaLeaf: '#3f6e2a', bract: '#d8361f', bractTip: '#f2b705', elephantEar: '#356a26', fern: '#55822e', litter: '#2c4320',
  laterite: '#8e4a2b', moss: '#4a5e2a',
};
const K = (k: keyof typeof PAL) => C(PAL[k]);

/** Sway weights. The engine's law grows with height squared, so the tall crowns are capped (CITY.md
 *  E12's fallback: kapok crown at most 0.35, canopy crown at most 0.6). */
const SWAY = { kapokCrown: 0.3, kapokVine: 0.45, canopyCrown: 0.5, canopyVine: 0.7, palm: 0.9, understory: 1.0, figCrown: 0.4, figVine: 0.7 };

/** The emergent kapok (sumaúma): a 38 m pale trunk on five buttress fins, limbs to a flat umbrella
 *  crown of seven lumps, bromeliads and lianas. 49 m tall at scale 1. */
function kapok(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const H = 38;
  parts.push({ geo: trunk(H, 1.45, 0.8, lod ? 6 : 8, lod ? 1 : 3, [0.004, -0.003]), colour: K('kapokBark'), sway: 0, shade: [0.62, 1.05] });
  const fins = lod ? 3 : 5;
  for (let k = 0; k < fins; k++) parts.push({ geo: fin((k / fins) * Math.PI * 2 + 0.4, 1.45, lod ? 6 : 7.5, 6, lod ? 1 : 3), colour: K('kapokFin'), sway: 0, shade: [0.7, 1] });
  const top = new THREE.Vector3(0.15, H - 2, -0.1);
  const ends: THREE.Vector3[] = [];
  for (let k = 0; k < 5; k++) {
    const a = (k / 5) * Math.PI * 2 + rng() * 0.5;
    const r = 7 + rng() * 3;
    ends.push(new THREE.Vector3(Math.cos(a) * r, H + 4 + rng() * 2, Math.sin(a) * r));
  }
  if (!lod) for (const e of ends) parts.push({ geo: limb(top, e, 0.5, 0.22, 5), colour: K('kapokBark'), sway: 0, shade: [0.8, 1] });
  // the umbrella crown: a lump over each limb end, a centre and one more; the same at both LODs
  const crown: [number, number, number, number][] = [[0, H + 9, 0, 5.2], ...ends.map((e) => [e.x * 0.95, e.y + 2.6, e.z * 0.95, 4.6 + rng() * 1.2] as [number, number, number, number]), [3, H + 8, -5, 4.2]];
  for (const [i, [x, y, z, r]] of crown.entries()) {
    const tone = [K('crownA'), K('crownB'), K('crownC')][Math.floor(rng() * 3)];
    parts.push({ geo: blob(lod ? 0 : i < 3 ? 1 : -1, [r * 1.1, r * 0.48, r * 1.1], [x, y, z], lod ? 0.24 : 0.34), colour: tone, sway: SWAY.kapokCrown, shade: [0.42, 1.08] });
  }
  if (!lod) {
    for (let k = 0; k < 4; k++) {
      const at = top.clone().lerp(ends[k], 0.45 + rng() * 0.3);
      parts.push({ geo: blob(-2, [0.9, 0.6, 0.9], [at.x, at.y + 0.5, at.z], 0.4), colour: k % 3 === 0 ? K('bromeliad') : K('bromeliadG'), sway: 0, shade: [0.6, 1.1] });
    }
    for (let k = 0; k < 3; k++) {
      const e = ends[k];
      parts.push({ geo: vine(e.clone().multiplyScalar(0.9).setY(e.y - 0.5), 10 + rng() * 6, 0.18, 3, rng() * 6), colour: K('liana'), sway: SWAY.kapokVine, shade: [0.7, 1] });
    }
  }
  return assemble(parts, new THREE.Vector3(0, H + 6, 0));
}

/** A canopy tree: a 20 m trunk, small fins and three limbs to a crown of four lumps (29 m). */
function canopy(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const H = 20;
  parts.push({ geo: trunk(H, 0.7, 0.4, lod ? 3 : 6, lod ? 1 : 2, [0.01, 0.006], 0.6), colour: K('canopyBark'), sway: 0, shade: [0.6, 1.05] });
  if (!lod) for (let k = 0; k < 3; k++) parts.push({ geo: fin((k / 3) * Math.PI * 2 + 0.9, 0.7, 2.2, 2.2, 1), colour: K('canopyBark'), sway: 0, shade: [0.7, 1] });
  const ends: THREE.Vector3[] = [];
  for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2 + rng(); ends.push(new THREE.Vector3(Math.cos(a) * 3.6, H + 3.5, Math.sin(a) * 3.6)); }
  if (!lod) for (const e of ends) parts.push({ geo: limb(new THREE.Vector3(0.2, H - 3, 0.1), e, 0.28, 0.14, 4), colour: K('canopyBark'), sway: 0 });
  const crown: [number, number, number, number][] = [[0, H + 5.2, 0, 4.2], ...ends.map((e) => [e.x * 1.12, e.y + 0.4, e.z * 1.12, 3.7 + rng() * 0.8] as [number, number, number, number]), [-2.4, H * 0.62, -2.6, 3.2]]; // the last: a lower lump on a side limb, the sub-canopy
  crown.forEach(([x, y, z, r], i) => {
    const tone = [K('crownA'), K('crownB'), K('crownC'), K('crownSun')][Math.floor(rng() * 4)];
    parts.push({ geo: blob(lod ? (i >= 3 ? -2 : 0) : i === 0 ? 1 : -1, [r * 1.08, r * 0.85, r * 1.08], [x, y, z], lod ? 0.24 : 0.34), colour: tone, sway: SWAY.canopyCrown, shade: [0.45, 1.08] });
  });
  if (!lod) for (let k = 0; k < 3; k++) parts.push({ geo: vine(ends[k].clone().setY(H + 2.5), 6 + rng() * 4, 0.16, 2, rng() * 6), colour: K('liana'), sway: SWAY.canopyVine, shade: [0.7, 1] });
  return assemble(parts, new THREE.Vector3(0, H + 5, 0));
}

/** An açaí clump: three slender stems of 15, 12.5 and 10 m, each with arching V-folded fronds. */
function palm(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const stems: [number, number, number, number][] = [[0, 0, 15, 0.05], [1.0, 0.5, 12.5, -0.06], [-0.8, 0.7, 10, 0.08]];
  for (const [sx, sz, h, lean] of stems) {
    const l: [number, number] = [lean + sx * 0.01, sz * 0.012];
    parts.push({ geo: trunk(h, 0.13, 0.1, lod ? 3 : 4, lod ? 1 : 2, l, 0.4).translate(sx, 0, sz), colour: K('palmStem'), sway: 0, shade: [0.7, 1.05] });
    const topX = sx + l[0] * h + 0.4, topZ = sz + l[1] * h;
    if (!lod) parts.push({ geo: trunk(1.4, 0.14, 0.11, 4, 1).translate(topX, h - 0.2, topZ), colour: K('palmShaft'), sway: 0 });
    const n = lod ? 5 : 6;
    for (let k = 0; k < 6; k++) {
      const yaw = (k / n) * Math.PI * 2 + rng() * 0.6, len = 3.6 + rng() * 0.8;
      if (k >= n) continue;
      parts.push({ geo: frond(new THREE.Vector3(topX, h + 1.1, topZ), yaw, len, 0.9, lod ? 1 : 2, 0.95, lod ? 0 : 0.22), colour: K('palmFrond'), sway: SWAY.palm, shade: [0.55, 1.1], leaf: true });
    }
    if (!lod && h > 11) parts.push({ geo: blob(-2, [0.35, 0.5, 0.35], [topX + 0.3, h + 0.4, topZ], 0.3), colour: K('acai'), sway: 0 });
  }
  return assemble(parts, new THREE.Vector3(0, 12, 0));
}

/** The verge: heliconia paddles with red and yellow bracts, elephant ears and ferns (2.6 m). Thinned
 *  for the budget (CITY.md section 10, step 3): flat paddles and four ferns, about 110 triangles. */
function understory(lod: number, rng: () => number) {
  const parts: Part[] = [];
  if (lod) {
    parts.push({ geo: blob(0, [1.4, 1.0, 1.4], [0, 0.9, 0], 0.3), colour: K('heliconiaLeaf'), sway: SWAY.understory, shade: [0.45, 1.05] });
    parts.push({ geo: blob(0, [0.9, 0.8, 0.9], [0.9, 1.5, -0.4], 0.3), colour: K('elephantEar'), sway: SWAY.understory, shade: [0.5, 1.05] });
    return assemble(parts, new THREE.Vector3(0, 0.8, 0));
  }
  parts.push({ geo: blob(-2, [0.9, 0.5, 0.9], [0, 0.3, 0], 0.35), colour: K('litter'), sway: 0.3, shade: [0.45, 1] });
  for (let k = 0; k < 4; k++) {
    const yaw = (k / 4) * Math.PI * 2 + rng() * 0.5;
    const b = new THREE.Vector3(Math.cos(yaw) * 0.25, 0.9 + rng() * 0.5, Math.sin(yaw) * 0.25);
    parts.push({ geo: frond(b, yaw, 1.6, 0.42, 2, 0.25, 0), colour: K('heliconiaLeaf'), sway: SWAY.understory, shade: [0.55, 1.1], leaf: true });
  }
  for (let k = 0; k < 2; k++) parts.push({ geo: blob(-2, [0.13, 0.45, 0.13], [0.3 - k * 0.6, 1.9 + k * 0.3, 0.2 * k], 0.25), colour: k ? K('bractTip') : K('bract'), sway: SWAY.understory });
  for (let k = 0; k < 3; k++) {
    const yaw = rng() * Math.PI * 2;
    parts.push({ geo: frond(new THREE.Vector3(0.8, 1.5 + rng() * 0.4, -0.5), yaw, 1.3, 1.1, 2, 0.5, 0), colour: K('elephantEar'), sway: SWAY.understory, shade: [0.6, 1.1], leaf: true });
  }
  for (let k = 0; k < 4; k++) {
    const yaw = (k / 4) * Math.PI * 2 + 0.3;
    parts.push({ geo: frond(new THREE.Vector3(-0.6, 0.25, 0.5), yaw, 1.3, 0.38, 2, 0.75, 0), colour: K('fern'), sway: SWAY.understory, shade: [0.6, 1.1], leaf: true });
  }
  return assemble(parts, new THREE.Vector3(0, 1.0, 0));
}

/** A strangler fig: a pale dead host wrapped in twisting roots, a dark glossy crown, aerial roots
 *  (20 m). */
function strangler(lod: number, rng: () => number) {
  const parts: Part[] = [];
  const H = 14;
  parts.push({ geo: trunk(H, 0.7, 0.45, lod ? 4 : 6, lod ? 1 : 2, [0.012, 0], 0.3), colour: K('deadWood'), sway: 0, shade: [0.6, 1.05] });
  const strands = lod ? 1 : 4;
  for (let k = 0; k < strands; k++) {
    const a0 = (k / 4) * Math.PI * 2;
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, a = a0 + t * 2.4, r = 0.78 - t * 0.25; pts.push(new THREE.Vector3(Math.cos(a) * r + t * 0.17, t * H + 0.2 - (i === 0 ? 0.6 : 0), Math.sin(a) * r)); }
    parts.push({ geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), lod ? 3 : 6, 0.16, 3, false), colour: K('figRoot'), sway: 0, shade: [0.65, 1.05] });
  }
  const crown: [number, number, number, number][] = [[0.4, H + 3.6, 0, 3.4], [2.6, H + 2.4, 1.2, 2.6], [-1.8, H + 2.6, -1.3, 2.7]];
  crown.forEach(([x, y, z, r], i) => parts.push({ geo: blob(lod ? 0 : i === 0 ? 1 : -1, [r * 1.1, r * 0.7, r * 1.1], [x, y, z], lod ? 0.3 : 0.36), colour: K('figCrown'), sway: SWAY.figCrown, shade: [0.4, 1.1] }));
  if (!lod) for (let k = 0; k < 3; k++) parts.push({ geo: vine(new THREE.Vector3(Math.cos(k * 1.7) * 2.6, H + 1.6, Math.sin(k * 1.7) * 2.6), 7 + rng() * 5, 0.12, 2, k), colour: K('figRoot'), sway: SWAY.figVine, shade: [0.7, 1] });
  return assemble(parts, new THREE.Vector3(0.4, H + 3, 0));
}

/** A laterite boulder with moss on its top (1 m). */
function rock(lod: number) {
  const g = new THREE.IcosahedronGeometry(1, lod ? 0 : 1);
  const p = g.getAttribute('position') as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const k = 0.78 + posHash(x, y, z) * 0.42;
    p.setXYZ(i, x * k * 1.3, Math.max(-0.4, y * k * 0.7) + 0.3, z * k);
  }
  const geo = assemble([{ geo: g, colour: K('laterite'), sway: 0, shade: [0.6, 1.05] }], null);
  const pos = geo.getAttribute('position') as THREE.BufferAttribute, col = geo.getAttribute('color') as THREE.BufferAttribute;
  const moss = K('moss');
  for (let i = 0; i < pos.count; i++) {
    const m = THREE.MathUtils.smoothstep(pos.getY(i), 0.5, 0.85);
    col.setXYZ(i, THREE.MathUtils.lerp(col.getX(i), moss.r, m), THREE.MathUtils.lerp(col.getY(i), moss.g, m), THREE.MathUtils.lerp(col.getZ(i), moss.b, m));
  }
  return geo;
}

/** One kind's shape at scale 1, at a level of detail (0 is the nearest). Both LODs draw the same
 *  random numbers, so their crowns share centres and radii. */
export function amazonTree(kind: string, lod: number): THREE.BufferGeometry {
  const rng = mulberry32(kind.length * 97 + 5);
  switch (kind) {
    case 'kapok': return kapok(lod, rng);
    case 'canopy': return canopy(lod, rng);
    case 'palm': return palm(lod, rng);
    case 'shrub': return understory(lod, rng);
    case 'strangler': return strangler(lod, rng);
    default: return rock(lod);
  }
}

const SUNLIT = new THREE.Color(1.06, 1.08, 0.9), DEEP = new THREE.Color(0.84, 0.92, 0.96);

/** Per-tree colour from the layout's 0..1 tint: canopy trees take one of three crown tints (plain,
 *  sunlit yellow-green, deep blue-green), flowering kapoks never; the rest vary a little (±8 %). */
export function amazonColour(kind: string, t: number, out: THREE.Color) {
  const j = (t * 7.3) % 1;
  const k = 0.92 + j * 0.16;
  if (kind === 'canopy') {
    if (t < 0.4) out.setRGB(k, k, k);
    else if (t < 0.72) out.copy(SUNLIT).multiplyScalar(0.94 + j * 0.1);
    else out.copy(DEEP).multiplyScalar(0.9 + j * 0.1);
  } else if (kind === 'rock') {
    out.setRGB(0.9 + j * 0.2, 0.9 + j * 0.18, 0.9 + j * 0.16);
  } else {
    out.setRGB(k + (t - 0.5) * 0.04, k, k - (t - 0.5) * 0.04);
  }
  return out;
}
