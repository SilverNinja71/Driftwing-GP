// Route statistics that compare a new route with the current ones: length, the tightest radius of
// the centre line and of the racing line, grades, climb, self-crossings and near passes, the time
// the speed profile gives, and each wing gate's numbers. Works with any Track built by track.ts.

/* eslint-disable @typescript-eslint/no-explicit-any */
type T = any;

export interface Stats {
  id: string; closed: boolean; length: number; width: number;
  minRadius: number; minRadiusAt: number; minLineRadius: number; minLineRadiusAt: number;
  corners: { under25: number; under50: number; under100: number };
  maxGrade: number; maxGradeAt: number; maxGrade30: number; climb: number; minY: number; maxY: number;
  bridgeM: number; profileTime: number; avgSpeed: number;
  crossings: { s1: number; s2: number; dy: number }[];
  nearest: { d: number; s1: number; s2: number; dy: number };
  /** smallest gap between the drivable corridors of two stretches more than 60 m apart along the road */
  corridorGap: { d: number; s1: number; s2: number; dy: number };
  gates: { span: number; apex: number; ratio: number; lipErr: number; landErr: number; drop: number; minSpeed: number }[];
}

const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };

export function stats(id: string, t: T): Stats {
  const n = t.raceEnd + 1; // the race's own samples (a run-off is not raced)
  const ds = t.ds;
  let minR = Infinity, minRAt = 0, minLR = Infinity, minLRAt = 0;
  let maxG = 0, maxGAt = 0, climb = 0, minY = Infinity, maxY = -Infinity, bridge = 0;
  const corners = { under25: 0, under50: 0, under100: 0 };
  for (let i = 0; i < n; i++) {
    const r = 1 / Math.max(Math.abs(t.curv[i]), 1e-6);
    if (r < minR) { minR = r; minRAt = i * ds; }
    const lr = 1 / Math.max(Math.abs(t.lineCurv[i]), 1e-6);
    if (lr < minLR) { minLR = lr; minLRAt = i * ds; }
    if (Math.abs(t.grade[i]) > maxG) { maxG = Math.abs(t.grade[i]); maxGAt = i * ds; }
    if (i > 0 && t.y[i] > t.y[i - 1]) climb += t.y[i] - t.y[i - 1];
    minY = Math.min(minY, t.y[i]); maxY = Math.max(maxY, t.y[i]);
    if (t.bridge[i]) bridge += ds;
  }
  // corners: count separate stretches whose radius dips under each limit
  for (const [lim, key] of [[25, 'under25'], [50, 'under50'], [100, 'under100']] as const) {
    let inside = false;
    for (let i = 0; i < n; i++) {
      const r = 1 / Math.max(Math.abs(t.curv[i]), 1e-6);
      if (r < lim && !inside) { corners[key]++; inside = true; }
      if (r > lim * 1.15) inside = false;
    }
  }
  // the grade held over 30 m
  const w = Math.round(15 / ds);
  let maxG30 = 0;
  for (let i = w; i < n - w; i++) maxG30 = Math.max(maxG30, Math.abs(t.y[i + w] - t.y[i - w]) / (2 * w * ds));
  // the speed profile's time round the race distance
  let time = 0;
  for (let i = 0; i < n - (t.closed ? 0 : 1); i++) time += ds / Math.max(t.speed[i], 1);
  // self-crossings and the nearest pass between stretches more than 120 m apart along the road
  const crossings: { s1: number; s2: number; dy: number }[] = [];
  let nearest = { d: Infinity, s1: 0, s2: 0, dy: 0 };
  const sep = Math.round(120 / ds);
  const sep60 = Math.round(60 / ds);
  let corridorGap = { d: Infinity, s1: 0, s2: 0, dy: 0 };
  for (let i = 0; i < n - 1; i++) for (let j = i + sep60; j < n - 1; j++) {
    if (t.closed && n - (j - i) < sep60) continue;
    const d = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]) - (t.halfW[i] + t.halfW[j] + 2 * t.shoulder);
    if (d < corridorGap.d) corridorGap = { d, s1: i * ds, s2: j * ds, dy: t.y[j] - t.y[i] };
  }
  const segX = (i: number, j: number) => {
    const a = i, b = t.idx(i + 1), c = j, d = t.idx(j + 1);
    const x1 = t.x[a], z1 = t.z[a], x2 = t.x[b], z2 = t.z[b], x3 = t.x[c], z3 = t.z[c], x4 = t.x[d], z4 = t.z[d];
    const den = (x2 - x1) * (z4 - z3) - (z2 - z1) * (x4 - x3);
    if (Math.abs(den) < 1e-9) return false;
    const ua = ((x3 - x1) * (z4 - z3) - (z3 - z1) * (x4 - x3)) / den;
    const ub = ((x3 - x1) * (z2 - z1) - (z3 - z1) * (x2 - x1)) / den;
    return ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1;
  };
  for (let i = 0; i < n - 1; i++) {
    for (let j = i + sep; j < n - 1; j++) {
      if (t.closed && n - (j - i) < sep) continue;
      const d = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]);
      if (d < nearest.d) nearest = { d, s1: i * ds, s2: j * ds, dy: t.y[j] - t.y[i] };
      if (d < 4 && segX(i, j)) crossings.push({ s1: i * ds, s2: j * ds, dy: t.y[j] - t.y[i] });
    }
  }
  const gates = t.gates.map((g: any) => {
    const roadH = Math.atan2(t.tx[g.launch], t.tz[g.launch]);
    const landH = Math.atan2(t.tx[g.land], t.tz[g.land]);
    return {
      span: g.span, apex: g.apex, ratio: (t.forward(g.launch, g.land) * ds) / g.span,
      lipErr: Math.abs(wrap(g.bearing - roadH)) * 180 / Math.PI, landErr: Math.abs(wrap(g.bearing - landH)) * 180 / Math.PI,
      drop: g.target[1] - g.start[1], minSpeed: g.minSpeed,
    };
  });
  return {
    id, closed: t.closed, length: t.closed ? t.length : t.raceEnd * ds, width: t.def.width ?? 13,
    minRadius: minR, minRadiusAt: minRAt, minLineRadius: minLR, minLineRadiusAt: minLRAt, corners,
    maxGrade: maxG, maxGradeAt: maxGAt, maxGrade30: maxG30, climb, minY, maxY, bridgeM: bridge,
    profileTime: time, avgSpeed: (t.closed ? t.length : t.raceEnd * ds) / time,
    crossings, nearest, corridorGap, gates,
  };
}

export function row(s: Stats) {
  const f = (v: number, d = 0) => v.toFixed(d);
  const g = s.gates.map((q) => `${f(q.span)} m/apex ${f(q.apex, 1)}/x${f(q.ratio, 2)}/lip ${f(q.lipErr)}deg/land ${f(q.landErr)}deg/drop ${f(q.drop, 1)}`).join('; ');
  return `| ${s.id} | ${s.closed ? 'circuit' : 'sprint'} | ${f(s.length)} | ${s.width} | ${f(s.minRadius, 1)} @${f(s.minRadiusAt)} | ${f(s.minLineRadius, 1)} | ${s.corners.under25}/${s.corners.under50}/${s.corners.under100} | ${f(s.maxGrade * 100, 1)}% (${f(s.maxGrade30 * 100, 1)}% over 30 m) | ${f(s.climb)} | ${f(s.minY, 1)}..${f(s.maxY, 1)} | ${f(s.bridgeM)} | ${s.crossings.length} | ${f(s.nearest.d, 1)} (dy ${f(s.nearest.dy, 1)}) | ${f(s.corridorGap.d, 1)} | ${f(s.profileTime, 1)} s (${f(s.avgSpeed * 3.6)} km/h) | ${g} |`;
}

export const HEADER = '| route | type | length m | width | min radius m (centre) @s | min radius m (line) | corners r<25/50/100 | max grade | climb m | y range | bridge m | self-crossings | nearest other stretch m (>120 m along) | min corridor gap m (>60 m along) | speed-profile lap | wing gates (span/apex/road-around ratio/heading error at lip and landing/drop) |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|';
