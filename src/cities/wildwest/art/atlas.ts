// The Wild West atlas and its two materials (CITY.md §9.1, LANDMARKS 11).
//
// API:
//   CellId, CELL_IDS, CELLS[id]        the 79 cells: { id, place size, base colour, glass?, cutout? }
//   cellRect(id) -> [u0, v0, du, dv]   the cell's content area in texture UV (gutters excluded). This file
//                                      owns the v flip: v0 is measured the way the DataTexture is uploaded.
//   cellPixels(id) -> { x, y, size, content, gutter }
//                                      the cell's place in canvas pixels (top-left origin, gutter included):
//                                      what the painter (atlasPaint.ts) draws into.
//   atlasTexture()                     the 2048 × 1024 sRGB DataTexture, built on the first call only (no
//                                      canvas work at import). atlasPaint.ts's paintAtlas() paints it; until
//                                      that exists (and always in Node) each cell is its flat base colour,
//                                      alpha 255, glass cells alpha 0.
//   wwMaterials(preset) -> { arch, cutout, cutoutDepth, uLights, release }
//                                      shared materials (one program each for the whole city). Geometry must
//                                      carry `uv` (repeats of the cell), `aTile` (u0, v0, du, dv, half floats)
//                                      and `aGlow` (RGB bytes): Model.bake (model.ts) writes all three.
//                                      Glow = aGlow × (1 − texture alpha) × uLights, so a glass cell lights up at
//                                      night. uLights.value is set from the sky's `lights` (atm.lights) by each
//                                      zone's update (zone.ts). Call release() once per wwMaterials() call when
//                                      done; the last release frees the GPU copies.
//   GLOW_GAIN                          how bright aGlow is at full night
//
// Alpha means two things: on opaque cells it is the glow mask (1 = no glow); on cut-out cells (F24–F26)
// it is coverage. On Low, cut-out parts are drawn as opaque boards (zone.ts merges them into `arch`).
import * as THREE from 'three';
import type { QualityPreset } from '../../../render/quality';
import { paintAtlas } from './atlasPaint';

export const ATLAS_W = 2048;
export const ATLAS_H = 1024;
export const GUTTER = 8;
export const GLOW_GAIN = 2.6;

/** Large cells (256 px places in the top half), in place order 0–13. */
const LARGE = ['F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F9', 'F10', 'F11', 'F12', 'R1', 'R2', 'R3'] as const;
const range = <P extends string>(p: P, a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => `${p}${a + i}`);
/** Small cells (128 px places), in place order: the bottom half row-major, then inside large places 14 and 15. */
const SMALL = [
  'F8',
  'F13a', 'F13b', 'F13c', 'F13d',
  ...range('F', 14, 21),
  'F22a', 'F22b', 'F22c', 'F22d',
  'F23a', 'F23b', 'F23c', 'F23d', 'F23e', 'F23f', 'F23g',
  'F24', 'F25', 'F26',
  ...range('F', 27, 34),
  ...range('F', 35, 40),
  'R4', 'R5', 'R6', 'R8',
  ...range('R', 9, 14),
  ...range('R', 15, 23),
  ...range('R', 24, 27),
  'R28',
] as const;

type Num<P extends string, N extends number> = `${P}${N}`;
type FNum = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 24 | 25 | 26
  | 27 | 28 | 29 | 30 | 31 | 32 | 33 | 34 | 35 | 36 | 37 | 38 | 39 | 40;
type RNum = 1 | 2 | 3 | 4 | 5 | 6 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16 | 17 | 18 | 19 | 20 | 21 | 22 | 23 | 24 | 25 | 26 | 27 | 28;
/** Every atlas cell (§9.1). F13, F22 and F23 come in lettered variants; R7 isn't used. */
export type CellId = Num<'F', FNum> | Num<'R', RNum>
  | 'F13a' | 'F13b' | 'F13c' | 'F13d' | 'F22a' | 'F22b' | 'F22c' | 'F22d'
  | 'F23a' | 'F23b' | 'F23c' | 'F23d' | 'F23e' | 'F23f' | 'F23g';

export interface CellInfo {
  id: CellId;
  /** 256 (large) or 128 (small) px place */
  size: 256 | 128;
  /** base colour (LANDMARKS 11), what the flat stub paints */
  base: string;
  /** glass: alpha 0 in the flat stub, so it glows where a part gives aGlow */
  glass?: boolean;
  /** a cut-out cell: alpha is coverage (F24–F26) */
  cutout?: boolean;
  /** what the painter should draw (short) */
  note: string;
}

const C = (base: string, note: string, extra: Partial<CellInfo> = {}) => ({ base, note, ...extra });
const INFO: Record<CellId, Omit<CellInfo, 'id' | 'size'>> = {
  F1: C('#e6d8b8', 'cream clapboard, laps #b9a98a every 0.2 m'),
  F2: C('#ece6d6', 'white clapboard, laps #c8c0ae'),
  F3: C('#76291f', 'oxblood board and batten, battens #5a1f18, flaking at the foot'),
  F4: C('#8d3a28', 'barn red vertical boards, white trim'),
  F5: C('#7f8c69', 'sage clapboard'),
  F6: C('#c59a45', 'ochre clapboard'),
  F7: C('#ece6d6', 'white paint boards, dirt line at 0.5 m'),
  F8: C('#9a2c1f', 'barber stripes: red, white, blue #3d5a80 spiral'),
  F9: C('#8e4a35', 'brick running bond, mortar #c9b79a'),
  F10: C('#a7957c', 'ashlar 0.6 × 0.3 m blocks'),
  F11: C('#c9a27a', 'adobe plaster, a few bricks showing'),
  F12: C('#8c8170', 'weathered grey board, nail lines'),
  F13a: C('#e6d8b8', 'trim: cream, one bevel line'),
  F13b: C('#27443a', 'trim: bottle green'),
  F13c: C('#9a2c1f', 'trim: red'),
  F13d: C('#5e4936', 'trim: dark'),
  F14: C('#26303a', 'shop window: mullions, shelves; glow mask on the glass', { glass: true }),
  F15: C('#26303a', 'sash window 2 over 2, lace hint; glow mask', { glass: true }),
  F16: C('#5e4936', 'four-panel door'),
  F17: C('#e6d8b8', 'batwing doors: cream louvres over black'),
  F18: C('#5f4a3c', 'shingle rows, a few lifted'),
  F19: C('#a2a6a4', 'corrugated tin, rust streaks'),
  F20: C('#8a5236', 'rust tin'),
  F21: C('#3e3a36', 'tarpaper with seams'),
  F22a: C('#76291f', 'emblem band (D35): gold spur rowel on oxblood, part 1 (no letters)'),
  F22b: C('#76291f', 'emblem band, part 2'),
  F22c: C('#76291f', 'emblem band, part 3'),
  F22d: C('#76291f', 'emblem band, part 4'),
  F23a: C('#3a2e26', 'pictogram: horseshoe, cream on dark'),
  F23b: C('#3a2e26', 'pictogram: anvil'),
  F23c: C('#3a2e26', 'pictogram: pick and pan'),
  F23d: C('#3a2e26', 'pictogram: swinging doors'),
  F23e: C('#3a2e26', 'pictogram: bed'),
  F23f: C('#3a2e26', 'pictogram: key'),
  F23g: C('#3a2e26', 'pictogram: barrel'),
  F24: C('#8c8170', 'baluster screen (cut-out)', { cutout: true }),
  F25: C('#ece6d6', 'pickets (cut-out)', { cutout: true }),
  F26: C('#c8bca4', 'laundry (cut-out, High)', { cutout: true }),
  F27: C('#27443a', 'train: bottle green with gold #d4ae54 lining'),
  F28: C('#76291f', 'train: oxblood'),
  F29: C('#c8a040', 'train: mustard with a red band'),
  F30: C('#c9a24c', 'train: brass'),
  F31: C('#1c1a19', 'train: black'),
  F32: C('#9a2c1f', 'train: red'),
  F33: C('#3a2c24', 'train: coach window band'),
  F34: C('#1c1a19', 'train: cowcatcher slats'),
  F35: C('#e8dfc6', 'canvas weave, dust at the bottom'),
  F36: C('#b8402c', 'pennants: 5 flat colours'),
  F37: C('#76291f', 'tank staves, faded toward the top'),
  F38: C('#8c8170', 'planks across, nail dots'),
  F39: C('#2a221c', 'dark skirt'),
  F40: C('#e8c890', 'lamp glass, headlamp, forge mouth: glow masks', { glass: true }),
  R1: C('#6e5039', 'weathered timber: grain, knots, end checks'),
  R2: C('#7d6b58', 'bleached timber'),
  R3: C('#9a7650', 'planks, 0.2 m boards'),
  R4: C('#8a7a62', 'ties #5e4936 every 0.6 m on ballast'),
  R5: C('#2b2826', 'iron with rivets'),
  R6: C('#a2a6a4', "corrugated tin: a copy of F19's drawing"),
  R8: C('#8a5236', "rust: a copy of F20's drawing"),
  R9: C('#7d3b2a', 'strata, 3.4 m bedding, speckle'),
  R10: C('#a8482c', 'strata'),
  R11: C('#e9c89a', 'strata'),
  R12: C('#c4552d', 'strata'),
  R13: C('#de8c63', 'strata'),
  R14: C('#ecd9b0', 'strata'),
  // D21: #4a2e24 streaks at 33 % over R12's base come to about #9c482a
  R15: C('#9c482a', 'desert varnish: #4a2e24 vertical streaks at 33 % over R12 (D21)'),
  R16: C('#a7957c', 'dry stone, irregular'),
  R17: C('#5d7344', 'saguaro ribs, #465a33 stripes'),
  R18: C('#7d9a5c', 'saguaro crown'),
  R19: C('#d8c37a', 'tailings'),
  R20: C('#d1b35e', 'hay'),
  R21: C('#b49a72', 'rope twist'),
  R22: C('#4a3a2c', 'lagging, dark boards'),
  R23: C('#3a2f28', 'bore: rock and soot'),
  R24: C('#6b3e24', 'coat: bay'),
  R25: C('#b08a5a', 'coat: dun'),
  R26: C('#2a2420', 'coat: black'),
  R27: C('#8a8580', 'coat: grey'),
  R28: C('#d9cbb2', 'hide, tinted per instance'),
};

/** Cells whose drawing is a copy of another's (LANDMARKS 11: R6 and R8 repeat F19 and F20). */
export const COPIES: [to: CellId, from: CellId][] = [['R6', 'F19'], ['R8', 'F20']];

export interface CellPixels { x: number; y: number; size: number; content: number; gutter: number }

const PIX = new Map<CellId, CellPixels>();
{
  LARGE.forEach((id, p) => PIX.set(id, { x: (p % 8) * 256, y: Math.floor(p / 8) * 256, size: 256, content: 256 - 2 * GUTTER, gutter: GUTTER }));
  SMALL.forEach((id, i) => {
    let x: number, y: number;
    if (i < 64) {
      x = (i % 16) * 128;
      y = 512 + Math.floor(i / 16) * 128;
    } else {
      const k = i - 64, place = 14 + Math.floor(k / 4), q = k % 4;
      x = (place % 8) * 256 + (q % 2) * 128;
      y = Math.floor(place / 8) * 256 + Math.floor(q / 2) * 128;
    }
    PIX.set(id as CellId, { x, y, size: 128, content: 128 - 2 * GUTTER, gutter: GUTTER });
  });
}

export const CELL_IDS = [...LARGE, ...SMALL] as readonly CellId[];
export const CELLS = Object.fromEntries(
  CELL_IDS.map((id) => [id, { id, size: PIX.get(id)!.size as 256 | 128, ...INFO[id] }]),
) as Record<CellId, CellInfo>;

export function isCellId(id: string): id is CellId {
  return PIX.has(id as CellId);
}

/** The cell's place in canvas pixels, top-left origin, gutter included. */
export function cellPixels(id: CellId): CellPixels {
  const p = PIX.get(id);
  if (!p) throw new Error(`wildwest atlas: no cell ${id}`);
  return p;
}

/** The cell's content area in UV: [u0, v0, du, dv]. Texture row 0 is the canvas's bottom row (see
 *  buildAtlas), so v runs up the canvas and a geometry's uv (0, 0) lands on the content's bottom left. */
export function cellRect(id: CellId): [u0: number, v0: number, du: number, dv: number] {
  const p = cellPixels(id);
  const top = p.y + p.gutter, bottom = top + p.content;
  return [(p.x + p.gutter) / ATLAS_W, (ATLAS_H - bottom) / ATLAS_H, p.content / ATLAS_W, p.content / ATLAS_H];
}

/** The layout the painter receives. */
export interface AtlasLayout {
  width: number;
  height: number;
  cells: readonly CellInfo[];
  pixels(id: CellId): CellPixels;
}

/** Flat base colours, alpha 255, glass alpha 0: RGBA in canvas order (row 0 at the top). Pure JS. */
export function flatAtlas(): Uint8Array {
  const out = new Uint8Array(ATLAS_W * ATLAS_H * 4);
  for (const id of CELL_IDS) {
    const c = CELLS[id], p = cellPixels(id), hex = parseInt(c.base.slice(1), 16);
    const r = hex >> 16, g = (hex >> 8) & 255, b = hex & 255;
    const a = c.glass ? 0 : 255;
    for (let y = p.y; y < p.y + p.size; y++) {
      let o = (y * ATLAS_W + p.x) * 4;
      for (let x = 0; x < p.size; x++, o += 4) { out[o] = r; out[o + 1] = g; out[o + 2] = b; out[o + 3] = a; }
    }
  }
  return out;
}

/** Copy one cell's whole place (gutter included) onto another of the same size. */
function copyCell(rgba: Uint8Array, to: CellId, from: CellId) {
  const a = cellPixels(from), b = cellPixels(to);
  if (a.size !== b.size) return;
  for (let y = 0; y < a.size; y++) {
    const s = ((a.y + y) * ATLAS_W + a.x) * 4, d = ((b.y + y) * ATLAS_W + b.x) * 4;
    rgba.copyWithin(d, s, s + a.size * 4);
  }
}

/** Extend each cell's content edge out over its gutter, so mips 0–3 never bleed a neighbour in. */
export function bleedGutters(rgba: Uint8Array) {
  for (const id of CELL_IDS) {
    const p = cellPixels(id), g = p.gutter, x0 = p.x + g, y0 = p.y + g, x1 = x0 + p.content - 1, y1 = y0 + p.content - 1;
    for (let y = p.y; y < p.y + p.size; y++) {
      const sy = Math.min(y1, Math.max(y0, y));
      for (let x = p.x; x < p.x + p.size; x++) {
        if (x >= x0 && x <= x1 && y === sy) continue;
        const sx = Math.min(x1, Math.max(x0, x));
        const s = (sy * ATLAS_W + sx) * 4, d = (y * ATLAS_W + x) * 4;
        rgba[d] = rgba[s]; rgba[d + 1] = rgba[s + 1]; rgba[d + 2] = rgba[s + 2]; rgba[d + 3] = rgba[s + 3];
      }
    }
  }
}

/** Canvas-order RGBA → texture order (row 0 = the canvas's bottom row). The only place the flip happens. */
function flipRows(rgba: Uint8Array) {
  const row = ATLAS_W * 4, out = new Uint8Array(rgba.length);
  for (let y = 0; y < ATLAS_H; y++) out.set(rgba.subarray(y * row, (y + 1) * row), (ATLAS_H - 1 - y) * row);
  return out;
}

const layout: AtlasLayout = { width: ATLAS_W, height: ATLAS_H, cells: CELL_IDS.map((id) => CELLS[id]), pixels: cellPixels };

let texture: THREE.DataTexture | null = null;
let builds = 0;
/** How many times the atlas has been built (0 until atlasTexture() is first called). */
export const atlasBuilds = () => builds;

/** The atlas's bytes in texture order, painted (or flat where no canvas exists). */
export function buildAtlasBytes(): { data: Uint8Array; painted: boolean } {
  let rgba: Uint8Array | null = null;
  try {
    rgba = paintAtlas(layout);
  } catch (e) {
    console.warn('wildwest atlas: painting failed, using flat colours', e);
  }
  const painted = !!rgba;
  if (!rgba || rgba.length !== ATLAS_W * ATLAS_H * 4) rgba = flatAtlas();
  for (const [to, from] of COPIES) copyCell(rgba, to, from);
  bleedGutters(rgba);
  return { data: flipRows(rgba), painted };
}

/** The atlas, built on the first call. */
export function atlasTexture(): THREE.DataTexture {
  if (texture) return texture;
  builds++;
  const { data } = buildAtlasBytes();
  const t = new THREE.DataTexture(data, ATLAS_W, ATLAS_H, THREE.RGBAFormat, THREE.UnsignedByteType);
  t.colorSpace = THREE.SRGBColorSpace;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.anisotropy = 8; // three clamps it to what the GPU allows
  t.flipY = false;
  t.name = 'wildwest-atlas';
  t.needsUpdate = true;
  texture = t;
  return t;
}

// ---- materials ----

interface ShaderLike { uniforms: Record<string, THREE.IUniform>; vertexShader: string; fragmentShader: string }

const VERT_DECL = 'attribute vec4 aTile;\nattribute vec3 aGlow;\nvarying vec4 vWwTile;\nvarying vec3 vWwGlow;';
const VERT_BODY = 'vWwTile = aTile;\nvWwGlow = aGlow;';
/** The atlas lookup: the cell's corner plus the wrapped uv, with the unwrapped uv's derivatives. */
const SAMPLE = `
  vec2 wwD = fract(vMapUv);
  vec2 wwUv = vWwTile.xy + wwD * vWwTile.zw;
  vec4 wwTex = textureGrad(map, wwUv, dFdx(vMapUv) * vWwTile.zw, dFdy(vMapUv) * vWwTile.zw);`;

/** Strata parts (Model's `strata` option, the arch: LANDMARKS 2.1) carry a negative cell width and take
 *  their cell per fragment from world height: R10 below 167.2 m, R11 (the cream contact band) to 170.7 m,
 *  R12 above, each edge blended over a few centimetres plus a pixel so the band is a level line. */
export const STRATA = { r11: 167.2, r12: 170.7 } as const;
const vec4Of = (id: CellId) => `vec4(${cellRect(id).map((x) => x.toFixed(7)).join(', ')})`;
const SAMPLE_ARCH = () => `
  vec2 wwD = fract(vMapUv);
  vec2 wwDx = dFdx(vMapUv), wwDy = dFdy(vMapUv);
  float wwEdge = 0.08 + fwidth(vWwY);
  vec4 wwTex;
  if (vWwTile.z < 0.0) {
    const vec4 wwR10 = ${vec4Of('R10')}, wwR11 = ${vec4Of('R11')}, wwR12 = ${vec4Of('R12')};
    vec4 wwLo = textureGrad(map, wwR10.xy + wwD * wwR10.zw, wwDx * wwR10.zw, wwDy * wwR10.zw);
    vec4 wwMid = textureGrad(map, wwR11.xy + wwD * wwR11.zw, wwDx * wwR11.zw, wwDy * wwR11.zw);
    vec4 wwHi = textureGrad(map, wwR12.xy + wwD * wwR12.zw, wwDx * wwR12.zw, wwDy * wwR12.zw);
    wwTex = mix(mix(wwLo, wwMid, smoothstep(${STRATA.r11.toFixed(2)} - wwEdge, ${STRATA.r11.toFixed(2)} + wwEdge, vWwY)),
      wwHi, smoothstep(${STRATA.r12.toFixed(2)} - wwEdge, ${STRATA.r12.toFixed(2)} + wwEdge, vWwY));
  } else {
    wwTex = textureGrad(map, vWwTile.xy + wwD * vWwTile.zw, wwDx * vWwTile.zw, wwDy * vWwTile.zw);
  }`;

function replaceOrThrow(src: string, find: string, put: string, what: string) {
  if (!src.includes(find)) throw new Error(`wildwest atlas: ${what} has no ${find}`);
  return src.replace(find, put);
}

/** Patch a MeshStandardMaterial / MeshDepthMaterial program for the atlas. Exported for the selftest. */
export function patchShader(sh: ShaderLike, kind: 'arch' | 'cutout' | 'depth', uLights: THREE.IUniform<number>) {
  sh.uniforms.uLights = uLights;
  let v = sh.vertexShader, f = sh.fragmentShader;
  v = replaceOrThrow(v, '#include <common>', `#include <common>\n${VERT_DECL}`, 'vertex');
  v = replaceOrThrow(v, '#include <uv_vertex>', `#include <uv_vertex>\n${VERT_BODY}`, 'vertex');
  f = replaceOrThrow(f, '#include <common>', '#include <common>\nuniform float uLights;\nvarying vec4 vWwTile;\nvarying vec3 vWwGlow;', 'fragment');
  if (kind === 'arch') {
    // the world height, for strata parts
    v = replaceOrThrow(v, '#include <common>', '#include <common>\nvarying float vWwY;', 'vertex');
    v = replaceOrThrow(v, '#include <project_vertex>', '#include <project_vertex>\nvWwY = (modelMatrix * vec4(transformed, 1.0)).y;', 'vertex');
    f = replaceOrThrow(f, '#include <common>', '#include <common>\nvarying float vWwY;', 'fragment');
    // opaque: alpha is the glow mask, never transparency
    f = replaceOrThrow(f, '#include <map_fragment>', `${SAMPLE_ARCH()}\n  diffuseColor.rgb *= wwTex.rgb;\n  float wwMask = wwTex.a;`, 'fragment');
    f = replaceOrThrow(f, '#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  totalEmissiveRadiance += vWwGlow * (1.0 - wwMask) * uLights * ${GLOW_GAIN.toFixed(3)};`, 'fragment');
  } else {
    // cut-out and its shadow: alpha is coverage
    f = replaceOrThrow(f, '#include <map_fragment>', `${SAMPLE}\n  diffuseColor.rgb *= wwTex.rgb;\n  diffuseColor.a *= wwTex.a;`, 'fragment');
  }
  sh.vertexShader = v;
  sh.fragmentShader = f;
}

export interface WwMaterials {
  arch: THREE.MeshStandardMaterial;
  cutout: THREE.MeshStandardMaterial;
  /** the cut-out's shadow (alpha-tested depth), for High and Ultra */
  cutoutDepth: THREE.MeshDepthMaterial;
  /** 0 by day, 1 at night: set from atm.lights by zone updates */
  uLights: THREE.IUniform<number>;
  /** call once per wwMaterials() call */
  release(): void;
}

let shared: Omit<WwMaterials, 'release'> | null = null;
let users = 0;
/** How many wwMaterials() calls are not yet released (the selftest reads it). */
export const wwMaterialUsers = () => users;

/** The city's two materials (and the cut-out's shadow material), shared by every zone. */
export function wwMaterials(_preset: QualityPreset): WwMaterials {
  if (!shared) {
    const map = atlasTexture();
    const uLights: THREE.IUniform<number> = { value: 0 };
    const arch = new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0 });
    arch.name = 'ww.arch';
    arch.onBeforeCompile = (sh) => patchShader(sh, 'arch', uLights);
    arch.customProgramCacheKey = () => 'ww.arch';
    const cutout = new THREE.MeshStandardMaterial({ map, roughness: 0.85, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
    cutout.name = 'ww.cutout';
    cutout.alphaToCoverage = true; // only acts when the target has MSAA
    cutout.onBeforeCompile = (sh) => patchShader(sh, 'cutout', uLights);
    cutout.customProgramCacheKey = () => 'ww.cutout';
    const cutoutDepth = new THREE.MeshDepthMaterial({ map, alphaTest: 0.5, depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    cutoutDepth.name = 'ww.cutout-depth';
    cutoutDepth.onBeforeCompile = (sh) => patchShader(sh, 'depth', uLights);
    cutoutDepth.customProgramCacheKey = () => 'ww.cutout-depth';
    shared = { arch, cutout, cutoutDepth, uLights };
  }
  users++;
  const s = shared;
  let released = false;
  return {
    ...s,
    release() {
      if (released) return;
      released = true;
      if (--users > 0 || shared !== s) return;
      // The last user is gone. main.ts disposes the old World before it builds the next, so wait a
      // tick: if the next world takes the materials again, they and the atlas stay (no repaint);
      // if not, free the GPU copies and drop the 8 MB of atlas bytes and the three materials.
      setTimeout(() => {
        if (users !== 0 || shared !== s) return;
        s.arch.dispose(); s.cutout.dispose(); s.cutoutDepth.dispose();
        texture?.dispose();
        shared = null;
        texture = null;
      }, 0);
    },
  };
}
