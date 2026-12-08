// Critic (resumed run): where can plate kickers go once the drawbridge Leaps go (the lead: New York keeps the
// canal bascule, the bay city takes its hill crests)? The contract's own rampSpots/validateRamps/validateRings
// (read only) on both routes, E1 emulated, E3 off. Also the crossings' crest throw and the checkpoints.
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { rampSpots, validateRamps, validateRings, resolveRings, rampFlightZones, nominalFlight } from '/home/user/driftwing-gp/src/world/placements.ts';
import { engineFields, fogline, lantern } from '../critic/bay.ts';

engineFields(true);
const LEAP = (s: number, h = 1.7, len = 11) => ({ s, kind: 'kicker' as const, len, h, style: 'plate' as const });

function crestAt(t: Track, s: number) {
  const i = t.idx(Math.round(s / t.ds));
  const k = (t.grade[t.idx(i - 2)] - t.grade[t.idx(i + 2)]) / (4 * t.ds);
  return k;
}
function describe(label: string, t: Track) {
  const s0 = t.sAt(t.startIndex);
  console.log(`\n== ${label}: start s ${s0.toFixed(0)}, race end s ${t.closed ? t.length.toFixed(0) : t.sAt(t.finishIndex).toFixed(0)}`);
  console.log('  default-kicker spots (s runs):', rampSpots(t).map((r) => `${r.from.toFixed(0)}-${r.to.toFixed(0)}`).join(', '));
  const cps = (t as any).checkpoints ?? (t as any).cps;
  if (cps) console.log('  checkpoints at s:', Array.from(cps as ArrayLike<number>).map((i: number) => t.sAt(i).toFixed(0)).join(' '));
}
function profile(t: Track, from: number, to: number, step = 10) {
  const out: string[] = [];
  for (let s = from; s <= to; s += step) {
    const i = t.idx(Math.round(s / t.ds));
    const k = crestAt(t, s);
    out.push(`${s}:${t.y[i].toFixed(1)}/${(t.grade[i] * 100).toFixed(0)}%${k > 0.004 ? `/R${(1 / k).toFixed(0)}` : ''}/v${t.speed[i].toFixed(0)}`);
  }
  console.log('  ' + out.join(' '));
}
function tryKickers(label: string, mk: (ramps: any[], rings: any[]) => any, ramps: any[], rings: any[]) {
  const t = new Track(mk(ramps, rings));
  const pr = validateRamps(t, ramps);
  const rr = validateRings(t);
  const res = resolveRings(t).map((p) => (p ? `(${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}) yaw ${p.yaw.toFixed(3)}` : 'null'));
  const fz = rampFlightZones(t.def).map((z) => `${z.from.toFixed(0)}-${z.to.toFixed(0)}`);
  const cps = ((t as any).checkpoints ?? []) as number[];
  const cpIn = ramps.flatMap((r) => Array.from(cps).map((i) => t.sAt(i)).filter((s) => s >= r.s - 6 && s <= r.s + 76).map((s) => `${s.toFixed(0)} (ramp ${r.s})`));
  console.log(`  ${label}: ramps ${JSON.stringify(ramps.map((r) => [r.s, r.h, r.len]))} -> problems ${JSON.stringify(pr.concat(rr))}`);
  console.log(`     rings ${res.join('; ')}; flight zones ${fz.join(', ')}; checkpoints in a ramp window: ${cpIn.join(', ') || 'none'}`);
  for (const r of ramps) { const nf = nominalFlight(t, r); console.log(`     ramp ${r.s}: lip (${nf.start.map((v) => v.toFixed(1)).join(', ')}) -> (${nf.target.map((v) => v.toFixed(1)).join(', ')}), crest R at lip ${(() => { const k = crestAt(t, r.s); return k > 0.0005 ? (1 / k).toFixed(0) + ' m (throws above ' + Math.sqrt(9.81 / k).toFixed(1) + ' m/s)' : 'none'; })()}`); }
}

const F = new Track(fogline({ ramps: [], rings: [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }] }));
describe('Fogline', F);
console.log('  Fort Hill Steps profile (s: y / grade / crest R / planned v):');
profile(F, 2540, 3080, 10);
const L = new Track(lantern({ gradeBrake: false, ramps: [], rings: [{ gate: 0, t: 0.5 }] }));
describe('Lantern', L);
console.log('  promenade profile:');
profile(L, 0, 330, 15);
console.log('  the Cable Drop profile:');
profile(L, 2580, 2940, 10);
