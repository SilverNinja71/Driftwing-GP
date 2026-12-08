// Room under the wing-gate glides for the contract's lean (FLY.gateLean 6 m either side of the line) and
// its safety net (wheels touching off-road ground before t 0.6 mean a rescue): the least clearance from
// the line's height (+ the glide's apex) to the ground (Track.ground, carved road included) at lateral
// offsets -6..+6 m, by t band. A car's wheels hang about 0.5 m below its centre.
//   npx --prefix /home/user/driftwing-gp tsx glideroom.ts
import { Track as TrackBay, TrackKnobs, glideShape } from '../scripts/trackBay.ts';
import { lanternCircuit, foglineSprint } from '../scripts/bayRoutes.ts';

TrackKnobs.on = true;
const tracks: [string, any][] = [['fogline', new TrackBay(foglineSprint())], ['lantern', new TrackBay(lanternCircuit())]];
TrackKnobs.on = false;
const names: Record<string, string[]> = { fogline: ['Headland Gully', 'the Hollow'], lantern: ['the Reservoir'] };
for (const [id, t] of tracks) t.gates.forEach((g: any, k: number) => {
  const [x0, y0, z0] = g.start, [x1, y1, z1] = g.target;
  const L = Math.hypot(x1 - x0, z1 - z0), fx = (x1 - x0) / L, fz = (z1 - z0) / L;
  const bands = [[0.02, 0.15], [0.15, 0.35], [0.35, 0.6], [0.6, 0.8], [0.8, 0.98]];
  const out: string[] = [];
  for (const [a, b] of bands) {
    let worst = Infinity, wt = 0, wl = 0, surf = '';
    let hint = g.launch;
    for (let tt = a; tt <= b; tt += 0.005) for (let lat = -6; lat <= 6; lat += 0.5) { const lim = tt <= 0.8 ? 6 : 6 + (Math.max(1.5, t.halfW[g.land] - 2.6) - 6) * (tt - 0.8) / 0.2; if (Math.abs(lat) > lim) continue;
      const x = x0 + (x1 - x0) * tt - fz * lat, z = z0 + (z1 - z0) * tt + fx * lat;
      const y = y0 + (y1 - y0) * tt + g.apex * glideShape(tt);
      const gh = t.ground(x, z, tt < 0.5 ? g.launch : g.land);

      const c = y - gh.y;
      if (c < worst) { worst = c; wt = tt; wl = lat; surf = `${gh.surface}${gh.onRoad ? ' (road)' : ''}`; }
    }
    out.push(`t ${a}-${b}: ${worst.toFixed(1)} m (t ${wt.toFixed(2)}, lat ${wl > 0 ? '+' : ''}${wl}, ${surf})`);
  }
  console.log(`${id} gate ${k} (${names[id][k]}), span ${g.span.toFixed(0)} m, apex ${g.apex.toFixed(1)} m: least line-to-ground clearance within the lean the contract allows (6 m, narrowing from t 0.8 to the landing lane):\n  ${out.join('\n  ')}`);
});
