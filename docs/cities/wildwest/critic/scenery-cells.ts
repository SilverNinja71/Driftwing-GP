// Critic: how many scenery cells each Wild West route offers (the engine's two bands, density 1),
// to size SceneryKit.minItems and P1's stub kit against tests/scenery.test.ts (count > minItems ?? 1000).
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { sundown, goldspur } from './routes-real';

const BANDS = [{ cell: 6.5, from: 0, to: 150 }, { cell: 14, from: 150, to: 720 }];
const inTown = (x: number, z: number) => ((x + 15) / 300) ** 2 + ((z - 30) / 340) ** 2 < 1;

function count(t: Track) {
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < t.n; i++) { minx = Math.min(minx, t.x[i]); maxx = Math.max(maxx, t.x[i]); minz = Math.min(minz, t.z[i]); maxz = Math.max(maxz, t.z[i]); }
  const out: number[][] = [];
  for (const b of BANDS) {
    let all = 0, town = 0;
    const pad = b.to + 10;
    for (let gx = Math.floor((minx - pad) / b.cell); gx <= Math.ceil((maxx + pad) / b.cell); gx++)
      for (let gz = Math.floor((minz - pad) / b.cell); gz <= Math.ceil((maxz + pad) / b.cell); gz++) {
        const x = (gx + 0.5) * b.cell, z = (gz + 0.5) * b.cell;
        const i = t.nearestGlobal(x, z);
        const rd = Math.hypot(t.x[i] - x, t.z[i] - z);
        if (rd < b.from || rd >= b.to) continue;
        all++; if (inTown(x, z)) town++;
      }
    out.push([all, town]);
  }
  return out;
}
for (const [name, def] of [['wildwest-sundown', sundown()], ['wildwest-goldspur', goldspur()], ['japan-gates', ROUTES['japan-gates']()], ['japan-lake', ROUTES['japan-lake']()]] as const) {
  const t = new Track(def as never);
  const [[nAll, nTown], [fAll, fTown]] = count(t);
  const desert = nAll - nTown + fAll - fTown;
  console.log(`${name}: near cells ${nAll} (town ${nTown}), far cells ${fAll} (town ${fTown}); non-town ${desert}; a stub at 2 % gives about ${Math.round(desert * 0.02)}, at 5 % about ${Math.round(desert * 0.05)}`);
}
