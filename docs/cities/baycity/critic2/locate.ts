// Critic: is the AI's coasting band the cause of Lantern's hairpin hits? AIDriver neither brakes nor drives
// while it is 1.2-2.0 m/s over its target (src/game/ai.ts), and downhill it gains speed while it coasts. Test
// (no repo change): lower the planned speed by `cut` m/s on steep downhill corners (R < 40 m, grade < -4 %) and
// over the 40 m before them, then race. If the hits fall to Japan's level, the cause is found.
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
  for (let i = 0; i < n; i++) if (Math.abs(track.curv[i]) > 1 / RMAX && track.grade[i] < GMIN) for (let k = -pre; k <= 0; k++) mark[track.idx(i + k)] = 1;
  let m = 0;
  for (let i = 0; i < n; i++) if (mark[i]) { track.speed[i] = Math.max(6, track.speed[i] - cut); m++; }
  return m * track.ds;
}
function run(def: RouteDef, cut: number, carId: string, rivals: string[], s: number) {
  seed = s;
  const track = new Track(def);
  const metres = cut ? slow(track, cut) : 0;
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
  const hits: { id: string; s: number }[] = [];
  const last = new Map<string, number>();
  let endAt = 900;
  while (race.time < endAt && (race.state !== 'finished' || race.racers.some((r) => !r.finished))) {
    if (race.state === 'finished' && endAt > race.time + 150) endAt = race.time + 150;
    race.meter = 1;
    race.step(noInput as any);
    if (race.state !== 'racing') continue;
    for (const r of race.racers) {
      if (r.finished) continue;
      const c: any = r.car;
      if (c.events.impact > 8 && race.time - (last.get(r.id) ?? -9) > 0.6) { hits.push({ id: r.id, s: track.sAt(c.index) }); last.set(r.id, race.time); }
    }
  }
  return { hits, pTime: race.player.finished ? race.player.finishMs / 1000 : NaN, metres };
}
const LAMP5 = ['nyx', 'mags', 'celeste', 'dario', 'pia'];
const place = (s: number) => (s >= 2200 && s < 2620 ? 'bends' : s >= 1480 && s < 1830 ? 'reservoir' : s >= 2620 && s < 3000 ? 'drop+plaza' : 'elsewhere');
engineFields(true);
const RMAX = Number(process.env.RMAX ?? 40), GMIN = Number(process.env.GMIN ?? -0.04);
console.log(`R < ${RMAX} m, grade < ${GMIN}`);
for (const cut of [2]) for (const car of ["gannet"]) {
  let pH = 0, rH = 0, t = 0, runs = 0, metres = 0;
  const by = new Map<string, number>();
  for (const s of [1, 2, 3]) {
    const r = run(lantern({ gradeBrake: false }), cut, car, LAMP5, s);
    runs++; t += r.pTime; metres = r.metres;
    for (const h of r.hits) { if (h.id === 'player') pH++; else rH++; by.set(place(h.s), (by.get(place(h.s)) ?? 0) + 1); }
  }
  for (const s of [1, 2, 3]) { const r = run(lantern({ gradeBrake: false }), cut, car, LAMP5, s); console.log("seed " + s + ": " + r.hits.map((h) => h.id + "@" + h.s.toFixed(0)).join(" ")); }
  console.log(`cut ${cut} m/s (${metres} m of road) ${car.padEnd(9)} hard hits per lap: pilot ${(pH / runs / 2).toFixed(2)}, each rival ${(rH / runs / 10).toFixed(2)}; pilot 2 laps ${(t / runs).toFixed(1)} s; ${[...by.entries()].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`);
}
engineFields(false);
