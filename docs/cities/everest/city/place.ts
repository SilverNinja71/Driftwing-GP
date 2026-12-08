// The Everest placement map: every landmark, kit and scenery zone with its position and size, the
// gameplay objects (ramps, rings, gates, crowds), and a clearance check of each against BOTH roads
// and their glide corridors (the game's own itemClearance: 4 m from the corridor, 4.6 + 4 m from a glide).
import { Track } from './track';
import { EVEREST_ROUTES } from './everestRoutes';
import { PLAN } from './everestShape';
import { naturalHeight, SUMMIT, TARN } from './everestTerrain';
import { itemClearance } from '/home/user/driftwing-gp/src/world/sceneryLayout';

export const tracks = { windhorse: new Track(EVEREST_ROUTES.windhorse()) as any, basecamp: new Track(EVEREST_ROUTES.basecamp()) as any };
const T = tracks.windhorse;
const markS = (name: string) => PLAN.sprint.t.marks.find((m) => m.name.startsWith(name))!;
/** the sprint's sample nearest a turtle mark (Track s differs from the turtle's by under 1 %) */
const iAt = (x: number, z: number) => T.nearestGlobal(x, z);
const iMark = (name: string) => { const m = markS(name); return iAt(m.x, m.z); };
const at = (i: number, lat: number) => ({ x: T.x[i] + T.rx[i] * lat, z: T.z[i] + T.rz[i] * lat });
const hdg = (i: number) => Math.round((Math.atan2(T.tx[i], -T.tz[i]) * 180) / Math.PI + 360) % 360; // bearing, 0 = north

export interface Place { id: string; name: string; kind: 'landmark' | 'kit' | 'zone' | 'ramp' | 'ring' | 'crowd' | 'flags' | 'decor'; x: number; z: number; r: number; h?: number; y?: number; bearing?: number; note: string; onRoad?: boolean }
export const places: Place[] = [];
const add = (p: Place) => { places.push({ ...p, x: Math.round(p.x * 10) / 10, z: Math.round(p.z * 10) / 10 }); };

// ---- the start: the Windhorse Gompa and the tea-house village
add({ id: 'gompa', name: 'Windhorse Gompa (assembly hall, courtyard, golden roofs)', kind: 'landmark', x: 64, z: 36, r: 30, h: 24, note: 'right of the grid; 48 x 40 m; courtyard steps face the road (crowd)' });
for (const z of [80, 69, 58, 47, 36, 3, -8]) add({ id: 'wheels', name: 'prayer-wheel colonnade', kind: 'kit', x: 18, z, r: 2.4, h: 3, note: 'roofed row of prayer wheels along the gompa wall, 7 bays; it breaks at z 14-25 for the gompa gate' });
add({ id: 'crowdStartE', name: 'start crowd, east: monks and pilgrims at the gompa gate (stone platform)', kind: 'crowd', x: 18, z: 19.5, r: 3, note: 'in the colonnade\'s gap, level with the start line (z 24)' });
add({ id: 'crowdStartW', name: 'start crowd, west: tea-house terrace (timber rail)', kind: 'crowd', x: -20, z: 22, r: 4, note: 'left of the start line, on the lowest tea-house terrace' });
add({ id: 'village', name: 'tea-house village (stone lodges, painted window frames, tin roofs)', kind: 'zone', x: -62, z: 30, r: 40, h: 9, note: 'left of the grid; 14 lodges on terraces; crowd on the terrace edges' });
add({ id: 'kani', name: 'kani gate (chorten gateway over the old foot path, beside the road)', kind: 'landmark', x: -26, z: -40, r: 5, h: 11, note: 'left of the start straight, on the foot path, not over the road' });
add({ id: 'stupa', name: 'the White Chorten (stupa, gilt spire)', kind: 'landmark', x: 27, z: -96, r: 9, h: 19, note: 'right of the start straight at s 156; 14 m base' });
for (let z = -150; z >= -400; z -= 25) add({ id: 'mani', name: 'mani wall (carved mantra stones)', kind: 'kit', x: 19.5, z, r: 2, h: 2, note: 'right of the start straight, 250 m long, small chortens at each end' });
{ const c = { x: 80, z: -456 }; const a = (212 * Math.PI) / 180; add({ id: 'chortenT1', name: 'Chorten Corner (chorten at the apex of T1)', kind: 'landmark', x: c.x + 56 * Math.cos(a), z: c.z + 56 * Math.sin(a), r: 4.5, h: 9, note: 'inside (right) of T1; prayer-flag lines run to a pole further inside' }); }
// ---- the Yak Bends and base camp
add({ id: 'yaks', name: 'yak pasture (herd of 24, stone corrals, a black yak-hair tent)', kind: 'zone', x: 150, z: -655, r: 45, note: 'inside the Yak Bends and east of them; yaks kept 6 m from the walls' });
add({ id: 'corral', name: 'stone corral', kind: 'kit', x: 250, z: -700, r: 12, h: 1.5, note: 'east of the Yak Bends' });
add({ id: 'basecamp', name: 'base camp (80 expedition tents, mess dome, stone walls)', kind: 'zone', x: 270, z: -985, r: 55, note: 'right of the base-camp straight, x 215-330, z -820..-1150' });
add({ id: 'puja', name: 'puja altar and prayer-flag mast', kind: 'landmark', x: 232, z: -1075, r: 4, h: 14, note: 'right of the straight; flag lines radiate over the tents, never over the road' });
add({ id: 'helipad', name: 'helipad (stone pad, painted H, windsock)', kind: 'kit', x: 295, z: -1215, r: 12, note: 'right of the kicker landing' });
add({ id: 'crowdBC', name: 'base-camp crowd (timber rails, 120 people)', kind: 'crowd', x: 218, z: -1120, r: 6, note: 'both sides of the straight 35 m before the Moraine Kicker' });
add({ id: 'crowdLineE', name: 'circuit start/finish crowd, east (on the base-camp wall)', kind: 'crowd', x: 222, z: -958, r: 6, note: 'circuit line at z -960, right side' });
add({ id: 'crowdLineW', name: 'circuit start/finish crowd, west (timber stand)', kind: 'crowd', x: 173, z: -962, r: 6, note: 'circuit line, left side' });
add({ id: 'crowdBCw', name: 'base-camp crowd, west side', kind: 'crowd', x: 177, z: -1100, r: 6, note: 'left of the straight' });
{ const i = iMark('Moraine Kicker lip'); add({ id: 'kicker', name: 'the Moraine Kicker (ramp: timber deck on a dry-stone base, 14 x 10 m, lip 1.6 m at 12 deg)', kind: 'ramp', ...at(i, 0), r: 7, bearing: hdg(i), note: `sprint s ${(i * T.ds).toFixed(0)}, circuit s 193; landing 70-110 m on, flat road`, onRoad: true }); }
{ const i = iAt(197.5, -1194); add({ id: 'ringK', name: 'Kicker Ring (glowing ring, 9 m across)', kind: 'ring', ...at(i, 0), r: 4.5, y: +(T.y[i] + 5.5).toFixed(1), bearing: hdg(i), note: 'at the top of the kicker\'s arc: 41 m past the lip, centre 5.5 m up (160 km/h off a 12 deg lip peaks 6 m up there)', onRoad: true }); }
// ---- the glacier
add({ id: 'snout', name: 'the glacier snout (ice cliff 22 m, meltwater portal)', kind: 'landmark', x: -55, z: -1410, r: 60, h: 22, note: 'x -250..140; meltwater stream runs south-west to the tarn' });
add({ id: 'pinnacles', name: 'ice pinnacles and seracs (Pinnacle Slalom, 40 instanced, 6-15 m)', kind: 'zone', x: 85, z: -1580, r: 55, note: 'on the glacier left of the glacier run, x 20..150; all 4 m clear of the corridor' });
{ const i = iAt(...(() => { const d = PLAN.sprint.t.dense[1555]; return [d.x, d.z] as [number, number]; })()); add({ id: 'serac', name: 'the Serac Kicker (ramp: packed snow and blue ice with a timber lip, 14 x 9 m, lip 1.4 m at 11 deg)', kind: 'ramp', ...at(i, 0), r: 7, bearing: hdg(i), note: `sprint s ${(i * T.ds).toFixed(0)}, on the straight between two sweepers; marked by flag poles`, onRoad: true }); }
add({ id: 'crowdCG', name: 'Crevasse Gate crowd (timber platform on the moraine)', kind: 'crowd', x: 196, z: -1697, r: 7, note: 'right of the run-up, before the detour turns; they watch the cars fly north over the crevasse' });
add({ id: 'ladders', name: 'aluminium ladder bridge across the crevasse (lashed ladders, ropes, prayer flags)', kind: 'decor', x: 50, z: -1820, r: 3, note: 'mid-glacier, 115 m west of the glide line: seen from the glide' });
// ---- the Stairs and the icefall
add({ id: 'icefall', name: 'the icefall (seracs, ladders, fixed ropes; climbers\' headlamps at night)', kind: 'zone', x: -40, z: -2230, r: 160, note: 'x -250..140, z -1960..-2520, left of the Stairs' });
add({ id: 'chortenH1', name: 'chorten on the outside of hairpin 1', kind: 'landmark', x: 380, z: -2095, r: 4, h: 8, note: 'right side (left hairpin)' });
add({ id: 'chortenH3', name: 'chorten on the outside of hairpin 3', kind: 'landmark', x: 380, z: -2326, r: 4, h: 8, note: 'right side (left hairpin)' });
// ---- the spur and the cave
{ const i = iMark('portal'); add({ id: 'portal', name: 'the portal (rock bore, timber frame, butter lamps)', kind: 'landmark', ...at(i, 0), r: 12, bearing: hdg(i), note: `s ${(i * T.ds).toFixed(0)}: bore 22 m wide, 10 m tall; rock face 33 m above`, onRoad: true }); }
{ const a = iMark('the Blue Cathedral from'), b = iMark('the Blue Cathedral to'); const m = Math.round((a + b) / 2); add({ id: 'cathedral', name: 'the Blue Cathedral (ice cave: stalactites, stalagmites, frozen falls)', kind: 'landmark', ...at(m, 0), r: 140, bearing: hdg(m), note: `s ${(a * T.ds).toFixed(0)}-${(b * T.ds).toFixed(0)}: 35-45 m half width, 30-45 m tall, ice glowing turquoise`, onRoad: true }); }
{ const i = iMark('cave mouth'); add({ id: 'mouth', name: 'the Sky Gate (cave mouth arch, 30 m wide, 23 m tall)', kind: 'landmark', ...at(i, 0), r: 15, bearing: hdg(i), note: `s ${(i * T.ds).toFixed(0)}; faces bearing ${hdg(i)}; the gate's lip is 4 m inside it`, onRoad: true }); }
add({ id: 'crowdSG', name: 'Sky Gate crowd (rock balcony 6 m above the road, inside the first bend)', kind: 'crowd', x: 193.9, z: -2902.1, r: 3, note: 'carved into the spur on the inside of the ledge\'s first bend' });
add({ id: 'riftFlags', name: 'prayer-flag lines across the Sky Rift (3 lines, near rim to far rim)', kind: 'flags', x: 215, z: -2977, r: 2, note: 'x 205-230, 50-75 m east of the glide line; they frame the glide' });
add({ id: 'chortenRift', name: 'chorten at the head of the rift', kind: 'landmark', x: 315.3, z: -2958.2, r: 4, h: 8, note: 'outside (right) of the head bend, on the spur, 72 m from the bend centre' });
// ---- the Roof Col
{ const i = iMark('finish line'); add({ id: 'finish', name: 'Roof Col finish gantry (timber, hung with prayer flags)', kind: 'landmark', ...at(i, 0), r: 0, bearing: hdg(i), note: `s ${(i * T.ds).toFixed(0)}; the summit dead ahead`, onRoad: true }); }
add({ id: 'crowdRCw', name: 'Roof Col crowd, west platform', kind: 'crowd', x: 100, z: -3290, r: 9, note: 'on the col\'s 40 m shelf' });
add({ id: 'crowdRCe', name: 'Roof Col crowd, east platform', kind: 'crowd', x: 156, z: -3276, r: 9, note: 'on the col\'s 40 m shelf' });
add({ id: 'darchor', name: 'darchor (prayer-flag mast) and radiating flag lines', kind: 'flags', x: 166, z: -3300, r: 3, h: 16, note: 'right of the road past the line; lines run east and south, not over the road' });
// ---- the circuit
add({ id: 'chortenSnout', name: 'chorten on the outside of the Snout Hairpin', kind: 'landmark', x: 147.5, z: -1374, r: 4, h: 8, note: 'circuit only; between the hairpin and the ice cliff' });
for (const ang of [180, 160, 140, 122]) { const a = (ang * Math.PI) / 180; add({ id: 'maniSweep', name: 'mani wall round the Mani Sweep', kind: 'kit', x: -0.3 + 81 * Math.cos(a), z: -570.7 + 81 * Math.sin(a), r: 2, h: 2, note: 'outside (right) of the circuit\'s Mani Sweep' }); }
add({ id: 'crowdTG', name: 'Tarn Gate crowd (timber stand on the moraine bank)', kind: 'crowd', x: -40, z: -1045, r: 5, note: 'circuit only: left of the run-up, 13 m before the lip; they watch the cars fly south over the bay' });
add({ id: 'tarn', name: 'the turquoise tarn (half frozen; water at 112 m)', kind: 'landmark', x: TARN.x, z: TARN.z, r: 0, note: '240 x 340 m; its bay runs east under the circuit\'s west road' });
add({ id: 'cairns', name: 'prayer-flag cairns on the tarn shore', kind: 'flags', x: -205, z: -820, r: 3, note: 'south shore' });
// ---- the far scenery (no clearance needed)
add({ id: 'summit', name: 'the summit pyramid (1200 m) and its plume streaming east', kind: 'landmark', x: SUMMIT.x, z: SUMMIT.z, r: 0, h: SUMMIT.y, note: '6.0 km from the start, 2.7 km past the finish; plume 1.5-3 km long' });
add({ id: 'wall', name: 'the Wall (serrated ridge, 700-960 m)', kind: 'landmark', x: 1150, z: -5370, r: 0, note: 'east of the summit' });
add({ id: 'spire', name: 'the West Spire (880 m)', kind: 'landmark', x: -1650, z: -4300, r: 0, note: 'north-west' });
add({ id: 'lantern', name: 'the Lantern (fluted spire, 780 m)', kind: 'landmark', x: 600, z: 3500, r: 0, note: 'due south, rising out of the cloud sea behind the start (bearing 170 from the grid, 3.5 km)' });

export function clearances() {
  const out: { id: string; name: string; road: number; circuit: number }[] = [];
  for (const p of places) {
    if (p.onRoad || p.r === 0 || p.kind === 'zone') continue;
    const c1 = itemClearance(tracks.windhorse, { x: p.x, z: p.z, radius: p.r });
    const c2 = itemClearance(tracks.basecamp, { x: p.x, z: p.z, radius: p.r });
    out.push({ id: p.id, name: p.name, road: c1, circuit: c2 });
  }
  return out;
}

if (process.argv[1]?.endsWith('place.ts')) {
  for (const p of places) console.log(`${p.id.padEnd(12)} (${p.x.toFixed(1)}, ${p.z.toFixed(1)}) r ${p.r} ${p.y !== undefined ? 'y ' + p.y : ''} ${p.bearing !== undefined ? 'bearing ' + p.bearing : ''}  ground ${naturalHeight(p.x, p.z).toFixed(0)}  ${p.name}`);
  let bad = 0;
  for (const c of clearances()) {
    const w = Math.min(c.road, c.circuit);
    if (w < 4) bad++;
    console.log(`  clearance ${c.id.padEnd(12)} sprint ${c.road.toFixed(1).padStart(7)}  circuit ${c.circuit.toFixed(1).padStart(7)} ${w < 4 ? '  << TOO CLOSE' : ''}`);
  }
  console.log(`${bad} items closer than 4 m`);
  // the gates and the sky ring
  for (const [id, tr] of Object.entries(tracks)) for (const g of tr.gates) {
    console.log(`${id} gate: lip (${g.start.map((v: number) => v.toFixed(1)).join(', ')}) target (${g.target.map((v: number) => v.toFixed(1)).join(', ')}) bearing ${((g.bearing * 180) / Math.PI).toFixed(0)} apex ${g.apex.toFixed(1)}; ring at the apex: (${((g.start[0] + g.target[0]) / 2).toFixed(1)}, ${((g.start[1] + g.target[1]) / 2 + g.apex).toFixed(1)}, ${((g.start[2] + g.target[2]) / 2).toFixed(1)})`);
  }
}
