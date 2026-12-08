// World points (x, y, z) of named stretches on both routes, for the mist banks, shafts and sound places.
(globalThis as any).__CITY = 'amazon';
import { Track } from '../sim/src/world/track';
import { sprint, circuit } from '../sim/routesAmazon';
for (const [name, def, ss] of [['sprint', sprint, [0, 262, 450, 622, 692, 800, 1090, 1150, 1400, 1585, 1880, 1962, 2234, 2300, 2600, 2830, 3058, 3120, 3280, 3440, 3640, 3700, 3840]], ['circuit', circuit, [0, 170, 350, 520, 602, 800, 1050, 1105, 1207, 1400, 1579, 1700]]] as const) {
  const t = new Track((def as any)());
  console.log(name + ': ' + (ss as readonly number[]).map((s) => { const i = Math.min(t.n - 1, Math.round(s / t.ds)); return `${s}:(${t.x[i].toFixed(0)},${t.y[i].toFixed(1)},${t.z[i].toFixed(0)})`; }).join(' '));
}
