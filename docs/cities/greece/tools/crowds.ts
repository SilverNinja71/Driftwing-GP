// For crowd spots given as (route, at, side): where a crowd beside the road would stand, and how far
// that is from every wing-gate glide line (check-world wants 4.6 + 4 m) and the ground there.
import { GREECE_ROUTES } from './greece-routes';
import { Track } from './track-gr';
import { naturalHeight } from './greece-region';
const segDist = (px: number, pz: number, ax: number, az: number, bx: number, bz: number) => {
  const dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
  const u = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / L));
  return Math.hypot(px - ax - u * dx, pz - az - u * dz);
};
const tracks: Record<string, Track> = {};
for (const id of Object.keys(GREECE_ROUTES)) tracks[id] = new Track(GREECE_ROUTES[id]() as never);
const glides = Object.values(tracks).flatMap((t) => (t.gates as any[]).map((g) => [g.start[0], g.start[2], g.target[0], g.target[2]]));
const spots: [string, string, number, 1 | -1][] = JSON.parse(process.argv[2]);
for (const [id, name, at, side] of spots) {
  const t = tracks[id], i = Math.round(at / t.ds), edge = t.halfW[i] + t.shoulder;
  const out: string[] = [];
  for (const off of [4, 8, 12]) {
    const x = t.x[i] + t.rx[i] * side * (edge + off), z = t.z[i] + t.rz[i] * side * (edge + off);
    const gd = Math.min(...glides.map((g) => segDist(x, z, g[0], g[1], g[2], g[3])));
    out.push(`+${off}: (${x.toFixed(0)}, ${naturalHeight(x, z).toFixed(1)}, ${z.toFixed(0)}) glide ${gd.toFixed(0)}`);
  }
  console.log(`${id} ${name.padEnd(22)} at ${at} side ${side} road y ${t.y[i].toFixed(1)} | ${out.join(' | ')}`);
}
