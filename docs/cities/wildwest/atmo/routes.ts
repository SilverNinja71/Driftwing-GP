// Both routes every 100 m: s, x, z, y, heading (compass). Run: ./node_modules/.bin/tsx routes.ts
import { Track } from '../scripts/track';
import { sundownRun, goldspurLoop } from '../scripts/wwRoutes';
for (const [name, t] of [['Sundown Run', new Track(sundownRun())], ['Goldspur Loop', new Track(goldspurLoop())]] as [string, Track][]) {
  const rows: string[] = [];
  for (let s = 0; s <= t.length; s += 100) { const i = Math.min(t.n - 1, Math.round(s / t.ds)); rows.push(`${s}:(${t.x[i].toFixed(0)},${t.z[i].toFixed(0)},${t.y[i].toFixed(0)})${((Math.atan2(t.tx[i], -t.tz[i]) * 180 / Math.PI + 360) % 360).toFixed(0)}`); }
  console.log(name + ': ' + rows.join(' '));
}
