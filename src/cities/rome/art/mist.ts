// Rome's mist banks (P7, CITY.md 9.6 and ATMOSPHERE 7): soft low sheets over the Tiber at dawn and
// dusk, and over the Circus floor while the night's rain still steams off (the `fog` weather
// channel, rome-sampietrini's AFTER_RAIN). One draw, Medium and up; none on Low.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { cityKeys, type Atmosphere } from '../../../render/tod';
import { naturalHeight, TIBER } from '../terrain';
import { ROME_TINTS } from '../sky';

/** index.ts's sky.fogScale: the world multiplies the evaluated fog by it (verify/night checks they agree) */
export const FOG_SCALE = 0.85;

/** A bank: its centre, its long axis (radians in x-z; null: along the river), size and height band. */
interface Bank { x: number; z: number; axis: number | null; len: number; wide: number; y0: number; y1: number; circus: boolean }

/** ATMOSPHERE 7: four on the Tiber (y 1-4 over the water at 0), two on the Circus floor (y 10.5-13). */
export const BANKS: Bank[] = [
  { x: -230, z: 380, axis: null, len: 90, wide: 14, y0: 1, y1: 4, circus: false },
  { x: -225, z: 470, axis: null, len: 90, wide: 14, y0: 1, y1: 4, circus: false },
  { x: -235, z: 560, axis: null, len: 90, wide: 14, y0: 1, y1: 4, circus: false },
  { x: -250, z: 650, axis: null, len: 90, wide: 14, y0: 1, y1: 4, circus: false },
  // the Circus's long axis is bearing 118°, i.e. (sin 118°, -cos 118°) in x-z
  { x: 124, z: 727, axis: Math.atan2(-Math.cos((118 * Math.PI) / 180), Math.sin((118 * Math.PI) / 180)), len: 120, wide: 30, y0: 0.5, y1: 3, circus: true },
  { x: 248, z: 793, axis: Math.atan2(-Math.cos((118 * Math.PI) / 180), Math.sin((118 * Math.PI) / 180)), len: 120, wide: 30, y0: 0.5, y1: 3, circus: true },
];

/** the river's flow direction (x-z angle) nearest (x, z) */
function flowAt(x: number, z: number): number {
  let best = Infinity, ang = 0;
  for (let i = 0; i < TIBER.length - 1; i++) {
    const [ax, az] = TIBER[i], [bx, bz] = TIBER[i + 1];
    const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
    if (d < best) { best = d; ang = Math.atan2(dz, dx); }
  }
  return ang;
}

const MIST = '#dfe3e8';
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** 0 outside [a, d], 1 inside [b, c], smooth between */
const bump = (a: number, b: number, c: number, d: number, h: number) => smooth(a, b, h) * (1 - smooth(c, d, h));

/** The mist's opacity on the river and on the Circus floor at an hour and weather fog. */
export function mistLevels(hour: number, fog: number, out = { river: 0, circus: 0 }) {
  const wet = clamp01((0.55 * fog) / 0.35);
  const h = ((hour % 24) + 24) % 24;
  const time = 0.32 * bump(5.0, 6.2, 7.2, 8.6, h) + 0.28 * bump(18.7, 19.5, 20.4, 21.6, h);
  out.river = Math.max(wet, time);
  out.circus = wet;
  return out;
}

const KEYS = cityKeys(ROME_TINTS);
/** the palette's own fog density at an hour (as evaluate() blends it, before weather and fogScale) */
export function keyFog(hourIn: number): number {
  const hour = ((hourIn % 24) + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= hour) i++;
  const a = KEYS[i], b = KEYS[i + 1];
  const f = smooth(0, 1, (hour - a.h) / (b.h - a.h));
  return a.fogD + (b.fogD - a.fogD) * f;
}
/** the weather's fog channel, read back from the atmosphere's density */
export function weatherFog(atm: Atmosphere): number {
  return Math.max(0, (atm.fogDensity / (FOG_SCALE * keyFog(atm.hour)) - 1) / 2.5);
}

const VERT = /* glsl */ `
attribute float aCircus;
varying vec2 vUv;
varying float vCircus;
varying float vDist;
varying vec2 vXZ;
void main() {
  vUv = uv; vCircus = aCircus; vXZ = position.xz;
  vec4 c = modelViewMatrix * vec4(position, 1.0);
  vDist = -c.z;
  gl_Position = projectionMatrix * c;
}`;

const FRAG = /* glsl */ `
uniform vec3 uColour;
uniform float uRiver;
uniform float uCircus;
uniform float uTime;
uniform float uFog;
varying vec2 vUv;
varying float vCircus;
varying float vDist;
varying vec2 vXZ;
void main() {
  vec2 e = min(vUv, 1.0 - vUv) * 2.0;
  float soft = smoothstep(0.0, 0.7, e.x) * smoothstep(0.0, 0.9, e.y);
  float drift = 0.75 + 0.25 * sin(vXZ.x * 0.07 + uTime * 0.11) * sin(vXZ.y * 0.05 - uTime * 0.07);
  float a = soft * drift * mix(uRiver, uCircus, vCircus);
  // fade out close to the camera (no flat card in the face) and into the far haze
  a *= smoothstep(4.0, 30.0, vDist) * exp(-vDist * uFog);
  if (a < 0.003) discard;
  gl_FragColor = vec4(uColour, a);
}`;

/** One bank's three soft quads: two level sheets and an upright veil along the long axis. */
function bankQuads(b: Bank, pos: number[], uv: number[], circus: number[], idx: number[]) {
  const axis = b.axis ?? flowAt(b.x, b.z);
  const ax = Math.cos(axis), az = Math.sin(axis), px = -az, pz = ax;
  const ground = b.circus ? naturalHeight(b.x, b.z) : 0;
  const quad = (pts: number[][]) => {
    const base = pos.length / 3;
    for (const p of pts) pos.push(p[0], p[1], p[2]);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (let k = 0; k < 4; k++) circus.push(b.circus ? 1 : 0);
    idx.push(base, base + 2, base + 1, base, base + 3, base + 2);
  };
  const sheet = (y: number, scale: number) => {
    const L = (b.len / 2) * scale, Wd = (b.wide / 2) * scale;
    quad([
      [b.x - ax * L - px * Wd, y, b.z - az * L - pz * Wd],
      [b.x + ax * L - px * Wd, y, b.z + az * L - pz * Wd],
      [b.x + ax * L + px * Wd, y, b.z + az * L + pz * Wd],
      [b.x - ax * L + px * Wd, y, b.z - az * L + pz * Wd],
    ]);
  };
  const y0 = ground + b.y0, y1 = ground + b.y1;
  sheet(y0 + (y1 - y0) * 0.3, 1);
  sheet(y0 + (y1 - y0) * 0.8, 0.75);
  const L = b.len * 0.45;
  quad([
    [b.x - ax * L, y0, b.z - az * L], [b.x + ax * L, y0, b.z + az * L],
    [b.x + ax * L, y1, b.z + az * L], [b.x - ax * L, y1, b.z - az * L],
  ]);
}

export function extras(_track: Track, ctx: ExtrasContext): CityExtra[] {
  if (ctx.preset?.name === 'low' || ctx.preset?.name === 'medium') return []; // High and Ultra only (the lead's draw-call cut)
  const pos: number[] = [], uv: number[] = [], circus: number[] = [], idx: number[] = [];
  for (const b of BANKS) bankQuads(b, pos, uv, circus, idx);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute('aCircus', new THREE.Float32BufferAttribute(circus, 1));
  geo.setIndex(idx);
  geo.computeBoundingSphere();
  const mistColour = new THREE.Color(MIST);
  const uniforms = {
    uColour: { value: new THREE.Color(MIST) },
    uRiver: { value: 0 },
    uCircus: { value: 0 },
    uTime: { value: 0 },
    uFog: { value: 0 },
  };
  const material = new THREE.ShaderMaterial({
    uniforms, vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'rome-mist';
  mesh.renderOrder = 3;
  mesh.visible = false;
  const lv = { river: 0, circus: 0 };
  let disposed = false;
  return [{
    object: mesh,
    update(time: number, atm: Atmosphere) {
      mistLevels(atm.hour, weatherFog(atm), lv);
      uniforms.uRiver.value = lv.river;
      uniforms.uCircus.value = lv.circus;
      uniforms.uTime.value = time;
      uniforms.uFog.value = atm.fogDensity * 0.5;
      // the mist takes the haze's colour, whiter as the day brightens
      const day = clamp01(atm.sunIntensity / 3);
      uniforms.uColour.value.copy(atm.fogColor).lerp(mistColour, 0.15 + 0.45 * day);
      mesh.visible = lv.river > 0.01 || lv.circus > 0.01;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      geo.dispose();
      material.dispose();
    },
  }];
}
