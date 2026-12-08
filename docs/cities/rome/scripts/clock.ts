// Rough clock for the first 30 s: a standing start with a = 6(1 - v/80) m/s^2, capped by the
// route's speed profile (the AI's target speeds). Prints the time at given s values.
import { Track } from './romeTrack';
import { ROME_ROUTES } from './romeRoutes';
const t = new Track(ROME_ROUTES[process.argv[2] ?? 'rome-anello']());
const marks = process.argv.slice(3).map(Number);
let s = t.startIndex * t.ds, v = 0, time = 0;
const out: string[] = [];
while (marks.length && time < 120) {
  const i = Math.round(s / t.ds) % t.n;
  const a = 6 * (1 - v / 80);
  v = Math.min(v + a * 0.05, t.speed[i]);
  s += v * 0.05; time += 0.05;
  while (marks.length && s >= marks[0]) { out.push(`s ${marks.shift()}: ${time.toFixed(1)} s at ${(v * 3.6).toFixed(0)} km/h`); }
}
console.log(out.join('\n'));
