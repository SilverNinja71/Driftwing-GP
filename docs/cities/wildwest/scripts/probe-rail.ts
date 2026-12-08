import { RAILWAY, naturalHeight, terrainDebug, gorgeAt } from './wwTerrain';
terrainDebug.noRail = true;
let acc = 0;
for (let i = 1; i < RAILWAY.length; i++) {
  const a = RAILWAY[i - 1], b = RAILWAY[i];
  const L = Math.hypot(b.x - a.x, b.z - a.z);
  const n = Math.max(1, Math.round(L / 40));
  for (let k = 0; k < n; k++) {
    const t = k / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
    if (x > 400 || x < -3700) { continue; }
    const g = gorgeAt(x, z);
    console.log(`s=${(acc + L * t).toFixed(0).padStart(5)} x=${x.toFixed(0).padStart(6)} z=${z.toFixed(0).padStart(5)} land=${naturalHeight(x, z).toFixed(1).padStart(6)} rail=${(a.y + (b.y - a.y) * t).toFixed(1)} ${a.kind}${g && g.d < g.w * 1.1 ? ' GORGE' : ''}`);
  }
  acc += L;
}
