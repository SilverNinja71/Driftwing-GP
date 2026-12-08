// Greece route checks: the same stats as current.ts, plus cut/fill against the natural ground,
// glide clearance and a coarse profile. usage: tsx check.ts [routeId] [profileStep]
import { GREECE_ROUTES } from './greece-routes';
import { Track } from './track-gr';
import { naturalHeight } from './greece-region';
import { stats, fmt } from './stats-lib';
const only = process.argv[2] && process.argv[2] !== 'all' ? process.argv[2] : null;
const step = Number(process.argv[3] ?? 0);
for (const [id, mk] of Object.entries(GREECE_ROUTES)) {
  if (only && id !== only) continue;
  const def = mk();
  const t = new Track(def as never);
  console.log(fmt(`${id} (${def.closed ? 'circuit' : 'sprint'}, width ${def.width ?? 13}, barrier ${def.barrier})`, stats(t as never)));
  const end = t.closed ? t.n : t.raceEnd + 1;
  let maxFill = 0, fillAt = 0, maxCut = 0, cutAt = 0, wet = 0;
  for (let i = 0; i < end; i++) {
    const g = naturalHeight(t.x[i], t.z[i]);
    const d = t.y[i] - g;
    if (d > maxFill) { maxFill = d; fillAt = i; }
    if (-d > maxCut) { maxCut = -d; cutAt = i; }
    if (g < 0.5) wet++;
  }
  const at = (i: number) => `${(i * t.ds).toFixed(0)} m (${t.x[i].toFixed(0)}, ${t.z[i].toFixed(0)})`;
  console.log(`  fill max ${maxFill.toFixed(1)} m at ${at(fillAt)}; cut max ${maxCut.toFixed(1)} m at ${at(cutAt)}; over water ${(wet * t.ds).toFixed(0)} m`);
  console.log(`  start ${t.startIndex * t.ds} m (${t.x[t.startIndex].toFixed(0)}, ${t.z[t.startIndex].toFixed(0)}, y ${t.y[t.startIndex].toFixed(1)}), finish ${(t.finishIndex * t.ds).toFixed(0)} m (${t.x[t.finishIndex].toFixed(0)}, ${t.z[t.finishIndex].toFixed(0)}, y ${t.y[t.finishIndex].toFixed(1)}), end ${((t.n - 1) * t.ds).toFixed(0)} m`);
  for (const g of t.gates as any[]) {
    let minClr = 1e9, minAt = 0, maxAbove = 0;
    for (let k = 1; k < 100; k++) {
      const u = k / 100;
      const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
      const shape = 4 * u * (1 - u);
      const y = g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * shape;
      const gr = Math.max(0, naturalHeight(x, z));
      if (y - gr < minClr) { minClr = y - gr; minAt = u; }
      maxAbove = Math.max(maxAbove, y - Math.max(0, naturalHeight(x, z)));
    }
    console.log(`  gate: lip (${g.start.map((v: number) => v.toFixed(0)).join(', ')}) -> target (${g.target.map((v: number) => v.toFixed(0)).join(', ')}), bearing ${(g.bearing * 180 / Math.PI).toFixed(0)} deg, min clearance ${minClr.toFixed(1)} m at ${(minAt * 100).toFixed(0)}%, max height over ground/sea ${maxAbove.toFixed(0)} m`);
  }
  if (step > 0) {
    const n = Math.round(step / t.ds);
    const rows: string[] = [];
    for (let i = 0; i < t.n; i += n) rows.push(`${(i * t.ds).toFixed(0).padStart(5)} (${t.x[i].toFixed(0).padStart(6)},${t.z[i].toFixed(0).padStart(6)}) y ${t.y[i].toFixed(1).padStart(6)} g ${naturalHeight(t.x[i], t.z[i]).toFixed(1).padStart(6)} gr ${(t.grade[i] * 100).toFixed(1).padStart(5)}% R ${Math.min(999, 1 / Math.max(1e-6, Math.abs(t.curv[i]))).toFixed(0).padStart(4)} v ${(t.speed[i] * 3.6).toFixed(0).padStart(3)}${t.bridge[i] ? ' B' : ''}`);
    console.log(rows.join('\n'));
  }
}
