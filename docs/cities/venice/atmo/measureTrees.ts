// VARIANT of measure.ts: LAYOUT's tree densities only (mainland 0.45, villa grounds 0.6); barene and moorings as in this design.
// Venice atmosphere measurements: fog visibility, vegetation and scatter cost per quality preset, water
// areas and the canal mask bake, road lamp counts, and the storm event's rainbow.
// Run: cd /home/user/driftwing-gp && node_modules/.bin/tsx <this file>
import * as THREE from 'three';
import { Track } from '../sim/track';
import { laguna, ponteLungo } from '../sim/vroutes';
import { naturalHeight, inCanal, MAINLAND, LIDO, GIUDECCA, ISLETS } from '../sim/veniceRegion';

const deg = (r: number) => (r * 180) / Math.PI;
const rad = (d: number) => (d * Math.PI) / 180;
const compassOf = (x: number, z: number) => (deg(Math.atan2(x, -z)) + 360) % 360;
const sstep = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
type P = [number, number];
function inPoly(poly: P[], x: number, z: number) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}
function hash(a: number, b: number, c = 0) { const s = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return s - Math.floor(s); }

// ---------------------------------------------------------------- 1. fog
const VKEYS: [number, number][] = [[0, 0.00085], [4.6, 0.00095], [5.6, 0.0011], [6.4, 0.0009], [8.5, 0.0005], [12.5, 0.00045],
  [16.2, 0.0005], [17.9, 0.0006], [18.9, 0.00075], [19.6, 0.00085], [20.6, 0.00085]];
const heightK = (y: number) => 0.3 + 0.95 * Math.exp(-Math.max(y - 2, 0) * 0.012);
const fogF = (D: number, d: number, y: number, mul = 1) => 1 - Math.exp(-((D * mul * d) ** 2) * heightK(y));
const pc = (v: number) => `${Math.round(v * 100)}%`;
console.log('== 1. fog: share fogged (FogExp2 with the shared height term), Venice keys, fogScale 1');
console.log('hour | fogD | 300 m y2 | 650 m y2 | 650 m y20 | 1000 m y2 | far Low 2600 y0 | far Med 3600 y0 | skyline 2.2 km y15 (x0.5) | belfry 2.2 km y60 (x0.5) | belfry 2.2 km y60 (x1)');
for (const [h, D] of VKEYS) {
  console.log([h, D, pc(fogF(D, 300, 2)), pc(fogF(D, 650, 2)), pc(fogF(D, 650, 20)), pc(fogF(D, 1000, 2)), pc(fogF(D, 2600, 0)), pc(fogF(D, 3600, 0)),
    pc(fogF(D, 2200, 15, 0.5)), pc(fogF(D, 2200, 60, 0.5)), pc(fogF(D, 2200, 60))].join(' | '));
}
console.log('weather fog: dawn mist (fog 0.55) at 5.6 h, D x', (1 + 2.5 * 0.55).toFixed(2), '->', (0.0011 * (1 + 2.5 * 0.55)).toFixed(5),
  '| 150 m', pc(fogF(0.0011 * 2.375, 150, 2)), '| 300 m', pc(fogF(0.0011 * 2.375, 300, 2)), '| skyline 2.2 km x0.5', pc(fogF(0.0011 * 2.375, 2200, 15, 0.5)));
console.log('storm (rain 0.9, fog 0.3) at 16.2 h, D x', (1 + 0.75 + 1.44).toFixed(2), '-> 300 m', pc(fogF(0.0005 * 3.19, 300, 2)), '| 650 m', pc(fogF(0.0005 * 3.19, 650, 2)));
console.log('LAYOUT fogScale 1.2 on the shared 18.9 key (0.0007): 2.2 km at y15', pc(fogF(0.00084, 2200, 15)), 'belfry', pc(fogF(0.00084, 2200, 60)));
console.log('far-plane floor 1.55/far: Low', (1.55 / 2600).toFixed(6), 'Medium', (1.55 / 3600).toFixed(6), '-> water at far plane', pc(1 - Math.exp(-(1.55 ** 2) * 1.25)));

// ---------------------------------------------------------------- 2. vegetation and scatter
const L = new Track(laguna()), S = new Track(ponteLungo());
const tracks = [L, S];
// spatial hash of road samples for distance queries
const G = 40; const grid = new Map<string, [number, number][]>();
for (const t of tracks) for (let i = 0; i < t.n; i++) { const k = `${Math.floor(t.x[i] / G)},${Math.floor(t.z[i] / G)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push([t.x[i], t.z[i]]); }
function roadDist(x: number, z: number, lim = 760) {
  const gx = Math.floor(x / G), gz = Math.floor(z / G), r = Math.ceil(lim / G);
  let best = Infinity;
  for (let ring = 0; ring <= r; ring++) {
    if (best < (ring - 1) * G) break;
    for (let dx = -ring; dx <= ring; dx++) for (let dz = -ring; dz <= ring; dz++) {
      if (Math.max(Math.abs(dx), Math.abs(dz)) !== ring) continue;
      const list = grid.get(`${gx + dx},${gz + dz}`); if (!list) continue;
      for (const [px, pz] of list) best = Math.min(best, Math.hypot(px - x, pz - z));
    }
  }
  return best - 9.6; // asphalt half width 7 + shoulder 2.6
}
const CAMPI: [number, number, number, number][] = [[-640, -125, -575, -40], [-470, -130, -385, -86], [-700, -380, -600, -300]]; // Remi, Pescheria, San Polo
const NOTREE: [number, number, number, number][] = [[-190, -106, 0, -34], [-8, -34, 62, 131], [-386, 131, -330, 200], [-300, 100, 0, 131]]; // Piazza, Piazzetta, Punta, Molo
const GARDENS: [number, number, number, number][] = [[-168, 64, -72, 100], [700, 20, 950, 125], [950, -60, 1040, 60], [200, 425, 262, 505]];
const VILLA: [number, number, number, number] = [-2700, -640, -2480, -470];
const inBox = (b: [number, number, number, number], x: number, z: number, m = 0) => x >= b[0] - m && x <= b[2] + m && z >= b[1] - m && z <= b[3] + m;
function biome(x: number, z: number): string {
  const h = naturalHeight(x, z);
  if (h < 0) return inCanal(x, z) ? 'canal' : 'lagoon';
  if (inPoly(MAINLAND as P[], x, z)) return inBox(VILLA, x, z) ? 'park' : 'mainland';
  if (inPoly(LIDO as P[], x, z)) return 'lido';
  if (GARDENS.some((b) => inBox(b, x, z))) return 'garden';
  if (inPoly(GIUDECCA as P[], x, z) && z > 468) return 'garden'; // the Giudecca's back gardens
  for (const [ix, iz, r] of ISLETS) if (Math.hypot(x - ix, z - iz) < r) return 'islet';
  if (CAMPI.some((b) => inBox(b, x, z))) return 'campo';
  return 'fabric';
}
function nearWater(x: number, z: number, d: number) { for (const [dx, dz] of [[d, 0], [-d, 0], [0, d], [0, -d]]) if (naturalHeight(x + dx, z + dz) < 0) return true; return false; }
function nearLand(x: number, z: number, d: number) { for (const [dx, dz] of [[d, 0], [-d, 0], [0, d], [0, -d], [d * 0.7, d * 0.7], [-d * 0.7, d * 0.7], [d * 0.7, -d * 0.7], [-d * 0.7, -d * 0.7]]) if (naturalHeight(x + dx, z + dz) >= 0) return true; return false; }
const causewayDist = (x: number, z: number) => { let b = Infinity; for (let i = Math.round(200 / S.ds); i < Math.round(1054 / S.ds); i += 2) b = Math.min(b, Math.hypot(S.x[i] - x, S.z[i] - z)); return b; };
function pick(b: string, x: number, z: number, rnd: number): string | null {
  switch (b) {
    case 'garden': return rnd < 0.6 ? 'tree' : null;
    case 'park': return rnd < 0.6 ? 'tree' : null; // LAYOUT: villa grounds are 'garden', 0.6
    case 'mainland': return rnd < 0.45 ? 'tree' : null; // LAYOUT's trees(): 0.45 on the mainland
    case 'lido': case 'islet': return rnd < 0.45 ? 'tree' : null;
    case 'campo': { if (NOTREE.some((q) => inBox(q, x, z))) return null; const c = CAMPI.find((q) => inBox(q, x, z))!; const e = Math.min(x - c[0], c[2] - x, z - c[1], c[3] - z); return e < 5 && rnd < 0.5 ? 'tree' : null; }
    case 'canal': { if (!nearLand(x, z, 4)) return null; return rnd < 0.55 ? 'mooring' : null; }
    case 'lagoon': {
      if (nearLand(x, z, 4) && inPoly([[-1600, -1200], [1100, -1200], [1100, 250], [-1600, 250]] as P[], x, z)) return rnd < 0.25 ? 'mooring' : null;
      const near = Math.min(causewayDist(x, z), ...ISLETS.map(([ix, iz, r]) => Math.hypot(x - ix, z - iz) - r));
      if (near > 300 || near < 18) return null;
      const patch = Math.sin(x * 0.021 + 2) * Math.sin(z * 0.017 + 1) + 0.35 * Math.sin(x * 0.07 - z * 0.05);
      return patch > 0.35 && rnd < 0.6 ? 'barena' : null;
    }
    default: return null;
  }
}
interface Item { kind: string; x: number; z: number; far: boolean }
const BANDS = [{ cell: 6.5, from: 0, to: 150, far: false }, { cell: 14, from: 150, to: 720, far: true }];
let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
for (const t of tracks) for (let i = 0; i < t.n; i++) { minx = Math.min(minx, t.x[i]); maxx = Math.max(maxx, t.x[i]); minz = Math.min(minz, t.z[i]); maxz = Math.max(maxz, t.z[i]); }
const t0 = Date.now();
const all: Item[] = [];
const biomeArea = new Map<string, number>();
for (let b = 0; b < BANDS.length; b++) {
  const band = BANDS[b]; const pad = band.to + 10;
  for (let gx = Math.floor((minx - pad) / band.cell); gx <= Math.ceil((maxx + pad) / band.cell); gx++)
    for (let gz = Math.floor((minz - pad) / band.cell); gz <= Math.ceil((maxz + pad) / band.cell); gz++) {
      const x = (gx + 0.15 + hash(gx, gz, b) * 0.7) * band.cell, z = (gz + 0.15 + hash(gz, gx, b + 7) * 0.7) * band.cell;
      const rd = roadDist(x, z);
      if (rd < band.from || rd >= band.to) continue;
      const bi = biome(x, z);
      biomeArea.set(bi, (biomeArea.get(bi) ?? 0) + band.cell * band.cell);
      if (rd < 5.5) continue; // clearance 4 m + margin
      const k = pick(bi, x, z, hash(gx * 31 + b, gz * 17));
      if (!k) continue;
      if (k === 'barena' && !band.far) continue; // barene only past 150 m: the causeway runs in a dredged channel
      all.push({ kind: k, x, z, far: band.far });
    }
}
console.log(`\n== 2. scatter (both routes' 720 m bands, density 1): ${all.length} items in ${Date.now() - t0} ms`);
console.log('ground area in the bands by biome (ha):', [...biomeArea].map(([k, v]) => `${k} ${(v / 1e4).toFixed(0)}`).join(', '));
const byKind = new Map<string, number>(); for (const it of all) byKind.set(it.kind + (it.far ? ' far' : ' near'), (byKind.get(it.kind + (it.far ? ' far' : ' near')) ?? 0) + 1);
console.log('items:', [...byKind].map(([k, v]) => `${k} ${v}`).join(', '));

// geometry: triangle counts of the proposed shapes
function tris(g: THREE.BufferGeometry) { return (g.index ? g.index.count : g.getAttribute('position').count) / 3; }
const ico = (d: number) => tris(new THREE.IcosahedronGeometry(1, d));
const cylT = (s: number, h: number, open: boolean) => tris(new THREE.CylinderGeometry(1, 1, 1, s, h, open));
const latheT = (pts: number, seg: number) => tris(new THREE.LatheGeometry(Array.from({ length: pts }, (_, i) => new THREE.Vector2(1, i)), seg));
const TRIS: Record<string, [number, number]> = {
  tree: [cylT(7, 3, true) + 3 * cylT(5, 1, true) + 4 * ico(1), cylT(5, 2, true) + 2 * ico(0)],
  mooring: [3 * cylT(6, 1, false) + cylT(6, 1, true) + latheT(6, 6) + 2 * 12, 3 * 8 + 12],
  barena: [16 + 6 * cylT(4, 1, true), 16],
};
const CYP: [number, number] = [latheT(10, 9) + cylT(5, 3, true), latheT(6, 6) + cylT(5, 3, true)];
const PINE: [number, number] = [cylT(7, 3, true) + 3 * cylT(5, 1, true) + 5 * ico(1), cylT(5, 3, true) + ico(0)];
console.log('triangles [detailed, simple]: tree', TRIS.tree, 'mooring', TRIS.mooring, 'barena', TRIS.barena, '| fixed cypress', CYP, 'umbrella pine', PINE);

const PRESETS = [{ name: 'Low', density: 0.45, dist: 380 }, { name: 'Medium', density: 0.75, dist: 650 }, { name: 'High', density: 1, dist: 850 }, { name: 'Ultra', density: 1, dist: 1100 }];
const HALF = rad(48); // 64 deg tall view at 16:9
for (const pr of PRESETS) {
  const items = all.filter((it) => it.kind !== 'mooring' && (hash(Math.round(it.x * 3), Math.round(it.z * 3), 5) <= pr.density || pr.density >= 1));
  const cells = new Map<string, { kind: string; far: boolean; xs: number[]; zs: number[] }>();
  for (const it of items) {
    const size = it.far ? 400 : 160; const key = `${it.kind}|${it.far ? 'f' : 'n'}${Math.floor(it.x / size)},${Math.floor(it.z / size)}`;
    const c = cells.get(key) ?? cells.set(key, { kind: it.kind, far: it.far, xs: [], zs: [] }).get(key)!; c.xs.push(it.x); c.zs.push(it.z);
  }
  const cl = [...cells.values()].map((c) => {
    const cx = c.xs.reduce((a, b) => a + b, 0) / c.xs.length, cz = c.zs.reduce((a, b) => a + b, 0) / c.zs.length;
    let r = 0, gapMin = 0; for (let i = 0; i < c.xs.length; i++) r = Math.max(r, Math.hypot(c.xs[i] - cx, c.zs[i] - cz) + 5);
    return { ...c, cx, cz, r, n: c.xs.length, gapMin };
  });
  const out: Record<string, { calls: number; tris: number; inst: number; s: number; k: Record<string, number> }[]> = { laguna: [], ponte: [] };
  for (const [name, t] of [['laguna', L], ['ponte', S]] as const) {
    const from = t.closed ? 0 : t.startIndex, to = t.closed ? t.n : t.finishIndex;
    for (let i = from; i < to - 2; i += Math.round(25 / t.ds)) {
      const hx = t.x[i + 1] - t.x[i], hz = t.z[i + 1] - t.z[i], hl = Math.hypot(hx, hz);
      const cx = t.x[i] - (hx / hl) * 7, cz = t.z[i] - (hz / hl) * 7; // chase camera ~7 m behind
      let calls = 0, tr = 0, inst = 0; const kc: Record<string, number> = {};
      for (const c of cl) {
        const lim = (c.far ? pr.dist : Math.min(pr.dist, 900)) + c.r;
        const dx = c.cx - cx, dz = c.cz - cz, d = Math.hypot(dx, dz);
        if (d > lim) continue;
        if (d > c.r) { const ang = Math.acos(Math.max(-1, Math.min(1, (dx * hx + dz * hz) / (d * hl)))); if (ang > HALF + Math.asin(Math.min(1, c.r / d))) continue; }
        calls++; kc[c.kind] = (kc[c.kind] ?? 0) + 1;
        let nearest = Infinity; for (let k = 0; k < c.xs.length; k++) nearest = Math.min(nearest, Math.hypot(c.xs[k] - cx, c.zs[k] - cz));
        const simple = c.far || nearest > pr.dist * 0.6;
        const per = TRIS[c.kind][simple ? 1 : 0];
        // instances outside the view still cost vertices: count all in the drawn mesh
        tr += per * c.n; inst += c.n;
      }
      out[name].push({ calls, tris: tr, inst, s: Math.round((i - from) * t.ds), k: kc });
    }
  }
  const stat = (a: { calls: number; tris: number; inst: number; s: number }[], f: 'calls' | 'tris' | 'inst') => { const v = a.map((x) => x[f]); const mx = Math.max(...v); return `${Math.round(v.reduce((p, q) => p + q, 0) / v.length)} mean, ${mx} max (s ${a[v.indexOf(mx)].s})`; };
  const kmean = (a: { k: Record<string, number> }[]) => ['tree', 'barena'].map((k) => `${k} ${(a.reduce((p, q) => p + (q.k[k] ?? 0), 0) / a.length).toFixed(1)}`).join(', ');
  console.log(`${pr.name} (density ${pr.density}, ${pr.dist} m): ${items.length} items; cells ${cl.length}. ` +
    `Laguna: calls ${stat(out.laguna, 'calls')}; tris ${stat(out.laguna, 'tris')}; inst ${stat(out.laguna, 'inst')}. ` +
    `Ponte: calls ${stat(out.ponte, 'calls')}; tris ${stat(out.ponte, 'tris')}; inst ${stat(out.ponte, 'inst')}. Mean calls by kind: Laguna ${kmean(out.laguna)}; Ponte ${kmean(out.ponte)}.`);
}

// moorings as quay furniture merged into the quay mesh, in 400 m sectors (all kept on every preset; Low drops the boats)
{
  const moor = all.filter((it) => it.kind === 'mooring');
  const sec = new Map<string, { n: number; x: number; z: number }>();
  for (const it of moor) { const k = `${Math.floor(it.x / 400)},${Math.floor(it.z / 400)}`; const c = sec.get(k) ?? sec.set(k, { n: 0, x: 0, z: 0 }).get(k)!; c.n++; c.x += it.x; c.z += it.z; }
  const secs = [...sec.values()].map((c) => ({ n: c.n, x: c.x / c.n, z: c.z / c.n }));
  for (const [name, t] of [['laguna', L], ['ponte', S]] as const) {
    const vis: number[] = [], calls: number[] = [];
    for (let i = 0; i < t.n - 2; i += Math.round(25 / t.ds)) {
      let n = 0, c = 0;
      for (const q of secs) if (Math.hypot(q.x - t.x[i], q.z - t.z[i]) < 650 + 280) { n += q.n; c++; }
      vis.push(n); calls.push(c);
    }
    console.log(`quay furniture (moorings) ${name}: ${moor.length} groups in ${secs.length} sectors; sectors in reach ${Math.round(calls.reduce((a, b) => a + b, 0) / calls.length)} mean, ${Math.max(...calls)} max; groups drawn ${Math.round(vis.reduce((a, b) => a + b, 0) / vis.length)} mean, ${Math.max(...vis)} max (x 60 triangles)`);
  }
}

// ---------------------------------------------------------------- 3. water
{
  let canal = 0, open = 0, edge = 0; const step = 4; const t1 = Date.now();
  const x0 = -1600, x1 = 1100, z0 = -1200, z1 = 260;
  for (let x = x0; x < x1; x += step) for (let z = z0; z < z1; z += step) {
    if (naturalHeight(x, z) >= 0) continue;
    if (inCanal(x, z)) canal++; else open++;
    if (naturalHeight(x + step, z) >= 0 || naturalHeight(x, z + step) >= 0 || naturalHeight(x - step, z) >= 0 || naturalHeight(x, z - step) >= 0) edge++;
  }
  const ms = Date.now() - t1;
  console.log(`\n== 3. water in the city box ${x1 - x0} x ${z1 - z0} m at ${step} m: canal ${(canal * step * step / 1e4).toFixed(1)} ha, open ${(open * step * step / 1e4).toFixed(1)} ha, quay edge about ${(edge * step / 1000).toFixed(1)} km; mask ${(x1 - x0) / step} x ${(z1 - z0) / step} px (RG8 ${(((x1 - x0) / step) * ((z1 - z0) / step) * 2 / 1024).toFixed(0)} KB), baked in ${ms} ms in Node`);
}

// ---------------------------------------------------------------- 4. lamps
{
  const zones = { laguna: laguna().lampZones!, ponte: ponteLungo().lampZones! };
  for (const [k, zs] of Object.entries(zones)) {
    let n = 0; const parts: string[] = [];
    for (const z of zs as { from: number; to: number; spacing: number; side: number }[]) { const per = Math.floor((z.to - z.from) / z.spacing) + 1; const c = per * (z.side === 0 ? 2 : 1); n += c; parts.push(`${z.from}-${z.to}: ${c}`); }
    console.log(`\n== 4. road lamp pools ${k}: ${n} (${parts.join('; ')})`);
  }
}

// ---------------------------------------------------------------- 5. the storm event's rainbow
{
  console.log('\n== 5. recipe E (Laguna, 3 laps, 16.4 -> 17.8 h, yaw -0.35): rainbow');
  const sunAt = (h: number) => { const dayT = (h - 6.2) / 12.9; const e = Math.sin(dayT * Math.PI) * 0.95; const az = dayT * Math.PI - 0.35; return { e: deg(e), c: compassOf(Math.cos(az), Math.sin(az)) }; };
  const race = 3 * L.length;
  for (const [lap, s, name, head] of [[3, 450, 'Fondamenta dei Greci (north)', 0], [3, 2026, 'THE GLIDE', 69], [3, 2500, 'the Molo after landing', 90], [3, 240, 'the Riva', 90], [2, 2026, 'the glide, lap 2', 69]] as [number, number, string, number][]) {
    const p = ((lap - 1) * L.length + s) / race, h = 16.4 + 1.4 * p, sn = sunAt(h);
    const anti = (sn.c + 180) % 360, top = 42 - sn.e;
    const foot = deg(Math.acos(Math.cos(rad(42)) / Math.cos(rad(sn.e))));
    console.log(`lap ${lap} s ${s} ${name}: ${h.toFixed(2)} h, sun ${sn.e.toFixed(1)} deg at ${sn.c.toFixed(0)}; bow centre ${anti.toFixed(0)} (${(((anti - head + 540) % 360) - 180).toFixed(0)} off the nose), top ${top.toFixed(1)} deg, feet at ${((anti - foot + 360) % 360).toFixed(0)} and ${((anti + foot) % 360).toFixed(0)}`);
  }
  // the arc's height over the Campanile d'Oro, seen from the glide's middle
  const gx = (-418 - 224) / 2, gz = (190 + 121) / 2; const cb = compassOf(-2 - gx, -28 - gz); const h = 16.4 + 1.4 * ((2 * L.length + 2100) / race); const sn = sunAt(h);
  const daz = rad(cb - ((sn.c + 180) % 360)); const se = rad(-sn.e);
  // solve cos42 = sin(e) sin(se) + cos(e) cos(se) cos(daz)
  const A = Math.sin(se), B = Math.cos(se) * Math.cos(daz), R = Math.hypot(A, B), phi = Math.atan2(A, B);
  const e = phi + Math.acos(Math.cos(rad(42)) / R);
  console.log(`from the glide's middle (${gx.toFixed(0)}, ${gz.toFixed(0)}): Campanile at compass ${cb.toFixed(0)}, ${Math.hypot(-2 - gx, -28 - gz).toFixed(0)} m; the bow crosses that bearing ${deg(e).toFixed(1)} deg up; spire top ${deg(Math.atan2(98 - 11, Math.hypot(-2 - gx, -28 - gz))).toFixed(1)} deg up`);
}
