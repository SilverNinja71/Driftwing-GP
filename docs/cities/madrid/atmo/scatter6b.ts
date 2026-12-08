// Scratch estimate of Madrid's tree scatter: instances placed per zone, and what the race camera draws
// (calls, triangles) per quality preset, using the game's cell scheme (160 m near cells, 400 m far cells,
// one call per kind per visible cell, LOD1 past 0.6 x sceneryDistance). Approximate, for the design doc.
import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';

const tracks = [new Track(R.paseoDorado()), new Track(R.anilloCaldera())];
const TRI: Record<string, [number, number]> = { plane: [340, 64], grove: [320, 40], poplar: [296, 44], pine: [472, 50], cypress: [192, 90], bush: [80, 40] };
const RAD: Record<string, number> = { plane: 4.0, grove: 10.8, poplar: 3.1, pine: 4.4, cypress: 1.4, bush: 1.6 };
let seed = 12345; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
// clearance to the nearest corridor edge (halfW + 2.6 m shoulder) of either route
function clearance(x: number, z: number) {
  let best = 1e9;
  for (const t of tracks) for (let i = 0; i < t.x.length; i += 2) {
    const d = Math.hypot(x - t.x[i], z - t.z[i]) - t.halfW[i] - 2.6;
    if (d < best) best = d;
  }
  return best;
}
interface It { x: number; z: number; kind: string; zone: string; far: boolean; keep: number; minQ: number; route: number }
let ROUTE = -1;
let MINQ = 0;
const items: It[] = [];
const excl = (x: number, z: number) =>
  Math.hypot(x + 280, z + 1000) < 45 || // circuit S/F crowds
  (z > -1500 && z < -1440 && (Math.abs(x) < 40 || Math.abs(x + 280) < 40)) || // rail bridges
  Math.hypot(x + 48, z) < 42 || // Plaza de la Diosa
  ((x / 135) ** 2 + ((z + 900) / 160) ** 2 < 1) || // La Caldera and its plazas
  Math.hypot(x - 16, z + 1272) < 75 || // Glorieta del Globo
  (z < -1385 && z > -1900 && x > -230 && x < 230) || // tower district plazas
  Math.hypot(x, z + 550) < 26; // the column
let ROW = -1;
function add(x: number, z: number, kind: string, zone: string) {
  if (excl(x, z)) return;
  const c = clearance(x, z);
  if (c < 4.5 + RAD[kind]) return;
  const r = rnd(); items.push({ x, z, kind, zone, far: c > 160, keep: ROW < 0 ? r : (ROW++ % 2 ? 0.99 : 0), minQ: MINQ, route: ROUTE });
}
// A) avenue rows of plane trees, 2 per side (18.5 m and 25 m), 9 m apart, staggered
ROW = 0;
const avenue: [number, number, number][] = [[0, 560, 690], [0, 1150, 1840], [1, 0, 650], [1, 1390, 1540], [1, 2030, 2494]];
for (const [ti, a, b] of avenue) {
  const t = tracks[ti]; ROUTE = ti;
  for (let s = a; s < b; s += 10) for (const side of [-1, 1]) for (const [lat, off] of [[18.5, 0]]) {
    const i = Math.min(t.x.length - 1, Math.round((s + off) / t.ds));
    add(t.x[i] + t.rx[i] * lat * side, t.z[i] + t.rz[i] * lat * side, 'plane', 'avenues');
  }
}
ROW = -1; ROUTE = -1;
const fill = (x0: number, x1: number, z0: number, z1: number, per: number, pick: () => string, zone: string, skip?: (x: number, z: number) => boolean) => {
  const n = Math.round(((x1 - x0) * (z1 - z0)) / per);
  for (let k = 0; k < n; k++) { const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0); if (skip?.(x, z)) continue; add(x, z, pick(), zone); }
};
// B) Parque de la Alameda: belts on its west and north edges, a thin grove inside, the lake left open
const alam = () => 'plane';
const lake = (x: number, z: number) => x > 420 && x < 620 && z > -110 && z < -50;
fill(140, 170, -420, 250, 200, alam, 'alameda');
fill(170, 1100, -420, -390, 200, alam, 'alameda');
MINQ = 1; fill(170, 1100, -390, 250, 4000, () => 'grove', 'alameda', lake); MINQ = 0;
// C) Plaza de España's garden
fill(-850, -750, -55, 35, 200, () => 'plane', 'espana');
// D) Jardines de la Cuesta
fill(-1300, -920, -130, 250, 700, () => (rnd() < 0.35 ? 'pine' : 'cypress'), 'cuesta');
// E) poplars on the canal's west bank, two rows
ROW = 0;
for (let z = -1000; z < 1300; z += 11) add(-1508, z, 'poplar', 'westbank');
for (let z = -1000; z < 300; z += 11) add(-1452, z + 5.5, 'poplar', 'eastbank');
// F) stone pines along the back of the beach
for (let z = 450; z < 860; z += 12) add(-1330, z, 'pine', 'beach');
ROW = -1;
// G) Casa de Campo: holm oak and stone pine
fill(-2400, -1545, -1000, 1600, 2000, () => 'grove', 'casadecampo');
// H) scrub on the escarpment outside the gardens

// I) the river terrace north of the beach: pines and poplars on lawns
MINQ = 0; fill(-1420, -1300, -600, 450, 900, () => 'pine', 'terrace');

const byZone = new Map<string, Map<string, number>>();
for (const it of items) { const m = byZone.get(it.zone) ?? new Map(); m.set(it.kind, (m.get(it.kind) ?? 0) + 1); byZone.set(it.zone, m); }
console.log('placed (density 1):', items.length);
for (const [z, m] of byZone) console.log(' ', z, [...m].map(([k, n]) => `${k} ${n}`).join(', '));

function rdist(ti: number, x: number, z: number) { const t = tracks[ti]; let b = 1e9; for (let i = 0; i < t.x.length; i += 2) b = Math.min(b, Math.hypot(x - t.x[i], z - t.z[i])); return b; }
const RD = items.map((it) => [rdist(0, it.x, it.z), rdist(1, it.x, it.z)]);
for (const ti of [0, 1]) { const n = items.filter((it, k) => RD[k][ti] < 720 && (it.route < 0 || it.route === ti)).length; console.log(`route ${ti}: ${n} items within 720 m`); }
const Q = { Low: [0.45, 380], Medium: [0.75, 650], High: [1, 850], Ultra: [1.25, 1100] } as const;
const HALF = (91.5 / 2) * Math.PI / 180;
for (const [qi, [q, [dens, dist]]] of Object.entries(Q).entries()) {
  const keptAll = items.map((it, k) => ({ it, k })).filter(({ it }) => (it.keep === 0.99 ? dens >= 0.75 : it.keep <= dens) && it.minQ <= qi);
  const cellsFor = (ti: number) => {
  const kept = keptAll.filter(({ it, k }) => RD[k][ti] < 720 && (it.route < 0 || it.route === ti)).map(({ it, k }) => ({ ...it, far: RD[k][ti] >= 150 }));
  const cells = new Map<string, { kind: string; far: boolean; xs: number[]; zs: number[] }>();
  for (const it of kept) {
    const size = it.far ? 400 : 160;
    const key = `${it.far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}|${it.kind}`;
    let c = cells.get(key); if (!c) cells.set(key, (c = { kind: it.kind, far: it.far, xs: [], zs: [] }));
    c.xs.push(it.x); c.zs.push(it.z);
  }
  const cl = [...cells.values()].map((c) => {
    const cx = c.xs.reduce((a, b) => a + b, 0) / c.xs.length, cz = c.zs.reduce((a, b) => a + b, 0) / c.zs.length;
    let r = 0; for (let i = 0; i < c.xs.length; i++) r = Math.max(r, Math.hypot(c.xs[i] - cx, c.zs[i] - cz) + RAD[c.kind] * 1.3);
    let nearest = 1e9; return { ...c, cx, cz, r, n: c.xs.length, nearest };
  });
  return { cl, kept: kept.length };
  };
  const per = [cellsFor(0), cellsFor(1)];
  const res: { calls: number; tris: number; inst: number; where: string; shadowTrees: number }[] = [];
  for (const [ti, t] of tracks.entries()) { const cl = per[ti].cl; for (let s = 0; s < t.length; s += 25) {
    const i = Math.round(s / t.ds); const hx = t.tx[i], hz = t.tz[i];
    const px = t.x[i] - hx * 7, pz = t.z[i] - hz * 7;
    let calls = 0, tris = 0, inst = 0, shadowTrees = 0;
    for (const c of cl) {
      const dx = c.cx - px, dz = c.cz - pz, d = Math.hypot(dx, dz);
      if (d - c.r > dist) continue;
      if (d > c.r) { const ang = Math.acos(Math.max(-1, Math.min(1, (dx * hx + dz * hz) / d))); if (ang > HALF + Math.asin(Math.min(1, c.r / d))) continue; }
      // nearest tree for the LOD switch
      let near = 1e9; for (let k = 0; k < c.n; k++) near = Math.min(near, Math.hypot(c.xs[k] - px, c.zs[k] - pz));
      const simple = c.far || near > 0.6 * dist;
      calls++; inst += c.n; tris += c.n * TRI[c.kind][simple ? 1 : 0];
      if (!c.far && c.kind !== 'bush') for (let k = 0; k < c.n; k++) if (Math.abs(c.xs[k] - t.x[i]) < 70 && Math.abs(c.zs[k] - t.z[i]) < 70) shadowTrees++;
    }
    res.push({ calls, tris, inst, where: `${ti ? 'anillo' : 'paseo'} s${s}`, shadowTrees });
  } }
  const sorted = (f: (r: typeof res[0]) => number) => res.map(f).sort((a, b) => a - b);
  const p = (arr: number[], q: number) => arr[Math.min(arr.length - 1, Math.floor(q * arr.length))];
  const C = sorted((r) => r.calls), T = sorted((r) => r.tris), S = sorted((r) => r.shadowTrees);
  for (const tag of ["paseo", "anillo"]) { const rr = res.filter((r) => r.where.startsWith(tag)); const cc = rr.map((r) => r.calls).sort((a, b) => a - b), tt = rr.map((r) => r.tris).sort((a, b) => a - b); console.log(`  ${q} ${tag}: calls median ${cc[cc.length >> 1]} max ${cc[cc.length - 1]}, tris median ${tt[tt.length >> 1]} max ${tt[tt.length - 1]}`); }
  const worst = res.reduce((a, b) => (b.tris > a.tris ? b : a));
  const worstC = res.reduce((a, b) => (b.calls > a.calls ? b : a));
  console.log(`${q}: kept paseo ${per[0].kept} anillo ${per[1].kept}; calls median ${p(C, 0.5)} p95 ${p(C, 0.95)} max ${C[C.length - 1]} (${worstC.where}); tris median ${p(T, 0.5)} p95 ${p(T, 0.95)} max ${T[T.length - 1]} (${worst.where}); shadow trees p95 ${p(S, 0.95)} max ${S[S.length - 1]}`);
}
