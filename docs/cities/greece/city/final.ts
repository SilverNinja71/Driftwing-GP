// CITY.md section 5's numbers on the regraded routes (pins10.ts variant d). Read-only on the game.
import { PLATFORMS } from '../tools/greece-region';
PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 };
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { stats, fmt } from '../tools/stats-lib';
import { pinsFor } from './pins10';
const f1 = (v: number) => v.toFixed(1);
for (const id of Object.keys(GREECE_ROUTES)) {
  const def: any = GREECE_ROUTES[id](); const pins = pinsFor(id, 'd');
  def.points = def.points.map((p: any, k: number) => (pins.has(k) ? { x: p.x, z: p.z, y: pins.get(k) } : p));
  const t: any = new Track(def as never);
  console.log(fmt(id, stats(t)));
  console.log(`  start s ${f1(t.startIndex * t.ds)} (${f1(t.x[t.startIndex])}, ${f1(t.y[t.startIndex])}, ${f1(t.z[t.startIndex])}); finish s ${f1(t.finishIndex * t.ds)} (${f1(t.x[t.finishIndex])}, ${f1(t.y[t.finishIndex])}, ${f1(t.z[t.finishIndex])}); length ${f1(t.length)} raceEnd s ${f1(t.raceEnd * t.ds)} ds ${t.ds.toFixed(4)} n ${t.n}`);
  // pillar stations the engine would draw (every 12th sample on a bridge)
  const pil: string[] = []; for (let i = 0; i < t.n; i += 12) if (t.bridge[i]) pil.push(f1(i * t.ds)); console.log('  engine pillar stations:', pil.join(', ') || 'none');
}
