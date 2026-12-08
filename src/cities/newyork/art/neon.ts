// New York art module: neon (P4; CITY.md 7.4). Every neon sign in the city is one mesh of quads
// with one ShaderMaterial and one canvas atlas (1024 x 1024: lit tubes with their halo in the top
// half, the same tubes unlit, as glass, in the bottom half; painted once per page load and cached
// for both routes). Pictograms only: no letters or digits.
//
// The atlas is channel-coded so one cell can animate in parts: red is a sign's main tubes, green a
// second part (the sugar cube's bands, the bird's wing, steam, radio waves, the marquee's panel).
// The shader lights them by `uNyLights` (at least 0.35 in Lumen Square), flickers one sign in ten,
// steps the koi's 6 frames at 4 fps, runs the sugar cube's 12 s cycle and chases the marquee bulbs.
//
// Signs come from `c.neon` (every module before this one pushes there) plus the table below: the
// signs of CITY.md 7.4 that no other module owns.

import * as THREE from 'three';
import { extra, nyUniforms, type ArtModule, type NeonSign, type NyCtx } from './core';

// --------------------------------------------------------------------------------------------
// the pictures

/** Every picture a NeonSign may name, in atlas order (8 x 4 cells of 128 px per half). */
export const NEON_PICTURES = [
  'tube', 'disc', 'sugar-cube', 'bird-bowl', 'ferry', 'anchor', 'cup', 'boot-coat',
  'ice-cream', 'candle', 'radio-mast', 'marquee', 'star', 'arrow', 'heart', 'bolt',
  'note', 'koi', 'koi1', 'koi2', 'koi3', 'koi4', 'koi5', 'frame',
  'chevrons', 'wave', 'diamond', 'cocktail',
] as const;
/** Pictures that are built from several quads or lie flat (handled before the atlas lookup):
 *  'blade' (a vertical frame with stacked icons), 'underline' (a flat strip facing down). */
export const NEON_COMPOSITES = ['blade', 'underline'] as const;

/** Animation codes the shader knows. */
const ANIM: Record<string, number> = { 'sugar-cube': 1, 'bird-bowl': 2, ferry: 3, cup: 3, candle: 3, 'radio-mast': 3, marquee: 4, koi: 5 };

const CELL = 128, HALF = 512;

type G = CanvasRenderingContext2D;
/** A tube part: its channel (0 red: main, 1 green: second part) and its path in cell pixels. */
interface Part { ch: 0 | 1; path: (g: G) => void; fill?: number }

const arc = (x: number, y: number, r: number, a0 = 0, a1 = Math.PI * 2) => (g: G) => { g.moveTo(x + r * Math.cos(a0), y + r * Math.sin(a0)); g.arc(x, y, r, a0, a1); };
const line = (...p: number[]) => (g: G) => { g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); };
const closed = (...p: number[]) => (g: G) => { line(...p)(g); g.closePath(); };
const many = (...fs: ((g: G) => void)[]) => (g: G) => { for (const f of fs) f(g); };

function koiPath(bend: number) {
  return (g: G) => {
    // seen from above, swimming left; the body bends by `bend`
    const b = bend * 18;
    g.moveTo(22, 64);
    g.bezierCurveTo(34, 44, 64, 46 + b * 0.4, 88, 60 + b);
    g.lineTo(108, 46 + b * 1.6); g.lineTo(102, 64 + b * 1.2); g.lineTo(110, 82 + b * 1.6); g.lineTo(88, 68 + b);
    g.bezierCurveTo(64, 82 + b * 0.4, 34, 84, 22, 64);
    // fins and an eye
    g.moveTo(44, 52); g.lineTo(54, 36 + b * 0.3); g.lineTo(60, 50);
    g.moveTo(44, 76); g.lineTo(54, 92 + b * 0.3); g.lineTo(60, 78);
    g.moveTo(34, 60); g.arc(32, 60, 2, 0, Math.PI * 2);
  };
}

function parts(name: string): Part[] {
  switch (name) {
    case 'tube': return [{ ch: 0, path: line(2, 64, 126, 64), fill: -1 }];
    case 'disc': return [{ ch: 0, path: arc(64, 64, 46) }, { ch: 0, path: arc(64, 64, 30), fill: 0.55 }];
    case 'sugar-cube': return [
      // an isometric cube: front, side and top
      { ch: 0, path: many(closed(30, 50, 80, 50, 80, 112, 30, 112), closed(30, 50, 52, 20, 104, 20, 80, 50), closed(80, 50, 104, 20, 104, 84, 80, 112)) },
      // three bands, one per third of the cell (top to bottom: the shader lights them in turn)
      { ch: 1, path: line(40, 35, 92, 35) },
      { ch: 1, path: line(36, 70, 74, 70, 98, 46) },
      { ch: 1, path: line(36, 98, 74, 98, 98, 72) },
    ];
    case 'bird-bowl': return [
      { ch: 0, path: many(arc(64, 78, 40, 0, Math.PI), line(18, 78, 110, 78), line(52, 118, 76, 118), line(84, 70, 112, 30), line(92, 72, 120, 36)) },
      { ch: 0, path: many(line(40, 46, 60, 40, 72, 44)) },
      { ch: 1, path: many(line(44, 42, 50, 18, 62, 40), line(62, 40, 74, 22, 78, 42)) },
    ];
    case 'ferry': return [
      { ch: 0, path: many(closed(14, 70, 114, 70, 104, 88, 24, 88), closed(30, 70, 30, 52, 92, 52, 92, 70), closed(44, 52, 44, 38, 74, 38, 74, 52), closed(80, 52, 80, 26, 90, 26, 90, 52)) },
      { ch: 1, path: (g) => { for (const y of [100, 116]) { g.moveTo(8, y); for (let x = 8; x <= 120; x += 4) g.lineTo(x, y + Math.sin(x / 8) * 4); } } },
    ];
    case 'anchor': return [{ ch: 0, path: many(arc(64, 22, 10), line(64, 32, 64, 112), line(40, 46, 88, 46), arc(64, 76, 40, Math.PI * 0.15, Math.PI * 0.85), line(26, 92, 22, 84, 34, 86), line(102, 92, 106, 84, 94, 86)) }];
    case 'cup': return [
      { ch: 0, path: many(closed(30, 60, 90, 60, 84, 104, 36, 104), arc(96, 76, 12, -Math.PI / 2, Math.PI / 2), line(18, 114, 110, 114)) },
      { ch: 1, path: many(line(48, 52, 42, 40, 52, 30, 46, 16), line(70, 52, 64, 40, 74, 30, 68, 16)) },
    ];
    case 'boot-coat': return [
      { ch: 0, path: closed(14, 30, 40, 30, 40, 92, 60, 100, 60, 114, 14, 114) },
      { ch: 1, path: many(closed(74, 34, 88, 26, 100, 26, 114, 34, 120, 70, 110, 72, 110, 116, 78, 116, 78, 72, 68, 70), line(94, 26, 94, 116), line(94, 16, 94, 26)) },
    ];
    case 'ice-cream': return [
      { ch: 0, path: many(closed(40, 60, 88, 60, 64, 120), line(48, 72, 74, 100), line(80, 72, 58, 100)) },
      { ch: 1, path: many(arc(64, 46, 22, Math.PI, 0), arc(50, 54, 10, Math.PI * 0.5, Math.PI * 1.5), arc(78, 54, 10, -Math.PI * 0.5, Math.PI * 0.5), line(64, 24, 66, 16)) },
    ];
    case 'candle': return [
      { ch: 0, path: many(closed(50, 52, 78, 52, 78, 116, 50, 116), line(36, 118, 92, 118), line(64, 52, 64, 44)) },
      { ch: 1, path: (g) => { g.moveTo(64, 10); g.quadraticCurveTo(78, 30, 64, 42); g.quadraticCurveTo(50, 30, 64, 10); } },
    ];
    case 'radio-mast': return [
      { ch: 0, path: many(line(40, 120, 64, 24, 88, 120), line(48, 90, 80, 90), line(54, 64, 74, 64), line(46, 98, 76, 66), line(82, 98, 52, 66), arc(64, 20, 5)) },
      { ch: 1, path: many(arc(64, 20, 18, -Math.PI * 0.3, Math.PI * 0.3), arc(64, 20, 30, -Math.PI * 0.3, Math.PI * 0.3), arc(64, 20, 18, Math.PI * 0.7, Math.PI * 1.3), arc(64, 20, 30, Math.PI * 0.7, Math.PI * 1.3)) },
    ];
    case 'marquee': {
      // 40 bulbs, 10 a side, evenly round the border (the shader chases them by position)
      const bulbs: ((g: G) => void)[] = [];
      for (let i = 0; i < 10; i++) {
        const p = 8 + (i + 0.5) * 11.2;
        bulbs.push(arc(p, 8, 3.2), arc(p, 120, 3.2), arc(8, p, 3.2), arc(120, p, 3.2));
      }
      return [{ ch: 0, path: many(...bulbs), fill: 1 }, { ch: 1, path: closed(20, 20, 108, 20, 108, 108, 20, 108), fill: 0.45 }];
    }
    case 'star': {
      const p: number[] = [];
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 22 : 52; p.push(64 + r * Math.cos(a), 68 + r * Math.sin(a)); }
      return [{ ch: 0, path: closed(...p) }];
    }
    case 'arrow': return [{ ch: 0, path: closed(14, 52, 74, 52, 74, 28, 116, 64, 74, 100, 74, 76, 14, 76) }];
    case 'heart': return [{ ch: 0, path: (g) => { g.moveTo(64, 112); g.bezierCurveTo(10, 72, 18, 20, 64, 42); g.bezierCurveTo(110, 20, 118, 72, 64, 112); } }];
    case 'bolt': return [{ ch: 0, path: closed(74, 10, 30, 72, 60, 72, 48, 118, 98, 52, 68, 52) }];
    case 'note': return [{ ch: 0, path: many(arc(40, 98, 14), arc(94, 86, 14), line(54, 98, 54, 26, 108, 14, 108, 86), line(54, 42, 108, 30)) }];
    case 'koi': case 'koi1': case 'koi2': case 'koi3': case 'koi4': case 'koi5': {
      const f = name === 'koi' ? 0 : Number(name.slice(3));
      return [{ ch: 0, path: koiPath(Math.sin((f / 6) * Math.PI * 2)) }];
    }
    case 'frame': return [{ ch: 0, path: closed(6, 6, 122, 6, 122, 122, 6, 122) }];
    case 'chevrons': return [{ ch: 0, path: many(line(20, 30, 54, 64, 20, 98), line(52, 30, 86, 64, 52, 98), line(84, 30, 118, 64, 84, 98)) }];
    case 'wave': return [{ ch: 0, path: (g) => { for (const y of [44, 64, 84]) { g.moveTo(8, y); for (let x = 8; x <= 120; x += 4) g.lineTo(x, y + Math.sin(x / 10) * 8); } } }];
    case 'diamond': return [{ ch: 0, path: many(closed(64, 10, 114, 64, 64, 118, 14, 64), closed(64, 36, 88, 64, 64, 92, 40, 64)) }];
    default: return [{ ch: 0, path: many(closed(24, 24, 104, 24, 64, 70), line(64, 70, 64, 112), line(40, 114, 88, 114)) }, { ch: 1, path: arc(84, 30, 6) }]; // cocktail
  }
}

const CH = ['rgb(255,0,0)', 'rgb(0,255,0)'];

function paintCell(g: G, i: number, name: string) {
  const ox = (i % 8) * CELL, oy = Math.floor(i / 8) * CELL;
  for (const lit of [true, false]) {
    const y0 = oy + (lit ? 0 : HALF);
    g.save();
    g.beginPath(); g.rect(ox + 2, y0 + 2, CELL - 4, CELL - 4); g.clip();
    g.translate(ox, y0);
    g.globalCompositeOperation = 'lighter';
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (const p of parts(name)) {
      if (p.fill === -1) {
        // a strip: brightness peaked along the middle, filling the cell's height
        const lg = g.createLinearGradient(0, 0, 0, CELL);
        const c = p.ch ? '0,255,0' : '255,0,0';
        lg.addColorStop(0, `rgba(${c},0)`); lg.addColorStop(lit ? 0.2 : 0.38, `rgba(${c},${lit ? 0.3 : 0})`);
        lg.addColorStop(0.5, `rgba(${c},1)`);
        lg.addColorStop(lit ? 0.8 : 0.62, `rgba(${c},${lit ? 0.3 : 0})`); lg.addColorStop(1, `rgba(${c},0)`);
        g.fillStyle = lg; g.fillRect(0, 0, CELL, CELL);
        continue;
      }
      g.beginPath(); p.path(g);
      g.strokeStyle = CH[p.ch]; g.fillStyle = CH[p.ch];
      if (p.fill !== undefined && p.fill > 0) {
        g.globalAlpha = lit ? p.fill : p.fill * 0.6;
        g.fill();
        g.globalAlpha = 1;
      }
      if (lit) {
        g.shadowColor = CH[p.ch]; g.shadowBlur = 12;
        g.globalAlpha = 0.45; g.lineWidth = 11; g.stroke();
        g.globalAlpha = 1; g.shadowBlur = 6; g.lineWidth = 4.5; g.stroke();
        g.shadowBlur = 0;
      } else {
        g.lineWidth = 3.5; g.stroke();
      }
    }
    g.restore();
  }
}

let ATLAS: THREE.CanvasTexture | null = null;
/** The neon atlas, painted on first use and kept for the page's life (never disposed). */
export function neonAtlas(): THREE.CanvasTexture {
  if (ATLAS) return ATLAS;
  const cv = document.createElement('canvas');
  cv.width = 1024; cv.height = 1024;
  const g = cv.getContext('2d')!;
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
  NEON_PICTURES.forEach((n, i) => paintCell(g, i, n));
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.NoColorSpace; // channel masks, not colours
  t.anisotropy = 4;
  ATLAS = t;
  return t;
}

// --------------------------------------------------------------------------------------------
// the signs no other module owns (CITY.md 7.4). Facing: toward the nearest race road unless set.

interface TableSign { x: number; y: number; z: number; w: number; h: number; colour: string; picture: string; yaw?: number; colour2?: string }

export const NEON_TABLE: TableSign[] = [
  // the refinery's roof sign faces west over the river (the frame is the refinery's)
  { x: 295.6, y: 43.5, z: -580, w: 10, h: 10, colour: '#ff3b30', picture: 'sugar-cube', yaw: -Math.PI / 2 },
  { x: 360, y: 12, z: 166, w: 5, h: 5, colour: '#39f5e0', picture: 'bird-bowl' },
  { x: 340, y: 14, z: -215, w: 7, h: 7, colour: '#9fd4ff', picture: 'ferry', yaw: -Math.PI / 2 },
  { x: 285, y: 9, z: -395, w: 4, h: 4, colour: '#4aa8ff', picture: 'anchor' },
  { x: -760, y: 10.6, z: 278, w: 2.4, h: 2.4, colour: '#ffb347', picture: 'cup' },
  { x: -618, y: 10.2, z: 520, w: 3.2, h: 2.4, colour: '#5bff8a', picture: 'boot-coat' },
  // Lantern Avenue's shop signs on the theatres' upper fronts (ground 6.5 m), between the canopies
  { x: -979.4, y: 15, z: 218, w: 2.4, h: 3.4, colour: '#ff9ad5', picture: 'ice-cream', yaw: -Math.PI / 2 },
  { x: -1015.4, y: 15, z: 206, w: 2.2, h: 4.2, colour: '#ffcf5a', picture: 'candle', yaw: Math.PI / 2 },
  // the radio mast on the west theatre's tall fly tower (street face x -1038, z 95-150, roof 76.5 m)
  { x: -1037.6, y: 58, z: 125, w: 7, h: 10, colour: '#ff6a3a', picture: 'radio-mast', yaw: Math.PI / 2 },
  // the three marquees: bulbs round coloured panels, 14 x 3.6 m, standing on the theatres' canopies
  // (canopy top 12.5 m: ground 6.5 + 6), a little proud of the canopy's front
  { x: -1015.6, y: 14.3, z: 180, w: 14, h: 3.6, colour: '#ffe2a0', colour2: '#ff3b6a', picture: 'marquee', yaw: Math.PI / 2 },
  { x: -980.4, y: 14.3, z: 250, w: 14, h: 3.6, colour: '#ffe2a0', colour2: '#3a7aff', picture: 'marquee', yaw: -Math.PI / 2 },
  { x: -1015.6, y: 14.3, z: 232, w: 14, h: 3.6, colour: '#ffe2a0', colour2: '#2fd27a', picture: 'marquee', yaw: Math.PI / 2 },
  // the El station's disc
  { x: -640, y: 13, z: -240, w: 2.6, h: 2.6, colour: '#ffd05a', picture: 'disc' },
];

/** Lumen Square, where neon never drops below 0.35 and its halos show by day. */
export function inLumenSquare(x: number, z: number) { return x > -1100 && x < -660 && Math.abs(z) < 130; }

function faceRoad(c: NyCtx, x: number, z: number): number {
  let best = Infinity, bx = x + 1, bz = z;
  for (const t of Object.values(c.tracks)) {
    for (let i = 0; i < t.n; i += 2) {
      const d = (t.x[i] - x) ** 2 + (t.z[i] - z) ** 2;
      if (d < best) { best = d; bx = t.x[i]; bz = t.z[i]; }
    }
  }
  return Math.atan2(bx - x, bz - z);
}

const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// --------------------------------------------------------------------------------------------
// the material

const VERT = /* glsl */ `
attribute vec2 aLoc; attribute vec2 aCell; attribute vec3 aCol; attribute vec3 aCol2; attribute vec4 aAnim;
varying vec2 vLoc; varying vec2 vCell; varying vec3 vCol; varying vec3 vCol2; varying vec4 vAnim;
#include <fog_pars_vertex>
void main() {
  vLoc = aLoc; vCell = aCell; vCol = aCol; vCol2 = aCol2; vAnim = aAnim;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uNyTime; uniform float uNyLights;
varying vec2 vLoc; varying vec2 vCell; varying vec3 vCol; varying vec3 vCol2; varying vec4 vAnim;
#include <fog_pars_fragment>
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
void main() {
  float t = uNyTime;
  float code = vAnim.x, seed = vAnim.y;
  vec2 cell = vCell;
  if (code > 4.5) cell.x += mod(floor(t * 4.0 + seed * 6.0), 6.0) * 0.125; // the koi: 6 frames at 4 fps
  vec2 uv = cell + (vec2(2.0) + vLoc * 124.0) / 1024.0;
  vec3 lit = texture2D(uAtlas, uv).rgb;
  vec3 dark = texture2D(uAtlas, uv - vec2(0.0, 0.5)).rgb;
  // the level: uNyLights, at least the sign's floor (0.35 in the square), with flicker
  float L = max(uNyLights, vAnim.z);
  if (vAnim.w > 0.5) {
    float drop = step(0.9, h1(floor(t * 9.0) + seed * 91.0)) * step(0.55, h1(floor(t * 0.6) + seed * 17.0));
    L *= 1.0 - drop;
  }
  float onR = 1.0, onG = 1.0;
  if (code > 0.5 && code < 1.5) {
    // the sugar cube: 12 s; the bands light one by one over 3.5 s, all lit for 8 s, 0.5 s dark
    float tc = mod(t + seed * 12.0, 12.0);
    float k = floor((1.0 - vLoc.y) * 3.0);
    onR = step(tc, 11.5);
    onG = tc < 3.5 ? step(k * 1.1667, tc) : onR;
  } else if (code < 2.5 && code > 1.5) {
    // the bird's wing flickers out for 60-120 ms every few seconds
    float T = t / 5.5 + seed;
    float e = floor(T), f = fract(T) * 5.5;
    float o = h1(e) * 4.0;
    onG = 1.0 - step(o, f) * step(f, o + 0.06 + 0.06 * h1(e + 3.0));
  } else if (code < 3.5 && code > 2.5) {
    onG = 0.55 + 0.45 * sin(t * 2.6 + seed * 6.28);
  } else if (code < 4.5 && code > 3.5) {
    // the marquee: bulbs chase in 3 phases at 6 Hz, twinkling at 2.4 Hz; the panel is steady
    vec2 q = vLoc;
    float dB = q.y, dT = 1.0 - q.y, dL = q.x, dR = 1.0 - q.x;
    float side, along;
    if (min(dB, dT) < min(dL, dR)) { side = dB < dT ? 0.0 : 2.0; along = dB < dT ? q.x : 1.0 - q.x; }
    else { side = dR < dL ? 1.0 : 3.0; along = dR < dL ? q.y : 1.0 - q.y; }
    float idx = side * 10.0 + floor(clamp((along * 128.0 - 8.0) / 11.2, 0.0, 9.99));
    float ph = mod(idx + floor(t * 6.0), 3.0);
    onR = (ph < 0.5 ? 1.0 : 0.25) * (0.85 + 0.15 * sin(t * 15.08));
  }
  vec3 litCol = (vCol * lit.r * onR + vCol2 * lit.g * onG) * 3.0;
  float litA = clamp(max(lit.r * onR, lit.g * onG) * 1.6, 0.0, 1.0);
  vec3 glass = mix(vec3(0.55, 0.57, 0.6), vCol, 0.3) * 0.5;
  float darkA = max(dark.r, dark.g);
  float a = mix(darkA, max(litA, darkA * 0.6), L);
  if (a < 0.03) discard;
  vec3 col = mix(glass, litCol / max(a, 0.05), L);
  gl_FragColor = vec4(col, a);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

// --------------------------------------------------------------------------------------------
// building the quads

interface Quad { cx: number; cy: number; cz: number; ux: number; uy: number; uz: number; vx: number; vy: number; vz: number; w: number; h: number; cell: number; col: string; col2: string; code: number; seed: number; min: number; flicker: number }

const _a = new THREE.Color(), _b = new THREE.Color();

/** The quads for a list of signs (pure; exported for the audit and the budget). */
export function neonQuads(signs: (NeonSign & { colour2?: string })[]): Quad[] {
  const out: Quad[] = [];
  signs.forEach((s, i) => {
    const seed = hash(i + s.x * 0.37 + s.z * 0.11);
    const flicker = s.flicker !== undefined ? (s.flicker ? 1 : 0) : hash(i * 3.7 + 1.3) < 0.1 ? 1 : 0;
    const min = inLumenSquare(s.x, s.z) ? 0.35 : 0;
    const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
    // right (as the viewer sees it) and up; a flat sign's "up" is its facing
    const ux = cy, uz = -sy;
    const push = (name: string, ox: number, oy: number, w: number, h: number, flat = false) => {
      const cell = Math.max(0, NEON_PICTURES.indexOf(name as (typeof NEON_PICTURES)[number]));
      out.push({
        cx: s.x + ux * ox, cy: s.y + oy, cz: s.z + uz * ox,
        ux, uy: 0, uz, vx: flat ? sy : 0, vy: flat ? 0 : 1, vz: flat ? cy : 0, w, h, cell: NEON_PICTURES.indexOf(name as (typeof NEON_PICTURES)[number]) < 0 ? 1 : cell,
        col: s.colour, col2: s.colour2 ?? s.colour, code: ANIM[name.startsWith('koi') ? 'koi' : name] ?? 0, seed, min, flicker,
      });
    };
    if (s.picture === 'underline') push('tube', 0, 0, s.w, s.h, true);
    else if (s.picture === 'blade') {
      push('frame', 0, 0, s.w, s.h);
      const icons = ['star', 'heart', 'note', 'bolt', 'cup', 'arrow', 'diamond', 'cocktail'];
      const n = Math.max(1, Math.floor(s.h / s.w));
      for (let k = 0; k < n; k++) push(icons[Math.floor(hash(i * 5.1 + k) * icons.length)], 0, -s.h / 2 + (k + 0.5) * (s.h / n), s.w * 0.8, s.w * 0.8);
    } else push(s.picture, 0, 0, s.w, s.h);
  });
  return out;
}

function quadGeometry(qs: Quad[]): THREE.BufferGeometry | null {
  if (!qs.length) return null;
  const n = qs.length * 4;
  const P = new Float32Array(n * 3), L = new Float32Array(n * 2), C = new Float32Array(n * 2);
  const A = new Float32Array(n * 3), B = new Float32Array(n * 3), M = new Float32Array(n * 4);
  const I: number[] = [];
  qs.forEach((q, k) => {
    _a.set(q.col); _b.set(q.col2);
    const u0 = (q.cell % 8) * 0.125, v0 = 1 - (Math.floor(q.cell / 8) + 1) * 0.125;
    const corners: [number, number][] = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]];
    corners.forEach(([a, b], j) => {
      const v = k * 4 + j;
      P[v * 3] = q.cx + q.ux * a * q.w + q.vx * b * q.h;
      P[v * 3 + 1] = q.cy + q.uy * a * q.w + q.vy * b * q.h;
      P[v * 3 + 2] = q.cz + q.uz * a * q.w + q.vz * b * q.h;
      L[v * 2] = a + 0.5; L[v * 2 + 1] = b + 0.5;
      C[v * 2] = u0; C[v * 2 + 1] = v0;
      A[v * 3] = _a.r; A[v * 3 + 1] = _a.g; A[v * 3 + 2] = _a.b;
      B[v * 3] = _b.r; B[v * 3 + 1] = _b.g; B[v * 3 + 2] = _b.b;
      M[v * 4] = q.code; M[v * 4 + 1] = q.seed; M[v * 4 + 2] = q.min; M[v * 4 + 3] = q.flicker;
    });
    const o = k * 4;
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(P, 3));
  g.setAttribute('aLoc', new THREE.BufferAttribute(L, 2));
  g.setAttribute('aCell', new THREE.BufferAttribute(C, 2));
  g.setAttribute('aCol', new THREE.BufferAttribute(A, 3));
  g.setAttribute('aCol2', new THREE.BufferAttribute(B, 3));
  g.setAttribute('aAnim', new THREE.BufferAttribute(M, 4));
  g.setIndex(I);
  g.computeBoundingSphere();
  return g;
}

export const neon: ArtModule = (c) => {
  // the table's signs join everyone else's
  for (const s of NEON_TABLE) {
    const sign: NeonSign & { colour2?: string } = { x: s.x, y: s.y, z: s.z, w: s.w, h: s.h, colour: s.colour, picture: s.picture, yaw: s.yaw ?? faceRoad(c, s.x, s.z), colour2: s.colour2 };
    c.neon.push(sign);
  }
  // halos and light sources: one per sign (strips get a halo every 8 m)
  for (const s of c.neon) {
    const always = inLumenSquare(s.x, s.z);
    const long = Math.max(s.w, s.h);
    if (s.picture === 'underline' || s.picture === 'tube') {
      const n = Math.max(1, Math.round(long / 8));
      const ux = Math.cos(s.yaw), uz = -Math.sin(s.yaw);
      for (let k = 0; k < n; k++) {
        const o = -long / 2 + (k + 0.5) * (long / n);
        c.glows.push({ x: s.x + ux * o, y: s.y, z: s.z + uz * o, colour: s.colour, size: 5, intensity: 0.6, kind: 'neon', always });
      }
    } else {
      c.glows.push({ x: s.x, y: s.y, z: s.z, colour: s.colour, size: long * 1.3, intensity: 0.7, kind: 'neon', always });
    }
    c.lights.push({ x: s.x, y: s.y, z: s.z, colour: s.colour, radius: Math.max(12, long * 2), gain: 1.6 });
  }
  const geo = quadGeometry(neonQuads(c.neon));
  if (!geo) return [];
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uAtlas: { value: null } }]),
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    fog: true,
  });
  mat.uniforms.uAtlas.value = neonAtlas();
  mat.uniforms.uNyTime = nyUniforms.uNyTime;
  mat.uniforms.uNyLights = nyUniforms.uNyLights;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ny-neon';
  mesh.renderOrder = 3;
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  return [extra(mesh, { dispose: () => { geo.dispose(); mat.dispose(); } })];
};
