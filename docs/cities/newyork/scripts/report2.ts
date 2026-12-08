// The placement table (every place relative to the nearest road) and the sightline table
// (what is in front of the driver at key points). Writes out/places.md and out/sightlines.txt.
import { writeFileSync } from 'node:fs';
import { Track } from './nyTrack';
import { buildRainlight, buildLumen } from './nycRoutes';
import { PLACES } from './nycPlaces';
import { nyNaturalHeight } from './nycLand';

const OUT = '/tmp/claude-0/s/739445758018/scratchpad/cities/newyork/out';
const tracks = { sprint: new Track(buildRainlight().def), circuit: new Track(buildLumen().def) };
type T = Track;
function heading(t: T, i: number) { const a = Math.max(0, i - 3), b = Math.min(t.n - 1, i + 3); return Math.atan2(t.x[b] - t.x[a], t.z[b] - t.z[a]); }
function nearest(t: T, cx: number, cz: number, hw: number, hd: number, yLo = -1e9, yHi = 1e9) {
  let best = Infinity, bi = 0;
  const end = t.closed ? t.n - 1 : t.raceEnd;
  for (let i = 0; i <= end; i++) {
    if (t.y[i] > yHi + 4 || t.y[i] + 4 < yLo) continue; // a deck passing over (or under) the place
    const dx = Math.max(Math.abs(t.x[i] - cx) - hw, 0), dz = Math.max(Math.abs(t.z[i] - cz) - hd, 0);
    const d = Math.hypot(dx, dz);
    if (d < best) { best = d; bi = i; }
  }
  const h = heading(t, bi), fx = Math.sin(h), fz = Math.cos(h);
  const side = (cx - t.x[bi]) * -fz + (cz - t.z[bi]) * fx > 0 ? 'R' : 'L';
  // the road's half width at that sample (the Track's own corridor half width without the shoulder)
  const halfW = (t as unknown as { halfW: Float32Array }).halfW?.[bi] ?? 7;
  return { d: best, i: bi, s: Math.round(bi * t.ds), side, edge: best - halfW, y: t.y[bi] };
}
const rows: string[] = [];
rows.push('| Place | Kind | Centre (x, z) | Footprint w x d, top | Nearest road (route, metre, side, metres from the road edge) | What it is |');
rows.push('|---|---|---|---|---|---|');
for (const p of PLACES) {
  const near: string[] = [];
  for (const [name, t] of Object.entries(tracks)) {
    const n = nearest(t, p.x, p.z, p.w / 2, p.d / 2);
    if (n.d < 400 || near.length === 0) near.push({ s: n, name } as never);
  }
  const base = p.base ?? nyNaturalHeight(p.x, p.z);
  const cand = Object.entries(tracks).map(([name, t]) => ({ name, n: p.overRoad ? nearest(t, p.x, p.z, p.w / 2, p.d / 2) : nearest(t, p.x, p.z, p.w / 2, p.d / 2, base, p.top) })).sort((a, b) => a.n.d - b.n.d);
  const shown = cand.filter((c, k) => k === 0 || c.n.d < 400).map((c) => {
    const e = c.n.edge;
    const rel = c.n.d === 0 ? (p.overRoad ? 'the race road runs through or over it' : 'ON THE ROAD (problem)') : `${e < 0 ? 'overlaps the edge (problem)' : e.toFixed(0) + ' m'}`;
    return `${c.name} ${c.n.s} m ${c.n.side}, ${rel}`;
  });
  rows.push(`| ${p.name} | ${p.kind} | ${p.x}, ${p.z} | ${p.w} x ${p.d}, ${p.top} m | ${shown.join('; ')} | ${p.note.replace(/\|/g, '/')} |`);
}
writeFileSync(`${OUT}/places.md`, rows.join('\n') + '\n');

// ---------------------------------------------------------------- sightlines
const TARGETS = [
  { name: 'Granite tower E', x: 215, z: 0, top: 90 },
  { name: 'Granite tower W', x: -215, z: 0, top: 90 },
  { name: 'Aurelian (380)', x: -1500, z: -300, top: 380 },
  { name: 'Vela Tower (420)', x: -1100, z: 1000, top: 420 },
  { name: 'Lumen Gate N (150)', x: -690, z: -38, top: 150 },
  { name: 'Lumen Gate S (150)', x: -690, z: 38, top: 150 },
  { name: 'Riveter Bridge tower W (110)', x: -200, z: -1650, top: 110 },
  { name: 'Riveter Bridge tower E (110)', x: 200, z: -1650, top: 110 },
  { name: 'Clockworks (72)', x: -1035, z: 335, top: 72 },
  { name: 'ORBELLA SUGAR sign (46)', x: 296, z: -580, top: 46 },
  { name: 'Ferry terminal clock (22)', x: 348, z: -215, top: 22 },
  { name: 'Harbour statue (93)', x: -900, z: 3200, top: 93 },
  { name: 'Northgate Arch (95)', x: 0, z: -3600, top: 95 },
  { name: 'Downtown Brooklyn (220)', x: 1300, z: -150, top: 220 },
  { name: 'Midtown (330)', x: -1500, z: -1900, top: 330 },
  { name: 'Downtown towers (300)', x: -800, z: 900, top: 300 },
  { name: 'West cliffs (95)', x: -3700, z: 0, top: 95 },
];
const VIEWS: [keyof typeof tracks, number, string][] = [
  ['sprint', 24, 'sprint grid (pole, facing west down Ropewalk Street)'],
  ['sprint', 340, 'Wharf Road (heading south, slip gate ahead)'],
  ['sprint', 436, 'slip gate lip'],
  ['sprint', 950, 'the Quay, under the Granite deck'],
  ['sprint', 1430, 'canal bascule lip'],
  ['sprint', 1930, 'Anchorage Curve exit, on the stone arches'],
  ['sprint', 2342, 'E tower arch'],
  ['sprint', 2558, 'mid-span crown'],
  ['sprint', 3078, 'Lumen Leap lip'],
  ['sprint', 3596, 'finish line'],
  ['circuit', 0, 'circuit grid (Lumen Square, facing west)'],
  ['circuit', 200, 'Lantern Avenue (heading south)'],
  ['circuit', 600, 'Clock Street (heading east)'],
  ['circuit', 900, 'Iron Avenue under the El (heading south)'],
  ['circuit', 1300, 'Pier Street (heading east)'],
  ['circuit', 1600, 'River Drive (heading north, river on the right)'],
  ['circuit', 2045, 'top of the Flyover, the Big Left'],
];
const lines: string[] = [];
for (const [route, s, label] of VIEWS) {
  const t = tracks[route];
  const i = Math.round(s / t.ds);
  const h = heading(t, i);
  const ex = t.x[i], ez = t.z[i], ey = t.y[i] + 1.2;
  const seen: string[] = [];
  for (const g of TARGETS) {
    const dx = g.x - ex, dz = g.z - ez;
    let rel = Math.atan2(dx, dz) - h;
    while (rel > Math.PI) rel -= 2 * Math.PI;
    while (rel < -Math.PI) rel += 2 * Math.PI;
    // bearing convention: + = to the driver's right. Right of forward (sin h, cos h) is (-cos h, sin h)
    const right = dx * -Math.cos(h) + dz * Math.sin(h) > 0;
    const deg = Math.abs(rel) * 180 / Math.PI * (right ? 1 : -1);
    const dist = Math.hypot(dx, dz);
    const elev = Math.atan2(g.top - ey, dist) * 180 / Math.PI;
    if (Math.abs(deg) <= 60) seen.push(`${g.name}: ${deg >= 0 ? '+' : ''}${deg.toFixed(0)} deg, ${dist.toFixed(0)} m, top ${elev.toFixed(1)} deg up`);
  }
  lines.push(`${label} [${route} ${s} m, (${ex.toFixed(0)}, ${ez.toFixed(0)}), eye y ${ey.toFixed(1)}, heading ${(h * 180 / Math.PI).toFixed(0)} deg]`);
  lines.push('   ' + (seen.length ? seen.join('\n   ') : '(nothing in +-60 deg)'));
}
// the framing check: from the crown, the W tower arch's clear width against the Lumen Gate towers' inner faces
{
  const ex = 0, ez = 0;
  const archHalf = Math.atan2(13, 215) * 180 / Math.PI;
  const inner = Math.atan2(38 - 14, 690) * 180 / Math.PI, outer = Math.atan2(38 + 14, 690) * 180 / Math.PI;
  lines.push(`framing from the crown (0, 0): the W tower arch's 26 m opening spans +-${archHalf.toFixed(2)} deg; the Lumen Gate towers' inner faces sit at +-${inner.toFixed(2)} deg and their outer faces at +-${outer.toFixed(2)} deg, so the arch frames the gap and the inner half of each tower`);
  void ex; void ez;
}
lines.push(`ground check: nat height at the Lumen Gate towers ${nyNaturalHeight(-690, 0).toFixed(1)} m`);
writeFileSync(`${OUT}/sightlines.txt`, lines.join('\n') + '\n');
console.log(lines.join('\n'));
