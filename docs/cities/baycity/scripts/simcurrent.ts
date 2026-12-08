// The same headless race as analyze.ts, on the current coast routes (the comparison baseline).
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes.ts';
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { CARS, CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';
for (const id of ['corniche', 'halvard', 'greywater', 'gull']) for (const carId of ['puffin', 'albatross']) {
  const track = new Track(ROUTES[id]());
  const ev: EventDef = { id: 'test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route: id, laps: 1, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
  const race = new Race(ev, track);
  race.addRacer('player', 'You', CAR_BY_ID[carId], undefined, '#d9342b', null, 5);
  const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
  for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], carId === 'puffin' ? CAR_BY_ID.puffin : CARS[k % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
  const pilot = new AIDriver(race.player.car, track, PILOT);
  pilot.useGates = true;
  race.player.car.holoSolid = false;
  race.autopilot = pilot;
  const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  let impacts = 0, big = 0, maxV = 0;
  while (race.state !== 'finished' && race.time < 400) {
    race.meter = 1; race.step(noInput);
    const imp = (race.player.car.events as any).impact;
    if (imp > 3) impacts++;
    if (imp > 8) big++;
    maxV = Math.max(maxV, race.player.car.speed);
  }
  console.log(`${id} ${carId}: ${race.player.finished ? (race.player.finishMs / 1000).toFixed(1) : 'DNF'} s, top ${(maxV * 3.6).toFixed(0)} km/h, impacts >3 m/s ${impacts}, >8 m/s ${big}`);
}
