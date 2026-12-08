import { Track } from './src/world/track';
import { CARS, CAR_BY_ID } from './src/car/carDefs';
import { Race, type EventDef } from './src/game/race';
import { AIDriver, PILOT } from './src/game/ai';
import { S } from './defs';
const track = new Track(S);
const def: any = { id: 'test', name: 'Test', type: 'sprint', route: S.id, laps: 1, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
const race = new Race(def, track);
race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 5);
const pilot = new AIDriver(race.player.car, track, PILOT); pilot.useGates = false;
race.player.car.holoSolid = false; race.autopilot = pilot;
const noInput: any = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const hist: string[] = [];
while (race.state !== 'finished' && race.time < 200) {
  race.step(noInput);
  const c: any = race.player.car; const i = track.nearestGlobal(c.x, c.z);
  const lat = (c.x - track.x[i]) * track.rx[i] + (c.z - track.z[i]) * track.rz[i];
  hist.push(`${race.time.toFixed(2)} s=${(i * track.ds).toFixed(0)} (${c.x.toFixed(1)},${c.y.toFixed(2)},${c.z.toFixed(1)}) lat ${lat.toFixed(1)} halfW ${track.halfW[i].toFixed(1)} roadY ${track.y[i].toFixed(2)} v ${(c.speed * 3.6).toFixed(0)} air ${c.airborne ?? c.inAir ?? '?'}`);
  if (hist.length > 400) hist.shift();
  if ((race.events as any[]).some((e) => e.type === 'respawn')) { console.log(hist.filter((_, k) => k % 10 === 0 || k > hist.length - 12).join('\n')); break; }
}
