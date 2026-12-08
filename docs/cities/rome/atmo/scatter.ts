// Rome's SceneryKit.pick and its Lungotevere plane rows, placed the way sceneryLayout.ts places
// scenery (two bands, jittered cells, the keep hash against density, the corridor and glide
// clearances), on both routes; then draws and triangles in view from eight viewpoints per preset.
// No props are placed first here, so the quarter's counts are an upper bound (palazzi block more).
import { Track } from '../scripts/romeTrack';
import { ROME_ROUTES } from '../scripts/romeRoutes';
import { naturalHeight, waterDist, inRiver, HILLS, BASINS, JANICULUM, polyDist, ISLAND, TIBER, TIBER_HALF } from '../scripts/romeRegion';
import { LANDMARKS, footprintDist } from '../scripts/romeLandmarks';
import { hash2, Simplex } from '/home/user/driftwing-gp/src/core/rng';
import { ROME_TRIS } from './kinds';
import { writeFileSync } from 'node:fs';
const out: string[] = []; const log = (s: string) => { out.push(s); console.log(s); };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const noise = new Simplex(753);
const KINDS = ['pine', 'cypress', 'plane', 'oak', 'shrub', 'ruin'] as const;
type Kind = typeof KINDS[number];
export const RADIUS: Record<Kind, number> = { pine: 5.1, cypress: 0.85, plane: 4.9, oak: 3.4, shrub: 1.5, ruin: 1.8 };
const CASTS: Record<Kind, boolean> = { pine: true, cypress: true, plane: true, oak: true, shrub: false, ruin: true };
function ellR(x: number, z: number, cx: number, cz: number, rx: number, rz: number, rot: number) {
  const dx = x - cx, dz = z - cz, c = Math.cos(rot), s = Math.sin(rot);
  return Math.hypot((dx * c + dz * s) / rx, (-dx * s + dz * c) / rz);
}
const COL = LANDMARKS.find((l) => l.name === 'Colosseum')!;
const CIRCUS = BASINS[0], FORA = BASINS.slice(1);
/** LAYOUT 3.2's zones, first match wins */
export function biome(x: number, z: number): string {
  const w = waterDist(x, z), h = naturalHeight(x, z);
  if (w >= 0 && w < 26 && h < 5) return 'quay';
  if (ellR(x, z, ISLAND.x, ISLAND.z, ISLAND.rx, ISLAND.rz, ISLAND.rot) < 1) return 'isola';
  if (w >= 26 && w < 60) return 'lungotevere';
  if (ellR(x, z, CIRCUS.x, CIRCUS.z, CIRCUS.rx, CIRCUS.rz, CIRCUS.rot) < 1) return 'circus';
  for (const b of FORA) if (ellR(x, z, b.x, b.z, b.rx, b.rz, b.rot) < 1.1) return 'fora';
  if (Math.hypot(x, z) < 45 || footprintDist(COL, x, z) < 70) return 'piazza';
  for (const hl of HILLS) { const r = ellR(x, z, hl.x, hl.z, hl.rx, hl.rz, hl.rot); if (r < 1 && 1 - ss(hl.flat, 1, r) > 0.3) return 'hill'; }
  if (polyDist(JANICULUM, x, z).d < 330) return 'hill';
  if (Math.hypot(x, z) > 1400) return 'campagna';
  return 'quarter';
}
const vn = (x: number, z: number, f: number) => noise.noise(x * f, z * f);
/** Rome's SceneryKit.pick (ATMOSPHERE.md 3.2). Weights per biome; `none` sets the density. */
export function pick(b: string, x: number, z: number, slope: number, h: number, rd: number, rnd: number): { kind: Kind; scale: number; stretch: number; tint: number } | null {
  const grove = vn(x, z, 0.0065) * 0.5 + 0.5, clump = vn(x + 913, z - 377, 0.021) * 0.5 + 0.5;
  const far = rd > 150;
  const w: Record<Kind, number> = { pine: 0, cypress: 0, plane: 0, oak: 0, shrub: 0, ruin: 0 };
  let none = 1;
  switch (b) {
    case 'hill': w.pine = 0.45 + 0.5 * ss(0.5, 0.8, grove); w.oak = 0.25 + 0.3 * ss(0.55, 0.85, 1 - grove); w.cypress = 0.15; w.shrub = 0.15 + 0.3 * clump; none = 0.9; break;
    case 'fora': w.ruin = 0.45 + 0.4 * clump; w.cypress = 0.2; w.pine = 0.2; w.shrub = 0.15; none = 2.2; break;
    case 'circus': if (slope > 0.12) { w.pine = 0.5; w.cypress = 0.15; w.shrub = 0.2; none = 1.6; } else none = 1; break;
    case 'isola': w.plane = 0.6; w.pine = 0.4; none = 1.2; break;
    case 'quarter': w.pine = 0.3 * ss(0.45, 0.75, grove) + 0.05; w.plane = 0.15; w.shrub = 0.3; none = 6; break;
    case 'campagna': w.pine = 0.6 * ss(0.35, 0.7, grove) + 0.1; w.cypress = 0.2 * ss(0.6, 0.85, clump); w.oak = 0.2; none = 1.6; break;
    case 'lungotevere': w.shrub = 0.1; none = 3; break; // the planes are the rows
    case 'piazza': if (rd > 40) { w.pine = 0.12; } none = 4; break;
    default: none = 1; // quay
  }
  if (slope > 0.6) { w.pine *= 0.3; w.plane = w.oak = 0; w.ruin = 0; }
  // the far band (150-720 m) keeps at most two kinds per biome, so a 400 m far cell costs 1-2 draws:
  // pine everywhere, with holm oak on the hills and cypress in the Campagna (the planes come as rows)
  if (far) { const keep = process.env.CUT ? ['pine'] : b === 'hill' ? ['pine', 'oak'] : b === 'campagna' ? ['pine', 'cypress'] : ['pine']; for (const k of KINDS) if (!keep.includes(k)) w[k] = 0; none += 0.5; }
  let total = none; for (const k of KINDS) total += w[k];
  let u = rnd * total, kind: Kind | null = null;
  for (const k of KINDS) if ((u -= w[k]) < 0) { kind = k; break; }
  if (!kind) return null;
  const v = hash2(Math.floor(x * 7.1), Math.floor(z * 5.3)), s2 = hash2(Math.floor(z * 3.7), Math.floor(x * 9.1));
  const scale = kind === 'pine' ? 0.9 + v * 0.4 : kind === 'cypress' ? 0.85 + v * 0.4 : kind === 'plane' ? 0.85 + v * 0.35 : kind === 'oak' ? 0.75 + v * 0.4 : kind === 'shrub' ? 0.6 + v * 0.7 : 0.6 + v * 0.8;
  const stretch = kind === 'pine' ? 1.0 + s2 * 0.25 : kind === 'cypress' ? 1.0 + s2 * 0.35 : kind === 'ruin' ? 0.6 + s2 * 0.9 : 0.9 + s2 * 0.25;
  return { kind, scale, stretch, tint: hash2(Math.floor(x * 3), Math.floor(z * 3)) };
}
/** the Lungotevere's planes: a row along each embankment top, 4 m in from the parapet (33 m from the water), every 12 m */
export function rows(): { x: number; z: number; kind: Kind; scale: number; keep: number }[] {
  const res: { x: number; z: number; kind: Kind; scale: number; keep: number }[] = [];
  for (const side of [-1, 1]) {
    let carry = 0, k = 0;
    for (let i = 1; i < TIBER.length; i++) {
      const [ax, az] = TIBER[i - 1], [bx, bz] = TIBER[i], L = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / L, nz = (bx - ax) / L;
      for (let t = carry; t < L; t += 12) {
        const x = ax + (bx - ax) * (t / L) + nx * side * (TIBER_HALF + 33), z = az + (bz - az) * (t / L) + nz * side * (TIBER_HALF + 33);
        const w = waterDist(x, z);
        if (w > 30 && w < 37 && !inRiver(x, z)) res.push({ x, z, kind: 'plane', scale: 0.95 + hash2(i * 31 + side, Math.floor(t)) * 0.2, keep: (k++ % 2) ? 0.6 : 0 });
        carry = t + 12 - L;
      }
    }
  }
  return res;
}
interface Item { kind: Kind; x: number; z: number; far: boolean; r: number; scale: number; stretch: number; row?: boolean }
function corridor(T: any) {
  const cell = 32, grid = new Map<string, number[]>();
  for (let i = 0; i < T.n; i++) { const k = `${Math.floor(T.x[i] / cell)},${Math.floor(T.z[i] / cell)}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(i); }
  return (x: number, z: number) => {
    let best = Infinity; const cx = Math.floor(x / cell), cz = Math.floor(z / cell);
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) for (const i of grid.get(`${cx + a},${cz + b}`) ?? []) { const d = Math.hypot(x - T.x[i], z - T.z[i]) - T.halfW[i] - T.shoulder; if (d < best) best = d; }
    return best;
  };
}
function glideDist(T: any, x: number, z: number) {
  let best = Infinity;
  for (const g of T.gates) { const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz; const t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / l2)); best = Math.min(best, Math.hypot(x - ax - dx * t, z - az - dz * t)); }
  return best;
}
function place(T: any, other: any, density: number): Item[] {
  const items: Item[] = [], cor = corridor(T), corO = corridor(other);
  const race = T.raceEnd + 1;
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < T.n; i++) { minx = Math.min(minx, T.x[i]); maxx = Math.max(maxx, T.x[i]); minz = Math.min(minz, T.z[i]); maxz = Math.max(maxz, T.z[i]); }
  const F = 16, fx0 = Math.floor((minx - 760) / F), fz0 = Math.floor((minz - 760) / F), fnx = Math.ceil((maxx - minx + 1520) / F) + 1, fnz = Math.ceil((maxz - minz + 1520) / F) + 1;
  const field = new Float32Array(fnx * fnz).fill(Infinity);
  for (let i = 0; i < race; i += 2) { const px = T.x[i], pz = T.z[i], ix = Math.floor((px - fx0 * F) / F), iz = Math.floor((pz - fz0 * F) / F);
    for (let a = -47; a <= 47; a++) for (let b = -47; b <= 47; b++) { const gx = ix + a, gz = iz + b; if (gx < 0 || gz < 0 || gx >= fnx || gz >= fnz) continue; const d = Math.hypot((gx + 0.5 + fx0) * F - px, (gz + 0.5 + fz0) * F - pz), k = gz * fnx + gx; if (d < field[k]) field[k] = d; } }
  const dist = (x: number, z: number) => { const gx = Math.floor((x - fx0 * F) / F), gz = Math.floor((z - fz0 * F) / F); return gx < 0 || gz < 0 || gx >= fnx || gz >= fnz ? Infinity : field[gz * fnx + gx]; };
  const seed = Math.round(T.x[0] * 7 + T.z[0] * 13) | 0;
  const bands = [{ cell: 6.5, from: 0, to: 150, far: false }, { cell: 14, from: 150, to: 720, far: true }];
  const ok = (x: number, z: number, rd: number, r: number) => {
    if (rd < 90 + r) { if (Math.min(cor(x, z) - r, glideDist(T, x, z) - r - 4.6) < 4.5) return false; }
    else if (glideDist(T, x, z) - r - 4.6 < 4.5) return false;
    if (corO(x, z) < 14) return false; // the other route's road (both routes share one world)
    for (const l of LANDMARKS) if (!l.overhead && footprintDist(l, x, z) < r + 1) return false; // landmarks are fixed props
    return true;
  };
  for (let b = 0; b < 2; b++) {
    const band = bands[b], pad = band.to + 10;
    for (let gx = Math.floor((minx - pad) / band.cell); gx <= Math.ceil((maxx + pad) / band.cell); gx++)
      for (let gz = Math.floor((minz - pad) / band.cell); gz <= Math.ceil((maxz + pad) / band.cell); gz++) {
        const h1 = hash2(gx * 3 + b + seed, gz * 5 - b), h2 = hash2(gz * 7 + 11 + b, gx * 13 - seed);
        if (hash2(gx + 917 * b, gz - 331) > density) continue;
        const x = (gx + 0.15 + h1 * 0.7) * band.cell, z = (gz + 0.15 + h2 * 0.7) * band.cell, rd = dist(x, z);
        if (rd < band.from || rd >= band.to) continue;
        if (inRiver(x, z)) continue;
        const h = naturalHeight(x, z), e = 1.6, slope = Math.hypot(naturalHeight(x + e, z) - h, naturalHeight(x, z + e) - h) / e;
        const p = pick(biome(x, z), x, z, slope, h, rd, hash2(gx * 31 + b, gz * 17 + seed));
        if (!p) continue;
        const r = RADIUS[p.kind] * p.scale;
        if (!ok(x, z, rd, r)) continue;
        items.push({ kind: p.kind, x, z, far: band.far, r, scale: p.scale, stretch: p.stretch });
      }
  }
  for (const it of rows()) {
    if (it.keep > density) continue;
    const rd = dist(it.x, it.z); if (rd >= 720) continue;
    const r = RADIUS.plane * it.scale; if (!ok(it.x, it.z, rd, r)) continue;
    items.push({ kind: 'plane', x: it.x, z: it.z, far: rd >= 150, r, scale: it.scale, stretch: 1, row: true });
  }
  return items;
}
const T = { anello: new Track(ROME_ROUTES['rome-anello']()), trionfi: new Track(ROME_ROUTES['rome-trionfi']()) };
const at = (t: any, s: number) => { const i = Math.round(s / t.ds) % t.n, j = (i + 1) % t.n; return [t.x[i], t.z[i], (((Math.atan2(t.x[j] - t.x[i], -(t.z[j] - t.z[i])) * 180) / Math.PI) + 360) % 360] as [number, number, number]; };
const VIEWS: Record<string, [string, number][]> = {
  anello: [['grid', 0], ['gate lip', 414], ['carousel', 880], ['San Gregorio', 1300], ['Chariot Straight', 1825], ['quay', 2400], ['tunnel exit', 2760], ['hairpin', 2897]],
  trionfi: [['grid (Circus)', 36], ['Forum Boarium', 520], ['Palatine hill side', 2400 - 1603 + 3156 - 3156 + 1603 - 1603 + 900]],
};
const PRESETS: [string, number, number, number][] = [['Low', 0.45, 380, 45], ['Medium', 0.75, 650, 60], ['High', 1, 850, 75], ['Ultra', 1.25, 1100, 90]];
log(`Triangles per kind (LOD0 / LOD1): ${KINDS.map((k) => `${k} ${ROME_TRIS[k][0]}/${ROME_TRIS[k][1]}`).join(', ')}`);
log(`Rows: ${rows().length} Lungotevere planes in all (every 12 m on both banks along the whole Tiber line; Low keeps every other one: keep 0 and 0.6 alternately)`);
const biomeCount = new Map<string, number>();
for (const [rid, views] of Object.entries(VIEWS)) {
  const t = (T as any)[rid], other = rid === 'anello' ? T.trionfi : T.anello;
  for (const [pname, dens, dist, shadow] of PRESETS) {
    const items = place(t, other, Math.min(1, dens));
    if (rid === 'anello' && pname === 'High') for (const it of items) { const b = biome(it.x, it.z); biomeCount.set(`${b}:${it.kind}`, (biomeCount.get(`${b}:${it.kind}`) ?? 0) + 1); }
    const per = KINDS.map((k) => `${k} ${items.filter((i) => i.kind === k && !i.far).length}+${items.filter((i) => i.kind === k && i.far).length}`).join(', ');
    log(`\n${rid} ${pname} (density ${dens}, distance ${dist} m): ${items.length} items (${items.filter((i) => i.row).length} in rows): ${per} (near+far)`);
    for (const [vname, s] of views) {
      const [vx, vz, hd] = at(t, s), fx = Math.sin((hd * Math.PI) / 180), fz = -Math.cos((hd * Math.PI) / 180);
      const cells = new Set<string>(); const casters = new Set<string>(); let tris = 0, shTris = 0, n = 0;
      for (const it of items) {
        const size = it.far ? 400 : 160, cx = Math.floor(it.x / size), cz = Math.floor(it.z / size);
        const ccx = (cx + 0.5) * size - vx, ccz = (cz + 0.5) * size - vz, cd = Math.hypot(ccx, ccz);
        const ang = (Math.acos(Math.max(-1, Math.min(1, (ccx * fx + ccz * fz) / Math.max(cd, 1)))) * 180) / Math.PI;
        const inView = (cd < size * 0.71 || ang < 46 + (Math.asin(Math.min(1, (size * 0.71) / Math.max(cd, 1))) * 180) / Math.PI) && cd - size * 0.71 < dist;
        const d = Math.hypot(it.x - vx, it.z - vz);
        if (!it.far && CASTS[it.kind] && d < shadow * 1.2) { casters.add(it.kind); shTris += ROME_TRIS[it.kind][d > 0.6 * dist ? 1 : 0]; }
        if (!inView || d > dist + 60) continue;
        cells.add(`${it.far ? 'f' : 'n'}${cx},${cz},${it.kind}`); n++;
        tris += ROME_TRIS[it.kind][it.far || d > 0.6 * dist ? 1 : 0];
      }
      log(`  ${vname.padEnd(18)} draws ${String(cells.size).padStart(3)} + ${casters.size} shadow sets  items ${String(n).padStart(4)}  triangles ${(tris / 1000).toFixed(1)}k (+${(shTris / 1000).toFixed(1)}k in the shadow pass)`);
    }
  }
}
log('\nItems by biome and kind on the circuit, High: ' + [...biomeCount].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', '));
writeFileSync(new URL(process.env.CUT ? './out-scatter-cut.txt' : './out-scatter.txt', import.meta.url), out.join('\n') + '\n');
