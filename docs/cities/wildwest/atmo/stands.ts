// Where the cactus stands fall: share of the land, and the stretches of each route that pass one.
// Run: ./node_modules/.bin/tsx stands.ts
import { Track } from '../scripts/track';
import { sundownRun, goldspurLoop } from '../scripts/wwRoutes';
import { stand } from './scatter';
let n = 0, inS = 0; for (let x = -3500; x < 600; x += 20) for (let z = -1400; z < 900; z += 20) { n++; if (stand(x, z) > 0.45) inS++; }
console.log(`stands cover ${(100 * inS / n).toFixed(1)}% of x -3500..600, z -1400..900 (threshold 0.45); far band ${(0.55)}: `);
for (const [name, t] of [['Sundown Run', new Track(sundownRun())], ['Goldspur Loop', new Track(goldspurLoop())]] as [string, Track][]) {
  const runs: string[] = []; let start = -1;
  for (let s = 0; s <= t.length; s += 10) {
    const i = Math.min(t.n - 1, Math.round(s / t.ds));
    let hit = false; for (const off of [-60, -30, 30, 60]) { const x = t.x[i] + t.rx[i] * off, z = t.z[i] + t.rz[i] * off; if (stand(x, z) > 0.45) hit = true; }
    if (hit && start < 0) start = s; if (!hit && start >= 0) { if (s - start >= 30) runs.push(`${start}-${s}`); start = -1; }
  }
  if (start >= 0) runs.push(`${start}-end`);
  console.log(`${name}: stands within 60 m at s ${runs.join(', ')}`);
}
