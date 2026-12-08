// Compass heading, position and sun bearing at flight lips and a few places (sprint at Golden Canopy's sky).
(globalThis as any).__CITY = 'amazon'; (globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
const deg = 180 / Math.PI;
const sun = (h: number, yaw: number) => { const d = (h - 6.2) / 12.9, az = d * Math.PI + yaw; return { b: ((90 + az * deg) % 360 + 360) % 360, e: 0.95 * Math.sin(Math.PI * d) * deg }; };
for (const [name, mk, pts] of [['sprint', sprint, [36, 250, 700, 801, 886, 1040, 1416, 1962, 2094, 2300, 2575, 2680, 2900, 3300, 3700, 3840]], ['circuit', circuit, [0, 600, 740, 1110, 1250, 1301, 1569, 1800]]] as const) {
  const t = new Track((mk as any)()); (t as any).computeWalls();
  for (const s of pts) {
    const i = Math.min(t.n - 1, Math.round(s / t.ds));
    const comp = ((Math.atan2(t.tx[i], -t.tz[i]) * deg) % 360 + 360) % 360;
    let extra = '';
    if (name === 'sprint') { const h = 17 + 3 * Math.max(0, (s - 36) / 3804); const S = sun(h, -1.0); const rel = ((S.b - comp + 540) % 360) - 180; extra = `  [Golden Canopy ${h.toFixed(2)} h: sun ${S.b.toFixed(0)}° up ${S.e.toFixed(1)}°, ${rel > 0 ? rel.toFixed(0) + '° right of' : (-rel).toFixed(0) + '° left of'} the nose]`; }
    console.log(`${name} ${String(s).padStart(4)}: (${t.x[i].toFixed(0)}, ${t.y[i].toFixed(1)}, ${t.z[i].toFixed(0)}) heading ${comp.toFixed(0)}°, ${(t.speed[i]*3.6).toFixed(0)} km/h, curv ${(t.curv[i]*1000).toFixed(1)}/km, halfW ${t.halfW[i].toFixed(1)}, barrier ${t.barrierAt(i)}${extra}`);
  }
}
