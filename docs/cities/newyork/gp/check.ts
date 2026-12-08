// New York gameplay checks (scratch; reads the layout's own sim copy, writes nothing).
// The contract's validateRamps rules, flight envelopes, ring positions, gate dive windows,
// racing-line offsets at the narrow ramps, and crowd places mapped to metres along the road.
// Run: cd .../cities/newyork && TMPDIR=$PWD/.tmp /home/user/driftwing-gp/node_modules/.bin/tsx gp/check.ts
import { Track, glideShape } from '../scripts/nyTrack';
import { buildRainlight, buildLumen } from '../scripts/nycRoutes';

const R = new Track(buildRainlight().def), L = new Track(buildLumen().def);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f0 = (v: number) => v.toFixed(0);
const deg = (r: number) => (r * 180) / Math.PI;
const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const idx = (t: Track, s: number) => { const n = t.x.length; const i = Math.round(s / t.ds); return t.closed ? ((i % n) + n) % n : clamp(i, 0, n - 1); };
const head = (t: Track, i: number) => Math.atan2(t.tx[i], t.tz[i]);

const ZONES: Record<string, { drift: [number, number, string][]; start: number; finish: number; raceLen: number }> = {
  'ny-rainlight': { drift: [[1026, 1354, 'Belgian Block Bends'], [1676, 1930, 'Anchorage Curve']], start: 36, finish: 3596, raceLen: 3560 },
  'ny-lumen': { drift: [[350, 802, 'Iron Corners (LAYOUT)'], [1689, 2199, 'The Flyover']], start: 0, finish: 0, raceLen: L.x.length * L.ds },
};
const SPLIT: [number, number, string][] = [[350, 455, 'Iron Corners: Lantern turn'], [690, 802, 'Iron Corners: Iron Avenue turn'], [1689, 2199, 'The Flyover']];

// ---------------------------------------------------------------- ideal-line speed (timeline model)
function speeds(t: Track, takeGates: boolean) {
  const n = t.x.length, v = new Float32Array(n), tm = new Float32Array(n);
  const start = t.closed ? 0 : t.startIndex;
  let i = start, vv = 0, time = 0, steps = 0;
  const end = t.closed ? n - 1 : t.raceEnd;
  const gates = new Map(t.gates.map((g) => [g.launch, g]));
  while (steps++ < 200000) {
    v[i] = vv; tm[i] = time;
    const ni = t.closed ? (i + 1) % n : i + 1;
    if (!t.closed && ni > end) break;
    const g = gates.get(i);
    if (takeGates && g && vv >= g.minSpeed) { const vg = Math.min(70, Math.max(30, vv)); time += g.span / vg; i = g.land; vv = vg; continue; }
    const a = 7.5 * (1 - vv / 92);
    let vmax = t.speed[ni];
    if (takeGates) for (const g of t.gates) { const d = t.forward(ni, g.launch); if (d >= 0 && d < 200 / t.ds) vmax = Math.max(vmax, 75); }
    const vn = Math.min(vmax, Math.sqrt(vv * vv + 2 * a * t.ds));
    time += t.ds / Math.max(0.5, (vv + vn) / 2);
    vv = vn; i = ni;
    if (t.closed && i === 0 && time > 10) break;
  }
  return { v, tm };
}

// ---------------------------------------------------------------- ramps, contract form
interface Ramp { id: string; at: number; len?: number; height?: number; lat?: number; width?: number; flight?: number; shape?: string }
function checkRamp(name: string, t: Track, r: Ramp, zones: [number, number, string][]) {
  const Z = ZONES[name];
  const len = r.len ?? 16, height = r.height ?? 1.5, flight = r.flight ?? 70, lat = r.lat ?? 0;
  const iA = idx(t, r.at);
  const out: string[] = [`\n## ${name} ${r.id}: at ${r.at}, len ${len}, height ${height}, lat ${lat}, width ${r.width ?? 'full'}, flight ${flight}`];
  const raceM = t.closed ? r.at : r.at - Z.start;
  out.push(`race m ${f0(raceM)} (allowed 150 .. ${f0(Z.raceLen - 250)}); from start ${f0(Math.abs(r.at - Z.start))}, from finish ${f0(Math.abs(Z.finish - r.at))}`);
  // heading change over 90 m after the lip
  let maxDh = 0; for (let k = 0; k <= 90 / t.ds; k++) maxDh = Math.max(maxDh, Math.abs(wrap(head(t, idx(t, r.at + k * t.ds)) - head(t, iA))));
  out.push(`heading change over 90 m after the lip: ${f2(maxDh)} rad (max 0.25)`);
  for (const g of t.gates) {
    const kick = g.launch * t.ds, land = g.land * t.ds;
    out.push(`gate lip s ${f0(kick)} (kicker ${f0(kick - 18)}..${f0(kick)}), land s ${f0(land)}`);
  }
  const { v } = speeds(t, true);
  const vLip = v[iA];
  for (const [car, wl] of [['albatross', 1], ['kittiwake', 1.25], ['skua', 1.2], ['petrel', 0.85], ['cormorant', 0.8]] as const) {
    const D = clamp(flight * wl, 30, Math.min(90, vLip * 2.6)), apex = clamp(0.12 * D, 4, 10);
    out.push(`  ${car.padEnd(10)} lip ${f0(vLip * 3.6)} km/h: D ${f1(D)} m, apex ${f1(apex)}, air ${f1(D / Math.max(vLip, 1))} s, lands s ${f0(r.at + D)}`);
  }
  // nominal flight at 35 m/s, wingLift 1
  const D = clamp(flight, 30, Math.min(90, 35 * 2.6)), apex = clamp(0.12 * D, 4, 10);
  const iT = idx(t, r.at + D);
  const x0 = t.x[iA] + t.rx[iA] * lat, z0 = t.z[iA] + t.rz[iA] * lat, y0 = t.y[iA] + height;
  const latT = clamp(lat, -(t.halfW[iT] - 2), t.halfW[iT] - 2);
  const x1 = t.x[iT] + t.rx[iT] * latT, z1 = t.z[iT] + t.rz[iT] * latT, y1 = t.y[iT] + 0.3;
  let worst = -1e9, maxUp = 0, maxUpS = 0;
  for (let k = 0; k <= D / t.ds; k++) {
    const u = k / (D / t.ds), i = idx(t, r.at + k * t.ds);
    const px = x0 + (x1 - x0) * u, pz = z0 + (z1 - z0) * u, py = y0 + (y1 - y0) * u + apex * glideShape(u);
    const l = (px - t.x[i]) * t.rx[i] + (pz - t.z[i]) * t.rz[i];
    worst = Math.max(worst, Math.abs(l) - (t.halfW[i] - 1));
    if (py - t.y[i] > maxUp) { maxUp = py - t.y[i]; maxUpS = r.at + k * t.ds; }
  }
  out.push(`nominal flight D ${f0(D)} apex ${f1(apex)}: corridor margin ${f1(-worst)} m (>= 0 passes); highest ${f1(maxUp)} m over the road at s ${f0(maxUpS)} (cap 12)`);
  out.push(`landing s ${f0(r.at + D)}: halfW ${f1(t.halfW[iT])} (>= 4), speed profile ${f1(t.speed[iT])} m/s = ${f0(t.speed[iT] * 3.6)} km/h (>= 25 m/s); landing slope vy at 35 m/s ~ ${f1((y1 - y0) * 35 / D)} m/s`);
  const span: [number, number] = [r.at - len, r.at + D];
  for (const [a, b, n] of zones) if (span[0] < b && span[1] > a) out.push(`DRIFT ZONE OVERLAP: ${n} ${a}-${b} vs ramp span ${f0(span[0])}-${f0(span[1])}`);
  for (const g of t.gates) { const kick = g.launch * t.ds, land = g.land * t.ds; for (const s of [kick, land]) { const d = Math.max(0, span[0] - s, s - span[1]); if (d < 60) out.push(`TOO NEAR A GATE: ${f0(d)} m from s ${f0(s)}`); } }
  // racing line through the ramp: does the natural line cross it?
  if (r.width) {
    const hw = r.width / 2;
    const offs: string[] = [];
    for (let s = r.at - 120; s <= r.at; s += 20) { const i = idx(t, s); offs.push(`${s}:${f1(t.lineOff[i])}`); }
    out.push(`racing line lateral (ramp spans ${f1(lat - hw)}..${f1(lat + hw)}): ${offs.join('  ')}`);
  }
  for (let s = r.at - 40; s <= r.at + D + 60; s += 20) { const i = idx(t, s); }
  console.log(out.join('\n'));
}

checkRamp('ny-rainlight', R, { id: 'Gowan Canal Bascule (plane, flight 80)', at: 1430, len: 40, height: 2.6, flight: 80 }, ZONES['ny-rainlight'].drift);
checkRamp('ny-rainlight', R, { id: 'Gowan Canal Bascule (plane, flight 90)', at: 1430, len: 40, height: 2.6, flight: 90 }, ZONES['ny-rainlight'].drift);
checkRamp('ny-lumen', L, { id: 'Tow-Truck Flatbed (LAYOUT zones)', at: 490, len: 8.5, height: 1.4, width: 3, lat: 3.6, flight: 70 }, ZONES['ny-lumen'].drift);
checkRamp('ny-lumen', L, { id: 'Tow-Truck Flatbed (split zones)', at: 490, len: 8.5, height: 1.4, width: 3, lat: 3.6, flight: 70 }, SPLIT);
checkRamp('ny-lumen', L, { id: 'Steam-Main Plates', at: 1176, len: 10, height: 1.6, width: 4.5, lat: -3.4, flight: 70 }, SPLIT);

// ---------------------------------------------------------------- gates: tEnter, ground under the line, rings
function onRoad(t: Track, px: number, pz: number) {
  let best = 1e9;
  for (let i = 0; i < t.x.length; i++) { const d = Math.hypot(px - t.x[i], pz - t.z[i]) - t.halfW[i]; if (d < best) best = d; }
  return best;
}
for (const [name, t] of [['ny-rainlight', R], ['ny-lumen', L]] as const) {
  t.gates.forEach((g, gi) => {
    const [x0, y0, z0] = g.start, [x1, y1, z1] = g.target;
    console.log(`\n## ${name} gate ${gi}: lip s ${f0(g.launch * t.ds)} (${f1(x0)}, ${f1(y0)}, ${f1(z0)}) -> land s ${f0(g.land * t.ds)} (${f1(x1)}, ${f1(y1)}, ${f1(z1)}), span ${f1(g.span)}, apex ${f1(g.apex)}, minSpeed ${g.minSpeed}, side ${g.side}`);
    const rows: string[] = [];
    let tEnter = 1, wasOff = false;
    for (let k = 0; k <= 40; k++) {
      const u = k / 40, px = x0 + (x1 - x0) * u, pz = z0 + (z1 - z0) * u;
      const d = onRoad(t, px, pz);
      if (d > 0) wasOff = true;
      if (wasOff && d <= 0 && tEnter === 1) tEnter = u;
      if (wasOff && d > 0) tEnter = 1;
      if (k % 4 === 0) rows.push(`t ${f2(u)} (${f0(px)}, ${f0(pz)}) road ${d <= 0 ? 'under' : f0(d) + ' m off'}  y(apex ${f0(g.apex)}) ${f1(y0 + (y1 - y0) * u + g.apex * glideShape(u))}  y(apex 9) ${f1(y0 + (y1 - y0) * u + Math.max(9, g.apex) * glideShape(u))}`);
    }
    console.log(rows.join('\n'));
    console.log(`tEnter ~ ${f2(tEnter)} -> dive from ${f2(Math.max(0.55, tEnter))}`);
    for (const tt of [0.49, 0.5]) {
      for (const ap of [g.apex, 9]) {
        const y = y0 + (y1 - y0) * tt + ap * glideShape(tt);
        console.log(`ring {gate:${gi}, t:${tt}} apex ${f1(ap)}: (${f1(x0 + (x1 - x0) * tt)}, ${f1(y)}, ${f1(z0 + (z1 - z0) * tt)})`);
      }
    }
    // landing vertical speed estimates: slope of the line in the last 2-5 % at 70 and 50 m/s
    for (const vh of [70, 50]) for (const ap of [g.apex, 9, 10]) {
      const vy = (u: number) => ((y1 - y0) + ap * 32 * u * (1 - u) * (1 - 2 * u)) * vh / g.span;
      console.log(`  ${vh} m/s apex ${ap}: vy at t .95 ${f1(vy(0.95))}, .98 ${f1(vy(0.98))}, 1.0 ${f1(vy(1))}; air ${f1(g.span / vh)} s`);
    }
  });
}

// ---------------------------------------------------------------- crowd places -> metres along the road
function nearestS(t: Track, x: number, z: number, from = 0, to = 1e9) {
  let best = -1, bd = 1e18;
  for (let i = 0; i < t.x.length; i++) { const s = i * t.ds; if (s < from || s > to) continue; const d = (x - t.x[i]) ** 2 + (z - t.z[i]) ** 2; if (d < bd) { bd = d; best = i; } }
  const l = (x - t.x[best]) * t.rx[best] + (z - t.z[best]) * t.rz[best];
  return { s: best * t.ds, d: Math.sqrt(bd), side: Math.sign(l), lat: l };
}
const places: [string, number, number][] = [
  ['start crowd (loading dock)', 520, -464], ['Slip gate crowd', 300, -320], ['ferry top deck', 303, -215],
  ['Slip landing corner', 262, -132], ['bascule east bank', 600, 185], ['Leap roof terrace', -560, 42],
  ['Leap landing crowd', -760, 35], ['finish north', -880, -17], ['finish south', -880, 17],
  ['Granite crown', 0, 0], ['under the bridge (Quay)', 256, 0], ['Cedar Lane cabs', -870, 300], ['steam stack', -522, 650],
];
for (const [name, t] of [['ny-rainlight', R], ['ny-lumen', L]] as const) {
  console.log(`\n## ${name}: places -> s`);
  for (const [n, x, z] of places) { const p = nearestS(t, x, z); console.log(`${n.padEnd(28)} s ${f0(p.s).padStart(5)}  ${f0(p.d).padStart(4)} m away, lat ${f1(p.lat)} (side ${p.side})`); }
}
// times at key s on the ideal line (gates taken), for set pieces and the first 30 s
for (const [name, t] of [['ny-rainlight', R], ['ny-lumen', L]] as const) {
  const { v, tm } = speeds(t, true);
  const row: string[] = [];
  for (const s of name === 'ny-rainlight' ? [100, 252, 334, 400, 436, 842, 942, 1056, 1300, 1390, 1430, 1520, 1610, 2158, 2558, 3040, 3078, 3476, 3596] : [0, 92, 380, 424, 450, 490, 560, 728, 790, 1066, 1140, 1176, 1246, 1440, 1655, 2045, 2240, 2277, 2675, 2790]) {
    const i = idx(t, s); if (tm[i] === 0 && s > 40) { row.push(`${s}: (glided)`); continue; }
    row.push(`${s}: ${f1(tm[i])} s ${f0(v[i] * 3.6)} km/h`);
  }
  console.log(`\n## ${name} ideal-line clock (gates taken): ${row.join(' | ')}`);
}
