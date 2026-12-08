// The speed profile right after each gate's landing (what the AI aims at once it lands).
import { Track } from '../scripts/nyTrack';
import { buildRainlight, buildLumen } from '../scripts/nycRoutes';
const R = new Track(buildRainlight().def), L = new Track(buildLumen().def);
for (const [n, t] of [['ny-rainlight', R], ['ny-lumen', L]] as const) for (const g of t.gates) {
  const s0 = g.land * t.ds, row: string[] = [];
  for (let d = -20; d <= 140; d += 20) { const i = Math.round((s0 + d) / t.ds) % t.x.length; row.push(`${d >= 0 ? '+' : ''}${d}: ${(t.speed[i] * 3.6).toFixed(0)}`); }
  console.log(`${n} gate landing s ${s0.toFixed(0)} (profile km/h): ${row.join('  ')}`);
}
