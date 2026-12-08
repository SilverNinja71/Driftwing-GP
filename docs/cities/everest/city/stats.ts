// Route stats with the game's own Track: length, min radius, grades, climb, width, intersections.
// npx tsx stats.ts   (reads /home/user/driftwing-gp read-only)
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';

export function stats(t: Track, label: string) {
  const end = t.closed ? t.n : t.raceEnd + 1;
  let minR = Infinity, minRi = 0, maxG = 0, maxGi = 0, climb = 0, drop = 0, maxBank = 0;
  let minY = Infinity, maxY = -Infinity;
  // radius from the road's own (smoothed) curvature, as the game computes it
  for (let i = 0; i < end; i++) {
    const r = 1 / Math.max(Math.abs(t.curv[i]), 1e-6);
    if (r < minR) { minR = r; minRi = i; }
    if (Math.abs(t.grade[i]) > maxG) { maxG = Math.abs(t.grade[i]); maxGi = i; }
    maxBank = Math.max(maxBank, Math.abs(t.bank[i]));
    minY = Math.min(minY, t.y[i]); maxY = Math.max(maxY, t.y[i]);
    if (i > 0) { const d = t.y[i] - t.y[i - 1]; if (d > 0) climb += d; else drop -= d; }
  }
  // racing-line radius (what the speed profile uses)
  let minLR = Infinity;
  for (let i = 0; i < end; i++) minLR = Math.min(minLR, 1 / Math.max(Math.abs(t.lineCurv[i]), 1e-6));
  // count of corners tighter than 40 m (hairpins) and 80 m
  let hp = 0, tight = 0, inHp = false, inT = false;
  for (let i = 0; i < end; i++) {
    const r = 1 / Math.max(Math.abs(t.curv[i]), 1e-6);
    if (r < 40 && !inHp) { hp++; inHp = true; } else if (r > 50) inHp = false;
    if (r < 80 && !inT) { tight++; inT = true; } else if (r > 95) inT = false;
  }
  // self intersections (plan view), ignoring neighbours within 30 m along the road
  let crossings = 0; let minSep = Infinity, minSepAt: [number, number] = [0, 0];
  const seg = (i: number) => [t.x[i], t.z[i], t.x[(i + 1) % t.n], t.z[(i + 1) % t.n]];
  const inter = (a: number[], b: number[]) => {
    const d = (b[2] - b[0]) * (a[3] - a[1]) - (b[3] - b[1]) * (a[2] - a[0]);
    if (Math.abs(d) < 1e-9) return false;
    const ua = ((b[0] - a[0]) * (b[3] - b[1]) - (b[1] - a[1]) * (b[2] - b[0])) / -d;
    const ub = ((b[0] - a[0]) * (a[3] - a[1]) - (b[1] - a[1]) * (a[2] - a[0])) / -d;
    return ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1;
  };
  const step = 2;
  const segsN = t.closed ? t.n : end - 1;
  for (let i = 0; i < segsN; i += step) {
    const a = seg(i);
    for (let j = i + 2 * step; j < segsN; j += step) {
      const along = t.closed ? Math.min(j - i, t.n - (j - i)) : j - i;
      if (along * t.ds < 30) continue;
      const b = seg(j);
      if (inter(a, b)) crossings++;
      const sep = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]);
      // separation between road centrelines that are far apart along the road: corridors must not overlap
      if (along * t.ds > 60 && sep < minSep) { minSep = sep; minSepAt = [i, j]; }
    }
  }
  const halfW = [...t.halfW.subarray(0, end)];
  const gates = t.gates.map((g) => `span ${g.span.toFixed(0)} m apex ${g.apex.toFixed(1)} m road-around ${(t.forward(g.launch, g.land) * t.ds).toFixed(0)} m`);
  const len = t.closed ? t.length : t.raceEnd * t.ds;
  return {
    label, closed: t.closed, length: Math.round(len), minRadius: +minR.toFixed(1), minRadiusAt: Math.round(minRi * t.ds),
    minLineRadius: +minLR.toFixed(1), hairpins: hp, under80: tight, maxGradePct: +(maxG * 100).toFixed(1), maxGradeAt: Math.round(maxGi * t.ds),
    climb: Math.round(climb), drop: Math.round(drop), yRange: [Math.round(minY), Math.round(maxY)], avgGradePct: +((maxY - minY) / len * 100).toFixed(1),
    width: [+(2 * Math.min(...halfW)).toFixed(1), +(2 * Math.max(...halfW)).toFixed(1)], maxBankDeg: +(maxBank * 57.3).toFixed(1),
    bridges: [...t.bridge.subarray(0, end)].filter((b) => b).length * t.ds,
    crossings, minSeparation: +minSep.toFixed(1), minSepAt: minSepAt.map((i) => Math.round(i * t.ds)), gates, checkpoints: t.checkpoints.length,
    topSpeedProfile: Math.round(Math.max(...t.speed.subarray(0, end)) * 3.6),
  };
}

if (process.argv[1]?.endsWith('stats.ts')) {
  for (const id of Object.keys(ROUTES)) {
    const t = new Track(ROUTES[id]());
    console.log(JSON.stringify(stats(t, id)));
  }
}
