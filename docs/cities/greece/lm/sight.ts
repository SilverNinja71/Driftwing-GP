// Sightlines from the routes to the landmarks: the lowest visible height on a vertical line at the
// target, terrain (natural height) occluding. usage: tsx sight.ts
import { naturalHeight, ROCK } from '../tools/greece-region';
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
const tracks: Record<string, any> = {};
for (const id of ['greece-helios', 'greece-akropolis']) tracks[id] = new Track(GREECE_ROUTES[id]() as never);
function at(id: string, s: number, up = 2.6, back = 6.5) {
  const t = tracks[id]; const i = Math.round(s / t.ds);
  const l = Math.hypot(t.tx[i], t.tz[i]);
  return { x: t.x[i] - t.tx[i] / l * back, y: t.y[i] + up, z: t.z[i] - t.tz[i] / l * back, hx: t.tx[i] / l, hz: t.tz[i] / l };
}
/** lowest y on the vertical line (tx, tz) from y0..y1 that the eye sees over the ground */
function lowestVisible(e: { x: number; y: number; z: number }, tx: number, tz: number, y0: number, y1: number) {
  for (let y = y0; y <= y1; y += 0.25) {
    const d = Math.hypot(tx - e.x, tz - e.z), n = Math.ceil(d / 2);
    let clear = true;
    for (let k = 2; k < n - 2; k++) {
      const f = k / n;
      const gx = e.x + (tx - e.x) * f, gz = e.z + (tz - e.z) * f, gy = e.y + (y - e.y) * f;
      if (naturalHeight(gx, gz) > gy) { clear = false; break; }
    }
    if (clear) return y;
  }
  return Infinity;
}
const deg = (r: number) => (r * 180) / Math.PI;
function report(name: string, e: any, targets: { label: string; x: number; z: number; y0: number; y1: number }[]) {
  const parts = targets.map((t) => {
    const v = lowestVisible(e, t.x, t.z, t.y0, t.y1);
    const d = Math.hypot(t.x - e.x, t.z - e.z);
    const frac = v === Infinity ? 0 : (t.y1 - v) / (t.y1 - t.y0);
    const brg = deg(Math.atan2(t.x - e.x, t.z - e.z));
    return `${t.label}: d ${d.toFixed(0)} brg ${brg.toFixed(0)} seen from y ${v === Infinity ? 'none' : v.toFixed(1)} (${(frac * 100).toFixed(0)}%)`;
  });
  console.log(`${name} eye (${e.x.toFixed(0)}, ${e.y.toFixed(1)}, ${e.z.toFixed(0)}): ` + parts.join(' | '));
}
// the Parthenon's south stylobate edge, three verticals (west end, middle, east end), from the
// stylobate (terrace + 1.53) to the pediment apex (terrace + 18.9)
function parthenon(cx: number, cz: number, terrace: number, L = 69.5, W = 30.9) {
  const base = terrace + 1.53, top = terrace + 18.9;
  return [
    { label: 'P west', x: cx - L / 2 + 1, z: cz + W / 2, y0: base, y1: top - 3.5 },
    { label: 'P mid', x: cx, z: cz + W / 2, y0: base, y1: top - 3.5 },
    { label: 'P east', x: cx + L / 2 - 1, z: cz + W / 2, y0: base, y1: top - 3.5 },
  ];
}
console.log('Rock', ROCK, 'ground at the south edge, x 62:', [100, 110, 120, 126, 130, 140].map((z) => `${z}:${naturalHeight(62, z).toFixed(1)}`).join(' '));
console.log('ground north-south through x=62:', Array.from({ length: 20 }, (_, k) => -40 + k * 10).map((z) => `${z}:${naturalHeight(62, z).toFixed(1)}`).join(' '));
for (const [label, cz, terrace] of [['layout z44 y57.5', 44, 57.5], ['z64 y57.5', 64, 57.5], ['z74 y58.5', 74, 58.5]] as [string, number, number][]) {
  console.log(`--- Parthenon ${label}`);
  for (const [id, s] of [['greece-helios', 36], ['greece-helios', 120], ['greece-helios', 230], ['greece-helios', 330], ['greece-helios', 500], ['greece-helios', 640], ['greece-helios', 1300], ['greece-akropolis', 1900], ['greece-akropolis', 2100]] as [string, number][]) {
    report(`${id.slice(7)} s${s}`, at(id, s), parthenon(62, cz, terrace));
  }
}
console.log('--- maiden porch (-10, 70), y 55..64; Propylaia (-85,-32) y 50..64; temple of Helios (-1960,-258) y 67.8..80');
for (const [id, s] of [['greece-helios', 36], ['greece-helios', 200], ['greece-helios', 640], ['greece-helios', 900], ['greece-helios', 1300], ['greece-helios', 1600], ['greece-helios', 2300], ['greece-helios', 2600]] as [string, number][]) {
  report(`${id.slice(7)} s${s}`, at(id, s), [
    { label: 'maiden', x: -10, z: 77, y0: 55, y1: 64 },
    { label: 'Helios temple', x: -1960, z: -258, y0: 67.8, y1: 80.5 },
  ]);
}
