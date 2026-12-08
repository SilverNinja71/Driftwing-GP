// New York landmarks scratch: build every recipe, count triangles per LOD, estimate the district fill
// and the in-view cost at Medium from four viewpoints, and dump preview geometry for render.py.
import { writeFileSync, mkdirSync, readFileSync } from 'node:fs';
import { Kit, dump, THREE } from './geo';
import * as H from './heroes';
import * as B from './blocks';
import * as M from './more';
import { GRANITE, graniteDeckY } from '../scripts/nycLand';

const OUT = new URL('./out/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const lines: string[] = [];
const log = (s: string) => { lines.push(s); console.log(s); };
const fmt = (n: number) => Math.round(n).toLocaleString('en-GB');
const row = (name: string, k: Kit) => {
  const b = k.bbox(); const s = b.getSize(new THREE.Vector3());
  const by = ['S', 'M', 'G', 'E', 'A'].map((m) => `${m}${fmt(k.tris(m as any))}`).join(' ');
  log(`${name.padEnd(34)} ${fmt(k.tris()).padStart(8)}  [${by}]  size ${s.x.toFixed(1)} x ${s.y.toFixed(1)} x ${s.z.toFixed(1)}  cells ${k.cells().length}`);
  return k.tris();
};

// ---------- 1. every recipe at every LOD ----------
log('== RECIPES: triangles per LOD (S stone, M metal, G glass, E emissive, A alpha) ==');
const T: Record<string, number[]> = {};
const rec = (name: string, f: (l: 0 | 1 | 2) => Kit, lods: (0 | 1 | 2)[] = [0, 1, 2]) => { T[name] = lods.map((l) => row(`${name} L${l}`, f(l))); };
rec('granite tower', H.graniteTower);
rec('anchorage W', (l) => H.anchorage(27.5 - 5, 25 - 5, l, -1));
rec('bridge steel', (l) => H.bridgeSteel(l).kit);
rec('approach bay h18', (l) => H.approachBay(18, l));
rec('approach bay h10', (l) => H.approachBay(10, l));
rec('aurelian', H.aurelian);
rec('vela', H.vela);
rec('lumen tower', (l) => { const r = H.lumenTower(l); return r.kit.take(r.screens); });
rec('screen block 70x50x140', (l) => { const r = H.screenBlock(70, 50, 140, 3, l); return r.kit.take(r.screens); });
rec('clockworks', H.clockworks);
rec('ferry terminal', H.ferryTerminal);
rec('riveter bridge', () => H.riveterBridge(), [2]);
rec('northgate arch', () => H.northgateArch(), [2]);
rec('harbour statue', () => H.harbourStatue(), [2]);
rec('el deck bay 15 m', H.elDeckBay);
rec('el bent', H.elBent);
rec('el train (4 cars)', H.elTrain, [0, 1]);
rec('el station', M.elStation, [0, 1]);
rec('courthouse', M.courthouse);
rec('terrace building', M.terraceBuilding);
rec('orbella + sign', (l) => { const r = M.orbella(l); return r.kit.take(r.neon); });
rec('flyover bent h12', (l) => M.flyoverBent(12, l));
rec('flyover span 18 m', M.flyoverSpan);
rec('bascule leaf+pit', M.bascule, [0, 1]);
rec('operator hut', M.operatorHut, [0, 1]);
rec('container crane', () => M.containerCrane(), [2]);
rec('container ship', () => M.containerShip(), [2]);
rec('ferry', M.ferry, [0, 1]);
rec('tug', M.tug, [0, 1]);
rec('fireboat', M.fireboat, [0, 1]);
rec('gravel barge', () => M.barge(false), [1]);
rec('crane barge', () => M.barge(true), [1]);
for (const a of ['warehouse', 'brickres', 'castiron', 'brownstone', 'office', 'glass', 'deco', 'theatre'] as B.Archetype[]) {
  const dims: Record<string, [number, number, number]> = { warehouse: [40, 30, 30], brickres: [24, 20, 24], castiron: [24, 30, 34], brownstone: [36, 16, 14], office: [40, 36, 110], glass: [40, 40, 180], deco: [44, 44, 220], theatre: [30, 40, 26] };
  const [w, d, h] = dims[a];
  rec(`${a} ${w}x${d}x${h}`, (l) => B.building(a, w, d, h, l, 5));
}
rec('water tower', B.waterTower);
rec('lamp (bishop crook)', B.lampPost, [0, 1]);
rec('signal mast', M.signalMast, [0, 1]);
rec('harbour-post lamp', M.harbourPost, [0, 1]);
rec('twin-globe lamp', M.twinGlobe, [0, 1]);
rec('cobra lamp', M.cobra, [0, 1]);
rec('hydrant', B.hydrant, [0, 1]);
rec('steam stack', B.steamStack, [0, 1]);
rec('bollard', B.bollard, [0, 1]);
rec('taxi', B.taxi, [0, 1]);
rec('cart', B.cart, [0, 1]);
rec('stair kiosk', M.stairKiosk, [0, 1]);
rec('newsstand', () => M.newsstand(), [0]);
rec('traffic drum', () => M.drum(), [0]);
rec('tow truck', () => M.towTruck(), [0]);
rec('market stall', () => M.marketStall(), [0]);
rec('grandstand 40 m', () => B.grandstand(), [0]);

// ---------- 2. the assembled Granite Bridge, the approaches, the Flyover and the El ----------
log('\n== ASSEMBLIES ==');
for (const l of [0, 1, 2] as const) {
  const k = new Kit('granite');
  for (const x of GRANITE.towerX) k.take(H.graniteTower(l).place(x, 0, 0));
  k.take(H.anchorage(27.5 - 5, 25 - 5, l, -1).place(-300, 5, 0));
  k.take(H.anchorage(27 - 5, 24.5 - 5, l, 1).place(400, 5, 0));
  const st = H.bridgeSteel(l);
  k.take(st.kit);
  row(`GRANITE BRIDGE L${l} (hangers ${st.hangers}, lamps ${st.lamps.length})`, k);
  if (l === 0) dump(OUT + 'granite', [k]);
}
// approach bays: Brooklyn 19 (h 9.7 -> 18.2), Manhattan 8 (h 18.7 -> 14), exit ramp 5 (h 13 -> 4)
const bays: number[] = [];
for (let i = 0; i < 19; i++) bays.push(9.7 + (8.5 * i) / 18);
for (let i = 0; i < 8; i++) bays.push(18.7 - (4.7 * i) / 7);
for (let i = 0; i < 5; i++) bays.push(13 - (9 * i) / 4);
for (const l of [0, 1] as const) log(`approach arches, ${bays.length} bays, L${l}: ${fmt(bays.reduce((s, h) => s + H.approachBay(h, l).tris(), 0))}`);
let fly0 = 0, fly1 = 0;
for (let i = 0; i < 25; i++) { const h = Math.max(0, (19 - 5) * (i / 24)); if (h > 3) { fly0 += M.flyoverBent(h, 0).tris(); fly1 += M.flyoverBent(h, 1).tris(); } fly0 += M.flyoverSpan(0).tris(); fly1 += M.flyoverSpan(1).tris(); }
log(`flyover (25 bents and spans): L0 ${fmt(fly0)}, L1 ${fmt(fly1)}`);
const elBay0 = H.elDeckBay(0).tris() + H.elBent(0).tris(), elBay1 = H.elDeckBay(1).tris() + H.elBent(1).tris();
log(`El per 15 m: L0 ${elBay0}, L1 ${elBay1}; 450 m in view (30 bays) L0 ${fmt(30 * elBay0)}; whole line (190 bays) L1 ${fmt(190 * elBay1)}`);

// ---------- 3. the district fill (lots from the zone grid) and the cost in view at Medium ----------
// Blocks on an axis-aligned grid per zone, 18 m streets, two rows of lots per block; lots are dropped
// within the race corridors (road half-width + 2.6 shoulder + 4 m + half the lot) and on non-building zones.
const grid = JSON.parse(readFileSync(new URL('../out/ny-grid.json', import.meta.url), 'utf8'));
const geo = JSON.parse(readFileSync(new URL('../out/ny-geo.json', import.meta.url), 'utf8'));
type ZoneRule = { block: [number, number]; lot: number; hmin: number; hmax: number; mix: [B.Archetype, number][]; keep: number };
const Z: Record<string, ZoneRule> = {
  wharf: { block: [120, 90], lot: 30, hmin: 12, hmax: 34, mix: [['warehouse', 1]], keep: 0.45 },
  brooklyn: { block: [90, 70], lot: 24, hmin: 12, hmax: 30, mix: [['brickres', 6], ['warehouse', 3], ['brownstone', 2]], keep: 0.9 },
  heights: { block: [110, 60], lot: 36, hmin: 13, hmax: 17, mix: [['brownstone', 4], ['brickres', 1]], keep: 1 },
  civic: { block: [110, 80], lot: 50, hmin: 30, hmax: 80, mix: [['office', 3], ['deco', 2]], keep: 1 },
  manhattan: { block: [80, 200], lot: 30, hmin: 18, hmax: 80, mix: [['brickres', 4], ['castiron', 3], ['office', 3]], keep: 0.95 },
  midtown: { block: [80, 200], lot: 50, hmin: 80, hmax: 330, mix: [['deco', 4], ['glass', 4], ['office', 3]], keep: 0.9 },
  downtown: { block: [90, 140], lot: 50, hmin: 60, hmax: 300, mix: [['glass', 5], ['office', 4], ['deco', 2]], keep: 0.9 },
};
const zoneAt = (x: number, z: number) => {
  const i = Math.round((x - grid.X0) / grid.STEP), j = Math.round((z - grid.Z0) / grid.STEP);
  if (i < 0 || j < 0 || i >= grid.nx || j >= grid.nz) return 'out';
  return grid.zones[grid.zn[j * grid.nx + i]] as string;
};
// a hash of every race-road sample: [x, z, y, halfW, bridge, inRace]
const H2 = new Map<string, number[][]>();
for (const r of Object.values(geo.routes ?? geo) as any[]) for (const sm of (r.samples ?? [])) {
  const key = `${Math.floor(sm[0] / 50)},${Math.floor(sm[1] / 50)}`;
  (H2.get(key) ?? H2.set(key, []).get(key)!).push(sm);
}
const nearRoad = (x: number, z: number, clear: number) => {
  for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const sm of H2.get(`${Math.floor(x / 50) + a},${Math.floor(z / 50) + b}`) ?? []) {
    if (Math.hypot(sm[0] - x, sm[1] - z) < sm[3] + 2.6 + 4 + clear) return true;
  }
  return false;
};
// keep lots off every place's footprint (+6 m), off the glide corridors (20 m: every lot is over 10 m) and
// off Iron Avenue under the El
const glides: [number[], number[]][] = [];
for (const r of Object.values(geo) as any[]) for (const g of r.gates) glides.push([g.start, g.target]);
const segDist = (px: number, pz: number, a: number[], b: number[]) => {
  const vx = b[0] - a[0], vz = b[2] - a[2], t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (pz - a[2]) * vz) / (vx * vx + vz * vz)));
  return Math.hypot(px - a[0] - vx * t, pz - a[2] - vz * t);
};
const blocked = (x: number, z: number, w: number, d: number) => {
  for (const p of grid.PLACES) if (p.kind !== 'district' && p.kind !== 'horizon' && Math.abs(p.x - x) < (p.w + w) / 2 + 6 && Math.abs(p.z - z) < (p.d + d) / 2 + 6) return true;
  for (const [a, b] of glides) if (segDist(x, z, a, b) < 20 + Math.max(w, d) / 2) return true;
  if (Math.abs(x + 640) < 20 + w / 2 && z > -1700 && z < 1150) return true;
  return false;
};
type Lot = { x: number; z: number; w: number; d: number; h: number; a: B.Archetype; zone: string; t0: number; t1: number; t2: number };
const lots: Lot[] = [];
let seed = 11;
const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
const cache = new Map<string, number[]>();
const cost = (a: B.Archetype, w: number, d: number, h: number) => {
  const key = `${a}:${Math.round(w / 4)}:${Math.round(d / 4)}:${Math.round(h / 10)}`;
  if (!cache.has(key)) cache.set(key, [0, 1, 2].map((l) => B.building(a, w, d, h, l as 0 | 1 | 2, 7).tris()));
  return cache.get(key)!;
};
const STREET = 18;
for (const [zone, R] of Object.entries(Z)) {
  const [bx, bz] = R.block;
  for (let x0 = grid.X0; x0 < grid.X1; x0 += bx + STREET) for (let z0 = grid.Z0; z0 < grid.Z1; z0 += bz + STREET) {
    // two rows of lots along the block's long side
    const long = bx >= bz ? 'x' : 'z', L = Math.max(bx, bz), S = Math.min(bx, bz);
    const n = Math.max(1, Math.round(L / R.lot)), rows = S >= 40 ? 2 : 1;
    for (let i = 0; i < n; i++) for (let rr = 0; rr < rows; rr++) {
      const u = (i + 0.5) * (L / n), v = (rr + 0.5) * (S / rows);
      const x = x0 + (long === 'x' ? u : v), z = z0 + (long === 'x' ? v : u);
      if (zoneAt(x, z) !== zone || rnd() > R.keep) continue;
      const w = L / n - 1, d = S / rows - 1;
      if (nearRoad(x, z, Math.max(w, d) / 2)) continue;
      if (blocked(x, z, w, d)) continue;
      const tot = R.mix.reduce((s, [, q]) => s + q, 0);
      let p = rnd() * tot, a = R.mix[0][0];
      for (const [m, q] of R.mix) { if ((p -= q) < 0) { a = m; break; } }
      const h = R.hmin + Math.pow(rnd(), 1.6) * (R.hmax - R.hmin);
      const [t0, t1, t2] = cost(a, w, d, h);
      lots.push({ x, z, w, d, h, a, zone, t0, t1, t2 });
    }
  }
}
const wt = B.waterTower(0).tris();
log(`\n== DISTRICTS (zone grid): ${lots.length} lots ==`);
const byZone = new Map<string, number>(); for (const l of lots) byZone.set(l.zone, (byZone.get(l.zone) ?? 0) + 1);
log([...byZone].map(([z, n]) => `${z} ${n}`).join(', '));
log(`all lots at L0: ${fmt(lots.reduce((s, l) => s + l.t0, 0))}, at L1: ${fmt(lots.reduce((s, l) => s + l.t1, 0))}, at L2: ${fmt(lots.reduce((s, l) => s + l.t2, 0))}`);
const VP = [
  { name: 'sprint grid', x: 536, y: 6.7, z: -480, hd: -90 },
  { name: 'Wharf Road reveal', x: 320, y: 6.7, z: -420, hd: -150 },
  { name: 'Granite crown', x: 0, y: 31.2, z: 0, hd: -90 },
  { name: 'Leap lip', x: -520, y: 22.0, z: 0, hd: -90 },
  { name: 'Lantern Avenue', x: -1000, y: 7.5, z: 130, hd: 180 },
  { name: 'Iron Avenue (under the El)', x: -640, y: 7.2, z: 420, hd: 180 },
  { name: 'Quay (under the bridge)', x: 270, y: 6.6, z: -10, hd: 180 },
];
const HFOV = 100;
for (const [preset, L0R, L1R] of [['Medium', 450, 1200], ['Low', 300, 700], ['High', 600, 1600], ['Ultra', 800, 2000]] as const) {
  log(`-- ${preset}: L0 within ${L0R} m (200 m tiles), L1 to ${L1R} m (1,200 m sectors), the skyline card beyond --`);
  for (const v of VP) {
    const dx = Math.sin((v.hd * Math.PI) / 180), dz = -Math.cos((v.hd * Math.PI) / 180);
    let t = 0, n0 = 0, n1 = 0, wtn = 0;
    const tiles0 = new Set<string>(), tiles1 = new Set<string>();
    for (const l of lots) {
      const rx = l.x - v.x, rz = l.z - v.z, dist = Math.hypot(rx, rz);
      const ang = (Math.acos(Math.max(-1, Math.min(1, (rx * dx + rz * dz) / Math.max(1, dist)))) * 180) / Math.PI;
      const r = Math.hypot(l.w, l.d) / 2;
      if (ang - (Math.atan2(r, Math.max(1, dist)) * 180) / Math.PI > HFOV / 2) continue;
      if (dist < L0R) {
        t += l.t0; n0++; tiles0.add(`${Math.floor(l.x / 200)},${Math.floor(l.z / 200)}`);
        if ((l.a === 'warehouse' || l.a === 'brickres' || l.a === 'castiron') && Math.floor(l.x * 7 + l.z * 3) % 3 === 0) { t += wt; wtn++; }
      } else if (dist < L1R) { t += l.t1; n1++; tiles1.add(`${Math.floor((l.x + 1950) / 1200)},${Math.floor((l.z + 1950) / 1200)}`); }
    }
    log(`${v.name.padEnd(28)} L0 ${String(n0).padStart(4)} lots in ${String(tiles0.size).padStart(2)} tiles (+${wtn} water towers), L1 ${String(n1).padStart(4)} lots in ${tiles1.size} sectors: ${fmt(t)} tris, ${tiles0.size + tiles1.size + 1} draws`);
  }
}
writeFileSync(OUT + 'costs.txt', lines.join('\n') + '\n');

// ---------- 4. preview dumps ----------
const at = (k: Kit, x: number, y: number, z: number, yaw = 0) => k.place(x, y, z, yaw);
dump(OUT + 'tower', [H.graniteTower(0)]);
dump(OUT + 'aurelian', [H.aurelian(0)]);
dump(OUT + 'vela', [H.vela(0)]);
{ const r = H.lumenTower(0); dump(OUT + 'lumen', [r.kit, r.screens]); }
dump(OUT + 'clockworks', [H.clockworks(0)]);
dump(OUT + 'statue', [H.harbourStatue()]);
dump(OUT + 'courthouse', [M.courthouse(0)]);
dump(OUT + 'ferryterm', [H.ferryTerminal(0)]);
{ const r = M.orbella(0); dump(OUT + 'orbella', [r.kit, r.neon]); }
dump(OUT + 'el', [H.elDeckBay(0), H.elBent(0), H.elDeckBay(0).place(0, 0, 15), H.elBent(0).place(0, 0, 7.5), H.elDeckBay(0).place(0, 0, -15), H.elBent(0).place(0, 0, -7.5), H.elTrain(0).place(0, 0, -20)]);
dump(OUT + 'props', [at(B.lampPost(0), 0, 0, 0), at(M.signalMast(0), 4, 0, 0), at(B.hydrant(0), 12, 0, 0), at(B.steamStack(0), 14, 0, 0), at(B.bollard(0), 16, 0, 0), at(B.taxi(0), 21, 0, 0), at(B.cart(0), 27, 0, 0), at(M.stairKiosk(0), 31, 0, 0), at(M.newsstand(), 35, 0, 0), at(M.drum(), 38, 0, 0), at(B.waterTower(0), 42, 0, 0)]);
dump(OUT + 'boats', [at(M.ferry(0), 0, 0, 0), at(M.tug(0), 50, 0, 0), at(M.fireboat(0), 80, 0, 0)]);
// the scene west from the crown: the bridge, the approach, the Lumen Gate, the square blocks, the heroes,
// the Terrace Building, the Courthouse, the civic blocks and the district massing at L1/L2
{
  const ks: Kit[] = [];
  for (const x of GRANITE.towerX) ks.push(H.graniteTower(0).place(x, 0, 0));
  ks.push(H.anchorage(22.5, 20, 0, -1).place(-300, 5, 0), H.anchorage(22, 19.5, 0, 1).place(400, 5, 0), H.bridgeSteel(0).kit);
  for (let i = 0; i < 8; i++) { const x = -322 - 24 * i - 12, road = 25 - (4.6 * (i + 0.5)) / 8; ks.push(H.approachBay(road - 1.3 - 5, 1).place(x, 5, 0)); }
  for (const sz of [-1, 1]) { const r = H.lumenTower(0); r.kit.take(r.screens); if (sz > 0) r.kit.apply(new THREE.Matrix4().makeScale(1, 1, -1)); ks.push(r.kit.place(-690, 5, sz * 38)); }
  const SQ: [number, number, number, number, number][] = [[-800, -100, 60, 40, 110], [-910, -100, 70, 50, 140], [-1040, -95, 60, 40, 120], [-790, 100, 60, 40, 100], [-900, 100, 70, 50, 130], [-1060, 95, 50, 40, 95]];
  SQ.forEach(([x, z, w, d, h], i) => { const r = H.screenBlock(w, d, h, i + 1, 1); r.kit.take(r.screens); ks.push(r.kit.place(x, 5, z, z < 0 ? Math.PI : 0)); });
  ks.push(H.aurelian(1).place(-1500, 7, -300), H.vela(1).place(-1100, 6, 1000), H.clockworks(1).place(-1035, 5, 335));
  ks.push(M.terraceBuilding(0).place(-560, 5, 45), M.courthouse(1).place(-440, 5, 150, Math.PI));
  for (const l of lots) if (l.x < -300) ks.push(B.building(l.a, l.w, l.d, l.h, 2, 3).place(l.x, 5, l.z));
  // midtown and downtown skyline massing (the backdrop's content, as boxes)
  let s2 = 5; const r2 = () => ((s2 = (s2 * 9301 + 49297) % 233280) / 233280);
  for (let i = 0; i < 90; i++) { const x = -2400 + r2() * 1800, z = -2600 + r2() * 1400, h = 150 + r2() * r2() * 180; ks.push(B.building(r2() > 0.5 ? 'deco' : 'glass', 40 + r2() * 30, 40 + r2() * 30, h, 1, i).place(x, 5, z)); }
  log(`\ncrown scene: ${fmt(ks.reduce((s, k) => s + k.tris(), 0))} tris dumped`);
  dump(OUT + 'crown', ks);
}
writeFileSync(OUT + 'costs.txt', lines.join('\n') + '\n');
