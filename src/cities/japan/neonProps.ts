// Neon Lantern Street: the first race's showcase. Blade signs and rooftop boards of coloured neon
// (made-up glyphs, no words or brands), shop fronts with lit menus, market stalls under strings of
// bulbs, vending machines, taller city blocks with lit windows behind the townhouses, cherry trees
// along the pavement and a vermilion pagoda lit storey by storey. All of it is ordinary prop parts:
// merged into the street's cells like the rest of Lake Kagami's props.
//
// Glow: a part's glow below 2.5 is the warm light of paper and windows (props.ts); 3 and above is
// neon, the part's own colour, glowing from dusk (strength glow - 2).

import * as THREE from 'three';
import { sakuraTree } from './sakuraTree';
import { type Part, box, post, VERMILION, TILE, DARK_WOOD } from './propKit';

/** Neon colours: Tokyo pinks, cyans, violets, a hot orange, a lime and warm white. */
export const NEON = ['#ff2d95', '#22e4ff', '#a64dff', '#ff6a1a', '#ffd23f', '#5dff7a', '#ff4b4b', '#f4f1ff'];
/** Glow of a neon tube; a little less for broad panels. */
export const TUBE = 4.2, PANEL = 3.4;

const rnd = (k: number) => {
  const x = Math.sin(k * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** A made-up glyph, like a character on a sign, from 2-4 strokes inside a w x h cell (centred on
 *  x, y), standing out by 0.03 m in front of a face at z. */
function glyph(k: number, x: number, y: number, z: number, w: number, h: number, colour: string, glow = TUBE): Part[] {
  const out: Part[] = [];
  const t = Math.min(w, h) * 0.13;
  const strokes = 2 + Math.floor(rnd(k) * 3);
  for (let s = 0; s < strokes; s++) {
    const r = rnd(k * 7 + s * 13);
    const horiz = r < 0.45;
    const len = (horiz ? w : h) * (0.5 + 0.45 * rnd(k * 3 + s));
    const ox = (rnd(k * 5 + s * 3) - 0.5) * (w - (horiz ? len : t));
    const oy = (rnd(k * 11 + s * 17) - 0.5) * (h - (horiz ? t : len));
    out.push({ geo: box(horiz ? len : t, horiz ? t : len, 0.04, x + ox, y + oy, z), colour, glow });
  }
  // a frame stroke round some characters
  if (rnd(k * 19) < 0.25) out.push({ geo: box(w * 0.9, t * 0.7, 0.04, x, y + h * 0.45, z), colour, glow });
  return out;
}

/** A vertical blade sign hung off a building front: a dark box with a neon edge and 3-5 glyphs
 *  down each face, on a bracket. Its back is at z = 0 (the wall), it sticks out along +z.
 *  Width 0.9 m, height 4-7 m, bottom at y0. */
export function bladeSign(variant: number, y0 = 3.2): Part[] {
  const k = Math.floor(variant * 997);
  const col = NEON[k % NEON.length], col2 = NEON[(k + 3) % NEON.length];
  const h = 4 + rnd(k) * 3, D = 1.5, W = 0.5;
  const yc = y0 + h / 2, zc = D / 2 + 0.25;
  const parts: Part[] = [
    { geo: box(W, h, D, 0, yc, zc), colour: '#14121a' },
    // neon edges round the blade
    { geo: box(W + 0.06, 0.08, D + 0.06, 0, y0 + h, zc), colour: col, glow: TUBE },
    { geo: box(W + 0.06, 0.08, D + 0.06, 0, y0, zc), colour: col, glow: TUBE },
    { geo: box(W + 0.06, h, 0.08, 0, yc, D + 0.25), colour: col, glow: TUBE },
    // the bracket to the wall
    { geo: box(0.12, 0.12, 0.3, 0, y0 + h - 0.3, 0.12), colour: DARK_WOOD },
    { geo: box(0.12, 0.12, 0.3, 0, y0 + 0.3, 0.12), colour: DARK_WOOD },
  ];
  const n = 3 + Math.floor(rnd(k + 1) * 3);
  const cell = (h - 0.4) / n;
  for (const side of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const g = glyph(k * 31 + i, 0, y0 + h - 0.2 - cell * (i + 0.5), zc, D * 0.7, cell * 0.78, i % 2 ? col2 : col);
      // the glyphs sit on the blade's two flat faces (x = +-W/2): rotate them onto the face
      for (const p of g) {
        p.geo.translate(0, 0, -zc).rotateY((side * Math.PI) / 2).translate(side * (W / 2 + 0.02), 0, zc);
        parts.push(p);
      }
    }
  }
  return parts;
}

/** A rooftop board: a wide panel on a lattice frame with a row of glyphs and a neon border,
 *  facing +z. w x h, its bottom at y0. */
export function roofBoard(variant: number, w: number, h: number, y0: number): Part[] {
  const k = Math.floor(variant * 991);
  const col = NEON[(k + 1) % NEON.length], col2 = NEON[(k + 5) % NEON.length];
  const parts: Part[] = [
    { geo: box(w, h, 0.3, 0, y0 + h / 2, 0), colour: '#121018' },
    { geo: box(w + 0.2, 0.12, 0.1, 0, y0 + h, 0.2), colour: col, glow: TUBE },
    { geo: box(w + 0.2, 0.12, 0.1, 0, y0, 0.2), colour: col, glow: TUBE },
    { geo: box(0.12, h, 0.1, -w / 2, y0 + h / 2, 0.2), colour: col, glow: TUBE },
    { geo: box(0.12, h, 0.1, w / 2, y0 + h / 2, 0.2), colour: col, glow: TUBE },
  ];
  for (const x of [-w / 2 + 0.4, 0, w / 2 - 0.4]) parts.push({ geo: box(0.14, 1.6, 0.14, x, y0 - 0.8, -0.1), colour: '#2a2a30' });
  const n = Math.max(2, Math.round(w / (h * 0.8)));
  const cw = (w - 0.6) / n;
  for (let i = 0; i < n; i++) parts.push(...glyph(k * 17 + i, -w / 2 + 0.3 + cw * (i + 0.5), y0 + h / 2, 0.2, cw * 0.8, h * 0.72, i % 3 === 1 ? col2 : col));
  return parts;
}

/** A city block behind the street: 5-9 storeys of plain concrete with rows of lit windows (some
 *  dark), a neon band at each third floor and a rooftop board. Front +z, W x D. */
export function cityBlock(variant: number): Part[] {
  const k = Math.floor(variant * 983);
  const W = 12 + rnd(k) * 6, D = 12, floors = 5 + Math.floor(rnd(k + 1) * 5), fh = 3.3;
  const H = floors * fh;
  const shade = ['#4a4c55', '#3c3f48', '#55504a', '#3f4650'][k % 4];
  const parts: Part[] = [{ geo: box(W, H, D, 0, H / 2, 0), colour: shade }];
  const cols = Math.floor((W - 1) / 2.2);
  for (let f = 1; f < floors; f++) {
    const y = f * fh + 1.5;
    for (let c = 0; c < cols; c++) {
      const lit = rnd(k * 101 + f * 7 + c) < 0.72;
      const x = -W / 2 + 1.1 + (c + 0.5) * ((W - 2.2) / cols);
      parts.push({ geo: box(1.4, 1.5, 0.06, x, y, D / 2 + 0.03), colour: lit ? '#ffe2b0' : '#1b2230', glow: lit ? 0.55 + 0.4 * rnd(k + f + c) : 0 });
    }
    if (f % 3 === 0) parts.push({ geo: box(W + 0.1, 0.18, 0.12, 0, f * fh + 0.2, D / 2 + 0.08), colour: NEON[(k + f) % NEON.length], glow: TUBE });
  }
  parts.push(...roofBoard(variant + 0.31, W * 0.8, 2.6, H + 1.4));
  // a blade sign down the corner
  parts.push(...bladeSign(variant + 0.17, H * 0.35).map((p) => ({ ...p, geo: p.geo.translate(W / 2 - 0.6, 0, D / 2) })));
  return parts;
}

/** A market stall: a striped awning on poles over a counter, a string of warm bulbs along the
 *  front and a lit menu board. Front +z, 3.6 m wide. */
export function stall(variant: number): Part[] {
  const k = Math.floor(variant * 977);
  const cloth = ['#c8342a', '#1f5fa8', '#e0a020', '#2b7a4b'][k % 4];
  const W = 3.6, D = 2.2;
  const parts: Part[] = [
    { geo: box(W, 1.0, D * 0.6, 0, 0.5, -0.2), colour: '#5a4030' },
    { geo: box(W - 0.3, 0.05, D * 0.6, 0, 1.03, -0.2), colour: '#d8cfb8' },
    { geo: new THREE.BoxGeometry(W + 0.4, 0.08, D + 0.4).rotateX(0.22).translate(0, 2.45, 0.1), colour: cloth },
    { geo: box(W + 0.4, 0.35, 0.05, 0, 2.15, D / 2 + 0.32), colour: '#f2ead8', glow: 0.45 },
    { geo: box(1.6, 0.9, 0.06, 0, 1.75, -D * 0.5), colour: NEON[(k + 2) % NEON.length], glow: PANEL },
  ];
  for (const x of [-W / 2, W / 2]) parts.push({ geo: post(0.05, 0.05, 0, 2.5, 6, x, D / 2), colour: '#2a2a2e' });
  for (let i = 0; i < 9; i++) parts.push({ geo: new THREE.SphereGeometry(0.07, 6, 4).translate(-W / 2 + (W * i) / 8, 2.0 - 0.06 * Math.sin((i / 8) * Math.PI), D / 2 + 0.36), colour: '#fff1c8', glow: 3.6 });
  return parts;
}

/** A vending machine: a lit front of little coloured bottles. Front +z. */
export function vending(variant: number): Part[] {
  const k = Math.floor(variant * 971);
  const body = ['#d8dde4', '#c8342a', '#1f5fa8', '#f2f2f2'][k % 4];
  const parts: Part[] = [
    { geo: box(1.0, 1.85, 0.75, 0, 0.925, 0), colour: body },
    { geo: box(0.86, 0.95, 0.04, 0, 1.3, 0.38), colour: '#f4f8ff', glow: PANEL },
  ];
  for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) parts.push({ geo: box(0.1, 0.2, 0.03, -0.32 + c * 0.16, 1.0 + r * 0.3, 0.41), colour: NEON[(k + r * 5 + c) % NEON.length], glow: 3.2 });
  return parts;
}

/** A cherry tree in full bloom along the pavement: the game's cherry tree (sakuraTree.ts), each a
 *  little lighter or deeper pink, its blossom catching the street's light faintly. About 7.5 m. */
export function sakura(variant: number): Part[] {
  const tint = ['#ffffff', '#fff2f5', '#f6e4ea', '#ffffff'][Math.floor(variant * 3.999)];
  return [{ geo: sakuraTree(0), colour: tint, glow: 0.05 }];
}

/** A neon sign on its own pole by the road (a market's or a shop's): a dark steel post and a
 *  vertical blade of glyphs facing the road, edged in neon. About 9 m. */
export function neonPole(variant: number): Part[] {
  const parts: Part[] = [{ geo: post(0.14, 0.12, 0, 8.2, 6), colour: '#1c1b22' }];
  for (const p of bladeSign(variant, 2.6)) {
    // the blade stands out from the post toward the road (+z), as on a house front
    parts.push(p);
  }
  return parts;
}

/** A paper-lantern stand at a market: two posts and a beam hung with a row of glowing lanterns. */
export function lanternStand(variant: number): Part[] {
  const k = Math.floor(variant * 991);
  const parts: Part[] = [
    { geo: post(0.08, 0.08, -2.2, 3.4, 5), colour: DARK_WOOD },
    { geo: post(0.08, 0.08, 2.2, 3.4, 5), colour: DARK_WOOD },
    { geo: box(4.6, 0.12, 0.12, 0, 3.35, 0), colour: DARK_WOOD },
  ];
  for (let i = 0; i < 5; i++) {
    const c = ['#ff5a3c', '#ffb347', '#ff3d7f', '#ffd23f'][(k + i) % 4];
    parts.push({ geo: new THREE.SphereGeometry(0.26, 8, 6).scale(1, 1.25, 1).translate(-1.8 + i * 0.9, 2.85, 0), colour: c, glow: 3 });
  }
  return parts;
}

/** The vermilion five-storey pagoda of the poster shot: red storeys under dark tiled eaves, a band
 *  of warm light under every eave, glowing lanterns at the corners and a gold finial. 38 m. */
export function redPagoda(): Part[] {
  const parts: Part[] = [{ geo: box(13, 1.6, 13, 0, 0.8, 0), colour: '#8f8a80' }];
  let y = 1.6;
  for (let k = 0; k < 5; k++) {
    const w = 8 - 0.55 * k, h = k === 0 ? 3.8 : 2.9;
    parts.push({ geo: box(w, h, w, 0, y + h / 2, 0), colour: VERMILION });
    // lit windows round each storey
    for (const [rx, rz] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) {
      parts.push({ geo: box(rx ? 0.06 : w * 0.6, h * 0.45, rz ? 0.06 : w * 0.6, (rx * w) / 2 + rx * 0.03, y + h * 0.5, (rz * w) / 2 + rz * 0.03), colour: '#ffcf8a', glow: 1.4 });
    }
    y += h;
    const e = w + 5.2 - k * 0.3;
    // the eave: a flat dark roof with upturned corners, and a warm band of light under it
    const eave = new THREE.BoxGeometry(e, 0.5, e, 8, 1, 8);
    const p = eave.getAttribute('position') as THREE.BufferAttribute;
    for (let i = 0; i < p.count; i++) {
      const u = Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))) / (e / 2);
      const c = Math.abs(p.getX(i)) / (e / 2) * (Math.abs(p.getZ(i)) / (e / 2));
      p.setY(i, p.getY(i) + 0.6 * u * u + 0.9 * c * c);
    }
    eave.computeVertexNormals();
    parts.push({ geo: eave.translate(0, y + 0.25, 0), colour: TILE });
    parts.push({ geo: box(w + 0.6, 0.25, w + 0.6, 0, y - 0.05, 0), colour: '#ffb46a', glow: 3.0 });
    for (const cx of [-1, 1]) for (const cz of [-1, 1]) {
      parts.push({ geo: new THREE.SphereGeometry(0.35, 8, 6).scale(1, 1.4, 1).translate((cx * e) / 2 - cx * 0.5, y + 0.2, (cz * e) / 2 - cz * 0.5), colour: '#ff5a3a', glow: 3.6 });
    }
    y += 0.9;
  }
  parts.push({ geo: post(0.3, 0.12, y, y + 8, 10), colour: '#b08d3a', glow: 0.6 });
  for (let i = 0; i < 9; i++) parts.push({ geo: new THREE.TorusGeometry(0.45 - i * 0.02, 0.07, 5, 14).rotateX(Math.PI / 2).translate(0, y + 1 + i * 0.6, 0), colour: '#b08d3a' });
  return parts;
}

/** Footprint radius and height (m) of the neon street's kinds at scale 1. */
export const NEON_SIZE: Record<string, { radius: number; height: number }> = {
  blade_sign: { radius: 1.0, height: 10.5 },
  city_block: { radius: 9.5, height: 36 },
  stall: { radius: 2.2, height: 2.6 },
  vending: { radius: 0.7, height: 1.9 },
  sakura: { radius: 2.8, height: 7.5 },
  red_pagoda: { radius: 10, height: 38 },
  neon_pole: { radius: 1.4, height: 9 },
  lantern_stand: { radius: 2.5, height: 3.6 },
};
