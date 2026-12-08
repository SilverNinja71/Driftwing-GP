// T1 check: the shape of the engine's carve (the "trench") through the spur, s 3254-3660, with
// CITY.md's profile: per s, the half-width each side at heights above the road, and the natural cover.
import { Track } from './track';
import { EVEREST_ROUTES } from './everestRoutes';
import { naturalHeight } from './everestTerrain';
const tr: any = new Track(EVEREST_ROUTES.windhorse());
const H = [10, 20, 27, 37, 47];
console.log('s | roadY | cover(nat-road at centre) | left half-width at h=' + H.join('/') + ' | right ...');
for (let s = 3254; s <= 3660; s += 22) {
  const i = Math.round(s / tr.ds);
  const x = tr.x[i], z = tr.z[i], y = tr.y[i];
  const rx = tr.rx ? tr.rx[i] : -tr.tz[i], rz = tr.rz ? tr.rz[i] : tr.tx[i];
  const cover = naturalHeight(x, z) - y;
  const side = (sg: number) => H.map((h) => {
    for (let d = 0; d <= 120; d += 0.5) {
      const px = x + sg * rx * d, pz = z + sg * rz * d;
      if (tr.terrainHeight(px, pz, i) - y >= h) return d.toFixed(0);
    }
    return '>120';
  }).join('/');
  const natMin = (sg: number) => { let m = 1e9; for (let d = 0; d <= 50; d += 2) { const px = x + sg * rx * d, pz = z + sg * rz * d; m = Math.min(m, naturalHeight(px, pz) - y); } return m.toFixed(0); };
  console.log(`${s} | ${y.toFixed(1)} | ${cover.toFixed(0)} (min within 50 m: L ${natMin(-1)} R ${natMin(1)}) | L ${side(-1)} | R ${side(1)}`);
}
