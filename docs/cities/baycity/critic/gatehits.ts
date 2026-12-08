// The hard hits near the wing gates: is the car gliding, launching or landing, or driving the road round?
// Every racer's hits over 8 m/s within 120 m of a gate's lip or landing, with its state.
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx gatehits.ts
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';
import { RIVAL_BY_ID, rivalCar } from '/home/user/driftwing-gp/src/game/roster.ts';
import { ROUTES as REPO } from '/home/user/driftwing-gp/src/cities/index.ts';
import { engineFields, fogline, lantern } from './bay.ts';

let seed = 1;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f1 = (v: number) => v.toFixed(1);

function run(label: string, def: RouteDef, laps: number, rivals: string[]) {
  const t = new Track(def);
  const gs = t.gates.map((g: any, k: number) => `gate ${k}: lip s ${t.sAt(g.launch)}, land s ${t.sAt(g.land)}, side ${g.side}`).join('; ');
  console.log(`\n== ${label}: ${gs}`);
  const tally = new Map<string, number>();
  for (const s of [1, 2, 3]) {
    seed = s;
    const ev: EventDef = { id: 'c', name: 'c', type: t.closed ? 'circuit' : 'sprint', route: def.id, laps, sweep: { from: 17, to: 18 } as any, classes: ['A', 'B', 'C', 'D'], rivals, targets: [0, 0, 0, 0], reward: 0, blurb: '', pace: 1 };
    const tr = new Track(def);
    const race = new Race(ev, tr);
    race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, rivals.length);
    rivals.forEach((id, k) => { const r = RIVAL_BY_ID[id]; race.addRacer(id, r.short, CAR_BY_ID[rivalCar(r, ev.classes, 'A')], undefined, r.colour, r.style, k); });
    const pilot = new AIDriver(race.player.car, tr, PILOT); pilot.useGates = true; race.autopilot = pilot;
    const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
    const last = new Map<string, number>();
    let end = 900;
    while (race.time < end && (race.state !== 'finished' || race.racers.some((r) => !r.finished))) {
      if (race.state === 'finished' && end > race.time + 150) end = race.time + 150;
      race.meter = 1;
      race.step(noInput as any);
      if (race.state === 'countdown') continue;
      for (const r of race.racers) {
        if (r.finished) continue;
        const c: any = r.car;
        if (c.events.impact <= 8 || race.time - (last.get(r.id) ?? -9) < 0.6) continue;
        last.set(r.id, race.time);
        const sNow = tr.sAt(c.index);
        let where = '';
        tr.gates.forEach((g: any, k: number) => {
          const dl = sNow - tr.sAt(g.launch), dd = sNow - tr.sAt(g.land);
          if (Math.abs(dl) < 120) where += ` gate ${k} lip ${dl > 0 ? '+' : ''}${dl.toFixed(0)}`;
          if (Math.abs(dd) < 120) where += ` gate ${k} land ${dd > 0 ? '+' : ''}${dd.toFixed(0)}`;
        });
        if (!where) continue;
        const state = c.glideGate ? `gliding ${f1(c.glideTime)} s` : c.airborne ? 'airborne' : 'on the road';
        const key = `${where.trim()} | ${state.startsWith('gliding') ? 'gliding' : state}`;
        tally.set(key, (tally.get(key) ?? 0) + 1);
        if (s === 1) console.log(`  ${r.name.padEnd(8)} ${f1(c.events.impact)} m/s at s ${sNow.toFixed(0)} (${where.trim()}), ${state}, lat ${f1(c.lat)} / half-width ${f1(tr.halfW[c.index])}, y ${f1(c.y)} road ${f1(tr.y[c.index])}, gate wanted ${r.gate}`);
      }
    }
  }
  console.log('  three seeds:', [...tally.entries()].map(([k, v]) => `${k}: ${v}`).join('; ') || 'none');
}

engineFields(false);
for (const id of Object.keys(REPO)) { const t = new Track(REPO[id]()); run(`Japan ${id}`, REPO[id](), t.closed ? 2 : 1, ['mags', 'nyx', 'dario', 'celeste', 'rook']); }
engineFields(true);
run('Fogline', fogline(), 1, ['mags', 'nyx', 'dario', 'celeste', 'rook']);
run('Lantern', lantern(), 2, ['nyx', 'mags', 'celeste', 'dario', 'pia']);
engineFields(false);
