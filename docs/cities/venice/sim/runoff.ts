import { Track } from './track';
import { ponteLungo } from './vroutes';
const t = new Track(ponteLungo());
const out: string[] = [];
for (let i = t.raceEnd; i < t.n; i += 5) out.push(`${((i - t.finishIndex) * t.ds).toFixed(0)}:(${t.x[i].toFixed(1)},${t.z[i].toFixed(1)}) hw ${t.halfW[i].toFixed(1)}`);
console.log(out.join('  '));
// best column spots: clearance to the corridor for a grid of candidate points
for (const [cx, cz] of [[10, 98], [6, 90], [2, 84], [0, 80], [-4, 88], [4, 76], [50, 98], [48, 90], [46, 84]] as [number, number][]) {
  let w = Infinity;
  for (let i = 0; i < t.n; i++) w = Math.min(w, Math.hypot(t.x[i] - cx, t.z[i] - cz) - t.halfW[i] - t.shoulder - 1.5);
  console.log(`column at (${cx}, ${cz}): ${w.toFixed(1)} m`);
}
