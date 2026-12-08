// Rome's sun and moon per event (the game's tod.ts formulas), the light on the Colosseum's glide-side
// face along the Volo del Colosseo (blockers: LAYOUT's landmark footprints and the terrain), and the
// sunset event solved so the sun sits on St Peter's dome from the Chariot Straight.
import { Track } from '../scripts/romeTrack';
import { ROME_ROUTES, L, COLOSSEUM, colosseumCentre, U } from '../scripts/romeRoutes';
import { naturalHeight } from '../scripts/romeRegion';
import { LANDMARKS, footprintDist } from '../scripts/romeLandmarks';
import { readFileSync, writeFileSync } from 'node:fs';
const D = Math.PI / 180;
const out: string[] = []; const log = (s: string) => { out.push(s); console.log(s); };
const dayT = (h: number) => (h - 6.2) / 12.9;
function sun(hour: number, yaw: number) {
  const t = dayT(hour), el = Math.sin(t * Math.PI) * 0.95, az = t * Math.PI + yaw;
  return { el, az, x: Math.cos(az) * Math.cos(el), y: Math.sin(el), z: Math.sin(az) * Math.cos(el) };
}
function moon(hour: number, yaw: number) {
  const mt = (hour + 12 - 6.2) / 12.9, c = Math.min(1, Math.max(0, mt));
  const el = Math.max(0.35, Math.sin(c * Math.PI) * 0.9), az = c * Math.PI + yaw + 0.4;
  return { el, az, x: Math.cos(az) * Math.cos(el), y: Math.sin(el), z: Math.sin(az) * Math.cos(el) };
}
const brg = (x: number, z: number) => (((Math.atan2(x, -z) / D) % 360) + 360) % 360;
/** yaw putting the sun at compass bearing b (deg) at hour h */
const yawFor = (b: number, h: number) => { let y = (b - 90) * D - dayT(h) * Math.PI; y = Math.atan2(Math.sin(y), Math.cos(y)); return y; };
function sunToward(x: number, y: number, z: number) {
  const elev = Math.atan2(y, Math.hypot(x, z));
  const t = 1 - Math.asin(Math.min(1, Math.max(-1, elev / 0.95))) / Math.PI;
  let yaw = Math.atan2(z, x) - t * Math.PI; yaw = Math.atan2(Math.sin(yaw), Math.cos(yaw));
  return { hour: 6.2 + t * 12.9, yaw };
}
// ---- blockers: terrain plus landmark blocks (top = ground at the centre + h)
const LM = LANDMARKS.filter((l) => !l.overhead).map((l) => ({ ...l, top: naturalHeight(l.x, l.z) + l.h }));
/** the elevation angle (deg) of the skyline seen from p toward bearing b, ignoring `skip` */
function skyline(px: number, py: number, pz: number, b: number, skip = '') {
  const dx = Math.sin(b * D), dz = -Math.cos(b * D);
  let best = -90, who = 'sky';
  for (let d = 3; d < 4000; d += Math.max(2, d * 0.01)) {
    const x = px + dx * d, z = pz + dz * d;
    let top = naturalHeight(x, z), w = 'terrain';
    for (const l of LM) if (l.name !== skip && footprintDist(l, x, z) <= 0 && l.top > top) { top = l.top; w = l.name; }
    const a = Math.atan2(top - py, d) / D;
    if (a > best) { best = a; who = w; }
  }
  return { a: best, who };
}
// ---- the Colosseum's face along the glide: the ellipse points on the glide's side (toward -R)
const cc = colosseumCentre(), uRot = Math.atan2(U[1], U[0]);
const ground = naturalHeight(cc.x + 0, cc.z) ; // piazza level near the amphitheatre
function facePoints() {
  const pts: { x: z; }[] = [] as any;
  const res: { x: number; z: number; nb: number; s: number }[] = [];
  for (let k = 0; k <= 24; k++) {
    // parameter round the ellipse's north half (v < 0 side = toward -R, the glide side)
    const th = Math.PI + (k / 24) * Math.PI; // from the west tip round the glide side to the east tip
    const u = COLOSSEUM.a * Math.cos(th), v = COLOSSEUM.b * Math.sin(th);
    const cs = Math.cos(uRot), sn = Math.sin(uRot);
    const x = cc.x + u * cs - v * sn, z = cc.z + u * sn + v * cs;
    // outward normal of the ellipse in local (u, v): (u / a^2, v / b^2)
    const nu = u / (COLOSSEUM.a ** 2), nv = v / (COLOSSEUM.b ** 2);
    const nx = nu * cs - nv * sn, nz = nu * sn + nv * cs;
    res.push({ x, z, nb: brg(nx, nz), s: COLOSSEUM.s + u });
  }
  void pts;
  return res;
}
const FACE = facePoints();
log(`Colosseum centre (${cc.x.toFixed(1)}, ${cc.z.toFixed(1)}), ground ${naturalHeight(cc.x, cc.z).toFixed(1)}; glide side face normals ${FACE[0].nb.toFixed(0)} (west tip) .. ${FACE[12].nb.toFixed(0)} (middle) .. ${FACE[24].nb.toFixed(0)} (east tip)`);
/** share of the glide-side face (points with s 480..680, three heights) in direct sun, and the mean N.L */
function faceLight(hour: number, yaw: number) {
  const S = sun(hour, yaw), b = brg(S.x, S.z), el = S.el / D;
  let lit = 0, n = 0, ndl = 0; const blockers = new Map<string, number>();
  for (const p of FACE) {
    if (p.s < 470 || p.s > 680) continue;
    const g = naturalHeight(p.x, p.z);
    for (const hf of [0.15, 0.5, 0.85]) {
      const y = g + COLOSSEUM.h * hf;
      const nl = Math.max(0, Math.sin(p.nb * D) * S.x + -Math.cos(p.nb * D) * S.z); // horizontal normal
      n++;
      if (nl <= 0.02) continue; // faces away
      const sk = skyline(p.x + Math.sin(p.nb * D) * 2, y, p.z - Math.cos(p.nb * D) * 2, b, 'Colosseum');
      if (sk.a < el) { lit++; ndl += nl; } else blockers.set(sk.who, (blockers.get(sk.who) ?? 0) + 1);
    }
  }
  return { b, el, lit: lit / n, ndl: lit ? ndl / lit : 0, blockers: [...blockers].sort((a, c) => c[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ') };
}
// ---- tracks and lap clocks
const T = { 'rome-anello': new Track(ROME_ROUTES['rome-anello']()), 'rome-trionfi': new Track(ROME_ROUTES['rome-trionfi']()) } as Record<string, any>;
// flying-lap clock on the circuit from LAYOUT's lap profile (v every 10 m), the gate flown (-4.2 s after s 680)
const prof = readFileSync(new URL('../out/lap-rome-anello.txt', import.meta.url), 'utf8').trim().split('\n').map((l) => l.trim().split(/\s+/)).map((a) => ({ s: Number(a[0]), v: Number(a[a.length - 1]) }));
const fly = (s: number) => { let t = 0; for (const p of prof) { if (p.s >= s) break; t += 10 / (p.v / 3.6); } return s > 680 ? t - 4.2 : t; };
const FLY_LAP = fly(3156);
log(`Circuit flying lap at the AI's speed profile, gate flown: ${FLY_LAP.toFixed(1)} s (standing lap 1 with the gate: 102.6 s, LAYOUT 2.6)`);
const at = (id: string, s: number) => { const t = T[id]; const i = Math.min(t.n - 1, Math.max(0, Math.round((((s % t.length) + t.length) % t.length) / t.ds))); return { x: t.x[i], y: t.y[i], z: t.z[i], i }; };
// ---- events
interface Ev { id: string; route: string; laps: number; from: number; to: number; yaw: number; note: string; s0?: number; s1?: number }
const EVENTS: Ev[] = [
  { id: 'rome-oro (LAYOUT: 18.7-19.5, 300 deg)', route: 'rome-anello', laps: 1, from: 18.7, to: 19.5, yaw: Math.PI + Math.PI / 6 - dayT(18.7) * Math.PI, note: 'LAYOUT' },
  { id: 'rome-oro (proposed: 18.2-19.3, 312 deg at the glide)', route: 'rome-anello', laps: 1, from: 18.2, to: 19.3, yaw: yawFor(312, 18.2 + 1.1 * 0.17), note: 'proposed' },
  { id: 'rome-trionfo (9.5-10.3, yaw 0)', route: 'rome-trionfi', laps: 1, from: 9.5, to: 10.3, yaw: 0, note: '', s0: 36, s1: 3030 },
  { id: 'rome-sampietrini (7.2-8.0, yaw 0)', route: 'rome-trionfi', laps: 1, from: 7.2, to: 8.0, yaw: 0, note: '', s0: 36, s1: 3030 },
  { id: 'rome-sampietrini (proposed: 7.2-8.0, yaw 0.30: the sun over the Colosseum from the avenue)', route: 'rome-trionfi', laps: 1, from: 7.2, to: 8.0, yaw: 0.30, note: '', s0: 36, s1: 3030 },
];
const NAMED: [string, number][] = [['grid/line', 0], ['Basilica of Maxentius', 238], ['gate lip', 414], ['glide mid', 547], ['landing', 680], ['carousel', 880], ['Arch of Constantine', 1235], ['aqueduct arch', 1383], ['Porta Capena', 1575], ['Chariot Straight mid', 1825], ['Forum Boarium', 2100], ['R3 lip', 2263], ['quay', 2400], ['Ponte Fabricio', 2453], ['tunnel mid', 2670], ['hairpin', 2897], ['line', 3156]];
for (const e of EVENTS) {
  log(`\n${e.id}  sunYaw ${e.yaw.toFixed(3)}`);
  const t = T[e.route];
  if (e.route === 'rome-anello') {
    for (const [name, s] of NAMED) {
      const p = s / (t.length * e.laps), h = e.from + (e.to - e.from) * p, S = sun(h, e.yaw), P = at(e.route, s);
      const sk = skyline(P.x, P.y + 1.2, P.z, brg(S.x, S.z));
      const j = Math.min(t.n - 2, P.i), hd = brg(t.x[j + 1] - t.x[j], t.z[j + 1] - t.z[j]);
      let rel = brg(S.x, S.z) - hd; rel = ((rel + 540) % 360) - 180;
      log(`  ${name.padEnd(22)} s ${String(s).padStart(4)} h ${h.toFixed(2)} sun el ${(S.el / D).toFixed(1).padStart(5)} brg ${brg(S.x, S.z).toFixed(0)} (road ${hd.toFixed(0)}, sun ${rel >= 0 ? '+' : ''}${rel.toFixed(0)} off the nose)  skyline ${sk.a.toFixed(1)} (${sk.who}) -> car ${S.el / D > sk.a ? 'in sun' : 'in shade'}`);
    }
    for (const s of [414, 480, 547, 614, 680]) {
      const h = e.from + (e.to - e.from) * (s / t.length), f = faceLight(h, e.yaw);
      log(`  glide-side face at s ${s} (h ${h.toFixed(2)}, sun ${f.b.toFixed(0)}/${f.el.toFixed(1)} deg): ${(f.lit * 100).toFixed(0)} % in sun, mean N.L ${f.ndl.toFixed(2)}${f.blockers ? `; shaded by ${f.blockers}` : ''}`);
    }
  } else {
    for (const k of [0, 0.15, 0.3, 0.45, 0.51, 0.6, 0.75, 0.9, 1]) {
      const s = e.s0! + (e.s1! - e.s0!) * k, h = e.from + (e.to - e.from) * k, S = sun(h, e.yaw), P = at(e.route, s);
      const j = Math.min(t.n - 2, P.i), hd = brg(t.x[j + 1] - t.x[j], t.z[j + 1] - t.z[j]);
      let rel = brg(S.x, S.z) - hd; rel = ((rel + 540) % 360) - 180;
      const sk = skyline(P.x, P.y + 1.2, P.z, brg(S.x, S.z));
      log(`  p ${k.toFixed(2)} s ${s.toFixed(0).padStart(4)} h ${h.toFixed(2)} sun el ${(S.el / D).toFixed(1)} brg ${brg(S.x, S.z).toFixed(0)} road ${hd.toFixed(0)} (sun ${rel >= 0 ? '+' : ''}${rel.toFixed(0)} off the nose) skyline ${sk.a.toFixed(1)} (${sk.who})`);
    }
  }
}
// ---- grid of sun bearings and elevations for the glide face
log('\nGlide-side face (s 470-680, 3 heights): % in sun / mean N.L by sun bearing (rows) and elevation (columns)');
log('  brg  ' + [3, 4, 6, 8, 10, 12].map((e) => `${e} deg`.padStart(14)).join(''));
for (const b of [290, 296, 300, 305, 310, 315, 320, 330]) {
  const cells = [3, 4, 6, 8, 10, 12].map((elDeg) => {
    // find the hour with that elevation on the afternoon side, then the yaw for the bearing
    const t = 1 - Math.asin(elDeg * D / 0.95) / Math.PI, h = 6.2 + t * 12.9, f = faceLight(h, yawFor(b, h));
    return `${(f.lit * 100).toFixed(0)}%/${f.ndl.toFixed(2)}`.padStart(14);
  });
  log(`  ${b}  ${cells.join('')}`);
}
// ---- the sunset event: sun on St Peter's dome from the Chariot Straight, last lap
const dome = LANDMARKS.find((l) => l.name.startsWith("St Peter"))!;
const domeTop = naturalHeight(dome.x, dome.z) + dome.h;
log(`\nrome-cupolone: dome at (${dome.x}, ${dome.z}), ground ${naturalHeight(dome.x, dome.z).toFixed(1)}, lantern top y ${domeTop.toFixed(1)}`);
const AI2 = 102.6 + FLY_LAP; // two laps at the AI pace, standing start, gate flown both laps
const tg = [1.213, 1.091, 1.009, 0.942].map((k) => Math.round(2 * 95.9 * k * 2) / 2); // Gull's ratios on 2 x the speed-profile lap
log(`  2 laps at the AI pace (standing): ${AI2.toFixed(1)} s; targets on Gull's ratios: ${tg.join(', ')} s`);
for (const s of [1700, 1825, 1950]) {
  const P = at('rome-anello', s), dx = dome.x - P.x, dz = dome.z - P.z, d = Math.hypot(dx, dz);
  const eTop = Math.atan2(domeTop - (P.y + 1.2), d) / D;
  // the disc's centre 1.2 deg above the lantern: the lantern pokes into the bottom of the 1.5 deg disc
  const aim = (eTop + 1.2) * D, dir = { x: dx / d * Math.cos(aim), y: Math.sin(aim), z: dz / d * Math.cos(aim) };
  const st = sunToward(dir.x, dir.y, dir.z);
  const tAI = 102.6 + fly(s);
  const frac = (pace: number, target: number) => pace * tAI / target;
  const fs = [tg[0] / AI2, tg[1] / AI2, tg[2] / AI2, tg[3] / AI2].map((pace) => frac(pace, tg[0]));
  log(`  s ${s}: dome ${d.toFixed(0)} m at brg ${brg(dx, dz).toFixed(1)}, lantern ${eTop.toFixed(2)} deg up; sun centre aimed at ${(eTop + 1.2).toFixed(2)} deg -> sunToward hour ${st.hour.toFixed(3)}, yaw ${st.yaw.toFixed(3)}; AI clock ${tAI.toFixed(1)} s; sweep fraction at bronze/silver/gold/platinum pace ${fs.map((f) => f.toFixed(3)).join('/')}`);
}
// solve: deadline = 19.10 (the sun's elevation reaches 0), the silver-pace fraction at s 1825 hits the sunToward hour
{
  const s = 1825, P = at('rome-anello', s), dx = dome.x - P.x, dz = dome.z - P.z, d = Math.hypot(dx, dz);
  const eTop = Math.atan2(domeTop - (P.y + 1.2), d) / D, aim = (eTop + 1.2) * D;
  const st = sunToward(dx / d * Math.cos(aim), Math.sin(aim), dz / d * Math.cos(aim));
  const tAI = 102.6 + fly(s), silver = (tg[1] / AI2) * tAI / tg[0];
  for (const to of [19.1, 19.2]) {
    const from = (st.hour - silver * to) / (1 - silver);
    log(`  solved sweep (deadline ${to}): from ${from.toFixed(2)} to ${to}, sunYaw ${st.yaw.toFixed(3)}`);
    for (const [name, pace] of [['bronze', tg[0] / AI2], ['silver', tg[1] / AI2], ['gold', tg[2] / AI2], ['platinum', tg[3] / AI2]] as [string, number][]) {
      const h = from + (to - from) * pace * tAI / tg[0], S = sun(h, st.yaw), b = brg(S.x, S.z);
      log(`    ${name.padEnd(8)} pace: on the straight at h ${h.toFixed(3)}: sun el ${(S.el / D).toFixed(2)} brg ${b.toFixed(1)} -> ${(S.el / D - eTop).toFixed(2)} deg above the lantern, ${(b - brg(dx, dz)).toFixed(2)} deg right of it`);
    }
  }
}
// ---- the moon for the night event (hours 19.1-24 hold mt at 1: elevation 20.1 deg, bearing 292.9 + yaw)
log('\nrome-carosello (21.0-22.0): the moon is fixed at elevation 20.1 deg, bearing 292.9 + sunYaw (deg) all evening');
for (const yaw of [0, yawFor(127 + 0, 0) * 0 - 2.896, -2.62]) {
  const M = moon(21.5, yaw);
  log(`  sunYaw ${yaw.toFixed(3)}: moon brg ${brg(M.x, M.z).toFixed(1)}, el ${(M.el / D).toFixed(1)}`);
}
{ const P = at('rome-anello', 0), b = brg(cc.x - P.x, cc.z - P.z), d = Math.hypot(cc.x - P.x, cc.z - P.z); log(`  from the line the Colosseum's centre is at brg ${b.toFixed(1)}, ${d.toFixed(0)} m; its rim ${(Math.atan2(naturalHeight(cc.x, cc.z) + 48 - P.y - 1.2, d - 94) / D).toFixed(1)} deg up`); }
writeFileSync(new URL('./out-sun.txt', import.meta.url), out.join('\n') + '\n');
