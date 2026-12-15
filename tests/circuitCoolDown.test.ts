import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { DT } from '../src/car/physics';
import { CAR_BY_ID, CARS } from '../src/car/carDefs';
import { AIDriver, PILOT } from '../src/game/ai';
import { Race } from '../src/game/race';
import { EVENT_BY_ID } from '../src/game/events';
import { RIVAL_BY_ID, rivalCar, playerCar } from '../src/game/roster';
import { defaultCarSetup } from '../src/core/save';

// On a circuit the player's car does a gentle cool-down lap after the line, as finished rivals
// do, instead of braking to a stop on the racing line with rivals still lapping behind it.

let seed = 1;
Math.random = () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };

/** the first 60 s after the player's line: the hardest wall hit, the fastest closing speed of a
 *  rival coming into contact, time off the asphalt and respawns */
function afterTheLine(eventId: string, carId: string, s: number) {
  const def = EVENT_BY_ID[eventId];
  const t = new Track(ROUTES[def.route]());
  expect(t.closed).toBe(true);
  seed = s;
  const race = new Race(def, t);
  const car = playerCar(CARS.map((c) => c.id), carId, def.classes).id;
  def.rivals.forEach((id, k) => {
    const r = RIVAL_BY_ID[id];
    race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, CAR_BY_ID[car].cls)], defaultCarSetup(r.colour), r.colour, r.style, k);
  });
  const player = race.addRacer('player', 'You', CAR_BY_ID[car], defaultCarSetup(), '#fff', null, def.rivals.length);
  race.autopilot = new AIDriver(player.car, t, { ...PILOT, drift: 0.6 });
  player.car.holoSolid = false;
  player.car.driftEnabled = true;
  let t0 = -1, impact = 0, closing = 0, offRoad = 0, respawns = 0;
  const touching = new Set<string>();
  for (let n = 0; n < 1500 / DT; n++) {
    race.step(idle);
    if (!player.finished) continue;
    if (t0 < 0) t0 = race.time;
    const c = player.car;
    impact = Math.max(impact, c.events.impact);
    respawns += race.events.filter((e) => e.type === 'respawn').length;
    if (Math.abs(c.lat) > t.halfW[c.index]) offRoad += DT;
    for (const r of race.racers) {
      if (r === player) continue;
      const o = r.car;
      const near = Math.hypot(o.x - c.x, o.z - c.z) < (o.def.length + c.def.length) * 0.5
        && Math.abs(o.lat - c.lat) < (o.def.width + c.def.width) * 0.5 + 0.05;
      if (near && !touching.has(r.id)) closing = Math.max(closing, Math.hypot(o.vx - c.vx, o.vz - c.vz));
      if (near) touching.add(r.id); else touching.delete(r.id);
    }
    if (race.time > t0 + 60) break;
  }
  expect(t0, 'the player finished').toBeGreaterThan(0);
  return { impact, closing, offRoad, respawns };
}

describe('circuits: a cool-down lap after the finish', () => {
  for (const [ev, car, s] of [['japan-mirror-dawn', 'albatross', 1234], ['japan-lanterns', 'petrel', 1236]] as const) {
    it(`${ev}, ${car}: no wall hit, no rival running into the player, on the road, no respawn`, () => {
      const r = afterTheLine(ev, car, s);
      expect(r.impact, 'wall impact (m/s)').toBeLessThanOrEqual(2);
      expect(r.closing, 'a rival closing on contact (m/s)').toBeLessThanOrEqual(6);
      expect(r.offRoad, 'time off the asphalt (s)').toBeLessThanOrEqual(1.5);
      expect(r.respawns).toBe(0);
    }, 180_000); // a whole race and its cool-down: slow under a full parallel run
  }
});
