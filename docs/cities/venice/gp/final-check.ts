// Scratch (GAMEPLAY.md): the final proposed placements (section 2.2-2.3) through the contract's placements.ts.
import { Track } from './src/world/track';
import { laguna, ponteLungo, HUMPS } from './src/world/vroutes';
import * as P from '../../../gameplay/cc/src/world/placements';
const fmt = (r: any) => r && `(${r.x.toFixed(1)}, ${r.y.toFixed(1)}, ${r.z.toFixed(1)}) r ${r.r}`;
const L: any = (() => { const d: any = laguna(); d.ramps = [{ s: 1261, kind: 'crest', flight: 80, style: 'stone' }];
  d.rings = [{ gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }, { s: 1291 }]; d.crowds = []; return new Track(d); })();
const S: any = (() => { const d: any = ponteLungo(); d.humps = d.humps.map((h: any) => (h === HUMPS.sfide ? { ...h, at: [-668, -142] } : h));
  d.ramps = [{ s: 430, kind: 'kicker', style: 'planks' }, { s: 2420, kind: 'crest', style: 'stone' }];
  d.rings = [{ ramp: 0, t: 0.5 }, { s: 2444 }, { gate: 0, t: 0.3 }, { gate: 0, t: 0.6, lat: -7, r: 3.5 }]; d.crowds = []; return new Track(d); })();
for (const [n, t] of [['venice-laguna', L], ['venice-ponte', S]] as const) {
  console.log(n, 'ramps:', P.validateRamps(t).join(' | ') || 'ok', '| rings:', P.validateRings(t).join(' | ') || 'ok');
  console.log('  ring centres', P.resolveRings(t).map(fmt).join('; '));
  console.log('  flight zones', JSON.stringify(P.rampFlightZones(t.def)));
  for (const r of t.def.ramps) { const f = P.nominalFlight(t, r); console.log(`  ramp s ${r.s}: nominal start (${f.start.map((v: number) => v.toFixed(1)).join(', ')}) target (${f.target.map((v: number) => v.toFixed(1)).join(', ')}) apex ${f.apex}`); }
}
