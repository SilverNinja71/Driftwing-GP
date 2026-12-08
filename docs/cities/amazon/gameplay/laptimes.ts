// Time into a circuit lap at given road metres, from the speed profile scaled to the pilot's 54.3 s flying lap
// (glide counted as 6.0 s), and the sprint lip times from Golden Canopy's 106.3 s.
(globalThis as any).__CITY = 'amazon'; (globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { circuit, sprint } from '../sim/routesAmazon';
for (const [name, mk, lapT, marks, from] of [['circuit', circuit, 54.3, [740, 1301, 1569, 1829], 0], ['sprint', sprint, 106.3, [886, 1962, 2234, 2680, 3840], 36]] as const) {
  const t = new Track((mk as any)()); (t as any).computeWalls();
  const g = (t.gates as any[])[0];
  const i0 = Math.round(from / t.ds); let lap = 6.0; const cum: number[] = [];
  for (let i = 0; i < t.n; i++) { cum.push(lap - 6.0); if (i < i0) continue; if (i > g.launch && i < g.land) continue; lap += t.ds / Math.max(5, t.speed[i]); }
  const end = Math.round((name === 'sprint' ? 3840 : 1829) / t.ds) - 1;
  const total = cum[Math.min(end, t.n - 1)] + 6.0, k = (lapT - 6.0) / (total - 6.0);
  console.log(name + ': ' + marks.map((s) => { const i = Math.min(t.n - 1, Math.round(s / t.ds)); const tt = (cum[i] - cum[i0]) * k + (i >= g.land ? 6.0 : 0); return `${s} at ${tt.toFixed(1)} s`; }).join(', '));
}
