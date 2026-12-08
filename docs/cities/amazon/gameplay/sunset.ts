// Sun in the Crown: solve sunToward for the Mother Tree's crown seen from the circuit's line,
// then follow the sun through a solo race (sky clock = time / bronze) and measure glare.
(globalThis as any).__CITY = 'amazon'; (globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { circuit } from '../sim/routesAmazon';
const t = new Track(circuit()); (t as any).computeWalls();
const LAPS = Number(process.env.LAPS ?? 2), PILOT = Number(process.env.PILOT ?? 110), SWEEP = Number(process.env.SWEEP ?? 0.75);
const eye = { x: 92, y: 5.2, z: 470 };
const deg = 180 / Math.PI;
function look(x: number, y: number, z: number) {
  const dx = x - eye.x, dz = z - eye.z, d = Math.hypot(dx, dz);
  return { bearing: ((Math.atan2(dx, -dz) * deg) % 360 + 360) % 360, elev: Math.atan2(y - eye.y, d) * deg, d };
}
const crown = look(78, 150, -508), crownLo = look(78, 125, -508), falls = look(150, 47.5, -472), tree = look(78, 108, -508);
console.log(`from the line: crown top bearing ${crown.bearing.toFixed(2)}° up ${crown.elev.toFixed(2)}° (${crown.d.toFixed(0)} m); crown seen from ${crownLo.elev.toFixed(2)}°; crown half-width ${(Math.atan2(38, crown.d) * deg).toFixed(2)}°; falls lip bearing ${falls.bearing.toFixed(2)}° up ${falls.elev.toFixed(2)}°`);
// sunToward: elevation 0.95 sin(pi dayT) = target, afternoon root; then yaw so azimuth hits the bearing
const e = crown.elev / deg;
const dayT = 1 - Math.asin(e / 0.95) / Math.PI;
const hour = 6.2 + 12.9 * dayT;
let yaw = (crown.bearing - 90) / deg - dayT * Math.PI;
while (yaw > Math.PI) yaw -= 2 * Math.PI; while (yaw < -Math.PI) yaw += 2 * Math.PI;
console.log(`sunToward: hour ${hour.toFixed(3)}, yaw ${yaw.toFixed(3)} rad`);
const sun = (h: number) => { const d = (h - 6.2) / 12.9, az = d * Math.PI + yaw; return { bearing: ((90 + az * deg) % 360 + 360) % 360, elev: 0.95 * Math.sin(Math.PI * d) * deg }; };
const to = hour, from = hour - SWEEP, bronze = PILOT * 1.288;
for (const [label, f] of [['start', 0], ['zenith', 1 / 1.288], ['gold', 1.071 / 1.288], ['silver', 1.165 / 1.288], ['bronze = deadline', 1]] as const) {
  const s = sun(from + (to - from) * f);
  const off = ((s.bearing - crown.bearing + 540) % 360) - 180;
  console.log(`  ${label.padEnd(18)} t ${(bronze * f).toFixed(1)} s  h ${(from + (to - from) * f).toFixed(3)}  sun bearing ${s.bearing.toFixed(1)}° up ${s.elev.toFixed(2)}°  (${off.toFixed(2)}° right of the crown, ${(s.elev - crown.elev).toFixed(2)}° above its top)`);
}
// glare along the pilot's race, using the speed profile scaled to the pilot's lap
const g = (t.gates as any[])[0];
const GLIDE_S = 6.0, GLIDE_COMPASS = 91.2;
const dtS: number[] = []; let lap = GLIDE_S;
for (let i = 0; i < t.n; i++) { const skip = i > g.launch && i < g.land; const d = skip ? 0 : t.ds / Math.max(5, t.speed[i]); dtS.push(d); lap += d; }
const lapT = PILOT / LAPS, k = (lapT - GLIDE_S) / (lap - GLIDE_S);
const open = new Uint8Array(t.n); for (let i = 0; i < t.n; i++) if (t.barrierAt(i) === 'none') open[i] = 1;
let total = 0, glare = 0, glareOpen = 0, openT = 0; const legs: Record<string, number> = {};
for (let L = 0; L < LAPS; L++) for (let i = 0; i < t.n; i++) {
  const isLip = i === g.launch; const step = isLip ? GLIDE_S : dtS[i] * k; if (step === 0) continue;
  const tt = total; total += step;
  const s = sun(from + (to - from) * Math.min(1, tt / bronze));
  const head = ((Math.atan2(t.tx[i], t.tz[i]) * deg) % 360 + 360) % 360;
  const compass = isLip ? GLIDE_COMPASS : (180 - head + 360) % 360;
  const diff = Math.abs(((s.bearing - compass) % 360 + 540) % 360 - 180);
  if (open[i]) openT += step;
  if (s.elev > 0 && s.elev < 16 && diff < 25) { glare += step; if (open[i]) glareOpen += step; const key = `lap ${L + 1} s ${Math.round(i * t.ds / 50) * 50}`; legs[key] = (legs[key] ?? 0) + step; }
}
console.log(`glare (sun within 25° of the nose, 0-16° up): ${glare.toFixed(1)} s of ${total.toFixed(0)} s (${(100 * glare / total).toFixed(1)} %); on open edges ${glareOpen.toFixed(1)} of ${openT.toFixed(1)} s`);
const byS: Record<string, number> = {}; for (const [kk, v] of Object.entries(legs)) { const s = kk.split(' s ')[1]; byS[s] = (byS[s] ?? 0) + v; }
console.log('glare by place (s, both laps): ' + Object.entries(byS).sort((a, b) => Number(a[0]) - Number(b[0])).map(([s, v]) => `${s}:${v.toFixed(1)}`).join(' '));
// open-edge sections and their compass headings
let run0 = -1; const secs: string[] = [];
for (let i = 0; i <= t.n; i++) { const o = i < t.n && open[i]; if (o && run0 < 0) run0 = i; if (!o && run0 >= 0) { const m = Math.floor((run0 + i) / 2); const head = ((Math.atan2(t.tx[m], t.tz[m]) * deg) % 360 + 360) % 360; secs.push(`${Math.round(run0 * t.ds)}-${Math.round(i * t.ds)} (${Math.round((180 - head + 360) % 360)}°)`); run0 = -1; } }
console.log(`open edges (barrierAt none), compass heading at the middle: ${secs.join(', ')}; lap ${t.n * t.ds | 0} m; gate launch ${Math.round(g.launch * t.ds)} land ${Math.round(g.land * t.ds)}`);
