// Framework rule 1.9 e: landmarks over 10 m tall keep 20 m (plan view) from glide lines and ramp flights.
import { Track } from './track';
import { laguna, ponteLungo, HUMPS } from './vroutes';
import { LANDMARKS } from './landmarks';
const boxDist = (m: any, x: number, z: number) => Math.hypot(Math.max(0, Math.abs(x - m.x) - (m.w ?? 0) / 2), Math.max(0, Math.abs(z - m.z) - (m.d ?? 0) / 2));
for (const [t, ramps] of [[new Track(laguna()), [['R1', HUMPS.fanali, 73], ['R2', HUMPS.grande, 109]]], [new Track(ponteLungo()), [['R3', HUMPS.sfide, 96]]]] as const) {
  const tall = LANDMARKS.filter((m) => m.h > 10 && m.kind !== 'ring' && m.kind !== 'over' && (!m.route || m.route === t.def.id));
  const out: string[] = [];
  for (const [name, h, len] of ramps as any) {
    const i0 = t.nearestGlobal(h.at[0], h.at[1]);
    let best = { d: 1e9, tag: '' };
    for (let k = -2; k <= Math.ceil(len / t.ds); k++) { const i = t.idx(i0 + k); for (const m of tall) { const d = boxDist(m, t.x[i], t.z[i]); if (d < best.d) best = { d, tag: m.tag }; } }
    out.push(`${name} flight (${len} m from the crest): nearest tall landmark ${best.tag} ${best.d.toFixed(1)} m`);
  }
  for (const g of t.gates) {
    let best = { d: 1e9, tag: '' };
    for (let u = 0; u <= 1.0001; u += 0.01) { const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u; for (const m of tall) { const d = boxDist(m, x, z); if (d < best.d) best = { d, tag: m.tag }; } }
    out.push(`glide: nearest tall landmark ${best.tag} ${best.d.toFixed(1)} m`);
  }
  console.log(`${t.def.id}: ` + out.join('; '));
}
