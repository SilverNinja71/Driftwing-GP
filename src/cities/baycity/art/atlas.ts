// The bay city's atlas (`bay-atlas`, CITY.md section 3.3): one 2048 x 2048 canvas, an 8 x 8 grid
// of 256 px cells. RGB is greyscale detail that the vertex colour tints; A is the window mask on
// solid cells and the coverage on cut cells. Until it is painted (in idle time after the first
// frame) the materials sample a 1 x 1 white map.
//
// Painters draw shapes only: rectangles, arcs, paths, gradients and noise. Never any text.

import * as THREE from 'three';

/** Every cell by name (index 0..63). */
export const ATLAS_CELL = {
  // 0-7 Victorian
  siding: 0, shingle: 1, bayWindow: 2, trim: 3, door: 4, stoop: 5, cornice: 6, turretSlate: 7,
  // 8-15 masonry
  brick: 8, stone: 9, seawall: 10, slateRoof: 11, dome: 12, verdigris: 13, concrete: 14, timber: 15,
  // 16-23 the bridge and steel
  rivetPlate: 16, warrenWeb: 17, railing: 18, bracing: 19, cableWrap: 20, lampStandard: 21, girders: 22, rustStreaks: 23,
  // 24-31 downtown and the waterfront
  facadeA: 24, facadeB: 25, facadeC: 26, facadeD: 27, pierShed: 28, campanile: 29, boatHull: 30, deckPlanks: 31,
  // 32-39 props
  boom: 32, tram: 33, crowdCloth: 34, lampGlass: 35, hedge: 36, flowerBed: 37, bench: 38, kerb: 39,
  // 40-47 street
  brickPaving: 40, mortar: 41, rails: 42, crossing: 43, cobbles: 44, street5: 45, street6: 46, street7: 47,
  // 48-62 reserved (flat grey until Tier 1b); 63 plain white, full alpha
  plain: 63,
} as const;
export type AtlasCellName = keyof typeof ATLAS_CELL;

/** Metres one repeat of a cell covers on a face (u across, v up); cards use 0..1 across. */
export const CELL_TILE: [number, number][] = (() => {
  const t: [number, number][] = [];
  for (let i = 0; i < 64; i++) t.push([4, 4]);
  const set = (c: number, u: number, v: number) => { t[c] = [u, v]; };
  set(ATLAS_CELL.siding, 3.4, 3.5); set(ATLAS_CELL.shingle, 2, 2); set(ATLAS_CELL.bayWindow, 3.4, 3.5);
  set(ATLAS_CELL.trim, 2, 1); set(ATLAS_CELL.door, 1.6, 3.2); set(ATLAS_CELL.stoop, 2, 2);
  set(ATLAS_CELL.cornice, 3, 1); set(ATLAS_CELL.turretSlate, 2, 2);
  set(ATLAS_CELL.brick, 2.4, 2.4); set(ATLAS_CELL.stone, 3, 3); set(ATLAS_CELL.seawall, 4, 4);
  set(ATLAS_CELL.slateRoof, 3, 3); set(ATLAS_CELL.dome, 4, 4); set(ATLAS_CELL.verdigris, 4, 4);
  set(ATLAS_CELL.concrete, 6, 6); set(ATLAS_CELL.timber, 3, 3);
  set(ATLAS_CELL.rivetPlate, 3, 3); set(ATLAS_CELL.warrenWeb, 7.5, 1); set(ATLAS_CELL.railing, 2.4, 1);
  set(ATLAS_CELL.bracing, 7.5, 1); set(ATLAS_CELL.cableWrap, 2, 2); set(ATLAS_CELL.lampStandard, 1, 4);
  set(ATLAS_CELL.girders, 7.5, 5.5); set(ATLAS_CELL.rustStreaks, 6, 8);
  set(ATLAS_CELL.facadeA, 14.4, 14.4); set(ATLAS_CELL.facadeB, 12, 14); set(ATLAS_CELL.facadeC, 12, 13.6); // 3.4-3.6 m floors
  set(ATLAS_CELL.facadeD, 7.2, 7.2); set(ATLAS_CELL.pierShed, 8, 8); set(ATLAS_CELL.campanile, 4, 4);
  set(ATLAS_CELL.boatHull, 6, 2); set(ATLAS_CELL.deckPlanks, 3, 3);
  set(ATLAS_CELL.boom, 2, 1); set(ATLAS_CELL.tram, 8, 3); set(ATLAS_CELL.kerb, 2, 0.4);
  set(ATLAS_CELL.brickPaving, 2, 2); set(ATLAS_CELL.cobbles, 2, 2); set(ATLAS_CELL.rails, 2, 2);
  set(ATLAS_CELL.crossing, 4, 4); set(ATLAS_CELL.mortar, 2, 2);
  return t;
})();

const SIZE = 2048, CELL = 256;

let white: THREE.DataTexture | null = null;
/** The 1 x 1 white map the materials use until the atlas is painted. */
export function whiteMap(): THREE.DataTexture {
  if (!white) {
    white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1, THREE.RGBAFormat);
    white.colorSpace = THREE.SRGBColorSpace;
    white.needsUpdate = true;
  }
  return white;
}

/** The atlas's size in pixels and its cell size (shaders read these). */
export const ATLAS = { size: SIZE, cell: CELL, grid: SIZE / CELL };

// ------------------------------------------------------------------------------------ painting

/** The 2D-context calls the painters use (a real canvas context, or a test's recording stub). */
export type Paint2D = Pick<CanvasRenderingContext2D,
  'save' | 'restore' | 'translate' | 'beginPath' | 'closePath' | 'moveTo' | 'lineTo' | 'arc' | 'ellipse' | 'rect' |
  'fill' | 'stroke' | 'fillRect' | 'clip'> & { fillStyle: string | CanvasGradient | CanvasPattern; strokeStyle: string | CanvasGradient | CanvasPattern; lineWidth: number };

/** The cells Tier 1's geometry uses (painted); the rest stay flat grey until Tier 1b. */
export const TIER1_CELLS: number[] = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
  16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 31,
  32, 33, 35, 38, 39, 40, 41, 42, 43, 44, 63,
];

function rng(seed: number) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const grey = (v: number) => { const c = Math.max(0, Math.min(255, Math.round(v))); return `rgb(${c},${c},${c})`; };
const S = CELL;

/** One cell's painter: g paints RGB (opaque), m paints the mask (white = window or coverage). */
type Painter = (g: Paint2D, m: Paint2D, r: () => number) => void;

/** speckle: n small rectangles of grey around v */
function speckle(g: Paint2D, r: () => number, n: number, v: number, spread: number, size = 2) {
  for (let i = 0; i < n; i++) { g.fillStyle = grey(v + (r() - 0.5) * spread); g.fillRect(r() * S, r() * S, size, size); }
}
function base(g: Paint2D, v: number) { g.fillStyle = grey(v); g.fillRect(0, 0, S, S); }
function full(m: Paint2D) { m.fillStyle = '#fff'; m.fillRect(0, 0, S, S); }
/** a window: dark glass in RGB, white in the mask, a light frame round it */
function window(g: Paint2D, m: Paint2D, x: number, y: number, w: number, h: number, arch = false) {
  g.fillStyle = grey(250); g.fillRect(x - 5, y - 5, w + 10, h + 10);
  g.fillStyle = grey(70); m.fillStyle = '#fff';
  for (const c of [g, m]) {
    c.beginPath();
    if (arch) { c.moveTo(x, y + h); c.lineTo(x, y + w / 2); c.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
    else c.rect(x, y, w, h);
    c.fill();
  }
  g.fillStyle = grey(235); g.fillRect(x + w / 2 - 1.5, y, 3, h); g.fillRect(x, y + h / 2 - 1.5, w, 3);
}
/** horizontal bands of height h with a dark line between */
function boards(g: Paint2D, r: () => number, h: number, v: number, line: number) {
  for (let y = 0; y < S; y += h) { g.fillStyle = grey(v + (r() - 0.5) * 14); g.fillRect(0, y, S, h); g.fillStyle = grey(line); g.fillRect(0, y + h - 2, S, 2); }
}
/** masonry courses: rows of blocks (w x h), offset every other row */
function courses(g: Paint2D, r: () => number, w: number, h: number, v: number, joint: number, jw = 3) {
  base(g, joint);
  for (let y = 0, row = 0; y < S; y += h, row++) {
    for (let x = -(row % 2) * w / 2; x < S; x += w) { g.fillStyle = grey(v + (r() - 0.5) * 26); g.fillRect(x + jw / 2, y + jw / 2, w - jw, h - jw); }
  }
}
/** a cut card's stroke: a thick line in the mask and in RGB */
function bar(g: Paint2D, m: Paint2D, x0: number, y0: number, x1: number, y1: number, w: number, v = 225) {
  for (const c of [g, m]) {
    c.strokeStyle = c === g ? grey(v) : '#fff'; c.lineWidth = w;
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  }
}

const PAINTERS: Partial<Record<number, Painter>> = {
  // Victorian
  0: (g, m, r) => { boards(g, r, S / 12, 236, 170); window(g, m, 87, 52, 82, 138); }, // one sash window per 3.4 x 3.5 m bay
  1: (g, _m, r) => {
    base(g, 160);
    for (let y = S, row = 0; y > -24; y -= 20, row++) for (let x = (row % 2) * 12 - 12; x < S + 24; x += 24) {
      g.fillStyle = grey(232 + (r() - 0.5) * 20); g.beginPath(); g.arc(x, y, 12, 0, Math.PI); g.lineTo(x - 12, y - 20); g.lineTo(x + 12, y - 20); g.closePath(); g.fill();
    }
  },
  2: (g, m, r) => { boards(g, r, S / 14, 236, 175); for (const x of [22, 100, 178]) window(g, m, x, 50, 56, 150); g.fillStyle = grey(250); g.fillRect(0, 26, S, 10); g.fillRect(0, 214, S, 12); },
  3: (g, _m) => { base(g, 248); g.fillStyle = grey(205); for (let x = 8; x < S; x += 32) { g.fillRect(x, 20, 16, 90); g.fillRect(x, 146, 16, 90); } g.fillRect(0, 122, S, 12); },
  4: (g, m) => {
    base(g, 238); g.fillStyle = grey(110); g.fillRect(64, 60, 128, 196);
    g.fillStyle = grey(140); for (const [x, y] of [[76, 76], [132, 76], [76, 168], [132, 168]]) g.fillRect(x, y, 48, 76);
    window(g, m, 70, 14, 116, 34); g.fillStyle = grey(252); g.fillRect(52, 0, 152, 10);
  },
  5: (g) => { for (let y = 0; y < S; y += 32) { g.fillStyle = grey(225); g.fillRect(0, y, S, 26); g.fillStyle = grey(170); g.fillRect(0, y + 26, S, 6); } },
  6: (g) => { base(g, 245); g.fillStyle = grey(200); g.fillRect(0, 0, S, 40); for (let x = 4; x < S; x += 32) { g.fillRect(x, 40, 18, 120); g.fillStyle = grey(225); g.fillRect(x + 2, 160, 14, 20); g.fillStyle = grey(200); } for (let x = 0; x < S; x += 12) g.fillRect(x, 196, 7, 14); },
  7: (g, _m, r) => { base(g, 120); for (let y = 0, row = 0; y < S; y += 16, row++) for (let x = (row % 2) * 8 - 8; x < S; x += 16) { g.fillStyle = grey(175 + (r() - 0.5) * 30); g.beginPath(); g.arc(x + 8, y + 8, 7.5, 0, Math.PI); g.lineTo(x, y); g.lineTo(x + 16, y); g.fill(); } },
  // masonry
  8: (g, _m, r) => courses(g, r, 48, 16, 200, 238, 3),
  9: (g, _m, r) => courses(g, r, 96, 48, 228, 175, 3),
  10: (g, _m, r) => { courses(g, r, 128, 64, 205, 120, 5); speckle(g, r, 900, 205, 60, 2); },
  11: (g, _m, r) => { base(g, 90); for (let y = 0, row = 0; y < S; y += 24, row++) for (let x = (row % 2) * 16 - 16; x < S; x += 32) { g.fillStyle = grey(190 + (r() - 0.5) * 40); g.fillRect(x + 1, y + 1, 30, 22); } },
  12: (g, _m, r) => { base(g, 225); for (let x = 0; x < S; x += 32) { g.fillStyle = grey(180); g.fillRect(x, 0, 5, S); } speckle(g, r, 400, 225, 30, 3); },
  13: (g, _m, r) => { base(g, 220); for (let i = 0; i < 60; i++) { g.fillStyle = grey(180 + r() * 60); g.fillRect(r() * S, 0, 2 + r() * 6, S); } },
  14: (g, _m, r) => { base(g, 228); for (let y = 0; y < S; y += 32) { g.fillStyle = grey(200); g.fillRect(0, y, S, 2); } speckle(g, r, 1500, 228, 34, 2); for (let i = 0; i < 18; i++) { g.fillStyle = grey(205); g.fillRect(r() * S, r() * S * 0.5, 2, 40 + r() * 120); } },
  15: (g, _m, r) => { for (let x = 0; x < S; x += 32) { g.fillStyle = grey(215 + (r() - 0.5) * 30); g.fillRect(x, 0, 30, S); g.fillStyle = grey(140); g.fillRect(x + 30, 0, 2, S); } },
  // the bridge and steel (cut cells: alpha is coverage)
  16: (g, _m, r) => { base(g, 236); g.fillStyle = grey(205); g.fillRect(0, 0, S, 3); g.fillRect(0, 0, 3, S); g.fillRect(0, 128, S, 2); g.fillStyle = grey(212); for (let x = 10; x < S; x += 20) { g.fillRect(x, 8, 4, 4); g.fillRect(x, 136, 4, 4); } speckle(g, r, 300, 236, 16, 3); },
  17: (g, m) => { bar(g, m, 0, S, S / 2, 0, 16); bar(g, m, S / 2, 0, S, S, 16); bar(g, m, 0, 6, S, 6, 12); bar(g, m, 0, S - 6, S, S - 6, 12); bar(g, m, S / 2, 0, S / 2, S, 6); },
  18: (g, m) => { bar(g, m, 0, 8, S, 8, 16); bar(g, m, 0, S - 10, S, S - 10, 14); for (let x = 8; x < S; x += 16) bar(g, m, x, 8, x, S - 10, 5); },
  19: (g, m) => { bar(g, m, 0, 0, S, S, 14); bar(g, m, 0, S, S, 0, 14); bar(g, m, 0, 0, 0, S, 10); bar(g, m, S, 0, S, S, 10); },
  20: (g, m) => { full(m); base(g, 232); g.fillStyle = grey(212); for (let x = -S; x < S; x += 16) { g.beginPath(); g.moveTo(x, S); g.lineTo(x + S, 0); g.lineTo(x + S + 5, 0); g.lineTo(x + 5, S); g.fill(); } },
  21: (g, m) => { full(m); base(g, 225); g.fillStyle = grey(190); for (const y of [0, 64, 160]) g.fillRect(0, y, S, 12); g.fillStyle = grey(240); g.fillRect(0, 230, S, 26); },
  22: (g) => {
    base(g, 150); g.fillStyle = grey(235); g.fillRect(0, 0, S, 46); g.fillRect(0, S - 56, S, 56);
    g.strokeStyle = grey(235); g.lineWidth = 16; g.beginPath(); g.moveTo(0, S - 56); g.lineTo(S / 2, 46); g.lineTo(S, S - 56); g.stroke();
    g.lineWidth = 6; g.beginPath(); g.moveTo(S / 2, 46); g.lineTo(S / 2, S - 56); g.stroke();
  },
  23: (g, _m, r) => { base(g, 236); for (let i = 0; i < 40; i++) { g.fillStyle = grey(190 + r() * 30); g.fillRect(r() * S, r() * 60, 3 + r() * 4, 80 + r() * 170); } },
  // downtown and the waterfront
  24: (g, m) => { base(g, 225); for (let y = 6; y < S; y += 64) for (let x = 6; x < S; x += 32) { g.fillStyle = grey(80); g.fillRect(x, y, 26, 50); m.fillStyle = '#fff'; m.fillRect(x, y, 26, 50); } },
  25: (g, m) => { base(g, 232); for (let y = 16; y < S; y += 64) for (let x = 12; x < S; x += 43) window(g, m, x, y, 22, 34); },
  26: (g, m) => { base(g, 236); for (let y = 14; y < S; y += 64) for (let x = 14; x < S; x += 64) window(g, m, x, y, 32, 40, true); },
  27: (g, m) => { base(g, 228); g.fillStyle = grey(195); for (let x = 0; x < S; x += 64) g.fillRect(x, 0, 10, S); for (let y = 10; y < S; y += 128) for (let x = 20; x < S; x += 64) window(g, m, x, y, 34, 96); },
  28: (g, m) => { base(g, 232); g.fillStyle = grey(205); g.fillRect(0, 0, 26, S); g.fillRect(S - 26, 0, 26, S); window(g, m, 54, 30, 148, 210, true); window(g, m, 40, 6, 176, 10); },
  29: (g, m, r) => { courses(g, r, 64, 32, 228, 185, 3); window(g, m, 88, 40, 80, 180, true); },
  // a painted wooden hull (v up from the keel, 2 m a repeat): dark antifouling under the waterline,
  // a boot stripe, white strakes with their seams, a navy sheer band under the deck edge
  30: (g, _m, r) => {
    base(g, 244);
    for (let y = 104; y < 190; y += 14) { g.fillStyle = grey(236 + (r() - 0.5) * 10); g.fillRect(0, y, S, 12); g.fillStyle = grey(200); g.fillRect(0, y + 12, S, 2); }
    g.fillStyle = '#2c3e5c'; g.fillRect(0, 86, S, 14);
    g.fillStyle = '#f4f1ea'; g.fillRect(0, 100, S, 4);
    g.fillStyle = '#20262c'; g.fillRect(0, 190, S, 7);
    g.fillStyle = '#7a2e24'; g.fillRect(0, 197, S, S - 197);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(40,30,25,${0.08 + r() * 0.1})`; g.fillRect(r() * S, 197 + r() * 50, 6 + r() * 20, 2); }
  },
  31: (g, _m, r) => { for (let y = 0; y < S; y += 24) { g.fillStyle = grey(205 + (r() - 0.5) * 30); g.fillRect(0, y, S, 22); g.fillStyle = grey(120); g.fillRect(0, y + 22, S, 2); g.fillRect(r() * S, y, 2, 22); } },
  // props
  32: (g, m) => { full(m); for (let x = 0; x < S; x += 64) { g.fillStyle = '#d23a2c'; g.fillRect(x, 0, 32, S); g.fillStyle = '#f4f1ea'; g.fillRect(x + 32, 0, 32, S); } },
  33: (g, m) => {
    full(m); g.fillStyle = '#efe3c2'; g.fillRect(0, 0, S, S); g.fillStyle = '#2f5d46'; g.fillRect(0, 0, S, 30); g.fillRect(0, S - 60, S, 60); g.fillRect(0, 120, S, 8);
    for (let x = 10; x < S; x += 42) { g.fillStyle = '#39424c'; g.fillRect(x, 40, 30, 70); }
  },
  35: (g, m) => { full(m); base(g, 252); g.fillStyle = grey(225); g.fillRect(0, 0, S, 8); g.fillRect(0, S - 8, S, 8); },
  // a clipped hedge: dense leaf clusters, lighter at the clipped top, shadowed toward the foot
  36: (g, _m, r) => {
    base(g, 150);
    for (let i = 0; i < 1400; i++) {
      const x = r() * S, y = r() * S, lift = (1 - y / S) * 50;
      g.fillStyle = grey(120 + lift + (r() - 0.5) * 70);
      g.beginPath(); g.arc(x, y, 2 + r() * 4, 0, Math.PI * 2); g.fill();
    }
    for (let i = 0; i < 90; i++) { g.fillStyle = grey(70 + r() * 25); g.beginPath(); g.arc(r() * S, r() * S, 1.5 + r() * 2.5, 0, Math.PI * 2); g.fill(); }
  },
  38: (g, _m) => { base(g, 150); for (let y = 20; y < S; y += 40) { g.fillStyle = grey(225); g.fillRect(0, y, S, 26); } },
  39: (g, _m, r) => { base(g, 222); for (let x = 0; x < S; x += 128) { g.fillStyle = grey(175); g.fillRect(x, 0, 3, S); } speckle(g, r, 800, 222, 40, 2); },
  // street
  40: (g, _m, r) => { base(g, 180); for (let y = 0; y < S; y += 32) for (let x = 0; x < S; x += 32) { g.fillStyle = grey(215 + (r() - 0.5) * 30); if (((x + y) / 32) % 2) g.fillRect(x + 2, y + 2, 28, 12), g.fillRect(x + 2, y + 18, 28, 12); else g.fillRect(x + 2, y + 2, 12, 28), g.fillRect(x + 18, y + 2, 12, 28); } },
  41: (g, _m, r) => { base(g, 210); speckle(g, r, 2500, 210, 40, 2); },
  42: (g) => { base(g, 200); g.fillStyle = grey(110); for (const x of [40, 200]) g.fillRect(x, 0, 16, S); g.fillStyle = grey(60); g.fillRect(124, 0, 8, S); },
  43: (g) => { base(g, 120); g.fillStyle = grey(245); for (let x = 16; x < S; x += 64) g.fillRect(x, 0, 32, S); },
  44: (g, _m, r) => { base(g, 140); for (let y = 0, row = 0; y < S; y += 21, row++) for (let x = (row % 2) * 10 - 10; x < S; x += 21) { g.fillStyle = grey(200 + (r() - 0.5) * 50); g.beginPath(); g.ellipse(x + 10, y + 10, 9, 8.5, 0, 0, Math.PI * 2); g.fill(); } },
  // plain white, full alpha
  63: (g, m) => { base(g, 255); full(m); },
};

/** Cut cells: alpha is coverage (the mask), not windows. */
export const CUT_CELLS = new Set([ATLAS_CELL.warrenWeb, ATLAS_CELL.railing, ATLAS_CELL.bracing]);

/** Paint cells [from, to) of the atlas: g the RGB canvas (opaque), m the mask canvas (black =
 *  0). Shapes only: no text is ever drawn. Cells without a painter are flat grey with full alpha
 *  (Tier 1b fills them). */
export function paintCells(g: Paint2D, m: Paint2D, from = 0, to = 64) {
  for (let i = from; i < to; i++) {
    const x0 = (i % ATLAS.grid) * S, y0 = Math.floor(i / ATLAS.grid) * S;
    for (const c of [g, m]) { c.save(); c.translate(x0, y0); c.beginPath(); c.rect(0, 0, S, S); c.clip(); }
    m.fillStyle = '#000'; m.fillRect(0, 0, S, S);
    const p = PAINTERS[i];
    if (p) p(g, m, rng(1000 + i));
    else { base(g, 160); full(m); }
    for (const c of [g, m]) c.restore();
  }
}

let atlasTex: THREE.Texture | null = null;
let pending: ((t: THREE.Texture) => void)[] | null = null;

/** Paint the atlas in idle time after the first frame (browser only) and hand the texture to
 *  `ready`; painted once a page load. Without a document (Node) it does nothing. */
export function scheduleAtlas(ready: (t: THREE.Texture) => void): void {
  if (atlasTex) { ready(atlasTex); return; }
  if (pending) { pending.push(ready); return; }
  if (typeof document === 'undefined') return;
  pending = [ready];
  const cg = document.createElement('canvas'), cm = document.createElement('canvas');
  cg.width = cm.width = SIZE; cg.height = cm.height = SIZE;
  const g = cg.getContext('2d'), m = cm.getContext('2d');
  if (!g || !m) { pending = null; return; }
  const idle = (fn: () => void) => {
    const w = window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(fn, { timeout: 500 }); else setTimeout(fn, 16);
  };
  let next = 0;
  const slice = () => {
    const t0 = performance.now();
    while (next < 64 && performance.now() - t0 < 8) { paintCells(g as Paint2D, m as Paint2D, next, next + 1); next++; }
    if (next < 64) { idle(slice); return; }
    // RGB from the opaque canvas, A from the mask (a canvas can't keep colour under zero alpha);
    // rows flipped so the canvas's top row is the texture's top
    const rgb = g.getImageData(0, 0, SIZE, SIZE).data, msk = m.getImageData(0, 0, SIZE, SIZE).data;
    const data = new Uint8Array(SIZE * SIZE * 4);
    for (let y = 0; y < SIZE; y++) {
      const src = y * SIZE * 4, dst = (SIZE - 1 - y) * SIZE * 4;
      for (let x = 0; x < SIZE * 4; x += 4) {
        data[dst + x] = rgb[src + x]; data[dst + x + 1] = rgb[src + x + 1]; data[dst + x + 2] = rgb[src + x + 2];
        data[dst + x + 3] = msk[src + x];
      }
    }
    const tex = new THREE.DataTexture(data, SIZE, SIZE, THREE.RGBAFormat);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.generateMipmaps = true;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    atlasTex = tex;
    const cbs = pending ?? [];
    pending = null;
    for (const cb of cbs) cb(tex);
  };
  idle(slice);
}
