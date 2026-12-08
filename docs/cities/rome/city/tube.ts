// Rome CITY.md: the tube's centre line in plan (circuit points between the portals), and the strip east of it.
import { anello } from '../scripts/romeRoutes';
import { naturalHeight } from '../scripts/romeRegion';
const all = anello().points as { x: number; z: number }[];
const pts = all.filter((p) => p.x > -140 && p.x < -80 && p.z > 100 && p.z < 270);
console.log(pts.map((p) => `(${p.x.toFixed(1)}, ${p.z.toFixed(1)})`).join(' '));
for (const z of [110, 130, 150, 160, 170, 190, 210, 227, 240, 250]) {
  // x of the centre line at this z (first segment that spans z)
  let x = NaN;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1];
    if ((a.z - z) * (b.z - z) <= 0 && a.z !== b.z) { x = a.x + (b.x - a.x) * (z - a.z) / (b.z - a.z); break; }
  }
  const east = x + 10.7;
  console.log(`z ${z}: tube axis x ${x.toFixed(1)}, east outer wall x ${east.toFixed(1)}, strip to x -68: ${(-68 - east).toFixed(1)} m; ground at strip middle ${naturalHeight((east - 68) / 2, z).toFixed(1)}`);
}
