// The Amazon's three materials for everything static (CITY.md 3.2, LANDMARKS 2.2):
// - `amz-solid`: vertex colours times an `amz-atlas` cell, and the night glow from `amz-emit`;
// - `amz-leaf`: the scenery material (sway, light through the leaves) over an `amz-leafs` cut-out;
// - `amz-glow`: additive camera-facing quads that grow with the night.
// Geometry carries `uv` in tiles (the shader wraps it inside the cell), `aCell`, `aSway` and `aGlow`.
// The night is the world's `uLights`; the flicker reads `uTime`.

import * as THREE from 'three';
import { worldUniforms } from '../../../world/terrainMesh';
import { amzAtlases } from './atlas';

/** The cell lookup: `per` cells a row, 4 px gutters on `px`-texel cells in a `size` texture; the mip
 *  level is limited to 4 so cells never bleed. `uv` wraps inside the cell. */
const lookup = (per: number, size: number) => {
  const f = (x: number) => x.toFixed(6);
  const cellN = 1 / per, gut = 4 / size, inner = (size / per - 8) / size;
  return `
vec2 amzCellUv(float cell, vec2 uv) {
  vec2 c = vec2(mod(cell, ${f(per)}), floor(cell / ${f(per)}));
  vec2 o = vec2(c.x * ${f(cellN)}, 1.0 - (c.y + 1.0) * ${f(cellN)});
  return o + vec2(${f(gut)}) + fract(uv) * ${f(inner)};
}
float amzMip(vec2 uv) {
  vec2 t = uv * ${f(inner * size)};
  vec2 dx = dFdx(t), dy = dFdy(t);
  return clamp(0.5 * log2(max(max(dot(dx, dx), dot(dy, dy)), 1e-8)), 0.0, 4.0);
}`;
};

export interface AmzMaterials {
  solid: THREE.MeshStandardMaterial;
  leaf: THREE.MeshStandardMaterial;
  glow: THREE.ShaderMaterial;
  dispose(): void;
}

/** A fresh set of the three materials over the shared atlases (painted on the first call). The
 *  caller disposes it; dispose also frees the atlases' GPU copies (they upload again if used). */
export function amzMaterials(): AmzMaterials {
  const tex = amzAtlases();

  const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  solid.name = 'amz-solid';
  solid.onBeforeCompile = (sh) => {
    sh.uniforms.uAtlas = { value: tex.atlas };
    sh.uniforms.uEmit = { value: tex.emit };
    sh.uniforms.uLights = worldUniforms.uLights;
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aCell;\nattribute float aGlow;\nvarying vec2 vAmzUv;\nvarying float vAmzCell;\nvarying float vAmzGlow;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n  vAmzUv = uv; vAmzCell = aCell; vAmzGlow = aGlow;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uAtlas; uniform sampler2D uEmit; uniform float uLights; uniform float uTime;
varying vec2 vAmzUv; varying float vAmzCell; varying float vAmzGlow;
${lookup(8, 1024)}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  float amzL = amzMip(vAmzUv);
  diffuseColor.rgb *= textureLod(uAtlas, amzCellUv(floor(vAmzCell + 0.5), vAmzUv), amzL).rgb;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  if (vAmzGlow > 0.5) {
    float amzG = floor(vAmzGlow + 0.5);
    float amzFl = 0.82 + 0.18 * sin(uTime * (7.0 + 3.0 * fract(amzG * 0.618)) + amzG);
    totalEmissiveRadiance += textureLod(uEmit, amzCellUv(amzG, vAmzUv), max(amzL - 1.0, 0.0)).rgb * uLights * amzFl * 2.2;
  }`);
  };
  solid.customProgramCacheKey = () => 'amz-solid';

  // the scenery material's leaf light (world/scenery.ts, copied: importing it would loop through every
  // city's art), with the sway law changed for world-space merges: a fixed reach, phased per vertex.
  // A negative sway is rigid and less back-lit by the low sun (-0.5: not at all; the Mother Tree's far
  // crown, so it reads as a dark silhouette in the sunset rather than a glare-washed blur)
  const leaf = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  leaf.name = 'amz-leaf';
  leaf.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = worldUniforms.uTime;
    sh.uniforms.uLeafs = { value: tex.leafs };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aSway;\nattribute float aCell;\nuniform float uTime;\nvarying float vSway;\nvarying vec2 vAmzUv;\nvarying float vAmzCell;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
  vSway = aSway; vAmzUv = uv; vAmzCell = aCell;
  if (aSway > 0.0) {
    float ph = dot(transformed.xz, vec2(0.05, 0.04));
    float w = sin(uTime * 1.1 + ph) * 0.6 + sin(uTime * 2.3 + ph * 1.7) * 0.25;
    float k = aSway * 0.45;
    transformed.x += w * k;
    transformed.z += w * k * 0.6;
  }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uLeafs;
varying float vSway; varying vec2 vAmzUv; varying float vAmzCell;
${lookup(4, 512)}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
  diffuseColor *= textureLod(uLeafs, amzCellUv(floor(vAmzCell + 0.5), vAmzUv), amzMip(vAmzUv));`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  #ifdef USE_FOG
  {
    vec3 dwV = normalize(vFogDir);
    float back = pow(max(dot(dwV, dwSunView.xyz), 0.0), 3.0);
    vec3 sunV = normalize((viewMatrix * vec4(dwSunView.xyz, 0.0)).xyz);
    float shaded = 1.0 - max(dot(normal, sunV), 0.0);
    totalEmissiveRadiance += diffuseColor.rgb * dwSunGlow * back * (0.4 + 0.6 * shaded) * 4.0 * clamp(vSway + 0.5, 0.0, 1.0);
  }
  #endif`);
  };
  leaf.customProgramCacheKey = () => 'amz-leaf';

  const glow = new THREE.ShaderMaterial({
    name: 'amz-glow',
    uniforms: { uLights: worldUniforms.uLights, uTime: worldUniforms.uTime },
    vertexShader: `
attribute vec2 aCorner; attribute float aSize; attribute vec3 color;
uniform float uLights; uniform float uTime;
varying vec2 vC; varying vec3 vCol;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  float fl = 0.85 + 0.15 * sin(uTime * 8.0 + position.x * 1.7 + position.z);
  mv.xy += aCorner * aSize * uLights * fl;
  vC = aCorner; vCol = color;
  gl_Position = projectionMatrix * mv;
}`,
    fragmentShader: `
uniform float uLights;
varying vec2 vC; varying vec3 vCol;
void main() {
  float r = length(vC);
  float a = pow(max(0.0, 1.0 - r), 2.2);
  gl_FragColor = vec4(vCol * a * uLights * 1.6, 1.0);
}`,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    blending: THREE.AdditiveBlending,
  });

  return {
    solid, leaf, glow,
    dispose() {
      solid.dispose(); leaf.dispose(); glow.dispose();
      tex.atlas.dispose(); tex.leafs.dispose(); tex.emit.dispose();
    },
  };
}
