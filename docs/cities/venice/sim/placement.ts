// The placement table for LAYOUT.md section 4: every landmark box, where it sits relative to each route
// (nearest metre mark, side, gap beyond the asphalt and shoulder) and to the glide line.
import { Track } from './track';
import { laguna, ponteLungo } from './vroutes';
import { LANDMARKS } from './landmarks';
import { naturalHeight } from './veniceRegion';
const T = [new Track(laguna()), new Track(ponteLungo())];
const short: Record<string, string> = { 'venice-laguna': 'C', 'venice-ponte': 'S' };
const boxDist = (px: number, pz: number, m: any) => Math.hypot(Math.max(0, Math.abs(px - m.x) - (m.w ?? 0) / 2), Math.max(0, Math.abs(pz - m.z) - (m.d ?? 0) / 2));
const rows: string[] = ['| Tag | What | Kind | Centre x, z | Size w x d, height | Nearest road: route, metre mark, side, gap | Glide line | Ground |', '|---|---|---|---|---|---|---|---|'];
for (const m of LANDMARKS) {
  if (m.kind === 'ring') continue;
  const rel: string[] = [];
  let g = Infinity;
  for (const t of T) {
    if (m.route && m.route !== t.def.id) continue;
    let best = Infinity, at = 0;
    for (let i = 0; i < t.n; i++) { const d = boxDist(t.x[i], t.z[i], m) - (t.halfW[i] + t.shoulder); if (d < best) { best = d; at = i; } }
    const cross = t.tx[at] * (m.z - t.z[at]) - t.tz[at] * (m.x - t.x[at]); // x east, z south: + = right of the heading
    if (best < 400) rel.push(`${short[t.def.id]} ${Math.round(at * t.ds)} m, ${best < 0 ? 'over the road' : cross > 0 ? 'right' : 'left'}, ${best.toFixed(0)} m`);
    for (const gt of t.gates) for (let k = 0; k <= 200; k++) { const u = k / 200; g = Math.min(g, boxDist(gt.start[0] + (gt.target[0] - gt.start[0]) * u, gt.start[2] + (gt.target[2] - gt.start[2]) * u, m)); }
  }
  const ground = m.kind === 'water' ? 'water' : naturalHeight(m.x, m.z) >= 0 ? 'land' : 'water (floating)';
  const h = m.y ? `${m.h} m on a deck at y ${m.y}` : `${m.h} m`;
  rows.push(`| ${m.tag} | ${m.name} | ${m.kind} | ${m.x}, ${m.z} | ${m.w ?? '-'} x ${m.d ?? '-'}, ${h} | ${rel.join('; ') || 'over 400 m from both'} | ${g < 400 ? g.toFixed(0) + ' m' : '-'} | ${ground} |`);
}
console.log(rows.join('\n'));
