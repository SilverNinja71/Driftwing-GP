// Scratch (GAMEPLAY.md): Venice's crests against the CURRENT contract's validateRamps rules (2026-12-07 22:46 revision:
// RampSite kind 'crest', launch window 25 m before to 20 m past the top, D = clamp(flight * v / 35, 30, 90)).
import { Track } from './src/world/track';
import { laguna, ponteLungo } from './src/world/vroutes';

const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const hd = (t: any, i: number) => Math.atan2(t.tx[i], t.tz[i]);
function check(name: string, t: any, def: any, sTop: number, flight: number, startShift = 0) {
  const ds = t.ds, closed = t.closed, n = t.n;
  const idx = (s: number) => t.idx(Math.round(s / ds));
  const raceLen = closed ? t.length : (t.finishIndex - t.startIndex) * ds;
  const off = closed ? 0 : t.startIndex * ds;
  const errs: string[] = [], info: string[] = [];
  const first = sTop - 25, last = sTop + 20;
  const raceFirst = first - off - startShift, raceTop = sTop - off - startShift;
  if (raceFirst < 150) errs.push(`1 room: first launch point at race m ${raceFirst.toFixed(0)} < 150`);
  if (raceTop > raceLen - 250) errs.push(`1 room: s past race length - 250`);
  let turn = 0; const h0 = hd(t, idx(first));
  for (let s = first; s <= last + 105; s += ds) turn = Math.max(turn, Math.abs(wrap(hd(t, idx(s)) - h0)));
  info.push(`turn ${turn.toFixed(3)} rad (${first}..${last + 105})`);
  if (turn > 0.25) errs.push(`2 straight: turns ${turn.toFixed(3)} rad`);
  let minHw = 99; for (let s = first + 30; s <= last + 110; s += ds) minHw = Math.min(minHw, t.halfW[idx(s)]);
  if (minHw < 4) errs.push(`3 room to land: halfW ${minHw.toFixed(1)}`);
  const v0 = Math.min(t.speed[idx(sTop)], 55, !closed && raceTop < 400 ? Math.sqrt(10 * Math.max(1, raceTop)) : 1e9);
  let minV = 99, minAt = 0; for (let s = sTop; s <= sTop + 110; s += ds) { const v = t.speed[idx(s)]; if (v < minV) { minV = v; minAt = s; } }
  info.push(`v0 ${v0.toFixed(1)}, profile min ${minV.toFixed(1)} at s ${minAt}`);
  if (minV < v0 - 2) errs.push(`4 braking in the air: profile ${minV.toFixed(1)} < v0 - 2 = ${(v0 - 2).toFixed(1)} at s ${minAt}`);
  for (const g of t.gates) for (const gi of [g.kickFrom, g.launch, g.land]) {
    const gs = gi * ds; let d = Math.max(0, Math.max(first - 15 - gs, gs - (last + 105)));
    if (closed) { const alt = Math.min(Math.abs(gs + t.length - (first - 15)), Math.abs(gs - t.length - (last + 105))); if (!(gs >= first - 15 && gs <= last + 105)) d = Math.min(d, alt); }
    if (d < 60) errs.push(`5 gates: gate mark ${gs.toFixed(0)} within ${d.toFixed(0)} m of the span`);
  }
  for (const z of def.driftZones ?? []) if (last + 90 >= z.from && first <= z.to) errs.push('6 drift zone overlap');
  let worst = 0, worstD = 0;
  for (const D of [30, 50, 70, 90]) {
    const i0 = idx(sTop), i1 = idx(sTop + D);
    const ax = t.x[i0], az = t.z[i0], bx = t.x[i1], bz = t.z[i1];
    for (let k = 0; k <= D / ds; k++) { const u = (k * ds) / D; const x = ax + (bx - ax) * u, z = az + (bz - az) * u; const i = idx(sTop + k * ds); const l = Math.abs((x - t.x[i]) * t.rx[i] + (z - t.z[i]) * t.rz[i]); const over = l - (t.halfW[i] - 2.6); if (over > worst) { worst = over; worstD = D; } }
  }
  if (worst > 0) errs.push(`7 over the asphalt: a ${worstD} m flight leaves by ${worst.toFixed(1)} m`);
  const grade = (s: number) => (t.y[idx(s + ds)] - t.y[idx(s - ds)]) / (2 * ds);
  const kappa = (grade(sTop - 4) - grade(sTop + 4)) / 8;
  const lift = kappa > 0 ? Math.sqrt(9.81 / kappa) : Infinity;
  const yTop = t.y[idx(sTop)], yA = t.y[idx(sTop - 20)], yB = t.y[idx(sTop + 20)];
  info.push(`crest kappa ${kappa.toFixed(4)}, lift-off ${lift.toFixed(1)} m/s, top ${yTop.toFixed(2)} vs ${yA.toFixed(2)}/${yB.toFixed(2)}`);
  if (lift > Math.min(45, v0 - 8)) errs.push(`10 crest: lift-off ${lift.toFixed(1)} > ${Math.min(45, v0 - 8).toFixed(1)}`);
  if (yTop - Math.max(yA, yB) < 0.3) errs.push(`10 crest: top only ${(yTop - Math.max(yA, yB)).toFixed(2)} m above the road 20 m away`);
  for (const v of [35, 47, 55, 65]) { const D = clamp(flight * v / 35, 30, 90); const iL = idx(sTop + D); info.push(`v ${v}: D ${D.toFixed(0)} lands s ${(sTop + D).toFixed(0)} (halfW ${t.halfW[iL].toFixed(1)}, profile ${t.speed[iL].toFixed(1)})`); }
  console.log(`${name} crest at s ${sTop} (race ${raceTop}): ${errs.length ? 'FAIL ' + errs.join('; ') : 'ok'}\n   ${info.join('\n   ')}`);
}
const L: any = new Track(laguna()), P: any = new Track(ponteLungo());
const dl = (laguna() as any), dp = (ponteLungo() as any);
check('R1 Ponte dei Fanali', L, dl, 136, 60);
check('R2 Ponte Grande', L, dl, 1261, 80);
check('R3 Ponte delle Sfide', P, dp, 2412, 70);
for (const sh of [-20, -40]) check(`R1 with the line ${-sh} m west`, L, dl, 136, 60, sh);
// the speed profile along the Riva, for rule 4
const row: string[] = []; for (let s = 100; s <= 340; s += 10) row.push(`${s}:${L.speed[L.idx(Math.round(s / L.ds))].toFixed(0)}`);
console.log('Riva speed profile (s:m/s):', row.join(' '));
const row3: string[] = []; for (let s = 2380; s <= 2560; s += 10) row3.push(`${s}:${P.speed[P.idx(Math.round(s / P.ds))].toFixed(0)}`);
console.log('R3 speed profile (s:m/s):', row3.join(' '));
