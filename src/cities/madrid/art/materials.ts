// Madrid's three static materials: M_CITY (atlas A), M_GLOW (atlas C, emissive) and M_CROWD
// (atlas D, alpha-tested), each a MeshStandardMaterial changed in onBeforeCompile so it keeps
// fog, shadows and tone mapping, plus instanced twins for the fabric and furniture. Geometry
// carries the per-vertex attributes the Kit writes (core.ts): uv (metres along the face; v is the
// height above the piece's base), aCell (the atlas rectangle), aTile (metres per tile), aMat (the
// material class), aSeed (which windows light, phases) and aVar (the variant, for instancing).

import * as THREE from 'three';
import { worldUniforms } from '../../../world/terrainMesh';
import { ARMS_UP_DV, atlasA, atlasC, atlasD } from './atlas';

/** The 16 material classes of M_CITY (aMat). */
export const MAT = {
  STONE: 0, BRICK: 1, STUCCO: 2, COPPER: 3, BRONZE: 4, GILT: 5, SLATE: 6, ZINC: 7,
  GLASS_OFFICE: 8, GLASS_BRONZE: 9, PITCH: 10, SEATS: 11, PAVING: 12, WATER_STONE: 13, TIMBER: 14, IRON: 15,
} as const;

/** M_GLOW's emissive modes (aMat on glow geometry). */
export const GLOW = {
  /** on with the night: x atm.lights */
  NIGHT: 0,
  /** LED that shows by day too (La Caldera's rim ribbon, portal outline): max(lights, uLedDay) */
  LED_DAY: 1,
  /** floods: max(lights, uFloodFloor) (the storm lights them by day) */
  FLOOD: 2,
  /** chase bulbs running along the strip with uChase */
  CHASE: 3,
  /** screens: cycle the four panels every few seconds (LED day floor too) */
  SCREEN: 4,
  /** neon that flickers a little at night */
  NEON: 5,
} as const;

/** M_CROWD's classes (aMat on crowd geometry). */
export const CROWD = {
  /** tifo, cards, banners: no motion */
  STATIC: 0,
  /** figures: bounce, the wave, the arms-up swap and phone sparkle at night */
  FIGURES: 1,
} as const;

/**
 * Per-class values: [roughness, metalness, wet darkening, lit window share] and
 * [warm windows (1) or cool (0), uplight strength, uplight height m, roughness drop when wet].
 */
export const MAT_TABLE: [number, number, number, number, number, number, number, number][] = [
  /* stone        */ [0.82, 0, 0.22, 0.32, 1, 0.22, 14, 0.25],
  /* brick        */ [0.88, 0, 0.25, 0.45, 1, 0, 0, 0.2],
  /* stucco       */ [0.86, 0, 0.18, 0.45, 1, 0, 0, 0.2],
  /* copper       */ [0.38, 0.85, 0.05, 0, 1, 0, 0, 0.15],
  /* bronze       */ [0.45, 0.8, 0.05, 0, 1, 0.15, 6, 0.12],
  /* gilt         */ [0.25, 1, 0, 0, 1, 0, 0, 0.05],
  /* slate        */ [0.6, 0.15, 0.25, 0, 1, 0, 0, 0.25],
  /* zinc         */ [0.5, 0.6, 0.1, 0.3, 1, 0, 0, 0.15],
  /* glass office */ [0.08, 0.9, 0, 0.36, 0, 0, 0, 0],
  /* glass bronze */ [0.08, 0.9, 0, 0.36, 1, 0, 0, 0],
  /* pitch        */ [0.95, 0, 0.2, 0, 1, 0, 0, 0.1],
  /* seats        */ [0.6, 0, 0.1, 0, 1, 0, 0, 0.2],
  /* paving       */ [0.85, 0, 0.35, 0, 1, 0, 0, 0.4],
  /* water-stone  */ [0.7, 0, 0.3, 0, 1, 0, 0, 0.3],
  /* timber       */ [0.8, 0, 0.25, 0.4, 1, 0, 0, 0.2],
  /* iron         */ [0.55, 0.7, 0.05, 0, 1, 0, 0, 0.15],
];

/** Madrid's shared uniforms, next to the engine's worldUniforms (uTime, uWet; uLights is the engine's own). */
export const MADRID_U = {
  uLights: worldUniforms.uLights,
  /** the stadium wave's angle round the bowl (radians, 0 = north, clockwise) */
  uWavePhi: { value: 0 },
  /** chase position along the bulb strips (in tiles) */
  uChase: { value: 0 },
  /** 0..1 while a wing gate is live (the portals' LED brightens) */
  uGateLive: { value: 0 },
  /** the leader's (or camera's) z, for effects that follow it */
  uLeaderZ: { value: 0 },
  /** the floods' floor by day (the storm turns them on) */
  uFloodFloor: { value: 0 },
  /** the LED day floor */
  uLedDay: { value: 0.55 },
  /** crowd bounce amount (0 still, 1 cheering) */
  uBounce: { value: 0.6 },
  uAtlasA: { value: null as THREE.Texture | null },
  uAtlasC: { value: null as THREE.Texture | null },
  uAtlasD: { value: null as THREE.Texture | null },
};

const tableA = MAT_TABLE.map((r) => new THREE.Vector4(r[0], r[1], r[2], r[3]));
const tableB = MAT_TABLE.map((r) => new THREE.Vector4(r[4], r[5], r[6], r[7]));
const U_TABLE = { uMatA: { value: tableA }, uMatB: { value: tableB } };

const HEAD_V = /* glsl */ `
attribute vec4 aCell;
attribute vec2 aTile;
attribute float aMat;
attribute float aSeed;
attribute float aVar;
varying vec2 vUvM;
varying vec4 vCell;
varying vec2 vTile;
varying float vMat;
varying float vSeed;
uniform float uTime;
`;
const HEAD_F = /* glsl */ `
varying vec2 vUvM;
varying vec4 vCell;
varying vec2 vTile;
varying float vMat;
varying float vSeed;
uniform float uTime;
uniform float uWet;
uniform float uLights;
float mHash(vec2 p) { vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
`;
/** instanced twins: a vertex whose variant isn't the instance's kind collapses to a point */
const INSTANCE_V = /* glsl */ `
#ifdef USE_INSTANCING
attribute float iKind;
#endif
`;
const COLLAPSE = /* glsl */ `
#ifdef USE_INSTANCING
if (abs(aVar - iKind) > 0.5) transformed = vec3(0.0);
#endif
`;
const PASS_V = /* glsl */ `
vUvM = uv; vCell = aCell; vTile = max(aTile, vec2(0.001)); vMat = aMat; vSeed = aSeed;
`;

function patchCommon(sh: THREE.WebGLProgramParametersWithUniforms, instanced: boolean, extraV: string, extraF: string) {
  Object.assign(sh.uniforms, MADRID_U, U_TABLE, { uTime: worldUniforms.uTime, uWet: worldUniforms.uWet });
  sh.vertexShader = sh.vertexShader
    .replace('#include <common>', `#include <common>\n${HEAD_V}${instanced ? INSTANCE_V : ''}${extraV}`)
    .replace('#include <begin_vertex>', `#include <begin_vertex>\n${PASS_V}${instanced ? COLLAPSE : ''}`);
  sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\n${HEAD_F}${extraF}`);
}

/** sample a tiled atlas cell with gradients taken before the wrap (no seams at tile edges) */
const SAMPLE = (tex: string, extra = '') => /* glsl */ `
vec2 mG = vUvM / vTile;
// the atlas runs down from the canvas top while v runs up the wall
vec2 mUV = vCell.xy + vec2(fract(mG.x), 1.0 - fract(mG.y)) * vCell.zw;
${extra}
vec4 mTex = textureGrad(${tex}, mUV, dFdx(mG) * vCell.zw, dFdy(mG) * vCell.zw);
`;

function makeCity(instanced: boolean) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 });
  m.name = instanced ? 'madrid-city-i' : 'madrid-city';
  m.onBeforeCompile = (sh) => {
    patchCommon(sh, instanced,
      'uniform vec4 uMatA[16];\nuniform vec4 uMatB[16];\nvarying vec4 vMA;\nvarying vec4 vMB;\n',
      'uniform sampler2D uAtlasA;\nvarying vec4 vMA;\nvarying vec4 vMB;\n');
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
int mi = int(aMat + 0.5); vMA = uMatA[mi]; vMB = uMatB[mi];`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', `${SAMPLE('uAtlasA')}
diffuseColor.rgb *= mTex.rgb;
// wet stone and clay darken in the rain
diffuseColor.rgb *= 1.0 - vMA.z * uWet;`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = clamp(vMA.x + (vSeed / 255.0 - 0.5) * (vMA.y > 0.5 ? 0.2 : 0.06) - vMB.w * uWet, 0.04, 1.0);
float mWin = clamp((0.95 - mTex.a) * 2.2, 0.0, 1.0);
roughnessFactor = mix(roughnessFactor, 0.08, mWin);`)
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = mix(vMA.y, 0.6, mWin);')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
// windows: a hashed share of the bays light at night; warm homes, cool offices
float mLit = step(1.0 - uLights * vMA.w, mHash(floor(mG) + vec2(vSeed * 0.731, vSeed * 1.37)));
totalEmissiveRadiance += mWin * mLit * uLights * mix(vec3(0.62, 0.78, 1.0) * 0.8, vec3(1.0, 0.72, 0.38) * 1.6, vMB.x);
// floodlit monuments: an uplight that fades with the height above the piece's base
totalEmissiveRadiance += uLights * vMB.y * diffuseColor.rgb * smoothstep(vMB.z, 0.0, vUvM.y) * step(0.001, vMB.z);`);
  };
  m.customProgramCacheKey = () => m.name;
  return m;
}

function makeGlow(instanced: boolean) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, color: 0x111111, roughness: 0.5, metalness: 0 });
  m.name = instanced ? 'madrid-glow-i' : 'madrid-glow';
  m.visible = false; // until atlas C is painted (after the first frame)
  m.onBeforeCompile = (sh) => {
    patchCommon(sh, instanced, '', `uniform sampler2D uAtlasC;
uniform float uChase; uniform float uLedDay; uniform float uFloodFloor; uniform float uGateLive;
`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <color_fragment>', '')
      .replace('#include <map_fragment>', `${SAMPLE('uAtlasC', `
int gm = int(vMat + 0.5);
// screens cycle their four panels (each a quarter of the atlas wide)
if (gm == 4) mUV.x = fract(mUV.x + 0.25 * mod(floor(uTime / 5.0 + vSeed), 4.0));
if (gm == 3) { mUV.x = vCell.x + fract(mG.x - uChase) * vCell.z; }`)}
diffuseColor.rgb *= mTex.rgb;`)
      .replace('#include <emissivemap_fragment>', `
float gOn = uLights;
if (gm == 1 || gm == 4) gOn = max(uLights, uLedDay) * (1.0 + 0.6 * uGateLive);
else if (gm == 2) gOn = max(uLights, uFloodFloor);
else if (gm == 5) gOn = uLights * (0.88 + 0.12 * step(0.08, mHash(vec2(floor(uTime * 12.0), vSeed))));
totalEmissiveRadiance = mTex.rgb * vColor.rgb * gOn;`);
  };
  m.customProgramCacheKey = () => m.name;
  return m;
}

function makeCrowd(instanced: boolean) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  m.name = instanced ? 'madrid-crowd-i' : 'madrid-crowd';
  m.visible = false; // until atlas D is painted
  m.onBeforeCompile = (sh) => {
    patchCommon(sh, instanced, 'uniform float uWavePhi;\nuniform float uBounce;\nvarying float vUp;\n',
      `uniform sampler2D uAtlasD;\nvarying float vUp;\n`);
    sh.vertexShader = sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vUp = 0.0;
if (aMat > 0.5) {
  // the wave: a pulse running round the bowl by the card's angle (aSeed), plus a cheering bounce
  float ph = aSeed / 255.0 * 6.2831853;
  float d = atan(sin(ph - uWavePhi), cos(ph - uWavePhi));
  float wv = exp(-d * d * 14.0);
  transformed.y += 0.14 * uBounce * max(0.0, sin(uTime * 8.0 + aSeed * 0.7)) + 0.5 * wv;
  vUp = step(0.45, wv);
}`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <map_fragment>', `${SAMPLE('uAtlasD', `if (vUp > 0.5 && vCell.y < 0.5) mUV.y += ${ARMS_UP_DV.toFixed(4)};`)}
diffuseColor *= mTex;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
// phone lights in the crowd after dark
if (vMat > 0.5) totalEmissiveRadiance += vec3(0.9, 0.95, 1.0) * step(0.997, mHash(floor(mG * vec2(10.0, 1.0)) + floor(uTime * 2.0) + vSeed)) * uLights * 2.0;`);
  };
  m.customProgramCacheKey = () => m.name;
  return m;
}

export const M_CITY = makeCity(false);
export const M_GLOW = makeGlow(false);
export const M_CROWD = makeCrowd(false);
/** instanced twins: the same look, plus the per-instance `iKind` attribute that collapses vertices of other variants */
export const M_CITY_I = makeCity(true);
export const M_GLOW_I = makeGlow(true);
export const M_CROWD_I = makeCrowd(true);

/** The material for a MatId. */
export function materialOf(mat: 'city' | 'glow' | 'crowd', instanced = false) {
  if (mat === 'city') return instanced ? M_CITY_I : M_CITY;
  if (mat === 'glow') return instanced ? M_GLOW_I : M_GLOW;
  return instanced ? M_CROWD_I : M_CROWD;
}

/** Paint atlas A now (before the first frame); 1024 on Low. Safe to call again. */
export function ensureAtlasA(low: boolean, aniso = 1) {
  const t = atlasA(low, aniso);
  if (t) MADRID_U.uAtlasA.value = t;
  return t;
}
/** Paint atlas C (after the first frame) and show M_GLOW. */
export function ensureAtlasC() {
  if (MADRID_U.uAtlasC.value) return;
  const t = atlasC();
  if (!t) return;
  MADRID_U.uAtlasC.value = t;
  M_GLOW.visible = M_GLOW_I.visible = true;
}
/** Paint atlas D (after the first frame) and show M_CROWD. */
export function ensureAtlasD() {
  if (MADRID_U.uAtlasD.value) return;
  const t = atlasD();
  if (!t) return;
  MADRID_U.uAtlasD.value = t;
  M_CROWD.visible = M_CROWD_I.visible = true;
}
