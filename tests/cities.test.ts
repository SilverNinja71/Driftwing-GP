import { describe, it, expect } from 'vitest';
import { CITIES, CITY_BY_ID, ROUTES, ROUTE_ORDER, EVENTS, EVENT_BY_ID, CHAMPIONSHIPS, CITY_RADIO, FIRST_EVENT, cityOf } from '../src/cities';
import { cityArt } from '../src/cities/art';
import { SPEAKERS } from '../src/game/radio';
import { CHAMPIONSHIP_OF } from '../src/game/events';

// The world tour's framework: every city is a self-contained folder (land, routes, events, radio,
// kit, art) merged in tour order. These checks hold for any number of cities.

describe('the city framework', () => {
  it('gives every city a unique id, and every route and event a unique id across cities', () => {
    expect(new Set(CITIES.map((c) => c.id)).size).toBe(CITIES.length);
    const routes = CITIES.flatMap((c) => Object.keys(c.routes));
    expect(new Set(routes).size).toBe(routes.length);
    expect(Object.keys(ROUTES).sort()).toEqual([...routes].sort());
    const events = CITIES.flatMap((c) => c.events.map((e) => e.id));
    expect(new Set(events).size).toBe(events.length);
    // the tour leaves hidden events out (EventDef.hidden); lookups by id still find them
    expect(EVENTS.map((e) => e.id)).toEqual(CITIES.flatMap((c) => c.events.filter((e) => !e.hidden).map((e) => e.id)));
    expect(EVENTS.length).toBe(30);
    expect(Object.keys(EVENT_BY_ID).length).toBe(events.length);
  });

  it('keeps each city\'s routes, events and championships to itself', () => {
    for (const c of CITIES) {
      expect(CITY_BY_ID[c.id]).toBe(c);
      expect(cityOf(c.id)).toBe(c);
      expect([...c.routeOrder].sort(), c.id).toEqual(Object.keys(c.routes).sort());
      for (const r of Object.keys(c.routes)) {
        expect(cityOf(r), r).toBe(c);
        expect(c.routes[r]().city, r).toBe(c.id);
        expect(c.routes[r]().id, r).toBe(r);
      }
      for (const e of c.events) {
        expect(cityOf(e.id), e.id).toBe(c);
        expect(c.routes[e.route], `${e.id} runs on ${e.route}`).toBeDefined();
      }
      const own = new Set(c.events.map((e) => e.id));
      for (const ch of c.championships) for (const e of ch.events) expect(own.has(e), `${ch.id}: ${e}`).toBe(true);
      expect(own.has(c.firstEvent), c.id).toBe(true);
    }
    expect(ROUTE_ORDER).toEqual(CITIES.flatMap((c) => c.routeOrder));
  });

  it('puts every event in exactly one championship', () => {
    const all = CHAMPIONSHIPS.flatMap((c) => c.events);
    expect(new Set(all).size).toBe(all.length);
    for (const e of EVENTS) expect(CHAMPIONSHIP_OF[e.id], e.id).toBeDefined();
  });

  it('starts the tour at the first city\'s first event, open from the start', () => {
    expect(FIRST_EVENT).toBe(CITIES[0].firstEvent);
    expect(EVENT_BY_ID[FIRST_EVENT]).toBeDefined();
    expect(CHAMPIONSHIP_OF[FIRST_EVENT].unlock).toBe(0);
  });

  it('names no city for an unknown id', () => {
    expect(() => cityOf('nowhere')).toThrow();
  });

  it('gives every city art, an ambience bed for each of its routes and a credits line', () => {
    for (const c of CITIES) {
      const art = cityArt(c.id);
      expect(typeof art.sceneryGeometry, c.id).toBe('function');
      expect(typeof art.buildProps, c.id).toBe('function');
      expect(typeof art.extras, c.id).toBe('function');
      for (const r of Object.values(c.routes)) {
        const def = r();
        expect(c.audio.places, def.id).toContain(c.audio.place(def));
        const beds = c.audio.beds(def);
        for (const v of [beds.water, beds.trees]) expect(v >= 0 && v <= 1, def.id).toBe(true);
      }
      expect(c.credits.length, c.id).toBeGreaterThan(0);
      expect(c.name.length * c.place.length * c.tagline.length, c.id).toBeGreaterThan(0);
    }
  });

  it('files every city radio line under an event, route or city, spoken by a known voice', () => {
    const scopes = new Set([...CITIES.map((c) => c.id), ...Object.keys(ROUTES), ...Object.keys(EVENT_BY_ID)]);
    for (const [group, lines] of Object.entries(CITY_RADIO)) {
      const scope = group.slice(group.lastIndexOf('_') + 1);
      expect(scopes.has(scope), group).toBe(true);
      expect(lines.length, group).toBeGreaterThan(0);
      for (const l of lines) {
        expect(SPEAKERS[l.who], `${l.id} (${l.who})`).toBeDefined();
        expect(l.text.trim().length, l.id).toBeGreaterThan(0);
      }
    }
    const ids = Object.values(CITY_RADIO).flat().map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
