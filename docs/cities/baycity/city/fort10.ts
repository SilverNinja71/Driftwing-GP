import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { clamp } from '/home/user/driftwing-gp/src/core/math.ts';
import { foglineSprint } from '../scripts/bayRoutes.ts';
import { bayHeight, bayBiome } from '../scripts/bayRegion.ts';
(Track.prototype as any).computeHeights = function (this: any) {
  const def = this.def; const n = this.n;
  const src = Float32Array.from(this.y); const w = Math.round((def.heightWindow ?? 24) / this.ds);
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let k = -w; k <= w; k++) { if (!this.closed && (i + k < 0 || i + k >= n)) continue; const wt = 1 - Math.abs(k) / (w + 1); s += src[this.idx(i + k)] * wt; c += wt; } this.y[i] = Math.max(def.minY ?? 2.5, s / c); }
  const st = (def.maxGrade ?? 0.13) * this.ds;
  for (let p = 0; p < 2; p++) { for (let i = 1; i < n; i++) this.y[i] = clamp(this.y[i], this.y[i - 1] - st, this.y[i - 1] + st); for (let i = n - 2; i >= 0; i--) this.y[i] = clamp(this.y[i], this.y[i + 1] - st, this.y[i + 1] + st); }
  this.bridge = new Uint8Array(n);
};
const land: any = { height: bayHeight, biome: bayBiome, trees: () => 0, noise: () => 0, seaLevel: 0, waters: [], waterAt: () => null, fine: () => false, ground: () => {} };
for (const g of [0.13, 0.10]) {
  const r: any = foglineSprint(); delete r.marks; delete r.turtle; delete r.ramps;
  const t = new Track({ ...r, city: 'baycity', land, maxGrade: g, heightWindow: 24 });
  let mg = 0, fill = 0, cut = 0;
  for (let i = 0; i < t.n; i++) { const s = t.sAt(i); if (s < 2559 || s > 3056) continue; mg = Math.max(mg, Math.abs(t.grade[i])); const d = t.y[i] - bayHeight(t.x[i], t.z[i]); fill = Math.max(fill, d); cut = Math.max(cut, -d); }
  console.log(`Fort Hill Steps (2,559-3,056) at maxGrade ${g}: steepest ${(mg * 100).toFixed(1)} %, fill ${fill.toFixed(1)} m, cut ${cut.toFixed(1)} m`);
}
