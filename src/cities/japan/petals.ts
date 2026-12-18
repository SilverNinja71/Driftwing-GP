// Cherry petals, everywhere the Kagami Cup runs (one spring day):
// - falling: a drift of petals round the camera, fluttering down and carried by the wind, wrapped
//   in a box that follows the camera, so there are always some in view and never a sudden edge
// - lying: petals on the tarmac and the verges, gathered in drifts along the kerbs where the wind
//   and the cars leave them, thinner in the middle of the road
// - floating: rafts of petals on the lake and the koi pond near the road, bobbing on the water and
//   turning slowly, their colour taking a little of the water's
// Each is one instanced draw. The petals take the sky's light: rose by dusk, pale by day, and they
// glow a little in the town's light after dark.

import * as THREE from 'three';
import type { Track } from '../../world/track';
import type { CityExtra } from '../artTypes';
import type { Atmosphere } from '../../render/tod';
import type { QualityPreset } from '../../render/quality';
import { mulberry32 } from '../../core/rng';
import { waterAt } from './land';

/** A petal: a soft five-sided shape with a notch, 1 unit long, in the xz plane. */
function petalShape(): THREE.BufferGeometry {
  // a fan round the base: base, left, left shoulder, notch, right shoulder, right
  const v = [0, 0, -0.5, -0.28, 0, -0.1, -0.22, 0, 0.32, 0, 0, 0.42, 0.22, 0, 0.32, 0.28, 0, -0.1];
  const idx = [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 5, 4];
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  g.setIndex(idx);
  return g;
}

const PINKS = ['#f6c9d2', '#f0b1c0', '#fadde3', '#e59aac'].map((h) => new THREE.Color(h));

const COMMON_VERT = /* glsl */ `
  attribute vec4 aSeed;
  attribute vec3 aColour;
  uniform float uTime;
  varying vec3 vColour;
  varying float vFog;
  vec3 spin(vec3 p, float a, float b) {
    float ca = cos(a), sa = sin(a), cb = cos(b), sb = sin(b);
    p = vec3(p.x, p.y * ca - p.z * sa, p.y * sa + p.z * ca);
    return vec3(p.x * cb + p.z * sb, p.y, -p.x * sb + p.z * cb);
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uFog;
  uniform float uLight, uGlow;
  varying vec3 vColour;
  varying float vFog;
  void main() {
    vec3 c = vColour * uLight + vColour * uGlow;
    gl_FragColor = vec4(mix(c, uFog, vFog), 1.0);
    #include <colorspace_fragment>
  }
`;

/** The petals' light from the sky: the hemisphere's brightness, and a little of the town's glow. */
function light(atm: Atmosphere) {
  const sky = (atm.zenith.r + atm.zenith.g + atm.zenith.b + atm.horizon.r + atm.horizon.g + atm.horizon.b) / 6;
  return { light: Math.min(1.05, 0.28 + sky * 1.6 + atm.sunIntensity * 0.12), glow: 0.22 * atm.lights };
}

function material(vert: string, extra: Record<string, THREE.IUniform> = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uFog: { value: new THREE.Color() }, uFogDensity: { value: 0 }, uLight: { value: 1 }, uGlow: { value: 0 }, ...extra },
    vertexShader: COMMON_VERT + vert,
    fragmentShader: FRAG,
    side: THREE.DoubleSide,
  });
}

/** fog the way the scene's exp2 fog has it */
const FOG = /* glsl */ `
  uniform float uFogDensity;
  float fogOf(vec3 world) { float d = length(world - cameraPosition) * uFogDensity; return 1.0 - exp(-d * d); }
`;

function update(mat: THREE.ShaderMaterial, t: number, atm: Atmosphere) {
  const l = light(atm);
  mat.uniforms.uTime.value = t;
  mat.uniforms.uLight.value = l.light;
  mat.uniforms.uGlow.value = l.glow;
  (mat.uniforms.uFog.value as THREE.Color).copy(atm.fogColor);
  mat.uniforms.uFogDensity.value = atm.fogDensity;
}

/** Petals falling round the camera. */
function falling(count: number): CityExtra {
  const geo = new THREE.InstancedBufferGeometry().copy(petalShape() as unknown as THREE.InstancedBufferGeometry);
  geo.instanceCount = count;
  const rnd = mulberry32(4242);
  const seed = new Float32Array(count * 4), col = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    seed.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    PINKS[Math.floor(rnd() * PINKS.length)].toArray(col, i * 3);
  }
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  geo.setAttribute('aColour', new THREE.InstancedBufferAttribute(col, 3));
  const mat = material(FOG + /* glsl */ `
    uniform vec3 uBox, uCam, uWind;
    void main() {
      vColour = aColour * (0.85 + 0.3 * aSeed.w);
      float t = uTime;
      // fall slowly, drift with the wind, swing side to side as a petal does
      vec3 p = aSeed.xyz * uBox;
      p.y -= t * (0.55 + aSeed.w * 0.6);
      p.xz += uWind.xz * t * (0.7 + aSeed.w * 0.6);
      p.x += sin(t * (1.1 + aSeed.x) + aSeed.y * 30.0) * 0.6;
      p.z += cos(t * (0.9 + aSeed.z) + aSeed.x * 30.0) * 0.6;
      // wrapped into the box round the camera
      vec3 lo = uCam - uBox * vec3(0.5, 0.35, 0.5);
      p = lo + mod(p - lo, uBox);
      vec3 local = spin(position * 0.16, t * (2.0 + aSeed.y * 3.0) + aSeed.z * 6.3, t * (1.2 + aSeed.x) + aSeed.w * 6.3);
      vec3 world = p + local;
      vFog = fogOf(world);
      // fade the farthest out so the box's edge never shows
      float d = length(world.xz - uCam.xz) / (0.5 * uBox.x);
      vFog = max(vFog, smoothstep(0.75, 1.0, d));
      gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
    }
  `, { uBox: { value: new THREE.Vector3(70, 26, 70) }, uCam: { value: new THREE.Vector3() }, uWind: { value: new THREE.Vector3(0.9, 0, 0.5) } });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'petals-falling';
  mesh.frustumCulled = false;
  return {
    object: mesh,
    update(t, atm, camera) {
      update(mat, t, atm);
      (mat.uniforms.uCam.value as THREE.Vector3).copy(camera.position);
    },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

interface Spot { x: number; y: number; z: number; water: boolean }

/** Where petals lie: on the road (in drifts along both kerbs) and on water close to the road. */
export function petalSpots(track: Track, perMetre: number, seed = 77): Spot[] {
  const rnd = mulberry32(seed);
  const out: Spot[] = [];
  const sea = track.def.land.seaLevel;
  const last = track.closed ? track.n : track.raceEnd;
  for (let i = 0; i < last; i++) {
    // patchy: some stretches are thick with petals, others nearly bare
    const patch = 0.35 + 0.65 * Math.max(0, Math.sin(i * track.ds * 0.021 + 1.3) * Math.sin(i * track.ds * 0.0073 + 0.4));
    const n = perMetre * track.ds * patch;
    const count = Math.floor(n) + (rnd() < n - Math.floor(n) ? 1 : 0);
    for (let k = 0; k < count; k++) {
      const half = track.wallOffset(i) - 0.3;
      // most near the kerbs, some across the road
      const u = rnd();
      const side = rnd() < 0.5 ? -1 : 1;
      const lat = u < 0.7 ? side * half * (0.78 + 0.22 * Math.sqrt(rnd())) : (rnd() * 2 - 1) * half;
      const p = track.pointAt(i, lat);
      out.push({ x: p.x + (rnd() - 0.5) * track.ds, y: p.y + 0.03, z: p.z + (rnd() - 0.5) * track.ds, water: false });
    }
    // floating rafts on water within reach of the road
    if (i % 3 === 0) {
      for (const side of [-1, 1]) {
        const off = track.wallOffset(i) + 3 + rnd() * 22;
        const p = track.pointAt(i, side * off);
        const pond = waterAt(p.x, p.z);
        const lake = sea !== null && sea !== undefined && track.terrainHeight(p.x, p.z, i) < sea - 0.15 ? sea : null;
        const level = pond ?? lake;
        if (level === null) continue;
        const raft = 6 + Math.floor(rnd() * 14);
        for (let r = 0; r < raft; r++) {
          const a = rnd() * Math.PI * 2, d = Math.sqrt(rnd()) * 2.4;
          out.push({ x: p.x + Math.cos(a) * d, y: level + 0.02, z: p.z + Math.sin(a) * d, water: true });
        }
      }
    }
  }
  return out;
}

/** Petals lying on the road, or floating on the water. */
function lying(spots: Spot[], water: boolean): CityExtra | null {
  const list = spots.filter((s) => s.water === water);
  if (!list.length) return null;
  const geo = new THREE.InstancedBufferGeometry().copy(petalShape() as unknown as THREE.InstancedBufferGeometry);
  geo.instanceCount = list.length;
  const rnd = mulberry32(water ? 9 : 5);
  const seed = new Float32Array(list.length * 4), col = new Float32Array(list.length * 3), at = new Float32Array(list.length * 3);
  const wet = new THREE.Color('#9a7f9a');
  list.forEach((s, i) => {
    at.set([s.x, s.y, s.z], i * 3);
    seed.set([rnd(), rnd(), rnd(), rnd()], i * 4);
    const c = PINKS[Math.floor(rnd() * PINKS.length)].clone();
    // on the road they're bruised and wet, on the water they take a little of its colour
    c.lerp(wet, water ? 0.18 : 0.3).toArray(col, i * 3);
  });
  geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(seed, 4));
  geo.setAttribute('aColour', new THREE.InstancedBufferAttribute(col, 3));
  geo.setAttribute('aAt', new THREE.InstancedBufferAttribute(at, 3));
  const mat = material(FOG + /* glsl */ `
    attribute vec3 aAt;
    uniform float uWater;
    void main() {
      vColour = aColour * (0.8 + 0.3 * aSeed.w);
      float size = 0.26 + aSeed.x * 0.12;
      // lying flat, at its own angle; on water it bobs and turns slowly
      float turn = aSeed.y * 6.283 + uWater * uTime * (0.05 + aSeed.z * 0.1);
      vec3 local = position * size;
      local = vec3(local.x * cos(turn) - local.z * sin(turn), 0.0, local.x * sin(turn) + local.z * cos(turn));
      vec3 world = aAt + local;
      world.y += uWater * sin(uTime * 1.3 + aSeed.w * 20.0 + aAt.x * 0.4) * 0.03;
      vFog = fogOf(world);
      gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
    }
  `, { uWater: { value: water ? 1 : 0 } });
  // drawn just over the road and the water (no fighting with either)
  mat.polygonOffset = true;
  mat.polygonOffsetFactor = -2;
  mat.polygonOffsetUnits = -2;
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = water ? 'petals-floating' : 'petals-lying';
  // instanced over the whole route: one bound round all of it
  geo.boundingSphere = new THREE.Sphere();
  const box = new THREE.Box3();
  list.forEach((s) => box.expandByPoint(new THREE.Vector3(s.x, s.y, s.z)));
  box.getBoundingSphere(geo.boundingSphere);
  geo.boundingSphere.radius += 1;
  return {
    object: mesh,
    update(t, atm) { update(mat, t, atm); },
    dispose() { geo.dispose(); mat.dispose(); },
  };
}

/** All three, sized to the quality preset (none falling on Low). */
export function petals(track: Track, preset: QualityPreset): CityExtra[] {
  const low = preset.name === 'low';
  const out: CityExtra[] = [];
  if (!low) out.push(falling(preset.name === 'medium' ? 900 : 1600));
  const spots = petalSpots(track, low ? 1 : 2.6);
  for (const water of [false, true]) {
    const e = lying(spots, water);
    if (e) out.push(e);
  }
  return out;
}
