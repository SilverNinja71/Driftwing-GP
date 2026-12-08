// Spectator groups: check each centre's distance from the corridor and the glide lines, and work
// out the yaw (from +x towards +z) that faces the nearest road sample.
import { Track } from './romeTrack';
import { inRiver } from './romeRegion';
import { ROME_ROUTES, ROME_RAMPS, L, C } from './romeRoutes';
const t = new Track(ROME_ROUTES[process.argv[2] ?? 'rome-anello']());
const n = t.raceEnd + 1;
const glides: [number, number, number, number][] = t.gates.map((g) => [g.start[0], g.start[2], g.target[0], g.target[2]]);
for (const r of ROME_RAMPS['rome-anello']) { const a = t.nearestGlobal(r.at[0], r.at[1]), b = t.nearestGlobal(r.land[0], r.land[1]); glides.push([t.x[a], t.z[a], t.x[b], t.z[b]]); }
const segD = (px: number, pz: number, [ax, az, bx, bz]: [number, number, number, number]) => {
  const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(px - ax - dx * u, pz - az - dz * u);
};
const crowds: [string, { x: number; z: number }, number, number][] = [
  ['Circuit start/finish, north stand (left of the line)', L(64, -26), 120, 30],
  ['Circuit start/finish, south stand (right of the line)', L(56, 26), 120, 30],
  ['Sprint start, Palatine side (inside the Porta Capena bend)', C(205, 46), 100, 30],
  ['Sprint start, Circus side (on the grass)', C(205, -6), 100, 30],
  ['Gate: Piazza del Colosseo, between the glide and the wall', L(566, 17), 60, 60],
  ['Gate: Colle Oppio, inside the loop under the pines', L(567, -30), 70, 40],
  ['R2: Palatine slope above the Chariot Straight', C(0, 55), 150, 80],
  ['R2: Aventine bank across the Circus (cards)', C(0, -75), 200, 120],
  ['R3: Isola Tiberina, across the water', { x: -262, z: 480 }, 60, 30],
  ['R3: Lungotevere parapet above the quay', { x: -141, z: 505 }, 50, 50],
  ['R1/sprint finish: Celian side of San Gregorio', { x: 468, z: 700 }, 80, 40],
  ['R1/sprint finish: Palatine side of San Gregorio', { x: 412, z: 735 }, 80, 40],
  ['Piazza Venezia: outside of the hairpin', { x: 0, z: -60 }, 80, 40],
];
const other = new Track(ROME_ROUTES['rome-trionfi']());
for (const [name, p, count, len] of crowds) {
  let best = Infinity, bi = 0;
  for (let i = 0; i < n; i++) { const d = Math.hypot(t.x[i] - p.x, t.z[i] - p.z) - t.halfW[i] - t.shoulder; if (d < best) { best = d; bi = i; } }
  let both = best;
  for (let i = 0; i < other.n; i++) both = Math.min(both, Math.hypot(other.x[i] - p.x, other.z[i] - p.z) - other.halfW[i] - other.shoulder);
  const gy = other.terrainHeight(p.x, p.z), wet = inRiver(p.x, p.z);
  console.log(`  (${name}: ground y ${gy.toFixed(1)}${wet ? ', IN THE RIVER' : ''})`);
  if (both < best - 0.05) console.log(`  (${name}: ${both.toFixed(1)} m from the sprint's corridor or run-off)`);
  const glide = Math.min(...glides.map((g) => segD(p.x, p.z, g))) - 4.6;
  const yaw = Math.atan2(t.x[bi] - p.x, t.z[bi] - p.z); // the game's yaw: atan2(dx, dz), facing the road
  console.log(`| ${name} | (${p.x.toFixed(0)}, ${p.z.toFixed(0)}) | ${count} | ${len} m | ${yaw.toFixed(2)} | s ${(bi * t.ds).toFixed(0)}, ${best.toFixed(1)} m from the corridor${glide < 40 ? `, ${glide.toFixed(1)} m from a glide tube` : ''} |`);
}
