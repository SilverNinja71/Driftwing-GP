// (flat.ts with six seeds and two core shares, for the width decision)
// Flatter hairpins: Hydrangea Bends' heights re-laid so the straight legs carry the fall and each bend's core
// falls at a share of their rate (x and z unchanged, so nothing else on the map moves). Class A and B grids,
// three seeds each, hard hits per lap by place; widths 11.5 and 12.5.
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx flat.ts
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';
import { RIVAL_BY_ID, rivalCar } from '/home/user/driftwing-gp/src/game/roster.ts';
import { engineFields, lantern } from './bay.ts';
import { lanternCircuit, setCoreShare } from './bayRoutesFlat.ts';

let seed = 1;
Math.random = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f1 = (v: number) => v.toFixed(1);
const RIV = ['nyx', 'mags', 'celeste', 'dario', 'pia'];
const PLACES: [string, number, number][] = [['hairpins', 2200, 2620], ['reservoir road', 1480, 1830], ['Drop+plaza', 2620, 3000]];

function trial(def: RouteDef, car: string) {
  const out = { p8: 0, r8: 0, laps: 0, rivals: 0, byPlace: new Map<string, number>(), pTime: 0 };
  for (const s of [1, 2, 3, 4, 5, 6]) {
    seed = s;
    const tr = new Track(def);
    const ev: EventDef = { id: 'c', name: 'c', type: 'circuit', route: def.id, laps: 2, sweep: { from: 17, to: 18 } as any, classes: ['A', 'B', 'C', 'D'], rivals: RIV, targets: [0, 0, 0, 0], reward: 0, blurb: '', pace: 1 };
    const race = new Race(ev, tr);
    race.addRacer('player', 'You', CAR_BY_ID[car], undefined, '#d9342b', null, RIV.length);
    RIV.forEach((id, k) => { const r = RIVAL_BY_ID[id]; race.addRacer(id, r.short, CAR_BY_ID[rivalCar(r, ev.classes, CAR_BY_ID[car].cls)], undefined, r.colour, r.style, k); });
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
        if (c.glideGate || c.events.impact <= 8 || race.time - (last.get(r.id) ?? -9) < 0.6) continue;
        last.set(r.id, race.time);
        if (r === race.player) out.p8++; else out.r8++;
        const sNow = tr.sAt(c.index);
        const place = PLACES.find(([, a, b]) => sNow >= a && sNow < b)?.[0] ?? 'elsewhere';
        out.byPlace.set(place, (out.byPlace.get(place) ?? 0) + 1);
      }
    }
    out.laps += 2; out.rivals += RIV.length * 2;
    out.pTime += race.player.finishMs / 1000;
  }
  return out;
}

engineFields(true);
for (const share of [1, 0.4]) {
  setCoreShare(share);
  const pts = lanternCircuit().points;
  for (const w of [11.5, 12.5]) {
    const def = lantern({ points: pts, width: w, gradeBrake: false });
    const t = new Track(def);
    // grades on the bends' cores and on the legs (2,200-2,600)
    let core = 0, leg = 0;
    for (let i = 0; i < t.n; i++) {
      const s = t.sAt(i);
      if (s < 2230 || s > 2590) continue;
      if (Math.abs(t.curv[i]) > 1 / 30) core = Math.max(core, -t.grade[i]); else leg = Math.max(leg, -t.grade[i]);
    }
    const lap = t.length;
    if (w === 11.5) console.log(`\ncore share ${share}: steepest fall on the bends' cores ${(core * 100).toFixed(1)} %, on the legs ${(leg * 100).toFixed(1)} %; lap ${lap.toFixed(1)} m`);
    for (const car of ['albatross', 'gannet']) {
      const o = trial(def, car);
      console.log(`  ${car.padEnd(9)} width ${String(w).padEnd(4)}: hard hits per lap: pilot ${f1(o.p8 / o.laps)}, each rival ${(o.r8 / o.rivals).toFixed(2)}; pilot 2 laps ${f1(o.pTime / 6)} s; ${[...o.byPlace.entries()].map(([k, v]) => `${k} ${v}`).join(', ')}`);
    }
  }
}
engineFields(false);
