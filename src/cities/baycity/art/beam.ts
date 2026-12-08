// The lighthouse beam (CITY.md 7.1, Tier 1b): Pelican Island's lamp sweeps two opposite cones over
// the bay, 3.5 degrees wide and 800 m long, one turn every 10 s, `#fff4d6`, with an opacity of
// 0.07 · smoothstep(0.15, 0.7, lights) · (1 + 0.6 · cover). Drawn additively in the glow batch's
// draw (glow.ts) at dusk and at night, Medium and up; Low keeps only the lamp's 7 m flash halo
// (island.ts).

import * as THREE from 'three';
import type { Track } from '../../../world/track';
import type { Atmosphere } from '../../../render/tod';
import type { CityExtra, ExtrasContext } from '../../artTypes';
import { FOG } from '../sky';
import { smoothstep } from './materials';
import { LIGHTHOUSE } from './island';
import { glowFor, type BeamState } from './glow';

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

/** The beam's turn (radians about y) at a time. */
export const beamAngle = (time: number) => -((time % BEAM.period) / BEAM.period) * Math.PI * 2;

/** The beam (none on Low): it rides in the glow batch's draw (glow.ts), so no extra of its own. */
export function beamExtras(track: Track, ctx: ExtrasContext): CityExtra[] {
  if (ctx.preset.name === 'low') return [];
  glowFor(track).beam({
    x: LIGHTHOUSE.x, y: LIGHTHOUSE.lampY, z: LIGHTHOUSE.z,
    length: BEAM.length, radius: BEAM.length * Math.tan(BEAM.halfAngle), sides: BEAM.sides, colour: BEAM.colour,
    state(time: number, atm: Atmosphere, out: BeamState) {
      out.opacity = beamOpacity(atm.lights, FOG.cover(atm.hour));
      out.angle = beamAngle(time);
    },
  });
  return [];
}
