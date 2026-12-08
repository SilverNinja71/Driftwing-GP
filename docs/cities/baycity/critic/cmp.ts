import { readFileSync } from 'node:fs';
import { lanternCircuit, foglineSprint, HAIRPIN_R } from '../scripts/bayRoutes.ts';
const J = JSON.parse(readFileSync(new URL('../routes.json', import.meta.url), 'utf8'));
for (const [id, f] of [['baycity-lantern', lanternCircuit], ['baycity-fogline', foglineSprint]] as const) {
  const a = (f as any)().points, b = J.find((r: any) => r.id === id).points;
  let worst = 0;
  for (let i = 0; i < Math.min(a.length, b.length); i++) worst = Math.max(worst, Math.hypot(a[i].x - b[i].x, a[i].z - b[i].z, (a[i].y ?? 0) - (b[i].y ?? 0)));
  console.log(id, 'generator', a.length, 'json', b.length, 'worst point gap', worst.toFixed(3), 'HAIRPIN_R', HAIRPIN_R);
}
