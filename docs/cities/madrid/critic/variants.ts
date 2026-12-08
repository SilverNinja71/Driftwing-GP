// Variants: extend the Paseo's start north by D metres (every s-valued field shifted with it) and
// test R1 positions at race m >= 250.
import { Track } from './src/world/track';
import { validateRamps } from './src/world/placements';
import { paseo, PASEO } from './madrid';
import type { RouteDef } from './src/world/track';

export function extended(D: number): [number, number, number?][] {
  const z0 = -1700 - D;
  const pre: [number, number, number?][] = [];
  const n = Math.ceil(D / 60);
  for (let k = 0; k < n; k++) pre.push([0, z0 + (D * k) / n]);
  return [...pre, ...PASEO];
}

export function shifted(D: number, over: Partial<RouteDef> = {}) {
  const sh = (v: number) => v + D;
  const def = paseo({}, extended(D));
  def.barrierZones = def.barrierZones!.map((z) => ({ ...z, from: sh(z.from), to: sh(z.to) }));
  def.driftZones = def.driftZones!.map((z) => ({ ...z, from: sh(z.from), to: sh(z.to) }));
  def.ramps = def.ramps!.map((r) => ({ ...r, s: sh(r.s) }));
  def.rings = def.rings!.map((r) => (r.s !== undefined ? { ...r, s: sh(r.s) } : r));
  def.crowds = def.crowds!.map((c) => ({ ...c, s: sh(c.s!) }));
  return { ...def, ...over } as RouteDef;
}

if (process.argv[1]?.endsWith('variants.ts')) {
  for (const D of [100, 105, 110, 115, 120]) {
    const t = new Track(shifted(D, { ramps: [] }));
    const s0 = t.sAt(t.startIndex);
    // check the shift is exact: the old first point's new s
    const iOld = t.nearestGlobal(0, -1700);
    console.log(`D ${D}: old first point now at s ${t.sAt(iOld)}, start z ${t.z[t.startIndex].toFixed(0)}, race ${(t.sAt(t.finishIndex) - s0).toFixed(0)}`);
    for (const zl of [-1534, -1530, -1526, -1524, -1522, -1520, -1518, -1516, -1514]) {
      const i = t.nearestGlobal(0, zl);
      const s = Math.round(t.sAt(i));
      const probs = validateRamps(t, [{ s, kind: 'kicker', flight: 80, style: 'stone' }]);
      const v0 = Math.min(t.speed[i], 55, Math.sqrt(10 * (s - s0)));
      let minV = Infinity;
      for (let q = s; q <= s + 110; q += 2) minV = Math.min(minV, t.speed[Math.round(q / 2)]);
      console.log(`   z${zl}: s${s} race${s - s0} v0 ${v0.toFixed(1)} min ${minV.toFixed(1)} margin ${(minV - (v0 - 2)).toFixed(2)} ${probs.length ? 'FAIL ' + probs.map((p) => p.replace(/^.*?: /, '')).join('; ') : 'ok'}`);
    }
  }
}
