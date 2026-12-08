// the Theatre Straight on both routes: x, z, half width, heading, every 18 m. usage: tsx straight.ts
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
for (const id of Object.keys(GREECE_ROUTES)) {
  const t = new Track(GREECE_ROUTES[id]() as never);
  const step = Math.round(18 / t.ds);
  const rows: string[] = [];
  for (let i = 0; i < t.n; i += step) {
    if (t.x[i] < -260 || t.x[i] > 560 || t.z[i] < 200 || t.z[i] > 330) continue;
    const j = Math.min(i + 1, t.n - 1), hd = Math.atan2(t.x[j] - t.x[i], t.z[j] - t.z[i]) * 180 / Math.PI;
    rows.push(`s${(i * t.ds).toFixed(0)} (${t.x[i].toFixed(0)},${t.z[i].toFixed(1)}) hw${t.halfW[i].toFixed(1)} hd${hd.toFixed(0)}`);
  }
  console.log(id, 'ds', t.ds, 'n', t.n, '\n ' + rows.join('\n '));
}
