// The critic's fixed Madrid: Paseo extended 150 m north (R1 at race m 234), R3 cut, underpass ramps
// lengthened so no grade passes 10 %. Prints everything CITY.md section 5 pins.
import { MADRID } from './madridTerrain';
import { Track } from './src/world/track';
import { report } from './stats';
import { shifted } from './variants';
import { anillo } from './madrid';

const RAMP_LEN = Number(process.argv[2] ?? 130);
MADRID.underpass.ramp = RAMP_LEN;
const D = 150;

export function finalPaseo(pinCuesta = true) {
  const probe = new Track(shifted(D, { ramps: [] }));
  const sAtZ = (z: number) => Math.round(probe.sAt(probe.nearestGlobal(0, z)));
  const r1 = sAtZ(-1580), ringA = sAtZ(-1527);  // R1 s 270: rule 4 keeps 9.3 m/s spare
  const def = shifted(D, {});
  def.ramps = [
    { s: r1, kind: 'kicker', flight: 80, style: 'stone' },
    { s: 2830 + D, kind: 'kicker', flight: 90, style: 'planks' },
  ];
  def.rings = [{ s: ringA }, { gate: 0, t: 0.5 }];
  // the Cuesta pinned with explicit heights (cuesta2.ts variant D) so no grade passes 10 %
  const CUESTA: Record<string, number> = { '-1101.2,96.3': 30.2, '-1170.1,146.2': 23.4, '-1238.9,196': 16.6, '-1307.8,245.8': 9.6, '-1402,313.9': 7.2 };
  if (pinCuesta) def.points = def.points.map((p: { x: number; z: number; y?: number }) => { const k = `${p.x},${p.z}`; return k in CUESTA ? { ...p, y: CUESTA[k] } : p; });
  return def;
}

if (process.argv[1]?.endsWith('final.ts')) {
  console.log(`underpass ramp ${RAMP_LEN} m`);
  const p = finalPaseo();
  console.log('paseo ramps', JSON.stringify(p.ramps), 'rings', JSON.stringify(p.rings), 'crowds', JSON.stringify(p.crowds));
  console.log('barrierZones', JSON.stringify(p.barrierZones));
  console.log('driftZones', JSON.stringify(p.driftZones));
  const t = report(p, 'madrid-paseo (fixed)');
  // steepest grade over 50 m and the samples over 10 %
  let g50 = 0, g50s = 0;
  const w = Math.round(25 / t.ds);
  for (let i = w; i < t.raceEnd - w; i++) { const g = Math.abs(t.y[i + w] - t.y[i - w]) / (2 * w * t.ds); if (g > g50) { g50 = g; g50s = t.sAt(i); } }
  const over: string[] = [];
  for (let i = 0; i < t.raceEnd; i++) if (Math.abs(t.grade[i]) > 0.1) over.push(t.sAt(i).toFixed(0));
  console.log(`steepest 50 m grade ${(g50 * 100).toFixed(2)} % at s ${g50s.toFixed(0)}; samples over 10 %: ${over.length ? over.join(',') : 'none'}`);
  // climb / descent over the race
  let up = 0, dn = 0;
  for (let i = t.startIndex + 1; i <= t.finishIndex; i++) { const d = t.y[i] - t.y[i - 1]; if (d > 0) up += d; else dn -= d; }
  console.log(`climb ${up.toFixed(1)} m, descent ${dn.toFixed(1)} m; start (${t.x[t.startIndex].toFixed(1)}, ${t.y[t.startIndex].toFixed(1)}, ${t.z[t.startIndex].toFixed(1)}); finish s ${t.sAt(t.finishIndex)} (${t.x[t.finishIndex].toFixed(1)}, ${t.y[t.finishIndex].toFixed(1)}, ${t.z[t.finishIndex].toFixed(1)})`);
  // underpass floor and ramps: road y along x=0 z -760..-340
  const ys: string[] = [];
  for (const z of [-760, -730, -700, -660, -630, -600, -550, -500, -470, -440, -400, -370, -340]) { const i = t.nearestGlobal(0, z); ys.push(`${z}:${t.y[i].toFixed(1)}(g${(t.grade[i] * 100).toFixed(1)})`); }
  console.log('underpass road y: ' + ys.join(' '));
  for (const z of [-600, -550, -500]) console.log(`  land at (40, ${z}) ${t.def.land.height(40, z).toFixed(2)}; road at x0 ${t.y[t.nearestGlobal(0, z)].toFixed(2)}`);
  const a = report(anillo(), 'madrid-anillo');
  let ag = 0;
  for (let i = 0; i < a.n; i++) ag = Math.max(ag, Math.abs(a.grade[i]));
  console.log(`anillo max grade ${(ag * 100).toFixed(2)} %`);
}
