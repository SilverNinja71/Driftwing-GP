// Critic: the sun's path in Between the Towers (sweep 18.0 -> SUNSET_GAP.hour, sunYaw SUNSET_GAP.yaw), as seen from
// the circuit's chase eye: elevation and compass bearing against the towers' bearings and tops (critic/out_eye.txt).
import { sunDirection } from '/home/user/driftwing-gp/src/render/tod.ts';
const D = 180 / Math.PI, HOUR = 18.801, YAW = 0.401, BRONZE = 216;
const v = { x: 0, y: 0, z: 0, set(x: number, y: number, z: number) { this.x = x; this.y = y; this.z = z; return this; }, normalize() { return this; } };
for (const t of [0, 45, 90, 135, 168, 180, 194.5, 216]) {
  const h = 18.0 + (HOUR - 18.0) * Math.min(1, t / BRONZE);
  const d = sunDirection(h, YAW, v as never) as unknown as { x: number; y: number; z: number };
  const elev = Math.atan2(d.y, Math.hypot(d.x, d.z)) * D;
  const bearing = ((Math.atan2(d.x, -d.z) * D) + 360) % 360;
  console.log(`race ${t.toFixed(1)} s, hour ${h.toFixed(3)}: sun ${elev.toFixed(2)} deg up at bearing ${bearing.toFixed(1)} (south tower 277.6 / top 4.91 deg, north tower 298.7 / top 4.35 deg, cable 1.94 deg at 288.8)`);
}
