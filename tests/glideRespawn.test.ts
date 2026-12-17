import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { CAR_BY_ID, CARS } from '../src/car/carDefs';
import { Race } from '../src/game/race';
import { EVENTS } from '../src/game/events';
import { playerCar } from '../src/game/roster';
import { defaultCarSetup } from '../src/core/save';

// A respawn never lands inside a wing gate's shortcut. A car that crashes early in a glide (in the
// first half of the shortcut) steps back to the road before the lip; one that crashes past its
// middle, or just after coming down, comes back on the first road sample after the landing, so it
// doesn't lose the whole detour the glide skipped. Every route with a gate, every gate.

const gated = Object.keys(ROUTES)
  .map((id) => ({ id, event: EVENTS.find((e) => e.route === id) }))
  .filter((x) => x.event && (ROUTES[x.id]().wingGates?.length ?? 0) > 0);

describe('respawning in a wing gate\'s shortcut', () => {
  it('some route has a wing gate', () => {
    expect(gated.length).toBeGreaterThan(0);
  });

  for (const { id, event } of gated) {
    it(`${id}: the first half steps back before the lip, the second half comes back after the landing`, () => {
      const t = new Track(ROUTES[id]());
      for (const g of t.gates) {
        const race = new Race(event!, t);
        const car = CAR_BY_ID[playerCar(CARS.map((c) => c.id), 'albatross', event!.classes).id];
        const r = race.addRacer('player', 'You', car, defaultCarSetup(), '#fff', null, 0);
        const span = t.forward(g.launch, g.land);
        // (a respawn starts 3 samples back from the racer's progress)
        const at = (i: number, sinceFlight = Infinity) => {
          r.car.sinceFlight = sinceFlight;
          r.lastIndex = t.idx(i + 3);
          race.respawn(r);
          return r.lastIndex;
        };
        // just past the lip, and a little short of the middle: back on the road before the gate
        for (const i of [g.launch + 5, g.launch + Math.floor(span / 2) - 2]) {
          const back = at(i);
          expect(t.inShortcut(back), `${id} from ${i}`).toBe(false);
          expect(t.delta(back, g.launch), `${id} from ${i}: before the lip`).toBeGreaterThan(0);
        }
        // past the middle, at the landing and just after it: the first road sample after the shortcut
        for (const i of [g.launch + Math.ceil(span / 2) + 2, g.land, g.land + 6]) {
          expect(at(i), `${id} from ${i}`).toBe(t.idx(g.land + 7));
          expect(t.inShortcut(r.lastIndex)).toBe(false);
        }
        // down from the glide a moment ago, though still short of the middle: after the landing too
        expect(at(g.launch + 5, 0.5), `${id}: just landed`).toBe(t.idx(g.land + 7));
        // before the lip, a car just down from some other flight still steps back
        expect(t.delta(at(g.launch - 3, 0.5), g.launch), `${id}: landed before the lip`).toBeGreaterThan(0);
        // well clear of the shortcut, a respawn is the usual few samples back
        expect(at(g.land + 37)).toBe(t.idx(g.land + 37));
      }
    });
  }
});
