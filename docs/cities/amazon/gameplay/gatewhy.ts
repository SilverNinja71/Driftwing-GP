// Why don't more rivals glide the Leap? Log each rival's gate assignment, speed and angle on the run-up.
(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { CAR_BY_ID } from '../sim/src/car/carDefs';
import { Race, type EventDef } from '../sim/src/game/race';
import { AIDriver, PILOT } from '../sim/src/game/ai';
import { RIVAL_BY_ID, rivalCar } from '../sim/src/game/roster';
import { defaultCarSetup } from '../sim/src/core/save';
import { mulberry32 } from '../sim/src/core/rng';
import { DT } from '../sim/src/car/physics';
import { sprint } from '../sim/routesAmazon';
const seed = Number(process.argv[2] ?? 7), eff = Number(process.argv[3] ?? 0.935);
Math.random = mulberry32(seed);
const track = new Track(sprint());
const g = track.gates[0];
console.log('gate minSpeed', g.minSpeed?.toFixed(1), 'm/s', (g.minSpeed * 3.6).toFixed(0), 'km/h; launch road', track.sAt(g.launch));
const def = { id: 't', name: 't', type: 'sprint', route: 'amazon-canopy', laps: 1, sweep: { from: 17, to: 20 }, classes: ['D', 'C', 'B', 'A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' } as unknown as EventDef;
const race = new Race(def, track); (race as any).difficulty = 'hard';
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
for (const [k, id] of ['mags', 'nyx', 'dario', 'celeste', 'rook'].entries()) {
  const r = RIVAL_BY_ID[id]; const st = { ...r.style, skill: Math.min(1, r.style.skill + 0.05), consistency: Math.min(1, r.style.consistency + 0.1), line: Math.min(1, r.style.line + 0.05) };
  const rc = race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, 'A')], defaultCarSetup(r.colour), r.colour, st, k);
  const P = eff / lerp(0.8, 0.975, st.skill); Object.defineProperty(rc.ai!, 'pace', { get: () => P, set: () => {} });
}
const pl = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, 5);
const pilot = new AIDriver(pl.car, track, PILOT); pilot.useGates = true; race.autopilot = pilot; pl.car.holoSolid = false;
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const logged = new Set<string>();
for (let n = 0; n < 200 / DT; n++) {
  race.meter = 1; for (const r of race.racers) if (r.ai) (r as any).wing = 1;
  race.step(idle);
  for (const r of race.racers) {
    const ahead = track.forward(r.car.index, g.launch) * track.ds;
    for (const mark of [170, 120, 90, 40, 5]) {
      const key = r.name + mark;
      if (ahead <= mark && ahead > mark - 6 && !logged.has(key)) {
        logged.add(key);
        const travel = Math.atan2(r.car.vx, r.car.vz);
        console.log(`t ${race.time.toFixed(1)} ${r.name.padEnd(8)} ${mark} m before the lip: gate ${(r as any).gate} speed ${(r.car.speed * 3.6).toFixed(0)} km/h, angle err ${Math.abs(Math.atan2(Math.sin(travel - g.bearing), Math.cos(travel - g.bearing))).toFixed(2)}, lat ${r.car.lat?.toFixed(1)}, raised ${track.kickRaise[0].toFixed(2)}, gliding ${!!r.car.glideGate}`);
      }
    }
  }
  if (race.time > 75) break;
}
