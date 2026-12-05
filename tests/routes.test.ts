import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track, GLIDE } from '../src/world/track';
import { EVENTS } from '../src/game/events';
import { Vehicle, DT } from '../src/car/physics';
import { CAR_BY_ID } from '../src/car/carDefs';
import { AIDriver, PILOT } from '../src/game/ai';

const tracks = Object.fromEntries(Object.keys(ROUTES).map((id) => [id, new Track(ROUTES[id]())]));

describe('wing gates', () => {
  it('every event is on a route with at least one wing gate', () => {
    for (const e of EVENTS) expect(tracks[e.route].gates.length, e.id).toBeGreaterThan(0);
  });

  for (const [id, t] of Object.entries(tracks)) {
    it(`${id}: each glide is a real shortcut, clear of the start line`, () => {
      for (const g of t.gates) {
        const road = t.forward(g.launch, g.land) * t.ds;
        // the road goes the long way round; the glide line is a sensible length
        expect(road, 'road around').toBeGreaterThan(g.span * 1.15);
        expect(g.span).toBeGreaterThan(120);
        expect(g.span).toBeLessThan(230);
        expect(g.apex).toBeLessThanOrEqual(GLIDE.maxApex);
        // the kicker sits on the road before the lip, and the grid never starts inside a shortcut
        expect(t.forward(g.kickFrom, g.launch)).toBeGreaterThan(0);
        expect(t.inShortcut(t.startIndex)).toBe(false);
        for (const c of t.checkpoints) expect(t.inShortcut(c)).toBe(false);
      }
    });

    it(`${id}: a car sliding wide can't leave the road through a landing gap`, () => {
      const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
      for (const g of t.gates) {
        const gap = g.gaps[1];
        const car = new Vehicle(CAR_BY_ID.albatross, t);
        car.placeOnRoad(Math.round((gap.from + gap.to) / 2), 0, 25);
        // aim 50 degrees across the road at the open side (a smaller heading turns right)
        car.heading -= gap.side * 0.87;
        car.vx = Math.sin(car.heading) * 25;
        car.vz = Math.cos(car.heading) * 25;
        let widest = 0;
        for (let k = 0; k < 240; k++) {
          car.step(idle);
          widest = Math.max(widest, car.lat * gap.side - t.wallOffset(car.index));
        }
        expect(widest, 'past the edge (m)').toBeLessThan(1.5);
      }
    });

    it(`${id}: the wings open for a glide and fold away once it lands`, () => {
      t.gates.forEach((g, gi) => {
        const car = new Vehicle(CAR_BY_ID.albatross, t);
        car.placeOnRoad(g.launch, g.side * (g.latIn + g.latOut) * 0.5, 34);
        car.startGlide(gi);
        const ai = new AIDriver(car, t, { ...PILOT, drift: 0 });
        let open = 0, landed = -1, end = 0;
        for (let k = 0; k < 20 / DT && (landed < 0 || k - landed < 1 / DT); k++) {
          const gliding = !!car.glideGate;
          car.step(ai.update(DT, [car], 1));
          if (gliding) open = Math.max(open, car.wingDeploy);
          if (gliding && !car.glideGate) [landed, end] = [k, car.events.glideEnd];
        }
        expect(open, `gate ${gi} opened`).toBe(1);
        // on its wheels, not put back by a rescue (which folds them at once)
        expect(end, `gate ${gi} landed`).not.toBe(3);
        expect(landed, `gate ${gi} landed`).toBeGreaterThan(0);
        expect(car.wingDeploy, `gate ${gi}, a second after landing`).toBe(0);
      });
    });
  }
});
