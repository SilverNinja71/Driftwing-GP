// Exact lowest point where the shifted arch's mesh crosses the corridor's and the wall line's vertical planes (above 6.5 m).
import * as K from './kit.js';
const m = K.sundownArch(0);
const shift = 2.5;
for (const half of [9.13, 9.53]) for (const zp of [shift - half, shift + half]) {
  let low = Infinity;
  for (const p of m.parts) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo; const a = g.getAttribute('position');
    for (let i = 0; i + 2 < a.count; i += 3) {
      const P = [0, 1, 2].map(k => [a.getX(i + k), a.getY(i + k), a.getZ(i + k)]);
      for (let e = 0; e < 3; e++) { const A = P[e], B = P[(e + 1) % 3];
        if ((A[2] - zp) * (B[2] - zp) > 0 || A[2] === B[2]) continue;
        const t = (zp - A[2]) / (B[2] - A[2]); const y = A[1] + t * (B[1] - A[1]);
        if (y > 6.5) low = Math.min(low, y); }
    }
  }
  console.log(`plane local z ${zp.toFixed(2)} (${zp < shift ? 'north' : 'south'} edge, ±${half}): lowest crossing ${low.toFixed(2)} m`);
}
