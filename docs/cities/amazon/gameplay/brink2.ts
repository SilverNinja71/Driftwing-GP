// Trace the rivals' fall at Brink Bridge: seed 13, eff 0.935, planned gates (Rook and Dario fell).
(globalThis as any).__CITY = 'amazon'; (globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { CAR_BY_ID } from '../sim/src/car/carDefs';
import { Race, type EventDef } from '../sim/src/game/race';
import { AIDriver, PILOT, type AIStyle } from '../sim/src/game/ai';
import { RIVAL_BY_ID, rivalCar } from '../sim/src/game/roster';
import { defaultCarSetup } from '../sim/src/core/save';
import { mulberry32 } from '../sim/src/core/rng';
import { DT } from '../sim/src/car/physics';
import { sprint } from '../sim/routesAmazon';
import { W } from './race';
const seed = Number(process.argv[2] ?? 13), eff = 0.935, who = process.argv[3] ?? 'Rook';
Math.random = mulberry32(seed);
const track = new Track(sprint()); (track as any).computeWalls();
const rivals = ['mags', 'nyx', 'dario', 'celeste', 'rook'];
const def = { id: 'x', name: 'x', type: 'sprint', route: track.def.id, laps: 1, sweep: { from: 17, to: 20, weather: W.HUMID_HAZE }, classes: ['D', 'C', 'B', 'A'], rivals, targets: [0, 0, 0, 0], reward: 0, blurb: '' } as unknown as EventDef;
const race = new Race(def, track); (race as any).difficulty = 'hard';
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
rivals.forEach((id, k) => {
  const r = RIVAL_BY_ID[id]; const st: AIStyle = { ...r.style, skill: Math.min(1, r.style.skill + 0.05), consistency: Math.min(1, r.style.consistency + 0.1), line: Math.min(1, r.style.line + 0.05) };
  const racer = race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, CAR_BY_ID.albatross.cls)], defaultCarSetup(r.colour), r.colour, st, k);
  const P = eff / lerp(0.8, 0.975, st.skill); Object.defineProperty(racer.ai!, 'pace', { get: () => P, set: () => {} });
  if (r.short === who) console.log(who, 'style', JSON.stringify(st), 'car', racer.car.def.id);
});
const player = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, rivals.length);
const pilot = new AIDriver(player.car, track, PILOT); pilot.useGates = true; race.autopilot = pilot; player.car.holoSolid = false;
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
let n = 0;
for (let k = 0; k < 400 / DT; k++) {
  race.meter = 1; for (const r of race.racers) if (r.ai) (r as any).wing = 1;
  race.step(idle);
  const r = race.racers.find((x) => x.name === who)!;
  const s = track.sAt(r.car.index);
  if (s > 2040 && s < 2140 && k % 3 === 0 && n++ < 400) {
    const c = r.car as any; const hd = Math.atan2(track.tx[r.car.index], track.tz[r.car.index]); let he = c.heading - hd; while (he > Math.PI) he -= 2 * Math.PI; while (he < -Math.PI) he += 2 * Math.PI;
    console.log(`t ${race.time.toFixed(2)} s ${s.toFixed(1)} lat ${c.lat.toFixed(2)} y ${c.y.toFixed(2)} road ${track.y[r.car.index].toFixed(1)} v ${(c.speed * 3.6).toFixed(0)} air ${c.airborne ? 1 : 0} surf ${c.surface} drift ${c.drifting ? 1 : 0} steer ${(r.ai as any).input.steer.toFixed(2)} thr ${(r.ai as any).input.throttle.toFixed(2)} brk ${(r.ai as any).input.brake.toFixed(2)} hb ${(r.ai as any).input.handbrake ? 1 : 0} lane ${((r.ai as any).laneOffset).toFixed(2)} hErr ${(he * 57.3).toFixed(1)} yawR ${c.yawRate.toFixed(2)} wheels ${c.wheels.map((w: any) => w.contact ? w.surface[0] : '-').join('')}`);
  }
  if (r.finished) break;
}
