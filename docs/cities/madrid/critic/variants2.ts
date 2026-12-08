import { Track } from './src/world/track';
import { validateRamps } from './src/world/placements';
import { shifted } from './variants';

for (const D of [130, 135, 140, 145, 150]) {
  const t = new Track(shifted(D, { ramps: [] }));
  const s0 = t.sAt(t.startIndex);
  console.log(`D ${D}: start z ${t.z[t.startIndex].toFixed(0)}, race ${(t.sAt(t.finishIndex) - s0).toFixed(0)}`);
  for (const zl of [-1560, -1556, -1552, -1548, -1544, -1540, -1536]) {
    const i = t.nearestGlobal(0, zl);
    const s = Math.round(t.sAt(i));
    const probs = validateRamps(t, [{ s, kind: 'kicker', flight: 80, style: 'stone' }]);
    const v0 = Math.min(t.speed[i], 55, Math.sqrt(10 * (s - s0)));
    let minV = Infinity;
    for (let q = s; q <= s + 110; q += 2) minV = Math.min(minV, t.speed[Math.round(q / 2)]);
    console.log(`   z${zl}: s${s} race${s - s0} v0 ${v0.toFixed(1)} min ${minV.toFixed(1)} margin ${(minV - (v0 - 2)).toFixed(2)} ${probs.length ? 'FAIL ' + probs.map((p) => p.replace(/^.*?: /, '')).join('; ') : 'ok'}`);
  }
}
