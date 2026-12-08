import { describe, it, expect } from 'vitest';
import { trackFor } from './careerFixture';
import { careerEvents, careerRaceIndex, demoType } from '../src/game/careerRules';
import { demoRunner, demoSeed } from '../src/game/demo';
import { playerCar, rivalsFor } from '../src/game/roster';
import { CARS } from '../src/car/carDefs';
import { SaveStore, defaultCarSetup, type Storage } from '../src/core/save';
import type { EventDef } from '../src/game/race';

// The perfect run shown after three losses: simulated ahead of time, a few milliseconds a frame,
// alongside the live game.

const SLOW = 120_000;
/** every career event that offers a perfect run */
const offered = careerEvents().filter((e) => demoType(e.type));
/** the car the player brings: the best one for the event (as the career tests race it) */
const carFor = (def: EventDef) => playerCar(CARS.map((c) => c.id), 'albatross', def.classes).id;

function demo(def: EventDef, seed: number, car = 'albatross') {
  const k = careerRaceIndex(def.id);
  return demoRunner(def, trackFor(def.route), rivalsFor(def), car, defaultCarSetup(), seed, {
    careerIndex: k, difficulty: 'normal', meter: k === 0 ? 0.6 : undefined,
  });
}

/** Where everyone ended up. */
function outcome(d: ReturnType<typeof demo>) {
  return d.race.racers.map((r) => [r.id, r.position, r.finishMs, +r.car.x.toFixed(3), +r.car.z.toFixed(3)]);
}

describe('the perfect run', () => {
  it('is offered for every career event but the drifts', () => {
    expect(offered.length).toBeGreaterThan(4);
    expect(offered.every((e) => e.type !== 'drift')).toBe(true);
  });

  for (const def of offered) {
    it(`wins ${def.id} with no respawn`, () => {
      // the seed the game gives this event
      const d = demo(def, demoSeed(def.id), carFor(def));
      while (!d.step(1000));
      expect(d.success, def.id).toBe(true);
      expect(d.respawns, def.id).toBe(0);
      expect(d.progress, def.id).toBe(1);
    }, SLOW);
  }

  it('a try that respawns is not a perfect run: it is raced again', () => {
    // the driver asks for a respawn 5 s in, as its stuck rule would
    const def = offered[0];
    const d = demo(def, demoSeed(def.id), carFor(def));
    let forced = false;
    while (!d.step(50)) {
      if (!forced && d.race.time > 5) { d.race.autopilot!.respawnRequest = true; forced = true; }
    }
    expect(forced).toBe(true);
    // the first try respawned, so the run shown is a later, clean one
    expect(d.respawns).toBe(0);
    expect(d.success).toBe(true);
  }, SLOW);

  it("each event has its own seed, the same every time", () => {
    const ids = careerEvents().map((e) => e.id);
    expect(new Set(ids.map(demoSeed)).size).toBe(ids.length);
    for (const id of ids) {
      expect(demoSeed(id)).toBe(demoSeed(id));
      expect(Number.isInteger(demoSeed(id)) && demoSeed(id) >= 0 && demoSeed(id) < 2 ** 32).toBe(true);
    }
  });

  it('is the same every time for the same seed', () => {
    const a = demo(offered[0], 5), b = demo(offered[0], 5);
    while (!a.step(5000));
    while (!b.step(5000));
    expect(outcome(a)).toEqual(outcome(b));
  }, SLOW);

  it('run a few steps a frame alongside the live game, it ends the same as in one go', () => {
    const def = offered[0], t = trackFor(def.route);
    const whole = demo(def, 9);
    while (!whole.step(1e6));
    // the live game's own kicker heights and random numbers, used between the chunks
    const live = new Float32Array(t.kickRaise.length).map((_, i) => (i % 3) / 2);
    t.kickRaise = live;
    const copy = live.slice();
    const random = Math.random;
    try {
      const chunked = demo(def, 9);
      expect(t.kickRaise).toBe(live);
      let chunks = 0;
      for (;;) {
        for (let n = 0; n < 7; n++) Math.random();
        const done = chunked.step(97);
        chunks++;
        expect(t.kickRaise).toBe(live);
        expect(t.kickRaise).toEqual(copy);
        if (done) break;
      }
      expect(chunks).toBeGreaterThan(50);
      expect(outcome(chunked)).toEqual(outcome(whole));
    } finally {
      Math.random = random;
      t.kickRaise = new Float32Array(t.kickRaise.length);
    }
  }, SLOW);

  it('saves nothing', () => {
    let writes = 0;
    const map = new Map<string, string>();
    const store: Storage = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => { writes++; map.set(k, v); },
      removeItem: (k) => { writes++; map.delete(k); },
    };
    const save = new SaveStore(store);
    save.load();
    save.data.progress.events[offered[0].id] = { medal: 0, bestMs: Infinity, bestScore: 0, position: 4, plays: 3, losses: 3 };
    const before = JSON.stringify(save.data);
    const realStorage = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', { value: store, configurable: true });
    try {
      const d = demo(offered[0], 2);
      while (!d.step(5000));
      expect(d.success).toBe(true);
    } finally {
      if (realStorage) Object.defineProperty(globalThis, 'localStorage', realStorage);
      else delete (globalThis as { localStorage?: unknown }).localStorage;
    }
    expect(writes).toBe(0);
    expect(JSON.stringify(save.data)).toBe(before);
  }, SLOW);
});
