// Terrain cost (near ring) with CITY.md §3.2's fine rule vs none, replicating terrainMesh.ts's spec logic.
import { Track } from './src/world/track';
import { L, S } from './defs';
import { naturalHeight, isWater } from './src/cities/venice/veniceRegion';
const fineQuay = (x0: number, z0: number, x1: number, z1: number) => { let land = false, water = false;
  for (let x = x0 - 40; x <= x1 + 40; x += 8) for (let z = z0 - 40; z <= z1 + 40; z += 8) { if (isWater(x, z)) water = true; else land = true; if (land && water) return true; }
  return false; };
for (const [name, d] of [['laguna', L], ['ponte', S]] as const) for (const detail of [0.75, 1]) for (const useFine of [true, false]) {
  const track = new Track(d);
  let minx = Infinity, maxx = -Infinity, minz = Infinity, maxz = -Infinity;
  for (let i = 0; i < track.n; i++) { minx = Math.min(minx, track.x[i]); maxx = Math.max(maxx, track.x[i]); minz = Math.min(minz, track.z[i]); maxz = Math.max(maxz, track.z[i]); }
  const sub: number[] = []; for (let i = 0; i < track.n; i += 8) sub.push(i);
  const dist = (x: number, z: number) => { let b = Infinity; for (const i of sub) b = Math.min(b, (track.x[i] - x) ** 2 + (track.z[i] - z) ** 2); return Math.sqrt(b); };
  const submerged = (x0: number, z0: number, s: number) => { for (let a = 0; a <= 4; a++) for (let b = 0; b <= 4; b++) if (naturalHeight(x0 + (s * a) / 4, z0 + (s * b) / 4) > -1.5) return false; return true; };
  const NEAR = 128, nearR = 820; let chunks = 0, tris = 0, fineN = 0, tris200 = 0;
  for (let gx = Math.floor((minx - nearR) / NEAR); gx <= Math.floor((maxx + nearR) / NEAR); gx++) for (let gz = Math.floor((minz - nearR) / NEAR); gz <= Math.floor((maxz + nearR) / NEAR); gz++) {
    const d0 = dist((gx + 0.5) * NEAR, (gz + 0.5) * NEAR) - NEAR * 0.71; if (d0 > nearR) continue;
    const gorge = useFine && fineQuay(gx * NEAR, gz * NEAR, (gx + 1) * NEAR, (gz + 1) * NEAR); const carve = d0 < 70;
    const segs = Math.max(8, gorge ? Math.round(44 * detail) : !carve && submerged(gx * NEAR, gz * NEAR, NEAR) ? 8 : d0 < 170 ? Math.round(32 * detail) : d0 < 480 ? 16 : 8);
    chunks++; if (gorge) fineN++; tris += 2 * segs * segs; if (d0 < 200) tris200 += 2 * segs * segs;
  }
  console.log(`${name} detail ${detail} fine=${useFine}: ${chunks} near chunks (${fineN} fine), ${(tris / 1000).toFixed(0)}k tris in the near ring, ${(tris200 / 1000).toFixed(0)}k within ~200 m of the road`);
}
