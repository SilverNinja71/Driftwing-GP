// Scratch (GAMEPLAY.md): headless races on Venice's two routes with today's race/AI code, the contract's
// flight steering and (FLARE) the proposed landing flare. Gates are free (A2): the player's meter and the
// rivals' wings are topped up each step. Rivals run at the race-4+ pace (EFF, with style') like Madrid's.
// Logs finish times, lip speeds at the marks, launches and landings (with grades), refusals, respawns.
import { Track } from './src/world/track';
import { laguna, ponteLungo, DETOUR, HUMPS } from './src/world/vroutes';
import { Race } from './src/game/race';
import { RIVAL_BY_ID, rivalCar } from './src/game/roster';
import { CAR_BY_ID } from './src/car/carDefs';
import { defaultCarSetup } from './src/core/save';
import { AIDriver, PILOT } from './src/game/ai';
import { DT } from './src/car/physics';
import { mulberry32 } from './src/core/rng';

const circuit = process.argv[2] !== 'ponte';
const rivals = (process.env.RIVALS ?? '').split(',').filter(Boolean);
const gates = process.env.GATES !== '0';
const diff = (process.env.DIFF ?? 'normal') as 'easy' | 'normal' | 'hard';
(globalThis as any).__FLIGHT = { steer: 0.30, correct: 0.05, correctMax: 0.4, corridor: process.env.CORR === 'contract' ? 'contract' : 10, flare: Number(process.env.FLARE ?? 1) };
const marks = process.env.MARKS ? process.env.MARKS.split(',').map(Number) : circuit ? [136, 1135, 1261, 1531, 1797, 1990, 2025, 2413] : [500, 1052, 2412, 2900, 2952, 3342, 3444];
Math.random = mulberry32(Number(process.env.SEED ?? 7));
if (process.env.BZ) { DETOUR.bridgeZ = Number(process.env.BZ); HUMPS.legno.at = [-328, Number(process.env.BZ)]; }
if (process.env.DR) DETOUR.r = Number(process.env.DR);
const track = new Track(circuit ? laguna() : ponteLungo());
if (process.env.BZ || process.env.DR) console.log(`detour: bridge z ${DETOUR.bridgeZ}, r ${DETOUR.r}, length ${track.length.toFixed(0)}`);
const laps = Number(process.env.LAPS ?? (circuit ? 2 : 1));
const def: any = { id: 'venice-test', name: 'Test', type: circuit ? 'circuit' : 'sprint', route: circuit ? 'venice-laguna' : 'venice-ponte', laps,
  sweep: { from: 18, to: 18.6, ...(process.env.WET ? { weather: [{ t: 0, wet: Number(process.env.WET), rain: 0, cloud: 0.6, fog: 0.05 }] } : {}) }, classes: ['A', 'B', 'C', 'S'], rivals, targets: [0, 0, 0, 0], reward: 0, blurb: '', pace: 1 };
const race = new Race(def, track);
(race as any).difficulty = diff;
(race as any).rivalMayGlide = () => diff !== 'easy';
rivals.forEach((id, k) => {
  const r = RIVAL_BY_ID[id];
  const st = process.env.EFF ? { ...r.style, skill: Math.min(1, r.style.skill + 0.05), consistency: Math.min(1, r.style.consistency + 0.1), line: Math.min(1, r.style.line + 0.05) } : r.style;
  const racer = race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, CAR_BY_ID['albatross'].cls)], defaultCarSetup(r.colour), r.colour, st, k);
  (racer.car as any).tag = r.id;
  if (process.env.EFF) { const P = Number(process.env.EFF) / (0.8 + (0.975 - 0.8) * st.skill); Object.defineProperty(racer.ai!, 'pace', { get: () => P, set: () => {} }); }
});
const player = race.addRacer('player', 'You', CAR_BY_ID[process.env.CAR ?? 'albatross'], defaultCarSetup(), '#fff', null, rivals.length);
(player.car as any).tag = 'player';
const ap = new AIDriver(player.car, track, { ...PILOT, drift: Number(process.env.DRIFT ?? 0) });
ap.useGates = gates;
race.autopilot = ap;
player.car.holoSolid = false;
player.car.driftEnabled = Number(process.env.DRIFT ?? 0) > 0;
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const seen = new Map<string, Map<string, [number, number]>>();
const log: string[] = [], resp: string[] = [];
const wasGl = new Map<string, number>();
const lapT = new Map<string, number[]>();
(globalThis as any).__LAND = (l: any) => {
  const grade = l.late ? 'RESCUED' : l.onAsphalt && l.align < 0.12 && l.vy > -5 ? 'perfect' : l.onAsphalt && l.align < 0.35 && l.vy > -9 ? 'clean' : 'rough';
  log.push(`   ${l.id} lands t ${race.time.toFixed(1)} after ${l.time.toFixed(1)} s, align ${((l.align * 180) / Math.PI).toFixed(1)} deg, lat ${l.lat.toFixed(1)}: ${grade}`);
};
const asg = new Map<string, string>(), want = new Map<string, string>();
(globalThis as any).__ASSIGN = (id: string, why: string) => { const k = id + '@' + Math.floor(race.time / 20); if (!asg.has(k) || why === 'assigned') asg.set(k, why); };
(globalThis as any).__WANT = (id: string, ahead: number, why: string, v: number, err: number, dl: number) => { const k = id + '@' + Math.floor(race.time / 20); want.set(k, `${why} at ${ahead.toFixed(0)} m (v ${(v * 3.6).toFixed(0)}, err ${err.toFixed(3)}, lane ${dl.toFixed(1)})`); };
for (let n = 0; n < 600 / DT; n++) {
  if (gates) race.meter = 1;
  for (const r of race.racers) if (r.ai) r.wing = 1;
  race.step(idle);
  for (const r of race.racers) {
    const m = seen.get(r.id) ?? new Map(); seen.set(r.id, m);
    const lap = r.lap ?? 0;
    const s = circuit ? (r.progress % track.length) : r.progress + 36;
    for (const mk of marks) { const key = `${lap}:${mk}`; if (!m.has(key) && s >= mk && s < mk + 40) m.set(key, [race.time, r.car.speed]); }
    const lt = lapT.get(r.id) ?? []; lapT.set(r.id, lt);
    if (circuit && (r as any)._lap !== undefined && r.lap !== (r as any)._lap) lt.push(race.time);
    (r as any)._lap = r.lap;
    const gl = !!r.car.glideGate;
    if (gl && !wasGl.has(r.id)) { wasGl.set(r.id, race.time); log.push(`${r.id} launches t ${race.time.toFixed(1)} at ${(r.car.speed * 3.6).toFixed(0)} km/h (P${r.position})`); }
    if (!gl && wasGl.has(r.id)) wasGl.delete(r.id);
    if (r.car.surface === 'water' && r.car.y < 1 && !(r as any)._w) { (r as any)._w = 1; resp.push(`${r.id} in the WATER t ${race.time.toFixed(1)} s ${(r.car.index * track.ds).toFixed(0)}`); }
    if (r.car.surface !== 'water') (r as any)._w = 0;
  }
  for (const e of race.events as any[]) {
    if (e.type === 'gate') log.push(`gate ${e.open ? 'open' : 'refused: ' + e.reason} t ${race.time.toFixed(1)} player ${(player.car.speed * 3.6).toFixed(0)} km/h`);
    if (e.type === 'respawn') resp.push(`player respawn t ${race.time.toFixed(1)} s ${(player.car.index * track.ds).toFixed(0)}`);
  }
  if (process.env.TRACE2) { const c = player.car; const s0 = c.index * track.ds; if (s0 > 2390 && s0 < 2560 && n % 6 === 0) resp.push(`  s ${s0.toFixed(0)} v ${(c.speed * 3.6).toFixed(0)} y ${c.y.toFixed(1)} road ${track.y[c.index].toFixed(1)} lat ${c.lat.toFixed(1)} air ${c.airborne ? c.airTime.toFixed(2) : '-'} impact ${c.events.impact.toFixed(1)} hw ${track.halfW[c.index].toFixed(1)} curv ${track.curv[c.index].toFixed(4)}`); }
  if (process.env.TRACE) for (const r of race.racers) if (r.id === process.env.TRACE) {
    const g = track.gates[0]; const ahead = track.forward(r.car.index, g.launch) * track.ds;
    if (ahead > 0 && ahead < 200 && n % 30 === 0) { const tr = Math.atan2(r.car.vx, r.car.vz); let e = tr - g.bearing; while (e > Math.PI) e -= 2 * Math.PI; while (e < -Math.PI) e += 2 * Math.PI;
      resp.push(`  ${r.id} t ${race.time.toFixed(1)} ahead ${ahead.toFixed(0)} gate ${r.gate} v ${(r.car.speed * 3.6).toFixed(0)} lat ${r.car.lat.toFixed(1)} err ${e.toFixed(3)} kick ${track.kickRaise[0].toFixed(2)} playerAhead ${(track.forward(player.car.index, g.launch) * track.ds).toFixed(0)}`); }
  }
  if (race.racers.every((r) => r.finished)) break;
}
for (const r of [...race.racers].sort((a, b) => (a.position ?? 9) - (b.position ?? 9))) {
  const m = seen.get(r.id)!;
  const lt = lapT.get(r.id) ?? [];
  console.log(`${r.id.padEnd(8)} ${r.finished ? (r.finishMs / 1000).toFixed(2) + ' s' : 'DNF'} P${r.position}${lt.length ? ' laps ' + lt.map((x, i) => (x - (i ? lt[i - 1] : 0)).toFixed(1)).join('/') : ''}  ` + [...m.entries()].filter(([k]) => k.startsWith('0:') || k.startsWith('1:')).map(([k, v]) => `${k}=${process.env.MARKS ? v[0].toFixed(1) + 's/' : ''}${(v[1] * 3.6).toFixed(0)}`).join(' '));
}
console.log(log.join('\n'));
console.log(resp.join('\n') || 'no respawns or water');
if (process.env.WHY) { console.log('assign:', [...asg.entries()].map(([k, v]) => k + ' ' + v).join(', ')); console.log('want (last call per 20 s):', [...want.entries()].map(([k, v]) => k + ' ' + v).join('\n  ')); }
