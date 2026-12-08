import { describe, it, expect } from 'vitest';
import { ROUTES } from '../../src/world/routes';
import { Track } from '../../src/world/track';
import { placeScenery, checkClearance, corridorDistance, SCENERY_CLEARANCE } from '../../src/world/sceneryLayout';
import { cityOf } from '../../src/cities';
import { hash2 } from '../../src/core/rng';
import { routeShard, noteEmpty } from './shards';

/** Reference: distance to the corridor edge by checking every road segment. */
function bruteCorridor(t: Track, x: number, z: number) {
  const segs = t.closed ? t.n : t.n - 1;
  let best = Infinity;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % t.n;
    const dx = t.x[j] - t.x[i], dz = t.z[j] - t.z[i];
    const l2 = dx * dx + dz * dz;
    const u = Math.max(0, Math.min(1, ((x - t.x[i]) * dx + (z - t.z[i]) * dz) / l2));
    const d = Math.hypot(x - (t.x[i] + dx * u), z - (t.z[i] + dz * u));
    best = Math.min(best, d - (t.halfW[i] * (1 - u) + t.halfW[j] * u + t.shoulder));
  }
  return best;
}

/** Points scattered within 40 m of the road, deterministic. */
function pointsNear(t: Track, count: number) {
  const pts: [number, number][] = [];
  for (let k = 0; k < count; k++) {
    const i = Math.floor(hash2(k, 7) * t.n);
    const off = (hash2(k, 11) * 2 - 1) * 40;
    const along = (hash2(k, 13) * 2 - 1) * 20;
    pts.push([t.x[i] + t.rx[i] * off + t.tx[i] * along, t.z[i] + t.rz[i] * off + t.tz[i] * along]);
  }
  return pts;
}

/** File k of n checks its share of the routes. */
export function sceneryChecks(k: number, n: number) {
const tracks = Object.fromEntries(routeShard(k, n).map((id) => [id, new Track(ROUTES[id]())]));
noteEmpty(Object.keys(tracks).length);
describe.each(Object.keys(tracks))('route %s', (id) => {
  const t = tracks[id];

  it('finds the true nearest road sample', () => {
    for (const [x, z] of pointsNear(t, 400)) {
      let bi = -1, bd = Infinity;
      for (let i = 0; i < t.n; i++) {
        const d = (t.x[i] - x) ** 2 + (t.z[i] - z) ** 2;
        if (d < bd) { bd = d; bi = i; }
      }
      const gi = t.nearestGlobal(x, z);
      expect((t.x[gi] - x) ** 2 + (t.z[gi] - z) ** 2).toBeCloseTo(bd, 6);
      expect(bi).toBeGreaterThanOrEqual(0);
    }
  });

  it('measures the corridor like a check of every segment', () => {
    for (const [x, z] of pointsNear(t, 400)) {
      const ref = bruteCorridor(t, x, z);
      const got = corridorDistance(t, x, z);
      if (ref < 25) expect(got).toBeCloseTo(ref, 4);
      else expect(got).toBeLessThanOrEqual(ref + 1e-6); // a lower bound far out
    }
  });

  it('keeps every tree, bush and rock 4 m clear, the same way every time', () => {
    const a = placeScenery(t, 1);
    const b = placeScenery(t, 1);
    expect(a.length).toBeGreaterThan(cityOf(t.def.city).kit.scenery.minItems ?? 1000);
    expect(b).toEqual(a);
    const r = checkClearance(t, a);
    expect(r.violations).toEqual([]);
    expect(r.worst).toBeGreaterThanOrEqual(SCENERY_CLEARANCE);
  }, 30_000); // two whole placements and a clearance check: slow under a full parallel run

  it('reports a tree planted beside the road', () => {
    const i = Math.floor(t.n / 2);
    const kit = cityOf(t.def.city).kit.scenery;
    const kind = kit.kinds[0];
    // past the shoulder by less than the item's own radius, so it reaches over the road whatever its size
    const lat = t.halfW[i] + t.shoulder + Math.min(2, kit.radius[kind] / 2);
    const tree = {
      kind, x: t.x[i] + t.rx[i] * lat, y: t.y[i], z: t.z[i] + t.rz[i] * lat,
      rot: 0, scale: 1, stretch: 1, tint: 0, radius: kit.radius[kind], far: false,
    };
    const r = checkClearance(t, [tree]);
    expect(r.violations.length).toBe(1);
    expect(r.worst).toBeLessThan(0);
  });
});
}
