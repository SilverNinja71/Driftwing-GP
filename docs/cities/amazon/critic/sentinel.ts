// Critic: where a third giant ("the Sentinel") can stand east of the Leap so the glide's second half has a hero ahead.
// Checks ground, plateau water, both roads' distance, the glide line and flight zones, then the chase camera's view.
// Run: /home/user/driftwing-gp/node_modules/.bin/tsx sentinel.ts
import { readFileSync } from 'node:fs';
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track';
import { naturalHeight, zoneAt, plateauWaterAt } from '../sim/src/world/amazon';
const J = JSON.parse(readFileSync(new URL('../routes.json', import.meta.url), 'utf8'));
const land: any = { height: naturalHeight, biome: zoneAt, trees: () => 0.5, noise: () => 0, seaLevel: 0, waters: [], waterAt: plateauWaterAt, fine: () => false, ground: () => {} };
const base = (id: string, closed: boolean, gates: any, bridgeAbove: number): RouteDef => ({ id, city: 'amazon', land, name: id, area: 'x', theme: 'x', closed, points: J.routes[id].points, width: 12.5, barrier: 'wood', bridgeAbove, minY: 1.5, wingGates: gates } as any);
const tracks = [new Track(base('amazon-canopy', false, [{ launch: [56, -425], land: [254, -425] }], 3.5)), new Track(base('amazon-varzea', true, [{ launch: [-344.3, 543], land: [-115.8, 543] }], 2))];
const g = tracks[0].gates[0];
const S = g.start, T = g.target;
function roadDist(x: number, z: number) {
  let best = 1e9, at = 0, id = '';
  for (const t of tracks) for (let i = 0; i < t.n; i++) { const d = Math.hypot(t.x[i] - x, t.z[i] - z); if (d < best) { best = d; at = t.sAt(i); id = (t as any).def?.id ?? "?"; } }
  return { best, at, id };
}
function lineDist(x: number, z: number) {
  const dx = T[0] - S[0], dz = T[2] - S[2]; const L2 = dx * dx + dz * dz;
  const u = Math.max(0, Math.min(1, ((x - S[0]) * dx + (z - S[2]) * dz) / L2));
  return Math.hypot(S[0] + dx * u - x, S[2] + dz * u - z);
}
for (const [x, z] of [[300, -470], [310, -480], [320, -470], [300, -490], [330, -495], [290, -480]]) {
  const h = naturalHeight(x, z), w = plateauWaterAt(x, z), zone = zoneAt(x, z), rd = roadDist(x, z);
  // nearest plateau water within 25 m
  let wMin = 1e9; for (let a = 0; a < 64; a++) for (let r = 0; r <= 30; r += 2) { const px = x + Math.cos(a / 64 * 6.283) * r, pz = z + Math.sin(a / 64 * 6.283) * r; if (plateauWaterAt(px, pz) > -1e8 && plateauWaterAt(px, pz) > naturalHeight(px, pz) - 0.01 && r < wMin) wMin = r; }
  let hMin = 1e9, hMax = -1e9; for (let a = 0; a < 16; a++) { const px = x + Math.cos(a / 16 * 6.283) * 18, pz = z + Math.sin(a / 16 * 6.283) * 18; const hh = naturalHeight(px, pz); hMin = Math.min(hMin, hh); hMax = Math.max(hMax, hh); }
  console.log(`(${x}, ${z}): ground ${h.toFixed(1)} (r18 ring ${hMin.toFixed(1)}…${hMax.toFixed(1)}), zone ${zone}, waterAt ${typeof w === 'number' ? w.toFixed(1) : w}, water within ${wMin > 1e8 ? '>30' : wMin} m, road ${rd.best.toFixed(1)} m (${rd.id} s ${rd.at.toFixed(0)}), glide line ${lineDist(x, z).toFixed(1)} m, from landing ${Math.hypot(x - T[0], z - T[2]).toFixed(1)} m`);
}
// the chase camera during the glide (near view, 16:9, 40 m/s), looking along the glide with no E8 look
const span = g.span, fx = (T[0] - S[0]) / span, fz = (T[2] - S[2]) / span;
const vfov = 60 + 40 * 0.15 + 9, hHalf = Math.atan(Math.tan(vfov / 2 * Math.PI / 180) * 16 / 9) * 180 / Math.PI;
const dist = 5.4 * 1.75 + 40 * 0.012, up = 1.75 + 1.6;
const sx = 300, sz = -470, sy = naturalHeight(sx, sz);
for (const t of [0, 0.25, 0.5, 0.75, 0.9, 1]) {
  const x = S[0] + (T[0] - S[0]) * t, z = S[2] + (T[2] - S[2]) * t, y = S[1] + (T[1] - S[1]) * t + g.apex * 16 * t * t * (1 - t) * (1 - t);
  const cx = x - fx * dist, cz = z - fz * dist, cy = y + up;
  const dx = sx - cx, dz = sz - cz; const fwd = dx * fx + dz * fz, lat = dx * -fz + dz * fx;
  const yaw = Math.atan2(lat, fwd) * 180 / Math.PI, d = Math.hypot(dx, dz);
  const pitchBase = Math.atan2(sy + 20 - cy, d) * 180 / Math.PI, pitchTop = Math.atan2(sy + 67 - cy, d) * 180 / Math.PI;
  console.log(`t ${t.toFixed(2)}: sentinel at ${yaw.toFixed(0)}° (half-fov ${hHalf.toFixed(0)}°), ${d.toFixed(0)} m; crown base ${pitchBase.toFixed(0)}°, top ${pitchTop.toFixed(0)}° (vfov/2 ${(vfov / 2).toFixed(1)}°)`);
}
