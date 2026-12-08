// Scratch (GAMEPLAY.md): variant (circuit kicker at s 600, Crevasse Ring added) of the final ramp and ring data checked with the contract's own validators, plus each
// ramp's margins (how far s can move) and its nominal line (heights over the road, ring centres).
import { Track } from '../scripts/track';
import { EVEREST_ROUTES } from '../scripts/everestRoutes';
import { validateRamps, validateRings, resolveRings, nominalFlight, rampSpots } from './contract/placements';

const plan: Record<string, { ramps: any[]; rings: any[] }> = {
  windhorse: { ramps: [{ s: 1316, kind: 'kicker', style: 'planks' }, { s: 1484, kind: 'kicker', style: 'stone' }], rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }] },
  basecamp: { ramps: [{ s: 600, kind: 'kicker', style: 'earth' }], rings: [{ ramp: 0, t: 0.5 }, { gate: 0, t: 0.5 }] },
};
for (const id of Object.keys(plan)) {
  const def = EVEREST_ROUTES[id]() as any;
  def.ramps = plan[id].ramps; def.rings = plan[id].rings;
  const t = new Track(def) as any;
  const at = (s: number) => t.idx(Math.round(s / t.ds));
  console.log(`== ${id}`);
  console.log('  validateRamps: ' + (validateRamps(t).join(' / ') || 'PASS'));
  console.log('  validateRings: ' + (validateRings(t).join(' / ') || 'PASS'));
  resolveRings(t).forEach((r, k) => r && console.log(`  ring ${k}: (${r.x.toFixed(1)}, ${r.y.toFixed(1)}, ${r.z.toFixed(1)}) yaw ${(r.yaw * 180 / Math.PI).toFixed(0)} deg, bearing ${(((-r.yaw * 180 / Math.PI) % 360 + 360) % 360).toFixed(0)}?, r ${r.r}, road below y ${t.y[at(0)] !== undefined ? '' : ''}`));
  for (const [k, r] of plan[id].ramps.entries()) {
    const nf = nominalFlight(t, r);
    const lip = t.pointAt(at(r.s));
    let hmax = 0, hs = 0;
    for (let q = 0; q <= 20; q++) {
      const u = q / 20, sh = 16 * u * u * (1 - u) * (1 - u);
      const y = nf.start[1] + (nf.target[1] - nf.start[1]) * u + nf.apex * sh;
      const s = r.s + 70 * u, h = y - t.y[at(s)];
      if (h > hmax) { hmax = h; hs = s; }
    }
    console.log(`  ramp ${k} s ${r.s}: lip (${lip.x.toFixed(1)}, ${lip.y.toFixed(1)}, ${lip.z.toFixed(1)}) heading ${((lip.heading * 180 / Math.PI + 360) % 360).toFixed(0)} (rad ${lip.heading.toFixed(3)}), halfW ${t.halfW[at(r.s)].toFixed(1)}, nominal line apex ${nf.apex.toFixed(1)} m, highest ${hmax.toFixed(1)} m over the road at s ${hs.toFixed(0)}, lands s ${r.s + 70}`);
    // margin: the range of s that still passes with the other ramps fixed
    let lo = r.s, hi = r.s;
    const ok = (s: number) => validateRamps(t, plan[id].ramps.map((q, j) => (j === k ? { ...q, s } : q))).length === 0;
    while (ok(lo - 2) && lo > r.s - 200) lo -= 2;
    while (ok(hi + 2) && hi < r.s + 200) hi += 2;
    console.log(`     passes for s ${lo}..${hi}`);
    for (const v of [100, 140, 165, 190, 205, 235]) {
      const D = (lift: number) => Math.min(90, Math.max(30, 70 * lift * (v / 3.6) / 35));
      console.log(`     at ${v} km/h: D albatross ${D(1).toFixed(0)}, petrel ${D(0.85).toFixed(0)}, puffin ${D(0.95).toFixed(0)}, kittiwake ${D(1.25).toFixed(0)}, cormorant ${D(0.8).toFixed(0)}, skua ${D(1.2).toFixed(0)}`);
    }
  }
  // the profile around the circuit ramp
  if (id === 'basecamp') { const o: string[] = []; for (let s = 540; s <= 840; s += 10) o.push(`${s}:${(t.speed[at(s)] * 3.6).toFixed(0)}`); console.log('  profile 540-840: ' + o.join(' ')); const h: string[] = []; for (let s = 560; s <= 760; s += 20) h.push(`${s}:${((t.pointAt(at(s)).heading * 180 / Math.PI + 360) % 360).toFixed(0)}/${t.halfW[at(s)].toFixed(1)}/y${t.y[at(s)].toFixed(1)}`); console.log('  heading/halfW/y 560-760: ' + h.join(' ')); }
  else { const h: string[] = []; for (let s = 1420; s <= 1640; s += 20) h.push(`${s}:${((t.pointAt(at(s)).heading * 180 / Math.PI + 360) % 360).toFixed(0)}/${t.halfW[at(s)].toFixed(1)}/y${t.y[at(s)].toFixed(1)}`); console.log('  heading/halfW/y 1420-1640: ' + h.join(' ')); }
}
