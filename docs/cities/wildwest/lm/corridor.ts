// Corridor half width, centre and heading at the stations the landmarks span.
import { sprint } from './clear.ts';
const at = (s: number) => { const t = sprint, i = Math.round(s / t.ds), j = Math.min(t.n - 1, i + 1);
  const hd = (Math.atan2(t.x[j] - t.x[i], t.z[j] - t.z[i]) * 180) / Math.PI;
  return `s ${s}: (${t.x[i].toFixed(1)}, ${t.z[i].toFixed(1)}) y ${t.y[i].toFixed(1)} heading ${hd.toFixed(1)} corridor ±${(t.halfW[i] + t.shoulder).toFixed(2)}`; };
for (const s of [870, 1690, 1758, 1966, 2226, 2240, 2260, 2280, 2296, 2540, 2554, 2568, 3034]) console.log(at(s));
