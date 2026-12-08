// Where the hairpin benches are, and how far each proposed row tree stands from both routes' corridors and
// glide lines (the kit's rows skip the scatter's checks, so they must clear by themselves). usage: tsx rowcheck.ts
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { naturalHeight } from '../tools/greece-region';
import { clamp, lerp } from '/home/user/driftwing-gp/src/core/math';
const tracks = Object.keys(GREECE_ROUTES).map((id) => ({ id, t: new Track(GREECE_ROUTES[id]() as never) }));
function gap(t: Track, x: number, z: number) {
  let best = Infinity, bi = -1;
  for (let a = 0; a < t.n - 1; a++) {
    const b = a + 1, ax = t.x[a], az = t.z[a], dx = t.x[b] - ax, dz = t.z[b] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
    const d = Math.hypot(x - ax - dx * u, z - az - dz * u) - (lerp(t.halfW[a], t.halfW[b], u) + t.shoulder);
    if (d < best) { best = d; bi = a; }
  }
  return { d: best, i: bi };
}
function glide(t: Track, x: number, z: number) {
  let best = Infinity;
  for (const g of t.gates) {
    const ax = g.start[0], az = g.start[2], dx = g.target[0] - ax, dz = g.target[2] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? clamp(((x - ax) * dx + (z - az) * dz) / l2, 0, 1) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - 4.6);
  }
  return best;
}
// the chapels and where the road is from them
for (const [name, cx, cz] of [['chapel 1', -785, -362], ['chapel 2', -445, -410]] as [string, number, number][]) {
  const t = tracks[0].t; const g = gap(t, cx, cz);
  console.log(name, 'gap', g.d.toFixed(1), 'nearest s', (g.i * t.ds).toFixed(0), 'road at', t.x[g.i].toFixed(0), t.z[g.i].toFixed(0), 'h', naturalHeight(cx, cz).toFixed(1));
}
export type Row = { x: number; z: number; scale: number; what: string };
export function rowsV2(): Row[] {
  const out: Row[] = [];
  // Theatre Straight avenue, every 18 m from x -150 to 400, 15.1 m off the centre line (6 m off the asphalt edge),
  // skipping: north side x -40..80 (the theatre's front: keep the cavea, its crowd and the Parthenon in view from the
  // grid), south side x 20..60 (the grid crowd), both sides x 211..336 (the Dig Ramp flight, the Agora ring, the dig)
  for (let x = -150; x <= 400; x += 18) for (const side of [-1, 1]) {
    if (side < 0 && x > -40 && x < 80) continue;
    if (side > 0 && x > 20 && x < 60) continue;
    if (x > 210 && x < 337) continue;
    out.push({ x, z: 268 + side * 15.1, scale: 1.05, what: 'avenue' });
  }
  // the Lykeion garden: two rows 12 m apart, 9 trees each
  for (let k = 0; k < 9; k++) for (const s of [-1, 1]) out.push({ x: 505 + s * 6, z: 60 + k * 16, scale: 1.1, what: 'lykeion' });
  // Temple of Helios: five on the platform's south edge, off every sightline to the columns and the sun
  for (const [a, r] of [[48, 27], [66, 25], [86, 27], [104, 26], [124, 27]]) out.push({ x: -1960 + Math.cos(a * Math.PI / 180) * r, z: -258 + Math.sin(a * Math.PI / 180) * r, scale: 1.1, what: 'temple' });
  // Asprochori cemetery: 2 rows of 6
  for (let k = 0; k < 12; k++) out.push({ x: -1380 + (k % 6) * 5, z: -400 + Math.floor(k / 6) * 9, scale: 1.1, what: 'cemetery' });
  return out;
}
const rows = rowsV2();
// bench cypresses: three behind each chapel, on the side away from the road
for (const [cx, cz] of [[-785, -362], [-445, -410]]) {
  const t = tracks[0].t; const g = gap(t, cx, cz);
  let ux = cx - t.x[g.i], uz = cz - t.z[g.i]; const l = Math.hypot(ux, uz); ux /= l; uz /= l;
  for (const k of [-1, 0, 1]) rows.push({ x: cx + ux * 9 + -uz * k * 5, z: cz + uz * 9 + ux * k * 5, scale: 1, what: 'bench' });
}
let worst = Infinity;
for (const r of rows) {
  let d = Infinity, gl = Infinity;
  for (const { t } of tracks) { d = Math.min(d, gap(t, r.x, r.z).d); gl = Math.min(gl, glide(t, r.x, r.z)); }
  const need = 4.5 + 1.0 * r.scale;
  if (d < need + 2 || gl < need) console.log('CLOSE', r.what, r.x.toFixed(1), r.z.toFixed(1), 'corridor', d.toFixed(1), 'glide', gl.toFixed(1));
  worst = Math.min(worst, d);
  if (r.what === 'bench' || r.what === 'temple') console.log(r.what, r.x.toFixed(1), r.z.toFixed(1), 'h', naturalHeight(r.x, r.z).toFixed(1), 'corridor', d.toFixed(1), 'glide', gl.toFixed(1));
}
const count: Record<string, number> = {}; for (const r of rows) count[r.what] = (count[r.what] ?? 0) + 1;
console.log('rows', rows.length, count, 'closest to a corridor', worst.toFixed(1));
