// New York art module: screens (P4; CITY.md 7.4, LANDMARKS 3.4). Every screen in the city is one
// mesh with one ShaderMaterial and one canvas atlas (1024 x 512, painted once per page load and
// cached here for both routes). The atlas holds 8 abstract ad slots (shapes, gradients, a product
// silhouette the shader spins, a koi, a skyline), a chequer-and-bars panel and four ticker bands.
// No letters or digits anywhere. The shader picks and crossfades slots, scrolls the tickers and
// draws the gate's decorative "leaderboard" of shuffling car-colour bars, stepping time at 15 fps
// on Medium, 30 on High and Ultra, and holding a still frame on Low.
//
// Other modules (lumen.ts) register screens with `addScreen(c, ...)` before this module runs.

import * as THREE from 'three';
import { extra, nyUniforms, type ArtModule, type NyCtx } from './core';

// --------------------------------------------------------------------------------------------
// what a screen is

/** How a screen animates. */
export const SCREEN_MODE = { ads: 0, leaderboard: 1, ticker: 2, chequer: 3, skin: 4 } as const;
export type ScreenMode = (typeof SCREEN_MODE)[keyof typeof SCREEN_MODE];

export interface Screen {
  /** the screen's plan path (x, z); two points for a flat screen, more for a wrap */
  path: [number, number][];
  y0: number; y1: number;
  mode: ScreenMode;
  /** 0..1, varies the ad order, the ticker band and the phase */
  seed: number;
  /** sRGB tint (ticker and skin modes; ads and the leaderboard show the atlas colours) */
  tint?: string;
  /** brightness (default 1.6) */
  level?: number;
}

const LISTS = new WeakMap<NyCtx, Screen[]>();
/** The screens registered for this build. */
export function screenList(c: NyCtx): Screen[] {
  let l = LISTS.get(c);
  if (!l) { l = []; LISTS.set(c, l); }
  return l;
}
export function addScreen(c: NyCtx, s: Screen) { screenList(c).push(s); }

// --------------------------------------------------------------------------------------------
// the atlas: 1024 x 512. Row 0 and 1: ad slots 0-7 (256 x 192 each). Row 2 (y 384-512): the
// chequer-and-bars panel (x 0-256) and four ticker bands (x 256-1024, 32 px each).

export const ATLAS_W = 1024, ATLAS_H = 512, SLOT_W = 256, SLOT_H = 192;

type G = CanvasRenderingContext2D;

function grad(g: G, x: number, y: number, w: number, h: number, stops: string[], vertical = true) {
  const lg = vertical ? g.createLinearGradient(x, y, x, y + h) : g.createLinearGradient(x, y, x + w, y);
  stops.forEach((s, i) => lg.addColorStop(i / (stops.length - 1), s));
  g.fillStyle = lg;
  g.fillRect(x, y, w, h);
}

function circle(g: G, x: number, y: number, r: number, fill: string) {
  g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill();
}

function poly(g: G, pts: number[], fill: string) {
  g.beginPath(); g.moveTo(pts[0], pts[1]);
  for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
  g.closePath(); g.fillStyle = fill; g.fill();
}

/** A koi seen from above, head at (x, y) pointing along angle a, body bent by `bend`. */
export function drawKoi(g: G, x: number, y: number, len: number, a: number, bend: number, body: string, spot: string) {
  g.save();
  g.translate(x, y); g.rotate(a);
  const w = len * 0.22;
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-len * 0.15, -w, -len * 0.55, -w * 0.8 + bend * len * 0.1, -len * 0.8, bend * len * 0.15);
  g.bezierCurveTo(-len * 0.55, w * 0.8 + bend * len * 0.1, -len * 0.15, w, 0, 0);
  g.fillStyle = body; g.fill();
  // tail
  const tx = -len * 0.8, ty = bend * len * 0.15;
  poly(g, [tx, ty, tx - len * 0.22, ty - w * 0.9 + bend * len * 0.12, tx - len * 0.16, ty + bend * len * 0.05, tx - len * 0.22, ty + w * 0.9 + bend * len * 0.12], body);
  // fins
  poly(g, [-len * 0.25, -w * 0.7, -len * 0.38, -w * 1.5, -len * 0.4, -w * 0.6], body);
  poly(g, [-len * 0.25, w * 0.7, -len * 0.38, w * 1.5, -len * 0.4, w * 0.6], body);
  // spots
  circle(g, -len * 0.2, -w * 0.15, w * 0.35, spot);
  circle(g, -len * 0.45, w * 0.1 + bend * len * 0.04, w * 0.28, spot);
  g.restore();
}

function paintSlot(g: G, k: number) {
  const x = (k % 4) * SLOT_W, y = Math.floor(k / 4) * SLOT_H, w = SLOT_W, h = SLOT_H;
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  switch (k) {
    case 0: { // a sunset fizz: gradient, a sun, rising bubbles, diagonal stripes
      grad(g, x, y, w, h, ['#ff3d7f', '#ff8a3d', '#ffd23a']);
      circle(g, x + w * 0.68, y + h * 0.42, 52, '#fff3c4');
      g.fillStyle = 'rgba(120,20,80,0.35)';
      for (let i = -4; i < 10; i++) poly(g, [x + i * 34, y + h, x + i * 34 + 16, y + h, x + i * 34 + 76, y + h * 0.55, x + i * 34 + 60, y + h * 0.55], 'rgba(120,20,80,0.35)');
      for (let i = 0; i < 14; i++) circle(g, x + 20 + ((i * 47) % 200), y + 20 + ((i * 71) % 150), 4 + (i % 4) * 2, 'rgba(255,255,255,0.7)');
      break;
    }
    case 1: { // shapes on teal
      grad(g, x, y, w, h, ['#063b4a', '#0c7a7a']);
      poly(g, [x + 30, y + 160, x + 100, y + 30, x + 170, y + 160], '#ffd23a');
      circle(g, x + 180, y + 80, 46, '#ff5fa8');
      g.fillStyle = '#b6ff3a'; g.fillRect(x + 120, y + 110, 70, 50);
      g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.beginPath(); g.arc(x + 70, y + 60, 30, 0, Math.PI * 1.5); g.stroke();
      break;
    }
    case 2: { // the koi in a dark pool with ripples
      grad(g, x, y, w, h, ['#041a3a', '#08306a']);
      g.strokeStyle = 'rgba(120,200,255,0.35)'; g.lineWidth = 3;
      for (let r = 20; r < 200; r += 26) { g.beginPath(); g.arc(x + 70, y + 140, r, 0, Math.PI * 2); g.stroke(); }
      drawKoi(g, x + 190, y + 70, 150, Math.PI * 0.85, 0.4, '#ff6a2a', '#fff4e8');
      drawKoi(g, x + 80, y + 150, 80, -Math.PI * 0.1, -0.3, '#fff4e8', '#ff3b30');
      break;
    }
    case 3: { // the product: a silhouette on a vertical gradient (the shader spins it about x = 0.5)
      grad(g, x, y, w, h, ['#1a0b40', '#5a1aa0', '#ff5fa8']);
      const cx = x + w / 2;
      // a bottle: body, shoulders, neck, cap
      g.fillStyle = '#e8f8ff';
      g.beginPath();
      g.moveTo(cx - 30, y + 176); g.lineTo(cx - 30, y + 84);
      g.quadraticCurveTo(cx - 30, y + 62, cx - 12, y + 52); g.lineTo(cx - 10, y + 24);
      g.lineTo(cx + 10, y + 24); g.lineTo(cx + 12, y + 52);
      g.quadraticCurveTo(cx + 30, y + 62, cx + 30, y + 84); g.lineTo(cx + 30, y + 176); g.closePath(); g.fill();
      g.fillStyle = '#33e1ff'; g.fillRect(cx - 30, y + 104, 60, 34);
      g.fillStyle = '#ff3b30'; g.fillRect(cx - 11, y + 16, 22, 10);
      break;
    }
    case 4: { // pop-art target
      grad(g, x, y, w, h, ['#ffd23a', '#ff9a3a']);
      const cols = ['#ff3b30', '#ffffff', '#2a5cff', '#ffffff', '#ff3b30'];
      cols.forEach((col, i) => circle(g, x + w * 0.38, y + h / 2, 84 - i * 17, col));
      for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) circle(g, x + 180 + i * 12, y + 30 + j * 30, 4, '#1a1a1a');
      break;
    }
    case 5: { // a speeding car silhouette with speed lines (generic, no livery)
      grad(g, x, y, w, h, ['#0a0a1e', '#232a5a']);
      g.fillStyle = '#7a8cff';
      for (let i = 0; i < 9; i++) g.fillRect(x, y + 40 + i * 14, 40 + ((i * 53) % 120), 4);
      g.fillStyle = '#ffffff';
      g.beginPath();
      g.moveTo(x + 60, y + 130); g.lineTo(x + 74, y + 108); g.lineTo(x + 120, y + 100); g.lineTo(x + 150, y + 82);
      g.lineTo(x + 196, y + 84); g.lineTo(x + 228, y + 106); g.lineTo(x + 240, y + 130); g.closePath(); g.fill();
      circle(g, x + 96, y + 132, 14, '#111'); circle(g, x + 206, y + 132, 14, '#111');
      circle(g, x + 96, y + 132, 6, '#aaa'); circle(g, x + 206, y + 132, 6, '#aaa');
      break;
    }
    case 6: { // colour blocks
      g.fillStyle = '#f4efe2'; g.fillRect(x, y, w, h);
      const blocks: [number, number, number, number, string][] = [[0, 0, 90, 110, '#ff3b30'], [96, 0, 160, 60, '#2a5cff'], [96, 66, 70, 126, '#ffd23a'], [172, 66, 84, 50, '#111'], [0, 116, 90, 76, '#33e1ff'], [172, 122, 84, 70, '#ff5fa8']];
      for (const [bx, by, bw, bh, col] of blocks) { g.fillStyle = col; g.fillRect(x + bx, y + by, bw, bh); }
      break;
    }
    default: { // a night skyline with a moon and stars
      grad(g, x, y, w, h, ['#02040e', '#122458', '#3a2a6a']);
      circle(g, x + 190, y + 50, 26, '#fff4d6');
      for (let i = 0; i < 30; i++) circle(g, x + ((i * 89) % 256), y + ((i * 37) % 110), 1.6, '#ffffff');
      let bx = x;
      for (let i = 0; bx < x + w; i++) {
        const bw = 16 + ((i * 29) % 26), bh = 40 + ((i * 61) % 100);
        g.fillStyle = '#05060c'; g.fillRect(bx, y + h - bh, bw - 2, bh);
        g.fillStyle = '#ffcf5a';
        for (let wy = y + h - bh + 6; wy < y + h - 6; wy += 9) for (let wx = bx + 3; wx < bx + bw - 6; wx += 6) if (((wx * 7 + wy * 13) | 0) % 5 === 0) g.fillRect(wx, wy, 2, 3);
        bx += bw;
      }
    }
  }
  g.restore();
}

function paintBottom(g: G) {
  const y = 384;
  // the chequer-and-bars panel: a chequer flag band over colour bars
  for (let i = 0; i < 32; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? '#ffffff' : '#111111'; g.fillRect(i * 8, y + j * 8, 8, 8); }
  const bars = ['#ffffff', '#ffd23a', '#33e1ff', '#5bff8a', '#ff5fa8', '#ff3b30', '#2a5cff', '#111111'];
  bars.forEach((col, i) => { g.fillStyle = col; g.fillRect(i * 32, y + 32, 32, 96); });
  // ticker bands (x 256-1024), drawn in white and greys so the shader can tint them
  const x0 = 256, W = 768;
  g.fillStyle = '#000'; g.fillRect(x0, y, W, 128);
  // band 0: chevrons
  for (let i = 0; i < W / 32; i++) poly(g, [x0 + i * 32, y + 4, x0 + i * 32 + 14, y + 4, x0 + i * 32 + 28, y + 16, x0 + i * 32 + 14, y + 28, x0 + i * 32, y + 28, x0 + i * 32 + 14, y + 16], '#ffffff');
  // band 1: blocks and dashes (a dot-dash rhythm, no glyphs)
  let bx = x0;
  for (let i = 0; bx < x0 + W - 8; i++) { const bw = [8, 24, 8, 8, 40, 16][i % 6]; g.fillStyle = i % 3 === 2 ? '#888' : '#fff'; g.fillRect(bx, y + 32 + 10, bw, 12); bx += bw + 10; }
  // band 2: a wave
  g.strokeStyle = '#ffffff'; g.lineWidth = 5; g.beginPath();
  for (let i = 0; i <= W; i += 4) { const yy = y + 64 + 16 + Math.sin((i / W) * Math.PI * 12) * 9; if (i) g.lineTo(x0 + i, yy); else g.moveTo(x0 + i, yy); }
  g.stroke();
  // band 3: dots in pairs and diamonds
  for (let i = 0; i < W / 24; i++) {
    if (i % 4 === 3) poly(g, [x0 + i * 24 + 12, y + 100, x0 + i * 24 + 22, y + 112, x0 + i * 24 + 12, y + 124, x0 + i * 24 + 2, y + 112], '#fff');
    else circle(g, x0 + i * 24 + 12, y + 112, 6, i % 2 ? '#fff' : '#aaa');
  }
}

let ATLAS: THREE.CanvasTexture | null = null;
/** The screen atlas, painted on first use and kept for the page's life (never disposed). */
export function screenAtlas(): THREE.CanvasTexture {
  if (ATLAS) return ATLAS;
  const cv = document.createElement('canvas');
  cv.width = ATLAS_W; cv.height = ATLAS_H;
  const g = cv.getContext('2d')!;
  for (let k = 0; k < 8; k++) paintSlot(g, k);
  paintBottom(g);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  ATLAS = t;
  return t;
}

// --------------------------------------------------------------------------------------------
// the material

const VERT = /* glsl */ `
attribute vec2 aLoc;
attribute vec4 aScr;
attribute vec2 aSize;
attribute vec3 aTint;
varying vec2 vLoc; varying vec4 vScr; varying vec2 vSize; varying vec3 vTint;
#include <fog_pars_vertex>
void main() {
  vLoc = aLoc; vScr = aScr; vSize = aSize; vTint = aTint;
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;

const FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uNyTime;
uniform float uFps;
varying vec2 vLoc; varying vec4 vScr; varying vec2 vSize; varying vec3 vTint;
#include <fog_pars_fragment>
float h1(float n) { return fract(sin(n * 12.9898) * 43758.5453); }
// atlas lookups: slot k (0-7) at local uv
vec3 slot(float k, vec2 u) {
  vec2 o = vec2(mod(k, 4.0) * 256.0, floor(k / 4.0) * 192.0);
  vec2 px = o + vec2(1.0) + u * vec2(254.0, 190.0);
  return texture2D(uAtlas, vec2(px.x / 1024.0, 1.0 - px.y / 512.0)).rgb;
}
vec3 bottom(vec2 px) { return texture2D(uAtlas, vec2(px.x / 1024.0, 1.0 - px.y / 512.0)).rgb; }
vec3 ad(float k, vec2 u, float t) {
  if (k > 2.5 && k < 3.5) {
    // the product spins about its vertical axis: squeeze u by cos, darken the far side
    float c = cos(t * 1.3);
    float uu = 0.5 + (u.x - 0.5) / max(abs(c), 0.04);
    vec3 bg = slot(3.0, vec2(0.02, u.y));
    if (uu < 0.0 || uu > 1.0) return bg;
    vec3 fg = slot(3.0, vec2(uu, u.y));
    return mix(bg, fg, c > 0.0 ? 1.0 : 0.55);
  }
  // a slow pan and zoom
  vec2 v = 0.5 + (u - 0.5) * (0.92 + 0.04 * sin(t * 0.21 + k)) + vec2(0.02 * sin(t * 0.13 + k * 2.0), 0.0);
  return slot(k, clamp(v, 0.0, 1.0));
}
void main() {
  float t = uFps > 0.0 ? floor(uNyTime * uFps) / uFps : 37.0;
  float mode = vScr.x, seed = vScr.y, level = vScr.z;
  vec2 u = vLoc;
  vec3 col;
  if (mode < 0.5) {
    // ads: tall or wide faces are tiled into panels near the slots' 4:3 so no ad is stretched
    // (the gate's wrap is 3 ads stacked), each panel with its own slot and phase, split by a dark
    // 0.5 m mullion; a slot every 9 s per panel, crossfading over 0.6 s
    float rows = max(1.0, floor(vSize.y * 1.333 / max(vSize.x, 0.01) + 0.5));
    float cols = max(1.0, floor(vSize.x / max(vSize.y / rows * 1.333, 0.01) + 0.5));
    vec2 g = u * vec2(cols, rows);
    vec2 pid = floor(min(g, vec2(cols, rows) - 0.001));
    vec2 pu = g - pid;
    vec2 pm = pu * vSize / vec2(cols, rows);
    vec2 pw = vSize / vec2(cols, rows);
    float gap = (rows > 1.0 || cols > 1.0) ? (1.0 - step(0.25, pm.x) * step(pm.x, pw.x - 0.25) * step(0.25, pm.y) * step(pm.y, pw.y - 0.25)) : 0.0;
    float ps = fract(seed + pid.y * 0.377 + pid.x * 0.613);
    float T = t + ps * 97.0;
    float e = floor(T / 9.0), f = fract(T / 9.0) * 9.0;
    float a = floor(h1(e + ps * 13.0) * 8.0), b = floor(h1(e - 1.0 + ps * 13.0) * 8.0);
    col = mix(ad(b, pu, t), ad(a, pu, t), smoothstep(0.0, 0.6, f));
    col = mix(col, vec3(0.015, 0.018, 0.025), gap);
  } else if (mode < 1.5) {
    // the leaderboard: a chequer header, then eight car-colour bars that shuffle every 3 s
    if (u.y > 0.88) {
      col = bottom(vec2(mod(u.x * vSize.x / vSize.y * 0.12 * 256.0, 256.0), 384.0 + (1.0 - u.y) / 0.12 * 31.0));
    } else {
      float rows = 8.0;
      float r = floor((0.88 - u.y) / 0.88 * rows);
      float fy = fract((0.88 - u.y) / 0.88 * rows);
      float e = floor((t + seed * 7.0) / 3.0);
      float A = 1.0 + 2.0 * floor(h1(e * 1.7 + 3.0) * 4.0); // odd: a permutation of 8
      float B = floor(h1(e * 2.3 + 5.0) * 8.0);
      float car = mod(r * A + B, 8.0);
      vec3 cc = bottom(vec2(car * 32.0 + 16.0, 384.0 + 80.0));
      float len = 0.95 - r * 0.075 - 0.05 * h1(car + e);
      float bar = step(0.12, fy) * step(fy, 0.88);
      float chip = step(0.03, u.x) * step(u.x, 0.11);
      float body = step(0.15, u.x) * step(u.x, 0.15 + len * 0.8);
      col = mix(vec3(0.02, 0.03, 0.06), cc, bar * max(chip * 0.85, body));
      col += vec3(0.15) * bar * chip * step(0.5, h1(r + e));
    }
  } else if (mode < 2.5) {
    // tickers: one of four bands, scrolled, tinted
    float band = floor(seed * 4.0);
    float rep = vSize.x / max(vSize.y, 0.01) / 24.0;
    float x = fract(u.x * rep * 0.999 + t * 0.06 * (1.0 + seed));
    vec3 s = bottom(vec2(257.0 + x * 766.0, 384.0 + band * 32.0 + 1.0 + (1.0 - u.y) * 30.0));
    col = vTint * (0.08 + s.r);
  } else if (mode < 3.5) {
    // the chequer-and-bars panel, bars sliding
    vec2 v = vec2(fract(u.x + t * 0.05), u.y);
    col = bottom(vec2(1.0 + v.x * 254.0, 384.0 + 1.0 + (1.0 - v.y) * 126.0));
  } else {
    // LED skin: faint scanning gradient lines in the tint
    float w = sin((u.y * vSize.y * 0.12 - t * 0.8) + seed * 6.28) * 0.5 + 0.5;
    float v2 = sin((u.x * vSize.x * 0.05 + t * 0.35) + seed * 3.0) * 0.5 + 0.5;
    col = vTint * (0.08 + 0.32 * pow(w, 6.0) + 0.12 * v2);
  }
  // LED pixel grid (0.25 m pitch) and a little scanline
  vec2 led = fract(u * vSize / 0.25);
  // (faded out where a cell is under about two pixels, so distant screens don't moire)
  vec2 cellPx = fwidth(u * vSize / 0.25);
  float near = 1.0 - smoothstep(0.25, 0.5, max(cellPx.x, cellPx.y));
  float ledDot = 1.0 - near * 0.22 * (1.0 - step(0.18, led.x) * step(0.18, led.y));
  gl_FragColor = vec4(col * level * ledDot, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** Frames a second by preset: still on Low. */
export function screenFps(name: string) { return name === 'low' ? 0 : name === 'medium' ? 15 : 30; }

// --------------------------------------------------------------------------------------------
// the mesh

const _t = new THREE.Color();

/** All the registered screens as one geometry (null when there are none). Pure geometry. */
export function screenGeometry(list: Screen[]): THREE.BufferGeometry | null {
  const P: number[] = [], L: number[] = [], S: number[] = [], Z: number[] = [], T: number[] = [], I: number[] = [];
  for (const s of list) {
    const lens = [0];
    for (let i = 1; i < s.path.length; i++) lens.push(lens[i - 1] + Math.hypot(s.path[i][0] - s.path[i - 1][0], s.path[i][1] - s.path[i - 1][1]));
    const total = lens[lens.length - 1] || 1;
    _t.set(s.tint ?? '#ffffff');
    const base = P.length / 3;
    for (let i = 0; i < s.path.length; i++) {
      for (const [y, v] of [[s.y0, 0], [s.y1, 1]] as const) {
        P.push(s.path[i][0], y, s.path[i][1]);
        L.push(lens[i] / total, v);
        S.push(s.mode, s.seed, s.level ?? 1.6, 0);
        Z.push(total, s.y1 - s.y0);
        T.push(_t.r, _t.g, _t.b);
      }
    }
    for (let i = 0; i + 1 < s.path.length; i++) {
      const a = base + i * 2;
      I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
    }
  }
  if (!I.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('aLoc', new THREE.Float32BufferAttribute(L, 2));
  g.setAttribute('aScr', new THREE.Float32BufferAttribute(S, 4));
  g.setAttribute('aSize', new THREE.Float32BufferAttribute(Z, 2));
  g.setAttribute('aTint', new THREE.Float32BufferAttribute(T, 3));
  g.setIndex(I);
  g.computeBoundingSphere();
  return g;
}

/** The screens' light sources (CITY.md 7.4): north, south, the gate's towers, north-east, south-east. */
export const SCREEN_LIGHTS: [number, number, number, string][] = [
  [-910, 40, -76, '#b6ff3a'], [-900, 40, 76, '#ffd23a'], [-690, 60, -24, '#33e1ff'],
  [-690, 60, 24, '#ffffff'], [-800, 35, -80, '#ff5fa8'], [-790, 35, 80, '#7a8cff'],
];

export const screens: ArtModule = (c) => {
  for (const [x, y, z, colour] of SCREEN_LIGHTS) {
    c.lights.push({ x, y, z, colour, radius: 60, gain: 1.2 });
    c.glows.push({ x, y, z, colour, size: 26, intensity: 0.3, always: true, kind: 'screen' });
  }
  const list = screenList(c);
  const geo = screenGeometry(list);
  if (!geo) return [];
  const mat = new THREE.ShaderMaterial({
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uAtlas: { value: null }, uFps: { value: screenFps(c.preset.name) } }]),
    vertexShader: VERT,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
    fog: true,
  });
  // share the atlas and the clock (merge clones uniform values, so set them after)
  mat.uniforms.uAtlas.value = screenAtlas();
  mat.uniforms.uNyTime = nyUniforms.uNyTime;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ny-screens';
  mesh.matrixAutoUpdate = false;
  mesh.updateMatrix();
  mesh.frustumCulled = true;
  return [extra(mesh, { dispose: () => { geo.dispose(); mat.dispose(); } })];
};
