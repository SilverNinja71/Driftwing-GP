// Plan-view clearance of every landmark box to each route's corridor (asphalt + shoulder) and glide line,
// as scripts/check-world.ts does: scenery 4 m, glide 4.6 m. Also prints key sample positions.
import { Track, GLIDE, glideShape } from './track';
import { laguna, ponteLungo } from './vroutes';
import { LANDMARKS } from './landmarks';
import { naturalHeight } from './veniceRegion';

const SCENERY_CLEARANCE = 4, GLIDE_HALF_WIDTH = 4.6;
const tracks = [new Track(laguna()), new Track(ponteLungo())];
function boxDist(px: number, pz: number, m: { x: number; z: number; w?: number; d?: number }) {
  const hw = (m.w ?? 0) / 2, hd = (m.d ?? 0) / 2;
  const dx = Math.max(0, Math.abs(px - m.x) - hw), dz = Math.max(0, Math.abs(pz - m.z) - hd);
  return Math.hypot(dx, dz);
}
for (const t of tracks) {
  console.log(`\n== ${t.def.id} (n ${t.n}, ds ${t.ds.toFixed(3)})`);
  for (const m of LANDMARKS) {
    if (m.route && m.route !== t.def.id) continue;
    if (m.kind === 'ring') continue;
    let worst = Infinity, at = 0;
    for (let i = 0; i < t.n; i++) {
      const d = boxDist(t.x[i], t.z[i], m) - (t.halfW[i] + t.shoulder);
      if (d < worst) { worst = d; at = i; }
    }
    let gWorst = Infinity;
    for (const g of t.gates) for (let k = 0; k <= 200; k++) {
      const u = k / 200, x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
      gWorst = Math.min(gWorst, boxDist(x, z, m));
    }
    const land = m.kind === 'water' ? 'water' : naturalHeight(m.x, m.z) >= 0 ? 'land' : 'WATER';
    const flag = (m.kind !== 'over' && worst < SCENERY_CLEARANCE) || gWorst < GLIDE_HALF_WIDTH ? '  <-- CHECK' : '';
    if (worst < 60 || gWorst < 40 || flag) console.log(`${m.tag.padEnd(4)} road ${worst.toFixed(1).padStart(6)} m (at ${(at * t.ds).toFixed(0)} m)  glide ${gWorst === Infinity ? '-' : gWorst.toFixed(1)} m  ${land}${flag}  ${m.name}`);
  }
  for (const g of t.gates) {
    console.log(`gate: lip (${g.start.map((v) => v.toFixed(1)).join(', ')}), target (${g.target.map((v) => v.toFixed(1)).join(', ')}), bearing ${(g.bearing * 180 / Math.PI).toFixed(1)} deg, span ${g.span.toFixed(0)}, apex ${g.apex.toFixed(1)}, side ${g.side}`);
    for (const u of [0.25, 0.5, 0.6, 0.75]) {
      const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
      const y = g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u);
      console.log(`  glide at ${u}: (${x.toFixed(1)}, y ${y.toFixed(1)}, ${z.toFixed(1)}), ground ${naturalHeight(x, z).toFixed(1)}`);
    }
  }
  const sAt = (x: number, z: number) => { const i = t.nearestGlobal(x, z); return `${(i * t.ds).toFixed(0)} m (${t.x[i].toFixed(0)}, ${t.y[i].toFixed(1)}, ${t.z[i].toFixed(0)}) heading ${(Math.atan2(t.tx[i], -t.tz[i]) * 180 / Math.PI).toFixed(0)} deg compass, speed ${t.speed[i].toFixed(0)} m/s`; };
  const pts: [string, number, number][] = t.closed
    ? [['S/F', 10, 121], ['R1 crest', 147, 121], ['Greci corner', 340, 95], ['north leg', 352, -20], ['Lorenzo corner', 335, -140], ['Palazzo bridge', 136, -153], ['Leoncini in', 50, -140], ['Leoncini out', -65, -72], ['arch', -201, -70], ['R2 crest', -328, -70], ['campo corner in', -598, -72], ['campo apex', -640, -48], ['Foscari bridge', -655, -5], ['Zattere corner', -636, 160], ['Zattere', -570, 190], ['San Trovaso', -546, 190], ['kicker lip', -418, 190], ['Punta corner', -395, 182], ['Ponte di Legno', -328, 40], ['Molo corner', -258, 115], ['glide target', -224, 121]]
    : [['first pt', -2560, -640], ['grid', -2524, -644], ['shore', -2356, -666], ['islet', -2050, -691], ['Porta di Terra', -1515, -728], ['Piazzale left', -1440, -770], ['bank right', -1340, -840], ['Riva del Vin', -1016, -774], ['Ca Dorata', -870, -712], ['turn south', -720, -605], ['Campo San Polo', -650, -345], ['R3 crest', -668, -150], ['campo', -655, -40], ['Zattere corner', -636, 160], ['kicker lip', -418, 190], ['glide target', -224, 121], ['finish', -120, 121], ['last pt', -90, 121]];
  for (const [n, x, z] of pts) console.log(`  ${n.padEnd(16)} ${sAt(x, z)}`);
  if (!t.closed) console.log(`  start ${(t.startIndex * t.ds).toFixed(0)} m, finish ${(t.finishIndex * t.ds).toFixed(0)} m, run-off end (${t.x[t.n - 1].toFixed(0)}, ${t.z[t.n - 1].toFixed(0)}), stop point (${t.x[t.finishIndex + Math.round(200 / t.ds)].toFixed(0)}, ${t.z[t.finishIndex + Math.round(200 / t.ds)].toFixed(0)})`);
}
