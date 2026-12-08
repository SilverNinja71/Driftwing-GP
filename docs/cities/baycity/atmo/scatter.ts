// Scratch estimate of the bay city's scenery: instances placed per zone (ATMOSPHERE.md section 3.2), and what
// the race camera draws per quality preset, using the game's scheme: each route scatters only within 720 m of
// its own centre line (near band < 150 m), items bucket into 160 m near cells and 400 m far cells, one call per
// kind per visible cell, LOD1 in far cells and in near cells whose nearest item is past 0.6 x the scenery
// distance. Rows (city fabric and promenade palms) use exact places (the `rows` hook); the rest is random fill.
// Run: ./node_modules/.bin/tsx scatter.ts   (defaults = the plan in ATMOSPHERE.md 3.2-3.4; env knobs: FABRIC=0 puts the
// houses back in the scenery cells, TILE, LODNEAR, RH1, SCRUBW, BLUFFCYP=1, PARKEUC=1, WORST=1)
import { Track as TrackBay, TrackKnobs } from '../scripts/trackBay.ts';
import { lanternCircuit, foglineSprint } from '../scripts/bayRoutes.ts';
import { bayHeight, bayBiome, GRID, GRID_BOX, GRID_HOLES, RESERVOIR } from '../scripts/bayRegion.ts';

TrackKnobs.on = true;
const tracks: any[] = [new TrackBay(foglineSprint()), new TrackBay(lanternCircuit())];
TrackKnobs.on = false;
const NAMES = ['fogline', 'lantern'];
// LOD0 / LOD1 triangles from trees.ts; radii proposed in section 3.1
const TRI: Record<string, [number, number]> = { cypress: [Number(process.env.CYP ?? 192), 64], eucalyptus: [Number(process.env.EUC ?? 132), 44], scrub: [80, 40], palm: [292, 92], rowhouse: [60, Number(process.env.RH1 ?? 10)], block: [52, 10] };
const RAD: Record<string, number> = { cypress: 3.3, eucalyptus: 3.0, scrub: 1.5, palm: 3.0, rowhouse: 8.0, block: 8.5 };
let seed = 20261207; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
const ROWS = process.env.ROWS !== '0';
const FABRIC = process.env.FABRIC !== '0';
const LOD_NEAR = Number(process.env.LODNEAR ?? 200);
const FAR = process.env.FAR === '1'; // the far fabric: one LOD1 mesh for every house past LOD_NEAR, drawn to the far plane
const fabric: { x: number; z: number; kind: string; zone: string; keep: number }[] = [];

// corridor (halfW + 2.6 m shoulder) and glide lines of both routes, sampled every 2 points
const clearance = (x: number, z: number) => {
  let best = 1e9;
  for (const t of tracks) for (let i = 0; i < t.n; i += 2) { const d = Math.hypot(x - t.x[i], z - t.z[i]) - t.halfW[i] - 2.6; if (d < best) best = d; }
  return best;
};
const glides: [number, number, number, number][] = [];
for (const t of tracks) for (const g of t.gates) glides.push([g.start[0], g.start[2], g.target[0], g.target[2]]);
const segDist = (x: number, z: number, [ax, az, bx, bz]: [number, number, number, number]) => {
  const vx = bx - ax, vz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(x - ax - vx * u, z - az - vz * u);
};
const glideDist = (x: number, z: number) => Math.min(...glides.map((g) => segDist(x, z, g)));
function rdist(ti: number, x: number, z: number) { const t = tracks[ti]; let b = 1e9; for (let i = 0; i < t.n; i += 3) b = Math.min(b, Math.hypot(x - t.x[i], z - t.z[i])); return b; }

interface It { x: number; z: number; kind: string; zone: string; keep: number }
const items: It[] = [];
const MARGIN = 1;
function add(x: number, z: number, kind: string, zone: string, keep = rnd()) {
  if (bayHeight(x, z) < 1) return;
  const r = RAD[kind];
  if (clearance(x, z) < 4 + MARGIN + r) return;
  if (glideDist(x, z) < 4.6 + 4 + MARGIN + r) return;
  items.push({ x, z, kind, zone, keep });
}
// cheap value noise for the cypress groups on the headland folds
const vn = (x: number, z: number) => Math.sin(x * 0.011 + Math.sin(z * 0.007) * 2.1) * Math.cos(z * 0.013 - x * 0.004);
const inHole = (x: number, z: number) => GRID_HOLES.some((h) => x >= h.x0 && x <= h.x1 && z >= h.z0 && z <= h.z1);
const inGrid = (x: number, z: number) => x >= GRID_BOX.x0 && x <= GRID_BOX.x1 && z >= GRID_BOX.z0 && z <= GRID_BOX.z1;

// the area each route scatters: within 720 m of either centre line, sampled on a fine bounding box
let minx = 1e9, maxx = -1e9, minz = 1e9, maxz = -1e9;
for (const t of tracks) for (let i = 0; i < t.n; i++) { minx = Math.min(minx, t.x[i]); maxx = Math.max(maxx, t.x[i]); minz = Math.min(minz, t.z[i]); maxz = Math.max(maxz, t.z[i]); }
minx -= 730; maxx += 730; minz -= 730; maxz += 730;
const near = (x: number, z: number) => Math.min(rdist(0, x, z), rdist(1, x, z));

// --- random fill by biome: [kind, m2 per item near (< 150 m), m2 per item far] with a condition
type Rule = { kind: string; nearN: number; farN: number; when?: (x: number, z: number, h: number) => boolean };
const RULES: Record<string, Rule[]> = {
  headland: [
    { kind: 'scrub', nearN: Number(process.env.SCRUBN ?? 300), farN: 1e12, when: (x, z) => rdist(0, x, z) < Number(process.env.SCRUBW ?? 60) },
    { kind: 'cypress', nearN: 1400, farN: Number(process.env.CYPFAR ?? 3500), when: (x, z) => vn(x, z) > Number(process.env.FOLD ?? 0.25) },  // groups on the folds
  ],
  bluff: [
    { kind: 'eucalyptus', nearN: Number(process.env.EUCN ?? 450), farN: Number(process.env.EUCF ?? 900) },
    { kind: 'cypress', nearN: 700, farN: 2400, when: (x, z, h) => process.env.BLUFFCYP === '1' && (z < -560 || h < 30) },      // the bluff's edge
  ],
  beach: [{ kind: 'scrub', nearN: 500, farN: 1e12 }],
  park: [
    { kind: 'cypress', nearN: 700, farN: 2000 },
    { kind: 'eucalyptus', nearN: 1100, farN: 3000, when: () => process.env.PARKEUC === '1' },
    { kind: 'scrub', nearN: 90, farN: 1e12, when: (x, z) => x > 236 && x < 364 && z > -192 && z < -72 }, // the hydrangea beds
  ],
  waterfront: [],
  city: [],
  downtown: [],                                                                               // downtown filler is in the fabric
  island: [],
};
const zoneArea = new Map<string, number>();
for (let x = minx; x < maxx; x += 14) for (let z = minz; z < maxz; z += 14) {
  const jx = x + rnd() * 14, jz = z + rnd() * 14;
  const d = near(jx, jz);
  if (d > 720) continue;
  const h = bayHeight(jx, jz);
  if (h < 1) continue;
  let biome: string = bayBiome(jx, jz);
  if (biome === 'park' && inGrid(jx, jz) && Math.hypot((jx - RESERVOIR.x) / RESERVOIR.rx, (jz - RESERVOIR.z) / RESERVOIR.rz) < 1.15) continue; // the basin
  zoneArea.set(biome, (zoneArea.get(biome) ?? 0) + 196);
  for (const r of RULES[biome] ?? []) {
    if (r.when && !r.when(jx, jz, h)) continue;
    const N = d < 150 ? r.nearN : r.farN;
    if (rnd() < 196 / N) add(jx + (rnd() - 0.5) * 6, jz + (rnd() - 0.5) * 6, r.kind, biome);
  }
}
// --- rows: the city fabric along every grid street (houses 8.2 m apart, centres 15.5 m off the street line),
// blocks on the low flats (ground under 12 m), and the promenade palms
const houseAt = (x: number, z: number) => {
  if (!inGrid(x, z) || inHole(x, z)) return;
  const b = bayBiome(x, z);
  if (b !== 'city' && b !== 'downtown') return;
  if (near(x, z) > 720) return;
  const kind = b === 'downtown' ? 'block' : 'rowhouse';
  if (kind === 'block' && (Math.round(x / 8.2) + Math.round(z / 8.2)) % 2) return; // blocks are 12 m: every other lot
  const far = near(x, z);
  if (far > Number(process.env.HOUSEMAX ?? 720)) return;
  // houses within 150 m of a route are kept on every preset; farther ones thin with density
  if (FABRIC) { if (bayHeight(x, z) >= 1 && clearance(x, z) >= 4 + MARGIN + RAD[kind] && glideDist(x, z) >= 4.6 + 4 + MARGIN + RAD[kind]) fabric.push({ x, z, kind, zone: 'fabric', keep: far < 150 ? 0 : rnd() }); return; }
  add(x, z, kind, 'city rows', far < 150 ? 0 : rnd() < Number(process.env.FARKEEP ?? 1) ? rnd() : 2);
};
if (ROWS) {
  for (let k = -8; k <= 8; k++) {
    const sx = GRID.x0 + GRID.dx * k; // north-south street
    for (let z = GRID_BOX.z0; z <= GRID_BOX.z1; z += 8.2) {
      const m = (((z - GRID.z0) % GRID.dz) + GRID.dz) % GRID.dz; if (m < 16 || m > GRID.dz - 16) continue;
      houseAt(sx - 15.5, z); houseAt(sx + 15.5, z);
    }
    const sz = GRID.z0 + GRID.dz * k; // east-west street
    for (let x = GRID_BOX.x0; x <= GRID_BOX.x1; x += 8.2) {
      const m = (((x - GRID.x0) % GRID.dx) + GRID.dx) % GRID.dx; if (m < 16 || m > GRID.dx - 16) continue;
      houseAt(x, sz - 15.5); houseAt(x, sz + 15.5);
    }
  }
} else {
  // fallback: pick() puts a house in a 10-24 m band off the nearest grid street, p = 0.33 per 6.5 m cell near
  for (let x = GRID_BOX.x0; x < GRID_BOX.x1; x += 6.5) for (let z = GRID_BOX.z0; z < GRID_BOX.z1; z += 6.5) {
    const jx = x + rnd() * 6.5, jz = z + rnd() * 6.5;
    const dx = Math.abs((((jx - GRID.x0) % GRID.dx) + GRID.dx) % GRID.dx - GRID.dx / 2), dz = Math.abs((((jz - GRID.z0) % GRID.dz) + GRID.dz) % GRID.dz - GRID.dz / 2);
    const off = Math.min(GRID.dx / 2 - dx, GRID.dz / 2 - dz);
    if (off < 10 || off > 24) continue;
    if (rnd() < (near(jx, jz) < 150 ? 0.33 : 0.33 * 42.25 / 196 * 4.6)) houseAt(jx, jz);
  }
}
// promenade palms: both sides, 23 m off the centre line, every 14 m, staggered 7 m (Fogline 3056-3440 and
// 3640-3790; Lantern 0-310 and 2950-3213); even/odd keep so Low keeps every other palm
let row = 0;
for (const [ti, a, b] of [[0, 3056, 3440], [0, 3640, 3790], [1, 0, 310], [1, 2950, 3213]] as [number, number, number][]) {
  const t = tracks[ti];
  for (let s = a; s < b; s += 14) for (const side of [-1, 1]) {
    const i = Math.min(t.n - 2, Math.round((s + (side > 0 ? 7 : 0)) / t.ds));
    const hx = t.x[i + 1] - t.x[i], hz = t.z[i + 1] - t.z[i], l = Math.hypot(hx, hz);
    add(t.x[i] - (hz / l) * 23 * side, t.z[i] + (hx / l) * 23 * side, 'palm', 'promenade', row++ % 2 ? 0.99 : 0);
  }
}

const byZone = new Map<string, Map<string, number>>();
for (const it of items) { const m = byZone.get(it.zone) ?? new Map(); m.set(it.kind, (m.get(it.kind) ?? 0) + 1); byZone.set(it.zone, m); }
console.log(`placed (density 1, ${ROWS ? 'rows' : 'fallback band'}): ${items.length}`);
for (const [z, m] of byZone) console.log(' ', z.padEnd(11), [...m].map(([k, n]) => `${k} ${n}`).join(', '));
console.log(' zone areas within 720 m (km2):', [...zoneArea].map(([k, a]) => `${k} ${(a / 1e6).toFixed(2)}`).join(', '));

if (FABRIC) console.log(' fabric (all grid lots within HOUSEMAX of a route):', fabric.length, 'houses', fabric.filter((f) => f.kind === 'rowhouse').length, 'rowhouse');
const tiles = new Map<string, { xs: number[]; zs: number[]; kind: string; keep: number[] }>();
const TS = Number(process.env.TILE ?? 320);
for (const f of fabric) { const key = `${Math.floor(f.x / TS)},${Math.floor(f.z / TS)}|${f.kind}`; let c = tiles.get(key); if (!c) tiles.set(key, (c = { xs: [], zs: [], kind: f.kind, keep: [] })); c.xs.push(f.x); c.zs.push(f.z); c.keep.push(f.keep); }
const tileList = [...tiles.values()].map((c) => { const cx = c.xs.reduce((a, b) => a + b, 0) / c.xs.length, cz = c.zs.reduce((a, b) => a + b, 0) / c.zs.length; let r = 0; for (let i = 0; i < c.xs.length; i++) r = Math.max(r, Math.hypot(c.xs[i] - cx, c.zs[i] - cz) + 10); return { ...c, cx, cz, r, n: c.xs.length }; });
if (FABRIC) console.log(' fabric tiles:', tileList.length);
const RD = items.map((it) => [rdist(0, it.x, it.z), rdist(1, it.x, it.z)]);
const Q = { Low: [0.45, 380], Medium: [0.75, 650], High: [1, 850], Ultra: [1.25, 1100] } as const;
const HALF = (91.5 / 2) * Math.PI / 180;
const summary: string[] = [];
for (const [q, [dens, dist]] of Object.entries(Q)) {
  const kept = items.map((it, k) => ({ it, k })).filter(({ it }) => (it.keep === 0.99 ? dens >= 0.75 : it.keep <= dens));
  const res: { calls: number; tris: number; where: string; byKind: Record<string, number> }[] = [];
  const keptN = [0, 0];
  for (const [ti, t] of tracks.entries()) {
    const mine = kept.filter(({ k }) => RD[k][ti] < 720).map(({ it, k }) => ({ ...it, far: RD[k][ti] >= 150 }));
    keptN[ti] = mine.length;
    const cells = new Map<string, { kind: string; far: boolean; xs: number[]; zs: number[] }>();
    for (const it of mine) {
      const size = it.far ? 400 : 160;
      const key = `${it.far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}|${it.kind}`;
      let c = cells.get(key); if (!c) cells.set(key, (c = { kind: it.kind, far: it.far, xs: [], zs: [] }));
      c.xs.push(it.x); c.zs.push(it.z);
    }
    const cl = [...cells.values()].map((c) => {
      const cx = c.xs.reduce((a, b) => a + b, 0) / c.xs.length, cz = c.zs.reduce((a, b) => a + b, 0) / c.zs.length;
      let r = 0; for (let i = 0; i < c.xs.length; i++) r = Math.max(r, Math.hypot(c.xs[i] - cx, c.zs[i] - cz) + RAD[c.kind] * 1.3);
      return { ...c, cx, cz, r, n: c.xs.length };
    });
    const last = t.closed ? t.n - 1 : t.finishIndex;
    for (let i = t.closed ? 0 : t.startIndex; i <= last; i += Math.round(25 / t.ds)) {
      const j = Math.min(t.n - 1, i + 1), hx0 = t.x[j] - t.x[i], hz0 = t.z[j] - t.z[i], hl = Math.hypot(hx0, hz0), hx = hx0 / hl, hz = hz0 / hl;
      const px = t.x[i] - hx * 7, pz = t.z[i] - hz * 7;
      let calls = 0, tris = 0; const byKind: Record<string, number> = {};
      for (const c of cl) {
        const dx = c.cx - px, dz = c.cz - pz, d = Math.hypot(dx, dz);
        if (d - c.r > dist) continue;
        if (d > c.r) { const ang = Math.acos(Math.max(-1, Math.min(1, (dx * hx + dz * hz) / d))); if (ang > HALF + Math.asin(Math.min(1, c.r / d))) continue; }
        let nearest = 1e9; for (let k = 0; k < c.n; k++) nearest = Math.min(nearest, Math.hypot(c.xs[k] - px, c.zs[k] - pz));
        const simple = c.far || nearest > 0.6 * dist;
        calls++; byKind[c.kind] = (byKind[c.kind] ?? 0) + 1; tris += c.n * TRI[c.kind][simple ? 1 : 0];
      }
      for (const c of tileList) {
        const dx = c.cx - px, dz = c.cz - pz, d = Math.hypot(dx, dz);
        if (d - c.r > dist) continue;
        if (d > c.r) { const ang = Math.acos(Math.max(-1, Math.min(1, (dx * hx + dz * hz) / d))); if (ang > HALF + Math.asin(Math.min(1, c.r / d))) continue; }
        let nearest = 1e9, n = 0, n0 = 0; for (let k = 0; k < c.n; k++) { if (c.keep[k] > dens) continue; n++; const dd = Math.hypot(c.xs[k] - px, c.zs[k] - pz); nearest = Math.min(nearest, dd); if (dd < LOD_NEAR) n0++; }
        if (!n) continue;
        if (FAR) { if (!n0) continue; calls++; byKind['fabric'] = (byKind['fabric'] ?? 0) + 1; tris += n0 * TRI[c.kind][0]; continue; }
        calls++; byKind['fabric'] = (byKind['fabric'] ?? 0) + 1; tris += n * TRI[c.kind][nearest < LOD_NEAR ? 0 : 1];
      }
      // FAR: one more call, the whole fabric at LOD1 in one InstancedMesh (houses within LOD_NEAR collapse in its vertex shader)
      if (FAR) { const n = fabric.filter((f) => f.keep <= dens).length; calls++; byKind['far'] = 1; tris += n * TRI.rowhouse[1]; }
      res.push({ calls, tris, where: `${NAMES[ti]} s${Math.round(i * t.ds)}`, byKind });
    }
  }
  const sorted = (f: (r: typeof res[0]) => number) => res.map(f).sort((a, b) => a - b);
  const p = (arr: number[], qq: number) => arr[Math.min(arr.length - 1, Math.floor(qq * arr.length))];
  const C = sorted((r) => r.calls), T = sorted((r) => r.tris);
  const wc = res.reduce((a, b) => (b.calls > a.calls ? b : a)), wt = res.reduce((a, b) => (b.tris > a.tris ? b : a));
  const perRoute = [0, 1].map((ti) => { const rr = res.filter((r) => r.where.startsWith(NAMES[ti])); const c = rr.map((r) => r.calls).sort((a, b) => a - b), tt = rr.map((r) => r.tris).sort((a, b) => a - b); return `${NAMES[ti]} calls med ${p(c, 0.5)} p95 ${p(c, 0.95)} max ${c[c.length - 1]}, tris med ${(p(tt, 0.5) / 1000).toFixed(1)}k p95 ${(p(tt, 0.95) / 1000).toFixed(1)}k`; });
  console.log(`\n${q}: kept fogline ${keptN[0]} lantern ${keptN[1]}; calls median ${p(C, 0.5)} p95 ${p(C, 0.95)} max ${C[C.length - 1]} (${wc.where} ${JSON.stringify(wc.byKind)}); tris median ${(p(T, 0.5) / 1000).toFixed(1)}k p95 ${(p(T, 0.95) / 1000).toFixed(1)}k max ${(T[T.length - 1] / 1000).toFixed(1)}k (${wt.where})`);
  console.log('   ' + perRoute.join(' | '));
  if (process.env.WORST) for (const r of [...res].sort((a, b) => b.calls - a.calls).slice(0, 6)) console.log('     ', r.where, r.calls, JSON.stringify(r.byKind), (r.tris / 1000).toFixed(1) + 'k');
  summary.push(`${q}\t${p(C, 0.5)}\t${p(C, 0.95)}\t${C[C.length - 1]}\t${p(T, 0.5)}\t${p(T, 0.95)}\t${T[T.length - 1]}`);
}
console.log('\n' + summary.join('\n'));
