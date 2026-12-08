// New York gameplay checks against the contract as revised at 22:30 UTC, 7 Dec (scratch; writes nothing).
// validateRamps rules 1-9, D = clamp(flight * wingLift * v / 35, 30, 90), ring rules, the gate dive
// (line - 6 m, eased back towards a ring by up to 4 m) over the El, and landing vy.
// Run: cd .../cities/newyork && TMPDIR=$PWD/.tmp /home/user/driftwing-gp/node_modules/.bin/tsx gp/check2.ts
import { Track, glideShape } from '../scripts/nyTrack';
import { buildRainlight, buildLumen } from '../scripts/nycRoutes';

const R = new Track(buildRainlight().def), L = new Track(buildLumen().def);
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2), f0 = (v: number) => v.toFixed(0);
const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const idx = (t: Track, s: number) => { const n = t.x.length; const i = Math.round(s / t.ds); return t.closed ? ((i % n) + n) % n : clamp(i, 0, n - 1); };
const head = (t: Track, i: number) => Math.atan2(t.tx[i], t.tz[i]);
const CARS: [string, number][] = [['albatross', 1], ['kittiwake', 1.25], ['skua', 1.2], ['shearwater', 1.1], ['gannet', 1.05], ['puffin', 0.95], ['petrel', 0.85], ['cormorant', 0.8]];

function speeds(t: Track) { // the layout's timeline model: accel 7.5(1 - v/92), capped by the profile; gates taken
  const n = t.x.length, v = new Float32Array(n), tm = new Float32Array(n);
  let i = t.closed ? 0 : t.startIndex, vv = 0, time = 0, steps = 0;
  const end = t.closed ? n - 1 : t.raceEnd, gates = new Map(t.gates.map((g) => [g.launch, g]));
  while (steps++ < 200000) {
    v[i] = vv; tm[i] = time;
    const ni = t.closed ? (i + 1) % n : i + 1;
    if (!t.closed && ni > end) break;
    const g = gates.get(i);
    if (g && vv >= g.minSpeed) { const vg = Math.min(70, Math.max(30, vv)); time += g.span / vg; i = g.land; vv = vg; continue; }
    let vmax = t.speed[ni];
    for (const g of t.gates) { const d = t.forward(ni, g.launch); if (d >= 0 && d < 200 / t.ds) vmax = Math.max(vmax, 75); }
    const vn = Math.min(vmax, Math.sqrt(vv * vv + 2 * 7.5 * (1 - vv / 92) * t.ds));
    time += t.ds / Math.max(0.5, (vv + vn) / 2); vv = vn; i = ni;
    if (t.closed && i === 0 && time > 10) break;
  }
  return { v, tm };
}
interface Ramp { id: string; s: number; len?: number; h?: number; lat?: number; w?: number; flight?: number }
const META: Record<string, { start: number; raceLen: number; drift: [number, number, string][] }> = {
  'ny-rainlight': { start: 36, raceLen: 3560, drift: [[1026, 1354, 'Belgian Block Bends'], [1676, 1930, 'Anchorage Curve']] },
  'ny-lumen': { start: 0, raceLen: L.x.length * L.ds, drift: [[350, 460, 'Clock Corner'], [690, 802, 'Iron Corner'], [1689, 2199, 'The Flyover']] },
};
function checkRamp(name: string, t: Track, r: Ramp) {
  const M = META[name], len = r.len ?? 16, h = r.h ?? 1.5, flight = r.flight ?? 70, lat = r.lat ?? 0;
  const i0 = idx(t, r.s), out: string[] = [], bad: string[] = [];
  out.push(`\n## ${name} ${r.id}: s ${r.s}, len ${len}, h ${h}, w ${r.w ?? 'full'}, lat ${lat}, flight ${flight}`);
  const raceM = t.closed ? r.s : r.s - M.start;
  if (raceM < 150 || r.s > M.start + M.raceLen - 250) bad.push(`rule 1: race m ${f0(raceM)}`);
  let dh = 0; for (let k = 0; k <= 105 / t.ds; k++) dh = Math.max(dh, Math.abs(wrap(head(t, idx(t, r.s + k * t.ds)) - head(t, i0))));
  if (dh > 0.25) bad.push(`rule 2: turns ${f2(dh)} rad`);
  let minHW = 99; for (let k = 30; k <= 110; k += t.ds) minHW = Math.min(minHW, t.halfW[idx(t, r.s + k)]);
  if (minHW < 4) bad.push(`rule 3: halfW ${f1(minHW)}`);
  const v0 = Math.min(t.speed[i0], 55); let minP = 99, minPs = 0;
  for (let k = 0; k <= 110; k += t.ds) { const p = t.speed[idx(t, r.s + k)]; if (p < minP) { minP = p; minPs = r.s + k; } }
  if (minP < v0 - 2) bad.push(`rule 4: profile ${f1(minP)} at s ${f0(minPs)} < v0 ${f1(v0)} - 2`);
  for (const g of t.gates) for (const gs of [g.launch * t.ds, g.land * t.ds]) {
    const d = Math.max(0, r.s - 15 - gs, gs - (r.s + 105)); if (d < 60) bad.push(`rule 5: ${f0(d)} m from gate s ${f0(gs)}`);
  }
  for (const [a, b, n] of M.drift) if (r.s - 15 < b && r.s + 105 > a) bad.push(`rule 6: overlaps ${n} ${a}-${b}`);
  for (const D of [30, 50, 70, 90]) { // straight flights off the lip, from the kicker's centre
    const iT = idx(t, r.s + D), x0 = t.x[i0] + t.rx[i0] * lat, z0 = t.z[i0] + t.rz[i0] * lat, x1 = t.x[iT] + t.rx[iT] * lat, z1 = t.z[iT] + t.rz[iT] * lat;
    for (let k = 0; k <= D; k += t.ds) { const u = k / D, i = idx(t, r.s + k); const px = x0 + (x1 - x0) * u, pz = z0 + (z1 - z0) * u;
      const l = (px - t.x[i]) * t.rx[i] + (pz - t.z[i]) * t.rz[i]; if (Math.abs(l) > t.halfW[i] - 2.6) { bad.push(`rule 7: flight ${D} off by ${f1(Math.abs(l) - t.halfW[i] + 2.6)} at s ${f0(r.s + k)}`); break; } }
  }
  { const D = clamp(flight, 30, 90), apex = clamp(0.12 * D, 4, 10), iT = idx(t, r.s + D), y0 = t.y[i0] + h, y1 = t.y[iT] + 0.3; let top = 0, topS = 0;
    for (let k = 0; k <= D; k += t.ds) { const u = k / D, y = y0 + (y1 - y0) * u + apex * glideShape(u), up = y - t.y[idx(t, r.s + k)]; if (up > top) { top = up; topS = r.s + k; } }
    out.push(`nominal flight (35 m/s, wing 1): D ${f0(D)}, apex ${f1(apex)}, highest ${f1(top)} m over the road at s ${f0(topS)}`);
    if (top > 12) bad.push(`rule 8: ${f1(top)} m`); }
  if (len < 8 || len > 30 || h < 0.5 || h > 2.5 || 2 * h / len > 0.35) bad.push(`rule 9: len ${len} h ${h} slope ${f2(2 * h / len)}`);
  if (r.w !== undefined && (r.w < 4 || Math.abs(lat) + r.w / 2 > t.halfW[i0])) bad.push(`rule 9: w ${r.w} at lat ${lat} (halfW ${f1(t.halfW[i0])})`);
  out.push(`rules: ${bad.length ? bad.join('; ') : 'all pass'}`);
  const { v } = speeds(t), vLip = v[i0];
  out.push(`profile: lip ${f0(t.speed[i0] * 3.6)} km/h; min over the next 110 m ${f0(minP * 3.6)} km/h at s ${f0(minPs)}; ideal-line lip speed ${f0(vLip * 3.6)} km/h`);
  let corner = ''; for (let k = 0; k <= 260; k += t.ds) { const p = t.speed[idx(t, r.s + k)]; if (p < 27) { corner = `first profile under 100 km/h: s ${f0(r.s + k)} (${f0(p * 3.6)} km/h)`; break; } }
  out.push(corner || 'no profile under 100 km/h within 260 m');
  for (const boost of [1, 1.08]) {
    const vv = vLip * boost, row: string[] = [];
    for (const [c, wl] of CARS) { const D = clamp(flight * wl * vv / 35, 30, 90); row.push(`${c} ${f0(D)}`); }
    out.push(`  D at ${f0(vv * 3.6)} km/h: ${row.join(', ')}; air ${f1(clamp(flight * vv / 35, 30, 90) / vv)} s (albatross)`);
  }
  if (r.w !== undefined) { const offs: string[] = []; for (let s = r.s - len - 60; s <= r.s; s += 10) offs.push(`${s}:${f1(t.lineOff[idx(t, s)])}`);
    out.push(`racing line lateral (kicker spans ${f1(lat - r.w / 2)}..${f1(lat + r.w / 2)}; a car is 1.9 m wide): ${offs.join(' ')}`); }
  console.log(out.join('\n'));
}
checkRamp('ny-rainlight', R, { id: 'bascule, LAYOUT (len 40, h 2.6)', s: 1430, len: 40, h: 2.6, flight: 80 });
checkRamp('ny-rainlight', R, { id: 'bascule, contract-legal (len 30, h 2.5), flight 70', s: 1430, len: 30, h: 2.5, flight: 70 });
checkRamp('ny-rainlight', R, { id: 'bascule, flight 60', s: 1430, len: 30, h: 2.5, flight: 60 });
checkRamp('ny-lumen', L, { id: 'tow flatbed, LAYOUT (w 3, lat 3.6)', s: 490, len: 8.5, h: 1.4, w: 3, lat: 3.6, flight: 70 });
checkRamp('ny-lumen', L, { id: 'tow flatbeds x2 (w 5, lat 0.5)', s: 490, len: 9, h: 1.4, w: 5, lat: 0.5, flight: 70 });
checkRamp('ny-lumen', L, { id: 'steam plates, LAYOUT (w 4.5, lat -3.4)', s: 1176, len: 10, h: 1.6, w: 4.5, lat: -3.4, flight: 70 });
checkRamp('ny-lumen', L, { id: 'steam plates (w 6, lat -1.6)', s: 1176, len: 10, h: 1.6, w: 6, lat: -1.6, flight: 70 });

// ---- gates: the line, the dive, the ring easing, the El, landing vy
const EL = { girderTop: 12.9, rail: 11.8, trainRoof: 15.6, x: -640 };
for (const [name, t] of [['ny-rainlight', R], ['ny-lumen', L]] as const) t.gates.forEach((g, gi) => {
  const [x0, y0, z0] = g.start, [x1, y1, z1] = g.target;
  console.log(`\n## ${name} gate ${gi}: lip s ${f0(g.launch * t.ds)}, land s ${f0(g.land * t.ds)}, span ${f1(g.span)}, game apex ${f1(g.apex)}, side ${g.side}`);
  const isLeap = x1 < -600;
  for (const ap of isLeap ? [g.apex, 9, 10, 12] : [g.apex]) {
    const line = (u: number) => y0 + (y1 - y0) * u + ap * glideShape(u);
    const uEl = isLeap ? (x0 - EL.x) / (x0 - x1) : 0.5, yL = line(uEl);
    // gate dive: depth 6 * (1 - smoothstep(.8,.95,t)) from t .35, never within 3 m of ground (street 5.5 / water 0)
    const ground = isLeap ? 5.5 : 0, drop = Math.min(6, Math.max(0, yL - ground - 3));
    // ring at t .5 (r 5), easing up to 4 m, assumed linear over |t - tr| < 0.2
    const ease = (u: number) => 4 * Math.max(0, 1 - Math.abs(u - 0.5) / 0.2);
    const yDive = yL - drop, yDiveRing = yL - Math.max(0, drop - ease(uEl));
    const msg = isLeap ? `over the El (t ${f2(uEl)}): line ${f1(yL)} (girders ${f1(yL - EL.girderTop)} m under, train roof ${f1(yL - EL.trainRoof)} m under); full dive ${f1(yDive)} (${f1(yDive - EL.trainRoof)} m over the roof); with the ring's easing ${f1(yDiveRing)} (${f1(yDiveRing - EL.trainRoof)} m over the roof)`
      : `mid-glide over water: line ${f1(yL)}, full dive ${f1(yDive)} (3 m floor ${f1(ground + 3)}), with the ring's easing ${f1(yDiveRing)}`;
    console.log(`apex ${f1(ap)}: ${msg}; ring {gate:${gi}, t:0.5} at (${f1(x0 + (x1 - x0) * 0.5)}, ${f1(line(0.5))}, ${f1(z0 + (z1 - z0) * 0.5)})`);
    for (const vh of [70, 50]) {
      const vy = (u: number) => ((y1 - y0) + ap * 32 * u * (1 - u) * (1 - 2 * u)) * vh / g.span;
      console.log(`   ${vh} m/s: line vy at t .95 ${f1(vy(0.95))}, .98 ${f1(vy(0.98))}, 1.0 ${f1(vy(1))}; air ${f1(g.span / vh)} s`);
    }
  }
});
for (const [name, t] of [['ny-rainlight', R], ['ny-lumen', L]] as const) {
  const { v, tm } = speeds(t), row: string[] = [];
  for (const s of name === 'ny-rainlight' ? [252, 400, 436, 842, 1056, 1390, 1430, 1520, 1610, 2158, 2558, 2772, 3078, 3476, 3596] : [424, 490, 728, 1110, 1176, 1440, 1655, 2045, 2277, 2675, 2790]) {
    const i = idx(t, s); row.push(tm[i] === 0 ? `${s}: glided` : `${s}: ${f1(tm[i])} s ${f0(v[i] * 3.6)}`);
  }
  console.log(`\n## ${name} clock: ${row.join(' | ')}`);
}
