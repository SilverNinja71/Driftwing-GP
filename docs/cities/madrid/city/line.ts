// CITY.md check: both routes' La Caldera glide lines against the design line, the re-centred portals and the slot.
import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track, glideShape } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';

const f = (v: number) => v.toFixed(2);
// the design line from the sprint (CITY.md 6.1)
const S = { x: -1.7, y: 54.5, z: -1010.0 }, T = { x: 5.2, y: 51.7, z: -787.6 };
const designX = (z: number) => S.x + (T.x - S.x) * (z - S.z) / (T.z - S.z);
for (const [label, mk] of [['paseo', R.paseoDorado], ['anillo', R.anilloCaldera]] as const) {
  const def = mk();
  for (const g of def.wingGates ?? []) (g as any).minApex = 12;
  const t = new Track(def);
  for (const g of t.gates as any[]) {
    const keys = Object.keys(g).join(',');
    console.log(label, 'gate keys', keys);
    const s = g.start ?? g.from ?? g.lip, e = g.target ?? g.to ?? g.land;
    console.log(label, 'start', JSON.stringify(s), 'target', JSON.stringify(e), 'apex', g.apex);
    if (!s || !e) continue;
    const sx = s.x ?? s[0], sz = s.z ?? s[2] ?? s[1], ex = e.x ?? e[0], ez = e.z ?? e[2] ?? e[1];
    for (const z of [-990, -976, -972.4, -950, -900, -850, -827.6, -824, -810]) {
      const u = (z - sz) / (ez - sz);
      const x = sx + (ex - sx) * u;
      console.log(`  z ${z}: line x ${f(x)} design ${f(designX(z))} diff ${f(x - designX(z))} u ${f(u)} shape ${f(glideShape(u))}`);
    }
  }
}
