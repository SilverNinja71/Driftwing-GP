// How long the falls stay in the chase camera's frame during the Leap, for camera "look" schedules
// (E8: the chase camera eases `yaw` toward the falls between glide fractions `from` and `to`).
import { naturalHeight } from '../sim/src/world/amazon';
const start = [55.5, 52.9, -420.1], target = [253.3, 52.7, -425.0], apex = 7.78;
const span = Math.hypot(target[0] - start[0], target[2] - start[2]);
const fx = (target[0] - start[0]) / span, fz = (target[2] - start[2]) / span;
const smooth = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const pts = { centre: [150, 24, -472], lipE: [170, 47, -472], lipW: [130, 47, -472], spray: [150, 6, -460], mother: [78, 100, -508] } as Record<string, number[]>;
for (const view of [0, 1]) {
  const v = 40, dist = (view ? 8.2 : 5.4) * 1.75 + Math.min(v, 80) * 0.012, up = (view ? 2.6 : 1.75) + 1.6;
  const vfov = (view ? 56 : 60) + Math.min(v, 90) * 0.15 + 9;
  for (const aspect of [16 / 9, 4 / 3]) {
    const hHalf = Math.atan(Math.tan(vfov / 2 * Math.PI / 180) * aspect) * 180 / Math.PI;
    for (const [yaw, from, to] of [[0, 0, 1], [-0.22, 0.1, 0.55], [-0.45, 0.05, 0.6], [-0.6, 0.05, 0.62], [-0.8, 0.1, 0.65]]) {
      const N = 100; const share: Record<string, number> = {}; let lastIn = 0;
      for (let k = 0; k <= N; k++) {
        const t = k / N;
        // eased bump: in over the first 30 % of [from, to], out over the last 30 %
        const w = to > from ? smooth(from, from + 0.3 * (to - from), t) * (1 - smooth(to - 0.3 * (to - from), to, t)) : 0;
        const camYaw = yaw * w;
        const hx = fx * Math.cos(camYaw) - fz * Math.sin(camYaw), hz = fx * Math.sin(camYaw) + fz * Math.cos(camYaw);
        // the camera trails behind along the glide (not along its own yaw), as camera.ts does with its yaw
        const x = start[0] + (target[0] - start[0]) * t, z = start[2] + (target[2] - start[2]) * t;
        const y = start[1] + (target[1] - start[1]) * t + apex * 16 * t * t * (1 - t) * (1 - t);
        const cx = x - hx * dist, cz = z - hz * dist, cy = y + up;
        for (const [name, p] of Object.entries(pts)) {
          const dx = p[0] - cx, dz = p[2] - cz, dy = p[1] - cy;
          const fwd = dx * hx + dz * hz, lat = dx * -hz + dz * hx;
          const a = Math.atan2(lat, fwd) * 180 / Math.PI;
          const pitch = Math.atan2(dy, Math.hypot(dx, dz)) * 180 / Math.PI;
          const ok = Math.abs(a) < hHalf - 4 && pitch > -vfov / 2 - 6 && pitch < vfov / 2 - 6;
          if (ok) { share[name] = (share[name] ?? 0) + 1; if (name === 'centre') lastIn = t; }
        }
      }
      console.log(`${view ? 'far ' : 'near'} ${aspect > 1.5 ? '16:9' : ' 4:3'} hfov/2 ${hHalf.toFixed(0)}° look yaw ${yaw.toFixed(2)} (${from}-${to}): ` + Object.keys(pts).map((k) => `${k} ${(100 * (share[k] ?? 0) / (N + 1)).toFixed(0)}%`).join(', ') + ` | falls centre last in frame at t ${lastIn.toFixed(2)} (${(lastIn * span / 40).toFixed(1)} s of ${(span / 40).toFixed(1)} s)`);
    }
  }
}
