// The arch's legs cut by horizontal planes (world z, centre at -562.5): exact triangle-plane crossings, sweep only (no talus).
import * as K from './kit.js';
const m = K.sundownArch(0);
const C = -562.5;
for (const yp of [-3, 0, 1, 3, 6.5]) {
  let nz = [Infinity, -Infinity], sz = [Infinity, -Infinity], xm = 0;
  for (const p of m.parts.slice(0, 4)) {
    const g = p.geo.index ? p.geo.toNonIndexed() : p.geo; const a = g.getAttribute('position');
    for (let i = 0; i + 2 < a.count; i += 3) {
      const P = [0, 1, 2].map(k => [a.getX(i + k), a.getY(i + k), a.getZ(i + k)]);
      for (let e = 0; e < 3; e++) { const A = P[e], B = P[(e + 1) % 3];
        if ((A[1] - yp) * (B[1] - yp) > 0 || A[1] === B[1]) continue;
        const t = (yp - A[1]) / (B[1] - A[1]); const z = A[2] + t * (B[2] - A[2]), x = A[0] + t * (B[0] - A[0]);
        const w = C + z; xm = Math.max(xm, Math.abs(x));
        if (z < 0) nz = [Math.min(nz[0], w), Math.max(nz[1], w)]; else sz = [Math.min(sz[0], w), Math.max(sz[1], w)]; }
    }
  }
  console.log(`y ${yp}: north leg z ${nz[0].toFixed(1)}..${nz[1].toFixed(1)} (${(nz[1]-nz[0]).toFixed(1)} m), south leg z ${sz[0].toFixed(1)}..${sz[1].toFixed(1)} (${(sz[1]-sz[0]).toFixed(1)} m), |x| ${xm.toFixed(1)}; inner faces ${(-560 - nz[1]).toFixed(1)} N / ${(sz[0] + 560).toFixed(1)} S from the road's centre line`);
}
