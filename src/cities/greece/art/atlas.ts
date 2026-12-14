// The atlas (CITY.md 3.1): a 1024 x 1024 luminance texture of 16 x 16 cells, 64 px each with 4 px
// gutters (56 px drawn, the gutters carry the tile's wrap so filtering stays seamless), each cell's
// mean 0.5, painted at load from code (patterns only: no lettering, no text drawing of any kind). The
// material samples it with textureGrad inside the cell a vertex names, so mips never bleed. Node and
// the tests get a 1 x 1 DataTexture at 0.5, which leaves every vertex colour unchanged.

import * as THREE from 'three';
import { CELL } from './geo';

export const ATLAS = { size: 1024, cells: 16, cell: 64, gutter: 4 } as const;

const IN = ATLAS.cell - 2 * ATLAS.gutter; // 56 drawn pixels

// ---- tileable noise on the tile's period ----
function h2(x: number, y: number, s: number): number {
  let h = (x * 374761393 + y * 668265263 + s * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
/** Periodic value noise: `n` lattice cells across the tile, 0..1. */
function vnoise(u: number, v: number, n: number, s: number): number {
  const x = u * n, y = v * n, ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % n) + n) % n, y0 = ((iy % n) + n) % n, x1 = x0 + 1 === n ? 0 : x0 + 1, y1 = y0 + 1 === n ? 0 : y0 + 1;
  const a = h2(x0, y0, s), b = h2(x1, y0, s), c = h2(x0, y1, s), d = h2(x1, y1, s);
  return (a * (1 - sx) + b * sx) * (1 - sy) + (c * (1 - sx) + d * sx) * sy;
}
const fbm = (u: number, v: number, n: number, s: number) => 0.55 * vnoise(u, v, n, s) + 0.3 * vnoise(u, v, n * 2, s + 1) + 0.15 * vnoise(u, v, n * 4, s + 2);
const sm = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** 1 on a joint line (half width about w, in tile units) at every multiple of 1/n, 0 elsewhere. */
const joint = (t: number, n: number, w: number) => { const f = t * n - Math.floor(t * n); const d = Math.min(f, 1 - f) / n; return 1 - sm(w * 0.5, w, d); };
const fr = (x: number) => x - Math.floor(x);

/** Raw luminance (before the mean is set to 0.5) of cell `c` at tile coordinates u, v in [0, 1). */
function lum(c: number, u: number, v: number): number {
  switch (c) {
    case CELL.MARBLE: // fine vertical honey streaks, faint grain
      return 0.5 + 0.06 * (vnoise(u, v, 12, 11) - 0.5) + 0.05 * Math.sin((u * 5 + 0.5 * vnoise(u, v, 3, 13)) * Math.PI * 2) * vnoise(u, v, 2, 14);
    case CELL.MARBLE_OLD: { // grey-ochre lichen specks, darker towards the foot
      const lichen = vnoise(u, v, 18, 21) > 0.74 ? -0.16 : 0;
      return 0.52 + 0.1 * (fbm(u, v, 4, 22) - 0.5) + lichen;
    }
    case CELL.FLUTE: { // light-dark-light across each facet (0.86-1.0-0.86)
      const x = Math.abs(u - 0.5) * 2;
      return (1.0 - 0.14 * x * x) * (0.97 + 0.06 * (vnoise(u, v, 8, 31) - 0.5));
    }
    case CELL.ASHLAR: { // 1.2 x 0.55 m blocks (2 x 4 in a 2.4 m repeat), each block +-6 %, dark joints
      const row = Math.floor(v * 4), off = row % 2 ? 0.25 : 0, bu = Math.floor(fr(u + off) * 2);
      const tone = 0.06 * (h2(bu, row, 41) * 2 - 1);
      const j = Math.max(joint(v, 4, 0.014), joint(u + off, 2, 0.01));
      return (0.55 + tone + 0.05 * (vnoise(u, v, 10, 42) - 0.5)) * (1 - 0.45 * j);
    }
    case CELL.POROS: { // pitted, coarse
      const p = vnoise(u, v, 20, 51);
      return 0.52 + 0.16 * (fbm(u, v, 6, 52) - 0.5) - 0.22 * sm(0.68, 0.82, p);
    }
    case CELL.TRIGLYPH: { // two vertical grooves
      const g = Math.max(1 - sm(0.03, 0.07, Math.abs(u - 0.333)), 1 - sm(0.03, 0.07, Math.abs(u - 0.667)));
      return 0.56 - 0.32 * g + 0.03 * (vnoise(u, v, 6, 61) - 0.5);
    }
    case CELL.PAVING: { // large slabs (2 x 2 a repeat), grass in a few joints
      const off = Math.floor(u * 2) % 2 ? 0.25 : 0;
      const j = Math.max(joint(u, 2, 0.014), joint(v + off, 2, 0.014));
      const slab = h2(Math.floor(u * 2), Math.floor(fr(v + off) * 2), 71) * 0.08 - 0.04;
      return (0.54 + slab + 0.07 * (fbm(u, v, 5, 72) - 0.5)) * (1 - 0.45 * j);
    }
    case CELL.SEATS: { // three seat rows per cell: a lit tread and a shadowed riser
      const f = fr(v * 3);
      return f < 0.62 ? 0.6 + 0.05 * (vnoise(u, v, 8, 81) - 0.5) : 0.36 + 0.06 * (vnoise(u, v, 8, 82) - 0.5);
    }
    case CELL.NAXIAN: // crystalline sparkle specks
      return 0.48 + 0.05 * (vnoise(u, v, 6, 91) - 0.5) + (h2(Math.floor(u * IN), Math.floor(v * IN), 92) > 0.95 ? 0.28 : 0);
    case CELL.RUBBLE: { // irregular stones: the nearest of jittered points, dark between them
      let d1 = 9, d2 = 9, id = 0;
      const n = 5;
      for (let i = -1; i <= n; i++) for (let k = -1; k <= n; k++) {
        const wi = ((i % n) + n) % n, wk = ((k % n) + n) % n;
        const px = (i + 0.2 + 0.6 * h2(wi, wk, 101)) / n, py = (k + 0.2 + 0.6 * h2(wi, wk, 102)) / n;
        const d = Math.hypot(u - px, (v - py) * 1.35);
        if (d < d1) { d2 = d1; d1 = d; id = wi * 7 + wk; } else if (d < d2) d2 = d;
      }
      const edge = sm(0.0, 0.03, d2 - d1);
      return (0.42 + 0.2 * h2(id, 3, 103) + 0.05 * (vnoise(u, v, 12, 104) - 0.5)) * (0.45 + 0.55 * edge);
    }
    case CELL.WHITEWASH: // soft lime mottling
      return 0.5 + 0.045 * (fbm(u, v, 4, 111) - 0.5);
    case CELL.LANE: { // grey flags with bright (white-outlined) joints
      const off = Math.floor(v * 3) % 2 ? 0.17 : 0;
      const j = Math.max(joint(u + off, 3, 0.02), joint(v, 3, 0.02));
      return 0.42 + 0.06 * (h2(Math.floor(fr(u + off) * 3), Math.floor(v * 3), 121) - 0.5) + 0.04 * (vnoise(u, v, 8, 122) - 0.5) + 0.5 * j;
    }
    case CELL.PLANKS: { // vertical planks with dark grooves
      const j = joint(u, 5, 0.014);
      return (0.52 + 0.06 * (h2(Math.floor(u * 5), 0, 131) - 0.5) + 0.04 * (vnoise(u, v, 6, 132) - 0.5)) * (1 - 0.55 * j);
    }
    case CELL.LOUVRES: { // horizontal slats, each shadowed under the next
      const f = fr(v * 8);
      return 0.58 - 0.28 * sm(0.55, 0.95, f) + 0.03 * (vnoise(u, v, 6, 141) - 0.5);
    }
    case CELL.WINDOW: { // dark glass, a lighter frame and a glazing bar
      const e = Math.min(u, 1 - u, v, 1 - v);
      const frame = e < 0.07 ? 1 : 0, bar = Math.abs(u - 0.5) < 0.025 || Math.abs(v - 0.55) < 0.025 ? 1 : 0;
      return 0.42 + 0.3 * Math.max(frame, bar) + 0.05 * v;
    }
    case CELL.DOME: { // faint radial ribs and a highlight band
      const rib = joint(u, 8, 0.012);
      return 0.5 - 0.07 * rib + 0.08 * Math.exp(-(((v - 0.7) / 0.08) ** 2)) + 0.02 * (vnoise(u, v, 6, 161) - 0.5);
    }
    case CELL.TILES: { // tile rows: each course bright at its lip, dark under the next
      const f = fr(v * 6), lane = joint(u + (Math.floor(v * 6) % 2 ? 0.0833 : 0), 6, 0.012);
      return (0.38 + 0.3 * f + 0.05 * (vnoise(u, v, 8, 171) - 0.5)) * (1 - 0.3 * lane);
    }
    case CELL.STUCCO: { // white cornice and pilaster strips round a plain field
      const strip = v > 0.88 || u < 0.06 || u > 0.94 ? 1 : 0;
      return 0.46 + 0.04 * (vnoise(u, v, 6, 181) - 0.5) + 0.3 * strip;
    }
    case CELL.CLOISONNE: { // stone blocks framed in brick
      const bx = fr(u * 2), by = fr(v * 3);
      const frame = bx < 0.12 || by < 0.18 ? 1 : 0;
      return frame ? 0.3 + 0.05 * (vnoise(u, v, 12, 191) - 0.5) : 0.6 + 0.06 * (h2(Math.floor(u * 2), Math.floor(v * 3), 192) - 0.5);
    }
    case CELL.GRAIN: // timber grain: wavy lines along v
      return 0.5 + 0.06 * Math.sin((u * 14 + 0.8 * vnoise(u, v, 3, 201)) * Math.PI * 2) + 0.05 * (vnoise(u, v, 10, 202) - 0.5);
    case CELL.WEAVE: { // a fine over-under weave
      const a = Math.floor(u * 14), b = Math.floor(v * 14);
      return 0.5 + ((a + b) % 2 ? 0.05 : -0.05) + 0.03 * (vnoise(u, v, 7, 211) - 0.5);
    }
    case CELL.METAL: // brushed, with a soft sheen
      return 0.5 + 0.05 * (vnoise(u, v, 20, 221) - 0.5) + 0.05 * Math.sin(v * Math.PI * 2);
    case CELL.HULL: { // planking lines along the hull
      const j = joint(v, 7, 0.01);
      return (0.52 + 0.04 * (vnoise(u, v, 4, 231) - 0.5)) * (1 - 0.4 * j);
    }
    case CELL.BLOOM: { // blossom specks on a darker leafy ground
      const b = vnoise(u, v, 16, 241);
      return b > 0.62 ? 0.78 : 0.36 + 0.12 * vnoise(u, v, 9, 242);
    }
    case CELL.MEANDER: { // a key-pattern band: a squared spiral repeated twice across the cell
      const x = Math.floor(fr(u * 2) * 8), y = Math.floor(v * 8);
      if (y === 0 || y === 7) return 0.66;
      const KEY = ['11111110', '00000010', '01111010', '01001010', '01000010', '01111110'];
      return KEY[y - 1][x] === '1' ? 0.7 : 0.32;
    }
    case CELL.CHURCH_WINDOW: { // a round-headed light in its reveal
      const x = (u - 0.5) / 0.32, y = (v - 0.42) / 0.36;
      const inside = Math.abs(x) < 1 && y > -1 && (y < 0.6 || Math.hypot(x, (y - 0.6) / 0.62) < 1);
      return inside ? 0.62 + 0.06 * v : 0.42;
    }
    default:
      return 0.5;
  }
}

/** Paints the whole atlas as RGBA bytes (luminance in r, g and b), each named cell with mean 0.5
 *  and the unused cells flat. Returns the bytes and each named cell's mean (for the tests). */
export function paintAtlas(out: Uint8Array = new Uint8Array(ATLAS.size * ATLAS.size * 4)): { data: Uint8Array; means: number[] } {
  const S = ATLAS.size, C = ATLAS.cell, G = ATLAS.gutter;
  const tile = new Float32Array(IN * IN);
  const means: number[] = [];
  new Uint32Array(out.buffer, out.byteOffset, out.length >> 2).fill(0xff808080); // flat 0.5, opaque
  for (const c of Object.values(CELL) as number[]) {
    let sum = 0;
    for (let y = 0; y < IN; y++) for (let x = 0; x < IN; x++) {
      const v = lum(c, (x + 0.5) / IN, (y + 0.5) / IN);
      tile[y * IN + x] = v;
      sum += v;
    }
    const k = 0.5 / Math.max(1e-3, sum / (IN * IN));
    let total = 0;
    const cx = c % ATLAS.cells, cy = Math.floor(c / ATLAS.cells);
    for (let py = 0; py < C; py++) for (let px = 0; px < C; px++) {
      // the gutters carry the tile's wrap
      const tx = (((px - G) % IN) + IN) % IN, ty = (((py - G) % IN) + IN) % IN;
      const b = Math.max(0, Math.min(255, Math.round(tile[ty * IN + tx] * k * 255)));
      const o = ((cy * C + py) * S + cx * C + px) * 4;
      out[o] = out[o + 1] = out[o + 2] = b;
      if (px >= G && px < G + IN && py >= G && py < G + IN) total += b / 255;
    }
    means[c] = total / (IN * IN);
  }
  return { data: out, means };
}

let shared: THREE.Texture | null = null;

/** The one atlas texture, made on first use and shared (1 x 1 at 0.5 without a document). Row 0 of
 *  the data is v = 0, as the material's cell maths expects (a DataTexture is not flipped). */
export function atlasTexture(): THREE.Texture {
  if (shared) return shared;
  let t: THREE.DataTexture;
  if (typeof document === 'undefined') {
    t = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1, THREE.RGBAFormat);
  } else {
    t = new THREE.DataTexture(paintAtlas().data, ATLAS.size, ATLAS.size, THREE.RGBAFormat);
    t.generateMipmaps = true;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.anisotropy = 4;
  }
  t.name = 'greece-atlas';
  t.colorSpace = THREE.NoColorSpace;
  t.needsUpdate = true;
  shared = t;
  return t;
}
