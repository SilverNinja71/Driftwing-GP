// The Blue Cathedral's light (CITY.md 6.7): blends the atmosphere toward the cave's as the camera
// passes the portal and back out at the mouth, and records the outside's fog and sun in CAVE_VIEW.
//
// The engine calls it (CityArt.light, E3) once per frame in which setTime evaluated the atmosphere
// afresh, before the backdrop, the sky and the extras read it. Two weights, from the camera's road
// metre and whether it is inside the shell:
//   - kLight (sun, environment, exposure, bloom, grade) rises over the 18 m after the portal and
//     falls between s 3626 and 3671, about 1.3 s at 120 km/h: the eye adapting at the doorway;
//   - kFog (the cave's teal haze) rises with it but is gone by s 3560, so the doorway, the far rim
//     and the sky's horizon band are never painted teal while the arch is in view (critic).
// It mutates `atm` in place and allocates nothing.

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import { CAVE_LIGHT } from '../sky';
import { TUNNEL } from '../places';
import { CAVE_VIEW, LOCATED, depthAt, locate, setCaveTrack } from '../tunnel';
import { EV } from './materials';

const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** The weights the last call worked out (the cave extra reads them for its hemisphere light). */
export const CAVE_STATE = {
  /** 0 outside, 1 deep in the cave: sun, exposure, bloom, grade */
  kLight: 0,
  /** 0 outside, 1 in the cave's haze */
  kFog: 0,
  /** 1 in the rock bore, 0 in the cathedral */
  bore: 0,
  /** the camera's road metre (NaN when it is nowhere near the cave) */
  s: NaN,
};

/** Where kLight and kFog rise and fall (road metres). */
export const CAVE_FADES = {
  lightIn: [TUNNEL.portal, TUNNEL.portal + CAVE_LIGHT.fade] as const,       // 3254 → 3272
  lightOut: [TUNNEL.mouth - 34, TUNNEL.mouth + 11] as const,                 // 3626 → 3671
  fogOut: [3480, 3560] as const,
  bore: [3314, 3334] as const,
};

let cols: { fog: THREE.Color; bore: THREE.Color; tint: THREE.Color } | null = null;
function colours() {
  return (cols ??= {
    fog: new THREE.Color(CAVE_LIGHT.fog),
    bore: new THREE.Color(CAVE_LIGHT.bore.fog),
    tint: new THREE.Color(CAVE_LIGHT.tint),
  });
}

// the cave line's box, so a camera far from the cave costs four comparisons
let box: { x0: number; x1: number; z0: number; z1: number } | null = null;
let boxTrack: Track | null = null;

function inBox(track: Track, x: number, z: number) {
  if (boxTrack !== track || !box) {
    boxTrack = track;
    box = { x0: Infinity, x1: -Infinity, z0: Infinity, z1: -Infinity };
    for (let i = Math.floor(3220 / track.ds); i <= Math.ceil(3700 / track.ds) && i < track.n; i++) {
      box.x0 = Math.min(box.x0, track.x[i]); box.x1 = Math.max(box.x1, track.x[i]);
      box.z0 = Math.min(box.z0, track.z[i]); box.z1 = Math.max(box.z1, track.z[i]);
    }
  }
  const m = 70;
  return x > box.x0 - m && x < box.x1 + m && z > box.z0 - m && z < box.z1 + m;
}

/** The cave's weights for a camera at (x, y, z); fills CAVE_STATE. */
export function caveWeights(track: Track, x: number, y: number, z: number) {
  CAVE_STATE.kLight = 0; CAVE_STATE.kFog = 0; CAVE_STATE.bore = 0; CAVE_STATE.s = NaN;
  if (track.def.id !== TUNNEL.route || !inBox(track, x, z)) return CAVE_STATE;
  setCaveTrack(track);
  const p = locate(x, y, z);
  const s = p.s;
  CAVE_STATE.s = s;
  if (s < TUNNEL.portal - 2 || s > CAVE_FADES.lightOut[1]) return CAVE_STATE;
  // inside the shell, or on the road just out of the mouth (where kLight is still fading)
  const depth = depthAt(s, p.u, p.v);
  let gate = smooth(-3, 0.5, depth);
  if (s > TUNNEL.mouth - 6) gate = Math.max(gate, (1 - smooth(22, 32, Math.abs(p.u))) * (1 - smooth(30, 40, p.v)) * smooth(-6, -2, p.v));
  const kIn = smooth(CAVE_FADES.lightIn[0], CAVE_FADES.lightIn[1], s);
  const kOut = 1 - smooth(CAVE_FADES.lightOut[0], CAVE_FADES.lightOut[1], s);
  CAVE_STATE.kLight = kIn * kOut * gate;
  CAVE_STATE.kFog = kIn * (1 - smooth(CAVE_FADES.fogOut[0], CAVE_FADES.fogOut[1], s)) * gate;
  CAVE_STATE.bore = 1 - smooth(CAVE_FADES.bore[0], CAVE_FADES.bore[1], s);
  return CAVE_STATE;
}

/** Blend `atm` toward the cave's light for the camera (CITY.md 6.7). First it records the outside's
 *  fog and sun in CAVE_VIEW.outside, for the massif, the plume and the deck. */
export function caveLight(atm: Atmosphere, camera: THREE.Camera, track: Track): void {
  const o = CAVE_VIEW.outside;
  o.valid = true;
  o.r = atm.fogColor.r; o.g = atm.fogColor.g; o.b = atm.fogColor.b;
  o.fogDensity = atm.fogDensity;
  o.sunIntensity = atm.sunIntensity;
  const c = camera.position;
  const w = caveWeights(track, c.x, c.y, c.z);
  EV.uCaveGlow.value = w.kLight * (1 - w.bore);
  const kl = w.kLight, kf = w.kFog;
  if (kl > 0) {
    const C = colours();
    atm.sunIntensity = lerp(atm.sunIntensity, CAVE_LIGHT.sun, kl);
    atm.envIntensity = lerp(atm.envIntensity, CAVE_LIGHT.env, kl);
    atm.exposure = lerp(atm.exposure, CAVE_LIGHT.exp, kl);
    atm.bloom = lerp(atm.bloom, CAVE_LIGHT.bloom, kl);
    atm.grade.tint.lerp(C.tint, kl);
    atm.grade.saturation = lerp(atm.grade.saturation, CAVE_LIGHT.sat, kl);
  }
  if (kf > 0) {
    const C = colours();
    // the bore's haze is near black; the cathedral's teal
    const r = lerp(C.fog.r, C.bore.r, w.bore), g = lerp(C.fog.g, C.bore.g, w.bore), b = lerp(C.fog.b, C.bore.b, w.bore);
    atm.fogColor.r = lerp(atm.fogColor.r, r, kf); atm.fogColor.g = lerp(atm.fogColor.g, g, kf); atm.fogColor.b = lerp(atm.fogColor.b, b, kf);
    atm.fogSun.r = lerp(atm.fogSun.r, r, kf); atm.fogSun.g = lerp(atm.fogSun.g, g, kf); atm.fogSun.b = lerp(atm.fogSun.b, b, kf);
    atm.fogDensity = lerp(atm.fogDensity, CAVE_LIGHT.fogD, kf);
  }
}

/** The hemisphere light's strength for the last weights: 0.6 x kLight in the cathedral, 0.25 x kLight
 *  in the bore. */
export function caveAmbient() {
  return CAVE_STATE.kLight * lerp(CAVE_LIGHT.ambientI, CAVE_LIGHT.bore.ambientI, CAVE_STATE.bore);
}
