import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { setStartLights } from '../src/world/gantry';

/** Which lamps show red (r), green (g) or nothing (.) at race clock t. */
function lights(t: number) {
  const lamps = [0, 1, 2].map(() => new THREE.MeshBasicMaterial());
  setStartLights(lamps, t);
  return lamps.map(({ color: c }) => (c.r > 1 ? 'r' : c.g > 1 ? 'g' : '.')).join('');
}

describe('start lights', () => {
  it('add a red pod on each beat of the countdown, then go green at GO', () => {
    expect(lights(-3.5)).toBe('...');
    expect(lights(-2.5)).toBe('r..');
    expect(lights(-1.5)).toBe('rr.');
    expect(lights(-0.5)).toBe('rrr');
    expect(lights(0)).toBe('ggg');
    expect(lights(1.9)).toBe('ggg');
  });

  it('go dark once the green has faded, for the rest of the race', () => {
    for (const t of [2.7, 3, 10, 95, 600]) expect(lights(t)).toBe('...');
  });
});
