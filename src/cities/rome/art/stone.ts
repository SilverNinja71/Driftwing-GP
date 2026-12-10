// Rome's one stone material (CITY.md 3.1, LANDMARKS 1.1-1.4): a MeshStandardMaterial over a 1024²
// canvas atlas of 16 cells of 256 px, painted at load (no files, no lettering). Per vertex:
//   uv     in cell units (metres / the cell's tile, or bays and tiers for the painted bay cells)
//   color  the tint (linear), multiplied over the atlas
//   aCell  which atlas cell (0..15, see CELLS)
//   aRM    roughness and metalness
//   aGlow  the night floodlight weight (LANDMARKS 1.4)
// Night: emissive = (1 - atlas.a) × warm lamp + aGlow × flood × (0.3 + 0.7 × albedo), both × uLights.
// The atlas's alpha is the lit-window mask (1 = solid, lower = lit pane or lit arcade hole).

import * as THREE from 'three';
import { mulberry32 } from '../../../core/rng';
import { worldUniforms } from '../../../world/terrainMesh';

/** The frozen atlas cells, by name (LANDMARKS 1.2). */
export const CELLS = {
  trav: 0, travPit: 1, brick: 2, tuff: 3, marble: 4, stucco: 5, tiles: 6, rustic: 7,
  arcade: 8, arcadeBrick: 9, attic: 10, window: 11, coffer: 12, frieze: 13, cavea: 14, white: 15,
} as const;
export type CellName = keyof typeof CELLS;
export const CELL_NAMES = Object.keys(CELLS) as CellName[];

/** What each cell averages to (sRGB). Stucco is grey: it takes its colour from the tint. */
export const CELL_MEAN: Record<CellName, string> = {
  trav: '#E8DCC4', travPit: '#D9CBB0', brick: '#B5653A', tuff: '#A88B6A', marble: '#F4F1EA', stucco: '#CCCCCC',
  tiles: '#B8643A', rustic: '#CFC0A0', arcade: '#A89A80', arcadeBrick: '#8F5A3C', attic: '#DDD0B4', window: '#C9A070',
  coffer: '#C8B896', frieze: '#D8CBB0', cavea: '#A07454', white: '#FFFFFF',
};

/** Metres one repetition of a cell covers [across, up]; the bay cells give a typical bay (a builder that
 *  maps a bay exactly sets its own uv, see geo.ts planarUv). */
export const CELL_TILE: Record<CellName, [number, number]> = {
  trav: [2, 2], travPit: [2, 2], brick: [2, 2], tuff: [2, 2], marble: [3, 3], stucco: [4, 4], tiles: [2, 2],
  rustic: [2.4, 1.2], arcade: [6.6, 11.8], arcadeBrick: [7, 10], attic: [6.6, 14], window: [3.6, 4.2],
  coffer: [3, 3], frieze: [2, 1.25], cavea: [6.8, 10], white: [4, 4],
};

/** The prototype's colour names (lm/geo.ts CELL, sRGB): its previews' flat colours. */
export const PROTO_COLOUR: Record<string, string> = {
  trav: '#e3d6bb', travPit: '#d9cbb0', travDark: '#b9a98c', brick: '#b5653a', brickDark: '#8a4a2c', tuff: '#a88b6a',
  marble: '#f2eee6', stucco: '#d9a441', tiles: '#b8643a', bronze: '#4f4636', gilt: '#c9a24a', granite: '#8a6a60',
  granGrey: '#77787a', arcade: '#a89a80', arcadeBrick: '#8f5a3c', window: '#c9a070', coffer: '#c8b896', rustic: '#cfc0a0',
  frieze: '#d8cbb0', dark: '#3a332c', black: '#16130f', water: '#4e6a5a', iron: '#2f3532', ironGreen: '#3d4a40',
  timber: '#7a5434', cloth: '#8e1f22', gold: '#d9a441', canvas: '#e8ddc4', green: '#3e5a2f', greenDark: '#2c4222',
  bark: '#6a5240', earth: '#a8865c', sand: '#c9b48a', lamp: '#ffd9a0', glass: '#2a3138', white: '#f4f1ea', lead: '#6e7378',
  cavea: '#a07454', hypo: '#5a4434', attic: '#ddd0b4', stairs: '#e6e1d6', drum: '#e8dcc4', facade: '#e6d9bc',
};

/** Prototype names that aren't cells, mapped onto one (LANDMARKS 1.2's last paragraph); anything else
 *  not a cell goes to `white` tinted with its prototype colour. */
const ONTO: Record<string, CellName> = {
  travDark: 'trav', drum: 'trav', facade: 'trav', brickDark: 'brick', hypo: 'brick', stairs: 'marble', lead: 'tiles',
};

const _a = new THREE.Color(), _b = new THREE.Color();
/** The cell for a cell or prototype colour name; `out` gets the colour factor (linear) that, times the
 *  cell's atlas, gives the prototype's colour (1,1,1 for a real cell). */
export function cellFor(name: string, out: THREE.Color): number {
  if (name in CELLS) { out.setRGB(1, 1, 1); return CELLS[name as CellName]; }
  const cell = ONTO[name] ?? 'white';
  _a.set(PROTO_COLOUR[name] ?? '#ff00ff');
  _b.set(CELL_MEAN[cell]);
  out.setRGB(_a.r / Math.max(1e-3, _b.r), _a.g / Math.max(1e-3, _b.g), _a.b / Math.max(1e-3, _b.b));
  return CELLS[cell];
}

/** Roughness and metalness by colour name (LANDMARKS 1.1 item 2). */
export function rmFor(name: string): [number, number] {
  switch (name) {
    case 'bronze': return [0.45, 0.7];
    case 'gilt': case 'gold': return [0.3, 0.9];
    case 'water': return [0.08, 0];
    case 'cloth': case 'canvas': return [0.95, 0];
    default: return [0.88, 0];
  }
}

// ---------- the atlas ----------

export const ATLAS_SIZE = 1024;
export const CELL_PX = 256;

type G = CanvasRenderingContext2D;
type Rnd = () => number;
const S = CELL_PX;

function speck(g: G, r: Rnd, n: number, cols: string[], s0: number, s1: number, alpha = 1) {
  g.globalAlpha = alpha;
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[(r() * cols.length) | 0];
    const s = s0 + r() * (s1 - s0);
    g.fillRect(r() * S, r() * S, s, s);
  }
  g.globalAlpha = 1;
}
/** courses of blocks: `rows` rows, block length `len` px, joints `j` px of colour `jc`; per-block tone jitter */
function courses(g: G, r: Rnd, rows: number, len: number, j: number, jc: string, tones: string[], jitter = 0.08) {
  const h = S / rows;
  for (let y = 0; y < rows; y++) {
    const off = (y % 2) * len * 0.5;
    for (let x = -len; x < S + len; x += len) {
      g.fillStyle = tones[(r() * tones.length) | 0];
      g.globalAlpha = 1 - r() * jitter;
      g.fillRect(x + off, y * h, len, h);
    }
    g.globalAlpha = 1;
    g.fillStyle = jc;
    g.fillRect(0, y * h, S, j);
    for (let x = -len; x < S + len; x += len) g.fillRect(x + off, y * h, j, h);
  }
}
function streaks(g: G, r: Rnd, n: number, col: string, alpha: number) {
  g.globalAlpha = alpha;
  g.fillStyle = col;
  for (let i = 0; i < n; i++) g.fillRect(r() * S, r() * S * 0.5, 2 + r() * 5, S * (0.3 + r() * 0.7));
  g.globalAlpha = 1;
}
function arch(g: G, x0: number, x1: number, yTop: number, yBot: number) {
  const rr = (x1 - x0) / 2, cx = (x0 + x1) / 2, cy = yTop + rr;
  g.beginPath();
  g.moveTo(x0, yBot);
  g.lineTo(x0, cy);
  g.arc(cx, cy, rr, Math.PI, 0);
  g.lineTo(x1, yBot);
  g.closePath();
}
/** cut a lit mask into the alpha: clear, then paint the colour at alpha `a` (1 - a is the night glow) */
function lit(g: G, shape: () => void, col: string, a: number) {
  g.save();
  shape();
  g.clip();
  g.clearRect(0, 0, S, S);
  g.globalAlpha = a;
  g.fillStyle = col;
  g.fillRect(0, 0, S, S);
  g.restore();
}

const PAINT: Record<CellName, (g: G, r: Rnd) => void> = {
  trav(g, r) {
    courses(g, r, 3, 128, 2, '#c9bb9c', ['#eadfc8', '#e6d8bd', '#ece2cc', '#e2d4b8']);
    streaks(g, r, 10, '#c8a874', 0.18);
    speck(g, r, 900, ['#bfae8c', '#a8987a', '#f4ecdc'], 1, 3, 0.5);
  },
  travPit(g, r) {
    courses(g, r, 3, 128, 3, '#a8977a', ['#dccfb4', '#d6c7aa', '#d9ccb2']);
    g.fillStyle = '#3e342a';
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
      g.beginPath();
      g.arc(x * 128 + (y % 2) * 64 + r() * 6, y * 85.3 + 4 + r() * 4, 5 + r() * 5, 0, Math.PI * 2);
      g.fill();
    }
    speck(g, r, 700, ['#7a6a55', '#4a4036', '#e6dac2'], 1, 4, 0.45);
    streaks(g, r, 8, '#5a5045', 0.12);
  },
  brick(g, r) {
    g.fillStyle = '#c4ae90';
    g.fillRect(0, 0, S, S);
    const rows = 20, h = S / rows;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * 16;
      for (let x = -32; x < S; x += 32) {
        g.fillStyle = ['#b0603a', '#a85a34', '#bc6c42', '#9e5232'][(r() * 4) | 0];
        g.fillRect(x + off + 1.5, y * h + 2.6, 29, h - 3.6);
      }
    }
    g.fillStyle = '#2a1e16';
    for (let i = 0; i < 3; i++) g.fillRect(r() * 230, r() * 230, 12, 10);
    speck(g, r, 500, ['#7a4028', '#d8a080'], 1, 3, 0.35);
  },
  tuff(g, r) {
    g.fillStyle = '#8d7458';
    g.fillRect(0, 0, S, S);
    g.save();
    g.translate(S / 2, S / 2);
    g.rotate(Math.PI / 4);
    const c = S / 6;
    for (let y = -6; y < 6; y++) for (let x = -6; x < 6; x++) {
      g.fillStyle = ['#ad9070', '#a6896a', '#b29676'][(r() * 3) | 0];
      g.fillRect(x * c + 2, y * c + 2, c - 4, c - 4);
    }
    g.restore();
    speck(g, r, 600, ['#6e5a44', '#c4aa88'], 1, 3, 0.4);
  },
  marble(g, r) {
    g.fillStyle = '#f5f2ec';
    g.fillRect(0, 0, S, S);
    g.strokeStyle = '#c8c2b6';
    g.globalAlpha = 0.35;
    for (let i = 0; i < 7; i++) {
      g.lineWidth = 0.6 + r() * 1.4;
      g.beginPath();
      g.moveTo(r() * S, 0);
      g.bezierCurveTo(r() * S, S * 0.33, r() * S, S * 0.66, r() * S, S);
      g.stroke();
    }
    g.globalAlpha = 1;
    const gr = g.createLinearGradient(0, S * 0.8, 0, S);
    gr.addColorStop(0, 'rgba(120,110,95,0)');
    gr.addColorStop(1, 'rgba(120,110,95,0.18)');
    g.fillStyle = gr;
    g.fillRect(0, S * 0.8, S, S * 0.2);
  },
  stucco(g, r) {
    g.fillStyle = '#cccccc';
    g.fillRect(0, 0, S, S);
    for (let i = 0; i < 9; i++) {
      g.fillStyle = r() < 0.5 ? '#b8b8b8' : '#dadada';
      g.globalAlpha = 0.5;
      g.beginPath();
      g.ellipse(r() * S, r() * S, 10 + r() * 30, 8 + r() * 20, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
    streaks(g, r, 12, '#9a9a9a', 0.14);
    speck(g, r, 600, ['#bdbdbd', '#e0e0e0'], 1, 3, 0.5);
  },
  tiles(g, r) {
    g.fillStyle = '#7e3c22';
    g.fillRect(0, 0, S, S);
    const rows = 4, cols = 8, h = S / rows, w = S / cols;
    for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
      const gr = g.createLinearGradient(x * w, 0, x * w + w, 0);
      const base = ['#c06a3e', '#b8643a', '#c8743c', '#a85a34'][(r() * 4) | 0];
      gr.addColorStop(0, '#8a4428');
      gr.addColorStop(0.5, base);
      gr.addColorStop(1, '#8a4428');
      g.fillStyle = gr;
      g.fillRect(x * w + 2, y * h + 3, w - 4, h - 3);
    }
    speck(g, r, 400, ['#5a3020', '#e09a70'], 1, 3, 0.35);
  },
  rustic(g, r) {
    g.fillStyle = '#5e5442';
    g.fillRect(0, 0, S, S);
    for (let y = 0; y < 2; y++) for (let x = -1; x < 2; x++) {
      const bx = x * 128 + (y % 2) * 64 + 6, by = y * 128 + 6;
      g.fillStyle = '#e0d4b8';
      g.fillRect(bx, by, 116, 116);
      g.fillStyle = ['#cfc0a0', '#c8b898', '#d4c6a8'][(r() * 3) | 0];
      g.fillRect(bx + 6, by + 6, 104, 104);
    }
    speck(g, r, 700, ['#a89878', '#e8dcc4', '#8a7c62'], 1, 4, 0.45);
  },
  arcade(g, r) {
    g.fillStyle = '#b0a286';
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#c4b698';
    g.fillRect(0, 0, 28, S);
    g.fillRect(S - 28, 0, 28, S);
    g.fillStyle = '#d0c2a4';
    g.fillRect(0, 0, S, 14);
    g.fillRect(36, 118, S - 72, 8);
    lit(g, () => arch(g, 56, 200, 50, S), '#1a1612', 0.25);
    g.fillStyle = '#5a4a3a';
    g.globalAlpha = 0.6;
    g.fillRect(72, 200, 112, 56);
    g.globalAlpha = 1;
    speck(g, r, 500, ['#8a7c64', '#d8ccb0'], 1, 3, 0.4);
  },
  arcadeBrick(g, r) {
    g.fillStyle = '#9a6040';
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#b58a6a';
    for (let y = 0; y < S; y += 9) g.fillRect(0, y, S, 2);
    g.fillStyle = '#7a4830';
    arch(g, 44, 212, 40, S);
    g.fill();
    g.fillStyle = '#1e1612';
    arch(g, 52, 204, 48, S);
    g.fill();
    speck(g, r, 400, ['#6a3a24', '#c09070'], 1, 3, 0.35);
  },
  attic(g, r) {
    g.fillStyle = '#dccfb2';
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#e8dcc4';
    g.fillRect(0, 0, 22, S);
    g.fillRect(S - 22, 0, 22, S);
    g.fillStyle = '#ccbea0';
    g.fillRect(0, 0, S, 18);
    g.fillRect(0, 26, 22, 18);
    g.fillRect(S - 22, 26, 22, 18);
    g.fillStyle = '#2a241e';
    g.fillRect(104, 92, 48, 64);
    g.fillStyle = '#b8aa8c';
    for (const x of [52, 124, 196]) g.fillRect(x, 0, 10, 26);
    speck(g, r, 500, ['#b0a284', '#efe6d2'], 1, 3, 0.4);
  },
  window(g, r) {
    g.fillStyle = '#c9a070';
    g.fillRect(0, 0, S, S);
    speck(g, r, 400, ['#b48a5c', '#dab488'], 1, 3, 0.4);
    g.fillStyle = '#eadfc8';
    g.fillRect(70, 40, 116, 176);
    g.fillRect(60, 214, 136, 12);
    g.fillStyle = '#3d5a3a';
    g.fillRect(36, 48, 40, 160);
    g.fillRect(180, 48, 40, 160);
    g.fillStyle = '#2f4a2e';
    for (let y = 54; y < 204; y += 10) { g.fillRect(40, y, 32, 3); g.fillRect(184, y, 32, 3); }
    lit(g, () => { g.beginPath(); g.rect(80, 50, 96, 156); }, '#22201c', 0.3);
    g.fillStyle = '#eadfc8';
    g.fillRect(126, 50, 4, 156);
    g.fillRect(80, 120, 96, 4);
  },
  coffer(g, r) {
    g.fillStyle = '#b8a886';
    g.fillRect(0, 0, S, S);
    const c = S / 3;
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
      g.fillStyle = '#d0c09e';
      g.fillRect(x * c + 8, y * c + 8, c - 16, c - 16);
      g.fillStyle = '#a89676';
      g.fillRect(x * c + 18, y * c + 18, c - 36, c - 36);
      g.fillStyle = '#e0d2b2';
      g.beginPath();
      g.arc(x * c + c / 2, y * c + c / 2, 9, 0, Math.PI * 2);
      g.fill();
    }
    speck(g, r, 300, ['#988868', '#e0d4b8'], 1, 2, 0.35);
  },
  frieze(g, r) {
    g.fillStyle = '#d8cbb0';
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#e6dac2';
    g.fillRect(0, 0, S, 10);
    g.fillRect(0, S / 2 - 5, S, 10);
    for (let band = 0; band < 2; band++) for (let i = 0; i < 9; i++) {
      const x = i * 29 + r() * 8, y = band * 128 + 30;
      g.fillStyle = r() < 0.5 ? '#bcae92' : '#c8bb9e';
      g.beginPath();
      g.ellipse(x, y + 50, 9, 40, (r() - 0.5) * 0.4, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(x, y + 4, 7, 0, Math.PI * 2);
      g.fill();
    }
  },
  cavea(g, r) {
    g.fillStyle = '#a07454';
    g.fillRect(0, 0, S, S);
    g.fillStyle = '#8a5a3c';
    for (let x = 0; x < S; x += 64) g.fillRect(x, 0, 14, S);
    g.fillStyle = '#2a1c14';
    for (let x = 0; x < S; x += 64) { arch(g, x + 22, x + 56, 150, S); g.fill(); }
    g.fillStyle = '#cdbf9e';
    for (let y = 20; y < 130; y += 26) g.fillRect(0, y, S, 6);
    speck(g, r, 600, ['#6e4a32', '#c09878', '#7a8a50'], 1, 4, 0.4);
  },
  white(g) {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, S, S);
  },
};

/** Paint the 16 cells into a 1024² 2D context; returns the names painted, in cell order. */
export function paintAtlas(g: G): CellName[] {
  const done: CellName[] = [];
  for (const name of CELL_NAMES) {
    const i = CELLS[name];
    g.save();
    g.translate((i % 4) * S, Math.floor(i / 4) * S);
    g.beginPath();
    g.rect(0, 0, S, S);
    g.clip();
    PAINT[name](g, mulberry32(1000 + i * 77));
    g.restore();
    done.push(name);
  }
  return done;
}

function makeAtlas(): THREE.Texture | null {
  try {
    if (typeof document === 'undefined') return null;
    const c = document.createElement('canvas');
    c.width = ATLAS_SIZE;
    c.height = ATLAS_SIZE;
    const g = c.getContext('2d');
    if (!g) return null;
    paintAtlas(g);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  } catch {
    return null;
  }
}

const hex = (c: string) => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(4)}, ${k.g.toFixed(4)}, ${k.b.toFixed(4)})`; };
/** lamp warmth through a lit pane, and the floodlight (#ffd9a0 × 0.55) */
const WARM = hex('#ffc27a');
const FLOOD = (() => { const k = new THREE.Color('#ffd9a0').multiplyScalar(0.55); return `vec3(${k.r.toFixed(4)}, ${k.g.toFixed(4)}, ${k.b.toFixed(4)})`; })();

let STONE: THREE.MeshStandardMaterial | null = null;

/** The one shared stone material (created on first call, never disposed by a group). */
export function romeStone(): THREE.MeshStandardMaterial {
  if (STONE) return STONE;
  const map = makeAtlas();
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, map });
  m.name = 'romeStone';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLights = worldUniforms.uLights;
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aCell; attribute vec2 aRM; attribute float aGlow;
varying float vRsCell; varying vec2 vRsRM; varying float vRsGlow;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vRsCell = aCell; vRsRM = aRM; vRsGlow = aGlow;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uLights; uniform float uTime;
varying float vRsCell; varying vec2 vRsRM; varying float vRsGlow;`)
      .replace('#include <map_fragment>', `float rsWin = 0.0;
#ifdef USE_MAP
  vec2 rsUv = vMapUv;
  float rsC = floor(vRsCell + 0.5);
  vec2 rsA = vec2(mod(rsC, 4.0), 3.0 - floor(rsC / 4.0)) * 0.25 + (0.5 / 256.0 + fract(rsUv) * (255.0 / 256.0)) * 0.25;
  vec4 rsT = textureGrad(map, rsA, dFdx(rsUv) * 0.25, dFdy(rsUv) * 0.25);
  diffuseColor.rgb *= rsT.rgb;
  rsWin = 1.0 - rsT.a;
  if (abs(rsC - ${CELLS.window}.0) < 0.5) {
    // window bays: the pane is drawn here, not read from the atlas, so it stays calm at any
    // distance: dark glass by day; at night about half the windows glow warm round a soft lamp
    // spot with a curtain edge (lit or dark per bay, by a hash of the bay and its position)
    vec2 rsF = fract(rsUv);
    vec2 rsW = max(fwidth(rsUv) * 1.2, vec2(0.004));
    float rsPane = smoothstep(0.3125 - rsW.x, 0.3125 + rsW.x, rsF.x) * (1.0 - smoothstep(0.6875 - rsW.x, 0.6875 + rsW.x, rsF.x))
      * smoothstep(0.195 - rsW.y, 0.195 + rsW.y, rsF.y) * (1.0 - smoothstep(0.805 - rsW.y, 0.805 + rsW.y, rsF.y));
    rsPane *= 1.0 - max(1.0 - smoothstep(0.008, 0.008 + rsW.x * 2.0, abs(rsF.x - 0.5)), 1.0 - smoothstep(0.008, 0.008 + rsW.y * 2.0, abs(rsF.y - 0.52)));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.036, 0.04), rsPane);
    float rsH = fract(sin(dot(vec3(floor(rsUv), floor(vRsGlow * 7.0 + 0.5)), vec3(12.9898, 78.233, 0.7191))) * 43758.5453);
    float rsH2 = fract(rsH * 7.31 + 0.17);
    float rsSide = rsH2 > 0.5 ? rsF.x : 1.0 - rsF.x;
    float rsCurtain = 1.0 - 0.75 * (1.0 - smoothstep(0.36, 0.42 + rsW.x, rsSide));
    float rsSpot = 1.0 - smoothstep(0.05, 0.32, distance(rsF, vec2(0.42 + 0.16 * rsH2, 0.42)));
    rsWin = rsPane * step(rsH, 0.5) * rsCurtain * (0.45 + 0.55 * rsSpot);
  }
  if (vRsRM.x < 0.12) {
    float rsSp = sin(rsUv.x * 6.0 + uTime * 1.7) * sin(rsUv.y * 5.0 - uTime * 1.3) + 0.5 * sin(rsUv.x * 13.0 - uTime * 2.9) * sin(rsUv.y * 11.0 + uTime * 2.2);
    diffuseColor.rgb *= 1.0 + 0.12 * rsSp;
  }
#endif`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vRsRM.x;')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = vRsRM.y;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += (rsWin * ${WARM} + vRsGlow * ${FLOOD} * (0.3 + 0.7 * diffuseColor.rgb)) * uLights;`);
  };
  m.customProgramCacheKey = () => 'romeStone';
  STONE = m;
  return m;
}
