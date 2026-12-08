import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';
for (const [nm, t] of [['paseo', new Track(R.paseoDorado())], ['anillo', new Track(R.anilloCaldera())]] as const) {
  const g = t.gates[0];
  console.log(nm, 'side', g.side, 'latIn', g.latIn.toFixed(2), 'latOut', g.latOut.toFixed(2), 'halfW at lip', t.halfW[g.launch].toFixed(1), 'kick band lat', (g.side * g.latIn).toFixed(1), '..', (g.side * g.latOut).toFixed(1), 'rival limit lat', (g.side * (g.latIn - 1.8)).toFixed(1));
}
