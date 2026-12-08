// Route statistics shared by the current-route and Greece scripts. Works on any object shaped like
// the game's Track (x, y, z, curv, grade, halfW, lineCurv, speed, bridge, n, ds, closed, length).
export interface TrackLike {
  n: number; ds: number; closed: boolean; length: number; raceEnd: number; shoulder: number;
  x: Float32Array; y: Float32Array; z: Float32Array;
  curv: Float32Array; grade: Float32Array; halfW: Float32Array; lineCurv: Float32Array; speed: Float32Array;
  bridge: Uint8Array; gates: { span: number; apex: number; start: number[]; target: number[]; launch: number; land: number }[];
  startIndex: number; finishIndex: number;
}

export function stats(t: TrackLike) {
  const end = t.closed ? t.n : t.raceEnd + 1;
  let maxK = 0, maxKi = 0, maxLineK = 0, maxG = 0, maxGi = 0, minG = 0, minGi = 0;
  let tight = 0, hairpins = 0, time = 0, minV = 1e9, maxV = 0, bridges = 0, climb = 0, descent = 0;
  let minY = 1e9, maxY = -1e9, minHW = 1e9, maxHW = 0;
  for (let i = 0; i < end; i++) {
    const k = Math.abs(t.curv[i]);
    if (k > maxK) { maxK = k; maxKi = i; }
    maxLineK = Math.max(maxLineK, Math.abs(t.lineCurv[i]));
    if (t.grade[i] > maxG) { maxG = t.grade[i]; maxGi = i; }
    if (t.grade[i] < minG) { minG = t.grade[i]; minGi = i; }
    if (k > 1 / 60) tight++;
    if (k > 1 / 30) hairpins++;
    const v = t.speed[i];
    time += t.ds / Math.max(v, 3);
    minV = Math.min(minV, v); maxV = Math.max(maxV, v);
    if (t.bridge[i]) bridges++;
    if (i > 0) { const dy = t.y[i] - t.y[i - 1]; if (dy > 0) climb += dy; else descent -= dy; }
    minY = Math.min(minY, t.y[i]); maxY = Math.max(maxY, t.y[i]);
    minHW = Math.min(minHW, t.halfW[i]); maxHW = Math.max(maxHW, t.halfW[i]);
  }
  // self-intersection / near-overlap: samples more than 80 m apart along the road whose corridors
  // (half width + shoulder) come within 3 m of each other in plan, and the height gap there
  const seg = 2;
  let worstGap = Infinity, worstPair: [number, number] = [-1, -1], worstDy = 0, crossings = 0;
  const cell = 30, grid = new Map<string, number[]>();
  for (let i = 0; i < end; i += seg) {
    const key = `${Math.floor(t.x[i] / cell)},${Math.floor(t.z[i] / cell)}`;
    (grid.get(key) ?? grid.set(key, []).get(key)!).push(i);
  }
  const sepMin = Math.round(80 / t.ds);
  for (let i = 0; i < end; i += seg) {
    const gx = Math.floor(t.x[i] / cell), gz = Math.floor(t.z[i] / cell);
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) {
      for (const j of grid.get(`${gx + a},${gz + b}`) ?? []) {
        if (j <= i) continue;
        let along = j - i;
        if (t.closed) along = Math.min(along, t.n - along);
        if (along < sepMin) continue;
        const d = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]);
        const gap = d - (t.halfW[i] + t.shoulder) - (t.halfW[j] + t.shoulder);
        if (gap < worstGap) { worstGap = gap; worstPair = [i, j]; worstDy = Math.abs(t.y[i] - t.y[j]); }
        if (gap < 0) crossings++;
      }
    }
  }
  return {
    length: (t.closed ? t.length : t.ds * (end - 1)), raceLen: t.closed ? t.length : (t.finishIndex - t.startIndex) * t.ds,
    minRadius: 1 / maxK, minRadiusAt: maxKi * t.ds, minLineRadius: 1 / maxLineK,
    maxGrade: maxG, maxGradeAt: maxGi * t.ds, maxDown: minG, maxDownAt: minGi * t.ds,
    under60: tight * t.ds, under30: hairpins * t.ds, idealTime: time, minV: minV * 3.6, maxV: maxV * 3.6,
    bridges: bridges * t.ds, climb, descent, minY, maxY, minHW, maxHW,
    closestOtherRoad: worstGap, closestPairS: worstPair.map((i) => i * t.ds), closestDy: worstDy, overlappingSamplePairs: crossings,
    gates: t.gates.map((g) => ({ span: g.span, apex: g.apex, launchS: g.launch * t.ds, landS: g.land * t.ds, drop: g.start[1] - g.target[1] })),
  };
}

export function fmt(id: string, s: ReturnType<typeof stats>) {
  const f = (v: number, d = 0) => v.toFixed(d);
  return [
    `${id}: length ${f(s.length)} m (race ${f(s.raceLen)} m), ideal time ${f(s.idealTime, 1)} s on the speed profile`,
    `  min radius ${f(s.minRadius, 1)} m (centreline, at ${f(s.minRadiusAt)} m), racing line ${f(s.minLineRadius, 1)} m; road under R60 ${f(s.under60)} m, under R30 ${f(s.under30)} m`,
    `  grade max +${f(s.maxGrade * 100, 1)}% (at ${f(s.maxGradeAt)} m), max ${f(s.maxDown * 100, 1)}% (at ${f(s.maxDownAt)} m); climb ${f(s.climb)} m, descent ${f(s.descent)} m; y ${f(s.minY, 1)}..${f(s.maxY, 1)}`,
    `  half width ${f(s.minHW, 1)}..${f(s.maxHW, 1)} m; profile speed ${f(s.minV)}..${f(s.maxV)} km/h; bridge ${f(s.bridges)} m`,
    `  closest other stretch of road: ${f(s.closestOtherRoad, 1)} m between corridors (at ${s.closestPairS.map((v) => f(v)).join(' / ')} m, height gap ${f(s.closestDy, 1)} m), overlapping sample pairs ${s.overlappingSamplePairs}`,
    ...s.gates.map((g, k) => `  gate ${k}: span ${f(g.span)} m, apex ${f(g.apex, 1)} m, lip at ${f(g.launchS)} m, lands at ${f(g.landS)} m, drop ${f(g.drop, 1)} m`),
  ].join('\n');
}
