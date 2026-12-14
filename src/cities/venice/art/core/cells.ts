// Venice atlas cells (CITY.md §6.1, LANDMARKS §2.3): ported from the design's lm/cells.ts with every id,
// colour and tile size, plus T_RUSTIC. Pure: no three.js.
// kind: tile = repeats (tw x th metres per repeat, 256 px cell with 8 px wrapped gutters);
//       pic = a picture mapped once (its parts carry uv 0..1: `fitUv` in kit.ts); swatch = flat colour.
// tint = the colour atlas's alpha is 1 (the vertex/instance tint applies); lit = windows glow at night
// (mask R); flood = floodlit at night (mask B). rough / metal go in the uRM table.
export interface Cell {
  id: string; kind: 'tile' | 'pic' | 'swatch'; col: string; rough: number; metal: number;
  tw?: number; th?: number; tint?: boolean; flood?: boolean; lit?: boolean; note: string;
}
export const CELLS: Cell[] = [
  // ---- tiles: walls ----
  { id: 'T_BRICK', kind: 'tile', col: '#a65a40', rough: 0.9, metal: 0, tw: 2, th: 2, note: 'Venetian brick, running bond, salmon to oxblood bricks, pale lime mortar' },
  { id: 'T_ARCHETTI', kind: 'tile', col: '#a65a40', rough: 0.9, metal: 0, tw: 2.4, th: 2, note: 'brick frieze of small blind round arches (campanile tops, church eaves)' },
  { id: 'T_ISTRIAN', kind: 'tile', col: '#ece6d8', rough: 0.7, metal: 0, tw: 2, th: 2, flood: true, note: 'white Istrian ashlar, faint grey weathering streaks' },
  { id: 'T_DIAMOND', kind: 'tile', col: '#e7c2b2', rough: 0.75, metal: 0, tw: 3.2, th: 3.2, flood: true, note: 'Palazzo del Doge wall: lozenges of rose and white marble, 1.6 m diamonds' },
  { id: 'T_DOGE_WIN', kind: 'pic', col: '#e7c2b2', rough: 0.6, metal: 0, flood: true, lit: true, note: 'tall Gothic window on the diamond wall: Istrian frame, trefoil head, dark glass' },
  { id: 'T_LOGGIA', kind: 'tile', col: '#e9e2d4', rough: 0.7, metal: 0, tw: 2.18, th: 2.8, flood: true, note: 'tracery band over the upper loggia: pointed arch heads and a quatrefoil roundel per bay, open dark behind' },
  { id: 'T_GOTHIC', kind: 'tile', col: '#d9a47a', rough: 0.85, metal: 0, tw: 4, th: 3.8, tint: true, lit: true, note: 'palazzo bay: a pair of ogee windows in Istrian frames, a small balcony, plaster' },
  { id: 'T_GOTHIC_POLI', kind: 'tile', col: '#d9a47a', rough: 0.8, metal: 0, tw: 4, th: 3.8, tint: true, lit: true, note: 'piano nobile: three ogee lights with quatrefoils over them, balustraded balcony' },
  { id: 'T_RENAIS', kind: 'tile', col: '#e3cfae', rough: 0.85, metal: 0, tw: 4, th: 3.8, tint: true, lit: true, note: 'Renaissance bay: round-arched window, pediment, rusticated corner' },
  { id: 'T_HOUSE', kind: 'tile', col: '#d98f6a', rough: 0.9, metal: 0, tw: 4, th: 3.2, tint: true, lit: true, note: 'house bay: two windows with green shutters, white sills' },
  { id: 'T_HOUSE2', kind: 'tile', col: '#e0b77e', rough: 0.9, metal: 0, tw: 3, th: 3.2, tint: true, lit: true, note: 'house bay: one window, shutters half open, flower box' },
  { id: 'T_WATERDOOR', kind: 'tile', col: '#cfc6b4', rough: 0.85, metal: 0, tw: 4, th: 4.5, tint: true, note: 'canal storey: Istrian base, round-arched water door, steps, green tide line' },
  { id: 'T_SHOPS', kind: 'tile', col: '#cfc6b4', rough: 0.85, metal: 0, tw: 4, th: 4.5, tint: true, lit: true, note: 'campo storey: shop arch with timber shutters and a warm interior' },
  { id: 'T_PROC_UP', kind: 'tile', col: '#ebe4d6', rough: 0.75, metal: 0, tw: 2.8, th: 13, flood: true, lit: true, note: 'Procuratie upper storeys: per ground arch, two arched windows a storey between half-columns, cornices (256 x 512 cell)' },
  { id: 'T_LIB', kind: 'tile', col: '#ece6d8', rough: 0.72, metal: 0, tw: 3.7, th: 9, flood: true, lit: true, note: 'Libreria upper storey: arched windows between paired columns, garland frieze (no figures)' },
  { id: 'T_MARBLE', kind: 'tile', col: '#d8cfc0', rough: 0.45, metal: 0, tw: 3, th: 3, flood: true, note: 'basilica cladding: veined marble slabs, red and green porphyry discs' },
  { id: 'T_MOSAIC', kind: 'pic', col: '#d4a63a', rough: 0.35, metal: 0.55, flood: true, note: 'gold mosaic lunette: gold tesserae, a blue and red interlace border, abstract vine scroll (no figures, no text)' },
  { id: 'T_MOSAIC2', kind: 'pic', col: '#2a4a8a', rough: 0.4, metal: 0.3, flood: true, note: 'blue lunette with gold stars and a gold ray burst' },
  { id: 'T_CLOCK', kind: 'pic', col: '#1f3a7a', rough: 0.35, metal: 0.2, lit: true, note: 'clock face: blue enamel, gold stars, a ring of 24 gold marks (no numerals), gold sun hand' },
  { id: 'T_ROSE', kind: 'pic', col: '#e8e1d2', rough: 0.6, metal: 0, flood: true, lit: true, note: 'oculus with eight-petal tracery over dark glass' },
  { id: 'T_ROOF', kind: 'tile', col: '#b5644a', rough: 0.85, metal: 0, tw: 3, th: 3, note: 'coppi: rows of curved terracotta tiles, lichen specks' },
  { id: 'T_LEAD', kind: 'tile', col: '#8d949a', rough: 0.55, metal: 0.45, tw: 1.6, th: 3, note: 'lead sheets with standing seams (domes)' },
  { id: 'T_COPPER', kind: 'tile', col: '#5e9c86', rough: 0.5, metal: 0.3, tw: 1.6, th: 3, note: 'verdigris copper with seams (spires)' },
  { id: 'T_BALU', kind: 'tile', col: '#e8e1d2', rough: 0.7, metal: 0, tw: 1.2, th: 0.9, flood: true, note: 'balusters painted over shadow' },
  { id: 'T_TIMBER', kind: 'tile', col: '#6f5034', rough: 0.85, metal: 0, tw: 2, th: 2, note: 'weathered timber planks' },
  { id: 'T_QUAY', kind: 'tile', col: '#8d6a52', rough: 0.9, metal: 0, tw: 4, th: 2.4, note: 'quay wall: Istrian coping band, brick, green-brown tide line at the water' },
  { id: 'T_WAREHOUSE', kind: 'tile', col: '#a9624a', rough: 0.9, metal: 0, tw: 6, th: 9, note: 'salt warehouse bay: brick, tall round-arched timber doors' },
  { id: 'T_MILL', kind: 'tile', col: '#9c4a36', rough: 0.9, metal: 0, tw: 4, th: 4, lit: true, note: 'brick mill bay: lancet windows in white frames, brick string course' },
  { id: 'T_FAR', kind: 'tile', col: '#d6a982', rough: 0.9, metal: 0, tw: 8, th: 8, tint: true, lit: true, note: 'far facades: a small window grid on plaster (LOD1 fabric and skyline)' },
  { id: 'T_SHOPARC', kind: 'tile', col: '#ece6d8', rough: 0.75, metal: 0, tw: 3.4, th: 4.2, lit: true, note: 'bridge shop front: round arch, timber shutters half up, a warm lit interior' },
  { id: 'T_STATION', kind: 'tile', col: '#cfc8ba', rough: 0.6, metal: 0.1, tw: 4, th: 7, lit: true, note: 'generic station hall: stone piers and tall glazing' },
  { id: 'T_PALLADIO', kind: 'pic', col: '#efe9dd', rough: 0.7, metal: 0, flood: true, note: 'temple front for far LODs: four columns and a pediment' },
  { id: 'T_PALINA', kind: 'tile', col: '#f2eee6', rough: 0.6, metal: 0, tw: 0.4, th: 1.2, tint: true, note: 'mooring pole: white with a spiral band (the band takes the tint)' },
  { id: 'T_AWNING', kind: 'tile', col: '#c8473a', rough: 0.85, metal: 0, tw: 1.2, th: 1, tint: true, note: 'awning: cream and coloured stripes (the stripes take the tint)' },
  { id: 'T_BELFRY', kind: 'tile', col: '#ece6d8', rough: 0.7, metal: 0, tw: 2.9, th: 9.1, flood: true, note: 'belfry bay for LOD1: a tall round arch, dark inside, balustrade at the foot (256 x 512 cell)' },
  { id: 'T_ARCADE', kind: 'tile', col: '#ece6d8', rough: 0.7, metal: 0, tw: 4.36, th: 7.8, flood: true, note: 'Palazzo del Doge lower arcade for LOD1: a pointed arch on a stout column, dark portico behind' },
  { id: 'T_ARCADE_R', kind: 'tile', col: '#ebe4d6', rough: 0.75, metal: 0, tw: 2.8, th: 7, flood: true, lit: true, note: 'Procuratie ground arcade for LOD1: round arch, cafe glow at night' },
  { id: 'T_DRUM', kind: 'tile', col: '#d8cfc0', rough: 0.6, metal: 0, tw: 2.4, th: 3.4, flood: true, note: 'basilica dome drum: small round-headed window, marble' },
  { id: 'T_DRUMB', kind: 'tile', col: '#ece6d8', rough: 0.7, metal: 0, tw: 3.4, th: 10, flood: true, lit: true, note: 'baroque and Palladian drums: tall round-arched window between paired pilasters (256 x 512 cell)' },
  { id: 'T_RUSTIC', kind: 'tile', col: '#e6dfd0', rough: 0.75, metal: 0, tw: 4, th: 3.8, flood: true, lit: true, note: 'rusticated Istrian: deep-jointed blocks, a barred square window per bay (the Prigioni, the Mint)' },
  // ---- swatches ----
  { id: 'SW_ISTRIAN', kind: 'swatch', col: '#ece6d8', rough: 0.7, metal: 0, flood: true, note: 'Istrian stone' },
  { id: 'SW_PLASTER', kind: 'swatch', col: '#efe7da', rough: 0.9, metal: 0, tint: true, note: 'plaster (tinted)' },
  { id: 'PL_TERRA', kind: 'swatch', col: '#c27552', rough: 0.9, metal: 0, tint: true, note: 'terracotta plaster (chimneys)' },
  { id: 'SW_BRICK', kind: 'swatch', col: '#a65a40', rough: 0.9, metal: 0, note: 'brick' },
  { id: 'SW_ROOF', kind: 'swatch', col: '#b5644a', rough: 0.85, metal: 0, note: 'roof tile' },
  { id: 'SW_LEAD', kind: 'swatch', col: '#8d949a', rough: 0.55, metal: 0.45, note: 'lead' },
  { id: 'SW_COPPER', kind: 'swatch', col: '#5e9c86', rough: 0.5, metal: 0.3, note: 'verdigris' },
  { id: 'SW_GOLD', kind: 'swatch', col: '#e0b84e', rough: 0.25, metal: 1, flood: true, note: 'gilding (floodable: the globe and the vanes glow at night)' },
  { id: 'SW_BRONZE', kind: 'swatch', col: '#7a6040', rough: 0.4, metal: 0.85, note: 'bronze' },
  { id: 'SW_LACQUER', kind: 'swatch', col: '#141518', rough: 0.22, metal: 0, note: 'gondola black lacquer' },
  { id: 'SW_GLASS', kind: 'swatch', col: '#2c3742', rough: 0.12, metal: 0, lit: true, note: 'dark glass' },
  { id: 'SW_SHUTTER', kind: 'swatch', col: '#3f6b4a', rough: 0.8, metal: 0, note: 'shutter green' },
  { id: 'SW_IRON', kind: 'swatch', col: '#25272a', rough: 0.55, metal: 0.6, note: 'cast iron' },
  { id: 'SW_TIMBER', kind: 'swatch', col: '#6b4a2e', rough: 0.85, metal: 0, note: 'timber' },
  { id: 'SW_VELVET', kind: 'swatch', col: '#7a1c22', rough: 0.95, metal: 0, note: 'red velvet' },
  { id: 'SW_NAVY', kind: 'swatch', col: '#1f3550', rough: 0.6, metal: 0, note: 'navy paint' },
  { id: 'SW_CANVAS', kind: 'swatch', col: '#e9e1cc', rough: 0.9, metal: 0, note: 'canvas' },
  { id: 'SW_REDMARBLE', kind: 'swatch', col: '#b5574c', rough: 0.4, metal: 0, flood: true, note: 'Verona red marble' },
  { id: 'SW_GRANITE', kind: 'swatch', col: '#8e8a86', rough: 0.5, metal: 0, note: 'grey granite' },
  { id: 'SW_PINK', kind: 'swatch', col: '#e6bba9', rough: 0.6, metal: 0, flood: true, note: 'rose marble' },
  { id: 'SW_BLUE', kind: 'swatch', col: '#20407e', rough: 0.4, metal: 0, note: 'enamel blue' },
  { id: 'SW_VRED', kind: 'swatch', col: '#8e1b1b', rough: 0.6, metal: 0, note: 'Venetian red' },
  { id: 'SW_WHITE', kind: 'swatch', col: '#f3f2ee', rough: 0.4, metal: 0, note: 'white paint' },
  { id: 'SW_GREENBAND', kind: 'swatch', col: '#2e6b4f', rough: 0.5, metal: 0, note: 'boat band green' },
  { id: 'SW_DARK', kind: 'swatch', col: '#1b1a1c', rough: 0.9, metal: 0, note: 'deep shadow (openings, interiors)' },
  { id: 'SW_WARM', kind: 'swatch', col: '#5c3420', rough: 0.9, metal: 0, lit: true, note: 'lit interior (glows at night)' },
  { id: 'SW_LAMP', kind: 'swatch', col: '#fff0c8', rough: 0.3, metal: 0, lit: true, note: 'lamp glass (always glows a little)' },
  { id: 'SW_LEAF', kind: 'swatch', col: '#4f6b34', rough: 0.9, metal: 0, tint: true, note: 'foliage (tinted)' },
];
export const CELL: Record<string, Cell> = Object.fromEntries(CELLS.map((c) => [c.id, c]));
/** A cell's index in CELLS: the `aCell` attribute's value and the slot in uCell / uRM. */
export const CELL_INDEX: Record<string, number> = Object.fromEntries(CELLS.map((c, i) => [c.id, i]));
/** Size of the shader's uniform tables (uCell[72], uRM[72]). */
export const MAX_CELLS = 72;
/** Tall tile cells are painted 256 x 512. */
export const TALL_CELLS = new Set(['T_PROC_UP', 'T_LIB', 'T_BELFRY', 'T_DRUMB', 'T_WAREHOUSE']);

// ---------- preview patterns (what the canvas painter draws), u, v in 0..1 of one tile ----------
export type RGB = [number, number, number];
const HEX = new Map<string, RGB>();
/** A hex colour as 0..1 rgb, parsed once (the painters call this per pixel): treat it as read-only. */
const hex = (h: string): RGB => {
  let c = HEX.get(h);
  if (!c) HEX.set(h, (c = [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255]));
  return c;
};
const mix = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
/** Glass pixels are GLASS itself (the painters return it by reference), so the mask painter can find them. */
export const DARK: RGB = hex('#232224'), GLASS: RGB = hex('#2c3742'), WHITE: RGB = hex('#ece6d8'), SHUT: RGB = hex('#3f6b4a'), GOLD: RGB = hex('#d9b04a');
const inRect = (u: number, v: number, x0: number, y0: number, x1: number, y1: number) => u >= x0 && u <= x1 && v >= y0 && v <= y1;
/** inside an arched opening: x0..x1, springing at ys, top at yt (round or pointed) */
function inArch(u: number, v: number, x0: number, x1: number, y0: number, ys: number, yt: number, pointed = false) {
  if (u < x0 || u > x1 || v < y0) return false;
  if (v <= ys) return true;
  const c = (x0 + x1) / 2, hw = (x1 - x0) / 2, rise = yt - ys;
  if (!pointed) return ((u - c) / hw) ** 2 + ((v - ys) / rise) ** 2 <= 1;
  const R = (hw * hw + rise * rise) / (2 * hw);
  const dx = Math.abs(u - c);
  return (dx + (R - hw)) ** 2 + (v - ys) ** 2 <= R * R;
}
function ogee(u: number, v: number, x0: number, x1: number, y0: number, ys: number, yt: number) {
  if (!inArch(u, v, x0, x1, y0, ys, yt - (yt - ys) * 0.25, true)) {
    const c = (x0 + x1) / 2, top = yt - (yt - ys) * 0.25;
    return v > top && v < yt && Math.abs(u - c) < ((yt - v) / (yt - top)) * (x1 - x0) * 0.12;
  }
  return true;
}
function brick(u: number, v: number, base: RGB, rows = 26, cols = 9): RGB {
  const r = Math.floor(v * rows), off = r % 2 ? 0.5 / cols : 0;
  const fu = (u + off) * cols, fv = v * rows;
  const mortar = fu - Math.floor(fu) < 0.06 || fv - Math.floor(fv) < 0.16;
  const k = 0.88 + 0.18 * Math.abs(Math.sin(Math.floor(fu) * 12.9 + r * 78.2));
  return mortar ? mix(base, [0.86, 0.82, 0.74], 0.55) : [base[0] * k, base[1] * k, base[2] * k];
}

export function pattern(id: string, u: number, v: number, base: RGB): RGB {
  switch (id) {
    case 'T_BRICK': return brick(u, v, base);
    case 'T_ARCHETTI': return v > 0.55 && v < 0.62 ? WHITE : (v < 0.55 && v > 0.15 && inArch(u, v, 0.12, 0.88, 0.15, 0.35, 0.55)) ? mix(brick(u, v, base), DARK, 0.35) : brick(u, v, base);
    case 'T_ISTRIAN': { const r = Math.floor(v * 4), fu = (u + (r % 2) * 0.25) * 2, j = fu - Math.floor(fu) < 0.02 || (v * 4) % 1 < 0.025; return j ? mix(base, DARK, 0.25) : mix(base, [0.8, 0.79, 0.76], 0.15 * Math.abs(Math.sin(u * 40 + r))); }
    case 'T_DIAMOND': {
      const a = (u * 2 + v * 2) % 1, b = (u * 2 - v * 2 + 10) % 1;
      const edge = Math.min(a, 1 - a, b, 1 - b);
      const cellA = Math.floor(u * 2 + v * 2) + Math.floor(u * 2 - v * 2 + 10);
      const pink: RGB = hex('#e6b2a0'), white: RGB = hex('#f1ebe0');
      return edge < 0.04 ? mix(white, DARK, 0.15) : cellA % 2 ? pink : white;
    }
    case 'T_DOGE_WIN': return inArch(u, v, 0.32, 0.68, 0.18, 0.62, 0.86, true) ? (inArch(u, v, 0.36, 0.64, 0.2, 0.62, 0.82, true) ? GLASS : WHITE) : inRect(u, v, 0.26, 0.12, 0.74, 0.18) ? WHITE : pattern('T_DIAMOND', u * 1.9, v * 3.4, base);
    case 'T_LOGGIA': {
      const quat = Math.hypot(u - 0.5, v - 0.72) < 0.17 && Math.hypot(u - 0.5, v - 0.72) > 0.06;
      if (quat) return WHITE;
      if (v < 0.5 && inArch(u, v, 0.12, 0.88, 0.0, 0.08, 0.5, true)) return DARK;
      return Math.hypot(u - 0.5, v - 0.72) <= 0.06 ? DARK : base;
    }
    case 'T_GOTHIC': case 'T_GOTHIC_POLI': {
      const poli = id === 'T_GOTHIC_POLI';
      const wins = poli ? [[0.12, 0.34], [0.39, 0.61], [0.66, 0.88]] : [[0.16, 0.42], [0.58, 0.84]];
      for (const [a, b] of wins) {
        if (ogee(u, v, a - 0.03, b + 0.03, 0.22, 0.6, 0.9) && !ogee(u, v, a, b, 0.25, 0.6, 0.86)) return WHITE;
        if (ogee(u, v, a, b, 0.25, 0.6, 0.86)) return GLASS;
      }
      if (inRect(u, v, poli ? 0.08 : 0.12, 0.18, poli ? 0.92 : 0.88, 0.23)) return WHITE;
      if (poli && inRect(u, v, 0.08, 0.05, 0.92, 0.18) && (u * 40) % 1 < 0.5) return WHITE;
      return base;
    }
    case 'T_RENAIS': return inArch(u, v, 0.3, 0.7, 0.2, 0.62, 0.78) ? (inArch(u, v, 0.34, 0.66, 0.22, 0.62, 0.75) ? GLASS : WHITE) : inRect(u, v, 0.24, 0.82, 0.76, 0.88) ? WHITE : (u < 0.06 && Math.floor(v * 10) % 2 === 0) ? WHITE : base;
    case 'T_HOUSE': { for (const c of [0.27, 0.73]) { if (inRect(u, v, c - 0.1, 0.3, c + 0.1, 0.78)) return GLASS; if (inRect(u, v, c - 0.2, 0.3, c - 0.1, 0.78) || inRect(u, v, c + 0.1, 0.3, c + 0.2, 0.78)) return SHUT; if (inRect(u, v, c - 0.13, 0.26, c + 0.13, 0.3)) return WHITE; } return base; }
    case 'T_HOUSE2': { if (inRect(u, v, 0.37, 0.32, 0.63, 0.8)) return GLASS; if (inRect(u, v, 0.22, 0.32, 0.37, 0.8) || inRect(u, v, 0.63, 0.32, 0.78, 0.8)) return SHUT; if (inRect(u, v, 0.33, 0.24, 0.67, 0.32)) return hex('#7a8a3a'); return base; }
    case 'T_WATERDOOR': { if (v < 0.12) return mix(base, hex('#4c5a3e'), 0.7); if (inArch(u, v, 0.3, 0.7, 0.12, 0.55, 0.75)) return inArch(u, v, 0.34, 0.66, 0.12, 0.55, 0.71) ? hex('#3a2a1e') : WHITE; return v < 0.2 ? WHITE : base; }
    case 'T_SHOPS': { if (inArch(u, v, 0.18, 0.82, 0.0, 0.5, 0.75)) return inArch(u, v, 0.22, 0.78, 0.0, 0.5, 0.71) ? (v < 0.45 ? hex('#6b3a1e') : hex('#4a3426')) : WHITE; return base; }
    case 'T_PROC_UP': {
      const row = v < 0.5 ? 0 : 1, vv = (v % 0.5) * 2, uu = (u * 2) % 1;
      if (vv > 0.9) return mix(base, DARK, 0.2);
      if (uu < 0.12 || uu > 0.88) return mix(base, WHITE, 0.4);
      return inArch(uu, vv, 0.24, 0.76, 0.12, 0.55, 0.78) ? (row ? GLASS : mix(GLASS, DARK, 0.3)) : base;
    }
    case 'T_BELFRY': { if (inArch(u, v, 0.12, 0.88, 0.0, 0.58, 0.72)) return v < 0.12 ? ((u * 9) % 1 < 0.5 ? WHITE : DARK) : DARK; return v > 0.8 && v < 0.84 ? mix(base, DARK, 0.2) : base; }
    case 'T_ARCADE': { if (inArch(u, v, 0.12, 0.88, 0.0, 0.56, 0.88, true)) return (u > 0.42 && u < 0.58 && v < 0.56) ? WHITE : DARK; return base; }
    case 'T_ARCADE_R': { if (inArch(u, v, 0.14, 0.86, 0.0, 0.6, 0.86)) return v < 0.35 ? hex('#5a3a28') : DARK; return base; }
    case 'T_DRUM': return inArch(u, v, 0.36, 0.64, 0.25, 0.62, 0.78) ? GLASS : base;
    case 'T_DRUMB': { if (u < 0.1 || u > 0.9 || (u > 0.14 && u < 0.2) || (u > 0.8 && u < 0.86)) return mix(base, [1, 1, 1], 0.3); return inArch(u, v, 0.3, 0.7, 0.18, 0.62, 0.78) ? GLASS : base; }
    case 'T_LIB': { if (v > 0.86) return (u * 6) % 1 < 0.5 ? mix(base, DARK, 0.2) : base; if (u < 0.1 || u > 0.9) return mix(base, WHITE, 0.3); return inArch(u, v, 0.25, 0.75, 0.12, 0.55, 0.74) ? GLASS : base; }
    case 'T_MARBLE': { const s = Math.floor(u * 3) + Math.floor(v * 2) * 7; const k = 0.9 + 0.12 * Math.sin(s * 3.1 + u * 30 + v * 7); if (Math.hypot((u * 3) % 1 - 0.5, (v * 2) % 1 - 0.5) < 0.18) return s % 2 ? hex('#7a2e2a') : hex('#2f5a3a'); return [base[0] * k, base[1] * k, base[2] * k]; }
    case 'T_MOSAIC': { const r = Math.hypot(u - 0.5, v - 0.05); if (r > 0.42 && r < 0.48) return hex('#2a4a8a'); const g = 0.85 + 0.15 * Math.sin(u * 140) * Math.sin(v * 140); return [GOLD[0] * g, GOLD[1] * g, GOLD[2] * g]; }
    case 'T_MOSAIC2': { const s = (Math.sin(u * 60) * Math.sin(v * 60)) > 0.92; return s ? GOLD : base; }
    case 'T_CLOCK': { const r = Math.hypot(u - 0.5, v - 0.5); if (r > 0.48) return WHITE; if (r > 0.4) return (Math.atan2(v - 0.5, u - 0.5) * 24 / Math.PI / 2 + 24) % 1 < 0.2 ? GOLD : hex('#1f3a7a'); if (Math.abs(v - 0.5) < 0.02 && u > 0.5 && r < 0.38) return GOLD; return ((u * 37) % 1 < 0.05 && (v * 29) % 1 < 0.05) ? GOLD : hex('#1f3a7a'); }
    case 'T_ROSE': { const r = Math.hypot(u - 0.5, v - 0.5); if (r > 0.48) return WHITE; const a = Math.atan2(v - 0.5, u - 0.5); return (r < 0.1 || Math.abs(Math.sin(a * 4)) < 0.15) ? WHITE : GLASS; }
    case 'T_ROOF': { const rows = 10, fv = v * rows, fu = u * 14 + (Math.floor(fv) % 2) * 0.5; const sh = 0.75 + 0.25 * Math.sin((fu % 1) * Math.PI); return [base[0] * sh * (0.95 + 0.1 * ((fv % 1))), base[1] * sh, base[2] * sh]; }
    case 'T_LEAD': case 'T_COPPER': return (u * 3) % 1 < 0.06 ? mix(base, [1, 1, 1], 0.2) : base;
    case 'T_BALU': { const fu = (u * 6) % 1; const w = 0.18 + 0.12 * Math.sin(v * Math.PI); return Math.abs(fu - 0.5) < w ? WHITE : mix(base, DARK, 0.75); }
    case 'T_QUAY': { if (v > 0.8) return WHITE; if (v < 0.3) return mix(brick(u, v, base), hex('#3f4a32'), 0.65); return brick(u, v, base); }
    case 'T_WAREHOUSE': { if (inArch(u, v, 0.25, 0.75, 0.0, 0.42, 0.6)) return hex('#4a3426'); return brick(u, v, base, 40, 12); }
    case 'T_MILL': { if (inArch(u, v, 0.35, 0.65, 0.2, 0.62, 0.82, true)) return inArch(u, v, 0.39, 0.61, 0.22, 0.62, 0.78, true) ? GLASS : WHITE; if (v > 0.92) return WHITE; return brick(u, v, base); }
    case 'T_FAR': { const fu = (u * 4) % 1, fv = (v * 3) % 1; return (fu > 0.35 && fu < 0.65 && fv > 0.3 && fv < 0.75) ? mix(base, GLASS, 0.75) : base; }
    case 'T_SHOPARC': { if (inArch(u, v, 0.12, 0.88, 0.0, 0.48, 0.78)) return inArch(u, v, 0.16, 0.84, 0.0, 0.48, 0.74) ? (v < 0.42 ? hex('#7a4422') : hex('#5a3a28')) : WHITE; return base; }
    case 'T_STATION': return (u < 0.15 || u > 0.85 || v > 0.86) ? base : GLASS;
    case 'T_PALINA': return ((u + v * 1.2) % 0.5) < 0.22 ? hex('#2a5aa8') : base;
    case 'T_AWNING': return (u * 6) % 1 < 0.5 ? base : hex('#efe7d6');
    case 'T_RUSTIC': {
      if (inRect(u, v, 0.36, 0.36, 0.64, 0.72)) return (u * 10) % 1 < 0.18 ? hex('#3a3a3c') : GLASS;
      if (inRect(u, v, 0.32, 0.32, 0.68, 0.76)) return WHITE;
      const r = Math.floor(v * 5), fu = (u + (r % 2) * 0.25) * 2;
      const j = fu - Math.floor(fu) < 0.035 || (v * 5) % 1 < 0.06;
      return j ? mix(base, DARK, 0.45) : mix(base, [0.82, 0.8, 0.76], 0.2 * Math.abs(Math.sin(u * 31 + r)));
    }
    case 'T_TIMBER': return (v * 8) % 1 < 0.08 ? mix(base, DARK, 0.4) : base;
    default: return base;
  }
}
export { hex };
