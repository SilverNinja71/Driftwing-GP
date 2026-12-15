import { describe, it, expect } from 'vitest';
import { ROUTES } from '../src/world/routes';
import { Track } from '../src/world/track';
import { DT } from '../src/car/physics';
import { CAR_BY_ID, CARS } from '../src/car/carDefs';
import { AIDriver, PILOT } from '../src/game/ai';
import { Race, type Racer } from '../src/game/race';
import { EVENT_BY_ID } from '../src/game/events';
import { RIVAL_BY_ID, rivalCar, playerCar } from '../src/game/roster';
import { defaultCarSetup } from '../src/core/save';

// A rival finishes; the player, still racing, rewinds past that moment. The rival is unfinished
// again and must race to the line as it did the first time, not brake for a finish it hasn't made.

let seed = 1;
Math.random = () => {
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const def = EVENT_BY_ID['japan-golden-gates'];
const track = new Track(ROUTES[def.route]());
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };

function run(rewind: boolean) {
  seed = 777;
  const race = new Race(def, track);
  race.difficulty = 'hard';
  const car = playerCar(CARS.map((c) => c.id), 'puffin', def.classes).id;
  def.rivals.forEach((id, k) => {
    const r = RIVAL_BY_ID[id];
    race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, CAR_BY_ID[car].cls)], defaultCarSetup(r.colour), r.colour, r.style, k);
  });
  const player = race.addRacer('player', 'You', CAR_BY_ID[car], defaultCarSetup(), '#fff', null, def.rivals.length);
  race.autopilot = new AIDriver(player.car, track, { ...PILOT, drift: 0.6 });
  race.autopilot.pace = 0.85;
  player.car.holoSolid = false;
  player.car.driftEnabled = true;
  let first: Racer | undefined, tFirst = 0, rewound = false, stopWhileRacing = false;
  for (let n = 0; n < 400 / DT; n++) {
    race.step(idle);
    if (!first) { first = race.racers.find((r) => r.ai && r.finished); tFirst = race.time; }
    if (rewind && first && !rewound && race.time > tFirst + 0.5) {
      expect(player.finished).toBe(false);
      rewound = true;
      while (race.time > tFirst - 1.5 && race.rewindStep(1 / 60));
      race.endRewind();
      expect(first.finished).toBe(false);
    }
    if (race.racers.some((r) => !r.finished && r.stop)) stopWhileRacing = true;
    if (first && race.time > tFirst + 8) break;
  }
  return { id: first!.id, ms: first!.finishMs, stopWhileRacing, rewound };
}

describe('rewinding past a rival\'s finish', () => {
  it('the rival races to the line again and finishes when it did', () => {
    const before = run(false), after = run(true);
    expect(after.rewound).toBe(true);
    expect(after.id).toBe(before.id);
    expect(after.ms, `${after.id}'s finishing time (ms)`).toBeCloseTo(before.ms, 3);
    expect(after.stopWhileRacing, 'a racer stopping for a finish it hasn\'t made').toBe(false);
  }, 120_000); // two whole races: slow under a full parallel run
});
