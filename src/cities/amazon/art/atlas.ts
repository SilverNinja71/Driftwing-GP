// The Amazon's three atlases, painted in code on canvases (CITY.md 3.3, LANDMARKS 2.3-2.4):
// - `amz-atlas`, 1024², 8 x 8 cells of 128 px with 4 px gutters: bark, wood, stone, boats, creatures,
//   the glowing cells and the patterns;
// - `amz-leafs`, 512², 4 x 4 alpha cut-outs: leaf clumps, fig leaves, ferns, bromeliads, moss drapes;
// - `amz-emit`, 512², the same grid at half size, black except row 4 (what glows at night).
// They are painted on the first Amazon call (the art module loads for every city), kept at module
// scope, and never write text: there is no lettering anywhere. Detail cells are painted as light
// greys (the vertex colour gives the hue); coloured cells (hull, stripes, flames, streamers) carry
// their own colour and want a white tint. The textures are linear, so a cell's grey multiplies the
// vertex colour directly.

import * as THREE from 'three';

/** The 2D context calls the painters use (a recording context in the tests). */
export type Paint2D = Pick<CanvasRenderingContext2D,
  'save' | 'restore' | 'translate' | 'scale' | 'rotate' | 'beginPath' | 'rect' | 'clip' | 'fillRect' | 'clearRect'
  | 'arc' | 'ellipse' | 'moveTo' | 'lineTo' | 'quadraticCurveTo' | 'closePath' | 'fill' | 'stroke'
  | 'fillStyle' | 'strokeStyle' | 'lineWidth' | 'globalAlpha' | 'lineCap'>;

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4));
/** An sRGB hex colour as the linear bytes the texture holds. */
export function lin(hex: string, a = 1) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(toLin(((n >> 16) & 255) / 255) * 255), g = Math.round(toLin(((n >> 8) & 255) / 255) * 255), b = Math.round(toLin((n & 255) / 255) * 255);
  return a < 1 ? `rgba(${r},${g},${b},${a})` : `rgb(${r},${g},${b})`;
}
/** A grey of value v (0..1), as a multiplier. */
const grey = (v: number, a = 1) => {
  const k = Math.round(Math.max(0, Math.min(1, v)) * 255);
  return a < 1 ? `rgba(${k},${k},${k},${a})` : `rgb(${k},${k},${k})`;
};

const CELL_PX = 128, GUT = 4, INNER = CELL_PX - 2 * GUT;
type Draw = (g: Paint2D, r: () => number) => void;

/** Paint one cell of a grid `per` cells wide: background, then `draw` tiled so the cell wraps (its
 *  content repeats every 120 px, gutters included). */
function cell(g: Paint2D, c: number, per: number, bg: string | null, draw: Draw) {
  const ox = (c % per) * CELL_PX, oy = Math.floor(c / per) * CELL_PX;
  g.save();
  g.translate(ox, oy);
  g.beginPath(); g.rect(0, 0, CELL_PX, CELL_PX); g.clip();
  if (bg) { g.fillStyle = bg; g.fillRect(0, 0, CELL_PX, CELL_PX); } else g.clearRect(0, 0, CELL_PX, CELL_PX);
  for (const dx of [-INNER, 0, INNER]) for (const dy of [-INNER, 0, INNER]) {
    g.save();
    g.translate(GUT + dx, GUT + dy);
    draw(g, rng(c * 7919 + 13));
    g.restore();
  }
  g.restore();
}
/** A single motif centred in a cell, not tiled (leaf cut-outs). */
function motif(g: Paint2D, c: number, per: number, draw: Draw) {
  const ox = (c % per) * CELL_PX, oy = Math.floor(c / per) * CELL_PX;
  g.save();
  g.translate(ox, oy);
  g.beginPath(); g.rect(0, 0, CELL_PX, CELL_PX); g.clip();
  g.clearRect(0, 0, CELL_PX, CELL_PX);
  g.translate(CELL_PX / 2, CELL_PX / 2);
  draw(g, rng(c * 104729 + 7));
  g.restore();
}

const speckle = (n: number, r0: number, r1: number, lo: number, hi: number, a = 1): Draw => (g, r) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = grey(lo + r() * (hi - lo), a);
    g.beginPath(); g.arc(r() * INNER, r() * INNER, r0 + r() * (r1 - r0), 0, Math.PI * 2); g.fill();
  }
};
const vlines = (n: number, lo: number, hi: number, w0: number, w1: number, wob: number): Draw => (g, r) => {
  for (let i = 0; i < n; i++) {
    const x = r() * INNER;
    g.strokeStyle = grey(lo + r() * (hi - lo)); g.lineWidth = w0 + r() * (w1 - w0);
    g.beginPath(); g.moveTo(x, -4);
    for (let y = 12; y <= INNER + 8; y += 12) g.lineTo(x + (r() - 0.5) * wob, y);
    g.stroke();
  }
};
/** Block courses: rows of h px, blocks of w px, staggered, dark joints. */
const blocks = (h: number, w: number, joint: number, lo: number, hi: number): Draw => (g, r) => {
  for (let row = 0; row * h < INNER; row++) {
    const off = (row % 2) * w * 0.5;
    for (let x = -w; x < INNER + w; x += w) {
      g.fillStyle = grey(lo + r() * (hi - lo));
      g.fillRect(x + off + joint / 2, row * h + joint / 2, w * (0.85 + r() * 0.15) - joint, h - joint);
    }
  }
};
const chevrons = (cols: string[], step: number): Draw => (g) => {
  for (let k = 0; k * step < INNER + step; k++) {
    g.fillStyle = lin(cols[k % cols.length]);
    g.beginPath();
    const y = k * step - step;
    g.moveTo(0, y); g.lineTo(INNER / 2, y + step * 0.8); g.lineTo(INNER, y);
    g.lineTo(INNER, y + step); g.lineTo(INNER / 2, y + step * 1.8); g.lineTo(0, y + step);
    g.closePath(); g.fill();
  }
};

/** `amz-atlas`, on a 1024² context. Detail cells for Tier 1; Tier 2's cells are simple for now. */
export function paintAtlas(g: Paint2D) {
  const A = 8;
  // row 0: bark and wood
  cell(g, 0, A, grey(0.9), (c, r) => { vlines(22, 0.55, 0.75, 1, 3, 5)(c, r); speckle(26, 1, 3, 0.95, 1, 0.9)(c, r); });
  cell(g, 1, A, grey(0.86), (c, r) => {
    for (let i = 0; i < 9; i++) {
      const x0 = r() * INNER;
      c.strokeStyle = grey(0.62 + r() * 0.12); c.lineWidth = 4 + r() * 4;
      c.beginPath(); c.moveTo(x0, -4); c.quadraticCurveTo(x0 + 20, INNER / 2, x0, INNER + 4); c.stroke();
      c.strokeStyle = grey(1); c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x0 + 4, -4); c.quadraticCurveTo(x0 + 24, INNER / 2, x0 + 4, INNER + 4); c.stroke();
    }
  });
  cell(g, 2, A, grey(0.82), (c, r) => {
    vlines(18, 0.55, 0.7, 1, 2.5, 4)(c, r);
    c.fillStyle = grey(0.5); c.beginPath(); c.ellipse(40, 70, 7, 10, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = grey(0.95); c.fillRect(0, 96, INNER, 9);
    c.fillStyle = grey(0.7); c.fillRect(0, 100, INNER, 2);
  });
  cell(g, 3, A, grey(0.95), (c) => {
    for (let k = 8; k > 0; k--) { c.strokeStyle = grey(k % 2 ? 0.7 : 0.85); c.lineWidth = 3; c.beginPath(); c.arc(INNER / 2, INNER / 2, k * 7, 0, Math.PI * 2); c.stroke(); }
  });
  const planks = (lo: number, hi: number): Draw => (c, r) => {
    for (let b = 0; b < 3; b++) {
      c.fillStyle = grey(lo + r() * (hi - lo)); c.fillRect(b * 40 + 1, 0, 38, INNER);
      c.strokeStyle = grey(lo - 0.12); c.lineWidth = 1;
      for (let k = 0; k < 4; k++) { const x = b * 40 + 4 + r() * 32; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + (r() - 0.5) * 4, INNER); c.stroke(); }
      c.fillStyle = grey(0.35);
      for (const y of [10, 110]) { c.fillRect(b * 40 + 10, y, 3, 3); c.fillRect(b * 40 + 27, y, 3, 3); }
    }
    c.fillStyle = grey(0.15);
    for (let b = 0; b <= 3; b++) c.fillRect(b * 40 - 1, 0, 2, INNER);
  };
  cell(g, 4, A, grey(0.2), planks(0.8, 0.95));
  cell(g, 5, A, grey(0.2), planks(0.7, 0.82));
  cell(g, 6, A, grey(0.85), (c) => {
    c.lineWidth = 9; c.strokeStyle = grey(0.65);
    for (let k = -8; k < 16; k++) { c.beginPath(); c.moveTo(k * 15, 0); c.lineTo(k * 15 + INNER, INNER); c.stroke(); }
  });
  cell(g, 7, A, grey(0.8), (c, r) => {
    for (let i = 0; i < 70; i++) {
      const x = r() * INNER, y = r() * INNER;
      c.strokeStyle = grey(0.6 + r() * 0.4); c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + (r() - 0.5) * 6, y + 24 + r() * 16); c.stroke();
    }
  });
  // row 1: stone
  cell(g, 8, A, grey(0.35), blocks(30, 60, 4, 0.75, 0.95));
  cell(g, 9, A, grey(0.45), blocks(30, 52, 3, 0.82, 1.0));
  cell(g, 10, A, grey(0.4), (c, r) => {
    for (let i = 0; i < 30; i++) { c.fillStyle = grey(0.65 + r() * 0.3); c.beginPath(); c.ellipse(r() * INNER, r() * INNER, 8 + r() * 10, 6 + r() * 8, r() * 3, 0, Math.PI * 2); c.fill(); }
  });
  cell(g, 11, A, grey(0.85), speckle(140, 1.5, 5, 0.65, 1));
  cell(g, 12, A, grey(0.9), (c) => {
    c.fillStyle = grey(0.55); c.fillRect(0, 0, INNER, 8); c.fillRect(0, INNER - 8, INNER, 8);
    c.strokeStyle = grey(0.55); c.lineWidth = 4;
    for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(15 + k * 30, 40, 10, 0, Math.PI * 2); c.stroke(); }
    c.beginPath(); c.moveTo(0, 90);
    for (let k = 0; k <= 8; k++) c.lineTo(k * 15, k % 2 ? 72 : 100);
    c.stroke();
  });
  cell(g, 13, A, grey(0.88), (c) => {
    c.strokeStyle = grey(0.55); c.lineWidth = 4;
    for (const rr of [14, 30, 46]) { c.beginPath(); c.arc(INNER / 2, INNER / 2, rr, 0, Math.PI * 2); c.stroke(); }
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      c.beginPath(); c.moveTo(INNER / 2 + Math.cos(a) * 48, INNER / 2 + Math.sin(a) * 48); c.lineTo(INNER / 2 + Math.cos(a) * 58, INNER / 2 + Math.sin(a) * 58); c.stroke();
    }
  });
  cell(g, 14, A, grey(0.9), (c, r) => { speckle(40, 2, 8, 0.78, 0.86)(c, r); speckle(16, 2, 5, 0.97, 1)(c, r); });
  cell(g, 15, A, grey(0.4), (c, r) => {
    for (let i = 0; i < 10; i++) {
      const x = r() * INNER, y = r() * INNER, s = 18 + r() * 14;
      c.fillStyle = grey(0.75 + r() * 0.22); c.beginPath();
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2 + r() * 0.4; c.lineTo(x + Math.cos(a) * s, y + Math.sin(a) * s); }
      c.closePath(); c.fill();
    }
  });
  // row 2: boats and houses (hull and stripe coloured; the rest greys, tinted per part)
  cell(g, 16, A, lin('#e8e4da'), (c, r) => {
    for (let i = 0; i < 6; i++) { c.fillStyle = lin('#a0704a', 0.35); const x = r() * INNER; c.fillRect(x, 20 + r() * 30, 2 + r() * 2, 30 + r() * 40); }
  });
  cell(g, 17, A, lin('#e8e4da'), (c) => { c.fillStyle = lin('#2f6fb0'); c.fillRect(0, 40, INNER, 40); });
  cell(g, 18, A, grey(0.95), (c) => { for (let k = 0; k < 6; k++) { c.fillStyle = grey(k % 2 ? 0.95 : 0.6); c.fillRect(k * 20, 0, 20, INNER); } });
  cell(g, 19, A, grey(0.9), (c, r) => { for (let b = 0; b < 4; b++) { c.fillStyle = grey(0.8 + r() * 0.2); c.fillRect(0, b * 30 + 1, INNER, 28); } });
  cell(g, 20, A, grey(0.12), (c) => { c.strokeStyle = grey(0.5); c.lineWidth = 6; c.beginPath(); c.rect(6, 6, INNER - 12, INNER - 12); c.stroke(); });
  cell(g, 21, A, grey(0.8), (c, r) => {
    for (let k = 0; k < 12; k++) { c.fillStyle = grey(k % 2 ? 0.9 : 0.65); c.fillRect(k * 10, 0, 10, INNER); }
    for (let i = 0; i < 8; i++) { c.fillStyle = lin('#8a4a2a', 0.4); c.fillRect(r() * INNER, r() * INNER, 6, 20 + r() * 20); }
  });
  cell(g, 22, A, grey(0.92), speckle(40, 1, 3, 0.82, 0.9));
  cell(g, 23, A, grey(0.92), vlines(14, 0.72, 0.85, 1, 2, 3));
  // row 3: creatures and rock
  cell(g, 24, A, grey(0.55), (c, r) => {
    for (let y = 0; y < INNER; y += 20) for (let x = 0; x < INNER; x += 20) { c.fillStyle = grey(0.85 + r() * 0.15); c.beginPath(); c.ellipse(x + 10, y + 10, 8, 7, 0, 0, Math.PI * 2); c.fill(); }
  });
  cell(g, 25, A, grey(0.9), (c) => { for (let y = 0; y < INNER; y += 15) { c.fillStyle = grey(0.75); c.fillRect(0, y, INNER, 2); } });
  cell(g, 26, A, grey(0.9), (c) => {
    c.strokeStyle = grey(0.7); c.lineWidth = 2;
    for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; c.beginPath(); c.moveTo(INNER / 2, INNER / 2); c.lineTo(INNER / 2 + Math.cos(a) * 70, INNER / 2 + Math.sin(a) * 70); c.stroke(); }
  });
  cell(g, 27, A, grey(0.85), (c) => { c.fillStyle = grey(0.6); for (let x = 0; x < INNER; x += 10) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x + 5, 14); c.lineTo(x + 10, 0); c.fill(); } });
  cell(g, 28, A, grey(0.8), (c, r) => {
    for (let y = 0; y < INNER; y += 10 + Math.floor(r() * 12)) { c.fillStyle = grey(0.6 + r() * 0.35); c.fillRect(0, y, INNER, 6 + r() * 10); }
  });
  cell(g, 29, A, grey(0.5), (c, r) => { for (let i = 0; i < 12; i++) { c.fillStyle = grey(0.85, 0.6); c.fillRect(r() * INNER, r() * INNER, 2, 30 + r() * 40); } });
  cell(g, 30, A, grey(0.8), speckle(60, 2, 6, 0.65, 0.95));
  cell(g, 31, A, grey(0.85), (c) => { for (let k = 0; k < 5; k++) { c.fillStyle = grey(k % 2 ? 0.95 : 0.7); c.beginPath(); c.ellipse(INNER / 2, 30 + k * 18, 50, 10, 0, 0, Math.PI); c.fill(); } });
  // row 4: what glows (in their own colours)
  paintGlowRow(g);
  // row 5: patterns
  cell(g, 40, A, grey(0.85), (c) => {
    c.strokeStyle = grey(0.55); c.lineWidth = 4; c.beginPath();
    for (let t = 0; t < 18; t += 0.2) c.lineTo(INNER / 2 + Math.cos(t) * t * 3, INNER / 2 + Math.sin(t) * t * 3);
    c.stroke();
  });
  cell(g, 41, A, grey(0.85), (c) => { c.strokeStyle = grey(0.55); c.lineWidth = 4; for (const rr of [10, 22, 34, 46]) { c.beginPath(); c.arc(INNER / 2, INNER / 2, rr, 0, Math.PI * 2); c.stroke(); } });
  cell(g, 42, A, lin('#d8302a'), chevrons(['#d8302a', '#f2c230', '#2a5ad0'], 40));
  cell(g, 43, A, lin('#2a6ad8'), chevrons(['#2a6ad8', '#f0c030', '#2e9a6a'], 40));
  cell(g, 44, A, grey(0.9), (c) => { c.fillStyle = grey(0.35); c.fillRect(0, 70, INNER, 50); c.fillStyle = lin('#4f6a2a', 0.6); c.fillRect(0, 62, INNER, 10); });
  cell(g, 45, A, grey(1), () => {});
  for (let c = 46; c < 64; c++) cell(g, c, A, grey(0.9), () => {});
}

/** Row 4 of the atlas (and all `amz-emit` holds): flame, lantern glass, eyeshine, glow fungus, window
 *  glow, jaguar eye stone, net floats, the corner board's chevron. */
function paintGlowRow(g: Paint2D) {
  const A = 8;
  cell(g, 32, A, lin('#ff6a1a'), (c) => {
    for (let k = 0; k < 3; k++) {
      c.fillStyle = lin(['#ff9a3a', '#ffc860', '#fff0b0'][k]);
      c.beginPath(); c.ellipse(INNER / 2, INNER * 0.6, 50 - k * 15, 55 - k * 15, 0, 0, Math.PI * 2); c.fill();
    }
  });
  cell(g, 33, A, lin('#ffcf7a'), (c) => { c.strokeStyle = lin('#6a4a2a'); c.lineWidth = 6; for (let x = 0; x <= INNER; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, INNER); c.stroke(); } });
  cell(g, 34, A, lin('#e05a20'), () => {});
  cell(g, 35, A, lin('#3a9a5a'), (c, r) => { for (let i = 0; i < 20; i++) { c.fillStyle = lin('#9affc0'); c.beginPath(); c.arc(r() * INNER, r() * INNER, 3 + r() * 6, 0, Math.PI * 2); c.fill(); } });
  cell(g, 36, A, lin('#ffcf7a'), (c) => { c.fillStyle = lin('#ffe8b0'); c.fillRect(20, 20, INNER - 40, INNER - 40); });
  cell(g, 37, A, lin('#ff9a40'), (c) => { c.fillStyle = lin('#ffe0a0'); c.beginPath(); c.arc(INNER / 2, INNER / 2, 30, 0, Math.PI * 2); c.fill(); });
  cell(g, 38, A, lin('#f0f0e8'), (c) => { c.fillStyle = lin('#f07a20'); for (let k = 0; k < 6; k += 2) c.fillRect(k * 20, 0, 20, INNER); });
  cell(g, 39, A, lin('#3a2a1e'), (c) => {
    c.fillStyle = lin('#f2efe6');
    c.beginPath(); c.moveTo(10, 30); c.lineTo(INNER / 2, 80); c.lineTo(INNER - 10, 30); c.lineTo(INNER - 10, 55); c.lineTo(INNER / 2, 105); c.lineTo(10, 55); c.closePath(); c.fill();
  });
}

/** `amz-emit`, on a 512² context: black, with row 4's glowing cells (the floats and the corner board
 *  don't glow). */
export function paintEmit(g: Paint2D) {
  g.fillStyle = 'rgb(0,0,0)';
  g.fillRect(0, 0, 512, 512);
  g.save();
  g.scale(0.5, 0.5);
  paintGlowRow(g);
  for (const c of [38, 39]) cell(g, c, 8, 'rgb(0,0,0)', () => {});
  g.restore();
}

/** `amz-leafs`, on a 512² context: alpha cut-outs in light greys (the vertex colour gives the green). */
export function paintLeafs(g: Paint2D) {
  const L = 4;
  const leaf = (c: Paint2D, x: number, y: number, a: number, len: number, w: number, v: number) => {
    c.save(); c.translate(x, y); c.rotate(a);
    c.fillStyle = grey(v); c.beginPath(); c.moveTo(0, 0);
    c.quadraticCurveTo(w, -len * 0.5, 0, -len); c.quadraticCurveTo(-w, -len * 0.5, 0, 0); c.fill();
    c.strokeStyle = grey(v * 0.75); c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len * 0.9); c.stroke();
    c.restore();
  };
  // kapok clump: palmate leaflets in several hands
  motif(g, 0, L, (c, r) => {
    for (let h = 0; h < 7; h++) {
      const x = (r() - 0.5) * 70, y = (r() - 0.5) * 60 + 10;
      for (let k = 0; k < 6; k++) leaf(c, x, y, -1.2 + k * 0.48 + (r() - 0.5) * 0.2, 26 + r() * 10, 6, 0.8 + r() * 0.2);
    }
  });
  // fig leaves: glossy ovals
  motif(g, 1, L, (c, r) => {
    for (let i = 0; i < 16; i++) {
      c.save(); c.translate((r() - 0.5) * 90, (r() - 0.5) * 90); c.rotate(r() * 6.3);
      c.fillStyle = grey(0.75 + r() * 0.25); c.beginPath(); c.ellipse(0, 0, 9, 18, 0, 0, Math.PI * 2); c.fill();
      c.fillStyle = grey(1, 0.5); c.beginPath(); c.ellipse(-3, -4, 3, 7, 0, 0, Math.PI * 2); c.fill();
      c.restore();
    }
  });
  // heart-leaf liana: a stem with heart leaves
  motif(g, 2, L, (c, r) => {
    c.strokeStyle = grey(0.6); c.lineWidth = 3; c.beginPath(); c.moveTo(0, -64); c.lineTo(0, 64); c.stroke();
    for (let y = -54; y < 60; y += 16) {
      const s = y % 32 ? 1 : -1;
      c.save(); c.translate(s * 12, y); c.fillStyle = grey(0.8 + r() * 0.2);
      c.beginPath(); c.arc(-5, 0, 7, 0, Math.PI * 2); c.arc(5, 0, 7, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(-11, 3); c.lineTo(0, 16); c.lineTo(11, 3); c.fill(); c.restore();
    }
  });
  // fern frond
  motif(g, 3, L, (c) => {
    c.strokeStyle = grey(0.7); c.lineWidth = 2; c.beginPath(); c.moveTo(0, 60); c.quadraticCurveTo(10, 0, 0, -60); c.stroke();
    for (let k = 0; k < 14; k++) { const y = 54 - k * 8, l = 30 * Math.sin((k / 14) * Math.PI) + 6; leaf(c, 0, y, -1.4, l, 4, 0.85); leaf(c, 0, y, 1.4, l, 4, 0.85); }
  });
  // bromeliad rosette
  motif(g, 4, L, (c, r) => { for (let k = 0; k < 14; k++) leaf(c, 0, 30, -1.4 + (k / 13) * 2.8, 60 + r() * 20, 9, 0.75 + r() * 0.25); });
  // moss drape: hanging strands
  motif(g, 5, L, (c, r) => {
    for (let i = 0; i < 40; i++) {
      const x = (r() - 0.5) * 110; c.strokeStyle = grey(0.7 + r() * 0.3); c.lineWidth = 1.5 + r() * 2;
      c.beginPath(); c.moveTo(x, -64); c.quadraticCurveTo(x + (r() - 0.5) * 10, 0, x + (r() - 0.5) * 6, -14 + r() * 70); c.stroke();
    }
  });
  // crown fill: opaque clumped-leaf noise
  cell(g, 6, L, grey(0.78), (c, r) => {
    for (let i = 0; i < 90; i++) { c.fillStyle = grey(0.65 + r() * 0.35); c.beginPath(); c.ellipse(r() * INNER, r() * INNER, 5 + r() * 6, 3 + r() * 4, r() * 3, 0, Math.PI * 2); c.fill(); }
  });
  // palm-frond fringe
  motif(g, 7, L, (c, r) => { for (let x = -60; x <= 60; x += 6) leaf(c, x, -50, Math.PI + (r() - 0.5) * 0.3, 70 + r() * 30, 3, 0.8 + r() * 0.2); });
  // heliconia leaves
  motif(g, 8, L, (c, r) => { for (let k = 0; k < 5; k++) leaf(c, (k - 2) * 14, 60, (k - 2) * 0.2, 100 + r() * 20, 14, 0.85); });
  // lily flower: petals round a heart
  motif(g, 9, L, (c) => { for (let k = 0; k < 12; k++) leaf(c, 0, 0, (k / 12) * Math.PI * 2, 54, 12, 0.95); c.fillStyle = grey(0.7); c.beginPath(); c.arc(0, 0, 10, 0, Math.PI * 2); c.fill(); });
  // macaw-colour streamer strip: chevron bands (pattern only, never feathers)
  motif(g, 10, L, (c) => {
    const cols = ['#d8302a', '#f2c230', '#2a5ad0'];
    for (let k = 0; k < 6; k++) { c.fillStyle = lin(cols[k % 3]); c.beginPath(); const y = -64 + k * 22; c.moveTo(-24, y); c.lineTo(0, y + 12); c.lineTo(24, y); c.lineTo(24, y + 22); c.lineTo(0, y + 34); c.lineTo(-24, y + 22); c.closePath(); c.fill(); }
  });
  // kapok floss tuft
  motif(g, 11, L, (c, r) => { for (let i = 0; i < 30; i++) { c.fillStyle = grey(1, 0.6); c.beginPath(); c.arc((r() - 0.5) * 40, (r() - 0.5) * 40, 4 + r() * 8, 0, Math.PI * 2); c.fill(); } });
  for (let c = 12; c < 16; c++) motif(g, c, L, () => {});
}

// The textures: painted on the first call and kept at module scope.

export interface Atlases { atlas: THREE.Texture; leafs: THREE.Texture; emit: THREE.Texture }
let cached: Atlases | null = null;
/** Milliseconds each painter took on first use (0 until then). */
export const PAINT_MS = { atlas: 0, leafs: 0, emit: 0 };

function canvasTexture(size: number, paint: (g: Paint2D) => void, key: keyof typeof PAINT_MS, name: string): THREE.Texture {
  const doc = (globalThis as { document?: Document }).document;
  let tex: THREE.Texture;
  const t0 = performance.now();
  if (doc) {
    const cv = doc.createElement('canvas');
    cv.width = cv.height = size;
    paint(cv.getContext('2d')!);
    tex = new THREE.CanvasTexture(cv);
  } else {
    // no canvas (Node tests): one texel, white for colour, black for the glow
    const v = key === 'emit' ? 0 : 255;
    tex = new THREE.DataTexture(new Uint8Array([v, v, v, 255]), 1, 1);
  }
  PAINT_MS[key] = performance.now() - t0;
  tex.name = name;
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = doc ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  tex.generateMipmaps = !!doc;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** The three atlases, painted on first use. */
export function amzAtlases(): Atlases {
  if (cached) return cached;
  cached = {
    atlas: canvasTexture(1024, paintAtlas, 'atlas', 'amz-atlas'),
    leafs: canvasTexture(512, paintLeafs, 'leafs', 'amz-leafs'),
    emit: canvasTexture(512, paintEmit, 'emit', 'amz-emit'),
  };
  if ((globalThis as { document?: Document }).document) {
    console.info(`[amazon] atlases painted: amz-atlas ${PAINT_MS.atlas.toFixed(0)} ms, amz-leafs ${PAINT_MS.leafs.toFixed(0)} ms, amz-emit ${PAINT_MS.emit.toFixed(0)} ms`);
  }
  return cached;
}
/** Whether the atlases have been painted (importing the art module paints nothing). */
export function atlasesPainted() { return cached !== null; }
