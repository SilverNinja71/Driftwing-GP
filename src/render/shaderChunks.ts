// Global shader tweaks applied to every built-in material: height fog (valleys and the sea
// get misty, ridges stay clear) whose colour turns warm towards the sun and cool away from it,
// matching the sky's horizon so distant land melts into it.

import * as THREE from 'three';

let installed = false;

/** Shared by every material. Typed arrays are copied by reference when three.js clones a
 *  material's uniforms, so writing into these updates all of them at once. */
export const fogShared = {
  sunSide: new Float32Array(3), // haze colour looking towards the sun (linear)
  sunView: new Float32Array(4), // xyz: direction to the sun; w: unused
  sunGlow: new Float32Array(3), // sun glow added to the haze around the sun
};

const FOG_UNIFORMS = () => ({
  dwFogSun: { value: fogShared.sunSide },
  dwSunView: { value: fogShared.sunView },
  dwSunGlow: { value: fogShared.sunGlow },
});

/** GLSL: how far round towards the sun a horizontal direction looks (0 away .. 1 towards). */
export const sunSideGLSL = /* glsl */ `
float dwSunSide(vec3 d, vec3 sunDir) {
  vec2 a = normalize(d.xz + vec2(1e-5, 0.0));
  vec2 b = normalize(sunDir.xz + vec2(1e-5, 0.0));
  float w = clamp(dot(a, b) * 0.5 + 0.5, 0.0, 1.0);
  return w * w * w;
}`;

export function installShaderChunks() {
  if (installed) return;
  installed = true;
  THREE.ShaderChunk.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
  varying float vFogDepth;
  varying float vFogWorldY;
  varying vec3 vFogDir;
#endif`;
  THREE.ShaderChunk.fog_vertex = /* glsl */ `
#ifdef USE_FOG
  vFogDepth = - mvPosition.z;
  vec3 dwFogWP = (inverse(viewMatrix) * mvPosition).xyz;
  vFogWorldY = dwFogWP.y;
  vFogDir = dwFogWP - cameraPosition;
#endif`;
  THREE.ShaderChunk.fog_pars_fragment = /* glsl */ `
#ifdef USE_FOG
  uniform vec3 fogColor;
  uniform vec3 dwFogSun;
  uniform vec4 dwSunView;
  uniform vec3 dwSunGlow;
  varying float vFogDepth;
  varying float vFogWorldY;
  varying vec3 vFogDir;
  ${sunSideGLSL}
  #ifdef FOG_EXP2
    uniform float fogDensity;
  #else
    uniform float fogNear;
    uniform float fogFar;
  #endif
#endif`;
  THREE.ShaderChunk.fog_fragment = /* glsl */ `
#ifdef USE_FOG
  #ifdef FOG_EXP2
    float dwHeight = exp(-max(vFogWorldY - 2.0, 0.0) * 0.012);
    float fogFactor = 1.0 - exp(- fogDensity * fogDensity * vFogDepth * vFogDepth * mix(0.3, 1.25, dwHeight));
  #else
    float fogFactor = smoothstep(fogNear, fogFar, vFogDepth);
  #endif
  vec3 dwFogD = normalize(vFogDir);
  vec3 dwFogC = mix(fogColor, dwFogSun, dwSunSide(dwFogD, dwSunView.xyz));
  dwFogC += dwSunGlow * pow(max(dot(dwFogD, dwSunView.xyz), 0.0), 8.0);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, dwFogC, fogFactor);
#endif`;
  // every built-in shader that uses fog gets the shared sun-side uniforms
  const libs = THREE.ShaderLib as unknown as Record<string, { uniforms: Record<string, THREE.IUniform> }>;
  for (const k of Object.keys(libs)) {
    const u = libs[k].uniforms;
    if (u && 'fogColor' in u) Object.assign(u, FOG_UNIFORMS());
  }
  Object.assign(THREE.UniformsLib.fog as Record<string, THREE.IUniform>, FOG_UNIFORMS());
}

/** Copy the atmosphere's haze colours into the shared fog uniforms. */
export function setFogShared(sunSide: THREE.Color, sunDir: THREE.Vector3, glow: THREE.Color) {
  const f = fogShared;
  f.sunSide[0] = sunSide.r; f.sunSide[1] = sunSide.g; f.sunSide[2] = sunSide.b;
  f.sunView[0] = sunDir.x; f.sunView[1] = sunDir.y; f.sunView[2] = sunDir.z; f.sunView[3] = 1;
  f.sunGlow[0] = glow.r; f.sunGlow[1] = glow.g; f.sunGlow[2] = glow.b;
}

/** GLSL helpers shared by the terrain, road and water shaders. */
export const worldNormalGLSL = /* glsl */ `
vec3 dwPerturb(vec3 nView, vec2 d, float strength) {
  vec3 t = normalize((viewMatrix * vec4(1.0, 0.0, 0.0, 0.0)).xyz);
  t = normalize(t - nView * dot(nView, t));
  vec3 b = cross(nView, t);
  return normalize(nView + (t * d.x - b * d.y) * strength);
}`;
