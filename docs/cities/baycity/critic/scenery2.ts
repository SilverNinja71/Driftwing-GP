// The engine's own scenery placer (sceneryLayout.placeScenery, read only) on both bay routes with CITY.md 9.2's
// kit (pick, radius, scale, drop; NO_SCATTER and roadNear as written), registered as a stand-in 'baycity' city.
// tests/scenery.test.ts asks placeScenery(track, 1).length > (kit.scenery.minItems ?? 1000) for every route.
// scenery2.ts: the same with the critic's Lantern (width 12.5, Hydrangea Bends' cores at 0.4) and the stairs'
// NO_SCATTER strips moved beyond the hairpins' corridor + 4 m (x 226-231 and 369-374, z -192 to -88).
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx scenery2.ts
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { placeScenery, checkClearance } from '/home/user/driftwing-gp/src/world/sceneryLayout.ts';
import { CITY_BY_ID } from '/home/user/driftwing-gp/src/cities/index.ts';
import { engineFields, fogline, lantern } from './bay.ts';
import { lanternCircuit, setCoreShare } from './bayRoutesFlat.ts';

engineFields(true);
setCoreShare(0.4);
const tracks = [new Track(fogline()), new Track(lantern({ points: lanternCircuit().points, width: 12.5, gradeBrake: false }))];

// roadNear: the nearer route's centreline, on a 10 m grid (section 9.2)
const X0 = -2600, Z0 = -2400, NX = 400, NZ = 340, C = 10;
let grid: Uint8Array | null = null;
function roadNear(x: number, z: number) {
  if (!grid) {
    grid = new Uint8Array(NX * NZ).fill(255);
    for (const t of tracks) for (let i = 0; i < t.n; i++) {
      const cx = Math.round((t.x[i] - X0) / C), cz = Math.round((t.z[i] - Z0) / C);
      for (let a = -26; a <= 26; a++) for (let b = -26; b <= 26; b++) {
        const gx = cx + a, gz = cz + b;
        if (gx < 0 || gz < 0 || gx >= NX || gz >= NZ) continue;
        const d = Math.min(255, Math.hypot(X0 + gx * C - t.x[i], Z0 + gz * C - t.z[i]));
        if (d < grid[gz * NX + gx]) grid[gz * NX + gx] = d;
      }
    }
  }
  const gx = Math.round((x - X0) / C), gz = Math.round((z - Z0) / C);
  if (gx < 0 || gz < 0 || gx >= NX || gz >= NZ) return 255;
  return grid[gz * NX + gx];
}
const rects: [number, number, number, number][] = [[-1670, -1610, -795, -705], [-1662, -1618, -1717, -1683], [-1662, -1618, -677, -643], [-1125, -1075, -1975, -1943], [226, 231, -192, -88], [369, 374, -192, -88]];
const ells: [number, number, number, number][] = [[-195.6, -80, 51.75, 40.25], [-605, -470, 30, 30], [300, -20, 25, 25], [650, -330, 15, 15], [300, -632, 20, 20]];
const noScatter = (x: number, z: number) => rects.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d) || ells.some(([cx, cz, rx, rz]) => ((x - cx) / rx) ** 2 + ((z - cz) / rz) ** 2 < 1);

const folds = (x: number, z: number) => Math.sin(x * 0.011 + Math.sin(z * 0.007) * 2.1) * Math.cos(z * 0.013 - x * 0.004);
const inBeds = (x: number, z: number) => x > 236 && x < 364 && z > -192 && z < -72;
type Rule = [string, number, number, ((x: number, z: number, road: number) => boolean)?];
const FILL: Record<string, Rule[]> = {
  headland: [['scrub', 300, Infinity, (x, z, road) => road < 60], ['cypress', 1400, 3500, (x, z) => folds(x, z) > 0.25]],
  bluff: [['eucalyptus', 450, 900]],
  beach: [['scrub', 500, Infinity]],
  park: [['bloom', 90, Infinity, (x, z) => inBeds(x, z)], ['cypress', 700, 2000, (x, z) => !inBeds(x, z)]],
};
function pick(biome: string, x: number, z: number, h: number, _s: number, r: number): string | null {
  if (h < 1 || noScatter(x, z)) return null;
  const road = roadNear(x, z), area = road < 150 ? 42.25 : 196;
  let lo = 0;
  for (const [kind, near, far, when] of FILL[biome] ?? []) {
    if (when && !when(x, z, road)) continue;
    const p = area / (road < 150 ? near : far);
    if (r >= lo && r < lo + p) return kind;
    lo += p;
  }
  return null;
}
const scenery = {
  kinds: ['cypress', 'eucalyptus', 'scrub', 'bloom'],
  radius: { cypress: 3.3, eucalyptus: 3.0, scrub: 1.5, bloom: 1.2 } as Record<string, number>,
  shadowless: ['scrub', 'bloom'], bands: {},
  pick,
  scale: (k: string, v: number, far: boolean) => (k === 'cypress' ? 0.8 + 0.5 * v : k === 'eucalyptus' ? 0.9 + 0.35 * v : k === 'scrub' ? (0.7 + 0.8 * v) * (far ? 1.3 : 1) : 0.8 + 0.4 * v),
  drop: (k: string, s: number, slope: number) => (k === 'cypress' || k === 'eucalyptus' ? 0.1 + 0.46 * slope * s : 0.05 + 0.6 * slope * s),
};
(CITY_BY_ID as any).baycity = { id: 'baycity', kit: { scenery } };

for (const t of tracks) {
  for (const d of [1, 0.75, 0.5]) {
    const items = placeScenery(t, d);
    const by: Record<string, number> = {};
    for (const it of items) by[it.kind] = (by[it.kind] ?? 0) + 1;
    const near = items.filter((it) => !it.far).length;
    console.log(`${t.def.id} density ${d}: ${items.length} items (near band ${near}) ${JSON.stringify(by)}`);
    if (d === 1) {
      const r = checkClearance(t, items);
      console.log(`  clearance: ${r.violations.length} violations, worst ${r.worst.toFixed(2)} m; the shared test asks > ${1000} unless the kit sets minItems`);
    }
  }
}
engineFields(false);
