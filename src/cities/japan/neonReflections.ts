// The neon in the wet road: under every blade sign and stall menu on Lantern Street, a long soft
// streak of the sign's colour lies on the tarmac, pointing at the camera the way a reflection on wet
// ground always runs toward the eye. One instanced draw, additive, faded by the road's wetness and
// the dark; it shimmers a little in the rain.

import * as THREE from 'three';
import type { Track } from '../../world/track';
import type { CityExtra } from '../artTypes';
import type { Atmosphere } from '../../render/tod';
import { kit } from './kit';
import { NEON } from './neonProps';

/** The streaks' feet and colours, from the street's props: each blade sign's foot is where its
 *  house front meets the pavement; each stall's menu at its counter. */
function sources(track: Track) {
  const out: { x: number; y: number; z: number; colour: THREE.Color; size: number }[] = [];
  const props = kit.props.fixed?.(track) ?? [];
  // the nearest road sample, and the foot moved onto the road's edge (the reflection lies on the
  // wet tarmac, starting at the kerb below the sign)
  const onRoad = (x: number, z: number) => {
    let best = Infinity, i = 0;
    for (let k = 0; k < track.n; k++) {
      const d = (track.x[k] - x) ** 2 + (track.z[k] - z) ** 2;
      if (d < best) { best = d; i = k; }
    }
    const lat = (x - track.x[i]) * track.rx[i] + (z - track.z[i]) * track.rz[i];
    const edge = Math.sign(lat) * Math.min(Math.abs(lat), track.wallOffset(i) - 0.4);
    return { x: track.x[i] + track.rx[i] * edge, z: track.z[i] + track.rz[i] * edge, y: track.y[i] };
  };
  for (const p of props) {
    const cos = Math.cos(p.rot), sin = Math.sin(p.rot);
    // a point in the prop's own frame (front +z) to the world
    const at = (lx: number, lz: number) => ({ x: p.x + lx * cos + lz * sin, z: p.z - lx * sin + lz * cos });
    let foot: { x: number; z: number } | null = null, k = 0, size = 1;
    const v = p.variant ?? 0;
    if (p.kind === 'townhouse' && v % 0.25 < 0.19) { foot = at(3.5, 4.5 + 1.6); k = Math.floor(v * 997); }
    else if (p.kind === 'townhouse_b' && Math.floor(v * 4) % 4 % 2 === 0) { foot = at(-3.3, 4.2 + 1.6); k = Math.floor((v + 0.5) * 997); }
    else if (p.kind === 'stall') { foot = at(0, 2); k = Math.floor(v * 977) + 2; size = 0.7; }
    if (!foot) continue;
    const r = onRoad(foot.x, foot.z);
    out.push({ x: r.x, z: r.z, y: r.y + 0.05, colour: new THREE.Color(NEON[k % NEON.length]), size });
  }
  return out;
}

export function neonReflections(track: Track): CityExtra | null {
  const src = sources(track);
  if (!src.length) return null;
  const base = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5); // v from 0 (foot) to 1 (far end)
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.setAttribute('position', base.getAttribute('position'));
  geo.setAttribute('uv', base.getAttribute('uv'));
  const foot = new Float32Array(src.length * 4), col = new Float32Array(src.length * 3);
  src.forEach((s, i) => {
    foot.set([s.x, s.y, s.z, s.size], i * 4);
    col.set([s.colour.r, s.colour.g, s.colour.b], i * 3);
  });
  geo.setAttribute('aFoot', new THREE.InstancedBufferAttribute(foot, 4));
  geo.setAttribute('aColour', new THREE.InstancedBufferAttribute(col, 3));
  geo.instanceCount = src.length;
  const uniforms = { uWet: { value: 0 }, uDark: { value: 0 }, uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute vec4 aFoot; attribute vec3 aColour;
      varying vec2 vUv; varying vec3 vColour; varying float vSeed;
      void main() {
        // the streak runs from the sign's foot toward the camera, along the ground
        vec3 toCam = cameraPosition - aFoot.xyz;
        vec2 d = normalize(toCam.xz + vec2(1e-4));
        vec2 across = vec2(-d.y, d.x);
        float len = clamp(length(toCam.xz) * 0.6, 4.0, 26.0) * aFoot.w;
        float wide = 1.3 * aFoot.w;
        vec2 p = aFoot.xz + across * position.x * wide + d * position.z * len;
        vUv = vec2(position.x + 0.5, position.z);
        vColour = aColour;
        vSeed = aFoot.x * 0.37 + aFoot.z * 0.91;
        gl_Position = projectionMatrix * viewMatrix * vec4(p.x, aFoot.y, p.y, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uWet; uniform float uDark; uniform float uTime;
      varying vec2 vUv; varying vec3 vColour; varying float vSeed;
      void main() {
        float across = 1.0 - smoothstep(0.0, 0.5, abs(vUv.x - 0.5));
        float along = smoothstep(0.0, 0.08, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
        // ripples break the streak into bands that drift in the rain
        float ripple = 0.75 + 0.25 * sin(vUv.y * 38.0 - uTime * 3.0 + vSeed) * sin(vUv.x * 9.0 + vSeed);
        float a = across * across * along * ripple * uWet * uDark;
        gl_FragColor = vec4(vColour * a * 2.2, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'neon-reflections';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  return {
    object: mesh,
    update(time: number, atm: Atmosphere) {
      uniforms.uWet.value = THREE.MathUtils.smoothstep(atm.wetness, 0.05, 0.6);
      // like the neon itself: some at dusk, full in the dark
      uniforms.uDark.value = 0.3 + 0.7 * atm.lights;
      uniforms.uTime.value = time;
      mesh.visible = uniforms.uWet.value * uniforms.uDark.value > 0.01;
    },
    dispose() { geo.dispose(); base.dispose(); mat.dispose(); },
  };
}
