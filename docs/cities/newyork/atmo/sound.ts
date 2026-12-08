// Where the sound changes along both routes: windows under the El and under the bridge decks (echo),
// the bridge's expansion joints (x = 400, 215, -215, -300 on the deck), the closest passes to the fireboat
// and the bascule bell, the steam vents' hiss windows (25 m), and the one-off cues (the ferry's horn,
// the Cedar Lane cabs, Lumen Square's bass). Positions only; the levels are in ATMOSPHERE.md section 10.
import { Track } from '../scripts/nyTrack';
import { buildRainlight, buildLumen } from '../scripts/nycRoutes';
const routes: [string, Track][] = [['sprint', new Track(buildRainlight().def)], ['circuit', new Track(buildLumen().def)]];
// rain shelters (ATMOSPHERE 7.1): x0, x1, z0, z1, top
const roofs: [string, number, number, number, number, number][] = [
  ['El', -657, -623, -1700, 1150, 10.7], ['Granite deck over the Quay', 215, 400, -12, 12, 24],
  ['Manhattan approach', -520, -300, -12, 12, 20], ['El station', -648, -632, -270, -210, 18],
];
const vents: [string, number, number, number][] = [
  ['#1 grid', 530.0, 5.4, -477.5], ['#2 Ropewalk', 490.0, 5.4, -483.0], ['#3 Ropewalk', 370.0, 5.1, -477.0],
  ['#4 Dock St', 332.4, 5.0, 146.5], ['#5 the Jog', 431.2, 5.0, 152.4], ['#6 Jog end', 480.7, 5.3, 203.2],
  ['#7 Lantern Av', -1003.0, 5.8, 152.0], ['#8 Clock St', -785.9, 5.8, 297.0], ['#9 Iron Av', -642.5, 5.5, 416.0],
  ['#10 Iron Av', -637.5, 5.5, 546.0], ['#11 Lumen Sq', -826.0, 5.5, -4.0], ['#12 Lumen Sq', -910.0, 5.5, 4.0],
  ['#13 Steam Ring', -521.9, 5.4, 646.6],
];
const spots: [string, number, number, number, number][] = [
  ['fireboat', 0, 0, 260, 400], ['bascule bell', 536, 4, 200, 120],
];
const runs = (t: Track, f: (i: number) => boolean) => {
  const out: [number, number][] = []; let a = -1;
  for (let i = 0; i < t.x.length; i++) {
    const on = f(i);
    if (on && a < 0) a = i;
    if (!on && a >= 0) { out.push([a * t.ds, (i - 1) * t.ds]); a = -1; }
  }
  if (a >= 0) out.push([a * t.ds, (t.x.length - 1) * t.ds]);
  return out.map(([p, q]) => `${p.toFixed(0)}-${q.toFixed(0)}`).join(', ') || 'none';
};
for (const [name, t] of routes) {
  console.log(`\n== ${name}, ${t.length.toFixed(0)} m, ds ${t.ds}`);
  for (const [n, x0, x1, z0, z1, top] of roofs)
    console.log(`under ${n.padEnd(28)}: ${runs(t, i => t.x[i] > x0 && t.x[i] < x1 && t.z[i] > z0 && t.z[i] < z1 && t.y[i] < top - 2)}`);
  console.log(`bridge flag                     : ${runs(t, i => t.bridge[i] > 0)}`);
  // expansion joints: crossings of the deck's joint lines while up on the deck
  for (const jx of [400, 215, -215, -300]) {
    for (let i = 1; i < t.x.length; i++) {
      if ((t.x[i - 1] - jx) * (t.x[i] - jx) <= 0 && t.y[i] > 12 && Math.abs(t.z[i]) < 14) console.log(`joint x ${String(jx).padStart(4)}: s ${(i * t.ds).toFixed(0)}, y ${t.y[i].toFixed(1)}`);
    }
  }
  for (const [n, x, y, z, r] of spots) {
    let best = 1e9, bs = 0;
    for (let i = 0; i < t.x.length; i++) { const d = Math.hypot(t.x[i] - x, t.y[i] - y, t.z[i] - z); if (d < best) { best = d; bs = i * t.ds; } }
    console.log(`${n.padEnd(14)} closest ${best.toFixed(0)} m at s ${bs.toFixed(0)}; within ${r} m: ${runs(t, i => Math.hypot(t.x[i] - x, t.y[i] - y, t.z[i] - z) < r)}`);
  }
  for (const [n, x, y, z] of vents) {
    const w = runs(t, i => Math.hypot(t.x[i] - x, t.y[i] - y, t.z[i] - z) < 25);
    if (w !== 'none') console.log(`hiss ${n.padEnd(14)}: ${w}`);
  }
}
// one-off cues: the ferry's horn, the Cedar Lane cabs, and Lumen Square's bass (centre of the screens)
const cues: [string, number, number, number, number][] = [
  ['ferry (303, 8, -215)', 303, 8, -215, 140], ['cab queue N', -840, 6, 275, 60], ['cab queue S', -840, 6, 325, 60],
  ['square centre (-850, 6, 0)', -850, 6, 0, 120],
];
for (const [name, t] of routes) {
  console.log(`\n== cues, ${name}`);
  for (const [n, x, y, z, r] of cues) {
    let best = 1e9, bs = 0;
    for (let i = 0; i < t.x.length; i++) { const d = Math.hypot(t.x[i] - x, t.y[i] - y, t.z[i] - z); if (d < best) { best = d; bs = i * t.ds; } }
    console.log(`${n.padEnd(28)} closest ${best.toFixed(0)} m at s ${bs.toFixed(0)}; within ${r} m: ${runs(t, i => Math.hypot(t.x[i] - x, t.y[i] - y, t.z[i] - z) < r)}`);
  }
}
