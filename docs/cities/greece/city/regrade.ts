// Regrade both routes to at most 10 % by pinning control-point heights (plan unchanged, so every s
// value stays). Target = the optimal L-infinity G-Lipschitz fit (U+L)/2 of today's road profile.
// Read-only on the game. usage: tsx regrade.ts [G]
import { PLATFORMS, naturalHeight } from '../tools/greece-region';
PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 };
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track, glideShape } from '../tools/track-gr';
import { validateRamps, validateRings, resolveRings, rampFlightZones, nominalFlight, type RampSite, type RingSite } from '../gp/placements';
const PL: Record<string, { ramps: RampSite[]; rings: RingSite[] }> = {
  'greece-helios': { ramps: [{ s: 470, kind: 'kicker', len: 14, h: 1.4, style: 'stone' }, { s: 2410, kind: 'kicker', len: 16, h: 1.6, style: 'stone' }], rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }] },
  'greece-akropolis': { ramps: [{ s: 1982, kind: 'kicker', len: 14, h: 1.3, style: 'planks' }], rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.55 }] },
};
const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);
const G0 = Number(process.argv[2] ?? 0.094);
function mk(id: string, pins?: Map<number, number>) {
  const def: any = GREECE_ROUTES[id]();
  def.ramps = PL[id].ramps; def.rings = PL[id].rings; def.crowds = [];
  if (pins) def.points = def.points.map((p: any, k: number) => (pins.has(k) ? { x: p.x, z: p.z, y: pins.get(k) } : p));
  return { def, t: new Track(def as never) as any };
}
function maxGrade(t: any) { let g = 0, gs = 0, over = 0; const end = t.closed ? t.n : t.raceEnd + 1; for (let i = 0; i < end; i++) { const a = Math.abs(t.grade[i]); if (a > g) { g = a; gs = i * t.ds; } if (a > 0.1) over += t.ds; } return { g, gs, over }; }
function bridges(t: any) { const out: string[] = []; let b0 = -1; for (let i = 0; i <= t.n; i++) { const on = i < t.n && t.bridge[i]; if (on && b0 < 0) b0 = i; if (!on && b0 >= 0) { out.push(`${f1(b0 * t.ds)}..${f1((i - 1) * t.ds)}`); b0 = -1; } } return out.join(', ') || 'none'; }
for (const id of Object.keys(GREECE_ROUTES)) {
  const { def, t: t0 } = mk(id);
  const N = t0.closed ? t0.n : t0.raceEnd + 1, ds = t0.ds, Lt = t0.n * ds;
  const y0 = Array.from(t0.y.slice(0, N)) as number[];
  let G = G0, best: any = null;
  for (let iter = 0; iter < 8; iter++) {
    const U = new Float64Array(N), L = new Float64Array(N);
    for (let i = 0; i < N; i++) { let u = Infinity, l = -Infinity; for (let j = 0; j < N; j++) { let d = Math.abs(i - j) * ds; if (t0.closed) d = Math.min(d, Lt - d); u = Math.min(u, y0[j] + G * d); l = Math.max(l, y0[j] - G * d); } U[i] = u; L[i] = l; }
    const dev = (i: number) => (U[i] + L[i]) / 2 - y0[i];
    // control points: their s on t0
    const pins = new Map<number, number>();
    def.points.forEach((p: any, k: number) => {
      const i = t0.nearestGlobal(p.x, p.z); if (i < 0 || i >= N) return;
      let mx = 0; for (let o = -40; o <= 40; o++) { const j = t0.closed ? (i + o + N) % N : i + o; if (j >= 0 && j < N) mx = Math.max(mx, Math.abs(dev(j))); }
      if (mx > 0.05) pins.set(k, Math.max(naturalHeight(p.x, p.z), def.minY ?? 2.5) + dev(i));
    });
    const { t: t1 } = mk(id, pins);
    const mg = maxGrade(t1);
    best = { G, pins, t1, mg, dev, U, L };
    console.log(`${id} G ${G.toFixed(3)}: pinned ${pins.size} points, max grade ${(mg.g * 100).toFixed(2)} % at s ${f1(mg.gs)}, over 10 %: ${mg.over.toFixed(0)} m`);
    if (mg.g <= 0.0995) break;
    G -= 0.004;
  }
  const { pins, t1, dev } = best;
  const m0 = maxGrade(t0);
  console.log(`  before: max ${(m0.g * 100).toFixed(2)} % at ${f1(m0.gs)}, over 10 %: ${m0.over.toFixed(0)} m; bridges ${bridges(t0)} -> ${bridges(t1)}`);
  // deviation windows: max cut (road below old road) and fill
  let w0 = -1, wmin = 0, wmax = 0, wa = 0, wb = 0;
  for (let i = 0; i <= N; i++) {
    const d = i < N ? t1.y[i] - t0.y[i] : 0;
    if (Math.abs(d) > 0.3) { if (w0 < 0) { w0 = i; wmin = d; wmax = d; } wmin = Math.min(wmin, d); wmax = Math.max(wmax, d); }
    else if (w0 >= 0) { console.log(`  changed s ${f1(w0 * ds)}..${f1((i - 1) * ds)}: road ${f2(wmin)}..${f2(wmax)} m vs today`); w0 = -1; }
  }
  // road vs natural ground (cut/fill) in changed stretches
  let cut = 0, cutS = 0, fill = 0, fillS = 0;
  for (let i = 0; i < N; i++) { if (Math.abs(t1.y[i] - t0.y[i]) < 0.3) continue; const nat = naturalHeight(t1.x[i], t1.z[i]); const d = t1.y[i] - nat; if (-d > cut) { cut = -d; cutS = i * ds; } if (d > fill) { fill = d; fillS = i * ds; } }
  console.log(`  deepest cut ${f1(cut)} m at s ${f1(cutS)}; highest fill ${f1(fill)} m at s ${f1(fillS)}`);
  console.log('  pins (k: x, z, y):', [...pins.entries()].map(([k, y]: any) => `${k}:(${def.points[k].x}, ${def.points[k].z}, ${f1(y)})`).join(' '));
  for (const g of t1.gates) console.log(`  glide (${g.start.map(f1).join(', ')}) -> (${g.target.map(f1).join(', ')}) apex ${f2(g.apex)} span ${f1(Math.hypot(g.target[0] - g.start[0], g.target[2] - g.start[2]))} drop ${f1(g.start[1] - g.target[1])} lip s ${f1(t1.sAt(g.launch))} land s ${f1(t1.sAt(g.land))}`);
  for (const g of t0.gates) console.log(`  (was) glide (${g.start.map(f1).join(', ')}) -> (${g.target.map(f1).join(', ')}) apex ${f2(g.apex)} lip s ${f1(t0.sAt(g.launch))} land s ${f1(t0.sAt(g.land))}`);
  const rp = validateRamps(t1), rg = validateRings(t1);
  console.log(`  validateRamps: ${rp.length ? rp.join('; ') : 'OK'}; validateRings: ${rg.length ? rg.join('; ') : 'OK'}`);
  PL[id].ramps.forEach((r, k) => { const f = nominalFlight(t1, r); console.log(`  ramp ${k} s ${r.s}: lip (${f.start.map(f1)}) lands (${f.target.map(f1)}) apex ${f1(f.apex)}`); });
  resolveRings(t1).forEach((q: any, k: number) => console.log(`  ring ${k}: ${q ? `(${f1(q.x)}, ${f1(q.y)}, ${f1(q.z)})` : 'unplaced'}`));
  console.log('  flight zones:', rampFlightZones(t1.def).map((z: any) => `${f1(z.from)}..${f1(z.to)}`).join(', '));
  const list = id === 'greece-helios' ? [36, 470, 560, 640, 700, 880, 1100, 1154, 1300, 1438, 1500, 1690, 2100, 2222, 2311, 2410, 2664, 3052, 3150, 3250] : [0, 220, 278, 408, 560, 672, 820, 900, 946, 978, 1030, 1088, 1138, 1282, 1420, 1760, 1982, 2100];
  for (const s of list) { const i = Math.round(s / ds) % t1.n; console.log(`  s ${s}: y ${f1(t1.y[i])} (was ${f1(t0.y[i])}) nat ${f1(naturalHeight(t1.x[i], t1.z[i]))} grade ${(t1.grade[i] * 100).toFixed(1)} % halfW ${f2(t1.halfW[i])}`); }
  (globalThis as any)['T_' + id] = t1;
}
// the Lion Leap band on the regraded circuit
const tA: any = (globalThis as any)['T_greece-akropolis']; const gA = tA.gates[0];
let row = 'Lion band (t: line-ground centre/min over +-12.6 m):';
for (let t = 0.15; t < 0.92; t += 0.05) {
  const dx = gA.target[0] - gA.start[0], dz = gA.target[2] - gA.start[2], Ln = Math.hypot(dx, dz), nx = -dz / Ln, nz = dx / Ln;
  const x = gA.start[0] + dx * t, z = gA.start[2] + dz * t, y = gA.start[1] + (gA.target[1] - gA.start[1]) * t + gA.apex * glideShape(t);
  let mn = 1e9; for (let o = -12.6; o <= 12.6; o += 2.1) mn = Math.min(mn, y - tA.terrainHeight(x + nx * o, z + nz * o));
  row += ` ${t.toFixed(2)}:${f1(y - tA.terrainHeight(x, z))}/${f1(mn)}`;
}
console.log(row);
