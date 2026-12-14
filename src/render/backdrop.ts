// A far landmark drawn behind everything at its true bearing: for now a snow-capped volcano. Its
// vertices are pushed to the far plane (gl_Position.z = w), so it is never clipped however far off
// it stands, and nearer land hides its foot with real depth. It brings its own haze (the fog would
// swallow anything kilometres away), clouds and fog hide it, the low sun lights its snow pink, and
// the moon lights it faintly at night. A copy in the sky's reflection scene puts it in the lake.

import * as THREE from 'three';
import type { BackdropDef } from '../cities/types';
import type { Atmosphere } from './tod';
import { getTextures } from './textures';
import { sunSideGLSL } from './shaderChunks';

const vert = /* glsl */ `
varying vec3 vLocal;
varying vec3 vNormalW;
varying vec3 vDirW;
void main() {
  vLocal = position;
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vDirW = wp.xyz - cameraPosition;
  vec4 p = projectionMatrix * viewMatrix * wp;
  p.z = p.w; // always at the far plane: never clipped, behind everything that stands in front
  gl_Position = p;
}`;

const frag = /* glsl */ `
uniform vec3 uSunDir, uMoonDir, uSunColor, uZenith, uHorizon, uAway, uFog, uFogSun, uGlowColor;
uniform float uSunI, uEnv, uHaze, uVis, uMoon, uHeight, uSnow, uGlow;
uniform sampler2D uNoise;
varying vec3 vLocal;
varying vec3 vNormalW;
varying vec3 vDirW;
${sunSideGLSL}
void main() {
  float h = clamp(vLocal.y / uHeight, 0.0, 1.0);
  float ang = atan(vLocal.z, vLocal.x);
  vec3 n = normalize(vNormalW);
  vec3 dir = normalize(vDirW);
  // radial gullies: snow runs further down them, and they shade the slopes in stripes
  vec4 nz = texture2D(uNoise, vec2(ang * 0.6366, h * 1.3));
  float gully = pow(abs(sin(ang * 9.0 + nz.r * 2.6)), 9.0);
  float ribs = sin(ang * 46.0 + nz.g * 7.0) * 0.5 + 0.5;
  float line = uSnow - 0.16 * gully - 0.05 * (nz.b - 0.5) + 0.025 * cos(ang - 0.8);
  float snow = smoothstep(line - 0.006, line + 0.012, h);
  // dark volcanic rock, forest on the lowest slopes
  vec3 rock = mix(vec3(0.05, 0.06, 0.05), vec3(0.075, 0.07, 0.08), smoothstep(0.12, 0.3, h));
  rock *= 0.8 + 0.35 * ribs * (1.0 - snow);
  vec3 albedo = mix(rock, vec3(0.82, 0.86, 0.93) * (0.9 + 0.1 * ribs), snow);
  vec3 L = normalize(uSunDir);
  float day = smoothstep(-0.02, 0.06, L.y);
  float ndl = max(dot(n, L), 0.0);
  vec3 sky = mix(mix(uAway, uHorizon, 0.5), uZenith, 0.35 + 0.4 * n.y) * uEnv;
  vec3 col = albedo * (uSunColor * uSunI * ndl * day * 0.3183 + sky * 0.75);
  // the low sun turns the snow pink from about 12 degrees up, and keeps the summit lit after the
  // lake has gone into shadow
  float alp = smoothstep(-0.07, -0.005, L.y) * (1.0 - smoothstep(0.08, 0.21, L.y));
  vec2 lh = normalize(L.xz + vec2(1e-5, 0.0));
  float facing = 0.45 + 0.55 * max(dot(normalize(n.xz + vec2(1e-5, 0.0)), lh), 0.0);
  vec3 glow = uGlowColor * snow * alp * facing * (0.35 + 0.65 * h);
  col += glow * 0.9;
  // faint moonlit snow at night
  col += albedo * vec3(0.55, 0.65, 1.0) * max(dot(n, normalize(uMoonDir)), 0.0) * uMoon * 0.3;
  // a soft rim where the slope turns away from the camera, towards the sun
  float rim = pow(1.0 - abs(dot(n, -dir)), 4.0) * max(dot(normalize(dir.xz), lh), 0.0);
  col += uSunColor * rim * day * 0.12 * uGlow;
  // its own haze, the fog's colour on its side of the sky: thick at the foot, thin on the snow, so
  // the cap reads crisp and the dark body stands out against the sky from across the lake
  float side = dwSunSide(dir, L);
  vec3 fogc = mix(uFog, uFogSun, side) + uSunColor * pow(max(dot(dir, L), 0.0), 8.0) * 0.12 * uGlow;
  float haze = clamp(mix(0.85, 0.16, pow(h, 0.6)) * uHaze, 0.0, 1.0);
  col = mix(col, fogc, haze);
  // the glowing snow shines through the haze
  col += glow * 0.35 * haze;
  gl_FragColor = vec4(col, uVis);
}`;

/** The volcano's surface: rings from the crater rim down to the foot, closer together near the
 *  top where the snow line and the rim need them. Local coordinates: the axis at the origin, the
 *  foot at y = 0. */
export function volcanoGeometry(d: BackdropDef, around: number, up: number): THREE.BufferGeometry {
  const H = d.height, R = d.radius, rc = d.crater / 2;
  const pos: number[] = [];
  const idx: number[] = [];
  const height = (r: number, a: number) => {
    let y = H * Math.pow(Math.max(0, 1 - r / R), d.profile);
    const u = (r - rc) / (R - rc);
    // an uneven rim, and a gentle shoulder on the east flank
    const rim = 0.5 * Math.sin(3 * a + 1) + 0.3 * Math.sin(7 * a + 2) + 0.2 * Math.sin(13 * a + 0.5);
    y += 28 * rim * Math.pow(Math.max(0, 1 - u), 6);
    const da = Math.atan2(Math.sin(a - 0.25), Math.cos(a - 0.25));
    y += 70 * Math.exp(-((da / 0.3) ** 2)) * Math.exp(-(((u - 0.42) / 0.13) ** 2));
    return y;
  };
  // the crater: its floor, then the inside of the rim
  const rimY = H * Math.pow(1 - rc / R, d.profile);
  pos.push(0, rimY - 110, 0);
  for (let k = 0; k <= up; k++) {
    const u = Math.pow(k / up, 1.7);
    const r = rc + (R - rc) * u;
    for (let j = 0; j < around; j++) {
      const a = (j / around) * Math.PI * 2;
      pos.push(Math.cos(a) * r, Math.max(0, height(r, a)), Math.sin(a) * r);
    }
  }
  // inner ring halfway down into the crater
  const inner = pos.length / 3;
  for (let j = 0; j < around; j++) {
    const a = (j / around) * Math.PI * 2;
    pos.push(Math.cos(a) * rc * 0.55, rimY - 70, Math.sin(a) * rc * 0.55);
  }
  const ring = (k: number, j: number) => 1 + k * around + (j % around);
  for (let k = 0; k < up; k++) {
    for (let j = 0; j < around; j++) {
      const a = ring(k, j), b = ring(k, j + 1), c = ring(k + 1, j), e = ring(k + 1, j + 1);
      idx.push(a, b, c, b, e, c);
    }
  }
  // the crater's inside: rim to the inner ring to the floor
  for (let j = 0; j < around; j++) {
    const a = ring(0, j), b = ring(0, j + 1), c = inner + j, e = inner + ((j + 1) % around);
    idx.push(c, e, a, e, b, a);
    idx.push(0, e, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export class Backdrop {
  mesh: THREE.Mesh;
  /** the copy the sky's reflection bake sees, kept at the same bearing from the camera */
  envCopy: THREE.Mesh;
  private material: THREE.ShaderMaterial;
  /** the copy's own: set only as a bake begins, so a bake spread over frames sees one sky */
  private envMaterial: THREE.ShaderMaterial;
  private geometry: THREE.BufferGeometry;
  private at: THREE.Vector3;
  private seen: Atmosphere | null = null;
  private camAt = new THREE.Vector3();

  constructor(private def: BackdropDef, presetName: string) {
    const seg = def.segments[presetName === 'low' ? 0 : presetName === 'ultra' ? 2 : 1] ?? def.segments[0];
    this.geometry = volcanoGeometry(def, seg[0], seg[1]);
    this.material = new THREE.ShaderMaterial({
      vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, fog: false,
      uniforms: {
        uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
        uSunColor: { value: new THREE.Color() }, uZenith: { value: new THREE.Color() }, uHorizon: { value: new THREE.Color() },
        uAway: { value: new THREE.Color() }, uFog: { value: new THREE.Color() }, uFogSun: { value: new THREE.Color() },
        uGlowColor: { value: new THREE.Color('#ff9aa8') },
        uSunI: { value: 1 }, uEnv: { value: 1 }, uHaze: { value: 1 }, uVis: { value: 1 }, uMoon: { value: 0 },
        uHeight: { value: def.height }, uSnow: { value: def.snowline }, uGlow: { value: 1 },
        uNoise: { value: getTextures().noise },
      },
    });
    this.at = new THREE.Vector3(def.x, 0, def.z);
    this.mesh = new THREE.Mesh(this.geometry, this.material);
    this.mesh.position.copy(this.at);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -9;
    this.mesh.name = 'backdrop';
    this.envMaterial = this.material.clone();
    this.envMaterial.uniforms = THREE.UniformsUtils.clone(this.material.uniforms);
    this.envMaterial.uniforms.uNoise.value = getTextures().noise;
    this.envCopy = new THREE.Mesh(this.geometry, this.envMaterial);
    this.envCopy.name = 'backdrop-env';
    this.envCopy.visible = false; // until the first bake places it
    this.geometry.computeBoundingSphere();
  }

  update(a: Atmosphere, camera: THREE.Camera) {
    this.mesh.visible = this.setUniforms(this.material.uniforms, a);
    this.seen = a;
    this.camAt.copy(camera.position);
  }

  /** As a reflection bake begins (Sky.addToEnv): the copy takes this frame's sky and bearing. The
   *  bake looks out from the origin of its own scene, through a cube camera that sees 1 km. Shrunk
   *  towards that origin to fit (it is drawn at the far plane whatever its depth, so only its
   *  bearing counts), the copy can be culled: drawn into the cube faces that see it, not all six. */
  refreshEnv() {
    if (!this.seen) return;
    this.envCopy.visible = this.setUniforms(this.envMaterial.uniforms, this.seen);
    const to = this.envCopy.position.copy(this.at).sub(this.camAt);
    const b = this.geometry.boundingSphere!;
    const k = 900 / (to.length() + b.center.length() + b.radius);
    to.multiplyScalar(k);
    this.envCopy.scale.setScalar(k);
  }

  /** Fill one material's uniforms from the atmosphere; false when clouds or fog hide it all. */
  private setUniforms(u: Record<string, THREE.IUniform>, a: Atmosphere) {
    u.uSunDir.value.copy(a.sunDir);
    u.uMoonDir.value.copy(a.moonDir);
    u.uSunColor.value.copy(a.sunColor);
    u.uZenith.value.copy(a.zenith);
    u.uHorizon.value.copy(a.horizon);
    u.uAway.value.copy(a.away);
    u.uFog.value.copy(a.fogColor);
    u.uFogSun.value.copy(a.fogSun);
    u.uSunI.value = a.sunIntensity;
    u.uEnv.value = a.envIntensity;
    u.uGlow.value = a.glow;
    u.uMoon.value = a.stars;
    // thicker haze when the air is thick; clouds and fog hide it altogether
    u.uHaze.value = Math.pow(Math.max(a.fogDensity, 1e-5) / 0.00045, 0.35);
    const clouds = 1 - THREE.MathUtils.smoothstep(a.cloudCover, 0.5, 0.95);
    u.uVis.value = clouds * THREE.MathUtils.smoothstep(a.visibility, 0.5, 0.82);
    return u.uVis.value > 0.004;
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
    this.envMaterial.dispose();
  }
}
