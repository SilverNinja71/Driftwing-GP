// Route stats for the current Solmara routes (read-only import of the game code).
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { naturalHeight } from '/home/user/driftwing-gp/src/world/region';

export function trackStats(t: Track, label: string) {
  const end = t.raceEnd; // race samples only
  let maxG = 0, maxGi = 0, minR = Infinity, minRi = 0, minW = Infinity, maxW = 0;
  let maxFill = 0;
  for (let i = 0; i <= end; i++) {
    const g = Math.abs(t.grade[i]); if (g > maxG) { maxG = g; maxGi = i; }
    const r = 1 / Math.max(1e-6, Math.abs(t.curv[i])); if (r < minR) { minR = r; minRi = i; }
    minW = Math.min(minW, t.halfW[i] * 2); maxW = Math.max(maxW, t.halfW[i] * 2);
  }
  // racing-line min radius
  let minLR = Infinity;
  for (let i = 0; i <= end; i++) minLR = Math.min(minLR, 1 / Math.max(1e-6, Math.abs(t.lineCurv[i])));
  // ideal-line time
  let time = 0; for (let i = 0; i < end; i++) time += t.ds / Math.max(5, t.speed[i]);
  // corners tighter than 60 m / 30 m (count runs)
  // a corner starts where the radius drops under thr and ends only once it is back over 1.6 thr for
  // 10 m (hysteresis, so the wobble of a smoothed corner round thr doesn't count it twice)
  const runs = (thr: number) => { let c = 0, inRun = false, out = 0; for (let i = 0; i <= end; i++) { const r = 1 / Math.max(1e-6, Math.abs(t.curv[i])); if (r < thr) { if (!inRun) c++; inRun = true; out = 0; } else if (r >= thr * 1.6) { if (++out * t.ds >= 10) inRun = false; } } return c; };
  // self-intersection: any two road samples > 60 m apart along the road but closer than 2*halfW+2 in plan, with |dy| < 6 m
  let crossings = 0, worst = Infinity, worstPair = '';
  for (let i = 0; i <= end; i += 2) for (let j = i + 30; j <= end; j += 2) {
    if (t.closed && (t.n - (j - i)) < 30) continue;
    const d = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]);
    const need = t.halfW[i] + t.halfW[j] + 2 * t.shoulder;
    if (d < need) {
      const dy = Math.abs(t.y[i] - t.y[j]);
      if (dy < 6) { crossings++; if (d < worst) { worst = d; worstPair = `${(i * t.ds).toFixed(0)}m/${(j * t.ds).toFixed(0)}m dy${dy.toFixed(1)}`; } }
    }
  }
  const ys = Array.from(t.y.slice(0, end + 1));
  const climb = Math.max(...ys) - Math.min(...ys);
  const gates = t.gates.map((g) => `span ${g.span.toFixed(0)} m apex ${g.apex.toFixed(1)} m (launch ${(g.launch * t.ds).toFixed(0)} m -> land ${(g.land * t.ds).toFixed(0)} m, road between ${((t.forward(g.launch, g.land)) * t.ds).toFixed(0)} m)`);
  return {
    label, closed: t.closed, length: Math.round(t.length * (t.closed ? 1 : 1)), raceLen: Math.round(end * t.ds),
    widthMin: +minW.toFixed(1), widthMax: +maxW.toFixed(1),
    minRadius: +minR.toFixed(1), minRadiusAt: Math.round(minRi * t.ds), minLineRadius: +minLR.toFixed(1),
    cornersUnder60: runs(60), cornersUnder30: runs(30),
    maxGradePct: +(maxG * 100).toFixed(1), maxGradeAt: Math.round(maxGi * t.ds), climb: +climb.toFixed(1),
    idealLineS: +time.toFixed(1), avgKmh: Math.round(((end * t.ds) / time) * 3.6),
    selfIntersections: crossings, closestCross: worstPair,
    gates,
  };
}

if (process.argv[1]?.endsWith('stats.ts')) {
  for (const id of Object.keys(ROUTES)) {
    const t = new Track(ROUTES[id]());
    console.log(JSON.stringify(trackStats(t, id)));
  }
}
