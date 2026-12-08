// Clearance of proposed landmark points from both routes' corridors, and sample ground heights.
import { Track } from '../scripts/track';
import { sundownRun, goldspurLoop } from '../scripts/wwRoutes';
import { naturalHeight } from '../scripts/wwTerrain';
const sprint = new Track(sundownRun());
const circuit = new Track(goldspurLoop());
export function clearance(x: number, z: number, r = 0) {
  const out: { id: string; d: number; s: number; y: number }[] = [];
  for (const t of [sprint, circuit]) {
    let best = Infinity, bi = 0;
    for (let i = 0; i < t.n; i++) {
      const d = Math.hypot(x - t.x[i], z - t.z[i]) - t.halfW[i] - t.shoulder - r;
      if (d < best) { best = d; bi = i; }
    }
    out.push({ id: t.def.id, d: best, s: bi * t.ds, y: t.y[bi] });
  }
  return out;
}
export { sprint, circuit, naturalHeight };
if (process.argv[2]) {
  const pts = JSON.parse(process.argv[2]) as [string, number, number, number?][];
  for (const [name, x, z, r] of pts) {
    const c = clearance(x, z, r ?? 0);
    console.log(name.padEnd(28), `(${x}, ${z}) ground ${naturalHeight(x, z).toFixed(1)}`, c.map((q) => `${q.id} ${q.d.toFixed(1)} m @s ${q.s.toFixed(0)} road ${q.y.toFixed(1)}`).join('; '));
  }
}
