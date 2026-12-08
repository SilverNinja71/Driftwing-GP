// Greece's fixed tree rows (proposed SceneryKit.rows), in world coordinates, with the avenue generated from the
// circuit's centre line. Each route keeps the rows that clear its own corridor and glide line by the scatter's
// rule. usage: tsx rows.ts (writes rows.json and prints the clearances)
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { naturalHeight } from '../tools/greece-region';
import { clamp, lerp } from '/home/user/driftwing-gp/src/core/math';
import { writeFileSync } from 'node:fs';

export type Row = { x: number; z: number; y: number; scale: number; what: string };
const T = Object.fromEntries(Object.keys(GREECE_ROUTES).map((id) => [id, new Track(GREECE_ROUTES[id]() as never)])) as Record<string, Track>;
export function corridorGap(t: Track, x: number, z: number) {
  let best = Infinity;
  for (let a = 0; a < t.n - 1; a++) {
    const b = a + 1, ax = t.x[a], az = t.z[a], dx = t.x[b] - ax, dz = t.z[b] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - (lerp(t.halfW[a], t.halfW[b], u) + t.shoulder));
  }
  return best;
}
export function glideGap(t: Track, x: number, z: number) {
  let best = Infinity;
  for (const g of t.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u));
  }
  return best;
}
const OFF = 6; // metres beyond the corridor's edge (halfW + shoulder)
/** the avenue's gaps: [side (-1 south, +1 north), x0, x1] */
const SKIP: [number, number, number][] = [
  [1, -40, 80],   // the theatre's front: the cavea, its crowd and the Parthenon above stay open from the grid
  [-1, 20, 60],   // the grid crowd on the stoa side
  [0, 205, 340],  // the Dig Ramp flight, the Agora ring and the dig (nothing over 10 m within 20 m of a flight)
];
function avenue(): Row[] {
  const out: Row[] = [];
  const add = (t: Track, i: number) => {
    const j = Math.min(i + 1, t.n - 1), k = Math.max(i - 1, 0);
    let fx = t.x[j] - t.x[k], fz = t.z[j] - t.z[k]; const l = Math.hypot(fx, fz); fx /= l; fz /= l;
    for (const side of [-1, 1]) {
      // heading west, north (-z) is the right-hand side; the normal (fz, -fx) points right
      const off = t.halfW[i] + t.shoulder + OFF, x = t.x[i] + fz * off * side, z = t.z[i] - fx * off * side;
      const nside = z < t.z[i] ? 1 : -1;
      if (SKIP.some(([s, a, b]) => (s === 0 || s === nside) && x > a && x < b)) continue;
      if (out.some((r) => Math.hypot(r.x - x, r.z - z) < 9)) continue;
      out.push({ x: +x.toFixed(1), z: +z.toFixed(1), y: +naturalHeight(x, z).toFixed(1), scale: 1.05, what: 'avenue' });
    }
  };
  const c = T['greece-akropolis'], h = T['greece-helios'];
  const step = Math.round(18 / c.ds);
  for (let i = 0; i < c.n; i += step) if (c.x[i] <= 410 && c.x[i] >= -150 && c.z[i] > 240) add(c, i);
  for (let i = 0; i < h.n; i += Math.round(18 / h.ds)) if (h.x[i] < -86 && h.x[i] >= -150 && h.z[i] > 240) add(h, i);
  // one avenue for both routes: drop any tree too close to either corridor
  return out.filter((r) => Object.values(T).every((t) => corridorGap(t, r.x, r.z) - r.scale >= 4.5));
}
export function cityRows(): Row[] {
  const out = avenue();
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) { const x = 505 + s * 6, z = 60 + k * 16; out.push({ x, z, y: +naturalHeight(x, z).toFixed(1), scale: 1.1, what: 'lykeion' }); }
  for (const [a, r] of [[48, 27], [66, 25], [86, 27], [104, 26], [124, 27]]) {
    const x = -1960 + Math.cos((a * Math.PI) / 180) * r, z = -258 + Math.sin((a * Math.PI) / 180) * r;
    out.push({ x: +x.toFixed(1), z: +z.toFixed(1), y: 66, scale: 1.1, what: 'temple' });
  }
  for (const [cx, cz] of [[-785, -362], [-445, -410]]) {
    // three behind each Skala chapel, 9 m beyond it on the side away from the road, 5 m apart
    let bi = 0, bd = Infinity; for (let i = 0; i < h().n; i++) { const d = Math.hypot(h().x[i] - cx, h().z[i] - cz); if (d < bd) { bd = d; bi = i; } }
    let ux = cx - h().x[bi], uz = cz - h().z[bi]; const l = Math.hypot(ux, uz); ux /= l; uz /= l;
    for (const k of [-1, 0, 1]) { const x = cx + ux * 9 - uz * k * 5, z = cz + uz * 9 + ux * k * 5; out.push({ x: +x.toFixed(1), z: +z.toFixed(1), y: +naturalHeight(x, z).toFixed(1), scale: 1, what: 'bench' }); }
  }
  for (let k = 0; k < 12; k++) { const x = -1380 + (k % 6) * 5, z = -400 + Math.floor(k / 6) * 9; out.push({ x, z, y: +naturalHeight(x, z).toFixed(1), scale: 1.1, what: 'cemetery' }); }
  return out;
  function h() { return T['greece-helios']; }
}
/** the rows one route keeps: clear of its corridor and glide line by the scatter's rule, within 720 m */
export function rowsFor(routeId: string): Row[] {
  const t = T[routeId], all = cityRows();
  return all.filter((r) => {
    const rad = 1.0 * r.scale, cg = corridorGap(t, r.x, r.z);
    return cg - rad >= 4.5 && cg < 720 && glideGap(t, r.x, r.z) - rad - 4.6 >= 4.5;
  });
}
if (process.argv[1]?.endsWith('rows.ts')) {
  const all = cityRows();
  let worst = Infinity, wr: Row | null = null;
  for (const r of all) for (const t of Object.values(T)) { const g = corridorGap(t, r.x, r.z) - r.scale; if (g < worst) { worst = g; wr = r; } }
  const count: Record<string, number> = {}; for (const r of all) count[r.what] = (count[r.what] ?? 0) + 1;
  console.log('rows', all.length, count, 'closest (gap - radius) to either corridor', worst.toFixed(2), wr);
  for (const id of Object.keys(T)) console.log(id, 'keeps', rowsFor(id).length);
  const av = all.filter((r) => r.what === 'avenue');
  console.log('avenue x range', Math.min(...av.map((r) => r.x)), Math.max(...av.map((r) => r.x)), 'north', av.filter((r) => r.z < 268).length, 'south', av.filter((r) => r.z >= 268).length);
  writeFileSync('rows.json', JSON.stringify(all));
  console.log(all.filter((r) => r.what !== 'avenue' && r.what !== 'lykeion' && r.what !== 'cemetery').map((r) => `${r.what} (${r.x}, ${r.y}, ${r.z})`).join('\n'));
}
