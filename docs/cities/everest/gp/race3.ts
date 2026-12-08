// Scratch (GAMEPLAY.md), race.ts with speeds at the new ramp lips: headless races on Everest with today's code, the contract emulated where it can be:
// gates free (meter and rival wings topped up), rivals may glide (airWill 1), rivals at the race-4+ pace
// (eff, style' = skill +0.05, consistency +0.1, line +0.05), the player = the test pilot.
// No ramps, boost or rings yet (feat/gp-spectacle). Logs gate use, open-edge excursions, respawns.
// env: ROUTE windhorse|basecamp, LAPS, CAR, GATES 0|1, FREE 0|1, EFF 0.935, PPACE 1, SEED, RIVALS a,b,c
import { Track } from '../scripts/track';
import { EVEREST_ROUTES } from '../scripts/everestRoutes';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race';
import { RIVAL_BY_ID, rivalCar } from '/home/user/driftwing-gp/src/game/roster';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';
import { DT } from '/home/user/driftwing-gp/src/car/physics';
import { mulberry32 } from '/home/user/driftwing-gp/src/core/rng';

const route = process.env.ROUTE ?? 'windhorse';
const track = new Track(EVEREST_ROUTES[route]()) as any;
const carId = process.env.CAR ?? 'albatross';
const gates = process.env.GATES !== '0';
const free = process.env.FREE !== '0';
const eff = Number(process.env.EFF ?? 0.935);
const rivals = (process.env.RIVALS ?? 'mags,nyx,dario,celeste,rook').split(',');
Math.random = mulberry32(Number(process.env.SEED ?? 7));
const cls = CAR_BY_ID[carId].cls;
const classes = ['A', 'B', 'C', 'D'];
const def: EventDef = { id: 'everest-test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route, laps: Number(process.env.LAPS ?? (track.closed ? 3 : 1)), sweep: { from: 17.3, to: 18.6 }, classes, rivals, targets: [0, 0, 0, 0], reward: 0, blurb: '' } as any;
if (process.env.MINSPD) for (const g of track.gates) g.minSpeed = Number(process.env.MINSPD);
const race = new Race(def, track) as any;
race.difficulty = 'normal';
if (free) race.rivalMayGlide = () => true;
rivals.forEach((id, k) => {
  const r = RIVAL_BY_ID[id];
  const st = { ...r.style, skill: Math.min(1, r.style.skill + 0.05), consistency: Math.min(1, r.style.consistency + 0.1), line: Math.min(1, r.style.line + 0.05), drift: Math.max(r.style.drift, 0.5) };
  const racer = race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, classes, cls)], undefined, r.colour, st, k);
  const P = eff / (0.8 + (0.975 - 0.8) * st.skill);
  Object.defineProperty(racer.ai, 'pace', { get: () => P, set: () => {} });
  racer.car.driftEnabled = true;
});
if (process.env.FIX) {
  // proposed: the player no longer blocks a gate during or right after its own launch
  race.playerBlocks = function (gi: number, range: number) {
    if (this.gateLatched[gi] || this.player.finished || this.player.car.glideGate) return false;
    const ahead = this.track.forward(this.player.car.index, this.track.gates[gi].launch) * this.track.ds;
    return ahead > 2 && ahead < range;
  };
}
const GAP = Number(process.env.GAP ?? 8);
const FROM = Number(process.env.FROM ?? 40), SPACE = Number(process.env.SPACE ?? 45);
if (process.env.SPACED) {
  // proposed: rivals line up from 40 m (not 80) and are spaced 45 m apart instead of one at a time
  race.assignRivalGates = function () {
    const t = this.track;
    for (const r of this.racers) {
      if (!r.ai) continue;
      const c = r.car;
      if (c.glideGate) continue;
      if (r.gate >= 0) {
        const past = t.delta(t.gates[r.gate].launch, c.index) * t.ds;
        const flying = c.airborne && past >= -2 && past < 12;
        if (past > 12 || r.finished || this.state !== 'racing' || (!flying && this.playerBlocks(r.gate, 140))) this.dropGate(r);
        continue;
      }
      if (r.wing < 1 || r.finished || this.state !== 'racing') continue;
      if (!this.rivalMayGlide(r)) continue;
      for (let gi = 0; gi < t.gates.length; gi++) {
        const ahead = t.forward(c.index, t.gates[gi].launch) * t.ds;
        if (ahead < FROM || ahead > 170 || this.time - this.rivalGateAt[gi] < GAP || this.playerBlocks(gi, 320)) continue;
        if (this.racers.some((o: any) => o !== r && o.gate === gi && !o.car.glideGate && Math.abs(t.delta(o.car.index, c.index) * t.ds) < SPACE)) continue;
        r.gate = gi;
        c.holoSolid = false;
        break;
      }
    }
  };
}
const player = race.addRacer('player', 'You', CAR_BY_ID[carId], undefined, '#fff', null, rivals.length);
const ap = new AIDriver(player.car, track, PILOT);
ap.useGates = gates;
ap.pace = Number(process.env.PPACE ?? 1);
race.autopilot = ap;
player.car.holoSolid = false;
const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
const edges = route === 'windhorse' ? [{ from: 3656, to: 4042, side: -1 }, { from: 4042, to: 4232, side: -1 }, { from: 4042, to: 4232, side: 1 }] : [{ from: 1170, to: 1300, side: 1 }];
const log: string[] = [];
const glideAt = new Map<string, number>();
const stats = new Map<string, { glides: string[]; edge: number; edgeS: number; respawns: number; wallHits: number }>();
for (const r of race.racers) stats.set(r.id, { glides: [], edge: -99, edgeS: 0, respawns: 0, wallHits: 0 });
const lastIdx = new Map<string, number>();
const sOf = (r: any) => r.car.index * track.ds;
const marks = route === 'windhorse' ? [['moraineLip', 1280], ['seracLip', 1448], ['crevasseLip', 1868], ['mouthLip', 3620], ['finish', 4242]] : [['hairpin', 343], ['snoutKickerLip', 600], ['tarnLip', 834], ['line', 2117]];
const split = new Map<string, string[]>();
let wasRacing = false;
for (let n = 0; n < 1200 / DT; n++) {
  if (gates) race.meter = 1;
  if (free) for (const r of race.racers) if (r.ai) r.wing = 1;
  if (GAP < 8) for (let gi = 0; gi < track.gates.length; gi++) { const dt0 = race.time - race.rivalGateAt[gi]; if (dt0 >= GAP && dt0 < 8) race.rivalGateAt[gi] = race.time - 8.01; }
  race.step(idle);
  if (process.env.GLOG) for (const e of race.events as any[]) if (e.type === 'gate' || e.type === 'glideStart' || e.type === 'glideEnd' || e.type === 'respawn') log.push(`PLAYER ${e.type} ${e.open !== undefined ? (e.open ? 'open' : 'refused ' + e.reason) : ''} t ${race.time.toFixed(1)} s ${sOf(player).toFixed(0)} v ${(player.car.speed * 3.6).toFixed(0)} lat ${player.car.lat.toFixed(1)}`);
  if (race.state === 'racing' && !wasRacing) { wasRacing = true; log.push(`GO at ${race.time.toFixed(2)}`); }
  for (const r of race.racers) {
    const st = stats.get(r.id)!;
    const g = !!r.car.glideGate;
    if (g && !glideAt.has(r.id)) { glideAt.set(r.id, race.time); st.glides.push(`${(r.car.glideGate === track.gates[0] ? 'g0' : 'g1')}@${race.time.toFixed(1)}`); }
    if (!g && glideAt.has(r.id)) glideAt.delete(r.id);
    const s = sOf(r);
    if (r.ai && process.env.GLOG) {
      const pg = (r as any)._pg ?? -1;
      if (r.gate !== pg) { log.push(`${r.id} gate ${pg} -> ${r.gate} at s ${s.toFixed(0)} t ${race.time.toFixed(1)} player s ${sOf(player).toFixed(0)} latched ${race.gateLatched?.join('/')}`); (r as any)._pg = r.gate; }
      for (const [gi, gg] of track.gates.entries()) { const d = track.forward(r.car.index, gg.launch) * track.ds; if (d >= 0 && d < 3 && !(r as any)['_l' + gi + (r.lap ?? 0)]) { (r as any)['_l' + gi + (r.lap ?? 0)] = 1; const tr = Math.atan2(r.car.vx, r.car.vz); const he = Math.atan2(Math.sin(tr - gg.bearing), Math.cos(tr - gg.bearing)); log.push(`${r.id} at lip ${gi}: v ${(r.car.speed*3.6).toFixed(0)} km/h, heading err ${he.toFixed(2)}, lat ${r.car.lat.toFixed(1)} (kicker band ${(gg.side*gg.latIn).toFixed(1)}..${(gg.side*gg.latOut).toFixed(1)}), gate ${r.gate}, raise ${track.kickRaise?.[gi]?.toFixed?.(2)}`); } }
    }
    if (!g && !r.car.airborne) for (const e of edges) if (s >= e.from && s <= e.to) {
      const ex = e.side * r.car.lat - track.halfW[r.car.index];
      if (ex > st.edge) { st.edge = ex; st.edgeS = s; }
    }
    const li = lastIdx.get(r.id) ?? r.car.index; lastIdx.set(r.id, r.car.index);
    if (li - r.car.index > 3 && li - r.car.index < track.n / 2) { st.respawns++; log.push(`${r.id} jumped back ${((li - r.car.index) * track.ds).toFixed(0)} m at s ${(li * track.ds).toFixed(0)} t ${race.time.toFixed(1)}`); }
    const sp = split.get(r.id) ?? []; split.set(r.id, sp);
    const prog = track.closed ? r.progress : r.progress;
    while (sp.length < marks.length && prog >= (marks[sp.length][1] as number)) sp.push(`${marks[sp.length][0]} ${race.time.toFixed(1)}s ${(r.car.speed * 3.6).toFixed(0)}`);
  }
  if (race.racers.every((r: any) => r.finished)) break;
}
const fin = race.racers.filter((r: any) => r.finished).map((r: any) => r.finishMs / 1000).sort((a: number, b: number) => a - b);
const best = race.racers.filter((r: any) => r.ai && r.finished).map((r: any) => r.finishMs / 1000).sort((a: number, b: number) => a - b)[0];
console.log(`${route} car ${carId} gates ${gates} free ${free} eff ${eff} ppace ${ap.pace} seed ${process.env.SEED ?? 7}`);
for (const r of [...race.racers].sort((a: any, b: any) => (a.finished ? a.finishMs : 1e9) - (b.finished ? b.finishMs : 1e9))) {
  const st = stats.get(r.id)!;
  console.log(`  ${r.id.padEnd(8)} ${(r.car.def?.id ?? '').padEnd(10)} ${r.finished ? (r.finishMs / 1000).toFixed(2) + ' s' : 'DNF'}  glides ${st.glides.join(',') || '-'}  edge ${st.edge.toFixed(1)} m (s ${st.edgeS.toFixed(0)})  jumps ${st.respawns}  | ${split.get(r.id)!.join(' · ')}`);
}
if (player.finished && best) console.log(`  player margin over best rival: ${(best - player.finishMs / 1000).toFixed(2)} s (${(((best - player.finishMs / 1000) / best) * 100).toFixed(1)} %)`);
console.log(log.join('\n'));
