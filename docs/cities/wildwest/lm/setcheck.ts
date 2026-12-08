// The tunnel set's lowest point over the corridor (±9.1) and the wall line (±9.5), and its posts' faces.
import * as K from './kit.js';
const m = K.tunnelSet();
for (const half of [9.1, 9.5]) {
  let low = Infinity;
  for (const p of m.parts) { const g = p.geo.index ? p.geo.toNonIndexed() : p.geo; const a = g.getAttribute('position');
    for (let i = 0; i + 2 < a.count; i += 3) { const P = [0, 1, 2].map(k => [a.getX(i + k), a.getY(i + k)]);
      for (const [x, y] of P) if (Math.abs(x) <= half) low = Math.min(low, y);
      for (let e = 0; e < 3; e++) { const A = P[e], B = P[(e + 1) % 3]; for (const xp of [-half, half]) { if ((A[0] - xp) * (B[0] - xp) > 0 || A[0] === B[0]) continue; const t = (xp - A[0]) / (B[0] - A[0]); low = Math.min(low, A[1] + t * (B[1] - A[1])); } } } }
  console.log(`lowest point within ±${half}: ${low.toFixed(2)} m`);
}
const b = m.bounds(); console.log(`tris ${m.tris()}, bounds x ${b.min.x.toFixed(3)}..${b.max.x.toFixed(3)}, y ${b.min.y.toFixed(2)}..${b.max.y.toFixed(2)}`);
