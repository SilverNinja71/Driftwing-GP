// Works out the railway's rail-top heights: the land along the line, smoothed, held under 3.5 %
// (a narrow-gauge mountain line), with the two trestles and the Cut fixed. Prints the deepest
// cutting and the highest bank so the line can be checked by eye.
import { naturalHeight, terrainDebug } from './wwTerrain';
terrainDebug.noRail = true;
type K = 'grade' | 'notch' | 'trestle';
const P: { x: number; z: number; y?: number; kind: K }[] = [
  { x: 4200, z: -330, kind: 'grade' }, { x: 2400, z: -280, kind: 'grade' }, { x: 1000, z: -245, kind: 'grade' },
  { x: 300, z: -233, kind: 'grade' }, { x: -300, z: -232, kind: 'grade' },
  { x: -555, z: -234, y: 125.6, kind: 'trestle' }, // the Washout Trestle over Long Wash
  { x: -665, z: -240, y: 126.0, kind: 'grade' },
  { x: -860, z: -262, kind: 'grade' }, { x: -1040, z: -330, kind: 'grade' }, { x: -1170, z: -415, kind: 'grade' },
  { x: -1225, z: -468, y: 147.0, kind: 'notch' }, // the Cut through Last Chance Reef
  { x: -1300, z: -506, y: 147.6, kind: 'notch' },
  { x: -1475, z: -510, y: 150.5, kind: 'grade' },
  { x: -1572, z: -510, y: 150.5, kind: 'trestle' }, // Sundown Trestle
  { x: -1742, z: -510, y: 150.5, kind: 'grade' },
  { x: -1880, z: -508, kind: 'grade' }, { x: -2120, z: -500, kind: 'grade' }, { x: -2420, z: -490, kind: 'grade' },
  { x: -2760, z: -470, kind: 'grade' }, { x: -3150, z: -450, kind: 'grade' }, { x: -3600, z: -430, kind: 'grade' },
  { x: -6200, z: -400, kind: 'grade' },
];
const step = 10, maxG = 0.035;
const xs: number[] = [], zs: number[] = [], land: number[] = [], fixed: (number | undefined)[] = [], vIdx: number[] = [];
for (let i = 0; i < P.length - 1; i++) {
  const a = P[i], b = P[i + 1];
  const n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / step));
  vIdx.push(xs.length);
  for (let k = 0; k < n; k++) {
    const t = k / n, x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
    xs.push(x); zs.push(z); land.push(naturalHeight(x, z));
    if (k === 0) fixed.push(a.y);
    else if (a.kind === 'trestle' && a.y !== undefined && b.y !== undefined) fixed.push(a.y + (b.y - a.y) * t);
    else if (a.kind === 'notch' && a.y !== undefined && b.y !== undefined) fixed.push(a.y + (b.y - a.y) * t);
    else fixed.push(undefined);
  }
}
vIdx.push(xs.length);
const last = P[P.length - 1];
xs.push(last.x); zs.push(last.z); land.push(naturalHeight(last.x, last.z)); fixed.push(last.y);
const w = 10;
const y = land.map((_, i) => {
  if (fixed[i] !== undefined) return fixed[i]!;
  let s = 0, c = 0;
  for (let k = -w; k <= w; k++) { const j = i + k; if (j < 0 || j >= land.length) continue; const wt = 1 - Math.abs(k) / (w + 1); s += land[j] * wt; c += wt; }
  return s / c;
});
const lim = maxG * step;
for (let pass = 0; pass < 6; pass++) {
  for (let i = 1; i < y.length; i++) if (fixed[i] === undefined) y[i] = Math.min(Math.max(y[i], y[i - 1] - lim), y[i - 1] + lim);
  for (let i = y.length - 2; i >= 0; i--) if (fixed[i] === undefined) y[i] = Math.min(Math.max(y[i], y[i + 1] - lim), y[i + 1] + lim);
}
let worstCut = 0, worstBank = 0, cutAt = 0, bankAt = 0;
for (let i = 0; i < y.length; i++) {
  if (xs[i] > 400 || xs[i] < -3700) continue;
  const inTr = P.some((p, k) => p.kind === 'trestle' && i >= vIdx[k] && i < vIdx[k + 1]);
  const inNotch = P.some((p, k) => p.kind === 'notch' && i >= vIdx[k] && i < vIdx[k + 1]);
  if (inTr || inNotch) continue;
  const d = land[i] - y[i];
  if (d > worstCut) { worstCut = d; cutAt = i; }
  if (-d > worstBank) { worstBank = -d; bankAt = i; }
}
console.log(`deepest cutting ${worstCut.toFixed(1)} m at x ${xs[cutAt].toFixed(0)}, highest bank ${worstBank.toFixed(1)} m at x ${xs[bankAt].toFixed(0)}`);
let maxGrade = 0, gAt = 0;
for (let i = 1; i < y.length; i++) { const g = Math.abs(y[i] - y[i - 1]) / Math.hypot(xs[i] - xs[i - 1], zs[i] - zs[i - 1]); if (g > maxGrade) { maxGrade = g; gAt = i; } }
console.log('max grade', (maxGrade * 100).toFixed(2), '% at x', xs[gAt].toFixed(0), y[gAt - 1].toFixed(1), y[gAt].toFixed(1));
console.log('RAILWAY = [');
P.forEach((p, i) => console.log(`  { x: ${p.x}, z: ${p.z}, y: ${(p.y ?? y[vIdx[i]]).toFixed(1)}, kind: '${p.kind}' },`));
console.log('];');
for (let i = 0; i < y.length; i += 6) if (xs[i] < 400 && xs[i] > -3700) process.stdout.write(`${xs[i].toFixed(0)}:${land[i].toFixed(0)}/${y[i].toFixed(0)} `);
console.log();
