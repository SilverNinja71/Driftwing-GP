// Scratch: the speed profile (racing line target, km/h) around the ramps, gates and corners; and, for each
// gate, where a dive from t would land relative to the road's heading (alignment) and tEnter on a fine scan.
import { tracks } from '../scripts/place';
import { glideShape } from '../scripts/track';
const W = tracks.windhorse, C = tracks.basecamp;
const kmh = (T: any, s: number) => (T.speed[Math.round((((s % T.length) + T.length) % T.length) / T.ds)] * 3.6).toFixed(0);
const row = (T: any, name: string, from: number, to: number, step: number) => { const a: string[] = []; for (let s = from; s <= to; s += step) a.push(`${s}:${kmh(T, s)}`); console.log(`${name}: ${a.join(' ')}`); };
row(C, 'circuit 1900-2117', 1900, 2110, 30);
row(C, 'circuit 0-520', 0, 520, 20);
row(C, 'circuit 780-1180', 780, 1180, 25);
row(W, 'sprint 1260-1660', 1260, 1660, 25);
row(W, 'sprint 1840-1910', 1840, 1910, 10);
row(W, 'sprint 2480-3060 (Stairs)', 2480, 3060, 40);
row(W, 'sprint 3240-3660 (cave)', 3240, 3660, 30);
row(W, 'sprint 3650-4070 (ledge)', 3650, 4070, 20);
row(W, 'sprint 4040-4290 (arete)', 4040, 4290, 25);
row(W, 'sprint 0-660', 0, 660, 40);
for (const [id, T] of Object.entries(tracks) as [string, any][]) for (const [gi, g] of (T.gates as any[]).entries()) {
  const parts: string[] = []; let tEnter = 1;
  for (let k = 100; k >= 50; k--) {
    const t = k / 100;
    const x = g.start[0] + (g.target[0] - g.start[0]) * t, z = g.start[2] + (g.target[2] - g.start[2]) * t;
    const y = g.start[1] + (g.target[1] - g.start[1]) * t + g.apex * glideShape(t);
    const i = T.nearestGlobal(x, z);
    const lat = (x - T.x[i]) * T.rx[i] + (z - T.z[i]) * T.rz[i];
    const on = Math.abs(lat) <= T.halfW[i] && Math.abs(T.y[i] - y) < 25;
    if (on && tEnter === (k + 1) / 100) tEnter = t; else if (k === 100 && on) tEnter = 1;
    const rh = Math.atan2(T.tx[i], T.tz[i]); const al = Math.abs(Math.atan2(Math.sin(rh - g.bearing), Math.cos(rh - g.bearing)));
    if (k % 5 === 0) parts.push(`${t.toFixed(2)}:${on ? 's' + (i * T.ds).toFixed(0) + ' al ' + al.toFixed(2) + ' h ' + (y - T.y[i]).toFixed(1) : 'off'}`);
  }
  console.log(`${id} gate ${gi}: tEnter ${tEnter.toFixed(2)} | ${parts.reverse().join(' | ')}`);
}
