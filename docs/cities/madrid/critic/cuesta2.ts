import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { validateRamps } from './src/world/placements';
import { finalPaseo } from './final';
MADRID.underpass.ramp = 130;
type P = { x: number; z: number; y?: number };
function withY(ys: Record<string, number>) {
  const def = finalPaseo(false);
  def.points = def.points.map((p: P) => { const k = `${p.x},${p.z}`; return k in ys ? { ...p, y: ys[k] } : p; });
  return def;
}
const variants: Record<string, Record<string, number>> = {
  A: { '-1238.9,196': 16.4, '-1307.8,245.8': 8.8 },
  B: { '-1238.9,196': 16.8, '-1307.8,245.8': 9.4 },
  C: { '-1170.1,146.2': 23.2, '-1238.9,196': 16.6, '-1307.8,245.8': 9.4 },
  D: { '-1101.2,96.3': 30.2, '-1170.1,146.2': 23.4, '-1238.9,196': 16.6, '-1307.8,245.8': 9.6, '-1402,313.9': 7.2 },
};
for (const [name, ys] of Object.entries(variants)) {
  const t = new Track(withY(ys));
  let gmax = 0, gs = 0, fillMax = 0, cutMax = 0;
  for (let i = 0; i < t.raceEnd; i++) {
    if (Math.abs(t.grade[i]) > gmax) { gmax = Math.abs(t.grade[i]); gs = t.sAt(i); }
    const s = t.sAt(i);
    if (s > 3000 && s < 3700) { const d = t.y[i] - t.def.land.height(t.x[i], t.z[i]); fillMax = Math.max(fillMax, d); cutMax = Math.min(cutMax, d); }
  }
  let br = 0; for (let i = 0; i < t.raceEnd; i++) if (t.bridge[i] && t.sAt(i) > 2900) br++;
  const prof: string[] = [];
  for (let s = 3300; s <= 3520; s += 20) { const i = Math.round(s / 2); prof.push(`${s}:${t.y[i].toFixed(1)}/${(t.grade[i] * 100).toFixed(1)}`); }
  console.log(`${name}: max grade ${(gmax * 100).toFixed(2)} % at s ${gs}; Cuesta fill ${fillMax.toFixed(1)} cut ${cutMax.toFixed(1)}; bridges after 2900: ${br}; ramps ${JSON.stringify(validateRamps(t))}`);
  console.log('   ' + prof.join(' '));
}
