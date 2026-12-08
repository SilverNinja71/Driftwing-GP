// Reference: the same drift pilot on Gull Point in the read-only repo (Cape Wind Drift's route).
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { Race } from '/home/user/driftwing-gp/src/game/race';
import { EVENT_BY_ID } from '/home/user/driftwing-gp/src/game/events';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';
import { defaultCarSetup } from '/home/user/driftwing-gp/src/core/save';
import { mulberry32 } from '/home/user/driftwing-gp/src/core/rng';
import { DT } from '/home/user/driftwing-gp/src/car/physics';
const ev = EVENT_BY_ID['tarnside-drift'];
console.log('reference event', ev?.id, ev?.route, ev?.targets);
const scores: number[] = [];
for (const seed of [1, 2, 3, 4, 5, 6, 7]) {
  Math.random = mulberry32(seed);
  const track = new Track(ROUTES[ev.route]());
  const race = new Race(ev, track);
  const p = race.addRacer('player', 'You', CAR_BY_ID.shearwater, defaultCarSetup(), '#fff', null, 0);
  const pilot = new AIDriver(p.car, track, { ...PILOT, drift: Number(process.argv[2] ?? 1) }); pilot.useGates = true; race.autopilot = pilot; p.car.holoSolid = false; p.car.driftEnabled = true;
  const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  for (let n = 0; n < 600 / DT; n++) { race.meter = 1; race.step(idle); if (p.finished) break; }
  scores.push(Math.round(race.score));
}
scores.sort((a, b) => a - b);
console.log('tarnside drift-pilot scores', scores.join(', '), 'median', scores[3]);
