// Everest's two atlases, painted in code on canvases the first time a material asks for them
// (never at import: src/cities/art.ts imports every city's art at boot).
//
// Atlas A (512 x 512, 8 x 8 cells of 64 px, a 2 px gutter in each): walls, timber, metal, camp,
// animals, sacred patterns and boards for M_HIMAL, with an emissive twin (only the cells that glow
// after dark) and an ORM twin (G roughness, B metalness).
// Atlas F (256 x 128, 4 x 2 cells of 64 px): the five prayer flags, the darchor banner, the ladder
// and the footbridge's mesh deck, for M_CLOTH.
//
// No cell carries text, script, pseudo-script, mantra or numerals: the painters only fill shapes.

import * as THREE from 'three';

export const ATLAS_A_SIZE = 512;
export const ATLAS_A_CELL = 64;
export const ATLAS_GUTTER = 2;
export const ATLAS_F_W = 256;
export const ATLAS_F_H = 128;

/** Every named cell of atlas A as [row, col] (LANDMARKS 2.3, with CITY.md 3.3's changes). */
export const CELL = {
  // row 0, walls
  whitewash: [0, 0], window: [0, 1], cloister: [0, 2], frieze: [0, 3], masonry: [0, 4], dryStone: [0, 5], maniStones: [0, 6], flagstones: [0, 7],
  // row 1, timber and paint
  beamBand: [1, 0], pillar: [1, 1], door: [1, 2], darkTimber: [1, 3], planks: [1, 4], frameBlue: [1, 5], frameGreen: [1, 6], panes: [1, 7],
  // row 2, metal and roofs
  gold: [2, 0], goldRings: [2, 1], tinGreen: [2, 2], tinBlue: [2, 3], tinRed: [2, 4], slate: [2, 5], aluminium: [2, 6], cableMesh: [2, 7],
  // row 3, camp
  tentOrange: [3, 0], tentYellow: [3, 1], tentRed: [3, 2], tentGreen: [3, 3], tentBlue: [3, 4], messYellow: [3, 5], canvas: [3, 6], barrel: [3, 7],
  // row 4, animals and ground
  yakBlack: [4, 0], yakBrown: [4, 1], yakPiebald: [4, 2], saddleRug: [4, 3], wallTop: [4, 4], cairnStones: [4, 5], helipad: [4, 6], windsock: [4, 7],
  // row 5, sacred and the sign blank
  eyes: [5, 0], mandala: [5, 1], wheel: [5, 2], lampShelf: [5, 3], signBlank: [5, 4], snow: [5, 5], iceTrim: [5, 6], darkRock: [5, 7],
  // row 6, boards (pattern only: no names)
  boardTeapot: [6, 0], boardJuniper: [6, 1], boardPoppy: [6, 2], boardMountain: [6, 3], railBanner: [6, 4], tarp: [6, 5], ropeCoil: [6, 6],
  // row 7, spare; cell 7 is plain white, the default for parts coloured by their vertex colour
  plain: [7, 7],
} as const satisfies Record<string, readonly [number, number]>;

export type CellName = keyof typeof CELL;

/** A cell's UV rectangle inside its gutter (CanvasTexture flips y, so row 0 is the top). */
export interface CellRect { u0: number; v0: number; u1: number; v1: number }

/** Atlas A's cell (row 0-7 from the top, col 0-7 from the left) as a UV rectangle. */
export function atlasCell(row: number, col: number): CellRect {
  const s = ATLAS_A_SIZE, c = ATLAS_A_CELL, g = ATLAS_GUTTER;
  return {
    u0: (col * c + g) / s,
    u1: ((col + 1) * c - g) / s,
    v1: 1 - (row * c + g) / s,
    v0: 1 - ((row + 1) * c - g) / s,
  };
}

/** Atlas F's cell 0-7 (0-4 the flags blue, white, red, green, yellow; 5 banner; 6 ladder; 7 deck). */
export function flagCell(i: number): CellRect {
  const col = i % 4, row = Math.floor(i / 4);
  return { u0: col / 4, u1: (col + 1) / 4, v1: 1 - row / 2, v0: 1 - (row + 1) / 2 };
}

/** The flag colours, always in this order. */
export const FLAG_COLOURS = ['#2f6fc0', '#f3f1ea', '#c8392b', '#3f8f4f', '#efc23a'] as const;

/** The part of a 2D context the painters use: tests pass a mock whose fillText and strokeText throw. */
export type Paint2D = Pick<
  CanvasRenderingContext2D,
  'fillStyle' | 'strokeStyle' | 'lineWidth' | 'globalAlpha' | 'fillRect' | 'clearRect' | 'beginPath' | 'moveTo' | 'lineTo' | 'arc' | 'closePath' | 'fill' | 'stroke'
>;

// ---------------------------------------------------------------- painting helpers

/** a small deterministic hash noise (0..1) so the atlas paints the same every run */
function hash(i: number) {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function rect(g: Paint2D, x: number, y: number, w: number, h: number, c: string) {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
}

function circle(g: Paint2D, x: number, y: number, r: number, c: string, fill = true, lw = 2) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  if (fill) { g.fillStyle = c; g.fill(); } else { g.strokeStyle = c; g.lineWidth = lw; g.stroke(); }
}

function poly(g: Paint2D, pts: number[], c: string) {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath();
  g.fillStyle = c;
  g.fill();
}

function line(g: Paint2D, pts: number[], c: string, lw: number) {
  g.beginPath();
  g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.strokeStyle = c;
  g.lineWidth = lw;
  g.stroke();
}

/** speckle a cell with a few lighter and darker dabs */
function grain(g: Paint2D, x: number, y: number, seed: number, n: number, amt: number) {
  for (let i = 0; i < n; i++) {
    const r = hash(seed + i * 3.1);
    g.globalAlpha = amt * hash(seed + i * 7.7);
    rect(g, x + Math.floor(hash(seed + i) * 60), y + Math.floor(hash(seed + i * 1.9) * 60), 2 + Math.floor(r * 4), 2, r > 0.5 ? '#ffffff' : '#000000');
  }
  g.globalAlpha = 1;
}

function courses(g: Paint2D, x: number, y: number, rows: number, c: string, joint: string, seed: number) {
  const h = 64 / rows;
  rect(g, x, y, 64, 64, joint);
  for (let r = 0; r < rows; r++) {
    let cx = r % 2 ? -8 : 0;
    while (cx < 64) {
      const w = 10 + Math.floor(hash(seed + r * 13 + cx) * 14);
      const x0 = Math.max(0, cx), x1 = Math.min(64, cx + w - 1);
      if (x1 > x0) {
        g.globalAlpha = 0.85 + 0.15 * hash(seed + cx * 1.3 + r);
        rect(g, x + x0, y + r * h + 1, x1 - x0, h - 2, c);
        g.globalAlpha = 1;
      }
      cx += w;
    }
  }
}

function stripes(g: Paint2D, x: number, y: number, cols: string[], vertical = false) {
  const n = cols.length, s = 64 / n;
  for (let i = 0; i < n; i++) {
    if (vertical) rect(g, x + i * s, y, Math.ceil(s), 64, cols[i]);
    else rect(g, x, y + i * s, 64, Math.ceil(s), cols[i]);
  }
}

/** a tent panel: its colour, seams and a darker skirt (the lower 20 %) */
function tent(g: Paint2D, x: number, y: number, c: string) {
  rect(g, x, y, 64, 64, c);
  g.globalAlpha = 0.25;
  rect(g, x, y + 51, 64, 13, '#000000');
  for (let i = 1; i < 4; i++) rect(g, x + i * 16, y, 1, 64, '#000000');
  g.globalAlpha = 1;
}

/** the abstract windhorse: a running horse in three strokes with a round jewel on its back */
function windhorse(g: Paint2D, x: number, y: number, c: string) {
  line(g, [x + 18, y + 40, x + 26, y + 30, x + 40, y + 30, x + 46, y + 22], c, 3); // back and neck
  line(g, [x + 22, y + 34, x + 16, y + 46, x + 30, y + 36, x + 28, y + 48], c, 2.5); // hind legs
  line(g, [x + 40, y + 31, x + 46, y + 44, x + 38, y + 34, x + 44, y + 48], c, 2.5); // fore legs
  circle(g, x + 33, y + 24, 3.2, c);
}

// ---------------------------------------------------------------- atlas A

/** Paints atlas A's colour, emissive and ORM layers (each 512 x 512). */
export function paintAtlasA(map: Paint2D, emissive: Paint2D, orm: Paint2D) {
  const S = ATLAS_A_SIZE;
  rect(map, 0, 0, S, S, '#ffffff');
  rect(emissive, 0, 0, S, S, '#000000');
  rect(orm, 0, 0, S, S, '#ffcc00'); // AO 1, roughness 0.8, metal 0
  const at = (name: CellName) => {
    const [r, c] = CELL[name];
    return [c * 64, r * 64] as const;
  };
  const ormCell = (name: CellName, rough: number, metal: number) => {
    const [x, y] = at(name);
    orm.fillStyle = `rgb(255,${Math.round(rough * 255)},${Math.round(metal * 255)})`;
    orm.fillRect(x, y, 64, 64);
  };
  const glow = (x: number, y: number, w: number, h: number, c = '#ffb24a') => rect(emissive, x, y, w, h, c);

  // row 0, walls
  { const [x, y] = at('whitewash'); rect(map, x, y, 64, 64, '#efe9dc'); grain(map, x, y, 1, 40, 0.08); }
  {
    const [x, y] = at('window');
    rect(map, x, y, 64, 64, '#efe9dc'); grain(map, x, y, 2, 30, 0.08);
    poly(map, [x + 16, y + 54, x + 48, y + 54, x + 44, y + 14, x + 20, y + 14], '#1c1a19'); // the trapezoid surround
    rect(map, x + 22, y + 18, 20, 30, '#2f5f8f');
    rect(map, x + 25, y + 21, 14, 24, '#3a3028');
    rect(map, x + 31, y + 21, 2, 24, '#2f5f8f');
    glow(x + 25, y + 21, 14, 24);
  }
  {
    const [x, y] = at('cloister');
    rect(map, x, y, 64, 64, '#efe9dc');
    for (let i = 0; i < 3; i++) { rect(map, x + 6 + i * 20, y + 24, 12, 18, '#1c1a19'); rect(map, x + 8 + i * 20, y + 26, 8, 14, '#3a3028'); glow(x + 8 + i * 20, y + 26, 8, 14); }
  }
  {
    const [x, y] = at('frieze');
    rect(map, x, y, 64, 64, '#6c1e18'); grain(map, x, y, 4, 60, 0.15);
    for (let i = 0; i < 3; i++) circle(map, x + 11 + i * 21, y + 32, 6, '#d6a63a');
  }
  { const [x, y] = at('masonry'); courses(map, x, y, 6, '#8b8174', '#5d554c', 5); }
  { const [x, y] = at('dryStone'); courses(map, x, y, 8, '#6a6158', '#3f3933', 6); grain(map, x, y, 6, 30, 0.12); }
  {
    const [x, y] = at('maniStones');
    courses(map, x, y, 4, '#8b8174', '#4f4842', 7);
    // carved lotus and wheel shapes, no script
    circle(map, x + 16, y + 24, 7, '#efe9dc', false, 2);
    poly(map, [x + 40, y + 30, x + 46, y + 18, x + 52, y + 30], '#efe9dc');
    circle(map, x + 26, y + 48, 5, '#efe9dc', false, 2);
  }
  { const [x, y] = at('flagstones'); courses(map, x, y, 3, '#8b8174', '#5d554c', 8); }

  // row 1, timber and paint
  { const [x, y] = at('beamBand'); stripes(map, x, y, ['#2f6fc0', '#3f8f4f', '#c8392b', '#efc23a', '#2f6fc0', '#3f8f4f', '#c8392b', '#efc23a']); }
  {
    const [x, y] = at('pillar');
    rect(map, x, y, 64, 64, '#a8261c');
    rect(map, x, y, 64, 12, '#d6a63a'); rect(map, x, y + 12, 64, 4, '#2f6fc0');
  }
  {
    const [x, y] = at('door');
    rect(map, x, y, 64, 64, '#a8261c');
    rect(map, x + 31, y, 2, 64, '#3e2a1b');
    for (let r = 0; r < 5; r++) for (let c = 0; c < 4; c++) circle(map, x + 9 + c * 15, y + 8 + r * 12, 2, '#d6a63a');
    glow(x + 30, y, 4, 64, '#7a4a20');
  }
  { const [x, y] = at('darkTimber'); stripes(map, x, y, ['#3e2a1b', '#46301f', '#3a2719', '#43301e'], true); }
  { const [x, y] = at('planks'); stripes(map, x, y, ['#6b4a2e', '#5e4128', '#715034', '#634529', '#6b4a2e', '#5a3e26']); }
  { const [x, y] = at('frameBlue'); rect(map, x, y, 64, 64, '#2f5f8f'); rect(map, x + 10, y + 10, 44, 44, '#1c1a19'); glow(x + 12, y + 12, 40, 40, '#ffc27a'); }
  { const [x, y] = at('frameGreen'); rect(map, x, y, 64, 64, '#3f8f4f'); rect(map, x + 10, y + 10, 44, 44, '#1c1a19'); glow(x + 12, y + 12, 40, 40, '#ffc27a'); }
  {
    const [x, y] = at('panes');
    rect(map, x, y, 64, 64, '#3e2a1b');
    for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) { rect(map, x + 4 + c * 20, y + 4 + r * 30, 16, 26, '#9fb4c4'); glow(x + 4 + c * 20, y + 4 + r * 30, 16, 26, '#ffc27a'); }
  }

  // row 2, metal and roofs
  { const [x, y] = at('gold'); rect(map, x, y, 64, 64, '#d6a63a'); grain(map, x, y, 21, 30, 0.1); ormCell('gold', 0.35, 0.9); }
  {
    const [x, y] = at('goldRings');
    rect(map, x, y, 64, 64, '#d6a63a');
    for (let i = 0; i < 13; i++) rect(map, x, y + 2 + i * 4.8, 64, 1.5, '#8a6620');
    ormCell('goldRings', 0.35, 0.9);
  }
  for (const [name, c] of [['tinGreen', '#3f7b5a'], ['tinBlue', '#4d7f8c'], ['tinRed', '#9b3b2a']] as const) {
    const [x, y] = at(name);
    rect(map, x, y, 64, 64, c);
    g8(map, x, y);
    ormCell(name, 0.5, 0.6);
  }
  { const [x, y] = at('slate'); courses(map, x, y, 8, '#55524e', '#3a3835', 23); }
  { const [x, y] = at('aluminium'); rect(map, x, y, 64, 64, '#b8bec6'); ormCell('aluminium', 0.4, 0.8); }
  {
    const [x, y] = at('cableMesh');
    rect(map, x, y, 64, 64, '#6f7378');
    for (let i = 0; i < 8; i++) { rect(map, x + i * 8, y, 1, 64, '#c2c8ce'); rect(map, x, y + i * 8, 64, 1, '#c2c8ce'); }
    ormCell('cableMesh', 0.5, 0.7);
  }

  // row 3, camp (tents glow warm from inside at night, darker at the skirt)
  const tents = [['tentOrange', '#e8742a', '#ff8a2e'], ['tentYellow', '#efc23a', '#ffcf4a'], ['tentRed', '#c8392b', '#ff8a2e'], ['tentGreen', '#3f8f4f', '#ffcf4a'], ['tentBlue', '#3b7fc4', '#ff8a2e'], ['messYellow', '#efc23a', '#ffc070']] as const;
  for (const [name, c, e] of tents) {
    const [x, y] = at(name);
    tent(map, x, y, c);
    glow(x, y, 64, 51, e);
    emissive.globalAlpha = 0.5; glow(x, y + 51, 64, 13, e); emissive.globalAlpha = 1;
    ormCell(name, 0.7, 0);
  }
  { const [x, y] = at('canvas'); rect(map, x, y, 64, 64, '#cdbf9e'); grain(map, x, y, 31, 40, 0.1); }
  {
    const [x, y] = at('barrel');
    rect(map, x, y, 64, 64, '#3b7fc4');
    for (const yy of [10, 30, 50]) rect(map, x, y + yy, 64, 4, '#2c62a0');
    ormCell('barrel', 0.45, 0);
  }

  // row 4, animals and ground
  { const [x, y] = at('yakBlack'); rect(map, x, y, 64, 64, '#2a2320'); grain(map, x, y, 41, 60, 0.2); }
  { const [x, y] = at('yakBrown'); rect(map, x, y, 64, 64, '#4a3426'); grain(map, x, y, 42, 60, 0.2); }
  {
    const [x, y] = at('yakPiebald');
    rect(map, x, y, 64, 64, '#2a2320');
    circle(map, x + 20, y + 24, 12, '#e6dfcf'); circle(map, x + 46, y + 44, 9, '#e6dfcf');
  }
  {
    const [x, y] = at('saddleRug');
    rect(map, x, y, 64, 64, '#a8261c');
    rect(map, x + 8, y + 8, 48, 48, '#2f5f8f');
    poly(map, [x + 32, y + 14, x + 50, y + 32, x + 32, y + 50, x + 14, y + 32], '#efc23a');
  }
  { const [x, y] = at('wallTop'); courses(map, x, y, 2, '#8b8174', '#5d554c', 44); }
  { const [x, y] = at('cairnStones'); courses(map, x, y, 5, '#7c736a', '#4a443e', 45); grain(map, x, y, 45, 30, 0.15); }
  {
    const [x, y] = at('helipad');
    rect(map, x, y, 64, 64, '#6a6158');
    circle(map, x + 32, y + 32, 26, '#efe9dc', false, 3);
    rect(map, x + 20, y + 18, 5, 28, '#efe9dc'); rect(map, x + 39, y + 18, 5, 28, '#efe9dc'); rect(map, x + 20, y + 30, 24, 4, '#efe9dc');
  }
  { const [x, y] = at('windsock'); stripes(map, x, y, ['#e8742a', '#f3f1ea', '#e8742a', '#f3f1ea', '#e8742a'], true); }

  // row 5, sacred, the sign blank, snow, ice, rock
  {
    const [x, y] = at('eyes');
    rect(map, x, y, 64, 64, '#efe9dc');
    for (const s of [-1, 1]) {
      line(map, [x + 32 + s * 22, y + 22, x + 32 + s * 14, y + 18, x + 32 + s * 6, y + 22], '#1c1a19', 2.5); // the brow
      poly(map, [x + 32 + s * 22, y + 32, x + 32 + s * 14, y + 27, x + 32 + s * 6, y + 32, x + 32 + s * 14, y + 36], '#f3f1ea');
      circle(map, x + 32 + s * 14, y + 31.5, 3.2, '#2f5f8f');
      circle(map, x + 32 + s * 14, y + 31.5, 1.5, '#1c1a19');
    }
  }
  {
    const [x, y] = at('mandala');
    rect(map, x, y, 64, 64, '#2f6fc0');
    circle(map, x + 32, y + 32, 28, '#c8392b');
    rect(map, x + 14, y + 14, 36, 36, '#efc23a');
    rect(map, x + 20, y + 20, 24, 24, '#3f8f4f');
    circle(map, x + 32, y + 32, 9, '#f3f1ea');
    circle(map, x + 32, y + 32, 4, '#c8392b');
  }
  {
    const [x, y] = at('wheel');
    rect(map, x, y, 64, 64, '#6c1e18');
    circle(map, x + 32, y + 32, 24, '#d6a63a', false, 4);
    circle(map, x + 32, y + 32, 6, '#d6a63a');
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      line(map, [x + 32, y + 32, x + 32 + Math.cos(a) * 24, y + 32 + Math.sin(a) * 24], '#d6a63a', 2.5);
    }
    ormCell('wheel', 0.4, 0.6);
  }
  {
    const [x, y] = at('lampShelf');
    rect(map, x, y, 64, 64, '#3e2a1b');
    for (let i = 0; i < 6; i++) {
      rect(map, x + 4 + i * 10, y + 38, 7, 6, '#d6a63a');
      poly(map, [x + 7.5 + i * 10, y + 26, x + 10 + i * 10, y + 36, x + 5 + i * 10, y + 36], '#ffcf6a');
      emissive.beginPath(); emissive.moveTo(x + 7.5 + i * 10, y + 24); emissive.lineTo(x + 11 + i * 10, y + 37); emissive.lineTo(x + 4 + i * 10, y + 37); emissive.closePath();
      emissive.fillStyle = '#ffb24a'; emissive.fill();
    }
  }
  { const [x, y] = at('signBlank'); rect(map, x, y, 64, 64, '#efe9dc'); }
  { const [x, y] = at('snow'); rect(map, x, y, 64, 64, '#dfe6ec'); grain(map, x, y, 55, 20, 0.05); ormCell('snow', 0.6, 0); }
  { const [x, y] = at('iceTrim'); stripes(map, x, y, ['#bfe4ef', '#8fcbe0', '#3f9fc0', '#8fcbe0']); ormCell('iceTrim', 0.25, 0); }
  { const [x, y] = at('darkRock'); rect(map, x, y, 64, 64, '#2e2b2a'); grain(map, x, y, 57, 60, 0.18); }

  // row 6, the four lodge boards (a carved board, a painted border, one plain motif: no names)
  const board = (name: CellName) => {
    const [x, y] = at(name);
    rect(map, x, y, 64, 64, '#6b4a2e');
    rect(map, x + 4, y + 4, 56, 56, '#c48a3a');
    rect(map, x + 8, y + 8, 48, 48, '#3e2a1b');
    return [x, y] as const;
  };
  {
    const [x, y] = board('boardTeapot');
    circle(map, x + 32, y + 36, 12, '#d6a63a');
    poly(map, [x + 42, y + 34, x + 52, y + 26, x + 50, y + 32, x + 44, y + 40], '#d6a63a');
    rect(map, x + 28, y + 20, 8, 5, '#d6a63a');
  }
  {
    const [x, y] = board('boardJuniper');
    line(map, [x + 18, y + 50, x + 46, y + 14], '#3f8f4f', 3);
    for (let i = 0; i < 5; i++) {
      const t = i / 5, px = x + 20 + t * 24, py = y + 47 - t * 30;
      poly(map, [px, py, px - 8, py - 6, px - 2, py - 1], '#3f8f4f');
      poly(map, [px, py, px + 7, py + 5, px + 2, py - 1], '#3f8f4f');
    }
  }
  {
    const [x, y] = board('boardPoppy');
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; circle(map, x + 32 + Math.cos(a) * 9, y + 30 + Math.sin(a) * 9, 8, '#5b8fd6'); }
    circle(map, x + 32, y + 30, 5, '#efc23a');
    line(map, [x + 32, y + 40, x + 32, y + 54], '#3f8f4f', 2);
  }
  {
    const [x, y] = board('boardMountain');
    poly(map, [x + 10, y + 50, x + 28, y + 18, x + 36, y + 30, x + 42, y + 24, x + 54, y + 50], '#efe9dc');
    poly(map, [x + 24, y + 26, x + 28, y + 18, x + 32, y + 26], '#3e2a1b');
  }
  { const [x, y] = at('railBanner'); stripes(map, x, y, [...FLAG_COLOURS], true); }
  { const [x, y] = at('tarp'); rect(map, x, y, 64, 64, '#2f6fc0'); for (let i = 1; i < 4; i++) rect(map, x + i * 16, y, 1, 64, '#24569a'); }
  {
    const [x, y] = at('ropeCoil');
    rect(map, x, y, 64, 64, '#6b4a2e');
    for (let r = 26; r > 4; r -= 5) circle(map, x + 32, y + 32, r, '#d9c27a', false, 3);
  }
  // row 7: spare, plain white (the default cell)
  rect(map, 0, 7 * 64, S, 64, '#ffffff');
}

/** corrugations on a tin cell */
function g8(g: Paint2D, x: number, y: number) {
  g.globalAlpha = 0.18;
  for (let i = 0; i < 16; i++) rect(g, x + i * 4, y, 2, 64, i % 2 ? '#ffffff' : '#000000');
  g.globalAlpha = 1;
}

// ---------------------------------------------------------------- atlas F

/** Paints atlas F (256 x 128): alpha is 0 where the cloth is cut away (alphaTest 0.5). */
export function paintAtlasF(g: Paint2D) {
  g.clearRect(0, 0, ATLAS_F_W, ATLAS_F_H);
  for (let i = 0; i < 5; i++) {
    const x = (i % 4) * 64, y = Math.floor(i / 4) * 64;
    const c = FLAG_COLOURS[i];
    rect(g, x, y + 4, 64, 54, c);
    // a frayed lower edge
    for (let k = 0; k < 16; k++) rect(g, x + k * 4, y + 58, 3, 1 + Math.floor(hash(i * 31 + k) * 5), c);
    const ink = i === 1 ? '#7d7466' : 'rgba(20,16,12,0.55)';
    windhorse(g, x, y + 2, ink);
    for (const [dx, dy] of [[8, 12], [56, 12], [8, 52], [56, 52]]) circle(g, x + dx, y + dy, 2, ink);
    rect(g, x, y, 64, 4, '#d9c27a'); // the string
  }
  // cell 5: the darchor's vertical banner, five stacked colour panels
  {
    const x = 64, y = 64;
    for (let k = 0; k < 5; k++) rect(g, x + 8, y + k * 12.8, 48, 12.8, FLAG_COLOURS[k]);
  }
  // cell 6: the ladder: two rails and rungs, gaps transparent
  {
    const x = 128, y = 64;
    rect(g, x, y + 4, 64, 6, '#b8bec6'); rect(g, x, y + 54, 64, 6, '#b8bec6');
    for (let k = 0; k < 8; k++) rect(g, x + 3 + k * 8, y + 10, 3, 44, '#b8bec6');
  }
  // cell 7: the footbridge's deck mesh
  {
    const x = 192, y = 64;
    for (let k = 0; k < 16; k++) { rect(g, x + k * 4, y, 1.5, 64, '#9aa0a8'); rect(g, x, y + k * 4, 64, 1.5, '#9aa0a8'); }
  }
}

// ---------------------------------------------------------------- the textures, made on first use

export interface AtlasA { map: THREE.CanvasTexture; emissive: THREE.CanvasTexture; orm: THREE.CanvasTexture }

let cacheA: AtlasA | null = null;
let cacheF: THREE.CanvasTexture | null = null;

function canvas(w: number, h: number) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (!g) throw new Error('everest atlas: no 2D canvas');
  return { c, g };
}

function texture(c: HTMLCanvasElement, srgb: boolean) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  // cells repeat with fract() in the shader, so mip levels would bleed between cells
  t.generateMipmaps = false;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/** Atlas A's three textures (painted the first time it's called). */
export function atlasA(): AtlasA {
  if (cacheA) return cacheA;
  const S = ATLAS_A_SIZE;
  const a = canvas(S, S), e = canvas(S, S), o = canvas(S, S);
  paintAtlasA(a.g, e.g, o.g);
  cacheA = { map: texture(a.c, true), emissive: texture(e.c, true), orm: texture(o.c, false) };
  return cacheA;
}

/** Atlas F's texture (painted the first time it's called). */
export function atlasF(): THREE.CanvasTexture {
  if (cacheF) return cacheF;
  const f = canvas(ATLAS_F_W, ATLAS_F_H);
  paintAtlasF(f.g);
  cacheF = texture(f.c, true);
  return cacheF;
}
