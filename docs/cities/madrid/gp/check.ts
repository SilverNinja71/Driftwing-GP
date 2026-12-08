// Scratch (GAMEPLAY.md): Madrid's ramps, rings and gate checked against the gameplay contract
// (scratchpad/gameplay/GAMEPLAY.md §4 A3-A5: RAMP/FLIGHT constants and validateRamps' rules),
// on the real Track built from LAYOUT.md's routes and heights. Read-only use of ../sim.
import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track, glideShape } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';

const RAMP = { len: 16, height: 1.5, flight: 70, wingSpeed: 22 };
const F = { rampMinD: 30, rampMaxD: 90, rampTimeFactor: 2.6, rampMaxHeight: 12, gateCorridor: 10, rampCorridor: 8, diveFromGate: 0.55 };
const f1 = (v: number) => v.toFixed(1);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

interface Ramp { name: string; at: number; flight?: number; len?: number; height?: number; lat?: number; style: string }
interface Ring { name: string; at?: number; gate?: number; t?: number; lat?: number; up?: number }
interface Overhead { name: string; s: number; under: number } // s along this route, underside above road (m)

function heading(t: Track, i: number) { return Math.atan2(t.tz[i], t.tx[i]); }
function wrap(a: number) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }

function flightLine(t: Track, r: Ramp, vLip: number) {
  const ds = t.ds;
  const iL = Math.round(r.at / ds);
  const D = clamp((r.flight ?? RAMP.flight) * 1.0, F.rampMinD, Math.min(F.rampMaxD, vLip * F.rampTimeFactor));
  const iT = t.idx(iL + Math.round(D / ds));
  const lat = r.lat ?? 0;
  const sx = t.x[iL] + t.rx[iL] * lat, sz = t.z[iL] + t.rz[iL] * lat, sy = t.y[iL] + (r.height ?? RAMP.height);
  const latT = clamp(lat, -(t.halfW[iT] - 2), t.halfW[iT] - 2);
  const tx = t.x[iT] + t.rx[iT] * latT, tz = t.z[iT] + t.rz[iT] * latT, ty = t.y[iT] + 0.3;
  const apex = clamp(0.12 * D, 4, 10);
  return { iL, iT, D, apex, sx, sy, sz, tx, ty, tz };
}

function validate(t: Track, label: string, ramps: Ramp[], rings: Ring[], over: Overhead[], speedAtLip: Record<string, number>) {
  const ds = t.ds;
  const s0 = t.closed ? 0 : t.startIndex * ds;
  const fin = t.closed ? t.length : t.finishIndex * ds;
  const raceLen = fin - s0;
  console.log(`\n===== ${label}: ds ${ds.toFixed(3)} m, n ${t.n}, start s ${f1(s0)}, finish s ${f1(fin)}, race length ${f1(raceLen)} m (road ${f1(t.length)})`);
  const gates = t.gates.map((g) => ({ kick: g.kickFrom * ds, lip: g.launch * ds, land: g.land * ds }));
  gates.forEach((g, k) => console.log(`gate ${k}: kicker s ${f1(g.kick)}..${f1(g.lip)}, landing s ${f1(g.land)}`));
  console.log(`drift zones: ${t.zones.map((z) => `${z.name} ${z.from}-${z.to}`).join(', ')}`);
  for (const r of ramps) {
    const v = speedAtLip[r.name] ?? 35;
    const L = flightLine(t, r, v), N = flightLine(t, r, 35);
    const len = r.len ?? RAMP.len;
    const issues: string[] = [];
    const atRace = r.at - s0;
    if (atRace < 150 || atRace > raceLen - 250) issues.push(`at ${f1(atRace)} m (race) outside [150, ${f1(raceLen - 250)}]`);
    if (!t.closed && (atRace < 60 || raceLen - atRace < 60)) issues.push('within 60 m of start/finish');
    if (t.closed && (r.at < 60 || t.length - r.at < 60)) issues.push('within 60 m of the line');
    let dh = 0; const h0 = heading(t, L.iL);
    for (let k = 0; k <= Math.round(90 / ds); k++) dh = Math.max(dh, Math.abs(wrap(heading(t, t.idx(L.iL + k)) - h0)));
    if (dh > 0.25) issues.push(`heading change ${dh.toFixed(2)} rad > 0.25 over 90 m`);
    const a = r.at - len, b = r.at + N.D;
    for (const g of gates) for (const p of [g.kick, g.lip, g.land]) if (p > a - 60 && p < b + 60) issues.push(`within 60 m of gate point s ${f1(p)}`);
    for (const z of t.zones) if (b > z.from && a < z.to) issues.push(`overlaps drift zone ${z.name}`);
    if (t.halfW[N.iT] < 4) issues.push('halfW at landing < 4');
    if (t.speed[N.iT] < 25) issues.push(`profile at landing ${f1(t.speed[N.iT])} m/s < 25`);
    let worstLat = 0, maxH = 0, maxHs = 0;
    for (let q = 0; q <= 64; q++) {
      const u = q / 64;
      const px = N.sx + (N.tx - N.sx) * u, pz = N.sz + (N.tz - N.sz) * u;
      const i = t.nearestGlobal(px, pz);
      const lat = (px - t.x[i]) * t.rx[i] + (pz - t.z[i]) * t.rz[i];
      worstLat = Math.max(worstLat, Math.abs(lat) - (t.halfW[i] - 1));
      const y = N.sy + (N.ty - N.sy) * u + N.apex * glideShape(u);
      const hh = y - t.y[i];
      if (hh > maxH) { maxH = hh; maxHs = i * ds; }
    }
    if (worstLat > 0) issues.push(`nominal flight leaves the corridor by ${f1(worstLat)} m`);
    if (maxH > F.rampMaxHeight) issues.push(`nominal flight ${f1(maxH)} m over the road > 12 m cap`);
    for (const o of over) if (o.s > a - 40 && o.s < b + 40) issues.push(`overhead ${o.name} at s ${f1(o.s)} (underside ${f1(o.under)} m over the road, ${f1(o.under - maxH)} m over the flight's top)`);
    console.log(`\n${r.name} [${r.style}] at s ${f1(r.at)} (race ${f1(atRace)} m), ramp ${f1(r.at - len)}..${f1(r.at)}, lip (${f1(t.x[L.iL])}, ${f1(t.y[L.iL])}, ${f1(t.z[L.iL])})`);
    console.log(`  nominal flight (35 m/s): D ${f1(N.D)} m -> landing s ${f1(N.iT * ds)} (${f1(t.x[N.iT])}, ${f1(t.y[N.iT])}, ${f1(t.z[N.iT])}), apex ${f1(N.apex)}, max ${f1(maxH)} m over the road at s ${f1(maxHs)}, road drop ${f1(t.y[L.iL] - t.y[N.iT])} m, ${f1(N.D / 35)} s`);
    console.log(`  at the measured lip speed ${f1(v)} m/s (${(v * 3.6).toFixed(0)} km/h): D ${f1(L.D)} m, landing s ${f1(L.iT * ds)}, ${f1(L.D / v)} s in the air; kittiwake (wingLift 1.25) D ${f1(clamp((r.flight ?? 70) * 1.25, 30, Math.min(90, v * 2.6)))}, cormorant (0.8) D ${f1(clamp((r.flight ?? 70) * 0.8, 30, Math.min(90, v * 2.6)))}`);
    console.log(`  profile at landing ${f1(t.speed[N.iT] * 3.6)} km/h, halfW ${f1(t.halfW[N.iT])}; next corner: ${nextCorner(t, N.iT)}`);
    console.log(`  checks: ${issues.length ? issues.join('; ') : 'all pass'}`);
  }
  for (const ring of rings) {
    if (ring.gate !== undefined) {
      const g = t.gates[ring.gate];
      for (const apexUsed of [g.apex, Math.max(g.apex, 12)]) {
        const u = ring.t ?? 0.5;
        const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
        const y = g.start[1] + (g.target[1] - g.start[1]) * u + apexUsed * glideShape(u) + (ring.up ?? 0);
        console.log(`\n${ring.name} {gate:${ring.gate}, t:${u}}: apex ${f1(apexUsed)} -> (${f1(x)}, ${f1(y)}, ${f1(z)}), ${f1(y - madridHeight(x, z))} m over the ground`);
      }
    } else {
      const r = ramps.find((rr) => ring.at! > rr.at && ring.at! < rr.at + 90)!;
      const N = flightLine(t, r, 35);
      const i = Math.round(ring.at! / ds);
      const u = clamp((ring.at! - r.at) / N.D, 0, 1);
      const yN = N.sy + (N.ty - N.sy) * u + N.apex * glideShape(u);
      const y = ring.up !== undefined ? t.y[i] + ring.up : yN;
      console.log(`\n${ring.name} {at:${ring.at}${ring.lat ? ', lat:' + ring.lat : ''}${ring.up !== undefined ? ', up:' + ring.up : ''}} on ${r.name}'s flight (u ${u.toFixed(2)}): (${f1(t.x[i] + t.rx[i] * (ring.lat ?? 0))}, ${f1(y)}, ${f1(t.z[i] + t.rz[i] * (ring.lat ?? 0))}), ${f1(y - t.y[i])} m over the road, ${f1(y - madridHeight(t.x[i], t.z[i]))} m over the ground`);
    }
  }
}

function nextCorner(t: Track, i0: number) {
  for (let k = 0; k < Math.round(400 / t.ds); k++) {
    const i = t.idx(i0 + k);
    if (Math.abs(t.curv[i]) > 1 / 120) return `R${f1(1 / Math.abs(t.curv[i]))} at s ${f1(i * t.ds)} (${f1((i - i0) * t.ds)} m after landing, profile ${(t.speed[i] * 3.6).toFixed(0)} km/h)`;
  }
  return 'none within 400 m';
}

function sOf(t: Track, x: number, z: number) { return t.nearestGlobal(x, z) * t.ds; }

const sprint = new Track(R.paseoDorado());
const circ = new Track(R.anilloCaldera());

// overhead items (LAYOUT 3.3, LANDMARKS 0.3): s found from their world position
const overS = (t: Track): Overhead[] => [
  { name: "Las Gemelas' sky-bridge", s: sOf(t, 0, -1527), under: 42 },
  ...(t.closed ? [] : [
    { name: 'Columna lid (north mouth)', s: sOf(t, 0, -600), under: 6.9 },
    { name: 'Columna lid (south mouth)', s: sOf(t, 0, -500), under: 6.9 },
    { name: 'old bridge land arch', s: sOf(t, -1433, 900), under: 8 },
    { name: 'start gantry', s: t.startIndex * t.ds, under: 6 },
    { name: 'finish gantry', s: t.finishIndex * t.ds, under: 6 },
  ]),
  ...(t.closed ? [{ name: 'start/finish gantry', s: 0, under: 6 }, { name: 'start/finish gantry (lap end)', s: t.length, under: 6 }] : []),
];
const speeds = JSON.parse(process.env.LIPV ?? '{}');
validate(sprint, 'madrid-paseo (sprint)', [
  { name: "R1 Salto del Ferrocarril", at: Number(process.env.R1 ?? 186), flight: Number(process.env.R1F ?? 90), style: 'stone' },
  { name: 'R2 Balcon de la Cuesta', at: 2830, flight: 90, style: 'planks' },
  { name: 'R3 Salto de las Fuentes', at: 3690, flight: 90, style: 'plate' },
], [
  { name: 'Ring A', at: Number(process.env.RA ?? 231) },
  { name: 'Ring B', gate: 0, t: 0.5 },
  { name: 'Ring C', at: 3735 },
], overS(sprint), speeds);
const r1c = sOf(circ, 0, sprint.z[Math.round(Number(process.env.R1 ?? 186) / sprint.ds)]);
validate(circ, 'madrid-anillo (circuit)', [
  { name: "R1 Salto del Ferrocarril (circuit)", at: Math.round(r1c), flight: Number(process.env.R1F ?? 90), style: 'stone' },
], [
  { name: 'Ring A (circuit)', at: Math.round(r1c + 45) },
  { name: 'Ring B (circuit)', gate: 0, t: 0.5 },
], overS(circ), speeds);

// La Caldera: steering corridor and dive window
const g = sprint.gates[0];
console.log(`\n===== La Caldera gate: start (${g.start.map(f1).join(', ')}) target (${g.target.map(f1).join(', ')}), span ${f1(g.span)}, computed apex ${f1(g.apex)}, side ${g.side}, minSpeed ${g.minSpeed}`);
const lineX = (z: number) => g.start[0] + (g.target[0] - g.start[0]) * ((z - g.start[2]) / (g.target[2] - g.start[2]));
for (const [nm, z] of [['north facade', -976], ['centre spot', -900], ['south facade', -824]] as [string, number][]) {
  const x = lineX(z);
  const u = (z - g.start[2]) / (g.target[2] - g.start[2]);
  const y = g.start[1] + (g.target[1] - g.start[1]) * u + 12 * glideShape(u);
  console.log(`${nm.padEnd(13)} z ${z}: line x ${f1(x)}, y ${f1(y)} (apex 12), ground ${f1(madridHeight(x, z))}; corridor x ${f1(x - F.gateCorridor)}..${f1(x + F.gateCorridor)} (car edge +-1.1: ${f1(x - F.gateCorridor - 1.1)}..${f1(x + F.gateCorridor + 1.1)}) vs portal -15.4..24.6, slot ${f1(x - 13)}..${f1(x + 13)}, stands |x| >= 40`);
}
// where the line is back over the road corridor (dive allowed from max(0.55, tEnter))
let tEnter = 1;
for (let u = 1; u >= 0.5; u -= 0.002) {
  const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
  const i = sprint.nearestGlobal(x, z);
  const lat = (x - sprint.x[i]) * sprint.rx[i] + (z - sprint.z[i]) * sprint.rz[i];
  if (Math.abs(lat) > sprint.halfW[i] + sprint.shoulder + 1.5) break;
  tEnter = u;
}
console.log(`line back over the road corridor from t ${tEnter.toFixed(3)} (${f1((1 - tEnter) * g.span)} m before the landing): dives allowed from t ${Math.max(F.diveFromGate, tEnter).toFixed(3)}`);
console.log(`gate road-round: lip s ${f1(g.launch * sprint.ds)} -> land s ${f1(g.land * sprint.ds)} = ${f1((g.land - g.launch) * sprint.ds)} m of road vs span ${f1(g.span)}`);
