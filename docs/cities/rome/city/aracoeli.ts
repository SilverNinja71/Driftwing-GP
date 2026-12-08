// Rome CITY.md: where the Aracoeli can stand on the Capitoline's north summit without being over the tunnel's tube.
import { naturalHeight } from '../scripts/romeRegion';
import { anello } from '../scripts/romeRoutes';
const all = anello().points as { x: number; z: number }[];
// the tunnel stretch: the points between the south portal (-124.9, 257.3) and the north portal (-95.2, 111.1)
const pts = all.filter((p) => p.x > -140 && p.x < -80 && p.z > 100 && p.z < 270);
// the tube: circuit s 2595..2752 along the route's points; distance in plan from a point to that polyline
function tubeDist(x: number, z: number) {
  let best = Infinity;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    const ax = b.x - a.x, az = b.z - a.z; const L2 = ax * ax + az * az;
    let t = ((x - a.x) * ax + (z - a.z) * az) / L2; t = Math.max(0, Math.min(1, t));
    const d = Math.hypot(x - (a.x + t * ax), z - (a.z + t * az)); if (d < best) best = d;
  }
  return best;
}
const rows: string[] = [];
for (let z = 120; z <= 250; z += 10) {
  let line = `z ${z}:`;
  for (let x = -190; x <= -40; x += 10) line += ` ${naturalHeight(x, z).toFixed(0).padStart(3)}`;
  rows.push(line);
}
console.log('natural height, x -190..-40 step 10'); console.log(rows.join('\n'));
// candidate footprints 30 x 70 (x by z), facade north
for (const cx of [-150, -145, -140, -135, -130]) for (const cz of [180, 190, 200]) {
  let minH = Infinity, maxH = -Infinity, minTube = Infinity;
  for (let dx = -15; dx <= 15; dx += 3) for (let dz = -35; dz <= 35; dz += 5) {
    const h = naturalHeight(cx + dx, cz + dz); minH = Math.min(minH, h); maxH = Math.max(maxH, h);
    minTube = Math.min(minTube, tubeDist(cx + dx, cz + dz));
  }
  console.log(`centre (${cx}, ${cz}): ground ${minH.toFixed(1)}..${maxH.toFixed(1)}; nearest footprint point to the tube's centre line ${minTube.toFixed(1)} m (tube outer wall ~10.7)`);
}
