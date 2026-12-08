// Route stats shared by the current-route and Venice checks (scratch, design only).
export interface TrackLike {
  n: number; ds: number; length: number; closed: boolean; raceEnd: number;
  x: Float32Array; y: Float32Array; z: Float32Array; curv: Float32Array; grade: Float32Array;
  halfW: Float32Array; lineCurv: Float32Array; speed: Float32Array; bridge: Uint8Array;
  gates: { launch: number; land: number; span: number; apex: number; start: number[]; target: number[] }[];
  checkpoints: number[]; startIndex: number; finishIndex: number; def: { id: string; width?: number };
}

/** plan-view crossings of non-neighbouring segments (only up to raceEnd), with their height gap */
export function crossings(t: TrackLike) {
  const end = t.closed ? t.n : t.raceEnd;
  const out: { a: number; b: number; dy: number }[] = [];
  const seg = (i: number) => [t.x[i], t.z[i], t.x[(i + 1) % t.n], t.z[(i + 1) % t.n]];
  const cell = 20, grid = new Map<string, number[]>();
  for (let i = 0; i < end; i++) {
    const k = `${Math.floor(t.x[i] / cell)},${Math.floor(t.z[i] / cell)}`;
    (grid.get(k) ?? grid.set(k, []).get(k)!).push(i);
  }
  for (let i = 0; i < end; i++) {
    const [ax, az, bx, bz] = seg(i);
    const cx0 = Math.floor(ax / cell), cz0 = Math.floor(az / cell);
    for (let gx = cx0 - 1; gx <= cx0 + 1; gx++) for (let gz = cz0 - 1; gz <= cz0 + 1; gz++) {
      for (const j of grid.get(`${gx},${gz}`) ?? []) {
        if (j <= i + 3) continue;
        if (t.closed && i < 3 && j > t.n - 4) continue;
        const [cx, cz, dx, dz] = seg(j);
        const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax), d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
        const d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx), d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
        if (d1 * d2 < 0 && d3 * d4 < 0) out.push({ a: i, b: j, dy: Math.abs(t.y[i] - t.y[j]) });
      }
    }
  }
  return out;
}

/** closest approach (m, centreline to centreline) between parts of the road more than `gapS` metres apart along it */
export function closestApproach(t: TrackLike, gapS = 120) {
  const end = t.closed ? t.n : t.raceEnd + 1;
  let best = Infinity, bi = 0, bj = 0;
  const gap = Math.round(gapS / t.ds);
  for (let i = 0; i < end; i += 2) for (let j = i + gap; j < end; j += 2) {
    if (t.closed && t.n - j + i < gap) continue;
    const d = Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j]);
    if (d < best) { best = d; bi = i; bj = j; }
  }
  return { d: best, a: bi, b: bj };
}

export function stats(t: TrackLike, label = t.def.id) {
  const end = t.closed ? t.n : t.raceEnd + 1;
  let minR = Infinity, minRi = 0, minLR = Infinity, maxG = 0, maxGi = 0, minW = Infinity, maxW = 0;
  for (let i = 0; i < end; i++) {
    const r = 1 / Math.max(1e-6, Math.abs(t.curv[i])); if (r < minR) { minR = r; minRi = i; }
    const lr = 1 / Math.max(1e-6, Math.abs(t.lineCurv[i])); if (lr < minLR) minLR = lr;
    const g = Math.abs(t.grade[i]); if (g > maxG) { maxG = g; maxGi = i; }
    minW = Math.min(minW, t.halfW[i] * 2); maxW = Math.max(maxW, t.halfW[i] * 2);
  }
  // how much of the lap is tight: radius under 40 m, under 80 m
  let tight40 = 0, tight80 = 0;
  for (let i = 0; i < end; i++) { const r = 1 / Math.max(1e-6, Math.abs(t.curv[i])); if (r < 40) tight40 += t.ds; if (r < 80) tight80 += t.ds; }
  let time = 0;
  const from = t.closed ? 0 : t.startIndex, to = t.closed ? t.n : t.finishIndex;
  for (let i = from; i < to; i++) time += t.ds / Math.max(5, t.speed[i]);
  let climb = 0; for (let i = 1; i < end; i++) climb += Math.max(0, t.y[i] - t.y[i - 1]);
  let ymin = Infinity, ymax = -Infinity; for (let i = 0; i < end; i++) { ymin = Math.min(ymin, t.y[i]); ymax = Math.max(ymax, t.y[i]); }
  let bridgeM = 0; for (let i = 0; i < end; i++) if (t.bridge[i]) bridgeM += t.ds;
  const cr = crossings(t), ca = closestApproach(t);
  const raceLen = t.closed ? t.length : (t.finishIndex - t.startIndex) * t.ds;
  return {
    label, closed: t.closed, length: Math.round(t.length), raceLen: Math.round(raceLen),
    width: `${minW.toFixed(1)}-${maxW.toFixed(1)}`,
    minRadius: `${minR.toFixed(1)} m at ${(minRi * t.ds).toFixed(0)} m`, minLineRadius: minLR.toFixed(1),
    tightUnder40m: Math.round(tight40), tightUnder80m: Math.round(tight80),
    maxGrade: `${(maxG * 100).toFixed(1)}% at ${(maxGi * t.ds).toFixed(0)} m`,
    yRange: `${ymin.toFixed(1)}..${ymax.toFixed(1)}`, climb: Math.round(climb), bridgeM: Math.round(bridgeM),
    idealTime: `${time.toFixed(1)} s (${((raceLen / time) * 3.6).toFixed(0)} km/h avg)`,
    crossings: cr.length ? cr.map((c) => `${(c.a * t.ds).toFixed(0)}x${(c.b * t.ds).toFixed(0)} m dy ${c.dy.toFixed(1)}`).join('; ') : 'none',
    closestOtherPart: `${ca.d.toFixed(1)} m (${(ca.a * t.ds).toFixed(0)} m vs ${(ca.b * t.ds).toFixed(0)} m)`,
    gates: t.gates.map((g) => `launch ${(g.launch * t.ds).toFixed(0)} m, land ${(g.land * t.ds).toFixed(0)} m, span ${g.span.toFixed(0)} m, apex ${g.apex.toFixed(1)} m, saves ${((g.land - g.launch) * t.ds - g.span).toFixed(0)} m`).join('; ') || 'none',
    checkpoints: t.checkpoints.length,
  };
}
