// Career-tier race sims on the Amazon routes with open edges: race 4+ pace (gameplay B3), the
// real rival styles, weather keys (wet grip), the pilot autopilot in the albatross taking gates.
// No boost, ramps or rings (the sim copy predates the contract). Counts respawns per racer.
// npx tsx race.ts <sprint|circuit> <laps> <weather> <eff> <seed> [rivals,comma]
(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { CAR_BY_ID } from '../sim/src/car/carDefs';
import { Race, type EventDef } from '../sim/src/game/race';
import { AIDriver, PILOT, type AIStyle } from '../sim/src/game/ai';
import { RIVAL_BY_ID, rivalCar } from '../sim/src/game/roster';
import { defaultCarSetup } from '../sim/src/core/save';
import { mulberry32 } from '../sim/src/core/rng';
import { DT } from '../sim/src/car/physics';
import { sprint, circuit } from '../sim/routesAmazon';

type K = { t: number; wet: number; rain: number; cloud: number; fog: number };
export const W: Record<string, K[]> = {
  dry: [{ t: 0, wet: 0, rain: 0, cloud: 0.35, fog: 0.1 }],
  HUMID_HAZE: [{ t: 0, wet: 0, rain: 0, cloud: 0.35, fog: 0.12 }, { t: 0.7, wet: 0, rain: 0, cloud: 0.4, fog: 0.18 }, { t: 1, wet: 0.05, rain: 0, cloud: 0.45, fog: 0.3 }],
  RIVER_MIST: [{ t: 0, wet: 0.3, rain: 0, cloud: 0.5, fog: 0.8 }, { t: 0.55, wet: 0.2, rain: 0, cloud: 0.4, fog: 0.35 }, { t: 1, wet: 0.1, rain: 0, cloud: 0.3, fog: 0.1 }],
  TROPICAL_DOWNPOUR: [{ t: 0, wet: 0.1, rain: 0, cloud: 0.6, fog: 0.05 }, { t: 0.2, wet: 0.5, rain: 1, cloud: 1, fog: 0.3 }, { t: 0.55, wet: 1, rain: 0.9, cloud: 1, fog: 0.35 }, { t: 0.8, wet: 0.8, rain: 0.2, cloud: 0.7, fog: 0.2 }, { t: 1, wet: 0.6, rain: 0, cloud: 0.45, fog: 0.25 }],
  CLOUDBURST: [
    { t: 0, wet: 0.05, rain: 0, cloud: 0.65, fog: 0.06 },
    { t: 0.24, wet: 0.2, rain: 0.35, cloud: 0.95, fog: 0.15 },
    { t: 0.3, wet: 0.65, rain: 1, cloud: 1, fog: 0.32 },
    { t: 0.46, wet: 1, rain: 1, cloud: 1, fog: 0.35 },
    { t: 0.5, wet: 1, rain: 0.35, cloud: 0.85, fog: 0.3 },
    { t: 0.58, wet: 0.9, rain: 0, cloud: 0.55, fog: 0.22 },
    { t: 0.8, wet: 0.7, rain: 0, cloud: 0.45, fog: 0.2 },
    { t: 1, wet: 0.5, rain: 0, cloud: 0.4, fog: 0.15 },
  ],
  NIGHT_SHOWER: [{ t: 0, wet: 0.3, rain: 0.4, cloud: 0.8, fog: 0.15 }, { t: 0.5, wet: 0.7, rain: 0.7, cloud: 0.9, fog: 0.2 }, { t: 1, wet: 0.6, rain: 0.1, cloud: 0.6, fog: 0.25 }],
  WET: [{ t: 0, wet: 1, rain: 1, cloud: 1, fog: 0.3 }],
  FIREFLY_NIGHT: [{ t: 0, wet: 0, rain: 0, cloud: 0.3, fog: 0.08 }, { t: 0.55, wet: 0.05, rain: 0, cloud: 0.25, fog: 0.2 }, { t: 1, wet: 0.15, rain: 0, cloud: 0.2, fog: 0.4 }],
};
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
// Proposal test: open-edge caution for AIDriver. Within 10 m of a 'none' edge the driver keeps
// `CAUTION` m more from the asphalt edge and never flicks the handbrake. Off by default.
let CAUTION = Number(process.env.CAUTION ?? 0);
const EDGE_RESCUE = process.env.RESCUE === '1';
export let RESCUES = 0;
const COURTESY = process.env.COURTESY === '1';
let RACE: any = null;
export function setCaution(m: number) { CAUTION = m; }
const AP = AIDriver.prototype as any;
const masks = new WeakMap<object, Uint8Array>();
function openMask(t: any): Uint8Array {
  let m = masks.get(t);
  if (m) return m;
  m = new Uint8Array(t.n);
  const r = Math.round(10 / t.ds);
  for (let i = 0; i < t.n; i++) if (t.barrierAt(i) === 'none') for (let d = -r; d <= r; d++) { const j = i + d; if (j >= 0 && j < t.n) m[j] = 1; }
  masks.set(t, m);
  return m;
}
AP.yieldGate = -1;
const origPathOff = AP.pathOff;
AP.pathOff = function (k: number) {
  let off = origPathOff.call(this, k);
  if (this.yieldGate >= 0) {
    // gate courtesy: a rival near a player who has the gate open keeps 2 m to the far side of centre
    const t = this.track, g = t.gates[this.yieldGate];
    const toLip = t.forward(k, g.launch) * t.ds;
    if (toLip >= -10 && toLip < 160 && off * g.side > -2) off = -2 * g.side;
  }
  if (CAUTION <= 0 || !openMask(this.track)[k]) return off;
  const lim = Math.max(0.5, this.track.halfW[k] - 1.6 - CAUTION);
  return Math.max(-lim, Math.min(lim, off));
};
const origUpdate = AP.update;
AP.update = function (dt: number, others: unknown, grip?: number) {
  this.yieldGate = -1;
  if (COURTESY && RACE && this !== RACE.autopilot && this.gateTarget < 0 && !RACE.player.finished) {
    const t = this.track, pc = RACE.player.car;
    for (let gi = 0; gi < t.gates.length; gi++) {
      if (!RACE.gateLatched[gi]) continue;
      const g = t.gates[gi];
      const pTo = t.forward(pc.index, g.launch) * t.ds, mTo = t.forward(this.car.index, g.launch) * t.ds;
      if (pTo >= 0 && pTo < 200 && mTo >= -5 && mTo < 220 && Math.abs(mTo - pTo) < 45) { this.yieldGate = gi; break; }
    }
  }
  const inp = origUpdate.call(this, dt, others, grip);
  if (CAUTION > 0) {
    const t = this.track, m = openMask(t), car = this.car, i = car.index;
    const ahead = t.raceIdx(i + Math.round(30 / t.ds)), far = t.raceIdx(i + Math.round(70 / t.ds));
    // no handbrake flicks within 70 m of an open edge (a slide there has nowhere to go)
    if (m[i] || m[ahead] || m[far]) { this.flick = 0; inp.handbrake = false; }
    // edge rescue: heading for an open edge within 0.7 s, lift and brake (a slower car can steer harder)
    if (EDGE_RESCUE && (m[i] || m[ahead])) {
      let he = car.heading - Math.atan2(t.tx[i], t.tz[i]);
      while (he > Math.PI) he -= 2 * Math.PI; while (he < -Math.PI) he += 2 * Math.PI;
      const pl = car.lat - car.speed * Math.sin(he) * 0.7, edge = t.halfW[i] - 0.3;
      if (Math.abs(pl) > edge && Math.abs(pl) > Math.abs(car.lat)) {
        inp.throttle = 0; inp.brake = Math.min(1, Math.max(0.3, 0.3 + (Math.abs(pl) - edge) * 0.3));
        RESCUES++;
      }
    }
  }
  return inp;
};

const up = (s: AIStyle): AIStyle => ({ ...s, skill: Math.min(1, s.skill + 0.05), consistency: Math.min(1, s.consistency + 0.1), line: Math.min(1, s.line + 0.05) });

export function run(route: string, laps: number, weather: string, eff: number, seed: number, rivals: string[], gates = true, freeGates = true, gap = 8, open = false) {
  Math.random = mulberry32(seed);
  const track = new Track(route === 'circuit' ? circuit() : sprint());
  (track as any).computeWalls(); // the sim's open-edge patch reads barrierAt() before raceEnd is set: rebuild so 'none' is really open
  const def = { id: 'amazon-test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route: track.def.id, laps, sweep: { from: 17, to: 20, weather: W[weather] }, classes: ['D', 'C', 'B', 'A'], rivals, targets: [0, 0, 0, 0], reward: 0, blurb: '' } as unknown as EventDef;
  const race = new Race(def, track);
  (race as any).difficulty = 'hard';
  RACE = race; // gameplay B3: race 4+ rivals have airWill 1 (rivalMayGlide)
  rivals.forEach((id, k) => {
    const r = RIVAL_BY_ID[id];
    const style = eff > 0 ? up(r.style) : r.style;
    const racer = race.addRacer(r.id, r.short, CAR_BY_ID[rivalCar(r, def.classes, CAR_BY_ID.albatross.cls)], defaultCarSetup(r.colour), r.colour, style, k);
    if (eff > 0) { const P = eff / lerp(0.8, 0.975, style.skill); Object.defineProperty(racer.ai!, 'pace', { get: () => P, set: () => {} }); }
  });
  const player = race.addRacer('player', 'You', CAR_BY_ID.albatross, defaultCarSetup(), '#fff', null, rivals.length);
  const pilot = new AIDriver(player.car, track, PILOT);
  pilot.useGates = gates;
  race.autopilot = pilot;
  player.car.holoSolid = false;
  const resp: Record<string, string[]> = {};
  const orig = race.respawn.bind(race);
  race.respawn = (r: any) => { (resp[r.name] ??= []).push(`${Math.round(track.sAt(r.lastIndex))}${r.car.events?.splash ? 's' : ''}`); orig(r); };
  if (open) (race as any).playerBlocks = () => false; // proposal: free gates need no player priority
  let lastAssign = -Infinity;
  const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  const glides: Record<string, number> = {};
  const was = new Map<string, boolean>();
  for (let n = 0; n < 1200 / DT; n++) {
    if (gates) { race.meter = 1; for (const r of race.racers) if (r.ai && freeGates) (r as any).wing = 1; }
    if (open) for (const r of race.racers) {
      // proposal: any rival may take a free gate, spaced `gap` s apart (no one-at-a-time hold)
      if (!r.ai || (r as any).gate >= 0 || r.car.glideGate || r.finished) continue;
      for (let gi = 0; gi < track.gates.length; gi++) {
        const ahead = track.forward(r.car.index, track.gates[gi].launch) * track.ds;
        if (ahead >= 60 && ahead <= 170 && race.time - lastAssign >= gap) { (r as any).gate = gi; r.car.holoSolid = false; lastAssign = race.time; break; }
      }
    }
    race.step(idle);
    if (gap < 8) { const ga = (race as any).rivalGateAt as number[]; for (let gi = 0; gi < ga.length; gi++) if (race.time - ga[gi] >= gap && race.time - ga[gi] < 8) ga[gi] = race.time - 8; }
    for (const r of race.racers) { const g = !!r.car.glideGate; if (g && !was.get(r.name)) glides[r.name] = (glides[r.name] ?? 0) + 1; was.set(r.name, g); }
    if (!freeGates) for (const r of race.racers) if (r.ai) (r as any).wing = 0;
    if (race.racers.every((r) => r.finished)) break;
  }
  const rows = [...race.racers].sort((a, b) => a.position - b.position).map((r) => ({ name: r.name, car: r.car.def.id, t: r.finished ? r.finishMs / 1000 : NaN, pos: r.position, resp: resp[r.name] ?? [], glides: glides[r.name] ?? 0 }));
  const best = Math.min(...rows.filter((r) => r.name !== 'You').map((r) => r.t));
  const p = rows.find((r) => r.name === 'You')!;
  return { rows, best, player: p.t, pos: p.pos, margin: (best - p.t) / p.t, glides };
}

if (process.argv[1]?.endsWith('race.ts')) {
  const [route = 'sprint', laps = '1', weather = 'HUMID_HAZE', eff = '0.91', seed = '7', rv = 'mags,nyx,dario,celeste,rook', g = '1'] = process.argv.slice(2);
  const r = run(route, Number(laps), weather, Number(eff), Number(seed), rv.split(','), g === '1', g === '1');
  console.log(`${route} x${laps} ${weather} eff ${eff} seed ${seed}: pilot ${r.player.toFixed(1)} s P${r.pos}, best rival ${r.best.toFixed(1)} s, margin ${(r.margin * 100).toFixed(1)}%`);
  for (const x of r.rows) console.log(`  P${x.pos} ${x.name.padEnd(8)} ${x.car.padEnd(11)} ${Number.isFinite(x.t) ? x.t.toFixed(1) + ' s' : 'DNF'}  glides ${x.glides}  respawns ${x.resp.length}${x.resp.length ? ' at ' + x.resp.join(', ') : ''}`);
}
