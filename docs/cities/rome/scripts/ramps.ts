// Rome: the ramps, the rings and the gate's glide, measured on the built track. A ramp (the
// framework's RampDef, as in the Madrid layout) is a full-width kicker that is always up: 22 m long,
// 1.4 m lip, every car launches; its flight is the existing glide from the lip to the landing.
// Usage: npx tsx ramps.ts [routeId]
import { Track, glideShape, GLIDE } from './romeTrack';
import { ROME_ROUTES, ROME_RAMPS, ROME_RINGS, type RampDef } from './romeRoutes';
import { LANDMARKS, footprintDist } from './romeLandmarks';
import { clamp, lerp, smoothstep } from '/home/user/driftwing-gp/src/core/math';

const id = process.argv[2] ?? 'rome-anello';
const track = new Track(ROME_ROUTES[id]());
const ds = track.ds;
const RAMP_LIP = 1.4, RAMP_LEN = 22, TUBE = 4.6;
const deg = (r: number) => (r * 180) / Math.PI;
const compass = (dx: number, dz: number) => ((deg(Math.atan2(dx, -dz)) % 360) + 360) % 360; // 0 = north (-z), 90 = east
const kmh = (v: number) => (v * 3.6).toFixed(0);

interface Glide { name: string; lip: [number, number, number]; land: [number, number, number]; iL: number; iT: number; apex: number; computed: number; span: number }
function glideY(g: Glide, t: number) { return lerp(g.lip[1], g.land[1], t) + g.apex * glideShape(t); }
function glideXZ(g: Glide, t: number) { return { x: lerp(g.lip[0], g.land[0], t), z: lerp(g.lip[2], g.land[2], t) }; }

function rampGlide(r: RampDef): Glide {
  const iL = track.nearestGlobal(r.at[0], r.at[1]);
  const iT = track.nearestGlobal(r.land[0], r.land[1]);
  const lip: [number, number, number] = [track.x[iL], track.y[iL] + RAMP_LIP, track.z[iL]];
  const land: [number, number, number] = [track.x[iT], track.y[iT] + 0.2, track.z[iT]];
  const span = Math.hypot(land[0] - lip[0], land[2] - lip[2]);
  let apex = 5;
  for (let k = 2; k < 64; k++) {
    const t = k / 64;
    const x = lerp(lip[0], land[0], t), z = lerp(lip[2], land[2], t);
    const ground = Math.max(0, track.terrainHeight(x, z));
    const clearance = 0.4 + 3.6 * smoothstep(0.03, 0.3, Math.min(t, 1 - t));
    const need = ground + clearance - lerp(lip[1], land[1], t);
    if (need > 0) apex = Math.max(apex, need / glideShape(t));
  }
  apex = Math.min(apex, GLIDE.maxApex);
  return { name: r.name, lip, land, iL, iT, apex: Math.max(apex, r.minApex ?? 0), computed: apex, span };
}

function report(g: Glide, extra = '') {
  const dx = g.land[0] - g.lip[0], dz = g.land[2] - g.lip[2];
  const yaw = Math.atan2(dx, dz); // the game's yaw (WingGate.bearing, car.heading): atan2(dx, dz)
  console.log(`${g.name}: lip s=${(g.iL * ds).toFixed(0)} (${g.lip[0].toFixed(1)}, ${(g.lip[1]).toFixed(1)}, ${g.lip[2].toFixed(1)}) land s=${(g.iT * ds).toFixed(0)} (${g.land[0].toFixed(1)}, ${g.land[1].toFixed(1)}, ${g.land[2].toFixed(1)}) span ${g.span.toFixed(0)} m, road ${(track.forward(g.iL, g.iT) * ds).toFixed(0)} m, apex computed ${g.computed.toFixed(1)} -> used ${g.apex.toFixed(1)}; compass ${compass(dx, dz).toFixed(0)}deg (yaw ${yaw.toFixed(3)} rad); drop ${(g.land[1] - g.lip[1]).toFixed(1)}; speed profile at lip ${kmh(track.speed[g.iL])} km/h ${extra}`);
  const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
  const bearing = Math.atan2(dx, dz);
  const lipErr = deg(Math.abs(wrap(bearing - Math.atan2(track.tx[g.iL], track.tz[g.iL]))));
  const landErr = deg(Math.abs(wrap(bearing - Math.atan2(track.tx[g.iT], track.tz[g.iT]))));
  console.log(`   heading error: lip ${lipErr.toFixed(1)} deg, landing ${landErr.toFixed(1)} deg; road radius at the lip ${(1 / Math.max(1e-6, Math.abs(track.curv[g.iL]))).toFixed(0)} m`);
  const prof: string[] = [];
  for (let k = 0; k <= 8; k++) {
    const t = k / 8, p = glideXZ(g, t), y = glideY(g, t);
    const ground = Math.max(0, track.terrainHeight(p.x, p.z));
    prof.push(`${(t * g.span).toFixed(0)}m:${(y - ground).toFixed(1)}`);
  }
  console.log(`   height over the road/ground along the glide: ${prof.join(' ')}`);
  const mid = glideXZ(g, 0.5), my = glideY(g, 0.5);
  console.log(`   glide midpoint (${mid.x.toFixed(1)}, ${my.toFixed(1)}, ${mid.z.toFixed(1)}): ${(my - Math.max(0, track.terrainHeight(mid.x, mid.z))).toFixed(1)} m over the ground`);
  // landmarks near the glide: horizontal clearance from the tube, or the headroom over it
  for (const lm of LANDMARKS) {
    let best = Infinity, bt = 0;
    for (let k = 0; k <= 200; k++) {
      const t = k / 200, p = glideXZ(g, t);
      const d = footprintDist(lm, p.x, p.z);
      if (d < best) { best = d; bt = t; }
    }
    if (best > 40) continue;
    if (lm.overhead && best < 0) {
      let room = Infinity;
      for (let k = 0; k <= 200; k++) {
        const t = k / 200, p = glideXZ(g, t);
        if (footprintDist(lm, p.x, p.z) < TUBE) room = Math.min(room, lm.overhead.underside - (glideY(g, t) + TUBE));
      }
      console.log(`   ${lm.name}: the glide passes under it at t ${bt.toFixed(2)}; underside ${lm.overhead.underside} m, room over the tube's top ${room.toFixed(1)} m`);
    } else console.log(`   ${lm.name}: ${(best - TUBE).toFixed(1)} m from the glide tube at t ${bt.toFixed(2)}`);
  }
  return g;
}

console.log(`--- ${id}: the wing gate`);
for (const gt of track.gates) {
  const g: Glide = { name: 'Gate: Volo del Colosseo', lip: gt.start as [number, number, number], land: gt.target as [number, number, number], iL: gt.launch, iT: gt.land, apex: gt.apex, computed: gt.apex, span: gt.span };
  report(g, `(kicker ${(gt.kickFrom * ds).toFixed(0)}..${(gt.launch * ds).toFixed(0)}, side ${gt.side}, min speed ${kmh(gt.minSpeed)} km/h)`);
}
console.log(`--- ${id}: ramps`);
for (const r of ROME_RAMPS[id] ?? []) {
  const g = rampGlide(r);
  report(g, `(kicker ${(track.idx(g.iL - Math.round(RAMP_LEN / ds)) * ds).toFixed(0)}..${(g.iL * ds).toFixed(0)}, min speed ${kmh(r.minSpeed ?? GLIDE.minSpeed)} km/h)`);
}
console.log(`--- ${id}: rings`);
for (const rg of ROME_RINGS[id] ?? []) {
  const i = track.nearestGlobal(rg.at[0], rg.at[2]);
  const ground = Math.max(0, track.terrainHeight(rg.at[0], rg.at[2]));
  console.log(`${rg.name}: (${rg.at.map((v) => v.toFixed(1)).join(', ')}) yaw ${rg.yaw.toFixed(3)} r ${rg.radius}; ${(rg.at[1] - track.y[i]).toFixed(1)} m over the road at s ${(i * ds).toFixed(0)}, ${(rg.at[1] - ground).toFixed(1)} m over the ground under it; bottom ${(rg.at[1] - rg.radius - track.y[i]).toFixed(1)} m over the road`);
}
// checkpoints must stay out of every glide (lip - 6 m .. landing + 6 m)
const cps = track.checkpoints.map((c) => c * ds);
console.log(`checkpoints (s): ${cps.map((c) => c.toFixed(0)).join(', ')}; start index ${track.startIndex} finish ${track.finishIndex * ds}`);
for (const r of ROME_RAMPS[id] ?? []) {
  const g = rampGlide(r);
  const a = g.iL * ds - 6, b = g.iT * ds + 6;
  const bad = cps.filter((c) => c > a && c < b);
  if (bad.length) console.log(`  CHECKPOINT inside ${r.name}: ${bad.join(', ')}`);
}
void clamp;
