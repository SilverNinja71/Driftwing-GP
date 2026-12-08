// Wet-road and river reflection streaks: where the specular lobe of a point light lands on a flat
// wet surface, for the quad bounds in ATMOSPHERE.md 9.9. Brute force against the closed form.
//   viewer at height he over the surface, light at height hl, D apart horizontally.
//   x = distance from the viewer's foot along the line to the light's foot.
//   half-vector tilt: along the line, tan(d) = tan((b - a) / 2) with a = atan(he / x), b = atan(hl / (D - x));
//   across the line at lateral offset w: tan(d_lat) = w (1/rv + 1/rl) / (he/rv + hl/rl).
// Beckmann-like lobe exp(-tan^2 d / alpha^2): cut at tan d = 2 alpha (1.8 %).
function along(he: number, hl: number, D: number, x: number) {
  const a = Math.atan2(he, x), b = Math.atan2(hl, D - x);
  return Math.tan((b - a) / 2);
}
function bruteSpan(he: number, hl: number, D: number, alpha: number) {
  let xn = NaN, xf = NaN;
  const N = 20000;
  for (let i = 1; i < N; i++) {
    const x = (D * i) / N;
    if (Math.abs(along(he, hl, D, x)) < 2 * alpha) { if (isNaN(xn)) xn = x; xf = x; }
  }
  return [xn, xf];
}
function closedSpan(he: number, hl: number, D: number, alpha: number) {
  const m = (he + hl) / D, k = m + 4 * alpha;
  return [he / k, D - hl / k];
}
function halfWidth(he: number, hl: number, D: number, x: number, alpha: number) {
  const rv = Math.hypot(x, he), rl = Math.hypot(D - x, hl);
  return (2 * alpha * (he / rv + hl / rl)) / (1 / rv + 1 / rl);
}
const f = (v: number, d = 1) => v.toFixed(d).padStart(6);
console.log('alpha  he   hl     D | brute near..far | closed near..far | mirror x | half-width near / mirror / far end');
for (const alpha of [0.12, 0.03, 0.08]) {
  for (const [he, hl] of [[2.6, 7], [1.3, 7], [2.6, 4], [2.6, 40], [30, 28], [30, 150]] as [number, number][]) {
    for (const D of [30, 60, 120, 300, 800]) {
      if (he < 10 && D > 300) continue;
      const [bn, bf] = bruteSpan(he, hl, D, alpha), [cn, cf] = closedSpan(he, hl, D, alpha);
      const xr = (D * he) / (he + hl);
      const xa = Math.max(bn, 0.5), xb = Math.min(bf, D - 0.5);
      console.log(`${alpha.toFixed(2)} ${f(he)} ${f(hl)} ${f(D, 0)} | ${f(bn)} ..${f(bf)} | ${f(cn)} ..${f(cf)} | ${f(xr)} | ${halfWidth(he, hl, D, xa, alpha).toFixed(2)} / ${halfWidth(he, hl, D, xr, alpha).toFixed(2)} / ${halfWidth(he, hl, D, xb, alpha).toFixed(2)}`);
    }
  }
}

// The bound used in the doc: exact angles, b and a frozen at the mirror elevation.
function boundSpan(he: number, hl: number, D: number, alpha: number) {
  const tm = Math.atan2(he + hl, D), tc = tm + 2 * Math.atan(2 * alpha);
  if (tc >= Math.PI / 2) return [0, D];
  return [he / Math.tan(tc), D - hl / Math.tan(tc)];
}
console.log('\nbound check: brute span inside the bound (worst miss in metres, negative = bound too short)');
let worst = 0, cases = 0, over = 0;
for (const alpha of [0.02, 0.03, 0.05, 0.08, 0.12, 0.2]) for (const he of [1.0, 1.3, 2.6, 6, 18, 30, 60]) for (const hl of [2, 4, 7, 12, 28, 40, 90, 150, 300]) for (const D of [10, 20, 30, 60, 120, 300, 800, 1500]) {
  const [bn, bf] = bruteSpan(he, hl, D, alpha); if (isNaN(bn)) continue;
  const [cn, cf] = boundSpan(he, hl, D, alpha);
  const miss = Math.min(bn - cn, cf - bf); cases++;
  if (miss < worst) { worst = miss; console.log(`  alpha ${alpha} he ${he} hl ${hl} D ${D}: brute ${bn.toFixed(2)}..${bf.toFixed(2)} bound ${cn.toFixed(2)}..${cf.toFixed(2)}`); }
  over += (cf - cn) / Math.max(0.01, bf - bn);
}
console.log(`  cases ${cases}, worst miss ${worst.toFixed(3)} m, mean bound/brute length ${(over / cases).toFixed(2)}`);
