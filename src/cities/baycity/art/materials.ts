// The bay city's look core (CITY.md section 3.2): the three materials everything static uses, and
// the uniforms they share. One instance of each material for the whole city; `lookExtras` (the
// first module art.ts lists) sets the uniforms once a frame, with no allocation, then hands the
// track's glow batch over.
//
// bay-solid: MeshStandardMaterial, flat shaded, patched with onBeforeCompile. The atlas cell
//   (colour A) and the uv (in cell repeats) pick the atlas texel; the vertex colour (sRGB) tints
//   it. aLight.x lights windows (atlas alpha) in lit-floor patches at night; aLight.y floods the
//   part warm at night. uWet darkens; aSurf 1 is glass (roughness 0.3). The vertex shader drops
//   every vertex whose level (aBlock & 3) differs from uBlockLod[aBlock >> 2].
// bay-cut: the same, alpha-tested at 0.5 and double-sided; parts with aWide grow to at least
//   1.2 px on screen (wire widening), so cables and hangers never shimmer away.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { worldUniforms } from '../../../world/terrainMesh';
import { litFrac } from '../sky';
import { whiteMap, ATLAS, scheduleAtlas } from './atlas';
import { glowFor, resetGlow } from './glow';

/** The fabric's block-level table: 512 x 1, R8; entry b is the level block b shows (0 for 0). */
function blockTable(): THREE.DataTexture {
  const t = new THREE.DataTexture(new Uint8Array(512), 512, 1, THREE.RedFormat, THREE.UnsignedByteType);
  t.minFilter = THREE.NearestFilter; t.magFilter = THREE.NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

/** The look's shared uniforms (the lookExtras extra sets them every frame). */
export const LOOK = {
  uNight: { value: 0 },
  uLitFrac: { value: 0 },
  uTime: { value: 0 },
  uBlockLod: { value: blockTable() },
  /** the atlas (a 1 x 1 white map until it is painted) */
  uAtlas: { value: whiteMap() as THREE.Texture },
  /** the drawing buffer's height in pixels (wire widening) */
  uPxH: { value: 720 },
};

/** Set block b's shown level (0..3) in uBlockLod (the caller flags the texture for upload). */
export function setBlockLevel(block: number, level: number) {
  const t = LOOK.uBlockLod.value;
  (t.image.data as Uint8Array)[block & 511] = level & 3;
}

/** The share of lit window floors by hour (ATMOSPHERE section 9.3): the city's one copy, in sky.ts. */
export { litFrac };

export function smoothstep(e0: number, e1: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

// ------------------------------------------------------------------------------------- shaders

const GRID = ATLAS.grid.toFixed(1);
const GUT = (2 / ATLAS.cell).toFixed(6);

const VERT_PARS = /* glsl */ `
attribute vec4 color;
attribute vec2 aLight;
attribute float aSurf;
attribute float aBlock;
attribute vec3 aWide;
uniform sampler2D uBlockLod;
uniform float uPxH;
varying vec4 vBay;     // rgb: the tint (sRGB), a: the cell
varying vec2 vBayUv;
varying vec2 vBayLight;
varying float vBaySurf;
varying vec3 vBayW;
`;

/** CPU replica of the vertex test: true when the vertex is dropped. */
export function vertexDropped(aBlock: number, table: Uint8Array): boolean {
  const level = aBlock % 4, idx = Math.floor(aBlock / 4);
  return level !== table[idx];
}

const VERT_MAIN = (cut: boolean) => /* glsl */ `
vBay = color; vBayUv = uv; vBayLight = aLight; vBaySurf = aSurf;
${cut ? `
if (dot(aWide, aWide) > 0.01) {
  // wire widening: grow by 0.6 px either side at this distance
  vec4 bayMv = modelViewMatrix * vec4(transformed, 1.0);
  float bayPx = 2.0 * max(-bayMv.z, 0.1) / (projectionMatrix[1][1] * uPxH);
  transformed += normalize(aWide) * bayPx * 0.6;
}` : ''}
`;

const VERT_DROP = /* glsl */ `
vBayW = (modelMatrix * vec4(transformed, 1.0)).xyz;
{
  float bayLevel = mod(aBlock, 4.0);
  float bayIdx = floor(aBlock / 4.0 + 0.001);
  float bayShown = floor(texelFetch(uBlockLod, ivec2(int(bayIdx), 0), 0).r * 255.0 + 0.5);
  if (abs(bayLevel - bayShown) > 0.5) gl_Position = vec4(0.0, 0.0, 2.0, 1.0);
}
`;

const FRAG_PARS = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uNight;
uniform float uLitFrac;
uniform float uWet;
varying vec4 vBay;
varying vec2 vBayUv;
varying vec2 vBayLight;
varying float vBaySurf;
varying vec3 vBayW;
float bayHash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 bayLinear(vec3 c) { return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
vec4 bayTex;
`;

const FRAG_COLOR = (cut: boolean) => /* glsl */ `
{
  float cell = floor(vBay.a * 255.0 + 0.5);
  vec2 cxy = vec2(mod(cell, ${GRID}), floor(cell / ${GRID}));
  vec2 f = fract(vBayUv);
  float span = 1.0 - 2.0 * ${GUT};
  // cell row 0 is the canvas's top; the canvas texture is flipped, so v counts up from the bottom
  vec2 auv = vec2(cxy.x, ${GRID} - 1.0 - cxy.y) / ${GRID} + (${GUT} + f * span) / ${GRID};
  vec2 g = vBayUv * span / ${GRID};
  bayTex = textureGrad(uAtlas, auv, dFdx(g), dFdy(g));
  diffuseColor.rgb *= bayLinear(vBay.rgb) * bayTex.rgb;
${cut ? '  diffuseColor.a *= bayTex.a;' : ''}
  diffuseColor.rgb *= 1.0 - 0.25 * uWet;
}
`;

const FRAG_ROUGH = /* glsl */ `
roughnessFactor = mix(roughnessFactor, 0.3, step(0.5, vBaySurf));
roughnessFactor *= 1.0 - 0.4 * uWet;
`;

const FRAG_EMIT = (cut: boolean) => /* glsl */ `
if (uNight > 0.001) {
${cut ? '' : `  float lit = step(bayHash3(vec3(floor(vBayW.x / 4.0), floor(vBayW.z / 4.0), floor(vBayW.y / 3.4))), uLitFrac);
  totalEmissiveRadiance += uNight * vBayLight.x * bayTex.a * lit * vec3(1.0, 0.61, 0.25) * 1.4;`}
  // the flood: warm light washing the part's own colour (towers glow red out of the fog)
  totalEmissiveRadiance += uNight * vBayLight.y * vec3(1.0, 0.85, 0.66) * 0.5 * (0.04 + diffuseColor.rgb * 1.8);
}
`;

function patch(m: THREE.MeshStandardMaterial, cut: boolean) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uAtlas = LOOK.uAtlas;
    sh.uniforms.uNight = LOOK.uNight;
    sh.uniforms.uLitFrac = LOOK.uLitFrac;
    sh.uniforms.uBlockLod = LOOK.uBlockLod;
    sh.uniforms.uPxH = LOOK.uPxH;
    sh.uniforms.uWet = worldUniforms.uWet;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\n' + VERT_PARS)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_MAIN(cut))
      .replace('#include <project_vertex>', '#include <project_vertex>\n' + VERT_DROP);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + FRAG_PARS)
      .replace('#include <color_fragment>', FRAG_COLOR(cut))
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n' + FRAG_ROUGH)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + FRAG_EMIT(cut));
  };
  m.customProgramCacheKey = () => (cut ? 'bay-cut-1' : 'bay-solid-1');
}

let solidMat: THREE.MeshStandardMaterial | null = null;
let cutMat: THREE.MeshStandardMaterial | null = null;

/** `bay-solid`: the one opaque material for everything static. */
export function solid(): THREE.MeshStandardMaterial {
  if (!solidMat) {
    solidMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0, flatShading: true });
    solidMat.name = 'bay-solid';
    patch(solidMat, false);
  }
  return solidMat;
}

/** `bay-cut`: alpha-tested, double-sided, wire widening (railings, webs, cables, hangers). */
export function cut(): THREE.MeshStandardMaterial {
  if (!cutMat) {
    cutMat = new THREE.MeshStandardMaterial({ roughness: 0.7, metalness: 0.1, flatShading: true, alphaTest: 0.5, side: THREE.DoubleSide });
    cutMat.name = 'bay-cut';
    patch(cutMat, true);
  }
  return cutMat;
}

let cutDepthMat: THREE.MeshDepthMaterial | null = null;
/** The cut parts' shadow material: the atlas's coverage cuts the shadow too (railings, webs). */
export function cutDepth(): THREE.MeshDepthMaterial {
  if (!cutDepthMat) {
    const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide });
    m.name = 'bay-cut-depth';
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uAtlas = LOOK.uAtlas;
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nattribute vec4 color;\nvarying float vBayCell;\nvarying vec2 vBayUv;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvBayCell = color.a; vBayUv = uv;');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform sampler2D uAtlas;\nvarying float vBayCell;\nvarying vec2 vBayUv;')
        .replace('#include <alphatest_fragment>', `{
  float cell = floor(vBayCell * 255.0 + 0.5);
  vec2 cxy = vec2(mod(cell, ${GRID}), floor(cell / ${GRID}));
  float span = 1.0 - 2.0 * ${GUT};
  vec2 auv = vec2(cxy.x, ${GRID} - 1.0 - cxy.y) / ${GRID} + (${GUT} + fract(vBayUv) * span) / ${GRID};
  if (textureLod(uAtlas, auv, 0.0).a < 0.5) discard;
}`);
    };
    m.customProgramCacheKey = () => 'bay-cut-depth-1';
    cutDepthMat = m;
  }
  return cutDepthMat;
}

// ------------------------------------------------------------------------------------- extras

const _size = new THREE.Vector2();

/** The look's extras for a route: the uniforms' extra first, then the track's glow batch. */
export function lookExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  solid(); cut();
  resetGlow(track);
  const holder = new THREE.Group();
  holder.name = 'bay-look';
  let painted = false;
  const look: CityExtra = {
    object: holder,
    update(time: number, atm: Atmosphere) {
      LOOK.uNight.value = smoothstep(0.15, 0.85, atm.lights);
      LOOK.uLitFrac.value = litFrac(atm.hour);
      LOOK.uTime.value = time;
      if (ctx.renderer) {
        ctx.renderer.getDrawingBufferSize(_size);
        if (_size.y > 0) LOOK.uPxH.value = _size.y;
      }
      if (!painted) { painted = true; scheduleAtlas((t) => { LOOK.uAtlas.value = t; }); }
    },
    dispose() {
      solidMat?.dispose(); cutMat?.dispose(); cutDepthMat?.dispose();
    },
  };
  return [look, glowFor(track).extra(ctx)];
}
