// clearance of every landmark's vertices: route corridor + 4 m margin, glide gap (tall parts), and the bridge
import * as LM from './landmarks.ts';
import { routeMargin, glideGap } from './city.ts';
import { paintedRow } from './houses.ts';
import { bayHeight } from '../scripts/bayRegion.ts';
const list: [string, any][] = [['clockPier', LM.clockPier(0)], ['island', LM.island(0)], ['fort', LM.brickFort(0)], ['rotunda', LM.rotunda(0)], ['lookout', LM.lookout(0)], ['hotels', LM.hotels(0)], ['mast', LM.mast(0)], ['downtown', LM.downtown(0).k], ['drawbridge', LM.drawbridge(0)], ['canal', LM.canalBridge(0)], ['turntable', LM.turntable(0)], ['lantern', LM.lantern(0)], ['reservoir', LM.reservoir(0)], ['viewpoint', LM.viewpoint(0)], ['boats', LM.boats(0).k], ['piers', LM.piers(0)], ['paintedRow', paintedRow(false)]];
for (const [name, k] of list) {
  let m = 1e9, at = '', g = 1e9, gat = '', top = -1e9;
  for (const p of k.parts) {
    const a = p.g.getAttribute('position');
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), y = a.getY(i), z = a.getZ(i);
      top = Math.max(top, y);
      const r = routeMargin(x, z);
      if (r < m) { m = r; at = `(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`; }
      const gg = glideGap(x, z);
      if (gg < g) { g = gg; gat = `(${x.toFixed(1)}, ${y.toFixed(1)}, ${z.toFixed(1)})`; }
    }
  }
  console.log(name.padEnd(11), 'route margin', m.toFixed(1).padStart(7), at.padEnd(28), 'glide gap', g.toFixed(1).padStart(7), gat.padEnd(28), 'top', top.toFixed(1));
}
