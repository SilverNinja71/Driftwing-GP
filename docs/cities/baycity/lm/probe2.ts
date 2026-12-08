import { bridge, bridgeParts, cableY, T } from './bridge.ts';
import { fog } from './tracks.ts';
for (const l of [0, 1] as const) {
  const b = bridge(l); const p = bridgeParts(l);
  console.log('LOD', l, 'total', b.tris(), JSON.stringify(b.byMat()), 'tower', p.tower.tris(), JSON.stringify(p.tower.byMat()), 'gate', p.gate.tris(), 'span', p.span.tris(), JSON.stringify(p.span.byMat()));
}
for (const z of [-1685, -1600, -1530, -1400, -1180, -960, -830, -760, -675]) console.log('cable', z, cableY(z).toFixed(1));
let hw = new Set<number>(); for (let i = 0; i < fog.x.length; i++) if (Math.abs(fog.x[i] + 1640) < 0.5) hw.add(+fog.halfW[i].toFixed(2));
console.log('bridge halfW', [...hw]);
