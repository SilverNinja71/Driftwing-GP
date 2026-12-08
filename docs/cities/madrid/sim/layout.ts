// Scratch: exact positions for Madrid's ramps, rings, features, zones (from the built tracks).
import { H } from './src/world/heightHook';
import { Track, glideShape, type RouteDef, type WingGateDef } from './src/world/track';
import { madridHeight, bluffToeX, bluffTopX, riverX, MADRID } from './madridTerrain';
import * as R from './madridRoutes';
H.fn = madridHeight;

const f1 = (v: number) => v.toFixed(1);
const compass = (hx: number, hz: number) => ((Math.atan2(hx, -hz) * 180) / Math.PI + 360) % 360; // 0 = north
function sAt(t: Track, x: number, z: number) { return t.nearestGlobal(x, z) * t.ds; }
function at(t: Track, s: number) { const i = Math.round(s / t.ds); return { i, x: t.x[i], y: t.y[i], z: t.z[i], hd: Math.atan2(t.z[i + 1] - t.z[i], t.x[i + 1] - t.x[i]) }; }

interface RampSpec { name: string; lipS: number; landS: number; minApex: number }
function ramps(def: RouteDef, specs: RampSpec[]) {
  const t0 = new Track(def);
  const extra: WingGateDef[] = specs.map((r) => { const a = at(t0, r.lipS), b = at(t0, r.landS); return { launch: [a.x, a.z], land: [b.x, b.z] }; });
  const t = new Track({ ...def, wingGates: [...(def.wingGates ?? []), ...extra] });
  const base = def.wingGates?.length ?? 0;
  specs.forEach((r, k) => {
    const g = t.gates[base + k];
    const lip = t.pointAt(g.launch, 0);
    const y0 = lip.y + 1.4; // full-width ramp, 1.4 m lip (the kicker plate is 1.15)
    const tx = t.x[g.land], tz = t.z[g.land], ty = t.y[g.land] + 0.2;
    const apex = Math.max(g.apex, r.minApex);
    const span = Math.hypot(tx - lip.x, tz - lip.z);
    const mid = { x: (lip.x + tx) / 2, z: (lip.z + tz) / 2, y: (y0 + ty) / 2 + apex };
    const road = t.y[t.nearestGlobal(mid.x, mid.z)];
    const ground = madridHeight(mid.x, mid.z);
    console.log(`${r.name}: lip s=${(g.launch * t.ds).toFixed(0)} (${f1(lip.x)}, ${f1(lip.y)}, ${f1(lip.z)}) land s=${(g.land * t.ds).toFixed(0)} (${f1(tx)}, ${f1(ty)}, ${f1(tz)}) span ${span.toFixed(0)} m, computed apex ${f1(g.apex)} -> used ${f1(apex)}; heading ${compass(tx - lip.x, tz - lip.z).toFixed(0)}deg (yaw ${Math.atan2(tz - lip.z, tx - lip.x).toFixed(3)} rad)`);
    console.log(`   ring at glide midpoint (${f1(mid.x)}, ${f1(mid.y)}, ${f1(mid.z)}): ${f1(mid.y - road)} m over the road, ${f1(mid.y - ground)} m over the ground; profile v at lip ${(t.speed[g.launch] * 3.6).toFixed(0)} km/h`);
    // glide profile samples
    const prof: string[] = [];
    for (let q = 0; q <= 8; q++) { const u = q / 8; const px = lip.x + (tx - lip.x) * u, pz = lip.z + (tz - lip.z) * u; const y = y0 + (ty - y0) * u + apex * glideShape(u); prof.push(`${(u * span).toFixed(0)}m:${f1(y - Math.max(madridHeight(px, pz), t.y[t.nearestGlobal(px, pz)]))}`); }
    console.log(`   height over road/ground along the glide: ${prof.join(' ')}`);
  });
  return t;
}

const sprintDef = R.paseoDorado();
console.log('--- sprint ramps');
ramps(sprintDef, [
  { name: 'Stadium gate (ref, minApex 12)', lipS: 708, landS: 1046, minApex: 12 },
  { name: 'R1 Salto del Ferrocarril', lipS: 170, landS: 290, minApex: 7 },
  { name: 'R2 Balcon de la Cuesta', lipS: 2830, landS: 2990, minApex: 9 },
  { name: 'R3 Salto de las Fuentes', lipS: 3690, landS: 3810, minApex: 6 },
]);
console.log('--- circuit ramps');
ramps(R.anilloCaldera(), [
  { name: 'R1 Salto del Ferrocarril (circuit)', lipS: 1026, landS: 1146, minApex: 7 },
]);
