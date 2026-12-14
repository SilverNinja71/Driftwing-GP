// The bay city's marine layer (CITY.md 10.3, ATMOSPHERE 5.3): the fog deck, a white sea of fog in
// the strait under the bridge, on every preset; and the sheets on Medium and up, soft banks of fog
// lying on the deck and billows standing up along its east edge, rolling east. The deck, the sheets
// and the four wisps in the hollows (wisps.ts) are one mesh and one draw: the deck's layers, then
// the sheets (a sheet past the cover's count collapses), then the wisps (left out of the draw range
// while the camera is far from them); the shader picks each part's path by its `aLayer`.
//
// The deck is three stacked layers of one 48 x 20 grid over the strait (5.8 k triangles, 1 call).
// Its outline (the strait band and the east edge), its top and its cover come from sky.ts's FOG
// every frame; the noise drifts with the wind (summed on the CPU). Each layer is shaded as a
// billowing surface lit by the low sun (a relief noise's slope against the sun), its tops in
// `dwBankLit`, its depths in `dwBankShade`; where the outline ends the layers sink to the sea, so
// the bank stands as a soft wall rather than a lid. It fades where the land rises into it (a small
// height texture of the strait, so cliffs dip into fog with no hard line) and near the camera (never
// a wall in front of the lens). At night the deck's lamps glow on its top.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { FOG } from '../sky';
import { bayHeight } from '../region';
import { smoothstep } from '../../../core/math';
import { WISP_FRAG, WISP_FRAG_PARS, WISP_VERT, WISP_VERT_PARS, wispCount, wispGeometry, wispTexture, wispUniforms, wispUpdate } from './wisps';

/** The deck's grid: three layers at top - 8, top - 4 and top, alpha 0.5 / 0.7 / 0.9 (the bottom
 *  layer rises to 1 in the bank's core, so the sea's glints never show through). */
export const DECK = {
  x0: -3000, x1: -700, z0: -1860, z1: -760, nx: 48, nz: 20,
  layers: [-8, -4, 0] as const,
  alpha: [0.5, 0.7, 0.9] as const,
} as const;
/** The bank's outline across the strait (z), soft over 60 m at both sides. */
const BAND = FOG.band;
/** The fade near the camera (m): 0 within the first, 1 beyond the second (CITY.md 10.3 gives 20-80;
 *  from the deck, 10-20 m over the bank, 80 left the fog under the car see-through). */
export const NEAR_FADE = [20, 50] as const;
/** The sheets' fade near the camera (m). */
export const SHEET_FADE = [30, 80] as const;
/** The wind the fog rides (m/s, toward 105 degrees). */
export const DRIFT = { x: 0.97 * 1.8, z: 0.26 * 1.8 } as const;
/** The deck's lamps on the fog's top at night. */
export const DECK_GLOW = { x: -1640, fall: 60, colour: 0xffa54a, gain: 0.35 } as const;

/** How many sheets each preset has (Low none). */
export const SHEET_COUNTS: Record<string, number> = { low: 0, medium: 12, high: 24, ultra: 32 };
export const sheetCount = (preset: string) => SHEET_COUNTS[preset] ?? SHEET_COUNTS.medium;
/** How many sheets show at a cover. */
export const sheetsShown = (preset: string, cover: number) => Math.round(sheetCount(preset) * Math.max(0, Math.min(1, cover)));
/** A sheet's size (m) and how far east of the edge its east end may reach. */
export const SHEET = { w: 300, h: 120, eastOfEdge: 150, tex: 128 } as const;

/** The bank's outline: 1 inside, 0 outside (soft east edge and band sides), as the shader has it. */
export function bankMask(x: number, z: number, cover: number): number {
  const edge = FOG.edge(cover);
  return (1 - smoothstep(edge - FOG.edgeSoft, edge + FOG.edgeSoft, x))
    * smoothstep(BAND.z0 - BAND.soft, BAND.z0, z) * (1 - smoothstep(BAND.z1 - BAND.soft, BAND.z1, z));
}

/** The deck's fade near the camera (the shader's term): 0 within 20 m. */
export const deckNearFade = (d: number) => smoothstep(NEAR_FADE[0], NEAR_FADE[1], d);

/** night as every night term uses it (ATMOSPHERE 9). */
export const nightOf = (lights: number) => smoothstep(0.15, 0.85, lights);

// ---------------------------------------------------------------- the sheets' layout (pure)

/** One sheet: its phase along its run, its z, its height under the top, yaw, kind (0 lies flat, 1
 *  stands as a billow along the edge), size and texture seed. */
export interface Sheet { phase: number; z: number; yo: number; yaw: number; kind: 0 | 1; sx: number; sy: number; seed: number }

/** The sheets of a preset (seeded, the same every load); every third one is a billow. */
export function sheetLayout(preset: string): Sheet[] {
  const n = sheetCount(preset);
  let seed = 0xf06 + 17;
  const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out: Sheet[] = [];
  for (let i = 0; i < n; i++) {
    const kind: 0 | 1 = i % 3 === 2 ? 1 : 0;
    const phase = (i * 0.618034 + 0.13 * rnd()) % 1;
    if (kind === 0) {
      const sx = 0.8 + 0.2 * rnd();
      out.push({ phase, z: -1660 + 700 * rnd(), yo: -6 + 8 * rnd(), yaw: (rnd() - 0.5) * 0.7, kind, sx, sy: 0.8 + 0.2 * rnd(), seed: rnd() });
    } else {
      out.push({ phase, z: -1600 + 640 * rnd(), yo: -2 + 4 * rnd(), yaw: (rnd() - 0.5) * 1.0, kind, sx: 0.85 + 0.15 * rnd(), sy: 1, seed: rnd() });
    }
  }
  return out;
}

/** Where a sheet stands at a cover after the fog has drifted `drift` metres: centre and top (m).
 *  Flat sheets ride from the west end to 150 m short of the edge, billows from 260 m behind the
 *  edge to 60 m past it; both fade in and out at the ends of their run. */
export function sheetPlace(s: Sheet, cover: number, drift: number, out: { x: number; y: number; z: number; top: number; fade: number }) {
  const edge = FOG.edge(cover), top = FOG.top(cover);
  const f = (((s.phase + drift / 2400) % 1) + 1) % 1;
  if (s.kind === 0) {
    // the sheet's reach along x, turned by its yaw
    const half = 0.5 * (SHEET.w * s.sx * Math.abs(Math.cos(s.yaw)) + SHEET.h * s.sy * Math.abs(Math.sin(s.yaw)));
    const w0 = DECK.x0 + half, e0 = Math.max(w0 + 1, edge + SHEET.eastOfEdge - half - 10);
    out.x = w0 + f * (e0 - w0);
    out.y = top + s.yo;
    out.top = out.y;
  } else {
    out.x = edge - 260 + f * 320;
    out.top = top + s.yo;
    out.y = out.top - 0.5 * SHEET.h * s.sy;
  }
  out.z = s.z;
  out.fade = smoothstep(0, 0.12, f) * (1 - smoothstep(0.82, 1, f));
  return out;
}

// ---------------------------------------------------------------- shaders

const NOISE = /* glsl */ `
vec2 fgGrad(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); float a = fract(p.x * p.y) * 6.2831853; return vec2(cos(a), sin(a)); }
// gradient noise with a quintic fade, 0..1: no value lattice, so no grid-aligned diamonds
float fgNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = dot(fgGrad(i), f), b = dot(fgGrad(i + vec2(1.0, 0.0)), f - vec2(1.0, 0.0));
  float c = dot(fgGrad(i + vec2(0.0, 1.0)), f - vec2(0.0, 1.0)), d = dot(fgGrad(i + vec2(1.0, 1.0)), f - vec2(1.0, 1.0));
  return clamp(0.5 + 0.85 * mix(mix(a, b, u.x), mix(c, d, u.x), u.y), 0.0, 1.0);
}
// each octave turned (about 37 degrees) so no two octaves share the lattice's axes
const mat2 FG_ROT = mat2(0.8, -0.6, 0.6, 0.8);
float fgMask(vec2 xz, float edge) {
  return (1.0 - smoothstep(edge - ${FOG.edgeSoft.toFixed(1)}, edge + ${FOG.edgeSoft.toFixed(1)}, xz.x))
       * smoothstep(${(BAND.z0 - BAND.soft).toFixed(1)}, ${BAND.z0.toFixed(1)}, xz.y)
       * (1.0 - smoothstep(${(BAND.z1 - BAND.soft).toFixed(1)}, ${BAND.z1.toFixed(1)}, xz.y));
}
// the outline as the eye sees it: the same mask with its sides eaten into by drifting noise
// (inward only, so it never reaches past the spec's outline), so no straight edge shows
float fgMaskN(vec2 xz, float edge, vec2 drift) {
  vec2 q = xz - drift * 0.5;
  float e = fgNoise(q * 0.0042 + vec2(3.1, 7.7)), e2 = fgNoise(q * 0.012 + 11.0);
  float m = (1.0 - smoothstep(edge - ${FOG.edgeSoft.toFixed(1)}, edge + ${FOG.edgeSoft.toFixed(1)}, xz.x + 130.0 * e + 50.0 * e2));
  float z0 = ${BAND.z0.toFixed(1)} + 60.0 * e2, z1 = ${BAND.z1.toFixed(1)} - 25.0 - 110.0 * e - 40.0 * e2;
  return m * smoothstep(z0 - ${BAND.soft.toFixed(1)}, z0, xz.y) * (1.0 - smoothstep(z1 - 90.0, z1, xz.y))
       * fgMask(xz, edge);
}
// the bank's top ripple, 0..1 (ATMOSPHERE 5.3's two octaves)
float fgRipple(vec2 xz, vec2 drift) {
  return fgNoise(xz * 0.0045 - drift * 0.0045) * 0.65 + fgNoise(FG_ROT * xz * 0.013 - drift * 0.006) * 0.35;
}
// the billows on the surface (shading only), 0..1: a slow domain warp, then three turned octaves
float fgRelief(vec2 q) {
  q += 70.0 * vec2(fgNoise(q * 0.0023 + 1.3), fgNoise(q * 0.0023 + 8.9)) - 35.0;
  q = FG_ROT * q;
  float r = fgNoise(q * 0.011) * 0.6;
  q = FG_ROT * q;
  r += fgNoise(q * 0.029 + 3.7) * 0.3;
  q = FG_ROT * q;
  return r + fgNoise(q * 0.07 + 9.1) * 0.1;
}
uniform sampler2D uFgGround;
float fgGround(vec2 xz) {
  vec2 uv = (xz - vec2(${DECK.x0.toFixed(1)}, ${DECK.z0.toFixed(1)})) / vec2(${(DECK.x1 - DECK.x0).toFixed(1)}, ${(DECK.z1 - DECK.z0).toFixed(1)});
  return texture2D(uFgGround, uv).r * 255.0 - 40.0;
}`;

const UNIFORMS = /* glsl */ `
uniform vec4 uFgBank;   // x: edge, y: top, z: cover, w: night
uniform vec2 uFgDrift;  // metres drifted (x, z)
uniform vec3 uFgLit, uFgShade, uFgGlow, uFgHaze, uFgSun;`;

const DECK_VERT = /* glsl */ `
{
  vec2 xz = transformed.xz;
  float layerY = uFgBank.y + (aLayer - 2.0) * 4.0 + (fgRipple(xz, uFgDrift) - 0.5) * ${(2 * FOG.ripple).toFixed(1)};
  // where the outline ends the layers sink to the sea: a soft wall, not a lid
  float sink = smoothstep(0.0, 0.6, fgMaskN(xz, uFgBank.x, uFgDrift));
  transformed.y = mix(-6.0, layerY, sink);
  vFgWp = transformed;
  vFgLayer = aLayer;
  vFgGround = aGround;
}`;

const DECK_FRAG = /* glsl */ `
{
  vec2 xz = vFgWp.xz;
  float y = vFgWp.y;
  float bm = fgMaskN(xz, uFgBank.x, uFgDrift);
  float n = fgRipple(xz + vFgLayer * 211.0, uFgDrift);
  float d = distance(vFgWp, cameraPosition);
  // the ground under it: the finer of the vertex's and the height map's
  float g = max(vFgGround, fgGround(xz));
  float layerA = vFgLayer < 0.5 ? ${DECK.alpha[0].toFixed(2)} : (vFgLayer < 1.5 ? ${DECK.alpha[1].toFixed(2)} : ${DECK.alpha[2].toFixed(2)});
  // the billows: a relief field drifting with the wind, the same one that shades them
  vec2 q = xz - uFgDrift * 0.8 + vFgLayer * 97.0;
  float r0 = fgRelief(q), rx = fgRelief(q + vec2(14.0, 0.0)), rz = fgRelief(q + vec2(0.0, 14.0));
  // the upper layers break into heaped billows with the layer below showing between them
  float heap = smoothstep(0.22 + 0.1 * vFgLayer, 0.5 + 0.08 * vFgLayer, r0 * 0.75 + n * 0.4);
  float breakup = mix(1.0, heap, 0.45 * vFgLayer);
  // on the wall where the bank sinks to the sea, wisps torn along it, thinning toward its foot
  float wall = 1.0 - smoothstep(0.0, 0.6, bm);
  float wisp = fgNoise(vec2(xz.x + xz.y, y * 2.5) * 0.035 - uFgDrift.x * 0.03) * 0.6 + fgNoise(vec2(xz.x - xz.y, y) * 0.011 + 5.0) * 0.4;
  breakup *= mix(1.0, smoothstep(0.2, 0.75, wisp) * (0.45 + 0.55 * smoothstep(-4.0, 20.0, y)), wall);
  // the bottom layer closes up in the bank's core: the sea's sun glints never shine through it
  float core = vFgLayer < 0.5 ? smoothstep(0.55, 0.9, bm) : 0.0;
  layerA = mix(layerA, 1.0, core);
  float a = smoothstep(0.0, 0.4, bm) * smoothstep(0.0, 0.2, uFgBank.z) * (vFgLayer < 0.5 ? mix(0.85 + 0.15 * n, 1.0, core) : 0.55 + 0.45 * n) * breakup
          * (1.0 - smoothstep(y - 12.0, y - 2.0, g))
          * smoothstep(${NEAR_FADE[0].toFixed(1)}, ${NEAR_FADE[1].toFixed(1)}, d) * layerA;
  if (a < 0.004) discard;
  // shading: the billows' slopes against the low sun, crowns lit and hollows in shade
  // (a 14 m step: the finest octave's lattice never reaches the normal)
  vec3 nrm = normalize(vec3(-(rx - r0) * 4.0, 1.0, -(rz - r0) * 4.0));
  vec3 sun = normalize(uFgSun);
  float sunUp = smoothstep(-0.04, 0.12, sun.y);
  // the slopes' contrast fades with distance, so far billows never shimmer into a pattern
  float slope = clamp(0.5 + mix(1.5, 0.6, smoothstep(300.0, 1500.0, d)) * (dot(nrm, sun) - sun.y * nrm.y), 0.0, 1.0);
  float hi = smoothstep(uFgBank.y - 14.0, uFgBank.y, y);
  float lt = hi * (mix(0.6, 0.15 + 0.95 * slope, sunUp) + 0.9 * (r0 - 0.45)) + 0.1 * vFgLayer;
  if (!gl_FrontFacing) lt = 0.18 + 0.12 * hi;   // seen from below
  vec3 col = mix(uFgShade, uFgLit, clamp(lt, 0.0, 1.0));
  // looking toward a low sun the fog glows with its light
  vec3 vd = normalize(vFgWp - cameraPosition);
  // looking toward a low sun the billows' sunward slopes glow with its light, their hollows stay in shade
  col = mix(col, uFgHaze, 0.3 * sunUp * pow(max(dot(vd, sun), 0.0), 5.0) * (0.4 + slope));
  // the deck's lamps on the top
  col += uFgGlow * exp(-abs(xz.x - (${DECK_GLOW.x.toFixed(1)})) / ${DECK_GLOW.fall.toFixed(1)}) * smoothstep(uFgBank.y - 8.0, uFgBank.y, y) * (0.4 + 0.6 * step(1.5, vFgLayer));
  diffuseColor = vec4(col, a);
}`;

// mirrors sheetPlace()
const SHEET_VERT = /* glsl */ `
{
  float kind = aSheet2.x;
  float edge = uFgBank.x, top = uFgBank.y;
  float drift = uFgDrift.x / ${DRIFT.x.toFixed(4)} * ${Math.hypot(DRIFT.x, DRIFT.z).toFixed(4)};
  float f = fract(aSheet.x + drift / 2400.0);
  float w = ${SHEET.w.toFixed(1)} * aSheet2.y, h = ${SHEET.h.toFixed(1)} * aSheet2.z;
  vec3 c;
  vec3 p;
  float cy = cos(aSheet.w), sy = sin(aSheet.w);
  if (kind < 0.5) {
    float hw = 0.5 * (w * abs(cos(aSheet.w)) + h * abs(sin(aSheet.w)));
    float w0 = ${DECK.x0.toFixed(1)} + hw;
    float e0 = max(w0 + 1.0, edge + ${SHEET.eastOfEdge.toFixed(1)} - hw - 10.0);
    c = vec3(w0 + f * (e0 - w0), top + aSheet.z, aSheet.y);
    // lying flat: the quad's x along the yaw, its y across it
    vec2 lp = vec2(position.x * w, position.y * h);
    p = c + vec3(lp.x * cy - lp.y * sy, 0.0, lp.x * sy + lp.y * cy);
  } else {
    float tp = top + aSheet.z;
    c = vec3(edge - 260.0 + f * 320.0, tp - 0.5 * h, aSheet.y);
    // standing: the quad's x across the strait (z), turned by the yaw; its y up
    p = c + vec3(position.x * w * sy, position.y * h, position.x * w * cy);
  }
  transformed = p;
  vFgWp = p;
  vFgKind = kind;
  vFgFade = smoothstep(0.0, 0.12, f) * (1.0 - smoothstep(0.82, 1.0, f));
}`;

const SHEET_FRAG = /* glsl */ `
{
  vec2 xz = vFgWp.xz;
  float y = vFgWp.y;
  float d = distance(vFgWp, cameraPosition);
  float tex = texture2D(uFgSheetTex, vFgUv).a;
  float zmask = smoothstep(${(BAND.z0 - BAND.soft).toFixed(1)}, ${BAND.z0.toFixed(1)}, xz.y) * (1.0 - smoothstep(${(BAND.z1 - BAND.soft).toFixed(1)}, ${BAND.z1.toFixed(1)}, xz.y));
  float g = fgGround(xz);
  // the drifting texture inside the sheet: it churns as it rolls
  float churn = 0.6 + 0.55 * fgNoise(xz * 0.02 - uFgDrift * 0.02 + y * 0.03);
  float a = tex * churn * vFgFade * zmask * smoothstep(0.0, 0.2, uFgBank.z)
          * (1.0 - smoothstep(y - 10.0, y - 1.0, g))
          * smoothstep(${SHEET_FADE[0].toFixed(1)}, ${SHEET_FADE[1].toFixed(1)}, d) * 0.85;
  if (a < 0.02) discard;
  vec3 sun = normalize(uFgSun);
  float sunUp = smoothstep(-0.04, 0.12, sun.y);
  float lt;
  if (vFgKind < 0.5) {
    lt = cameraPosition.y > y ? 0.72 + 0.28 * tex : 0.22;
  } else {
    // a standing billow: lit on its crown, shaded at its foot, brighter on the side facing the sun
    lt = smoothstep(uFgBank.y - 30.0, uFgBank.y, y) * (0.75 + 0.25 * sunUp) + 0.1;
  }
  vec3 col = mix(uFgShade, uFgLit, clamp(lt, 0.0, 1.0));
  vec3 vd = normalize(vFgWp - cameraPosition);
  col = mix(col, uFgHaze, 0.5 * sunUp * pow(max(dot(vd, sun), 0.0), 5.0));
  col += uFgGlow * exp(-abs(xz.x - (${DECK_GLOW.x.toFixed(1)})) / ${DECK_GLOW.fall.toFixed(1)}) * smoothstep(uFgBank.y - 8.0, uFgBank.y, y);
  diffuseColor = vec4(col, a);
}`;


/** The merged mesh's attributes and varyings: `aLayer` 0-2 the deck's layers, 3 a sheet, 4 a wisp;
 *  `aGround` the ground under a deck or wisp vertex, a sheet's index; `aSheet`/`aSheet2` a sheet's
 *  placement, `aSheet` a wisp's (centre x, z, layer, seed). */
const VERT_PARS = /* glsl */ `
${UNIFORMS}
${NOISE}
${WISP_VERT_PARS}
attribute float aLayer;
attribute float aGround;
attribute vec4 aSheet;  // phase, z, yo, yaw
attribute vec4 aSheet2; // kind, sx, sy, seed
attribute vec2 aFgUv;
#define aWisp aSheet
uniform float uFgShown;
varying vec3 vFgWp;
varying float vFgLayer;
varying float vFgGround;
varying float vFgKind;
varying float vFgFade;
varying vec2 vFgUv;`;

const VERT = /* glsl */ `
float fgDrop = 0.0;
vFgLayer = aLayer; vFgGround = 0.0; vFgKind = 0.0; vFgFade = 1.0; vFgUv = aFgUv;
if (aLayer < 2.5) ${DECK_VERT}
else if (aLayer < 3.5) {
  fgDrop = step(uFgShown, aGround);
  ${SHEET_VERT}
}
else ${WISP_VERT}`;

const VERT_DROP = /* glsl */ `
if (fgDrop > 0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);`;

const FRAG_PARS = /* glsl */ `
${UNIFORMS}
${NOISE}
${WISP_FRAG_PARS}
uniform sampler2D uFgSheetTex;
varying vec3 vFgWp;
varying float vFgLayer;
varying float vFgGround;
varying float vFgKind;
varying float vFgFade;
varying vec2 vFgUv;`;

const FRAG = /* glsl */ `
if (vFgLayer < 2.5) ${DECK_FRAG}
else if (vFgLayer < 3.5) ${SHEET_FRAG}
else ${WISP_FRAG}`;

// ---------------------------------------------------------------- textures

/** The strait's ground heights under the deck, 1 m steps from -40 to 215 m (256 x 128). */
function groundTexture(): THREE.DataTexture {
  const W = 256, H = 128, d = new Uint8Array(W * H);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const x = DECK.x0 + ((i + 0.5) / W) * (DECK.x1 - DECK.x0), z = DECK.z0 + ((j + 0.5) / H) * (DECK.z1 - DECK.z0);
    d[j * W + i] = Math.max(0, Math.min(255, Math.round(bayHeight(x, z) + 40)));
  }
  const t = new THREE.DataTexture(d, W, H, THREE.RedFormat, THREE.UnsignedByteType);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  t.needsUpdate = true;
  return t;
}

/** The sheets' soft noise (128 x 128, white, the shape in alpha), painted in code. */
export function sheetTexture(): THREE.DataTexture {
  const S = SHEET.tex, d = new Uint8Array(S * S * 4);
  const h = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  const vn = (x: number, y: number) => {
    const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = h(ix, iy), b = h(ix + 1, iy), c = h(ix, iy + 1), e = h(ix + 1, iy + 1);
    return a + (b - a) * sx + (c - a) * sy + (a - b - c + e) * sx * sy;
  };
  for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
    const u = ((i + 0.5) / S) * 2 - 1, v = ((j + 0.5) / S) * 2 - 1;
    const n = 0.5 * vn(i / 16, j / 16) + 0.3 * vn(i / 7 + 5, j / 7 + 2) + 0.2 * vn(i / 3 + 9, j / 3 + 4);
    // a lumpy edge: the radius wobbles with the noise
    const r = Math.hypot(u, v) * (0.85 + 0.35 * vn(i / 11 + 3, j / 11 + 8));
    const fall = Math.max(0, 1 - r);
    const a = fall * fall * (3 - 2 * fall) * (0.35 + 0.9 * n);
    const o = (j * S + i) * 4;
    d[o] = d[o + 1] = d[o + 2] = 255;
    d[o + 3] = Math.round(255 * Math.min(1, a));
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- geometry

/** The deck: three layers of a 48 x 20 grid, bottom layer first; y is set in the shader. */
export function deckGeometry(): THREE.BufferGeometry {
  const { nx, nz, x0, x1, z0, z1 } = DECK;
  const per = (nx + 1) * (nz + 1);
  const pos = new Float32Array(per * 3 * 3), layer = new Float32Array(per * 3), ground = new Float32Array(per * 3);
  const idx: number[] = [];
  for (let L = 0; L < 3; L++) {
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const k = L * per + j * (nx + 1) + i;
      const x = x0 + (i / nx) * (x1 - x0), z = z0 + (j / nz) * (z1 - z0);
      pos[k * 3] = x; pos[k * 3 + 1] = FOG.top(1) + DECK.layers[L]; pos[k * 3 + 2] = z;
      layer[k] = L;
      ground[k] = bayHeight(x, z);
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = L * per + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, e = c + 1;
      idx.push(a, c, b, b, c, e);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aLayer', new THREE.BufferAttribute(layer, 1));
  g.setAttribute('aGround', new THREE.BufferAttribute(ground, 1));
  g.setIndex(idx);
  // y moves in the shader (from under the sea to the top's ripple): bound all of it
  g.boundingBox = new THREE.Box3(new THREE.Vector3(x0, -8, z0), new THREE.Vector3(x1, FOG.top(1) + FOG.ripple + 2, z1));
  g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
  return g;
}

// ---------------------------------------------------------------- the extra

/** The shared uniforms of the deck and the sheets, set once a frame. */
function fogUniforms(ground: THREE.Texture) {
  return {
    uFgBank: { value: new THREE.Vector4(FOG.edge(1), FOG.top(1), 1, 0) },
    uFgDrift: { value: new THREE.Vector2() },
    uFgLit: { value: new THREE.Color(0xffffff) },
    uFgShade: { value: new THREE.Color(0xaab4c0) },
    uFgGlow: { value: new THREE.Color(0, 0, 0) },
    uFgHaze: { value: new THREE.Color(0xffe0c0) },
    uFgSun: { value: new THREE.Vector3(0, 1, 0) },
    uFgGround: { value: ground },
  };
}
type FogUniforms = ReturnType<typeof fogUniforms>;

/** The merged geometry: the deck's three layers, then one quad per sheet, then the wisps; how
 *  many indices each part has. */
export function fogGeometry(preset: string): { geo: THREE.BufferGeometry; deck: number; sheets: number; wisps: number } {
  const deck = deckGeometry();
  const sheets = sheetLayout(preset);
  const wisp = wispCount(preset) ? wispGeometry() : null;
  const quad = new THREE.PlaneGeometry(1, 1);
  const qp = quad.getAttribute('position'), qu = quad.getAttribute('uv'), qi = quad.index!;
  const nD = deck.getAttribute('position').count, nS = sheets.length * 4, nW = wisp ? wisp.getAttribute('position').count : 0;
  const n = nD + nS + nW;
  const pos = new Float32Array(n * 3), layer = new Float32Array(n), ground = new Float32Array(n);
  const a1 = new Float32Array(n * 4), a2 = new Float32Array(n * 4), uv = new Float32Array(n * 2);
  const idx: number[] = [];
  // the deck
  pos.set(deck.getAttribute('position').array as Float32Array, 0);
  layer.set(deck.getAttribute('aLayer').array as Float32Array, 0);
  ground.set(deck.getAttribute('aGround').array as Float32Array, 0);
  for (const i of deck.index!.array) idx.push(i);
  const nDeckIdx = idx.length;
  // the sheets: a quad each, the sheet's index in aGround
  sheets.forEach((s, k) => {
    const b = nD + k * 4;
    for (let j = 0; j < 4; j++) {
      pos.set([qp.getX(j), qp.getY(j), qp.getZ(j)], (b + j) * 3);
      uv.set([qu.getX(j), qu.getY(j)], (b + j) * 2);
      layer[b + j] = 3;
      ground[b + j] = k;
      a1.set([s.phase, s.z, s.yo, s.yaw], (b + j) * 4);
      a2.set([s.kind, s.sx, s.sy, s.seed], (b + j) * 4);
    }
    for (const i of qi.array) idx.push(b + i);
  });
  const nSheetIdx = idx.length - nDeckIdx;
  // the wisps
  if (wisp) {
    const b = nD + nS;
    pos.set(wisp.getAttribute('position').array as Float32Array, b * 3);
    uv.set(wisp.getAttribute('uv').array as Float32Array, b * 2);
    ground.set(wisp.getAttribute('aGround').array as Float32Array, b);
    a1.set(wisp.getAttribute('aWisp').array as Float32Array, b * 4);
    layer.fill(4, b, b + nW);
    for (const i of wisp.index!.array) idx.push(b + i);
  }
  const nWispIdx = idx.length - nDeckIdx - nSheetIdx;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('aLayer', new THREE.BufferAttribute(layer, 1));
  g.setAttribute('aGround', new THREE.BufferAttribute(ground, 1));
  g.setAttribute('aSheet', new THREE.BufferAttribute(a1, 4));
  g.setAttribute('aSheet2', new THREE.BufferAttribute(a2, 4));
  g.setAttribute('aFgUv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  // the sheets' reach (they ride the whole strait) holds the deck and the wisps too; Low (the deck
  // alone) keeps the deck's own bounds
  g.boundingSphere = sheets.length ? new THREE.Sphere(new THREE.Vector3(-1850, 0, -1310), 1500) : deck.boundingSphere!.clone();
  g.boundingBox = deck.boundingBox!.clone();
  if (sheets.length) g.boundingSphere.getBoundingBox(g.boundingBox);
  deck.dispose(); quad.dispose(); wisp?.dispose();
  return { geo: g, deck: nDeckIdx, sheets: nSheetIdx, wisps: nWispIdx };
}

const GLOW = new THREE.Color(DECK_GLOW.colour);

/** The fog deck (every preset), the sheets and the wisps (Medium and up): one mesh, one update. */
export function fogExtras(_track: Track, ctx: ExtrasContext): CityExtra[] {
  const ground = groundTexture();
  const sheetTex = sheetTexture();
  const wispTex = wispTexture();
  const u = fogUniforms(ground);
  const wu = wispUniforms();
  wu.uWsTex.value = wispTex;
  const extra = { uFgSheetTex: { value: sheetTex }, uFgShown: { value: 0 } };
  const { geo, deck: nDeck, sheets: nSheets, wisps: nWisps } = fogGeometry(ctx.preset.name);
  const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true });
  // (kept two-sided in three's two passes, back faces then front: seen from under the bank the
  // layers' order shows, and one pass in the index's order would change it)
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u, wu, extra);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT_PARS}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT}`)
      .replace('#include <project_vertex>', `#include <project_vertex>\n${VERT_DROP}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${FRAG}`);
  };
  mat.customProgramCacheKey = () => 'bay-fog-2';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bay-fog-deck';
  mesh.renderOrder = 2;
  mesh.matrixAutoUpdate = false;
  geo.setDrawRange(0, nDeck + nSheets);

  let lastT = -1;
  return [{
    object: mesh,
    update(time: number, atm: Atmosphere, camera: THREE.Camera) {
      const dt = lastT < 0 ? 0 : Math.max(0, Math.min(0.5, time - lastT));
      lastT = time;
      const cover = FOG.cover(atm.hour, atm.rain);
      const night = nightOf(atm.lights);
      u.uFgBank.value.set(FOG.edge(cover), FOG.top(cover), cover, night);
      u.uFgDrift.value.x += DRIFT.x * dt;
      u.uFgDrift.value.y += DRIFT.z * dt;
      u.uFgLit.value.copy(atm.fogColor).lerp(atm.cloudLit, 0.6);
      u.uFgShade.value.copy(atm.fogColor).lerp(atm.cloudShade, 0.55);
      u.uFgHaze.value.copy(atm.fogSun).lerp(atm.cloudLit, 0.5);
      u.uFgGlow.value.copy(GLOW).multiplyScalar(DECK_GLOW.gain * night);
      u.uFgSun.value.copy(atm.sunDir);
      mesh.visible = cover > 0.002;
      extra.uFgShown.value = sheetsShown(ctx.preset.name, cover);
      const wisps = nWisps > 0 && wispUpdate(wu, time, atm, camera);
      geo.setDrawRange(0, nDeck + nSheets + (wisps ? nWisps : 0));
    },
    dispose() {
      geo.dispose(); mat.dispose(); ground.dispose(); sheetTex.dispose(); wispTex.dispose();
    },
  }];
}
