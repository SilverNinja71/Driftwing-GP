// Rome's particles (P7, Tier 1b; CITY.md 9.6, ATMOSPHERE 8.1): the starlings' murmuration over the
// Circus and the Tiber island at dusk, and the day birds (gulls over the river and the Vittoriano,
// swifts over the fora and the Palatine at golden hour, pigeons over Piazza Venezia, monk parakeets
// round the pines). Two draws, Medium and up, none on Low; counts scale with QualityPreset.particles.
// Every bird moves in the vertex shader from a time uniform: update() only writes uniforms.
// The motion is mirrored in TypeScript (murmurAt, dayBirdAt) so the checks can sample it, and each
// bird's height is raised at build time until it stays at least 6 m over the route's corridor.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import type { Atmosphere } from '../../../render/tod';
import { naturalHeight } from '../terrain';

const TAU = Math.PI * 2;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 0 outside [a, d], 1 inside [b, c], smooth between */
const bump = (a: number, b: number, c: number, d: number, h: number) => smooth(a, b, h) * (1 - smooth(c, d, h));

/** Birds at QualityPreset.particles = 1: Medium (0.7) gets ATMOSPHERE 8.1's 600 starlings and 40 day birds. */
export const MURMUR_BASE = 860;
export const DAY_BASE = 57;
/** clearance kept over the road corridor (the brief's floor is 4 m) */
export const CLEAR = 6;

export const KIND = { gull: 0, swift: 1, pigeon: 2, parakeet: 3 } as const;

/** Visibility per hour (ATMOSPHERE 8.1): starlings 18.2-19.7 h with 0.3 h fades; the day birds by day. */
export function lifeLevels(hourIn: number, out = { murmur: 0, gull: 0, swift: 0, pigeon: 0, parakeet: 0 }) {
  const h = ((hourIn % 24) + 24) % 24;
  out.murmur = bump(18.2, 18.5, 19.4, 19.7, h);
  out.gull = bump(6.0, 6.8, 19.2, 19.8, h);
  out.swift = bump(17.5, 17.8, 19.3, 19.6, h);
  out.pigeon = bump(6.5, 7.2, 19.0, 19.6, h);
  out.parakeet = bump(6.8, 7.5, 18.0, 18.6, h);
  return out;
}

// ---------------------------------------------------------------- the motion (TS mirror of the GLSL)

/** Flock centres: the Circus (y 60-110) and the Tiber at the island (y 50-90). */
const FLOCKS = [
  { x: 186, z: 760, y: 85, phase: 0.0 },
  { x: -240, z: 450, y: 70, phase: 2.3 },
];
/** the flock's half axes (120 x 40 x 80 m), Lissajous amplitude and centre bob */
const HALF = [60, 20, 40], DRIFT = 90, BOB = 4;

/** A starling at time T. flock = (cx, cy, cz, phase); seed = (azimuth, polar, radius 0..1, speed 0..1). */
export function murmurAt(flock: ArrayLike<number>, seed: ArrayLike<number>, T: number, out: number[]) {
  const ph = flock[3];
  const cx = flock[0] + DRIFT * Math.sin((TAU * T) / 47 + ph);
  const cy = flock[1] + BOB * Math.sin((TAU * T) / 23 + ph);
  const cz = flock[2] + DRIFT * Math.sin((TAU * T) / 61 + 1.7 * ph);
  const th = seed[0] + T * (0.25 + 0.15 * seed[3]);
  const sp = Math.sin(seed[1]);
  let ox = Math.cos(th) * sp * seed[2] * HALF[0];
  const oy = Math.cos(seed[1]) * seed[2] * HALF[1];
  const oz = Math.sin(th) * sp * seed[2] * HALF[2];
  ox *= 0.7 + 0.3 * Math.cos((TAU * T) / 9 - oz * 0.04); // the fold wave: 0.4..1.0 across the flock in 9 s
  out[0] = cx + ox; out[1] = cy + oy; out[2] = cz + oz;
  return out;
}
/** the plan radius and lowest point a flock's birds can reach */
export const murmurReach = (flock: ArrayLike<number>) => ({ r: DRIFT * Math.SQRT2 + HALF[0], low: flock[1] - BOB - HALF[1] });

/** A day bird at time T. orbit = (cx, cy, cz, R); move = (omega rad/s, phase, vertical amp, kind). */
export function dayBirdAt(orbit: ArrayLike<number>, move: ArrayLike<number>, T: number, out: number[]) {
  const th = move[0] * T + move[1];
  const wob = 1 + 0.15 * Math.sin(0.37 * T + 3 * move[1]);
  out[0] = orbit[0] + orbit[3] * wob * Math.cos(th);
  out[1] = orbit[1] + move[2] * Math.sin(0.5 * th + move[1]);
  out[2] = orbit[2] + orbit[3] * wob * Math.sin(th);
  return out;
}
export const dayReach = (orbit: ArrayLike<number>, move: ArrayLike<number>) => ({ r: orbit[3] * 1.15 + 1, low: orbit[1] - move[2] });

const f = (v: number) => v.toFixed(6);
const GLSL_MURMUR = /* glsl */ `
vec3 birdPos(float T) {
  float ph = aFlock.w;
  vec3 c = aFlock.xyz + vec3(${f(DRIFT)} * sin(${f(TAU)} * T / 47.0 + ph), ${f(BOB)} * sin(${f(TAU)} * T / 23.0 + ph),
                             ${f(DRIFT)} * sin(${f(TAU)} * T / 61.0 + 1.7 * ph));
  float th = aSeed.x + T * (0.25 + 0.15 * aSeed.w);
  float sp = sin(aSeed.y);
  vec3 o = vec3(cos(th) * sp, cos(aSeed.y), sin(th) * sp) * aSeed.z * vec3(${HALF.map(f).join(', ')});
  o.x *= 0.7 + 0.3 * cos(${f(TAU)} * T / 9.0 - o.z * 0.04);
  return c + o;
}`;

const GLSL_DAY = /* glsl */ `
vec3 birdPos(float T) {
  float th = aMove.x * T + aMove.y;
  float wob = 1.0 + 0.15 * sin(0.37 * T + 3.0 * aMove.y);
  return vec3(aOrbit.x + aOrbit.w * wob * cos(th), aOrbit.y + aMove.z * sin(0.5 * th + aMove.y), aOrbit.z + aOrbit.w * wob * sin(th));
}`;

/** shared tail: orient the shape along the flight, scale by the fade, fog */
const ORIENT = /* glsl */ `
  vec3 p = birdPos(uTime);
  vec3 v = birdPos(uTime + 0.05) - p;
  vec2 f2 = length(v.xz) > 1e-4 ? normalize(v.xz) : vec2(0.0, 1.0);
  vec3 fwd = vec3(f2.x, 0.0, f2.y);
  vec3 rgt = vec3(-f2.y, 0.0, f2.x);
  vec3 w = p + (rgt * local.x + vec3(0.0, local.y, 0.0) + fwd * local.z) * fade;
  vec4 mv = modelViewMatrix * vec4(w, 1.0);
  float d = -mv.z;
  vFog = 1.0 - exp(-d * d * uFogD * uFogD);
  gl_Position = projectionMatrix * mv;`;

const FRAG = /* glsl */ `
uniform vec3 uFogColor;
uniform float uLight;
varying vec3 vColour;
varying float vFog;
void main() {
  gl_FragColor = vec4(mix(vColour * uLight, uFogColor, vFog), 1.0);
}`;

const MURMUR_VERT = /* glsl */ `
attribute vec4 aFlock;
attribute vec4 aSeed;
uniform float uTime;
uniform float uFade;
uniform float uFogD;
varying vec3 vColour;
varying float vFog;
${GLSL_MURMUR}
void main() {
  vec3 local = position;
  // the wing tips flap at 9 Hz
  local.y += step(0.1, abs(position.x)) * 0.1 * sin(uTime * ${f(TAU * 9)} + aSeed.x * 7.0 + aSeed.y * 13.0);
  float fade = uFade;
  vColour = vec3(0.102, 0.086, 0.071); // #1a1612
${ORIENT}
}`;

const DAY_VERT = /* glsl */ `
attribute vec4 aOrbit;
attribute vec4 aMove;
attribute vec3 aBody;
attribute vec3 aWing;
attribute float aSize;
attribute float aFlap;
uniform float uTime;
uniform vec4 uFades;
uniform float uFogD;
varying vec3 vColour;
varying float vFog;
${GLSL_DAY}
void main() {
  float k = aMove.w;
  float fade = k < 0.5 ? uFades.x : k < 1.5 ? uFades.y : k < 2.5 ? uFades.z : uFades.w;
  vec3 local = position * aSize;
  float wing = step(0.07, abs(position.x));
  // gulls glide between bursts of beats; the others beat steadily
  float beat = k < 0.5 ? smoothstep(0.2, 0.7, sin(uTime * 0.4 + aMove.y * 5.0)) : 1.0;
  local.y += wing * abs(position.x) * aSize * 0.6 * beat * sin(uTime * aFlap * ${f(TAU)} + aMove.y * 11.0);
  vColour = mix(aBody, aWing, wing);
${ORIENT}
}`;

// ---------------------------------------------------------------- the layout

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** the highest road sample whose corridor (asphalt, shoulder and 4 m more) reaches a plan disc */
export function roadTop(track: Track, x: number, z: number, r: number): number {
  let top = -Infinity;
  const reach = r + track.shoulder + 4;
  for (let i = 0; i < track.n; i++) {
    const d = Math.hypot(track.x[i] - x, track.z[i] - z);
    if (d < reach + track.halfW[i] && track.y[i] > top) top = track.y[i];
  }
  return top;
}

/** Where the day birds live (ATMOSPHERE 8.1). y is over the ground at the centre unless abs. */
const HOMES = [
  // gulls: circling the Tiber and the Vittoriano
  { kind: KIND.gull, x: -240, z: 450, share: 0.14, y: [25, 45], R: [40, 80], w: [0.12, 0.22], amp: 5, abs: true },
  { kind: KIND.gull, x: -235, z: 620, share: 0.1, y: [25, 45], R: [40, 80], w: [0.12, 0.22], amp: 5, abs: true },
  { kind: KIND.gull, x: 0, z: 162, share: 0.11, y: [95, 110], R: [45, 80], w: [0.12, 0.2], amp: 6, abs: true },
  // swifts: fast arcs over the fora and the Palatine
  { kind: KIND.swift, x: 380, z: 310, share: 0.15, y: [28, 45], R: [20, 45], w: [0.7, 1.1], amp: 6, abs: false },
  { kind: KIND.swift, x: 255, z: 694, share: 0.15, y: [28, 45], R: [20, 45], w: [0.7, 1.1], amp: 6, abs: false },
  // pigeons: wheeling over Piazza Venezia
  { kind: KIND.pigeon, x: 0, z: 0, share: 0.2, y: [12, 20], R: [12, 30], w: [0.35, 0.6], amp: 2, abs: false },
  // monk parakeets: flitting round the pines on the Palatine and the Capitoline
  { kind: KIND.parakeet, x: 230, z: 650, share: 0.08, y: [16, 22], R: [8, 22], w: [0.6, 0.9], amp: 3, abs: false },
  { kind: KIND.parakeet, x: -60, z: 250, share: 0.07, y: [16, 22], R: [8, 22], w: [0.6, 0.9], amp: 3, abs: false },
];
const LOOK: Record<number, { size: number; flap: number; body: string; wing: string }> = {
  [KIND.gull]: { size: 1.2, flap: 2.5, body: '#f2f0ea', wing: '#9aa0a8' },
  [KIND.swift]: { size: 0.4, flap: 7, body: '#24201c', wing: '#24201c' },
  [KIND.pigeon]: { size: 0.65, flap: 6, body: '#8a8e96', wing: '#7a7e86' },
  [KIND.parakeet]: { size: 0.45, flap: 8, body: '#5fae3c', wing: '#4f9a32' },
};

export interface LifeLayout {
  murmurCount: number;
  flock: Float32Array; // 4 per starling
  seed: Float32Array; // 4 per starling
  dayCount: number;
  orbit: Float32Array; // 4 per day bird
  move: Float32Array; // 4 per day bird
}

/** Every bird's instance data for a route and a particle multiplier (deterministic). */
export function lifeLayout(track: Track, particles: number): LifeLayout {
  const rand = rng(0x51a7);
  const mc = Math.max(0, Math.round(MURMUR_BASE * particles));
  const flock = new Float32Array(mc * 4), seed = new Float32Array(mc * 4);
  const flocks = FLOCKS.map((fl) => {
    const c = [fl.x, fl.y, fl.z, fl.phase];
    const reach = murmurReach(c);
    const top = roadTop(track, fl.x, fl.z, reach.r);
    if (reach.low < top + CLEAR) c[1] += top + CLEAR - reach.low;
    return c;
  });
  for (let i = 0; i < mc; i++) {
    flock.set(flocks[i % flocks.length], i * 4);
    seed[i * 4] = rand() * TAU;
    seed[i * 4 + 1] = Math.acos(1 - 2 * rand());
    seed[i * 4 + 2] = Math.pow(rand(), 0.45); // a little denser towards the middle
    seed[i * 4 + 3] = rand();
  }
  const total = Math.max(0, Math.round(DAY_BASE * particles));
  const counts = HOMES.map((h) => Math.round(h.share * total));
  const dc = counts.reduce((a, b) => a + b, 0);
  const orbit = new Float32Array(dc * 4), move = new Float32Array(dc * 4);
  let k = 0;
  HOMES.forEach((h, hi) => {
    const ground = h.abs ? 0 : naturalHeight(h.x, h.z);
    for (let j = 0; j < counts[hi]; j++, k++) {
      const R = h.R[0] + (h.R[1] - h.R[0]) * rand();
      const ox = (rand() - 0.5) * 20, oz = (rand() - 0.5) * 20;
      const o = [h.x + ox, ground + h.y[0] + (h.y[1] - h.y[0]) * rand(), h.z + oz, R];
      const m = [(h.w[0] + (h.w[1] - h.w[0]) * rand()) * (rand() < 0.5 ? -1 : 1), rand() * TAU, h.amp * (0.5 + 0.5 * rand()), h.kind];
      const reach = dayReach(o, m);
      const top = roadTop(track, o[0], o[2], reach.r);
      if (reach.low < top + CLEAR) o[1] += top + CLEAR - reach.low;
      orbit.set(o, k * 4);
      move.set(m, k * 4);
    }
  });
  return { murmurCount: mc, flock, seed, dayCount: dc, orbit, move };
}

// ---------------------------------------------------------------- the meshes

/** a starling's "v": two triangles, 0.5 m across (x right, z forward) */
function vShape(): Float32Array {
  const nose = [0, 0, 0.07], tail = [0, 0, -0.05], l = [-0.25, 0, -0.1], r = [0.25, 0, -0.1];
  return new Float32Array([...nose, ...l, ...tail, ...nose, ...tail, ...r]);
}
/** a day bird at span 1: a body diamond and two wings, six triangles */
function birdShape(): Float32Array {
  const nose = [0, 0, 0.32], bl = [-0.06, 0, 0.04], br = [0.06, 0, 0.04], tail = [0, 0, -0.34];
  const ls = [-0.07, 0, 0.1], lb = [-0.07, 0, -0.06], lt = [-0.5, 0, -0.08], lf = [-0.5, 0, 0.0];
  const rs = [0.07, 0, 0.1], rb = [0.07, 0, -0.06], rt = [0.5, 0, -0.08], rf = [0.5, 0, 0.0];
  return new Float32Array([
    ...nose, ...bl, ...tail, ...nose, ...tail, ...br,
    ...ls, ...lf, ...lt, ...ls, ...lt, ...lb,
    ...rs, ...rt, ...rf, ...rs, ...rb, ...rt,
  ]);
}

/** a sphere round every instance's centre, padded by how far its bird can roam */
function sphereOver(cs: ArrayLike<number>, count: number, pad: (i: number) => number): THREE.Sphere {
  const box = new THREE.Box3(), v = new THREE.Vector3();
  let padMax = 0;
  for (let i = 0; i < count; i++) {
    box.expandByPoint(v.set(cs[i * 4], cs[i * 4 + 1], cs[i * 4 + 2]));
    padMax = Math.max(padMax, pad(i));
  }
  const s = new THREE.Sphere();
  if (box.isEmpty()) return s;
  box.getBoundingSphere(s);
  s.radius += padMax;
  return s;
}

function instanced(shape: Float32Array, count: number, attrs: Record<string, [Float32Array, number]>, sphere: THREE.Sphere) {
  const geo = new THREE.InstancedBufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(shape, 3));
  for (const [name, [arr, size]] of Object.entries(attrs)) geo.setAttribute(name, new THREE.InstancedBufferAttribute(arr, size));
  geo.instanceCount = count;
  geo.boundingSphere = sphere;
  geo.boundingBox = sphere.getBoundingBox(new THREE.Box3());
  return geo;
}

export function extras(track: Track, ctx: ExtrasContext): CityExtra[] {
  const preset = ctx.preset;
  if (!preset || preset.name === 'low' || preset.name === 'medium' || preset.particles <= 0) return []; // High and Ultra only (the lead's draw-call cut)
  const lay = lifeLayout(track, preset.particles);

  // --- the murmuration
  const mGeo = instanced(vShape(), lay.murmurCount, { aFlock: [lay.flock, 4], aSeed: [lay.seed, 4] },
    sphereOver(lay.flock, lay.murmurCount, (i) => murmurReach(lay.flock.subarray(i * 4, i * 4 + 4)).r + HALF[1] + BOB));
  const mUniforms = {
    uTime: { value: 0 }, uFade: { value: 0 }, uFogD: { value: 0 }, uLight: { value: 1 },
    uFogColor: { value: new THREE.Color() },
  };
  const mMat = new THREE.ShaderMaterial({ uniforms: mUniforms, vertexShader: MURMUR_VERT, fragmentShader: FRAG, side: THREE.DoubleSide, fog: false });
  const murmur = new THREE.Mesh(mGeo, mMat);
  murmur.name = 'rome-murmuration';
  murmur.visible = false;

  // --- the day birds
  const body = new Float32Array(lay.dayCount * 3), wing = new Float32Array(lay.dayCount * 3);
  const size = new Float32Array(lay.dayCount), flap = new Float32Array(lay.dayCount);
  const c = new THREE.Color();
  for (let i = 0; i < lay.dayCount; i++) {
    const look = LOOK[lay.move[i * 4 + 3]];
    c.set(look.body).toArray(body, i * 3);
    c.set(look.wing).toArray(wing, i * 3);
    size[i] = look.size;
    flap[i] = look.flap * (0.9 + 0.2 * ((i * 0.618) % 1));
  }
  const dGeo = instanced(birdShape(), lay.dayCount, {
    aOrbit: [lay.orbit, 4], aMove: [lay.move, 4], aBody: [body, 3], aWing: [wing, 3], aSize: [size, 1], aFlap: [flap, 1],
  }, sphereOver(lay.orbit, lay.dayCount, (i) => lay.orbit[i * 4 + 3] * 1.15 + lay.move[i * 4 + 2] + 2));
  const dUniforms = {
    uTime: { value: 0 }, uFades: { value: new THREE.Vector4() }, uFogD: { value: 0 }, uLight: { value: 1 },
    uFogColor: { value: new THREE.Color() },
  };
  const dMat = new THREE.ShaderMaterial({ uniforms: dUniforms, vertexShader: DAY_VERT, fragmentShader: FRAG, side: THREE.DoubleSide, fog: false });
  const day = new THREE.Mesh(dGeo, dMat);
  day.name = 'rome-birds';
  day.visible = false;

  const lv = lifeLevels(0);
  let disposed = false;
  const dispose = () => {
    if (disposed) return;
    disposed = true;
    mGeo.dispose(); mMat.dispose(); dGeo.dispose(); dMat.dispose();
  };
  return [
    {
      object: murmur,
      update(time: number, atm: Atmosphere) {
        lifeLevels(atm.hour, lv);
        mUniforms.uTime.value = time;
        mUniforms.uFade.value = lv.murmur;
        mUniforms.uFogD.value = atm.fogDensity;
        mUniforms.uFogColor.value.copy(atm.fogColor);
        mUniforms.uLight.value = 0.6 + 0.4 * clamp01(atm.sunIntensity / 3.5);
        murmur.visible = lv.murmur > 0.01;
      },
      dispose,
    },
    {
      object: day,
      update(time: number, atm: Atmosphere) {
        lifeLevels(atm.hour, lv);
        dUniforms.uTime.value = time;
        dUniforms.uFades.value.set(lv.gull, lv.swift, lv.pigeon, lv.parakeet);
        dUniforms.uFogD.value = atm.fogDensity;
        dUniforms.uFogColor.value.copy(atm.fogColor);
        dUniforms.uLight.value = 0.35 + 0.65 * clamp01(atm.sunIntensity / 3.5);
        day.visible = lv.gull > 0.01 || lv.swift > 0.01 || lv.pigeon > 0.01 || lv.parakeet > 0.01;
      },
      dispose,
    },
  ];
}
