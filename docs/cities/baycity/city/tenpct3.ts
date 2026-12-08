import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { clamp } from '/home/user/driftwing-gp/src/core/math.ts';
import { foglineSprint, lanternCircuit } from '../scripts/bayRoutes.ts';
import { bayHeight, bayBiome } from '../scripts/bayRegion.ts';
const original = (Track.prototype as any).computeHeights;
(Track.prototype as any).computeHeights = function (this: any) {
  const def = this.def; const n = this.n;
  const src = Float32Array.from(this.y); const w = Math.round((def.heightWindow ?? 24) / this.ds);
  for (let i = 0; i < n; i++) { let s = 0, c = 0; for (let k = -w; k <= w; k++) { if (!this.closed && (i + k < 0 || i + k >= n)) continue; const wt = 1 - Math.abs(k) / (w + 1); s += src[this.idx(i + k)] * wt; c += wt; } this.y[i] = Math.max(def.minY ?? 2.5, s / c); }
  const st = (def.maxGrade ?? 0.13) * this.ds;
  for (let p = 0; p < 2; p++) { for (let i = 1; i < n; i++) this.y[i] = clamp(this.y[i], this.y[i - 1] - st, this.y[i - 1] + st); for (let i = n - 2; i >= 0; i--) this.y[i] = clamp(this.y[i], this.y[i + 1] - st, this.y[i + 1] + st); }
  this.bridge = new Uint8Array(n);
  for (let i = 0; i < n; i++) if (this.y[i] - def.land.height(this.x[i], this.z[i]) > (def.bridgeAbove ?? 7)) this.bridge[i] = 1;
};
const land: any = { height: bayHeight, biome: bayBiome, trees: () => 0, noise: () => 0, seaLevel: 0, waters: [], waterAt: () => null, fine: () => false, ground: () => {} };
for (const [name, b] of [['fogline', foglineSprint], ['lantern', lanternCircuit]] as const) {
  for (const [g, w] of [[0.16, 9], [0.16, 24], [0.10, 9]] as const) {
    const r: any = b(); delete r.marks; delete r.turtle; delete r.ramps;
    const t = new Track({ ...r, city: 'baycity', land, maxGrade: g, heightWindow: w });
    let fill = 0, fillS = 0, cut = 0, cutS = 0, br = 0;
    const i0 = t.closed ? 0 : t.startIndex, i1 = t.closed ? t.n - 1 : t.finishIndex;
    for (let i = i0; i <= i1; i++) {
      const d = t.y[i] - bayHeight(t.x[i], t.z[i]);
      if (bayHeight(t.x[i], t.z[i]) < 0.5) continue; if (name === "fogline" && t.sAt(i) > 850 && t.sAt(i) < 1950) continue; // water, and the bridge over the fort
      if (d > fill) { fill = d; fillS = t.sAt(i); }
      if (-d > cut) { cut = -d; cutS = t.sAt(i); }
      if (t.bridge[i]) br += t.ds;
    }
    let mg = 0, mgS = 0; for (let i = i0; i < i1; i++) { const gr = Math.abs(t.grade[i]); if (gr > mg) { mg = gr; mgS = t.sAt(i); } } const spans: string[] = []; let a = -1; for (let i = i0; i <= i1; i++) { if (t.bridge[i] && a < 0) a = i; if ((!t.bridge[i] || i === i1) && a >= 0) { spans.push(`${t.sAt(a).toFixed(0)}-${t.sAt(i).toFixed(0)}`); a = -1; } } console.log(`  steepest ${(mg * 100).toFixed(1)} % at s ${mgS.toFixed(0)}; bridges ${spans.join(", ")}`); console.log(`${name} maxGrade ${g} window ${w}: over land, max fill ${fill.toFixed(1)} m (s ${fillS.toFixed(0)}), max cut ${cut.toFixed(1)} m (s ${cutS.toFixed(0)}), bridge over land ${br} m`);
  }
}
