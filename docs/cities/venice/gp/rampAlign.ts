// Scratch: the ramp flights' landing alignment (chord bearing vs the road heading at the landing sample).
import { Track } from './src/world/track';
import { laguna, ponteLungo } from './src/world/vroutes';
const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
for (const def of [laguna(), ponteLungo()] as any[]) {
  const t: any = new Track(def);
  for (const r of def.ramps) for (const D of [60, 70, 80]) {
    if (D !== (r.flight ?? 70)) continue;
    const iL = Math.round(r.at / t.ds), iT = t.idx(iL + Math.round(D / t.ds));
    for (const lat of [-4, 0, 4]) {
      const ax = t.x[iL] + t.rx[iL] * lat, az = t.z[iL] + t.rz[iL] * lat, bx = t.x[iT] + t.rx[iT] * lat, bz = t.z[iT] + t.rz[iT] * lat;
      const chord = Math.atan2(bx - ax, bz - az), road = Math.atan2(t.tx[iT], t.tz[iT]), lip = Math.atan2(t.tx[iL], t.tz[iL]);
      console.log(`${def.id} ramp ${r.at} lat ${lat}: lip-to-chord ${(wrap(chord - lip) * 57.3).toFixed(1)} deg, landing align ${(Math.abs(wrap(road - chord)) * 57.3).toFixed(1)} deg`);
    }
  }
}
