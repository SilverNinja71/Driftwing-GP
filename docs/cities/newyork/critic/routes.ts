// Critic's check (scratch): New York's two routes as CITY.md section 5 defines them, built with the
// REAL engine Track, placements and car physics in /home/user/driftwing-gp (read-only).
// Run: cd .../cities/newyork && TMPDIR=$PWD/.tmp /home/user/driftwing-gp/node_modules/.bin/tsx critic/routes.ts
import { Track, GLIDE, glideShape } from '/home/user/driftwing-gp/src/world/track';
import * as PL from '/home/user/driftwing-gp/src/world/placements';
import { Vehicle, DT } from '/home/user/driftwing-gp/src/car/physics';
import { CAR_BY_ID } from '/home/user/driftwing-gp/src/car/carDefs';
import { AIDriver, PILOT } from '/home/user/driftwing-gp/src/game/ai';
import { Path, turn, W, S } from '../scripts/nycRoutes';
import { GRANITE, graniteDeckY, nyNaturalHeight, nyZoneAt } from '../scripts/nycLand';

const f0 = (v: number) => v.toFixed(0), f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const LEVEL_WHARF = process.env.NOLEVEL ? false : true;
const height = (x: number, z: number) => {
  const h = nyNaturalHeight(x, z);
  if (LEVEL_WHARF && x >= 560 && x <= 840 && z >= -520 && z <= -440) return 5.3; // CITY.md 4: level wharf
  return h;
};
console.log('land at (810,-480):', f2(nyNaturalHeight(810, -480)), ' (700,-480):', f2(nyNaturalHeight(700, -480)), ' (600,-480):', f2(nyNaturalHeight(600, -480)));
const land: any = { height, biome: nyZoneAt, trees: () => 0, noise: () => 0, seaLevel: 0, waters: [], waterAt: () => null, fine: () => false, ground: () => {} };

function slipDetour(p: any) {
  let h = turn(p, S, -Math.PI / 2, 22, 5.0);
  p.line(338, -275, 5.0);
  h = turn(p, h, Math.PI / 2, 30, 5.0);
  p.line(368, -185, 5.0);
  h = turn(p, h, Math.PI / 2, 30, 5.0);
  p.line(278, -155, 5.0);
  turn(p, h, -Math.PI / 2, 22, 5.0);
}
function lumenDetour(p: any) {
  let h = turn(p, W, Math.PI / 2, 22, 18.2);
  p.line(-542, -60, 15.0);
  h = turn(p, h, -Math.PI / 2, 50, 8.2);
  p.line(-628, -110, 5.5);
  p.line(-674, -110, 5.5);
  h = turn(p, h, -Math.PI / 2, 50, 5.5);
  p.line(-724, -22, 5.5);
  turn(p, h, Math.PI / 2, 22, 5.5);
}
function rainlight(): any {
  const y0 = height(810, -480) + 0.2;
  const p: any = new Path(810, -480, y0, 'road start');
  p.line(560, -480, 5.5);
  p.line(308, -480, 5.0, undefined, 45);
  let h = turn(p, W, -Math.PI / 2, 52, 5.0);
  p.line(256, -297, 5.0);
  slipDetour(p);
  p.line(256, -100, 5.3);
  h = S;
  p.line(256, 114, 5.3, undefined, 45);
  h = turn(p, h, -Math.PI / 2, 30, 5.0);
  p.line(408, 144, 5.0);
  h = turn(p, h, Math.PI / 2, 28, 5.0);
  h = turn(p, h, -Math.PI / 2, 28, 5.2);
  p.line(540, 200, 5.5);
  p.line(580, 200, 5.5);
  p.line(760, 200, 5.5, undefined, 45);
  h = turn(p, h, -Math.PI / 2, 28, 6.4);
  p.line(788, 130, 8.2);
  h = turn(p, h, -Math.PI / 2, 130, 16.0, undefined, 16);
  p.line(GRANITE.anchorX[1], 0, GRANITE.deckAnchorE, undefined, 45);
  p.line(GRANITE.towerX[1], 0, GRANITE.deckAtTower, undefined, 45);
  for (let x = 170; x >= -170; x -= 85) p.pts.push({ x, z: 0, y: graniteDeckY(x) });
  p.line(GRANITE.towerX[0], 0, GRANITE.deckAtTower);
  p.line(GRANITE.anchorX[0], 0, GRANITE.deckAnchorW);
  p.line(-520, 0, 20.5, undefined, 44);
  lumenDetour(p);
  p.line(-880, 0, 5.5);
  p.line(-910, 0, 5.5);
  return {
    id: 'newyork-rainlight', name: 'Rainlight Run', area: 'x', city: 'newyork', land, theme: 'wharf', closed: false,
    points: p.heights(), width: 13, shoulder: 2.0, barrier: 'concrete', minY: 0.5, bridgeAbove: 6, checkpointSpacing: 320,
    wingGates: [{ launch: [256, -326], land: [256, -100] }, { launch: [-520, 0], land: [-746, 0] }],
    driftZones: [{ from: 1276, to: 1604, name: 'Belgian Block Bends' }, { from: 1926, to: 2180, name: 'Anchorage Curve' }],
    barrierZones: [{ from: 1122, to: 1316, kind: 'guardrail' }, { from: 1634, to: 1686, kind: 'guardrail' }, { from: 1976, to: 2408, kind: 'stone' }, { from: 2408, to: 3108, kind: 'guardrail' }, { from: 3108, to: 3494, kind: 'stone' }],
    ramps: [{ s: 236, kind: 'kicker', style: 'plate' }, { s: 1680, kind: 'kicker', len: 30, h: 2.5, flight: 70, style: 'plate' }],
    rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }, { gate: 1, t: 0.53 }],
    crowds: [{ x: 303, z: -215, size: 0.6 }, { x: 508, z: 0, size: 0.5 }, { x: -760, z: 35, size: 1 }],
    runoff: { stopAt: 360, barrier: 'concrete', legs: [{ len: 90, curv: 0, grade: 0 }, { len: 200, curv: 0, grade: 0.005 }, { len: 110, curv: 1.2, grade: 0.005 }, { len: 110, curv: 1.2, grade: 0 }] },
  };
}
function lumen(): any {
  const p: any = new Path(-880, 0, 5.5);
  p.line(-972, 0, 5.5);
  let h = turn(p, W, -Math.PI / 2, 28, 5.5);
  p.line(-1000, 272, 6.1, undefined, 50);
  h = turn(p, h, -Math.PI / 2, 28, 6.1);
  p.line(-945, 300, 6.1);
  p.line(-905, 300, 6.0);
  p.line(-668, 300, 5.7, undefined, 45);
  h = turn(p, h, Math.PI / 2, 28, 5.6);
  p.line(-640, 622, 5.4, undefined, 49);
  h = turn(p, h, -Math.PI / 2, 28, 5.4);
  p.line(-585, 650, 5.4);
  p.line(-545, 650, 5.4);
  p.line(-282, 650, 5.2, undefined, 50);
  h = turn(p, h, -Math.PI / 2, 28, 5.1);
  p.line(-254, 452, 5.0, undefined, 45);
  const fa = Math.acos(1 - 86 / 190);
  h = turn(p, h, -fa, 95, 8.0);
  h = turn(p, h, fa, 95, 11.0);
  p.line(-340, 92, 19.0, undefined, 45);
  h = turn(p, h, -Math.PI / 2, 92, 22.3);
  p.line(-520, 0, 20.5, undefined, 44);
  lumenDetour(p);
  p.line(-840, 0, 5.5);
  return {
    id: 'newyork-lumen', name: 'Lumen Loop', area: 'x', city: 'newyork', land, theme: 'avenue', closed: true,
    points: p.heights(), width: 14, shoulder: 2.0, barrier: 'concrete', minY: 0.5, bridgeAbove: 6, checkpointSpacing: 330,
    wingGates: [{ launch: [-520, 0], land: [-746, 0] }],
    driftZones: [{ from: 350, to: 460, name: 'Clock Corner' }, { from: 690, to: 802, name: 'Iron Corner' }, { from: 1689, to: 2199, name: 'The Flyover' }, { from: 2290, to: 2651, name: 'Cannon Street' }],
    barrierZones: [{ from: 1474, to: 1675, kind: 'guardrail' }, { from: 1675, to: 2189, kind: 'concrete' }, { from: 2189, to: 2443, kind: 'stone' }],
    ramps: [{ s: 490, kind: 'kicker', len: 9, h: 1.4, w: 8, lat: 0, flight: 70, style: 'plate' }, { s: 1176, kind: 'kicker', len: 10, h: 1.6, flight: 70, style: 'plate' }],
    rings: [{ gate: 0, t: 0.53 }, { ramp: 1, t: 0.35, r: 3 }],
    crowds: [{ s: 250, side: -1, size: 0.6 }, { x: -760, z: 35, size: 1 }],
  };
}
const DRESSED: Record<string, [number, number, string][]> = {
  'newyork-rainlight': [[1638, 1686, 'bascule'], [1946, 2386, 'arches'], [2386, 3130, 'suspended'], [3130, 3328, 'arches'], [3328, 3362, 'bastion'], [3362, 3484, 'arches']],
  'newyork-lumen': [[1709, 2159, 'trestle'], [2159, 2277, 'arches'], [2277, 2311, 'bastion'], [2311, 2433, 'arches']],
};

function report(def: any) {
  const t0 = performance.now();
  const t = new Track(def);
  const ms = performance.now() - t0;
  const ds = t.ds, n = t.n;
  console.log(`\n==== ${def.id}: n ${n}, ds ${ds}, road ${f0(n * ds)} m (raceEnd s ${f0(t.raceEnd * ds)}), start s ${f0(t.startIndex * ds)}, finish s ${f0(t.finishIndex * ds)}, build ${f0(ms)} ms`);
  if (!def.closed) console.log(`  start to finish ${f0((t.finishIndex - t.startIndex) * ds)} m`);
  // curvature
  const head = (i: number) => Math.atan2(t.tx[t.idx(i)], t.tz[t.idx(i)]);
  const rad: number[] = [];
  const end = def.closed ? n : t.raceEnd;
  for (let i = 0; i < end; i++) {
    let a = head(i + 3) - head(i - 3); a = Math.atan2(Math.sin(a), Math.cos(a));
    rad.push(Math.abs(a) < 1e-6 ? 9999 : (6 * ds) / Math.abs(a));
  }
  const mins: string[] = [];
  for (let i = 4; i < end - 4; i++) if (rad[i] < 60 && rad[i] <= rad[i - 1] && rad[i] <= rad[i + 1] && rad[i] < Math.min(...rad.slice(Math.max(0, i - 8), i + 9).filter((_, k) => k !== 8)) + 1e-9)
    mins.push(`s ${f0(i * ds)} r ${f1(rad[i])} v ${f1(t.speed[i])} hw ${f1(t.halfW[i])}`);
  console.log('  tight corners (r < 60):', mins.join(' | '));
  // grades
  let up = 0, upS = 0, dn = 0, dnS = 0;
  const w = Math.round(10 / ds);
  for (let i = 0; i + w < end; i++) { const g = (t.y[t.idx(i + w)] - t.y[i]) / (w * ds); if (g > up) { up = g; upS = i * ds; } if (g < dn) { dn = g; dnS = i * ds; } }
  console.log(`  steepest up ${f1(up * 100)} % at s ${f0(upS)}, down ${f1(dn * 100)} % at s ${f0(dnS)}; y range ${f1(Math.min(...t.y))}..${f1(Math.max(...t.y))}`);
  // bridge spans
  const spans: [number, number][] = [];
  for (let i = 0; i < n; i++) if (t.bridge[i]) { if (spans.length && spans[spans.length - 1][1] >= (i - 1) * ds - 0.01) spans[spans.length - 1][1] = i * ds; else spans.push([i * ds, i * ds]); }
  console.log('  bridge-flag spans:', spans.map(([a, b]) => `${f0(a)}-${f0(b)}`).join(', '));
  const dressed = DRESSED[def.id];
  const naked = spans.flatMap(([a, b]) => { const out: string[] = []; for (let s = a; s <= b; s += ds) if (!dressed.some(([d0, d1]) => s >= d0 && s <= d1)) out.push(f0(s)); return out; });
  console.log('  bridge samples outside DRESSED_SPANS:', naked.length ? `${naked.length} (first ${naked.slice(0, 6).join(',')} last ${naked.slice(-3).join(',')})` : 'none');
  // gates
  t.gates.forEach((g: any, gi: number) => {
    const road = t.forward(g.launch, g.land) * ds;
    const y = (u: number, apex = g.apex) => g.start[1] + (g.target[1] - g.start[1]) * u + apex * glideShape(u);
    const atX = (X: number) => (X - g.start[0]) / (g.target[0] - g.start[0]);
    console.log(`  gate ${gi}: kick s ${f0(g.kickFrom * ds)}, lip s ${f0(g.launch * ds)} (${f1(g.start[0])}, ${f1(g.start[1])}, ${f1(g.start[2])}), land s ${f0(g.land * ds)} (${f1(g.target[0])}, ${f1(g.target[1])}, ${f1(g.target[2])}), span ${f1(g.span)}, apex ${f2(g.apex)}, road round ${f0(road)} (x${f2(road / g.span)}), minSpeed ${g.minSpeed}, line v at lip ${f1(t.speed[g.launch])}`);
    if (Math.abs(g.start[2]) < 20) { const u = atX(-640); console.log(`     Leap line at x -640 (u ${f2(u)}): engine apex ${f1(y(u))} m; with minApex 11.5: ${f1(y(u, 11.5))} m; at x -690: ${f1(y(atX(-690)))} / ${f1(y(atX(-690), 11.5))}`); }
    const ok = road > g.span * 1.15 && g.span > 120 && g.span < 230 && g.apex <= GLIDE.maxApex && t.forward(g.kickFrom, g.launch) > 0;
    console.log(`     routes.test 'real shortcut': ${ok ? 'PASS' : 'FAIL'}`);
  });
  console.log(`  start in shortcut: ${t.inShortcut(t.startIndex)}; checkpoints: ${t.checkpoints.map((c: number) => f0(c * ds) + (t.inShortcut(c) ? '(IN GLIDE!)' : '')).join(', ')}`);
  const ramps = PL.routePlacements(def).ramps;
  for (const c of t.checkpoints) for (const r of ramps) if (c * ds >= r.s - 6 && c * ds <= r.s + 110) console.log(`  !! checkpoint s ${f0(c * ds)} inside ramp s ${r.s} window`);
  console.log('  validateRamps:', JSON.stringify(PL.validateRamps(t)));
  console.log('  validateRings:', JSON.stringify(PL.validateRings(t)));
  console.log('  rings:', PL.resolveRings(t).map((r: any) => r ? `(${f1(r.x)}, ${f1(r.y)}, ${f1(r.z)}) r ${r.r}` : 'null').join(' | '));
  console.log('  ramp flight zones:', JSON.stringify(PL.rampFlightZones(def).map((z: any) => [Math.round(z.from), Math.round(z.to), +z.top.toFixed(1)])));
  for (const r of ramps) { const fl = PL.nominalFlight(t, r); console.log(`  ramp s ${r.s}: flight start (${fl.start.map(f1)}) target (${fl.target.map(f1)}) apex ${f1(fl.apex)}`); }
  // routes.test: landing gap slide and wings
  const idle = { throttle: 0, brake: 0, steer: 0, handbrake: false, wing: false, analogSteer: false };
  t.gates.forEach((g: any, gi: number) => {
    const gap = g.gaps[1];
    const car = new Vehicle(CAR_BY_ID.albatross, t);
    car.placeOnRoad(Math.round((gap.from + gap.to) / 2), 0, 25);
    car.heading -= gap.side * 0.87; car.vx = Math.sin(car.heading) * 25; car.vz = Math.cos(car.heading) * 25;
    let widest = 0;
    for (let k = 0; k < 240; k++) { car.step(idle as any); widest = Math.max(widest, car.lat * gap.side - t.wallOffset(car.index)); }
    const c2 = new Vehicle(CAR_BY_ID.albatross, t);
    c2.placeOnRoad(g.launch, g.side * (g.latIn + g.latOut) * 0.5, 34); c2.startGlide(gi);
    const ai = new AIDriver(c2, t, { ...PILOT, drift: 0 });
    let open = 0, landed = -1, endE = 0, maxVy = 0, glideT = 0;
    for (let k = 0; k < 20 / DT && (landed < 0 || k - landed < 1 / DT); k++) {
      const gliding = !!c2.glideGate;
      c2.step(ai.update(DT, [c2], 1));
      if (gliding) { open = Math.max(open, c2.wingDeploy); glideT += DT; }
      if (c2.events.landed) maxVy = Math.max(maxVy, c2.events.landed);
      if (gliding && !c2.glideGate) [landed, endE] = [k, c2.events.glideEnd];
    }
    console.log(`  gate ${gi} tests: landing-gap widest ${f2(widest)} (<1.5 ${widest < 1.5 ? 'PASS' : 'FAIL'}); wings open ${open}, glideEnd ${endE} (${endE === 1 ? 'clean' : endE === 2 ? 'rough' : endE === 3 ? 'RESCUED' : '?'}), flight ${f1(glideT)} s, landing vy ${f1(maxVy)}, folded ${c2.wingDeploy}`);
  });
  return t;
}

function drive(t: any, glides: boolean, car = 'albatross') {
  const c = new Vehicle(CAR_BY_ID[car], t);
  c.placeOnRoad(t.startIndex, 0, 0);
  const ai = new AIDriver(c, t, { ...PILOT });
  const n = t.n, ds = t.ds;
  let time = 0, impacts = 0, hardest = 0, hardS = 0, minV = 999, minVS = 0, glided = 0, lastIdx = t.startIndex, travelled = 0, stuck = 0, rescues = 0;
  const atLaunch: string[] = [];
  const goal = t.closed ? n : t.finishIndex - t.startIndex;
  while (time < 400 && travelled < goal) {
    const inp = ai.update(DT, [c], 1);
    c.step(inp);
    time += DT;
    if (c.events.glideEnd === 3) rescues++;
    const d = t.forward(lastIdx, c.index);
    if (!c.glideGate && d > -50 && d < 200) { travelled += Math.max(0, d); lastIdx = c.index; }
    else if (c.glideGate) { /* in flight */ }
    if (!c.glideGate && glides) t.gates.forEach((g: any, gi: number) => { if (c.index === g.launch || (t.forward(g.launch, c.index) >= 0 && t.forward(g.launch, c.index) < 3)) { if (!c.glideGate && c.speed >= g.minSpeed && !atLaunch.some((s) => s.startsWith(`g${gi}`))) { atLaunch.push(`g${gi} ${f1(c.speed)}`); c.startGlide(gi); glided++; } else if (!atLaunch.some((s) => s.startsWith(`g${gi}`))) atLaunch.push(`g${gi} ${f1(c.speed)} TOO SLOW`); } });
    if (!glides) t.gates.forEach((g: any, gi: number) => { if (c.index === g.launch && !atLaunch.some((s) => s.startsWith(`g${gi}`))) atLaunch.push(`g${gi} ${f1(c.speed)}`); });
    if (c.events.impact > 3) { impacts++; if (c.events.impact > hardest) { hardest = c.events.impact; hardS = c.index * ds; } }
    if (time > 6 && !c.glideGate && c.speed < minV) { minV = c.speed; minVS = c.index * ds; }
    if (c.speed < 2 && time > 6) stuck++;
  }
  console.log(`  AI ${car} ${glides ? 'with glides' : 'road only'}: ${f1(time)} s for ${f0(travelled * ds)} m, avg ${f1((travelled * ds) / time)} m/s, launch speeds [${atLaunch.join('; ')}], impacts>3 m/s ${impacts} (hardest ${f1(hardest)} at s ${f0(hardS)}), min speed ${f1(minV)} at s ${f0(minVS)}, stuck frames ${stuck}, rescues ${rescues}`);
}

export function build() { return [rainlight(), lumen()]; }
if (process.argv[1]?.endsWith('routes.ts')) for (const def of build()) report(def);
