// Each landmark's nearest road sample, which side it is on, and its clearance from the corridor
// (markdown rows for the placement map). Usage: npx tsx sides.ts [routeId]
import { Track } from './romeTrack';
import { ROME_ROUTES } from './romeRoutes';
import { LANDMARKS, footprintDist } from './romeLandmarks';
const t = new Track(ROME_ROUTES[process.argv[2] ?? 'rome-anello']());
const n = t.raceEnd + 1;
for (const lm of LANDMARKS) {
  let best = Infinity, at = 0;
  for (let i = 0; i < n; i++) {
    const d = footprintDist(lm, t.x[i], t.z[i]) - t.halfW[i] - t.shoulder;
    if (d < best) { best = d; at = i; }
  }
  const pr = t.project(lm.x, lm.z, at);
  const side = lm.overhead && best < 0 ? 'over' : pr.lat >= 0 ? 'right' : 'left';
  const size = lm.kind === 'circle' ? `r ${lm.r}` : `${2 * (lm.rx ?? 0)} x ${2 * (lm.rz ?? 0)}`;
  const clear = lm.overhead && best < 0 ? `${(lm.overhead.underside - t.y[at]).toFixed(1)} m headroom` : `${best.toFixed(1)} m`;
  console.log(`| ${lm.name} | (${lm.x.toFixed(0)}, ${lm.z.toFixed(0)}) | ${size} m, ${lm.h} m tall | s ${(at * t.ds).toFixed(0)} | ${side} | ${clear} |`);
}
