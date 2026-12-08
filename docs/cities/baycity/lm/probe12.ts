import { lots } from './city.ts';
import { fog, lan } from './tracks.ts';
const L = lots();
const blocks = new Map<string, { x0: number; x1: number; z0: number; z1: number; n: number }>();
for (const l of L) { let b = blocks.get(l.block); if (!b) blocks.set(l.block, (b = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, n: 0 })); b.x0 = Math.min(b.x0, l.x - 10); b.x1 = Math.max(b.x1, l.x + 10); b.z0 = Math.min(b.z0, l.z - 10); b.z1 = Math.max(b.z1, l.z + 10); b.n++; }
for (const [name, t] of [['fogline', fog], ['lantern', lan]] as [string, any][]) for (const R of [160, 250]) {
  let nb = 0, nl = 0, maxb = 0;
  for (const b of blocks.values()) {
    let close = false;
    for (let i = 0; i < t.x.length; i += 5) { const nx = Math.max(b.x0, Math.min(t.x[i], b.x1)), nz = Math.max(b.z0, Math.min(t.z[i], b.z1)); if (Math.hypot(nx - t.x[i], nz - t.z[i]) < R) { close = true; break; } }
    if (close) { nb++; nl += b.n; }
    maxb = Math.max(maxb, b.n);
  }
  console.log(name, 'within', R, 'm:', nb, 'blocks', nl, 'lots', (nl * 124 / 1000).toFixed(0) + 'k tris L0; largest block', maxb, 'lots');
}
