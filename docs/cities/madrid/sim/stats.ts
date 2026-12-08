// Scratch analysis (not game code): geometry stats for a built Track.
import { Track } from './src/world/track';
import { naturalHeight } from './src/world/heightHook';

export interface Stats {
  id: string; closed: boolean; length: number; ctrl: number; width: number;
  minR: number; minRat: number; minLineR: number; tightCorners: string;
  maxGrade: number; maxGradeAt: number; maxGrade50: number; climb: number; descent: number; yMin: number; yMax: number;
  bridges: number; selfX: string; gates: string; checkpoints: number; vmin: number; vmean: number;
}

export function stats(id: string, t: Track): Stats {
  const n = t.raceEnd + 1;
  let minR = Infinity, minRat = 0, minLineR = Infinity, maxG = 0, maxGAt = 0, climb = 0, desc = 0, yMin = Infinity, yMax = -Infinity;
  for (let i = 0; i < n; i++) {
    const r = 1 / Math.max(Math.abs(t.curv[i]), 1e-6);
    if (r < minR) { minR = r; minRat = i * t.ds; }
    const lr = 1 / Math.max(Math.abs(t.lineCurv[i]), 1e-6);
    if (lr < minLineR) minLineR = lr;
    if (Math.abs(t.grade[i]) > maxG) { maxG = Math.abs(t.grade[i]); maxGAt = i * t.ds; }
    yMin = Math.min(yMin, t.y[i]); yMax = Math.max(yMax, t.y[i]);
    if (i > 0) { const d = t.y[i] - t.y[i - 1]; if (d > 0) climb += d; else desc -= d; }
  }
  // sustained grade over 50 m
  const w = Math.round(50 / t.ds);
  let g50 = 0;
  for (let i = 0; i + w < n; i++) g50 = Math.max(g50, Math.abs(t.y[i + w] - t.y[i]) / (w * t.ds));
  // corners: local curvature maxima above 1/120 m
  const corners: string[] = [];
  let i = 0;
  while (i < n) {
    if (Math.abs(t.curv[i]) > 1 / 120) {
      let j = i, best = i;
      while (j < n && Math.abs(t.curv[j]) > 1 / 120 && Math.sign(t.curv[j]) === Math.sign(t.curv[i])) { if (Math.abs(t.curv[j]) > Math.abs(t.curv[best])) best = j; j++; }
      const turn = Array.from({ length: j - i }, (_, k) => t.curv[i + k] * t.ds).reduce((a, b) => a + b, 0);
      corners.push(`${(best * t.ds).toFixed(0)}m:R${(1 / Math.abs(t.curv[best])).toFixed(0)}${t.curv[best] > 0 ? 'R' : 'L'}(${(turn * 57.3).toFixed(0)}deg,${(t.speed[best] * 3.6).toFixed(0)}kph)`);
      i = j;
    } else i++;
  }
  // self-intersection: samples far apart along the road whose corridors overlap at a similar height
  let selfX = 'none';
  const hits: string[] = [];
  for (let a = 0; a < n; a += 2) {
    for (let b = a + 40; b < n; b += 2) {
      if (t.closed && n - (b - a) < 40) continue;
      const d = Math.hypot(t.x[a] - t.x[b], t.z[a] - t.z[b]);
      const need = t.halfW[a] + t.halfW[b] + 2 * t.shoulder + 1;
      if (d < need) {
        const dy = Math.abs(t.y[a] - t.y[b]);
        hits.push(`${(a * t.ds).toFixed(0)}~${(b * t.ds).toFixed(0)} d=${d.toFixed(1)} dy=${dy.toFixed(1)}`);
        b += 60;
      }
    }
  }
  if (hits.length) selfX = hits.slice(0, 6).join('; ') + (hits.length > 6 ? ` (+${hits.length - 6})` : '');
  let bridges = 0;
  for (let k = 0; k < n; k++) if (t.bridge[k]) bridges++;
  const gates = t.gates.map((g) => `span ${g.span.toFixed(0)} apex ${g.apex.toFixed(1)} road ${(t.forward(g.launch, g.land) * t.ds).toFixed(0)} lip y ${g.start[1].toFixed(1)} land y ${g.target[1].toFixed(1)} side ${g.side}`).join(' | ') || 'none';
  let vsum = 0, vmin = Infinity;
  for (let k = 0; k < n; k++) { vsum += t.speed[k]; vmin = Math.min(vmin, t.speed[k]); }
  return {
    id, closed: t.closed, length: t.length, ctrl: t.def.points.length, width: t.def.width ?? 13,
    minR, minRat, minLineR, tightCorners: corners.join(' '),
    maxGrade: maxG, maxGradeAt: maxGAt, maxGrade50: g50, climb, descent: desc, yMin, yMax, bridges: bridges * t.ds, selfX, gates,
    checkpoints: t.checkpoints.length, vmin: vmin * 3.6, vmean: (vsum / n) * 3.6,
  };
}

export function print(s: Stats) {
  console.log(`${s.id.padEnd(12)} ${s.closed ? 'circuit' : 'sprint '} len ${s.length.toFixed(0).padStart(5)} m, ctrl ${s.ctrl}, width ${s.width}, minR ${s.minR.toFixed(1)} m @${s.minRat.toFixed(0)} (line ${s.minLineR.toFixed(1)}), maxGrade ${(s.maxGrade * 100).toFixed(1)}% @${s.maxGradeAt.toFixed(0)} (50m ${(s.maxGrade50 * 100).toFixed(1)}%), climb ${s.climb.toFixed(0)} desc ${s.descent.toFixed(0)}, y ${s.yMin.toFixed(1)}..${s.yMax.toFixed(1)}, bridge ${s.bridges.toFixed(0)} m, cps ${s.checkpoints}, profile v min ${s.vmin.toFixed(0)} mean ${s.vmean.toFixed(0)} km/h`);
  console.log(`   gates: ${s.gates}`);
  console.log(`   self-intersections: ${s.selfX}`);
  console.log(`   corners (R<120): ${s.tightCorners}`);
}

export { naturalHeight };
