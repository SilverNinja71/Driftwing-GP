// Rome landmarks scratch: the hero builders (prototype of src/cities/rome/landmarks/*.ts). Every
// builder returns a Kit in its own local frame (metres, y up from the ground it stands on) unless it
// says otherwise; run.ts places them in the world, counts triangles per LOD and checks clearances.
import {
  Kit, V, sbox, boxFaces, tubeBox, cyl, cone, sphere, lathe, face, reveal, grid, fan, quad, archOutline, rectOutline,
  openingBay, shade, stair, hipRoof, gableRoof, column, halfColumn, ellipse, bendOnEllipse, slab, THREE,
} from './geo';

export type Lod = 0 | 1 | 2;
const M4 = () => new THREE.Matrix4();
const hash = (i: number) => { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const blk = (k: Kit, x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, cell: string, tint = '#ffffff', keep = '+x-x+y+z-z', glow = 0) =>
  k.add(boxFaces(x1 - x0, y1 - y0, z1 - z0, keep, (x0 + x1) / 2, y0, (z0 + z1) / 2), cell, tint, glow);

// =====================================================================================
// The Colosseum. Local frame: x along the long axis (the Fori line's U, bearing 115), z along R
// (towards the Celian); the intact outer ring faces -z (north, the line and the glide).
// =====================================================================================
export const COLO = { a: 94.5, b: 78, bays: 80, intact: [44, 76] as [number, number], yT: [0, 10.5, 22.35, 33.95, 47.95], depth: 2.4, amb: 3.2, ring2: 5.6, inner: 7.6, podium: 51.3 };

export function colosseum(lod: Lod): Kit {
  const { a, b, bays, yT } = COLO;
  const e = ellipse(a, b), P = e.perimeter, W = P / bays;
  const k = new Kit('colosseum' + lod);
  const sC = (j: number) => (j + 0.5) * W;
  const isIntact = (j: number) => j >= COLO.intact[0] && j < COLO.intact[1];
  // the broken side's ring-2 height (tiers) and its ragged top, per bay
  const ring2Tiers = (j: number) => {
    const d = Math.min(Math.abs(j - COLO.intact[1]), Math.abs(j - COLO.intact[0]), Math.abs(j + 80 - COLO.intact[1]));
    return d <= 6 ? 3 : 2;
  };
  const ragged = (j: number) => 0.6 + 3.4 * hash(j);
  const ring2Top = (j: number) => isIntact(j) ? yT[3] : yT[ring2Tiers(j)] + (lod === 0 ? ragged(j) : 1.5);

  const hole0 = (t: number, y0: number) => t === 0 ? archOutline(4.2, y0, y0 + 4.95, lod === 0 ? 8 : 4) : archOutline(4.2, y0 + 1.1, y0 + 5.95, lod === 0 ? 8 : 4);
  const ENT = [1.8, 1.7, 1.7];

  if (lod === 0) {
    for (let j = 0; j < bays; j++) {
      const intact = isIntact(j);
      const valadier = j >= 41 && j < 44 ? 44 - j : 0; // brick steps west of the intact arc: 3, 2, 1 tiers
      const filled = j >= 74 && j < 76; // the arches the Stern buttress walled up
      if (intact || valadier) {
        const nT = intact ? 3 : 4 - valadier;
        for (let t = 0; t < nT; t++) {
          const bk = new Kit(), y0 = yT[t], h = yT[t + 1] - y0, ent = ENT[t], yF = y0 + h - ent;
          const face_ = valadier ? 'arcadeBrick' : 'trav', rev = valadier ? 'brick' : 'travPit';
          const hole = hole0(t, y0);
          if (filled) {
            openingBay(bk, W, y0, yF, hole, 0.7, { face: face_, reveal: rev }, '#ffffff', 0, 0);
            bk.add(face(hole[0][1] <= y0 + 1e-3 ? hole : [...hole]).translate(0, 0, -0.7), 'brick', '#d0a080');
          } else {
            openingBay(bk, W, y0, yF, hole, COLO.depth, { face: face_, reveal: rev, back: 'dark' }, '#ffffff', 1, COLO.amb);
          }
          halfColumn(bk, h - ent, 0.95, -W / 2, y0, face_, valadier ? '#c98a60' : '#ffffff', 0.8);
          bk.add(boxFaces(W, ent, 0.55, '+y-y+z', 0, yF, 0.275), face_, '#f6f0e4');
          bendOnEllipse(bk, e, sC(j));
          k.take(bk);
        }
        if (valadier) {
          // the step's top
          const bk = new Kit(), yt = yT[4 - valadier];
          bk.add(quad(V(-W / 2, yt, 0.5), V(W / 2, yt, 0.5), V(W / 2, yt, -COLO.inner), V(-W / 2, yt, -COLO.inner)), 'brick', '#c08060');
          bendOnEllipse(bk, e, sC(j));
          k.take(bk);
        }
        if (intact) {
          // the attic: a plain wall with Corinthian pilasters, a small window in every other bay and
          // the corbels that held the velarium masts
          const bk = new Kit(), y0 = yT[3], h = yT[4] - y0, yF = y0 + h - 1.6;
          if (j % 2 === 0) openingBay(bk, W, y0, yF, rectOutline(1.5, y0 + 5.2, y0 + 7.6), COLO.depth, { face: 'trav', reveal: 'travPit', back: 'dark' }, '#ffffff', 0.6, 1.2);
          else bk.add(face([[-W / 2, y0], [W / 2, y0], [W / 2, yF], [-W / 2, yF]]), 'trav');
          bk.add(boxFaces(1.15, h - 1.6, 0.32, '+x-x+z', -W / 2, y0, 0.16), 'trav', '#f6f0e4');
          for (const cx of [-W / 4, W / 4]) bk.add(boxFaces(0.5, 0.5, 0.6, '+x-x+y-y+z', cx, yF - 2.2, 0.3), 'trav', '#e8dcc4');
          bk.add(boxFaces(W, 1.6, 0.9, '+y-y+z', 0, yF, 0.45), 'trav', '#f6f0e4');
          const yt = yT[4];
          bk.add(quad(V(-W / 2, yt, 0), V(W / 2, yt, 0), V(W / 2, yt, -COLO.depth), V(-W / 2, yt, -COLO.depth)), 'trav', '#d8cbb0');
          // the attic's inner face (seen across the bowl) and the top of the upper ambulatory
          bk.add(quad(V(W / 2, y0, -COLO.depth), V(-W / 2, y0, -COLO.depth), V(-W / 2, yt, -COLO.depth), V(W / 2, yt, -COLO.depth)), 'trav', '#c8b898');
          bk.add(quad(V(-W / 2, y0, -COLO.depth), V(W / 2, y0, -COLO.depth), V(W / 2, y0, -COLO.inner), V(-W / 2, y0, -COLO.inner)), 'brick', '#b08060');
          bendOnEllipse(bk, e, sC(j));
          k.take(bk);
        }
      }
      if (!intact) {
        // the broken side: ring 2 (5.6 m in) is the outer wall now, two or three tiers and a ragged top;
        // stumps of the lost outer ring mark its line
        const nT = ring2Tiers(j);
        for (let t = 0; t < nT; t++) {
          const bk = new Kit(), y0 = yT[t], h = yT[t + 1] - y0, yF = y0 + h - 0.6;
          const fc = t === 0 ? 'trav' : 'tuff', rv = t === 0 ? 'travPit' : 'brick';
          openingBay(bk, W, y0, yF, hole0(t, y0), 2.0, { face: fc, reveal: rv, back: 'dark' }, '#ffffff', 1, 3.0);
          bk.add(boxFaces(W, 0.6, 0.35, '+y-y+z', 0, yF, 0.175), fc, '#efe6d4');
          bk.apply(M4().makeTranslation(0, 0, -COLO.ring2));
          bendOnEllipse(bk, e, sC(j));
          k.take(bk);
        }
        const bk = new Kit(), yt = yT[nT], r0 = ragged(j), r1 = ragged(j + 1);
        bk.add(quad(V(-W / 2, yt, 0), V(W / 2, yt, 0), V(W / 2, yt + r1, 0), V(-W / 2, yt + r0, 0)), 'brick', '#c08868');
        bk.add(quad(V(-W / 2, yt + r0, 0), V(W / 2, yt + r1, 0), V(W / 2, yt + r1 * 0.7, -2.0), V(-W / 2, yt + r0 * 0.7, -2.0)), 'brick', '#a87050');
        bk.apply(M4().makeTranslation(0, 0, -COLO.ring2));
        if (!valadier) { const hs = 0.6 + 2.2 * hash(j * 3.1); bk.add(boxFaces(2.4, hs, 2.4, '+x-x+y+z-z', -W / 2, 0, -1.2), 'trav', '#e0d4bc'); }
        bendOnEllipse(bk, e, sC(j));
        k.take(bk);
      }
    }
    // the Stern buttress (1807): a sloping brick wedge propping the east end of the intact ring
    {
      const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 47.95), new THREE.Vector2(3, 47.95), new THREE.Vector2(24, 5), new THREE.Vector2(24, 0)]);
      const bk = new Kit().add(slab(sh, 8.6, 1).translate(0, 0, -3.5), 'brick', '#c98a62');
      // finer along x so it bends with the ellipse
      bendOnEllipse(bk, e, COLO.intact[1] * W);
      k.take(bk);
    }
  } else {
    // LOD1 / LOD2: one painted quad per bay and tier (the atlas's arcade and attic cells hold the arch,
    // the half column and the dark hole); coarser bays for LOD2
    const step = lod === 1 ? 1 : 2;
    for (let j = 0; j < bays; j += step) {
      const intact = isIntact(j);
      const s0 = j * W, w = W * step;
      const bk = new Kit();
      if (intact) {
        const rows = lod === 1 ? [0, 1, 2, 3] : [0, 3];
        for (const t of rows) {
          const y0 = yT[t], y1 = lod === 1 ? yT[t + 1] : (t === 0 ? yT[3] : yT[4]);
          bk.add(quad(V(0, y0, 0), V(w, y0, 0), V(w, y1, 0), V(0, y1, 0)), t === 3 ? 'attic' : 'arcade');
        }
        bk.add(quad(V(0, yT[4], 0), V(w, yT[4], 0), V(w, yT[4], -COLO.inner), V(0, yT[4], -COLO.inner)), 'trav', '#d8cbb0');
        bk.add(quad(V(w, yT[3], -COLO.inner), V(0, yT[3], -COLO.inner), V(0, yT[4], -COLO.inner), V(w, yT[4], -COLO.inner)), 'trav', '#c8b898');
        if (lod === 1) for (const t of [1, 2, 3]) bk.add(boxFaces(w, 0.8, 0.6, '+z+y', w / 2, yT[t] - 0.8, 0.3), 'trav', '#f6f0e4');
      } else {
        const top = ring2Top(j);
        const rows = lod === 1 ? Array.from({ length: ring2Tiers(j) }, (_, t) => t) : [0];
        for (const t of rows) {
          const y0 = yT[t], y1 = lod === 1 ? yT[t + 1] : top;
          bk.add(quad(V(0, y0, -COLO.ring2), V(w, y0, -COLO.ring2), V(w, y1, -COLO.ring2), V(0, y1, -COLO.ring2)), 'arcadeBrick');
        }
        if (lod === 1) bk.add(quad(V(0, yT[ring2Tiers(j)], -COLO.ring2), V(w, yT[ring2Tiers(j)], -COLO.ring2), V(w, top, -COLO.ring2), V(0, top, -COLO.ring2)), 'brick', '#c08868');
      }
      bendOnEllipse(bk, e, s0);
      k.take(bk);
    }
    if (lod === 1) {
      const sh = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(0, 47.95), new THREE.Vector2(3, 47.95), new THREE.Vector2(24, 5), new THREE.Vector2(24, 0)]);
      const bk = new Kit().add(slab(sh, 8.6, 1).translate(0, 0, -3.5), 'brick', '#c98a62');
      bendOnEllipse(bk, e, COLO.intact[1] * W);
      k.take(bk);
    }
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
    for (let j = 0; j < bays; j += 2) {
      const s = j * W, top = Math.min(topAt(s), yT[3]);
      const o0 = ptAt(s, COLO.inner, top), o1 = ptAt(s, COLO.podium - 4, 6.5);
      const up = V(0, 1.8, 0);
      k.add(quad(o0, o1, o1.clone().add(up), o0.clone().add(up)), 'brick', '#b57050');
    }
  }
  // arena: the podium wall down into the hypogeum, its floor, and (LOD0) the parallel walls of the
  // hypogeum plus the modern timber platform over its east end
  const nA = lod === 0 ? 80 : lod === 1 ? 32 : 16;
  const pod = Array.from({ length: nA }, (_, i) => ptAt((i / nA) * P, COLO.podium, 4.5));
  const podB = pod.map((p) => V(p.x, lod === 2 ? 0 : -6, p.z));
  k.add(grid([podB, pod], true), 'trav', '#cbb898');
  const floorY = lod === 2 ? 0 : -6;
  k.add(fan([V(0, floorY, 0), ...podB, podB[0]]), lod === 2 ? 'sand' : 'hypo');
  if (lod === 0) {
    const A = a - COLO.podium, B = b - COLO.podium;
    for (const zz of [-16, -12.5, -9, -5.5, -2, 2, 5.5, 9, 12.5, 16]) {
      const half = A * Math.sqrt(Math.max(0, 1 - (zz / B) ** 2)) - 3;
      if (half > 4) k.add(tubeBox(half * 2, 5.6, 0.9, 0, -6, zz), 'brick', '#a06848');
    }
    // the timber platform over the east third of the arena
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 12; i++) { const t = -0.95 + (1.9 * i) / 12; pts.push(V(A * Math.cos(t), 0.4, B * Math.sin(t))); }
    pts.push(V(A * Math.cos(0.95) - 0.1, 0.4, B * Math.sin(0.95)));
    k.add(fan([V(A * 0.72, 0.4, 0), ...pts.reverse()]), 'timber', '#b08860');
  }
  return k;
}

// =====================================================================================
// The Vittoriano (Monument to Victor Emmanuel II). Local frame: x east, z south; the front faces
// -z (north, onto Piazza Venezia); footprint x +-68, z +-66; y from the piazza.
// =====================================================================================
export const VITT = { w: 136, d: 132 };

function horse(k: Kit, x: number, y: number, z: number, s: number, cell: string, tint = '#ffffff', rearing = false) {
  const hk = new Kit();
  hk.add(sbox(2.6, 3.0, 7.6, 0, 4.2, 0), cell, tint);
  for (const [lx, lz] of [[-0.8, -2.9], [0.8, -2.9], [-0.8, 2.9], [0.8, 2.9]]) {
    const g = sbox(0.7, 4.4, 0.7, lx, 0, lz);
    if (rearing && lz < 0) g.translate(0, 0, -lz).rotateX(1.0).translate(0, 2.2, lz);
    hk.add(g, cell, tint);
  }
  hk.add(sbox(1.4, 3.8, 1.9).rotateX(-0.55).translate(0, 5.6, -3.3), cell, tint);
  hk.add(sbox(1.1, 1.3, 3.0).rotateX(0.5).translate(0, 8.4, -4.9), cell, tint);
  hk.add(sbox(0.5, 3.0, 0.6).rotateX(0.35).translate(0, 3.0, 4.0), cell, tint);
  if (rearing) hk.apply(M4().makeRotationX(-0.35));
  hk.place(x, y, z, 0, s);
  k.take(hk);
}
function figure(k: Kit, x: number, y: number, z: number, h: number, cell: string, tint = '#ffffff', seg = 5) {
  k.add(cyl(h * 0.11, h * 0.16, h * 0.82, seg, x, y, z, true), cell, tint);
  k.add(sbox(h * 0.16, h * 0.18, h * 0.16, x, y + h * 0.82, z), cell, tint);
}

export function vittoriano(lod: Lod): Kit {
  const k = new Kit('vittoriano' + lod);
  const Mb = 'marble', T = '#ffffff', Tsh = '#ebe6dc';
  // the base: forecourt, the rusticated side blocks and their fountains
  blk(k, -68, 68, -66, -58, 0, 1.4, 'rustic', T, '+x-x+y-z');
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -68 : 22, x1 = sx < 0 ? -22 : 68;
    blk(k, x0, x1, -60, -28, 0, 11, 'rustic');
    // the Adriatic (east) and Tyrrhenian (west) fountains: a half basin against the base wall and a
    // sculpture group (generic massing)
    const fx = sx * 46;
    k.add(cyl(8, 8, 1.2, lod === 0 ? 12 : 6, fx, 1.4, -60, true, Math.PI / 2, Math.PI), Mb, Tsh);
    k.add(fan([V(fx, 2.3, -60), ...Array.from({ length: 9 }, (_, i) => { const t = Math.PI / 2 + (Math.PI * i) / 8; return V(fx + 7.8 * Math.sin(t), 2.3, -60 + 7.8 * Math.cos(t)); })]), 'water');
    if (lod === 0) { figure(k, fx, 2.4, -61.5, 6, Mb, '#e4dfd4', 6); figure(k, fx - 2.4, 2.4, -61, 4.5, Mb, '#e4dfd4', 5); figure(k, fx + 2.4, 2.4, -61, 4.5, Mb, '#e4dfd4', 5); }
    // gilded bronze groups on pedestals flanking the foot of the stair
    blk(k, sx * 25.5 - 3, sx * 25.5 + 3, -66, -59, 1.4, 6.4, Mb);
    if (lod === 0) { figure(k, sx * 25.5, 6.4, -62.5, 5.5, 'gilt'); figure(k, sx * 25.5 + sx * 1.4, 6.4, -61.5, 4.2, 'gilt'); }
    else k.add(cone(2, 5, 4, sx * 25.5, 6.4, -62.5), 'gilt');
  }
  // the main stair, the terrace of the Altare della Patria and the altar wall
  if (lod === 0) k.add(stair(44, 9.6, 30, 30, 0, 1.4, -58, false), Mb);
  else k.add(quad(V(-22, 1.4, -58), V(22, 1.4, -58), V(22, 11, -28), V(-22, 11, -28)), 'stairs');
  blk(k, -68, 68, -28, -14, 0, 11, Mb, T, '+x-x+y');
  blk(k, -30, 30, -16, -14, 11, 22, 'frieze');
  k.add(quad(V(-4.5, 12.4, -16.05), V(4.5, 12.4, -16.05), V(4.5, 21.2, -16.05), V(-4.5, 21.2, -16.05)), 'gilt', T, 0.4);
  figure(k, 0, 12.4, -17, 5.5, Mb, '#f4f1ea', lod === 0 ? 6 : 4);
  k.add(boxFaces(62, 0.9, 2.2, '+x-x+y-y-z', 0, 21.4, -15), Mb);
  for (const sx of [-1, 1]) {
    if (lod === 0) k.add(stair(12, 11, 14, 22, sx * 36, 11, -28), Mb);
    else k.add(quad(V(sx * 36 - 6, 11, -28), V(sx * 36 + 6, 11, -28), V(sx * 36 + 6, 22, -14), V(sx * 36 - 6, 22, -14)), 'stairs');
    blk(k, sx < 0 ? -68 : 42, sx < 0 ? -42 : 68, -28, -14, 11, 22, Mb);
  }
  // terrace two: the equestrian monument on its pedestal
  blk(k, -68, 68, -14, 14, 0, 22, Mb, T, '+x-x+y');
  blk(k, -5.5, 5.5, -8.5, 8.5, 22, 31, 'frieze');
  k.add(boxFaces(12.4, 0.8, 18.4, '+x-x+y-y+z-z', 0, 31, 0), Mb);
  if (lod === 0) {
    horse(k, 0, 31.8, 0, 1.15, 'bronze');
    k.add(cyl(1.04, 1.27, 3.45, 6, 0, 39.16, 0.7, true), 'bronze');
    k.add(sbox(1.04, 1.27, 1.04, 0, 42.6, 0.7), 'bronze');
  } else {
    k.add(sbox(3.0, 11.0, 8.8, 0, 31.8, 0), 'bronze');
  }
  // the two flights up to the portico level (43 m) either side of the statue, the podium wall
  // behind it, and the propylaea's tall basements
  for (const sx of [-1, 1]) {
    if (lod === 0) k.add(stair(16, 21, 38, 24, sx * 32, 22, -14), Mb);
    else k.add(quad(V(sx * 32 - 8, 22, -14), V(sx * 32 + 8, 22, -14), V(sx * 32 + 8, 43, 24), V(sx * 32 - 8, 43, 24)), 'stairs');
    blk(k, sx < 0 ? -68 : 40, sx < 0 ? -40 : 68, -14, 24, 22, 43, Mb, T, '+x-x+y-z');
  }
  blk(k, -24, 24, 14, 24, 22, 43, Mb, T, '+x-x+y-z');
  k.add(boxFaces(48, 1.6, 0.6, '+y-y-z', 0, 36, 13.7), 'frieze', '#f6f2e8');
  blk(k, -68, 68, 14, 24, 0, 22, Mb, T, '+x-x');
  blk(k, -68, 68, 24, 40, 0, 43, Mb, T, '+x-x+y');
  // the curved portico: 16 Corinthian columns 15 m tall on a concave arc, its entablature, the attic
  // with 16 statues, the coffered ceiling and the back wall
  const R = 164.3, cz = 31 - R, phiMax = Math.asin(44 / R);
  const at = (phi: number, r: number, y: number) => V(r * Math.sin(phi), y, cz + r * Math.cos(phi));
  const nPh = lod === 0 ? 16 : 6;
  const arc = (r: number, y: number) => Array.from({ length: nPh + 1 }, (_, i) => at(-phiMax - 0.02 + ((2 * phiMax + 0.04) * i) / nPh, r, y));
  for (let i = 0; i < 16; i++) {
    const phi = -phiMax + (2 * phiMax * i) / 15, p = at(phi, R, 43);
    if (lod === 0) column(k, 15, 1.6, 10, p.x, 43, p.z, Mb, T, 'corinthian');
    else k.add(tubeBox(1.5, 15, 1.5, p.x, 43, p.z), Mb);
    if (lod === 0) figure(k, p.x, 61, p.z - 1.6, 4.2, Mb, '#f0ece2', 5);
  }
  k.add(grid([arc(R - 1, 58), arc(R - 1, 61.2)]), Mb);
  k.add(grid([arc(R - 1, 58), arc(R + 7, 58)]), 'coffer');
  k.add(grid([arc(R - 0.6, 61.2), arc(R - 0.6, 67)]), 'frieze', '#f6f2e8');
  k.add(grid([arc(R - 0.6, 67), arc(R + 7.5, 67)]), Mb, '#d8d2c6');
  k.add(grid([arc(R + 7, 43), arc(R + 7, 58)]), 'window', '#f0ece4');
  // the two propylaea, each a portico of four columns under a heavy attic carrying a bronze quadriga
  for (const sx of [-1, 1]) {
    const xa = sx < 0 ? -64 : 44, xb = sx < 0 ? -44 : 64, xm = (xa + xb) / 2;
    for (let i = 0; i < 4; i++) {
      const x = xa + 2 + (i * (xb - xa - 4)) / 3;
      if (lod === 0) column(k, 15, 1.6, 10, x, 43, 22.5, Mb, T, 'corinthian');
      else k.add(tubeBox(1.5, 15, 1.5, x, 43, 22.5), Mb);
    }
    blk(k, xa, xa + 1.5, 24, 42, 43, 58, Mb, Tsh);
    blk(k, xb - 1.5, xb, 24, 42, 43, 58, Mb, Tsh);
    blk(k, xa + 1.5, xb - 1.5, 40, 42, 43, 58, Mb, '#d9d3c8', '-z');
    k.add(quad(V(xa, 58, 21.4), V(xb, 58, 21.4), V(xb, 58, 42), V(xa, 58, 42)), 'coffer');
    blk(k, xa - 0.6, xb + 0.6, 21.4, 42.4, 58, 61.4, Mb);
    blk(k, xa, xb, 22, 42, 61.4, 69, 'frieze', '#f6f2e8');
    blk(k, xm - 5, xm + 5, 27, 37, 69, 71, Mb);
    if (lod === 0) {
      for (const hx of [-2.7, -0.9, 0.9, 2.7]) horse(k, xm + hx, 71, 29.6, 0.62, 'bronze', '#ffffff', true);
      k.add(sbox(3.2, 2.2, 2.6, xm, 71.6, 33.2), 'gilt');
      figure(k, xm, 73.8, 33.4, 5.2, 'gilt');
      k.add(sbox(0.5, 3.2, 0.5, xm + 1.2, 77.6, 33.4), 'gilt');
    } else {
      k.add(sbox(7.4, 4.6, 6.4, xm, 71, 31.5), 'bronze');
      k.add(sbox(1.6, 6.4, 1.6, xm, 71, 33.4), 'gilt');
    }
  }
  // the museum block behind, its flanks
  blk(k, -68, 68, 40, 66, 0, 62, Mb, '#efe9dd', '+x-x+y+z');
  return k;
}

// =====================================================================================
// The Arcus Neroniani over Via di San Gregorio, in WORLD coordinates (the piers stand on the
// ground). The road arch (26 m along the axis, 25.6 m square to the road) is a rusticated
// travertine gate block with an attic and the twin specus; the arcade is brick.
// =====================================================================================
export const AQ = { cx: 440, cz: 660, rot: -0.18, roadY: 14.5, spring: 19.2, r: 13, half: 150, bay: 8, span: 5.4, top: 44.5, gateHalf: 17.4 };

export function aqueduct(groundAt: (x: number, z: number) => number, lod: Lod): Kit {
  const k = new Kit('aqueduct' + lod);
  const yaw = -AQ.rot;
  const A: [number, number] = [Math.cos(AQ.rot), Math.sin(AQ.rot)], N: [number, number] = [-Math.sin(AQ.rot), Math.cos(AQ.rot)];
  const world = (u: number, w: number) => [AQ.cx + A[0] * u + N[0] * w, AQ.cz + A[1] * u + N[1] * w] as [number, number];
  const gl = (u: number) => {
    let m = Infinity;
    for (const w of [-1.6, 1.6]) for (const du of [-2.7, 0, 2.7]) { const [x, z] = world(u + du, w); m = Math.min(m, groundAt(x, z)); }
    return m;
  };
  const both = (bk: Kit, depth: number) => {
    // a front face built at z = 0 (facing +z) moved to +depth/2, and its copy turned round to -depth/2
    const back = bk.clone();
    back.apply(M4().makeRotationY(Math.PI));
    bk.apply(M4().makeTranslation(0, 0, depth / 2));
    back.apply(M4().makeTranslation(0, 0, -depth / 2));
    return bk.take(back);
  };
  const local = new Kit();
  // ---- the road arch
  {
    const y0 = AQ.roadY - 0.6, yA = 33.8, D = 7;
    const g = new Kit();
    openingBay(g, AQ.gateHalf * 2, y0, yA, archOutline(AQ.r * 2, y0, AQ.spring, lod === 0 ? 16 : 8), 0, { face: 'rustic', reveal: 'trav' }, '#ffffff', 0, 0);
    // drop the zero-depth reveal; the full-depth soffit comes next
    g.parts.pop();
    both(g, D);
    g.add(reveal(archOutline(AQ.r * 2, y0, AQ.spring, lod === 0 ? 16 : 8), D / 2, -D / 2), 'trav', '#d8ccb4', 0.6);
    // impost string course, the attic with its two plain panels, the twin specus
    g.add(boxFaces(AQ.gateHalf * 2 + 1, 0.8, D + 1, '+x-x+y-y+z-z', 0, 33.8, 0), 'trav', '#f0e6d2');
    blk(g, -AQ.gateHalf, AQ.gateHalf, -D / 2 + 0.3, D / 2 - 0.3, 34.6, 40.5, 'trav');
    g.add(boxFaces(AQ.gateHalf * 2 + 0.8, 0.6, D + 0.2, '+x-x+y-y+z-z', 0, 40.5, 0), 'trav', '#f0e6d2');
    blk(g, -AQ.gateHalf, AQ.gateHalf, -2.0, 2.0, 41.1, 44.5, 'tuff', '#ffffff', '+x-x+y+z-z');
    for (const sx of [-1, 1]) for (const pz of [-D / 2, D / 2]) {
      // flat pilasters framing the arch on both faces
      g.add(boxFaces(2.2, AQ.spring - y0 + 12.5, 0.5, '+x-x+z-z+y', sx * (AQ.r + 2.2), y0, pz), 'rustic', '#ece2cc');
    }
    local.take(g);
  }
  // ---- the brick arcade, both ways from the gate
  for (const sx of [-1, 1]) {
    for (let n = 0; ; n++) {
      const uc = sx * (AQ.gateHalf + AQ.bay / 2 + AQ.bay * n);
      if (Math.abs(uc) + AQ.bay / 2 > AQ.half) break;
      const y0 = Math.min(gl(uc), AQ.roadY + 10) - 1.0, ys = 36.3;
      const bk = new Kit();
      if (ys - y0 > 3) {
        openingBay(bk, AQ.bay, y0, 40.5, archOutline(AQ.span, y0, ys, lod === 0 ? 8 : 3), 0, { face: 'brick', reveal: 'brickDark' }, '#ffffff', 0, 0);
        bk.parts.pop();
        both(bk, 3.2);
        bk.add(reveal(archOutline(AQ.span, y0, ys, lod === 0 ? 8 : 3), 1.6, -1.6), 'brickDark');
        if (lod === 0 && ys - y0 > 14) bk.add(boxFaces(2.9, 0.5, 3.7, '+x-x+y-y+z-z', -AQ.bay / 2, 27, 0), 'trav', '#e0d0b0');
      } else {
        bk.add(face([[-AQ.bay / 2, y0], [AQ.bay / 2, y0], [AQ.bay / 2, 40.5], [-AQ.bay / 2, 40.5]]), 'brick');
        both(bk, 3.2);
      }
      // the specus: a brick channel with a tuff lid
      blk(bk, -AQ.bay / 2, AQ.bay / 2, -1.8, 1.8, 40.5, 44.5, 'brick', '#c07850', '+y+z-z');
      bk.apply(M4().makeTranslation(uc, 0, 0));
      local.take(bk);
    }
    // the cut ends
    const ue = sx * (AQ.gateHalf + AQ.bay * Math.floor((AQ.half - AQ.gateHalf) / AQ.bay));
    local.add(boxFaces(0.01, 44.5 - (gl(ue) - 1), 3.6, sx < 0 ? '-x' : '+x', ue, gl(ue) - 1, 0), 'brickDark');
  }
  local.place(AQ.cx, 0, AQ.cz, yaw);
  return k.take(local);
}

// =====================================================================================
// The Arch of Constantine. Local frame: x across the arch (25.9 m), z through the passages; y up.
// =====================================================================================
export function archConstantine(lod: Lod): Kit {
  const k = new Kit('arch' + lod);
  const D = 7.4, H = 14.6, Wd = 25.9, segC = lod === 0 ? 10 : 5, segS = lod === 0 ? 8 : 4;
  const arches: { x: number; w: number; ys: number; seg: number }[] = [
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
  for (const a of arches) k.add(reveal(archOutline(a.w, 0, a.ys, a.seg).map(([x, y]) => [x + a.x, y] as [number, number]), D / 2, -D / 2), 'marble', '#cfc6b4', 0.4);
  k.add(boxFaces(0.01, H, D, '+x', Wd / 2, 0, 0), 'marble', '#e4ddd0');
  k.add(boxFaces(0.01, H, D, '-x', -Wd / 2, 0, 0), 'marble', '#e4ddd0');
  k.add(boxFaces(Wd + 1.2, 0.8, D + 1.2, '+x-x+y-y+z-z', 0, H - 0.4, 0), 'marble', '#f4efe6');
  blk(k, -Wd / 2 + 0.3, Wd / 2 - 0.3, -D / 2 + 0.2, D / 2 - 0.2, H + 0.4, 20.4, 'frieze', '#efe9dd', '+x-x+z-z', 0.5);
  k.add(boxFaces(Wd + 0.4, 0.6, D + 0.4, '+x-x+y-y+z-z', 0, 20.4, 0), 'marble', '#f4efe6');
  // the plain central panel of the attic (the real one carries the dedication; ours stays blank)
  for (const pz of [D / 2 - 0.15, -D / 2 + 0.15]) k.add(boxFaces(8.4, 4.4, 0.2, pz > 0 ? '+z+x-x+y' : '-z+x-x+y', 0, H + 1.2, pz), 'marble', '#f8f4ec');
  // four free-standing columns of yellow marble on each face, on pedestals, each under a ressaut
  // and carrying a standing figure in front of the attic
  for (const pz of [D / 2 + 1.25, -D / 2 - 1.25]) for (const x of [-11.38, -4.85, 4.85, 11.38]) {
    k.add(boxFaces(2.1, 3.2, 2.3, '+x-x+y+z-z', x, 0, pz), 'marble', '#e8e1d2');
    if (lod === 0) column(k, 10.2, 1.05, 8, x, 3.2, pz, 'marble', '#e0c98a', 'corinthian');
    else k.add(tubeBox(1.0, 10.2, 1.0, x, 3.2, pz), 'marble', '#e0c98a');
    k.add(boxFaces(2.0, 1.2, 2.4, '+x-x+y-y+z-z', x, 13.4, pz * 0.93), 'marble', '#f4efe6');
    if (lod === 0) figure(k, x, H + 0.4, pz * 0.9, 3.4, 'marble', '#d8d0d8', 5);
  }
  // the roundels over the side arches
  if (lod === 0) for (const pz of [D / 2 + 0.05, -D / 2 - 0.05]) for (const x of [-8.13, 8.13]) {
    const g = new THREE.CircleGeometry(1.2, 10).translate(x, 9.6, 0);
    if (pz < 0) g.rotateY(Math.PI).translate(0, 0, 0);
    k.add(g.translate(0, 0, pz < 0 ? -pz * -1 : pz), 'frieze', '#e6ddcc');
  }
  return k;
}

// =====================================================================================
// Trajan's Column: pedestal, torus base, a 3.7 m shaft with the spiral frieze (painted), the
// Tuscan capital and a bronze figure on top. Total 38 m.
// =====================================================================================
export function trajanColumn(lod: Lod): Kit {
  const k = new Kit('column' + lod), seg = lod === 0 ? 16 : 8;
  blk(k, -2.8, 2.8, -2.8, 2.8, 0, 5.4, 'frieze', '#ece4d4', '+x-x+y+z-z');
  k.add(boxFaces(6.2, 0.5, 6.2, '+x-x+y-y+z-z', 0, 5.4, 0), 'trav', '#f0e8d8');
  k.add(lathe([[2.35, 5.9], [2.4, 6.3], [2.1, 6.8], [1.9, 7.0]], seg), 'marble', '#efe8da');
  // the shaft with a slight entasis; the frieze's spiral band is in the atlas cell (23 turns)
  k.add(lathe([[1.9, 7.0], [1.86, 15], [1.8, 24], [1.68, 33.2]], seg), 'frieze', '#ece4d4');
  k.add(lathe([[1.68, 33.2], [1.95, 33.8], [2.1, 34.3]], seg), 'marble', '#efe8da');
  k.add(boxFaces(4.3, 0.6, 4.3, '+x-x+y-y+z-z', 0, 34.3, 0), 'marble', '#efe8da');
  k.add(cyl(0.9, 1.0, 0.9, seg / 2, 0, 34.9, 0, false), 'marble', '#efe8da');
  if (lod === 0) figure(k, 0, 35.8, 0, 3.6, 'bronze', '#ffffff', 6);
  else k.add(cone(0.5, 3.6, 4, 0, 35.8, 0), 'bronze');
  return k;
}

// =====================================================================================
// St Peter's, far LOD only (1.8-2.5 km): the drum, the raised dome with its lead ribs painted,
// the lantern, the two minor cupolas, the nave and the facade block. Local x east (the facade
// faces +x), origin under the dome.
// =====================================================================================
export function stPeters(): Kit {
  const k = new Kit('stpeters'), seg = 24;
  k.add(lathe([[26, 44], [26, 50], [25, 50.5], [25, 66], [24, 66.5], [24, 72.5], [22, 73]], seg), 'drum', '#f0e6d2');
  const dome: [number, number][] = [];
  for (let i = 0; i <= 8; i++) { const t = (i / 8) * (Math.PI / 2); dome.push([21.8 * Math.cos(t) * (1 - 0.18 * Math.sin(t)) + 4.4 * Math.sin(t) ** 3 * 0.0, 73 + 34 * Math.sin(t) ** 1.08]); }
  dome[dome.length - 1][0] = 4.4;
  k.add(lathe(dome, seg), 'lead');
  k.add(lathe([[4.4, 107], [4.6, 108], [4.6, 117], [4.2, 117.5], [3.2, 121], [1.2, 126.5], [1.0, 128.8]], 12), 'drum', '#f0e6d2');
  k.add(sphere(1.25, 8, 5, 0, 130, 0), 'gilt');
  k.add(sbox(0.35, 5.2, 0.35, 0, 131, 0), 'gilt');
  k.add(sbox(2.4, 0.35, 0.35, 0, 134.2, 0), 'gilt');
  // the crossing, transepts and apse
  blk(k, -30, 30, -30, 30, 0, 46, 'trav', '#e9dcc0', '+x-x+y+z-z');
  blk(k, -28, 28, -72, -30, 0, 44, 'trav', '#e9dcc0', '+x-x+y+z-z');
  blk(k, -28, 28, 30, 72, 0, 44, 'trav', '#e9dcc0', '+x-x+y+z-z');
  k.add(cyl(28, 28, 44, 10, -30, 0, 0, true, Math.PI, Math.PI), 'trav', '#e2d4b8');
  for (const sz of [-1, 1]) {
    k.add(lathe([[7, 46], [7, 56], [6.2, 57], [4.8, 63], [1.2, 66.5]], 10, 40, 0, sz * 40), 'lead');
    k.add(cyl(0.6, 0.9, 4, 6, 40, 66.5, sz * 40, true), 'trav');
  }
  // the nave to the facade, the facade with its attic of statues (a serrated strip)
  blk(k, 30, 118, -29, 29, 0, 44, 'trav', '#e9dcc0', '+x-x+y+z-z');
  k.add(gableRoof(88, 58, 7, 74, 44, 0, 0), 'lead');
  blk(k, 118, 124, -58, 58, 0, 46, 'facade', '#efe4cc', '+x-x+y+z-z', 0.6);
  for (let i = 0; i < 13; i++) k.add(sbox(1.2, 5.6, 1.2, 121, 46, -36 + i * 6), 'trav', '#e6dcc6');
  for (const sz of [-1, 1]) blk(k, 118, 124, sz < 0 ? -66 : 58, sz < 0 ? -58 : 66, 0, 52, 'trav', '#e9dcc0');
  return k;
}

// =====================================================================================
// The umbrella pine (Pinus pinea): a tall bare trunk, leaning, forking near the top into a flat,
// broad crown of flattened clumps. Scenery kind 'pine' (Rome replaces the game's stonePine).
// =====================================================================================
export function umbrellaPine(lod: 0 | 1, v = 0): Kit {
  const k = new Kit('pine' + lod), lean = 0.08 + 0.06 * hash(v);
  const H = 14.5 + 3 * hash(v + 3);
  k.add(cyl(0.28, 0.42, H - 2.5, lod === 0 ? 6 : 4, 0, 0, 0, true).rotateZ(lean), 'bark');
  const top = V(-Math.sin(lean) * (H - 2.5), (H - 2.5) * Math.cos(lean), 0);
  if (lod === 0) {
    for (const [dx, dz] of [[-2.6, 1.2], [2.2, -1.6], [0.4, 2.4]]) {
      const g = cyl(0.12, 0.22, 3.6, 4, 0, 0, 0, true);
      g.lookAt(V(dx, 3, dz));
      k.add(g.rotateX(Math.PI / 2).translate(top.x, top.y - 0.6, top.z), 'bark');
    }
    const clumps: [number, number, number, number][] = [[0, 0, 0, 6.2], [-3.8, -0.3, 1.6, 3.6], [3.6, 0.2, -1.8, 3.8], [0.6, 0.4, 3.9, 3.4], [-1.2, 0.5, -3.6, 3.2]];
    for (const [cx, cy, cz, r] of clumps) {
      const g = sphere(r, 9, 4, 0, 0, 0);
      g.scale(1, 0.36, 1).translate(top.x + cx, top.y + 1.4 + cy, top.z + cz);
      k.add(g, cx === 0 && cz === 0 ? 'green' : 'greenDark');
    }
  } else {
    const g = sphere(7.4, 7, 3, 0, 0, 0);
    g.scale(1, 0.32, 1).translate(top.x, top.y + 1.4, top.z);
    k.add(g, 'green');
  }
  return k;
}

// =====================================================================================
// The palazzo (instanced, two variants): rusticated ground floor with arched shop doors, three
// storeys of windows with green shutters (painted), a deep cornice, a terracotta hip roof and (B)
// an altana roof loggia. 24 x 18 m, 19 m to the cornice. Tint per instance from the palette.
// =====================================================================================
export function palazzo(variant: 'A' | 'B', lod: 0 | 1): Kit {
  const k = new Kit('palazzo' + variant + lod);
  const w = variant === 'A' ? 24 : 20, d = 18, h = 19;
  k.add(tubeBox(w, 4.4, d), 'rustic', '#ffffff');
  k.add(tubeBox(w, h - 4.4, d, 0, 4.4, 0), 'stucco', '#ffffff');
  if (lod === 0) {
    k.add(boxFaces(w + 0.4, 0.35, d + 0.4, '+x-x+y-y+z-z', 0, 4.4, 0), 'trav', '#e8dcc4');
    k.add(boxFaces(w + 0.3, 0.25, d + 0.3, '+x-x+y-y+z-z', 0, 8.6, 0), 'trav', '#e8dcc4');
    k.add(boxFaces(4.2, 0.25, 1.1, '+x-x+y-y+z', 0, 8.9, d / 2 + 0.55), 'iron');
  }
  k.add(boxFaces(w + 1.6, 1.1, d + 1.6, '+x-x-y+z-z', 0, h - 1.1, 0), 'trav', '#efe4cc');
  k.add(hipRoof(w + 1.6, d + 1.6, 3.4, 0, h, 0), 'tiles');
  if (variant === 'B') {
    k.add(tubeBox(6, 3, 5, w / 4, h + 1.4, 0), 'stucco', '#ffffff');
    k.add(hipRoof(6.8, 5.8, 1.4, w / 4, h + 4.4, 0), 'tiles');
  }
  return k;
}
