// Where the Sky Gate arch enters the view inside the exit passage: road heading vs bearing to the arch centre.
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { EVEREST_ROUTES } from '../city/everestRoutes';
import { naturalHeight } from '../city/everestTerrain';
const land: any = { height: naturalHeight, biome: () => 'snow', trees: () => 0, noise: () => 0, seaLevel: null, waters: [], waterAt: () => null, fine: () => false, ground: () => {} };
const t: any = new Track({ ...EVEREST_ROUTES.windhorse(), id: 'everest-windhorse', city: 'everest', land } as any);
const ARCH = { x: 170.7, z: -2877.6 };
const brg = (dx: number, dz: number) => ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
for (const s of [3500, 3540, 3570, 3590, 3600, 3610, 3620, 3630, 3640, 3650, 3656]) {
  const i = Math.round(s / t.ds), j = Math.min(i + 3, t.x.length - 1);
  const hd = brg(t.x[j] - t.x[i], t.z[j] - t.z[i]);
  // chase camera about 7 m behind and 2.5 m over the car
  const k = Math.max(0, i - Math.round(7 / t.ds));
  const cx = t.x[k], cz = t.z[k];
  const ba = brg(ARCH.x - cx, ARCH.z - cz), d = Math.hypot(ARCH.x - cx, ARCH.z - cz);
  let off = ba - hd; if (off > 180) off -= 360; if (off < -180) off += 360;
  console.log(`s ${s}: road heading ${hd.toFixed(0)}, arch ${d.toFixed(0)} m away at ${off.toFixed(0)} deg off the heading, road y ${t.y[i].toFixed(1)}`);
}
