import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track, type BarrierZoneDef, type RouteDef, type WingGateDef } from '../src/world/track';
import { GLIDE_HALF_WIDTH } from '../src/world/sceneryLayout';
import {
  DEV, FLY, RAMP, RING, nominalFlight, rampFlightZones, rampSpots, resolveRings, routePlacements, validateRamps, validateRings,
  type RampSite,
} from '../src/world/placements';

// The shared gameplay contract (GAMEPLAY.md section 2). Route-agnostic on purpose: it holds for
// whichever cities are registered, and for the coast while it lasts.

const ids = Object.keys(ROUTES);

/** A straight synthetic road built on a real route's city, with a sharp-topped hump in the middle
 *  (`rise` m up over `half` m, then down again); Track smooths the top. A test fixture only. */
function humpRoute(rise: number, half: number): RouteDef {
  const base = ROUTES[ids[0]]();
  const p0 = base.points[0];
  const points = [];
  for (let s = 0; s <= 2400; s += 20) {
    const d = Math.abs(s - 1200);
    points.push({ x: p0.x, z: p0.z + s, y: 40 + (d < half ? rise * (1 - d / half) : 0) });
  }
  return { ...base, id: 'hump-fixture', closed: false, points, wingGates: [], driftZones: [], barrierZones: undefined, runoff: undefined, ramps: undefined, rings: undefined, crowds: undefined };
}

function topOf(t: Track) {
  let top = 0;
  for (let i = 0; i < t.n; i++) if (t.y[i] > t.y[top]) top = i;
  return t.sAt(top);
}

describe('the gameplay contract: placements', () => {
  it('check-world keeps scenery out of all the room a player can lean into', () => {
    expect(GLIDE_HALF_WIDTH).toBeCloseTo(FLY.wingHalfSpan + FLY.gateLean, 6);
  });

  it('every route\'s ramps and rings follow the rules', () => {
    for (const id of ids) {
      const t = new Track(ROUTES[id]());
      expect([...validateRamps(t), ...validateRings(t)], id).toEqual([]);
    }
  });

  it('test placements are on real routes, at most one per mechanic in all', () => {
    let ramps = 0, rings = 0, crowds = 0;
    for (const [id, p] of Object.entries(DEV)) {
      expect(ROUTES[id], id).toBeDefined();
      ramps += p.ramps?.length ?? 0; rings += p.rings?.length ?? 0; crowds += p.crowds?.length ?? 0;
    }
    expect(Math.max(ramps, rings, crowds)).toBeLessThanOrEqual(1);
  });

  it('a route\'s own placements win over the test ones', () => {
    const def = ROUTES[ids[0]]();
    const own = { s: 1, kind: 'kicker' as const };
    expect(routePlacements({ ...def, ramps: [own] }).ramps).toEqual([own]);
    expect(routePlacements({ ...def, id: 'no-such-route', ramps: undefined, rings: undefined, crowds: undefined })).toEqual({ ramps: [], rings: [], crowds: [] });
    for (const id of Object.keys(DEV)) expect(routePlacements({ ...ROUTES[id](), ramps: undefined }).ramps).toEqual(DEV[id].ramps ?? []);
  });

  it('the rules catch bad ramps', () => {
    const id = ids.find((k) => rampSpots(new Track(ROUTES[k]())).length > 0)!;
    const t = new Track(ROUTES[id]());
    const s = rampSpots(t)[0].from;
    expect(validateRamps(t, [{ s, kind: 'kicker' }])).toEqual([]);
    const start = t.closed ? 60 : t.sAt(t.startIndex) + 60;
    expect(validateRamps(t, [{ s: start, kind: 'kicker' }]).join()).toMatch(/after the start/);
    expect(validateRamps(t, [{ s, kind: 'kicker', h: 4 }]).join()).toMatch(/lip height/);
    expect(validateRamps(t, [{ s, kind: 'kicker' }, { s: s + 60, kind: 'kicker' }]).join()).toMatch(/overlap/);
    expect(validateRamps(t, [1, 2, 3, 4].map((k) => ({ s: s + 400 * k, kind: 'kicker' as const }))).join()).toMatch(/at most 3/);
    const gated = ids.map((k) => new Track(ROUTES[k]())).find((x) => x.gates.length > 0);
    if (gated) expect(validateRamps(gated, [{ s: gated.sAt(gated.gates[0].launch) - 20, kind: 'kicker' }]).join()).toMatch(/wing gate/);
  });

  it('a crest must throw cars at 45 m/s at most: 3.5 m over 35 m passes, 1.5 m does not', () => {
    // the physics agrees: a car leaves this 3.5 m hump at about 37 m/s (sqrt(9.81 / curvature))
    const good = new Track(humpRoute(3.5, 35));
    expect(validateRamps(good, [{ s: topOf(good), kind: 'crest' }])).toEqual([]);
    const low = new Track(humpRoute(1.5, 35));
    expect(validateRamps(low, [{ s: topOf(low), kind: 'crest' }]).join()).toMatch(/crest throws cars only above/);
    expect(validateRamps(low, [{ s: topOf(low) + 300, kind: 'crest' }]).join()).toMatch(/not the top of a hump/);
  });

  it('a road crest that throws cars at their expected speed is listed as a crest', () => {
    // a wingless jump has no flight law, no rings and no landing reward: list it (wing out), or
    // round its top off. Hops left as they are, for their cities to decide (road metres, ±40 m):
    // Bay City's hill crests, and Venice's first bridge, under 150 m after the line (too near the
    // start for a ramp)
    const known: Record<string, number[]> = { 'baycity-fogline': [2732], 'baycity-lantern': [2787], 'venice-laguna': [130] };
    const unlisted: string[] = [];
    for (const id of ids) {
      const t = new Track(ROUTES[id]());
      const spans = routePlacements(t.def).ramps.map((r) => (r.kind === 'crest' ? [r.s - RAMP.crestBefore - 10, r.s + RAMP.crestAfter + 10] : [r.s - 30, r.s + 100]));
      for (const g of t.gates) spans.push([t.sAt(g.kickFrom) - 30, t.sAt(g.land) + 30]);
      const k4 = Math.round(4 / t.ds);
      for (let i = 0; i < t.n; i++) {
        // the road's curvature over its top: a car leaves it above sqrt(9.81 / curvature)
        const k = (t.grade[t.idx(i - k4)] - t.grade[t.idx(i + k4)]) / 8;
        const s = i * t.ds;
        if (k <= 0 || Math.sqrt(9.81 / k) >= Math.min(t.speed[i], 75) - 8) continue;
        if (spans.some(([a, b]) => s >= a && s <= b) || (known[id] ?? []).some((q) => Math.abs(s - q) <= 40)) continue;
        unlisted.push(`${id} s ${Math.round(s)}`);
        i += Math.round(30 / t.ds);
      }
    }
    expect(unlisted).toEqual([]);
  });

  it('flight zones and rings follow their ramps', () => {
    // every route that places any (career race 1 needs a kicker, GAMEPLAY.md 11.5, so some do)
    const placed = ids.filter((k) => { const p = routePlacements(ROUTES[k]()); return p.ramps.length + p.rings.length > 0; });
    expect(placed.length).toBeGreaterThan(0);
    for (const id of placed) {
      const t = new Track(ROUTES[id]());
      const ramps = routePlacements(t.def).ramps;
      const zones = rampFlightZones(t.def);
      ramps.forEach((r, k) => {
        expect(zones[k].from).toBeLessThanOrEqual(r.s - 15);
        expect(zones[k].to).toBeGreaterThanOrEqual(r.s + RAMP.maxFlight + 15);
        expect(zones[k].top).toBe(RAMP.maxHeight);
      });
      const rings = resolveRings(t);
      routePlacements(t.def).rings.forEach((ring, k) => {
        expect(rings[k], `${id} ring ${k}`).not.toBeNull();
        expect(rings[k]!.r).toBe(ring.r ?? RING.r);
        if (ring.ramp !== undefined && ring.t === 0.5) {
          const f = nominalFlight(t, ramps[ring.ramp]);
          expect(rings[k]!.y).toBeGreaterThan((f.start[1] + f.target[1]) / 2 + 3.9); // the apex lifts the middle
        }
      });
    }
  });

  it('the rules catch bad rings', () => {
    const t = new Track(ROUTES[ids[0]]());
    const def = t.def;
    const check = (rings: RouteDef['rings']) => validateRings(new Track({ ...def, rings }));
    expect(check([{ gate: 99, t: 0.5 }]).join()).toMatch(/no such gate/);
    expect(check([{ gate: 0, t: 0.5, s: 300 }]).join()).toMatch(/exactly one form/);
    if (t.gates.length) {
      expect(check([{ gate: 0, t: 0.05 }]).join()).toMatch(/along its flight/);
      expect(check([{ gate: 0, t: 0.5, lat: 12 }]).join()).toMatch(/off its flight/);
      expect(check([{ gate: 0, t: 0.5, up: 6 }]).join()).toMatch(/above or below/);
      expect(check([{ gate: 0, t: 0.5 }])).toEqual([]);
    }
  });
});

// Stage 0's route-level contract fields, which nothing reads yet: a route with every one of them
// set builds exactly the same road (CitySky.lamp and CityDef.title aren't on a route). A work
// item that starts reading one changes it here (W11 sets landLat 0).
describe('the gameplay contract: optional fields', () => {
  it.each(ids)('%s: new optional fields change nothing', (id) => {
    const base = ROUTES[id]();
    const p0 = base.points[0];
    const all: RouteDef = {
      ...base,
      barrierZones: base.barrierZones?.map((z): BarrierZoneDef => ({ ...z, side: 1, open: false, fallCamera: 0.6 })),
      fall: { depth: 3, hold: 1, fade: '#ffffff' },
      lampZones: [
        { from: 100, to: 600, spacing: 32, side: 1 },
        { from: 800, to: 1400, spacing: 40, side: 0, colour: '#ffd9a0', stagger: true },
      ],
      setPieces: [
        { s: 300, kind: 'tunnel', side: -1 },
        { s: 900, kind: 'crane', at: [p0.x + 20, 30, p0.z], look: [p0.x, 2, p0.z] },
      ],
      ttSweep: { from: 12, to: 12.5 },
      wingGates: base.wingGates?.map((g): WingGateDef => ({
        ...g, landLat: -3, flare: 1, judge: 45, rivals: { nearest: 40, gap: 0, stream: true, queue: 15, clearLane: 150 },
      })),
      // the test ramps too, while a route has none of its own
      ramps: routePlacements(base).ramps.map((r): RampSite => ({ ...r, crowd: false })),
    };
    const a = new Track(base), b = new Track(all);
    expect(b.n).toBe(a.n);
    expect(b.walls).toStrictEqual(a.walls);
    expect(JSON.stringify(b.gates)).toBe(JSON.stringify(a.gates));
    expect(b.y).toStrictEqual(a.y);
    expect(b.halfW).toStrictEqual(a.halfW);
    expect(b.speed).toStrictEqual(a.speed);
  });
});
