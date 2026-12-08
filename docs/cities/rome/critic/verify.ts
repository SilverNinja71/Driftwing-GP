// Critic's check: build both Rome routes with the REAL engine (src/world/track.ts and
// src/world/placements.ts on the lead's branch, read-only) and CITY.md §5's ramps, rings and zones.
// Run from the game folder: npx tsx <this file>
import { Track } from '/home/user/driftwing-gp/src/world/track';
import { validateRamps, validateRings, resolveRings, rampFlightZones, nominalFlight, rampSpots } from '/home/user/driftwing-gp/src/world/placements';
import { naturalHeight, inRiver } from '../scripts/romeRegion';
import { ROME_ROUTES } from '../scripts/romeRoutes';

const land: any = {
  height: naturalHeight, biome: () => 'x', trees: () => 0, noise: () => 0, seaLevel: null, waters: [],
  waterAt: (x: number, z: number) => (inRiver(x, z) ? 0 : null), fine: () => false, ground: () => {},
};
const CITY: Record<string, any> = {
  'rome-anello': {
    theme: 'fora', width: 13, barrier: 'stone', minY: 2.5, bridgeAbove: 14, checkpointSpacing: 320,
    barrierZones: [{ from: 1625, to: 2020, kind: 'wood' }, { from: 2585, to: 2765, kind: 'concrete' }],
    driftZones: [{ from: 690, to: 1070, name: 'a' }, { from: 1525, to: 1630, name: 'b' }, { from: 2850, to: 3000, name: 'c' }],
    ramps: [{ s: 180, kind: 'kicker', flight: 75, style: 'stone' }, { s: 1323, kind: 'kicker', flight: 90, style: 'planks' }, { s: 2263, kind: 'kicker', flight: 90, style: 'planks' }],
    rings: [{ gate: 0, t: 0.5 }, { ramp: 1, t: 0.667 }],
  },
  'rome-trionfi': {
    theme: 'circus', width: 13, barrier: 'stone', minY: 2.5, bridgeAbove: 14, checkpointSpacing: 380,
    barrierZones: [{ from: 0, to: 417, kind: 'wood' }, { from: 982, to: 1162, kind: 'concrete' }],
    driftZones: [{ from: 1247, to: 1397, name: 'c' }, { from: 2243, to: 2623, name: 'a' }],
    ramps: [{ s: 286, kind: 'kicker', flight: 75, style: 'stone' }, { s: 660, kind: 'kicker', flight: 90, style: 'planks' }],
    rings: [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }],
  },
};
const f1 = (v: number) => v.toFixed(1);
for (const id of ['rome-anello', 'rome-trionfi']) {
  const proto: any = ROME_ROUTES[id]();
  const def: any = { ...proto, ...CITY[id], city: 'rome', land };
  const t: any = new Track(def);
  const ds = t.ds;
  const s0 = t.sAt ? t.sAt(t.startIndex) : t.startIndex * ds;
  const raceLen = t.closed ? t.n * ds : (t.sAt ? t.sAt(t.finishIndex) : t.finishIndex * ds) - s0;
  let minR = 1e9, minRs = 0, maxG = 0, maxGs = 0, maxHalf = 0;
  for (let i = 0; i <= t.raceEnd; i++) {
    const r = 1 / Math.max(1e-6, Math.abs(t.curv[i]));
    if (r < minR) { minR = r; minRs = i * ds; }
    if (Math.abs(t.grade[i]) > maxG) { maxG = Math.abs(t.grade[i]); maxGs = i * ds; }
    maxHalf = Math.max(maxHalf, t.halfW[i]);
  }
  // a standing-start clock on the racing line's target speeds (the prototype's clock.ts rule)
  let s = s0, v = 0, time = 0;
  const end = s0 + raceLen;
  while (s < end && time < 400) { const i = t.idx(Math.round(s / ds)); v = Math.min(v + 6 * (1 - v / 80) * 0.05, t.speed[i]); s += v * 0.05; time += 0.05; }
  console.log(`\n== ${id}: n ${t.n}, ds ${ds}, start s ${s0.toFixed(0)}, race ${raceLen.toFixed(0)} m, lap clock ${time.toFixed(1)} s (no flights, no gate)`);
  console.log(`   min radius ${f1(minR)} m at s ${minRs.toFixed(0)}; max grade ${(maxG * 100).toFixed(1)} % at s ${maxGs.toFixed(0)}; widest halfW ${f1(maxHalf)}`);
  for (const g of t.gates) console.log(`   gate: kick ${(g.kickFrom * ds).toFixed(0)}, lip ${(g.launch * ds).toFixed(0)}, land ${(g.land * ds).toFixed(0)}, span ${g.span.toFixed(0)}, apex ${f1(g.apex)}, lip y ${f1(g.start[1])}, target y ${f1(g.target[1])}`);
  console.log(`   checkpoints: ${t.checkpoints.map((c: number) => (c * ds).toFixed(0)).join(', ')}`);
  console.log(`   valid default-kicker lips: ${rampSpots(t).map((r: any) => `${r.from.toFixed(0)}-${r.to.toFixed(0)}`).join(', ')}`);
  def.ramps.forEach((r: any, k: number) => {
    const nf: any = nominalFlight(t, r);
    console.log(`   ramp ${k} s ${r.s}: start (${nf.start.map(f1).join(', ')}) target (${nf.target.map(f1).join(', ')}) apex ${f1(nf.apex)} lip speed ${(t.speed[t.idx(Math.round(r.s / ds))] * 3.6).toFixed(0)} km/h`);
  });
  console.log(`   flight zones: ${rampFlightZones(def).map((z: any) => `${z.from}-${z.to}`).join(', ')}`);
  const rp = validateRamps(t); console.log(`   validateRamps: ${rp.length ? rp.join(' | ') : 'clean'}`);
  resolveRings(t).forEach((p: any, k: number) => console.log(`   ring ${k}: ${p ? `(${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)})` : 'null'}`));
  const rr = validateRings(t); console.log(`   validateRings: ${rr.length ? rr.join(' | ') : 'clean'}`);
  // slowest corners on the racing line (km/h), one per 150 m window
  const slow: string[] = [];
  for (let a = 0; a < raceLen; a += 150) {
    let mv = 1e9, ms = 0;
    for (let q = a; q < Math.min(raceLen, a + 150); q += ds) { const i = t.idx(Math.round((s0 + q) / ds)); if (t.speed[i] < mv) { mv = t.speed[i]; ms = s0 + q; } }
    if (mv * 3.6 < 110) slow.push(`${ms.toFixed(0)}:${(mv * 3.6).toFixed(0)}`);
  }
  console.log(`   corners under 110 km/h (s:km/h): ${slow.join(' ')}`);
}
