// Route statistics for the current coast routes (and, with a city flag, the Amazon routes):
// length, minimum turn radius, maximum grade, self-intersections and near-self distances.
// npx tsx stats.ts [ids...]
import { Track } from './src/world/track';

export interface Stats {
  id: string; closed: boolean; length: number; race: number; minR: number; minRAt: number; minLineR: number;
  under30: number; under50: number; maxGrade: number; maxGradeAt: number; avgAbsGrade: number; climb: number; descent: number;
  yMin: number; yMax: number; width: [number, number]; maxBank: number; crossings: number; nearSelf: number; nearSelfAt: [number, number];
  vMin: number; vMax: number; vAvg: number; estTime: number; bridgeM: number;
}

export function stats(track: Track, id: string): Stats {
  const n = track.raceEnd + 1;
  const ds = track.ds;
  const i0 = track.closed ? 0 : track.startIndex, i1 = track.closed ? n - 1 : track.finishIndex;
  let minR = Infinity, minRAt = 0, minLineR = Infinity, maxG = 0, maxGAt = 0, sumG = 0, cnt = 0, climb = 0, descent = 0;
  let yMin = Infinity, yMax = -Infinity, wMin = Infinity, wMax = 0, maxBank = 0, bridgeM = 0;
  let under30 = 0, under50 = 0;
  let inC30 = false, inC50 = false;
  let vMin = Infinity, vMax = 0, t = 0;
  for (let i = 0; i < n; i++) {
    const r = 1 / Math.max(1e-6, Math.abs(track.curv[i]));
    if (r < minR) { minR = r; minRAt = i * ds; }
    const lr = 1 / Math.max(1e-6, Math.abs(track.lineCurv[i]));
    if (lr < minLineR) minLineR = lr;
    // corners: contiguous stretches under 50 m radius (on the race distance), and those of them that dip under 30 m
    if (i >= i0 && i <= i1) {
      if (r < 50 && !inC50) { under50++; inC30 = false; }
      if (r < 50 && r < 30 && !inC30) { under30++; inC30 = true; }
      inC50 = r < 50;
    }
    const g = Math.abs(track.grade[i]);
    if (g > maxG) { maxG = g; maxGAt = i * ds; }
    sumG += g; cnt++;
    if (i > 0) { const dy = track.y[i] - track.y[i - 1]; if (dy > 0) climb += dy; else descent -= dy; }
    yMin = Math.min(yMin, track.y[i]); yMax = Math.max(yMax, track.y[i]);
    wMin = Math.min(wMin, track.halfW[i] * 2); wMax = Math.max(wMax, track.halfW[i] * 2);
    maxBank = Math.max(maxBank, Math.abs(track.bank[i]));
    if (track.bridge[i]) bridgeM += ds;
    if (i >= i0 && i <= i1) {
      vMin = Math.min(vMin, track.speed[i]); vMax = Math.max(vMax, track.speed[i]);
      t += ds / Math.max(1, track.speed[i]);
    }
  }
  // plan-view self-intersections (segments at least 20 samples apart along the road)
  let crossings = 0;
  const segs: [number, number, number, number, number][] = [];
  for (let i = 0; i + 1 < n; i += 1) segs.push([track.x[i], track.z[i], track.x[i + 1], track.z[i + 1], i]);
  const cell = 20;
  const grid = new Map<string, number[]>();
  segs.forEach((s, k) => {
    const gx = Math.floor(Math.min(s[0], s[2]) / cell), gz = Math.floor(Math.min(s[1], s[3]) / cell);
    const key = gx + ',' + gz;
    (grid.get(key) ?? grid.set(key, []).get(key)!).push(k);
  });
  const inter = (a: number[], b: number[]) => {
    const d = (p: number[], q: number[], r: number[]) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const p1 = [a[0], a[1]], p2 = [a[2], a[3]], p3 = [b[0], b[1]], p4 = [b[2], b[3]];
    const d1 = d(p3, p4, p1), d2 = d(p3, p4, p2), d3 = d(p1, p2, p3), d4 = d(p1, p2, p4);
    return d1 * d2 < 0 && d3 * d4 < 0;
  };
  for (let k = 0; k < segs.length; k++) {
    const s = segs[k];
    const gx = Math.floor(Math.min(s[0], s[2]) / cell), gz = Math.floor(Math.min(s[1], s[3]) / cell);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
      for (const j of grid.get((gx + a) + ',' + (gz + b)) ?? []) {
        if (j <= k + 20) continue;
        if (track.closed && j >= segs.length - 20 + k) continue;
        if (inter(s, segs[j])) crossings++;
      }
    }
  }
  // nearest approach of two stretches of road more than 150 m apart along it (corridor overlap risk)
  let nearSelf = Infinity, nearAt: [number, number] = [-1, -1];
  const gap = Math.round(150 / ds);
  for (let i = 0; i < n; i += 2) {
    track.forEachSampleNear(track.x[i], track.z[i], 60, (j) => {
      if (j >= n) return;
      let along = Math.abs(j - i);
      if (track.closed) along = Math.min(along, n - along);
      if (along < gap) return;
      const d = Math.hypot(track.x[i] - track.x[j], track.z[i] - track.z[j]);
      if (d < nearSelf) { nearSelf = d; nearAt = [i * ds, j * ds]; }
    });
  }
  return {
    id, closed: track.closed, length: track.length, race: (i1 - i0) * ds, minR, minRAt, minLineR, under30, under50,
    maxGrade: maxG, maxGradeAt: maxGAt, avgAbsGrade: sumG / cnt, climb, descent, yMin, yMax, width: [wMin, wMax], maxBank,
    crossings, nearSelf, nearSelfAt: nearAt, vMin, vMax, vAvg: ((i1 - i0) * ds) / t, estTime: t, bridgeM,
  };
}

export function fmt(s: Stats) {
  return `${s.id.padEnd(10)} ${s.closed ? 'circuit' : 'sprint '} len ${s.length.toFixed(0).padStart(5)} m (race ${s.race.toFixed(0)}) | minR ${s.minR.toFixed(1)} m @${s.minRAt.toFixed(0)} (line ${s.minLineR.toFixed(1)}) | corners r<50: ${s.under50} (of them r<30: ${s.under30}) | max grade ${(s.maxGrade * 100).toFixed(1)}% @${s.maxGradeAt.toFixed(0)} avg ${(s.avgAbsGrade * 100).toFixed(1)}% | climb ${s.climb.toFixed(0)} / desc ${s.descent.toFixed(0)} m, y ${s.yMin.toFixed(1)}..${s.yMax.toFixed(1)} | width ${s.width[0].toFixed(1)}-${s.width[1].toFixed(1)} | bank ${(s.maxBank * 57.3).toFixed(1)}° | crossings ${s.crossings} | near-self ${isFinite(s.nearSelf) ? s.nearSelf.toFixed(1) + ' m @' + s.nearSelfAt.map((v) => v.toFixed(0)).join('/') : 'none within 60 m'} | v ${(s.vMin * 3.6).toFixed(0)}-${(s.vMax * 3.6).toFixed(0)} km/h, line-profile time ${s.estTime.toFixed(1)} s | bridge ${s.bridgeM.toFixed(0)} m`;
}

if (process.argv[1]?.endsWith('stats.ts')) {
  const { ROUTES } = await import('./src/world/routes');
  const ids = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(ROUTES);
  for (const id of ids) console.log(fmt(stats(new Track(ROUTES[id]()), id)));
}
