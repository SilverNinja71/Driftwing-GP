// Humped bridges (src/world/humps.ts, RouteDef.humps): laid on the road heights after smoothing and
// grade limiting. A route without them keeps exactly the heights it had.
import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { humpParts, humpProfile, type HumpDef } from '../src/world/humps';
import { CITY_BY_ID } from '../src/cities';

const route = CITY_BY_ID.japan.routeOrder[0];

describe('humped bridges', () => {
  it('leave a route without humps exactly as it was', () => {
    const plain = new Track(ROUTES[route]());
    const empty = new Track({ ...ROUTES[route](), humps: [] });
    expect(Array.from(empty.y)).toEqual(Array.from(plain.y));
  });

  it('make a smooth hump of the asked height that ends at the road', () => {
    const h: HumpDef = { name: 'test', at: [0, 0], rise: 4 };
    const { half } = humpParts(h);
    expect(humpProfile(0, h)).toBeCloseTo(4, 6);
    expect(humpProfile(half, h)).toBeCloseTo(0, 6);
    expect(humpProfile(half + 5, h)).toBe(0);
    let prev = humpProfile(0, h);
    for (let d = 0.1; d <= half; d += 0.1) {
      const y = humpProfile(d, h);
      expect(y).toBeLessThanOrEqual(prev + 1e-9); // only ever falls from the top
      expect(prev - y).toBeLessThanOrEqual(0.13 * 0.1 + 1e-6); // never steeper than the grade
      prev = y;
    }
  });

  it('raise the road round the sample nearest the hump by its rise', () => {
    const plain = new Track(ROUTES[route]());
    const i = Math.floor(plain.n / 2);
    const h: HumpDef = { name: 'test', at: [plain.x[i], plain.z[i]], rise: 3 };
    const humped = new Track({ ...ROUTES[route](), humps: [h] });
    expect(humped.y[i] - plain.y[i]).toBeCloseTo(3, 1);
    const far = (i + Math.ceil((humpParts(h).half + 20) / plain.ds)) % plain.n;
    expect(humped.y[far]).toBeCloseTo(plain.y[far], 6);
  });
});
