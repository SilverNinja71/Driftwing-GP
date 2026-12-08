// Scratch (GAMEPLAY.md), check.ts with the ramps moved (Serac 1484, circuit 600): the OLD contract's validateRamps rules, ramp flights per car, ring heights,
// gate dive windows (tEnter), open-edge drops, landmark clearance from flights (check-world rule e),
// and crowd and camera spots mapped to s and side. Reads the layout's tracks; changes nothing.
// npx tsx /tmp/claude-0/s/739445758018/scratchpad/cities/everest/gp/check.ts   (from /home/user/driftwing-gp)
import { tracks, places } from '../scripts/place';
import { glideShape } from '../scripts/track';
import { naturalHeight, CLOUD_Y } from '../scripts/everestTerrain';

const W = tracks.windhorse, C = tracks.basecamp;
const RAMP = { len: 16, height: 1.5, flight: 70, wingSpeed: 22 };
const TRAITS: Record<string, number> = { albatross: 1, petrel: 0.85, puffin: 0.95, kittiwake: 1.25, shearwater: 1.1, cormorant: 0.8, gannet: 1.05, skua: 1.2 };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const hdg = (T: any, i: number) => Math.atan2(T.tx[i], T.tz[i]);
const deg = (r: number) => (r * 180) / Math.PI;
const idx = (T: any, s: number) => { const n = T.closed ? T.n : T.n; let i = Math.round(s / T.ds); if (T.closed) i = ((i % n) + n) % n; return i; };
const latOf = (T: any, i: number, x: number, z: number) => (x - T.x[i]) * T.rx[i] + (z - T.z[i]) * T.rz[i];
const out: string[] = [];
const P = (s: string) => out.push(s);

interface Ramp { route: 'windhorse' | 'basecamp'; name: string; at: number; vA: number; vD: number }
const ramps: Ramp[] = [
  { route: 'windhorse', name: 'Moraine Kicker (sprint)', at: 1316, vA: 235 / 3.6, vD: 165 / 3.6 },
  { route: 'windhorse', name: 'Serac Kicker (sprint, moved)', at: 1484, vA: 223 / 3.6, vD: 174 / 3.6 },
  { route: 'basecamp', name: 'Snout Kicker (circuit, new)', at: 600, vA: 190 / 3.6, vD: 142 / 3.6 },
];
const gatesOf = (T: any) => T.gates as any[];
const gantries = (T: any) => (T.closed ? [0] : [T.startIndex * T.ds, T.finishIndex * T.ds]);
const zones = (T: any) => T.def.driftZones as { from: number; to: number; name: string }[];

for (const r of ramps) {
  const T = r.route === 'windhorse' ? W : C;
  const i0 = idx(T, r.at);
  const raceLen = T.closed ? T.length : (T.finishIndex - T.startIndex) * T.ds;
  const raceAt = T.closed ? r.at : r.at - T.startIndex * T.ds;
  P(`\n== ${r.name}: s ${r.at}, race m ${raceAt.toFixed(0)} of ${raceLen.toFixed(0)}  (${T.x[i0].toFixed(1)}, ${T.y[i0].toFixed(1)}, ${T.z[i0].toFixed(1)}) bearing ${((deg(hdg(T, i0)) + 180 + 360) % 360).toFixed(0)}`);
  P(`  rule at in [150, len-250]: ${raceAt >= 150 && raceAt <= raceLen - 250 ? 'ok' : 'FAIL'}`);
  let maxTurn = 0;
  for (let d = 0; d <= 90; d += T.ds) maxTurn = Math.max(maxTurn, Math.abs(wrap(hdg(T, idx(T, r.at + d)) - hdg(T, i0))));
  P(`  heading change over 90 m after the lip: ${maxTurn.toFixed(3)} rad ${maxTurn <= 0.25 ? 'ok' : 'FAIL'}`);
  const Dnom = clamp(RAMP.flight, 30, Math.min(90, 35 * 2.6));
  for (const D of [30, Dnom, 90]) {
    const iT = idx(T, r.at + D);
    P(`  landing at D ${D}: s ${(r.at + D).toFixed(0)} halfW ${T.halfW[iT].toFixed(1)} profile ${T.speed[iT].toFixed(1)} m/s ${T.halfW[iT] >= 4 && T.speed[iT] >= 25 ? 'ok' : 'FAIL'}`);
  }
  // distance to gates and gantries, drift zones
  for (const g of gatesOf(T)) {
    const dk = Math.min(...[g.kickFrom, g.launch, g.land].map((k: number) => { let d = k * T.ds - r.at; if (T.closed) d = ((d % T.length) + T.length * 1.5) % T.length - T.length / 2; return d; }).map((d) => (d > 90 ? d - 90 : d < -RAMP.len ? -RAMP.len - d : 0)));
    P(`  nearest gate kicker/landing beyond the ramp+90 m flight: ${dk.toFixed(0)} m ${dk >= 60 ? 'ok' : 'FAIL'}`);
  }
  for (const gs of gantries(T)) {
    let d = gs - r.at; if (T.closed) d = ((d % T.length) + T.length * 1.5) % T.length - T.length / 2;
    const gap = d > 90 ? d - 90 : d < -RAMP.len ? -RAMP.len - d : 0;
    P(`  gantry at s ${gs.toFixed(0)}: ${gap.toFixed(0)} m from the ramp and its longest flight (need 40 / 60): ${gap >= 60 ? 'ok' : 'FAIL'}`);
  }
  for (const z of zones(T)) if (r.at + 90 > z.from && r.at - RAMP.len < z.to) P(`  overlaps drift zone ${z.name} (incl. a 90 m flight): ${r.at - RAMP.len < z.to && r.at > z.from ? 'FAIL' : 'flight only (allowed)'}`);
  const nextZ = zones(T).map((z) => (z.from - r.at + (T.closed ? T.length : 0)) % (T.closed ? T.length : 1e9)).filter((d) => d > 0).sort((a, b) => a - b)[0];
  P(`  next drift zone starts ${nextZ?.toFixed(0)} m after the lip`);
  // nominal flight inside the corridor, for lip lat 0 and +-(halfW-2)
  for (const lat0 of [0, -(T.halfW[i0] - 2), T.halfW[i0] - 2]) {
    const iT = idx(T, r.at + Dnom);
    const latT = clamp(lat0, -(T.halfW[iT] - 2), T.halfW[iT] - 2);
    const sx = T.x[i0] + T.rx[i0] * lat0, sz = T.z[i0] + T.rz[i0] * lat0;
    const tx = T.x[iT] + T.rx[iT] * latT, tz = T.z[iT] + T.rz[iT] * latT;
    let worst = -1e9, hint = i0;
    for (let k = 0; k <= 50; k++) {
      const u = k / 50, x = sx + (tx - sx) * u, z = sz + (tz - sz) * u;
      hint = T.nearestLocal(x, z, hint, 30);
      worst = Math.max(worst, Math.abs(latOf(T, hint, x, z)) - (T.halfW[hint] - 1));
    }
    P(`  nominal flight from lat ${lat0.toFixed(1)}: worst |lat| - (halfW-1) = ${worst.toFixed(2)} ${worst <= 0 ? 'ok' : 'FAIL'}`);
  }
  // flights per car (D, apex, air time) at the measured lip speeds of A and D cars
  for (const [car, wl] of Object.entries(TRAITS)) {
    const v = ['albatross', 'petrel'].includes(car) ? r.vA : ['puffin', 'kittiwake'].includes(car) ? r.vD : (r.vA + r.vD) / 2;
    const D = clamp(RAMP.flight * wl, 30, Math.min(90, v * 2.6));
    const apex = clamp(0.12 * D, 4, 10);
    const iT = idx(T, r.at + D);
    P(`  ${car.padEnd(10)} wingLift ${wl.toFixed(2)} lip ${(v * 3.6).toFixed(0)} km/h: D ${D.toFixed(0)} m, apex ${apex.toFixed(1)} m, air ${(D / v).toFixed(2)} s, lands s ${(r.at + D).toFixed(0)} (profile ${(T.speed[iT] * 3.6).toFixed(0)} km/h)`);
  }
  // ring 42 m past the lip on the nominal flight
  const sRing = r.at + 42, iR = idx(T, sRing), iT = idx(T, r.at + Dnom);
  const y0 = T.y[i0] + RAMP.height, y1 = T.y[iT] + 0.3, t = 42 / Dnom;
  const yR = y0 + (y1 - y0) * t + clamp(0.12 * Dnom, 4, 10) * glideShape(t);
  P(`  ring at s ${sRing}: nominal flight y ${yR.toFixed(1)} = road + ${(yR - T.y[iR]).toFixed(1)} m (t ${t.toFixed(2)}); layout ring y 138.0`);
}

// gates: tEnter (line back over the road corridor), heights, dive windows
for (const [id, T] of Object.entries(tracks) as [string, any][]) for (const [gi, g] of (T.gates as any[]).entries()) {
  let tEnter = 1, hint = g.land;
  let maxDrop = 0, tMaxDrop = 0;
  const over: string[] = [];
  for (let k = 100; k >= 0; k--) {
    const t = k / 100;
    const x = g.start[0] + (g.target[0] - g.start[0]) * t, z = g.start[2] + (g.target[2] - g.start[2]) * t;
    const y = g.start[1] + (g.target[1] - g.start[1]) * t + g.apex * glideShape(t);
    const i = T.nearestGlobal(x, z);
    const onRoad = Math.abs(latOf(T, i, x, z)) <= T.halfW[i] && Math.abs(T.y[i] - y) < 25;
    if (onRoad && tEnter === t + 0.01) tEnter = t; // contiguous run back from the target
    if (k === 100 && onRoad) tEnter = 1;
    if (k === 100 && !onRoad) tEnter = 1.01;
    const ground = Math.max(naturalHeight(x, z), id === 'windhorse' && gi === 1 ? -1e9 : -1e9);
    const drop = y - Math.max(ground, CLOUD_Y);
    if (drop > maxDrop) { maxDrop = drop; tMaxDrop = t; }
    if (k % 10 === 0) over.push(`t ${t.toFixed(1)}: ${onRoad ? 'road s ' + (i * T.ds).toFixed(0) : 'off'} y ${y.toFixed(0)} ground ${naturalHeight(x, z).toFixed(0)}`);
  }
  P(`\n== ${id} gate ${gi}: span ${g.span.toFixed(0)} m apex ${g.apex.toFixed(1)} bearing ${((deg(g.bearing) + 180 + 360) % 360).toFixed(0)} lip s ${(g.launch * T.ds).toFixed(0)} land s ${(g.land * T.ds).toFixed(0)} kickFrom s ${(g.kickFrom * T.ds).toFixed(0)}`);
  P(`  tEnter (line over the road corridor again, from the target back): ${tEnter.toFixed(2)}; dive from ${Math.max(0.55, tEnter).toFixed(2)}; deepest drop under the line ${maxDrop.toFixed(0)} m at t ${tMaxDrop.toFixed(2)}`);
  P('  ' + over.reverse().join(' | '));
  // road round vs glide (profile time)
  let tRoad = 0;
  for (let i = g.launch; i !== g.land; i = (i + 1) % T.n) tRoad += T.ds / Math.max(8, T.speed[i]);
  P(`  road round ${(T.forward(g.launch, g.land) * T.ds).toFixed(0)} m, profile time ${tRoad.toFixed(1)} s; glide ~${(g.span / 33).toFixed(1)} s at 33 m/s`);
}

// open edges: drop beyond the edge
const edge = (T: any, from: number, to: number, side: number, name: string) => {
  let minDrop = 1e9, maxDrop = 0, list: string[] = [];
  for (let s = from; s <= to; s += 30) {
    const i = idx(T, s);
    const drops = [3, 10, 25].map((d) => { const lat = side * (T.halfW[i] + T.shoulder + d); const x = T.x[i] + T.rx[i] * lat, z = T.z[i] + T.rz[i] * lat; return T.y[i] - Math.max(naturalHeight(x, z), T.def.id === 'basecamp' ? 112 : -1e9); });
    minDrop = Math.min(minDrop, drops[1]); maxDrop = Math.max(maxDrop, drops[2]);
    list.push(`${s}:${drops.map((d) => d.toFixed(0)).join('/')}`);
  }
  P(`\n== open edge ${name} (s ${from}-${to}, ${side < 0 ? 'left' : 'right'}): drop at edge+3/+10/+25 m: ${list.join(' ')}`);
};
edge(W, 3660, 4040, -1, 'Sky Ledge');
edge(W, 3660, 4040, 1, 'Sky Ledge (rock wall side, for reference)');
edge(W, 4045, 4230, -1, 'arete left');
edge(W, 4045, 4230, 1, 'arete right');
edge(C, 1170, 1300, 1, 'tarn shore (to the water at 112)');
// racing line offset on the ledge (inside edge = left?)
{ const T = W; const l: string[] = []; for (let s = 3660; s <= 4040; s += 20) { const i = idx(T, s); l.push(`${s}:${T.lineOff[i].toFixed(1)}/${T.halfW[i].toFixed(1)}/${(1 / Math.max(1e-4, Math.abs(T.curv[i]))).toFixed(0)}${T.curv[i] < 0 ? 'L' : 'R'}`); }
  P(`  ledge racing line lat/halfW/radius: ${l.join(' ')}`); }

// landmarks over 10 m within 20 m of glide lines and ramp flights (rule e), and spots mapped to s
const segs: { name: string; ax: number; az: number; bx: number; bz: number }[] = [];
for (const [id, T] of Object.entries(tracks) as [string, any][]) for (const [gi, g] of (T.gates as any[]).entries()) segs.push({ name: `${id} gate ${gi}`, ax: g.start[0], az: g.start[2], bx: g.target[0], bz: g.target[2] });
for (const r of ramps) { const T = r.route === 'windhorse' ? W : C; const a = idx(T, r.at), b = idx(T, r.at + 90); segs.push({ name: r.name, ax: T.x[a], az: T.z[a], bx: T.x[b], bz: T.z[b] }); }
const segD = (s: typeof segs[0], x: number, z: number) => { const dx = s.bx - s.ax, dz = s.bz - s.az; const t = clamp(((x - s.ax) * dx + (z - s.az) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(s.ax + dx * t - x, s.az + dz * t - z); };
P('\n== rule e: items over 10 m tall within 30 m of a flight line');
for (const p of places) if ((p.h ?? 0) > 10 && p.r > 0) for (const s of segs) { const d = segD(s, p.x, p.z) - p.r; if (d < 30) P(`  ${p.id} (h ${p.h}) ${d.toFixed(1)} m from ${s.name} ${d < 20 ? '<< under 20' : ''}`); }
P('\n== spots mapped to s and side');
const spot = (name: string, x: number, z: number) => {
  for (const [id, T] of Object.entries(tracks) as [string, any][]) { const i = T.nearestGlobal(x, z); const lat = latOf(T, i, x, z); const d = Math.hypot(T.x[i] - x, T.z[i] - z); if (d < 120) P(`  ${name.padEnd(28)} ${id.padEnd(9)} s ${(i * T.ds).toFixed(0).padStart(5)} side ${lat > 0 ? '+1 (right)' : '-1 (left) '} lat ${lat.toFixed(1)}  road y ${T.y[i].toFixed(1)}`); }
};
for (const p of places) if (p.kind === 'crowd') spot(p.id, p.x, p.z);
spot('balcony cam (194,-2902)', 194, -2902); spot('far-rim cam (200,-3013)', 200, -3013); spot('White Chorten', 27, -96); spot('Snout chorten', 147.5, -1374);
console.log(out.join('\n'));
