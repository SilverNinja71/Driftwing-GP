// Steam at Sunrise as a 2-lap race: where the sun stands at each point of each lap, and whether the sun sits
// inside the Steam Ring as seen from the chase camera (7 m back, 2.6 m up) on the Pier Street run-up.
// Run: cd .../cities/newyork && TMPDIR=$PWD/.tmp /home/user/driftwing-gp/node_modules/.bin/tsx gp/dawn.ts
import { Track } from '../scripts/nyTrack';
import { buildLumen } from '../scripts/nycRoutes';
const L = new Track(buildLumen().def), LAP = L.x.length * L.ds;
const deg = (r: number) => (r * 180) / Math.PI;
const sun = (h: number, yaw: number) => { const d = (h - 6.2) / 12.9, el = 0.95 * Math.sin(Math.PI * d), az = Math.PI * d + yaw; return { el, x: Math.cos(az), z: Math.sin(az) }; };
const idx = (s: number) => ((Math.round(s / L.ds) % L.x.length) + L.x.length) % L.x.length;
for (const yaw of [-0.05, -0.10]) for (const laps of [1, 2]) {
  console.log(`\n## ${laps} lap(s), 6.0 -> 6.9, sunYaw ${yaw}`);
  for (let lap = 0; lap < laps; lap++) for (const [n, s] of [['Clock St (tow lip)', 490], ['Pier St run-up', 1130], ['plates lip', 1176], ['River Drive', 1550], ['Leap lip', 2277]] as const) {
    const h = 6.0 + 0.9 * (lap * LAP + s) / (laps * LAP), S = sun(h, yaw), i = idx(s);
    const hd = Math.atan2(L.tx[i], L.tz[i]), sh = Math.atan2(S.x, S.z);
    let rel = deg(hd - sh); // + = right of the road (a larger heading angle is to the left) while (rel > 180) rel -= 360; while (rel < -180) rel += 360;
    console.log(`lap ${lap + 1} ${n.padEnd(18)} h ${h.toFixed(3)}  sun ${deg(S.el).toFixed(1)} deg up, ${Math.abs(rel).toFixed(1)} deg ${rel >= 0 ? 'right' : 'left'} of the road`);
  }
}
// the ring (contract form {ramp: 1, t: 0.35}: about 24.5 m past the lip, ~8 m over the road, lat 0) seen from the camera
const ringS = 1176 + 24.5, iR = idx(ringS), ringY = L.y[iR] + 8.0;
console.log(`\nring centre (${L.x[iR].toFixed(1)}, ${ringY.toFixed(1)}, ${L.z[iR].toFixed(1)}), r 3`);
for (const yaw of [-0.05, -0.10]) for (const s of [1110, 1120, 1130, 1140, 1150, 1160, 1170]) {
  const lapH = 6.0 + 0.9 * (LAP + s) / (2 * LAP), S = sun(lapH, yaw), i = idx(s - 7);
  const cx = L.x[i] + L.rx[i] * L.lineOff[i], cz = L.z[i] + L.rz[i] * L.lineOff[i], cy = L.y[i] + 2.6;
  const dx = L.x[iR] - cx, dz = L.z[iR] - cz, dist = Math.hypot(dx, dz);
  const ringEl = deg(Math.atan2(ringY - cy, dist)), ringAz = deg(Math.atan2(dx, dz)), sunAz = deg(Math.atan2(S.x, S.z)), rad = deg(Math.atan2(3, dist));
  const off = Math.hypot(ringEl - deg(S.el), ringAz - sunAz);
  console.log(`yaw ${yaw} car s ${s} (lap 2, h ${lapH.toFixed(3)}): ring ${ringEl.toFixed(1)} deg up, sun ${deg(S.el).toFixed(1)}; sun ${off.toFixed(1)} deg from the ring's centre, ring radius ${rad.toFixed(1)} deg -> ${off < rad ? 'IN' : 'out'}`);
}
