// Critic: where the railway crosses the sprint road near s 870 (the Washout Trestle), in line metres from x +100,
// to check that the tuned target (745 at p 870) puts the coaches, not the locomotive, over the road.
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { RAILWAY } from './wwTerrain';
import { sundown } from './routes-real';
const rail = RAILWAY.flatMap((p) => p.x === -1572 ? [{ ...p, kind: 'grade' }, { x: -1596, z: -510, y: 150.5, kind: 'trestle' }] : p.x === -1742 ? [{ x: -1708, z: -510, y: 150.5, kind: 'grade' }, p] : [p]);
const cum: number[] = [0];
for (let i = 1; i < rail.length; i++) cum.push(cum[i - 1] + Math.hypot(rail[i].x - rail[i - 1].x, rail[i].z - rail[i - 1].z));
const at0 = (() => { for (let i = 1; i < rail.length; i++) if (rail[i].x <= 100) { const f = (rail[i - 1].x - 100) / (rail[i - 1].x - rail[i].x); return cum[i - 1] + f * (cum[i] - cum[i - 1]); } return 0; })();
const t = new Track(sundown());
let best = { d: Infinity, m: 0, s: 0 };
for (let m = 400; m < 1100; m += 0.5) {
  const L = m + at0; let x = 0, z = 0;
  for (let i = 1; i < rail.length; i++) if (cum[i] >= L) { const f = (L - cum[i - 1]) / (cum[i] - cum[i - 1]); x = rail[i - 1].x + f * (rail[i].x - rail[i - 1].x); z = rail[i - 1].z + f * (rail[i].z - rail[i - 1].z); break; }
  const gi = t.nearestGlobal(x, z); const d = Math.hypot(t.x[gi] - x, t.z[gi] - z);
  if (d < best.d) best = { d, m, s: t.sAt(gi) };
}
console.log(`railway over the road at line metre ${best.m} (road s ${best.s.toFixed(0)}, ${best.d.toFixed(1)} m off the centre line)`);
console.log(`the train (66 m from loco to caboose) covers the road at s 870 while the loco is at line metres ${best.m}..${best.m + 66}`);
console.log(`tuned target at p 870: 745 -> loco ${(745 - best.m).toFixed(0)} m past the road, so the road is under the ${745 - best.m < 0 ? 'nothing yet' : 745 - best.m <= 13 ? 'loco or tender' : 745 - best.m <= 66 ? 'coaches' : 'nothing (passed)'}`);
console.log(`LAYOUT's target at p 870: 720 -> loco ${(720 - best.m).toFixed(0)} m past the road`);
