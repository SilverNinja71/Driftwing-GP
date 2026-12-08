// Route statistics for comparing a new city route with the current coast routes.
// Works on any object shaped like the game's Track (x, y, z, curv, lineCurv, grade, halfW, bridge, speed...).

export interface TrackLike {
  def: { id: string; name: string; width?: number; closed: boolean; wingGates?: unknown[] };
  closed: boolean; n: number; ds: number; length: number; raceEnd: number;
  x: Float32Array; y: Float32Array; z: Float32Array;
  curv: Float32Array; lineCurv: Float32Array; grade: Float32Array; halfW: Float32Array;
  bridge: Uint8Array; speed: Float32Array; shoulder: number;
  gates: { span: number; apex: number; start: number[]; target: number[] }[];
}

export function stats(t: TrackLike) {
  const end = t.closed ? t.n : t.raceEnd + 1;
  const segs = t.closed ? t.n : end - 1;
  let maxK = 0, maxKAt = 0, maxLK = 0, maxLKAt = 0, maxG = 0, maxGAt = 0, minY = Infinity, maxY = -Infinity;
  let climb = 0, bridgeM = 0;
  const radiusBins = { r20: 0, r35: 0, r60: 0, r120: 0 };
  for (let i = 0; i < end; i++) {
    const k = Math.abs(t.curv[i]);
    if (k > maxK) { maxK = k; maxKAt = i; }
    const lk = Math.abs(t.lineCurv[i]);
    if (lk > maxLK) { maxLK = lk; maxLKAt = i; }
    const g = Math.abs(t.grade[i]);
    if (g > maxG) { maxG = g; maxGAt = i; }
    minY = Math.min(minY, t.y[i]); maxY = Math.max(maxY, t.y[i]);
    if (i > 0 && t.y[i] > t.y[i - 1]) climb += t.y[i] - t.y[i - 1];
    if (t.bridge[i]) bridgeM += t.ds;
    const r = 1 / Math.max(k, 1e-6);
    if (r < 20) radiusBins.r20 += t.ds; else if (r < 35) radiusBins.r35 += t.ds; else if (r < 60) radiusBins.r60 += t.ds; else if (r < 120) radiusBins.r120 += t.ds;
  }
  // corners: runs where |curv| > 1/150, report count and tightest radius each
  const corners: { at: number; r: number; turnDeg: number; vmin: number }[] = [];
  let i = 0;
  while (i < end) {
    if (Math.abs(t.curv[i]) > 1 / 150) {
      let j = i, best = 0, turn = 0, vmin = Infinity;
      const sgn = Math.sign(t.curv[i]);
      while (j < end && Math.abs(t.curv[j]) > 1 / 150 && Math.sign(t.curv[j]) === sgn) {
        best = Math.max(best, Math.abs(t.curv[j])); turn += t.curv[j] * t.ds; vmin = Math.min(vmin, t.speed[j]); j++;
      }
      corners.push({ at: Math.round(i * t.ds), r: Math.round(1 / best), turnDeg: Math.round((turn * 180) / Math.PI), vmin: Math.round(vmin * 3.6) });
      i = j;
    } else i++;
  }
  // self-intersections of the centreline (non-neighbouring segments), with the height gap
  const crossings: { s1: number; s2: number; dy: number; x: number; z: number }[] = [];
  const cell = 20, grid = new Map<string, number[]>();
  for (let a = 0; a < segs; a++) {
    const b = (a + 1) % t.n;
    const cx = Math.floor(Math.min(t.x[a], t.x[b]) / cell), cz = Math.floor(Math.min(t.z[a], t.z[b]) / cell);
    const key = cx + ',' + cz;
    let arr = grid.get(key); if (!arr) grid.set(key, (arr = [])); arr.push(a);
  }
  const seen = new Set<string>();
  for (let a = 0; a < segs; a++) {
    const a2 = (a + 1) % t.n;
    const cx = Math.floor(Math.min(t.x[a], t.x[a2]) / cell), cz = Math.floor(Math.min(t.z[a], t.z[a2]) / cell);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      for (const c of grid.get(cx + dx + ',' + (cz + dz)) ?? []) {
        if (Math.abs(c - a) < 6 || (t.closed && t.n - Math.abs(c - a) < 6)) continue;
        if (c < a) continue;
        const c2 = (c + 1) % t.n;
        const hit = segX(t.x[a], t.z[a], t.x[a2], t.z[a2], t.x[c], t.z[c], t.x[c2], t.z[c2]);
        if (hit) {
          const k = Math.round(a / 10) + '-' + Math.round(c / 10);
          if (seen.has(k)) continue; seen.add(k);
          crossings.push({ s1: Math.round(a * t.ds), s2: Math.round(c * t.ds), dy: +(t.y[c] - t.y[a]).toFixed(1), x: Math.round(t.x[a]), z: Math.round(t.z[a]) });
        }
      }
    }
  }
  // closest approach between stretches of road more than 150 m apart along it (corridor overlap check)
  let closest = Infinity, closestAt = [0, 0];
  for (let a = 0; a < end; a += 2) for (let c = a + 75; c < end; c += 2) {
    if (t.closed && t.n - (c - a) < 75) continue;
    const d = Math.hypot(t.x[a] - t.x[c], t.z[a] - t.z[c]);
    if (d < closest) { closest = d; closestAt = [a, c]; }
  }
  let vsum = 0; for (let k = 0; k < end; k++) vsum += t.speed[k];
  const vavg = vsum / end;
  return {
    id: t.def.id, name: t.def.name, closed: t.closed,
    lengthM: Math.round(t.closed ? t.length : t.raceEnd * t.ds),
    width: t.def.width ?? 13,
    minRadiusCentre: +(1 / maxK).toFixed(1), minRadiusAtM: Math.round(maxKAt * t.ds),
    minRadiusLine: +(1 / maxLK).toFixed(1),
    maxGradePct: +(maxG * 100).toFixed(1), maxGradeAtM: Math.round(maxGAt * t.ds),
    elevMin: +minY.toFixed(1), elevMax: +maxY.toFixed(1), climbM: Math.round(climb),
    bridgeM: Math.round(bridgeM),
    radiusUnder20m: Math.round(radiusBins.r20), radius20to35m: Math.round(radiusBins.r35), radius35to60m: Math.round(radiusBins.r60), radius60to120m: Math.round(radiusBins.r120),
    corners: corners.length, cornerList: corners,
    aiAvgKmh: Math.round(vavg * 3.6), aiLapSecEst: Math.round((t.closed ? t.length : t.raceEnd * t.ds) / vavg),
    gates: t.gates.map((g) => ({ span: Math.round(g.span), apex: +g.apex.toFixed(1), dy: +(g.target[1] - g.start[1]).toFixed(1) })),
    crossings,
    closestApproachM: +closest.toFixed(1), closestAt: closestAt.map((v) => Math.round(v * t.ds)),
  };
}

function segX(ax: number, az: number, bx: number, bz: number, cx: number, cz: number, dx: number, dz: number) {
  const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
  if (Math.abs(d) < 1e-9) return false;
  const u = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d;
  const v = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
  return u >= 0 && u <= 1 && v >= 0 && v <= 1;
}
