// The three hero trees: the Mother Tree (an emergent kapok), the Turnstile Tree (a giant strangler fig
// cage round a vanished host) and the Sun Terrace's fig. Local frame: trunk centre at the origin, ground y 0.
import * as THREE from 'three';
import { Kit, blob, tube, limbPath, fin, cards, sag, lathe, rng, hash, V, type Col } from './geo';

const BARK_KAPOK = '#bdb7a8', BARK_DARK = '#8e897b', MOSS = '#55703a', LICHEN = '#a9b08f';
const LEAF_TOP = '#6c9a3a', LEAF = '#4c7a2c', LEAF_UNDER = '#2e4a22';
/** bark coloured by height and facing: moss on top of limbs, lichen blotches, darker at the foot */
const kapokBark: Col = (x, y, z, nx, ny) => {
  if (ny > 0.55 && y > 20) return MOSS;
  if (y < 3) return hash(x * 0.3, z * 0.3) > 0.5 ? '#6d6a5e' : MOSS;
  return hash(Math.round(x * 0.4), Math.round(y * 0.25), Math.round(z * 0.4)) > 0.82 ? LICHEN : y < 14 ? BARK_DARK : BARK_KAPOK;
};
const leafCol = (cy: number, top: number): Col => (x, y, z, nx, ny) => (ny < -0.35 ? LEAF_UNDER : y > cy + top * 0.35 && ny > 0.3 ? LEAF_TOP : LEAF);

export interface TreeOpts { lod: 0 | 1 | 2; seed?: number }

/**
 * The Mother Tree: an emergent kapok, 100 m. Seven plank buttresses to r 18 (up to 16 m tall), a pale
 * straight bole r 6 → 3.6 at the fork (y 58), two tiers of near-horizontal limbs (the umbrella), a flat-
 * bottomed crown r 38 from y 56 to 100, lianas, epiphytes.
 */
export function motherTree({ lod, seed = 11 }: TreeOpts) {
  const k = new Kit('mother-tree');
  const R = rng(seed);
  // the bole: a lathe with a gentle swell, fluted at LOD 0
  const prof: [number, number][] = [[7.4, -0.8], [6.6, 3], [6.1, 9], [5.7, 16], [5.15, 26], [4.6, 36], [4.15, 46], [3.85, 54], [3.6, 60], [3.0, 66], [2.4, 74], [1.7, 82]];
  const bole = lathe(prof, lod === 0 ? 18 : lod === 1 ? 10 : 6);
  if (lod === 0) {
    const p = bole.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), f = 1 + 0.045 * Math.sin(a * 5 + y * 0.05) * Math.min(1, y / 20 + 0.3);
      p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f);
    }
    bole.computeVertexNormals();
  }
  k.add(bole, kapokBark);
  // buttresses: seven sinuous plank fins
  const FINS: [number, number, number, number][] = [[0.2, 18, 16, 2.2], [1.05, 14, 12, -1.8], [1.9, 16.5, 14, 2.6], [2.75, 12.5, 10, -1.5], [3.6, 17, 15, 1.9], [4.45, 13, 11, -2.4], [5.35, 15, 13, 1.4]];
  if (lod < 2) {
    for (const [az, reach, h, m] of lod === 0 ? FINS : FINS.filter((_, i) => i % 2 === 0 || i === 3)) {
      k.add(fin(az, 4.8, reach, h, m, 1.4, 0.35, lod === 0 ? 9 : 5), kapokBark);
      if (lod === 0) {
        // a surface root snaking on from the fin's tip, half buried
        const tip = V(Math.cos(az) * reach, 0, Math.sin(az) * reach);
        const pts = [tip.clone().setY(0.1)];
        for (let s = 1; s <= 4; s++) pts.push(V(tip.x + Math.cos(az + m * 0.06 * s) * s * 3.2, 0.25 - s * 0.08, tip.z + Math.sin(az + m * 0.06 * s) * s * 3.2));
        k.add(tube(pts, [0.55, 0.5, 0.42, 0.3, 0.15], 5), kapokBark);
      }
    }
  }
  // limbs: two tiers of three, rising at ~38° then levelling (the umbrella's ribs)
  const tips: THREE.Vector3[] = [];
  const limbs: [number, number, number][] = [[54, 0.3, 38], [55, 2.4, 36], [57, 4.4, 39], [62, 1.35, 33], [63, 3.45, 35], [65, 5.5, 32]];
  for (const [y0, az, len] of limbs) {
    const azj = az + (R() - 0.5) * 0.25;
    const path = limbPath(V(Math.cos(azj) * 2.5, y0, Math.sin(azj) * 2.5), azj, len, 0.62, 0.04, lod === 0 ? 7 : 3, 0.04);
    const rad = path.map((_, i) => 2.1 - (1.5 * i) / (path.length - 1));
    if (lod < 2) k.add(tube(path, rad, lod === 0 ? 7 : 4), kapokBark);
    const end = path[path.length - 1], mid = path[Math.floor(path.length * 0.6)];
    tips.push(end);
    // secondaries: two from the elbow, rising
    for (const s of [-1, 1]) {
      const sp = limbPath(mid, azj + s * (0.45 + R() * 0.3), 11 + R() * 5, 0.6, 0.25, lod === 0 ? 3 : 2);
      if (lod < 2) k.add(tube(sp, sp.map((_, i) => 0.8 - (0.55 * i) / (sp.length - 1)), lod === 0 ? 5 : 3), kapokBark);
      tips.push(sp[sp.length - 1]);
    }
  }
  // the leader: up through the middle to hold the dome's top
  const lead = [V(0, 60, 0), V(0.6, 72, 0.4), V(0.2, 82, -0.3)];
  if (lod < 2) k.add(tube(lead, [2.6, 1.8, 1.0], lod === 0 ? 7 : 4), kapokBark);
  for (const a of [0.9, 3.0, 5.1]) {
    const lp = limbPath(V(0.2, 80, -0.3), a, 13, 0.55, 0.3, lod === 0 ? 3 : 2);
    if (lod < 2) k.add(tube(lp, [1.0, 0.7, 0.45, 0.3].slice(0, lp.length), lod === 0 ? 5 : 3), kapokBark);
    tips.push(lp[lp.length - 1]);
  }
  // the crown: flat-bottomed cumulus pads at the tips; fewer, bigger pads further off
  const crownMin = 64, crownTop = 100;
  if (lod === 2) {
    k.add(blob(2, [38, 13, 37], [0, 84, 0], 0.22, 0.3), leafCol(84, 13), 'L');
  } else {
    const pads = lod === 0 ? tips : tips.filter((_, i) => i % 2 === 0);
    for (const t of pads) {
      const d = Math.hypot(t.x, t.z);
      const rx = (lod === 0 ? 10.5 : 14) + R() * 3, ry = 3.6 + (1 - d / 40) * 2.4 + R() * 0.8;
      const cy = Math.max(crownMin + ry * 0.4, t.y + 2.2);
      k.add(blob(lod === 0 ? 2 : 1, [rx, ry, rx * (0.85 + R() * 0.3)], [t.x, Math.min(cy, crownTop - ry), t.z], 0.34, 0.4), leafCol(cy, ry), 'L');
      if (lod === 0) for (const g of cards([t.x, Math.min(cy, crownTop - ry), t.z], [rx, ry, rx], 7, 7.5, R)) k.add(g, LEAF, 'L');
    }
    // inner fill so the dome has no holes from below
    k.add(blob(lod === 0 ? 2 : 1, [26, 7, 26], [0, 82, 0], 0.25, 0.5), leafCol(82, 7), 'L');
    k.add(blob(lod === 0 ? 2 : 1, [15, 6, 15], [1, 92, -1], 0.25, 0.5), leafCol(92, 6), 'L');
  }
  if (lod === 0) {
    // lianas: hanging from limb elbows, some to the ground, some looping between limbs
    const L: Col = (x, y) => (y < 20 ? '#4a3f2c' : '#3f4f2a');
    for (let i = 0; i < 6; i++) {
      const [y0, az, len] = limbs[i];
      const a = V(Math.cos(az) * len * 0.55, y0 + 8, Math.sin(az) * len * 0.55);
      const b = V(a.x * 1.15 + (R() - 0.5) * 6, i % 2 ? 2 : 18 + R() * 20, a.z * 1.15 + (R() - 0.5) * 6);
      const path = sag(a, b, 3, 10);
      k.add(tube(path, path.map(() => 0.22), 3), L);
    }
    for (let i = 0; i < 3; i++) {
      const [y0, az, len] = limbs[i], [y1, az1, len1] = limbs[(i + 1) % 6];
      const a = V(Math.cos(az) * len * 0.7, y0 + 10, Math.sin(az) * len * 0.7), b = V(Math.cos(az1) * len1 * 0.7, y1 + 10, Math.sin(az1) * len1 * 0.7);
      k.add(tube(sag(a, b, 9, 10), new Array(11).fill(0.18), 3), L);
    }
    // epiphytes: bromeliad rosettes (fans of leaf cards) on the limbs' tops
    for (let i = 0; i < 16; i++) {
      const [y0, az, len] = limbs[i % 6];
      const t = 0.25 + R() * 0.6, at = V(Math.cos(az) * len * t, y0 + len * t * 0.42 + 1.6, Math.sin(az) * len * t);
      for (const g of cards([at.x, at.y, at.z], [0.6, 0.4, 0.6], 3, 1.8, R)) k.add(g, i % 3 ? '#8a6a2a' : '#b23a2a', 'L');
    }
  }
  return k;
}

/**
 * The Turnstile Tree: a giant strangler fig. Sixteen root strands braid up round a vanished host
 * (daylight through the lattice), fuse into five stems at y 30 and open into a dark dome, r 20, to 45 m.
 */
export function turnstileTree({ lod, seed = 23 }: TreeOpts) {
  const k = new Kit('turnstile-tree');
  const R = rng(seed);
  const strands = lod === 0 ? 13 : lod === 1 ? 7 : 0;
  const col: Col = (x, y, z, nx, ny) => (ny > 0.6 ? MOSS : y < 2.5 ? '#6a5f4a' : hash(Math.round(x), Math.round(y * 0.5), Math.round(z)) > 0.85 ? '#7a7a62' : '#8c826c');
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
      const flare = 1 + 0.65 * Math.pow(1 - Math.min(1, y / 8), 2.2); // root flare to r ~12
      const a = a0 + twist * t + 0.12 * Math.sin(t * 9 + i);
      const r = 7 * flare * (1 - 0.45 * t * t);
      const p = V(Math.cos(a) * r, j === 0 ? -1.6 : y - 0.4, Math.sin(a) * r);
      // the top third converges on its stem
      const w = Math.max(0, (t - 0.7) / 0.3);
      pts.push(p.lerp(tgt, w * w));
    }
    k.add(tube(pts, pts.map((_, j) => (j === 0 ? 1.5 : j === 1 ? 1.3 : 1.0 - 0.25 * (j / steps)) * (0.75 + 0.5 * hash(i))), lod === 0 ? 6 : 4), col);
  }
  if (lod === 0) {
    // the lattice: short cross-links fused between neighbouring strands
    for (let c = 0; c < 14; c++) {
      const a = R() * Math.PI * 2, y = 4 + R() * 20, r = 7 * (1 - 0.45 * (y / 30) ** 2);
      const a2 = a + 0.42 + R() * 0.2;
      const p = [V(Math.cos(a) * r, y, Math.sin(a) * r), V(Math.cos((a + a2) / 2) * r * 1.03, y + 1.2, Math.sin((a + a2) / 2) * r * 1.03), V(Math.cos(a2) * r, y + 2.2, Math.sin(a2) * r)];
      k.add(tube(p, [0.55, 0.6, 0.55], 5), col);
    }
    // hanging aerial roots (thin, from the stems and the crown's limbs)
    for (let i = 0; i < 10; i++) {
      const a = R() * Math.PI * 2, r = 8 + R() * 9;
      const top = V(Math.cos(a) * r, 31 + R() * 4, Math.sin(a) * r);
      k.add(tube([top, top.clone().add(V(0.3, -(10 + R() * 14), 0.2))], [0.12, 0.08], 3), '#7a6a52');
    }
  }
  // the stems open into limbs and a dark, glossy dome (fig leaves), r 20, y 30-45
  const tips: THREE.Vector3[] = [];
  for (const s of stems) {
    const az = Math.atan2(s.z, s.x);
    const p = limbPath(s, az, 14, 0.75, 0.25, lod === 0 ? 4 : 2);
    if (lod < 2) k.add(tube(p, p.map((_, j) => 1.4 - j * 0.25), lod === 0 ? 6 : 4), col);
    tips.push(p[p.length - 1]);
  }
  if (lod === 2) k.add(blob(2, [20, 9, 20], [0, 37, 0], 0.25, 0.45), leafCol(37, 9), 'L');
  else {
    const DARK = '#2f5a26';
    const fig: Col = (x, y, z, nx, ny) => (ny < -0.35 ? '#1f3818' : ny > 0.5 ? '#4a7a30' : DARK);
    for (const t of tips) {
      k.add(blob(lod === 0 ? 2 : 1, [9, 6.5, 9], [t.x * 1.05, t.y + 3, t.z * 1.05], 0.3, 0.5), fig, 'L');
      if (lod === 0) for (const g of cards([t.x * 1.05, t.y + 3, t.z * 1.05], [9, 6.5, 9], 6, 5, R)) k.add(g, DARK, 'L');
    }
    k.add(blob(lod === 0 ? 2 : 1, [11, 7, 11], [0, 39, 0], 0.25, 0.5), fig, 'L');
  }
  return k;
}

/** A smaller strangler fig for the Sun Terrace's top corner: roots pour down the steps. Local: the
 *  fig's foot at the origin on the top platform; `drop` metres of steps fall away toward +x/+z. */
export function terraceFig({ lod, seed = 5 }: TreeOpts, drop = 12, run = 14) {
  const k = new Kit('terrace-fig');
  const R = rng(seed);
  const col: Col = (x, y, z, nx, ny) => (ny > 0.6 ? MOSS : '#8a7f68');
  const n = lod === 0 ? 12 : lod === 1 ? 6 : 0;
  for (let i = 0; i < n; i++) {
    // roots: leave the fig's foot, run out over the platform and pour down the stepped faces
    const a = -0.3 + (i / Math.max(1, n - 1)) * 2.2 + (R() - 0.5) * 0.15;
    const pts: THREE.Vector3[] = [];
    const steps = lod === 0 ? 10 : 5;
    for (let j = 0; j <= steps; j++) {
      const t = j / steps, d = 1.5 + t * (run + R() * 2);
      // the steps: 4 tiers of 3 m rise over 4 m runs
      const stepY = -Math.min(drop, Math.max(0, Math.floor((d - 1.5) / 4) * 3 + Math.max(0, ((d - 1.5) % 4) - 3.0) * 3));
      pts.push(V(Math.cos(a) * d, stepY + 0.35 + (j === 0 ? 1.2 : 0), Math.sin(a) * d));
    }
    k.add(tube(pts, pts.map((_, j) => 0.7 - 0.45 * (j / steps)), lod === 0 ? 5 : 3), col);
  }
  // trunk cluster and crown (r 11, to 20 m above the platform)
  if (lod < 2) for (let s = 0; s < 4; s++) { const a = s * 1.6; k.add(tube([V(Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9), V(Math.cos(a) * 0.6, 7, Math.sin(a) * 0.6), V(Math.cos(a) * 3, 12, Math.sin(a) * 3)], [0.9, 0.7, 0.45], lod === 0 ? 6 : 4), col); }
  const fig: Col = (x, y, z, nx, ny) => (ny < -0.35 ? '#1f3818' : ny > 0.5 ? '#4a7a30' : '#2f5a26');
  for (const [x, y, z, r] of lod === 2 ? [[0, 15, 0, 11]] : [[2, 14, 1, 7], [-3, 15, -2, 6.5], [1, 17, -4, 6], [-1, 16.5, 4, 6]]) {
    k.add(blob(lod === 0 ? 2 : 1, [r, r * 0.62, r], [x, y, z], 0.3, 0.5), fig, 'L');
    if (lod === 0) for (const g of cards([x, y, z], [r, r * 0.62, r], 5, 4, R)) k.add(g, '#2f5a26', 'L');
  }
  return k;
}
