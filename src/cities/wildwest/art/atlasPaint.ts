// The atlas painting (CITY.md §9.1, LANDMARKS 11). STUB owned by package P3, which replaces this file.
//
// Contract: paintAtlas(layout) returns the whole 2048 × 1024 atlas as RGBA bytes in canvas order (row 0 at
// the top; atlas.ts flips it for upload), or null to keep atlas.ts's flat base colours. It is called once,
// lazily, from atlasTexture(): never at import. Return null when no canvas exists (Node tests:
// `typeof document === 'undefined'`). For each cell, draw into layout.pixels(id) (x, y, size: the place,
// gutter included; content = size − 2 × gutter). Paint colour and the alpha (glow mask on opaque cells,
// 1 = no glow; coverage on cut-out cells) on two canvases and combine the bytes, because a 2D canvas
// premultiplies alpha. atlas.ts afterwards copies F19 → R6 and F20 → R8 and bleeds every cell's edge
// over its gutter, so the painter only needs to fill each content square.
import type { AtlasLayout } from './atlas';

export function paintAtlas(_layout: AtlasLayout): Uint8Array | null {
  return null;
}
