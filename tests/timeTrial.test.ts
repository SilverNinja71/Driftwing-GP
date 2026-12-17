import { describe, it, expect } from 'vitest';
import { registerTimeTrials, timeTrials, ttId, ttRoute, isTimeTrial, ttSetup, ttTargets, ttEvent, targetsFrom, profileMs, TT_FACTORS } from '../src/game/timeTrial';
import { TT_TARGETS } from '../src/game/ttTargets';
import { EVENTS, EVENT_BY_ID, CHAMPIONSHIPS } from '../src/game/events';
import { careerEvents } from '../src/game/careerRules';
import { rivalsFor } from '../src/game/roster';
import { STARTER_CAR } from '../src/game/gameplay';
import { CAR_BY_ID } from '../src/car/carDefs';
import { defaultCarSetup } from '../src/core/save';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { Race } from '../src/game/race';
import { addGrid } from '../src/game/demo';

// Time trials: one per route with an event, in the starter car as it comes, solo, with medals
// from targets (generated, or worked out from the road when a route has none).

registerTimeTrials();

describe('time trials', () => {
  it('every route with an event has a solo -tt event outside the career', () => {
    const routes = Object.keys(ROUTES).filter((id) => EVENTS.some((e) => e.route === id));
    expect(routes.length).toBeGreaterThan(0);
    for (const route of routes) {
      const def = EVENT_BY_ID[ttId(route)];
      expect(def, route).toBeDefined();
      expect(def.id.startsWith(route)).toBe(true);
      expect(def.type).toBe('timeattack');
      expect(def.route).toBe(route);
      expect(def.rivals).toEqual([]);
      expect(rivalsFor(def)).toEqual([]);
      expect(def.reward).toBe(0);
      expect(def.laps).toBe(ROUTES[route]().closed ? 2 : 1);
      expect(def.classes).toContain(CAR_BY_ID[STARTER_CAR].cls);
      expect(isTimeTrial(def.id) && ttRoute(def.id) === route).toBe(true);
      // never listed by the career
      expect(EVENTS.includes(def)).toBe(false);
      expect(careerEvents().some((e) => e.id === def.id)).toBe(false);
      expect(CHAMPIONSHIPS.some((c) => c.events.includes(def.id))).toBe(false);
    }
    expect(timeTrials().map((d) => d.route)).toEqual(routes);
    // registering twice changes nothing
    const before = Object.keys(EVENT_BY_ID).length;
    registerTimeTrials();
    expect(Object.keys(EVENT_BY_ID).length).toBe(before);
    expect(isTimeTrial(EVENTS[0].id)).toBe(false);
  });

  it('uses the starter car with its default setup', () => {
    const setup = ttSetup();
    expect(setup).toEqual(defaultCarSetup(CAR_BY_ID[STARTER_CAR].paint));
    expect(setup.upgrades).toEqual({ engine: 0, tyres: 0, suspension: 0, weight: 0 });
    expect(setup.tune).toEqual(defaultCarSetup().tune);
  });

  it('gives medals from its targets', () => {
    const def = timeTrials()[0];
    const tg = def.targets;
    expect(tg).toEqual(ttTargets(def.route));
    for (let k = 1; k < 4; k++) expect(tg[k]).toBeLessThan(tg[k - 1]);
    const race = new Race(def, new Track(ROUTES[def.route]()));
    race.timeTrial = true;
    const p = addGrid(race, [], STARTER_CAR, ttSetup());
    const medalAt = (ms: number) => { p.finishMs = ms; return race.medal(); };
    expect(medalAt(tg[0] + 1)).toBe(0);
    expect(medalAt(tg[0])).toBe(1);
    expect(medalAt(tg[1])).toBe(2);
    expect(medalAt(tg[2])).toBe(3);
    expect(medalAt(tg[3] - 500)).toBe(4);
  });

  it('works targets out from the road when a route has none, once, and not at start-up', () => {
    const route = timeTrials()[0].route;
    const known = TT_TARGETS[route];
    delete TT_TARGETS[route];
    try {
      const ev = ttEvent(route)!; // building the event builds no track
      const track = new Track(ROUTES[route]());
      const want = targetsFrom(profileMs(track, ev.laps));
      expect(ev.targets).toEqual(want);
      expect(ttTargets(route)).toBe(ttTargets(route)); // cached
      want.forEach((ms, k) => {
        expect(ms % 500).toBe(0);
        expect(ms / profileMs(track, ev.laps)).toBeCloseTo(TT_FACTORS[k], 2);
      });
    } finally {
      if (known) TT_TARGETS[route] = known;
    }
  });

  it('has generated targets that are fixed shares of one reference time', () => {
    for (const [route, tg] of Object.entries(TT_TARGETS)) {
      expect(ROUTES[route], route).toBeDefined();
      // rounded to half a second, each target pins the reference time to within 250 ms of its
      // share: one time must fit all four, and it gives back exactly these targets
      const lo = Math.max(...tg.map((ms, k) => (ms - 250) / TT_FACTORS[k]));
      const hi = Math.min(...tg.map((ms, k) => (ms + 250) / TT_FACTORS[k]));
      expect(lo, route).toBeLessThan(hi);
      expect(targetsFrom((lo + hi) / 2), route).toEqual(tg);
    }
  });
});
