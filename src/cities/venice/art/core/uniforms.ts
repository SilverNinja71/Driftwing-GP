// veniceUniforms (CITY.md §6.1, ATMOSPHERE §9.4): the night hooks every Venice material reads, one set of
// { value } objects shared by reference. The ArchBatch extra's update() writes them each frame.

import type { Atmosphere } from '../../../../render/tod';
import type { VeniceUniforms } from '../contract';

export const veniceUniforms: VeniceUniforms = {
  uTime: { value: 0 }, lights: { value: 0 }, litShare: { value: 0 }, wind: { value: 0.42 }, wet: { value: 0 }, fogShare: { value: 1 },
};

/** The lit-window share by how lit the night is: 22 % at dusk (lights 0.45), 34 % in the evening (0.85),
 *  38 % at night (1); none in daylight. */
export function litShareFor(lights: number): number {
  const L = Math.min(1, Math.max(0, lights));
  if (L <= 0.45) return (L / 0.45) * 0.22;
  if (L <= 0.85) return 0.22 + ((L - 0.45) / 0.4) * 0.12;
  return 0.34 + ((L - 0.85) / 0.15) * 0.04;
}

/** Until the engine gives Atmosphere.fogBase (request R3), the skyline haze's base share is 1: the
 *  haze is 0.5 x the total density (ATMOSPHERE §5.4's fallback). */
export const FOG_BASE_SHARE = 1;

/** Per frame, from the atmosphere (no allocations). */
export function updateUniforms(u: VeniceUniforms, time: number, atm: Atmosphere) {
  u.uTime.value = time;
  u.lights.value = atm.lights;
  u.litShare.value = litShareFor(atm.lights);
  // no wind in the Atmosphere yet (request R4): a calm lagoon breeze, a little more in rain
  u.wind.value = 0.42 + 0.4 * atm.rain;
  u.wet.value = atm.wetness;
  u.fogShare.value = FOG_BASE_SHARE;
}

/** ATMOSPHERE §5.4's skyline fog, as the shader computes it: how fogged (0..1) a point is at `depth`
 *  metres, world height `y`, under total fog density `density`, with base share `share`. */
export function skylineFog(depth: number, y: number, density: number, share = FOG_BASE_SHARE): number {
  const base = density * share;
  const mist = Math.max(density - base, 0);
  const k = 0.3 + (1.25 - 0.3) * Math.exp(-Math.max(y - 2, 0) * 0.012);
  return 1 - Math.exp(-depth * depth * ((0.5 * base) * (0.5 * base) * k + mist * mist * Math.exp(-Math.max(y - 2, 0) / 14)));
}
