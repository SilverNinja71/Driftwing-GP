// Venice critic: both routes per CITY.md, built with the CURRENT engine track.ts (+ EC1 humps hook)
// and the CURRENT src/world/placements.ts. Japan's two routes for comparison.
import { Track } from './src/world/track';
import * as P from './src/world/placements';
import { laguna, ponteLungo, HUMPS } from './src/cities/venice/vroutes';
import { naturalHeight, isWater } from './src/cities/venice/veniceRegion';
import { ROUTES as JR } from './src/cities/japan/routes';
const land: any = { height: naturalHeight, biome: () => 'x', trees: () => 0, noise: () => 0, seaLevel: 0, waters: [],
  waterAt: (x: number, z: number) => (isWater(x, z) ? 0 : null), fine: () => false, ground: () => {} };
const strip = (d: any) => { delete d.setPieces; delete d.lampZones; delete d.fillZones; return d; };
const L = (() => { const d: any = strip(laguna()); d.land = land;
  d.ramps = [{ s: 1261, kind: 'crest', flight: 80, style: 'stone' }];
  d.rings = [{ gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }, { s: 1291 }];
  d.crowds = [{ s: 0, side: -1, size: 1.5 }, { s: 10, side: 1, size: 0.8 }, { s: 1261, side: 0 }, { s: 1531, side: 1, size: 0.8 }, { s: 2000, side: 1, size: 1.2 }, { s: 2030, side: -1 }, { s: 2413, side: -1, size: 1.2 }];
  return d; })();
const S = (() => { const d: any = strip(ponteLungo()); d.land = land; delete d.startWing;
  d.humps = d.humps.map((h: any) => (h === HUMPS.sfide ? { ...h, at: [-656, -142] } : h));
  d.ramps = [{ s: 430, kind: 'kicker', style: 'planks' }, { s: 2420, kind: 'crest', style: 'stone' }];
  d.rings = [{ ramp: 0, t: 0.5 }, { s: 2444 }, { gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }];
  d.crowds = [{ s: 36, side: 1, size: 1.2 }, { s: 1052, side: 0 }, { s: 2216, side: -1, size: 0.8 }, { s: 2930, side: 1, size: 1.2 }, { s: 2957, side: -1 }, { s: 3342, side: -1, size: 1.2 }, { s: 3444, side: -1, size: 1.5 }];
  return d; })();
const spans: Record<string, [number, number][]> = {
  'venice-laguna': [[128, 148], [768, 788], [1233, 1301], [1621, 1641], [1887, 1907], [2213, 2281]],
  'venice-ponte': [[204, 1058], [2408, 2428], [2548, 2568], [2816, 2834], [3142, 3210]] };
const f1 = (v: number) => v.toFixed(1);
function stats(name: string, t: Track) {
  const ds = t.ds, n = t.raceEnd + 1;
  let minR = 1e9, minRs = 0, maxG = 0, maxGs = 0, lap = 0; const tight: string[] = [];
  for (let i = 0; i < n; i++) {
    const r = 1 / Math.max(1e-6, Math.abs(t.curv[i])); if (r < minR) { minR = r; minRs = i * ds; }
    if (Math.abs(t.grade[i]) > maxG) { maxG = Math.abs(t.grade[i]); maxGs = i * ds; }
  }
  // corners: local minima of radius under 60 m
  for (let i = 1; i < n - 1; i++) { const r = 1 / Math.max(1e-6, Math.abs(t.curv[i]));
    if (r < 60 && r <= 1 / Math.max(1e-6, Math.abs(t.curv[i - 1])) && r <= 1 / Math.max(1e-6, Math.abs(t.curv[i + 1]))) tight.push(`${(i * ds).toFixed(0)}:${r.toFixed(0)}m/${(t.speed[i] * 3.6).toFixed(0)}kmh`); }
  const s0 = t.startIndex, s1 = t.closed ? t.startIndex + t.n : t.finishIndex;
  for (let i = s0; i < s1; i++) lap += ds / Math.max(1, t.speed[t.idx(i)]);
  let bridgeOut: string[] = []; let run = -1;
  const sp = spans[name] ?? [];
  for (let i = 0; i <= n; i++) { const b = i < n && t.bridge[i] !== 0;
    if (b && run < 0) run = i; if (!b && run >= 0) { const a = run * ds, e = (i - 1) * ds;
      if (!sp.some(([f, to]) => a >= f && e <= to)) bridgeOut.push(`${a.toFixed(0)}-${e.toFixed(0)}`); run = -1; } }
  const hw = Array.from(t.halfW.slice(0, n)); const minW = Math.min(...hw) * 2, maxW = Math.max(...hw) * 2;
  console.log(`${name}: n ${t.n} len ${(t.n * ds).toFixed(0)} raceEnd ${(t.raceEnd * ds).toFixed(0)} start ${(s0 * ds).toFixed(0)} finish ${(t.finishIndex * ds).toFixed(0)} | minR ${minR.toFixed(1)} @${minRs.toFixed(0)} | maxGrade ${(maxG * 100).toFixed(1)}% @${maxGs.toFixed(0)} | width ${minW.toFixed(1)}-${maxW.toFixed(1)} | est lap ${lap.toFixed(1)} s avg ${((s1 - s0) * ds / lap * 3.6).toFixed(0)} km/h`);
  console.log(`  tight corners (<60 m): ${tight.join(' ')}`);
  if (sp.length) console.log(`  bridge runs outside dressedSpans: ${bridgeOut.join(', ') || 'none'}`);
  for (const g of t.gates) console.log(`  gate lip (${g.start.map(f1).join(', ')}) target (${g.target.map(f1).join(', ')}) span ${g.span.toFixed(1)} apex ${g.apex.toFixed(2)} minSpeed ${g.minSpeed}`);
  if (t.def.ramps?.length || t.def.rings?.length) {
    console.log(`  validateRamps: ${P.validateRamps(t).join(' | ') || '[]'}`);
    console.log(`  validateRings: ${P.validateRings(t).join(' | ') || '[]'}`);
    console.log(`  rings: ${P.resolveRings(t).map((r) => r ? `(${f1(r.x)}, ${f1(r.y)}, ${f1(r.z)}) r ${r.r}` : 'null').join('; ')}`);
    console.log(`  flight zones: ${JSON.stringify(P.rampFlightZones(t.def))}`);
    for (const r of t.def.ramps ?? []) { const f = P.nominalFlight(t, r as any); console.log(`  ramp s ${(r as any).s}: start (${f.start.map(f1).join(', ')}) target (${f.target.map(f1).join(', ')}) apex ${f.apex.toFixed(1)}`); }
  }
  // humps: crest heights near each hump 'at'
  for (const h of (t.def as any).humps ?? []) { const i0 = t.nearestGlobal(h.at[0], h.at[1]); let top = -1e9, ti = i0;
    for (let k = -20; k <= 20; k++) { const j = t.idx(i0 + k); if (t.y[j] > top) { top = t.y[j]; ti = j; } }
    console.log(`  hump ${h.name}: top y ${top.toFixed(2)} at s ${(ti * ds).toFixed(0)} (${f1(t.x[ti])}, ${f1(t.z[ti])}), ${Math.hypot(t.x[ti] - h.at[0], t.z[ti] - h.at[1]).toFixed(1)} m from at`); }
}
stats('venice-laguna', new Track(L)); stats('venice-ponte', new Track(S));
for (const [id, mk] of Object.entries(JR)) stats(id, new Track(mk()));
