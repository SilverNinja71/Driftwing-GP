// Lots in view along both routes per quality: block-level tiles (L0 when the block's nearest point is
// within D0 of the camera, L1 within D1, the L2 strip beyond), +-50 degrees of the chase camera's heading.
import { writeFileSync } from 'node:fs';
import { lots } from './city.ts';
import { fog, lan } from './tracks.ts';
import { victorian } from './houses.ts';

const L = lots();
// measured per-lot triangles (mean over the fill's mix of types), production drops hidden faces (bottoms,
// party walls): L0 x 0.8
const mix = (lod: 0 | 1) => {
  let n = 0;
  for (const l of L.slice(0, 400)) n += victorian({ ...l, body: '#ccc', lod }).tris();
  return n / 400;
};
const T0 = mix(0) * 0.8, T1 = mix(1), T2 = 5;
const blocks = new Map<string, { x0: number; x1: number; z0: number; z1: number; lots: typeof L }>();
for (const l of L) {
  let b = blocks.get(l.block);
  if (!b) blocks.set(l.block, (b = { x0: 1e9, x1: -1e9, z0: 1e9, z1: -1e9, lots: [] }));
  b.x0 = Math.min(b.x0, l.x - 10); b.x1 = Math.max(b.x1, l.x + 10); b.z0 = Math.min(b.z0, l.z - 10); b.z1 = Math.max(b.z1, l.z + 10); b.lots.push(l);
}
const PRESETS = { low: [90, 380, 2600], medium: [160, 650, 3600], 'med-500': [160, 500, 3600], high: [240, 850, 4200], ultra: [320, 1100, 5200] } as Record<string, number[]>;
const lines: string[] = [];
const line = (s: string) => { lines.push(s); console.log(s); };
line(`lots ${L.length}, blocks ${blocks.size}; triangles per lot: L0 ${T0.toFixed(0)} (measured x 0.8), L1 ${T1.toFixed(0)}, L2 ${T2}`);
for (const [pname, [D0, D1, far]] of Object.entries(PRESETS)) {
  for (const [rid, t] of [['fogline', fog], ['lantern', lan]] as [string, any][]) {
    let worst = { tri: 0, s: 0, n0: 0, n1: 0, n2: 0, b0: 0 }, sum = 0, cnt = 0;
    for (let i = 0; i < t.x.length; i += 12) {
      const hx = t.tx[i], hz = t.tz[i];
      const cx = t.x[i] - hx * 7, cz = t.z[i] - hz * 7;
      let n0 = 0, n1 = 0, n2 = 0, b0 = 0;
      for (const b of blocks.values()) {
        const nx = Math.max(b.x0, Math.min(cx, b.x1)), nz = Math.max(b.z0, Math.min(cz, b.z1));
        const dn = Math.hypot(nx - cx, nz - cz);
        const lod = dn < D0 ? 0 : dn < D1 ? 1 : 2;
        let any = false;
        for (const l of b.lots) {
          const dx = l.x - cx, dz = l.z - cz, d = Math.hypot(dx, dz);
          if (d > far) continue;
          const cos = (dx * hx + dz * hz) / (d || 1);
          if (cos < Math.cos((50 * Math.PI) / 180) && d > 25) continue;
          any = true;
          if (lod === 0) n0++; else if (lod === 1) n1++; else n2++;
        }
        if (any && lod === 0) b0++;
      }
      const tri = n0 * T0 + n1 * T1 + n2 * T2;
      sum += tri; cnt++;
      if (tri > worst.tri) worst = { tri, s: i * t.ds, n0, n1, n2, b0 };
    }
    line(`${pname.padEnd(7)} ${rid.padEnd(8)} mean ${(sum / cnt / 1000).toFixed(1)}k  worst ${(worst.tri / 1000).toFixed(1)}k at s ${worst.s} (L0 ${worst.n0} lots in ${worst.b0} blocks, L1 ${worst.n1}, L2 ${worst.n2})`);
  }
}
// memory: every lot at L1 + L2, L0 only for blocks within 250 m of a race road
let nearBlocks = 0, nearLots = 0;
for (const b of blocks.values()) {
  let close = false;
  for (const t of [fog, lan]) for (let i = 0; i < t.x.length; i += 5) {
    const nx = Math.max(b.x0, Math.min(t.x[i], b.x1)), nz = Math.max(b.z0, Math.min(t.z[i], b.z1));
    if (Math.hypot(nx - t.x[i], nz - t.z[i]) < 250) { close = true; break; }
  }
  if (close) { nearBlocks++; nearLots += b.lots.length; }
}
line(`L0 built for ${nearBlocks} blocks (${nearLots} lots) within 250 m of a race road: ${((nearLots * T0) / 1000).toFixed(0)}k triangles; L1 + L2 for all: ${((L.length * (T1 + T2)) / 1000).toFixed(0)}k`);
writeFileSync('out/city_cost.txt', lines.join('\n') + '\n');
