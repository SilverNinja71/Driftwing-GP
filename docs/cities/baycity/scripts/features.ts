// Positions for the layout document: grid slots, lines, ramps (as glides), rings on the glide lines,
// and where the hero landmarks are in sight from the road (terrain only; buildings not modelled).
// Run: RAMPS=1 npx --prefix /home/user/driftwing-gp tsx features.ts
import { Track as TrackBay, TrackKnobs } from './trackBay.ts';
import { lanternCircuit, foglineSprint, BRIDGE, type BayRoute } from './bayRoutes.ts';
import { bayHeight, ISLAND } from './bayRegion.ts';
import { glideShape } from '/home/user/driftwing-gp/src/world/track.ts';

const f1 = (v: number) => v.toFixed(1);
const deg = (r: number) => ((r * 180) / Math.PI);
const heading = (t: any, i: number) => { const j = Math.min(t.n - 1, i + 1), k = Math.max(0, i - 1); return (deg(Math.atan2(t.z[j] - t.z[k], t.x[j] - t.x[k])) + 360) % 360; };
const P = (t: any, i: number) => `(${f1(t.x[i])}, ${f1(t.y[i])}, ${f1(t.z[i])}) heading ${heading(t, i).toFixed(0)}`;

// landmark tops (x, y, z) to test sightlines against
const TARGETS: Record<string, [number, number, number]> = {
  'bridge north tower top': [BRIDGE.x, 152, BRIDGE.northTower],
  'bridge south tower top': [BRIDGE.x, 152, BRIDGE.southTower],
  'island lighthouse': [ISLAND.x - 60, ISLAND.top + 24, ISLAND.z],
  'Lantern Hill lamp tower': [300, 88 + 30, -20],
  'Tower Hill lookout': [700, 70 + 48, -330],
  'Twin Summits mast top': [-360, 252 + 110, 1360],
};
function visible(x: number, y: number, z: number, [tx, ty, tz]: [number, number, number]) {
  const d = Math.hypot(tx - x, tz - z);
  const steps = Math.max(20, Math.round(d / 15));
  for (let k = 1; k < steps; k++) {
    const u = k / steps;
    const px = x + (tx - x) * u, pz = z + (tz - z) * u, py = y + (ty - y) * u;
    if (bayHeight(px, pz) > py) return false;
  }
  return true;
}

for (const def of [lanternCircuit(), foglineSprint()] as BayRoute[]) {
  if (process.env.RAMPS) def.wingGates = [...(def.wingGates ?? []), ...(def.ramps ?? [])];
  TrackKnobs.on = true;
  const t: any = new TrackBay(def);
  TrackKnobs.on = false;
  console.log(`\n=== ${def.name}`);
  // grid: 2 columns, rows 10 m apart (Race.placeOnGrid)
  for (let g = 0; g < 6; g++) {
    const row = Math.floor(g / 2), col = g % 2;
    const i = t.closed ? t.idx(-3 - row * 5) : t.startIndex - row * 5 - 1;
    const lat = (col ? 1 : -1) * Math.min(2.6, t.halfW[t.idx(i)] * 0.38);
    const p = t.pointAt(t.idx(i), lat);
    console.log(`  grid ${g + 1}: (${f1(p.x)}, ${f1(p.y)}, ${f1(p.z)}) lat ${f1(lat)}`);
  }
  console.log(`  start line: ${P(t, t.closed ? 0 : t.startIndex)}`);
  console.log(`  finish line: ${P(t, t.closed ? 0 : t.finishIndex)}`);
  if (!t.closed) console.log(`  road end (run-off follows): ${P(t, t.raceEnd)}`);
  // glides: gates and ramps (ramps stand in as gates under RAMPS=1)
  t.gates.forEach((g: any, k: number) => {
    const name = k < (def.wingGates!.length - (process.env.RAMPS ? (def.ramps ?? []).length : 0)) ? `wing gate ${k + 1}` : `ramp ${(def.ramps ?? [])[k - (def.wingGates!.length - (def.ramps ?? []).length)]?.name}`;
    console.log(`  ${name}: kicker from ${(g.kickFrom * t.ds).toFixed(0)} m, lip at ${(g.launch * t.ds).toFixed(0)} m (${g.start.map(f1).join(', ')}), land at ${(g.land * t.ds).toFixed(0)} m (${g.target.map(f1).join(', ')}), span ${g.span.toFixed(0)} m, apex ${f1(g.apex)} m, bearing ${((deg(Math.atan2(g.target[2] - g.start[2], g.target[0] - g.start[0])) + 360) % 360).toFixed(0)}`);
    const at = (u: number, side: number, up: number) => {
      const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
      const y = g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u);
      const ux = (g.target[0] - g.start[0]) / g.span, uz = (g.target[2] - g.start[2]) / g.span;
      // right of travel: (-uz, ux) in this frame (+x east, +z south; heading +90 deg = south)
      return [x - uz * side, y + up, z + ux * side, bayHeight(x - uz * side, z + ux * side)];
    };
    for (const u of [0.25, 0.4, 0.5, 0.6, 0.75]) { const [x, y, z, gr] = at(u, 0, 0); console.log(`     line at ${u}: (${f1(x)}, ${f1(y)}, ${f1(z)}), ground ${f1(gr)}`); }
  });
  // sightlines along the route
  for (const [name, tgt] of Object.entries(TARGETS)) {
    const runs: string[] = [];
    let from = -1;
    const last = t.closed ? t.n - 1 : t.finishIndex;
    for (let i = 0; i <= last; i += 5) {
      const v = visible(t.x[i], t.y[i] + 1.3, t.z[i], tgt);
      if (v && from < 0) from = i;
      if ((!v || i + 5 > last) && from >= 0) { const to = v ? i : i - 5; if ((to - from) * t.ds >= 30) runs.push(`${(from * t.ds).toFixed(0)}-${(to * t.ds).toFixed(0)}`); from = -1; }
    }
    const total = runs.reduce((a, r) => { const [p, q] = r.split('-').map(Number); return a + q - p; }, 0);
    console.log(`  in sight (terrain only) ${name}: ${total.toFixed(0)} m of ${((last) * t.ds).toFixed(0)} m: ${runs.join(', ') || 'never'}`);
  }
}
