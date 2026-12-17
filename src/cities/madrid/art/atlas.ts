// Madrid's three atlases, painted on canvases at load (no image files, no lettering: the painters
// never call fillText or strokeText). A feeds M_CITY (facades, roofs, masonry, ground, details),
// C feeds M_GLOW (lights, LED, neon shapes, screens), D feeds M_CROWD (crowd strips, the tifo,
// card-holders). Every atlas is an 8 x 8 grid; each cell keeps a gutter of 1/16 of a cell on each
// side, filled by wrapping the cell's own content, so tiled cells don't bleed into each other.

import * as THREE from 'three';
import { mulberry32 } from '../../../core/rng';

export type AtlasId = 'A' | 'C' | 'D';

export const ATLAS_GRID = 8;
/** gutter as a share of one cell (16 px of 256 in A, 8 px of 128 in C and D) */
export const GUTTER = 1 / 16;
export const ATLAS_SIZE = { A: 2048, A_LOW: 1024, C: 1024, D: 1024 } as const;

/** Atlas A (M_CITY): index = row * 8 + column. Facade cells are one bay by one storey; alpha is the window mask. */
export const CELL_A = {
  // row 0: typical storeys
  STOREY_OCHRE_BALCONY: 0, STOREY_BRICK_MUDEJAR: 1, STOREY_CREAM_MIRADOR: 2, STOREY_ROSE_SHUTTERS: 3,
  STOREY_RIBBON_60S: 4, STOREY_BRICK_50S: 5, STOREY_OLD_TIMBER: 6, STOREY_GRAND_ORDER: 7,
  // row 1: ground floors
  GROUND_SHOP_AWNING: 8, GROUND_ARCADE: 9, GROUND_RUSTICATED: 10, GROUND_DOORS: 11,
  GROUND_CAFE: 12, GROUND_MARQUEE: 13, GROUND_BRONZE_DOORS: 14, GROUND_STAIRS: 15,
  // row 2: roofs and tops
  ROOF_ZINC_MANSARD: 16, ROOF_TILES: 17, ROOF_SLATE_GILT: 18, ROOF_GRAVEL: 19,
  CORNICE: 20, BALUSTRADE_STATUES: 21, COPPER: 22, ZINC_SEAM: 23,
  // row 3: towers and modern glass
  TOWER_BRONZE_WALL: 24, TOWER_PLEATS: 25, TOWER_LATTICE: 26, TOWER_STONE_RIBS: 27,
  TOWER_SAND_VERTICAL: 28, OFFICE_RIBBON: 29, COPPER_FIN_SKIN: 30, GLASS_ROOF: 31,
  // row 4: masonry (4 x 4 m patches)
  GRANITE_ASHLAR: 32, GRANITE_RUSTICATED: 33, LIMESTONE: 34, SANDSTONE_BANDS: 35,
  BRICK: 36, CONCRETE_BOARD: 37, SETTS: 38, PAVING_RADIAL: 39,
  // row 5: ground and seats
  PITCH: 40, ALBERO: 41, SAND: 42, TIMBER_DECK: 43, BALLAST: 44, CANAL_WALL: 45, SEATS: 46, PATINA: 47,
  // row 6: details
  CLOCK_FACE: 48, SUNDIAL: 49, ARMILLARY_BAND: 50, ROSE_WINDOW: 51, VOUSSOIRS: 52, COFFERS: 53,
  RAILING: 54, BALUSTERS: 55,
  // row 7: shading and plain cells
  AO_RAMP: 56, WINDOW_NOISE: 57, FLAT: 58, FLAT_SPECKLE: 59, GP_CHEQUER: 60, GP_CHEVRONS: 61, TEAL_PAINT: 62,
  DARK_GLASS: 63,
} as const;

/** Suggested metres per tile for each atlas A cell ([across, up]); the Kit uses it when a paint gives none. */
export function tileA(cell: number): [number, number] {
  const row = cell >> 3;
  if (row === 0) return [3.4, 3.6];
  if (row === 1) return [4.2, 4.6];
  if (row === 3) return cell === CELL_A.COPPER_FIN_SKIN ? [4, 8] : [3, 4];
  if (row === 6) return [4, 4];
  if (cell === CELL_A.AO_RAMP) return [1000, 6];
  return [4, 4];
}

/** Atlas C (M_GLOW) rectangles: [column, row, columns, rows]. */
export const RECTS_C: [number, number, number, number][] = [];
const rc = (c: number, r: number, w = 1, h = 1) => RECTS_C.push([c, r, w, h]) - 1;
export const CELL_C = {
  CHASE_BULBS: rc(0, 0, 4), LED_RIBBON: rc(4, 0, 4),
  FLOOD: rc(0, 1), LANTERN: rc(1, 1), GLOBE: rc(2, 1), WINDOW_WARM: rc(3, 1), WINDOW_COOL: rc(4, 1),
  HALO: rc(5, 1), LAMP_HEAD: rc(6, 1), SPARKLE: rc(7, 1),
  SCREEN_WING: rc(0, 2, 2, 2), SCREEN_CHEQUER: rc(2, 2, 2, 2), SCREEN_CHEVRONS: rc(4, 2, 2, 2), SCREEN_WAVES: rc(6, 2, 2, 2),
  NEON_SUN: rc(0, 4, 2), NEON_WING: rc(2, 4, 2), NEON_WAVE: rc(4, 4, 2), NEON_STAR: rc(6, 4, 2),
  NEON_CHEVRON: rc(0, 5, 2), NEON_REEL: rc(2, 5, 2), NEON_CUP: rc(4, 5, 2), NEON_FAN: rc(6, 5, 2),
  LED_TEAL: rc(0, 6), LED_AMBER: rc(1, 6), LED_CREAM: rc(2, 6), COPPER_GLOW: rc(3, 6), CLOCK_GLOW: rc(4, 6),
  FLOOD_STRIP: rc(5, 6), WHITE: rc(6, 6), PORTAL_OUTLINE: rc(7, 6),
} as const;

/** Atlas D (M_CROWD) rectangles: [column, row, columns, rows]. Arms-up cells sit two rows (0.25) below the seated ones. */
export const RECTS_D: [number, number, number, number][] = [];
const rd = (c: number, r: number, w = 1, h = 1) => RECTS_D.push([c, r, w, h]) - 1;
export const CELL_D = {
  STRIP_SEATED_A: rd(0, 0, 2), STRIP_SEATED_B: rd(2, 0, 2), STRIP_SEATED_C: rd(4, 0, 2),
  STRIP_STANDING_A: rd(0, 1, 2), STRIP_STANDING_B: rd(2, 1, 2), STRIP_STANDING_C: rd(4, 1, 2),
  STRIP_ARMS_A: rd(0, 2, 2), STRIP_ARMS_B: rd(2, 2, 2), STRIP_ARMS_C: rd(4, 2, 2),
  FIGURE_0: rd(0, 3), FIGURE_1: rd(1, 3), FIGURE_2: rd(2, 3), FIGURE_3: rd(3, 3),
  FIGURE_4: rd(4, 3), FIGURE_5: rd(5, 3), FIGURE_6: rd(6, 3), FIGURE_7: rd(7, 3),
  STANDING_0: rd(0, 4), STANDING_1: rd(1, 4), STANDING_2: rd(2, 4), STANDING_3: rd(3, 4),
  STANDING_4: rd(4, 4), STANDING_5: rd(5, 4), STANDING_6: rd(6, 4), STANDING_7: rd(7, 4),
  FIGURE_UP_0: rd(0, 5), FIGURE_UP_1: rd(1, 5), FIGURE_UP_2: rd(2, 5), FIGURE_UP_3: rd(3, 5),
  FIGURE_UP_4: rd(4, 5), FIGURE_UP_5: rd(5, 5), FIGURE_UP_6: rd(6, 5), FIGURE_UP_7: rd(7, 5),
  TIFO: rd(0, 6, 4, 2),
  CARD_AMBER: rd(4, 6), CARD_TEAL: rd(5, 6), CARD_COPPER: rd(6, 6), CARD_INK: rd(7, 6),
  BANNER_CHEQUER: rd(4, 7), BANNER_CHEVRONS: rd(5, 7), BANNER_STRIPES: rd(6, 7), BANNER_WING: rd(7, 7),
} as const;
/** how far down (in atlas UV) the arms-up variant of a seated cell sits */
export const ARMS_UP_DV = 0.25;

/** A cell's grid rectangle [column, row, columns, rows]. */
export function cellGrid(atlas: AtlasId, cell: number): [number, number, number, number] {
  if (atlas === 'A') return [cell & 7, cell >> 3, 1, 1];
  const r = (atlas === 'C' ? RECTS_C : RECTS_D)[cell];
  if (!r) throw new Error(`No cell ${cell} in atlas ${atlas}`);
  return r;
}

/** A cell's content rectangle in UV [u0, v0, du, dv] (v down from the top of the canvas, as the shader reads it). */
export function cellRect(atlas: AtlasId, cell: number, out: number[] = [0, 0, 0, 0]) {
  const [c, r, w, h] = cellGrid(atlas, cell);
  const k = 1 / ATLAS_GRID, g = GUTTER * k;
  out[0] = c * k + g; out[1] = r * k + g; out[2] = w * k - 2 * g; out[3] = h * k - 2 * g;
  return out;
}

// ---------------------------------------------------------------------------------------------
// painting

type Ctx = CanvasRenderingContext2D;
interface Cell { ctx: Ctx; x: number; y: number; w: number; h: number; s: number; r: () => number }

const PAL = {
  copper: '#b8673a', copperLit: '#d98b4f', bronze: '#7a5634', patina: '#3f8f86', gilt: '#c9a24a', zinc: '#6c6f72',
  terracotta: '#b5563a', brick: '#a4553b', tiles: '#a9583c', ochre: '#d6a35c', rose: '#d79a83', cream: '#e7d9bd',
  limestone: '#e8dcc2', telegrafo: '#efe8da', granite: '#9c958a', graniteWarm: '#b1a796', sand1: '#d8c7a6', sand2: '#cdb48c',
  slate: '#4f5b66', glassBronze: '#5b4a3e', glassBlue: '#3f6274', glassTeal: '#3d6f73', glassDark: '#2e3a44',
  ink: '#0e1116', gpCream: '#f4f1ea', amber: '#ffb020', teal: '#22c3b4', ledTeal: '#22d3c5',
  window: '#ffcf8a', lamp: '#ffd9a0', flood: '#eef4ff', iron: '#24282c', shutter: '#3f6b4a', timber: '#7a5238',
};

function rect(c: Cell, x: number, y: number, w: number, h: number, col: string) {
  c.ctx.fillStyle = col;
  c.ctx.fillRect(c.x + x * c.s, c.y + y * c.s, w * c.s, h * c.s);
}
/** units: every painter works in a 224 x 224 box (s scales it to the real cell) */
function base(c: Cell, col: string) { rect(c, 0, 0, 224, 224, col); }
/** dot fields for speckle, written pixel by pixel once per (colours, count, size) and drawn with one drawImage */
const dotFields = new Map<string, CanvasImageSource | null>();
function dotField(cols: string[], n: number, size: number): CanvasImageSource | null {
  const key = `${cols.join()}|${n}|${size}`;
  if (dotFields.has(key)) return dotFields.get(key)!;
  let field: CanvasImageSource | null = null;
  const S = 224;
  const canvas = typeof OffscreenCanvas !== 'undefined' ? new OffscreenCanvas(S, S)
    : typeof document !== 'undefined' ? Object.assign(document.createElement('canvas'), { width: S, height: S }) : null;
  const g = canvas?.getContext('2d') as CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D | null | undefined;
  if (canvas && g) {
    const img = g.createImageData(S, S), d = img.data, r = mulberry32(n * 31 + size * 7 + cols.length);
    const rgb = cols.map((h) => { const v = parseInt(h.slice(1), 16); return [(v >> 16) & 255, (v >> 8) & 255, v & 255]; });
    for (let i = 0; i < n; i++) {
      const [R, G, B] = rgb[i % rgb.length];
      const x0 = Math.floor(r() * S), y0 = Math.floor(r() * S);
      const w = Math.max(1, Math.round(size * (0.5 + r()))), h = Math.max(1, Math.round(size * (0.5 + r())));
      for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) {
        const o = (((y % S) * S) + (x % S)) * 4; // wraps, so tiled cells stay seamless
        d[o] = R; d[o + 1] = G; d[o + 2] = B; d[o + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    field = canvas;
  }
  dotFields.set(key, field);
  return field;
}
function speckle(c: Cell, cols: string[], n: number, size: number, alpha = 0.18) {
  const f = dotField(cols, n, size);
  if (!f) return;
  c.ctx.globalAlpha = alpha;
  c.ctx.drawImage(f, c.x, c.y, 224 * c.s, 224 * c.s);
  c.ctx.globalAlpha = 1;
}
/** glass that lights at night: painted, then its alpha lowered to 0.5 (the window mask) */
function pane(c: Cell, x: number, y: number, w: number, h: number, col: string) {
  rect(c, x, y, w, h, col);
  const g = c.ctx;
  g.globalCompositeOperation = 'destination-out';
  g.globalAlpha = 0.5;
  rect(c, x, y, w, h, '#000');
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
}
function hLines(c: Cell, step: number, col: string, wid: number, y0 = 0) {
  for (let y = y0; y < 224; y += step) rect(c, 0, y, 224, wid, col);
}
function courses(c: Cell, rows: number, cols: number, joint: string, tones: string[]) {
  const h = 224 / rows, w = 224 / cols;
  for (let i = 0; i < rows; i++) {
    const off = i % 2 ? w / 2 : 0;
    for (let j = -1; j <= cols; j++) {
      rect(c, j * w + off, i * h, w, h, tones[Math.floor(c.r() * tones.length)]);
      rect(c, j * w + off, i * h, 1.5, h, joint);
    }
    rect(c, 0, i * h, 224, 1.5, joint);
  }
}
function railing(c: Cell, x: number, y: number, w: number, h: number, col = PAL.iron) {
  rect(c, x, y, w, 3, col);
  rect(c, x, y + h - 2, w, 2, col);
  for (let k = x; k <= x + w; k += 6) rect(c, k, y, 1.6, h, col);
}
function windowBay(c: Cell, x: number, y: number, w: number, h: number, frame: string, glass = PAL.glassDark) {
  rect(c, x - 4, y - 4, w + 8, h + 8, frame);
  pane(c, x, y, w, h, glass);
  rect(c, x + w / 2 - 1, y, 2, h, frame);
  rect(c, x, y + h * 0.35, w, 2, frame);
}
function arch(c: Cell, cx: number, top: number, w: number, bottom: number, col: string) {
  const g = c.ctx;
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(c.x + (cx - w / 2) * c.s, c.y + bottom * c.s);
  g.lineTo(c.x + (cx - w / 2) * c.s, c.y + (top + w / 2) * c.s);
  g.arc(c.x + cx * c.s, c.y + (top + w / 2) * c.s, (w / 2) * c.s, Math.PI, 0);
  g.lineTo(c.x + (cx + w / 2) * c.s, c.y + bottom * c.s);
  g.closePath();
  g.fill();
}
function disc(c: Cell, cx: number, cy: number, r: number, col: string | CanvasGradient) {
  const g = c.ctx;
  g.fillStyle = col;
  g.beginPath();
  g.arc(c.x + cx * c.s, c.y + cy * c.s, Math.max(0.1, r * c.s), 0, Math.PI * 2);
  g.fill();
}
function line(c: Cell, x0: number, y0: number, x1: number, y1: number, col: string, wid: number) {
  const g = c.ctx;
  g.strokeStyle = col;
  g.lineWidth = wid * c.s;
  g.beginPath();
  g.moveTo(c.x + x0 * c.s, c.y + y0 * c.s);
  g.lineTo(c.x + x1 * c.s, c.y + y1 * c.s);
  g.stroke();
}
function radial(c: Cell, cx: number, cy: number, r0: number, r1: number, inner: string, outer: string) {
  const g = c.ctx.createRadialGradient(c.x + cx * c.s, c.y + cy * c.s, r0 * c.s, c.x + cx * c.s, c.y + cy * c.s, r1 * c.s);
  g.addColorStop(0, inner);
  g.addColorStop(1, outer);
  return g;
}
function vgrad(c: Cell, stops: [number, string][]) {
  const g = c.ctx.createLinearGradient(0, c.y, 0, c.y + 224 * c.s);
  for (const [t, col] of stops) g.addColorStop(t, col);
  c.ctx.fillStyle = g;
  c.ctx.fillRect(c.x, c.y, 224 * c.s, 224 * c.s);
}
function hgrad(c: Cell, stops: [number, string][]) {
  const g = c.ctx.createLinearGradient(c.x, 0, c.x + c.w, 0);
  for (const [t, col] of stops) g.addColorStop(t, col);
  c.ctx.fillStyle = g;
  c.ctx.fillRect(c.x, c.y, c.w, c.h);
}

type Painter = (c: Cell) => void;

const stucco = (col: string) => (c: Cell) => { base(c, col); speckle(c, ['#000', '#fff'], 260, 5, 0.06); };

/** Atlas A: 64 painters, in cell order. */
const PAINT_A: Painter[] = [
  // row 0: storeys
  (c) => { stucco(PAL.ochre)(c); windowBay(c, 72, 40, 80, 130, PAL.cream); railing(c, 56, 150, 112, 26); rect(c, 50, 176, 124, 6, PAL.cream); },
  (c) => { courses(c, 28, 7, '#7d3f2b', [PAL.brick, '#9b4d35', '#ad5c40']); rect(c, 60, 30, 104, 160, PAL.cream); windowBay(c, 72, 44, 80, 130, PAL.cream); hLines(c, 224, PAL.cream, 10, 200); },
  (c) => { stucco(PAL.limestone)(c); rect(c, 40, 24, 144, 170, '#f2ecde'); for (let i = 0; i < 3; i++) pane(c, 50 + i * 43, 34, 38, 150, PAL.glassBlue); rect(c, 34, 186, 156, 10, PAL.cream); },
  (c) => { stucco(PAL.rose)(c); windowBay(c, 80, 44, 64, 124, PAL.cream); rect(c, 44, 40, 30, 132, PAL.shutter); rect(c, 150, 40, 30, 132, PAL.shutter); for (let y = 44; y < 170; y += 8) { rect(c, 44, y, 30, 2, '#2c4d35'); rect(c, 150, y, 30, 2, '#2c4d35'); } railing(c, 70, 150, 84, 20); },
  (c) => { base(c, '#ddd5c4'); pane(c, 0, 70, 224, 86, PAL.glassBlue); for (let x = 0; x < 224; x += 37) rect(c, x, 70, 3, 86, '#cfc8b8'); rect(c, 0, 156, 224, 8, '#bdb4a2'); },
  (c) => { courses(c, 28, 7, '#6e3a29', ['#94503a', '#8a4934', '#a05a42']); rect(c, 66, 36, 92, 146, PAL.sand1); windowBay(c, 76, 46, 72, 126, PAL.sand1); },
  (c) => { stucco('#cf9a52')(c); windowBay(c, 76, 40, 72, 124, PAL.cream); rect(c, 52, 158, 120, 8, PAL.timber); for (let x = 56; x < 172; x += 9) rect(c, x, 134, 3, 26, PAL.timber); rect(c, 52, 132, 120, 4, PAL.timber); },
  (c) => { stucco(PAL.telegrafo)(c); rect(c, 10, 0, 22, 224, '#f6f1e6'); rect(c, 192, 0, 22, 224, '#f6f1e6'); rect(c, 6, 0, 30, 4, '#d8ceb8'); arch(c, 112, 28, 76, 190, '#d8ceb8'); arch(c, 112, 36, 62, 184, PAL.glassDark); pane(c, 81, 70, 62, 114, PAL.glassDark); rect(c, 0, 200, 224, 10, '#d8ceb8'); },
  // row 1: ground floors
  (c) => { base(c, PAL.cream); pane(c, 20, 80, 184, 120, PAL.glassDark); rect(c, 10, 40, 204, 36, '#f4f1ea'); for (let x = 10; x < 214; x += 34) rect(c, x, 40, 17, 36, '#e2dccd'); rect(c, 10, 74, 204, 6, '#cfc6b2'); },
  (c) => { base(c, PAL.graniteWarm); arch(c, 112, 20, 160, 224, '#4a3f36'); pane(c, 52, 100, 120, 124, PAL.glassDark); speckle(c, ['#000'], 120, 4, 0.08); },
  (c) => { courses(c, 6, 3, '#6e6961', [PAL.granite, '#948d82', '#a39c90']); },
  (c) => { base(c, PAL.ochre); speckle(c, ['#000'], 200, 4, 0.06); arch(c, 112, 30, 110, 224, PAL.cream); arch(c, 112, 40, 92, 224, '#3a2a20'); rect(c, 111, 70, 2, 154, '#22180f'); },
  (c) => { base(c, PAL.cream); pane(c, 16, 60, 192, 150, PAL.glassBronze); rect(c, 0, 40, 224, 20, PAL.teal); for (let x = 20; x < 220; x += 48) disc(c, x, 196, 14, '#e9e2d2'); },
  (c) => { base(c, PAL.ink); rect(c, 0, 20, 224, 50, PAL.gilt); for (let x = 8; x < 224; x += 16) disc(c, x, 45, 5, PAL.lamp); pane(c, 20, 90, 184, 134, PAL.glassDark); },
  (c) => { courses(c, 5, 2, '#7a746b', [PAL.graniteWarm, '#a89e8d']); rect(c, 52, 50, 120, 174, '#3a2a1c'); rect(c, 58, 56, 52, 168, PAL.bronze); rect(c, 114, 56, 52, 168, PAL.bronze); },
  (c) => { base(c, PAL.granite); for (let i = 0; i < 10; i++) { rect(c, 0, 120 + i * 10, 224, 10, i % 2 ? '#8b847a' : '#aaa397'); } rect(c, 40, 20, 144, 96, '#3a3a3a'); pane(c, 48, 28, 128, 88, PAL.glassDark); },
  // row 2: roofs and tops
  (c) => { base(c, PAL.zinc); for (let x = 0; x < 224; x += 16) rect(c, x, 0, 2, 224, '#585b5e'); disc(c, 112, 112, 34, PAL.cream); disc(c, 112, 112, 26, PAL.glassDark); },
  (c) => { for (let y = 0; y < 224; y += 16) for (let x = (y / 16) % 2 ? -12 : 0; x < 224; x += 24) { rect(c, x, y, 24, 16, ['#a9583c', '#9c4f35', '#b5633f'][Math.floor(c.r() * 3)]); rect(c, x, y + 13, 24, 3, '#7b3c27'); } },
  (c) => { base(c, PAL.slate); speckle(c, ['#000', '#fff'], 180, 4, 0.08); for (let x = 0; x < 224; x += 56) rect(c, x, 0, 6, 224, PAL.gilt); },
  (c) => { base(c, '#8d877b'); speckle(c, ['#5f5a52', '#b0a99c'], 900, 3, 0.4); rect(c, 120, 40, 70, 70, '#6f6b64'); },
  (c) => { base(c, PAL.cream); for (let i = 0; i < 6; i++) rect(c, 0, 30 + i * 28, 224, 14 - i, i % 2 ? '#cfc2a6' : '#f0e6d0'); for (let x = 4; x < 224; x += 16) rect(c, x, 190, 10, 20, '#d6c9ad'); },
  (c) => { base(c, PAL.limestone); rect(c, 0, 0, 224, 24, '#d8ccb2'); rect(c, 0, 200, 224, 24, '#d8ccb2'); for (let x = 12; x < 224; x += 22) { disc(c, x, 110, 8, '#e3d8bf'); rect(c, x - 4, 60, 8, 140, '#ddd1b6'); } disc(c, 112, 50, 14, '#cbbd9f'); rect(c, 104, 60, 16, 60, '#cbbd9f'); },
  (c) => { base(c, PAL.copper); speckle(c, [PAL.patina, PAL.copperLit, '#8a4a2a'], 500, 10, 0.35); vgrad(c, [[0, 'rgba(63,143,134,0.35)'], [0.5, 'rgba(63,143,134,0)'], [1, 'rgba(63,143,134,0.15)']]); },
  (c) => { base(c, '#7a7d80'); for (let x = 0; x < 224; x += 28) { rect(c, x, 0, 4, 224, '#9a9da0'); rect(c, x + 4, 0, 2, 224, '#55585b'); } },
  // row 3: towers and modern glass
  (c) => { base(c, PAL.bronze); for (let x = 0; x < 224; x += 56) pane(c, x + 6, 10, 44, 200, PAL.glassBronze); hLines(c, 224, '#5e4128', 10, 212); },
  (c) => { hgrad(c, [[0, PAL.glassBlue], [0.5, PAL.glassTeal], [1, '#2f5566']]); pane(c, 8, 8, 208, 196, PAL.glassTeal); rect(c, 0, 206, 224, 18, '#c9d2d4'); rect(c, 110, 0, 4, 224, '#d6dee0'); },
  (c) => { base(c, PAL.glassDark); pane(c, 0, 0, 224, 224, PAL.glassDark); for (let k = -224; k < 448; k += 56) { line(c, k, 0, k + 224, 224, '#ece8de', 12); line(c, k + 224, 0, k, 224, '#ece8de', 12); } },
  (c) => { base(c, '#e2dccd'); for (let x = 0; x < 224; x += 74) pane(c, x + 14, 0, 46, 224, PAL.glassBlue); hLines(c, 224, '#cfc7b4', 6, 0); },
  (c) => { base(c, PAL.sand1); speckle(c, [PAL.sand2], 200, 6, 0.25); for (let x = 0; x < 224; x += 45) pane(c, x + 14, 14, 16, 196, PAL.glassDark); },
  (c) => { base(c, '#c9ccc9'); pane(c, 0, 30, 224, 120, PAL.glassBlue); pane(c, 0, 168, 224, 30, PAL.glassBlue); for (let x = 0; x < 224; x += 28) rect(c, x, 30, 2, 168, '#a9aeb0'); },
  (c) => { base(c, '#3a2a20'); for (let x = 0; x < 224; x += 28) { rect(c, x, 0, 18, 224, PAL.copper); rect(c, x + 12, 0, 6, 224, PAL.copperLit); } },
  (c) => { base(c, '#7f9aa6'); pane(c, 0, 0, 224, 224, '#6f8d9c'); for (let x = 0; x < 224; x += 56) rect(c, x, 0, 4, 224, '#d8dcd8'); for (let y = 0; y < 224; y += 56) rect(c, 0, y, 224, 4, '#d8dcd8'); },
  // row 4: masonry
  (c) => { courses(c, 4, 2, '#6e6961', [PAL.granite, '#948d82', '#a39c90', '#8f887d']); speckle(c, ['#000', '#fff'], 700, 2.5, 0.18); },
  (c) => { courses(c, 4, 2, '#5b5650', [PAL.granite, '#8f887d']); for (let i = 0; i < 4; i++) rect(c, 0, i * 56 + 50, 224, 6, '#6e6961'); speckle(c, ['#000', '#fff'], 500, 2.5, 0.18); },
  (c) => { courses(c, 4, 2, '#cdbfa3', [PAL.limestone, '#e1d4b9', '#ebdfc8']); speckle(c, ['#a89d85'], 260, 2, 0.15); },
  (c) => { courses(c, 4, 1, '#b8a47e', [PAL.sand1, PAL.sand2]); for (let y = 20; y < 224; y += 56) for (let x = 6; x < 224; x += 14) rect(c, x, y, 8, 3, '#b09a72'); },
  (c) => { courses(c, 28, 7, '#7d3f2b', [PAL.brick, '#9b4d35', '#ad5c40']); },
  (c) => { base(c, '#a19c94'); for (let y = 0; y < 224; y += 14) rect(c, 0, y, 224, 1.5, '#8b867e'); speckle(c, ['#77736c', '#c2bdb4'], 400, 3, 0.2); },
  (c) => { courses(c, 16, 10, '#575249', ['#8a8478', '#7c766b', '#958f83', '#6f6a60']); },
  (c) => { base(c, '#cbbfa6'); for (let k = 0; k < 7; k++) { c.ctx.strokeStyle = '#a99c82'; c.ctx.lineWidth = 2 * c.s; c.ctx.beginPath(); c.ctx.arc(c.x, c.y, (k + 1) * 34 * c.s, 0, Math.PI / 2); c.ctx.stroke(); } for (let a = 0; a < 8; a++) line(c, 0, 0, 260 * Math.cos(a * Math.PI / 16), 260 * Math.sin(a * Math.PI / 16), '#a99c82', 2); },
  // row 5: ground and seats
  (c) => { for (let i = 0; i < 4; i++) rect(c, 0, i * 56, 224, 56, i % 2 ? '#4f8a3c' : '#5d9a46'); speckle(c, ['#2f5f24', '#7fb35f'], 600, 3, 0.25); },
  (c) => { base(c, '#c98f4e'); speckle(c, ['#a8713a', '#dfa868', '#b77c40'], 900, 4, 0.35); },
  (c) => { base(c, '#e3cfa2'); speckle(c, ['#c9b382', '#f2e2bd', '#b8a070'], 900, 3, 0.35); },
  (c) => { for (let i = 0; i < 8; i++) { rect(c, 0, i * 28, 224, 28, ['#8a5d3e', '#7a5238', '#94664a'][i % 3]); rect(c, 0, i * 28 + 26, 224, 2, '#4a3222'); } },
  (c) => { base(c, '#6e675e'); speckle(c, ['#4a453f', '#8d857a', '#a49c90'], 1100, 4, 0.55); for (let y = 8; y < 224; y += 36) rect(c, 0, y, 224, 14, '#5a4636'); rect(c, 0, 50, 224, 6, '#9aa0a4'); rect(c, 0, 168, 224, 6, '#9aa0a4'); },
  (c) => { courses(c, 6, 2, '#6c665d', [PAL.granite, '#8e877c']); vgrad(c, [[0, 'rgba(0,0,0,0)'], [0.62, 'rgba(0,0,0,0)'], [0.66, 'rgba(40,50,40,0.45)'], [1, 'rgba(30,45,35,0.6)']]); c.ctx.strokeStyle = '#3c3a36'; c.ctx.lineWidth = 3 * c.s; c.ctx.beginPath(); c.ctx.arc(c.x + 112 * c.s, c.y + 112 * c.s, 9 * c.s, 0, Math.PI * 2); c.ctx.stroke(); },
  (c) => { const cols = [PAL.terracotta, PAL.ochre, PAL.teal, '#c46a3e', '#d9a25a']; for (let y = 0; y < 224; y += 28) for (let x = 0; x < 224; x += 28) { rect(c, x, y, 28, 28, cols[Math.floor(c.r() * cols.length)]); rect(c, x, y + 22, 28, 6, 'rgba(0,0,0,0.3)'); } },
  (c) => { base(c, PAL.bronze); speckle(c, [PAL.patina, '#5d8f7a', '#9b7044'], 700, 8, 0.35); },
  // row 6: details
  (c) => { base(c, PAL.cream); disc(c, 112, 112, 104, PAL.gilt); disc(c, 112, 112, 94, '#f6f0e0'); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; line(c, 112 + 80 * Math.sin(a), 112 - 80 * Math.cos(a), 112 + 90 * Math.sin(a), 112 - 90 * Math.cos(a), PAL.ink, k % 3 ? 3 : 7); } const hA = (6 + 40 / 60) / 12 * Math.PI * 2, mA = 40 / 60 * Math.PI * 2; line(c, 112, 112, 112 + 50 * Math.sin(hA), 112 - 50 * Math.cos(hA), PAL.ink, 8); line(c, 112, 112, 112 + 76 * Math.sin(mA), 112 - 76 * Math.cos(mA), PAL.ink, 5); disc(c, 112, 112, 7, PAL.ink); },
  (c) => { base(c, PAL.bronze); speckle(c, [PAL.patina], 200, 8, 0.3); for (let k = 0; k <= 12; k++) { const a = Math.PI + (k / 12) * Math.PI; line(c, 112, 200, 112 + 190 * Math.cos(a), 200 + 190 * Math.sin(a), PAL.gilt, k % 3 ? 2 : 4); } },
  (c) => { base(c, PAL.bronze); rect(c, 0, 20, 224, 6, PAL.gilt); rect(c, 0, 198, 224, 6, PAL.gilt); for (let x = 0; x < 224; x += 14) rect(c, x, 26, 2, x % 56 ? 18 : 34, PAL.gilt); },
  (c) => { base(c, PAL.limestone); disc(c, 112, 112, 100, '#cdbf9f'); disc(c, 112, 112, 90, PAL.glassBlue); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; line(c, 112, 112, 112 + 90 * Math.sin(a), 112 - 90 * Math.cos(a), '#cdbf9f', 6); disc(c, 112 + 56 * Math.sin(a + 0.26), 112 - 56 * Math.cos(a + 0.26), 12, ['#8c3b2c', '#c9a24a', '#3d6f73'][k % 3]); } disc(c, 112, 112, 20, '#cdbf9f'); },
  (c) => { base(c, PAL.limestone); for (let k = 0; k < 9; k++) { const a0 = Math.PI + k * Math.PI / 9; line(c, 112 + 70 * Math.cos(a0), 200 + 70 * Math.sin(a0), 112 + 110 * Math.cos(a0), 200 + 110 * Math.sin(a0), '#bfb193', 3); } speckle(c, ['#a99c82'], 160, 3, 0.2); },
  (c) => { base(c, '#d8ccb2'); for (let y = 0; y < 224; y += 56) for (let x = 0; x < 224; x += 56) { rect(c, x + 6, y + 6, 44, 44, '#b6a98c'); rect(c, x + 14, y + 14, 28, 28, '#c8bb9f'); disc(c, x + 28, y + 28, 5, PAL.gilt); } },
  (c) => { base(c, '#15120f'); railing(c, 0, 20, 224, 184, '#59616a'); rect(c, 0, 16, 224, 8, '#59616a'); for (let x = 0; x < 224; x += 28) disc(c, x + 14, 110, 10, '#59616a'); },
  (c) => { base(c, '#3a3530'); rect(c, 0, 0, 224, 30, PAL.limestone); rect(c, 0, 194, 224, 30, PAL.limestone); for (let x = 6; x < 224; x += 28) { rect(c, x + 5, 30, 10, 164, '#ddd1b6'); disc(c, x + 10, 112, 11, '#ddd1b6'); disc(c, x + 10, 60, 7, '#ddd1b6'); } },
  // row 7: shading and plain
  (c) => { vgrad(c, [[0, '#ffffff'], [0.75, '#e6e6e6'], [1, '#8f8f8f']]); },
  (c) => { base(c, '#20242a'); for (let y = 0; y < 224; y += 14) for (let x = 0; x < 224; x += 14) if (c.r() < 0.4) rect(c, x + 2, y + 2, 10, 10, PAL.window); },
  (c) => { base(c, '#ffffff'); },
  (c) => { base(c, '#f2f2f2'); speckle(c, ['#000', '#fff'], 500, 4, 0.08); },
  (c) => { for (let y = 0; y < 224; y += 28) for (let x = 0; x < 224; x += 28) rect(c, x, y, 28, 28, ((x + y) / 28) % 2 ? PAL.ink : PAL.gpCream); },
  (c) => { base(c, PAL.ink); for (let k = -224; k < 448; k += 56) { const g = c.ctx; g.fillStyle = PAL.amber; g.beginPath(); g.moveTo(c.x + k * c.s, c.y); g.lineTo(c.x + (k + 28) * c.s, c.y); g.lineTo(c.x + (k + 84) * c.s, c.y + 112 * c.s); g.lineTo(c.x + (k + 28) * c.s, c.y + 224 * c.s); g.lineTo(c.x + k * c.s, c.y + 224 * c.s); g.lineTo(c.x + (k + 56) * c.s, c.y + 112 * c.s); g.closePath(); g.fill(); } },
  (c) => { base(c, PAL.teal); speckle(c, ['#000'], 120, 4, 0.06); },
  (c) => { base(c, PAL.glassDark); pane(c, 0, 0, 224, 224, PAL.glassDark); },
];

/** Atlas C: painters by cell (a rectangle may span several grid cells). */
const PAINT_C: Record<number, Painter> = {
  [CELL_C.CHASE_BULBS]: (c) => { base(c, '#1a120a'); for (let x = 14; x < 224; x += 28) { disc(c, x, 112, 60, radial(c, x, 112, 0, 60, 'rgba(255,200,120,0.6)', 'rgba(255,200,120,0)')); disc(c, x, 112, 9, '#fff1c8'); } },
  [CELL_C.LED_RIBBON]: (c) => { hgrad(c, [[0, PAL.ledTeal], [0.5, '#9ff7ee'], [1, PAL.ledTeal]]); vgrad(c, [[0, 'rgba(0,0,0,0.6)'], [0.5, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,0.6)']]); },
  [CELL_C.FLOOD]: (c) => { base(c, '#000'); disc(c, 112, 112, 112, radial(c, 112, 112, 10, 112, PAL.flood, 'rgba(238,244,255,0)')); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) disc(c, 46 + i * 44, 46 + j * 44, 14, '#ffffff'); },
  [CELL_C.LANTERN]: (c) => { base(c, '#000'); disc(c, 112, 112, 110, radial(c, 112, 112, 0, 110, '#fff3d0', 'rgba(255,200,120,0)')); },
  [CELL_C.GLOBE]: (c) => { base(c, '#000'); disc(c, 112, 112, 100, radial(c, 112, 112, 20, 100, '#fff8e8', 'rgba(255,217,160,0.1)')); },
  [CELL_C.WINDOW_WARM]: (c) => { vgrad(c, [[0, '#ffdca0'], [1, '#e8a85a']]); for (let x = 0; x < 224; x += 56) rect(c, x, 0, 6, 224, '#3a2a1c'); },
  [CELL_C.WINDOW_COOL]: (c) => { vgrad(c, [[0, '#d8ecff'], [1, '#9cc0e0']]); for (let y = 0; y < 224; y += 28) rect(c, 0, y, 224, 4, '#2e3a44'); },
  [CELL_C.HALO]: (c) => { base(c, '#000'); disc(c, 112, 112, 112, radial(c, 112, 112, 0, 112, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)')); },
  [CELL_C.LAMP_HEAD]: (c) => { base(c, '#000'); disc(c, 112, 112, 90, radial(c, 112, 112, 0, 90, '#ffffff', PAL.lamp)); },
  [CELL_C.SPARKLE]: (c) => { base(c, '#000'); disc(c, 112, 112, 60, radial(c, 112, 112, 0, 60, '#ffffff', 'rgba(255,255,255,0)')); line(c, 112, 10, 112, 214, '#ffffff', 4); line(c, 10, 112, 214, 112, '#ffffff', 4); },
  [CELL_C.SCREEN_WING]: (c) => { base(c, PAL.ink); wing(c, PAL.amber); },
  [CELL_C.SCREEN_CHEQUER]: (c) => { for (let y = 0; y < 224; y += 28) for (let x = 0; x < 224; x += 28) rect(c, x, y, 28, 28, ((x + y) / 28) % 2 ? PAL.ink : PAL.gpCream); vgrad(c, [[0, 'rgba(255,176,32,0.4)'], [1, 'rgba(255,176,32,0)']]); },
  [CELL_C.SCREEN_CHEVRONS]: (c) => { base(c, PAL.ink); for (let k = 0; k < 4; k++) chevron(c, 30 + k * 46, 112, 40, k % 2 ? PAL.amber : PAL.ledTeal); },
  [CELL_C.SCREEN_WAVES]: (c) => { base(c, '#0b2a2c'); for (let k = 0; k < 8; k++) { const g = c.ctx; g.strokeStyle = k % 2 ? PAL.ledTeal : PAL.amber; g.lineWidth = 6 * c.s; g.beginPath(); for (let x = 0; x <= 224; x += 8) { const y = 20 + k * 26 + 10 * Math.sin(x / 224 * Math.PI * 4 + k); if (x === 0) g.moveTo(c.x + x * c.s, c.y + y * c.s); else g.lineTo(c.x + x * c.s, c.y + y * c.s); } g.stroke(); } },
  [CELL_C.NEON_SUN]: (c) => { base(c, '#000'); disc(c, 112, 112, 50, radial(c, 112, 112, 30, 50, PAL.amber, 'rgba(255,176,32,0)')); disc(c, 112, 112, 32, '#ffd27a'); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; line(c, 112 + 42 * Math.cos(a), 112 + 42 * Math.sin(a), 112 + 70 * Math.cos(a), 112 + 70 * Math.sin(a), PAL.amber, 6); } },
  [CELL_C.NEON_WING]: (c) => { base(c, '#000'); wing(c, PAL.ledTeal); },
  [CELL_C.NEON_WAVE]: (c) => { base(c, '#000'); const g = c.ctx; g.strokeStyle = '#ff6fa8'; g.lineWidth = 10 * c.s; g.beginPath(); for (let x = 10; x <= 214; x += 6) { const y = 112 + 40 * Math.sin(x / 204 * Math.PI * 3); if (x === 10) g.moveTo(c.x + x * c.s, c.y + y * c.s); else g.lineTo(c.x + x * c.s, c.y + y * c.s); } g.stroke(); },
  [CELL_C.NEON_STAR]: (c) => { base(c, '#000'); star(c, 112, 112, 80, 34, '#ffe28a'); },
  [CELL_C.NEON_CHEVRON]: (c) => { base(c, '#000'); chevron(c, 70, 112, 60, PAL.amber); chevron(c, 130, 112, 60, PAL.amber); },
  [CELL_C.NEON_REEL]: (c) => { base(c, '#000'); disc(c, 112, 112, 80, '#ff5a50'); disc(c, 112, 112, 66, '#000'); for (let k = 0; k < 6; k++) disc(c, 112 + 40 * Math.cos(k * Math.PI / 3), 112 + 40 * Math.sin(k * Math.PI / 3), 14, '#ff5a50'); },
  [CELL_C.NEON_CUP]: (c) => { base(c, '#000'); rect(c, 60, 90, 90, 80, '#7ff0ff'); rect(c, 70, 90, 70, 70, '#000'); rect(c, 150, 110, 24, 10, '#7ff0ff'); rect(c, 50, 176, 120, 8, '#7ff0ff'); },
  [CELL_C.NEON_FAN]: (c) => { base(c, '#000'); for (let k = 0; k < 7; k++) { const a = Math.PI + (k / 6) * Math.PI; line(c, 112, 170, 112 + 100 * Math.cos(a), 170 + 100 * Math.sin(a), '#ff8a5a', 7); } },
  [CELL_C.LED_TEAL]: (c) => { base(c, PAL.ledTeal); },
  [CELL_C.LED_AMBER]: (c) => { base(c, PAL.amber); },
  [CELL_C.LED_CREAM]: (c) => { base(c, PAL.gpCream); },
  [CELL_C.COPPER_GLOW]: (c) => { vgrad(c, [[0, PAL.copperLit], [1, '#5a2a12']]); },
  [CELL_C.CLOCK_GLOW]: (c) => { base(c, '#000'); disc(c, 112, 112, 104, '#fff4dc'); for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6; line(c, 112 + 80 * Math.sin(a), 112 - 80 * Math.cos(a), 112 + 96 * Math.sin(a), 112 - 96 * Math.cos(a), '#3a2a1c', 6); } },
  [CELL_C.FLOOD_STRIP]: (c) => { base(c, '#101010'); for (let x = 8; x < 224; x += 28) rect(c, x, 40, 20, 144, PAL.flood); },
  [CELL_C.WHITE]: (c) => { base(c, '#ffffff'); },
  [CELL_C.PORTAL_OUTLINE]: (c) => { base(c, '#000'); rect(c, 0, 80, 224, 64, PAL.ledTeal); rect(c, 0, 100, 224, 24, '#c8fff9'); },
};

function wing(c: Cell, col: string) {
  const g = c.ctx;
  g.fillStyle = col;
  g.beginPath();
  const p = [[20, 150], [112, 70], [204, 60], [140, 110], [190, 112], [100, 160]];
  p.forEach(([x, y], i) => (i ? g.lineTo(c.x + x * c.s, c.y + y * c.s) : g.moveTo(c.x + x * c.s, c.y + y * c.s)));
  g.closePath();
  g.fill();
}
function chevron(c: Cell, x: number, y: number, s: number, col: string) {
  const g = c.ctx;
  g.fillStyle = col;
  g.beginPath();
  const p = [[x - s / 2, y - s], [x, y - s], [x + s / 2, y], [x, y + s], [x - s / 2, y + s], [x, y]];
  p.forEach(([px, py], i) => (i ? g.lineTo(c.x + px * c.s, c.y + py * c.s) : g.moveTo(c.x + px * c.s, c.y + py * c.s)));
  g.closePath();
  g.fill();
}
function star(c: Cell, x: number, y: number, R: number, r: number, col: string) {
  const g = c.ctx;
  g.fillStyle = col;
  g.beginPath();
  for (let k = 0; k < 10; k++) {
    const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r : R;
    const px = c.x + (x + q * Math.cos(a)) * c.s, py = c.y + (y + q * Math.sin(a)) * c.s;
    if (k) g.lineTo(px, py); else g.moveTo(px, py);
  }
  g.closePath();
  g.fill();
}

/** The crowd's colours: terracotta, ochre, teal, copper, ink and a little cream (no red-and-white or blue-and-white pairs). */
const CROWD = [PAL.terracotta, PAL.ochre, PAL.teal, PAL.copper, PAL.ink, '#c9843f', '#2f8f85', '#8a4a2a'];
const SKIN = ['#e0b48c', '#c58c62', '#8e5a3a', '#f0c9a4', '#a86c48'];
const HAIR = ['#2a1d14', '#4a3020', '#1a1410', '#7a5a3a', '#9a9a96'];

/** figures: pose 0 seated, 1 standing, 2 arms up; drawn in a 224-unit box at (x0, width w) */
function figure(c: Cell, x0: number, w: number, pose: number, shirt: string, skin: string, hair: string, y0 = 0) {
  const cx = x0 + w / 2, head = w * 0.2, top = y0 + (pose === 1 ? 40 : 70);
  rect(c, cx - w * 0.38, top + head * 2.2, w * 0.76, 224, shirt);
  disc(c, cx - w * 0.38 + w * 0.12, top + head * 2.2 + w * 0.12, w * 0.12, shirt);
  disc(c, cx + w * 0.38 - w * 0.12, top + head * 2.2 + w * 0.12, w * 0.12, shirt);
  rect(c, cx - w * 0.1, top + head * 1.6, w * 0.2, head, skin);
  disc(c, cx, top + head, head, skin);
  disc(c, cx, top + head * 0.75, head * 0.9, hair);
  rect(c, cx - head, top + head * 0.75, head * 2, head * 0.35, hair);
  if (pose === 2) {
    rect(c, cx - w * 0.46, top - 30, w * 0.14, head * 2.2 + 50, shirt);
    rect(c, cx + w * 0.32, top - 30, w * 0.14, head * 2.2 + 50, shirt);
    disc(c, cx - w * 0.39, top - 32, w * 0.09, skin);
    disc(c, cx + w * 0.39, top - 32, w * 0.09, skin);
  }
}
/** a strip: two staggered rows of about ten figures across a 448 x 224 box (painted at a uniform scale) */
function strip(c: Cell, pose: number, way: number) {
  const n = 10, w = c.w / n, rng = mulberry32(17 + way * 31);
  for (const [row, y0] of [[0, -50], [1, 30]] as const) {
    for (let i = -1; i <= n; i++) {
      const shirt = rng() < 0.12 ? PAL.gpCream : CROWD[(Math.floor(rng() * CROWD.length) + way * 3) % CROWD.length];
      const x = i * w + (row ? 0 : w / 2) + (rng() - 0.5) * 4;
      figure(c, x + w * 0.06, w * 0.88, pose, shirt, SKIN[Math.floor(rng() * SKIN.length)], HAIR[Math.floor(rng() * HAIR.length)], y0 + (rng() - 0.5) * 8);
    }
  }
}

const PAINT_D: Record<number, Painter> = {};
/** cells painted at a uniform scale in a (224 x aspect) x 224 box instead of a stretched 224 square */
const UNIFORM = new Set<Painter>();
const strips = [CELL_D.STRIP_SEATED_A, CELL_D.STRIP_STANDING_A, CELL_D.STRIP_ARMS_A];
for (let pose = 0; pose < 3; pose++) for (let way = 0; way < 3; way++) {
  const p: Painter = (c) => strip(c, pose, way);
  UNIFORM.add(p);
  PAINT_D[strips[pose] + way] = p;
}
for (let k = 0; k < 8; k++) {
  const shirt = CROWD[k], skin = SKIN[k % SKIN.length], hair = HAIR[(k * 3) % HAIR.length];
  PAINT_D[CELL_D.FIGURE_0 + k] = (c) => figure(c, 40, 144, 0, shirt, skin, hair);
  PAINT_D[CELL_D.STANDING_0 + k] = (c) => figure(c, 40, 144, 1, shirt, skin, hair);
  PAINT_D[CELL_D.FIGURE_UP_0 + k] = (c) => figure(c, 40, 144, 2, shirt, skin, hair);
}
PAINT_D[CELL_D.TIFO] = (c) => {
  // an abstract sunset wing: copper sky bands, an amber sun, a teal wing, ink ground; no lettering, no crest
  vgrad(c, [[0, PAL.copper], [0.45, '#d98b4f'], [0.7, PAL.amber], [1, PAL.ochre]]);
  disc(c, 112, 150, 60, PAL.amber);
  disc(c, 112, 150, 46, '#ffd27a');
  rect(c, 0, 170, 224, 54, PAL.ink);
  for (let x = 0; x < 224; x += 16) rect(c, x, 170, 8, 6, PAL.gpCream);
  wing(c, PAL.teal);
};
PAINT_D[CELL_D.CARD_AMBER] = (c) => base(c, PAL.amber);
PAINT_D[CELL_D.CARD_TEAL] = (c) => base(c, PAL.teal);
PAINT_D[CELL_D.CARD_COPPER] = (c) => base(c, PAL.copper);
PAINT_D[CELL_D.CARD_INK] = (c) => base(c, PAL.ink);
PAINT_D[CELL_D.BANNER_CHEQUER] = PAINT_A[CELL_A.GP_CHEQUER];
PAINT_D[CELL_D.BANNER_CHEVRONS] = PAINT_A[CELL_A.GP_CHEVRONS];
PAINT_D[CELL_D.BANNER_STRIPES] = (c) => { for (let k = 0; k < 8; k++) rect(c, 0, k * 28, 224, 28, [PAL.ink, PAL.amber, PAL.gpCream, PAL.teal][k % 4]); };
PAINT_D[CELL_D.BANNER_WING] = (c) => { base(c, PAL.ink); wing(c, PAL.amber); };

/** Copy the cell's content edges into its gutters (wrapping), so mip levels up to 3 don't bleed. */
function wrapGutters(ctx: Ctx, x: number, y: number, w: number, h: number, g: number) {
  const src = ctx.canvas;
  // left and right strips, then top and bottom rows (with corners)
  ctx.drawImage(src, x + w - g, y, g, h, x - g, y, g, h);
  ctx.drawImage(src, x, y, g, h, x + w, y, g, h);
  ctx.drawImage(src, x - g, y + h - g, w + 2 * g, g, x - g, y - g, w + 2 * g, g);
  ctx.drawImage(src, x - g, y, w + 2 * g, g, x - g, y + h, w + 2 * g, g);
}

function newCanvas(w: number, h: number): { canvas: CanvasImageSource; ctx: Ctx } | null {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(w, h);
    const ctx = canvas.getContext('2d') as unknown as Ctx | null;
    return ctx ? { canvas, ctx } : null;
  }
  if (typeof document === 'undefined') return null;
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d');
  return ctx ? { canvas, ctx } : null;
}

function paintCells(ctx: Ctx, size: number, atlas: AtlasId, painters: Record<number, Painter> | Painter[], seed: number) {
  const cellPx = size / ATLAS_GRID, g = cellPx * GUTTER;
  ctx.clearRect(0, 0, size, size);
  // each cell is painted on a small scratch canvas, then stamped 3 x 3 times (clipped) so its gutters wrap;
  // copying within the big atlas instead would snapshot the whole atlas for every copy
  const scratch = newCanvas(Math.ceil(cellPx * 4), Math.ceil(cellPx * 2));
  const ids = Object.keys(painters).map(Number);
  for (const id of ids) {
    const paint = (painters as Record<number, Painter>)[id];
    if (!paint) continue;
    const [col, row, cw, chh] = cellGrid(atlas, id);
    const x = col * cellPx + g, y = row * cellPx + g, w = cw * cellPx - 2 * g, h = chh * cellPx - 2 * g;
    const target = scratch ? scratch.ctx : ctx;
    const ox = scratch ? 0 : x, oy = scratch ? 0 : y;
    if (scratch) target.clearRect(0, 0, w + 1, h + 1);
    target.save();
    target.beginPath();
    target.rect(ox, oy, w, h);
    target.clip();
    // painters work in a 224-unit square; wide cells get a horizontal stretch, except the uniform ones
    target.translate(ox, oy);
    const uni = UNIFORM.has(paint);
    target.scale(uni ? h / 224 : w / 224, h / 224);
    const c: Cell = { ctx: target, x: 0, y: 0, w: uni ? (224 * w) / h : 224, h: 224, s: 1, r: mulberry32(seed + id * 7919) };
    paint(c);
    target.restore();
    target.globalAlpha = 1;
    target.globalCompositeOperation = 'source-over';
    if (!scratch) { wrapGutters(ctx, x, y, w, h, g); continue; }
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - g, y - g, w + 2 * g, h + 2 * g);
    ctx.clip();
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) ctx.drawImage(scratch.canvas, 0, 0, w, h, x + dx * w, y + dy * h, w, h);
    ctx.restore();
  }
}

/** Paint atlas A (64 cells) into a size x size context. */
export function paintAtlasA(ctx: Ctx, size: number) { paintCells(ctx, size, 'A', PAINT_A, 1001); }
/** Paint atlas C (glow) into a size x size context. */
export function paintAtlasC(ctx: Ctx, size: number) { paintCells(ctx, size, 'C', PAINT_C, 2002); }
/** Paint atlas D (crowd) into a size x size context; the background stays transparent (alpha-tested). */
export function paintAtlasD(ctx: Ctx, size: number) { paintCells(ctx, size, 'D', PAINT_D, 3003); }

// ---------------------------------------------------------------------------------------------
// textures (cached per city: painted once, shared by every route)

const cache = new Map<string, THREE.CanvasTexture>();

function makeTexture(key: string, size: number, paint: (ctx: Ctx, size: number) => void, aniso = 1) {
  const hit = cache.get(key);
  if (hit) return hit;
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  paint(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.flipY = false; // the shader reads v down from the canvas top, like cellRect
  tex.anisotropy = aniso;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.name = `madrid-atlas-${key}`;
  cache.set(key, tex);
  return tex;
}

/** Atlas A: 1024 on Low, 2048 otherwise. Painted before the first frame. */
export function atlasA(low: boolean, aniso = 1) {
  const size = low ? ATLAS_SIZE.A_LOW : ATLAS_SIZE.A;
  return makeTexture(`A${size}`, size, paintAtlasA, aniso);
}
/** Atlas C, painted after the first frame. */
export function atlasC() { return makeTexture('C', ATLAS_SIZE.C, paintAtlasC); }
/** Atlas D, painted after the first frame. */
export function atlasD() { return makeTexture('D', ATLAS_SIZE.D, paintAtlasD); }
