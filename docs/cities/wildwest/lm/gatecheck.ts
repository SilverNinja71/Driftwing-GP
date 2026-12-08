// Track centre, heading, half width and shoulder at the two wing gates' launch points (for the gate dress posts).
import { sprint, circuit } from './clear.ts';
for (const [t, s0, s1] of [[sprint, 2070, 2086], [circuit, 940, 966]] as const) {
  for (let s = s0; s <= s1; s += 4) {
    const i = Math.round(s / t.ds), j = Math.min(t.n - 1, i + 1);
    const hd = (Math.atan2(t.x[j] - t.x[i], t.z[j] - t.z[i]) * 180) / Math.PI;
    console.log(`${t.def.id} s ${s}: (${t.x[i].toFixed(1)}, ${t.z[i].toFixed(1)}) y ${t.y[i].toFixed(1)} heading ${hd.toFixed(1)} halfW ${t.halfW[i].toFixed(2)} shoulder ${t.shoulder.toFixed(2)} -> corridor ±${(t.halfW[i] + t.shoulder).toFixed(2)}`);
  }
}
