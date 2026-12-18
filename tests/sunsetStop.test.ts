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

// A sunset event ends where the sun sets, which can be anywhere on the route. On a sprint the car
// then stops on the road ahead, and must slow for the bends on the way instead of running into a
// wall; on a circuit (Diamond Takane) it is driven round a gentle lap, as after any finish.

let seed = 1;
Math.random = () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const base = EVENT_BY_ID['japan-diamond'];
const track = new Track(ROUTES[base.route]());
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
/** No sunset event runs on a sprint yet: Diamond Takane's sky over Thousand Gates, the sun setting
 *  at a bronze pace's finish (1.25 times the pilot's time there: 66.5 s since the Koi Garden's loop
 *  got its fillets on 16 Dec 2026, 69.7 s before). */
const sprintDef = { ...base, id: 'test-sunset-sprint', route: 'japan-gates', laps: 1, targets: [83000, 74500, 69000, 64000] as typeof base.targets };
const sprint = new Track(ROUTES[sprintDef.route]());

/** The pilot through a sunset event with the sun set at `frac` of the target time: until 30 s
 *  after it set, the hardest wall hit and the time spent off the asphalt. */
function sunsetAt(def: typeof base, t: Track, frac: number, drift = 0.6) {
  seed = 99;
  const d = { ...def, targets: [...def.targets] as typeof def.targets };
  d.targets[0] = Math.round(def.targets[0] * frac);
  const race = new Race(d, t);
  const car = playerCar(CARS.map((c) => c.id), 'albatross', d.classes).id;
  const player = race.addRacer('player', 'You', CAR_BY_ID[car], defaultCarSetup(), '#fff', null, 0);
  race.autopilot = new AIDriver(player.car, t, { ...PILOT, drift });
  player.car.holoSolid = false;
  player.car.driftEnabled = true;
  let t0 = -1, wall = 0, off = 0;
  for (let n = 0; n < 600 / DT; n++) {
    race.step(idle);
    const c = player.car;
    if (race.sunsetHit && t0 < 0) t0 = race.time;
    if (t0 < 0) continue;
    wall = Math.max(wall, c.events.impact);
    if (Math.abs(c.lat) > t.halfW[c.index] + 0.5) off += DT;
    if (race.time > t0 + 30) break;
  }
  return { race, player, t0, wall, off };
}

describe('a sunset event on a sprint: the sun setting mid-route', () => {
  for (const frac of [0.3, 0.35, 0.4, 0.5, 0.6, 0.65, 0.7, 0.75]) {
    it(`at ${frac} of the target time: stops on the asphalt without hitting a wall`, () => {
      const r = sunsetAt(sprintDef, sprint, frac);
      expect(r.t0, 'the sun set').toBeGreaterThan(0);
      expect(r.player.stop?.atRest, 'at rest').toBe(true);
      expect(r.wall, 'wall impact (m/s)').toBeLessThanOrEqual(2);
      expect(r.off, 'time off the asphalt (s)').toBe(0);
    });
  }
});

describe('Diamond Takane: the sun setting mid-lap', () => {
  for (const frac of [0.4, 0.7]) {
    it(`at ${frac} of the target time: a gentle lap on the asphalt, clear of the walls`, () => {
      // the pilot drifts, as in the sprint: the last bend's 55 m arc holds it on the asphalt
      const r = sunsetAt(base, track, frac);
      expect(r.t0, 'the sun set').toBeGreaterThan(0);
      expect(r.race.coolDown, 'driven round a cool-down lap').not.toBeNull();
      expect(r.player.stop, 'no stop on the racing line').toBeUndefined();
      expect(r.wall, 'wall impact (m/s)').toBeLessThanOrEqual(2);
      expect(r.off, 'time off the asphalt (s)').toBe(0);
      expect(r.player.car.speed, 'still rolling').toBeGreaterThan(5);
    });
  }
});

describe('Diamond Takane: the HUD\'s route share', () => {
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
  }, 60_000);
});
