// Critic: with downhillCut 2 the Gannet pilot hits a wall at Lantern s 3,011 about once a lap (0 without the cut).
// Is it the cut, traffic, or the promenade's geometry? Gannet pilot alone and with Lamplighter's rivals, with and
// without the cut; the geometry and planned speeds near s 2,900-3,060. No repo change.
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';
import { RIVAL_BY_ID, rivalCar } from '/home/user/driftwing-gp/src/game/roster.ts';
import { engineFields, lantern } from '../critic/bay.ts';

let seed = 1;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function slow(track: Track, cut: number) {
  const n = track.n, mark = new Uint8Array(n), pre = Math.round(40 / track.ds);
  for (let i = 0; i < n; i++) if (Math.abs(track.curv[i]) > 1 / 40 && track.grade[i] < -0.04) for (let k = -pre; k <= 0; k++) mark[track.idx(i + k)] = 1;
  for (let i = 0; i < n; i++) if (mark[i]) track.speed[i] = Math.max(6, track.speed[i] - cut);
}
function run(cut: number, carId: string, rivals: string[], s: number) {
  seed = s;
  const def = lantern({ gradeBrake: false }, true);
  const track = new Track(def);
  if (cut) slow(track, cut);
  const ev: EventDef = { id: 'critic', name: 'critic', type: 'circuit', route: def.id, laps: 2,
    sweep: { from: 19.1, to: 19.8 } as any, classes: ['A', 'B', 'C', 'D'], rivals, targets: [0, 0, 0, 0], reward: 0, blurb: '', pace: 1 };
  const race = new Race(ev, track);
  const cls = CAR_BY_ID[carId].cls;
  race.addRacer('player', 'You', CAR_BY_ID[carId], undefined, '#d9342b', null, rivals.length);
  rivals.forEach((id, k) => { const r = RIVAL_BY_ID[id]; race.addRacer(id, r.short, CAR_BY_ID[rivalCar(r, ev.classes, cls)], undefined, r.colour, r.style, k); });
  const pilot = new AIDriver(race.player.car, track, PILOT);
  pilot.useGates = true;
  (race.player.car as any).holoSolid = false;
  race.autopilot = pilot;
  const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  const out: string[] = [];
  let lastHit = -9, lastContact = -9, nextS = 2540;
  let endAt = 900;
  while (race.time < endAt && (race.state !== 'finished' || race.racers.some((r) => !r.finished))) {
    if (race.state === 'finished' && endAt > race.time + 150) endAt = race.time + 150;
    race.meter = 1;
    const before = race.events.length;
    race.step(noInput as any);
    for (let k = before; k < race.events.length; k++) { const e: any = race.events[k]; if (e && e.type === 'impact' && e.racer !== 'wall') lastContact = race.time; }
    if (race.state !== 'racing' || race.player.finished) continue;
    const c: any = race.player.car;
    if (process.env.TRACE) {
      const ss = track.sAt(c.index);
      if (ss >= nextS && ss < 3030 && race.time < 95) { console.log(`   t ${race.time.toFixed(1)} s ${ss.toFixed(0)}: ${Math.hypot(c.vx, c.vz).toFixed(1)}/${track.speed[c.index].toFixed(1)} lat ${c.lat.toFixed(1)}`); nextS += 20; }
      if (ss < 2500) nextS = 2540;
    }
    if (c.events.impact > 8 && race.time - lastHit > 0.6) {
      lastHit = race.time;
      const i = c.index, lat = (c.x - track.x[i]) * track.rx[i] + (c.z - track.z[i]) * track.rz[i];
      out.push(`s ${track.sAt(i).toFixed(0)} into-wall ${c.events.impact.toFixed(1)} m/s, speed ${Math.hypot(c.vx, c.vz).toFixed(1)} (plan ${track.speed[i].toFixed(1)}), lateral ${lat.toFixed(1)} of ±${track.halfW[i].toFixed(2)}, airborne ${c.airborne ?? c.air ?? '?'}, car contact ${(race.time - lastContact).toFixed(1)} s before`);
    }
  }
  return { out, t: race.player.finished ? race.player.finishMs / 1000 : NaN };
}
engineFields(true);
if (!process.env.NOGEO) {
  const t0 = new Track(lantern({ gradeBrake: false }, true)), t1 = new Track(lantern({ gradeBrake: false }, true)); slow(t1, 2);
  for (let s = 2900; s <= 3060; s += 10) {
    const i = Math.round(s / t0.ds) % t0.n, k = t0.curv[i];
    console.log(`s ${s}: R ${Math.abs(k) > 1e-6 ? (1 / Math.abs(k)).toFixed(0) : 'inf'} ${k > 0 ? 'L' : 'R'}, grade ${(t0.grade[i] * 100).toFixed(1)} %, y ${t0.y[i].toFixed(1)}, halfW ${t0.halfW[i].toFixed(2)}, plan ${t0.speed[i].toFixed(1)} / cut ${t1.speed[i].toFixed(1)}`);
  }
}
const CUTS = (process.env.CUTS ?? '0,2').split(',').map(Number), FIELDS = (process.env.FIELDS ?? 'alone,rivals').split(','), SEEDS = (process.env.SEEDS ?? '1,2,3').split(',').map(Number);
for (const cut of CUTS) for (const field of FIELDS) for (const s of SEEDS) {
  const r = run(cut, 'gannet', field === 'alone' ? [] : ['nyx', 'mags', 'celeste', 'dario', 'pia'], s);
  console.log(`cut ${cut} ${field} seed ${s}: 2 laps ${r.t.toFixed(1)} s; ${r.out.length ? r.out.join(' | ') : 'no hits'}`);
}
engineFields(false);
