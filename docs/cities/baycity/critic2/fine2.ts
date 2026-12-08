// Critic: what LAYOUT's `fine` mask (CITY.md 4.4) costs the terrain. Replicates buildTerrain's chunk choice
// (src/world/terrainMesh.ts, read only) and counts 2 * segs^2 triangles per chunk (skirts left out), on Medium
// (terrainDetail 0.75) and High (1), with the mask off, as written, and narrowed.
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { engineFields, fogline, lantern } from '../critic/bay.ts';
import { bayHeight, GRID_BOX, RESERVOIR, MARINA, CANAL, SLIP, RAVINES } from '../scripts/bayRegion.ts';

engineFields(true);
const F = new Track(fogline()), L = new Track(lantern());
const routes = [F, L];
const subs = routes.map((t) => { const s: number[] = []; for (let i = 0; i < t.n; i += 8) s.push(i); return s; });
const distTo = (t: Track, sub: number[], x: number, z: number) => { let b = Infinity; for (const i of sub) { const d = (t.x[i] - x) ** 2 + (t.z[i] - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
type Box = { x0: number; x1: number; z0: number; z1: number };
const feats: Box[] = [
  { x0: RESERVOIR.x - RESERVOIR.rx, x1: RESERVOIR.x + RESERVOIR.rx, z0: RESERVOIR.z - RESERVOIR.rz, z1: RESERVOIR.z + RESERVOIR.rz },
  { x0: MARINA.x0, x1: MARINA.x1, z0: MARINA.z0, z1: MARINA.z1 },
  { x0: CANAL.x - CANAL.w / 2, x1: CANAL.x + CANAL.w / 2, z0: CANAL.z0, z1: CANAL.z1 },
  { x0: SLIP.x - SLIP.w / 2, x1: SLIP.x + SLIP.w / 2, z0: SLIP.z0, z1: SLIP.z1 },
  ...RAVINES.map((r) => ({ x0: r.x - r.halfW, x1: r.x + r.halfW, z0: Math.min(r.headZ, r.mouthZ), z1: Math.max(r.headZ, r.mouthZ) })),
];
const overlaps = (a: Box, x0: number, z0: number, x1: number, z1: number) => a.x0 < x1 && a.x1 > x0 && a.z0 < z1 && a.z1 > z0;
const gridNear = (reach: number) => (x0: number, z0: number, x1: number, z1: number) => {
  if (!overlaps(GRID_BOX, x0, z0, x1, z1)) return false;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  return routes.some((t, k) => distTo(t, subs[k], cx, cz) - 90.5 < reach);
};
const masks: Record<string, (x0: number, z0: number, x1: number, z1: number) => boolean> = {
  'off': () => false,
  'as written (grid within 250 m, features)': (x0, z0, x1, z1) => gridNear(250)(x0, z0, x1, z1) || feats.some((f) => overlaps(f, x0, z0, x1, z1)),
  'narrowed (grid within 60 m, features)': (x0, z0, x1, z1) => gridNear(60)(x0, z0, x1, z1) || feats.some((f) => overlaps(f, x0, z0, x1, z1)),
  'narrowed (grid within 60 m, reservoir, slip, canal only)': (x0, z0, x1, z1) => gridNear(60)(x0, z0, x1, z1) || feats.slice(0, 4).filter((_, k) => k !== 1).some((f) => overlaps(f, x0, z0, x1, z1)),
  'features with the marina (reservoir, marina, canal, slip, both ravines)': (x0, z0, x1, z1) => feats.some((f) => overlaps(f, x0, z0, x1, z1)),
  'features only (reservoir, canal, slip, both ravines)': (x0, z0, x1, z1) => feats.filter((_, k) => k !== 1).some((f) => overlaps(f, x0, z0, x1, z1)),
  'grid within 60 m, reservoir, canal, slip, both ravines; not the marina': (x0, z0, x1, z1) => gridNear(60)(x0, z0, x1, z1) || feats.filter((_, k) => k !== 1).some((f) => overlaps(f, x0, z0, x1, z1)),
};
function terrainTris(t: Track, fine: (x0: number, z0: number, x1: number, z1: number) => boolean, detail: number) {
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < t.n; i++) { minx = Math.min(minx, t.x[i]); maxx = Math.max(maxx, t.x[i]); minz = Math.min(minz, t.z[i]); maxz = Math.max(maxz, t.z[i]); }
  const sub: number[] = []; for (let i = 0; i < t.n; i += 8) sub.push(i);
  const NEAR = 128, nearR = 820, sea = 0;
  const submerged = (x0: number, z0: number, size: number) => { for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) if (bayHeight(x0 + (size * a) / 4, z0 + (size * b) / 4) > sea - 1.5) return false; return true; };
  let tris = 0, chunks = 0, fineChunks = 0;
  const nx0 = Math.floor((minx - nearR) / NEAR), nx1 = Math.floor((maxx + nearR) / NEAR), nz0 = Math.floor((minz - nearR) / NEAR), nz1 = Math.floor((maxz + nearR) / NEAR);
  for (let gx = nx0; gx <= nx1; gx++) for (let gz = nz0; gz <= nz1; gz++) {
    const cx = (gx + 0.5) * NEAR, cz = (gz + 0.5) * NEAR;
    const d = distTo(t, sub, cx, cz) - NEAR * 0.71;
    if (d > nearR) continue;
    const gorge = fine(gx * NEAR, gz * NEAR, (gx + 1) * NEAR, (gz + 1) * NEAR);
    const carve = d < 70;
    const segs = Math.max(8, gorge ? Math.round(44 * detail) : !carve && submerged(gx * NEAR, gz * NEAR, NEAR) ? 8 : d < 170 ? Math.round(32 * detail) : d < 480 ? 16 : 8);
    tris += 2 * segs * segs; chunks++; if (gorge) fineChunks++;
  }
  return { tris, chunks, fineChunks };
}
for (const [label, m] of Object.entries(masks)) {
  const out: string[] = [];
  for (const [name, t] of [['Fogline', F], ['Lantern', L]] as const) for (const [p, det] of [['Medium', 0.75], ['High', 1]] as const) {
    const r = terrainTris(t, m, det);
    out.push(`${name} ${p} ${(r.tris / 1000).toFixed(0)} k (${r.fineChunks}/${r.chunks} near chunks fine)`);
  }
  console.log(`${label}: ${out.join('; ')}`);
}
engineFields(false);
