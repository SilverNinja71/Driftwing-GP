// Calibration: the game's own scenery on its routes, counted the way scatter.ts counts Everest's
// (InstancedMesh per kind per cell in the race camera's view, triangles by LOD), on Medium.
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { placeScenery } from '/home/user/driftwing-gp/src/world/sceneryLayout';
import { kindGeometry } from '/home/user/driftwing-gp/src/world/scenery';
const tris: Record<string, number[]> = {};
for (const k of ['pine', 'cypress', 'olive', 'conifer', 'bush', 'rock']) tris[k] = [0, 1].map((l) => { const g = kindGeometry(k as any, l); return (g.index ? g.index.count : g.attributes.position.count) / 3; });
for (const id of ['corniche', 'greywater', 'halvard']) {
  const T = new Track(ROUTES[id]());
  const items = placeScenery(T, 0.75);
  const dist = 650;
  const rows: string[] = [];
  for (const frac of [0, 0.25, 0.5, 0.75]) {
    const i = Math.round(frac * T.raceEnd), vx = T.x[i], vz = T.z[i], fx = T.tx[i], fz = T.tz[i];
    const cells = new Set<string>(); let t = 0;
    for (const it of items) {
      const size = it.far ? 400 : 160, cx = Math.floor(it.x / size), cz = Math.floor(it.z / size);
      const ccx = (cx + 0.5) * size - vx, ccz = (cz + 0.5) * size - vz, cd = Math.hypot(ccx, ccz);
      const ang = (Math.acos(Math.max(-1, Math.min(1, (ccx * fx + ccz * fz) / Math.max(cd, 1)))) * 180) / Math.PI;
      const inView = (cd < size * 0.71 || ang < 46 + (Math.asin(Math.min(1, (size * 0.71) / Math.max(cd, 1))) * 180) / Math.PI) && cd - size * 0.71 < dist;
      const d = Math.hypot(it.x - vx, it.z - vz);
      if (!inView || d > dist + 60) continue;
      cells.add(`${it.far ? 'f' : 'n'}${cx},${cz},${it.kind}`);
      t += tris[it.kind][it.far || d > 0.6 * dist ? 1 : 0];
    }
    rows.push(`${Math.round(frac * 100)}%: ${cells.size} draws ${(t / 1000).toFixed(0)}k tris`);
  }
  console.log(`${id}: ${items.length} items; ${rows.join('; ')}`);
}
