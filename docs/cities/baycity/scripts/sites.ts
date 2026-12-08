// Ramp sites, ring sites and the landmark placement table for LAYOUT.md: positions read off the
// proposed-pipeline Track, landmarks placed relative to both routes (nearest s, side, offset, gap to
// any glide line). Run from this folder: npx --prefix /home/user/driftwing-gp tsx sites.ts
import { Track as TrackBay, TrackKnobs } from './trackBay.ts';
import { lanternCircuit, foglineSprint, type BayRoute } from './bayRoutes.ts';
import { bayHeight } from './bayRegion.ts';

const f1 = (v: number) => (Math.round(v * 10) / 10).toFixed(1);
const deg = (r: number) => (r * 180) / Math.PI;
function build(def: BayRoute) { TrackKnobs.on = true; const t: any = new TrackBay(def); TrackKnobs.on = false; return t; }
const routes = [foglineSprint(), lanternCircuit()].map((d) => ({ def: d, t: build(d) }));

console.log('=== ramp and crest sites (proposed pipeline)');
const ramps: Record<string, number[]> = { fogline: [2580, 2740, 2890, 3468], lantern: [340, 2681, 2791] };
for (const { def, t } of routes) for (const s of ramps[def.id]) {
  const i = Math.round(s / t.ds);
  const yaw = deg(Math.atan2(t.tx[i], t.tz[i]));
  // vertical radius of the crest from the grade change over +-8 m
  const a = Math.round(8 / t.ds), g0 = t.grade[i - a], g1 = t.grade[i + a];
  const R = (16 / Math.max(1e-6, g0 - g1));
  console.log(`  ${def.id} s ${s}: (${f1(t.x[i])}, ${f1(t.y[i])}, ${f1(t.z[i])}) yaw ${f1(yaw)} deg (${(yaw * Math.PI / 180).toFixed(3)} rad), grade before ${(g0 * 100).toFixed(1)} % after ${(g1 * 100).toFixed(1)} %, crest R ${R > 0 ? R.toFixed(0) : '-'} m, half-width ${f1(t.halfW[i])}`);
}

// glide lines (plan) for the gap checks: lip..landing straight segments per route, plus ramp flights
const glides: Record<string, [number, number, number, number][]> = {
  fogline: [[-1192, -1935.3, -1419.2, -1940], [-1438.4, -504.7, -1211.1, -500], [-300, -605, -150, -605]],
  lantern: [[-303.2, -75.5, -77.9, -80], [-300, -605, -440, -605]],
};
const segDist = (px: number, pz: number, [ax, az, bx, bz]: number[]) => {
  const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz;
  const u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L2));
  return Math.hypot(px - (ax + u * dx), pz - (az + u * dz));
};
type LM = { name: string; x: number; z: number; h: number; r: number; note?: string };
const L: LM[] = [
  { name: 'bridge north tower (legs at x +-17)', x: -1640, z: -1530, h: 100, r: 20 },
  { name: 'bridge south tower', x: -1640, z: -830, h: 100, r: 20 },
  { name: 'north anchorage', x: -1640, z: -1700, h: 14, r: 22 },
  { name: 'south anchorage', x: -1640, z: -660, h: 14, r: 22 },
  { name: 'Brick Fort (80 x 50)', x: -1640, z: -750, h: 14, r: 40 },
  { name: 'Pelican Island lighthouse', x: 240, z: -1460, h: 24, r: 4 },
  { name: 'Pelican Island cellhouse (90 x 25)', x: 310, z: -1460, h: 14, r: 45 },
  { name: 'clock tower', x: 130, z: -655, h: 62, r: 7 },
  { name: 'pier shed (140 x 30)', x: 130, z: -705, h: 12, r: 70 },
  { name: 'cable-car turntable', x: 300, z: -632, h: 4, r: 6 },
  { name: 'Painted Row (7 houses, x -20..57)', x: 18, z: -102, h: 13, r: 39 },
  { name: 'Rotunda (dome)', x: -605, z: -470, h: 38, r: 20 },
  { name: 'Old Reservoir gatehouse', x: -195, z: -40, h: 8, r: 4 },
  { name: 'Lantern Hill lantern', x: 300, z: -20, h: 14, r: 2 },
  { name: 'Tower Hill lookout', x: 700, z: -330, h: 48, r: 7 },
  { name: 'Grand Hill hotels', x: 380, z: 330, h: 60, r: 30 },
  { name: 'Twin Summits mast', x: -360, z: 1360, h: 110, r: 8 },
  { name: 'drawbridge operator house NE', x: -286, z: -620, h: 7, r: 3 },
  { name: 'drawbridge operator house SW', x: -314, z: -590, h: 7, r: 3 },
  { name: 'headland viewpoint terrace', x: -1100, z: -1957, h: 1, r: 8 },
  { name: 'downtown (towers x 760..1150)', x: 950, z: -100, h: 180, r: 200 },
];
console.log('\n=== landmarks relative to the routes (side: + right of travel, - left; gap: plan distance to the nearest glide or ramp flight)');
for (const lm of L) {
  const gy = bayHeight(lm.x, lm.z);
  const parts: string[] = [];
  for (const { def, t } of routes) {
    let best = 1e9, bi = 0;
    for (let i = 0; i <= t.raceEnd; i++) { const d = Math.hypot(t.x[i] - lm.x, t.z[i] - lm.z); if (d < best) { best = d; bi = i; } }
    const side = Math.sign((lm.x - t.x[bi]) * t.rx[bi] + (lm.z - t.z[bi]) * t.rz[bi]);
    const gap = Math.min(...glides[def.id].map((g) => segDist(lm.x, lm.z, g)));
    parts.push(`${def.id}: s ${(bi * t.ds).toFixed(0)}, ${side > 0 ? 'R' : 'L'} ${best.toFixed(0)} m (edge ${(best - lm.r).toFixed(0)}), road y ${f1(t.y[bi])}, glide gap ${(gap - lm.r).toFixed(0)} m`);
  }
  console.log(`  ${lm.name}: (${lm.x}, ${f1(gy)}, ${lm.z}) top y ${f1(gy + lm.h)} | ${parts.join(' | ')}`);
}
// sign convention check: nx, nz must point to the right of travel
for (const { def, t } of routes) {
  const i = 50;
  const right = Math.sign(t.tx[i] * t.rz[i] - t.tz[i] * t.rx[i]);
  console.log(`  check ${def.id}: heading (${t.tx[i].toFixed(2)}, ${t.tz[i].toFixed(2)}), normal (${t.rx[i].toFixed(2)}, ${t.rz[i].toFixed(2)})`);
}
