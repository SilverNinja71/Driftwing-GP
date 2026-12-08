// Rule (f): from each grid and finish (and a few other spots), does the upper half of the backdrop
// ridge clear the terrain? Ray along the bearing to the ridge's centre; terrain out to the far plane
// (4.2 km: nothing beyond is drawn) and, for reference, all the way.
import { Track } from './romeTrack';
import { ROME_ROUTES } from './romeRoutes';
import { naturalHeight } from './romeRegion';
const B = { x: 12000, z: 12500, height: 900 };
const spots: [string, string, number][] = [
  ['circuit grid and finish (s 0)', 'rome-anello', 0],
  ['circuit: Via Labicana landing (s 690)', 'rome-anello', 690],
  ['circuit: carousel east end (s 830)', 'rome-anello', 830],
  ['circuit: San Gregorio (s 1300)', 'rome-anello', 1300],
  ['sprint grid (s 36)', 'rome-trionfi', 36],
  ['sprint finish (s 3030)', 'rome-trionfi', 3030],
];
for (const [label, id, s] of spots) {
  const t = new Track(ROME_ROUTES[id]());
  const i = Math.round(s / t.ds);
  const x0 = t.x[i], z0 = t.z[i], y0 = t.y[i] + 1.2;
  const dx = B.x - x0, dz = B.z - z0, D = Math.hypot(dx, dz);
  const ux = dx / D, uz = dz / D;
  let maxNear = -90, atNear = 0, maxAll = -90, atAll = 0;
  for (let d = 30; d < D; d += 10) {
    const h = naturalHeight(x0 + ux * d, z0 + uz * d);
    const a = Math.atan2(h - y0, d) * 180 / Math.PI;
    if (d <= 4200 && a > maxNear) { maxNear = a; atNear = d; }
    if (a > maxAll) { maxAll = a; atAll = d; }
  }
  const half = Math.atan2(B.height / 2 - y0, D) * 180 / Math.PI, top = Math.atan2(B.height - y0, D) * 180 / Math.PI;
  const cmp = Math.atan2(dx, -dz) * 180 / Math.PI;
  console.log(`${label}: bearing ${((cmp + 360) % 360).toFixed(1)} deg, ${(D / 1000).toFixed(1)} km; ridge top ${top.toFixed(2)} deg, upper half from ${half.toFixed(2)} deg; terrain to 4.2 km peaks at ${maxNear.toFixed(2)} deg (${atNear} m), all the way ${maxAll.toFixed(2)} deg (${atAll} m) -> ${maxNear < half ? 'CLEAR' : 'HIDDEN'}`);
}
