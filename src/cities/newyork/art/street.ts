// New York art module: street (P2; CITY.md 8.3, LANDMARKS 6, ATMOSPHERE 9.1 and 9.6). Every piece
// from furniture.ts is merged into the L0 tile that holds it (no draws of its own, nothing in L1).
// Lamp heads, signal lenses, beacons and work lights are `glow` parts; each also pushes a glow
// sprite (c.glows) and, for lamps, signals and work lights, a light source (c.lights) for the
// lights module. Grandstands and tow trucks push replay-camera bands.

import * as THREE from 'three';
import { at, type ArtModule, type Kit, type NyCtx, type PartOpts } from './core';
import { furniture, LAMP, LAMP_HEAD, SIGNAL_HEAD_Y, type Furniture } from '../furniture';
import { NY_LAMP } from '../sky';

// colours (sRGB)
const IRON = '#1d2124', STEEL_GREEN = '#2c4436', ALU = '#8c9296', LAMP_WHITE = '#fff1d6', STEEL_BLACK = '#1a1c1e';
const ORANGE = '#e8601c', WHITE = '#e8e6e0', YELLOW = '#e8b81c', RED = '#a8231c', GLASS = '#14181c', TYRE = '#101112';
const CAR_COLOURS = ['#6b6f74', '#2a3442', '#5a1e1e', '#c9c6be', '#1f2a24', '#3c3a36'];
const CANVAS = ['#7a2f2a', '#2f4a3a', '#2a3550', '#8a6a2a'];
/** the game's colours, for the grandstands' banners (stripes, no words) */
const BANNER = ['#ff3d7f', '#ffd23f', '#3ddcff', '#7c4dff'];
const SIGNAL = { r: '#ff3326', a: '#ffb020', g: '#32e68c' };

/** A local frame: the piece's base at (x, y, z), turned by yaw (local +z along (sin, cos)). */
class Put {
  private c: number; private s: number;
  constructor(readonly k: Kit, readonly x: number, readonly y: number, readonly z: number, readonly yaw: number) {
    this.c = Math.cos(yaw); this.s = Math.sin(yaw);
  }
  /** local to world */
  p(lx: number, ly: number, lz: number) {
    return { x: this.x + lx * this.c + lz * this.s, y: this.y + ly, z: this.z - lx * this.s + lz * this.c };
  }
  box(w: number, h: number, d: number, lx: number, ly: number, lz: number, o: PartOpts, yaw = 0) {
    const q = this.p(lx, ly, lz);
    this.k.box(w, h, d, q.x, q.y, q.z, this.yaw + yaw, o);
  }
  beam(a: [number, number, number], b: [number, number, number], w: number, h: number, o: PartOpts) {
    this.k.beam(this.p(...a), this.p(...b), w, h, o);
  }
  geo(g: THREE.BufferGeometry, lx: number, ly: number, lz: number, o: PartOpts, yaw = 0) {
    const q = this.p(lx, ly, lz);
    this.k.geo(g, at(q.x, q.y, q.z, this.yaw + yaw), o);
  }
}

// shared small geometries (built once, never disposed: tiny and module-wide)
const GLOBE = new THREE.OctahedronGeometry(0.28, 0);
const BELL = new THREE.ConeGeometry(0.32, 0.55, 6);
const HYDRANT = new THREE.CylinderGeometry(0.14, 0.18, 0.7, 6);
const DRUM = new THREE.CylinderGeometry(0.29, 0.29, 0.25, 6, 1, true);
/** the steam stack's bands: 1.2 m across, four 0.875 m bands to the vent's 3.5 m mouth */
const STACK_RING = new THREE.CylinderGeometry(0.6, 0.6, 0.875, 10, 1, true);

function lamp(k: Kit, f: Furniture) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  const ty = f.variant ?? 0;
  const head = LAMP_HEAD[ty];
  const arm = f.reach ? Math.hypot(f.reach.x - f.x, f.reach.z - f.z) : 0;
  const glow: PartOpts = { colour: LAMP_WHITE, glow: 2.2, rough: 0.3 };
  if (ty === LAMP.crookneck) {
    P.box(0.4, 0.9, 0.4, 0, 0, 0, { colour: IRON, rough: 0.6, metal: 0.5 });
    P.box(0.16, head.h - 0.6, 0.16, 0, 0.9, 0, { colour: IRON, rough: 0.6, metal: 0.5 });
    P.beam([0, head.h + 0.3, 0], [0, head.h + 0.55, arm * 0.6], 0.1, 0.1, { colour: IRON, metal: 0.5 });
    P.beam([0, head.h + 0.55, arm * 0.6], [0, head.h + 0.2, arm], 0.1, 0.1, { colour: IRON, metal: 0.5 });
    P.geo(BELL, 0, head.h - 0.15, arm, glow);
  } else if (ty === LAMP.harbour) {
    P.box(0.4, 0.6, 0.4, 0, 0, 0, { colour: IRON, rough: 0.6, metal: 0.5 });
    P.box(0.14, head.h - 0.9, 0.14, 0, 0.6, 0, { colour: IRON, rough: 0.6, metal: 0.5 });
    P.geo(GLOBE, 0, head.h, 0, { colour: LAMP_WHITE, glow: 2.2, rough: 0.2 });
  } else if (ty === LAMP.twin) {
    P.box(0.4, 0.8, 0.4, 0, 0, 0, { colour: STEEL_GREEN, rough: 0.5, metal: 0.5 });
    P.box(0.15, head.h - 0.9, 0.15, 0, 0.8, 0, { colour: STEEL_GREEN, rough: 0.5, metal: 0.5 });
    P.box(1.8, 0.1, 0.1, 0, head.h - 0.45, 0, { colour: STEEL_GREEN, metal: 0.5 });
    P.geo(GLOBE, -0.85, head.h - 0.1, 0, { colour: LAMP_WHITE, glow: 2.2, rough: 0.2 });
    P.geo(GLOBE, 0.85, head.h - 0.1, 0, { colour: LAMP_WHITE, glow: 2.2, rough: 0.2 });
  } else {
    P.box(0.4, 0.5, 0.4, 0, 0, 0, { colour: ALU, rough: 0.45, metal: 0.6 });
    P.box(0.2, head.h - 0.4, 0.2, 0, 0.5, 0, { colour: ALU, rough: 0.45, metal: 0.6 });
    P.beam([0, head.h - 0.1, 0], [0, head.h + 0.1, arm - 0.4], 0.1, 0.12, { colour: ALU, metal: 0.6 });
    P.box(0.45, 0.22, 0.9, 0, head.h - 0.12, arm - 0.1, { colour: ALU, metal: 0.6, rough: 0.4 });
    P.box(0.36, 0.05, 0.7, 0, head.h - 0.17, arm - 0.1, glow);
  }
}

/** Where a lamp's light comes from (world), by its type. */
function lampHeads(f: Furniture): [number, number, number][] {
  const ty = f.variant ?? 0;
  const h = LAMP_HEAD[ty].h;
  const sx = Math.sin(f.rot), cz = Math.cos(f.rot);
  const arm = f.reach ? Math.hypot(f.reach.x - f.x, f.reach.z - f.z) : 0;
  if (ty === LAMP.twin) {
    // the cross bar runs along local x: (cos, -sin)
    const cx = Math.cos(f.rot), sz = -Math.sin(f.rot);
    return [[f.x - cx * 0.85, f.y + h - 0.1, f.z - sz * 0.85], [f.x + cx * 0.85, f.y + h - 0.1, f.z + sz * 0.85]];
  }
  const d = ty === LAMP.cobra ? arm - 0.1 : arm;
  return [[f.x + sx * d, f.y + h - (ty === LAMP.cobra ? 0.2 : 0.1), f.z + cz * d]];
}

function bracket(k: Kit, f: Furniture) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  const arm = f.reach ? Math.hypot(f.reach.x - f.x, f.reach.z - f.z) : 1.6;
  P.box(0.7, 0.3, 0.7, 0, 5.9, 0, { colour: STEEL_GREEN, metal: 0.5 });
  P.beam([0, 6.4, 0.3], [0, 6.6, arm], 0.12, 0.12, { colour: STEEL_GREEN, metal: 0.5 });
  P.geo(BELL, 0, 6.2, arm, { colour: LAMP_WHITE, glow: 2.2, rough: 0.3 });
}

function signal(k: Kit, f: Furniture) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  const arm = f.reach ? Math.hypot(f.reach.x - f.x, f.reach.z - f.z) : 4;
  const st: PartOpts = { colour: STEEL_BLACK, rough: 0.5, metal: 0.4 };
  P.box(0.24, 6.4, 0.24, 0, 0, 0, st);
  P.beam([0, 6.2, 0], [0, 6.2, arm], 0.14, 0.14, st);
  for (const d of [arm * 0.55, arm]) {
    // the head hangs under the arm and faces out along the cross street (local +z)
    P.box(0.36, 1.05, 0.3, 0, SIGNAL_HEAD_Y - 0.5, d, { colour: YELLOW, rough: 0.6 });
    const red = f.variant === 1;
    for (const [n, col] of [[0, SIGNAL.r], [1, SIGNAL.a], [2, SIGNAL.g]] as const) {
      const lit = n === 0 ? (red ? 1.2 : 0.6) : red ? 0.05 : 0.4;
      P.box(0.22, 0.22, 0.04, 0, SIGNAL_HEAD_Y + 0.33 - n * 0.33 - 0.11, d + 0.16, { colour: col, glow: lit, rough: 0.2 });
    }
  }
}

function hydrant(k: Kit, f: Furniture) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  P.geo(HYDRANT, 0, 0.35, 0, { colour: RED, rough: 0.55, metal: 0.2 });
  P.box(0.44, 0.12, 0.12, 0, 0.42, 0, { colour: ALU, metal: 0.6 });
  P.box(0.22, 0.12, 0.22, 0, 0.7, 0, { colour: RED, rough: 0.55 });
}

function car(k: Kit, f: Furniture, taxi: boolean) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  const body = taxi ? YELLOW : CAR_COLOURS[(f.variant ?? 0) % CAR_COLOURS.length];
  P.box(1.9, 0.7, 4.9, 0, 0.32, 0, { colour: body, rough: 0.35, metal: 0.4 });
  P.box(1.7, 0.55, 2.5, 0, 1.02, -0.25, { colour: GLASS, rough: 0.1, metal: 0.3 });
  P.box(1.72, 0.05, 2.3, 0, 1.55, -0.25, { colour: body, rough: 0.35, metal: 0.4 });
  // wheels: one dark slab per axle, wider than the body
  P.box(1.98, 0.6, 0.66, 0, 0, 1.45, { colour: TYRE, rough: 0.9 });
  P.box(1.98, 0.6, 0.66, 0, 0, -1.45, { colour: TYRE, rough: 0.9 });
  if (taxi) P.box(0.7, 0.24, 0.3, 0, 1.6, -0.4, { colour: '#ffcc55', glow: 1.5, rough: 0.4 }); // plain amber roof box
}

function drum(k: Kit, f: Furniture) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  for (let n = 0; n < 4; n++) P.geo(DRUM, 0, 0.125 + n * 0.25, 0, { colour: n % 2 ? WHITE : ORANGE, rough: 0.6 });
}

function sawhorse(k: Kit, f: Furniture) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  for (const z of [-0.7, 0.7]) P.box(0.5, 0.95, 0.08, 0, 0, z, { colour: '#5a5048', rough: 0.8 });
  for (let n = 0; n < 4; n++) P.box(0.04, 0.22, 0.4, 0.06, 0.72, -0.6 + n * 0.4, { colour: n % 2 ? WHITE : ORANGE, rough: 0.6 });
}

function compressor(k: Kit, f: Furniture) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  P.box(1.4, 1.0, 2.4, 0, 0.35, 0, { colour: YELLOW, rough: 0.5, metal: 0.2 });
  P.box(1.6, 0.5, 0.4, 0, 0, 0.5, { colour: TYRE, rough: 0.9 });
  P.beam([0, 0.45, 1.2], [0, 0.35, 2.4 - 0.1], 0.08, 0.08, { colour: STEEL_BLACK });
}

function worklight(k: Kit, f: Furniture, c: NyCtx) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  P.box(1.2, 0.7, 1.6, 0, 0, -0.4, { colour: YELLOW, rough: 0.5 });
  P.box(0.14, 5.0, 0.14, 0, 0.7, 0, { colour: STEEL_BLACK, metal: 0.5 });
  P.box(1.6, 0.1, 0.1, 0, 5.6, 0.1, { colour: STEEL_BLACK, metal: 0.5 });
  for (const x of [-0.55, 0.55]) {
    P.box(0.5, 0.4, 0.2, x, 5.7, 0.3, { colour: '#f4f8ff', glow: 2.5, rough: 0.3 });
    const q = P.p(x, 5.9, 0.45);
    c.glows.push({ ...q, colour: '#f4f8ff', size: 1.1, intensity: 3, kind: 'work' });
  }
  const q = P.p(0, 5.9, 0.4);
  c.lights.push({ ...q, colour: '#f4f8ff', radius: 22, gain: 1 });
}

function towtruck(k: Kit, f: Furniture, c: NyCtx) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  // cab at local +z, the bed behind it, lowered to the ground at its tail
  P.box(2.4, 1.0, 10.6, 0, 0.35, 0, { colour: STEEL_BLACK, rough: 0.7, metal: 0.4 }); // chassis
  P.box(2.4, 2.2, 2.3, 0, 0.9, 4.1, { colour: WHITE, rough: 0.4, metal: 0.3 }); // cab
  P.box(2.2, 0.7, 0.05, 0, 2.15, 5.26, { colour: GLASS, rough: 0.1 });
  for (const z of [3.9, -1.6, -3.6]) P.box(2.5, 0.9, 0.9, 0, 0, z, { colour: TYRE, rough: 0.9 });
  P.beam([0, 1.55, 2.6], [0, 0.12, -5.4], 2.3, 0.14, { colour: '#4a4e52', rough: 0.6, metal: 0.6 }); // the tilted bed
  P.box(1.4, 0.18, 0.25, 0, 3.1, 4.3, { colour: ORANGE, glow: 1.5, rough: 0.4 }); // light bar
  for (const x of [-0.5, 0.5]) {
    const q = P.p(x, 3.3, 4.3);
    c.glows.push({ ...q, colour: '#ffa020', size: 0.8, intensity: 3.2, blink: 1.4, phase: x > 0 ? 0.5 : 0, kind: 'beacon' });
  }
  for (const z of [-3, 3]) {
    const q = P.p(0, 0, z);
    c.bands.push({ x: q.x, z: q.z, r: 2.4, y0: f.y, y1: f.y + 3.4 });
  }
}

function trench(k: Kit, f: Furniture) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  const L = f.len * 2;
  // two concrete edges, the dark cut between, a striped rail on posts round it
  for (const x of [-1.2, 1.2]) P.box(0.3, 0.3, L, x, 0, 0, { colour: '#8a8780', rough: 0.9 });
  P.box(2.1, 0.02, L, 0, 0.02, 0, { colour: '#151412', rough: 1 });
  for (const x of [-1.45, 1.45]) {
    for (let n = 0; n <= 6; n++) P.box(0.08, 1.05, 0.08, x, 0, -L / 2 + (n * L) / 6, { colour: WHITE });
    for (let n = 0; n < 6; n++) P.box(0.05, 0.14, L / 6, x, 0.9, -L / 2 + ((n + 0.5) * L) / 6, { colour: n % 2 ? WHITE : ORANGE, rough: 0.6 });
  }
}

function plates(k: Kit, f: Furniture) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  P.box(1.4, 0.12, 0.25, 0, 0, -1.2, { colour: '#4b3a2a' });
  P.box(1.4, 0.12, 0.25, 0, 0, 1.2, { colour: '#4b3a2a' });
  for (let n = 0; n < 3; n++) P.box(1.5, 0.06, 3.0, 0.02 * n, 0.12 + n * 0.07, 0.05 * n, { colour: '#55585a', rough: 0.5, metal: 0.8 });
}

function stack(k: Kit, f: Furniture) {
  const P = new Put(k, f.x, f.y, f.z, 0);
  for (let n = 0; n < 4; n++) P.geo(STACK_RING, 0, 0.4375 + n * 0.875, 0, { colour: n % 2 ? WHITE : ORANGE, rough: 0.6, glow: n % 2 ? 0 : 0.25 });
}

function stand(k: Kit, f: Furniture, c: NyCtx) {
  // local +z along the road; local +x away from it (rows rise outward)
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  const rows = f.rows ?? 5, L = f.len * 2, depth = (f.r * 2) / rows;
  const dock = f.variant === 1 ? 1.2 : 0;
  const sideOut = 1;
  if (dock) P.box(f.r * 2 + 1.0, dock, L + 2, sideOut * 0.5, 0, 0, { colour: '#6e665c', rough: 0.9 });
  for (let n = 0; n < rows; n++) {
    const h = dock + 0.45 * (n + 1);
    P.box(depth, h - dock, L, -f.r + depth * (n + 0.5), dock, 0, { colour: n % 2 ? '#5d636a' : '#6c727a', rough: 0.8, metal: 0.2 });
  }
  // back wall and the banner stripes on the front riser (no words)
  P.box(0.15, 1.4, L, f.r + 0.08, dock + 0.45 * rows, 0, { colour: '#3a3f46', rough: 0.7 });
  const n = Math.round(L / 2.5);
  for (let i = 0; i < n; i++) {
    P.box(0.04, 0.4, L / n, -f.r - 0.03, dock + 0.03, -L / 2 + (i + 0.5) * (L / n), { colour: BANNER[i % BANNER.length], rough: 0.6, glow: 0.4 });
    P.box(0.04, 0.3, L / n, f.r + 0.17, dock + 0.45 * rows + 0.95, -L / 2 + (i + 0.5) * (L / n), { colour: BANNER[(i + 2) % BANNER.length], rough: 0.6, glow: 0.4 });
  }
  for (let i = -2; i <= 2; i++) {
    const q = P.p(0, 0, (i * L) / 5);
    c.bands.push({ x: q.x, z: q.z, r: f.r + 0.5, y0: f.y, y1: f.y + f.top });
  }
}

function kiosk(k: Kit, f: Furniture, c: NyCtx) {
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  const iron: PartOpts = { colour: IRON, rough: 0.6, metal: 0.5 };
  // railings round a stairwell open at its +z end
  P.box(2.4, 0.02, 4.0, 0, 0.01, 0, { colour: '#121314', rough: 1 });
  for (const x of [-1.2, 1.2]) P.box(0.06, 1.1, 4.0, x, 0, 0, iron);
  P.box(2.4, 1.1, 0.06, 0, 0, -2.0, iron);
  for (const x of [-1.2, 1.2]) {
    P.box(0.12, 2.4, 0.12, x, 0, 2.0, iron);
    P.geo(GLOBE, x, 2.6, 2.0, { colour: '#ffe8c4', glow: 2, rough: 0.2 });
    const q = P.p(x, 2.6, 2.0);
    c.glows.push({ ...q, colour: '#ffe8c4', size: 0.7, intensity: 2.4, kind: 'lamp' });
  }
}

function awning(k: Kit, f: Furniture) {
  // local +z faces the road: the awning slopes down from the wall (-z) to its front (+z)
  const P = new Put(k, f.x, f.y, f.z, f.rot);
  const col = CANVAS[(f.variant ?? 0) % CANVAS.length];
  const w = f.r * 2;
  P.beam([0, 3.6, -f.len], [0, 3.1, f.len], w, 0.06, { colour: col, rough: 0.9 });
  P.box(w, 0.35, 0.04, 0, 2.78, f.len, { colour: col, rough: 0.9 });
  for (const x of [-f.r + 0.1, f.r - 0.1]) P.box(0.05, 3.1, 0.05, x, 0, f.len - 0.05, { colour: IRON, metal: 0.5 });
}

/** One piece into a Kit (lights and bands into c). Exported for the audit's triangle counts. */
export function buildPiece(k: Kit, f: Furniture, c: NyCtx) {
  switch (f.kind) {
    case 'lamp': {
      lamp(k, f);
      for (const [x, y, z] of lampHeads(f)) c.glows.push({ x, y, z, colour: NY_LAMP, size: 0.9, intensity: 2.6, kind: 'lamp' });
      const [x, y, z] = lampHeads(f)[0];
      c.lights.push({ x, y, z, colour: NY_LAMP, radius: 18, gain: 1 });
      break;
    }
    case 'bracket': {
      bracket(k, f);
      const arm = f.reach ? Math.hypot(f.reach.x - f.x, f.reach.z - f.z) : 1.6;
      const x = f.x + Math.sin(f.rot) * arm, z = f.z + Math.cos(f.rot) * arm;
      c.glows.push({ x, y: f.y + 6.0, z, colour: NY_LAMP, size: 0.9, intensity: 2.6, kind: 'lamp' });
      c.lights.push({ x, y: f.y + 6.0, z, colour: NY_LAMP, radius: 16, gain: 1 });
      break;
    }
    case 'signal': {
      signal(k, f);
      const arm = f.reach ? Math.hypot(f.reach.x - f.x, f.reach.z - f.z) : 4;
      const red = f.variant === 1;
      for (const d of [arm * 0.55, arm]) {
        const x = f.x + Math.sin(f.rot) * (d + 0.2), z = f.z + Math.cos(f.rot) * (d + 0.2);
        const kinds = red ? [['signal-r', SIGNAL.r, 0]] as const : [['signal-r', SIGNAL.r, 0], ['signal-a', SIGNAL.a, 1], ['signal-g', SIGNAL.g, 2]] as const;
        for (const [kind, colour, n] of kinds) c.glows.push({ x, y: f.y + SIGNAL_HEAD_Y + 0.22 - n * 0.33, z, colour, size: 0.6, intensity: 3, kind });
      }
      const x = f.x + Math.sin(f.rot) * arm, z = f.z + Math.cos(f.rot) * arm;
      c.lights.push({ x, y: f.y + SIGNAL_HEAD_Y, z, colour: SIGNAL.r, radius: 10, gain: 1.2 });
      break;
    }
    case 'hydrant': hydrant(k, f); break;
    case 'car': car(k, f, false); break;
    case 'taxi': {
      car(k, f, true);
      const q = new Put(k, f.x, f.y, f.z, f.rot);
      c.glows.push({ ...q.p(0, 1.75, -0.4), colour: '#fff3b0', size: 0.5, intensity: 1.6, kind: 'cab' });
      if (f.variant === 1) for (const x of [-0.75, 0.75]) c.glows.push({ ...q.p(x, 0.85, -2.47), colour: '#ff2a1a', size: 0.4, intensity: 2.4, kind: 'tail' });
      break;
    }
    case 'drum': drum(k, f); break;
    case 'sawhorse': sawhorse(k, f); break;
    case 'compressor': compressor(k, f); break;
    case 'worklight': worklight(k, f, c); break;
    case 'towtruck': towtruck(k, f, c); break;
    case 'trench': trench(k, f); break;
    case 'plates': plates(k, f); break;
    case 'stack': stack(k, f); break;
    case 'stand': stand(k, f, c); break;
    case 'kiosk': kiosk(k, f, c); break;
    case 'awning': awning(k, f); break;
  }
}

export const street: ArtModule = (c) => {
  for (const f of furniture(c.track, c.tracks)) buildPiece(c.tiles.nearAt(f.x, f.z), f, c);
  return [];
};
