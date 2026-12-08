// Scratch (GAMEPLAY.md): Venice flight-line checks with the gameplay contract's rules.
// Gate lip/landing heading errors and tEnter (also for today's 5 routes), validateRamps for R1-R3,
// ring positions and their height against the nominal flight.
import { Track, glideShape } from './src/world/track';
import { laguna, ponteLungo } from './src/world/vroutes';
import { Track as RepoTrack } from '/home/user/driftwing-gp/src/world/track';
import { ROUTES, ROUTE_ORDER } from '/home/user/driftwing-gp/src/world/routes';

const deg = (r: number) => (r * 180) / Math.PI;
const wrap = (a: number) => { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

function nearest(t: any, x: number, z: number) { let b = 0, bd = 1e18; for (let i = 0; i < t.n; i++) { const d = (t.x[i] - x) ** 2 + (t.z[i] - z) ** 2; if (d < bd) { bd = d; b = i; } } return b; }
function latOf(t: any, i: number, x: number, z: number) { return (x - t.x[i]) * t.rx[i] + (z - t.z[i]) * t.rz[i]; }
const heading = (t: any, i: number) => Math.atan2(t.tx[i], t.tz[i]);

function gates(name: string, t: any) {
  t.gates.forEach((g: any, gi: number) => {
    const lipErr = wrap(heading(t, g.launch) - g.bearing), landErr = wrap(heading(t, g.land) - g.bearing);
    // tEnter: from t=1 back, the line stays over the road corridor (|lat| <= halfW + shoulder + 1.5)
    let tEnter = 1;
    for (let u = 1; u >= 0.3; u -= 0.002) {
      const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
      const i = nearest(t, x, z);
      if (Math.abs(latOf(t, i, x, z)) > t.halfW[i] + t.shoulder + 1.5) break;
      tEnter = u;
    }
    console.log(`${name} gate ${gi}: span ${g.span.toFixed(0)} apex ${g.apex.toFixed(1)} lip err ${deg(lipErr).toFixed(1)} deg, landing err ${deg(landErr).toFixed(1)} deg (${Math.abs(landErr).toFixed(3)} rad), tEnter ${tEnter.toFixed(3)} -> dive from ${Math.max(0.55, tEnter).toFixed(2)}, halfW land ${t.halfW[g.land].toFixed(1)}, glide ${(g.span / 33).toFixed(1)} s at 33 m/s, minSpeed ${g.minSpeed}`);
  });
}

// today's routes (repo, read-only import)
for (const id of ROUTE_ORDER) { const t = new RepoTrack(ROUTES[id]()); gates(id, t); }

function validate(name: string, t: any, def: any) {
  const ds = t.ds, closed = t.closed;
  const raceLen = closed ? t.length : (t.finishIndex - t.startIndex) * ds;
  const startS = closed ? 0 : t.startIndex * ds;
  for (const r of def.ramps ?? []) {
    const errs: string[] = [];
    const sRace = r.at - startS; // ramp `at` is metres along the road; race terms subtract the grid offset
    if (sRace < 150 || sRace > raceLen - 250) errs.push(`at ${sRace.toFixed(0)} (race terms) outside [150, ${(raceLen - 250).toFixed(0)}]`);
    if (sRace < 60 || Math.abs(raceLen - sRace) < 60) errs.push('within 60 m of start/finish');
    const iL = Math.round(r.at / ds);
    let maxTurn = 0; const h0 = heading(t, t.idx(iL));
    for (let k = 1; k <= Math.round(90 / ds); k++) maxTurn = Math.max(maxTurn, Math.abs(wrap(heading(t, t.idx(iL + k)) - h0)));
    if (maxTurn > 0.25) errs.push(`turn ${maxTurn.toFixed(2)} rad in 90 m`);
    for (const g of t.gates) for (const gi of [g.kickFrom, g.launch, g.land]) { let d = Math.abs(gi - iL) * ds; if (closed) d = Math.min(d, t.length - d); if (d < 60) errs.push(`gate mark ${(gi * ds).toFixed(0)} within 60 m`); }
    for (const z of def.driftZones ?? []) if (r.at >= z.from - 10 && r.at - (r.len ?? 16) <= z.to + 10) errs.push('overlaps a drift zone');
    const D = clamp((r.flight ?? 70) * 1, 30, Math.min(90, 35 * 2.6));
    const iT = t.idx(iL + Math.round(D / ds));
    if (t.halfW[iT] < 4) errs.push(`halfW at landing ${t.halfW[iT].toFixed(1)}`);
    if (t.speed[iT] < 25) errs.push(`speed profile at landing ${t.speed[iT].toFixed(1)} m/s`);
    // nominal flight: straight in plan from the lip (lat = racing line) to the landing
    const latL = t.lineOff[iL], latT = clamp(latL, -(t.halfW[iT] - 2), t.halfW[iT] - 2);
    const a = { x: t.x[iL] + t.rx[iL] * latL, z: t.z[iL] + t.rz[iL] * latL }, b = { x: t.x[iT] + t.rx[iT] * latT, z: t.z[iT] + t.rz[iT] * latT };
    let worst = 0;
    for (let k = 0; k <= Math.round(D / ds); k++) { const u = k / Math.round(D / ds); const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u; const i = t.idx(iL + k); const l = Math.abs(latOf(t, i, x, z)); worst = Math.max(worst, l - (t.halfW[i] - 1)); }
    if (worst > 0) errs.push(`flight leaves the corridor by ${worst.toFixed(1)} m`);
    const apex = clamp(0.12 * D, 4, 10);
    console.log(`${name} ramp at ${r.at} (race ${sRace.toFixed(0)}): lip y ${t.y[iL].toFixed(1)} speed ${t.speed[iL].toFixed(1)} m/s, D ${D} m, apex ${apex.toFixed(1)}, lands s ${(iT * ds).toFixed(0)} (y ${t.y[iT].toFixed(1)}, halfW ${t.halfW[iT].toFixed(1)}, profile ${t.speed[iT].toFixed(1)} m/s), turn ${maxTurn.toFixed(3)} rad -> ${errs.length ? 'FAIL: ' + errs.join('; ') : 'ok'}`);
    // rings on this flight
    for (const ring of def.rings ?? []) if (ring.at !== undefined && ring.at > r.at && ring.at < r.at + D) {
      const u = (ring.at - r.at) / D, iR = t.idx(Math.round(ring.at / ds));
      const yNom = t.y[iL] + (t.y[iT] + 0.3 - t.y[iL]) * u + apex * glideShape(u);
      console.log(`   ring at ${ring.at}: u ${u.toFixed(2)}, road y ${t.y[iR].toFixed(1)}, nominal flight y ${yNom.toFixed(1)} (${(yNom - t.y[iR]).toFixed(1)} m above the road); with up ${ring.up}: ring centre y ${(t.y[iR] + (ring.up ?? 0)).toFixed(1)} -> ${(t.y[iR] + (ring.up ?? 0) - yNom).toFixed(1)} m from the flight`);
    }
  }
  for (const ring of def.rings ?? []) if (ring.gate !== undefined) {
    const g = t.gates[ring.gate], u = ring.t;
    const x = g.start[0] + (g.target[0] - g.start[0]) * u, z = g.start[2] + (g.target[2] - g.start[2]) * u;
    const y = g.start[1] + (g.target[1] - g.start[1]) * u + g.apex * glideShape(u) + (ring.up ?? 0);
    const ux = (g.target[0] - g.start[0]) / g.span, uz = (g.target[2] - g.start[2]) / g.span;
    const rx = -uz, rz = ux; // right of the line
    console.log(`${name} gate ring: (${(x + rx * ring.lat).toFixed(1)}, ${y.toFixed(1)}, ${(z + rz * ring.lat).toFixed(1)}) lat ${ring.lat} r ${ring.r}`);
  }
}

for (const [name, def] of [['venice-laguna', laguna()], ['venice-ponte', ponteLungo()]] as const) {
  const t = new Track(def as any);
  console.log(`== ${name}: length ${t.length.toFixed(0)} start ${(t.startIndex * t.ds).toFixed(0)} finish ${(t.finishIndex * t.ds).toFixed(0)} shoulder ${t.shoulder}`);
  gates(name, t);
  validate(name, t, def);
  // the road heading through the landing: where (if anywhere) does it head the glide's bearing?
  const g = t.gates[0];
  const row: string[] = [];
  for (let k = -30; k <= 30; k += 5) { const i = t.idx(g.land + k); row.push(`${((g.land + k) * t.ds).toFixed(0)}:${deg(wrap(heading(t, i) - g.bearing)).toFixed(0)}`); }
  console.log(`   road heading minus glide bearing round the landing (s:deg): ${row.join(' ')}`);
}
// R1 if the start/finish moves 20 m west
const d2: any = laguna(); d2.points = [{ x: -10, z: 121 }, ...d2.points]; d2.ramps = d2.ramps.map((r: any) => ({ ...r, at: r.at + 20 })); d2.rings = d2.rings.map((r: any) => r.at !== undefined ? { ...r, at: r.at + 20 } : r);
d2.driftZones = d2.driftZones.map((z: any) => ({ ...z, from: z.from + 20, to: z.to + 20 }));
const t2 = new Track(d2); console.log(`== laguna with the line 20 m west: length ${t2.length.toFixed(0)}`); validate('laguna-west', t2, d2);
