// The three giants (CITY.md 7.1, LANDMARKS 5-6; ported from lm/trees.ts):
// - the Mother Tree, an emergent kapok 100 m tall over the gorge: seven plank buttresses to r 18, a pale
//   straight bole, two tiers of near-level limbs under a flat-bottomed crown to r 38 (Sun in the Crown's
//   finish line, so its LOD1 is its far mesh);
// - the Turnstile Tree, a giant strangler fig at the creek hairpin: root strands braided round a
//   vanished host (daylight through the lattice), five stems and a dark dome to 45 m;
// - the Sentinel, the Turnstile recipe with another seed, 1.15 times across and 1.5 times up (67 m) on
//   the east rim, ahead of the Leap's glide.
// Each is built in its own frame (trunk centre at the origin, ground y 0) and placed by the Kit.

import type * as THREE from 'three';
import { MOTHER, TURNSTILE, SENTINEL } from '../places';
import { CELL, V, hash, latheGeo, limbPath, placeAt, rng, type ColFn, type Kit, type Lod, type Part } from './core';

const BARK_KAPOK = '#bdb7a8', BARK_DARK = '#8e897b', MOSS = '#55703a', LICHEN = '#a9b08f';
const LEAF_TOP = '#6c9a3a', LEAF = '#4c7a2c', LEAF_UNDER = '#2e4a22';
const FIG_DARK = '#2f5a26', FIG_TOP = '#4a7a30', FIG_UNDER = '#1f3818';

/** Kapok bark by height and facing: moss on top of limbs, lichen blotches, darker at the foot. */
const kapokBark: ColFn = (x, y, z, _nx, ny) => {
  if (ny > 0.55 && y > 20) return MOSS;
  if (y < 3) return hash(x * 0.3, z * 0.3) > 0.5 ? '#6d6a5e' : MOSS;
  return hash(Math.round(x * 0.4), Math.round(y * 0.25), Math.round(z * 0.4)) > 0.82 ? LICHEN : y < 14 ? BARK_DARK : BARK_KAPOK;
};
const leafCol = (cy: number, top: number): ColFn => (_x, y, _z, _nx, ny) => (ny < -0.35 ? LEAF_UNDER : y > cy + top * 0.35 && ny > 0.3 ? LEAF_TOP : LEAF);
/** The Mother Tree's crown: deeper greens than the plain kapok's, so its umbrella reads as a dark
 *  silhouette from the grid and against the low sun (M3). */
const MOTHER_TOP = '#557f2e', MOTHER_LEAF = '#3a6224', MOTHER_UNDER = '#1c3316';
const motherLeaf = (cy: number, top: number): ColFn => (_x, y, _z, _nx, ny) => (ny < -0.35 ? MOTHER_UNDER : y > cy + top * 0.35 && ny > 0.3 ? MOTHER_TOP : MOTHER_LEAF);
const figBark: ColFn = (x, y, z, _nx, ny) => (ny > 0.6 ? MOSS : y < 2.5 ? '#6a5f4a' : hash(Math.round(x), Math.round(y * 0.5), Math.round(z)) > 0.85 ? '#7a7a62' : '#8c826c');
const figLeaf: ColFn = (_x, _y, _z, _nx, ny) => (ny < -0.35 ? FIG_UNDER : ny > 0.5 ? FIG_TOP : FIG_DARK);

const KAPOK = { cell: CELL.kapok, tint: kapokBark };
const FIG = { cell: CELL.fig, tint: figBark };

/** The Mother Tree in its own frame. `crownLod` lets Low put the LOD1 crown on the LOD0 trunk. */
export function motherTree(k: Kit, lod: Lod, crownLod: Lod = lod, seed = 11) {
  const R = rng(seed);
  // the bole: a lathe with a gentle swell, fluted at LOD 0
  const prof: [number, number][] = [[7.4, -0.8], [6.6, 3], [6.1, 9], [5.7, 16], [5.15, 26], [4.6, 36], [4.15, 46], [3.85, 54], [3.6, 60], [3.0, 66], [2.4, 74], [1.7, 82]];
  const bole = latheGeo(prof, lod === 0 ? 18 : lod === 1 ? 10 : 6);
  if (lod === 0) {
    const p = bole.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), f = 1 + 0.045 * Math.sin(a * 5 + y * 0.05) * Math.min(1, y / 20 + 0.3);
      p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f);
    }
    bole.computeVertexNormals();
  }
  k.add('solid', bole, KAPOK);
  // buttresses: seven sinuous plank fins
  const FINS: [number, number, number, number][] = [[0.2, 18, 16, 2.2], [1.05, 14, 12, -1.8], [1.9, 16.5, 14, 2.6], [2.75, 12.5, 10, -1.5], [3.6, 17, 15, 1.9], [4.45, 13, 11, -2.4], [5.35, 15, 13, 1.4]];
  if (lod < 2) {
    for (const [az, reach, h, m] of lod === 0 ? FINS : FINS.filter((_, i) => i % 2 === 0 || i === 3)) {
      k.fin(KAPOK, az, 4.8, reach, h, m, 1.4, 0.35, lod === 0 ? 9 : 5);
      if (lod === 0 && k.preset !== 'low') {
        // a surface root snaking on from the fin's tip, half buried
        const tip = V(Math.cos(az) * reach, 0, Math.sin(az) * reach);
        const pts = [tip.clone().setY(0.1)];
        for (let s = 1; s <= 4; s++) pts.push(V(tip.x + Math.cos(az + m * 0.06 * s) * s * 3.2, 0.25 - s * 0.08, tip.z + Math.sin(az + m * 0.06 * s) * s * 3.2));
        k.tube(KAPOK, pts, [0.55, 0.5, 0.42, 0.3, 0.15], 5);
      }
    }
  }
  // limbs: two tiers of three, rising at about 38° then levelling (the umbrella's ribs)
  const tips: THREE.Vector3[] = [];
  const limbs: [number, number, number][] = [[54, 0.3, 38], [55, 2.4, 36], [57, 4.4, 39], [62, 1.35, 33], [63, 3.45, 35], [65, 5.5, 32]];
  for (const [y0, az, len] of limbs) {
    const azj = az + (R() - 0.5) * 0.25;
    const path = limbPath(V(Math.cos(azj) * 2.5, y0, Math.sin(azj) * 2.5), azj, len, 0.62, 0.04, lod === 0 ? 7 : 3, 0.04);
    if (lod < 2) k.tube(KAPOK, path, path.map((_, i) => 2.1 - (1.5 * i) / (path.length - 1)), lod === 0 ? 7 : 4);
    const end = path[path.length - 1], mid = path[Math.floor(path.length * 0.6)];
    tips.push(end);
    for (const s of [-1, 1]) {
      const sp = limbPath(mid, azj + s * (0.45 + R() * 0.3), 11 + R() * 5, 0.6, 0.25, lod === 0 ? 3 : 2);
      if (lod < 2) k.tube(KAPOK, sp, sp.map((_, i) => 0.8 - (0.55 * i) / (sp.length - 1)), lod === 0 ? 5 : 3);
      tips.push(sp[sp.length - 1]);
    }
  }
  // the leader: up through the middle to hold the dome's top
  if (lod < 2) k.tube(KAPOK, [V(0, 60, 0), V(0.6, 72, 0.4), V(0.2, 82, -0.3)], [2.6, 1.8, 1.0], lod === 0 ? 7 : 4);
  for (const a of [0.9, 3.0, 5.1]) {
    const lp = limbPath(V(0.2, 80, -0.3), a, 13, 0.55, 0.3, lod === 0 ? 3 : 2);
    if (lod < 2) k.tube(KAPOK, lp, [1.0, 0.7, 0.45, 0.3].slice(0, lp.length), lod === 0 ? 5 : 3);
    tips.push(lp[lp.length - 1]);
  }
  // the crown: flat-bottomed cumulus pads at the tips; fewer, bigger pads further off. Pads are
  // pulled in so the crown's edge stays inside r 44 (CITY.md 7.1).
  const crownMin = 64, crownTop = 100, reach = MOTHER.crown.maxR - 1;
  // the far crowns (LOD 1 and 2) are rigid and little back-lit by the sun behind them (materials.ts)
  const leaf = (cy: number, ry: number) => ({ mat: 'leaf' as const, cell: CELL.leafFill, tint: motherLeaf(cy, ry), sway: crownLod === 0 ? 0.25 : -0.3 });
  if (crownLod === 2) {
    k.blob(leaf(84, 13), 2, [38, 13, 37], [0, 84, 0], 0.22, 0.3);
  } else {
    const pads = crownLod === 0 ? tips : tips.filter((_, i) => i % 2 === 0);
    for (const t of pads) {
      const d = Math.hypot(t.x, t.z);
      let rx = (crownLod === 0 ? 10.5 : 14) + R() * 3;
      // the far crown's pads are a third deeper, for a bolder silhouette at a kilometre
      const ry = (3.6 + (1 - d / 40) * 2.4 + R() * 0.8) * (crownLod === 0 ? 1 : 1.35);
      const sz = 0.85 + R() * 0.3;
      // the pad's outer edge, lumps included (1.17 x), inside the reach
      const lumpy = 1.17 * Math.max(1, sz);
      let cx = t.x, cz = t.z;
      if (d + rx * lumpy > reach && d > 0) {
        const dd = Math.max(0, reach - rx * lumpy);
        cx = (t.x / d) * Math.min(d, dd); cz = (t.z / d) * Math.min(d, dd);
        if (Math.hypot(cx, cz) + rx * lumpy > reach) rx = (reach - Math.hypot(cx, cz)) / lumpy;
      }
      const cy = Math.max(crownMin + ry * 0.4, t.y + 2.2);
      const y = Math.min(cy, crownTop - ry);
      k.blob(leaf(cy, ry), crownLod === 0 ? 2 : 1, [rx, ry, rx * sz], [cx, y, cz], 0.34, 0.4);
      if (crownLod === 0) k.cards({ tint: MOTHER_LEAF, cell: CELL.leafKapok, sway: 0.5 }, [cx, y, cz], [rx, ry, rx], 7, 7.5, R);
    }
    // inner fill so the dome has no holes from below
    k.blob(leaf(82, 7), crownLod === 0 ? 2 : 1, [26, 7, 26], [0, 82, 0], 0.25, 0.5);
    k.blob(leaf(92, 6), crownLod === 0 ? 2 : 1, [15, 6, 15], [1, 92, -1], 0.25, 0.5);
  }
  if (lod === 0 && k.preset !== 'low') {
    // lianas: hanging from limb elbows, some to the ground, some looping between limbs
    const L: ColFn = (_x, y) => (y < 20 ? '#4a3f2c' : '#3f4f2a');
    const liana = { tint: L, cell: CELL.log };
    for (let i = 0; i < 6; i++) {
      const [y0, az, len] = limbs[i];
      const a = V(Math.cos(az) * len * 0.55, y0 + 8, Math.sin(az) * len * 0.55);
      const b = V(a.x * 1.15 + (R() - 0.5) * 6, i % 2 ? 2 : 18 + R() * 20, a.z * 1.15 + (R() - 0.5) * 6);
      const path = k.sag(a, b, 3, 10);
      k.tube(liana, path, path.map(() => 0.22), 3);
    }
    for (let i = 0; i < 3; i++) {
      const [y0, az, len] = limbs[i], [y1, az1, len1] = limbs[(i + 1) % 6];
      const a = V(Math.cos(az) * len * 0.7, y0 + 10, Math.sin(az) * len * 0.7), b = V(Math.cos(az1) * len1 * 0.7, y1 + 10, Math.sin(az1) * len1 * 0.7);
      k.tube(liana, k.sag(a, b, 9, 10), new Array(11).fill(0.18), 3);
    }
    // epiphytes: bromeliad rosettes on the limbs' tops
    for (let i = 0; i < 16; i++) {
      const [y0, az, len] = limbs[i % 6];
      const t = 0.25 + R() * 0.6, at = V(Math.cos(az) * len * t, y0 + len * t * 0.42 + 1.6, Math.sin(az) * len * t);
      k.cards({ tint: i % 3 ? '#8a6a2a' : '#b23a2a', cell: CELL.leafBromeliad }, [at.x, at.y, at.z], [0.6, 0.4, 0.6], 3, 1.8, R);
    }
  }
}

/** The Turnstile Tree (and the Sentinel) in its own frame. */
/** `pull` draws the crown's pads in toward the trunk (the Sentinel keeps its crown inside r 30). */
export function turnstileTree(k: Kit, lod: Lod, seed = 23, pull = 1) {
  const R = rng(seed);
  const strands = lod === 0 ? 13 : lod === 1 ? 7 : 0;
  const stems: THREE.Vector3[] = [];
  for (let s = 0; s < 5; s++) { const a = (s / 5) * Math.PI * 2 + 0.3; stems.push(V(Math.cos(a) * 3.2, 30, Math.sin(a) * 3.2)); }
  for (let i = 0; i < strands; i++) {
    const a0 = (i / strands) * Math.PI * 2 + (R() - 0.5) * 0.2;
    const twist = (R() - 0.5) * 1.1;
    const steps = lod === 0 ? 14 : 6;
    const pts: THREE.Vector3[] = [];
    const tgt = stems[i % 5];
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, y = t * 30;
      const flare = 1 + 0.65 * Math.pow(1 - Math.min(1, y / 8), 2.2); // the root flare, to r about 12
      const a = a0 + twist * t + 0.12 * Math.sin(t * 9 + i);
      const r = 7 * flare * (1 - 0.45 * t * t);
      const p = V(Math.cos(a) * r, j === 0 ? -1.6 : y - 0.4, Math.sin(a) * r);
      const w = Math.max(0, (t - 0.7) / 0.3); // the top third converges on its stem
      pts.push(p.lerp(tgt, w * w));
    }
    k.tube(FIG, pts, pts.map((_, j) => (j === 0 ? 1.5 : j === 1 ? 1.3 : 1.0 - 0.25 * (j / steps)) * (0.75 + 0.5 * hash(i))), lod === 0 ? 6 : 4);
  }
  if (lod === 0) {
    // the lattice: short cross-links fused between neighbouring strands
    for (let c = 0; c < 14; c++) {
      const a = R() * Math.PI * 2, y = 4 + R() * 20, r = 7 * (1 - 0.45 * (y / 30) ** 2);
      const a2 = a + 0.42 + R() * 0.2;
      k.tube(FIG, [V(Math.cos(a) * r, y, Math.sin(a) * r), V(Math.cos((a + a2) / 2) * r * 1.03, y + 1.2, Math.sin((a + a2) / 2) * r * 1.03), V(Math.cos(a2) * r, y + 2.2, Math.sin(a2) * r)], [0.55, 0.6, 0.55], 5);
    }
    // hanging aerial roots, thin, from the stems and the crown's limbs
    for (let i = 0; i < 10; i++) {
      const a = R() * Math.PI * 2, r = 8 + R() * 9;
      const top = V(Math.cos(a) * r, 31 + R() * 4, Math.sin(a) * r);
      k.tube({ tint: '#7a6a52', cell: CELL.fig }, [top, top.clone().add(V(0.3, -(10 + R() * 14), 0.2))], [0.12, 0.08], 3);
    }
  }
  // the stems open into limbs and a dark, glossy dome (fig leaves), r 20, y 30-45
  const tips: THREE.Vector3[] = [];
  for (const s of stems) {
    const az = Math.atan2(s.z, s.x);
    const p = limbPath(s, az, 14, 0.75, 0.25, lod === 0 ? 4 : 2);
    if (lod < 2) k.tube(FIG, p, p.map((_, j) => 1.4 - j * 0.25), lod === 0 ? 6 : 4);
    tips.push(p[p.length - 1]);
  }
  const dome = { mat: 'leaf' as const, cell: CELL.leafFill, tint: figLeaf, sway: 0.25 };
  if (lod === 2) k.blob({ ...dome, tint: leafCol(37, 9) }, 2, [20, 9, 20], [0, 37, 0], 0.25, 0.45);
  else {
    for (const t of tips) {
      const c: [number, number, number] = [t.x * 1.05 * pull, t.y + 3, t.z * 1.05 * pull];
      k.blob(dome, lod === 0 ? 2 : 1, [9, 6.5, 9], c, 0.3, 0.5);
      if (lod === 0) k.cards({ tint: FIG_DARK, cell: CELL.leafFig, sway: 0.5 }, c, [9, 6.5, 9], 6, 5, R);
    }
    k.blob(dome, lod === 0 ? 2 : 1, [11, 7, 11], [0, 39, 0], 0.25, 0.5);
  }
}

/** The Sentinel's seed and scale (the Turnstile recipe, 1.15 across and 1.5 up). */
export const SENTINEL_SEED = 61, SENTINEL_ACROSS = 1.15, SENTINEL_UP = 1.5, SENTINEL_PULL = 0.86;

export function giants(): Part[] {
  return [
    {
      id: 'mother-tree', district: 'plateau', cls: 'hero', keepLod1: true,
      build(lod, k) {
        k.at(placeAt(MOTHER.x, MOTHER.y, MOTHER.z, MOTHER.yaw));
        // Low: the LOD1 crown on the LOD0 trunk (LANDMARKS 3.2)
        motherTree(k, lod, k.preset === 'low' && lod === 0 ? 1 : lod);
        k.at(null);
      },
      bands: [
        { x: MOTHER.x, z: MOTHER.z, r: 8, y0: MOTHER.y, y1: MOTHER.y + 60 },
        { x: MOTHER.x, z: MOTHER.z, r: MOTHER.crown.r, y0: MOTHER.crown.y0, y1: MOTHER.crown.y1 },
      ],
    },
    {
      id: 'turnstile-tree', district: 'creek', cls: 'hero',
      build(lod, k) {
        k.at(placeAt(TURNSTILE.x, TURNSTILE.y, TURNSTILE.z, 0));
        turnstileTree(k, lod);
        k.at(null);
      },
      bands: [{ x: TURNSTILE.x, z: TURNSTILE.z, r: 10, y0: TURNSTILE.y, y1: TURNSTILE.y + TURNSTILE.height }],
    },
    {
      id: 'sentinel', district: 'plateau', cls: 'hero', keepLod1: true,
      build(lod, k) {
        k.at(placeAt(SENTINEL.x, SENTINEL.y, SENTINEL.z, SENTINEL.yaw, SENTINEL_ACROSS, SENTINEL_UP));
        turnstileTree(k, lod, SENTINEL_SEED, SENTINEL_PULL);
        k.at(null);
      },
      bands: [{ x: SENTINEL.x, z: SENTINEL.z, r: 12, y0: SENTINEL.y, y1: SENTINEL.y + SENTINEL.height }],
    },
  ];
}
