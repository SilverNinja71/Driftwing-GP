// New York art module: Lumen Square (P4; CITY.md 6.2, 7.3; LANDMARKS 3.4). The Lumen Gate: two
// 150 m screen towers at (-690, -38) and (-690, 38), 28 x 28 m, inner faces at z -24 and 24, clad
// in glass and LED skin and wrapped in screens round their inner east corners, joined by a lit
// truss lintel spanning the inner faces at y 129.5-135.5 whose underside is a cyan neon line. And
// the six screen blocks of CHECK_RECTS framing the square, with stacked screens on their
// square-facing faces, a neon band, shopfront pictograms and each block's special (the north
// block's big screen, the south block's giant koi, the north-west block's blade signs, the
// south-east block's marquee).
//
// Bodies go into the hero meshes (near: full detail; far: plain masses), the truss into the
// lattice, screens to screens.ts (addScreen) and neon to c.neon (drawn by neon.ts).

import { CHECK_RECTS } from '../checks';
import { LUMEN_GATE } from '../places';
import { nyNaturalHeight } from '../land';
import { type ArtModule, type NyCtx, type NeonSign, type PartOpts, type Kit } from './core';
import { addScreen, SCREEN_MODE, type Screen } from './screens';

const G = LUMEN_GATE;
/** The gate's numbers in world space (the base sinks 0.5 m into the paving). */
export const GATE = {
  x: G.x, base: G.y - 0.5, top: G.y + G.height, half: G.tower / 2,
  towers: G.towerZ.map((z) => ({ z, inner: z < 0 ? 1 : -1 })),
  lintel: { under: G.lintel.under, top: G.lintel.top, x0: G.x - 4, x1: G.x + 4 },
  /** body to 135 m above the paving, an aluminium band, the crown to 150 m */
  bodyTop: G.y + 135, bandTop: G.y + 136, crown: 24,
  /** the inner-east corner's radius (the wrap screen rounds it) */
  corner: 6,
};

/** The six screen blocks (CHECK_RECTS) and the side that faces the square (+1: +z). */
export const SCREEN_BLOCKS = CHECK_RECTS.filter((r) => r.kind.startsWith('newyork-screens-')).map((r, i) => {
  let g0 = Infinity;
  for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) g0 = Math.min(g0, nyNaturalHeight(r.x - r.w / 2 + (r.w * a) / 4, r.z - r.d / 2 + (r.d * b) / 4));
  return { ...r, id: r.kind.slice('newyork-screens-'.length), face: r.z < 0 ? 1 : -1, ground: g0, seed: i };
});

// --------------------------------------------------------------------------------------------
// helpers

type P2 = [number, number];

/** An extruded convex polygon (plan points x, z), walls facing out, with a top. */
function prism(k: Kit, poly: P2[], y0: number, y1: number, o: PartOpts) {
  let cx = 0, cz = 0;
  for (const [x, z] of poly) { cx += x; cz += z; }
  cx /= poly.length; cz /= poly.length;
  const tri = (a: number[], b: number[], c: number[], nx: number, ny: number, nz: number) => {
    // order the triangle so its normal points along (nx, ny, nz)
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const d = (uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz;
    if (d >= 0) k.tri(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], o);
    else k.tri(a[0], a[1], a[2], c[0], c[1], c[2], b[0], b[1], b[2], o);
  };
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const mx = (ax + bx) / 2 - cx, mz = (az + bz) / 2 - cz;
    const A = [ax, y0, az], B = [bx, y0, bz], C = [bx, y1, bz], D = [ax, y1, az];
    tri(A, B, C, mx, 0, mz); tri(A, C, D, mx, 0, mz);
    tri([cx, y1, cz], D, C, 0, 1, 0);
  }
}

/** The tower's plan in its own frame (x east, z towards the gap): a square with the inner-east
 *  corner rounded; `e` grows it outward (the screens stand 0.3 m proud). */
function towerPlan(e = 0, seg = 8): P2[] {
  const h = GATE.half + e, r = GATE.corner + e, c = GATE.half - GATE.corner;
  const p: P2[] = [[-h, -h], [h, -h], [h, c]];
  for (let i = 1; i < seg; i++) { const a = (i / seg) * (Math.PI / 2); p.push([c + r * Math.cos(a), c + r * Math.sin(a)]); }
  p.push([c, h], [-h, h]);
  return p;
}

const toWorld = (z0: number, inner: number) => ([x, z]: P2): P2 => [GATE.x + x, z0 + inner * z];

// --------------------------------------------------------------------------------------------
// the gate

function gate(c: NyCtx) {
  const near = c.heroes.near(), far = c.heroes.far();
  const { x, base, top, half, lintel } = GATE;
  const hideN: PartOpts['hide'] = [x, 0, 2], hideF: PartOpts['hide'] = [x, 0, 3];
  const glass: PartOpts = { colour: '#1a2430', rough: 0.25, metal: 0.4, windows: 4, hide: hideN };
  const alu: PartOpts = { colour: '#b9c0c8', rough: 0.3, metal: 0.85, glow: 0.25, hide: hideN };
  const neon = (s: NeonSign) => c.neon.push(s);

  G.towerZ.forEach((z0, ti) => {
    const inner = z0 < 0 ? 1 : -1; // the gap is towards z 0
    const W = toWorld(z0, inner);
    prism(near, towerPlan().map(W), base, GATE.bodyTop, glass);
    prism(near, towerPlan().map(W), GATE.bodyTop, GATE.bandTop, alu);
    const ch = GATE.crown / 2;
    near.box(GATE.crown, top - GATE.bandTop, GATE.crown, x, GATE.bandTop, z0, 0, { ...glass, colour: '#202c3a' });
    // far: plain masses
    far.box(28, GATE.bodyTop - base, 28, x, base, z0, 0, { colour: '#1a2430', windows: 4, hide: hideF });
    far.box(GATE.crown, top - GATE.bodyTop, GATE.crown, x, GATE.bodyTop, z0, 0, { colour: '#202c3a', windows: 4, hide: hideF });

    // screens: the wrap round the inner-east corner (10-118 m), a ticker round the top
    // (122-127 m), a billboard on the outer face (40-68 m), LED skin on the square (west) face
    const y = (h: number) => G.y + h;
    const wrap: P2[] = towerPlan(0.3).slice(1).map(W);
    wrap[0] = W([half + 0.3, -8]);
    wrap[wrap.length - 1] = W([-12, half + 0.3]);
    addScreen(c, { path: wrap, y0: y(10), y1: y(118), mode: SCREEN_MODE.ads, seed: 0.13 + ti * 0.41 });
    if (inner < 0) {
      // the south tower's inner face carries the decorative leaderboard over its wrap
      addScreen(c, { path: [W([6, half + 0.45]), W([-12, half + 0.45])], y0: y(36), y1: y(84), mode: SCREEN_MODE.leaderboard, seed: 0.7 });
    }
    const ring = towerPlan(0.3, 4).map(W);
    ring.push(ring[0]);
    addScreen(c, { path: ring, y0: y(122), y1: y(127), mode: SCREEN_MODE.ticker, seed: 0.3 + ti * 0.25, tint: '#ff4fa0', level: 1.8 });
    addScreen(c, { path: [W([10, -half - 0.3]), W([-10, -half - 0.3])], y0: y(40), y1: y(68), mode: SCREEN_MODE.ads, seed: 0.57 + ti * 0.2 });
    addScreen(c, { path: [W([-half - 0.3, -12]), W([-half - 0.3, 12])], y0: y(14), y1: y(118), mode: SCREEN_MODE.skin, seed: ti * 0.5, tint: ti ? '#ffffff' : '#33e1ff', level: 1.0 });

    // neon: the cornice round the crown, a canopy line over the square-side shopfronts
    const cy = top - 0.4, co = ch + 0.3;
    neon({ x, y: cy, z: z0 + co, yaw: 0, w: 24.6, h: 0.8, colour: '#33e1ff', picture: 'tube' });
    neon({ x, y: cy, z: z0 - co, yaw: Math.PI, w: 24.6, h: 0.8, colour: '#33e1ff', picture: 'tube' });
    neon({ x: x + co, y: cy, z: z0, yaw: Math.PI / 2, w: 24.6, h: 0.8, colour: '#33e1ff', picture: 'tube' });
    neon({ x: x - co, y: cy, z: z0, yaw: -Math.PI / 2, w: 24.6, h: 0.8, colour: '#33e1ff', picture: 'tube' });
    neon({ x: x - half - 0.4, y: y(6), z: z0, yaw: -Math.PI / 2, w: 26, h: 0.8, colour: '#33e1ff', picture: 'tube' });

    // aviation lights on the crown's corners, flashing at 0.5 Hz, each tower its own phase
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      c.glows.push({ x: x + sx * (ch - 0.5), y: top + 0.4, z: z0 + sz * (ch - 0.5), colour: '#ff2a1a', size: 3.5, intensity: 1, blink: 0.5, phase: ti * 0.5, noFog: true, kind: 'aviation' });
    }
    // replay cameras can't see through the towers
    c.bands.push({ x, z: z0, r: half, y0: base, y1: top });
  });

  // the lintel: four chords across the gap, truss panels on both sides, a deck on top; its
  // underside at 129.5 m is a cyan neon line, its sides lit lines too
  const steel: PartOpts = { colour: '#8d99a6', rough: 0.4, metal: 0.75, glow: 0.35, hide: hideN };
  const zi = G.towerZ[1] - half; // 24
  for (const lx of [lintel.x0 + 0.4, lintel.x1 - 0.4]) {
    near.box(0.8, 0.8, 2 * zi, lx, lintel.under, 0, 0, steel);
    near.box(0.8, 0.8, 2 * zi, lx, lintel.top - 0.8, 0, 0, steel);
    c.lattice.quad({ x: lx, y: lintel.under + 0.8, z: -zi }, { x: lx, y: lintel.under + 0.8, z: zi }, { x: lx, y: lintel.top - 0.8, z: zi }, { x: lx, y: lintel.top - 0.8, z: -zi }, { colour: '#8d99a6', rough: 0.4, metal: 0.7, pattern: 1 });
  }
  near.box(lintel.x1 - lintel.x0, 0.3, 2 * zi, x, lintel.top - 0.3, 0, 0, { ...steel, glow: 0 });
  far.box(lintel.x1 - lintel.x0, lintel.top - lintel.under, 2 * zi, x, lintel.under, 0, 0, { colour: '#8d99a6', metal: 0.7, glow: 0.5, hide: hideF });
  c.neon.push({ x, y: lintel.under - 0.05, z: 0, yaw: -Math.PI / 2, w: 2 * zi, h: 1.2, colour: '#33e1ff', picture: 'underline' });
  for (const s of [-1, 1]) {
    c.neon.push({ x: x + s * (4 + 0.1), y: lintel.under + 0.4, z: 0, yaw: s > 0 ? Math.PI / 2 : -Math.PI / 2, w: 2 * zi, h: 0.6, colour: '#33e1ff', picture: 'tube' });
  }
}

// --------------------------------------------------------------------------------------------
// the screen blocks

const PICTOS = ['star', 'arrow', 'heart', 'bolt', 'cup', 'note', 'diamond', 'cocktail'];
const PICTO_COLOURS = ['#ff5fa8', '#33e1ff', '#ffd23a', '#b6ff3a', '#ff9a3a', '#c48aff'];
const BLOCK_TINTS = ['#ff5fa8', '#b6ff3a', '#33e1ff', '#7a8cff', '#ffd23a', '#ff9a3a'];

function blocks(c: NyCtx) {
  const near = c.heroes.near(), far = c.heroes.far();
  for (const b of SCREEN_BLOCKS) {
    const base = b.ground - 0.6, top = b.ground + b.h, f = b.face;
    const hideN: PartOpts['hide'] = [b.x, b.z, 2], hideF: PartOpts['hide'] = [b.x, b.z, 3];
    const glassy = b.seed % 2 === 1;
    const body: PartOpts = glassy ? { colour: '#1e2a36', rough: 0.25, metal: 0.4, windows: 4, hide: hideN } : { colour: '#b3a994', rough: 0.8, windows: 1, hide: hideN };
    // the podium of shopfronts (the full footprint, 12 m) and the tower set back from the square
    near.box(b.w, b.ground + 12 - base, b.d, b.x, base, b.z, 0, { colour: '#3b342e', rough: 0.7, windows: 3, hide: hideN });
    const tz = b.z - f * 1, td = b.d - 6;
    near.box(b.w - 6, top - (b.ground + 12), td, b.x, b.ground + 12, tz, 0, body);
    far.box(b.w, b.ground + 12 - base, b.d, b.x, base, b.z, 0, { colour: '#3b342e', windows: 3, hide: hideF });
    far.box(b.w - 6, top - (b.ground + 12), td, b.x, b.ground + 12, tz, 0, { ...body, hide: hideF });
    c.bands.push({ x: b.x, z: b.z, r: Math.min(b.w, b.d) / 2, y0: base, y1: top });

    // the screens stacked up the tower's square face, each proud of the last
    const faceZ = tz + f * (td / 2);
    let r = b.seed * 9301 + 49297;
    const rnd = () => (r = (r * 9301 + 49297) % 233280) / 233280;
    const big = b.id === 'n' || b.id === 's';
    const mainH = big ? 36 : b.id === 'ne' || b.id === 'se' ? 26 : 22;
    const mainY = (b.id === 'ne' || b.id === 'se' ? 35 : 40) - mainH / 2;
    const stack: { w: number; y0: number; h: number; off: number; mode: Screen['mode'] }[] = [
      { w: (b.w - 6) * (big ? 0.86 : 0.7), y0: b.ground + mainY - 5.5, h: mainH, off: 0, mode: SCREEN_MODE.ads },
    ];
    let y = stack[0].y0 + mainH + 2;
    const limit = Math.min(top - 10, b.ground + 96);
    const count = 2 + Math.floor(rnd() * 3);
    for (let i = 0; i < count && y + 8 < limit; i++) {
      const sw = (b.w - 6) * (0.4 + rnd() * 0.45), sh = Math.min(8 + rnd() * 14, limit - y), off = (rnd() - 0.5) * (b.w - 6 - sw);
      stack.push({ w: sw, y0: y, h: sh, off, mode: i === 1 ? SCREEN_MODE.chequer : SCREEN_MODE.ads });
      y += sh + 1.5 + rnd() * 3;
    }
    stack.forEach((s, i) => {
      const z = faceZ + f * (0.25 + i * 0.35);
      // a dark frame behind each screen
      near.box(s.w + 1.2, s.h + 1.2, 0.5, b.x + s.off, s.y0 - 0.6, z - f * 0.25, 0, { colour: '#121519', rough: 0.5, metal: 0.4, hide: hideN });
      const x0 = b.x + s.off - s.w / 2, x1 = b.x + s.off + s.w / 2;
      addScreen(c, { path: [[x0, z + f * 0.03], [x1, z + f * 0.03]], y0: s.y0, y1: s.y0 + s.h, mode: s.mode, seed: (b.seed * 0.17 + i * 0.29) % 1 });
    });
    // a ticker band along the podium's fascia
    const pz = b.z + f * (b.d / 2 + 0.25);
    addScreen(c, { path: [[b.x - b.w / 2 + 1, pz], [b.x + b.w / 2 - 1, pz]], y0: b.ground + 10.4, y1: b.ground + 11.8, mode: SCREEN_MODE.ticker, seed: (b.seed * 0.23 + 0.1) % 1, tint: BLOCK_TINTS[b.seed] });

    // neon: a band over the shopfronts, pictograms over the doors, the block's special
    const yaw = f > 0 ? 0 : Math.PI;
    const nz = b.z + f * (b.d / 2 + 0.35);
    if (b.id === 'se') {
      c.neon.push({ x: b.x, y: b.ground + 5.4, z: nz, yaw, w: 14, h: 3.6, colour: '#ffe2a0', picture: 'marquee', colour2: '#c0306a' } as NeonSign);
      c.neon.push({ x: b.x + b.w / 2 - 3, y: b.ground + 22, z: nz + f * 1, yaw, w: 1.6, h: 12, colour: '#ffcf5a', picture: 'blade' });
    } else {
      c.neon.push({ x: b.x, y: b.ground + 5.6, z: nz, yaw, w: b.w - 4, h: 1.2, colour: '#ff3b30', picture: 'tube' });
    }
    const n = 4;
    for (let i = 0; i < n; i++) {
      const px = b.x - b.w / 2 + (b.w * (i + 0.5)) / n;
      if (b.id === 'se' && Math.abs(px - b.x) < 9) continue;
      c.neon.push({ x: px, y: b.ground + 8.4, z: nz, yaw, w: 2.4, h: 2.4, colour: PICTO_COLOURS[(b.seed + i) % PICTO_COLOURS.length], picture: PICTOS[(b.seed * 3 + i) % PICTOS.length] });
    }
    if (b.id === 's') {
      // the giant koi above the screens (6 frames at 4 fps)
      c.neon.push({ x: b.x, y: b.ground + 106, z: faceZ + f * 0.6, yaw, w: 26, h: 16, colour: '#ff7a2a', picture: 'koi' });
    }
    if (b.id === 'nw') {
      // a stack of four blade signs at the square-side corner
      for (let k = 0; k < 4; k++) {
        c.neon.push({ x: b.x + b.w / 2 - 4 - k * 3, y: b.ground + 22 + k * 3, z: nz + f * 1.2, yaw, w: 1.4, h: 10, colour: PICTO_COLOURS[(k + 2) % PICTO_COLOURS.length], picture: 'blade', flicker: k === 2 });
      }
    }
    // a sign frame near the top of the face with a neon face
    const fy = top - 10, fw = (b.w - 6) * 0.6;
    c.lattice.quad({ x: b.x - fw / 2, y: fy, z: faceZ + f * 0.4 }, { x: b.x + fw / 2, y: fy, z: faceZ + f * 0.4 }, { x: b.x + fw / 2, y: fy + 8, z: faceZ + f * 0.4 }, { x: b.x - fw / 2, y: fy + 8, z: faceZ + f * 0.4 }, { colour: '#6a7078', metal: 0.6, rough: 0.5, pattern: 1 });
    c.neon.push({ x: b.x, y: fy + 4, z: faceZ + f * 0.6, yaw, w: 6, h: 6, colour: BLOCK_TINTS[(b.seed + 2) % BLOCK_TINTS.length], picture: b.seed % 2 ? 'chevrons' : 'diamond' });
  }
}

export const lumen: ArtModule = (c) => {
  gate(c);
  blocks(c);
  return [];
};
