// The one material (CITY.md 3.1): every building, prop shape, boat and crowd figure uses this
// MeshStandardMaterial. Albedo = vertex colour x 2 x the atlas luminance in the vertex's cell. The
// night terms all scale with GR_U.uLights (Atmosphere.lights): lit windows, church windows, the
// monuments' floodlight and a little moonlight on whitewash and domes. Uniform and attribute names
// are final from the freeze commit.

import * as THREE from 'three';
import { atlasTexture, ATLAS } from './atlas';
import { CELL } from './geo';

/** Shared uniforms: every extra's update sets them, so props and sites agree. */
export const GR_U = { uLights: { value: 0 }, uTime: { value: 0 } };

let shared: THREE.MeshStandardMaterial | null = null;

const f = (v: number) => v.toFixed(1);

/** The one shared instance. */
export function greekMaterial(): THREE.MeshStandardMaterial {
  if (shared) return shared;
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, map: atlasTexture() });
  m.name = 'greece-material';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uLights = GR_U.uLights;
    sh.uniforms.uTime = GR_U.uTime;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aCell;\nattribute vec2 aLit;\nvarying float vCell;\nvarying vec2 vLit;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell = aCell;\nvLit = aLit;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLights;\nuniform float uTime;\nvarying float vCell;\nvarying vec2 vLit;')
      .replace('#include <map_fragment>', `
  {
    // sample inside the vertex's cell only, with the uv's own gradients, so mips never bleed
    float cellId = floor(vCell + 0.5);
    vec2 cxy = vec2(mod(cellId, ${f(ATLAS.cells)}), floor(cellId / ${f(ATLAS.cells)}));
    float inner = ${f(ATLAS.cell - 2 * ATLAS.gutter)} / ${f(ATLAS.size)};
    vec2 cuv = (cxy * ${f(ATLAS.cell)} + ${f(ATLAS.gutter)}) / ${f(ATLAS.size)} + fract(vMapUv) * inner;
    vec4 atl = textureGrad(map, cuv, dFdx(vMapUv) * inner, dFdy(vMapUv) * inner);
    diffuseColor.rgb *= 2.0 * atl.r;
  }`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
  {
    float cellId = floor(vCell + 0.5);
    // lit windows, one by one as the night deepens
    if (abs(cellId - ${f(CELL.WINDOW)}) < 0.5 && vLit.x >= 0.0 && vLit.x < uLights * 0.55)
      totalEmissiveRadiance += vec3(1.0, 0.552, 0.188) * 1.6 * uLights;
    // church windows glow once it is properly dark
    if (abs(cellId - ${f(CELL.CHURCH_WINDOW)}) < 0.5 && uLights > 0.5)
      totalEmissiveRadiance += vec3(1.0, 0.745, 0.392) * uLights;
    // the monuments' floodlight
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.694, 0.352) * 0.9 * uLights * vLit.y;
    // moonlight keeps the villages legible
    if (abs(cellId - ${f(CELL.WHITEWASH)}) < 0.5 || abs(cellId - ${f(CELL.DOME)}) < 0.5)
      totalEmissiveRadiance += diffuseColor.rgb * 0.05 * uLights;
  }`);
  };
  shared = m;
  return m;
}
