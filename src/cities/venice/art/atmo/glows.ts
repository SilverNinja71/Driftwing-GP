// The night glows (CITY.md §11.6, ATMOSPHERE §9.2): soft additive halos on every lamp head, the
// gate pylons' lanterns and the Porta di Terra's five cable lanterns. One instanced draw, shown only
// at dusk and at night (lights > 0.05), capped per preset (250, 120 on Low).

import { cableSpan } from '../cityscape/cable';
import * as THREE from 'three';
import type { Track } from '../../../../world/track';
import type { Atmosphere } from '../../../../render/tod';
import type { CityExtra } from '../../../artTypes';
import type { Preset } from '../contract';
import { GATE_DRESS, PT_CABLE } from '../../places';
import { VENICE_LAMP } from '../../sky';
import { GLOWS, glowsOn } from './rules';
import { billboardGLSL, pxScale, quadGeometry } from './billboard';

export interface GlowSource { x: number; y: number; z: number; size: number; colour: string; strength: number; what: 'lamp' | 'pylon' | 'cable' }

/** A lamp head as the glows take it (from P1's lampPosts). */
export interface LampHead { x: number; y: number; z: number; size?: number; colour?: string; strength?: number }

/** the globe's centre is 8.35 m up the pylon; its lantern hangs under it */
const PYLON_LANTERN = 7.1;

/** The ground (or water) a thing stands on. */
function groundY(track: Track, x: number, z: number): number {
  return Math.max(0, track.def.land.height(x, z));
}

/** The gate pylons' lanterns: on both routes (both pass the gate). */
export function pylonLanterns(track: Track): GlowSource[] {
  return GATE_DRESS.filter((d) => d.kind === 'pylon-globo').map((d) => ({
    x: d.x, z: d.z, y: (d.water ? (d.y ?? 0) : groundY(track, d.x, d.z)) + PYLON_LANTERN,
    size: 1.1, colour: VENICE_LAMP, strength: 2.6, what: 'pylon' as const,
  }));
}

/** The Porta di Terra's five lanterns along its cable: only on a route that passes under it. */
export function cableLanterns(track: Track): GlowSource[] {
  const [ax, az] = PT_CABLE.a, [bx, bz] = PT_CABLE.b;
  const mx = (ax + bx) / 2, mz = (az + bz) / 2;
  const i = track.nearestGlobal(mx, mz);
  if (Math.hypot(track.x[i] - mx, track.z[i] - mz) > 40) return [];
  // the drawn cable's own lanterns (art/cityscape/cable.ts), so each glow sits on its lamp's glass
  return cableSpan(track).lanterns.map(([x, y, z]) => ({ x, y, z, size: 1.0, colour: '#ffb060', strength: 2.4, what: 'cable' as const }));
}

/** Every glow on a route, the pylons and the cable first, then the lamps thinned evenly to the
 *  preset's cap. */
export function glowSources(track: Track, preset: Preset, lamps: LampHead[]): GlowSource[] {
  const fixed = [...pylonLanterns(track), ...cableLanterns(track)];
  const room = Math.max(0, GLOWS[preset] - fixed.length);
  const out: GlowSource[] = [...fixed];
  const step = lamps.length > room ? lamps.length / room : 1;
  for (let f = 0; f < lamps.length && out.length < GLOWS[preset]; f += step) {
    const l = lamps[Math.floor(f)];
    out.push({ x: l.x, y: l.y, z: l.z, size: l.size ?? 1.4, colour: l.colour ?? VENICE_LAMP, strength: l.strength ?? 2.8, what: 'lamp' });
  }
  return out;
}

const vert = /* glsl */ `
attribute vec3 aPos;
attribute vec4 aGlow; // rgb (× strength), size (m)
uniform float uFogD;
varying vec2 vUv;
varying vec3 vCol;
${billboardGLSL}
void main() {
  float dist;
  gl_Position = dwBillboard(aPos, aGlow.w, dist);
  vUv = position.xy * 2.0;
  float f = uFogD * dist;
  vCol = aGlow.rgb * exp(-f * f);
}`;

const frag = /* glsl */ `
uniform float uLights;
varying vec2 vUv;
varying vec3 vCol;
void main() {
  float r2 = dot(vUv, vUv);
  float a = exp(-r2 * 5.0) * (1.0 - smoothstep(0.7, 1.0, r2)) + 0.35 * exp(-r2 * 40.0);
  gl_FragColor = vec4(vCol * a * uLights, 1.0);
}`;

export interface GlowExtra extends CityExtra { sources: GlowSource[]; mesh: THREE.Mesh }

export function buildGlows(track: Track, preset: Preset, lamps: LampHead[], renderer: THREE.WebGLRenderer | null): GlowExtra {
  const sources = glowSources(track, preset, lamps);
  const geometry = quadGeometry();
  const pos = new Float32Array(sources.length * 3), glow = new Float32Array(sources.length * 4);
  const c = new THREE.Color();
  sources.forEach((s, i) => {
    pos.set([s.x, s.y, s.z], i * 3);
    c.set(s.colour).multiplyScalar(s.strength);
    glow.set([c.r, c.g, c.b, s.size], i * 4);
  });
  geometry.setAttribute('aPos', new THREE.InstancedBufferAttribute(pos, 3));
  geometry.setAttribute('aGlow', new THREE.InstancedBufferAttribute(glow, 4));
  geometry.instanceCount = sources.length;
  const material = new THREE.ShaderMaterial({
    vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, depthTest: true,
    blending: THREE.AdditiveBlending, fog: false,
    uniforms: { uPx: { value: 540 }, uMinPx: { value: 2.0 }, uLights: { value: 0 }, uFogD: { value: 0 } },
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'venice-glows';
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;
  mesh.visible = false;
  const u = material.uniforms;
  return {
    object: mesh, sources, mesh,
    update(_time: number, a: Atmosphere, camera: THREE.Camera) {
      mesh.visible = sources.length > 0 && glowsOn(a);
      if (!mesh.visible) return;
      u.uLights.value = Math.min(1, (a.lights - 0.05) / 0.3);
      u.uFogD.value = a.fogDensity;
      u.uPx.value = pxScale(renderer, camera);
    },
    dispose() { geometry.dispose(); material.dispose(); },
  };
}
