// Triangle counts and bounds of the game's existing scenery kinds (read-only import).
import { kindGeometry } from '/home/user/driftwing-gp/src/world/scenery';
import { KIND_RADIUS } from '/home/user/driftwing-gp/src/world/sceneryLayout';
for (const k of ['pine', 'cypress', 'olive', 'conifer', 'bush', 'rock'] as const) {
  const out: string[] = [];
  for (const lod of [0, 1]) {
    const g = kindGeometry(k, lod);
    const n = g.index ? g.index.count / 3 : g.getAttribute('position').count / 3;
    g.computeBoundingBox();
    const b = g.boundingBox!;
    out.push(`lod${lod} ${n} tris, h ${b.max.y.toFixed(1)} m, w ${(b.max.x - b.min.x).toFixed(1)} x ${(b.max.z - b.min.z).toFixed(1)}`);
  }
  console.log(k.padEnd(8), `r ${KIND_RADIUS[k]}`, out.join(' | '));
}
