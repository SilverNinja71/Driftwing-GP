// The Sierra as a framework backdrop (kind 'ridge'): where it shows from the two routes, and how much of it
// clears the land's own (near) Sierra. Ridge semantics proposed here: (x, z) is the middle of a straight crest
// line at right angles to the bearing from (0, 0); `radius` is its half-length; crest height = height *
// (0.72 + 0.28 * peaks(along)), falling to 0.35 * height at the two ends.
import { H } from '../sim/src/world/heightHook';
import { madridHeight } from '../sim/madridTerrain';
H.fn = madridHeight;
import { Track } from '../sim/src/world/track';
import * as R from '../sim/madridRoutes';
const deg = (r: number) => (r * 180) / Math.PI;
const B = { x: Number(process.argv[2] ?? -3000), z: Number(process.argv[3] ?? -12500), height: Number(process.argv[4] ?? 2000), radius: Number(process.argv[5] ?? 14000) };
const FAR = Number(process.argv[6] ?? 3600);
const len = Math.hypot(B.x, B.z), ux = -B.z / len, uz = B.x / len; // along the crest (perpendicular to the bearing)
const peaks = (a: number) => 0.5 + 0.5 * Math.sin(a * 0.00042 + 1.3) * Math.cos(a * 0.00017 + 0.4) + 0.15 * Math.sin(a * 0.0013);
const crest: { x: number; z: number; y: number }[] = [];
for (let a = -B.radius; a <= B.radius; a += 250) {
  const end = 1 - Math.pow(Math.abs(a) / B.radius, 4);
  crest.push({ x: B.x + ux * a, z: B.z + uz * a, y: B.height * (0.35 + 0.65 * end) * (0.72 + 0.28 * Math.min(1, Math.max(0, peaks(a)))) });
}
// bearings it spans from the city centre
const brg = (dx: number, dz: number) => (deg(Math.atan2(dx, -dz)) + 360) % 360;
console.log('spans bearings', brg(crest[0].x, crest[0].z).toFixed(0), '->', brg(crest[crest.length - 1].x, crest[crest.length - 1].z).toFixed(0),
  'distance', (Math.hypot(crest[0].x, crest[0].z) / 1000).toFixed(1), (len / 1000).toFixed(1), (Math.hypot(crest[crest.length - 1].x, crest[crest.length - 1].z) / 1000).toFixed(1), 'km');
for (const def of [R.paseoDorado(), R.anilloCaldera()]) {
  const t = new Track(def);
  const runs: number[] = [];
  let n = 0, ahead = 0, upperHalf = 0, sumCrest = 0, sumOcc = 0, best = { s: 0, c: 0, o: 0 };
  for (let s = 0; s < t.length - 5; s += 50) {
    const i = Math.round(s / t.ds), j = Math.min(t.x.length - 1, i + 2);
    const hx = t.x[j] - t.x[i], hz = t.z[j] - t.z[i], hl = Math.hypot(hx, hz);
    const cx = t.x[i] - (hx / hl) * 7, cz = t.z[i] - (hz / hl) * 7, cy = t.y[i] + 2.6; // chase camera
    n++;
    let seen = false, maxC = -90, occAt = 0;
    for (const p of crest) {
      const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
      const cosA = (dx * hx + dz * hz) / (d * hl);
      if (cosA < Math.cos((40 * Math.PI) / 180)) continue;
      seen = true;
      const c = deg(Math.atan2(p.y - cy, d));
      if (c > maxC) {
        maxC = c;
        let occ = -90;
        for (let r = 40; r < Math.min(FAR, d); r += 40) occ = Math.max(occ, deg(Math.atan2(madridHeight(cx + (dx / d) * r, cz + (dz / d) * r) - cy, r)));
        occAt = occ;
      }
    }
    if (!seen) continue;
    runs.push(s);
    ahead++; sumCrest += maxC; sumOcc += occAt;
    if (occAt <= maxC / 2) upperHalf++;
    if (maxC - occAt > best.c - best.o) best = { s, c: maxC, o: occAt };
  }
  const r: string[] = []; let a0 = -1, prev = -1;
  for (const v of runs) { if (v !== prev + 50) { if (a0 >= 0) r.push(`${a0}-${prev}`); a0 = v; } prev = v; }
  if (a0 >= 0) r.push(`${a0}-${prev}`);
  console.log(def.id, 'ahead at s', r.join(', '));
  console.log(def.id, `ahead (+-40 deg) ${((100 * ahead) / n).toFixed(0)}% of the route; mean highest crest ${(sumCrest / ahead).toFixed(1)} deg over terrain ${(sumOcc / ahead).toFixed(1)} deg; upper half clear ${((100 * upperHalf) / Math.max(1, ahead)).toFixed(0)}% of those; best at s ${best.s}: crest ${best.c.toFixed(1)} over ${best.o.toFixed(1)}`);
}
