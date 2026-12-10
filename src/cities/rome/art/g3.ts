// G3 Colosseum (CITY.md 15 P2, 3.3, 6.1, 6.5; LANDMARKS 3.1, 3.4, 4.3): the amphitheatre at its moved
// centre, the Arch of Constantine, the Meta Sudans and the apparato festival arch over the road before
// the gate. Each is a GroupPart of group 'g3' that builds world-space geometry per LOD. The
// amphitheatre and the arch are ports of docs/cities/rome/lm/rome.ts (colosseum, archConstantine).
// The Ludus Magnus and the Baths of Trajan's exedra are Tier 1b (their ground stays reserved).
//
// Winding: the stone material culls back faces, so every hand-made face here is wound to face its
// viewer. Two kit helpers need a turn: `reveal` (so openingBay's too) and openingBay's ambulatory
// ceiling face into the wall (`flip`, `bay`), and bending onto the ellipse mirrors a bay's frame (`bend`
// flips it back).

import { APPARATO, COLOSSEUM, LANDMARKS_AT } from '../places';
import type { GroupPart, PartContext } from './groups';
import {
  Kit, THREE, V, archOutline, bendOnEllipse, boxFaces, column, cyl, ellipse, face, fan, grid, halfColumn,
  kitGeometry, openingBay, planarUv, quad, rectOutline, reveal, sbox, slab, tubeBox,
} from './geo';

type Lod = 0 | 1 | 2;
const M4 = () => new THREE.Matrix4();
const hash = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** cloths (CITY.md 3.4): crimson with ivory borders, gold only as a thin fringe */
export const CLOTH = { crimson: '#7A1F1F', ivory: '#EFE6D2', gold: '#D9A441', canvas: '#E8DDC4', timber: '#7A5434' } as const;

/** reverse every triangle's winding (in place) */
function flip<T extends THREE.BufferGeometry>(g: T): T {
  if (g.index) {
    const a = g.index.array as Uint16Array | Uint32Array;
    for (let i = 0; i + 2 < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; }
    g.index.needsUpdate = true;
    return g;
  }
  for (const name of Object.keys(g.attributes)) {
    const at = g.getAttribute(name) as THREE.BufferAttribute, s = at.itemSize, arr = at.array as Float32Array;
    for (let i = 0; i + 2 < at.count; i += 3) for (let c = 0; c < s; c++) {
      const p = (i + 1) * s + c, q = (i + 2) * s + c, t = arr[p]; arr[p] = arr[q]; arr[q] = t;
    }
    at.needsUpdate = true;
  }
  return g;
}
/** openingBay with its reveal and its ambulatory ceiling turned to face the opening */
function bay(k: Kit, ...args: Parameters<typeof openingBay> extends [Kit, ...infer R] ? R : never) {
  const n0 = k.parts.length;
  openingBay(k, ...args);
  flip(k.parts[n0 + 1].g);
  if (k.parts.length > n0 + 3) flip(k.parts[n0 + 3].g);
}
/** bend a straight bay onto the ellipse, keeping its faces outward */
function bend(k: Kit, e: ReturnType<typeof ellipse>, s0: number) {
  bendOnEllipse(k, e, s0);
  for (const p of k.parts) flip(p.g);
  return k;
}
/** a vertical rectangle in the plane z, facing -z (front) or +z (back) */
function vquad(x0: number, x1: number, y0: number, y1: number, z: number, facing: -1 | 1) {
  return facing > 0 ? quad(V(x0, y0, z), V(x1, y0, z), V(x1, y1, z), V(x0, y1, z)) : quad(V(x1, y0, z), V(x0, y0, z), V(x0, y1, z), V(x1, y1, z));
}

// =====================================================================================
// The amphitheatre. Local frame: x along the long axis (the Fori line, bearing 115), z towards the
// Celian; the intact outer ring faces -z (north: the line and the gate's glide). y from its base.
// =====================================================================================
export const COLO = { a: 94.5, b: 78, bays: 80, intact: [44, 76] as [number, number], yT: [0, 10.5, 22.35, 33.95, 47.95], depth: 2.4, amb: 3.2, ring2: 5.6, inner: 7.6, podium: 51.3 };

export function colosseumKit(lod: Lod): Kit {
  const { a, b, bays, yT } = COLO;
  const e = ellipse(a, b), P = e.perimeter, W = P / bays;
  const k = new Kit('colosseum' + lod);
  const sC = (j: number) => (j + 0.5) * W;
  const isIntact = (j: number) => j >= COLO.intact[0] && j < COLO.intact[1];
  // the broken side's ring-2 height (tiers) and its ragged top, per bay
  const ring2Tiers = (j: number) => {
    const d = Math.min(Math.abs(j - COLO.intact[1]), Math.abs(j - COLO.intact[0]), Math.abs(j + bays - COLO.intact[1]));
    return d <= 6 ? 3 : 2;
  };
  const ragged = (j: number) => 0.6 + 3.4 * hash(j);
  const ring2Top = (j: number) => isIntact(j) ? yT[3] : yT[ring2Tiers(j)] + (lod === 0 ? ragged(j) : 1.5);

  const hole0 = (t: number, y0: number) => t === 0 ? archOutline(4.2, y0, y0 + 4.95, lod === 0 ? 8 : 4) : archOutline(4.2, y0 + 1.1, y0 + 5.95, lod === 0 ? 8 : 4);
  const ENT = [1.8, 1.7, 1.7];
  // the Stern buttress (1807): a sloping brick wedge propping the east end of the intact ring
  const stern = () => {
    const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 47.95), new THREE.Vector2(3, 47.95), new THREE.Vector2(24, 5), new THREE.Vector2(24, 0)]);
    k.take(bend(new Kit().add(slab(sh, 8.6, 1).translate(0, 0, -3.5), 'brick', '#c98a62'), e, COLO.intact[1] * W));
  };

  if (lod === 0) {
    for (let j = 0; j < bays; j++) {
      const intact = isIntact(j);
      const valadier = j >= 41 && j < 44 ? 44 - j : 0; // brick steps west of the intact arc: 3, 2, 1 tiers
      const filled = j >= 74 && j < 76; // the arches the Stern buttress walled up
      if (intact || valadier) {
        const nT = intact ? 3 : 4 - valadier;
        for (let t = 0; t < nT; t++) {
          const bk = new Kit(), y0 = yT[t], h = yT[t + 1] - y0, ent = ENT[t], yF = y0 + h - ent;
          const fc = valadier ? 'arcadeBrick' : 'trav', rev = valadier ? 'brick' : 'travPit';
          // floodlit from below: 0.55 at the ground falling to 0.25 at the attic (LANDMARKS 1.4)
          const glow = 0.55 - 0.3 * (y0 / yT[3]);
          const hole = hole0(t, y0);
          if (filled) {
            bay(bk, W, y0, yF, hole, 0.7, { face: fc, reveal: rev }, '#ffffff', 0, 0);
            bk.add(face(hole).translate(0, 0, -0.7), 'brick', '#d0a080');
          } else {
            bay(bk, W, y0, yF, hole, COLO.depth, { face: fc, reveal: rev, back: 'dark' }, '#ffffff', 1, COLO.amb);
          }
          for (const p of bk.parts) if (p.cell === fc) p.glow = glow;
          halfColumn(bk, h - ent, 0.95, -W / 2, y0, fc, valadier ? '#c98a60' : '#ffffff', 0.8);
          bk.add(boxFaces(W, ent, 0.55, '+y-y+z', 0, yF, 0.275), fc, '#f6f0e4', glow);
          k.take(bend(bk, e, sC(j)));
        }
        if (valadier) {
          // the step's top
          const bk = new Kit(), yt = yT[4 - valadier];
          bk.add(quad(V(-W / 2, yt, 0.5), V(W / 2, yt, 0.5), V(W / 2, yt, -COLO.inner), V(-W / 2, yt, -COLO.inner)), 'brick', '#c08060');
          k.take(bend(bk, e, sC(j)));
        }
        if (intact) {
          // the attic: a plain wall with pilasters, a small window in every other bay and the corbels
          // that held the velarium masts
          const bk = new Kit(), y0 = yT[3], h = yT[4] - y0, yF = y0 + h - 1.6;
          if (j % 2 === 0) bay(bk, W, y0, yF, rectOutline(1.5, y0 + 5.2, y0 + 7.6), COLO.depth, { face: 'trav', reveal: 'travPit', back: 'dark' }, '#ffffff', 0.6, 1.2);
          else bk.add(face([[-W / 2, y0], [W / 2, y0], [W / 2, yF], [-W / 2, yF]]), 'trav');
          for (const p of bk.parts) if (p.cell === 'trav') p.glow = 0.25;
          bk.add(boxFaces(1.15, h - 1.6, 0.32, '+x-x+z', -W / 2, y0, 0.16), 'trav', '#f6f0e4', 0.25);
          bk.fine((f) => { for (const cx of [-W / 4, W / 4]) f.add(boxFaces(0.5, 0.5, 0.6, '+x-x+y-y+z', cx, yF - 2.2, 0.3), 'trav', '#e8dcc4', 0.25); });
          bk.add(boxFaces(W, 1.6, 0.9, '+y-y+z', 0, yF, 0.45), 'trav', '#f6f0e4', 0.25);
          const yt = yT[4];
          bk.add(quad(V(-W / 2, yt, 0), V(W / 2, yt, 0), V(W / 2, yt, -COLO.depth), V(-W / 2, yt, -COLO.depth)), 'trav', '#d8cbb0');
          // the attic's inner face (seen across the bowl) and the top of the upper ambulatory
          bk.add(quad(V(W / 2, y0, -COLO.depth), V(-W / 2, y0, -COLO.depth), V(-W / 2, yt, -COLO.depth), V(W / 2, yt, -COLO.depth)), 'trav', '#c8b898');
          bk.add(quad(V(-W / 2, y0, -COLO.depth), V(W / 2, y0, -COLO.depth), V(W / 2, y0, -COLO.inner), V(-W / 2, y0, -COLO.inner)), 'brick', '#b08060');
          k.take(bend(bk, e, sC(j)));
        }
      }
      if (!intact) {
        // the broken side: ring 2 (5.6 m in) is the outer wall now, two or three tiers and a ragged
        // top; stumps of the lost outer ring mark its line
        const nT = ring2Tiers(j);
        for (let t = 0; t < nT; t++) {
          const bk = new Kit(), y0 = yT[t], h = yT[t + 1] - y0, yF = y0 + h - 0.6;
          const fc = t === 0 ? 'trav' : 'tuff', rv = t === 0 ? 'travPit' : 'brick';
          bay(bk, W, y0, yF, hole0(t, y0), 2.0, { face: fc, reveal: rv, back: 'dark' }, '#ffffff', 1, 3.0);
          for (const p of bk.parts) if (p.cell === fc) p.glow = 0.45 - 0.2 * (y0 / yT[3]);
          bk.add(boxFaces(W, 0.6, 0.35, '+y-y+z', 0, yF, 0.175), fc, '#efe6d4', 0, true); // string course
          bk.apply(M4().makeTranslation(0, 0, -COLO.ring2));
          k.take(bend(bk, e, sC(j)));
        }
        const bk = new Kit(), yt = yT[nT], r0 = ragged(j), r1 = ragged(j + 1);
        bk.add(quad(V(-W / 2, yt, 0), V(W / 2, yt, 0), V(W / 2, yt + r1, 0), V(-W / 2, yt + r0, 0)), 'brick', '#c08868');
        bk.add(quad(V(-W / 2, yt + r0, 0), V(W / 2, yt + r1, 0), V(W / 2, yt + r1 * 0.7, -2.0), V(-W / 2, yt + r0 * 0.7, -2.0)), 'brick', '#a87050');
        bk.apply(M4().makeTranslation(0, 0, -COLO.ring2));
        if (!valadier) { const hs = 0.6 + 2.2 * hash(j * 3.1); bk.add(boxFaces(2.4, hs, 2.4, '+x-x+y+z-z', -W / 2, 0, -1.2), 'trav', '#e0d4bc'); }
        k.take(bend(bk, e, sC(j)));
      }
    }
    stern();
  } else {
    // LOD1 / LOD2: one painted quad per bay and tier (the atlas's arcade and attic cells hold the
    // arch, the half column and the dark hole); two bays a quad for LOD2
    const step = lod === 1 ? 1 : 2;
    for (let j = 0; j < bays; j += step) {
      const intact = isIntact(j);
      const s0 = j * W, w = W * step;
      const bk = new Kit();
      if (intact) {
        const rows = lod === 1 ? [0, 1, 2, 3] : [0, 3];
        for (const t of rows) {
          const y0 = yT[t], y1 = lod === 1 ? yT[t + 1] : (t === 0 ? yT[3] : yT[4]);
          const tiers = lod === 1 || t === 3 ? 1 : 3;
          bk.add(planarUv(quad(V(0, y0, 0), V(w, y0, 0), V(w, y1, 0), V(0, y1, 0)), W, (y1 - y0) / tiers, 0, y0), t === 3 ? 'attic' : 'arcade', '#ffffff', t === 3 ? 0.25 : 0.5);
        }
        bk.add(quad(V(0, yT[4], 0), V(w, yT[4], 0), V(w, yT[4], -COLO.inner), V(0, yT[4], -COLO.inner)), 'trav', '#d8cbb0');
        bk.add(quad(V(w, yT[3], -COLO.inner), V(0, yT[3], -COLO.inner), V(0, yT[4], -COLO.inner), V(w, yT[4], -COLO.inner)), 'trav', '#c8b898');
        if (lod === 1) for (const t of [1, 2, 3]) bk.add(boxFaces(w, 0.8, 0.6, '+z+y', w / 2, yT[t] - 0.8, 0.3), 'trav', '#f6f0e4');
      } else {
        const top = ring2Top(j);
        const rows = lod === 1 ? Array.from({ length: ring2Tiers(j) }, (_, t) => t) : [0];
        for (const t of rows) {
          const y0 = yT[t], y1 = lod === 1 ? yT[t + 1] : top;
          const tiers = lod === 1 ? 1 : ring2Tiers(j);
          bk.add(planarUv(quad(V(0, y0, -COLO.ring2), V(w, y0, -COLO.ring2), V(w, y1, -COLO.ring2), V(0, y1, -COLO.ring2)), W, (y1 - y0) / tiers, 0, y0), 'arcadeBrick', '#ffffff', 0.4);
        }
        if (lod === 1) bk.add(quad(V(0, yT[ring2Tiers(j)], -COLO.ring2), V(w, yT[ring2Tiers(j)], -COLO.ring2), V(w, top, -COLO.ring2), V(0, top, -COLO.ring2)), 'brick', '#c08868');
      }
      k.take(bend(bk, e, s0));
    }
    if (lod === 1) stern();
  }

  // the travertine plinth round the outer line, over the ground's slope (14.6-15.5 round the footprint)
  const nP = lod === 0 ? bays * 2 : lod === 1 ? 40 : 0;
  if (nP) {
    const out = 0.6, low = -1.2, top = 0.8;
    const at = (i: number, off: number, y: number) => { const p = e.at((i / nP) * P); return V(p.x + p.nx * off, y, p.z + p.nz * off); };
    const topRow = Array.from({ length: nP }, (_, i) => at(i, out, top));
    k.add(grid([Array.from({ length: nP }, (_, i) => at(i, out, low)), topRow], true), 'trav', '#d6c8aa');
    if (lod === 0) k.add(grid([topRow, Array.from({ length: nP }, (_, i) => at(i, -0.05, top))], true), 'trav', '#cfc0a2');
  }

  // ---- the cavea (the ruined seating bowl) and the arena with its hypogeum ----
  const nS = lod === 0 ? 160 : lod === 1 ? 40 : 24;
  const ptAt = (s: number, inset: number, y: number) => { const p = e.at(s); return V(p.x - p.nx * inset, y, p.z - p.nz * inset); };
  const topAt = (s: number) => ring2Top(Math.floor(((s / W) % bays + bays) % bays));
  const insets = lod === 0 ? [COLO.inner, 18, 29, 40, COLO.podium] : lod === 1 ? [COLO.inner, 26, COLO.podium] : [COLO.inner, COLO.podium];
  const rows = insets.map((ins) => Array.from({ length: nS }, (_, i) => {
    const s = (i / nS) * P, top = Math.min(topAt(s), yT[3]);
    const f = (COLO.podium - ins) / (COLO.podium - COLO.inner);
    return ptAt(s, ins, 4.5 + f * (top - 4.5));
  }));
  k.add(grid(rows, true), 'cavea');
  if (lod === 0) {
    // the radial brick walls of the cuneus, every second bay
    k.fine((f) => {
      for (let j = 0; j < bays; j += 2) {
        const s = j * W, top = Math.min(topAt(s), yT[3]);
        const o0 = ptAt(s, COLO.inner, top), o1 = ptAt(s, COLO.podium - 4, 6.5);
        const up = V(0, 1.8, 0);
        f.add(quad(o0, o1, o1.clone().add(up), o0.clone().add(up)), 'brick', '#b57050');
      }
    });
  }
  // arena: the podium wall down into the hypogeum (facing the arena), its floor, and (LOD0) the
  // parallel walls of the hypogeum plus the modern timber platform over its east end
  const nA = lod === 0 ? 80 : lod === 1 ? 32 : 16;
  const pod = Array.from({ length: nA }, (_, i) => ptAt((i / nA) * P, COLO.podium, 4.5));
  const podB = pod.map((p) => V(p.x, lod === 2 ? 0 : -6, p.z));
  k.add(grid([pod, podB], true), 'trav', '#cbb898');
  const floorY = lod === 2 ? 0 : -6;
  k.add(fan([V(0, floorY, 0), podB[0], ...podB.slice().reverse()]), lod === 2 ? 'sand' : 'hypo');
  if (lod === 0) {
    const A = a - COLO.podium, B = b - COLO.podium;
    k.fine((f) => {
      for (const zz of [-16, -12.5, -9, -5.5, -2, 2, 5.5, 9, 12.5, 16]) {
        const half = A * Math.sqrt(Math.max(0, 1 - (zz / B) ** 2)) - 3;
        if (half > 4) f.add(tubeBox(half * 2, 5.6, 0.9, 0, -6, zz), 'brick', '#a06848');
      }
    });
    // the timber platform over the east third of the arena
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) { const t = -0.95 + (1.9 * i) / 12; pts.push(V(A * Math.cos(t), 0.4, B * Math.sin(t))); }
    pts.push(V(A * Math.cos(0.95) - 0.1, 0.4, B * Math.sin(0.95)));
    k.add(fan([V(A * 0.72, 0.4, 0), ...pts.reverse()]), 'timber', '#b08860');
  }
  return k;
}

// =====================================================================================
// The Arch of Constantine. Local x across (25.9 m), z through the passages (7.4 m); y from its base.
// =====================================================================================
function figure(k: Kit, x: number, y: number, z: number, h: number, cell: string, tint = '#ffffff', seg = 5) {
  k.add(cyl(h * 0.11, h * 0.16, h * 0.82, seg, x, y, z, true), cell, tint, 0.6, true);
  k.add(sbox(h * 0.16, h * 0.18, h * 0.16, x, y + h * 0.82, z), cell, tint, 0.6, true);
}

export function archKit(lod: Lod): Kit {
  const k = new Kit('arch' + lod);
  const D = 7.4, H = 14.6, Wd = 25.9;
  if (lod === 2) {
    // a plain mass
    k.add(boxFaces(Wd, 21, D, '+x-x+y+z-z'), 'marble', '#e8e1d2', 0.6);
    return k;
  }
  const segC = lod === 0 ? 10 : 5, segS = lod === 0 ? 8 : 4;
  const arches = [
    { x: -8.13, w: 3.36, ys: 5.72, seg: segS }, { x: 0, w: 6.5, ys: 8.2, seg: segC }, { x: 8.13, w: 3.36, ys: 5.72, seg: segS },
  ];
  const outline: [number, number][] = [[-Wd / 2, 0]];
  for (const a of arches) for (const [x, y] of archOutline(a.w, 0, a.ys, a.seg)) outline.push([x + a.x, y]);
  outline.push([Wd / 2, 0], [Wd / 2, H], [-Wd / 2, H]);
  const front = new Kit().add(face(outline), 'marble', '#efe9dd', 0.6);
  const back = front.clone();
  front.apply(M4().makeTranslation(0, 0, D / 2));
  back.apply(M4().makeRotationY(Math.PI)).apply(M4().makeTranslation(0, 0, -D / 2));
  k.take(front).take(back);
  // the passages' soffits (reveal faces into the wall: turned to face the passage)
  for (const a of arches) k.add(flip(reveal(archOutline(a.w, 0, a.ys, a.seg).map(([x, y]) => [x + a.x, y] as [number, number]), D / 2, -D / 2)), 'marble', '#cfc6b4', 0.4);
  k.add(boxFaces(0.01, H, D, '+x', Wd / 2, 0, 0), 'marble', '#e4ddd0', 0.6);
  k.add(boxFaces(0.01, H, D, '-x', -Wd / 2, 0, 0), 'marble', '#e4ddd0', 0.6);
  k.add(boxFaces(Wd + 1.2, 0.8, D + 1.2, '+x-x+y-y+z-z', 0, H - 0.4, 0), 'marble', '#f4efe6', 0.6);
  // the attic with its relief panels
  k.add(boxFaces(Wd - 0.6, 20.4 - H - 0.4, D - 0.4, '+x-x+z-z', 0, H + 0.4, 0), 'frieze', '#efe9dd', 0.5);
  k.add(boxFaces(Wd + 0.4, 0.6, D + 0.4, '+x-x+y-y+z-z', 0, 20.4, 0), 'marble', '#f4efe6', 0.6);
  // the plain central panel of the attic (the real one carries the dedication; ours stays blank)
  for (const pz of [D / 2 - 0.15, -D / 2 + 0.15]) k.add(boxFaces(8.4, 4.4, 0.2, pz > 0 ? '+z+x-x+y' : '-z+x-x+y', 0, H + 1.2, pz), 'marble', '#f8f4ec', 0.6);
  // four free-standing columns of yellow marble on each face, on pedestals, each under a ressaut and
  // carrying a standing figure in front of the attic
  for (const pz of [D / 2 + 1.25, -D / 2 - 1.25]) for (const x of [-11.38, -4.85, 4.85, 11.38]) {
    k.add(boxFaces(2.1, 3.2, 2.3, '+x-x+y+z-z', x, 0, pz), 'marble', '#e8e1d2', 0.6);
    if (lod === 0) column(k, 10.2, 1.05, 8, x, 3.2, pz, 'marble', '#e0c98a', 'corinthian', 0.6);
    else k.add(tubeBox(1.0, 10.2, 1.0, x, 3.2, pz), 'marble', '#e0c98a', 0.6);
    k.add(boxFaces(2.0, 1.2, 2.4, '+x-x+y-y+z-z', x, 13.4, pz * 0.93), 'marble', '#f4efe6', 0.6);
    if (lod === 0) figure(k, x, H + 0.4, pz * 0.9, 3.4, 'marble', '#d8d0d8', 5);
  }
  // the Hadrianic roundels: a pair over each side arch on both faces
  if (lod === 0) for (const side of [1, -1]) for (const x of [-8.13, 8.13]) for (const dx of [-1.35, 1.35]) {
    const g = new THREE.CircleGeometry(1.2, 10).translate(x + dx, 10.4, D / 2 + 0.05);
    if (side < 0) g.rotateY(Math.PI);
    k.add(g, 'frieze', '#e6ddcc', 0.6);
  }
  return k;
}

// =====================================================================================
// The Meta Sudans: the fountain's foundation ring (brick, 1 m) and the conical core stub to 4 m.
// =====================================================================================
export function metaKit(lod: Lod): Kit | null {
  if (lod === 2) return null;
  const k = new Kit('meta' + lod);
  const seg = lod === 0 ? 24 : 8, segC = lod === 0 ? 16 : 6;
  k.add(cyl(9, 9, 1.6, seg, 0, -0.6, 0, true), 'brick', '#b87050');
  if (lod === 0) k.add(new THREE.RingGeometry(5.2, 9, seg, 1).rotateX(-Math.PI / 2).translate(0, 1, 0), 'brick', '#a86848');
  k.add(cyl(2.4, 3.3, 4.6, segC, 0, -0.6, 0, true), 'brick', '#b5653a');
  if (lod === 0) k.add(new THREE.CircleGeometry(2.4, segC).rotateX(-Math.PI / 2).translate(0, 4, 0), 'brick', '#8a4a2c');
  return k;
}

// =====================================================================================
// The apparato: a painted-canvas triumphal arch on a timber frame over the road at circuit s 405.
// Local x across the road, z along it (the passage; cars come from -z); y from the road (APPARATO.y).
// Posts centred at x = +-half (CITY.md 6.5), inner faces at +-15.0 m; a segmental opening 30 m wide
// springing at 9 m with its crown at 15 m, so its soffit over the road is never below 9 m;
// entablature and attic to 24 m; crimson swags and cloths with ivory borders and a thin gold fringe.
// No lettering anywhere.
// =====================================================================================
export const APP = { half: APPARATO.arch.half, post: APPARATO.arch.post, D: 4, spring: 9, crown: 15, entab: 18, attic: 19.6, top: 24 };

/** the apparato in its local frame, its posts from `base`; `posts` gets the two posts' own kits */
export function apparatoKit(lod: Lod, base = -0.8, posts?: Kit[]): Kit | null {
  if (lod === 2) return null;
  const k = new Kit('apparato' + lod);
  const { half, post, D, spring, crown, entab, attic, top } = APP;
  const inner = half - post, Wd = (half + post) * 2;
  const canvas = CLOTH.canvas;
  const cloth = (g: THREE.BufferGeometry, tint: string) => { k.add(g, 'white', tint, 0.35); k.parts[k.parts.length - 1].rm = [0.95, 0]; };
  // the posts: canvas-clad timber piers from the ground to the entablature
  for (const sx of [-1, 1]) {
    const pk = new Kit().add(boxFaces(post * 2, entab - base, D, '+x-x+z-z', sx * half, base, 0), 'white', canvas, 0.5);
    posts?.push(pk);
    k.take(pk);
  }
  // the canvas over the opening, front (-z) and back (+z), round the segmental opening
  const hole = archOutline(inner * 2, spring, spring, lod === 0 ? 12 : 4, crown - spring);
  const spandrel: [number, number][] = [[-inner, spring], ...hole.slice(1, -1), [inner, spring], [inner, entab], [-inner, entab]];
  for (const sz of [-1, 1]) {
    const g = face(spandrel);
    if (sz < 0) g.rotateY(Math.PI);
    k.add(g.translate(0, 0, sz * D / 2), 'white', canvas, 0.5);
  }
  // the painted coffered vault under the opening
  k.add(flip(reveal(hole, D / 2, -D / 2)), 'coffer', '#e6dcc6', 0.4);
  // entablature, attic and top cornice
  k.add(boxFaces(Wd + 1.0, attic - entab, D + 0.8, '+x-x+y-y+z-z', 0, entab, 0), 'white', '#efe6d4', 0.5);
  k.add(boxFaces(inner * 2, top - 0.6 - attic, D - 0.4, '+x-x+z-z', 0, attic, 0), 'white', canvas, 0.5);
  k.add(boxFaces(inner * 2 + 0.8, 0.6, D + 0.2, '+x-x+y-y+z-z', 0, top - 0.6, 0), 'white', '#efe6d4', 0.5);
  if (lod === 1) {
    // the cloths on the posts as single quads
    for (const sx of [-1, 1]) for (const sz of [-1, 1] as const) cloth(vquad(sx * half - 1.0, sx * half + 1.0, 6.5, 16.8, sz * (D / 2 + 0.08), sz), CLOTH.crimson);
    return k;
  }

  // ---- LOD0 detail ----
  // painted marble pilasters and a relief panel on each post face
  for (const sx of [-1, 1]) for (const sz of [-1, 1] as const) {
    const z = sz * (D / 2 + 0.03), cx = sx * half;
    k.add(vquad(cx - post + 0.05, cx - post + 0.45, 0, entab - 0.1, z, sz), 'marble', '#efe9dd', 0.5);
    k.add(vquad(cx + post - 0.45, cx + post - 0.05, 0, entab - 0.1, z, sz), 'marble', '#efe9dd', 0.5);
    k.add(vquad(cx - 1.1, cx + 1.1, 1.0, 4.6, z, sz), 'frieze', '#e4d8c0', 0.5);
  }
  // painted relief panels either side of the attic's wreath, both faces
  for (const sz of [-1, 1] as const) for (const x of [-9, 9]) k.add(vquad(x - 4.5, x + 4.5, attic + 0.6, top - 1.2, sz * (D / 2 - 0.17), sz), 'frieze', '#e8dcc6', 0.5);
  // a gilt laurel wreath on the attic panel, both faces
  for (const sz of [-1, 1]) {
    k.add(new THREE.TorusGeometry(1.5, 0.28, 4, 12).translate(0, (attic + top - 0.6) / 2, sz * (D / 2 - 0.05)), 'gilt', '#c9a24a', 0.5);
    k.parts[k.parts.length - 1].rm = [0.3, 0.9];
  }
  // crimson swags along the entablature, both faces: an ivory border on top, a thin gold fringe below
  const nSw = 4, swW = (inner * 2) / nSw, seg = 6, band = 1.0, ivory = 0.12, fringe = 0.08, droop = 1.1;
  for (const sz of [-1, 1]) {
    const z = sz * (D / 2 + 0.45);
    for (let i = 0; i < nSw; i++) {
      const x0 = -inner + i * swW;
      const r0: THREE.Vector3[] = [];
      for (let q = 0; q <= seg; q++) { const u = q / seg; r0.push(V(x0 + u * swW, entab - 0.05 - droop * Math.sin(Math.PI * u), z)); }
      const off = (d: number) => r0.map((p, q) => V(p.x, p.y - d * (0.35 + 0.65 * Math.sin(Math.PI * (q / seg))), p.z));
      const r1 = off(ivory), r2 = off(band - fringe), r3 = off(band);
      // grid([upper, lower]) faces +z
      const ribbon = (up: THREE.Vector3[], lo: THREE.Vector3[]) => (sz < 0 ? grid([lo, up]) : grid([up, lo]));
      cloth(ribbon(r0, r1), CLOTH.ivory);
      cloth(ribbon(r1, r2), CLOTH.crimson);
      cloth(ribbon(r2, r3), CLOTH.gold);
    }
  }
  // a hanging cloth on each post face: crimson with ivory side borders and a gold fringe at its foot
  for (const sx of [-1, 1]) for (const sz of [-1, 1] as const) {
    const z = sz * (D / 2 + 0.08), cx = sx * half, y0 = 6.5, y1 = 16.8, hw = 1.0, bw = 0.14;
    cloth(vquad(cx - hw + bw, cx + hw - bw, y0 + 0.25, y1, z, sz), CLOTH.crimson);
    cloth(vquad(cx - hw, cx - hw + bw, y0 + 0.25, y1, z, sz), CLOTH.ivory);
    cloth(vquad(cx + hw - bw, cx + hw, y0 + 0.25, y1, z, sz), CLOTH.ivory);
    cloth(vquad(cx - hw, cx + hw, y0, y0 + 0.25, z, sz), CLOTH.gold);
  }
  // the timber scaffolding that shows from behind (+z): raking shores against the posts and a rail
  const rise = entab - 2 - base, run = 5.5, len = Math.hypot(rise, run), ang = Math.atan2(run, rise);
  for (const sx of [-1, 1]) for (const dx of [-0.9, 0.9]) k.add(sbox(0.3, len, 0.3).rotateX(-ang).translate(sx * half + dx, base, D / 2 + run), 'timber', CLOTH.timber, 0, true);
  for (const sx of [-1, 1]) k.add(sbox(post * 2 + 1.2, 0.3, 0.3, sx * half, 9, D / 2 + 0.2), 'timber', CLOTH.timber, 0, true);
  return k;
}

// ---------- the parts ----------

const ARCH = LANDMARKS_AT.find((l) => l.kind === 'rome-lm-arch-constantine')!;
const META = LANDMARKS_AT.find((l) => l.kind === 'rome-lm-meta-sudans')!;
/** the Arch of Constantine's yaw (FixedProp rot = -(layout rot 0.57)) */
export const ARCH_YAW = -0.57;

/** `fine` parts: LOD0 only, and not on Low (LANDMARKS 1.5) */
const fineAt = (lod: Lod, ctx: PartContext) => lod === 0 && ctx.preset?.name !== 'low';

/** the amphitheatre placed in the world */
export const colosseumWorld = (lod: Lod) => colosseumKit(lod).place(COLOSSEUM.x, COLOSSEUM.y, COLOSSEUM.z, COLOSSEUM.rot);

/** the apparato placed in the world (y = the road), with its two posts' kits */
export function apparatoWorld(lod: Lod, ctx: PartContext): { kit: Kit | null; posts: Kit[] } {
  const posts: Kit[] = [];
  // the posts reach half a metre below the lowest ground at their feet
  const c = Math.cos(APPARATO.rot), s = Math.sin(APPARATO.rot);
  let g = Infinity;
  for (const sx of [-1, 1]) for (const lz of [-APP.D / 2, APP.D / 2]) {
    const lx = sx * APP.half;
    g = Math.min(g, ctx.track.terrainHeight(APPARATO.x + lx * c + lz * s, APPARATO.z - lx * s + lz * c));
  }
  const kit = apparatoKit(lod, Math.min(-0.5, g - APPARATO.y - 0.5), posts);
  kit?.place(APPARATO.x, APPARATO.y, APPARATO.z, APPARATO.rot);
  return { kit, posts };
}

export function parts(): GroupPart[] {
  return [
    {
      group: 'g3', name: 'rome-g3-colosseum',
      build: (lod, ctx) => kitGeometry(colosseumWorld(lod), { fine: fineAt(lod, ctx) }),
    },
    {
      group: 'g3', name: 'rome-g3-arch-constantine',
      build: (lod, ctx) => kitGeometry(archKit(lod).place(ARCH.x, ARCH.y ?? 15.52, ARCH.z, ARCH_YAW), { fine: fineAt(lod, ctx) }),
    },
    {
      group: 'g3', name: 'rome-g3-meta-sudans',
      build(lod, ctx) {
        const k = metaKit(lod);
        if (!k) return null;
        let g = Infinity;
        for (let i = 0; i < 12; i++) g = Math.min(g, ctx.track.terrainHeight(META.x + 9 * Math.cos(i * Math.PI / 6), META.z + 9 * Math.sin(i * Math.PI / 6)));
        return kitGeometry(k.place(META.x, g, META.z, 0), { fine: fineAt(lod, ctx) });
      },
    },
    {
      group: 'g3', name: 'rome-g3-apparato',
      build(lod, ctx) {
        const { kit } = apparatoWorld(lod, ctx);
        return kit ? kitGeometry(kit, { fine: fineAt(lod, ctx) }) : null;
      },
    },
  ];
}
