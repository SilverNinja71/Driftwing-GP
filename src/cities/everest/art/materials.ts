// Everest's shared uniforms, palette and four materials (CITY.md 3.1-3.2).
//
// Module scope holds only plain data and the EV uniforms: every material is made the first time a
// builder asks for it (src/cities/art.ts imports every city's art at boot, whichever city races).
//
//   M_HIMAL()  A: every opaque kit; vertex colours, atlas A (+ emissive and ORM twins), snow on top faces
//   M_CLOTH()  F: flags, banners, ladder rungs, the bridge deck; atlas F, double-sided, sways in the wind
//   M_ICE()    I: snout, pinnacles, seracs, the Sky Gate arch; M_ICE(true) is the cave's copy (EV.uCaveGlow)
//   M_GLOW()   G: additive light shafts and under-glows
//
// Geometry attributes the materials read (all optional; missing ones read as 0 / the plain cell):
//   A: `uv` in cell repeats, `aRect` (u0, v0, du, dv: the atlas cell), `aSnow` (0-1), `aGlow` (0-1),
//      `color` (vertex colour).
//   F: `uv` (0-1 over the cloth), `aCell` (atlas F cell 0-7), `aPhase` (sway phase); per instance or
//      per vertex.

import * as THREE from 'three';
import { worldUniforms } from '../../../world/terrainMesh';
import { atlasA, atlasCell, atlasF, CELL } from './atlas';

// a geometry without `aRect` reads the plain white cell
const PLAIN = atlasCell(CELL.plain[0], CELL.plain[1]);

/** The city's shared uniforms: one object, never reallocated. Writers set `.value` in place
 *  (P3's weather: uSnowCover, uWind, uGust, uWindDir; P2's cave light: uCaveGlow). */
export const EV = {
  /** 0.35 + 0.55 * snow (P3's weather extra) */
  uSnowCover: { value: 0.35 },
  /** WIND_BASE plus the height term (P3) */
  uWind: { value: 0.5 },
  /** gust(t) from sky.ts (P3) */
  uGust: { value: 0.55 },
  /** the direction the wind blows toward, in x/z (P3) */
  uWindDir: { value: new THREE.Vector2(0, -1) },
  /** 0 outside, 1 inside the Blue Cathedral (P2) */
  uCaveGlow: { value: 0 },
};

/** The palette (sRGB): LANDMARKS 2.1 for everything built, with snow `#dfe6ec` everywhere (CITY.md 3.1). */
export const PAL = {
  white: '#efe9dc', lime: '#e6dfcf', maroon: '#6c1e18', red: '#a8261c', gold: '#d6a63a', ochre: '#c48a3a',
  tinGreen: '#3f7b5a', tinBlue: '#4d7f8c', tinRed: '#9b3b2a', winBlue: '#2f5f8f', winGreen: '#3f8f4f',
  stone: '#8b8174', dstone: '#6a6158', flagstone: '#7d7466', timber: '#6b4a2e', dtimber: '#3e2a1b',
  orange: '#e8742a', yellow: '#efc23a', barrel: '#3b7fc4', yak: '#2a2320', hair: '#3a302a',
  alu: '#b8bec6', rope: '#d9c27a', black: '#1c1a19',
  snow: '#dfe6ec',
  // ice (ATMOSPHERE 4.5)
  iceDeep: '#3f9fc0', iceLight: '#bfe4ef', iceTop: '#f2f8fb', iceEmit: '#0c3a48', iceRim: '#2aa8c8',
  // the five flag colours, always in this order: blue, white, red, green, yellow
  flags: ['#2f6fc0', '#f3f1ea', '#c8392b', '#3f8f4f', '#efc23a'],
} as const;

// emissive strengths (ATMOSPHERE 9): atlas A's emissive twin carries the colour, these the radiance
const GLOW_A = 1.6;

let mHimal: THREE.MeshStandardMaterial | null = null;
let mCloth: THREE.MeshStandardMaterial | null = null;
const mIce: (THREE.MeshStandardMaterial | null)[] = [null, null];
let mGlow: THREE.MeshBasicMaterial | null = null;

const himalSnow = { value: new THREE.Color(PAL.snow) };

/** The ice colours (ATMOSPHERE 4.5), shared by every material on M_HIMAL's program. */
const ICE_COLOURS = {
  uIceDeep: { value: new THREE.Color(PAL.iceDeep) }, uIceLight: { value: new THREE.Color(PAL.iceLight) },
  uIceTop: { value: new THREE.Color(PAL.iceTop) }, uIceEmit: { value: new THREE.Color(PAL.iceEmit) },
  uIceRim: { value: new THREE.Color(PAL.iceRim) },
};
/** uIce 1 turns a copy of M_HIMAL into M_ICE; uIceCave is EV.uCaveGlow on the cave's copy, else 0. */
type IceUniforms = { uIce: { value: number }; uIceCave: { value: number } };
const NOT_ICE: IceUniforms = { uIce: { value: 0 }, uIceCave: { value: 0 } };

/** M_HIMAL's shader changes, with the uniform that scales its glow after dark (`uLights`, or a
 *  constant for a copy that always glows). Every material using it shares one program. */
function himalCompile(sh: THREE.WebGLProgramParametersWithUniforms, lights: { value: number }, ice: IceUniforms = NOT_ICE) {
  const snow = himalSnow;

    sh.uniforms.uSnowCover = EV.uSnowCover;
    sh.uniforms.uLights = lights;
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.uniforms.uSnowCol = snow;
    Object.assign(sh.uniforms, ICE_COLOURS);
    sh.uniforms.uIce = ice.uIce;
    sh.uniforms.uIceCave = ice.uIceCave;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 aRect; attribute float aSnow; attribute float aGlow;
varying vec4 vRect; varying float vSnow; varying float vGlow; varying vec3 vEvN; varying vec3 vEvTint;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vRect = aRect; vSnow = aSnow; vGlow = aGlow;
#ifdef USE_INSTANCING_COLOR
vEvTint = instanceColor.rgb;
#else
vEvTint = vec3(1.0);
#endif`)
      .replace('#include <defaultnormal_vertex>', '#include <defaultnormal_vertex>\nvEvN = inverseTransformDirection(transformedNormal, viewMatrix);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform float uSnowCover; uniform float uLights; uniform float uTime; uniform vec3 uSnowCol;
uniform float uIce; uniform float uIceCave;
uniform vec3 uIceDeep; uniform vec3 uIceLight; uniform vec3 uIceTop; uniform vec3 uIceEmit; uniform vec3 uIceRim;
varying vec4 vRect; varying float vSnow; varying float vGlow; varying vec3 vEvN; varying vec3 vEvTint;`)
      .replace('#include <map_fragment>', `vec4 evR = vRect.z > 0.0 ? vRect : vec4(${PLAIN.u0.toFixed(6)}, ${PLAIN.v0.toFixed(6)}, ${(PLAIN.u1 - PLAIN.u0).toFixed(6)}, ${(PLAIN.v1 - PLAIN.v0).toFixed(6)});
vec2 evUv = evR.xy + fract(vMapUv) * evR.zw;
diffuseColor *= texture2D(map, evUv);`)
      .replace('#include <color_fragment>', `#include <color_fragment>
float evSnow = uIce > 0.5 ? 0.0 : clamp(vSnow * uSnowCover * 1.6 - 0.1, 0.0, 1.0);
diffuseColor.rgb = mix(diffuseColor.rgb, uSnowCol, evSnow);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness * texture2D(roughnessMap, evUv).g;
roughnessFactor = mix(roughnessFactor, 0.6, evSnow);`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = metalness * texture2D(metalnessMap, evUv).b * (1.0 - evSnow);`)
      .replace('#include <emissivemap_fragment>', `float evFlick = 0.9 + 0.1 * sin(uTime * 7.3 + evUv.x * 97.0) * sin(uTime * 3.1 + evUv.y * 53.0);
totalEmissiveRadiance *= texture2D(emissiveMap, evUv).rgb * (${GLOW_A.toFixed(2)} * uLights * evFlick * (1.0 - evSnow));
totalEmissiveRadiance += diffuseColor.rgb * vGlow * uLights * 1.4;
if (uIce > 0.5) {
  // M_ICE (ATMOSPHERE 4.5): the instance's tint (no vertex colour), deep blue face-on, pale at
  // grazing angles, white on top, a faint glow and a rim; the cave's copy glows with uCaveGlow
  float evNdv = abs(dot(normal, normalize(vViewPosition)));
  float evUp = smoothstep(0.6, 0.9, normalize(vEvN).y);
  diffuseColor.rgb = vEvTint * mix(mix(uIceLight, uIceDeep, evNdv), uIceTop, evUp);
  float evRim = pow(1.0 - evNdv, 3.0);
  totalEmissiveRadiance = uIceEmit * 0.35 + uIceRim * 0.25 * evRim + uIceCave * (uIceDeep * 0.35 + uIceRim * 0.4 * evRim);
}`);
  }

/** A: every opaque kit (Mesh and InstancedMesh alike; per-instance colour multiplies the vertex colour). */
export function M_HIMAL(): THREE.MeshStandardMaterial {
  if (mHimal) return mHimal;
  const at = atlasA();
  const m = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: at.map,
    emissiveMap: at.emissive,
    emissive: new THREE.Color(1, 1, 1),
    roughnessMap: at.orm,
    metalnessMap: at.orm,
    roughness: 1,
    metalness: 1,
  });
  m.onBeforeCompile = (sh) => himalCompile(sh, worldUniforms.uLights);
  m.customProgramCacheKey = () => 'everest-himal';
  m.name = 'everest-himal';
  return (mHimal = m);
}

let plainTex: { white: THREE.DataTexture; black: THREE.DataTexture } | null = null;
let iceOrm: THREE.DataTexture | null = null;
const tex1 = (r: number, g: number, b: number, srgb: boolean) => {
  const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
};

/** A copy of M_HIMAL that shares its shader program (the cave's shell; CITY.md 6.4): its own colour,
 *  emissive and roughness textures sampled over the whole of uv (its geometry's `aRect` is
 *  (0, 0, 1, 1)), a constant roughness, and a constant glow in place of `uLights` (emissive map x 1.6
 *  x `glow`, and `aGlow` x 1.4 x `glow`). */
export function himalCopy(o: { name: string; emissiveMap?: THREE.Texture; roughness: number; glow: number }): THREE.MeshStandardMaterial {
  const base = M_HIMAL();
  plainTex ??= { white: tex1(255, 255, 255, true), black: tex1(0, 0, 0, true) };
  const m = base.clone();
  m.map = plainTex.white;
  m.emissiveMap = o.emissiveMap ?? plainTex.black;
  // G is the roughness, B the metalness (none)
  const orm = tex1(255, Math.round(o.roughness * 255), 0, false);
  m.roughnessMap = orm;
  m.metalnessMap = orm;
  const lights = { value: o.glow };
  m.onBeforeCompile = (sh) => himalCompile(sh, lights);
  m.customProgramCacheKey = base.customProgramCacheKey;
  m.name = o.name;
  return m;
}

/** F: cloth (flags, banners, rungs, the deck mesh): atlas F, double-sided, sways with EV's wind, lit
 *  through by the sun from behind. */
export function M_CLOTH(): THREE.MeshStandardMaterial {
  if (mCloth) return mCloth;
  const m = new THREE.MeshStandardMaterial({
    map: atlasF(),
    side: THREE.DoubleSide,
    alphaTest: 0.5,
    roughness: 0.92,
    metalness: 0,
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.uniforms.uWind = EV.uWind;
    sh.uniforms.uGust = EV.uGust;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute float aCell; attribute float aPhase;
uniform float uTime; uniform float uWind; uniform float uGust;`)
      .replace('#include <uv_vertex>', `#include <uv_vertex>
vMapUv = vec2((mod(aCell, 4.0) + uv.x) / 4.0, (1.0 - floor(aCell / 4.0) + uv.y) / 2.0);`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
float evX = instanceMatrix[3].x + instanceMatrix[3].z * 0.7;
#else
float evX = position.x + position.z * 0.7;
#endif
float evG = uGust;
float evFlap = sin(uTime * (6.0 + 6.0 * evG) + evX * 0.8 + aPhase) * (0.35 + 0.65 * evG);
transformed.z += evFlap * (1.0 - uv.y) * (0.05 + 0.1 * uWind);`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
#if NUM_DIR_LIGHTS > 0
totalEmissiveRadiance += diffuseColor.rgb * directionalLights[0].color * 0.25 * max(0.0, -dot(normal, directionalLights[0].direction));
#endif`);
  };
  m.customProgramCacheKey = () => 'everest-cloth';
  m.name = 'everest-cloth';
  return (mCloth = m);
}

/** I: glacier and cave ice (ATMOSPHERE 4.5). `cave` gives the cathedral's copy, which glows with
 *  EV.uCaveGlow. A copy of M_HIMAL with uIce set, so the ice draws with M_HIMAL's shader program (one
 *  program to compile, not three): white maps, roughness 0.22, no metal, no snow; the colour comes
 *  from the view angle and the normal (and the instance's tint), not from vertex colours. */
export function M_ICE(cave = false): THREE.MeshStandardMaterial {
  const k = cave ? 1 : 0;
  const had = mIce[k];
  if (had) return had;
  const base = M_HIMAL();
  plainTex ??= { white: tex1(255, 255, 255, true), black: tex1(0, 0, 0, true) };
  iceOrm ??= tex1(255, 255, 255, false);
  const m = base.clone();
  m.map = plainTex.white;
  m.emissiveMap = plainTex.black;
  m.roughnessMap = iceOrm;
  m.metalnessMap = iceOrm;
  m.roughness = 0.22;
  m.metalness = 0;
  const ice: IceUniforms = { uIce: { value: 1 }, uIceCave: cave ? EV.uCaveGlow : { value: 0 } };
  const lights = { value: 0 };
  m.onBeforeCompile = (sh) => himalCompile(sh, lights, ice);
  m.customProgramCacheKey = base.customProgramCacheKey;
  m.name = cave ? 'everest-ice-cave' : 'everest-ice';
  return (mIce[k] = m);
}

/** G: additive light (shafts, under-glows, the cave's glow cone); colour from vertex colours. */
export function M_GLOW(): THREE.MeshBasicMaterial {
  if (mGlow) return mGlow;
  mGlow = new THREE.MeshBasicMaterial({
    vertexColors: true,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  mGlow.name = 'everest-glow';
  return mGlow;
}
