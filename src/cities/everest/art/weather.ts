// Falling snow, spindrift and the wind uniforms (CITY.md 7.6, 3.5; ATMOSPHERE 7.1-7.2).
//   the wind      one wind for flags, flakes, spindrift and the plume: EV.uWind, uGust and uWindDir are
//                 written in place every frame (the first extra to update writes them)
//   snow          a camera-attached 40 x 20 x 40 m volume of soft 3-5 px flakes, keyed on wetness
//                 (only Yak Bends Drift is wet), stretched into streaks above 120 km/h; off in the cave
//   spindrift     ridge banners (one merged strip mesh) on the spur's saddle, the Stairs' rib, the
//                 arete and the east wall's rim, and snow snakes (instanced) streaming across the road
//                 in four gusty stretches; both off on Low

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { getTextures } from '../../../render/textures';
import { sunSideGLSL } from '../../../render/shaderChunks';
import { EV } from './materials';
import { WIND_BASE, gust } from '../sky';
import { CAVE_VIEW } from '../tunnel';
import { groundHeight, CREST_Z } from '../terrain';
import { inTunnelFootprint } from '../routes';
import { PLAN } from '../shape';
import { sprintY } from '../profile';
import { HAZE_GLSL, hazeUniforms, setHaze } from './massif';

const R = Math.PI / 180;
const smoothstep = THREE.MathUtils.smoothstep;
const presetIndex = (name: string) => (name === 'low' ? 0 : name === 'medium' ? 1 : name === 'high' ? 2 : 3);

// ---------------------------------------------------------------- the wind (CITY.md 3.5)

/** Wind speed (m/s) at a camera height: 4 + 8 WIND_BASE + 6 smoothstep(240, 300, y), the gale on the
 *  ledge and the col. */
export function windSpeed(camY: number) {
  return 4 + 8 * WIND_BASE + 6 * smoothstep(camY, 240, 300);
}

/** The bearing the wind blows toward: the valley's (350 by day, 170 at night and dawn, when lights
 *  is 0.25 or more) turning to 070 aloft between camera heights 220 and 300. */
export function windBearing(camY: number, lights: number) {
  const valley = lights < 0.25 ? 350 : 170;
  let d = 70 - valley;
  d = ((d + 540) % 360) - 180; // the short way round
  return (((valley + d * smoothstep(camY, 220, 300)) % 360) + 360) % 360;
}

/** Write EV's wind uniforms in place. uWind is the speed's 0..1-ish scale (speed = 4 + 8 uWind),
 *  i.e. WIND_BASE plus the height term. */
export function writeWind(time: number, camY: number, lights: number) {
  EV.uWind.value = (windSpeed(camY) - 4) / 8;
  EV.uGust.value = gust(time);
  const b = windBearing(camY, lights) * R;
  EV.uWindDir.value.set(Math.sin(b), -Math.cos(b));
}

// ---------------------------------------------------------------- snow (ATMOSPHERE 7.1)

/** How hard it snows, from the road's wetness (CITY.md 7.6): 0 when dry, 0.38 at 0.15, 0.56 at 0.3. */
export function snowAmount(wet: number) {
  return smoothstep(wet, 0.05, 0.15) * Math.min(1, 0.2 + 1.2 * wet);
}

/** Flakes at full snow, Low / Medium / High / Ultra (Low only snows in Yak Bends Drift: no other
 *  event is wet). */
export const SNOW_COUNTS = [400, 1800, 3000, 4500];
/** The volume wrapped round the camera (m). */
export const SNOW_BOX: [number, number, number] = [40, 20, 40];

/** 1 outside, 0 with the camera in the cave: inside the tunnel's footprint and more than 2 m under
 *  the natural ground, fading over the next 20 m. */
export function snowOutside(x: number, y: number, z: number) {
  if (!inTunnelFootprint(x, z)) return 1;
  return 1 - smoothstep(groundHeight(x, z) - 2 - y, 0, 20);
}

/** The share of the preset's flakes drawn at a snow amount: a light fall already reads (0.38 draws
 *  81 %), the peak draws them all. */
export function snowDensity(snow: number) {
  return snow <= 0 ? 0 : Math.min(1, 0.35 + 1.2 * snow);
}

/** Flakes drawn at a moment: the preset's count x snowDensity(snow), none in the cave. */
export function flakeCount(preset: string, wet: number, x: number, y: number, z: number) {
  const k = snowAmount(wet) * snowOutside(x, y, z);
  return k <= 0 ? 0 : Math.round(SNOW_COUNTS[presetIndex(preset)] * snowDensity(k));
}

const snowVert = /* glsl */ `
attribute vec4 aSeed;   // xyz: place in the box (0..1), w: fall speed and size
attribute vec2 aCorner;
uniform vec3 uCam, uDrift, uCamVel;
uniform float uTime, uStretch;
uniform vec2 uRes;
varying vec2 vC;
const vec3 BOX = vec3(${SNOW_BOX.map((v) => v.toFixed(1)).join(', ')});
void main() {
  float fall = mix(0.9, 1.4, aSeed.w);
  vec3 p = aSeed.xyz * BOX + uDrift - vec3(0.0, fall * uTime, 0.0);
  // flutter: +-0.3 m/s at 0.7 Hz
  float ph = aSeed.w * 37.0 + aSeed.x * 11.0;
  p.xz += vec2(sin(uTime * 4.4 + ph), cos(uTime * 4.4 + ph * 1.3)) * 0.068;
  vec3 rel = mod(p - uCam + BOX * 0.5, BOX) - BOX * 0.5;
  vec3 wp = uCam + rel;
  vec4 c0 = projectionMatrix * viewMatrix * vec4(wp, 1.0);
  // the streak's direction on screen: where the flake was a moment ago, seen from the moving camera
  vec4 c1 = projectionMatrix * viewMatrix * vec4(wp + uCamVel * 0.03, 1.0);
  vec2 s0 = c0.xy / c0.w, s1 = c1.xy / max(c1.w, 1e-3);
  vec2 dir = (s1 - s0) * uRes;
  dir = length(dir) > 1e-3 ? normalize(dir) : vec2(0.0, 1.0);
  vec2 perp = vec2(-dir.y, dir.x);
  // 3-6 cm discs: at least 3-5 px far off, their true size near the camera (up to 12 px)
  float px = max(mix(3.0, 5.0, fract(aSeed.w * 7.31)), min(12.0, mix(0.03, 0.06, fract(aSeed.w * 3.7)) * uRes.y * projectionMatrix[1][1] * 0.5 / max(c0.w, 0.1)));
  vec2 off = (dir * aCorner.x * px * uStretch + perp * aCorner.y * px) / uRes;
  vC = aCorner;
  gl_Position = c0 + vec4(off * c0.w, 0.0, 0.0);
}`;

const snowFrag = /* glsl */ `
uniform vec3 uCol;
uniform float uAlpha;
varying vec2 vC;
void main() {
  float a = 1.0 - smoothstep(0.3, 1.0, length(vC));
  gl_FragColor = vec4(uCol, a * uAlpha);
}`;

function snowExtra(preset: string, renderer: THREE.WebGLRenderer | null): CityExtra {
  const max = SNOW_COUNTS[presetIndex(preset)];
  const seed = new Float32Array(max * 16), corner = new Float32Array(max * 8);
  const index = new Uint32Array(max * 6);
  let r = 12345;
  const rnd = () => ((r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
  const C = [-1, -1, 1, -1, 1, 1, -1, 1];
  for (let i = 0; i < max; i++) {
    const s = [rnd(), rnd(), rnd(), rnd()];
    for (let k = 0; k < 4; k++) { seed.set(s, (i * 4 + k) * 4); corner[(i * 4 + k) * 2] = C[k * 2]; corner[(i * 4 + k) * 2 + 1] = C[k * 2 + 1]; }
    index.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 12), 3));
  geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 4));
  geometry.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2));
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  geometry.setDrawRange(0, 0);
  const material = new THREE.ShaderMaterial({
    vertexShader: snowVert, fragmentShader: snowFrag, transparent: true, depthWrite: false, fog: false,
    uniforms: {
      uCam: { value: new THREE.Vector3() }, uDrift: { value: new THREE.Vector3() }, uCamVel: { value: new THREE.Vector3() },
      uTime: { value: 0 }, uStretch: { value: 1 }, uRes: { value: new THREE.Vector2(1280, 720) },
      uCol: { value: new THREE.Color() }, uAlpha: { value: 0.95 },
    },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'everest-snow';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.visible = false;
  const u = material.uniforms;
  const flake = new THREE.Color('#f4f8ff');
  const last = new THREE.Vector3();
  const vel = u.uCamVel.value as THREE.Vector3;
  const drift = u.uDrift.value as THREE.Vector3;
  const res = u.uRes.value as THREE.Vector2;
  let lastT = -1;
  return {
    object: mesh,
    update(time, a, camera) {
      const p = camera.position;
      const n = CAVE_VIEW.hideOutside ? 0 : flakeCount(preset, a.wetness, p.x, p.y, p.z);
      // the camera's own velocity (for streaks); a jump (a new camera, a respawn) reads as still
      const dt = time - lastT;
      if (lastT >= 0 && dt > 1e-4 && dt < 0.5) {
        vel.subVectors(p, last).divideScalar(dt);
        if (vel.lengthSq() > 120 * 120) vel.set(0, 0, 0);
      }
      last.copy(p);
      lastT = time;
      mesh.visible = n > 0;
      if (!mesh.visible) return;
      geometry.setDrawRange(0, n * 6);
      const t = time % 3000;
      u.uTime.value = t;
      (u.uCam.value as THREE.Vector3).copy(p);
      // the wind carries the flakes at 0.6 of its speed
      // integrated frame by frame, so a turn of the wind bends the fall instead of jumping the field;
      // kept inside the box (the shader wraps by it anyway) so it never grows
      const ws = windSpeed(p.y) * 0.6, step = dt > 0 && dt < 0.5 ? dt : 0;
      drift.x = (drift.x + EV.uWindDir.value.x * ws * step) % SNOW_BOX[0];
      drift.z = (drift.z + EV.uWindDir.value.y * ws * step) % SNOW_BOX[2];
      // streaks above 120 km/h (33 m/s), up to 8 x
      u.uStretch.value = 1 + 7 * smoothstep(vel.length(), 33, 70);
      if (renderer) renderer.getDrawingBufferSize(res);
      // lit by 0.6 sunColour sunI / 4 + env 0.4
      (u.uCol.value as THREE.Color).copy(a.sunColor).multiplyScalar(0.6 * a.sunIntensity / 4).addScalar(0.9 * a.envIntensity).multiply(flake);
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}

// ---------------------------------------------------------------- spindrift (ATMOSPHERE 7.2)

/** The sprint's plan at road metre s: (x, y, z) and the horizontal tangent. */
export function sprintPoint(s: number): [number, number, number, number, number] {
  const d = PLAN.sprint.t.dense;
  let lo = 0, hi = d.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (d[m].s < s) lo = m; else hi = m; }
  const a = d[lo], b = d[hi];
  const f = b.s > a.s ? THREE.MathUtils.clamp((s - a.s) / (b.s - a.s), 0, 1) : 0;
  const x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f;
  let tx = b.x - a.x, tz = b.z - a.z;
  const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
  return [x, sprintY(s), z, tx, tz];
}

/** Ridge banners by preset (Low none) and snow snakes. */
export const BANNER_COUNTS = [0, 12, 18, 24];
export const SNAKE_COUNTS = [0, 40, 60, 80];
/** The snakes' stretches, in sprint road metres: base camp straight, the glacier run, the arete
 *  and the Roof Col. */
export const SNAKE_ZONES: [number, number][] = [[1016, 1316], [1426, 1918], [4042, 4232], [4240, 4300]];

interface Banner { x: number; y: number; z: number; ax: number; az: number; len: number; h: number }

/** Banner anchors on four crests, interleaved so every preset gets some of each: (x, z, crest
 *  direction x, z). The crest height comes from the ground. */
function bannerAnchors(): Banner[] {
  const lists: Banner[][] = [[], [], [], []];
  const at = (x: number, z: number, ax: number, az: number, len: number, h: number) =>
    ({ x, y: groundHeight(x, z), z, ax, az, len, h });
  // the spur's saddle: the crest at z -2700, either side of the saddle (x 205)
  for (const x of [130, 205, 285, 360, 60, 440]) {
    let best = CREST_Z, top = -Infinity;
    for (let z = CREST_Z - 60; z <= CREST_Z + 60; z += 5) { const y = groundHeight(x, z); if (y > top) { top = y; best = z; } }
    lists[0].push(at(x, best, 1, 0, 70 + (x % 50), 9 + (x % 5)));
  }
  // the Stairs' rib: its highest line across x 115-415
  for (const z of [-2440, -2120, -2300, -1990, -2380]) {
    let best = 265, top = -Infinity;
    for (let x = 120; x <= 410; x += 5) { const y = groundHeight(x, z); if (y > top) { top = y; best = x; } }
    lists[1].push(at(best, z, 0, 1, 55 + ((-z) % 40), 7 + ((-z) % 4)));
  }
  // the arete: both edges of the road from s 4042 to 4232
  for (const [s, side] of [[4070, 1], [4140, -1], [4200, 1], [4100, -1], [4230, -1]] as [number, number][]) {
    const [x, , z, tx, tz] = sprintPoint(s);
    lists[2].push(at(x - tz * 11 * side, z + tx * 11 * side, tx, tz, 45 + (s % 30), 6 + (s % 3)));
  }
  // the east wall's rim: its highest point within 1.5 km east of the valley
  for (const z of [-700, -1300, -1900, -1000, -1600, -2200, -400, -2450]) {
    let best = 600, top = -Infinity;
    for (let x = 380; x <= 1500; x += 10) { const y = groundHeight(x, z); if (y > top) { top = y; best = x; } }
    lists[3].push(at(best, z, 0, 1, 80 + ((-z) % 40), 10 + ((-z) % 5)));
  }
  const out: Banner[] = [];
  for (let i = 0; out.length < 24; i++) for (const l of lists) if (l[i] && out.length < 24) out.push(l[i]);
  return out;
}

/** The banners' strip mesh: per banner 8 segments along the crest x 3 rows that rise and lean
 *  downwind (toward 070, the wind aloft). uv = (along, up); aLen carries the length for the scroll. */
export function bannerGeometry(count: number): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], len: number[] = [], idx: number[] = [];
  const wx = Math.sin(70 * R), wz = -Math.cos(70 * R);
  const NA = 8, NU = 3;
  for (const b of bannerAnchors().slice(0, count)) {
    const base = pos.length / 3;
    for (let i = 0; i <= NA; i++) {
      const s = i / NA - 0.5;
      for (let j = 0; j <= NU; j++) {
        const v = j / NU;
        const lean = b.h * 1.6 * v * v;
        pos.push(b.x + b.ax * s * b.len + wx * lean, b.y + 1 + b.h * v, b.z + b.az * s * b.len + wz * lean);
        uv.push(i / NA, v);
        len.push(b.len);
      }
    }
    for (let i = 0; i < NA; i++) for (let j = 0; j < NU; j++) {
      const a = base + i * (NU + 1) + j, c = a + NU + 1;
      idx.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('aLen', new THREE.Float32BufferAttribute(len, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

const driftVert = /* glsl */ `
attribute float aLen;
varying vec2 vUv;
varying float vLen;
varying vec3 vWP;
void main() {
  vUv = uv;
  vLen = aLen;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vWP = wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;

const driftFrag = /* glsl */ `
uniform vec3 uCol;
uniform float uTime, uStrength, uSpeed;
uniform sampler2D uNoise;
varying vec2 vUv;
varying float vLen;
varying vec3 vWP;
${sunSideGLSL}
${HAZE_GLSL}
void main() {
  // noise streaming downwind (up the banner and off its top) at the wind's speed
  float n = texture2D(uNoise, vec2(vUv.x * vLen / 60.0 + vWP.x * 0.001, vUv.y * 0.6 - uTime * uSpeed / 60.0)).r;
  float a = smoothstep(0.35, 0.75, n) * sin(3.14159 * vUv.x) * (1.0 - vUv.y) * smoothstep(0.0, 0.15, vUv.y + 0.1);
  gl_FragColor = vec4(evHaze(uCol, vWP), a * uStrength);
}`;

function bannersExtra(preset: string): CityExtra | null {
  const count = BANNER_COUNTS[presetIndex(preset)];
  if (!count) return null;
  const geometry = bannerGeometry(count);
  const material = new THREE.ShaderMaterial({
    vertexShader: driftVert, fragmentShader: driftFrag, transparent: true, depthWrite: false, fog: false,
    side: THREE.DoubleSide,
    uniforms: { ...hazeUniforms(), uCol: { value: new THREE.Color() }, uTime: { value: 0 }, uStrength: { value: 0 }, uSpeed: { value: 10 }, uNoise: { value: getTextures().noise } },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'everest-spindrift';
  mesh.renderOrder = 2;
  const u = material.uniforms;
  return {
    object: mesh,
    update(time, a) {
      mesh.visible = !CAVE_VIEW.hideOutside && !spindriftCut(preset, a);
      if (!mesh.visible) return;
      setHaze(u, a);
      driftColour(a, u.uCol.value as THREE.Color);
      u.uTime.value = time % 1000;
      u.uSpeed.value = windSpeed(300);
      // alpha x gust x wind (x 1.6 so the base wind's banners read)
      u.uStrength.value = Math.min(1, EV.uGust.value * WIND_BASE * 1.6);
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}

/** Medium drops the spindrift where it can't be seen anyway (CITY.md 12.3, the Yak and Starlight views):
 *  at night, when blown snow is dark on dark, and while snow is falling, when it hides in the fall. */
export function spindriftCut(preset: string, a: Atmosphere) {
  return preset === 'medium' && (a.lights > 0.5 || snowAmount(a.wetness) > 0);
}

/** Blown snow's colour: lit snow, by the sun and the sky. */
function driftColour(a: Atmosphere, out: THREE.Color) {
  return out.copy(a.sunColor).multiplyScalar(Math.max(0, a.sunDir.y) * a.sunIntensity * 0.25)
    .addScalar(0.55 * a.envIntensity).multiply(SNOW_TINT);
}
const SNOW_TINT = new THREE.Color('#e8eef6');

/** Snow snakes on the current route: where a sprint zone's road lies within 8 m of this track. Each
 *  is (x, y, z, across x, across z, phase). */
export function snakeSpots(track: Track, count: number): number[][] {
  if (!count) return [];
  const total = SNAKE_ZONES.reduce((s, [a, b]) => s + b - a, 0);
  const out: number[][] = [];
  let k = 0;
  for (const [a, b] of SNAKE_ZONES) {
    const n = Math.round((count * (b - a)) / total);
    for (let i = 0; i < n; i++) {
      const s = a + ((i + 0.5) / n) * (b - a);
      const [x, , z] = sprintPoint(s);
      const j = track.nearestGlobal(x, z);
      if (j < 0 || (track.x[j] - x) ** 2 + (track.z[j] - z) ** 2 > 64) continue;
      const ph = ((k++ * 0.618) % 1);
      out.push([track.x[j] + track.tx[j] * (ph * 8 - 4), track.y[j] + 0.2, track.z[j] + track.tz[j] * (ph * 8 - 4), track.rx[j], track.rz[j], ph]);
    }
  }
  return out;
}

const snakeVert = /* glsl */ `
attribute vec4 aSpot;   // x, y, z, phase
attribute vec2 aAcross; // the road's right
uniform float uTime;
uniform vec2 uWind;
varying vec2 vUv;
varying float vA;
varying vec3 vWP;
void main() {
  // stream across the road, the way the wind blows: +-10 m from the centre line at 6 m/s
  float sgn = dot(uWind, aAcross) >= 0.0 ? 1.0 : -1.0;
  vec2 dir = aAcross * sgn;
  float o = mod(uTime * 6.0 + aSpot.w * 20.0, 20.0) - 10.0;
  vA = 1.0 - smoothstep(6.0, 10.0, abs(o));
  // the quad lies flat: 8 m along its run, 1.2 m wide
  vec2 side = vec2(-dir.y, dir.x);
  vec3 wp = vec3(aSpot.x + dir.x * (o + position.x * 4.0) + side.x * position.z * 0.6, aSpot.y, aSpot.z + dir.y * (o + position.x * 4.0) + side.y * position.z * 0.6);
  vUv = vec2(position.x * 0.5 + 0.5, position.z * 0.5 + 0.5);
  vWP = wp;
  gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
}`;

const snakeFrag = /* glsl */ `
uniform vec3 uCol;
uniform float uStrength, uTime;
uniform sampler2D uNoise;
varying vec2 vUv;
varying float vA;
varying vec3 vWP;
${sunSideGLSL}
${HAZE_GLSL}
void main() {
  float n = texture2D(uNoise, vec2(vUv.x * 0.5 - uTime * 0.08, vUv.y * 0.15 + vWP.z * 0.01)).g;
  float a = smoothstep(0.4, 0.7, n) * sin(3.14159 * vUv.x) * sin(3.14159 * vUv.y) * vA;
  gl_FragColor = vec4(evHaze(uCol, vWP), a * uStrength);
}`;

function snakesExtra(track: Track, preset: string): CityExtra | null {
  const spots = snakeSpots(track, SNAKE_COUNTS[presetIndex(preset)]);
  if (!spots.length) return null;
  const quad = new THREE.PlaneGeometry(2, 2, 1, 1);
  quad.rotateX(-Math.PI / 2); // x along the run, z across it, both -1..1
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.index = quad.index;
  geometry.setAttribute('position', quad.getAttribute('position'));
  const spot = new Float32Array(spots.length * 4), across = new Float32Array(spots.length * 2);
  spots.forEach((s, i) => { spot.set([s[0], s[1], s[2], s[5]], i * 4); across.set([s[3], s[4]], i * 2); });
  geometry.setAttribute('aSpot', new THREE.InstancedBufferAttribute(spot, 4));
  geometry.setAttribute('aAcross', new THREE.InstancedBufferAttribute(across, 2));
  geometry.instanceCount = spots.length;
  const material = new THREE.ShaderMaterial({
    vertexShader: snakeVert, fragmentShader: snakeFrag, transparent: true, depthWrite: false, fog: false,
    side: THREE.DoubleSide,
    uniforms: { ...hazeUniforms(), uCol: { value: new THREE.Color() }, uTime: { value: 0 }, uStrength: { value: 0 }, uWind: { value: EV.uWindDir.value }, uNoise: { value: getTextures().noise } },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'everest-snow-snakes';
  mesh.frustumCulled = false;
  mesh.renderOrder = 2;
  const u = material.uniforms;
  return {
    object: mesh,
    update(time, a) {
      mesh.visible = !CAVE_VIEW.hideOutside && !spindriftCut(preset, a);
      if (!mesh.visible) return;
      setHaze(u, a);
      driftColour(a, u.uCol.value as THREE.Color);
      u.uTime.value = time % 1000;
      u.uStrength.value = Math.min(1, EV.uGust.value * WIND_BASE * 1.4);
    },
    dispose() { quad.dispose(); geometry.dispose(); material.dispose(); },
  };
}

// ---------------------------------------------------------------- the extra

export function weatherExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const p = ctx.preset.name;
  const snow = snowExtra(p, ctx.renderer);
  // the wind is written first, by the snow's update, every frame
  const update = snow.update!;
  snow.update = (time, a, camera) => {
    writeWind(time, camera.position.y, a.lights);
    EV.uSnowCover.value = 0.35 + 0.55 * snowAmount(a.wetness);
    update(time, a, camera);
  };
  const out: CityExtra[] = [snow];
  const banners = bannersExtra(p);
  if (banners) out.push(banners);
  const snakes = snakesExtra(track, p);
  if (snakes) out.push(snakes);
  return out;
}
