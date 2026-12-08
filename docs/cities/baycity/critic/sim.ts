// The critic's race sim: the repo's own Race, Vehicle and AIDriver (read only) on both bay routes as CITY.md
// section 5 builds them (E1 and E3 emulated, E2 already in the engine), with the event's real rivals in the
// player's class, against Japan's two routes on the same code. Seeded, muted, no browser.
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx sim.ts [quick]
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs.ts';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race.ts';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai.ts';
import { RIVAL_BY_ID, rivalCar } from '/home/user/driftwing-gp/src/game/roster.ts';
import { ROUTES as REPO } from '/home/user/driftwing-gp/src/cities/index.ts';
import { engineFields, fogline, lantern } from './bay.ts';

let seed = 1;
Math.random = () => { // mulberry32: the same races every run
  seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

interface Air { s0: number; s1: number; t: number; dist: number; v0: number; vy: number }
interface Stats { name: string; car: string; time: number | null; hits4: number; hits8: number; hardAt: number[]; respawns: number[]; airs: Air[] }

const respawnLog: { id: string; s: number }[] = [];
const origRespawn = (Race.prototype as any).respawn;
(Race.prototype as any).respawn = function (this: any, r: any) {
  respawnLog.push({ id: r.id, s: Math.round(this.track.sAt(r.lastIndex)) });
  return origRespawn.call(this, r);
};

function run(def: RouteDef, laps: number, carId: string, rivals: string[], gates: boolean, s: number) {
  seed = s;
  respawnLog.length = 0;
  const track = new Track(def);
  const ev: EventDef = { id: 'critic', name: 'critic', type: track.closed ? 'circuit' : 'sprint', route: def.id, laps,
    sweep: { from: 17, to: 18 } as any, classes: ['A', 'B', 'C', 'D'], rivals, targets: [0, 0, 0, 0], reward: 0, blurb: '', pace: 1 };
  const race = new Race(ev, track);
  const cls = CAR_BY_ID[carId].cls;
  race.addRacer('player', 'You', CAR_BY_ID[carId], undefined, '#d9342b', null, rivals.length);
  rivals.forEach((id, k) => {
    const r = RIVAL_BY_ID[id];
    race.addRacer(id, r.short, CAR_BY_ID[rivalCar(r, ev.classes, cls)], undefined, r.colour, r.style, k);
  });
  const pilot = new AIDriver(race.player.car, track, PILOT);
  pilot.useGates = gates;
  (race.player.car as any).holoSolid = false;
  race.autopilot = pilot;
  const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  const st = new Map<string, Stats>();
  const lastHit = new Map<string, number>();
  const air = new Map<string, Air | null>();
  for (const r of race.racers) st.set(r.id, { name: r.name, car: r.car.def.id, time: null, hits4: 0, hits8: 0, hardAt: [], respawns: [], airs: [] });
  let endAt = 900;
  while (race.time < endAt && (race.state !== 'finished' || race.racers.some((r) => !r.finished))) {
    if (race.state === 'finished' && endAt > race.time + 150) endAt = race.time + 150;
    if (gates) race.meter = 1;
    race.step(noInput as any);
    if (race.state !== 'racing') continue;
    for (const r of race.racers) {
      if (r.finished) continue;
      const c: any = r.car, S = st.get(r.id)!;
      const sNow = track.sAt(c.index);
      const imp = c.events.impact;
      if (imp > 4 && race.time - (lastHit.get(r.id) ?? -9) > 0.6) {
        S.hits4++; if (imp > 8) { S.hits8++; S.hardAt.push(Math.round(sNow)); }
        lastHit.set(r.id, race.time);
      }
      const a = air.get(r.id) ?? null;
      if (c.airborne && !c.glideGate) {
        if (!a) air.set(r.id, { s0: sNow, s1: sNow, t: 0, dist: 0, v0: c.speed, vy: 0 });
        else { a.t = c.airTime; a.s1 = sNow; }
      } else if (a) {
        a.vy = c.events.landed;
        let d = a.s1 - a.s0; if (d < -100) d += track.length;
        a.dist = d;
        if (a.t > 0.25) S.airs.push(a);
        air.set(r.id, null);
      }
    }
  }
  for (const r of race.racers) st.get(r.id)!.time = r.finished ? r.finishMs / 1000 : null;
  for (const e of respawnLog) st.get(e.id)?.respawns.push(e.s);
  return { st, finished: race.state === 'finished', time: race.time, track };
}

const f1 = (v: number) => v.toFixed(1);
function report(label: string, def: () => RouteDef, laps: number, rivals: string[], cars: string[], seeds: number[], gates = true, showAir = true) {
  console.log(`\n== ${label} (${laps} lap${laps > 1 ? 's' : ''}, gates ${gates ? 'on' : 'off'})`);
  const agg = { runs: 0, pHits4: 0, pHits8: 0, rHits4: 0, rHits8: 0, pResp: 0, rResp: 0, rivals: 0 };
  const hardS: number[] = [], respS: number[] = [];
  for (const car of cars) for (const s of seeds) {
    const { st, finished, time } = run(def(), laps, car, rivals, gates, s);
    const p = st.get('player')!;
    agg.runs++;
    agg.pHits4 += p.hits4; agg.pHits8 += p.hits8; agg.pResp += p.respawns.length;
    const order = [...st.values()].filter((x) => x.time !== null).sort((a, b) => a.time! - b.time!);
    const line = [...st.entries()].map(([id, x]) => `${x.name}:${x.car.slice(0, 4)} ${x.time ? f1(x.time) : 'DNF'} h${x.hits4}/${x.hits8} r${x.respawns.length}`).join(' | ');
    console.log(`  ${car.padEnd(9)} seed ${s}: ${finished ? 'done' : 'TIMEOUT'} ${f1(time)} s; player P${order.findIndex((x) => x === p) + 1}  ${line}`);
    for (const [id, x] of st) {
      if (id === 'player') continue;
      agg.rivals++; agg.rHits4 += x.hits4; agg.rHits8 += x.hits8; agg.rResp += x.respawns.length;
    }
    for (const x of st.values()) { hardS.push(...x.hardAt); respS.push(...x.respawns); }
    if (showAir && s === seeds[0]) for (const a of p.airs)
      console.log(`      air ${f1(a.t)} s from s ${Math.round(a.s0)} to ${Math.round(a.s1)} (${Math.round(a.dist)} m) at ${f1(a.v0)} m/s, lands ${f1(a.vy)} m/s down`);
    if (showAir && s === seeds[0]) {
      const rivalAirs = [...st.entries()].filter(([id]) => id !== 'player').flatMap(([, x]) => x.airs);
      const big = rivalAirs.filter((a) => a.t > 1);
      if (big.length) console.log(`      rivals: ${rivalAirs.length} airs over 0.25 s, ${big.length} over 1 s (longest ${f1(Math.max(...big.map((a) => a.t)))} s, ${Math.round(Math.max(...big.map((a) => a.dist)))} m)`);
    }
  }
  const bin = (xs: number[]) => {
    const m = new Map<number, number>();
    for (const x of xs) m.set(Math.floor(x / 50) * 50, (m.get(Math.floor(x / 50) * 50) ?? 0) + 1);
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k}-${k + 50}:${v}`).join(' ');
  };
  console.log(`  per run: player hits >4 ${f1(agg.pHits4 / agg.runs)}, >8 ${f1(agg.pHits8 / agg.runs)}, respawns ${f1(agg.pResp / agg.runs)}; per rival: hits >4 ${f1(agg.rHits4 / agg.rivals)}, >8 ${f1(agg.rHits8 / agg.rivals)}, respawns ${f1(agg.rResp / agg.rivals)}`);
  console.log(`  hard hits (>8 m/s, everyone) by road s: ${bin(hardS) || 'none'}`);
  console.log(`  respawns by road s: ${bin(respS) || 'none'}`);
}

const quick = process.argv[2] === 'quick';
const SEEDS = quick ? [1] : [1, 2, 3];
const CARS = quick ? ['albatross'] : ['albatross', 'gannet', 'puffin'];
const RACE5 = ['mags', 'nyx', 'dario', 'celeste', 'rook'];
const LAMP5 = ['nyx', 'mags', 'celeste', 'dario', 'pia'];

engineFields(false);
for (const id of Object.keys(REPO)) {
  const t = new Track(REPO[id]());
  report(`Japan ${id}`, REPO[id], t.closed ? 2 : 1, RACE5, CARS, SEEDS, true, false);
}
engineFields(true);
report('Fogline Run (CITY.md 5.1, shipped placements)', () => fogline(), 1, RACE5, CARS, SEEDS);
report('Lantern Hill Circuit (CITY.md 5.2, shipped placements)', () => lantern(), 2, LAMP5, CARS, SEEDS);
report('Lantern without E3 (gradeBrake off)', () => lantern({ gradeBrake: false }), 2, LAMP5, CARS, SEEDS, true, false);
report('Lantern, the lead\'s fallback maxGrade 0.16', () => lantern({ maxGrade: 0.16 }), 2, LAMP5, CARS, SEEDS, true, false);
engineFields(false);
