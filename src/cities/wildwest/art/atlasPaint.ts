// The atlas painting (CITY.md §9.1, LANDMARKS 11): all 79 cells drawn in code on two 2D canvases,
// one for colour and one for the alpha (the glow mask on opaque cells, 1 = no glow; coverage on the
// cut-out cells F24-F26), combined into RGBA bytes. Called once, lazily, by atlas.ts's
// atlasTexture(): never at import, and never in Node (no canvas: it returns null, and atlas.ts keeps
// its flat base colours).
//
// Scale: a wall cell is laid on with tile [2, 2] (one copy per 2 m), so a large cell's 240 px content
// is 2 m (120 px/m) and a small cell's 112 px is 2 m too. uv (0, 0) is the content's bottom left, so
// "the foot of the wall" is the bottom of each square.
//
// No lettering anywhere (D35): the water tower's band (F22a-d, a 2 x 2 composition: a top left,
// b top right, c bottom left, d bottom right) carries the town's emblem, a gold spur rowel on a red
// band; the shop signs (F23a-g) are pictograms. R15 is D21's varnish: #4a2e24 streaks at 33 % over
// R12. R6 and R8 are copied from F19 and F20 by atlas.ts, so they are not painted here.
// lastPaintMs() (and globalThis.__wwAtlasMs, for capture scripts) is how long the painting took.
import type { AtlasLayout, CellId } from './atlas';

type Ctx = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
type Canvas = HTMLCanvasElement | OffscreenCanvas;

/** One cell's job: g paints colour, m paints the mask (white = alpha 1); the content square is
 *  (0, 0)-(s, s) after the transform; r is the cell's own random stream. */
interface Cell { g: Ctx; m: Ctx; s: number; r: () => number }

let paintMs = -1;
/** Milliseconds the last painting took (-1 before any). */
export const lastPaintMs = () => paintMs;

function makeCanvas(w: number, h: number): Canvas | null {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    return c;
  }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  return null;
}
const ctxOf = (c: Canvas) => c.getContext('2d', { willReadFrequently: true }) as Ctx | null;

/** mulberry32: a small seeded random stream. */
function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- colour helpers

function rgbOf(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
}
const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
/** hex scaled by k (k > 1 lightens toward white, k < 1 darkens). */
function tone(hex: string, k: number) {
  const [r, g, b] = rgbOf(hex);
  if (k >= 1) { const t = k - 1; return `rgb(${clamp(r + (255 - r) * t)},${clamp(g + (255 - g) * t)},${clamp(b + (255 - b) * t)})`; }
  return `rgb(${clamp(r * k)},${clamp(g * k)},${clamp(b * k)})`;
}
const rgba = (hex: string, a: number) => { const [r, g, b] = rgbOf(hex); return `rgba(${r},${g},${b},${a})`; };

function rect(g: Ctx, col: string, x: number, y: number, w: number, h: number) {
  g.fillStyle = col;
  g.fillRect(x, y, w, h);
}

// ---------------------------------------------------------------- shared textures

let noiseCanvas: Canvas | null = null;
/** A 256² grey noise tile (two octaves), laid over every cell for grain. */
function noiseTile(): Canvas | null {
  if (noiseCanvas) return noiseCanvas;
  const c = makeCanvas(256, 256);
  const g = c && ctxOf(c);
  if (!c || !g) return null;
  const img = g.createImageData(256, 256), d = img.data, r = rng(7);
  const coarse = new Float32Array(33 * 33);
  for (let i = 0; i < coarse.length; i++) coarse[i] = r();
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const cx = x / 8, cy = y / 8, ix = Math.floor(cx), iy = Math.floor(cy), fx = cx - ix, fy = cy - iy;
    const a = coarse[iy * 33 + ix], b = coarse[iy * 33 + ix + 1], c2 = coarse[(iy + 1) * 33 + ix], e = coarse[(iy + 1) * 33 + ix + 1];
    const v = (a * (1 - fx) + b * fx) * (1 - fy) + (c2 * (1 - fx) + e * fx) * fy;
    // light or dark speckle with an alpha: laid on with plain source-over (the fast path)
    const n = v * 0.55 + r() * 0.45 - 0.5;
    const o = (y * 256 + x) * 4;
    d[o] = d[o + 1] = d[o + 2] = n > 0 ? 255 : 0; d[o + 3] = clamp(Math.abs(n) * 2 * 255);
  }
  g.putImageData(img, 0, 0);
  noiseCanvas = c;
  return c;
}

/** Grain over the cell: the noise tile's light and dark specks at strength a. */
function grain(p: Cell, a = 0.18) {
  const n = noiseTile();
  if (!n) return;
  const g = p.g, ox = Math.floor(p.r() * (256 - Math.min(255, p.s))), oy = Math.floor(p.r() * (256 - Math.min(255, p.s)));
  g.save();
  g.globalAlpha = Math.min(1, a * 1.2);
  g.drawImage(n as CanvasImageSource, ox, oy, Math.min(256, p.s), Math.min(256, p.s), 0, 0, p.s, p.s);
  g.restore();
}

/** Small specks of the given colours. */
function speckle(p: Cell, n: number, cols: string[], size = 2, alpha = 0.5) {
  const g = p.g;
  g.save();
  g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[i % cols.length];
    const w = size * (0.5 + p.r());
    g.fillRect(p.r() * p.s, p.r() * p.s, w, w);
  }
  g.restore();
}

/** A soft vertical fade: lighter toward the top by `top`, darker toward the foot by `foot`. */
function fade(p: Cell, top: number, foot: number) {
  const grd = p.g.createLinearGradient(0, 0, 0, p.s);
  grd.addColorStop(0, `rgba(255,248,230,${top})`);
  grd.addColorStop(0.55, 'rgba(255,248,230,0)');
  grd.addColorStop(0.56, 'rgba(40,25,10,0)');
  grd.addColorStop(1, `rgba(40,25,10,${foot})`);
  p.g.fillStyle = grd;
  p.g.fillRect(0, 0, p.s, p.s);
}

// ---------------------------------------------------------------- wall finishes

/** Horizontal clapboard: laps every `lap` px, a shadow line under each and a highlight on it. */
function clapboard(base: string, line: string, lapM = 0.2) {
  return (p: Cell) => {
    const { g, s } = p, lap = (s * lapM) / 2;
    rect(g, base, 0, 0, s, s);
    for (let y = 0; y < s; y += lap) {
      rect(g, tone(base, 0.96 + p.r() * 0.08), 0, y, s, lap);
      rect(g, line, 0, y + lap - 3, s, 3);
      rect(g, tone(base, 1.12), 0, y, s, 1.5);
    }
    // a few board joints
    for (let y = 0; y < s; y += lap) rect(g, line, Math.floor(p.r() * s), y, 2, lap - 3);
    fade(p, 0.12, 0.1);
    grain(p, 0.16);
  };
}

/** Vertical boards of width bw (m), with gaps or battens. */
function boards(base: string, opts: { bw: number; gap?: string; batten?: string; nails?: boolean; flake?: boolean; dirt?: boolean; grainLines?: boolean }) {
  return (p: Cell) => {
    const { g, s } = p, bw = (s * opts.bw) / 2;
    rect(g, base, 0, 0, s, s);
    for (let x = 0; x < s; x += bw) {
      rect(g, tone(base, 0.92 + p.r() * 0.14), x, 0, bw, s);
      if (opts.grainLines) {
        g.save(); g.globalAlpha = 0.25; g.strokeStyle = tone(base, 0.7); g.lineWidth = 1;
        for (let k = 0; k < 3; k++) {
          const gx = x + bw * (0.2 + p.r() * 0.6);
          g.beginPath(); g.moveTo(gx, 0);
          g.bezierCurveTo(gx + (p.r() - 0.5) * 6, s * 0.33, gx + (p.r() - 0.5) * 6, s * 0.66, gx + (p.r() - 0.5) * 4, s);
          g.stroke();
        }
        g.restore();
      }
      if (opts.gap) rect(g, opts.gap, x, 0, 2, s);
      if (opts.batten) { rect(g, opts.batten, x - 3, 0, 7, s); rect(g, tone(opts.batten, 1.25), x - 3, 0, 1.5, s); }
      if (opts.nails) for (let y = s * 0.12; y < s; y += s * 0.45) { rect(g, tone(base, 0.45), x + 3, y, 2, 2); rect(g, tone(base, 0.45), x + bw - 5, y, 2, 2); }
    }
    if (opts.flake) {
      g.save(); g.globalAlpha = 0.55;
      for (let i = 0; i < 70; i++) { const y = s * (0.8 + p.r() * 0.2); rect(g, '#a8907a', p.r() * s, y, 2 + p.r() * 5, 1 + p.r() * 3); }
      g.restore();
    }
    if (opts.dirt) {
      const grd = g.createLinearGradient(0, s * 0.72, 0, s);
      grd.addColorStop(0, 'rgba(150,115,80,0)'); grd.addColorStop(1, 'rgba(150,115,80,0.55)');
      g.fillStyle = grd; g.fillRect(0, s * 0.72, s, s * 0.28);
    }
    fade(p, 0.1, 0.12);
    grain(p, 0.2);
  };
}

function brick(p: Cell) {
  const { g, s } = p, bh = s / 24, bw = bh * 2.6;
  rect(g, '#c9b79a', 0, 0, s, s);
  for (let row = 0, y = 0; y < s; row++, y += bh) {
    for (let x = row % 2 ? -bw / 2 : 0; x < s; x += bw) rect(g, tone('#8e4a35', 0.94 + p.r() * 0.12), x + 1, y + 1, bw - 2, bh - 2);
  }
  grain(p, 0.18);
}

function ashlar(p: Cell) {
  const { g, s } = p, bh = (s * 0.3) / 2, bw = (s * 0.6) / 2;
  rect(g, tone('#a7957c', 0.75), 0, 0, s, s);
  for (let row = 0, y = 0; y < s; row++, y += bh) {
    for (let x = row % 2 ? -bw / 2 : 0; x < s; x += bw) {
      rect(g, tone('#a7957c', 0.92 + p.r() * 0.14), x + 2, y + 2, bw - 4, bh - 4);
      rect(g, tone('#a7957c', 1.12), x + 2, y + 2, bw - 4, 2);
    }
  }
  speckle(p, 160, ['#7d6f5c', '#c2b49c'], 2, 0.35);
  grain(p, 0.2);
}

function adobe(p: Cell) {
  const { g, s } = p;
  rect(g, '#c9a27a', 0, 0, s, s);
  g.save();
  for (let i = 0; i < 26; i++) {
    g.globalAlpha = 0.12 + p.r() * 0.12;
    g.fillStyle = p.r() < 0.5 ? '#b38a62' : '#dbb894';
    g.beginPath(); g.ellipse(p.r() * s, p.r() * s, 8 + p.r() * 26, 5 + p.r() * 14, p.r() * 3, 0, Math.PI * 2); g.fill();
  }
  g.restore();
  // a few bricks showing where the plaster has fallen
  for (let k = 0; k < 3; k++) {
    const bx = p.r() * s * 0.8, by = s * (0.4 + p.r() * 0.5);
    rect(g, '#9a6a48', bx - 4, by - 3, 40, 22);
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) rect(g, tone('#a86e4a', 0.9 + p.r() * 0.2), bx + i * 18 - (j % 2) * 8, by + j * 10, 16, 8);
  }
  fade(p, 0.08, 0.15);
  grain(p, 0.22);
}

function shingles(p: Cell) {
  const { g, s } = p, rh = s / 8;
  rect(g, tone('#5f4a3c', 0.6), 0, 0, s, s);
  for (let row = 0, y = 0; y < s; row++, y += rh) {
    let x = row % 2 ? -rh * 0.4 : 0;
    while (x < s) {
      const w = rh * (0.6 + p.r() * 0.7);
      const lifted = p.r() < 0.06;
      rect(g, tone('#5f4a3c', 0.85 + p.r() * 0.3 + (lifted ? 0.2 : 0)), x + 1, y, w - 2, rh - 1);
      rect(g, tone('#5f4a3c', 0.55), x + 1, y + rh - 3, w - 2, 2);
      if (lifted) rect(g, 'rgba(0,0,0,0.45)', x + 1, y + rh - 1, w - 2, 3);
      x += w;
    }
  }
  grain(p, 0.2);
}

/** Corrugated sheet: ribs every rib px, rust streaks running down from the top. */
function corrugated(base: string, rust: string, streaks: number) {
  return (p: Cell) => {
    const { g, s } = p, rib = s / 14;
    rect(g, base, 0, 0, s, s);
    for (let x = 0; x < s; x += rib) {
      const grd = g.createLinearGradient(x, 0, x + rib, 0);
      grd.addColorStop(0, tone(base, 0.75)); grd.addColorStop(0.5, tone(base, 1.18)); grd.addColorStop(1, tone(base, 0.75));
      g.fillStyle = grd; g.fillRect(x, 0, rib, s);
    }
    g.save();
    for (let i = 0; i < streaks; i++) {
      const x = p.r() * s, w = 2 + p.r() * 7, len = s * (0.2 + p.r() * 0.7), y0 = p.r() < 0.6 ? 0 : p.r() * s * 0.5;
      const grd = g.createLinearGradient(0, y0, 0, y0 + len);
      grd.addColorStop(0, rgba(rust, 0.65)); grd.addColorStop(1, rgba(rust, 0));
      g.fillStyle = grd; g.fillRect(x, y0, w, len);
    }
    // a lap seam
    rect(g, tone(base, 0.6), 0, s * 0.5, s, 2);
    g.restore();
    grain(p, 0.15);
  };
}

function tarpaper(p: Cell) {
  const { g, s } = p;
  rect(g, '#3e3a36', 0, 0, s, s);
  for (let y = s / 3; y < s; y += s / 3) { rect(g, '#2c2926', 0, y, s, 3); rect(g, '#4a4541', 0, y + 3, s, 2); }
  speckle(p, 120, ['#55504a', '#2a2724'], 2, 0.5);
  grain(p, 0.25);
}

// ---------------------------------------------------------------- trim, windows, doors

/** Flat trim with one bevel line. */
function trim(base: string) {
  return (p: Cell) => {
    const { g, s } = p;
    rect(g, base, 0, 0, s, s);
    rect(g, tone(base, 1.18), 0, s * 0.3, s, 3);
    rect(g, tone(base, 0.72), 0, s * 0.3 + 3, s, 2);
    grain(p, 0.12);
  };
}

/** Glass with a faint sky reflection; paints the mask black over it (it glows at night). */
function glass(p: Cell, x: number, y: number, w: number, h: number, maskV = 0) {
  const grd = p.g.createLinearGradient(x, y, x + w * 0.6, y + h);
  grd.addColorStop(0, '#46576a'); grd.addColorStop(0.45, '#26303a'); grd.addColorStop(1, '#1c232b');
  p.g.fillStyle = grd; p.g.fillRect(x, y, w, h);
  p.g.fillStyle = 'rgba(255,255,255,0.08)';
  p.g.beginPath(); p.g.moveTo(x + w * 0.15, y); p.g.lineTo(x + w * 0.45, y); p.g.lineTo(x + w * 0.05, y + h * 0.6); p.g.lineTo(x, y + h * 0.6); p.g.fill();
  rect(p.m, `rgb(${maskV},${maskV},${maskV})`, x, y, w, h);
}

function shopWindow(p: Cell) {
  const { g, m, s } = p, f = s * 0.07;
  rect(g, '#3a2e26', 0, 0, s, s);
  glass(p, f, f, s - 2 * f, s - 2 * f);
  // faint shelves and goods: they block a little light
  g.save(); g.globalAlpha = 0.35;
  for (const yy of [0.45, 0.7]) {
    rect(g, '#5a4636', f, s * yy, s - 2 * f, 4);
    rect(m, 'rgb(90,90,90)', f, s * yy, s - 2 * f, 4);
    for (let i = 0; i < 6; i++) { const w = 6 + p.r() * 8, h = 6 + p.r() * 10, x = f + 4 + p.r() * (s - 2 * f - 16); rect(g, p.r() < 0.5 ? '#8a6a4a' : '#6a7a5a', x, s * yy - h, w, h); rect(m, 'rgb(150,150,150)', x, s * yy - h, w, h); }
  }
  g.restore();
  // mullions
  for (const [x, y, w, h] of [[s / 2 - 3, f, 6, s - 2 * f], [f, s * 0.28, s - 2 * f, 5]] as const) { rect(g, '#3a2e26', x, y, w, h); rect(m, '#fff', x, y, w, h); }
}

function sashWindow(p: Cell) {
  const { g, m, s } = p, f = s * 0.09;
  rect(g, '#e6d8b8', 0, 0, s, s);
  rect(g, tone('#e6d8b8', 0.8), 0, s - f, s, f);
  glass(p, f, f, s - 2 * f, s - 2 * f);
  // lace hint across the top of each sash: it dims the glow (#ff9850 behind lace)
  g.save(); g.globalAlpha = 0.35; g.fillStyle = '#f4efe4';
  for (const y0 of [f, s / 2 + 2]) {
    g.beginPath(); g.moveTo(f, y0);
    for (let x = f; x <= s - f; x += 8) g.lineTo(x, y0 + 12 + 4 * Math.sin(x * 0.6));
    g.lineTo(s - f, y0); g.fill();
    rect(m, 'rgb(110,110,110)', f, y0, s - 2 * f, 10);
  }
  g.restore();
  for (const [x, y, w, h] of [[s / 2 - 2, f, 4, s - 2 * f], [f, s / 2 - 3, s - 2 * f, 6]] as const) { rect(g, '#e6d8b8', x, y, w, h); rect(m, '#fff', x, y, w, h); }
}

function panelDoor(p: Cell) {
  const { g, s } = p;
  rect(g, '#5e4936', 0, 0, s, s);
  for (const [x, y] of [[0.14, 0.08], [0.54, 0.08], [0.14, 0.52], [0.54, 0.52]]) {
    const px = s * x, py = s * y, w = s * 0.32, h = s * 0.38;
    rect(g, tone('#5e4936', 0.78), px, py, w, h);
    rect(g, tone('#5e4936', 1.2), px, py + h - 2, w, 2);
    rect(g, tone('#5e4936', 0.6), px, py, w, 2);
  }
  rect(g, '#c9a24c', s * 0.84, s * 0.5, 5, 5);
  grain(p, 0.2);
}

function batwing(p: Cell) {
  const { g, s } = p;
  rect(g, '#141110', 0, 0, s, s);
  for (const x0 of [0.06, 0.52]) {
    const x = s * x0, w = s * 0.42, y = s * 0.22, h = s * 0.48;
    rect(g, '#e6d8b8', x, y, w, h);
    g.beginPath(); g.fillStyle = '#e6d8b8'; g.ellipse(x + w / 2, y, w / 2, s * 0.06, 0, Math.PI, 0); g.fill();
    for (let yy = y + 8; yy < y + h - 6; yy += 7) rect(g, '#a89a7e', x + 5, yy, w - 10, 3);
  }
  grain(p, 0.15);
}

function barberStripes(p: Cell) {
  const { g, s } = p;
  rect(g, '#f2ede2', 0, 0, s, s);
  g.save();
  g.translate(s / 2, s / 2); g.rotate(-Math.PI / 4);
  const w = s / 6;
  for (let k = -6; k < 6; k++) rect(g, k % 2 ? '#9a2c1f' : '#3d5a80', k * w * 1.5, -s, w * 0.6, 2 * s);
  g.restore();
}

// ---------------------------------------------------------------- the emblem (D35) and pictograms

let emblemCanvas: Canvas | null = null;
/** The water tower's emblem as a 224 px square: oxblood staves, a red band with cream pinstripes
 *  across the middle (1.2 of 2.4 m), and a gold spur rowel 2.4 m across. No letters. */
function emblem(): Canvas | null {
  if (emblemCanvas) return emblemCanvas;
  const S = 224, c = makeCanvas(S, S), g = c && ctxOf(c);
  if (!c || !g) return null;
  // staves (as F37 at mid-height)
  rect(g, '#76291f', 0, 0, S, S);
  for (let x = 0; x < S; x += S / 9) { rect(g, tone('#76291f', 0.96 + ((x * 7) % 5) * 0.02), x, 0, S / 9, S); rect(g, '#4e1a13', x, 0, 2, S); }
  // the band
  rect(g, '#9a2c1f', 0, S * 0.25, S, S * 0.5);
  rect(g, '#e6d8b8', 0, S * 0.25 + 4, S, 4); rect(g, '#e6d8b8', 0, S * 0.75 - 8, S, 4);
  // the rowel: 10 tapered spikes round a hub, with a dark outline so it reads at distance
  const cx = S / 2, cy = S / 2, R = S * 0.47, r0 = S * 0.15;
  const star = () => {
    g.beginPath();
    for (let k = 0; k < 20; k++) {
      const a = (k / 20) * Math.PI * 2 - Math.PI / 2, rr = k % 2 ? r0 * 1.15 : R;
      const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
      if (k) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.closePath();
  };
  star(); g.lineWidth = 7; g.strokeStyle = '#3a1a10'; g.stroke();
  star(); g.fillStyle = '#d4ae54'; g.fill();
  // shading on one side of each spike
  g.save(); g.globalAlpha = 0.3; g.fillStyle = '#8a6a24';
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2 - Math.PI / 2;
    g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
    g.lineTo(cx + Math.cos(a + Math.PI / 10) * r0 * 1.15, cy + Math.sin(a + Math.PI / 10) * r0 * 1.15); g.fill();
  }
  g.restore();
  // hub ring and pin
  g.beginPath(); g.arc(cx, cy, r0 * 0.95, 0, Math.PI * 2); g.fillStyle = '#e8c870'; g.fill(); g.lineWidth = 5; g.strokeStyle = '#3a1a10'; g.stroke();
  g.beginPath(); g.arc(cx, cy, r0 * 0.38, 0, Math.PI * 2); g.fillStyle = '#3a1a10'; g.fill();
  emblemCanvas = c;
  return c;
}
function emblemPart(qx: number, qy: number) {
  return (p: Cell) => {
    const e = emblem();
    if (!e) return;
    p.g.drawImage(e as CanvasImageSource, qx * 112, qy * 112, 112, 112, 0, 0, p.s, p.s);
  };
}

/** A pictogram sign: cream on a dark board with a thin cream border. */
function picto(draw: (g: Ctx, s: number) => void) {
  return (p: Cell) => {
    const { g, s } = p;
    rect(g, '#3a2e26', 0, 0, s, s);
    g.strokeStyle = '#e6d8b8'; g.lineWidth = 3; g.strokeRect(6, 6, s - 12, s - 12);
    g.save();
    g.fillStyle = '#e6d8b8'; g.strokeStyle = '#e6d8b8'; g.lineCap = 'round'; g.lineJoin = 'round';
    draw(g, s);
    g.restore();
    grain(p, 0.15);
  };
}
const PICTOS: Record<string, (g: Ctx, s: number) => void> = {
  horseshoe: (g, s) => {
    g.lineWidth = s * 0.13;
    g.beginPath(); g.arc(s / 2, s * 0.52, s * 0.24, Math.PI * 0.1, Math.PI * 0.9, true); g.stroke();
    g.fillStyle = '#3a2e26';
    for (let k = 0; k < 6; k++) { const a = Math.PI * (0.2 + (k / 5) * 0.6) + Math.PI; g.fillRect(s / 2 + Math.cos(a) * s * 0.24 - 2, s * 0.52 - Math.sin(a) * s * 0.24 - 2, 4, 4); }
  },
  anvil: (g, s) => {
    g.beginPath();
    g.moveTo(s * 0.16, s * 0.36); g.lineTo(s * 0.8, s * 0.36); g.lineTo(s * 0.8, s * 0.46); g.lineTo(s * 0.66, s * 0.5);
    g.lineTo(s * 0.6, s * 0.62); g.lineTo(s * 0.7, s * 0.74); g.lineTo(s * 0.3, s * 0.74); g.lineTo(s * 0.4, s * 0.62);
    g.lineTo(s * 0.36, s * 0.5); g.quadraticCurveTo(s * 0.2, s * 0.48, s * 0.16, s * 0.36); g.fill();
  },
  pickPan: (g, s) => {
    g.lineWidth = s * 0.06;
    g.beginPath(); g.moveTo(s * 0.26, s * 0.78); g.lineTo(s * 0.62, s * 0.26); g.stroke();
    g.beginPath(); g.moveTo(s * 0.4, s * 0.2); g.quadraticCurveTo(s * 0.64, s * 0.2, s * 0.82, s * 0.38); g.stroke();
    g.beginPath(); g.ellipse(s * 0.62, s * 0.68, s * 0.2, s * 0.08, -0.2, 0, Math.PI * 2); g.fill();
  },
  doors: (g, s) => {
    for (const x of [0.22, 0.52]) {
      g.fillRect(s * x, s * 0.34, s * 0.26, s * 0.34);
      g.beginPath(); g.ellipse(s * (x + 0.13), s * 0.34, s * 0.13, s * 0.05, 0, Math.PI, 0); g.fill();
    }
    g.fillStyle = '#3a2e26';
    for (const x of [0.22, 0.52]) for (let y = 0.4; y < 0.66; y += 0.06) g.fillRect(s * (x + 0.04), s * y, s * 0.18, 2);
  },
  bed: (g, s) => {
    g.fillRect(s * 0.18, s * 0.3, s * 0.07, s * 0.44);
    g.fillRect(s * 0.75, s * 0.44, s * 0.07, s * 0.3);
    g.fillRect(s * 0.18, s * 0.5, s * 0.64, s * 0.1);
    g.beginPath(); g.ellipse(s * 0.34, s * 0.46, s * 0.08, s * 0.05, 0, 0, Math.PI * 2); g.fill();
  },
  key: (g, s) => {
    g.lineWidth = s * 0.07;
    g.beginPath(); g.arc(s * 0.3, s * 0.5, s * 0.12, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.moveTo(s * 0.42, s * 0.5); g.lineTo(s * 0.82, s * 0.5); g.stroke();
    g.fillRect(s * 0.66, s * 0.5, s * 0.06, s * 0.14); g.fillRect(s * 0.76, s * 0.5, s * 0.06, s * 0.1);
  },
  barrel: (g, s) => {
    g.beginPath(); g.ellipse(s / 2, s / 2, s * 0.2, s * 0.27, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#3a2e26';
    for (const y of [0.34, 0.5, 0.66]) g.fillRect(s * 0.28, s * y - 2, s * 0.44, 4);
  },
};

// ---------------------------------------------------------------- cut-outs (alpha = coverage)

function cutoutBase(p: Cell, base: string) {
  rect(p.g, base, 0, 0, p.s, p.s);
  rect(p.m, '#000', 0, 0, p.s, p.s);
}
function balusters(p: Cell) {
  const { g, m, s } = p;
  cutoutBase(p, tone('#8c8170', 0.8));
  const solid = (x: number, y: number, w: number, h: number, col: string) => { rect(g, col, x, y, w, h); rect(m, '#fff', x, y, w, h); };
  solid(0, 0, s, s * 0.1, '#8c8170'); solid(0, s * 0.9, s, s * 0.1, tone('#8c8170', 0.8));
  const n = 8, w = s / n;
  for (let k = 0; k < n; k++) {
    const cx = k * w + w / 2;
    for (const [y0, y1, hw] of [[0.1, 0.25, 0.12], [0.25, 0.4, 0.22], [0.4, 0.5, 0.1], [0.5, 0.78, 0.26], [0.78, 0.9, 0.14]]) {
      solid(cx - w * hw, s * y0, 2 * w * hw, s * (y1 - y0), tone('#8c8170', 0.95 + (hw - 0.2)));
    }
  }
}
function pickets(p: Cell) {
  const { g, m, s } = p;
  cutoutBase(p, '#ece6d6');
  const n = 6, w = s / n;
  for (const y of [0.3, 0.72]) { rect(g, tone('#ece6d6', 0.85), 0, s * y, s, s * 0.07); rect(m, '#fff', 0, s * y, s, s * 0.07); }
  for (let k = 0; k < n; k++) {
    const x = k * w + w * 0.2, pw = w * 0.6;
    for (const [c, col] of [[g, '#ece6d6'], [m, '#fff']] as const) {
      c.fillStyle = col;
      c.beginPath(); c.moveTo(x, s); c.lineTo(x, s * 0.12); c.lineTo(x + pw / 2, 0); c.lineTo(x + pw, s * 0.12); c.lineTo(x + pw, s); c.fill();
    }
    rect(g, tone('#ece6d6', 0.8), x + pw - 2, s * 0.12, 2, s * 0.88);
  }
}
function laundry(p: Cell) {
  const { g, m, s } = p;
  cutoutBase(p, '#c8bca4');
  rect(g, '#6e5039', 0, 4, s, 2); rect(m, '#fff', 0, 4, s, 2);
  const cols = ['#e8e0cc', '#8a9db0', '#c8a040', '#b8402c', '#e8e0cc'];
  let x = 4;
  for (let k = 0; x < s - 10; k++) {
    const w = 14 + p.r() * 18, h = s * (0.35 + p.r() * 0.4);
    rect(g, cols[k % cols.length], x, 5, w, h); rect(m, '#fff', x, 5, w, h);
    x += w + 3 + p.r() * 6;
  }
}

// ---------------------------------------------------------------- train, canvas, misc

function paint(base: string, opts: { lining?: string; band?: string; sheen?: number } = {}) {
  return (p: Cell) => {
    const { g, s } = p;
    rect(g, base, 0, 0, s, s);
    const grd = g.createLinearGradient(0, 0, 0, s);
    grd.addColorStop(0, `rgba(255,255,255,${opts.sheen ?? 0.08})`); grd.addColorStop(0.5, 'rgba(255,255,255,0)'); grd.addColorStop(1, 'rgba(0,0,0,0.12)');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
    if (opts.band) rect(g, opts.band, 0, s * 0.42, s, s * 0.16);
    if (opts.lining) { rect(g, opts.lining, 0, s * 0.1, s, 3); rect(g, opts.lining, 0, s * 0.88, s, 3); }
    grain(p, 0.1);
  };
}
function brass(p: Cell) {
  const { g, s } = p;
  const grd = g.createLinearGradient(0, 0, s, 0);
  grd.addColorStop(0, '#8a6a2c'); grd.addColorStop(0.35, '#e8cc7a'); grd.addColorStop(0.6, '#c9a24c'); grd.addColorStop(1, '#7a5a24');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  grain(p, 0.1);
}
function coachWindows(p: Cell) {
  const { g, s } = p;
  rect(g, '#3a2c24', 0, 0, s, s);
  for (let k = 0; k < 3; k++) { const x = s * (0.06 + k * 0.33); rect(g, '#d4ae54', x - 2, s * 0.2 - 2, s * 0.22 + 4, s * 0.6 + 4); rect(g, '#2a3440', x, s * 0.2, s * 0.22, s * 0.6); }
}
function slats(p: Cell) {
  const { g, s } = p;
  rect(g, '#9a2c1f', 0, 0, s, s);
  for (let x = 0; x < s; x += s / 7) rect(g, '#1c1a19', x, 0, s / 12, s);
}
function canvasWeave(p: Cell) {
  const { g, s } = p;
  rect(g, '#e8dfc6', 0, 0, s, s);
  g.save(); g.globalAlpha = 0.18;
  for (let k = 0; k < s; k += 3) { rect(g, '#b8ad92', k, 0, 1, s); rect(g, '#b8ad92', 0, k, s, 1); }
  g.restore();
  const grd = g.createLinearGradient(0, s * 0.6, 0, s);
  grd.addColorStop(0, 'rgba(160,125,85,0)'); grd.addColorStop(1, 'rgba(160,125,85,0.5)');
  g.fillStyle = grd; g.fillRect(0, s * 0.6, s, s * 0.4);
  grain(p, 0.12);
}
function pennants(p: Cell) {
  const { g, s } = p, cols = ['#e6d8b8', '#76291f', '#c8a040', '#7f8c69', '#6f8fa8'];
  cols.forEach((c, k) => rect(g, c, (k * s) / 5, 0, s / 5 + 1, s));
  grain(p, 0.1);
}
function staves(p: Cell) {
  const { g, s } = p, w = s / 9;
  rect(g, '#76291f', 0, 0, s, s);
  for (let x = 0; x < s; x += w) { rect(g, tone('#76291f', 0.94 + p.r() * 0.12), x, 0, w, s); rect(g, '#4e1a13', x, 0, 2, s); }
  // sun-faded toward the top
  const grd = g.createLinearGradient(0, 0, 0, s);
  grd.addColorStop(0, 'rgba(230,200,170,0.32)'); grd.addColorStop(0.7, 'rgba(230,200,170,0)');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  grain(p, 0.2);
}
function planksAcross(base: string, rows: number, nails: boolean) {
  return (p: Cell) => {
    const { g, s } = p, h = s / rows;
    rect(g, base, 0, 0, s, s);
    for (let y = 0; y < s; y += h) {
      rect(g, tone(base, 0.9 + p.r() * 0.18), 0, y, s, h);
      rect(g, tone(base, 0.5), 0, y + h - 2, s, 2);
      rect(g, tone(base, 0.5), p.r() * s, y, 2, h);
      if (nails) for (const x of [0.22, 0.78]) { rect(g, tone(base, 0.4), s * x, y + h * 0.3, 2, 2); rect(g, tone(base, 0.4), s * x, y + h * 0.6, 2, 2); }
    }
    grain(p, 0.2);
  };
}
function dark(p: Cell) {
  rect(p.g, '#2a221c', 0, 0, p.s, p.s);
  grain(p, 0.2);
}
function lampGlass(p: Cell) {
  const { g, m, s } = p;
  const grd = g.createRadialGradient(s / 2, s / 2, 2, s / 2, s / 2, s * 0.7);
  grd.addColorStop(0, '#fff0c8'); grd.addColorStop(1, '#c89a5a');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  rect(m, '#000', 0, 0, s, s);
  // a thin frame that doesn't glow
  for (const [x, y, w, h] of [[0, 0, s, 5], [0, s - 5, s, 5], [0, 0, 5, s], [s - 5, 0, 5, s]]) { rect(g, '#2b2826', x, y, w, h); rect(m, '#fff', x, y, w, h); }
}

// ---------------------------------------------------------------- timber, metal, rock, plants

function timber(base: string, knots: number) {
  return (p: Cell) => {
    const { g, s } = p;
    rect(g, base, 0, 0, s, s);
    g.save();
    for (let k = 0; k < s / 3; k++) {
      g.globalAlpha = 0.12 + p.r() * 0.2;
      g.strokeStyle = p.r() < 0.6 ? tone(base, 0.65) : tone(base, 1.25);
      g.lineWidth = 1 + p.r();
      const x = p.r() * s;
      g.beginPath(); g.moveTo(x, 0);
      g.bezierCurveTo(x + (p.r() - 0.5) * 10, s * 0.3, x + (p.r() - 0.5) * 10, s * 0.7, x + (p.r() - 0.5) * 6, s);
      g.stroke();
    }
    g.restore();
    for (let k = 0; k < knots; k++) {
      const x = p.r() * s, y = p.r() * s;
      g.fillStyle = tone(base, 0.55); g.beginPath(); g.ellipse(x, y, 3 + p.r() * 3, 6 + p.r() * 6, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = tone(base, 0.75); g.lineWidth = 1; g.beginPath(); g.ellipse(x, y, 6, 11, 0, 0, Math.PI * 2); g.stroke();
    }
    // a few checks (cracks)
    for (let k = 0; k < 5; k++) rect(g, tone(base, 0.45), p.r() * s, p.r() * s, 1.5, 10 + p.r() * 30);
    grain(p, 0.22);
  };
}
function ballast(p: Cell) {
  const { g, s } = p;
  rect(g, '#8a7a62', 0, 0, s, s);
  speckle(p, 500, ['#6e604c', '#a8987e', '#5a4e3e', '#9a8a70'], 3, 0.8);
  for (let k = 0; k < 3; k++) { const x = (k + 0.5) * (s / 3) - s * 0.07; rect(g, '#5e4936', x, 0, s * 0.14, s); rect(g, '#4a382a', x, 0, 2, s); }
  grain(p, 0.15);
}
function iron(p: Cell) {
  const { g, s } = p;
  rect(g, '#2b2826', 0, 0, s, s);
  const grd = g.createLinearGradient(0, 0, 0, s);
  grd.addColorStop(0, 'rgba(255,255,255,0.08)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grd; g.fillRect(0, 0, s, s);
  for (let y = s / 8; y < s; y += s / 4) for (let x = s / 8; x < s; x += s / 4) { rect(g, '#4a4440', x, y, 4, 4); rect(g, '#161413', x + 2, y + 3, 3, 2); }
  speckle(p, 60, ['#5a3a28'], 3, 0.4);
  grain(p, 0.2);
}
function strata(base: string) {
  return (p: Cell) => {
    const { g, s } = p;
    rect(g, base, 0, 0, s, s);
    g.save();
    for (let k = 0; k < 7; k++) {
      const y = (k + p.r() * 0.5) * (s / 7);
      g.globalAlpha = 0.25 + p.r() * 0.2;
      g.strokeStyle = p.r() < 0.5 ? tone(base, 0.78) : tone(base, 1.15);
      g.lineWidth = 1 + p.r() * 3;
      g.beginPath(); g.moveTo(0, y);
      for (let x = 0; x <= s; x += s / 8) g.lineTo(x, y + (p.r() - 0.5) * 4);
      g.stroke();
    }
    g.restore();
    speckle(p, 160, [tone(base, 0.7), tone(base, 1.2)], 2, 0.4);
    grain(p, 0.25);
  };
}
/** D21: R12's base with #4a2e24 vertical streaks covering it at 33 %, which comes to about #9c482a. */
function varnish(p: Cell) {
  const { g, s } = p;
  rect(g, '#c4552d', 0, 0, s, s);
  g.save();
  g.globalAlpha = 0.33;
  g.fillStyle = '#4a2e24';
  g.fillRect(0, 0, s, s); // the even part of the stain
  g.restore();
  // streaks: darker and lighter runs on top, keeping the mean
  g.save();
  for (let k = 0; k < 28; k++) {
    const x = p.r() * s, w = 2 + p.r() * 8, y0 = p.r() * s * 0.3, len = s * (0.4 + p.r() * 0.6);
    const dark = k % 2 === 0;
    const grd = g.createLinearGradient(0, y0, 0, y0 + len);
    grd.addColorStop(0, dark ? 'rgba(74,46,36,0.5)' : 'rgba(196,85,45,0.45)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(x, y0, w, len);
  }
  g.restore();
  grain(p, 0.2);
}
function dryStone(p: Cell) {
  const { g, s } = p;
  rect(g, '#5a4e40', 0, 0, s, s);
  let y = 0;
  while (y < s) {
    const h = 10 + p.r() * 14;
    let x = -p.r() * 10;
    while (x < s) { const w = 14 + p.r() * 22; rect(g, tone('#a7957c', 0.85 + p.r() * 0.3), x + 1.5, y + 1.5, w - 3, h - 3); rect(g, tone('#a7957c', 1.15), x + 1.5, y + 1.5, w - 3, 2); x += w; }
    y += h;
  }
  grain(p, 0.2);
}
function ribs(p: Cell) {
  const { g, s } = p, w = s / 10;
  for (let k = 0; k < 10; k++) {
    const grd = g.createLinearGradient(k * w, 0, (k + 1) * w, 0);
    grd.addColorStop(0, '#465a33'); grd.addColorStop(0.5, '#6a8250'); grd.addColorStop(1, '#465a33');
    g.fillStyle = grd; g.fillRect(k * w, 0, w, s);
    for (let y = 4; y < s; y += 9) rect(g, '#d8d0a8', k * w + w / 2 - 1, y, 2, 2);
  }
  grain(p, 0.12);
}
function crown(p: Cell) {
  rect(p.g, '#7d9a5c', 0, 0, p.s, p.s);
  speckle(p, 120, ['#e8e0b0', '#5d7344'], 2, 0.6);
  grain(p, 0.15);
}
function hay(p: Cell) {
  const { g, s } = p;
  rect(g, '#c4a452', 0, 0, s, s);
  g.save();
  for (let k = 0; k < 220; k++) {
    g.strokeStyle = p.r() < 0.5 ? '#e6cc78' : '#a88a3e';
    g.globalAlpha = 0.6; g.lineWidth = 1.2;
    const x = p.r() * s, y = p.r() * s, a = (p.r() - 0.5) * 1.2, l = 6 + p.r() * 12;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke();
  }
  g.restore();
}
function rope(p: Cell) {
  const { g, s } = p;
  rect(g, '#b49a72', 0, 0, s, s);
  for (let k = -s; k < s * 2; k += 10) {
    g.strokeStyle = '#8a7250'; g.lineWidth = 3;
    g.beginPath(); g.moveTo(k, 0); g.lineTo(k - s * 0.5, s); g.stroke();
  }
  grain(p, 0.15);
}
function soot(p: Cell) {
  const { g, s } = p;
  rect(g, '#3a2f28', 0, 0, s, s);
  g.save();
  for (let k = 0; k < 24; k++) { g.globalAlpha = 0.25; g.fillStyle = p.r() < 0.6 ? '#1e1814' : '#54463a'; g.beginPath(); g.ellipse(p.r() * s, p.r() * s, 6 + p.r() * 18, 4 + p.r() * 10, p.r() * 3, 0, Math.PI * 2); g.fill(); }
  g.restore();
  grain(p, 0.25);
}
function coat(base: string) {
  return (p: Cell) => {
    const { g, s } = p;
    rect(g, base, 0, 0, s, s);
    const grd = g.createLinearGradient(0, 0, 0, s);
    grd.addColorStop(0, 'rgba(255,255,255,0.1)'); grd.addColorStop(1, 'rgba(0,0,0,0.25)');
    g.fillStyle = grd; g.fillRect(0, 0, s, s);
    grain(p, 0.12);
  };
}
function hide(p: Cell) {
  const { g, s } = p;
  rect(g, '#d9cbb2', 0, 0, s, s);
  g.save(); g.globalAlpha = 0.18; g.fillStyle = '#8a6a50';
  for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(p.r() * s, p.r() * s, 10 + p.r() * 20, 8 + p.r() * 14, p.r() * 3, 0, Math.PI * 2); g.fill(); }
  g.restore();
  grain(p, 0.12);
}

// ---------------------------------------------------------------- the table

const PAINT: Partial<Record<CellId, (p: Cell) => void>> = {
  F1: clapboard('#e6d8b8', '#b9a98a'),
  F2: clapboard('#ece6d6', '#c8c0ae'),
  F3: boards('#76291f', { bw: 0.3, batten: '#5a1f18', flake: true }),
  F4: boards('#8d3a28', { bw: 0.25, gap: '#5a2216', grainLines: true }),
  F5: clapboard('#7f8c69', '#5f6a4c'),
  F6: clapboard('#c59a45', '#94702e'),
  F7: boards('#ece6d6', { bw: 0.22, gap: '#c8c0ae', dirt: true }),
  F8: barberStripes,
  F9: brick,
  F10: ashlar,
  F11: adobe,
  F12: boards('#8c8170', { bw: 0.24, gap: '#5c5346', nails: true, grainLines: true }),
  F13a: trim('#e6d8b8'),
  F13b: trim('#27443a'),
  F13c: trim('#9a2c1f'),
  F13d: trim('#5e4936'),
  F14: shopWindow,
  F15: sashWindow,
  F16: panelDoor,
  F17: batwing,
  F18: shingles,
  F19: corrugated('#a2a6a4', '#8a5236', 10),
  F20: corrugated('#8a5236', '#5a2e1c', 14),
  F21: tarpaper,
  F22a: emblemPart(0, 0),
  F22b: emblemPart(1, 0),
  F22c: emblemPart(0, 1),
  F22d: emblemPart(1, 1),
  F23a: picto(PICTOS.horseshoe),
  F23b: picto(PICTOS.anvil),
  F23c: picto(PICTOS.pickPan),
  F23d: picto(PICTOS.doors),
  F23e: picto(PICTOS.bed),
  F23f: picto(PICTOS.key),
  F23g: picto(PICTOS.barrel),
  F24: balusters,
  F25: pickets,
  F26: laundry,
  F27: paint('#27443a', { lining: '#d4ae54', sheen: 0.12 }),
  F28: paint('#76291f'),
  F29: paint('#c8a040', { band: '#9a2c1f' }),
  F30: brass,
  F31: paint('#1c1a19', { sheen: 0.14 }),
  F32: paint('#9a2c1f'),
  F33: coachWindows,
  F34: slats,
  F35: canvasWeave,
  F36: pennants,
  F37: staves,
  F38: planksAcross('#8c8170', 8, true),
  F39: dark,
  F40: lampGlass,
  R1: timber('#6e5039', 3),
  R2: timber('#7d6b58', 2),
  R3: planksAcross('#9a7650', 10, false),
  R4: ballast,
  R5: iron,
  R9: strata('#7d3b2a'),
  R10: strata('#a8482c'),
  R11: strata('#e9c89a'),
  R12: strata('#c4552d'),
  R13: strata('#de8c63'),
  R14: strata('#ecd9b0'),
  R15: varnish,
  R16: dryStone,
  R17: ribs,
  R18: crown,
  R19: strata('#d8c37a'),
  R20: hay,
  R21: rope,
  R22: boards('#4a3a2c', { bw: 0.3, gap: '#241b14', grainLines: true }),
  R23: soot,
  R24: coat('#6b3e24'),
  R25: coat('#b08a5a'),
  R26: coat('#2a2420'),
  R27: coat('#8a8580'),
  R28: hide,
};
/** The only cells whose alpha isn't 1: glass (the glow mask) and the cut-outs (coverage). */
const MASKED = new Set<CellId>(['F14', 'F15', 'F24', 'F25', 'F26', 'F40']);
/** Cells atlas.ts copies from others (R6 from F19, R8 from F20): not painted here. */
const COPIED = new Set<CellId>(['R6', 'R8']);
/** Every cell has a painter or is a copy (selftest/town.ts checks the table against atlas.ts). */
export const PAINTED_CELLS = Object.keys(PAINT) as CellId[];
export const COPIED_CELLS = [...COPIED];

export function paintAtlas(layout: AtlasLayout): Uint8Array | null {
  const t0 = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const W = layout.width, H = layout.height;
  // colour on one big canvas; the mask only where a cell has one, on a small canvas cell by cell
  const cc = makeCanvas(W, H), mc = makeCanvas(256, 256);
  const g = cc && ctxOf(cc), m = mc && ctxOf(mc);
  if (!g || !m) return null;
  rect(g, '#000', 0, 0, W, H);
  const masks: { x: number; y: number; s: number; a: Uint8ClampedArray }[] = [];
  let seed = 1;
  for (const c of layout.cells) {
    seed++;
    const draw = PAINT[c.id];
    if (!draw) continue;
    const px = layout.pixels(c.id), s = px.content, x = px.x + px.gutter, y = px.y + px.gutter;
    const masked = MASKED.has(c.id);
    // start from the flat base colour, so a painter that leaves a gap never shows black
    rect(g, c.base, x, y, s, s);
    if (masked) rect(m, '#fff', 0, 0, s, s);
    g.save(); g.beginPath(); g.rect(x, y, s, s); g.clip(); g.translate(x, y);
    m.save(); m.beginPath(); m.rect(0, 0, s, s); m.clip();
    try {
      draw({ g, m, s, r: rng(seed * 9973) });
    } finally {
      g.restore(); m.restore();
    }
    if (masked) masks.push({ x, y, s, a: m.getImageData(0, 0, s, s).data });
  }
  const out = new Uint8Array(g.getImageData(0, 0, W, H).data.buffer);
  for (let i = 3; i < out.length; i += 4) out[i] = 255;
  for (const { x, y, s, a } of masks) {
    for (let j = 0; j < s; j++) {
      let o = ((y + j) * W + x) * 4 + 3, k = j * s * 4;
      for (let i = 0; i < s; i++, o += 4, k += 4) out[o] = a[k];
    }
  }
  paintMs = (typeof performance !== 'undefined' ? performance.now() : Date.now()) - t0;
  (globalThis as { __wwAtlasMs?: number }).__wwAtlasMs = paintMs;
  return out;
}
