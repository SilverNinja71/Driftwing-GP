// Candidate spots for Asprochori's two smaller churches (0.7 scale: r 6.3, h 8.4).
import { PLATFORMS, naturalHeight } from '../tools/greece-region';
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 };
const T = ['greece-helios', 'greece-akropolis'].map((id) => new Track(GREECE_ROUTES[id]() as never) as any);
function gap(t: any, x: number, z: number) {
  let best = Infinity; const segs = t.closed ? t.n : t.n - 1;
  for (let a = 0; a < segs; a++) {
    const b = (a + 1) % t.n, ax = t.x[a], az = t.z[a], dx = t.x[b] - ax, dz = t.z[b] - az, l2 = dx * dx + dz * dz;
    const u = l2 > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - dx * u, z - az - dz * u) - (t.halfW[a] * (1 - u) + t.halfW[b] * u + t.shoulder));
  }
  return best;
}
const r = 6.3;
for (const [x, z] of [[-1330, -372], [-1300, -375], [-1420, -372], [-1060, -318], [-1080, -322], [-1110, -320], [-1270, -312], [-1290, -315], [-1400, -318], [-1430, -320], [-1020, -330], [-1040, -326]]) {
  const h = naturalHeight(x, z);
  let lo = Infinity, hi = -Infinity;
  for (let k = 0; k < 16; k++) { const a = (k / 16) * Math.PI * 2; const v = naturalHeight(x + Math.cos(a) * r, z + Math.sin(a) * r); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  console.log(`(${x}, ${z}) h ${h.toFixed(1)} footprint ${lo.toFixed(1)}..${hi.toFixed(1)} corridor ${(gap(T[0], x, z) - r).toFixed(1)}`);
}
