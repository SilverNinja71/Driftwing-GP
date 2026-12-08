// The bay city, P1: ground, routes and events (CITY.md 15, P1's acceptance).
import { describe, it, expect } from 'vitest';
import { Track } from '../../../src/world/track';
import { CITY_BY_ID } from '../../../src/cities';
import { validateRamps, validateRings, rampFlightZones } from '../../../src/world/placements';

const city = CITY_BY_ID.baycity;
const build = (id: string) => new Track(city.routes[id]());

describe('P1 ground, routes and events', () => {
  it('builds both routes with the design numbers', () => {
    const f = build('baycity-fogline'), l = build('baycity-lantern');
    expect(f.raceEnd * f.ds - 36).toBeGreaterThan(3688);
    expect(f.raceEnd * f.ds - 36).toBeLessThan(3692);
    for (const [t, max] of [[f, 0.135], [l, 0.205]] as const) {
      let g = 0;
      for (let i = 0; i <= t.raceEnd; i++) g = Math.max(g, Math.abs(t.grade[i]));
      expect(g).toBeLessThanOrEqual(max);
    }
    expect(validateRamps(f)).toEqual([]);
    expect(validateRings(f)).toEqual([]);
    expect(validateRamps(l)).toEqual([]);
    expect(validateRings(l)).toEqual([]);
    expect(rampFlightZones(l.def).map((z) => [z.from, z.to])).toEqual([[185, 305], [2665, 2785]]);
  });
});
