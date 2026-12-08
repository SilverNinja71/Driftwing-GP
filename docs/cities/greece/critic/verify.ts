// Critic's check of CITY.md section 5 on the REAL engine (read-only imports from the repository):
// the land of section 4.1, the frozen points and PLACEMENTS of sections 5.1 and 5.3, the engine's
// Track, the contract's validators, and 6-car autopilot races with the engine's Race and AIDriver.
// usage (from this folder): /home/user/driftwing-gp/node_modules/.bin/tsx verify.ts [grades|race|shared]
// (no argument: the section 5.5 numbers). In the repository, point the absolute imports at its src/.
import { PLATFORMS, naturalHeight } from '../tools/greece-region';
import { Track, glideShape, type RouteDef } from '/home/user/driftwing-gp/src/world/track';
import { validateRamps, validateRings, resolveRings, rampFlightZones, nominalFlight, type RampSite, type RingSite, type CrowdSite } from '/home/user/driftwing-gp/src/world/placements';
import { Race, type EventDef } from '/home/user/driftwing-gp/src/game/race';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';
import { CARS, CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { smoothstep, lerp } from '/home/user/driftwing-gp/src/core/math';
import { Vehicle, DT } from '/home/user/driftwing-gp/src/car/physics';
import { GLIDE } from '/home/user/driftwing-gp/src/world/track';

PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 };
const DIG = { x: 300, z: 304, w: 60, d: 40, y: 28, blend: 3 };
const height = (x: number, z: number) => {
  const h = naturalHeight(x, z);
  const out = Math.max(Math.abs(x - DIG.x) - DIG.w / 2, Math.abs(z - DIG.z) - DIG.d / 2);
  return lerp(h, Math.min(h, DIG.y), smoothstep(DIG.blend, 0, out));
};
const GREECE_LAND: any = { height, seaLevel: 0, waters: [], waterAt: () => null };
const P = (x: number, z: number, y?: number) => (y === undefined ? { x, z } : { x, z, y });

const PLACEMENTS: Record<string, { ramps: RampSite[]; rings: RingSite[]; crowds: CrowdSite[] }> = {
  'greece-helios': {
    ramps: [
      { s: 470, kind: 'kicker', len: 14, h: 1.4, style: 'stone' },
      { s: 2410, kind: 'kicker', len: 16, h: 1.6, style: 'stone' },
    ],
    rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }],
    crowds: [{ s: 52, side: 1, size: 3 }],
  },
  'greece-akropolis': {
    ramps: [{ s: 1982, kind: 'kicker', len: 14, h: 1.3, style: 'planks' }],
    rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.55 }],
    crowds: [{ s: 22, side: 1, size: 3 }],
  },
};

const heliosRun = (): RouteDef => ({
  id: 'greece-helios', name: 'Helios Run', area: 'Helionisos: caldera rim', city: 'greece',
  land: GREECE_LAND, theme: 'cliff', closed: false,
  points: [
    P(70, 268), P(40, 268), P(-40, 266), P(-115, 262), P(-185, 252), P(-245, 225), P(-284, 178), P(-300, 115),
    P(-304, 50), P(-312, -12), P(-338, -70, 6.0), P(-385, -118, 4.6), P(-440, -155, 9.2), P(-495, -185, 10.8),
    P(-554, -207, 12.0), P(-613, -252, 18.5), P(-672, -296, 25.1), P(-731, -341, 31.6), P(-742.6, -351, 33.1),
    P(-743.8, -366.2, 34.5), P(-733.9, -377.8, 35.7), P(-718.6, -379, 37.1), P(-645, -380, 43.7),
    P(-571, -381, 50.2), P(-497, -382, 56.8), P(-481.8, -383.2, 58.2), P(-471.8, -394.8, 59.6),
    P(-473, -410, 60.8), P(-484.6, -420, 62.3), P(-544, -465, 68.8), P(-603, -509, 75.4), P(-662, -553, 81.9),
    P(-705, -578, 85.6), P(-765, -585), P(-835, -555), P(-900, -497), P(-955, -437), P(-1005, -387),
    P(-1060, -356), P(-1140, -343), P(-1200, -333), P(-1250, -331), P(-1310, -338), P(-1380, -346), P(-1450, -343),
    P(-1500, -340, 97.6), P(-1525, -340), P(-1545, -340, 94.3), P(-1560, -352), P(-1566, -380), P(-1568, -410),
    P(-1580, -440), P(-1610, -458), P(-1650, -463), P(-1690, -458), P(-1720, -440), P(-1732, -410), P(-1734, -380),
    P(-1740, -352), P(-1755, -341), P(-1785, -338), P(-1840, -336), P(-1900, -335), P(-1950, -336, 68.6),
    P(-1994, -337, 64.6),
  ],
  width: 13, barrier: 'stone',
  wingGates: [{ launch: [-1540, -340], land: [-1765, -340] }],
  checkpointSpacing: 320, minY: 3,
  barrierZones: [
    { from: 700, to: 880, kind: 'none' }, { from: 1700, to: 2100, kind: 'wood' },
    { from: 2272, to: 2296, kind: 'none' }, { from: 2326, to: 2412, kind: 'none' },
  ],
  driftZones: [
    { from: 290, to: 370, name: 'Agora corner' }, { from: 1100, to: 1500, name: 'The Skala' },
    { from: 2680, to: 3040, name: 'Round the cove' },
  ],
  runoff: {
    stopAt: 190, barrier: 'stone',
    legs: [{ len: 30, curv: 2, grade: -0.03 }, { len: 70, curv: 8, grade: -0.05 }, { len: 90, curv: 9, grade: -0.06 }, { len: 70, curv: 4, grade: -0.04 }],
  },
  closure: { style: 'gate', extras: ['blocks'] },
  ...PLACEMENTS['greece-helios'],
} as unknown as RouteDef);

const akropolisRing = (): RouteDef => ({
  id: 'greece-akropolis', name: 'Akropolis Ring', area: 'Helionisos: Kato Poli', city: 'greece',
  land: GREECE_LAND, theme: 'city', closed: true,
  points: [
    P(40, 268), P(-40, 266), P(-115, 262), P(-180, 248), P(-222, 214, 13.2), P(-240, 150, 19.4), P(-246, 80, 25.6),
    P(-244, 25), P(-236, -8), P(-212, -38), P(-172, -48), P(-125, -42), P(-85, -32), P(-20, -24), P(50, -22),
    P(120, -22), P(172, -22), P(190, -22), P(206, -30, 55.5), P(216, -55, 53.0), P(230, -85, 50.1),
    P(258, -108, 46.8), P(300, -118, 42.9), P(340, -110, 39.1), P(368, -88, 35.9), P(380, -58), P(384, -32),
    P(396, -15), P(420, -10), P(460, -6), P(548, 16), P(604, 64), P(626, 140), P(608, 214), P(556, 258),
    P(484, 273), P(390, 271), P(250, 270), P(120, 269),
  ],
  width: 13, barrier: 'stone',
  wingGates: [{ launch: [188, -22], land: [414, -11] }],
  checkpointSpacing: 280, minY: 3,
  barrierZones: [{ from: 560, to: 700, kind: 'stone' }],
  driftZones: [
    { from: 220, to: 330, name: 'Agora corner' }, { from: 560, to: 700, name: 'Propylaia bends' },
    { from: 960, to: 1110, name: 'Lion Arches' }, { from: 1420, to: 1760, name: 'Lykeion sweep' },
  ],
  ...PLACEMENTS['greece-akropolis'],
} as unknown as RouteDef);

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const tracks: Record<string, Track> = {};
for (const make of [heliosRun, akropolisRing]) {
  const t0 = Date.now();
  const def = make(); const t = new Track(def); tracks[def.id] = t;
  const last = t.closed ? t.n : t.raceEnd;
  let gMax = 0, gMin = 0, gMaxS = 0, gMinS = 0, over10 = 0, kMax = 0, kMaxS = 0;
  for (let i = 0; i < last - 1; i++) {
    const g = (t.y[i + 1] - t.y[i]) / t.ds;
    if (g > gMax) { gMax = g; gMaxS = i * t.ds; } if (g < gMin) { gMin = g; gMinS = i * t.ds; }
    if (Math.abs(g) > 0.1) over10 += t.ds;
    if (Math.abs(t.curv[i]) > kMax) { kMax = Math.abs(t.curv[i]); kMaxS = i * t.ds; }
  }
  const spans: string[] = []; let a = -1;
  for (let i = 0; i <= t.n; i++) { const b = i < t.n && t.bridge[i]; if (b && a < 0) a = i; if (!b && a >= 0) { spans.push(`${f1(a * t.ds)}-${f1((i - 1) * t.ds)}`); a = -1; } }
  let cut = 0, cutS = 0, fill = 0, fillS = 0;
  for (let i = 0; i < last; i++) { const d = t.y[i] - height(t.x[i], t.z[i]); if (d < -cut) { cut = -d; cutS = i * t.ds; } if (d > fill && !t.bridge[i]) { fill = d; fillS = i * t.ds; } }
  console.log(`\n${def.id}: built in ${Date.now() - t0} ms; length ${f1(t.length)}; race ${f1((t.closed ? t.length : (t.finishIndex - t.startIndex) * t.ds))}; start s ${f1(t.startIndex * t.ds)} (${f1(t.x[t.startIndex])}, ${f1(t.y[t.startIndex])}, ${f1(t.z[t.startIndex])}); finish s ${f1(t.finishIndex * t.ds)} (${f1(t.x[t.finishIndex])}, ${f1(t.y[t.finishIndex])}, ${f1(t.z[t.finishIndex])})`);
  console.log(`  grade +${f2(gMax * 100)}% (s ${f1(gMaxS)}), ${f2(gMin * 100)}% (s ${f1(gMinS)}); over 10%: ${f1(over10)} m; min radius ${f1(1 / kMax)} m (s ${f1(kMaxS)}); bridges ${spans.join(', ') || 'none'}; deepest cut ${f1(cut)} (s ${f1(cutS)}), highest fill off bridges ${f1(fill)} (s ${f1(fillS)})`);
  for (const g of t.gates) console.log(`  gate: lip s ${f1(g.launch * t.ds)} land s ${f1(g.land * t.ds)} start (${g.start.map(f1).join(', ')}) target (${g.target.map(f1).join(', ')}) span ${f1(g.span)} apex ${f2(g.apex)} drop ${f1(g.start[1] - g.target[1])} bearing ${f1(Math.atan2(Math.sin(g.bearing), Math.cos(g.bearing)) * 180 / Math.PI)} (engine angle) minSpeed ${g.minSpeed}`);
  console.log('  validateRamps:', JSON.stringify(validateRamps(t)), ' validateRings:', JSON.stringify(validateRings(t)));
  console.log('  flight zones:', JSON.stringify(rampFlightZones(def)));
  for (const r of (def as any).ramps as RampSite[]) { const fl = nominalFlight(t, r); console.log(`  ramp s ${r.s} (race m ${f1(r.s - t.startIndex * t.ds)}): lip (${fl.start.map(f1).join(', ')}) lands (${fl.target.map(f1).join(', ')}) apex ${f2(fl.apex)}; to finish ${f1(t.closed ? t.length - r.s : t.finishIndex * t.ds - r.s)} m; curvature there ${f2(t.curv[Math.round(r.s / t.ds)] * 1000)}/km`); }
  resolveRings(t).forEach((p, k) => console.log(`  ring ${k}: ${p ? `(${f1(p.x)}, ${f1(p.y)}, ${f1(p.z)}) r ${p.r}` : 'null'}`));
  const st = (s: number) => f1(t.y[Math.round(s / t.ds) % t.n]);
  console.log('  stations:', (def.id === 'greece-helios' ? [470, 700, 900, 1154, 1438, 1690, 2222, 2311, 2664, 3052, 3250] : [0, 276, 414, 672, 820, 946, 1062, 1148, 1282, 1982]).map((s) => `${s}:${st(s)}`).join(' '));
}

export const TRACKS = tracks;
if (process.argv[2] === "grades") for (const t of Object.values(tracks)) { let mx = -1, mn = 1, mxs = 0, mns = 0; const last = t.closed ? t.n : t.raceEnd; for (let i = 0; i < last; i++) { if (t.grade[i] > mx) { mx = t.grade[i]; mxs = i * t.ds; } if (t.grade[i] < mn) { mn = t.grade[i]; mns = i * t.ds; } } console.log(t.def.id, "Track.grade max", (mx * 100).toFixed(2), "% at s", mxs.toFixed(0), "min", (mn * 100).toFixed(2), "% at s", mns.toFixed(0)); }
if (process.argv[2] === "race") {
  const runs: [string, number, string][] = [['greece-helios', 1, 'albatross'], ['greece-akropolis', 2, 'albatross'], ['greece-helios', 1, 'puffin'], ['greece-akropolis', 2, 'puffin']];
  for (const [route, laps, car] of runs) for (const gates of [true, false]) {
    const track = tracks[route];
    const def: EventDef = { id: 'test', name: 'Test', type: track.closed ? 'circuit' : 'sprint', route, laps, sweep: { from: 17, to: 20 }, classes: ['A', 'B', 'C', 'D'], rivals: [], targets: [0, 0, 0, 0], reward: 0, blurb: '' } as EventDef;
    const race = new Race(def, track);
    race.addRacer('player', 'You', CAR_BY_ID[car], undefined, '#d9342b', null, 5);
    const names = ['Rook', 'Celeste', 'Dario', 'Nyx', 'Mags'];
    for (let k = 0; k < 5; k++) race.addRacer(names[k], names[k], CARS[(k + 2) % CARS.length], undefined, '#888', { id: names[k], name: names[k], skill: 0.6 + k * 0.08, aggression: 0.5, line: 0.9, consistency: 0.9, drift: 0.5 } as any, k);
    const pilot = new AIDriver(race.player.car, track, PILOT);
    pilot.useGates = gates; race.player.car.holoSolid = false; race.autopilot = pilot;
    const resp: Record<string, number> = {}; const orig = race.respawn.bind(race);
    (race as any).respawn = (r: any) => { resp[r.name] = (resp[r.name] ?? 0) + 1; orig(r); };
    const noInput = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false } as any;
    let glides = 0, launches: string[] = [], impacts = 0, hard = 0;
    const t0 = Date.now();
    while (race.state !== 'finished' && race.time < 400) {
      if (gates) race.meter = 1;
      race.step(noInput);
      for (const e of race.events as any[]) {
        if (e.type === 'glideStart') glides++;
        if (e.type === 'launch') launches.push(`${e.racer}:${e.via}`);
        if (e.type === 'impact') { impacts++; if (e.speed > 8) hard++; }
      }
    }
    const rs = [...race.racers].sort((a, b) => a.position - b.position);
    console.log(`\n${route} ${laps} lap(s), player ${car}, gates ${gates ? 'on' : 'off'}: ${race.state} at ${race.time.toFixed(1)} s (${Date.now() - t0} ms); player P${race.player.position}; player glides ${glides}; launches ${launches.length}; impacts ${impacts} (hard ${hard}); respawns ${JSON.stringify(resp)}`);
    console.log('  ' + rs.map((r) => `P${r.position} ${r.name} ${r.car.def.id} ${r.finished ? (r.finishMs / 1000).toFixed(1) + 's' : 'DNF ' + r.progress.toFixed(0) + 'm'}`).join(' | '));
  }
}

if (process.argv[2] === 'shared') {
  // ports of tests/routes.test.ts (wing gates) and a look at Helios' run-off, on the Greek tracks
  for (const t of Object.values(tracks)) {
    for (const [gi, g] of t.gates.entries()) {
      const road = t.forward(g.launch, g.land) * t.ds;
      const startIn = t.inShortcut(t.startIndex), cpIn = t.checkpoints.filter((c) => t.inShortcut(c)).length;
      console.log(`${t.def.id} gate ${gi}: road around ${f1(road)} > ${f1(g.span * 1.15)}? ${road > g.span * 1.15}; span 120-230? ${g.span > 120 && g.span < 230}; apex<=max ${g.apex <= GLIDE.maxApex}; kicker before lip ${t.forward(g.kickFrom, g.launch) > 0}; start in shortcut ${startIn}; checkpoints in shortcut ${cpIn}`);
      const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false } as any;
      const gap = g.gaps[1];
      const car = new Vehicle(CAR_BY_ID.albatross, t);
      car.placeOnRoad(Math.round((gap.from + gap.to) / 2), 0, 25);
      car.heading -= gap.side * 0.87; car.vx = Math.sin(car.heading) * 25; car.vz = Math.cos(car.heading) * 25;
      let widest = 0;
      for (let k = 0; k < 240; k++) { car.step(idle); widest = Math.max(widest, car.lat * gap.side - t.wallOffset(car.index)); }
      console.log(`  landing gap: widest past the edge ${f2(widest)} m (< 1.5)`);
      const c2 = new Vehicle(CAR_BY_ID.albatross, t);
      c2.placeOnRoad(g.launch, g.side * (g.latIn + g.latOut) * 0.5, 34); c2.startGlide(gi);
      const ai = new AIDriver(c2, t, { ...PILOT, drift: 0 } as any);
      let open = 0, landed = -1, end = 0;
      for (let k = 0; k < 20 / DT && (landed < 0 || k - landed < 1 / DT); k++) {
        const gliding = !!c2.glideGate; c2.step(ai.update(DT, [c2], 1));
        if (gliding) open = Math.max(open, c2.wingDeploy);
        if (gliding && !c2.glideGate) [landed, end] = [k, c2.events.glideEnd];
      }
      console.log(`  glide: wings opened ${open}, landed at step ${landed}, end ${end} (3 = rescue), wings a second later ${c2.wingDeploy}`);
    }
    console.log(`  checkpoints: ${t.checkpoints.map((c) => f1(c * t.ds)).join(', ')}`);
  }
  const h = tracks['greece-helios'];
  const rows: string[] = [];
  for (let i = h.raceEnd; i < h.n; i += 20) rows.push(`s ${f1(i * h.ds)} (${f1(h.x[i])}, ${f1(h.y[i])}, ${f1(h.z[i])}) land ${f1(height(h.x[i], h.z[i]))} bridge ${h.bridge[i]}`);
  console.log('helios run-off:\n  ' + rows.join('\n  '));
}
