// Rough race clock along Sundown Run and the Goldspur Loop: the AI's target speeds with launch and
// braking limits (5 m/s2 up, 9 m/s2 down), for the first-30-seconds script and the train's timing.
import { Track } from './track';
import { sundownRun, goldspurLoop } from './wwRoutes';
const t = new Track(sundownRun({ from: 1758, to: 1966 }, { from: 1114, to: 1634 }));
const c = new Track(goldspurLoop({ from: 1247, to: 1457 }));
const clock = (tr: Track, from: number, end: number, v0 = 0) => {
  const n = end - from;
  const v = new Float64Array(n + 1);
  for (let k = 0; k <= n; k++) v[k] = tr.speed[tr.idx(from + k)];
  v[0] = Math.min(v[0], v0);
  for (let k = 1; k <= n; k++) v[k] = Math.min(v[k], Math.sqrt(v[k - 1] ** 2 + 2 * 5 * tr.ds));
  for (let k = n - 1; k >= 0; k--) v[k] = Math.min(v[k], Math.sqrt(v[k + 1] ** 2 + 2 * 9 * tr.ds));
  const time = new Float64Array(n + 1);
  for (let k = 1; k <= n; k++) time[k] = time[k - 1] + tr.ds / Math.max(1, (v[k] + v[k - 1]) / 2);
  return { v, time };
};
const start = t.startIndex - Math.round(12 / t.ds); // row 2 of the grid
const { v, time } = clock(t, start, t.raceEnd);
const marks: [string, number][] = [['grid row 2', 24], ['line', 36], ['Depot Corner braking', 170], ['Depot Corner apex', 215], ['Rail Run', 300], ['Wash Turn apex', 805], ['Washout Trestle overhead', 870], ['Slickrock Ramp lip', 960], ["Prospector's Bends in", 1114], ['Bends out / mine yard', 1634], ['tramway overhead', 1690], ['tunnel in', 1758], ['tunnel out', 1966], ['the lip', 2080], ['landing (glide ~5.5 s)', 2484], ['Sundown Arch', 2556], ['Culvert Jump', 3036], ['finish', 3976]];
let glideSkip = 0;
for (const [label, s] of marks) {
  const k = Math.round(s / t.ds) - start;
  if (label.startsWith('landing')) glideSkip = time[k] - time[Math.round(2080 / t.ds) - start] - 5.5;
  const tt = time[k] - (s > 2080 ? glideSkip : 0);
  console.log(`${label.padEnd(28)} s ${String(s).padStart(5)}  t ${tt.toFixed(1).padStart(5)} s (ground route ${time[k].toFixed(1)} s)  ${(v[k] * 3.6).toFixed(0)} km/h`);
}
const lap = clock(c, 0, c.n, 0);
const lap2 = clock(c, 0, c.n, lap.v[c.n]);
console.log(`Goldspur Loop: standing lap ${lap.time[c.n].toFixed(1)} s, flying lap ${lap2.time[c.n].toFixed(1)} s on the ground route (the gully glide saves ~9.4 s: see gate-ww.ts)`);
