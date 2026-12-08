// How much a wing gate is worth: ideal-line time on the road the glide skips, against the glide itself
// (flown at the profile speed at the lip, clamped to the glide range 30..70 m/s).
import { Track } from './nyTrack';
import { buildRainlight, buildLumen } from './nycRoutes';
import { ROUTES } from '/home/user/driftwing-gp/src/world/routes';
import { Track as SolTrack } from '/home/user/driftwing-gp/src/world/track';

type AnyTrack = { n: number; ds: number; closed: boolean; speed: Float32Array | number[]; gates: { launch: number; land: number; span: number; minSpeed: number }[]; forward(a: number, b: number): number };
function gains(label: string, t: AnyTrack) {
  const rows: string[] = [];
  for (const g of t.gates) {
    let road = 0, i = g.launch;
    const steps = t.forward(g.launch, g.land);
    for (let k = 0; k < steps; k++) { road += t.ds / Math.max(5, t.speed[i]); i = (i + 1) % t.n; }
    const vLip = t.speed[g.launch];
    const glide = g.span / Math.min(70, Math.max(30, vLip));
    rows.push(`${label}: launch ${Math.round(g.launch * t.ds)} m, road ${Math.round(steps * t.ds)} m in ${road.toFixed(1)} s vs glide ${g.span.toFixed(0)} m in ${glide.toFixed(1)} s at ${(Math.min(70, Math.max(30, vLip)) * 3.6).toFixed(0)} km/h: the glide saves ${(road - glide).toFixed(1)} s`);
  }
  return rows;
}
const out: string[] = [];
out.push(...gains('ny-rainlight', new Track(buildRainlight().def) as unknown as AnyTrack));
out.push(...gains('ny-lumen', new Track(buildLumen().def) as unknown as AnyTrack));
for (const id of Object.keys(ROUTES)) out.push(...gains(id, new SolTrack(ROUTES[id]()) as unknown as AnyTrack));
console.log(out.join('\n'));
