// Critic (E1 on): where does the Gannet pilot's lap with downhillCut 2 part from today's, between the Bends and the plaza
// exit (Lantern s 2,540-3,030)? Pilot alone, seed 1, lap 1; also the drift state. No repo change.
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';
import { engineFields, lantern } from '../critic/bay.ts';

let seed = 1;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const CUT = (process.env.CUTS ?? '0,2').split(',').map(Number);
const FROM = Number(process.env.FROM ?? 2540), TO = Number(process.env.TO ?? 3030), STEP = Number(process.env.STEP ?? 10);
const MARK_TO = Number(process.env.MARK_TO ?? 1e9);
function slow(track: Track, cut: number) {
  const n = track.n, mark = new Uint8Array(n), pre = Math.round(40 / track.ds);
  for (let i = 0; i < n; i++) if (Math.abs(track.curv[i]) > 1 / 40 && track.grade[i] < -0.04) for (let k = -pre; k <= 0; k++) mark[track.idx(i + k)] = 1;
  for (let i = 0; i < n; i++) if (mark[i] && track.sAt(i) <= MARK_TO) track.speed[i] = Math.max(6, track.speed[i] - cut);
}
engineFields(true); // E1 and the emulated line (the first run of this script forgot it)
const rows = new Map<number, string[]>();
const car = process.env.CAR ?? 'gannet';
for (const cut of CUT) {
  seed = 1;
  const def = lantern({ gradeBrake: false }, true);
  const track = new Track(def);
  if (cut) slow(track, cut);
  const ev: EventDef = { id: 'critic', name: 'critic', type: 'circuit', route: def.id, laps: Number(process.env.LAPS ?? 1),
    sweep: { from: 19.1, to: 19.8 } as any, classes: ['A', 'B', 'C', 'D'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '', pace: 1 };
  const race = new Race(ev, track);
  race.addRacer('player', 'You', CAR_BY_ID[car], undefined, '#d9342b', null, 0);
  const pilot = new AIDriver(race.player.car, track, PILOT);
  pilot.useGates = true;
  (race.player.car as any).holoSolid = false;
  race.autopilot = pilot;
  const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  let next = FROM, maxImp = 0, hitAt = -1;
  while (race.time < 300 && !race.player.finished) {
    race.meter = 1;
    race.step(noInput as any);
    if (race.state !== 'racing') continue;
    const c: any = race.player.car, s = track.sAt(c.index);
    if (s > TO + 50 || s < FROM - 50) { next = FROM; continue; }
    if (c.events.impact > maxImp) { maxImp = c.events.impact; hitAt = s; }
    if (c.events.impact > 8) console.log(`  cut ${cut}: hit ${c.events.impact.toFixed(1)} m/s at s ${s.toFixed(0)}, t ${race.time.toFixed(1)}`);
    if (s >= next && s <= TO) {
      const hdErr = Math.atan2(Math.sin(c.heading - track.pointAt(c.index).heading), Math.cos(c.heading - track.pointAt(c.index).heading));
      const row = `${Math.hypot(c.vx, c.vz).toFixed(1)}/${track.speed[c.index].toFixed(1)} lat ${c.lat.toFixed(1)} hd ${(hdErr * 57.3).toFixed(0)}° ${c.airborne ? 'AIR' : '   '}${c.driftMode ? ' drift' : ''}`;
      const key = next; if (!rows.has(key)) rows.set(key, []); rows.get(key)!.push(row.padEnd(36));
      next += STEP;
    }
  }
  console.log(`cut ${cut}: hardest wall hit ${maxImp.toFixed(1)} m/s at s ${hitAt.toFixed(0)}`);
}
console.log(`s     | ${CUT.map((c) => `cut ${c}: speed/plan, lateral, heading error`.padEnd(36)).join(' | ')}`);
for (const [s, r] of [...rows.entries()].sort((a, b) => a[0] - b[0])) console.log(`${String(s).padEnd(5)} | ${r.join(' | ')}`);
{ // the profile from the Drop's last crossing to the plaza: grade and convex curvature (a crest throws above sqrt(g/k))
  const t = new Track(lantern({ gradeBrake: false }, true));
  for (let s = 2860; s <= 2960; s += 4) {
    const i = Math.round(s / t.ds) % t.n, a = t.idx(i - 2), b = t.idx(i + 2), kv = (t.grade[a] - t.grade[b]) / (4 * t.ds);
    console.log(`  s ${s}: y ${t.y[i].toFixed(2)} grade ${(t.grade[i] * 100).toFixed(1)} %, ${kv > 0 ? `crest R ${(1 / kv).toFixed(0)} m, throws above ${Math.sqrt(9.81 / kv).toFixed(1)} m/s` : 'sag'}, plan ${t.speed[i].toFixed(1)}`);
  }
}
engineFields(false);
