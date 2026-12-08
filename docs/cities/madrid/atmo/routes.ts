import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';
for (const def of [R.paseoDorado(), R.anilloCaldera()]) {
  const t = new Track(def);
  const out: string[] = [];
  for (let s = 0; s < t.length; s += 100) { const i = Math.round(s / t.ds); out.push(`${s}:(${t.x[i].toFixed(0)},${t.z[i].toFixed(0)},y${t.y[i].toFixed(0)})`); }
  console.log(def.id, t.length.toFixed(0), out.join(' '));
}
