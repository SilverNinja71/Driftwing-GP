// Distance from the corridor edge to a landmark's footprint along a stretch of the circuit.
import { Track } from './romeTrack';
import { ROME_ROUTES } from './romeRoutes';
import { LANDMARKS, footprintDist } from './romeLandmarks';
const t = new Track(ROME_ROUTES['rome-anello']());
const [name, from, to, step] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4]), Number(process.argv[5] ?? 30)];
const lm = LANDMARKS.find((l) => l.name === name)!;
const out: string[] = [];
for (let s = from; s <= to; s += step) { const i = Math.round(s / t.ds); out.push(`${s}:${(footprintDist(lm, t.x[i], t.z[i]) - t.halfW[i] - t.shoulder).toFixed(0)}`); }
console.log(name, out.join(' '));
