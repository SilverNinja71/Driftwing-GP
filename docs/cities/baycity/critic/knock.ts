// The critic's Lantern (width 12.5, Hydrangea Bends' cores at 0.4 of the legs' fall) against everything section 5.4
// pins and the check entries it moves: route numbers, heights, bridge samples, the gate, placements, checkpoints, and
// check-world's corridor and arch rules (replicated from scripts/check-world.ts) for every Lantern entry of 7.6,
// Painted Row's fronts and the Leap's boom posts. Also the as-designed route (width 11.5, cores as legs) for comparison.
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx knock.ts
import { Track, type RouteDef } from '/home/user/driftwing-gp/src/world/track.ts';
import { validateRamps, validateRings, resolveRings, rampFlightZones } from '/home/user/driftwing-gp/src/world/placements.ts';
import { engineFields, lantern } from './bay.ts';
import { lanternCircuit, setCoreShare } from './bayRoutesFlat.ts';

const f1 = (v: number) => v.toFixed(1), f2 = (v: number) => v.toFixed(2);

function roadGap(t: Track, x: number, z: number, radius: number, wall = 0) {   // check-world's roadGap
  const n = t.n, segs = t.closed ? n : n - 1;
  let best = Infinity, at = 0;
  for (let i = 0; i < segs; i++) {
    const j = (i + 1) % n, ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
    let u = l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0; u = Math.max(0, Math.min(1, u));
    const d = Math.hypot(x - (ax + dx * u), z - (az + dz * u));
    const edge = t.halfW[i] * (1 - u) + t.halfW[j] * u + (t as any).shoulder + wall;
    if (d - edge - radius < best) { best = d - edge - radius; at = i; }
  }
  return { gap: best, s: t.sAt(at) };
}

function report(label: string, def: RouteDef) {
  const t = new Track(def);
  console.log(`\n== ${label}`);
  let rMin = Infinity, rAt = 0, gMax = 0, gAt = 0;
  for (let i = 0; i < t.n; i++) {
    const r = 1 / Math.max(1e-6, Math.abs(t.curv[i])); if (r < rMin) { rMin = r; rAt = t.sAt(i); }
    if (Math.abs(t.grade[i]) > gMax) { gMax = Math.abs(t.grade[i]); gAt = t.sAt(i); }
  }
  const spans: string[] = []; let from = -1;
  for (let i = 0; i <= t.n; i++) {
    const b = i < t.n && t.bridge[i] === 1;
    if (b && from < 0) from = i; if (!b && from >= 0) { spans.push(`${t.sAt(from).toFixed(0)}-${t.sAt(i - 1).toFixed(0)}`); from = -1; }
  }
  console.log(`  lap ${f1(t.length)} m; smallest radius ${f1(rMin)} m at s ${rAt.toFixed(0)}; steepest ${f1(gMax * 100)} % at s ${gAt.toFixed(0)}; bridge samples ${spans.join(', ')}`);
  const pins = [0, 1348, 2193, 2591, 2701, 2801, 2919].map((s) => `${s}: ${f1(t.y[Math.round(s / t.ds) % t.n])}`);
  console.log(`  heights ${pins.join(', ')}`);
  for (const g of t.gates as any[]) console.log(`  gate lip s ${f1(t.sAt(g.launch))} -> ${f1(t.sAt(g.land))}, apex ${f2(g.apex)}`);
  console.log(`  validateRamps + validateRings: ${JSON.stringify([...validateRamps(t), ...validateRings(t)])}`);
  console.log(`  rings ${resolveRings(t).map((p: any) => (p ? `(${f1(p.x)}, ${f1(p.y)}, ${f1(p.z)})` : 'null')).join(' ')}; flight zones ${rampFlightZones(def).map((z) => `${z.from}-${z.to}`).join(', ')}`);
  const cps: number[] = []; const sp = def.checkpointSpacing ?? 300;
  for (let s = sp; s < t.length - 1; s += sp) cps.push(s);
  const bad = cps.filter((s) => (def.ramps ?? []).some((r: any) => s >= r.s - 6 && s <= r.s + 76));
  console.log(`  checkpoints in a ramp window: ${bad.length ? bad.join(', ') : 'none'}`);
  // halfW where the knock-ons stand
  const hwAt = (x: number, z: number) => t.halfW[t.nearestGlobal(x, z)];
  console.log(`  half-width at the Leap ${f2(hwAt(-300, -605))}, the canal frame ${f2(hwAt(-443, -605))}, Painted Row ${f2(hwAt(20, -80))}`);
  // the 7.6 entries Lantern carries: plain props need 4 m beyond the corridor; arches 2.5 m beyond the wall line
  const plain: [string, number, number, number][] = [
    ['operator-house NE', -282, -622, 3.6], ['operator-house SW', -318, -588, 3.6], ['rotunda', -605, -470, 21.5],
    ['campanile', 130, -655, 10.3], ['turntable', 300, -632, 6], ['gatehouse', -195, -40, 4.2], ['lantern', 300, -20, 2.3],
    ['lookout', 650, -330, 8],
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => [`painted-row ${k} at z -98`, -14.5 + 11 * k, -98, 5.5] as [string, number, number, number]),
    ...[0, 1, 2, 3, 4, 5, 6].map((k) => [`painted-row ${k} at z -98.5`, -14.5 + 11 * k, -98.5, 5.5] as [string, number, number, number]),
  ];
  const worst = new Map<string, string>();
  for (const [n, x, z, r] of plain) {
    const g = roadGap(t, x, z, r);
    const key = n.replace(/ \d at/, ' at');
    const prev = worst.get(key);
    if (!prev || g.gap < Number(prev.split(' ')[0])) worst.set(key, `${f2(g.gap)} m (s ${g.s.toFixed(0)})`);
  }
  console.log(`  plain entries, gap beyond the corridor (needs 4): ${[...worst.entries()].map(([k, v]) => `${k} ${v}`).join('; ')}`);
  for (const half of [12.1, 12.35]) {
    const ws = [-1, 1].map((sd) => roadGap(t, -443, -605 + half * sd, 0.5, 0.4).gap);   // rot pi/2: the span runs along z
    console.log(`  canal frame half ${half}: posts ${ws.map(f2).join(' / ')} m beyond the wall line (needs 2.5)`);
  }
  for (const zf of [-92.4, -92.9]) {
    let w = Infinity; for (let x = -20; x <= 57; x += 0.5) w = Math.min(w, roadGap(t, x, zf, 0).gap);
    console.log(`  Painted Row's fronts at z ${zf}: ${f2(w)} m beyond the corridor (needs 4)`);
  }
  let b = Infinity; for (const x of [-311, -289]) for (const sd of [-1, 1]) b = Math.min(b, roadGap(t, x, -605 + 12.9 * sd, 0.15).gap);
  console.log(`  the Leap's boom posts at +-12.9 (r 0.15): ${f2(b)} m beyond the corridor (needs 4)`);
}

engineFields(true);
report('as designed: width 11.5, routes.json heights', lantern({ gradeBrake: false }));
report('as designed, final placements', lantern({ gradeBrake: false }, true));
setCoreShare(0.4);
const pts = lanternCircuit().points;
report('critic: width 12.5, cores at 0.4', lantern({ points: pts, width: 12.5, gradeBrake: false }));
report('critic: width 12.5, cores at 0.4, final placements', lantern({ points: pts, width: 12.5, gradeBrake: false }, true));
engineFields(false);
