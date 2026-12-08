// The lighthouse beam (CITY.md 7.1, Tier 1b): Pelican Island's lamp sweeps two opposite cones over
// the bay, 3.5 degrees wide and 800 m long, one turn every 10 s, `#fff4d6`, with an opacity of
// 0.07 · smoothstep(0.15, 0.7, lights) · (1 + 0.6 · cover). One additive draw at dusk and at night,
// Medium and up; Low keeps only the lamp's 7 m flash halo (island.ts).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { FOG } from '../sky';
import { smoothstep } from './materials';
import { LIGHTHOUSE } from './island';

export const BEAM = { length: 800, halfAngle: (1.75 * Math.PI) / 180, period: 10, sides: 24, colour: '#fff4d6', opacity: 0.07 };

/** The beam's opacity for the atmosphere's lights and the marine layer's cover. */
export function beamOpacity(lights: number, cover: number): number {
  return BEAM.opacity * smoothstep(0.15, 0.7, lights) * (1 + 0.6 * cover);
}

/** Two open cones from the lamp along local +x and -x (apex at the origin); `aAlong` 0 at the
 *  apex, 1 at the far rim. */
export function beamGeometry(): THREE.BufferGeometry {
  const { length: L, halfAngle, sides: n } = BEAM, R = L * Math.tan(halfAngle);
  const pos: number[] = [], along: number[] = [], idx: number[] = [];
  for (const dir of [1, -1]) {
    const base = pos.length / 3;
    pos.push(0, 0, 0); along.push(0);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      pos.push(dir * L, Math.sin(a) * R, Math.cos(a) * R); along.push(1);
    }
    for (let i = 0; i < n; i++) idx.push(base, base + 1 + i, base + 1 + ((i + 1) % n));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('aAlong', new THREE.Float32BufferAttribute(along, 1));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

const VERT = /* glsl */ `
attribute float aAlong;
varying float vAlong;
void main() { vAlong = aAlong; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
`;
const FRAG = /* glsl */ `
uniform vec3 uColour;
uniform float uOpacity;
varying float vAlong;
void main() {
  float a = uOpacity * pow(1.0 - vAlong, 1.4) * smoothstep(0.0, 0.02, vAlong);
  gl_FragColor = vec4(uColour * a, 1.0);
}
`;

/** The beam's extra (none on Low). */
export function beamExtras(_track: Track, ctx: ExtrasContext): CityExtra[] {
  if (ctx.preset.name === 'low') return [];
  const geo = beamGeometry();
  const mat = new THREE.ShaderMaterial({
    name: 'bay-beam',
    uniforms: { uColour: { value: new THREE.Color(BEAM.colour) }, uOpacity: { value: 0 } },
    vertexShader: VERT, fragmentShader: FRAG,
    transparent: true, depthWrite: false, depthTest: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'bay-beam';
  mesh.position.set(LIGHTHOUSE.x, LIGHTHOUSE.lampY, LIGHTHOUSE.z);
  mesh.castShadow = false; mesh.receiveShadow = false;
  mesh.renderOrder = 6;
  mesh.visible = false;
  return [{
    object: mesh,
    update(time: number, atm: Atmosphere) {
      const o = beamOpacity(atm.lights, FOG.cover(atm.hour));
      mat.uniforms.uOpacity.value = o;
      mesh.visible = o > 0.001;
      if (mesh.visible) mesh.rotation.y = -((time % BEAM.period) / BEAM.period) * Math.PI * 2;
    },
    dispose() { geo.dispose(); mat.dispose(); },
  }];
}
