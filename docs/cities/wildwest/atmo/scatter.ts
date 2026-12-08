// Sundown Mesas scatter: places the six kinds with the game's own placement grid (sceneryLayout.ts:
// 6.5 m cells to 150 m, 14 m cells to 720 m, keep = hash2 < density, the same jitter), asks the
// city's pick() (ATMOSPHERE.md 3.3) for a kind, applies the road, glide, place and river checks, then
// counts what the race camera draws every 25 m on both routes per preset, as scenery.ts builds it
// (160 m near cells, 400 m far cells, one call per kind per cell, LOD1 past 0.6 x distance).
// Run: ./node_modules/.bin/tsx scatter.ts [plan]
import { Track } from '../scripts/track';
import { sundownRun, goldspurLoop, PORTALS, BENDS, BOOT_HILL } from '../scripts/wwRoutes';
import { naturalHeight, gorgeAt, TOWN, PLAYA, BADLANDS, WASH, GULLY, RAILWAY } from '../scripts/wwTerrain';
import { PLACES } from '../scripts/wwPlaces';
import { hash2, Simplex } from '../scripts/core/rng';
const STAND = new Simplex(4242);
/** cactus stands: patches on the fans and benches, about a third of the land */
const SF = Number(process.env.SF ?? 0.0018);
/** art-directed stands: centre x, z, radii (ATMOSPHERE.md 3.3); NOISE=1 adds noise stands on top */
export const STANDS: [number, number, number, number][] = [
  [-335, -201, 185, 21], [-400, -110, 200, 45], [-900, -400, 140, 40], [-1000, -660, 110, 45],
  [-2140, -680, 160, 45], [-2420, -490, 170, 40], [-2600, -670, 150, 40], [-2800, -520, 130, 35],
  [-430, 40, 45, 150], [-250, 330, 80, 60],
];
export const stand = (x: number, z: number) => {
  for (const [cx, cz, rx, rz] of STANDS) if (((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1) return 1;
  return NOISE_ON ? STAND.noise(x * SF, z * SF) + 0.35 * STAND.noise(x * SF * 3.8 + 40, z * SF * 3.8) : -1;
};
const NOISE_ON = process.env.NOISE === '1'; // noise stands are off in ATMOSPHERE.md's plan; NOISE=1 adds them
const SA = Number(process.env.SA ?? 55), SB = Number(process.env.SB ?? 75);
const CT = Number(process.env.CT ?? 0.45), FCT = Number(process.env.FCT ?? 0.55), CD = Number(process.env.CD ?? 12), FCD = Number(process.env.FCD ?? 4);
const NEARCELL = Number(process.env.NEAR ?? 160), FARCELL = Number(process.env.FAR ?? 400);
const HOODOO = process.env.HOODOO !== '0'; // LANDMARKS 8's hoodoos: tall boulders on badlands slopes (ATMOSPHERE.md 3.3); HOODOO=0 drops them
const CWR = Number(process.env.CWR ?? 0); // the cottonwood's radius: 4.5 in ATMOSPHERE.md 3.2, 3.0 in LAYOUT 4.9 (the 'layout' plan)

// ---------- the two routes, built as check-ww.ts builds them
const sOf = (t: Track, p: [number, number]) => Math.round(t.nearestGlobal(p[0], p[1]) * t.ds);
const pre = new Track(sundownRun());
const tunnel = (() => {
  const mid = Math.round((pre.nearestGlobal(PORTALS[0][0], PORTALS[0][1]) + pre.nearestGlobal(PORTALS[1][0], PORTALS[1][1])) / 2);
  const cover = (i: number) => naturalHeight(pre.x[i], pre.z[i]) - pre.y[i];
  let a = mid, b = mid;
  while (a > 0 && cover(a - 1) >= 9) a--;
  while (b < pre.n - 1 && cover(b + 1) >= 9) b++;
  return { from: Math.round(a * pre.ds), to: Math.round(b * pre.ds) };
})();
const sprint = new Track(sundownRun(tunnel, { from: sOf(pre, BENDS[0]), to: sOf(pre, BENDS[1]) }));
const preC = new Track(goldspurLoop());
const circuit = new Track(goldspurLoop({ from: sOf(preC, BOOT_HILL[0]), to: sOf(preC, BOOT_HILL[1]) }));
const tracks = [sprint, circuit];
const NAMES = ['sundown', 'goldspur'];

// ---------- the city's biome (ATMOSPHERE.md 2.2)
function polyDist(pts: [number, number][], x: number, z: number) {
  let best = Infinity, seg = 0, tt = 0;
  for (let i = 1; i < pts.length; i++) {
    const ax = pts[i - 1][0], az = pts[i - 1][1], dx = pts[i][0] - ax, dz = pts[i][1] - az;
    const l2 = dx * dx + dz * dz; const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
    const d = Math.hypot(x - ax - dx * u, z - az - dz * u); if (d < best) { best = d; seg = i - 1; tt = u; }
  }
  return { d: best, seg, t: tt };
}
const ell = (e: { x: number; z: number; rx: number; rz: number }, x: number, z: number) => ((x - e.x) / e.rx) ** 2 + ((z - e.z) / e.rz) ** 2;
export function biome(x: number, z: number, h: number, slope: number): string {
  const t = ell(TOWN, x, z);
  if (t < 0.72) return 'town';
  if (ell(PLAYA, x, z) < 1) return 'playa';
  if (ell(BADLANDS, x, z) < 1) return 'badlands';
  if (x > -1230 && x < -1070 && z > -690 && z < -480) return 'mine';
  const g = gorgeAt(x, z);
  if (g && h < 86) return 'riparian';
  if (slope > 0.75) return 'cliff';
  if (slope > 0.3) return 'talus';
  for (const W of [WASH, GULLY]) { const q = polyDist(W.pts, x, z); const w = W.w[q.seg] + (W.w[q.seg + 1] - W.w[q.seg]) * q.t; if (q.d < w * 0.55) return 'wash'; if (q.d < w * 0.55 + 14) return 'bank'; }
  if (t < 1) return 'townrim';
  return x < -1700 ? 'bench' : 'desert';
}

// ---------- pick: per-hectare targets at density 1, turned into a probability per candidate
type Kind = 'scrub' | 'cactus' | 'pear' | 'yucca' | 'boulder' | 'cottonwood';
const PLAN = process.argv[2] ?? 'zoned';
function perHa(b: string, far: boolean, rd: number, slope: number): [Kind, number][] {
  const fade = (a: number, b2: number) => Math.max(0, Math.min(1, (b2 - rd) / (b2 - a)));
  if (PLAN === 'layout') { // LAYOUT 4.9 as written
    switch (b) {
      case 'desert': case 'bench': case 'townrim': return [['scrub', 60 * fade(150, 600)], ['pear', 10], ['cactus', 3], ['boulder', slope > 0.12 ? 10 : 0], ['yucca', b === 'bench' ? 3 : 0]];
      case 'bank': return [['scrub', 40]];
      case 'talus': case 'cliff': return [['boulder', 20], ['scrub', 10], ['cactus', 1]];
      case 'riparian': return [['cottonwood', 0.7 * 140], ['scrub', 0.3 * 140]];
      default: return [];
    }
  }
  if (PLAN === 'zoned') {
    const st = (x0: number) => (STANDV > x0 ? 1 : 0);
    switch (b) {
      case 'desert': case 'bench': case 'townrim': case 'bank': return far
        ? [['cactus', FCD * st(FCT)]]
        : [['scrub', (b === 'townrim' ? 30 : 55) * fade(SA, SB)], ['pear', b === 'desert' ? 25 * st(CT) * fade(40, 50) : 0], ['yucca', b === 'bench' ? 8 * st(CT) * fade(90, 110) : 0], ['cactus', b === 'townrim' ? 0 : CD * st(CT)], ['boulder', slope > 0.25 ? 10 : 0]];
      case 'talus': return far ? [['boulder', 8]] : [['boulder', 22], ['scrub', 14 * fade(SA, SB)], ['cactus', 1.5 * st(0.2)]];
      case 'cliff': return far ? [] : [['boulder', 4]];
      case 'riparian': return far ? [['cottonwood', 30]] : [['cottonwood', 80], ['scrub', 30]];
      case 'badlands': return HOODOO && slope > 0.2 ? [['boulder', far ? 2 : 6]] : [];
      default: return [];
    }
  }
  switch (b) {
    case 'desert': case 'bench': return far
      ? [['scrub', 22 * fade(150, 480)], ['cactus', 1.6 * fade(150, 720)], ['boulder', slope > 0.12 ? 3 : 0.6], ['yucca', b === 'bench' ? 1.5 : 0]]
      : [['scrub', 60], ['pear', 9], ['cactus', 3], ['boulder', slope > 0.12 ? 10 : 2.5], ['yucca', b === 'bench' ? 4 : 0.8]];
    case 'townrim': return far ? [['scrub', 10]] : [['scrub', 26], ['pear', 4]];
    case 'bank': return far ? [['scrub', 14]] : [['scrub', 45], ['pear', 4]];
    case 'talus': return far ? [['boulder', 9], ['scrub', 4]] : [['boulder', 22], ['scrub', 12], ['cactus', 1]];
    case 'cliff': return far ? [] : [['cactus', 0.6], ['boulder', 4]];
    case 'riparian': return far ? [['cottonwood', 30], ['scrub', 10]] : [['cottonwood', 80], ['scrub', 36]];
    default: return [];
  }
}
const RAIL_PTS = RAILWAY.map((p) => [p.x, p.z] as [number, number]);
const railDist = (x: number, z: number) => polyDist(RAIL_PTS, x, z).d;
let STANDV = 0;
export function pick(b: string, far: boolean, rd: number, slope: number, r: number): Kind | null {
  const cellHa = far ? 196 / 10000 : 42.25 / 10000;
  let acc = 0;
  for (const [k, n] of perHa(b, far, rd, slope)) { acc += n * cellHa; if (r < acc) return k; }
  return null;
}
const RAD: Record<Kind, number> = { scrub: 0.9, cactus: 1.2, pear: 1.0, yucca: 0.8, boulder: 1.5, cottonwood: CWR || (PLAN === 'layout' ? 3 : 4.5) };
const TRI: Record<Kind, [number, number]> = { scrub: [40, 20], cactus: [198, 57], pear: [136, 60], yucca: [64, 28], boulder: [80, 20], cottonwood: [304, 48] };
const CASTERS: Kind[] = ['cactus', 'yucca', 'boulder', 'cottonwood'];
function scaleOf(k: Kind, v: number, far: boolean) {
  switch (k) {
    case 'scrub': return (0.6 + v * 0.9) * (far ? 1.3 : 1);
    case 'cactus': return 0.6 + v * 0.65; // 7.4 m model: 4.4-9.2 m
    case 'pear': return 0.6 + v * 0.55;
    case 'yucca': return 0.8 + v * 0.7;
    case 'boulder': return 0.4 + v * 1.25;
    case 'cottonwood': return 0.7 + v * 0.45; // 12 m model: 8.4-13.8 m
  }
}

// ---------- the placement loop (sceneryLayout.ts placeScenery, with this city's pick)
const BANDS = [{ cell: 6.5, from: 0, to: 150, far: false }, { cell: 14, from: 150, to: 720, far: true }];
interface Item { kind: Kind; x: number; z: number; far: boolean; radius: number; biome: string }
function pts(t: Track) { const a: [number, number, number][] = []; for (let i = 0; i < t.n; i += 2) a.push([t.x[i], t.z[i], t.halfW[i]]); return a; }
function placeFor(t: Track, density: number): Item[] {
  const P = pts(t);
  // bucket the samples for distance queries
  const B = 64; const buckets = new Map<string, [number, number, number][]>();
  for (const p of P) { const k = `${Math.floor(p[0] / B)},${Math.floor(p[1] / B)}`; (buckets.get(k) ?? buckets.set(k, []).get(k)!).push(p); }
  const dist = (x: number, z: number, max: number) => {
    let best = Infinity, hw = 6.5; const R = Math.ceil(max / B) + 1; const bx = Math.floor(x / B), bz = Math.floor(z / B);
    for (let r = 0; r <= R; r++) {
      for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) {
        if (Math.max(Math.abs(i), Math.abs(j)) !== r) continue;
        const L = buckets.get(`${bx + i},${bz + j}`); if (!L) continue;
        for (const p of L) { const d = Math.hypot(x - p[0], z - p[1]); if (d < best) { best = d; hw = p[2]; } }
      }
      if (best < (r - 1) * B) break;
    }
    return { d: best, hw };
  };
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < t.n; i++) { minx = Math.min(minx, t.x[i]); maxx = Math.max(maxx, t.x[i]); minz = Math.min(minz, t.z[i]); maxz = Math.max(maxz, t.z[i]); }
  const seed = Math.round(t.x[0] * 7 + t.z[0] * 13) | 0;
  const items: Item[] = [];
  for (let b = 0; b < BANDS.length; b++) {
    const band = BANDS[b]; const pad = band.to + 10;
    const x0 = Math.floor((minx - pad) / band.cell), x1 = Math.ceil((maxx + pad) / band.cell);
    const z0 = Math.floor((minz - pad) / band.cell), z1 = Math.ceil((maxz + pad) / band.cell);
    for (let gx = x0; gx <= x1; gx++) for (let gz = z0; gz <= z1; gz++) {
      const h1 = hash2(gx * 3 + b + seed, gz * 5 - b), h2 = hash2(gz * 7 + 11 + b, gx * 13 - seed);
      const keep = hash2(gx + 917 * b, gz - 331);
      if (keep > density) continue;
      const x = (gx + 0.15 + h1 * 0.7) * band.cell, z = (gz + 0.15 + h2 * 0.7) * band.cell;
      const q = dist(x, z, band.to + 20); const rd = q.d;
      if (rd < band.from || rd >= band.to) continue;
      const h = naturalHeight(x, z);
      const g = gorgeAt(x, z); if (g && h < g.water + 0.6) continue;
      const e = 1.6; const slope = Math.hypot(naturalHeight(x + e, z) - h, naturalHeight(x, z + e) - h) / e;
      const bio = biome(x, z, h, slope);
      if (PLAN === 'zoned' && railDist(x, z) < 8) continue; // the railway's bed stays clear (ATMOSPHERE.md 3.3)
      STANDV = stand(x, z);
      const kind = pick(bio, band.far, rd, slope, hash2(gx * 31 + b, gz * 17 + seed));
      if (!kind) continue;
      const v = hash2(gx * 101 - b, gz * 7 + 3);
      const radius = RAD[kind] * scaleOf(kind, v, band.far);
      // road (corridor = asphalt + 2.6 m shoulder), glide lanes, places
      if (rd - q.hw - 2.6 - radius < 4.5) continue;
      let gd = Infinity; for (const gt of t.gates) { const ax = gt.start[0], az = gt.start[2], dx = gt.target[0] - ax, dz = gt.target[2] - az; const l2 = dx * dx + dz * dz; const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)); gd = Math.min(gd, Math.hypot(x - ax - dx * u, z - az - dz * u)); }
      if (gd - radius - 4.6 < 4.5) continue;
      let blocked = false;
      for (const p of PLACES) { const c = Math.cos(p.rot ?? 0), s = Math.sin(p.rot ?? 0); const lx = (x - p.x) * c - (z - p.z) * s, lz = (x - p.x) * s + (z - p.z) * c; if (Math.abs(lx) < p.hx + radius + 1 && Math.abs(lz) < p.hz + radius + 1) { blocked = true; break; } }
      if (blocked) continue;
      items.push({ kind, x, z, far: band.far, radius, biome: bio });
    }
  }
  return items;
}

// ---------- optional: skip cells the land hides (ATMOSPHERE.md 12.3 'occlude')
const OCC = process.argv.includes('--occlude');
const TUN = [tunnel.from, tunnel.to];
function inBore(t: Track, x: number, z: number) {
  if (t !== sprint) return false;
  for (let s = TUN[0] - 10; s <= TUN[1] + 10; s += 4) { const i = Math.round(s / t.ds); if (Math.hypot(x - t.x[i], z - t.z[i]) < 12) return true; }
  return false;
}
function occluded(t: Track, i: number, c: { cx: number; cz: number; r: number; xs: number[]; zs: number[] }) {
  const ex = t.x[i] - t.tx[i] * 7, ez = t.z[i] - t.tz[i] * 7, ey = t.y[Math.max(0, i - Math.round(7 / t.ds))] + 2.6;
  // the cell is hidden if the lines to its nearest item, its centre and its farthest-left/right items all pass under the land
  let best = 0, far = 0; let bd = 1e9, fd = -1;
  for (let k = 0; k < c.xs.length; k++) { const d = Math.hypot(c.xs[k] - ex, c.zs[k] - ez); if (d < bd) { bd = d; best = k; } if (d > fd) { fd = d; far = k; } }
  const targets: [number, number][] = [[c.xs[best], c.zs[best]], [c.cx, c.cz], [c.xs[far], c.zs[far]]];
  for (const [tx, tz] of targets) {
    const ty = naturalHeight(tx, tz) + 10; let hidden = false;
    for (let k = 1; k < 12; k++) {
      const u = k / 12, x = ex + (tx - ex) * u, z = ez + (tz - ez) * u, y = ey + (ty - ey) * u;
      if (naturalHeight(x, z) > y + 4 && !inBore(t, x, z)) { hidden = true; break; }
    }
    if (!hidden) return false;
  }
  return true;
}

// ---------- what the race camera draws
const Q: [string, number, number][] = [['Low', 0.45, 380], ['Medium', 0.75, 650], ['High', 1, 850], ['Ultra', 1.25, 1100]];
const HALF = (91.5 / 2) * Math.PI / 180;
const pctl = (a: number[], q: number) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(q * s.length))]; };
const LOWCUT = process.argv.includes('--lowcut'); // Low halves scrub and cacti (LAYOUT 8)
const MAIN = process.argv[1]?.endsWith('scatter.ts');
if (MAIN) for (const [ti, t] of tracks.entries()) {
  const all = placeFor(t, 1);
  const byK = new Map<string, number>(); for (const it of all) byK.set(it.kind, (byK.get(it.kind) ?? 0) + 1);
  const byB = new Map<string, number>(); for (const it of all) byB.set(it.biome, (byB.get(it.biome) ?? 0) + 1);
  console.log(`${NAMES[ti]} (density 1): ${all.length} items: ${[...byK].map(([k, n]) => `${k} ${n}`).join(', ')}; by biome ${[...byB].map(([k, n]) => `${k} ${n}`).join(', ')}`);
}
if (MAIN) for (const [q, dens, dist] of Q) {
  const out: string[] = [];
  const res: { calls: number; tris: number; shadow: number; inst: number; where: string }[] = []; const KC = new Map<string, number>(); const NC: number[] = [], FC: number[] = [];
  for (const [ti, t] of tracks.entries()) {
    let items = placeFor(t, Math.min(1, dens));
    if (q === 'Low' && LOWCUT) items = items.filter((it, k) => !(it.kind === 'scrub' || it.kind === 'cactus') || k % 2 === 0);
    const cells = new Map<string, { kind: Kind; far: boolean; xs: number[]; zs: number[]; rs: number[] }>();
    for (const it of items) {
      const size = it.far ? FARCELL : NEARCELL;
      const key = `${it.far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}|${it.kind}`;
      let c = cells.get(key); if (!c) cells.set(key, (c = { kind: it.kind, far: it.far, xs: [], zs: [], rs: [] }));
      c.xs.push(it.x); c.zs.push(it.z); c.rs.push(it.radius);
    }
    const cl = [...cells.values()].map((c) => { const cx = c.xs.reduce((a, b) => a + b, 0) / c.xs.length, cz = c.zs.reduce((a, b) => a + b, 0) / c.zs.length; let r = 0; for (let i = 0; i < c.xs.length; i++) r = Math.max(r, Math.hypot(c.xs[i] - cx, c.zs[i] - cz) + c.rs[i]); return { ...c, cx, cz, r }; });
    out.push(`${NAMES[ti]} kept ${items.length}`);
    for (let s = 0; s < t.length; s += 25) {
      const i = Math.min(t.n - 1, Math.round(s / t.ds)); const hx = t.tx[i], hz = t.tz[i];
      const px = t.x[i] - hx * 7, pz = t.z[i] - hz * 7;
      let calls = 0, tris = 0, inst = 0; const shadowKinds = new Set<string>(); let shadow = 0; const nearCells = new Set<string>(), farCells = new Set<string>();
      for (const c of cl) {
        const dx = c.cx - px, dz = c.cz - pz, d = Math.hypot(dx, dz);
        if (d - c.r > dist) continue;
        if (d > c.r) { const ang = Math.acos(Math.max(-1, Math.min(1, (dx * hx + dz * hz) / d))); if (ang > HALF + Math.asin(Math.min(1, c.r / d))) continue; }
        if (OCC && occluded(t, i, c)) continue;
        let near = 1e9; for (let k = 0; k < c.xs.length; k++) near = Math.min(near, Math.hypot(c.xs[k] - px, c.zs[k] - pz));
        const simple = c.far || near > 0.6 * dist;
        calls++; inst += c.xs.length; tris += c.xs.length * TRI[c.kind][simple ? 1 : 0]; KC.set((c.far ? 'far ' : 'near ') + c.kind, (KC.get((c.far ? 'far ' : 'near ') + c.kind) ?? 0) + 1); (c.far ? farCells : nearCells).add(`${Math.round(c.cx / 400)},${Math.round(c.cz / 400)}`);
        if (!c.far && CASTERS.includes(c.kind)) for (let k = 0; k < c.xs.length; k++) if (Math.abs(c.xs[k] - t.x[i]) < 70 && Math.abs(c.zs[k] - t.z[i]) < 70) { shadow++; shadowKinds.add(c.kind); }
      }
      res.push({ calls, tris, shadow, inst, where: `${NAMES[ti]} s${s}` }); NC.push(nearCells.size); FC.push(farCells.size);
    }
  }
  const C = res.map((r) => r.calls), T = res.map((r) => r.tris), S = res.map((r) => r.shadow);
  const wc = res.reduce((a, b) => (b.calls > a.calls ? b : a)), wt = res.reduce((a, b) => (b.tris > a.tris ? b : a));
  console.log(`${q.padEnd(6)} ${out.join(', ')}; calls median ${pctl(C, 0.5)} p95 ${pctl(C, 0.95)} max ${Math.max(...C)} (${wc.where}); tris median ${(pctl(T, 0.5) / 1000).toFixed(1)}k p95 ${(pctl(T, 0.95) / 1000).toFixed(1)}k max ${(Math.max(...T) / 1000).toFixed(1)}k (${wt.where}); shadow casters p95 ${pctl(S, 0.95)} max ${Math.max(...S)}`);
  if (process.argv.includes('--worst') && q === 'Medium') console.log('   worst:', [...res].sort((a, b) => b.calls - a.calls).slice(0, 14).map((r) => `${r.where}:${r.calls}`).join(' '));
  if (process.argv.includes('--diag')) console.log(`   mean calls per view by kind: ${[...KC].map(([k, n]) => `${k} ${(n / res.length).toFixed(1)}`).join(', ')}; near-cell groups median ${pctl(NC, 0.5)}, far ${pctl(FC, 0.5)}`);
}
