// The cypress rows re-placed for CITY.md: the avenue at OFF 6.5, every row checked against both routes (GHW 8.6).
import { PLATFORMS, naturalHeight } from '../tools/greece-region';
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { writeFileSync } from 'node:fs';
PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 };
const T: Record<string, any> = {};
for (const id of ['greece-helios', 'greece-akropolis']) T[id] = new Track(GREECE_ROUTES[id]() as never);
function corridorGap(t: any, x: number, z: number) {
  let best = Infinity; const segs = t.closed ? t.n : t.n - 1;
  for (let a = 0; a < segs; a++) {
    const b = (a + 1) % t.n, ax = t.x[a], az = t.z[a], dx = t.x[b] - ax, dz = t.z[b] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - (t.halfW[a] * (1 - u) + t.halfW[b] * u + t.shoulder));
  }
  return best;
}
function glideOff(t: any, x: number, z: number) {
  let best = Infinity;
  for (const g of t.gates) { const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz; const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0; best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u)); }
  return best;
}
type Row = { x: number; z: number; y: number; scale: number; what: string };
const OFF = 6.5;
const SKIP: [number, number, number][] = [[1, -40, 80], [-1, 20, 60], [0, 205, 340]];
const out: Row[] = [];
const add = (t: any, i: number) => {
  const j = Math.min(i + 1, t.n - 1), k = Math.max(i - 1, 0);
  let fx = t.x[j] - t.x[k], fz = t.z[j] - t.z[k]; const l = Math.hypot(fx, fz); fx /= l; fz /= l;
  for (const side of [-1, 1]) {
    const off = t.halfW[i] + t.shoulder + OFF, x = t.x[i] + fz * off * side, z = t.z[i] - fx * off * side;
    const nside = z < t.z[i] ? 1 : -1;
    if (SKIP.some(([s, a, b]) => (s === 0 || s === nside) && x > a && x < b)) continue;
    if (out.some((r) => Math.hypot(r.x - x, r.z - z) < 9)) continue;
    out.push({ x: +x.toFixed(1), z: +z.toFixed(1), y: +naturalHeight(x, z).toFixed(1), scale: 1.05, what: 'avenue' });
  }
};
const c = T['greece-akropolis'], h = T['greece-helios'];
for (let i = 0; i < c.n; i += Math.round(18 / c.ds)) if (c.x[i] <= 410 && c.x[i] >= -150 && c.z[i] > 240) add(c, i);
for (let i = 0; i < h.n; i += Math.round(18 / h.ds)) if (h.x[i] < -86 && h.x[i] >= -150 && h.z[i] > 240) add(h, i);
const av = out.filter((r) => Object.values(T).every((t) => corridorGap(t, r.x, r.z) - r.scale >= 5.0));
const rest: Row[] = [];
for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const x = 505 + s * 6, z = 60 + k * 16; rest.push({ x, z, y: +naturalHeight(x, z).toFixed(1), scale: 1.1, what: 'lykeion' }); }
for (const [a, r] of [[48, 27], [66, 25], [86, 27], [104, 26], [124, 27]]) { const x = -1960 + Math.cos((a * Math.PI) / 180) * r, z = -258 + Math.sin((a * Math.PI) / 180) * r; rest.push({ x: +x.toFixed(1), z: +z.toFixed(1), y: 66, scale: 1.1, what: 'temple' }); }
for (const [x, y, z] of [[-794.1, 32.1, -357.2], [-794.0, 32.7, -362.2], [-793.9, 33.7, -367.2], [-437.0, 64.3, -416.5], [-436.1, 63.3, -411.5], [-435.3, 62.4, -406.6]]) rest.push({ x, z, y, scale: 1, what: 'bench' });
for (let k = 0; k < 12; k++) { const x = -1380 + (k % 6) * 5, z = -400 + Math.floor(k / 6) * 9; rest.push({ x, z, y: +naturalHeight(x, z).toFixed(1), scale: 1.1, what: 'cemetery' }); }
const all = [...av, ...rest];
const by: Record<string, { n: number; worst: number; glide: number }> = {};
for (const r of all) {
  const g = Math.min(...Object.values(T).map((t) => corridorGap(t, r.x, r.z) - r.scale));
  const gl = Math.min(...Object.values(T).map((t) => glideOff(t, r.x, r.z) - 8.6 - r.scale - 16));
  const b = (by[r.what] ??= { n: 0, worst: Infinity, glide: Infinity }); b.n++; b.worst = Math.min(b.worst, g); b.glide = Math.min(b.glide, gl);
}
console.log('avenue candidates', out.length, 'kept', av.length);
for (const [k, v] of Object.entries(by)) console.log(k.padEnd(9), v.n, 'closest corridor gap - r', v.worst.toFixed(2), 'tall-rule glide gap', v.glide.toFixed(1));
const ax = av.map((r) => r.x); console.log('avenue x', Math.min(...ax), '..', Math.max(...ax), 'north', av.filter((r) => r.z < 268).length, 'south', av.filter((r) => r.z >= 268).length);
writeFileSync('rows-city.json', JSON.stringify(all));
console.log('total', all.length);
