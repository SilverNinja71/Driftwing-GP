// Route statistics for the bay city layout and the five current coast routes, so the numbers can be
// compared like for like. Read-only use of the game's Track class (/home/user/driftwing-gp).
// Run: npx tsx trackstats.ts   (from this folder; the game's node_modules resolve from its own files)

import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { clamp } from '/home/user/driftwing-gp/src/core/math.ts';

/** Per-route height pipeline knobs this layout asks the framework for (RouteDef additions).
 *  maxGrade: the grade limiter (the current pipeline hard-codes 0.13);
 *  heightWindow: half width (m) of the moving average along the road (hard-coded 24). */
export interface HeightKnobs { maxGrade?: number; heightWindow?: number }

// The same algorithm as Track.computeHeights, with the two knobs read from the def. Only used for the
// "proposed" column; the "current" column runs the game's own method untouched.
const originals = new Map<any, any>();
export function patchHeights(on: boolean, cls: any = Track) {
  if (!originals.has(cls)) originals.set(cls, cls.prototype.computeHeights);
  const original = originals.get(cls);
  cls.prototype.computeHeights = on ? function (this: any) {
    const n = this.n;
    const def = this.def as RouteDef & HeightKnobs;
    const minY = def.minY ?? 2.5;
    const src = Float32Array.from(this.y);
    const w = Math.max(0, Math.round((def.heightWindow ?? 24) / this.ds));
    for (let i = 0; i < n; i++) {
      let sum = 0, cnt = 0;
      for (let k = -w; k <= w; k++) {
        if (!this.closed && (i + k < 0 || i + k >= n)) continue;
        const wt = 1 - Math.abs(k) / (w + 1);
        sum += src[this.idx(i + k)] * wt;
        cnt += wt;
      }
      this.y[i] = Math.max(minY, sum / cnt);
    }
    const maxStep = (def.maxGrade ?? 0.13) * this.ds;
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 1; i < n; i++) this.y[i] = clamp(this.y[i], this.y[i - 1] - maxStep, this.y[i - 1] + maxStep);
      for (let i = n - 2; i >= 0; i--) this.y[i] = clamp(this.y[i], this.y[i + 1] - maxStep, this.y[i + 1] + maxStep);
    }
    this.bridge = new Uint8Array(n);
  } : original;
}

export interface Stats {
  id: string; closed: boolean; length: number; raceLength: number; minR: number; minRat: number; minLineR: number;
  maxGrade: number; maxGradeAt: number; minY: number; maxY: number; ascent: number; descent: number;
  widthMin: number; widthMax: number; crossings: { a: number; b: number; dy: number }[]; estTime: number;
  tightCorners: { s: number; r: number }[]; crests: { s: number; R: number; vTakeoff: number; vProfile: number }[];
}

/** Plan-view self-intersections of the centreline (non-neighbouring segments), with their height gap. */
function crossings(t: Track | any) {
  const out: { a: number; b: number; dy: number }[] = [];
  const n = t.raceEnd + 1;
  const segs = t.closed ? n : n - 1;
  const seg = (i: number) => [t.x[i], t.z[i], t.x[(i + 1) % t.n], t.z[(i + 1) % t.n]] as const;
  for (let i = 0; i < segs; i++) {
    const [ax, az, bx, bz] = seg(i);
    for (let j = i + 4; j < segs; j++) {
      if (t.closed && i < 4 && j > segs - 4) continue;
      const [cx, cz, dx, dz] = seg(j);
      const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
      if (Math.abs(d) < 1e-9) continue;
      const u = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d;
      const v = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
      if (u >= 0 && u <= 1 && v >= 0 && v <= 1) out.push({ a: i * t.ds, b: j * t.ds, dy: t.y[j] - t.y[i] });
    }
  }
  return out;
}

export function stats(t: Track | any): Stats {
  const n = t.raceEnd + 1;
  let minR = Infinity, minRat = 0, minLineR = Infinity, maxG = 0, maxGAt = 0, minY = Infinity, maxY = -Infinity, asc = 0, desc = 0;
  let wMin = Infinity, wMax = 0, time = 0;
  for (let i = 0; i < n; i++) {
    const r = 1 / Math.max(Math.abs(t.curv[i]), 1e-6);
    if (r < minR) { minR = r; minRat = i * t.ds; }
    minLineR = Math.min(minLineR, 1 / Math.max(Math.abs(t.lineCurv[i]), 1e-6));
    if (Math.abs(t.grade[i]) > maxG) { maxG = Math.abs(t.grade[i]); maxGAt = i * t.ds; }
    minY = Math.min(minY, t.y[i]); maxY = Math.max(maxY, t.y[i]);
    if (i > 0) { const dy = t.y[i] - t.y[i - 1]; if (dy > 0) asc += dy; else desc -= dy; }
    wMin = Math.min(wMin, t.halfW[i] * 2); wMax = Math.max(wMax, t.halfW[i] * 2);
    if (t.closed || (i >= t.startIndex && i < t.finishIndex)) time += t.ds / Math.max(t.speed[i], 1);
  }
  // corners tighter than 30 m (local minima of the radius)
  const tight: { s: number; r: number }[] = [];
  for (let i = 1; i < n - 1; i++) {
    const k = Math.abs(t.curv[i]);
    if (k > 1 / 30 && k >= Math.abs(t.curv[i - 1]) && k >= Math.abs(t.curv[i + 1])) tight.push({ s: i * t.ds, r: 1 / k });
  }
  // crests: vertical curvature from the grade, where the ground falls away faster than g at some speed
  const crests: Stats['crests'] = [];
  const vc = new Float32Array(n);
  for (let i = 2; i < n - 2; i++) vc[i] = (t.grade[i + 2] - t.grade[i - 2]) / (4 * t.ds);
  for (let i = 3; i < n - 3; i++) {
    if (vc[i] < -1 / 400 && vc[i] <= vc[i - 1] && vc[i] <= vc[i + 1]) {
      const R = -1 / vc[i];
      crests.push({ s: i * t.ds, R, vTakeoff: Math.sqrt(9.81 * R), vProfile: t.speed[i] });
    }
  }
  return {
    id: t.def.id, closed: t.closed, length: t.length, raceLength: t.closed ? t.length : (t.finishIndex - t.startIndex) * t.ds,
    minR, minRat, minLineR, maxGrade: maxG, maxGradeAt: maxGAt, minY, maxY, ascent: asc, descent: desc,
    widthMin: wMin, widthMax: wMax, crossings: crossings(t), estTime: time, tightCorners: tight, crests,
  };
}

export function fmt(s: Stats) {
  return `${s.id.padEnd(12)} ${s.closed ? 'circuit' : 'sprint '} race ${s.raceLength.toFixed(0).padStart(5)} m` +
    ` | min radius ${s.minR.toFixed(1).padStart(5)} m (at ${s.minRat.toFixed(0)} m), line ${s.minLineR.toFixed(1).padStart(5)} m` +
    ` | max grade ${(s.maxGrade * 100).toFixed(1).padStart(4)} % (at ${s.maxGradeAt.toFixed(0)} m)` +
    ` | y ${s.minY.toFixed(0)}..${s.maxY.toFixed(0)}, up ${s.ascent.toFixed(0)} down ${s.descent.toFixed(0)}` +
    ` | width ${s.widthMin.toFixed(1)}..${s.widthMax.toFixed(1)} m` +
    ` | crossings ${s.crossings.length} | AI-profile time ${s.estTime.toFixed(1)} s, avg ${(s.raceLength / s.estTime * 3.6).toFixed(0)} km/h` +
    ` | corners <30 m: ${s.tightCorners.length}`;
}
