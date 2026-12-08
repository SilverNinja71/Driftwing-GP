// Greece gameplay checks against the contract's placements rules (a copy of src/world/placements.ts
// from scratchpad/gameplay/contract.patch). LAYOUT.md's ramps/rings/crowds use the older
// {at, height} shapes, so this converts them, validates, and lists valid kicker spots.
// usage: tsx check-gp.ts [routeId] [--alt]
import { GREECE_ROUTES } from '../tools/greece-routes';
import { Track } from '../tools/track-gr';
import { convert } from './check-gp-lib';
import { validateRamps, validateRings, rampSpots, nominalFlight, resolveRings, RAMP, type RampSite, type RingSite, type CrowdSite } from './placements';

const only = process.argv[2] && !process.argv[2].startsWith('--') ? process.argv[2] : null;
for (const [id, mk] of Object.entries(GREECE_ROUTES)) {
  if (only && id !== only) continue;
  const def = convert(mk());
  const t = new Track(def as never);
  console.log(`\n== ${id} (${t.closed ? 'circuit, lap ' + (t.n * t.ds).toFixed(0) : 'sprint, start s ' + t.sAt(t.startIndex) + ', finish s ' + t.sAt(t.finishIndex).toFixed(0)}) ==`);
  for (const g of t.gates as any[]) console.log(`  gate kickFrom s ${t.sAt(g.kickFrom).toFixed(0)} launch s ${t.sAt(g.launch).toFixed(0)} land s ${t.sAt(g.land).toFixed(0)} apex ${g.apex.toFixed(1)}`);
  for (const z of t.zones) console.log(`  drift ${z.name} ${z.from}-${z.to}`);
  def.ramps.forEach((r: RampSite, k: number) => {
    const f = nominalFlight(t as never, r);
    const i = t.idx(Math.round(r.s / t.ds));
    console.log(`  ramp ${k} s ${r.s}: profile speed ${(t.speed[i] * 3.6).toFixed(0)} km/h, lip (${f.start.map((v) => v.toFixed(1)).join(', ')}) -> (${f.target.map((v) => v.toFixed(1)).join(', ')}) apex ${f.apex.toFixed(1)}`);
  });
  const rp = validateRamps(t as never);
  console.log(`  validateRamps: ${rp.length ? '\n    ' + rp.join('\n    ') : 'OK'}`);
  const rg = validateRings(t as never);
  console.log(`  validateRings: ${rg.length ? '\n    ' + rg.join('\n    ') : 'OK'}`);
  resolveRings(t as never).forEach((p, k) => console.log(`  ring ${k}: ${p ? `(${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}) yaw ${(p.yaw * 180 / Math.PI).toFixed(1)} r ${p.r}` : 'unplaced'}`));
  const spots = rampSpots(t as never);
  console.log(`  rampSpots (default kicker): ${spots.map((r) => `${r.from.toFixed(0)}-${r.to.toFixed(0)}`).join(', ') || 'none'}`);
}
