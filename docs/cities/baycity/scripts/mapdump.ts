// Dumps a height grid and both routes (proposed pipeline) for map.py. Run from this folder.
import { writeFileSync } from 'node:fs';
import { Track as TrackBay, TrackKnobs } from './trackBay.ts';
import { lanternCircuit, foglineSprint } from './bayRoutes.ts';
import { bayHeight } from './bayRegion.ts';
const x0 = -2000, z0 = -2150, step = 5, w = 660, h = 730;
const heights: number[] = [];
for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) heights.push(Math.round(bayHeight(x0 + i * step, z0 + j * step) * 10) / 10);
const routes: Record<string, number[][]> = {};
const gates: Record<string, number[][]> = {};
for (const def of [lanternCircuit(), foglineSprint()]) {
  def.wingGates = [...(def.wingGates ?? []), ...((def as any).ramps ?? [])];
  TrackKnobs.on = true;
  const t: any = new TrackBay(def);
  TrackKnobs.on = false;
  const pts: number[][] = [];
  for (let i = 0; i < t.n; i += 2) pts.push([t.x[i], t.z[i], t.y[i], t.bridge[i]]);
  routes[def.id] = pts;
  gates[def.id] = t.gates.map((g: any) => [g.start[0], g.start[2], g.target[0], g.target[2]]);
}
writeFileSync('map.json', JSON.stringify({ x0, z0, step, w, h, heights, routes, gates }));
console.log('ok');
