// Airborne segments (not glides) on both routes: where the humps throw the autopilot, how far, how fast.
import { Track } from './src/world/track';
import { CARS, CAR_BY_ID } from './src/car/carDefs';
import { Race } from './src/game/race';
import { AIDriver, PILOT } from './src/game/ai';
import { L, S } from './defs';
const which = process.argv[2] ?? 'laguna'; const gates = (process.argv[3] ?? '0') === '1'; const car = process.argv[4] ?? 'albatross';
const d = which === 'laguna' ? L : S; const track = new Track(d);
const def: any = { id: 'test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route: d.id, laps: 1, sweep: { from: 17, to: 20 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
const race = new Race(def, track);
race.addRacer('player', 'You', (CAR_BY_ID as any)[car], undefined, '#d9342b', null, 5);
const pilot = new AIDriver(race.player.car, track, PILOT); pilot.useGates = gates;
race.player.car.holoSolid = false; race.autopilot = pilot;
const noInput: any = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
let air = false, a0 = 0, v0 = 0, maxLat = 0, maxUp = 0; const segs: string[] = [];
while (race.state !== 'finished' && race.time < 200) {
  if (gates) race.meter = 1;
  race.step(noInput);
  const c: any = race.player.car; const i = track.nearestGlobal(c.x, c.z);
  const lat = (c.x - track.x[i]) * track.rx[i] + (c.z - track.z[i]) * track.rz[i];
  if (c.airborne && !c.gliding && !air) { air = true; a0 = i * track.ds; v0 = c.speed; maxLat = 0; maxUp = 0; }
  if (air) { maxLat = Math.max(maxLat, Math.abs(lat)); maxUp = Math.max(maxUp, c.y - track.y[i]); }
  if (air && !c.airborne) { air = false; const len = i * track.ds - a0; if (len > 8) segs.push(`s ${a0.toFixed(0)}→${(i * track.ds).toFixed(0)} (${len.toFixed(0)} m) at ${(v0 * 3.6).toFixed(0)} km/h, up ${maxUp.toFixed(1)} m, max |lat| ${maxLat.toFixed(1)} (halfW ${track.halfW[i].toFixed(1)})`); }
  for (const e of race.events as any[]) if (e.type === 'respawn') segs.push(`RESPAWN at ${race.time.toFixed(1)} s, s ${(i * track.ds).toFixed(0)}`);
}
console.log(`${which} ${car} gates=${gates} ${race.time.toFixed(1)} s:\n  ` + segs.join('\n  '));
