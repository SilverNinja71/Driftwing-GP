// Critic's independent check: the BASE repo's Track, placements validators and Race (read-only imports),
// with the CITY.md route data on the re-profiled Everest routes. No rendering, no sound.
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { validateRamps, validateRings, resolveRings } from '/home/user/driftwing-gp/src/world/placements';
import { CARS, CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';
import { EVEREST_ROUTES } from '../city/everestRoutes';
import { naturalHeight } from '../city/everestTerrain';

const land: any = { height: naturalHeight, biome: () => 'snow', trees: () => 0, noise: () => 0, seaLevel: null, waters: [], waterAt: () => null, fine: () => false, ground: () => {} };
const extra: Record<string, any> = {
  windhorse: {
    id: 'everest-windhorse', city: 'everest', land, checkpointSpacing: 350,
    barrierZones: [{ from: 1016, to: 1430, kind: 'wood' }, { from: 3254, to: 3656, kind: 'concrete' }],
    driftZones: [{ from: 652, to: 936, name: 'The Yak Bends' }, { from: 2480, to: 3060, name: 'The Stairs' }, { from: 3324, to: 3610, name: 'The Cathedral S' }],
    ramps: [{ s: 1316, kind: 'kicker', style: 'planks' }, { s: 1484, kind: 'kicker', style: 'earth' }],
    rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }],
    crowds: [{ s: 1124, side: 0, size: 0.8 }, { x: 220.1, z: -1289.4, size: 0.6 }],
  },
  basecamp: {
    id: 'everest-basecamp', city: 'everest', land, checkpointSpacing: 360,
    ramps: [{ s: 596, kind: 'kicker', style: 'earth' }],
    rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }],
    crowds: [{ s: 150, side: 0, size: 1 }, { x: 99.4, z: -1216.1, size: 0.8 }, { x: 220.1, z: -1289.4, size: 0.6 }],
  },
};
const mode = process.argv[2] ?? 'stats';
for (const key of ['windhorse', 'basecamp']) {
  const base = EVEREST_ROUTES[key]();
  const def: any = { ...base, ...extra[key] };
  if (key === 'basecamp') def.wingGates = base.wingGates?.map((g: any) => ({ ...g, minSpeed: 22 }));
  const t: any = new Track(def);
  if (mode === 'stats') {
    const n = t.n ?? t.x.length;
    let maxG = 0, maxGs = 0, minR = 1e9, minRs = 0;
    for (let i = 0; i < n - 1; i++) {
      const g = Math.abs((t.y[i + 1] - t.y[i]) / t.ds); if (g > maxG) { maxG = g; maxGs = i * t.ds; }
      const c = Math.abs(t.curv?.[i] ?? 0); if (c > 0 && 1 / c < minR) { minR = 1 / c; minRs = i * t.ds; }
    }
    console.log(`== ${def.id}: length ${t.length?.toFixed?.(1)} m, ds ${t.ds}, samples ${n}, max grade ${(maxG * 100).toFixed(2)} % at s ${maxGs.toFixed(0)}, min radius ${minR.toFixed(1)} m at s ${minRs.toFixed(0)}`);
    console.log(`   checkpoints: ${(t.checkpoints ?? []).map((i: number) => Math.round(i * t.ds)).join(', ')}`);
    for (const [k, g] of (t.gates ?? []).entries()) console.log(`   gate ${k}: span ${g.span.toFixed(1)} m, apex ${g.apex.toFixed(1)} m, minSpeed ${(g.minSpeed * 3.6).toFixed(0)} km/h, lip y ${g.start[1].toFixed(1)}, target y ${g.target[1].toFixed(1)}`);
    console.log(`   validateRamps: ${validateRamps(t).join(' / ') || 'PASS'}`);
    console.log(`   validateRings: ${validateRings(t).join(' / ') || 'PASS'}`);
    resolveRings(t).forEach((r: any, k: number) => r && console.log(`   ring ${k}: (${r.x.toFixed(1)}, ${r.y.toFixed(1)}, ${r.z.toFixed(1)})`));
  } else {
    const carId = process.argv[3] ?? 'albatross';
    const seedSkill = Number(process.argv[4] ?? 0);
    const ev: EventDef = { id: 'test', name: 'Test', type: t.closed ? 'circuit' : 'sprint', route: def.id, laps: t.closed ? 2 : 1, sweep: { from: 17, to: 20 } as any, classes: ['A'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' };
    const race: any = new Race(ev, t);
    race.addRacer('player', 'You', CAR_BY_ID[carId], undefined, '#d9342b', null, 5);
    const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
    for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], CARS[(k + seedSkill) % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 }, k);
    const pilot = new AIDriver(race.player.car, t, PILOT); pilot.useGates = true;
    race.player.car.holoSolid = false; race.autopilot = pilot;
    const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
    let respawns = 0; const glides: string[] = []; const speeds: number[] = []; let slow = 0, steps = 0, nextMark = 0;
    while (race.state !== 'finished' && race.time < 900) {
      race.meter = 1; race.step(noInput); steps++;
      const v = race.player.car.speed * 3.6; if (race.state === 'racing' && v < 80) slow++;
      if (race.player.progress >= nextMark) { speeds.push(Math.round(v)); nextMark += 250; }
      for (const e of race.events as any[]) {
        if (e.type === 'glideStart' || e.type === 'glideEnd') glides.push(`${race.time.toFixed(1)}s ${e.type} @${race.player.progress.toFixed(0)}`);
        if (e.type === 'respawn') respawns++;
      }
    }
    console.log(`== ${def.id} ${carId}: finish ${race.time.toFixed(1)} s, P${race.player.position}, player respawns ${respawns}, glides: ${glides.join('; ')}`);
    console.log(`   speed every 250 m (km/h): ${speeds.join(' ')}`);
    for (const r of [...race.racers].sort((a: any, b: any) => a.position - b.position)) console.log(`   P${r.position} ${r.name.padEnd(8)} ${r.car.def.name.padEnd(10)} ${r.finished ? (r.finishMs / 1000).toFixed(1) + ' s' : 'running ' + r.progress.toFixed(0) + ' m'}`);
  }
}
