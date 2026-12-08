// Scratch (GAMEPLAY.md): headless races on Madrid's routes with today's code (no ramps or boost yet),
// to measure lip speeds at the proposed ramps, the stadium gate's saving and who glides it.
// Gates are made free (the new contract): the player's meter and rivals' wings are topped up each step.
import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';
import { Race } from '../sim/src/game/race';
import { RIVAL_BY_ID, rivalCar } from '../sim/src/game/roster';
import { CAR_BY_ID } from '../sim/src/car/carDefs';
import { defaultCarSetup } from '../sim/src/core/save';
import { AIDriver, PILOT } from '../sim/src/game/ai';
import { DT } from '../sim/src/car/physics';
import { mulberry32 } from '../sim/src/core/rng';

const circuit = process.argv[2] === 'anillo';
const rivals = (process.env.RIVALS ?? '').split(',').filter(Boolean);
const gates = process.env.GATES !== '0';
const freeRivals = process.env.FREE !== '0';
const diff = (process.env.DIFF ?? 'normal') as 'easy' | 'normal' | 'hard';
const pace = Number(process.env.PACE ?? 1);
const marks = circuit ? [300, 1040, 1546, 1902, 2000, 2494] : [186, 690, 708, 1046, 1146, 1422, 1850, 1965, 2690, 2830, 3420, 3690, 3942];
Math.random = mulberry32(Number(process.env.SEED ?? 7));
const track = new Track(circuit ? R.anilloCaldera() : R.paseoDorado());
const def: any = { id: 'madrid-test', name: 'Test', type: circuit ? 'circuit' : 'sprint', route: circuit ? 'madrid-anillo' : 'madrid-paseo', laps: Number(process.env.LAPS ?? 1),
  sweep: { from: 17.9, to: 18.7, sunYaw: -0.6, ...(process.env.STORM ? { weather: [{ t: 0, wet: 0, rain: 0, cloud: 0.55, fog: 0.02 }, { t: 0.14, wet: 0.15, rain: 0.5, cloud: 0.85, fog: 0.08 }, { t: 0.3, wet: 0.55, rain: 1, cloud: 0.95, fog: 0.18 }, { t: 0.62, wet: 0.7, rain: 0.6, cloud: 0.9, fog: 0.12 }, { t: 0.78, wet: 0.6, rain: 0.1, cloud: 0.6, fog: 0.06 }, { t: 1, wet: 0.45, rain: 0, cloud: 0.4, fog: 0.03 }] } : process.env.WET ? { weather: [{ t: 0, wet: Number(process.env.WET), rain: 0, cloud: 0.2, fog: 0.05 }] } : {}) }, classes: ['A', 'B', 'C', 'S'], rivals, targets: [0, 0, 0, 0], reward: 0, blurb: '', pace };
const race = new Race(def, track);
(race as any).difficulty = diff;
if (freeRivals) (race as any).rivalMayGlide = () => diff !== 'easy';
rivals.forEach((id, k) => {
  const r = RIVAL_BY_ID[id];
  const st = process.env.EFF ? { ...r.style, skill: Math.min(1, r.style.skill + 0.05), consistency: Math.min(1, r.style.consistency + 0.1), line: Math.min(1, r.style.line + 0.05) } : r.style;
  const racer = race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, CAR_BY_ID['albatross'].cls)], defaultCarSetup(r.colour), r.colour, st, k);
  if (process.env.EFF) { const P = Number(process.env.EFF) / (0.8 + (0.975 - 0.8) * st.skill); Object.defineProperty(racer.ai!, 'pace', { get: () => P, set: () => {} }); }
});
const player = race.addRacer('player', 'You', CAR_BY_ID[process.env.CAR ?? 'albatross'], defaultCarSetup(), '#fff', null, rivals.length);
const ap = new AIDriver(player.car, track, { ...PILOT, drift: Number(process.env.DRIFT ?? 0) });
ap.useGates = gates;
race.autopilot = ap;
player.car.holoSolid = false;
player.car.driftEnabled = Number(process.env.DRIFT ?? 0) > 0;
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const seen = new Map<string, Map<number, [number, number]>>();
const glides: string[] = [], resp: string[] = [];
const wasGl = new Map<string, number>();
const total = circuit ? track.length * def.laps : (track.finishIndex - track.startIndex) * track.ds;
for (let n = 0; n < 900 / DT; n++) {
  if (gates) race.meter = 1;
  for (const r of race.racers) if (r.ai && freeRivals) r.wing = 1;
  race.step(idle);
  for (const r of race.racers) {
    const m = seen.get(r.id) ?? new Map(); seen.set(r.id, m);
    const s0 = circuit ? 0 : 36;
    for (const s of marks) {
      const lapS = circuit ? r.progress % track.length : r.progress;
      if (!m.has(s) && (circuit ? (r.lap === 0 || r.lap === undefined || true) && lapS + s0 >= s && lapS + s0 < s + 30 : r.progress + s0 >= s)) m.set(s, [race.time, r.car.speed]);
    }
    const g = !!r.car.glideGate;
    if (g && !wasGl.has(r.id)) { wasGl.set(r.id, race.time); glides.push(`${r.id} launches t ${race.time.toFixed(1)} at ${(r.car.speed * 3.6).toFixed(0)} km/h`); }
    if (!g && wasGl.has(r.id)) { glides.push(`${r.id} lands after ${(race.time - wasGl.get(r.id)!).toFixed(1)} s at ${(r.car.speed * 3.6).toFixed(0)} km/h, s ${(r.car.index * track.ds).toFixed(0)}`); wasGl.delete(r.id); }
  }
  for (const e of race.events as any[]) if (e.type === 'gate') resp.push(`gate ${e.open ? 'open' : 'refused: ' + e.reason} t ${race.time.toFixed(1)} player ${(player.car.speed * 3.6).toFixed(0)} km/h lat ${player.car.lat.toFixed(1)} s ${(player.car.index * track.ds).toFixed(0)}`);
  if (process.env.TRACE && player.car.index * track.ds > 560 && player.car.index * track.ds < 712 && Math.round(race.time / DT) % 15 === 0) resp.push(`  trace s ${(player.car.index * track.ds).toFixed(0)} v ${(player.car.speed * 3.6).toFixed(0)} lat ${player.car.lat.toFixed(1)} committed ${(ap as any).committed} ahead: ${race.racers.filter((r) => r.ai && r.car.index > player.car.index && r.car.index - player.car.index < 25).map((r) => r.id + '@' + r.car.lat.toFixed(1) + '/' + ((r.car.index - player.car.index) * track.ds).toFixed(0) + 'm').join(' ')}`);
  if (race.events.some((e: any) => e.type === 'respawn')) resp.push(`player respawn t ${race.time.toFixed(1)} s ${(player.car.index * track.ds).toFixed(0)}`);
  for (const r of race.racers) if (r.ai && r.car.events?.respawn) resp.push(`${r.id} respawn t ${race.time.toFixed(1)}`);
  for (const r of race.racers) {
    const li = (r as any)._li ?? r.car.index; (r as any)._li = r.car.index;
    if (r.car.surface === 'water' && !(r as any)._w) { (r as any)._w = 1; resp.push(`${r.id} in the WATER t ${race.time.toFixed(1)} s ${(r.car.index * track.ds).toFixed(0)}`); }
    if (r.car.surface !== 'water') (r as any)._w = 0;
    if (li - r.car.index > 3 && li - r.car.index < track.n / 2) resp.push(`${r.id} jumped back ${((li - r.car.index) * track.ds).toFixed(0)} m at s ${(li * track.ds).toFixed(0)} t ${race.time.toFixed(1)}`);
  }
  if (race.racers.every((r) => r.finished)) break;
}
for (const r of race.racers) {
  const m = seen.get(r.id)!;
  console.log(`${r.id.padEnd(8)} ${r.finished ? (r.finishMs / 1000).toFixed(2) + ' s' : 'DNF'} P${r.position}  ` + marks.map((s) => m.has(s) ? `${s}:${m.get(s)![0].toFixed(1)}s/${(m.get(s)![1] * 3.6).toFixed(0)}` : `${s}:-`).join(' '));
}
console.log(glides.join('\n'));
console.log(resp.join('\n') || 'no respawns seen');
