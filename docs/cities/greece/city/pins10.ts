// CITY.md D1: hand-placed control-point heights that keep both routes at or under 10 %. Plan view
// unchanged, so every s stays. usage: tsx pins10.ts [variant]
import { PLATFORMS, naturalHeight } from '../tools/greece-region';
PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 };
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track, glideShape } from '../tools/track-gr';
import { validateRamps, validateRings, resolveRings, rampFlightZones, nominalFlight, type RampSite, type RingSite } from '../gp/placements';
const PL: Record<string, { ramps: RampSite[]; rings: RingSite[] }> = {
  'greece-helios': { ramps: [{ s: 470, kind: 'kicker', len: 14, h: 1.4, style: 'stone' }, { s: 2410, kind: 'kicker', len: 16, h: 1.6, style: 'stone' }], rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }] },
  'greece-akropolis': { ramps: [{ s: 1982, kind: 'kicker', len: 14, h: 1.3, style: 'planks' }], rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.55 }] },
};
const v = process.argv[2] ?? 'a';
const line = (s0: number, y0: number, g: number) => (s: number) => y0 + g * (s - s0);
// control-point index -> pinned y
export function pinsFor(id: string, variant = v): Map<number, number> {
  const m = new Map<number, number>();
  const S_H = [0, 30, 110, 186, 256, 322, 384, 448, 514, 576, 640, 708, 774, 838, 900, 974, 1048, 1122, 1138, 1154, 1168, 1184, 1258, 1332, 1406, 1422, 1438, 1452, 1468, 1542, 1616, 1690, 1740];
  const S_A = [0, 80, 156, 222, 276, 344, 414, 468, 504, 542, 584, 632, 672, 738, 808, 878, 930, 948, 966, 994, 1026, 1062, 1106, 1148, 1184];
  if (variant === 'c' || variant === 'd') {
    if (id === 'greece-helios') {
      const H: Record<number, number> = variant === 'c'
        ? { 10: 6.0, 11: 4.2, 13: 10.6, 14: 11.6, 32: 85.4, 45: 97.6, 47: 94.3, 63: 68.6, 64: 65.2 }
        : { 10: 6.0, 11: 4.6, 12: 9.2, 13: 10.8, 14: 12.0, 32: 85.6, 45: 97.6, 47: 94.3, 63: 68.6, 64: 64.6 };
      for (const [k, y] of Object.entries(H)) m.set(Number(k), y);
      const y14 = H[14], y31 = variant === 'c' ? 81.7 : 81.9;
      const L = line(900, y14, (y31 - y14) / (1690 - 900));
      for (let k = 15; k <= 31; k++) m.set(k, Math.round(L(S_H[k]) * 10) / 10);
    } else {
      m.set(4, variant === 'c' ? 13.0 : 13.2); m.set(5, variant === 'c' ? 19.2 : 19.4); m.set(6, variant === 'c' ? 25.6 : 25.6);
      const L = line(948, 57.1, -0.09);
      for (let k = 18; k <= 24; k++) m.set(k, Math.round(L(S_A[k]) * 10) / 10);
    }
    return m;
  }
  if (id === 'greece-helios') {
    m.set(10, 6.0); // the beach road on a sea wall: the quay drop eases from -11.7 % to -7 %
    const top = variant === 'b' ? 31 : 32; const y1 = variant === 'b' ? 84.4 : 86.5;
    const L = line(900, 9.4, (y1 - 9.4) / (S_H[top] - 900));
    for (let k = 15; k < top; k++) m.set(k, Math.round(L(S_H[k]) * 10) / 10);
    m.set(64, 66.6); // the cape: the finish dip eases from -14.3 % to -6.4 %
  } else {
    m.set(4, 12.4); m.set(5, 18.8); m.set(6, 25.4); // the Agora corner on a 3 m terrace; the climb at 9.4 %
    const L = line(948, 57.1, -0.09);
    for (let k = 18; k <= 24; k++) m.set(k, Math.round(L(S_A[k]) * 10) / 10);
  }
  return m;
}
const f1 = (x: number) => x.toFixed(1), f2 = (x: number) => x.toFixed(2);
function mk(id: string, pins?: Map<number, number>) {
  const def: any = GREECE_ROUTES[id]();
  def.ramps = PL[id].ramps; def.rings = PL[id].rings; def.crowds = [];
  if (pins) def.points = def.points.map((p: any, k: number) => (pins.has(k) ? { x: p.x, z: p.z, y: pins.get(k) } : p));
  return { def, t: new Track(def as never) as any };
}
function grades(t: any) { let g = 0, gs = 0, over = 0; const list: string[] = []; const end = t.closed ? t.n : t.raceEnd + 1; let w = -1; for (let i = 0; i <= end; i++) { const a = i < end ? Math.abs(t.grade[i]) : 0; if (i < end && a > g) { g = a; gs = i * t.ds; } if (a > 0.1) { over += t.ds; if (w < 0) w = i; } else if (w >= 0) { list.push(`${f1(w * t.ds)}..${f1((i - 1) * t.ds)}`); w = -1; } } return { g, gs, over, list }; }
function bridges(t: any) { const out: string[] = []; let b0 = -1; for (let i = 0; i <= t.n; i++) { const on = i < t.n && t.bridge[i]; if (on && b0 < 0) b0 = i; if (!on && b0 >= 0) { out.push(`${f1(b0 * t.ds)}..${f1((i - 1) * t.ds)}`); b0 = -1; } } return out.join(', ') || 'none'; }
if (import.meta.url.endsWith(process.argv[1]?.split('/').pop() ?? '')) for (const id of Object.keys(GREECE_ROUTES)) {
  const { t: t0 } = mk(id); const pins = pinsFor(id); const { t: t1 } = mk(id, pins);
  const N = t0.closed ? t0.n : t0.raceEnd + 1, ds = t0.ds;
  const g0 = grades(t0), g1 = grades(t1);
  console.log(`\n== ${id} (variant ${v}) ==\n  max grade ${(g0.g * 100).toFixed(2)} % -> ${(g1.g * 100).toFixed(2)} % at s ${f1(g1.gs)}; over 10 %: ${g0.over.toFixed(0)} -> ${g1.over.toFixed(0)} m ${g1.list.join(' ')}`);
  let up = 0, upS = 0; for (let i = 0; i < N; i++) { const a = t1.grade[i]; if (Math.abs(a) > Math.abs(up)) { up = a; upS = i * ds; } }
  let mxUp = -1, mxDn = 1, su = 0, sd = 0; for (let i = 0; i < N; i++) { if (t1.grade[i] > mxUp) { mxUp = t1.grade[i]; su = i * ds; } if (t1.grade[i] < mxDn) { mxDn = t1.grade[i]; sd = i * ds; } }
  console.log(`  steepest up ${(mxUp * 100).toFixed(2)} % at ${f1(su)}, down ${(mxDn * 100).toFixed(2)} % at ${f1(sd)}; bridges ${bridges(t0)} -> ${bridges(t1)}`);
  let w0 = -1, wmin = 0, wmax = 0;
  for (let i = 0; i <= N; i++) { const d = i < N ? t1.y[i] - t0.y[i] : 0; if (Math.abs(d) > 0.3) { if (w0 < 0) { w0 = i; wmin = d; wmax = d; } wmin = Math.min(wmin, d); wmax = Math.max(wmax, d); } else if (w0 >= 0) { console.log(`  road changed s ${f1(w0 * ds)}..${f1((i - 1) * ds)}: ${f2(wmin)}..${f2(wmax)} m`); w0 = -1; } }
  let cut = 0, cutS = 0, fill = 0, fillS = 0; for (let i = 0; i < N; i++) { if (Math.abs(t1.y[i] - t0.y[i]) < 0.3 || t1.bridge[i]) continue; const d = t1.y[i] - naturalHeight(t1.x[i], t1.z[i]); if (-d > cut) { cut = -d; cutS = i * ds; } if (d > fill) { fill = d; fillS = i * ds; } }
  console.log(`  deepest cut ${f1(cut)} m at s ${f1(cutS)}; highest fill (not bridge) ${f1(fill)} m at s ${f1(fillS)}`);
  console.log('  pins:', [...pins.entries()].map(([k, y]) => `${k}:${y}`).join(' '));
  for (const [a, b] of [[t0, 'was'], [t1, 'now']] as const) for (const g of (a as any).gates) console.log(`  glide ${b}: (${g.start.map(f1).join(', ')}) -> (${g.target.map(f1).join(', ')}) apex ${f2(g.apex)} span ${f1(Math.hypot(g.target[0] - g.start[0], g.target[2] - g.start[2]))} drop ${f1(g.start[1] - g.target[1])} lip s ${f1(a.sAt(g.launch))} land s ${f1(a.sAt(g.land))}`);
  const rp = validateRamps(t1), rg = validateRings(t1);
  console.log(`  validateRamps: ${rp.length ? rp.join('; ') : 'OK'}; validateRings: ${rg.length ? rg.join('; ') : 'OK'}`);
  PL[id].ramps.forEach((r, k) => { const f = nominalFlight(t1, r); const f0 = nominalFlight(t0, r); console.log(`  ramp ${k} s ${r.s}: lip (${f.start.map(f1)}) lands (${f.target.map(f1)}) apex ${f1(f.apex)} [was lip (${f0.start.map(f1)}) lands (${f0.target.map(f1)})]`); });
  const r0 = resolveRings(t0); resolveRings(t1).forEach((q: any, k: number) => console.log(`  ring ${k}: (${f1(q.x)}, ${f1(q.y)}, ${f1(q.z)}) [was (${f1(r0[k]!.x)}, ${f1(r0[k]!.y)}, ${f1(r0[k]!.z)})]`));
  const list = id === 'greece-helios' ? [36, 470, 514, 560, 576, 600, 640, 700, 880, 900, 974, 1048, 1100, 1122, 1154, 1184, 1258, 1300, 1332, 1406, 1438, 1468, 1500, 1542, 1616, 1690, 1740, 1800, 2100, 2222, 2311, 2410, 2664, 3052, 3150, 3238, 3250, 3282] : [0, 220, 276, 300, 344, 414, 468, 560, 672, 820, 900, 946, 966, 978, 994, 1026, 1062, 1088, 1106, 1148, 1184, 1216, 1282, 1420, 1760, 1982, 2100];
  for (const s of list) { const i = Math.round(s / ds) % t1.n; console.log(`  s ${s}: y ${f1(t1.y[i])} (was ${f1(t0.y[i])}) nat ${f1(naturalHeight(t1.x[i], t1.z[i]))} grade ${(t1.grade[i] * 100).toFixed(1)} % (was ${(t0.grade[i] * 100).toFixed(1)}) halfW ${f2(t1.halfW[i])}${t1.bridge[i] ? ' bridge' : ''}`); }
  if (id === 'greece-akropolis') {
    const gA = t1.gates[0]; let row = '  Lion band (t: line-ground centre/min over +-12.6 m):';
    for (let tt = 0.15; tt < 0.92; tt += 0.05) {
      const dx = gA.target[0] - gA.start[0], dz = gA.target[2] - gA.start[2], Ln = Math.hypot(dx, dz), nx = -dz / Ln, nz = dx / Ln;
      const x = gA.start[0] + dx * tt, z = gA.start[2] + dz * tt, y = gA.start[1] + (gA.target[1] - gA.start[1]) * tt + gA.apex * glideShape(tt);
      let mn = 1e9; for (let o = -12.6; o <= 12.6; o += 2.1) mn = Math.min(mn, y - t1.terrainHeight(x + nx * o, z + nz * o));
      row += ` ${tt.toFixed(2)}:${f1(y - t1.terrainHeight(x, z))}/${f1(mn)}`;
    }
    console.log(row);
  }
  // arch checks: highest road within the span strip
  const arch = id === 'greece-helios' ? { x: -1100.5, z: -348.1, rot: 1.6991, half: 14.4, y: 109.9, clear: 8.6, name: 'kamara' } : { x: -85.3, z: -32.1, rot: -1.7461, half: 20.0, y: 49.6, clear: 15, name: 'propylaia' };
  const ux = Math.cos(arch.rot), uz = -Math.sin(arch.rot); let high = -Infinity;
  for (let i = 0; i < t1.n; i++) { const rx = t1.x[i] - arch.x, rz = t1.z[i] - arch.z; if (Math.abs(rx * ux + rz * uz) <= arch.half && Math.abs(rx * -uz + rz * ux) <= 2) high = Math.max(high, t1.y[i]); }
  console.log(`  ${arch.name}: highest road under it ${f1(high)}; ground-level y should follow the road`);
}
