// Critter points (P7, CITY.md 11.3; ATMOSPHERE §8): one draw of premultiplied sprites, so glowing
// and solid critters share it. Fireflies at night (the flooded forest, the lagoon, Buttress Alley,
// the Lianas, the verges), morpho butterflies and falling leaves by day, motes in the light shafts,
// bats out of the Hollow at dusk and foxfire on the roots at night. Each point's home is chosen once;
// the shader moves, flashes and hides them, so update() writes a few uniforms and nothing else.
// The sprites are drawn in the shader (a soft dot, a pair of wings, a leaf), not from a canvas atlas.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { FLOODED, LAGOON, HOLLOW } from '../places';
import { SHAFT_S, hourWindow, nightOf, presetOf, rng, smooth, type PresetName } from './fx';

export const KIND = { firefly: 0, butterfly: 1, leaf: 2, mote: 3, bat: 4, foxfire: 5 } as const;
type Kind = keyof typeof KIND;

/** How many of each per preset (CITY.md 11.3's totals: Low 150 fireflies, Medium 1.1 k, High 1.4 k,
 *  Ultra 2.0 k; Medium's butterflies 120). */
export const LIFE_SIZES: Record<PresetName, Record<Kind, number>> = {
  low: { firefly: 150, butterfly: 0, leaf: 0, mote: 0, bat: 0, foxfire: 0 },
  medium: { firefly: 600, butterfly: 120, leaf: 80, mote: 150, bat: 30, foxfire: 120 },
  high: { firefly: 700, butterfly: 200, leaf: 120, mote: 200, bat: 40, foxfire: 140 },
  ultra: { firefly: 900, butterfly: 400, leaf: 160, mote: 300, bat: 60, foxfire: 180 },
};
export const lifeCount = (p: PresetName) => Object.values(LIFE_SIZES[p]).reduce((a, b) => a + b, 0);

/** Road metres each kind keeps to, per route (else anywhere along the route). */
const RANGES: Record<string, Partial<Record<Kind, [number, number][]>>> = {
  'amazon-canopy': {
    firefly: [[170, 760], [3120, 3440], [3500, 3850]],
    butterfly: [[262, 612], [3120, 3440], [2240, 2380], [3600, 3850]],
    leaf: [[262, 612], [1150, 1585], [3120, 3440]],
    bat: [[674, 710]],
    foxfire: [[262, 612], [674, 716], [3120, 3440]],
  },
  'amazon-varzea': {
    firefly: [[0, 1829]],
    butterfly: [[170, 520], [1050, 1160]],
    leaf: [[170, 520]],
    bat: [[584, 620]],
    foxfire: [[170, 520], [584, 620], [1050, 1160]],
  },
};

const lifeVert = /* glsl */ `
attribute vec4 aData; // kind, seed, size (m), a second seed
uniform float uTime, uScale, uNight, uDay, uShaft, uBats;
uniform vec3 uShaftDir;
varying float vKind;
varying float vFlap;
varying float vOn;
varying float vSeed;
void main() {
  float kind = aData.x, s = aData.y, s2 = aData.w;
  vec3 p = position;
  float on = 0.0;
  float flap = 1.0;
  float t = uTime + s * 97.0;
  if (kind < 0.5) {
    // firefly: wandering slowly, on for 0.4 s every 2–5 s
    p += vec3(sin(t * 0.31) * 1.6, sin(t * 0.53 + s2 * 6.0) * 0.6, cos(t * 0.27) * 1.6);
    float period = 2.0 + 3.0 * s2;
    float ph = mod(t, period);
    on = uNight * smoothstep(0.0, 0.08, ph) * (1.0 - smoothstep(0.45, 0.65, ph));
    on = max(on, uNight * 0.14);
  } else if (kind < 1.5) {
    // morpho: drifting loops at about 1.2 m/s, flapping at 4 Hz, scattering from the camera
    float a = t * 0.18;
    p += vec3(cos(a) * 4.0 + sin(t * 0.7) * 0.6, 0.7 * sin(t * 1.3) + 0.4 * sin(t * 2.9), sin(a * 1.3) * 4.0);
    vec3 away = p - cameraPosition;
    float d = length(away);
    p += normalize(away + vec3(0.0, 0.1, 0.0)) * (1.0 - smoothstep(4.0, 12.0, d)) * 6.0;
    flap = abs(sin(t * 25.13));
    on = uDay;
  } else if (kind < 2.5) {
    // a falling leaf: 1 m/s with a flutter, falling 9 m and starting again
    float ph = fract(t / 9.0);
    p += vec3(sin(t * 2.1) * 0.8, 9.0 * (1.0 - ph), cos(t * 1.7) * 0.6);
    flap = 0.4 + 0.6 * abs(sin(t * 3.0));
    on = uDay * smoothstep(0.0, 0.08, ph) * (1.0 - smoothstep(0.92, 1.0, ph));
  } else if (kind < 3.5) {
    // a mote in a light shaft, drifting up its beam
    float ph = fract(t / 40.0);
    p += uShaftDir * (ph * 34.0) + vec3(sin(t * 0.4), sin(t * 0.3) * 0.5, cos(t * 0.35)) * 1.2;
    on = uShaft * smoothstep(0.0, 0.1, ph) * (1.0 - smoothstep(0.7, 1.0, ph));
  } else if (kind < 4.5) {
    // a bat streaming out of the Hollow and away over the canopy
    float ph = fract(t / 7.0);
    float ang = s2 * 6.2832;
    p += vec3(cos(ang) * 60.0 * ph + sin(t * 3.1) * 2.0, 26.0 * ph + sin(t * 4.0) * 1.5, sin(ang) * 60.0 * ph);
    flap = abs(sin(t * 50.27));
    on = uBats * smoothstep(0.0, 0.1, ph) * (1.0 - smoothstep(0.8, 1.0, ph));
  } else {
    // foxfire: still, breathing faintly
    on = uNight * (0.75 + 0.25 * sin(t * 0.8));
  }
  vKind = kind;
  vFlap = flap;
  vOn = on;
  vSeed = s2;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float px = aData.z * uScale / max(-mv.z, 0.1);
  if (on < 0.004) gl_Position = vec4(2.0, 2.0, 2.0, 1.0); // hidden: off screen, no fragments
  gl_PointSize = clamp(px, kind < 0.5 || kind > 4.5 ? 2.5 : 1.5, 48.0);
}`;

const lifeFrag = /* glsl */ `
uniform vec3 uFly, uMorpho, uMorphoHi, uUnder, uLeafA, uLeafB, uMote, uBat, uFox;
uniform float uDayLight;
varying float vKind;
varying float vFlap;
varying float vOn;
varying float vSeed;
void main() {
  vec2 c = gl_PointCoord * 2.0 - 1.0;
  float d = length(c);
  vec3 col; float a;
  if (vKind < 0.5 || vKind > 4.5) {
    // glowing: no alpha, all light (premultiplied)
    float g = exp(-d * d * 5.0) * (1.0 - smoothstep(0.7, 1.0, d));
    col = (vKind < 0.5 ? uFly : uFox) * g * vOn * 3.5;
    a = 0.0;
  } else if (vKind < 2.5) {
    // wings (or a leaf): squeezed across by the flap
    float w = max(vFlap, 0.12);
    vec2 q = vec2(c.x / w, c.y);
    float wing = vKind < 1.5
      ? step(length(vec2(abs(q.x) - 0.45, q.y * 1.15 + 0.1)), 0.55) * step(0.06, abs(q.x))
      : step(length(vec2(q.x * 0.6, q.y * 1.4)), 0.7);
    if (wing < 0.5) discard;
    vec3 top = vKind < 1.5 ? mix(uMorpho, uMorphoHi, vFlap) : mix(uLeafA, uLeafB, vSeed);
    col = (vKind < 1.5 && vFlap < 0.3 ? uUnder : top) * uDayLight;
    a = vOn;
    col *= a;
  } else if (vKind < 3.5) {
    float g = exp(-d * d * 4.0);
    col = uMote * g * vOn * 0.25;
    a = 0.0;
  } else {
    float w = max(vFlap, 0.15);
    vec2 q = vec2(c.x / w, c.y);
    float bat = step(abs(q.y + 0.25 * abs(q.x) * abs(q.x)), 0.22) * step(abs(q.x), 0.95);
    if (bat < 0.5) discard;
    a = vOn;
    col = uBat * a;
  }
  if (a < 0.002 && max(col.r, max(col.g, col.b)) < 0.002) discard;
  gl_FragColor = vec4(col, a);
}`;

/** Where each critter lives: positions and per-point data, filled once. */
export function lifeBuffers(track: Track, preset: PresetName) {
  const sizes = LIFE_SIZES[preset];
  const total = lifeCount(preset);
  const pos = new Float32Array(total * 3);
  const data = new Float32Array(total * 4);
  const r = rng(20261208);
  const ranges = RANGES[track.def.id] ?? {};
  const raceLen = track.raceEnd * track.ds;
  let k = 0;
  const put = (kind: Kind, x: number, y: number, z: number, size: number) => {
    pos.set([x, y, z], k * 3);
    data.set([KIND[kind], r(), size, r()], k * 4);
    k++;
  };
  /** a point beside the road in one of the kind's ranges, `near`–`far` metres past the corridor */
  const besideRoad = (kind: Kind, near: number, far: number, h0: number, h1: number, size: number) => {
    const rs = ranges[kind] ?? [[0, raceLen]];
    const [a, b] = rs[Math.floor(r() * rs.length) % rs.length];
    const i = track.idx(Math.round((a + r() * (b - a)) / track.ds));
    const side = r() < 0.5 ? -1 : 1;
    const lat = side * (track.halfW[i] + track.shoulder + near + r() * (far - near));
    const x = track.x[i] + track.rx[i] * lat, z = track.z[i] + track.rz[i] * lat;
    const g = Math.max(track.terrainHeight(x, z, i), 0);
    put(kind, x, g + h0 + r() * (h1 - h0), z, size);
  };
  /** a point over the water of an ellipse */
  const inEllipse = (kind: Kind, e: { x: number; z: number; rx: number; rz: number }, h0: number, h1: number, size: number) => {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const x = e.x + Math.cos(a) * e.rx * d, z = e.z + Math.sin(a) * e.rz * d;
    const g = Math.max(track.terrainHeight(x, z), 0);
    put(kind, x, g + h0 + r() * (h1 - h0), z, size);
  };
  // fireflies: half over the flooded forest and the lagoon on the circuit, a third on the sprint
  const wet = track.def.id === 'amazon-varzea' ? 0.5 : 0.3;
  for (let n = 0; n < sizes.firefly; n++) {
    if (r() < wet) inEllipse('firefly', r() < 0.7 ? FLOODED : LAGOON, 0.4, 3.0, 0.3);
    else besideRoad('firefly', 1, 30, 0.5, 4, 0.3);
  }
  for (let n = 0; n < sizes.butterfly; n++) besideRoad('butterfly', 1, 14, 0.8, 3.5, 0.16);
  for (let n = 0; n < sizes.leaf; n++) besideRoad('leaf', 0, 12, 1, 8, 0.12);
  // motes start at the shafts' feet (fx.ts's places) and drift up the beam
  const shafts = SHAFT_S[track.def.id] ?? [300];
  for (let n = 0; n < sizes.mote; n++) {
    const s = shafts[n % shafts.length];
    const i = track.idx(Math.round(s / track.ds));
    const side = n % 2 ? 1 : -1;
    const lat = side * (track.halfW[i] + 4 + r() * 6);
    const x = track.x[i] + track.rx[i] * lat + (r() - 0.5) * 4, z = track.z[i] + track.rz[i] * lat + (r() - 0.5) * 4;
    put('mote', x, Math.max(track.terrainHeight(x, z, i), track.y[i] - 1) + r() * 2, z, 0.08);
  }
  // bats leave by the Hollow's mouths
  for (let n = 0; n < sizes.bat; n++) {
    const east = r() < 0.5;
    put('bat', east ? HOLLOW.x1 + 2 : HOLLOW.x0 - 2, HOLLOW.y + 4 + r() * 8, HOLLOW.z + (r() - 0.5) * 20, 0.35);
  }
  for (let n = 0; n < sizes.foxfire; n++) besideRoad('foxfire', 6, 25, 0.05, 0.6, 0.12);
  return { pos, data, count: k };
}

/** The critter points: one draw. */
export function life(track: Track, ctx: ExtrasContext): CityExtra[] {
  const preset = presetOf(ctx);
  const { pos, data, count } = lifeBuffers(track, preset);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aData', new THREE.BufferAttribute(data, 4));
  geo.setDrawRange(0, count);
  const C = (h: string) => new THREE.Color(h);
  const uniforms = {
    uTime: { value: 0 }, uScale: { value: 600 }, uNight: { value: 0 }, uDay: { value: 0 }, uShaft: { value: 0 },
    uBats: { value: 0 }, uDayLight: { value: 1 }, uShaftDir: { value: new THREE.Vector3(0, 1, 0) },
    uFly: { value: C('#c8ff6a') }, uMorpho: { value: C('#2a7fff') }, uMorphoHi: { value: C('#7fd0ff') },
    uUnder: { value: C('#6b4a2e') }, uLeafA: { value: C('#8a6a2a') }, uLeafB: { value: C('#5e7a2c') },
    uMote: { value: C('#fff2c8') }, uBat: { value: C('#1a1418') }, uFox: { value: C('#7dffb0') },
  };
  const mat = new THREE.ShaderMaterial({
    vertexShader: lifeVert, fragmentShader: lifeFrag, uniforms, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.renderOrder = 7;
  points.name = 'amz-life';
  const size = new THREE.Vector2();
  return [{
    object: points,
    update(time: number, a: Atmosphere, camera: THREE.Camera) {
      const u = uniforms;
      u.uTime.value = time;
      u.uNight.value = nightOf(a.hour);
      u.uDay.value = hourWindow(a.hour, 7.0, 18.4, 0.3) * (1 - a.rain);
      // bats stream out at dusk, then a few at night
      u.uBats.value = Math.max(hourWindow(a.hour, 19.0, 19.8, 0.15), 0.15 * nightOf(a.hour));
      const el = Math.asin(Math.max(-1, Math.min(1, a.sunDir.y))) * 57.2958;
      u.uShaft.value = smooth(2, 5, el) * (1 - smooth(32, 38, el)) * (1 - smooth(0.5, 0.65, a.cloudCover));
      u.uShaftDir.value.copy(a.sunDir);
      u.uDayLight.value = 0.35 + 0.65 * Math.min(1, a.sunIntensity / 3);
      // sprite size in pixels per metre at 1 m: the drawing buffer's height over the view's height
      const cam = camera as THREE.PerspectiveCamera;
      const h = ctx.renderer ? ctx.renderer.getDrawingBufferSize(size).y : 720;
      u.uScale.value = cam.isPerspectiveCamera ? h / (2 * Math.tan((cam.fov * Math.PI) / 360)) : h;
    },
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  }];
}
