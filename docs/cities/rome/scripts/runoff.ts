// The sprint's run-off: where it goes, how high, and how far it stays from the rest of the road.
import { Track } from './romeTrack';
import { ROME_ROUTES } from './romeRoutes';
import { naturalHeight } from './romeRegion';
import { LANDMARKS, footprintDist } from './romeLandmarks';
const t = new Track(ROME_ROUTES[process.argv[2] ?? 'rome-trionfi']());
const ds = t.ds, end = t.raceEnd;
console.log(`race end s ${(end * ds).toFixed(0)}, finish s ${(t.finishIndex * ds).toFixed(0)}, samples ${t.n} (run-off ${((t.n - 1 - end) * ds).toFixed(0)} m)`);
for (let i = end; i < t.n; i += 15) console.log(`  s ${(i * ds).toFixed(0)} (${t.x[i].toFixed(1)}, ${t.z[i].toFixed(1)}) y ${t.y[i].toFixed(1)} ground ${naturalHeight(t.x[i], t.z[i]).toFixed(1)} barrier ${t.barrierAt(i)}`);
let gap = Infinity, at = '';
for (let i = end; i < t.n; i++) for (let j = 0; j < end - 60; j++) {
  const d = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]) - (t.halfW[i] + t.halfW[j] + 2 * t.shoulder);
  if (d < gap) { gap = d; at = `run-off s ${(i * ds).toFixed(0)} / race s ${(j * ds).toFixed(0)}`; }
}
console.log(`  smallest corridor gap between the run-off and the race: ${gap.toFixed(1)} m (${at})`);
for (const lm of LANDMARKS) {
  let best = Infinity;
  for (let i = end; i < t.n; i++) best = Math.min(best, footprintDist(lm, t.x[i], t.z[i]) - t.halfW[i] - t.shoulder);
  if (best < 60) console.log(`  ${lm.name}: ${best.toFixed(1)} m from the run-off's corridor`);
}
