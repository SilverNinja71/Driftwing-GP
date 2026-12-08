// fogw.ts: does a wider road cure Fogline's road-rounds (rivals that skip a gate)? Fogline at widths 12 (as designed)
// and 12.5, E1 on, class A and B grids, six seeds each: hard hits per race by place (glide crossings left out).
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx fogw.ts
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';
import { RIVAL_BY_ID, rivalCar } from '/home/user/driftwing-gp/src/game/roster.ts';
import { engineFields, fogline } from './bay.ts';

let seed = 1;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f1 = (v: number) => v.toFixed(1);
const RIV = ['mags', 'nyx', 'dario', 'celeste', 'rook'];
const PLACES: [string, number, number][] = [['gully road-round 112-444', 112, 460], ['Hollow road-round 2,212-2,544', 2212, 2560], ['Fort Hill 2,559-3,056', 2560, 3056]];

function trial(def: RouteDef, car: string) {
  const out = { p8: 0, r8: 0, laps: 0, rivals: 0, byPlace: new Map<string, number>(), pTime: 0 };
  for (const s of [1, 2, 3, 4, 5, 6]) {
    seed = s;
    const tr = new Track(def);
    const ev: EventDef = { id: 'c', name: 'c', type: 'sprint', route: def.id, laps: 1, sweep: { from: 17, to: 18 } as any, classes: ['A', 'B', 'C', 'D'], rivals: RIV, targets: [0, 0, 0, 0], reward: 0, blurb: '', pace: 1 };
    const race = new Race(ev, tr);
    const cls = CAR_BY_ID[car].cls;
    race.addRacer('player', 'You', CAR_BY_ID[car], undefined, '#d9342b', null, RIV.length);
    RIV.forEach((id, k) => { const r = RIVAL_BY_ID[id]; race.addRacer(id, r.short, CAR_BY_ID[rivalCar(r, ev.classes, cls)], undefined, r.colour, r.style, k); });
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
        if (c.glideGate || c.events.impact <= 8 || race.time - (last.get(r.id) ?? -9) < 0.6) continue; // glide crossings are the engine's, every city has them
        last.set(r.id, race.time);
        if (r === race.player) out.p8++; else out.r8++;
        const sNow = tr.sAt(c.index);
        const place = PLACES.find(([, a, b]) => sNow >= a && sNow < b)?.[0] ?? 'elsewhere';
        out.byPlace.set(place, (out.byPlace.get(place) ?? 0) + 1);
      }
    }
    out.laps += 1; out.rivals += RIV.length;
    out.pTime += race.player.finishMs / 1000;
  }
  return out;
}

engineFields(true);
for (const car of ['albatross', 'gannet']) for (const w of [12, 12.5]) {
  const o = trial(fogline({ width: w }), car);
  console.log(`${car.padEnd(9)} width ${String(w).padEnd(4)}: hard hits per race: pilot ${f1(o.p8 / o.laps)}, each rival ${(o.r8 / o.rivals).toFixed(2)}; pilot ${f1(o.pTime / 6)} s; by place ${[...o.byPlace.entries()].map(([k, v]) => `${k} ${v}`).join(', ')}`);
}
engineFields(false);
