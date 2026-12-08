// Distances along the railway from the Goldspur depot (x = +100) to the points the train is timed to.
import { RAILWAY } from './wwTerrain';
const at = (x: number) => {
  let acc = 0;
  for (let k = 0; k < RAILWAY.length - 1; k++) {
    const a = RAILWAY[k], b = RAILWAY[k + 1];
    const L = Math.hypot(b.x - a.x, b.z - a.z);
    if ((a.x - x) * (b.x - x) <= 0) return acc + (L * (a.x - x)) / (a.x - b.x);
    acc += L;
  }
  return NaN;
};
const base = at(100);
for (const [label, x] of [['depot platform west end', 40], ['Washout Trestle east end', -555], ['road crossing', -605.6], ['Washout Trestle west end', -665], ['Cut east mouth', -1225], ['Cut west mouth', -1475], ['Sundown Trestle east end', -1572], ['P* (loco at the lip moment)', -1600], ['gorge centre', -1650], ['Sundown Trestle west end', -1742], ['finish water stop', -3240]] as [string, number][]) console.log(`${label.padEnd(30)} x ${String(x).padStart(6)}  ${(at(x) - base).toFixed(0).padStart(5)} m`);
