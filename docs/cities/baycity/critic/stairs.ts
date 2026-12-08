// Hydrangea Bends' stairs (x 236-241 and 359-364, z -192 to -72) against the corridor + 4 m, at widths 11.5 and 12.5.
// Run from this folder: npx --prefix /home/user/driftwing-gp tsx stairs.ts
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { engineFields, lantern } from './bay.ts';
import { lanternCircuit, setCoreShare } from './bayRoutesFlat.ts';
function gap(t: any, x: number, z: number) {
  let best = Infinity, at = 0;
  for (let i = 0; i < t.n; i++) {
    const j = (i + 1) % t.n, ax = t.x[i], az = t.z[i], dx = t.x[j] - ax, dz = t.z[j] - az, l2 = dx * dx + dz * dz;
    let u = l2 > 0 ? ((x - ax) * dx + (z - az) * dz) / l2 : 0; u = Math.max(0, Math.min(1, u));
    const d = Math.hypot(x - (ax + dx * u), z - (az + dz * u)) - (t.halfW[i] * (1 - u) + t.halfW[j] * u + t.shoulder);
    if (d < best) { best = d; at = t.sAt(i); }
  }
  return [best, at];
}
engineFields(true);
setCoreShare(0.4);
for (const [label, def] of [['width 11.5', lantern({ gradeBrake: false })], ['width 12.5, cores 0.4', lantern({ points: lanternCircuit().points, width: 12.5, gradeBrake: false })]] as const) {
  const t: any = new Track(def);
  let maxHw = 0; for (let i = 0; i < t.n; i++) { const s = t.sAt(i); if (s > 2192 && s < 2600) maxHw = Math.max(maxHw, t.halfW[i]); }
  const out: string[] = [];
  for (const x of [241, 359]) {
    let w = Infinity, ws = 0;
    for (let z = -192; z <= -72; z += 1) { const [g, s] = gap(t, x, z); if (g < w) { w = g; ws = s; } }
    out.push(`stair edge x ${x}: ${w.toFixed(2)} m beyond the corridor (s ${ws.toFixed(0)})`);
  }
  console.log(`${label}: widest half-width on the bends ${maxHw.toFixed(2)}; ${out.join('; ')}`);
}
engineFields(false);
