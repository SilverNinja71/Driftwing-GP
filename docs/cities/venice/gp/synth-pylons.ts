// Scratch (CITY.md §13.1): spots for the Volo's pylons and the Punta's braking boards, checked as check-world does.
import { Track } from './src/world/track';
import { laguna, ponteLungo, HUMPS } from './src/world/vroutes';
import { naturalHeight } from './src/world/veniceRegion';
const L: any = new Track(laguna() as any);
const S: any = (() => { const d: any = ponteLungo(); d.humps = d.humps.map((h: any) => (h === HUMPS.sfide ? { ...h, at: [-668, -142] } : h)); return new Track(d); })();
type Seg = { ax: number; az: number; bx: number; bz: number };
const segs: Seg[] = [];
for (const t of [L, S]) for (const lat of [0, -3]) { const g = t.gates[0]; segs.push({ ax: g.start[0], az: g.start[2], bx: g.target[0], bz: g.target[2] + lat }); }
function dSeg(s: Seg, x: number, z: number) {
  const dx = s.bx - s.ax, dz = s.bz - s.az, l2 = dx * dx + dz * dz;
  const t = Math.max(0, Math.min(1, ((x - s.ax) * dx + (z - s.az) * dz) / l2));
  return Math.hypot(x - (s.ax + dx * t), z - (s.az + dz * t));
}
// corridor margin: distance to the centre line minus (halfW + shoulder), worst over both routes
function corridor(t: any, x: number, z: number) {
  let best = Infinity, at = -1, lat = 0;
  for (let i = 0; i < t.n; i++) {
    const d = Math.hypot(t.x[i] - x, t.z[i] - z) - (t.halfW[i] + t.shoulder);
    if (d < best) { best = d; at = i; lat = (x - t.x[i]) * t.rx[i] + (z - t.z[i]) * t.rz[i]; }
  }
  return { margin: best, s: at * t.ds, lat };
}
const BOXES: [string, number, number, number, number][] = [ // x0, x1, z0, z1 of the LM boxes near the Punta
  ['SA', -472.5, -414.0, 86.3, 123.7], ['DT', -373.7, -364.7, 133.1, 142.1], ['DO', -371, -361, 75, 132], ['ZT', -535, -480, 130, 160],
  ['MW', -240, -172, 56, 100], ['ZP', -520, -440, 204, 216], ['BF', -330, -250, 190, 220],
];
function check(name: string, x: number, z: number, r: number, wantWater: boolean) {
  const cL = corridor(L, x, z), cS = corridor(S, x, z);
  const glide = Math.min(...segs.map((s) => dSeg(s, x, z)));
  let land = true, water = true;
  for (let k = 0; k < 9; k++) {
    const a = (k / 8) * Math.PI * 2, px = k === 8 ? x : x + Math.cos(a) * r, pz = k === 8 ? z : z + Math.sin(a) * r;
    const h = naturalHeight(px, pz);
    if (h < 1.99) land = false;
    if (h > -0.5) water = false;
  }
  const hit = BOXES.filter(([, x0, x1, z0, z1]) => x + r > x0 - 1 && x - r < x1 + 1 && z + r > z0 - 1 && z - r < z1 + 1).map((b) => b[0]);
  const ok = Math.min(cL.margin, cS.margin) - r >= 4 && glide - r >= 12.6 && (wantWater ? water : land) && hit.length === 0;
  console.log(`${name.padEnd(10)} (${x}, ${z}) r ${r}: corridor+ ${(cL.margin - r).toFixed(1)} (C s ${cL.s.toFixed(0)} lat ${cL.lat.toFixed(1)}) / ${(cS.margin - r).toFixed(1)} (S s ${cS.s.toFixed(0)} lat ${cS.lat.toFixed(1)}); glide off-r ${(glide - r).toFixed(1)}; ${wantWater ? 'water ' + water : 'land ' + land}; boxes [${hit}] => ${ok ? 'OK' : 'FAIL'}`);
}
const g = L.gates[0]; console.log('laguna lip index s', (g.launch * L.ds).toFixed(0), 'land s', (g.land * L.ds).toFixed(0), 'side', g.side);
const h = S.gates[0]; console.log('ponte  lip index s', (h.launch * S.ds).toFixed(0), 'land s', (h.land * S.ds).toFixed(0), 'side', h.side);
// the Punta corner: sample curvature peak after the lip on the circuit
let kMax = 0, iMax = 0; for (let i = g.launch; i < g.launch + 60; i++) { const k = Math.abs(L.curv[i]); if (k > kMax) { kMax = k; iMax = i; } }
const pc = L.pointAt(iMax); console.log('Punta corner peak s', (iMax * L.ds).toFixed(0), 'at', pc.x.toFixed(1), pc.z.toFixed(1), 'radius', (1 / kMax).toFixed(1));
for (const [x, z] of [[-440, 172], [-438, 170], [-436, 172], [-445, 170]] as const) check('pylon N', x, z, 2.2, false);
for (const [x, z] of [[-430, 212], [-432, 214], [-428, 214], [-436, 212]] as const) check('pylon S', x, z, 2.2, true);
for (const [x, z] of [[-408, 168], [-404, 166], [-406, 164], [-410, 166], [-403, 170], [-408, 172]] as const) check('board', x, z, 0.8, false);
// more board spots: inside the Punta corner between the lip (s 2025) and the corner's peak (s 2063)
console.log('-- boards, inside the corner');
for (const [x, z] of [[-414, 170], [-412, 168], [-410, 170], [-406, 170], [-405, 168], [-404, 164], [-402, 166]] as const) check('board', x, z, 0.8, false);
// the corridor sample nearest to each candidate, on the circuit: heading there, to aim the boards
for (const s of [2025, 2035, 2045, 2055, 2063, 2075]) { const i = Math.round(s / L.ds); const p = L.pointAt(i); console.log(`C s ${s}: (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) heading ${(p.heading * 180 / Math.PI).toFixed(0)} halfW ${L.halfW[i].toFixed(1)}`); }
