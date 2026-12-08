// The Venice atlases (CITY.md §6.1, LANDMARKS §2.1): painted once per size from cells.ts's patterns
// into DataTextures (no canvas, so they paint in Node tests too).
// - Colour atlas, RGBA sRGB, 2048² (1024² on Low): RGB colour, A = tint mask.
// - Mask atlas, RGBA linear, half the size: R lit windows, G glass / gilding (smooth), B floodlight receptivity.
// Layout: tiles and pics take a 256 px slot (tall tiles 256 x 512) with 8 px wrapped gutters, swatches a
// 64 px slot; sizes scale with the atlas. Both atlases share the layout in normalized coordinates.

import * as THREE from 'three';
import { CELLS, GLASS, MAX_CELLS, TALL_CELLS, hex, pattern, type Cell, type RGB } from './cells';

export interface AtlasRect { x: number; y: number; w: number; h: number } // inner area, 0..1
export interface Atlas {
  size: number;
  colour: THREE.DataTexture;
  mask: THREE.DataTexture;
  /** per cell: inner rect (x, y, w, h in 0..1), MAX_CELLS x vec4 */
  rects: Float32Array;
  /** per cell: tile w, tile h (m; -1 for pics, 0 for swatches), roughness, metalness */
  rm: Float32Array;
  /** ms spent painting */
  ms: number;
}

interface Slot { cell: Cell; x: number; y: number; w: number; h: number; g: number }

/** Where each cell goes in an atlas of `size` px (256 px slots at 2048). */
export function layout(size: number): Slot[] {
  const s = size / 2048;
  const slot = 256 * s, sw = 64 * s, g = 8 * s;
  const cols = Math.floor(size / slot);
  const out: Slot[] = [];
  const used: boolean[][] = [];
  const free = (c: number, r: number) => !(used[r]?.[c]);
  const take = (c: number, r: number) => { (used[r] ??= [])[c] = true; };
  const tall = CELLS.filter((c) => c.kind === 'tile' && TALL_CELLS.has(c.id));
  const big = CELLS.filter((c) => c.kind !== 'swatch' && !TALL_CELLS.has(c.id));
  const small = CELLS.filter((c) => c.kind === 'swatch');
  let col = 0;
  for (const c of tall) { take(col, 0); take(col, 1); out.push({ cell: c, x: col * slot, y: 0, w: slot, h: slot * 2, g }); col++; }
  const next = () => { for (let r = 0; ; r++) for (let c = 0; c < cols; c++) if (free(c, r)) { take(c, r); return [c, r]; } };
  for (const c of big) { const [cx, cy] = next(); out.push({ cell: c, x: cx * slot, y: cy * slot, w: slot, h: slot, g }); }
  const per = Math.floor(slot / sw);
  for (let i = 0; i < small.length; i += per * per) {
    const [cx, cy] = next();
    small.slice(i, i + per * per).forEach((c, k) => out.push({ cell: c, x: cx * slot + (k % per) * sw, y: cy * slot + Math.floor(k / per) * sw, w: sw, h: sw, g }));
  }
  for (const o of out) if (o.y + o.h > size) throw new Error('Venice atlas overflows');
  return out;
}

const lum = (c: RGB) => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];

/** Paint one cell's inner area (iw x ih px) once: colour RGBA and mask RGBA at the same resolution. */
function paintCell(cell: Cell, iw: number, ih: number): { col: Uint8Array; mask: Uint8Array } {
  const base = [...hex(cell.col)] as RGB; // its own array: `c === base` marks plaster
  const glassy = cell.id === 'SW_GLASS' || cell.id === 'SW_GOLD' || cell.id === 'T_MOSAIC';
  const light: RGB = [base[0] + (1 - base[0]) * 0.6, base[1] + (1 - base[1]) * 0.6, base[2] + (1 - base[2]) * 0.6];
  const col = new Uint8Array(iw * ih * 4), mask = new Uint8Array(iw * ih * 4);
  for (let y = 0; y < ih; y++) {
    const v = (y + 0.5) / ih;
    for (let x = 0; x < iw; x++) {
      const u = (x + 0.5) / iw;
      const c = cell.kind === 'swatch' ? base : pattern(cell.id, u, v, base);
      const o = (y * iw + x) * 4;
      // the tint mask: plaster (the base colour itself) takes the tint, painted light so the tint gives
      // the hue; on poles the band takes it instead of the white
      let a = 0;
      let rgb = c;
      if (cell.tint) {
        a = cell.kind === 'swatch' || (cell.id === 'T_PALINA' ? c !== base : c === base) ? 1 : 0;
        if (a && c === base) rgb = light;
      }
      col[o] = Math.round(Math.min(1, rgb[0]) * 255); col[o + 1] = Math.round(Math.min(1, rgb[1]) * 255);
      col[o + 2] = Math.round(Math.min(1, rgb[2]) * 255); col[o + 3] = a * 255;
      const isGlass = c === GLASS;
      const lit = cell.lit && (cell.kind === 'swatch' || isGlass || (c !== base && lum(c) < 0.3));
      // lit windows (the shader picks windows by where they sit in the bay)
      mask[o] = lit ? 255 : 0;
      mask[o + 1] = isGlass || glassy ? 255 : 0;
      mask[o + 2] = cell.flood && !isGlass ? 255 : 0;
      mask[o + 3] = 255;
    }
  }
  return { col, mask };
}

/** Copy a painted inner area (iw x ih, sampled every `step` px) into a slot, gutters wrapped for tiles
 *  and clamped for pics and swatches. */
function blit(buf: Uint8Array, size: number, s: Slot, src: Uint8Array, iw: number, ih: number, step: number) {
  const tile = s.cell.kind === 'tile';
  const sw = s.w - 2 * s.g, sh = s.h - 2 * s.g;
  for (let py = 0; py < s.h; py++) {
    let iy = py - s.g;
    iy = tile ? ((iy % sh) + sh) % sh : Math.min(sh - 1, Math.max(0, iy));
    const sy = Math.min(ih - 1, iy * step);
    for (let px = 0; px < s.w; px++) {
      let ix = px - s.g;
      ix = tile ? ((ix % sw) + sw) % sw : Math.min(sw - 1, Math.max(0, ix));
      const sx = Math.min(iw - 1, ix * step);
      const i = (sy * iw + sx) * 4, o = ((s.y + py) * size + s.x + px) * 4;
      buf[o] = src[i]; buf[o + 1] = src[i + 1]; buf[o + 2] = src[i + 2]; buf[o + 3] = src[i + 3];
    }
  }
}

const cache = new Map<number, Atlas>();

/** The atlases for a colour size (2048 or 1024), painted once and shared. */
export function getAtlas(size: number): Atlas {
  const hit = cache.get(size);
  if (hit) return hit;
  const t0 = performance.now();
  if (CELLS.length > MAX_CELLS) throw new Error(`Venice atlas: ${CELLS.length} cells, at most ${MAX_CELLS}`);
  const slots = layout(size);
  const col = new Uint8Array(size * size * 4);
  const ms = size / 2;
  const mk = new Uint8Array(ms * ms * 4);
  const mslots = layout(ms);
  const rects = new Float32Array(MAX_CELLS * 4), rm = new Float32Array(MAX_CELLS * 4);
  slots.forEach((s, k) => {
    const iw = s.w - 2 * s.g, ih = s.h - 2 * s.g;
    const p = paintCell(s.cell, iw, ih);
    blit(col, size, s, p.col, iw, ih, 1);
    blit(mk, ms, mslots[k], p.mask, iw, ih, 2);
  });
  for (const s of slots) {
    const i = CELLS.indexOf(s.cell);
    rects.set([(s.x + s.g) / size, (s.y + s.g) / size, (s.w - 2 * s.g) / size, (s.h - 2 * s.g) / size], i * 4);
    const c = s.cell;
    rm.set([c.kind === 'tile' ? c.tw! : c.kind === 'pic' ? -1 : 0, c.kind === 'tile' ? c.th! : c.kind === 'pic' ? -1 : 0, c.rough, c.metal], i * 4);
  }
  const tex = (data: Uint8Array, n: number, srgb: boolean) => {
    const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat, THREE.UnsignedByteType);
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.needsUpdate = true;
    return t;
  };
  const atlas: Atlas = { size, colour: tex(col, size, true), mask: tex(mk, ms, false), rects, rm, ms: performance.now() - t0 };
  atlas.colour.name = 'venice-atlas';
  atlas.mask.name = 'venice-mask';
  cache.set(size, atlas);
  return atlas;
}
