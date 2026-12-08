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
// quay edge per z: walk south (+z) from the road side at fixed x until h < 0
const edge: [number, number][] = [];
for (let x = -600; x <= -536; x += 1) { let z = -215; while (naturalHeight(x, z) >= 0 && z < -150) z += 0.5; edge.push([x, z]); }
console.log('edge samples:', edge.filter((_, i) => i % 8 === 0).map(([x, z]) => `(${x}, ${z})`).join(' '));
const rot = 1.22, ux = Math.cos(rot), uz = -Math.sin(rot);
for (const x of [-594, -583, -572, -561, -550, -539]) {
  const e = edge.find((p) => p[0] === x)!;
  // centre 6 m out from the edge along the hull axis pointing seaward (-ux, -uz) = (-0.34, 0.94)
  const cx = e[0] - ux * 6, cz = e[1] - uz * 6;
  const hc = naturalHeight(cx, cz), h1 = naturalHeight(cx + ux * 4.4, cz + uz * 4.4), h2 = naturalHeight(cx - ux * 4.4, cz - uz * 4.4);
  const g = Math.min(gap(T[0], cx, cz), gap(T[1], cx, cz)) - 4.5;
  console.log(`edge (${e[0]}, ${e[1]}) boat (${cx.toFixed(1)}, ${cz.toFixed(1)}) hc ${hc.toFixed(1)} ends ${h1.toFixed(1)}/${h2.toFixed(1)} gap ${g.toFixed(1)}`);
}
