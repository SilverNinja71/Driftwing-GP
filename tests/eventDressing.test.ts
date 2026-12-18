import { describe, it, expect } from 'vitest';
import { EVENTS, CHAMPIONSHIPS, EVENT_BY_ID } from '../src/game/events';
import { ROUTES } from '../src/cities';
import { Track } from '../src/world/track';
import { EVENT_DRESS, dressSpots } from '../src/world/eventDressing';

describe('each race dresses its own road', () => {
  it('gives every race of the tour a dress, and the races of a cup that share a road different ones', () => {
    for (const e of EVENTS) expect(EVENT_DRESS[e.id], e.id).toBeDefined();
    for (const c of CHAMPIONSHIPS) {
      const byRoute = new Map<string, string[]>();
      for (const id of c.events) byRoute.set(EVENT_BY_ID[id].route, [...(byRoute.get(EVENT_BY_ID[id].route) ?? []), id]);
      for (const ids of byRoute.values()) {
        const styles = ids.map((id) => EVENT_DRESS[id].style);
        expect(new Set(styles).size, ids.join(' / ')).toBe(styles.length);
      }
    }
  });

  it('keeps clear of the start, the finish and the glide gates, and still dresses most of the road', () => {
    const t = new Track(ROUTES['japan-lake']());
    const spots = dressSpots(t, 20);
    expect(spots.length).toBeGreaterThan(40);
    const far = (i: number, j: number) => Math.abs(t.delta(j, i)) * t.ds >= 60;
    for (const i of spots) {
      expect(far(i, t.startIndex)).toBe(true);
      expect(far(i, t.finishIndex)).toBe(true);
      for (const g of t.gates) {
        const a = t.idx(g.kickFrom - Math.round(25 / t.ds)), d = t.forward(a, i);
        expect(d >= 0 && d <= t.forward(a, t.idx(g.land + Math.round(25 / t.ds)))).toBe(false);
      }
    }
  });
});
