// Candidate moorings for the 18 kaikia: in water (centre h < -1.2, both ends h < -0.3), >= 5 m + r from both corridors.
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
const R = 4.5;
function test(x: number, z: number, rot: number) {
  // rot: hull axis yaw (rad), the hull's long axis along (cos rot, -sin rot)
  const ux = Math.cos(rot), uz = -Math.sin(rot);
  const hc = naturalHeight(x, z), h1 = naturalHeight(x + ux * 4.4, z + uz * 4.4), h2 = naturalHeight(x - ux * 4.4, z - uz * 4.4);
  const g = Math.min(gap(T[0], x, z), gap(T[1], x, z)) - R;
  return { hc, h1, h2, g, ok: hc < -1.2 && h1 < -0.3 && h2 < -0.3 && g >= 5 };
}
// fishing quay: find the coast (first x going west from -300 with h < 0) at each z, put the boat 6 m further west, axis east-west
const quay: string[] = [];
for (let z = 20; z <= 112; z += 8) {
  let xc = -300; while (naturalHeight(xc, z) >= 0 && xc > -420) xc -= 0.5;
  const x = xc - 6.5;
  const r = test(x, z, 0);
  quay.push(`(${x.toFixed(1)}, ${z}) coast ${xc.toFixed(1)} hc ${r.hc.toFixed(1)} ends ${r.h1.toFixed(1)}/${r.h2.toFixed(1)} gap ${r.g.toFixed(1)} ${r.ok ? 'OK' : 'no'}`);
}
console.log('fishing quay:\n ' + quay.join('\n '));
// old port: search a grid south-west of the sea wall
const port: string[] = [];
for (let z = -230; z <= -150; z += 8) for (let x = -640; x <= -520; x += 8) {
  const r = test(x, z, 0.6);
  if (r.ok && r.hc > -6) port.push(`(${x}, ${z}) hc ${r.hc.toFixed(1)} gap ${r.g.toFixed(1)}`);
}
console.log('old port candidates:\n ' + port.join('\n '));
for (const z of [-170, -180, -190, -200, -210]) {
  const row: string[] = [];
  for (let x = -620; x <= -520; x += 5) row.push(naturalHeight(x, z).toFixed(1));
  console.log(`z ${z}: x -620..-520 step 5:`, row.join(' '));
}
