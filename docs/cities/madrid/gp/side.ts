import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';
const t = new Track(R.paseoDorado());
const g = t.gates[0];
console.log('gate side', g.side, 'kickFrom', g.kickFrom * t.ds, 'launch', g.launch * t.ds, 'kickLat?', (g as any).lat, Object.keys(g));
for (const s of [600, 640, 660, 680, 690, 700, 708, 716, 728, 740, 752]) {
  const i = Math.round(s / t.ds);
  console.log(`s ${s}: x ${t.x[i].toFixed(1)} z ${t.z[i].toFixed(1)} right (${t.rx[i].toFixed(2)}, ${t.rz[i].toFixed(2)}) curv ${t.curv[i].toFixed(4)} lineOff ${t.lineOff[i].toFixed(1)} halfW ${t.halfW[i].toFixed(1)} profile ${(t.speed[i] * 3.6).toFixed(0)} kickRaise ${t.kickRaise?.[0]}`);
}
// Where the pilot brakes: first s before 728 where the profile falls below 95% of its max on the Gran Paseo north
let vmax = 0; for (let s = 540; s < 728; s += 2) vmax = Math.max(vmax, t.speed[s / 2]);
for (let s = 540; s < 728; s += 2) if (t.speed[s / 2] < vmax * 0.97) { console.log(`profile peak ${(vmax * 3.6).toFixed(0)} km/h; braking from s ${s}`); break; }
