// Where the low sun (arch centre z from argv[2], default -560) (3.2 deg up at bearing 271.4 deg) meets the arch's mid-plane (x -1862), seen from the lip and
// from Ring A, against the opening's inner outline (kit.ts IN; local z -> world z -560 + z, so local -z is north).
const IN: [number, number][] = [[-17.6, -7], [-17, 0], [-16.9, 6], [-16.5, 12], [-15.6, 18], [-14, 23.5], [-11.5, 28], [-8, 31.6], [-4.2, 33.5], [-1, 34], [2, 33.7], [6, 32.2], [10, 29.2], [13.2, 24.8], [15.4, 19], [16.6, 12], [17, 6], [17.1, 0], [17.3, -7]];
const el = (3.2 * Math.PI) / 180, az = (271.4 * Math.PI) / 180;
const dir = { x: Math.sin(az) * Math.cos(el), y: Math.sin(el), z: -Math.cos(az) * Math.cos(el) }; // bearing 0 = north = -z
const edgeAt = (y: number, side: -1 | 1) => { // the opening's edge (local z) at local height y, on one side
  const pts = side < 0 ? IN.slice(0, 10) : IN.slice(9);
  for (let i = 0; i + 1 < pts.length; i++) { const [z0, y0] = pts[i], [z1, y1] = pts[i + 1]; if ((y - y0) * (y - y1) <= 0 && y0 !== y1) return z0 + ((y - y0) / (y1 - y0)) * (z1 - z0); }
  return NaN;
};
for (const [name, ex, ey, ez] of [['lip eye', -1556, 160.0, -560.0], ['Ring A', -1650, 164.3, -556.8]] as const) {
  const t = (-1862 - ex) / dir.x, y = ey + dir.y * t, z = ez + dir.z * t, d = Math.hypot(-1862 - ex, z - ez);
  const AZ = Number(process.argv[2] ?? -560); const ly = y - 149.7, lz = z - AZ;
  const n = edgeAt(ly, -1), s = edgeAt(ly, 1);
  const deg = (m: number) => ((Math.atan2(m, d) * 180) / Math.PI).toFixed(2);
  const mid = (n + s) / 2;
  console.log(`${name}: ${d.toFixed(0)} m; sun meets the arch at ${ly.toFixed(1)} m over its road (opening top 34 m), ${(-lz).toFixed(1)} m north of the arch centre line; opening there z ${n.toFixed(1)}..${s.toFixed(1)} (half ${deg((s - n) / 2)} deg); sun ${deg(mid - lz)} deg north of the opening's middle; margins N ${deg(lz - n)} / S ${deg(s - lz)} deg (disc radius 0.27)`);
}
