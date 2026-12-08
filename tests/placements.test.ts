import { describe, it, expect } from 'vitest';
import { Track } from '../src/world/track';
import { KICKER_BEVEL, RAMP, kickersOf, rampAt, routePlacements, type RampHit, type RampSite } from '../src/world/placements';
import { mulberry32 } from '../src/core/rng';
import { loopRoute, straightRoute } from './flightFixtures';

// The kickers' physics (A3): what rampAt adds to the road, on synthetic roads with their own ramps.

const LIP = 600;
const kicker: RampSite = { s: LIP, kind: 'kicker' };
const track = new Track(straightRoute({ ramps: [kicker] }));
const bare = new Track(straightRoute());
const hit: RampHit = { h: 0, slope: 0 };

/** rampAt at road metres s and lateral lat. */
function at(t: Track, s: number, lat = 0) {
  const u = s / t.ds, a = Math.floor(u);
  return { ...rampAt(t, a, u - a, lat, hit) };
}

/** The same answer worked out the long way, from the route's own ramp list. */
function bruteForce(t: Track, s: number, lat: number, a: number) {
  for (const r of routePlacements(t.def).ramps) {
    if (r.kind !== 'kicker') continue;
    const len = r.len ?? RAMP.len, h = r.h ?? RAMP.h;
    let d = s - (r.s - len);
    if (t.closed) d = ((d % (t.n * t.ds)) + t.n * t.ds) % (t.n * t.ds);
    if (d < 0 || d >= len) continue;
    const side = r.w !== undefined ? r.w / 2 - Math.abs(lat - (r.lat ?? 0)) : t.halfW[a] - Math.abs(lat);
    if (side <= 0) continue;
    const e = Math.min(1, side / KICKER_BEVEL), u = d / len;
    return { h: h * u * u * e, slope: ((2 * h * u) / len) * e };
  }
  return { h: 0, slope: 0 };
}

describe('kickers on the road', () => {
  it('nothing before the slope, h·t² up it with the slope rising, nothing past the lip', () => {
    expect(at(track, LIP - RAMP.len - 4)).toEqual({ h: 0, slope: 0 });
    for (const t of [0.1, 0.375, 0.6, 0.95]) {
      const r = at(track, LIP - RAMP.len * (1 - t));
      expect(r.h).toBeCloseTo(RAMP.h * t * t, 6);
      expect(r.slope).toBeCloseTo((2 * RAMP.h * t) / RAMP.len, 6);
      expect(r.slope).toBeGreaterThan(0);
    }
    expect(at(track, LIP + 0.01)).toEqual({ h: 0, slope: 0 });
    expect(at(track, LIP + 30)).toEqual({ h: 0, slope: 0 });
    // across the whole asphalt, bevelled at its edges, and nothing on the shoulder
    const hw = track.halfW[Math.round((LIP - 4) / track.ds)];
    expect(at(track, LIP - 4, hw - 0.5).h).toBeCloseTo(at(track, LIP - 4, 0).h, 6);
    expect(at(track, LIP - 4, hw - KICKER_BEVEL / 2).h).toBeCloseTo(at(track, LIP - 4, 0).h / 2, 6);
    expect(at(track, LIP - 4, hw + 0.2).h).toBe(0);
  });

  it('a narrow kicker stands at its own lateral spot', () => {
    const t = new Track(straightRoute({ ramps: [{ s: LIP, kind: 'kicker', w: 4, lat: 2, h: 1 }] }));
    expect(at(t, LIP - 2, 2).h).toBeCloseTo((14 / 16) ** 2, 6);
    expect(at(t, LIP - 2, -0.5).h).toBe(0);
    expect(at(t, LIP - 2, 4.5).h).toBe(0);
    expect(at(t, LIP - 2, 0.1).h).toBeCloseTo((14 / 16) ** 2 * (0.1 / KICKER_BEVEL), 6);
  });

  it('ground() stands on it and calls it ramp', () => {
    for (const s of [LIP - 12, LIP - 6, LIP - 2]) {
      const i = Math.round(s / track.ds);
      const p = track.pointAt(i, 1.2);
      const g = track.ground(p.x, p.z, i);
      const g0 = bare.ground(p.x, p.z, i);
      const d = (g.index + track.project(p.x, p.z, g.index).f) * track.ds;
      expect(g.surface).toBe('ramp');
      expect(g.y - g0.y).toBeCloseTo(at(track, d, g.lat).h, 4);
    }
    const p = track.pointAt(Math.round((LIP + 6) / track.ds), 0);
    expect(track.ground(p.x, p.z, Math.round((LIP + 6) / track.ds)).surface).toBe('asphalt');
  });

  it('the per-sample lookup gives the same answers as a scan of the ramps', () => {
    const roads = [
      track,
      new Track(straightRoute({ ramps: [{ s: 500, kind: 'kicker', len: 24, h: 2 }, { s: 900, kind: 'crest' }, { s: 1300, kind: 'kicker', w: 5, lat: -1.5 }] })),
      // a circuit whose kicker slope crosses the line
      new Track(loopRoute(420, [{ s: 8, kind: 'kicker' }])),
    ];
    const rand = mulberry32(11);
    for (const t of roads) {
      expect(kickersOf(t).kickers.length).toBe(routePlacements(t.def).ramps.filter((r) => r.kind === 'kicker').length);
      let on = 0;
      for (let k = 0; k < 4000; k++) {
        // half the probes near a kicker, the rest anywhere
        const ramps = routePlacements(t.def).ramps;
        const near = ramps[Math.floor(rand() * ramps.length)];
        const s = rand() < 0.5 ? (near.s - 20 + rand() * 30 + t.n * t.ds) % (t.n * t.ds) : rand() * (t.n - 1) * t.ds;
        const a = Math.min(t.n - 1, Math.floor(s / t.ds)), f = s / t.ds - a;
        const lat = (rand() * 2 - 1) * (t.halfW[a] + 1);
        const got = rampAt(t, a, f, lat, hit);
        const want = bruteForce(t, (a + f) * t.ds, lat, a);
        expect(got.h).toBeCloseTo(want.h, 9);
        expect(got.slope).toBeCloseTo(want.slope, 9);
        if (want.h > 0) on++;
      }
      expect(on).toBeGreaterThan(100);
    }
  });

  it('crests add nothing: the road is the ramp', () => {
    const t = new Track(straightRoute({ ramps: [{ s: 1200, kind: 'crest' }], hump: { s: 1200, rise: 3.5, half: 35 } }));
    for (let s = 1150; s < 1250; s += 3) expect(at(t, s).h).toBe(0);
  });
});
