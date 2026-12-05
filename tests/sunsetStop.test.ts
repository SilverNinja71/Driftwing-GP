import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { DT } from '../src/car/physics';
import { CAR_BY_ID, CARS } from '../src/car/carDefs';
import { AIDriver, PILOT } from '../src/game/ai';
import { Race } from '../src/game/race';
import { EVENT_BY_ID } from '../src/game/events';
import { playerCar } from '../src/game/roster';
import { defaultCarSetup } from '../src/core/save';

// Race the Sunset ends where the sun sets, which can be anywhere on the route: the car then stops
// on the road ahead, and must slow for the bends on the way instead of running into a wall.

let seed = 1;
Math.random = () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const base = EVENT_BY_ID['race-the-sunset'];
const track = new Track(ROUTES[base.route]());
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };

describe('Race the Sunset: the sun setting mid-route', () => {
  for (const frac of [0.3, 0.35, 0.4, 0.5, 0.6, 0.65, 0.7, 0.75]) {
    it(`at ${frac} of the target time: stops on the asphalt without hitting a wall`, () => {
      seed = 99;
      const def = { ...base, targets: [...base.targets] as typeof base.targets };
      def.targets[0] = Math.round(base.targets[0] * frac);
      const race = new Race(def, track);
      const car = playerCar(CARS.map((c) => c.id), 'albatross', def.classes).id;
      const player = race.addRacer('player', 'You', CAR_BY_ID[car], defaultCarSetup(), '#fff', null, 0);
      race.autopilot = new AIDriver(player.car, track, { ...PILOT, drift: 0.6 });
      player.car.holoSolid = false;
      player.car.driftEnabled = true;
      let t0 = -1, wall = 0, off = 0;
      for (let n = 0; n < 600 / DT; n++) {
        race.step(idle);
        const c = player.car;
        if (race.sunsetHit && t0 < 0) t0 = race.time;
        if (t0 < 0) continue;
        wall = Math.max(wall, c.events.impact);
        if (Math.abs(c.lat) > track.halfW[c.index] + 0.5) off += DT;
        if (race.time > t0 + 30) break;
      }
      expect(t0, 'the sun set').toBeGreaterThan(0);
      expect(player.stop?.atRest, 'at rest').toBe(true);
      expect(wall, 'wall impact (m/s)').toBeLessThanOrEqual(2);
      expect(off, 'time off the asphalt (s)').toBe(0);
    });
  }
});

describe('Race the Sunset: the HUD\'s route share', () => {
  it('follows the car along the road, not the clock, and reads 100% once over the line', () => {
    seed = 7;
    const def = { ...base, targets: [...base.targets] as typeof base.targets };
    def.targets[0] = base.targets[0] * 3; // the sun waits: the car reaches the end
    const race = new Race(def, track);
    const car = playerCar(CARS.map((c) => c.id), 'albatross', def.classes).id;
    const player = race.addRacer('player', 'You', CAR_BY_ID[car], defaultCarSetup(), '#fff', null, 0);
    race.autopilot = new AIDriver(player.car, track, { ...PILOT, drift: 0.6 });
    let worst = 0;
    for (let n = 0; n < 900 / DT && !player.finished; n++) {
      race.step(idle);
      if (race.state === 'racing') worst = Math.max(worst, Math.abs(race.routeShare - Math.min(1, Math.max(0, player.progress / race.totalLength))));
    }
    expect(player.finished, 'reached the end').toBe(true);
    expect(worst, 'route share against the car\'s progress').toBeLessThan(1e-9);
    expect(race.routeShare).toBe(1);
  }, 30_000);
});
