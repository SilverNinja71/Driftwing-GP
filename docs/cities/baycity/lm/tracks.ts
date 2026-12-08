// Both bay city routes on the layout's proposed pipeline (read-only use of ../scripts), plus the bridge's
// deck profile read off the Fogline Run's own samples.
import { Track as TrackBay, TrackKnobs } from '../scripts/trackBay.ts';
import { lanternCircuit, foglineSprint } from '../scripts/bayRoutes.ts';

function build(def: any) { TrackKnobs.on = true; const t: any = new TrackBay(def); TrackKnobs.on = false; return t; }
export const fog: any = build(foglineSprint());
export const lan: any = build(lanternCircuit());
export const BX = -1640;

/** road surface y on the bridge at z (from the Fogline samples on x = -1640) */
const prof: [number, number][] = [];
for (let i = 0; i < fog.x.length; i++) if (Math.abs(fog.x[i] - BX) < 0.5 && fog.z[i] > -1760 && fog.z[i] < -600) prof.push([fog.z[i], fog.y[i]]);
prof.sort((a, b) => a[0] - b[0]);
export function deckY(z: number) {
  if (z <= prof[0][0]) return prof[0][1];
  for (let i = 1; i < prof.length; i++) if (z <= prof[i][0]) {
    const [z0, y0] = prof[i - 1], [z1, y1] = prof[i];
    return y0 + ((y1 - y0) * (z - z0)) / (z1 - z0);
  }
  return prof[prof.length - 1][1];
}
/** nearest centreline distance from (x, z) to either route, with s and route id */
export function nearest(x: number, z: number) {
  let best = { d: 1e9, s: 0, id: '', i: 0, hw: 6 };
  for (const [id, t] of [['fogline', fog], ['lantern', lan]] as [string, any][]) {
    for (let i = 0; i < t.x.length; i += 1) {
      const d = Math.hypot(t.x[i] - x, t.z[i] - z);
      if (d < best.d) best = { d, s: i * t.ds, id, i, hw: t.halfW[i] };
    }
  }
  return best;
}
