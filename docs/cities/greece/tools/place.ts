// Prints ground height and road gap on a grid, to place landmarks. usage: tsx place.ts x0 x1 dx z0 z1 dz
import { GREECE_ROUTES } from './greece-routes';
import { Track } from './track-gr';
import { naturalHeight, coast } from './greece-region';
const tracks = ['greece-helios', 'greece-akropolis'].map((id) => new Track(GREECE_ROUTES[id]() as never));
export function gap(x: number, z: number) {
  let best = 1e9, s = 0, id = '';
  for (const t of tracks) {
    const i = (t as any).nearestGlobal(x, z);
    const d = Math.hypot(t.x[i] - x, t.z[i] - z) - t.halfW[i] - t.shoulder;
    if (d < best) { best = d; s = i * t.ds; id = t.def.id; }
  }
  return { gap: best, s, id };
}
const [x0, x1, dx, z0, z1, dz] = process.argv.slice(2).map(Number);
if (process.argv.length > 7) {
  let hdr = '   z\\x  ';
  for (let x = x0; x <= x1; x += dx) hdr += String(x).padStart(9);
  console.log(hdr);
  for (let z = z0; z <= z1; z += dz) {
    let row = String(z).padStart(7) + ' ';
    for (let x = x0; x <= x1; x += dx) {
      const g = gap(x, z).gap, h = naturalHeight(x, z), c = coast(x, z).d;
      row += (h.toFixed(0) + (g < 4 ? 'R' : g < 14 ? 'r' : c < 0 ? '~' : ' ') + Math.min(99, Math.max(-9, g)).toFixed(0)).padStart(9);
    }
    console.log(row);
  }
}
