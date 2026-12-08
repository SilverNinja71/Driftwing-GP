// Critic: does the Sundown Mail reach the player's screen during the leap? Runs the real race (player on
// autopilot, gates on), drives the train by CITY.md §9.6's rule from the focus car, and measures where the
// train sits in the chase camera's frame (camera.ts: fov 60 + 0.15 x min(speed m/s, 90) + 9 while gliding).
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { CARS, CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';
import { RAILWAY } from './wwTerrain';
import { sundown } from './routes-real';

// the rail with LANDMARKS P1's points, metres along it from x +100
const rail = RAILWAY.flatMap((p) => p.x === -1572 ? [{ ...p, kind: 'grade' }, { x: -1596, z: -510, y: 150.5, kind: 'trestle' }] : p.x === -1742 ? [{ x: -1708, z: -510, y: 150.5, kind: 'grade' }, p] : [p]);
const cum: number[] = [0];
for (let i = 1; i < rail.length; i++) cum.push(cum[i - 1] + Math.hypot(rail[i].x - rail[i - 1].x, rail[i].z - rail[i - 1].z));
const at0 = (() => { for (let i = 1; i < rail.length; i++) if (rail[i].x <= 100) { const f = (rail[i - 1].x - 100) / (rail[i - 1].x - rail[i].x); return cum[i - 1] + f * (cum[i] - cum[i - 1]); } return 0; })();
const railAt = (m: number) => { const L = m + at0; for (let i = 1; i < rail.length; i++) if (cum[i] >= L) { const f = (L - cum[i - 1]) / (cum[i] - cum[i - 1]); return { x: rail[i - 1].x + f * (rail[i].x - rail[i - 1].x), z: rail[i - 1].z + f * (rail[i].z - rail[i - 1].z), y: rail[i - 1].y + f * (rail[i].y - rail[i - 1].y) }; } return rail[rail.length - 1]; };

const TABLES: Record<string, [number, number][]> = {
  design: [[0, 0], [300, 170], [870, 720], [2080, 1770], [2484, 1950], [3976, 2800]],
  ahead: [[0, 0], [300, 170], [870, 720], [1966, 1700], [2080, 1815], [2484, 1950], [3976, 2800]],
  tuned: [[0, 0], [300, 230], [870, 745], [1966, 1700], [2080, 1815], [2484, 1990], [3976, 2800]],
};
const lerpTable = (tab: [number, number][], p: number) => { if (p <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (p <= tab[i][0]) { const f = (p - tab[i - 1][0]) / (tab[i][0] - tab[i - 1][0]); return tab[i - 1][1] + f * (tab[i][1] - tab[i - 1][1]); } return tab[tab.length - 1][1]; };

const track = new Track(sundown());
const gate = track.gates[0];
const skill = Number(process.argv[2] ?? 1);
const CAP = Number(process.env.CAP ?? 36), ACC = Number(process.env.ACC ?? 2.2), BRK = Number(process.env.BRK ?? 1.5);
const ONLY = process.env.TABLE;
for (const [name, tab] of Object.entries(TABLES)) for (const rule of ['road', 'glide-line'] as const) {
  if (ONLY && name !== ONLY) continue;
  if (process.env.RULE && rule !== process.env.RULE) continue;
  const def = { id: 'test', name: 'Test', type: 'sprint', route: track.def.id, laps: 1, sweep: { from: 18.55, to: 19.15 }, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' } as unknown as EventDef;
  const race = new Race(def, track);
  race.addRacer('player', 'You', CAR_BY_ID.albatross, undefined, '#d9342b', null, 5);
  for (let k = 0; k < 5; k++) race.addRacer('r' + k, 'r' + k, CARS[k % CARS.length], undefined, '#888', { id: 'r' + k, name: 'r' + k, skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
  const pilot = new AIDriver(race.player.car, track, skill < 1 ? { ...PILOT, skill } as typeof PILOT : PILOT);
  pilot.useGates = true; race.player.car.holoSolid = false; race.autopilot = pilot;
  const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  let pos = 0, v = 0, gliding = false, glideT0 = 0, inFrame169 = 0, inFrame43 = 0, glideTime = 0, lastT = 0;
  const lines: string[] = [];
  const marks = new Set<number>();
  const ax = gate.start[0], az = gate.start[2], dx = gate.target[0] - ax, dz = gate.target[2] - az, l2 = dx * dx + dz * dz;
  while (race.state !== 'finished' && race.time < 200) {
    race.meter = 1;
    race.step(noInput);
    const dt = race.time - lastT; lastT = race.time;
    for (const e of race.events) { if (e.type === 'glideStart') { gliding = true; glideT0 = race.time; } if (e.type === 'glideEnd') gliding = false; }
    const c = race.player.car;
    // the focus's progress p: the road's nearest sample, or (proposed) the glide line's t while over the gorge
    let p = track.sAt(track.nearestGlobal(c.x, c.z));
    const t = ((c.x - ax) * dx + (c.z - az) * dz) / l2;
    const off = Math.hypot(c.x - (ax + dx * t), c.z - (az + dz * t));
    if (rule === 'glide-line' && t > 0 && t < 1 && off < 12 && c.y > track.y[track.nearestGlobal(c.x, c.z)] + 3) p = track.sAt(gate.launch) + t * (track.sAt(gate.land) - track.sAt(gate.launch));
    const target = lerpTable(tab, p);
    // the driver: fixed steps, 36 m/s, +2.2 / -1.5 m/s^2
    const want = Math.max(-CAP, Math.min(CAP, (target - pos) * 0.8));
    v = want > v ? Math.min(want, v + ACC * dt) : Math.max(want, v - BRK * dt);
    if (v < 0) v = 0;
    pos += v * dt;
    for (const m of [300, 870, 1500, 2080, 2484]) if (p >= m && !marks.has(m) && p < m + 60) { marks.add(m); lines.push(`    p ${m} at ${race.time.toFixed(1)} s: target ${target.toFixed(0)}, train ${pos.toFixed(0)} (${(pos - target).toFixed(0)} m), ${v.toFixed(1)} m/s`); }
    if (race.time > 40 && race.time < 75) {
      const loco = railAt(pos), tail = railAt(pos - 66);
      const fwd = { x: Math.sin(c.heading), z: Math.cos(c.heading) };
      const ang = (q: { x: number; z: number }) => { const rx = q.x - c.x, rz = q.z - c.z; return (Math.atan2(fwd.x * rz - fwd.z * rx, fwd.x * rx + fwd.z * rz) * 180) / Math.PI; };
      const vf = 60 + 0.15 * Math.min(c.speed, 90) + (gliding ? 9 : 0);
      const h169 = (Math.atan(Math.tan(((vf / 2) * Math.PI) / 180) * 16 / 9) * 180) / Math.PI, h43 = (Math.atan(Math.tan(((vf / 2) * Math.PI) / 180) * 4 / 3) * 180) / Math.PI;
      const a = ang(loco);
      if (gliding) { glideTime += dt; if (Math.abs(a) < h169) inFrame169 += dt; if (Math.abs(a) < h43) inFrame43 += dt; }
      if (gliding && Math.floor((race.time - glideT0) / 0.5) !== Math.floor((race.time - glideT0 - dt) / 0.5)) lines.push(`    glide +${(race.time - glideT0).toFixed(1)} s: p ${p.toFixed(0)}, loco ${a.toFixed(0)}° (half fov ${h169.toFixed(0)}° / ${h43.toFixed(0)}°), tail ${ang(tail).toFixed(0)}°, loco ahead ${(Math.cos((a * Math.PI) / 180) * Math.hypot(loco.x - c.x, loco.z - c.z)).toFixed(0)} m, train ${v.toFixed(1)} m/s`);
    }
  }
  console.log(`cap ${CAP} m/s, +${ACC}/-${BRK} m/s2, table ${name}, p from ${rule}, pilot skill ${skill}: finish ${race.time.toFixed(1)} s; loco in frame ${inFrame169.toFixed(1)} s (16:9) / ${inFrame43.toFixed(1)} s (4:3) of a ${glideTime.toFixed(1)} s glide`);
  for (const l of lines) console.log(l);
}
