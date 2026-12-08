// Critic (resumed run): the replacement placements, checked with the contract's own functions (read only):
// Fogline one plate kicker on Fort Hill's last crossing (s 2,890); Lantern a plate kicker on the promenade (s 200,
// the first-race fallback) and one on the Cable Drop's first crossing (s 2,680). E1 emulated; E3 as the critic's
// downhillCut (2 m/s on downhill corners and the 40 m before them, applied after the racing line, as slowband2.ts).
import { Track } from '/home/user/driftwing-gp/src/world/track.ts';
import { validateRamps, validateRings, resolveRings, rampFlightZones, nominalFlight } from '/home/user/driftwing-gp/src/world/placements.ts';
import { engineFields, fogline, lantern } from '../critic/bay.ts';

engineFields(true);
const PLATE = (s: number) => ({ s, kind: 'kicker' as const, len: 11, h: 1.7, style: 'plate' as const });
function downhillCut(track: Track, cut: number) {
  const n = track.n, mark = new Uint8Array(n), pre = Math.round(40 / track.ds);
  for (let i = 0; i < n; i++) if (Math.abs(track.curv[i]) > 1 / 40 && track.grade[i] < -0.04) for (let k = -pre; k <= 0; k++) mark[track.idx(i + k)] = 1;
  let m = 0;
  for (let i = 0; i < n; i++) if (mark[i]) { track.speed[i] = Math.max(6, track.speed[i] - cut); m++; }
  const runs: string[] = []; let a = -1;
  for (let i = 0; i <= n; i++) { const on = i < n && mark[i]; if (on && a < 0) a = i; if (!on && a >= 0) { runs.push(`${track.sAt(a).toFixed(0)}-${track.sAt(i - 1).toFixed(0)}`); a = -1; } }
  return { metres: m * track.ds, runs };
}
function report(label: string, t: Track) {
  const ramps = t.def.ramps ?? [];
  const probs = validateRamps(t).concat(validateRings(t));
  console.log(`\n== ${label}\n  problems: ${probs.length ? probs.join(' | ') : 'none'}`);
  const rings = resolveRings(t);
  (t.def.rings ?? []).forEach((r: any, k: number) => {
    const p = rings[k];
    if (!p) { console.log(`  ring ${k} ${JSON.stringify(r)}: null`); return; }
    const i = t.nearestGlobal(p.x, p.z);
    console.log(`  ring ${k} ${r.gate !== undefined ? 'gate ' + r.gate : 'ramp ' + r.ramp}: (${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)}) yaw ${p.yaw.toFixed(3)}; bottom ${(p.y - p.r - t.y[i]).toFixed(1)} m above the road at s ${t.sAt(i).toFixed(0)}`);
  });
  console.log(`  flight zones: ${rampFlightZones(t.def).map((z) => `${z.from.toFixed(0)}-${z.to.toFixed(0)} (top ${z.top})`).join(', ')}`);
  const cps = Array.from(t.checkpoints).map((i) => t.sAt(i));
  console.log(`  checkpoints: ${cps.map((s) => s.toFixed(0)).join(' ')}`);
  for (const r of ramps as any[]) {
    const inWin = cps.filter((s) => s >= r.s - 6 && s <= r.s + 76);
    const nf = nominalFlight(t, r);
    const i = t.idx(Math.round(r.s / t.ds));
    const k = (t.grade[t.idx(i - 2)] - t.grade[t.idx(i + 2)]) / (4 * t.ds);
    let maxAbove = 0;
    for (let q = 0; q <= 20; q++) {
      const tt = q / 20, sh = 16 * tt * tt * (1 - tt) * (1 - tt);
      const y = nf.start[1] + (nf.target[1] - nf.start[1]) * tt + nf.apex * sh;
      const j = t.idx(Math.round((r.s + 70 * tt) / t.ds));
      maxAbove = Math.max(maxAbove, y - t.y[j]);
    }
    console.log(`  kicker ${r.s}: race m ${(t.closed ? r.s : r.s - t.sAt(t.startIndex)).toFixed(0)}; road y ${t.y[i].toFixed(1)}, grade ${(t.grade[i] * 100).toFixed(1)} %, crest R ${k > 0.0005 ? (1 / k).toFixed(0) + ' m' : 'none'}; planned v ${t.speed[i].toFixed(1)} (min over the next 110 m ${Math.min(...Array.from({ length: 56 }, (_, q) => t.speed[t.idx(i + q)])).toFixed(1)}); nominal flight up to ${maxAbove.toFixed(1)} m above the road; checkpoints in [lip-6, lip+76]: ${inWin.length ? inWin.map((s) => s.toFixed(0)).join(', ') : 'none'}`);
  }
}
const F = new Track(fogline({ ramps: [PLATE(2890)], rings: [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }] }));
report('Fogline: plate 2,890', F);
for (const sp of [300, 310]) {
  const L = new Track(lantern({ gradeBrake: false, checkpointSpacing: sp, ramps: [PLATE(200), PLATE(2680)], rings: [{ gate: 0, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }] }));
  const cut = downhillCut(L, 2);
  report(`Lantern: plates 200 and 2,680, spacing ${sp}, downhillCut 2 (${cut.metres.toFixed(0)} m of road: ${cut.runs.join(', ')})`, L);
}
// the alternative a builder might reach for: a second Fogline kicker on the middle crossing
const F2 = new Track(fogline({ ramps: [PLATE(2740), PLATE(2890)], rings: [{ gate: 0, t: 0.5 }, { gate: 1, t: 0.5 }, { ramp: 0, t: 0.5 }, { ramp: 1, t: 0.5 }] }));
report('Fogline alternative: plates 2,740 and 2,890 (not adopted: the two-floor rule would cover most of Fort Hill)', F2);
engineFields(false);
