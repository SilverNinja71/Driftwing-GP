// Scratch (GAMEPLAY.md): the Volo della Dogana's landing with the contract's flight steering.
// A test pilot drives Laguna d'Oro to the gate; during the glide a steer schedule replaces its input.
// Logs the landing: align (deg), vy, lateral, clean/perfect, and Ring B (t 0.6, lat -7, r 3.5).
import { Track } from './src/world/track';
import { laguna } from './src/world/vroutes';
import { Race } from './src/game/race';
import { CAR_BY_ID } from './src/car/carDefs';
import { defaultCarSetup } from './src/core/save';
import { AIDriver, PILOT } from './src/game/ai';
import { DT } from './src/car/physics';
import { mulberry32 } from './src/core/rng';

type Sched = (t: number) => number;
const track = new Track(laguna());
const g = track.gates[0];
const ux = (g.target[0] - g.start[0]) / g.span, uz = (g.target[2] - g.start[2]) / g.span;
const ring = { x: -304.2, y: 10.3, z: 144.3 };
function run(name: string, sched: Sched, flight: any = {}) {
  (globalThis as any).__FLIGHT = { steer: 0.30, correct: 0.05, correctMax: 0.4, corridor: 10, flare: 0, ...flight };
  Math.random = mulberry32(7);
  const def: any = { id: 'v', name: 'v', type: 'circuit', route: 'venice-laguna', laps: 1, sweep: { from: 18, to: 18.5 }, classes: ['A', 'B', 'C', 'S'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
  const race = new Race(def, track);
  const player = race.addRacer('player', 'You', CAR_BY_ID['albatross'], defaultCarSetup(), '#fff', null, 0);
  (player.car as any).tag = 'player';
  const ap = new AIDriver(player.car, track, { ...PILOT, drift: 0 });
  ap.useGates = true;
  const orig = ap.update.bind(ap);
  ap.update = (dt: number, o: any, gs?: number) => { const i = orig(dt, o, gs); if (player.car.glideGate) { i.steer = sched(player.car.glideT); i.brake = 0; } return i; };
  race.autopilot = ap; player.car.holoSolid = false;
  let land: any = null, launch = 0, ringMiss: string = '-', lastT = 0;
  (globalThis as any).__LAND = (l: any) => { if (l.id === 'player' && !land) land = l; };
  const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  let minLat = 0, maxLat = 0;
  for (let n = 0; n < 140 / DT && !land; n++) {
    race.meter = 1;
    race.step(idle);
    const c = player.car;
    if (c.glideGate && !launch) { if (flight.lipSpeed) { const k = flight.lipSpeed / c.speed; c.vx *= k; c.vz *= k; } launch = c.speed; }
    if (c.glideGate) {
      const px = c.x - g.start[0], pz = c.z - g.start[2];
      const lat = -(px * uz - pz * ux);
      minLat = Math.min(minLat, lat); maxLat = Math.max(maxLat, lat);
      if (lastT < 0.6 && c.glideT >= 0.6) {
        const d = Math.hypot(c.x - ring.x, c.y - ring.y, c.z - ring.z);
        ringMiss = `${d.toFixed(1)} m (lat ${lat.toFixed(1)}, y ${c.y.toFixed(1)})${d <= 3.5 ? ' HIT' : ''}`;
      }
      lastT = c.glideT;
    }
  }
  if (!land) { console.log(`${name}: no landing`); return; }
  const alignDeg = (land.align * 180) / Math.PI;
  const grade = land.late ? 'RESCUED' : land.onAsphalt && land.align < 0.12 && land.vy > -5 ? 'PERFECT' : land.onAsphalt && land.align < 0.35 && land.vy > -9 ? 'clean' : 'rough';
  console.log(`${name.padEnd(34)} launch ${(launch * 3.6).toFixed(0)} km/h, lands t ${land.t.toFixed(3)} after ${land.time.toFixed(2)} s, align ${alignDeg.toFixed(1)} deg, vy ${land.vy.toFixed(1)}, road lat ${land.lat.toFixed(1)}, line lat ${minLat.toFixed(1)}..${maxLat.toFixed(1)}, ring B ${ringMiss} -> ${grade}`);
}
const step = (a: number, b: number, v: number): Sched => (t) => (t >= a && t < b ? v : 0);
// flight4: the proposed landLat (the Volo's target moved north of the Molo's centre), with flares 0 / 0.7 / 1
const RUNS: [string, (t: number) => number][] = [['passive', () => 0], ['right from 0.8', step(0.8, 9, 1)], ['right from 0.85', step(0.85, 9, 1)],
  ['right from 0.9', step(0.9, 9, 1)], ['right from 0.95', step(0.95, 9, 1)], ['ring B, right from 0.85', (t) => (t >= 0.3 && t < 0.6 ? -1 : t >= 0.85 ? 1 : 0)],
  ['ring B, right from 0.9', (t) => (t >= 0.3 && t < 0.6 ? -1 : t >= 0.9 ? 1 : 0)], ['ring B only', step(0.3, 0.6, -1)], ['full right from 0.6', step(0.6, 9, 1)], ['full left from 0.6', step(0.6, 9, -1)]];
for (const ll of [Number(process.env.LANDLAT ?? 0)]) for (const k of [0, 0.7, 1]) {
  (globalThis as any).__LANDLAT = ll;
  for (const [n, f] of RUNS) run(`landLat ${ll}, flare ${k}: ${n}`, f, { corridor: 'contract', flare: k });
}
