(globalThis as any).__CITY = 'amazon';
(globalThis as any).__OPEN_EDGES = true;
import { Track } from '../sim/src/world/track';
import { sprint } from '../sim/routesAmazon';
import { validateRamps, validateRings, rampFlightZones, nominalFlight, resolveRings, type RampSite, type RingSite } from '../gameplay/placements';
const S = new Track(sprint());
const hop: RampSite = { s: 626, kind: 'kicker', len: 14, h: 1.2, style: 'earth' };
const turn: RampSite = { s: 886, kind: 'kicker', len: 14, h: 1.2, style: 'earth' };
const temple: RampSite = { s: 2680, kind: 'kicker', len: 20, h: 1.6, w: 7, style: 'stone' };
const ramps = [hop, turn, temple];
console.log('ramps', validateRamps(S, ramps).join(' | ') || 'OK');
for (const lip of [622, 626, 628, 630, 634]) console.log(' lip', lip, validateRamps(S, [{ ...hop, s: lip }, turn, temple]).join(' | ') || 'OK');
const rings: RingSite[] = [{ ramp: 0, t: 0.6 }, { ramp: 1, t: 0.5 }, { gate: 0, t: 0.475, lat: -5 }, { ramp: 2, t: 0.55 }];
(S.def as any).ramps = ramps; (S.def as any).rings = rings;
console.log('rings', validateRings(S).join(' | ') || 'OK');
console.log('ring pts', resolveRings(S).map((q: any) => q ? `(${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}) yaw ${q.yaw.toFixed(3)}` : 'null').join('; '));
for (const t of [0.5, 0.55, 0.6, 0.65]) { (S.def as any).rings = [{ ramp: 0, t }]; const q: any = resolveRings(S)[0]; console.log(' hop ring t', t, q ? `(${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)})` : 'null', validateRings(S).join('|') || 'OK'); }
console.log('zones', JSON.stringify(rampFlightZones({ ...S.def, ramps } as any)));
const f = nominalFlight(S, hop); console.log('hop flight start', f.start.map((v: number) => v.toFixed(1)).join(','), 'target', f.target.map((v: number) => v.toFixed(1)).join(','), 'apex', f.apex.toFixed(2), Object.keys(f).join(','));
for (const s of [600, 614, 624, 628, 640, 660, 674, 692, 710, 740, 765]) { const i = Math.round(s / S.ds); const p = S.pointAt(i); console.log(`road ${s}: (${p.x.toFixed(1)}, ${p.y.toFixed(2)}, ${p.z.toFixed(1)}) halfW ${S.halfW[i].toFixed(2)} line ${(S.speed[i] * 3.6).toFixed(0)} km/h grade ${(S.grade[i] * 100).toFixed(1)}%`); }
// checkpoints
const land = (r: RampSite) => { const g = nominalFlight(S, r) as any; return g.landS ?? g.toS ?? null; };
for (const sp of [300, 310, 320, 330, 340, 350, 360]) {
  const cps: number[] = []; for (let s = 36 + sp; s < 3840; s += sp) cps.push(s);
  const bad = cps.filter((c) => [[622, 712], [880, 962], [2654, 2768]].some(([a, b]) => c >= a && c <= b));
  console.log('spacing', sp, 'cps', cps.join(','), 'in a flight span:', bad.join(',') || 'none');
}
// drift zone end moved to 612
(S.def as any).driftZones = [{ from: 262, to: 612, name: 'Buttress Alley' }, { from: 1040, to: 1140, name: 'Turnstile Tree' }, { from: 3120, to: 3440, name: 'The Lianas' }];
console.log('with drift 262-612:', validateRamps(S, ramps).join(' | ') || 'OK');
(S.def as any).rings = rings; console.log('rings again', validateRings(S).join(' | ') || 'OK', resolveRings(S).map((q: any) => `(${q.x.toFixed(1)}, ${q.y.toFixed(1)}, ${q.z.toFixed(1)}) yaw ${q.yaw.toFixed(3)}`).join('; '));
