// Rome CITY.md: the Aracoeli podium spot against the river, the quays and both routes.
import { naturalHeight, waterDist, inRiver } from '../scripts/romeRegion';
import { anello, trionfi } from '../scripts/romeRoutes';
const routes = { anello: anello().points, trionfi: trionfi().points } as Record<string, { x: number; z: number }[]>;
const dseg = (px: number, pz: number, a: { x: number; z: number }, b: { x: number; z: number }) => {
  const dx = b.x - a.x, dz = b.z - a.z, l = dx * dx + dz * dz;
  const t = l ? Math.max(0, Math.min(1, ((px - a.x) * dx + (pz - a.z) * dz) / l)) : 0;
  return Math.hypot(px - a.x - dx * t, pz - a.z - dz * t);
};
const near = (pts: { x: number; z: number }[], x: number, z: number) => { let m = 1e9; for (let i = 0; i + 1 < pts.length; i++) m = Math.min(m, dseg(x, z, pts[i], pts[i + 1])); return m; };
// podium 28 (x) x 64 (z) centred (-140, 190); stair 12 wide x 34 long off the west face, centred z 190
const probe = (name: string, x0: number, x1: number, z0: number, z1: number) => {
  let hmin = 1e9, hmax = -1e9, wmin = 1e9, wet = false; const dr: Record<string, number> = {};
  for (let x = x0; x <= x1; x += 2) for (let z = z0; z <= z1; z += 2) {
    const h = naturalHeight(x, z); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h);
    wmin = Math.min(wmin, waterDist(x, z)); if (inRiver(x, z)) wet = true;
    for (const k in routes) dr[k] = Math.min(dr[k] ?? 1e9, near(routes[k], x, z));
  }
  console.log(`${name}: ground ${hmin.toFixed(1)}-${hmax.toFixed(1)}, waterDist min ${wmin.toFixed(1)}, inRiver ${wet}, to centre lines ${Object.entries(dr).map(([k, v]) => k + ' ' + v.toFixed(1)).join(', ')}`);
};
probe('podium 36x26 at (-136,186)', -154, -118, 173, 199);
probe('stair 12x34 west of it', -188, -154, 180, 192);
probe('facade card west rim', -160, -150, 175, 205);
