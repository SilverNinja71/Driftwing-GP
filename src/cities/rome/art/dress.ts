// The ramp dress (P4; CITY.md 5.3 "Ramp dress", LANDMARKS 4.4): set dressing BESIDE the corridor,
// never on it, placed along the circuit's own Track (both routes share the road there):
//   R0  a travertine threshold of low blocks both sides at circuit s 170-200 (a G2 part);
//   R1  crimson cloths (ivory border, a thin gold fringe) on the aqueduct's road-arch piers (G4);
//   R2  a travertine threshold at sprint s 276-296 = circuit s 1879-1899 (G4);
//   R3  restoration scaffolding (timber, green mesh) marking the lip at circuit s 2263, both sides (G5).
// About 1k triangles in all. Every quad is ordered so its normal faces out (romeStone is FrontSide).

import * as THREE from 'three';
import type { GroupPart, PartContext } from './groups';
import { Kit, V, boxFaces, grid, kitGeometry } from './geo';
import { Track } from '../../../world/track';
import { anello } from '../routes';
import { SPRINT_SHIFT } from '../places';
import { AQ, AQ_R, skewToWorld, wallX, wallZ, floorUp, floorDown } from './g4';

type Lod = 0 | 1 | 2;

/** Where each dress item stands (circuit s; lateral offsets from the centre line, metres). */
export const DRESS = {
  r0: { from: 170, to: 200 },
  r2: { from: 276 + SPRINT_SHIFT, to: 296 + SPRINT_SHIFT },
  /** thresholds: a plinth from `inner` to `outer` out, past the stone barrier's back (wall + 0.6) */
  threshold: { inner: 10.9, outer: 12.7, blocks: 5 },
  r3: { s: 2263, half: 2.6, lift: 2.2, lifts: 3, top: 7.4 },
  /** scaffold depth (inner, outer) by side: the river side (left) is narrow, on the embankment's top */
  r3Side: { right: [10.9, 12.8], left: [10.8, 11.5] } as Record<'right' | 'left', [number, number]>,
  /** the cloths on the piers' faces (skew frame X, y) */
  cloth: { x0: AQ_R + 0.4, x1: AQ_R + 4.2, top: 33.2, bottom: 22.0, border: 0.35, fringe: 0.25, off: 0.32 },
};
export const CLOTH = { crimson: '#7A1F1F', ivory: '#EFE6D2', gold: '#D9A441' };

let cached: Track | null = null;
/** the circuit's Track: the one in hand when it is the circuit, else one built once */
export function anelloTrack(ctx?: PartContext): Track {
  if (ctx?.track?.def?.id === 'rome-anello') return ctx.track;
  return (cached ??= new Track(anello()));
}

interface Frame { x: number; y: number; z: number; rx: number; rz: number; yaw: number }
function frameAt(t: Track, s: number): Frame {
  const i = t.idx(Math.round(s / t.ds));
  const rx = t.rx[i], rz = t.rz[i];
  // local +z along the road (tx, tz) = (rz, -rx); Kit.place's yaw turns local +z to (sin, cos)
  return { x: t.x[i], y: t.y[i], z: t.z[i], rx, rz, yaw: Math.atan2(rz, -rx) };
}
const at = (f: Frame, lat: number) => [f.x + f.rx * lat, f.z + f.rz * lat] as const;

/** the cloth cells take a cloth's roughness */
function cloth(k: Kit, g: THREE.BufferGeometry, tint: string) {
  k.add(g, 'white', tint);
  k.parts[k.parts.length - 1].rm = [0.95, 0];
}

// ---------- R0 and R2: travertine thresholds ----------
function threshold(t: Track, from: number, to: number, lod: Lod): Kit {
  const out = new Kit('threshold');
  const T = DRESS.threshold, len = to - from;
  const mid = frameAt(t, (from + to) / 2);
  for (const side of [-1, 1]) {
    const k = new Kit();
    const lc = side * (T.inner + T.outer) / 2, wd = T.outer - T.inner;
    // the plinth's ground: lowest and highest along both its edges
    let lo = Infinity, hi = -Infinity;
    for (let s = from; s <= to; s += 5) for (const lat of [T.inner, T.outer]) {
      const f = frameAt(t, s);
      const [x, z] = at(f, side * lat);
      const h = t.terrainHeight(x, z);
      lo = Math.min(lo, h); hi = Math.max(hi, h);
    }
    const base = lo - 0.2, top = hi + 0.3;
    // local x = -lateral (Kit.place's local +x is the road's left)
    k.add(boxFaces(wd, top - base, len, '+x-x+y+z-z', -lc, base, 0), 'trav', '#e4d8be');
    for (let b = 0; b < T.blocks; b++) {
      const a = -len / 2 + 2 + (b * (len - 4)) / (T.blocks - 1);
      k.add(boxFaces(1.3, 0.75, 1.3, '+x-x+y+z-z', -lc, top, a), 'trav', b % 2 ? '#efe4cc' : '#dccfb2');
      k.fine((q) => q.add(boxFaces(1.5, 0.15, 1.5, '+x-x+y-y+z-z', -lc, top + 0.75, a), 'marble', '#f4efe4'));
    }
    out.take(k.place(mid.x, 0, mid.z, mid.yaw));
  }
  return out;
}

// ---------- R1: cloths on the road arch's piers ----------
function pierCloths(lod: Lod): Kit {
  const k = new Kit('cloths');
  const C = DRESS.cloth;
  const cols = lod === 0 ? 7 : 2;
  for (const sx of [-1, 1]) for (const sw of [-1, 1]) {
    const wf = sw * (AQ.depth / 2 + C.off);
    /** a hanging sheet X0..X1 (|X|), y from top to bottom, `out` metres proud of the cloth's plane */
    const sheet = (X0: number, X1: number, top: number, bottom: number, out: number) => {
      const xs: number[] = [];
      for (let i = 0; i < cols; i++) xs.push(sx * (X0 + ((X1 - X0) * i) / (cols - 1)));
      // folds: alternate columns a little proud
      const pts = (y: number) => xs.map((X, i) => V(X, y, wf + sw * (out + (cols > 2 && i % 2 ? 0.1 : 0))));
      const rows = [pts(top), pts(bottom)];
      // rows top -> bottom with X rising faces +w; flip the columns to face -w
      const facesPlusW = (xs[1] > xs[0]) === (sw > 0);
      return grid(facesPlusW ? rows : rows.map((r) => r.slice().reverse()));
    };
    cloth(k, sheet(C.x0, C.x1, C.top, C.bottom, 0), CLOTH.ivory);
    cloth(k, sheet(C.x0 + C.border, C.x1 - C.border, C.top - C.border, C.bottom + C.border, 0.03), CLOTH.crimson);
    k.add(sheet(C.x0, C.x1, C.bottom, C.bottom - C.fringe, 0), 'gold');
  }
  return k.warp(skewToWorld);
}

// ---------- R3: restoration scaffolding marking the lip ----------
function scaffolding(t: Track, lod: Lod): Kit {
  const out = new Kit('scaffold');
  const S = DRESS.r3, f = frameAt(t, S.s);
  const timber = '#7a5434', mesh = '#3d6b45';
  for (const side of [-1, 1] as const) {
    const [Lin, Lout] = side > 0 ? DRESS.r3Side.right : DRESS.r3Side.left;
    const k = new Kit();
    const xi = -side * Lin, xo = -side * Lout; // local x = -lateral
    const yTop = f.y + S.top;
    const groundAt = (lx: number, a: number) => {
      const lat = -lx;
      return t.terrainHeight(f.x + f.rx * lat + f.rz * a, f.z + f.rz * lat - f.rx * a);
    };
    // standards
    for (const lx of [xi, xo]) for (const a of [-S.half, 0, S.half]) {
      const b = groundAt(lx, a) - 0.3;
      k.add(boxFaces(0.12, yTop + 1 - b, 0.12, '+x-x+z-z', lx, b, a), 'white', timber);
    }
    // ledgers and boards at each lift, a guard rail on top
    for (let n = 1; n <= S.lifts + 1; n++) {
      const y = n <= S.lifts ? f.y + n * S.lift : yTop + 0.9;
      if (lod === 0 || n <= S.lifts) for (const lx of [xi, xo]) k.add(boxFaces(0.09, 0.09, 2 * S.half + 0.2, '+x-x+y-y', lx, y, 0), 'white', timber);
      if (n <= S.lifts) {
        const [x0, x1] = [Math.min(xi, xo), Math.max(xi, xo)];
        k.add(floorUp(x0, x1, -S.half, S.half, y + 0.1), 'white', '#9a7650');
        if (lod === 0) k.add(floorDown(x0, x1, -S.half, S.half, y + 0.05), 'white', '#6a4a2e');
      }
    }
    // the green debris mesh over the upper lifts: the road-facing side both ways, and the ends
    const y0 = f.y + S.lift, x0 = Math.min(xi, xo), x1 = Math.max(xi, xo);
    for (const dir of [1, -1] as const) {
      cloth(k, wallX(-S.half, S.half, y0, yTop, xi, dir), mesh);
      if (lod === 0) for (const a of [-S.half, S.half]) cloth(k, wallZ(x0, x1, y0, yTop, a, dir), mesh);
    }
    // a brace across the outer face
    if (lod === 0) {
      const b = groundAt(xo, -S.half), d = 0.07;
      const p = [V(xo, b, -S.half), V(xo, b + 0.25, -S.half), V(xo, yTop, S.half), V(xo, yTop - 0.25, S.half)];
      const pos: number[] = [];
      const push = (q: THREE.Vector3[]) => { for (const v of q) pos.push(v.x + (d * -side), v.y, v.z); };
      push([p[0], p[2], p[1]]); push([p[0], p[3], p[2]]);
      push([p[0], p[1], p[2]]); push([p[0], p[2], p[3]]);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      k.add(g, 'white', timber);
    }
    out.take(k.place(f.x, 0, f.z, f.yaw));
  }
  return out;
}

const build = (f: (t: Track, lod: Lod) => Kit) => (lod: Lod, ctx: PartContext) =>
  lod === 2 ? null : kitGeometry(f(anelloTrack(ctx), lod), { fine: lod === 0 && ctx.preset?.name !== 'low' });

export function parts(): GroupPart[] {
  return [
    { group: 'g2', name: 'rome-dress-r0', build: build((t, lod) => threshold(t, DRESS.r0.from, DRESS.r0.to, lod)) },
    { group: 'g4', name: 'rome-dress-r1', build: build((_t, lod) => pierCloths(lod)) },
    { group: 'g4', name: 'rome-dress-r2', build: build((t, lod) => threshold(t, DRESS.r2.from, DRESS.r2.to, lod)) },
    { group: 'g5', name: 'rome-dress-r3', build: build((t, lod) => scaffolding(t, lod)) },
  ];
}
