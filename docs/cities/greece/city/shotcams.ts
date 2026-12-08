// Road positions at chosen s values, and ground under candidate camera spots (CITY.md 15's shot plans).
import { PLATFORMS, naturalHeight } from '../tools/greece-region';
PLATFORMS[0] = { x: 62, z: 76, r: 36, y: 60, blend: 12 };
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { pinsFor } from './pins10';
const f1 = (v: number) => v.toFixed(1);
const tracks: Record<string, any> = {};
for (const id of Object.keys(GREECE_ROUTES)) {
  const def: any = GREECE_ROUTES[id](); const pins = pinsFor(id, 'd');
  def.points = def.points.map((p: any, k: number) => (pins.has(k) ? { x: p.x, z: p.z, y: pins.get(k) } : p));
  tracks[id] = new Track(def as never);
}
const at = (id: string, s: number) => { const t = tracks[id]; const i = Math.round(s / t.ds) % t.n; return { x: t.x[i], y: t.y[i], z: t.z[i], h: Math.atan2(t.x[(i + 1) % t.n] - t.x[i], t.z[(i + 1) % t.n] - t.z[i]) }; };
for (const [id, s] of [['greece-akropolis', 974], ['greece-akropolis', 1062], ['greece-akropolis', 1152], ['greece-akropolis', 1500], ['greece-akropolis', 2100], ['greece-helios', 2222], ['greece-helios', 3240]] as [string, number][]) {
  const p = at(id, s); console.log(`${id} s ${s}: (${f1(p.x)}, ${f1(p.y)}, ${f1(p.z)}) bearing ${f1(p.h * 180 / Math.PI)} ground ${f1(naturalHeight(p.x, p.z))}`);
}
// viaduct side view: 70 m out from s 1062 on both sides
{
  const p = at('greece-akropolis', 1062); const rx = Math.cos(p.h), rz = -Math.sin(p.h);
  for (const side of [-1, 1]) for (const d of [60, 80]) { const x = p.x + rx * d * side, z = p.z + rz * d * side; console.log(`viaduct side ${side} ${d} m: (${f1(x)}, ${f1(z)}) ground ${f1(naturalHeight(x, z))}`); }
}
const spots: [string, number, number][] = [['theatre cam', 30, 300], ['icarus mid cam', -1640, -335.9], ['lion mid cam', 290, -13.6], ['dig lip', 296.1, 270.3], ['sun window', -1932.4, -253], ['finish cam', -1975, -285]];
for (const [n, x, z] of spots) console.log(`${n.padEnd(16)} (${x}, ${z}) ground ${f1(naturalHeight(x, z))}`);
