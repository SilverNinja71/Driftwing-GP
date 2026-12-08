import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { naturalHeight } from '../tools/greece-region';
const t: any = new Track(GREECE_ROUTES['greece-akropolis']() as never);
const g = t.gates[0];
function off(x: number, z: number) { const ax = g.start[0], az = g.start[2]; const dx = g.target[0] - ax, dz = g.target[2] - az; const l2 = dx * dx + dz * dz; const u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2)); return Math.hypot(x - (ax + dx * u), z - (az + dz * u)); }
function corridorGap(x: number, z: number, r: number) { let b = 1e9; for (let i = 0; i < t.n; i++) b = Math.min(b, Math.hypot(t.x[i] - x, t.z[i] - z) - t.halfW[i] - t.shoulder - r); return b; }
for (const s of [900, 910, 920, 930, 1090, 1100, 1110, 1120, 1130, 1140]) {
  const i = Math.round(s / t.ds); let out = `s ${s} road (${t.x[i].toFixed(1)}, ${t.y[i].toFixed(1)}, ${t.z[i].toFixed(1)}) hw ${t.halfW[i].toFixed(2)}:`;
  for (const side of [-1, 1]) { const lat = (t.halfW[i] + t.shoulder + 4 + 0.6 + 1.5) * side; const x = t.x[i] + t.rx[i] * lat, z = t.z[i] + t.rz[i] * lat; out += ` side ${side} (${x.toFixed(1)}, ${naturalHeight(x, z).toFixed(1)}, ${z.toFixed(1)}) gap ${corridorGap(x, z, 1.5).toFixed(1)} off ${off(x, z).toFixed(1)} |`; }
  console.log(out);
}
// bridge samples
let b0 = -1, b1 = -1; for (let i = 0; i < t.n; i++) if (t.bridge?.[i]) { if (b0 < 0) b0 = i; b1 = i; }
console.log('bridge samples', b0, b1, 's', (b0 * t.ds).toFixed(1), (b1 * t.ds).toFixed(1));
const piers: string[] = []; for (let i = 0; i < t.n; i++) if (t.bridge?.[i] && i % 12 === 0) piers.push(`${(i * t.ds).toFixed(1)} (${t.x[i].toFixed(1)}, ${t.y[i].toFixed(1)}, ${t.z[i].toFixed(1)}) fill ${(t.y[i] - naturalHeight(t.x[i], t.z[i])).toFixed(1)}`);
console.log('engine pillars at:', piers.join('; '));
