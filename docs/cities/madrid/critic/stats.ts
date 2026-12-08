// Critic's numbers for Madrid: geometry, gate, ramps, rings, checkpoints, on the real Track.
import { Track, GLIDE, glideShape } from './src/world/track';
import { validateRamps, validateRings, rampSpots, rampFlightZones, nominalFlight } from './src/world/placements';
import { paseo, anillo, PASEO, land } from './madrid';
import type { RouteDef } from './src/world/track';

const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const deg = (r: number) => (r * 180 / Math.PI).toFixed(1);

export function report(def: RouteDef, label = def.id) {
  const t = new Track(def);
  const s0 = t.sAt(t.startIndex);
  const raceLen = t.closed ? t.length : t.sAt(t.finishIndex) - s0;
  console.log(`\n=== ${label}: length ${t.length.toFixed(0)} m, race ${raceLen.toFixed(0)} m, n ${t.n}, ds ${t.ds.toFixed(3)}, start s ${s0.toFixed(0)}, raceEnd s ${t.sAt(t.raceEnd).toFixed(0)}`);
  // corners: local minima of radius below 120
  let minR = Infinity, minRs = 0;
  const corners: string[] = [];
  const end = t.closed ? t.n : t.raceEnd;
  for (let i = 0; i < end; i++) {
    const r = 1 / Math.max(Math.abs(t.curv[i]), 1e-6);
    if (r < minR) { minR = r; minRs = t.sAt(i); }
    const rp = 1 / Math.max(Math.abs(t.curv[t.idx(i - 1)]), 1e-6), rn = 1 / Math.max(Math.abs(t.curv[t.idx(i + 1)]), 1e-6);
    if (r < 120 && r <= rp && r < rn) corners.push(`s${t.sAt(i).toFixed(0)} R${r.toFixed(1)} ${t.curv[i] > 0 ? 'R' : 'L'} v${(t.speed[i] * 3.6).toFixed(0)}`);
  }
  console.log(`min R ${minR.toFixed(1)} at s ${minRs.toFixed(0)}; corners (<120 m): ${corners.join(', ')}`);
  let maxG = 0, maxGs = 0, ymin = Infinity, ymax = -Infinity, br = 0;
  for (let i = 0; i < end; i++) {
    if (Math.abs(t.grade[i]) > maxG) { maxG = Math.abs(t.grade[i]); maxGs = t.sAt(i); }
    ymin = Math.min(ymin, t.y[i]); ymax = Math.max(ymax, t.y[i]);
    if (t.bridge[i]) br++;
  }
  console.log(`max grade ${(maxG * 100).toFixed(1)}% at s ${maxGs.toFixed(0)}; y ${ymin.toFixed(1)}..${ymax.toFixed(1)}; bridge samples ${br} (${(br * t.ds).toFixed(0)} m)`);
  // bridge runs
  const runs: string[] = [];
  for (let i = 0; i < end; i++) if (t.bridge[i] && !t.bridge[t.idx(i - 1)]) { let j = i; while (j < end && t.bridge[j]) j++; runs.push(`${t.sAt(i).toFixed(0)}-${t.sAt(j).toFixed(0)}`); }
  console.log(`bridges: ${runs.join(', ') || 'none'}`);
  // speeds: min profile speed, lap time estimate along the profile
  let time = 0;
  const i0 = t.closed ? 0 : t.startIndex, i1 = t.closed ? t.n : t.finishIndex;
  for (let i = i0; i < i1; i++) time += t.ds / Math.max(t.speed[t.idx(i)], 1);
  console.log(`profile time (no gate) ${time.toFixed(1)} s, avg ${(raceLen / time * 3.6).toFixed(0)} km/h`);
  // gates
  t.gates.forEach((g, k) => {
    const lipS = t.sAt(g.launch), landS = t.sAt(g.land);
    const round = t.closed ? ((g.land - g.launch + t.n) % t.n) * t.ds : landS - lipS;
    const hL = t.pointAt(g.launch).heading, hT = t.pointAt(g.land).heading;
    // max terrain under the line
    let maxGround = -Infinity, at = 0;
    for (let q = 0; q <= 64; q++) { const f = q / 64; const x = g.start[0] + (g.target[0] - g.start[0]) * f, z = g.start[2] + (g.target[2] - g.start[2]) * f; const h = land.height(x, z); if (h > maxGround) { maxGround = h; at = f; } }
    const midY = (g.start[1] + g.target[1]) / 2 + g.apex;
    console.log(`gate ${k}: lip s ${lipS.toFixed(0)} (race ${(lipS - (t.closed ? 0 : s0)).toFixed(0)}), kickFrom s ${t.sAt(g.kickFrom).toFixed(0)}, land s ${landS.toFixed(0)}, span ${g.span.toFixed(1)}, road round ${round.toFixed(0)} (x${(round / g.span).toFixed(2)}), apex ${g.apex.toFixed(1)} (max ${GLIDE.maxApex}), side ${g.side}, inSide ${g.inSide}`);
    console.log(`   lip y ${g.start[1].toFixed(1)} target y ${g.target[1].toFixed(1)}; mid-glide y ${midY.toFixed(1)}; max natural ground under line ${maxGround.toFixed(1)} at t ${at.toFixed(2)}; profile speed at lip ${(t.speed[g.launch] * 3.6).toFixed(0)} km/h (${t.speed[g.launch].toFixed(1)} m/s, min ${g.minSpeed}); speed 40 m before lip ${(t.speed[t.idx(g.launch - Math.round(40 / t.ds))]).toFixed(1)}`);
    console.log(`   heading err at lip ${deg(wrap(g.bearing - hL))} deg (max ${deg(GLIDE.maxHeadingError)}), at landing ${deg(wrap(g.bearing - hT))} deg; holo s ${t.sAt(g.holo.from).toFixed(0)}-${t.sAt(g.holo.to).toFixed(0)}`);
    // glide line heights at t=0.25,0.5,0.75
    const pts = [0.1, 0.25, 0.5, 0.75, 0.9].map((f) => { const x = g.start[0] + (g.target[0] - g.start[0]) * f, z = g.start[2] + (g.target[2] - g.start[2]) * f; const y = g.start[1] + (g.target[1] - g.start[1]) * f + g.apex * glideShape(f); return `t${f}: (${x.toFixed(0)},${z.toFixed(0)}) y${y.toFixed(1)} ground ${land.height(x, z).toFixed(1)}`; });
    console.log(`   ${pts.join(' | ')}`);
  });
  console.log(`checkpoints (s): ${t.checkpoints.map((i) => t.sAt(i).toFixed(0)).join(', ')}`);
  console.log(`drift zones: ${t.zones.map((z) => `${z.name} ${z.from}-${z.to}`).join('; ')}`);
  console.log(`validateRamps: ${JSON.stringify(validateRamps(t), null, 0)}`);
  console.log(`validateRings: ${JSON.stringify(validateRings(t), null, 0)}`);
  const spots = rampSpots(t).map((r) => `${r.from.toFixed(0)}-${r.to.toFixed(0)}`);
  console.log(`rampSpots (road s): ${spots.join(', ')}`);
  console.log(`flight zones: ${rampFlightZones(def).map((z) => `${z.from}-${z.to}`).join(', ')}`);
  for (const r of def.ramps ?? []) {
    const nf = nominalFlight(t, r);
    console.log(`  ramp s${r.s} (race ${(r.s - (t.closed ? 0 : s0)).toFixed(0)}): profile ${t.speed[Math.round(r.s / t.ds)].toFixed(1)} m/s, road y ${t.y[Math.round(r.s / t.ds)].toFixed(1)}, start (${nf.start.map((v) => v.toFixed(0)).join(',')}) target (${nf.target.map((v) => v.toFixed(0)).join(',')})`);
  }
  return t;
}

if (process.argv[1]?.endsWith('stats.ts')) {
  report(paseo());
  report(anillo());
}
