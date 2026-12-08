// Golden Canopy glare: the sky follows the leader's distance (17 -> 20 h over the race), sunYaw -1.0.
(globalThis as any).__CITY = 'amazon'; (globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint } from '../sim/routesAmazon';
const t = new Track(sprint()); (t as any).computeWalls();
const deg = 180 / Math.PI, yaw = Number(process.env.YAW ?? -1.0), from = Number(process.env.FROM ?? 17), to = Number(process.env.TO ?? 20);
const g = (t.gates as any[])[0];
let total = 0, glare = 0, openG = 0; const where: Record<string, number> = {};
const i0 = Math.round(36 / t.ds), i1 = Math.round(3840 / t.ds);
for (let i = i0; i < i1; i++) {
  if (i > g.launch && i < g.land) continue; // the pilot glides the Leap (east, see below)
  const s = i * t.ds, f = (s - 36) / 3804, h = from + (to - from) * f, d = (h - 6.2) / 12.9, az = d * Math.PI + yaw;
  const sb = ((90 + az * deg) % 360 + 360) % 360, el = 0.95 * Math.sin(Math.PI * d) * deg;
  const comp = i === g.launch ? 91.2 : ((Math.atan2(t.tx[i], -t.tz[i]) * deg) % 360 + 360) % 360;
  const step = i === g.launch ? 6.0 : t.ds / Math.max(5, t.speed[i]);
  total += step;
  const diff = Math.abs(((sb - comp) % 360 + 540) % 360 - 180);
  if (el > 0 && el < 16 && diff < 25) { glare += step; if (t.barrierAt(i) === 'none') openG += step; const k = String(Math.round(s / 100) * 100); where[k] = (where[k] ?? 0) + step; }
}
console.log(`yaw ${yaw} ${from}->${to}: glare ${glare.toFixed(1)} s of ${total.toFixed(0)} s (profile time), on open edges ${openG.toFixed(1)} s; where: ${Object.entries(where).map(([k, v]) => k + ':' + v.toFixed(1)).join(' ')}`);
